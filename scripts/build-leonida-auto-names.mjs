// Gives a Russian name to every point of the base that the hand-made list does not cover.
// Usage: node scripts/build-leonida-auto-names.mjs
//
// The hand-made list (data/sources/translations/leonida-names.ru.json) translates the generic
// part of a name. What is left are proper names: businesses, bridges, vehicles, weapons, bus
// stops. For those this script writes a Russian line by fixed rules, never by guessing:
//   1. a known ending is translated and moved to the front ("Ambrosia Police Department" →
//      "Полицейский участок Амброзия", "Delamore Bridge" → "Мост Delamore");
//   2. otherwise the kind of object is put in front ("Журнал: Dazzle");
//   3. a district after a dash is written in Russian ("247 - Bayside" → "…, Бейсайд").
// Brands, car models and weapon names stay in Latin letters, as the game shows them.
// The result is data/sources/translations/leonida-names.auto.ru.json; hand-made pairs win.
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = async (path) => JSON.parse(await readFile(join(root, path), 'utf8'));
// The app has no point base of its own yet; without it and a hand-made list there is nothing to name.
for (const path of ['public/data/leonida/points.v1.json', 'data/sources/translations/leonida-names.ru.json']) {
  if (!existsSync(join(root, path))) {
    console.log(`No ${path}: nothing to build.`);
    process.exit(0);
  }
}
const points = await read('public/data/leonida/points.v1.json');
const manual = await read('data/sources/translations/leonida-names.ru.json');
const PLACES = await read('src/companion/geo/names-ru.json');
const outPath = join(root, 'data/sources/translations/leonida-names.auto.ru.json');

/** The kind of object, in front of a name that has no translatable part. */
const KIND = {
  'rare-animal': 'Редкое животное',
  'legendary-animal': 'Легендарное животное',
  'kitty-litter-lab': 'Лаборатория',
  'wyman-car': 'Машина Уаймана',
  'keypad-door': 'Дверь с кодом',
  'ahol-street-art': 'Стрит-арт Ahol',
  'stunt-jump': 'Трюковый прыжок',
  'gun-store': 'Оружейный магазин',
  'jewelry-store': 'Ювелирный',
  'pawn-shop': 'Ломбард',
  'tattoo-magazine': 'Тату-журнал',
  reading: 'Издание',
  contact: 'Контакт',
  treasure: 'Сокровище',
  meteorite: 'Метеорит',
  'waink-noflusher': 'WAiNK, тег No Flusher',
  'waink-peewee': 'WAiNK, билборд Peewees',
  fishing: 'Рыбалка',
  meditation: 'Медитация',
  'pool-table': 'Бильярд',
  'bus-stop': 'Остановка',
  'standout-vehicle': 'Особый транспорт',
  'vehicle-spawn': 'Транспорт',
  'vehicle-request': 'Заказ на транспорт',
  'unique-weapon': 'Уникальное оружие',
  'weapon-spawn': 'Оружие',
  bar: 'Бар',
  'cafe-takeout': 'Кафе',
  'street-food': 'Уличная еда',
  'convenience-store': 'Магазин',
  'gas-station': 'Заправка',
  'drone-race': 'Гонка дронов',
  landmark: 'Место',
  'food-and-drink': 'Закусочная',
  'smash-n-grab': 'Ломбард или ювелирный',
  race: 'Гонка',
  'race-challenge': 'Заезд на время',
  magazine: 'Журнал',
  'ammu-nation': 'Оружейный магазин',
  'clothing-souvenir': 'Сувениры',
  'under-the-bridge': 'Под мостом',
  'gang-operation': 'Точка банды',
  'gang-compound': 'База банды',
  'pay-n-spray': 'Покраска и регистрация',
  haircut: 'Парикмахерская',
  bank: 'Банк',
  'waink-landmark': 'WAiNK, достопримечательность',
  'waink-curiosity': 'WAiNK, диковина',
  'waink-sculpture': 'WAiNK, скульптура',
  'police-station': 'Полиция',
  'fire-station': 'Пожарная часть',
  electronics: 'Электроника',
  footwear: 'Обувь',
  clothing: 'Одежда',
  'clothing-sportswear': 'Спортивная одежда',
  'clothing-formal': 'Нарядная одежда',
  'clothing-thrift': 'Секонд-хенд',
  'shooting-range': 'Тир',
  'vehicle-mod-shop': 'Тюнинг-ателье',
  underwater: 'Под водой',
  'liquor-store': 'Алкомаркет',
  fence: 'Скупщик',
  'city-town': 'Город',
  'random-event': 'Событие',
  tattoo: 'Тату-салон',
  gym: 'Спортзал',
  shipwreck: 'Затонувший корабль',
  playlist: 'Плейлист',
  'car-wash': 'Автомойка',
  'luxury-watch': 'Часы',
  nightclub: 'Ночной клуб',
  garage: 'Гараж',
  'vehicle-rental': 'Прокат',
  comics: 'Комикс',
  safehouse: 'Убежище',
  'payday-loan': 'Микрозаймы',
  golf: 'Гольф',
  'mini-golf': 'Мини-гольф',
  'public-transport': 'Станция',
  hospital: 'Больница',
  'easter-egg': 'Пасхалка',
  marina: 'Марина',
  ferry: 'Паром',
  arcade: 'Игровой автомат',
  'style-magazine': 'Журнал стиля',
  'hidden-package': 'Тайник',
  airport: 'Аэропорт',
  pool: 'Бассейн',
  'ev-charger': 'Зарядка',
  'phone-store': 'Телефоны',
};

/** Endings that say what a place is: translated and moved to the front. Longest first. */
const ENDINGS = [
  ['Police Department', 'Полицейский участок'],
  ['Police Station', 'Полицейский участок'],
  ['Fire Rescue Station', 'Пожарная часть'],
  ['Fire Rescue Dept', 'Пожарная часть'],
  ['Fire Department', 'Пожарная часть'],
  ['Fire Station', 'Пожарная часть'],
  ['Fire Dept', 'Пожарная часть'],
  ['Coffee House', 'Кофейня'],
  ['Auto Shop', 'Автомастерская'],
  ['Medical Center', 'Медицинский центр'],
  ['Medical Offices', 'Медицинские кабинеты'],
  ['Train Station', 'Вокзал'],
  ['Metromover Station', 'Станция метромувера'],
  ['Ferry Terminal', 'Паромный терминал'],
  ['International Airport', 'Международный аэропорт'],
  ['Railroad Bridge', 'Железнодорожный мост'],
  ['Footbridge', 'Пешеходный мост'],
  ['Bridge', 'Мост'],
  ['Overpass', 'Эстакада'],
  ['Helipad', 'Вертолётная площадка'],
  ['Outdoor Gym', 'Уличный спортзал'],
  ['Gym', 'Спортзал'],
  ['Fitness', 'Фитнес-клуб'],
  ['Hair Salon', 'Парикмахерская'],
  ['Barber Shop', 'Барбершоп'],
  ['Tattoos', 'Тату-салон'],
  ['Tattoo', 'Тату-салон'],
  ['Pawn Shop', 'Ломбард'],
  ['Pawn', 'Ломбард'],
  ['Jewelers', 'Ювелирный магазин'],
  ['Gun Supply', 'Оружейный магазин'],
  ['Liquors', 'Алкомаркет'],
  ['Liquor', 'Алкомаркет'],
  ['Gift Shop', 'Сувенирная лавка'],
  ['Souvenirs', 'Сувениры'],
  ['Thrift Store', 'Секонд-хенд'],
  ['Car Wash', 'Автомойка'],
  ['Marina Club', 'Яхт-клуб'],
  ['Golf Club', 'Гольф-клуб'],
  ['Country Club', 'Загородный клуб'],
  ['Adventure Golf', 'Мини-гольф'],
  ['Concert Hall', 'Концертный зал'],
  ['Stadium', 'Стадион'],
  ['Rentals', 'Прокат'],
  ['Rental', 'Прокат'],
  ['Range', 'Стрельбище'],
  ['Station', 'Станция'],
  ['Cafe', 'Кафе'],
  ['Coffee', 'Кофейня'],
  ['Bar', 'Бар'],
];

/** Words that say where inside a building a bar is. */
const WHERE = { Rooftop: 'на крыше', Poolside: 'у бассейна', Pool: 'у бассейна', Indoor: 'в зале', Outdoor: 'на улице', Balcony: 'на балконе', Lobby: 'в лобби', Beach: 'на пляже', Terrace: 'на террасе' };

const hasCyrillic = (text) => /[А-Яа-яЁё]/.test(text);
const place = (text) => PLACES[text] ?? null;

/** "Ocean Beach 2" → "Оушен-Бич 2"; an unknown area stays as written. */
function area(text) {
  const match = /^(.*?)(?:\s+(#?\d+|[A-Z]))?$/.exec(text.trim());
  const [, name, mark] = match;
  const known = place(name);
  return `${known ?? name}${mark ? ` ${mark}` : ''}`;
}

function rename(title, kind) {
  // A district or a variant after a dash.
  const dash = title.split(' - ');
  const head = dash[0].trim();
  const tail = dash.length > 1 ? `, ${dash.slice(1).map(area).join(', ')}` : '';

  // The whole name is a place with a Russian spelling.
  if (place(head) && kind !== 'bus-stop') return `${place(head)}${tail}`;

  // A bracket at the end is kept as it is; the hand-made list covers brackets worth translating.
  const bracket = /^(.*?)(\s*\([^)]*\))$/.exec(head);
  const core = bracket ? bracket[1].trim() : head;
  const note = bracket ? bracket[2] : '';

  if (!['standout-vehicle', 'vehicle-spawn', 'vehicle-request', 'unique-weapon', 'weapon-spawn', 'bus-stop', 'magazine', 'comics', 'playlist', 'random-event', 'easter-egg', 'arcade'].includes(kind)) {
    for (const [ending, russian] of ENDINGS) {
      if (core === ending) return `${russian}${note}${tail}`;
      if (!core.endsWith(` ${ending}`)) continue;
      let rest = core.slice(0, -ending.length - 1).trim();
      // "Acai Dreams Rooftop Pool Bar": the place inside the building goes after the name.
      const where = [];
      for (;;) {
        const word = rest.split(' ').at(-1);
        if (!WHERE[word] || rest.split(' ').length < 2) break;
        if (!where.includes(WHERE[word])) where.unshift(WHERE[word]);
        rest = rest.split(' ').slice(0, -1).join(' ');
      }
      const name = place(rest) ?? rest;
      return `${russian} ${name}${where.length ? `, ${where.join(' ')}` : ''}${note}${tail}`;
    }
  }
  // Every card set is named the same way: the set is the category, the name is the card.
  const noun = KIND[kind] ?? (kind.startsWith('card-') ? 'Карточка' : undefined);
  if (!noun) return null;
  return `${noun}: ${core}${note}${tail}`;
}

const categories = points.categories.map((item) => (typeof item === 'string' ? item : item.id));
const done = new Set(manual.pairs.map(([english]) => english));
const pairs = new Map();
const skipped = [];
for (const point of points.points) {
  const title = point[1];
  if (done.has(title) || pairs.has(title)) continue;
  const text = rename(title, categories[point[2]]);
  if (!text || text === title || !hasCyrillic(text)) {
    skipped.push(`${categories[point[2]]}: ${title}`);
    continue;
  }
  pairs.set(title, text);
}
if (skipped.length) {
  console.error(skipped.join('\n'));
  throw new Error(`${skipped.length} name(s) got no Russian line.`);
}

const output = {
  schema: 'leonida-name-translations',
  version: 1,
  from: 'en',
  to: 'ru',
  translatedBy: 'scripts/build-leonida-auto-names.mjs (fixed rules)',
  date: manual.date,
  note:
    'Russian lines for proper names the hand-made list leaves unchanged. A known ending is translated and moved to the front; otherwise the kind of object is put in front. Brands, car models and weapon names stay in Latin letters. Regenerate with the script; do not edit by hand.',
  pairs: [...pairs.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
};
await writeFile(outPath, `${JSON.stringify(output, null, 1)}\n`);
console.log(`Wrote ${pairs.size} rule-made Russian names; ${done.size} hand-made pairs were left alone.`);
