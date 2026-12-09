// Copies the GTA VI in-game map tiles and the current landmark data from a local checkout of
// https://github.com/rolux/gtadb.org into the companion's public folder.
//
// GTADB asks not to fetch live data from its site and to use git instead:
//   git clone --depth 1 --filter=blob:none --sparse https://github.com/rolux/gtadb.org
//   git -C gtadb.org sparse-checkout set --no-cone /LICENSE-DATA /map/data/6/ \
//     /maps/tiles/6/day/0/ /maps/tiles/6/day/1/ /maps/tiles/6/day/2/ /maps/tiles/6/day/3/ /maps/tiles/6/day/4/ /maps/tiles/6/day/5/
//   node scripts/sync-leonida-gtadb.mjs path/to/gtadb.org
//
// To refresh the landmark data alone and leave the tiles as they are (the checkout then needs
// only /LICENSE-DATA and /map/data/6/):
//   node scripts/sync-leonida-gtadb.mjs path/to/gtadb.org --landmarks-only
//
// Data and tiles are CC BY 4.0 (LICENSE-DATA in that repository). Nothing is re-encoded:
// tiles are copied byte for byte, landmarks keep every field the app reads.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const landmarksOnly = args.includes('--landmarks-only');
const checkout = path.resolve(args.find((value) => !value.startsWith('--')) ?? '../../rolux/gtadb.org');
const root = fileURLToPath(new URL('..', import.meta.url));
const LEVELS = [0, 1, 2, 3, 4, 5];
const TILE = 256;
/** GTADB's tile grid spans 32768 m centred on the game's origin; level 5 is exactly 1 px per metre. */
const WORLD = 32768;

const revision = execFileSync('git', ['-C', checkout, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const committed = execFileSync('git', ['-C', checkout, 'log', '-1', '--format=%cs'], { encoding: 'utf8' }).trim();

// ---- tiles ----
const tilesOut = path.join(root, 'public/assets/gtadb-map/day');
if (!landmarksOnly) await rm(tilesOut, { recursive: true, force: true });
const levels = [];
let bytes = 0;
for (const level of landmarksOnly ? [] : LEVELS) {
  const from = path.join(checkout, 'maps/tiles/6/day', String(level));
  const names = (await readdir(from)).filter((name) => /^\d+,\d+,\d+\.jpg$/.test(name));
  await mkdir(path.join(tilesOut, String(level)), { recursive: true });
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const name of names) {
    const [, y, x] = name.slice(0, -4).split(',').map(Number);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    await cp(path.join(from, name), path.join(tilesOut, String(level), name));
    bytes += (await readFile(path.join(from, name))).length;
  }
  const expected = (maxX - minX + 1) * (maxY - minY + 1);
  if (expected !== names.length) throw new Error(`Level ${level}: ${names.length} tiles do not fill ${expected} cells`);
  const metresPerTile = WORLD / (4 * 2 ** level);
  levels.push({
    level,
    tiles: names.length,
    x: [minX, maxX],
    y: [minY, maxY],
    metresPerPixel: metresPerTile / TILE,
    bounds: {
      west: -WORLD / 2 + minX * metresPerTile,
      east: -WORLD / 2 + (maxX + 1) * metresPerTile,
      north: WORLD / 2 - minY * metresPerTile,
      south: WORLD / 2 - (maxY + 1) * metresPerTile,
    },
  });
}

// ---- landmarks ----
const raw = await readFile(path.join(checkout, 'map/data/6/landmarks.json'), 'utf8');
const source = JSON.parse(raw);
const pair = (value) => (Array.isArray(value) && value.length === 2 ? value : null);
const landmarks = Object.entries(source).map(([id, value]) => {
  if (!/^L\d+$/.test(id) || !Array.isArray(value) || value.length !== 9) throw new Error(`Unexpected landmark record ${id}`);
  const [inGameAddress, inGameCoordinates, inGamePhotoSize, realWorldAddress, realWorldCoordinates, realWorldPhotoSize, tags, color, editedAt] = value;
  return {
    id,
    inGameAddress,
    inGameCoordinates: pair(inGameCoordinates),
    inGamePhotoSize: pair(inGamePhotoSize),
    realWorldAddress,
    realWorldCoordinates: pair(realWorldCoordinates),
    realWorldPhotoSize: pair(realWorldPhotoSize),
    tags,
    color,
    editedAt,
  };
});
const info = {
  repository: 'https://github.com/rolux/gtadb.org',
  preferredSource: 'https://map.gtadb.org',
  revision,
  committed,
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
};
await mkdir(path.join(root, 'public/data/leonida'), { recursive: true });
await writeFile(
  path.join(root, 'public/data/leonida/gtadb-landmarks.v1.json'),
  `${JSON.stringify({
    source: { ...info, path: 'map/data/6/landmarks.json', sha256: createHash('sha256').update(raw).digest('hex'), attribution: 'GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org' },
    counts: {
      total: landmarks.length,
      positioned: landmarks.filter((item) => item.inGameCoordinates).length,
      named: landmarks.filter((item) => item.inGameAddress.trim() && !item.inGameAddress.includes('?')).length,
    },
    landmarks,
  })}\n`,
);
if (landmarksOnly) {
  console.log(`GTADB ${revision.slice(0, 7)} (${committed}): ${landmarks.length} landmarks; tiles left as they are`);
  process.exit(0);
}
await writeFile(
  path.join(root, 'public/assets/gtadb-map/metadata.json'),
  `${JSON.stringify(
    {
      source: { ...info, path: 'maps/tiles/6/day', attribution: 'GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org', artwork: 'Map artwork © Rockstar Games', changes: 'None: tiles are copied unchanged; level 6 is left out to keep the app small.' },
      tileSize: TILE,
      naming: '{level}/{level},{y},{x}.jpg; x counts from the west edge, y from the north edge',
      registration: 'pixel x = (X + 16384) / metresPerPixel; pixel y = (16384 - Y) / metresPerPixel; X, Y in game units (metres)',
      bytes,
      levels,
    },
    null,
    2,
  )}\n`,
);
console.log(`GTADB ${revision.slice(0, 7)} (${committed}): ${levels.reduce((sum, item) => sum + item.tiles, 0)} tiles, ${(bytes / 1e6).toFixed(1)} MB; ${landmarks.length} landmarks`);
