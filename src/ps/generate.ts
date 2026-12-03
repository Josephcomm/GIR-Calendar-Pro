/**
 * Orchestration de la génération dans Photoshop : documents, insertion dans une zone, export,
 * mémorisation et mise à jour des calendriers existants.
 */
import type { CalendarConfig } from '../model/types.ts';
import { cloneConfig, defaultConfig } from '../model/defaults.ts';
import { pxToMm } from '../model/units.ts';
import { buildAnnotations } from '../engine/events.ts';
import { buildScene, paginate } from '../layout/layout.ts';
import type { Rect, Scene } from '../layout/scene.ts';
import { addGuides, bp, CancelledError, createDocument, findLayer, renderScene, runModal, type ExecCtx, type RenderProgress } from './render.ts';
import { deleteLayerDesc, getSelectionDesc, hideLayerDesc, selectLayerDesc, type SaveFormat } from './descriptors.ts';
import { existingLayerIds, loadStore, saveStore, type StoredCalendar } from './metadata.ts';
import { exportDocument } from './export.ts';
import { t } from '../i18n/i18n.ts';

const ps = (): any => require('photoshop'); // eslint-disable-line @typescript-eslint/no-explicit-any

export interface ExportRequest {
  folder: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  formats: SaveFormat[];
  closeAfterExport: boolean;
  jpegQuality: number;
  pdfPreset: string;
}

export interface GenerateReport {
  documents: number;
  calendars: number;
  layers: number;
  ms: number;
  missingFonts: string[];
  files: string[];
  warnings: string[];
  /** Méthode pas à pas utilisée (la méthode rapide a été abandonnée). */
  fallback: boolean;
  /** Ce que la génération a créé (pour « Annuler la génération »). */
  undo: GenerationUndo;
}

export interface GenerationUndo {
  /** Documents créés par le plugin (encore ouverts). */
  docIds: number[];
  /** Empreinte de l'historique de chaque document juste après la génération (détection des modifications). */
  marks: Record<number, string>;
  /** Groupes insérés dans un document existant. */
  inserted: { docId: number; rootIds: number[] } | null;
}

export type ProgressFn = (value: number, label: string) => void;

/** Rectangle de la sélection active (px) ou null. */
async function selectionBounds(docId: number): Promise<Rect | null> {
  try {
    const [r] = await bp([getSelectionDesc(docId)]);
    const s = r?.selection;
    if (!s || s.top === undefined) return null;
    const v = (u: { _value: number } | number): number => (typeof u === 'number' ? u : u._value);
    const top = v(s.top), left = v(s.left), bottom = v(s.bottom), right = v(s.right);
    if (right - left < 2 || bottom - top < 2) return null;
    return { x: left, y: top, w: right - left, h: bottom - top };
  } catch {
    return null; // pas de sélection : Photoshop renvoie une erreur sur la propriété
  }
}

/**
 * Prépare une configuration et un placement pour une insertion dans une zone de `doc`.
 * - keepAspect : la page conserve ses proportions, est réduite/agrandie et centrée dans la zone ;
 * - sinon : la mise en page est recalculée pour remplir exactement la zone.
 */
export function planInsertion(cfg: CalendarConfig, area: Rect, docDpi: number): { cfg: CalendarConfig; scale: number; dx: number; dy: number } {
  const c = cloneConfig(cfg);
  c.page.bleed = 0;
  c.page.cropMarks = false;
  c.page.dpi = docDpi;
  if (cfg.generation.keepAspect) {
    const pw = (c.page.width * docDpi) / 25.4;
    const ph = (c.page.height * docDpi) / 25.4;
    const s = Math.min(area.w / pw, area.h / ph);
    return { cfg: c, scale: s, dx: area.x + (area.w - pw * s) / 2, dy: area.y + (area.h - ph * s) / 2 };
  }
  c.page.width = pxToMm(area.w, docDpi);
  c.page.height = pxToMm(area.h, docDpi);
  c.page.format = 'custom';
  return { cfg: c, scale: 1, dx: area.x, dy: area.y };
}

function progressAdapter(onProgress: ProgressFn | undefined, ctx: ExecCtx, pageIndex: number, pageCount: number): (p: RenderProgress) => void {
  return (p) => {
    const v = (pageIndex + p.done / Math.max(1, p.total)) / pageCount;
    onProgress?.(v, `${p.label} (${pageIndex + 1}/${pageCount})`);
    ctx.reportProgress?.({ value: Math.min(1, v), commandName: t('GIR Calendar Pro — {0} %', { 0: Math.round(v * 100) }) });
  };
}

async function remember(doc: any, entry: StoredCalendar): Promise<string | null> { // eslint-disable-line @typescript-eslint/no-explicit-any
  try {
    const store = await loadStore(doc.id);
    const alive = existingLayerIds(doc);
    store.calendars = store.calendars.filter((c) => alive.has(c.rootId) && c.rootId !== entry.rootId);
    store.calendars.push(entry);
    await saveStore(doc.id, store);
    return null;
  } catch (e) {
    console.error('[GIR Calendar] Mémorisation XMP', e);
    return t('Le calendrier est généré mais n’a pas pu être mémorisé dans le document : la mise à jour automatique (année, styles) ne sera pas disponible pour celui-ci.');
  }
}

/** Génère selon `cfg.generation.target`. */
export async function generate(cfg: CalendarConfig, onProgress?: ProgressFn, exp?: ExportRequest): Promise<GenerateReport> {
  const t0 = Date.now();
  const ann = buildAnnotations(cfg);
  const pages = paginate(cfg);
  const report: GenerateReport = { documents: 0, calendars: 0, layers: 0, ms: 0, missingFonts: [], files: [], warnings: [], fallback: false, undo: { docIds: [], marks: {}, inserted: null } };
  const missing = new Set<string>();
  const { app } = ps();
  let toClose: any[] = []; // eslint-disable-line @typescript-eslint/no-explicit-any

  await runModal(t('GIR Calendar Pro — génération'), async (ctx, history) => {
    const created: any[] = []; // eslint-disable-line @typescript-eslint/no-explicit-any
    try {
      if (cfg.generation.target === 'newDocument') {
        for (let i = 0; i < pages.length; i++) {
          if (ctx.isCancelled) throw new CancelledError();
          const page = pages[i];
          const scene: Scene = buildScene(cfg, page, ann);
          const doc = await createDocument(scene, cfg.page.colorMode, cfg.generation.transparent);
          created.push(doc);
          report.documents++;
          await history.suspend(doc.id, t('GIR Calendar Pro — {0}', { 0: scene.root.name }));
          if (cfg.generation.guides) await addGuides(scene);
          const r = await renderScene(scene, cfg.styles, { ctx, onProgress: progressAdapter(onProgress, ctx, i, pages.length) }, undefined, {
            rotate180: page.side === 'verso' && cfg.generation.versoRotate,
          });
          r.missingFonts.forEach((f) => missing.add(f));
          if (r.fallback) report.fallback = true;
          report.layers += r.layers;
          report.calendars++;
          report.undo.docIds.push(doc.id);
          const w = await remember(doc, { rootId: r.rootId, name: scene.root.name, config: cfg, page: i, placement: null, createdAt: new Date().toISOString() });
          if (w) report.warnings.push(w);
          if (exp) {
            report.files.push(...(await exportDocument(doc, exp.folder, scene.fileName, exp.formats, { jpegQuality: exp.jpegQuality, pdfPreset: exp.pdfPreset })));
          }
        }
      } else {
        const doc = app.activeDocument;
        if (!doc) throw new Error(t('Aucun document ouvert : ouvrez un document ou choisissez « Nouveau document ».'));
        let area: Rect = { x: 0, y: 0, w: doc.width, h: doc.height };
        if (cfg.generation.target === 'selection') {
          const sel = await selectionBounds(doc.id);
          if (!sel) throw new Error(t('Aucune sélection active : tracez une sélection rectangulaire dans le document, puis relancez.'));
          area = sel;
        }
        await history.suspend(doc.id, t('GIR Calendar Pro — insertion'));
        const plan = planInsertion(cfg, area, doc.resolution);
        const ann2 = buildAnnotations(plan.cfg);
        for (let i = 0; i < pages.length; i++) {
          if (ctx.isCancelled) throw new CancelledError();
          const scene = buildScene(plan.cfg, pages[i], ann2);
          const r = await renderScene(
            scene,
            plan.cfg.styles,
            { ctx, onProgress: progressAdapter(onProgress, ctx, i, pages.length) },
            { scale: plan.scale, dx: plan.dx, dy: plan.dy, docW: doc.width, docH: doc.height },
            { hidden: i > 0, rotate180: pages[i].side === 'verso' && cfg.generation.versoRotate },
          );
          r.missingFonts.forEach((f) => missing.add(f));
          if (r.fallback) report.fallback = true;
          report.layers += r.layers;
          report.calendars++;
          if (!report.undo.inserted) report.undo.inserted = { docId: doc.id, rootIds: [] };
          report.undo.inserted.rootIds.push(r.rootId);
          const w = await remember(doc, { rootId: r.rootId, name: scene.root.name, config: cfg, page: i, placement: area, createdAt: new Date().toISOString() });
          if (w) report.warnings.push(w);
        }
        if (pages.length > 1) report.warnings.push(t('{0} calendriers ont été insérés ; seul le premier est visible (les autres sont masqués dans le panneau Calques).', { 0: pages.length }));
        if (exp) report.files.push(...(await exportDocument(doc, exp.folder, buildScene(cfg, pages[0], ann).fileName, exp.formats, { jpegQuality: exp.jpegQuality, pdfPreset: exp.pdfPreset })));
      }
    } catch (e) {
      // Annulation / erreur : les documents créés par le plugin sont refermés sans enregistrement.
      for (const d of created) {
        try {
          await d.closeWithoutSaving();
        } catch (e2) {
          console.error('[GIR Calendar] Fermeture du document', e2);
        }
      }
      throw e;
    }
    if (exp?.closeAfterExport) toClose = created.slice();
  });

  // Fermeture APRÈS la clôture de l'historique : fermer un document dont l'historique est encore
  // suspendu provoquerait une erreur au moment de valider l'étape d'historique.
  if (toClose.length) {
    await runModal(t('GIR Calendar Pro — fermeture des documents exportés'), async () => {
      for (const d of toClose) {
        try {
          await d.closeWithoutSaving();
        } catch (e) {
          report.warnings.push(t('Un document exporté n’a pas pu être fermé.'));
          console.error('[GIR Calendar] Fermeture après export', e);
        }
      }
    });
    report.undo.docIds = [];
  }

  // Empreinte de l'historique après génération : sert à ne jamais fermer un document modifié ensuite.
  for (const id of [...report.undo.docIds, ...(report.undo.inserted ? [report.undo.inserted.docId] : [])]) {
    const m = historyMark(id);
    if (m) report.undo.marks[id] = m;
  }
  report.missingFonts = [...missing];
  if (report.fallback) report.warnings.push(t('La méthode rapide a été abandonnée pour cette version de Photoshop : génération pas à pas (plus lente). Merci de le signaler.'));
  if (report.missingFonts.length) report.warnings.push(t('Polices introuvables, remplacées par Arial : {0}.', { 0: report.missingFonts.join(', ') }));
  report.ms = Date.now() - t0;
  return report;
}

/** Empreinte de l'historique d'un document (nombre d'états + état actif), ou '' si indisponible. */
export function historyMark(docId: number): string {
  try {
    const d = Array.from(ps().app.documents as Iterable<{ id: number; historyStates?: unknown[]; activeHistoryState?: { id: number } }>).find((x) => x.id === docId);
    if (!d) return '';
    return `${d.historyStates?.length ?? '?'}:${d.activeHistoryState?.id ?? '?'}`;
  } catch {
    return '';
  }
}

export interface UndoResult {
  closed: number;
  removed: number;
  /** Documents laissés ouverts car modifiés depuis la génération. */
  keptModified: string[];
}

/**
 * Annule la dernière génération.
 * - Documents créés par le plugin : fermés SEULEMENT s'ils n'ont pas été modifiés depuis la
 *   génération (historique identique) ou s'ils ne contiennent aucune modification non enregistrée.
 *   Sinon ils restent ouverts et sont signalés : aucun travail n'est jamais perdu.
 * - Calendriers insérés dans un document existant : supprimés en une étape d'historique
 *   (annulable par Ctrl/Cmd + Z dans Photoshop). Rien d'autre n'est touché.
 */
export async function undoGeneration(u: GenerationUndo): Promise<UndoResult> {
  const { app } = ps();
  const res: UndoResult = { closed: 0, removed: 0, keptModified: [] };
  await runModal(t('GIR Calendar Pro — annulation de la génération'), async (_ctx, history) => {
    for (const id of u.docIds) {
      const d = Array.from(app.documents as Iterable<{ id: number; title?: string; saved?: boolean; closeWithoutSaving: () => Promise<void> }>).find((x) => x.id === id);
      if (!d) continue;
      const mark = historyMark(id);
      const untouched = Boolean(u.marks[id]) && mark === u.marks[id];
      if (untouched || d.saved === true) {
        await d.closeWithoutSaving();
        res.closed++;
      } else {
        res.keptModified.push(d.title ?? t('document {0}', { 0: id }));
      }
    }
    if (u.inserted) {
      const d = Array.from(app.documents as Iterable<{ id: number; layers: unknown[] }>).find((x) => x.id === u.inserted?.docId);
      if (d) {
        app.activeDocument = d;
        await history.suspend(d.id, t('GIR Calendar Pro — annulation'));
        const alive = existingLayerIds(d);
        const ids = u.inserted.rootIds.filter((id) => alive.has(id));
        if (ids.length) await bp(ids.map((id) => deleteLayerDesc(id)));
        res.removed = ids.length;
        try {
          const store = await loadStore(d.id);
          store.calendars = store.calendars.filter((c) => !ids.includes(c.rootId));
          await saveStore(d.id, store);
        } catch (e) {
          console.warn('[GIR Calendar] Métadonnées non mises à jour', e);
        }
      }
    }
  });
  return res;
}

/** Calendriers mémorisés dans le document actif (et encore présents). */
export async function listCalendars(): Promise<StoredCalendar[]> {
  const doc = ps().app.activeDocument;
  if (!doc) return [];
  const store = await loadStore(doc.id);
  const alive = existingLayerIds(doc);
  return store.calendars.filter((c) => alive.has(c.rootId));
}

/**
 * Reconstruit un calendrier existant avec une nouvelle configuration (année, couleurs, typographie…),
 * à la même place et au même niveau de la pile. Seul le groupe du calendrier est remplacé : les autres
 * calques du document ne sont jamais modifiés.
 */
export async function updateCalendar(rootId: number, mutate: (c: CalendarConfig) => CalendarConfig, onProgress?: ProgressFn): Promise<GenerateReport> {
  const t0 = Date.now();
  const { app } = ps();
  const report: GenerateReport = { documents: 0, calendars: 0, layers: 0, ms: 0, missingFonts: [], files: [], warnings: [], fallback: false, undo: { docIds: [], marks: {}, inserted: null } };
  await runModal(t('GIR Calendar Pro — mise à jour'), async (ctx, history) => {
    const doc = app.activeDocument;
    if (!doc) throw new Error(t('Aucun document ouvert.'));
    const store = await loadStore(doc.id);
    const entry = store.calendars.find((c) => c.rootId === rootId);
    if (!entry) throw new Error(t('Ce calendrier n’est pas reconnu (métadonnées absentes).'));
    const cfg = mutate(cloneConfig(entry.config));
    await history.suspend(doc.id, t('GIR Calendar Pro — mise à jour'));
    const pages = paginate(cfg);
    const page = pages[Math.min(entry.page, pages.length - 1)];
    let scene: Scene;
    let placement: { scale: number; dx: number; dy: number; docW: number; docH: number } | undefined;
    let styles = cfg.styles;
    if (entry.placement) {
      const plan = planInsertion(cfg, entry.placement, doc.resolution);
      scene = buildScene(plan.cfg, page, buildAnnotations(plan.cfg));
      placement = { scale: plan.scale, dx: plan.dx, dy: plan.dy, docW: doc.width, docH: doc.height };
      styles = plan.cfg.styles;
    } else {
      scene = buildScene(cfg, page, buildAnnotations(cfg));
      if (Math.abs(scene.width - doc.width) > 1 || Math.abs(scene.height - doc.height) > 1) {
        // Le format a changé : on centre la nouvelle page dans le document existant.
        const s = Math.min(doc.width / scene.width, doc.height / scene.height);
        placement = { scale: s, dx: (doc.width - scene.width * s) / 2, dy: (doc.height - scene.height * s) / 2, docW: doc.width, docH: doc.height };
        report.warnings.push(t('Les dimensions de page ont changé : le calendrier a été mis à l’échelle dans le document existant.'));
      }
    }
    const r = await renderScene(scene, styles, { ctx, onProgress: (p) => onProgress?.(p.done / Math.max(1, p.total), p.label) }, placement, {
      rotate180: page.side === 'verso' && cfg.generation.versoRotate,
    });
    // L'ancienne version n'est JAMAIS supprimée : elle est masquée et renommée, juste sous la
    // nouvelle, pour conserver toutes les retouches manuelles faites dans Photoshop.
    const oldName = t('{0} — version précédente (masquée)', { 0: entry.name });
    await bp([hideLayerDesc(rootId), { _obj: 'set', _target: [{ _ref: 'layer', _id: rootId }], to: { _obj: 'layer', name: oldName }, _options: { dialogOptions: 'dontDisplay' } }]);
    try {
      const oldLayer = findLayer(doc.layers, rootId);
      const created = findLayer(doc.layers, r.rootId);
      if (oldLayer && created) created.move(oldLayer, ps().constants.ElementPlacement.PLACEBEFORE);
    } catch (e) {
      report.warnings.push(t('Le calendrier mis à jour a été placé en haut de la pile des calques.'));
      console.warn('[GIR Calendar] Repositionnement', e);
    }
    report.warnings.push(t('L’ancienne version est conservée, masquée, sous le nom « {0} » : vos retouches manuelles y sont intactes. Supprimez-la quand vous n’en avez plus besoin.', { 0: oldName }));
    await bp([selectLayerDesc(r.rootId)]);
    entry.rootId = r.rootId;
    entry.config = cfg;
    entry.name = scene.root.name;
    store.calendars = store.calendars.filter((c) => c.rootId !== rootId && c.rootId !== r.rootId).concat(entry);
    await saveStore(doc.id, store);
    report.calendars = 1;
    report.layers = r.layers;
    report.missingFonts = r.missingFonts;
    report.fallback = r.fallback;
  });
  if (report.missingFonts.length) report.warnings.push(t('Polices introuvables, remplacées par Arial : {0}.', { 0: report.missingFonts.join(', ') }));
  report.ms = Date.now() - t0;
  return report;
}

/**
 * Autodiagnostic : vérifie dans un document temporaire que les API utilisées répondent comme prévu
 * (texte, forme, groupe, historique, métadonnées). Le document est refermé ensuite.
 */
export async function selfTest(): Promise<string[]> {
  const lines: string[] = [];
  const { app, constants, core } = ps();
  lines.push(t('Photoshop {0} — UXP {1}', { 0: app.version, 1: require('uxp').versions?.uxp ?? '?' }));
  await core.executeAsModal(async (ctx: ExecCtx) => {
    const doc = await app.documents.add({ name: 'GIR_Calendar_autodiagnostic', width: 1200, height: 900, resolution: 300, mode: constants.NewDocumentMode.RGB, fill: constants.DocumentFill.WHITE });
    try {
      const sid = await ctx.hostControl?.suspendHistory({ documentID: doc.id, name: t('Autodiagnostic') });
      const cfg = defaultConfig(2027);
      cfg.period.monthCount = 1;
      cfg.page.width = (1200 * 25.4) / 300;
      cfg.page.height = (900 * 25.4) / 300;
      cfg.page.bleed = 0;
      cfg.page.marginTop = cfg.page.marginBottom = cfg.page.marginLeft = cfg.page.marginRight = 5;
      const scene = buildScene(cfg, paginate(cfg)[0], buildAnnotations(cfg));
      const r = await renderScene(scene, cfg.styles, { ctx });
      lines.push(t('✔ {0} éléments créés en {1} ms · {2} appels · méthode {3}', { 0: r.layers, 1: r.ms, 2: r.calls, 3: r.fallback ? t('pas à pas (repli)') : t('rapide') }));
      // Vérifie la taille réelle d'un texte (cohérence pt / résolution)
      const find = (ls: any[], name: string): any => { // eslint-disable-line @typescript-eslint/no-explicit-any
        for (const l of ls) {
          if (l.name === name) return l;
          if (l.layers) {
            const f = find(l.layers, name);
            if (f) return f;
          }
        }
        return null;
      };
      const year = find(doc.layers, 'Année');
      if (year?.textItem) {
        const expected = (scene.root.children[0] as { children: { sizePx: number }[] }).children[0].sizePx * (72 / 300);
        const got = year.textItem.characterStyle.size;
        const ok = Math.abs(got - expected) / expected < 0.05;
        lines.push(t('{0} Taille du texte : attendu {1} pt, obtenu {2} pt', { 0: ok ? '✔' : '✖', 1: expected.toFixed(1), 2: Number(got).toFixed(1) }));
      } else lines.push(t('✖ Calque « Année » introuvable'));
      if (sid !== undefined) await ctx.hostControl?.resumeHistory(sid, true);
      const states = doc.historyStates.map((h: { name: string }) => h.name);
      lines.push(t('{0} Historique en une seule étape ({1} états)', { 0: states.includes(t('Autodiagnostic')) ? '✔' : '✖', 1: states.length }));
      await saveStore(doc.id, { version: 1, calendars: [] });
      lines.push(t('✔ Écriture des métadonnées XMP'));
    } finally {
      await doc.closeWithoutSaving();
    }
  }, { commandName: t('GIR Calendar Pro — autodiagnostic') });
  return lines;
}
