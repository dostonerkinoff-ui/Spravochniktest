import type { IconName } from '../icons/icons.generated';
import type { ToolId } from '../store';

export interface ToolDef {
  id: ToolId;
  ru: string;
  en: string;
  ruHint: string;
  enHint: string;
  icon: IconName;
  keywords: string;
}

/** Only tools with working logic are listed. Planned ones live in the roadmap text, not here. */
export const TOOLS: ToolDef[] = [
  {
    id: 'progress',
    ru: 'Счётчик 100%',
    en: '100% tracker',
    ruHint: 'Сколько найдено по каждой категории и что осталось',
    enHint: 'Found and remaining for every category',
    icon: 'trophy',
    keywords: 'счетчик прогресс 100 процентов трекер прохождение completion tracker counter progress',
  },
  {
    id: 'nearby',
    ru: 'Что рядом',
    en: 'Nearby finder',
    ruHint: 'Объекты вокруг точки или координат X/Y в заданном радиусе',
    enHint: 'Everything around a point or X/Y within a radius',
    icon: 'radar-2',
    keywords: 'рядом поблизости около вокруг радиус координаты nearby near around radius',
  },
  {
    id: 'route',
    ru: 'Маршрут',
    en: 'Route planner',
    ruHint: 'Удобный порядок обхода выбранных точек',
    enHint: 'A sensible visiting order for chosen points',
    icon: 'route',
    keywords: 'маршрут путь обход собрать все порядок route planner path order',
  },
  {
    id: 'session',
    ru: 'План на сессию',
    en: 'Session plan',
    ruHint: 'Готовый список ненайденного рядом с городом — с маршрутом',
    enHint: 'A ready list of unfound items near a town, with a route',
    icon: 'list-check',
    keywords: 'сессия план что делать сегодня помощник session assistant plan today',
  },
  {
    id: 'money',
    ru: 'Заработок',
    en: 'Money targets',
    ruHint: 'Цели ограблений с суммами из базы, от самых выгодных',
    enHint: 'Robbery targets ranked by the payouts stated in the base',
    icon: 'moneybag',
    keywords: 'деньги заработок заработать ограбление выгодно прибыль money earn robbery heist payout cash',
  },
  {
    id: 'secrets',
    ru: 'Поиск секретов',
    en: 'Secret finder',
    ruHint: 'Пасхалки, подводные объекты и редкости по городу и слову',
    enHint: 'Easter eggs, underwater sites and rarities by town and keyword',
    icon: 'spy',
    keywords: 'секрет пасхалка тайна загадка скрытое secret easter egg hidden mystery',
  },
  {
    id: 'cards',
    ru: 'Наборы карточек',
    en: 'Card sets',
    ruHint: '18 наборов: сколько карточек собрано в каждом',
    enHint: '18 sets and how many cards you have in each',
    icon: 'play-card',
    keywords: 'карточки карты набор коллекция cards set collection',
  },
  {
    id: 'coords',
    ru: 'Перейти к координатам',
    en: 'Go to coordinates',
    ruHint: 'Введите X и Y — карта покажет точку и что вокруг',
    enHint: 'Enter X and Y to jump there and see what is around',
    icon: 'gps',
    keywords: 'координаты x y перейти точка coordinates goto jump',
  },
  {
    id: 'measure',
    ru: 'Расстояние',
    en: 'Distance',
    ruHint: 'Прямая между двумя точками в игровых единицах',
    enHint: 'Straight line between two points in game units',
    icon: 'ruler-measure',
    keywords: 'расстояние дистанция измерить линейка distance measure ruler',
  },
  {
    id: 'grid',
    ru: 'Квадрат постера',
    en: 'Poster grid',
    ruHint: 'Что находится в квадрате A1–M9 печатной карты',
    enHint: 'What sits inside a printed-map square, A1–M9',
    icon: 'grid-dots',
    keywords: 'постер сетка квадрат карта печатная poster grid square cell',
  },
  {
    id: 'compare',
    ru: 'Сравнение',
    en: 'Comparison',
    ruHint: 'Машина с машиной, ствол со стволом: шкалы бок о бок',
    enHint: 'Car against car, gun against gun: bars side by side',
    icon: 'scale',
    keywords: 'сравнить сравнение машины оружие характеристики шкалы compare cars guns weapons stats versus',
  },
  {
    id: 'compare-areas',
    ru: 'Сравнение городов',
    en: 'Town comparison',
    ruHint: 'Где больше ненайденного: города бок о бок',
    enHint: 'Which town has more left to find, side by side',
    icon: 'chart-bar',
    keywords: 'сравнить сравнение города районы статистика compare towns areas stats',
  },
  {
    id: 'random',
    ru: 'Случайная цель',
    en: 'Random pick',
    ruHint: 'Не знаете, чем заняться? Выпадет ненайденный объект',
    enHint: 'Not sure what to do? Draws one unfound item',
    icon: 'dice-5',
    keywords: 'случайный рандом что делать random surprise',
  },
];
