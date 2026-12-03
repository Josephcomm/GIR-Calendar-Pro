// Compare le nombre d'appels batchPlay : méthode pas à pas (v1.1.1) vs méthode rapide (v1.2).
import { defaultConfig, applyPatch } from '../src/model/defaults.ts';
import { buildAnnotations } from '../src/engine/events.ts';
import { buildScene, paginate } from '../src/layout/layout.ts';
import { buildPlan } from '../src/ps/plan.ts';
import { selectLayerDesc } from '../src/ps/descriptors.ts';
import type { SceneGroup } from '../src/layout/scene.ts';
const leaf = () => [{}, {}];
function old(g: SceneGroup): number {
  // groupe : 1 création + 1 contrôle ; premier calque : 1 + 1 contrôle ; puis 1 appel par lot de 60
  const leaves = g.children.filter((c) => c.kind !== 'group').length;
  let n = 2 + (leaves ? 2 + Math.ceil(Math.max(0, leaves - 1) / 60) : 0);
  for (const c of g.children) if (c.kind === 'group') n += old(c);
  return n;
}
for (const [label, p] of [['Annuel A4 standard', {}], ['Annuel A4 rapide', { generation: { mode: 'fast' } }], ['Annuel A4 détaillé', { generation: { mode: 'detailed' } }]] as const) {
  const cfg = applyPatch(defaultConfig(2027), p as never);
  const sc = buildScene(cfg, paginate(cfg)[0], buildAnnotations(cfg));
  const plan = buildPlan(sc.root, selectLayerDesc(1), leaf as never, 't');
  console.log(`${label.padEnd(22)} avant ${String(old(sc.root)).padStart(4)} appels · après ${Math.ceil(plan.descs.length / 400) + 5} appels · ${plan.items} éléments`);
}
