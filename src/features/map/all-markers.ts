import L from 'leaflet';
import { allMarkerSize } from './map-labels';
import type { Place, Position } from '../../domain/types';
import { toMapCoordinate } from './coordinates';

/**
 * Draws every place as its own icon on one canvas, with no grouping at any zoom.
 *
 * Thousands of DOM markers are too heavy for a phone, so the "show every marker" mode paints
 * ready-made sprites instead and answers taps by looking up the nearest painted icon.
 * The canvas is larger than the screen, so a drag does not expose an empty edge before the
 * repaint that follows it.
 */
export interface AllMarkersOptions {
  /** Places to paint, already filtered to what is visible; later items are drawn on top. */
  places: () => readonly (Place & { position: Position })[];
  /** A sprite per layer; a layer without one is drawn as a plain dot of its colour. */
  sprite: (layerId: string) => HTMLImageElement | null;
  color: (layerId: string) => string;
  /** Painted with less weight: places already marked as found. */
  dimmed: (id: string) => boolean;
  /** Not painted here: the selected place keeps its ordinary marker. */
  skip: (id: string) => boolean;
  onCount?: (count: number) => void;
}

export interface AllMarkersLayer {
  redraw: () => void;
  /** The painted place nearest to a tap, if one is close enough to have been meant. */
  hit: (containerPoint: L.Point) => string | null;
  remove: () => void;
}

const PADDING = 0.3;


export function createAllMarkers(map: L.Map, minZoom: number, options: AllMarkersOptions): AllMarkersLayer {
  const canvas = L.DomUtil.create('canvas', 'atlas-all-markers leaflet-zoom-hide');
  canvas.setAttribute('aria-hidden', 'true');
  // Below ordinary markers, so the selected place and the user's own markers stay on top.
  map.getPanes().overlayPane.appendChild(canvas);
  let painted: { id: string; x: number; y: number }[] = [];
  let size = 16;
  let frame = 0;

  const paint = () => {
    const view = map.getSize();
    const padX = Math.round(view.x * PADDING);
    const padY = Math.round(view.y * PADDING);
    const width = view.x + padX * 2;
    const height = view.y + padY * 2;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint([-padX, -padY]));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    size = allMarkerSize(map.getZoom(), minZoom);
    const half = size / 2;
    painted = [];
    for (const place of options.places()) {
      if (options.skip(place.id)) continue;
      const point = map.latLngToContainerPoint(toMapCoordinate(place.position));
      const x = point.x + padX;
      const y = point.y + padY;
      if (x < -half || y < -half || x > width + half || y > height + half) continue;
      context.globalAlpha = options.dimmed(place.id) ? 0.4 : 1;
      const image = options.sprite(place.layerId);
      if (image && image.complete && image.naturalWidth) context.drawImage(image, x - half, y - half, size, size);
      else {
        context.beginPath();
        context.arc(x, y, half * 0.72, 0, Math.PI * 2);
        context.fillStyle = options.color(place.layerId);
        context.fill();
        context.lineWidth = 1.2;
        context.strokeStyle = '#071a23';
        context.stroke();
      }
      painted.push({ id: place.id, x: point.x, y: point.y });
    }
    context.globalAlpha = 1;
    options.onCount?.(painted.filter((item) => item.x >= 0 && item.y >= 0 && item.x <= view.x && item.y <= view.y).length);
  };
  const redraw = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(paint);
  };
  map.on('moveend zoomend resize viewreset', redraw);
  paint();

  return {
    redraw,
    hit(containerPoint) {
      // The canvas is repainted after each move, so painted positions are in the same frame as the tap.
      const reach = Math.max(18, size / 2 + 8);
      let best: string | null = null;
      let bestDistance = reach * reach;
      // Later items are on top, so on a tie the last painted one wins.
      for (const item of painted) {
        const dx = item.x - containerPoint.x;
        const dy = item.y - containerPoint.y;
        const distance = dx * dx + dy * dy;
        if (distance <= bestDistance) {
          bestDistance = distance;
          best = item.id;
        }
      }
      return best;
    },
    remove() {
      cancelAnimationFrame(frame);
      map.off('moveend zoomend resize viewreset', redraw);
      canvas.remove();
    },
  };
}

/** The same look as a DOM marker, as a standalone SVG the canvas can draw. */
export function markerSpriteSvg(color: string, iconMarkup: string | null, filled: boolean): string {
  const glyph = iconMarkup
    ? `<g transform="translate(13.2 13.2) scale(1.15)" fill="${filled ? '#08202b' : 'none'}" stroke="${filled ? 'none' : '#08202b'}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${iconMarkup}</g>`
    : '<circle cx="27" cy="27" r="5" fill="#08202b"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="54" height="54" viewBox="0 0 54 54"><circle cx="27" cy="27" r="24.5" fill="#ffffff" fill-opacity="0.88"/><circle cx="27" cy="27" r="22" fill="${color}" stroke="#071a23" stroke-width="1.8"/>${glyph}</svg>`;
}
