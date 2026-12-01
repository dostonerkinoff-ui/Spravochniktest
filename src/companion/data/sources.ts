/**
 * Source Manager registry. One entry per source of data or media, with what was actually
 * checked. Swapping a data source means changing its entry and its loader, not the app.
 */
export interface SourceEntry {
  id: string;
  name: string;
  url: string | null;
  kindRu: string;
  kindEn: string;
  /** What the app takes from it right now. */
  useRu: string;
  useEn: string;
  license: string;
  termsRu: string;
  termsEn: string;
  /** Whether automated collection is permitted, as far as it was verified. */
  automated: 'file' | 'allowed' | 'not-checked' | 'not-used';
  status: 'in-use' | 'reference' | 'not-used';
  checked: string;
}

export const SOURCES: SourceEntry[] = [
  {
    id: 'public-base',
    name: 'База объектов: совпадает с картой GTABase',
    url: 'https://www.gtabase.com/gta-6/map/',
    kindRu: 'Координаты, названия и описания объектов',
    kindEn: 'Coordinates, names and descriptions of places',
    useRu: 'Все 6 512 объектов карты и базы, 115 категорий',
    useEn: 'All 6,512 map and database places, 115 categories',
    license: 'Не указана; разрешение запрошено, ответа пока нет',
    termsRu:
      'Файл получен из общедоступного каталога gta-vi.duckdns.org. По названиям категорий и числу объектов в них он совпадает с интерактивной картой сайта GTABase, а описания написаны её участниками, поэтому источником считается GTABase. Лицензии на повторное использование нет: владелец отправил GTABase письмо с просьбой о разрешении (ноябрь 2026 года), ответа пока нет; до ответа база используется только в этом бесплатном любительском проекте. Будет убрана по первой просьбе: приложение работает и с файлом, который владелец загружает сам.',
    termsEn:
      'The file was obtained from the publicly available catalogue at gta-vi.duckdns.org. Its category names and the number of places in each match the interactive map of GTABase, and the descriptions were written by its members, so GTABase is treated as the source. There is no licence for reuse: the owner has sent GTABase a request for permission (November 2026) and has no answer yet, and until an answer the base is used only in this free amateur project. It will be removed on the first request; the app also works with a file the owner loads.',
    automated: 'file',
    status: 'in-use',
    checked: '2026-11-29',
  },
  {
    id: 'ru-descriptions',
    name: 'Русский перевод названий и описаний объектов',
    url: null,
    kindRu: 'Машинный перевод названий и описаний с английского',
    kindEn: 'Machine translation of the names and descriptions from English',
    useRu: '3 370 описаний и 4 182 названия: показываются при русском языке с пометкой «Переведено», оригинал стоит под переводом',
    useEn: '3,370 descriptions and 4,182 names: shown when Russian is chosen, marked as translated, with the original underneath',
    license: 'Как у исходного файла',
    termsRu:
      'Перевод сделан Claude по названиям и описаниям из общедоступной базы объектов; это производный текст с тем же статусом, что и у исходного файла, и он будет убран вместе с ним. Оригинал не изменён. В названиях переведены только общие слова («Сейф», «Банкомат», «Пасхалка»); имена мест, машин, оружия, карточек и персонажей оставлены как в игре. Цифры, коды и суммы сверены с оригиналом автоматически при сборке; смысл перевода человеком не проверялся.',
    termsEn:
      'Made by Claude from the names and descriptions in the public point base; a derived text with the same standing as that file, to be removed together with it. The original is unchanged. Only the generic words of a name are translated (Safe, ATM, Easter Egg); names of places, vehicles, weapons, cards and characters are kept as in the game. Numbers, codes and sums are checked against the original at build time; the meaning has not been reviewed by a person.',
    automated: 'file',
    status: 'in-use',
    checked: '2026-11-29',
  },
  {
    id: 'leonida-atlas',
    name: 'Leonida Atlas by Emanuel De Almeida',
    url: 'https://github.com/lmdatech/gta6-leonida-atlas',
    kindRu: 'Исходный код: карта, координаты, хранение, офлайн',
    kindEn: 'Source code: map, coordinates, storage, offline',
    useRu: 'Основа приложения, версия 0.8.2',
    useEn: 'The foundation of this app, version 0.8.2',
    license: 'AGPL-3.0-only',
    termsRu:
      'Изменённый код должен оставаться открытым под той же лицензией и быть доступен пользователям опубликованного сайта. 30 ноября 2026 года автор письменно разрешил владельцу этого форка публиковать сборку в App Store. Условия: исходный код каждой сборки открыт, авторство указано со ссылкой, приложение названо неофициальным, в нём нет чужих данных и картинок без прав. Разрешение относится только к коду самого автора.',
    termsEn:
      'Modified code must stay open under the same licence and be available to users of a published site. On 30 November 2026 the author gave the owner of this fork written permission to publish a build on the App Store. Conditions: the source of every build is public, the credit and link are shown, the app says it is unofficial, and it holds no third-party data or images without rights. The permission covers the author\'s own code only.',
    automated: 'allowed',
    status: 'in-use',
    checked: '2026-11-30',
  },
  {
    id: 'gtadb',
    name: 'GTADB / Map GTA',
    url: 'https://map.gtadb.org',
    kindRu: 'Каталог сообщества и карта-реконструкция Yanis v16',
    kindEn: 'Community catalogue and the Yanis v16 reconstruction map',
    useRu: 'Слой сообщества (5 066 записей, снимок от 29 ноября 2026 года) и подложка «Схема»',
    useEn: 'The community layer (5,066 records, snapshot of 29 November 2026) and the "Sketch" basemap',
    license: 'CC BY 4.0',
    termsRu: 'Нужно указывать авторство: gtadb.org и участники. Указано на карте и в этом разделе.',
    termsEn: 'Attribution required: gtadb.org and contributors. Shown on the map and here.',
    automated: 'allowed',
    status: 'in-use',
    checked: '2026-11-29',
  },
  {
    id: 'gtadb-tiles',
    name: 'GTA VI Map Tiles (CC BY 4.0) — map.gtadb.org',
    url: 'https://github.com/rolux/gtadb.org/tree/main/maps/tiles',
    kindRu: 'Карта из игры, нарезанная на плитки',
    kindEn: 'The in-game map cut into tiles',
    useRu: 'Подложки «Авто» и «Игра»: уровни 0–5, до одной игровой единицы на пиксель',
    useEn: 'The "Auto" and "Game" basemaps: levels 0–5, down to one game unit per pixel',
    license: 'CC BY 4.0 на плитки; рисунок карты © Rockstar Games',
    termsRu:
      'GTADB разрешает использовать плитки с указанием авторства и просит брать их из репозитория, а не с сайта. Плитки скопированы без изменений, уровень 6 не включён. Сам рисунок карты принадлежит Rockstar Games: лицензия GTADB на него не распространяется, по требованию правообладателя подложка будет убрана.',
    termsEn:
      'GTADB allows reuse of the tiles with attribution and asks to take them from the repository, not the site. The tiles are copied unchanged; level 6 is left out. The map artwork itself belongs to Rockstar Games: the GTADB licence does not cover it, and the basemap will be removed if the rights holder asks.',
    automated: 'allowed',
    status: 'in-use',
    checked: '2026-11-30',
  },
  {
    id: 'own-map',
    name: 'Карта самой игры GTA VI (© Rockstar Games) — плитки GTADB',
    url: 'https://map.gtadb.org',
    kindRu: 'Игровая карта, с которой снято расположение дорог, домов, берега и железной дороги',
    kindEn: 'The in-game map, from which the positions of roads, buildings, the shore and the railway were read',
    useRu: 'Подложка «Своя»: перерисовка в цветах справочника, уровни 0–6 (вблизи два пикселя на метр). Игровая картинка в неё не копируется',
    useEn: 'The "Own" basemap: a redrawing in the companion palette, levels 0–6 (two pixels per metre up close). The game picture is not copied into it',
    license: 'Нет лицензии на саму карту; работа GTADB над плитками: CC BY 4.0',
    termsRu:
      'Программа scripts/build-own-map.py читает с игровой карты, где находятся вода, зелень, песок, дома, железная дорога, улицы, проезды, площадки и шоссе, и рисует каждую поверхность заново в цветах справочника. Дома перерисованы многоугольниками, у шоссе оставлены кромки, мосты над водой обведены. Ни одной точки игровой картинки в подложке нет, её цвета, тени крыш и рисунок глубин моря не повторяются. Но расположение всего взято с карты игры, а она принадлежит Rockstar Games: лицензии на это нет, разрешения никто не давал. GTADB разрешает использовать свои плитки с указанием авторства («GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org»), но его лицензия не распространяется на саму карту. Перерисовка неофициальная, сделана по решению владельца справочника и будет убрана по требованию правообладателя. Прежняя версия подложки, по карте сообщества Yanis v16, была приблизительная; её можно собрать тем же скриптом с ключом --geometry community.',
    termsEn:
      'The program scripts/build-own-map.py reads from the in-game map where the water, vegetation, sand, buildings, the railway, streets, lanes, yards and motorways are, and paints every surface afresh in the companion palette. Buildings are redrawn as polygons, motorways keep their edge lines, bridges over water are outlined. The basemap holds no pixel of the game picture and does not repeat its colours, roof shading or sea depth pattern. But the position of everything is taken from the map of the game, which belongs to Rockstar Games: there is no licence for that and nobody gave permission. GTADB allows reuse of its tiles with attribution ("GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org"), but its licence does not cover the map itself. The redrawing is unofficial, was made by decision of the companion’s owner, and will be removed if the rights holder asks. The earlier version of the basemap, from the Yanis v16 community map, was approximate; the same script builds it with --geometry community.',
    automated: 'allowed',
    status: 'in-use',
    checked: '2026-12-02',
  },
  {
    id: 'map-poster',
    name: 'Leonida_Map_Poster_Printable.jpg',
    url: null,
    kindRu: 'Изображение карты с сеткой',
    kindEn: 'Map image with a grid',
    useRu: 'В приложение не входит. Свой файл можно загрузить в разделе «Моя игра → Постер»: тогда появятся подложка «Постер» и просмотр целиком. Инструмент «Квадрат постера» работает и без картинки',
    useEn: 'Not part of the app. Your own file can be loaded under "My game → Poster": that adds the "Poster" basemap and the full view. The poster grid tool works without the picture',
    license: 'Права принадлежат Rockstar Games',
    termsRu:
      'Это художественная работа Rockstar Games без лицензии на распространение, поэтому 30 ноября 2026 года файл убран из опубликованной версии. Загруженный владельцем устройства файл хранится только на этом устройстве и никуда не отправляется.',
    termsEn:
      'This is Rockstar Games artwork with no redistribution licence, so the file was removed from the published version on 30 November 2026. A file loaded by the owner of the device stays on that device only and is not sent anywhere.',
    automated: 'file',
    status: 'not-used',
    checked: '2026-11-30',
  },
  {
    id: 'tabler-icons',
    name: 'Tabler Icons',
    url: 'https://github.com/tabler/tabler-icons',
    kindRu: 'Иконки интерфейса и категорий',
    kindEn: 'Interface and category icons',
    useRu: 'Все значки приложения; три значка (пистолеты, фламинго) нарисованы специально',
    useEn: 'Every icon in the app; three glyphs (pistols, flamingo) are drawn for it',
    license: 'MIT',
    termsRu: 'Свободное использование с сохранением уведомления о лицензии.',
    termsEn: 'Free use with the licence notice kept.',
    automated: 'allowed',
    status: 'in-use',
    checked: '2026-11-29',
  },
  {
    id: 'fonts',
    name: 'Golos Text, Oswald, Inter',
    url: 'https://fontsource.org',
    kindRu: 'Шрифты',
    kindEn: 'Typefaces',
    useRu: 'Текст интерфейса и заголовки',
    useEn: 'Interface text and headings',
    license: 'SIL Open Font License 1.1',
    termsRu: 'Свободное использование и встраивание.',
    termsEn: 'Free to use and embed.',
    automated: 'allowed',
    status: 'in-use',
    checked: '2026-11-29',
  },
  {
    id: 'gta-vi-duckdns',
    name: 'gta-vi.duckdns.org',
    url: 'https://gta-vi.duckdns.org/',
    kindRu: 'Интерактивная карта (образец)',
    kindEn: 'Interactive map (reference)',
    useRu: 'Только как образец; данные с сайта автоматически не собираются',
    useEn: 'Reference only; nothing is collected from the site automatically',
    license: 'Не указана',
    termsRu: 'На странице нет лицензии и условий использования; автор указан как Andy. По логотипу MyBase и входу через аккаунт GTABase похоже на копию карты GTABase. Обновлялась 27.11.2026.',
    termsEn: 'The page states no licence or terms; the author is given as Andy. Its MyBase logo and GTABase sign-in suggest a copy of the GTABase map. Last updated 27 Nov 2026.',
    automated: 'not-checked',
    status: 'reference',
    checked: '2026-11-29',
  },
  ...[
    ['gtabase', 'GTABase', 'https://www.gtabase.com/gta-6/map/'],
    ['gtaclub', 'GTA Club', 'https://gtaclub.app/'],
    ['leonidaguide', 'Leonida Guide', 'https://leonidaguide.gg/en/'],
    ['gtaaddict', 'GTA Addict', 'https://gtaaddict.com/'],
    ['leonidaexplorer', 'Leonida Explorer', 'https://leonidaexplorer.com/'],
    ['gta-wiki', 'GTA Wiki', 'https://gta.wiki/'],
    ['ign', 'IGN', 'https://www.ign.com/'],
    ['reddit-gta6', 'r/GTA6', 'https://www.reddit.com/r/GTA6/'],
    ['rockstar', 'Rockstar Games', 'https://www.rockstargames.com/VI'],
  ].map(
    ([id, name, url]): SourceEntry => ({
      id: id!,
      name: name!,
      url: url!,
      kindRu: id === 'rockstar' ? 'Официальные материалы' : 'Справочник или сообщество',
      kindEn: id === 'rockstar' ? 'Official material' : 'Reference or community',
      useRu: 'Пока не используется: намечен для миссий, оружия и транспорта',
      useEn: 'Not used yet: planned for missions, weapons and vehicles',
      license: 'Не проверена',
      termsRu: 'Условия использования ещё не проверены. До проверки тексты и изображения отсюда не берутся.',
      termsEn: 'Terms not reviewed yet. No text or images are taken from here until they are.',
      automated: 'not-used',
      status: 'not-used',
      checked: '2026-11-29',
    }),
  ),
];
