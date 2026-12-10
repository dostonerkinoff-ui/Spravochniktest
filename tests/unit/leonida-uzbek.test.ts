import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATEGORIES, GROUPS } from '../../src/companion/data/categories';
import { buildDictionary, formatNumber, localeOf, lookup, readsRussian, translate } from '../../src/companion/i18n';
import { TOOLS } from '../../src/companion/tools/registry';

const pairs = JSON.parse(readFileSync('src/companion/i18n-uz.json', 'utf8')) as Record<string, string>;
const uz = buildDictionary(pairs);
const points = JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')) as { categories: string[] };

describe('Uzbek interface', () => {
  it('translates whole wordings and leaves Russian and English as written', () => {
    expect(translate('ru', 'Карта', 'Map', uz)).toBe('Карта');
    expect(translate('en', 'Карта', 'Map', uz)).toBe('Map');
    expect(translate('uz', 'Карта', 'Map', uz)).toBe('Xarita');
    expect(translate('uz', 'Моя игра', 'My game', uz)).toBe('Oʻyinim');
    // A wording the dictionary lacks is shown in Russian, never blank; so is everything before the dictionary loads.
    expect(translate('uz', 'Такой строки в словаре нет', 'No such string', uz)).toBe('Такой строки в словаре нет');
    expect(translate('uz', 'Карта', 'Map', null)).toBe('Карта');
  });

  it('puts values back into wordings that carry them', () => {
    expect(lookup(uz, 'На карте: 4')).toBe('Xaritada: 4');
    expect(lookup(uz, 'Найдено: 277')).toBe('Topildi: 277');
    expect(lookup(uz, ', ближайший город: Vice City')).toBe(', eng yaqin shahar: Vice City');
    // Values may change places in the translation.
    expect(lookup(uz, 'За этого героя вы играете в 12 миссиях из 91')).toBe('Bu qahramon uchun siz 91 ta missiyadan 12 tasida oʻynaysiz');
    // The Russian plural word is a value too; Uzbek has no use for it.
    expect(lookup(uz, `На карте ${formatNumber(6129, 'ru')} объектов.`)).toBe(`Xaritada ${formatNumber(6129, 'ru')} ta obyekt.`);
    // A wording made only of values is never taken for a pattern.
    const loose = buildDictionary({ '{0} / {1}': '{0} — {1}', 'Показать главу {0}': '{0}-bobni koʻrsatish' });
    expect(lookup(loose, '3 / 5')).toBeUndefined();
    expect(lookup(loose, 'Показать главу 3')).toBe('3-bobni koʻrsatish');
    // Asked twice, a wording is answered the same way.
    expect(lookup(uz, 'На карте: 4')).toBe('Xaritada: 4');
  });

  it('keeps every placeholder of a wording, and writes Uzbek in the Latin alphabet with its own letters', () => {
    for (const [ru, to] of Object.entries(pairs)) {
      const from = new Set(ru.match(/\{\d+\}/g) ?? []);
      for (const hole of to.match(/\{\d+\}/g) ?? []) expect(from.has(hole), `${ru} → ${to}`).toBe(true);
      // No Cyrillic in a translation, and no plain apostrophe after o or g where the letter oʻ or gʻ is meant.
      expect(to, ru).not.toMatch(/[А-Яа-яЁё]/);
      expect(to, ru).not.toMatch(/[OoGg]'(?!s\b)/);
      expect(to.trim().length, ru).toBeGreaterThan(0);
    }
    expect(Object.keys(pairs).length).toBeGreaterThan(1150);
  });

  it('names the six sections, every tool, every group and every category that has places', () => {
    for (const name of ['Главная', 'Миссии', 'Карта', 'База', 'Инструменты', 'Моя игра', 'Настройки', 'Язык']) expect(lookup(uz, name), name).toBeTruthy();
    for (const tool of TOOLS) {
      expect(lookup(uz, tool.ru), tool.ru).toBeTruthy();
      expect(lookup(uz, tool.ruHint), tool.ruHint).toBeTruthy();
    }
    for (const group of GROUPS) expect(lookup(uz, group.ru), group.ru).toBeTruthy();
    const used = new Set(points.categories);
    // A name written the same in every language (Pay 'n' Spray) needs no entry.
    for (const category of CATEGORIES) if (used.has(category.id) && /[А-Яа-яЁё]/.test(category.ru)) expect(lookup(uz, category.ru), category.ru).toBeTruthy();
  });

  it('reads Russian texts where Uzbek has none, and formats numbers the Russian way', () => {
    expect(readsRussian('uz')).toBe(true);
    expect(readsRussian('ru')).toBe(true);
    expect(readsRussian('en')).toBe(false);
    expect(formatNumber(6129, 'uz')).toBe(formatNumber(6129, 'ru'));
    expect(localeOf('uz')).toBe('uz-Latn-UZ');
  });
});
