import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultConfig, normalizeConfig, applyPatch } from '../src/model/defaults.ts';
import { buildAnnotations } from '../src/engine/events.ts';
import { buildScene, paginate } from '../src/layout/layout.ts';
import { countNodes, type SceneGroup, type SceneNode, type SceneText } from '../src/layout/scene.ts';
import type { CalendarConfig } from '../src/model/types.ts';
import { TEMPLATES } from '../src/model/templates.ts';
import { mmToPx } from '../src/model/units.ts';

function scenes(cfg: CalendarConfig) {
  const ann = buildAnnotations(cfg);
  return paginate(cfg).map((p) => buildScene(cfg, p, ann));
}
function walk(n: SceneNode, f: (n: SceneNode, depth: number) => void, depth = 0): void {
  f(n, depth);
  if (n.kind === 'group') n.children.forEach((c) => walk(c, f, depth + 1));
}
function texts(g: SceneGroup): SceneText[] {
  const out: SceneText[] = [];
  walk(g, (n) => n.kind === 'text' && out.push(n));
  return out;
}
function assertFinite(g: SceneGroup): void {
  walk(g, (n) => {
    if (n.kind === 'text') for (const v of [n.x, n.y, n.sizePx, n.lineStep]) assert.ok(Number.isFinite(v), `${n.name}`);
    if (n.kind === 'rect' || n.kind === 'ellipse') for (const v of [n.x, n.y, n.w, n.h]) assert.ok(Number.isFinite(v) && n.w >= 0 && n.h >= 0, n.name);
  });
}

test('configuration par défaut : 1 page, 12 mois, structure des calques', () => {
  const cfg = defaultConfig(2027);
  const [s] = scenes(cfg);
  assert.equal(s.root.name, 'GIR CALENDAR PRO — 2027');
  const names = s.root.children.map((c) => c.name);
  assert.equal(names[0], 'ANNÉE');
  assert.equal(names[1], '01 — JANVIER');
  assert.equal(names[12], '12 — DÉCEMBRE');
  const jan = s.root.children[1] as SceneGroup;
  assert.deepEqual(jan.children.map((c) => c.name).slice(0, 3), ['Titre', 'Jours de la semaine', 'Dates']);
  const dates = jan.children[2] as SceneGroup;
  assert.ok(dates.children.some((c) => c.name === 'Jours ordinaires'));
  assert.ok(dates.children.some((c) => c.name === 'Jours fériés')); // 1er janvier
  assertFinite(s.root);
  // A4 à 300 dpi + 3 mm de fond perdu
  assert.equal(s.width, Math.round(mmToPx(216, 300)));
  assert.equal(s.height, Math.round(mmToPx(303, 300)));
});

test('tous les textes et formes sont dans le format fini (marges respectées)', () => {
  for (const kind of ['grid', 'list', 'linear'] as const) {
    const cfg = applyPatch(defaultConfig(2027), { layout: { kind } });
    for (const s of scenes(cfg)) {
      walk(s.root, (n) => {
        if (n.name === 'Fond' || n.kind === 'group') return;
        if (n.kind === 'text') {
          assert.ok(n.x >= s.trim.x - 1 && n.x <= s.trim.x + s.trim.w + 1, `${kind} ${n.name} x`);
          assert.ok(n.y >= s.trim.y && n.y + n.lineStep * (n.lines.length - 1) <= s.trim.y + s.trim.h, `${kind} ${n.name} y`);
        } else {
          assert.ok(n.x >= s.trim.x - 2 && n.x + n.w <= s.trim.x + s.trim.w + 2, `${kind} ${n.name}`);
        }
      });
    }
  }
});

test('modes de génération : nombre de calques', () => {
  const base = applyPatch(defaultConfig(2027), { display: { holidays: false } });
  const fast = applyPatch(base, { generation: { mode: 'fast' } });
  const std = applyPatch(base, { generation: { mode: 'standard' } });
  const det = applyPatch(base, { generation: { mode: 'detailed' } });
  const [sf] = scenes(fast);
  const [ss] = scenes(std);
  const [sd] = scenes(det);
  const cf = countNodes(sf.root);
  const cs = countNodes(ss.root);
  const cd = countNodes(sd.root);
  assert.ok(cf.texts <= cs.texts && cs.texts < cd.texts, `${cf.texts} <= ${cs.texts} < ${cd.texts}`);
  assert.ok(cf.groups < cs.groups, 'le mode standard sépare ordinaires / samedis / dimanches');
  // Mode détaillé : un calque par date (365 jours en 2027)
  const dateLayers = texts(sd.root).filter((t) => ['date', 'saturday', 'sunday', 'holiday'].includes(t.role));
  assert.equal(dateLayers.length, 365);
  // Mode rapide : au plus 7 colonnes de dates par mois
  for (const m of sf.root.children.slice(1) as SceneGroup[]) {
    const d = m.children.find((c) => c.name === 'Dates') as SceneGroup;
    assert.ok(d.children.length <= 7);
  }
});

test('mode rapide : chaque date apparaît exactement une fois et dans la bonne colonne', () => {
  const cfg = applyPatch(defaultConfig(2027), { generation: { mode: 'fast' } });
  const [s] = scenes(cfg);
  const aug = s.root.children.find((c) => c.name === '08 — AOÛT') as SceneGroup;
  const cols = ((aug.children.find((c) => c.name === 'Dates') as SceneGroup).children as SceneText[]);
  const all = cols.flatMap((c) => c.lines.map((l) => l.text)).filter(Boolean).map(Number).sort((a, b) => a - b);
  assert.deepEqual(all, Array.from({ length: 31 }, (_, i) => i + 1));
  const sunday = cols.find((c) => c.name === 'Dimanche');
  assert.ok(sunday);
  assert.equal(sunday.lines[0].text, '1'); // 1er août 2027 = dimanche
  assert.equal(sunday.lines[0].role, 'sunday');
  // Les colonnes partagent la même ligne de base et le même pas
  const ys = new Set(cols.map((c) => c.y.toFixed(3)));
  const steps = new Set(cols.map((c) => c.lineStep.toFixed(3)));
  assert.equal(ys.size, 1);
  assert.equal(steps.size, 1);
});

test('alignement à droite : ancre identique pour toutes les dates d’une colonne', () => {
  const cfg = applyPatch(defaultConfig(2027), { generation: { mode: 'detailed' }, layout: { numberAlign: 'right' } });
  const [s] = scenes(cfg);
  const jan = s.root.children[1] as SceneGroup;
  const t = texts(jan).filter((x) => x.role !== 'dayName' && x.role !== 'monthName');
  const byCol = new Map<string, number>();
  for (const x of t) byCol.set(x.x.toFixed(3), (byCol.get(x.x.toFixed(3)) ?? 0) + 1);
  assert.equal(byCol.size, 7);
  assert.ok(t.every((x) => x.align === 'right'));
});

test('dispositions 1×12, 12×1, 2×6, 6×2, 3×4, 4×3 et ordre par colonnes', () => {
  for (const [cols, rows] of [[1, 12], [12, 1], [2, 6], [6, 2], [3, 4], [4, 3]]) {
    const cfg = applyPatch(defaultConfig(2027), { layout: { cols, rows } });
    const [s] = scenes(cfg);
    assert.equal(s.root.children.filter((c) => /^\d\d — /.test(c.name)).length, 12);
    assertFinite(s.root);
  }
  const byCol = applyPatch(defaultConfig(2027), { layout: { cols: 3, rows: 4, order: 'columns' } });
  const [s] = scenes(byCol);
  const title = (i: number) => texts(s.root.children[i] as SceneGroup).find((t) => t.role === 'monthName');
  assert.ok((title(2)?.y ?? 0) > (title(1)?.y ?? 0), 'février sous janvier');
  assert.equal(title(2)?.x, title(1)?.x);
});

test('périodes : 1, 18, 24 mois, multi-années et un mois par page', () => {
  const p18 = applyPatch(defaultConfig(2027), { period: { startMonth: 6, monthCount: 18 }, layout: { cols: 3, rows: 6 } });
  const [s18] = scenes(p18);
  assert.equal(s18.root.name, 'GIR CALENDAR PRO — 2027 – 2028');
  assert.ok(s18.root.children.some((c) => c.name === '2028-12 — DÉCEMBRE'));
  const p24 = applyPatch(defaultConfig(2027), { period: { monthCount: 24 }, page: { monthsPerPage: 1 } });
  const pages = scenes(p24);
  assert.equal(pages.length, 24);
  assert.equal(pages[0].fileName, 'GIR_Calendrier_2027_01_Janvier');
  assert.equal(pages[13].fileName, 'GIR_Calendrier_2028_02_Fevrier');
  const p1 = applyPatch(defaultConfig(2027), { period: { startMonth: 1, monthCount: 1 } });
  assert.equal(scenes(p1).length, 1);
});

test('chevalet recto-verso : deux pages par mois', () => {
  const cfg = applyPatch(defaultConfig(2027), { page: { monthsPerPage: 1 }, generation: { duplex: true } });
  const pages = scenes(cfg);
  assert.equal(pages.length, 24);
  assert.ok(pages[0].fileName.endsWith('_recto'));
  assert.ok(pages[1].fileName.endsWith('_verso'));
});

test('traits de coupe, fonds perdus et zone de sécurité', () => {
  const cfg = applyPatch(defaultConfig(2027), { page: { cropMarks: true, bleed: 5 } });
  const [s] = scenes(cfg);
  assert.ok(s.root.children.some((c) => c.name === 'Traits de coupe'));
  assert.ok(s.width > mmToPx(220, 300));
  assert.ok(s.safe.x > s.trim.x && s.bleed.x < s.trim.x);
});

test('configurations extrêmes : ne plante pas, valeurs finies', () => {
  const extremes = [
    { page: { width: 10, height: 10, dpi: 72 } },
    { page: { width: 5000, height: 400, dpi: 600, format: 'custom' } },
    { period: { monthCount: 120 }, layout: { cols: 12, rows: 10 } },
    { layout: { monthGapX: 200, monthGapY: 200, cellGapX: 50, weekGap: 50 } },
    { display: { weekNumbers: true, adjacentDays: true, eventNames: true, moonPhases: true }, locale: { firstDayOfWeek: 0 } },
    { layout: { titlePosition: 'left', squareCells: true, notesHeight: 30 } },
  ];
  for (const e of extremes) {
    const cfg = applyPatch(defaultConfig(2027), e as never);
    for (const s of scenes(cfg)) assertFinite(s.root);
  }
});

test('normalisation : valeurs invalides corrigées', () => {
  const c = normalizeConfig({ period: { startYear: -5, monthCount: 9999 }, styles: { date: { color: 'rouge', size: -1 } }, locale: { lang: 'xx' } });
  assert.equal(c.period.startYear, 1583);
  assert.equal(c.period.monthCount, 120);
  assert.equal(c.styles.date.color, defaultConfig().styles.date.color);
  assert.equal(c.styles.date.size, 1);
  assert.equal(c.locale.lang, 'fr');
});

test('bibliothèque : au moins 30 modèles distincts, tous générables', () => {
  assert.ok(TEMPLATES.length >= 30, `${TEMPLATES.length} modèles`);
  const ids = new Set(TEMPLATES.map((t) => t.id));
  assert.equal(ids.size, TEMPLATES.length);
  const signatures = new Set<string>();
  for (const t of TEMPLATES) {
    const cfg = applyPatch(defaultConfig(2027), t.config);
    const ss = scenes(cfg);
    assert.ok(ss.length >= 1, t.id);
    for (const s of ss) assertFinite(s.root);
    // Signature de composition : disposition + typo + structure (pas seulement la couleur)
    signatures.add(JSON.stringify([cfg.layout, cfg.page.width, cfg.page.height, cfg.page.monthsPerPage, cfg.styles.date.font, cfg.styles.monthName.font, cfg.locale.dayNameFormat, cfg.display,
      Object.entries(cfg.graphics).map(([k, v]) => [k, typeof v === 'object' ? (v as { enabled: boolean }).enabled : v])]));
  }
  assert.equal(signatures.size, TEMPLATES.length, 'chaque modèle a une composition propre');
});
