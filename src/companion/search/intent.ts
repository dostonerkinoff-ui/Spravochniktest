import type { Place, Position } from '../../domain/types';
import { CATEGORIES, GROUPS, categoryDef, type GroupId } from '../data/categories';
import { kindOf } from '../data/points';
import { isValidPosition, parsePosition } from '../geo/coordinates';
import type { Section, ToolId } from '../store';
import { translatePlaceNames } from './dictionary';
import { normalizeText, stem, tokenize } from './text';

export type SearchAction =
  | { type: 'coords'; position: Position }
  | { type: 'browse'; kinds: string[]; groups: GroupId[]; region: string | null; count: number }
  | { type: 'tool'; tool: ToolId }
  | { type: 'section'; section: Section };

const GROUP_PHRASES: [GroupId, string[]][] = [
  ['collectible', ['коллекционные предметы', 'коллекционный предмет', 'коллекционка', 'collectibles', 'collectible', 'секреты']],
  ['cards', ['коллекционные карточки', 'карточки', 'cards']],
  ['robbery', ['ограбления', 'ограбление', 'robberies', 'robbery', 'heists']],
  ['activity', ['активности', 'activities']],
  ['weapon', ['оружие', 'weapons', 'weapon', 'пушки', 'стволы']],
  ['vehicle', ['транспорт', 'машины', 'автомобили', 'тачки', 'vehicles', 'cars']],
  ['style', ['одежда', 'стиль', 'clothes']],
  ['food', ['еда', 'food']],
];

const TOOL_WORDS: [ToolId, string[]][] = [
  ['money', ['заработать', 'заработок', 'деньги', 'денег', 'прибыль', 'money', 'earn', 'cash']],
  ['route', ['маршрут', 'route']],
  ['progress', ['прогресс', 'счетчик', 'сколько осталось', 'progress', 'completion']],
  ['nearby', ['рядом', 'около', 'поблизости', 'вокруг', 'nearby', 'near']],
];

const phrase = (text: string): string => ` ${tokenize(text).join(' ')} `;

/** Category names outrank synonyms, so «банкоматы» means ATMs before towable ATMs. */
const CATEGORY_PHRASES: [id: string, value: string, isName: boolean][] = CATEGORIES.flatMap((category) => [
  ...[category.ru, category.en].map((text) => [category.id, phrase(text), true] as [string, string, boolean]),
  ...category.syn.map((text) => [category.id, phrase(text), false] as [string, string, boolean]),
])
  .filter(([, value]) => value.trim().length >= 3)
  .sort((a, b) => Number(b[2]) - Number(a[2]) || b[1].length - a[1].length);

/**
 * Turns a question into things the app can do: jump to coordinates, open a category in a town,
 * start a tool. It only recognises what the bases contain; it never answers from guesswork.
 */
export function detectActions(
  query: string,
  leonida: readonly Place[],
  towns: readonly { name: string }[],
): SearchAction[] {
  const actions: SearchAction[] = [];
  const raw = query.trim();
  if (raw.length < 2) return actions;

  const direct = parsePosition(raw);
  if (direct) actions.push({ type: 'coords', position: direct });
  else if (/(координат|coord|рядом|около|near|x\s*[:=]|[хx]\s*-?\d)/i.test(raw)) {
    const numbers = raw.replace(/−/g, '-').match(/-?\d+(?:\.\d+)?/g);
    if (numbers && numbers.length >= 2) {
      const position = { x: Number(numbers[0]), y: Number(numbers[1]) };
      if (isValidPosition(position)) actions.push({ type: 'coords', position });
    }
  }

  const translated = translatePlaceNames(normalizeText(raw));
  const stemmed = ` ${translated.split(' ').map(stem).join(' ')} `;

  let region: string | null = null;
  for (const town of [...towns].sort((a, b) => b.name.length - a.name.length)) {
    if (stemmed.includes(phrase(town.name))) {
      region = town.name;
      break;
    }
  }

  const kinds: string[] = [];
  // The town's own words must not be read as a category ("city" in "Vice City").
  let rest = region ? stemmed.replace(phrase(region), ' ') : stemmed;
  for (const [id, value] of CATEGORY_PHRASES) {
    if (rest.includes(value)) {
      if (!kinds.includes(id)) kinds.push(id);
      rest = rest.replace(value, ' ');
    }
  }
  const groups: GroupId[] = [];
  for (const [group, list] of GROUP_PHRASES) {
    if (list.some((text) => rest.includes(phrase(text))) && !kinds.some((kind) => categoryDef(kind).group === group))
      groups.push(group);
  }
  if (kinds.length || groups.length) {
    const kindSet = new Set(kinds);
    const groupSet = new Set(groups);
    const count = leonida.filter((place) => {
      const kind = kindOf(place);
      if (!kind) return false;
      if (!kindSet.has(kind) && !groupSet.has(categoryDef(kind).group)) return false;
      return !region || place.region === region;
    }).length;
    if (count) actions.push({ type: 'browse', kinds: kinds.slice(0, 6), groups, region, count });
  } else if (region) {
    const count = leonida.filter((place) => place.region === region).length;
    if (count) actions.push({ type: 'browse', kinds: [], groups: [], region, count });
  }

  for (const [tool, words] of TOOL_WORDS) {
    if (words.some((word) => stemmed.includes(phrase(word)))) actions.push({ type: 'tool', tool });
  }
  return actions;
}

export const GROUP_IDS = GROUPS.map((group) => group.id);
