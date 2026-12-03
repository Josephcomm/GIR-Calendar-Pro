/** Préférences et modèles utilisateur (stockage local du plugin). */
import type { CalendarConfig } from '../model/types.ts';
import { normalizeConfig } from '../model/defaults.ts';
import { sanitizeUserTemplates, type Template } from '../model/templates.ts';

const KEY_CONFIG = 'gircal.config.v1';
const KEY_TEMPLATES = 'gircal.userTemplates.v1';
const KEY_UI = 'gircal.ui.v1';

export interface UiPrefs {
  openSections: string[];
  theme: 'auto' | 'light' | 'dark';
  zoom: number;
  exportFormats: string[];
  jpegQuality: number;
  pdfPreset: string;
  closeAfterExport: boolean;
  typoRole: string;
  activeTab: string;
  favorites: string[];
  recentColors: string[];
  keepPeriod: boolean;
  activeTemplate: string;
  templateCategory: string;
  openDisclosures: string[];
  textSize: 'm' | 'l' | 'xl';
  /** Langue de l'interface : 'auto' (langue du système) ou un code de `LANGUAGES`. */
  uiLang: string;
}

export const DEFAULT_UI: UiPrefs = {
  openSections: ['config'],
  theme: 'auto',
  zoom: 0,
  exportFormats: ['psd'],
  jpegQuality: 12,
  pdfPreset: '',
  closeAfterExport: false,
  typoRole: 'date',
  activeTab: 'layout',
  favorites: [],
  recentColors: [],
  keepPeriod: true,
  activeTemplate: '',
  templateCategory: 'Tous',
  openDisclosures: [],
  textSize: 'm',
  uiLang: 'auto',
};

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (e) {
    console.warn(`[GIR Calendar] Lecture de ${key} impossible`, e);
    return null;
  }
}

function write(key: string, v: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch (e) {
    console.warn(`[GIR Calendar] Écriture de ${key} impossible`, e);
  }
}

export function loadConfig(): CalendarConfig | null {
  const c = read<unknown>(KEY_CONFIG);
  return c ? normalizeConfig(c) : null;
}
export function saveConfig(c: CalendarConfig): void {
  write(KEY_CONFIG, c);
}
export function loadUserTemplates(): Template[] {
  return sanitizeUserTemplates(read<unknown>(KEY_TEMPLATES));
}
export function saveUserTemplates(t: Template[]): void {
  write(KEY_TEMPLATES, t);
}
export function loadUi(): UiPrefs {
  const u: UiPrefs = { ...DEFAULT_UI, ...(read<Partial<UiPrefs>>(KEY_UI) ?? {}) };
  // v1.4 : l'ancien préréglage PDF imposé par défaut est remplacé par « réglages par défaut de Photoshop ».
  if (u.pdfPreset === 'High Quality Print') u.pdfPreset = '';
  if (!['m', 'l', 'xl'].includes(u.textSize)) u.textSize = 'm';
  if (!['auto', 'light', 'dark'].includes(u.theme)) u.theme = 'auto';
  if (typeof u.uiLang !== 'string' || !u.uiLang) u.uiLang = 'auto';
  for (const k of ['favorites', 'recentColors', 'exportFormats', 'openDisclosures'] as const) if (!Array.isArray(u[k])) u[k] = [];
  return u;
}
export function saveUi(u: UiPrefs): void {
  write(KEY_UI, u);
}
export function resetAll(): void {
  for (const k of [KEY_CONFIG, KEY_UI]) localStorage.removeItem(k);
}

/* ---------------- Fichiers (sélecteurs système UXP) ---------------- */

const fsys = (): any => require('uxp').storage; // eslint-disable-line @typescript-eslint/no-explicit-any

export async function openTextFile(exts: string[]): Promise<string | null> {
  const st = fsys();
  const file = await st.localFileSystem.getFileForOpening({ types: exts });
  if (!file) return null;
  return file.read({ format: st.formats.utf8 });
}

export async function saveTextFile(suggested: string, content: string): Promise<string | null> {
  const st = fsys();
  const file = await st.localFileSystem.getFileForSaving(suggested);
  if (!file) return null;
  await file.write(content, { format: st.formats.utf8 });
  return file.name;
}
