/**
 * Vérification indépendante du moteur de dates et des jours fériés.
 * - Comparaison exhaustive avec l'implémentation du calendrier grégorien de JavaScript (Date UTC) ;
 * - dates de référence publiées (Pâques, jours fériés fédéraux US, France, Canada…).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isLeapYear, daysInMonth, weekday, isoWeek, easterSunday, addDays, toJDN, fromJDN } from '../src/engine/dates.ts';
import { holidaysForYear } from '../src/holidays/rules.ts';
import { COUNTRIES, countryByCode } from '../src/holidays/data.ts';

const key = (d: { y: number; m: number; d: number }): string => `${d.y}-${String(d.m + 1).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
const DAY = 86_400_000;

/** Semaine ISO 8601 calculée indépendamment (jeudi de la semaine). */
function refIsoWeek(t: number): { year: number; week: number } {
  const d = new Date(t);
  const dow = (d.getUTCDay() + 6) % 7; // lundi = 0
  const thursday = new Date(t + (3 - dow) * DAY);
  const year = thursday.getUTCFullYear();
  const jan1 = Date.UTC(year, 0, 1);
  return { year, week: 1 + Math.floor((thursday.getTime() - jan1) / DAY / 7) };
}

test('calendrier grégorien : chaque jour de 1583 à 2600 identique à JavaScript (jour, semaine ISO, mois, bissextile)', () => {
  let t = Date.UTC(1583, 0, 1);
  const end = Date.UTC(2600, 11, 31);
  let days = 0;
  for (; t <= end; t += DAY) {
    const d = new Date(t);
    const y = d.getUTCFullYear(), m = d.getUTCMonth(), dd = d.getUTCDate();
    if (weekday(y, m, dd) !== d.getUTCDay()) assert.fail(`jour de semaine ${y}-${m + 1}-${dd}`);
    const iw = isoWeek(y, m, dd);
    const r = refIsoWeek(t);
    if (iw.year !== r.year || iw.week !== r.week) assert.fail(`semaine ISO ${y}-${m + 1}-${dd} : ${iw.year}-W${iw.week} au lieu de ${r.year}-W${r.week}`);
    if (dd === 1 && daysInMonth(y, m) !== new Date(Date.UTC(y, m + 1, 0)).getUTCDate()) assert.fail(`jours du mois ${y}-${m + 1}`);
    if (dd === 1 && m === 0) assert.equal(isLeapYear(y), new Date(Date.UTC(y, 1, 29)).getUTCMonth() === 1, `bissextile ${y}`);
    const back = fromJDN(toJDN(y, m, dd));
    if (back.y !== y || back.m !== m || back.d !== dd) assert.fail(`JDN ${y}-${m + 1}-${dd}`);
    days++;
  }
  assert.ok(days > 370_000);
  assert.equal(key(addDays({ y: 2028, m: 1, d: 28 }, 1)), '2028-02-29');
  assert.equal(key(addDays({ y: 2100, m: 1, d: 28 }, 1)), '2100-03-01');
});

test('années bissextiles : règles séculaires', () => {
  for (const y of [1600, 2000, 2024, 2028, 2400]) assert.ok(isLeapYear(y), `${y}`);
  for (const y of [1700, 1800, 1900, 2023, 2025, 2026, 2027, 2100, 2200, 2300]) assert.ok(!isLeapYear(y), `${y}`);
  assert.equal(daysInMonth(2028, 1), 29);
  assert.equal(daysInMonth(2100, 1), 28);
});

test('semaines ISO : années de 53 semaines', () => {
  const with53 = [];
  for (let y = 2000; y <= 2040; y++) if (isoWeek(y, 11, 28).week === 53) with53.push(y);
  // Années commençant un jeudi, ou bissextiles commençant un mercredi.
  assert.deepEqual(with53, [2004, 2009, 2015, 2020, 2026, 2032, 2037]);
});

test('Pâques : dates de référence (1583–4099)', () => {
  const ref: Record<number, string> = {
    1583: '1583-04-10', 1818: '1818-03-22', 1943: '1943-04-25', 2000: '2000-04-23', 2008: '2008-03-23', 2011: '2011-04-24',
    2024: '2024-03-31', 2025: '2025-04-20', 2026: '2026-04-05', 2027: '2027-03-28', 2028: '2028-04-16', 2029: '2029-04-01',
    2030: '2030-04-21', 2038: '2038-04-25', 2285: '2285-03-22',
  };
  for (const [y, d] of Object.entries(ref)) assert.equal(key(easterSunday(Number(y))), d, `Pâques ${y}`);
  for (let y = 1583; y <= 4099; y++) {
    const e = easterSunday(y);
    assert.equal(weekday(e.y, e.m, e.d), 0, `Pâques ${y} un dimanche`);
    const k = e.m * 100 + e.d;
    assert.ok(k >= 222 && k <= 325, `Pâques ${y} entre le 22 mars et le 25 avril`);
  }
});

const list = (code: string, y: number, observances = false): string[] => {
  const c = countryByCode(code);
  assert.ok(c, code);
  return holidaysForYear(c, y, 'en', { includeUnconfirmed: false, observances }).map((h) => `${key(h.date)} ${h.id}`).sort();
};

test('États-Unis : jours fériés fédéraux 2026 (OPM)', () => {
  assert.deepEqual(list('US', 2026), [
    '2026-01-01 new-year', '2026-01-19 mlk', '2026-02-16 washington', '2026-05-25 memorial', '2026-06-19 juneteenth',
    '2026-07-03 independence-observed', '2026-07-04 independence', '2026-09-07 labor-us', '2026-10-12 columbus',
    '2026-11-11 veterans', '2026-11-26 thanksgiving-us', '2026-12-25 christmas',
  ].sort());
  // 2027 : Noël un samedi → vendredi 24 ; 1er janvier 2028 un samedi → vendredi 31 décembre 2027.
  const y27 = list('US', 2027);
  assert.ok(y27.includes('2027-12-24 christmas-observed'));
  assert.ok(y27.includes('2027-06-18 juneteenth-observed'));
  assert.ok(!list('US', 2020).some((x) => x.includes('juneteenth')), 'Juneteenth seulement depuis 2021');
});

test('France : 11 jours fériés 2026', () => {
  assert.deepEqual(list('FR', 2026), [
    '2026-01-01 new-year', '2026-04-06 easter-monday', '2026-05-01 labour', '2026-05-08 victory-1945', '2026-05-14 ascension',
    '2026-05-25 whit-monday', '2026-07-14 bastille', '2026-08-15 assumption', '2026-11-01 all-saints', '2026-11-11 armistice', '2026-12-25 christmas',
  ]);
});

test('Belgique : 10 jours fériés 2026', () => {
  assert.equal(list('BE', 2026).length, 10);
  assert.ok(list('BE', 2026).includes('2026-07-21 national'));
});

test('Canada : jours fériés fédéraux 2026 (fête de la Reine, Action de grâce)', () => {
  const l = list('CA', 2026);
  for (const x of ['2026-04-03 good-friday', '2026-05-18 victoria', '2026-07-01 canada', '2026-09-07 labour-ca', '2026-09-30 truth-reconciliation', '2026-10-12 thanksgiving-ca', '2026-12-26 boxing']) assert.ok(l.includes(x), x);
  assert.ok(list('CA', 2027).includes('2027-05-24 victoria'), 'lundi précédant le 25 mai (2027 : le 24)');
  assert.ok(!l.some((x) => x.includes('easter-monday')), 'Lundi de Pâques non fédéral');
});

test('tous les pays : années 1900–2100 sans exception, dates valides, sans doublon', () => {
  for (const c of COUNTRIES) {
    for (let y = 1900; y <= 2100; y++) {
      const occ = holidaysForYear(c, y, 'fr', { includeUnconfirmed: true, observances: true });
      const seen = new Set<string>();
      for (const h of occ) {
        assert.ok(h.date.d >= 1 && h.date.d <= daysInMonth(h.date.y, h.date.m), `${c.code} ${y} ${h.id}`);
        const k = `${key(h.date)} ${h.id}`;
        assert.ok(!seen.has(k), `doublon ${c.code} ${k}`);
        seen.add(k);
      }
    }
  }
});

test('statut de vérification : déclaré pour chaque pays, avec une source', () => {
  for (const c of COUNTRIES) {
    assert.ok(['officiel', 'recoupé', 'non vérifié'].includes(c.verification), c.code);
    assert.ok(c.source.length > 10, c.code);
  }
  const unverified = COUNTRIES.filter((c) => c.verification === 'non vérifié').map((c) => c.code);
  assert.deepEqual(unverified, ['CM', 'GA', 'CI', 'SN', 'FR', 'BE', 'CA', 'US']);
});
