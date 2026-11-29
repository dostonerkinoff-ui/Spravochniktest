import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { kindOf, pointsToPlaces } from '../../src/companion/data/points';
import { diffBase, recordsToFile, validateSourceRecords } from '../../src/companion/data/user-base';

const source = JSON.parse(readFileSync('data/sources/public-base/gta6_leonida_all_coordinates.json', 'utf8')) as unknown[];
const bundled = pointsToPlaces(JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')));

describe('loading the point base from a file on the device', () => {
  it("accepts the source file and produces the same base as the build-time import", () => {
    const { records, errors } = validateSourceRecords(source);
    expect(errors).toEqual([]);
    expect(records).toHaveLength(6512);
    const places = pointsToPlaces(recordsToFile(records, 'hash', 'gta6_leonida_all_coordinates.json'));
    expect(places).toHaveLength(6512);
    const byId = new Map(bundled.map((place) => [place.id, place]));
    for (const place of places) {
      const other = byId.get(place.id)!;
      expect(place.title).toBe(other.title);
      expect(place.position).toEqual(other.position);
      expect(place.description).toBe(other.description);
      expect(kindOf(place)).toBe(kindOf(other));
      expect(place.region).toBe(other.region);
    }
    expect(diffBase(bundled, records)).toEqual({ total: 6512, categories: 115, added: 0, removed: 0, moved: 0, renamed: 0 });
  });

  it('reports what an updated file would change, by original id', () => {
    const { records } = validateSourceRecords(source);
    const next = records.slice(2).map((record) => ({ ...record }));
    next[0]!.x += 5;
    next[1]!.name = 'Renamed';
    next.push({ id: 'brand-new-001', name: 'Fresh', category: 'brand-new-thing', x: 1, y: 2, description: '' });
    expect(diffBase(bundled, next)).toEqual({ total: 6511, categories: 116, added: 1, removed: 2, moved: 1, renamed: 1 });
  });

  it('rejects anything that is not a clean point list and keeps the base unchanged', () => {
    expect(validateSourceRecords({ points: [] }).errors).toEqual(['not-an-array']);
    expect(validateSourceRecords([]).errors).toEqual(['empty']);
    const bad = validateSourceRecords([
      { id: 'ok-1', name: 'Fine', category: 'atm', x: 1, y: 2 },
      { id: 'ok-1', name: 'Twin', category: 'atm', x: 1, y: 2 },
      { id: 'custom:mine', name: 'Clash with personal markers', category: 'atm', x: 1, y: 2 },
      { id: 'L42', name: 'Clash with the Atlas catalogue', category: 'atm', x: 1, y: 2 },
      { id: 'far', name: 'Off the map', category: 'atm', x: 999999, y: 2 },
      { id: 'html', name: '<img src=x onerror=alert(1)>', category: 'Bad Category', x: 1, y: 2 },
      'not a record',
    ]);
    expect(bad.records).toEqual([]);
    expect(bad.errors.join('\n')).toMatch(/duplicate id/);
    expect(bad.errors.join('\n')).toMatch(/custom:mine\): id/);
    expect(bad.errors.join('\n')).toMatch(/L42\): id/);
    expect(bad.errors.join('\n')).toMatch(/far\): x\/y/);
    expect(bad.errors.join('\n')).toMatch(/html\): category/);
    expect(bad.errors.join('\n')).toMatch(/not an object/);
  });
});
