import { create } from 'zustand';
import type { Position } from '../domain/types';
import { atlasRepository, type SavedRouteRecord } from '../db/repository';
import { useLangStore, type Lang } from './i18n';
import { GROUPS, type GroupId } from './data/categories';
import { collectionDef } from './data/collections';
import { knownCommunitySets } from './data/community-kinds';
import { DEFAULT_COMPANION_FILTERS, withMainBase, withoutMainBase, type CompanionFilters } from './filters';

export type Section = 'home' | 'missions' | 'map' | 'db' | 'tools' | 'me';
export const SECTIONS: Section[] = ['home', 'missions', 'map', 'db', 'tools', 'me'];
/** Reference pages that open inside Missions (endings) or the Database (everything else). */
export type GuideId = 'endings' | 'side' | 'characters' | 'codes' | 'weapons' | 'vehicles' | 'trophies' | 'cheats' | 'glitches' | 'tips' | 'secrets';
export type ToolId =
  | 'nearby'
  | 'route'
  | 'progress'
  | 'money'
  | 'coords'
  | 'session'
  | 'secrets'
  | 'cards'
  | 'grid'
  | 'random'
  | 'measure'
  | 'compare-areas'
  | 'compare';

export interface ComparePreset {
  kind: 'car' | 'weapon';
  ids: string[];
}

export interface CompanionSettings {
  lang: Lang;
  /** 0 hides descriptions that may spoil; 1 shows them; 2 adds consequences; 3 shows everything. */
  spoilerLevel: 0 | 1 | 2 | 3;
  chapter: number | null;
  platform: 'ps5' | 'xbox' | null;
  gameVersion: string;
  /** auto: poster with place names in the overview, the sharper Atlas drawing up close. */
  /** own: the companion's own drawing of the community map, as tiles. */
  basemap: 'auto' | 'game' | 'own' | 'atlas' | 'poster';
  communityLayer: boolean;
  /** Draw every marker as its own icon at any zoom instead of grouping them. */
  showAllMarkers: boolean;
  /** Names of regions, towns and districts written on the map. */
  mapNames: boolean;
  /** Short "how to use" sheets the reader has already seen, so each opens by itself only once. */
  helpSeen: string[];
}

export const DEFAULT_SETTINGS: CompanionSettings = {
  lang: 'ru',
  spoilerLevel: 0,
  chapter: null,
  platform: null,
  gameVersion: '',
  basemap: 'auto',
  communityLayer: false,
  showAllMarkers: false,
  mapNames: true,
  helpSeen: [],
};

export interface FilterPreset {
  id: string;
  name: string;
  filters: CompanionFilters;
  createdAt: string;
}

export interface ActiveRoute {
  ids: string[];
  order: string[];
  visited: string[];
  legs: number[];
  total: number;
  start: Position | null;
}

export interface MapViewState {
  x: number;
  y: number;
  zoom: number;
}

export type PickMode = null | 'nearby' | 'route-start' | 'measure-a' | 'measure-b';

interface CompanionState {
  ready: boolean;
  section: Section;
  /** Where "Back" on the map returns to. */
  returnTo: Section | null;
  dbGroup: GroupId | null;
  /** True while the database shows the filtered list instead of the group overview. */
  dbList: boolean;
  tool: ToolId | null;
  /** What the comparison tool opens with: cars or guns, and the ones already picked. */
  compare: ComparePreset | null;
  /** Poster image in use: the bundled one, the owner's own file, or none. */
  posterUrl: string | null;
  posterCustom: boolean;
  missionId: string | null;
  guide: GuideId | null;
  /** A record to scroll to and open on the current guide page, e.g. a glitch id. */
  guideFocus: string | null;
  /** The guide record a mission or side-mission page was opened from: "Back" returns to it. */
  origin: { section: Section; guide: GuideId; guideFocus: string } | null;
  page: 'sources' | 'backup' | 'settings' | 'about' | 'poster' | 'base' | null;
  /** Set when the credits page was opened from a record: its sources come first, Back returns there. */
  sourceFocus: { ids: string[]; back: { section: Section; page: CompanionState['page']; placeId: string | null } } | null;
  searchOpen: boolean;
  searchSeed: string;
  sheet: 'filters' | 'layers' | 'help' | null;
  /** Which "how to use" sheet is open. */
  helpTopic: string | null;
  filters: CompanionFilters;
  hiddenKinds: string[];
  found: Record<string, string>;
  settings: CompanionSettings;
  history: string[];
  recent: string[];
  presets: FilterPreset[];
  routes: SavedRouteRecord[];
  mapView: MapViewState | null;
  /** Raised each time a screen asks the map to show the whole state; the map fits once per raise. */
  mapFit: number;
  nearby: { center: Position | null; radius: number };
  measure: { a: Position | null; b: Position | null };
  route: ActiveRoute | null;
  routeDraft: string[];
  routeStart: Position | null;
  pick: PickMode;
  revealed: Record<string, true>;
  toast: { text: string; id: number } | null;
  storageError: string;
}

export const useCompanion = create<CompanionState>(() => ({
  ready: false,
  section: 'home',
  returnTo: null,
  dbGroup: null,
  dbList: false,
  tool: null,
  compare: null,
  posterUrl: null,
  posterCustom: false,
  missionId: null,
  guide: null,
  guideFocus: null,
  origin: null,
  page: null,
  sourceFocus: null,
  searchOpen: false,
  searchSeed: '',
  sheet: null,
  helpTopic: null,
  filters: DEFAULT_COMPANION_FILTERS,
  hiddenKinds: [],
  found: {},
  settings: DEFAULT_SETTINGS,
  history: [],
  recent: [],
  presets: [],
  routes: [],
  mapView: null,
  mapFit: 0,
  nearby: { center: null, radius: 300 },
  measure: { a: null, b: null },
  route: null,
  routeDraft: [],
  routeStart: null,
  pick: null,
  revealed: {},
  toast: null,
  storageError: '',
}));

const set = useCompanion.setState;
const get = useCompanion.getState;

let toastId = 0;
export function toast(text: string): void {
  const id = ++toastId;
  set({ toast: { text, id } });
  setTimeout(() => {
    if (get().toast?.id === id) set({ toast: null });
  }, 2600);
}

function storageFailed(): void {
  set({
    storageError:
      useLangStore.getState().lang === 'ru'
        ? 'Не удалось сохранить на устройстве. Проверьте свободное место и настройки хранения в браузере.'
        : 'Could not save to this device. Check free space and browser storage settings.',
  });
}

function putKv(key: string, value: unknown): void {
  if (!get().ready) return;
  void atlasRepository.kv.put({ key, value }).catch(storageFailed);
}

// ---------- sanitizers: stored and imported values are never trusted as-is ----------

const GROUP_IDS = new Set<string>(GROUPS.map((group) => group.id));
const safeText = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '');
const safeId = (value: unknown): string | null =>
  typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,127}$/.test(value) ? value : null;
const idList = (value: unknown, max: number): string[] =>
  Array.isArray(value)
    ? [...new Set(value.map(safeId).filter((item): item is string => item !== null))].slice(0, max)
    : [];
const finite = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);
export const isIsoTime = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value) && Number.isFinite(Date.parse(value));

export function sanitizeFilters(input: unknown): CompanionFilters {
  const item = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const datasets = Array.isArray(item.datasets)
    ? (['leonida', 'gtadb', 'personal'] as const).filter((dataset) => (item.datasets as unknown[]).includes(dataset))
    : DEFAULT_COMPANION_FILTERS.datasets;
  return {
    query: safeText(item.query, 250),
    datasets: datasets.length ? [...datasets] : [...DEFAULT_COMPANION_FILTERS.datasets],
    groups: Array.isArray(item.groups)
      ? (item.groups.filter((group) => typeof group === 'string' && GROUP_IDS.has(group)) as GroupId[])
      : [],
    categories: Array.isArray(item.categories)
      ? item.categories.filter((value): value is string => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(value)).slice(0, 400)
      : [],
    collection: typeof item.collection === 'string' && collectionDef(item.collection) ? item.collection : null,
    regions: Array.isArray(item.regions)
      ? item.regions.filter((value): value is string => typeof value === 'string' && value.length <= 80).slice(0, 60)
      : [],
    found: item.found === 'found' || item.found === 'missing' ? item.found : 'all',
    favoritesOnly: item.favoritesOnly === true,
    withNotes: item.withNotes === true,
    withDescription: item.withDescription === true,
    trackableOnly: item.trackableOnly === true,
    bareCommunity: item.bareCommunity === true,
    communitySets: Array.isArray(item.communitySets) ? knownCommunitySets(item.communitySets) : [],
  };
}

export function sanitizeSettings(input: unknown): CompanionSettings {
  const item = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const chapter = finite(item.chapter);
  return {
    lang: item.lang === 'en' ? 'en' : 'ru',
    spoilerLevel: item.spoilerLevel === 1 || item.spoilerLevel === 2 || item.spoilerLevel === 3 ? item.spoilerLevel : 0,
    chapter: chapter !== null && Number.isInteger(chapter) && chapter >= 1 && chapter <= 99 ? chapter : null,
    platform: item.platform === 'ps5' || item.platform === 'xbox' ? item.platform : null,
    gameVersion: safeText(item.gameVersion, 40),
    basemap: item.basemap === 'atlas' || item.basemap === 'poster' || item.basemap === 'game' || item.basemap === 'own' ? item.basemap : 'auto',
    communityLayer: item.communityLayer === true,
    showAllMarkers: item.showAllMarkers === true,
    mapNames: item.mapNames !== false,
    helpSeen: Array.isArray(item.helpSeen) ? [...new Set(item.helpSeen.filter((id): id is string => typeof id === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(id)))].slice(0, 40) : [],
  };
}

export function sanitizePresets(input: unknown): FilterPreset[] {
  if (!Array.isArray(input)) return [];
  const result: FilterPreset[] = [];
  for (const value of input.slice(0, 100)) {
    const item = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
    const id = safeId(item.id);
    const name = safeText(item.name, 80).trim();
    if (!id || !name) continue;
    result.push({
      id,
      name,
      filters: sanitizeFilters(item.filters),
      createdAt: isIsoTime(item.createdAt) ? item.createdAt : new Date().toISOString(),
    });
  }
  return result;
}

export function sanitizeRoutes(input: unknown): SavedRouteRecord[] {
  if (!Array.isArray(input)) return [];
  const result: SavedRouteRecord[] = [];
  const seen = new Set<string>();
  for (const value of input.slice(0, 200)) {
    const item = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
    const id = safeId(item.id);
    const name = safeText(item.name, 80).trim();
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    const placeIds = idList(item.placeIds, 2000);
    const now = new Date().toISOString();
    result.push({
      id,
      name,
      placeIds,
      visited: idList(item.visited, 2000).filter((placeId) => placeIds.includes(placeId)),
      createdAt: isIsoTime(item.createdAt) ? item.createdAt : now,
      updatedAt: isIsoTime(item.updatedAt) ? item.updatedAt : now,
    });
  }
  return result;
}

export function sanitizeFound(input: unknown, limit = 200_000): Record<string, string> {
  const result: Record<string, string> = {};
  if (!Array.isArray(input)) return result;
  for (const value of input.slice(0, limit)) {
    const item = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
    const id = safeId(item.placeId);
    if (!id || !isIsoTime(item.foundAt)) continue;
    const previous = result[id];
    if (!previous || item.foundAt < previous) result[id] = item.foundAt;
  }
  return result;
}

function sanitizeMapView(input: unknown): MapViewState | null {
  const item = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const x = finite(item.x);
  const y = finite(item.y);
  const zoom = finite(item.zoom);
  return x !== null && y !== null && zoom !== null && zoom >= -7 && zoom <= 3 ? { x, y, zoom } : null;
}

function sanitizeActiveRoute(input: unknown): ActiveRoute | null {
  const item = (input && typeof input === 'object' ? input : null) as Record<string, unknown> | null;
  if (!item) return null;
  const order = idList(item.order, 2000);
  if (!order.length) return null;
  const startItem = (item.start && typeof item.start === 'object' ? item.start : null) as Record<string, unknown> | null;
  const sx = finite(startItem?.x);
  const sy = finite(startItem?.y);
  return {
    ids: idList(item.ids, 2000),
    order,
    visited: idList(item.visited, 2000),
    legs: Array.isArray(item.legs) ? item.legs.map(finite).filter((value): value is number => value !== null) : [],
    total: finite(item.total) ?? 0,
    start: sx !== null && sy !== null ? { x: sx, y: sy } : null,
  };
}

// ---------- hydration ----------

let hydration = 0;
/** Loads companion data from the active Atlas workspace database. Safe to call again. */
export async function hydrateCompanion(): Promise<void> {
  const request = ++hydration;
  const repository = atlasRepository;
  try {
    const [foundRows, kvRows, routeRows] = await Promise.all([
      repository.found.toArray(),
      repository.kv.toArray(),
      repository.routes.toArray(),
    ]);
    if (request !== hydration || repository !== atlasRepository) return;
    const kv = new Map(kvRows.map((row) => [row.key, row.value]));
    const settings = sanitizeSettings(kv.get('settings'));
    useLangStore.setState({ lang: settings.lang });
    if (typeof document !== 'undefined') document.documentElement.lang = settings.lang;
    set({
      ready: true,
      storageError: '',
      found: sanitizeFound(foundRows),
      settings,
      history: Array.isArray(kv.get('history'))
        ? (kv.get('history') as unknown[]).map((value) => safeText(value, 250)).filter(Boolean).slice(0, 20)
        : [],
      recent: idList(kv.get('recent'), 30),
      presets: sanitizePresets(kv.get('presets')),
      hiddenKinds: Array.isArray(kv.get('hiddenKinds'))
        ? (kv.get('hiddenKinds') as unknown[]).filter((value): value is string => typeof value === 'string').slice(0, 400)
        : [],
      mapView: sanitizeMapView(kv.get('mapView')),
      route: sanitizeActiveRoute(kv.get('activeRoute')),
      routes: sanitizeRoutes(routeRows),
    });
  } catch {
    if (request !== hydration) return;
    // The app stays usable for browsing; progress simply cannot be stored in this browser.
    set({ ready: true });
    storageFailed();
  }
}

// ---------- navigation ----------

export function go(section: Section, extra: Partial<CompanionState> = {}): void {
  // Moving to another section drops a "this base alone" view, so the map and the lists are not left
  // showing only community places. "Show on the map" (showMap) keeps it on purpose.
  set({ section, returnTo: null, page: null, sourceFocus: null, sheet: null, pick: null, missionId: null, guide: null, guideFocus: null, origin: null, filters: withMainBase(get().filters), ...extra });
}

/** "Back" on a mission or side-mission page: to the record that led here, else to the mission list. */
export function backFromMission(): void {
  const origin = get().origin;
  if (origin) go(origin.section, { guide: origin.guide, guideFocus: origin.guideFocus });
  else go('missions');
}

/** Opens the map on the whole state with only these filters on: for "show them all" buttons. */
export function showAllOnMap(filters: CompanionFilters): void {
  go('map', { filters, mapFit: get().mapFit + 1 });
}

/** Opens the comparison tool with these cars or guns already picked. */
export function openCompare(kind: ComparePreset['kind'], ids: string[]): void {
  go('tools', { tool: 'compare', compare: { kind, ids: ids.slice(0, 3) } });
}

export function openSearch(seed = ''): void {
  set({ searchOpen: true, searchSeed: seed });
}

export function closeSearch(): void {
  set({ searchOpen: false });
}

/** Opens the map and remembers where the user came from, so "Back" restores that screen. */
/**
 * Opens the one page that names every source and project the app is built on. Called from a
 * record, it lists that record's sources first and remembers where to return.
 */
export function openSources(ids: readonly string[] = [], placeId: string | null = null): void {
  const state = useCompanion.getState();
  set({
    sourceFocus: { ids: [...new Set(ids)], back: { section: state.section, page: state.page === 'sources' ? null : state.page, placeId } },
    section: 'me',
    page: 'sources',
    sheet: null,
    searchOpen: false,
  });
}

/** Leaves the credits page; returns the place whose card should be reopened, if any. */
export function closeSources(): string | null {
  const focus = useCompanion.getState().sourceFocus;
  if (!focus) {
    set({ page: null });
    return null;
  }
  set({ sourceFocus: null, section: focus.back.section, page: focus.back.page });
  return focus.back.placeId;
}

export function showMap(from?: Section | null): void {
  const state = get();
  const origin = from === undefined ? state.section : from;
  set({ section: 'map', returnTo: origin && origin !== 'map' ? origin : state.returnTo, page: null, sheet: null, searchOpen: false });
}

export function backFromMap(): void {
  const state = get();
  set({ section: state.returnTo ?? 'home', returnTo: null, pick: null });
}

// ---------- progress ----------

export function isFound(id: string): boolean {
  return Boolean(get().found[id]);
}

export function toggleFound(id: string): void {
  const safe = safeId(id);
  if (!safe) return;
  const found = { ...get().found };
  if (found[safe]) {
    delete found[safe];
    set({ found });
    if (get().ready) void atlasRepository.found.delete(safe).catch(storageFailed);
  } else {
    const foundAt = new Date().toISOString();
    found[safe] = foundAt;
    set({ found });
    if (get().ready) void atlasRepository.found.put({ placeId: safe, foundAt }).catch(storageFailed);
  }
}

export function setFoundMany(ids: readonly string[], value: boolean): void {
  const found = { ...get().found };
  const foundAt = new Date().toISOString();
  const changed: string[] = [];
  for (const id of ids) {
    const safe = safeId(id);
    if (!safe || Boolean(found[safe]) === value) continue;
    if (value) found[safe] = foundAt;
    else delete found[safe];
    changed.push(safe);
  }
  if (!changed.length) return;
  set({ found });
  if (!get().ready) return;
  const write: Promise<unknown> = value
    ? atlasRepository.found.bulkPut(changed.map((placeId) => ({ placeId, foundAt })))
    : atlasRepository.found.bulkDelete(changed);
  void write.catch(storageFailed);
}

// ---------- settings, history, presets ----------

export function updateSettings(patch: Partial<CompanionSettings>): void {
  const settings = sanitizeSettings({ ...get().settings, ...patch });
  set({ settings });
  useLangStore.setState({ lang: settings.lang });
  // Browsers and translators read the page language from here.
  if (typeof document !== 'undefined') document.documentElement.lang = settings.lang;
  putKv('settings', settings);
}

export function pushHistory(query: string): void {
  const value = query.trim().slice(0, 250);
  if (value.length < 2) return;
  const history = [value, ...get().history.filter((item) => item.toLowerCase() !== value.toLowerCase())].slice(0, 12);
  set({ history });
  putKv('history', history);
}

export function clearHistory(): void {
  set({ history: [] });
  putKv('history', []);
}

export function pushRecent(id: string): void {
  const recent = [id, ...get().recent.filter((item) => item !== id)].slice(0, 12);
  set({ recent });
  putKv('recent', recent);
}

export function setFilters(patch: Partial<CompanionFilters>): void {
  set({ filters: { ...get().filters, ...patch } });
}

export function resetFilters(): void {
  // The choice to add the community base to the lists survives a reset; a view of another base alone does not.
  const current = get().filters;
  set({ filters: { ...DEFAULT_COMPANION_FILTERS, datasets: withoutMainBase(current) ? DEFAULT_COMPANION_FILTERS.datasets : current.datasets, bareCommunity: current.bareCommunity } });
}

export function savePreset(name: string): void {
  const trimmed = name.trim().slice(0, 80);
  if (!trimmed) return;
  const preset: FilterPreset = {
    id: `preset-${Date.now().toString(36)}`,
    name: trimmed,
    filters: sanitizeFilters(get().filters),
    createdAt: new Date().toISOString(),
  };
  const presets = [preset, ...get().presets].slice(0, 100);
  set({ presets });
  putKv('presets', presets);
}

export function deletePreset(id: string): void {
  const presets = get().presets.filter((preset) => preset.id !== id);
  set({ presets });
  putKv('presets', presets);
}

export function setHiddenKinds(hiddenKinds: string[]): void {
  set({ hiddenKinds });
  putKv('hiddenKinds', hiddenKinds);
}

export function rememberMapView(view: MapViewState): void {
  const previous = get().mapView;
  if (previous && Math.abs(previous.x - view.x) < 1 && Math.abs(previous.y - view.y) < 1 && previous.zoom === view.zoom) return;
  set({ mapView: view });
  putKv('mapView', view);
}

// ---------- routes ----------

export function setActiveRoute(route: ActiveRoute | null): void {
  set({ route });
  putKv('activeRoute', route);
}

export function toggleRouteDraft(id: string): void {
  const draft = get().routeDraft;
  set({ routeDraft: draft.includes(id) ? draft.filter((item) => item !== id) : [...draft, id].slice(0, 400) });
}

export function toggleVisited(id: string): void {
  const route = get().route;
  if (!route) return;
  const visited = route.visited.includes(id) ? route.visited.filter((item) => item !== id) : [...route.visited, id];
  setActiveRoute({ ...route, visited });
}

export function saveRoute(name: string): void {
  const route = get().route;
  const trimmed = name.trim().slice(0, 80);
  if (!route || !trimmed) return;
  const now = new Date().toISOString();
  const record: SavedRouteRecord = {
    id: `route-${Date.now().toString(36)}`,
    name: trimmed,
    placeIds: route.order,
    visited: route.visited,
    createdAt: now,
    updatedAt: now,
  };
  set({ routes: [record, ...get().routes] });
  if (get().ready) void atlasRepository.routes.put(record).catch(storageFailed);
}

export function deleteRoute(id: string): void {
  set({ routes: get().routes.filter((route) => route.id !== id) });
  if (get().ready) void atlasRepository.routes.delete(id).catch(storageFailed);
}

export function reveal(key: string): void {
  set({ revealed: { ...get().revealed, [key]: true } });
}
