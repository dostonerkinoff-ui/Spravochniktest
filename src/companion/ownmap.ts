/**
 * The companion's own basemap, drawn by `scripts/build-own-map.py`. It shares the grid of the
 * game-map tiles, so it is registered to game coordinates the same way.
 *
 * Since 2 December 2026 it is a redrawing of the in-game map: a program reads from the game map
 * where the water, land cover, buildings, railways and roads are and paints each afresh in the
 * app's palette. No pixel of the game map is copied, but every position is the game map's, and
 * that map is Rockstar Games' work. The builder can still draw the earlier version from the
 * Yanis v16 community map (`--geometry community`), which is approximate.
 *
 * Open sea has no tile files: one shared sea tile stands in, and `rows` says where.
 */
interface Level {
  level: number;
  tiles: number;
  x: number[];
  y: number[];
  metresPerPixel: number;
  bounds: { west: number; east: number; north: number; south: number };
  /** One string per tile row, west to east: "1" where a tile file exists. */
  rows: string[];
}
interface Meta {
  /** 'game': shapes read from the in-game map; 'community': the Yanis v16 map restyled. */
  geometry?: 'game' | 'community';
  source: { name: string; attribution: string; revision: string; license: string };
  sea: string;
  bytes: number;
  levels: Level[];
}

const found = import.meta.glob<Meta>('../../public/assets/own-map/metadata.json', { eager: true, import: 'default' });
const meta: Meta | undefined = Object.values(found)[0];
const base = import.meta.env.BASE_URL ?? '/';
const root = `${base.endsWith('/') ? base : `${base}/`}assets/own-map`;
const levels = meta?.levels ?? [];
const byLevel = new Map(levels.map((item) => [item.level, item]));
const deepest = levels[levels.length - 1];

/** Whether the pyramid has a tile file at this place; elsewhere the sea tile is drawn. */
export function ownTileExists(level: number, x: number, y: number): boolean {
  const info = byLevel.get(level);
  if (!info) return false;
  return info.rows[y - info.y[0]!]?.[x - info.x[0]!] === '1';
}

export const OWN_MAP = deepest
  ? {
      url: (level: number, x: number, y: number) =>
        ownTileExists(level, x, y) ? `${root}/tiles/${level}/${level},${y},${x}.webp` : `${root}/sea.webp`,
      bounds: deepest.bounds,
      minLevel: levels[0]!.level,
      maxLevel: deepest.level,
      variant: 'own' as const,
    }
  : null;

export const OWN_MAP_SOURCE = meta?.source ?? null;
/** Whether the shapes of the own map follow the in-game map (true) or the community reconstruction. */
export const OWN_MAP_FROM_GAME = meta?.geometry === 'game';
export const OWN_MAP_LEVELS: readonly Level[] = levels;
