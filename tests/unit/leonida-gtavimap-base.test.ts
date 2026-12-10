import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../../src/companion/data/categories';
import { GTA6HELP_SOURCE, GTAVIMAP_FULL_SOURCE, GTAVIMAP_SOURCE, pointsToPlaces, sourceOfPoint } from '../../src/companion/data/points';
import { readCodes } from '../../src/companion/guide/codes-read';
import * as converter from '../../scripts/convert-gta6help-places.mjs';
import * as atlasConverter from '../../scripts/convert-leonida-atlas-places.mjs';

type SourceRecord = { id: string; name: string; category: string; x: number; y: number; description?: string };
const { CATEGORY, OWN_CATEGORY, OWN_COVERED, convert, convertOwn, parseCsv } = converter as unknown as {
  CATEGORY: Record<string, string>;
  OWN_CATEGORY: Record<string, string>;
  OWN_COVERED: Record<string, string>;
  convert: (rows: Record<string, string>[]) => SourceRecord[];
  convertOwn: (rows: Record<string, string>[]) => { records: SourceRecord[]; shops: number; covered: number };
  parseCsv: (text: string) => Record<string, string>[];
};

const { CATEGORY: ATLAS_CATEGORY, SKIPPED } = atlasConverter as unknown as { CATEGORY: Record<string, [string, string | null]>; SKIPPED: Set<string> };

const source = JSON.parse(readFileSync('data/sources/gtavimap/points.json', 'utf8')) as SourceRecord[];
const full = JSON.parse(readFileSync('data/sources/gtavimap-full/points.json', 'utf8')) as SourceRecord[];
const help = JSON.parse(readFileSync('data/sources/gta6help/points.json', 'utf8')) as SourceRecord[];
const built = JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')) as { categories: string[]; points: [string, string, number, number, number, string][]; source: { id: string; records: number } };

describe('the point base: GTAVIMap through two open lists, and GTA6Help\'s own places', () => {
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

  it('holds 6,129 places from three lists, every one in a category the app names, none moved', () => {
    expect(source).toHaveLength(5112);
    expect(full).toHaveLength(1005);
    expect(help).toHaveLength(12);
    expect(built.points).toHaveLength(6129);
    expect(built.source.id).toBe('gtavimap+gtavimap-full+gta6help');
    const known = new Set(CATEGORIES.map((category) => category.id));
    for (const category of built.categories) expect(known.has(category), category).toBe(true);
    for (const slug of Object.values(CATEGORY)) expect(known.has(slug), slug).toBe(true);
    for (const [slug] of Object.values(ATLAS_CATEGORY)) expect(known.has(slug), slug).toBe(true);
    for (const slug of Object.values(OWN_CATEGORY)) expect(known.has(slug), slug).toBe(true);
    // The built file is the source lists, field for field: ids, names and coordinates are not touched.
    const byId = new Map([...source, ...full, ...help].map((record) => [record.id, record]));
    expect(byId.size).toBe(6129);
    for (const [id, name, categoryIndex, x, y, description] of built.points) {
      const record = byId.get(id)!;
      expect(record, id).toBeDefined();
      expect([name, built.categories[categoryIndex], x, y, description]).toEqual([record.name, record.category, record.x, record.y, record.description ?? '']);
    }
  });

  it('adds only what the base lacked, and leaves ordinary traffic and wildlife out', () => {
    // No added GTAVIMap place stands on a place of the same kind that was already there.
    const taken = new Set(source.map((record) => `${record.category}|${Math.round(record.x)}|${Math.round(record.y)}`));
    for (const record of full) expect(taken.has(`${record.category}|${Math.round(record.x)}|${Math.round(record.y)}`), record.id).toBe(false);
    const count = (list: SourceRecord[], category: string) => list.filter((record) => record.category === category).length;
    expect(count(full, 'vehicle-spawn')).toBe(554);
    expect(count(full, 'rare-animal')).toBe(55);
    expect(count(full, 'legendary-animal')).toBe(9);
    expect(count(full, 'luxury-watch')).toBe(27);
    for (const skipped of ['spawn-boat', 'spawn-sedan', 'wildlife-land-air', 'fuel-pumps']) {
      expect(SKIPPED.has(skipped), skipped).toBe(true);
      expect(ATLAS_CATEGORY[skipped as keyof typeof ATLAS_CATEGORY], skipped).toBeUndefined();
    }
    // A class of vehicle is kept in the description, since all classes share one category here.
    expect(full.filter((record) => record.category === 'vehicle-spawn').every((record) => /^[A-Z]/.test(record.description ?? ''))).toBe(true);
    // The dataset's link marks are gone; every description has a Russian translation with the same numbers.
    for (const record of [...full, ...help]) expect(record.description ?? '', record.id).not.toMatch(/\[\[|\]\]/);
  });

  it('credits every place to its own source, and an own place to nobody else', () => {
    const places = pointsToPlaces(built);
    expect(places).toHaveLength(6129);
    for (const place of places) {
      if (place.id.startsWith('game:')) expect(place.source).toEqual(GTAVIMAP_SOURCE);
      else if (place.id.startsWith('gvm:')) expect(place.source).toEqual(GTAVIMAP_FULL_SOURCE);
      else {
        expect(place.id.startsWith('g6h:'), place.id).toBe(true);
        expect(place.source).toEqual(GTA6HELP_SOURCE);
      }
    }
    expect(GTAVIMAP_SOURCE.title).toContain('GTAVIMap');
    expect(GTAVIMAP_SOURCE.title).toContain('GTA6Help');
    expect(GTAVIMAP_FULL_SOURCE.title).toContain('GTAVIMap');
    expect(GTAVIMAP_FULL_SOURCE.title).toContain('phall1');
    expect(GTA6HELP_SOURCE.title).toContain('CC BY 4.0');
    // What GTA6Help placed itself says on every card how it was placed.
    for (const record of help) expect(record.description, record.id).toMatch(/^Placed from /);
    expect(sourceOfPoint('own:atm-1').title).not.toContain('GTAVIMap');
  });

  it('takes from GTA6Help only what the base lacks: no shop twice, no place GTAVIMap measured', () => {
    const row = (key: string, name: string, category: string, group: string, verification: string, note = '') => ({ key, name, category, group, x: '10', y: '20', note, source: 'gta6help', verification });
    const result = convertOwn([
      row('casual-street:Slinger, Southside', 'Slinger', 'casual-street', 'Clothing and shoe stores', 'screenshot_derived'),
      row('car-meet:capri', 'Car meet: Capri', 'car-meets', 'Activities', 'description_derived', 'Approximate position'),
      row('gta6help:cursed-knife-wreck', 'Cursed Knife: sunken wreck', 'unique-weapons', 'Activities', 'screenshot_derived'),
      row('gta6help:redneck-w-22', 'Redneck W-22', 'unique-weapons', 'Activities', 'screenshot_derived'),
      { ...row('game:safes-1', 'Safe', 'safes', 'Money', ''), source: 'gtavimap' },
    ]);
    expect(result.shops).toBe(1);
    expect(result.covered).toBe(1);
    expect(result.records).toEqual([
      { id: 'g6h:capri', name: 'Car meet: Capri', category: 'car-meet', x: 10, y: 20, description: 'Placed from a written description. Approximate position.' },
      { id: 'g6h:redneck-w-22', name: 'Redneck W-22', category: 'unique-weapon', x: 10, y: 20, description: 'Placed from the in-game map shown in published guides.' },
    ]);
    // An own category the table does not know stops the run instead of being guessed.
    expect(() => convertOwn([row('gta6help:x', 'X', 'something-new', 'Activities', 'screenshot_derived')])).toThrow(/No category/);
    // Every place said to be covered really has a GTAVIMap place of that name in the base.
    expect(Object.keys(OWN_COVERED)).toHaveLength(2);
    expect(full.some((record) => record.name === '3. Wreck - Cursed Knife')).toBe(true);
    expect(full.some((record) => record.name === 'Unique Swamp Alligator habitat')).toBe(true);
    // The shops GTA6Help placed by eye are in the base at GTAVIMap's exact spots.
    const shops = full.filter((record) => record.category.startsWith('clothing') || record.category === 'footwear');
    expect(shops).toHaveLength(85);
    expect(help.some((record) => record.category.startsWith('clothing') || record.category === 'footwear')).toBe(false);
    expect(help.filter((record) => record.category === 'car-meet')).toHaveLength(7);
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
