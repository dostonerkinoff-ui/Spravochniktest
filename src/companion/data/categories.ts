import type { IconName } from '../icons/icons.generated';

/**
 * LEONIDA's editorial layer over the base's source categories.
 * The source slug stays the identifier; names, grouping, icons and colours are ours.
 * A slug missing from this table still works through `categoryDef()`'s fallback.
 */
export type GroupId =
  | 'personal'
  | 'robbery'
  | 'activity'
  | 'collectible'
  | 'cards'
  | 'vehicle'
  | 'weapon'
  | 'style'
  | 'food'
  | 'place'
  | 'other';

export interface GroupDef {
  id: GroupId;
  ru: string;
  en: string;
  color: string;
  icon: IconName;
}

export interface CategoryDef {
  id: string;
  group: GroupId;
  ru: string;
  en: string;
  icon: IconName;
  color: string;
  /** Counts toward the completion tracker (one-time finds and activities). */
  track: boolean;
  /** Descriptions may reveal solutions or story details; hidden at spoiler level 0. */
  spoiler: boolean;
  /** Extra search words in Russian and English. */
  syn: string[];
}

export const GROUPS: GroupDef[] = [
  { id: 'collectible', ru: 'Коллекционное и секреты', en: 'Collectibles & secrets', color: '#ff6fae', icon: 'treasure-chest' },
  { id: 'cards', ru: 'Коллекционные карточки', en: 'Collectible cards', color: '#c79bff', icon: 'play-card' },
  { id: 'robbery', ru: 'Ограбления и добыча', en: 'Robberies & loot', color: '#ff7a66', icon: 'vault' },
  { id: 'activity', ru: 'Активности', en: 'Activities', color: '#ffc04d', icon: 'flag' },
  { id: 'weapon', ru: 'Оружие', en: 'Weapons', color: '#ff9a4a', icon: 'leo:pistol' },
  { id: 'vehicle', ru: 'Транспорт', en: 'Vehicles', color: '#6bb6ff', icon: 'car' },
  { id: 'personal', ru: 'Личное', en: 'Personal', color: '#7fe3f0', icon: 'home' },
  { id: 'style', ru: 'Стиль', en: 'Style', color: '#4fdcc0', icon: 'shirt' },
  { id: 'food', ru: 'Еда, бары, клубы', en: 'Food, bars & clubs', color: '#b6e36a', icon: 'tools-kitchen-2' },
  { id: 'place', ru: 'Места', en: 'Places', color: '#e8dcc4', icon: 'map-pin-star' },
  { id: 'other', ru: 'Прочее', en: 'Other', color: '#a9bcc6', icon: 'map-pin' },
];

type Row = [
  id: string,
  group: GroupId,
  ru: string,
  en: string,
  icon: IconName,
  options?: { track?: boolean; spoiler?: boolean; syn?: string[]; color?: string },
];

const ROWS: Row[] = [
  // Personal
  ['safehouse', 'personal', 'Убежища', 'Safehouses', 'home', { spoiler: true, syn: ['дом', 'безопасный дом', 'квартира', 'safe house', 'сохранение'] }],
  ['garage', 'personal', 'Гаражи', 'Garages', 'car-garage', { syn: ['гараж', 'парковка', 'garage'] }],

  // Robberies & loot
  ['bank', 'robbery', 'Банки', 'Banks', 'building-bank', { syn: ['банк', 'ограбление банка', 'fleeca', 'хранилище'] }],
  ['safe', 'robbery', 'Сейфы', 'Safes', 'vault', { track: true, spoiler: true, syn: ['сейф', 'тайник', 'код', 'safe'] }],
  ['smash-n-grab', 'robbery', 'Налёты на витрины', "Smash 'n' Grabs", 'hammer', { syn: ['ювелирный', 'ломбард', 'налет', 'витрина', 'jewelry'] }],
  ['towable-atm', 'robbery', 'Банкоматы на буксир', 'Towable ATMs', 'car-crane', { track: true, syn: ['банкомат', 'буксир', 'сорвать банкомат', 'atm'] }],
  ['payday-loan', 'robbery', 'Микрозаймы', 'Payday loans', 'report-money', { syn: ['займ', 'кредит', 'quick buck'] }],
  ['gang-operation', 'robbery', 'Операции банд', 'Gang operations', 'skull', { syn: ['банда', 'нелегальные операции', 'наркотики', 'рейд', 'illegal operations'] }],
  ['gang-compound', 'robbery', 'Базы банд', 'Gang compounds', 'swords', { syn: ['банда', 'база', 'лагерь', 'рейд'] }],
  ['kitty-litter-lab', 'robbery', 'Лаборатории Kitty Litter', 'Kitty Litter labs', 'flask', { track: true, spoiler: true, syn: ['лаборатория', 'нарколаборатория', 'lab'] }],
  ['scoop-container', 'robbery', 'Контейнеры SCOOP', 'SCOOP containers', 'container', { track: true, syn: ['контейнер', 'scoop', 'резак'] }],
  ['fence', 'robbery', 'Скупщики краденого', 'Fences', 'coins', { syn: ['скупщик', 'ломбард', 'продать', 'pawn', 'сбыт'] }],
  ['pawn-shop', 'robbery', 'Ломбарды', 'Pawn shops', 'coins', { syn: ['ломбард', 'продать', 'pawn'] }],
  ['jewelry-store', 'robbery', 'Ювелирные магазины', 'Jewelry stores', 'device-watch', { syn: ['ювелирный', 'украшения', 'jewelry'] }],

  // Activities
  ['random-event', 'activity', 'Случайные события', 'Random events', 'dice-5', { track: true, spoiler: true, syn: ['случайная встреча', 'событие', 'незнакомец', 'random encounter'] }],
  ['stunt-jump', 'activity', 'Трюковые прыжки', 'Stunt jumps', 'arrow-ramp-right', { track: true, syn: ['прыжок', 'трамплин', 'уникальный прыжок', 'stunt'] }],
  ['under-the-bridge', 'activity', 'Пролёты под мостами', 'Under the bridge', 'building-bridge', { track: true, syn: ['мост', 'пролет под мостом', 'bridge'] }],
  ['knife-flight', 'activity', 'Полёты «на ребре»', 'Knife flights', 'plane-tilt', { track: true, syn: ['полет между зданиями', 'самолет', 'knife flight'] }],
  ['base-jump', 'activity', 'Бейс-прыжки', 'BASE jumps', 'cliff-jumping', { track: true, syn: ['бейсджамп', 'прыжок с высоты', 'base jump'] }],
  ['parachuting', 'activity', 'Парашюты', 'Parachutes', 'parachute', { syn: ['парашют', 'прыжок с парашютом'] }],
  ['race', 'activity', 'Гонки', 'Races', 'flag', { track: true, syn: ['гонка', 'заезд', 'race'] }],
  ['race-challenge', 'activity', 'Заезды на время', 'Time trials', 'stopwatch', { track: true, syn: ['испытание', 'на время', 'time trial', 'триал'] }],
  ['drone-race', 'activity', 'Гонки дронов', 'Drone races', 'drone', { track: true, syn: ['дрон', 'квадрокоптер', 'drone'] }],
  ['fishing', 'activity', 'Рыбалка', 'Fishing', 'fish-hook', { syn: ['рыба', 'рыбное место', 'удочка', 'fishing'] }],
  ['hunting', 'activity', 'Охота', 'Hunting', 'deer', { syn: ['охота', 'животные', 'дичь', 'hunting'] }],
  ['rare-animal', 'activity', 'Редкие животные', 'Rare animals', 'deer', { syn: ['редкое животное', 'альбинос', 'редкий зверь', 'rare animal', 'wildlife'] }],
  ['legendary-animal', 'activity', 'Легендарные животные', 'Legendary animals', 'crown', { syn: ['легендарное животное', 'уникальный зверь', 'legendary animal'] }],
  ['basketball', 'activity', 'Баскетбол', 'Basketball', 'ball-basketball', { syn: ['баскетбол', 'площадка', 'кольцо', 'hoop'] }],
  ['golf', 'activity', 'Гольф', 'Golf', 'golf', { syn: ['гольф', 'гольф-клуб'] }],
  ['mini-golf', 'activity', 'Мини-гольф', 'Mini golf', 'flag-3', { syn: ['минигольф', 'мини гольф'] }],
  ['gym', 'activity', 'Спортзалы', 'Gyms', 'barbell', { syn: ['качалка', 'тренажерный зал', 'спортзал', 'gym'] }],
  ['pool', 'activity', 'Бассейны и курорты', 'Pools & resorts', 'pool', { syn: ['бассейн', 'курорт'] }],
  ['shooting-range', 'activity', 'Тиры', 'Shooting ranges', 'target-arrow', { syn: ['тир', 'стрельбище', 'стрельба'] }],
  ['arcade', 'activity', 'Аркадные автоматы', 'Arcades', 'device-gamepad-2', { syn: ['аркада', 'игровой автомат', 'arcade'] }],
  ['pool-table', 'activity', 'Бильярд', 'Pool tables', 'device-gamepad-2', { syn: ['бильярд', 'пул', 'pool'] }],
  ['meditation', 'activity', 'Медитации', 'Meditation spots', 'yoga', { track: true, spoiler: true, syn: ['медитация', 'йога'] }],
  ['car-meet', 'activity', 'Автовстречи', 'Car meets', 'steering-wheel', { syn: ['автовстреча', 'тусовка', 'car meet'] }],

  // Collectibles & secrets
  ['hidden-package', 'collectible', 'Скрытые пакеты', 'Hidden packages', 'package', { track: true, syn: ['пакет', 'спрятанный пакет', 'тайник', 'hidden package'] }],
  ['yellow-loot-box', 'collectible', 'Жёлтые лутбоксы', 'Yellow loot boxes', 'box', { track: true, syn: ['лутбокс', 'желтый ящик', 'ящик', 'loot box'] }],
  ['cocaine-flamingo', 'collectible', 'Кокаиновые фламинго', 'Cocaine flamingos', 'leo:flamingo', { track: true, syn: ['фламинго', 'кокаин', 'flamingo'] }],
  ['meteorite', 'collectible', 'Метеориты', 'Meteorites', 'meteor', { track: true, syn: ['метеорит', 'осколок', 'meteorite'] }],
  ['treasure', 'collectible', 'Сокровища', 'Treasures', 'treasure-chest', { track: true, spoiler: true, syn: ['сокровище', 'клад', 'дублон', 'металлоискатель', 'treasure'] }],
  ['doubloon', 'collectible', 'Дублоны', 'Doubloons', 'coins', { track: true, syn: ['дублон', 'монета', 'doubloon'] }],
  ['luxury-watch', 'collectible', 'Люксовые часы', 'Luxury watches', 'device-watch', { track: true, syn: ['часы', 'watch'] }],
  ['message-bottle', 'collectible', 'Послания в бутылке', 'Messages in a bottle', 'bottle', { track: true, syn: ['бутылка', 'послание', 'записка'] }],
  ['mural', 'collectible', 'Муралы', 'Murals', 'brush', { track: true, syn: ['мурал', 'граффити', 'роспись'] }],
  ['ahol-street-art', 'collectible', 'Стрит-арт Ahol', 'Ahol street art', 'spray', { track: true, syn: ['стрит-арт', 'граффити', 'ahol', 'уличное искусство'] }],
  ['waink-curiosity', 'collectible', 'WAiNK: диковины', 'WAiNK curiosities', 'scan-eye', { track: true, syn: ['waink', 'вайнк', 'сканировать', 'диковина'] }],
  ['waink-landmark', 'collectible', 'WAiNK: достопримечательности', 'WAiNK landmarks', 'building-monument', { track: true, syn: ['waink', 'вайнк', 'достопримечательность'] }],
  ['waink-sculpture', 'collectible', 'WAiNK: скульптуры', 'WAiNK sculptures', 'chess-knight', { track: true, syn: ['waink', 'вайнк', 'скульптура', 'статуя'] }],
  ['waink-noflusher', 'collectible', 'WAiNK: теги No Flusher', 'WAiNK No Flusher tags', 'sticker', { track: true, syn: ['waink', 'no flusher', 'тег', 'наклейка'] }],
  ['waink-peewee', 'collectible', 'WAiNK: билборды Peewees', 'WAiNK Peewees billboards', 'ad', { track: true, syn: ['waink', 'peewees', 'билборд', 'реклама'] }],
  ['magazine', 'collectible', 'Журналы', 'Magazines', 'book-2', { track: true, syn: ['журнал', 'magazine'] }],
  ['reading', 'collectible', 'Журналы, книги и комиксы', 'Magazines, books and comics', 'book-2', { track: true, syn: ['журнал', 'книга', 'комикс', 'reading'] }],
  ['tattoo-magazine', 'collectible', 'Тату-журналы', 'Tattoo magazines', 'book-2', { track: true, syn: ['тату', 'журнал', 'tattoo magazine'] }],
  ['style-magazine', 'collectible', 'Журналы стиля', 'Style magazines', 'news', { track: true, syn: ['журнал', 'тату журнал', 'причёски', 'стиль'] }],
  ['comics', 'collectible', 'Комиксы', 'Comics', 'book', { track: true, spoiler: true, syn: ['комикс', 'comic'] }],
  ['book-swap', 'collectible', 'Книгообмен', 'Book swaps', 'books', { track: true, syn: ['книги', 'книжный обмен', 'book swap'] }],
  ['playlist', 'collectible', 'Плейлисты', 'Playlists', 'playlist', { track: true, spoiler: true, syn: ['плейлист', 'запись', 'подкаст'] }],
  ['shipwreck', 'collectible', 'Затонувшие корабли', 'Shipwrecks', 'ship', { track: true, spoiler: true, syn: ['кораблекрушение', 'затонувший корабль', 'обломки', 'wreck'] }],
  ['underwater', 'collectible', 'Подводные объекты', 'Underwater sites', 'scuba-mask', { track: true, spoiler: true, syn: ['под водой', 'подводный', 'дайвинг', 'акваланг'] }],
  ['easter-egg', 'collectible', 'Пасхалки', 'Easter eggs', 'egg-cracked', { track: true, spoiler: true, syn: ['пасхалка', 'секрет', 'отсылка', 'загадка', 'easter egg', 'secret'] }],

  // Collectible cards — one colour per set
  ['card-los-santos-panic', 'cards', 'Карточки: Los Santos Panic', 'Cards: Los Santos Panic', 'play-card', { track: true, color: '#c79bff' }],
  ['card-los-santos-pounders', 'cards', 'Карточки: Los Santos Pounders', 'Cards: Los Santos Pounders', 'play-card', { track: true, color: '#b3a4ff' }],
  ['card-los-santos-corkers', 'cards', 'Карточки: Los Santos Corkers', 'Cards: Los Santos Corkers', 'play-card', { track: true, color: '#9fb0ff' }],
  ['card-liberty-city-swingers', 'cards', 'Карточки: Liberty City Swingers', 'Cards: Liberty City Swingers', 'play-card', { track: true, color: '#8fc1ff' }],
  ['card-liberty-city-penetrators', 'cards', 'Карточки: Liberty City Penetrators', 'Cards: Liberty City Penetrators', 'play-card', { track: true, color: '#86d2f5' }],
  ['card-liberty-city-wrath', 'cards', 'Карточки: Liberty City Wrath', 'Cards: Liberty City Wrath', 'play-card', { track: true, color: '#84dfe0' }],
  ['card-vice-city-narcos', 'cards', 'Карточки: Vice City Narcos', 'Cards: Vice City Narcos', 'play-card', { track: true, color: '#8ae6c4' }],
  ['card-vice-city-flamingos', 'cards', 'Карточки: Vice City Flamingos', 'Cards: Vice City Flamingos', 'play-card', { track: true, color: '#ff9cc8' }],
  ['card-vice-city-manatees', 'cards', 'Карточки: Vice City Manatees', 'Cards: Vice City Manatees', 'play-card', { track: true, color: '#a6e9a0' }],
  ['card-vice-city-club-de-futbol', 'cards', 'Карточки: Vice City Club de Fútbol', 'Cards: Vice City Club de Fútbol', 'play-card', { track: true, color: '#c8e88a' }],
  ['card-backyard-wrestling', 'cards', 'Карточки: Backyard Wrestling', 'Cards: Backyard Wrestling', 'play-card', { track: true, color: '#e6df82' }],
  ['card-right-wing', 'cards', "Карточки: Right Wing: America's Hero", "Cards: Right Wing: America's Hero", 'play-card', { track: true, color: '#f7cf84' }],
  ['card-legends-of-ratface', 'cards', 'Карточки: The Legends of Ratface', 'Cards: The Legends of Ratface', 'play-card', { track: true, color: '#fbbd8c' }],
  ['card-ed-comics', 'cards', 'Карточки: Ed Comics Universe', 'Cards: Ed Comics Universe', 'play-card', { track: true, color: '#fdab98' }],
  ['card-americas-next-top-hooker', 'cards', "Карточки: America's Next Top Hooker", "Cards: America's Next Top Hooker", 'play-card', { track: true, color: '#fb9fb0' }],
  ['card-nine1nine', 'cards', 'Карточки: Nine1Nine', 'Cards: Nine1Nine', 'play-card', { track: true, color: '#f2a0cf' }],
  ['card-jack-of-hearts', 'cards', 'Карточки: Jack of Hearts', 'Cards: Jack of Hearts', 'play-card', { track: true, color: '#e3a3e6' }],
  ['card-delights', 'cards', 'Карточки: Delights', 'Cards: Delights', 'play-card', { track: true, color: '#d4a5f5' }],

  // Weapons
  ['unique-weapon', 'weapon', 'Уникальное оружие', 'Unique weapons', 'leo:pistol-star', { track: true, syn: ['редкое оружие', 'особое оружие', 'уникальный ствол', 'rare weapon', 'пушка'] }],
  ['weapon-spawn', 'weapon', 'Оружие на карте', 'Weapon pickups', 'leo:pistol', { syn: ['оружие', 'ствол', 'пушка', 'винтовка', 'пистолет', 'weapon', 'gun'] }],
  ['ammu-nation', 'weapon', 'Ammu-Nation', 'Ammu-Nation', 'target', { syn: ['оружейный магазин', 'аммунация', 'амму-нейшн', 'патроны', 'gun store'] }],
  ['gun-store', 'weapon', 'Оружейные магазины', 'Gun stores', 'target', { syn: ['оружейный магазин', 'патроны', 'gun store'] }],

  // Vehicles
  ['standout-vehicle', 'vehicle', 'Особый транспорт', 'Standout vehicles', 'car-turbine', { track: true, syn: ['редкая машина', 'уникальный автомобиль', 'особая тачка', 'rare car'] }],
  ['vehicle-spawn', 'vehicle', 'Где появляется транспорт', 'Vehicle spawns', 'car', { syn: ['машина', 'тачка', 'автомобиль', 'самолет', 'лодка', 'vehicle', 'car'] }],
  ['vehicle-request', 'vehicle', 'Заказы на транспорт', 'Vehicle requests', 'clipboard-list', { track: true, spoiler: true, syn: ['заказ', 'угон на заказ', 'request'] }],
  ['wyman-car', 'vehicle', 'Детали машин Уаймана', 'Wyman car parts', 'engine', { track: true, spoiler: true, syn: ['деталь', 'запчасть', 'wyman', 'transgressor'] }],
  ['vehicle-mod-shop', 'vehicle', 'Тюнинг-ателье', 'Mod shops', 'tool', { syn: ['тюнинг', 'мастерская', 'кастом', 'mod shop'] }],
  ['pay-n-spray', 'vehicle', "Pay 'n' Spray", "Pay 'n' Spray", 'bucket-droplet', { syn: ['перекраска', 'покраска', 'ремонт', 'пей эн спрей', 'сбить розыск'] }],
  ['car-wash', 'vehicle', 'Автомойки', 'Car washes', 'droplets', { syn: ['мойка', 'автомойка', 'car wash'] }],
  ['vehicle-rental', 'vehicle', 'Прокат транспорта', 'Vehicle rentals', 'key', { syn: ['прокат', 'аренда', 'rental'] }],
  ['gas-station', 'vehicle', 'Заправки', 'Gas stations', 'gas-station', { syn: ['заправка', 'азс', 'бензин', 'топливо', 'gas'] }],
  ['ev-charger', 'vehicle', 'Зарядки для электромобилей', 'EV chargers', 'charging-pile', { syn: ['зарядка', 'электромобиль', 'электрозаправка', 'ev'] }],
  ['bus-stop', 'vehicle', 'Автобусные остановки', 'Bus stops', 'bus-stop', { syn: ['остановка', 'автобус', 'bus'] }],
  ['public-transport', 'vehicle', 'Метро и поезда', 'Metro & rail', 'train', { syn: ['метро', 'поезд', 'станция', 'вокзал', 'metro', 'train'] }],
  ['ferry', 'vehicle', 'Паромы', 'Ferries', 'ferry', { syn: ['паром', 'переправа', 'ferry'] }],
  ['marina', 'vehicle', 'Марины', 'Marinas', 'anchor', { syn: ['причал', 'пристань', 'лодки', 'яхт-клуб', 'marina'] }],
  ['airport', 'vehicle', 'Аэропорты', 'Airports', 'plane-departure', { syn: ['аэропорт', 'аэродром', 'взлетная полоса', 'airport'] }],
  ['helipad', 'vehicle', 'Вертолётные площадки', 'Helipads', 'helicopter-landing', { syn: ['вертолет', 'вертолетная площадка', 'helipad'] }],

  // Style
  ['clothing', 'style', 'Одежда', 'Clothing', 'shirt', { syn: ['одежда', 'магазин одежды', 'шмотки', 'clothes'] }],
  ['clothing-sportswear', 'style', 'Спортивная одежда', 'Sportswear', 'shirt-sport', { syn: ['спортивная одежда', 'спорттовары'] }],
  ['clothing-formal', 'style', 'Нарядная одежда', 'Formal wear', 'tie', { syn: ['костюм', 'клубная одежда', 'formal'] }],
  ['clothing-thrift', 'style', 'Секонд-хенды', 'Thrift stores', 'recycle', { syn: ['секонд', 'винтаж', 'комиссионка', 'thrift'] }],
  ['clothing-souvenir', 'style', 'Сувенирные лавки', 'Souvenir shops', 'gift', { syn: ['сувениры', 'сувенирный'] }],
  ['clothing-pickups', 'style', 'Одежда и снаряжение: находки', 'Clothing & gear pickups', 'hanger', { track: true, syn: ['акваланг', 'снаряжение', 'scuba', 'экипировка'] }],
  ['footwear', 'style', 'Обувь', 'Footwear', 'shoe', { syn: ['обувь', 'кроссовки', 'ботинки', 'shoes'] }],
  ['haircut', 'style', 'Парикмахерские', 'Hair & beauty', 'scissors', { syn: ['парикмахерская', 'стрижка', 'барбер', 'салон', 'причёска', 'barber'] }],
  ['tattoo', 'style', 'Тату-салоны', 'Tattoo parlors', 'needle', { syn: ['тату', 'татуировка', 'tattoo'] }],
  ['electronics', 'style', 'Электроника', 'Electronics', 'device-tv', { syn: ['электроника', 'техника', 'игры'] }],
  ['phone-store', 'style', 'Телефоны и гаджеты', 'Phone stores', 'device-mobile', { syn: ['телефон', 'смартфон', 'гаджеты'] }],

  // Food, bars & clubs
  ['food-and-drink', 'food', 'Рестораны и закусочные', 'Restaurants & diners', 'tools-kitchen-2', { syn: ['ресторан', 'закусочная', 'еда', 'поесть', 'diner'] }],
  ['street-food', 'food', 'Уличная еда', 'Street food', 'burger', { syn: ['хот-дог', 'фургон с едой', 'ларёк', 'фудтрак'] }],
  ['cafe-takeout', 'food', 'Кафе и еда навынос', 'Cafes & takeout', 'coffee', { syn: ['кафе', 'кофе', 'навынос', 'coffee'] }],
  ['convenience-store', 'food', 'Магазины у дома', 'Convenience stores', 'basket', { syn: ['магазин', 'продукты', 'супермаркет', '24/7', '247'] }],
  ['liquor-store', 'food', 'Алкомаркеты', 'Liquor stores', 'glass-full', { syn: ['алкоголь', 'винный', 'алкомаркет', 'liquor'] }],
  ['bar', 'food', 'Бары', 'Bars', 'beer', { syn: ['бар', 'паб', 'выпить', 'пиво'] }],
  ['nightclub', 'food', 'Ночные клубы', 'Nightclubs', 'disc', { syn: ['клуб', 'ночной клуб', 'дискотека', 'стрип-клуб'] }],

  // Places
  ['city-town', 'place', 'Города и посёлки', 'Cities & towns', 'building-skyscraper', { syn: ['город', 'поселок', 'район', 'city', 'town'] }],
  ['landmark', 'place', 'Достопримечательности', 'Landmarks', 'map-pin-star', { syn: ['достопримечательность', 'интересное место', 'landmark'] }],
  ['atm', 'place', 'Банкоматы', 'ATMs', 'cash-banknote', { syn: ['банкомат', 'снять деньги', 'наличные', 'atm'] }],
  ['keypad-door', 'place', 'Двери с кодом', 'Keypad doors', 'lock', { spoiler: true, syn: ['кодовая дверь', 'панель', 'код двери', 'keypad door'] }],
  ['shop', 'place', 'Прочие магазины', 'Other shops', 'building-store', { syn: ['магазин', 'лавка', 'shop', 'store'] }],
  ['contact', 'place', 'Контакты', 'Contacts', 'map-pin-star', { spoiler: true, syn: ['контакт', 'заказчик', 'contact'] }],
  ['hospital', 'place', 'Больницы', 'Hospitals', 'building-hospital', { syn: ['больница', 'госпиталь', 'медцентр', 'hospital'] }],
  ['police-station', 'place', 'Полицейские участки', 'Police stations', 'shield-half', { syn: ['полиция', 'участок', 'копы', 'police'] }],
  ['fire-station', 'place', 'Пожарные части', 'Fire stations', 'firetruck', { syn: ['пожарная', 'пожарные', 'fire'] }],
];

function build(row: Row): CategoryDef {
  const [id, group, ru, en, icon, options = {}] = row;
  return {
    id,
    group,
    ru,
    en,
    icon,
    color: options.color ?? GROUPS.find((item) => item.id === group)!.color,
    track: options.track ?? false,
    spoiler: options.spoiler ?? false,
    syn: options.syn ?? [],
  };
}

export const CATEGORIES: CategoryDef[] = ROWS.map(build);
const BY_ID = new Map(CATEGORIES.map((category) => [category.id, category]));
const GROUP_BY_ID = new Map(GROUPS.map((group) => [group.id, group]));

function humanize(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Unknown source categories keep working: readable name, neutral icon, "Other" group. */
export function categoryDef(id: string): CategoryDef {
  const known = BY_ID.get(id);
  if (known) return known;
  const name = humanize(id) || 'Unknown';
  return {
    id,
    group: 'other',
    ru: name,
    en: name,
    icon: 'map-pin',
    color: GROUP_BY_ID.get('other')!.color,
    track: false,
    spoiler: false,
    syn: [],
  };
}

export function isKnownCategory(id: string): boolean {
  return BY_ID.has(id);
}

export function groupDef(id: GroupId): GroupDef {
  return GROUP_BY_ID.get(id) ?? GROUP_BY_ID.get('other')!;
}

export function categoriesOfGroup(group: GroupId, present?: ReadonlySet<string>): CategoryDef[] {
  return CATEGORIES.filter(
    (category) => category.group === group && (!present || present.has(category.id)),
  );
}

/** Present categories of one group, registry order first; unregistered ones land in "Other". */
export function kindsOfGroup(group: GroupId, presentKinds: readonly string[]): CategoryDef[] {
  return sortKinds(presentKinds)
    .map(categoryDef)
    .filter((category) => category.group === group);
}

export function sortKinds(kinds: readonly string[]): string[] {
  const order = new Map(CATEGORIES.map((category, index) => [category.id, index]));
  return [...kinds].sort(
    (a, b) => (order.get(a) ?? 10_000) - (order.get(b) ?? 10_000) || a.localeCompare(b),
  );
}
