/**
 * The in-game map as tiles from GTADB (CC BY 4.0; the map artwork itself is Rockstar Games').
 * The tiles are registered to game coordinates by construction, so no fitting is involved:
 * a marker sits exactly where the game draws the place.
 *
 * The tiles are optional: a build whose `public/assets/gtadb-map` folder was removed has no
 * metadata file, and the app then offers the poster and the sketch only.
 */
interface Level {
  level: number;
  tiles: number;
  x: number[];
  y: number[];
  metresPerPixel: number;
  bounds: { west: number; east: number; north: number; south: number };
}
interface Meta {
  source: { attribution: string; artwork: string; revision: string; license: string };
  levels: Level[];
}

const found = import.meta.glob<Meta>('../../public/assets/gtadb-map/metadata.json', { eager: true, import: 'default' });
const meta: Meta | undefined = Object.values(found)[0];
const base = import.meta.env.BASE_URL ?? '/';
const root = `${base.endsWith('/') ? base : `${base}/`}assets/gtadb-map/day`;
const levels = meta?.levels ?? [];
const deepest = levels[levels.length - 1];

export const GAME_MAP = deepest
  ? {
      /** GTADB names a tile "{level},{y},{x}". */
      url: (level: number, x: number, y: number) => `${root}/${level}/${level},${y},${x}.jpg`,
      bounds: deepest.bounds,
      minLevel: levels[0]!.level,
      maxLevel: deepest.level,
    }
  : null;

export const GAME_MAP_SOURCE = meta?.source ?? null;

/** Tile that holds a game position at a level, or null when the pyramid has no tile there. */
export function gameTileAt(level: number, x: number, y: number): { x: number; y: number } | null {
  const info = levels.find((item) => item.level === level);
  if (!info) return null;
  const metresPerTile = 32768 / (4 * 2 ** level);
  const tile = { x: Math.floor((x + 16384) / metresPerTile), y: Math.floor((16384 - y) / metresPerTile) };
  return tile.x >= info.x[0]! && tile.x <= info.x[1]! && tile.y >= info.y[0]! && tile.y <= info.y[1]! ? tile : null;
}
