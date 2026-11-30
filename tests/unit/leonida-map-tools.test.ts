import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { communityFromSnapshot } from '../../src/companion/data/community';
import { pointsToPlaces } from '../../src/companion/data/points';
import { NAMES_RU, STATE, buildMapNames, mapLabels } from '../../src/companion/geo/map-names';
import { HELP } from '../../src/companion/ui/Help';
import { padTokens } from '../../src/companion/ui/Pad';
import { ICONS } from '../../src/companion/icons/icons.generated';
import { MAX_ZOOM, MIN_ZOOM } from '../../src/features/map/coordinates';
import { LABEL_ZOOM, allMarkerSize } from '../../src/features/map/map-labels';

const places = [
  ...pointsToPlaces(JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8'))),
  ...communityFromSnapshot(JSON.parse(readFileSync('public/data/leonida/gtadb-landmarks.v1.json', 'utf8'))),
];

describe('names on the map', () => {
  const names = buildMapNames(places);
  const byName = new Map(names.map((item) => [item.name, item]));

  it('writes the state, the six announced regions, counties, towns and districts', () => {
    expect(byName.get(STATE)?.tier).toBe(0);
    for (const region of ['Vice City', 'Leonida Keys', 'Grassrivers', 'Port Gellhorn', 'Ambrosia', 'Mount Kalaga']) expect(byName.get(region)?.tier, region).toBe(1);
    for (const county of ['Mariana County', 'Kelly County', 'Lummox County', 'Vice-Dale County', 'Leonard County']) expect(byName.get(county)?.tier, county).toBe(2);
    for (const town of ['Hamlet', 'Watson Bay', 'Vice Beach', 'Key Lento']) expect(byName.get(town)?.tier, town).toBe(2);
    expect(names.filter((item) => item.tier === 3).length).toBeGreaterThanOrEqual(10);
    expect(new Set(names.map((item) => item.id)).size).toBe(names.length);
  });

  it('places a derived name only where enough community places name it, and never an unknown address', () => {
    for (const item of names) {
      expect(item.name.startsWith('?'), item.name).toBe(false);
      expect(Number.isFinite(item.position.x) && Number.isFinite(item.position.y), item.name).toBe(true);
      if (item.tier === 3) expect(item.basis, item.name).toBeGreaterThanOrEqual(15);
    }
    // The state line sits south of every place, in open water.
    const south = Math.min(...places.filter((place) => place.position).map((place) => place.position!.y));
    expect(byName.get(STATE)!.position.y).toBeLessThan(south);
  });

  it('shows Russian on top with the original under it, and the original alone in English', () => {
    const ru = mapLabels(names, 'ru');
    const vice = ru.find((label) => label.sub === 'Vice City')!;
    expect(vice.text).toBe('Вайс-Сити');
    // Every name on the map has a Russian spelling, and it differs from the original.
    for (const label of ru) {
      expect(label.sub, label.text).toBeTruthy();
      expect(label.text).not.toBe(label.sub);
      expect(/[А-Яа-яЁё]/.test(label.text), label.text).toBe(true);
    }
    for (const label of mapLabels(names, 'en')) expect(label.sub).toBeUndefined();
    expect(Object.keys(NAMES_RU).length).toBeGreaterThanOrEqual(names.length);
  });

  it('gives every tier a zoom range inside the limits of the map', () => {
    for (const tier of [0, 1, 2, 3] as const) {
      expect(LABEL_ZOOM[tier].from).toBeGreaterThanOrEqual(MIN_ZOOM);
      expect(LABEL_ZOOM[tier].to).toBeLessThanOrEqual(MAX_ZOOM);
      expect(LABEL_ZOOM[tier].from).toBeLessThan(LABEL_ZOOM[tier].to);
    }
    // The state line leaves before towns arrive, so the wide view is not crowded.
    expect(LABEL_ZOOM[0].to).toBeLessThan(LABEL_ZOOM[2].from);
  });
});

describe('every marker at once', () => {
  it('draws small icons far out and full-size ones close up', () => {
    expect(allMarkerSize(MIN_ZOOM, MIN_ZOOM)).toBe(13);
    expect(allMarkerSize(MAX_ZOOM, MIN_ZOOM)).toBe(28);
    let previous = 0;
    for (let zoom = MIN_ZOOM; zoom <= MAX_ZOOM; zoom += 0.5) {
      const size = allMarkerSize(zoom, MIN_ZOOM);
      expect(size).toBeGreaterThanOrEqual(previous);
      previous = size;
    }
  });
});

describe('controller glyphs in text', () => {
  const keys = (text: string) => padTokens(text).flatMap((part) => (typeof part === 'string' ? [] : [part.key]));

  it('finds shoulder buttons, triggers and sticks', () => {
    expect(keys('Зажмите L1 и R1 (LB и RB на Xbox)')).toEqual(['l1', 'r1', 'lb', 'rb']);
    expect(keys('Нажмите L3, затем R2')).toEqual(['l3', 'r2']);
  });

  it('finds D-pad directions in Russian and English', () => {
    expect(keys('нажмите «вверх» на крестовине')).toEqual(['up']);
    expect(keys('D-pad down opens the list')).toEqual(['down']);
  });

  it('leaves ordinary words alone and keeps the whole sentence', () => {
    const text = 'Идите вверх по лестнице и поверните влево.';
    expect(keys(text)).toEqual([]);
    const mixed = 'Достаньте телефон: «вверх» на крестовине, затем L1.';
    expect(padTokens(mixed).map((part) => (typeof part === 'string' ? part : part.text)).join('')).toBe(mixed);
  });
});

describe('how-to-use sheets', () => {
  it('have both languages, an existing icon and a real explanation for every line', () => {
    for (const [topic, page] of Object.entries(HELP)) {
      expect(page.ru.length, topic).toBeGreaterThan(5);
      expect(page.en.length, topic).toBeGreaterThan(5);
      expect(page.items.length, topic).toBeGreaterThanOrEqual(2);
      for (const item of page.items) {
        expect(ICONS[item.icon], `${topic}: ${item.icon}`).toBeTruthy();
        for (const [title, text] of [item.ru, item.en]) {
          expect(title.length).toBeGreaterThan(2);
          expect(text.length).toBeGreaterThan(20);
        }
      }
    }
  });

  it('explains the map buttons the screen really has', () => {
    const text = HELP.map.items.map((item) => item.ru.join(' ')).join(' ');
    for (const word of ['плюс', 'Все значки сразу', 'Своя метка', 'Слои', 'Что рядом']) expect(text).toContain(word);
  });
});
