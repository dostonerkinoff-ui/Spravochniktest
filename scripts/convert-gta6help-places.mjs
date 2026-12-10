// Turns the GTA6Help place list into this app's source format.
// Usage: node scripts/convert-gta6help-places.mjs <path to places.csv of gta6-leonida-data>
// Output: data/sources/gtavimap/points.json  rows the list marks as coming from GTAVIMap
//         data/sources/gta6help/points.json  the few places GTA6Help placed itself (CC BY 4.0)
//         and the Russian pairs for safe codes, added to the pairs already written.
//
// GTADB rows are not taken: they are already in the app from GTADB itself.
// Nothing is moved or rewritten: id, name and X/Y are copied; the category is renamed to this app's
// slug; of the notes of GTAVIMap rows only a safe's code is kept, as the list writes it.
//
// Of GTA6Help's own 98 places only those the base does not already hold are taken. Its 84 clothing
// and shoe shops are the same shops GTAVIMap lists at their exact spots (the list itself says its
// own positions are good "to about a city block"), so taking both would draw every shop twice.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'data/sources/gtavimap');
const ownDir = join(root, 'data/sources/gta6help');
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

/** GTA6Help's own category → this app's category. Its shop categories are left out on purpose. */
export const OWN_CATEGORY = {
  'car-meets': 'car-meet',
  'easter-eggs': 'easter-egg',
  'unique-weapons': 'unique-weapon',
  'standout-vehicles': 'standout-vehicle',
  'rare-animals': 'rare-animal',
};

/** Own rows GTAVIMap already covers with a measured spot, and why each is left out. */
export const OWN_COVERED = {
  'gta6help:cursed-knife-wreck': 'GTAVIMap marks the wreck itself ("3. Wreck - Cursed Knife").',
  'gta6help:unique-swamp-alligator': 'GTAVIMap records where the animal appears ("Unique Swamp Alligator habitat").',
};

/** How the list says a place was put on the map, said once on its card. */
const PLACED = {
  screenshot_derived: 'Placed from the in-game map shown in published guides.',
  description_derived: 'Placed from a written description.',
};

export function convertOwn(rows) {
  const records = [];
  let shops = 0;
  let covered = 0;
  for (const row of rows) {
    if (row.source !== 'gta6help') continue;
    if (row.group === 'Clothing and shoe stores') {
      shops += 1;
      continue;
    }
    if (OWN_COVERED[row.key]) {
      covered += 1;
      continue;
    }
    const category = OWN_CATEGORY[row.category];
    if (!category) throw new Error(`No category for GTA6Help's own "${row.category}" (${row.key}: ${row.name}).`);
    const x = Number(row.x);
    const y = Number(row.y);
    if (!row.key || !row.name || !Number.isFinite(x) || !Number.isFinite(y)) throw new Error(`Broken row: ${row.key}`);
    const placed = PLACED[row.verification];
    if (!placed) throw new Error(`Unknown way of placing "${row.verification}" (${row.key}).`);
    const note = row.note ? `${row.note.replace(/\.$/, '')}.` : '';
    const id = `g6h:${row.key.replace(/^[a-z0-9-]+:/, '').replace(/[^a-zA-Z0-9_-]/g, '-')}`;
    records.push({ id, name: row.name, category, x, y, description: [placed, note].filter(Boolean).join(' ') });
  }
  return { records, shops, covered };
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
  const rows = parseCsv(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  const records = convert(rows);
  await mkdir(outDir, { recursive: true });
  await writeFile(join(outDir, 'points.json'), `${JSON.stringify(records, null, 1)}\n`);
  const own = convertOwn(rows);
  await mkdir(ownDir, { recursive: true });
  await writeFile(join(ownDir, 'points.json'), `${JSON.stringify(own.records, null, 1)}\n`);
  // Safe codes are added to the Russian pairs already written; other pairs are made by hand and stay.
  const codes = [...new Set(records.map((record) => record.description).filter(Boolean))].sort();
  let pairs = [];
  try {
    pairs = JSON.parse(await readFile(pairsPath, 'utf8')).pairs ?? [];
  } catch {
    // No pairs yet: the file is written below.
  }
  const known = new Set(pairs.map(([english]) => english));
  for (const code of codes) if (!known.has(code)) pairs.push([code, code.replace(/^Code /, 'Код: ')]);
  await mkdir(dirname(pairsPath), { recursive: true });
  await writeFile(pairsPath, `${JSON.stringify({ schema: 'leonida-description-translations', pairs }, null, 1)}\n`);
  console.log(`Converted ${records.length} places, ${new Set(records.map((record) => record.category)).size} categories, ${codes.length} safe codes.`);
  console.log(`GTA6Help's own: ${own.records.length} places taken (${own.shops} shops and ${own.covered} places are already in the base from GTAVIMap).`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
