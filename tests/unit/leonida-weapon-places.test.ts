import { describe, expect, it } from 'vitest';
import { kindOf } from '../../src/companion/data/points';
import { buildUniquePlaces, buildWeaponPlaces, gunWords, stockOfStore, stocksOf } from '../../src/companion/guide/weapon-places';
import { UNIQUE_WEAPONS, WEAPONS } from '../../src/companion/guide/weapons';
import { samplePlaces } from '../fixtures/sample-base';

// Invented points: one shop per stock, a stock gun lying in the world, a variant of it and a unique gun.
const sold = WEAPONS.find((weapon) => weapon.price !== null && stocksOf(weapon.where).includes('Standard'))!;
const legend = UNIQUE_WEAPONS[0]!;
const base = samplePlaces([
  { id: 'ammu-nation-001', name: 'Ammu-Nation Sampleton', category: 'ammu-nation', x: 10, y: 10, description: 'Gun store.\nInventory: Standard' },
  { id: 'ammu-nation-002', name: 'Ammu-Nation Testville', category: 'ammu-nation', x: 2020, y: 1510, description: 'Gun store.\nInventory: Limited' },
  { id: 'weapon-spawn-001', name: `${sold.name} (sample shed)`, category: 'weapon-spawn', x: 30, y: 40, description: '' },
  { id: 'weapon-spawn-002', name: `Samplecrew ${sold.name}`, category: 'weapon-spawn', x: 35, y: 45, description: '' },
  { id: 'unique-weapon-001', name: legend.name, category: 'unique-weapon', x: 60, y: 70, description: '' },
]);
const guns = buildWeaponPlaces(base);
const unique = buildUniquePlaces(base);
const gun = (id: string) => guns.get(id)!;

describe('reading a gun name', () => {
  it('drops brackets, joins hyphens and spells out the short maker', () => {
    expect(gunWords('H&L .38 Revolver')).toEqual(['hawk', 'little', '38', 'revolver']);
    expect(gunWords('Kozlov KZ-59 (warehouse)')).toEqual(['kozlov', 'kz59']);
    expect(gunWords('Hunter’s Laird 350')).toEqual(['hunters', 'laird', '350']);
  });

  it('reads the stock of a shop from its description and of a gun from its "where" line', () => {
    expect(stockOfStore({ description: 'Gun store.\nInventory: Expanded' })).toBe('Expanded');
    expect(stockOfStore({ description: 'A gun store' })).toBeNull();
    expect(stocksOf('Обычные и охотничьи оружейные')).toEqual(['Standard', 'Hunting']);
    expect(stocksOf('Только магазины с расширенным ассортиментом')).toEqual(['Expanded']);
  });
});

describe('guns on sale, matched to a point base', () => {
  it('has an entry for every gun and lists only shops whose stock the gun belongs to', () => {
    expect(guns.size).toBe(WEAPONS.length);
    for (const weapon of WEAPONS) {
      const stocks = stocksOf(weapon.where);
      for (const store of gun(weapon.id).stores) {
        expect(kindOf(store), weapon.name).toBe('ammu-nation');
        expect(stocks, weapon.name).toContain(stockOfStore(store));
      }
      for (const place of gun(weapon.id).spawns) expect(kindOf(place), weapon.name).toBe('weapon-spawn');
    }
    expect(gun(sold.id).stores.map((place) => place.id)).toEqual(['ammu-nation-001']);
  });

  it('gives no shop to a gun that is not sold, and never the shop with a limited stock', () => {
    for (const weapon of WEAPONS.filter((item) => item.price === null)) expect(gun(weapon.id).stores, weapon.name).toHaveLength(0);
    for (const weapon of WEAPONS) expect(gun(weapon.id).stores.map((place) => place.id), weapon.name).not.toContain('ammu-nation-002');
  });

  it('finds a model lying in the world and keeps a variant with a word of its own out', () => {
    expect(gun(sold.id).spawns.map((place) => place.id)).toEqual(['weapon-spawn-001']);
  });

  it('gives no gun a map link when the app has no base', () => {
    const empty = buildWeaponPlaces([]);
    expect(empty.size).toBe(WEAPONS.length);
    for (const weapon of WEAPONS) expect(empty.get(weapon.id)).toEqual({ stores: [], spawns: [] });
    expect(buildUniquePlaces([]).size).toBe(0);
  });
});

describe('unique guns, matched to a point base', () => {
  it('links a gun only to points of the unique-weapon category that carry its name', () => {
    expect(unique.get(legend.name)!.map((place) => place.id)).toEqual(['unique-weapon-001']);
    for (const [name, places] of unique) {
      const words = gunWords(name).filter((word) => !/^\d+$/.test(word));
      for (const place of places) {
        expect(kindOf(place), name).toBe('unique-weapon');
        expect(gunWords(place.title).some((word) => words.includes(word)), `${name} → ${place.title}`).toBe(true);
      }
    }
  });

  it('never gives the same point to two different guns', () => {
    const seen = new Map<string, string>();
    for (const [name, places] of unique) {
      for (const place of places) {
        expect(seen.get(place.id), `${place.title}: ${seen.get(place.id)} and ${name}`).toBeUndefined();
        seen.set(place.id, name);
      }
    }
  });
});
