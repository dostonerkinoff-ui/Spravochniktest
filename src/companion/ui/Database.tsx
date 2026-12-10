import { useEffect, useMemo, useState } from 'react';
import { useData } from '../context';
import { GROUPS, categoryDef, groupDef, kindsOfGroup } from '../data/categories';
import { COLLECTIONS, collectionDef, inCollection } from '../data/collections';
import { isBareCommunityPlace } from '../data/community-kinds';
import { datasetOf } from '../data/points';
import { DEFAULT_COMPANION_FILTERS, activeFilterCount, applyFilters, withMainBase, type CompanionFilters } from '../filters';
import { formatNumber, useL } from '../i18n';
import { go, openSearch, resetFilters, setFilters, showMap, toast, useCompanion } from '../store';
import { openPlace } from './actions';
import { Icon } from './Icon';
import { ReferenceIndex, ReferencePage } from './guide/Reference';
import { Bar, Empty, Glyph, PageHead, PlaceRow, Segmented } from './primitives';
import { HelpButton } from './Help';
import { CommunityChips } from './CommunityChips';

const PAGE = 60;

function listTitle(filters: CompanionFilters, L: (ru: string, en: string) => string): string {
  const collection = collectionDef(filters.collection);
  if (collection && !filters.categories.length && !filters.groups.length) return L(collection.ru, collection.en);
  if (filters.categories.length === 1 && !filters.groups.length) {
    const category = categoryDef(filters.categories[0]!);
    return L(category.ru, category.en);
  }
  if (filters.groups.length === 1 && !filters.categories.length) {
    const group = groupDef(filters.groups[0]!);
    return L(group.ru, group.en);
  }
  if (filters.favoritesOnly && !filters.categories.length && !filters.groups.length) return L('Избранное', 'Favorites');
  if (filters.datasets.length === 1 && filters.datasets[0] === 'gtadb') return L('База сообщества', 'Community base');
  return L('Объекты', 'Places');
}

function PlaceList() {
  const L = useL();
  const data = useData();
  const filters = useCompanion((state) => state.filters);
  const dbGroup = useCompanion((state) => state.dbGroup);
  const found = useCompanion((state) => state.found);
  const [limit, setLimit] = useState(PAGE);
  const [sort, setSort] = useState<'source' | 'name'>('source');
  const places = useMemo(() => {
    const list = applyFilters(data.all, filters, data.context);
    return sort === 'name' ? [...list].sort((a, b) => a.title.localeCompare(b.title)) : list;
  }, [data.all, data.context, filters, sort]);
  useEffect(() => setLimit(PAGE), [filters, sort]);
  const active = activeFilterCount(filters);
  const foundHere = places.reduce((sum, place) => sum + (found[place.id] ? 1 : 0), 0);
  const bareCount = useMemo(() => data.all.filter((place) => datasetOf(place) === 'gtadb' && isBareCommunityPlace(place)).length, [data.all]);

  return (
    <div className="lz-col">
      <PageHead title={listTitle(filters, L)} onBack={() => useCompanion.setState({ dbList: false, dbGroup, filters: withMainBase(filters) })}>
        <button className="lz-iconbtn" aria-label={L('Поиск', 'Search')} onClick={() => openSearch()}>
          <Icon name="search" size={21} />
        </button>
        <button className="lz-iconbtn" aria-label={L('Фильтры', 'Filters')} onClick={() => useCompanion.setState({ sheet: 'filters' })}>
          <Icon name="adjustments-horizontal" size={21} />
          {active ? <span className="lz-badge num">{active}</span> : null}
        </button>
      </PageHead>

      <Segmented
        label={L('Статус', 'Status')}
        value={filters.found}
        onChange={(value) => setFilters({ found: value })}
        options={[
          { value: 'all', label: L('Все', 'All') },
          { value: 'missing', label: L('Не найдено', 'Not found') },
          { value: 'found', label: L('Найдено', 'Found') },
        ]}
      />

      <div className="lz-row-btns" style={{ margin: '12px 0' }}>
        <button className="lz-btn is-primary" disabled={!places.length} onClick={() => showMap('db')}>
          <Icon name="map-2" size={19} />
          {L('Показать на карте', 'Show on the map')}
        </button>
        <button
          className="lz-btn"
          disabled={!places.length}
          onClick={() => {
            const ids = places.filter((place) => place.position && !found[place.id]).slice(0, 80).map((place) => place.id);
            if (!ids.length) {
              toast(L('Здесь всё уже найдено', 'Everything here is already found'));
              return;
            }
            useCompanion.setState({ routeDraft: ids });
            go('tools', { tool: 'route' });
          }}
        >
          <Icon name="route" size={19} />
          {L('Маршрут по ненайденным', 'Route through unfound')}
        </button>
      </div>

      {filters.datasets.includes('gtadb') ? (
        <div style={{ marginBottom: 10 }}>
          <CommunityChips />
        </div>
      ) : null}

      {filters.datasets.includes('gtadb') && bareCount ? (
        <p className="lz-sub" style={{ marginBottom: 8 }}>
          {filters.bareCommunity
            ? L('Показаны и записи базы сообщества без названия и сведений.', 'Community records with no name or details are shown too.')
            : L(`Скрыто записей базы сообщества без названия и сведений: ${formatNumber(bareCount)}.`, `Hidden community records with no name or details: ${formatNumber(bareCount)}.`)}{' '}
          <button className="lz-link" onClick={() => setFilters({ bareCommunity: !filters.bareCommunity })}>
            {filters.bareCommunity ? L('Скрыть их', 'Hide them') : L('Показать все', 'Show all')}
          </button>
        </p>
      ) : null}

      <p className="lz-sub" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
        <span className="num">
          {formatNumber(places.length)} {L('в списке, найдено', 'listed, found')} {formatNumber(foundHere)}
        </span>
        <button className="lz-link" onClick={() => setSort(sort === 'name' ? 'source' : 'name')}>
          {sort === 'name' ? L('По алфавиту', 'A to Z') : L('Как в базе', 'Source order')}
        </button>
      </p>

      {places.length ? (
        <div className="lz-panel lz-list">
          {places.slice(0, limit).map((place) => (
            <PlaceRow
              key={place.id}
              place={place}
              found={Boolean(found[place.id])}
              onOpen={() => openPlace(place)}
              onMap={place.position ? () => openPlace(place, { map: true }) : undefined}
            />
          ))}
        </div>
      ) : (
        <Empty icon="filter">
          <p>{L('Под эти условия ничего не подходит.', 'Nothing matches these conditions.')}</p>
          <button className="lz-btn" onClick={resetFilters}>
            {L('Сбросить фильтры', 'Clear filters')}
          </button>
        </Empty>
      )}
      {places.length > limit ? (
        <button className="lz-btn is-wide" style={{ marginTop: 12 }} onClick={() => setLimit(limit + PAGE)}>
          {L('Показать ещё', 'Show more')} {Math.min(PAGE, places.length - limit)}
        </button>
      ) : null}
    </div>
  );
}

function GroupView() {
  const L = useL();
  const data = useData();
  const dbGroup = useCompanion((state) => state.dbGroup)!;
  const group = groupDef(dbGroup);
  const categories = kindsOfGroup(dbGroup, data.kinds);
  const stat = data.stats.byGroup.get(dbGroup);
  const open = (filters: Partial<CompanionFilters>) =>
    useCompanion.setState({ dbList: true, filters: { ...DEFAULT_COMPANION_FILTERS, ...filters } });
  return (
    <div className="lz-col">
      <PageHead title={L(group.ru, group.en)} onBack={() => useCompanion.setState({ dbGroup: null })}>
        <button className="lz-iconbtn" aria-label={L('Поиск', 'Search')} onClick={() => openSearch()}>
          <Icon name="search" size={21} />
        </button>
      </PageHead>
      <div className="lz-row-btns" style={{ marginBottom: 14 }}>
        <button className="lz-btn" onClick={() => open({ groups: [dbGroup] })}>
          <Icon name="list-details" size={19} />
          {L('Весь раздел списком', 'Whole group as a list')}
          <span className="lz-meta num">{formatNumber(stat?.total ?? 0)}</span>
        </button>
        <button
          className="lz-btn"
          onClick={() => {
            useCompanion.setState({ filters: { ...DEFAULT_COMPANION_FILTERS, groups: [dbGroup] } });
            showMap('db');
          }}
        >
          <Icon name="map-2" size={19} />
          {L('Раздел на карте', 'Group on the map')}
        </button>
      </div>
      <div className="lz-panel">
        {categories.map((category) => {
          const item = data.stats.byKind.get(category.id);
          return (
            <button key={category.id} className="lz-row" onClick={() => open({ categories: [category.id] })}>
              <Glyph icon={category.icon} color={category.color} />
              <span className="body">
                <span className="title is-wrap">{L(category.ru, category.en)}</span>
                {category.track ? <Bar value={item?.found ?? 0} total={item?.total ?? 0} color={category.color} /> : null}
              </span>
              <span className="trail num">
                {category.track ? `${formatNumber(item?.found ?? 0)} / ` : ''}
                {formatNumber(item?.total ?? 0)}
                <Icon name="chevron-right" size={16} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Database() {
  const L = useL();
  const data = useData();
  const dbGroup = useCompanion((state) => state.dbGroup);
  const dbList = useCompanion((state) => state.dbList);
  const guide = useCompanion((state) => state.guide);
  // Read before the early returns below: a hook must run on every render of this component.
  const showBare = useCompanion((state) => state.filters.bareCommunity);
  if (guide && guide !== 'endings' && guide !== 'side') return <ReferencePage id={guide} />;
  if (dbList) return <PlaceList />;
  if (dbGroup) return <GroupView />;
  // The number on the tile is what its list will show: records with nothing but a position are hidden by default.
  const communityCount = data.all.filter((place) => datasetOf(place) === 'gtadb' && (showBare || !isBareCommunityPlace(place))).length;
  return (
    <div className="lz-col">
      <PageHead title={L('База', 'Database')}>
        <HelpButton topic="database" />
        <button className="lz-iconbtn" aria-label={L('Фильтры', 'Filters')} onClick={() => useCompanion.setState({ sheet: 'filters' })}>
          <Icon name="adjustments-horizontal" size={21} />
        </button>
      </PageHead>
      <button className="lz-searchpill" onClick={() => openSearch()}>
        <Icon name="search" size={19} />
        <span>{L('Поиск по всей базе', 'Search the whole database')}</span>
      </button>

      <h2 className="lz-h2">{L('Справочник', 'Reference')}</h2>
      <ReferenceIndex />

      {data.stats.total ? (
        <>
          <h2 className="lz-h2">{L('Подборки', 'Collections')}</h2>
          <div className="lz-panel">
            {COLLECTIONS.map((collection) => {
              const count = data.leonida.reduce((sum, place) => sum + (inCollection(collection, place) ? 1 : 0), 0);
              if (!count) return null;
              return (
                <button key={collection.id} className="lz-row" onClick={() => useCompanion.setState({ dbList: true, filters: { ...DEFAULT_COMPANION_FILTERS, collection: collection.id } })}>
                  <Glyph icon={collection.icon} color={collection.color} />
                  <span className="body">
                    <span className="title">{L(collection.ru, collection.en)}</span>
                    <span className="sub" style={{ whiteSpace: 'normal' }}>
                      {L(collection.hintRu, collection.hintEn)}
                    </span>
                  </span>
                  <span className="trail num">
                    {formatNumber(count)}
                    <Icon name="chevron-right" size={16} />
                  </span>
                </button>
              );
            })}
          </div>
        </>
      ) : null}

      <h2 className="lz-h2">
        {L('Объекты на карте', 'Places on the map')}
        <button
          className="lz-link"
          onClick={() => useCompanion.setState({ dbList: true, filters: DEFAULT_COMPANION_FILTERS })}
        >
          {L('Все', 'All')} {formatNumber(data.stats.total)}
        </button>
      </h2>
      <div className="lz-panel">
        {GROUPS.filter((group) => data.stats.byGroup.has(group.id)).map((group) => {
          const stat = data.stats.byGroup.get(group.id)!;
          const count = kindsOfGroup(group.id, data.kinds).length;
          return (
            <button key={group.id} className="lz-row" onClick={() => useCompanion.setState({ dbGroup: group.id, dbList: false })}>
              <Glyph icon={group.icon} color={group.color} large />
              <span className="body">
                <span className="title">{L(group.ru, group.en)}</span>
                <span className="sub">
                  {L('Категорий', 'Categories')}: {count}
                </span>
                {stat.trackTotal ? <Bar value={stat.trackFound} total={stat.trackTotal} color={group.color} /> : null}
              </span>
              <span className="trail num">
                {formatNumber(stat.total)}
                <Icon name="chevron-right" size={16} />
              </span>
            </button>
          );
        })}
      </div>

      <h2 className="lz-h2">{L('Другие базы', 'Other bases')}</h2>
      <div className="lz-panel">
        {communityCount ? (
        <button
          className="lz-row"
          onClick={() => useCompanion.setState({ dbList: true, filters: { ...DEFAULT_COMPANION_FILTERS, datasets: ['gtadb'] } })}
        >
          <Glyph icon="users" color="#73cbbb" large />
          <span className="body">
            <span className="title">{L('База сообщества', 'Community base')}</span>
            <span className="sub">{L('Здания и места из открытых данных сообщества', 'Buildings and places from open community data')}</span>
          </span>
          <span className="trail num">
            {formatNumber(communityCount)}
            <Icon name="chevron-right" size={16} />
          </span>
        </button>
        ) : null}
        <button
          className="lz-row"
          onClick={() => useCompanion.setState({ dbList: true, filters: { ...DEFAULT_COMPANION_FILTERS, datasets: ['personal'] } })}
        >
          <Glyph icon="filled:map-pin" color="#c9a9ef" large />
          <span className="body">
            <span className="title">{L('Мои метки', 'My markers')}</span>
            <span className="sub">{L('То, что вы поставили на карту сами', 'Markers you placed yourself')}</span>
          </span>
          <Icon name="chevron-right" size={16} />
        </button>
      </div>

      <h2 className="lz-h2">{L('Чего пока нет', 'What is still missing')}</h2>
      <div className="lz-panel is-pad">
        <p className="lz-sub">
          {L(
            'Предметы, одежда по магазинам, недвижимость и животные пока не внесены: по ним нет данных, сверенных хотя бы по двум источникам. Страниц с выдуманными сведениями здесь не будет.',
            'Items, clothing by shop, property and animals are not in yet: there is no data checked against at least two sources. There will be no pages with made-up facts.',
          )}
        </p>
      </div>
    </div>
  );
}
