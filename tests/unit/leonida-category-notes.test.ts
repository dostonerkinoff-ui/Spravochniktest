import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../../src/companion/data/categories';
import { CATEGORY_NOTES, categoryNote } from '../../src/companion/guide/category-notes';
import { guideSource } from '../../src/companion/guide/sources';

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
});
