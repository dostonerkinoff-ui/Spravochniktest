import { useMemo } from 'react';
import { useData } from '../context';
import { COMMUNITY_SETS, inCommunitySet } from '../data/community-kinds';
import { datasetOf } from '../data/points';
import { toggleValue } from '../filters';
import { useL } from '../i18n';
import { setFilters, useCompanion } from '../store';
import { Chip } from './primitives';

/**
 * Chips that narrow the community places to a kind: shops, transport, places one can enter.
 * Choosing one brings the community base into the list, since nothing else can answer it.
 */
export function CommunityChips() {
  const L = useL();
  const data = useData();
  const filters = useCompanion((state) => state.filters);
  const counts = useMemo(() => {
    const community = data.all.filter((place) => datasetOf(place) === 'gtadb');
    return new Map(COMMUNITY_SETS.map((set) => [set.id, community.filter((place) => inCommunitySet(place, set.id)).length]));
  }, [data.all]);
  const sets = COMMUNITY_SETS.filter((set) => counts.get(set.id));
  if (!sets.length) return null;
  return (
    <div data-testid="community-chips">
      <p className="lz-meta" style={{ marginBottom: 6 }}>
        {L('Места сообщества: что это за место', 'Community places: what kind of place')}
      </p>
      <div className="lz-chips">
        {sets.map((set) => (
          <Chip
            key={set.id}
            active={filters.communitySets.includes(set.id)}
            count={counts.get(set.id)}
            onClick={() => {
              const communitySets = toggleValue(filters.communitySets, set.id);
              const datasets = communitySets.length && !filters.datasets.includes('gtadb') ? [...filters.datasets, 'gtadb' as const] : filters.datasets;
              setFilters({ communitySets, datasets });
            }}
          >
            {L(set.ru, set.en)}
          </Chip>
        ))}
      </div>
    </div>
  );
}
