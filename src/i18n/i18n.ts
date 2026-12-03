/**
 * Internationalisation du panneau — système de traduction extensible, sans dépendance.
 *
 * Principe (proche de gettext) : le texte source français sert de clé.
 *   t('Générer le calendrier')                       → « Generate calendar » en anglais
 *   t('{n} calque(s)', { n: 12 })                     → paramètres entre accolades
 *   N_('Disposition')                                 → marque un texte à traduire plus tard (constantes)
 *
 * Ajouter une langue : créer `src/i18n/<code>.ts` (copie de `en.ts`), traduire chaque valeur,
 * puis l'enregistrer dans `DICTIONARIES` et `LANGUAGES` ci-dessous. Un texte absent du dictionnaire
 * s'affiche en français : l'interface reste utilisable pendant la traduction.
 * Le test `tests/i18n.test.ts` vérifie que chaque texte du code a une traduction dans chaque langue.
 *
 * Module pur (ni DOM ni Photoshop) : utilisable par le moteur, les tests et le panneau.
 */
import { EN } from './en.ts';

export type Dictionary = Readonly<Record<string, string>>;

/** Langue source du code. */
export const SOURCE_LANGUAGE = 'fr';

/** Langues disponibles pour l'interface (code BCP 47 court, nom dans la langue elle-même). */
export const LANGUAGES: readonly { code: string; label: string }[] = [
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'English' },
];

const DICTIONARIES: Record<string, Dictionary> = { en: EN };

let current = SOURCE_LANGUAGE;
const listeners = new Set<(lang: string) => void>();

export function isSupported(code: string): boolean {
  return LANGUAGES.some((l) => l.code === code);
}

export function getLanguage(): string {
  return current;
}

/** Change la langue de l'interface (code non pris en charge : ignoré). Retourne la langue active. */
export function setLanguage(code: string): string {
  const c = code.toLowerCase();
  if (isSupported(c) && c !== current) {
    current = c;
    listeners.forEach((f) => f(c));
  }
  return current;
}

export function onLanguageChange(f: (lang: string) => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

/**
 * Choisit la langue d'après des préférences système ordonnées (« fr_FR », « en-US », « de »…).
 * Première langue prise en charge ; à défaut l'anglais, langue commune la plus probable.
 */
export function detectLanguage(candidates: readonly (string | null | undefined)[]): string {
  for (const raw of candidates) {
    if (!raw) continue;
    const code = String(raw).trim().toLowerCase().split(/[-_.@]/)[0];
    if (isSupported(code)) return code;
  }
  return 'en';
}

/** Marque un texte à traduire sans le traduire (constantes évaluées au chargement). */
export function N_<S extends string>(source: S): S {
  return source;
}

/** Traduit `source` dans la langue active et remplace les paramètres `{nom}`. */
export function t(source: string, params?: Readonly<Record<string, string | number>>): string {
  const dict = current === SOURCE_LANGUAGE ? undefined : DICTIONARIES[current];
  let s = dict?.[source] ?? source;
  if (params) s = s.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
  return s;
}

/** Dictionnaire d'une langue (tests, outils). */
export function dictionary(code: string): Dictionary | undefined {
  return DICTIONARIES[code];
}

/** Langues qui écrivent les décimales avec une virgule. */
const DECIMAL_COMMA = new Set(['fr', 'de', 'es', 'it', 'pt']);

/** Nombre déjà formaté avec un point (`toFixed`) → séparateur décimal de la langue active. */
export function decimal(s: string | number): string {
  const v = String(s);
  return DECIMAL_COMMA.has(current) ? v.replace('.', ',') : v;
}

/** Locale pour `toLocaleString` / `toLocaleUpperCase`. */
export function locale(): string {
  return current;
}
