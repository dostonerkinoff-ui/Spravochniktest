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
  { id: 'scoop-enc', name: 'GTA Scoop: случайные встречи по регионам', url: 'https://gtascoop.com/guides/gta-6-random-encounters/', what: 'Что делать во встречах, награды, правила повторного появления; указано, какое издание описало каждую встречу' },
  { id: 'wiki-eggs', name: 'GTA 6 Wiki (gta6wiki.eu): пасхалки', url: 'https://gta6wiki.eu/easter-eggs/', what: 'Список пасхалок с местами и пометкой, где издания расходятся' },
  { id: 'ppx-hyde', name: 'PowerPyx: Hyde Island Kidnapping', url: 'https://www.powerpyx.com/gta-6-hyde-island-kidnapping-easter-egg/', what: 'Два способа начать охоту на Hyde Island, награда' },
  { id: 'gtabase-hyde', name: 'GTABase: Manhunt (Hyde Island)', url: 'https://www.gtabase.com/gta-6/strangers/manhunt-hyde-island', what: 'Название задания, как его открыть' },
  { id: 'gtabase-paws', name: 'GTABase: No Paws Clause', url: 'https://www.gtabase.com/gta-6/strangers/no-paws-clause', what: 'Шаги задания с Chase, выбор награды' },
  { id: 'gfin-paws', name: 'Gfinity: задание с фурри', url: 'https://www.gfinityesports.com/article/gta-6-how-to-find-the-furry-side-mission-location-rewards', what: 'Место, время и сумма награды, сверка с GTABase' },
  { id: 'gtabase-capri', name: 'GTABase: Capri Cops (By Invitation Only)', url: 'https://www.gtabase.com/gta-6/strangers/by-invitation-only', what: 'Как начать тайное задание в Capri, где лежит дробовик' },
  { id: 'gr-capri', name: 'GameRant: тайное задание полиции Capri', url: 'https://gamerant.com/gta-6-capri-cops-secret-mission-cell-keys/', what: 'Сверка шагов побега и награды' },
  { id: 'ppx-lawyer', name: 'PowerPyx: Dumpster Man (Dumpster Lawyer)', url: 'https://www.powerpyx.com/gta-6-dumpster-man-dumpster-lawyer-character/', what: 'Где появляется юрист из мусорного бака и что ему дать' },
  { id: 'ppx-flush', name: 'PowerPyx: The Final Flush', url: 'https://www.powerpyx.com/gta-6-the-final-flush-meet-at-franks-waffles-walkthrough/', what: 'Шаги задания Dr. Merle, награда, зачёт в трофей' },
  { id: 'gr-flush', name: 'GameRant: The Final Flush', url: 'https://gamerant.com/gta-6-the-final-flush-quest-dr-merle-increase-stamina/', what: 'Как начать задание через QR-код, сверка награды' },
  { id: 'keen-portal', name: 'KeenGamer: портал в Vice City', url: 'https://www.keengamer.com/articles/guides/how-to-open-the-vice-city-portal-in-gta-6-and-get-tommy-vercettis-shirt/', what: 'Шаги загадки с подстанциями, время портала, награды' },
  { id: 'vice-portal', name: 'VICE: рубашка Tommy Vercetti', url: 'https://www.vice.com/en/article/gta-6-tommy-vercetti-shirt-vice-city-easter-egg/', what: 'Сверка шагов и текста сообщения' },
  { id: 'house-portal', name: 'GTA6.house: 12 подстанций', url: 'https://gta6.house/guides/gta-6-vice-city-portal-easter-egg-substations', what: 'Порядок кнопок на подстанциях, список наград' },
  { id: 'keen-alien', name: 'KeenGamer: похищение и сон с пришельцами', url: 'https://www.keengamer.com/articles/guides/gta-6-alien-dreams-walkthrough-ufo-abduction/', what: 'Этапы: НЛО, сон, комплекс у Southpoint Airfield' },
  { id: 'gs-alien', name: 'GameSpot: как найти пришельцев', url: 'https://www.gamespot.com/articles/gta-6-has-aliens-and-heres-how-to-find-them/', what: 'Как попасть в комплекс, сверка кода' },
  { id: 'beebom-alien', name: 'Beebom: спасение пришельца', url: 'https://beebom.com/gta-6-alien-dreams-quest-permanent-stat-buffs/', what: 'Порядок дверей, молоко, постоянные прибавки' },
  { id: 'vgc-ghost', name: 'VGC: проклятый нож и корабль-призрак', url: 'https://www.videogameschronicle.com/guide/gta-6-cursed-knife-ghost-ship-easter-egg-walkthrough/', what: 'Место, время начала, дневник' },
  { id: 'dex-ghost', name: 'Dexerto: корабль-призрак', url: 'https://www.dexerto.com/wikis/gta-6/easter-eggs/ghost-ship/', what: 'Порядок шагов, время выхода в море' },
  { id: 'keen-satan', name: 'KeenGamer: бой с Сатаной', url: 'https://www.keengamer.com/articles/guides/gta-6-satan-mission-walkthrough-and-hellspawn-shotgun/', what: 'Шаги ритуала, бой, награды' },
  { id: 'gtabase-satan', name: 'GTABase: событие с Сатаной', url: 'https://www.gtabase.com/gta-6/articles/how-to-fight-satan-in-gta-6', what: 'Где дом, как начать, как пройти' },
  { id: 'dot-satan', name: 'Dot Esports: Circles of Hell', url: 'https://dotesports.com/gta/guides/gta-6-hell-satan-port-gellhorn', what: 'Время, глава и условие «в одиночку»' },
  { id: 'gamer-crab', name: 'TheGamer: гигантский краб и Crabshack VF5', url: 'https://www.thegamer.com/grand-theft-auto-6-giant-crab-location-crabshack-vf5-legendary-smg-research-code-safe-double-success-guide/', what: 'Решение загадки лаборатории' },
  { id: 'boom-crab', name: 'GTA BOOM: Crabshack VF5', url: 'https://www.gtaboom.com/gta-6-crabshack-vf5-location-5a19', what: 'Сверка пароля и кодов' },
  { id: 'dex-marbelle', name: 'Dexerto: отель Marbelle', url: 'https://www.dexerto.com/wikis/gta-6/easter-eggs/marbelle-hotel--silent-hill-easter-egg/', what: 'Где отель, как запустить сцену, код сейфа' },
  { id: 'vgc-marbelle', name: 'VGC: отель Marbelle и код сейфа', url: 'https://www.videogameschronicle.com/guide/gta-6-marbelle-hotel-location-and-safe-code-how-to-find-the-silent-hill-easter-egg/', what: 'Сверка входа и кода' },
  { id: 'push-tourists', name: 'Push Square: пропавшие туристы', url: 'https://www.pushsquare.com/guides/gta-6-gellhorn-missing-tourists-locations', what: 'Склад с фотографиями и три места' },
  { id: 'beebom-killer', name: 'Beebom: серийный убийца', url: 'https://beebom.com/gta-6-serial-killer-missing-persons-quest/', what: 'Порядок задания, развязка, награды' },
  { id: 'wiki-missions', name: 'GTA Wiki: список миссий GTA VI', url: 'https://gta.wiki/w/Missions_in_GTA_VI', what: 'Описания сюжетных миссий: кто даёт задание и кого описание называет по имени' },
  { id: 'gtabase-chars', name: 'GTABase: персонажи GTA 6', url: 'https://www.gtabase.com/gta-6/characters/', what: 'Кто есть кто: занятие, связи, первое появление персонажей' },
  { id: 'ol-cast', name: 'Output Lag: актёры и роли', url: 'https://outputlag.com/guides/gta-6-cast-voice-actors/', what: 'Полный список ролей и актёров по официальным титрам Rockstar, радиоведущие, краткие роли' },
  { id: 'beebom-cast', name: 'Beebom: актёрский состав', url: 'https://beebom.com/gta-6-voice-actors-cast/', what: 'Главный и полный состав по титрам Rockstar, возвращающиеся персонажи' },
  { id: 'gr-cast', name: 'GamesRadar: персонажи и актёры', url: 'https://www.gamesradar.com/games/grand-theft-auto/gta-6-characters-cast/', what: 'Сверка главного состава из 57 ролей' },
];

const BY_ID = new Map(GUIDE_SOURCES.map((source) => [source.id, source]));

export function guideSource(id: string): GuideSource | undefined {
  return BY_ID.get(id);
}
