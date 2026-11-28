import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AtlasDatabase, atlasRepository, replaceAtlasRepository } from '../../src/db/repository';
import {
  CompanionBackupError,
  exportCompanionBackup,
  importCompanionBackup,
  parseCompanionBackup,
} from '../../src/companion/db/backup';
import { DEFAULT_COMPANION_FILTERS } from '../../src/companion/filters';
import {
  DEFAULT_SETTINGS,
  hydrateCompanion,
  sanitizeFilters,
  sanitizeFound,
  sanitizeSettings,
  savePreset,
  setFilters,
  setFoundMany,
  toggleFound,
  updateSettings,
  useCompanion,
} from '../../src/companion/store';
import { hydrateUserData, usePersistenceStore, useUserStore } from '../../src/stores/atlas';

const time = '2026-11-20T10:00:00.000Z';
const settle = () => new Promise((resolve) => setTimeout(resolve, 30));
let name = 0;

beforeEach(async () => {
  replaceAtlasRepository(new AtlasDatabase(`leonida-test-${++name}`));
  useCompanion.setState({ ready: false, found: {}, settings: DEFAULT_SETTINGS, presets: [], routes: [], history: [], filters: DEFAULT_COMPANION_FILTERS });
  await hydrateUserData();
  await hydrateCompanion();
});
afterEach(async () => {
  atlasRepository.close();
  await Dexie.delete(atlasRepository.name);
});

describe('companion database', () => {
  it('adds the companion tables without touching the Atlas ones', () => {
    expect(atlasRepository.verno).toBe(3);
    expect(atlasRepository.tables.map((table) => table.name).sort()).toEqual(
      ['collections', 'favorites', 'found', 'kv', 'markers', 'notes', 'preferences', 'routes'].sort(),
    );
  });

  it('upgrades an existing version 2 Atlas database and keeps its data', async () => {
    atlasRepository.close();
    const legacy = new Dexie('leonida-legacy');
    legacy.version(2).stores({
      favorites: 'placeId, createdAt',
      notes: 'placeId, updatedAt',
      markers: 'id, category, updatedAt',
      collections: 'id, name, updatedAt, *placeIds',
      preferences: 'key',
    });
    await legacy.table('favorites').put({ placeId: 'L42', createdAt: time });
    legacy.close();
    const upgraded = new AtlasDatabase('leonida-legacy');
    expect((await upgraded.load()).favorites).toEqual([{ placeId: 'L42', createdAt: time }]);
    expect(await upgraded.found.count()).toBe(0);
    upgraded.close();
    await Dexie.delete('leonida-legacy');
    replaceAtlasRepository(new AtlasDatabase(atlasRepository.name));
  });

  it('stores found marks, settings and presets and reads them back after a reload', async () => {
    toggleFound('atm-001');
    setFoundMany(['bank-001', 'bank-002'], true);
    updateSettings({ spoilerLevel: 2, chapter: 3, platform: 'ps5', lang: 'en' });
    setFilters({ categories: ['atm'], found: 'missing' });
    savePreset('ATMs left');
    await settle();
    useCompanion.setState({ found: {}, settings: DEFAULT_SETTINGS, presets: [] });
    await hydrateCompanion();
    const state = useCompanion.getState();
    expect(Object.keys(state.found).sort()).toEqual(['atm-001', 'bank-001', 'bank-002']);
    expect(state.settings).toMatchObject({ spoilerLevel: 2, chapter: 3, platform: 'ps5', lang: 'en' });
    expect(state.presets[0]).toMatchObject({ name: 'ATMs left', filters: { categories: ['atm'], found: 'missing' } });
    toggleFound('atm-001');
    await settle();
    expect(await atlasRepository.found.get('atm-001')).toBeUndefined();
  });

  it('never trusts stored or imported values as they are', () => {
    expect(sanitizeSettings({ spoilerLevel: 9, chapter: -4, platform: 'pc', lang: 'de', basemap: 'x' })).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeFilters({ groups: ['weapon', 'nope'], categories: ['atm', 'BAD SLUG'], found: 'maybe', datasets: [] })).toMatchObject({
      groups: ['weapon'],
      categories: ['atm'],
      found: 'all',
      datasets: ['leonida', 'personal'],
    });
    expect(sanitizeFound([{ placeId: 'a', foundAt: time }, { placeId: '__proto__', foundAt: time }, { placeId: 'b', foundAt: 'yesterday' }])).toEqual({ a: time });
  });
});

describe('companion backup', () => {
  it('round-trips progress together with an unchanged Atlas backup', async () => {
    toggleFound('atm-001');
    updateSettings({ spoilerLevel: 1 });
    await atlasRepository.toggleFavorite('bank-001');
    await atlasRepository.saveNote('bank-001', 'vault code on the wall');
    await hydrateUserData();
    await settle();
    const backup = await exportCompanionBackup();
    expect(backup).toMatchObject({ format: 'leonida-companion', version: 1, atlas: { format: 'leonida-atlas', version: 2 } });
    expect(backup.found.map((item) => item.placeId)).toEqual(['atm-001']);
    const text = JSON.stringify(backup);

    // A fresh device.
    atlasRepository.close();
    replaceAtlasRepository(new AtlasDatabase(`leonida-test-${++name}`));
    useCompanion.setState({ found: {}, settings: DEFAULT_SETTINGS });
    usePersistenceStore.setState({ ready: false });
    await hydrateUserData();
    await hydrateCompanion();
    toggleFound('local-only');
    await settle();
    const summary = await importCompanionBackup(JSON.parse(text), 'merge');
    expect(summary).toMatchObject({ found: 1, favorites: 1, notes: 1 });
    expect(Object.keys(useCompanion.getState().found).sort()).toEqual(['atm-001', 'local-only']);
    expect(useUserStore.getState().notes[0]).toMatchObject({ placeId: 'bank-001', text: 'vault code on the wall' });

    await importCompanionBackup(JSON.parse(text), 'replace');
    expect(Object.keys(useCompanion.getState().found)).toEqual(['atm-001']);
    expect(useCompanion.getState().settings.spoilerLevel).toBe(1);
    expect(useUserStore.getState().favorites.map((item) => item.placeId)).toEqual(['bank-001']);
  });

  it('accepts a plain Leonida Atlas backup and rejects anything else', () => {
    const atlas = {
      format: 'leonida-atlas',
      version: 2,
      exportedAt: time,
      favorites: [{ placeId: 'L42', createdAt: time }],
      notes: [],
      collections: [],
      markers: [],
      preferences: { reducedMotion: false, showLabels: true, clusterMarkers: true },
    };
    expect(parseCompanionBackup(atlas)).toMatchObject({ format: 'leonida-companion', found: [], atlas: { favorites: [{ placeId: 'L42' }] } });
    expect(() => parseCompanionBackup({ format: 'something-else' })).toThrow(CompanionBackupError);
    expect(() => parseCompanionBackup({ format: 'leonida-companion', version: 7, exportedAt: time })).toThrow(/not supported/);
    expect(() =>
      parseCompanionBackup({ format: 'leonida-companion', version: 1, exportedAt: time, atlas, found: [{ placeId: '<script>', foundAt: time }], settings: {}, routes: [], presets: [] }),
    ).toThrow(/invalid progress/);
    expect(() => parseCompanionBackup('not json')).toThrow(CompanionBackupError);
  });
});
