import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CODE_RULES, EXTRA_CODES, ROBBERY_STEPS, codeEntries, codeInfo, orphanFacts, type CodePlace } from '../../src/companion/guide/codes';
import { readCodes } from '../../src/companion/guide/codes-read';
import { MISSIONS } from '../../src/companion/guide/missions';
import { guideSource } from '../../src/companion/guide/sources';

const base = JSON.parse(readFileSync('public/data/leonida/points.v1.json', 'utf8')) as {
  categories: (string | { id: string })[];
  points: [string, string, number, number, number, string | null][];
};
const category = (index: number) => {
  const item = base.categories[index]!;
  return typeof item === 'string' ? item : item.id;
};
const places: CodePlace[] = base.points.map((point) => ({ id: point[0], title: point[1], description: point[5], kind: category(point[2]) }));
const byId = new Map(places.map((place) => [place.id, place]));
const info = (id: string) => codeInfo(byId.get(id)!)!;
const codes = (id: string) => info(id).values.map((item) => item.value);

describe('reading codes out of the base wording', () => {
  const read = (text: string, title = 'Safe', kind = 'safe') => readCodes(title, text, kind);

  it('takes a stated code and tells a player report from it', () => {
    expect(read('Code: 6823').values).toEqual([{ value: '6823', kind: 'safe', reported: false }]);
    expect(read('A member reports the code 1122.').values).toEqual([{ value: '1122', kind: 'safe', reported: true }]);
    expect(read('Code: 3340 (a member reports 3398). Another member reports 0026.').values.map((item) => [item.value, item.reported])).toEqual([
      ['3340', false],
      ['3398', true],
      ['0026', true],
    ]);
    expect(read('It is on a note next to the laptop (3260 for one member, 6028 for another).').values.every((item) => item.reported)).toBe(true);
    expect(read('Code: 1237. The code seems to differ between players: members also report 1337 and 8187.').values.map((item) => item.reported)).toEqual([false, true, true]);
  });

  it('keeps money, years and room numbers out', () => {
    expect(read('Small safe with about $458 in the office. The code changes every game.').values).toEqual([]);
    expect(read('A safe with $9,000 in it.', 'Safe ($9,000)').values).toEqual([]);
    expect(readCodes('Piano', 'Play the piano and it plays the themes for Vice City (2002), then GTA IV (2008).', 'easter-egg').values).toEqual([]);
    expect(readCodes('Kitty Litter Lab', 'The lab is apartment 103: the white door on the second floor.', 'kitty-litter-lab').values).toEqual([]);
  });

  it('tells doors, safes and passwords apart', () => {
    expect(readCodes('Kalinga', 'In the safe.; Door code: 789987; Code: 031462', 'unique-weapon').values).toEqual([
      { value: '789987', kind: 'door', reported: false },
      { value: '031462', kind: 'safe', reported: false },
    ]);
    expect(readCodes('Lockup', 'Keypad code 1999 (the number on the billboard to the right).', 'kitty-litter-lab').values[0]).toMatchObject({ value: '1999', kind: 'door' });
    expect(readCodes('Card', 'A member reports it is inside a safe in the garage (code 02605).', 'card').values[0]).toMatchObject({ value: '02605', kind: 'safe', reported: true });
    expect(readCodes('Garage', 'The laptop password in the apartment is "MuffinsQueen15"; the messages give the garage keycode 92665.', 'garage').values).toEqual([
      { value: 'MuffinsQueen15', kind: 'computer', reported: false },
      { value: '92665', kind: 'door', reported: false },
    ]);
    expect(readCodes('Puzzle', 'Use the last word as the computer password.', 'easter-egg').values).toEqual([]);
  });

  it('reads the flags: pool, changing, find on site, no code', () => {
    expect(read('The code is one of: 6749, 8256, 1561.')).toMatchObject({ pool: true, find: false });
    expect(read('The code is one of: 6749, 8256, 1561.').values).toHaveLength(3);
    expect(read('Bank safes get a new code every game, so look for a note nearby.').varies).toBe(true);
    expect(read('It needs a code that is set in the game: look for it nearby.').find).toBe(true);
    expect(read('No code needed.').none).toBe(true);
  });
});

describe('codes of the map points', () => {
  it('has a record for every checked point and a known source for every claim', () => {
    expect(orphanFacts(new Set(places.map((place) => place.id)))).toEqual([]);
    for (const entry of codeEntries(places)) {
      for (const id of entry.info.src) expect(guideSource(id), `${entry.id}: ${id}`).toBeDefined();
      if (entry.info.mission) expect(MISSIONS.some((mission) => mission.name === entry.info.mission), entry.id).toBe(true);
      if (entry.info.conf === 'multi') expect(entry.info.src.length, entry.id).toBeGreaterThan(0);
      for (const item of entry.info.values) expect(item.value, entry.id).toMatch(/^(?:\d{4,8}|\d{2}-\d{2}-\d{2}|[A-Z][A-Za-z0-9]{3,})$/);
    }
    for (const rule of CODE_RULES) for (const id of rule.src) expect(guideSource(id), id).toBeDefined();
    expect(ROBBERY_STEPS.length).toBeGreaterThanOrEqual(4);
  });

  it('gives the fixed codes several guides agree on', () => {
    expect(codes('safe-006')).toEqual(['6823']);
    expect(codes('safe-009')).toEqual(['6969']);
    expect(codes('safe-015')).toEqual(['0300']);
    expect(codes('safe-036')).toEqual(['7777']);
    expect(info('safe-006')).toMatchObject({ status: 'known', conf: 'multi' });
    expect(info('fence-005')).toMatchObject({ status: 'known', mission: 'Lab Fees' });
    expect(info('fence-005').values).toEqual([{ value: '7700', kind: 'door' }]);
    expect(codes('garage-016')).toEqual(['92665', 'MuffinsQueen15']);
    expect(codes('weapon-spawn-050')).toEqual(['789987', '031462']);
  });

  it('shows every version when sources differ and never picks one silently', () => {
    expect(info('safe-035')).toMatchObject({ status: 'disputed', conf: 'disputed' });
    expect(codes('safe-035')).toEqual(['1886', '1887']);
    expect(codes('safe-026')).toEqual(['1122', '1965']);
    // Two values in the base for one lock are a disagreement too.
    expect(info('safe-080')).toMatchObject({ status: 'disputed' });
    expect(codes('safe-080')).toEqual(['7448', '4138', '7832']);
    expect(info('safe-080').values.map((item) => item.note)).toEqual(['база карты', 'сообщение игрока', 'сообщение игрока']);
  });

  it('marks robbery safes as changing and keeps reported values as examples only', () => {
    const avery = info('safe-108');
    expect(avery).toMatchObject({ status: 'random', robbery: true });
    expect(avery.values.every((item) => item.reported)).toBe(true);
    expect(info('safe-106')).toMatchObject({ status: 'random', robbery: true });
    // A pawn shop without any published code still explains how to get one.
    const pawn = places.find((place) => place.kind === 'smash-n-grab' && place.title === 'Hamlet Pawn')!;
    expect(codeInfo(pawn)).toMatchObject({ status: 'random', robbery: true, values: [] });
    // The three shops of Yasmani's job are the exception, and say so.
    expect(codes('smash-n-grab-027')).toEqual(['1680']);
    expect(info('smash-n-grab-027').note).toContain('каждый раз новый');
  });

  it('separates safes with no code, with a code to find, and with no data', () => {
    const entries = codeEntries(places);
    const count = (status: string) => entries.filter((entry) => entry.info.status === status).length;
    expect(count('none')).toBeGreaterThan(100);
    expect(count('find')).toBeGreaterThan(25);
    expect(count('unknown')).toBeGreaterThan(50);
    expect(count('known') + count('disputed') + count('pool')).toBeGreaterThan(80);
    // Ordinary places have no lock at all.
    expect(codeInfo(places.find((place) => place.kind === 'atm')!)).toBeNull();
    // Shops that only follow the general rule are not listed one by one.
    expect(entries.some((entry) => entry.place?.kind === 'convenience-store')).toBe(false);
  });

  it('lists codes for places the base does not have', () => {
    expect(EXTRA_CODES.map((item) => item.id)).toEqual(['moonstone', 'raul-garage', 'sundown-airfield']);
    const moonstone = EXTRA_CODES[0]!;
    expect(moonstone.info.values).toEqual([{ value: '0420', kind: 'door' }]);
    expect(codeEntries(places).some((entry) => entry.id === 'code-moonstone')).toBe(true);
  });
});
