import { describe, expect, it } from 'vitest';
import { computeTowns } from '../../src/companion/context';
import { buildDocs } from '../../src/companion/search/docs';
import { buildIndex, search } from '../../src/companion/search/engine';
import { detectActions } from '../../src/companion/search/intent';
import { editDistance, stem, swapKeyboardLayout, tokenize, transliterate } from '../../src/companion/search/text';
import { samplePlaces } from '../fixtures/sample-base';

const places = samplePlaces();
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
    expect(titles('Sample Lighthouse')[0]).toBe('Sample Lighthouse');
    expect(titles('sampl lighth')[0]).toBe('Sample Lighthouse');
    expect(titles('Sample Lihgthouse')).toContain('Sample Lighthouse');
  });

  it('answers Russian queries about English-named data', () => {
    expect(top('банкоматы')[0]).toBe('category:atm');
    expect(top('сейфы')[0]).toBe('category:safe');
    expect(titles('маяк').some((title) => /lighthouse/i.test(title))).toBe(true);
  });

  it('understands the wrong keyboard layout and original ids', () => {
    expect(titles('ыфьзду дшпрергыу')).toContain('Sample Lighthouse');
    expect(top('atm-001')[0]).toBe('point:atm-001');
  });

  it('searches tools, sections, descriptions and personal notes together', () => {
    expect(top('маршрут')[0]).toBe('tool:route');
    expect(top('заработок')).toContain('tool:money');
    expect(top('моя игра')[0]).toBe('section:me');
    expect(top('тайник с наличкой')).toContain('point:atm-001');
    expect(search(index, 'made-up cape', 30).some((hit) => hit.doc.kind === 'point' && hit.doc.ref === 'landmark-001')).toBe(true);
  });

  it('can be limited to one result type', () => {
    const only = search(index, 'card', 20, new Set(['category']));
    expect(only.map((hit) => hit.doc.ref)).toEqual(['card-ed-comics']);
    expect(search(index, 'card', 20).some((hit) => hit.doc.kind === 'point')).toBe(true);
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
    const atms = detectActions('Где банкоматы?', places, towns).find((action) => action.type === 'browse');
    expect(atms).toMatchObject({ kinds: ['atm'], region: null, count: 2 });
    const inTown = detectActions('банкоматы в Testville', places, towns).find((action) => action.type === 'browse');
    expect(inTown).toMatchObject({ kinds: ['atm'], region: 'Testville', count: 1 });
  });

  it('points money questions to the money tool', () => {
    expect(detectActions('Как быстрее заработать деньги?', places, towns)).toContainEqual({ type: 'tool', tool: 'money' });
  });
});
