import type { Place, Position } from '../../domain/types';
import type { MapLabel } from '../../features/map/map-labels';
import { datasetOf } from '../data/points';

/**
 * Names written on the map: the state and its regions in the state-wide view, counties and
 * towns in a regional view, districts close up.
 *
 * Nothing here is an administrative border. A town takes its position from the point base; a
 * county or a district is placed at the middle of the community (GTADB, CC BY 4.0) places whose
 * in-game address names it, so a label marks where its places cluster, not an outline.
 */
export interface MapName {
  id: string;
  name: string;
  position: Position;
  tier: MapLabel['tier'];
  /** How many places stand behind a derived position; 0 when the position is taken as given. */
  basis: number;
}

/**
 * Russian spellings. The first six are the ones Russian-language press uses for the regions
 * Rockstar announced; the rest are plain transliterations made for this app, and the interface
 * says so. The original name always stays visible under the Russian one.
 */
export const NAMES_RU: Record<string, string> = {
  'Vice City': 'Вайс-Сити',
  'Leonida Keys': 'Леонида-Кис',
  Grassrivers: 'Грассриверс',
  'Port Gellhorn': 'Порт-Геллхорн',
  Ambrosia: 'Амброзия',
  'Mount Kalaga': 'Маунт-Калага',
  'Mount Kalaga National Park': 'Национальный парк Маунт-Калага',
  Leonida: 'Леонида',
  'State of Leonida': 'Штат Леонида',

  'Vice Beach': 'Вайс-Бич',
  'Gloriana Key': 'Глориана-Ки',
  Hamlet: 'Хэмлет',
  Capri: 'Капри',
  'Key Lento': 'Ки-Ленто',
  'Watson Bay': 'Уотсон-Бей',
  'Waning Sands': 'Уэйнинг-Сэндс',
  'Emerald Springs': 'Эмеральд-Спрингс',
  Belville: 'Белвилл',
  'Rialto Islands': 'Острова Риальто',
  'Dalton Island': 'Остров Далтон',
  'Catalan Key': 'Каталан-Ки',
  'Starfish Island': 'Остров Старфиш',
  'Port Vice City': 'Порт Вайс-Сити',
  'Vice City International Airport': 'Аэропорт Вайс-Сити',
  'Gellhorn International Raceway': 'Автодром Геллхорн',
  Southwind: 'Саутуинд',
  Millport: 'Миллпорт',
  Bluegrass: 'Блюграсс',
  'Peregrine Bay': 'Перегрин-Бей',
  'Abismo Key': 'Абисмо-Ки',
  Buckskin: 'Бакскин',
  Sundown: 'Сандаун',
  Grayson: 'Грейсон',
  Moreau: 'Моро',

  'Mariana County': 'Округ Мариана',
  'Kelly County': 'Округ Келли',
  'Lummox County': 'Округ Ламмокс',
  'Vice-Dale County': 'Округ Вайс-Дейл',
  'Leonard County': 'Округ Леонард',

  'Ocean Beach': 'Оушен-Бич',
  'Washington Beach': 'Вашингтон-Бич',
  Salton: 'Солтон',
  'La Perle': 'Ла-Перль',
  Downtown: 'Даунтаун',
  'Little Cuba': 'Маленькая Куба',
  Balsero: 'Бальсеро',
  Southside: 'Саутсайд',
  Tequesta: 'Текеста',
  Rockridge: 'Рокридж',
  Crosstown: 'Кросстаун',
  'Peacock Bay': 'Пикок-Бей',
  Stockyard: 'Стокъярд',
  Bayside: 'Бейсайд',
  'Vice Decor District': 'Район Вайс-Декор',
  'Decor District': 'Район Декор',
  'Allied Crystal': 'Эллайд-Кристал',
  Shoreline: 'Шорлайн',
  'Tequesta Retreat': 'Текеста-Ритрит',
  'Leaf Links': 'Лиф-Линкс',
};

/** The label of the whole map. */
export const STATE = 'State of Leonida';
const COUNTY = / County$/;
/** Address parts that are not a district: unknown, roads, structures, businesses. */
const NOT_A_DISTRICT = /^\?|^turn\b|\b(st|dr|ave|rd|blvd|route|hwy|bridge|tunnel|tower|mast|station|building|prison|lake|pier|sign|motel|market|sawmill|wash|taxi|court|runway|substation|point|oceanarium)\b|\d/i;
/** How many community places must name an area before it earns a label. */
const MIN_TOWN = 8;
const MIN_DISTRICT = 15;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

function middle(points: Position[]): Position {
  return { x: Math.round(median(points.map((point) => point.x))), y: Math.round(median(points.map((point) => point.y))) };
}

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function buildMapNames(places: readonly Place[]): MapName[] {
  const names = new Map<string, MapName>();
  const add = (name: string, position: Position, tier: MapLabel['tier'], basis: number) => {
    if (!names.has(name)) names.set(name, { id: `name:${slug(name)}`, name, position, tier, basis });
  };

  // The state itself: one line under the southern tip, shown only when the whole map is on screen.
  const located = places.filter((place) => place.position && place.layerId !== 'personal').map((place) => place.position!);
  if (located.length >= 50) {
    const ys = located.map((point) => point.y);
    const south = ys.reduce((least, y) => Math.min(least, y), Infinity);
    const north = ys.reduce((most, y) => Math.max(most, y), -Infinity);
    add(STATE, { x: Math.round(median(located.map((point) => point.x))), y: Math.round(south - (north - south) * 0.05) }, 0, 0);
  }
  // Regions Rockstar announced: positions come with the community catalogue.
  for (const place of places) {
    if (place.layerId === 'regions' && place.position) add(place.title, place.position, 1, 0);
  }
  // Towns of the point base.
  const towns: { name: string; position: Position }[] = [];
  for (const place of places) {
    if (datasetOf(place) === 'leonida' && place.tags.includes('city-town') && place.position) towns.push({ name: place.title, position: place.position });
  }

  // Areas, counties and districts named in community addresses ("Place, District, Area").
  const areas = new Map<string, Position[]>();
  const districts = new Map<string, Position[]>();
  for (const place of places) {
    if (datasetOf(place) !== 'gtadb' || !place.position || !place.region) continue;
    const parts = place.region.split(',').map((part) => part.trim()).filter(Boolean);
    const area = parts.at(-1);
    if (!area || area.startsWith('?')) continue;
    areas.set(area, [...(areas.get(area) ?? []), place.position]);
    const district = parts.length >= 2 ? parts.at(-2)! : '';
    if (district && !NOT_A_DISTRICT.test(district)) districts.set(district, [...(districts.get(district) ?? []), place.position]);
  }
  for (const [area, points] of areas) {
    if (COUNTY.test(area) && points.length >= MIN_TOWN) add(area, middle(points), 2, points.length);
  }
  for (const town of towns) add(town.name, town.position, 2, 0);
  for (const [area, points] of areas) {
    if (!COUNTY.test(area) && area !== 'Leonida' && points.length >= MIN_TOWN) add(area, middle(points), 2, points.length);
  }
  for (const [district, points] of districts) {
    if (points.length >= MIN_DISTRICT) add(district, middle(points), 3, points.length);
  }
  return [...names.values()];
}

/** Labels for the map engine: Russian on top with the original under it, or the original alone. */
export function mapLabels(names: readonly MapName[], lang: string): MapLabel[] {
  return names.map((item) => {
    const russian = lang === 'ru' ? NAMES_RU[item.name] : undefined;
    return { id: item.id, position: item.position, tier: item.tier, text: russian ?? item.name, ...(russian ? { sub: item.name } : {}) };
  });
}
