import type { Trophy } from './types';

type Row = [name: string, grade: Trophy['grade'], g: number, group: Trophy['group'], how: string, flags?: string, note?: string];

/**
 * All 55 trophies and achievements. Names, grades and Gamerscore match in KeenGamer and
 * GamesRadar; conditions marked "?" are ones those guides themselves call unconfirmed.
 * Flags: h = hidden on the console, m = can be missed, ? = how to unlock is not confirmed.
 */
const ROWS: Row[] = [
  ['Vice Got a Price!', 'platinum', 0, 'misc', 'Получить все остальные трофеи. На Xbox это достижение на 0G.'],
  ['Just Like Paradise', 'bronze', 5, 'story', 'Пройти миссию Gone Fishing.', 'h'],
  ['Paradise Lost', 'bronze', 20, 'story', 'Завершить первую главу.', 'h'],
  ['T**s Ass Drug Money', 'bronze', 20, 'story', 'Завершить вторую главу.', 'h'],
  ['Vice City, Baby!', 'bronze', 20, 'story', 'Завершить третью главу.', 'h'],
  ['Top Of The World, Ma', 'bronze', 20, 'story', 'Завершить четвёртую главу.', 'h'],
  ['You Gotta Know When to Get Off', 'gold', 50, 'story', 'Пройти финальную миссию.', 'h'],
  ['Trust', 'bronze', 10, 'story', 'Пройти миссию Breakfast Run.', 'h'],
  ['Break the Bank', 'bronze', 25, 'story', 'Пройти миссию The Cartel Heist.', 'h'],
  ['Family Matters', 'bronze', 15, 'story', 'Пройти миссию Child’s Play.', 'h'],
  ['DWNFALL', 'bronze', 15, 'story', 'Пройти миссию Headliners.', 'h'],
  ['Hi-Jacked', 'bronze', 25, 'story', 'Пройти миссию VCIA Takedown.', 'h'],
  ['Snow Storm', 'bronze', 25, 'story', 'Пройти миссию Operation Savage Glory.', 'h'],
  ['A Long Road', 'gold', 100, 'misc', 'Достичь 100% по внутриигровому списку прогресса.'],
  ['Cunning Stunts', 'silver', 40, 'world', 'Выполнить 250 разных трюков.'],
  ['Master of None', 'bronze', 20, 'world', 'Попробовать по одному разу все девять видов занятий.'],
  ['The Shootist', 'silver', 40, 'world', 'Взять золото во всех 42 испытаниях на стрельбищах (Griffin и Rodgers Ranch).'],
  ['Top Fun', 'bronze', 15, 'world', 'Выиграть гонку дронов Top Fun на всех 14 точках.'],
  ['Earn Cash, Not Kudos', 'bronze', 20, 'world', 'Выиграть 20 разных гонок.'],
  ['Baited My Tackle', 'bronze', 10, 'world', 'Обойти Кэла в рыбацком состязании.'],
  ['Stick Fiddler', 'bronze', 10, 'world', 'Пройти любую аркадную игру.'],
  ['Road to Rehabilitation', 'bronze', 15, 'people', 'Пройти последнюю миссию Энди.'],
  ['This Was No Boat Accident', 'bronze', 15, 'people', 'Пройти последнюю миссию Кентона.'],
  ['The Lone Rider', 'bronze', 15, 'people', 'Пройти последнюю миссию Билли.'],
  ['Strangers & Freaks', 'silver', 30, 'people', 'Завершить восемь цепочек заданий незнакомцев.'],
  ['Supply & Demand', 'bronze', 20, 'people', 'Пройти последнюю миссию Рэнди.'],
  ['Spin On This!', 'bronze', 15, 'people', 'Пройти последнюю миссию Тайрона.'],
  ['Positive Mental Attitude', 'bronze', 10, 'world', 'Помедитировать во всех 18 местах Леониды.', 'm', 'Первая медитация с Люсией на балконе доступна только в первой главе, наутро после Down to Earth. Обязательна ли она для трофея, не подтверждено: лучше не пропускать.'],
  ['Fair Game', 'bronze', 15, 'people', 'Добыть уникальное животное для Брета.'],
  ['Don’t Touch My Deck', 'silver', 30, 'world', 'Собрать три полных набора коллекционных карточек.'],
  ['You WAiNKer!', 'silver', 30, 'world', 'Использовать приложение WAiNK в 100 местах.'],
  ['One Last Thing', 'bronze', 5, 'misc', 'Выполнить 50 испытаний.'],
  ['Hot Together', 'bronze', 20, 'crime', 'Вместе с напарником уйти от розыска в четыре звезды.'],
  ['Retail Therapy', 'bronze', 20, 'crime', 'Ограбить с напарником три магазина подряд, не сбрасывая розыск.'],
  ['Whip It Good', 'bronze', 20, 'world', 'Открыть 100 машин.'],
  ['Gunslinger', 'bronze', 10, 'crime', 'Уложить пятерых врагов за одно включение «Боевого фокуса».'],
  ['Catch Me If You Can', 'bronze', 10, 'crime', 'Угнать самолёт из аэропорта Vice City (VCIA).'],
  ['Challenging Tank', 'bronze', 10, 'crime', 'Выполнить испытание на танке Rhino.'],
  ['Sneakthief', 'bronze', 10, 'crime', 'Ограбить ювелирный магазин незамеченным.'],
  ['Maximum Withdrawal', 'silver', 40, 'crime', 'Ограбить пять банковских хранилищ и уйти.'],
  ['A Classic Blitz Play', 'bronze', 10, 'crime', 'Ограбить инкассаторский броневик и уйти.'],
  ['The Goodtime State', 'bronze', 20, 'world', 'Открыть всю карту Леониды.'],
  ['Pest Control', 'bronze', 20, 'crime', 'Ограбить по одной нелегальной точке у каждой из девяти банд.'],
  ['In The Beginning…', 'bronze', 5, 'misc', 'Выпить коктейль с видом на Ocean Beach.', '?', 'Точное место и условие срабатывания не подтверждены.'],
  ['Capital Offense', 'bronze', 5, 'misc', 'Выехать из автосалона, разбив витрину.', '?', 'Способ не подтверждён.'],
  ['Let’s Go Bowling', 'bronze', 5, 'crime', 'В боулинге банды Kolt & Associates забрать три ключевые ценности и уйти.'],
  ['Personal Best', 'bronze', 5, 'misc', 'По одному руководству: довести силу Джейсона и Люсии до максимума.', '?', 'Описание в игре иносказательное; условие названо только в одном источнике.'],
  ['Actions Speak Louder', 'bronze', 5, 'misc', 'Совершить 500 поступков, влияющих на криминальный профиль.'],
  ['Bad Luck, I Guess', 'bronze', 5, 'misc', 'В игре сказано: «получить второй шанс». Способ неизвестен.', 'h?'],
  ['The Truth Is Out There', 'bronze', 5, 'misc', 'В игре сказано: «разобраться, что сейчас произошло». Способ неизвестен.', 'h?'],
  ['Ten Pin', 'bronze', 5, 'crime', 'Сбить пешеходов ударом на ходу из машины.', '?', 'Способ не подтверждён.'],
  ['Dime on the Dollar', 'bronze', 20, 'crime', 'Отмыть через контакты меченые купюры на $250 000.'],
  ['Treat Yo Self', 'bronze', 15, 'misc', 'Потратить $100 000 в магазинах.'],
  ['Little Boxes', 'bronze', 15, 'misc', 'Купить все восемь гаражей.'],
  ['On the Spot', 'bronze', 15, 'misc', 'Зарегистрировать 10 машин в приложении Scooter Bros.'],
];

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const TROPHIES: Trophy[] = ROWS.map(([name, grade, g, group, how, flags = '', note]) => ({
  id: slug(name),
  name,
  grade,
  g,
  group,
  how,
  hidden: flags.includes('h') || undefined,
  missable: flags.includes('m') || undefined,
  conf: flags.includes('?') ? 'single' : 'multi',
  note,
}));

export const trophyKey = (id: string) => `trophy:${id}`;

export const TROPHY_GROUPS: { id: Trophy['group']; name: string }[] = [
  { id: 'story', name: 'Сюжет' },
  { id: 'crime', name: 'Ограбления и розыск' },
  { id: 'world', name: 'Занятия и исследование' },
  { id: 'people', name: 'Персонажи и незнакомцы' },
  { id: 'misc', name: 'Прочее' },
];

export const TROPHY_ROADMAP: string[] = [
  'Пройдите сюжет (60–80 часов), сохраняясь вручную в начале и конце каждой главы. В первой главе не пропустите медитацию на балконе.',
  'В свободной игре закройте список 100%: ограбления, коллекции, гонки, медали стрельбищ, дроны, трюки, испытания (около 100 часов).',
  'Доберите последние миссии Энди, Кентона, Билли, Рэнди и Тайрона, восемь цепочек незнакомцев, оставшиеся медитации и мелкие трофеи.',
];
