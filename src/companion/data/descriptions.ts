import { create } from 'zustand';
import type { Place } from '../../domain/types';
import { readsRussian, translate, useLangStore, type Lang } from '../i18n';
import { datasetOf } from './points';

/**
 * Russian renderings of the English descriptions that come with the data.
 *
 * The source text is never replaced: a translation is looked up by the English text itself, so
 * a record whose description changes simply falls back to the original until a new translation
 * exists. Every translation here is machine-made and the interface says so next to it.
 */
export interface DescriptionsFile {
  schema: 'leonida-descriptions';
  version: 1;
  lang: 'ru';
  generated: string;
  machineTranslated: boolean;
  translatedBy: string;
  entries: Record<string, string>;
  /** Russian names, keyed like the descriptions. Only names with a generic part have one. */
  names?: Record<string, string>;
}

/** cyrb53 in base 36: the same key scripts/build-leonida-descriptions.mjs writes. */
export function textKey(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export type DescriptionStatus = 'idle' | 'loading' | 'ready' | 'missing';

interface DescriptionState {
  /** Key of the English text → Russian text. Null until the file has loaded. */
  ru: ReadonlyMap<string, string> | null;
  /** Key of the English name → Russian name. */
  names: ReadonlyMap<string, string> | null;
  status: DescriptionStatus;
  generated: string;
}

export const useDescriptions = create<DescriptionState>(() => ({ ru: null, names: null, status: 'idle', generated: '' }));

export function parseDescriptions(input: unknown): {
  ru: Map<string, string>;
  names: Map<string, string>;
  generated: string;
} {
  const file = input as Partial<DescriptionsFile> | null;
  if (
    !file ||
    file.schema !== 'leonida-descriptions' ||
    file.version !== 1 ||
    file.lang !== 'ru' ||
    !file.entries ||
    typeof file.entries !== 'object'
  )
    throw new Error('The description translations are invalid.');
  const ru = new Map<string, string>();
  for (const [key, text] of Object.entries(file.entries)) {
    if (typeof text === 'string' && text) ru.set(key, text);
  }
  const names = new Map<string, string>();
  if (file.names && typeof file.names === 'object') {
    for (const [key, text] of Object.entries(file.names)) {
      if (typeof text === 'string' && text) names.set(key, text);
    }
  }
  return { ru, names, generated: typeof file.generated === 'string' ? file.generated : '' };
}

let request: Promise<void> | undefined;
/** Fetches the translations once. A build without them keeps showing the original text. */
export function loadDescriptions(): Promise<void> {
  if (!request) {
    useDescriptions.setState({ status: 'loading' });
    const base = import.meta.env.BASE_URL ?? '/';
    request = fetch(`${base.endsWith('/') ? base : `${base}/`}data/leonida/descriptions.ru.v1.json`)
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        const parsed = parseDescriptions(await response.json());
        useDescriptions.setState({ ru: parsed.ru, names: parsed.names, generated: parsed.generated, status: 'ready' });
      })
      .catch(() => {
        // Missing file, an HTML fallback from a static host, or no network on a first visit.
        useDescriptions.setState({ ru: null, names: null, status: 'missing' });
        request = undefined;
      });
  }
  return request;
}

const UNCERTAINTY_RU: Record<string, string> = {
  'unknown name': 'название неизвестно',
  unconfirmed: 'не подтверждено',
  'may not exist': 'возможно, не существует',
  cancelled: 'отменено',
  fictional: 'вымышленное',
  demolished: 'снесено',
  duplicate: 'дубликат',
};

const COMMUNITY_TEXT =
  /^(Approximate community-mapped position\.|No game position supplied; this record is searchable only\.)(?: Source uncertainty: ([^.]+)\.)?(?: Real-world reference \(analogue only\): ([\s\S]+))?$/;

/** The Atlas builds community descriptions from three fixed sentences; they are rendered the same way. */
export function translateCommunity(text: string): string | null {
  const match = COMMUNITY_TEXT.exec(text);
  if (!match) return null;
  const parts = [
    match[1]!.startsWith('Approximate')
      ? 'Примерное положение, нанесено сообществом.'
      : 'Положение в игре не указано; запись доступна только в поиске.',
  ];
  if (match[2])
    parts.push(
      `Неопределённость источника: ${match[2]
        .split(', ')
        .map((reason) => UNCERTAINTY_RU[reason] ?? reason)
        .join(', ')}.`,
    );
  if (match[3]) parts.push(`Реальный прототип (только аналог): ${match[3]}`);
  return parts.join(' ');
}

/** Region notes written by the Atlas project, by record id. */
const REGION_RU: Record<string, string> = {
  'region:vice-city':
    'Официально названный городской регион. В Atlas показан с примерным положением в координатах GTADB, с плотной застройкой у пляжа и силуэтом небоскрёбов.',
  'region:leonida-keys':
    'Официально названный островной регион. Показан с примерным положением по данным сообщества: низкие острова, дамбы и бирюзовая прибрежная вода.',
  'region:grassrivers':
    'Официально названный болотистый регион. Показан как примерная реконструкция малозастроенных болот и проток.',
  'region:port-gellhorn':
    'Официально названное поселение на западном побережье. Показано с примерным положением по данным сообщества, с придорожными мотелями и торговыми рядами.',
  'region:ambrosia':
    'Официально названный промышленно-аграрный регион. Показан с примерным положением в координатах GTADB и с инфраструктурой.',
  'region:mount-kalaga-national-park':
    'Официально названный северный регион дикой природы. Показан с примерным положением, рельефом, лесом и извилистыми дорогами.',
};

export interface Described {
  /** What to show in the chosen language. */
  text: string;
  /** True when `text` is a machine translation of `original`. */
  translated: boolean;
  original: string;
}

type DescribedPlace = Pick<Place, 'id' | 'description' | 'layerId'>;
type NamedPlace = Pick<Place, 'title' | 'layerId'>;

/** Russian text for a record when one exists, otherwise the description exactly as supplied. */
export function describe(place: DescribedPlace, lang: Lang, ru: ReadonlyMap<string, string> | null): Described {
  const original = place.description;
  const same: Described = { text: original, translated: false, original };
  // Uzbek has no descriptions of its own: it reads the Russian ones.
  if (!readsRussian(lang) || !original) return same;
  const dataset = datasetOf(place);
  // Personal markers are the owner's own words.
  if (dataset === 'personal') return same;
  const text =
    dataset === 'leonida'
      ? ru?.get(textKey(original.trim()))
      : (REGION_RU[place.id] ?? translateCommunity(original) ?? undefined);
  return text ? { text, translated: true, original } : same;
}

export function useDescribed(place: DescribedPlace): Described {
  const lang = useLangStore((state) => state.lang);
  const ru = useDescriptions((state) => state.ru);
  return describe(place, lang, ru);
}

/** Russian wording of a record for search and filters; empty when there is none. */
export function russianText(place: DescribedPlace, ru: ReadonlyMap<string, string> | null): string {
  const described = describe(place, 'ru', ru);
  return described.translated ? described.text : '';
}

/**
 * Russian name of a record. The generic part of a name is translated by hand ("Safe", a hint
 * in brackets, an event name); a proper name gets a line made by fixed rules, with the brand,
 * model or street left as the game writes it. The original is always returned alongside.
 */
export function nameOf(place: NamedPlace, lang: Lang, names: ReadonlyMap<string, string> | null): Described {
  const original = place.title;
  // GTADB writes "?" where the name of a building is not known: "?, Ocean Beach, Vice Beach".
  // A bare question mark reads as missing data, so the app says what it means.
  if (datasetOf(place) === 'gtadb' && /^\?\s*(,|$)/.test(original)) {
    const text = original.replace(/^\?/, translate(lang, 'Без названия', 'Unnamed'));
    return { text, translated: false, original };
  }
  const same: Described = { text: original, translated: false, original };
  if (lang !== 'ru' || !names || datasetOf(place) !== 'leonida') return same;
  const text = names.get(textKey(original));
  return text ? { text, translated: true, original } : same;
}

/** Returns a function, so a list can name hundreds of rows from one subscription. */
export function usePlaceName(): (place: NamedPlace) => string {
  const lang = useLangStore((state) => state.lang);
  const names = useDescriptions((state) => state.names);
  return (place) => nameOf(place, lang, names).text;
}

/** The same, with the original kept, for rows that show it under the Russian line. */
export function usePlaceNamed(): (place: NamedPlace) => Described {
  const lang = useLangStore((state) => state.lang);
  const names = useDescriptions((state) => state.names);
  return (place) => nameOf(place, lang, names);
}

/** Russian name of a record for search and filters; empty when the name is not translated. */
export function russianName(place: NamedPlace, names: ReadonlyMap<string, string> | null): string {
  const named = nameOf(place, 'ru', names);
  return named.translated ? named.text : '';
}
