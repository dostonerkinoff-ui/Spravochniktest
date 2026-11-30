import type { Place } from '../../../domain/types';
import { useDescribed, usePlaceNamed } from '../../data/descriptions';
import { placeRu } from '../../geo/map-names';
import { standoutSet } from '../../guide/vehicle-places';
import { useL } from '../../i18n';
import { openPlace } from '../actions';
import { Icon } from '../Icon';

/** One map point of a car or a gun: its name, what the base says about it, and a way to the map. */
export function PlaceLink({ place, label }: { place: Place; label?: string }) {
  const L = useL();
  const named = usePlaceNamed()(place);
  const described = useDescribed(place);
  const set = standoutSet(place);
  // The set is shown as its own line, so it is cut from the text under it.
  const text = described.text.replace(/^(?:Set|Набор):\s*[^;]+;\s*/i, '');
  return (
    <div className="lz-carplace">
      <button className="body" onClick={() => openPlace(place)}>
        <span className="title">{named.text}</span>
        {named.translated ? (
          <span className="orig notranslate" lang="en" translate="no">
            {named.original}
          </span>
        ) : null}
        <span className="lz-meta">
          {[label, set ? `${L('набор', 'set')} ${set}` : '', place.region ? L(placeRu(place.region), place.region) : ''].filter(Boolean).join(' · ')}
        </span>
        {text ? <span className="text">{text}</span> : null}
      </button>
      <button className="lz-rowmap" aria-label={L('Показать на карте', 'Show on map')} onClick={() => openPlace(place, { map: true })}>
        <Icon name="map-2" size={20} />
      </button>
    </div>
  );
}
