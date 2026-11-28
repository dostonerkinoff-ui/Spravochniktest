import { normalizeText, stem } from './text';

/**
 * Russian → English bridges for search. Point names in the base are English, so a Russian
 * query needs help reaching them. Keys and values are plain words; stems are derived below.
 */
const PLACE_NAMES: Record<string, string> = {
  'вайс сити': 'vice city',
  'вайс-сити': 'vice city',
  'вайссити': 'vice city',
  'вайс бич': 'vice beach',
  'вайс-бич': 'vice beach',
  'леонида': 'leonida',
  'леониды': 'leonida',
  'порт геллхорн': 'port gellhorn',
  'порт-геллхорн': 'port gellhorn',
  'геллхорн': 'gellhorn',
  'гелхорн': 'gellhorn',
  'амброзия': 'ambrosia',
  'амброзии': 'ambrosia',
  'грассриверс': 'grassrivers',
  'грасс риверс': 'grassrivers',
  'гора калага': 'mount kalaga',
  'маунт калага': 'mount kalaga',
  'калага': 'kalaga',
  'ки ленто': 'key lento',
  'ки-ленто': 'key lento',
  'кей ленто': 'key lento',
  'хамлет': 'hamlet',
  'гамлет': 'hamlet',
  'хэмлет': 'hamlet',
  'капри': 'capri',
  'уотсон бэй': 'watson bay',
  'уотсон-бэй': 'watson bay',
  'ватсон бей': 'watson bay',
  'белвилл': 'belville',
  'бельвиль': 'belville',
  'уэйнинг сэндс': 'waning sands',
  'вейнинг сэндс': 'waning sands',
  'глориана ки': 'gloriana key',
  'глориана': 'gloriana',
  'эмералд спрингс': 'emerald springs',
  'изумрудные источники': 'emerald springs',
  'оушен бич': 'ocean beach',
  'литл куба': 'little cuba',
  'маленькая куба': 'little cuba',
  'ла перл': 'la perle',
  'бонанза': 'bonanza',
  'грейсон': 'grayson',
  'миллпорт': 'millport',
  'саутвинд': 'southwind',
  'ключи леониды': 'leonida keys',
  'лос сантос': 'los santos',
  'либерти сити': 'liberty city',
};

const WORDS: Record<string, string[]> = {
  мотель: ['motel'], отель: ['hotel'], гостиница: ['hotel', 'motel'], мост: ['bridge'], пляж: ['beach'], маяк: ['lighthouse'],
  аэропорт: ['airport'], аэродром: ['airfield', 'airport'], стадион: ['stadium', 'field', 'arena'], арена: ['arena'],
  тюрьма: ['prison', 'correctional'], болото: ['swamp'], озеро: ['lake'], остров: ['island', 'key'], порт: ['port'],
  церковь: ['church'], ферма: ['farm', 'ranch'], ранчо: ['ranch'], шахта: ['mine'], карьер: ['quarry', 'pit'],
  завод: ['refinery', 'plant', 'factory'], свалка: ['junkyard', 'scrapyard', 'dump'], кладбище: ['cemetery'], парк: ['park'],
  рынок: ['market'], ломбард: ['pawn'], склад: ['warehouse', 'lockup'], трейлер: ['trailer'], гараж: ['garage'],
  крыша: ['roof', 'rooftop'], башня: ['tower'], вышка: ['tower'], река: ['river'], канал: ['canal'], бухта: ['bay'], залив: ['bay'],
  гора: ['mount', 'mountain'], лес: ['forest', 'woods'], пещера: ['cave'], бункер: ['bunker'], база: ['base', 'facility'],
  ипподром: ['raceway'], трек: ['raceway', 'track', 'speedway'], казино: ['casino'], яхта: ['yacht'], причал: ['dock', 'pier', 'marina'],
  оружие: ['weapon', 'rifle', 'pistol', 'shotgun', 'smg', 'launcher'], винтовка: ['rifle'], снайперка: ['sniper'], снайперская: ['sniper'],
  дробовик: ['shotgun'], пистолет: ['pistol'], автомат: ['rifle', 'smg'], пулемет: ['lmg', 'machine'], гранатомет: ['launcher', 'rocket'],
  ракетница: ['launcher', 'rocket'], нож: ['knife'], бита: ['bat'], граната: ['grenade'], броня: ['armor', 'armour'],
  вертолет: ['helicopter', 'chopper', 'heli'], лодка: ['boat'], катер: ['speedboat', 'boat'], самолет: ['plane', 'jet'],
  истребитель: ['fighter', 'jet'], мотоцикл: ['bike', 'motorcycle'], байк: ['bike'], велосипед: ['bicycle', 'cycle', 'scorcher'],
  грузовик: ['truck'], фургон: ['van'], танк: ['tank'], квадроцикл: ['quad', 'atv'], багги: ['buggy'], такси: ['taxi', 'cab'],
  карточка: ['card'], карта: ['card', 'map'], журнал: ['magazine'], сейф: ['safe'], золото: ['gold'], деньги: ['cash', 'money'],
  кокаин: ['cocaine'], наркотики: ['cocaine', 'narcotics', 'weed', 'drugs'], трава: ['weed'],
  инопланетянин: ['alien'], пришелец: ['alien'], нло: ['ufo', 'alien'], скелет: ['skeleton'], призрак: ['ghost'],
  йети: ['bigfoot', 'skunk'], бигфут: ['bigfoot', 'skunk'], русалка: ['mermaid'], акула: ['shark'], аллигатор: ['alligator', 'gator'],
  крокодил: ['alligator', 'gator', 'crocodile'], динозавр: ['dinosaur', 'rex', 'dino'], зомби: ['zombie', 'dezombifier'],
  монстр: ['monster'], клоун: ['clown'], пират: ['pirate'], галеон: ['galleon'], подлодка: ['submarine', 'sub'],
  акваланг: ['scuba'], парашют: ['parachute'], метеорит: ['meteorite'], бутылка: ['bottle'], часы: ['watch'],
  фламинго: ['flamingo'], мурал: ['mural'], граффити: ['art', 'mural', 'tag'], комикс: ['comic', 'comics'],
  банк: ['bank', 'fleeca'], банкомат: ['atm'], заправка: ['gas'], больница: ['hospital', 'medical'], полиция: ['police'],
  тату: ['tattoo'], кафе: ['cafe', 'coffee'], бар: ['bar'], клуб: ['club', 'nightclub'], магазин: ['store', 'shop', 'mart'],
  джейсон: ['jason'], люсия: ['lucia'], брайан: ['brian'], кэл: ['cal'], рауль: ['raul'], босс: ['boobie'],
};

const PLACE_ENTRIES = Object.entries(PLACE_NAMES)
  .map(([ru, en]) => [normalizeText(ru), en] as const)
  .sort((a, b) => b[0].length - a[0].length);

/** Replaces Russian spellings of known place names inside a normalized query. */
export function translatePlaceNames(normalizedQuery: string): string {
  let result = ` ${normalizedQuery} `;
  for (const [ru, en] of PLACE_ENTRIES) {
    if (result.includes(` ${ru} `)) result = result.replaceAll(` ${ru} `, ` ${en} `);
  }
  return result.trim();
}

const WORD_STEMS = new Map<string, string[]>();
for (const [ru, list] of Object.entries(WORDS)) {
  const key = stem(normalizeText(ru));
  WORD_STEMS.set(key, [...(WORD_STEMS.get(key) ?? []), ...list.map((word) => stem(word))]);
}

/** English stems that a Russian token may stand for. */
export function translateWord(stemmedToken: string): string[] {
  return WORD_STEMS.get(stemmedToken) ?? [];
}
