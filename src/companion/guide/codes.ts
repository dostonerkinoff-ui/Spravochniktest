import { readCodes, type CodeKind } from './codes-read';
import type { Confidence, SourceId } from './types';

export type { CodeKind } from './codes-read';

/**
 * What is known about a lock.
 * known: one value. disputed: sources give different values. pool: the game picks one of a
 * short list. random: a new code on every robbery or in every game, any value shown is only
 * what other players had. find: a code is needed and is found on site, no value published.
 * none: opens without a code. unknown: the base lists the safe and says nothing about a code.
 */
export type CodeStatus = 'known' | 'disputed' | 'pool' | 'random' | 'find' | 'none' | 'unknown';

export interface CodeValue {
  value: string;
  kind: CodeKind;
  /** One player's report or one guide: may not match your game. */
  reported?: boolean;
  /** Who gives this value, when sources differ. */
  note?: string;
}

export interface CodeInfo {
  status: CodeStatus;
  values: CodeValue[];
  /** Where the code is found in the game. */
  where?: string;
  /** What the lock guards. */
  inside?: string;
  note?: string;
  /** Story mission the code belongs to, by mission name. */
  mission?: string;
  /** True for shops, loan stores and banks: the general robbery rules apply. */
  robbery?: boolean;
  conf: Confidence;
  /** Guide sources. Empty when everything comes from the point base. */
  src: SourceId[];
}

/** The part of a map point the lookup reads. `kind` is the base category. */
export interface CodePlace {
  id: string;
  title: string;
  description?: string | null;
  kind: string | null;
}

/** Date the code lists were read. */
export const CODES_CHECKED = '2026-11-30';

const safe = (value: string, note?: string, reported?: boolean): CodeValue => ({ value, kind: 'safe', ...(note ? { note } : {}), ...(reported ? { reported } : {}) });
const door = (value: string, note?: string, reported?: boolean): CodeValue => ({ value, kind: 'door', ...(note ? { note } : {}), ...(reported ? { reported } : {}) });
const word = (value: string, note?: string): CodeValue => ({ value, kind: 'computer', ...(note ? { note } : {}) });

type Fact = Omit<CodeInfo, 'status' | 'values' | 'conf' | 'src'> & Partial<Pick<CodeInfo, 'status' | 'values'>> & { conf: Confidence; src: SourceId[] };

const SAFES: SourceId[] = ['atlas-safes', 'atlas-ops'];

/**
 * Codes checked against published lists, by base point id. The values of the point base are
 * kept unless a list says otherwise; where guides and players differ, every value is shown.
 */
const FACTS: Record<string, Fact> = {
  // ---- Gang operations: the same in every game according to several guides ----
  'safe-006': {
    values: [safe('6823')],
    where: 'На карте, которая висит на стене наверху. На ней же записаны коды двух других точек Kolt & Associates: La Cascara Motel и Kingpin Bowling.',
    conf: 'multi',
    src: [...SAFES, 'click-pg'],
  },
  'safe-004': {
    values: [safe('6823', 'по базе карты')],
    note: 'В базе карты код второго сейфа тот же. Один из гайдов пишет, что код второго сейфа не найден: если 6823 не подошёл, ищите запись на месте.',
    conf: 'single',
    src: ['atlas-safes'],
  },
  'safe-009': { values: [safe('6969')], where: 'На карте на стене в Brooks Boatworks.', conf: 'multi', src: [...SAFES, 'click-pg'] },
  'safe-015': {
    values: [safe('0300')],
    where: 'На карте в Brooks Boatworks и в записке в офисе, где три других кода зачёркнуты.',
    note: 'Вводите все четыре цифры вместе с нулём. В том же здании лежит дробовик Gutterball Moreland 850.',
    conf: 'multi',
    src: [...SAFES, 'click-pg'],
  },
  'safe-039': { values: [safe('6769')], where: 'В блокноте рядом с сейфом в офисе.', inside: 'Около $2 259.', conf: 'multi', src: SAFES },
  'safe-036': { values: [safe('7777')], where: 'Написан на стене напротив сейфа, в боковой комнате.', note: 'Возможно, эту же точку гайды называют M7 Compound.', conf: 'multi', src: [...SAFES, 'beebom-safes'] },
  'safe-012': { values: [safe('2121')], where: 'В записке внизу, в лаборатории: обведён красным в блокноте.', conf: 'multi', src: SAFES },
  'safe-018': { values: [safe('4124')], where: 'В записке, которая лежит в сейфе задней комнаты. Сейф с кодом находится наверху, через переулок.', conf: 'multi', src: SAFES },
  'safe-027': { values: [safe('1965')], conf: 'multi', src: SAFES },
  'safe-029': { values: [safe('8046')], note: 'В гайдах эта точка называется Saber Shipping Yard.', conf: 'multi', src: SAFES },
  'safe-026': {
    status: 'disputed',
    values: [safe('1122', 'GameRant, Vice IO и база карты'), safe('1965', 'Cultured Vultures, BattleHub')],
    note: 'Гайды расходятся. Попробуйте 1122, затем 1965.',
    conf: 'disputed',
    src: SAFES,
  },
  'safe-022': { values: [safe('4444')], where: 'В записке на холодильнике в офисе.', note: 'Там же стоят розовый Declasse Gin Tulip и лежит San4San KZ-59.', conf: 'multi', src: SAFES },
  'safe-011': {
    values: [safe('1982')],
    where: 'Год основания банды на чёрном флаге в задней комнате бара The Thirsty Wolf.',
    note: 'Под флагом лежит револьвер Ride Free H&L .38. Один из гайдов пишет, что код не подтверждён.',
    conf: 'multi',
    src: SAFES,
  },
  'safe-034': { values: [safe('1819')], conf: 'multi', src: SAFES },
  'safe-023': { values: [safe('9256')], where: 'Внутрь попадают через люк на крыше. Код есть и на компьютере за комнатой с сейфом.', conf: 'multi', src: SAFES },
  'safe-035': {
    status: 'disputed',
    values: [safe('1886', 'GameRant и база карты'), safe('1887', 'Cultured Vultures')],
    where: 'Сейф наверху.',
    note: 'Гайды расходятся на одну цифру: попробуйте оба.',
    conf: 'disputed',
    src: SAFES,
  },
  'safe-053': { values: [safe('7869')], conf: 'multi', src: ['atlas-safes'] },
  'safe-055': {
    values: [safe('4242')],
    where: 'Код называет мужчина в ванной комнате номера.',
    inside: 'Наличные.',
    note: 'Один из гайдов относит этот код к сейфу на затонувшем судне у Belpoint. В базе карты у того сейфа другой код.',
    conf: 'multi',
    src: ['atlas-safes'],
  },
  'safe-052': { values: [safe('62412')], where: 'Написан прямо под коллекционной карточкой.', conf: 'multi', src: ['atlas-safes'] },
  'safe-058': {
    status: 'disputed',
    values: [safe('9790', 'два гайда и база карты'), safe('6291', 'один игрок', true)],
    where: 'В записке у задней двери.',
    note: 'Гайды считают код постоянным, но у одного игрока он был другим. Сверьтесь с запиской.',
    conf: 'disputed',
    src: ['atlas-safes'],
  },
  'safe-041': {
    values: [safe('44017')],
    where: 'Сейф под микроволновкой в заброшенном трейлере у Cottonmouth Lake. Цифры есть на открытках и фотографиях в трейлере.',
    inside: 'Карточка Los Santos Pounders.',
    conf: 'multi',
    src: ['atlas-safes', 'beebom-safes'],
  },
  'safe-070': {
    values: [safe('0072'), word('CLEAVES', 'пароль компьютера')],
    where: 'Код сейфа равен удвоенному номеру образца 0036. Пароль компьютера: последнее слово на листке в левой комнате.',
    inside: 'Около $1 000 и записка с кодом двери на причале: 0212.',
    note: 'Один из гайдов называет 0072 кодом двери, остальные считают его кодом сейфа.',
    conf: 'multi',
    src: ['atlas-safes', 'atlas-doors'],
  },
  'hidden-package-018': {
    values: [safe('0072'), door('0212', 'дверь на причале')],
    where: 'Код сейфа равен удвоенному номеру образца 0036. Код двери написан в записке из сейфа.',
    conf: 'multi',
    src: ['atlas-safes', 'atlas-doors'],
  },
  'weapon-spawn-024': {
    status: 'disputed',
    values: [door('0212', 'GameRant, OutputLag и база карты'), door('0072', 'Cultured Vultures')],
    where: 'В записке, которая лежит в сейфе аванпоста (код сейфа 0072).',
    inside: 'Пистолет-пулемёт и меченые купюры.',
    note: 'Большинство гайдов: 0072 открывает сейф, 0212 открывает дверь на причале.',
    conf: 'disputed',
    src: ['atlas-doors'],
  },
  'weapon-spawn-050': {
    values: [door('789987', 'дверь офиса'), safe('031462', 'сейф')],
    where: 'Код двери ищите на складе. Сейф стоит в офисе за этой дверью.',
    inside: 'Black Eagle Kalinga .50.',
    conf: 'multi',
    src: ['atlas-safes', 'atlas-doors'],
  },
  'easter-egg-010': {
    values: [safe('955214')],
    where: 'В записке на крыше: туда поднимаются через третий этаж. Один источник пишет, что код написан на стене верхнего этажа.',
    inside: 'Часы Crowex Ambassador «Breakfast», наличные, карточка Ratface и трубка.',
    note: 'Гайды помещают сейф на первый этаж, база карты пишет про подвал.',
    conf: 'multi',
    src: ['atlas-secrets', 'atlas-safes'],
  },
  'nightclub-002': {
    values: [safe('2008')],
    where: 'Код присылает Vicki в сообщении.',
    inside: 'Меченые купюры.',
    mission: 'Afternoon Delight',
    conf: 'multi',
    src: ['atlas-safes'],
  },

  // ---- Doors, garages and keypads ----
  'fence-005': { values: [door('7700')], where: 'Код называет Brian по телефону.', mission: 'Lab Fees', conf: 'multi', src: ['atlas-doors', 'beebom-safes', 'click-labfees'] },
  'garage-016': {
    values: [door('92665', 'ворота гаража'), word('MuffinsQueen15', 'пароль ноутбука')],
    where: 'Код ворот написан в сообщениях на ноутбуке в квартире Bayside.',
    inside: 'Розовый Pfister Growler, который оставила Vanessa. После этого гараж становится вашим, бесплатно.',
    note: 'Номер совпадает с адресом: 92665 Del Rio Blvd.',
    conf: 'multi',
    src: ['atlas-doors', 'atlas-garages'],
  },
  'standout-vehicle-018': { values: [door('360782')], where: 'В журнале ManlyGaze на чердаке амбара.', conf: 'multi', src: ['atlas-doors'] },
  'standout-vehicle-294': { values: [door('360782')], where: 'В журнале ManlyGaze на чердаке амбара.', inside: 'Declasse Applesauce Bobcat.', conf: 'multi', src: ['atlas-doors'] },
  'kitty-litter-lab-008': { values: [door('1999')], where: 'Число на рекламном щите справа.', inside: '$2 500.', conf: 'multi', src: ['atlas-doors'] },
  'magazine-124': {
    status: 'disputed',
    values: [door('69185', 'большинство гайдов и база карты'), door('691865', 'Cultured Vultures')],
    note: 'По сводке гайдов этим кодом открывается сарай у пожарной вышки, где лежит журнал. База карты пишет, что код даёт сам журнал.',
    conf: 'disputed',
    src: ['atlas-doors'],
  },
  'standout-vehicle-107': {
    values: [door('092319', 'один гайд', true)],
    where: 'На фотографиях наверху: в дом заходят по наружной лестнице.',
    inside: 'Invetero Spiderweb Coquette.',
    note: 'Код приводит только один гайд. Если не подошёл, сверьтесь с фотографиями.',
    conf: 'single',
    src: ['atlas-doors'],
  },
  'gang-operation-029': {
    values: [door('1426', 'входная дверь, один гайд', true)],
    where: 'Подсказки разбросаны вокруг точки.',
    note: 'Код приводит только Cultured Vultures.',
    conf: 'single',
    src: ['atlas-doors', 'atlas-ops'],
  },
  'card-liberty-city-penetrators-006': {
    values: [door('2727')],
    where: 'На табличках и номерных знаках в трейлере и в доме рядом с гаражом.',
    inside: 'Declasse Vamos 1974 года, который заказывает Moses.',
    conf: 'multi',
    src: ['atlas-doors'],
  },
  'vehicle-request-001': {
    values: [door('2727')],
    where: 'На табличках и номерных знаках в трейлере и в доме рядом с гаражом на Rockledge Rd.',
    conf: 'multi',
    src: ['atlas-doors'],
  },

  // ---- Secrets ----
  'easter-egg-019': {
    status: 'random',
    values: [
      door('2341', 'The Big Lead, ComicBook', true),
      door('3142', 'Beebom', true),
      door('1324', 'TechWiser', true),
      door('1243', 'один игрок', true),
      door('4312', 'один игрок', true),
    ],
    where: 'Посчитайте чёрточки над клавиатурой: цифры 1, 2, 3 и 4 в порядке, который у каждого игрока свой.',
    note: 'Готового кода нет: у разных гайдов и игроков порядок цифр разный.',
    conf: 'disputed',
    src: ['atlas-secrets', 'atlas-doors'],
  },
  'unique-weapon-040': {
    values: [door('010317', 'дверь бункера')],
    where: 'По словам гайдов, это день рождения президента Joe Russo.',
    inside: 'Пистолет Russo’s 1922 Pistol, радио и сейф.',
    note: 'Где находится бункер, гайды описывают по-разному.',
    conf: 'multi',
    src: ['atlas-secrets'],
  },
  'safe-306': {
    status: 'disputed',
    values: [safe('2975', 'гайды и база карты'), safe('5297', 'один сайт')],
    note: 'Сейф в первом бункере из цепочки про президента Russo.',
    conf: 'disputed',
    src: ['atlas-secrets'],
  },
  'hidden-package-112': {
    values: [door('085355', 'люк')],
    where: 'Подсказка в игре: слово OBSESS. Код узнают в бункере на Sharktooth Island.',
    inside: 'Танк Hauners Ridgway и винтовка Cold War 556.',
    conf: 'multi',
    src: ['atlas-secrets'],
  },
  'standout-vehicle-063': {
    values: [door('085355', 'люк')],
    where: 'Подсказка в игре: слово OBSESS. Код узнают в бункере на Sharktooth Island.',
    conf: 'multi',
    src: ['atlas-secrets'],
  },

  // ---- Shops robbed in Yasmani's Jewelry Jobs: fixed for the job, random afterwards ----
  'smash-n-grab-027': {
    values: [safe('1680', 'только в задании Yasmani')],
    inside: 'Цепь с черепом бизона.',
    note: 'Код постоянный только в задании Yasmani’s Jewelry Jobs. При повторных ограблениях он каждый раз новый.',
    robbery: true,
    conf: 'multi',
    src: ['atlas-safes', 'atlas-jewel'],
  },
  'smash-n-grab-011': {
    values: [safe('6815', 'только в задании Yasmani')],
    where: 'Сейф в задней комнате.',
    inside: 'Кольцо с бриллиантом.',
    note: 'Код постоянный только в задании Yasmani’s Jewelry Jobs. При повторных ограблениях он каждый раз новый.',
    robbery: true,
    conf: 'multi',
    src: ['atlas-safes', 'atlas-jewel'],
  },
  'safe-111': {
    values: [safe('6815', 'только в задании Yasmani')],
    inside: 'Кольцо с бриллиантом.',
    note: 'Код постоянный только в задании Yasmani’s Jewelry Jobs. При повторных ограблениях он каждый раз новый.',
    robbery: true,
    conf: 'multi',
    src: ['atlas-safes', 'atlas-jewel'],
  },
  'smash-n-grab-007': {
    values: [safe('0104', 'только в задании Yasmani')],
    inside: 'Аметистовое ожерелье.',
    note: 'Код постоянный только в задании Yasmani’s Jewelry Jobs. При повторных ограблениях он каждый раз новый.',
    robbery: true,
    conf: 'multi',
    src: ['atlas-safes', 'atlas-jewel'],
  },
  'safe-108': {
    status: 'random',
    values: [safe('5107', 'база карты', true), safe('6499', 'одно прохождение', true)],
    note: 'В двух источниках коды разные: код меняется. Узнайте его у сотрудника.',
    robbery: true,
    conf: 'community',
    src: ['click-avery'],
  },
};

/** Codes from the guides for places the point base has no record of. */
export interface ExtraCode {
  id: string;
  name: string;
  /** Where it is, in words: the base has no coordinates for it. */
  area: string;
  info: CodeInfo;
}

export const EXTRA_CODES: ExtraCode[] = [
  {
    id: 'moonstone',
    name: 'Moonstone Boutique',
    area: 'Key Lento, Leonida Keys',
    info: {
      status: 'known',
      values: [door('0420')],
      where: 'Код называет продавец. Он же записан в блокноте за рабочим столом.',
      inside: 'Задняя комната с лабораторией.',
      mission: 'Lab Fees',
      conf: 'multi',
      src: ['atlas-doors', 'beebom-safes', 'click-labfees', 'gg-stores'],
    },
  },
  {
    id: 'raul-garage',
    name: 'Гараж Raul',
    area: 'Место в гайдах не названо',
    info: {
      status: 'known',
      values: [door('2404')],
      where: 'Код сохраняется в приложении «Заметки» на телефоне героя.',
      inside: 'Машина для отхода Schafter V12.',
      mission: 'First Impressions',
      conf: 'multi',
      src: ['atlas-doors'],
    },
  },
  {
    id: 'sundown-airfield',
    name: 'Sundown Private Airfield',
    area: 'Sundown, Waning Sands',
    info: {
      status: 'known',
      values: [safe('3718', 'один источник', true)],
      note: 'Код приводит один источник, подсказка в игре не описана. В базе карты тот же код указан у сейфа неподалёку (Safe: Leonard County #4).',
      conf: 'single',
      src: ['atlas-safes'],
    },
  },
];

/** Base categories that are robbed with staff and a back-room safe. */
export const ROBBERY_KINDS = ['smash-n-grab', 'payday-loan', 'bank', 'convenience-store', 'liquor-store', 'gas-station'];
const ROBBERY_TITLE = /\b(?:pawn|jewel\w*|loans?|bank|liquor|gas station|cash & carry|kowalski|quick buck)\b/i;

/** How a robbery safe is opened, in order of preference. */
export const ROBBERY_STEPS: string[] = [
  'Подойдите к сотруднику вплотную и держите его на прицеле, пока не появится выбор «Threaten or Safe Code?». Выберите код.',
  'Не знаете, кто знает код: включите Focus (L3 + R3), он подсветит нужного сотрудника.',
  'Сотрудник молчит или убежал: ищите записку на столах, у кассы и в задней комнате, проверьте охранников.',
  'Маленькие сейфы без клавиатуры вскрываются без кода.',
  'Крайний способ: липкая бомба. Сейф откроется, но часть денег сгорит, а розыск вырастет.',
];

export const CODE_RULES: { text: string; conf: Confidence; src: SourceId[] }[] = [
  {
    text: 'Постоянные коды есть у точек банд, у заданий и у тайников. Они одинаковы в каждой игре, их можно вводить по списку.',
    conf: 'multi',
    src: ['atlas-safes', 'fuze-safes'],
  },
  {
    text: 'У магазинов, ломбардов, ювелирных и небольших банков код новый при каждом ограблении. Код из интернета к вашей игре, скорее всего, не подойдёт.',
    conf: 'multi',
    src: ['atlas-safes', 'atlas-jewel', 'atlas-banks', 'fuze-safes'],
  },
  {
    text: 'Исключение: три магазина из задания Yasmani’s Jewelry Jobs. В самом задании коды постоянные: Richardson 6815, Donovan Banks & Co. 0104, Casa de Empeño 1680. Потом они тоже меняются.',
    conf: 'multi',
    src: ['atlas-jewel', 'atlas-safes'],
  },
  {
    text: 'Хранилища больших банков нельзя взорвать, просверлить или вскрыть. Попасть внутрь можно, только пока инкассаторский фургон привозит деньги: наводку продаёт Yasmani за $10 000. Вход сразу даёт четыре звезды розыска, деньги там меченые.',
    conf: 'single',
    src: ['atlas-banks'],
  },
];

const ROBBERY_NOTE = 'Код каждый раз новый: узнайте его у сотрудника или найдите записку на месте.';

function fromBase(place: CodePlace): CodeInfo | null {
  const read = readCodes(place.title, place.description, place.kind ?? '');
  const isSafe = place.kind === 'safe';
  const robbery = (isSafe && ROBBERY_TITLE.test(place.title)) || (place.kind !== null && ROBBERY_KINDS.includes(place.kind));
  const values: CodeValue[] = read.values.map((item) => ({ value: item.value, kind: item.kind, ...(item.reported ? { reported: true } : {}) }));
  if (!values.length) {
    if (read.varies || (robbery && !read.none)) return { status: 'random', values: [], robbery, ...(robbery ? { note: ROBBERY_NOTE } : {}), conf: 'single', src: [] };
    if (read.find) return { status: 'find', values: [], conf: 'single', src: [] };
    if (read.none) return isSafe ? { status: 'none', values: [], conf: 'single', src: [] } : null;
    return isSafe ? { status: 'unknown', values: [], conf: 'single', src: [] } : null;
  }
  const community = values.every((item) => item.reported);
  if (read.pool) return { status: 'pool', values, conf: 'single', src: [] };
  if (read.varies || robbery) {
    return {
      status: 'random',
      values: values.map((item) => ({ ...item, reported: true, note: item.reported ? 'сообщение игрока' : 'база карты' })),
      robbery,
      note: robbery ? ROBBERY_NOTE : 'По сообщениям игроков, код здесь меняется: значения ниже были у других.',
      conf: 'community',
      src: [],
    };
  }
  const locks = new Set(values.map((item) => item.kind));
  const disputed = values.length > locks.size;
  // Say where each value comes from as soon as there is more than one, or only a player's word.
  const labelled = values.map((item) => (item.reported ? { ...item, note: 'сообщение игрока' } : disputed ? { ...item, note: 'база карты' } : item));
  return { status: disputed ? 'disputed' : 'known', values: labelled, conf: disputed ? 'disputed' : community ? 'community' : 'single', src: [] };
}

/** Everything known about the code of a map point, or null when the point has no lock. */
export function codeInfo(place: CodePlace): CodeInfo | null {
  const fact = FACTS[place.id];
  const base = fromBase(place);
  if (!fact) return base;
  const values = fact.values ?? base?.values ?? [];
  return { ...fact, status: fact.status ?? (values.length ? 'known' : (base?.status ?? 'unknown')), values };
}

export interface CodeEntry<P extends CodePlace> {
  id: string;
  place?: P;
  extra?: ExtraCode;
  info: CodeInfo;
}

/** Every lock in the base and in the guides. Shops that only follow the general rule are left out. */
export function codeEntries<P extends CodePlace>(places: readonly P[]): CodeEntry<P>[] {
  const entries: CodeEntry<P>[] = [];
  for (const place of places) {
    const info = codeInfo(place);
    if (!info) continue;
    // A shop with nothing but the general rule is covered by the rules block, not by 200 rows.
    if (info.robbery && !info.values.length && place.kind !== 'safe') continue;
    entries.push({ id: place.id, place, info });
  }
  for (const extra of EXTRA_CODES) entries.push({ id: `code-${extra.id}`, extra, info: extra.info });
  return entries;
}

/** Ids in the checked list that the base no longer has: a renamed point would lose its code. */
export function orphanFacts(ids: ReadonlySet<string>): string[] {
  return Object.keys(FACTS).filter((id) => !ids.has(id));
}

export const CODE_STATUS: Record<CodeStatus, { ru: string; en: string; color: string }> = {
  known: { ru: 'Код известен', en: 'Code known', color: '#8fd9c0' },
  disputed: { ru: 'Версии расходятся', en: 'Sources differ', color: '#ffb057' },
  pool: { ru: 'Один из списка', en: 'One of a list', color: '#7fc8ff' },
  random: { ru: 'Меняется каждый раз', en: 'Changes every time', color: '#ff8f70' },
  find: { ru: 'Ищите на месте', en: 'Find it on site', color: '#c9a9ef' },
  none: { ru: 'Код не нужен', en: 'No code needed', color: '#b1c6ce' },
  unknown: { ru: 'Нет данных о коде', en: 'No data on a code', color: '#8499a3' },
};

export const CODE_KIND: Record<CodeKind, { ru: string; en: string }> = {
  safe: { ru: 'сейф', en: 'safe' },
  door: { ru: 'дверь', en: 'door' },
  computer: { ru: 'пароль', en: 'password' },
};
