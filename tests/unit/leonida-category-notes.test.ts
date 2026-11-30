import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../../src/companion/data/categories';
import { CATEGORY_NOTES, categoryNote } from '../../src/companion/guide/category-notes';
import { guideSource } from '../../src/companion/guide/sources';

const base = JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')) as {
  categories: (string | { id: string })[];
  points: [string, string, number, number, number, string | null][];
};
const kindAt = (index: number) => {
  const item = base.categories[index]!;
  return typeof item === 'string' ? item : item.id;
};
const publisher = (id: string) => id.split('-')[0]!;

describe('notes about categories of map objects', () => {
  it('belong to real categories and name their sources', () => {
    const known = new Set(CATEGORIES.map((category) => category.id));
    for (const [kind, note] of Object.entries(CATEGORY_NOTES)) {
      expect(known.has(kind), kind).toBe(true);
      expect(note.text.length, kind).toBeGreaterThan(40);
      expect(note.src.length, kind).toBeGreaterThanOrEqual(1);
      for (const id of note.src) expect(guideSource(id)?.url, `${kind}: ${id}`).toMatch(/^https:\/\//);
      if (note.conf === 'multi') expect(new Set(note.src.map(publisher)).size, kind).toBeGreaterThanOrEqual(2);
      expect(['multi', 'single'], kind).toContain(note.conf);
    }
    expect(categoryNote(null)).toBeNull();
    expect(categoryNote('no-such-kind')).toBeNull();
  });

  it('cover most points that have no description of their own', () => {
    const bare = base.points.filter((point) => !point[5]);
    expect(bare).toHaveLength(2701);
    const covered = bare.filter((point) => categoryNote(kindAt(point[2]))).length;
    // The rest are kinds no read guide explains (EV chargers, helipads, car washes, stations of services).
    expect(covered / bare.length).toBeGreaterThan(0.75);
    const silent = new Set(bare.filter((point) => !categoryNote(kindAt(point[2]))).map((point) => kindAt(point[2])));
    for (const kind of ['ev-charger', 'helipad']) expect(silent.has(kind), kind).toBe(true);
  });

  it('say what the guides say, with the numbers of the 100% list', () => {
    const bridge = CATEGORY_NOTES['under-the-bridge']!;
    expect(bridge.text).toContain('пролететь под этим мостом');
    expect(bridge.text).toContain('300 из 397');
    expect(bridge.text).toContain('202');
    // What the guide does not say is called out, not filled in.
    expect(bridge.how).toContain('руководство не пишет');
    expect(CATEGORY_NOTES['knife-flight']!.how).toContain('не описывают');
    expect(CATEGORY_NOTES['basketball']!.text).toContain('90 из 100');
    expect(CATEGORY_NOTES['towable-atm']!.conf).toBe('single');
    expect(CATEGORY_NOTES['bus-stop']!.how).toContain('источники не публикуют');
  });

  it('describe a kind of object, never one place', () => {
    const titles = new Set(base.points.map((point) => point[1]));
    for (const [kind, note] of Object.entries(CATEGORY_NOTES)) {
      for (const title of ['Interstate 297 Overpass', 'Delamore Bridge', 'Hathaway Apartments']) {
        expect(`${note.text} ${note.how ?? ''}`.includes(title), `${kind}: ${title}`).toBe(false);
      }
    }
    expect(titles.has('Delamore Bridge')).toBe(true);
  });
});
