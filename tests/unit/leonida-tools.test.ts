import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { computeStats, computeTowns } from '../../src/companion/context';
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
import { SAMPLE_RECORDS, samplePlaces } from '../fixtures/sample-base';

const places = samplePlaces();
const byId = new Map(places.map((place) => [place.id, place]));
const none = { found: new Set<string>(), favorites: new Set<string>(), notes: new Set<string>() };
const ids = (list: readonly { id: string }[]) => list.map((place) => place.id).sort();

describe('filters', () => {
  it('intersects facets instead of replacing them', () => {
    const atms = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, categories: ['atm'] }, none);
    expect(ids(atms)).toEqual(['atm-001', 'atm-002']);
    const inTown = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, categories: ['atm'], regions: ['Testville'] }, none);
    expect(ids(inTown)).toEqual(['atm-002']);
    expect(inTown.every((place) => place.region === 'Testville' && place.layerId === 'leo:atm')).toBe(true);
    const found = new Set(['atm-001']);
    const missing = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, categories: ['atm'], found: 'missing' }, { ...none, found });
    expect(ids(missing)).toEqual(['atm-002']);
    const favourite = applyFilters(
      places,
      { ...DEFAULT_COMPANION_FILTERS, categories: ['atm'], found: 'found', favoritesOnly: true },
      { ...none, found, favorites: new Set(['atm-001', 'safe-001']) },
    );
    expect(ids(favourite)).toEqual(['atm-001']);
  });

  it('adds groups and categories together inside the taxonomy facet', () => {
    const weapons = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, groups: ['weapon'] }, none);
    expect(ids(weapons)).toEqual(['ammu-nation-001', 'ammu-nation-002']);
    const plusAtms = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, groups: ['weapon'], categories: ['atm'] }, none);
    expect(plusAtms).toHaveLength(weapons.length + 2);
  });

  it('filters by text in either language and by description presence', () => {
    expect(ids(applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, query: 'lighthouse' }, none))).toEqual(['landmark-001']);
    expect(applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, query: 'банкомат' }, none).length).toBeGreaterThanOrEqual(2);
    const described = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, withDescription: true }, none);
    expect(described).toHaveLength(SAMPLE_RECORDS.filter((record) => record.description).length);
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
    const stats = computeStats(places, new Set(['atm-001', 'safe-001', 'not-a-point']));
    expect(stats.total).toBe(SAMPLE_RECORDS.length);
    expect(stats.byKind.get('atm')).toEqual({ kind: 'atm', total: 2, found: 1 });
    expect(stats.byGroup.get('cards')!.total).toBe(2);
    expect(stats.trackTotal).toBeGreaterThan(0);
    expect(stats.trackTotal).toBeLessThan(SAMPLE_RECORDS.length);
    const towns = computeTowns(places);
    expect(towns.map((town) => town.name).sort()).toEqual(['Sampleton', 'Testville']);
    expect(towns.reduce((sum, town) => sum + town.total, 0)).toBe(SAMPLE_RECORDS.length);
  });

  it('has nothing to count when the app has no base', () => {
    const stats = computeStats([], new Set(['atm-001']));
    expect(stats.total).toBe(0);
    expect(computeTowns([])).toEqual([]);
  });
});

describe('coordinates', () => {
  it('parses typed coordinates and prints source values unchanged', () => {
    expect(parsePosition('-260 715')).toEqual({ x: -260, y: 715 });
    expect(parsePosition('X: -2563.6, Y: -3402')).toEqual({ x: -2563.6, y: -3402 });
    expect(parsePosition('х=10; у=20')).toEqual({ x: 10, y: 20 });
    expect(parsePosition('Sample Lighthouse')).toBeNull();
    expect(parsePosition('99999 1')).toBeNull();
    expect(formatPosition({ x: -2563.6, y: -3402 })).toBe('-2563.6, -3402');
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
  });
});

describe('nearby finder', () => {
  it('returns places inside the radius, nearest first', () => {
    const centre = byId.get('city-town-001')!.position!;
    const hits = findNearby(places, centre, 150, { excludeId: 'city-town-001' });
    expect(hits.map((hit) => hit.place.id)).toEqual(['ammu-nation-001', 'landmark-002', 'atm-001', 'safe-001']);
    expect(hits.every((hit) => hit.distance <= 150)).toBe(true);
    expect(findNearby(places, centre, 600).length).toBeGreaterThan(hits.length);
    expect(nearest(places, { x: -9000, y: -9000 }, 5)).toHaveLength(5);
  });
});

describe('route planner', () => {
  it('visits every stop once and never makes the naive order longer', () => {
    const stops = places.filter((place) => place.layerId === 'leo:stunt-jump').map((place) => ({ id: place.id, position: place.position! }));
    const route = planRoute(stops, { x: 0, y: 100 });
    expect(route.order).toEqual(['stunt-jump-002', 'stunt-jump-003', 'stunt-jump-001']);
    expect(route.legs).toHaveLength(3);
    expect(route.total).toBeCloseTo(900, 6);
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
    expect(parseMoneyTarget(byId.get('gang-operation-001')!)).toMatchObject({ min: 2000, max: 9000, security: 'high', gang: 'Sample Crew', basis: 'take-value' });
    expect(parseMoneyTarget(byId.get('atm-001')!)).toBeNull();
    expect(parseMoneyTarget(byId.get('safe-004')!)).toMatchObject({ min: 700, max: 700, basis: 'about' });
    const all = moneyTargets(places);
    expect(ids(all.map((item) => item.place))).toEqual(['gang-operation-001', 'safe-001', 'safe-004']);
    const ranked = rankMoneyTargets(all, 'max');
    expect(ranked[0]!.place.id).toBe('gang-operation-001');
    expect(rankMoneyTargets(all, 'safest')[0]!.security).toBe('high');
  });
});
