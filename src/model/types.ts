/**
 * GIR Calendar Pro — modèle de configuration.
 * Pur TypeScript, aucune dépendance Photoshop : partagé par le moteur, l'aperçu et le rendu.
 * Unités : longueurs de page en millimètres, tailles de texte en points (pt), couleurs en "#rrggbb"
 * ou "cmyk(c,m,y,k)" (0–100).
 */

export type Lang = 'fr' | 'en' | 'pt' | 'es' | 'de' | 'it';
export type DayNameFormat = 'full' | 'short3' | 'short2' | 'initial';
export type TextCase = 'none' | 'upper' | 'lower' | 'title';
export type HAlign = 'left' | 'center' | 'right';
export type VAlign = 'top' | 'middle' | 'bottom';

/** Rôles typographiques réglables indépendamment. */
export type TextRole =
  | 'year'
  | 'monthName'
  | 'dayName'
  | 'date'
  | 'saturday'
  | 'sunday'
  | 'holiday'
  | 'weekNumber'
  | 'adjacent'
  | 'eventName';

export const TEXT_ROLES: readonly TextRole[] = [
  'year', 'monthName', 'dayName', 'date', 'saturday', 'sunday', 'holiday', 'weekNumber', 'adjacent', 'eventName',
];

export interface TextStyle {
  /** Nom PostScript de la police (ex. "Montserrat-Bold"). */
  font: string;
  /** Taille en points. */
  size: number;
  /** Si vrai, la taille est réduite automatiquement pour tenir dans la zone disponible. */
  autoSize: boolean;
  color: string;
  /** Interlettrage en millièmes de cadratin (comme Photoshop). */
  tracking: number;
  /** Interligne en % de la taille (0 = auto). */
  leading: number;
  align: HAlign;
  textCase: TextCase;
  /** Opacité 0–100. */
  opacity: number;
}

export type LayoutKind = 'grid' | 'linear' | 'list';
export type TitlePosition = 'top' | 'bottom' | 'left' | 'band';
export type YearPosition = 'top' | 'bottom' | 'none';
export type FillOrder = 'rows' | 'columns';

export interface LayoutConfig {
  kind: LayoutKind;
  /** Mois par ligne / par colonne de la page. */
  cols: number;
  rows: number;
  order: FillOrder;
  /** Espacements en mm. */
  monthGapX: number;
  monthGapY: number;
  cellGapX: number;
  cellGapY: number;
  weekGap: number;
  /** Marge intérieure d'un mois (mm). */
  monthPadding: number;
  /** Marge intérieure d'une cellule (mm). */
  cellPadding: number;
  numberAlign: HAlign;
  numberVAlign: VAlign;
  titlePosition: TitlePosition;
  titleAlign: HAlign;
  /** Hauteur réservée au titre du mois, en % de la hauteur du mois. */
  titleHeight: number;
  /** Hauteur réservée aux noms de jours, en % de la hauteur du mois. */
  dayNamesHeight: number;
  yearPosition: YearPosition;
  yearAlign: HAlign;
  /** Hauteur du bloc année en % de la zone utile. */
  yearHeight: number;
  /** Toujours 6 semaines par mois (dimensions identiques). */
  uniformSixWeeks: boolean;
  /** Cellules carrées (sinon remplissage de la zone). */
  squareCells: boolean;
  /** Zone de notes sous chaque mois, en % de la hauteur du mois (0 = aucune). */
  notesHeight: number;
  notesLines: number;
}

export type PaperFormat = 'A6' | 'A5' | 'A4' | 'A3' | 'A2' | 'A1' | 'A0' | 'custom';
export type Orientation = 'portrait' | 'landscape' | 'square';
export type ColorMode = 'rgb' | 'cmyk';
export type DisplayUnit = 'mm' | 'cm' | 'px' | 'in';

export interface PageConfig {
  format: PaperFormat;
  orientation: Orientation;
  /** Format final (coupe) en mm. */
  width: number;
  height: number;
  unit: DisplayUnit;
  dpi: number;
  colorMode: ColorMode;
  bleed: number;
  safeMargin: number;
  cropMarks: boolean;
  /** Marges extérieures en mm (à partir du format fini). */
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
  /** Nombre de mois par page/document (0 = tous). */
  monthsPerPage: number;
}

export interface ToggleColor {
  enabled: boolean;
  color: string;
}

export interface GraphicsConfig {
  pageBackground: ToggleColor;
  monthBackground: ToggleColor;
  cellBackground: ToggleColor;
  weekendBackground: ToggleColor;
  alternateWeeks: ToggleColor;
  titleBand: ToggleColor;
  dayNamesBand: ToggleColor;
  borderH: ToggleColor & { width: number };
  borderV: ToggleColor & { width: number };
  cellOutline: ToggleColor & { width: number };
  monthSeparator: ToggleColor & { width: number };
  /** Rayon des coins (mm) pour cellules, bandes et fonds. */
  cornerRadius: number;
  holidayMarker: ToggleColor & { shape: 'circle' | 'box'; filled: boolean; width: number };
  eventMarker: ToggleColor & { shape: 'circle' | 'box'; filled: boolean; width: number };
  notesLines: ToggleColor & { width: number };
}

export interface DisplayConfig {
  year: boolean;
  monthNames: boolean;
  dayNames: boolean;
  weekNumbers: boolean;
  adjacentDays: boolean;
  weekendHighlight: boolean;
  holidays: boolean;
  eventNames: boolean;
  moonPhases: boolean;
  /** Préfixe des numéros de semaine (ex. "S"). */
  weekPrefix: string;
  /** Année affichée dans le titre des mois (utile en multi-années). */
  yearInMonthTitle: boolean;
}

export interface PeriodConfig {
  startYear: number;
  /** 0 = janvier. */
  startMonth: number;
  /** Nombre de mois (1–120). */
  monthCount: number;
}

export interface CalendarEvent {
  /** "YYYY-MM-DD" (date unique) ou "--MM-DD" (chaque année). */
  date: string;
  name: string;
  kind: 'holiday' | 'birthday' | 'company' | 'religious' | 'custom' | 'moon';
  /** Couleur d'accent optionnelle. */
  color?: string;
}

export interface HolidayConfig {
  /** Codes pays (ISO 3166-1 alpha-2). */
  countries: string[];
  /** Inclure les fêtes dont la date doit être confirmée officiellement (calendrier lunaire). */
  includeUnconfirmed: boolean;
  /** Inclure les fêtes religieuses non chômées (Pâques, Pentecôte, Rameaux…). */
  religiousObservances: boolean;
  custom: CalendarEvent[];
  /** Décalage horaire (heures) pour le calcul des phases lunaires. */
  moonUtcOffset: number;
}

export type GenerationMode = 'fast' | 'standard' | 'detailed';
export type GenerationTarget = 'newDocument' | 'activeDocument' | 'selection';

export interface GenerationConfig {
  mode: GenerationMode;
  target: GenerationTarget;
  /** Garder les proportions de la page lors de l'insertion dans une zone (sinon remplir la zone). */
  keepAspect: boolean;
  /** Chevalet : produire un recto et un verso du même mois. */
  duplex: boolean;
  /** Verso pivoté à 180° (chevalet). */
  versoRotate: boolean;
  /** Nouveau document à fond transparent. */
  transparent: boolean;
  /** Ajouter des repères (format fini, fonds perdus, zone de sécurité). */
  guides: boolean;
}

export interface LocaleConfig {
  lang: Lang;
  dayNameFormat: DayNameFormat;
  /** 0 = dimanche, 1 = lundi … 6 = samedi. */
  firstDayOfWeek: number;
  /** Noms personnalisés (12) ; vide = langue. */
  customMonthNames: string[];
  /** Noms personnalisés (7, en commençant par dimanche) ; vide = langue. */
  customDayNames: string[];
}

export interface CalendarConfig {
  schema: 1;
  name: string;
  period: PeriodConfig;
  locale: LocaleConfig;
  display: DisplayConfig;
  layout: LayoutConfig;
  page: PageConfig;
  styles: Record<TextRole, TextStyle>;
  graphics: GraphicsConfig;
  holidays: HolidayConfig;
  generation: GenerationConfig;
}

/** Profondeur partielle pour les modèles et l'import. */
export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends (infer U)[] ? U[] : T[K] extends object ? DeepPartial<T[K]> : T[K];
};
