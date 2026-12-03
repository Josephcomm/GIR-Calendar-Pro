import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MockPhotoshop, installMock, type MockLayer } from './ps-mock.ts';
import { generate, undoGeneration, updateCalendar, listCalendars } from '../src/ps/generate.ts';
import { defaultConfig, applyPatch } from '../src/model/defaults.ts';

const cfg = (p: object = {}) => applyPatch(defaultConfig(2027), p as never);

test('génération (émulateur) : 1, 3, 6 et 12 mois, un document chacun, structure racine correcte', async () => {
  for (const n of [1, 3, 6, 12]) {
    const ps = new MockPhotoshop();
    installMock(ps);
    const r = await generate(cfg({ period: { monthCount: n } }));
    assert.equal(r.documents, 1);
    assert.equal(r.fallback, false, `${n} mois`);
    const doc = ps.docs[0];
    const roots = doc.root.kids.filter((l) => l.group);
    assert.equal(roots.length, 1);
    assert.equal(roots[0].kids.filter((k) => /^\d\d — /.test(k.name)).length, n);
  }
});

test('génération (émulateur) : un mois par document et recto-verso', async () => {
  const ps = new MockPhotoshop();
  installMock(ps);
  const r = await generate(cfg({ period: { monthCount: 3 }, page: { monthsPerPage: 1 }, generation: { duplex: true } }));
  assert.equal(r.documents, 6);
  assert.equal(ps.docs.length, 6);
  assert.equal(r.undo.docIds.length, 6);
});

test('annulation (émulateur) : documents non modifiés fermés, documents modifiés conservés', async () => {
  const ps = new MockPhotoshop();
  installMock(ps);
  const r = await generate(cfg({ period: { monthCount: 2 }, page: { monthsPerPage: 1 } }));
  assert.equal(ps.docs.length, 2);
  // L'utilisateur retouche le second document après la génération.
  const touched = ps.docs[1];
  touched.exec({ _obj: 'make', _target: [{ _ref: 'layer' }], using: { _obj: 'layer', name: 'Retouche' } });
  const u = await undoGeneration(r.undo);
  assert.equal(u.closed, 1);
  assert.deepEqual(u.keptModified, [touched.title]);
  assert.equal(ps.docs.length, 1);
  assert.equal(ps.docs[0], touched, 'le document retouché est resté ouvert');
});

test('annulation (émulateur) : calendrier inséré retiré, calques de l’utilisateur intacts', async () => {
  const ps = new MockPhotoshop();
  installMock(ps);
  const doc = ps.newDoc(3000, 2000, 'Affiche client');
  const user: MockLayer = { id: ps.allocId(), name: 'Logo client', group: false, visible: true, parent: doc.root, kids: [] };
  doc.root.kids.unshift(user);
  const r = await generate(cfg({ generation: { target: 'activeDocument' } }));
  assert.ok(r.undo.inserted);
  assert.equal(doc.root.kids.length, 3);
  const u = await undoGeneration(r.undo);
  assert.equal(u.removed, 1);
  assert.deepEqual(doc.root.kids.map((l) => l.name), ['Logo client', 'Arrière-plan']);
});

test('fermeture après export (émulateur) : documents fermés après l’historique, sans erreur', async () => {
  const ps = new MockPhotoshop();
  installMock(ps);
  const r = await generate(cfg({ period: { monthCount: 2 }, page: { monthsPerPage: 1 } }), undefined, { folder: {}, formats: [], closeAfterExport: true, jpegQuality: 12, pdfPreset: '' });
  assert.equal(r.documents, 2);
  assert.equal(ps.docs.length, 0, 'documents fermés');
  assert.deepEqual(r.undo.docIds, [], 'rien à annuler : documents déjà fermés');
});

test('mise à jour (émulateur) : ancienne version conservée, masquée, sous la nouvelle', async () => {
  const ps = new MockPhotoshop();
  installMock(ps);
  await generate(cfg({ period: { monthCount: 1 } }));
  const doc = ps.docs[0];
  const [cal] = await listCalendars();
  assert.ok(cal);
  // Retouche manuelle dans le calendrier
  const old = doc.byId(cal.rootId) as MockLayer;
  old.kids[0].name = 'Titre retouché à la main';
  const r = await updateCalendar(cal.rootId, (c) => ({ ...c, period: { ...c.period, startYear: 2028 } }));
  assert.ok(r.warnings.some((w) => w.includes('version précédente')));
  const tops = doc.root.kids.filter((l) => l.group);
  assert.equal(tops.length, 2);
  assert.ok(tops[0].name.includes('2028'), tops[0].name);
  assert.ok(tops[1].name.includes('version précédente'));
  assert.equal(tops[1].visible, false);
  assert.equal(tops[1].kids[0].name, 'Titre retouché à la main', 'retouche conservée');
  const list = await listCalendars();
  assert.equal(list.length, 1);
  assert.equal(list[0].rootId, tops[0].id);
});
