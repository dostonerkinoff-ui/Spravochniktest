import { useCallback } from 'react';
import { create } from 'zustand';

export type Lang = 'ru' | 'en';
export const useLangStore = create<{ lang: Lang }>(() => ({ lang: 'ru' }));

/** Both wordings sit next to each other at the call site, so neither language drifts. */
export function pick(ru: string, en: string): string {
  return useLangStore.getState().lang === 'ru' ? ru : en;
}

export type Translate = (ru: string, en: string) => string;

export function useL(): Translate {
  const lang = useLangStore((state) => state.lang);
  return useCallback((ru: string, en: string) => (lang === 'ru' ? ru : en), [lang]);
}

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
  return value.toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US');
}
