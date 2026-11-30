import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { Place } from '../../../domain/types';
import { useData } from '../../context';
import { useDescribed, usePlaceName } from '../../data/descriptions';
import { kindOf } from '../../data/points';
import { CODE_KIND, CODE_RULES, CODE_STATUS, CODES_CHECKED, ROBBERY_STEPS, codeEntries, type CodeEntry, type CodeInfo, type CodeStatus, type CodeValue } from '../../guide/codes';
import { MISSIONS } from '../../guide/missions';
import { useL } from '../../i18n';
import { go, openSearch, useCompanion } from '../../store';
import { copyText, openPlace } from '../actions';
import { Icon } from '../Icon';
import { Chip, Note, PageHead, Status, usePlaceKindName } from '../primitives';
import { Conf, RussianOnlyNote, SourceLinks, Steps } from './parts';
import { HelpButton } from '../Help';

type CodedPlace = Place & { kind: string | null };

/** All locks of the loaded base, computed once per data set. */
export function useCodeEntries(): CodeEntry<CodedPlace>[] {
  const data = useData();
  return useMemo(() => codeEntries(data.leonida.map((place) => ({ ...place, kind: kindOf(place) }))), [data.leonida]);
}

const tone = (color: string): CSSProperties => ({ '--c': color }) as CSSProperties;

function Plate({ item, ghost }: { item: CodeValue; ghost?: boolean }) {
  const L = useL();
  const kind = CODE_KIND[item.kind];
  return (
    <button
      className={`lz-code${ghost ? ' is-ghost' : ''}${item.kind === 'computer' ? ' is-word' : ''}`}
      onClick={() => void copyText(item.value, L('Код скопирован', 'Code copied'))}
      aria-label={`${L(kind.ru, kind.en)} ${item.value}. ${L('Скопировать', 'Copy')}`}
    >
      <b>{item.value}</b>
      <small>{item.note ?? L(kind.ru, kind.en)}</small>
    </button>
  );
}

/** How to get a robbery safe open: shown folded, the list is the same for every shop. */
export function RobberySteps() {
  const L = useL();
  return (
    <details className="lz-codehow">
      <summary>
        <Icon name="help-circle" size={17} />
        {L('Как узнать код при ограблении', 'How to get the code during a robbery')}
        <Icon name="chevron-right" size={16} className="chev" />
      </summary>
      <Steps items={ROBBERY_STEPS} />
      <SourceLinks ids={['atlas-safes', 'atlas-stores', 'gg-stores', 'fuze-safes']} />
    </details>
  );
}

/**
 * The code of one lock: status, values to tap and copy, where the code is found in the game.
 * With `onReveal` the values and the hints stay closed until the reader asks: a code is a solution.
 */
export function CodeBlock({ info, onReveal }: { info: CodeInfo; onReveal?: () => void }) {
  const L = useL();
  const status = CODE_STATUS[info.status];
  const mission = info.mission ? MISSIONS.find((item) => item.name === info.mission) : undefined;
  const ghost = info.status === 'random';
  return (
    <div className="lz-codeblock" style={tone(status.color)}>
      <div className="lz-badges">
        <Status color={status.color} icon={info.status === 'known' ? 'lock-open' : 'lock'}>
          {L(status.ru, status.en)}
        </Status>
        {(info.values.length || info.src.length) && info.status !== 'disputed' ? <Conf level={info.conf} /> : null}
      </div>
      {onReveal ? (
        <div className="lz-reveal">
          <span>{L('Код и подсказка скрыты, чтобы не испортить поиск.', 'The code and the hint are hidden so the search is not spoiled.')}</span>
          <button className="lz-btn" onClick={onReveal}>
            <Icon name="eye" size={18} />
            {L('Показать код', 'Show the code')}
          </button>
        </div>
      ) : null}
      {onReveal ? null : info.values.length ? (
        <>
          {ghost ? <p className="lz-meta">{L('У других игроков было так. В вашей игре код, скорее всего, другой:', 'Other players had these. Yours is most likely different:')}</p> : null}
          {info.status === 'pool' ? <p className="lz-meta">{L('Игра выбирает один из этих кодов. Пробуйте по очереди:', 'The game picks one of these. Try them in turn:')}</p> : null}
          <div className="lz-codes notranslate" translate="no">
            {info.values.map((item) => (
              <Plate key={`${item.kind}:${item.value}`} item={item} ghost={ghost || item.reported} />
            ))}
          </div>
        </>
      ) : null}
      {info.where && !onReveal ? (
        <p className="lz-codeline">
          <Icon name="eye" size={16} />
          <span>
            <b>{L('Где узнать в игре', 'Where to find it')}:</b> {info.where}
          </span>
        </p>
      ) : null}
      {info.inside && !onReveal ? (
        <p className="lz-codeline">
          <Icon name="box" size={16} />
          <span>
            <b>{L('Что внутри', 'What is inside')}:</b> {info.inside}
          </span>
        </p>
      ) : null}
      {info.note && !onReveal ? (
        <p className="lz-codeline">
          <Icon name="info-circle" size={16} />
          <span>{info.note}</span>
        </p>
      ) : null}
      {mission ? (
        <button className="lz-link lz-srcbtn" onClick={() => go('missions', { missionId: mission.id })}>
          <Icon name="list-check" size={16} />
          {L(`Миссия ${mission.name}`, `Mission ${mission.name}`)}
        </button>
      ) : null}
      {info.robbery ? <RobberySteps /> : null}
      {info.src.length ? <SourceLinks ids={info.src} /> : <p className="lz-meta">{L('Источник: база точек карты.', 'Source: the map point base.')}</p>}
    </div>
  );
}

type Filter = 'coded' | 'random' | 'find' | 'none' | 'all';
const GROUP: Record<CodeStatus, Exclude<Filter, 'all'>> = { known: 'coded', disputed: 'coded', pool: 'coded', random: 'random', find: 'find', unknown: 'find', none: 'none' };
const FILTERS: { id: Filter; ru: string; en: string }[] = [
  { id: 'coded', ru: 'С кодом', en: 'With a code' },
  { id: 'random', ru: 'Меняется', en: 'Changes' },
  { id: 'find', ru: 'Искать на месте', en: 'Find on site' },
  { id: 'none', ru: 'Без кода', en: 'No code' },
  { id: 'all', ru: 'Все', en: 'All' },
];
const ORDER: Filter[] = ['coded', 'random', 'find', 'none'];
const TRUST = { official: 0, multi: 1, single: 2, disputed: 3, community: 4 } as const;
const PAGE = 40;

/** What is left of a description once the bare code statements are taken out. */
const BARE = /(?:safe |door |keypad )?code:?\s*[\d-]+\.?|(?:a|another) member reports(?: the code)? [\d-]+\.?|members report the code [\d-]+\.?|the code is one of:[\d,\s]+\.?|no code(?: needed)?\.?/gi;

/** The base's own words about the place, when they say more than the code itself. */
function Hint({ place }: { place: Place }) {
  const described = useDescribed(place);
  if (place.description.replace(BARE, '').replace(/[\s;.]/g, '').length < 12) return null;
  return described.text ? <p className="lz-sub">{described.text}</p> : null;
}

function Card({ entry, name, sub }: { entry: CodeEntry<CodedPlace>; name: string; sub: string }) {
  const L = useL();
  const { info, place } = entry;
  return (
    <article className="lz-codecard" id={`g-${entry.id}`}>
      <header>
        <span className="body">
          <span className="title">{name}</span>
          <span className="lz-meta">{sub}</span>
        </span>
        {place ? (
          <button className="lz-iconbtn" aria-label={L(`Открыть место: ${name}`, `Open place: ${name}`)} onClick={() => openPlace(place)}>
            <Icon name="map-pin" size={20} />
          </button>
        ) : null}
      </header>
      <CodeBlock info={info} />
      {place && !info.where ? <Hint place={place} /> : null}
    </article>
  );
}

export function CodesPage() {
  const L = useL();
  const entries = useCodeEntries();
  const hasBase = useData().stats.total > 0;
  const nameOf = usePlaceName();
  const kindName = usePlaceKindName();
  const focus = useCompanion((state) => state.guideFocus);
  const [filter, setFilter] = useState<Filter>('coded');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);
  // A search hit that points at a record wins over whatever was typed here before.
  useEffect(() => {
    if (!focus) return;
    setQuery('');
    setLimit(PAGE);
    const frame = requestAnimationFrame(() => document.getElementById(`g-${focus}`)?.scrollIntoView({ block: 'center' }));
    return () => cancelAnimationFrame(frame);
  }, [focus]);

  const rows = useMemo(
    () =>
      entries
        .map((entry) => {
          const name = entry.place ? nameOf(entry.place) : entry.extra!.name;
          const sub = entry.place ? `${kindName(entry.place)}${entry.place.region ? `, ${entry.place.region}` : ''}` : entry.extra!.area;
          const text = `${name} ${entry.place?.title ?? ''} ${sub} ${entry.info.values.map((item) => item.value).join(' ')} ${entry.info.mission ?? ''}`.toLowerCase();
          return { entry, name, sub, text };
        })
        .sort(
          (a, b) =>
            ORDER.indexOf(GROUP[a.entry.info.status]) - ORDER.indexOf(GROUP[b.entry.info.status]) ||
            TRUST[a.entry.info.conf] - TRUST[b.entry.info.conf] ||
            a.name.localeCompare(b.name, 'ru'),
        ),
    [entries, nameOf, kindName],
  );
  const counts = useMemo(() => {
    const result: Record<Filter, number> = { coded: 0, random: 0, find: 0, none: 0, all: rows.length };
    for (const row of rows) result[GROUP[row.entry.info.status]] += 1;
    return result;
  }, [rows]);
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matched = rows.filter((row) => (words.length || focus === row.entry.id ? true : filter === 'all' || GROUP[row.entry.info.status] === filter) && words.every((part) => row.text.includes(part)));
  // The record a search hit pointed at goes first, so it is on screen without scrolling.
  const found = focus && !words.length ? [...matched.filter((row) => row.entry.id === focus), ...matched.filter((row) => row.entry.id !== focus)] : matched;
  const shown = found.slice(0, limit);

  return (
    <div className="lz-page">
      <PageHead title={L('Коды и сейфы', 'Codes and safes')} onBack={() => go('db')}>
        <HelpButton topic="codes" />
        <button className="lz-iconbtn" aria-label={L('Поиск по всей базе', 'Search everything')} onClick={() => openSearch()}>
          <Icon name="search" size={21} />
        </button>
      </PageHead>
      <RussianOnlyNote />
      <p className="lz-sub" style={{ marginBottom: 12 }}>
        {L(
          'Сейфы, двери, гаражи и компьютеры, где нужен код. Нажмите на код, чтобы скопировать его.',
          'Safes, doors, garages and computers that ask for a code. Tap a code to copy it.',
        )}
      </p>

      <details className="lz-codehow is-rules">
        <summary>
          <Icon name="book-2" size={17} />
          {L('Какие коды постоянные, а какие меняются', 'Which codes are fixed and which change')}
          <Icon name="chevron-right" size={16} className="chev" />
        </summary>
        <ul className="lz-tips">
          {CODE_RULES.map((rule) => (
            <li key={rule.text}>
              <Icon name="point" size={17} />
              <span>{rule.text}</span>
            </li>
          ))}
        </ul>
        <SourceLinks ids={CODE_RULES.flatMap((rule) => rule.src)} />
      </details>
      <RobberySteps />

      <label className="lz-charsearch" style={{ marginTop: 14 }}>
        <Icon name="search" size={20} />
        <input
          type="search"
          value={query}
          placeholder={L('Место, район или сам код', 'Place, area or the code itself')}
          aria-label={L('Поиск по кодам', 'Search the codes')}
          onChange={(event) => {
            setQuery(event.target.value);
            setLimit(PAGE);
          }}
        />
        {query ? (
          <button className="lz-charclear" aria-label={L('Очистить', 'Clear')} onClick={() => setQuery('')}>
            <Icon name="x" size={18} />
          </button>
        ) : null}
      </label>

      <div className="lz-chips" style={{ marginTop: 12 }}>
        {FILTERS.map((item) => (
          <Chip
            key={item.id}
            active={filter === item.id && !words.length}
            count={counts[item.id]}
            onClick={() => {
              setFilter(item.id);
              setQuery('');
              setLimit(PAGE);
            }}
          >
            {L(item.ru, item.en)}
          </Chip>
        ))}
      </div>

      {hasBase ? null : (
        <Note>
          {L(
            'База точек не загружена, поэтому здесь только коды из гайдов. Загрузите базу в разделе «Моя игра», чтобы увидеть сейфы с карты.',
            'The point base is not loaded, so only codes from the guides are listed. Load the base in My Game to see the safes from the map.',
          )}
        </Note>
      )}

      <p className="lz-meta" style={{ margin: '12px 0 8px' }}>
        {L(`Найдено: ${found.length}`, `Found: ${found.length}`)}
      </p>
      <div className="lz-codelist">
        {shown.map((row) => (
          <Card key={row.entry.id} entry={row.entry} name={row.name} sub={row.sub} />
        ))}
      </div>
      {found.length > shown.length ? (
        <button className="lz-btn" style={{ marginTop: 12 }} onClick={() => setLimit(limit + 80)}>
          {L(`Показать ещё (осталось ${found.length - shown.length})`, `Show more (${found.length - shown.length} left)`)}
        </button>
      ) : null}
      {found.length ? null : <p className="lz-sub">{L('Ничего не нашлось. Попробуйте название места или район.', 'Nothing found. Try a place name or an area.')}</p>}

      <Note info>
        {L(
          `Списки сверены ${CODES_CHECKED}. Коды с пометкой «несколько источников» сходятся в нескольких гайдах. Остальное взято из базы точек и сообщений игроков: такие коды могут не совпасть с вашей игрой.`,
          `Lists checked on ${CODES_CHECKED}. Codes marked "several sources" agree across guides. The rest comes from the point base and players' reports and may not match your game.`,
        )}
      </Note>
    </div>
  );
}
