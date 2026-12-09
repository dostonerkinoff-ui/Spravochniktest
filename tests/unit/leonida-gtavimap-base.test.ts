import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../../src/companion/data/categories';
import { GTAVIMAP_SOURCE, pointsToPlaces, sourceOfPoint } from '../../src/companion/data/points';
import { readCodes } from '../../src/companion/guide/codes-read';
import * as converter from '../../scripts/convert-gta6help-places.mjs';

const { CATEGORY, convert, parseCsv } = converter as unknown as {
  CATEGORY: Record<string, string>;
  convert: (rows: Record<string, string>[]) => { id: string; name: string; category: string; x: number; y: number; description?: string }[];
  parseCsv: (text: string) => Record<string, string>[];
};

const source = JSON.parse(readFileSync('data/sources/gtavimap/points.json', 'utf8')) as { id: string; name: string; category: string; x: number; y: number; description?: string }[];
const built = JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')) as { categories: string[]; points: [string, string, number, number, number, string][]; source: { id: string; records: number } };

describe('the point base taken from GTAVIMap through the GTA6Help list', () => {
  it('reads the list as it is written: quoted commas, doubled quotes, only GTAVIMap rows', () => {
    const rows = parseCsv(
      'key,name,category,x,y,note,source\n' +
        '"game:safes-1","Safe, the ""big"" one",safes,-10,20,Code 1234,gtavimap\n' +
        'game:safes-2,Safe,safes,5,6,Some remark of the list,gtavimap\n' +
        'gtadb:1,Hotel,landmarks,1,2,,gtadb\n' +
        'casual-street:Shop,Shop,casual-street,3,4,,gta6help\n' +
        'game:waink-1,Sculptures: Junkyard T-Rex,waink-scans,7,8,,gtavimap\n',
    );
    expect(rows).toHaveLength(5);
    expect(rows[0]!.name).toBe('Safe, the "big" one');
    const records = convert(rows);
    // GTADB rows and the list's own marks, placed by eye, are left out.
    expect(records.map((record) => record.id)).toEqual(['game:safes-1', 'game:safes-2', 'game:waink-1']);
    expect(records[0]).toEqual({ id: 'game:safes-1', name: 'Safe, the "big" one', category: 'safe', x: -10, y: 20, description: 'Code 1234' });
    // Of the notes only a safe's code is kept.
    expect(records[1]!.description).toBeUndefined();
    expect(records[2]!.category).toBe('waink-sculpture');
    // A category the table does not know stops the run instead of being guessed.
    expect(() => convert([{ key: 'game:x-1', name: 'X', category: 'something-new', x: '1', y: '2', note: '', source: 'gtavimap' }])).toThrow(/No category/);
  });

  it('holds 5,112 places, every one in a category the app names, none moved', () => {
    expect(source).toHaveLength(5112);
    expect(built.points).toHaveLength(5112);
    expect(built.source.id).toBe('gtavimap');
    const known = new Set(CATEGORIES.map((category) => category.id));
    for (const category of built.categories) expect(known.has(category), category).toBe(true);
    for (const slug of Object.values(CATEGORY)) expect(known.has(slug), slug).toBe(true);
    // The built file is the source list, field for field: ids, names and coordinates are not touched.
    const byId = new Map(source.map((record) => [record.id, record]));
    for (const [id, name, categoryIndex, x, y, description] of built.points) {
      const record = byId.get(id)!;
      expect(record, id).toBeDefined();
      expect([name, built.categories[categoryIndex], x, y, description]).toEqual([record.name, record.category, record.x, record.y, record.description ?? '']);
    }
  });

  it('credits every place to GTAVIMap and GTA6Help, and an own place to nobody else', () => {
    const places = pointsToPlaces(built);
    expect(places).toHaveLength(5112);
    for (const place of places) {
      expect(place.id.startsWith('game:'), place.id).toBe(true);
      expect(place.source).toEqual(GTAVIMAP_SOURCE);
    }
    expect(GTAVIMAP_SOURCE.title).toContain('GTAVIMap');
    expect(GTAVIMAP_SOURCE.title).toContain('GTA6Help');
    expect(sourceOfPoint('own:atm-1').title).not.toContain('GTAVIMap');
  });

  it('gives a safe a code only where the source gives one', () => {
    const safes = source.filter((record) => record.category === 'safe');
    const withCode = safes.filter((record) => record.description);
    expect(safes.length).toBe(342);
    expect(withCode.length).toBeGreaterThan(30);
    for (const record of withCode) {
      expect(record.description).toMatch(/^Code \d{3,8}$/);
      const read = readCodes(record.name, record.description, 'safe');
      expect(read.values.map((value) => value.value), record.id).toEqual([record.description!.slice(5)]);
    }
    for (const record of safes.filter((item) => !item.description)) expect(readCodes(record.name, '', 'safe').values, record.id).toEqual([]);
  });
});
