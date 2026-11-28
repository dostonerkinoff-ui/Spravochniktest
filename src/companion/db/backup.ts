import type { Backup } from '../../domain/types';
import { parseBackup, MAX_BACKUP_BYTES } from '../../db/backup';
import { atlasRepository, type FoundRecord, type SavedRouteRecord } from '../../db/repository';
import { exportWorkspaceBackup, importWorkspaceBackup, useWorkspaceStore } from '../../stores/atlas';
import {
  hydrateCompanion,
  isIsoTime,
  sanitizeFound,
  sanitizePresets,
  sanitizeRoutes,
  sanitizeSettings,
  useCompanion,
  type CompanionSettings,
  type FilterPreset,
} from '../store';

/**
 * A LEONIDA backup wraps an unchanged Leonida Atlas backup (favorites, notes, collections,
 * personal markers) and adds companion progress. Plain Atlas backups import as well.
 */
export interface CompanionBackup {
  format: 'leonida-companion';
  version: 1;
  exportedAt: string;
  atlas: Backup;
  found: FoundRecord[];
  settings: CompanionSettings;
  routes: SavedRouteRecord[];
  presets: FilterPreset[];
}

export class CompanionBackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CompanionBackupError';
  }
}

export function parseCompanionBackup(input: unknown): CompanionBackup {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new CompanionBackupError('The file is not a LEONIDA backup.');
  const data = input as Record<string, unknown>;
  if (data.format === 'leonida-atlas') {
    const atlas = parseBackup(data);
    return {
      format: 'leonida-companion',
      version: 1,
      exportedAt: atlas.exportedAt,
      atlas,
      found: [],
      settings: useCompanion.getState().settings,
      routes: [],
      presets: [],
    };
  }
  if (data.format !== 'leonida-companion') throw new CompanionBackupError('The file is not a LEONIDA backup.');
  if (data.version !== 1) throw new CompanionBackupError('This backup version is not supported.');
  if (!isIsoTime(data.exportedAt)) throw new CompanionBackupError('The backup has no valid export time.');
  const found = sanitizeFound(data.found);
  if (Array.isArray(data.found) && Object.keys(found).length !== new Set((data.found as { placeId?: unknown }[]).map((item) => item?.placeId)).size)
    throw new CompanionBackupError('The backup contains invalid progress records.');
  const result: CompanionBackup = {
    format: 'leonida-companion',
    version: 1,
    exportedAt: data.exportedAt,
    atlas: parseBackup(data.atlas),
    found: Object.entries(found).map(([placeId, foundAt]) => ({ placeId, foundAt })),
    settings: sanitizeSettings(data.settings),
    routes: sanitizeRoutes(data.routes),
    presets: sanitizePresets(data.presets),
  };
  if (new TextEncoder().encode(JSON.stringify(result)).byteLength > MAX_BACKUP_BYTES * 2)
    throw new CompanionBackupError('The backup is too large.');
  return result;
}

export async function exportCompanionBackup(): Promise<CompanionBackup> {
  const atlas = await exportWorkspaceBackup(useWorkspaceStore.getState().workspaceId);
  const state = useCompanion.getState();
  return parseCompanionBackup({
    format: 'leonida-companion',
    version: 1,
    exportedAt: new Date().toISOString(),
    atlas,
    found: Object.entries(state.found).map(([placeId, foundAt]) => ({ placeId, foundAt })),
    settings: state.settings,
    routes: state.routes,
    presets: state.presets,
  });
}

export interface BackupSummary {
  found: number;
  favorites: number;
  notes: number;
  markers: number;
  collections: number;
  routes: number;
  presets: number;
  exportedAt: string;
}

export function summarizeBackup(backup: CompanionBackup): BackupSummary {
  return {
    found: backup.found.length,
    favorites: backup.atlas.favorites.length,
    notes: backup.atlas.notes.length,
    markers: backup.atlas.markers.length,
    collections: backup.atlas.collections.length,
    routes: backup.routes.length,
    presets: backup.presets.length,
    exportedAt: backup.exportedAt,
  };
}

/**
 * "merge" keeps everything already on the device and adds what the file has.
 * "replace" swaps found-marks, routes, presets and settings for the file's; favorites, notes,
 * collections and markers always merge through the Atlas importer, which never drops newer edits.
 */
export async function importCompanionBackup(input: unknown, mode: 'merge' | 'replace'): Promise<BackupSummary> {
  const backup = parseCompanionBackup(input);
  await importWorkspaceBackup(useWorkspaceStore.getState().workspaceId, backup.atlas);
  const repository = atlasRepository;
  await repository.transaction('rw', [repository.found, repository.routes, repository.kv], async () => {
    if (mode === 'replace') {
      await repository.found.clear();
      await repository.routes.clear();
      await repository.found.bulkPut(backup.found);
      await repository.routes.bulkPut(backup.routes);
      await repository.kv.put({ key: 'presets', value: backup.presets });
      await repository.kv.put({ key: 'settings', value: backup.settings });
      return;
    }
    const local = new Map((await repository.found.toArray()).map((item) => [item.placeId, item.foundAt]));
    const merged = backup.found.filter((item) => {
      const previous = local.get(item.placeId);
      return !previous || item.foundAt < previous;
    });
    await repository.found.bulkPut(merged);
    const routeIds = new Set((await repository.routes.toArray()).map((route) => route.id));
    await repository.routes.bulkPut(backup.routes.filter((route) => !routeIds.has(route.id)));
    const presets = sanitizePresets((await repository.kv.get('presets'))?.value);
    const presetIds = new Set(presets.map((preset) => preset.id));
    await repository.kv.put({
      key: 'presets',
      value: [...presets, ...backup.presets.filter((preset) => !presetIds.has(preset.id))].slice(0, 100),
    });
  });
  await hydrateCompanion();
  return summarizeBackup(backup);
}
