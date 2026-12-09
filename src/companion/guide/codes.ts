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

type Fact = Omit<CodeInfo, 'status' | 'values' | 'conf' | 'src'> & Partial<Pick<CodeInfo, 'status' | 'values'>> & { conf: Confidence; src: SourceId[] };

/**
 * Codes checked against published lists, by point id of the app's own base. Empty for now:
 * the app has no base of its own yet, so there is no point to attach a checked code to.
 * `orphanFacts` reports ids that the loaded base does not have.
 */
const FACTS: Record<string, Fact> = {};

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
      note: 'Код приводит один источник, подсказка в игре не описана.',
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
