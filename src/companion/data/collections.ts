import type { Place } from '../../domain/types';
import type { IconName } from '../icons/icons.generated';
import { kindOf } from './points';

/**
 * Ready-made selections across categories: the things people ask for by a name the base
 * has no single category for. A collection is one more facet in the filters, so it combines
 * with town, status and text like any other.
 */
export interface Collection {
  id: string;
  ru: string;
  en: string;
  hintRu: string;
  hintEn: string;
  icon: IconName;
  color: string;
  test: (place: Place, kind: string | null) => boolean;
}

const text = (place: Place) => `${place.title} ${place.description}`;
const HOME = /\b(house|home|mansion|apartments?|trailer|cabin|residence|villa|condo|penthouse|bungalow|houseboat|mobile home)\b/i;
const REFERENCE = /\b(references?|nod to|homage|tribute|parod(?:y|ies)|based on|inspired by|GTA (?:San Andreas|Vice City|III|IV|V|Online|[345])|Red Dead|Bully|Max Payne|Manhunt|Breaking Bad|Dexter|Scarface|Miami Vice|Michael De Santa)\b/i;
const REFERENCE_KINDS = new Set(['easter-egg', 'landmark', 'random-event', 'mural', 'waink-curiosity', 'waink-landmark', 'waink-sculpture']);
const LOOT_KINDS = new Set(['safe', 'gang-operation', 'smash-n-grab', 'scoop-container', 'towable-atm', 'treasure', 'yellow-loot-box', 'kitty-litter-lab']);

export const COLLECTIONS: Collection[] = [
  {
    id: 'legendary-weapons',
    ru: 'Легендарное оружие',
    en: 'Legendary weapons',
    hintRu: 'Уникальные стволы с собственной расцветкой и местом на карте',
    hintEn: 'Unique guns with their own finish and a spot on the map',
    icon: 'leo:pistol-star',
    color: '#ff8f70',
    test: (_place, kind) => kind === 'unique-weapon',
  },
  {
    id: 'gold-cards',
    ru: 'Редкие карточки',
    en: 'Rare cards',
    hintRu: 'Золотые версии: самые дорогие при продаже в ломбарде',
    hintEn: 'Gold versions: the most valuable at a pawn shop',
    icon: 'cards',
    color: '#ffd76a',
    test: (place, kind) => Boolean(kind?.startsWith('card-')) && /\(Gold\)\s*$/i.test(place.title),
  },
  {
    id: 'easter-eggs',
    ru: 'Пасхалки',
    en: 'Easter eggs',
    hintRu: 'Секреты и странности с описанием, как их найти',
    hintEn: 'Secrets and oddities, with how to find them',
    icon: 'egg-cracked',
    color: '#c9a9ef',
    test: (_place, kind) => kind === 'easter-egg',
  },
  {
    id: 'references',
    ru: 'Отсылки и прототипы',
    en: 'References and real-world models',
    hintRu: 'Другие игры, фильмы и реальные места. Отобрано автоматически по описаниям',
    hintEn: 'Other games, films and real places. Picked automatically from descriptions',
    icon: 'movie',
    color: '#7fc8ff',
    test: (place, kind) => Boolean(kind && REFERENCE_KINDS.has(kind)) && REFERENCE.test(text(place)),
  },
  {
    id: 'homes',
    ru: 'Дома с сейфами и убежища',
    en: 'Homes with safes and safehouses',
    hintRu: 'Дома и квартиры, куда можно зайти: в базе они есть только там, где найден сейф',
    hintEn: 'Houses and apartments you can enter: the base has them only where a safe was found',
    icon: 'home',
    color: '#5fe0c2',
    test: (place, kind) => kind === 'safehouse' || (kind === 'safe' && HOME.test(place.title)),
  },
  {
    id: 'known-loot',
    ru: 'Лут с известной суммой',
    en: 'Loot with a known value',
    hintRu: 'Сейфы, точки банд и тайники, где в описании названы деньги',
    hintEn: 'Safes, gang operations and stashes whose description names the money',
    icon: 'cash-banknote',
    color: '#ffc04d',
    test: (place, kind) => Boolean(kind && LOOT_KINDS.has(kind)) && /\$\s?\d/.test(place.description),
  },
];

const BY_ID = new Map(COLLECTIONS.map((collection) => [collection.id, collection]));

export function collectionDef(id: string | null | undefined): Collection | undefined {
  return id ? BY_ID.get(id) : undefined;
}

export function inCollection(collection: Collection, place: Place): boolean {
  return collection.test(place, kindOf(place));
}
