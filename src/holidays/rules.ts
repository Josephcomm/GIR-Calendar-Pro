import { addDays, easterSunday, nthWeekday, weekday, weekdayOnOrBefore, type YMD } from '../engine/dates.ts';
import { hijriToGregorian, hijriYearsFor } from './hijri.ts';

/**
 * Règles de calcul des jours fériés.
 * - fixed      : date fixe (mois 1–12, jour)
 * - easter     : décalage en jours par rapport au dimanche de Pâques
 * - nth        : n-ième jour de semaine du mois (n = -1 : dernier)
 * - before     : jour de semaine tombant le jour donné ou avant (ex. Fête de la Reine au Canada)
 * - hijri      : date du calendrier hégirien (TOUJOURS à confirmer officiellement)
 */
export type HolidayRule =
  | { type: 'fixed'; month: number; day: number }
  | { type: 'easter'; offset: number }
  | { type: 'nth'; month: number; weekday: number; n: number }
  | { type: 'before'; month: number; day: number; weekday: number }
  | { type: 'hijri'; month: number; day: number };

export type HolidayKind = 'fixed' | 'movable' | 'lunar';

export interface HolidayDef {
  id: string;
  /** Noms par langue ; `fr` obligatoire. */
  name: { fr: string; en?: string; pt?: string; es?: string; de?: string; it?: string };
  rule: HolidayRule;
  /** Première/dernière année d'application (incluses). */
  from?: number;
  to?: number;
  /** Jour chômé officiel (sinon simple observance, affichée seulement si demandé). */
  official: boolean;
  /** Règle de report : 'us' (samedi → vendredi, dimanche → lundi), 'sunday-before' (dimanche → samedi, RDC). */
  observed?: 'us' | 'sunday-before' | 'none';
  /** Date à confirmer officiellement (calendrier lunaire, décret annuel…). */
  needsConfirmation?: boolean;
}

export interface CountryHolidays {
  code: string;
  name: string;
  /** Référence de la source consultée et date de la dernière vérification par l'équipe. */
  source: string;
  /** Niveau de vérification des données (voir data.ts). */
  verification: 'officiel' | 'recoupé' | 'non vérifié';
  version: string;
  notes?: string;
  holidays: HolidayDef[];
}

export interface HolidayOccurrence {
  date: YMD;
  id: string;
  name: string;
  country: string;
  kind: HolidayKind;
  official: boolean;
  needsConfirmation: boolean;
  /** Date de report (jour chômé effectif) si différente. */
  observedOf?: string;
}

export function kindOf(rule: HolidayRule): HolidayKind {
  if (rule.type === 'fixed') return 'fixed';
  if (rule.type === 'hijri') return 'lunar';
  return 'movable';
}

/** Dates (grégoriennes) d'une règle pour l'année `y` (une fête hégirienne peut tomber 0, 1 ou 2 fois). */
export function resolveRule(rule: HolidayRule, y: number): YMD[] {
  switch (rule.type) {
    case 'fixed':
      return [{ y, m: rule.month - 1, d: rule.day }];
    case 'easter':
      return [addDays(easterSunday(y), rule.offset)];
    case 'nth':
      return [nthWeekday(y, rule.month - 1, rule.weekday, rule.n)];
    case 'before':
      return [weekdayOnOrBefore(y, rule.month - 1, rule.day, rule.weekday)];
    case 'hijri': {
      const out: YMD[] = [];
      for (const hy of hijriYearsFor(y)) {
        const g = hijriToGregorian(hy, rule.month, rule.day);
        if (g.y === y) out.push(g);
      }
      return out;
    }
  }
}

/** Report fédéral américain : samedi → vendredi, dimanche → lundi. */
function usObserved(d: YMD): YMD | null {
  const wd = weekday(d.y, d.m, d.d);
  if (wd === 6) return addDays(d, -1);
  if (wd === 0) return addDays(d, 1);
  return null;
}

export function holidaysForYear(
  country: CountryHolidays,
  y: number,
  lang: string,
  opts: { includeUnconfirmed: boolean; observances: boolean },
): HolidayOccurrence[] {
  const out: HolidayOccurrence[] = [];
  for (const h of country.holidays) {
    if (h.from !== undefined && y < h.from) continue;
    if (h.to !== undefined && y > h.to) continue;
    if (!h.official && !opts.observances) continue;
    const needsConfirmation = Boolean(h.needsConfirmation) || h.rule.type === 'hijri';
    if (needsConfirmation && !opts.includeUnconfirmed) continue;
    const name = (h.name as Record<string, string | undefined>)[lang] ?? h.name.fr;
    for (const date of resolveRule(h.rule, y)) {
      out.push({ date, id: h.id, name, country: country.code, kind: kindOf(h.rule), official: h.official, needsConfirmation });
      if (h.observed === 'us' || h.observed === 'sunday-before') {
        const obs = h.observed === 'us' ? usObserved(date) : weekday(date.y, date.m, date.d) === 0 ? addDays(date, -1) : null;
        if (obs) {
          out.push({
            date: obs,
            id: `${h.id}-observed`,
            name: `${name} (${lang === 'fr' ? 'report' : 'observed'})`,
            country: country.code,
            kind: 'movable',
            official: true,
            needsConfirmation,
            observedOf: h.id,
          });
        }
      }
    }
  }
  return out;
}
