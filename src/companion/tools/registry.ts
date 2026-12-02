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
    ruHint: 'Сколько найдено и что осталось',
    enHint: 'Found and what is left',
    icon: 'trophy',
    keywords: 'счетчик прогресс 100 процентов трекер прохождение completion tracker counter progress',
  },
  {
    id: 'nearby',
    ru: 'Что рядом',
    en: 'Nearby finder',
    ruHint: 'Объекты вокруг точки',
    enHint: 'Places around a point',
    icon: 'radar-2',
    keywords: 'рядом поблизости около вокруг радиус координаты nearby near around radius',
  },
  {
    id: 'route',
    ru: 'Маршрут',
    en: 'Route planner',
    ruHint: 'Удобный порядок обхода точек',
    enHint: 'A sensible order to visit points',
    icon: 'route',
    keywords: 'маршрут путь обход собрать все порядок route planner path order',
  },
  {
    id: 'session',
    ru: 'План на сессию',
    en: 'Session plan',
    ruHint: 'Ненайденное рядом с городом',
    enHint: 'Unfound items near a town',
    icon: 'list-check',
    keywords: 'сессия план что делать сегодня помощник session assistant plan today',
  },
  {
    id: 'money',
    ru: 'Заработок',
    en: 'Money targets',
    ruHint: 'Цели ограблений по выгоде',
    enHint: 'Robbery targets by payout',
    icon: 'moneybag',
    keywords: 'деньги заработок заработать ограбление выгодно прибыль money earn robbery heist payout cash',
  },
  {
    id: 'secrets',
    ru: 'Поиск секретов',
    en: 'Secret finder',
    ruHint: 'Пасхалки и редкости',
    enHint: 'Easter eggs and rarities',
    icon: 'spy',
    keywords: 'секрет пасхалка тайна загадка скрытое secret easter egg hidden mystery',
  },
  {
    id: 'cards',
    ru: 'Наборы карточек',
    en: 'Card sets',
    ruHint: 'Сколько карточек собрано',
    enHint: 'Cards collected per set',
    icon: 'play-card',
    keywords: 'карточки карты набор коллекция cards set collection',
  },
  {
    id: 'coords',
    ru: 'Перейти к координатам',
    en: 'Go to coordinates',
    ruHint: 'Точка по X и Y',
    enHint: 'Jump to X and Y',
    icon: 'gps',
    keywords: 'координаты x y перейти точка coordinates goto jump',
  },
  {
    id: 'measure',
    ru: 'Расстояние',
    en: 'Distance',
    ruHint: 'Между двумя точками',
    enHint: 'Between two points',
    icon: 'ruler-measure',
    keywords: 'расстояние дистанция измерить линейка distance measure ruler',
  },
  {
    id: 'grid',
    ru: 'Квадрат постера',
    en: 'Poster grid',
    ruHint: 'Что в квадрате A1–M9',
    enHint: 'What is in square A1–M9',
    icon: 'grid-dots',
    keywords: 'постер сетка квадрат карта печатная poster grid square cell',
  },
  {
    id: 'compare',
    ru: 'Сравнение',
    en: 'Comparison',
    ruHint: 'Машины и оружие бок о бок',
    enHint: 'Cars and guns side by side',
    icon: 'scale',
    keywords: 'сравнить сравнение машины оружие характеристики шкалы compare cars guns weapons stats versus',
  },
  {
    id: 'compare-areas',
    ru: 'Сравнение городов',
    en: 'Town comparison',
    ruHint: 'Где больше ненайденного',
    enHint: 'Which town has more left',
    icon: 'chart-bar',
    keywords: 'сравнить сравнение города районы статистика compare towns areas stats',
  },
  {
    id: 'random',
    ru: 'Случайная цель',
    en: 'Random pick',
    ruHint: 'Выпадет ненайденный объект',
    enHint: 'Draws one unfound item',
    icon: 'dice-5',
    keywords: 'случайный рандом что делать random surprise',
  },
];
