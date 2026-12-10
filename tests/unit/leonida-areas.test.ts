import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../src/domain/types';
import { computeTowns } from '../../src/companion/context';
import { communityFromSnapshot } from '../../src/companion/data/community';
import { pointsToPlaces } from '../../src/companion/data/points';
import { areaAnchors, areaFinder, areaOf, withAreas } from '../../src/companion/geo/areas';
import { NAMES_RU } from '../../src/companion/geo/map-names';
import { detectActions } from '../../src/companion/search/intent';
import { samplePlaces } from '../fixtures/sample-base';

const community = communityFromSnapshot(JSON.parse(readFileSync('public/data/leonida/gtadb-landmarks.v1.json', 'utf8')));
const base = pointsToPlaces(JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')));

const communityPlace = (id: string, x: number, y: number, address: string): Place => ({
  id,
  title: id,
  description: '',
  category: 'landmark',
  position: { x, y },
  layerId: 'community',
  tags: [],
  region: address,
  source: { title: 'GTADB', url: 'https://map.gtadb.org' },
  evidence: 'approximate',
});

describe('the area of a place, read from community addresses', () => {
  it('reads the last part of an address', () => {
    expect(areaOf('Washington Beach, Vice Beach')).toBe('Vice Beach');
    expect(areaOf('Hamlet')).toBe('Hamlet');
    expect(areaOf('')).toBe('');
  });

  it('lets the nearest places vote, ignores rare and unknown names, and falls back to the nearest name', () => {
    const places = [
      ...Array.from({ length: 8 }, (_, index) => communityPlace(`a${index}`, index * 10, 0, 'Dock, Alpha')),
      ...Array.from({ length: 8 }, (_, index) => communityPlace(`b${index}`, 5000 + index * 10, 0, 'Beta')),
      // Named by two places only: too few to be offered as a town.
      communityPlace('c0', 30, 5, 'Gamma'),
      communityPlace('c1', 31, 5, 'Gamma'),
      // Unknown addresses and the state itself are not areas.
      ...Array.from({ length: 9 }, (_, index) => communityPlace(`u${index}`, 20, index, '?unknown')),
      ...Array.from({ length: 9 }, (_, index) => communityPlace(`s${index}`, 25, index, 'Leonida')),
    ];
    const anchors = areaAnchors(places);
    expect(new Set(anchors.map((anchor) => anchor.area))).toEqual(new Set(['Alpha', 'Beta']));
    const find = areaFinder(anchors);
    expect(find(30, 5)).toBe('Alpha');
    expect(find(5010, 40)).toBe('Beta');
    // Far from everything: the nearest name, however far.
    expect(find(3500, 9000)).toBe('Beta');
    expect(areaFinder([])(0, 0)).toBe('');
  });

  it('gives every place of the real base an area the map can name in Russian', () => {
    const all = withAreas([...community, ...base]);
    const placed = all.filter((place) => place.layerId.startsWith('leo:'));
    expect(placed).toHaveLength(base.length);
    for (const place of placed) expect(place.region, place.id).not.toBe('');
    const towns = computeTowns(placed);
    expect(towns.length).toBeGreaterThanOrEqual(20);
    expect(towns.length).toBeLessThanOrEqual(40);
    expect(towns[0]!.name).toBe('Vice City');
    expect(towns.reduce((sum, town) => sum + town.total, 0)).toBe(base.length);
    for (const town of towns) {
      expect(NAMES_RU[town.name], town.name).toBeTruthy();
      expect(Number.isFinite(town.x) && Number.isFinite(town.y), town.name).toBe(true);
    }
    // Community places and their addresses are not touched.
    expect(all.filter((place) => place.layerId === 'community')).toEqual(community.filter((place) => place.layerId === 'community'));
    // A question that names a town finds its places again.
    const actions = detectActions('сейфы в Вайс-Сити', placed, towns);
    const browse = actions.find((action) => action.type === 'browse');
    expect(browse && browse.type === 'browse' ? browse.region : null).toBe('Vice City');
  });

  it('leaves alone a base that marks its own towns', () => {
    const own = samplePlaces();
    const all = withAreas([...community, ...own]);
    expect(all.filter((place) => place.layerId.startsWith('leo:')).map((place) => place.region)).toEqual(own.map((place) => place.region));
    expect(computeTowns(own).map((town) => town.name).sort()).toEqual(['Sampleton', 'Testville']);
  });
});
