// Cherche les textes français non marqués pour la traduction dans src/ (hors src/i18n).
// Un littéral est suspect s'il contient une lettre accentuée française ou des guillemets « »
// et n'est pas le premier argument de t()/N_(). Les identifiants internes (noms de calques
// Photoshop, valeurs stockées) sont listés dans ALLOWED.
// Usage : node scripts/i18n-scan.mjs   (utilisé aussi par tests/i18n.test.ts)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const ts = createRequire(join(process.cwd(), 'package.json'))('typescript');

/** Fichiers dont les textes ne sont pas affichés dans le panneau (données, noms de calques). */
const SKIP_FILES = [
  join('src', 'i18n'),
  join('src', 'engine', 'locales.ts'), // noms des mois/jours imprimés sur le calendrier (choisis par l'utilisateur)
  join('src', 'holidays', 'data.ts'), // noms des fêtes imprimés sur le calendrier (langue du pays)
  join('src', 'holidays', 'rules.ts'),
  join('src', 'model', 'templates.ts'), // polices et réglages ; noms/descriptions déjà marqués N_()
  join('src', 'ps', 'naming.ts'),
];

const SUSPECT = /[éèêëàâîïôùûüçÉÈÊÀÂÎÔÙÛÇ«»’]/;

function files(dir) {
  const out = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) out.push(...files(p));
    else if (p.endsWith('.ts') && !SKIP_FILES.some((s) => p.includes(s))) out.push(p);
  }
  return out;
}

export function scanUnwrapped(root = 'src', allowed = new Set()) {
  const found = [];
  for (const f of files(root)) {
    const sf = ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const visit = (n) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && (n.expression.text === 't' || n.expression.text === 'N_')) {
        n.arguments.slice(1).forEach(visit);
        return;
      }
      if (ts.isImportDeclaration(n) || ts.isJSDoc?.(n)) return;
      if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n))
        && SUSPECT.test(n.text) && !allowed.has(n.text)) {
        found.push({ where: `${f}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`, text: n.text });
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return found;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const x of scanUnwrapped()) console.log(`${x.where}  ${JSON.stringify(x.text)}`);
}
