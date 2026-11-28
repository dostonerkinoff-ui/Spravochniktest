import type { Place } from '../../domain/types';
import { atlasRepository } from '../../db/repository';
import { DATA_BOUNDS } from '../../features/map/coordinates';
import { datasetOf, pointsToPlaces, type LeonidaPointsFile } from './points';

/**
 * Updating the point base from a file, without rebuilding the app. The file has the owner's
 * source shape: an array of { id, name, category, x, y, description }. The same checks as the
 * build-time import apply; a file that fails them changes nothing.
 */
export interface SourceRecord {
  id: string;
  name: string;
  category: string;
  x: number;
  y: number;
  description?: string;
}

export const CUSTOM_BASE_KEY = 'customBase';
const MAX_RECORDS = 100_000;

export function validateSourceRecords(input: unknown): { records: SourceRecord[]; errors: string[] } {
  const errors: string[] = [];
  if (!Array.isArray(input)) return { records: [], errors: ['not-an-array'] };
  if (input.length === 0) return { records: [], errors: ['empty'] };
  if (input.length > MAX_RECORDS) return { records: [], errors: ['too-many'] };
  const ids = new Set<string>();
  const records: SourceRecord[] = [];
  input.forEach((value, index) => {
    const item = (value && typeof value === 'object' && !Array.isArray(value) ? value : null) as Record<string, unknown> | null;
    const where = `#${index + 1}${item && typeof item.id === 'string' ? ` (${item.id.slice(0, 40)})` : ''}`;
    if (!item) {
      errors.push(`${where}: not an object`);
      return;
    }
    const { id, name, category, x, y, description } = item;
    if (typeof id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,127}$/.test(id) || id.startsWith('custom:') || /^L\d+$/.test(id))
      errors.push(`${where}: id`);
    else if (ids.has(id)) errors.push(`${where}: duplicate id`);
    else ids.add(id);
    if (typeof name !== 'string' || !name.trim() || name.length > 200) errors.push(`${where}: name`);
    if (typeof category !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(category)) errors.push(`${where}: category`);
    if (
      typeof x !== 'number' ||
      typeof y !== 'number' ||
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      x < DATA_BOUNDS.west ||
      x > DATA_BOUNDS.east ||
      y < DATA_BOUNDS.south ||
      y > DATA_BOUNDS.north
    )
      errors.push(`${where}: x/y`);
    if (description !== undefined && (typeof description !== 'string' || description.length > 5000)) errors.push(`${where}: description`);
    if (errors.length > 50) return;
    records.push({
      id: id as string,
      name: name as string,
      category: category as string,
      x: x as number,
      y: y as number,
      description: typeof description === 'string' ? description : '',
    });
  });
  return { records: errors.length ? [] : records, errors: errors.slice(0, 12) };
}

export async function fingerprint(text: string): Promise<string> {
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  } catch {
    return '';
  }
}

export function recordsToFile(records: readonly SourceRecord[], sha256: string, title: string): LeonidaPointsFile {
  const categories = [...new Set(records.map((record) => record.category))].sort();
  const index = new Map(categories.map((category, position) => [category, position]));
  return {
    schema: 'leonida-points',
    version: 1,
    importedAt: new Date().toISOString().slice(0, 10),
    source: { id: 'owner-file', title: title.slice(0, 120), note: 'Loaded from a file on this device.', sha256, records: records.length },
    fields: ['id', 'name', 'categoryIndex', 'x', 'y', 'description'],
    categories,
    points: records.map((record) => [record.id, record.name, index.get(record.category)!, record.x, record.y, record.description ?? '']),
  };
}

export interface BaseDiff {
  total: number;
  categories: number;
  added: number;
  removed: number;
  moved: number;
  renamed: number;
}

/** What would change against the base in use, counted by original id. */
export function diffBase(current: readonly Place[], next: readonly SourceRecord[]): BaseDiff {
  const before = new Map(current.filter((place) => datasetOf(place) === 'leonida').map((place) => [place.id, place]));
  let added = 0;
  let moved = 0;
  let renamed = 0;
  const seen = new Set<string>();
  for (const record of next) {
    seen.add(record.id);
    const previous = before.get(record.id);
    if (!previous) {
      added++;
      continue;
    }
    if (previous.position?.x !== record.x || previous.position?.y !== record.y) moved++;
    if (previous.title !== record.name) renamed++;
  }
  let removed = 0;
  for (const id of before.keys()) if (!seen.has(id)) removed++;
  return { total: next.length, categories: new Set(next.map((record) => record.category)).size, added, removed, moved, renamed };
}

export async function readCustomBase(): Promise<LeonidaPointsFile | null> {
  try {
    const stored = (await atlasRepository.kv.get(CUSTOM_BASE_KEY))?.value as LeonidaPointsFile | undefined;
    if (!stored) return null;
    pointsToPlaces(stored);
    return stored;
  } catch {
    return null;
  }
}

/** Returns false when the browser could not keep the file; the base then lasts until reload. */
export async function storeCustomBase(file: LeonidaPointsFile | null): Promise<boolean> {
  try {
    if (file) await atlasRepository.kv.put({ key: CUSTOM_BASE_KEY, value: file });
    else await atlasRepository.kv.delete(CUSTOM_BASE_KEY);
    return true;
  } catch {
    return false;
  }
}
