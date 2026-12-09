import { describe, expect, it } from 'vitest';
import { CATEGORIES, GROUPS, categoryDef, isKnownCategory } from '../../src/companion/data/categories';
import { datasetOf, kindOf, leonidaLayers, pointsToPlaces } from '../../src/companion/data/points';
import { ICONS } from '../../src/companion/icons/icons.generated';
import { isValidPosition, toMapCoordinate } from '../../src/features/map/coordinates';
import { buildSpatialIndex, querySpatialIndex } from '../../src/features/map/spatial';
import * as importer from '../../scripts/import-leonida-points.mjs';
import { SAMPLE_RECORDS, sampleFile, samplePlaces } from '../fixtures/sample-base';

const { buildReport, validatePoints } = importer as unknown as {
  buildReport: (records: unknown[], sha256: string, importedAt: string) => Record<string, unknown> & { fieldPresence: Record<string, number> };
  validatePoints: (records: unknown) => { errors: string[] };
};

const published = sampleFile();
const places = samplePlaces();

describe('point base', () => {
  it('keeps every record with its id, name, category, X/Y and description', () => {
    expect(places).toHaveLength(SAMPLE_RECORDS.length);
    const byId = new Map(places.map((place) => [place.id, place]));
    for (const record of SAMPLE_RECORDS) {
      const place = byId.get(record.id)!;
      expect(place, record.id).toBeDefined();
      expect(place.title).toBe(record.name);
      expect(kindOf(place)).toBe(record.category);
      expect(place.position).toEqual({ x: record.x, y: record.y });
      expect(place.description).toBe(record.description ?? '');
    }
    // The nearest named town is an orientation aid taken from the base itself.
    expect(byId.get('atm-001')!.region).toBe('Sampleton');
    expect(byId.get('atm-002')!.region).toBe('Testville');
  });

  it('gives every registered category a name, group, icon and map layer', () => {
    for (const category of CATEGORIES) {
      expect(isKnownCategory(category.id)).toBe(true);
      expect(category.ru.length).toBeGreaterThan(1);
      expect(category.en.length).toBeGreaterThan(1);
      expect(Object.hasOwn(ICONS, category.icon), `icon for ${category.id}`).toBe(true);
      expect(GROUPS.some((group) => group.id === category.group)).toBe(true);
    }
    const layers = leonidaLayers(published.categories);
    expect(new Set(layers.map((layer) => layer.id)).size).toBe(published.categories.length);
    expect(new Set(places.map((place) => place.layerId)).size).toBe(published.categories.length);
  });

  it('supports categories that are not in the registry yet', () => {
    const fresh = places.find((place) => place.id === 'brand-new-thing-001')!;
    expect(kindOf(fresh)).toBe('brand-new-thing');
    expect(isKnownCategory('brand-new-thing')).toBe(false);
    expect(categoryDef('brand-new-thing')).toMatchObject({ group: 'other', en: 'Brand New Thing', icon: 'map-pin' });
    expect(leonidaLayers(['brand-new-thing'])[0]).toMatchObject({ id: 'leo:brand-new-thing', visible: true });
  });

  it('accepts coordinates as they are and finds points by area', () => {
    expect(places.every((place) => isValidPosition(place.position))).toBe(true);
    const index = buildSpatialIndex(places);
    expect(querySpatialIndex(index, { west: -16000, east: 4000, south: -10000, north: 12000 })).toHaveLength(places.length);
    expect(querySpatialIndex(index, { west: 1900, east: 2200, south: 1300, north: 1600 }).map((place) => place.id).sort()).toEqual(
      ['ammu-nation-002', 'atm-002', 'city-town-002', 'safe-002', 'safe-003'],
    );
    // CRS.Simple: Leaflet's [lat, lng] is raw [y, x]; no projection in between.
    expect(toMapCoordinate({ x: -260, y: 715 })).toEqual([715, -260]);
  });

  it('tells the three bases apart and never invents descriptions', () => {
    expect(places.every((place) => datasetOf(place) === 'leonida')).toBe(true);
    expect(datasetOf({ layerId: 'community' })).toBe('gtadb');
    expect(datasetOf({ layerId: 'personal' })).toBe('personal');
    expect(places.filter((place) => place.description === '')).toHaveLength(SAMPLE_RECORDS.filter((record) => !record.description).length);
  });

  it('rejects a file that is not a point base', () => {
    expect(() => pointsToPlaces(null)).toThrow();
    expect(() => pointsToPlaces({ ...published, schema: 'other' })).toThrow();
    expect(() => pointsToPlaces({ ...published, points: [...published.points, published.points[0]] })).toThrow(/invalid record/);
  });

  it('validates a source file and reports its shape', () => {
    expect(validatePoints(SAMPLE_RECORDS).errors).toEqual([]);
    const report = buildReport(SAMPLE_RECORDS, 'hash', '2026-12-09');
    expect(report).toMatchObject({
      records: SAMPLE_RECORDS.length,
      uniqueIds: SAMPLE_RECORDS.length,
      categories: new Set(SAMPLE_RECORDS.map((record) => record.category)).size,
      withDescription: SAMPLE_RECORDS.filter((record) => record.description).length,
    });
    expect(report.fieldPresence.image).toBe(0);
    const broken = [
      { id: 'a', name: 'A', category: 'atm', x: 1, y: 2 },
      { id: 'a', name: '', category: 'ATM!', x: Number.NaN, y: 99999 },
    ];
    const { errors } = validatePoints(broken);
    expect(errors.join('\n')).toMatch(/duplicate id/);
    expect(errors.join('\n')).toMatch(/name is empty/);
    expect(errors.join('\n')).toMatch(/category must be a lowercase slug/);
    expect(errors.join('\n')).toMatch(/x is not a finite number/);
  });
});
