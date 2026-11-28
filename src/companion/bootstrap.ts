import { useMapStore } from '../stores/atlas';
import { atlasRegistry } from '../plugins/registry';
import { LEONIDA_SOURCE_ID, leonidaLayers, leonidaMeta, loadLeonidaPoints } from './data/points';

/**
 * Plugs the owner's point base into the Atlas registries: one data source and one map layer
 * per source category, through the same extension points the Atlas documents for modules.
 */
export function registerLeonida(): void {
  if (atlasRegistry.sources.has(LEONIDA_SOURCE_ID)) return;
  atlasRegistry.registerDataSource({
    id: LEONIDA_SOURCE_ID,
    load: async () => {
      const places = await loadLeonidaPoints();
      const layers = leonidaLayers(leonidaMeta()?.categories ?? []);
      for (const layer of layers) {
        if (!atlasRegistry.layers.has(layer.id)) atlasRegistry.registerLayer(layer);
      }
      const current = useMapStore.getState().layers;
      const known = new Set(current.map((layer) => layer.id));
      const added = layers.filter((layer) => !known.has(layer.id));
      if (added.length) useMapStore.getState().setLayers([...current, ...added]);
      return places;
    },
  });
}
