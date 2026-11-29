import type { GuideSource } from './types';

/** Date the publications below were read and compared. */
export const GUIDE_CHECKED = '2026-11-29';

/** Latest game version the guide refers to. */
export const GAME_VERSION = '01.002.002';

/**
 * Publications the guide was written from. Only Rockstar's own pages are marked official.
 * Everything else is press and community material and is labelled accordingly in the app.
 */
export const GUIDE_SOURCES: GuideSource[] = [
  {
    id: 'rs',
    name: 'Rockstar Games Support: GTA VI Launch Updates',
    url: 'https://support.rockstargames.com/articles/sN5pEdFYZdlvijKXd6xpJ/grand-theft-auto-vi-launch-updates-ps5-xbox-series-x-or-s',
    what: 'Официальный список исправлений обновления от 23 ноября 2026 года',
    official: true,
  },
  { id: 'rintel', name: 'RockstarINTEL', url: 'https://rockstarintel.com/new-gta-vi-update-01-002-002-patch-notes-released/', what: 'Номера версий и размеры обновления 01.002.002' },
  { id: 'keen-walk', name: 'KeenGamer: прохождение по главам', url: 'https://www.keengamer.com/articles/guides/gta-6-walkthrough-all-chapters-and-story-missions-in-order/', what: 'Список 91 миссии, цели, точки невозврата, пропускаемые задания' },
  { id: 'scoop', name: 'GTA Scoop: прохождение', url: 'https://gtascoop.com/walkthrough/', what: 'Порядок миссий, играбельные герои, необязательные задания по главам' },
  { id: 'bites', name: 'GTA Bites: миссии', url: 'https://gtabites.com/missions', what: 'Сверка названий и порядка миссий' },
  { id: 'ppx', name: 'PowerPyx: полное прохождение', url: 'https://www.powerpyx.com/gta-6-full-walkthrough-all-missions/', what: 'Пропускаемые задания, ограничения по героям, цели отдельных миссий' },
  { id: 'zero1-1', name: 'Zero1: глава 1', url: 'https://zero1.gg/guides/gta-6-chapter-1-walkthrough', what: 'Шаги, коды и награды миссий первой главы' },
  { id: 'zero1-2', name: 'Zero1: глава 2', url: 'https://zero1.gg/guides/gta-6-chapter-2-walkthrough', what: 'Шаги, коды и награды миссий второй главы' },
  { id: 'fex-1', name: 'Fextralife Wiki: Just Like Paradise', url: 'https://gta6.wiki.fextralife.com/Just_Like_Paradise', what: 'Шаги миссий первой главы, развилки' },
  { id: 'fex-2', name: 'Fextralife Wiki: Paradise Lost', url: 'https://gta6.wiki.fextralife.com/Paradise_Lost', what: 'Шаги миссий второй главы, награды' },
  { id: 'fex-3', name: 'Fextralife Wiki: Tits Ass Drug Money', url: 'https://gta6.wiki.fextralife.com/Tits_Ass_Drug_Money', what: 'Шаги первых миссий третьей главы' },
  { id: 'fex-4', name: 'Fextralife Wiki: Vice City Baby', url: 'https://gta6.wiki.fextralife.com/Vice_City_Baby', what: 'Шаги первых миссий четвёртой главы' },
  { id: 'click', name: 'The Click: разборы миссий', url: 'https://www.theclick.gg/?p=119722', what: 'Credit Check, Security Expert, Safe Word, Party Hard' },
  { id: 'gfin', name: 'Gfinity: список миссий и пересказ', url: 'https://www.gfinityesports.com/article/gta-6-complete-mission-list-and-story-recap', what: 'Что происходит в сюжете каждой миссии' },
  { id: 'playday', name: 'PlayDay: все миссии', url: 'https://playday.one/2026/11/18/every-mission-in-gta6/', what: 'Что происходит в сюжете каждой миссии, сверка с Gfinity' },
  { id: 'gr-choices', name: 'GameRant: решения и последствия', url: 'https://gamerant.com/gta-6-all-choices-consequences/', what: 'Таблица из 28 сюжетных решений' },
  { id: 'gtabase-end', name: 'GTABase: концовки', url: 'https://www.gtabase.com/gta-6/articles/gta-6-endings-explained', what: 'Восемь концовок, условия, решения, влияющие на отношения и профиль' },
  { id: 'beebom-end', name: 'Beebom: концовки', url: 'https://beebom.com/gta-6-endings/', what: 'Альтернативный подсчёт: 14 концовок' },
  { id: 'keen-troph', name: 'KeenGamer: трофеи', url: 'https://www.keengamer.com/articles/guides/gta-6-trophy-guide-platinum-roadmap-all-55-trophies/', what: 'Все 55 трофеев, условия, план платины' },
  { id: 'gr-troph', name: 'GamesRadar: трофеи и достижения', url: 'https://www.gamesradar.com/games/grand-theft-auto/gta-6-trophy-achievement-list/', what: 'Описания трофеев и очки Gamerscore' },
  { id: 'keen-cheats', name: 'KeenGamer: чит-коды', url: 'https://www.keengamer.com/articles/guides/gta-6-all-cheat-codes-for-ps5-and-xbox-and-how-to-unlock-them/', what: 'Условия открытия 61 чита и 17 комбинаций' },
  { id: 'gr-cheats', name: 'GamesRadar: чит-коды', url: 'https://www.gamesradar.com/games/grand-theft-auto/gta-6-cheats/', what: 'Комбинации для всех 61 чита' },
  { id: 'vice-cheats', name: 'VICE: чит-коды', url: 'https://www.vice.com/en/article/gta-6-cheat-codes-list/', what: 'Сверка комбинаций и способа ввода' },
  { id: 'ever-weap', name: 'EverGamer: характеристики оружия', url: 'https://gta6.evergamer.com/weapons', what: 'Характеристики 53 стволов (сводит IGN и GTABase)' },
  { id: 'mob-weap', name: 'Mobalytics: оружие', url: 'https://mobalytics.gg/gamebase/guides/grand-theft-auto-6-weapons-list', what: 'Цены и характеристики, сверка' },
  { id: 'keen-weap', name: 'KeenGamer: оружие', url: 'https://www.keengamer.com/articles/guides/gta-6-all-weapons-list-and-how-to-get-them/', what: 'Цены, уникальные варианты и где их взять, магазины' },
  { id: 's4g-weap', name: 'Space4Games: уникальное оружие', url: 'https://space4games.com/en/games-en/gta-6-unique-weapons-locations-stats/', what: 'Сверка мест нескольких уникальных стволов' },
  { id: 'ig-cars', name: 'Insider Gaming: 20 самых быстрых машин', url: 'https://insider-gaming.com/top-20-fastest-cars-in-gta-6-all-locations-how-to-get-them/', what: 'Скорость по игровой характеристике и способ получения' },
  { id: 'tracker-cars', name: 'Tracker.gg: самые быстрые машины', url: 'https://tracker.gg/gta6/articles/gta-6-fastest-cars', what: 'Сверка первой десятки по скорости' },
  { id: 'lc-cars', name: 'LibertyCity: транспорт', url: 'https://libertycity.net/guides/gta-6/9981-gta-6-cars-list-all-confirmed-vehicles.html', what: 'Список транспорта по классам, регистрация, сканирование' },
  { id: 'meow', name: 'MeowDB: глитчи и баги', url: 'https://meowdb.com/gta6/glitches', what: 'Сообщения игроков о багах, эксплойтах и обходах' },
  { id: 'ibt', name: 'IBTimes UK: что не исправил первый патч', url: 'https://www.ibtimes.co.uk/gta-6-patch-chapter-3-softlock-red-barn-exploit-1834362', what: 'Денежный эксплойт и блокировка Джейсона после патча' },
  { id: 'bugs', name: 'GTA6Bugs: денежный глитч', url: 'https://gta6bugs.com/bugs/gta-6-money-glitch-apollo-aggregates-warehouse', what: 'Состояние эксплойта Apollo Aggregates после патча' },
  { id: 'duuro', name: 'Duuro Plays: бесконечные деньги', url: 'https://duuro.net/blog/gta-6-infinite-money-glitch', what: 'Место и порядок действий для эксплойта' },
];

const BY_ID = new Map(GUIDE_SOURCES.map((source) => [source.id, source]));

export function guideSource(id: string): GuideSource | undefined {
  return BY_ID.get(id);
}
