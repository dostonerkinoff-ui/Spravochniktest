import type { Choice, Confidence, EventGuide, SourceId } from './types';

const pad = (n: number) => String(n).padStart(3, '0');

/** Point ids of the base, written by their numbers. */
export const re = (...n: number[]) => n.map((x) => `random-event-${pad(x)}`);
export const ee = (...n: number[]) => n.map((x) => `easter-egg-${pad(x)}`);
export const wc = (...n: number[]) => n.map((x) => `waink-curiosity-${pad(x)}`);
export const hp = (...n: number[]) => n.map((x) => `hidden-package-${pad(x)}`);

/** Shown as an outcome when a choice exists but nobody has described where it leads. */
export const UNKNOWN_OUTCOME = 'В источниках исход не описан.';

export const fork = (q: string, opts: [string, string][], conf: Confidence, src: SourceId[], best?: string, note?: string): Choice => ({
  q,
  opts: opts.map(([a, r]) => ({ a, r })),
  conf,
  src,
  best,
  note,
});

type Extra = Partial<Pick<EventGuide, 'choices' | 'reward' | 'tips' | 'src' | 'base'>> & { conf: Confidence; points: string[] };

export function guide(id: string, name: string, kind: EventGuide['kind'], intro: string, when: string, how: string[], extra: Extra): EventGuide {
  return { id, name, kind, intro, when, how, src: [], ...extra };
}
