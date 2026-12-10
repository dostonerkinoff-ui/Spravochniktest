import { useMemo, useState } from 'react';
import type { Position } from '../../../domain/types';
import { useData } from '../../context';
import { GROUPS, categoryDef, type GroupId } from '../../data/categories';
import { kindOf } from '../../data/points';
import { usePlaceName } from '../../data/descriptions';
import { placeRu } from '../../geo/map-names';
import { toggleValue } from '../../filters';
import { distance, formatDistance, formatPosition } from '../../geo/coordinates';
import { planRoute } from '../../geo/route';
import { formatNumber, useL, useLangStore } from '../../i18n';
import {
  deleteRoute,
  go,
  saveRoute,
  setActiveRoute,
  showMap,
  toast,
  toggleFound,
  toggleVisited,
  useCompanion,
} from '../../store';
import { moneyTargets, rankMoneyTargets, type MoneySort } from '../../tools/money';
import { openPlace, pickOnMap } from '../actions';
import { Icon } from '../Icon';
import { Chip, Empty, Glyph, Note, PlaceGlyph, PlaceRow, Segmented, Status, Switch } from '../primitives';

function build(ids: readonly string[], byId: ReadonlyMap<string, { position: Position | null }>, start: Position | null) {
  const stops = ids
    .map((id) => ({ id, position: byId.get(id)?.position ?? null }))
    .filter((stop): stop is { id: string; position: Position } => stop.position !== null);
  const plan = planRoute(stops, start);
  setActiveRoute({ ids: stops.map((stop) => stop.id), order: plan.order, visited: [], legs: plan.legs, total: plan.total, start });
}

export function RouteTool() {
  const L = useL();
  const placeName = usePlaceName();
  const lang = useLangStore((state) => state.lang);
  const data = useData();
  const route = useCompanion((state) => state.route);
  const draft = useCompanion((state) => state.routeDraft);
  const start = useCompanion((state) => state.routeStart);
  const routes = useCompanion((state) => state.routes);
  const found = useCompanion((state) => state.found);
  const [name, setName] = useState('');
  const [markFound, setMarkFound] = useState(true);

  if (route) {
    const visited = new Set(route.visited);
    const done = route.order.filter((id) => visited.has(id)).length;
    const offset = route.start ? 0 : -1;
    let remaining = 0;
    let previous: Position | null = route.start;
    for (const id of route.order) {
      const position = data.byId.get(id)?.position;
      if (!position || visited.has(id)) continue;
      if (previous) remaining += distance(previous, position);
      previous = position;
    }
    return (
      <>
        <div className="lz-panel is-pad">
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <span className="lz-stat num">
              {done} / {route.order.length}
            </span>
            <span className="lz-sub">{L('точек пройдено', 'stops visited')}</span>
          </div>
          <p className="lz-sub num" style={{ marginTop: 8 }}>
            {L('Весь маршрут', 'Whole route')}: {formatDistance(route.total, lang)}. {L('Осталось', 'Remaining')}: {formatDistance(remaining, lang)}
          </p>
          <p className="lz-meta" style={{ marginTop: 6 }}>
            {L(
              'Порядок подобран по прямым расстояниям между точками. Это не время в пути — дорожной сети в приложении нет.',
              'The order uses straight-line distances between stops. It is not a travel time: the app has no road network.',
            )}
          </p>
        </div>
        <div className="lz-row-btns" style={{ margin: '12px 0' }}>
          <button className="lz-btn is-primary" onClick={() => showMap('tools')}>
            <Icon name="map-2" size={19} />
            {L('Маршрут на карте', 'Route on the map')}
          </button>
          <button
            className="lz-btn"
            onClick={() => {
              useCompanion.setState({ routeDraft: route.ids });
              setActiveRoute(null);
            }}
          >
            <Icon name="pencil" size={19} />
            {L('Изменить точки', 'Edit stops')}
          </button>
        </div>
        <div className="lz-panel" style={{ padding: '0 14px' }}>
          <Switch
            checked={markFound}
            onChange={setMarkFound}
            label={L('Отмечать пройденное как найденное', 'Mark visited stops as found')}
          />
        </div>
        <div className="lz-panel lz-list" style={{ marginTop: 12 }}>
          {route.order.map((id, index) => {
            const place = data.byId.get(id);
            if (!place) return null;
            const leg = route.legs[index + offset];
            const isVisited = visited.has(id);
            return (
              <div key={id} className={`lz-row${isVisited ? ' is-found' : ''}`}>
                <button
                  className="lz-iconbtn is-plain"
                  role="checkbox"
                  aria-checked={isVisited}
                  aria-label={L(`Пройдено: ${placeName(place)}`, `Visited: ${place.title}`)}
                  onClick={() => {
                    toggleVisited(id);
                    if (markFound && !isVisited && !found[id]) toggleFound(id);
                  }}
                >
                  <Icon name={isVisited ? 'filled:circle-check' : 'circle'} size={24} className={isVisited ? 'lz-foundmark' : undefined} />
                </button>
                <button className="body" style={{ minHeight: 44 }} onClick={() => openPlace(place)}>
                  <span className="title">
                    <span className="num lz-meta">{index + 1}.</span> {placeName(place)}
                  </span>
                  <span className="sub">
                    {L(categoryDef(kindOf(place) ?? '').ru, categoryDef(kindOf(place) ?? '').en)}
                    {leg !== undefined ? `, ${L('переход', 'leg')} ${formatDistance(leg, lang)}` : ''}
                  </span>
                </button>
                <button className="lz-rowmap" aria-label={L('Показать на карте', 'Show on map')} onClick={() => openPlace(place, { map: true })}>
                  <Icon name="map-2" size={20} />
                </button>
              </div>
            );
          })}
        </div>
        <div className="lz-block">
          <h3>{L('Сохранить маршрут', 'Save this route')}</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              value={name}
              maxLength={80}
              placeholder={L('Название', 'Name')}
              aria-label={L('Название маршрута', 'Route name')}
              onChange={(event) => setName(event.target.value)}
            />
            <button
              className="lz-btn"
              disabled={!name.trim()}
              onClick={() => {
                saveRoute(name);
                setName('');
                toast(L('Маршрут сохранён', 'Route saved'));
              }}
            >
              {L('Сохранить', 'Save')}
            </button>
          </div>
        </div>
        <button className="lz-btn is-wide is-quiet is-danger" style={{ marginTop: 14 }} onClick={() => setActiveRoute(null)}>
          {L('Завершить маршрут', 'End this route')}
        </button>
      </>
    );
  }

  const draftPlaces = draft.map((id) => data.byId.get(id)).filter((place) => place !== undefined);
  return (
    <>
      <p className="lz-sub" style={{ marginBottom: 12 }}>
        {L(
          'Соберите точки, а приложение расставит их в удобном порядке. Добавлять можно из карточки объекта на карте, из списка базы или из «Плана на сессию».',
          'Collect stops and the app orders them sensibly. Add them from a place card on the map, a database list or the session plan.',
        )}
      </p>
      <div className="lz-row-btns">
        <button className="lz-btn" onClick={() => go('db', { dbGroup: null, dbList: false })}>
          <Icon name="category" size={19} />
          {L('Выбрать в базе', 'Choose in the database')}
        </button>
        <button className="lz-btn" onClick={() => go('tools', { tool: 'session' })}>
          <Icon name="list-check" size={19} />
          {L('План на сессию', 'Session plan')}
        </button>
      </div>

      <div className="lz-block">
        <h3>{L('Откуда начать', 'Starting point')}</h3>
        <div className="lz-panel is-pad" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ flex: 1 }} className="num">
            {start ? formatPosition(start) : L('Не задано — маршрут начнётся с крайней точки', 'Not set: the route starts at an outer stop')}
          </span>
          <button className="lz-link" onClick={() => pickOnMap('route-start')}>
            {L('На карте', 'On the map')}
          </button>
          {start ? (
            <button className="lz-link" onClick={() => useCompanion.setState({ routeStart: null })}>
              {L('Убрать', 'Clear')}
            </button>
          ) : null}
        </div>
      </div>

      <div className="lz-block">
        <h3 className="num">
          {L('Точки', 'Stops')}: {draftPlaces.length}
        </h3>
        {draftPlaces.length ? (
          <>
            <div className="lz-panel lz-list">
              {draftPlaces.map((place) => (
                <PlaceRow
                  key={place.id}
                  place={place}
                  found={Boolean(found[place.id])}
                  onOpen={() => openPlace(place)}
                  aside={
                    <button
                      className="lz-rowmap"
                      style={{ marginRight: 10, color: 'var(--mist)' }}
                      aria-label={L('Убрать из маршрута', 'Remove from route')}
                      onClick={() => useCompanion.setState({ routeDraft: draft.filter((id) => id !== place.id) })}
                    >
                      <Icon name="x" size={18} />
                    </button>
                  }
                />
              ))}
            </div>
            <div className="lz-row-btns" style={{ marginTop: 12 }}>
              <button className="lz-btn is-primary" disabled={draftPlaces.length < 2} onClick={() => build(draft, data.byId, start)}>
                <Icon name="route" size={19} />
                {L('Построить маршрут', 'Plan the route')}
              </button>
              <button className="lz-btn is-quiet" onClick={() => useCompanion.setState({ routeDraft: [] })}>
                {L('Очистить', 'Clear')}
              </button>
            </div>
          </>
        ) : (
          <Empty icon="route">
            <p>{L('Пока нет точек. Откройте объект на карте и нажмите «В маршрут».', 'No stops yet. Open a place on the map and tap "Add to route".')}</p>
          </Empty>
        )}
      </div>

      {routes.length ? (
        <div className="lz-block">
          <h3>{L('Сохранённые маршруты', 'Saved routes')}</h3>
          <div className="lz-panel">
            {routes.map((saved) => (
              <div key={saved.id} className="lz-row">
                <button
                  className="body"
                  style={{ minHeight: 44 }}
                  onClick={() => {
                    const order = saved.placeIds.filter((id) => data.byId.get(id)?.position);
                    const legs: number[] = [];
                    for (let i = 1; i < order.length; i++)
                      legs.push(distance(data.byId.get(order[i - 1]!)!.position!, data.byId.get(order[i]!)!.position!));
                    setActiveRoute({
                      ids: order,
                      order,
                      visited: saved.visited.filter((id) => order.includes(id)),
                      legs,
                      total: legs.reduce((sum, leg) => sum + leg, 0),
                      start: null,
                    });
                  }}
                >
                  <span className="title">{saved.name}</span>
                  <span className="sub num">
                    {L('Точек', 'Stops')}: {saved.placeIds.length}
                  </span>
                </button>
                <button className="lz-iconbtn is-plain" aria-label={L('Удалить маршрут', 'Delete route')} onClick={() => deleteRoute(saved.id)}>
                  <Icon name="trash" size={19} />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

export function SessionTool() {
  const L = useL();
  const lang = useLangStore((state) => state.lang);
  const data = useData();
  const found = data.context.found;
  const [town, setTown] = useState<string>(data.towns[0]?.name ?? '');
  const [groups, setGroups] = useState<GroupId[]>(['collectible', 'cards']);
  const [count, setCount] = useState(15);
  const centre = data.towns.find((item) => item.name === town);
  const plan = useMemo(() => {
    if (!centre) return [];
    const origin = { x: centre.x, y: centre.y };
    return data.leonida
      .filter((place) => {
        const kind = kindOf(place);
        if (!kind || !place.position || found.has(place.id)) return false;
        const category = categoryDef(kind);
        return category.track && groups.includes(category.group);
      })
      .map((place) => ({ place, d: distance(origin, place.position!) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, count);
  }, [centre, data.leonida, found, groups, count]);
  const preview = useMemo(
    () => (centre && plan.length > 1 ? planRoute(plan.map((item) => ({ id: item.place.id, position: item.place.position! })), { x: centre.x, y: centre.y }) : null),
    [plan, centre],
  );
  return (
    <>
      <div className="lz-block" style={{ marginTop: 0 }}>
        <h3>{L('Где играете', 'Where you are playing')}</h3>
        <div className="lz-chips is-wrap">
          {data.towns.map((item) => (
            <Chip key={item.name} active={town === item.name} onClick={() => setTown(item.name)}>
              {L(placeRu(item.name), item.name)}
            </Chip>
          ))}
        </div>
      </div>
      <div className="lz-block">
        <h3>{L('Что собираете', 'What you are after')}</h3>
        <div className="lz-chips is-wrap">
          {GROUPS.filter((group) => (data.stats.byGroup.get(group.id)?.trackTotal ?? 0) > 0).map((group) => (
            <Chip key={group.id} color={group.color} active={groups.includes(group.id)} onClick={() => setGroups(toggleValue(groups, group.id))}>
              {L(group.ru, group.en)}
            </Chip>
          ))}
        </div>
      </div>
      <div className="lz-block">
        <h3>{L('Сколько точек', 'How many stops')}</h3>
        <Segmented label={L('Количество', 'Count')} value={count} onChange={setCount} options={[10, 15, 25, 40].map((value) => ({ value, label: String(value) }))} />
      </div>

      {plan.length ? (
        <>
          <div className="lz-block">
            <h3 className="num">
              {L('План', 'Plan')}: {plan.length}
              {preview ? `, ${formatDistance(preview.total, lang)} ${L('по прямой', 'straight-line')}` : ''}
            </h3>
            <div className="lz-panel lz-list">
              {(preview ? preview.order.map((id) => data.byId.get(id)!) : plan.map((item) => item.place)).map((place) => (
                <PlaceRow key={place.id} place={place} onOpen={() => openPlace(place)} onMap={() => openPlace(place, { map: true })} />
              ))}
            </div>
          </div>
          <button
            className="lz-btn is-primary is-wide"
            style={{ marginTop: 12 }}
            onClick={() => {
              if (!centre) return;
              useCompanion.setState({ routeStart: { x: centre.x, y: centre.y } });
              build(plan.map((item) => item.place.id), data.byId, { x: centre.x, y: centre.y });
              go('tools', { tool: 'route' });
            }}
          >
            <Icon name="player-play" size={19} />
            {L('Начать по этому плану', 'Start with this plan')}
          </button>
          <p className="lz-meta" style={{ marginTop: 8 }}>
            {L(
              'В плане только названия и места: описания со спойлерами остаются скрытыми по вашим настройкам.',
              'The plan shows names and places only: spoiler descriptions stay hidden as you set them.',
            )}
          </p>
        </>
      ) : (
        <Empty icon="trophy">
          <p>{L('Рядом с этим городом по выбранным разделам всё найдено.', 'Everything in these groups near this town is found.')}</p>
        </Empty>
      )}
    </>
  );
}

const SECURITY: Record<string, [string, string, string]> = {
  low: ['Слабая охрана', 'Low security', '#5fe0c2'],
  medium: ['Средняя охрана', 'Medium security', '#ffc04d'],
  high: ['Сильная охрана', 'High security', '#ff7a66'],
};

export function MoneyTool() {
  const L = useL();
  const placeName = usePlaceName();
  const data = useData();
  const [sort, setSort] = useState<MoneySort>('max');
  const [kinds, setKinds] = useState<string[]>([]);
  const [limit, setLimit] = useState(30);
  const all = useMemo(() => moneyTargets(data.leonida), [data.leonida]);
  const available = useMemo(() => [...new Set(all.map((target) => target.kind))], [all]);
  const ranked = useMemo(
    () => rankMoneyTargets(kinds.length ? all.filter((target) => kinds.includes(target.kind)) : all, sort),
    [all, kinds, sort],
  );
  const money = (value: number) => `$${value.toLocaleString('en-US')}`;
  // The current base states no sums: say so, and send the reader to what does work.
  if (!all.length)
    return (
      <>
        <Note>
          {L(
            'В базе мест сейчас нет сумм добычи: открытые источники, из которых она собрана, их не публикуют, а выдумывать суммы справочник не будет. Список появится, когда суммы будут в загруженной базе.',
            'The point base states no takes at the moment: the open sources it is built from do not publish them, and this companion does not make sums up. The list appears once a loaded base states them.',
          )}
        </Note>
        <div className="lz-panel" style={{ marginTop: 12 }}>
          <button className="lz-row" onClick={() => go('db', { guide: 'codes' })}>
            <Glyph icon="lock-open" color="#ffc04d" />
            <span className="body">
              <span className="title">{L('Коды и сейфы', 'Codes and safes')}</span>
              <span className="sub">{L('Сейфы, к которым известен код', 'Safes with a known code')}</span>
            </span>
            <Icon name="chevron-right" size={16} />
          </button>
          <button className="lz-row" onClick={() => go('db', { dbGroup: 'robbery', dbList: false })}>
            <Glyph icon="moneybag" color="#ff8a5c" />
            <span className="body">
              <span className="title">{L('Ограбления и добыча', 'Robberies and loot')}</span>
              <span className="sub">{L('Сейфы, банкоматы, магазины, банки: все места на карте', 'Safes, ATMs, shops, banks: every place on the map')}</span>
            </span>
            <Icon name="chevron-right" size={16} />
          </button>
        </div>
      </>
    );
  return (
    <>
      <Note>
        {L(
          'Суммы взяты из описаний в базе объектов (данные сообщества). Время, риск и актуальность по версии игры пока не проверены, поэтому это список целей, а не гарантированный доход.',
          'Sums come from descriptions in the point base (community data). Time, risk and game-version status are not verified yet, so this is a list of targets, not guaranteed income.',
        )}
      </Note>
      <div className="lz-block">
        <Segmented
          label={L('Порядок', 'Order')}
          value={sort}
          onChange={setSort}
          options={[
            { value: 'max', label: L('Наибольшая сумма', 'Highest take') },
            { value: 'average', label: L('В среднем', 'Average') },
            { value: 'safest', label: L('Слабая охрана', 'Low security') },
          ]}
        />
      </div>
      <div className="lz-chips is-wrap" style={{ marginTop: 12 }}>
        {available.map((kind) => {
          const category = categoryDef(kind);
          return (
            <Chip key={kind} color={category.color} active={kinds.includes(kind)} count={all.filter((target) => target.kind === kind).length} onClick={() => setKinds(toggleValue(kinds, kind))}>
              {L(category.ru, category.en)}
            </Chip>
          );
        })}
      </div>
      <div className="lz-panel lz-list" style={{ marginTop: 12 }}>
        {ranked.slice(0, limit).map((target, index) => {
          const security = target.security ? SECURITY[target.security] : null;
          return (
            <button key={target.place.id} className="lz-row" onClick={() => openPlace(target.place)}>
              <PlaceGlyph place={target.place} />
              <span className="body">
                <span className="title">
                  <span className="lz-meta num">{index + 1}.</span> {placeName(target.place)}
                </span>
                <span className="sub">
                  {L(categoryDef(target.kind).ru, categoryDef(target.kind).en)}
                  {L(`, ближайший город: ${placeRu(target.place.region)}`, `, near ${target.place.region}`)}
                </span>
                {security ? (
                  <span style={{ display: 'block', marginTop: 4 }}>
                    <Status color={security[2]}>{L(security[0], security[1])}</Status>
                  </span>
                ) : null}
              </span>
              <span className="trail num" style={{ color: 'var(--sand)', fontWeight: 500, textAlign: 'right' }}>
                {target.min === target.max ? `${target.basis === 'about' ? '≈ ' : ''}${money(target.max)}` : `${money(target.min)} – ${money(target.max)}`}
              </span>
            </button>
          );
        })}
      </div>
      {ranked.length > limit ? (
        <button className="lz-btn is-wide" style={{ marginTop: 12 }} onClick={() => setLimit(limit + 30)}>
          {L('Показать ещё', 'Show more')}
        </button>
      ) : null}
      <p className="lz-meta num" style={{ marginTop: 10 }}>
        {L('Целей с указанной суммой', 'Targets with a stated sum')}: {formatNumber(all.length)}
      </p>
    </>
  );
}

