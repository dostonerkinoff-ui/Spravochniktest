import { describe, expect, it } from 'vitest';
import { OTHER_LANGUAGES, isMachineTranslated, translatedUrl } from '../../src/companion/translate';

describe('other languages by machine translation', () => {
  it('offers popular languages by their own names, without the two the app is written in', () => {
    expect(OTHER_LANGUAGES.length).toBeGreaterThanOrEqual(10);
    const codes = OTHER_LANGUAGES.map((item) => item.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of ['ru', 'en']) expect(codes).not.toContain(code);
    for (const code of ['uz', 'es', 'tr', 'de', 'fr']) expect(codes).toContain(code);
    for (const item of OTHER_LANGUAGES) expect(item.name.length, item.code).toBeGreaterThan(1);
  });

  it('builds a Google Translate address of the page itself, without the place or tab in the link', () => {
    const url = new URL(translatedUrl('https://example.github.io/app/?place=safe-006#map', 'ru', 'uz'));
    expect(url.origin).toBe('https://translate.google.com');
    expect(url.pathname).toBe('/translate');
    expect(url.searchParams.get('sl')).toBe('ru');
    expect(url.searchParams.get('tl')).toBe('uz');
    expect(url.searchParams.get('u')).toBe('https://example.github.io/app/');
    expect(new URL(translatedUrl('https://example.github.io/app/', 'en', 'zh-CN')).searchParams.get('tl')).toBe('zh-CN');
  });

  it('recognises the translating proxy and nothing else', () => {
    expect(isMachineTranslated('example-github-io.translate.goog')).toBe(true);
    expect(isMachineTranslated('translate.goog')).toBe(true);
    for (const host of ['example.github.io', 'nottranslate.goog.example.com', 'faketranslate.goog', '127.0.0.1', '']) expect(isMachineTranslated(host), host).toBe(false);
  });
});
