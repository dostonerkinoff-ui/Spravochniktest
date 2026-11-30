/**
 * Other languages by machine translation.
 *
 * The app is written in Russian and English. Every other language is produced by Google
 * Translate reading the page in the browser, so it is offered as exactly that: a machine
 * translation of the live site, which needs a connection and may be wrong. Names, codes and
 * controller buttons are marked "do not translate" across the app, so they stay as in the game.
 */
export interface OtherLanguage {
  /** The code Google Translate expects. */
  code: string;
  /** The language's own name, shown as it is in every interface language. */
  name: string;
}

export const OTHER_LANGUAGES: OtherLanguage[] = [
  { code: 'uz', name: 'Oʻzbekcha' },
  { code: 'es', name: 'Español' },
  { code: 'pt', name: 'Português' },
  { code: 'de', name: 'Deutsch' },
  { code: 'fr', name: 'Français' },
  { code: 'tr', name: 'Türkçe' },
  { code: 'kk', name: 'Қазақша' },
  { code: 'ar', name: 'العربية' },
  { code: 'hi', name: 'हिन्दी' },
  { code: 'id', name: 'Bahasa Indonesia' },
  { code: 'zh-CN', name: '中文' },
  { code: 'ja', name: '日本語' },
];

/** The address of the same page read through Google Translate. */
export function translatedUrl(page: string, from: 'ru' | 'en', to: string): string {
  const clean = new URL(page);
  clean.search = '';
  clean.hash = '';
  return `https://translate.google.com/translate?sl=${from}&tl=${encodeURIComponent(to)}&u=${encodeURIComponent(clean.toString())}`;
}

/** True when the page is being shown through Google's translating proxy. */
export function isMachineTranslated(hostname: string = typeof location === 'undefined' ? '' : location.hostname): boolean {
  return /(^|\.)translate\.goog$/.test(hostname);
}
