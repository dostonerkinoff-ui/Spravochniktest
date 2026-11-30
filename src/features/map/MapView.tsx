import { useEffect, useId, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import type { LayerDefinition, Place, Position, Preferences } from '../../domain/types';
import {
  BASEMAP_BOUNDS,
  INITIAL_BOUNDS,
  MAX_ZOOM,
  MIN_ZOOM,
  fromMapCoordinate,
  getFocusCenter,
  isPlaceablePosition,
  isValidPosition,
  toMapCoordinate,
  type MapBounds,
} from './coordinates';
import { ICONS, type IconName } from '../../companion/icons/icons.generated';
import { buildSpatialIndex, clusterPlaces, querySpatialIndex, type PlaceCluster } from './spatial';
import 'leaflet/dist/leaflet.css';
import './map.css';

export interface MapViewProps {
  places: Place[];
  layers: LayerDefinition[];
  selectedId: string | null;
  focus: { position: Position; requestId: number } | null;
  editorMode: 'none' | 'create' | 'move';
  preferences: Preferences;
  onSelect: (id: string) => void;
  onPlacePosition: (position: Position) => void;
  onViewport?: (viewport: { center: Position; zoom: number }) => void;
  /** A second raster drawn above the Atlas basemap, with its own game-unit bounds. */
  overlay?: {
    url: string;
    bounds: MapBounds;
    alt: string;
    className?: string;
    /** Fully visible up to this zoom… */
    fadeFrom?: number;
    /** …and fully transparent from this zoom on. */
    fadeTo?: number;
  } | null;
  /**
   * A tile pyramid drawn instead of the Atlas basemap. Level L has 4·2^L tiles of 256 px per
   * side, centred on the game's origin, so level 5 is one pixel per game unit.
   */
  tiles?: {
    url: (level: number, x: number, y: number) => string;
    bounds: MapBounds;
    minLevel: number;
    maxLevel: number;
  } | null;
  /** Restores a remembered camera instead of fitting the whole state. */
  initialView?: { x: number; y: number; zoom: number } | null;
  /** Places the user has marked as found are drawn subdued with a check. */
  foundIds?: ReadonlySet<string>;
  /** Straight segments between stops of a planned route. */
  route?: Position[] | null;
  /** Search radius drawn in game units. */
  circle?: { center: Position; radius: number } | null;
  /** Extra reference pins (measurement ends, a route start). */
  pins?: { id: string; position: Position; label: string }[];
  /** Plain map taps outside marker editing, e.g. to pick a point for a tool. */
  onMapClick?: (position: Position) => void;
  /** Share of the viewport covered by a bottom sheet; the focused place is kept above it. */
  bottomInset?: number;
  labelMinZoom?: number;
  text?: Partial<MapText>;
}

export interface MapText {
  inView: (count: number) => string;
  grouped: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  explore: (count: number) => string;
  atPosition: (count: number) => string;
  approximate: string;
  useCenter: string;
}

const DEFAULT_TEXT: MapText = {
  inView: (count) => `${count.toLocaleString()} places in view`,
  grouped: 'Grouped for map performance',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Show full source coverage',
  explore: (count) => `Explore ${count.toLocaleString()} places`,
  atPosition: (count) => `${count} places at this position`,
  approximate: 'Approximate community map',
  useCenter: 'Use map center',
};

function glyph(name: string | undefined): string | null {
  if (!name || !Object.hasOwn(ICONS, name)) return null;
  const filled = name.startsWith('filled:');
  // Generated at build time from the bundled icon set; never user-supplied markup.
  return `<svg viewBox="0 0 24 24" width="16" height="16" fill="${filled ? 'currentColor' : 'none'}" stroke="${filled ? 'none' : 'currentColor'}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name as IconName]}</svg>`;
}

function leafletBounds(bounds: MapBounds): L.LatLngBoundsExpression {
  return [
    [bounds.south, bounds.west],
    [bounds.north, bounds.east],
  ];
}

function markerIcon(
  group: PlaceCluster,
  layer: LayerDefinition | undefined,
  selected: boolean,
  found = false,
): L.DivIcon {
  const cluster = group.places.length > 1;
  const content = document.createElement('span');
  content.className = cluster ? 'atlas-cluster-face' : 'atlas-pin-face';
  content.style.setProperty('--pin-color', layer?.style.color ?? '#73cbbb');
  content.setAttribute('aria-hidden', 'true');
  const symbol = cluster ? null : glyph(layer?.icon);
  if (symbol) {
    content.classList.add('has-glyph');
    content.innerHTML = symbol;
    const size = selected ? 38 : 30;
    return L.divIcon({
      html: content,
      className: `atlas-map-marker is-glyph ${selected ? 'is-selected' : ''} ${found ? 'is-found' : ''}`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
  }
  content.textContent = cluster
    ? group.places.length.toLocaleString()
    : group.places[0]?.layerId === 'personal'
      ? group.places[0].tags.includes('star')
        ? '★'
        : group.places[0].tags.includes('flag')
          ? '⚑'
          : '•'
      : group.places[0]?.layerId === 'uncertain'
        ? '?'
        : '•';
  const size = cluster ? 38 : Math.max(24, (layer?.style.radius ?? 6) * 2 + 10);
  return L.divIcon({
    html: content,
    className: `atlas-map-marker ${cluster ? 'is-cluster' : ''} ${selected ? 'is-selected' : ''} ${group.places[0]?.layerId === 'regions' ? 'is-region' : ''}`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export default function MapView(props: MapViewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const callbacks = useRef(props);
  const [map, setMap] = useState<L.Map | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [mapError, setMapError] = useState<string | null>(null);
  const [previewPosition, setPreviewPosition] = useState<Position | null>(null);
  const [placementMessage, setPlacementMessage] = useState('');
  const [zoom, setZoom] = useState(-5);
  const [counts, setCounts] = useState({ places: 0, groups: 0, groupedForPerformance: false });
  const descriptionId = useId();
  const baseRef = useRef<L.ImageOverlay | null>(null);
  const index = useMemo(() => buildSpatialIndex(props.places), [props.places]);
  const text: MapText = { ...DEFAULT_TEXT, ...props.text };
  const textRef = useRef(text);
  useEffect(() => {
    textRef.current = text;
  });

  useEffect(() => {
    callbacks.current = props;
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let instance: L.Map | undefined;
    let observer: ResizeObserver | undefined;
    let resizeFrame = 0;
    setMapError(null);
    try {
      instance = L.map(host, {
        crs: L.CRS.Simple,
        minZoom: MIN_ZOOM,
        maxZoom: MAX_ZOOM,
        zoomSnap: 0.25,
        zoomDelta: 0.5,
        zoomControl: false,
        attributionControl: false,
        keyboard: true,
        scrollWheelZoom: true,
        touchZoom: true,
        doubleClickZoom: true,
        // Camera padding allows wide screens to center the occupied source extent. Data stays within BASEMAP_BOUNDS.
        maxBounds: L.latLngBounds(leafletBounds(BASEMAP_BOUNDS) as L.LatLngBoundsLiteral).pad(0.75),
        maxBoundsViscosity: 0.8,
        zoomAnimation: !callbacks.current.preferences.reducedMotion,
        fadeAnimation: !callbacks.current.preferences.reducedMotion,
        markerZoomAnimation: !callbacks.current.preferences.reducedMotion,
      });
      const activeMap = instance;
      const remembered = callbacks.current.initialView;
      if (remembered && isValidPosition(remembered))
        activeMap.setView(toMapCoordinate(remembered), remembered.zoom, { animate: false });
      else activeMap.fitBounds(leafletBounds(INITIAL_BOUNDS), { padding: [24, 24], animate: false });
      const base = import.meta.env.BASE_URL ?? '/';
      const overlay = L.imageOverlay(
        `${base.endsWith('/') ? base : `${base}/`}assets/gta6-leonida-atlas/basemap.svg`,
        leafletBounds(BASEMAP_BOUNDS),
        {
          interactive: false,
          alt: 'Approximate GTADB community reconstruction of Leonida',
          className: 'atlas-source-basemap',
        },
      ).addTo(activeMap);
      overlay.on('error', () =>
        setMapError(
          'The local basemap could not be loaded. Your saved places are still available.',
        ),
      );
      overlay.on('load', () => setMapError(null));
      baseRef.current = overlay;
      const reportViewport = () => {
        setZoom(activeMap.getZoom());
        callbacks.current.onViewport?.({
          center: fromMapCoordinate(activeMap.getCenter()),
          zoom: activeMap.getZoom(),
        });
      };
      activeMap.on('moveend zoomend', reportViewport);
      activeMap.on('click', (event: L.LeafletMouseEvent) => {
        if (callbacks.current.editorMode === 'none') {
          const tapped = fromMapCoordinate(event.latlng);
          if (isValidPosition(tapped)) callbacks.current.onMapClick?.(tapped);
          return;
        }
        const position = fromMapCoordinate(event.latlng);
        if (!isPlaceablePosition(position)) {
          setPlacementMessage('Choose a point inside the source map.');
          return;
        }
        setPreviewPosition(position);
        setPlacementMessage('Position chosen. Complete the marker details to save.');
        callbacks.current.onPlacePosition(position);
      });
      const resize = () => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => activeMap.invalidateSize({ pan: false }));
      };
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(resize);
        observer.observe(host);
      }
      reportViewport();
      setMap(activeMap);
      return () => {
        observer?.disconnect();
        cancelAnimationFrame(resizeFrame);
        overlay.off();
        activeMap.off('moveend zoomend', reportViewport);
        // Leaflet 1.9's uncancellable 250ms zoom fallback can outlive remove().
        // Clear its guard before the map pane is deleted; preserve internal unload cleanup.
        (activeMap as L.Map & { _animatingZoom?: boolean })._animatingZoom = false;
        activeMap.remove();
        activeMap.off();
      };
    } catch (error) {
      observer?.disconnect();
      cancelAnimationFrame(resizeFrame);
      instance?.remove();
      setMap(null);
      setMapError(
        error instanceof Error
          ? `Map unavailable: ${error.message}`
          : 'The map could not be initialized.',
      );
    }
  }, [attempt]);

  // Game map tiles take the place of the Atlas drawing: the drawing sits in a higher pane, so it
  // is made transparent while tiles are shown and comes back when they go.
  const tilesKey = props.tiles ? `${props.tiles.minLevel}:${props.tiles.maxLevel}:${props.tiles.url(0, 0, 0)}` : '';
  useEffect(() => {
    const spec = callbacks.current.tiles;
    const host = hostRef.current;
    if (!map || !spec) return;
    const layer = L.tileLayer('', {
      tileSize: 256,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      minNativeZoom: spec.minLevel - 5,
      maxNativeZoom: spec.maxLevel - 5,
      bounds: L.latLngBounds(leafletBounds(spec.bounds) as L.LatLngBoundsLiteral),
      keepBuffer: 1,
      className: 'atlas-game-tiles',
    });
    // CRS.Simple counts tiles from the origin; the pyramid counts them from its north-west corner.
    layer.getTileUrl = (coords: L.Coords) => {
      const level = coords.z + 5;
      const shift = 2 ** (level + 1);
      return spec.url(level, coords.x + shift, coords.y + shift);
    };
    // At fractional zooms neighbouring tiles leave hairline gaps; one pixel of overlap closes them.
    const grid = layer as unknown as { _initTile(tile: HTMLElement): void; getTileSize(): L.Point };
    const initTile = grid._initTile;
    grid._initTile = function (this: typeof grid, tile: HTMLElement) {
      initTile.call(this, tile);
      const size = this.getTileSize();
      tile.style.width = `${size.x + 1}px`;
      tile.style.height = `${size.y + 1}px`;
    };
    layer.addTo(map);
    baseRef.current?.setOpacity(0);
    host?.classList.add('has-game-tiles');
    return () => {
      layer.remove();
      baseRef.current?.setOpacity(1);
      host?.classList.remove('has-game-tiles');
    };
  }, [map, tilesKey]);

  // An optional second raster above the Atlas basemap. With fade zooms it shows in the overview
  // and gives way to the sharper Atlas drawing as the user zooms in.
  const overlayUrl = props.overlay?.url;
  const overlayFadeFrom = props.overlay?.fadeFrom;
  const overlayFadeTo = props.overlay?.fadeTo;
  useEffect(() => {
    const extra = callbacks.current.overlay;
    if (!map || !extra) return;
    const layer = L.imageOverlay(extra.url, leafletBounds(extra.bounds), {
      interactive: false,
      alt: extra.alt,
      className: extra.className ?? 'atlas-extra-basemap',
      zIndex: 2,
    }).addTo(map);
    const fade = () => {
      if (overlayFadeFrom === undefined || overlayFadeTo === undefined) {
        layer.setOpacity(1);
        return;
      }
      const share = (map.getZoom() - overlayFadeFrom) / (overlayFadeTo - overlayFadeFrom);
      layer.setOpacity(1 - Math.min(1, Math.max(0, share)));
    };
    fade();
    map.on('zoom zoomend', fade);
    return () => {
      map.off('zoom zoomend', fade);
      layer.remove();
    };
  }, [map, overlayUrl, overlayFadeFrom, overlayFadeTo]);

  useEffect(() => {
    if (!map) return;
    const shapes = L.layerGroup().addTo(map);
    if (props.circle && isValidPosition(props.circle.center))
      L.circle(toMapCoordinate(props.circle.center), {
        radius: props.circle.radius,
        className: 'atlas-radius',
        interactive: false,
      }).addTo(shapes);
    if (props.route && props.route.length > 1)
      L.polyline(props.route.filter(isValidPosition).map(toMapCoordinate), {
        className: 'atlas-route',
        interactive: false,
      }).addTo(shapes);
    for (const pin of props.pins ?? []) {
      if (!isValidPosition(pin.position)) continue;
      const face = document.createElement('span');
      face.textContent = pin.label;
      L.marker(toMapCoordinate(pin.position), {
        icon: L.divIcon({ html: face, className: 'atlas-tool-pin', iconSize: [28, 28], iconAnchor: [14, 14] }),
        interactive: false,
        keyboard: false,
        zIndexOffset: 1800,
      }).addTo(shapes);
    }
    return () => {
      shapes.clearLayers();
      shapes.remove();
    };
  }, [map, props.circle, props.route, props.pins]);

  useEffect(() => {
    if (!map) return;
    const markerGroup = L.layerGroup().addTo(map);
    const layersById = new Map(props.layers.map((layer) => [layer.id, layer]));
    let frame = 0;
    const renderMarkers = () => {
      markerGroup.clearLayers();
      const bounds = map.getBounds();
      const currentZoom = map.getZoom();
      const visible = querySpatialIndex(index, {
        west: bounds.getWest(),
        east: bounds.getEast(),
        south: bounds.getSouth(),
        north: bounds.getNorth(),
      }).filter((place) => {
        const layer = layersById.get(place.layerId);
        return (
          layer?.visible &&
          (layer.minZoom === undefined || currentZoom >= layer.minZoom) &&
          (layer.maxZoom === undefined || currentZoom <= layer.maxZoom)
        );
      });
      const groups = clusterPlaces(visible, {
        zoom: currentZoom,
        enabled: props.preferences.clusterMarkers,
        selectedId: props.selectedId,
      });
      setCounts((previous) => {
        const next = {
          places: visible.length,
          groups: groups.length,
          groupedForPerformance:
            !props.preferences.clusterMarkers && groups.length < visible.length,
        };
        return previous.places === next.places &&
          previous.groups === next.groups &&
          previous.groupedForPerformance === next.groupedForPerformance
          ? previous
          : next;
      });
      let labelCount = 0;
      for (const group of groups) {
        const place = group.places[0]!;
        const layer = layersById.get(place.layerId);
        const isCluster = group.places.length > 1;
        const selected = !isCluster && place.id === props.selectedId;
        const interactive = group.places.some(
          (member) => layersById.get(member.layerId)?.interactive,
        );
        const draggable = selected && place.evidence === 'personal' && props.editorMode === 'move';
        const title = isCluster
          ? textRef.current.explore(group.places.length)
          : `${place.title}${selected ? ', selected' : ''}`;
        const marker = L.marker(toMapCoordinate(group.position), {
          icon: markerIcon(group, layer, selected, !isCluster && Boolean(props.foundIds?.has(place.id))),
          title,
          alt: title,
          keyboard: interactive,
          interactive,
          draggable,
          autoPan: draggable,
          bubblingMouseEvents: false,
          riseOnHover: true,
          zIndexOffset: selected ? 1500 : (layer?.order ?? 0) * 5,
        }).addTo(markerGroup);
        const markerElement = marker.getElement();
        markerElement?.setAttribute('aria-label', title);
        if (interactive)
          markerElement?.addEventListener('keydown', (event) => {
            if (event.key === ' ') {
              event.preventDefault();
              event.stopPropagation();
              marker.fire('click');
            }
          });
        if (interactive) {
          marker.on('click', () => {
            if (callbacks.current.editorMode !== 'none') {
              setPreviewPosition(group.position);
              setPlacementMessage('Position chosen. Complete the marker details to save.');
              callbacks.current.onPlacePosition(group.position);
              return;
            }
            if (!isCluster) {
              callbacks.current.onSelect(place.id);
              return;
            }
            if (map.getZoom() < MAX_ZOOM) {
              map.setView(
                toMapCoordinate(group.position),
                Math.min(MAX_ZOOM, map.getZoom() + 1.5),
                { animate: !callbacks.current.preferences.reducedMotion },
              );
              return;
            }
            // Coincident source positions cannot separate through zoom; offer their records directly.
            const content = document.createElement('div');
            content.className = 'atlas-cluster-list';
            const heading = document.createElement('strong');
            heading.textContent = textRef.current.atPosition(group.places.length);
            content.append(heading);
            for (const member of group.places.slice(0, 30)) {
              if (!layersById.get(member.layerId)?.interactive) continue;
              const button = document.createElement('button');
              button.type = 'button';
              button.textContent = member.title;
              button.title = member.id;
              button.addEventListener('click', () => {
                callbacks.current.onSelect(member.id);
                map.closePopup();
              });
              content.append(button);
            }
            if (group.places.length > 30) {
              const note = document.createElement('p');
              note.textContent =
                'Showing the first 30 records. Search the catalogue to find any other place.';
              content.append(note);
            }
            L.popup({ maxWidth: 310, maxHeight: 280 })
              .setLatLng(toMapCoordinate(group.position))
              .setContent(content)
              .openOn(map);
          });
        }
        if (draggable) {
          marker.on('dragend', () => {
            const position = fromMapCoordinate(marker.getLatLng());
            if (!isPlaceablePosition(position)) {
              marker.setLatLng(toMapCoordinate(place.position!));
              setPlacementMessage('Choose a point inside the source map.');
              return;
            }
            setPreviewPosition(position);
            setPlacementMessage('Marker moved in preview. Save its details to keep this position.');
            callbacks.current.onPlacePosition(position);
          });
        }
        if (
          !isCluster &&
          props.preferences.showLabels &&
          labelCount < 65 &&
          (selected || place.layerId === 'regions' || currentZoom >= (props.labelMinZoom ?? -1))
        ) {
          const label = document.createElement('span');
          label.textContent = place.title;
          marker.bindTooltip(label, {
            permanent: true,
            direction: 'right',
            offset: [10, 0],
            className: `atlas-place-label ${selected ? 'is-selected' : ''}`,
          });
          labelCount++;
        }
      }
    };
    const scheduleRender = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(renderMarkers);
    };
    renderMarkers();
    map.on('moveend zoomend resize', scheduleRender);
    return () => {
      cancelAnimationFrame(frame);
      map.off('moveend zoomend resize', scheduleRender);
      markerGroup.clearLayers();
      markerGroup.remove();
    };
  }, [
    map,
    index,
    props.layers,
    props.selectedId,
    props.editorMode,
    props.preferences.clusterMarkers,
    props.preferences.showLabels,
    props.foundIds,
    props.labelMinZoom,
  ]);

  useEffect(() => {
    if (!map || !props.focus || !isValidPosition(props.focus.position)) return;
    const position = props.focus.position;
    const applyFocus = () => {
      const targetZoom = Math.max(map.getZoom(), -1.5);
      const center = getFocusCenter(
        position,
        targetZoom,
        map.getSize().y * ((callbacks.current.bottomInset ?? 0.44) / 0.44),
        (window.innerWidth <= 599 || callbacks.current.bottomInset !== undefined) &&
          callbacks.current.selectedId !== null,
      );
      map.setView(toMapCoordinate(center), targetZoom, {
        animate: !callbacks.current.preferences.reducedMotion,
      });
    };
    const followResize = () => {
      if (callbacks.current.selectedId) applyFocus();
    };
    applyFocus();
    map.on('resize', followResize);
    return () => {
      map.off('resize', followResize);
    };
  }, [map, props.focus, props.preferences.reducedMotion]);

  useEffect(() => {
    if (props.editorMode === 'none') {
      setPreviewPosition(null);
      setPlacementMessage('');
    }
    if (!map) return;
    if (props.editorMode === 'none') map.doubleClickZoom.enable();
    else map.doubleClickZoom.disable();
  }, [map, props.editorMode]);

  useEffect(() => {
    if (!map || !previewPosition || props.editorMode === 'none') return;
    const content = document.createElement('span');
    content.textContent = '+';
    content.setAttribute('aria-hidden', 'true');
    const preview = L.marker(toMapCoordinate(previewPosition), {
      icon: L.divIcon({
        className: 'atlas-position-preview',
        html: content,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      }),
      interactive: false,
      keyboard: false,
      zIndexOffset: 2000,
    }).addTo(map);
    return () => {
      preview.remove();
    };
  }, [map, previewPosition, props.editorMode]);

  const useMapCenter = () => {
    if (!map) return;
    const size = map.getSize();
    const center =
      window.innerWidth <= 599 && props.selectedId !== null
        ? map.containerPointToLatLng([size.x / 2, size.y * 0.28])
        : map.getCenter();
    const position = fromMapCoordinate(center);
    if (!isPlaceablePosition(position)) {
      setPlacementMessage('Pan to a point inside the source map.');
      return;
    }
    setPreviewPosition(position);
    setPlacementMessage('Map center chosen. Complete the marker details to save.');
    props.onPlacePosition(position);
  };

  return (
    <div className={`atlas-map-view ${props.editorMode !== 'none' ? 'is-editing' : ''}`}>
      <p id={descriptionId} className="map-sr-only">
        Interactive map using approximate game coordinates. Use arrow keys to pan and plus or minus
        to zoom. Select a map marker or use the searchable place list.
      </p>
      <div
        ref={hostRef}
        className="atlas-map-canvas"
        role="region"
        aria-label="Leonida interactive map"
        aria-describedby={descriptionId}
        tabIndex={0}
      />
      {props.editorMode !== 'none' ? (
        <div className="atlas-map-editor-hint">
          <button type="button" onClick={useMapCenter}>
            {text.useCenter}
          </button>
          <span className="map-sr-only" role="status">
            {placementMessage ||
              (props.editorMode === 'move'
                ? 'Choose the new marker position'
                : 'Choose a position for your marker')}
          </span>
        </div>
      ) : null}
      {props.editorMode !== 'none' ? (
        <div className="atlas-center-crosshair" aria-hidden="true">
          +
        </div>
      ) : null}
      <div className="atlas-map-navigation" aria-label="Map navigation">
        <button
          type="button"
          aria-label={text.zoomIn}
          title={text.zoomIn}
          disabled={!map || zoom >= MAX_ZOOM}
          onClick={() => map?.zoomIn(0.5, { animate: !props.preferences.reducedMotion })}
        >
          +
        </button>
        <button
          type="button"
          aria-label={text.zoomOut}
          title={text.zoomOut}
          disabled={!map || zoom <= MIN_ZOOM}
          onClick={() => map?.zoomOut(0.5, { animate: !props.preferences.reducedMotion })}
        >
          −
        </button>
        <button
          type="button"
          aria-label={text.fit}
          title={text.fit}
          disabled={!map}
          onClick={() =>
            map?.fitBounds(leafletBounds(INITIAL_BOUNDS), {
              padding: [24, 24],
              animate: !props.preferences.reducedMotion,
            })
          }
        >
          ⌖
        </button>
      </div>
      <div className="atlas-map-caption">
        <span>{text.inView(counts.places)}</span>
        {counts.groupedForPerformance ? <span>{text.grouped}</span> : null}
      </div>
      <div className="atlas-map-attribution">
        <a href="https://map.gtadb.org" target="_blank" rel="noreferrer">
          GTADB / Map GTA
        </a>
        <span> · </span>
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
          CC BY 4.0
        </a>
        <span> · {text.approximate}</span>
      </div>
      {mapError ? (
        <div className="atlas-map-error" role="alert">
          <span>{mapError}</span>
          <button type="button" onClick={() => setAttempt((value) => value + 1)}>
            Reload map
          </button>
        </div>
      ) : null}
    </div>
  );
}
