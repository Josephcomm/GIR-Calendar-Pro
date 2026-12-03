import type { CalendarConfig, DeepPartial, TextRole, TextStyle } from './types.ts';
import { N_, t } from '../i18n/i18n.ts';

/**
 * Bibliothèque de modèles intégrés.
 * Chaque modèle est un « patch » appliqué sur la configuration par défaut : il modifie la composition
 * (disposition, proportions, structure), la typographie et le graphisme — pas seulement les couleurs.
 * Polices : familles disponibles en standard sous Windows et macOS (Arial, Georgia, Times New Roman,
 * Verdana, Trebuchet MS, Courier New, Impact) ou installées avec Creative Cloud (Myriad Pro, Minion Pro).
 * Une police absente est remplacée par ArialMT au moment de la génération (signalé à l'utilisateur).
 */
export type TemplateCategory =
  | 'Minimaliste' | 'Corporate' | 'Institutionnel' | 'Élégant' | 'Moderne' | 'Classique' | 'Monochrome'
  | 'Publicitaire' | 'Compact' | 'Avec cases' | 'Sans bordures' | 'Linéaire' | 'Week-ends colorés'
  | 'Avec notes' | 'Annuel';

/** Catégories des modèles, marquées pour la traduction (affichage : `t(categorie)`). */
export const TEMPLATE_CATEGORIES: readonly TemplateCategory[] = [
  N_('Minimaliste'), N_('Corporate'), N_('Institutionnel'), N_('Élégant'), N_('Moderne'), N_('Classique'), N_('Monochrome'), N_('Publicitaire'), N_('Compact'), N_('Avec cases'), N_('Sans bordures'), N_('Linéaire'), N_('Week-ends colorés'), N_('Avec notes'), N_('Annuel'),
];

export interface Template {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  config: DeepPartial<CalendarConfig>;
  /** Modèle créé par l'utilisateur. */
  user?: boolean;
}

type S = Partial<TextStyle>;
const st = (o: Partial<Record<TextRole, S>>): DeepPartial<Record<TextRole, TextStyle>> => o;

const ARIAL = 'ArialMT', ARIAL_B = 'Arial-BoldMT', GEORGIA = 'Georgia', GEORGIA_B = 'Georgia-Bold', GEORGIA_I = 'Georgia-Italic';
const TIMES = 'TimesNewRomanPSMT', TIMES_B = 'TimesNewRomanPS-BoldMT', TIMES_I = 'TimesNewRomanPS-ItalicMT';
const VERDANA = 'Verdana', VERDANA_B = 'Verdana-Bold', TREB = 'TrebuchetMS', TREB_B = 'TrebuchetMS-Bold';
const COURIER = 'CourierNewPSMT', COURIER_B = 'CourierNewPS-BoldMT', IMPACT = 'Impact';
const MYRIAD = 'MyriadPro-Regular', MYRIAD_B = 'MyriadPro-Bold', MINION = 'MinionPro-Regular', MINION_I = 'MinionPro-It';

export const TEMPLATES: Template[] = [
  // ---------------- Minimaliste
  {
    id: 'mini-air', name: N_('Air'), category: 'Minimaliste',
    description: N_('Grille 3×4 très aérée, chiffres fins alignés à gauche, aucun filet.'),
    config: {
      layout: { cols: 3, rows: 4, monthGapX: 14, monthGapY: 12, numberAlign: 'left', titleAlign: 'left', yearAlign: 'left', titleHeight: 14 },
      locale: { dayNameFormat: 'initial' },
      styles: st({ year: { font: ARIAL, size: 60, tracking: -20 }, monthName: { font: ARIAL, size: 13, textCase: 'lower', tracking: 0 }, date: { font: ARIAL, size: 9 }, saturday: { size: 9 }, sunday: { size: 9, color: '#9a9a9a' }, dayName: { font: ARIAL, size: 6, color: '#9a9a9a' } }),
    },
  },
  {
    id: 'mini-point', name: N_('Point'), category: 'Minimaliste',
    description: N_('Paysage 4×3, fériés marqués d’un disque plein, initiales des jours.'),
    config: {
      page: { orientation: 'landscape', width: 297, height: 210 },
      layout: { cols: 4, rows: 3, monthGapX: 10, monthGapY: 8, yearPosition: 'bottom', yearHeight: 8 },
      locale: { dayNameFormat: 'initial' },
      graphics: { holidayMarker: { enabled: true, shape: 'circle', filled: true, color: '#e8e8e8' } },
      styles: st({ year: { font: ARIAL_B, size: 28, tracking: 400 }, holiday: { color: '#111111' }, sunday: { color: '#111111' } }),
    },
  },
  {
    id: 'mini-swiss', name: N_('Suisse'), category: 'Minimaliste',
    description: N_('Typographie suisse : titres à gauche, numéros de semaine, filets horizontaux fins.'),
    config: {
      layout: { cols: 2, rows: 6, titlePosition: 'left', titleHeight: 22, titleAlign: 'left', numberAlign: 'right', monthGapY: 6 },
      display: { weekNumbers: true },
      graphics: { borderH: { enabled: true, width: 0.1, color: '#bbbbbb' } },
      styles: st({ monthName: { font: ARIAL_B, size: 12, textCase: 'none', align: 'left' }, date: { font: ARIAL, size: 9 }, year: { font: ARIAL_B, size: 54, tracking: -30 } }),
    },
  },
  // ---------------- Corporate
  {
    id: 'corp-band', name: N_('Bandeau entreprise'), category: 'Corporate',
    description: N_('Bandeau de titre coloré par mois, cases fines, week-ends grisés.'),
    config: {
      layout: { titlePosition: 'band', titleHeight: 14, cellGapX: 0.6, cellGapY: 0.6 },
      graphics: { titleBand: { enabled: true, color: '#0b4f8a' }, cellBackground: { enabled: true, color: '#f2f5f9' }, weekendBackground: { enabled: true, color: '#e1e8f0' }, cornerRadius: 0.6 },
      styles: st({ monthName: { font: MYRIAD_B, color: '#ffffff', size: 13 }, date: { font: MYRIAD, color: '#16324f' }, saturday: { font: MYRIAD, color: '#16324f' }, sunday: { font: MYRIAD_B, color: '#0b4f8a' }, dayName: { font: MYRIAD_B, color: '#0b4f8a' }, year: { font: MYRIAD_B, color: '#0b4f8a', size: 40 } }),
    },
  },
  {
    id: 'corp-header', name: N_('Espace logo'), category: 'Corporate',
    description: N_('Grand espace réservé en haut pour le logo et le slogan, calendrier 4×3 en bas.'),
    config: {
      page: { marginTop: 70 },
      layout: { cols: 4, rows: 3, yearPosition: 'top', yearHeight: 12, yearAlign: 'right', monthGapX: 6 },
      graphics: { monthBackground: { enabled: true, color: '#f4f4f4' }, cornerRadius: 1.5 },
      styles: st({ year: { font: ARIAL_B, size: 30, color: '#d35400' }, monthName: { font: ARIAL_B, color: '#d35400', size: 11 } }),
    },
  },
  {
    id: 'corp-twotone', name: N_('Bicolore'), category: 'Corporate',
    description: N_('Jours de semaine sur bande grise, dimanches en couleur d’accent, chiffres à droite.'),
    config: {
      layout: { numberAlign: 'right', numberVAlign: 'top', cellPadding: 1.2, dayNamesHeight: 9 },
      locale: { dayNameFormat: 'short3' },
      graphics: { dayNamesBand: { enabled: true, color: '#2d2d2d' }, borderH: { enabled: true, color: '#dddddd', width: 0.15 } },
      styles: st({ dayName: { color: '#ffffff', size: 7 }, sunday: { color: '#27ae60' }, monthName: { color: '#27ae60' } }),
    },
  },
  // ---------------- Institutionnel
  {
    id: 'inst-republic', name: N_('République'), category: 'Institutionnel',
    description: N_('Sobre et lisible : cases encadrées, fériés en gras, numéros de semaine, noms d’événements.'),
    config: {
      layout: { cols: 3, rows: 4, cellGapX: 0, cellGapY: 0 },
      display: { weekNumbers: true, eventNames: true },
      graphics: { cellOutline: { enabled: true, color: '#9aa5b1', width: 0.15 }, weekendBackground: { enabled: true, color: '#eef1f4' } },
      locale: { dayNameFormat: 'short3' },
      styles: st({ year: { font: TIMES_B, size: 40, color: '#002654' }, monthName: { font: TIMES_B, color: '#002654' }, holiday: { font: ARIAL_B, color: '#ce1126' }, sunday: { color: '#ce1126' } }),
    },
  },
  {
    id: 'inst-admin', name: N_('Administration'), category: 'Institutionnel',
    description: N_('Paysage 6×2, titres en bas de mois, filets verticaux, langue de l’administration.'),
    config: {
      page: { orientation: 'landscape', width: 297, height: 210 },
      layout: { cols: 6, rows: 2, titlePosition: 'bottom', titleHeight: 12, monthGapX: 5 },
      graphics: { borderV: { enabled: true, color: '#cccccc', width: 0.1 }, monthSeparator: { enabled: true, color: '#888888', width: 0.2 } },
      styles: st({ monthName: { font: VERDANA_B, size: 9 }, date: { font: VERDANA, size: 7 }, saturday: { font: VERDANA, size: 7 }, sunday: { font: VERDANA, size: 7 }, holiday: { font: VERDANA_B, size: 7 }, dayName: { font: VERDANA, size: 5 } }),
    },
  },
  // ---------------- Élégant
  {
    id: 'ele-serif', name: N_('Sérif élégant'), category: 'Élégant',
    description: N_('Didone et italique, grands interlettrages, chiffres centrés sans cadre.'),
    config: {
      layout: { cols: 3, rows: 4, monthGapY: 14, titleHeight: 18 },
      styles: st({ year: { font: TIMES, size: 64, tracking: 300 }, monthName: { font: GEORGIA_I, size: 16, textCase: 'none', tracking: 0 }, dayName: { font: TIMES, size: 7, tracking: 200 }, date: { font: TIMES, size: 11 }, saturday: { font: TIMES }, sunday: { font: TIMES_I, color: '#8a6d3b' }, holiday: { font: TIMES_I, color: '#8a6d3b' } }),
    },
  },
  {
    id: 'ele-gold', name: N_('Or et noir'), category: 'Élégant',
    description: N_('Fond noir, filets or, mois en capitales espacées.'),
    config: {
      graphics: { pageBackground: { enabled: true, color: '#111111' }, monthSeparator: { enabled: true, color: '#b8953f', width: 0.2 } },
      styles: st({ year: { font: GEORGIA, color: '#b8953f', size: 50, tracking: 500 }, monthName: { font: GEORGIA, color: '#b8953f', tracking: 400 }, dayName: { color: '#8c8c8c' }, date: { font: GEORGIA, color: '#f0f0f0' }, saturday: { font: GEORGIA, color: '#bfbfbf' }, sunday: { font: GEORGIA, color: '#b8953f' }, holiday: { font: GEORGIA_B, color: '#b8953f' }, adjacent: { color: '#444444' } }),
    },
  },
  {
    id: 'ele-wedding', name: N_('Faire-part'), category: 'Élégant',
    description: N_('Carré, un mois par page, cercles fins autour des dates importantes.'),
    config: {
      page: { orientation: 'square', width: 210, height: 210, monthsPerPage: 1, marginTop: 20, marginBottom: 20, marginLeft: 20, marginRight: 20 },
      layout: { cols: 1, rows: 1, titleHeight: 20, dayNamesHeight: 8 },
      graphics: { holidayMarker: { enabled: true, shape: 'circle', filled: false, color: '#c9a7a0', width: 0.2 }, eventMarker: { enabled: true, color: '#c9a7a0' } },
      styles: st({ year: { font: MINION, size: 22, tracking: 600 }, monthName: { font: MINION_I, size: 40, textCase: 'none' }, date: { font: MINION, size: 18 }, saturday: { font: MINION, size: 18 }, sunday: { font: MINION, size: 18, color: '#a5766c' }, holiday: { font: MINION, size: 18, color: '#a5766c' } }),
    },
  },
  // ---------------- Moderne
  {
    id: 'mod-bold', name: N_('Gras moderne'), category: 'Moderne',
    description: N_('Chiffres très gras alignés en haut à gauche, cases arrondies colorées.'),
    config: {
      layout: { numberAlign: 'left', numberVAlign: 'top', cellGapX: 0.8, cellGapY: 0.8, cellPadding: 1 },
      locale: { dayNameFormat: 'short3' },
      graphics: { cellBackground: { enabled: true, color: '#f0f0f0' }, weekendBackground: { enabled: true, color: '#ffe3d6' }, cornerRadius: 1.2 },
      styles: st({ date: { font: ARIAL_B }, saturday: { font: ARIAL_B, color: '#ff5a1f' }, sunday: { font: ARIAL_B, color: '#ff5a1f' }, monthName: { font: ARIAL_B, size: 18, textCase: 'lower', align: 'left' }, year: { font: IMPACT, size: 60 } }),
    },
  },
  {
    id: 'mod-mono', name: N_('Code'), category: 'Moderne',
    description: N_('Police à chasse fixe, semaine commençant dimanche, numéros de semaine.'),
    config: {
      locale: { firstDayOfWeek: 0, dayNameFormat: 'short2' },
      display: { weekNumbers: true, weekPrefix: '#' },
      layout: { titleAlign: 'left', numberAlign: 'right' },
      styles: st({ year: { font: COURIER_B, size: 44 }, monthName: { font: COURIER_B, textCase: 'lower', size: 14 }, date: { font: COURIER }, saturday: { font: COURIER }, sunday: { font: COURIER, color: '#2962ff' }, holiday: { font: COURIER_B, color: '#2962ff' }, dayName: { font: COURIER } }),
    },
  },
  {
    id: 'mod-split', name: N_('Colonnes'), category: 'Moderne',
    description: N_('6×2 paysage, titre à gauche en bandeau vertical, cases carrées.'),
    config: {
      page: { orientation: 'landscape', width: 297, height: 210 },
      layout: { cols: 4, rows: 3, titlePosition: 'left', titleHeight: 18, squareCells: true },
      graphics: { titleBand: { enabled: true, color: '#202020' } },
      styles: st({ monthName: { color: '#ffffff', size: 9 } }),
    },
  },
  // ---------------- Classique
  {
    id: 'cla-grid', name: N_('Grille classique'), category: 'Classique',
    description: N_('Grille complète, jours adjacents grisés, semaines de 6 lignes.'),
    config: {
      display: { adjacentDays: true },
      graphics: { borderH: { enabled: true, width: 0.15 }, borderV: { enabled: true, width: 0.15 } },
      locale: { dayNameFormat: 'short3' },
      styles: st({ year: { font: GEORGIA_B }, monthName: { font: GEORGIA_B }, date: { font: GEORGIA }, saturday: { font: GEORGIA }, sunday: { font: GEORGIA } }),
    },
  },
  {
    id: 'cla-almanach', name: N_('Almanach'), category: 'Classique',
    description: N_('Agenda en liste : un mois par colonne, noms des jours, fêtes en toutes lettres.'),
    config: {
      page: { orientation: 'landscape', width: 297, height: 210 },
      layout: { kind: 'list', cols: 6, rows: 2, monthGapX: 4, titleHeight: 14 },
      display: { eventNames: true },
      locale: { dayNameFormat: 'short3' },
      graphics: { notesLines: { enabled: true, width: 0.1, color: '#dddddd' }, weekendBackground: { enabled: true, color: '#f1ece4' } },
      styles: st({ monthName: { font: TIMES_B }, date: { font: TIMES }, dayName: { font: TIMES_I, align: 'left' } }),
    },
  },
  // ---------------- Monochrome
  {
    id: 'mono-ink', name: N_('Encre'), category: 'Monochrome',
    description: N_('Noir pur, contrastes par la graisse uniquement (impression 1 couleur).'),
    config: {
      graphics: { holidayMarker: { enabled: true, shape: 'box', filled: false, color: '#000000', width: 0.2 } },
      styles: st({ date: { color: '#000000' }, saturday: { color: '#000000' }, sunday: { font: ARIAL_B, color: '#000000' }, holiday: { font: ARIAL_B, color: '#000000' }, dayName: { color: '#000000' }, weekNumber: { color: '#000000' }, adjacent: { color: '#000000', opacity: 35 } }),
    },
  },
  {
    id: 'mono-negative', name: N_('Négatif'), category: 'Monochrome',
    description: N_('Blanc sur noir, 2×6, grands mois.'),
    config: {
      layout: { cols: 2, rows: 6 },
      graphics: { pageBackground: { enabled: true, color: '#000000' } },
      styles: st({ year: { color: '#ffffff' }, monthName: { color: '#ffffff' }, dayName: { color: '#bbbbbb' }, date: { color: '#ffffff' }, saturday: { color: '#ffffff' }, sunday: { color: '#ffffff', font: ARIAL_B }, holiday: { color: '#ffffff', font: ARIAL_B } }),
    },
  },
  // ---------------- Publicitaire
  {
    id: 'pub-poster', name: N_('Affiche publicitaire'), category: 'Publicitaire',
    description: N_('A3 portrait, moitié haute libre pour le visuel, calendrier 6×2 compact en bas.'),
    config: {
      page: { format: 'A3', width: 297, height: 420, marginTop: 220 },
      layout: { cols: 6, rows: 2, yearPosition: 'top', yearHeight: 16, monthGapX: 4 },
      styles: st({ year: { font: IMPACT, size: 80, color: '#e30613' }, monthName: { font: ARIAL_B, color: '#e30613' } }),
    },
  },
  {
    id: 'pub-strip', name: N_('Bande promo'), category: 'Publicitaire',
    description: N_('Format bannière horizontale 12×1, idéal pour bas de flyer.'),
    config: {
      page: { format: 'custom', width: 420, height: 100, orientation: 'landscape', marginTop: 6, marginBottom: 6, marginLeft: 6, marginRight: 6 },
      layout: { cols: 12, rows: 1, monthGapX: 3, yearPosition: 'none', titleHeight: 14 },
      locale: { dayNameFormat: 'initial' },
      styles: st({ monthName: { font: ARIAL_B, size: 9, color: '#ffffff' } }),
      graphics: { titleBand: { enabled: true, color: '#e30613' } },
    },
  },
  {
    id: 'pub-pocket', name: N_('Calendrier de poche'), category: 'Publicitaire',
    description: N_('Format carte 85×55 mm, année complète 4×3, recto publicitaire libre.'),
    config: {
      page: { format: 'custom', width: 85, height: 55, orientation: 'landscape', marginTop: 4, marginBottom: 3, marginLeft: 3, marginRight: 3, bleed: 2, safeMargin: 3 },
      layout: { cols: 4, rows: 3, monthGapX: 1.5, monthGapY: 1, monthPadding: 0.3, cellPadding: 0.1, yearHeight: 9, titleHeight: 16, dayNamesHeight: 11 },
      locale: { dayNameFormat: 'initial' },
      styles: st({ year: { size: 10 }, monthName: { size: 4.5 }, date: { size: 3.5 }, saturday: { size: 3.5 }, sunday: { size: 3.5 }, holiday: { size: 3.5 }, dayName: { size: 2.6 } }),
    },
  },
  // ---------------- Compact
  {
    id: 'cmp-a5', name: N_('Compact A5'), category: 'Compact',
    description: N_('A5, 3×4 serré, jours en initiales, sans espaces.'),
    config: {
      page: { format: 'A5', width: 148, height: 210, marginTop: 8, marginBottom: 8, marginLeft: 8, marginRight: 8 },
      layout: { monthGapX: 4, monthGapY: 4, monthPadding: 0.5 },
      locale: { dayNameFormat: 'initial' },
      styles: st({ year: { size: 28 }, monthName: { size: 9 }, date: { size: 7 }, saturday: { size: 7 }, sunday: { size: 7 }, holiday: { size: 7 }, dayName: { size: 5 } }),
    },
  },
  {
    id: 'cmp-quarter', name: N_('Trimestriel'), category: 'Compact',
    description: N_('Trois mois par page (1×3), quatre pages, notes à droite.'),
    config: {
      page: { monthsPerPage: 3 },
      layout: { cols: 1, rows: 3, notesHeight: 0, titlePosition: 'left', titleHeight: 14 },
      graphics: { borderH: { enabled: true, width: 0.1 } },
    },
  },
  // ---------------- Avec cases
  {
    id: 'box-planner', name: N_('Planning à cases'), category: 'Avec cases',
    description: N_('Un mois par page, grandes cases encadrées pour écrire, chiffre en haut à gauche.'),
    config: {
      page: { orientation: 'landscape', width: 297, height: 210, monthsPerPage: 1 },
      layout: { cols: 1, rows: 1, numberAlign: 'left', numberVAlign: 'top', cellPadding: 1.5, titleHeight: 10, dayNamesHeight: 5 },
      locale: { dayNameFormat: 'full' },
      display: { eventNames: true, adjacentDays: true },
      graphics: { cellOutline: { enabled: true, width: 0.2, color: '#888888' } },
      styles: st({ date: { size: 14, autoSize: false }, saturday: { size: 14, autoSize: false }, sunday: { size: 14, autoSize: false }, holiday: { size: 14, autoSize: false }, adjacent: { size: 14, autoSize: false } }),
    },
  },
  {
    id: 'box-rounded', name: N_('Cases arrondies'), category: 'Avec cases',
    description: N_('Cases arrondies espacées, fond pastel, chiffres centrés.'),
    config: {
      layout: { cellGapX: 0.7, cellGapY: 0.7 },
      graphics: { cellBackground: { enabled: true, color: '#eaf4f4' }, weekendBackground: { enabled: true, color: '#cfe8e8' }, cornerRadius: 1.8 },
      styles: st({ sunday: { color: '#127475' }, saturday: { color: '#127475' }, monthName: { color: '#127475' }, year: { color: '#127475' } }),
    },
  },
  // ---------------- Sans bordures
  {
    id: 'nob-float', name: N_('Flottant'), category: 'Sans bordures',
    description: N_('Sans aucun filet ni fond, titres en bas, alignement à droite.'),
    config: {
      layout: { titlePosition: 'bottom', numberAlign: 'right', titleAlign: 'right', yearPosition: 'bottom', yearAlign: 'right' },
      styles: st({ monthName: { font: TREB_B, textCase: 'none' }, date: { font: TREB }, saturday: { font: TREB }, sunday: { font: TREB } }),
    },
  },
  {
    id: 'nob-trans', name: N_('Transparent'), category: 'Sans bordures',
    description: N_('Fond transparent, pour superposition sur une photo (texte blanc).'),
    config: {
      generation: { transparent: true },
      styles: st({ year: { color: '#ffffff' }, monthName: { color: '#ffffff' }, dayName: { color: '#ffffff', opacity: 80 }, date: { color: '#ffffff' }, saturday: { color: '#ffffff' }, sunday: { color: '#ffd166' }, holiday: { color: '#ffd166' } }),
    },
  },
  // ---------------- Linéaire
  {
    id: 'lin-year', name: N_('Année linéaire'), category: 'Linéaire',
    description: N_('Douze lignes de 31 jours, A3 paysage, initiales au-dessus des dates.'),
    config: {
      page: { format: 'A3', orientation: 'landscape', width: 420, height: 297 },
      layout: { kind: 'linear', monthGapY: 2 },
      locale: { dayNameFormat: 'short2' },
      graphics: { weekendBackground: { enabled: true, color: '#eeeeee' }, borderH: { enabled: true, width: 0.1 } },
    },
  },
  {
    id: 'lin-wall', name: N_('Planning mural'), category: 'Linéaire',
    description: N_('A1 paysage, lignes de mois avec cases encadrées pour planning d’équipe.'),
    config: {
      page: { format: 'A1', orientation: 'landscape', width: 841, height: 594, dpi: 150 },
      layout: { kind: 'linear', monthGapY: 1 },
      display: { holidays: true },
      graphics: { cellOutline: { enabled: true, width: 0.3, color: '#999999' }, weekendBackground: { enabled: true, color: '#fde9d9' } },
      styles: st({ year: { size: 120 }, monthName: { size: 30 } }),
    },
  },
  // ---------------- Week-ends colorés
  {
    id: 'we-columns', name: N_('Colonnes week-end'), category: 'Week-ends colorés',
    description: N_('Colonnes du samedi et du dimanche entièrement colorées.'),
    config: {
      graphics: { weekendBackground: { enabled: true, color: '#fdebd0' } },
      styles: st({ saturday: { color: '#ca6f1e' }, sunday: { color: '#ca6f1e', font: ARIAL_B } }),
    },
  },
  {
    id: 'we-sunday-first', name: N_('Dimanche d’abord'), category: 'Week-ends colorés',
    description: N_('Semaine commençant le dimanche (usage nord-américain), anglais, week-ends bleus.'),
    config: {
      locale: { lang: 'en', firstDayOfWeek: 0, dayNameFormat: 'short3' },
      holidays: { countries: ['US'] },
      graphics: { weekendBackground: { enabled: true, color: '#dbe9f7' }, cellOutline: { enabled: true, width: 0.1, color: '#c3d4e6' } },
      styles: st({ saturday: { color: '#1f5fa6' }, sunday: { color: '#1f5fa6' } }),
    },
  },
  // ---------------- Avec notes
  {
    id: 'notes-lines', name: N_('Notes lignées'), category: 'Avec notes',
    description: N_('2×6 avec quatre lignes de notes sous chaque mois.'),
    config: {
      layout: { cols: 2, rows: 6, notesHeight: 30, notesLines: 4 },
      graphics: { notesLines: { enabled: true } },
    },
  },
  {
    id: 'notes-desk', name: N_('Sous-main'), category: 'Avec notes',
    description: N_('A3 paysage un mois par page, grande zone de notes à côté du mois.'),
    config: {
      page: { format: 'A3', orientation: 'landscape', width: 420, height: 297, monthsPerPage: 1 },
      layout: { cols: 1, rows: 1, notesHeight: 35, notesLines: 8, titleHeight: 10 },
      display: { weekNumbers: true },
      graphics: { borderH: { enabled: true, width: 0.15 } },
    },
  },
  {
    id: 'notes-easel', name: N_('Chevalet de bureau'), category: 'Avec notes',
    description: N_('Chevalet 210×100 mm recto-verso, un mois par feuillet, phases de lune.'),
    config: {
      page: { format: 'custom', width: 210, height: 100, orientation: 'landscape', monthsPerPage: 1, marginTop: 8, marginBottom: 8, marginLeft: 60, marginRight: 8 },
      layout: { cols: 1, rows: 1, titleHeight: 15, yearPosition: 'none' },
      display: { moonPhases: true, weekNumbers: true },
      generation: { duplex: true, versoRotate: true },
    },
  },
  // ---------------- Annuel
  {
    id: 'year-compact', name: N_('Annuel compact'), category: 'Annuel',
    description: N_('Année complète sur A4 paysage 6×2, très dense.'),
    config: {
      page: { orientation: 'landscape', width: 297, height: 210, marginTop: 8, marginBottom: 8, marginLeft: 8, marginRight: 8 },
      layout: { cols: 6, rows: 2, monthGapX: 4, monthGapY: 6, yearHeight: 12 },
      locale: { dayNameFormat: 'initial' },
    },
  },
  {
    id: 'year-two', name: N_('Deux ans'), category: 'Annuel',
    description: N_('24 mois en 6×4 sur A3, année dans chaque titre.'),
    config: {
      period: { monthCount: 24 },
      page: { format: 'A3', width: 297, height: 420 },
      layout: { cols: 4, rows: 6, monthGapX: 5, monthGapY: 5 },
      display: { yearInMonthTitle: true },
    },
  },
  {
    id: 'year-academic', name: N_('Année scolaire'), category: 'Annuel',
    description: N_('Septembre à août (12 mois), 4×3, numéros de semaine.'),
    config: {
      period: { startMonth: 8, monthCount: 12 },
      layout: { cols: 4, rows: 3 },
      display: { weekNumbers: true, yearInMonthTitle: true },
    },
  },
];

export function templateById(id: string): Template | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

const isPlainObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Valide des modèles personnels venant d'une source non fiable (fichier importé, sauvegarde, stockage local).
 * Les entrées sans `config` objet sont ignorées ; les champs texte sont contrôlés ; tout modèle est marqué `user`.
 */
export function sanitizeUserTemplates(input: unknown): Template[] {
  if (!Array.isArray(input)) return [];
  const out: Template[] = [];
  input.forEach((x, i) => {
    if (!isPlainObject(x) || !isPlainObject(x.config)) return;
    out.push({
      id: typeof x.id === 'string' && x.id ? x.id : `user-${Date.now()}-${i}`,
      name: typeof x.name === 'string' && x.name.trim() ? x.name.slice(0, 120) : t('Modèle importé'),
      category: typeof x.category === 'string' ? (x.category as TemplateCategory) : 'Minimaliste',
      description: typeof x.description === 'string' ? x.description.slice(0, 500) : '',
      config: x.config as DeepPartial<CalendarConfig>,
      user: true,
    });
  });
  return out;
}
