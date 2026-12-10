import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LayerDefinition, Position } from '../../domain/types';
import MapView, { type MapRailApi, type MapText } from '../../features/map/MapView';
import { useMapStore, usePersistenceStore, useUiStore, useUserStore } from '../../stores/atlas';
import { useData } from '../context';
import { GROUPS } from '../data/categories';
import { nameOf, useDescriptions } from '../data/descriptions';
import { LEONIDA_LAYER_PREFIX } from '../data/points';
import { GAME_MAP } from '../gamemap';
import { OWN_MAP } from '../ownmap';
import georef from '../data/poster-georef.json';
import { activeFilterCount, applyFilters, toggleValue } from '../filters';
import { distance, formatDistance, formatPosition } from '../geo/coordinates';
import { buildMapNames, mapLabels } from '../geo/map-names';
import { findNearby } from '../geo/nearby';
import { formatNumber, pluralRu, useL, useLangStore } from '../i18n';
import {
  backFromMap,
  go,
  openSearch,
  rememberMapView,
  resetFilters,
  setFilters,
  useCompanion,
  updateSettings,
  type Section, openSources } from '../store';
import { openPlace } from './actions';
import { openHelp } from './Help';
import { Icon } from './Icon';
import { Chip } from './primitives';

const SECTION_NAME: Record<Section, [string, string]> = {
  home: ['Главная', 'Home'],
  missions: ['Миссии', 'Missions'],
  map: ['Карта', 'Map'],
  db: ['База', 'Database'],
  tools: ['Инструменты', 'Tools'],
  me: ['Моя игра', 'My game'],
};

const POSTER = {
  bounds: georef.gameBounds,
  alt: 'Leonida poster registered to game coordinates',
  className: 'atlas-poster-basemap',
};

/**
 * Shows the whole state when another screen asks for it ("show all of these on the map").
 * It waits until the map is on screen and has taken its real size: a moment ago it was hidden.
 */
function FitOnRequest({ api }: { api: MapRailApi }) {
  const request = useCompanion((state) => state.mapFit);
  const onMap = useCompanion((state) => state.section === 'map');
  const done = useRef(request);
  const fit = useRef(api.fit);
  useEffect(() => {
    fit.current = api.fit;
  });
  const ready = api.ready;
  useEffect(() => {
    if (request === done.current || !ready || !onMap) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        done.current = request;
        fit.current();
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [request, ready, onMap]);
  return null;
}

/** How many openings of the map show the names of the tool buttons, and for how long. */
const RAIL_TIPS_VISITS = 2;
const RAIL_TIPS_MS = 7000;

export function MapScreen() {
  const L = useL();
  const lang = useLangStore((state) => state.lang);
  const data = useData();
  const filters = useCompanion((state) => state.filters);
  const hiddenKinds = useCompanion((state) => state.hiddenKinds);
  const settings = useCompanion((state) => state.settings);
  const found = data.context.found;
  const returnTo = useCompanion((state) => state.returnTo);
  const pick = useCompanion((state) => state.pick);
  const nearby = useCompanion((state) => state.nearby);
  const measure = useCompanion((state) => state.measure);
  const route = useCompanion((state) => state.route);
  const routeDraft = useCompanion((state) => state.routeDraft);
  const initialView = useCompanion((state) => state.mapView);
  const storeLayers = useMapStore((state) => state.layers);
  const selectedId = useMapStore((state) => state.selectedId);
  const focus = useMapStore((state) => state.focus);
  const editorMode = useMapStore((state) => state.editorMode);
  const preferences = useUserStore((state) => state.preferences);
  const ready = usePersistenceStore((state) => state.ready);

  // The five tool buttons carry only icons. The first two times the map is opened their names
  // stand next to them for a few seconds: that teaches the buttons without a page of text.
  const onMap = useCompanion((state) => state.section === 'map');
  const [railTips, setRailTips] = useState(false);
  useEffect(() => {
    if (!onMap || !ready) return;
    const seen = useCompanion.getState().settings.helpSeen;
    const shown = seen.filter((id) => id.startsWith('rail-tips-')).length;
    if (shown >= RAIL_TIPS_VISITS) return;
    updateSettings({ helpSeen: [...seen, `rail-tips-${shown + 1}`] });
    setRailTips(true);
    const timer = window.setTimeout(() => setRailTips(false), RAIL_TIPS_MS);
    return () => {
      window.clearTimeout(timer);
      setRailTips(false);
    };
  }, [onMap, ready]);

  // Without a base of its own the map would be empty, so the community places are shown then.
  const communityLayer = settings.communityLayer || data.stats.total === 0;
  const mapFilters = useMemo(
    () =>
      communityLayer && !filters.datasets.includes('gtadb') && !filters.groups.length && !filters.categories.length
        ? { ...filters, datasets: [...filters.datasets, 'gtadb' as const] }
        : filters,
    [filters, communityLayer],
  );
  const filtered = useMemo(() => applyFilters(data.all, mapFilters, data.context), [data.all, data.context, mapFilters]);
  const russianNames = useDescriptions((state) => state.names);
  // The map engine labels markers with `title`, so it gets copies named in the chosen language.
  const places = useMemo(
    () =>
      lang === 'ru' && russianNames
        ? filtered.map((place) => {
            const named = nameOf(place, lang, russianNames);
            return named.translated ? { ...place, title: named.text } : place;
          })
        : filtered,
    [filtered, lang, russianNames],
  );
  const layers = useMemo<LayerDefinition[]>(() => {
    const hidden = new Set(hiddenKinds);
    return storeLayers.map((layer) => {
      if (layer.id.startsWith(LEONIDA_LAYER_PREFIX))
        return { ...layer, visible: !hidden.has(layer.id.slice(LEONIDA_LAYER_PREFIX.length)) };
      if (layer.id === 'personal') return { ...layer, visible: true };
      return { ...layer, visible: mapFilters.datasets.includes('gtadb') };
    });
  }, [storeLayers, hiddenKinds, mapFilters.datasets]);

  const posterUrl = useCompanion((state) => state.posterUrl);
  const overlay = useMemo(
    // In "auto" the poster is the overview only: it gives way before it would have to be enlarged.
    () =>
      !posterUrl || settings.basemap === 'atlas' || settings.basemap === 'own' || (settings.basemap === 'game' && GAME_MAP)
        ? null
        : settings.basemap === 'poster'
          ? { ...POSTER, url: posterUrl }
          : { ...POSTER, url: posterUrl, ...(GAME_MAP ? { fadeFrom: -4, fadeTo: -3.25 } : { fadeFrom: -3.25, fadeTo: -2.25 }) },
    [settings.basemap, posterUrl],
  );
  const routeLine = useMemo(() => {
    if (!route) return null;
    const points = route.order
      .map((id) => data.byId.get(id)?.position)
      .filter((position): position is Position => Boolean(position));
    return route.start ? [route.start, ...points] : points;
  }, [route, data.byId]);
  const circle = useMemo(
    () => (nearby.center ? { center: nearby.center, radius: nearby.radius } : null),
    [nearby.center, nearby.radius],
  );
  const pins = useMemo(() => {
    const list: { id: string; position: Position; label: string }[] = [];
    if (measure.a) list.push({ id: 'a', position: measure.a, label: 'A' });
    if (measure.b) list.push({ id: 'b', position: measure.b, label: 'B' });
    if (route?.start) list.push({ id: 'start', position: route.start, label: 'S' });
    return list;
  }, [measure.a, measure.b, route?.start]);
  const nearbyCount = useMemo(
    () => (nearby.center ? findNearby(data.leonida, nearby.center, nearby.radius).length : 0),
    [nearby.center, nearby.radius, data.leonida],
  );

  const takePoint = useCallback((position: Position) => {
    const mode = useCompanion.getState().pick;
    if (!mode) return false;
    if (mode === 'nearby') useCompanion.setState({ pick: null, nearby: { ...useCompanion.getState().nearby, center: position } });
    else if (mode === 'measure-a') useCompanion.setState({ pick: 'measure-b', measure: { a: position, b: null } });
    else if (mode === 'measure-b') useCompanion.setState({ pick: null, measure: { ...useCompanion.getState().measure, b: position } });
    else if (mode === 'route-start') {
      go('tools', { tool: 'route' });
      useCompanion.setState({ routeStart: position });
    }
    return true;
  }, []);
  const select = useCallback(
    (id: string) => {
      const place = data.byId.get(id);
      if (!place) return;
      if (place.position && takePoint(place.position)) return;
      openPlace(place);
    },
    [data.byId, takePoint],
  );
  const placePosition = useCallback((position: Position) => {
    useMapStore.getState().setPosition(position);
    useUiStore.getState().setEditorOpen(true);
  }, []);
  const onViewport = useCallback(
    (view: { center: Position; zoom: number }) => rememberMapView({ x: view.center.x, y: view.center.y, zoom: view.zoom }),
    [],
  );

  const text = useMemo<Partial<MapText>>(
    () =>
      lang === 'ru'
        ? {
            inView: (count) => `${formatNumber(count, 'ru')} ${pluralRu(count, 'объект', 'объекта', 'объектов')} на экране`,
            grouped: 'Значки сгруппированы для скорости',
            zoomIn: 'Приблизить',
            zoomOut: 'Отдалить',
            fit: 'Показать весь штат',
            explore: (count) => `Группа: ${formatNumber(count, 'ru')} ${pluralRu(count, 'объект', 'объекта', 'объектов')}`,
            atPosition: (count) => `В этой точке: ${count}`,
            approximate: 'Положение приблизительное',
            useCenter: 'Поставить в центр экрана',
          }
        : lang === 'uz'
          ? {
              inView: (count) => `${formatNumber(count, 'uz')} ta obyekt ekranda`,
              grouped: 'Belgilar tezlik uchun guruhlangan',
              zoomIn: 'Yaqinlashtirish',
              zoomOut: 'Uzoqlashtirish',
              fit: 'Butun shtatni koʻrsatish',
              explore: (count) => `Guruh: ${formatNumber(count, 'uz')} ta obyekt`,
              atPosition: (count) => `Shu nuqtada: ${count}`,
              approximate: 'Joylashuv taxminiy',
              useCenter: 'Ekran markaziga qoʻyish',
            }
          : {},
    [lang],
  );

  // Names of regions, towns and districts: derived once from the loaded data, redrawn per language.
  const mapNames = useMemo(() => buildMapNames(data.all), [data.all]);
  const labels = useMemo(() => (settings.mapNames ? mapLabels(mapNames, lang) : undefined), [settings.mapNames, mapNames, lang]);

  const activeCount = activeFilterCount(filters);
  const pickText: Record<string, string> = {
    nearby: L('Нажмите на карту — покажу, что вокруг', 'Tap the map to see what is around'),
    'measure-a': L('Нажмите первую точку', 'Tap the first point'),
    'measure-b': L('Теперь вторую точку', 'Now the second point'),
    'route-start': L('Нажмите, откуда начать маршрут', 'Tap where the route starts'),
  };
  const visited = route ? route.visited.filter((id) => route.order.includes(id)).length : 0;

  // One column for every map button, so tools and zoom can never sit on top of each other.
  const rail = useCallback(
    (api: MapRailApi) => (
      <div className="lz-maprail">
        <FitOnRequest api={api} />
        <div className="lz-railwrap">
          {railTips ? (
            <ul className="lz-railtips" aria-hidden="true">
              {[L('Подсказки', 'Help'), L('Слои карты', 'Map layers'), L('Все значки', 'All markers'), L('Что рядом', 'Nearby'), L('Своя метка', 'My marker')].map((text) => (
                <li key={text}>
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          ) : null}
        <div className="lz-railgroup" role="group" aria-label={L('Инструменты карты', 'Map tools')}>
          <button aria-label={L('Как пользоваться картой', 'How to use the map')} onClick={() => openHelp('map')}>
            <Icon name="help" size={21} />
          </button>
          <button aria-label={L('Слои карты', 'Map layers')} onClick={() => useCompanion.setState({ sheet: 'layers' })}>
            <Icon name="stack-2" size={21} />
          </button>
          <button
            aria-label={L('Показать все значки сразу', 'Show every marker at once')}
            aria-pressed={settings.showAllMarkers}
            onClick={() => updateSettings({ showAllMarkers: !settings.showAllMarkers })}
          >
            <Icon name="grain" size={21} />
          </button>
          <button aria-label={L('Что рядом с точкой', 'What is near a point')} onClick={() => useCompanion.setState({ pick: 'nearby' })}>
            <Icon name="radar-2" size={21} />
          </button>
          <button
            disabled={!ready}
            aria-label={L('Поставить свою метку', 'Add my marker')}
            onClick={() => {
              useMapStore.getState().select(null);
              useMapStore.getState().setEditor('create');
            }}
          >
            <Icon name="map-pin-plus" size={21} />
          </button>
        </div>
        </div>
        <div className="lz-railgroup" role="group" aria-label={L('Масштаб', 'Zoom')}>
          <button aria-label={L('Приблизить', 'Zoom in')} disabled={!api.canZoomIn} onClick={api.zoomIn}>
            <Icon name="plus" size={22} />
          </button>
          <button aria-label={L('Отдалить', 'Zoom out')} disabled={!api.canZoomOut} onClick={api.zoomOut}>
            <Icon name="minus" size={22} />
          </button>
          <button aria-label={L('Показать весь штат', 'Show the whole state')} disabled={!api.ready} onClick={api.fit}>
            <Icon name="maximize" size={20} />
          </button>
        </div>
      </div>
    ),
    [L, ready, settings.showAllMarkers, railTips],
  );

  return (
    <div className="lz-mapscreen">
      <MapView
        places={places}
        layers={layers}
        selectedId={selectedId}
        focus={focus}
        editorMode={editorMode}
        preferences={preferences}
        onSelect={select}
        onPlacePosition={placePosition}
        onViewport={onViewport}
        overlay={overlay}
        tiles={
          // Until the user picks a basemap the own map is shown; "auto" with a poster keeps the game tiles under it.
          settings.basemap === 'atlas' || (settings.basemap === 'poster' && posterUrl)
            ? null
            : settings.basemap === 'game'
              ? (GAME_MAP ?? OWN_MAP)
              : settings.basemap === 'own' || !posterUrl
                ? (OWN_MAP ?? GAME_MAP)
                : GAME_MAP
        }
        initialView={initialView}
        foundIds={found}
        route={routeLine}
        circle={circle}
        pins={pins}
        onMapClick={takePoint}
        bottomInset={0.46}
        labelMinZoom={0.5}
        text={text}
        showAll={settings.showAllMarkers}
        labels={labels}
        labelAvoid=".lz-railgroup, .lz-maptop, .lz-mapcredit, .atlas-map-caption"
        rail={rail}
      />

      <button className="lz-mapcredit" onClick={() => openSources([])}>
        {L('Авторы данных', 'Data credits')}
      </button>
      <div className="lz-maptop">
        <div className="bar">
          {returnTo ? (
            <button className="lz-back" onClick={backFromMap}>
              <Icon name="chevron-left" size={20} />
              <span>{L(...SECTION_NAME[returnTo])}</span>
            </button>
          ) : null}
          <button className="lz-searchpill" onClick={() => openSearch()}>
            <Icon name="search" size={19} />
            <span>{L('Поиск по карте и базе', 'Search the map and database')}</span>
          </button>
          <button
            className="lz-iconbtn"
            aria-label={L('Фильтры', 'Filters')}
            onClick={() => useCompanion.setState({ sheet: 'filters' })}
          >
            <Icon name="adjustments-horizontal" size={21} />
            {activeCount ? <span className="lz-badge num">{activeCount}</span> : null}
          </button>
        </div>
        <div className="lz-chips">
          {activeCount ? (
            <Chip onClick={resetFilters}>
              <Icon name="x" size={15} />
              {L('Сбросить фильтры', 'Clear filters')}
            </Chip>
          ) : null}
          <Chip active={filters.found === 'missing'} onClick={() => setFilters({ found: filters.found === 'missing' ? 'all' : 'missing' })}>
            {L('Не найдено', 'Not found')}
          </Chip>
          {GROUPS.filter((group) => data.stats.byGroup.has(group.id)).map((group) => (
            <Chip
              key={group.id}
              color={group.color}
              active={filters.groups.includes(group.id)}
              onClick={() => setFilters({ groups: toggleValue(filters.groups, group.id) })}
            >
              {L(group.ru, group.en)}
            </Chip>
          ))}
        </div>
      </div>

      {editorMode !== 'none' ? (
        <div className="lz-mapbanner" role="status">
          <Icon name="map-pin" size={20} />
          <span className="grow">{L('Нажмите на карту, чтобы поставить метку', 'Tap the map to place your marker')}</span>
          <button className="lz-link" onClick={() => useMapStore.getState().setEditor('none')}>
            {L('Отмена', 'Cancel')}
          </button>
        </div>
      ) : pick ? (
        <div className="lz-mapbanner" role="status">
          <Icon name="current-location" size={20} />
          <span className="grow">{pickText[pick]}</span>
          <button className="lz-link" onClick={() => useCompanion.setState({ pick: null })}>
            {L('Отмена', 'Cancel')}
          </button>
        </div>
      ) : measure.a && measure.b ? (
        <div className="lz-mapbanner">
          <Icon name="ruler-measure" size={20} />
          <span className="grow">
            {L('По прямой', 'Straight line')}: <b className="num">{formatDistance(distance(measure.a, measure.b), lang)}</b>
          </span>
          <button className="lz-link" onClick={() => useCompanion.setState({ measure: { a: null, b: null } })}>
            {L('Убрать', 'Clear')}
          </button>
        </div>
      ) : nearby.center ? (
        <div className="lz-mapbanner">
          <Icon name="radar-2" size={20} />
          <button className="grow" style={{ minHeight: 28 }} onClick={() => go('tools', { tool: 'nearby' })}>
            {L('Вокруг', 'Around')} {formatPosition(nearby.center)}:{' '}
            <b className="num">
              {formatNumber(nearbyCount)} {L(pluralRu(nearbyCount, 'объект', 'объекта', 'объектов'), 'places')}
            </b>
            <span className="lz-link"> {L('Список', 'List')}</span>
          </button>
          <button
            className="lz-iconbtn is-plain"
            style={{ width: 32, height: 32 }}
            aria-label={L('Убрать круг', 'Clear the circle')}
            onClick={() => useCompanion.setState({ nearby: { ...nearby, center: null } })}
          >
            <Icon name="x" size={18} />
          </button>
        </div>
      ) : route ? (
        <div className="lz-mapbanner">
          <Icon name="route" size={20} />
          <button className="grow" style={{ minHeight: 28 }} onClick={() => go('tools', { tool: 'route' })}>
            {L('Маршрут', 'Route')}: <b className="num">{visited}</b> {L('из', 'of')} <b className="num">{route.order.length}</b>{' '}
            <span className="lz-link">{L('Открыть', 'Open')}</span>
          </button>
        </div>
      ) : routeDraft.length ? (
        <div className="lz-mapbanner">
          <Icon name="route" size={20} />
          <button className="grow" style={{ minHeight: 28 }} onClick={() => go('tools', { tool: 'route' })}>
            {L('В маршруте', 'In the route')}: <b className="num">{routeDraft.length}</b>{' '}
            <span className="lz-link">{L('Построить', 'Plan it')}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
