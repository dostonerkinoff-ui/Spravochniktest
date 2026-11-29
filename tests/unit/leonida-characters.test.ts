import { describe, expect, it } from 'vitest';
import { buildGuideDocs } from '../../src/companion/guide';
import { CHARACTERS, CHARACTER_GROUPS, findCharacters, mentions } from '../../src/companion/guide/characters';
import { EVENT_GUIDES } from '../../src/companion/guide/events';
import { MISSIONS } from '../../src/companion/guide/missions';
import { SIDE_LINES } from '../../src/companion/guide/side';
import { guideSource } from '../../src/companion/guide/sources';

const byName = (name: string) => CHARACTERS.find((item) => item.name === name)!;

describe('characters', () => {
  it('has unique ids, known groups, sources and working links', () => {
    expect(new Set(CHARACTERS.map((item) => item.id)).size).toBe(CHARACTERS.length);
    const groups = new Set(CHARACTER_GROUPS.map((group) => group.id));
    for (const item of CHARACTERS) {
      expect(groups.has(item.group), item.id).toBe(true);
      expect(item.conf, item.id).not.toBe('official');
      expect(item.src.length, item.id).toBeGreaterThan(0);
      for (const id of item.src) expect(guideSource(id), `${item.id}: ${id}`).toBeDefined();
      if (item.conf === 'multi') expect(item.src.length, item.id).toBeGreaterThanOrEqual(2);
      if (item.side) expect(SIDE_LINES.some((line) => line.id === item.side), `${item.id}: side ${item.side}`).toBe(true);
      if (item.event) expect(EVENT_GUIDES.some((guide) => guide.id === item.event), `${item.id}: event ${item.event}`).toBe(true);
    }
  });

  it('keeps the credited main cast complete', () => {
    // 57 main-cast roles of the credits; the leads first.
    const main = ['Jason Duval', 'Lucia Caminos', 'Donnie', 'Cal', 'Brian Heder', 'Lori Heder', 'Kenton Rees', 'Andy', 'Katerina Rosselli', 'Mattia Tauro', 'Pilot Pete', 'Captain Aldo Méndez', 'Linda', 'Vicki', 'Dunk', 'Moses "Mo" Watkins', 'Wyman', 'Billy', 'Bret Vogel', 'Dre’Quan', 'Bae-Luxe', 'Roxy Rashad', 'Boobie Ike', 'Tyrone Russo', 'Mia Caminos', 'Papa Audacity', 'Yago Jiménez', 'Yasmani Cabrera', 'Randy Kozlov', 'Benedict Halifax', 'Karim', 'Raul Bautista', 'Andrea', 'DWNPLY', 'Raymond', 'Felipe', 'Valentina', 'Nicole Park', 'Abraham Gonzalez', 'Francisco "Cisco" Delgado', 'Nathan "Nate" Bozer', 'Raina Koleva', 'Kordell Grant', 'Andrés de León', 'Petra Navarro', 'César Navarro', 'Gustavo Herrera', 'KD', 'Rafa de León Navarro', 'Omar Dawoud', 'Dardan', 'Giorgio Gallo', 'Vinny Capsik', 'Liz Jackson', 'Kevin Kueh', 'The Hitman', 'Deputy Sarah Fitzroy'];
    expect(main.length).toBe(57);
    for (const name of main) {
      const item = byName(name);
      expect(item, name).toBeDefined();
      expect(item.actor, name).toBeTruthy();
    }
    expect(byName('Jason Duval').actor).toBe('Dylan Rourke');
    expect(byName('Lucia Caminos').actor).toBe('Manni L. Perez');
    // Two different performers with almost the same name.
    expect(byName('Raul Bautista').actor).toBe('Manny Perez');
  });

  it('finds people by name, performer, station, Russian spelling and any word', () => {
    const names = (query: string) => findCharacters(query).map((item) => item.name);
    expect(names('brian')).toContain('Brian Heder');
    expect(names('Stephen Root')).toEqual(['Brian Heder']);
    expect(names('джейсон')).toContain('Jason Duval');
    expect(names('люсия')).toContain('Lucia Caminos');
    expect(names('lana del rey')).toEqual(['Delta Dawne']);
    expect(names('v-rock')).toEqual(expect.arrayContaining(['The Buck', 'Skipper McD']));
    expect(names('мотель starlet')).toEqual(expect.arrayContaining(['Vicki', 'Linda']));
    expect(names('mendez')).toContain('Captain Aldo Méndez');
    expect(names('bad bunny')).toEqual(expect.arrayContaining(['Mitico Mario', 'El Martillo']));
    expect(findCharacters('', 'lead').map((item) => item.name)).toEqual(['Jason Duval', 'Lucia Caminos']);
    expect(findCharacters('zzzz')).toEqual([]);
    // Spoiler text is searchable, so a player who already knows the name finds the record.
    expect(names('niko bellic')).toEqual(['The Hitman']);
  });

  it('keeps the visible line free of story twists', () => {
    for (const item of CHARACTERS) {
      expect(item.bio ?? '', item.id).not.toMatch(/Niko|злоде|сын Jason|судьб/);
    }
    expect(byName('The Hitman').secret).toMatch(/Niko Bellic/);
    expect(byName('Captain Aldo Méndez').secret).toBeTruthy();
    expect(byName('Tomas Caminos').secret).toBeTruthy();
  });

  it('links characters to the missions that name them, by whole words only', () => {
    const texts = MISSIONS.map((mission) => JSON.stringify(mission));
    const count = (name: string) => texts.filter((text) => mentions(byName(name), text)).length;
    expect(count('Brian Heder')).toBeGreaterThan(0);
    expect(count('Jason Duval')).toBe(0);
    expect(mentions(byName('Cal'), 'Call Cal now')).toBe(true);
    expect(mentions(byName('Cal'), 'Call the local dealer')).toBe(false);
    expect(mentions(byName('Katerina Rosselli'), 'Katana')).toBe(false);
  });

  it('puts every character into the app search with the performer in the title', () => {
    const docs = buildGuideDocs().filter((doc) => doc.ref.startsWith('char:'));
    expect(docs.length).toBe(CHARACTERS.length);
    expect(docs.find((doc) => doc.ref === 'char:brian-heder')!.title).toBe('Brian Heder — Stephen Root');
  });
});
