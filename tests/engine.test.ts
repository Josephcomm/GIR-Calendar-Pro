import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isLeapYear, daysInMonth, weekday, isoWeek, easterSunday, buildMonthGrid, nthWeekday, toJDN, fromJDN, monthAt, weekdayOnOrBefore,
} from '../src/engine/dates.ts';
import { dayName, monthName, applyCase } from '../src/engine/locales.ts';
import { moonPhasesForYear } from '../src/engine/moon.ts';
import { hijriToGregorian } from '../src/holidays/hijri.ts';
import { holidaysForYear } from '../src/holidays/rules.ts';
import { countryByCode, COUNTRIES } from '../src/holidays/data.ts';
import { parseEventsCsv, parseEventsJson } from '../src/engine/events.ts';
import type { LocaleConfig } from '../src/model/types.ts';

const iso = (d: { y: number; m: number; d: number }): string => `${d.y}-${String(d.m + 1).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;

test('années bissextiles, dont 1900 / 2000 / 2100', () => {
  assert.equal(isLeapYear(1900), false);
  assert.equal(isLeapYear(2000), true);
  assert.equal(isLeapYear(2100), false);
  assert.equal(isLeapYear(2024), true);
  assert.equal(isLeapYear(2027), false);
  assert.equal(isLeapYear(2028), true);
});

test('mois de 28, 29, 30 et 31 jours', () => {
  assert.equal(daysInMonth(2027, 1), 28);
  assert.equal(daysInMonth(2028, 1), 29);
  assert.equal(daysInMonth(1900, 1), 28);
  assert.equal(daysInMonth(2000, 1), 29);
  assert.equal(daysInMonth(2100, 1), 28);
  assert.equal(daysInMonth(2027, 3), 30);
  assert.equal(daysInMonth(2027, 11), 31);
});

test('jour de la semaine et aller-retour JDN', () => {
  assert.equal(weekday(2027, 0, 1), 5); // vendredi
  assert.equal(weekday(2026, 11, 2), 3); // mercredi
  assert.equal(weekday(2000, 0, 1), 6); // samedi
  assert.equal(weekday(1900, 0, 1), 1); // lundi
  assert.equal(weekday(2100, 0, 1), 5); // vendredi
  for (let j = toJDN(1899, 0, 1); j < toJDN(2101, 0, 1); j += 37) {
    const d = fromJDN(j);
    assert.equal(toJDN(d.y, d.m, d.d), j);
  }
});

test('semaines ISO 8601 (passages d’année)', () => {
  assert.deepEqual(isoWeek(2021, 0, 3), { year: 2020, week: 53 });
  assert.deepEqual(isoWeek(2021, 0, 4), { year: 2021, week: 1 });
  assert.deepEqual(isoWeek(2027, 0, 1), { year: 2026, week: 53 });
  assert.deepEqual(isoWeek(2024, 11, 30), { year: 2025, week: 1 });
  assert.deepEqual(isoWeek(2026, 11, 31), { year: 2026, week: 53 });
  assert.deepEqual(isoWeek(2027, 0, 4), { year: 2027, week: 1 });
});

test('dimanche de Pâques', () => {
  const cases: [number, string][] = [
    [2000, '2000-04-23'], [2024, '2024-03-31'], [2025, '2025-04-20'], [2026, '2026-04-05'],
    [2027, '2027-03-28'], [2038, '2038-04-25'], [1818, '1818-03-22'], [2285, '2285-03-22'], [2100, '2100-03-28'],
  ];
  for (const [y, e] of cases) assert.equal(iso(easterSunday(y)), e, `Pâques ${y}`);
});

test('grille : 4, 5 et 6 semaines, mois adjacents', () => {
  const feb = buildMonthGrid(2027, 1, 1, false); // 1er février 2027 = lundi
  assert.equal(feb.rows, 4);
  assert.equal(feb.cells[0].d, 1);
  const aug = buildMonthGrid(2027, 7, 1, false); // 1er août 2027 = dimanche
  assert.equal(aug.rows, 6);
  assert.equal(aug.cells[6].d, 1);
  assert.equal(aug.cells[0].adjacent, true);
  assert.equal(aug.cells[0].d, 26); // 26 juillet
  const uni = buildMonthGrid(2027, 1, 1, true);
  assert.equal(uni.rows, 6);
  assert.equal(uni.cells.length, 42);
  // Semaine commençant dimanche
  const sun = buildMonthGrid(2027, 7, 0, false);
  assert.equal(sun.cells[0].d, 1);
  assert.equal(sun.rows, 5);
  // Passage d’année : décembre 2026 → les jours adjacents appartiennent à janvier 2027
  const dec = buildMonthGrid(2026, 11, 1, true);
  const last = dec.cells[dec.cells.length - 1];
  assert.equal(last.y, 2027);
  assert.equal(last.adjacent, true);
  // Chaque jour du mois apparaît exactement une fois
  for (let m = 0; m < 12; m++) {
    const g = buildMonthGrid(2028, m, 1, false);
    assert.equal(g.cells.filter((c) => !c.adjacent).length, daysInMonth(2028, m));
  }
});

test('numéros de semaine dans la grille', () => {
  const jan = buildMonthGrid(2027, 0, 1, false);
  assert.deepEqual(jan.weekNumbers, [53, 1, 2, 3, 4]);
});

test('n-ième jour de semaine et report', () => {
  assert.equal(iso(nthWeekday(2027, 10, 4, 4)), '2027-11-25'); // Thanksgiving US
  assert.equal(iso(nthWeekday(2027, 4, 1, -1)), '2027-05-31'); // Memorial Day
  assert.equal(iso(nthWeekday(2026, 4, 1, -1)), '2026-05-25');
  assert.equal(iso(weekdayOnOrBefore(2027, 4, 24, 1)), '2027-05-24'); // Victoria Day
  assert.equal(iso(weekdayOnOrBefore(2026, 4, 24, 1)), '2026-05-18');
});

test('mois au-delà de décembre (périodes pluriannuelles)', () => {
  assert.deepEqual(monthAt(2027, 6, 18), { y: 2029, m: 0 });
  assert.deepEqual(monthAt(2027, 0, 23), { y: 2028, m: 11 });
});

test('langues : noms et formats de jours', () => {
  const loc = (lang: LocaleConfig['lang']): LocaleConfig => ({ lang, dayNameFormat: 'full', firstDayOfWeek: 1, customMonthNames: [], customDayNames: [] });
  assert.equal(dayName(loc('fr'), 1), 'Lundi');
  assert.equal(dayName(loc('fr'), 1, 'short3'), 'Lun');
  assert.equal(dayName(loc('fr'), 1, 'short2'), 'Lu');
  assert.equal(dayName(loc('fr'), 1, 'initial'), 'L');
  assert.equal(dayName(loc('es'), 3, 'initial'), 'X');
  assert.equal(monthName(loc('de'), 2), 'März');
  assert.equal(monthName(loc('pt'), 2), 'Março');
  assert.equal(monthName(loc('it'), 0), 'Gennaio');
  assert.equal(monthName(loc('en'), 11), 'December');
  const custom: LocaleConfig = { ...loc('fr'), customDayNames: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'], customMonthNames: Array.from({ length: 12 }, (_, i) => `M${i}`) };
  assert.equal(dayName(custom, 3, 'short3'), 'Mer');
  assert.equal(monthName(custom, 4), 'M4');
  assert.equal(applyCase('février', 'upper', 'fr'), 'FÉVRIER');
  assert.equal(applyCase('jour de l’an', 'title', 'fr'), 'Jour De L’An');
});

test('phases lunaires (références USNO, UT)', () => {
  const utc = moonPhasesForYear(2025, 0);
  const find = (p: string, date: string): boolean => utc.some((e) => e.phase === p && iso(e.date) === date);
  assert.ok(find('full', '2025-01-13'), 'pleine lune 13/01/2025 22:27 UT');
  assert.ok(find('new', '2025-01-29'), 'nouvelle lune 29/01/2025 12:36 UT');
  assert.ok(find('firstQuarter', '2025-01-06'), 'premier quartier 06/01/2025 23:56 UT');
  assert.ok(find('lastQuarter', '2025-01-21'), 'dernier quartier 21/01/2025 20:31 UT');
  // Décalage horaire : 06/01 23:56 UT devient le 07/01 à Brazzaville (UTC+1)
  const wat = moonPhasesForYear(2025, 1);
  assert.ok(wat.some((e) => e.phase === 'firstQuarter' && iso(e.date) === '2025-01-07'));
  assert.ok(utc.length >= 48 && utc.length <= 51);
});

test('calendrier hégirien tabulaire : écart ≤ 2 jours avec les dates observées', () => {
  const close = (a: string, b: string): boolean => Math.abs(Date.parse(a) - Date.parse(b)) <= 2 * 86400000;
  assert.ok(close(iso(hijriToGregorian(1446, 10, 1)), '2025-03-30'), 'Aïd el-Fitr 2025');
  assert.ok(close(iso(hijriToGregorian(1446, 12, 10)), '2025-06-06'), 'Aïd el-Adha 2025');
  assert.ok(close(iso(hijriToGregorian(1445, 10, 1)), '2024-04-10'), 'Aïd el-Fitr 2024');
});

test('jours fériés : Congo-Brazzaville 2027', () => {
  const cg = countryByCode('CG');
  assert.ok(cg);
  const list = holidaysForYear(cg, 2027, 'fr', { includeUnconfirmed: true, observances: false }).map((h) => `${iso(h.date)} ${h.id}`);
  // Loi n° 2/94 : 9 jours fériés chômés et payés.
  const expected = ['2027-01-01 new-year', '2027-03-29 easter-monday', '2027-05-01 labour', '2027-05-06 ascension', '2027-05-17 whit-monday', '2027-06-10 reconciliation', '2027-08-15 independence', '2027-11-01 all-saints', '2027-12-25 christmas'];
  assert.deepEqual(list.slice().sort(), expected.slice().sort());
  assert.ok(!list.some((x) => x.includes('republic')), '28 novembre non chômé (absent de la loi 2/94)');
  const withObs = holidaysForYear(cg, 2027, 'fr', { includeUnconfirmed: true, observances: true }).map((h) => h.id);
  assert.ok(withObs.includes('republic'), '28 novembre affiché si « journées non chômées » est activé');
});

test('jours fériés : RDC selon l’ordonnance n° 23-042 (10 jours, report du dimanche à la veille)', () => {
  const cd = countryByCode('CD');
  assert.ok(cd);
  assert.equal(cd.verification, 'officiel');
  const off = holidaysForYear(cd, 2027, 'fr', { includeUnconfirmed: true, observances: false });
  const main = off.filter((h) => !h.observedOf).map((h) => `${String(h.date.m + 1).padStart(2, '0')}-${String(h.date.d).padStart(2, '0')}`).sort();
  assert.deepEqual(main, ['01-01', '01-04', '01-16', '01-17', '04-06', '05-01', '05-17', '06-30', '08-01', '12-25']);
  assert.ok(!off.some((h) => h.id === 'genocost'), 'le 2 août n’est pas férié');
  // 30 juin 2030 = dimanche → congé le samedi 29 juin (art. 2)
  const y2030 = holidaysForYear(cd, 2030, 'fr', { includeUnconfirmed: true, observances: false });
  assert.ok(y2030.some((h) => h.observedOf === 'independence' && iso(h.date) === '2030-06-29'));
});

test('jours fériés : États-Unis, report fédéral', () => {
  const us = countryByCode('US');
  assert.ok(us);
  const list = holidaysForYear(us, 2027, 'en', { includeUnconfirmed: true, observances: false });
  const has = (date: string, id: string): boolean => list.some((h) => iso(h.date) === date && h.id === id);
  assert.ok(has('2027-07-04', 'independence'));
  assert.ok(has('2027-07-05', 'independence-observed'));
  assert.ok(has('2027-12-24', 'christmas-observed'));
  assert.ok(has('2027-11-25', 'thanksgiving-us'));
  assert.ok(has('2027-06-18', 'juneteenth-observed'));
  assert.ok(!holidaysForYear(us, 2020, 'en', { includeUnconfirmed: true, observances: false }).some((h) => h.id === 'juneteenth'));
});

test('jours fériés : fêtes lunaires marquées à confirmer et filtrables', () => {
  const sn = countryByCode('SN');
  assert.ok(sn);
  const all = holidaysForYear(sn, 2027, 'fr', { includeUnconfirmed: true, observances: false });
  assert.ok(all.filter((h) => h.kind === 'lunar').every((h) => h.needsConfirmation));
  assert.ok(all.some((h) => h.id === 'eid-al-fitr'));
  const confirmed = holidaysForYear(sn, 2027, 'fr', { includeUnconfirmed: false, observances: false });
  assert.ok(!confirmed.some((h) => h.kind === 'lunar'));
});

test('jours fériés : tous les pays prioritaires sont présents et résolvables de 1900 à 2100', () => {
  const codes = COUNTRIES.map((c) => c.code);
  for (const c of ['CG', 'CD', 'CM', 'GA', 'CI', 'SN', 'FR', 'BE', 'CA', 'US']) assert.ok(codes.includes(c), c);
  for (const c of COUNTRIES) {
    for (const y of [1900, 2000, 2027, 2100]) {
      for (const h of holidaysForYear(c, y, 'fr', { includeUnconfirmed: true, observances: true })) {
        // Un report (ex. 1er janvier un samedi) peut tomber le 31 décembre de l'année précédente.
        assert.equal(h.date.y, h.observedOf ? h.date.y : y);
        if (!h.observedOf) assert.equal(h.date.y, y);
        assert.ok(h.date.d >= 1 && h.date.d <= daysInMonth(h.date.y, h.date.m), `${c.code} ${h.id} ${y}`);
      }
    }
  }
});

test('import CSV / JSON d’événements', () => {
  const r = parseEventsCsv('date;nom;type\n2027-03-14;Anniversaire Marie;birthday\n--06-01;Fête maison;company;#ff0000\n2027-02-30;Invalide\nligne vide;\n');
  assert.equal(r.events.length, 2);
  assert.equal(r.errors.length, 2);
  assert.equal(r.events[1].color, '#ff0000');
  const j = parseEventsJson('[{"date":"2027-01-10","name":"Séminaire","kind":"company"}]');
  assert.equal(j.events.length, 1);
  assert.equal(parseEventsJson('{oops').errors.length, 1);
});
