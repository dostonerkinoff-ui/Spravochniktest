import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { markerToPlace } from '../data/catalogue';
import { loadCommunity } from './data/community';
import { resolveRoute } from '../app/routes';
import { DEFAULT_LAYERS } from '../features/map/layers';
import { atlasRegistry } from '../plugins/registry';
import {
  hydrateUserData,
  useDomainStore,
  useMapStore,
  usePersistenceStore,
  useUiStore,
  useUserStore,
  useWorkspaceStore,
} from '../stores/atlas';
import type { Place } from '../domain/types';
import { registerLeonida } from './bootstrap';
import { CompanionDataProvider, computeStats, computeTowns, splitLeonida, type CompanionData } from './context';
import { sortKinds } from './data/categories';
import { APP_TITLE } from './brand';
import { LEONIDA_SOURCE_ID, MissingBaseError, kindOf } from './data/points';
import { Wordmark } from './ui/Wordmark';
import { useL, useLangStore } from './i18n';
import { SECTIONS, closeSearch, go, hydrateCompanion, openSearch, showMap, useCompanion, type Section } from './store';
import { withMainBase } from './filters';
import { IS_PREVIEW, openPlace } from './ui/actions';
import { BaseManager } from './ui/BaseManager';
import { Database } from './ui/Database';
import { FilterSheet } from './ui/FilterSheet';
import { Home } from './ui/Home';
import { Icon, type IconName } from './ui/Icon';
import { HelpSheet, type HelpTopic } from './ui/Help';
import { LayersSheet } from './ui/LayersSheet';
import { MapScreen } from './ui/MapScreen';
import { restorePoster } from './poster';
import { loadDescriptions, useDescriptions } from './data/descriptions';
import { Missions } from './ui/Missions';
import { MyGame, PosterPage } from './ui/MyGame';
import { PointSheet } from './ui/PointSheet';
import { SearchOverlay } from './ui/SearchOverlay';
import { Tools } from './ui/Tools';
import './companion.css';

const MarkerEditor = lazy(() => import('../features/editor/MarkerEditor'));
const ProjectPage = lazy(() => import('../features/project/ProjectPage'));

/** Called once by the entry point when LEONIDA (not the classic Atlas shell) is shown. */
export function registerCompanionSources(): void {
  for (const layer of DEFAULT_LAYERS) {
    if (!atlasRegistry.layers.has(layer.id)) atlasRegistry.registerLayer(layer);
  }
  // The sandbox preview ships without the Atlas community catalogue.
  if (!IS_PREVIEW && !atlasRegistry.sources.has('public'))
    atlasRegistry.registerDataSource({ id: 'public', load: loadCommunity });
  registerLeonida();
}

const TABS: { id: Section; icon: IconName; ru: string; en: string }[] = [
  { id: 'home', icon: 'home', ru: 'Главная', en: 'Home' },
  { id: 'missions', icon: 'list-check', ru: 'Миссии', en: 'Missions' },
  { id: 'map', icon: 'map-2', ru: 'Карта', en: 'Map' },
  { id: 'db', icon: 'category', ru: 'База', en: 'Database' },
  { id: 'tools', icon: 'tools', ru: 'Инструменты', en: 'Tools' },
  { id: 'me', icon: 'user-circle', ru: 'Моя игра', en: 'My game' },
];

let catalogue: Promise<{ places: Place[]; missingBase: boolean }> | undefined;
/** The point base is required; the Atlas community catalogue is optional. */
function loadEverything() {
  catalogue ??= Promise.allSettled(
    [...atlasRegistry.sources.entries()].map(async ([id, source]) => ({ id, places: await source.load() })),
  ).then((results) => {
    const places: Place[] = [];
    let leonida = false;
    let missingBase = false;
    for (const result of results) {
      if (result.status === 'fulfilled') {
        places.push(...result.value.places);
        if (result.value.id === LEONIDA_SOURCE_ID) leonida = true;
      } else if (result.reason instanceof MissingBaseError) missingBase = true;
    }
    if (!leonida && !missingBase) {
      catalogue = undefined;
      throw new Error('point base unavailable');
    }
    return { places, missingBase };
  });
  return catalogue;
}

/** Remembers that the owner chose to use the guide without a point base, so the prompt does not return on every launch. */
const SKIP_BASE_KEY = 'leonida:skip-base';
function baseSkipped(): boolean {
  try {
    return localStorage.getItem(SKIP_BASE_KEY) === '1';
  } catch {
    return false;
  }
}
function skipBase(): void {
  try {
    localStorage.setItem(SKIP_BASE_KEY, '1');
  } catch {
    /* Without storage the prompt simply comes back next time. */
  }
}

function sectionFromHash(): Section | null {
  const value = location.hash.replace(/^#/, '');
  return (SECTIONS as string[]).includes(value) ? (value as Section) : null;
}

export default function CompanionApp() {
  const L = useL();
  const [route, setRoute] = useState(() => resolveRoute(location.pathname, location.search));
  const appliedPlace = useRef(false);
  const places = useDomainStore((state) => state.places);
  const status = useDomainStore((state) => state.status);
  const markers = useUserStore((state) => state.markers);
  const favorites = useUserStore((state) => state.favorites);
  const notes = useUserStore((state) => state.notes);
  const reducedMotion = useUserStore((state) => state.preferences.reducedMotion);
  const section = useCompanion((state) => state.section);
  // The map starts where it was left, and that position is part of the saved state. The base of
  // places can be ready first; a map created then would open on the whole state and stay there.
  // So the map waits for the saved state, but not for ever: storage may be unavailable.
  const stateRead = useCompanion((state) => state.ready);
  const [waitedForState, setWaitedForState] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setWaitedForState(true), 3000);
    return () => window.clearTimeout(timer);
  }, []);
  const found = useCompanion((state) => state.found);
  const page = useCompanion((state) => state.page);
  const sheet = useCompanion((state) => state.sheet);
  const helpTopic = useCompanion((state) => state.helpTopic);
  const searchOpen = useCompanion((state) => state.searchOpen);
  const toastState = useCompanion((state) => state.toast);
  const needsBase = useCompanion((state) => state.needsBase);
  const selectedId = useMapStore((state) => state.selectedId);
  const draftPosition = useMapStore((state) => state.draftPosition);
  const editorOpen = useUiStore((state) => state.editorOpen);
  const workspaceRevision = useWorkspaceStore((state) => state.revision);
  const offline = usePersistenceStore((state) => state.offline);
  const scroll = useRef<HTMLDivElement>(null);
  const lang = useLangStore((state) => state.lang);
  const russian = useDescriptions((state) => state.ru);
  const russianNames = useDescriptions((state) => state.names);

  // Russian descriptions are a separate file: fetched only when Russian is the chosen language.
  useEffect(() => {
    if (lang === 'ru') void loadDescriptions();
  }, [lang]);

  const data = useMemo<CompanionData>(() => {
    const all = [...places, ...markers.map(markerToPlace)];
    const leonida = splitLeonida(all);
    const foundSet = new Set(Object.keys(found));
    const kinds = new Set<string>();
    for (const place of leonida) {
      const kind = kindOf(place);
      if (kind) kinds.add(kind);
    }
    return {
      all,
      byId: new Map(all.map((place) => [place.id, place])),
      leonida,
      context: {
        found: foundSet,
        favorites: new Set(favorites.map((item) => item.placeId)),
        notes: new Set(notes.map((item) => item.placeId)),
        russian,
        russianNames,
      },
      stats: computeStats(leonida, foundSet),
      kinds: sortKinds([...kinds]),
      towns: computeTowns(leonida),
    };
  }, [places, markers, found, favorites, notes, russian, russianNames]);

  useEffect(() => {
    document.title = APP_TITLE;
    useMapStore.getState().setLayers([...atlasRegistry.layers.values()]);
    void hydrateUserData().then(() => hydrateCompanion());
    void restorePoster();
    void loadEverything()
      .then((result) => {
        useCompanion.setState({ needsBase: result.missingBase && !baseSkipped() });
        useDomainStore.getState().setPlaces(result.places);
      })
      .catch(() => useDomainStore.getState().fail('load'));
    const initial = sectionFromHash();
    if (initial) useCompanion.setState({ section: initial });
    const network = (event: Event) => usePersistenceStore.setState({ offline: event.type === 'offline' });
    const pop = () => setRoute(resolveRoute(location.pathname, location.search));
    const hash = () => {
      const next = sectionFromHash();
      if (next && next !== useCompanion.getState().section) useCompanion.setState({ section: next, page: null, sheet: null });
    };
    const keyboard = (event: KeyboardEvent) => {
      const editing =
        event.target instanceof HTMLElement &&
        (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName) || event.target.isContentEditable);
      if (event.key === '/' && !editing) {
        event.preventDefault();
        openSearch();
      }
    };
    window.addEventListener('online', network);
    window.addEventListener('offline', network);
    window.addEventListener('popstate', pop);
    window.addEventListener('hashchange', hash);
    document.addEventListener('keydown', keyboard);
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('leonida-atlas-local') : null;
    channel?.addEventListener('message', () => {
      if (usePersistenceStore.getState().status !== 'saving') void hydrateUserData().then(() => hydrateCompanion());
    });
    const unlisten = atlasRegistry.on('saved', () =>
      channel?.postMessage({ workspaceId: useWorkspaceStore.getState().workspaceId }),
    );
    return () => {
      window.removeEventListener('online', network);
      window.removeEventListener('offline', network);
      window.removeEventListener('popstate', pop);
      window.removeEventListener('hashchange', hash);
      document.removeEventListener('keydown', keyboard);
      unlisten();
      channel?.close();
    };
  }, []);

  // A private workspace switch (optional account extension) swaps the database underneath.
  useEffect(() => {
    if (workspaceRevision > 0) void hydrateCompanion();
  }, [workspaceRevision]);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = String(reducedMotion);
  }, [reducedMotion]);

  // The section lives in the URL hash, so Back and reload keep the user's place.
  useEffect(() => {
    try {
      if (sectionFromHash() !== section) location.hash = section;
    } catch {
      /* A sandboxed frame may refuse; navigation still works in memory. */
    }
    scroll.current?.scrollTo(0, 0);
  }, [section]);

  // Opening a mission or a reference page starts it from the top.
  const missionId = useCompanion((state) => state.missionId);
  const guide = useCompanion((state) => state.guide);
  useEffect(() => {
    scroll.current?.scrollTo(0, 0);
  }, [missionId, guide]);

  // Deep link: ?place=<id> opens that place on the map once data is ready.
  useEffect(() => {
    if (appliedPlace.current || !route.placeId || status !== 'ready') return;
    const place = data.byId.get(route.placeId);
    if (!place) return;
    appliedPlace.current = true;
    openPlace(place);
    showMap(null);
  }, [route, status, data.byId]);

  const closeEditor = useCallback(() => {
    useUiStore.getState().setEditorOpen(false);
    useMapStore.getState().setEditor('none');
  }, []);
  const goShell = useCallback(() => {
    try {
      history.pushState({}, '', `${import.meta.env.BASE_URL}#${useCompanion.getState().section}`);
    } catch {
      /* Stay on the current URL. */
    }
    setRoute(resolveRoute(location.pathname, location.search));
  }, []);

  if (route.view === 'project' && !IS_PREVIEW)
    return (
      <Suspense fallback={<div className="full-loading">Loading project information…</div>}>
        <ProjectPage page={route.page} onClose={goShell} />
      </Suspense>
    );

  const hasSheet = Boolean(selectedId) && section === 'map';
  return (
    <CompanionDataProvider value={data}>
      <div className="lz" data-section={section} data-sheet={hasSheet}>
        <div className="lz-stage">
          {status === 'ready' && needsBase ? (
            <main className="lz-page">
              <div className="lz-col" style={{ display: 'grid', gap: 16, paddingTop: 24 }}>
                <Wordmark />
                <h1 style={{ font: '500 27px/1.2 var(--display)' }}>{L('Загрузите базу объектов', 'Load the point base')}</h1>
                <p className="lz-sub">
                  {L(
                    'База объектов в приложение не встроена: её файл хранится только у вас. Выберите ваш файл с координатами, и карта, поиск и инструменты заработают сразу. База сохранится на этом устройстве.',
                    'The point base is not built into the app: its file stays with you. Choose your coordinates file and the map, search and tools start working at once. The base is kept on this device.',
                  )}
                </p>
                <BaseManager first />
                <button
                  className="lz-btn is-quiet"
                  onClick={() => {
                    skipBase();
                    go('missions', { needsBase: false });
                  }}
                >
                  {L('Пока без карты: открыть миссии и справочник', 'Skip the map for now: open missions and the reference')}
                </button>
              </div>
            </main>
          ) : status === 'ready' ? (
            <>
              <div className="lz-mapwrap" hidden={section !== 'map'} aria-hidden={section !== 'map'}>
                {stateRead || waitedForState ? <MapScreen /> : null}
              </div>
              {section !== 'map' ? (
                <main className="lz-page" ref={scroll} key={section}>
                  {section === 'home' ? <Home /> : null}
                  {section === 'missions' ? <Missions /> : null}
                  {section === 'db' ? <Database /> : null}
                  {section === 'tools' ? <Tools /> : null}
                  {section === 'me' ? <MyGame /> : null}
                </main>
              ) : null}
            </>
          ) : status === 'error' ? (
            <div className="lz-loading" role="alert">
              <Icon name={offline ? 'wifi-off' : 'alert-triangle'} size={38} />
              <p>
                {L(
                  'Не удалось загрузить базу объектов. Проверьте соединение и попробуйте ещё раз — ваши отметки и заметки не затронуты.',
                  'The point base could not be loaded. Check the connection and try again: your marks and notes are untouched.',
                )}
              </p>
              <button className="lz-btn is-primary" onClick={() => location.reload()}>
                <Icon name="refresh" size={19} />
                {L('Повторить', 'Try again')}
              </button>
            </div>
          ) : (
            <div className="lz-loading" role="status">
              <Wordmark />
              <p>{L('Загружаю карту и базу объектов…', 'Loading the map and the point base…')}</p>
            </div>
          )}
        </div>

        <nav className="lz-tabs" aria-label={L('Разделы', 'Sections')} hidden={needsBase}>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              className="lz-tab"
              aria-current={section === tab.id ? 'page' : undefined}
              onClick={() => {
                closeSearch();
                if (tab.id === section) {
                  // A second tap on the active tab returns to that section's start.
                  useCompanion.setState({ page: null, tool: null, dbGroup: null, dbList: false, missionId: null, guide: null, guideFocus: null, filters: withMainBase(useCompanion.getState().filters) });
                  scroll.current?.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
                } else go(tab.id);
              }}
            >
              <Icon name={tab.icon} size={23} />
              <span>{L(tab.ru, tab.en)}</span>
            </button>
          ))}
        </nav>

        {status === 'ready' && !needsBase ? <PointSheet /> : null}
        {sheet === 'filters' ? (
          <FilterSheet
            onClose={() => useCompanion.setState({ sheet: null })}
            onShow={section === 'db' ? () => useCompanion.setState({ dbList: true }) : undefined}
          />
        ) : null}
        {sheet === 'layers' ? <LayersSheet onClose={() => useCompanion.setState({ sheet: null })} /> : null}
        {sheet === 'help' && helpTopic ? <HelpSheet topic={helpTopic as HelpTopic} onClose={() => useCompanion.setState({ sheet: null, helpTopic: null })} /> : null}
        {page === 'poster' ? <PosterPage /> : null}
        {searchOpen && status === 'ready' ? <SearchOverlay /> : null}
        <Suspense fallback={null}>{editorOpen ? <MarkerEditor position={draftPosition} onClose={closeEditor} /> : null}</Suspense>
        {toastState ? (
          <div className="lz-toast" role="status" key={toastState.id}>
            {toastState.text}
          </div>
        ) : null}
      </div>
    </CompanionDataProvider>
  );
}
