import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import meta from '../../public/assets/gtadb-map/metadata.json';
import { communityFromSnapshot } from '../../src/companion/data/community';
import { SOURCES } from '../../src/companion/data/sources';
import { GAME_MAP, gameTileAt } from '../../src/companion/gamemap';
import { catalogueFromSnapshot } from '../../src/data/catalogue';

const file = (level: number, x: number, y: number) => `public/assets/gtadb-map/day/${level}/${level},${y},${x}.jpg`;

describe('game map tiles', () => {
  it('ships every tile the metadata promises, credited and unchanged', () => {
    expect(meta.levels.map((item) => item.level)).toEqual([0, 1, 2, 3, 4, 5]);
    for (const level of meta.levels) {
      expect(readdirSync(`public/assets/gtadb-map/day/${level.level}`)).toHaveLength(level.tiles);
      expect((level.x[1]! - level.x[0]! + 1) * (level.y[1]! - level.y[0]! + 1)).toBe(level.tiles);
      for (const x of level.x) for (const y of level.y) expect(existsSync(file(level.level, x, y)), `${level.level},${y},${x}`).toBe(true);
    }
    expect(meta.source.license).toBe('CC BY 4.0');
    expect(meta.source.attribution).toContain('https://map.gtadb.org');
    expect(meta.source.artwork).toContain('Rockstar Games');
    expect(readFileSync('public/assets/gtadb-map/ATTRIBUTION.md', 'utf8')).toContain('Map artwork © Rockstar Games');
    const listed = SOURCES.find((item) => item.id === 'gtadb-tiles')!;
    expect(listed.license).toContain('CC BY 4.0');
    expect(listed.termsRu).toContain('Rockstar Games');
  });

  it('names tiles the way the pyramid does', () => {
    const map = GAME_MAP!;
    expect(map.url(4, 30, 28)).toMatch(/assets\/gtadb-map\/day\/4\/4,28,30\.jpg$/);
    expect(map.minLevel).toBe(0);
    expect(map.maxLevel).toBe(5);
    // The origin of the game's coordinates is the centre of the grid.
    expect(gameTileAt(0, 1, -1)).toEqual({ x: 2, y: 2 });
    expect(gameTileAt(9, 0, 0)).toBeNull();
  });
});

describe('community layer', () => {
  const fresh = communityFromSnapshot(JSON.parse(readFileSync('public/data/leonida/gtadb-landmarks.v1.json', 'utf8')));
  const pinned = catalogueFromSnapshot(JSON.parse(readFileSync('public/assets/street-leonida/maps/gtadb-landmarks-5c1d69f.json', 'utf8')));

  it('reads the newer snapshot through the same strict checks and keeps every older record', () => {
    expect(fresh.length).toBeGreaterThan(pinned.length + 1500);
    const ids = new Set(fresh.map((place) => place.id));
    expect(ids.size).toBe(fresh.length);
    for (const place of pinned) expect(ids.has(place.id), place.id).toBe(true);
    // More places have a real name now.
    const named = (list: typeof fresh) => list.filter((place) => place.layerId === 'community').length;
    expect(named(fresh)).toBeGreaterThan(named(pinned) + 500);
  });

  it('labels records with the revision they come from and keeps them inside the map', () => {
    const snapshot = JSON.parse(readFileSync('public/data/leonida/gtadb-landmarks.v1.json', 'utf8')) as { source: { revision: string; license: string; attribution: string } };
    expect(snapshot.source.license).toBe('CC BY 4.0');
    expect(snapshot.source.attribution).toContain('https://map.gtadb.org');
    const landmark = fresh.find((place) => place.layerId !== 'regions')!;
    expect(landmark.source.title).toContain(snapshot.source.revision.slice(0, 7));
    expect(landmark.source.license).toBe('CC BY 4.0');
    for (const place of fresh) if (place.position) expect(gameTileAt(4, place.position.x, place.position.y), place.id).not.toBeNull();
  });
});
