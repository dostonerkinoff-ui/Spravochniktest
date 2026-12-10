import type { Confidence, UniqueWeapon, Weapon, WeaponClass } from './types';

type Row = [name: string, cls: WeaponClass, sub: string, dmg: number, acc: number, hnd: number, rng: number, mag: number, price: number | null, where: string, note?: string];

const STD = 'Обычные и охотничьи оружейные';
const BASE = 'Обычные оружейные';
const EXP = 'Только магазины с расширенным ассортиментом';
const EXH = 'Расширенный ассортимент и охотничьи';

/**
 * 53 guns. The five stat bars are the in-game values as published by EverGamer (which
 * reconciles IGN and GTABase) and, independently, by Mobalytics; the two agree.
 */
const ROWS: Row[] = [
  ['Scorpio Nipper .38', 'pistol', 'Компактный', 2.8, 3.0, 9.0, 3.0, 8, 550, BASE],
  ['Girardi ES9', 'pistol', 'Армейский', 4.2, 5.2, 8.4, 4.4, 15, 700, STD, 'Стартовый пистолет Джейсона.'],
  ['Klose K17', 'pistol', 'Служебный', 4.0, 4.2, 8.5, 3.8, 17, 975, STD],
  ['Duke 1922', 'pistol', 'Тяжёлый', 5.5, 4.8, 8.0, 4.6, 8, 1050, STD],
  ['Girardi ES18', 'pistol', 'С отсечкой очереди', 4.2, 4.4, 8.2, 4.8, 30, 1550, EXP],
  ['Klose K17 MCD', 'pistol', 'Автоматический', 4.0, 3.2, 8.0, 4.2, 24, 1700, EXP],
  ['Schlamm DRX', 'pistol', 'Тактический', 4.0, 4.2, 8.2, 4.2, 17, 2100, STD],
  ['Fairview Kalinga .50', 'pistol', 'Калибр .50', 7.0, 4.0, 7.8, 5.0, 7, 3100, EXP],

  ['Wortham WCR1', 'revolver', 'Компактный', 2.2, 3.8, 9.0, 4.5, 5, 600, BASE],
  ['Hawk & Little .38', 'revolver', 'Двойного действия', 2.5, 5.0, 8.6, 4.5, 6, 1075, BASE],
  ['Duke Mustang .357', 'revolver', 'Магнум', 5.7, 4.5, 8.0, 5.5, 6, 1800, STD],
  ['Scorpio Akulus', 'revolver', 'Тяжёлый', 7.0, 4.2, 7.6, 6.0, 6, 3000, EXH],
  ['Hawk & Little Morgan', 'revolver', 'Магнум', 5.7, 5.4, 7.8, 6.0, 6, null, STD, 'Только для владельцев Ultimate Edition.'],

  ['Wortham W-10', 'smg', 'Микро', 4.2, 3.2, 7.5, 3.5, 20, 825, BASE],
  ['Zhang Wu Type 9', 'smg', 'Пистолет-пулемёт', 4.2, 3.8, 7.8, 3.5, 10, 1100, BASE],
  ['BZI Vatra', 'smg', 'Тяжёлый', 4.2, 3.8, 6.5, 4.0, 20, 1200, BASE],
  ['Deever Tech DSG', 'smg', 'Тактический', 4.2, 4.2, 6.9, 4.0, 30, 1350, BASE],
  ['Schlamm DW-9', 'smg', 'Боевой', 4.2, 4.5, 6.8, 4.0, 30, 1750, BASE],
  ['Vom Feuer VF5', 'smg', 'Армейский', 4.2, 5.0, 6.7, 4.5, 30, 2325, BASE],
  ['Vom Feuer VF5C', 'smg', 'Армейский компактный', 4.2, 5.0, 6.9, 4.0, 30, 2600, EXP],
  ['AdB PD-90', 'smg', 'Штурмовой', 4.2, 4.8, 6.6, 4.2, 30, 3350, EXP],

  ['Fortune & Son Moreland 850', 'shotgun', 'Помповый', 7.5, 4.2, 5.6, 2.5, 5, 700, STD, 'В миссии Gear Up продаётся со скидкой.'],
  ['Fortune & Son Gorse 425', 'shotgun', 'Короткий', 7.5, 3.8, 6.2, 2.0, 5, 850, BASE],
  ['Shrewsbury Drifter', 'shotgun', 'Двустволка', 8.0, 4.1, 5.0, 2.5, 2, 1150, STD],
  ['Shrewsbury Hobo', 'shotgun', 'Обрез двустволки', 8.0, 3.6, 6.4, 2.0, 2, 1325, BASE],
  ['Mason & Keen Longshot', 'shotgun', 'Спортивный', 8.0, 4.1, 5.0, 2.5, 2, 1425, STD],
  ['Mason & Keen Shortstraw', 'shotgun', 'Спортивный обрез', 8.0, 3.6, 6.4, 2.0, 2, 1625, BASE],
  ['Girardi AZ1200', 'shotgun', 'Полуавтомат', 7.4, 4.5, 5.8, 2.5, 5, 2300, STD],
  ['Girardi Verro', 'shotgun', 'Короткий полуавтомат', 7.4, 3.9, 6.5, 2.0, 5, 2700, BASE],
  ['Girardi Super400', 'shotgun', 'Тяжёлый', 7.4, 4.2, 5.3, 2.5, 7, 2825, BASE],
  ['Kozlov KVGA-12', 'shotgun', 'Автоматический', 7.2, 4.5, 5.1, 2.5, 8, 3650, EXP],
  ['Goodwin Comshot 12', 'shotgun', 'Боевой', 7.7, 4.2, 4.0, 2.5, 7, 3825, EXP],

  ['Kozlov KZ-59', 'assault', 'Автомат', 5.4, 5.2, 5.2, 6.5, 30, 1250, BASE],
  ['Duke 556', 'assault', 'Карабин', 5.0, 6.0, 5.8, 6.2, 30, 1450, STD],
  ['Kozlov Hind', 'assault', 'Компактный', 5.4, 4.5, 6.1, 4.5, 30, 1700, BASE],
  ['Hillinger Heathen', 'assault', 'Булл-пап', 5.0, 6.2, 5.8, 6.2, 30, 2450, EXP],
  ['AdB FRA', 'assault', 'Боевая винтовка', 5.8, 5.0, 5.3, 6.9, 20, 2900, BASE],
  ['Vom Feuer VF-G1', 'assault', 'Специальный', 5.0, 6.2, 5.8, 6.5, 30, 3700, EXP],

  ['Hawk & Little Mediator', 'tactical', 'Тактическая', 4.8, 7.8, 5.6, 7.0, 17, 900, STD, 'В миссии Gear Up продаётся со скидкой.'],
  ['Wortham W-14', 'tactical', 'Боевая', 5.8, 7.5, 5.2, 7.2, 20, 1400, BASE],
  ['Hillinger M306', 'tactical', 'Марксманская', 6.2, 7.5, 4.8, 7.5, 20, 2375, EXH],
  ['Hillinger M306 TMR', 'tactical', 'Марксманская элитная', 6.2, 7.8, 5.5, 7.5, 20, 2550, EXP, 'По одному изданию открывается за золотые медали на стрельбищах.'],
  ['Wortham W-22', 'tactical', 'Мелкокалиберная', 1.5, 8.0, 5.8, 7.0, 15, null, 'Только охотничьи магазины', 'Выдаётся за охотничьи задания Брета Фогеля за Джейсона.'],

  ['Fortune & Son Laird 350', 'sniper', 'Спортивная', 6.5, 8.0, 4.5, 7.5, 5, 950, STD],
  ['Shrewsbury SM-69', 'sniper', 'Охотничья', 6.8, 7.6, 4.0, 7.5, 5, 1850, EXH],
  ['Shrewsbury SMS-01', 'sniper', 'Продвинутая', 6.8, 8.6, 3.3, 8.4, 5, 2150, EXH, 'По одному изданию открывается после девятого охотничьего задания Брета.'],
  ['Fairview FF-SR', 'sniper', 'Боевая', 8.0, 7.5, 3.8, 7.5, 10, 2950, EXP],
  ['Fairview FF-50', 'sniper', 'Тяжёлая', 8.5, 7.0, 3.5, 7.5, 5, 3975, EXP],

  ['AdB M350', 'mg', 'Боевой', 6.5, 3.0, 3.2, 6.2, 100, 10000, EXP],
  ['Goodwin LMG 6', 'mg', 'Штурмовой', 6.8, 2.8, 2.8, 6.5, 100, 15250, EXP, 'Цена названа только в одном источнике.'],

  ['Hillinger Boomer', 'launcher', 'Компактный гранатомёт', 9.2, 5.0, 6.0, 4.0, 1, 12000, EXP],
  ['Deever Tech GLR40', 'launcher', 'Револьверный гранатомёт', 9.2, 6.0, 5.0, 4.0, 6, 15500, 'Расширенный ассортимент; бесплатно лежит в гараже мотеля Sunrise в Tequesta', 'Источники расходятся: одни называют цену, другие пишут, что его можно только найти.'],
  ['Hauners H-AT', 'launcher', 'Ракетный', 9.6, 4.5, 3.0, 8.0, 1, 16000, 'Расширенный ассортимент; подземный арсенал у стрельбища Griffin в Balsero'],
];

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const WEAPONS: Weapon[] = ROWS.map(([name, cls, sub, dmg, acc, hnd, rng, mag, price, where, note]) => ({ id: slug(name), name, cls, sub, dmg, acc, hnd, rng, mag, price, where, note }));

export const WEAPON_CLASSES: { id: WeaponClass; name: string }[] = [
  { id: 'pistol', name: 'Пистолеты' },
  { id: 'revolver', name: 'Револьверы' },
  { id: 'smg', name: 'Пистолеты-пулемёты' },
  { id: 'shotgun', name: 'Дробовики' },
  { id: 'assault', name: 'Автоматы' },
  { id: 'tactical', name: 'Тактические винтовки' },
  { id: 'sniper', name: 'Снайперские винтовки' },
  { id: 'mg', name: 'Пулемёты' },
  { id: 'launcher', name: 'Гранатомёты' },
];

/** Melee and throwables: prices where two lists agree, otherwise how to get them. */
export const OTHER_WEAPONS: { name: string; kind: string; how: string }[] = [
  { name: 'Brass Knuckles', kind: 'Ближний бой', how: '$95 в оружейных' },
  { name: 'Baton', kind: 'Ближний бой', how: '$160 в оружейных (один источник)' },
  { name: 'Switchblade', kind: 'Ближний бой', how: '$290 в оружейных' },
  { name: 'Bushcraft, EDC, Survival, Diving, Hunting, Combat Knife', kind: 'Ножи', how: 'От $230 до $315 в оружейных (один источник). Hunting Knife называют два издания, цена не опубликована' },
  { name: 'Baseball Bat', kind: 'Ближний бой', how: 'Лежит у перил пляжной террасы на Key Lento' },
  { name: 'Golf Club', kind: 'Ближний бой', how: 'Под крыльцом дома с площадкой для гольфа на Key Lento' },
  { name: 'Wrench, Hammer', kind: 'Ближний бой', how: 'Подбираются в мире: мастерские, ящики с инструментом' },
  { name: 'Frag Grenade', kind: 'Метательное', how: '$140 в оружейных' },
  { name: 'Sticky Bomb', kind: 'Метательное', how: '$185 в оружейных' },
  { name: 'Molotov, Flash Grenade', kind: 'Метательное', how: 'В оружейных, раздел взрывчатки; цены не опубликованы' },
];

export const GUN_STORES: string[] = [
  'Расширенный ассортимент: Big Shots (Hamlet), Woodhatch (Capri), Phil’s Ammu-Nation (Southside), Black Eagle (Balsero), Iron & Oak (Stockyard), Prestige Firearms (Ocean Beach).',
  'Охотничьи: Rusty Willis Jr. Hunting Supplies (округ Lummox) и Richardson Hunting Supplies.',
  'Стрельбища с магазином: Griffin Shooting Range (Balsero) и Rodgers Ranch (у Port Gellhorn).',
];

type URow = [name: string, cls: UniqueWeapon['cls'], kind: UniqueWeapon['kind'], how: string, conf?: Confidence];

/**
 * Unique variants. KeenGamer is the only outlet that lists them all, so most are "single";
 * the few confirmed by another guide are "multi". Variants without a known location are left out.
 */
const UNIQUE_ROWS: URow[] = [
  ['Assassin Nipper .38', 'pistol', 'find', 'Люк в полу разбитого катера на юго-востоке Permit Keys, после головоломки со шпионской лодкой'],
  ['Low Point Nipper .38', 'pistol', 'find', 'Крыша конторы микрозаймов в Little Cuba, у кондиционеров; с третьей главы'],
  ['Mahi Nipper .38', 'pistol', 'buy', 'Chuck’s Tackle & Shot, Key Lento, $1 160, после Gear Up'],
  ['Turnt Nipper .38', 'pistol', 'find', 'Разбившийся паратрайк на дереве, север Bobcat Bight'],
  ['Zodiac Nipper .38', 'pistol', 'operation', 'Нелегальная точка Ocean Beach Lab'],
  ['Duval Signature ES9', 'pistol', 'edition', 'Оружейный шкафчик Джейсона, Ultimate Edition'],
  ['Quarter Mile ES9', 'pistol', 'find', 'Chatfield Storage & Logistics, Waxman Island'],
  ['Sand Storm ES9', 'pistol', 'buy', 'Big Shots, Hamlet, $1 470'],
  ['The Guardian ES18', 'pistol', 'operation', 'Нелегальная точка Saber Shipping Yard, Little Cuba'],
  ['Caminos Signature K17', 'pistol', 'edition', 'Оружейный шкафчик Люсии, Ultimate Edition'],
  ['PTT Youngin$ K17', 'pistol', 'operation', 'Нелегальная точка Kamar Devon Community Center, Southside'],
  ['San4San K17', 'pistol', 'find', 'Студия Sound4Sound, Stockyard'],
  ['Nite Raptor K17', 'pistol', 'buy', 'Black Eagle, Balsero, $2 050'],
  ['Stoner K17 MCD', 'pistol', 'find', 'Тумбочка в номере 115 мотеля Big Day, севернее Ambrosia'],
  ['The Patriarch DRX', 'pistol', 'find', 'Под водой у затонувшей машины, юго-запад водохранилища Kalaga'],
  ['Rogue Alpha DRX', 'pistol', 'buy', 'Quickscope, Downtown Vice City, $4 410'],
  ['Brainwasher 1922', 'pistol', 'find', 'Скрытый бункер в North Mariana County, после «программы промывки мозгов»'],
  ['Deadringer 1922', 'pistol', 'find', 'Пол трейлера на южном берегу реки Moreau'],
  ['Money Bag 1922', 'pistol', 'find', 'Диван в том же трейлере у реки Moreau'],
  ['Martha’s 1922', 'pistol', 'find', 'Заброшенная хижина Outlaw’s Cabin, Moreau'],
  ['Monty’s 1922', 'pistol', 'mission', 'Комната с фотографиями в миссии The Missing Link'],
  ['Russo’s 1922', 'pistol', 'find', 'Сейф в бункере президента Руссо, Sharktooth Island'],
  ['The Silver 1922', 'pistol', 'buy', 'Big Shots, Hamlet, $2 210'],
  ['Black Eagle Import Kalinga .50', 'pistol', 'find', 'Сейф в офисе склада Black Eagle, Balsero'],
  ['Convict Kalinga .50', 'pistol', 'find', 'Обрушенный подземный ход под амбаром севернее Leonida State Prison'],
  ['Gil’s Kalinga .50', 'pistol', 'mission', 'Тренировочный сейф в миссии Safe Word', 'multi'],

  ['Iron & Oak WCR-1', 'revolver', 'buy', 'Iron & Oak, Stockyard, $1 260'],
  ['Cargo H&L .38', 'revolver', 'find', 'Контейнер Yellow Scoop в порту Vice City'],
  ['Donnie’s H&L .38', 'revolver', 'mission', 'Багажник машины Донни в миссии Don Gone; пропускаемый', 'multi'],
  ['Lyle’s H&L .38', 'revolver', 'find', 'Багажник машины в заброшенном амбаре, Bonanza'],
  ['Ride Free H&L .38', 'revolver', 'find', 'Убежище байкеров на южном берегу Lake Leonida'],
  ['Jack Sheepe H&L .38', 'revolver', 'buy', 'Biff’s Gun Supply, Ambrosia, $2 260; Ultimate Edition'],
  ['Couch Potato Mustang .357', 'revolver', 'find', 'Нижний подвешенный диван у трейлера на Tanglewood Lane, Port Gellhorn: нужно на него сесть'],
  ['Honky Tonk Mustang .357', 'revolver', 'buy', 'Phil’s Ammu-Nation, Southside, $3 780'],
  ['Kingfishers Akulus', 'revolver', 'operation', 'Нелегальная точка Sunrise RV Park, севернее Cottonmouth Lake'],
  ['Swamp Bait Akulus', 'revolver', 'find', 'Разрушенная хижина на болоте к юго-западу от Hamlet'],

  ['Chromium W-10', 'smg', 'operation', 'Нелегальная точка La Perle Trap House'],
  ['Little Friend W-10', 'smg', 'find', 'Комната со следами крови на втором этаже мотеля Sunlite, Ocean Beach'],
  ['Roxy’s W-10 и Bae-Luxe’s W-10', 'smg', 'mission', 'Награда за миссию Photo/Shoot', 'single'],
  ['Moneymaker W-10', 'smg', 'buy', 'Tequesta Guns & Ammo, $1 557'],
  ['Marabunta Grande Type 9', 'smg', 'operation', 'Нелегальная плантация к северо-востоку от Lake Tallaloko'],
  ['Neon Sunset Type 9', 'smg', 'buy', 'Vice City Firearms, Salton, $2 310'],
  ['Conspiracist Type 9', 'smg', 'find', 'Подземный арсенал под трейлером у стрельбища Griffin, Balsero'],
  ['Eris Fresh DSG', 'smg', 'edition', 'Магазин нелегальных товаров в Southside, Ultimate Edition'],
  ['Pocketblast DSG', 'smg', 'buy', 'Griffin Shooting Range'],
  ['Chronic Vatra', 'smg', 'operation', 'Промышленная плантация, North Mariana County'],
  ['Double Cross Vatra', 'smg', 'find', 'Морское дно западнее Bobcat Key'],
  ['Kolt & Associates Vatra', 'smg', 'operation', 'Нелегальная точка June Warehouse, Port Gellhorn'],
  ['Spangled Vatra', 'smg', 'buy', 'Jackson Firearms, Balsero, $2 520'],
  ['Furry DW-9', 'smg', 'find', 'Случайная встреча на Mirimar Drive, Crosstown'],
  ['Dazzler DW-9', 'smg', 'buy', 'Iron & Oak, Stockyard, $3 680'],
  ['Crabshack VF5', 'smg', 'find', 'Лодочный сарай заброшенной станции в Pelican Valley', 'multi'],
  ['Guardia Brothers VF5', 'smg', 'find', 'Saber Shipping Facility, Balsero'],
  ['Scrapper VF5C', 'smg', 'find', 'Верхний этаж мотеля La Cascara, Port Gellhorn', 'multi'],

  ['Gutterball Moreland 850', 'shotgun', 'find', 'Оружейный кейс на зелёном бильярдном столе в Kingpin Bowling, Port Gellhorn', 'multi'],
  ['Watcher Pro Moreland 850', 'shotgun', 'buy', 'Tactical Outlet Guns, Belville, $1 470'],
  ['CPD Moreland 850', 'shotgun', 'mission', 'Багажник полицейской машины в By Invitation Only, Capri'],
  ['San4San Gorse 425', 'shotgun', 'operation', 'Нелегальная точка Parlor Apartments, Rockridge'],
  ['Smuggler Gorse 425', 'shotgun', 'find', 'У разбитой лодки контрабандистов на островке, Permit Keys'],
  ['Basher Gorse 425', 'shotgun', 'buy', 'Pawn & Gun, Port Gellhorn, $1 790'],
  ['Dirty Drifter', 'shotgun', 'find', 'Багажник синей машины в оползне на прибрежной дороге, Bonanza'],
  ['Darknite Drifter', 'shotgun', 'buy', 'Gellhorn Outfitters, Port Gellhorn, $2 420'],
  ['Marabunta Grande Hobo', 'shotgun', 'find', 'Склад за Hamlet Pawn (в другом руководстве: Hamlet Storage, открытый кейс)', 'multi'],
  ['Backdoor Hobo', 'shotgun', 'buy', 'Zenon’s Pawn Shop, La Perle, $2 502'],
  ['Final Chapter Shortstraw', 'shotgun', 'operation', 'Нелегальная точка Hog Stars Garage, Ambrosia'],
  ['Woodhatch Longshot', 'shotgun', 'buy', 'Woodhatch, Capri, $2 990'],
  ['Nitepower AZ1200', 'shotgun', 'buy', 'Black Eagle, Balsero, $4 830'],
  ['Throttler Verro', 'shotgun', 'find', 'Лаборатория Farm Fix, Belville'],
  ['Hostile Super400', 'shotgun', 'find', 'Радарная база Mill Station, Grassrivers'],
  ['Bruiser Super400', 'shotgun', 'buy', 'Vice City Gun & Pawn, Rockridge, $5 930'],
  ['Final Chapter KVGA-12', 'shotgun', 'operation', 'Нелегальная точка Irons Building Supply, Ambrosia'],
  ['Hellspawn Comshot 12', 'shotgun', 'find', 'У деревянного трона после победы над Сатаной в Circles of Hell'],
  ['Unpacked Comshot 12', 'shotgun', 'find', 'За дверью ванной наверху, дом на северо-западном берегу Key Lento'],

  ['Clunker 556', 'assault', 'find', 'Оружейный кейс в Brooks Boatworks, север Port Gellhorn'],
  ['Cockroach Xtreme 556', 'assault', 'find', 'Гараж мотеля Sunrise в Tequesta, за упаковками туалетной бумаги'],
  ['Cold War 556', 'assault', 'find', 'Подземный бункер в Big Pine, North Mariana County'],
  ['GRX 556', 'assault', 'find', 'Склад Leonida Carrier, Balsero'],
  ['Kolt & Associates 556', 'assault', 'find', 'Кейс у сейфа в тайнике Kolt & Associates, север Port Gellhorn'],
  ['Raul’s CQB 556', 'assault', 'mission', 'Сюжетная миссия на яхте Рауля'],
  ['Star Spangled 556', 'assault', 'buy', 'Phil’s Ammu-Nation, Southside, $3 050'],
  ['Kingpin Heathen', 'assault', 'find', 'Комната с двумя сейфами в особняке Vespucci'],
  ['Vice City Heathen', 'assault', 'buy', 'Prestige Firearms, Ocean Beach, $5 150'],
  ['La Polilla Negra VF-G1', 'assault', 'find', 'Убежище La Polilla Negra в Watson Bay'],
  ['Drug Mule KZ-59', 'assault', 'find', 'Под затонувшим катером, север Riquezas Keys'],
  ['La Polilla Negra KZ-59', 'assault', 'find', 'Palmer Fishing Warehouse, Watson Bay'],
  ['Marabunta Grande KZ-59', 'assault', 'find', 'Свалка Nova Auto, Hamlet'],
  ['Nightmare KZ-59', 'assault', 'buy', 'Rodgers Ranch & Shooting Range, у Port Gellhorn'],
  ['Pete’s KZ-59', 'assault', 'mission', 'Стол в комнате с красной дверью, аэродром Sundown: линия заданий Пита'],
  ['San4San KZ-59', 'assault', 'find', 'Janjak’s Garage, La Perle'],
  ['Little Cuba Hind', 'assault', 'buy', 'Martez Empeños, Little Cuba, $3 570'],
  ['Guardia Brothers FRA', 'assault', 'find', 'Casa Guardia, Little Cuba'],

  ['Kingfishers W-22', 'tactical', 'operation', 'Кейс на кухонной стойке, нелегальная точка в рыбацких хижинах, Wetman Bay', 'multi'],
  ['Redneck W-22', 'tactical', 'find', 'Заброшенный жёлтый вагон у реки, Moreau'],
  ['Mossy Mediator', 'tactical', 'buy', 'Barrage Gun Supply, Southwind, $1 890'],
  ['Copperheads W-14', 'tactical', 'find', 'Контейнер со спортивным инвентарём, Millport'],
  ['Black Eagle Import M306 TMR', 'tactical', 'find', 'Сетчатая кладовая склада Black Eagle, Balsero: заходить за Люсию'],
  ['Shack Attack W-14', 'tactical', 'buy', 'Richardson Hunting Supplies'],

  ['Hunter’s Laird 350', 'sniper', 'find', 'Встреча «несчастный случай на охоте» у дороги, Grassrivers рядом с Hamlet'],
  ['Kingfishers Laird 350', 'sniper', 'operation', 'Нелегальная точка Manatee Motel, Gullet Marsh'],
  ['Mister Mangrove Laird 350', 'sniper', 'mission', 'Задание Help Kirk Find Mr. Mangrove за Люсию, вторая глава'],
  ['Twin’s Laird 350', 'sniper', 'find', 'Под охотничьей вышкой в лесу восточнее водохранилища Kalaga'],
  ['Fincredible Laird 350', 'sniper', 'buy', 'Guns Aplenty!, Watson Bay, $2 000'],
  ['Cruel Huntsman’s SM-69', 'sniper', 'find', 'Деревянные мостки у заброшенной охотничьей хижины, Pelican Valley'],
  ['Killtelligence SM-69', 'sniper', 'mission', 'Выдаёт Брет Фогель в начале своей линии (задание Veteran Hunted, вторая глава)', 'multi'],
  ['Firebreak SM-69', 'sniper', 'buy', 'Rusty Willis Jr. Hunting Supplies, округ Lummox, $3 890'],
  ['FIB SM-69', 'sniper', 'find', 'Крыша небоскрёба между двумя больницами, Washington Beach; после миссии'],
  ['Gun Nut SMS-01', 'sniper', 'find', 'Кейс на кухне пляжного дома юго-восточнее The Wonder Whale, Key Lento'],
  ['IAA SMS-01', 'sniper', 'find', 'Крыша Aichi Condominiums, Washington Beach; после миссии'],
  ['Internal Affairs FF-SR', 'sniper', 'find', 'Крыша с вертолётной площадкой на Northside Avenue, Washington Beach; после встречи'],
  ['Island Poacher FF-50', 'sniper', 'find', 'Пережить охотничью встречу на Hyde Island'],

  ['Francisco’s LMG 6', 'mg', 'mission', 'Миссия VCIA Takedown, аэропорт Vice City'],
  ['Mercenary LMG 6', 'mg', 'find', 'Контейнер Yellow Scoop на севере грузового двора порта Vice City'],

  ['Bae-Luxe’s Bat', 'melee', 'mission', 'Миссия Cooties'],
  ['Buntosaurus Bat', 'melee', 'find', 'Бейсбольная клетка в заброшенном Dino Golf, Frogswater', 'multi'],
  ['Cursed Knife', 'melee', 'find', 'Пасхалка с кораблём-призраком у маяка St. Lucia, Little Hardin Island'],
  ['Explorer’s Knife', 'melee', 'find', 'Затопленные пещеры Emerald River, вход через Selkie Hole'],
  ['Shark Knife', 'melee', 'find', 'Подводное ущелье севернее Saint Attaway Islands, у затонувшей клетки для акул'],
  ['Soldier’s Combat Knife', 'melee', 'find', 'Полузатопленный танк между Bobcat Bight и Bobcat Key'],
  ['Tallaloko Knife', 'melee', 'find', 'Запертая комната наверху в Evergreen Cabin, запад Lake Tallaloko'],
];

export const UNIQUE_WEAPONS: UniqueWeapon[] = UNIQUE_ROWS.map(([name, cls, kind, how, conf = 'single']) => ({ name, cls, kind, how, conf }));

export const UNIQUE_KINDS: Record<UniqueWeapon['kind'], string> = {
  find: 'Найти',
  buy: 'Купить',
  mission: 'В миссии',
  operation: 'Нелегальная точка',
  edition: 'Ultimate Edition',
};

export const WEAPON_NOTES: string[] = [
  'В оружейных продаётся 53 ствола. Уникальных вариантов одно издание насчитывает 130; ниже перечислены те, для которых названо место.',
  'Уникальное оружие, подобранное в миссии, может пропасть при перезапуске миссии: кладите его в багажник своей машины или в шкафчик до сохранения.',
  'Покупая обычный .38, выбирайте «Купить», а не «Купить и экипировать»: по сообщениям игроков, иначе исчезает револьвер Донни.',
  'Ещё восемь уникальных вариантов называют два и более изданий, но где их взять, в открытом списке GTA6Help не сказано: Brian’s 1922, Raul’s 1922, Dumpster K17 MCD, DWNPLY’s K17, EJ’s K17, Tyrone’s W-10, Midlife Crisis VF5, Donnie’s Knife. Место получения появится здесь, когда его опишут хотя бы в одном руководстве.',
];
