import { useMemo } from 'react';
import { useUserStore } from '../../stores/atlas';
import { useData } from '../context';
import { GROUPS } from '../data/categories';
import { leonidaMeta } from '../data/points';
import { DEFAULT_COMPANION_FILTERS } from '../filters';
import { GUIDE_COUNTS, isGuideKey } from '../guide';
import { formatNumber, pluralRu, useL } from '../i18n';
import { go, openSearch, showMap, useCompanion, type GuideId } from '../store';
import { TOOLS } from '../tools/registry';
import { openPlace } from './actions';
import { Icon, type IconName } from './Icon';
import { Wordmark } from './Wordmark';
import { isMachineTranslated } from '../translate';
import { useStoryProgress } from './Missions';
import { Bar, Glyph, Note, PlaceRow } from './primitives';

const REFERENCE_TILES: { id: GuideId; icon: IconName; color: string; ru: string; en: string; subRu: string; subEn: string }[] = [
  { id: 'tips', icon: 'bulb', color: '#ffd76a', ru: 'Советы', en: 'Tips', subRu: 'Что делать и что нажимать', subEn: 'What to do and what to press' },
  { id: 'characters', icon: 'users', color: '#8fd9c0', ru: 'Персонажи', en: 'Characters', subRu: 'Кто есть кто и кто играет', subEn: 'Who is who and who plays them' },
  { id: 'codes', icon: 'lock-open', color: '#ffc04d', ru: 'Коды и сейфы', en: 'Codes and safes', subRu: 'Сейфы, двери, гаражи', subEn: 'Safes, doors, garages' },
  { id: 'trophies', icon: 'trophy', color: '#ffd76a', ru: 'Трофеи', en: 'Trophies', subRu: 'Условия и отметки', subEn: 'Conditions and a tracker' },
  { id: 'weapons', icon: 'leo:pistol', color: '#ff8f70', ru: 'Оружие', en: 'Weapons', subRu: 'Характеристики и где взять', subEn: 'Stats and where to get it' },
  { id: 'vehicles', icon: 'car-turbine', color: '#7fc8ff', ru: 'Транспорт', en: 'Vehicles', subRu: 'Рейтинги и где достать', subEn: 'Ratings and where to get one' },
  { id: 'cheats', icon: 'device-gamepad', color: '#c9a9ef', ru: 'Чит-коды', en: 'Cheat codes', subRu: 'Комбинации и как открыть', subEn: 'Inputs and how to unlock' },
  { id: 'glitches', icon: 'bug', color: '#ff6fae', ru: 'Баги и глитчи', en: 'Bugs and glitches', subRu: 'Что исправлено и что работает', subEn: 'What is fixed and what works' },
];

/** The sun's height over the gulf is the share of trackable items already found. */
function SunDial({ share }: { share: number }) {
  // 0% leaves a sliver of sun on the horizon; 100% lifts the whole disc clear of the water.
  const y = 198 - Math.min(1, Math.max(0, share)) * 112;
  return (
    <svg viewBox="0 0 360 208" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="lz-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="0.55" stopColor="#ffb054" />
          <stop offset="1" stopColor="#ff6fae" />
        </linearGradient>
        <clipPath id="lz-sky">
          <rect x="0" y="0" width="360" height="150" />
        </clipPath>
        <linearGradient id="lz-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b1a55" />
          <stop offset="1" stopColor="#0c2531" />
        </linearGradient>
      </defs>
      <g clipPath="url(#lz-sky)">
        <circle cx="262" cy={y} r="62" fill="url(#lz-sun)" />
        {[0, 1, 2, 3].map((index) => (
          <rect key={index} x="190" width="150" y={y + 14 + index * 13} height={2.5 + index * 1.5} fill="#7a2a66" opacity="0.85" />
        ))}
      </g>
      <rect x="0" y="150" width="360" height="58" fill="url(#lz-sea)" />
      <g stroke="#ffb6d5" strokeLinecap="round" opacity="0.55">
        <line x1="214" x2="310" y1="158" y2="158" strokeWidth="2" />
        <line x1="228" x2="296" y1="167" y2="167" strokeWidth="1.6" />
        <line x1="242" x2="282" y1="176" y2="176" strokeWidth="1.2" />
      </g>
      <path d="M0 150 L42 150 L54 138 L60 150 L96 150 L104 132 L112 150 L360 150" fill="none" stroke="#1b1340" strokeWidth="2.5" opacity="0.55" />
    </svg>
  );
}

export function Home() {
  const L = useL();
  const data = useData();
  const found = useCompanion((state) => state.found);
  const recent = useCompanion((state) => state.recent);
  const route = useCompanion((state) => state.route);
  const favorites = useUserStore((state) => state.favorites);
  const { stats } = data;
  const share = stats.trackTotal ? stats.trackFound / stats.trackTotal : 0;
  const percent = Math.floor(share * 1000) / 10;
  const meta = leonidaMeta();
  const story = useStoryProgress();

  const lastFound = useMemo(
    () =>
      Object.entries(found)
        .filter(([id]) => !isGuideKey(id))
        .sort((a, b) => b[1].localeCompare(a[1]))
        .slice(0, 4)
        .map(([id]) => data.byId.get(id))
        .filter((place) => place !== undefined),
    [found, data.byId],
  );
  const lastViewed = recent.map((id) => data.byId.get(id)).find((place) => place !== undefined);
  const favoritePlaces = useMemo(
    () =>
      [...favorites]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 4)
        .map((item) => data.byId.get(item.placeId))
        .filter((place) => place !== undefined),
    [favorites, data.byId],
  );
  const groups = GROUPS.map((group) => ({ group, stat: stats.byGroup.get(group.id) })).filter(
    (item) => item.stat && item.stat.trackTotal > 0,
  );
  const visited = route ? route.visited.filter((id) => route.order.includes(id)).length : 0;

  return (
    <div className="lz-col">
      <header className="lz-head">
        <h1>
          <Wordmark />
          <span className="lz-tagline">{L('неофициальный любительский помощник по GTA VI', 'an unofficial fan helper for GTA VI')}</span>
        </h1>
        <button className="lz-iconbtn" aria-label={L('Настройки', 'Settings')} onClick={() => go('me', { page: 'settings' })}>
          <Icon name="settings" size={21} />
        </button>
      </header>
      {isMachineTranslated() ? (
        <Note info icon="language">
          {L(
            'Это машинный перевод Google Переводчика. Он может ошибаться. Названия, коды и кнопки оставлены как в игре.',
            'This is a machine translation by Google Translate. It may be wrong. Names, codes and buttons are kept as in the game.',
          )}
        </Note>
      ) : null}

      <button className="lz-searchpill" onClick={() => openSearch()}>
        <Icon name="search" size={19} />
        <span>{L('Найти место, категорию или координаты', 'Find a place, category or coordinates')}</span>
      </button>

      {stats.total === 0 ? (
        <div style={{ marginTop: 14 }}>
          <Note info icon="map-2">
            <p>{L('Карта пока пустая: база объектов не загружена. Миссии и справочник работают и без неё.', 'The map is empty for now: the point base is not loaded. Missions and the reference work without it.')}</p>
            <button className="lz-link" style={{ minHeight: 32 }} onClick={() => go('me', { page: 'base' })}>
              {L('Загрузить базу из файла', 'Load the base from a file')}
            </button>
          </Note>
        </div>
      ) : null}

      <section className="lz-hero" style={{ marginTop: 14 }} aria-label={L('Прогресс', 'Progress')}>
        <SunDial share={share} />
        <div className="copy">
          <div className="pct num">
            {percent.toLocaleString('ru-RU')}
            <small>%</small>
          </div>
          <p className="lead">
            {L('Найдено', 'Found')} {formatNumber(stats.trackFound)} {L('из', 'of')} {formatNumber(stats.trackTotal)}
          </p>
          <div className="foot">
            <button className="lz-btn is-primary" onClick={() => showMap('home')}>
              <Icon name="map-2" size={19} />
              {L('Открыть карту', 'Open the map')}
            </button>
            <button className="lz-btn" onClick={() => go('tools', { tool: 'progress' })}>
              <Icon name="trophy" size={19} />
              {L('Счётчик', 'Tracker')}
            </button>
          </div>
        </div>
      </section>

      <h2 className="lz-h2">
        {L('Сюжет', 'Story')}
        <button className="lz-link" onClick={() => go('missions')}>
          {L('Все миссии', 'All missions')}
        </button>
      </h2>
      <div className="lz-panel">
        <button className="lz-row" onClick={() => go('missions', story.next ? { missionId: story.next.id } : {})}>
          <Glyph icon="list-check" color="#ffc04d" round />
          <span className="body">
            <span className="title">{story.next ? story.next.name : L('Сюжет пройден', 'Story completed')}</span>
            <span className="sub">
              {story.next ? `${L('Следующая миссия, глава', 'Next mission, chapter')} ${story.next.ch}` : L('Все 91 миссия отмечены', 'All 91 missions are marked')}
            </span>
            <Bar value={story.done.size} total={GUIDE_COUNTS.missions} color="#ffc04d" />
          </span>
          <span className="trail num">
            {story.done.size} / {GUIDE_COUNTS.missions}
          </span>
        </button>
      </div>
      <div className="lz-grid2" style={{ marginTop: 10 }}>
        {REFERENCE_TILES.map((tile) => (
          <button key={tile.id} className="lz-tile" onClick={() => go('db', { guide: tile.id })}>
            <Glyph icon={tile.icon} color={tile.color} />
            <b>{L(tile.ru, tile.en)}</b>
            <small>{L(tile.subRu, tile.subEn)}</small>
          </button>
        ))}
      </div>

      {route || lastViewed ? (
        <>
          <h2 className="lz-h2">{L('Продолжить', 'Continue')}</h2>
          <div className="lz-panel lz-list">
            {route ? (
              <button className="lz-row" onClick={() => go('tools', { tool: 'route' })}>
                <Glyph icon="route" color="#ffc04d" round />
                <span className="body">
                  <span className="title">{L('Текущий маршрут', 'Current route')}</span>
                  <span className="sub">
                    {L('Пройдено', 'Visited')} {visited} {L('из', 'of')} {route.order.length}
                  </span>
                </span>
                <Icon name="chevron-right" size={18} />
              </button>
            ) : null}
            {lastViewed ? (
              <PlaceRow place={lastViewed} found={Boolean(found[lastViewed.id])} onOpen={() => openPlace(lastViewed)} onMap={() => openPlace(lastViewed, { map: true })} />
            ) : null}
          </div>
        </>
      ) : null}

      <h2 className="lz-h2">
        {L('По разделам', 'By group')}
        <button className="lz-link" onClick={() => go('db', { dbGroup: null, dbList: false })}>
          {L('Вся база', 'Whole database')}
        </button>
      </h2>
      <div className="lz-panel">
        {groups.map(({ group, stat }) => (
          <button key={group.id} className="lz-row" onClick={() => go('db', { dbGroup: group.id, dbList: false })}>
            <Glyph icon={group.icon} color={group.color} />
            <span className="body">
              <span className="title">{L(group.ru, group.en)}</span>
              <Bar value={stat!.trackFound} total={stat!.trackTotal} color={group.color} />
            </span>
            <span className="trail num">
              {formatNumber(stat!.trackFound)} / {formatNumber(stat!.trackTotal)}
            </span>
          </button>
        ))}
      </div>

      <h2 className="lz-h2">
        {L('Инструменты', 'Tools')}
        <button className="lz-link" onClick={() => go('tools', { tool: null })}>
          {L('Все', 'All')}
        </button>
      </h2>
      <div className="lz-grid2">
        {TOOLS.filter((tool) => ['nearby', 'route', 'session', 'money'].includes(tool.id)).map((tool) => (
          <button key={tool.id} className="lz-tile" onClick={() => go('tools', { tool: tool.id })}>
            <Glyph icon={tool.icon} color="#5fe0c2" />
            <b>{L(tool.ru, tool.en)}</b>
            <small>{L(tool.ruHint, tool.enHint)}</small>
          </button>
        ))}
      </div>

      {lastFound.length ? (
        <>
          <h2 className="lz-h2">{L('Недавно найдено', 'Recently found')}</h2>
          <div className="lz-panel lz-list">
            {lastFound.map((place) => (
              <PlaceRow key={place.id} place={place} found onOpen={() => openPlace(place)} />
            ))}
          </div>
        </>
      ) : null}

      {favoritePlaces.length ? (
        <>
          <h2 className="lz-h2">
            {L('Избранное', 'Favorites')}
            <button
              className="lz-link"
              onClick={() => go('db', { dbGroup: null, dbList: true, filters: { ...DEFAULT_COMPANION_FILTERS, datasets: ['leonida', 'gtadb', 'personal'], favoritesOnly: true } })}
            >
              {L('Все', 'All')} {favorites.length}
            </button>
          </h2>
          <div className="lz-panel lz-list">
            {favoritePlaces.map((place) => (
              <PlaceRow key={place.id} place={place} found={Boolean(found[place.id])} onOpen={() => openPlace(place)} onMap={() => openPlace(place, { map: true })} />
            ))}
          </div>
        </>
      ) : null}

      <h2 className="lz-h2">{L('Что в базе', 'What is in the base')}</h2>
      <div className="lz-panel is-pad">
        <p>
          {L(
            `${formatNumber(stats.total)} ${pluralRu(stats.total, 'объект', 'объекта', 'объектов')} в ${data.kinds.length} категориях — все с координатами на карте.`,
            `${formatNumber(stats.total)} places in ${data.kinds.length} categories, all positioned on the map.`,
          )}
        </p>
        <p className="lz-meta" style={{ marginTop: 6 }}>
          {L('Импорт', 'Imported')}: {meta?.importedAt ?? '—'}.{' '}
          {L(
            `Справочник: ${GUIDE_COUNTS.missions} миссия, ${GUIDE_COUNTS.weapons} ствола и ${GUIDE_COUNTS.unique} уникальных вариантов, ${GUIDE_COUNTS.trophies} трофеев, ${GUIDE_COUNTS.cheats} чит-код, ${GUIDE_COUNTS.glitches} багов и глитчей.`,
            `Reference: ${GUIDE_COUNTS.missions} missions, ${GUIDE_COUNTS.weapons} guns and ${GUIDE_COUNTS.unique} unique variants, ${GUIDE_COUNTS.trophies} trophies, ${GUIDE_COUNTS.cheats} cheats, ${GUIDE_COUNTS.glitches} bugs and glitches.`,
          )}
        </p>
        <button className="lz-link" style={{ marginTop: 10, minHeight: 32 }} onClick={() => go('me', { page: 'sources' })}>
          {L('Источники и лицензии', 'Sources and licences')}
        </button>
      </div>
    </div>
  );
}
