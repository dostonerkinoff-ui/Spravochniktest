import type { IconName } from '../icons/icons.generated';

/**
 * The guide: missions, endings, trophies, cheats, weapons, vehicles, bugs and glitches.
 *
 * Every text here is written for this app from the publications listed in `sources.ts`;
 * nothing is copied verbatim. Each record says how well it is confirmed, so a claim from
 * a forum thread never looks like a fact published by Rockstar.
 */

/**
 * How well a record is confirmed.
 * - official: published by Rockstar Games itself (support site, Newswire).
 * - multi: the same thing is stated by two or more independent publications.
 * - single: one publication only, nobody else to compare with yet.
 * - community: player reports and discussions, not confirmed by anyone.
 * - disputed: publications contradict each other; both versions are kept.
 */
export type Confidence = 'official' | 'multi' | 'single' | 'community' | 'disputed';

export type SourceId = string;

export interface GuideSource {
  id: SourceId;
  name: string;
  url: string;
  /** What was taken from it, in Russian. */
  what: string;
  official?: boolean;
}

export type Playable = 'J' | 'L' | 'JL' | '';

export interface ChoiceOption {
  /** The option as the player sees it. */
  a: string;
  /** What it leads to. Hidden until the reader asks for outcomes. */
  r: string;
}

export interface Choice {
  q: string;
  opts: ChoiceOption[];
  /** Which option guides call the better one, if they do. */
  best?: string;
  conf: Confidence;
  src: SourceId[];
  note?: string;
}

/** A second walkthrough the steps of a mission were compared with. */
export interface MissionCheck {
  by: 'vgc' | 'click';
  name: string;
  url: string;
  /** False for a compilation that leans on the same guides: its agreement is not a check. */
  independent: boolean;
}

/**
 * Things worth doing before a mission is started: errands that go away, a save, money to move.
 * Shown ahead of the mission in the story order, behind a spoiler button, so it is not missed.
 */
export interface MissionPrep {
  items: string[];
  conf: Confidence;
  src: SourceId[];
  /** What is optional, where the guides disagree, what was not checked. */
  note?: string;
}

export interface Mission {
  /** Stable id, also used to store completion. */
  id: string;
  /** Position in the 91-mission story order. */
  n: number;
  ch: 1 | 2 | 3 | 4 | 5;
  name: string;
  /** Other names used by guides for the same mission. */
  aka?: string;
  who: Playable;
  /** One spoiler-free line: what the mission asks of the player. */
  goal: string;
  /** How to complete it, in order. */
  how: string[];
  /**
   * How well the steps are checked: 'full' when two independent step-by-step guides describe
   * them, 'compared' when one independent guide was compared with a compilation that leans
   * on the same sources, 'single' when they come from one guide and could not be compared,
   * 'brief' when only the objective is known.
   */
  detail: 'full' | 'compared' | 'single' | 'brief';
  /** Second guides the steps were compared with, and when a guide exists but could not be read. */
  checks?: MissionCheck[];
  /** Where the guides disagree: both versions, with their names. */
  differs?: string[];
  /** A second guide that exists but could not be opened on the day of the check. */
  unread?: string;
  /** The one guide page the steps were taken from, for 'single' missions. */
  link?: string;
  /** What happens in the story. Shown only on request. */
  spoiler: string;
  tips?: string[];
  /** What to do before starting it. */
  prep?: MissionPrep;
  reward?: string;
  choices?: Choice[];
  noReturn?: boolean;
  /** Trophy unlocked by finishing it. */
  trophy?: string;
  /** Ids of known bugs that affect the mission. */
  bugs?: string[];
  src: SourceId[];
}

export interface Chapter {
  n: 1 | 2 | 3 | 4 | 5;
  name: string;
  /** Spoiler-free: where it takes place. */
  place: string;
  count: number;
  /** Optional tasks and side missions of the chapter, names only. */
  optional: string[];
  /** Optional tasks guides mark as missable. */
  missable: string[];
  /** Advice before the chapter's point of no return. */
  before: string[];
  /**
   * Entries of the longer mission lists that sit between the missions of the short list:
   * small story rows, and calls or payments that only some guides count as missions.
   */
  between: ChapterExtra[];
  /** How many missions each guide counts in the chapter. */
  counts: string;
  /** Where guides put the missions in a different order. */
  order?: string;
  /** Notes on single optional tasks: a choice, a time limit. Keyed by the task name. */
  notes?: Record<string, string>;
}

export interface ChapterExtra {
  name: string;
  /** The mission or entry it follows in the longer lists. */
  after: string;
  /** Counted as a mission by some guides only. */
  disputed?: boolean;
  note?: string;
}

export interface Ending {
  id: string;
  name: string;
  route: 'tower' | 'bridge';
  tone: 'best' | 'good' | 'bad';
  need: string;
  result: string;
}

export interface Trophy {
  id: string;
  name: string;
  grade: 'platinum' | 'gold' | 'silver' | 'bronze';
  /** Xbox Gamerscore. */
  g: number;
  group: 'story' | 'world' | 'people' | 'crime' | 'misc';
  how: string;
  /** Hidden on the console until unlocked; the condition names a story moment. */
  hidden?: boolean;
  missable?: boolean;
  conf: Confidence;
  note?: string;
}

export interface Cheat {
  id: string;
  cat: 'player' | 'combat' | 'vehicle' | 'world' | 'filter';
  name: string;
  effect: string;
  unlock: string;
  /** D-pad presses: U, D, L, R. Empty when no input is published. */
  code: string;
  conf: Confidence;
  note?: string;
}

export interface Weapon {
  id: string;
  name: string;
  cls: WeaponClass;
  sub: string;
  dmg: number;
  acc: number;
  hnd: number;
  rng: number;
  mag: number;
  price: number | null;
  /** Where it is sold or found. */
  where: string;
  note?: string;
}

export type WeaponClass = 'pistol' | 'revolver' | 'smg' | 'shotgun' | 'assault' | 'tactical' | 'sniper' | 'mg' | 'launcher';

export interface UniqueWeapon {
  name: string;
  cls: WeaponClass | 'melee';
  how: string;
  kind: 'find' | 'buy' | 'mission' | 'operation' | 'edition';
  conf: Confidence;
}

export interface VehicleClass {
  id: string;
  name: string;
  icon: IconName;
  list: string[];
}

export interface FastCar {
  name: string;
  make: string;
  set: string;
  speed: number;
  how: string;
}

/** 'fixed' is Rockstar's word; 'closed' is the press or players saying a trick stopped working. */
/** 'likely': an update fixed this kind of problem, but its notes do not name this very case. */
export type GlitchState = 'works' | 'mixed' | 'unconfirmed' | 'workaround' | 'open' | 'fixed' | 'likely' | 'closed' | 'not-a-bug';

export interface Glitch {
  id: string;
  name: string;
  type: 'money' | 'exploit' | 'progress' | 'mission' | 'items' | 'world' | 'official-fix' | 'myth';
  state: GlitchState;
  conf: Confidence;
  platform?: string;
  /** What happens. */
  what: string;
  /** How it is done, or how to get around it. */
  how?: string[];
  /** Game version the status refers to. */
  version: string;
  src: SourceId[];
  note?: string;
}

/**
 * What to do at a random event, an easter egg or a secret mission found on the map.
 * One guide can cover several points of the base: the same encounter is reported in
 * many places and under several names.
 */
export interface EventGuide {
  id: string;
  /** Name used by guides, in English as in the game. */
  name: string;
  kind: 'event' | 'egg' | 'secret';
  /** One spoiler-free line: what the player runs into. */
  intro: string;
  /** Place, time of day, chapter, character. Empty when nothing is reported. */
  when: string;
  /** What to do, in order. Hidden at spoiler level 0. */
  how: string[];
  choices?: Choice[];
  reward?: string;
  tips?: string[];
  conf: Confidence;
  src: SourceId[];
  /** Part of the text comes from player descriptions in the point base. */
  base?: boolean;
  /** Ids of the points this guide applies to. */
  points: string[];
}
