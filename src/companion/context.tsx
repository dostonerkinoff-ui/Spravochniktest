import { createContext, useContext } from 'react';
import type { Place } from '../domain/types';
import { categoryDef, type GroupId } from './data/categories';
import { datasetOf, kindOf } from './data/points';
import type { FilterContext } from './filters';

export interface KindStat {
  kind: string;
  total: number;
  found: number;
}
export interface GroupStat {
  group: GroupId;
  total: number;
  found: number;
  trackTotal: number;
  trackFound: number;
}
export interface Stats {
  byKind: Map<string, KindStat>;
  byGroup: Map<GroupId, GroupStat>;
  total: number;
  found: number;
  trackTotal: number;
  trackFound: number;
}

export interface CompanionData {
  /** Every record: the LEONIDA point base, Atlas community places and personal markers. */
  all: Place[];
  byId: Map<string, Place>;
  leonida: Place[];
  context: FilterContext;
  stats: Stats;
  /** Source categories present in the base, in registry order. */
  kinds: string[];
  /** Towns with the number of LEONIDA points nearest to each. */
  towns: { name: string; total: number; x: number; y: number }[];
}

export function computeStats(leonida: readonly Place[], found: ReadonlySet<string>): Stats {
  const byKind = new Map<string, KindStat>();
  const byGroup = new Map<GroupId, GroupStat>();
  let total = 0;
  let foundTotal = 0;
  let trackTotal = 0;
  let trackFound = 0;
  for (const place of leonida) {
    const kind = kindOf(place);
    if (!kind) continue;
    const category = categoryDef(kind);
    const isFound = found.has(place.id);
    const kindStat = byKind.get(kind) ?? { kind, total: 0, found: 0 };
    kindStat.total++;
    if (isFound) kindStat.found++;
    byKind.set(kind, kindStat);
    const groupStat =
      byGroup.get(category.group) ?? { group: category.group, total: 0, found: 0, trackTotal: 0, trackFound: 0 };
    groupStat.total++;
    if (isFound) groupStat.found++;
    if (category.track) {
      groupStat.trackTotal++;
      trackTotal++;
      if (isFound) {
        groupStat.trackFound++;
        trackFound++;
      }
    }
    byGroup.set(category.group, groupStat);
    total++;
    if (isFound) foundTotal++;
  }
  return { byKind, byGroup, total, found: foundTotal, trackTotal, trackFound };
}

export function computeTowns(leonida: readonly Place[]): CompanionData['towns'] {
  const counts = new Map<string, number>();
  for (const place of leonida) counts.set(place.region, (counts.get(place.region) ?? 0) + 1);
  return leonida
    .filter((place) => kindOf(place) === 'city-town' && place.position)
    .map((place) => ({
      name: place.title,
      total: counts.get(place.title) ?? 0,
      x: place.position!.x,
      y: place.position!.y,
    }))
    .sort((a, b) => b.total - a.total);
}

export function splitLeonida(all: readonly Place[]): Place[] {
  return all.filter((place) => datasetOf(place) === 'leonida');
}

const Context = createContext<CompanionData | null>(null);
export const CompanionDataProvider = Context.Provider;
export function useData(): CompanionData {
  const value = useContext(Context);
  if (!value) throw new Error('Companion data is not available here.');
  return value;
}
