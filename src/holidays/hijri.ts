import { fromJDN, type YMD } from '../engine/dates.ts';

/**
 * Calendrier hégirien tabulaire (arithmétique, « civil », époque du vendredi 16 juillet 622 julien,
 * cycle de 30 ans avec années abondantes 2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29).
 *
 * IMPORTANT : les fêtes musulmanes sont fixées officiellement par l'observation du croissant lunaire.
 * La date tabulaire peut différer de ±1 à 2 jours de la date officielle d'un pays donné. Les fêtes
 * calculées ici sont donc toujours marquées « à confirmer » dans le plugin.
 */
const ISLAMIC_EPOCH_JDN = 1948440; // 1 Muharram 1 AH (JDN à midi)

export function hijriToJDN(hy: number, hm: number, hd: number): number {
  // hm : 1–12
  return hd + Math.ceil(29.5 * (hm - 1)) + (hy - 1) * 354 + Math.floor((3 + 11 * hy) / 30) + ISLAMIC_EPOCH_JDN - 1;
}

export function hijriToGregorian(hy: number, hm: number, hd: number): YMD {
  return fromJDN(hijriToJDN(hy, hm, hd));
}

/** Années hégiriennes qui recouvrent l'année grégorienne `y`. */
export function hijriYearsFor(y: number): number[] {
  const approx = Math.floor((y - 622) * (33 / 32));
  return [approx - 1, approx, approx + 1, approx + 2];
}
