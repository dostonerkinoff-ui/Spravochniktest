import type { Confidence, SourceId } from './types';

/**
 * Characters of the game and the performers credited for them. Names and performers follow
 * Rockstar's credits as relayed by several publications; who a character is comes from the
 * publications in `src`, retold in this app's own words. `secret` holds anything that gives
 * the story away and is shown only on request.
 */
export type CharacterGroup =
  | 'lead'
  | 'keys'
  | 'gellhorn'
  | 'vice'
  | 'crews'
  | 'megamundo'
  | 'law'
  | 'family'
  | 'strangers'
  | 'encounter'
  | 'guest'
  | 'credit'
  | 'radio';

export interface Character {
  id: string;
  /** Name as credited or as used in the game. */
  name: string;
  /** Other names: full name, nickname. */
  aka?: string;
  /** Russian spellings, used only so a Russian query finds the record. */
  ru?: string;
  group: CharacterGroup;
  /** Credited performer. */
  actor?: string;
  /** Who this is, without giving the story away. */
  bio?: string;
  /** Story spoiler; closed until asked. */
  secret?: string;
  /** Radio station, show or podcast. */
  station?: string;
  /** Side-mission line of this character. */
  side?: string;
  /** "What to do" guide of the encounter with this character. */
  event?: string;
  /** Set for the two leads: the mission letter of the character you play as. */
  plays?: 'J' | 'L';
  /** Story missions the sources name for this character, by mission name. */
  in?: string[];
  /** Words that find the character in mission, side-mission and encounter texts and on the map. */
  find?: string[];
  /** Phrases with the same word that mean somebody else, e.g. a namesake on a collectible card. */
  not?: string[];
  conf: Confidence;
  src: SourceId[];
}

export const CHARACTER_GROUPS: { id: CharacterGroup; ru: string; en: string }[] = [
  { id: 'lead', ru: 'Главные герои', en: 'Protagonists' },
  { id: 'keys', ru: 'Leonida Keys', en: 'Leonida Keys' },
  { id: 'gellhorn', ru: 'Port Gellhorn и Kelly County', en: 'Port Gellhorn and Kelly County' },
  { id: 'vice', ru: 'Vice City', en: 'Vice City' },
  { id: 'crews', ru: 'Команды и дельцы', en: 'Crews and fixers' },
  { id: 'megamundo', ru: 'Megamundo', en: 'Megamundo' },
  { id: 'law', ru: 'Полиция и власть', en: 'Police and officials' },
  { id: 'family', ru: 'Семья', en: 'Family' },
  { id: 'strangers', ru: 'Побочные задания', en: 'Side missions' },
  { id: 'encounter', ru: 'Случайные встречи', en: 'Random encounters' },
  { id: 'guest', ru: 'Гости и возвращения', en: 'Guests and returns' },
  { id: 'credit', ru: 'Остальные роли из титров', en: 'Other credited roles' },
  { id: 'radio', ru: 'Радио, подкасты и ТВ', en: 'Radio, podcasts and TV' },
];

const CAST: SourceId[] = ['ol-cast', 'beebom-cast', 'gr-cast'];
const ROLES: SourceId[] = ['gtabase-chars', 'ol-cast', 'beebom-cast'];
const NO_DETAIL = 'Роль из главного состава в титрах. Кто это по сюжету, издания пока не уточняют.';

type Extra = Partial<Omit<Character, 'id' | 'name' | 'group' | 'actor' | 'bio' | 'conf' | 'src'>> & { conf?: Confidence; src?: SourceId[] };

const slug = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function who(name: string, group: CharacterGroup, actor: string | undefined, bio: string | undefined, extra: Extra = {}): Character {
  return { id: slug(name), name, group, actor, bio, conf: 'multi', src: ROLES, ...extra };
}

const PEOPLE: Character[] = [
  // ----- protagonists -----
  who('Jason Duval', 'lead', 'Dylan Rourke', 'Вырос среди мошенников и мелких преступников, отслужил в армии и теперь работает на наркоторговцев на островах Leonida Keys. Один из двух героев, за которых вы играете: ведёт первую главу, начиная с миссии Gone Fishing.', { plays: 'J', in: ['Gone Fishing'], ru: 'Джейсон Дюваль Джейсон', find: [] }),
  who('Lucia Caminos', 'lead', 'Manni L. Perez', 'Родом из Liberty City. Попала в тюрьму, защищая семью, и хочет лучшей жизни для матери. Игра начинается с её освобождения в миссии Prologue; она ведёт большую часть второй главы.', { plays: 'L', in: ['Prologue'], ru: 'Люсия Лусия Каминос', find: [] }),

  // ----- Leonida Keys -----
  who('Brian Heder', 'keys', 'Stephen Root', 'Контрабандист старой школы, держит лодочную верфь на Leonida Keys. Пускает Jason жить в один из своих домов в обмен на помощь с должниками и даёт большинство заданий первой главы.', { ru: 'Брайан Хедер', not: ['Brian Bradley'], find: ['Brian', 'Heders'] }),
  who('Lori Heder', 'keys', 'Orlagh Cassidy', 'Третья жена Brian, вместе с ним ведёт дела на верфи. Называет себя «неофициальной тётей» Jason.', { ru: 'Лори Хедер', not: ['Lori Scott'], find: ['Lori', 'Heders'] }),
  who('Cal', 'keys', 'Bobby Moynihan', 'Друг Jason и помощник Brian. Подозрителен ко всему на свете, сидит дома и слушает переговоры береговой охраны.', { in: ['Gone Fishing', 'Feng Shui'], aka: 'Cal Hampton', ru: 'Кэл Хэмптон', side: 'cal', find: ['Cal'] }),
  who('Donnie', 'keys', 'Brad Carter', 'Пилот Brian: сбрасывает груз с воздуха. Даёт задание Clear Skies.', { in: ['Gone Fishing', 'Clear Skies'], ru: 'Донни', secret: 'В миссии Gone Fishing сброс срывается, и Jason вытаскивает Donnie из лагеря банды Kingfishers на болоте.', find: ['Donnie'] }),
  who('Arnold', 'keys', 'Caesar Samayoa', 'Давний посредник Brian. Перестал выходить на связь после стычки с бандой Kingfishers.', { in: ['Hey Arnold!'], ru: 'Арнольд', secret: 'В миссии Hey Arnold! его судьбу решает игрок.', find: ['Arnold'] }),
  who('Joey', 'keys', 'Michael S. King', 'Работает в автосервисе Coastal Auto Care, где Jason чинит свой Ganado в миссии Just a Scratch.', { in: ['Just a Scratch'], ru: 'Джоуи', find: ['Joey'] }),
  who('Mandy', 'keys', 'Lexie Shoaibi', 'Снимает жильё у Brian на Keys и неравнодушна к Jason. В миссии Pipework у неё засорилась раковина.', { in: ['Pipework'], ru: 'Мэнди', find: ['Mandy'] }),
  who('Kenton Rees', 'keys', 'Machel Montano', 'Держит дайв-туры Island Dreams на Key Lento и ищет сокровища: зовёт Jason на подводные поиски.', { in: ['Island Dreams'], ru: 'Кентон Риз', side: 'kenton', find: ['Kenton'] }),
  who('Shirley Baker', 'keys', 'Carolee Carmello', 'Соседка Jason на Key Lento. В первой главе просит о двух одолжениях; позже они недоступны.', { ru: 'Ширли', side: 'shirley', event: 'shirley', find: ['Shirley'] }),

  // ----- Port Gellhorn and Kelly County -----
  who('Vicki', 'gellhorn', 'Taryn Manning', 'Соседка Lucia по мотелю Starlet (номер 10), танцовщица в клубе Delights в Port Gellhorn. Знакомит Lucia с местными дельцами; в миссии Girls’ Trip просит достать обезболивающее.', { in: ['Girls’ Trip'], ru: 'Вики', find: ['Vicki'] }),
  who('Linda', 'gellhorn', 'Lisa Emery', 'Управляющая мотелем Starlet в округе Kelly County.', { ru: 'Линда', conf: 'single', src: ['gtabase-chars'], secret: 'В этот мотель Lucia привозит Jason восстанавливаться.', find: ['Linda'] }),
  who('Dunk', 'gellhorn', 'Brad Fleischer', 'Мелкий торговец из трейлера в Port Gellhorn, знакомый Vicki. Едет с Lucia в миссии Slam Dunk; после неё скупает товар.', { in: ['Slam Dunk'], ru: 'Данк', side: 'dunk', find: ['Dunk'] }),
  who('Dr. Bill', 'gellhorn', 'J. Anthony Crane', 'Врач на пенсии: через него Dunk доставал рецептурные обезболивающие. Появляется в миссии Slam Dunk.', { in: ['Slam Dunk'], aka: 'Doctor Bill', ru: 'доктор Билл', find: ['Dr. Bill', 'Doctor Bill'] }),
  who('Moses "Mo" Watkins', 'gellhorn', 'Aaron Morton', 'Механик из Port Gellhorn, скупает угнанные машины. После его задания в Watkins Auto Parts можно регистрировать машины.', { in: ['Moses'], ru: 'Мозес Мо Уоткинс', side: 'moses', find: ['Moses'] }),
  who('Frankie Delight', 'gellhorn', 'Eric William Morris', 'Хозяин стрип-клуба Delights в Port Gellhorn, начальник Vicki.', { ru: 'Фрэнки', conf: 'single', src: ['gtabase-chars'], find: ['Frankie'] }),
  who('Wyman', 'gellhorn', 'David Stishan', 'Хозяин автосвалки Wyman’s World Auto Salvage Co.', { ru: 'Уайман', conf: 'single', src: ['gtabase-chars'], find: ['Wyman'] }),
  who('Raymond', 'gellhorn', 'Jaime Lincoln Smith', 'Держит наркопритон и связан с бандой San4San.', { ru: 'Рэймонд', conf: 'single', src: ['gtabase-chars'], find: ['Raymond'] }),

  // ----- Vice City -----
  who('Boobie Ike', 'vice', 'Mike Forbs', 'Местная легенда Vice City: недвижимость, стрип-клуб Jack of Hearts и студия звукозаписи. Вместе с Dre’Quan владеет лейблом Only Raw Records.', { ru: 'Буби Айк', find: ['Boobie'] }),
  who('Dre’Quan', 'vice', 'Naiqui Macabroad', 'Уличный делец, который всегда хотел в музыку: с Boobie Ike ведёт лейбл Only Raw Records. В его клуб герои попадают в миссии Welcome to Vice City, первой в третьей главе.', { in: ['Welcome to Vice City'], aka: 'Dre’Quan Priest, Dre\'Quan', ru: 'Дрекван Прист', find: ['Dre’Quan', "Dre'Quan"] }),
  who('Bae-Luxe', 'vice', 'Hood Brat', 'Половина рэп-дуэта Real Dimez, подписанного на Only Raw Records.', { aka: 'Real Dimez', ru: 'Бэй-Люкс', find: ['Bae-Luxe', 'Real Dimez'] }),
  who('Roxy Rashad', 'vice', 'Krissy Celess', 'Вторая половина Real Dimez. Дружит с Bae-Luxe со школы: начинали с того, что трясли местных торговцев.', { aka: 'Real Dimez', ru: 'Рокси Рашад', find: ['Roxy'] }),
  who('DWNPLY', 'vice', 'Denzel Curry', 'Рэпер из Vice City: несколько лет назад записал хит с Real Dimez. Гость подкаста Drunk Kings.', { ru: 'Даунплей', find: ['DWNPLY'] }),
  who('Katerina Rosselli', 'vice', 'Edwina Rai', 'Kat сидела с Lucia в одной камере, теперь она девушка Mattia Tauro и ждёт ребёнка. Герои встречаются с ней на яхте в миссии Day Release.', { in: ['Day Release'], aka: 'Kat', ru: 'Катерина Росселли Кэт', find: ['Kat', 'Katerina'] }),
  who('Mattia Tauro', 'vice', 'Massi Pregoni', 'Состоятельный парень Kat со связями среди влиятельных людей; работает на Giorgio Gallo. Его предложение запускает миссию Tourist Trap.', { in: ['Day Release', 'Tourist Trap'], ru: 'Маттиа Тауро', find: ['Mattia'] }),
  who('Giorgio Gallo', 'vice', 'Sergio Castellitto', 'Богатый судовладелец из Vice City, начальник Mattia.', { ru: 'Джорджо Галло', conf: 'single', src: ['gtabase-chars'], find: ['Giorgio', 'Gallo'] }),
  who('Vinny Capsik', 'vice', 'Roger Wayne', 'Один из трёх специалистов, которые работают с Giorgio Gallo в поздней главе.', { ru: 'Винни Капсик', conf: 'single', src: ['gtabase-chars'], find: ['Vinny'] }),
  who('Benedict Halifax', 'vice', 'Ian Scott McGregor', 'Торговец антиквариатом, выдаёт себя за британца. Работает с Evelyn Andrews в Capri; герои знакомятся с ним в миссии Dubious Provenance.', { in: ['Dubious Provenance'], ru: 'Бенедикт Галифакс', conf: 'single', src: ['gtabase-chars'], find: ['Benedict', 'Halifax'] }),
  who('Evelyn Andrews', 'vice', 'Anne Carney', 'Хозяйка антикварного магазина Evelyn Andrews Antiques в Capri. Участвует в сделке со статуей в миссии Dubious Provenance.', { in: ['Dubious Provenance'], ru: 'Эвелин Эндрюс', conf: 'single', src: ['gtabase-chars'], find: ['Evelyn'] }),
  who('Abraham Gonzalez', 'vice', 'Nick Pupo', 'Адвокат из Vice City, фирма Lucretia Law Group.', { aka: 'Abe Gonzalez', ru: 'Абрахам Эйб Гонсалес', conf: 'single', src: ['gtabase-chars'], find: ['Abe', 'Abraham'] }),
  who('Santino', 'vice', 'Samuel Maria Gomez', 'Консьерж отеля Y Hotel на Ocean Beach, куда переезжают герои.', { ru: 'Сантино', conf: 'single', src: ['gtabase-chars'], find: ['Santino'] }),
  who('Manuel', 'vice', undefined, 'Знакомый Dre’Quan: добавляет Jason в чат уличных гонщиков Hit ’n’ Run VC.', { ru: 'Мануэль', conf: 'single', src: ['gtabase-chars'], find: ['Manuel'] }),

  // ----- crews -----
  who('Raul Bautista', 'crews', 'Manny Perez', 'Опытный грабитель банков: ищет людей, готовых рисковать ради большого куша, и собирает команду для дела в Sinfrontera National Bank.', { in: ['Sinfrontera National Bank'], ru: 'Рауль Баутиста', find: ['Raul'] }),
  who('Karim', 'crews', 'Rafi Silver', 'Из команды Raul: отвечает за снаряжение и технику.', { ru: 'Карим', conf: 'single', src: ['gtabase-chars'], find: ['Karim'] }),
  who('Andrea', 'crews', 'Christine Spang', 'Из команды Raul: помогает готовить ограбление Sinfrontera.', { ru: 'Андреа', conf: 'single', src: ['gtabase-chars'], find: ['Andrea'] }),
  who('Felipe', 'crews', 'Alfredo Diaz', 'Из команды Raul: занят подготовкой перед банком.', { side: 'felipe', ru: 'Фелипе', conf: 'single', src: ['gtabase-chars'], find: ['Felipe'] }),
  who('Nicole Park', 'crews', 'Sierra Katow', 'Специалист по безопасности, знает системы банка Sinfrontera. Raul хочет заполучить её в команду.', { ru: 'Николь Пак', conf: 'single', src: ['gtabase-chars'], not: ['Delights card: Nicole', 'Nicole card'], find: ['Nicole'] }),
  who('Kordell Grant', 'crews', 'Michael Jai White', 'Бодибилдер, руководит собственной командой: она собирается в зале Ajax Gym на Washington Beach.', { ru: 'Корделл Грант', find: ['Kordell'] }),
  who('Nathan "Nate" Bozer', 'crews', 'Brendan Sagalow', 'Бодибилдер из зала Ajax Gym, человек Kordell Grant.', { in: ['Making Gainz'], ru: 'Нейт Нейтан Бозер', secret: 'В миссии Making Gainz в четвёртой главе Lucia втирается к нему в доверие, чтобы попасть в команду Kordell.', find: ['Nate'] }),
  who('Francisco "Cisco" Delgado', 'crews', 'Mario D’Leon', 'Бодибилдер из команды Kordell Grant.', { ru: 'Франсиско Сиско Дельгадо', conf: 'single', src: ['gtabase-chars'], find: ['Cisco'] }),

  // ----- Megamundo -----
  who('Valentina', 'megamundo', 'Josephine Phoenix', 'Нанимает Jason и Lucia сопроводить Andrés de León в здание Megamundo.', { ru: 'Валентина', conf: 'single', src: ['gtabase-chars'], find: ['Valentina'] }),
  who('Andrés de León', 'megamundo', 'J. Eddie Martinez', 'Состоятельный человек, связанный с компанией Megamundo, знакомый Valentina. Приезжает на открытие её штаб-квартиры.', { aka: 'Andres de Leon', ru: 'Андрес де Леон', conf: 'single', src: ['gtabase-chars'], find: ['Andrés', 'Andres'] }),
  who('Petra Navarro', 'megamundo', 'Elaine Del Valle', 'Операционный директор Megamundo. Знакомится с героями через Valentina.', { ru: 'Петра Наварро', conf: 'single', src: ['gtabase-chars'], find: ['Petra'] }),
  who('Rafa de León Navarro', 'megamundo', 'Sebastian Montañez', 'Сын Andrés и Petra: не отрывается от игр на своём iFruit.', { aka: 'Rafa', ru: 'Рафа', conf: 'single', src: ['gtabase-chars'], find: ['Rafa'] }),

  // ----- police and officials -----
  who('Captain Aldo Méndez', 'law', 'Chris McKinney', 'Офицер полиции Vice City. Появляется в миссии Tourist Trap.', { in: ['Tourist Trap'], aka: 'Aldo Mendez', ru: 'капитан Альдо Мендес', secret: 'Издания называют его главным злодеем сюжета.', find: ['Méndez', 'Mendez'] }),
  who('Deputy Sarah Fitzroy', 'law', 'Kelly Grago', 'Судя по званию, помощник шерифа. Кто она по сюжету, издания пока не уточняют.', { ru: 'Сара Фицрой', conf: 'single', src: CAST, find: ['Fitzroy'] }),
  who('Counselor Stefanie Gates', 'law', 'Kimberly S. Fairbanks', 'Соцработник службы исполнения наказаний Leonida.', { aka: 'Stefanie Gates', ru: 'Стефани Гейтс', conf: 'single', src: ['gtabase-chars'], find: ['Gates'] }),

  // ----- family -----
  who('Mia Caminos', 'family', 'Roselyn Sanchez', 'Мать Lucia. Работает с недвижимостью и открыла своё дело в Vice City.', { ru: 'Миа Каминос', find: ['Mia'] }),
  who('Lorena Caminos', 'family', 'Yadira Correa', 'Носит фамилию Lucia; кем она ей приходится, издания пока не уточняют.', { ru: 'Лорена Каминос', conf: 'single', src: CAST, find: ['Lorena'] }),
  who('Tomas Caminos', 'family', undefined, 'Член семьи героев. Кто он, раскрывается по сюжету.', { ru: 'Томас Каминос', secret: 'Сын Jason и Lucia. По одному изданию, Jason не знал о нём, пока Lucia не оказалась в тюрьме.', conf: 'single', src: ['gtabase-chars'], find: ['Tomas', 'Tomás'] }),
  who('Shayna', 'family', 'Lindsey Akers', 'Подруга Lucia по тюрьме: пишет ей после освобождения.', { ru: 'Шейна', side: 'shayna', conf: 'single', src: ['gtabase-chars'], find: ['Shayna'] }),

  // ----- side missions -----
  who('Bret Vogel', 'strangers', 'Jariko Denman', 'Основатель и глава Killtelligence, фирмы для охотников. Даёт охотничьи задания.', { ru: 'Брет Фогель', side: 'bret', conf: 'single', src: ['gtabase-chars'], find: ['Bret'] }),
  who('Papa Audacity', 'strangers', 'Brian Furey', 'Каскадёр-сорвиголова, лицо собственной марки AudaCity.', { ru: 'Папа Одасити', side: 'audacity', conf: 'single', src: ['gtabase-chars'], find: ['Audacity'] }),
  who('Yago Jiménez', 'strangers', 'Victor Almanzar', 'Уличный гонщик: Jason садится за руль его Annis Elegy ’90.', { aka: 'Yago Jimenez', ru: 'Яго Хименес', side: 'yago', conf: 'single', src: ['gtabase-chars'], find: ['Yago'] }),
  who('Yasmani Cabrera', 'strangers', 'Hiram Delgado', 'С третьей главы раздаёт задания на ограбления, в том числе ювелирных магазинов.', { ru: 'Ясмани Кабрера', side: 'yasmani', conf: 'single', src: ['gtabase-chars'], find: ['Yasmani'] }),
  who('Randy Kozlov', 'strangers', 'Serge Didenko', 'Заказывает машины по списку Randy’s Wish List: их нужно угнать и пригнать ему.', { ru: 'Рэнди Козлов', side: 'randy', src: ['gtabase-chars', 'ol-cast', 'scoop-enc'], find: ['Randy'] }),
  who('Pilot Pete', 'strangers', 'Carl Palmer', 'В четвёртой главе предлагает Jason задания по доставке грузов с воздуха.', { ru: 'пилот Пит', side: 'pete', conf: 'single', src: ['gtabase-chars'], find: ['Pilot Pete'] }),
  who('Tyrone Russo', 'strangers', 'Taylor Novak', 'Даёт цепочку заданий Strangers & Freaks.', { ru: 'Тайрон Руссо', side: 'tyrone', conf: 'single', src: ['gtabase-chars'], find: ['Tyrone'] }),
  who('Andy', 'strangers', 'Mallory Wu', 'Даёт цепочку заданий Strangers & Freaks.', { ru: 'Энди', side: 'andy', conf: 'single', src: ['gtabase-chars'], find: ['Andy'] }),
  who('Billy', 'strangers', 'Spenser Granese', 'Даёт цепочку заданий Strangers & Freaks.', { ru: 'Билли', side: 'billy', conf: 'single', src: ['gtabase-chars'], find: ['Billy'] }),
  who('Dr. Merle', 'strangers', 'Pat Dwyer', 'Самозваный «доктор наук» и противник смыва в туалетах: расследует заговор вокруг некоего Node.', { ru: 'доктор Мерл', side: 'merle', event: 'final-flush', conf: 'single', src: ['gtabase-chars'], find: ['Merle'] }),
  who('Kirk', 'strangers', 'Jim Burke', 'Чудаковатый охотник с изуродованным лицом, одержим поисками Skunk Ape.', { ru: 'Кирк', side: 'kirk', event: 'skunk-ape-quest', conf: 'single', src: ['gtabase-chars'], find: ['Kirk'] }),
  who('Mister Mangrove', 'strangers', undefined, 'Так Kirk называет Skunk Ape, за которым охотится.', { aka: 'Mr. Mangrove, Skunk Ape', ru: 'мистер Мангров скунсовая обезьяна', event: 'skunk-ape-sighting', conf: 'single', src: ['gtabase-chars'], find: ['Mangrove'] }),
  who('Alvan West', 'strangers', 'David Beach', 'Его голос отвечает на горячей линии округа Kelly County, указанной в объявлениях о пропавших.', { ru: 'Алван Уэст', side: 'alvan', event: 'missing-tourists', conf: 'single', src: ['gtabase-chars'], find: ['Alvan'] }),
  who('Kyle McKittrick', 'strangers', 'Jared Canfield', 'Пилот-опылитель с фермы McKittrick Farm рядом с мотелем Starlet.', { aka: 'Kyle', ru: 'Кайл Маккиттрик', side: 'kyle', event: 'kyle-returns', conf: 'single', src: ['gtabase-chars'], not: ['Kyle Lewicki'], find: ['Kyle'] }),
  who('Freddie', 'strangers', 'Freddie Gibbs', 'Выживальщик и подкастер: живёт в укреплённом лагере на севере Leonard County и ведёт подкаст The Safe Trap.', { ru: 'Фредди', side: 'freddie', station: 'The Safe Trap', find: ['Freddie'] }),
  who('Mother Dodo Yvonne', 'strangers', 'Kit Flanagan', 'Глава движения защитников животных Dodos Rising: за ней стоят протесты, с которыми сталкиваются герои.', { aka: 'Yvonne, Dodos Rising', ru: 'Ивонн мать Додо', side: 'dodos', event: 'polar-bear', conf: 'single', src: ['gtabase-chars'], find: ['Yvonne'] }),
  who('Dodo Noah', 'strangers', 'Zane Pais', 'Активист Dodos Rising, ведёт демонстрацию в защиту животных.', { aka: 'Noah, Dodos Rising', ru: 'Ной Додо', side: 'dodos', conf: 'single', src: ['gtabase-chars'], not: ['Noah Marcus'], find: ['Noah'] }),
  who('Dodo Rosebud', 'strangers', 'Alexandra Zellerbach', 'Активистка Dodos Rising, защищает морских животных.', { aka: 'Rosebud, Dodos Rising', ru: 'Роузбад Додо', side: 'dodos', conf: 'single', src: ['gtabase-chars'], find: ['Rosebud'] }),
  who('Dodo Tyler', 'strangers', 'Niguel Quinn', 'Активист Dodos Rising, выступает против добычи газа гидроразрывом; действует вместе со Steve.', { aka: 'Tyler, Dodos Rising', ru: 'Тайлер Додо', side: 'dodos', conf: 'single', src: ['gtabase-chars'], find: ['Tyler'] }),
  who('Dodo Steve', 'strangers', 'Gunnar Manchester', 'Активист Dodos Rising, напарник Tyler.', { aka: 'Steve, Dodos Rising', ru: 'Стив Додо', side: 'dodos', conf: 'single', src: ['gtabase-chars', 'beebom-cast'] }),
  who('Scarlet Sun', 'strangers', undefined, 'Называет себя экстрасенсом и держит палатку «очищения ауры».', { aka: 'Scarlet', ru: 'Скарлет Сан', side: 'scarlet', conf: 'single', src: ['gtabase-chars'], find: ['Scarlet'] }),
  who('Rita', 'strangers', undefined, 'Гадалка из приметного дома в Grayson: предлагает Jason и Lucia сеанс.', { ru: 'Рита гадалка', conf: 'single', src: ['gtabase-chars'], find: ['Rita'] }),
  who('Eddie Acosta', 'strangers', undefined, 'Криптоэнтузиаст из отеля Y Hotel на Ocean Beach: Jason сталкивается с ним там.', { ru: 'Эдди Акоста', side: 'eddie', conf: 'single', src: ['gtabase-chars'], find: ['Eddie'] }),
  who('Jose Bermudez', 'strangers', undefined, 'Старик, который выпивает у мемориала Friends of Freedom в центре Vice City.', { ru: 'Хосе Бермудес', conf: 'single', src: ['gtabase-chars'], find: ['Bermudez'] }),

  // ----- random encounters -----
  who('Chase', 'encounter', undefined, 'Человек в костюме лиса, которого ночью окружает полиция в районе Crosstown.', { ru: 'Чейз лис фурри', side: 'chase', event: 'no-paws-clause', src: ['gtabase-paws', 'gfin-paws'] }),
  who('Bud', 'encounter', undefined, 'Стоит на крыше пикапа и кричит в небо: ждёт пришельцев.', { ru: 'Бад охотник за пришельцами', event: 'bud', conf: 'community', src: ['scoop-enc'] }),
  who('Sal', 'encounter', undefined, 'Раненый мужчина из Port Gellhorn: просит подвезти и помочь в одном деле.', { ru: 'Сэл', event: 'sal-revenge', conf: 'single', src: ['scoop-enc'] }),
  who('Harper', 'encounter', undefined, 'Девушка, которая прячется в вашей машине: за ней следят.', { ru: 'Харпер', event: 'harper', conf: 'single', src: ['scoop-enc'] }),
  who('Gene', 'encounter', undefined, 'Голый мужчина у дороги, который просит его подвезти.', { ru: 'Джин голый', event: 'gene', conf: 'single', src: ['scoop-enc'] }),
  who('Caleb', 'encounter', undefined, 'Пьяный тракторист: просит сесть за руль вместо него.', { ru: 'Калеб тракторист', event: 'caleb-tractor', conf: 'single', src: ['scoop-enc'] }),
  who('Beefslap', 'encounter', undefined, 'Стоит на крыше сломанной машины и просит подбросить до трассы.', { ru: 'Бифслэп', event: 'beefslap', conf: 'single', src: ['scoop-enc'] }),
  who('Zeke and Pimple', 'encounter', undefined, 'Двое подвыпивших деревенских парней, которые стреляют по мишеням в глуши.', { aka: 'Zeke, Pimple', ru: 'Зик и Пимпл', event: 'zeke-pimple', conf: 'single', src: ['scoop-enc'] }),
  who('Jimmy, the sea captain', 'encounter', undefined, 'Пьяный моряк с гарпунным ружьём: пристаёт к посетителям бара на Key Lento.', { aka: 'Jimmy', ru: 'Джимми капитан моряк', event: 'jimmy-speargun', conf: 'single', src: ['scoop-enc'] }),
  who('Alan Coleman', 'encounter', undefined, 'После аварии не может найти жену Janet.', { aka: 'Alan, Janet Coleman', ru: 'Алан Коулман Джанет', event: 'alan-wife', conf: 'single', src: ['scoop-enc'] }),
  who('Dumpster Lawyer', 'encounter', undefined, 'Человек в костюме и бабочке, который высовывается из мусорного бака и называет себя юристом.', { aka: 'Dumpster Man', ru: 'юрист из мусорного бака', event: 'dumpster-lawyer', src: ['ppx-lawyer', 'scoop-enc'] }),
  who('Beelzebub and Dave', 'encounter', undefined, 'Двое металлистов из гаража на севере Port Gellhorn.', { aka: 'Beelzebub, Dave, Circles of Hell', ru: 'Вельзевул и Дэйв металлисты', event: 'satan', src: ['keen-satan', 'gtabase-satan'] }),

  // ----- guests and returning characters -----
  who('The Hitman', 'guest', 'Michael Hollick', 'Появляется ближе к концу сюжета.', { ru: 'киллер наёмник', secret: 'Издания связывают его с Niko Bellic из GTA IV: роль исполняет тот же актёр. По одному изданию, он никого не убивал с 2012 года.', find: ['Hitman'] }),
  who('Jimmy De Santa', 'guest', 'Danny Tamberelli', 'Сын Michael из GTA V: возвращается в эпизодической роли.', { ru: 'Джимми Де Санта', conf: 'single', src: ['beebom-cast'], find: ['Jimmy De Santa'] }),
  who('Dardan', 'guest', 'Jake Ventimiglia', 'Персонаж из албанской линии GTA IV; здесь его играет другой актёр.', { ru: 'Дардан', conf: 'single', src: ['beebom-cast'], find: ['Dardan'] }),
  who('Bledar', 'guest', 'Gabriel Furman', 'Албанский персонаж из полного списка ролей; подробностей издания не приводят.', { ru: 'Бледар', conf: 'single', src: ['beebom-cast'], find: ['Bledar'] }),
  who('Little Sam', 'guest', 'Little Sam', 'Уборщик в одной из миссий третьей главы с Boobie Ike. По одному изданию, это камео сооснователя Rockstar Sam Houser.', { ru: 'маленький Сэм Хаузер', conf: 'single', src: ['beebom-cast'] }),
  who('Mitico Mario', 'guest', 'Bad Bunny', 'Роль из полного списка; кто это по сюжету, издания не уточняют.', { conf: 'single', src: CAST }),
  who('Andre Ye', 'guest', 'Bobby Lee', 'Роль из полного списка; актёр известен как стендап-комик.', { conf: 'single', src: CAST }),
  who('Maleek Rivers', 'guest', 'Tyreek Hill', 'Роль из полного списка; исполняет игрок NFL.', { conf: 'single', src: CAST }),
  who('Arlo', 'guest', 'Dada 5000', 'Роль из полного списка; подробностей издания не приводят.', { conf: 'single', src: CAST }),
  who('The Pianist', 'guest', 'Scott Storch', 'Роль из полного списка; исполняет музыкальный продюсер.', { ru: 'пианист', conf: 'single', src: CAST }),
  who('Kodak Black', 'guest', 'Kodak Black', 'Рэпер в роли самого себя; ведёт станцию The Sniper of La Perle.', { station: 'The Sniper of La Perle', src: CAST }),
  who('Sexyy Red', 'guest', 'Sexyy Red', 'В роли самой себя.', { conf: 'single', src: CAST }),
  who('Big Mike', 'guest', 'Big Mike', 'В роли самого себя.', { conf: 'single', src: CAST }),
  who('Bodega', 'guest', 'Bodega the DJ', 'Роль из полного списка; подробностей издания не приводят.', { conf: 'single', src: CAST }),
  who('Wax', 'guest', 'Cardo Got Wings', 'Роль из полного списка. В подкасте Drunk Kings участник по имени Wax указан как он сам: издания здесь расходятся.', { conf: 'disputed', src: CAST }),

  // ----- main cast with no published role -----
  ...(
    [
      ['Raina Koleva', 'Oksana Grishina', 'Раина Колева'],
      ['César Navarro', 'Anthony Ruiz', 'Сесар Наварро'],
      ['Gustavo Herrera', 'Josue Gutierrez', 'Густаво Эррера'],
      ['KD', 'Jordan J. Adams', 'Кей-Ди'],
      ['Omar Dawoud', 'Barzin Akhavan', 'Омар Дауд'],
      ['Liz Jackson', 'Tifané Williams', 'Лиз Джексон'],
      ['Kevin Kueh', 'Abraham Lim', 'Кевин Куэ'],
    ] as const
  ).map(([name, actor, ru]) => who(name, 'credit', actor, NO_DETAIL, { ru, conf: 'single', src: CAST })),
];

/** Roles that appear only as a line in the full cast list of one publication. */
const CREDITS: [string, string][] = [
  ['Donatello Lambrini', 'Alex Boniello'], ['Donatello’s Assistant', 'Aaron Vargas'], ['Danny the Night Manager', 'Adrián Alvarado'], ['Rocky Chavez', 'Alain Uy'],
  ['Kent Andrews', 'Alex Emanuel'], ['Cassie the Pillar', 'Alexandra Templer'], ['Marissa Tercio', 'Ali Hoffmann'], ['Annabelle', 'Alix Elias'],
  ['Officer Jackson', 'Almeria Campbell'], ['Peewees Squatter', 'Amen Igbinosun'], ['Isabella Brady', 'Anna Eilinsfeld'], ['Senator Camila Fuentes', 'Annie Henk'],
  ['Cameron', 'Anthony Dasilva'], ['Percy', 'Anthony Robert Grasso'], ['Kamal', 'Arron Lloyd'], ['Tip Dollaz', 'Barron B. Bass'], ['Bianca Celestino', 'Belén Cusi'],
  ['Dodo Jeff', 'Ben Fine'], ['Sam', 'Betsy Helmer'], ['Cullen', 'Brandon Zelman'], ['Parole Officer Walsh', 'Brian Dykstra'], ['Judd Beaven', 'Brian Hansbury'],
  ['Zaria "Ri Ri" Luckett', 'Brigitte Madera'], ['Royce Jones', 'Charles S. Holt'], ['Peggy', 'Cheryl Stern'], ['EJ', 'Christian Clements'], ['Nayib', 'Christopher Tramantana'],
  ['Megan the Pillar', 'Cilda Shaur'], ['Brittney', 'Clarissa Thibeaux'], ['Sergeant Pete Galeki', 'Corey Sorenson'], ['Sparky', 'Daniel Walton'], ['Pineapples', 'Danny Bolero'],
  ['BootyBang Director', 'David Ebert'], ['Zeek', 'David J. Cork'], ['Bush', 'David the OH Oliver'], ['Gil Reynolds', 'Davram Stiefler'], ['Jacki', 'Devin Kessler'],
  ['Vypertec-100', 'Donald Chang'], ['Marcel', 'Donathan Walters'], ['Ernesto', 'Ed Trucco'], ['Leif Åland', 'Edward Akrout'], ['Felix the Ex', 'Eli Kennedy'],
  ['Jenna the Whisper', 'Emily Dayton Evans'], ['Alicia', 'Emily McMurtry'], ['Erjon', 'Franco Maicas'], ['Terro', 'G.K. Umeh'], ['Janice', 'Gemma Dawson'],
  ['Officer Miguel Castro', 'Gene Gabriel'], ['Natalie the Pillar', 'Grasie Mercedes'], ['Dante Fresh', 'Haas Manning'], ['Jaylah', 'Heather Alicia Simms'], ['Rhonda', 'Holly Stevenson'],
  ['Bert', 'Holter Graham'], ['Mona', 'Ivana Barnes'], ['Dodo Jeremy', 'Jacque Laon Horton II'], ['Lucky', 'Jake Ryan Lozano'], ['Jasir', 'Jay Vigliucci'],
  ['Cecilia Richardson (Real)', 'Jennifer Jiles'], ['Joe Laurino', 'Jimmy Palumbo'], ['Jalen Wang', 'John-Henry Hirozawa'], ['Rolo Cristóbal', 'Jose Febus'], ['Manny Muscles', 'Joshua Grosso'],
  ['Yolanda', 'Kai Heath'], ['Lauren the Whisper', 'Kelsey Lea Jones'], ['Danica Howard', 'Lana Autumn Schupbach'], ['Shanese', 'Latonia Phipps'], ['Cecilia Richardson (Fake)', 'Leah Loftin'],
  ['Chester', 'Lucas Dixon'], ['Rodney', 'Luigi Sottile'], ['Officer Gutierrez', 'Luis Vega'], ['Dook', 'Maleek Rae'], ['Marv', 'Mandal Man'], ['Viper', 'Maria Del Mar Gonzalez'],
  ['Levi', 'Matt Van Orden'], ['Hank', 'Matt Walton'], ['Hugo el Capitan', 'Matthew J. Harris'], ['Celine', 'Mia Matthews'], ['Kai', 'Michael Giese'], ['Abel', 'Michael Lynche'],
  ['Paulo Jimenez', 'Mike Smith Rivera'], ['Cerise', 'Nichole Galicia'], ['Drunk Aussie', 'Nick Atkinson'], ['Burim', 'Nickola Shreli'], ['Priscilla Pace', 'Oriana Lada'],
  ['Maryam Ansari', 'Pooya Mohseni'], ['Roscoe', 'Quaz Degraft'], ['Pooch', 'Ralph Adriel Johnson'], ['Monterossa', 'Raymond Neil Hernandez'], ['Debora', 'Riley Noland'],
  ['Jerry Turner', 'RJ Brown'], ['Pablo', 'Rob Raco'], ['Elonzo', 'Rodrigo Lopresti'], ['Marco', 'Roy Jackson'], ['Andrew from Chuck’s', 'Ryan Lee Dunlap'], ['Ricky', 'Sage Ftacek'],
  ['Ali', 'Sahra Mellesse'], ['Sir Todd Bancroft', 'Seán Mahon'], ['Bones', 'Sebastián Arroyo'], ['Briana', 'Shannon Condon'], ['Emelda', 'Susanna Guzman'],
  ['Bailey the Pillar', 'Tess Marshall'], ['Sasha', 'Tianna Mendez'], ['Dorean', 'Tina Johnson'], ['Doug', 'Tommy Buck'], ['Samantha', 'Valerie Chandler'],
  ['Lexy Campbell', 'Viviana Cleveland'], ['Lavaughn', 'Will Cobbs'], ['Ian', 'Will Meyers'], ['Sam the Bookie', 'Troy Hall'],
];

/** Hosts, DJs, podcast and TV voices: [name in the game, performer, station or show]. */
const ON_AIR: [string, string, string][] = [
  ['Burna', 'Burna Boy', 'AfroBank FM'], ['Palmsy', 'Jay Donaldson', 'AfroBank FM'],
  ['MW', 'Morgan Wallen', 'Back Country Radio'], ['Delta Dawne', 'Lana Del Rey', 'Back Country Radio'], ['Mud Dog Mike', 'Jeremy Dufrene', 'Back Country Radio'],
  ['DJ Seth', 'Seth Troxler', 'CircoLoco Records Radio'], ['DJ Antonio', 'Antonio Carbonaro', 'CircoLoco Records Radio'],
  ['El Martillo', 'Bad Bunny', 'Cocoteo FM'], ['La Gata', 'RaiNao', 'Cocoteo FM'],
  ['Trina', 'Trina', 'Dirty South Classics'], ['Trick Daddy', 'Trick Daddy', 'Dirty South Classics'], ['Gucci Mane', 'Gucci Mane', 'Dirty South Classics: The Tap In'],
  ['Doug Van Dyke', 'Doug Stanhope', 'Emotion 98.3'],
  ['Robyn', 'Robyn', 'Flash FM'], ['Alex Consani', 'Alex Consani', 'Flash FM'],
  ['DJ Buddy', 'Buddy Guy', 'Gloriana Blues Radio'], ['DJ Keith', 'Keith Richards', 'Gloriana Blues Radio'],
  ['Chilli', 'Chilli', 'Honey FM'], ['T-Boz', 'T-Boz', 'Honey FM'], ['Liquid Wilson', 'Craig Robinson', 'Honey FM: Liquid City'],
  ['DJ Dicky', 'Jeremy Irons', 'Kaleidoscope FM'],
  ['DJ Randy', 'Randy Brecker', 'Leonida Jazz Radio'], ['DJ Stanley', 'Stanley Clarke', 'Leonida Jazz Radio'], ['Yussef Dayes', 'Yussef Dayes', 'Leonida Jazz Radio: The Nook'],
  ['Emilio', 'Emilio Estefan', 'Radio La Ola'], ['Gloria', 'Gloria Estefan', 'Radio La Ola'],
  ['Adrian Sherwood', 'Adrian Sherwood', 'Radio On-U'],
  ['Harrison', 'The Dare', 'Stockyard FM'], ['Victoria', 'PinkPantheress', 'Stockyard FM'],
  ['Yuja', 'Yuja Wang', 'Symphony FM'],
  ['DJ Kerry', 'Kerry King', 'The Chamber 106.6'], ['DJ Tom', 'Tom Araya', 'The Chamber 106.6'], ['Big Fan Brian', 'Brian Posehn', 'The Chamber 106.6'],
  ['DJ Pretzel', 'Sandro Isaack', 'The Vault Radio'],
  ['DJ Al', '"Weird Al" Yankovic', 'Vice City FM'], ['Madame Brigitte', 'Brigitte Nielsen', 'Vice City FM'],
  ['DJ JT', 'JT', 'Vice City Rap Radio'], ['DJ Stevie J', 'DJ Stevie J', 'Vice City Rap Radio'], ['Charlamagne', 'Charlamagne tha God', 'Vice City Rap Radio: Early AF'], ['Ivy', 'Ivy Rivera', 'Vice City Rap Radio: Early AF'],
  ['The Buck', 'Lindsey Buckingham', 'V-Rock'], ['Skipper McD', 'Michael McDonald', 'V-Rock'],
  ['Gilles Peterson', 'Gilles Peterson', 'Worldwide FM'],
  ['Dr. Nita', 'Anitta', 'The Wipe Talk Radio: Ask Dr. Nita'], ['Enrique "El Enigma" Romero', 'John Leguizamo', 'The Wipe Talk Radio: El Otro Lado'], ['Tish', 'Janelle James', 'The Wipe Talk Radio: She Got Assets'],
  ['Richard Bastion', 'Jason Sudeikis', 'WKTT Talk Radio: The Richard Bastion Show'], ['Dominic "The Brick" Brizzolato', 'Stavros Halkias', 'WKTT Talk Radio: Hit the Bricks'], ['Marie', 'Sarah Sherman', 'WKTT Talk Radio'], ['DeLord Nathan Alford', 'Carl Tart', 'WKTT Talk Radio: Hit the Bricks, звонит в эфир'], ['Bobby', 'Barbie Ferreira', 'The Wipe Talk Radio: Ask Dr. Nita, звонит в эфир'],
  ['DJ EFN', 'DJ EFN', 'Подкаст Drunk Kings'], ['N.O.R.E.', 'N.O.R.E.', 'Подкаст Drunk Kings'], ['The Alchemist', 'The Alchemist', 'Подкаст The Safe Trap'],
  ['Narrator', 'Billy Corben', 'Подкаст Vice City True Stories'],
  ['Dr. Ray DeAngelo Harris', 'J.B. Smoove', 'ТВ: The Doctor Will See You Now'], ['Officer Buttski', 'Henry Zebrowski', 'ТВ: Macca’s Magical Smoke Boat Tour'], ['Macca the Gator', 'Darius Marquis Johnson', 'ТВ: Macca Friends'],
];

/**
 * Story missions that involve a character, by character name. Taken from the mission list of
 * GTA Wiki: the mission's description names the character, or the mission sits under the
 * character's heading as its giver. The page was read twice, forwards (mission by mission) and
 * backwards (name by name); a link is kept only where both readings agree.
 */
const APPEARS: Record<string, string[]> = {
  'Brian Heder': ['Unwanted Attention', 'Lab Fees', 'Pipework', 'Hey Arnold!', 'Down to Earth', 'Clear Skies', 'Swamped', 'Don Gone', 'Meet the Heders', 'Company Property'],
  'Lori Heder': ['Swamped', 'Meet the Heders'],
  Cal: ['Gone Fishing', 'Unwanted Attention', 'Hey Arnold!', 'Feng Shui', 'Recalibration', 'Tourist Trap', 'Dealer’s Choice'],
  Donnie: ['Gone Fishing', 'Clean Up After Donnie', 'Clear Skies', 'Swamped', 'Don Gone'],
  Arnold: ['Hey Arnold!'],
  Joey: ['Just a Scratch'],
  Mandy: ['Pipework'],
  'Kenton Rees': ['Island Dreams'],
  'Katerina Rosselli': ['Coming Home', 'Day Release', 'Tourist Trap', 'VC Baby'],
  'Mattia Tauro': ['Coming Home', 'Day Release', 'Tourist Trap', 'Starting From Zero', 'VC Baby'],
  'Captain Aldo Méndez': ['What’s in the Bag?', 'Bricked Up', 'Sunset', 'Protective Custody'],
  Vicki: ['Girls’ Trip', 'Afternoon Delight'],
  Dunk: ['Girls’ Trip', 'Slam Dunk'],
  'Dr. Bill': ['Slam Dunk'],
  'Moses "Mo" Watkins': ['Moses', 'Daily Driver'],
  'Dre’Quan': ['Coffee Break', 'Checking Out', 'Welcome to Vice City', 'Dealer’s Choice', 'Top Billing', 'Ride or Die', 'Cooties', 'Photo/Shoot', 'Watch It', 'Fresh Evidence'],
  'Boobie Ike': ['Welcome to Vice City', 'Dealer’s Choice', 'Boobie Time', 'Bricked Up'],
  'Tyrone Russo': ['Dealer’s Choice', 'Tyrone', 'Here, Kitty Kitty'],
  'Yasmani Cabrera': ['Boobie Time'],
  'Mia Caminos': ['Mami Knows Best', 'South Leonida Real Estate'],
  'Tomas Caminos': ['Hidden Charges', 'Another Life', 'Fully Catered'],
  'Raul Bautista': ['Meet the Heders', 'Car Service', 'First Impressions', 'Crosstown Traffic', 'Credit Check', 'Sinfrontera National Bank', 'Security Expert', 'Company Property', 'Hidden Charges', 'The Cartel Heist', 'Ocean Beach', 'Heavy Lifting', 'Making Gainz', 'Power Play', 'Fully Catered', 'VCIA Takedown', 'Sunset'],
  'Randy Kozlov': ['Car Service', 'Clonin’ Keys, Makin’ GS'],
  Felipe: ['Credit Check'],
  Karim: ['Credit Check', 'Hidden Charges', 'Heavy Lifting', 'Too Much Baggage', 'Close Surveillance'],
  Andrea: ['Credit Check', 'Sinfrontera National Bank', 'The Missing Link', 'Dirty Work', 'Too Much Baggage', 'Starting From Zero'],
  'Nicole Park': ['Sinfrontera National Bank', 'Security Expert', 'Safe Word'],
  'Pilot Pete': ['Company Property'],
  'Roxy Rashad': ['Top Billing'],
  'Bae-Luxe': ['Top Billing'],
  DWNPLY: ['Top Billing', 'Ride or Die', 'Cooties', 'Headliners'],
  'Benedict Halifax': ['Dubious Provenance'],
  'Evelyn Andrews': ['Dubious Provenance'],
  Valentina: ['Ocean Beach', 'Company Cars', 'Party Hard', 'VCIA Takedown', 'Sunset'],
  Santino: ['Ocean Beach', 'Company Cars'],
  'Abraham Gonzalez': ['Ocean Beach', 'Lawyer Up', 'Child’s Play', 'VCIA Takedown', 'Protective Custody'],
  'Andrés de León': ['Party Hard', 'Adventures in Babysitting', 'Child’s Play'],
  'César Navarro': ['Party Hard'],
  'Petra Navarro': ['Party Hard', 'Child’s Play'],
  'Rafa de León Navarro': ['Adventures in Babysitting', 'Child’s Play'],
  'Gustavo Herrera': ['Child’s Play'],
  'Kordell Grant': ['Heavy Lifting', 'Making Gainz', 'Cash Injections', 'Power Play', 'Team Building', 'VCIA Takedown'],
  'Nathan "Nate" Bozer': ['Making Gainz', 'Cash Injections', 'Dirty Work', 'Close Surveillance'],
  'Francisco "Cisco" Delgado': ['Amateur Hour', 'Dirty Work', 'Close Surveillance', 'Team Building'],
  'Raina Koleva': ['Dirty Work'],
  'Omar Dawoud': ['Too Much Baggage', 'Close Surveillance'],
  KD: ['Photo/Shoot'],
  'Giorgio Gallo': ['Heavy Lifting', 'VCIA Takedown', 'Starting From Zero', 'Bird in the Hand', 'Taking Liberties', 'Doggie Bag', 'Operation Savage Glory', 'Protective Custody', 'The End of the Road'],
  'Vinny Capsik': ['Bird in the Hand', 'Doggie Bag', 'Operation Savage Glory'],
  'Kevin Kueh': ['Bird in the Hand'],
  'Liz Jackson': ['Bird in the Hand', 'Operation Savage Glory'],
  'Senator Camila Fuentes': ['Close Surveillance', 'VCIA Takedown', 'Bird in the Hand', 'Operation Savage Glory'],
  'Royce Jones': ['Photo/Shoot', 'Watch It', 'Fresh Evidence'],
  'Dante Fresh': ['Watch It', 'Fresh Evidence'],
  Briana: ['Fresh Evidence'],
  Bush: ['Ride or Die'],
  Terro: ['South Leonida Real Estate'],
  Viper: ['South Leonida Real Estate'],
  'Danica Howard': ['Protective Custody'],
};

/** Adds the wiki's mission links to a record and names the wiki among its sources. */
function withMissions(item: Character): Character {
  const extra = APPEARS[item.name];
  if (!extra) return item;
  const src: SourceId[] = item.src.includes('wiki-missions') ? item.src : [...item.src, 'wiki-missions'];
  return { ...item, in: [...new Set([...(item.in ?? []), ...extra])], src };
}

export const CHARACTERS: Character[] = [
  ...PEOPLE,
  ...CREDITS.map(([name, actor]): Character => ({ id: `credit-${slug(name)}`, name, group: 'credit', actor, conf: 'single', src: ['beebom-cast'] })),
  ...ON_AIR.map(([name, actor, station]): Character => ({ id: `air-${slug(name)}`, name, group: 'radio', actor, station, conf: 'multi', src: ['ol-cast', 'beebom-cast'] })),
].map(withMissions);

/** Names in the mission table that match no record: a typo there would silently drop the links. */
export const APPEARS_UNMATCHED: string[] = Object.keys(APPEARS).filter((name) => !CHARACTERS.some((item) => item.name === name));

export const CHARACTER_NOTES: string[] = [
  'Имена и актёры приведены по титрам игры в пересказе нескольких изданий: в главном составе 57 ролей.',
  'Кто персонаж по сюжету, для многих ролей пока не описано: там так и написано, без догадок.',
  'Всё, что выдаёт сюжет, закрыто кнопкой. Поиск находит персонажа и по закрытому тексту, но сам текст не показывает.',
  'Raul Bautista играет Manny Perez, а Lucia — Manni L. Perez: это разные люди.',
];

const fold = (text: string) => text.toLowerCase().replace(/ё/g, 'е').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'"«»]/g, '');

const HAY = new Map<string, string>();

/** Everything a character can be found by: name, performer, description, station, group. */
export function characterText(item: Character): string {
  let text = HAY.get(item.id);
  if (text === undefined) {
    const group = CHARACTER_GROUPS.find((entry) => entry.id === item.group);
    text = fold([item.name, item.aka, item.ru, item.actor, item.bio, item.secret, item.station, group?.ru, group?.en].filter(Boolean).join(' '));
    HAY.set(item.id, text);
  }
  return text;
}

/** Characters whose text contains every word of the query. */
export function findCharacters(query: string, group: CharacterGroup | 'all' = 'all'): Character[] {
  // Russian words are matched by their stem, so «мотель» also finds «мотелю» and «мотелем».
  const words = fold(query)
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => (/^[а-я]{5,}$/.test(word) ? word.slice(0, word.length >= 7 ? -2 : -1) : word));
  return CHARACTERS.filter((item) => (group === 'all' || item.group === group) && words.every((word) => characterText(item).includes(word)));
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const MATCHERS = new Map<string, RegExp | null>();

/** True when a text names the character as a whole word. */
export function mentions(item: Character, text: string): boolean {
  let matcher = MATCHERS.get(item.id);
  if (matcher === undefined) {
    const words = item.find ?? [];
    matcher = words.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.map(escape).join('|')})(?![\\p{L}\\p{N}])`, 'u') : null;
    MATCHERS.set(item.id, matcher);
  }
  if (matcher === null) return false;
  // Namesakes are cut out first, so that only the character's own mentions are left.
  const own = item.not ? item.not.reduce((rest, phrase) => rest.split(phrase).join(' '), text) : text;
  return matcher.test(own);
}

/** Folds a mission name so that case, apostrophe styles and punctuation do not matter. */
export const missionNameKey = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
