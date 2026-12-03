// Liste les textes à traduire : premiers arguments littéraux de t('…') et N_('…') dans src/.
// Usage : node scripts/i18n-keys.mjs [code-langue]
//   sans argument : affiche toutes les clés (JSON) ;
//   avec un code (ex. en) : affiche les clés absentes ou en trop dans src/i18n/<code>.ts.
// Utilisé aussi par tests/i18n.test.ts.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const ts = createRequire(join(process.cwd(), 'package.json'))('typescript');

function files(dir) {
  const out = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) out.push(...files(p));
    else if (p.endsWith('.ts') && !p.includes(`${join('src', 'i18n')}`)) out.push(p);
  }
  return out;
}

/** Clés trouvées, et appels non analysables (premier argument non littéral). */
export function extractKeys(root = 'src') {
  const keys = new Map();
  const dynamic = [];
  for (const f of files(root)) {
    const sf = ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const visit = (n) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && (n.expression.text === 't' || n.expression.text === 'N_') && n.arguments.length) {
        const a = n.arguments[0];
        const where = `${f}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`;
        if (ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a)) {
          if (!keys.has(a.text)) keys.set(a.text, where);
        } else if (n.expression.text === 'N_') dynamic.push(where);
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return { keys, dynamic };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { keys } = extractKeys();
  const lang = process.argv[2];
  if (!lang) {
    console.log(JSON.stringify([...keys.keys()], null, 2));
  } else {
    const src = readFileSync(join('src', 'i18n', `${lang}.ts`), 'utf8');
    const sf = ts.createSourceFile('d.ts', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const have = new Set();
    const visit = (n) => {
      if (ts.isPropertyAssignment(n) && (ts.isStringLiteral(n.name) || ts.isIdentifier(n.name))) have.add(n.name.text);
      ts.forEachChild(n, visit);
    };
    visit(sf);
    const missing = [...keys.keys()].filter((k) => !have.has(k));
    const extra = [...have].filter((k) => !keys.has(k));
    console.log(`${keys.size} clés · ${missing.length} manquante(s) · ${extra.length} en trop`);
    for (const k of missing) console.log(`MANQUANTE ${JSON.stringify(k)}  (${keys.get(k)})`);
    for (const k of extra) console.log(`EN TROP   ${JSON.stringify(k)}`);
  }
}
