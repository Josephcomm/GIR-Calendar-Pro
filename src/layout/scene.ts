import type { HAlign, TextRole, TextStyle } from '../model/types.ts';

/**
 * Scène : description géométrique indépendante de Photoshop (coordonnées en pixels du document,
 * origine en haut à gauche). Les enfants d'un groupe sont listés dans l'ordre du panneau Calques
 * (premier = en haut de la pile).
 */
export interface SceneLine {
  text: string;
  role: TextRole;
  /** Couleur forcée (événement personnalisé). */
  color?: string;
}

export interface SceneText {
  kind: 'text';
  name: string;
  role: TextRole;
  style: TextStyle;
  lines: SceneLine[];
  /** Point d'ancrage : x selon l'alignement, y = ligne de base de la première ligne. */
  x: number;
  y: number;
  align: HAlign;
  sizePx: number;
  /** Pas entre deux lignes de base (px). 0 = ligne unique. */
  lineStep: number;
}

export interface SceneShape {
  kind: 'rect' | 'ellipse';
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
  fill?: string;
  stroke?: { color: string; width: number };
  opacity: number;
}

export interface SceneGroup {
  kind: 'group';
  name: string;
  children: SceneNode[];
}

export type SceneNode = SceneText | SceneShape | SceneGroup;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Scene {
  /** Taille totale du document (px), fonds perdus et zone de repères inclus. */
  width: number;
  height: number;
  dpi: number;
  /** Format fini (coupe). */
  trim: Rect;
  /** Zone de sécurité. */
  safe: Rect;
  /** Zone avec fonds perdus. */
  bleed: Rect;
  root: SceneGroup;
  /** Nom de fichier suggéré (sans extension). */
  fileName: string;
  /** Mois couverts (pour l'export). */
  months: { y: number; m: number }[];
  /** Mesures de contrôle (prépresse). */
  metrics: SceneMetrics;
}

export interface SceneMetrics {
  /** Plus petite case de date (px). Négative = espacements trop grands. */
  minCellW: number;
  minCellH: number;
  /** Taille des dates (px) dans la plus petite case. */
  dateSizePx: number;
  /** Zone utile (après marges et bloc année) en px. */
  areaW: number;
  areaH: number;
}

export function countNodes(n: SceneNode): { groups: number; texts: number; shapes: number } {
  if (n.kind === 'group') {
    const acc = { groups: 1, texts: 0, shapes: 0 };
    for (const c of n.children) {
      const r = countNodes(c);
      acc.groups += r.groups;
      acc.texts += r.texts;
      acc.shapes += r.shapes;
    }
    return acc;
  }
  return n.kind === 'text' ? { groups: 0, texts: 1, shapes: 0 } : { groups: 0, texts: 0, shapes: 1 };
}

/** Met à l'échelle et décale toute une scène (insertion dans une zone). */
export function transformNode(n: SceneNode, s: number, dx: number, dy: number): SceneNode {
  if (n.kind === 'group') return { ...n, children: n.children.map((c) => transformNode(c, s, dx, dy)) };
  if (n.kind === 'text') return { ...n, x: n.x * s + dx, y: n.y * s + dy, sizePx: n.sizePx * s, lineStep: n.lineStep * s };
  return {
    ...n,
    x: n.x * s + dx,
    y: n.y * s + dy,
    w: n.w * s,
    h: n.h * s,
    radius: n.radius * s,
    stroke: n.stroke ? { ...n.stroke, width: n.stroke.width * s } : undefined,
  };
}

/** Supprime les groupes vides (aucun calque inutile dans le document). */
export function pruneEmpty(g: SceneGroup): SceneGroup {
  const children: SceneNode[] = [];
  for (const c of g.children) {
    if (c.kind === 'group') {
      const p = pruneEmpty(c);
      if (p.children.length) children.push(p);
    } else if (c.kind === 'text') {
      if (c.lines.some((l) => l.text.trim() !== '')) children.push(c);
    } else children.push(c);
  }
  return { ...g, children };
}
