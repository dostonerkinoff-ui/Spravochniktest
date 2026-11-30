import { useEffect, useMemo, useState } from 'react';
import { useData } from '../../context';
import { usePlaceName } from '../../data/descriptions';
import { CHARACTERS, CHARACTER_GROUPS, CHARACTER_NOTES, findCharacters, type Character, type CharacterGroup } from '../../guide/characters';
import { MISSIONS } from '../../guide/missions';
import { whereabouts } from '../../guide/whereabouts';
import { useL } from '../../i18n';
import type { Place } from '../../../domain/types';
import { go, useCompanion } from '../../store';
import { openPlace } from '../actions';
import { Icon, type IconName } from '../Icon';
import { Chip, Glyph, Note, PageHead } from '../primitives';
import { Conf, ConfLegend, Reveal, RussianOnlyNote, SourceLinks, Tips } from './parts';

const MISSION_TOTAL = MISSIONS.length;

/** How many rows are drawn before "show more": the full cast is long. */
const PAGE = 60;
/** Map points listed per character before the rest is summed up. */
const PLACES = 6;

function Row({ icon, color, title, sub, onClick }: { icon: IconName; color: string; title: string; sub: string; onClick: () => void }) {
  return (
    <button className="lz-row" onClick={onClick}>
      <Glyph icon={icon} color={color} />
      <span className="body">
        <span className="title is-wrap">{title}</span>
        <span className="sub" style={{ whiteSpace: 'normal' }}>
          {sub}
        </span>
      </span>
      <Icon name="chevron-right" size={18} />
    </button>
  );
}

/** Tappable list of everything in the app that involves the character. */
function Where({ item }: { item: Character }) {
  const L = useL();
  const data = useData();
  const nameOf = usePlaceName();
  const found = useMemo(() => whereabouts(item, data.leonida, data.byId), [item, data]);
  // "Back" on the page a row opens returns to this card.
  const origin = { section: 'db' as const, guide: 'characters' as const, guideFocus: item.id };
  // The place card opens over this page; if the user goes on to the map, "Back" finds the card again.
  const toPlace = (place: Place) => {
    useCompanion.setState({ guideFocus: item.id });
    openPlace(place);
  };
  const total = found.played + found.missions.length + found.sides.length + found.events.length + found.places.length;
  return (
    <section className="lz-where" aria-label={L('Где встречается', 'Where they appear')}>
      <h4 className="lz-h4">{L('Где встречается', 'Where they appear')}</h4>
      {total ? (
        <div className="lz-panel">
          {found.played ? (
            <Row
              icon="list-check"
              color="#ffc04d"
              title={L('Все сюжетные миссии', 'All story missions')}
              sub={L(`За этого героя вы играете в ${found.played} миссиях из ${MISSION_TOTAL}`, `You play as this lead in ${found.played} of ${MISSION_TOTAL} missions`)}
              onClick={() => go('missions')}
            />
          ) : null}
          {found.missions.map((mission) => (
            <Row
              key={mission.id}
              icon="list-check"
              color="#ffc04d"
              title={mission.name}
              sub={L(`Сюжетная миссия ${mission.n}, глава ${mission.ch}`, `Story mission ${mission.n}, chapter ${mission.ch}`)}
              onClick={() => go('missions', { missionId: mission.id, origin })}
            />
          ))}
          {found.sides.map((line) => (
            <Row
              key={line.id}
              icon="heart-handshake"
              color="#ff8f70"
              title={line.who}
              sub={`${L('Побочные задания', 'Side missions')}: ${line.missions.slice(0, 3).join(', ')}${line.missions.length > 3 ? L(` и ещё ${line.missions.length - 3}`, ` and ${line.missions.length - 3} more`) : ''}`}
              onClick={() => go('missions', { guide: 'side', guideFocus: line.id, origin })}
            />
          ))}
          {found.events.map(({ guide, place }) => (
            <Row
              key={guide.id}
              icon="map-pin"
              color="#8fd9c0"
              title={guide.name}
              sub={L('Встреча на карте: что делать', 'Encounter on the map: what to do')}
              onClick={() => toPlace(place)}
            />
          ))}
          {found.places.slice(0, PLACES).map((place) => (
            <Row key={place.id} icon="map-2" color="#7fc8ff" title={nameOf(place)} sub={L('Точка на карте', 'Point on the map')} onClick={() => toPlace(place)} />
          ))}
        </div>
      ) : (
        <p className="lz-sub">
          {L(
            'В разборах миссий, побочных заданиях, встречах и на карте этот персонаж пока не упоминается.',
            'The mission guides, side missions, encounters and the map do not mention this character yet.',
          )}
        </p>
      )}
      {found.missions.length ? (
        <p className="lz-meta" style={{ marginTop: 8 }}>
          {L(
            'Миссии подобраны по описаниям в списке миссий GTA Wiki и по разборам. Список может быть неполным.',
            'Missions are matched from the GTA Wiki mission list and the walkthroughs. The list may be incomplete.',
          )}
        </p>
      ) : null}
      {found.places.length > PLACES ? (
        <p className="lz-meta" style={{ marginTop: 8 }}>
          {L(`И ещё ${found.places.length - PLACES} точек на карте: ищите по имени в общем поиске.`, `And ${found.places.length - PLACES} more map points: search the name in the app search.`)}
        </p>
      ) : null}
    </section>
  );
}

function Card({ item, level }: { item: Character; level: number }) {
  const L = useL();
  const [open, setOpen] = useState(false);
  const group = CHARACTER_GROUPS.find((entry) => entry.id === item.group)!;
  const sub = [item.actor && item.actor !== item.name ? item.actor : null, item.station ?? null].filter(Boolean).join(' · ');
  return (
    <details id={`g-${item.id}`} className="lz-item" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <span className="body">
          <span className="title notranslate" translate="no">{item.name}</span>
          <span className="lz-meta">{sub || L(group.ru, group.en)}</span>
        </span>
        <Icon name="chevron-right" size={18} className="chev" />
      </summary>
      {open ? (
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
          {item.group === 'radio' ? null : <Where item={item} />}
          <div className="lz-badges" style={{ marginTop: 14 }}>
            <Conf level={item.conf} />
          </div>
          <SourceLinks ids={item.src} />
        </div>
      ) : null}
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
    // The card is already open in front of the user (it set the focus itself): leave the list as it is.
    const current = document.getElementById(`g-${focus}`);
    if (current instanceof HTMLDetailsElement && current.open) return;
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
