import type { Place } from '../../domain/types';
import { catalogueFromSnapshot, loadCatalogue } from '../../data/catalogue';

/**
 * The community layer from a newer GTADB snapshot than the one the original project pins.
 * The original snapshot stays in place for the original shell and its tests; the companion reads this file and
 * falls back to the pinned one if it is missing (an old cached build, a custom deployment).
 */
const base = import.meta.env.BASE_URL ?? '/';
const URL_PATH = `${base.endsWith('/') ? base : `${base}/`}data/leonida/gtadb-landmarks.v1.json`;

interface Snapshot {
  source?: { revision?: string; committed?: string };
  landmarks: unknown[];
}

let request: Promise<Place[]> | undefined;

/** Parses a snapshot and labels every record with the revision it really comes from. */
export function communityFromSnapshot(input: Snapshot): Place[] {
  const revision = input.source?.revision?.slice(0, 7);
  const places = catalogueFromSnapshot(input);
  if (!revision) return places;
  return places.map((place) => (place.layerId === 'regions' ? place : { ...place, source: { ...place.source, title: `GTADB / Map GTA · revision ${revision}` } }));
}

export function loadCommunity(): Promise<Place[]> {
  request ??= fetch(URL_PATH)
    .then(async (response) => {
      if (!response.ok) throw new Error(`No newer community snapshot (${response.status}).`);
      return communityFromSnapshot((await response.json()) as Snapshot);
    })
    .catch(() => loadCatalogue());
  return request;
}
