import { useMemo } from 'react';
import { useData } from '../../context';
import { EVENT_GUIDES } from '../../guide/events';
import type { EventGuide } from '../../guide/types';
import { useL } from '../../i18n';
import { useCompanion } from '../../store';
import { openPlace } from '../actions';
import { Icon } from '../Icon';
import { Note } from '../primitives';
import { EventGuideBlock, GuideHead, useGuideFocus } from './parts';

const KINDS: { id: EventGuide['kind']; ru: string; en: string }[] = [
  { id: 'secret', ru: 'Тайные задания', en: 'Secret missions' },
  { id: 'egg', ru: 'Пасхалки', en: 'Easter eggs' },
  { id: 'event', ru: 'Случайные встречи', en: 'Random encounters' },
];

/**
 * Every "what to do" guide in one list. A guide also stands on the card of its place on the
 * map, but a guide whose place nobody has marked would otherwise have no way in at all.
 */
export function SecretsPage() {
  const L = useL();
  useGuideFocus();
  const level = useCompanion((state) => state.settings.spoilerLevel);
  const byId = useData().byId;
  const rows = useMemo(() => EVENT_GUIDES.map((guide) => ({ guide, places: guide.points.map((id) => byId.get(id)).filter((place) => place !== undefined) })), [byId]);
  return (
    <div className="lz-col">
      <GuideHead title={L('Секреты', 'Secrets')} />
      <Note>
        {L(
          'Строка под названием ничего не раскрывает. Шаги и исход открываются по кнопке внутри или сразу, если в настройках разрешены спойлеры.',
          'The line under a name gives nothing away. Steps and outcomes open with the button inside, or at once if spoilers are allowed in settings.',
        )}
      </Note>
      {KINDS.map((kind) => {
        const list = rows.filter((row) => row.guide.kind === kind.id);
        if (!list.length) return null;
        return (
          <section key={kind.id}>
            <h2 className="lz-h2">
              {L(kind.ru, kind.en)}
              <span className="lz-meta num">{list.length}</span>
            </h2>
            <div className="lz-panel">
              {list.map(({ guide, places }) => (
                <details key={guide.id} id={`g-${guide.id}`} className="lz-item">
                  <summary>
                    <span className="body">
                      <span className="title notranslate" translate="no">
                        {guide.name}
                      </span>
                      <span className="lz-meta" style={{ whiteSpace: 'normal' }}>
                        {places.length ? L(`На карте: ${places.length}`, `On the map: ${places.length}`) : L('На карте не отмечено', 'Not marked on the map')}
                      </span>
                    </span>
                    <Icon name="chevron-right" size={18} className="chev" />
                  </summary>
                  <div className="inner">
                    <EventGuideBlock guide={guide} level={level} />
                    {places.length ? (
                      <div className="lz-chips is-wrap" style={{ marginTop: 12 }}>
                        {places.slice(0, 6).map((place, index) => (
                          <button key={place.id} className="lz-btn" onClick={() => openPlace(place, { map: true })}>
                            <Icon name="map-2" size={18} />
                            {places.length > 1 ? L(`Место ${index + 1}`, `Place ${index + 1}`) : L('Показать на карте', 'Show on the map')}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </details>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
