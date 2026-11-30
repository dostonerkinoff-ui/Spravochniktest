import { useMemo, useState, type CSSProperties } from 'react';
import { CAR_CLASSES, CAR_STATS, eraRu, shopRu, styleRu, type CarStat } from '../../guide/vehicle-stats';
import type { Weapon } from '../../guide/types';
import { WEAPONS, WEAPON_CLASSES } from '../../guide/weapons';
import { formatNumber, useL } from '../../i18n';
import { go, useCompanion, type ComparePreset } from '../../store';
import { CAR_COMPARE, WEAPON_COMPARE, carById, cleanPicks, compareRows, verdict, weaponById, type CompareRow, type CompareStat } from '../../tools/compare';
import { Icon } from '../Icon';
import { Chip } from '../primitives';
import { Conf, SourceLinks } from '../guide/parts';

type Kind = ComparePreset['kind'];

/** One colour per compared item, the same in the legend, the bars and the summary. */
const COLORS = ['#ffc04d', '#5fe0c2', '#ff6fae'];
const tone = (color: string, share = 0): CSSProperties => ({ '--c': color, '--w': `${Math.round(share * 100)}%` }) as CSSProperties;
const one = (value: number) => value.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function show<T>(stat: CompareStat<T>, value: number | null): string {
  if (value === null) return '—';
  if (stat.money) return `$${formatNumber(value)}`;
  return stat.scale === 'ten' ? one(value) : formatNumber(value);
}

function Rows<T>({ rows, names }: { rows: CompareRow<T>[]; names: string[] }) {
  const L = useL();
  return (
    <div className="lz-vs">
      {rows.map((row) => (
        <div key={row.stat.id} className="lz-vs-stat" role="group" aria-label={L(row.stat.ru, row.stat.en)}>
          <b>{L(row.stat.ru, row.stat.en)}</b>
          {row.values.map((value, index) => (
            <span key={index} className={`lz-vs-line${row.best === index ? ' is-best' : ''}`} style={tone(COLORS[index]!, row.share[index])}>
              <i aria-hidden="true" />
              <span className="num" aria-label={`${names[index]}: ${show(row.stat, value)}${row.best === index ? L(', лучше', ', best') : ''}`}>
                {show(row.stat, value)}
              </span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function Picker({ kind, value, taken, label, optional, onChange }: { kind: Kind; value: string; taken: string[]; label: string; optional?: boolean; onChange: (id: string) => void }) {
  const L = useL();
  return (
    <label className="lz-field">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{optional ? L('Не выбрано', 'None') : L('Выберите', 'Choose')}</option>
        {kind === 'car'
          ? CAR_CLASSES.map((group) => (
              <optgroup key={group.id} label={L(group.ru, group.en)}>
                {CAR_STATS.filter((car) => car.cls === group.id)
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((car) => (
                    <option key={car.id} value={car.id} disabled={taken.includes(car.id) && car.id !== value}>
                      {car.name}
                    </option>
                  ))}
              </optgroup>
            ))
          : WEAPON_CLASSES.map((group) => (
              <optgroup key={group.id} label={group.name}>
                {WEAPONS.filter((weapon) => weapon.cls === group.id).map((weapon) => (
                  <option key={weapon.id} value={weapon.id} disabled={taken.includes(weapon.id) && weapon.id !== value}>
                    {weapon.name}
                  </option>
                ))}
              </optgroup>
            ))}
      </select>
    </label>
  );
}

function carFacts(car: CarStat, L: (ru: string, en: string) => string): string {
  const group = CAR_CLASSES.find((item) => item.id === car.cls)!;
  return [L(group.ru, group.en), car.style ? L(styleRu(car.style), car.style) : '', car.era ? L(eraRu(car.era), car.era) : '', car.shop ? `${L('ателье', 'mod shop')}: ${L(shopRu(car.shop), car.shop)}` : '']
    .filter(Boolean)
    .join(' · ');
}

function weaponFacts(weapon: Weapon): string {
  const group = WEAPON_CLASSES.find((item) => item.id === weapon.cls)!;
  return [group.name, weapon.sub, weapon.where].filter(Boolean).join(' · ');
}

export function CompareTool() {
  const L = useL();
  const preset = useCompanion((state) => state.compare);
  const [kind, setKind] = useState<Kind>(preset?.kind ?? 'car');
  const [picks, setPicks] = useState<Record<Kind, string[]>>(() => ({
    car: preset?.kind === 'car' ? cleanPicks('car', preset.ids) : [],
    weapon: preset?.kind === 'weapon' ? cleanPicks('weapon', preset.ids) : [],
  }));
  // The tool may already be open when a car card or the weapons page sends a new pick.
  const [seen, setSeen] = useState(preset);
  if (preset !== seen) {
    setSeen(preset);
    if (preset) {
      setKind(preset.kind);
      setPicks((current) => ({ ...current, [preset.kind]: cleanPicks(preset.kind, preset.ids) }));
    }
  }
  const slots = [0, 1, 2].map((index) => picks[kind][index] ?? '');
  const setSlot = (index: number, id: string) => {
    const next = [...slots];
    next[index] = id;
    setPicks({ ...picks, [kind]: next.filter(Boolean) });
  };
  const chosen = picks[kind];
  const cars = useMemo(() => (kind === 'car' ? chosen.map((id) => carById(id)!).filter(Boolean) : []), [kind, chosen]);
  const guns = useMemo(() => (kind === 'weapon' ? chosen.map((id) => weaponById(id)!).filter(Boolean) : []), [kind, chosen]);
  const names = kind === 'car' ? cars.map((car) => car.name) : guns.map((gun) => gun.name);
  const carRows = useMemo(() => compareRows(cars, CAR_COMPARE), [cars]);
  const gunRows = useMemo(() => compareRows(guns, WEAPON_COMPARE), [guns]);
  const summary = kind === 'car' ? verdict(carRows, cars.length) : verdict(gunRows, guns.length);
  const ready = names.length >= 2;
  const labels = kind === 'car' ? [L('Первая машина', 'First car'), L('Вторая машина', 'Second car'), L('Третья машина, если нужна', 'Third car, if needed')] : [L('Первый ствол', 'First gun'), L('Второй ствол', 'Second gun'), L('Третий ствол, если нужен', 'Third gun, if needed')];
  return (
    <>
      <div className="lz-chips" role="group" aria-label={L('Что сравнивать', 'What to compare')} style={{ marginBottom: 12 }}>
        <Chip active={kind === 'car'} onClick={() => setKind('car')}>
          <Icon name="car" size={16} />
          {L('Машины', 'Cars')}
        </Chip>
        <Chip active={kind === 'weapon'} onClick={() => setKind('weapon')}>
          <Icon name="target-arrow" size={16} />
          {L('Оружие', 'Guns')}
        </Chip>
      </div>
      <div className="lz-panel is-pad" style={{ display: 'grid', gap: 12 }}>
        {labels.map((label, index) =>
          index < 2 || chosen.length >= 2 ? <Picker key={`${kind}-${index}`} kind={kind} value={slots[index]!} taken={chosen} label={label} optional={index === 2} onChange={(id) => setSlot(index, id)} /> : null,
        )}
        {chosen.length ? (
          <button className="lz-link" style={{ justifySelf: 'start', minHeight: 32 }} onClick={() => setPicks({ ...picks, [kind]: [] })}>
            {L('Очистить выбор', 'Clear the picks')}
          </button>
        ) : null}
      </div>

      {ready ? (
        <>
          <h2 className="lz-h2">{L('Сравнение', 'Comparison')}</h2>
          <div className="lz-panel is-pad">
            <ul className="lz-vs-legend">
              {names.map((name, index) => (
                <li key={name} style={tone(COLORS[index]!)}>
                  <i aria-hidden="true" />
                  <span>
                    <b className="notranslate" translate="no">
                      {name}
                    </b>
                    <small>{kind === 'car' ? carFacts(cars[index]!, L) : weaponFacts(guns[index]!)}</small>
                  </span>
                </li>
              ))}
            </ul>
            {kind === 'car' ? <Rows rows={carRows} names={names} /> : <Rows rows={gunRows} names={names} />}
          </div>

          <h2 className="lz-h2">{L('Кто в чём лучше', 'Who is better at what')}</h2>
          <div className="lz-panel is-pad" style={{ display: 'grid', gap: 10 }}>
            {names.map((name, index) => (
              <p key={name} className="lz-vs-verdict" style={tone(COLORS[index]!)}>
                <i aria-hidden="true" />
                <span>
                  <b className="notranslate" translate="no">
                    {name}
                  </b>
                  {': '}
                  {summary.wins[index]!.length
                    ? summary.wins[index]!.map((stat) => L(stat.ru, stat.en).toLowerCase()).join(', ')
                    : L('ни в чём не впереди', 'not ahead in anything')}
                </span>
              </p>
            ))}
            {summary.ties.length ? (
              <p className="lz-sub">
                {L('Поровну', 'Equal')}: {summary.ties.map((stat) => L(stat.ru, stat.en).toLowerCase()).join(', ')}
              </p>
            ) : null}
            <p className="lz-sub">
              {L(
                'Это просто сравнение чисел по каждой шкале. Общего победителя инструмент не называет: что важнее, решаете вы.',
                'This only compares the numbers bar by bar. The tool names no overall winner: what matters more is your call.',
              )}
            </p>
          </div>

          <div className="lz-vs-links">
            {kind === 'car'
              ? cars.map((car) => (
                  <button key={car.id} className="lz-btn is-small" onClick={() => go('db', { guide: 'vehicles', guideFocus: `car-${car.id}` })}>
                    <Icon name="map-pin" size={17} />
                    {L(`Где достать: ${car.name}`, `Where to get: ${car.name}`)}
                  </button>
                ))
              : guns.map((gun) => (
                  <button key={gun.id} className="lz-btn is-small" onClick={() => go('db', { guide: 'weapons', guideFocus: gun.id })}>
                    <Icon name="map-pin" size={17} />
                    {L(`Где взять: ${gun.name}`, `Where to get: ${gun.name}`)}
                  </button>
                ))}
          </div>

          <div className="lz-badges" style={{ marginTop: 14 }}>
            <Conf level={kind === 'car' ? 'single' : 'multi'} />
          </div>
          <p className="lz-sub" style={{ margin: '8px 0 12px' }}>
            {kind === 'car'
              ? L(
                  'Шкалы машин взяты из одной опубликованной таблицы. Сводные баллы источник не расшифровывает.',
                  'Car bars come from one published table. The source does not explain its summary scores.',
                )
              : L('Шкалы оружия совпали в двух независимых изданиях.', 'Gun bars agree in two independent outlets.')}
          </p>
          <SourceLinks ids={kind === 'car' ? ['playday-cars'] : ['ever-weap', 'mob-weap']} />
        </>
      ) : (
        <p className="lz-sub" style={{ marginTop: 14 }}>
          {kind === 'car'
            ? L('Выберите две машины. В списке 127 обычных моделей, для которых опубликованы шкалы.', 'Pick two cars. The list has the 127 regular models with published bars.')
            : L(
                'Выберите два ствола. В списке 53 ствола из магазинов; у легендарных вариантов своих шкал в источниках нет.',
                'Pick two guns. The list has the 53 store guns; sources give no bars of their own for legendary variants.',
              )}
        </p>
      )}
    </>
  );
}
