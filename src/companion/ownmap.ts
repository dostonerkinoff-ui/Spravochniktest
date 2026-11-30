/**
 * The companion's own basemap: the Yanis v16 community map (GTADB, CC BY 4.0), redrawn at full
 * resolution in the app's palette by `scripts/build-own-map.py`. It shares the grid of the
 * game-map tiles, so it is registered to game coordinates the same way.
 *
 * The drawing is a reconstruction made before the game's release: approximate. Its coast agrees
 * with the game map closely but not exactly, so about 120 of the 6,512 points of the base sit
 * on water where the game has land. It holds no Rockstar Games artwork.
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
export const OWN_MAP_LEVELS: readonly Level[] = levels;
