import { mentions, missionNameKey, type Character } from './characters';
import { EVENT_GUIDES } from './events';
import { MISSIONS } from './missions';
import { SIDE_LINES, type SideLine } from './side';
import type { EventGuide, Mission } from './types';

/** The part of a map point the lookup reads. */
export interface NamedPoint {
  id: string;
  title: string;
  description?: string | null;
}

/** Where a character turns up: story missions, side missions, encounters and map points. */
export interface Whereabouts<P extends NamedPoint> {
  /** For the two leads: in how many story missions you play as them. */
  played: number;
  missions: Mission[];
  sides: SideLine[];
  events: { guide: EventGuide; place: P }[];
  places: P[];
}

/** Guide texts, serialised once, to find where a character is named. */
let missionTexts: string[] | null = null;
let eventTexts: string[] | null = null;

/**
 * Collects everything in the app that involves the character. A link is either stated in the
 * record (`in`, `side`, `event`) or found by the character's `find` words, whole words only.
 */
export function whereabouts<P extends NamedPoint>(item: Character, places: readonly P[], byId: ReadonlyMap<string, P>): Whereabouts<P> {
  missionTexts ??= MISSIONS.map((mission) => JSON.stringify(mission));
  eventTexts ??= EVENT_GUIDES.map((guide) => JSON.stringify([guide.name, guide.intro, guide.when, guide.how, guide.choices, guide.reward, guide.tips]));
  const named = new Set((item.in ?? []).map(missionNameKey));
  const missions = MISSIONS.filter((mission, index) => named.has(missionNameKey(mission.name)) || mentions(item, missionTexts![index]!));
  const sides = SIDE_LINES.filter((line) => line.id === item.side || mentions(item, `${line.who} ${line.missions.join(' ')} ${line.note ?? ''}`));
  const events = EVENT_GUIDES.filter((guide, index) => guide.id === item.event || mentions(item, eventTexts![index]!))
    .map((guide) => ({ guide, place: byId.get(guide.points[0]!) }))
    .filter((entry): entry is { guide: EventGuide; place: P } => entry.place !== undefined);
  const covered = new Set(events.flatMap((entry) => entry.guide.points));
  const found = places.filter((place) => !covered.has(place.id) && mentions(item, `${place.title} ${place.description ?? ''}`));
  const played = item.plays ? MISSIONS.filter((mission) => mission.who.includes(item.plays!)).length : 0;
  return { played, missions, sides, events, places: found };
}
