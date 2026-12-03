import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preflight } from '../src/model/preflight.ts';
import { defaultConfig, applyPatch } from '../src/model/defaults.ts';
import { TEMPLATES } from '../src/model/templates.ts';

const codes = (p: object): string[] => preflight(applyPatch(defaultConfig(2027), p as never)).map((i) => `${i.level}:${i.code}`);

test('prépresse : configuration par défaut sans erreur', () => {
  const issues = preflight(defaultConfig(2027));
  assert.deepEqual(issues.filter((i) => i.level === 'error'), []);
});

test('prépresse : dimensions hors limites Photoshop', () => {
  assert.ok(codes({ page: { format: 'custom', width: 5000, height: 5000, dpi: 2400 } }).includes('error:too-big'));
  assert.ok(codes({ page: { format: 'A0', width: 841, height: 1189, dpi: 1200 } }).includes('warn:psb'));
});

test('prépresse : marges excessives', () => {
  assert.ok(codes({ page: { marginLeft: 120, marginRight: 120 } }).includes('error:margins'));
  assert.ok(codes({ page: { marginTop: 100, marginBottom: 100 } }).includes('warn:margins-big'));
});

test('prépresse : espacements excessifs et cases négatives', () => {
  assert.ok(codes({ layout: { cellGapX: 50 } }).includes('error:cells'));
  assert.ok(codes({ layout: { monthGapX: 60 } }).some((c) => c === 'warn:gaps' || c === 'error:cells'));
});

test('prépresse : débordements et textes illisibles', () => {
  const c1 = codes({ styles: { date: { size: 40, autoSize: false }, saturday: { size: 40, autoSize: false }, sunday: { size: 40, autoSize: false }, holiday: { size: 40, autoSize: false } } });
  assert.ok(c1.includes('warn:date-width'), c1.join());
  const c2 = codes({ page: { format: 'A6', width: 105, height: 148 }, layout: { cols: 4, rows: 3 } });
  assert.ok(c2.some((c) => c === 'warn:text-small' || c === 'warn:text-tiny'), c2.join());
  const c3 = codes({ styles: { year: { size: 400, autoSize: false } } });
  assert.ok(c3.includes('warn:text-out'), c3.join());
});

test('prépresse : traits de coupe sans fond perdu, basse résolution', () => {
  const c = codes({ page: { cropMarks: true, bleed: 0, dpi: 150, colorMode: 'cmyk' } });
  assert.ok(c.includes('warn:bleed'));
  assert.ok(c.includes('warn:dpi'));
});

test('prépresse : aucun modèle intégré n’est bloqué', () => {
  for (const t of TEMPLATES) {
    const errs = preflight(applyPatch(defaultConfig(2027), t.config)).filter((i) => i.level === 'error');
    assert.deepEqual(errs, [], t.id);
  }
});
