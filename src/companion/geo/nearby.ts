import type { Place, Position } from '../../domain/types';
import { buildSpatialIndex, querySpatialIndex, type SpatialIndex } from '../../features/map/spatial';
import { boundsAround, distance } from './coordinates';

export interface NearbyHit {
  place: Place & { position: Position };
  distance: number;
}

const indexes = new WeakMap<readonly Place[], SpatialIndex>();
function indexFor(places: readonly Place[]): SpatialIndex {
  let index = indexes.get(places);
  if (!index) {
    index = buildSpatialIndex(places, 512);
    indexes.set(places, index);
  }
  return index;
}

/** Places within a straight-line radius, nearest first. Uses the Atlas grid index. */
export function findNearby(
  places: readonly Place[],
  center: Position,
  radius: number,
  options: { limit?: number; excludeId?: string | null } = {},
): NearbyHit[] {
  if (!Number.isFinite(radius) || radius <= 0) return [];
  const hits: NearbyHit[] = [];
  for (const place of querySpatialIndex(indexFor(places), boundsAround(center, radius))) {
    if (place.id === options.excludeId) continue;
    const d = distance(center, place.position);
    if (d <= radius) hits.push({ place, distance: d });
  }
  hits.sort((a, b) => a.distance - b.distance || a.place.id.localeCompare(b.place.id));
  return options.limit ? hits.slice(0, options.limit) : hits;
}

/** The k closest places, widening the search ring until enough are found. */
export function nearest(
  places: readonly Place[],
  center: Position,
  count: number,
  excludeId?: string | null,
): NearbyHit[] {
  let radius = 400;
  for (let attempt = 0; attempt < 8; attempt++) {
    const hits = findNearby(places, center, radius, { excludeId });
    if (hits.length >= count || radius > 30000) return hits.slice(0, count);
    radius *= 2;
  }
  return [];
}
