/**
 * Constructeurs de descripteurs Action Manager pour `batchPlay`.
 * Fonctions pures (aucun appel Photoshop) : elles sont testées hors de Photoshop.
 */
import type { SceneShape, SceneText } from '../layout/scene.ts';
import type { TextStyle } from '../model/types.ts';
import { pxToPt } from '../model/units.ts';

export type Descriptor = Record<string, unknown>;

const DONT = { dialogOptions: 'dontDisplay' };
const px = (v: number): { _unit: 'pixelsUnit'; _value: number } => ({ _unit: 'pixelsUnit', _value: v });
const pct = (v: number): { _unit: 'percentUnit'; _value: number } => ({ _unit: 'percentUnit', _value: v });
const pt = (v: number): { _unit: 'pointsUnit'; _value: number } => ({ _unit: 'pointsUnit', _value: v });

/** Couleur Action Manager depuis "#rrggbb" ou "cmyk(c,m,y,k)". */
export function colorDesc(c: string): Descriptor {
  const m = /^cmyk\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)$/i.exec(c);
  if (m) return { _obj: 'CMYKColorClass', cyan: +m[1], magenta: +m[2], yellowColor: +m[3], black: +m[4] };
  const h = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c);
  if (!h) return { _obj: 'RGBColor', red: 0, grain: 0, blue: 0 };
  return { _obj: 'RGBColor', red: parseInt(h[1], 16), grain: parseInt(h[2], 16), blue: parseInt(h[3], 16) };
}

/** Conversion d'aperçu CMJN → RVB (approximation naïve, sans profil). */
export function toCssColor(c: string): string {
  const m = /^cmyk\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)$/i.exec(c);
  if (!m) return c;
  const [cy, mg, ye, k] = [+m[1], +m[2], +m[3], +m[4]].map((v) => v / 100);
  const r = Math.round(255 * (1 - cy) * (1 - k));
  const g = Math.round(255 * (1 - mg) * (1 - k));
  const b = Math.round(255 * (1 - ye) * (1 - k));
  return `rgb(${r},${g},${b})`;
}

// Note : la casse (majuscules…) est appliquée au texte lui-même lors de la mise en page,
// le texte reste donc entièrement modifiable dans Photoshop.

export interface FontResolver {
  (postScriptName: string): string;
}

/**
 * Calque de texte de point (multi-lignes possible, interligne fixe).
 * @param scale facteur de correction de taille (calibration) — 1 en principe
 */
export function textLayerDesc(n: SceneText, docW: number, docH: number, dpi: number, styles: Record<string, TextStyle>, font: FontResolver, ptScale = 1): Descriptor {
  const text = n.lines.map((l) => l.text).join('\r');
  const sizePt = pxToPt(n.sizePx, dpi) * ptScale;
  const leadingPt = n.lineStep > 0 ? pxToPt(n.lineStep, dpi) * ptScale : 0;
  const ranges: Descriptor[] = [];
  let pos = 0;
  n.lines.forEach((l, i) => {
    const len = l.text.length + (i < n.lines.length - 1 ? 1 : 0);
    const s = styles[l.role] ?? n.style;
    const textStyle: Descriptor = {
      _obj: 'textStyle',
      fontPostScriptName: font(s.font),
      size: pt(sizePt),
      color: colorDesc(l.color ?? s.color),
      tracking: Math.round(s.tracking),
      autoKern: { _enum: 'autoKern', _value: 'metricsKern' },
    };
    if (leadingPt > 0) {
      textStyle.autoLeading = false;
      textStyle.leading = pt(leadingPt);
    }
    ranges.push({ _obj: 'textStyleRange', from: pos, to: pos + Math.max(len, 1), textStyle });
    pos += len;
  });
  if (!ranges.length) ranges.push({ _obj: 'textStyleRange', from: 0, to: 1, textStyle: { _obj: 'textStyle', size: pt(sizePt) } });
  return {
    _obj: 'make',
    _target: [{ _ref: 'textLayer' }],
    using: {
      _obj: 'textLayer',
      name: n.name,
      textKey: text,
      textClickPoint: { _obj: 'paint', horizontal: pct((n.x / docW) * 100), vertical: pct((n.y / docH) * 100) },
      textShape: [{ _obj: 'textShape', char: { _enum: 'char', _value: 'paint' }, orientation: { _enum: 'orientation', _value: 'horizontal' } }],
      textStyleRange: ranges,
      paragraphStyleRange: [
        {
          _obj: 'paragraphStyleRange',
          from: 0,
          to: Math.max(text.length, 1),
          paragraphStyle: { _obj: 'paragraphStyle', align: { _enum: 'alignmentType', _value: n.align } },
        },
      ],
    },
    _options: DONT,
  };
}

function rectShape(s: SceneShape): Descriptor {
  const r = Math.max(0, Math.min(s.radius, s.w / 2, s.h / 2));
  const base: Descriptor = { unitValueQuadVersion: 1, top: px(s.y), left: px(s.x), bottom: px(s.y + s.h), right: px(s.x + s.w) };
  if (s.kind === 'ellipse') return { _obj: 'ellipse', ...base };
  return { _obj: 'rectangle', ...base, topRight: px(r), topLeft: px(r), bottomLeft: px(r), bottomRight: px(r) };
}

/** Calque de forme (rectangle arrondi ou ellipse), fond et/ou contour. */
export function shapeLayerDesc(s: SceneShape): Descriptor {
  const fillColor = s.fill ?? s.stroke?.color ?? '#000000';
  const using: Descriptor = {
    _obj: 'contentLayer',
    type: { _obj: 'solidColorLayer', color: colorDesc(fillColor) },
    shape: rectShape(s),
  };
  if (s.stroke) {
    using.strokeStyle = {
      _obj: 'strokeStyle',
      strokeStyleVersion: 2,
      strokeEnabled: true,
      fillEnabled: Boolean(s.fill),
      strokeStyleLineWidth: px(s.stroke.width),
      strokeStyleLineAlignment: { _enum: 'strokeStyleLineAlignment', _value: 'strokeStyleAlignInside' },
      strokeStyleContent: { _obj: 'solidColorLayer', color: colorDesc(s.stroke.color) },
      strokeStyleOpacity: pct(100),
    };
  }
  return { _obj: 'make', _target: [{ _ref: 'contentLayer' }], using, _options: DONT };
}

/** Renomme le calque actif et règle son opacité. */
export function setActiveLayerDesc(name: string, opacity = 100): Descriptor {
  return {
    _obj: 'set',
    _target: [{ _ref: 'layer', _enum: 'ordinal', _value: 'targetEnum' }],
    to: { _obj: 'layer', name, opacity: pct(Math.max(0, Math.min(100, opacity))) },
    _options: DONT,
  };
}

export function makeGroupDesc(name: string): Descriptor {
  return { _obj: 'make', _target: [{ _ref: 'layerSection' }], using: { _obj: 'layerSection', name }, _options: DONT };
}

export function getActiveLayerIdDesc(): Descriptor {
  return { _obj: 'get', _target: [{ _property: 'layerID' }, { _ref: 'layer', _enum: 'ordinal', _value: 'targetEnum' }], _options: DONT };
}

export function selectLayerDesc(id: number): Descriptor {
  return { _obj: 'select', _target: [{ _ref: 'layer', _id: id }], makeVisible: false, _options: DONT };
}

export function selectNoLayersDesc(): Descriptor {
  return { _obj: 'selectNoLayers', _target: [{ _ref: 'layer', _enum: 'ordinal', _value: 'targetEnum' }], _options: DONT };
}

export function deleteLayerDesc(id: number): Descriptor {
  return { _obj: 'delete', _target: [{ _ref: 'layer', _id: id }], _options: DONT };
}

export function hideLayerDesc(id: number): Descriptor {
  return { _obj: 'hide', null: [{ _ref: 'layer', _id: id }], _options: DONT };
}

export function rotateActiveDesc(angle: number): Descriptor {
  return {
    _obj: 'transform',
    _target: [{ _ref: 'layer', _enum: 'ordinal', _value: 'targetEnum' }],
    freeTransformCenterState: { _enum: 'quadCenterState', _value: 'QCSAverage' },
    angle: { _unit: 'angleUnit', _value: angle },
    _options: DONT,
  };
}

export function offsetActiveDesc(dx: number, dy: number): Descriptor {
  return {
    _obj: 'move',
    _target: [{ _ref: 'layer', _enum: 'ordinal', _value: 'targetEnum' }],
    to: { _obj: 'offset', horizontal: px(dx), vertical: px(dy) },
    _options: DONT,
  };
}

export type SaveFormat = 'psd' | 'png' | 'jpg' | 'pdf';

export function saveDesc(format: SaveFormat, token: string, opts: { jpegQuality?: number; pdfPreset?: string } = {}): Descriptor {
  let as: Descriptor;
  switch (format) {
    case 'psd':
      as = { _obj: 'photoshop35Format', maximizeCompatibility: true };
      break;
    case 'png':
      as = { _obj: 'PNGFormat', method: { _enum: 'PNGMethod', _value: 'quick' }, PNGInterlaceType: { _enum: 'PNGInterlaceType', _value: 'PNGInterlaceNone' }, PNGFilter: { _enum: 'PNGFilter', _value: 'PNGFilterAdaptive' }, compression: 6 };
      break;
    case 'jpg':
      as = { _obj: 'JPEG', extendedQuality: opts.jpegQuality ?? 12, matteColor: { _enum: 'matteColor', _value: 'none' } };
      break;
    case 'pdf':
      // Préréglage seulement s'il est indiqué ; sinon réglages par défaut de Photoshop (choix explicite).
      as = opts.pdfPreset ? { _obj: 'photoshopPDFFormat', pdfPresetFilename: opts.pdfPreset, pdfPreserveEditing: false } : { _obj: 'photoshopPDFFormat', pdfPreserveEditing: false };
      break;
  }
  return { _obj: 'save', as, in: { _path: token, _kind: 'local' }, copy: true, lowerCase: true, _options: DONT };
}

export function getDocPropertyDesc(docId: number, property: string): Descriptor {
  return { _obj: 'get', _target: [{ _property: property }, { _ref: 'document', _id: docId }], _options: DONT };
}

export function setXmpDesc(docId: number, xmp: string): Descriptor {
  return {
    _obj: 'set',
    _target: [{ _ref: 'property', _property: 'XMPMetadataAsUTF8' }, { _ref: 'document', _id: docId }],
    to: { _obj: 'document', XMPMetadataAsUTF8: xmp },
    _options: DONT,
  };
}

export function getSelectionDesc(docId: number): Descriptor {
  return getDocPropertyDesc(docId, 'selection');
}

export function makeGuideDesc(orientation: 'horizontal' | 'vertical', positionPx: number): Descriptor {
  return {
    _obj: 'make',
    new: { _obj: 'good', position: px(positionPx), orientation: { _enum: 'orientation', _value: orientation }, kind: { _enum: 'kind', _value: 'document' } },
    _target: [{ _ref: 'guide' }],
    _options: DONT,
  };
}
