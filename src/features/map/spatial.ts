import type { Place, Position } from '../../domain/types';
import { DATA_BOUNDS, containsPosition, isValidPosition, type MapBounds } from './coordinates';

type PositionedPlace = Place & { position: Position };
export interface SpatialIndex {
  cellSize: number;
  cells: Map<string, PositionedPlace[]>;
}
export interface PlaceCluster {
  id: string;
  position: Position;
  places: PositionedPlace[];
  /**
   * Only for a place drawn off its own spot at the closest zoom: the side its name goes to, so the
   * name does not lie across the neighbour it was moved away from.
   */
  label?: 'left' | 'right' | 'top' | 'bottom';
}
export interface ClusterOptions {
  zoom: number;
  enabled: boolean;
  selectedId?: string | null;
  maxMarkers?: number;
  /**
   * Set at the closest zoom: the width of one marker in game units. Nothing is merged there, since
   * a numbered circle could never be opened by zooming. Places that would cover each other are
   * drawn one marker apart around their common centre instead, so each can be seen and tapped.
   * Only the drawing moves; a place keeps its own position everywhere else.
   */
  apart?: number;
}

export function buildSpatialIndex(places: readonly Place[], cellSize = 512): SpatialIndex {
  if (!Number.isFinite(cellSize) || cellSize <= 0)
    throw new Error('Spatial cell size must be positive.');
  const cells = new Map<string, PositionedPlace[]>();
  for (const place of places) {
    if (!isValidPosition(place.position)) continue;
    const key = `${Math.floor(place.position.x / cellSize)}:${Math.floor(place.position.y / cellSize)}`;
    const bucket = cells.get(key) ?? [];
    bucket.push(place as PositionedPlace);
    cells.set(key, bucket);
  }
  return { cellSize, cells };
}

/** Cell lookup avoids scanning the full catalogue for each settled map movement. */
export function querySpatialIndex(index: SpatialIndex, bounds: MapBounds): PositionedPlace[] {
  if (![bounds.west, bounds.east, bounds.south, bounds.north].every(Number.isFinite)) return [];
  const west = Math.max(bounds.west, DATA_BOUNDS.west);
  const east = Math.min(bounds.east, DATA_BOUNDS.east);
  const south = Math.max(bounds.south, DATA_BOUNDS.south);
  const north = Math.min(bounds.north, DATA_BOUNDS.north);
  if (west > east || south > north) return [];
  const result: PositionedPlace[] = [];
  for (
    let column = Math.floor(west / index.cellSize);
    column <= Math.floor(east / index.cellSize);
    column++
  ) {
    for (
      let row = Math.floor(south / index.cellSize);
      row <= Math.floor(north / index.cellSize);
      row++
    ) {
      for (const place of index.cells.get(`${column}:${row}`) ?? []) {
        if (containsPosition(bounds, place.position)) result.push(place);
      }
    }
  }
  return result;
}

/** Two markers nearer than this share of a marker's width hide too much of each other. */
const COVERING = 0.7;

/**
 * One marker per place. Places that would cover each other are moved onto a small ring around
 * their common centre, one marker's width (`step`) between neighbours. Two stand left and right,
 * four make a square, an odd number starts from the top; the order is by id, so nothing swaps
 * places between redraws. Each moved place says which side its name goes to.
 */
function drawApart(places: readonly PositionedPlace[], step: number): PlaceCluster[] {
  const near = step * COVERING;
  const parent = places.map((_, index) => index);
  const find = (index: number): number => {
    while (parent[index] !== index) {
      parent[index] = parent[parent[index]!]!;
      index = parent[index]!;
    }
    return index;
  };
  for (let a = 0; a < places.length; a += 1) {
    for (let b = a + 1; b < places.length; b += 1) {
      const dx = places[a]!.position.x - places[b]!.position.x;
      const dy = places[a]!.position.y - places[b]!.position.y;
      if (dx * dx + dy * dy < near * near) parent[find(a)] = find(b);
    }
  }
  const knots = new Map<number, PositionedPlace[]>();
  places.forEach((place, index) => {
    const root = find(index);
    knots.set(root, [...(knots.get(root) ?? []), place]);
  });
  const result: PlaceCluster[] = [];
  for (const members of knots.values()) {
    if (members.length === 1) {
      result.push({ id: members[0]!.id, position: members[0]!.position, places: [members[0]!] });
      continue;
    }
    const count = members.length;
    const sorted = [...members].sort((a, b) => a.id.localeCompare(b.id));
    const centre = sorted.reduce((sum, place) => ({ x: sum.x + place.position.x / count, y: sum.y + place.position.y / count }), { x: 0, y: 0 });
    const radius = step / (2 * Math.sin(Math.PI / count));
    // North is up. An even number leaves the middle column free, so every name has a free side.
    const first = count % 2 === 0 ? -Math.PI / 2 + Math.PI / count : Math.PI / 2;
    sorted.forEach((place, index) => {
      const angle = first - (2 * Math.PI * index) / count;
      const across = Math.cos(angle);
      const label = Math.abs(across) < 1e-6 ? (Math.sin(angle) > 0 ? 'top' : 'bottom') : across > 0 ? 'right' : 'left';
      result.push({
        id: place.id,
        position: { x: centre.x + radius * across, y: centre.y + radius * Math.sin(angle) },
        places: [place],
        label,
      });
    });
  }
  return result;
}

/** Screen-sized cells create stable groups. At extreme density grouping is a mandatory DOM budget. */
export function clusterPlaces(places: readonly Place[], options: ClusterOptions): PlaceCluster[] {
  const positioned = places.filter((place): place is PositionedPlace =>
    isValidPosition(place.position),
  );
  const maxMarkers = Math.max(32, options.maxMarkers ?? 360);
  if (options.apart && options.apart > 0 && positioned.length <= maxMarkers) return drawApart(positioned, options.apart);
  if (!options.enabled && positioned.length <= maxMarkers) {
    return positioned.map((place) => ({ id: place.id, position: place.position, places: [place] }));
  }
  let cellSize = 60 / Math.pow(2, Number.isFinite(options.zoom) ? options.zoom : 0);
  // Keep the small reference-region set legible while reserving a bounded part of the DOM budget.
  const referenceIds = new Set(
    positioned
      .filter((place) => place.layerId === 'regions')
      .slice(0, 12)
      .map((place) => place.id),
  );
  let groups: PlaceCluster[] = [];
  // Doubling cell size converges to at most four spatial quadrants plus the selected place.
  for (let pass = 0; pass < 32; pass++) {
    const buckets = new Map<string, PositionedPlace[]>();
    for (const place of positioned) {
      const key =
        place.id === options.selectedId || referenceIds.has(place.id)
          ? `reference:${place.id}`
          : `grid:${cellSize}:${Math.floor(place.position.x / cellSize)}:${Math.floor(place.position.y / cellSize)}`;
      const bucket = buckets.get(key) ?? [];
      bucket.push(place);
      buckets.set(key, bucket);
    }
    groups = [...buckets].map(([id, members]) => ({
      id: members.length === 1 ? members[0]!.id : id,
      position: members.reduce(
        (sum, place) => ({
          x: sum.x + place.position.x / members.length,
          y: sum.y + place.position.y / members.length,
        }),
        { x: 0, y: 0 },
      ),
      places: members,
    }));
    if (groups.length <= maxMarkers) return groups;
    cellSize *= 2;
  }
  return groups;
}
