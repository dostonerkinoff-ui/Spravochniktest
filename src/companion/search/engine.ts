import { translatePlaceNames, translateWord } from './dictionary';
import {
  STOP_WORDS,
  editDistance,
  normalizeText,
  stem,
  swapKeyboardLayout,
  tokenize,
  transliterate,
} from './text';

export type DocKind = 'section' | 'tool' | 'group' | 'category' | 'mission' | 'guide' | 'point' | 'place' | 'marker';

export interface SearchDoc {
  /** Stable reference: a place id, category slug, tool id… */
  ref: string;
  kind: DocKind;
  title: string;
  subtitle?: string;
  /** Weighted text fields: [weight 1–4, text]. */
  fields: [weight: number, text: string][];
  /** Tie-breaker for equally scored documents; higher is shown first. */
  boost?: number;
}

export interface SearchHit {
  doc: SearchDoc;
  score: number;
}

interface Index {
  docs: SearchDoc[];
  vocabulary: string[];
  postings: Map<string, number[]>;
}

const WEIGHT_STEP = 0.5;

/** Token → documents, with the best field weight packed next to each document number. */
export function buildIndex(docs: SearchDoc[]): Index {
  const postings = new Map<string, number[]>();
  docs.forEach((doc, docIndex) => {
    const best = new Map<string, number>();
    for (const [weight, text] of doc.fields) {
      for (const token of tokenize(text)) {
        if (token.length < 2 && !/\d/.test(token)) continue;
        if ((best.get(token) ?? 0) < weight) best.set(token, weight);
      }
    }
    for (const [token, weight] of best) {
      const list = postings.get(token);
      const packed = docIndex * 16 + Math.min(15, Math.round(weight / WEIGHT_STEP));
      if (list) list.push(packed);
      else postings.set(token, [packed]);
    }
  });
  return { docs, postings, vocabulary: [...postings.keys()].sort() };
}

function lowerBound(sorted: readonly string[], value: string): number {
  let low = 0;
  let high = sorted.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (sorted[middle]! < value) low = middle + 1;
    else high = middle;
  }
  return low;
}

interface Alternative {
  token: string;
  factor: number;
}

/** Every reading of one typed word: itself, Russian→English, transliteration, other layout. */
export function alternatives(token: string): Alternative[] {
  const result = new Map<string, number>();
  const add = (value: string, factor: number) => {
    if (value && (result.get(value) ?? 0) < factor) result.set(value, factor);
  };
  add(token, 1);
  for (const word of translateWord(token)) add(word, 0.92);
  if (/[а-я]/.test(token)) add(stem(transliterate(token)), 0.7);
  const swapped = swapKeyboardLayout(token);
  if (swapped) {
    const normalized = stem(normalizeText(swapped));
    add(normalized, 0.75);
    for (const word of translateWord(normalized)) add(word, 0.7);
  }
  return [...result].map(([value, factor]) => ({ token: value, factor }));
}

function collect(
  index: Index,
  token: string,
  factor: number,
  into: Map<number, number>,
  allowPrefix: boolean,
): void {
  const apply = (list: readonly number[] | undefined, quality: number) => {
    if (!list) return;
    for (const packed of list) {
      const docIndex = packed >> 4;
      const score = (packed & 15) * WEIGHT_STEP * quality;
      if ((into.get(docIndex) ?? 0) < score) into.set(docIndex, score);
    }
  };
  apply(index.postings.get(token), factor);
  if (!allowPrefix || token.length < 2) return;
  let visited = 0;
  for (let i = lowerBound(index.vocabulary, token); i < index.vocabulary.length && visited < 400; i++, visited++) {
    const candidate = index.vocabulary[i]!;
    if (!candidate.startsWith(token)) break;
    if (candidate === token) continue;
    apply(index.postings.get(candidate), factor * (0.55 + 0.35 * (token.length / candidate.length)));
  }
}

function fuzzy(index: Index, token: string, into: Map<number, number>): void {
  if (token.length < 4 || /\d/.test(token)) return;
  const max = token.length >= 8 ? 2 : 1;
  for (const candidate of index.vocabulary) {
    if (Math.abs(candidate.length - token.length) > max || candidate[0] !== token[0]) continue;
    const d = editDistance(token, candidate, max);
    if (d > max) continue;
    const quality = d === 1 ? 0.5 : 0.35;
    for (const packed of index.postings.get(candidate)!) {
      const docIndex = packed >> 4;
      const score = (packed & 15) * WEIGHT_STEP * quality;
      if ((into.get(docIndex) ?? 0) < score) into.set(docIndex, score);
    }
  }
}

export function queryTokens(query: string): string[] {
  const translated = translatePlaceNames(normalizeText(query));
  const tokens = translated ? translated.split(' ').map(stem) : [];
  const meaningful = tokens.filter((token) => !STOP_WORDS.has(token));
  return meaningful.length ? meaningful : tokens;
}

/**
 * Every word must match somewhere in a document (name, category, description, tags).
 * If nothing satisfies all words, documents matching most of them are returned instead.
 */
export function search(index: Index, query: string, limit = 60, kinds?: ReadonlySet<DocKind>): SearchHit[] {
  const tokens = queryTokens(query);
  if (!tokens.length) return [];
  const perToken: Map<number, number>[] = tokens.map((token) => {
    const matches = new Map<number, number>();
    for (const alternative of alternatives(token)) collect(index, alternative.token, alternative.factor, matches, true);
    if (!matches.size) for (const alternative of alternatives(token)) fuzzy(index, alternative.token, matches);
    return matches;
  });
  const totals = new Map<number, { score: number; matched: number }>();
  perToken.forEach((matches) => {
    for (const [docIndex, score] of matches) {
      const entry = totals.get(docIndex);
      if (entry) {
        entry.score += score;
        entry.matched++;
      } else totals.set(docIndex, { score, matched: 1 });
    }
  });
  let required = tokens.length;
  let candidates = [...totals].filter(([, entry]) => entry.matched >= required);
  while (!candidates.length && required > 1) {
    required--;
    candidates = [...totals].filter(([, entry]) => entry.matched >= required);
  }
  const phrase = normalizeText(translatePlaceNames(normalizeText(query)));
  const hits: SearchHit[] = [];
  for (const [docIndex, entry] of candidates) {
    const doc = index.docs[docIndex]!;
    if (kinds && !kinds.has(doc.kind)) continue;
    const title = normalizeText(doc.title);
    let score = entry.score / tokens.length;
    if (title === phrase) score += 3;
    else if (title.startsWith(phrase)) score += 1.5;
    else if (phrase.length > 2 && title.includes(phrase)) score += 0.8;
    score += (doc.boost ?? 0) * 0.01;
    hits.push({ doc, score });
  }
  hits.sort((a, b) => b.score - a.score || a.doc.title.length - b.doc.title.length || a.doc.title.localeCompare(b.doc.title));
  return hits.slice(0, limit);
}

export type SearchIndex = Index;
