import type { DisplayUnit, Orientation, PageConfig, PaperFormat } from './types.ts';

/** Formats ISO 216 (mm, portrait). */
export const PAPER_SIZES: Record<Exclude<PaperFormat, 'custom'>, [number, number]> = {
  A6: [105, 148],
  A5: [148, 210],
  A4: [210, 297],
  A3: [297, 420],
  A2: [420, 594],
  A1: [594, 841],
  A0: [841, 1189],
};

export const MM_PER_INCH = 25.4;

export function mmToPx(mm: number, dpi: number): number {
  return (mm * dpi) / MM_PER_INCH;
}
export function pxToMm(px: number, dpi: number): number {
  return (px * MM_PER_INCH) / dpi;
}
export function ptToPx(pt: number, dpi: number): number {
  return (pt * dpi) / 72;
}
export function pxToPt(px: number, dpi: number): number {
  return (px * 72) / dpi;
}

/** Convertit des mm vers l'unité d'affichage. */
export function fromMm(mm: number, unit: DisplayUnit, dpi: number): number {
  switch (unit) {
    case 'mm':
      return mm;
    case 'cm':
      return mm / 10;
    case 'in':
      return mm / MM_PER_INCH;
    case 'px':
      return mmToPx(mm, dpi);
  }
}
export function toMm(v: number, unit: DisplayUnit, dpi: number): number {
  switch (unit) {
    case 'mm':
      return v;
    case 'cm':
      return v * 10;
    case 'in':
      return v * MM_PER_INCH;
    case 'px':
      return pxToMm(v, dpi);
  }
}

/** Dimensions (mm) d'un format pour une orientation. Carré = petit côté. */
export function formatSize(format: PaperFormat, orientation: Orientation, custom: [number, number]): [number, number] {
  const [w, h] = format === 'custom' ? custom : PAPER_SIZES[format];
  const short = Math.min(w, h);
  const long = Math.max(w, h);
  if (orientation === 'square') return [short, short];
  return orientation === 'landscape' ? [long, short] : [short, long];
}

export function applyFormat(page: PageConfig): void {
  if (page.format === 'custom') return;
  const [w, h] = formatSize(page.format, page.orientation, [page.width, page.height]);
  page.width = w;
  page.height = h;
}
