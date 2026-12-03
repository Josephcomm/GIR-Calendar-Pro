// Outil de migration (développeurs) : entoure de t() les textes destinés à l'utilisateur d'un fichier TypeScript.
// Les gabarits `… ${x} …` deviennent t('… {0} …', { 0: x }). Relire le résultat : l'outil est heuristique.
// Usage : node scripts/i18n-wrap.mjs <fichier.ts> [--dry]
import ts from 'typescript';
import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2];
const dry = process.argv.includes('--dry');
const src = readFileSync(file, 'utf8');
const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);

const SKIP = new Set(['Aa', 'AA', 'aa', 'Ab', 'mm', 'cm', 'px', 'PSD', 'PNG', 'JPEG', 'PDF', 'Photoshop', 'GIR Calendar Pro', '#RRGGBB', '#rrggbb', 'ArialMT']);
/** Fonctions dont le 1er argument est un identifiant (chemin, nom d'icône, balise…), jamais un texte. */
const ID_FIRST_ARG = new Set(['icon', 'P', 'L', 'S', 'UI', 'change', 'h', 'getPath', 'setPath', 'querySelector', 'addEventListener', 'removeEventListener', 'setAttribute', 'getAttribute', 'require', 'add', 'remove', 'toggle', 'contains', 'setIcon', 'setTone', 'includes', 'getItem', 'setItem', 'removeItem', 'disc', 'iconButton', 'toLocaleString', 'toLocaleUpperCase', 'localeCompare', 'find']);
const ID_PROPS = new Set(['value', 'class', 'id', 'iconName', 'kind', 'type', 'role', 'style', 'tabindex', 'code', 'level', 'category', 'theme', '_obj', '_enum', '_value', '_property', '_ref', '_kind']);
const human = (v) => !SKIP.has(v) && /[a-zà-ÿ]/i.test(v) && (/\s/.test(v) || /[éèêàçùôîûœÉÀ«»’…]/.test(v) || /^[A-ZÉ][a-zéèêàç]/.test(v)) && !/^[\w-]+(\.[\w-]+)+$/.test(v);
const quote = (s) => `'${s.split('\\').join('\\\\').split("'").join("\\'").split('\n').join('\\n')}'`;

function calleeName(call) {
  const e = call.expression;
  if (ts.isIdentifier(e)) return e.text;
  if (ts.isPropertyAccessExpression(e)) return e.name.text;
  return '';
}

function excluded(node) {
  const p = node.parent;
  if (!p) return true;
  if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isLiteralTypeNode(p)) return true;
  if (ts.isPropertyAssignment(p) && p.name === node) return true;
  if (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.EqualsToken && /className|templateCategory|fontFamily|style\./.test(p.left.getText(sf))) return true;
  if (ts.isArrayLiteralExpression(p) && ts.isPropertyAccessExpression(p.parent) && p.parent.name.text === 'includes') return true;
  if (ts.isElementAccessExpression(p) || ts.isCaseClause(p)) return true;
  if (ts.isBinaryExpression(p) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken].includes(p.operatorToken.kind)) return true;
  if (ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && ID_PROPS.has(p.name.text)) return true;
  if (ts.isCallExpression(p)) {
    const n = calleeName(p);
    if (n === 't' || n === 'N_') return true;
    if (ID_FIRST_ARG.has(n) && p.arguments.indexOf(node) === 0) return true;
    if (n === 'h' || n === 'getPath' || n === 'change' || n === 'saveTextFile' && p.arguments.indexOf(node) === 0) return true;
  }
  for (let a = p; a; a = a.parent) {
    if (ts.isCallExpression(a) && ts.isPropertyAccessExpression(a.expression) && ts.isIdentifier(a.expression.expression) && a.expression.expression.text === 'console') return true;
  }
  return false;
}

const edits = [];
function visit(node) {
  if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && human(node.text) && !excluded(node)) {
    edits.push({ start: node.getStart(sf), end: node.getEnd(), text: `t(${quote(node.text)})`, src: node.text });
    return;
  }
  if (ts.isTemplateExpression(node) && !excluded(node)) {
    const literal = [node.head.text, ...node.templateSpans.map((s) => s.literal.text)].join(' ');
    if (human(literal) && /[a-zà-ÿ]{2,}/i.test(literal)) {
      let key = node.head.text;
      const params = node.templateSpans.map((s, i) => {
        key += `{${i}}${s.literal.text}`;
        return `${i}: ${s.expression.getText(sf)}`;
      });
      edits.push({ start: node.getStart(sf), end: node.getEnd(), text: `t(${quote(key)}, { ${params.join(', ')} })`, src: key });
      return;
    }
  }
  ts.forEachChild(node, visit);
}
visit(sf);

let out = src;
for (const e of edits.slice().sort((a, b) => b.start - a.start)) out = out.slice(0, e.start) + e.text + out.slice(e.end);
if (!dry) writeFileSync(file, out);
console.log(edits.map((e) => `${sf.getLineAndCharacterOfPosition(e.start).line + 1}: ${e.src}`).join('\n'));
console.error(`${edits.length} texte(s) ${dry ? 'détecté(s)' : 'entouré(s)'} dans ${file}`);
