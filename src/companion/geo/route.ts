import type { Position } from '../../domain/types';
import { distance } from './coordinates';

export interface RouteStop {
  id: string;
  position: Position;
}

export interface PlannedRoute {
  order: string[];
  /** Straight-line length of each leg, in game units; the first leg starts at `start` if given. */
  legs: number[];
  total: number;
}

function length(points: readonly Position[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += distance(points[i - 1]!, points[i]!);
  return total;
}

/**
 * Visiting order for a set of stops: nearest-neighbour start, then 2-opt until no swap helps.
 * Distances are straight lines between points — the app has no road network, so the result is
 * a sensible order, not a driving time.
 */
export function planRoute(stops: readonly RouteStop[], start?: Position | null): PlannedRoute {
  if (!stops.length) return { order: [], legs: [], total: 0 };
  const remaining = [...stops];
  const ordered: RouteStop[] = [];
  let cursor: Position;
  if (start) cursor = start;
  else {
    // Without a start, begin at the stop furthest from the centre so the path sweeps across.
    const centre = {
      x: stops.reduce((sum, stop) => sum + stop.position.x, 0) / stops.length,
      y: stops.reduce((sum, stop) => sum + stop.position.y, 0) / stops.length,
    };
    let first = 0;
    remaining.forEach((stop, index) => {
      if (distance(stop.position, centre) > distance(remaining[first]!.position, centre)) first = index;
    });
    ordered.push(remaining.splice(first, 1)[0]!);
    cursor = ordered[0]!.position;
  }
  while (remaining.length) {
    let best = 0;
    let bestDistance = Infinity;
    remaining.forEach((stop, index) => {
      const d = distance(cursor, stop.position);
      if (d < bestDistance) {
        bestDistance = d;
        best = index;
      }
    });
    const next = remaining.splice(best, 1)[0]!;
    ordered.push(next);
    cursor = next.position;
  }
  // 2-opt on an open path. The optional start stays fixed at the front.
  const path: Position[] = [...(start ? [start] : []), ...ordered.map((stop) => stop.position)];
  const offset = start ? 1 : 0;
  if (ordered.length <= 400) {
    let improved = true;
    let passes = 0;
    while (improved && passes < 60) {
      improved = false;
      passes++;
      for (let i = Math.max(1, offset); i < path.length - 1; i++) {
        for (let j = i + 1; j < path.length; j++) {
          const before = distance(path[i - 1]!, path[i]!) + (j + 1 < path.length ? distance(path[j]!, path[j + 1]!) : 0);
          const after = distance(path[i - 1]!, path[j]!) + (j + 1 < path.length ? distance(path[i]!, path[j + 1]!) : 0);
          if (after + 1e-9 < before) {
            let left = i;
            let right = j;
            while (left < right) {
              const swapPosition = path[left]!;
              path[left] = path[right]!;
              path[right] = swapPosition;
              const a = left - offset;
              const b = right - offset;
              const swapStop = ordered[a]!;
              ordered[a] = ordered[b]!;
              ordered[b] = swapStop;
              left++;
              right--;
            }
            improved = true;
          }
        }
      }
    }
  }
  const legs: number[] = [];
  for (let i = 1; i < path.length; i++) legs.push(distance(path[i - 1]!, path[i]!));
  return { order: ordered.map((stop) => stop.id), legs, total: length(path) };
}
