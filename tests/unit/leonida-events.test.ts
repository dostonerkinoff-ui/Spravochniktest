import { describe, expect, it } from 'vitest';
import { UNKNOWN_OUTCOME } from '../../src/companion/guide/event-kit';
import { EVENT_GUIDES, EVENT_GUIDE_COUNTS, eventGuideFor } from '../../src/companion/guide/events';
import { guideSource } from '../../src/companion/guide/sources';

describe('guides for random events and easter eggs', () => {
  it('is attached to no point while the app has no base of its own', () => {
    for (const item of EVENT_GUIDES) expect(item.points, item.id).toEqual([]);
    expect(EVENT_GUIDE_COUNTS.points).toBe(0);
    expect(eventGuideFor('random-event-001')).toBeUndefined();
    expect(new Set(EVENT_GUIDES.map((item) => item.id)).size).toBe(EVENT_GUIDES.length);
  });

  it('never claims more than its sources say', () => {
    for (const item of EVENT_GUIDES) {
      expect(item.how.length, item.id).toBeGreaterThan(0);
      expect(item.intro.length, item.id).toBeGreaterThan(10);
      expect(item.conf, item.id).not.toBe('official');
      // Every guide is written from a publication: none rests on a point base.
      expect(item.src.length, item.id).toBeGreaterThan(0);
      expect(item.base, item.id).toBeUndefined();
      for (const id of item.src) expect(guideSource(id), `${item.id}: ${id}`).toBeDefined();
      if (item.conf === 'multi') expect(item.src.length, item.id).toBeGreaterThanOrEqual(2);
      for (const choice of item.choices ?? []) {
        expect(choice.opts.length, `${item.id}: ${choice.q}`).toBeGreaterThanOrEqual(2);
        expect(choice.conf, item.id).not.toBe('official');
        for (const id of choice.src) expect(guideSource(id), `${item.id}: ${id}`).toBeDefined();
        if (choice.best) expect(choice.opts.map((option) => option.a)).toContain(choice.best);
        for (const option of choice.opts) expect(option.r.length, `${item.id}: ${option.a}`).toBeGreaterThan(0);
      }
    }
  });

  it('keeps the spoiler-free line free of outcomes', () => {
    for (const item of EVENT_GUIDES) {
      expect(item.intro, item.id).not.toMatch(/\$\s?\d|наград|похища|усыпля|убива/i);
      expect(item.intro, item.id).not.toContain(UNKNOWN_OUTCOME);
    }
  });

  it('keeps codes exactly as published', () => {
    const text = (id: string) => JSON.stringify(EVENT_GUIDES.find((item) => item.id === id));
    expect(text('crab-lab')).toContain('CLEAVES');
    expect(text('crab-lab')).toContain('0072');
    expect(text('crab-lab')).toContain('0212');
    expect(text('marbelle')).toContain('955214');
    expect(text('final-flush')).toContain('00-00-02');
    expect(text('vc-portal')).toContain('U-235 REACTOR2 19-06');
    // The alien keypad code differs per player, so no single code is presented as the answer.
    expect(text('alien-rescue')).toMatch(/У разных игроков он разный/);
  });
});
