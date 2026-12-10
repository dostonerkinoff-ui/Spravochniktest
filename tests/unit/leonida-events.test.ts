import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { UNKNOWN_OUTCOME } from '../../src/companion/guide/event-kit';
import { EVENT_CATEGORIES, EVENT_GUIDES, EVENT_GUIDE_COUNTS, eventGuideFor } from '../../src/companion/guide/events';
import { guideSource } from '../../src/companion/guide/sources';

describe('guides for random events and easter eggs', () => {
  it('is attached only to points the base has, each to one guide, and only to events and easter eggs', () => {
    const file = JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')) as { categories: string[]; points: [string, string, number, number, number, string][] };
    const byId = new Map(file.points.map((point) => [point[0], point]));
    const owners = new Map<string, string>();
    for (const item of EVENT_GUIDES) {
      for (const id of item.points) {
        const point = byId.get(id);
        expect(point, `${item.id}: ${id}`).toBeDefined();
        expect(EVENT_CATEGORIES, `${item.id}: ${id}`).toContain(file.categories[point![2]]);
        expect(owners.has(id), `${id} has two guides`).toBe(false);
        owners.set(id, item.id);
      }
    }
    expect(EVENT_GUIDE_COUNTS.points).toBe(owners.size);
    expect(owners.size).toBe(43);
    expect(EVENT_GUIDES.filter((item) => item.points.length)).toHaveLength(14);
    expect(EVENT_GUIDES).toHaveLength(24);
    // A point's own name says it is the same thing the guide is about.
    const name = (id: string) => byId.get(id)![1];
    expect(eventGuideFor('gvm:easter_egg_hyde_island_manhunt')?.id).toBe('hyde-island');
    for (const id of EVENT_GUIDES.find((item) => item.id === 'vc-portal')!.points) expect(name(id)).toMatch(/^Vice City Portal/);
    for (const id of EVENT_GUIDES.find((item) => item.id === 'ghost-ship')!.points) expect(`${name(id)} ${byId.get(id)![5]}`).toMatch(/Ghost Ship/);
    expect(name(EVENT_GUIDES.find((item) => item.id === 'tower-egg')!.points[0]!)).toBe('Bluegrass Radio Mast');
    // Guides whose place no point names stay unattached rather than being put on a likely one.
    for (const id of ['no-paws-clause', 'cool-dog', 'capri-cops', 'final-flush', 'hollow-earth']) expect(EVENT_GUIDES.find((item) => item.id === id)!.points, id).toEqual([]);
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
