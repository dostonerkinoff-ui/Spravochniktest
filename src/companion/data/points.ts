import type { Category, LayerDefinition, Place } from '../../domain/types';
import { categoryDef, groupDef, type GroupId } from './categories';

/** Layer ids of the companion's point base: one independent layer per source category. */
export const LEONIDA_LAYER_PREFIX = 'leo:';
export const LEONIDA_SOURCE_ID = 'leonida-points';

export interface LeonidaPointsFile {
  schema: 'leonida-points';
  version: 1;
  importedAt: string;
  source: { id: string; title: string; note: string; sha256: string; records: number };
  fields: string[];
  categories: string[];
  points: [id: string, name: string, categoryIndex: number, x: number, y: number, description: string][];
}

export interface LeonidaMeta {
  importedAt: string;
  sha256: string;
  records: number;
  categories: string[];
}

export type Dataset = 'leonida' | 'gtadb' | 'personal';

const ATLAS_CATEGORY: Record<GroupId, Category> = {
  personal: 'landmark',
  robbery: 'business',
  activity: 'landmark',
  collectible: 'landmark',
  cards: 'landmark',
  vehicle: 'transport',
  weapon: 'business',
  style: 'business',
  food: 'business',
  place: 'landmark',
  other: 'landmark',
};

let meta: LeonidaMeta | null = null;
export function leonidaMeta(): LeonidaMeta | null {
  return meta;
}

function nearestTown(x: number, y: number, towns: readonly { name: string; x: number; y: number }[]): string {
  let best = '';
  let bestDistance = Infinity;
  for (const town of towns) {
    const d = (town.x - x) ** 2 + (town.y - y) ** 2;
    if (d < bestDistance) {
      bestDistance = d;
      best = town.name;
    }
  }
  return best;
}

/**
 * Whose place a record is. Ids that start with "game:" are places of GTAVIMap, taken through the
 * GTA6Help list; any other id is a place the owner collected himself.
 */
export const GTAVIMAP_SOURCE = { title: 'GTAVIMap (jeanropke) / GTA6Help', url: 'https://jeanropke.github.io/GTAVIMap/' };
const OWN_SOURCE = { title: 'Companion point base', url: '' };

/** The rest of GTAVIMap, received through the Leonida Atlas dataset of phall1 (ids "gvm:"). */
export const GTAVIMAP_FULL_SOURCE = { title: 'GTAVIMap (jeanropke) / Leonida Atlas dataset (phall1)', url: 'https://jeanropke.github.io/GTAVIMap/' };
/** Places GTA6Help placed itself from guides' maps or written descriptions: CC BY 4.0 (ids "g6h:"). */
export const GTA6HELP_SOURCE = { title: 'GTA6Help (CC BY 4.0)', url: 'https://gta6help.com/map/data/' };

export function sourceOfPoint(id: string): { title: string; url: string } {
  if (id.startsWith('game:')) return GTAVIMAP_SOURCE;
  if (id.startsWith('gvm:')) return GTAVIMAP_FULL_SOURCE;
  if (id.startsWith('g6h:')) return GTA6HELP_SOURCE;
  return OWN_SOURCE;
}

/** Parses a point base. IDs, names, categories, X/Y and descriptions stay as supplied. */
export function pointsToPlaces(input: unknown): Place[] {
  const file = input as Partial<LeonidaPointsFile> | null;
  if (
    !file ||
    file.schema !== 'leonida-points' ||
    file.version !== 1 ||
    !Array.isArray(file.categories) ||
    !Array.isArray(file.points)
  )
    throw new Error('The LEONIDA point base is invalid.');
  const categories = file.categories;
  const cityIndex = categories.indexOf('city-town');
  const towns = file.points
    .filter((point) => point[2] === cityIndex)
    .map((point) => ({ name: point[1], x: point[3], y: point[4] }));
  const seen = new Set<string>();
  const places: Place[] = [];
  for (const point of file.points) {
    const [id, name, categoryIndex, x, y, description] = point;
    const kind = categories[categoryIndex];
    if (
      typeof id !== 'string' ||
      typeof name !== 'string' ||
      typeof kind !== 'string' ||
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      seen.has(id)
    )
      throw new Error(`The LEONIDA point base contains an invalid record: ${String(id)}`);
    seen.add(id);
    const category = categoryDef(kind);
    places.push({
      id,
      title: name,
      description: typeof description === 'string' ? description : '',
      category: ATLAS_CATEGORY[category.group],
      position: { x, y },
      layerId: `${LEONIDA_LAYER_PREFIX}${kind}`,
      tags: [kind, category.group],
      // Nearest named town: an orientation aid, not an administrative border.
      region: nearestTown(x, y, towns),
      source: sourceOfPoint(id),
      evidence: 'approximate',
    });
  }
  meta = {
    importedAt: file.importedAt ?? '',
    sha256: file.source?.sha256 ?? '',
    records: places.length,
    categories: [...categories],
  };
  return places;
}

export class MissingBaseError extends Error {
  constructor() {
    super('No point base is available yet.');
    this.name = 'MissingBaseError';
  }
}

let request: Promise<Place[]> | undefined;
/**
 * Fetches the base bundled with the app. A build without one reports MissingBaseError: the
 * current build has none, and the app then runs on the community catalogue alone.
 */
export function loadLeonidaPoints(): Promise<Place[]> {
  if (!request) {
    const base = import.meta.env.BASE_URL ?? '/';
    request = fetch(`${base.endsWith('/') ? base : `${base}/`}data/leonida/points.v1.json`)
      .then(async (response) => {
        if (response.status === 404) throw new MissingBaseError();
        if (!response.ok) throw new Error(`Could not load the point base (${response.status}).`);
        let body: unknown;
        try {
          body = await response.json();
        } catch {
          // Static hosts with an index fallback answer 200 with HTML for a missing file.
          throw new MissingBaseError();
        }
        return pointsToPlaces(body);
      })
      .catch((error: unknown) => {
        request = undefined;
        throw error;
      });
  }
  return request;
}

export function datasetOf(place: Pick<Place, 'layerId'>): Dataset {
  if (place.layerId.startsWith(LEONIDA_LAYER_PREFIX)) return 'leonida';
  return place.layerId === 'personal' ? 'personal' : 'gtadb';
}

/** Source category slug for LEONIDA points; null for Atlas community and personal records. */
export function kindOf(place: Pick<Place, 'layerId'>): string | null {
  return place.layerId.startsWith(LEONIDA_LAYER_PREFIX)
    ? place.layerId.slice(LEONIDA_LAYER_PREFIX.length)
    : null;
}

/** One toggleable map layer per category; new source categories get a layer automatically. */
export function leonidaLayers(categories: readonly string[]): LayerDefinition[] {
  return categories.map((kind) => {
    const category = categoryDef(kind);
    return {
      id: `${LEONIDA_LAYER_PREFIX}${kind}`,
      name: category.en,
      description: groupDef(category.group).en,
      category: category.group,
      visible: true,
      order: 25,
      source: 'Companion point base',
      style: { color: category.color, radius: 8 },
      icon: category.icon,
      interactive: true,
      metadata: { kind, group: category.group },
    };
  });
}
