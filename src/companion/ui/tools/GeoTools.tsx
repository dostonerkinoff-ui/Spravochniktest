import { useMemo, useState, type CSSProperties } from 'react';
import type { Position } from '../../../domain/types';
import { useMapStore } from '../../../stores/atlas';
import { useData } from '../../context';
import { GROUPS, categoryDef, type GroupId } from '../../data/categories';
import { kindOf } from '../../data/points';
import georef from '../../data/poster-georef.json';
import { toggleValue } from '../../filters';
import {
  distance,
  formatCoordinate,
  formatDistance,
  formatPosition,
  isValidPosition,
  parsePosition,
  posterToGame,
  type PosterGeoreference,
} from '../../geo/coordinates';
import { findNearby, nearest } from '../../geo/nearby';
import { formatNumber, useL, useLangStore } from '../../i18n';
import { showMap, useCompanion } from '../../store';
import { openPlace, pickOnMap } from '../actions';
import { Icon } from '../Icon';
import { Chip, Empty, Note, PlaceRow, Segmented } from '../primitives';

const RADII = [150, 300, 600, 1200];

function CoordinateInput({
  value,
  onChange,
  label,
}: {
  value: Position | null;
  onChange: (position: Position | null) => void;
  label: string;
}) {
  const L = useL();
  const [text, setText] = useState(value ? formatPosition(value) : '');
  const [shown, setShown] = useState(value);
  // A point picked on the map or passed from search replaces what was typed.
  if (value !== shown) {
    setShown(value);
    setText(value ? formatPosition(value) : '');
  }
  const parsed = text.trim() ? parsePosition(text) : null;
  const invalid = Boolean(text.trim()) && !parsed;
  return (
    <label className="lz-field">
      {label}
      <input
        type="text"
        inputMode="text"
        value={text}
        placeholder={L('X и Y, например: -260 715', 'X and Y, for example: -260 715')}
        aria-invalid={invalid}
        onChange={(event) => {
          setText(event.target.value);
          const position = event.target.value.trim() ? parsePosition(event.target.value) : null;
          setShown(position);
          onChange(position);
        }}
      />
      {invalid ? (
        <span style={{ color: 'var(--coral)' }}>
          {L('Нужны два числа в пределах карты: X от −16000 до 4000, Y от −10000 до 12000.', 'Two numbers within the map: X −16000…4000, Y −10000…12000.')}
        </span>
      ) : null}
    </label>
  );
}

export function NearbyTool() {
  const L = useL();
  const lang = useLangStore((state) => state.lang);
  const data = useData();
  const nearby = useCompanion((state) => state.nearby);
  const found = useCompanion((state) => state.found);
  const [groups, setGroups] = useState<GroupId[]>([]);
  const [limit, setLimit] = useState(40);
  const setCenter = (center: Position | null) => useCompanion.setState({ nearby: { ...useCompanion.getState().nearby, center } });
  const hits = useMemo(
    () => (nearby.center ? findNearby(data.leonida, nearby.center, nearby.radius) : []),
    [data.leonida, nearby.center, nearby.radius],
  );
  const byGroup = useMemo(() => {
    const counts = new Map<GroupId, number>();
    for (const hit of hits) {
      const group = categoryDef(kindOf(hit.place)!).group;
      counts.set(group, (counts.get(group) ?? 0) + 1);
    }
    return counts;
  }, [hits]);
  const shown = groups.length ? hits.filter((hit) => groups.includes(categoryDef(kindOf(hit.place)!).group)) : hits;
  const selected = useMapStore((state) => state.selectedId);
  const selectedPlace = selected ? data.byId.get(selected) : undefined;

  return (
    <>
      <CoordinateInput value={nearby.center} onChange={setCenter} label={L('Центр поиска', 'Search centre')} />
      <div className="lz-row-btns" style={{ marginTop: 10 }}>
        <button className="lz-btn" onClick={() => pickOnMap('nearby')}>
          <Icon name="current-location" size={19} />
          {L('Выбрать на карте', 'Pick on the map')}
        </button>
        {selectedPlace?.position ? (
          <button className="lz-btn" onClick={() => setCenter(selectedPlace.position)}>
            <Icon name="map-pin" size={19} />
            {L('Взять открытый объект', 'Use the open place')}
          </button>
        ) : null}
      </div>
      <div className="lz-block">
        <h3>{L('Радиус, игровые единицы', 'Radius, game units')}</h3>
        <Segmented
          label={L('Радиус', 'Radius')}
          value={nearby.radius}
          onChange={(radius) => useCompanion.setState({ nearby: { ...useCompanion.getState().nearby, radius } })}
          options={RADII.map((value) => ({ value, label: formatNumber(value) }))}
        />
      </div>

      {!nearby.center ? (
        <Empty icon="radar-2">
          <p>{L('Введите координаты или выберите точку на карте.', 'Enter coordinates or pick a point on the map.')}</p>
        </Empty>
      ) : (
        <>
          <div className="lz-block">
            <h3 className="num">
              {L('Найдено', 'Found')}: {formatNumber(hits.length)}
            </h3>
            {hits.length ? (
              <div className="lz-chips is-wrap">
                {GROUPS.filter((group) => byGroup.has(group.id)).map((group) => (
                  <Chip
                    key={group.id}
                    color={group.color}
                    count={byGroup.get(group.id)}
                    active={groups.includes(group.id)}
                    onClick={() => setGroups(toggleValue(groups, group.id))}
                  >
                    {L(group.ru, group.en)}
                  </Chip>
                ))}
              </div>
            ) : null}
          </div>
          <button className="lz-btn is-primary is-wide" style={{ marginTop: 12 }} onClick={() => showMap('tools')}>
            <Icon name="map-2" size={19} />
            {L('Показать круг на карте', 'Show the circle on the map')}
          </button>
          {shown.length ? (
            <div className="lz-panel lz-list" style={{ marginTop: 12 }}>
              {shown.slice(0, limit).map((hit) => (
                <PlaceRow
                  key={hit.place.id}
                  place={hit.place}
                  found={Boolean(found[hit.place.id])}
                  onOpen={() => openPlace(hit.place)}
                  onMap={() => openPlace(hit.place, { map: true })}
                  trailing={<span className="num">{formatDistance(hit.distance, lang)}</span>}
                />
              ))}
            </div>
          ) : (
            <Empty icon="radar-2">
              <p>{L('В этом радиусе ничего нет. Увеличьте радиус.', 'Nothing in this radius. Try a larger one.')}</p>
            </Empty>
          )}
          {shown.length > limit ? (
            <button className="lz-btn is-wide" style={{ marginTop: 12 }} onClick={() => setLimit(limit + 40)}>
              {L('Показать ещё', 'Show more')}
            </button>
          ) : null}
          <p className="lz-meta" style={{ marginTop: 10 }}>
            {L('Расстояния — по прямой, без учёта дорог и высоты.', 'Distances are straight lines; roads and height are not considered.')}
          </p>
        </>
      )}
    </>
  );
}

export function CoordsTool() {
  const L = useL();
  const lang = useLangStore((state) => state.lang);
  const data = useData();
  const [position, setPosition] = useState<Position | null>(useCompanion.getState().nearby.center);
  const around = useMemo(() => (position ? nearest(data.leonida, position, 6) : []), [data.leonida, position]);
  return (
    <>
      <CoordinateInput value={position} onChange={setPosition} label={L('Координаты X и Y', 'Coordinates X and Y')} />
      <button
        className="lz-btn is-primary is-wide"
        style={{ marginTop: 12 }}
        disabled={!position}
        onClick={() => {
          if (!position) return;
          useMapStore.setState({ selectedId: null, focus: { position, requestId: (useMapStore.getState().focus?.requestId ?? 0) + 1 } });
          useCompanion.setState({ nearby: { ...useCompanion.getState().nearby, center: position } });
          showMap('tools');
        }}
      >
        <Icon name="gps" size={19} />
        {L('Показать точку на карте', 'Show this point on the map')}
      </button>
      {position ? (
        <div className="lz-block">
          <h3>{L('Ближайшие объекты', 'Closest places')}</h3>
          <div className="lz-panel lz-list">
            {around.map((hit) => (
              <PlaceRow
                key={hit.place.id}
                place={hit.place}
                onOpen={() => openPlace(hit.place)}
                onMap={() => openPlace(hit.place, { map: true })}
                trailing={<span className="num">{formatDistance(hit.distance, lang)}</span>}
              />
            ))}
          </div>
        </div>
      ) : null}
      <div style={{ marginTop: 14 }}>
        <Note info>
          {L(
            'Приложение работает в исходных игровых координатах X/Y — тех же, что в базе объектов. Широта и долгота не используются.',
            'The app works in raw game X/Y, the same values as the point base. Latitude and longitude are never used.',
          )}
        </Note>
      </div>
    </>
  );
}

export function MeasureTool() {
  const L = useL();
  const lang = useLangStore((state) => state.lang);
  const measure = useCompanion((state) => state.measure);
  const set = (patch: Partial<typeof measure>) => useCompanion.setState({ measure: { ...useCompanion.getState().measure, ...patch } });
  const length = measure.a && measure.b ? distance(measure.a, measure.b) : null;
  return (
    <>
      <CoordinateInput value={measure.a} onChange={(a) => set({ a })} label={L('Точка A', 'Point A')} />
      <div style={{ height: 10 }} />
      <CoordinateInput value={measure.b} onChange={(b) => set({ b })} label={L('Точка B', 'Point B')} />
      <div className="lz-row-btns" style={{ marginTop: 12 }}>
        <button className="lz-btn" onClick={() => pickOnMap('measure-a')}>
          <Icon name="current-location" size={19} />
          {L('Отметить обе на карте', 'Tap both on the map')}
        </button>
        <button className="lz-btn is-quiet" disabled={!measure.a && !measure.b} onClick={() => set({ a: null, b: null })}>
          {L('Очистить', 'Clear')}
        </button>
      </div>
      {length !== null ? (
        <div className="lz-panel is-pad" style={{ marginTop: 14 }}>
          <span className="lz-stat num">{formatDistance(length, lang)}</span>
          <p className="lz-sub" style={{ marginTop: 6 }}>
            ΔX {formatCoordinate(Math.abs(measure.a!.x - measure.b!.x))}, ΔY {formatCoordinate(Math.abs(measure.a!.y - measure.b!.y))}
          </p>
          <p className="lz-meta" style={{ marginTop: 8 }}>
            {L(
              'Прямая между точками в игровых единицах. Это не время в пути: дороги и рельеф приложение не знает.',
              'A straight line in game units. This is not a travel time: the app does not know roads or terrain.',
            )}
          </p>
          <button className="lz-btn is-wide" style={{ marginTop: 12 }} onClick={() => showMap('tools')}>
            <Icon name="map-2" size={19} />
            {L('Показать на карте', 'Show on the map')}
          </button>
        </div>
      ) : null}
    </>
  );
}

const GEO = georef as unknown as PosterGeoreference & {
  grid: { columnEdgesPx: number[]; rowEdgesPx: number[]; columnLabels: string[]; rowLabels: string[] };
};

/** Game-unit bounds of one printed grid square of the poster. */
export function gridCellBounds(row: number, column: number) {
  const topLeft = posterToGame({ px: GEO.grid.columnEdgesPx[column]!, py: GEO.grid.rowEdgesPx[row]! }, GEO);
  const bottomRight = posterToGame({ px: GEO.grid.columnEdgesPx[column + 1]!, py: GEO.grid.rowEdgesPx[row + 1]! }, GEO);
  return { west: topLeft.x, east: bottomRight.x, north: topLeft.y, south: bottomRight.y };
}

export function GridTool() {
  const L = useL();
  const data = useData();
  const found = useCompanion((state) => state.found);
  const hasPoster = useCompanion((state) => Boolean(state.posterUrl));
  const [cell, setCell] = useState<{ row: number; column: number } | null>(null);
  const [limit, setLimit] = useState(40);
  const counts = useMemo(() => {
    const table = GEO.grid.rowLabels.map(() => GEO.grid.columnLabels.map(() => 0));
    for (const place of data.leonida) {
      if (!place.position) continue;
      const px = GEO.transform.sx * place.position.x + GEO.transform.tx;
      const py = -GEO.transform.sy * place.position.y + GEO.transform.ty;
      const column = GEO.grid.columnEdgesPx.findIndex((edge, index) => px >= edge && px < (GEO.grid.columnEdgesPx[index + 1] ?? -Infinity));
      const row = GEO.grid.rowEdgesPx.findIndex((edge, index) => py >= edge && py < (GEO.grid.rowEdgesPx[index + 1] ?? -Infinity));
      if (row >= 0 && column >= 0) table[row]![column]!++;
    }
    return table;
  }, [data.leonida]);
  const max = Math.max(1, ...counts.flat());
  const bounds = cell ? gridCellBounds(cell.row, cell.column) : null;
  const inside = useMemo(
    () =>
      bounds
        ? data.leonida.filter(
            (place) =>
              place.position &&
              place.position.x >= bounds.west &&
              place.position.x < bounds.east &&
              place.position.y <= bounds.north &&
              place.position.y > bounds.south,
          )
        : [],
    [bounds, data.leonida],
  );
  const name = cell ? `${GEO.grid.rowLabels[cell.row]}${GEO.grid.columnLabels[cell.column]}` : '';
  return (
    <>
      <p className="lz-sub" style={{ marginBottom: 12 }}>
        {L(
          'Сетка как на печатном постере: буквы — строки сверху вниз, цифры — столбцы слева направо. Чем ярче квадрат, тем больше в нём объектов.',
          'The grid of the printed poster: letters are rows from the top, numbers are columns from the left. Brighter squares hold more places.',
        )}
      </p>
      <div className="lz-gridpick" role="group" aria-label={L('Квадраты постера', 'Poster squares')}>
        {counts.flatMap((rowCounts, row) =>
          rowCounts.map((count, column) => (
            <button
              key={`${row}:${column}`}
              className={count ? 'has' : ''}
              style={{ '--heat': Math.sqrt(count / max) } as CSSProperties}
              aria-pressed={cell?.row === row && cell.column === column}
              aria-label={`${GEO.grid.rowLabels[row]}${GEO.grid.columnLabels[column]}: ${count}`}
              onClick={() => {
                setCell({ row, column });
                setLimit(40);
              }}
            >
              {GEO.grid.rowLabels[row]}
              {GEO.grid.columnLabels[column]}
            </button>
          )),
        )}
      </div>
      {cell && bounds ? (
        <div className="lz-block">
          <h3 className="num">
            {L('Квадрат', 'Square')} {name}: {formatNumber(inside.length)}
          </h3>
          <p className="lz-meta num" style={{ marginBottom: 8 }}>
            X {Math.round(bounds.west)}…{Math.round(bounds.east)}, Y {Math.round(bounds.south)}…{Math.round(bounds.north)}
          </p>
          {inside.length ? (
            <>
              <button
                className="lz-btn is-wide"
                style={{ marginBottom: 10 }}
                onClick={() => {
                  const centre = { x: (bounds.west + bounds.east) / 2, y: (bounds.north + bounds.south) / 2 };
                  if (!isValidPosition(centre)) return;
                  useMapStore.setState({ selectedId: null, focus: { position: centre, requestId: (useMapStore.getState().focus?.requestId ?? 0) + 1 } });
                  showMap('tools');
                }}
              >
                <Icon name="map-2" size={19} />
                {L('Открыть квадрат на карте', 'Open this square on the map')}
              </button>
              <div className="lz-panel lz-list">
                {inside.slice(0, limit).map((place) => (
                  <PlaceRow
                    key={place.id}
                    place={place}
                    found={Boolean(found[place.id])}
                    onOpen={() => openPlace(place)}
                    onMap={() => openPlace(place, { map: true })}
                  />
                ))}
              </div>
              {inside.length > limit ? (
                <button className="lz-btn is-wide" style={{ marginTop: 12 }} onClick={() => setLimit(limit + 40)}>
                  {L('Показать ещё', 'Show more')}
                </button>
              ) : null}
            </>
          ) : (
            <p className="lz-sub">{L('В этом квадрате объектов нет.', 'No places in this square.')}</p>
          )}
        </div>
      ) : null}
      <button className="lz-btn is-wide is-quiet" style={{ marginTop: 14 }} onClick={() => useCompanion.setState({ page: 'poster' })}>
        <Icon name="photo" size={19} />
        {hasPoster ? L('Открыть постер целиком', 'Open the full poster') : L('Загрузить свой файл постера', 'Load your own poster file')}
      </button>
    </>
  );
}
