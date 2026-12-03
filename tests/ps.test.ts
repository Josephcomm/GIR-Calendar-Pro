import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colorDesc, saveDesc, shapeLayerDesc, textLayerDesc, toCssColor } from '../src/ps/descriptors.ts';
import { readFromXmp, writeToXmp } from '../src/ps/metadata.ts';
import { nextFreeName } from '../src/ps/export.ts';
import { planInsertion } from '../src/ps/generate.ts';
import { defaultConfig, applyPatch } from '../src/model/defaults.ts';
import type { SceneText } from '../src/layout/scene.ts';

test('couleurs RVB et CMJN', () => {
  assert.deepEqual(colorDesc('#ff8000'), { _obj: 'RGBColor', red: 255, grain: 128, blue: 0 });
  assert.deepEqual(colorDesc('cmyk(0, 100, 100, 10)'), { _obj: 'CMYKColorClass', cyan: 0, magenta: 100, yellowColor: 100, black: 10 });
  assert.equal(toCssColor('cmyk(0,0,0,100)'), 'rgb(0,0,0)');
  assert.equal(toCssColor('#123456'), '#123456');
});

test('calque de texte multi-lignes : plages de style, interligne fixe, conversion px → pt', () => {
  const cfg = defaultConfig(2027);
  const n: SceneText = {
    kind: 'text', name: 'Lundi', role: 'date', style: cfg.styles.date, align: 'right', x: 300, y: 150, sizePx: 50, lineStep: 125,
    lines: [{ text: '', role: 'date' }, { text: '7', role: 'date' }, { text: '14', role: 'holiday' }],
  };
  const d = textLayerDesc(n, 3000, 1500, 300, cfg.styles, (f) => f) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  assert.equal(d.using.textKey, '\r7\r14');
  const ranges = d.using.textStyleRange;
  assert.equal(ranges.length, 3);
  assert.deepEqual([ranges[0].from, ranges[0].to], [0, 1]);
  assert.deepEqual([ranges[1].from, ranges[1].to], [1, 3]);
  assert.deepEqual([ranges[2].from, ranges[2].to], [3, 5]);
  assert.equal(ranges[2].textStyle.color.red, 0xc0); // couleur des fériés
  assert.equal(ranges[1].textStyle.size._value, 12); // 50 px à 300 ppp = 12 pt
  assert.equal(ranges[1].textStyle.leading._value, 30); // 125 px = 30 pt
  assert.equal(d.using.textClickPoint.horizontal._value, 10);
  assert.equal(d.using.textClickPoint.vertical._value, 10);
  assert.equal(d.using.paragraphStyleRange[0].paragraphStyle.align._value, 'right');
});

test('forme : rectangle arrondi avec contour seul', () => {
  const d = shapeLayerDesc({ kind: 'rect', name: 'c', x: 10, y: 20, w: 100, h: 50, radius: 80, stroke: { color: '#000000', width: 2 }, opacity: 100 }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  assert.equal(d.using.shape._obj, 'rectangle');
  assert.equal(d.using.shape.topLeft._value, 25); // rayon borné à h/2
  assert.equal(d.using.strokeStyle.fillEnabled, false);
  assert.equal(d.using.shape.right._value, 110);
});

test('enregistrement : formats et copie', () => {
  assert.equal((saveDesc('psd', 't') as any).as._obj, 'photoshop35Format'); // eslint-disable-line @typescript-eslint/no-explicit-any
  assert.equal((saveDesc('pdf', 't') as any).as._obj, 'photoshopPDFFormat'); // eslint-disable-line @typescript-eslint/no-explicit-any
  assert.equal((saveDesc('jpg', 't', { jpegQuality: 10 }) as any).as.extendedQuality, 10); // eslint-disable-line @typescript-eslint/no-explicit-any
  assert.equal((saveDesc('png', 't') as any).copy, true); // eslint-disable-line @typescript-eslint/no-explicit-any
});

test('XMP : écriture, relecture, remplacement, conservation des autres métadonnées', () => {
  const base = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:format>application/vnd.adobe.photoshop</dc:format></rdf:Description></rdf:RDF></x:xmpmeta>';
  const cfg = defaultConfig(2027);
  cfg.name = 'Test <&> "guillemets"';
  const once = writeToXmp(base, { version: 1, calendars: [{ rootId: 12, name: 'A', config: cfg, page: 0, placement: null, createdAt: 'x' }] });
  assert.ok(once.includes('<dc:format>application/vnd.adobe.photoshop</dc:format>'));
  const back = readFromXmp(once);
  assert.equal(back.calendars[0].config.name, 'Test <&> "guillemets"');
  const twice = writeToXmp(once, { version: 1, calendars: [] });
  assert.equal((twice.match(/gircal:data/g) ?? []).length, 2); // une seule balise ouvrante + fermante
  assert.equal(readFromXmp(twice).calendars.length, 0);
  assert.equal(readFromXmp('').calendars.length, 0);
  assert.equal(readFromXmp(writeToXmp('', { version: 1, calendars: [] })).calendars.length, 0);
});

test('prévention des écrasements', () => {
  assert.equal(nextFreeName('Cal', 'psd', new Set()), 'Cal.psd');
  assert.equal(nextFreeName('Cal', 'psd', new Set(['cal.PSD'])), 'Cal (2).psd');
  assert.equal(nextFreeName('Cal', 'psd', new Set(['Cal.psd', 'Cal (2).psd'])), 'Cal (3).psd');
});

test('insertion dans une zone : proportions conservées et centrage', () => {
  const cfg = defaultConfig(2027); // A4 portrait
  const p = planInsertion(cfg, { x: 100, y: 100, w: 2000, h: 1000 }, 300);
  const pw = (210 * 300) / 25.4;
  const ph = (297 * 300) / 25.4;
  assert.ok(Math.abs(p.scale - 1000 / ph) < 1e-9);
  assert.ok(Math.abs(p.dx - (100 + (2000 - pw * p.scale) / 2)) < 1e-6);
  assert.ok(Math.abs(p.dy - 100) < 1e-6);
  assert.equal(p.cfg.page.bleed, 0);
  const fill = planInsertion(applyPatch(cfg, { generation: { keepAspect: false } }), { x: 0, y: 0, w: 1181, h: 591 }, 300);
  assert.equal(fill.scale, 1);
  assert.ok(Math.abs(fill.cfg.page.width - 100) < 0.01);
  assert.ok(Math.abs(fill.cfg.page.height - 50.04) < 0.01);
});
