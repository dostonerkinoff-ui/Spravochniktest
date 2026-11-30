import { MAX_ZOOM, MIN_ZOOM } from './coordinates';
import type { Position } from '../../domain/types';

export interface MapLabel {
  id: string;
  position: Position;
  text: string;
  /** A second, smaller line: the original name under a translated one. */
  sub?: string;
  /** 0 is shown only in the widest view, 1 from the widest view, 2 from a regional view, 3 only close up. */
  tier: 0 | 1 | 2 | 3;
}

export interface MapRailApi {
  ready: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  zoomIn: () => void;
  zoomOut: () => void;
  fit: () => void;
}

/**
 * From which zoom a label of each tier is drawn, and up to which zoom the widest ones stay.
 * Tier 0 is the exception on a real screen: the map shows it while the whole state is in view.
 */
export const LABEL_ZOOM: Record<MapLabel['tier'], { from: number; to: number }> = {
  0: { from: MIN_ZOOM, to: -5.4 },
  1: { from: MIN_ZOOM, to: -2 },
  2: { from: -5, to: 0.5 },
  3: { from: -3.25, to: MAX_ZOOM },
};

/** Icon size in CSS pixels when every marker is painted: small in the state-wide view, full size once streets are visible. */
export function allMarkerSize(zoom: number, minZoom: number): number {
  return Math.round(Math.max(13, Math.min(28, 13 + (zoom - minZoom) * 3.2)));
}
