import { RANDOM_GUIDES } from './events-random';
import { SECRET_GUIDES } from './events-secret';
import type { EventGuide } from './types';

/**
 * "What to do" guides for random events, easter eggs and secret missions on the map.
 * A guide is attached to points of the app's own base by id; a point without a guide shows
 * the description only, and the app says so instead of inventing steps. No guide is attached
 * to a point at the moment: the app has no base of its own yet.
 */
export const EVENT_GUIDES: EventGuide[] = [...SECRET_GUIDES, ...RANDOM_GUIDES];

/** Categories of the base whose cards get a "what to do" block. */
export const EVENT_CATEGORIES: readonly string[] = ['random-event', 'easter-egg'];

const BY_POINT = new Map<string, EventGuide>();
for (const item of EVENT_GUIDES) for (const id of item.points) BY_POINT.set(id, item);

export function eventGuideFor(pointId: string): EventGuide | undefined {
  return BY_POINT.get(pointId);
}

export const EVENT_GUIDE_COUNTS = {
  guides: EVENT_GUIDES.length,
  points: BY_POINT.size,
  forks: EVENT_GUIDES.reduce((sum, item) => sum + (item.choices?.length ?? 0), 0),
};
