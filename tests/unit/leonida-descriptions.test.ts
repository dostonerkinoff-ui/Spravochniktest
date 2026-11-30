import { readFileSync } from 'node:fs';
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
import { pointsToPlaces } from '../../src/companion/data/points';
import { DEFAULT_COMPANION_FILTERS, applyFilters } from '../../src/companion/filters';
import { buildDocs } from '../../src/companion/search/docs';
import { buildIndex, search } from '../../src/companion/search/engine';

const places = pointsToPlaces(JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')));
const { ru, names, generated } = parseDescriptions(
  JSON.parse(readFileSync('public/data/leonida/descriptions.ru.v1.json', 'utf8')),
);
const source = JSON.parse(
  readFileSync('data/sources/translations/leonida-descriptions.ru.json', 'utf8'),
) as { pairs: [string, string][] };
const described = places.filter((place) => place.description.trim());
const digits = (text: string) => (text.match(/\d+/g) ?? []).sort().join(' ');
const byTitle = (title: string) => places.find((place) => place.title === title)!;

suite('Russian descriptions of the point base', () => {
  it('covers every description in the base', () => {
    expect(described).toHaveLength(3811);
    expect(ru.size).toBe(3370);
    expect(generated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const missing = described.filter((place) => !describe(place, 'ru', ru).translated);
    expect(missing.map((place) => place.id)).toEqual([]);
  });

  it('keeps every number, code and sum of the original', () => {
    for (const place of described) {
      const result = describe(place, 'ru', ru);
      expect(digits(result.text), place.id).toBe(digits(place.description));
      expect(result.original, place.id).toBe(place.description);
    }
  });

  it('is written in Russian and keeps in-game names in Latin script', () => {
    for (const [english, russian] of source.pairs) {
      if (english.split(/\s+/).length > 3) expect(russian, english).toMatch(/[А-Яа-яЁё]/);
    }
    const safe = byTitle('Safe: Balsero');
    expect(describe(safe, 'ru', ru).text).toBe('В офисе на втором этаже склада. Код: 5721.');
    const bank = byTitle('Lombank - Downtown');
    expect(describe(bank, 'ru', ru).text).toContain('Код сейфа: 6749');
    const car = byTitle('Pfister Class Act Comet');
    expect(describe(car, 'ru', ru).text).toContain('Pfister Comet S2');
    expect(describe(car, 'ru', ru).text).toContain('Starfish Island');
  });

  it('builds the published file from the reviewed pairs without changing them', () => {
    const pairs = new Map(source.pairs);
    expect(pairs.size).toBe(source.pairs.length);
    for (const place of described) {
      const english = place.description.trim();
      expect(ru.get(textKey(english)), place.id).toBe(pairs.get(english));
    }
  });

  it('leaves the original alone in English and without a translation', () => {
    const safe = byTitle('Safe: Balsero');
    expect(describe(safe, 'en', ru)).toEqual({
      text: safe.description,
      translated: false,
      original: safe.description,
    });
    expect(describe(safe, 'ru', null).translated).toBe(false);
    const edited = { ...safe, description: `${safe.description} Edited.` };
    expect(describe(edited, 'ru', ru)).toMatchObject({ translated: false, text: edited.description });
    const empty = { ...safe, description: '' };
    expect(describe(empty, 'ru', ru)).toMatchObject({ translated: false, text: '' });
  });

  it('never translates personal markers', () => {
    const marker = { id: 'm1', layerId: 'personal', description: 'In the garage.' };
    expect(describe(marker, 'ru', ru)).toMatchObject({ translated: false, text: 'In the garage.' });
    expect(russianText(marker, ru)).toBe('');
  });

  it('renders the Atlas community sentences in Russian', () => {
    expect(translateCommunity('Approximate community-mapped position.')).toBe(
      'Примерное положение, нанесено сообществом.',
    );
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

suite('Russian names of the points', () => {
  const nameSource = JSON.parse(
    readFileSync('data/sources/translations/leonida-names.ru.json', 'utf8'),
  ) as { pairs: [string, string][] };

  it('translates the generic part of a name by hand', () => {
    expect(nameSource.pairs).toHaveLength(4182);
    expect(nameOf(byTitle('Easter Egg: Giant Grab'), 'ru', names)).toEqual({
      text: 'Пасхалка: Giant Grab',
      translated: true,
      original: 'Easter Egg: Giant Grab',
    });
    expect(nameOf(byTitle('Safe: Balsero'), 'ru', names).text).toBe('Сейф: Balsero');
    expect(nameOf(byTitle('Van Stuck in the Mud'), 'ru', names).text).toBe('Фургон застрял в грязи');
    expect(nameOf(byTitle('Ed Comics Universe card: Ratface (Gold)'), 'ru', names).text).toBe(
      'Карточка Ed Comics Universe: Ratface (золотая)',
    );
  });

  it('gives every point a Russian line: proper names get one by fixed rules', () => {
    const auto = JSON.parse(readFileSync('data/sources/translations/leonida-names.auto.ru.json', 'utf8')) as { pairs: [string, string][] };
    const byHand = new Set(nameSource.pairs.map(([english]) => english));
    expect(auto.pairs).toHaveLength(1886);
    for (const [english] of auto.pairs) expect(byHand.has(english), english).toBe(false);
    // Every unique title of the base is covered by one list or the other.
    expect(names.size).toBe(new Set(places.map((place) => place.title)).size);
    for (const place of places) expect(nameOf(place, 'ru', names).translated, place.title).toBe(true);
    // A known ending is translated and moved to the front; a district is written in Russian.
    expect(nameOf(byTitle('Ambrosia Police Department'), 'ru', names).text).toBe('Полицейский участок Амброзия');
    expect(nameOf(byTitle('Delamore Bridge'), 'ru', names).text).toBe('Мост Delamore');
    expect(nameOf(byTitle('Lombank - Downtown'), 'ru', names).text).toBe('Банк: Lombank, Даунтаун');
    expect(nameOf(byTitle('Vice City'), 'ru', names).text).toBe('Вайс-Сити');
    // Otherwise the kind of object goes in front and the proper name stays as the game writes it.
    expect(nameOf(byTitle('Pfister Class Act Comet'), 'ru', names).text).toBe('Особый транспорт: Pfister Class Act Comet');
    expect(nameOf(byTitle('Kingfishers Akulus'), 'ru', names).text).toBe('Уникальное оружие: Kingfishers Akulus');
    for (const [english, russian] of auto.pairs) {
      expect(russian, english).toMatch(/[А-Яа-яЁё]/);
      // Car and weapon names are never rewritten: the whole original is inside the line.
      if (/^(Особый транспорт|Транспорт|Уникальное оружие|Оружие): /.test(russian)) expect(russian.endsWith(english), english).toBe(true);
    }
  });

  it('keeps every number of the original name', () => {
    for (const place of places) {
      const named = nameOf(place, 'ru', names);
      expect(digits(named.text), place.id).toBe(digits(place.title));
      expect(named.original).toBe(place.title);
    }
    for (const [english, russian] of nameSource.pairs) {
      expect(russian, english).toMatch(/[А-Яа-яЁё]/);
      expect(russian).not.toBe(english);
    }
  });

  it('shows the source name in English, before the file loads, and for other bases', () => {
    const safe = byTitle('Safe: Balsero');
    expect(nameOf(safe, 'en', names)).toMatchObject({ translated: false, text: 'Safe: Balsero' });
    expect(nameOf(safe, 'ru', null)).toMatchObject({ translated: false, text: 'Safe: Balsero' });
    expect(nameOf({ title: 'Safe: Balsero', layerId: 'personal' }, 'ru', names).translated).toBe(false);
    expect(russianName({ title: 'Safe: Balsero', layerId: 'personal' }, names)).toBe('');
    expect(russianName(safe, names)).toBe('Сейф: Balsero');
  });

  it('is searchable by its Russian wording', () => {
    const index = buildIndex(buildDocs(places, new Map(), ru, names));
    const hit = search(index, 'фургон застрял в грязи', 10).find((item) => item.doc.kind === 'point');
    expect(hit && places.find((place) => place.id === hit.doc.ref)?.title).toMatch(/Stuck in the Mud/);
    const context = { found: new Set<string>(), favorites: new Set<string>(), notes: new Set<string>() };
    const filtered = applyFilters(places, { ...DEFAULT_COMPANION_FILTERS, query: 'дублон' }, { ...context, russian: ru, russianNames: names });
    expect(filtered.length).toBeGreaterThan(3);
    expect(filtered.some((place) => /Doubloon/.test(place.title))).toBe(true);
  });
});

suite('Russian wording in search and filters', () => {
  const context = { found: new Set<string>(), favorites: new Set<string>(), notes: new Set<string>() };

  it('finds a point by words that only exist in the translation', () => {
    const index = buildIndex(buildDocs(places, new Map(), ru));
    const hits = search(index, 'рольставня', 20);
    expect(hits.some((hit) => hit.doc.kind === 'point')).toBe(true);
    const without = buildIndex(buildDocs(places, new Map(), null));
    expect(search(without, 'рольставня', 20).some((hit) => hit.doc.kind === 'point')).toBe(false);
  });

  it('filters the list by translated text once the translations are loaded', () => {
    const filters = { ...DEFAULT_COMPANION_FILTERS, query: 'рольставня' };
    expect(applyFilters(places, filters, context)).toHaveLength(0);
    const translated = applyFilters(places, filters, { ...context, russian: ru });
    expect(translated.length).toBeGreaterThan(0);
    for (const place of translated) expect(describe(place, 'ru', ru).text.toLowerCase()).toContain('рольставн');
  });
});
