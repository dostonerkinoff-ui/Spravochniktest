// Lists the Russian interface wordings that have no Uzbek translation yet.
// Usage: node scripts/list-ui-strings.mjs            wordings missing from src/companion/i18n-uz.json
//        node scripts/list-ui-strings.mjs --all      every wording, as JSON
//
// Uzbek is a dictionary keyed by the Russian wording (src/companion/i18n.ts). This script reads the
// source the way the app uses it: arguments of L(ru, en) and pick(ru, en), data fields named
// ru / ...Ru with an English twin beside them, rows written as [ru, en], category rows and
// constants named ..._RU. A template literal becomes a wording with {0}, {1}... in place of its
// values. Guide texts (missions, tips, bugs) are not interface wordings: they stay in Russian.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'companion');
const files = [];
(function walk(dir) { for (const name of fs.readdirSync(dir)) { const full = path.join(dir, name); if (fs.statSync(full).isDirectory()) walk(full); else if (/\.(ts|tsx)$/.test(name) && !/\.d\.ts$/.test(name)) files.push(full); } })(root);
const CYR = /[А-Яа-яЁё]/;
const out = new Map(); // key -> { en, files:Set, kind }
const SKIP = /^(data\/descriptions\.ts|search\/)/;
const add = (key, en, file, kind) => { if (!key || !CYR.test(key) || SKIP.test(path.relative(root, file))) return; const item = out.get(key) ?? { en: en ?? '', files: new Set(), kind }; if (!item.en && en) item.en = en; item.files.add(path.relative(root, file)); out.set(key, item); };
function text(node, sf) {
  if (!node) return null;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return { value: node.text, pattern: false };
  if (ts.isTemplateExpression(node)) {
    let value = node.head.text; let i = 0;
    for (const span of node.templateSpans) { value += `{${i}}` + span.literal.text; i += 1; }
    return { value, pattern: true, holes: node.templateSpans.map((s) => s.expression.getText(sf)) };
  }
  if (ts.isParenthesizedExpression(node)) return text(node.expression, sf);
  return null;
}
const skipped = [];
for (const file of files) {
  const sf = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  (function visit(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && ['L', 'pick'].includes(node.expression.text) && node.arguments.length === 2) {
      const ru = text(node.arguments[0], sf); const en = text(node.arguments[1], sf);
      if (ru) add(ru.value, en ? en.value : '', file, ru.pattern ? 'pattern' : 'text');
      else if (!/\.ru\b|Ru\b|\[0\]|ru\)/.test(node.arguments[0].getText(sf))) skipped.push(`${path.relative(root, file)}: L(${node.arguments[0].getText(sf).slice(0, 80)}`);
    }
    if (ts.isPropertyAssignment(node) && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name))) {
      const name = node.name.text;
      if (name === 'ru' || /Ru$/.test(name) || /^ru[A-Z]/.test(name)) {
        const ru = text(node.initializer, sf);
        // The English twin sits next to it under the matching name. A lone "ru" is a spelling of a name, not interface text.
        const twin = name === 'ru' ? 'en' : /Ru$/.test(name) ? name.replace(/Ru$/, 'En') : name.replace(/^ru/, 'en');
        const sibling = node.parent.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText(sf) === twin);
        if (ru && sibling) {
          const en = text(sibling.initializer, sf);
          add(ru.value, en ? en.value : '', file, 'data');
        }
        // ru: ['Title', 'Text'] with en: [...] beside it.
        if (!ru && sibling && ts.isArrayLiteralExpression(node.initializer) && ts.isArrayLiteralExpression(sibling.initializer)) {
          node.initializer.elements.forEach((element, index) => {
            const a = text(element, sf); const b = text(sibling.initializer.elements[index], sf);
            if (a) add(a.value, b ? b.value : '', file, 'data');
          });
        }
      }
    }
    // Tables written as rows: [ru, en] and [ru, en, ruHint, enHint], and category rows [id, group, ru, en, ...].
    // Search synonyms (syn: [...]) are words to find a category by, not wordings on the screen.
    const synonyms = Boolean(node.parent) && ts.isPropertyAssignment(node.parent) && node.parent.name.getText(sf) === 'syn';
    if (ts.isArrayLiteralExpression(node) && !synonyms) {
      const cells = node.elements.map((element) => text(element, sf));
      const latin = (cell) => cell && !CYR.test(cell.value) && /[A-Za-z]/.test(cell.value);
      const cyr = (cell) => cell && CYR.test(cell.value);
      const allText = cells.every(Boolean);
      if (allText && (cells.length === 2 || cells.length === 4) && cyr(cells[0]) && latin(cells[1])) add(cells[0].value, cells[1].value, file, 'row');
      if (allText && cells.length === 4 && cyr(cells[2]) && latin(cells[3])) add(cells[2].value, cells[3].value, file, 'row');
      // A category row: two ids, then the Russian and the English name.
      if (cells.length >= 4 && latin(cells[0]) && latin(cells[1]) && cyr(cells[2]) && latin(cells[3])) add(cells[2].value, cells[3].value, file, 'row');
    }
    // Constants named ..._RU: a string, or a table of strings.
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && /_RU$/.test(node.name.text) && node.initializer) {
      const single = text(node.initializer, sf);
      if (single) add(single.value, '', file, 'const');
      if (ts.isObjectLiteralExpression(node.initializer)) for (const property of node.initializer.properties) if (ts.isPropertyAssignment(property)) { const value = text(property.initializer, sf); if (value) add(value.value, '', file, 'const'); }
    }
    ts.forEachChild(node, visit);
  })(sf);
}
const list = [...out].map(([ru, item]) => ({ ru, en: item.en, kind: item.kind, files: [...item.files] }));
if (process.argv.includes('--all')) {
  console.log(JSON.stringify(list, null, 1));
} else {
  const uz = JSON.parse(fs.readFileSync(path.join(root, 'i18n-uz.json'), 'utf8'));
  const missing = list.filter((item) => !uz[item.ru]);
  for (const item of missing) console.log(`${item.files[0]}\t${item.ru}`);
  console.error(`${list.length} wordings, ${missing.length} without an Uzbek translation.`);
}
