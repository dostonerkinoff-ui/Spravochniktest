import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { computeStats, computeTowns } from '../../src/companion/context';
import { pointsToPlaces } from '../../src/companion/data/points';
import { DEFAULT_COMPANION_FILTERS, activeFilterCount, applyFilters } from '../../src/companion/filters';
import {
  formatPosition,
  gameToPoster,
  parsePosition,
  posterToGame,
  type PosterGeoreference,
} from '../../src/companion/geo/coordinates';
import { findNearby, nearest } from '../../src/companion/geo/nearby';
import { planRoute } from '../../src/companion/geo/route';
import { moneyTargets, parseMoneyTarget, rankMoneyTargets } from '../../src/companion/tools/money';

const places = pointsToPlaces(JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')));
const byId = new Map(places.map((place) => [place.id, place]));
const none = { found: new Set<string>(), favorites: new Set<string>(), notes: new Set<string>() };

describe('filters', () => {
  it('intersects facets instead of replacing them', () => {
    const atms = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, categories: ['atm'] }, none);
    expect(atms).toHaveLength(227);
    const inCity = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, categories: ['atm'], regions: ['Vice City'] }, none);
    expect(inCity.length).toBeGreaterThan(0);
    expect(inCity.length).toBeLessThan(atms.length);
    expect(inCity.every((place) => place.region === 'Vice City' && place.layerId === 'leo:atm')).toBe(true);
    const found = new Set(inCity.slice(0, 3).map((place) => place.id));
    const missing = applyFilters(
      places,
      { ...DEFAULT_COMPANION_FILTERS, categories: ['atm'], regions: ['Vice City'], found: 'missing' },
      { ...none, found },
    );
    expect(missing).toHaveLength(inCity.length - 3);
    const favourite = applyFilters(
      places,
      { ...DEFAULT_COMPANION_FILTERS, categories: ['atm'], regions: ['Vice City'], found: 'found', favoritesOnly: true },
      { ...none, found, favorites: new Set([inCity[0]!.id, 'bank-001']) },
    );
    expect(favourite.map((place) => place.id)).toEqual([inCity[0]!.id]);
  });

  it('adds groups and categories together inside the taxonomy facet', () => {
    const weapons = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, groups: ['weapon'] }, none);
    expect(weapons).toHaveLength(117 + 106 + 24);
    const plusBanks = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, groups: ['weapon'], categories: ['bank'] }, none);
    expect(plusBanks).toHaveLength(weapons.length + 22);
  });

  it('filters by text in either language and by description presence', () => {
    const fleeca = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, query: 'fleeca', categories: ['bank'] }, none);
    expect(fleeca.length).toBeGreaterThan(5);
    expect(applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, query: 'банкомат' }, none).length).toBeGreaterThanOrEqual(227);
    const described = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, withDescription: true }, none);
    expect(described).toHaveLength(3811);
    expect(activeFilterCount({ ...DEFAULT_COMPANION_FILTERS, query: 'x', categories: ['atm'], found: 'missing' })).toBe(3);
  });

  it('hides the Atlas community base unless it is asked for', () => {
    const community = { ...places[0]!, id: 'L1', layerId: 'community' };
    expect(applyFilters([community], DEFAULT_COMPANION_FILTERS, none)).toHaveLength(0);
    expect(applyFilters([community], { ...DEFAULT_COMPANION_FILTERS, datasets: ['gtadb'] }, none)).toHaveLength(1);
  });
});

describe('progress statistics', () => {
  it('counts totals and found marks per category and group', () => {
    const stats = computeStats(places, new Set(['atm-001', 'unique-weapon-001', 'not-a-point']));
    expect(stats.total).toBe(6512);
    expect(stats.byKind.get('atm')).toEqual({ kind: 'atm', total: 227, found: 1 });
    expect(stats.byGroup.get('cards')!.total).toBe(
      [...stats.byKind.values()].filter((item) => item.kind.startsWith('card-')).reduce((sum, item) => sum + item.total, 0),
    );
    expect(stats.trackTotal).toBeGreaterThan(3000);
    expect(stats.trackTotal).toBeLessThan(6512);
    const towns = computeTowns(places);
    expect(towns).toHaveLength(12);
    expect(towns.reduce((sum, town) => sum + town.total, 0)).toBe(6512);
  });
});

describe('coordinates', () => {
  it('parses typed coordinates and prints source values unchanged', () => {
    expect(parsePosition('-260 715')).toEqual({ x: -260, y: 715 });
    expect(parsePosition('X: -2563.6, Y: -3402')).toEqual({ x: -2563.6, y: -3402 });
    expect(parsePosition('х=10; у=20')).toEqual({ x: 10, y: 20 });
    expect(parsePosition('Starlet Motel')).toBeNull();
    expect(parsePosition('99999 1')).toBeNull();
    expect(formatPosition(byId.get('haircut-001')!.position!)).toBe('-2563.6, -3402');
  });

  it('converts between game units and poster pixels both ways', () => {
    const geo = JSON.parse(readFileSync('public/data/leonida/poster-georef.json', 'utf8')) as PosterGeoreference;
    const point = { x: -1975, y: 4732 };
    const pixel = gameToPoster(point, geo);
    expect(pixel.px).toBeGreaterThan(0);
    expect(pixel.px).toBeLessThan(geo.image.width);
    expect(pixel.py).toBeGreaterThan(0);
    expect(pixel.py).toBeLessThan(geo.image.height);
    const back = posterToGame(pixel, geo);
    expect(back.x).toBeCloseTo(point.x, 6);
    expect(back.y).toBeCloseTo(point.y, 6);
    // Every imported point lies inside the poster frame.
    expect(places.every((place) => {
      const p = gameToPoster(place.position!, geo);
      return p.px >= 0 && p.px <= geo.image.width && p.py >= 0 && p.py <= geo.image.height;
    })).toBe(true);
    expect(geo.fit.allPoints.onLandPercent).toBeGreaterThan(98);
  });
});

describe('nearby finder', () => {
  it('returns places inside the radius, nearest first', () => {
    const centre = byId.get('safehouse-001')!.position!;
    const hits = findNearby(places, centre, 300, { excludeId: 'safehouse-001' });
    expect(hits.length).toBeGreaterThan(3);
    expect(hits.every((hit) => hit.distance <= 300)).toBe(true);
    expect(hits.map((hit) => hit.distance)).toEqual([...hits].map((hit) => hit.distance).sort((a, b) => a - b));
    expect(hits.some((hit) => hit.place.id === 'safehouse-001')).toBe(false);
    expect(findNearby(places, centre, 600).length).toBeGreaterThan(hits.length);
    expect(nearest(places, { x: -9000, y: -9000 }, 5)).toHaveLength(5);
  });
});

describe('route planner', () => {
  it('visits every stop once and never makes the naive order longer', () => {
    const stops = places.filter((place) => place.layerId === 'leo:stunt-jump').slice(0, 40).map((place) => ({ id: place.id, position: place.position! }));
    const route = planRoute(stops, { x: -260, y: 715 });
    expect([...route.order].sort()).toEqual(stops.map((stop) => stop.id).sort());
    expect(route.legs).toHaveLength(40);
    expect(route.total).toBeCloseTo(route.legs.reduce((sum, leg) => sum + leg, 0), 6);
    let naive = Math.hypot(stops[0]!.position.x + 260, stops[0]!.position.y - 715);
    for (let i = 1; i < stops.length; i++)
      naive += Math.hypot(stops[i]!.position.x - stops[i - 1]!.position.x, stops[i]!.position.y - stops[i - 1]!.position.y);
    expect(route.total).toBeLessThan(naive);
  });

  it('finds the obvious order on a straight line and handles edge cases', () => {
    const line = [3, 1, 4, 0, 2].map((n) => ({ id: `p${n}`, position: { x: n * 100, y: 0 } }));
    expect(planRoute(line, { x: -50, y: 0 }).order).toEqual(['p0', 'p1', 'p2', 'p3', 'p4']);
    expect(planRoute(line).total).toBe(400);
    expect(planRoute([])).toEqual({ order: [], legs: [], total: 0 });
    expect(planRoute([line[0]!]).order).toEqual(['p3']);
  });
});

describe('money targets', () => {
  it('reads only payouts the base states', () => {
    const target = parseMoneyTarget(byId.get('gang-operation-001')!);
    expect(target).toMatchObject({ min: 4000, max: 16000, security: 'high', gang: 'Kingfishers' });
    expect(parseMoneyTarget(byId.get('atm-001')!)).toBeNull();
    expect(parseMoneyTarget(byId.get('safe-042')!)).toMatchObject({ min: 1000, max: 1000, basis: 'about' });
    const all = moneyTargets(places);
    expect(all.filter((item) => item.basis === 'take-value')).toHaveLength(110);
    const ranked = rankMoneyTargets(all, 'max');
    expect(ranked[0]!.max).toBeGreaterThanOrEqual(ranked[1]!.max);
    expect(rankMoneyTargets(all, 'safest')[0]!.security).toBe('low');
  });
});
