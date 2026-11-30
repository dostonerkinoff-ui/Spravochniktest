import { existsSync, readFileSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import game from '../../public/assets/gtadb-map/metadata.json';
import meta from '../../public/assets/own-map/metadata.json';
import { SOURCES } from '../../src/companion/data/sources';
import { GAME_MAP } from '../../src/companion/gamemap';
import { OWN_MAP, OWN_MAP_SOURCE, ownTileExists } from '../../src/companion/ownmap';

const base = JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')) as {
  points: [string, string, number, number, number, string | null][];
};
const file = (level: number, x: number, y: number) => `public/assets/own-map/tiles/${level}/${level},${y},${x}.webp`;
const sea = [38, 94, 112];
/** Open sea and its shore glow: a teal between the deep colour and the shore colour. */
const isWater = ([r, g, b]: number[]) => g! > r! + 40 && b! > g! + 4 && r! < 125;

const decoded = new Map<string, Buffer>();
async function pixelAt(x: number, y: number): Promise<number[]> {
  const px = Math.floor(x + 16384);
  const py = Math.floor(16384 - y);
  const tx = Math.floor(px / 256);
  const ty = Math.floor(py / 256);
  if (!ownTileExists(5, tx, ty)) return sea;
  const key = file(5, tx, ty);
  if (!decoded.has(key)) decoded.set(key, await sharp(key).removeAlpha().raw().toBuffer());
  const offset = ((py - ty * 256) * 256 + (px - tx * 256)) * 3;
  const data = decoded.get(key)!;
  return [data[offset]!, data[offset + 1]!, data[offset + 2]!];
}

describe('own basemap', () => {
  it('ships exactly the tiles its metadata lists, and one sea tile for the rest', () => {
    expect(meta.levels.map((item) => item.level)).toEqual([0, 1, 2, 3, 4, 5]);
    let total = 0;
    for (const level of meta.levels) {
      const names = new Set(readdirSync(`public/assets/own-map/tiles/${level.level}`));
      expect(names.size).toBe(level.tiles);
      expect(level.rows).toHaveLength(level.y[1]! - level.y[0]! + 1);
      let listed = 0;
      level.rows.forEach((row, dy) => {
        expect(row).toHaveLength(level.x[1]! - level.x[0]! + 1);
        [...row].forEach((bit, dx) => {
          const x = level.x[0]! + dx;
          const y = level.y[0]! + dy;
          expect(names.has(`${level.level},${y},${x}.webp`), `${level.level},${y},${x}`).toBe(bit === '1');
          expect(ownTileExists(level.level, x, y)).toBe(bit === '1');
          if (bit === '1') listed += 1;
        });
      });
      expect(listed).toBe(level.tiles);
      total += level.tiles;
    }
    expect(total).toBe(2908);
    expect(existsSync('public/assets/own-map/sea.webp')).toBe(true);
    expect(meta.sea).toBe('#265e70');
    // Open sea takes no files: well under half of the rectangle is drawn at the deepest level.
    const deepest = meta.levels.at(-1)!;
    expect(deepest.tiles).toBeLessThan(0.4 * deepest.rows.length * deepest.rows[0]!.length);
  });

  it('shares the grid and the extent of the game-map tiles', () => {
    const map = OWN_MAP!;
    expect(map.minLevel).toBe(0);
    expect(map.maxLevel).toBe(5);
    expect(map.variant).toBe('own');
    expect(map.bounds).toEqual(GAME_MAP!.bounds);
    meta.levels.forEach((level, index) => {
      expect(level.x).toEqual(game.levels[index]!.x);
      expect(level.y).toEqual(game.levels[index]!.y);
      expect(level.metresPerPixel).toBe(game.levels[index]!.metresPerPixel);
    });
    expect(map.url(5, 62, 61)).toMatch(/assets\/own-map\/tiles\/5\/5,61,62\.webp$/);
    // Far out at sea there is no file: the shared sea tile is used.
    expect(ownTileExists(5, 80, 20)).toBe(false);
    expect(map.url(5, 80, 20)).toMatch(/assets\/own-map\/sea\.webp$/);
    expect(ownTileExists(9, 0, 0)).toBe(false);
  });

  it('leaves the panel of the source out: no tile west of the geography', () => {
    // The source keeps credits, a legend and trailer frames left of level-5 pixel 5384 (tile 21).
    for (const name of readdirSync('public/assets/own-map/tiles/5')) {
      const [, , x] = name.replace('.webp', '').split(',').map(Number);
      expect(x, name).toBeGreaterThanOrEqual(21);
    }
  });

  it('credits the community map, says what was changed and claims nothing official', () => {
    expect(OWN_MAP_SOURCE!.license).toBe('CC BY 4.0');
    expect(meta.source.attribution).toBe('GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org');
    expect(meta.source.revision).toBe('7c3f8c295d64254e6b6d269b77c6f84fc4339f9c');
    expect(meta.official).toBe(false);
    expect(meta.confidence).toBe('APPROXIMATE');
    expect(meta.changes).toMatch(/Recoloured/);
    expect(meta.changes).toMatch(/No coast, road or building was added/);
    const note = readFileSync('public/assets/own-map/ATTRIBUTION.md', 'utf8');
    for (const text of ['Yanis v16 GTA VI Community Map', 'CC BY 4.0', 'https://map.gtadb.org', 'Changes made', 'APPROXIMATE', 'Not official', 'trailer frames']) expect(note, text).toContain(text);
    const listed = SOURCES.find((item) => item.id === 'own-map')!;
    expect(listed.license).toBe('CC BY 4.0');
    expect(listed.termsRu).toContain('Rockstar Games');
    expect(listed.termsRu).toContain('приблизительная');
    expect(listed.termsEn).toContain('approximate');
  });

  it('is registered to game coordinates: known places fall where they should', async () => {
    // Open sea far east of the state, the middle of the big lake, and dry land in Vice City and up north.
    expect(await pixelAt(7000, 0)).toEqual(sea);
    expect(isWater(await pixelAt(640, 5200))).toBe(true);
    for (const [x, y] of [[-260, 715], [-1200, 7600], [-3600, -300]]) expect(isWater(await pixelAt(x!, y!)), `${x},${y}`).toBe(false);
  });

  it('puts nearly every point of the base on land, as the game map does', async () => {
    let wet = 0;
    for (const point of base.points) if (isWater(await pixelAt(point[3], point[4]))) wet += 1;
    // Points on water are boats, piers, reefs and wrecks (the game map has about as many), plus
    // the places where this drawing's coast differs from the game's. Every point lies within the drawing.
    expect(wet).toBeGreaterThan(300);
    expect(wet / base.points.length).toBeLessThan(0.08);
    const south = Math.min(...base.points.map((point) => point[4]));
    expect(south).toBeGreaterThan(OWN_MAP!.bounds.south + 4 * 256);
  }, 120_000);
});
