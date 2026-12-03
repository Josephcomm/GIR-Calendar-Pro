import type { CountryHolidays, HolidayDef } from './rules.ts';
import { N_ } from '../i18n/i18n.ts';

/** Statuts de vérification, marqués pour la traduction (affichage : `t(statut)`). */
export const VERIFICATION_LABELS = [N_('officiel'), N_('recoupé'), N_('non vérifié')] as const;

/**
 * Jours fériés intégrés — jeu de données versionné.
 *
 * Statut de vérification (champ `verification` de chaque pays) :
 * - « officiel »  : liste comparée au texte officiel lui-même ;
 * - « recoupé »   : référence légale confirmée au Journal officiel, liste recoupée avec plusieurs sources
 *                   secondaires concordantes (texte de l'article non consulté) ;
 * - « non vérifié » : liste établie par l'équipe, à contrôler.
 * Les jours fériés évoluent (décrets, arrêtés ponctuels) : vérifier chaque année la liste officielle avant
 * impression et utiliser
 * « Jours fériés > Dates personnalisées » pour corriger/ajouter. Les fêtes musulmanes sont calculées
 * avec le calendrier hégirien tabulaire et sont TOUJOURS marquées « à confirmer ».
 *
 * Jours de semaine : 0 = dimanche … 6 = samedi. Mois : 1–12.
 */
export const HOLIDAY_DATA_VERSION = '2026.12b';

const F = (id: string, fr: string, en: string, month: number, day: number, extra: Partial<HolidayDef> = {}): HolidayDef => ({
  id, name: { fr, en }, rule: { type: 'fixed', month, day }, official: true, ...extra,
});
const E = (id: string, fr: string, en: string, offset: number, extra: Partial<HolidayDef> = {}): HolidayDef => ({
  id, name: { fr, en }, rule: { type: 'easter', offset }, official: true, ...extra,
});
const H = (id: string, fr: string, en: string, month: number, day: number, extra: Partial<HolidayDef> = {}): HolidayDef => ({
  id, name: { fr, en }, rule: { type: 'hijri', month, day }, official: true, needsConfirmation: true, ...extra,
});

const NEW_YEAR = F('new-year', "Jour de l'An", "New Year's Day", 1, 1);
const LABOUR = F('labour', 'Fête du Travail', 'Labour Day', 5, 1);
const CHRISTMAS = F('christmas', 'Noël', 'Christmas Day', 12, 25);
const ALL_SAINTS = F('all-saints', 'Toussaint', "All Saints' Day", 11, 1);
const ASSUMPTION = F('assumption', 'Assomption', 'Assumption', 8, 15);
const EASTER_MONDAY = E('easter-monday', 'Lundi de Pâques', 'Easter Monday', 1);
const GOOD_FRIDAY = E('good-friday', 'Vendredi saint', 'Good Friday', -2);
const ASCENSION = E('ascension', 'Ascension', 'Ascension Day', 39);
const WHIT_MONDAY = E('whit-monday', 'Lundi de Pentecôte', 'Whit Monday', 50);
const EID_FITR = H('eid-al-fitr', 'Aïd el-Fitr', 'Eid al-Fitr', 10, 1);
const EID_ADHA = H('eid-al-adha', 'Aïd el-Kébir (Tabaski)', 'Eid al-Adha', 12, 10);
const MAWLID = H('mawlid', 'Maouloud', 'Mawlid', 3, 12);

/** Observances chrétiennes non chômées (affichées si « fêtes religieuses » est activé). */
const CHRISTIAN_OBSERVANCES: HolidayDef[] = [
  E('ash-wednesday', 'Mercredi des Cendres', 'Ash Wednesday', -46, { official: false }),
  E('palm-sunday', 'Rameaux', 'Palm Sunday', -7, { official: false }),
  E('easter', 'Pâques', 'Easter Sunday', 0, { official: false }),
  E('pentecost', 'Pentecôte', 'Pentecost', 49, { official: false }),
];

export const COUNTRIES: CountryHolidays[] = [
  {
    code: 'CG',
    name: N_('République du Congo (Brazzaville)'),
    source: 'Loi n° 2/94 du 1er mars 1994 fixant les jours fériés, chômés et payés en République du Congo (référence citée au Journal officiel du 8 mai 2025, arrêté n° 976)',
    verification: 'recoupé',
    notes: N_('9 jours fériés selon la loi n° 2/94 (liste recoupée : CongoPaie, Mokili, Les Échos du Congo ; texte de l’article 1er non consulté). Le 28 novembre (Proclamation de la République) n’y figure pas : il est classé « journée non chômée ». Des jours supplémentaires peuvent être déclarés chômés par arrêté du ministre du Travail (ex. 2 mai 2025, 2 janvier 2026) : à ajouter en dates personnalisées. Pas de report légal d’un férié tombant un dimanche.'),
    version: HOLIDAY_DATA_VERSION,
    holidays: [
      NEW_YEAR, EASTER_MONDAY, LABOUR, ASCENSION, WHIT_MONDAY,
      F('reconciliation', 'Réconciliation nationale (Conférence nationale souveraine)', 'National Reconciliation Day', 6, 10),
      F('independence', 'Fête nationale (Indépendance)', 'Independence Day', 8, 15),
      ALL_SAINTS,
      F('republic', 'Proclamation de la République (non chômée)', 'Republic Day (not a public holiday)', 11, 28, { official: false }),
      CHRISTMAS,
      ...CHRISTIAN_OBSERVANCES,
    ],
  },
  {
    code: 'CD',
    name: N_('République démocratique du Congo'),
    source: 'Ordonnance n° 23-042 du 30 mars 2023 fixant la liste des jours fériés légaux (J.O. RDC du 15 mai 2023), art. 1er et 2',
    verification: 'officiel',
    notes: N_('Art. 2 : un jour férié qui coïncide avec un dimanche est pris le jour précédent (samedi). Le 2 août (Genocost) est une journée nationale de commémoration, non fériée selon l’ordonnance.'),
    version: HOLIDAY_DATA_VERSION,
    holidays: [
      { ...NEW_YEAR, name: { fr: 'Nouvel an', en: "New Year's Day" }, observed: 'sunday-before' },
      F('martyrs', 'Journée des Martyrs de l’indépendance', 'Martyrs of Independence Day', 1, 4, { observed: 'sunday-before' }),
      F('heroes-ldk', 'Journée du héros national Laurent Désiré Kabila', 'National Hero Day (L.-D. Kabila)', 1, 16, { observed: 'sunday-before' }),
      F('heroes-lumumba', 'Journée du héros national Patrice Emery Lumumba', 'National Hero Day (P. E. Lumumba)', 1, 17, { observed: 'sunday-before' }),
      F('kimbangu', 'Journée du combat de Simon Kimbangu et de la conscience africaine', 'Simon Kimbangu Day', 4, 6, { from: 2023, observed: 'sunday-before' }),
      { ...LABOUR, observed: 'sunday-before' },
      F('armed-forces', 'Journée des Forces armées', 'Armed Forces Day', 5, 17, { observed: 'sunday-before' }),
      F('independence', 'Journée de l’indépendance', 'Independence Day', 6, 30, { observed: 'sunday-before' }),
      F('parents', 'Fête des parents', "Parents' Day", 8, 1, { observed: 'sunday-before' }),
      F('genocost', 'Journée du Genocost (commémoration, non fériée)', 'Genocost Remembrance Day (not a public holiday)', 8, 2, { from: 2023, official: false }),
      { ...CHRISTMAS, observed: 'sunday-before' },
      ...CHRISTIAN_OBSERVANCES,
    ],
  },
  {
    code: 'CM',
    name: N_('Cameroun'),
    source: 'Loi n° 73/5 du 7 décembre 1973 modifiée, fixant le régime des fêtes légales (référence citée de mémoire, à vérifier)',
    verification: 'non vérifié',
    version: HOLIDAY_DATA_VERSION,
    holidays: [
      NEW_YEAR,
      F('youth', 'Fête de la Jeunesse', 'Youth Day', 2, 11),
      GOOD_FRIDAY, LABOUR, ASCENSION,
      F('national', 'Fête nationale', 'National Day', 5, 20),
      ASSUMPTION, CHRISTMAS, EID_FITR, EID_ADHA,
      ...CHRISTIAN_OBSERVANCES,
    ],
  },
  {
    code: 'GA',
    name: N_('Gabon'),
    source: 'Jours fériés légaux de la République gabonaise — liste usuelle, texte officiel à vérifier',
    verification: 'non vérifié',
    version: HOLIDAY_DATA_VERSION,
    notes: N_('La Journée de la Libération (30 août) a été instituée en 2024 ; confirmer chaque année.'),
    holidays: [
      NEW_YEAR, EASTER_MONDAY,
      F('women', 'Journée des droits de la femme', "Women's Rights Day", 4, 17),
      LABOUR, WHIT_MONDAY, ASSUMPTION,
      F('independence-1', "Fête de l'Indépendance", 'Independence Day', 8, 16),
      F('independence-2', "Fête de l'Indépendance (2e jour)", 'Independence Day (2nd day)', 8, 17),
      F('liberation', 'Journée de la Libération', 'Liberation Day', 8, 30, { from: 2024, needsConfirmation: true }),
      ALL_SAINTS, CHRISTMAS, EID_FITR, EID_ADHA,
      ...CHRISTIAN_OBSERVANCES,
    ],
  },
  {
    code: 'CI',
    name: N_("Côte d'Ivoire"),
    source: "Loi relative aux jours fériés en Côte d'Ivoire — liste usuelle, texte officiel à vérifier",
    verification: 'non vérifié',
    version: HOLIDAY_DATA_VERSION,
    holidays: [
      NEW_YEAR, EASTER_MONDAY, LABOUR, ASCENSION, WHIT_MONDAY,
      F('independence', 'Fête nationale (Indépendance)', 'Independence Day', 8, 7),
      ASSUMPTION, ALL_SAINTS,
      F('peace', 'Journée nationale de la Paix', 'National Peace Day', 11, 15),
      CHRISTMAS, EID_FITR, EID_ADHA, MAWLID,
      H('laylat-al-qadr', 'Nuit du Destin', 'Laylat al-Qadr', 9, 27),
      ...CHRISTIAN_OBSERVANCES,
    ],
  },
  {
    code: 'SN',
    name: N_('Sénégal'),
    source: 'Loi n° 74-52 du 4 novembre 1974 modifiée, sur les fêtes légales (référence citée de mémoire, à vérifier)',
    verification: 'non vérifié',
    version: HOLIDAY_DATA_VERSION,
    holidays: [
      NEW_YEAR,
      F('independence', "Fête de l'Indépendance", 'Independence Day', 4, 4),
      EASTER_MONDAY, LABOUR, ASCENSION, WHIT_MONDAY, ASSUMPTION, ALL_SAINTS, CHRISTMAS,
      H('tamkharit', 'Tamkharit (Achoura)', 'Ashura', 1, 10),
      H('magal', 'Grand Magal de Touba', 'Grand Magal of Touba', 2, 18),
      MAWLID,
      { ...EID_FITR, name: { fr: 'Korité (Aïd el-Fitr)', en: 'Eid al-Fitr' } },
      { ...EID_ADHA, name: { fr: 'Tabaski (Aïd el-Kébir)', en: 'Eid al-Adha' } },
      ...CHRISTIAN_OBSERVANCES,
    ],
  },
  {
    code: 'FR',
    name: N_('France'),
    source: 'Code du travail, art. L3133-1',
    verification: 'non vérifié',
    version: HOLIDAY_DATA_VERSION,
    notes: N_('Hors jours spécifiques Alsace-Moselle (Vendredi saint, 26 décembre) et outre-mer.'),
    holidays: [
      NEW_YEAR, EASTER_MONDAY, LABOUR,
      F('victory-1945', 'Victoire 1945', 'Victory in Europe Day', 5, 8),
      ASCENSION, WHIT_MONDAY,
      F('bastille', 'Fête nationale', 'Bastille Day', 7, 14),
      ASSUMPTION, ALL_SAINTS,
      F('armistice', 'Armistice 1918', 'Armistice Day', 11, 11),
      CHRISTMAS,
      ...CHRISTIAN_OBSERVANCES,
    ],
  },
  {
    code: 'BE',
    name: N_('Belgique'),
    source: 'Arrêté royal du 18 avril 1974 (jours fériés légaux)',
    verification: 'non vérifié',
    version: HOLIDAY_DATA_VERSION,
    holidays: [
      NEW_YEAR, EASTER_MONDAY, LABOUR, ASCENSION, WHIT_MONDAY,
      F('national', 'Fête nationale', 'National Day', 7, 21),
      ASSUMPTION, ALL_SAINTS,
      F('armistice', 'Armistice', 'Armistice Day', 11, 11),
      CHRISTMAS,
      ...CHRISTIAN_OBSERVANCES,
    ],
  },
  {
    code: 'CA',
    name: N_('Canada (jours fériés fédéraux)'),
    source: 'Code canadien du travail, art. 166 (jours fériés fédéraux)',
    verification: 'non vérifié',
    version: HOLIDAY_DATA_VERSION,
    notes: N_('Les jours fériés provinciaux (ex. Fête nationale du Québec) varient : les ajouter en dates personnalisées.'),
    holidays: [
      NEW_YEAR, GOOD_FRIDAY,
      { id: 'victoria', name: { fr: 'Fête de la Reine / Journée nationale des patriotes', en: 'Victoria Day' }, rule: { type: 'before', month: 5, day: 24, weekday: 1 }, official: true },
      F('canada', 'Fête du Canada', 'Canada Day', 7, 1),
      { id: 'labour-ca', name: { fr: 'Fête du Travail', en: 'Labour Day' }, rule: { type: 'nth', month: 9, weekday: 1, n: 1 }, official: true },
      F('truth-reconciliation', 'Journée nationale de la vérité et de la réconciliation', 'National Day for Truth and Reconciliation', 9, 30, { from: 2021 }),
      { id: 'thanksgiving-ca', name: { fr: "Action de grâce", en: 'Thanksgiving' }, rule: { type: 'nth', month: 10, weekday: 1, n: 2 }, official: true },
      F('remembrance', 'Jour du Souvenir', 'Remembrance Day', 11, 11),
      CHRISTMAS,
      F('boxing', 'Lendemain de Noël', 'Boxing Day', 12, 26),
      ...CHRISTIAN_OBSERVANCES,
    ],
  },
  {
    code: 'US',
    name: N_('États-Unis (jours fériés fédéraux)'),
    source: '5 U.S.C. § 6103 (Federal holidays)',
    verification: 'non vérifié',
    version: HOLIDAY_DATA_VERSION,
    holidays: [
      { ...NEW_YEAR, observed: 'us' },
      { id: 'mlk', name: { fr: 'Martin Luther King Jr. Day', en: 'Martin Luther King Jr. Day' }, rule: { type: 'nth', month: 1, weekday: 1, n: 3 }, official: true },
      { id: 'washington', name: { fr: 'Washington’s Birthday', en: "Washington's Birthday" }, rule: { type: 'nth', month: 2, weekday: 1, n: 3 }, official: true },
      { id: 'memorial', name: { fr: 'Memorial Day', en: 'Memorial Day' }, rule: { type: 'nth', month: 5, weekday: 1, n: -1 }, official: true },
      F('juneteenth', 'Juneteenth', 'Juneteenth', 6, 19, { from: 2021, observed: 'us' }),
      F('independence', "Fête de l'Indépendance", 'Independence Day', 7, 4, { observed: 'us' }),
      { id: 'labor-us', name: { fr: 'Labor Day', en: 'Labor Day' }, rule: { type: 'nth', month: 9, weekday: 1, n: 1 }, official: true },
      { id: 'columbus', name: { fr: 'Columbus Day', en: 'Columbus Day' }, rule: { type: 'nth', month: 10, weekday: 1, n: 2 }, official: true },
      F('veterans', 'Veterans Day', 'Veterans Day', 11, 11, { observed: 'us' }),
      { id: 'thanksgiving-us', name: { fr: 'Thanksgiving', en: 'Thanksgiving Day' }, rule: { type: 'nth', month: 11, weekday: 4, n: 4 }, official: true },
      { ...CHRISTMAS, observed: 'us' },
      ...CHRISTIAN_OBSERVANCES,
    ],
  },
];

export function countryByCode(code: string): CountryHolidays | undefined {
  return COUNTRIES.find((c) => c.code === code);
}
