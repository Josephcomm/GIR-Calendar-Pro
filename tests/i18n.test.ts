import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, N_, SOURCE_LANGUAGE, decimal, detectLanguage, dictionary, getLanguage, onLanguageChange, setLanguage, t } from '../src/i18n/i18n.ts';
// @ts-expect-error — outil Node en JavaScript, sans déclaration de types
import { extractKeys } from '../scripts/i18n-keys.mjs';
// @ts-expect-error — outil Node en JavaScript, sans déclaration de types
import { scanUnwrapped } from '../scripts/i18n-scan.mjs';

const { keys } = extractKeys('src') as { keys: Map<string, string>; dynamic: string[] };
const placeholders = (s: string): string => (s.match(/\{\w+\}/g) ?? []).sort().join(',');

test('i18n : le code contient des textes marqués', () => {
  assert.ok(keys.size > 500, `seulement ${keys.size} textes trouvés`);
});

for (const { code } of LANGUAGES.filter((l) => l.code !== SOURCE_LANGUAGE)) {
  test(`i18n ${code} : chaque texte a une traduction, aucune clé obsolète`, () => {
    const dict = dictionary(code);
    assert.ok(dict, `dictionnaire ${code} non enregistré`);
    const missing = [...keys.keys()].filter((k) => !(k in dict));
    const extra = Object.keys(dict).filter((k) => !keys.has(k));
    assert.deepEqual(missing, [], `textes sans traduction ${code} (node scripts/i18n-keys.mjs ${code})`);
    assert.deepEqual(extra, [], `clés ${code} absentes du code`);
  });

  test(`i18n ${code} : paramètres {n}, espaces de bord et sauts de ligne conservés`, () => {
    const dict = dictionary(code) ?? {};
    for (const [k, v] of Object.entries(dict)) {
      assert.equal(placeholders(v), placeholders(k), `paramètres différents : ${k}`);
      assert.equal(v.startsWith(' '), k.startsWith(' '), `espace initial : ${k}`);
      assert.equal(v.endsWith(' '), k.endsWith(' '), `espace final : ${k}`);
      assert.equal(v.split('\n').length, k.split('\n').length, `sauts de ligne : ${k}`);
      assert.ok(v.trim() !== '' || k.trim() === '', `traduction vide : ${k}`);
    }
  });
}

test('i18n : aucun texte français affiché sans t() ni N_()', () => {
  // Exceptions : identifiants internes (noms de calques Photoshop, valeurs stockées, journaux console).
  const allowed = new Set([
    'Mes modèles', 'non vérifié', 'Année', 'ANNÉE', 'Retouche simulée', 'Témoin utilisateur',
    'Numéros de semaine', 'Jours fériés', 'Événements', 'Arrière-plan', 'Séparateurs', 'Événement ',
    'Semaine alternée ', 'Séparateur V', 'Séparateur H',
  ]);
  const found = (scanUnwrapped('src', allowed) as { where: string; text: string }[])
    .filter((x) => !x.text.startsWith('[GIR Calendar]'));
  assert.deepEqual(found, []);
});

test('i18n : t() traduit, remplace les paramètres et retombe sur le français', () => {
  const before = getLanguage();
  try {
    setLanguage('fr');
    assert.equal(t('Générer le calendrier'), 'Générer le calendrier');
    assert.equal(t('{0} mois', { 0: 12 }), '12 mois');
    setLanguage('en');
    assert.equal(t('Générer le calendrier'), 'Generate calendar');
    assert.equal(t('{0} mois', { 0: 12 }), '12 months');
    assert.equal(t('Texte absent du dictionnaire'), 'Texte absent du dictionnaire');
    assert.equal(t('{0} : {1}', { 0: 'a' }), '{0} : {1}'.replace('{0}', 'a'));
    assert.equal(N_('Disposition'), 'Disposition');
  } finally {
    setLanguage(before);
  }
});

test('i18n : séparateur décimal selon la langue', () => {
  const before = getLanguage();
  try {
    setLanguage('fr');
    assert.equal(decimal('2.5'), '2,5');
    setLanguage('en');
    assert.equal(decimal(2.5), '2.5');
  } finally {
    setLanguage(before);
  }
});

test('i18n : détection de la langue du système', () => {
  assert.equal(detectLanguage(['fr_FR']), 'fr');
  assert.equal(detectLanguage(['fr-CA', 'en-US']), 'fr');
  assert.equal(detectLanguage(['en-GB']), 'en');
  assert.equal(detectLanguage(['de-DE', 'fr-BE']), 'fr');
  assert.equal(detectLanguage(['de-DE', 'ja']), 'en');
  assert.equal(detectLanguage([undefined, null, '', 'EN_us.UTF-8']), 'en');
  assert.equal(detectLanguage([]), 'en');
});

test('i18n : changement de langue notifié une seule fois, code inconnu ignoré', () => {
  const before = getLanguage();
  const seen: string[] = [];
  const off = onLanguageChange((l) => seen.push(l));
  try {
    setLanguage('fr');
    setLanguage('en');
    setLanguage('en');
    assert.equal(setLanguage('xx'), 'en');
    setLanguage('FR');
    assert.deepEqual(seen.filter(Boolean).slice(-2), ['en', 'fr']);
  } finally {
    off();
    setLanguage(before);
  }
});
