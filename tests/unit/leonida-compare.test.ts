import { describe, expect, it } from 'vitest';
import { CAR_BY_ID } from '../../src/companion/guide/vehicle-stats';
import { WEAPONS } from '../../src/companion/guide/weapons';
import { CAR_COMPARE, WEAPON_COMPARE, carById, cleanPicks, compareRows, verdict, weaponById } from '../../src/companion/tools/compare';
import { TOOLS } from '../../src/companion/tools/registry';

const cars = (...ids: string[]) => ids.map((id) => CAR_BY_ID.get(id)!);
const row = <T,>(rows: ReturnType<typeof compareRows<T>>, id: string) => rows.find((item) => item.stat.id === id)!;

describe('comparison tool', () => {
  it('is listed among the tools', () => {
    expect(TOOLS.some((tool) => tool.id === 'compare')).toBe(true);
  });

  it('shows the same numbers the car card shows and marks the single best one', () => {
    const [emerus, contender, outlaw] = cars('progen-emerus', 'karin-contender', 'mer-can-outlaw');
    const rows = compareRows([emerus!, contender!, outlaw!], CAR_COMPARE);
    expect(row(rows, 'speed').values).toEqual([emerus!.speed, contender!.speed, outlaw!.speed]);
    expect(row(rows, 'speed').best).toBe(0);
    expect(row(rows, 'offroad').best).toBe(2);
    expect(row(rows, 'speed').share[0]).toBeCloseTo(emerus!.speed / 10);
    // A summary score has no fixed top: the largest compared value fills the bar.
    expect(Math.max(...row(rows, 'offScore').share)).toBe(1);
  });

  it('names nobody best when values are equal, and calls it a tie only when all are equal', () => {
    const stat = [{ id: 'x', ru: 'x', en: 'x', higherIsBetter: true, scale: 'ten' as const, value: (n: number | null) => n }];
    expect(compareRows([5, 5], stat)[0]).toMatchObject({ best: null, tie: true });
    expect(compareRows([7, 7, 3], stat)[0]).toMatchObject({ best: null, tie: false });
    expect(compareRows([7, 3, 3], stat)[0]).toMatchObject({ best: 0, tie: false });
  });

  it('leaves a missing value out instead of counting it as zero', () => {
    const stat = [{ id: 'x', ru: 'x', en: 'x', higherIsBetter: true, scale: 'ten' as const, value: (n: number | null) => n }];
    expect(compareRows([null, 4], stat)[0]).toMatchObject({ best: null, tie: false, share: [0, 0.4] });
    expect(compareRows([null, 4, 6], stat)[0]).toMatchObject({ best: 2 });
  });

  it('treats the lower price as the better one and skips guns that are not sold', () => {
    const priced = WEAPONS.filter((weapon) => weapon.price !== null).sort((a, b) => a.price! - b.price!);
    const cheap = priced[0]!;
    const dear = priced.at(-1)!;
    expect(cheap.price).toBeLessThan(dear.price!);
    expect(row(compareRows([dear, cheap], WEAPON_COMPARE), 'price').best).toBe(1);
    const unsold = WEAPONS.find((weapon) => weapon.price === null)!;
    expect(row(compareRows([unsold, cheap], WEAPON_COMPARE), 'price').best).toBeNull();
  });

  it('sums up who leads in what without naming an overall winner', () => {
    const picked = cars('progen-emerus', 'karin-contender', 'mer-can-outlaw');
    const result = verdict(compareRows(picked, CAR_COMPARE), picked.length);
    expect(result.wins).toHaveLength(3);
    expect(result.wins[0]!.map((stat) => stat.id)).toEqual(['speed', 'accel', 'road', 'roadScore']);
    expect(result.wins[1]).toEqual([]);
    expect(result.wins[2]!.map((stat) => stat.id)).toEqual(['offroad', 'strength', 'offScore']);
    expect(Object.keys(result).sort()).toEqual(['ties', 'wins']);
  });

  it('accepts at most three known, different ids', () => {
    expect(cleanPicks('car', ['progen-emerus', 'progen-emerus', 'nope', 'karin-contender', 'mer-can-outlaw', 'pegassi-vitello'])).toEqual(['progen-emerus', 'karin-contender', 'mer-can-outlaw']);
    expect(cleanPicks('weapon', ['progen-emerus'])).toEqual([]);
    expect(carById('progen-emerus')?.name).toBe('Progen Emerus');
    expect(weaponById(WEAPONS[0]!.id)).toBe(WEAPONS[0]);
  });
});
