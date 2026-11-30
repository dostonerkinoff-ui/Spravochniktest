import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fitSize, isPhotoKey } from '../../src/companion/data/photos';
import { pointsToPlaces } from '../../src/companion/data/points';
import { buildGuideDocs } from '../../src/companion/guide';
import { guideSource } from '../../src/companion/guide/sources';
import { buildCarPlaces, carWords, placeOfFastCar, standoutSet } from '../../src/companion/guide/vehicle-places';
import { CAR_BY_ID, CAR_CLASSES, CAR_RANKS, CAR_STATS, eraRu, rankCars, shopRu, styleRu } from '../../src/companion/guide/vehicle-stats';
import { FASTEST, VEHICLE_CLASSES } from '../../src/companion/guide/vehicles';
import { buildIndex, search } from '../../src/companion/search/engine';

const base = pointsToPlaces(JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')));
const rank = (id: string) => CAR_RANKS.find((item) => item.id === id)!;

describe('car stat table', () => {
  it('has 127 cars with unique ids and names, every bar inside the in-game scale', () => {
    expect(CAR_STATS).toHaveLength(127);
    expect(new Set(CAR_STATS.map((car) => car.id)).size).toBe(127);
    expect(new Set(CAR_STATS.map((car) => car.name)).size).toBe(127);
    const classes = new Set(CAR_CLASSES.map((item) => item.id));
    for (const car of CAR_STATS) {
      expect(/^[a-z0-9][a-z0-9-]*$/.test(car.id), car.id).toBe(true);
      expect(classes.has(car.cls), car.name).toBe(true);
      for (const value of [car.speed, car.accel, car.road, car.strength, ...(car.offroad === null ? [] : [car.offroad])]) {
        expect(value, car.name).toBeGreaterThanOrEqual(0);
        expect(value, car.name).toBeLessThanOrEqual(10);
      }
    }
    expect(guideSource('playday-cars')?.url).toContain('playday.one');
  });

  it('spells cars the way the game does, not the way the table mistyped them', () => {
    const known = new Set(VEHICLE_CLASSES.flatMap((group) => group.list.map((line) => line.split(' — ')[0]!)));
    const outside = CAR_STATS.filter((car) => !known.has(car.name)).map((car) => car.name);
    // Cars the class catalogue lacks or names differently; each is confirmed by a point of the base.
    expect(outside.sort()).toEqual(
      ['Ascot Paragon', 'Declasse ’64 Mamba GT', 'Gallivanter Baller', 'HVY Wastelander', 'Karin Contender', 'Mer-Can Outlaw', 'Vapid Shifter', 'Vapid ’67 Dominator Buggy'].sort(),
    );
    for (const typo of ['Fathoms', 'Shutzen', 'Runner', 'Declass ', 'Vpaid', 'Grandforma', 'Shafter', 'Chaovs']) {
      expect(CAR_STATS.some((car) => car.name.includes(typo)), typo).toBe(false);
    }
  });

  it('agrees with the second source where the two can be compared', () => {
    // Insider Gaming lists the stock Emerus at 8.3 and the stock Vitello at 8.2.
    for (const [id, name] of [['progen-emerus', 'Emerus'], ['pegassi-vitello', 'Vitello']] as const) {
      expect(CAR_BY_ID.get(id)!.speed).toBe(FASTEST.find((car) => car.name === name)!.speed);
    }
  });

  it('ranks by one bar at a time, best first, and says which rating is its own arithmetic', () => {
    expect(rankCars(rank('road'))[0]!.name).toBe('Progen Emerus');
    expect(rankCars(rank('offroad')).slice(0, 2).map((car) => car.name)).toEqual(['Mer-Can Outlaw', 'BF ’77 Bandito']);
    expect(rankCars(rank('speed'))[0]!.name).toBe('Progen Emerus');
    expect(rankCars(rank('accel'))[0]!.name).toBe('Pegassi Vitello');
    for (const item of CAR_RANKS) {
      const values = rankCars(item).map((car) => item.value(car)!);
      expect([...values].sort((a, b) => b - a)).toEqual(values);
      expect(item.hintRu.length).toBeGreaterThan(20);
    }
    // The car without an off-road bar is left out of off-road lists, not shown as zero.
    expect(rankCars(rank('offroad')).some((car) => car.offroad === null)).toBe(false);
    expect(rankCars(rank('road'))).toHaveLength(127);
    const both = rank('both');
    expect(both.derived).toBe(true);
    expect(CAR_RANKS.filter((item) => item.derived).map((item) => item.id)).toEqual(['both']);
    const toros = CAR_BY_ID.get('pegassi-toros')!;
    expect(both.value(toros)).toBe(Math.min(toros.road, toros.offroad!));
    expect(rankCars(rank('road'), 'pickup').every((car) => car.cls === 'pickup')).toBe(true);
  });

  it('translates the table’s own labels and keeps unknown ones as they are', () => {
    expect(eraRu('1980s Classic')).toBe('1980-е, классика');
    expect(styleRu('Convertible')).toBe('кабриолет');
    expect(shopRu('Hot Rod')).toBe('хот-роды');
    expect(styleRu('Something New')).toBe('Something New');
    for (const car of CAR_STATS) {
      if (car.style) expect(styleRu(car.style), car.style).not.toBe(car.style);
      if (car.shop) expect(shopRu(car.shop), car.shop).not.toBe(car.shop);
      if (car.era) expect(eraRu(car.era), car.era).toMatch(/^\d{4}-е, [а-я]+$/);
    }
  });
});

describe('where a car is on the map', () => {
  const places = buildCarPlaces(base);

  it('finds the stock spawn and the standout cars that carry the model name', () => {
    const emerus = places.get('progen-emerus')!;
    expect(emerus.spawns.map((place) => place.title)).toEqual(['Progen Emerus']);
    expect(emerus.standouts.map((place) => place.title).sort()).toEqual(
      ['Progen Black Widow Emerus', 'Progen Honeycomb Emerus', 'Progen Purple Drank Emerus', 'Progen Royal Ruby Emerus', 'Progen Seaspray Emerus'].sort(),
    );
    expect(places.get('canis-82-crawler')!.requests.map((place) => place.title)).toEqual(["Canis '82 Crawler (Moses' request)"]);
    expect(places.get('mer-can-outlaw')!.spawns.map((place) => place.title)).toEqual(['Mer-Can Outlaw UTV (Purple)']);
  });

  it('never files one model under another with a longer or shorter name', () => {
    const titles = (id: string) => [...places.get(id)!.spawns, ...places.get(id)!.standouts].map((place) => place.title);
    expect(titles('vapid-dominator').some((title) => /ASP|GT\b/.test(title))).toBe(false);
    expect(titles('vapid-dominator-gt')).toEqual(['Vapid Dominator GT']);
    expect(titles('pfister-88-comet').some((title) => title.includes('S2'))).toBe(false);
    // A year in the title sends the car to that model year.
    expect(places.get('vapid-67-dominator-buggy')!.standouts.map((place) => place.title)).toEqual(["Vapid Wyman's '67 Dominator Buggy"]);
    // Every place is used at most once.
    const used = [...places.values()].flatMap((entry) => [...entry.spawns, ...entry.standouts, ...entry.requests].map((place) => place.id));
    expect(new Set(used).size).toBe(used.length);
    for (const entry of places.values()) {
      for (const place of entry.spawns) expect(place.layerId.endsWith('vehicle-spawn')).toBe(true);
      for (const place of entry.standouts) expect(place.layerId.endsWith('standout-vehicle')).toBe(true);
    }
  });

  it('gives every car of the fastest list its point, with the set the list names', () => {
    for (const car of FASTEST) {
      const place = placeOfFastCar(car, base);
      expect(place, car.name).toBeTruthy();
      if (car.set) expect(standoutSet(place!), car.name).toBe(car.set);
    }
  });

  it('compares names by whole words, without years in brackets or apostrophes', () => {
    expect(carWords("Annis '95 Hellion")).toEqual(carWords('Annis ’95 Hellion'));
    expect(carWords('Pfister Comet S2 (orange)')).toEqual(['pfister', 'comet', 's2']);
    expect(carWords('Übermacht Apoc')).toEqual(['ubermacht', 'apoc']);
    expect(standoutSet({ description: 'Set: Street Racer; Black Emerus.' })).toBe('Street Racer');
    expect(standoutSet({ description: 'No set here' })).toBeNull();
  });
});

describe('rated cars in search', () => {
  const index = buildIndex(buildGuideDocs());
  it('opens the car card, once per car', () => {
    const hits = search(index, 'emerus', 20).map((hit) => hit.doc.ref);
    expect(hits).toContain('car:progen-emerus');
    expect(hits.filter((ref) => ref.startsWith('vehicle:') && ref.endsWith(':Progen Emerus'))).toEqual([]);
    expect(search(index, 'бездорожье рейтинг', 5).map((hit) => hit.doc.ref)).toContain('page:vehicles');
  });
});

describe('own screenshots', () => {
  it('scales a picture down to 1280 px on the longer side and never up', () => {
    expect(fitSize(3840, 2160)).toEqual({ width: 1280, height: 720 });
    expect(fitSize(1080, 2340)).toEqual({ width: 591, height: 1280 });
    expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 });
  });
  it('accepts only plain keys', () => {
    expect(isPhotoKey('car:progen-emerus')).toBe(true);
    expect(isPhotoKey('car:fast-1')).toBe(true);
    for (const bad of ['', '../x', 'car:<script>', 'A', 'a'.repeat(200)]) expect(isPhotoKey(bad), bad).toBe(false);
  });
});
