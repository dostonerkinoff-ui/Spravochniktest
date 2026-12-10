import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useData } from '../../context';
import { GUIDE_COUNTS } from '../../guide';
import { CHEATS, CHEAT_CATS, CHEAT_HOLD, CHEAT_RULES, cheatKey } from '../../guide/cheats';
import { GLITCHES, GLITCH_STATES, GLITCH_TYPES, PATCH, PATCH_EFFECT, PATCH_LATEST, PATCH_LATEST_EFFECT, PATCH_PREV } from '../../guide/glitches';
import { TROPHIES, TROPHY_GROUPS, TROPHY_ROADMAP, trophyKey } from '../../guide/trophies';
import type { Cheat, Glitch, Trophy, UniqueWeapon, Weapon, WeaponClass } from '../../guide/types';
import { STOCK_RU, buildUniquePlaces, buildWeaponPlaces, stocksOf, type WeaponPlaces } from '../../guide/weapon-places';
import { GUN_STORES, OTHER_WEAPONS, UNIQUE_KINDS, UNIQUE_WEAPONS, WEAPONS, WEAPON_CLASSES, WEAPON_NOTES } from '../../guide/weapons';
import { formatNumber, useL } from '../../i18n';
import { DEFAULT_COMPANION_FILTERS } from '../../filters';
import { go, openCompare, showAllOnMap, useCompanion, type GuideId } from '../../store';
import { Icon, type IconName } from '../Icon';
import { closePlace, openPlace } from '../actions';
import { Bar, Chip, Glyph, Note, Status, Switch } from '../primitives';
import { CharactersPage } from './Characters';
import { CodesPage, useCodeEntries } from './Codes';
import { Check, Conf, ConfLegend, DPad, GuideHead, Reveal, SourceLinks, Steps, Tips, statWidth, useGuideFocus } from './parts';
import { PlaceLink } from './PlaceLink';
import { SecretsPage } from './Secrets';
import { TipsPage } from './TipsPage';
import { VehiclesPage } from './Vehicles';

const tone = (color: string): CSSProperties => ({ '--c': color }) as CSSProperties;
const money = (value: number) => `$${formatNumber(value)}`;

const Head = GuideHead;
const useFocus = useGuideFocus;

// ---------- weapons ----------

function StatBars({ weapon }: { weapon: Weapon }) {
  const L = useL();
  const stats: [string, number][] = [
    [L('Урон', 'Damage'), weapon.dmg],
    [L('Точность', 'Accuracy'), weapon.acc],
    [L('Управл.', 'Handling'), weapon.hnd],
    [L('Дальность', 'Range'), weapon.rng],
  ];
  return (
    <span className="lz-stats4">
      {stats.map(([label, value]) => (
        <span key={label}>
          <b className="num">{value.toLocaleString('ru-RU', { minimumFractionDigits: 1 })}</b>
          <i style={statWidth(value)} />
          {label}
        </span>
      ))}
    </span>
  );
}

function Compare({ pair, onClear }: { pair: Weapon[]; onClear: () => void }) {
  const L = useL();
  const [a, b] = pair as [Weapon, Weapon];
  const rows: [string, number, number, boolean][] = [
    [L('Урон', 'Damage'), a.dmg, b.dmg, true],
    [L('Точность', 'Accuracy'), a.acc, b.acc, true],
    [L('Управляемость', 'Handling'), a.hnd, b.hnd, true],
    [L('Дальность', 'Range'), a.rng, b.rng, true],
    [L('Магазин', 'Magazine'), a.mag, b.mag, true],
    [L('Цена, $', 'Price, $'), a.price ?? 0, b.price ?? 0, false],
  ];
  return (
    <div className="lz-panel is-pad" style={{ marginBottom: 12 }}>
      <table className="lz-cmp">
        <thead>
          <tr>
            <th />
            <th>{a.name}</th>
            <th>{b.name}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, left, right, higher]) => {
            const leftWins = left !== right && (higher ? left > right : left < right) && left > 0;
            const rightWins = left !== right && (higher ? right > left : right < left) && right > 0;
            return (
              <tr key={label}>
                <td>{label}</td>
                <td className={leftWins ? 'win' : undefined}>{left ? formatNumber(left) : '—'}</td>
                <td className={rightWins ? 'win' : undefined}>{right ? formatNumber(right) : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button className="lz-link" style={{ marginTop: 10, minHeight: 32 }} onClick={onClear}>
        {L('Убрать сравнение', 'Clear the comparison')}
      </button>
    </div>
  );
}

const UNIQUE_ICON: Record<UniqueWeapon['kind'], IconName> = { find: 'map-pin', buy: 'cash-banknote', mission: 'list-check', operation: 'skull', edition: 'gift' };

/** Where a gun on sale is on the map: the shops that stock it and the points where it lies. */
function WeaponWhere({ weapon, places }: { weapon: Weapon; places: WeaponPlaces | undefined }) {
  const L = useL();
  const stocks = stocksOf(weapon.where);
  if (!places || (!places.stores.length && !places.spawns.length)) {
    return <p className="lz-sub">{L('Точки этого ствола на карте в базе нет.', 'The base has no map point for this gun.')}</p>;
  }
  return (
    <>
      {places.spawns.length ? (
        <>
          <p className="lz-sub">
            {L('Можно подобрать в мире, точек', 'Can be picked up in the world, points')}: <b className="num">{places.spawns.length}</b>
          </p>
          {places.spawns.map((place) => (
            <PlaceLink key={place.id} place={place} />
          ))}
        </>
      ) : null}
      {places.stores.length ? (
        <details className="lz-item lz-stores">
          <summary>
            <Glyph icon="building-store" color="#ffc04d" />
            <span className="body">
              <span className="title">
                {L('Магазины с этим стволом', 'Shops that stock it')}: <span className="num">{places.stores.length}</span>
              </span>
              <span className="lz-meta">
                {L('ассортимент', 'stock')}: {stocks.map((stock) => L(STOCK_RU[stock], stock.toLowerCase())).join(', ')}
              </span>
            </span>
            <Icon name="chevron-right" size={18} className="chev" />
          </summary>
          <div className="inner">
            {places.stores.map((place) => (
              <PlaceLink key={place.id} place={place} />
            ))}
            <p className="lz-sub">
              {L(
                'Список собран по тому, какой ассортимент база указывает у каждого магазина. Сам справочник полки не проверял.',
                'The list follows the stock the base records for each shop. The app has not checked the shelves itself.',
              )}
            </p>
          </div>
        </details>
      ) : null}
    </>
  );
}

function WeaponsPage() {
  const L = useL();
  const focus = useFocus();
  const [cls, setCls] = useState<WeaponClass | 'all'>('all');
  const [sort, setSort] = useState<'list' | 'dmg' | 'price'>('list');
  const [picked, setPicked] = useState<string[]>([]);
  const [uniqueLimit, setUniqueLimit] = useState(20);
  const [legendary, setLegendary] = useState(false);
  const data = useData();
  const gunPlaces = useMemo(() => buildWeaponPlaces(data.all), [data.all]);
  const uniquePlaces = useMemo(() => buildUniquePlaces(data.all), [data.all]);
  const list = useMemo(() => {
    const rows = WEAPONS.filter((item) => cls === 'all' || item.cls === cls);
    if (sort === 'dmg') return [...rows].sort((a, b) => b.dmg - a.dmg);
    if (sort === 'price') return [...rows].sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9));
    return rows;
  }, [cls, sort]);
  const unique = UNIQUE_WEAPONS.filter((item) => cls === 'all' || item.cls === cls);
  const onMap = unique.filter((item) => (uniquePlaces.get(item.name)?.length ?? 0) > 0).length;
  const pair = picked.map((id) => WEAPONS.find((item) => item.id === id)).filter((item) => item !== undefined);
  const toggle = (id: string) => setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current.slice(-1), id]));
  const sortNames = { list: L('Как в магазине', 'Store order'), dmg: L('По урону', 'By damage'), price: L('По цене', 'By price') };
  useEffect(() => {
    if (focus?.startsWith('u-')) setUniqueLimit(1000);
  }, [focus]);
  return (
    <div className="lz-col">
      <Head title={L('Оружие', 'Weapons')} />
      <div className="lz-chips" style={{ marginBottom: 12 }}>
        <Chip active={cls === 'all'} onClick={() => setCls('all')}>
          {L('Все', 'All')}
        </Chip>
        {WEAPON_CLASSES.map((item) => (
          <Chip key={item.id} active={cls === item.id} onClick={() => setCls(item.id)}>
            {item.name}
          </Chip>
        ))}
      </div>

      <div className="lz-panel" style={{ marginBottom: 12, padding: '0 14px' }}>
        <Switch
          checked={legendary}
          onChange={setLegendary}
          label={L('Только легендарное оружие', 'Legendary guns only')}
          hint={L(`Уникальных вариантов: ${unique.length}, из них с точкой на карте: ${onMap}`, `Unique variants: ${unique.length}, with a map point: ${onMap}`)}
        />
      </div>
      {legendary ? (
        <button
          className="lz-btn is-wide"
          style={{ marginBottom: 12 }}
          onClick={() => {
            // A gun opened before would keep its card over the map and its close-up view.
            closePlace();
            showAllOnMap({ ...DEFAULT_COMPANION_FILTERS, categories: ['unique-weapon'] });
          }}
        >
          <Icon name="map-2" size={18} />
          {L('Показать легендарное оружие на карте', 'Show legendary guns on the map')}
        </button>
      ) : null}

      {legendary ? null : pair.length === 2 ? (
        <>
          <Compare pair={pair} onClear={() => setPicked([])} />
          <button className="lz-link" style={{ marginBottom: 12, minHeight: 32 }} onClick={() => openCompare('weapon', pair.map((item) => item.id))}>
            {L('Открыть в инструменте сравнения: там можно добавить третий ствол', 'Open in the comparison tool: a third gun can be added there')}
          </button>
        </>
      ) : (
        <p className="lz-sub" style={{ marginBottom: 10 }}>
          {pair.length === 1 ? L(`Выбрано: ${pair[0]!.name}. Отметьте второй ствол для сравнения.`, `Picked: ${pair[0]!.name}. Pick a second gun to compare.`) : L('Значок весов сравнивает два ствола.', 'The scale icon compares two guns.')}
        </p>
      )}

      {legendary ? null : (
        <>
      <p className="lz-sub" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
        <span className="num">
          {L('В продаже', 'On sale')}: {list.length}
        </span>
        <button className="lz-link" onClick={() => setSort(sort === 'list' ? 'dmg' : sort === 'dmg' ? 'price' : 'list')}>
          {sortNames[sort]}
        </button>
      </p>
      <div className="lz-panel">
        {list.map((weapon) => (
          <details key={weapon.id} id={`g-${weapon.id}`} className="lz-item">
            <summary>
              <span className="body">
                <span className="title notranslate" translate="no">{weapon.name}</span>
                <span className="lz-meta">
                  {weapon.sub}
                  {weapon.price ? `, ${money(weapon.price)}` : ''}
                </span>
                <StatBars weapon={weapon} />
              </span>
              <button
                className="lz-check"
                aria-pressed={picked.includes(weapon.id)}
                aria-label={L('Сравнить', 'Compare')}
                onClick={(event) => {
                  event.preventDefault();
                  toggle(weapon.id);
                }}
              >
                <Icon name="scale" size={22} />
              </button>
            </summary>
            <div className="inner">
              <dl className="lz-facts">
                <dt>{L('Магазин', 'Magazine')}</dt>
                <dd>{weapon.mag}</dd>
                <dt>{L('Цена', 'Price')}</dt>
                <dd>{weapon.price ? money(weapon.price) : L('Не продаётся или цена не опубликована', 'Not sold or price not published')}</dd>
                <dt>{L('Где взять', 'Where')}</dt>
                <dd>{weapon.where}</dd>
              </dl>
              {weapon.note ? <p>{weapon.note}</p> : null}
              <h3 className="lz-h3">{L('На карте', 'On the map')}</h3>
              <WeaponWhere weapon={weapon} places={gunPlaces.get(weapon.id)} />
            </div>
          </details>
        ))}
      </div>
      <div className="lz-badges" style={{ marginTop: 10 }}>
        <Conf level="multi" />
      </div>
        </>
      )}

      <h2 className="lz-h2" style={legendary ? { marginTop: 0 } : undefined}>
        {legendary ? L('Легендарное оружие', 'Legendary guns') : L('Уникальные варианты', 'Unique variants')}
        <span className="lz-meta num">{unique.length}</span>
      </h2>
      {unique.length ? (
        <div className="lz-panel">
          {unique.slice(0, legendary ? unique.length : uniqueLimit).map((item) => {
            const points = uniquePlaces.get(item.name) ?? [];
            return (
              <div key={item.name} id={`g-u-${item.name}`} className="lz-row" style={{ alignItems: 'flex-start' }}>
                <Glyph icon={UNIQUE_ICON[item.kind]} color={item.kind === 'buy' ? '#ffc04d' : item.kind === 'operation' ? '#ff8f70' : '#5fe0c2'} round />
                <span className="body">
                  <span className="title is-wrap notranslate" translate="no">
                    {item.name}
                  </span>
                  <span className="sub" style={{ whiteSpace: 'normal' }}>
                    {UNIQUE_KINDS[item.kind]}. {item.how}
                  </span>
                  <span className="lz-badges" style={{ marginTop: 6 }}>
                    <Conf level={item.conf} />
                  </span>
                </span>
                {points.map((place, index) => (
                  <button
                    key={place.id}
                    className="lz-rowmap"
                    aria-label={L(`Показать на карте: ${item.name}${points.length > 1 ? `, точка ${index + 1}` : ''}`, `Show on map: ${item.name}${points.length > 1 ? `, point ${index + 1}` : ''}`)}
                    onClick={() => openPlace(place, { map: true })}
                  >
                    <Icon name="map-2" size={20} />
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="lz-sub">{L('Для этого класса уникальных вариантов с известным местом нет.', 'No unique variants with a known location for this class.')}</p>
      )}
      {!legendary && unique.length > uniqueLimit ? (
        <button className="lz-btn is-wide" style={{ marginTop: 12 }} onClick={() => setUniqueLimit(uniqueLimit + 40)}>
          {L('Показать ещё', 'Show more')}
        </button>
      ) : null}

      {cls === 'all' && !legendary ? (
        <>
          <h2 className="lz-h2">{L('Ближний бой и метательное', 'Melee and throwables')}</h2>
          <div className="lz-panel">
            {OTHER_WEAPONS.map((item) => (
              <div key={item.name} className="lz-row">
                <span className="body">
                  <span className="title is-wrap">{item.name}</span>
                  <span className="sub" style={{ whiteSpace: 'normal' }}>
                    {item.kind}. {item.how}
                  </span>
                </span>
              </div>
            ))}
          </div>
          <h2 className="lz-h2">{L('Магазины', 'Stores')}</h2>
          <div className="lz-panel is-pad">
            <Tips items={GUN_STORES} icon="map-pin" />
          </div>
          <h2 className="lz-h2">{L('Важно знать', 'Good to know')}</h2>
          <div className="lz-panel is-pad">
            <Tips items={WEAPON_NOTES} icon="info-circle" />
          </div>
        </>
      ) : null}
      <div style={{ marginTop: 22 }}>
        <SourceLinks ids={['ever-weap', 'mob-weap', 'keen-weap', 's4g-weap', 'g6h-weap']} />
      </div>
    </div>
  );
}

// ---------- trophies ----------

const GRADE: Record<Trophy['grade'], { color: string; ru: string; en: string }> = {
  platinum: { color: '#cfe6ff', ru: 'Платина', en: 'Platinum' },
  gold: { color: '#ffd76a', ru: 'Золото', en: 'Gold' },
  silver: { color: '#c9d3d8', ru: 'Серебро', en: 'Silver' },
  bronze: { color: '#d99a6c', ru: 'Бронза', en: 'Bronze' },
};

function TrophyRow({ trophy, open }: { trophy: Trophy; open: boolean }) {
  const L = useL();
  const got = useCompanion((state) => Boolean(state.found[trophyKey(trophy.id)]));
  const grade = GRADE[trophy.grade];
  return (
    <details id={`g-${trophy.id}`} className="lz-item">
      <summary>
        <span className="lz-glyph is-round" style={tone(grade.color)}>
          <Icon name={trophy.grade === 'platinum' ? 'award' : 'trophy'} size={20} />
        </span>
        <span className="body">
          <span className="title" style={got ? { color: 'var(--mist)' } : undefined}>
            {trophy.name}
          </span>
          <span className="lz-meta">
            {L(grade.ru, grade.en)}, {trophy.g}G{trophy.hidden ? `, ${L('скрытый', 'hidden')}` : ''}
          </span>
        </span>
        <Check id={trophyKey(trophy.id)} labelOn={L('Получен, снять отметку', 'Earned, remove the mark')} labelOff={L('Отметить полученным', 'Mark as earned')} />
      </summary>
      <div className="inner">
        <Reveal id={`trophy:${trophy.id}`} auto={open || !trophy.hidden} hint={L('Условие называет сюжетную миссию или главу.', 'The condition names a story mission or chapter.')} label={L('Показать условие', 'Show the condition')}>
          <p style={{ color: 'var(--sand)' }}>{trophy.how}</p>
        </Reveal>
        {trophy.note ? <p>{trophy.note}</p> : null}
        <div className="lz-badges">
          {trophy.missable ? (
            <Status color="#ff8f70" icon="hourglass">
              {L('Можно упустить', 'Missable')}
            </Status>
          ) : null}
          <Conf level={trophy.conf} />
        </div>
      </div>
    </details>
  );
}

function TrophiesPage() {
  const L = useL();
  useFocus();
  const found = useCompanion((state) => state.found);
  const level = useCompanion((state) => state.settings.spoilerLevel);
  const got = TROPHIES.filter((item) => found[trophyKey(item.id)]).length;
  return (
    <div className="lz-col">
      <Head title={L('Трофеи', 'Trophies')} />
      <div className="lz-panel is-pad">
        <p style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
          <span>{L('Получено', 'Earned')}</span>
          <b className="num" style={{ fontWeight: 500 }}>
            {got} / {TROPHIES.length}
          </b>
        </p>
        <Bar value={got} total={TROPHIES.length} color="#ffd76a" />
        <p className="lz-sub" style={{ marginTop: 12 }}>
          {L('1 платина, 2 золота, 6 серебра, 46 бронзы. Сетевых трофеев нет: всё берётся за одно прохождение.', '1 platinum, 2 gold, 6 silver, 46 bronze. No online trophies: everything can be earned in one playthrough.')}
        </p>
      </div>

      {TROPHY_GROUPS.map((group) => {
        const rows = TROPHIES.filter((item) => item.group === group.id);
        return (
          <section key={group.id}>
            <h2 className="lz-h2">
              {group.name}
              <span className="lz-meta num">{rows.length}</span>
            </h2>
            <div className="lz-panel">
              {rows.map((item) => (
                <TrophyRow key={item.id} trophy={item} open={level >= 1} />
              ))}
            </div>
          </section>
        );
      })}

      <h2 className="lz-h2">{L('План на платину', 'Platinum roadmap')}</h2>
      <div className="lz-panel is-pad">
        <Steps items={TROPHY_ROADMAP} />
      </div>
      <div style={{ marginTop: 22 }}>
        <SourceLinks ids={['keen-troph', 'gr-troph']} />
      </div>
    </div>
  );
}

// ---------- cheats ----------

function CheatRow({ cheat }: { cheat: Cheat }) {
  const L = useL();
  return (
    <details id={`g-${cheat.id}`} className="lz-item">
      <summary>
        <span className="body">
          <span className="title notranslate" translate="no">{cheat.name}</span>
          <span className="lz-meta" style={{ whiteSpace: 'normal' }}>
            {cheat.effect}
          </span>
          <DPad code={cheat.code} />
        </span>
        <Check id={cheatKey(cheat.id)} labelOn={L('Открыт, снять отметку', 'Unlocked, remove the mark')} labelOff={L('Отметить открытым', 'Mark as unlocked')} />
      </summary>
      <div className="inner">
        <p>
          <span className="lz-meta">{L('Как открыть', 'How to unlock')}: </span>
          <span style={{ color: 'var(--sand)' }}>{cheat.unlock}</span>
        </p>
        {cheat.note ? <p>{cheat.note}</p> : null}
        <div className="lz-badges">
          <Conf level={cheat.conf} />
        </div>
      </div>
    </details>
  );
}

function CheatsPage() {
  const L = useL();
  useFocus();
  const platform = useCompanion((state) => state.settings.platform);
  const [cat, setCat] = useState<Cheat['cat'] | 'all'>('all');
  const hold = platform === 'xbox' ? CHEAT_HOLD.xbox : platform === 'ps5' ? CHEAT_HOLD.ps5 : `${CHEAT_HOLD.ps5} (${CHEAT_HOLD.xbox} на Xbox)`;
  return (
    <div className="lz-col">
      <Head title={L('Чит-коды', 'Cheat codes')} help="cheats" />
      <div className="lz-panel is-pad">
        <Steps items={CHEAT_RULES.map((rule) => rule.replace('{hold}', hold))} />
      </div>
      <div className="lz-chips" style={{ margin: '14px -16px 12px' }}>
        <Chip active={cat === 'all'} onClick={() => setCat('all')}>
          {L('Все', 'All')} {CHEATS.length}
        </Chip>
        {CHEAT_CATS.map((item) => (
          <Chip key={item.id} active={cat === item.id} onClick={() => setCat(item.id)}>
            {item.name}
          </Chip>
        ))}
      </div>
      {CHEAT_CATS.filter((item) => cat === 'all' || cat === item.id).map((group) => (
        <section key={group.id}>
          <h2 className="lz-h2">{group.name}</h2>
          <div className="lz-panel">
            {CHEATS.filter((item) => item.cat === group.id).map((item) => (
              <CheatRow key={item.id} cheat={item} />
            ))}
          </div>
        </section>
      ))}
      <h2 className="lz-h2">{L('Насколько это проверено', 'How well this is checked')}</h2>
      <div className="lz-panel is-pad">
        <ConfLegend only={['multi', 'single', 'disputed']} />
        <p className="lz-sub" style={{ marginTop: 12 }}>
          {L(
            'Условия открытия совпадают в двух изданиях. Комбинации для 18 читов опубликованы несколькими изданиями, остальные пока приводит только GamesRadar.',
            'Unlock conditions match in two outlets. Inputs for 18 cheats are published by several outlets; the rest are given by GamesRadar alone so far.',
          )}
        </p>
      </div>
      <div style={{ marginTop: 22 }}>
        <SourceLinks ids={['keen-cheats', 'gr-cheats', 'vice-cheats']} />
      </div>
    </div>
  );
}

// ---------- bugs and glitches ----------

function GlitchRow({ glitch }: { glitch: Glitch }) {
  const L = useL();
  const state = GLITCH_STATES[glitch.state];
  return (
    <details id={`g-${glitch.id}`} className="lz-item">
      <summary>
        <span className="body">
          <span className="title">{glitch.name}</span>
          <span className="lz-badges">
            <Status color={state.color}>{state.name}</Status>
            <Conf level={glitch.conf} />
          </span>
        </span>
        <Icon name="chevron-right" size={18} className="chev" />
      </summary>
      <div className="inner">
        <p style={{ color: 'var(--sand)' }}>{glitch.what}</p>
        {glitch.how?.length ? <Steps items={glitch.how} /> : null}
        {glitch.note ? <p>{glitch.note}</p> : null}
        <dl className="lz-facts">
          {glitch.platform ? (
            <>
              <dt>{L('Платформа', 'Platform')}</dt>
              <dd>{glitch.platform}</dd>
            </>
          ) : null}
          <dt>{L('Версия игры', 'Game version')}</dt>
          <dd>{glitch.version}</dd>
        </dl>
        <SourceLinks ids={glitch.src} />
      </div>
    </details>
  );
}

function GlitchesPage() {
  const L = useL();
  useFocus();
  const [type, setType] = useState<Glitch['type'] | 'all'>('all');
  // What the last two updates did to this list: one tap leaves only those rows.
  const [effect, setEffect] = useState<string | null>(null);
  const effectIds: Record<string, string[]> = {
    'new:fixed': PATCH_LATEST_EFFECT.fixed,
    'new:likely': PATCH_LATEST_EFFECT.likely,
    'new:closed': PATCH_LATEST_EFFECT.closed,
    'new:after': PATCH_LATEST_EFFECT.after,
    'old:fixed': PATCH_EFFECT.fixed,
    'old:likely': PATCH_EFFECT.likely,
    'old:still': PATCH_EFFECT.still,
  };
  const shown = effect ? GLITCHES.filter((item) => effectIds[effect]!.includes(item.id)) : GLITCHES;
  const latestEffects: [string, string, string][] = [
    ['new:fixed', 'Исправлено', 'Fixed'],
    ['new:likely', 'Возможно, исправлено', 'Possibly fixed'],
    ['new:closed', 'Пишут, что закрыт', 'Reported closed'],
    ['new:after', 'Работает после него', 'Works after it'],
  ];
  const effects: [string, string, string][] = [
    ['old:fixed', 'Исправлено', 'Fixed'],
    ['old:likely', 'Возможно, исправлено', 'Possibly fixed'],
    ['old:still', 'Работало и после него', 'Still worked after it'],
  ];
  const chips = (list: [string, string, string][]) => (
    <div className="lz-chips">
      {list.map(([id, ru, en]) => (
        <Chip
          key={id}
          active={effect === id}
          onClick={() => {
            setEffect(effect === id ? null : id);
            setType('all');
          }}
        >
          {L(ru, en)} {effectIds[id]!.length}
        </Chip>
      ))}
    </div>
  );
  return (
    <div className="lz-col">
      <Head title={L('Баги и глитчи', 'Bugs and glitches')} />
      <div className="lz-panel is-pad" style={{ display: 'grid', gap: 10, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <p>
          {L('Последнее обновление', 'Latest update')}: <b style={{ fontWeight: 500 }}>{PATCH_LATEST.version}</b>, {PATCH_LATEST.date}
        </p>
        <p className="lz-sub">
          {L(
            `Rockstar перечислила ${PATCH_LATEST.fixes} исправлений: три застрявшие миссии, автосохранение, розыск и мелочи. Глитча с сумкой в списке нет, но после этого обновления он перестал работать: так пишут издания, которые проверили сами. Через день игроки нашли другой способ с сумкой: он в списке ниже с пометкой «Работает». Размер: ${PATCH_LATEST.size}.`,
            `Rockstar listed ${PATCH_LATEST.fixes} fixes: three stuck missions, autosaves, wanted levels and small things. The stash bag glitch is not in the list, yet it stopped working after this update, say outlets that tested it. A day later players found another stash bag method: it is in the list below, marked "Works". Size: ${PATCH_LATEST.size}.`,
          )}
        </p>
        <div>
          <p className="lz-meta" style={{ marginBottom: 6 }}>
            {L('Что оно изменило в нашем списке', 'What it changed in this list')}
          </p>
          {chips(latestEffects)}
        </div>
        <p className="lz-sub">
          {L(
            `До него: ${PATCH.version} (${PATCH.xbox} на Xbox), ${PATCH.date}. Rockstar перечислила ${PATCH.fixes} исправлений. Читов и глитча с сумкой среди них нет. Размер: ${PATCH.size}.`,
            `Before it: ${PATCH.version} (${PATCH.xbox} on Xbox), 30 November 2026. Rockstar listed ${PATCH.fixes} fixes. No cheat and no stash bag glitch is among them. Size: ${PATCH.size}.`,
          )}
        </p>
        <div>
          <p className="lz-meta" style={{ marginBottom: 6 }}>
            {L('Что изменило обновление от 30 ноября', 'What the 30 November update changed')}
          </p>
          {chips(effects)}
        </div>
        <details className="lz-more">
          <summary>{L('Откуда сведения', 'Where this comes from')}</summary>
          <p className="lz-sub">
            {L(
              `Заметки Rockstar к сборке ${PATCH.title} лежат на странице поддержки Rockstar; 9 декабря 2026 года она прочитана напрямую. В разделе от 8 декабря ${PATCH_LATEST.fixes} пунктов: строки этого обновления сверены с ней и помечены «Официально». В разделе от 30 ноября ${PATCH.fixes} пунктов: его строки были записаны по изложению Game Rant, Insider Gaming и MeowDB и носят пометку «Несколько источников». То, что глитч с сумкой закрыт, в заметках не сказано: об этом сообщают Vice и Sirus Gaming по собственной проверке. «Возможно, исправлено» значит: Rockstar исправила ошибки такого рода, но этот случай не назвала. До них было обновление ${PATCH_PREV.version} от ${PATCH_PREV.date} года, семь исправлений.`,
              `Rockstar's notes for build ${PATCH.title} are on the Rockstar Support page, read directly on 9 December 2026. Its section of 8 December has ${PATCH_LATEST.fixes} lines: the rows of that update were checked against it and are labelled "Official". Its section of 30 November has ${PATCH.fixes} lines: those rows were written from Game Rant, Insider Gaming and MeowDB and are labelled "Several sources". The notes do not say the stash bag glitch is closed: Vice and Sirus Gaming report that from their own tests. "Possibly fixed" means Rockstar fixed problems of this kind without naming this case. Before them came ${PATCH_PREV.version} of 23 November 2026, with seven fixes.`,
            )}
          </p>
        </details>
      </div>
      <div style={{ margin: '12px 0' }}>
        <Note>
          {L(
            'Розовая пометка «Из обсуждений» означает сообщения игроков, которые никто не подтвердил. Перед любым трюком сохраняйтесь в отдельный слот: эксплойты могут сломать сохранение, и Rockstar закрывает их обновлениями.',
            'The pink "From discussions" label marks player reports nobody has confirmed. Save to a separate slot before trying any trick: exploits can break a save, and Rockstar closes them with updates.',
          )}
        </Note>
      </div>
      <div className="lz-chips" style={{ marginBottom: 4 }}>
        <Chip
          active={type === 'all' && !effect}
          onClick={() => {
            setType('all');
            setEffect(null);
          }}
        >
          {L('Все', 'All')} {GLITCHES.length}
        </Chip>
        {GLITCH_TYPES.map((item) => (
          <Chip
            key={item.id}
            active={type === item.id}
            onClick={() => {
              setType(item.id);
              setEffect(null);
            }}
          >
            {item.name}
          </Chip>
        ))}
      </div>
      {GLITCH_TYPES.filter((item) => type === 'all' || type === item.id).map((group) => {
        const rows = shown.filter((item) => item.type === group.id);
        if (!rows.length) return null;
        return (
          <section key={group.id}>
            <h2 className="lz-h2">
              {group.name}
              <span className="lz-meta num">{rows.length}</span>
            </h2>
            <div className="lz-panel">
              {rows.map((item) => (
                <GlitchRow key={item.id} glitch={item} />
              ))}
            </div>
          </section>
        );
      })}
      <h2 className="lz-h2">{L('Как читать пометки', 'How to read the labels')}</h2>
      <div className="lz-panel is-pad">
        <ConfLegend only={['official', 'multi', 'single', 'community']} />
      </div>
    </div>
  );
}

// ---------- entry points ----------

const PAGES: { id: Exclude<GuideId, 'endings' | 'side'>; icon: IconName; color: string; ru: string; en: string; subRu: string; subEn: string; count: number }[] = [
  { id: 'tips', icon: 'bulb', color: '#ffd76a', ru: 'Советы и лайфхаки', en: 'Tips and tricks', subRu: 'Что делать, как и что нажимать', subEn: 'What to do, how, and what to press', count: GUIDE_COUNTS.tips },
  { id: 'characters', icon: 'users', color: '#8fd9c0', ru: 'Персонажи', en: 'Characters', subRu: 'Кто есть кто, актёры, поиск по имени и слову', subEn: 'Who is who, performers, search by name or word', count: GUIDE_COUNTS.characters },
  { id: 'codes', icon: 'lock-open', color: '#ffc04d', ru: 'Коды и сейфы', en: 'Codes and safes', subRu: 'Сейфы, двери, гаражи: какой код и где его узнать', subEn: 'Safes, doors, garages: the code and where to find it', count: 0 },
  { id: 'weapons', icon: 'leo:pistol', color: '#ff8f70', ru: 'Оружие', en: 'Weapons', subRu: 'Характеристики, цены, уникальные варианты', subEn: 'Stats, prices, unique variants', count: GUIDE_COUNTS.weapons + GUIDE_COUNTS.unique },
  { id: 'vehicles', icon: 'car-turbine', color: '#7fc8ff', ru: 'Транспорт', en: 'Vehicles', subRu: 'Рейтинги, где достать машину, каталог по классам', subEn: 'Ratings, where to get a car, catalogue by class', count: GUIDE_COUNTS.vehicles },
  { id: 'trophies', icon: 'trophy', color: '#ffd76a', ru: 'Трофеи', en: 'Trophies', subRu: 'Все условия и отметки о получении', subEn: 'Every condition, with a tracker', count: GUIDE_COUNTS.trophies },
  { id: 'cheats', icon: 'device-gamepad', color: '#c9a9ef', ru: 'Чит-коды', en: 'Cheat codes', subRu: 'PS5 и Xbox, как открыть каждый', subEn: 'PS5 and Xbox, how to unlock each', count: GUIDE_COUNTS.cheats },
  { id: 'secrets', icon: 'spy', color: '#c9a9ef', ru: 'Секреты и тайные задания', en: 'Secrets and hidden missions', subRu: 'Что делать у пасхалок и скрытых встреч, шаг за шагом', subEn: 'What to do at easter eggs and hidden encounters, step by step', count: GUIDE_COUNTS.secrets },
  { id: 'glitches', icon: 'bug', color: '#ff6fae', ru: 'Баги и глитчи', en: 'Bugs and glitches', subRu: 'Что исправлено, что работает, как обойти', subEn: 'What is fixed, what works, workarounds', count: GUIDE_COUNTS.glitches },
];

/** The block on the Database screen that leads to the reference pages. */
export function ReferenceIndex() {
  const L = useL();
  // The number of locks with a published code depends on the loaded base.
  const coded = useCodeEntries().filter((entry) => entry.info.values.length > 0).length;
  return (
    <div className="lz-panel">
      {PAGES.map((page) => (
        <button key={page.id} className="lz-row" onClick={() => go('db', { guide: page.id })}>
          <Glyph icon={page.icon} color={page.color} large />
          <span className="body">
            <span className="title">{L(page.ru, page.en)}</span>
            <span className="sub" style={{ whiteSpace: 'normal' }}>
              {L(page.subRu, page.subEn)}
            </span>
          </span>
          <span className="trail num">
            {formatNumber(page.id === 'codes' ? coded : page.count)}
            <Icon name="chevron-right" size={16} />
          </span>
        </button>
      ))}
    </div>
  );
}

export function ReferencePage({ id }: { id: Exclude<GuideId, 'endings' | 'side'> }) {
  if (id === 'tips') return <TipsPage />;
  if (id === 'characters') return <CharactersPage />;
  if (id === 'codes') return <CodesPage />;
  if (id === 'weapons') return <WeaponsPage />;
  if (id === 'vehicles') return <VehiclesPage />;
  if (id === 'trophies') return <TrophiesPage />;
  if (id === 'cheats') return <CheatsPage />;
  if (id === 'secrets') return <SecretsPage />;
  return <GlitchesPage />;
}
