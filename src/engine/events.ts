import type { CalendarConfig, CalendarEvent } from '../model/types.ts';
import { monthAt, parseYmd, ymdKey, daysInMonth } from './dates.ts';
import { countryByCode } from '../holidays/data.ts';
import { holidaysForYear, type HolidayOccurrence } from '../holidays/rules.ts';
import { moonPhasesForYear, type MoonPhase } from './moon.ts';
import { LOCALES } from './locales.ts';
import { t } from '../i18n/i18n.ts';

export interface DayAnnotations {
  holidays: HolidayOccurrence[];
  events: CalendarEvent[];
  moon?: MoonPhase;
}

/** Années civiles couvertes par la période (y compris jours adjacents). */
export function periodYears(cfg: CalendarConfig): number[] {
  const first = monthAt(cfg.period.startYear, cfg.period.startMonth, 0);
  const last = monthAt(cfg.period.startYear, cfg.period.startMonth, cfg.period.monthCount - 1);
  const years: number[] = [];
  for (let y = first.y - 1; y <= last.y + 1; y++) years.push(y);
  return years;
}

/** Index des annotations (fériés, événements, lune) par clé "YYYY-MM-DD". */
export function buildAnnotations(cfg: CalendarConfig): Map<string, DayAnnotations> {
  const map = new Map<string, DayAnnotations>();
  const get = (k: string): DayAnnotations => {
    let a = map.get(k);
    if (!a) {
      a = { holidays: [], events: [] };
      map.set(k, a);
    }
    return a;
  };
  const years = periodYears(cfg);
  if (cfg.display.holidays) {
    for (const code of cfg.holidays.countries) {
      const country = countryByCode(code);
      if (!country) continue;
      for (const y of years) {
        for (const h of holidaysForYear(country, y, cfg.locale.lang, {
          includeUnconfirmed: cfg.holidays.includeUnconfirmed,
          observances: cfg.holidays.religiousObservances,
        })) {
          const a = get(ymdKey(h.date));
          // Évite les doublons quand plusieurs pays partagent la même fête.
          if (!a.holidays.some((x) => x.id === h.id && x.date.d === h.date.d)) a.holidays.push(h);
        }
      }
    }
  }
  for (const ev of cfg.holidays.custom) {
    const recurring = /^--(\d{2})-(\d{2})$/.exec(ev.date);
    if (recurring) {
      const m = +recurring[1] - 1;
      const d = +recurring[2];
      for (const y of years) if (m >= 0 && m < 12 && d >= 1 && d <= daysInMonth(y, m)) get(ymdKey({ y, m, d })).events.push(ev);
    } else {
      const p = parseYmd(ev.date);
      if (p) get(ymdKey(p)).events.push(ev);
    }
  }
  if (cfg.display.moonPhases) {
    for (const y of years) for (const mp of moonPhasesForYear(y, cfg.holidays.moonUtcOffset)) get(ymdKey(mp.date)).moon = mp.phase;
  }
  return map;
}

/** Symboles typographiques pour les phases (U+1F311… non utilisés : rendu incertain selon les polices). */
export const MOON_GLYPH: Record<MoonPhase, string> = { new: '●', firstQuarter: '◐', full: '○', lastQuarter: '◑' };

export function moonLabel(lang: keyof typeof LOCALES, p: MoonPhase): string {
  return LOCALES[lang].moon[p];
}

/** Import CSV : colonnes date;nom[;type[;couleur]] (séparateur ; ou ,). Lignes invalides ignorées et listées. */
export function parseEventsCsv(text: string): { events: CalendarEvent[]; errors: string[] } {
  const events: CalendarEvent[] = [];
  const errors: string[] = [];
  const kinds = new Set(['holiday', 'birthday', 'company', 'religious', 'custom']);
  text.split(/\r?\n/).forEach((line, i) => {
    const raw = line.trim();
    if (!raw || raw.startsWith('#')) return;
    const sep = raw.includes(';') ? ';' : ',';
    const cols = raw.split(sep).map((c) => c.trim().replace(/^"(.*)"$/, '$1'));
    if (i === 0 && /date/i.test(cols[0])) return; // en-tête
    const [date, name, kind, color] = cols;
    const valid = /^--\d{2}-\d{2}$/.test(date ?? '') || parseYmd(date ?? '') !== null;
    if (!valid || !name) {
      errors.push(t('Ligne {0} ignorée : « {1} »', { 0: i + 1, 1: raw }));
      return;
    }
    events.push({
      date,
      name,
      kind: (kinds.has(kind) ? kind : 'custom') as CalendarEvent['kind'],
      ...(color && /^#[0-9a-f]{6}$/i.test(color) ? { color } : {}),
    });
  });
  return { events, errors };
}

/** Import JSON : tableau d'objets {date, name, kind?, color?}. */
export function parseEventsJson(text: string): { events: CalendarEvent[]; errors: string[] } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { events: [], errors: [t('JSON invalide : {0}', { 0: (e as Error).message })] };
  }
  const list = Array.isArray(data) ? data : Array.isArray((data as { events?: unknown }).events) ? (data as { events: unknown[] }).events : null;
  if (!list) return { events: [], errors: [t('Le fichier doit contenir un tableau d’événements.')] };
  const lines = list.map((e) => {
    const o = e as Record<string, unknown>;
    return [o.date, o.name, o.kind, o.color].map((v) => (v === undefined ? '' : String(v))).join(';');
  });
  return parseEventsCsv(lines.join('\n'));
}

export function eventsToCsv(events: CalendarEvent[]): string {
  return ['date;name;kind;color', ...events.map((e) => [e.date, e.name.replace(/;/g, ','), e.kind, e.color ?? ''].join(';'))].join('\n');
}
