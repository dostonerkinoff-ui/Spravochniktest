import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../../src/companion/data/categories';
import { COLLECTIONS, collectionDef, inCollection } from '../../src/companion/data/collections';
import { pointsToPlaces } from '../../src/companion/data/points';
import { DEFAULT_COMPANION_FILTERS, activeFilterCount, applyFilters } from '../../src/companion/filters';
import { SIDE_LINES } from '../../src/companion/guide/side';

const places = pointsToPlaces(JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')));
const context = { found: new Set<string>(), favorites: new Set<string>(), notes: new Set<string>() };
const count = (id: string) => applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, collection: id }, context).length;

describe('collections over the real base', () => {
  it('selects legendary weapons, gold cards and easter eggs', () => {
    expect(count('legendary-weapons')).toBe(117);
    expect(count('gold-cards')).toBe(52);
    expect(count('easter-eggs')).toBe(121);
    for (const collection of COLLECTIONS) expect(count(collection.id), collection.id).toBeGreaterThan(5);
  });

  it('keeps references and homes to what the descriptions actually say', () => {
    const references = places.filter((place) => inCollection(collectionDef('references')!, place));
    expect(references.map((place) => place.title)).toContain("Easter Egg: Dexter's Apartment");
    expect(references.length).toBeLessThan(40);
    const homes = places.filter((place) => inCollection(collectionDef('homes')!, place));
    expect(homes.map((place) => place.title)).toContain("Jason's House");
    expect(homes.length).toBeLessThan(40);
  });

  it('combines with other facets and counts as one active filter', () => {
    const filters = { ...DEFAULT_COMPANION_FILTERS, collection: 'gold-cards', categories: ['card-vice-city-flamingos'] };
    const list = applyFilters(places, filters, context);
    expect(list.length).toBeGreaterThan(0);
    expect(list.length).toBeLessThan(52);
    expect(activeFilterCount(filters)).toBe(2);
    expect(activeFilterCount({ ...DEFAULT_COMPANION_FILTERS, collection: 'no-such' })).toBe(0);
  });

  it('points side questlines only at categories that exist', () => {
    const known = new Set(CATEGORIES.map((category) => category.id));
    for (const line of SIDE_LINES) for (const id of line.map?.categories ?? []) expect(known.has(id), `${line.who}: ${id}`).toBe(true);
    const skunk = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, query: 'Skunk Ape' }, context);
    expect(skunk.length).toBeGreaterThan(5);
  });
});
