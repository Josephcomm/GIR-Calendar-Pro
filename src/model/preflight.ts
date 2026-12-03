/**
 * Contrôle prépresse avant génération (fonction pure, testée).
 * - `error` : génération impossible ou résultat inutilisable → la génération est bloquée.
 * - `warn`  : risque d'impression → l'utilisateur doit confirmer.
 */
import type { CalendarConfig } from './types.ts';
import { mmToPx, pxToPt } from './units.ts';
import { buildAnnotations } from '../engine/events.ts';
import { buildScene, estimateWidth, paginate, CAP_RATIO } from '../layout/layout.ts';
import type { Scene, SceneGroup, SceneNode, SceneText } from '../layout/scene.ts';
import { decimal, locale, t } from '../i18n/i18n.ts';

export type IssueLevel = 'error' | 'warn';

export interface PreflightIssue {
  level: IssueLevel;
  code: string;
  message: string;
}

/** Dimension maximale d'un document Photoshop (px, par côté). */
export const PS_MAX_SIDE = 300000;
/** Au-delà, le format PSD ne suffit plus (PSB obligatoire). */
export const PSD_MAX_SIDE = 30000;
/** Taille de texte sous laquelle l'impression devient illisible (pt). */
export const MIN_READABLE_PT = 5;
export const MIN_TEXT_PT = 3;

function texts(n: SceneNode, out: SceneText[] = []): SceneText[] {
  if (n.kind === 'text') out.push(n);
  else if (n.kind === 'group') for (const c of n.children) texts(c, out);
  return out;
}

/** Boîte approximative d'un texte (px). */
function textBox(tpl: SceneText): { x0: number; x1: number; y0: number; y1: number } {
  const w = Math.max(...tpl.lines.map((l) => estimateWidth(l.text, tpl.sizePx, tpl.style.tracking)), 0);
  const x0 = tpl.align === 'left' ? tpl.x : tpl.align === 'right' ? tpl.x - w : tpl.x - w / 2;
  const cap = tpl.sizePx * CAP_RATIO;
  return { x0, x1: x0 + w, y0: tpl.y - cap, y1: tpl.y + tpl.lineStep * Math.max(0, tpl.lines.length - 1) + tpl.sizePx * 0.2 };
}

function checkScene(cfg: CalendarConfig, s: Scene, add: (level: IssueLevel, code: string, msg: string) => void): void {
  const m = s.metrics;
  if (m.areaW <= 2 || m.areaH <= 2) add('error', 'area', t('La zone utile est nulle : les marges (et le bloc année) occupent toute la page.'));
  if (m.minCellW <= 0 || m.minCellH <= 0) {
    add('error', 'cells', t('Cases de dimension nulle ou négative : réduisez les espacements entre cases, entre semaines ou entre mois, ou le nombre de mois par page.'));
    return;
  }
  const dateW = estimateWidth('28', m.dateSizePx, cfg.styles.date.tracking);
  if (dateW > m.minCellW * 0.98) add('warn', 'date-width', t('Les dates (« 28 ») sont plus larges que les cases ({0} px pour {1} px) : elles se chevaucheront.', { 0: Math.round(dateW), 1: Math.round(m.minCellW) }));
  if (m.dateSizePx * CAP_RATIO > m.minCellH * 0.98) add('warn', 'date-height', t('Les dates sont plus hautes que les cases : réduisez la taille des dates ou activez la taille automatique.'));
  // Textes : lisibilité et débordements
  const all = texts(s.root as SceneGroup).filter((tpl) => tpl.lines.some((l) => l.text.trim()));
  let minPt = Infinity;
  let minName = '';
  let outTrim = 0;
  let outSafe = 0;
  let outName = '';
  for (const tpl of all) {
    const pt = pxToPt(tpl.sizePx, s.dpi);
    if (pt < minPt) {
      minPt = pt;
      minName = tpl.name;
    }
    const b = textBox(tpl);
    if (b.x0 < s.trim.x - 1 || b.x1 > s.trim.x + s.trim.w + 1 || b.y0 < s.trim.y - 1 || b.y1 > s.trim.y + s.trim.h + 1) {
      outTrim++;
      outName = outName || tpl.name;
    } else if (b.x0 < s.safe.x || b.x1 > s.safe.x + s.safe.w || b.y0 < s.safe.y || b.y1 > s.safe.y + s.safe.h) outSafe++;
  }
  if (minPt < MIN_TEXT_PT) add('warn', 'text-tiny', t('Texte de {0} pt (« {1} ») : illisible une fois imprimé.', { 0: decimal(minPt.toFixed(1)), 1: minName }));
  else if (minPt < MIN_READABLE_PT) add('warn', 'text-small', t('Plus petit texte : {0} pt (« {1} ») — à vérifier sur épreuve.', { 0: decimal(minPt.toFixed(1)), 1: minName }));
  if (outTrim) add('warn', 'text-out', t('{0} texte(s) dépassent du format fini (ex. « {1} »).', { 0: outTrim, 1: outName }));
  if (outSafe) add('warn', 'text-safe', t('{0} texte(s) entrent dans la marge de sécurité de {1} mm (risque de coupe).', { 0: outSafe, 1: cfg.page.safeMargin }));
}

export function preflight(cfg: CalendarConfig): PreflightIssue[] {
  const issues: PreflightIssue[] = [];
  const seen = new Set<string>();
  const add = (level: IssueLevel, code: string, message: string): void => {
    if (seen.has(code)) return;
    seen.add(code);
    issues.push({ level, code, message });
  };
  const P = cfg.page;
  const L = cfg.layout;
  // Dimensions du document
  const extra = 2 * (P.bleed + (P.cropMarks ? 8 : 0));
  const wpx = mmToPx(P.width + extra, P.dpi);
  const hpx = mmToPx(P.height + extra, P.dpi);
  if (wpx > PS_MAX_SIDE || hpx > PS_MAX_SIDE) add('error', 'too-big', t('Document de {0} × {1} px : Photoshop est limité à {2} px par côté. Réduisez le format ou la résolution.', { 0: Math.round(wpx), 1: Math.round(hpx), 2: PS_MAX_SIDE.toLocaleString(locale()) }));
  else if (wpx > PSD_MAX_SIDE || hpx > PSD_MAX_SIDE) add('warn', 'psb', t('Document de {0} × {1} px : au-delà de 30 000 px, l\'enregistrement se fera en PSB (grand format), pas en PSD.', { 0: Math.round(wpx), 1: Math.round(hpx) }));
  const mpx = (wpx * hpx) / 1e6;
  if (mpx > 1000) add('warn', 'memory', t('Document de {0} mégapixels : génération et enregistrement très lourds en mémoire.', { 0: Math.round(mpx) }));
  if (P.dpi < 200 && (P.colorMode === 'cmyk' || P.bleed > 0)) add('warn', 'dpi', t('Résolution de {0} ppp : faible pour l’impression offset (300 ppp recommandés ; acceptable seulement pour un grand format vu de loin).', { 0: P.dpi }));
  // Marges
  if (P.marginLeft + P.marginRight >= P.width || P.marginTop + P.marginBottom >= P.height) {
    add('error', 'margins', t('Les marges sont plus grandes que la page.'));
  } else if (P.marginLeft + P.marginRight > P.width * 0.6 || P.marginTop + P.marginBottom > P.height * 0.6) {
    add('warn', 'margins-big', t('Les marges occupent plus de 60 % de la page.'));
  }
  if (P.cropMarks && P.bleed === 0) add('warn', 'bleed', t('Traits de coupe sans fond perdu : prévoyez au moins 2 à 3 mm de fond perdu.'));
  // Espacements
  const cw = P.width - P.marginLeft - P.marginRight;
  const ch = P.height - P.marginTop - P.marginBottom;
  if (L.kind !== 'linear' && ((L.cols - 1) * L.monthGapX > cw * 0.5 || (L.rows - 1) * L.monthGapY > ch * 0.5)) add('warn', 'gaps', t('Les espacements entre mois occupent plus de la moitié de la zone utile.'));
  if (issues.some((i) => i.level === 'error')) return issues;
  // Contrôle sur la mise en page réelle (toutes les pages, sans doublon de message)
  try {
    const ann = buildAnnotations(cfg);
    for (const p of paginate(cfg)) checkScene(cfg, buildScene(cfg, p, ann), add);
  } catch (e) {
    add('error', 'layout', t('Mise en page impossible : {0}', { 0: e instanceof Error ? e.message : String(e) }));
  }
  return issues;
}
