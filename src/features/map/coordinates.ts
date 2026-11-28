import type { Position } from '../../domain/types';
import { CANONICAL_BOUNDS } from '../street-leonida/leonida-coordinates';

export interface MapBounds {
  west: number;
  east: number;
  south: number;
  north: number;
}

/** The SVG viewBox is world x*2, y*-2; imageOverlay uses these original GTADB bounds. */
export const BASEMAP_BOUNDS: MapBounds = CANONICAL_BOUNDS;
/**
 * Raw X/Y accepted for public data. The owner's point base reaches south of the Atlas raster
 * (lighthouses and sea spots near y = -8300), so data bounds extend there; the raster does not.
 */
export const DATA_BOUNDS: MapBounds = { ...CANONICAL_BOUNDS, south: -10000 };
/** Fits the source's occupied extent, including the Keys and northern community coverage. */
export const INITIAL_BOUNDS: MapBounds = { west: -10000, east: 3300, south: -8000, north: 9200 };
export const MIN_ZOOM = -7;
export const MAX_ZOOM = 3;

/** Leaflet calls the tuple lat/lng; CRS.Simple treats it as raw y/x, without projection. */
export function toMapCoordinate(position: Position): [number, number] {
  return [position.y, position.x];
}

export function fromMapCoordinate(point: { lat: number; lng: number }): Position {
  return { x: point.lng, y: point.lat };
}

export function isValidPosition(position: Position | null | undefined): position is Position {
  return Boolean(
    position &&
    Number.isFinite(position.x) &&
    Number.isFinite(position.y) &&
    position.x >= DATA_BOUNDS.west &&
    position.x <= DATA_BOUNDS.east &&
    position.y >= DATA_BOUNDS.south &&
    position.y <= DATA_BOUNDS.north,
  );
}

/** Personal markers stay inside the original Atlas frame so backups remain portable. */
export function isPlaceablePosition(position: Position | null | undefined): position is Position {
  return isValidPosition(position) && position.y >= BASEMAP_BOUNDS.south;
}

export function containsPosition(bounds: MapBounds, position: Position): boolean {
  return (
    position.x >= bounds.west &&
    position.x <= bounds.east &&
    position.y >= bounds.south &&
    position.y <= bounds.north
  );
}

/** Move the camera south so a focused place sits above a mobile bottom details panel. */
export function getFocusCenter(
  position: Position,
  zoom: number,
  viewportHeight: number,
  mobileDetails: boolean,
): Position {
  return mobileDetails
    ? { x: position.x, y: position.y - (viewportHeight * 0.22) / Math.pow(2, zoom) }
    : position;
}
