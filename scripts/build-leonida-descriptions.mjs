// Builds the Russian text file the companion loads next to the point base: descriptions and names.
// Usage: node scripts/build-leonida-descriptions.mjs [--date=YYYY-MM-DD]
// Source of truth: data/sources/translations/leonida-descriptions.ru.json and leonida-names.ru.json
// (English → Russian pairs).
// Nothing is rewritten here. The script only checks the pairs against the point base and
// re-keys them, so a description with a wrong number or a missing translation stops the build.
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pointsPath = join(root, 'public/data/leonida/points.v1.json');
const pairsPath = join(root, 'data/sources/translations/leonida-descriptions.ru.json');
const namesPath = join(root, 'data/sources/translations/leonida-names.ru.json');
// Rule-made lines for proper names (scripts/build-leonida-auto-names.mjs); hand-made pairs win.
const autoNamesPath = join(root, 'data/sources/translations/leonida-names.auto.ru.json');
const outPath = join(root, 'public/data/leonida/descriptions.ru.v1.json');
const dateArg = process.argv.slice(2).find((value) => value.startsWith('--date='))?.slice(7);

/** Same key as src/companion/data/descriptions.ts (cyrb53, base 36). Keep the two in step. */
export function textKey(text) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** Every run of digits, sorted: safe codes, sums and counts must survive translation unchanged. */
export const digitRuns = (text) => (text.match(/\d+/g) ?? []).sort().join(' ');

// The app has no point base of its own yet; without it and the translation pairs there is nothing to build.
for (const path of [pointsPath, pairsPath, namesPath]) {
  if (!existsSync(path)) {
    console.log(`No ${path.slice(root.length + 1)}: nothing to build.`);
    process.exit(0);
  }
}
const points = JSON.parse(await readFile(pointsPath, 'utf8'));
const source = JSON.parse(await readFile(pairsPath, 'utf8'));
if (source.schema !== 'leonida-description-translations' || !Array.isArray(source.pairs))
  throw new Error('The translation source has an unexpected shape.');

const russian = new Map();
const errors = [];
for (const pair of source.pairs) {
  const [english, text] = pair;
  if (typeof english !== 'string' || typeof text !== 'string' || !english.trim() || !text.trim()) {
    errors.push(`empty pair: ${JSON.stringify(pair).slice(0, 80)}`);
    continue;
  }
  if (russian.has(english)) errors.push(`duplicate source text: ${english.slice(0, 60)}`);
  if (digitRuns(english) !== digitRuns(text))
    errors.push(`numbers differ: ${english.slice(0, 70)} → ${text.slice(0, 70)}`);
  if (!/[А-Яа-яЁё]/.test(text) && english.split(/\s+/).length > 3)
    errors.push(`looks untranslated: ${english.slice(0, 70)}`);
  russian.set(english, text);
}

const entries = {};
const keys = new Map();
let described = 0;
const missing = new Set();
for (const point of points.points) {
  const description = typeof point[5] === 'string' ? point[5].trim() : '';
  if (!description) continue;
  described += 1;
  const text = russian.get(description);
  if (!text) {
    missing.add(description);
    continue;
  }
  const key = textKey(description);
  const seen = keys.get(key);
  if (seen !== undefined && seen !== description) errors.push(`key collision: ${key}`);
  keys.set(key, description);
  entries[key] = text;
}
// Names: only the generic part of a name is translated (kind of object, hint in brackets, event
// name); proper names stay as they are, so most pairs differ from the source in a word or two.
const nameSource = JSON.parse(await readFile(namesPath, 'utf8'));
if (nameSource.schema !== 'leonida-name-translations' || !Array.isArray(nameSource.pairs))
  throw new Error('The name translation source has an unexpected shape.');
const titles = new Set(points.points.map((point) => point[1]));
const names = {};
let unusedNames = 0;
for (const [english, text] of nameSource.pairs) {
  if (typeof english !== 'string' || typeof text !== 'string' || !text.trim() || text === english) {
    errors.push(`bad name pair: ${String(english).slice(0, 60)}`);
    continue;
  }
  if (digitRuns(english) !== digitRuns(text)) errors.push(`numbers differ in a name: ${english} → ${text}`);
  if (!/[А-Яа-яЁё]/.test(text)) errors.push(`name looks untranslated: ${english}`);
  if (!titles.has(english)) {
    unusedNames += 1;
    continue;
  }
  const key = textKey(english);
  if (Object.hasOwn(names, key)) errors.push(`name key collision: ${english}`);
  names[key] = text;
}
// Proper names the hand-made list leaves alone get a rule-made Russian line.
const autoSource = JSON.parse(await readFile(autoNamesPath, 'utf8'));
if (autoSource.schema !== 'leonida-name-translations' || !Array.isArray(autoSource.pairs))
  throw new Error('The rule-made name source has an unexpected shape.');
let autoNames = 0;
for (const [english, text] of autoSource.pairs) {
  if (typeof english !== 'string' || typeof text !== 'string' || !text.trim() || text === english) {
    errors.push(`bad rule-made name pair: ${String(english).slice(0, 60)}`);
    continue;
  }
  if (!titles.has(english)) continue;
  const key = textKey(english);
  if (Object.hasOwn(names, key)) continue;
  if (digitRuns(english) !== digitRuns(text)) errors.push(`numbers differ in a rule-made name: ${english} → ${text}`);
  if (!/[А-Яа-яЁё]/.test(text)) errors.push(`rule-made name has no Russian word: ${english}`);
  // The original must stay readable inside the line: nothing of a proper name is lost.
  names[key] = text;
  autoNames += 1;
}
const unnamed = [...titles].filter((title) => !Object.hasOwn(names, textKey(title)));
if (unnamed.length) errors.push(`${unnamed.length} point name(s) have no Russian line, e.g. ${unnamed.slice(0, 3).join(' | ')}`);
for (const description of [...missing].slice(0, 10)) errors.push(`no translation: ${description.slice(0, 90)}`);
if (missing.size > 10) errors.push(`…and ${missing.size - 10} more without a translation`);
if (errors.length) {
  console.error(errors.join('\n'));
  throw new Error(`The description translations failed ${errors.length} check(s).`);
}
const unused = source.pairs.filter(([english]) => !keys.has(textKey(english))).length;

const output = {
  schema: 'leonida-descriptions',
  version: 1,
  lang: 'ru',
  generated: dateArg ?? source.date,
  // Shown in the app next to every translated description.
  machineTranslated: true,
  translatedBy: source.translatedBy,
  source: { sha256: points.source?.sha256 ?? '', records: points.points.length, described },
  entries: Object.fromEntries(Object.entries(entries).sort(([a], [b]) => (a < b ? -1 : 1))),
  names: Object.fromEntries(Object.entries(names).sort(([a], [b]) => (a < b ? -1 : 1))),
};
await writeFile(outPath, `${JSON.stringify(output)}\n`);
console.log(
  `Wrote ${Object.keys(entries).length} Russian descriptions for ${described} described points` +
    (unused ? ` (${unused} pair(s) no longer used by the base)` : '') +
    ` and ${Object.keys(names).length} Russian names (${autoNames} of them rule-made)` +
    (unusedNames ? ` (${unusedNames} name pair(s) no longer used)` : '') +
    '.',
);
