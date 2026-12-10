import type { Position } from '../../domain/types';
import { formatNumber, translate, type Lang } from '../i18n';
import {
  BASEMAP_BOUNDS,
  DATA_BOUNDS,
  fromMapCoordinate,
  isValidPosition,
  toMapCoordinate,
  type MapBounds,
} from '../../features/map/coordinates';

/**
 * The one coordinate service of the app. Everything is raw game X/Y (the GTADB frame the Atlas
 * already uses): no latitude/longitude and no conversion between the point base and the map.
 */
export { BASEMAP_BOUNDS, DATA_BOUNDS, fromMapCoordinate, isValidPosition, toMapCoordinate };
export type { MapBounds };

export interface PosterGeoreference {
  image: { width: number; height: number };
  transform: { sx: number; sy: number; tx: number; ty: number };
  gameBounds: MapBounds;
  unitsPerPixel: { x: number; y: number };
  fit: {
    allPoints: {
      landN: number;
      onLandPercent: number;
      roadN: number;
      roadMedianUnits: number;
      roadP90Units: number;
    };
  };
}

export function gameToPoster(position: Position, geo: PosterGeoreference): { px: number; py: number } {
  return {
    px: geo.transform.sx * position.x + geo.transform.tx,
    py: -geo.transform.sy * position.y + geo.transform.ty,
  };
}

export function posterToGame(point: { px: number; py: number }, geo: PosterGeoreference): Position {
  return {
    x: (point.px - geo.transform.tx) / geo.transform.sx,
    y: (geo.transform.ty - point.py) / geo.transform.sy,
  };
}

export function distance(a: Position, b: Position): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Source values are shown untouched; only binary float noise is trimmed. */
export function formatCoordinate(value: number): string {
  return String(Math.round(value * 100) / 100);
}

export function formatPosition(position: Position): string {
  return `${formatCoordinate(position.x)}, ${formatCoordinate(position.y)}`;
}

/** Accepts "-260 715", "-260, 715", "x:-260 y:715", "X=-260.5; Y=715". */
export function parsePosition(text: string): Position | null {
  const cleaned = text
    .replace(/[хХ]/g, 'x')
    .replace(/[уУ]/g, 'y')
    .replace(/−/g, '-')
    .trim();
  if (!/^[\sxy:=,;()[\]\-+.\d/|]+$/i.test(cleaned)) return null;
  const numbers = cleaned.match(/[-+]?\d+(?:\.\d+)?/g);
  if (!numbers || numbers.length !== 2) return null;
  const position = { x: Number(numbers[0]), y: Number(numbers[1]) };
  return isValidPosition(position) ? position : null;
}

/** Straight-line distance only. The app has no road network, so this is never a travel time. */
export function formatDistance(units: number, lang: Lang): string {
  const rounded = units >= 100 ? Math.round(units / 10) * 10 : Math.round(units);
  return `${formatNumber(rounded, lang)} ${translate(lang, 'ед.', 'units')}`;
}

export function boundsAround(center: Position, radius: number): MapBounds {
  return {
    west: center.x - radius,
    east: center.x + radius,
    south: center.y - radius,
    north: center.y + radius,
  };
}
