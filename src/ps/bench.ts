/**
 * Banc d'essai réel dans Photoshop (Préférences › Banc d'essai).
 * Exécute les scénarios de validation dans des documents TEMPORAIRES créés par le plugin, mesure
 * les temps, compare l'aperçu (géométrie de la scène) au résultat Photoshop, puis referme tout.
 * Les documents de l'utilisateur ne sont jamais touchés (vérifié à la fin).
 */
import type { CalendarConfig } from '../model/types.ts';
import { applyPatch, defaultConfig } from '../model/defaults.ts';
import { pxToPt } from '../model/units.ts';
import { buildAnnotations } from '../engine/events.ts';
import { buildScene, paginate } from '../layout/layout.ts';
import type { SceneGroup, SceneText } from '../layout/scene.ts';
import { bp, findLayer, requestCancel, runModal, CancelledError } from './render.ts';
import { generate, listCalendars, undoGeneration, updateCalendar, type GenerateReport } from './generate.ts';
import { decimal, t } from '../i18n/i18n.ts';

const ps = (): any => require('photoshop'); // eslint-disable-line @typescript-eslint/no-explicit-any
const uxp = (): any => require('uxp'); // eslint-disable-line @typescript-eslint/no-explicit-any

export interface BenchLine {
  ok: boolean | null; // null = information
  text: string;
}

type Log = (l: BenchLine) => void;

function openDocIds(): number[] {
  return Array.from(ps().app.documents as Iterable<{ id: number }>).map((d) => d.id);
}

function docById(id: number): any { // eslint-disable-line @typescript-eslint/no-explicit-any
  return Array.from(ps().app.documents as Iterable<{ id: number }>).find((d) => d.id === id);
}

function findByName(layers: any[] | undefined, name: string): any { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!layers) return null;
  for (const l of layers) {
    if (l.name === name) return l;
    const f = findByName(l.layers, name);
    if (f) return f;
  }
  return null;
}

function sceneText(g: SceneGroup, name: string): SceneText | null {
  for (const c of g.children) {
    if (c.kind === 'text' && c.name === name) return c;
    if (c.kind === 'group') {
      const f = sceneText(c, name);
      if (f) return f;
    }
  }
  return null;
}

const fmtS = (ms: number): string => `${decimal((ms / 1000).toFixed(2))} s`;

/** Compare un texte de la scène (aperçu) au calque Photoshop correspondant. */
function compareText(doc: any, scene: ReturnType<typeof buildScene>, name: string, log: Log): void { // eslint-disable-line @typescript-eslint/no-explicit-any
  const tpl = sceneText(scene.root, name);
  const l = findByName(doc.layers, name);
  if (!tpl || !l) {
    log({ ok: false, text: t('Aperçu ↔ Photoshop : calque « {0} » introuvable', { 0: name }) });
    return;
  }
  const b = l.boundsNoEffects ?? l.bounds;
  const cx = (b.left + b.right) / 2;
  const ax = tpl.align === 'center' ? cx : tpl.align === 'left' ? b.left : b.right;
  const dx = Math.abs(ax - tpl.x);
  const tolX = scene.width * 0.006;
  log({ ok: dx <= tolX, text: t('Aperçu ↔ Photoshop « {0} » : écart horizontal {1} px (tolérance {2} px)', { 0: name, 1: dx.toFixed(1), 2: tolX.toFixed(1) }) });
  const top = b.top;
  const expectTop = tpl.y - tpl.sizePx * 0.71;
  const dy = Math.abs(top - expectTop);
  const tolY = tpl.sizePx * 0.25;
  log({ ok: dy <= tolY, text: t('Aperçu ↔ Photoshop « {0} » : écart vertical {1} px (tolérance {2} px)', { 0: name, 1: dy.toFixed(1), 2: tolY.toFixed(1) }) });
  try {
    const got = Number(l.textItem.characterStyle.size);
    const exp = pxToPt(tpl.sizePx, scene.dpi);
    const ok = Math.abs(got - exp) / exp < 0.05;
    log({ ok, text: t('Typographie « {0} » : {1} pt obtenu, {2} pt attendu', { 0: name, 1: got.toFixed(2), 2: exp.toFixed(2) }) });
    const font = String(l.textItem.characterStyle.font ?? '');
    if (font) log({ ok: null, text: t('Police « {0} » : {1} (demandée : {2})', { 0: name, 1: font, 2: tpl.style.font }) });
  } catch (e) {
    log({ ok: false, text: t('Typographie « {0} » illisible : {1}', { 0: name, 1: String(e) }) });
  }
}

async function step(title: string, log: Log, fn: () => Promise<void>): Promise<void> {
  log({ ok: null, text: `— ${title}` });
  try {
    await fn();
  } catch (e) {
    log({ ok: false, text: `${title} : ${e instanceof Error ? e.message : String(e)}` });
  }
}

export async function runBench(log: Log): Promise<{ passed: number; failed: number; ms: number }> {
  const t0 = Date.now();
  let passed = 0;
  let failed = 0;
  const L: Log = (l) => {
    if (l.ok === true) passed++;
    if (l.ok === false) failed++;
    log(l);
  };
  const userDocs = openDocIds();
  const { app } = ps();
  L({ ok: null, text: t('Photoshop {0} · UXP {1} · {2} document(s) ouvert(s) par l’utilisateur', { 0: app.version, 1: uxp().versions?.uxp ?? '?', 2: userDocs.length }) });
  try {
    const tpl = (document as unknown as { theme?: { getCurrent?: () => string } }).theme?.getCurrent?.();
    L({ ok: null, text: t('Thème de l’interface Photoshop : {0}', { 0: tpl ?? 'inconnu' }) });
  } catch {
    /* sans objet */
  }
  const base = (p: object): CalendarConfig => applyPatch(defaultConfig(2027), { generation: { guides: true, target: 'newDocument' }, ...p } as never);

  // 1. Génération 1, 3, 6, 12 mois + comparaison aperçu / résultat + annulation
  for (const n of [1, 3, 6, 12]) {
    await step(t('Génération {0} mois (A4, standard)', { 0: n }), L, async () => {
      const cfg = base({ period: { monthCount: n } });
      const r: GenerateReport = await generate(cfg);
      const speed = r.layers / Math.max(0.001, r.ms / 1000);
      L({ ok: r.documents === 1 && !r.fallback, text: t('{0} calques en {1} ({2} calques/s) · méthode {3}', { 0: r.layers, 1: fmtS(r.ms), 2: Math.round(speed), 3: r.fallback ? t('pas à pas (REPLI)') : t('rapide') }) });
      const doc = docById(r.undo.docIds[0]);
      const scene = buildScene(cfg, paginate(cfg)[0], buildAnnotations(cfg));
      const root = doc ? findByName(doc.layers, scene.root.name) : null;
      const months = root ? (root.layers ?? []).filter((x: { name: string }) => /^\d\d — /.test(x.name)).length : -1;
      L({ ok: months === n, text: t('Structure : {0} groupe(s) de mois sur {1} attendu(s)', { 0: months, 1: n }) });
      if (doc && n === 12) {
        compareText(doc, scene, 'Année', L);
        compareText(doc, scene, 'Nom du mois', L);
      }
      const u = await undoGeneration(r.undo);
      L({ ok: u.closed === 1, text: t('Annulation de la génération : {0} document fermé', { 0: u.closed }) });
    });
  }

  // 2. Modes rapide et détaillé (performances)
  for (const mode of ['fast', 'detailed'] as const) {
    await step(t('Mode {0} 12 mois', { 0: mode === 'fast' ? t('rapide') : t('détaillé') }), L, async () => {
      const r = await generate(base({ generation: { mode, guides: false } }));
      L({ ok: !r.fallback, text: t('{0} calques en {1} ({2} calques/s)', { 0: r.layers, 1: fmtS(r.ms), 2: Math.round(r.layers / Math.max(0.001, r.ms / 1000)) }) });
      await undoGeneration(r.undo);
    });
  }

  // 3. CMJN, recto-verso, un mois par document, exports
  await step(t('CMJN + recto-verso + exports PSD/JPEG/PNG/PDF'), L, async () => {
    const folder = await uxp().storage.localFileSystem.getTemporaryFolder();
    const before = new Set<string>((await folder.getEntries()).map((e: { name: string }) => e.name));
    const cfg = base({ period: { monthCount: 2 }, page: { monthsPerPage: 1, colorMode: 'cmyk', cropMarks: true }, generation: { duplex: true } });
    const r = await generate(cfg, undefined, { folder, formats: ['psd', 'jpg', 'png', 'pdf'], closeAfterExport: true, jpegQuality: 10, pdfPreset: '' });
    L({ ok: r.documents === 4, text: t('{0} documents (2 mois × recto/verso) en {1}', { 0: r.documents, 1: fmtS(r.ms) }) });
    L({ ok: r.files.length === 16, text: t('{0} fichiers exportés sur 16 attendus', { 0: r.files.length }) });
    const after = (await folder.getEntries()) as { name: string; getMetadata?: () => Promise<{ size: number }>; delete: () => Promise<void> }[];
    const fresh = after.filter((e) => !before.has(e.name) && /^GIR_Calendrier_/.test(e.name));
    let empty = 0;
    for (const f of fresh) {
      try {
        const m = await f.getMetadata?.();
        if (m && m.size === 0) empty++;
      } catch {
        /* métadonnées indisponibles */
      }
    }
    L({ ok: empty === 0, text: t('Fichiers non vides : {0}/{1}', { 0: fresh.length - empty, 1: fresh.length }) });
    L({ ok: r.undo.docIds.length === 0 && r.warnings.every((w) => !/fermé/.test(w)), text: t('Documents fermés après export, historique clôturé sans erreur') });
    for (const f of fresh) {
      try {
        await f.delete();
      } catch {
        /* nettoyage best effort */
      }
    }
  });

  // 4. Annulation pendant la génération
  await step(t('Annulation pendant une génération de 12 documents'), L, async () => {
    const before = openDocIds().length;
    setTimeout(() => requestCancel(), 600);
    try {
      const r = await generate(base({ page: { monthsPerPage: 1 } }));
      L({ ok: null, text: t('Génération terminée avant l’annulation ({0}) : test non concluant, documents refermés.', { 0: fmtS(r.ms) }) });
      await undoGeneration(r.undo);
    } catch (e) {
      L({ ok: e instanceof CancelledError || /annul/i.test(String(e)), text: t('Interrompue : {0}', { 0: e instanceof Error ? e.message : String(e) }) });
    }
    L({ ok: openDocIds().length === before, text: t('Documents restants après annulation : {0}', { 0: openDocIds().length - before }) });
  });

  // 5. Mise à jour d'un calendrier existant (retouche conservée)
  await step(t('Mise à jour d’un calendrier (changement d’année)'), L, async () => {
    const r = await generate(base({ period: { monthCount: 1 } }));
    const doc = docById(r.undo.docIds[0]);
    await runModal(t('Banc d’essai — activation'), async () => {
      app.activeDocument = doc;
    });
    const [cal] = await listCalendars();
    if (!cal) throw new Error(t('calendrier non mémorisé dans le document (XMP)'));
    const u = await updateCalendar(cal.rootId, (c) => ({ ...c, period: { ...c.period, startYear: c.period.startYear + 1 } }));
    const old = findLayer(doc.layers, cal.rootId);
    L({ ok: Boolean(old) && old.visible === false, text: t('Ancienne version conservée et masquée : {0}', { 0: old ? old.name : 'absente' }) });
    L({ ok: u.calendars === 1, text: t('Nouvelle version générée en {0}', { 0: fmtS(u.ms) }) });
    await runModal(t('Banc d’essai — fermeture'), async () => {
      await doc.closeWithoutSaving();
    });
  });

  // 6. Annulation sécurisée : document modifié après génération
  await step(t('Annulation avec document modifié après génération'), L, async () => {
    const r = await generate(base({ period: { monthCount: 1 } }));
    const doc = docById(r.undo.docIds[0]);
    await runModal(t('Banc d’essai — retouche'), async () => {
      app.activeDocument = doc;
      await bp([{ _obj: 'make', _target: [{ _ref: 'layer' }], using: { _obj: 'layer', name: 'Retouche simulée' } }]);
    });
    const u = await undoGeneration(r.undo);
    L({ ok: u.closed === 0 && u.keptModified.length === 1, text: t('Document modifié laissé ouvert : {0}', { 0: u.keptModified.length === 1 ? t('oui') : t('NON') }) });
    if (docById(doc.id)) await runModal(t('Banc d’essai — fermeture'), async () => doc.closeWithoutSaving());
  });

  // 7. Insertion dans un document existant
  await step(t('Insertion dans un document existant + annulation'), L, async () => {
    let doc: any; // eslint-disable-line @typescript-eslint/no-explicit-any
    await runModal(t('Banc d’essai — document témoin'), async () => {
      doc = await app.documents.add({ width: 3000, height: 2000, resolution: 300, name: 'GIR_banc_temoin' });
      await bp([{ _obj: 'make', _target: [{ _ref: 'layer' }], using: { _obj: 'layer', name: 'Témoin utilisateur' } }]);
    });
    const r = await generate(base({ generation: { target: 'activeDocument', guides: false } }));
    const u = await undoGeneration(r.undo);
    const temoin = findByName(doc.layers, 'Témoin utilisateur');
    L({ ok: u.removed === 1 && Boolean(temoin), text: t('Calendrier retiré : {0} · calque témoin intact : {1}', { 0: u.removed, 1: temoin ? t('oui') : t('NON') }) });
    await runModal(t('Banc d’essai — fermeture'), async () => doc.closeWithoutSaving());
  });

  // Contrôle final : documents de l'utilisateur
  const now = openDocIds();
  const lost = userDocs.filter((id) => !now.includes(id));
  const extra = now.filter((id) => !userDocs.includes(id));
  L({ ok: lost.length === 0, text: t('Documents de l’utilisateur intacts : {0}', { 0: lost.length === 0 ? t('oui') : t('{0} fermé(s) !', { 0: lost.length }) }) });
  L({ ok: extra.length === 0, text: t('Documents temporaires restants : {0}', { 0: extra.length }) });
  const ms = Date.now() - t0;
  L({ ok: null, text: t('Banc d’essai terminé en {0} : {1} réussi(s), {2} échec(s).', { 0: fmtS(ms), 1: passed, 2: failed }) });
  return { passed, failed, ms };
}
