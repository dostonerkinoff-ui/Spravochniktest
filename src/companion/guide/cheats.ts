import type { Cheat, Confidence } from './types';

type Row = [cat: Cheat['cat'], name: string, effect: string, unlock: string, code: string, conf?: Confidence, note?: string];

const CAR = 'LURDL';
const FILTER = 'DDURRULL';

/**
 * All 61 cheats. Unlock conditions match in KeenGamer and GamesRadar. Inputs: 18 are published
 * by two or more outlets ("multi"); the rest come from GamesRadar alone ("single").
 */
const ROWS: Row[] = [
  ['player', '$250,000', 'Сразу даёт $250 000.', 'Пройти сюжет.', 'URDLULDR', 'multi'],
  ['player', 'Drunk', 'Герой и напарник пьянеют.', 'Потратить $2 500 на алкоголь.', 'ULRUULRULR'],
  ['player', 'Raise Heat Level', 'Повышает уровень внимания полиции по всей карте.', '25 раз уйти от розыска в три звезды.', 'LDRDUDU', 'multi'],
  ['player', 'Raise Wanted Level', 'Повышает уровень розыска.', '50 раз уйти от розыска в три звезды.', 'LDRDURU', 'multi'],
  ['player', 'Unlimited Focus', '«Фокус» не заканчивается.', 'Пройти сюжет.', 'DUUDUDUDUR', 'multi'],
  ['player', 'No Fall Damage', 'Нет урона от падения.', '20 раз пережить свободное падение с 40 футов.', 'DUUUUUUUD'],
  ['player', 'Parachute', 'Добавляет парашют в снаряжение.', '50 прыжков с парашютом или бейс-прыжков с высоты от 300 футов.', 'RULURULUR'],
  ['player', 'Body Armor', 'Добавляет бронежилет.', 'Провести 100 тренировок.', 'DULUUUUUDD', 'multi'],
  ['player', 'Repair Vehicle', 'Полностью чинит текущий транспорт.', 'Занять первое место в 10 гонках на Gellhorn Raceway, Thrillbilly Mud Club и Boone Speedway.', 'RDDRDRRD'],
  ['player', 'Unlimited Nitrous', 'Закись азота и топливо не кончаются.', 'Выполнить 50 трюковых прыжков.', 'RDDRDRRL'],

  ['combat', 'Max Ammo', 'Пополняет все патроны до максимума.', '25 медалей не ниже бронзы на стрельбищах.', 'DURDLLUUDL', 'multi'],
  ['combat', 'Infinite Ammo', 'Патроны не кончаются.', '25 медалей не ниже серебра на стрельбищах.', 'DURDLLUDDD', 'multi'],
  ['combat', 'No Reload', 'Перезарядка не нужна.', '25 золотых медалей на стрельбищах.', 'DURDLLUDDU', 'multi'],
  ['combat', 'All Explosive Weapons', 'Выдаёт всю взрывчатку с полным боезапасом.', 'Бросить 100 гранат.', 'RULURULUL'],
  ['combat', 'Incendiary Ammo', 'Все патроны зажигательные.', 'Поджечь 100 врагов.', 'DURDLDURDD'],
  ['combat', 'Exploding Bottles', 'Бутылки взрываются при повреждении.', 'Бросить 100 коктейлей Молотова.', 'DULLRDDUL'],
  ['combat', 'Explosive Shotgun', 'Выдаёт Mason & Keen Shortstraw с разрывными патронами.', 'Поразить взрывом 100 врагов.', 'DURDLDURDL'],
  ['combat', 'Hauners H-AT', 'Выдаёт гранатомёт Hauners H-AT.', 'Взорвать 100 машин.', 'RULURULUU'],
  ['combat', 'Attack Force', 'Пули и удары отбрасывают цель.', 'Пройти сюжет.', 'DULLRDDUD', 'multi'],
  ['combat', 'Exploding Balls', 'Спортивные мячи взрываются при ударе.', 'Поразить взрывом 20 врагов.', 'DULLRDDUR', 'multi'],
  ['combat', 'Vehicle Force', 'Столкновения на транспорте отбрасывают цель.', 'Сбить 25 врагов транспортом (прохожие тоже считаются).', 'DULLRDLUD', 'multi'],

  ['world', 'Move Time Forward', 'Переводит время суток вперёд.', 'Найти 10 коллекционных часов.', 'DRUDRUU'],
  ['world', 'Pause Time of Day', 'Останавливает время суток.', 'Найти 20 коллекционных часов.', 'DRUDRUL'],
  ['world', 'Cycle Weather', 'Переключает погоду.', 'Пройти сюжет. По одному изданию: открыть всю карту.', 'DRUDRUR', 'disputed', 'Комбинация совпадает во всех источниках, расходится только условие открытия.'],

  ['vehicle', 'Interstate Ambulance', 'Машина скорой помощи.', 'Открыть её в меню прогресса.', `${CAR}RRR`],
  ['vehicle', 'MTL Pumper', 'Пожарная машина.', 'Открыть её в меню прогресса.', `${CAR}RRU`, 'multi'],
  ['vehicle', 'HVY Bulldozer', 'Бульдозер.', 'Открыть его в меню прогресса.', `${CAR}RRD`, 'multi'],
  ['vehicle', 'Vapid Stanier G2 Taxi', 'Такси.', 'Выполнить 5 спортивных испытаний.', `${CAR}RRL`],
  ['vehicle', 'Brimstone Golfer', 'Гольф-кар.', 'Выполнить все спортивные испытания.', `${CAR}RUD`],
  ['vehicle', 'Speeder 700 GT', 'Катер.', 'Выполнить 5 боевых испытаний.', `${CAR}DUU`],
  ['vehicle', 'Bravado Banshee', 'Спорткар.', 'Выполнить все боевые испытания.', `${CAR}RUL`],
  ['vehicle', 'Maibatsu Sanchez', 'Кроссовый мотоцикл.', 'Выполнить 5 криминальных испытаний.', `${CAR}LRU`],
  ['vehicle', 'Western Zombie Bobber', 'Чоппер.', 'Выполнить все криминальные испытания.', `${CAR}LUD`],
  ['vehicle', 'Nagasaki Sea Sparrow', 'Вертолёт-амфибия.', 'Выполнить 5 испытаний на исследование.', `${CAR}UUR`],
  ['vehicle', 'Nagasaki Carbon RS', 'Спортбайк.', 'Выполнить все испытания на исследование.', `${CAR}LUU`],
  ['vehicle', 'Tuff BMX', 'Велосипед BMX.', 'Выполнить 5 фитнес-испытаний.', `${CAR}LUR`],
  ['vehicle', '’65 Vapid Dominator', 'Классический маслкар.', 'Выполнить все фитнес-испытания.', `${CAR}RLR`],
  ['vehicle', 'Maibatsu Boomazoom', 'Электроскутер для пожилых.', 'Выполнить 5 испытаний на покупки.', `${CAR}LUL`, 'multi'],
  ['vehicle', 'Truffade Thrax', 'Гиперкар.', 'Выполнить все испытания на покупки.', `${CAR}RUU`],
  ['vehicle', 'Airboat 09', 'Аэролодка.', 'Выполнить 5 испытаний на выживание.', `${CAR}DUR`],
  ['vehicle', 'Hauners Rhino Tank', 'Танк.', 'Выполнить все испытания на выживание.', `${CAR}RLU`],
  ['vehicle', 'Lapwing Mallard', 'Пилотажный самолёт.', 'Выполнить 5 транспортных испытаний.', `${CAR}UUU`],
  ['vehicle', 'Progen Emerus', 'Суперкар.', 'Выполнить все транспортные испытания.', `${CAR}RUR`],
  ['vehicle', 'Hauners P-996 Lazer', 'Истребитель.', 'Выполнить все испытания.', `${CAR}UUD`],
  ['vehicle', 'Inflatable Flamingo', 'Надувной фламинго.', 'Уничтожить 50 кокаиновых фламинго.', `${CAR}DUD`],

  ['filter', 'Golden Hour', 'Золотистый фильтр и широкий кадр.', 'Четыре часа держаться за руки.', `${FILTER}UU`],
  ['filter', 'Powdered Sugar', 'Мир становится белым с блёстками.', 'Просканировать весь космический мусор приложением WAiNK.', `${FILTER}UR`],
  ['filter', 'Pinhole', 'Эффект камеры-обскуры.', 'Зачистить 25 точек банд с напарником.', `${FILTER}UD`],
  ['filter', 'Neon Jungle', 'Неоновая подсветка.', 'Открыть все 16 машин набора Girlypop.', `${FILTER}UL`],
  ['filter', 'Yesteryear', 'Чёрно-белый экран старого телевизора.', 'Открыть машину Ridgeway.', `${FILTER}RU`],
  ['filter', 'Cataclysm', 'Мир затянут мутным дымом.', 'Открыть Martha’s Vamos в меню прогресса.', `${FILTER}RR`, 'multi'],
  ['filter', 'Videotape', 'Эффект видеокассеты.', 'Провести 50 занятий с напарником.', `${FILTER}RD`],
  ['filter', 'Dark Mirror', 'Мир перевёрнут и затемнён.', 'Заработать $500 000 на продаже машин.', `${FILTER}RL`],
  ['filter', 'Migraine', 'Размытое искажённое изображение.', 'Шесть минут продержаться с шестью звёздами розыска.', `${FILTER}DU`],
  ['filter', 'Dollhouse', 'Яркие цвета и узкий кадр.', 'Провести восемь часов с напарником.', `${FILTER}DR`, 'multi'],
  ['filter', 'Bubblegum', 'Фиолетово-жёлтый мир с блёстками.', 'Найти все 24 карточки набора Vice City Flamingos.', `${FILTER}DD`],
  ['filter', 'Fast Forward', 'Смазанное движение, быстрые облака.', 'Провести 50 медитаций.', `${FILTER}DL`],
  ['filter', 'Fisheye', 'Объектив «рыбий глаз».', 'Поймать 100 рыб.', `${FILTER}LU`],
  ['filter', 'Faded Glory', 'Экран цветного лампового телевизора.', 'Ограбить 50 магазинов с напарником.', `${FILTER}LR`, 'multi'],
  ['filter', 'Pixel Art', 'Пиксельная картинка.', 'Заработать $250 000 на продаже коллекционных предметов.', `${FILTER}LD`],
  ['filter', 'Hellscape', 'Красно-оранжевый мир с маревом.', 'Угнать 100 полицейских машин.', `${FILTER}LL`],
];

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const CHEATS: Cheat[] = ROWS.map(([cat, name, effect, unlock, code, conf = 'single', note]) => ({ id: slug(name), cat, name, effect, unlock, code, conf, note }));

export const cheatKey = (id: string) => `cheat:${id}`;

export const CHEAT_CATS: { id: Cheat['cat']; name: string }[] = [
  { id: 'player', name: 'Игрок' },
  { id: 'combat', name: 'Бой' },
  { id: 'vehicle', name: 'Транспорт' },
  { id: 'world', name: 'Время и погода' },
  { id: 'filter', name: 'Фильтры экрана' },
];

/** How cheats are entered and what they cost. Stated the same way by three outlets. */
export const CHEAT_RULES: string[] = [
  'Читы появляются в меню прогресса после финальной миссии. Каждый нужно сначала открыть, иначе комбинация не сработает.',
  'В свободной игре нажмите «вверх» на крестовине, чтобы достать телефон, зажмите {hold} и введите комбинацию крестовиной.',
  'Пока чит активен, трофеи и достижения отключены до конца сеанса, сохранение заблокировано.',
];

export const CHEAT_HOLD = { ps5: 'L1 и R1', xbox: 'LB и RB' };
