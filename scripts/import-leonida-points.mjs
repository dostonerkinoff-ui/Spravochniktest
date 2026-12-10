// Validates the lists of places and writes the normalized point base.
// Usage: node scripts/import-leonida-points.mjs [--allow-removal] [--date=YYYY-MM-DD]
// Input, each an array of { id, name, category, x, y, description }:
//   data/sources/gtavimap/points.json  places of GTAVIMap, taken through the GTA6Help list
//                                      (scripts/convert-gta6help-places.mjs writes it);
//   data/sources/gtavimap-full/points.json  the rest of GTAVIMap, taken through the Leonida Atlas
//                                      dataset of phall1 (scripts/convert-leonida-atlas-places.mjs);
//   data/sources/gta6help/points.json  the few places GTA6Help placed itself, CC BY 4.0
//                                      (scripts/convert-gta6help-places.mjs writes it);
//   data/sources/own-base/points.json  places the owner collected himself; may be absent.
// Only places the owner collected, or has permission to use, belong in those files.
// Nothing is invented here: every stored field is copied from the source record as-is.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
/** Every list that may feed the base, in the order its places are stored. A missing file is skipped. */
export const SOURCE_FILES = [
  { id: 'gtavimap', file: 'data/sources/gtavimap/points.json' },
  { id: 'gtavimap-full', file: 'data/sources/gtavimap-full/points.json' },
  { id: 'gta6help', file: 'data/sources/gta6help/points.json' },
  { id: 'own-base', file: 'data/sources/own-base/points.json' },
];
const outDir = join(root, 'public/data/leonida');
const outPath = join(outDir, 'points.v1.json');
const reportPath = join(outDir, 'import-report.json');
const args = new Set(process.argv.slice(2));
const dateArg = [...args].find((value) => value.startsWith('--date='))?.slice(7);

/** Raw game X/Y accepted by the map. Wider than the Atlas raster so southern sea points stay visible. */
export const DATA_BOUNDS = { west: -16000, east: 4500, south: -10000, north: 12000 };
const KNOWN_FIELDS = ['id', 'name', 'category', 'x', 'y', 'description'];
const OPTIONAL_FIELDS = ['url', 'image', 'source', 'found_by'];

export function validatePoints(records) {
  if (!Array.isArray(records)) throw new Error('The source file must be a JSON array of records.');
  const errors = [];
  const ids = new Set();
  const unknownFields = new Map();
  records.forEach((record, index) => {
    const where = `record ${index}${record && typeof record.id === 'string' ? ` (${record.id})` : ''}`;
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      errors.push(`${where}: not an object`);
      return;
    }
    if (typeof record.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,127}$/.test(record.id))
      errors.push(`${where}: id must be a safe identifier`);
    else if (ids.has(record.id)) errors.push(`${where}: duplicate id`);
    else ids.add(record.id);
    if (typeof record.name !== 'string' || !record.name.trim()) errors.push(`${where}: name is empty`);
    if (typeof record.category !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(record.category))
      errors.push(`${where}: category must be a lowercase slug`);
    for (const axis of ['x', 'y']) {
      if (typeof record[axis] !== 'number' || !Number.isFinite(record[axis]))
        errors.push(`${where}: ${axis} is not a finite number`);
    }
    if (
      typeof record.x === 'number' &&
      typeof record.y === 'number' &&
      (record.x < DATA_BOUNDS.west ||
        record.x > DATA_BOUNDS.east ||
        record.y < DATA_BOUNDS.south ||
        record.y > DATA_BOUNDS.north)
    )
      errors.push(`${where}: coordinates fall outside the supported map area`);
    if (record.description !== undefined && typeof record.description !== 'string')
      errors.push(`${where}: description must be text`);
    for (const key of Object.keys(record)) {
      if (!KNOWN_FIELDS.includes(key) && !OPTIONAL_FIELDS.includes(key))
        unknownFields.set(key, (unknownFields.get(key) ?? 0) + 1);
    }
  });
  return { errors, unknownFields: Object.fromEntries(unknownFields) };
}

export function buildReport(records, sha256, importedAt, files = SOURCE_FILES.map((source) => source.file)) {
  const count = (items) => {
    const result = new Map();
    for (const item of items) result.set(item, (result.get(item) ?? 0) + 1);
    return result;
  };
  const categories = count(records.map((record) => record.category));
  const names = count(records.map((record) => record.name));
  const coordinates = count(records.map((record) => `${record.x}|${record.y}`));
  const fieldPresence = {};
  for (const field of [...KNOWN_FIELDS, ...OPTIONAL_FIELDS]) {
    fieldPresence[field] = records.filter(
      (record) => record[field] !== undefined && record[field] !== null && record[field] !== '',
    ).length;
  }
  const xs = records.map((record) => record.x);
  const ys = records.map((record) => record.y);
  return {
    importedAt,
    source: { files, sha256 },
    records: records.length,
    uniqueIds: new Set(records.map((record) => record.id)).size,
    categories: categories.size,
    categoryCounts: Object.fromEntries([...categories].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))),
    fieldPresence,
    coordinateRange: { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) },
    withDescription: records.filter((record) => record.description).length,
    withoutDescription: records.filter((record) => !record.description).length,
    repeatedNames: [...names].filter(([, total]) => total > 1).length,
    recordsSharingAName: [...names].filter(([, total]) => total > 1).reduce((sum, [, total]) => sum + total, 0),
    coordinatePairsSharedByTwoOrMore: [...coordinates].filter(([, total]) => total > 1).length,
    idPrefixDiffersFromCategory: records.filter((record) => !record.id.startsWith(record.category)).length,
    outsideAtlasRaster: records
      .filter((record) => record.x < -16000 || record.x > 4000 || record.y < -8000 || record.y > 12000)
      .map((record) => record.id),
  };
}

async function main() {
  const used = [];
  const hash = createHash('sha256');
  const records = [];
  for (const source of SOURCE_FILES) {
    let bytes;
    try {
      bytes = await readFile(join(root, source.file));
    } catch {
      continue;
    }
    hash.update(bytes);
    const list = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
    if (!Array.isArray(list)) throw new Error(`${source.file} must be a JSON array of records.`);
    used.push({ ...source, records: list.length });
    records.push(...list);
  }
  if (!used.length) {
    console.log('No list of places under data/sources: the app has no point base, nothing to import.');
    return;
  }
  const sha256 = hash.digest('hex');
  const { errors, unknownFields } = validatePoints(records);
  if (errors.length) {
    console.error(errors.slice(0, 40).join('\n'));
    throw new Error(`Import stopped: ${errors.length} invalid record(s). Nothing was written.`);
  }
  // No identifier may silently disappear between imports.
  let previousIds = [];
  try {
    const previous = JSON.parse(await readFile(outPath, 'utf8'));
    previousIds = previous.points.map((point) => point[0]);
  } catch {
    /* First import. */
  }
  const currentIds = new Set(records.map((record) => record.id));
  const removed = previousIds.filter((id) => !currentIds.has(id));
  if (removed.length && !args.has('--allow-removal'))
    throw new Error(
      `Import stopped: ${removed.length} previously published id(s) are missing (${removed.slice(0, 8).join(', ')}…). ` +
        'Re-run with --allow-removal only if the removal is intended.',
    );
  let importedAt = dateArg;
  if (!importedAt) {
    try {
      const previous = JSON.parse(await readFile(outPath, 'utf8'));
      importedAt = previous.source.sha256 === sha256 ? previous.importedAt : undefined;
    } catch {
      /* First import. */
    }
  }
  importedAt ??= new Date().toISOString().slice(0, 10);
  const categories = [...new Set(records.map((record) => record.category))].sort();
  const categoryIndex = new Map(categories.map((category, index) => [category, index]));
  const output = {
    schema: 'leonida-points',
    version: 1,
    importedAt,
    source: {
      id: used.map((source) => source.id).join('+'),
      title: used.map((source) => `${source.file} (${source.records})`).join(', '),
      note: 'Fields are stored exactly as received; the map uses the raw X/Y values. Ids that start with "game:" are places of GTAVIMap taken through the GTA6Help list; "gvm:" are places of GTAVIMap taken through the Leonida Atlas dataset of phall1; "g6h:" are places GTA6Help placed itself (CC BY 4.0; each says how it was placed); any other id is a place the owner collected.',
      sha256,
      records: records.length,
    },
    fields: ['id', 'name', 'categoryIndex', 'x', 'y', 'description'],
    categories,
    points: records.map((record) => [
      record.id,
      record.name,
      categoryIndex.get(record.category),
      record.x,
      record.y,
      record.description ?? '',
    ]),
  };
  await mkdir(outDir, { recursive: true });
  await writeFile(outPath, `${JSON.stringify(output)}\n`);
  const report = {
    ...buildReport(records, sha256, importedAt, used.map((source) => source.file)),
    unknownFields,
    removedSincePreviousImport: removed,
  };
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(
    `Imported ${report.records} points, ${report.categories} categories, ${report.uniqueIds} unique ids → public/data/leonida/points.v1.json`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
