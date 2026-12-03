import type { DayNameFormat, Lang, LocaleConfig, TextCase } from '../model/types.ts';

/**
 * Données de langue. Les jours sont indexés à partir du dimanche (0).
 * Pour ajouter une langue : ajouter une entrée à LOCALES et le code dans le type `Lang`.
 */
export interface LocaleData {
  label: string;
  months: string[];
  monthsShort: string[];
  days: Record<DayNameFormat, string[]>;
  weekPrefix: string;
  moon: { new: string; firstQuarter: string; full: string; lastQuarter: string };
}

export const LOCALES: Record<Lang, LocaleData> = {
  fr: {
    label: 'Français',
    months: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'],
    monthsShort: ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'],
    days: {
      full: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
      short3: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
      short2: ['Di', 'Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa'],
      initial: ['D', 'L', 'M', 'M', 'J', 'V', 'S'],
    },
    weekPrefix: 'S',
    moon: { new: 'Nouvelle lune', firstQuarter: 'Premier quartier', full: 'Pleine lune', lastQuarter: 'Dernier quartier' },
  },
  en: {
    label: 'English',
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    days: {
      full: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      short3: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      short2: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
      initial: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
    },
    weekPrefix: 'W',
    moon: { new: 'New moon', firstQuarter: 'First quarter', full: 'Full moon', lastQuarter: 'Last quarter' },
  },
  pt: {
    label: 'Português',
    months: ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'],
    monthsShort: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
    days: {
      full: ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'],
      short3: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
      short2: ['Do', 'Sg', 'Te', 'Qa', 'Qi', 'Sx', 'Sá'],
      initial: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'],
    },
    weekPrefix: 'S',
    moon: { new: 'Lua nova', firstQuarter: 'Quarto crescente', full: 'Lua cheia', lastQuarter: 'Quarto minguante' },
  },
  es: {
    label: 'Español',
    months: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
    monthsShort: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
    days: {
      full: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
      short3: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
      short2: ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'],
      initial: ['D', 'L', 'M', 'X', 'J', 'V', 'S'],
    },
    weekPrefix: 'S',
    moon: { new: 'Luna nueva', firstQuarter: 'Cuarto creciente', full: 'Luna llena', lastQuarter: 'Cuarto menguante' },
  },
  de: {
    label: 'Deutsch',
    months: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
    monthsShort: ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'],
    days: {
      full: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
      short3: ['Son', 'Mon', 'Die', 'Mit', 'Don', 'Fre', 'Sam'],
      short2: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
      initial: ['S', 'M', 'D', 'M', 'D', 'F', 'S'],
    },
    weekPrefix: 'KW',
    moon: { new: 'Neumond', firstQuarter: 'Erstes Viertel', full: 'Vollmond', lastQuarter: 'Letztes Viertel' },
  },
  it: {
    label: 'Italiano',
    months: ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'],
    monthsShort: ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'],
    days: {
      full: ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'],
      short3: ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'],
      short2: ['Do', 'Lu', 'Ma', 'Me', 'Gi', 'Ve', 'Sa'],
      initial: ['D', 'L', 'M', 'M', 'G', 'V', 'S'],
    },
    weekPrefix: 'S',
    moon: { new: 'Luna nuova', firstQuarter: 'Primo quarto', full: 'Luna piena', lastQuarter: 'Ultimo quarto' },
  },
};

export function monthName(loc: LocaleConfig, m: number): string {
  return loc.customMonthNames.length === 12 && loc.customMonthNames[m] ? loc.customMonthNames[m] : LOCALES[loc.lang].months[m];
}

/** Nom du jour `wd` (0 = dimanche) au format choisi. Les noms personnalisés sont tronqués selon le format. */
export function dayName(loc: LocaleConfig, wd: number, fmt: DayNameFormat = loc.dayNameFormat): string {
  if (loc.customDayNames.length === 7 && loc.customDayNames[wd]) {
    const full = loc.customDayNames[wd];
    const n = fmt === 'full' ? full.length : fmt === 'short3' ? 3 : fmt === 'short2' ? 2 : 1;
    return Array.from(full).slice(0, n).join('');
  }
  return LOCALES[loc.lang].days[fmt][wd];
}

/** Applique la casse demandée en respectant la langue (ß allemand, accents…). */
export function applyCase(s: string, c: TextCase, lang: Lang): string {
  const tag = lang;
  switch (c) {
    case 'upper':
      return s.toLocaleUpperCase(tag);
    case 'lower':
      return s.toLocaleLowerCase(tag);
    case 'title':
      return s.replace(/(^|[\s\-'’])(\p{L})/gu, (_m, p: string, ch: string) => p + ch.toLocaleUpperCase(tag));
    default:
      return s;
  }
}
