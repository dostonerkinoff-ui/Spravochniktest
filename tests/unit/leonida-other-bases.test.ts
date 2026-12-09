import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { communityFromSnapshot } from '../../src/companion/data/community';
import { COMMUNITY_SETS, communityKinds, communityLine, inCommunitySet, isBareCommunityPlace, knownCommunitySets } from '../../src/companion/data/community-kinds';
import { nameOf } from '../../src/companion/data/descriptions';
import { DEFAULT_COMPANION_FILTERS, activeFilterCount, applyFilters, withMainBase, withoutMainBase } from '../../src/companion/filters';
import { go, resetFilters, showMap, useCompanion } from '../../src/companion/store';

/**
 * "Community base" and "My markers" open a list of that base alone. On 2 December 2026 the owner
 * found the main base gone from the map and the lists after such a visit: the narrowing stuck,
 * and "Reset" kept it.
 */
describe('a list of another base alone does not hide the main base for good', () => {
  const communityOnly = { ...DEFAULT_COMPANION_FILTERS, datasets: ['gtadb' as const] };
  const withCommunity = { ...DEFAULT_COMPANION_FILTERS, datasets: ['leonida' as const, 'gtadb' as const, 'personal' as const] };

  it('counts as a filter and gives way to the main base', () => {
    expect(withoutMainBase(DEFAULT_COMPANION_FILTERS)).toBe(false);
    expect(withoutMainBase(communityOnly)).toBe(true);
    expect(activeFilterCount(DEFAULT_COMPANION_FILTERS)).toBe(0);
    expect(activeFilterCount(communityOnly)).toBe(1);
    expect(withMainBase(communityOnly)).toEqual(DEFAULT_COMPANION_FILTERS);
    // The community base added next to the main one is the user's choice and stays.
    expect(withMainBase(withCommunity)).toBe(withCommunity);
    expect(activeFilterCount(withCommunity)).toBe(0);
  });

  it('is dropped by moving to another section, kept by "Show on the map", cleared by "Reset"', () => {
    useCompanion.setState({ section: 'db', dbList: true, filters: communityOnly });
    go('map');
    expect(useCompanion.getState().filters).toEqual(DEFAULT_COMPANION_FILTERS);

    useCompanion.setState({ section: 'db', dbList: true, filters: communityOnly });
    showMap('db');
    expect(useCompanion.getState().section).toBe('map');
    expect(useCompanion.getState().filters.datasets).toEqual(['gtadb']);
    resetFilters();
    expect(useCompanion.getState().filters).toEqual(DEFAULT_COMPANION_FILTERS);

    // A reset keeps the community base where it was added to the main one.
    useCompanion.setState({ filters: { ...withCommunity, favoritesOnly: true } });
    resetFilters();
    expect(useCompanion.getState().filters).toEqual(withCommunity);

    // An explicit set of filters passed along with the move wins.
    go('db', { dbList: true, filters: { ...DEFAULT_COMPANION_FILTERS, datasets: ['personal'] } });
    expect(useCompanion.getState().filters.datasets).toEqual(['personal']);
    go('home');
    expect(useCompanion.getState().filters).toEqual(DEFAULT_COMPANION_FILTERS);
  });

  it('says "no name" where the community data has a bare question mark', () => {
    const unnamed = { title: '?, Ocean Beach, Vice Beach', layerId: 'uncertain' };
    expect(nameOf(unnamed, 'ru', null)).toEqual({ text: 'Без названия, Ocean Beach, Vice Beach', translated: false, original: '?, Ocean Beach, Vice Beach' });
    expect(nameOf(unnamed, 'en', null).text).toBe('Unnamed, Ocean Beach, Vice Beach');
    expect(nameOf({ title: '?', layerId: 'community' }, 'ru', null).text).toBe('Без названия');
    // A named place and a question mark inside a name are left alone.
    expect(nameOf({ title: 'The Atoll, Ocean Beach, Vice Beach', layerId: 'community' }, 'ru', null).text).toBe('The Atoll, Ocean Beach, Vice Beach');
    expect(nameOf({ title: 'Who? Bar, Vice Beach', layerId: 'community' }, 'ru', null).text).toBe('Who? Bar, Vice Beach');
    // The main base keeps its own naming.
    expect(nameOf({ title: '?, something', layerId: 'leo:atm' }, 'ru', null).text).toBe('?, something');
  });

  it('tells what a community record says about the place: kind, entry, real-world prototype', () => {
    const hotel = {
      tags: ['hotel', 'l4', 'enterable', '//pink'],
      description: 'Approximate community-mapped position. Real-world reference (analogue only): The Ritz-Carlton Bal Harbour, 10295 Collins Ave, Bal Harbour, FL 33154, USA',
    };
    expect(communityLine(hotel, 'ru')).toBe('Отель · можно войти · прототип: The Ritz-Carlton Bal Harbour');
    expect(communityLine(hotel, 'en')).toBe('Hotel · can be entered · based on: The Ritz-Carlton Bal Harbour');
    // The mapping project's working marks are not shown, and nothing is made up for an empty record.
    expect(communityKinds(['l4', '//todo', '@moses', 'demolished', 'closed'], 'ru')).toEqual([]);
    expect(communityLine({ tags: ['l1'], description: 'Approximate community-mapped position.' }, 'ru')).toBe('');
    expect(communityLine({ tags: ['unconfirmed', '#gas', 'retail'], description: '' }, 'ru')).toBe('Заправка, Магазины · не подтверждено');
    // Two tags for one kind give one word.
    expect(communityKinds(['supermarket', '#supermarket'], 'ru')).toEqual(['Супермаркет']);
  });

  it('narrows the community places to a kind: shops, transport, places one can enter', () => {
    const all = communityFromSnapshot(JSON.parse(readFileSync('public/data/leonida/gtadb-landmarks.v1.json', 'utf8')));
    const context = { found: new Set<string>(), favorites: new Set<string>(), notes: new Set<string>() };
    const own = { ...all[0]!, id: 'own-1', layerId: 'personal' };
    const pick = (communitySets: string[]) => applyFilters([...all, own], { ...DEFAULT_COMPANION_FILTERS, datasets: ['leonida', 'gtadb', 'personal'], communitySets }, context);

    // Every selection holds something, and nothing in it comes from another base.
    for (const set of COMMUNITY_SETS) {
      const list = pick([set.id]);
      expect(list.length, set.id).toBeGreaterThan(0);
      expect(list.every((place) => place.layerId !== 'personal' && inCommunitySet(place, set.id)), set.id).toBe(true);
    }
    const transport = pick(['transport']);
    expect(transport.some((place) => place.tags.includes('#bus'))).toBe(true);
    expect(transport.some((place) => place.tags.includes('#airport'))).toBe(true);
    // Two selections add up; a place in both is listed once.
    const both = pick(['transport', 'cars']);
    expect(both.length).toBeGreaterThan(transport.length);
    expect(new Set(both.map((place) => place.id)).size).toBe(both.length);
    // A place one can enter is found even when GTADB does not know its name.
    expect(pick(['enter']).length).toBe(all.filter((place) => place.tags.includes('enterable')).length);

    // It is a filter like any other: counted, and gone after a reset; stored ids that mean nothing are dropped.
    expect(activeFilterCount({ ...DEFAULT_COMPANION_FILTERS, communitySets: ['shops', 'food'] })).toBe(2);
    expect(knownCommunitySets(['shops', 'nope', 7, 'shops', 'real'])).toEqual(['shops', 'real']);
    useCompanion.setState({ filters: { ...DEFAULT_COMPANION_FILTERS, datasets: ['leonida', 'gtadb', 'personal'], communitySets: ['shops'] } });
    resetFilters();
    expect(useCompanion.getState().filters.communitySets).toEqual([]);
    expect(useCompanion.getState().filters.datasets).toContain('gtadb');
  });

  it('hides the community records that hold nothing but a position, until asked', () => {
    const empty = { title: '?, Ocean Beach, Vice Beach', tags: ['l4', '//pink', 'unconfirmed'], description: 'Approximate community-mapped position. Source uncertainty: unknown name.' };
    expect(isBareCommunityPlace(empty)).toBe(true);
    // A name, a kind, an open door or a real-world prototype each make a record worth showing.
    expect(isBareCommunityPlace({ ...empty, title: 'The Atoll, Ocean Beach, Vice Beach' })).toBe(false);
    expect(isBareCommunityPlace({ ...empty, tags: ['hotel'] })).toBe(false);
    expect(isBareCommunityPlace({ ...empty, tags: ['enterable'] })).toBe(false);
    expect(isBareCommunityPlace({ ...empty, description: 'Real-world reference (analogue only): Sorrento Tower, Miami Beach' })).toBe(false);

    const all = communityFromSnapshot(JSON.parse(readFileSync('public/data/leonida/gtadb-landmarks.v1.json', 'utf8')));
    const context = { found: new Set<string>(), favorites: new Set<string>(), notes: new Set<string>() };
    const communityOnly = { ...DEFAULT_COMPANION_FILTERS, datasets: ['gtadb' as const] };
    const shown = applyFilters(all, communityOnly, context);
    const everything = applyFilters(all, { ...communityOnly, bareCommunity: true }, context);
    expect(everything).toHaveLength(all.length);
    expect(all).toHaveLength(6055);
    expect(everything.length - shown.length).toBe(2005);
    expect(shown.some(isBareCommunityPlace)).toBe(false);
    // The switch is a way of looking, not a filter: it does not light the "filters on" mark, and a reset keeps it.
    expect(activeFilterCount({ ...DEFAULT_COMPANION_FILTERS, bareCommunity: true })).toBe(0);
    useCompanion.setState({ filters: { ...DEFAULT_COMPANION_FILTERS, bareCommunity: true, favoritesOnly: true } });
    resetFilters();
    expect(useCompanion.getState().filters).toEqual({ ...DEFAULT_COMPANION_FILTERS, bareCommunity: true });
    useCompanion.setState({ filters: DEFAULT_COMPANION_FILTERS });
  });
});
