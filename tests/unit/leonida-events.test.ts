import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { UNKNOWN_OUTCOME } from '../../src/companion/guide/event-kit';
import { EVENT_CATEGORIES, EVENT_GUIDES, EVENT_GUIDE_COUNTS, eventGuideFor } from '../../src/companion/guide/events';
import { guideSource } from '../../src/companion/guide/sources';

interface Base {
  categories: string[];
  points: [id: string, name: string, category: number, x: number, y: number, description: string | null][];
}

const base = JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')) as Base;
const byId = new Map(base.points.map((point) => [point[0], point]));

describe('guides for random events and easter eggs', () => {
  it('attaches every guide to real points of the right categories, each point once', () => {
    const seen = new Set<string>();
    for (const item of EVENT_GUIDES) {
      expect(item.points.length, item.id).toBeGreaterThan(0);
      for (const id of item.points) {
        const point = byId.get(id);
        expect(point, `${item.id}: ${id}`).toBeDefined();
        expect(EVENT_CATEGORIES, `${item.id}: ${id}`).toContain(base.categories[point![2]]);
        expect(seen.has(id), `${id} is in two guides`).toBe(false);
        seen.add(id);
        expect(eventGuideFor(id)).toBe(item);
      }
    }
    expect(seen.size).toBe(EVENT_GUIDE_COUNTS.points);
    expect(new Set(EVENT_GUIDES.map((item) => item.id)).size).toBe(EVENT_GUIDES.length);
  });

  it('covers most event points and leaves the rest without invented steps', () => {
    const events = base.points.filter((point) => EVENT_CATEGORIES.includes(base.categories[point[2]]!));
    expect(events.length).toBe(633);
    expect(EVENT_GUIDE_COUNTS.points).toBeGreaterThanOrEqual(390);
    expect(eventGuideFor('random-event-091')).toBeUndefined();
    expect(eventGuideFor('atm-001')).toBeUndefined();
  });

  it('never claims more than its sources say', () => {
    for (const item of EVENT_GUIDES) {
      expect(item.how.length, item.id).toBeGreaterThan(0);
      expect(item.intro.length, item.id).toBeGreaterThan(10);
      expect(item.conf, item.id).not.toBe('official');
      for (const id of item.src) expect(guideSource(id), `${item.id}: ${id}`).toBeDefined();
      // A record with no publication behind it rests on player reports and must say so.
      if (!item.src.length) {
        expect(item.conf, item.id).toBe('community');
        expect(item.base, item.id).toBe(true);
      }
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
