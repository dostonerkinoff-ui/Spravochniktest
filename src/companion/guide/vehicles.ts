import type { FastCar, VehicleClass } from './types';

/**
 * Vehicles by class, from LibertyCity's list. It is the only complete list read so far,
 * so the catalogue is labelled as a single source. Notes after a dash are from the same page.
 */
export const VEHICLE_CLASSES: VehicleClass[] = [
  { id: 'super', name: 'Суперкары', icon: 'car-turbine', list: ['Granforma Zorrusso — заказ Рэнди, Hathaway Apartments в Ocean Beach', 'Pegassi Tempesta', 'Pegassi Vitello', 'Progen Emerus', 'Truffade Thrax', 'Piccia Furia'] },
  {
    id: 'sports',
    name: 'Спорткары',
    icon: 'car',
    list: ['Albany V-STR', 'Annis ’90 Elegy — машина Люсии', 'Venturas BLVD Elegy ’90', 'Bravado Banshee — машина Люсии', 'Bravado ’07 Buffalo', 'Coil Raiden', 'Dinka ’85 Blista', 'Dinka Sugoi', 'Emperor Sultan', 'Emperor Vectre', 'Grotti Bestia GTS', 'Grotti Carbonizzare', 'Grotti Itali GTO', 'Grotti Itali RSX', 'Invetero Coquette', 'Invetero Coquette D10', 'Karin ’85 Futo', 'Maibatsu Penumbra', 'Maibatsu ’97 Penumbra FF — машина Люсии', 'Obey 8F Drafter', 'Obey Omnis e-GT', 'Ocelot Jugular — нужен клонер ключей', 'Paragon', 'Pfister ’88 Comet — машина Люсии', 'Pfister Comet S2 — машина Джейсона', 'Pfister Comet S2 Cabrio', 'Pfister Growler', 'Pfister Neon — сложно угнать в начале', 'Übermacht Cypher', 'Vysser Neo'],
  },
  { id: 'classic', name: 'Спортивная классика', icon: 'car', list: ['Albany ’77 Manana', 'Declasse Mamba GT — Ultimate Edition', 'Declasse Tornado', 'Grotti ’95 Cheetah — Ultimate Edition', 'Invetero ’64 Coquette', 'Pegassi ’96 Infernus — машина Джейсона', 'Übermacht ’85 Sentinel'] },
  {
    id: 'muscle',
    name: 'Маслкары',
    icon: 'engine',
    list: ['Albany ’50 Hermes', 'Albany ’65 Buccaneer', 'Albany ’65 Buccaneer Custom', 'Bravado ’19 Buffalo', 'Bravado Gauntlet Custom ’69', 'Bravado Gauntlet Hellfire', 'Classique ’68 Stallion', 'Declasse ’55 Bobcat 500', 'Declasse ’67 Yosemite', 'Declasse ’72 Picador', 'Declasse ’72 Tulip — машина Джейсона', 'Declasse Tulip M-100 ’78', 'Declasse ’74 Vamos', 'Declasse ’80 Impaler', 'Declasse Impaler SZ ’95', 'Declasse Sabre Turbo', 'Declasse Vigero ZX Convertible', 'Dundreary ’65 Chino', 'Imponte ’77 Phoenix', 'Imponte ’82 Ruiner', 'Schyster Deviant', 'Sirius ’67 Transgressor', 'Vapid ’32 Hustler', 'Vapid ’56 Slamvan', 'Vapid ’70 Ganado — пикап Джейсона', 'Vapid Dominator', 'Vapid ’65 Dominator', 'Vapid Dominator ASP', 'Vapid Dominator GT', 'Vapid Dominator GTX', 'Willard Faction Custom Donk'],
  },
  { id: 'coupe', name: 'Купе', icon: 'car', list: ['Albany ’59 DeVanity', 'Buckingham Windsor', 'Buckingham Windsor Drop', 'Declasse Akane — машина Мии', 'Dundreary ’93 Arcturus', 'Fathom FR36', 'Sirius ’61 Sungrazer', 'Übermacht Apoc', 'Übermacht Apoc Cabrio', 'Übermacht Sentinel XS', 'Willard ’90 Lasso'] },
  {
    id: 'sedan',
    name: 'Седаны',
    icon: 'car',
    list: ['Albany ’85 Emperor — машина Буби', 'Albany Primo', 'Benefactor Schafter S — машина Джейсона', 'Benefactor Schafter V12', 'Benefactor Schutzen', 'BF Greta', 'Bravado Bogan', 'Declasse ’20 Impaler', 'Declasse ’71 Parkland — машина Энди', 'Dinka Chavos XS — машина Люсии', 'Dundreary Regina', 'Imponte DF8-90', 'Karin ’98 Feroci', 'Karin Asterope GZ', 'Karin Intruder', 'Obey Animus', 'Obey Tailgater', 'Obey Tailgater S', 'Schyster ’85 Woodland', 'Schyster PMP 700', 'Vapid ’55 Stanier — бонус предзаказа', 'Vapid ’98 Stanier', 'Vapid Stanier G2', 'Vapid Lowline', 'Vulcar Ingot', 'Willard ’92 Grouse', 'Willard Transient', 'Zirconium Stratum'],
  },
  {
    id: 'suv',
    name: 'Внедорожники',
    icon: 'car',
    list: ['Albany Cavalcade XL', 'Benefactor Dubsta — машина Дре’Куана', 'Benefactor XLS', 'Bravado Dorado', 'Bravado Gresley XT', 'Buckingham Jubilee', 'Canis Mesa', 'Canis Seminole Frontier', 'Declasse Granger', 'Declasse Granger 3600LX', 'Dundreary Landstalker XL', 'Gallivanter Baller II', 'Gallivanter Baller ST-D', 'Karin Allander', 'Karin Vivanite', 'Lampadati Novak', 'Pegassi Toros', 'Pfister Astron', 'Übermacht Rebla GTS', 'Vapid Aleutian', 'Vapid Montagne', 'Vapid Montagne XL', 'Vapid Riata Classic'],
  },
  {
    id: 'offroad',
    name: 'Пикапы и бездорожье',
    icon: 'truck',
    list: ['Annis ’95 Hellion', 'BF ’73 Injection', 'BF ’77 Bandito — лучший рейтинг бездорожья в списке', 'Bravado ’95 Bison 900 — машина Кэла', 'Bravado ’95 Bison 900 (Lifted)', 'Bravado Bison', 'Bravado Bison 1800', 'Bravado Bison 3800', 'Canis ’82 Crawler — заказ Мозеса', 'Canis Kamacho', 'Canis Terminus', 'Declasse ’81 Walton', 'Declasse ’84 Bobcat XL', 'Declasse ’86 Rancher', 'Declasse Yosemite 1500', 'Dinka Verus', 'Karin ’84 Rebel', 'Mammoth ’92 Patriot', 'Mer-Can Blast', 'Nagasaki Blazer', 'Nagasaki Street Blazer', 'Outlaw', 'Swamp Blaster', 'Vapid Caracara 6x6', 'Vapid Caracara 4X4 — машина Брайана', 'Vapid Liberator', 'Vapid Marshall', 'Vapid Montagne Pickup', 'Vapid Reclaimer', 'Vapid ’70 Reclaimer', 'Vapid Riata — машина Мозеса', 'Vapid Sandking XL', 'Vapid Sandking XT'],
  },
  { id: 'van', name: 'Фургоны и дома на колёсах', icon: 'bus-stop', list: ['Benefactor Spritz', 'BF Surfer', 'Bravado Rumpo Custom', 'Bravado Sojourn', 'Bravado Youga', 'Bravado Youga ’74', 'Bravado Youga XL ’79', 'Brute Boxville', 'Brute Camper', 'Declasse ’98 Burrito', 'Osprey ’78 Journey', 'Shifter', 'Vapid Minivan', 'Vapid Rumpo', 'Vapid Shuttle', 'Vapid Speedo', 'Willard ’83 Moocher', 'Willard ’95 Trotter'] },
  {
    id: 'work',
    name: 'Грузовики и спецтехника',
    icon: 'truck',
    list: ['Cartwright Biff', 'Cartwright Hauler', 'Declasse D7700', 'Interstate ’80 Yankee', 'Interstate ’97 Benson', 'Interstate ’99 Stockade', 'JoBuilt Phantom', 'JoBuilt Phantom Custom ’81', 'Maibatsu Iota', 'Maibatsu Mule', 'MTL Packer', 'Brute Tipper', 'Dinka B3000 Excavator', 'HVY Bulldozer', 'HVY Mixer', 'JoBuilt Flatbed', 'JoBuilt Rubble', 'MTL Dump', 'Vapid Guardian', 'Brute Utility Truck', 'HVY Airtug', 'HVY Lifta', 'Jacksheepe ’99 Fieldmaster', 'Maibatsu ’82 Caddy', 'Vapid Golfer', 'Vapid Sadler', 'Vapid Tow Truck'],
  },
  {
    id: 'service',
    name: 'Полиция и службы',
    icon: 'shield-half',
    list: ['Vapid Police Lowline — обычная патрульная', 'Police Cruiser (Stanier LE)', 'Police Ghost', 'Police Cruiser (Buffalo)', 'Buffalo ’19 Pursuit', 'Police Gauntlet Interceptor', 'Police Tempesta', 'Police Montagne', 'Police Landstalker XL', 'Granger Police', 'Bison 1800 Police', 'Brute Police Riot', 'Western Sovereign 107 Police', 'Police Maverick', 'Police Buzzard', 'Interstate Ambulance', 'MTL Pumper', 'Hauners Rhino Tank — военный трекер, полиция всегда его видит', 'Hauners APC', 'Stanier Taxi', 'Whiffler Bus', 'Dashound'],
  },
  {
    id: 'bike',
    name: 'Мотоциклы и велосипеды',
    icon: 'motorbike',
    list: ['Dinka ’72 Enduro — Ultimate Edition', 'Dinka Double-T', 'LCC Avarus', 'Maibatsu Manchez', 'Maibatsu Sanchez', 'Nagasaki Carbon RS', 'Nagasaki SFB 1000 — мотоцикл Джейсона и Люсии', 'Pegassi Bati 801', 'Principe Alvino V1', 'Principe Esskey', 'Principe Lectro', 'Übermacht FCR 1000', 'Western Cliffhanger', 'Western Nightblade', 'Western Sovereign 107', 'Western Zombie Chopper', 'Maibatsu Boomazoom', 'Nagasaki Nimbe', 'Pegassi Faggio', 'Del Perro Scorcher', 'Endurex', 'Lombike', 'Shift-E Fan-E — прокатный электросамокат', 'Tuff BMX', 'Walter Cruiser'],
  },
  { id: 'boat', name: 'Лодки', icon: 'speedboat', list: ['Airgator Airboat', 'Airboat 09', 'Clarion', 'Nagasaki Tao', 'Pegassi Speeder', 'Shasa', 'Shitzu Squalo — Ultimate Edition', 'Shitzu Tropic', 'Bombora S23 CCS', 'Lure Predator L20S', 'Lure Predator L35P', 'Rugger Rhode', 'Calder CB69', 'Calder Yakuruna', 'Dinka Marquis', 'Crest Kayak — Ultimate Edition', 'Dingus Como', 'Seashark Hydroblast', 'Seashark Sedna'] },
  { id: 'air', name: 'Авиация', icon: 'plane', list: ['Buckingham Maverick', 'Buckingham SuperVolito', 'Buckingham Swift', 'Buckingham Valkyrie', 'Buckingham Volatus', 'Buzzard Attack Chopper', 'Sea Sparrow', 'Lapwing Mallard', 'Mammatus', 'Mammoth Dodo — гидроплан Брайана', 'Mammoth Streamer216', 'Western Company Duster', 'Lapwing Duster 300-H', 'Bottcher 020', 'Buckingham Luxor', 'Buckingham Shamal', 'Hauners P-996 Lazer — стоит на авиабазе Mile Zero', 'Lapwing Nimbus', 'Blimp'] },
];

/** Twenty fastest cars by the in-game Speed bar, per Insider Gaming; the top of the list matches Tracker.gg and GamesRadar. */
export const FASTEST: FastCar[] = [
  { name: 'Andrew Node’s Thrax', make: 'Truffade', set: 'Ultra-Luxe', speed: 9.2, how: 'Без трекера: можно угнать в любой момент.' },
  { name: 'Seaspray Emerus', make: 'Progen', set: 'Stock Car', speed: 8.9, how: 'В гараже: нужно вскрыть.' },
  { name: 'Honeycomb Emerus', make: 'Progen', set: 'Ultra-Luxe', speed: 8.9, how: 'У автосалона в Vice City. Если её нет, загрузите сохранение или вернитесь позже.' },
  { name: 'Black Widow Emerus', make: 'Progen', set: 'Street Racer', speed: 8.9, how: 'Контейнер в доках: нужен резак, третья глава. Вход в доки поднимает розыск.' },
  { name: 'Thrax', make: 'Truffade', set: '', speed: 8.7, how: 'Появляется на трейлерах у Boone Speedway в Hamlet.' },
  { name: 'Status RSX', make: 'Grotti', set: 'Stock Car', speed: 8.7, how: 'На трейлерах в лесу округа Келли.' },
  { name: 'Royal Ruby Emerus', make: 'Progen', set: 'Ultra-Luxe', speed: 8.6, how: 'Внутри нелегальной точки, с вооружённой охраной.' },
  { name: 'Dolce Vita RSX', make: 'Grotti', set: 'Ultra-Luxe', speed: 8.6, how: 'В гараже в том же районе, что Royal Ruby Emerus.' },
  { name: 'Dante’s Vitello', make: 'Pegassi', set: 'Ultra-Luxe', speed: 8.6, how: 'В гараже: нужно вскрыть.' },
  { name: 'Purple Drank Emerus', make: 'Progen', set: 'Ultra-Luxe', speed: 8.5, how: 'Внутри нелегальной точки; ключевая ценность, никуда не денется.' },
  { name: 'Dragon Gate Furia', make: 'Piccia', set: 'Ultra-Luxe', speed: 8.5, how: 'Появляется только с четвёртой главы.' },
  { name: 'Class Act Comet', make: 'Pfister', set: 'Retro', speed: 8.5, how: 'Стоит за забором, на улице.' },
  { name: 'Splattered Vitello', make: 'Pegassi', set: 'Fine Art', speed: 8.4, how: 'Перед домом, залита краской. Без условий.' },
  { name: 'Tsunami Zorrusso', make: 'Granforma', set: 'Street Racer', speed: 8.3, how: 'За гаражными воротами.' },
  { name: 'Gold Rope Infernus', make: 'Pegassi', set: 'Blinged Up', speed: 8.3, how: 'Припаркована перед домом.' },
  { name: 'Emerus', make: 'Progen', set: '', speed: 8.3, how: 'Встречается в богатых районах.' },
  { name: 'Devil’s Rope Gauntlet', make: 'Bravado', set: 'Ripped & Shredded', speed: 8.3, how: 'В небольшой нелегальной точке со слабой охраной.' },
  { name: 'Vitello', make: 'Pegassi', set: '', speed: 8.2, how: 'Встречается в богатых районах.' },
  { name: 'Vice Vinyl Coquette', make: 'Invetero', set: 'Street Racer', speed: 8.2, how: 'В гараже.' },
  { name: 'Mojito Tempesta', make: 'Pegassi', set: 'Street Racer', speed: 8.2, how: 'Стоит на улице, можно просто забрать.' },
];

/** How ownership works, per LibertyCity. */
export const VEHICLE_RULES: string[] = [
  'Угнанная машина не ваша, пока её не зарегистрировать. Во второй главе это делает Мозес в Port Gellhorn (машины без трекеров), с третьей главы мастерские Pay ’n’ Spray берут и машины с обычными трекерами.',
  'Незарегистрированная машина может исчезнуть. Регистрация иногда стоит дороже самой машины: сначала посмотрите скан.',
  'Скан: удерживайте «вверх» на крестовине, откройте WAiNK, наведите на машину и держите R1 (RB). Покажет защиту, цену продажи, плату за регистрацию и тип трекера.',
  'Дорогие машины с бесключевым доступом требуют клонера ключей: его даёт Рэнди.',
  'Гаражи можно покупать: это единственная недвижимость, которая продаётся. Всего их восемь.',
  'Особые машины (Standout) привязаны к местам и собраны в 25 наборов: Ultra-Luxe, Street Racer, Stock Car, Lowriders, Donks и другие.',
];

export const VEHICLE_NOTES: string[] = [
  'Сколько в игре транспорта, источники считают по-разному: LibertyCity пишет 557, включая 280 особых вариантов, Insider Gaming пишет 590.',
  'Самая быстрая машина по игровой шкале скорости — Andrew Node’s Thrax (9,2): так считают Insider Gaming, Tracker.gg и GamesRadar. Dexerto в своём рейтинге ставит первой Seaspray Emerus (8,9).',
];
