import type { IconName } from '../icons/icons.generated';
import type { SearchDoc } from '../search/engine';
import { CHARACTERS, CHARACTER_GROUPS } from './characters';
import { EXTRA_CODES } from './codes';
import { CHEATS } from './cheats';
import { EVENT_GUIDES } from './events';
import { GLITCHES } from './glitches';
import { CHAPTERS, MISSIONS } from './missions';
import { SIDE_LINES } from './side';
import { TROPHIES } from './trophies';
import type { Confidence } from './types';
import { CAR_CLASSES, CAR_STATS } from './vehicle-stats';
import { TIPS, TIP_CATS } from './tips';
import { FASTEST, VEHICLE_CLASSES } from './vehicles';
import { UNIQUE_WEAPONS, WEAPONS } from './weapons';

export const CONFIDENCE: Record<Confidence, { ru: string; en: string; hintRu: string; hintEn: string; color: string; icon: IconName }> = {
  official: { ru: 'Официально', en: 'Official', hintRu: 'Опубликовано самой Rockstar Games.', hintEn: 'Published by Rockstar Games itself.', color: '#ffd76a', icon: 'shield-check' },
  multi: { ru: 'Несколько источников', en: 'Several sources', hintRu: 'Одно и то же пишут два и более независимых издания.', hintEn: 'Stated the same way by two or more independent outlets.', color: '#5fe0c2', icon: 'circle-check' },
  single: { ru: 'Один источник', en: 'One source', hintRu: 'Пишет одно издание, сверить пока не с чем.', hintEn: 'One outlet only, nothing to compare with yet.', color: '#7fc8ff', icon: 'info-circle' },
  community: { ru: 'Из обсуждений', en: 'From discussions', hintRu: 'Сообщения игроков. Никем не подтверждено.', hintEn: 'Player reports. Not confirmed by anyone.', color: '#ff6fae', icon: 'messages' },
  disputed: { ru: 'Источники расходятся', en: 'Sources disagree', hintRu: 'Издания противоречат друг другу, показаны обе версии.', hintEn: 'Outlets contradict each other; both versions are shown.', color: '#ffc04d', icon: 'arrows-split-2' },
};

export const CONFIDENCE_ORDER: Confidence[] = ['official', 'multi', 'single', 'community', 'disputed'];

/** Keys under which guide progress shares the "found" table with map places. */
export const isGuideKey = (id: string) => /^(mission|trophy|cheat):/.test(id);

export const GUIDE_COUNTS = {
  missions: MISSIONS.length,
  trophies: TROPHIES.length,
  cheats: CHEATS.length,
  weapons: WEAPONS.length,
  unique: UNIQUE_WEAPONS.length,
  vehicles: VEHICLE_CLASSES.reduce((sum, item) => sum + item.list.length, 0),
  glitches: GLITCHES.length,
  characters: CHARACTERS.length,
  tips: TIPS.length,
  secrets: EVENT_GUIDES.length,
};

const PAGE_DOCS: SearchDoc[] = [
  { ref: 'page:characters', kind: 'guide', title: 'Персонажи', fields: [[4, 'Персонажи герои актёры актеры озвучка кто играет Characters cast voice actors радио ведущие']], boost: 34 },
  { ref: 'page:codes', kind: 'guide', title: 'Коды и сейфы', fields: [[4, 'Коды и сейфы код сейфа код двери код гаража пароль комбинация ограбление ломбард ювелирный банк safe codes door codes garage code password keypad']], boost: 36 },
  { ref: 'page:weapons', kind: 'guide', title: 'Оружие', fields: [[4, 'Оружие Weapons пушки стволы характеристики урон цена guns stats уникальное оружие']], boost: 34 },
  { ref: 'page:vehicles', kind: 'guide', title: 'Транспорт', fields: [[4, 'Транспорт Vehicles машины автомобили мотоциклы лодки самолёты самые быстрые рейтинг управляемость бездорожье характеристики cars fastest ratings handling off-road']], boost: 34 },
  { ref: 'page:tips', kind: 'guide', title: 'Советы и лайфхаки', fields: [[4, 'Советы лайфхаки подсказки хитрости новичку как сделать что нажимать Tips tricks beginner how to']], boost: 34 },
  { ref: 'page:trophies', kind: 'guide', title: 'Трофеи', fields: [[4, 'Трофеи достижения платина Trophies achievements platinum ачивки']], boost: 34 },
  { ref: 'page:cheats', kind: 'guide', title: 'Чит-коды', fields: [[4, 'Чит-коды читы коды Cheats cheat codes PS5 Xbox']], boost: 34 },
  { ref: 'page:glitches', kind: 'guide', title: 'Баги и глитчи', fields: [[4, 'Баги глитчи эксплойты ошибки патч обновление исправления Bugs glitches exploits patch денежный глитч']], boost: 34 },
  { ref: 'page:secrets', kind: 'guide', title: 'Секреты и тайные задания', fields: [[4, 'Секреты тайные задания пасхалки скрытые миссии встречи что делать Secrets hidden missions easter eggs encounters backrooms']], boost: 34 },
  { ref: 'page:side', kind: 'guide', title: 'Побочные задания', fields: [[4, 'Побочные задания незнакомцы необязательные миссии Side missions Strangers and Freaks optional']], boost: 34 },
  { ref: 'page:endings', kind: 'guide', title: 'Концовки', fields: [[4, 'Концовки финал лучшая концовка Endings best ending отношения криминальный профиль сбережения']], boost: 34 },
];

/**
 * Search documents for the guide. Story text is deliberately left out of the index:
 * a search for a character's name must not surface what happens to them.
 */
export function buildGuideDocs(): SearchDoc[] {
  const docs: SearchDoc[] = [...PAGE_DOCS];
  for (const item of MISSIONS)
    docs.push({ ref: item.id, kind: 'mission', title: item.name, fields: [[4, `${item.name} ${item.aka ?? ''}`], [1.5, item.goal], [1, `миссия mission глава ${item.ch} chapter ${CHAPTERS[item.ch - 1]!.name}`]], boost: 22 });
  for (const line of SIDE_LINES) docs.push({ ref: `side:${line.id}`, kind: 'guide', title: line.who, fields: [[3.5, `${line.who} ${line.missions.join(' ')}`], [1, 'побочное задание незнакомец side mission stranger']], boost: 12 });
  for (const item of CHARACTERS) {
    const group = CHARACTER_GROUPS.find((entry) => entry.id === item.group);
    docs.push({
      ref: `char:${item.id}`,
      kind: 'guide',
      title: item.actor && item.actor !== item.name ? `${item.name} — ${item.actor}` : item.name,
      fields: [
        [3.5, `${item.name} ${item.aka ?? ''} ${item.ru ?? ''}`],
        [3, item.actor ?? ''],
        [1, `персонаж герой актёр актер роль озвучка character actor cast ${group?.ru ?? ''} ${item.station ?? ''} ${item.bio ?? ''} ${item.secret ?? ''}`],
      ],
      boost: item.group === 'credit' || item.group === 'radio' ? 2 : 12,
    });
  }
  for (const item of EXTRA_CODES)
    docs.push({ ref: `code:code-${item.id}`, kind: 'guide', title: item.name, fields: [[3.5, item.name], [1.5, `код сейф дверь гараж code safe door ${item.area} ${item.info.mission ?? ''}`]], boost: 14 });
  for (const item of WEAPONS) docs.push({ ref: `weapon:${item.id}`, kind: 'guide', title: item.name, fields: [[3.5, item.name], [1, `оружие weapon ${item.sub} ${item.where}`]], boost: 16 });
  for (const item of UNIQUE_WEAPONS) docs.push({ ref: `unique:${item.name}`, kind: 'guide', title: item.name, fields: [[3.5, item.name], [1, `уникальное оружие unique weapon ${item.how}`]], boost: 14 });
  for (const item of TROPHIES) docs.push({ ref: `trophy:${item.id}`, kind: 'guide', title: item.name, fields: [[3.5, item.name], [1, `трофей достижение trophy achievement ${item.hidden ? '' : item.how}`]], boost: 14 });
  for (const item of CHEATS) docs.push({ ref: `cheat:${item.id}`, kind: 'guide', title: item.name, fields: [[3.5, item.name], [1.5, `чит код cheat ${item.effect}`], [1, item.unlock]], boost: 14 });
  // Only the name and the spoiler-free line of a secret are searchable, never its steps or outcome.
  for (const item of EVENT_GUIDES) docs.push({ ref: `secret:${item.id}`, kind: 'guide', title: item.name, fields: [[3.5, item.name], [1, `секрет пасхалка тайное задание secret easter egg hidden mission ${item.intro}`]], boost: 13 });
  for (const item of GLITCHES) docs.push({ ref: `glitch:${item.id}`, kind: 'guide', title: item.name, fields: [[3.5, item.name], [1.5, `баг глитч bug glitch ${item.what}`]], boost: 14 });
  for (const tip of TIPS)
    docs.push({
      ref: `tip:${tip.id}`,
      kind: 'guide',
      title: tip.title,
      fields: [[3.5, tip.title], [1.5, `совет лайфхак подсказка как сделать tip trick ${TIP_CATS.find((item) => item.id === tip.cat)!.ru} ${tip.text}`], [1, tip.how]],
      boost: 13,
    });
  // A car with stat bars opens its own card; the class catalogue covers the rest.
  const rated = new Set(CAR_STATS.map((car) => car.name));
  for (const car of CAR_STATS)
    docs.push({
      ref: `car:${car.id}`,
      kind: 'guide',
      title: car.name,
      fields: [[3.5, car.name], [1, `транспорт машина характеристики где достать vehicle car stats ${CAR_CLASSES.find((item) => item.id === car.cls)!.ru}`]],
      boost: 13,
    });
  for (const group of VEHICLE_CLASSES)
    for (const line of group.list) {
      const name = line.split(' — ')[0]!;
      if (rated.has(name)) continue;
      docs.push({ ref: `vehicle:${group.id}:${name}`, kind: 'guide', title: name, fields: [[3.5, name], [1, `транспорт машина vehicle ${group.name}`]], boost: 10 });
    }
  for (const item of FASTEST) docs.push({ ref: `fast:${item.name}`, kind: 'guide', title: item.name, fields: [[3.5, `${item.name} ${item.make}`], [1, 'самая быстрая машина fastest car особая standout']], boost: 12 });
  return docs;
}
