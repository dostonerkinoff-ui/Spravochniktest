import type { Place } from '../../domain/types';
import { kindOf } from '../data/points';
import type { FastCar } from './types';
import { CAR_STATS, type CarStat } from './vehicle-stats';

/**
 * Where a car can be found, by matching its name against the point base.
 *
 * A stock model matches a "vehicle spawn" point with the same make, year and model, a "vehicle
 * request" for it, and the standout cars that carry its name ("Progen Honeycomb Emerus" under
 * the Progen Emerus). Matching is by whole words, and the longest model name wins, so a
 * "Dominator GT" never lands under the plain "Dominator". It is a match of names: the base
 * does not say which model year a standout car is built from, and the interface words it so.
 */
export interface CarPlaces {
  /** Where the stock model spawns. */
  spawns: Place[];
  /** One-of-a-kind cars with the model in their name. */
  standouts: Place[];
  /** Orders for the model from a mod shop owner. */
  requests: Place[];
}

const YEAR = /^\d{2}$/;
const BODY_WORDS = new Set(['utv']);

export function carWords(text: string): string[] {
  return text
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[Üü]/g, 'u')
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .split(/[^a-z0-9-]+/)
    .filter(Boolean);
}

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((word) => b.includes(word));
const within = (part: readonly string[], whole: readonly string[]) => part.every((word) => whole.includes(word));

interface Model {
  car: CarStat;
  words: string[];
  /** The name without its year: standout cars usually drop it. */
  core: string[];
  year: string | null;
}

const MODELS: Model[] = CAR_STATS.map((car) => {
  const words = carWords(car.name);
  return { car, words, core: words.filter((word) => !YEAR.test(word)), year: words.find((word) => YEAR.test(word)) ?? null };
});

/** The stock model a standout car is built from, if the stat table has it. */
function modelOfStandout(place: Place): Model | null {
  const title = carWords(place.title);
  const fits = MODELS.filter((model) => within(model.core, title));
  if (!fits.length) return null;
  const longest = Math.max(...fits.map((model) => model.core.length));
  const best = fits.filter((model) => model.core.length === longest);
  if (best.length === 1) return best[0]!;
  // Two model years share a name: the year in the title or the description decides.
  const text = `${place.title} ${place.description}`;
  const dated = best.find((model) => model.year && new RegExp(`['’]${model.year}\\b`).test(text));
  return dated ?? best.find((model) => !model.year) ?? null;
}

export function buildCarPlaces(places: readonly Place[]): Map<string, CarPlaces> {
  const result = new Map<string, CarPlaces>(CAR_STATS.map((car) => [car.id, { spawns: [], standouts: [], requests: [] }]));
  for (const place of places) {
    const kind = kindOf(place);
    if (kind === 'standout-vehicle') {
      const model = modelOfStandout(place);
      if (model) result.get(model.car.id)!.standouts.push(place);
    } else if (kind === 'vehicle-spawn' || kind === 'vehicle-request') {
      const title = carWords(place.title);
      // The title must be the model itself: a colour in brackets is already dropped, and the
      // only extra word accepted is the body type the base adds to one buggy ("UTV").
      const plain = title.filter((word) => !BODY_WORDS.has(word));
      const model = MODELS.find((item) => sameSet(item.words, plain));
      if (model) result.get(model.car.id)![kind === 'vehicle-spawn' ? 'spawns' : 'requests'].push(place);
    }
  }
  return result;
}

/** The map point of a car from the fastest-cars list: a standout car titled "Make Nickname Model". */
export function placeOfFastCar(car: FastCar, places: readonly Place[]): Place | null {
  const wanted = carWords(`${car.make} ${car.name}`);
  const kind = car.set ? 'standout-vehicle' : 'vehicle-spawn';
  return places.find((place) => kindOf(place) === kind && sameSet(carWords(place.title), wanted)) ?? null;
}

/** The "Set: Street Racer" line the base puts in front of a standout car's description. */
export function standoutSet(place: Pick<Place, 'description'>): string | null {
  return /^Set:\s*([^;]+);/.exec(place.description)?.[1]?.trim() ?? null;
}
