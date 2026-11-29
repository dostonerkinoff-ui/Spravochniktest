import { useEffect, useMemo, useState } from 'react';
import { useData } from '../../context';
import { CHARACTERS, CHARACTER_GROUPS, CHARACTER_NOTES, findCharacters, mentions, type Character, type CharacterGroup } from '../../guide/characters';
import { EVENT_GUIDES } from '../../guide/events';
import { MISSIONS } from '../../guide/missions';
import { SIDE_LINES } from '../../guide/side';
import type { Mission } from '../../guide/types';
import { pluralRu, useL } from '../../i18n';
import { go, useCompanion } from '../../store';
import { openPlace } from '../actions';
import { Icon } from '../Icon';
import { Chip, Note, PageHead } from '../primitives';
import { Conf, ConfLegend, Reveal, RussianOnlyNote, SourceLinks, Tips } from './parts';

/** Mission texts, serialised once, to find where a character is named. */
let missionTexts: [Mission, string][] | null = null;
function missionsOf(item: Character): Mission[] {
  if (!item.find?.length) return [];
  missionTexts ??= MISSIONS.map((mission) => [mission, JSON.stringify(mission)]);
  return missionTexts.filter(([, text]) => mentions(item, text)).map(([mission]) => mission);
}

/** How many rows are drawn before "show more": the full cast is long. */
const PAGE = 60;

function Card({ item, level }: { item: Character; level: number }) {
  const L = useL();
  const data = useData();
  const group = CHARACTER_GROUPS.find((entry) => entry.id === item.group)!;
  const side = item.side ? SIDE_LINES.find((line) => line.id === item.side) : undefined;
  const event = item.event ? EVENT_GUIDES.find((guide) => guide.id === item.event) : undefined;
  const eventPlace = event ? data.byId.get(event.points[0]!) : undefined;
  const missions = useMemo(() => missionsOf(item), [item]);
  const sub = [item.actor && item.actor !== item.name ? item.actor : null, item.station ?? null].filter(Boolean).join(' · ');
  return (
    <details id={`g-${item.id}`} className="lz-item">
      <summary>
        <span className="body">
          <span className="title">{item.name}</span>
          <span className="lz-meta">{sub || L(group.ru, group.en)}</span>
        </span>
        <Icon name="chevron-right" size={18} className="chev" />
      </summary>
      <div className="inner">
        <dl className="lz-facts">
          {item.aka ? (
            <>
              <dt>{L('Также', 'Also')}</dt>
              <dd>{item.aka}</dd>
            </>
          ) : null}
          <dt>{L('Актёр', 'Performer')}</dt>
          <dd>{item.actor ?? L('В титрах не найден', 'Not found in the credits')}</dd>
          {item.station ? (
            <>
              <dt>{L('Эфир', 'On air')}</dt>
              <dd>{item.station}</dd>
            </>
          ) : null}
          <dt>{L('Раздел', 'Group')}</dt>
          <dd>{L(group.ru, group.en)}</dd>
        </dl>
        <p>{item.bio ?? L('В титрах указана только роль. Кто это по сюжету, издания пока не описали.', 'Only the credit is known. Publications have not described the role yet.')}</p>
        {item.secret ? (
          <Reveal id={`char:${item.id}`} auto={level >= 2} hint={L('Дальше то, что раскрывает сюжет.', 'What follows gives the story away.')} label={L('Показать спойлер', 'Show spoiler')}>
            <Tips items={[item.secret]} />
          </Reveal>
        ) : null}
        {missions.length ? (
          <Reveal
            id={`char-missions:${item.id}`}
            auto={level >= 1}
            hint={L(`Упоминается в ${missions.length} ${pluralRu(missions.length, 'миссии', 'миссиях', 'миссиях')}.`, `Named in ${missions.length} missions.`)}
            label={L('Показать миссии', 'Show missions')}
            icon="list-check"
          >
            <p className="lz-meta" style={{ marginTop: 10 }}>
              {L('Миссии, в разборе которых назван персонаж', 'Missions whose guide names the character')}
            </p>
            <div className="lz-charlinks">
              {missions.map((mission) => (
                <button key={mission.id} className="lz-chip" onClick={() => go('missions', { missionId: mission.id })}>
                  {mission.name}
                </button>
              ))}
            </div>
          </Reveal>
        ) : null}
        {side || eventPlace ? (
          <div className="lz-charlinks">
            {side ? (
              <button className="lz-link" onClick={() => go('missions', { guide: 'side', guideFocus: side.id })}>
                <Icon name="heart-handshake" size={16} />
                {L('Побочные задания', 'Side missions')}: {side.missions.length}
              </button>
            ) : null}
            {eventPlace ? (
              <button className="lz-link" onClick={() => openPlace(eventPlace, { map: true })}>
                <Icon name="map-pin" size={16} />
                {L('Встреча на карте и что делать', 'The encounter on the map')}
              </button>
            ) : null}
          </div>
        ) : null}
        <div className="lz-badges" style={{ marginTop: 12 }}>
          <Conf level={item.conf} />
        </div>
        <SourceLinks ids={item.src} />
      </div>
    </details>
  );
}

export function CharactersPage() {
  const L = useL();
  const focus = useCompanion((state) => state.guideFocus);
  const level = useCompanion((state) => state.settings.spoilerLevel);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<CharacterGroup | 'all'>('all');
  const [limit, setLimit] = useState(PAGE);
  const found = useMemo(() => findCharacters(query, group), [query, group]);
  const counts = useMemo(() => new Map(CHARACTER_GROUPS.map((entry) => [entry.id, CHARACTERS.filter((item) => item.group === entry.id).length])), []);

  // A search hit points at one record: make sure it is drawn, then open and show it.
  useEffect(() => {
    if (!focus) return;
    const index = CHARACTERS.findIndex((item) => item.id === focus);
    if (index < 0) return;
    setQuery('');
    setGroup('all');
    setLimit((current) => Math.max(current, index + 1));
    const frame = requestAnimationFrame(() => {
      const element = document.getElementById(`g-${focus}`);
      if (element instanceof HTMLDetailsElement) {
        element.open = true;
        element.scrollIntoView({ block: 'center' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [focus]);

  const shown = found.slice(0, limit);
  return (
    <div className="lz-col">
      <PageHead title={L('Персонажи', 'Characters')} onBack={() => go('db')} />
      <RussianOnlyNote />
      <label className="lz-charsearch">
        <Icon name="search" size={19} />
        <input
          type="search"
          value={query}
          placeholder={L('Имя, актёр, станция или слово', 'Name, performer, station or a word')}
          aria-label={L('Поиск по персонажам', 'Search characters')}
          onChange={(event) => {
            setQuery(event.target.value);
            setLimit(PAGE);
          }}
        />
        {query ? (
          <button className="lz-charclear" aria-label={L('Очистить', 'Clear')} onClick={() => setQuery('')}>
            <Icon name="x" size={17} />
          </button>
        ) : null}
      </label>
      <div className="lz-chips" style={{ margin: '12px -16px' }}>
        <Chip
          active={group === 'all'}
          onClick={() => {
            setGroup('all');
            setLimit(PAGE);
          }}
        >
          {L('Все', 'All')} {CHARACTERS.length}
        </Chip>
        {CHARACTER_GROUPS.map((entry) => (
          <Chip
            key={entry.id}
            active={group === entry.id}
            onClick={() => {
              setGroup(entry.id);
              setLimit(PAGE);
            }}
          >
            {L(entry.ru, entry.en)} {counts.get(entry.id)}
          </Chip>
        ))}
      </div>
      <p className="lz-meta" style={{ marginBottom: 8 }}>
        {found.length
          ? L(`Найдено: ${found.length}`, `Found: ${found.length}`)
          : L('Никого не найдено. Попробуйте имя латиницей, фамилию актёра или название станции.', 'Nobody found. Try the name in Latin letters, the performer’s surname or a station.')}
      </p>
      {found.length ? (
        <div className="lz-panel">
          {shown.map((item) => (
            <Card key={item.id} item={item} level={level} />
          ))}
        </div>
      ) : null}
      {found.length > shown.length ? (
        <button className="lz-btn" style={{ marginTop: 12 }} onClick={() => setLimit(limit + 120)}>
          {L(`Показать ещё (осталось ${found.length - shown.length})`, `Show more (${found.length - shown.length} left)`)}
        </button>
      ) : null}
      <div style={{ marginTop: 18, display: 'grid', gap: 10 }}>
        {CHARACTER_NOTES.map((note) => (
          <Note key={note}>{note}</Note>
        ))}
      </div>
      <ConfLegend />
    </div>
  );
}
