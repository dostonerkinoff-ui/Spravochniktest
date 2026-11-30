import { describe, expect, it } from 'vitest';
import { GUIDE_COUNTS, buildGuideDocs } from '../../src/companion/guide';
import { guideSource } from '../../src/companion/guide/sources';
import { TIPS, TIP_BY_ID, TIP_CATS } from '../../src/companion/guide/tips';
import { buildIndex, search } from '../../src/companion/search/engine';
import { padTokens } from '../../src/companion/ui/Pad';

/** Sites that belong to one publisher count as one voice. */
const publisher = (id: string) => id.split('-')[0]!;
const keys = (text: string) => padTokens(text).flatMap((part) => (typeof part === 'string' ? [] : [part.key]));

describe('tips', () => {
  it('cover every topic, with unique ids that are safe to use in a link', () => {
    expect(TIPS.length).toBeGreaterThanOrEqual(50);
    expect(GUIDE_COUNTS.tips).toBe(TIPS.length);
    expect(TIP_BY_ID.size).toBe(TIPS.length);
    for (const cat of TIP_CATS) expect(TIPS.filter((tip) => tip.cat === cat.id).length, cat.id).toBeGreaterThanOrEqual(5);
    for (const tip of TIPS) expect(/^[a-z0-9][a-z0-9-]*$/.test(tip.id), tip.id).toBe(true);
  });

  it('say what to do and how, and name where each came from', () => {
    for (const tip of TIPS) {
      expect(tip.title.length, tip.id).toBeGreaterThan(10);
      expect(tip.text.length, tip.id).toBeGreaterThan(40);
      expect(tip.how.length, tip.id).toBeGreaterThan(25);
      expect(tip.src.length, tip.id).toBeGreaterThanOrEqual(1);
      for (const id of tip.src) expect(guideSource(id)?.url, `${tip.id}: ${id}`).toMatch(/^https:\/\//);
    }
  });

  it('are called confirmed only when two different publishers stand behind them', () => {
    for (const tip of TIPS) {
      const voices = new Set(tip.src.map(publisher)).size;
      if (tip.conf === 'multi' || tip.conf === 'disputed') expect(voices, tip.id).toBeGreaterThanOrEqual(2);
      if (tip.conf === 'single') expect(['single'], tip.id).toContain(tip.conf);
      // Nothing is labelled official, and no discussion thread was read for this section.
      expect(['multi', 'single', 'disputed'], tip.id).toContain(tip.conf);
    }
    // A disagreement shows both versions in the text.
    const taxi = TIP_BY_ID.get('taxi-skip')!;
    expect(taxi.conf).toBe('disputed');
    expect(taxi.text).toContain('Paradise Taxi');
    expect(taxi.text).toContain('RydeMe');
  });

  it('write buttons for both consoles, so the glyphs can be drawn', () => {
    const takedown = TIP_BY_ID.get('stealth-takedown')!;
    expect(keys(takedown.how)).toEqual(['circle', 'r2', 'rt', 'square']);
    expect(keys(TIP_BY_ID.get('focus-mode')!.how)).toEqual(['l3', 'r3']);
    expect(keys(TIP_BY_ID.get('scan-before-stealing')!.how)).toEqual(['up', 'r1', 'rb']);
    // A PlayStation trigger or bumper is always followed by its Xbox name.
    for (const tip of TIPS) {
      for (const [ps, xbox] of [['L1', 'LB'], ['R1', 'RB'], ['L2', 'LT'], ['R2', 'RT']] as const) {
        for (const match of `${tip.text} ${tip.how}`.matchAll(new RegExp(`\\b${ps}\\b(.{0,6})`, 'g'))) expect(match[1], `${tip.id}: ${ps}`).toContain(xbox);
      }
    }
    const withButtons = TIPS.filter((tip) => keys(tip.how).length > 0).length;
    expect(withButtons).toBeGreaterThanOrEqual(30);
  });

  it('are found by what the player wants to do', () => {
    const index = buildIndex(buildGuideDocs());
    const refs = (query: string) => search(index, query, 8).map((hit) => hit.doc.ref);
    expect(refs('вырубить сзади')).toContain('tip:stealth-takedown');
    expect(refs('половицы')).toContain('tip:cash-is-lost');
    expect(refs('трекер')).toContain('tip:trackers');
    expect(refs('советы')).toContain('page:tips');
  });
});
