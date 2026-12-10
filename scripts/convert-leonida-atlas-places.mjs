// Adds what the GTA6Help list did not carry: the rest of GTAVIMap's places.
// Usage: node scripts/convert-leonida-atlas-places.mjs <path to data/atlas.json of phall1/leonida-atlas>
// Output: data/sources/gtavimap-full/points.json  GTAVIMap places that are not in the base yet
//
// GTA6Help's own places are not taken from here: they come from GTA6Help's own list
// (scripts/convert-gta6help-places.mjs).
//
// Where the data comes from. GTAVIMap (jeanropke) states on its site: "You may reuse the data
// collected by GTAVIMap, subject to the rights of the game's owners." Its site cannot be read from
// the build machine, so the places are taken through the open dataset of Leonida Atlas by phall1
// (github.com/phall1/leonida-atlas, code MIT, data under each source's own terms), which keeps the
// source of every record. Only records marked "gtavimap" are taken.
//
// What is and is not changed. Name and X/Y are copied as they stand; nothing is moved. The category
// is renamed to this app's slug. The description is the source's own, and where several source
// categories share one slug here, the source category's name is put in front of it so the kind is
// not lost. A GTAVIMap place that already stands in the base (same kind within 1.5 game units, the
// base rounds to whole units) is skipped. Ordinary traffic and ordinary wildlife are left out.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Source category → [this app's category, label kept in the description or null]. */
export const CATEGORY = {
  // activities
  'basketball-hoops': ['basketball', null],
  'pool-tables': ['pool-table', null],
  'arcade-machines': ['arcade', null],
  'fishing-hotspots': ['fishing', null],
  'shooting-ranges': ['shooting-range', null],
  gyms: ['gym', null],
  'minigolf-venues': ['mini-golf', null],
  'golf-courses': ['golf', null],
  // amenities
  atms: ['atm', null],
  'keypad-doors': ['keypad-door', null],
  clubs: ['nightclub', null],
  // collectibles
  'scoop-containers': ['scoop-container', null],
  meteorites: ['meteorite', null],
  'cocaine-flamingos': ['cocaine-flamingo', null],
  'ahol-street-art': ['ahol-street-art', null],
  doubloons: ['doubloon', null],
  'reading-collectibles': ['reading', null],
  'luxury-watches': ['luxury-watch', null],
  'waink-curiosities': ['waink-curiosity', null],
  'underwater-discoveries': ['underwater', null],
  'waink-landmarks': ['waink-landmark', null],
  'style-magazines': ['style-magazine', null],
  'waink-sculptures': ['waink-sculpture', null],
  'tattoo-magazines': ['tattoo-magazine', null],
  'wyman-cars': ['wyman-car', null],
  'waink-no-flusher-tags': ['waink-noflusher', null],
  meditations: ['meditation', null],
  'book-swaps': ['book-swap', null],
  'kentons-treasures': ['treasure', "Kenton's Treasures"],
  'unique-playlists': ['playlist', null],
  '1010-murals': ['mural', null],
  'waink-peewees-billboards': ['waink-peewee', null],
  'cards-amhero': ['card-right-wing', null],
  'cards-eduni': ['card-ed-comics', null],
  'cards-jack-of-hearts': ['card-jack-of-hearts', null],
  'cards-nine1nine': ['card-nine1nine', null],
  'cards-ratface': ['card-legends-of-ratface', null],
  'cards-clubfutbol': ['card-vice-city-club-de-futbol', null],
  'cards-hooker': ['card-americas-next-top-hooker', null],
  'cards-corkers': ['card-los-santos-corkers', null],
  'cards-flamingos': ['card-vice-city-flamingos', null],
  'cards-manatees': ['card-vice-city-manatees', null],
  'cards-narcos': ['card-vice-city-narcos', null],
  'cards-panic': ['card-los-santos-panic', null],
  'cards-penetrators': ['card-liberty-city-penetrators', null],
  'cards-pounders': ['card-los-santos-pounders', null],
  'cards-swingers': ['card-liberty-city-swingers', null],
  'cards-wrath': ['card-liberty-city-wrath', null],
  'cards-delights': ['card-delights', null],
  'cards-bywrestling': ['card-backyard-wrestling', null],
  // criminal operations
  'kitty-litter-labs': ['kitty-litter-lab', null],
  criminals: ['gang-compound', null],
  'kolt-associates': ['gang-operation', 'Kolt & Associates'],
  san4san: ['gang-operation', 'San4San'],
  'final-chapter': ['gang-operation', 'Final Chapter'],
  kingfishers: ['gang-operation', 'Kingfishers'],
  'the-guardia-brothers': ['gang-operation', 'The Guardia Brothers'],
  'ptt-youngin': ['gang-operation', 'PTT Youngin$'],
  'la-polilla-negra': ['gang-operation', 'La Polilla Negra'],
  m7: ['gang-operation', 'M7'],
  'additional-illegal-operations': ['gang-operation', null],
  'kirk-effigy': ['easter-egg', "Kirk's Effigies"],
  // food and drink
  bars: ['bar', null],
  'cafes-takeout': ['cafe-takeout', null],
  'food-kiosks': ['food-and-drink', null],
  'street-food': ['street-food', null],
  'juice-bars': ['food-and-drink', 'Juice bar'],
  // mysteries and easter eggs
  'easter-eggs-misc': ['easter-egg', null],
  'vice-city-portal': ['easter-egg', 'Vice City Portal'],
  'easter-eggs-ghost-ship': ['easter-egg', 'Ghost Ship'],
  'skunk-ape-mystery': ['easter-egg', 'Skunk Ape'],
  'moreau-mysteries': ['easter-egg', 'Moreau Mysteries'],
  'grayson-ghost-cat': ['easter-egg', 'Grayson Mystery'],
  'presidential-bunkers': ['easter-egg', 'Presidential Bunkers'],
  'ufo-abduction': ['easter-egg', 'UFO Abduction'],
  'easter-eggs-circles-of-hell': ['easter-egg', 'Circles of Hell'],
  'easter-eggs-dexter': ['easter-egg', 'Dexter'],
  'crab-research-station': ['easter-egg', 'Giant Crab'],
  // racing
  'top-fun-drones': ['drone-race', null],
  'racing-challenges': ['race-challenge', null],
  'thrillbilly-mud-club': ['race', 'Thrillbilly Mud Club'],
  'hit-n-run-vc': ['race', "Hit 'n' Run VC"],
  'animal-crackers': ['race', 'Animal Crackers'],
  'gellhorn-raceway': ['race', 'Gellhorn Raceway'],
  'ambrosia-raceway': ['race', 'Ambrosia Raceway Park'],
  'hamlet-boone-speedway': ['race', 'Boone Speedway'],
  'racing-introductions': ['race', null],
  // robberies and scores
  'keypad-safes': ['safe', null],
  'atm-towables': ['towable-atm', null],
  'convenience-stores': ['convenience-store', null],
  'fast-food': ['food-and-drink', 'Fast food'],
  'pawn-shops': ['pawn-shop', null],
  'liquor-stores': ['liquor-store', null],
  banks: ['bank', null],
  'big-banks': ['bank', 'Big Bank'],
  contacts: ['contact', null],
  'low-end-jewelry-stores': ['jewelry-store', 'Low-End Jewelry Store'],
  'high-end-jewelry-stores': ['jewelry-store', 'High-End Jewelry Store'],
  'jewelry-stores-unclassified': ['jewelry-store', null],
  'payday-loans': ['payday-loan', null],
  // shops and services
  'gun-stores': ['gun-store', null],
  'souvenir-swimwear': ['clothing-souvenir', null],
  'hair-beauty': ['haircut', null],
  electronics: ['electronics', null],
  'casual-street': ['clothing', null],
  footwear: ['footwear', null],
  sportswear: ['clothing-sportswear', null],
  tattoos: ['tattoo', null],
  formal: ['clothing-formal', null],
  shops: ['shop', null],
  thrift: ['clothing-thrift', null],
  // stunts
  'under-bridges': ['under-the-bridge', null],
  'stunt-jumps': ['stunt-jump', null],
  'knife-flights': ['knife-flight', null],
  'base-jumps': ['base-jump', null],
  // transit
  'bus-stops': ['bus-stop', null],
  'train-stations': ['public-transport', 'Train station'],
  'ferry-terminals': ['ferry', null],
  // vehicle services
  'electric-chargers': ['ev-charger', null],
  'gas-stations': ['gas-station', null],
  'vehicle-spawns': ['vehicle-spawn', 'Unique vehicle'],
  'pay-n-spray': ['pay-n-spray', null],
  'mod-shops': ['vehicle-mod-shop', null],
  garages: ['garage', null],
  'purchasable-garages': ['garage', 'Purchasable garage'],
  'car-washes': ['car-wash', null],
  'rental-vehicles': ['vehicle-rental', null],
  // vehicles worth looking for; ordinary traffic is left out (see SKIPPED)
  'standout-vehicles': ['standout-vehicle', null],
  'randy-vehicles': ['vehicle-request', "Randy's list"],
  'moses-vehicles': ['vehicle-request', "Moses's list"],
  'spawn-unique': ['vehicle-spawn', 'Unique'],
  'spawn-super': ['vehicle-spawn', 'Super'],
  'spawn-hyper': ['vehicle-spawn', 'Hyper'],
  'spawn-sports': ['vehicle-spawn', 'Sports'],
  'spawn-sports-classic': ['vehicle-spawn', 'Sports classic'],
  'spawn-luxury': ['vehicle-spawn', 'Luxury'],
  'spawn-classic': ['vehicle-spawn', 'Classic'],
  'spawn-custom': ['vehicle-spawn', 'Custom'],
  'spawn-electric': ['vehicle-spawn', 'Electric'],
  'spawn-convertible': ['vehicle-spawn', 'Convertible'],
  'spawn-muscle': ['vehicle-spawn', 'Muscle'],
  'spawn-helicopter': ['vehicle-spawn', 'Helicopter'],
  'spawn-plane': ['vehicle-spawn', 'Plane'],
  // wildlife worth looking for
  'wildlife-rare': ['rare-animal', null],
  'wildlife-legendary': ['legendary-animal', null],
};

/** Left out on purpose: thousands of ordinary spawn points would bury everything else on the map. */
export const SKIPPED = new Set([
  'fuel-pumps',
  'spawn-boat',
  'spawn-trailer',
  'spawn-industrial',
  'spawn-pickup',
  'spawn-van',
  'spawn-quad-bike',
  'spawn-bicycle',
  'spawn-sedan',
  'spawn-suv',
  'spawn-motorcycle',
  'spawn-off-road',
  'spawn-law-enforcement',
  'spawn-bus',
  'spawn-utility',
  'spawn-truck',
  'spawn-coupe',
  'spawn-drone',
  'spawn-compact',
  'spawn-other',
  'wildlife-land-air',
  'wildlife-aquatic',
  'wildlife-pets',
]);

const sourceIds = (place) => (place.sources ?? []).map((source) => (typeof source === 'string' ? source : source.id));
const round2 = (value) => Math.round(value * 100) / 100;
/** The dataset's id minus its source prefix, made safe for this app's id rule. */
const tail = (id) => id.replace(/^[a-z0-9-]+:/, '').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);

export function convert(atlas, existing) {
  const taken = new Map();
  for (const point of existing) {
    const key = `${point.category}|${Math.round(point.x / 4)}|${Math.round(point.y / 4)}`;
    taken.set(key, [...(taken.get(key) ?? []), point]);
  }
  const inBase = (category, x, y) => {
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (const point of taken.get(`${category}|${Math.round(x / 4) + dx}|${Math.round(y / 4) + dy}`) ?? []) {
          if (Math.hypot(point.x - x, point.y - y) <= 1.5) return true;
        }
      }
    }
    return false;
  };
  const gtavimap = [];
  const unknown = new Map();
  const seen = new Set();
  let skippedOrdinary = 0;
  let already = 0;
  let twins = 0;
  for (const place of atlas.places) {
    const sources = sourceIds(place);
    if (!sources.includes('gtavimap')) continue;
    if (SKIPPED.has(place.category)) {
      skippedOrdinary += 1;
      continue;
    }
    // Every kind of random encounter is one category here; the encounter's name stays as the place's name.
    const mapped = place.category.startsWith('random-encounter-') ? ['random-event', null] : CATEGORY[place.category];
    if (!mapped) {
      unknown.set(place.category, (unknown.get(place.category) ?? 0) + 1);
      continue;
    }
    const [category, label] = mapped;
    const x = round2(place.position.x);
    const y = round2(place.position.y);
    if (inBase(category, x, y)) {
      already += 1;
      continue;
    }
    // The dataset sometimes lists one spot twice under two ids (same name, same position).
    const twin = `${category}|${place.name}|${x}|${y}`;
    if (seen.has(twin)) {
      twins += 1;
      continue;
    }
    seen.add(twin);
    // The dataset marks its cross-links with double square brackets; the words stay, the marks go.
    const own = typeof place.description === 'string' ? place.description.replace(/\[\[|\]\]/g, '').trim() : '';
    const estimated = place.confidence === 'estimated' && !/estimated|about a/i.test(own) ? 'Position is estimated.' : '';
    const description = [label ? `${label}.` : '', own, estimated].filter(Boolean).join(' ');
    gtavimap.push({ id: `gvm:${tail(place.id)}`, name: place.name, category, x, y, ...(description ? { description } : {}) });
  }
  return { gtavimap, unknown, skippedOrdinary, already, twins };
}

async function main() {
  const input = process.argv[2];
  if (!input) throw new Error('Give the path to data/atlas.json of phall1/leonida-atlas.');
  const atlas = JSON.parse(await readFile(input, 'utf8'));
  const existing = JSON.parse(await readFile(join(root, 'data/sources/gtavimap/points.json'), 'utf8'));
  const result = convert(atlas, existing);
  if (result.unknown.size) throw new Error(`Categories without a rule: ${[...result.unknown].map(([id, count]) => `${id} (${count})`).join(', ')}`);
  await mkdir(join(root, 'data/sources/gtavimap-full'), { recursive: true });
  await writeFile(join(root, 'data/sources/gtavimap-full/points.json'), `${JSON.stringify(result.gtavimap, null, 1)}\n`);
  const byCategory = (records) => {
    const counts = new Map();
    for (const record of records) counts.set(record.category, (counts.get(record.category) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).map(([id, count]) => `${id} ${count}`).join(', ');
  };
  console.log(`Dataset built ${atlas.builtAt}.`);
  console.log(`GTAVIMap: ${result.gtavimap.length} new places (${result.already} already in the base, ${result.twins} listed twice, ${result.skippedOrdinary} ordinary spawn points left out).`);
  console.log(byCategory(result.gtavimap));
  const texts = new Set(result.gtavimap.map((record) => record.description).filter(Boolean));
  console.log(`Distinct descriptions: ${texts.size}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
