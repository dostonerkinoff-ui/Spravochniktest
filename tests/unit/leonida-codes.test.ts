import { describe, expect, it } from 'vitest';
import { CODE_RULES, EXTRA_CODES, ROBBERY_STEPS, codeEntries, codeInfo, orphanFacts, type CodePlace } from '../../src/companion/guide/codes';
import { readCodes } from '../../src/companion/guide/codes-read';
import { MISSIONS } from '../../src/companion/guide/missions';
import { guideSource } from '../../src/companion/guide/sources';
import { SAMPLE_RECORDS } from '../fixtures/sample-base';

// Invented records and wording: the sentences below only have the shapes the reader understands.
const places: CodePlace[] = SAMPLE_RECORDS.map((record) => ({ id: record.id, title: record.name, description: record.description ?? '', kind: record.category }));
const byId = new Map(places.map((place) => [place.id, place]));
const info = (id: string) => codeInfo(byId.get(id)!)!;

describe('reading codes out of the wording of a base', () => {
  const read = (text: string, title = 'Safe', kind = 'safe') => readCodes(title, text, kind);

  it('takes a stated code and tells a player report from it', () => {
    expect(read('Code: 4821').values).toEqual([{ value: '4821', kind: 'safe', reported: false }]);
    expect(read('A member reports the code 5512.').values).toEqual([{ value: '5512', kind: 'safe', reported: true }]);
    expect(read('Code: 1010 (a member reports 2020). Another member reports 0303.').values.map((item) => [item.value, item.reported])).toEqual([
      ['1010', false],
      ['2020', true],
      ['0303', true],
    ]);
    expect(read('It is on a note by the desk (4040 for one member, 5050 for another).').values.every((item) => item.reported)).toBe(true);
    expect(read('Code: 6060. The code seems to differ between players: members also report 7070 and 8080.').values.map((item) => item.reported)).toEqual([false, true, true]);
  });

  it('keeps money, years and room numbers out', () => {
    expect(read('Small safe with about $700 in the back room. The code changes every game.').values).toEqual([]);
    expect(read('A safe with $9,000 in it.', 'Safe ($9,000)').values).toEqual([]);
    expect(readCodes('Jukebox', 'It plays a song from an older game (2002), then a newer one (2008).', 'easter-egg').values).toEqual([]);
    expect(readCodes('Workshop', 'The workshop is unit 103: the grey door on the second floor.', 'kitty-litter-lab').values).toEqual([]);
  });

  it('tells doors, safes and passwords apart', () => {
    expect(readCodes('Sample gun', 'In the safe.; Door code: 123321; Code: 045612', 'unique-weapon').values).toEqual([
      { value: '123321', kind: 'door', reported: false },
      { value: '045612', kind: 'safe', reported: false },
    ]);
    expect(readCodes('Lockup', 'Keypad code 1777 (the number on the sign to the right).', 'kitty-litter-lab').values[0]).toMatchObject({ value: '1777', kind: 'door' });
    expect(readCodes('Card', 'A member reports it is inside a safe in the garage (code 01234).', 'card').values[0]).toMatchObject({ value: '01234', kind: 'safe', reported: true });
    expect(readCodes('Garage', 'The laptop password in the flat is "SampleWord42"; the messages give the garage keycode 55667.', 'garage').values).toEqual([
      { value: 'SampleWord42', kind: 'computer', reported: false },
      { value: '55667', kind: 'door', reported: false },
    ]);
    expect(readCodes('Puzzle', 'Use the last word as the computer password.', 'easter-egg').values).toEqual([]);
  });

  it('reads the flags: pool, changing, find on site, no code', () => {
    expect(read('The code is one of: 1111, 2222, 3333.')).toMatchObject({ pool: true, find: false });
    expect(read('The code is one of: 1111, 2222, 3333.').values).toHaveLength(3);
    expect(read('Bank safes get a new code every game, so look for a note nearby.').varies).toBe(true);
    expect(read('It needs a code that is set in the game: look for it nearby.').find).toBe(true);
    expect(read('No code needed.').none).toBe(true);
  });

  it('reads the wordings of the GTAVIMap list', () => {
    // A code typed on a keypad is a code even when the sentence does not use the word.
    expect(readCodes('Frampton Island Bunker', 'Enter 3612 on the keypad beside the metal door set into the hillside.', 'easter-egg').values).toEqual([{ value: '3612', kind: 'door', reported: false }]);
    expect(readCodes('Stone Hills - Firewatch Logbook', 'Moreau Mysteries. Try code 69185 at the shed below the tower.', 'easter-egg').values).toEqual([{ value: '69185', kind: 'door', reported: false }]);
    // A safe whose code the game sets has a lock to find, not an unknown one; a safe without a lock says so.
    const set = readCodes('Safe', 'Code set by the game. This safe has a code reference, but no static code in the extracted configuration. Obtain the active code in the game.', 'safe');
    expect(set).toMatchObject({ find: true, none: false });
    expect(set.values).toEqual([]);
    expect(readCodes('Safe without a code', 'No code is configured in the build. Other opening requirements may depend on game conditions.', 'safe')).toMatchObject({ none: true, find: false });
    // A keypad that is only mentioned brings no code.
    expect(readCodes('Keypad door', '', 'keypad-door').values).toEqual([]);
  });
});

describe('codes of the map points', () => {
  it('has a known source for every claim and no checked code without a point', () => {
    // No code is attached to a point while the app has no base of its own.
    expect(orphanFacts(new Set())).toEqual([]);
    for (const entry of codeEntries(places)) {
      for (const id of entry.info.src) expect(guideSource(id), `${entry.id}: ${id}`).toBeDefined();
      if (entry.info.mission) expect(MISSIONS.some((mission) => mission.name === entry.info.mission), entry.id).toBe(true);
      if (entry.info.conf === 'multi') expect(entry.info.src.length, entry.id).toBeGreaterThan(0);
      for (const item of entry.info.values) expect(item.value, entry.id).toMatch(/^(?:\d{4,8}|\d{2}-\d{2}-\d{2}|[A-Z][A-Za-z0-9]{3,})$/);
    }
    for (const rule of CODE_RULES) for (const id of rule.src) expect(guideSource(id), id).toBeDefined();
    expect(ROBBERY_STEPS.length).toBeGreaterThanOrEqual(4);
  });

  it('reads what a base states and says where each value comes from', () => {
    expect(info('safe-001')).toMatchObject({ status: 'known', conf: 'single', src: [] });
    expect(info('safe-001').values).toEqual([{ value: '4821', kind: 'safe' }]);
    // A value known only from a player's word is shown as a report.
    expect(info('safe-003')).toMatchObject({ status: 'random', robbery: true });
    expect(info('safe-003').values.every((item) => item.reported)).toBe(true);
  });

  it('separates safes with a changing code and with no data, and gives ordinary places no lock', () => {
    expect(info('safe-004')).toMatchObject({ status: 'random', values: [] });
    expect(info('safe-002')).toMatchObject({ status: 'unknown', values: [] });
    expect(codeInfo(byId.get('atm-001')!)).toBeNull();
    expect(codeInfo(byId.get('landmark-001')!)).toBeNull();
  });

  it('lists codes the guides give for places that are not map points', () => {
    expect(EXTRA_CODES.map((item) => item.id)).toEqual(['moonstone', 'raul-garage', 'sundown-airfield']);
    const moonstone = EXTRA_CODES[0]!;
    expect(moonstone.info.values).toEqual([{ value: '0420', kind: 'door' }]);
    expect(codeEntries([]).map((entry) => entry.id)).toEqual(['code-moonstone', 'code-raul-garage', 'code-sundown-airfield']);
  });
});
