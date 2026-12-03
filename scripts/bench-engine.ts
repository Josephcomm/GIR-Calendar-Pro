// Mesure du moteur (hors Photoshop) : annotations + mise en page.
import { defaultConfig, applyPatch } from '../src/model/defaults.ts';
import { buildAnnotations } from '../src/engine/events.ts';
import { buildScene, paginate } from '../src/layout/layout.ts';
import { countNodes } from '../src/layout/scene.ts';
const cases: [string, object][] = [
  ['Annuel A4, standard', {}],
  ['Annuel A4, détaillé', { generation: { mode: 'detailed' } }],
  ['Annuel A4, rapide', { generation: { mode: 'fast' } }],
  ['24 mois, 1 mois/page', { period: { monthCount: 24 }, page: { monthsPerPage: 1 } }],
  ['120 mois, détaillé, tout affiché', { period: { monthCount: 120 }, layout: { cols: 12, rows: 10 }, generation: { mode: 'detailed' }, display: { weekNumbers: true, eventNames: true, moonPhases: true, adjacentDays: true }, holidays: { countries: ['CG', 'CD', 'FR', 'US'] } }],
];
for (const [label, patch] of cases) {
  const cfg = applyPatch(defaultConfig(2027), patch as never);
  const runs: number[] = [];
  let layers = 0;
  for (let i = 0; i < 5; i++) {
    const t = performance.now();
    const ann = buildAnnotations(cfg);
    layers = 0;
    for (const p of paginate(cfg)) { const c = countNodes(buildScene(cfg, p, ann).root); layers += c.groups + c.texts + c.shapes; }
    runs.push(performance.now() - t);
  }
  runs.sort((a, b) => a - b);
  console.log(`${label.padEnd(36)} médiane ${runs[2].toFixed(1)} ms · ${layers} éléments`);
}
