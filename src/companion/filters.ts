import { inCommunitySet, isBareCommunityPlace } from './data/community-kinds';
import type { Place } from '../domain/types';
import { categoryDef, type GroupId } from './data/categories';
import { collectionDef } from './data/collections';
import { russianName, russianText } from './data/descriptions';
import { datasetOf, kindOf, type Dataset } from './data/points';
import { queryTokens } from './search/engine';
import { normalizeText, tokenize } from './search/text';

export interface CompanionFilters {
  query: string;
  /** Which bases to show. */
  datasets: Dataset[];
  groups: GroupId[];
  categories: string[];
  /** A ready-made selection from `data/collections.ts`, or null. */
  collection: string | null;
  /** Nearest named town, as stored in `place.region`. */
  regions: string[];
  found: 'all' | 'found' | 'missing';
  favoritesOnly: boolean;
  withNotes: boolean;
  withDescription: boolean;
  /** Only categories that count toward completion. */
  trackableOnly: boolean;
  /** Show the community records that hold nothing but a position (see isBareCommunityPlace). Off by default. */
  bareCommunity: boolean;
  /** Ready-made selections of community places (COMMUNITY_SETS). Any of them narrows the list to that base. */
  communitySets: string[];
}

export const DEFAULT_COMPANION_FILTERS: CompanionFilters = {
  query: '',
  datasets: ['leonida', 'personal'],
  groups: [],
  categories: [],
  collection: null,
  regions: [],
  found: 'all',
  favoritesOnly: false,
  withNotes: false,
  withDescription: false,
  trackableOnly: false,
  bareCommunity: false,
  communitySets: [],
};

export interface FilterContext {
  found: ReadonlySet<string>;
  favorites: ReadonlySet<string>;
  notes: ReadonlySet<string>;
  /** Russian descriptions, once loaded: a text filter matches them as well as the originals. */
  russian?: ReadonlyMap<string, string> | null;
  /** Russian names, loaded together with the descriptions. */
  russianNames?: ReadonlyMap<string, string> | null;
}

/**
 * A list of another base alone ("Community base", "My markers") leaves the main base out. That is a
 * narrowing like any other: it is counted, it can be reset, and it does not outlive the list.
 */
export function withoutMainBase(filters: CompanionFilters): boolean {
  return !filters.datasets.includes('leonida');
}

/** The filters with the main base back in, if a list of another base alone had taken it out. */
export function withMainBase(filters: CompanionFilters): CompanionFilters {
  return withoutMainBase(filters) ? { ...DEFAULT_COMPANION_FILTERS, bareCommunity: filters.bareCommunity } : filters;
}

export function activeFilterCount(filters: CompanionFilters): number {
  return (
    (withoutMainBase(filters) ? 1 : 0) +
    filters.groups.length +
    filters.categories.length +
    (collectionDef(filters.collection) ? 1 : 0) +
    filters.regions.length +
    (filters.found !== 'all' ? 1 : 0) +
    (filters.favoritesOnly ? 1 : 0) +
    (filters.withNotes ? 1 : 0) +
    (filters.withDescription ? 1 : 0) +
    (filters.trackableOnly ? 1 : 0) +
    filters.communitySets.length +
    (filters.query.trim() ? 1 : 0)
  );
}

type Russian = ReadonlyMap<string, string> | null;
const haystacks = new WeakMap<Place, { russian: Russian; value: string }>();
function haystack(place: Place, russian: Russian, names: Russian): string {
  const cached = haystacks.get(place);
  // Names and descriptions arrive in one file, so one identity check covers both.
  if (cached && cached.russian === russian) return cached.value;
  const kind = kindOf(place);
  const category = kind ? categoryDef(kind) : null;
  const value = ` ${tokenize(
    [
      place.title,
      russianName(place, names),
      place.description,
      russianText(place, russian),
      place.region,
      place.id,
      category?.ru,
      category?.en,
      ...(category?.syn ?? []),
      ...place.tags,
    ].join(' '),
  ).join(' ')} `;
  haystacks.set(place, { russian, value });
  return value;
}

/**
 * Facets intersect: a place must satisfy every active facet at once. Inside the taxonomy facet
 * selected groups and categories add up (a group or any chosen category), as do towns.
 */
export function applyFilters(places: readonly Place[], filters: CompanionFilters, context: FilterContext): Place[] {
  const datasets = new Set(filters.datasets);
  const groups = new Set(filters.groups);
  const categories = new Set(filters.categories);
  const regions = new Set(filters.regions);
  const taxonomy = groups.size > 0 || categories.size > 0;
  const collection = collectionDef(filters.collection);
  const terms = filters.query.trim() ? queryTokens(filters.query) : [];
  const rawTerms = filters.query.trim() ? normalizeText(filters.query).split(' ') : [];
  return places.filter((place) => {
    const dataset = datasetOf(place);
    if (!datasets.has(dataset)) return false;
    if (dataset === 'gtadb' && !filters.bareCommunity && isBareCommunityPlace(place)) return false;
    // A kind of community place was asked for: nothing from the other bases can answer that.
    if (filters.communitySets.length && (dataset !== 'gtadb' || !filters.communitySets.some((id) => inCommunitySet(place, id)))) return false;
    const kind = kindOf(place);
    const category = kind ? categoryDef(kind) : null;
    if (taxonomy) {
      if (!category) return false;
      if (!categories.has(category.id) && !groups.has(category.group)) return false;
    }
    if (collection && !collection.test(place, kind)) return false;
    if (filters.trackableOnly && !category?.track) return false;
    if (regions.size && !regions.has(place.region)) return false;
    if (filters.found === 'found' && !context.found.has(place.id)) return false;
    if (filters.found === 'missing' && context.found.has(place.id)) return false;
    if (filters.favoritesOnly && !context.favorites.has(place.id)) return false;
    if (filters.withNotes && !context.notes.has(place.id)) return false;
    if (filters.withDescription && !place.description) return false;
    if (terms.length) {
      const text = haystack(place, context.russian ?? null, context.russianNames ?? null);
      const matches = (list: string[]) => list.every((term) => text.includes(` ${term}`));
      if (!matches(terms) && !matches(rawTerms)) return false;
    }
    return true;
  });
}

export function toggleValue<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}
