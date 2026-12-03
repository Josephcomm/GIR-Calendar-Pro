import { fromJDN, type YMD } from './dates.ts';

/**
 * Phases principales de la Lune — méthode de Jean Meeus, « Astronomical Algorithms » (2e éd., 1998),
 * chapitre 49, avec les termes périodiques complets et les corrections planétaires (A1–A14).
 * Précision annoncée par l'auteur : quelques secondes à une minute sur la période 1900–2100.
 * ΔT (TT − UT) est approximé par la formule polynomiale d'Espenak & Meeus (NASA, 2006),
 * ce qui suffit pour une résolution au jour.
 */
export type MoonPhase = 'new' | 'firstQuarter' | 'full' | 'lastQuarter';

export interface MoonEvent {
  phase: MoonPhase;
  /** Date locale (selon le décalage horaire choisi). */
  date: YMD;
  /** Instant UT en jour julien. */
  jdUT: number;
}

const rad = (d: number): number => (d * Math.PI) / 180;

function deltaTSeconds(year: number): number {
  const t = year - 2000;
  if (year >= 2005 && year < 2050) return 62.92 + 0.32217 * t + 0.005589 * t * t;
  if (year >= 1986 && year < 2005) return 63.86 + 0.3345 * t - 0.060374 * t ** 2 + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5;
  if (year >= 2050 && year <= 2150) return -20 + 32 * ((year - 1820) / 100) ** 2 - 0.5628 * (2150 - year);
  const u = (year - 1820) / 100;
  return -20 + 32 * u * u;
}

/** JDE d'une phase pour un k (entier = nouvelle lune, +0.25 premier quartier, +0.5 pleine, +0.75 dernier). */
export function truePhaseJDE(k: number): number {
  const T = k / 1236.85;
  const T2 = T * T, T3 = T2 * T, T4 = T3 * T;
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.00000015 * T3 + 0.00000000073 * T4;
  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  const M = rad(2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3);
  const Mp = rad(201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4);
  const F = rad(160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4);
  const Om = rad(124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3);
  const frac = Math.round((k - Math.floor(k)) * 4) / 4;
  const s = Math.sin;
  let corr: number;
  if (frac === 0 || frac === 0.5) {
    const isNew = frac === 0;
    corr =
      (isNew ? -0.4072 : -0.40614) * s(Mp) +
      (isNew ? 0.17241 : 0.17302) * E * s(M) +
      (isNew ? 0.01608 : 0.01614) * s(2 * Mp) +
      (isNew ? 0.01039 : 0.01043) * s(2 * F) +
      (isNew ? 0.00739 : 0.00734) * E * s(Mp - M) -
      (isNew ? 0.00514 : 0.00515) * E * s(Mp + M) +
      (isNew ? 0.00208 : 0.00209) * E * E * s(2 * M) -
      0.00111 * s(Mp - 2 * F) -
      0.00057 * s(Mp + 2 * F) +
      0.00056 * E * s(2 * Mp + M) -
      0.00042 * s(3 * Mp) +
      0.00042 * E * s(M + 2 * F) +
      0.00038 * E * s(M - 2 * F) -
      0.00024 * E * s(2 * Mp - M) -
      0.00017 * s(Om) -
      0.00007 * s(Mp + 2 * M) +
      0.00004 * s(2 * Mp - 2 * F) +
      0.00004 * s(3 * M) +
      0.00003 * s(Mp + M - 2 * F) +
      0.00003 * s(2 * Mp + 2 * F) -
      0.00003 * s(Mp + M + 2 * F) +
      0.00003 * s(Mp - M + 2 * F) -
      0.00002 * s(Mp - M - 2 * F) -
      0.00002 * s(3 * Mp + M) +
      0.00002 * s(4 * Mp);
  } else {
    corr =
      -0.62801 * s(Mp) +
      0.17172 * E * s(M) -
      0.01183 * E * s(Mp + M) +
      0.00862 * s(2 * Mp) +
      0.00804 * s(2 * F) +
      0.00454 * E * s(Mp - M) +
      0.00204 * E * E * s(2 * M) -
      0.0018 * s(Mp - 2 * F) -
      0.0007 * s(Mp + 2 * F) -
      0.0004 * s(3 * Mp) -
      0.00034 * E * s(2 * Mp - M) +
      0.00032 * E * s(M + 2 * F) +
      0.00032 * E * s(M - 2 * F) -
      0.00028 * E * E * s(Mp + 2 * M) +
      0.00027 * E * s(2 * Mp + M) -
      0.00017 * s(Om) -
      0.00005 * s(Mp - M - 2 * F) +
      0.00004 * s(2 * Mp + 2 * F) -
      0.00004 * s(Mp + M + 2 * F) +
      0.00004 * s(Mp - 2 * M) +
      0.00003 * s(Mp + M - 2 * F) +
      0.00003 * s(3 * M) +
      0.00002 * s(2 * Mp - 2 * F) +
      0.00002 * s(Mp - M + 2 * F) -
      0.00002 * s(3 * Mp + M);
    const W = 0.00306 - 0.00038 * E * Math.cos(M) + 0.00026 * Math.cos(Mp) - 0.00002 * Math.cos(Mp - M) + 0.00002 * Math.cos(Mp + M) + 0.00002 * Math.cos(2 * F);
    corr += frac === 0.25 ? W : -W;
  }
  const A = [
    [299.77, 0.107408, 0.000325], [251.88, 0.016321, 0.000165], [251.83, 26.651886, 0.000164],
    [349.42, 36.412478, 0.000126], [84.66, 18.206239, 0.00011], [141.74, 53.303771, 0.000062],
    [207.14, 2.453732, 0.00006], [154.84, 7.30686, 0.000056], [34.52, 27.261239, 0.000047],
    [207.19, 0.121824, 0.000042], [291.34, 1.844379, 0.00004], [161.72, 24.198154, 0.000037],
    [239.56, 25.513099, 0.000035], [331.55, 3.592518, 0.000023],
  ];
  let add = 0;
  A.forEach(([a0, a1, c], i) => {
    const arg = i === 0 ? a0 + a1 * k - 0.009173 * T2 : a0 + a1 * k;
    add += c * Math.sin(rad(arg));
  });
  jde += corr + add;
  return jde;
}

/** Convertit un jour julien (avec fraction) + décalage horaire en date civile locale. */
function jdToLocalDate(jd: number, utcOffsetHours: number): YMD {
  return fromJDN(Math.floor(jd + 0.5 + utcOffsetHours / 24));
}

/** Toutes les phases principales dont la date locale tombe dans l'année `y`. */
export function moonPhasesForYear(y: number, utcOffsetHours: number): MoonEvent[] {
  const kStart = Math.floor((y - 2000 - 0.05) * 12.3685);
  const out: MoonEvent[] = [];
  const phases: MoonPhase[] = ['new', 'firstQuarter', 'full', 'lastQuarter'];
  for (let k = kStart; k < kStart + 15; k++) {
    for (let q = 0; q < 4; q++) {
      const jde = truePhaseJDE(k + q / 4);
      const jdUT = jde - deltaTSeconds(y) / 86400;
      const date = jdToLocalDate(jdUT, utcOffsetHours);
      if (date.y === y) out.push({ phase: phases[q], date, jdUT });
    }
  }
  return out.sort((a, b) => a.jdUT - b.jdUT);
}
