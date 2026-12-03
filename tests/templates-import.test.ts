import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeUserTemplates } from '../src/model/templates.ts';
import { applyPatch, defaultConfig } from '../src/model/defaults.ts';

test('modèles personnels : entrées invalides ignorées', () => {
  const out = sanitizeUserTemplates([null, 1, 'x', [], { name: 'sans config' }, { config: null }, { config: [] }, { config: 'a' }]);
  assert.deepEqual(out, []);
  assert.deepEqual(sanitizeUserTemplates(null), []);
  assert.deepEqual(sanitizeUserTemplates({ config: {} }), []);
});

test('modèles personnels : champs texte contrôlés, marqués user', () => {
  const [t] = sanitizeUserTemplates([{ id: 42, name: 7, description: { a: 1 }, category: null, config: { period: { monthCount: 6 } } }]);
  assert.equal(typeof t.id, 'string');
  assert.equal(t.name, 'Modèle importé');
  assert.equal(t.description, '');
  assert.equal(t.category, 'Minimaliste');
  assert.equal(t.user, true);
  assert.equal(applyPatch(defaultConfig(2027), t.config).period.monthCount, 6);
});
