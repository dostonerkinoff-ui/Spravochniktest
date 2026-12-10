import { useCallback } from 'react';
import { create } from 'zustand';
import namesRu from './geo/names-ru.json';

/**
 * Interface languages. Russian and English sit next to each other at every call site. Uzbek is a
 * dictionary keyed by the Russian wording: a string the dictionary lacks is shown in Russian, so
 * nothing is ever blank and a new string works before it is translated.
 */
export type Lang = 'ru' | 'en' | 'uz';

/** A loaded dictionary: whole strings, and strings with values inside ("На карте: {0}"). */
export interface Dictionary {
  exact: ReadonlyMap<string, string>;
  patterns: { match: RegExp; to: string }[];
  /** Answers already worked out, the misses too. */
  seen: Map<string, string | null>;
}

export const useLangStore = create<{ lang: Lang; uz: Dictionary | null }>(() => ({ lang: 'ru', uz: null }));

const HOLE = /\{(\d+)\}/g;
/** Marks where a value goes back in; a private-use character no text contains. */
const MARK = '\uE000';
const MARKED = /\uE000(-?\d+)\uE000/g;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Builds a dictionary from pairs "Russian wording → translation". */
export function buildDictionary(pairs: Readonly<Record<string, string>>): Dictionary {
  const exact = new Map<string, string>();
  const patterns: { match: RegExp; to: string; weight: number }[] = [];
  for (const [from, to] of Object.entries(pairs)) {
    if (!to) continue;
    if (!HOLE.test(from)) {
      exact.set(from, to);
      continue;
    }
    HOLE.lastIndex = 0;
    const fixed = from.replace(HOLE, '');
    // A pattern needs words of its own to be recognised: "{0} / {1}" would match anything.
    if (fixed.replace(/[^\p{L}]/gu, '').length < 3) continue;
    const order: number[] = [];
    const source = from
      .split(HOLE)
      .map((part, index) => {
        if (index % 2 === 0) return escape(part);
        order.push(Number(part));
        return '([\\s\\S]*?)';
      })
      .join('');
    // Values go back by their number, wherever the translation puts them.
    const numbered = to.replace(HOLE, (_, hole: string) => `${MARK}${order.indexOf(Number(hole))}${MARK}`);
    patterns.push({ match: new RegExp(`^${source}$`), to: numbered, weight: fixed.length });
  }
  // The pattern with the most words of its own is tried first.
  patterns.sort((a, b) => b.weight - a.weight);
  return { exact, patterns, seen: new Map() };
}

/** The translation of a Russian wording, or undefined when the dictionary has none. */
export function lookup(dictionary: Dictionary, ru: string): string | undefined {
  const direct = dictionary.exact.get(ru);
  if (direct !== undefined) return direct;
  const known = dictionary.seen.get(ru);
  if (known !== undefined) return known ?? undefined;
  let found: string | null = null;
  for (const pattern of dictionary.patterns) {
    const hit = pattern.match.exec(ru);
    if (!hit) continue;
    // A value that is itself a known wording (a town in its Russian spelling, a kind of place) is translated too.
    const value = (index: number) => {
      const raw = hit[index + 1] ?? '';
      return dictionary.exact.get(raw) ?? raw;
    };
    found = pattern.to.replace(MARKED, (_, index: string) => (Number(index) < 0 ? '' : value(Number(index))));
    break;
  }
  // The table of answers is bounded: texts with numbers in them would otherwise grow it for ever.
  if (dictionary.seen.size > 4000) dictionary.seen.clear();
  dictionary.seen.set(ru, found);
  return found ?? undefined;
}

/** One wording for the language: the Russian or the English as written, Uzbek from the dictionary. */
export function translate(lang: Lang, ru: string, en: string, uz: Dictionary | null = useLangStore.getState().uz): string {
  if (lang === 'ru') return ru;
  if (lang === 'en') return en;
  const found = uz ? lookup(uz, ru) : undefined;
  if (found !== undefined) return found;
  // A test that walks the screens can ask which wordings still have no translation.
  if (uz) (globalThis as { __uzMissing?: Set<string> }).__uzMissing?.add(ru);
  return ru;
}

/** Both wordings sit next to each other at the call site, so neither language drifts. */
export function pick(ru: string, en: string): string {
  const state = useLangStore.getState();
  return translate(state.lang, ru, en, state.uz);
}

export type Translate = (ru: string, en: string) => string;

export function useL(): Translate {
  const lang = useLangStore((state) => state.lang);
  const uz = useLangStore((state) => state.uz);
  return useCallback((ru: string, en: string) => translate(lang, ru, en, uz), [lang, uz]);
}

let uzbek: Promise<void> | undefined;
/** Fetches the Uzbek dictionary the first time Uzbek is chosen; the other languages never load it. */
export function loadUzbek(): Promise<void> {
  uzbek ??= import('./i18n-uz.json')
    .then((file) => {
      // Towns keep the names the game gives them: the Russian spellings map back to the originals.
      const towns = Object.fromEntries(Object.entries(namesRu as Record<string, string>).map(([original, russian]) => [russian, original]));
      useLangStore.setState({ uz: buildDictionary({ ...towns, ...(file.default as Record<string, string>) }) });
    })
    .catch(() => {
      // Offline on the first try: the interface stays in Russian, and the next switch tries again.
      uzbek = undefined;
    });
  return uzbek;
}

/** Sets the interface language everywhere it is read. */
export function applyLang(lang: Lang): void {
  useLangStore.setState({ lang });
  if (lang === 'uz') void loadUzbek();
  // Browsers and translators read the page language from here.
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

/** Texts that exist only in Russian (place descriptions, guides) are shown in Russian outside English. */
export const readsRussian = (lang: Lang): boolean => lang !== 'en';

/** Dates and numbers: Uzbek groups digits the way Russian does. */
export const localeOf = (lang: Lang): string => (lang === 'en' ? 'en-US' : lang === 'uz' ? 'uz-Latn-UZ' : 'ru-RU');

/** Russian plural forms: 1 объект, 2 объекта, 5 объектов. */
export function pluralRu(count: number, one: string, few: string, many: string): string {
  const n = Math.abs(count) % 100;
  const last = n % 10;
  if (n > 10 && n < 20) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

export function formatNumber(value: number, lang: Lang = useLangStore.getState().lang): string {
  return value.toLocaleString(lang === 'en' ? 'en-US' : 'ru-RU');
}
