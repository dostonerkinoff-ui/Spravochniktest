import type { Place } from '../../domain/types';
import { datasetOf } from '../data/points';

/**
 * The named area a place of the point base stands in or is nearest to.
 *
 * The point base carries no towns of its own, so the name is read from the community places
 * around a point (GTADB, CC BY 4.0): each of them carries its in-game address, "Place, District,
 * Area". It is an orientation aid, not an administrative border.
 */

/** Within this distance the area is decided by a vote of the nearest community places. */
const RADIUS = 400;
/** How many of the nearest community places vote. */
const VOTERS = 5;
/** An area must be named by at least this many community places to be offered as a town. */
const MIN_PLACES = 8;
/** The whole state is not an area, and an address that starts with "?" is unknown. */
const notAnArea = (name: string) => !name || name.startsWith('?') || name === 'Leonida';

/** The last part of a community address. */
export function areaOf(address: string): string {
  const parts = address.split(',');
  return (parts[parts.length - 1] ?? '').trim();
}

interface Anchor {
  x: number;
  y: number;
  area: string;
}

/** Community places that name an area often enough to trust the name. */
export function areaAnchors(places: readonly Place[]): Anchor[] {
  const named: Anchor[] = [];
  const counts = new Map<string, number>();
  for (const place of places) {
    if (datasetOf(place) !== 'gtadb' || !place.position || !place.region) continue;
    const area = areaOf(place.region);
    if (notAnArea(area)) continue;
    named.push({ x: place.position.x, y: place.position.y, area });
    counts.set(area, (counts.get(area) ?? 0) + 1);
  }
  return named.filter((anchor) => (counts.get(anchor.area) ?? 0) >= MIN_PLACES);
}

/** A finder of the area of any point, built once over the anchors. */
export function areaFinder(anchors: readonly Anchor[]): (x: number, y: number) => string {
  const cells = new Map<string, Anchor[]>();
  const cell = (value: number) => Math.floor(value / RADIUS);
  for (const anchor of anchors) {
    const key = `${cell(anchor.x)}|${cell(anchor.y)}`;
    const list = cells.get(key);
    if (list) list.push(anchor);
    else cells.set(key, [anchor]);
  }
  return (x, y) => {
    if (!anchors.length) return '';
    const near: { d: number; area: string }[] = [];
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (const anchor of cells.get(`${cell(x) + dx}|${cell(y) + dy}`) ?? []) {
          const d = Math.hypot(anchor.x - x, anchor.y - y);
          if (d <= RADIUS) near.push({ d, area: anchor.area });
        }
      }
    }
    if (near.length) {
      near.sort((a, b) => a.d - b.d);
      const votes = new Map<string, number>();
      for (const item of near.slice(0, VOTERS)) votes.set(item.area, (votes.get(item.area) ?? 0) + 1);
      // The most named area wins; on a tie, the one whose place is nearest (the list is sorted).
      let best = near[0]!.area;
      for (const item of near.slice(0, VOTERS)) if ((votes.get(item.area) ?? 0) > (votes.get(best) ?? 0)) best = item.area;
      return best;
    }
    // Open country or open water: the nearest named place, however far.
    let best = '';
    let least = Infinity;
    for (const anchor of anchors) {
      const d = (anchor.x - x) ** 2 + (anchor.y - y) ** 2;
      if (d < least) {
        least = d;
        best = anchor.area;
      }
    }
    return best;
  };
}

/**
 * Fills the area of every place of the point base that has none. A base that brings its own
 * towns keeps them. Other places are returned as they are.
 */
export function withAreas(places: readonly Place[]): Place[] {
  const anchors = areaAnchors(places);
  if (!anchors.length) return [...places];
  const find = areaFinder(anchors);
  return places.map((place) => (datasetOf(place) === 'leonida' && !place.region && place.position ? { ...place, region: find(place.position.x, place.position.y) } : place));
}
