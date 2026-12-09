import { describe as suite, expect, it } from 'vitest';
import {
  describe,
  nameOf,
  parseDescriptions,
  russianName,
  russianText,
  textKey,
  translateCommunity,
} from '../../src/companion/data/descriptions';
import { DEFAULT_COMPANION_FILTERS, applyFilters } from '../../src/companion/filters';
import { buildDocs } from '../../src/companion/search/docs';
import { buildIndex, search } from '../../src/companion/search/engine';
import { samplePlaces } from '../fixtures/sample-base';

// Invented places and an invented translation file of the shape the app reads.
const places = samplePlaces();
const byId = (id: string) => places.find((place) => place.id === id)!;
const safe = byId('safe-001');
const { ru, names, generated } = parseDescriptions({
  schema: 'leonida-descriptions',
  version: 1,
  lang: 'ru',
  generated: '2026-12-09',
  machineTranslated: true,
  translatedBy: 'test',
  entries: {
    [textKey(safe.description.trim())]: 'Сейф в офисе наверху. Код: 4821. Добыча: $4,000 - $6,000.',
    [textKey(byId('landmark-001').description.trim())]: 'Маяк на выдуманном мысе, у входа рольставня.',
  },
  names: { [textKey(safe.title)]: 'Сейф: Sample warehouse' },
});

suite('Russian descriptions of base points', () => {
  it('reads a translation file and rejects anything else', () => {
    expect(ru.size).toBe(2);
    expect(names.size).toBe(1);
    expect(generated).toBe('2026-12-09');
    expect(() => parseDescriptions({ schema: 'other' })).toThrow();
    expect(() => parseDescriptions(null)).toThrow();
  });

  it('shows the translation in Russian and keeps the original next to it', () => {
    expect(describe(safe, 'ru', ru)).toEqual({ text: 'Сейф в офисе наверху. Код: 4821. Добыча: $4,000 - $6,000.', translated: true, original: safe.description });
  });

  it('leaves the original alone in English and without a translation', () => {
    expect(describe(safe, 'en', ru)).toEqual({ text: safe.description, translated: false, original: safe.description });
    expect(describe(safe, 'ru', null).translated).toBe(false);
    const edited = { ...safe, description: `${safe.description} Edited.` };
    expect(describe(edited, 'ru', ru)).toMatchObject({ translated: false, text: edited.description });
    const empty = { ...safe, description: '' };
    expect(describe(empty, 'ru', ru)).toMatchObject({ translated: false, text: '' });
    expect(describe(byId('city-town-001'), 'ru', ru).translated).toBe(false);
  });

  it('never translates personal markers', () => {
    const marker = { id: 'm1', layerId: 'personal', description: safe.description };
    expect(describe(marker, 'ru', ru)).toMatchObject({ translated: false, text: safe.description });
    expect(russianText(marker, ru)).toBe('');
  });

  it('renders the Atlas community sentences in Russian', () => {
    expect(translateCommunity('Approximate community-mapped position.')).toBe('Примерное положение, нанесено сообществом.');
    expect(
      translateCommunity(
        'No game position supplied; this record is searchable only. Source uncertainty: unknown name, may not exist. Real-world reference (analogue only): 1 Ocean Dr., Miami Beach',
      ),
    ).toBe(
      'Положение в игре не указано; запись доступна только в поиске. Неопределённость источника: название неизвестно, возможно, не существует. Реальный прототип (только аналог): 1 Ocean Dr., Miami Beach',
    );
    expect(translateCommunity('Something else entirely.')).toBeNull();
    const community = { id: 'L12', layerId: 'community', description: 'Approximate community-mapped position.' };
    expect(describe(community, 'ru', ru)).toMatchObject({ translated: true });
    const region = { id: 'region:vice-city', layerId: 'regions', description: 'Officially named urban region.' };
    expect(describe(region, 'ru', ru).text).toMatch(/^Официально названный городской регион/);
  });

  it('gives a stable key', () => {
    expect(textKey('')).toBe(textKey(''));
    expect(textKey('Code: 5721.')).not.toBe(textKey('Code: 5712.'));
    expect(textKey('In the garage.')).toMatch(/^[0-9a-z]{6,11}$/);
  });
});

suite('Russian names of base points', () => {
  it('shows a translated name with the original kept', () => {
    expect(nameOf(safe, 'ru', names)).toEqual({ text: 'Сейф: Sample warehouse', translated: true, original: safe.title });
    expect(russianName(safe, names)).toBe('Сейф: Sample warehouse');
  });

  it('shows the source name in English, before the file loads, and for other bases', () => {
    expect(nameOf(safe, 'en', names)).toMatchObject({ translated: false, text: safe.title });
    expect(nameOf(safe, 'ru', null)).toMatchObject({ translated: false, text: safe.title });
    expect(nameOf({ title: safe.title, layerId: 'personal' }, 'ru', names).translated).toBe(false);
    expect(russianName({ title: safe.title, layerId: 'personal' }, names)).toBe('');
    // GTADB writes "?" for a building whose name is not known.
    expect(nameOf({ title: '?, Ocean Beach', layerId: 'community' }, 'ru', names).text).toBe('Без названия, Ocean Beach');
  });
});

suite('Russian wording in search and filters', () => {
  const context = { found: new Set<string>(), favorites: new Set<string>(), notes: new Set<string>() };

  it('finds a point by words that only exist in the translation', () => {
    const index = buildIndex(buildDocs(places, new Map(), ru, names));
    expect(search(index, 'рольставня', 20).some((hit) => hit.doc.kind === 'point' && hit.doc.ref === 'landmark-001')).toBe(true);
    const without = buildIndex(buildDocs(places, new Map(), null));
    expect(search(without, 'рольставня', 20).some((hit) => hit.doc.kind === 'point')).toBe(false);
  });

  it('filters the list by translated text once the translations are loaded', () => {
    const filters = { ...DEFAULT_COMPANION_FILTERS, query: 'рольставня' };
    expect(applyFilters(places, filters, context)).toHaveLength(0);
    const translated = applyFilters(places, filters, { ...context, russian: ru, russianNames: names });
    expect(translated.map((place) => place.id)).toEqual(['landmark-001']);
  });
});
