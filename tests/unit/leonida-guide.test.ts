import { describe, expect, it } from 'vitest';
import { CONFIDENCE, GUIDE_COUNTS, buildGuideDocs, isGuideKey } from '../../src/companion/guide';
import { CHEATS, cheatKey } from '../../src/companion/guide/cheats';
import { GLITCHES, GLITCH_BY_ID, PATCH, PATCH_EFFECT, PATCH_LATEST, PATCH_LATEST_EFFECT } from '../../src/companion/guide/glitches';
import { CROSSCHECK, UNREAD } from '../../src/companion/guide/crosscheck';
import { ADDENDA, CHAPTERS, ENDINGS, MISSIONS, MISSION_BY_ID, detailOf, missionKey } from '../../src/companion/guide/missions';
import { SIDE_LINES } from '../../src/companion/guide/side';
import { GUIDE_SOURCES, guideSource } from '../../src/companion/guide/sources';
import { TROPHIES, trophyKey } from '../../src/companion/guide/trophies';
import { FASTEST, VEHICLE_CLASSES } from '../../src/companion/guide/vehicles';
import { UNIQUE_WEAPONS, WEAPONS } from '../../src/companion/guide/weapons';
import { buildIndex, search } from '../../src/companion/search/engine';

/** The same pattern the store uses before writing progress. */
const SAFE_ID = /^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,127}$/;
const unique = <T>(items: T[]) => new Set(items).size === items.length;

describe('guide sources', () => {
  it('marks only Rockstar pages as official', () => {
    const official = GUIDE_SOURCES.filter((source) => source.official);
    expect(official.map((source) => source.id)).toEqual(['rs', 'rs-930']);
    for (const source of official) expect(source.url, source.id).toContain('support.rockstargames.com');
  });

  it('has unique ids and https links', () => {
    expect(unique(GUIDE_SOURCES.map((source) => source.id))).toBe(true);
    for (const source of GUIDE_SOURCES) expect(source.url).toMatch(/^https:\/\//);
  });
});

describe('missions', () => {
  it('lists 91 missions in story order across five chapters', () => {
    expect(MISSIONS).toHaveLength(91);
    expect(MISSIONS.map((item) => item.n)).toEqual(Array.from({ length: 91 }, (_, index) => index + 1));
    for (const chapter of CHAPTERS) expect(MISSIONS.filter((item) => item.ch === chapter.n)).toHaveLength(chapter.count);
    expect(CHAPTERS.map((chapter) => chapter.count)).toEqual([22, 11, 26, 25, 7]);
    // Chapters never interleave.
    expect(MISSIONS.map((item) => item.ch)).toEqual([...MISSIONS.map((item) => item.ch)].sort());
  });

  it('gives every mission a goal, steps, a story note and known sources', () => {
    expect(unique(MISSIONS.map((item) => item.id))).toBe(true);
    for (const item of MISSIONS) {
      expect(missionKey(item.id)).toMatch(SAFE_ID);
      expect(item.goal.length).toBeGreaterThan(8);
      expect(item.how.length).toBeGreaterThan(0);
      expect(item.spoiler.length).toBeGreaterThan(15);
      expect(item.src.length).toBeGreaterThanOrEqual(5);
      for (const id of item.src) expect(guideSource(id), `${item.name}: ${id}`).toBeDefined();
    }
  });

  it('claims checked steps only where two independent step-by-step guides were read', () => {
    // Independent: written from the guide's own playthrough. The Click is a compilation and never counts as a check.
    const independent = (item: (typeof MISSIONS)[number]) => new Set([...item.src.filter((id) => /^(?:zero1-\d|fex-\d|vgc)$/.test(id)).map((id) => id.replace(/-\d$/, '')), ...(item.link ? ['powerpyx'] : [])]).size;
    for (const item of MISSIONS) {
      const guides = independent(item);
      const compiled = item.src.includes('click');
      expect(item.detail, item.name).toBe(guides >= 2 ? 'full' : guides === 1 && compiled ? 'compared' : guides + (compiled ? 1 : 0) >= 1 ? 'single' : 'brief');
      expect(detailOf(item), item.name).toBe(item.detail);
      if (item.link) expect(item.link).toMatch(/^https:\/\/www\.powerpyx\.com\/gta-6-[a-z0-9-]+-walkthrough\/$/);
    }
    // Every mission has steps. After the cross-check of 30 November 2026: 58 checked by two independent guides,
    // 23 compared with a compilation only, 10 still from one guide.
    expect(MISSIONS.filter((item) => item.detail === 'brief')).toHaveLength(0);
    expect(MISSIONS.filter((item) => item.detail === 'full')).toHaveLength(58);
    expect(MISSIONS.filter((item) => item.detail === 'compared')).toHaveLength(23);
    expect(MISSIONS.filter((item) => item.detail === 'single')).toHaveLength(10);
    expect(MISSIONS.filter((item) => item.link)).toHaveLength(43);
    for (const item of MISSIONS.filter((mission) => mission.ch <= 2 && mission.detail === 'full')) expect(item.how.length, item.name).toBeGreaterThanOrEqual(2);
  });

  it('records what the comparison with second guides found', () => {
    const ids = new Set(MISSIONS.map((item) => item.id));
    for (const [id, checks] of Object.entries(CROSSCHECK)) {
      expect(ids.has(id), id).toBe(true);
      for (const check of checks) {
        // VGC plays the game itself; The Click compiles, so its agreement is not a check.
        expect(check.independent, id).toBe(check.by === 'vgc');
        expect(check.url, id).toMatch(check.by === 'vgc' ? /^https:\/\/www\.videogameschronicle\.com\/guide\/gta-6-[a-z0-9-]+\/$/ : /^https:\/\/www\.theclick\.gg\/gta-6-[a-z0-9-]+-walkthrough\/$/);
        for (const line of [...(check.how ?? []), ...(check.tips ?? []), ...(check.differs ?? [])]) expect(line.length, `${id}: ${line}`).toBeGreaterThan(15);
      }
    }
    for (const id of Object.keys(UNREAD)) {
      expect(ids.has(id), id).toBe(true);
      expect(CROSSCHECK[id], id).toBeUndefined();
      expect(MISSION_BY_ID.get(id)!.detail, id).toBe('single');
    }
    // A compared mission always names the compilation it was compared with.
    for (const item of MISSIONS.filter((mission) => mission.detail === 'compared')) expect(item.checks?.some((check) => !check.independent), item.name).toBe(true);
    // Disagreements keep both versions and name the guides.
    const differing = MISSIONS.filter((item) => item.differs?.length);
    expect(differing.length).toBeGreaterThanOrEqual(8);
    for (const item of differing) for (const line of item.differs!) expect(line, item.name).toMatch(/PowerPyx|VGC|The Click|руководств/);

    // Two steps that this app had wrong, which the comparison caught: both guides agree on them.
    const zero = MISSION_BY_ID.get('starting-from-zero')!;
    expect(zero.how.join(' ')).toMatch(/Андреа.*жёсткий диск/);
    expect(zero.how.join(' ')).toMatch(/статуэтку в Big House Storage/);
    expect(MISSION_BY_ID.get('protective-custody')!.how.join(' ')).toContain('в полицейском фургоне');
    expect(MISSION_BY_ID.get('another-life')!.how.join(' ')).toContain('Томаса');
    // A mission that had only its first part described now has all three.
    expect(MISSION_BY_ID.get('dubious-provenance')!.how.filter((line) => line.startsWith('Часть'))).toHaveLength(3);
  });

  it('describes every choice with outcomes, a confirmation level and sources', () => {
    const choices = MISSIONS.flatMap((item) => (item.choices ?? []).map((choice) => ({ mission: item.name, choice })));
    expect(choices.length).toBeGreaterThanOrEqual(25);
    for (const { mission, choice } of choices) {
      expect(choice.opts.length, mission).toBeGreaterThan(0);
      for (const option of choice.opts) expect(option.r.length, mission).toBeGreaterThan(5);
      expect(CONFIDENCE[choice.conf]).toBeDefined();
      expect(choice.conf).not.toBe('official');
      for (const id of choice.src) expect(guideSource(id), `${mission}: ${id}`).toBeDefined();
      if (choice.best) expect(choice.opts.map((option) => option.a), mission).toContain(choice.best);
    }
  });

  it('links missions only to bugs that exist', () => {
    for (const item of MISSIONS) for (const id of item.bugs ?? []) expect(GLITCH_BY_ID.get(id), `${item.name}: ${id}`).toBeDefined();
  });

  it('marks the points of no return', () => {
    // Three close a chapter; Protective Custody is the commitment before the finale. For chapter 4 the guides
    // disagree: some name VCIA Takedown, VGC and The Click name Sunset, so both carry the mark and say so.
    expect(MISSIONS.filter((item) => item.noReturn).map((item) => item.name)).toEqual(['Tourist Trap', 'Checking Out', 'VCIA Takedown', 'Sunset', 'Protective Custody']);
    expect(MISSION_BY_ID.get('vcia-takedown')!.tips!.join(' ')).toContain('Sunset');
    expect(MISSION_BY_ID.get('sunset')!.tips!.join(' ')).toContain('Точка невозврата');
  });

  it('adds later notes without dropping what a mission already said', () => {
    const heist = MISSIONS.find((item) => item.name === 'The Cartel Heist')!;
    expect(heist.reward).toContain('$150 000');
    expect(heist.tips!.length).toBeGreaterThanOrEqual(6);
    expect(heist.src).toContain('atlas-heists');
    for (const name of Object.keys(ADDENDA)) expect(MISSIONS.some((item) => item.name === name), name).toBe(true);
    for (const item of MISSIONS) for (const id of item.src) expect(guideSource(id), `${item.name}: ${id}`).toBeDefined();
  });

  it('lists the story tasks that longer guides put between the missions', () => {
    const names = new Set(MISSIONS.map((item) => item.name.replace(/[’']/g, '')));
    for (const chapter of CHAPTERS) {
      expect(chapter.between.length, `chapter ${chapter.n}`).toBeGreaterThan(0);
      expect(chapter.counts).toMatch(/KeenGamer/);
      const own = new Set(chapter.between.map((item) => item.name));
      for (const item of chapter.between) {
        // Every entry hangs on a mission of the short list or on the entry before it.
        expect(names.has(item.after.replace(/[’']/g, '')) || own.has(item.after), `${item.name} after ${item.after}`).toBe(true);
        // An in-between task is not listed among the optional ones as well.
        expect(chapter.optional.includes(item.name), item.name).toBe(false);
        expect(names.has(item.name.replace(/[’']/g, '')), item.name).toBe(false);
      }
      for (const name of Object.keys(chapter.notes ?? {})) expect(chapter.optional.includes(name), `${chapter.n}: ${name}`).toBe(true);
      for (const name of chapter.missable) expect(chapter.optional.includes(name), `${chapter.n}: ${name}`).toBe(true);
    }
    const four = CHAPTERS[3]!;
    expect(four.between.map((item) => item.name)).toContain('Blood Sweat and Gear');
    expect(four.missable).toContain('Bad Driver!');
  });

  it('names trophies that are in the trophy list', () => {
    const names = new Set(TROPHIES.map((item) => item.name));
    for (const item of MISSIONS) if (item.trophy) expect(names.has(item.trophy), item.trophy).toBe(true);
  });

  it('has one best ending and both routes', () => {
    expect(ENDINGS).toHaveLength(8);
    expect(ENDINGS.filter((item) => item.tone === 'best')).toHaveLength(1);
    expect(new Set(ENDINGS.map((item) => item.route))).toEqual(new Set(['bridge', 'tower']));
  });
});

describe('side missions', () => {
  it('lists the questlines without inventing locations', () => {
    expect(new Set(SIDE_LINES.map((line) => line.id)).size).toBe(SIDE_LINES.length);
    expect(SIDE_LINES.reduce((sum, line) => sum + line.missions.length, 0)).toBe(71);
    expect(SIDE_LINES.filter((line) => line.counts === 'yes').map((line) => line.who).sort()).toEqual(['Alvan', 'Dr. Merle', 'Freddie', 'Kirk', 'Kyle', 'Papa Audacity', 'Pilot Pete', 'Yago']);
    const trophies = new Set(TROPHIES.map((item) => item.name));
    for (const line of SIDE_LINES) if (line.trophy) expect(trophies.has(line.trophy), line.trophy).toBe(true);
  });
});

describe('trophies', () => {
  it('matches the published grade split and the 1000G total', () => {
    expect(TROPHIES).toHaveLength(55);
    const count = (grade: string) => TROPHIES.filter((item) => item.grade === grade).length;
    expect([count('platinum'), count('gold'), count('silver'), count('bronze')]).toEqual([1, 2, 6, 46]);
    expect(TROPHIES.reduce((sum, item) => sum + item.g, 0)).toBe(1000);
    expect(unique(TROPHIES.map((item) => item.id))).toBe(true);
    for (const item of TROPHIES) expect(trophyKey(item.id)).toMatch(SAFE_ID);
  });
});

describe('cheats', () => {
  it('lists 61 cheats in the published categories', () => {
    expect(CHEATS).toHaveLength(61);
    const count = (cat: string) => CHEATS.filter((item) => item.cat === cat).length;
    expect([count('player'), count('combat'), count('vehicle'), count('world'), count('filter')]).toEqual([10, 11, 21, 3, 16]);
    expect(unique(CHEATS.map((item) => item.id))).toBe(true);
    for (const item of CHEATS) expect(cheatKey(item.id)).toMatch(SAFE_ID);
  });

  it('has a distinct D-pad input for every cheat', () => {
    for (const item of CHEATS) expect(item.code, item.name).toMatch(/^[UDLR]{7,10}$/);
    expect(unique(CHEATS.map((item) => item.code))).toBe(true);
  });

  it('labels as confirmed only the inputs several outlets publish', () => {
    expect(CHEATS.filter((item) => item.conf === 'multi')).toHaveLength(17);
    expect(CHEATS.filter((item) => item.conf === 'disputed').map((item) => item.name)).toEqual(['Cycle Weather']);
    expect(CHEATS.find((item) => item.name === '$250,000')!.code).toBe('URDLULDR');
  });
});

describe('weapons and vehicles', () => {
  it('lists 53 guns with stats on the 0 to 10 scale', () => {
    expect(WEAPONS).toHaveLength(53);
    expect(unique(WEAPONS.map((item) => item.id))).toBe(true);
    for (const item of WEAPONS) {
      for (const value of [item.dmg, item.acc, item.hnd, item.rng]) {
        expect(value).toBeGreaterThan(0);
        expect(value).toBeLessThanOrEqual(10);
      }
      expect(item.mag).toBeGreaterThan(0);
      if (item.price !== null) expect(item.price).toBeGreaterThan(0);
    }
  });

  it('keeps unique variants with a stated way to get them', () => {
    expect(UNIQUE_WEAPONS.length).toBeGreaterThan(100);
    expect(unique(UNIQUE_WEAPONS.map((item) => item.name))).toBe(true);
    for (const item of UNIQUE_WEAPONS) expect(item.how.length, item.name).toBeGreaterThan(8);
  });

  it('ranks the fastest cars by speed', () => {
    expect(FASTEST).toHaveLength(20);
    const speeds = FASTEST.map((item) => item.speed);
    expect(speeds).toEqual([...speeds].sort((a, b) => b - a));
    expect(GUIDE_COUNTS.vehicles).toBeGreaterThan(250);
    for (const group of VEHICLE_CLASSES) expect(unique(group.list), group.id).toBe(true);
  });
});

describe('advice before a mission', () => {
  const withPrep = MISSIONS.filter((mission) => mission.prep);
  const prepOf = (id: string) => MISSIONS.find((mission) => mission.id === id)!.prep!;

  it('covers the whole story, is sourced, labelled and says it was not tried in the game', () => {
    expect(withPrep.map((mission) => mission.id)).toEqual([
      'prologue', 'gone-fishing', 'pipework', 'coming-home', 'clear-skies', 'day-release', 'don-gone', 'tourist-trap',
      'just-moved-in', 'slam-dunk', 'checking-out',
      'dubious-provenance', 'the-missing-link', 'safe-word', 'bricked-up', 'the-cartel-heist',
      'ocean-beach', 'party-hard', 'making-gainz', 'power-play', 'vcia-takedown', 'sunset', 'starting-from-zero',
      'protective-custody', 'the-end-of-the-road',
    ]);
    // Every chapter has some, and every mission that closes a chapter has it.
    expect(new Set(withPrep.map((mission) => mission.ch)).size).toBe(5);
    for (const id of ['tourist-trap', 'checking-out', 'the-cartel-heist', 'sunset', 'protective-custody']) expect(prepOf(id).items[0] + prepOf(id).items.join(' '), id).toContain('ручное сохранение');
    for (const mission of withPrep) {
      const prep = mission.prep!;
      expect(prep.items.length, mission.id).toBeGreaterThan(0);
      expect(prep.src.length, mission.id).toBeGreaterThan(0);
      for (const id of prep.src) expect(guideSource(id), `${mission.id}: ${id}`).toBeDefined();
      if (prep.conf === 'multi') expect(prep.src.length, mission.id).toBeGreaterThan(1);
      expect(prep.conf, mission.id).not.toBe('official');
      expect(prep.note, mission.id).toContain('Сами мы это в игре не проверяли');
    }
  });

  it('keeps both versions where the guides disagree', () => {
    const home = prepOf('coming-home');
    expect(home.items.join(' ')).toContain('Fix Steps, Fix Leaky Roof, Fix Railing, Fix Wall, Paint Wall');
    expect(home.items.join(' ')).toContain('розы $25');
    expect(home.note).toContain('Всё это необязательно');
    expect(home.note).toContain('Zero1 и Game Checklists пишут');
    expect(home.note).toContain('Alucare');
    // A page known only from a search summary is named as such.
    expect(home.note).toContain('только по краткому описанию в поиске');
    // The pistol's name, the watch, the meditation and the motel cards: neither version is dropped.
    expect(prepOf('the-missing-link').note).toMatch(/Monty’s 1992.*Monty’s 1922/);
    expect(prepOf('dubious-provenance').note).toMatch(/Crowex Chronograph.*Crowex Octane/);
    expect(prepOf('tourist-trap').note).toContain('для него она не засчитывается');
    expect(prepOf('checking-out').note).toContain('встречаются и в других местах');
    expect(prepOf('party-hard').conf).toBe('disputed');
    // What rests on one player's report or on a site that says it was written by AI is labelled so.
    expect(prepOf('clear-skies').conf).toBe('community');
    expect(prepOf('clear-skies').note).toContain('со слов одного игрока');
    expect(prepOf('sunset').note).toContain('составлена ИИ по чужим источникам');
  });
});

describe('bugs and glitches', () => {
  it('has unique ids and known sources', () => {
    expect(unique(GLITCHES.map((item) => item.id))).toBe(true);
    for (const item of GLITCHES) {
      expect(item.src.length, item.id).toBeGreaterThan(0);
      for (const id of item.src) expect(guideSource(id), `${item.id}: ${id}`).toBeDefined();
    }
  });

  it('calls official only what was read on Rockstar\'s page, and fixed only what Rockstar\'s notes list', () => {
    const official = GLITCHES.filter((item) => item.conf === 'official');
    expect(official).toHaveLength(15);
    for (const item of official) {
      expect(item.state).toBe('fixed');
      // The notes of 8 December were read on Rockstar's page for build 930.087.001; the seven older rows on the launch notes.
      const latest = item.id.startsWith('p4-');
      expect(item.src, item.id).toContain(latest ? 'rs-930' : 'rs');
      expect(item.version, item.id).toBe(latest ? '01.003.001' : '01.002.002');
    }
    expect(official.filter((item) => item.id.startsWith('p4-'))).toHaveLength(8);
    // The notes for 01.003.000 were read as outlets reproduce them, not on Rockstar's page:
    // those rows cite at least two such outlets and are not labelled official.
    const notes = ['gr-103', 'ig-103', 'meow-103'];
    const fixed = GLITCHES.filter((item) => item.state === 'fixed' && item.conf !== 'official');
    expect(fixed.filter((item) => item.id.startsWith('p3-'))).toHaveLength(16);
    expect(fixed.filter((item) => !item.id.startsWith('p3-')).map((item) => item.id).sort()).toEqual(['first-person', 'phone-clip', 'traffic-vanish', 'xbox-60']);
    // The notes of 8 December were read the same way, from two outlets that agree.
    const latestNotes = ['gr-1031', 'pd-1031'];
    for (const item of fixed) {
      expect(item.conf, item.id).toBe('multi');
      const latest = item.version === '01.003.001';
      expect(['01.003.000', '01.003.001'], item.id).toContain(item.version);
      expect(item.src.filter((id) => (latest ? latestNotes : notes).includes(id)).length, item.id).toBeGreaterThanOrEqual(2);
    }
    for (const item of GLITCHES) {
      if (item.src.includes('rs') && item.conf !== 'official') expect(item.src.length, item.id).toBeGreaterThan(1);
    }
  });

  it('marks as possibly fixed only what the notes do not name, and says so', () => {
    const likely = GLITCHES.filter((item) => item.state === 'likely');
    expect(likely.map((item) => item.id).sort()).toEqual([...PATCH_EFFECT.likely, ...PATCH_LATEST_EFFECT.likely].sort());
    for (const item of likely) {
      const latest = PATCH_LATEST_EFFECT.likely.includes(item.id);
      expect(item.version, item.id).toBe(latest ? '01.003.001' : '01.003.000');
      expect(item.note, item.id).toMatch(/список Rockstar не называет|никто не сообщал/);
      expect(item.src, item.id).toContain(latest ? 'gr-1031' : 'gr-103');
    }
    // A fix for a different mission is not passed off as a fix for this one.
    expect(GLITCH_BY_ID.get('jason-grey')!.note).toContain('после другой миссии, Missing Tourists');
    // Every id in the summary on top of the page exists, and "fixed" there is fixed in the list.
    for (const id of [...PATCH_EFFECT.fixed, ...PATCH_EFFECT.likely, ...PATCH_EFFECT.still]) expect(GLITCH_BY_ID.get(id), id).toBeDefined();
    for (const id of PATCH_EFFECT.fixed) expect(GLITCH_BY_ID.get(id)!.state, id).toBe('fixed');
    for (const id of PATCH_EFFECT.still) expect(GLITCH_BY_ID.get(id)!.state, id).toBe('works');
    expect(PATCH.version).toBe('01.003.000');
    expect(PATCH.fixes).toBe(117);
    // The update of 8 December: what its notes fix is "fixed"; what only the press reports is "closed".
    expect(PATCH_LATEST.version).toBe('01.003.001');
    for (const id of PATCH_LATEST_EFFECT.fixed) expect(GLITCH_BY_ID.get(id)!.state, id).toBe('fixed');
    for (const id of PATCH_LATEST_EFFECT.closed) expect(GLITCH_BY_ID.get(id)!.state, id).toBe('closed');
    for (const id of PATCH_LATEST_EFFECT.after) expect(GLITCH_BY_ID.get(id)!.state, id).toBe('works');
    expect(GLITCH_BY_ID.get('stash-bag')!.note).toContain('не «исправлено Rockstar»');
    // The stash bag glitch is not in the notes: only an unrelated fix is, and the row says so.
    expect(GLITCH_BY_ID.get('stash-bag')!.note).toContain('этого способа нет');
    expect(GLITCH_BY_ID.get('p3-dye')!.note).toContain('Это не глитч с ростом цены сумки');
    // Where reports about the warehouse disagree, both sides stay, and unopened pages are named as such.
    expect(GLITCH_BY_ID.get('apollo')!.note).toContain('Сообщения расходятся');
    expect(GLITCH_BY_ID.get('apollo')!.note).toContain('открыть не удалось');
  });

  it('records the stash bag and car copy glitches as press reports, with their caveats', () => {
    const bag = GLITCH_BY_ID.get('stash-bag')!;
    const copy = GLITCH_BY_ID.get('car-dupe-garage')!;
    const van = GLITCH_BY_ID.get('car-dupe-burrito')!;
    expect(bag.version).toBe('01.003.001');
    expect(copy.version).toBe('01.003.000');
    // One outlet says the copy still works after the December 8 update; the row names it and says it stands alone.
    expect(copy.note).toContain('Power Up Gaming');
    expect(copy.note).toContain('других подтверждений мы не нашли');
    // The trick found after that update: two outlets, the same steps, and every caveat they give.
    const handover = GLITCH_BY_ID.get('bag-handover')!;
    expect(handover).toMatchObject({ type: 'money', state: 'works', conf: 'multi', version: '01.003.001' });
    expect(handover.src).toEqual(['gg-handover', 'cl-handover']);
    expect(handover.how!.length).toBeGreaterThan(5);
    expect(handover.note).toContain('Сами мы его не проверяли');
    expect(handover.note).toContain('Сохранитесь в отдельный слот');
    // A claim about a third outlet that was not read is said to be second-hand.
    expect(handover.note).toContain('саму заметку GamesRadar+ мы не читали');
    for (const item of [bag, copy]) {
      expect(item.conf, item.id).toBe('multi');
      expect(item.note, item.id).toContain('Сами мы способ не проверяли');
      expect(item.note, item.id).toMatch(/[Сс]охранитесь в отдельный слот/);
      expect(item.how!.length, item.id).toBeGreaterThan(4);
    }
    // Where the outlets disagree, both versions are kept.
    expect(bag.note).toContain('удваивается');
    expect(bag.note).toContain('прибавляется исходная цена');
    expect(bag.note).toContain('часть игроков сообщает об исправлении');
    // Steps taken from search summaries only are said to be so.
    expect(copy.note).toContain('открыть не удалось');
    expect(van.conf).toBe('community');
    expect(van.state).toBe('mixed');
    // A trick the press says has stopped working is not called fixed by Rockstar.
    expect(GLITCH_BY_ID.get('apollo')!.state).toBe('closed');
    expect(GLITCH_BY_ID.get('apollo')!.note).toContain('не «исправлено Rockstar»');
  });

  it('never presents a player report as confirmed', () => {
    for (const item of GLITCHES.filter((glitch) => glitch.src.length === 1 && glitch.src[0] === 'meow')) expect(item.conf, item.id).toBe('community');
    for (const item of GLITCHES.filter((glitch) => glitch.conf === 'multi')) expect(item.src.length, item.id).toBeGreaterThan(1);
  });
});

describe('guide search and progress keys', () => {
  const docs = buildGuideDocs();
  const index = buildIndex(docs);
  const top = (query: string) => search(index, query, 5)[0]?.doc;

  it('finds missions, cheats, weapons, cars and glitches', () => {
    expect(top('hey arnold')?.ref).toBe('hey-arnold');
    expect(top('Hey Arnlod')?.ref).toBe('hey-arnold');
    expect(top('чит коды')?.ref).toBe('page:cheats');
    expect(top('Kalinga')?.ref).toMatch(/^(weapon|unique):/);
    expect(search(index, 'thrax', 5).map((hit) => hit.doc.title)).toContain('Andrew Node’s Thrax');
    expect(search(index, 'Apollo Aggregates', 5).map((hit) => hit.doc.ref)).toContain('glitch:apollo');
    // Secrets are found by name and by their spoiler-free line; steps and outcomes are not in the index.
    expect(search(index, 'Backrooms', 5).map((hit) => hit.doc.ref)).toContain('secret:mushroom-trip');
    expect(search(index, 'Killer Karen', 5).map((hit) => hit.doc.ref)).toContain('secret:killer-karen');
    expect(search(index, 'перцовым баллончиком', 5).map((hit) => hit.doc.ref)).not.toContain('secret:killer-karen');
    expect(top('трофеи')?.ref).toBe('page:trophies');
    expect(top('концовки')?.ref).toBe('page:endings');
  });

  it('keeps story text and hidden trophy conditions out of the index', () => {
    const text = docs.map((doc) => doc.fields.map(([, value]) => value).join(' ')).join('\n');
    for (const item of MISSIONS) expect(text.includes(item.spoiler), item.name).toBe(false);
    for (const item of TROPHIES.filter((trophy) => trophy.hidden)) expect(text.includes(item.how), item.name).toBe(false);
  });

  it('tells guide progress apart from map places', () => {
    expect(isGuideKey(missionKey('prologue'))).toBe(true);
    expect(isGuideKey(trophyKey('trust'))).toBe(true);
    expect(isGuideKey(cheatKey('drunk'))).toBe(true);
    expect(isGuideKey('leonida:123')).toBe(false);
    expect(isGuideKey('gtadb:abc')).toBe(false);
  });
});
