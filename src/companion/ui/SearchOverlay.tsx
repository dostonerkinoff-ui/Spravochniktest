import { useEffect, useMemo, useRef, useState } from 'react';
import { useUserStore } from '../../stores/atlas';
import { useData } from '../context';
import { categoryDef, groupDef, type GroupId } from '../data/categories';
import { DEFAULT_COMPANION_FILTERS } from '../filters';
import { formatPosition } from '../geo/coordinates';
import { formatNumber, useL, useLangStore } from '../i18n';
import { buildDocs } from '../search/docs';
import { useDescriptions } from '../data/descriptions';
import { buildIndex, search, type DocKind, type SearchHit } from '../search/engine';
import { detectActions, type SearchAction } from '../search/intent';
import { clearHistory, closeSearch, go, pushHistory, useCompanion, type GuideId, type Section, type ToolId } from '../store';
import { MISSION_BY_ID } from '../guide/missions';
import { TOOLS } from '../tools/registry';
import { openPlace } from './actions';
import { Icon, type IconName } from './Icon';
import { Chip, Empty, Glyph, PlaceRow } from './primitives';

type Scope = 'all' | 'places' | 'guide' | 'categories' | 'tools';
const SCOPES: Record<Scope, ReadonlySet<DocKind> | undefined> = {
  all: undefined,
  places: new Set<DocKind>(['point', 'place', 'marker']),
  guide: new Set<DocKind>(['mission', 'guide']),
  categories: new Set<DocKind>(['category', 'group']),
  tools: new Set<DocKind>(['tool', 'section']),
};
/** How a reference hit is labelled and which page it opens. */
const GUIDE_HITS: Record<string, { page: GuideId; icon: IconName; color: string; ru: string; en: string }> = {
  page: { page: 'weapons', icon: 'book-2', color: '#b1c6ce', ru: 'Раздел справочника', en: 'Reference page' },
  weapon: { page: 'weapons', icon: 'leo:pistol', color: '#ff8f70', ru: 'Оружие', en: 'Weapon' },
  unique: { page: 'weapons', icon: 'leo:pistol-star', color: '#ff8f70', ru: 'Уникальное оружие', en: 'Unique weapon' },
  trophy: { page: 'trophies', icon: 'trophy', color: '#ffd76a', ru: 'Трофей', en: 'Trophy' },
  cheat: { page: 'cheats', icon: 'device-gamepad', color: '#c9a9ef', ru: 'Чит-код', en: 'Cheat code' },
  glitch: { page: 'glitches', icon: 'bug', color: '#ff6fae', ru: 'Баг или глитч', en: 'Bug or glitch' },
  secret: { page: 'secrets', icon: 'spy', color: '#c9a9ef', ru: 'Секрет или тайное задание', en: 'Secret or hidden mission' },
  vehicle: { page: 'vehicles', icon: 'car', color: '#7fc8ff', ru: 'Транспорт', en: 'Vehicle' },
  car: { page: 'vehicles', icon: 'gauge', color: '#7fc8ff', ru: 'Машина: характеристики и где достать', en: 'Car: stats and where to get it' },
  side: { page: 'side', icon: 'heart-handshake', color: '#ffc04d', ru: 'Побочные задания', en: 'Side missions' },
  char: { page: 'characters', icon: 'users', color: '#8fd9c0', ru: 'Персонаж', en: 'Character' },
  code: { page: 'codes', icon: 'lock-open', color: '#ffc04d', ru: 'Код', en: 'Code' },
  tip: { page: 'tips', icon: 'bulb', color: '#ffd76a', ru: 'Совет', en: 'Tip' },
  fast: { page: 'vehicles', icon: 'car-turbine', color: '#7fc8ff', ru: 'Самые быстрые машины', en: 'Fastest cars' },
};
const SECTION_ICON: Record<Section, IconName> = {
  home: 'home',
  missions: 'list-check',
  map: 'map-2',
  db: 'category',
  tools: 'tools',
  me: 'user-circle',
};

export function SearchOverlay() {
  const L = useL();
  const lang = useLangStore((state) => state.lang);
  const data = useData();
  const seed = useCompanion((state) => state.searchSeed);
  const history = useCompanion((state) => state.history);
  const found = useCompanion((state) => state.found);
  const notes = useUserStore((state) => state.notes);
  const [query, setQuery] = useState(seed);
  const russian = useDescriptions((state) => state.ru);
  const russianNames = useDescriptions((state) => state.names);
  const [scope, setScope] = useState<Scope>('all');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeSearch();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const index = useMemo(
    () => buildIndex(buildDocs(data.all, new Map(notes.map((note) => [note.placeId, note.text])), russian, russianNames)),
    [data.all, notes, russian, russianNames],
  );
  const trimmed = query.trim();
  const hits = useMemo<SearchHit[]>(
    () => (trimmed.length >= 2 ? search(index, trimmed, 80, SCOPES[scope]) : []),
    [index, trimmed, scope],
  );
  const actions = useMemo<SearchAction[]>(
    () => (trimmed.length >= 2 && scope === 'all' ? detectActions(trimmed, data.leonida, data.towns) : []),
    [trimmed, scope, data.leonida, data.towns],
  );

  function finish() {
    pushHistory(trimmed);
    closeSearch();
  }
  function browse(kinds: string[], groups: GroupId[], region: string | null) {
    finish();
    go('db', {
      dbGroup: null,
      dbList: true,
      filters: { ...DEFAULT_COMPANION_FILTERS, categories: kinds, groups, regions: region ? [region] : [] },
    });
  }
  function openTool(tool: ToolId) {
    finish();
    go('tools', { tool });
  }

  const suggestions = lang === 'ru'
    ? ['Hey Arnold', 'чит на деньги', 'самая быстрая машина', 'банкоматы в Вайс-Сити', 'трофеи', '-260, 715', 'денежный глитч']
    : ['Hey Arnold', 'cheat codes', 'Thrax', 'ATMs in Vice City', 'trophies', '-260, 715', 'glitches'];

  return (
    <div className="lz-search" role="dialog" aria-modal="true" aria-label={L('Поиск', 'Search')}>
      <div className="top">
        <div className="inputwrap">
          <Icon name="search" size={20} />
          <input
            ref={input}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={250}
            value={query}
            placeholder={L('Миссии, оружие, места, координаты', 'Missions, weapons, places, coordinates')}
            aria-label={L('Поиск по всей базе', 'Search everything')}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') pushHistory(trimmed);
            }}
          />
        </div>
        <button className="lz-btn is-quiet" onClick={closeSearch}>
          {L('Закрыть', 'Close')}
        </button>
      </div>
      <div className="body">
        {trimmed.length < 2 ? (
          <>
            {history.length ? (
              <>
                <h2 className="lz-h2" style={{ marginTop: 8 }}>
                  {L('Вы искали', 'Recent searches')}
                  <button className="lz-link" onClick={clearHistory}>
                    {L('Очистить', 'Clear')}
                  </button>
                </h2>
                <div className="lz-chips is-wrap">
                  {history.map((item) => (
                    <Chip key={item} onClick={() => setQuery(item)}>
                      <Icon name="history" size={15} />
                      {item}
                    </Chip>
                  ))}
                </div>
              </>
            ) : null}
            <h2 className="lz-h2">{L('Попробуйте', 'Try')}</h2>
            <div className="lz-chips is-wrap">
              {suggestions.map((item) => (
                <Chip key={item} onClick={() => setQuery(item)}>
                  {item}
                </Chip>
              ))}
            </div>
            <p className="lz-meta" style={{ marginTop: 18 }}>
              {L(
                'Поиск понимает русский и английский, опечатки, транслит и текст в неверной раскладке. Названия объектов в базе — английские.',
                'Search understands Russian and English, typos, transliteration and the wrong keyboard layout.',
              )}
            </p>
          </>
        ) : (
          <>
            <div className="lz-chips">
              {(
                [
                  ['all', L('Всё', 'All')],
                  ['places', L('Места', 'Places')],
                  ['guide', L('Миссии и справочник', 'Missions & reference')],
                  ['categories', L('Категории', 'Categories')],
                  ['tools', L('Разделы и инструменты', 'Sections & tools')],
                ] as [Scope, string][]
              ).map(([id, label]) => (
                <Chip key={id} active={scope === id} onClick={() => setScope(id)}>
                  {label}
                </Chip>
              ))}
            </div>

            {actions.map((action, index2) => {
              if (action.type === 'coords')
                return (
                  <button
                    key={`a${index2}`}
                    className="lz-answer"
                    onClick={() => {
                      finish();
                      useCompanion.setState({ nearby: { center: action.position, radius: useCompanion.getState().nearby.radius } });
                      go('tools', { tool: 'nearby' });
                    }}
                  >
                    <Glyph icon="radar-2" color="#ff6fae" />
                    <span className="body2">
                      <b>{L('Что рядом с', 'What is near')} {formatPosition(action.position)}</b>
                      <small>{L('Открыть поиск вокруг этих координат', 'Open the nearby finder at these coordinates')}</small>
                    </span>
                    <Icon name="chevron-right" size={18} />
                  </button>
                );
              if (action.type === 'browse') {
                const names = [
                  ...action.groups.map((group) => L(groupDef(group).ru, groupDef(group).en)),
                  ...action.kinds.map((kind) => L(categoryDef(kind).ru, categoryDef(kind).en)),
                ];
                return (
                  <button key={`a${index2}`} className="lz-answer" onClick={() => browse(action.kinds, action.groups, action.region)}>
                    <Glyph icon="filter" color="#ffc04d" />
                    <span className="body2">
                      <b>
                        {names.length ? names.join(', ') : L('Все объекты', 'Everything')}
                        {action.region ? L(` рядом с ${action.region}`, ` near ${action.region}`) : ''}
                      </b>
                      <small>
                        {L('Открыть список', 'Open the list')}: {formatNumber(action.count)}
                      </small>
                    </span>
                    <Icon name="chevron-right" size={18} />
                  </button>
                );
              }
              if (action.type === 'tool') {
                const tool = TOOLS.find((item) => item.id === action.tool)!;
                return (
                  <button key={`a${index2}`} className="lz-answer" onClick={() => openTool(tool.id)}>
                    <Glyph icon={tool.icon} color="#5fe0c2" />
                    <span className="body2">
                      <b>{L(tool.ru, tool.en)}</b>
                      <small>{L(tool.ruHint, tool.enHint)}</small>
                    </span>
                    <Icon name="chevron-right" size={18} />
                  </button>
                );
              }
              return null;
            })}

            {hits.length ? (
              <div className="lz-panel lz-list" style={{ marginTop: 8 }}>
                {hits.map((hit) => {
                  const { doc } = hit;
                  if (doc.kind === 'point' || doc.kind === 'place' || doc.kind === 'marker') {
                    const place = data.byId.get(doc.ref);
                    if (!place) return null;
                    return (
                      <PlaceRow
                        key={`p:${doc.ref}`}
                        place={place}
                        found={Boolean(found[place.id])}
                        onOpen={() => {
                          finish();
                          openPlace(place);
                        }}
                        onMap={
                          place.position
                            ? () => {
                                finish();
                                openPlace(place, { map: true });
                              }
                            : undefined
                        }
                      />
                    );
                  }
                  if (doc.kind === 'category') {
                    const category = categoryDef(doc.ref);
                    const stat = data.stats.byKind.get(doc.ref);
                    return (
                      <button key={`c:${doc.ref}`} className="lz-row" onClick={() => browse([doc.ref], [], null)}>
                        <Glyph icon={category.icon} color={category.color} />
                        <span className="body">
                          <span className="title">{L(category.ru, category.en)}</span>
                          <span className="sub">{L('Категория', 'Category')}</span>
                        </span>
                        <span className="trail num">{formatNumber(stat?.total ?? 0)}</span>
                      </button>
                    );
                  }
                  if (doc.kind === 'group') {
                    const group = groupDef(doc.ref as GroupId);
                    return (
                      <button
                        key={`g:${doc.ref}`}
                        className="lz-row"
                        onClick={() => {
                          finish();
                          go('db', { dbGroup: group.id, dbList: false });
                        }}
                      >
                        <Glyph icon={group.icon} color={group.color} />
                        <span className="body">
                          <span className="title">{L(group.ru, group.en)}</span>
                          <span className="sub">{L('Раздел базы', 'Database group')}</span>
                        </span>
                        <span className="trail num">{formatNumber(data.stats.byGroup.get(group.id)?.total ?? 0)}</span>
                      </button>
                    );
                  }
                  if (doc.kind === 'tool') {
                    const tool = TOOLS.find((item) => item.id === doc.ref);
                    if (!tool) return null;
                    return (
                      <button key={`t:${doc.ref}`} className="lz-row" onClick={() => openTool(tool.id)}>
                        <Glyph icon={tool.icon} color="#5fe0c2" />
                        <span className="body">
                          <span className="title">{L(tool.ru, tool.en)}</span>
                          <span className="sub">{L('Инструмент', 'Tool')}</span>
                        </span>
                        <Icon name="chevron-right" size={18} />
                      </button>
                    );
                  }
                  if (doc.kind === 'mission') {
                    const mission = MISSION_BY_ID.get(doc.ref);
                    if (!mission) return null;
                    return (
                      <button
                        key={`m:${doc.ref}`}
                        className="lz-row"
                        onClick={() => {
                          finish();
                          go('missions', { missionId: mission.id });
                        }}
                      >
                        <Glyph icon="list-check" color="#ffc04d" />
                        <span className="body">
                          <span className="title">{mission.name}</span>
                          <span className="sub">
                            {L('Миссия, глава', 'Mission, chapter')} {mission.ch}
                          </span>
                        </span>
                        <Icon name="chevron-right" size={18} />
                      </button>
                    );
                  }
                  if (doc.kind === 'guide') {
                    const [type, ...rest] = doc.ref.split(':');
                    const target = GUIDE_HITS[type!];
                    if (!target) return null;
                    const id = rest.join(':');
                    const page = type === 'page' ? (id as GuideId) : target.page;
                    const focus = type === 'page' ? null : type === 'unique' ? `u-${id}` : type === 'fast' ? `fast-${id}` : type === 'car' ? `car-${id}` : type === 'tip' ? `tip-${id}` : type === 'vehicle' ? `class-${rest[0]}` : id;
                    return (
                      <button
                        key={`r:${doc.ref}`}
                        className="lz-row"
                        onClick={() => {
                          finish();
                          go(page === 'endings' || page === 'side' ? 'missions' : 'db', { guide: page, guideFocus: focus });
                        }}
                      >
                        <Glyph icon={target.icon} color={target.color} />
                        <span className="body">
                          <span className="title">{doc.title}</span>
                          <span className="sub">{L(target.ru, target.en)}</span>
                        </span>
                        <Icon name="chevron-right" size={18} />
                      </button>
                    );
                  }
                  if (doc.kind === 'section') {
                    const target = doc.ref as Section;
                    const names: Record<Section, [string, string]> = {
                      home: ['Главная', 'Home'],
                      missions: ['Миссии', 'Missions'],
                      map: ['Карта', 'Map'],
                      db: ['База', 'Database'],
                      tools: ['Инструменты', 'Tools'],
                      me: ['Моя игра', 'My game'],
                    };
                    return (
                      <button
                        key={`s:${doc.ref}`}
                        className="lz-row"
                        onClick={() => {
                          finish();
                          go(target);
                        }}
                      >
                        <Glyph icon={SECTION_ICON[target]} color="#b1c6ce" />
                        <span className="body">
                          <span className="title">{L(...names[target])}</span>
                          <span className="sub">{L('Раздел приложения', 'App section')}</span>
                        </span>
                        <Icon name="chevron-right" size={18} />
                      </button>
                    );
                  }
                  return null;
                })}
              </div>
            ) : actions.length ? null : (
              <Empty icon="map-search">
                <p>
                  {L(
                    'Ничего не нашлось. Проверьте написание или попробуйте английское название.',
                    'Nothing found. Check the spelling or try another name.',
                  )}
                </p>
              </Empty>
            )}
          </>
        )}
      </div>
    </div>
  );
}
