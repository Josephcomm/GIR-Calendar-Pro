import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan, diffStructure, sceneStructure, type StructNode } from '../src/ps/plan.ts';
import { selectLayerDesc, type Descriptor } from '../src/ps/descriptors.ts';
import { defaultConfig, applyPatch } from '../src/model/defaults.ts';
import { buildAnnotations } from '../src/engine/events.ts';
import { buildScene, paginate } from '../src/layout/layout.ts';
import type { SceneGroup, SceneNode } from '../src/layout/scene.ts';
import { TEMPLATES } from '../src/model/templates.ts';

/**
 * Émulateur minimal des règles de placement de Photoshop :
 * - création au-dessus du calque actif, dans son groupe ;
 * - si le calque actif est un groupe : création en haut, à l'intérieur ;
 * - select par _name / _id ; set name sur le calque actif ou par nom.
 */
interface L { id: number; name: string; group: boolean; parent: L | null; kids: L[] }

function run(rootName: string, descs: Descriptor[]): L {
  let next = 2;
  const root: L = { id: 1, name: rootName, group: true, parent: null, kids: [] };
  const all = new Map<number, L>([[1, root]]);
  let active: L = root;
  const byName = (n: string): L => {
    const found = [...all.values()].filter((l) => l.name === n);
    assert.equal(found.length, 1, `nom ambigu ou absent : ${n}`);
    return found[0];
  };
  const insert = (l: L): void => {
    if (active.group) {
      l.parent = active;
      active.kids.unshift(l); // en haut du groupe (ordre du panneau : premier = haut)
    } else {
      const p = active.parent as L;
      l.parent = p;
      p.kids.splice(p.kids.indexOf(active), 0, l);
    }
    all.set(l.id, l);
    active = l;
  };
  for (const d of descs) {
    const t = (d._target as { _ref: string; _name?: string; _id?: number }[] | undefined)?.[0];
    if (d._obj === 'make') {
      const using = d.using as { _obj: string; name?: string };
      insert({ id: next++, name: using.name ?? '', group: using._obj === 'layerSection', parent: null, kids: [] });
    } else if (d._obj === 'select') {
      active = t?._name !== undefined ? byName(t._name) : (all.get(t?._id as number) as L);
    } else if (d._obj === 'set') {
      const target = t?._name !== undefined ? byName(t._name) : t?._id !== undefined ? (all.get(t._id) as L) : active;
      target.name = (d.to as { name: string }).name;
    }
  }
  return root;
}

function struct(l: L, depth: number): StructNode {
  return { name: l.name, children: depth > 0 ? l.kids.map((k) => struct(k, k.group ? depth - 1 : 0)) : undefined };
}

const leaf = (n: Exclude<SceneNode, SceneGroup>): Descriptor[] => [
  { _obj: 'make', _target: [{ _ref: n.kind === 'text' ? 'textLayer' : 'contentLayer' }], using: { _obj: n.kind } },
  { _obj: 'set', _target: [{ _ref: 'layer', _enum: 'ordinal', _value: 'targetEnum' }], to: { _obj: 'layer', name: n.name } },
];

function check(patch: object): { calls: number; items: number } {
  const cfg = applyPatch(defaultConfig(2027), patch as never);
  const scene = buildScene(cfg, paginate(cfg)[0], buildAnnotations(cfg));
  const plan = buildPlan(scene.root, selectLayerDesc(1), leaf, 'test');
  const tree = run(scene.root.name, [...plan.descs, ...plan.renames]);
  const diff = diffStructure(sceneStructure(scene.root, 10), struct(tree, 10));
  assert.equal(diff, null, `structure différente : ${diff}`);
  return { calls: Math.ceil(plan.descs.length / 400) + 5, items: plan.items };
}

test('plan rapide : structure identique à la scène (standard, rapide, détaillé)', () => {
  for (const mode of ['standard', 'fast', 'detailed']) check({ generation: { mode } });
});

test('plan rapide : toutes options graphiques et dispositions', () => {
  check({ display: { weekNumbers: true, adjacentDays: true, eventNames: true, moonPhases: true }, graphics: { cellOutline: { enabled: true }, borderH: { enabled: true }, monthBackground: { enabled: true }, titleBand: { enabled: true } }, page: { cropMarks: true } });
  check({ layout: { kind: 'list' } });
  check({ layout: { kind: 'linear' }, generation: { mode: 'detailed' } });
});

test('plan rapide : les 37 modèles', () => {
  for (const t of TEMPLATES) check(t.config);
});

test('plan rapide : nombre d’appels batchPlay très réduit', () => {
  const r = check({ generation: { mode: 'standard' } });
  assert.ok(r.calls <= 8, `${r.calls} appels pour ${r.items} éléments`);
  const d = check({ generation: { mode: 'detailed' } });
  assert.ok(d.calls <= 10, `${d.calls} appels pour ${d.items} éléments (détaillé)`);
});
