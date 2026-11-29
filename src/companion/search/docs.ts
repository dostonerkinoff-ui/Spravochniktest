import type { Place } from '../../domain/types';
import { CATEGORIES, GROUPS, categoryDef, groupDef } from '../data/categories';
import { datasetOf, kindOf } from '../data/points';
import { russianName, russianText } from '../data/descriptions';
import { buildGuideDocs } from '../guide';
import { TOOLS } from '../tools/registry';
import type { SearchDoc } from './engine';

const SECTION_DOCS: SearchDoc[] = [
  { ref: 'home', kind: 'section', title: 'Главная', fields: [[4, 'Главная Home домой старт']], boost: 40 },
  { ref: 'missions', kind: 'section', title: 'Миссии', fields: [[4, 'Миссии Missions прохождение сюжет задания walkthrough story']], boost: 40 },
  { ref: 'map', kind: 'section', title: 'Карта', fields: [[4, 'Карта Map карта Леониды Leonida']], boost: 40 },
  { ref: 'db', kind: 'section', title: 'База', fields: [[4, 'База Database энциклопедия категории encyclopedia']], boost: 40 },
  { ref: 'tools', kind: 'section', title: 'Инструменты', fields: [[4, 'Инструменты Tools утилиты']], boost: 40 },
  { ref: 'me', kind: 'section', title: 'Моя игра', fields: [[4, 'Моя игра My game прогресс настройки резервная копия backup settings избранное заметки']], boost: 40 },
];

const GROUP_WORDS: Record<string, string> = {
  collectible: 'коллекционные предметы коллекционка секреты collectibles secrets',
  cards: 'карточки коллекционные карты наборы cards',
  robbery: 'ограбления грабеж добыча налеты robberies heists loot',
  activity: 'активности занятия развлечения activities',
  weapon: 'оружие пушки стволы weapons guns',
  vehicle: 'транспорт машины автомобили тачки vehicles cars',
  personal: 'личное дом гараж personal',
  style: 'стиль одежда внешность style clothes',
  food: 'еда напитки бары клубы food drink',
  place: 'места город достопримечательности places',
  other: 'прочее other',
};

/** One document per searchable thing. Titles here are for scoring; screens render their own. */
export function buildDocs(
  all: readonly Place[],
  notes: ReadonlyMap<string, string>,
  russian: ReadonlyMap<string, string> | null = null,
  russianNames: ReadonlyMap<string, string> | null = null,
): SearchDoc[] {
  const docs: SearchDoc[] = [...SECTION_DOCS, ...buildGuideDocs()];
  for (const tool of TOOLS)
    docs.push({ ref: tool.id, kind: 'tool', title: tool.ru, fields: [[4, `${tool.ru} ${tool.en}`], [2.5, tool.keywords], [1, `${tool.ruHint} ${tool.enHint}`]], boost: 35 });
  for (const group of GROUPS)
    docs.push({ ref: group.id, kind: 'group', title: group.ru, fields: [[4, `${group.ru} ${group.en}`], [3, GROUP_WORDS[group.id] ?? '']], boost: 30 });
  const present = new Set<string>();
  for (const place of all) {
    const kind = kindOf(place);
    if (kind) present.add(kind);
  }
  const known = new Set(CATEGORIES.map((category) => category.id));
  for (const kind of [...CATEGORIES.map((category) => category.id), ...[...present].filter((id) => !known.has(id))]) {
    if (!present.has(kind)) continue;
    const category = categoryDef(kind);
    docs.push({
      ref: kind,
      kind: 'category',
      title: category.ru,
      fields: [[4, `${category.ru} ${category.en}`], [3, category.syn.join(' ')], [1, `${groupDef(category.group).ru} ${groupDef(category.group).en}`]],
      boost: 25,
    });
  }
  for (const place of all) {
    const dataset = datasetOf(place);
    const kind = kindOf(place);
    const category = kind ? categoryDef(kind) : null;
    docs.push({
      ref: place.id,
      kind: dataset === 'leonida' ? 'point' : dataset === 'personal' ? 'marker' : 'place',
      title: place.title,
      fields: [
        [3, place.title],
        [3, russianName(place, russianNames)],
        [1.5, category ? `${category.ru} ${category.en}` : place.tags.join(' ')],
        [1, place.description],
        // Machine-translated wording, so a Russian query finds the record too.
        [1, russianText(place, russian)],
        [1, place.region],
        [1.5, place.id],
        [1, notes.get(place.id) ?? ''],
      ],
      boost: dataset === 'leonida' ? 10 : dataset === 'personal' ? 12 : 0,
    });
  }
  return docs;
}
