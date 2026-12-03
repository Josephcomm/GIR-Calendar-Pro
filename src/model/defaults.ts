import type { CalendarConfig, DeepPartial, TextRole, TextStyle } from './types.ts';
import { TEXT_ROLES } from './types.ts';

const baseText = (over: Partial<TextStyle>): TextStyle => ({
  font: 'ArialMT',
  size: 12,
  autoSize: true,
  color: '#1a1a1a',
  tracking: 0,
  leading: 0,
  align: 'center',
  textCase: 'none',
  opacity: 100,
  ...over,
});

export function defaultStyles(): Record<TextRole, TextStyle> {
  return {
    year: baseText({ font: 'Arial-BoldMT', size: 48, tracking: 50 }),
    monthName: baseText({ font: 'Arial-BoldMT', size: 16, textCase: 'upper', tracking: 80 }),
    dayName: baseText({ font: 'Arial-BoldMT', size: 8, color: '#555555', textCase: 'upper' }),
    date: baseText({ size: 11 }),
    saturday: baseText({ size: 11, color: '#5a5a5a' }),
    sunday: baseText({ size: 11, color: '#c0392b' }),
    holiday: baseText({ font: 'Arial-BoldMT', size: 11, color: '#c0392b' }),
    weekNumber: baseText({ size: 6, color: '#9a9a9a' }),
    adjacent: baseText({ size: 11, color: '#c8c8c8' }),
    eventName: baseText({ size: 4.5, color: '#c0392b', autoSize: true }),
  };
}

export function defaultConfig(year = new Date().getFullYear() + 1): CalendarConfig {
  return {
    schema: 1,
    name: 'Calendrier',
    period: { startYear: year, startMonth: 0, monthCount: 12 },
    locale: { lang: 'fr', dayNameFormat: 'short2', firstDayOfWeek: 1, customMonthNames: [], customDayNames: [] },
    display: {
      year: true,
      monthNames: true,
      dayNames: true,
      weekNumbers: false,
      adjacentDays: false,
      weekendHighlight: true,
      holidays: true,
      eventNames: false,
      moonPhases: false,
      weekPrefix: 'S',
      yearInMonthTitle: false,
    },
    layout: {
      kind: 'grid',
      cols: 3,
      rows: 4,
      order: 'rows',
      monthGapX: 8,
      monthGapY: 8,
      cellGapX: 0,
      cellGapY: 0,
      weekGap: 0,
      monthPadding: 2,
      cellPadding: 0.8,
      numberAlign: 'center',
      numberVAlign: 'middle',
      titlePosition: 'top',
      titleAlign: 'center',
      titleHeight: 16,
      dayNamesHeight: 10,
      yearPosition: 'top',
      yearAlign: 'center',
      yearHeight: 10,
      uniformSixWeeks: true,
      squareCells: false,
      notesHeight: 0,
      notesLines: 3,
    },
    page: {
      format: 'A4',
      orientation: 'portrait',
      width: 210,
      height: 297,
      unit: 'mm',
      dpi: 300,
      colorMode: 'rgb',
      bleed: 3,
      safeMargin: 5,
      cropMarks: false,
      marginTop: 12,
      marginRight: 12,
      marginBottom: 12,
      marginLeft: 12,
      monthsPerPage: 0,
    },
    styles: defaultStyles(),
    graphics: {
      pageBackground: { enabled: false, color: '#ffffff' },
      monthBackground: { enabled: false, color: '#f5f5f5' },
      cellBackground: { enabled: false, color: '#fafafa' },
      weekendBackground: { enabled: false, color: '#f3f3f3' },
      alternateWeeks: { enabled: false, color: '#f7f7f7' },
      titleBand: { enabled: false, color: '#1a1a1a' },
      dayNamesBand: { enabled: false, color: '#eeeeee' },
      borderH: { enabled: false, color: '#d0d0d0', width: 0.2 },
      borderV: { enabled: false, color: '#d0d0d0', width: 0.2 },
      cellOutline: { enabled: false, color: '#d0d0d0', width: 0.2 },
      monthSeparator: { enabled: false, color: '#d0d0d0', width: 0.3 },
      cornerRadius: 0,
      holidayMarker: { enabled: false, color: '#c0392b', shape: 'circle', filled: false, width: 0.25 },
      eventMarker: { enabled: true, color: '#2c6fbb', shape: 'circle', filled: false, width: 0.25 },
      notesLines: { enabled: true, color: '#cccccc', width: 0.15 },
    },
    holidays: { countries: ['CG'], includeUnconfirmed: true, religiousObservances: false, custom: [], moonUtcOffset: 1 },
    generation: { mode: 'standard', target: 'newDocument', keepAspect: true, duplex: false, versoRotate: true, transparent: false, guides: true },
  };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Fusion profonde TYPÉE : une valeur du correctif n'est retenue que si elle a le même type que la
 * valeur de base (objet ↔ objet, tableau ↔ tableau, nombre fini ↔ nombre, texte ↔ texte,
 * booléen ↔ booléen). Les clés inconnues, `null` et les types incohérents sont ignorés : un fichier
 * importé corrompu ne peut pas casser la configuration. Ne modifie pas les entrées.
 */
export function deepMerge<T>(base: T, patch: unknown): T {
  if (!isPlainObject(patch) || !isPlainObject(base)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(patch)) {
    if (!(k in out) || v === undefined || v === null) continue;
    const cur = out[k];
    if (isPlainObject(cur)) {
      if (isPlainObject(v)) out[k] = deepMerge(cur, v);
    } else if (Array.isArray(cur)) {
      if (Array.isArray(v)) out[k] = v.slice();
    } else if (typeof cur === 'number') {
      if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    } else if (typeof cur === typeof v) {
      out[k] = v;
    }
  }
  return out as T;
}

/** Valeurs autorisées des réglages à choix fermé. */
const ENUMS: [string, readonly string[]][] = [
  ['locale.lang', ['fr', 'en', 'pt', 'es', 'de', 'it']],
  ['locale.dayNameFormat', ['full', 'short3', 'short2', 'initial']],
  ['layout.kind', ['grid', 'linear', 'list']],
  ['layout.order', ['rows', 'columns']],
  ['layout.numberAlign', ['left', 'center', 'right']],
  ['layout.numberVAlign', ['top', 'middle', 'bottom']],
  ['layout.titlePosition', ['top', 'bottom', 'left', 'band']],
  ['layout.titleAlign', ['left', 'center', 'right']],
  ['layout.yearPosition', ['top', 'bottom', 'none']],
  ['layout.yearAlign', ['left', 'center', 'right']],
  ['page.format', ['A6', 'A5', 'A4', 'A3', 'A2', 'A1', 'A0', 'custom']],
  ['page.orientation', ['portrait', 'landscape', 'square']],
  ['page.colorMode', ['rgb', 'cmyk']],
  ['page.unit', ['mm', 'cm', 'px', 'in']],
  ['graphics.holidayMarker.shape', ['circle', 'box']],
  ['graphics.eventMarker.shape', ['circle', 'box']],
  ['generation.mode', ['fast', 'standard', 'detailed']],
  ['generation.target', ['newDocument', 'activeDocument', 'selection']],
];

function getAt(o: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((a, k) => (isPlainObject(a) ? a[k] : undefined), o);
}
function setAt(o: unknown, path: string, v: unknown): void {
  const ks = path.split('.');
  let a = o as Record<string, unknown>;
  for (let i = 0; i < ks.length - 1; i++) a = a[ks[i]] as Record<string, unknown>;
  a[ks[ks.length - 1]] = v;
}

export function cloneConfig(c: CalendarConfig): CalendarConfig {
  return JSON.parse(JSON.stringify(c)) as CalendarConfig;
}

/** Applique un modèle partiel sur les valeurs par défaut (en conservant période et langue si demandé). */
export function applyPatch(base: CalendarConfig, patch: DeepPartial<CalendarConfig>): CalendarConfig {
  return normalizeConfig(deepMerge(cloneConfig(base), patch));
}

const clamp = (v: number, min: number, max: number, dflt: number): number =>
  Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : dflt;

const HEX = /^#[0-9a-fA-F]{6}$/;
const CMYK = /^cmyk\(\s*\d+(\.\d+)?\s*,\s*\d+(\.\d+)?\s*,\s*\d+(\.\d+)?\s*,\s*\d+(\.\d+)?\s*\)$/i;
export function isValidColor(c: string): boolean {
  return HEX.test(c) || CMYK.test(c);
}

/**
 * Corrige les valeurs hors limites d'une configuration (importée, issue d'un modèle ou de l'UI).
 * Ne lève jamais d'exception : toute valeur invalide est remplacée par la valeur par défaut.
 */
export function normalizeConfig(input: unknown): CalendarConfig {
  const d = defaultConfig();
  const c = deepMerge(d, input);
  c.schema = 1;
  c.period.startYear = Math.round(clamp(c.period.startYear, 1583, 9999, d.period.startYear));
  c.period.startMonth = Math.round(clamp(c.period.startMonth, 0, 11, 0));
  c.period.monthCount = Math.round(clamp(c.period.monthCount, 1, 120, 12));
  c.locale.firstDayOfWeek = Math.round(clamp(c.locale.firstDayOfWeek, 0, 6, 1));
  if (!['fr', 'en', 'pt', 'es', 'de', 'it'].includes(c.locale.lang)) c.locale.lang = 'fr';
  if (!Array.isArray(c.locale.customMonthNames) || c.locale.customMonthNames.length !== 12) c.locale.customMonthNames = [];
  if (!Array.isArray(c.locale.customDayNames) || c.locale.customDayNames.length !== 7) c.locale.customDayNames = [];
  const L = c.layout;
  L.cols = Math.round(clamp(L.cols, 1, 24, 3));
  L.rows = Math.round(clamp(L.rows, 1, 24, 4));
  for (const k of ['monthGapX', 'monthGapY', 'cellGapX', 'cellGapY', 'weekGap', 'monthPadding', 'cellPadding'] as const) {
    L[k] = clamp(L[k], 0, 200, d.layout[k]);
  }
  L.titleHeight = clamp(L.titleHeight, 0, 60, d.layout.titleHeight);
  L.dayNamesHeight = clamp(L.dayNamesHeight, 0, 40, d.layout.dayNamesHeight);
  L.yearHeight = clamp(L.yearHeight, 0, 60, d.layout.yearHeight);
  L.notesHeight = clamp(L.notesHeight, 0, 70, 0);
  L.notesLines = Math.round(clamp(L.notesLines, 0, 40, 3));
  const P = c.page;
  P.width = clamp(P.width, 10, 5000, d.page.width);
  P.height = clamp(P.height, 10, 5000, d.page.height);
  P.dpi = Math.round(clamp(P.dpi, 36, 2400, 300));
  P.bleed = clamp(P.bleed, 0, 50, 3);
  P.safeMargin = clamp(P.safeMargin, 0, 100, 5);
  for (const k of ['marginTop', 'marginRight', 'marginBottom', 'marginLeft'] as const) P[k] = clamp(P[k], 0, 1000, d.page[k]);
  P.monthsPerPage = Math.round(clamp(P.monthsPerPage, 0, 120, 0));
  for (const role of TEXT_ROLES) {
    const s = (c.styles[role] = deepMerge(d.styles[role], c.styles[role]));
    s.size = clamp(s.size, 1, 1000, d.styles[role].size);
    s.tracking = clamp(s.tracking, -1000, 10000, 0);
    s.leading = clamp(s.leading, 0, 1000, 0);
    s.opacity = clamp(s.opacity, 0, 100, 100);
    if (!isValidColor(s.color)) s.color = d.styles[role].color;
    if (typeof s.font !== 'string' || !s.font) s.font = d.styles[role].font;
  }
  const g = c.graphics as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(g)) {
    if (isPlainObject(v) && typeof v.color === 'string' && !isValidColor(v.color)) {
      v.color = (d.graphics as unknown as Record<string, { color: string }>)[k].color;
    }
  }
  c.graphics.cornerRadius = clamp(c.graphics.cornerRadius, 0, 100, 0);
  if (!Array.isArray(c.holidays.countries)) c.holidays.countries = [];
  if (!Array.isArray(c.holidays.custom)) c.holidays.custom = [];
  c.holidays.moonUtcOffset = clamp(c.holidays.moonUtcOffset, -12, 14, 1);
  // Choix fermés : toute valeur inconnue revient à la valeur par défaut.
  for (const [path, allowed] of ENUMS) if (!allowed.includes(getAt(c, path) as string)) setAt(c, path, getAt(d, path));
  for (const role of TEXT_ROLES) {
    const s = c.styles[role];
    if (!['left', 'center', 'right'].includes(s.align)) s.align = d.styles[role].align;
    if (!['none', 'upper', 'lower', 'title'].includes(s.textCase)) s.textCase = d.styles[role].textCase;
  }
  // Listes : uniquement des éléments valides.
  c.holidays.countries = c.holidays.countries.filter((x): x is string => typeof x === 'string' && /^[A-Z]{2}$/.test(x));
  const KINDS = ['holiday', 'birthday', 'company', 'religious', 'custom', 'moon'];
  c.holidays.custom = c.holidays.custom
    .filter((e) => isPlainObject(e) && typeof e.date === 'string' && /^(\d{4}|-)-\d{2}-\d{2}$/.test(e.date) && typeof e.name === 'string' && e.name.trim() !== '')
    .map((e) => ({
      date: e.date,
      name: e.name.slice(0, 200),
      kind: (KINDS.includes(e.kind) ? e.kind : 'custom') as typeof e.kind,
      ...(typeof e.color === 'string' && isValidColor(e.color) ? { color: e.color } : {}),
    }));
  if (!c.locale.customMonthNames.every((x) => typeof x === 'string')) c.locale.customMonthNames = [];
  if (!c.locale.customDayNames.every((x) => typeof x === 'string')) c.locale.customDayNames = [];
  if (typeof c.name !== 'string') c.name = d.name;
  return c;
}
