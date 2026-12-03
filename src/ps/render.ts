/**
 * Rendu d'une scène dans Photoshop.
 * - Tout s'exécute dans `core.executeAsModal` ; l'historique est suspendu pour obtenir UNE seule étape
 *   d'annulation (« GIR Calendar Pro — … »). Une annulation par l'utilisateur annule toutes les
 *   modifications (resumeHistory avec commit = false).
 * - Les calques d'un même groupe sont créés par lots dans un seul appel `batchPlay` (rapide).
 * - Seuls les calques créés par le plugin sont touchés : le groupe racine est créé au sommet de la
 *   pile, hors de tout groupe de l'utilisateur.
 */
import type { Scene, SceneGroup, SceneNode } from '../layout/scene.ts';
import { countNodes, transformNode } from '../layout/scene.ts';
import { buildPlan, diffStructure, sceneStructure, type StructNode } from './plan.ts';
import type { TextRole, TextStyle } from '../model/types.ts';
import {
  deleteLayerDesc, getActiveLayerIdDesc, hideLayerDesc, makeGroupDesc, makeGuideDesc, offsetActiveDesc, rotateActiveDesc, selectLayerDesc,
  setActiveLayerDesc, shapeLayerDesc, textLayerDesc, type Descriptor,
} from './descriptors.ts';
import { t } from '../i18n/i18n.ts';

export class CancelledError extends Error {
  constructor() {
    super(t('Génération annulée par l’utilisateur.'));
    this.name = 'CancelledError';
  }
}

/** Annulation demandée depuis le panneau (en plus du bouton Annuler de Photoshop). */
let panelCancel = false;
export function requestCancel(): void {
  panelCancel = true;
}

export interface ExecCtx {
  isCancelled: boolean;
  reportProgress?: (p: { value: number; commandName?: string }) => void;
  hostControl?: {
    suspendHistory: (o: { documentID: number; name: string }) => Promise<number>;
    resumeHistory: (id: number, commit?: boolean) => Promise<void>;
  };
}

export interface RenderProgress {
  done: number;
  total: number;
  label: string;
}

export interface RenderOptions {
  ctx: ExecCtx;
  /** Rapport de progression (0–1) et texte. */
  onProgress?: (p: RenderProgress) => void;
  /** Taille max d'un lot batchPlay. */
  batchSize?: number;
}

export interface FontCheck {
  resolve: (ps: string) => string;
  missing: Set<string>;
}

const ps = (): any => require('photoshop'); // eslint-disable-line @typescript-eslint/no-explicit-any

export async function bp(descs: Descriptor[]): Promise<any[]> { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!descs.length) return [];
  const res = await ps().action.batchPlay(descs, { synchronousExecution: false, modalBehavior: 'execute' });
  res.forEach((r: { _obj?: string; message?: string; result?: number }, i: number) => {
    if (r && r._obj === 'error') {
      const cmd = String(descs[i]?._obj ?? '?');
      throw new Error(t('Photoshop a refusé l’opération « {0} »{1} (code {2}).', { 0: cmd, 1: r.message ? ` : ${r.message}` : '', 2: r.result ?? '?' }));
    }
  });
  return res;
}

/** Vérifie la présence des polices (liste fournie par Photoshop) et prépare le remplacement. */
export function buildFontCheck(fallback = 'ArialMT'): FontCheck {
  const names = new Set<string>();
  try {
    for (const f of ps().app.fonts) names.add(f.postScriptName);
  } catch (e) {
    console.warn('[GIR Calendar] Liste des polices indisponible', e);
  }
  const missing = new Set<string>();
  return {
    missing,
    resolve: (name: string): string => {
      if (!names.size || names.has(name)) return name;
      missing.add(name);
      return names.has(fallback) ? fallback : name;
    },
  };
}

/** Crée un nouveau document aux dimensions de la scène. */
export async function createDocument(scene: Scene, colorMode: 'rgb' | 'cmyk', transparent: boolean): Promise<any> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const { app, constants } = ps();
  return app.documents.add({
    name: scene.fileName,
    width: scene.width,
    height: scene.height,
    resolution: scene.dpi,
    mode: colorMode === 'cmyk' ? constants.NewDocumentMode.CMYK : constants.NewDocumentMode.RGB,
    fill: transparent ? constants.DocumentFill.TRANSPARENT : constants.DocumentFill.WHITE,
  });
}

/** Repères : format fini, fonds perdus et zone de sécurité. */
export async function addGuides(scene: Scene): Promise<void> {
  const d: Descriptor[] = [];
  for (const r of [scene.trim, scene.safe, scene.bleed]) {
    if (r.x <= 0 && r.y <= 0 && r.w >= scene.width && r.h >= scene.height) continue;
    d.push(makeGuideDesc('vertical', r.x), makeGuideDesc('vertical', r.x + r.w), makeGuideDesc('horizontal', r.y), makeGuideDesc('horizontal', r.y + r.h));
  }
  await bp(d);
}

class SceneRenderer {
  calls = 0;
  private done = 0;
  private readonly total: number;
  private readonly opts: RenderOptions;
  private readonly scene: Scene;
  private readonly styles: Record<TextRole, TextStyle>;
  private readonly fonts: FontCheck;
  private readonly batchSize: number;

  constructor(scene: Scene, styles: Record<TextRole, TextStyle>, fonts: FontCheck, opts: RenderOptions) {
    this.scene = scene;
    this.styles = styles;
    this.fonts = fonts;
    this.opts = opts;
    const c = countNodes(scene.root);
    this.total = c.groups + c.texts + c.shapes;
    this.batchSize = opts.batchSize ?? 60;
  }

  private check(): void {
    if (this.opts.ctx.isCancelled) throw new CancelledError();
  }

  private tick(n: number, label: string): void {
    this.done += n;
    this.opts.onProgress?.({ done: this.done, total: this.total, label });
  }

  private leafDescs(n: Exclude<SceneNode, SceneGroup>): Descriptor[] {
    return leafDescriptors(n, this.scene, this.styles, this.fonts);
  }

  /** Crée le groupe `g` dans le groupe `parentId` (ou à la racine) et renvoie son identifiant. */
  async group(g: SceneGroup, parentId: number | null): Promise<number> {
    this.check();
    // Point de départ : à la racine, on sélectionne le calque du haut de la pile (jamais
    // « Désélectionner les calques », indisponible dans un document ne contenant que l'arrière-plan).
    let head: Descriptor[] = [];
    if (parentId === null) {
      const top = ps().app.activeDocument?.layers?.[0];
      if (top) head = [selectLayerDesc(top.id)];
    } else head = [selectLayerDesc(parentId)];
    const res = await bp([...head, makeGroupDesc(g.name), getActiveLayerIdDesc()]);
    this.calls += 2;
    const id = res[res.length - 1]?.layerID as number;
    if (typeof id !== 'number') throw new Error(t('Impossible de créer le groupe « {0} ».', { 0: g.name }));
    await ensureParent(id, parentId);
    this.tick(1, g.name);
    // Création du bas vers le haut : chaque nouvel élément est placé au-dessus du précédent.
    let pending: Descriptor[] = [];
    let pendingCount = 0;
    let first = true;
    const flush = async (): Promise<void> => {
      if (!pending.length) return;
      this.check();
      if (first) {
        // Premier élément seul, puis contrôle de son rangement dans le groupe.
        const one = pending.splice(0, 2);
        const r = await bp([selectLayerDesc(id), ...one, getActiveLayerIdDesc()]);
        this.calls += 2;
        const leafId = r[r.length - 1]?.layerID as number;
        if (typeof leafId === 'number') await ensureParent(leafId, id);
        first = false;
      }
      if (pending.length) {
        await bp(pending);
        this.calls++;
      }
      this.tick(pendingCount, g.name);
      pending = [];
      pendingCount = 0;
    };
    for (let i = g.children.length - 1; i >= 0; i--) {
      const c = g.children[i];
      if (c.kind === 'group') {
        await flush();
        await this.group(c, id);
        first = true; // il faut re-sélectionner le groupe parent avant les éléments suivants
      } else {
        pending.push(...this.leafDescs(c));
        pendingCount++;
        // Après un lot, le dernier calque créé reste actif dans le groupe : pas de re-sélection nécessaire.
        if (pendingCount >= this.batchSize) await flush();
      }
    }
    await flush();
    return id;
  }
}

/** Recherche récursive d'un calque par identifiant. */
export function findLayer(layers: any[] | undefined, id: number): any | null { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!layers) return null;
  for (const l of layers) {
    if (l.id === id) return l;
    const f = findLayer(l.layers, id);
    if (f) return f;
  }
  return null;
}

/**
 * Vérifie qu'un calque est rangé dans `parentId` (null = racine du document) et le déplace sinon.
 * Garantit la structure des calques quelle que soit la sélection de départ dans le document.
 */
export async function ensureParent(layerId: number, parentId: number | null): Promise<void> {
  const [r] = await bp([{ _obj: 'get', _target: [{ _property: 'parentLayerID' }, { _ref: 'layer', _id: layerId }] }]);
  const actual = typeof r?.parentLayerID === 'number' ? r.parentLayerID : -1;
  const expected = parentId ?? -1;
  if (actual === expected) return;
  const { app, constants } = ps();
  const doc = app.activeDocument;
  const layer = findLayer(doc.layers, layerId);
  if (!layer) return;
  if (parentId === null) {
    if (doc.layers[0] && doc.layers[0].id !== layerId) layer.move(doc.layers[0], constants.ElementPlacement.PLACEBEFORE);
  } else {
    const parent = findLayer(doc.layers, parentId);
    if (parent) layer.move(parent, constants.ElementPlacement.PLACEINSIDE);
  }
  await bp([selectLayerDesc(layerId)]);
}

export interface RenderResult {
  rootId: number;
  missingFonts: string[];
  layers: number;
  ms: number;
  /** Nombre d'appels batchPlay effectués. */
  calls: number;
  /** true si la méthode rapide a dû être abandonnée au profit de la méthode pas à pas. */
  fallback: boolean;
  /** Raison de l'abandon de la méthode rapide (diagnostic). */
  fallbackReason?: string;
}

/** Taille des lots de la méthode rapide (descripteurs par appel batchPlay). */
const FAST_CHUNK = 400;

function leafDescriptors(n: Exclude<SceneNode, SceneGroup>, scene: Scene, styles: Record<TextRole, TextStyle>, fonts: FontCheck): Descriptor[] {
  if (n.kind === 'text') return [textLayerDesc(n, scene.width, scene.height, scene.dpi, styles, fonts.resolve), setActiveLayerDesc(n.name, n.style.opacity)];
  return [shapeLayerDesc(n), setActiveLayerDesc(n.name, n.opacity)];
}

/** Structure réelle (DOM Photoshop) d'un groupe, sur `depth` niveaux. */
function domStructure(layer: any, depth: number): StructNode { // eslint-disable-line @typescript-eslint/no-explicit-any
  const kids = layer.layers as any[] | undefined; // eslint-disable-line @typescript-eslint/no-explicit-any
  return { name: String(layer.name), children: depth > 0 ? (kids ?? []).map((k) => domStructure(k, depth - 1)) : undefined };
}

/**
 * Méthode rapide : le groupe racine est créé et vérifié, puis TOUT le reste est envoyé en quelques
 * lots de FAST_CHUNK descripteurs. Les groupes parents sont resélectionnés par nom temporaire.
 * Renvoie l'identifiant du groupe racine et le nombre d'appels, ou une différence de structure.
 */
async function renderFast(s: Scene, styles: Record<TextRole, TextStyle>, fonts: FontCheck, opts: RenderOptions, state: { rootId?: number }): Promise<{ rootId: number; calls: number; diff: string | null }> {
  const tag = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const top = ps().app.activeDocument?.layers?.[0];
  const res = await bp([...(top ? [selectLayerDesc(top.id)] : []), makeGroupDesc(`${s.root.name} ⟦${tag}⟧`), getActiveLayerIdDesc()]);
  const rootId = res[res.length - 1]?.layerID as number;
  if (typeof rootId !== 'number') throw new Error(t('Impossible de créer le groupe du calendrier.'));
  state.rootId = rootId;
  await ensureParent(rootId, null);
  // Sonde : un élément créé quand le groupe est sélectionné doit se ranger DANS ce groupe.
  // Si cette version de Photoshop se comporte autrement, on abandonne avant d'envoyer les lots.
  const probe = await bp([selectLayerDesc(rootId), makeGroupDesc(`sonde ⟦${tag}⟧`), getActiveLayerIdDesc(), { _obj: 'get', _target: [{ _property: 'parentLayerID' }, { _ref: 'layer', _enum: 'ordinal', _value: 'targetEnum' }], _options: { dialogOptions: 'dontDisplay' } }]);
  const probeId = probe[2]?.layerID as number;
  const probeParent = probe[3]?.parentLayerID as number;
  if (typeof probeId === 'number') await bp([deleteLayerDesc(probeId)]);
  if (probeParent !== rootId) return { rootId, calls: 6, diff: t('les nouveaux calques ne se rangent pas dans le groupe sélectionné') };
  // Groupe masqué pendant la construction : Photoshop ne recompose pas l'image à chaque calque.
  await bp([hideLayerDesc(rootId), selectLayerDesc(rootId)]);
  let calls = 6;
  const plan = buildPlan(s.root, selectLayerDesc(rootId), (n) => leafDescriptors(n, s, styles, fonts), tag);
  const total = plan.descs.length;
  for (let i = 0; i < total; i += FAST_CHUNK) {
    if (opts.ctx.isCancelled) throw new CancelledError();
    await bp(plan.descs.slice(i, i + FAST_CHUNK));
    calls++;
    const done = Math.min(total, i + FAST_CHUNK);
    opts.onProgress?.({ done: Math.round((done / total) * plan.items), total: plan.items + 1, label: t('Création des calques') });
  }
  await bp([
    ...plan.renames,
    { _obj: 'set', _target: [{ _ref: 'layer', _id: rootId }], to: { _obj: 'layer', name: s.root.name }, _options: { dialogOptions: 'dontDisplay' } },
    { _obj: 'show', null: [{ _ref: 'layer', _id: rootId }], _options: { dialogOptions: 'dontDisplay' } },
    selectLayerDesc(rootId),
  ]);
  calls++;
  // Vérification : premier niveau complet, puis deux premiers sous-groupes en profondeur.
  const rootLayer = findLayer(ps().app.activeDocument.layers, rootId);
  let diff: string | null = rootLayer ? diffStructure(sceneStructure(s.root, 1), domStructure(rootLayer, 1)) : t('groupe racine introuvable');
  if (!diff && rootLayer) {
    const groups = s.root.children.filter((c) => c.kind === 'group') as SceneGroup[];
    const kids = (rootLayer.layers ?? []) as any[]; // eslint-disable-line @typescript-eslint/no-explicit-any
    for (const g of groups.slice(0, 2)) {
      const k = kids.find((x) => x.name === g.name);
      diff = k ? diffStructure(sceneStructure(g, 3), domStructure(k, 3)) : t('{0} introuvable', { 0: g.name });
      if (diff) break;
    }
  }
  opts.onProgress?.({ done: plan.items + 1, total: plan.items + 1, label: t('Vérification') });
  return { rootId, calls, diff };
}

/**
 * Dessine `scene` dans le document actif (qui doit être `doc`), éventuellement mise à l'échelle et
 * décalée (insertion dans une zone).
 */
export async function renderScene(
  scene: Scene,
  styles: Record<TextRole, TextStyle>,
  opts: RenderOptions,
  placement?: { scale: number; dx: number; dy: number; docW: number; docH: number },
  extra?: { rotate180?: boolean; hidden?: boolean },
): Promise<RenderResult> {
  const t0 = Date.now();
  let s = scene;
  if (placement) {
    s = { ...scene, width: placement.docW, height: placement.docH, root: transformNode(scene.root, placement.scale, placement.dx, placement.dy) as SceneGroup };
  }
  const fonts = buildFontCheck();
  let rootId = -1;
  let calls = 0;
  let fallback = false;
  let reason: string | null = null;
  const state: { rootId?: number } = {};
  const topBefore = new Set<number>(((ps().app.activeDocument?.layers ?? []) as { id: number }[]).map((l) => l.id));
  try {
    const fast = await renderFast(s, styles, fonts, opts, state);
    rootId = fast.rootId;
    calls = fast.calls;
    reason = fast.diff ? t('structure inattendue ({0})', { 0: fast.diff }) : null;
  } catch (e) {
    // Une annulation reste une annulation ; toute autre erreur déclenche le repli.
    if (e instanceof CancelledError || opts.ctx.isCancelled) throw e;
    reason = t('erreur Photoshop ({0})', { 0: e instanceof Error ? e.message : String(e) });
  }
  if (reason) {
    // On efface ce que la méthode rapide a créé, puis on refait pas à pas, avec contrôle de chaque groupe.
    console.warn('[GIR Calendar] Méthode rapide abandonnée :', reason);
    // Suppression de tout ce que la méthode rapide a créé : le groupe racine et tout élément apparu
    // à la racine du document pendant ce rendu (les calques existants avant ne sont jamais touchés).
    try {
      const created = ((ps().app.activeDocument?.layers ?? []) as { id: number }[]).map((l) => l.id).filter((id) => !topBefore.has(id));
      if (typeof state.rootId === 'number' && !created.includes(state.rootId) && findLayer(ps().app.activeDocument.layers, state.rootId)) created.push(state.rootId);
      if (created.length) await bp(created.map((id) => deleteLayerDesc(id)));
    } catch (e2) {
      console.error('[GIR Calendar] Nettoyage du calendrier partiel impossible', e2);
    }
    const r = new SceneRenderer(s, styles, fonts, opts);
    rootId = await r.group(s.root, null);
    calls += r.calls;
    fallback = true;
  }
  if (extra?.rotate180) {
    // Rotation de 180° autour du centre du document (chevalet : verso tête-bêche).
    await bp([selectLayerDesc(rootId)]);
    const layer = ps().app.activeDocument.activeLayers[0];
    const b = layer.boundsNoEffects ?? layer.bounds;
    const cx = (b.left + b.right) / 2;
    const cy = (b.top + b.bottom) / 2;
    await bp([rotateActiveDesc(180), offsetActiveDesc(s.width - 2 * cx, s.height - 2 * cy)]);
  }
  if (extra?.hidden) await bp([hideLayerDesc(rootId)]);
  const c = countNodes(s.root);
  return { rootId, missingFonts: [...fonts.missing], layers: c.groups + c.texts + c.shapes, ms: Date.now() - t0, calls, fallback, fallbackReason: reason ?? undefined };
}

/**
 * Exécute `fn` en mode modal avec une seule étape d'historique pour `docId` (créée paresseusement).
 * Si l'utilisateur annule, toutes les modifications de l'étape sont annulées.
 */
export async function runModal<T>(
  commandName: string,
  fn: (ctx: ExecCtx, history: { suspend: (docId: number, name: string) => Promise<void> }) => Promise<T>,
): Promise<T> {
  const { core } = ps();
  return core.executeAsModal(
    async (rawCtx: ExecCtx) => {
      panelCancel = false;
      const ctx: ExecCtx = {
        get isCancelled() {
          return rawCtx.isCancelled || panelCancel;
        },
        reportProgress: rawCtx.reportProgress?.bind(rawCtx),
        hostControl: rawCtx.hostControl,
      };
      const suspensions: number[] = [];
      const history = {
        suspend: async (docId: number, name: string): Promise<void> => {
          if (!ctx.hostControl) return;
          suspensions.push(await ctx.hostControl.suspendHistory({ documentID: docId, name }));
        },
      };
      try {
        const out = await fn(ctx, history);
        for (const id of suspensions) await ctx.hostControl?.resumeHistory(id, true);
        return out;
      } catch (e) {
        for (const id of suspensions) {
          try {
            await ctx.hostControl?.resumeHistory(id, false);
          } catch (e2) {
            console.error('[GIR Calendar] Restauration de l’historique impossible', e2);
          }
        }
        throw e;
      }
    },
    { commandName },
  );
}
