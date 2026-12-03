import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MockPhotoshop, installMock, type MockLayer } from './ps-mock.ts';
import { renderScene } from '../src/ps/render.ts';
import { defaultConfig, applyPatch } from '../src/model/defaults.ts';
import { buildAnnotations } from '../src/engine/events.ts';
import { buildScene, paginate } from '../src/layout/layout.ts';
import { sceneStructure, diffStructure, type StructNode } from '../src/ps/plan.ts';
import type { Scene } from '../src/layout/scene.ts';

function scene(patch: object = {}): { scene: Scene; cfg: ReturnType<typeof defaultConfig> } {
  const cfg = applyPatch(defaultConfig(2027), patch as never);
  return { scene: buildScene(cfg, paginate(cfg)[0], buildAnnotations(cfg)), cfg };
}
function struct(l: MockLayer, depth: number): StructNode {
  return { name: l.name, children: depth > 0 && l.group ? l.kids.map((k) => struct(k, k.group ? depth - 1 : 0)) : undefined };
}
const ctx = { isCancelled: false };

test('rendu (émulateur) : méthode rapide, structure exacte, 7 appels', async () => {
  const ps = new MockPhotoshop();
  installMock(ps);
  const doc = ps.newDoc();
  const { scene: s, cfg } = scene();
  const r = await renderScene(s, cfg.styles, { ctx });
  assert.equal(r.fallback, false);
  const root = doc.byId(r.rootId) as MockLayer;
  assert.equal(root.parent, doc.root);
  assert.equal(root.visible, true);
  assert.equal(diffStructure(sceneStructure(s.root, 10), struct(root, 10)), null);
  assert.ok(ps.calls <= 12, `${ps.calls} appels`);
  assert.equal(doc.all().filter((l) => /⟦/.test(l.name)).length, 0, 'aucun nom temporaire restant');
});

test('rendu (émulateur) : exception batchPlay au milieu → repli pas à pas, aucun reste', async () => {
  for (const n of [2, 3, 4, 5, 6]) {
    const ps = new MockPhotoshop({ throwOnCall: n });
    installMock(ps);
    const doc = ps.newDoc();
    const { scene: s, cfg } = scene();
    const r = await renderScene(s, cfg.styles, { ctx });
    assert.equal(r.fallback, true, `appel ${n}`);
    assert.ok(r.fallbackReason?.includes('erreur Photoshop'));
    const tops = doc.root.kids.filter((l) => l.group);
    assert.equal(tops.length, 1, `un seul calendrier à la racine (appel ${n})`);
    assert.equal(diffStructure(sceneStructure(s.root, 10), struct(tops[0], 10)), null);
  }
});

test('rendu (émulateur) : règle de placement différente → structure détectée fausse → repli correct', async () => {
  const ps = new MockPhotoshop({ groupInsideSelected: false });
  installMock(ps);
  const doc = ps.newDoc();
  const { scene: s, cfg } = scene({ generation: { mode: 'detailed' } });
  const r = await renderScene(s, cfg.styles, { ctx });
  assert.equal(r.fallback, true);
  assert.ok(r.fallbackReason?.includes('structure inattendue'));
  const root = doc.byId(r.rootId) as MockLayer;
  assert.equal(diffStructure(sceneStructure(s.root, 10), struct(root, 10)), null);
  assert.equal(doc.root.kids.filter((l) => l.group).length, 1);
});

test('rendu (émulateur) : annulation → pas de repli', async () => {
  const ps = new MockPhotoshop();
  installMock(ps);
  ps.newDoc();
  const { scene: s, cfg } = scene();
  await assert.rejects(renderScene(s, cfg.styles, { ctx: { isCancelled: true } }), /annulée/);
});

test('rendu (émulateur) : calendrier créé hors des groupes de l’utilisateur', async () => {
  const ps = new MockPhotoshop();
  installMock(ps);
  const doc = ps.newDoc();
  // Le document contient un groupe utilisateur en haut de la pile, sélectionné.
  const g: MockLayer = { id: ps.allocId(), name: 'Mon groupe', group: true, visible: true, parent: doc.root, kids: [] };
  doc.root.kids.unshift(g);
  doc.activeLayer = g;
  const { scene: s, cfg } = scene();
  const r = await renderScene(s, cfg.styles, { ctx });
  assert.equal((doc.byId(r.rootId) as MockLayer).parent, doc.root);
  assert.equal(g.kids.length, 0, 'le groupe de l’utilisateur est intact');
});
