import type { CalendarConfig, HAlign, TextRole, TextStyle, VAlign } from '../model/types.ts';
import { buildMonthGrid, daysInMonth, monthAt, weekday, ymdKey, type DayCell } from '../engine/dates.ts';
import { applyCase, dayName, monthName, LOCALES } from '../engine/locales.ts';
import type { DayAnnotations } from '../engine/events.ts';
import { mmToPx, ptToPx } from '../model/units.ts';
import { pruneEmpty, type Rect, type Scene, type SceneGroup, type SceneLine, type SceneNode, type SceneShape, type SceneText } from './scene.ts';

/* ------------------------------------------------------------------ */
/* Métriques typographiques approximatives                             */
/* ------------------------------------------------------------------ */

/**
 * Largeur estimée d'un texte (en px). Sert uniquement à l'ajustement automatique de taille et au
 * placement des marqueurs ; l'alignement des chiffres, lui, repose sur l'alignement de paragraphe de
 * Photoshop (ancrage gauche/centre/droite exact), donc indépendant de la chasse des chiffres.
 */
export function estimateWidth(text: string, sizePx: number, trackingMils = 0): number {
  let w = 0;
  let n = 0;
  for (const ch of text) {
    n++;
    if (/[0-9]/.test(ch)) w += 0.556;
    else if (ch === ' ') w += 0.278;
    else if (/[iljI.,:;'’|!]/.test(ch)) w += 0.28;
    else if (/[mwMW]/.test(ch)) w += 0.85;
    else if (/[A-ZÀ-ÖØ-Þ]/.test(ch)) w += 0.69;
    else w += 0.53;
  }
  return w * sizePx + (trackingMils / 1000) * sizePx * Math.max(0, n - 1);
}

/** Hauteur de capitale approximative (rapport moyen des polices courantes). */
export const CAP_RATIO = 0.71;

/** Taille (px) d'un texte : taille du style, réduite si `autoSize` pour tenir dans maxW × maxH. */
export function fitSize(text: string, style: TextStyle, dpi: number, maxW: number, maxH: number): number {
  const base = ptToPx(style.size, dpi);
  if (!style.autoSize) return base;
  let s = base;
  const w = estimateWidth(text, s, style.tracking);
  if (w > maxW && w > 0) s *= maxW / w;
  if (s * CAP_RATIO > maxH) s = maxH / CAP_RATIO;
  return Math.max(0.5, s);
}

function anchorIn(cell: Rect, align: HAlign, valign: VAlign, pad: number, sizePx: number): { x: number; y: number } {
  const cap = sizePx * CAP_RATIO;
  const x = align === 'left' ? cell.x + pad : align === 'right' ? cell.x + cell.w - pad : cell.x + cell.w / 2;
  const y = valign === 'top' ? cell.y + pad + cap : valign === 'bottom' ? cell.y + cell.h - pad : cell.y + cell.h / 2 + cap / 2;
  return { x, y };
}

function inset(r: Rect, d: number): Rect {
  return { x: r.x + d, y: r.y + d, w: Math.max(0, r.w - 2 * d), h: Math.max(0, r.h - 2 * d) };
}

/* ------------------------------------------------------------------ */
/* Pagination                                                          */
/* ------------------------------------------------------------------ */

export interface PageSpec {
  index: number;
  /** Décalages (en mois) depuis le mois de départ. */
  monthOffsets: number[];
  side?: 'recto' | 'verso';
}

export function paginate(cfg: CalendarConfig): PageSpec[] {
  const total = cfg.period.monthCount;
  const per = cfg.page.monthsPerPage > 0 ? cfg.page.monthsPerPage : total;
  const pages: PageSpec[] = [];
  for (let i = 0, p = 0; i < total; i += per, p++) {
    const offs = Array.from({ length: Math.min(per, total - i) }, (_, k) => i + k);
    if (cfg.generation.duplex) {
      pages.push({ index: p, monthOffsets: offs, side: 'recto' }, { index: p, monthOffsets: offs, side: 'verso' });
    } else pages.push({ index: p, monthOffsets: offs });
  }
  return pages;
}

/* ------------------------------------------------------------------ */
/* Construction                                                        */
/* ------------------------------------------------------------------ */

const GROUP = {
  year: 'ANNÉE',
  title: 'Titre',
  dayNames: 'Jours de la semaine',
  weekNumbers: 'Numéros de semaine',
  dates: 'Dates',
  date: 'Jours ordinaires',
  saturday: 'Samedis',
  sunday: 'Dimanches',
  holiday: 'Jours fériés',
  adjacent: 'Jours adjacents',
  events: 'Événements',
  notes: 'Notes',
  borders: 'Bordures',
  background: 'Arrière-plan',
  separators: 'Séparateurs',
  cropMarks: 'Traits de coupe',
  pageBg: 'Fond de page',
} as const;

const ROLE_GROUP: Record<'date' | 'saturday' | 'sunday' | 'holiday' | 'adjacent', string> = {
  date: GROUP.date,
  saturday: GROUP.saturday,
  sunday: GROUP.sunday,
  holiday: GROUP.holiday,
  adjacent: GROUP.adjacent,
};

const group = (name: string, children: SceneNode[]): SceneGroup => ({ kind: 'group', name, children });

class Builder {
  /** Mesures relevées pendant la mise en page (contrôle prépresse). */
  minCellW = Infinity;
  minCellH = Infinity;
  dateSizePx = Infinity;
  note(cellW: number, cellH: number, dateSize: number): void {
    if (cellW < this.minCellW || (cellW === this.minCellW && cellH < this.minCellH)) {
      this.minCellW = cellW;
      this.dateSizePx = dateSize;
    }
    this.minCellH = Math.min(this.minCellH, cellH);
  }
  readonly cfg: CalendarConfig;
  readonly ann: Map<string, DayAnnotations>;
  readonly dpi: number;
  constructor(cfg: CalendarConfig, ann: Map<string, DayAnnotations>) {
    this.cfg = cfg;
    this.ann = ann;
    this.dpi = cfg.page.dpi;
  }
  px(mm: number): number {
    return mmToPx(mm, this.dpi);
  }
  style(role: TextRole): TextStyle {
    return this.cfg.styles[role];
  }
  cased(role: TextRole, s: string): string {
    return applyCase(s, this.style(role).textCase, this.cfg.locale.lang);
  }
  text(name: string, role: TextRole, lines: SceneLine[], x: number, y: number, sizePx: number, align: HAlign, lineStep = 0): SceneText {
    return { kind: 'text', name, role, style: this.style(role), lines, x, y, align, sizePx, lineStep };
  }
  /** Texte d'une ligne centré verticalement dans une zone, aligné selon `align`. */
  textInBox(name: string, role: TextRole, content: string, box: Rect, align: HAlign, valign: VAlign = 'middle', padRatio = 0.04): SceneText {
    const t = this.cased(role, content);
    const pad = box.w * padRatio;
    const size = fitSize(t, this.style(role), this.dpi, box.w - 2 * pad, box.h * 0.8);
    const a = anchorIn(box, align, valign, pad, size);
    return this.text(name, role, [{ text: t, role }], a.x, a.y, size, align);
  }
  rect(name: string, r: Rect, fill?: string, stroke?: { color: string; width: number }, radius = 0, opacity = 100): SceneShape {
    return { kind: 'rect', name, x: r.x, y: r.y, w: r.w, h: r.h, radius, fill, stroke, opacity };
  }
  ellipse(name: string, r: Rect, fill?: string, stroke?: { color: string; width: number }): SceneShape {
    return { kind: 'ellipse', name, x: r.x, y: r.y, w: r.w, h: r.h, radius: 0, fill, stroke, opacity: 100 };
  }

  dateRole(c: { y: number; m: number; d: number; weekday: number; adjacent: boolean }): 'date' | 'saturday' | 'sunday' | 'holiday' | 'adjacent' {
    if (c.adjacent) return 'adjacent';
    const a = this.ann.get(ymdKey(c));
    if (a && a.holidays.length) return 'holiday';
    if (this.cfg.display.weekendHighlight) {
      if (c.weekday === 6) return 'saturday';
      if (c.weekday === 0) return 'sunday';
    }
    return 'date';
  }

  eventLabel(key: string): { text: string; color?: string } | null {
    const a = this.ann.get(key);
    if (!a) return null;
    const names = [...a.holidays.map((h) => h.name + (h.needsConfirmation ? '*' : '')), ...a.events.map((e) => e.name)];
    if (!names.length) return null;
    return { text: names.join(' · '), color: a.events.find((e) => e.color)?.color };
  }

  /** Marqueur (cercle/encadré) autour d'un numéro. */
  marker(kind: 'holidayMarker' | 'eventMarker', name: string, ax: number, ay: number, align: HAlign, sizePx: number, label: string): SceneShape {
    const g = this.cfg.graphics[kind];
    const tw = estimateWidth(label, sizePx);
    const cx = align === 'left' ? ax + tw / 2 : align === 'right' ? ax - tw / 2 : ax;
    const cap = sizePx * CAP_RATIO;
    const cy = ay - cap / 2;
    const r = Math.max(tw, cap) / 2 + sizePx * 0.35;
    const box = { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r };
    const fill = g.filled ? g.color : undefined;
    const stroke = g.filled ? undefined : { color: g.color, width: Math.max(1, this.px(g.width)) };
    return g.shape === 'circle' ? this.ellipse(name, box, fill, stroke) : this.rect(name, box, fill, stroke, this.px(this.cfg.graphics.cornerRadius));
  }

  moonShapes(phase: string, cell: Rect, pad: number): SceneShape[] {
    const d = Math.min(cell.w, cell.h) * 0.16;
    const x = cell.x + cell.w - pad - d;
    const y = cell.y + pad;
    const color = this.style('weekNumber').color;
    const stroke = { color, width: Math.max(1, d * 0.08) };
    const disc = { x, y, w: d, h: d };
    const name = `Lune — ${LOCALES[this.cfg.locale.lang].moon[phase as 'full']}`;
    if (phase === 'new') return [this.ellipse(name, disc, color)];
    if (phase === 'full') return [this.ellipse(name, disc, undefined, stroke)];
    // Quartiers : contour + demi-disque approximé par une ellipse du côté éclairé (convention hémisphère nord).
    const cxLit = phase === 'firstQuarter' ? x + d * 0.62 : x + d * 0.38;
    const lit = { x: cxLit - d * 0.25, y: y + d * 0.06, w: d * 0.5, h: d * 0.88 };
    return [this.ellipse(name, lit, color), this.ellipse(`${name} (contour)`, disc, undefined, stroke)];
  }

  monthTitle(y: number, m: number): string {
    const name = monthName(this.cfg.locale, m);
    const first = monthAt(this.cfg.period.startYear, this.cfg.period.startMonth, 0);
    const last = monthAt(this.cfg.period.startYear, this.cfg.period.startMonth, this.cfg.period.monthCount - 1);
    const multi = first.y !== last.y;
    return this.cfg.display.yearInMonthTitle || (multi && !this.cfg.display.year) ? `${name} ${y}` : name;
  }

  monthGroupName(y: number, m: number, multiYear: boolean): string {
    const n = String(m + 1).padStart(2, '0');
    const label = applyCase(monthName(this.cfg.locale, m), 'upper', this.cfg.locale.lang);
    return multiYear ? `${y}-${n} — ${label}` : `${n} — ${label}`;
  }

  /* ---------------- Mois en grille ---------------- */

  gridMonth(y: number, m: number, box: Rect, groupName: string): SceneGroup {
    const { layout: L, display: D, graphics: G, generation } = this.cfg;
    const mode = generation.mode;
    const inner = inset(box, this.px(L.monthPadding));
    const grid = buildMonthGrid(y, m, this.cfg.locale.firstDayOfWeek, L.uniformSixWeeks);

    // Découpage vertical / horizontal
    let body = inner;
    let titleArea: Rect | null = null;
    if (D.monthNames && L.titleHeight > 0) {
      if (L.titlePosition === 'left') {
        const tw = inner.w * (L.titleHeight / 100);
        titleArea = { x: inner.x, y: inner.y, w: tw, h: inner.h };
        body = { x: inner.x + tw, y: inner.y, w: inner.w - tw, h: inner.h };
      } else {
        const th = inner.h * (L.titleHeight / 100);
        if (L.titlePosition === 'bottom') {
          titleArea = { x: inner.x, y: inner.y + inner.h - th, w: inner.w, h: th };
          body = { x: inner.x, y: inner.y, w: inner.w, h: inner.h - th };
        } else {
          titleArea = { x: inner.x, y: inner.y, w: inner.w, h: th };
          body = { x: inner.x, y: inner.y + th, w: inner.w, h: inner.h - th };
        }
      }
    }
    let notesArea: Rect | null = null;
    if (L.notesHeight > 0) {
      const nh = inner.h * (L.notesHeight / 100);
      notesArea = { x: body.x, y: body.y + body.h - nh, w: body.w, h: nh };
      body = { ...body, h: body.h - nh };
    }
    let dayNamesArea: Rect | null = null;
    if (D.dayNames && L.dayNamesHeight > 0) {
      const dh = inner.h * (L.dayNamesHeight / 100);
      dayNamesArea = { x: body.x, y: body.y, w: body.w, h: dh };
      body = { x: body.x, y: body.y + dh, w: body.w, h: body.h - dh };
    }
    let weekArea: Rect | null = null;
    if (D.weekNumbers) {
      const ww = body.w * 0.085;
      weekArea = { x: body.x, y: body.y, w: ww, h: body.h };
      body = { x: body.x + ww, y: body.y, w: body.w - ww, h: body.h };
      if (dayNamesArea) dayNamesArea = { ...dayNamesArea, x: dayNamesArea.x + ww, w: dayNamesArea.w - ww };
    }

    const gapX = this.px(L.cellGapX);
    const gapY = this.px(L.cellGapY);
    const wGap = this.px(L.weekGap);
    let cellW = (body.w - 6 * gapX) / 7;
    let cellH = (body.h - (grid.rows - 1) * (gapY + wGap)) / grid.rows;
    let gx = body.x;
    const gy = body.y;
    if (L.squareCells) {
      const s = Math.min(cellW, cellH);
      gx += (body.w - (7 * s + 6 * gapX)) / 2;
      cellW = cellH = s;
    }
    const gridW = 7 * cellW + 6 * gapX;
    const gridH = grid.rows * cellH + (grid.rows - 1) * (gapY + wGap);
    const pitchY = cellH + gapY + wGap;
    const cellRect = (r: number, c: number): Rect => ({ x: gx + c * (cellW + gapX), y: gy + r * pitchY, w: cellW, h: cellH });
    const pad = this.px(L.cellPadding);
    const radius = this.px(G.cornerRadius);

    // Taille des dates (commune pour un alignement homogène des lignes de base)
    const dateBoxH = D.eventNames ? cellH * 0.55 : cellH * 0.7;
    const dateSize = fitSize('28', this.style('date'), this.dpi, cellW * 0.8 - 2 * pad, dateBoxH - pad);
    this.note(cellW, cellH, dateSize);
    const roleSize = (role: TextRole): number =>
      role === 'date' ? dateSize : Math.min(fitSize('28', this.style(role), this.dpi, cellW * 0.8 - 2 * pad, dateBoxH - pad), dateSize * 1.6);
    const valign: VAlign = D.eventNames && L.numberVAlign === 'middle' ? 'top' : L.numberVAlign;

    const out: SceneNode[] = [];

    // --- Titre
    if (titleArea) {
      out.push(group(GROUP.title, [this.textInBox('Nom du mois', 'monthName', this.monthTitle(y, m), titleArea, L.titleAlign)]));
    }

    // --- Noms des jours
    if (dayNamesArea) {
      const nodes: SceneNode[] = [];
      const st = this.style('dayName');
      const longest = Array.from({ length: 7 }, (_, c) => this.cased('dayName', dayName(this.cfg.locale, (this.cfg.locale.firstDayOfWeek + c) % 7)))
        .reduce((a, b) => (estimateWidth(b, 10) > estimateWidth(a, 10) ? b : a), '');
      const size = fitSize(longest, st, this.dpi, cellW * 0.92, dayNamesArea.h * 0.7);
      for (let c = 0; c < 7; c++) {
        const wd = (this.cfg.locale.firstDayOfWeek + c) % 7;
        const t = this.cased('dayName', dayName(this.cfg.locale, wd));
        const cell = { x: gx + c * (cellW + gapX), y: dayNamesArea.y, w: cellW, h: dayNamesArea.h };
        const align = st.align;
        const a = anchorIn(cell, align, 'middle', pad, size);
        const role: TextRole = 'dayName';
        nodes.push(this.text(dayName(this.cfg.locale, wd, 'full'), role, [{ text: t, role }], a.x, a.y, size, align));
      }
      out.push(group(GROUP.dayNames, nodes));
    }

    // --- Numéros de semaine
    if (weekArea) {
      const st = this.style('weekNumber');
      const size = fitSize(`${D.weekPrefix}53`, st, this.dpi, weekArea.w * 0.9, cellH * 0.5);
      const lines = grid.weekNumbers.map((w) => ({ text: `${D.weekPrefix}${w}`, role: 'weekNumber' as TextRole }));
      const col = { x: weekArea.x, y: gy, w: weekArea.w, h: cellH };
      const a = anchorIn(col, 'center', valign, pad, size);
      if (mode === 'detailed') {
        out.push(group(GROUP.weekNumbers, lines.map((l, r) => this.text(l.text, 'weekNumber', [l], a.x, a.y + r * pitchY, size, 'center'))));
      } else {
        out.push(group(GROUP.weekNumbers, [this.text('Semaines', 'weekNumber', lines, a.x, a.y, size, 'center', pitchY)]));
      }
    }

    // --- Dates
    const visible = (c: DayCell): boolean => !c.adjacent || D.adjacentDays;
    const dateNodes: SceneNode[] = [];
    const numAlign = L.numberAlign;
    if (mode === 'detailed') {
      const byRole = new Map<string, SceneNode[]>();
      for (const c of grid.cells) {
        if (!visible(c)) continue;
        const role = this.dateRole(c);
        const size = roleSize(role);
        const a = anchorIn(cellRect(c.row, c.col), numAlign, valign, pad, dateSize);
        const label = String(c.d);
        const list = byRole.get(role) ?? [];
        list.push(this.text(c.adjacent ? `${label} (adj.)` : label.padStart(2, '0'), role, [{ text: label, role }], a.x, a.y, size, numAlign));
        byRole.set(role, list);
      }
      for (const role of ['holiday', 'sunday', 'saturday', 'date', 'adjacent'] as const) {
        const list = byRole.get(role);
        if (list) dateNodes.push(group(ROLE_GROUP[role], list));
      }
    } else {
      // Une colonne de texte par jour de semaine, interligne fixe = pas des semaines : alignement exact.
      const colNode = (c: number, filter: (role: string) => boolean, role: TextRole, name: string): SceneText | null => {
        const lines: SceneLine[] = [];
        for (let r = 0; r < grid.rows; r++) {
          const cell = grid.cells[r * 7 + c];
          const rr = this.dateRole(cell);
          lines.push(visible(cell) && filter(rr) ? { text: String(cell.d), role: rr } : { text: '', role });
        }
        while (lines.length && lines[lines.length - 1].text === '') lines.pop();
        if (!lines.some((l) => l.text)) return null;
        const a = anchorIn(cellRect(0, c), numAlign, valign, pad, dateSize);
        return this.text(name, role, lines, a.x, a.y, mode === 'fast' ? dateSize : roleSize(role), numAlign, pitchY);
      };
      const colName = (c: number): string => dayName(this.cfg.locale, (this.cfg.locale.firstDayOfWeek + c) % 7, 'full');
      if (mode === 'fast') {
        for (let c = 0; c < 7; c++) {
          const n = colNode(c, () => true, 'date', colName(c));
          if (n) dateNodes.push(n);
        }
      } else {
        for (const role of ['holiday', 'sunday', 'saturday', 'date', 'adjacent'] as const) {
          const nodes: SceneNode[] = [];
          if (role === 'holiday') {
            for (const c of grid.cells) {
              if (!visible(c) || this.dateRole(c) !== 'holiday') continue;
              const a = anchorIn(cellRect(c.row, c.col), numAlign, valign, pad, dateSize);
              const name = this.ann.get(ymdKey(c))?.holidays[0]?.name ?? '';
              nodes.push(this.text(`${c.d} — ${name}`, 'holiday', [{ text: String(c.d), role: 'holiday' }], a.x, a.y, roleSize('holiday'), numAlign));
            }
          } else {
            for (let c = 0; c < 7; c++) {
              const n = colNode(c, (r) => r === role, role, colName(c));
              if (n) nodes.push(n);
            }
          }
          if (nodes.length) dateNodes.push(group(ROLE_GROUP[role], nodes));
        }
      }
    }
    out.push(group(GROUP.dates, dateNodes));

    // --- Événements : noms, marqueurs, lune
    const evNodes: SceneNode[] = [];
    for (const c of grid.cells) {
      if (c.adjacent) continue;
      const key = ymdKey(c);
      const a = this.ann.get(key);
      if (!a) continue;
      const rect = cellRect(c.row, c.col);
      const anchor = anchorIn(rect, numAlign, valign, pad, dateSize);
      if (a.holidays.length && G.holidayMarker.enabled) evNodes.push(this.marker('holidayMarker', `Marqueur ${c.d}`, anchor.x, anchor.y, numAlign, dateSize, String(c.d)));
      else if (a.events.length && G.eventMarker.enabled) evNodes.push(this.marker('eventMarker', `Marqueur ${c.d}`, anchor.x, anchor.y, numAlign, dateSize, String(c.d)));
      if (D.eventNames) {
        const lab = this.eventLabel(key);
        if (lab) {
          const area = { x: rect.x, y: rect.y + rect.h * 0.6, w: rect.w, h: rect.h * 0.4 };
          const node = this.textInBox(`Événement ${c.d}`, 'eventName', lab.text, area, numAlign, 'middle', 0.06);
          if (lab.color) node.lines = node.lines.map((l) => ({ ...l, color: lab.color }));
          evNodes.push(node);
        }
      }
      if (D.moonPhases && a.moon) evNodes.push(...this.moonShapes(a.moon, rect, pad));
    }
    if (evNodes.length) out.push(group(GROUP.events, evNodes));

    // --- Notes
    if (notesArea && G.notesLines.enabled && L.notesLines > 0) {
      const step = notesArea.h / L.notesLines;
      const lw = Math.max(1, this.px(G.notesLines.width));
      const lines: SceneNode[] = [];
      for (let i = 1; i <= L.notesLines; i++) lines.push(this.rect(`Ligne ${i}`, { x: notesArea.x, y: notesArea.y + i * step - lw, w: notesArea.w, h: lw }, G.notesLines.color));
      out.push(group(GROUP.notes, lines));
    }

    // --- Bordures
    const borders: SceneNode[] = [];
    if (G.borderH.enabled) {
      const w = Math.max(1, this.px(G.borderH.width));
      for (let r = 0; r <= grid.rows; r++) {
        const yy = r === grid.rows ? gy + gridH : gy + r * pitchY - (r ? (gapY + wGap) / 2 : 0);
        borders.push(this.rect(`Ligne H${r}`, { x: gx, y: yy - w / 2, w: gridW, h: w }, G.borderH.color));
      }
    }
    if (G.borderV.enabled) {
      const w = Math.max(1, this.px(G.borderV.width));
      const top = dayNamesArea ? dayNamesArea.y : gy;
      for (let c = 0; c <= 7; c++) {
        const xx = c === 7 ? gx + gridW : gx + c * (cellW + gapX) - (c ? gapX / 2 : 0);
        borders.push(this.rect(`Ligne V${c}`, { x: xx - w / 2, y: top, w, h: gy + gridH - top }, G.borderV.color));
      }
    }
    if (G.cellOutline.enabled) {
      const w = Math.max(1, this.px(G.cellOutline.width));
      for (const c of grid.cells) {
        if (!visible(c) && !L.uniformSixWeeks) continue;
        borders.push(this.rect(`Case ${c.row + 1}.${c.col + 1}`, cellRect(c.row, c.col), undefined, { color: G.cellOutline.color, width: w }, radius));
      }
    }
    if (borders.length) out.push(group(GROUP.borders, borders));

    // --- Arrière-plan
    const bg: SceneNode[] = [];
    if (titleArea && (G.titleBand.enabled || L.titlePosition === 'band')) bg.push(this.rect('Bande titre', titleArea, G.titleBand.color, undefined, radius));
    if (dayNamesArea && G.dayNamesBand.enabled) bg.push(this.rect('Bande jours', { ...dayNamesArea, x: gx, w: gridW }, G.dayNamesBand.color, undefined, radius));
    if (D.weekendHighlight && G.weekendBackground.enabled) {
      for (let c = 0; c < 7; c++) {
        const wd = (this.cfg.locale.firstDayOfWeek + c) % 7;
        if (wd !== 0 && wd !== 6) continue;
        if (gapY === 0 && wGap === 0 && radius === 0) {
          bg.push(this.rect(`Week-end ${dayName(this.cfg.locale, wd, 'full')}`, { x: gx + c * (cellW + gapX), y: gy, w: cellW, h: gridH }, G.weekendBackground.color));
        } else {
          for (let r = 0; r < grid.rows; r++) {
            const cell = grid.cells[r * 7 + c];
            if (!visible(cell)) continue;
            bg.push(this.rect(`Week-end ${r + 1}.${c + 1}`, cellRect(r, c), G.weekendBackground.color, undefined, radius));
          }
        }
      }
    }
    if (G.alternateWeeks.enabled) {
      for (let r = 1; r < grid.rows; r += 2) bg.push(this.rect(`Semaine alternée ${r + 1}`, { x: gx, y: gy + r * pitchY, w: gridW, h: cellH }, G.alternateWeeks.color, undefined, radius));
    }
    if (G.cellBackground.enabled) {
      for (const c of grid.cells) {
        if (!visible(c) && !L.uniformSixWeeks) continue;
        bg.push(this.rect(`Fond case ${c.row + 1}.${c.col + 1}`, cellRect(c.row, c.col), G.cellBackground.color, undefined, radius));
      }
    }
    if (G.monthBackground.enabled) bg.push(this.rect('Fond du mois', box, G.monthBackground.color, undefined, radius));
    if (bg.length) out.push(group(GROUP.background, bg));

    return group(groupName, out);
  }

  /* ---------------- Mois en liste (agenda) ---------------- */

  listMonth(y: number, m: number, box: Rect, groupName: string): SceneGroup {
    const { layout: L, display: D, graphics: G, generation } = this.cfg;
    const inner = inset(box, this.px(L.monthPadding));
    let body = inner;
    const out: SceneNode[] = [];
    const bg: SceneNode[] = [];
    const radius = this.px(G.cornerRadius);
    if (D.monthNames && L.titleHeight > 0) {
      const th = inner.h * (L.titleHeight / 100) * 0.5;
      const titleArea = { x: inner.x, y: inner.y, w: inner.w, h: th };
      body = { x: inner.x, y: inner.y + th, w: inner.w, h: inner.h - th };
      out.push(group(GROUP.title, [this.textInBox('Nom du mois', 'monthName', this.monthTitle(y, m), titleArea, L.titleAlign)]));
      if (G.titleBand.enabled || L.titlePosition === 'band') bg.push(this.rect('Bande titre', titleArea, G.titleBand.color, undefined, radius));
    }
    const rows = 31;
    const step = body.h / rows;
    const pad = this.px(L.cellPadding);
    const numW = body.w * 0.16;
    const dayW = body.w * 0.3;
    const dim = daysInMonth(y, m);
    const dateSize = fitSize('28', this.style('date'), this.dpi, numW - 2 * pad, step * 0.62);
    this.note(numW, step, dateSize);
    const nameSize = fitSize('Mercredi', this.style('dayName'), this.dpi, dayW - 2 * pad, step * 0.5);
    const evSize = (t: string): number => fitSize(t, this.style('eventName'), this.dpi, body.w - numW - dayW - 2 * pad, step * 0.45);
    const dateLines: SceneLine[] = [];
    const nameLines: SceneLine[] = [];
    const evNodes: SceneNode[] = [];
    const dateDetailed: SceneNode[] = [];
    const notes: SceneNode[] = [];
    const lw = Math.max(1, this.px(G.notesLines.width));
    const numAlign = L.numberAlign;
    const numBox = (r: number): Rect => ({ x: body.x, y: body.y + r * step, w: numW, h: step });
    for (let d = 1; d <= dim; d++) {
      const wd = weekday(y, m, d);
      const role = this.dateRole({ y, m, d, weekday: wd, adjacent: false });
      dateLines.push({ text: String(d), role });
      nameLines.push({ text: this.cased('dayName', dayName(this.cfg.locale, wd)), role: 'dayName' });
      const r = d - 1;
      if (generation.mode === 'detailed') {
        const a = anchorIn(numBox(r), numAlign, 'middle', pad, dateSize);
        dateDetailed.push(this.text(String(d).padStart(2, '0'), role, [{ text: String(d), role }], a.x, a.y, dateSize, numAlign));
      }
      if (D.weekendHighlight && G.weekendBackground.enabled && (wd === 0 || wd === 6)) {
        bg.push(this.rect(`Week-end ${d}`, { x: body.x, y: body.y + r * step, w: body.w, h: step }, G.weekendBackground.color, undefined, radius));
      }
      if (G.notesLines.enabled) notes.push(this.rect(`Ligne ${d}`, { x: body.x, y: body.y + (r + 1) * step - lw, w: body.w, h: lw }, G.notesLines.color));
      const lab = D.eventNames ? this.eventLabel(ymdKey({ y, m, d })) : null;
      if (lab) {
        const area = { x: body.x + numW + dayW, y: body.y + r * step, w: body.w - numW - dayW, h: step };
        const s = evSize(lab.text);
        const a = anchorIn(area, 'right', 'middle', pad, s);
        const n = this.text(`Événement ${d}`, 'eventName', [{ text: lab.text, role: 'eventName', color: lab.color }], a.x, a.y, s, 'right');
        evNodes.push(n);
      }
    }
    const a0 = anchorIn(numBox(0), numAlign, 'middle', pad, dateSize);
    const n0 = anchorIn({ x: body.x + numW, y: body.y, w: dayW, h: step }, 'left', 'middle', pad, nameSize);
    if (D.dayNames) {
      if (generation.mode === 'detailed') {
        out.push(group(GROUP.dayNames, nameLines.map((l, r) => this.text(`${r + 1} ${l.text}`, 'dayName', [l], n0.x, n0.y + r * step, nameSize, 'left'))));
      } else out.push(group(GROUP.dayNames, [this.text('Jours', 'dayName', nameLines, n0.x, n0.y, nameSize, 'left', step)]));
    }
    out.push(group(GROUP.dates, generation.mode === 'detailed' ? dateDetailed : [this.text('Dates', 'date', dateLines, a0.x, a0.y, dateSize, numAlign, step)]));
    if (evNodes.length) out.push(group(GROUP.events, evNodes));
    if (notes.length) out.push(group(GROUP.notes, notes));
    if (G.monthBackground.enabled) bg.push(this.rect('Fond du mois', box, G.monthBackground.color, undefined, radius));
    if (bg.length) out.push(group(GROUP.background, bg));
    return group(groupName, out);
  }

  /* ---------------- Calendrier linéaire ---------------- */

  linearMonth(y: number, m: number, row: Rect, groupName: string): SceneGroup {
    const { layout: L, display: D, graphics: G, generation } = this.cfg;
    const labelW = D.monthNames ? row.w * 0.1 : 0;
    const gapX = this.px(L.cellGapX);
    const cellsW = row.w - labelW;
    const cellW = (cellsW - 30 * gapX) / 31;
    const dim = daysInMonth(y, m);
    const pad = this.px(L.cellPadding);
    const radius = this.px(G.cornerRadius);
    const out: SceneNode[] = [];
    if (labelW) out.push(group(GROUP.title, [this.textInBox('Nom du mois', 'monthName', this.monthTitle(y, m), { x: row.x, y: row.y, w: labelW, h: row.h }, L.titleAlign)]));
    const showNames = D.dayNames;
    const topH = showNames ? row.h * 0.4 : 0;
    const dateSize = fitSize('28', this.style('date'), this.dpi, cellW - 2 * pad, (row.h - topH) * 0.6);
    this.note(cellW, row.h - topH, dateSize);
    const nameSize = fitSize('Me', this.style('dayName'), this.dpi, cellW - 2 * pad, topH * 0.6 || 1);
    const dates: SceneNode[] = [];
    const names: SceneNode[] = [];
    const bg: SceneNode[] = [];
    const borders: SceneNode[] = [];
    const evNodes: SceneNode[] = [];
    for (let d = 1; d <= dim; d++) {
      const wd = weekday(y, m, d);
      const cell = { x: row.x + labelW + (d - 1) * (cellW + gapX), y: row.y, w: cellW, h: row.h };
      const role = this.dateRole({ y, m, d, weekday: wd, adjacent: false });
      const dBox = { ...cell, y: cell.y + topH, h: cell.h - topH };
      const a = anchorIn(dBox, 'center', 'middle', pad, dateSize);
      const nm = this.cased('dayName', dayName(this.cfg.locale, wd, this.cfg.locale.dayNameFormat === 'full' ? 'short2' : this.cfg.locale.dayNameFormat));
      if (generation.mode === 'detailed' || !showNames) {
        dates.push(this.text(String(d).padStart(2, '0'), role, [{ text: String(d), role }], a.x, a.y, dateSize, 'center'));
        if (showNames) {
          const b = anchorIn({ ...cell, h: topH }, 'center', 'middle', pad, nameSize);
          names.push(this.text(`${d} ${nm}`, 'dayName', [{ text: nm, role: 'dayName' }], b.x, b.y, nameSize, 'center'));
        }
      } else {
        // Une seule couche par jour : initiale + numéro (2 lignes, interligne fixe).
        const b = anchorIn({ ...cell, h: topH }, 'center', 'middle', pad, dateSize);
        dates.push(this.text(String(d).padStart(2, '0'), role, [{ text: nm, role: 'dayName' }, { text: String(d), role }], b.x, b.y, dateSize, 'center', a.y - b.y));
      }
      if (D.weekendHighlight && G.weekendBackground.enabled && (wd === 0 || wd === 6)) bg.push(this.rect(`Week-end ${d}`, cell, G.weekendBackground.color, undefined, radius));
      if (G.cellBackground.enabled) bg.push(this.rect(`Fond ${d}`, cell, G.cellBackground.color, undefined, radius));
      if (G.cellOutline.enabled) borders.push(this.rect(`Case ${d}`, cell, undefined, { color: G.cellOutline.color, width: Math.max(1, this.px(G.cellOutline.width)) }, radius));
      const ann = this.ann.get(ymdKey({ y, m, d }));
      if (ann && ann.holidays.length && G.holidayMarker.enabled) evNodes.push(this.marker('holidayMarker', `Marqueur ${d}`, a.x, a.y, 'center', dateSize, String(d)));
      if (ann && D.moonPhases && ann.moon) evNodes.push(...this.moonShapes(ann.moon, cell, pad));
    }
    if (names.length) out.push(group(GROUP.dayNames, names));
    out.push(group(GROUP.dates, dates));
    if (evNodes.length) out.push(group(GROUP.events, evNodes));
    if (G.borderH.enabled) {
      const w = Math.max(1, this.px(G.borderH.width));
      borders.push(this.rect('Ligne basse', { x: row.x, y: row.y + row.h - w, w: row.w, h: w }, G.borderH.color));
    }
    if (borders.length) out.push(group(GROUP.borders, borders));
    if (bg.length) out.push(group(GROUP.background, bg));
    return group(groupName, out);
  }
}

/* ------------------------------------------------------------------ */
/* Scène d'une page                                                    */
/* ------------------------------------------------------------------ */

export const ROOT_PREFIX = 'GIR CALENDAR PRO';

export function yearLabel(cfg: CalendarConfig, offsets?: number[]): string {
  const offs = offsets ?? Array.from({ length: cfg.period.monthCount }, (_, i) => i);
  const ys = offs.map((o) => monthAt(cfg.period.startYear, cfg.period.startMonth, o).y);
  const a = Math.min(...ys);
  const b = Math.max(...ys);
  return a === b ? String(a) : `${a} – ${b}`;
}

/** Marge supplémentaire autour du fond perdu pour les traits de coupe (mm). */
export const SLUG_MM = 8;

export function buildScene(cfg: CalendarConfig, page: PageSpec, ann: Map<string, DayAnnotations>): Scene {
  const b = new Builder(cfg, ann);
  const P = cfg.page;
  const L = cfg.layout;
  const slug = P.cropMarks ? b.px(SLUG_MM) : 0;
  const bleed = b.px(P.bleed);
  const trimW = b.px(P.width);
  const trimH = b.px(P.height);
  const width = Math.round(trimW + 2 * (bleed + slug));
  const height = Math.round(trimH + 2 * (bleed + slug));
  const trim: Rect = { x: slug + bleed, y: slug + bleed, w: trimW, h: trimH };
  const bleedRect: Rect = { x: slug, y: slug, w: trimW + 2 * bleed, h: trimH + 2 * bleed };
  const safe = inset(trim, b.px(P.safeMargin));
  const content: Rect = {
    x: trim.x + b.px(P.marginLeft),
    y: trim.y + b.px(P.marginTop),
    w: Math.max(1, trimW - b.px(P.marginLeft + P.marginRight)),
    h: Math.max(1, trimH - b.px(P.marginTop + P.marginBottom)),
  };

  const months = page.monthOffsets.map((o) => monthAt(cfg.period.startYear, cfg.period.startMonth, o));
  const multiYear = new Set(months.map((x) => x.y)).size > 1 || yearLabel(cfg).includes('–');
  const yl = yearLabel(cfg, page.monthOffsets);
  const top: SceneNode[] = [];

  // Bloc année
  let area = content;
  if (cfg.display.year && L.yearPosition !== 'none' && L.yearHeight > 0) {
    const yh = content.h * (L.yearHeight / 100);
    const yBox = L.yearPosition === 'bottom' ? { x: content.x, y: content.y + content.h - yh, w: content.w, h: yh } : { x: content.x, y: content.y, w: content.w, h: yh };
    area = L.yearPosition === 'bottom' ? { ...content, h: content.h - yh } : { ...content, y: content.y + yh, h: content.h - yh };
    top.push(group(GROUP.year, [b.textInBox('Année', 'year', yl, yBox, L.yearAlign, 'middle', 0)]));
  }

  // Grille des mois
  const n = months.length;
  const monthNodes: SceneNode[] = [];
  const separators: SceneNode[] = [];
  if (L.kind === 'linear') {
    const gapY = b.px(L.monthGapY);
    const rowH = (area.h - (n - 1) * gapY) / n;
    months.forEach(({ y, m }, i) => {
      const row = { x: area.x, y: area.y + i * (rowH + gapY), w: area.w, h: rowH };
      monthNodes.push(b.linearMonth(y, m, row, b.monthGroupName(y, m, multiYear)));
    });
  } else {
    let cols = Math.min(L.cols, n);
    let rows = L.rows;
    if (cols * rows < n) rows = Math.ceil(n / cols);
    if (n === 1) cols = rows = 1;
    const gx = b.px(L.monthGapX);
    const gy = b.px(L.monthGapY);
    const mw = (area.w - (cols - 1) * gx) / cols;
    const mh = (area.h - (rows - 1) * gy) / rows;
    months.forEach(({ y, m }, i) => {
      const c = L.order === 'rows' ? i % cols : Math.floor(i / rows);
      const r = L.order === 'rows' ? Math.floor(i / cols) : i % rows;
      const box = { x: area.x + c * (mw + gx), y: area.y + r * (mh + gy), w: mw, h: mh };
      const name = b.monthGroupName(y, m, multiYear);
      monthNodes.push(L.kind === 'list' ? b.listMonth(y, m, box, name) : b.gridMonth(y, m, box, name));
    });
    const S = cfg.graphics.monthSeparator;
    if (S.enabled) {
      const w = Math.max(1, b.px(S.width));
      for (let c = 1; c < cols; c++) separators.push(b.rect(`Séparateur V${c}`, { x: area.x + c * (mw + gx) - gx / 2 - w / 2, y: area.y, w, h: area.h }, S.color));
      for (let r = 1; r < rows; r++) separators.push(b.rect(`Séparateur H${r}`, { x: area.x, y: area.y + r * (mh + gy) - gy / 2 - w / 2, w: area.w, h: w }, S.color));
    }
  }
  top.push(...monthNodes);
  if (separators.length) top.push(group(GROUP.separators, separators));

  // Traits de coupe (dans la zone de repères, hors fond perdu)
  if (P.cropMarks) {
    const len = b.px(5);
    const off = bleed + b.px(1);
    const w = Math.max(1, b.px(0.1));
    const k = '#000000';
    const marks: SceneNode[] = [];
    const corners: [number, number, number, number][] = [
      [trim.x, trim.y, -1, -1], [trim.x + trim.w, trim.y, 1, -1], [trim.x, trim.y + trim.h, -1, 1], [trim.x + trim.w, trim.y + trim.h, 1, 1],
    ];
    corners.forEach(([x, y, sx, sy], i) => {
      const hx = sx < 0 ? x - off - len : x + off;
      marks.push(b.rect(`Coupe ${i + 1}H`, { x: hx, y: y - w / 2, w: len, h: w }, k));
      const vy = sy < 0 ? y - off - len : y + off;
      marks.push(b.rect(`Coupe ${i + 1}V`, { x: x - w / 2, y: vy, w, h: len }, k));
    });
    top.push(group(GROUP.cropMarks, marks));
  }

  if (cfg.graphics.pageBackground.enabled) top.push(group(GROUP.pageBg, [b.rect('Fond', bleedRect, cfg.graphics.pageBackground.color)]));

  const firstM = months[0];
  const lastM = months[months.length - 1];
  const loc = cfg.locale;
  const suffix =
    n === 1
      ? `_${String(firstM.m + 1).padStart(2, '0')}_${monthName(loc, firstM.m)}`
      : cfg.page.monthsPerPage > 0
        ? `_${String(firstM.m + 1).padStart(2, '0')}-${String(lastM.m + 1).padStart(2, '0')}`
        : '';
  const side = page.side ? `_${page.side}` : '';
  const rootName = `${ROOT_PREFIX} — ${yl}${n === 1 ? ` — ${applyCase(monthName(loc, firstM.m), 'upper', loc.lang)}` : ''}${page.side ? ` (${page.side})` : ''}`;
  const safeName = (s: string): string =>
    s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9_\-]+/g, '_');

  return {
    width,
    height,
    dpi: P.dpi,
    trim,
    safe,
    bleed: bleedRect,
    root: pruneEmpty(group(rootName, top)),
    metrics: {
      minCellW: Number.isFinite(b.minCellW) ? b.minCellW : 0,
      minCellH: Number.isFinite(b.minCellH) ? b.minCellH : 0,
      dateSizePx: Number.isFinite(b.dateSizePx) ? b.dateSizePx : 0,
      areaW: area.w,
      areaH: area.h,
    },
    fileName: safeName(`GIR_Calendrier_${yl.replace(/\s/g, '')}${suffix}${side}`),
    months,
  };
}
