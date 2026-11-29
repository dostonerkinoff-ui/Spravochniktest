import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { computeTowns } from '../../src/companion/context';
import { pointsToPlaces } from '../../src/companion/data/points';
import { buildDocs } from '../../src/companion/search/docs';
import { buildIndex, search } from '../../src/companion/search/engine';
import { detectActions } from '../../src/companion/search/intent';
import { editDistance, stem, swapKeyboardLayout, tokenize, transliterate } from '../../src/companion/search/text';

const places = pointsToPlaces(JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')));
const index = buildIndex(buildDocs(places, new Map([['atm-001', 'мой тайник с наличкой']])));
const towns = computeTowns(places);
const top = (query: string, count = 8) => search(index, query, count).map((hit) => `${hit.doc.kind}:${hit.doc.ref}`);
const titles = (query: string, count = 8) => search(index, query, count).map((hit) => hit.doc.title);

describe('search text helpers', () => {
  it('normalises, stems and bridges alphabets and layouts', () => {
    expect(tokenize('Банкоматы, Сейфы & ATMs!')).toEqual(['банкомат', 'сейф', 'atm']);
    expect(stem('safes')).toBe('safe');
    expect(transliterate('флика')).toBe('flika');
    expect(swapKeyboardLayout('мшсу')).toBe('vice');
    expect(swapKeyboardLayout(',fyrjvfn')).toBe('банкомат');
    expect(editDistance('hospital', 'hopsital', 2)).toBe(1);
    expect(editDistance('abc', 'xyz', 1)).toBe(2);
  });
});

describe('global search', () => {
  it('finds places by English name, with prefix and small typos', () => {
    expect(titles('Starlet Motel')[0]).toBe('Starlet Motel');
    expect(titles('starl mot')[0]).toBe('Starlet Motel');
    expect(titles('Starlte Motel')).toContain('Starlet Motel');
    expect(titles('ocean veiw hotel')).toContain('Ocean View Hotel');
  });

  it('answers Russian queries about English-named data', () => {
    expect(top('банкоматы')[0]).toBe('category:atm');
    expect(top('уникальное оружие')[0]).toBe('category:unique-weapon');
    expect(top('редкое оружие').slice(0, 3)).toContain('category:unique-weapon');
    expect(titles('мотель старлет')).toContain('Starlet Motel');
    expect(titles('маяк').some((title) => /lighthouse/i.test(title))).toBe(true);
    expect(top('вайс сити').some((ref) => ref === 'point:city-town-001')).toBe(true);
  });

  it('understands the wrong keyboard layout and original ids', () => {
    expect(titles('ыефкдуе ьщеуд')).toContain('Starlet Motel');
    expect(top('atm-001')[0]).toBe('point:atm-001');
  });

  it('searches tools, sections, descriptions and personal notes together', () => {
    expect(top('маршрут')[0]).toBe('tool:route');
    expect(top('заработок')).toContain('tool:money');
    expect(top('моя игра')[0]).toBe('section:me');
    expect(top('тайник с наличкой')).toContain('point:atm-001');
    // The gang appears among map points, in the weapons reference and in mission goals.
    expect(search(index, 'Kingfishers', 30).every((hit) => ['point', 'guide', 'mission'].includes(hit.doc.kind))).toBe(true);
    expect(search(index, 'Kingfishers', 30).some((hit) => hit.doc.kind === 'point')).toBe(true);
  });

  it('can be limited to one result type', () => {
    const only = search(index, 'card', 20, new Set(['category']));
    expect(only.length).toBeGreaterThan(5);
    expect(only.every((hit) => hit.doc.kind === 'category')).toBe(true);
  });
});

describe('question parser', () => {
  it('recognises coordinates', () => {
    expect(detectActions('-260, 715', places, towns)[0]).toEqual({ type: 'coords', position: { x: -260, y: 715 } });
    expect(detectActions('Что находится около координат X: -2354 Y: -5532?', places, towns)[0]).toEqual({
      type: 'coords',
      position: { x: -2354, y: -5532 },
    });
    expect(detectActions('247', places, towns).some((action) => action.type === 'coords')).toBe(false);
  });

  it('turns questions into category and town filters', () => {
    const rare = detectActions('Где найти редкое оружие?', places, towns).find((action) => action.type === 'browse');
    expect(rare).toMatchObject({ kinds: ['unique-weapon'], region: null, count: 117 });
    const inCity = detectActions('Все коллекционные предметы в Vice City', places, towns).find((action) => action.type === 'browse');
    expect(inCity).toMatchObject({ groups: ['collectible'], region: 'Vice City' });
    expect((inCity as { count: number }).count).toBeGreaterThan(50);
    const russianTown = detectActions('банкоматы в Вайс-Сити', places, towns).find((action) => action.type === 'browse');
    expect(russianTown).toMatchObject({ kinds: ['atm'], region: 'Vice City' });
  });

  it('points money questions to the money tool', () => {
    expect(detectActions('Как быстрее заработать деньги?', places, towns)).toContainEqual({ type: 'tool', tool: 'money' });
  });
});
