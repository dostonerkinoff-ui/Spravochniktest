import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATEGORIES, GROUPS, categoryDef, isKnownCategory } from '../../src/companion/data/categories';
import { datasetOf, kindOf, leonidaLayers, pointsToPlaces } from '../../src/companion/data/points';
import { ICONS } from '../../src/companion/icons/icons.generated';
import { isValidPosition, toMapCoordinate } from '../../src/features/map/coordinates';
import { buildSpatialIndex, querySpatialIndex } from '../../src/features/map/spatial';
import * as importer from '../../scripts/import-leonida-points.mjs';

const { buildReport, validatePoints } = importer as unknown as {
  buildReport: (records: unknown[], sha256: string, importedAt: string) => Record<string, unknown> & { fieldPresence: Record<string, number> };
  validatePoints: (records: unknown) => { errors: string[] };
};

const source = JSON.parse(readFileSync('data/sources/public-base/gta6_leonida_all_coordinates.json', 'utf8')) as {
  id: string;
  name: string;
  category: string;
  x: number;
  y: number;
  description: string;
}[];
const published = JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8'));
const places = pointsToPlaces(published);

describe('LEONIDA point base import', () => {
  it('publishes every source record with its original id, name, category, X/Y and description', () => {
    expect(source).toHaveLength(6512);
    expect(places).toHaveLength(6512);
    const byId = new Map(places.map((place) => [place.id, place]));
    expect(byId.size).toBe(6512);
    for (const record of source) {
      const place = byId.get(record.id)!;
      expect(place, record.id).toBeDefined();
      expect(place.title).toBe(record.name);
      expect(kindOf(place)).toBe(record.category);
      expect(place.position).toEqual({ x: record.x, y: record.y });
      expect(place.description).toBe(record.description);
    }
  });

  it('keeps all 115 source categories and gives each a name, group, icon and map layer', () => {
    const categories = new Set(source.map((record) => record.category));
    expect(categories.size).toBe(115);
    expect(published.categories).toHaveLength(115);
    for (const id of categories) {
      expect(isKnownCategory(id), `registry entry for ${id}`).toBe(true);
      const category = categoryDef(id);
      expect(category.ru.length).toBeGreaterThan(1);
      expect(category.en.length).toBeGreaterThan(1);
      expect(Object.hasOwn(ICONS, category.icon), `icon for ${id}`).toBe(true);
      expect(GROUPS.some((group) => group.id === category.group)).toBe(true);
    }
    expect(CATEGORIES.every((category) => categories.has(category.id))).toBe(true);
    const layers = leonidaLayers(published.categories);
    expect(new Set(layers.map((layer) => layer.id)).size).toBe(115);
    expect(new Set(places.map((place) => place.layerId)).size).toBe(115);
  });

  it('supports categories that are not in the registry yet', () => {
    const extra = pointsToPlaces({
      ...published,
      categories: [...published.categories, 'brand-new-thing'],
      points: [['new-001', 'Fresh find', published.categories.length, 10, 20, '']],
    });
    expect(kindOf(extra[0]!)).toBe('brand-new-thing');
    expect(categoryDef('brand-new-thing')).toMatchObject({ group: 'other', en: 'Brand New Thing', icon: 'map-pin' });
    expect(leonidaLayers(['brand-new-thing'])[0]).toMatchObject({ id: 'leo:brand-new-thing', visible: true });
  });

  it('accepts every coordinate on the map, including the four points south of the Atlas raster', () => {
    expect(places.every((place) => isValidPosition(place.position))).toBe(true);
    const south = places.filter((place) => place.position!.y < -8000).map((place) => place.id).sort();
    expect(south).toEqual(['fishing-035', 'fishing-036', 'landmark-045', 'underwater-003']);
    const index = buildSpatialIndex(places);
    const everything = querySpatialIndex(index, { west: -16000, east: 4000, south: -10000, north: 12000 });
    expect(everything).toHaveLength(6512);
    // CRS.Simple: Leaflet's [lat, lng] is raw [y, x]; no projection in between.
    expect(toMapCoordinate({ x: -260, y: 715 })).toEqual([715, -260]);
  });

  it('tells the three bases apart and never invents descriptions', () => {
    expect(places.every((place) => datasetOf(place) === 'leonida')).toBe(true);
    expect(datasetOf({ layerId: 'community' })).toBe('gtadb');
    expect(datasetOf({ layerId: 'personal' })).toBe('personal');
    expect(places.filter((place) => place.description === '')).toHaveLength(
      source.filter((record) => !record.description).length,
    );
  });

  it('validates the source and reports its real shape', () => {
    expect(validatePoints(source).errors).toEqual([]);
    const report = buildReport(source, 'hash', '2026-11-29');
    expect(report).toMatchObject({ records: 6512, uniqueIds: 6512, categories: 115, withDescription: 3811 });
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
