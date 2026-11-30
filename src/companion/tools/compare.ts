import { CAR_BY_ID, type CarStat } from '../guide/vehicle-stats';
import type { Weapon } from '../guide/types';
import { WEAPONS } from '../guide/weapons';

/**
 * Side-by-side comparison of two or three cars, or two or three guns.
 *
 * It only arranges numbers the reference already shows: nothing is weighted or scored. A
 * value is "best" when it beats every other compared value; equal values are a tie and are
 * named as one. A missing value takes no part and is shown as a dash.
 */
export interface CompareStat<T> {
  id: string;
  ru: string;
  en: string;
  /** False for a price: the lower one wins. */
  higherIsBetter: boolean;
  /** "ten" is an in-game bar from 0 to 10; "relative" is drawn against the largest compared value. */
  scale: 'ten' | 'relative';
  /** Money is printed with a dollar sign. */
  money?: boolean;
  value: (item: T) => number | null;
}

export const CAR_COMPARE: CompareStat<CarStat>[] = [
  { id: 'speed', ru: 'Скорость', en: 'Speed', higherIsBetter: true, scale: 'ten', value: (car) => car.speed },
  { id: 'accel', ru: 'Разгон', en: 'Acceleration', higherIsBetter: true, scale: 'ten', value: (car) => car.accel },
  { id: 'road', ru: 'Управляемость на асфальте', en: 'Asphalt handling', higherIsBetter: true, scale: 'ten', value: (car) => car.road },
  { id: 'offroad', ru: 'Управляемость на бездорожье', en: 'Off-road handling', higherIsBetter: true, scale: 'ten', value: (car) => car.offroad },
  { id: 'strength', ru: 'Прочность', en: 'Strength', higherIsBetter: true, scale: 'ten', value: (car) => car.strength },
  { id: 'roadScore', ru: 'Сводный балл: асфальт', en: 'Summary score: asphalt', higherIsBetter: true, scale: 'relative', value: (car) => car.roadScore },
  { id: 'offScore', ru: 'Сводный балл: бездорожье', en: 'Summary score: off-road', higherIsBetter: true, scale: 'relative', value: (car) => car.offScore },
];

export const WEAPON_COMPARE: CompareStat<Weapon>[] = [
  { id: 'dmg', ru: 'Урон', en: 'Damage', higherIsBetter: true, scale: 'ten', value: (weapon) => weapon.dmg },
  { id: 'acc', ru: 'Точность', en: 'Accuracy', higherIsBetter: true, scale: 'ten', value: (weapon) => weapon.acc },
  { id: 'hnd', ru: 'Управляемость', en: 'Handling', higherIsBetter: true, scale: 'ten', value: (weapon) => weapon.hnd },
  { id: 'rng', ru: 'Дальность', en: 'Range', higherIsBetter: true, scale: 'ten', value: (weapon) => weapon.rng },
  { id: 'mag', ru: 'Магазин, патронов', en: 'Magazine, rounds', higherIsBetter: true, scale: 'relative', value: (weapon) => weapon.mag },
  { id: 'price', ru: 'Цена', en: 'Price', higherIsBetter: false, scale: 'relative', money: true, value: (weapon) => weapon.price },
];

export interface CompareRow<T> {
  stat: CompareStat<T>;
  values: (number | null)[];
  /** Bar length of each value, from 0 to 1. */
  share: number[];
  /** Index of the single best value, or null when values tie or fewer than two are known. */
  best: number | null;
  /** True when every known value is the same. */
  tie: boolean;
}

export function compareRows<T>(items: readonly T[], stats: readonly CompareStat<T>[]): CompareRow<T>[] {
  return stats.map((stat) => {
    const values = items.map((item) => stat.value(item));
    const known = values.filter((value): value is number => value !== null);
    const top = stat.scale === 'ten' ? 10 : Math.max(1, ...known);
    const share = values.map((value) => (value === null ? 0 : Math.max(0, Math.min(1, value / top))));
    if (known.length < 2) return { stat, values, share, best: null, tie: false };
    const target = stat.higherIsBetter ? Math.max(...known) : Math.min(...known);
    const winners = values.flatMap((value, index) => (value === target ? [index] : []));
    return { stat, values, share, best: winners.length === 1 ? winners[0]! : null, tie: new Set(known).size === 1 };
  });
}

/** For each compared item, the stats where it alone is best; plus the stats where all are equal. */
export function verdict<T>(rows: readonly CompareRow<T>[], count: number): { wins: CompareStat<T>[][]; ties: CompareStat<T>[] } {
  const wins: CompareStat<T>[][] = Array.from({ length: count }, () => []);
  const ties: CompareStat<T>[] = [];
  for (const row of rows) {
    if (row.best !== null) wins[row.best]!.push(row.stat);
    else if (row.tie) ties.push(row.stat);
  }
  return { wins, ties };
}

const WEAPON_BY_ID = new Map(WEAPONS.map((weapon) => [weapon.id, weapon]));

/** Known ids only, without repeats, at most three: what the tool can actually show. */
export function cleanPicks(kind: 'car' | 'weapon', ids: readonly string[]): string[] {
  const known = kind === 'car' ? CAR_BY_ID : WEAPON_BY_ID;
  return [...new Set(ids)].filter((id) => known.has(id)).slice(0, 3);
}

export const carById = (id: string) => CAR_BY_ID.get(id);
export const weaponById = (id: string) => WEAPON_BY_ID.get(id);
