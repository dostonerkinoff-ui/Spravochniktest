import type { Place } from '../../domain/types';
import { kindOf } from '../data/points';

export interface MoneyTarget {
  place: Place;
  kind: string;
  min: number;
  max: number;
  /** As written in the base: Low / Medium / High, when stated. */
  security: 'low' | 'medium' | 'high' | null;
  robbery: string | null;
  gang: string | null;
  basis: 'take-value' | 'about';
}

function amount(text: string): number {
  return Number(text.replace(/[,\s]/g, ''));
}

/**
 * Reads payouts that the point base itself states in its descriptions ("Take value: $4,000 -
 * $16,000", "about $1,000"). Nothing is estimated: records without a stated sum are left out.
 */
export function parseMoneyTarget(place: Place): MoneyTarget | null {
  const kind = kindOf(place);
  if (!kind || !place.description) return null;
  const text = place.description;
  const security = /Security:\s*(Low|Medium|High)/i.exec(text)?.[1]?.toLowerCase() as MoneyTarget['security'] | undefined;
  const robbery = /Robbery:\s*([A-Za-z ]+?)(?:;|$)/.exec(text)?.[1]?.trim() ?? (/Teller robbery/i.test(text) ? 'Teller' : null);
  const gang = /Gang:\s*([^;]+?)(?:;|$)/.exec(text)?.[1]?.trim() ?? null;
  const range = /Take value:\s*\$([\d,]+)\s*(?:-|–|to)\s*\$([\d,]+)/i.exec(text);
  if (range)
    return {
      place,
      kind,
      min: amount(range[1]!),
      max: amount(range[2]!),
      security: security ?? null,
      robbery,
      gang,
      basis: 'take-value',
    };
  const single = /Take value:\s*\$([\d,]+)/i.exec(text);
  if (single) {
    const value = amount(single[1]!);
    return { place, kind, min: value, max: value, security: security ?? null, robbery, gang, basis: 'take-value' };
  }
  if (kind === 'safe') {
    const about = /(?:about|around|roughly)\s*\$([\d,]+)/i.exec(text);
    if (about) {
      const value = amount(about[1]!);
      return { place, kind, min: value, max: value, security: null, robbery: null, gang: null, basis: 'about' };
    }
  }
  return null;
}

export function moneyTargets(places: readonly Place[]): MoneyTarget[] {
  const targets: MoneyTarget[] = [];
  for (const place of places) {
    const target = parseMoneyTarget(place);
    if (target && Number.isFinite(target.min) && Number.isFinite(target.max)) targets.push(target);
  }
  return targets;
}

export type MoneySort = 'max' | 'average' | 'safest';

const SECURITY_RANK = { low: 0, medium: 1, high: 2 } as const;

export function rankMoneyTargets(targets: readonly MoneyTarget[], sort: MoneySort): MoneyTarget[] {
  const average = (target: MoneyTarget) => (target.min + target.max) / 2;
  return [...targets].sort((a, b) => {
    if (sort === 'safest') {
      const rank = (target: MoneyTarget) => (target.security ? SECURITY_RANK[target.security] : 3);
      return rank(a) - rank(b) || average(b) - average(a);
    }
    if (sort === 'average') return average(b) - average(a) || b.max - a.max;
    return b.max - a.max || average(b) - average(a);
  });
}
