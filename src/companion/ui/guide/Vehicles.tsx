import { useEffect, useMemo, useRef, useState } from 'react';
import type { Place } from '../../../domain/types';
import { useData } from '../../context';
import { useDescribed, usePlaceNamed } from '../../data/descriptions';
import { loadPhoto, removePhoto, savePhoto } from '../../data/photos';
import { GUIDE_COUNTS } from '../../guide';
import { buildCarPlaces, placeOfFastCar, standoutSet, type CarPlaces } from '../../guide/vehicle-places';
import { CAR_BY_ID, CAR_CLASSES, CAR_RANKS, CAR_STATS, eraRu, rankCars, shopRu, styleRu, type CarClass, type CarRankId, type CarStat } from '../../guide/vehicle-stats';
import { FASTEST, VEHICLE_CLASSES, VEHICLE_NOTES, VEHICLE_RULES } from '../../guide/vehicles';
import { useL } from '../../i18n';
import { DEFAULT_COMPANION_FILTERS } from '../../filters';
import { go, toast, useCompanion } from '../../store';
import { openPlace } from '../actions';
import { Icon } from '../Icon';
import { Chip, Glyph, Note } from '../primitives';
import { Conf, GuideHead, SourceLinks, Tips, statWidth, useGuideFocus } from './parts';

const one = (value: number) => value.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** The five in-game bars of a car. */
function CarBars({ car }: { car: CarStat }) {
  const L = useL();
  const stats: [string, number | null][] = [
    [L('Скорость', 'Speed'), car.speed],
    [L('Разгон', 'Accel.'), car.accel],
    [L('Асфальт', 'Asphalt'), car.road],
    [L('Грунт', 'Off-road'), car.offroad],
    [L('Прочность', 'Strength'), car.strength],
  ];
  return (
    <span className="lz-stats4 is-five">
      {stats.map(([label, value]) => (
        <span key={label}>
          <b className="num">{value === null ? '—' : one(value)}</b>
          <i style={statWidth(value ?? 0)} />
          {label}
        </span>
      ))}
    </span>
  );
}

/** One map point of a car: its name, what the base says about it, and a way to the map. */
function CarPlace({ place, label }: { place: Place; label?: string }) {
  const L = useL();
  const named = usePlaceNamed()(place);
  const described = useDescribed(place);
  const set = standoutSet(place);
  // The set is shown as its own line, so it is cut from the text under it.
  const text = described.text.replace(/^(?:Set|Набор):\s*[^;]+;\s*/i, '');
  return (
    <div className="lz-carplace">
      <button className="body" onClick={() => openPlace(place)}>
        <span className="title">{named.text}</span>
        {named.translated ? (
          <span className="orig notranslate" lang="en" translate="no">
            {named.original}
          </span>
        ) : null}
        <span className="lz-meta">
          {[label, set ? `${L('набор', 'set')} ${set}` : '', place.region].filter(Boolean).join(' · ')}
        </span>
        {text ? <span className="text">{text}</span> : null}
      </button>
      <button className="lz-rowmap" aria-label={L('Показать на карте', 'Show on map')} onClick={() => openPlace(place, { map: true })}>
        <Icon name="map-2" size={20} />
      </button>
    </div>
  );
}

/**
 * The owner's own screenshot of a car, and a way to look for pictures on the web.
 * Nothing is downloaded from other sites: the app has no rights to those pictures.
 */
function CarPhoto({ id, name }: { id: string; name: string }) {
  const L = useL();
  const key = `car:${id}`;
  const [url, setUrl] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let current: string | null = null;
    let cancelled = false;
    void loadPhoto(key)
      .then((blob) => {
        if (!blob || cancelled) return;
        current = URL.createObjectURL(blob);
        setUrl(current);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (current) URL.revokeObjectURL(current);
    };
  }, [key]);
  const add = async (file: File | undefined) => {
    if (!file) return;
    try {
      const stored = await savePhoto(key, file);
      setUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return URL.createObjectURL(stored);
      });
    } catch {
      toast(L('Не получилось сохранить снимок. Выберите обычное фото или скриншот', 'Could not save the picture. Choose an ordinary photo or screenshot'));
    }
  };
  const remove = async () => {
    await removePhoto(key).catch(() => undefined);
    setUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return null;
    });
  };
  return (
    <div className="lz-carphoto">
      {url ? <img src={url} alt={L(`Ваш скриншот: ${name}`, `Your screenshot: ${name}`)} /> : null}
      <div className="lz-carphoto-actions">
        <input ref={input} type="file" accept="image/*" hidden onChange={(event) => void add(event.target.files?.[0]).then(() => (event.target.value = ''))} />
        <button className="lz-btn is-small" onClick={() => input.current?.click()}>
          <Icon name="photo-plus" size={17} />
          {url ? L('Заменить скриншот', 'Replace screenshot') : L('Добавить свой скриншот', 'Add my screenshot')}
        </button>
        {url ? (
          <button className="lz-btn is-small" onClick={() => void remove()}>
            <Icon name="trash" size={17} />
            {L('Убрать', 'Remove')}
          </button>
        ) : null}
        <a className="lz-btn is-small" href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`GTA 6 ${name}`)}`} target="_blank" rel="noopener noreferrer">
          <Icon name="external-link" size={17} />
          {L('Фото в интернете', 'Pictures on the web')}
        </a>
      </div>
      <p className="lz-sub">
        {L(
          'Чужие снимки в приложение не встроены: на них нет прав. Свой скриншот остаётся только на этом устройстве и в резервную копию не попадает.',
          'Other people\'s pictures are not bundled: the app has no rights to them. Your screenshot stays on this device only and is not part of the backup.',
        )}
      </p>
    </div>
  );
}

/** The note the class catalogue keeps after a dash, e.g. whose car it is. */
function classNote(car: CarStat): string | null {
  for (const group of VEHICLE_CLASSES) {
    for (const line of group.list) {
      const [name, note] = line.split(' — ');
      if (note && name === car.name) return note;
    }
  }
  return null;
}

function CarDetails({ car, places }: { car: CarStat; places: CarPlaces | undefined }) {
  const L = useL();
  const note = classNote(car);
  const facts = [
    car.style ? `${L('кузов', 'body')}: ${L(styleRu(car.style), car.style)}` : '',
    car.era ? `${L('эпоха', 'era')}: ${L(eraRu(car.era), car.era)}` : '',
    car.shop ? `${L('профиль ателье', 'mod shop')}: ${L(shopRu(car.shop), car.shop)}` : '',
  ].filter(Boolean);
  const nowhere = !places || places.spawns.length + places.standouts.length + places.requests.length === 0;
  return (
    <div className="inner">
      <CarBars car={car} />
      {facts.length ? <p className="lz-sub">{facts.join(' · ')}</p> : null}
      {car.offScore !== null && car.roadScore !== null ? (
        <p className="lz-sub">
          {L('Сводные баллы источника', 'The source\'s summary scores')}: {L('бездорожье', 'off-road')} <b className="num">{car.offScore}</b>, {L('асфальт', 'asphalt')}{' '}
          <b className="num">{car.roadScore}</b>
        </p>
      ) : null}
      <h3 className="lz-h3">{L('Где и как достать', 'Where and how to get it')}</h3>
      {note ? <p>{note}</p> : null}
      {places?.spawns.map((place) => <CarPlace key={place.id} place={place} label={L('появляется здесь', 'spawns here')} />)}
      {places?.requests.map((place) => <CarPlace key={place.id} place={place} label={L('заказ на эту модель', 'an order for this model')} />)}
      {places && places.standouts.length > 0 ? (
        <>
          <p className="lz-sub">
            {L('Особые экземпляры с этой моделью в названии', 'Standout cars with this model in their name')}: <b className="num">{places.standouts.length}</b>
          </p>
          {places.standouts.map((place) => (
            <CarPlace key={place.id} place={place} />
          ))}
        </>
      ) : null}
      {nowhere && !note ? (
        <p className="lz-sub">
          {L(
            'Точки появления этой модели в базе нет. Если встретите её, поставьте свою метку на карте.',
            'The base has no spawn point for this model. If you meet one, put your own marker on the map.',
          )}
        </p>
      ) : null}
      <CarPhoto id={car.id} name={car.name} />
    </div>
  );
}

function CarRow({ car, index, value, places }: { car: CarStat; index: number; value: number; places: CarPlaces | undefined }) {
  const L = useL();
  const [open, setOpen] = useState(false);
  const cls = CAR_CLASSES.find((item) => item.id === car.cls)!;
  const count = places ? places.spawns.length + places.standouts.length + places.requests.length : 0;
  return (
    <details id={`g-car-${car.id}`} className="lz-item" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <span className="lz-num num">{index + 1}</span>
        <span className="body">
          <span className="title notranslate" translate="no">
            {car.name}
          </span>
          <span className="lz-meta">
            {L(cls.ru, cls.en)}
            {count ? ` · ${L('на карте', 'on the map')}: ${count}` : ''}
          </span>
          <i className="lz-carbar" style={statWidth(value)} />
        </span>
        <span className="lz-fast">
          <span className="spd num">{one(value)}</span>
        </span>
        <Icon name="chevron-right" size={18} className="chev" />
      </summary>
      {open ? <CarDetails car={car} places={places} /> : null}
    </details>
  );
}

function Ratings({ carPlaces }: { carPlaces: Map<string, CarPlaces> }) {
  const L = useL();
  // A search hit points at one car: its class is opened in full, so the card is on the page.
  const focus = useCompanion((state) => state.guideFocus);
  const focused = focus?.startsWith('car-') ? CAR_BY_ID.get(focus.slice(4)) : undefined;
  const [rankId, setRankId] = useState<CarRankId>('road');
  const [cls, setCls] = useState<CarClass | 'all'>(focused?.cls ?? 'all');
  // The page may already be open when a search hit arrives: follow the new focus before the paint.
  const [seenFocus, setSeenFocus] = useState(focus);
  if (focus !== seenFocus) {
    setSeenFocus(focus);
    if (focused) setCls(focused.cls);
  }
  const [whole, setWhole] = useState(false);
  const rank = CAR_RANKS.find((item) => item.id === rankId)!;
  const ranked = useMemo(() => rankCars(rank, cls), [rank, cls]);
  const shown = cls === 'all' && !whole ? ranked.slice(0, 10) : ranked;
  return (
    <>
      <h2 className="lz-h2" style={{ marginTop: 0 }}>
        {L('Рейтинги машин', 'Car ratings')}
        <span className="lz-meta num">{CAR_STATS.length}</span>
      </h2>
      <div className="lz-chips" role="group" aria-label={L('Что сравнивать', 'What to compare')}>
        {CAR_RANKS.map((item) => (
          <Chip key={item.id} active={rankId === item.id} onClick={() => setRankId(item.id)}>
            <Icon name={item.icon} size={16} />
            {L(item.ru, item.en)}
          </Chip>
        ))}
      </div>
      <p className="lz-sub" style={{ margin: '10px 0' }}>
        {L(rank.hintRu, rank.hintEn)}
      </p>
      <div className="lz-chips" role="group" aria-label={L('Класс', 'Class')}>
        <Chip active={cls === 'all'} onClick={() => setCls('all')}>
          {L('Все классы', 'All classes')}
        </Chip>
        {CAR_CLASSES.map((item) => (
          <Chip key={item.id} active={cls === item.id} onClick={() => setCls(item.id)}>
            {L(item.ru, item.en)}
          </Chip>
        ))}
      </div>
      <div className="lz-panel" style={{ marginTop: 10 }}>
        {shown.map((car, index) => (
          <CarRow key={car.id} car={car} index={index} value={rank.value(car)!} places={carPlaces.get(car.id)} />
        ))}
      </div>
      {cls === 'all' ? (
        <button className="lz-btn" style={{ marginTop: 10 }} onClick={() => setWhole(!whole)}>
          {whole ? L('Оставить первые 10', 'Keep the top 10') : L(`Показать все ${ranked.length}`, `Show all ${ranked.length}`)}
        </button>
      ) : null}
      <p className="lz-sub" style={{ margin: '10px 0' }}>
        {L(
          'Шкалы от 0 до 10, как в игре. Цифры взяты из одной опубликованной таблицы (PlayDay); как их снимали, там не сказано. Сводные баллы источник не расшифровывает: первый растёт вместе с бездорожьем, второй — со скоростью и асфальтом.',
          'Bars from 0 to 10, as in the game. The numbers come from one published table (PlayDay), which does not say how they were read. The source does not explain its summary scores: the first grows with off-road, the second with speed and asphalt.',
        )}
      </p>
      <div className="lz-badges">
        <Conf level="single" />
      </div>
    </>
  );
}

function FastRow({ index, places }: { index: number; places: readonly Place[] }) {
  const L = useL();
  const car = FASTEST[index]!;
  const [open, setOpen] = useState(false);
  const place = useMemo(() => placeOfFastCar(car, places), [car, places]);
  return (
    <details id={`g-fast-${car.name}`} className="lz-item" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <span className="lz-num num">{index + 1}</span>
        <span className="body">
          <span className="title notranslate" translate="no">
            {car.name}
          </span>
          <span className="lz-meta">
            {car.make}
            {car.set ? `, ${L('набор', 'set')} ${car.set}` : ''}
          </span>
        </span>
        <span className="lz-fast">
          <span className="spd num">{one(car.speed)}</span>
        </span>
        <Icon name="chevron-right" size={18} className="chev" />
      </summary>
      {open ? (
        <div className="inner">
          <h3 className="lz-h3">{L('Как достать', 'How to get it')}</h3>
          <p>{car.how}</p>
          <h3 className="lz-h3">{L('Где стоит', 'Where it is')}</h3>
          {place ? (
            <CarPlace place={place} />
          ) : (
            <p className="lz-sub">{L('Отдельной точки этой машины в базе нет: ориентируйтесь по описанию выше.', 'The base has no separate point for this car: go by the description above.')}</p>
          )}
          <CarPhoto id={`fast-${index + 1}`} name={`${car.make} ${car.name}`} />
        </div>
      ) : null}
    </details>
  );
}

/** Standout cars of the point base, grouped by the set the game files them under. */
function StandoutSets({ places }: { places: readonly Place[] }) {
  const L = useL();
  const found = useCompanion((state) => state.found);
  const sets = useMemo(() => {
    const groups = new Map<string, Place[]>();
    for (const place of places) {
      if (!place.layerId.endsWith('standout-vehicle')) continue;
      const set = standoutSet(place);
      if (!set) continue;
      groups.set(set, [...(groups.get(set) ?? []), place]);
    }
    return [...groups.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  }, [places]);
  if (!sets.length) return null;
  const total = sets.reduce((sum, [, list]) => sum + list.length, 0);
  return (
    <>
      <h2 className="lz-h2">
        {L('Особые машины по наборам', 'Standout cars by set')}
        <span className="lz-meta num">{total}</span>
      </h2>
      <div className="lz-panel">
        {sets.map(([set, list]) => {
          const done = list.filter((place) => found[place.id]).length;
          return (
            <details key={set} id={`g-set-${set}`} className="lz-item">
              <summary>
                <Glyph icon="car-turbine" color="#7fc8ff" />
                <span className="body">
                  <span className="title notranslate" translate="no">
                    {set}
                  </span>
                  <span className="lz-meta num">
                    {L('найдено', 'found')} {done} / {list.length}
                  </span>
                </span>
                <Icon name="chevron-right" size={18} className="chev" />
              </summary>
              <SetList list={list} />
            </details>
          );
        })}
      </div>
      <button
        className="lz-btn"
        style={{ marginTop: 10 }}
        onClick={() => go('db', { dbList: true, filters: { ...DEFAULT_COMPANION_FILTERS, categories: ['standout-vehicle'] } })}
      >
        <Icon name="filter" size={18} />
        {L('Открыть все списком с фильтрами', 'Open them all as a list with filters')}
      </button>
    </>
  );
}

/** Rendered only when its set is opened: a set can hold dozens of cards. */
function SetList({ list }: { list: Place[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const details = ref.current?.closest('details');
    if (!details) return;
    const sync = () => setOpen(details.open);
    sync();
    details.addEventListener('toggle', sync);
    return () => details.removeEventListener('toggle', sync);
  }, []);
  return (
    <div className="inner" ref={ref}>
      {open ? list.map((place) => <CarPlace key={place.id} place={place} />) : null}
    </div>
  );
}

export function VehiclesPage() {
  const L = useL();
  useGuideFocus();
  const data = useData();
  const carPlaces = useMemo(() => buildCarPlaces(data.all), [data.all]);
  return (
    <div className="lz-col">
      <GuideHead title={L('Транспорт', 'Vehicles')} help="vehicles" />
      <Ratings carPlaces={carPlaces} />

      <h2 className="lz-h2">{L('20 самых быстрых машин', 'The 20 fastest cars')}</h2>
      <p className="lz-sub" style={{ margin: '0 0 10px' }}>
        {L('Почти все они особые экземпляры. Нажмите на машину: покажу, как её достать и где она стоит.', 'Almost all are standout cars. Tap a car to see how to get it and where it is.')}
      </p>
      <div className="lz-panel">
        {FASTEST.map((car, index) => (
          <FastRow key={car.name} index={index} places={data.all} />
        ))}
      </div>
      <p className="lz-sub" style={{ margin: '10px 0' }}>
        {L('Скорость по игровой шкале от 0 до 10.', 'Speed on the in-game 0 to 10 bar.')}
      </p>
      <div className="lz-badges">
        <Conf level="multi" />
      </div>

      <StandoutSets places={data.all} />

      <h2 className="lz-h2">
        {L('Каталог по классам', 'Catalogue by class')}
        <span className="lz-meta num">{GUIDE_COUNTS.vehicles}</span>
      </h2>
      <div className="lz-panel">
        {VEHICLE_CLASSES.map((group) => (
          <details key={group.id} id={`g-class-${group.id}`} className="lz-item">
            <summary>
              <Glyph icon={group.icon} color="#7fc8ff" />
              <span className="body">
                <span className="title">{group.name}</span>
              </span>
              <span className="lz-meta num">{group.list.length}</span>
              <Icon name="chevron-right" size={18} className="chev" />
            </summary>
            <div className="inner">
              <ul className="lz-namelist">
                {group.list.map((line) => {
                  const [name, note] = line.split(' — ');
                  return (
                    <li key={line}>
                      <span className="notranslate" translate="no">
                        {name}
                      </span>
                      {note ? <small>{note}</small> : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          </details>
        ))}
      </div>
      <div className="lz-badges" style={{ marginTop: 10 }}>
        <Conf level="single" />
      </div>

      <h2 className="lz-h2">{L('Как сделать машину своей', 'How to make a car yours')}</h2>
      <div className="lz-panel is-pad">
        <Tips items={VEHICLE_RULES} icon="key" />
      </div>
      <h2 className="lz-h2">{L('Где источники расходятся', 'Where sources disagree')}</h2>
      <div className="lz-panel is-pad" style={{ display: 'grid', gap: 12 }}>
        <Tips items={[...VEHICLE_NOTES, OFFROAD_NOTE]} icon="arrows-split-2" />
        <div className="lz-badges">
          <Conf level="disputed" />
        </div>
      </div>
      <Note info icon="photo">
        {L(
          'Фотографий машин в приложении нет: у снимков из игры и с чужих сайтов есть правообладатели. В карточке машины можно добавить свой скриншот или открыть поиск картинок.',
          'The app has no car pictures: in-game shots and other sites\' images belong to their owners. A car card lets you add your own screenshot or open an image search.',
        )}
      </Note>
      <div style={{ marginTop: 22 }}>
        <SourceLinks ids={['playday-cars', 'ig-cars', 'tracker-cars', 'lc-cars']} />
      </div>
    </div>
  );
}

/** Two sources name a different off-road leader; both are kept. */
const OFFROAD_NOTE =
  'Лучшая по бездорожью: в таблице PlayDay выше всех шкала у Mer-Can Outlaw (8,4), BF ’77 Bandito идёт вторым (7,6). LibertyCity называет лучшим Bandito. В рейтинге показаны цифры PlayDay.';

