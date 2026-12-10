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
    useRu: 'Слой сообщества (6 049 записей, снимок от 9 декабря 2026 года) и подложка «Схема»',
    useEn: 'The community layer (6,049 records, snapshot of 9 December 2026) and the "Sketch" basemap',
    license: 'CC BY 4.0',
    termsRu: 'Нужно указывать авторство: gtadb.org и участники. Указано на карте и в этом разделе. Текст лицензии: https://creativecommons.org/licenses/by/4.0/. Что мы изменили: записи переведены в формат приложения, названия районов и виды мест переведены на русский, виды мест собраны в группы; положение мест не менялось. Данные взяты из репозитория проекта на GitHub, как просят авторы.',
    termsEn: 'Attribution required: gtadb.org and contributors. Shown on the map and here. Licence text: https://creativecommons.org/licenses/by/4.0/. What we changed: the records were converted to the app format, district names and kinds of places were translated into Russian, and kinds of places were grouped; positions were not changed. The data was taken from the project repository on GitHub, as its authors ask.',
    automated: 'allowed',
    status: 'in-use',
    checked: '2026-12-09',
  },
  {
    id: 'gtavimap',
    name: 'GTAVIMap by Jean Ropke',
    url: 'https://jeanropke.github.io/GTAVIMap/',
    kindRu: 'Независимая карта Леониды: коллекционное, сейфы, банкоматы, остановки, трюки, события',
    kindEn: 'An independent map of Leonida: collectibles, safes, ATMs, bus stops, stunts, events',
    useRu: 'База мест: 6 117 точек. 5 112 получены через набор GTA6Help (снимок от 9 декабря 2026 года), ещё 1 005 — через набор Leonida Atlas (phall1, сборка от 8 декабря 2026 года): редкий транспорт, редкие животные, магазины одежды, часы, пасхалки',
    useEn: 'The point base: 6,117 places. 5,112 were received through the GTA6Help list (snapshot of 9 December 2026), another 1,005 through the Leonida Atlas dataset (phall1, built on 8 December 2026): rare vehicles, rare animals, clothing shops, watches, easter eggs',
    license: 'Отдельной лицензии нет; на сайте автора сказано, что собранные данные можно использовать повторно',
    termsRu:
      'На сайте GTAVIMap написано, что данные, собранные GTAVIMap, можно использовать повторно, с оговоркой о правах владельцев игры; фраза прочитана 9 декабря 2026 года и ещё раз 11 декабря. Что мы изменили: категории переименованы в категории приложения, названия получили русскую строку рядом с оригиналом, описания переведены на русский; положение мест не менялось. У мест из набора GTA6Help из заметок оставлены только коды сейфов. Не взяты около 18 тысяч мест появления обычного транспорта и обычных животных: они закрыли бы всё остальное на карте.',
    termsEn:
      'The GTAVIMap site says that the data GTAVIMap collected may be reused, subject to the rights of the owners of the game; the sentence was read on 9 December 2026 and again on 11 December. What we changed: categories were renamed to the categories of this app, names got a Russian line next to the original, descriptions were translated into Russian; positions were not changed. For places from the GTA6Help list, only safe codes were kept of the notes. About 18 thousand spawn points of ordinary vehicles and ordinary animals were left out: they would bury everything else on the map.',
    automated: 'allowed',
    status: 'in-use',
    checked: '2026-12-11',
  },
  {
    id: 'gta6help',
    name: 'GTA6Help map data',
    url: 'https://github.com/clientswebynite-blip/gta6-leonida-data',
    kindRu: 'Открытый набор мест карты: сборка GTAVIMap, GTADB и собственных отметок',
    kindEn: 'An open list of map places: GTAVIMap, GTADB and marks of its own, put together',
    useRu: 'Из него взяты строки GTAVIMap (идентификаторы, названия, координаты, деление на категории) и 12 собственных мест GTA6Help: семь автовстреч, два уникальных оружия, особая машина, редкое животное и пасхалка',
    useEn: 'Its GTAVIMap rows are taken (identifiers, names, coordinates, the split into categories) and 12 places GTA6Help placed itself: seven car meets, two unique weapons, a standout car, a rare animal and an easter egg',
    license: 'CC BY 4.0 на собственную часть набора',
    termsRu:
      'Нужно указывать авторство GTA6Help и исходные источники. Текст лицензии: https://creativecommons.org/licenses/by/4.0/. Подпись, которую просит GTA6Help: «Map data: GTA6Help (https://gta6help.com/map/data/), CC BY 4.0». Собственные места GTA6Help поставлены по картам из гайдов или по словесному описанию: в карточке каждого сказано, как именно, и где положение приблизительное. Что мы изменили: категории переименованы, названия получили русскую строку. Из 98 собственных мест взяты 12. Не взяты 84 магазина одежды и обуви: это те же магазины, что GTAVIMap отмечает точно, и на карте каждый стоял бы дважды. Не взяты ещё два места, которые GTAVIMap уже отмечает точнее. Фотографии GTA6Help не взяты.',
    termsEn:
      'Attribution to GTA6Help and to the original sources is required. Licence text: https://creativecommons.org/licenses/by/4.0/. The credit line GTA6Help asks for: "Map data: GTA6Help (https://gta6help.com/map/data/), CC BY 4.0". GTA6Help placed its own places from maps shown in guides or from a written description: each card says which, and where the position is approximate. What we changed: categories were renamed, names got a Russian line. Of its 98 own places, 12 are taken. Its 84 clothing and shoe shops are not: they are the same shops GTAVIMap marks exactly, and each would stand on the map twice. Two more places that GTAVIMap already marks more exactly are not taken either. Its photos are not taken.',
    automated: 'allowed',
    status: 'in-use',
    checked: '2026-12-11',
  },
  {
    id: 'leonida-atlas-phall',
    name: 'Leonida Atlas dataset by phall1 (gta.phall.io)',
    url: 'https://github.com/phall1/leonida-atlas',
    kindRu: 'Открытый набор данных о карте: у каждой записи указан её источник',
    kindEn: 'An open map dataset in which every record names its source',
    useRu: 'Через него получены 1 005 мест GTAVIMap, которых не было в базе. Другие записи набора не взяты',
    useEn: 'The 1,005 GTAVIMap places that the base lacked were received through it. No other record of the dataset is taken',
    license: 'Код: MIT. Данные: условия каждого источника (файл DATA-LICENSE.md набора)',
    termsRu:
      'Набор сохраняет условия исходных источников и просит оставлять их подписи. Взяты только записи с источником GTAVIMap: название, положение, вид места и описание. Сайт GTAVIMap с рабочей машины не читается, поэтому данные взяты через этот набор; фраза GTAVIMap о повторном использовании прочитана на его сайте отдельно. Набор не связан с проектом Leonida Atlas by Emanuel De Almeida, на котором построен справочник: это разные проекты с похожими названиями.',
    termsEn:
      'The dataset keeps the terms of the original sources and asks to keep their credit lines. Only records whose source is GTAVIMap are taken: name, position, kind of place and description. The GTAVIMap site cannot be read from the build machine, so the data came through this dataset; GTAVIMap\'s sentence on reuse was read on its own site separately. The dataset is not related to Leonida Atlas by Emanuel De Almeida, on which this companion is built: the two projects only share a similar name.',
    automated: 'allowed',
    status: 'in-use',
    checked: '2026-12-11',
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
];
