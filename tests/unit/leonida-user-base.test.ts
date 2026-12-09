import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { kindOf, pointsToPlaces } from '../../src/companion/data/points';
import { diffBase, recordsToFile, validateSourceRecords } from '../../src/companion/data/user-base';
import { SAMPLE_RECORDS, samplePlaces } from '../fixtures/sample-base';

const source: unknown[] = SAMPLE_RECORDS.map((record) => ({ ...record }));
const current = samplePlaces();

describe('loading the point base from a file on the device', () => {
  it('accepts a clean file and produces the same base as the import', () => {
    const { records, errors } = validateSourceRecords(source);
    expect(errors).toEqual([]);
    expect(records).toHaveLength(SAMPLE_RECORDS.length);
    const places = pointsToPlaces(recordsToFile(records, 'hash', 'my-base.json'));
    const byId = new Map(current.map((place) => [place.id, place]));
    for (const place of places) {
      const other = byId.get(place.id)!;
      expect(place.title).toBe(other.title);
      expect(place.position).toEqual(other.position);
      expect(place.description).toBe(other.description);
      expect(kindOf(place)).toBe(kindOf(other));
      expect(place.region).toBe(other.region);
    }
    const categories = new Set(SAMPLE_RECORDS.map((record) => record.category)).size;
    expect(diffBase(current, records)).toEqual({ total: SAMPLE_RECORDS.length, categories, added: 0, removed: 0, moved: 0, renamed: 0 });
  });

  it('reports what an updated file would change, by original id', () => {
    const { records } = validateSourceRecords(source);
    const next = records.slice(2).map((record) => ({ ...record }));
    next[0]!.x += 5;
    next[1]!.name = 'Renamed';
    next.push({ id: 'another-thing-001', name: 'Fresh', category: 'another-thing', x: 1, y: 2, description: '' });
    const categories = new Set(next.map((record) => record.category)).size;
    expect(diffBase(current, next)).toEqual({ total: SAMPLE_RECORDS.length - 1, categories, added: 1, removed: 2, moved: 1, renamed: 1 });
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
