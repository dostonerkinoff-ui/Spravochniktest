import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { kindOf, pointsToPlaces } from '../../src/companion/data/points';
import { buildUniquePlaces, buildWeaponPlaces, gunWords, stockOfStore, stocksOf } from '../../src/companion/guide/weapon-places';
import { UNIQUE_WEAPONS, WEAPONS } from '../../src/companion/guide/weapons';

const base = pointsToPlaces(JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')));
const guns = buildWeaponPlaces(base);
const unique = buildUniquePlaces(base);
const gun = (id: string) => guns.get(id)!;
const titles = (id: string) => gun(id).spawns.map((place) => place.title);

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

describe('guns on sale, matched to the point base', () => {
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
  });

  it('gives no shop to a gun that is not sold, and never the shop with a limited stock', () => {
    for (const weapon of WEAPONS.filter((item) => item.price === null)) expect(gun(weapon.id).stores, weapon.name).toHaveLength(0);
    const limited = base.filter((place) => kindOf(place) === 'ammu-nation' && stockOfStore(place) === 'Limited');
    expect(limited.length).toBeGreaterThan(0);
    for (const weapon of WEAPONS) for (const store of gun(weapon.id).stores) expect(limited).not.toContain(store);
  });

  it('counts the shops the base records for each stock', () => {
    expect(gun('scorpio-nipper-38').stores).toHaveLength(15);
    expect(gun('girardi-es18').stores).toHaveLength(5);
    expect(gun('fortune-son-laird-350').stores).toHaveLength(17);
  });

  it('finds a model lying in the world, also in a point that holds several guns', () => {
    expect(titles('hawk-little-38')).toEqual(['H&L .38 Revolver']);
    expect(titles('fortune-son-gorse-425')).toEqual(['Gorse Shotgun (June Warehouse)']);
    const shared = 'Deever Tech DSG, Girardi Super400, Fortune & Son Laird 350';
    for (const id of ['deever-tech-dsg', 'girardi-super400', 'fortune-son-laird-350']) expect(titles(id), id).toContain(shared);
    expect(WEAPONS.filter((weapon) => gun(weapon.id).spawns.length).length).toBeGreaterThanOrEqual(20);
  });

  it('keeps variants and unique guns out of the stock gun', () => {
    // "San4San KZ-59" has a word of its own; "ES9 (Quarter Mile)" spells a unique gun; the
    // Hobo "for sale" is described by the base as a unique weapon.
    expect(titles('kozlov-kz-59')).toEqual(['Kozlov KZ-59 Assault Rifle']);
    expect(titles('girardi-es9')).toEqual(["Girardi ES9 Pistol (Pay 'n' Spray office)"]);
    expect(titles('shrewsbury-hobo')).toEqual(['Hobo Shotgun']);
    // "Twin Laird 350 Sniper Rifle" is the unique Twin’s Laird 350 filed among ordinary guns.
    expect(titles('fortune-son-laird-350')).toHaveLength(6);
    expect(titles('fortune-son-laird-350')).not.toContain('Twin Laird 350 Sniper Rifle');
    const uniqueNames = new Set(UNIQUE_WEAPONS.map((weapon) => weapon.name));
    for (const weapon of WEAPONS) for (const title of titles(weapon.id)) expect(uniqueNames.has(title), title).toBe(false);
  });
});

describe('unique guns, matched to the point base', () => {
  it('links a gun only to points of the unique-weapon category that carry its name', () => {
    for (const [name, places] of unique) {
      const words = gunWords(name).filter((word) => !/^\d+$/.test(word));
      for (const place of places) {
        expect(kindOf(place), name).toBe('unique-weapon');
        expect(gunWords(place.title).some((word) => words.includes(word)), `${name} → ${place.title}`).toBe(true);
      }
    }
  });

  it('matches most of the list and leaves the rest without a link rather than guessing', () => {
    expect(UNIQUE_WEAPONS).toHaveLength(119);
    expect(unique.size).toBe(109);
    expect(unique.get('Quarter Mile ES9')!.map((place) => place.title)).toEqual(['Quarter Mile ES9']);
    expect(unique.get('Hunter’s Laird 350')).toHaveLength(2);
    // An edition bonus has no place in the world; a line naming two guns at once has no single point.
    for (const name of ['Duval Signature ES9', 'Roxy’s W-10 и Bae-Luxe’s W-10']) expect(unique.has(name), name).toBe(false);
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
