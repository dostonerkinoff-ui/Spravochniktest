/**
 * Reads door, safe and computer codes out of the wording of a point base.
 *
 * A base may state codes inside free text ("Code: 1234", "A member reports the code 5678",
 * "The code is one of: ..."). Nothing here is guessed: a value is taken only from a sentence
 * that talks about a code, a PIN, a password or a member's report, and money amounts, years in
 * unrelated sentences and room numbers are left alone.
 */

export type CodeKind = 'safe' | 'door' | 'computer';

export interface ReadValue {
  value: string;
  kind: CodeKind;
  /** Comes from one player's report, not from the map's own text. */
  reported: boolean;
}

export interface ReadCodes {
  values: ReadValue[];
  /** The text says the game picks one of the listed values. */
  pool: boolean;
  /** The text says the code changes between games or players. */
  varies: boolean;
  /** The text says a code is needed and has to be found on site. */
  find: boolean;
  /** The text says no code is needed. */
  none: boolean;
}

const TALKS = /\b(?:codes?|keycode|keypad|combo|combination|pin|password|members?)\b/i;
const NUMBER = /(?<![\w$#.,-])(\d{2}-\d{2}-\d{2}|\d{4,8})(?![\w-]|[.,]\d)/g;
const PASSWORD = /password[^.;]*?(?::\s*|\bis\s+)["“]?([A-Z][A-Za-z0-9]{3,})["”]?/;
const REPORT = /\b(?:members?|reports?|reported|another|had)\b/i;
const REPORT_AFTER = /^\s*(?:for one member|for another)/i;
const JOINER = /^[\s,]*(?:and|or)?[\s,]*$/i;
/** "door code 1234", "garage opens with the code 123456", "Keypad code 1234", "the PIN 1234567". */
const DOOR = /\b(?:door|garage|hatch|shutter|gate|keypad|barn|shed|bunker)\b[^.]{0,25}\b(?:code|keycode)\b[^.\d]{0,6}$|\bpin\b[^.\d]{0,6}$/i;
/** "Safe code: 1234", "a safe in the garage (code 01234)". */
const SAFE = /\bsafe code\b[^.\d]{0,24}$|\bsafe\b[^.]{0,30}\(code\b[^.\d]{0,3}$/i;
const VARIES =
  /changes every game|new code every game|code changes|codes? (?:can|may) (?:differ|change)|may differ|differ between players|\(it varies|a variation of/i;
const FIND =
  /needs? a code|need a code|not known yet|code set by the game|obtain the active code|pin is also in|code is (?:on|in|right|next|shown|marked|circled|also)\b|code hangs|combo is|safe code is in|safe code found on|code \(?\w*\)? ?is on\b/i;
const NONE = /\bno code(?: needed)?\b|\bno keypad\b/i;
const POOL = /is one of:/i;

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.;!?])\s+|;\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Codes named in a point's title and description. */
export function readCodes(title: string, description: string | null | undefined, category: string): ReadCodes {
  const result: ReadCodes = { values: [], pool: false, varies: false, find: false, none: false };
  const seen = new Set<string>();
  const add = (value: string, kind: CodeKind, reported: boolean) => {
    const key = `${kind}:${value}`;
    if (seen.has(key)) return;
    seen.add(key);
    result.values.push({ value, kind, reported });
  };
  // A bare "Code: 1234" belongs to the safe when the record is, or mentions, a safe.
  const base: CodeKind = category === 'safe' || /\bsafe\b/i.test(`${title} ${description ?? ''}`) ? 'safe' : 'door';
  const parts = [...(TALKS.test(title) ? [title] : []), ...sentences(description ?? '')];
  for (const part of parts) {
    if (NONE.test(part)) result.none = true;
    if (VARIES.test(part)) result.varies = true;
    if (FIND.test(part)) result.find = true;
    if (!TALKS.test(part)) continue;
    const pool = POOL.test(part);
    if (pool) result.pool = true;
    const word = PASSWORD.exec(part);
    if (word) add(word[1]!, 'computer', false);
    let last = 0;
    let lastReported = false;
    for (const match of part.matchAll(NUMBER)) {
      const lead = part.slice(last, match.index);
      const after = part.slice(match.index + match[0].length);
      const reported: boolean = !pool && (JOINER.test(lead) && last > 0 ? lastReported : REPORT.test(lead) || REPORT_AFTER.test(after));
      const near = part.slice(Math.max(0, match.index - 60), match.index);
      const kind: CodeKind = SAFE.test(near) ? 'safe' : DOOR.test(near) ? 'door' : base;
      add(match[0], kind, reported);
      last = match.index + match[0].length;
      lastReported = reported;
    }
  }
  return result;
}
