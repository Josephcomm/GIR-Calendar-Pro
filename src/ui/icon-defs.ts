/**
 * Icônes vectorielles du panneau (grille 16 × 16, trait 1,3).
 * Le build génère un fichier SVG par icône et par couleur dans dist/icons/ui/ :
 * UXP n'applique pas `currentColor` aux SVG chargés par <img>.
 */
export const ICON_COLORS = {
  m: '#9b9b9b', // neutre (les deux thèmes)
  d: '#e6e6e6', // texte fort, thème sombre
  l: '#262626', // texte fort, thème clair
  a: '#4b8fdf', // accent
  w: '#ffffff', // sur bouton d'accent
} as const;

export type IconColor = keyof typeof ICON_COLORS;

export const ICONS: Record<string, string> = {
  cal: '<rect x="2" y="3" width="12" height="11" rx="1.2"/><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3"/>',
  layout: '<rect x="2" y="2" width="5" height="5" rx=".6"/><rect x="9" y="2" width="5" height="5" rx=".6"/><rect x="2" y="9" width="5" height="5" rx=".6"/><rect x="9" y="9" width="5" height="5" rx=".6"/>',
  type: '<path d="M3 4.5V3h10v1.5M8 3v10M6 13h4"/>',
  color: '<path d="M8 2.2c2.6 3 4.2 5 4.2 7.1A4.2 4.2 0 0 1 3.8 9.3C3.8 7.2 5.4 5.2 8 2.2z"/>',
  templates: '<rect x="2" y="2" width="5.5" height="5.5" rx=".6"/><rect x="8.5" y="2" width="5.5" height="5.5" rx=".6"/><rect x="2" y="8.5" width="5.5" height="5.5" rx=".6"/><path d="M11.25 9v4.5M9 11.25h4.5"/>',
  events: '<rect x="2" y="3" width="12" height="11" rx="1.2"/><path d="M2 6.5h12M8 8.3l.9 1.7 1.9.3-1.4 1.3.3 1.9L8 12.6l-1.7.9.3-1.9-1.4-1.3 1.9-.3z"/>',
  export: '<path d="M8 2v8M5 7l3 3 3-3M3 11v2.5h10V11"/>',
  save: '<path d="M3 2.5h8l2.5 2.5v8.5H3z"/><path d="M5.5 2.5v3h4.5v-3M5.5 13.5v-4h5v4"/>',
  gear: '<circle cx="8" cy="8" r="2"/><path d="M8 1.8v1.7M8 12.5v1.7M1.8 8h1.7M12.5 8h1.7M3.6 3.6l1.2 1.2M11.2 11.2l1.2 1.2M3.6 12.4l1.2-1.2M11.2 4.8l1.2-1.2"/>',
  minus: '<path d="M4 8h8"/>',
  plus: '<path d="M4 8h8M8 4v8"/>',
  fit: '<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/>',
  expand: '<path d="M9.5 2.5h4v4M13.5 2.5L9 7M6.5 13.5h-4v-4M2.5 13.5L7 9"/>',
  collapse: '<path d="M13.5 6.5h-4v-4M9.5 6.5L14 2M2.5 9.5h4v4M6.5 9.5L2 14"/>',
  left: '<path d="M10 3.5L5.5 8l4.5 4.5"/>',
  right: '<path d="M6 3.5L10.5 8 6 12.5"/>',
  down: '<path d="M3.5 6L8 10.5 12.5 6"/>',
  portrait: '<rect x="4.5" y="2" width="7" height="12" rx="1"/>',
  landscape: '<rect x="2" y="4.5" width="12" height="7" rx="1"/>',
  square: '<rect x="3" y="3" width="10" height="10" rx="1"/>',
  grid: '<rect x="2" y="2.5" width="12" height="11" rx="1"/><path d="M2 6h12M2 9.5h12M6 6v7.5M10 6v7.5"/>',
  list: '<path d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.5M2.5 8h.5M2.5 12h.5"/>',
  linear: '<path d="M2 5h12M2 8h12M2 11h12"/>',
  search: '<circle cx="7" cy="7" r="4.2"/><path d="M10.2 10.2L13.5 13.5"/>',
  star: '<path d="M8 2.2l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4L2.2 6.5l4-.6z"/>',
  starFill: '<path d="M8 2.2l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4L2.2 6.5l4-.6z" fill="#e0b341" stroke="#e0b341"/>',
  size: '<path d="M2.5 5V3.5h7V5M6 3.5v9M4.5 12.5h3M10 8.5v-1h4.5v1M12.25 7.5v5M11.25 12.5h2"/>',
  tracking: '<path d="M4.5 3L2 11M4.5 3L7 11M2.8 8.5h3.4M9.5 7.5h5M9.5 7.5l1.3-1.3M9.5 7.5l1.3 1.3M14.5 7.5l-1.3-1.3M14.5 7.5l-1.3 1.3"/>',
  leading: '<path d="M7 4h7M7 8h7M7 12h7M3 3v10M2 4.3L3 3l1 1.3M2 11.7L3 13l1-1.3"/>',
  opacity: '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11M8 4.5h3.5M8 7h5M8 9.5h4.8M8 12h3"/>',
  alignL: '<path d="M2.5 4h11M2.5 7h7M2.5 10h11M2.5 13h7"/>',
  alignC: '<path d="M2.5 4h11M4.5 7h7M2.5 10h11M4.5 13h7"/>',
  alignR: '<path d="M2.5 4h11M6.5 7h7M2.5 10h11M6.5 13h7"/>',
  vTop: '<path d="M2.5 2.5h11M8 5v8.5M5.5 7.5L8 5l2.5 2.5"/>',
  vMid: '<path d="M2.5 8h11M8 2v3.5M8 10.5V14M6 4l2 1.5L10 4M6 12l2-1.5 2 1.5"/>',
  vBot: '<path d="M2.5 13.5h11M8 2.5V11M5.5 8.5L8 11l2.5-2.5"/>',
  trash: '<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.7 9h5.6l.7-9"/>',
  upload: '<path d="M8 11V3M5 6l3-3 3 3M3 11v2.5h10V11"/>',
  folder: '<path d="M2 4.5V12.5h12V5.5H7.5L6 4H2z"/>',
  check: '<path d="M3 8.5l3 3 7-7"/>',
  close: '<path d="M4 4l8 8M12 4l-8 8"/>',
  refresh: '<path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3"/>',
  info: '<circle cx="8" cy="8" r="6"/><path d="M8 7.2v4M8 5h.01"/>',
  warn: '<path d="M8 2.5l6 10.5H2z"/><path d="M8 6.5v3.2M8 11.4h.01"/>',
  doc: '<path d="M4 2h5.5L12 4.5V14H4z"/><path d="M9.5 2v2.5H12"/>',
  selection: '<path d="M2.5 4.5v-2h2M7 2.5h2M11.5 2.5h2v2M13.5 7v2M13.5 11.5v2h-2M9 13.5H7M4.5 13.5h-2v-2M2.5 9V7"/>',
  layers: '<path d="M8 2.5L14 5.5 8 8.5 2 5.5z"/><path d="M2 8.5l6 3 6-3M2 11.5l6 3 6-3"/>',
  moon: '<path d="M12.5 10A5.5 5.5 0 0 1 6 3.5a5.5 5.5 0 1 0 6.5 6.5z"/>',
  flag: '<path d="M3 14V2M3 2.5h8l-1.5 3 1.5 3H3"/>',
  undo: '<path d="M5 6.5H10.5a3 3 0 0 1 0 6H6M5 6.5L7.5 4M5 6.5L7.5 9"/>',
  redo: '<path d="M11 6.5H5.5a3 3 0 0 0 0 6H10M11 6.5L8.5 4M11 6.5L8.5 9"/>',
  history: '<path d="M2.8 8a5.2 5.2 0 1 0 1.5-3.7M2.5 2.8v2.5H5M8 5.2V8l2 1.5"/>',
  textSize: '<path d="M1.5 12.5L4.5 4l3 8.5M2.6 9.5h3.8M9.5 12.5l2.2-6 2.3 6M10.2 10.5h3"/>',
  mark: '<rect x="2" y="3" width="12" height="11" rx="1.2"/><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3"/>',
};

export function iconSvg(name: string, color: string): string {
  const body = ICONS[name] ?? '';
  // Attributs posés sur CHAQUE forme : le moteur SVG d'UXP ne fait pas hériter fill/stroke
  // depuis la balise <svg> (sinon les formes sont remplies en noir).
  const styled = body.replace(/<(path|rect|circle|ellipse|line|polyline|polygon)(\s[^>]*?)(\/?)>/g, (_m, tag: string, attrs: string, close: string) => {
    const hasFill = /\sfill=/.test(attrs);
    const hasStroke = /\sstroke=/.test(attrs);
    const extra = `${hasFill ? '' : ' fill="none"'}${hasStroke ? '' : ` stroke="${color}"`} stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"`;
    return `<${tag}${attrs}${extra}${close}>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">${styled}</svg>`;
}
