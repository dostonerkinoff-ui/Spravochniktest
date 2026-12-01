import { existsSync, readFileSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import game from '../../public/assets/gtadb-map/metadata.json';
import meta from '../../public/assets/own-map/metadata.json';
import { SOURCES } from '../../src/companion/data/sources';
import { GAME_MAP } from '../../src/companion/gamemap';
import { OWN_MAP, OWN_MAP_FROM_GAME, OWN_MAP_SOURCE, ownTileExists } from '../../src/companion/ownmap';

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
    expect(meta.levels.map((item) => item.level)).toEqual([0, 1, 2, 3, 4, 5, 6]);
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
    expect(total).toBe(10731);
    expect(existsSync('public/assets/own-map/sea.webp')).toBe(true);
    expect(meta.sea).toBe('#265e70');
    // Open sea takes no files: well under half of the rectangle is drawn at the deepest level.
    const deepest = meta.levels.at(-1)!;
    expect(deepest.tiles).toBeLessThan(0.4 * deepest.rows.length * deepest.rows[0]!.length);
  });

  it('shares the grid and the extent of the game-map tiles, and goes one level deeper', () => {
    const map = OWN_MAP!;
    expect(map.minLevel).toBe(0);
    expect(map.maxLevel).toBe(6);
    expect(map.variant).toBe('own');
    expect(map.bounds).toEqual(GAME_MAP!.bounds);
    game.levels.forEach((level, index) => {
      expect(meta.levels[index]!.x).toEqual(level.x);
      expect(meta.levels[index]!.y).toEqual(level.y);
      expect(meta.levels[index]!.metresPerPixel).toBe(level.metresPerPixel);
    });
    // Level 6 is drawn from the game map's own level 6: two pixels per game unit, the same ground.
    const [five, six] = [meta.levels[5]!, meta.levels[6]!];
    expect(six.metresPerPixel).toBe(0.5);
    expect(six.x).toEqual([five.x[0]! * 2, five.x[1]! * 2 + 1]);
    expect(six.y).toEqual([five.y[0]! * 2, five.y[1]! * 2 + 1]);
    expect(six.bounds).toEqual(five.bounds);
    // Every level-5 tile has at least one of its four level-6 tiles, and the other way round.
    for (let y = five.y[0]!; y <= five.y[1]!; y += 1) {
      for (let x = five.x[0]!; x <= five.x[1]!; x += 1) {
        const below = [0, 1].some((dy) => [0, 1].some((dx) => ownTileExists(6, 2 * x + dx, 2 * y + dy)));
        expect(below, `5,${y},${x}`).toBe(ownTileExists(5, x, y));
      }
    }
    expect(map.url(5, 62, 61)).toMatch(/assets\/own-map\/tiles\/5\/5,61,62\.webp$/);
    expect(map.url(6, 124, 122)).toMatch(/assets\/own-map\/tiles\/6\/6,122,124\.webp$/);
    // Far out at sea there is no file: the shared sea tile is used.
    expect(ownTileExists(5, 80, 20)).toBe(false);
    expect(map.url(5, 80, 20)).toMatch(/assets\/own-map\/sea\.webp$/);
    expect(ownTileExists(9, 0, 0)).toBe(false);
  });

  it('says plainly that it is a redrawing of the in-game map and claims no licence for it', () => {
    expect(meta.geometry).toBe('game');
    expect(OWN_MAP_FROM_GAME).toBe(true);
    expect(meta.official).toBe(false);
    expect(meta.confidence).toBe('TRACED_FROM_GAME_MAP');
    expect(OWN_MAP_SOURCE!.name).toContain('© Rockstar Games');
    expect(OWN_MAP_SOURCE!.license).toMatch(/^No licence for the in-game map itself/);
    expect(meta.source.attribution).toBe('GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org');
    // The redrawing is made from the very tiles the game-map layer ships, at their pinned revision.
    expect(meta.source.revision).toBe(game.source.revision);
    expect(meta.changes).toMatch(/A redrawing, not a copy/);
    expect(meta.changes).toMatch(/No pixel of the game map is copied/);
    expect(meta.changes).toMatch(/The positions of everything are those of the game map/);
    const note = readFileSync('public/assets/own-map/ATTRIBUTION.md', 'utf8');
    for (const text of ['redrawing of the in-game map', 'work of Rockstar Games', 'There is no licence for it', 'GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org', 'Changes made', 'Not official', 'Not an independent map', '--geometry community']) {
      expect(note, text).toContain(text);
    }
    const listed = SOURCES.find((item) => item.id === 'own-map')!;
    expect(listed.name).toContain('© Rockstar Games');
    expect(listed.license).toMatch(/^Нет лицензии на саму карту/);
    expect(listed.termsRu).toContain('лицензии на это нет, разрешения никто не давал');
    expect(listed.termsRu).toContain('будет убрана по требованию правообладателя');
    expect(listed.termsEn).toContain('there is no licence for that and nobody gave permission');
  });

  it('holds no pixel of the game map: its colours are the companion palette, not the game\'s', async () => {
    // The same tile of both maps: downtown Vice City. The game draws streets near-white on blue-grey;
    // the redrawing has dark streets on cream, and none of the game's blue-grey ground.
    const own = await sharp(file(5, 60, 58)).removeAlpha().raw().toBuffer();
    const theirs = await sharp('public/assets/gtadb-map/day/5/5,58,60.jpg').removeAlpha().raw().toBuffer();
    let same = 0;
    let gameGround = 0;
    let darkStreet = 0;
    for (let i = 0; i < own.length; i += 3) {
      const [r, g, b] = [own[i]!, own[i + 1]!, own[i + 2]!];
      if (Math.abs(r - theirs[i]!) + Math.abs(g - theirs[i + 1]!) + Math.abs(b - theirs[i + 2]!) < 24) same += 1;
      if (Math.abs(r - 158) + Math.abs(g - 165) + Math.abs(b - 173) < 18) gameGround += 1;
      if (Math.abs(r - 96) + Math.abs(g - 114) + Math.abs(b - 118) < 18) darkStreet += 1;
    }
    const pixels = own.length / 3;
    expect(same / pixels).toBeLessThan(0.01);
    expect(gameGround / pixels).toBeLessThan(0.01);
    expect(darkStreet / pixels).toBeGreaterThan(0.1);
  });

  it('is registered to game coordinates: known places fall where they should', async () => {
    // Open sea far east of the state, the middle of the big lake, and dry land in Vice City and up north.
    expect(await pixelAt(7000, 0)).toEqual(sea);
    expect(isWater(await pixelAt(640, 5200))).toBe(true);
    for (const [x, y] of [[-260, 715], [-1200, 7600], [-3600, -300]]) expect(isWater(await pixelAt(x!, y!)), `${x},${y}`).toBe(false);
  });

  it('puts no point of the base on water where the game map has land', async () => {
    const gameTiles = new Map<string, Buffer | null>();
    async function gamePixel(x: number, y: number): Promise<number[]> {
      const px = Math.floor(x + 16384);
      const py = Math.floor(16384 - y);
      const tx = Math.floor(px / 256);
      const ty = Math.floor(py / 256);
      const key = `public/assets/gtadb-map/day/5/5,${ty},${tx}.jpg`;
      if (!gameTiles.has(key)) gameTiles.set(key, existsSync(key) ? await sharp(key).removeAlpha().raw().toBuffer() : null);
      const data = gameTiles.get(key);
      if (!data) return [46, 146, 178];
      const offset = ((py - ty * 256) * 256 + (px - tx * 256)) * 3;
      return [data[offset]!, data[offset + 1]!, data[offset + 2]!];
    }
    const gameWater = ([r, g, b]: number[]) => b! - r! > 40 && b! > g! - 6 && g! - r! > 26;
    let wet = 0;
    let wetOnlyHere = 0;
    for (const point of base.points) {
      if (!isWater(await pixelAt(point[3], point[4]))) continue;
      wet += 1;
      if (!gameWater(await gamePixel(point[3], point[4]))) wetOnlyHere += 1;
    }
    // Points on water are boats, reefs and wrecks, as on the game map. The earlier version of this
    // basemap, drawn from the community map, had about 120 points on water where the game has land.
    expect(wetOnlyHere).toBe(0);
    expect(wet).toBeGreaterThan(250);
    expect(wet / base.points.length).toBeLessThan(0.08);
    const south = Math.min(...base.points.map((point) => point[4]));
    expect(south).toBeGreaterThan(OWN_MAP!.bounds.south + 4 * 256);
  }, 180_000);
});
