import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultConfig, normalizeConfig, applyPatch } from '../src/model/defaults.ts';
import { buildAnnotations } from '../src/engine/events.ts';
import { buildScene, paginate } from '../src/layout/layout.ts';

/** Toutes les clés (chemins) de la configuration par défaut. */
function paths(o: unknown, prefix = ''): string[] {
  if (typeof o !== 'object' || o === null || Array.isArray(o)) return [prefix];
  const out: string[] = prefix ? [prefix] : [];
  for (const [k, v] of Object.entries(o)) out.push(...paths(v, prefix ? `${prefix}.${k}` : k));
  return out;
}
function setDeep(o: Record<string, unknown>, path: string, v: unknown): void {
  const ks = path.split('.');
  let a = o;
  for (let i = 0; i < ks.length - 1; i++) {
    if (typeof a[ks[i]] !== 'object' || a[ks[i]] === null) a[ks[i]] = {};
    a = a[ks[i]] as Record<string, unknown>;
  }
  a[ks[ks.length - 1]] = v;
}
function renderOk(input: unknown): void {
  const c = normalizeConfig(input);
  const ann = buildAnnotations(c);
  for (const p of paginate(c).slice(0, 2)) buildScene(c, p, ann);
}

const POISON: unknown[] = [null, 'texte', -1e308, NaN, Infinity, [], {}, true, [1, 2], { x: null }];

test('import JSON : null et types incohérents à chaque emplacement', () => {
  const all = paths(defaultConfig(2027));
  assert.ok(all.length > 150, `${all.length} chemins`);
  let n = 0;
  for (const p of all) {
    for (const v of POISON) {
      const cfg = JSON.parse(JSON.stringify(defaultConfig(2027))) as Record<string, unknown>;
      setDeep(cfg, p, v);
      assert.doesNotThrow(() => renderOk(cfg), `${p} = ${JSON.stringify(v)}`);
      n++;
    }
  }
  assert.ok(n > 1500);
});

test('import JSON : cas signalés par l’audit (period: null, styles: null)', () => {
  for (const bad of [{ period: null }, { styles: null }, { styles: { date: null } }, { layout: null, page: null }, { holidays: { custom: [null, 3, { date: 'x' }] } }, null, 'abc', 42, []]) {
    const c = normalizeConfig(bad);
    assert.equal(c.period.monthCount, 12);
    assert.equal(typeof c.styles.date.size, 'number');
    assert.ok(Array.isArray(c.holidays.custom));
    assert.doesNotThrow(() => renderOk(bad));
  }
});

test('import JSON : valeurs à choix fermé et événements invalides filtrés', () => {
  const c = normalizeConfig({
    layout: { kind: 'spirale', order: 42 }, page: { format: 'B5', colorMode: 'lab' }, generation: { mode: 'turbo' },
    styles: { date: { align: 'justify', textCase: 'wave' } },
    holidays: { countries: ['CG', 3, 'xx', 'FR'], custom: [{ date: '2027-02-30x', name: 'a' }, { date: '2027-03-14', name: 'Ok', kind: 'zz', color: 'rouge' }, { date: '--06-01', name: 'Annuel' }] },
  });
  assert.equal(c.layout.kind, 'grid');
  assert.equal(c.layout.order, 'rows');
  assert.equal(c.page.format, 'A4');
  assert.equal(c.page.colorMode, 'rgb');
  assert.equal(c.generation.mode, 'standard');
  assert.equal(c.styles.date.align, 'center');
  assert.equal(c.styles.date.textCase, 'none');
  assert.deepEqual(c.holidays.countries, ['CG', 'FR']);
  assert.equal(c.holidays.custom.length, 2);
  assert.equal(c.holidays.custom[0].kind, 'custom');
  assert.equal(c.holidays.custom[0].color, undefined);
});

test('configurations aléatoires (500) : jamais d’exception', () => {
  let seed = 12345;
  const rnd = (): number => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const all = paths(defaultConfig(2027));
  for (let i = 0; i < 500; i++) {
    const cfg = JSON.parse(JSON.stringify(defaultConfig(2027))) as Record<string, unknown>;
    for (let j = 0; j < 8; j++) {
      const p = all[Math.floor(rnd() * all.length)];
      const pick = rnd();
      const v = pick < 0.3 ? POISON[Math.floor(rnd() * POISON.length)] : pick < 0.7 ? (rnd() - 0.3) * 10 ** Math.floor(rnd() * 6) : ['grid', 'list', 'linear', 'cmyk', 'A0', 'custom', 'left'][Math.floor(rnd() * 7)];
      setDeep(cfg, p, v);
    }
    assert.doesNotThrow(() => renderOk(cfg), JSON.stringify(cfg).slice(0, 200));
  }
});

test('modèles : un correctif ne peut pas injecter de null', () => {
  const c = applyPatch(defaultConfig(2027), { period: null, styles: { year: null } } as never);
  assert.equal(c.period.startYear, 2027);
  assert.equal(c.styles.year.size, defaultConfig().styles.year.size);
});
