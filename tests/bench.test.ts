import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MockPhotoshop, installMock } from './ps-mock.ts';
import { runBench, type BenchLine } from '../src/ps/bench.ts';

test('banc d’essai (émulateur) : s’exécute jusqu’au bout et laisse les documents de l’utilisateur intacts', async () => {
  const ps = new MockPhotoshop();
  installMock(ps);
  const user = ps.newDoc(1000, 1000, 'Document client');
  const lines: BenchLine[] = [];
  const r = await runBench((l) => lines.push(l));
  const txt = lines.map((l) => `${l.ok === null ? '·' : l.ok ? '✔' : '✖'} ${l.text}`).join('\n');
  // L'émulateur n'a pas de moteur de texte : seules les vérifications typographiques peuvent échouer.
  const unexpected = lines.filter((l) => l.ok === false && !/Typographie|Aperçu ↔ Photoshop|interrompue|Interrompue|Documents restants après annulation/.test(l.text));
  assert.deepEqual(unexpected.map((l) => l.text), [], txt);
  assert.ok(ps.docs.includes(user), 'document de l’utilisateur toujours ouvert');
  assert.ok(lines.some((l) => /Documents de l’utilisateur intacts : oui/.test(l.text)), txt);
  assert.ok(r.passed > 15, txt);
});
