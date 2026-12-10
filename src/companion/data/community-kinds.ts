import type { Place } from '../../domain/types';
import { translate, type Lang } from '../i18n';

/**
 * What a GTADB record says about a place besides its address, for the line under its name.
 *
 * GTADB tags mix three things: the kind of place ("hotel", "#gas"), a state ("enterable",
 * "unconfirmed") and the mapping project's own working marks (levels "l1".."l9", "//notes",
 * colours, "@character"). Only the first two are shown, and only the tags whose meaning is plain;
 * "demolished", "closed", "reused" and the like are left out because the data does not say
 * whether they describe the game or the real building.
 */
const KIND: Record<string, readonly [ru: string, en: string]> = {
  residential: ['Жильё', 'Housing'],
  retail: ['Магазины', 'Shops'],
  transportation: ['Транспорт', 'Transport'],
  natural: ['Природа', 'Nature'],
  industrial: ['Промзона', 'Industry'],
  hotel: ['Отель', 'Hotel'],
  leisure: ['Отдых', 'Leisure'],
  recreation: ['Отдых', 'Leisure'],
  government: ['Госучреждение', 'Government'],
  events: ['Площадка для событий', 'Events venue'],
  utilities: ['Коммунальный объект', 'Utilities'],
  landmark: ['Достопримечательность', 'Landmark'],
  '#landmark': ['Достопримечательность', 'Landmark'],
  'point-of-interest': ['Интересное место', 'Point of interest'],
  '#curiosity': ['Любопытное место', 'Curiosity'],
  '#curiosities': ['Любопытное место', 'Curiosity'],
  public: ['Общественное место', 'Public place'],
  restaurant: ['Ресторан', 'Restaurant'],
  office: ['Офис', 'Office'],
  service: ['Услуги', 'Services'],
  agriculture: ['Сельское хозяйство', 'Farming'],
  church: ['Церковь', 'Church'],
  construction: ['Стройка', 'Construction site'],
  '#construction': ['Стройка', 'Construction site'],
  supermarket: ['Супермаркет', 'Supermarket'],
  '#supermarket': ['Супермаркет', 'Supermarket'],
  '#convenience': ['Мини-маркет', 'Convenience store'],
  fastfood: ['Фастфуд', 'Fast food'],
  '#fastfood': ['Фастфуд', 'Fast food'],
  clothes: ['Одежда', 'Clothes'],
  '#clothes': ['Одежда', 'Clothes'],
  '#clothing': ['Одежда', 'Clothes'],
  fence: ['Скупщик', 'Fence'],
  '#fence': ['Скупщик', 'Fence'],
  '#bus': ['Автобус', 'Bus'],
  '#train': ['Поезд', 'Train'],
  '#metro': ['Метро', 'Metro'],
  '#metromover': ['Надземный поезд', 'Metromover'],
  '#airport': ['Аэропорт', 'Airport'],
  '#airbase': ['Авиабаза', 'Air base'],
  '#marina': ['Причал', 'Marina'],
  '#gas': ['Заправка', 'Gas station'],
  '#carwash': ['Автомойка', 'Car wash'],
  '#garage': ['Гараж', 'Garage'],
  '#modshop': ['Тюнинг', 'Mod shop'],
  "#pay'n'spray": ['Pay ’n’ Spray', 'Pay ’n’ Spray'],
  '#racetrack': ['Гоночная трасса', 'Racetrack'],
  '#food': ['Еда', 'Food'],
  '#drinks': ['Напитки', 'Drinks'],
  '#bar': ['Бар', 'Bar'],
  '#liquor': ['Алкогольный магазин', 'Liquor store'],
  '#nightclub': ['Ночной клуб', 'Nightclub'],
  '#stripclub': ['Стрип-клуб', 'Strip club'],
  '#vendor': ['Торговец', 'Vendor'],
  '#shoes': ['Обувь', 'Shoes'],
  '#electronics': ['Электроника', 'Electronics'],
  '#jewels': ['Ювелирный', 'Jeweller'],
  '#diamonds': ['Ювелирный', 'Jeweller'],
  '#jewelry': ['Ювелирный', 'Jeweller'],
  '#hair': ['Парикмахерская', 'Hairdresser'],
  '#tattoos': ['Тату-салон', 'Tattoo parlour'],
  '#guns': ['Оружейный магазин', 'Gun shop'],
  '#pharmacy': ['Аптека', 'Pharmacy'],
  '#bank': ['Банк', 'Bank'],
  '#police': ['Полиция', 'Police'],
  '#jail': ['Тюрьма', 'Jail'],
  '#hospital': ['Больница', 'Hospital'],
  '#safehouse': ['Убежище', 'Safehouse'],
  '#gym': ['Спортзал', 'Gym'],
  '#tennis': ['Теннис', 'Tennis'],
  '#golf': ['Гольф', 'Golf'],
  '#volleyball': ['Волейбол', 'Volleyball'],
  '#ferriswheel': ['Колесо обозрения', 'Ferris wheel'],
  '#sculpture': ['Скульптура', 'Sculpture'],
  '#blimp': ['Дирижабль', 'Blimp'],
};

const STATE: Record<string, readonly [ru: string, en: string]> = {
  enterable: ['можно войти', 'can be entered'],
  unconfirmed: ['не подтверждено', 'unconfirmed'],
};

const PROTOTYPE = /Real-world reference \(analogue only\):\s*([^,]+)/;

/** Kinds of the place in the reader's language, without repeats; empty when the tags name none. */
export function communityKinds(tags: readonly string[], lang: Lang): string[] {
  const names = tags.flatMap((tag) => (KIND[tag] ? [translate(lang, KIND[tag]![0], KIND[tag]![1])] : []));
  return [...new Set(names)];
}

/**
 * The line under a community place: its kind, whether it can be entered, and the real building
 * GTADB compares it with. Empty when the record holds none of these.
 */
export function communityLine(place: Pick<Place, 'tags' | 'description'>, lang: Lang): string {
  const parts = [communityKinds(place.tags, lang).slice(0, 2).join(', ')];
  for (const tag of place.tags) if (STATE[tag]) parts.push(translate(lang, STATE[tag]![0], STATE[tag]![1]));
  const prototype = PROTOTYPE.exec(place.description)?.[1]?.trim();
  if (prototype) parts.push(`${translate(lang, 'прототип', 'based on')}: ${prototype}`);
  return [...new Set(parts.filter(Boolean))].join(' · ');
}

/**
 * Ready-made selections of community places by what the place is, for the chips above the list
 * and in the filters. A place may sit in several of them; "real" is every building GTADB compares
 * with a real one. The tags are GTADB's own; the grouping and its names are ours.
 */
export const COMMUNITY_SETS: readonly { id: string; ru: string; en: string; tags: readonly string[] }[] = [
  { id: 'enter', ru: 'Можно войти', en: 'Can be entered', tags: ['enterable'] },
  { id: 'shops', ru: 'Магазины', en: 'Shops', tags: ['#clothes', '#clothing', 'clothes', '#shoes', '#supermarket', 'supermarket', '#convenience', '#electronics', '#jewels', '#diamonds', '#jewelry', '#guns', '#pharmacy', '#liquor', '#vendor', '#fence', 'fence'] },
  { id: 'food', ru: 'Еда и бары', en: 'Food and bars', tags: ['#food', '#fastfood', 'fastfood', 'restaurant', '#drinks', '#bar', '#nightclub', '#stripclub'] },
  { id: 'transport', ru: 'Транспорт', en: 'Transport', tags: ['#bus', '#train', '#metro', '#metromover', '#airport', '#airbase', '#marina'] },
  { id: 'cars', ru: 'Для машины', en: 'For the car', tags: ['#gas', '#carwash', '#garage', '#modshop', "#pay'n'spray", '#racetrack'] },
  { id: 'services', ru: 'Услуги и службы', en: 'Services', tags: ['#hair', '#tattoos', '#bank', '#police', '#jail', '#hospital', '#safehouse', '#gym'] },
  { id: 'hotels', ru: 'Отели', en: 'Hotels', tags: ['hotel'] },
  { id: 'sights', ru: 'Интересные места', en: 'Sights', tags: ['#landmark', 'landmark', '#curiosity', '#curiosities', '#sculpture', '#ferriswheel', '#blimp', 'point-of-interest'] },
  { id: 'real', ru: 'Есть прототип', en: 'Has a real counterpart', tags: [] },
];

const SET_BY_ID = new Map(COMMUNITY_SETS.map((set) => [set.id, set]));

/** Whether a community place belongs to one of the ready-made selections. */
export function inCommunitySet(place: Pick<Place, 'tags' | 'description'>, id: string): boolean {
  if (id === 'real') return PROTOTYPE.test(place.description);
  const set = SET_BY_ID.get(id);
  return set ? place.tags.some((tag) => set.tags.includes(tag)) : false;
}

/** The ids that name a selection, in the order given; anything else is dropped. */
export function knownCommunitySets(ids: readonly unknown[]): string[] {
  return [...new Set(ids.filter((id): id is string => typeof id === 'string' && SET_BY_ID.has(id)))];
}

const UNNAMED = /^\?\s*(,|$)/;
const bare = new WeakMap<object, boolean>();

/**
 * A community record that holds nothing but a position: GTADB does not know the building's name
 * ("?"), compares it with no real building, and its tags say neither what it is nor that it can
 * be entered. A third of the community base is like this. Such records are kept in the data and
 * hidden from the lists and the map unless the reader asks for them.
 */
export function isBareCommunityPlace(place: Pick<Place, 'title' | 'tags' | 'description'>): boolean {
  let known = bare.get(place);
  if (known === undefined) {
    known = UNNAMED.test(place.title) && !place.tags.includes('enterable') && !PROTOTYPE.test(place.description) && communityKinds(place.tags, 'en').length === 0;
    bare.set(place, known);
  }
  return known;
}

