import type { Choice, Confidence, EventGuide, SourceId } from './types';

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
