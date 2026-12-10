import type { Place } from '../domain/types';
import { useDomainStore, useMapStore } from '../stores/atlas';
import { atlasRegistry } from '../plugins/registry';
import {
  LEONIDA_SOURCE_ID,
  datasetOf,
  leonidaLayers,
  leonidaMeta,
  loadLeonidaPoints,
  pointsToPlaces,
  type LeonidaPointsFile,
} from './data/points';
import { readCustomBase } from './data/user-base';
import { withAreas } from './geo/areas';

function registerLayers(categories: readonly string[]): void {
  const layers = leonidaLayers(categories);
  for (const layer of layers) {
    if (!atlasRegistry.layers.has(layer.id)) atlasRegistry.registerLayer(layer);
  }
  const current = useMapStore.getState().layers;
  const known = new Set(current.map((layer) => layer.id));
  const added = layers.filter((layer) => !known.has(layer.id));
  if (added.length) useMapStore.getState().setLayers([...current, ...added]);
}

/** Which base is in use: the one shipped with the app or a file the owner loaded on this device. */
export let baseOrigin: 'bundled' | 'file' = 'bundled';

/**
 * Plugs the companion's point base into the Atlas registries: one data source and one map layer
 * per source category, through the same extension points the Atlas documents for modules.
 * A base loaded from a file on this device takes precedence over the bundled one.
 */
export function registerLeonida(): void {
  if (atlasRegistry.sources.has(LEONIDA_SOURCE_ID)) return;
  atlasRegistry.registerDataSource({
    id: LEONIDA_SOURCE_ID,
    load: async () => {
      const custom = await readCustomBase();
      let places: Place[];
      if (custom) {
        places = pointsToPlaces(custom);
        baseOrigin = 'file';
      } else {
        places = await loadLeonidaPoints();
        baseOrigin = 'bundled';
      }
      registerLayers(leonidaMeta()?.categories ?? []);
      return places;
    },
  });
}

/** Swaps the point base while the app is running; other bases and personal data stay as they are. */
export function installBase(file: LeonidaPointsFile, origin: 'bundled' | 'file'): void {
  const places = pointsToPlaces(file);
  baseOrigin = origin;
  registerLayers(leonidaMeta()?.categories ?? []);
  const others = useDomainStore.getState().places.filter((place) => datasetOf(place) !== 'leonida');
  useDomainStore.getState().setPlaces(withAreas([...others, ...places]));
}
