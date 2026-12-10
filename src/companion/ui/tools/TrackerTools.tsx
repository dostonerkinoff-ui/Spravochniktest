import { useMemo, useState } from 'react';
import { useData } from '../../context';
import { GROUPS, categoryDef, kindsOfGroup, type GroupId } from '../../data/categories';
import { kindOf } from '../../data/points';
import { usePlaceName } from '../../data/descriptions';
import { placeRu } from '../../geo/map-names';
import { DEFAULT_COMPANION_FILTERS, toggleValue, type CompanionFilters } from '../../filters';
import { formatNumber, useL } from '../../i18n';
import { CHEATS, cheatKey } from '../../guide/cheats';
import { MISSIONS, missionKey } from '../../guide/missions';
import { TROPHIES, trophyKey } from '../../guide/trophies';
import { go, useCompanion } from '../../store';
import { openPlace } from '../actions';
import { Icon } from '../Icon';
import { Bar, Chip, Empty, Glyph, Note, PlaceGlyph, Switch } from '../primitives';

function openList(filters: Partial<CompanionFilters>) {
  go('db', { dbGroup: null, dbList: true, filters: { ...DEFAULT_COMPANION_FILTERS, ...filters } });
}

export function ProgressTool() {
  const L = useL();
  const data = useData();
  const [everything, setEverything] = useState(false);
  const { stats } = data;
  const total = everything ? stats.total : stats.trackTotal;
  const found = everything ? stats.found : stats.trackFound;
  // Story, trophies and cheats are ticked off in their own sections; one screen shows all of it.
  const marks = useCompanion((state) => state.found);
  const guideRows = useMemo(() => {
    const count = (keys: string[]) => keys.filter((key) => marks[key]).length;
    return [
      { id: 'missions', ru: 'Сюжетные миссии', en: 'Story missions', icon: 'list-check' as const, color: '#ffc04d', total: MISSIONS.length, done: count(MISSIONS.map((item) => missionKey(item.id))), open: () => go('missions') },
      { id: 'trophies', ru: 'Трофеи', en: 'Trophies', icon: 'trophy' as const, color: '#ffd76a', total: TROPHIES.length, done: count(TROPHIES.map((item) => trophyKey(item.id))), open: () => go('db', { guide: 'trophies' }) },
      { id: 'cheats', ru: 'Открытые читы', en: 'Cheats unlocked', icon: 'device-gamepad' as const, color: '#c9a9ef', total: CHEATS.length, done: count(CHEATS.map((item) => cheatKey(item.id))), open: () => go('db', { guide: 'cheats' }) },
    ];
  }, [marks]);
  return (
    <>
      <div className="lz-panel is-pad">
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <span className="lz-stat num">{total ? (Math.floor((found / total) * 1000) / 10).toLocaleString('ru-RU') : 0}%</span>
          <span className="lz-sub num">
            {formatNumber(found)} {L('из', 'of')} {formatNumber(total)}
          </span>
        </div>
        <Bar value={found} total={total} color="#ff6fae" />
        <p className="lz-meta" style={{ marginTop: 10 }}>
          {stats.total === 0
            ? L(
                'Своей базы мест у справочника пока нет, поэтому считать нечего. Счётчик заработает, когда она появится; отметки миссий и трофеев ведутся в своих разделах.',
                'The companion has no base of places of its own yet, so there is nothing to count. The counter starts working once it has one; missions and trophies are ticked off in their own sections.',
              )
            : L(
                'Это счётчик по местам на карте, а не игровой процент. Сюжет, трофеи и читы считаются отдельно, строками ниже.',
                'This counts places on the map, not the in-game percentage. Story, trophies and cheats are counted separately, in the rows below.',
              )}
        </p>
      </div>
      <h2 className="lz-h2">{L('Сюжет и достижения', 'Story and achievements')}</h2>
      <div className="lz-panel">
        {guideRows.map((row) => (
          <button key={row.id} className="lz-row" onClick={row.open}>
            <Glyph icon={row.icon} color={row.color} />
            <span className="body">
              <span className="title">{L(row.ru, row.en)}</span>
              <Bar value={row.done} total={row.total} color={row.color} />
            </span>
            <span className="trail num">
              {row.done} / {row.total}
            </span>
          </button>
        ))}
      </div>
      <div className="lz-panel" style={{ padding: '0 14px', marginTop: 12 }}>
        <Switch
          checked={everything}
          onChange={setEverything}
          label={L('Считать все категории', 'Count every category')}
          hint={L('Включая магазины, банкоматы, остановки и прочие места', 'Including shops, ATMs, bus stops and other places')}
        />
      </div>
      {GROUPS.map((group) => {
        const categories = kindsOfGroup(group.id, data.kinds).filter((category) => everything || category.track);
        if (!categories.length) return null;
        return (
          <section key={group.id}>
            <h2 className="lz-h2">{L(group.ru, group.en)}</h2>
            <div className="lz-panel">
              {categories.map((category) => {
                const item = data.stats.byKind.get(category.id);
                const done = item && item.found === item.total;
                return (
                  <button
                    key={category.id}
                    className="lz-row"
                    onClick={() => openList({ categories: [category.id], found: done ? 'all' : 'missing' })}
                  >
                    <Glyph icon={category.icon} color={category.color} />
                    <span className="body">
                      <span className="title is-wrap">{L(category.ru, category.en)}</span>
                      <Bar value={item?.found ?? 0} total={item?.total ?? 0} color={category.color} />
                    </span>
                    <span className="trail num">
                      {done ? <Icon name="filled:circle-check" size={18} className="lz-foundmark" /> : null}
                      {formatNumber(item?.found ?? 0)} / {formatNumber(item?.total ?? 0)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

export function CardsTool() {
  const L = useL();
  const data = useData();
  const sets = kindsOfGroup('cards', data.kinds);
  const total = sets.reduce((sum, set) => sum + (data.stats.byKind.get(set.id)?.total ?? 0), 0);
  const found = sets.reduce((sum, set) => sum + (data.stats.byKind.get(set.id)?.found ?? 0), 0);
  return (
    <>
      <p className="lz-sub" style={{ marginBottom: 12 }}>
        {L('Наборов', 'Sets')}: {sets.length}. {L('Карточек собрано', 'Cards collected')}:{' '}
        <b className="num">
          {formatNumber(found)} / {formatNumber(total)}
        </b>
      </p>
      <div className="lz-panel">
        {sets.map((set) => {
          const item = data.stats.byKind.get(set.id);
          return (
            <button key={set.id} className="lz-row" onClick={() => openList({ categories: [set.id] })}>
              <Glyph icon={set.icon} color={set.color} />
              <span className="body">
                <span className="title is-wrap">{L(set.ru, set.en).replace(/^(Карточки|Cards): /, '')}</span>
                <Bar value={item?.found ?? 0} total={item?.total ?? 0} color={set.color} />
              </span>
              <span className="trail num">
                {formatNumber(item?.found ?? 0)} / {formatNumber(item?.total ?? 0)}
              </span>
            </button>
          );
        })}
      </div>
      <p className="lz-meta" style={{ marginTop: 10 }}>
        {L(
          'Здесь только карточки с известным местом на карте. Часть карточек выпадает из жёлтых лутбоксов случайно.',
          'Only cards with a known map position are listed. Some cards drop from yellow loot boxes at random.',
        )}
      </p>
    </>
  );
}

const SECRET_KINDS = ['easter-egg', 'underwater', 'shipwreck', 'treasure', 'unique-weapon', 'standout-vehicle', 'random-event', 'meteorite', 'comics'];

export function SecretsTool() {
  const L = useL();
  const data = useData();
  const [kinds, setKinds] = useState<string[]>(['easter-egg']);
  const [regions, setRegions] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [missing, setMissing] = useState(true);
  const available = SECRET_KINDS.filter((kind) => data.kinds.includes(kind));
  return (
    <>
      <div className="lz-block" style={{ marginTop: 0 }}>
        <h3>{L('Что искать', 'What to look for')}</h3>
        <div className="lz-chips is-wrap">
          {available.map((kind) => {
            const category = categoryDef(kind);
            return (
              <Chip key={kind} color={category.color} active={kinds.includes(kind)} count={data.stats.byKind.get(kind)?.total} onClick={() => setKinds(toggleValue(kinds, kind))}>
                {L(category.ru, category.en)}
              </Chip>
            );
          })}
        </div>
      </div>
      <div className="lz-block">
        <h3>{L('Рядом с городом', 'Near a town')}</h3>
        <div className="lz-chips is-wrap">
          {data.towns.map((town) => (
            <Chip key={town.name} active={regions.includes(town.name)} onClick={() => setRegions(toggleValue(regions, town.name))}>
              {L(placeRu(town.name), town.name)}
            </Chip>
          ))}
        </div>
      </div>
      <div className="lz-block">
        <h3>{L('Ключевое слово', 'Keyword')}</h3>
        <input
          type="search"
          value={query}
          maxLength={120}
          placeholder={L('Например: alien, код, сейф, bunker', 'For example: alien, code, safe, bunker')}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="lz-panel" style={{ padding: '0 14px', marginTop: 14 }}>
        <Switch checked={missing} onChange={setMissing} label={L('Только то, что ещё не найдено', 'Only what is not found yet')} />
      </div>
      <button
        className="lz-btn is-primary is-wide"
        style={{ marginTop: 14 }}
        disabled={!kinds.length}
        onClick={() => openList({ categories: kinds, regions, query, found: missing ? 'missing' : 'all' })}
      >
        <Icon name="spy" size={19} />
        {L('Найти секреты', 'Find secrets')}
      </button>
      <div style={{ marginTop: 14 }}>
        <Note info>
          {L(
            'Описания пасхалок и событий скрыты, пока в настройках стоит режим «Без спойлеров».',
            'Easter egg and event descriptions stay hidden while the spoiler setting is "No spoilers".',
          )}
        </Note>
      </div>
    </>
  );
}

export function CompareAreasTool() {
  const L = useL();
  const data = useData();
  const found = data.context.found;
  const rows = useMemo(() => {
    const byTown = new Map<string, { total: number; track: number; found: number; groups: Map<GroupId, number> }>();
    for (const place of data.leonida) {
      const kind = kindOf(place);
      if (!kind) continue;
      const category = categoryDef(kind);
      const entry = byTown.get(place.region) ?? { total: 0, track: 0, found: 0, groups: new Map<GroupId, number>() };
      entry.total++;
      if (category.track) {
        entry.track++;
        if (found.has(place.id)) entry.found++;
        else entry.groups.set(category.group, (entry.groups.get(category.group) ?? 0) + 1);
      }
      byTown.set(place.region, entry);
    }
    return [...byTown].map(([name, entry]) => ({ name, ...entry, left: entry.track - entry.found })).sort((a, b) => b.left - a.left);
  }, [data.leonida, found]);
  const [pair, setPair] = useState<string[]>([]);
  const chosen = rows.filter((row) => pair.includes(row.name));
  return (
    <>
      <p className="lz-sub" style={{ marginBottom: 12 }}>
        {L('Выберите два города, чтобы сравнить, что в них осталось.', 'Pick two towns to compare what is left in each.')}
      </p>
      <div className="lz-panel">
        {rows.map((row) => (
          <button
            key={row.name}
            className="lz-row"
            aria-pressed={pair.includes(row.name)}
            onClick={() => setPair(pair.includes(row.name) ? pair.filter((name) => name !== row.name) : [...pair, row.name].slice(-2))}
          >
            <Icon name={pair.includes(row.name) ? 'square-check' : 'square'} size={22} />
            <span className="body">
              <span className="title">{L(placeRu(row.name), row.name)}</span>
              <Bar value={row.found} total={row.track} />
            </span>
            <span className="trail num">
              {L('осталось', 'left')} {formatNumber(row.left)}
            </span>
          </button>
        ))}
      </div>
      {chosen.length === 2 ? (
        <>
          <h2 className="lz-h2">
            {L(placeRu(chosen[0]!.name), chosen[0]!.name)} {L('и', 'and')} {L(placeRu(chosen[1]!.name), chosen[1]!.name)}
          </h2>
          <div className="lz-panel is-pad">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ color: 'var(--dim)', textAlign: 'right' }}>
                  <th style={{ textAlign: 'left', fontWeight: 400, padding: '4px 0' }}>{L('Осталось найти', 'Left to find')}</th>
                  <th style={{ fontWeight: 400 }}>{L(placeRu(chosen[0]!.name), chosen[0]!.name)}</th>
                  <th style={{ fontWeight: 400 }}>{L(placeRu(chosen[1]!.name), chosen[1]!.name)}</th>
                </tr>
              </thead>
              <tbody className="num">
                {GROUPS.filter((group) => chosen.some((row) => row.groups.get(group.id))).map((group) => (
                  <tr key={group.id} style={{ borderTop: '1px solid var(--line)', textAlign: 'right' }}>
                    <td style={{ textAlign: 'left', padding: '8px 0' }}>{L(group.ru, group.en)}</td>
                    <td>{formatNumber(chosen[0]!.groups.get(group.id) ?? 0)}</td>
                    <td>{formatNumber(chosen[1]!.groups.get(group.id) ?? 0)}</td>
                  </tr>
                ))}
                <tr style={{ borderTop: '1px solid var(--line-strong)', textAlign: 'right', fontWeight: 600 }}>
                  <td style={{ textAlign: 'left', padding: '8px 0' }}>{L('Всего', 'Total')}</td>
                  <td>{formatNumber(chosen[0]!.left)}</td>
                  <td>{formatNumber(chosen[1]!.left)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </>
  );
}

export function RandomTool() {
  const L = useL();
  const placeName = usePlaceName();
  const data = useData();
  const found = data.context.found;
  const [groups, setGroups] = useState<GroupId[]>([]);
  const [pickId, setPickId] = useState<string | null>(null);
  const pool = useMemo(
    () =>
      data.leonida.filter((place) => {
        const kind = kindOf(place);
        if (!kind || found.has(place.id)) return false;
        const category = categoryDef(kind);
        return category.track && (!groups.length || groups.includes(category.group));
      }),
    [data.leonida, found, groups],
  );
  const place = pickId ? data.byId.get(pickId) : undefined;
  const draw = () => {
    if (!pool.length) return;
    const values = new Uint32Array(1);
    crypto.getRandomValues(values);
    setPickId(pool[values[0]! % pool.length]!.id);
  };
  return (
    <>
      <div className="lz-chips is-wrap" style={{ marginBottom: 14 }}>
        {GROUPS.filter((group) => (data.stats.byGroup.get(group.id)?.trackTotal ?? 0) > 0).map((group) => (
          <Chip key={group.id} color={group.color} active={groups.includes(group.id)} onClick={() => setGroups(toggleValue(groups, group.id))}>
            {L(group.ru, group.en)}
          </Chip>
        ))}
      </div>
      <button className="lz-btn is-primary is-wide" disabled={!pool.length} onClick={draw}>
        <Icon name="dice-5" size={19} />
        {place ? L('Другая цель', 'Another one') : L('Выбрать цель', 'Draw a target')}
      </button>
      <p className="lz-meta num" style={{ marginTop: 8 }}>
        {L('Ненайденных в выборке', 'Unfound in this pool')}: {formatNumber(pool.length)}
      </p>
      {place ? (
        <div className="lz-panel is-pad" style={{ marginTop: 14, display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <PlaceGlyph place={place} large />
            <div style={{ minWidth: 0 }}>
              <b style={{ fontWeight: 500, fontSize: 17 }}>{placeName(place)}</b>
              <p className="lz-sub">
                {L(categoryDef(kindOf(place)!).ru, categoryDef(kindOf(place)!).en)}
                {L(`, ближайший город: ${placeRu(place.region)}`, `, near ${place.region}`)}
              </p>
            </div>
          </div>
          <div className="lz-row-btns">
            <button className="lz-btn" onClick={() => openPlace(place)}>
              {L('Подробнее', 'Details')}
            </button>
            <button className="lz-btn is-primary" onClick={() => openPlace(place, { map: true })}>
              <Icon name="map-2" size={19} />
              {L('На карте', 'On the map')}
            </button>
          </div>
        </div>
      ) : !pool.length ? (
        <Empty icon="trophy">
          <p>{L('В этой выборке всё найдено.', 'Everything in this pool is found.')}</p>
        </Empty>
      ) : null}
    </>
  );
}
