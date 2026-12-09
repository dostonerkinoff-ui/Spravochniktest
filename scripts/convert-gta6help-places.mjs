// Turns the GTAVIMap rows of the GTA6Help place list into this app's source format.
// Usage: node scripts/convert-gta6help-places.mjs <path to places.csv of gta6-leonida-data>
// Output: data/sources/gtavimap/points.json and the Russian pairs for safe codes.
//
// Only rows the list marks as coming from GTAVIMap are taken (source "gtavimap"): GTADB rows are
// already in the app from GTADB itself, and the list's own rows are placed by eye, to about a block.
// Nothing is moved or rewritten: id, name and X/Y are copied; the category is renamed to this app's
// slug; of the notes only a safe's code is kept, as the list writes it.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'data/sources/gtavimap');
const pairsPath = join(root, 'data/sources/translations/leonida-descriptions.ru.json');

/** GTA6Help category → this app's category. A category missing here stops the run. */
export const CATEGORY = {
  'ahol-street-art': 'ahol-street-art',
  arcade: 'arcade',
  atms: 'atm',
  banks: 'bank',
  barbers: 'haircut',
  'bars-clubs': 'bar',
  'base-jumps': 'base-jump',
  basketball: 'basketball',
  'book-swaps': 'book-swap',
  'bus-stops': 'bus-stop',
  cafes: 'cafe-takeout',
  'car-washes': 'car-wash',
  'cards-amhero': 'card-right-wing',
  'cards-bywrestling': 'card-backyard-wrestling',
  'cards-clubfutbol': 'card-vice-city-club-de-futbol',
  'cards-corkers': 'card-los-santos-corkers',
  'cards-delights': 'card-delights',
  'cards-eduni': 'card-ed-comics',
  'cards-flamingos': 'card-vice-city-flamingos',
  'cards-hooker': 'card-americas-next-top-hooker',
  'cards-jack-of-hearts': 'card-jack-of-hearts',
  'cards-manatees': 'card-vice-city-manatees',
  'cards-narcos': 'card-vice-city-narcos',
  'cards-nine1nine': 'card-nine1nine',
  'cards-panic': 'card-los-santos-panic',
  'cards-penetrators': 'card-liberty-city-penetrators',
  'cards-pounders': 'card-los-santos-pounders',
  'cards-ratface': 'card-legends-of-ratface',
  'cards-swingers': 'card-liberty-city-swingers',
  'cards-wrath': 'card-liberty-city-wrath',
  'cocaine-flamingos': 'cocaine-flamingo',
  'contact-cars': 'vehicle-request',
  contacts: 'contact',
  'convenience-stores': 'convenience-store',
  'criminal-compounds': 'gang-compound',
  doubloons: 'doubloon',
  'drone-races': 'drone-race',
  'easter-eggs': 'easter-egg',
  electronics: 'electronics',
  'ev-chargers': 'ev-charger',
  'fast-food': 'food-and-drink',
  'ferry-terminals': 'ferry',
  fishing: 'fishing',
  garages: 'garage',
  'gas-stations': 'gas-station',
  golf: 'golf',
  'gun-stores': 'gun-store',
  gyms: 'gym',
  'illegal-operations': 'gang-operation',
  'jewelry-stores': 'jewelry-store',
  'kenton-treasures': 'treasure',
  'knife-flights': 'knife-flight',
  'liquor-stores': 'liquor-store',
  'luxury-watches': 'luxury-watch',
  meditations: 'meditation',
  meteorites: 'meteorite',
  'mini-golf': 'mini-golf',
  'mod-shops': 'vehicle-mod-shop',
  murals: 'mural',
  'pawn-shops': 'pawn-shop',
  'pay-n-spray': 'pay-n-spray',
  'payday-loans': 'payday-loan',
  playlists: 'playlist',
  pool: 'pool-table',
  'race-challenges': 'race-challenge',
  races: 'race',
  'random-events': 'random-event',
  reading: 'reading',
  safes: 'safe',
  'scoop-containers': 'scoop-container',
  'shooting-ranges': 'shooting-range',
  'standout-vehicles': 'standout-vehicle',
  'street-food': 'street-food',
  'stunt-jumps': 'stunt-jump',
  'style-magazines': 'style-magazine',
  'tattoo-magazines': 'tattoo-magazine',
  tattoos: 'tattoo',
  'towable-atms': 'towable-atm',
  'train-stations': 'public-transport',
  'under-the-bridge': 'under-the-bridge',
  underwater: 'underwater',
};

/** WAiNK scans come as one category; the name says which of the app's five kinds a scan is. */
const WAINK = [
  [/^Curiosities:/, 'waink-curiosity'],
  [/^Landmarks:/, 'waink-landmark'],
  [/^Sculptures:/, 'waink-sculpture'],
  [/^No Flusher Tags:/, 'waink-noflusher'],
  [/^Peewees Billboards:/, 'waink-peewee'],
];

/** RFC 4180: quoted fields may hold commas, quotes doubled inside them, and line breaks. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[index + 1] === '\n') index += 1;
      row.push(field);
      field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += char;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...body] = rows;
  return body.map((cells) => Object.fromEntries(header.map((name, index) => [name, cells[index] ?? ''])));
}

export function convert(rows) {
  const records = [];
  for (const row of rows) {
    if (row.source !== 'gtavimap') continue;
    let category = CATEGORY[row.category];
    if (row.category === 'waink-scans') category = WAINK.find(([pattern]) => pattern.test(row.name))?.[1];
    if (!category) throw new Error(`No category for "${row.category}" (${row.key}: ${row.name}).`);
    const x = Number(row.x);
    const y = Number(row.y);
    if (!row.key || !row.name || !Number.isFinite(x) || !Number.isFinite(y)) throw new Error(`Broken row: ${row.key}`);
    const record = { id: row.key, name: row.name, category, x, y };
    // Of the notes only the code of a safe is kept: the other notes are the list's own remarks in English.
    if (category === 'safe' && /^Code \d{3,8}$/.test(row.note)) record.description = row.note;
    records.push(record);
  }
  return records;
}

async function main() {
  const input = process.argv[2];
  if (!input) throw new Error('Give the path to places.csv of the GTA6Help data.');
  const text = await readFile(input, 'utf8');
  // A byte order mark at the start is not part of the first column's name.
  const records = convert(parseCsv(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text));
  await mkdir(outDir, { recursive: true });
  await writeFile(join(outDir, 'points.json'), `${JSON.stringify(records, null, 1)}\n`);
  const codes = [...new Set(records.map((record) => record.description).filter(Boolean))].sort();
  const pairs = codes.map((text) => [text, text.replace(/^Code /, 'Код: ')]);
  await mkdir(dirname(pairsPath), { recursive: true });
  await writeFile(pairsPath, `${JSON.stringify({ schema: 'leonida-description-translations', pairs }, null, 1)}\n`);
  console.log(`Converted ${records.length} places, ${new Set(records.map((record) => record.category)).size} categories, ${codes.length} safe codes.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
