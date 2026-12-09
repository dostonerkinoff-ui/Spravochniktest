import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../../src/companion/data/categories';
import { COLLECTIONS, collectionDef, inCollection } from '../../src/companion/data/collections';
import { DEFAULT_COMPANION_FILTERS, activeFilterCount, applyFilters } from '../../src/companion/filters';
import { SIDE_LINES } from '../../src/companion/guide/side';
import { samplePlaces } from '../fixtures/sample-base';

const places = samplePlaces();
const context = { found: new Set<string>(), favorites: new Set<string>(), notes: new Set<string>() };
const ids = (id: string) => applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, collection: id }, context).map((place) => place.id);

describe('collections', () => {
  it('selects gold cards and easter eggs by category and name', () => {
    expect(ids('gold-cards')).toEqual(['card-ed-comics-001']);
    expect(ids('easter-eggs')).toEqual(['easter-egg-001']);
    expect(ids('legendary-weapons')).toEqual([]);
    expect(new Set(COLLECTIONS.map((collection) => collection.id)).size).toBe(COLLECTIONS.length);
  });

  it('keeps references and homes to what the descriptions actually say', () => {
    const references = places.filter((place) => inCollection(collectionDef('references')!, place));
    expect(references.map((place) => place.id)).toEqual(['easter-egg-001']);
    const homes = places.filter((place) => inCollection(collectionDef('homes')!, place));
    // A home is in the base only where a safe was found: the safe's name says "house" or "cabin".
    expect(homes.map((place) => place.id).sort()).toEqual(['safe-002', 'safe-004']);
    const loot = places.filter((place) => inCollection(collectionDef('known-loot')!, place));
    expect(loot.map((place) => place.id).sort()).toEqual(['gang-operation-001', 'safe-001', 'safe-004']);
  });

  it('combines with other facets and counts as one active filter', () => {
    const filters = { ...DEFAULT_COMPANION_FILTERS, collection: 'gold-cards', categories: ['card-ed-comics'] };
    expect(applyFilters(places, filters, context)).toHaveLength(1);
    expect(applyFilters(places, { ...filters, categories: ['atm'] }, context)).toHaveLength(0);
    expect(activeFilterCount(filters)).toBe(2);
    expect(activeFilterCount({ ...DEFAULT_COMPANION_FILTERS, collection: 'no-such' })).toBe(0);
  });

  it('points side questlines only at categories that exist', () => {
    const known = new Set(CATEGORIES.map((category) => category.id));
    for (const line of SIDE_LINES) for (const id of line.map?.categories ?? []) expect(known.has(id), `${line.who}: ${id}`).toBe(true);
  });
});
