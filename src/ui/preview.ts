/**
 * Aperçu : dessine la même scène que celle envoyée à Photoshop, avec des éléments HTML positionnés
 * en absolu (pas de transform CSS ni de canvas texte, pour une compatibilité UXP maximale).
 * Les textes plus petits que ~4,5 px à l'écran sont représentés par des traits (lisibilité et
 * rapidité ; évite aussi la taille minimale de police imposée par certains moteurs de rendu).
 */
import type { Scene, SceneGroup, SceneNode } from '../layout/scene.ts';
import type { TextRole, TextStyle } from '../model/types.ts';
import { estimateWidth } from '../layout/layout.ts';
import { toCssColor } from '../ps/descriptors.ts';

export interface FontInfo {
  family: string;
  weight: string;
  style: string;
}

export type FontLookup = (postScript: string) => FontInfo;

/** Correspondance PostScript → CSS, à partir de la liste de polices de Photoshop si disponible. */
export function makeFontLookup(fonts: { postScriptName: string; family: string; style: string }[]): FontLookup {
  const map = new Map(fonts.map((f) => [f.postScriptName, f]));
  return (ps: string): FontInfo => {
    const f = map.get(ps);
    const styleName = (f?.style ?? ps.split('-')[1] ?? '').toLowerCase();
    const family = f?.family ?? ps.replace(/-.*$/, '').replace(/(PSMT|MT|PS)$/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
    return {
      family,
      weight: /black|heavy|extra ?bold|bold|semi ?bold|demi/.test(styleName) ? 'bold' : 'normal',
      style: /italic|oblique|\bit\b/.test(styleName) || /It$/.test(ps) ? 'italic' : 'normal',
    };
  };
}

const MIN_TEXT_PX = 4.5;

/** Dessine `scene` dans `page` à l'échelle `s` (px écran par px document). Renvoie le nombre d'éléments. */
export function drawScene(page: HTMLElement, scene: Scene, s: number, styles: Record<TextRole, TextStyle>, fonts: FontLookup, maxNodes = 8000, showTrim = true): number {
  while (page.firstChild) page.removeChild(page.firstChild);
  page.style.width = `${Math.round(scene.width * s)}px`;
  page.style.height = `${Math.round(scene.height * s)}px`;
  let count = 0;
  const draw = (n: SceneNode): void => {
    if (count > maxNodes) return;
    if (n.kind === 'group') {
      // Ordre du panneau Calques : premier = au-dessus → dessin en sens inverse.
      for (let i = n.children.length - 1; i >= 0; i--) draw(n.children[i]);
      return;
    }
    count++;
    if (n.kind === 'text') {
      const size = n.sizePx * s;
      const step = n.lineStep > 0 ? n.lineStep * s : size * 1.2;
      const color = (role: TextRole, c?: string): string => toCssColor(c ?? styles[role]?.color ?? n.style.color);
      if (size < MIN_TEXT_PX) {
        n.lines.forEach((l, i) => {
          if (!l.text) return;
          const w = Math.max(0.6, estimateWidth(l.text, size, n.style.tracking));
          const hgt = Math.max(0.5, size * 0.42);
          const x = n.align === 'left' ? n.x * s : n.align === 'right' ? n.x * s - w : n.x * s - w / 2;
          const bar = document.createElement('div');
          bar.className = 'pv-bar';
          bar.style.left = `${x}px`;
          bar.style.top = `${n.y * s + i * step - size * 0.56}px`;
          bar.style.width = `${w}px`;
          bar.style.height = `${hgt}px`;
          bar.style.backgroundColor = color(l.role, l.color);
          bar.style.opacity = String((n.style.opacity / 100) * 0.75);
          page.appendChild(bar);
        });
        return;
      }
      const f = fonts(n.style.font);
      const W = 4000;
      const el = document.createElement('div');
      el.className = 'pv-text';
      const left = n.align === 'left' ? n.x * s : n.align === 'right' ? n.x * s - W : n.x * s - W / 2;
      el.style.left = `${left}px`;
      el.style.top = `${n.y * s - step / 2 - 0.3465 * size}px`;
      el.style.width = `${W}px`;
      el.style.textAlign = n.align;
      el.style.fontFamily = `"${f.family}", Arial, sans-serif`;
      el.style.fontWeight = f.weight;
      el.style.fontStyle = f.style;
      el.style.fontSize = `${size}px`;
      el.style.lineHeight = `${step}px`;
      el.style.letterSpacing = `${(n.style.tracking / 1000) * size}px`;
      el.style.opacity = String(n.style.opacity / 100);
      n.lines.forEach((l) => {
        const line = document.createElement('div');
        line.style.height = `${step}px`;
        line.style.color = color(l.role, l.color);
        line.textContent = l.text || ' ';
        el.appendChild(line);
      });
      page.appendChild(el);
    } else {
      const el = document.createElement('div');
      el.className = 'pv-shape';
      el.style.left = `${n.x * s}px`;
      el.style.top = `${n.y * s}px`;
      el.style.width = `${Math.max(0.5, n.w * s)}px`;
      el.style.height = `${Math.max(0.5, n.h * s)}px`;
      el.style.backgroundColor = n.fill ? toCssColor(n.fill) : 'transparent';
      el.style.borderRadius = n.kind === 'ellipse' ? `${Math.max(n.w, n.h) * s}px` : `${n.radius * s}px`;
      if (n.stroke) el.style.border = `${Math.max(0.5, n.stroke.width * s)}px solid ${toCssColor(n.stroke.color)}`;
      el.style.opacity = String(n.opacity / 100);
      page.appendChild(el);
    }
  };
  draw(scene.root as SceneGroup);
  if (showTrim && (scene.trim.x > 0 || scene.trim.y > 0)) {
    const trim = document.createElement('div');
    trim.className = 'pv-trim';
    trim.style.left = `${scene.trim.x * s}px`;
    trim.style.top = `${scene.trim.y * s}px`;
    trim.style.width = `${scene.trim.w * s}px`;
    trim.style.height = `${scene.trim.h * s}px`;
    page.appendChild(trim);
  }
  return count;
}

/** Niveaux de zoom (100 % = un pixel du document par pixel d'écran, comme Photoshop). */
export const ZOOM_STEPS = [0.03, 0.05, 0.0625, 0.083, 0.1, 0.125, 0.167, 0.25, 0.333, 0.5, 0.667, 1, 1.5, 2];

export class Preview {
  readonly host: HTMLElement;
  readonly page: HTMLElement;
  /** 0 = ajuster à la zone. */
  zoom = 0;
  private scene: Scene | null = null;
  private styles: Record<TextRole, TextStyle> | null = null;
  private readonly fonts: FontLookup;
  onZoom?: (pct: number, fit: boolean) => void;

  constructor(host: HTMLElement, fonts: FontLookup) {
    this.host = host;
    this.fonts = fonts;
    this.page = document.createElement('div');
    this.page.className = 'pv-page';
    host.appendChild(this.page);
  }

  fitScale(scene: Scene): number {
    const w = Math.max(40, this.host.clientWidth - 30);
    const h = Math.max(40, this.host.clientHeight - 30);
    return Math.min(w / scene.width, h / scene.height);
  }

  currentScale(): number {
    return this.scene ? (this.zoom > 0 ? this.zoom : this.fitScale(this.scene)) : 1;
  }

  setZoom(z: number): void {
    this.zoom = z;
    this.redraw();
  }

  /** Zoom avant/arrière par paliers, à partir de l'échelle actuelle. */
  stepZoom(dir: 1 | -1): void {
    const cur = this.currentScale();
    const next = dir > 0 ? ZOOM_STEPS.find((z) => z > cur * 1.01) : [...ZOOM_STEPS].reverse().find((z) => z < cur * 0.99);
    this.setZoom(next ?? (dir > 0 ? ZOOM_STEPS[ZOOM_STEPS.length - 1] : ZOOM_STEPS[0]));
  }

  render(scene: Scene, styles: Record<TextRole, TextStyle>): void {
    this.scene = scene;
    this.styles = styles;
    this.redraw();
  }

  redraw(): void {
    if (!this.scene || !this.styles) return;
    const s = this.currentScale();
    drawScene(this.page, this.scene, s, this.styles, this.fonts);
    // Centrage calculé : jamais de contenu coupé, défilement possible quand on zoome.
    const pw = this.scene.width * s;
    const ph = this.scene.height * s;
    const fit = this.zoom === 0;
    this.host.style.overflow = fit ? 'hidden' : 'auto';
    this.page.style.marginLeft = `${Math.max(12, Math.floor((this.host.clientWidth - pw - 2) / 2))}px`;
    this.page.style.marginTop = `${Math.max(12, Math.floor((this.host.clientHeight - ph - 2) / 2))}px`;
    this.page.style.marginBottom = fit ? '0' : '12px';
    this.page.style.marginRight = fit ? '0' : '12px';
    this.onZoom?.(s * 100, this.zoom === 0);
  }
}
