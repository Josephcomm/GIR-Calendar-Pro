/**
 * GIR Calendar Pro — panneau Photoshop (UXP), interface v2.
 * Structure : en-tête · réglages essentiels · aperçu · onglets · pied fixe.
 * GIR COMMUNICATION.
 */
import type { CalendarConfig, CalendarEvent, TextRole } from '../model/types.ts';
import { applyPatch, cloneConfig, defaultConfig, normalizeConfig } from '../model/defaults.ts';
import { applyFormat, fromMm, toMm } from '../model/units.ts';
import { TEMPLATES, sanitizeUserTemplates, type Template } from '../model/templates.ts';
import { LOCALES } from '../engine/locales.ts';
import { buildAnnotations, eventsToCsv, parseEventsCsv, parseEventsJson } from '../engine/events.ts';
import { COUNTRIES, HOLIDAY_DATA_VERSION } from '../holidays/data.ts';
import { buildScene, paginate } from '../layout/layout.ts';
import { countNodes } from '../layout/scene.ts';
import { toCssColor, type SaveFormat } from '../ps/descriptors.ts';
import { requestCancel, CancelledError } from '../ps/render.ts';
import { preflight, type PreflightIssue } from '../model/preflight.ts';
import { generate, listCalendars, selfTest, undoGeneration, updateCalendar, type GenerationUndo } from '../ps/generate.ts';
import { runBench } from '../ps/bench.ts';
import type { StoredCalendar } from '../ps/metadata.ts';
import { pickFolder } from '../ps/export.ts';
import { Preview, drawScene, makeFontLookup, type FontLookup } from './preview.ts';
import { getPath, h, setPath } from './dom.ts';
import { LANGUAGES, N_, decimal, detectLanguage, getLanguage, locale, setLanguage, t } from '../i18n/i18n.ts';
import {
  Refresh, applyThemeMode, button, chips, closePopover, colorField, disclosure, fontField, hostThemeIsDark, icon, iconButton, num, onHostThemeChange,
  popover, row, sectionTitle, seg, select, setDisabled, setIcon, setPopoverHost, setTone, textInput, tip, toggle, toggleRow, type Bind, type FontEntry,
} from './kit.ts';
import { loadConfig, loadUi, loadUserTemplates, openTextFile, resetAll, saveConfig, saveTextFile, saveUi, saveUserTemplates, type UiPrefs } from './storage.ts';

export const VERSION = '1.4.1';

/* ================================================================== */
/* État                                                                */
/* ================================================================== */

let cfg: CalendarConfig = loadConfig() ?? defaultConfig();
let ui: UiPrefs = loadUi();
let userTemplates: Template[] = loadUserTemplates();
let previewPage = 0;
let busy = false;
let exportFolder: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
const R = new Refresh();

const ps = (): any => require('photoshop'); // eslint-disable-line @typescript-eslint/no-explicit-any

function loadFonts(): FontEntry[] {
  try {
    return Array.from(ps().app.fonts as Iterable<FontEntry>)
      .map((f) => ({ postScriptName: f.postScriptName, family: f.family, style: f.style }))
      .sort((a, b) => (a.family === b.family ? a.style.localeCompare(b.style) : a.family.localeCompare(b.family)));
  } catch {
    return [];
  }
}
const FONTS = loadFonts();
const FONT_LOOKUP: FontLookup = makeFontLookup(FONTS);

/* ---------------- Liaison configuration ↔ contrôles ---------------- */

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function persistConfig(): void {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveConfig(cfg), 300);
}
function persistUi(): void {
  saveUi(ui);
}

/* ---------------- Historique des réglages (annuler / rétablir) ---------------- */

interface Snap {
  label: string;
  key: string;
  cfg: string;
  t: number;
}
const past: Snap[] = [];
let future: Snap[] = [];
const HISTORY_MAX = 100;

const PATH_LABELS: [RegExp, string][] = [
  [/^period\.startYear/, N_('Année')], [/^period\./, N_('Période')], [/^page\.orientation/, N_('Orientation')], [/^page\.(format|width|height|unit)/, N_('Format')],
  [/^page\./, N_('Imprimerie')], [/^locale\./, N_('Calendrier')], [/^layout\./, N_('Disposition')], [/^display\.(holidays|eventNames|moonPhases)/, N_('Événements')],
  [/^display\./, N_('Affichage')], [/^graphics\./, N_('Couleurs')], [/^holidays\./, N_('Événements')], [/^generation\./, N_('Export')],
];
const ROLE_NAMES: Record<string, string> = { year: N_('année'), monthName: N_('mois'), dayName: N_('jours'), date: N_('dates'), saturday: N_('samedis'), sunday: N_('dimanches'), holiday: N_('fériés'), weekNumber: N_('semaines'), adjacent: N_('voisins'), eventName: N_('événements') };
function labelFor(path: string): string {
  const st = /^styles\.(\w+)\./.exec(path);
  if (st) return t('Typographie · {0}', { 0: t(ROLE_NAMES[st[1]] ?? st[1]) });
  const found = PATH_LABELS.find(([re]) => re.test(path))?.[1];
  return found ? t(found) : t('Modification');
}

/** Mémorise l'état AVANT une modification. Les retouches rapides d'un même réglage sont fusionnées. */
function record(before: string, label: string, key: string): void {
  const last = past[past.length - 1];
  const now = Date.now();
  if (last && last.key === key && key !== '' && now - last.t < 1200) {
    last.t = now; // même réglage modifié en continu (glisser, flèches) : une seule étape
  } else {
    past.push({ label, key, cfg: before, t: now });
    if (past.length > HISTORY_MAX) past.shift();
  }
  future = [];
  refreshHistoryButtons();
}

function restoreSnap(json: string): void {
  cfg = normalizeConfig(JSON.parse(json));
  previewPage = Math.min(previewPage, paginate(cfg).length - 1);
  R.run();
  schedulePreview();
  persistConfig();
}

function undo(): void {
  const sn = past.pop();
  if (!sn) return;
  future.push({ ...sn, cfg: JSON.stringify(cfg) });
  restoreSnap(sn.cfg);
  refreshHistoryButtons();
  status(t('Annulé : {0}', { 0: sn.label }), 'ok');
}

function redo(): void {
  const sn = future.pop();
  if (!sn) return;
  past.push({ ...sn, cfg: JSON.stringify(cfg), t: 0 });
  restoreSnap(sn.cfg);
  refreshHistoryButtons();
  status(t('Rétabli : {0}', { 0: sn.label }), 'ok');
}

/** Revient à l'état qui précédait l'étape `index` (les étapes suivantes restent disponibles via « Rétablir »). */
function jumpTo(index: number): void {
  while (past.length > index) {
    const sn = past.pop() as Snap;
    future.push({ ...sn, cfg: JSON.stringify(cfg) });
    cfg = normalizeConfig(JSON.parse(sn.cfg));
  }
  restoreSnap(JSON.stringify(cfg));
  refreshHistoryButtons();
  status(t('État précédent restauré.'), 'ok');
}

let undoBtn: HTMLElement | null = null;
let redoBtn: HTMLElement | null = null;
function refreshHistoryButtons(): void {
  if (undoBtn) {
    setDisabled(undoBtn, !past.length);
    undoBtn.setAttribute('title', past.length ? t('Annuler : {0} (Ctrl/Cmd + Z)', { 0: past[past.length - 1].label }) : t('Rien à annuler'));
  }
  if (redoBtn) {
    setDisabled(redoBtn, !future.length);
    redoBtn.setAttribute('title', future.length ? t('Rétablir : {0} (Ctrl/Cmd + Maj + Z)', { 0: future[future.length - 1].label }) : t('Rien à rétablir'));
  }
}

function ago(tpl: number): string {
  const sec = Math.round((Date.now() - tpl) / 1000);
  if (sec < 60) return t('il y a {0} s', { 0: sec });
  const m = Math.round(sec / 60);
  return m < 60 ? t('il y a {0} min', { 0: m }) : t('il y a {0} h', { 0: Math.round(m / 60) });
}

function openHistory(anchor: HTMLElement): void {
  const list = h('div', { class: 'hist-l' });
  list.appendChild(h('div', { class: 'hist-i cur' }, icon('check', 'a', 12), h('span', { text: t(' État actuel') })));
  for (let i = past.length - 1; i >= 0; i--) {
    const sn = past[i];
    const it = h('div', { class: 'hist-i', tabindex: 0, title: t('Revenir à l’état avant cette modification') }, h('span', { text: sn.label }), h('i', { text: ago(sn.t || Date.now()) }));
    it.addEventListener('click', () => {
      jumpTo(i);
      closePopover();
    });
    list.appendChild(it);
  }
  if (!past.length) list.appendChild(h('div', { class: 'empty', text: t('Aucune modification depuis l’ouverture du panneau.') }));
  popover(anchor, h('div', {},
    h('div', { class: 'cap', text: t('Historique des réglages — cliquez sur une étape pour revenir juste avant') }),
    list,
    future.length ? h('div', { class: 'note', text: t('{0} étape(s) annulée(s) : Rétablir (Ctrl/Cmd + Maj + Z) pour les retrouver.', { 0: future.length }) }) : null,
  ), { width: 270 });
}

let batching = false;
/** Plusieurs modifications liées = une seule étape d'historique. */
function batch(label: string, fn: () => void): void {
  const before = JSON.stringify(cfg);
  batching = true;
  try {
    fn();
  } finally {
    batching = false;
  }
  if (JSON.stringify(cfg) !== before) record(before, label, '');
}

function change(path: string, value: unknown): void {
  const prev = getPath(cfg, path);
  if (prev === value) return;
  if (!batching) record(JSON.stringify(cfg), labelFor(path), path);
  setPath(cfg, path, value);
  if (path === 'page.format' || path === 'page.orientation') {
    if (cfg.page.format === 'custom' && path === 'page.orientation') {
      const a = Math.max(cfg.page.width, cfg.page.height);
      const b = Math.min(cfg.page.width, cfg.page.height);
      if (cfg.page.orientation === 'square') cfg.page.width = cfg.page.height = b;
      else if (cfg.page.orientation === 'landscape') [cfg.page.width, cfg.page.height] = [a, b];
      else [cfg.page.width, cfg.page.height] = [b, a];
    } else applyFormat(cfg.page);
  }
  if (path === 'page.width' || path === 'page.height') cfg.page.format = 'custom';
  cfg = normalizeConfig(cfg);
  R.run();
  schedulePreview();
  persistConfig();
}

function setConfig(c: CalendarConfig, label = t('Modification')): void {
  record(JSON.stringify(cfg), label, '');
  cfg = normalizeConfig(c);
  previewPage = 0;
  R.run();
  schedulePreview();
  persistConfig();
}

function P<T>(path: string): Bind<T> {
  return { get: () => getPath(cfg, path) as T, set: (v: T) => change(path, v) };
}

/** Longueur de page en mm, affichée dans l'unité choisie. */
function L(path: string): Bind<number> {
  return {
    get: () => fromMm(Number(getPath(cfg, path)), cfg.page.unit, cfg.page.dpi),
    set: (v: number) => change(path, toMm(v, cfg.page.unit, cfg.page.dpi)),
  };
}
const unitLabel = (): string => cfg.page.unit;
/** Noms des mois dans la langue de l'interface (repli : français). */
const uiMonths = (): string[] => (LOCALES[getLanguage() as keyof typeof LOCALES] ?? LOCALES.fr).months;
const unitStep = (): number => ({ mm: 0.5, cm: 0.05, in: 0.01, px: 1 })[cfg.page.unit];

function UI<K extends keyof UiPrefs>(key: K, after?: () => void): Bind<UiPrefs[K]> {
  return {
    get: () => ui[key],
    set: (v) => {
      ui[key] = v;
      persistUi();
      R.run();
      after?.();
    },
  };
}

function recentColors(): string[] {
  return ui.recentColors;
}
function pushRecent(c: string): void {
  ui.recentColors = [c, ...ui.recentColors.filter((x) => x !== c)].slice(0, 16);
  persistUi();
}
const color = (path: string): HTMLElement => colorField(R, P<string>(path), toCssColor, recentColors, pushRecent);

/* ================================================================== */
/* Statut                                                              */
/* ================================================================== */

let stEl: HTMLElement;
let stText: HTMLElement;
let stRight: HTMLElement;
let statusTimer: ReturnType<typeof setTimeout> | null = null;

function status(msg: string, kind: 'idle' | 'busy' | 'ok' | 'warn' | 'error' = 'idle', sticky = false): void {
  stEl.className = `st ${kind}`;
  stText.textContent = msg;
  if (statusTimer) clearTimeout(statusTimer);
  if (!sticky && (kind === 'ok' || kind === 'idle')) statusTimer = setTimeout(() => idleStatus(), 6000);
}

function idleStatus(): void {
  if (busy) return;
  const target = { newDocument: t('nouveau document'), activeDocument: t('document actif'), selection: t('sélection active') }[cfg.generation.target];
  status(t('Prêt · {0}', { 0: target }), 'idle', true);
}

function humanError(e: unknown): string {
  if (e instanceof CancelledError) return t('Génération annulée : aucune modification n’a été conservée.');
  const m = e instanceof Error ? e.message : String(e);
  if (/modal state|host is in a modal/i.test(m)) return t('Photoshop est occupé (une boîte de dialogue ou un outil est actif). Terminez l’action en cours puis réessayez.');
  if (/code -128/.test(m)) return t('{0} Photoshop a refusé une commande dans ce contexte : fermez les boîtes de dialogue, validez la transformation en cours, puis réessayez.', { 0: m });
  return m;
}

/* ================================================================== */
/* Aperçu                                                              */
/* ================================================================== */

let preview: Preview;
let pagerEl: HTMLElement;
let pagerLabel: HTMLElement;
let zoomLabel: HTMLElement;
let metaEl: HTMLElement;
let layerInfo = '';
let previewTimer: ReturnType<typeof setTimeout> | null = null;

function schedulePreview(): void {
  if (previewTimer) clearTimeout(previewTimer);
  previewTimer = setTimeout(renderPreview, 60);
  if (pfBadge) schedulePreflight();
}

function renderPreview(): void {
  try {
    const pages = paginate(cfg);
    previewPage = Math.max(0, Math.min(previewPage, pages.length - 1));
    const scene = buildScene(cfg, pages[previewPage], buildAnnotations(cfg));
    preview.render(scene, cfg.styles);
    pagerEl.style.display = pages.length > 1 ? 'flex' : 'none';
    pagerLabel.textContent = `${previewPage + 1} / ${pages.length}`;
    const c = countNodes(scene.root);
    const fmt = (mm: number): string => {
      const v = fromMm(mm, cfg.page.unit, cfg.page.dpi);
      return cfg.page.unit === 'px' ? String(Math.round(v)) : decimal(Math.round(v * 10) / 10);
    };
    layerInfo = t('≈ {0} calques', { 0: (c.texts + c.shapes + c.groups) * pages.length });
    while (metaEl.firstChild) metaEl.removeChild(metaEl.firstChild);
    const fmtName = cfg.page.format === 'custom' ? t('Perso') : cfg.page.format;
    metaEl.append(
      h('span', { class: 'badge', text: fmtName }),
      h('span', { text: `${fmt(cfg.page.width)} × ${fmt(cfg.page.height)} ${cfg.page.unit}` }),
      h('span', { text: t('{0} ppp', { 0: cfg.page.dpi }) }),
      h('span', { text: cfg.page.colorMode === 'cmyk' ? t('CMJN') : t('RVB') }),
      h('span', { class: 'grow' }),
      h('span', { class: 'r', text: t('{0} doc.', { 0: pages.length }) }),
    );
    stRight.textContent = `${layerInfo} · ${{ fast: t('rapide'), standard: t('standard'), detailed: t('détaillé') }[cfg.generation.mode]}`;
    if (!busy && stEl.classList.contains('idle')) idleStatus();
  } catch (e) {
    console.error(e);
    status(t('Aperçu impossible : {0}', { 0: humanError(e) }), 'error', true);
  }
}

/* ================================================================== */
/* Onglet Disposition                                                  */
/* ================================================================== */

const LAYOUTS: [number, number][] = [[1, 12], [12, 1], [2, 6], [6, 2], [3, 4], [4, 3]];

function layoutThumb(c: number, r: number, label: string, isOn: () => boolean, onPick: () => void, custom = false): HTMLElement {
  const box = h('div', { class: 'lay' });
  const b = h('div', { class: 'lay-b', tabindex: 0, role: 'radio', title: custom ? t('Disposition personnalisée') : t('{0} colonne(s) × {1} ligne(s)', { 0: c, 1: r }) });
  if (custom) {
    b.appendChild(icon('plus', 'm', 14));
    b.lastElementChild?.setAttribute('style', 'margin-bottom:4px;width:14px;height:14px');
  } else {
    const W = 42, H = 30, gap = 1.5;
    const cw = Math.max(1.5, Math.min(8, (W - (c - 1) * gap) / c));
    const ch = Math.max(1.5, Math.min(6.5, (H - (r - 1) * gap) / r));
    const g = h('div', { class: 'lay-g' });
    for (let y = 0; y < r; y++) {
      const rowEl = h('div', { class: 'lay-r' });
      if (y) rowEl.style.marginTop = `${gap}px`;
      for (let x = 0; x < c; x++) {
        const cell = h('div', { class: 'lay-c' });
        cell.style.width = `${cw}px`;
        cell.style.height = `${ch}px`;
        if (x) cell.style.marginLeft = `${gap}px`;
        rowEl.appendChild(cell);
      }
      g.appendChild(rowEl);
    }
    b.appendChild(g);
  }
  b.appendChild(h('span', { class: 'lay-t', text: label }));
  b.addEventListener('click', onPick);
  b.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onPick();
    }
  });
  box.appendChild(b);
  R.add(() => box.classList.toggle('on', isOn()));
  return box;
}

let customLayout = false;

function paneLayout(): HTMLElement[] {
  const isPreset = (): boolean => !customLayout && LAYOUTS.some(([c, r]) => cfg.layout.cols === c && cfg.layout.rows === r);
  const lays = h('div', { class: 'lays' },
    ...LAYOUTS.map(([c, r]) => layoutThumb(c, r, `${c}×${r}`, () => isPreset() && cfg.layout.cols === c && cfg.layout.rows === r, () => {
      customLayout = false;
      batch(t('Disposition {0}×{1}', { 0: c, 1: r }), () => {
        change('layout.cols', c);
        change('layout.rows', r);
      });
      R.run();
    })),
    layoutThumb(0, 0, t('Perso'), () => !isPreset(), () => {
      customLayout = true;
      R.run();
    }, true),
  );
  const customBox = h('div', {},
    h('div', { class: 'pair' },
      row(t('Colonnes'), num(R, P<number>('layout.cols'), { min: 1, max: 24, width: 64 })),
      row(t('Lignes'), num(R, P<number>('layout.rows'), { min: 1, max: 24, width: 64 })),
    ),
    row(t('Ordre de lecture'), seg(R, P<string>('layout.order'), [
      { value: 'rows', label: t('Lignes'), hint: t('Gauche → droite, puis ligne suivante') },
      { value: 'columns', label: t('Colonnes'), hint: t('Haut → bas, puis colonne suivante') },
    ])),
  );
  R.add(() => {
    customBox.style.display = isPreset() || cfg.layout.kind === 'linear' ? 'none' : 'block';
    lays.style.display = cfg.layout.kind === 'linear' ? 'none' : 'flex';
  });
  const langOpts = Object.entries(LOCALES).map(([k, v]) => [k, v.label] as [string, string]);
  const months = uiMonths().map((m, i) => [i, m] as [number, string]);
  return [
    sectionTitle(t('Structure')),
    seg(R, P<string>('layout.kind'), [
      { value: 'grid', label: t('Grille'), iconName: 'grid', hint: t('Un mois en grille de semaines') },
      { value: 'list', label: t('Agenda'), iconName: 'list', hint: t('Un jour par ligne, avec lignes d’écriture') },
      { value: 'linear', label: t('Linéaire'), iconName: 'linear', hint: t('Une ligne de 31 jours par mois') },
    ], { fill: true }),
    sectionTitle(t('Mois sur la page')),
    lays,
    customBox,
    sectionTitle(t('Calendrier')),
    row(t('Langue'), select(R, P<string>('locale.lang'), langOpts)),
    row(t('Début'), select(R, P<number>('period.startMonth'), months), t('Premier mois du calendrier')),
    row(t('Semaine'), seg(R, P<number>('locale.firstDayOfWeek'), [
      { value: 1, label: t('Lun'), hint: t('La semaine commence le lundi (ISO)') },
      { value: 0, label: t('Dim'), hint: t('La semaine commence le dimanche') },
      { value: 6, label: t('Sam'), hint: t('La semaine commence le samedi') },
    ])),
    row(t('Noms des jours'), seg(R, P<string>('locale.dayNameFormat'), [
      { value: 'full', label: t('Lundi') }, { value: 'short3', label: t('Lun') }, { value: 'short2', label: t('Lu') }, { value: 'initial', label: t('L') },
    ], { compact: true })),
    sectionTitle(t('Espacements')),
    h('div', { class: 'pair' },
      row(t('Mois ↔'), num(R, P<number>('layout.monthGapX'), { min: 0, max: 200, step: 0.5, unit: 'mm', width: 72 }), t('Espace horizontal entre les mois')),
      row(t('Mois ↕'), num(R, P<number>('layout.monthGapY'), { min: 0, max: 200, step: 0.5, unit: 'mm', width: 72 }), t('Espace vertical entre les mois')),
      row(t('Cases ↔'), num(R, P<number>('layout.cellGapX'), { min: 0, max: 50, step: 0.1, unit: 'mm', width: 72 }), t('Espace horizontal entre les cases')),
      row(t('Cases ↕'), num(R, P<number>('layout.cellGapY'), { min: 0, max: 50, step: 0.1, unit: 'mm', width: 72 }), t('Espace vertical entre les cases')),
    ),
    sectionTitle(t('Chiffres')),
    row(t('Alignement'), h('div', { class: 'row-c' },
      seg(R, P<string>('layout.numberAlign'), [
        { value: 'left', iconName: 'alignL', hint: t('Aligner à gauche') }, { value: 'center', iconName: 'alignC', hint: t('Centrer') }, { value: 'right', iconName: 'alignR', hint: t('Aligner à droite') },
      ]),
      h('div', { style: 'width:6px' }),
      seg(R, P<string>('layout.numberVAlign'), [
        { value: 'top', iconName: 'vTop', hint: t('En haut de la case') }, { value: 'middle', iconName: 'vMid', hint: t('Au milieu') }, { value: 'bottom', iconName: 'vBot', hint: t('En bas') },
      ]),
    )),
    toggleRow(R, t('Toujours 6 semaines'), P<boolean>('layout.uniformSixWeeks'), t('Tous les mois ont la même hauteur')),
    toggleRow(R, t('Cases carrées'), P<boolean>('layout.squareCells')),
    toggleRow(R, t('Numéros de semaine ISO'), P<boolean>('display.weekNumbers')),
    toggleRow(R, t('Jours des mois voisins'), P<boolean>('display.adjacentDays')),
    toggleRow(R, t('Week-ends mis en évidence'), P<boolean>('display.weekendHighlight')),
    disc('layout-titles', t('Titres et année'), () => [
      toggleRow(R, t('Afficher l’année'), P<boolean>('display.year')),
      toggleRow(R, t('Afficher les noms des mois'), P<boolean>('display.monthNames')),
      toggleRow(R, t('Afficher les noms des jours'), P<boolean>('display.dayNames')),
      toggleRow(R, t('Année dans le titre des mois'), P<boolean>('display.yearInMonthTitle')),
      row(t('Titre des mois'), seg(R, P<string>('layout.titlePosition'), [
        { value: 'top', label: t('Haut') }, { value: 'bottom', label: t('Bas') }, { value: 'left', label: t('Gauche') }, { value: 'band', label: t('Bandeau') },
      ], { compact: true })),
      row(t('Alignement titre'), seg(R, P<string>('layout.titleAlign'), [
        { value: 'left', iconName: 'alignL' }, { value: 'center', iconName: 'alignC' }, { value: 'right', iconName: 'alignR' },
      ])),
      row(t('Année'), seg(R, P<string>('layout.yearPosition'), [{ value: 'top', label: t('Haut') }, { value: 'bottom', label: t('Bas') }, { value: 'none', label: t('Masquée') }], { compact: true })),
      row(t('Alignement année'), seg(R, P<string>('layout.yearAlign'), [
        { value: 'left', iconName: 'alignL' }, { value: 'center', iconName: 'alignC' }, { value: 'right', iconName: 'alignR' },
      ])),
      h('div', { class: 'pair' },
        row(t('Hauteur titre'), num(R, P<number>('layout.titleHeight'), { min: 0, max: 60, unit: '%', width: 64 })),
        row(t('Hauteur jours'), num(R, P<number>('layout.dayNamesHeight'), { min: 0, max: 40, unit: '%', width: 64 })),
        row(t('Hauteur année'), num(R, P<number>('layout.yearHeight'), { min: 0, max: 60, unit: '%', width: 64 })),
        row(t('Préfixe sem.'), textInput(R, P<string>('display.weekPrefix')), t('Texte devant les numéros de semaine (ex. S, W, KW)')),
      ),
    ]),
    disc('layout-notes', t('Notes et marges'), () => [
      h('div', { class: 'pair' },
        row(t('Zone de notes'), num(R, P<number>('layout.notesHeight'), { min: 0, max: 70, unit: '%', width: 64 })),
        row(t('Nombre de lignes'), num(R, P<number>('layout.notesLines'), { min: 0, max: 40, width: 64 })),
        row(t('Marge mois'), num(R, P<number>('layout.monthPadding'), { min: 0, max: 50, step: 0.5, unit: 'mm', width: 72 })),
        row(t('Marge case'), num(R, P<number>('layout.cellPadding'), { min: 0, max: 20, step: 0.1, unit: 'mm', width: 72 })),
        row(t('Entre semaines'), num(R, P<number>('layout.weekGap'), { min: 0, max: 50, step: 0.1, unit: 'mm', width: 72 })),
      ),
    ]),
    disc('layout-names', t('Noms personnalisés'), () => [customNames()]),
  ];
}

function disc(id: string, title: string, build: () => HTMLElement[]): HTMLElement {
  return disclosure(title, build, ui.openDisclosures.includes(id), (open) => {
    ui.openDisclosures = open ? [...new Set([...ui.openDisclosures, id])] : ui.openDisclosures.filter((x) => x !== id);
    persistUi();
  });
}

function customNames(): HTMLElement {
  const months = h('textarea', { class: 'txt', placeholder: t('12 noms séparés par des virgules (vide = langue choisie)') });
  const days = h('textarea', { class: 'txt', placeholder: t('7 noms, en commençant par dimanche (vide = langue choisie)') });
  R.add(() => {
    if (document.activeElement !== months) months.value = cfg.locale.customMonthNames.join(', ');
    if (document.activeElement !== days) days.value = cfg.locale.customDayNames.join(', ');
  });
  const split = (s: string): string[] => s.split(',').map((x) => x.trim()).filter(Boolean);
  months.addEventListener('change', () => {
    const v = split(months.value);
    if (v.length && v.length !== 12) status(t('Il faut exactement 12 noms de mois ({0} saisis).', { 0: v.length }), 'warn');
    else change('locale.customMonthNames', v);
  });
  days.addEventListener('change', () => {
    const v = split(days.value);
    if (v.length && v.length !== 7) status(t('Il faut exactement 7 noms de jours ({0} saisis).', { 0: v.length }), 'warn');
    else change('locale.customDayNames', v);
  });
  return h('div', {}, h('div', { class: 'cap', text: t('Mois') }), months, h('div', { class: 'cap', style: 'margin-top:6px', text: t('Jours') }), days);
}

/* ================================================================== */
/* Onglet Typographie                                                  */
/* ================================================================== */

const ROLES: { value: TextRole; label: string }[] = [
  { value: 'year', label: N_('Année') }, { value: 'monthName', label: N_('Mois') }, { value: 'dayName', label: N_('Jours') }, { value: 'date', label: N_('Dates') },
  { value: 'saturday', label: N_('Samedis') }, { value: 'sunday', label: N_('Dimanches') }, { value: 'holiday', label: N_('Fériés') },
  { value: 'weekNumber', label: N_('Semaines') }, { value: 'adjacent', label: N_('Voisins') }, { value: 'eventName', label: N_('Événements') },
];

function S<T>(key: string): Bind<T> {
  return { get: () => getPath(cfg, `styles.${ui.typoRole}.${key}`) as T, set: (v: T) => change(`styles.${ui.typoRole}.${key}`, v) };
}

function paneTypo(): HTMLElement[] {
  const spec = h('div', { class: 'spec' });
  const specT = h('div', { class: 'spec-t' });
  const specI = h('div', { class: 'spec-i' });
  spec.append(specT, specI);
  R.add(() => {
    const st = cfg.styles[ui.typoRole as TextRole];
    if (!st) return;
    const f = FONT_LOOKUP(st.font);
    const sample: Record<string, string> = { year: '2027', monthName: t('Janvier'), dayName: t('Lu Ma Me'), weekNumber: t('S1 S2 S53'), eventName: t('Fête nationale') };
    specT.textContent = sample[ui.typoRole] ?? '1 · 14 · 28';
    specT.style.fontFamily = `"${f.family}", Arial, sans-serif`;
    specT.style.fontWeight = f.weight;
    specT.style.fontStyle = f.style;
    specT.style.color = toCssColor(st.color);
    specT.style.opacity = String(st.opacity / 100);
    specT.style.letterSpacing = `${(st.tracking / 1000) * 22}px`;
    specT.style.textTransform = st.textCase === 'upper' ? 'uppercase' : st.textCase === 'lower' ? 'lowercase' : 'none';
    specI.textContent = t('{0} pt', { 0: st.size });
  });
  return [
    sectionTitle(t('Élément')),
    chips(R, UI('typoRole'), ROLES.map((r) => ({ ...r, label: t(r.label) }))),
    fontField(R, S<string>('font'), FONTS),
    h('div', { class: 'tline' },
      num(R, S<number>('size'), { min: 1, max: 1000, step: 0.5, unit: 'pt', iconName: 'size', hint: t('Taille du texte') }),
      num(R, S<number>('tracking'), { min: -1000, max: 10000, step: 10, unit: '‰', iconName: 'tracking', hint: t('Interlettrage (millièmes de cadratin, comme Photoshop)') }),
      num(R, S<number>('leading'), { min: 0, max: 1000, step: 5, unit: '%', iconName: 'leading', hint: t('Interligne en % de la taille (0 = automatique)') }),
    ),
    toggleRow(R, t('Taille automatique'), S<boolean>('autoSize'), t('Réduit le texte si la zone disponible est trop petite (la taille saisie est un maximum)')),
    row(t('Casse'), seg(R, S<string>('textCase'), [
      { value: 'none', label: 'Aa', hint: t('Telle quelle') }, { value: 'upper', label: 'AA', hint: t('MAJUSCULES') }, { value: 'lower', label: 'aa', hint: t('minuscules') }, { value: 'title', label: 'Ab', hint: t('Initiales en capitale') },
    ])),
    row(t('Alignement'), seg(R, S<string>('align'), [
      { value: 'left', iconName: 'alignL', hint: t('Gauche') }, { value: 'center', iconName: 'alignC', hint: t('Centre') }, { value: 'right', iconName: 'alignR', hint: t('Droite') },
    ]), t('Pour les dates, l’alignement se règle dans Disposition › Chiffres')),
    row(t('Couleur'), colorField(R, S<string>('color'), toCssColor, recentColors, pushRecent)),
    row(t('Opacité'), num(R, S<number>('opacity'), { min: 0, max: 100, unit: '%', iconName: 'opacity', width: 80 })),
    spec,
    h('div', { class: 'btns' },
      button(t('Police sur toutes les dates'), () => {
        const role = ui.typoRole as TextRole;
        const c = cloneConfig(cfg);
        for (const r of ['date', 'saturday', 'sunday', 'holiday', 'adjacent'] as TextRole[]) c.styles[r].font = c.styles[role].font;
        setConfig(c, t('Police sur toutes les dates'));
        status(t('Police appliquée aux dates, samedis, dimanches, fériés et jours voisins.'), 'ok');
      }, { small: true, hint: t('Copie la police de l’élément sélectionné sur toutes les dates') }),
      button(t('Taille sur toutes les dates'), () => {
        const role = ui.typoRole as TextRole;
        const c = cloneConfig(cfg);
        for (const r of ['date', 'saturday', 'sunday', 'holiday', 'adjacent'] as TextRole[]) c.styles[r].size = c.styles[role].size;
        setConfig(c, t('Taille sur toutes les dates'));
        status(t('Taille appliquée à toutes les dates.'), 'ok');
      }, { small: true }),
    ),
    h('div', { class: 'note', text: t('Les dates sont ancrées par l’alignement de paragraphe de Photoshop : l’alignement reste exact même avec des chiffres proportionnels.') }),
  ];
}

/* ================================================================== */
/* Onglet Couleurs                                                     */
/* ================================================================== */

const PALETTES: { name: string; accent: string; dark: string; light: string }[] = [
  { name: N_('Rouge Congo'), accent: '#c0392b', dark: '#1a1a1a', light: '#f6e7e5' },
  { name: N_('Vert forêt'), accent: '#1e7d4f', dark: '#16261d', light: '#e3f1ea' },
  { name: N_('Bleu institution'), accent: '#0b4f8a', dark: '#132b45', light: '#e2ecf6' },
  { name: N_('Or'), accent: '#b8953f', dark: '#262016', light: '#f5eedc' },
  { name: N_('Orange'), accent: '#e26a1b', dark: '#2a1a10', light: '#fbe8da' },
  { name: N_('Violet'), accent: '#6c3fa0', dark: '#21152f', light: '#eee6f6' },
  { name: N_('Gris pur'), accent: '#555555', dark: '#111111', light: '#efefef' },
];

function applyPalette(p: { name: string; accent: string; dark: string; light: string }): void {
  const c = cloneConfig(cfg);
  c.styles.sunday.color = p.accent;
  c.styles.holiday.color = p.accent;
  c.styles.monthName.color = c.graphics.titleBand.enabled || c.layout.titlePosition === 'band' ? '#ffffff' : p.accent;
  c.styles.year.color = p.dark;
  c.styles.date.color = p.dark;
  c.styles.saturday.color = p.dark;
  c.styles.dayName.color = p.accent;
  c.graphics.titleBand.color = p.accent;
  c.graphics.weekendBackground.color = p.light;
  c.graphics.holidayMarker.color = p.accent;
  c.graphics.dayNamesBand.color = p.light;
  setConfig(c, t('Palette « {0} »', { 0: t(p.name) }));
  status(t('Palette « {0} » appliquée.', { 0: t(p.name) }), 'ok');
}

/** Élément graphique : interrupteur · libellé · couleur · épaisseur. */
function gfx(label: string, path: string, withWidth = false, hint?: string): HTMLElement {
  const b = P<boolean>(`${path}.enabled`);
  const el = h('div', { class: 'gfx' }, toggle(R, b), h('span', { class: 'row-l', text: label }), color(`${path}.color`),
    withWidth ? num(R, P<number>(`${path}.width`), { min: 0, max: 20, step: 0.05, unit: 'mm', hint: t('Épaisseur') }) : null);
  R.add(() => el.classList.toggle('off', !b.get()));
  return tip(el, hint);
}

function paneColors(): HTMLElement[] {
  const pals = h('div', { class: 'pals' }, ...PALETTES.map((p) => {
    const el = h('div', { class: 'pal', tabindex: 0, title: t(p.name), role: 'button' }, ...[p.accent, p.dark, p.light].map((c) => {
      const d = h('div');
      d.style.backgroundColor = c;
      return d;
    }));
    el.addEventListener('click', () => applyPalette(p));
    el.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter') applyPalette(p);
    });
    return el;
  }));
  return [
    sectionTitle(t('Palettes')),
    pals,
    sectionTitle(t('Fonds')),
    gfx(t('Page'), 'graphics.pageBackground'),
    gfx(t('Mois'), 'graphics.monthBackground'),
    gfx(t('Cases'), 'graphics.cellBackground'),
    gfx(t('Week-ends'), 'graphics.weekendBackground'),
    gfx(t('Semaines alternées'), 'graphics.alternateWeeks'),
    gfx(t('Bande de titre'), 'graphics.titleBand'),
    gfx(t('Bande des jours'), 'graphics.dayNamesBand'),
    toggleRow(R, t('Document à fond transparent'), P<boolean>('generation.transparent'), t('Nouveau document sans calque d’arrière-plan blanc')),
    sectionTitle(t('Filets et bordures')),
    gfx(t('Filets horizontaux'), 'graphics.borderH', true),
    gfx(t('Filets verticaux'), 'graphics.borderV', true),
    gfx(t('Contour des cases'), 'graphics.cellOutline', true),
    gfx(t('Séparateurs de mois'), 'graphics.monthSeparator', true),
    gfx(t('Lignes de notes'), 'graphics.notesLines', true),
    row(t('Coins arrondis'), num(R, P<number>('graphics.cornerRadius'), { min: 0, max: 100, step: 0.1, unit: 'mm', width: 72 })),
    sectionTitle(t('Mise en évidence')),
    gfx(t('Jours fériés'), 'graphics.holidayMarker', true, t('Cercle ou encadré autour des jours fériés')),
    row(t('Forme'), h('div', { class: 'row-c' },
      seg(R, P<string>('graphics.holidayMarker.shape'), [{ value: 'circle', label: t('Cercle') }, { value: 'box', label: t('Encadré') }], { compact: true }),
      h('div', { style: 'width:6px' }),
      seg(R, P<boolean>('graphics.holidayMarker.filled'), [{ value: false, label: t('Contour') }, { value: true, label: t('Plein') }], { compact: true }),
    )),
    gfx(t('Dates importantes'), 'graphics.eventMarker', true, t('Marqueur des dates personnalisées')),
    row(t('Forme'), h('div', { class: 'row-c' },
      seg(R, P<string>('graphics.eventMarker.shape'), [{ value: 'circle', label: t('Cercle') }, { value: 'box', label: t('Encadré') }], { compact: true }),
      h('div', { style: 'width:6px' }),
      seg(R, P<boolean>('graphics.eventMarker.filled'), [{ value: false, label: t('Contour') }, { value: true, label: t('Plein') }], { compact: true }),
    )),
    h('div', { class: 'note', text: t('Couleurs en #RRGGBB ou en CMJN exact (saisie C, M, J, N dans le sélecteur). En document CMJN, préférez les valeurs CMJN.') }),
  ];
}

/* ================================================================== */
/* Onglet Modèles                                                      */
/* ================================================================== */

/** Nom et description affichés : les modèles intégrés sont traduits, les modèles personnels restent tels quels. */
const tplName = (tpl: Template): string => (tpl.user ? tpl.name : t(tpl.name));
const tplDesc = (tpl: Template): string => (tpl.user ? tpl.description : t(tpl.description));

function templateScene(tpl: Template): ReturnType<typeof buildScene> {
  const c = applyPatch(defaultConfig(cfg.period.startYear), tpl.config);
  c.locale.lang = tpl.config.locale?.lang ?? cfg.locale.lang;
  c.generation.mode = 'fast';
  c.display.eventNames = false;
  return buildScene(c, paginate(c)[0], buildAnnotations(c));
}

function renderThumb(tpl: Template, host: HTMLElement): void {
  const hostW = host.clientWidth || 140;
  const W = Math.max(80, hostW - 12);
  const H = 92;
  try {
    const scene = templateScene(tpl);
    const s = Math.min(W / scene.width, H / scene.height);
    const page = h('div', { class: 'pv-page' });
    const styles = applyPatch(defaultConfig(), tpl.config).styles;
    drawScene(page, scene, s, styles, FONT_LOOKUP, 900, false);
    page.style.left = `${(hostW - scene.width * s) / 2}px`;
    page.style.top = `${(104 - scene.height * s) / 2}px`;
    while (host.firstChild && host.firstChild !== host.lastChild) host.removeChild(host.firstChild);
    host.insertBefore(page, host.firstChild);
  } catch (e) {
    console.error('[GIR Calendar] Miniature', tpl.id, e);
  }
}

function paneTemplates(): HTMLElement[] {
  const query = { v: '' };
  const searchIn = h('input', { type: 'text', class: 'txt', placeholder: t('Rechercher parmi {0} modèles…', { 0: TEMPLATES.length }) });
  const search = h('div', { class: 'search' }, icon('search', 'm', 13), searchIn);
  const cats = [N_('Tous'), N_('Favoris'), N_('Mes modèles')];
  const categories = [...new Set(TEMPLATES.map((tpl) => tpl.category))];
  const gal = h('div', { class: 'gal' });
  const queue: (() => void)[] = [];
  let pumping = false;
  const pump = (): void => {
    if (pumping) return;
    pumping = true;
    const step = (): void => {
      const job = queue.shift();
      if (!job) {
        pumping = false;
        return;
      }
      job();
      setTimeout(step, 0);
    };
    setTimeout(step, 0);
  };
  const draw = (): void => {
    queue.length = 0;
    while (gal.firstChild) gal.removeChild(gal.firstChild);
    const all = [...TEMPLATES, ...userTemplates];
    const q = query.v.trim().toLowerCase();
    const list = all.filter((tpl) => {
      if (ui.templateCategory === 'Favoris' && !ui.favorites.includes(tpl.id)) return false;
      if (ui.templateCategory === 'Mes modèles' && !tpl.user) return false;
      if (!['Tous', 'Favoris', 'Mes modèles'].includes(ui.templateCategory) && tpl.category !== ui.templateCategory) return false;
      return !q || `${tpl.name} ${tpl.category} ${tpl.description} ${tplName(tpl)} ${t(tpl.category)} ${tplDesc(tpl)}`.toLowerCase().includes(q);
    });
    if (!list.length) gal.appendChild(h('div', { class: 'empty', text: ui.templateCategory === 'Favoris' ? t('Aucun favori : cliquez sur l’étoile d’un modèle.') : t('Aucun modèle.') }));
    for (const tpl of list) {
      const fav = ui.favorites.includes(tpl.id);
      const favBtn = h('div', { class: 'card-fav', title: fav ? t('Retirer des favoris') : t('Ajouter aux favoris'), tabindex: 0 }, icon(fav ? 'starFill' : 'star', 'm', 12));
      const thumb = h('div', { class: 'card-t' }, favBtn);
      const nm = h('div', { class: 'card-n' }, h('b', { text: tplName(tpl) }), h('i', { text: tpl.user ? t('Perso') : t(tpl.category) }));
      const cardB = h('div', { class: 'card-b', tabindex: 0, title: tplDesc(tpl) }, thumb, nm);
      if (tpl.user) {
        cardB.appendChild(h('div', { class: 'card-a' },
          iconButton('export', t('Exporter ce modèle'), () => void exportTemplate(tpl), 'small'),
          iconButton('trash', t('Supprimer ce modèle'), () => {
            userTemplates = userTemplates.filter((x) => x.id !== tpl.id);
            saveUserTemplates(userTemplates);
            ui.favorites = ui.favorites.filter((x) => x !== tpl.id);
            persistUi();
            draw();
            status(t('Modèle « {0} » supprimé.', { 0: tpl.name }), 'ok');
          }, 'small'),
        ));
      }
      const card = h('div', { class: 'card' }, cardB);
      R.add(() => card.classList.toggle('on', ui.activeTemplate === tpl.id));
      favBtn.addEventListener('click', (e: MouseEvent) => {
        e.stopPropagation();
        ui.favorites = ui.favorites.includes(tpl.id) ? ui.favorites.filter((x) => x !== tpl.id) : [...ui.favorites, tpl.id];
        persistUi();
        draw();
      });
      cardB.addEventListener('click', () => applyTemplate(tpl));
      cardB.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Enter') applyTemplate(tpl);
      });
      gal.appendChild(card);
      queue.push(() => renderThumb(tpl, thumb));
    }
    pump();
  };
  searchIn.addEventListener('input', () => {
    query.v = searchIn.value;
    draw();
  });
  const catB = UI('templateCategory', draw);
  const catChips = h('div', { class: 'row wrap' },
    chips(R, catB, cats.map((c) => ({ value: c, label: t(c) }))),
    h('div', { class: 'grow' }),
    select(R, { get: () => (categories.includes(catB.get() as never) ? catB.get() : ''), set: (v: string) => catB.set(v || 'Tous') },
      [['', t('Catégorie…')] as [string, string], ...categories.map((c) => [c, t(c)] as [string, string])], t('Filtrer par catégorie')),
  );
  redrawGallery = draw;
  draw();
  return [
    search,
    catChips,
    toggleRow(R, t('Conserver année, langue et fériés'), UI('keepPeriod'), t('Appliquer un modèle ne change ni la période, ni la langue, ni les pays sélectionnés')),
    gal,
    h('div', { class: 'btns' },
      button(t('Enregistrer le réglage actuel'), () => openSavePopover(), { small: true, iconName: 'save' }),
      button(t('Importer…'), () => void importTemplate(), { small: true, iconName: 'upload', hint: t('Importer un modèle .json') }),
    ),
  ];
}
let redrawGallery: () => void = () => undefined;

function applyTemplate(tpl: Template): void {
  let next = applyPatch(defaultConfig(cfg.period.startYear), tpl.config);
  if (ui.keepPeriod) {
    next.period.startYear = cfg.period.startYear;
    if (!tpl.config.period) next.period = { ...cfg.period };
    next.locale.lang = tpl.config.locale?.lang ?? cfg.locale.lang;
    if (!tpl.config.holidays?.countries) next.holidays = cloneConfig(cfg).holidays;
    else next.holidays.custom = cloneConfig(cfg).holidays.custom;
  }
  next.name = tplName(tpl);
  next = normalizeConfig(next);
  ui.activeTemplate = tpl.id;
  persistUi();
  customLayout = false;
  setConfig(next, t('Modèle « {0} »', { 0: tplName(tpl) }));
  status(t('Modèle « {0} » appliqué.', { 0: tplName(tpl) }), 'ok');
}

async function exportTemplate(tpl: Template): Promise<void> {
  try {
    const name = await saveTextFile(`${tpl.name.replace(/[^\w\- ]+/g, '_')}.gircal.json`, JSON.stringify({ format: 'gir-calendar-pro/template', version: 1, template: tpl }, null, 2));
    if (name) status(t('Modèle exporté : {0}', { 0: name }), 'ok');
  } catch (e) {
    status(t('Export impossible : {0}', { 0: humanError(e) }), 'error');
  }
}

async function importTemplate(): Promise<void> {
  try {
    const txt = await openTextFile(['json']);
    if (!txt) return;
    const data = JSON.parse(txt) as { template?: Template; config?: unknown; name?: string };
    const [src] = sanitizeUserTemplates([data.template]);
    const tpl: Template = src
      ? { ...src, id: `user-${Date.now()}` }
      : { id: `user-${Date.now()}`, name: data.name ?? t('Modèle importé'), category: 'Minimaliste', description: t('Importé'), config: normalizeConfig(data.config ?? data), user: true };
    userTemplates.push(tpl);
    saveUserTemplates(userTemplates);
    ui.templateCategory = 'Mes modèles';
    persistUi();
    R.run();
    redrawGallery();
    status(t('Modèle « {0} » importé.', { 0: tpl.name }), 'ok');
  } catch (e) {
    status(t('Import impossible : {0}', { 0: humanError(e) }), 'error');
  }
}

function saveUserTemplate(name: string): void {
  const tpl: Template = { id: `user-${Date.now()}`, name, category: 'Minimaliste', description: t('Modèle personnel'), config: cloneConfig(cfg), user: true };
  userTemplates.push(tpl);
  saveUserTemplates(userTemplates);
  ui.activeTemplate = tpl.id;
  persistUi();
  redrawGallery();
  R.run();
  status(t('Modèle « {0} » enregistré dans Mes modèles.', { 0: name }), 'ok');
}

/* ================================================================== */
/* Onglet Événements                                                   */
/* ================================================================== */

const KIND_LABEL: Record<CalendarEvent['kind'], string> = { custom: N_('Perso'), birthday: N_('Anniversaire'), company: N_('Entreprise'), religious: N_('Religieux'), holiday: N_('Férié'), moon: N_('Lune') };

function paneEvents(): HTMLElement[] {
  const countries = COUNTRIES.map((c) => {
    const b: Bind<boolean> = {
      get: () => cfg.holidays.countries.includes(c.code),
      set: (v) => {
        const set = new Set(cfg.holidays.countries);
        if (v) set.add(c.code);
        else set.delete(c.code);
        change('holidays.countries', [...set]);
      },
    };
    const el = toggleRow(R, t(c.name), b, t('Vérification : {0}\nSource : {1}{2}', { 0: t(c.verification), 1: c.source, 2: c.notes ? `\n${t(c.notes)}` : '' }));
    el.querySelector('.row-l')?.appendChild(h('span', { class: c.verification === 'non vérifié' ? 'ctry-c unv' : 'ctry-c', text: `${c.code}${c.verification === 'non vérifié' ? t(' · à vérifier') : c.verification === 'officiel' ? t(' · officiel') : t(' · recoupé')}` }));
    return el;
  });
  // Alerte visible tant qu'un pays coché n'a pas de liste vérifiée sur un texte officiel.
  const unverified = h('div', { class: 'note warn' });
  R.add(() => {
    const names = COUNTRIES.filter((c) => c.verification === 'non vérifié' && cfg.display.holidays && cfg.holidays.countries.includes(c.code)).map((c) => t(c.name));
    unverified.textContent = names.length ? t('⚠ Jours fériés non vérifiés officiellement : {0}. Contrôlez ces dates avant impression.', { 0: names.join(', ') }) : '';
    unverified.style.display = names.length ? '' : 'none';
  });
  const list = h('div');
  const drawList = (): void => {
    while (list.firstChild) list.removeChild(list.firstChild);
    if (!cfg.holidays.custom.length) list.appendChild(h('div', { class: 'empty', text: t('Aucune date personnalisée.') }));
    cfg.holidays.custom.forEach((ev, i) => {
      list.appendChild(h('div', { class: 'ev' },
        h('span', { class: 'ev-d', text: ev.date }),
        h('span', { class: 'ev-n', text: ev.name }),
        h('span', { class: 'ev-k', text: ev.kind in KIND_LABEL ? t(KIND_LABEL[ev.kind]) : '' }),
        iconButton('trash', t('Supprimer'), () => {
          const next = cfg.holidays.custom.slice();
          next.splice(i, 1);
          change('holidays.custom', next);
        }, 'small'),
      ));
    });
  };
  R.add(drawList);
  const date = h('input', { type: 'text', class: 'txt mono', placeholder: t('AAAA-MM-JJ ou --MM-JJ'), title: t('AAAA-MM-JJ : une seule fois · --MM-JJ : chaque année') });
  date.style.maxWidth = '130px';
  const name = h('input', { type: 'text', class: 'txt', placeholder: t('Nom de l’événement') });
  const kinds: CalendarEvent['kind'][] = ['custom', 'birthday', 'company', 'religious', 'holiday'];
  const kindSel = h('select', { class: 'sel' });
  kinds.forEach((k) => kindSel.appendChild(h('option', { value: k, text: t(KIND_LABEL[k]) })));
  const add = (): void => {
    const r = parseEventsCsv(`${date.value.trim()};${name.value.trim()};${kinds[kindSel.selectedIndex] ?? 'custom'}`);
    if (!r.events.length) {
      status(t('Date invalide : utilisez AAAA-MM-JJ (ex. 2027-03-14) ou --MM-JJ pour une date annuelle, et un nom.'), 'warn');
      return;
    }
    change('holidays.custom', [...cfg.holidays.custom, ...r.events]);
    date.value = '';
    name.value = '';
    status(t('« {0} » ajouté.', { 0: r.events[0].name }), 'ok');
  };
  name.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter') add();
  });
  return [
    sectionTitle(t('Jours fériés')),
    toggleRow(R, t('Afficher les jours fériés'), P<boolean>('display.holidays')),
    ...countries,
    unverified,
    toggleRow(R, t('Fêtes à confirmer (calendrier lunaire)'), P<boolean>('holidays.includeUnconfirmed'), t('Fêtes musulmanes calculées (±1 à 2 jours) et dates récentes ; marquées * dans les noms')),
    toggleRow(R, t('Fêtes et journées non chômées'), P<boolean>('holidays.religiousObservances'), t('Pâques, Pentecôte, Rameaux, Cendres, et journées commémoratives non chômées (ex. 28 novembre au Congo, Genocost en RDC)')),
    toggleRow(R, t('Noms dans les cases'), P<boolean>('display.eventNames'), t('Écrit le nom des fêtes et événements sous la date')),
    h('div', { class: 'note warn', text: t('Données v{0}. RDC : comparée au texte officiel. Congo-Brazzaville : référence légale confirmée, liste recoupée. Autres pays : à vérifier. Les jours chômés ajoutés par arrêté ponctuel ne sont pas inclus. Survolez un pays pour voir la source.', { 0: HOLIDAY_DATA_VERSION }) }),
    sectionTitle(t('Lune')),
    toggleRow(R, t('Phases de la Lune'), P<boolean>('display.moonPhases'), t('Méthode de J. Meeus (Astronomical Algorithms, chap. 49)')),
    row(t('Fuseau horaire'), num(R, P<number>('holidays.moonUtcOffset'), { min: -12, max: 14, step: 0.5, unit: t('h UTC'), width: 92 }), t('Brazzaville, Kinshasa, Libreville, Douala : +1 · Abidjan, Dakar : 0')),
    sectionTitle(t('Dates personnalisées')),
    list,
    h('div', { class: 'evadd' }, date, name, kindSel, button(t('Ajouter'), add, { small: true, iconName: 'plus' })),
    h('div', { class: 'btns' },
      button(t('Importer CSV / JSON'), async () => {
        try {
          const txt = await openTextFile(['csv', 'json', 'txt']);
          if (!txt) return;
          const r = /^\s*[[{]/.test(txt) ? parseEventsJson(txt) : parseEventsCsv(txt);
          change('holidays.custom', [...cfg.holidays.custom, ...r.events]);
          status(t('{0} événement(s) importé(s){1}', { 0: r.events.length, 1: r.errors.length ? t(' · {0} ligne(s) ignorée(s) : {1}', { 0: r.errors.length, 1: r.errors.slice(0, 2).join(' ') }) : '.' }), r.errors.length ? 'warn' : 'ok');
        } catch (e) {
          status(t('Import impossible : {0}', { 0: humanError(e) }), 'error');
        }
      }, { small: true, iconName: 'upload' }),
      button(t('Exporter CSV'), async () => {
        try {
          const n = await saveTextFile('evenements.csv', eventsToCsv(cfg.holidays.custom));
          if (n) status(t('Exporté : {0}', { 0: n }), 'ok');
        } catch (e) {
          status(t('Export impossible : {0}', { 0: humanError(e) }), 'error');
        }
      }, { small: true, iconName: 'export' }),
    ),
    h('div', { class: 'note', text: t('CSV : une ligne par date, « date;nom;type;couleur » (type et couleur facultatifs).') }),
  ];
}

/* ================================================================== */
/* Onglet Exportation                                                  */
/* ================================================================== */

function paneExport(): HTMLElement[] {
  const fmtChips = chips(R, P<string>('page.format'), ['A6', 'A5', 'A4', 'A3', 'A2', 'A1', 'A0'].map((f) => ({ value: f, label: f })).concat([{ value: 'custom', label: t('Perso') }]));
  const fmtOpt = (f: SaveFormat, label: string): Bind<boolean> => ({
    get: () => ui.exportFormats.includes(f),
    set: (v) => {
      const s = new Set(ui.exportFormats);
      if (v) s.add(f);
      else s.delete(f);
      ui.exportFormats = (['psd', 'png', 'jpg', 'pdf'] as string[]).filter((x) => s.has(x));
      persistUi();
      R.run();
      void label;
    },
  });
  const folderLabel = h('span', { class: 'row-l', text: t('Aucun dossier choisi') });
  const exportBox = h('div', {},
    h('div', { class: 'pair' },
      toggleRow(R, 'PSD', fmtOpt('psd', 'PSD')), toggleRow(R, 'PNG', fmtOpt('png', 'PNG')),
      toggleRow(R, 'JPEG', fmtOpt('jpg', 'JPEG')), toggleRow(R, 'PDF', fmtOpt('pdf', 'PDF')),
    ),
    h('div', { class: 'row' }, folderLabel, button(t('Dossier…'), async () => {
      try {
        const f = await pickFolder();
        if (f) {
          exportFolder = f;
          folderLabel.textContent = f.nativePath ?? f.name;
          folderLabel.setAttribute('title', f.nativePath ?? f.name);
          R.run();
        }
      } catch (e) {
        status(humanError(e), 'error');
      }
    }, { small: true, iconName: 'folder' })),
    h('div', { class: 'pair' },
      row(t('Qualité JPEG'), num(R, UI('jpegQuality'), { min: 1, max: 12, width: 64 })),
      row(t('Préréglage PDF'), textInput(R, UI('pdfPreset'), t('Réglages par défaut'), t('Nom exact d’un préréglage Adobe PDF de Photoshop. Vide = réglages par défaut de Photoshop. Un nom inconnu arrête l’export avec un message (aucun repli silencieux).')), t('Préréglage Adobe PDF')),
    ),
    toggleRow(R, t('Fermer les documents après export'), UI('closeAfterExport')),
    h('div', { class: 'note', text: t('Les fichiers existants ne sont jamais écrasés : un suffixe (2), (3)… est ajouté. Nom automatique : GIR_Calendrier_ANNÉE_MM_Mois.') }),
  );
  R.add(() => {
    const on = cfg.generation.target === 'newDocument';
    exportBox.style.opacity = on ? '1' : '0.45';
  });
  return [
    sectionTitle(t('Destination')),
    seg(R, P<string>('generation.target'), [
      { value: 'newDocument', label: t('Nouveau'), iconName: 'doc', hint: t('Créer un ou plusieurs nouveaux documents') },
      { value: 'activeDocument', label: t('Document'), iconName: 'layers', hint: t('Insérer dans le document actif, centré et à l’échelle') },
      { value: 'selection', label: t('Sélection'), iconName: 'selection', hint: t('Insérer dans la sélection rectangulaire active') },
    ], { fill: true }),
    toggleRow(R, t('Conserver les proportions'), P<boolean>('generation.keepAspect'), t('Désactivé : la mise en page est recalculée pour remplir exactement la zone')),
    row(t('Calques'), seg(R, P<string>('generation.mode'), [
      { value: 'fast', label: t('Rapide'), hint: t('Une colonne de texte par jour de la semaine : très peu de calques') },
      { value: 'standard', label: t('Standard'), hint: t('Groupes ordinaires / samedis / dimanches / fériés') },
      { value: 'detailed', label: t('Détaillé'), hint: t('Un calque par date') },
    ], { compact: true })),
    sectionTitle(t('Format')),
    fmtChips,
    h('div', { class: 'pair' },
      row(t('Largeur'), num(R, L('page.width'), { min: 1, step: unitStep, unit: unitLabel, width: 92 })),
      row(t('Hauteur'), num(R, L('page.height'), { min: 1, step: unitStep, unit: unitLabel, width: 92 })),
    ),
    row(t('Unité'), seg(R, P<string>('page.unit'), [{ value: 'mm', label: 'mm' }, { value: 'cm', label: 'cm' }, { value: 'px', label: 'px' }, { value: 'in', label: t('po') }], { compact: true })),
    h('div', { class: 'pair' },
      row(t('Résolution'), num(R, P<number>('page.dpi'), { min: 36, max: 2400, unit: t('ppp'), width: 80 })),
      row(t('Couleurs'), seg(R, P<string>('page.colorMode'), [{ value: 'rgb', label: t('RVB') }, { value: 'cmyk', label: t('CMJN') }], { compact: true })),
    ),
    sectionTitle(t('Imprimerie')),
    h('div', { class: 'pair' },
      row(t('Fond perdu'), num(R, L('page.bleed'), { min: 0, step: unitStep, unit: unitLabel, width: 80 })),
      row(t('Sécurité'), num(R, L('page.safeMargin'), { min: 0, step: unitStep, unit: unitLabel, width: 80 }), t('Zone de sécurité (repère)')),
    ),
    toggleRow(R, t('Traits de coupe'), P<boolean>('page.cropMarks')),
    toggleRow(R, t('Repères (coupe, fond perdu, sécurité)'), P<boolean>('generation.guides')),
    disc('export-margins', t('Marges de la page'), () => [
      h('div', { class: 'pair' },
        row(t('Haut'), num(R, L('page.marginTop'), { min: 0, step: unitStep, unit: unitLabel, width: 80 })),
        row(t('Bas'), num(R, L('page.marginBottom'), { min: 0, step: unitStep, unit: unitLabel, width: 80 })),
        row(t('Gauche'), num(R, L('page.marginLeft'), { min: 0, step: unitStep, unit: unitLabel, width: 80 })),
        row(t('Droite'), num(R, L('page.marginRight'), { min: 0, step: unitStep, unit: unitLabel, width: 80 })),
      ),
    ]),
    sectionTitle(t('Organisation')),
    row(t('Mois par document'), seg(R, P<number>('page.monthsPerPage'), [
      { value: 0, label: t('Tous') }, { value: 1, label: '1' }, { value: 2, label: '2' }, { value: 3, label: '3' }, { value: 4, label: '4' }, { value: 6, label: '6' },
    ], { compact: true }), t('1 = un fichier par mois (calendrier mural, chevalet…)')),
    toggleRow(R, t('Chevalet recto-verso'), P<boolean>('generation.duplex'), t('Chaque mois est produit deux fois : recto et verso identiques')),
    toggleRow(R, t('Verso tête-bêche (180°)'), P<boolean>('generation.versoRotate')),
    sectionTitle(t('Exportation en série')),
    exportBox,
    disc('export-existing', t('Calendriers du document actif'), () => [existingCalendars()]),
  ];
}

function existingCalendars(): HTMLElement {
  const list = h('div');
  let cals: StoredCalendar[] = [];
  let selected: number | null = null;
  let yearVal = cfg.period.startYear + 1;
  const yearB: Bind<number> = {
    get: () => yearVal,
    set: (v) => {
      yearVal = Math.round(v);
      R.run();
    },
  };
  const draw = (): void => {
    while (list.firstChild) list.removeChild(list.firstChild);
    if (!cals.length) list.appendChild(h('div', { class: 'empty', text: t('Aucun calendrier GIR dans le document actif (cliquez sur Actualiser).') }));
    for (const c of cals) {
      const it = h('div', { class: `cal-i${c.rootId === selected ? ' on' : ''}`, tabindex: 0 }, icon('cal', 'm', 13), h('span', { text: ` ${c.name}` }));
      it.addEventListener('click', () => {
        selected = c.rootId;
        draw();
      });
      list.appendChild(it);
    }
  };
  const refresh = async (): Promise<void> => {
    try {
      cals = await listCalendars();
      selected = cals[0]?.rootId ?? null;
      draw();
    } catch (e) {
      status(t('Lecture impossible : {0}', { 0: humanError(e) }), 'error');
    }
  };
  const run = async (label: string, mutate: (c: CalendarConfig) => CalendarConfig): Promise<void> => {
    if (selected === null) {
      status(t('Sélectionnez d’abord un calendrier (Actualiser).'), 'warn');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const r = await updateCalendar(selected, mutate, (v, l) => setProgress(v, l));
      status(t('{0} terminé en {1} s.{2}', { 0: label, 1: (r.ms / 1000).toFixed(1), 2: r.warnings.length ? ` ${r.warnings.join(' ')}` : '' }), r.warnings.length ? 'warn' : 'ok');
      await refresh();
    } catch (e) {
      status(humanError(e), e instanceof CancelledError ? 'warn' : 'error', true);
    } finally {
      setBusy(false);
    }
  };
  draw();
  return h('div', {},
    h('div', { class: 'btns' }, button(t('Actualiser'), () => void refresh(), { small: true, iconName: 'refresh' })),
    list,
    row(t('Nouvelle année'), num(R, yearB, { min: 1583, max: 9999, width: 72 })),
    h('div', { class: 'btns' },
      button(t('Remplacer l’année'), () => void run(t('Changement d’année'), (c) => {
        c.period.startYear = yearVal;
        return c;
      }), { small: true }),
      button(t('Appliquer les styles actuels'), () => void run(t('Mise à jour des styles'), (c) => {
        c.styles = cloneConfig(cfg).styles;
        c.graphics = cloneConfig(cfg).graphics;
        c.locale.dayNameFormat = cfg.locale.dayNameFormat;
        return c;
      }), { small: true, hint: t('Couleurs, typographie et graphisme du panneau') }),
    ),
    h('div', { class: 'note', text: t('Seul le groupe du calendrier est reconstruit, au même endroit. Les retouches faites à la main dans ce groupe sont remplacées ; les autres calques ne sont jamais modifiés.') }),
  );
}

/* ================================================================== */
/* Préférences                                                         */
/* ================================================================== */

function panePrefs(): HTMLElement[] {
  const diag = h('div', { class: 'diag', text: t('Vérifie dans un document temporaire la création de textes, de formes, de groupes, l’historique et les métadonnées.') });
  return [
    h('div', { class: 'prefs-h' }, iconButton('left', t('Retour'), () => showPrefs(false)), h('span', { text: t('Préférences') })),
    sectionTitle(t('Apparence')),
    row(t('Langue de l’interface'), select(R, UI('uiLang', () => {
      applyLanguage();
      rebuild();
    }), [['auto', t('Automatique (langue du système)')] as [string, string], ...LANGUAGES.map((l) => [l.code, l.label] as [string, string])]), t('Langue des menus et des messages. Les noms des mois et des jours du calendrier se règlent dans Disposition › Calendrier.')),
    row(t('Thème'), seg<UiPrefs['theme']>(R, UI('theme', applyTheme), [{ value: 'auto', label: 'Photoshop' }, { value: 'dark', label: t('Sombre') }, { value: 'light', label: t('Clair') }], { compact: true })),
    row(t('Taille du texte'), seg<UiPrefs['textSize']>(R, UI('textSize', applyTextSize), [{ value: 'm', label: t('Normale') }, { value: 'l', label: t('Grande') }, { value: 'xl', label: t('Très grande') }], { compact: true })),
    sectionTitle(t('Réglages')),
    h('div', { class: 'btns' },
      button(t('Exporter les réglages…'), () => void exportSettings(), { small: true, iconName: 'export' }),
      button(t('Restaurer…'), () => void restoreSettings(), { small: true, iconName: 'upload' }),
      button(t('Réinitialiser'), () => {
        resetAll();
        ui = loadUi();
        applyTheme();
        setConfig(defaultConfig(), t('Réinitialisation'));
        status(t('Réglages réinitialisés. Annulable avec Ctrl/Cmd + Z.'), 'ok');
      }, { small: true, kind: 'danger', iconName: 'undo' }),
    ),
    sectionTitle(t('Diagnostic')),
    button(t('Lancer l’autodiagnostic'), async () => {
      if (busy) return;
      setBusy(true);
      diag.textContent = t('Diagnostic en cours…');
      try {
        diag.textContent = (await selfTest()).join('\n');
      } catch (e) {
        diag.textContent = `✖ ${humanError(e)}`;
      } finally {
        setBusy(false);
      }
    }, { small: true, iconName: 'check' }),
    diag,
    sectionTitle(t('Banc d’essai complet')),
    h('div', { class: 'note', text: t('Exécute dans Photoshop les scénarios de validation : 1, 3, 6 et 12 mois, modes rapide et détaillé, CMJN, recto-verso, exports PSD/JPEG/PNG/PDF, annulation, mise à jour, insertion. Compare l’aperçu au résultat et mesure les temps. Utilise uniquement des documents temporaires (vos documents ne sont pas touchés). Durée : 1 à 5 minutes.') }),
    benchBlock(),
    sectionTitle(t('Raccourcis')),
    h('div', { class: 'note', text: t('Ctrl/Cmd + Z : annuler un réglage · Ctrl/Cmd + Maj + Z : rétablir · Ctrl/Cmd + Entrée : générer · ↑/↓ dans un champ : ±1 pas (Maj : ±10) · glisser sur l’icône ou l’unité d’un champ : modifier la valeur · Échap : fermer une fenêtre.') }),
    h('div', { class: 'note', text: t('GIR Calendar Pro {0} — GIR COMMUNICATION. Fonctionne entièrement hors ligne.', { 0: VERSION }) }),
  ];
}

function benchBlock(): HTMLElement {
  const out = h('div', { class: 'diag', text: t('Aucun banc d’essai lancé.') });
  let report = '';
  const saveBtn2 = button(t('Enregistrer le rapport…'), async () => {
    try {
      const n = await saveTextFile(`GIR_Calendar_banc_essai_${new Date().toISOString().slice(0, 10)}.txt`, report);
      if (n) status(t('Rapport enregistré : {0}', { 0: n }), 'ok');
    } catch (e) {
      status(humanError(e), 'error');
    }
  }, { small: true, iconName: 'export' });
  saveBtn2.style.display = 'none';
  let armed = 0;
  const run = button(t('Lancer le banc d’essai'), async () => {
    if (busy) return;
    if (Date.now() > armed) {
      armed = Date.now() + 6000;
      status(t('Le banc d’essai crée puis ferme des documents temporaires pendant 1 à 5 minutes. Cliquez de nouveau pour lancer.'), 'warn', true);
      return;
    }
    armed = 0;
    setBusy(true);
    report = t('GIR Calendar Pro {0} — banc d’essai du {1}\n', { 0: VERSION, 1: new Date().toLocaleString(locale()) });
    out.textContent = report;
    try {
      const r = await runBench((l) => {
        const line = `${l.ok === null ? '·' : l.ok ? '✔' : '✖'} ${l.text}`;
        report += `${line}
`;
        out.textContent = report;
        stText.textContent = l.text.slice(0, 80);
      });
      status(t('Banc d’essai : {0} réussi(s), {1} échec(s).', { 0: r.passed, 1: r.failed }), r.failed ? 'warn' : 'ok', true);
    } catch (e) {
      report += t('✖ Interrompu : {0}\n', { 0: humanError(e) });
      out.textContent = report;
      status(humanError(e), 'error', true);
    } finally {
      setBusy(false);
      saveBtn2.style.display = '';
    }
  }, { small: true, iconName: 'check' });
  return h('div', {}, h('div', { class: 'btns' }, run, saveBtn2), out);
}

async function exportSettings(): Promise<void> {
  try {
    const n = await saveTextFile('GIR_Calendar_reglages.json', JSON.stringify({ format: 'gir-calendar-pro/settings', version: 2, config: cfg, ui, userTemplates }, null, 2));
    if (n) status(t('Réglages exportés : {0}', { 0: n }), 'ok');
  } catch (e) {
    status(humanError(e), 'error');
  }
}

async function restoreSettings(): Promise<void> {
  try {
    const txt = await openTextFile(['json']);
    if (!txt) return;
    const d = JSON.parse(txt) as { config?: unknown; ui?: Partial<UiPrefs>; userTemplates?: Template[] };
    if (!d.config) throw new Error(t('Ce fichier ne contient pas de réglages GIR Calendar Pro.'));
    if (d.ui && typeof d.ui === 'object' && !Array.isArray(d.ui)) ui = { ...ui, ...d.ui };
    if (Array.isArray(d.userTemplates)) {
      userTemplates = sanitizeUserTemplates(d.userTemplates);
      saveUserTemplates(userTemplates);
    }
    persistUi();
    applyTheme();
    setConfig(normalizeConfig(d.config), t('Restauration des réglages'));
    redrawGallery();
    status(t('Réglages restaurés.'), 'ok');
  } catch (e) {
    status(t('Restauration impossible : {0}', { 0: humanError(e) }), 'error');
  }
}

/* ================================================================== */
/* Génération                                                          */
/* ================================================================== */

let genBtn: HTMLElement;
let cancelBtn: HTMLElement;
let progEl: HTMLElement;
let progFill: HTMLElement;

function setBusy(v: boolean): void {
  busy = v;
  setDisabled(genBtn, v);
  cancelBtn.classList.toggle('on', v);
  progEl.classList.toggle('on', v);
  if (!v) {
    progFill.style.width = '0';
  }
}

function setProgress(v: number, label: string): void {
  progFill.style.width = `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`;
  if (label) {
    stEl.className = 'st busy';
    stText.textContent = label;
    stRight.textContent = `${Math.round(v * 100)} %`;
  }
}

let lastUndo: GenerationUndo | null = null;
let undoGenBtn: HTMLElement;
let undoGenWrap: HTMLElement;
let undoConfirmTimer: ReturnType<typeof setTimeout> | null = null;

function setLastUndo(u: GenerationUndo | null): void {
  lastUndo = u && (u.docIds.length || u.inserted?.rootIds.length) ? u : null;
  undoGenWrap.classList.toggle('on', Boolean(lastUndo));
  resetUndoConfirm();
}

function resetUndoConfirm(): void {
  if (undoConfirmTimer) clearTimeout(undoConfirmTimer);
  undoConfirmTimer = null;
  undoGenBtn.classList.remove('danger');
  const lab = undoGenBtn.querySelector('span');
  if (lab) lab.textContent = t('Annuler la génération');
}

async function onUndoGeneration(): Promise<void> {
  if (!lastUndo || busy) return;
  const u = lastUndo;
  if (!undoConfirmTimer) {
    // Second clic de confirmation : fermer des documents sans enregistrer est irréversible.
    const what = [u.docIds.length ? t('fermer {0} document(s) créé(s) (sauf ceux modifiés depuis)', { 0: u.docIds.length }) : '', u.inserted?.rootIds.length ? t('retirer {0} calendrier(s) inséré(s)', { 0: u.inserted.rootIds.length }) : ''].filter(Boolean).join(t(' et '));
    const lab = undoGenBtn.querySelector('span');
    if (lab) lab.textContent = t('Confirmer : {0}', { 0: what });
    undoGenBtn.classList.add('danger');
    undoConfirmTimer = setTimeout(resetUndoConfirm, 5000);
    return;
  }
  resetUndoConfirm();
  setBusy(true);
  try {
    const r = await undoGeneration(u);
    setLastUndo(null);
    const kept = r.keptModified.length
      ? t(' {0} document(s) modifié(s) depuis la génération laissé(s) ouvert(s) pour ne rien perdre : {1}.', { 0: r.keptModified.length, 1: r.keptModified.join(', ') })
      : '';
    status(t('Génération annulée : {0} document(s) fermé(s), {1} calendrier(s) retiré(s).{2}', { 0: r.closed, 1: r.removed, 2: kept }), kept ? 'warn' : 'ok', Boolean(kept));
  } catch (e) {
    status(humanError(e), 'error', true);
  } finally {
    setBusy(false);
  }
}

/* ---------------- Contrôle prépresse ---------------- */

let issues: PreflightIssue[] = [];
let pfBadge: HTMLElement;
let pfTimer: ReturnType<typeof setTimeout> | null = null;
let pfConfirmUntil = 0;

function schedulePreflight(): void {
  if (pfTimer) clearTimeout(pfTimer);
  pfTimer = setTimeout(runPreflight, 250);
}

function runPreflight(): PreflightIssue[] {
  try {
    issues = preflight(cfg);
  } catch (e) {
    issues = [{ level: 'error', code: 'internal', message: t('Contrôle impossible : {0}', { 0: humanError(e) }) }];
  }
  const err = issues.filter((i) => i.level === 'error').length;
  const warn = issues.length - err;
  pfBadge.className = `pf ${err ? 'err' : warn ? 'warn' : 'ok'}`;
  while (pfBadge.firstChild) pfBadge.removeChild(pfBadge.firstChild);
  pfBadge.appendChild(icon(err || warn ? 'warn' : 'check', err || warn ? 'm' : 'a', 12));
  pfBadge.appendChild(h('span', { text: err ? t('{0} erreur(s)', { 0: err }) : warn ? t('{0} alerte(s)', { 0: warn }) : t('Prépresse OK') }));
  pfBadge.setAttribute('title', t('Contrôle prépresse — cliquer pour le détail'));
  return issues;
}

function openPreflight(anchor: HTMLElement = pfBadge): void {
  const list = h('div', { class: 'pf-l' });
  if (!issues.length) list.appendChild(h('div', { class: 'empty', text: t('Aucun problème détecté : dimensions, marges, espacements, cases, débordements et lisibilité sont conformes.') }));
  for (const i of issues) list.appendChild(h('div', { class: `pf-i ${i.level}` }, icon(i.level === 'error' ? 'close' : 'warn', 'm', 12), h('span', { text: i.message })));
  popover(anchor, h('div', {}, h('div', { class: 'cap', text: t('Contrôle prépresse') }), list), { width: 300, above: true });
}

async function onGenerate(): Promise<void> {
  if (busy) return;
  closePopover();
  // Contrôle prépresse : les erreurs bloquent, les alertes demandent confirmation.
  runPreflight();
  const errors = issues.filter((i) => i.level === 'error');
  if (errors.length) {
    status(t('Génération impossible : {0}', { 0: errors[0].message }), 'error', true);
    openPreflight();
    return;
  }
  if (issues.length && Date.now() > pfConfirmUntil) {
    pfConfirmUntil = Date.now() + 10000;
    status(t('{0} alerte(s) prépresse. Cliquez de nouveau sur « Générer » pour continuer quand même.', { 0: issues.length }), 'warn', true);
    openPreflight();
    return;
  }
  pfConfirmUntil = 0;
  const wantsExport = cfg.generation.target === 'newDocument' && ui.exportFormats.length > 0 && exportFolder;
  setBusy(true);
  status(t('Préparation…'), 'busy', true);
  try {
    const r = await generate(cfg, setProgress, wantsExport
      ? { folder: exportFolder, formats: ui.exportFormats as SaveFormat[], closeAfterExport: ui.closeAfterExport, jpegQuality: ui.jpegQuality, pdfPreset: ui.pdfPreset }
      : undefined);
    const sec = Math.max(0.001, r.ms / 1000);
    const parts = [t('{0} calendrier(s) · {1} calques en {2} s ({3} calques/s)', { 0: r.calendars, 1: r.layers, 2: decimal(sec.toFixed(1)), 3: Math.round(r.layers / sec) })];
    if (r.files.length) parts.push(t('{0} fichier(s) exporté(s)', { 0: r.files.length }));
    status(t('Terminé : {0}.{1}', { 0: parts.join(' · '), 1: r.warnings.length ? ` ${r.warnings.join(' ')}` : '' }), r.warnings.length ? 'warn' : 'ok', true);
    setLastUndo(r.undo);
  } catch (e) {
    status(humanError(e), e instanceof CancelledError ? 'warn' : 'error', true);
  } finally {
    setBusy(false);
    renderPreview();
  }
}

/* ================================================================== */
/* Fenêtres : enregistrement, période                                  */
/* ================================================================== */

let saveBtn: HTMLElement;

function openSavePopover(anchor: HTMLElement = saveBtn): void {
  const nameIn = h('input', { type: 'text', class: 'txt', placeholder: t('Nom du modèle') });
  const doSave = (): void => {
    const n = nameIn.value.trim();
    if (!n) {
      nameIn.focus();
      return;
    }
    saveUserTemplate(n);
    closePopover();
  };
  nameIn.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter') doSave();
  });
  const item = (ic: string, label: string, fn: () => void): HTMLElement => {
    const it = h('div', { class: 'menu-i', tabindex: 0 }, icon(ic, 'm', 13), h('span', { text: label }));
    it.addEventListener('click', () => {
      closePopover();
      fn();
    });
    return it;
  };
  popover(anchor, h('div', {},
    h('div', { class: 'cap', text: t('Enregistrer le réglage actuel comme modèle') }),
    nameIn,
    h('div', { class: 'btns' }, button(t('Enregistrer'), doSave, { kind: 'primary', small: true })),
    h('div', { class: 'sep' }),
    item('export', t('Exporter tous les réglages…'), () => void exportSettings()),
    item('upload', t('Restaurer des réglages…'), () => void restoreSettings()),
  ), { width: 250, above: true });
  nameIn.focus();
}

function openPeriodPopover(anchor: HTMLElement): void {
  const months = uiMonths().map((m, i) => [i, m] as [number, string]);
  popover(anchor, h('div', {},
    h('div', { class: 'cap', text: t('Période personnalisée') }),
    row(t('Début'), select(R, P<number>('period.startMonth'), months)),
    row(t('Nombre de mois'), num(R, P<number>('period.monthCount'), { min: 1, max: 120, width: 64 }), t('1 à 120 mois, sur plusieurs années')),
    h('div', { class: 'note', text: t('Exemples : année scolaire = septembre, 12 mois · 18 mois = juillet à décembre de l’année suivante.') }),
  ), { width: 240 });
}

/* ================================================================== */
/* Thème, onglets, montage                                             */
/* ================================================================== */

function applyTextSize(): void {
  document.body.classList.remove('ts-m', 'ts-l', 'ts-xl');
  document.body.classList.add(`ts-${ui.textSize ?? 'm'}`);
  if (preview) setTimeout(() => preview.redraw(), 0);
}

function applyTheme(): void {
  applyThemeMode(ui.theme === 'auto' ? hostThemeIsDark() : ui.theme === 'dark');
}

let appEl: HTMLElement;
function showPrefs(v: boolean): void {
  appEl.classList.toggle('show-prefs', v);
}

const TABS: { id: string; label: string; iconName: string; build: () => HTMLElement[] }[] = [
  { id: 'layout', label: N_('Disposition'), iconName: 'layout', build: paneLayout },
  { id: 'typo', label: N_('Typo'), iconName: 'type', build: paneTypo },
  { id: 'colors', label: N_('Couleurs'), iconName: 'color', build: paneColors },
  { id: 'templates', label: N_('Modèles'), iconName: 'templates', build: paneTemplates },
  { id: 'events', label: N_('Événements'), iconName: 'events', build: paneEvents },
  { id: 'export', label: N_('Export'), iconName: 'export', build: paneExport },
];

let layoutFn: () => void = () => undefined;
let mounted = false;

/** Langues préférées du système : UXP (`host.uiLocale`, langue de Photoshop), puis navigateur. */
function systemLocales(): string[] {
  const out: string[] = [];
  try {
    const loc = require('uxp')?.host?.uiLocale;
    if (loc) out.push(String(loc));
  } catch {
    /* hors UXP */
  }
  const nav = (globalThis as { navigator?: { languages?: readonly string[]; language?: string } }).navigator;
  if (nav?.languages) out.push(...nav.languages);
  if (nav?.language) out.push(nav.language);
  return out;
}

/** Applique la langue choisie (Préférences) ou détectée. */
function applyLanguage(): void {
  setLanguage(ui.uiLang && ui.uiLang !== 'auto' ? ui.uiLang : detectLanguage(systemLocales()));
  document.documentElement?.setAttribute('lang', getLanguage());
}

/** Reconstruit le panneau dans la langue active. Réglages, historique et modèles sont conservés. */
function rebuild(): void {
  if (busy) {
    status(t('Changement de langue possible après la génération en cours.'), 'warn');
    return;
  }
  const prefsOpen = appEl.classList.contains('show-prefs');
  closePopover();
  R.clear();
  while (appEl.firstChild) appEl.removeChild(appEl.firstChild);
  appEl.classList.remove('expanded');
  build(appEl);
  showPrefs(prefsOpen);
}

export function mount(root: HTMLElement): void {
  appEl = root;
  // Aperçu hors Photoshop (navigateur) : ?tab=…&theme=dark|light&lang=fr|en. Sans effet dans UXP.
  try {
    const q = new URLSearchParams(String((globalThis as { location?: { search?: string } }).location?.search ?? ''));
    const tab = q.get('tab');
    const th = q.get('theme');
    const lang = q.get('lang');
    if (tab) ui.activeTab = tab;
    if (th === 'dark' || th === 'light') ui.theme = th;
    if (lang) ui.uiLang = lang;
  } catch {
    /* pas d'URL dans UXP */
  }
  applyLanguage();
  applyTheme();
  applyTextSize();
  if (!mounted) {
    mounted = true;
    onHostThemeChange(() => {
      if (ui.theme === 'auto') applyTheme();
    });
    document.addEventListener('keydown', onShortcut);
    setInterval(() => layoutFn(), 300);
    window.addEventListener('resize', () => layoutFn());
  }
  build(root);
}

function onShortcut(e: KeyboardEvent): void {
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key === 'Enter') {
    e.preventDefault();
    void onGenerate();
    return;
  }
  // Annuler / rétablir les réglages (pas pendant une saisie dans un champ texte).
  const tag = (document.activeElement?.tagName ?? '').toLowerCase();
  if (!mod || tag === 'input' || tag === 'textarea') return;
  const k = e.key.toLowerCase();
  if (k === 'z' && !e.shiftKey) {
    e.preventDefault();
    undo();
  } else if ((k === 'z' && e.shiftKey) || k === 'y') {
    e.preventDefault();
    redo();
  }
}

function build(root: HTMLElement): void {
  setPopoverHost(root);
  if (!TABS.some((tpl) => tpl.id === ui.activeTab)) ui.activeTab = 'layout';

  /* En-tête */
  const mark = h('div', { class: 'hdr-mark' }, icon('mark', 'w', 12));
  saveBtn = iconButton('save', t('Enregistrer les réglages (modèle, export)'), () => openSavePopover(saveBtn));
  const gearBtn = iconButton('gear', t('Préférences'), () => showPrefs(!root.classList.contains('show-prefs')));
  undoBtn = iconButton('undo', t('Annuler (Ctrl/Cmd + Z)'), undo);
  redoBtn = iconButton('redo', t('Rétablir (Ctrl/Cmd + Maj + Z)'), redo);
  const histBtn = iconButton('history', t('Historique des réglages'), () => openHistory(histBtn));
  const tsBtn = iconButton('textSize', t('Taille du texte du panneau (Normale / Grande / Très grande)'), () => {
    const order: UiPrefs['textSize'][] = ['m', 'l', 'xl'];
    ui.textSize = order[(order.indexOf(ui.textSize ?? 'm') + 1) % order.length];
    persistUi();
    applyTextSize();
    R.run();
    status(t('Taille du texte : {0}.', { 0: { m: t('normale'), l: t('grande'), xl: t('très grande') }[ui.textSize] }), 'ok');
  });
  const hdr = h('div', { class: 'hdr' }, mark, h('div', { class: 'hdr-t', text: 'GIR Calendar Pro' }), undoBtn, redoBtn, histBtn, tsBtn, saveBtn, gearBtn);
  refreshHistoryButtons();

  /* Essentiels */
  const yearB = P<number>('period.startYear');
  const stepper = h('div', { class: 'stepper' },
    iconButton('left', t('Année précédente'), () => yearB.set(yearB.get() - 1)),
    num(R, yearB, { min: 1583, max: 9999 }),
    iconButton('right', t('Année suivante'), () => yearB.set(yearB.get() + 1)),
  );
  const monthCountB = P<number>('period.monthCount');
  const monthOpts = [1, 3, 6, 12, 24];
  const monthSeg = seg(R, {
    get: () => (monthOpts.includes(monthCountB.get()) && cfg.period.startMonth === 0 ? monthCountB.get() : -1),
    set: (v: number) => {
      if (v === -1) return;
      batch(t('{0} mois', { 0: v }), () => {
        change('period.startMonth', 0);
        monthCountB.set(v);
      });
    },
  }, [...monthOpts.map((v) => ({ value: v, label: String(v), hint: t('{0} mois à partir de janvier', { 0: v }) })), { value: -1, iconName: 'plus', hint: t('Période personnalisée : mois de départ et nombre de mois') }], { compact: true });
  const customSeg = monthSeg.lastElementChild as HTMLElement;
  customSeg.addEventListener('click', () => openPeriodPopover(customSeg));
  R.add(() => {
    const custom = !(monthOpts.includes(cfg.period.monthCount) && cfg.period.startMonth === 0);
    customSeg.setAttribute('title', custom ? t('Période : {0}, {1} mois', { 0: uiMonths()[cfg.period.startMonth], 1: cfg.period.monthCount }) : t('Période personnalisée'));
  });
  const orientSeg = seg(R, P<string>('page.orientation'), [
    { value: 'portrait', iconName: 'portrait', hint: t('Portrait') },
    { value: 'landscape', iconName: 'landscape', hint: t('Paysage') },
    { value: 'square', iconName: 'square', hint: t('Carré') },
  ], { compact: true });
  const fYear = h('div', { class: 'ess-f' }, h('div', { class: 'cap', text: t('ANNÉE') }), stepper);
  const fMonths = h('div', { class: 'ess-f' }, h('div', { class: 'cap', text: t('MOIS') }), monthSeg);
  const fOrient = h('div', { class: 'ess-f' }, h('div', { class: 'cap', text: t('ORIENTATION') }), orientSeg);
  const ess = h('div', { class: 'ess' }, fYear, fMonths, fOrient);
  /** Panneau étroit : Année + Orientation sur la 1re ligne, Mois en dessous sur toute la largeur. */
  const arrangeEss = (narrow: boolean): void => {
    if (narrow && ess.lastElementChild !== fMonths) {
      ess.appendChild(fMonths);
      fMonths.classList.add('full');
      monthSeg.classList.add('fill');
    } else if (!narrow && ess.children[1] !== fMonths) {
      ess.insertBefore(fMonths, fOrient);
      fMonths.classList.remove('full');
      monthSeg.classList.remove('fill');
    }
  };

  /* Aperçu */
  pagerLabel = h('span');
  pagerEl = h('div', { class: 'pv-pager' },
    iconButton('left', t('Page précédente'), () => {
      previewPage = Math.max(0, previewPage - 1);
      renderPreview();
    }, 'small'),
    pagerLabel,
    iconButton('right', t('Page suivante'), () => {
      previewPage = Math.min(paginate(cfg).length - 1, previewPage + 1);
      renderPreview();
    }, 'small'),
  );
  zoomLabel = h('div', { class: 'pv-z', title: t('Cliquer pour ajuster à la zone') });
  const expandBtn = iconButton('expand', t('Aperçu agrandi'), () => {
    const on = !root.classList.contains('expanded');
    root.classList.toggle('expanded', on);
    setIcon(expandBtn.querySelector('img') as HTMLImageElement, on ? 'collapse' : 'expand');
    expandBtn.setAttribute('title', on ? t('Réduire l’aperçu') : t('Aperçu agrandi'));
    setTimeout(() => preview.redraw(), 0);
  });
  const tools = h('div', { class: 'pv-tools' },
    iconButton('minus', t('Zoom arrière'), () => preview.stepZoom(-1)),
    zoomLabel,
    iconButton('plus', t('Zoom avant'), () => preview.stepZoom(1)),
    iconButton('fit', t('Ajuster à la zone'), () => {
      ui.zoom = 0;
      persistUi();
      preview.setZoom(0);
    }),
    expandBtn,
  );
  zoomLabel.addEventListener('click', () => preview.setZoom(0));
  const pvHost = h('div', { class: 'pv-host' });
  metaEl = h('div', { class: 'pv-meta' });
  const pv = h('div', { class: 'pv' }, h('div', { class: 'pv-bar-top' }, pagerEl, h('div', { class: 'pv-sp' }), tools), pvHost, metaEl);

  /* Onglets */
  const tabsEl = h('div', { class: 'tabs', role: 'tablist' });
  const body = h('div', { class: 'body' });
  const panes = new Map<string, HTMLElement>();
  const tabIcons = new Map<string, HTMLImageElement>();
  const openTab = (id: string): void => {
    ui.activeTab = id;
    persistUi();
    showPrefs(false);
    if (!panes.has(id)) {
      const tpl = TABS.find((x) => x.id === id);
      if (!tpl) return;
      const pane = h('div', { class: 'pane' }, ...tpl.build());
      panes.set(id, pane);
      body.appendChild(pane);
    }
    panes.forEach((p, k) => p.classList.toggle('on', k === id));
    Array.from(tabsEl.children).forEach((c) => (c as HTMLElement).classList.toggle('on', (c as HTMLElement).dataset.id === id));
    tabIcons.forEach((img, k) => setTone(img, k === id ? 'a' : 'm'));
    body.scrollTop = 0;
  };
  for (const tpl of TABS) {
    const img = icon(tpl.iconName, 'm', 15);
    tabIcons.set(tpl.id, img);
    const tab = h('div', { class: 'tab', tabindex: 0, role: 'tab', title: t(tpl.label) }, img, h('span', { text: t(tpl.label) }));
    tab.dataset.id = tpl.id;
    tab.addEventListener('click', () => openTab(tpl.id));
    tab.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') openTab(tpl.id);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const i = TABS.findIndex((x) => x.id === ui.activeTab);
        const n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
        openTab(n.id);
        (tabsEl.children[TABS.indexOf(n)] as HTMLElement).focus();
      }
    });
    tabsEl.appendChild(tab);
  }
  const prefs = h('div', { class: 'prefs' }, ...panePrefs());
  body.appendChild(prefs);

  /* Pied */
  stText = h('span', { class: 'st-t' });
  stRight = h('span', { class: 'st-r' });
  pfBadge = h('div', { class: 'pf ok', tabindex: 0, role: 'button' });
  pfBadge.addEventListener('click', () => {
    runPreflight();
    openPreflight();
  });
  stEl = h('div', { class: 'st idle' }, h('span', { class: 'st-dot' }), stText, stRight);
  progFill = h('div', { class: 'prog-f' });
  progEl = h('div', { class: 'prog' }, progFill);
  genBtn = button(t('Générer le calendrier'), () => void onGenerate(), { kind: 'primary', iconName: 'cal', hint: t('Ctrl/Cmd + Entrée') });
  cancelBtn = button(t('Annuler'), () => {
    requestCancel();
    status(t('Annulation demandée…'), 'warn', true);
  }, { hint: t('Arrête la génération et retire tout ce qui a été créé') });
  cancelBtn.classList.add('cancel');
  const footSave = iconButton('save', t('Enregistrer les réglages'), () => openSavePopover(footSave), 'btn2');
  undoGenBtn = button(t('Annuler la génération'), () => void onUndoGeneration(), { kind: 'quiet', iconName: 'undo', small: true, hint: t('Retire ce que la dernière génération a créé : documents du plugin fermés sans enregistrer, calendriers insérés supprimés') });
  undoGenWrap = h('div', { class: 'undo-gen' }, undoGenBtn);
  const ft = h('div', { class: 'ft' }, h('div', { class: 'pf-row' }, pfBadge), stEl, progEl, h('div', { class: 'act' }, footSave, genBtn, cancelBtn), undoGenWrap);

  root.append(hdr, ess, pv, tabsEl, body, ft);
  preview = new Preview(pvHost, FONT_LOOKUP);
  preview.zoom = 0; // toujours « ajuster » à l'ouverture
  preview.onZoom = (pct, fit) => {
    zoomLabel.textContent = `${pct < 10 ? decimal(pct.toFixed(1)) : Math.round(pct)} %`;
    zoomLabel.setAttribute('title', fit ? t('Ajusté à la zone') : t('Cliquer pour ajuster à la zone'));
  };
  openTab(ui.activeTab);
  setBusy(false);

  /* Adaptation à la taille du panneau (UXP : pas de ResizeObserver fiable) */
  let lastW = 0;
  let lastH = 0;
  const layout = (): void => {
    const w = root.clientWidth;
    const hh = root.clientHeight;
    if (!w || (Math.abs(w - lastW) < 2 && Math.abs(hh - lastH) < 2)) return;
    lastW = w;
    lastH = hh;
    root.classList.toggle('narrow', w < 330);
    arrangeEss(w < 360);
    root.classList.toggle('wide', w >= 480);
    // Aperçu : environ un tiers de la hauteur, borné.
    const ph = Math.round(Math.max(150, Math.min(360, hh * 0.3)));
    pvHost.style.height = `${ph}px`;
    preview.redraw();
  };
  layoutFn = layout;
  layout();
  renderPreview();
  runPreflight();
  idleStatus();
}
