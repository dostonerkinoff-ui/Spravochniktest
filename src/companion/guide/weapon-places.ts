import type { Place } from '../../domain/types';
import { kindOf } from '../data/points';
import type { Weapon } from './types';
import { UNIQUE_WEAPONS, WEAPONS } from './weapons';

/**
 * Where a gun is on the map, by matching the weapons list against the point base.
 *
 * - A gun on sale is matched to the gun shops whose description names the stock it belongs
 *   to ("Inventory: Standard"), and to the points where the same model lies in the world.
 * - A unique (legendary) gun is matched to the point that carries its name.
 *
 * Matching is by whole words and refuses anything doubtful: a point whose title has a word
 * of its own besides the model ("San4San KZ-59") is a variant, not the stock gun, and is left
 * out, and so is a point the base itself calls a unique or special weapon. A gun without a
 * match simply has no map link; nothing is guessed.
 */
export type Stock = 'Standard' | 'Expanded' | 'Hunting';

export interface WeaponPlaces {
  /** Shops that stock the gun, by the stock the base records for each shop. */
  stores: Place[];
  /** Points where the same model lies in the world. */
  spawns: Place[];
}

const MAKERS = [
  'Scorpio',
  'Girardi',
  'Klose',
  'Duke',
  'Schlamm',
  'Fairview',
  'Wortham',
  'Hawk & Little',
  'Zhang Wu',
  'BZI',
  'Deever Tech',
  'Vom Feuer',
  'AdB',
  'Fortune & Son',
  'Shrewsbury',
  'Mason & Keen',
  'Kozlov',
  'Goodwin',
  'Hillinger',
  'Hauners',
];

/** Words a title may add to a model without naming a different gun. */
const GENERIC = new Set([
  'assault',
  'rifle',
  'rifles',
  'sniper',
  'smg',
  'pistol',
  'revolver',
  'shotgun',
  'longarm',
  'small',
  'hunting',
  'game',
  'early',
  'rocket',
  'grenade',
  'launcher',
  'launchers',
  'heavy',
  'knife',
  'bat',
]);

/** "H&L .38 Revolver" → ["hawk", "little", "38", "revolver"]; brackets are dropped, hyphens joined. */
export function gunWords(text: string): string[] {
  return text
    .replace(/\([^)]*\)/g, ' ')
    .toLowerCase()
    .replace(/h&l/g, 'hawk little')
    .replace(/[’'`.]/g, '')
    .replace(/-/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

const MAKER_WORDS = new Set(MAKERS.flatMap((maker) => gunWords(maker)));

interface Model {
  weapon: Weapon;
  /** The model without its maker: "nipper 38", "kz59", "m306 tmr". */
  key: string[];
  maker: string[];
}

const MODELS: Model[] = WEAPONS.map((weapon) => {
  const maker = MAKERS.find((item) => weapon.name.startsWith(`${item} `)) ?? '';
  return { weapon, key: gunWords(weapon.name.slice(maker.length)), maker: gunWords(maker) };
});

const isNumber = (word: string) => /^\d+$/.test(word);

/** The stock gun one part of a title names, or null when the title is not exactly one model. */
function modelOf(part: string): Model | null {
  const words = gunWords(part);
  let best: Model | null = null;
  let bestSize = 0;
  for (const model of MODELS) {
    const names = model.key.filter((word) => !isNumber(word));
    const numbers = model.key.filter(isNumber);
    const titleNumbers = words.filter(isNumber);
    let used: string[];
    if (model.key.every((word) => words.includes(word))) used = model.key;
    // "Gorse Shotgun" for the Gorse 425: the name alone is enough when the title has no number.
    else if (names.length && names.every((word) => words.includes(word) && word.length >= 4) && titleNumbers.length === 0 && numbers.length) used = names;
    else continue;
    // A model that is only a number ("556", "1922", ".38") needs its maker beside it.
    if (!names.length && !model.maker.every((word) => words.includes(word))) continue;
    const rest = words.filter((word) => !used.includes(word) && !MAKER_WORDS.has(word) && !GENERIC.has(word));
    if (rest.length) continue;
    if (used.length > bestSize) {
      best = model;
      bestSize = used.length;
    }
  }
  return best;
}

/** The stock a gun shop keeps, as its description in the base says. */
export function stockOfStore(place: Pick<Place, 'description'>): Stock | 'Limited' | null {
  const match = /Inventory:\s*(Standard|Expanded|Hunting|Limited)/.exec(place.description);
  return match ? (match[1] as Stock | 'Limited') : null;
}

/** Which stocks the "where to buy" line of a gun names. */
export function stocksOf(where: string): Stock[] {
  const text = where.toLowerCase();
  const stocks: Stock[] = [];
  if (text.includes('обычные')) stocks.push('Standard');
  if (text.includes('расширенн')) stocks.push('Expanded');
  if (text.includes('охотнич')) stocks.push('Hunting');
  return stocks;
}

export const STOCK_RU: Record<Stock | 'Limited', string> = { Standard: 'обычный', Expanded: 'расширенный', Hunting: 'охотничий', Limited: 'ограниченный' };

export function buildWeaponPlaces(places: readonly Place[]): Map<string, WeaponPlaces> {
  const result = new Map<string, WeaponPlaces>(WEAPONS.map((weapon) => [weapon.id, { stores: [], spawns: [] }]));
  const stores = places.filter((place) => kindOf(place) === 'ammu-nation');
  for (const weapon of WEAPONS) {
    if (weapon.price === null) continue;
    const stocks = stocksOf(weapon.where);
    result.get(weapon.id)!.stores = stores.filter((store) => {
      const stock = stockOfStore(store);
      return stock !== null && stock !== 'Limited' && stocks.includes(stock);
    });
  }
  for (const place of places) {
    if (kindOf(place) !== 'weapon-spawn') continue;
    // The base files a few unique guns among the ordinary ones and says so in the description.
    if (/\b(unique|special) weapon\b/i.test(place.description)) continue;
    // One point may hold several guns: "Deever Tech DSG, Girardi Super400, Fortune & Son Laird 350".
    for (const part of place.title.split(',')) {
      if (namesUnique(part)) continue;
      const model = modelOf(part);
      if (model) result.get(model.weapon.id)!.spawns.push(place);
    }
  }
  return result;
}

const UNIQUE_KEYS = UNIQUE_WEAPONS.map((weapon) => gunWords(weapon.name));

/** "ES9 (Quarter Mile)" spells the unique Quarter Mile ES9 once its bracket is read as part of the name. */
function namesUnique(part: string): boolean {
  if (!part.includes('(')) return false;
  const words = gunWords(part.replace(/[()]/g, ' '));
  return UNIQUE_KEYS.some((key) => key.length === words.length && key.every((word) => words.includes(word)));
}

/** The points of each unique gun that has any, keyed by the gun's name in the list. */
export function buildUniquePlaces(places: readonly Place[]): Map<string, Place[]> {
  const points = places.filter((place) => kindOf(place) === 'unique-weapon').map((place) => ({ place, words: gunWords(place.title) }));
  const result = new Map<string, Place[]>();
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((word) => b.includes(word));
  for (const weapon of UNIQUE_WEAPONS) {
    const words = gunWords(weapon.name);
    const exact = points.filter((point) => same(point.words, words));
    if (exact.length) {
      result.set(weapon.name, exact.map((point) => point.place));
      continue;
    }
    // The base may add the kind of gun ("Martha's 1922 Pistol") or drop the calibre (".50").
    const near = points.filter((point) => {
      const extraInBase = point.words.filter((word) => !words.includes(word));
      const extraInList = words.filter((word) => !point.words.includes(word));
      return extraInBase.every((word) => GENERIC.has(word)) && extraInList.every((word) => word === '50') && point.words.some((word) => words.includes(word) && !isNumber(word));
    });
    // A near match counts only when it is the only candidate.
    if (near.length === 1) result.set(weapon.name, [near[0]!.place]);
  }
  return result;
}

