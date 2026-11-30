/**
 * Strangers & Freaks and other optional questlines, from PowerPyx's index (one source).
 * That page gives no starting locations; where a later publication names one, it is in the
 * line's note. Three secret missions that start from random events come from GTABase.
 * Where the point base has places that belong to a questline, `map` names their categories
 * or a search word.
 */
export interface SideLine {
  id: string;
  who: string;
  /** Chapter in which it opens; 0 means any chapter. */
  ch: 0 | 1 | 2 | 3 | 4;
  missions: string[];
  /** Counts toward the Strangers & Freaks trophy: yes, no, or not stated. */
  counts: 'yes' | 'no' | 'unknown';
  only?: 'J' | 'L';
  trophy?: string;
  note?: string;
  /** Where the giver is found, when a later publication names the place. */
  where?: string;
  /** A choice inside the questline and what each side gives. */
  choice?: string;
  reward?: string;
  map?: { categories?: string[]; query?: string };
}

export const SIDE_LINES: SideLine[] = [
  { id: 'merle', who: 'Dr. Merle', ch: 0, missions: ['The Final Flush'], counts: 'yes', note: 'Начало: плакат #NoFlushers с QR-кодом в общественном туалете, сканировать приложением WAiNK. Встреча в Frank’s Waffles, район Tequesta.' },
  { id: 'freddie', who: 'Freddie', ch: 0, missions: ['Retest Freddie’s Defenses'], counts: 'yes', where: 'Лагерь выживальщика: северный берег Lake Leonida по одному гайду, запад North Leonard County по другому. Метки на карте нет.', choice: 'Уйти: $6 250 наличными. Остаться: внедорожник Dubsta, но пройдёт несколько игровых дней и упадут отношения с Люсией.', reward: 'Издания расходятся: $5 000 или $10 000.' },
  { id: 'dodos', who: 'Dodos Rising', ch: 0, missions: ['Bring Out the Chimp', 'Sisters of the Sea', 'Twin Flames', 'Dodo, Rise!'], counts: 'unknown' },
  { id: 'scarlet', who: 'Scarlet', ch: 0, missions: ['Scarlet Sun'], counts: 'unknown' },
  { id: 'hyde', who: 'Hyde Island', ch: 0, missions: ['Manhunt (Hyde Island)'], counts: 'unknown', note: 'Тайное задание без метки: приплыть на Hyde Island в одиночку или помочь женщине с диваном в Vice City.' },

  { id: 'shirley', who: 'Shirley', ch: 1, missions: ['Get Shirley’s Rum', 'Steal the Scooter'], counts: 'no', note: 'Только в первой главе: потом задания пропадают.' },
  { id: 'kenton', who: 'Kenton', ch: 1, missions: ['Search the Dive Sites', 'Check in with Kenton', 'Maritime Dispute'], counts: 'unknown', trophy: 'This Was No Boat Accident', note: 'Последнее задание открывается в третьей главе.', map: { categories: ['shipwreck', 'treasure'] } },
  { id: 'cal', who: 'Cal', ch: 1, missions: ['Catch a Bigger Fish'], counts: 'no', map: { categories: ['fishing'] } },
  { id: 'kirk', who: 'Kirk', ch: 1, missions: ['Search for the Skunk Ape', 'Search for Tree Effigies', 'Help Kirk Find Mr. Mangrove'], counts: 'yes', reward: '$1 000 за первое задание; выбор в Help Kirk Find Mr. Mangrove может принести $10 000.', note: 'Начало: листовка в Hamlet, одна висит в баре Skeeter’s. Последнее задание доступно только ночью.', map: { query: 'Skunk Ape' } },

  { id: 'kyle', who: 'Kyle', ch: 2, missions: ['Check Out McKittrick Farm', 'Collect Chemicals for Kyle', 'Buddy?'], counts: 'yes', where: 'McKittrick Farm, Frogswater, округ Kelly. Листовка «Pilot Wanted» висит в мотеле Starlet.', choice: 'В конце Buddy?: помочь полиции и получить $5 000 или дать Kyle победить.', reward: '$400, затем $1 000.' },
  { id: 'alvan', who: 'Alvan', ch: 2, missions: ['Gellhorn’s Missing Tourists', 'Missing Person'], counts: 'yes', note: 'Начало: объявление о пропавших в приёмной мотеля Starlet. Меток на карте нет.' },
  { id: 'moses', who: 'Moses', ch: 2, missions: ['Steal Vehicles for Moses', 'Collect Moses’ Gift'], counts: 'no' },
  { id: 'bret', who: 'Bret Vogel', ch: 2, missions: ['Veteran Hunted', 'Bret’s Target Decks'], counts: 'unknown', where: 'Хижина на севере у Mount Kalaga; точное место и момент открытия гайды описывают по-разному.', reward: '$500 и винтовка Killtelligence SM-69.', only: 'J', note: 'Первое задание начинается только за Джейсона в одиночку.', map: { categories: ['hunting'] } },
  { id: 'billy', who: 'Billy', ch: 2, missions: ['Thrillbillies', 'Twist Wrist, Smash, Grab', 'Mall Rats', 'The Impaler', 'Hometown Heroes'], counts: 'no', reward: 'Гонка по грязи: до $2 500. Mall Rats: $12 000 по одному источнику. Hometown Heroes: $10 000.', trophy: 'The Lone Rider' },

  { id: 'yago', who: 'Yago', ch: 3, missions: ['Join a Street Race', 'Bumper to Bumper', 'Race Against Yago', 'Brother to Brother'], counts: 'yes', reward: '$3 000 или $3 800 за первое место; по одному источнику, ещё и машина Yago.', note: 'Race Against Yago ограничена по времени: проходите сразу. Два задания только за Джейсона.', map: { categories: ['race', 'race-challenge'] } },
  { id: 'andy', who: 'Andy', ch: 3, missions: ['Climbing the Cellerichain', 'Pay the Cellerica Fee', 'Peach!', 'Read the Label', 'Puff Puff Pass'], counts: 'no', where: 'Дом Andy в Belville, округ Leonard.', reward: 'Read the Label: $1 800. В финале возвращают взнос $5 000 и платят $10 000.', only: 'L', trophy: 'Road to Rehabilitation' },
  { id: 'yasmani', who: 'Yasmani', ch: 3, missions: ['Yasmani’s Jewelry Jobs', 'Yasmani’s ATM Jobs', 'Yasmani’s Payday Loan Jobs', 'Steal the Gold Blammer', 'Yasmani’s Bank Jobs', 'That’s Where the Money Is…', 'Tail the Security Van'], counts: 'no', reward: '$20 000 и отмычка Snap Gun (один источник).', map: { categories: ['smash-n-grab', 'towable-atm', 'payday-loan', 'bank'] } },
  { id: 'randy', who: 'Randy', ch: 3, missions: ['Randy’s Wish List', 'Dale Mamba', 'Mansion Thrax', 'Delivery Day', 'Collect the Tempesta'], counts: 'unknown', trophy: 'Supply & Demand', map: { categories: ['vehicle-request'] } },
  { id: 'tyrone', who: 'Tyrone', ch: 3, missions: ['Take Out Kitty Litter', 'Spin On This'], counts: 'no', reward: '$2 000–2 500 за лабораторию, $10 000 за последнее задание.', trophy: 'Spin On This!', map: { categories: ['kitty-litter-lab'] } },
  { id: 'dunk', who: 'Dunk', ch: 3, missions: ['Dunk’s Robbery Tips'], counts: 'unknown' },
  { id: 'chase', who: 'Chase', ch: 3, missions: ['No Paws Clause'], counts: 'unknown', note: 'Тайное задание без метки: ночью на Mirimar Drive в Crosstown полиция окружает человека в костюме лиса.' },
  { id: 'capri', who: 'Capri P.D.', ch: 3, missions: ['By Invitation Only'], counts: 'unknown', note: 'Тайное задание без метки: сдаться полиции Capri с одной-двумя звёздами розыска.' },
  { id: 'audacity', who: 'Papa Audacity', ch: 3, missions: ['The Unknown Stuntman', 'Trial by Tire', 'Quit Your Job, Sell Your House', 'AudaCity Stunts', 'Catching a Whale', 'The Audacity'], counts: 'yes', map: { categories: ['stunt-jump'] } },

  { id: 'felipe', who: 'Felipe', ch: 4, missions: ['Bad Driver!'], counts: 'unknown', note: 'Пропадает навсегда, когда начинается миссия Power Play.', choice: 'Убить Felipe и получить $20 000 или пощадить и забрать его машину.' },
  { id: 'eddie', who: 'Eddie Acosta', ch: 4, missions: ['Attend Eddie Acosta’s Party'], counts: 'no', choice: 'Заплатить $50 000 за крипто-NFT или отказаться. По одному источнику, вложенные деньги пропадают.' },
  { id: 'pete', who: 'Pilot Pete', ch: 4, missions: ['The Last Mile: Passing the Torch', 'The Last Mile: Backseat Pilot', 'Pete’s Deliveries: Southpoint Airfield', 'Pete’s Deliveries: Avery Allen & Co.', 'Deliver Packages'], counts: 'yes', where: 'Sundown Private Airfield и Wild Hog Airfield, округ Kelly.', reward: '$12 000 и $20 000.', only: 'J' },
  { id: 'shayna', who: 'Shayna', ch: 4, missions: ['This Is a Free Call From…'], counts: 'no', only: 'L', note: 'Ограничено по времени: легко пропустить.' },
];

export const SIDE_NOTES: string[] = [
  'Для трофея Strangers & Freaks нужно закрыть восемь цепочек. Руководство прямо называет засчитываемыми Dr. Merle, Freddie, Kirk, Kyle, Alvan, Yago, Pilot Pete и Papa Audacity.',
  'Где начинается задание, известно не для всех цепочек: если издания это называют, место указано в примечании. Кнопка «На карте» открывает точки из вашей базы, которые относятся к цепочке.',
  'Три тайных задания (Hyde Island, Chase, Capri P.D.) начинаются со случайных встреч: что делать, написано в карточках этих встреч на карте.',
  'По сводке GTA 6 Atlas несколько гайдов подтверждают только четыре засчитываемые цепочки: Kirk, Kyle, Yago и Pilot Pete. Dr. Merle и Freddie называет один PowerPyx, седьмая и восьмая не подтверждены. Проверить цепочку можно по счётчику трофея до и после её последнего задания.',
  'Пропущенные необязательные задания не мешают платине и 100%.',
];
