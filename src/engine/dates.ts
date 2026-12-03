/**
 * Calcul calendaire pur (calendrier grégorien proleptique, années 1583–9999).
 * Toutes les fonctions travaillent sur des triplets (année, mois 0–11, jour 1–31) sans fuseau horaire,
 * pour éviter les décalages liés à l'objet Date et à l'heure d'été.
 */

export interface YMD {
  y: number;
  /** 0 = janvier. */
  m: number;
  d: number;
}

export function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function daysInMonth(y: number, m: number): number {
  return m === 1 && isLeapYear(y) ? 29 : DAYS[m];
}

/** Numéro de jour julien (midi) — algorithme de Fliegel & Van Flandern. */
export function toJDN(y: number, m: number, d: number): number {
  const mm = m + 1;
  const a = Math.floor((14 - mm) / 12);
  const yy = y + 4800 - a;
  const m2 = mm + 12 * a - 3;
  return d + Math.floor((153 * m2 + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}

export function fromJDN(jdn: number): YMD {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  return {
    d: e - Math.floor((153 * m + 2) / 5) + 1,
    m: m + 3 - 12 * Math.floor(m / 10) - 1,
    y: 100 * b + d - 4800 + Math.floor(m / 10),
  };
}

/** Jour de la semaine : 0 = dimanche … 6 = samedi. */
export function weekday(y: number, m: number, d: number): number {
  return (toJDN(y, m, d) + 1) % 7;
}

export function addDays(date: YMD, n: number): YMD {
  return fromJDN(toJDN(date.y, date.m, date.d) + n);
}

export function ymdKey(date: YMD): string {
  return `${date.y}-${String(date.m + 1).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
}

export function parseYmd(s: string): YMD | null {
  const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!r) return null;
  const y = +r[1];
  const m = +r[2] - 1;
  const d = +r[3];
  if (m < 0 || m > 11 || d < 1 || d > daysInMonth(y, m)) return null;
  return { y, m, d };
}

/** Semaine ISO 8601 (lundi = premier jour, semaine 1 contient le premier jeudi). */
export function isoWeek(y: number, m: number, d: number): { year: number; week: number } {
  const jdn = toJDN(y, m, d);
  const wd = (weekday(y, m, d) + 6) % 7; // 0 = lundi
  const thursday = fromJDN(jdn - wd + 3);
  const jan1 = toJDN(thursday.y, 0, 1);
  return { year: thursday.y, week: Math.floor((toJDN(thursday.y, thursday.m, thursday.d) - jan1) / 7) + 1 };
}

/** Dimanche de Pâques (grégorien) — algorithme anonyme de Meeus/Jones/Butcher. */
export function easterSunday(y: number): YMD {
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const mm = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * mm + 114) / 31);
  const day = ((h + l - 7 * mm + 114) % 31) + 1;
  return { y, m: month - 1, d: day };
}

/** n-ième jour de semaine `wd` d'un mois (n = -1 : dernier). */
export function nthWeekday(y: number, m: number, wd: number, n: number): YMD {
  if (n > 0) {
    const first = weekday(y, m, 1);
    const d = 1 + ((wd - first + 7) % 7) + (n - 1) * 7;
    return { y, m, d };
  }
  const last = daysInMonth(y, m);
  const lw = weekday(y, m, last);
  return { y, m, d: last - ((lw - wd + 7) % 7) + (n + 1) * 7 };
}

/** Premier jour de semaine `wd` tombant le jour donné ou avant. */
export function weekdayOnOrBefore(y: number, m: number, d: number, wd: number): YMD {
  const cur = weekday(y, m, d);
  return addDays({ y, m, d }, -((cur - wd + 7) % 7));
}

/** Mois réel (année, mois) à partir d'un mois de départ et d'un décalage. */
export function monthAt(startYear: number, startMonth: number, offset: number): { y: number; m: number } {
  const t = startYear * 12 + startMonth + offset;
  return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 };
}

export interface DayCell {
  y: number;
  m: number;
  d: number;
  /** Jour de la semaine 0 = dimanche. */
  weekday: number;
  /** Colonne dans la grille (0 = premier jour de la semaine configuré). */
  col: number;
  row: number;
  /** Jour hors du mois (mois précédent/suivant). */
  adjacent: boolean;
}

export interface MonthGrid {
  y: number;
  m: number;
  rows: number;
  cells: DayCell[];
  /** Numéro de semaine ISO par ligne (calculé sur le jeudi de la ligne si la semaine commence lundi, sinon sur le premier jour du mois dans la ligne). */
  weekNumbers: number[];
}

/**
 * Construit la grille d'un mois.
 * @param firstDow premier jour de la semaine (0 = dimanche, 1 = lundi…)
 * @param sixWeeks force 6 lignes
 */
export function buildMonthGrid(y: number, m: number, firstDow: number, sixWeeks: boolean): MonthGrid {
  const dim = daysInMonth(y, m);
  const lead = (weekday(y, m, 1) - firstDow + 7) % 7;
  const rows = sixWeeks ? 6 : Math.ceil((lead + dim) / 7);
  const startJdn = toJDN(y, m, 1) - lead;
  const cells: DayCell[] = [];
  const weekNumbers: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < 7; c++) {
      const date = fromJDN(startJdn + r * 7 + c);
      cells.push({ ...date, weekday: (firstDow + c) % 7, col: c, row: r, adjacent: date.m !== m || date.y !== y });
    }
    // Semaine ISO : prendre le jeudi de la ligne (lundi + 3) ; si la semaine ne commence pas lundi,
    // on prend le premier jour de la ligne appartenant au mois (ou le premier jour de la ligne).
    const rowCells = cells.slice(r * 7, r * 7 + 7);
    const ref = firstDow === 1 ? rowCells[3] : rowCells.find((x) => !x.adjacent) ?? rowCells[0];
    weekNumbers.push(isoWeek(ref.y, ref.m, ref.d).week);
  }
  return { y, m, rows, cells, weekNumbers };
}
