import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Разделы' }).getByRole('button', { name, exact: true });
const placeSheet = (page: Page, name: string) => page.getByRole('dialog', { name, exact: true });

async function open(page: Page, path = '/'): Promise<void> {
  await page.goto(path);
  await expect(page).toHaveTitle(/Справочник/);
  await expect(page.getByRole('navigation', { name: 'Разделы' })).toBeVisible();
  await expect(page.getByText('Загружаю карту и базу объектов…')).toHaveCount(0);
}

async function searchFor(page: Page, query: string): Promise<void> {
  await page.locator('.lz-page .lz-searchpill, .lz-mapwrap:not([hidden]) .lz-searchpill').first().click();
  await page.getByRole('searchbox', { name: 'Поиск по всей базе' }).fill(query);
}

test('opens on a phone with all 6,512 places and six sections', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page);
  for (const name of ['Главная', 'Миссии', 'Карта', 'База', 'Инструменты', 'Моя игра']) await expect(tab(page, name)).toBeVisible();
  await expect(page.getByText(/На карте 6\s512 объектов/)).toBeVisible();
  // Nothing may scroll sideways on a phone.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await tab(page, 'Карта').click();
  await expect(page.getByRole('region', { name: 'Leonida interactive map', exact: true })).toBeVisible();
  await expect(page.locator('.atlas-map-caption')).toContainText(/6\s512 объектов на экране/);
  await expect(page.locator('.atlas-map-marker').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('the map draws its own basemap by default, names where it comes from, and lets the reader pick another', async ({ page }) => {
  const missing: string[] = [];
  page.on('response', (response) => {
    if (/\/assets\/(gtadb-map|own-map)\//.test(response.url()) && !response.ok()) missing.push(response.url());
  });
  // A place opens close up: map tiles are under the markers.
  await open(page, '/?place=fence-005');
  await expect(page.locator('img.leaflet-tile.leaflet-tile-loaded').first()).toBeVisible();
  // Nothing chosen yet: the companion's own map is the one shown.
  expect(await page.locator('img.leaflet-tile').first().getAttribute('src')).toMatch(/assets\/own-map\/(tiles\/\d\/\d,\d+,\d+|sea)\.webp$/);
  await page.getByRole('dialog').getByRole('button', { name: 'Закрыть' }).click();

  await page.getByRole('button', { name: 'Слои карты' }).click();
  const layers = page.getByRole('dialog', { name: 'Слои карты' });
  // The poster is not part of the app, so the game map, the own map and the sketch are offered.
  for (const name of ['Своя', 'Игра', 'Схема']) await expect(layers.getByRole('button', { name, exact: true })).toBeVisible();
  for (const name of ['Авто', 'Постер']) await expect(layers.getByRole('button', { name, exact: true })).toHaveCount(0);
  await expect(layers.getByRole('button', { name: 'Своя', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(layers).toContainText('Постер в приложение не входит');
  // The licence of the tiles and the owner of the artwork are named where the choice is made.
  await expect(layers).toContainText('GTA VI Map Tiles (CC BY 4.0)');
  await expect(layers).toContainText('© Rockstar Games');

  // The old sketch has no tiles; the game map has no poster on top.
  await layers.getByRole('button', { name: 'Схема', exact: true }).click();
  await expect(page.locator('img.leaflet-tile')).toHaveCount(0);
  await layers.getByRole('button', { name: 'Игра', exact: true }).click();
  await expect(page.locator('img.leaflet-tile.leaflet-tile-loaded').first()).toBeVisible();
  await expect(page.locator('.atlas-poster-basemap')).toHaveCount(0);
  expect(missing).toEqual([]);
});

test('search understands Russian, typos and coordinates, and opens a place on the map', async ({ page }) => {
  await open(page);
  await searchFor(page, 'банкоматы в вайс сити');
  await expect(page.getByRole('button', { name: /Банкоматы рядом с Vice City/ })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Поиск по всей базе' }).fill('-2354, -5532');
  await expect(page.getByRole('button', { name: /Что рядом с -2354, -5532/ })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Поиск по всей базе' }).fill('starlte motel');
  await page.getByRole('button', { name: 'Показать на карте' }).first().click();
  // A proper name keeps its spelling and gets the kind of object in front.
  const sheet = placeSheet(page, 'Убежище: Starlet Motel');
  await expect(sheet.locator('.lz-origname')).toHaveText('Starlet Motel');
  await expect(sheet).toBeVisible();
  await expect(sheet.getByText('-5355')).toBeVisible();
  await expect(sheet.getByText('3462')).toBeVisible();
  await expect(tab(page, 'Карта')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.atlas-map-marker.is-selected')).toBeVisible();
  // The 3D view was removed: the card has no such button.
  await expect(page.getByRole('button', { name: /3D/ })).toHaveCount(0);
  // The map remembers where the user came from.
  await sheet.getByRole('button', { name: 'Закрыть' }).click();
  await page.getByRole('button', { name: 'Главная' }).first().click();
  await expect(tab(page, 'Главная')).toHaveAttribute('aria-current', 'page');
});

test('an old link to the removed 3D view opens the same place on the map', async ({ page }) => {
  await open(page, '/?view=3d&place=safe-006');
  await expect(tab(page, 'Карта')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.atlas-map-marker.is-selected')).toBeVisible();
  await expect(page.locator('[data-walk-world]')).toHaveCount(0);
  await expect(page.getByText(/Открываю 3D|Opening 3D/)).toHaveCount(0);
});

test('found marks, favorites and notes survive a reload and feed the tracker', async ({ page }) => {
  await open(page, '/?place=bank-001');
  const sheet = placeSheet(page, 'Банк: Fleeca, Вашингтон-Бич');
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'Отметить найденным' }).click();
  await sheet.getByRole('button', { name: 'В избранное' }).click();
  await sheet.getByRole('button', { name: 'Описание, заметка и что рядом' }).click();
  await sheet.getByPlaceholder(/Например: код от сейфа/).fill('Заходить со двора');
  await sheet.getByRole('button', { name: 'Сохранить заметку' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Заметка сохранена' })).toBeVisible();
  await page.reload();
  await expect(placeSheet(page, 'Банк: Fleeca, Вашингтон-Бич').getByRole('button', { name: 'Найдено' })).toHaveAttribute('aria-pressed', 'true');
  await expect(placeSheet(page, 'Банк: Fleeca, Вашингтон-Бич').getByRole('button', { name: 'В избранном' })).toHaveAttribute('aria-pressed', 'true');
  await placeSheet(page, 'Банк: Fleeca, Вашингтон-Бич').getByRole('button', { name: 'Описание, заметка и что рядом' }).click();
  await expect(placeSheet(page, 'Банк: Fleeca, Вашингтон-Бич').getByPlaceholder(/Например: код от сейфа/)).toHaveValue('Заходить со двора');
  await page.keyboard.press('Escape');
  await tab(page, 'Моя игра').click();
  await expect(page.getByRole('button', { name: /^Найдено/ })).toContainText('1');
  await expect(page.getByRole('button', { name: /^Избранное/ })).toContainText('1');
  await expect(page.getByRole('button', { name: /^Заметки/ })).toContainText('1');
});

test('filters combine, show on the map, and Back returns to the same list', async ({ page }) => {
  await open(page);
  await tab(page, 'База').click();
  // «Оружие» is both a reference page and a group of map places; this is the group.
  await page.getByRole('button', { name: /Оружие Категорий/ }).click();
  await page.getByRole('button', { name: /Уникальное оружие/ }).click();
  await expect(page.getByText(/^117 в списке/)).toBeVisible();
  await page.getByRole('button', { name: 'Фильтры' }).click();
  const filters = page.getByRole('dialog', { name: 'Фильтры' });
  await filters.getByRole('button', { name: /^Vice City/ }).click();
  await filters.getByRole('switch', { name: 'Только с описанием' }).click();
  const show = filters.getByRole('button', { name: /^Показать \d+/ });
  const count = Number((await show.innerText()).replace(/\D/g, ''));
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThan(117);
  await show.click();
  await expect(page.getByText(new RegExp(`^${count} в списке`))).toBeVisible();
  await page.getByRole('button', { name: 'Показать на карте', exact: true }).first().click();
  await expect(tab(page, 'Карта')).toHaveAttribute('aria-current', 'page');
  await page.locator('.lz-back').click();
  await expect(tab(page, 'База')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { name: 'Уникальное оружие' })).toBeVisible();
  await expect(page.getByText(new RegExp(`^${count} в списке`))).toBeVisible();
});

test('spoiler protection hides risky descriptions until asked', async ({ page }) => {
  await open(page, '/?place=safehouse-001');
  const sheet = placeSheet(page, 'Дом Jason');
  await sheet.getByRole('button', { name: 'Описание, заметка и что рядом' }).click();
  await expect(sheet.getByText(/Chapter 1/)).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Показать спойлер' }).click();
  await expect(sheet.getByText(/first safehouse, in Chapter 1/)).toBeVisible();
  await expect(sheet.getByText(/Первое убежище Jason и Lucia, в главе 1/)).toBeVisible();
});

test('descriptions are in Russian, marked as translated, with the original underneath', async ({ page }) => {
  await open(page, '/?place=safe-087');
  const sheet = placeSheet(page, 'Сейф: Balsero');
  // The name is translated too, and the game's own name stays right under it.
  await expect(sheet.locator('.lz-origname')).toHaveText('Safe: Balsero');
  await sheet.getByRole('button', { name: 'Описание, заметка и что рядом' }).click();
  // Safe codes count as spoilers, so neither language is shown before the reader asks.
  await expect(sheet.getByText(/5721/)).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Показать спойлер' }).click();
  await expect(sheet.getByText('В офисе на втором этаже склада. Код: 5721.')).toBeVisible();
  await expect(sheet.getByText('Переведено с английского')).toBeVisible();
  await expect(sheet.getByText('перевод Claude, машинный')).toBeVisible();
  const original = sheet.locator('.lz-original');
  await expect(original).toContainText('Оригинал');
  await expect(original).toContainText('In the upstairs office of the warehouse. Code: 5721.');
  await page.keyboard.press('Escape');


  // English shows the description exactly as supplied, with no translation mark.
  await tab(page, 'Моя игра').click();
  await page.getByRole('button', { name: 'Настройки', exact: true }).click();
  await page.getByRole('group', { name: 'Язык' }).getByRole('button', { name: 'English' }).click();
  await page.goto('/?place=safe-087');
  const english = placeSheet(page, 'Safe: Balsero');
  await english.getByRole('button', { name: 'Description, note and nearby' }).click();
  await english.getByRole('button', { name: 'Show spoiler' }).click();
  await expect(english.getByText('In the upstairs office of the warehouse. Code: 5721.')).toBeVisible();
  await expect(english.getByText('Переведено с английского')).toHaveCount(0);
  await expect(english.locator('.lz-original')).toHaveCount(0);
  await expect(english.locator('.lz-origname')).toHaveCount(0);
});

test('random events and easter eggs say what to do, behind spoiler protection', async ({ page }) => {
  // A secret mission that starts from a random event: steps and outcomes stay closed at level 0.
  await open(page, '/?place=random-event-065');
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: 'Описание, заметка и что рядом' }).click();
  await expect(sheet.getByRole('heading', { name: 'Что делать' })).toBeVisible();
  await expect(sheet.getByText('Полиция окружила человека в костюме лиса.')).toBeVisible();
  await expect(sheet.getByText(/Offer Ride/)).toHaveCount(0);
  await expect(sheet.getByText(/Уникальное оружие/)).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Показать, что делать' }).click();
  await expect(sheet.getByText(/выберите Offer Ride/)).toBeVisible();
  await expect(sheet.getByText(/Furry DW-9 или деньги, на выбор/)).toBeVisible();
  // Options are listed, where they lead is a second step.
  await expect(sheet.getByRole('heading', { name: 'Что взять у Chase' })).toBeVisible();
  await expect(sheet.getByText('$12 500 по одним руководствам, $15 000 по другим.')).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Показать последствия' }).last().click();
  await expect(sheet.getByText('$12 500 по одним руководствам, $15 000 по другим.')).toBeVisible();
  await expect(sheet.getByText('советуют руководства')).toBeVisible();
  await expect(sheet.getByText('Несколько источников').first()).toBeVisible();
  // The card names no other site: it says how many sources there are and links to the one credits page.
  await expect(sheet.getByRole('link', { name: /GTABase/ })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Источники: 3' }).click();
  await expect(page.getByRole('heading', { name: 'Источники этой записи' })).toBeVisible();
  await expect(page.getByRole('link', { name: /GTABase: No Paws Clause/ }).first()).toBeVisible();
  await expect(page.getByText(/Неофициальный любительский проект/).first()).toBeVisible();
  await expect(page.getByText(/совпадает с картой GTABase/)).toBeVisible();
  // Back returns to the same card.
  await page.getByRole('button', { name: 'Назад' }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Описание, заметка и что рядом' })).toBeVisible();
  await page.keyboard.press('Escape');

  // An event nobody has described gets an honest "no data", not invented steps.
  await page.goto('/?place=random-event-091');
  const empty = page.getByRole('dialog');
  await empty.getByRole('button', { name: 'Описание, заметка и что рядом' }).click();
  await expect(empty.getByText('Пока нет подтверждённых данных о том, что здесь нужно делать.')).toBeVisible();
  await page.keyboard.press('Escape');

  // Other categories keep their cards unchanged.
  await page.goto('/?place=atm-001');
  const atm = page.getByRole('dialog');
  await atm.getByRole('button', { name: 'Описание, заметка и что рядом' }).click();
  await expect(atm.getByRole('heading', { name: 'Что делать' })).toHaveCount(0);
});

test('characters can be searched by name, performer and word, with story twists closed', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /Персонажи/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Персонажи' })).toBeVisible();
  const search = page.getByRole('searchbox', { name: 'Поиск по персонажам' });

  // By performer.
  await search.fill('Stephen Root');
  await expect(page.getByText('Найдено: 1')).toBeVisible();
  await page.locator('#g-brian-heder summary').click();
  await expect(page.locator('#g-brian-heder')).toContainText('Контрабандист старой школы');
  await expect(page.locator('#g-brian-heder')).toContainText('Несколько источников');

  // By a Russian word in the description, in any of its forms.
  await search.fill('мотель');
  await expect(page.locator('#g-vicki')).toBeVisible();
  await expect(page.locator('#g-linda')).toBeVisible();

  // A twist stays closed until asked for, although the record is found by it.
  await search.fill('niko');
  await expect(page.getByText('Найдено: 1')).toBeVisible();
  await page.locator('#g-the-hitman summary').click();
  await expect(page.locator('#g-the-hitman')).not.toContainText('Niko Bellic');
  await page.locator('#g-the-hitman').getByRole('button', { name: 'Показать спойлер' }).click();
  await expect(page.locator('#g-the-hitman')).toContainText('Niko Bellic');

  // Radio hosts are found by the real name behind them.
  await search.fill('lana del rey');
  await expect(page.locator('#g-air-delta-dawne')).toContainText('Back Country Radio');

  // The app-wide search finds a character by the performer and opens the record.
  await page.goto('/');
  await page.getByRole('button', { name: /Найти место/ }).click();
  await page.getByRole('searchbox').first().fill('Taryn Manning');
  await page.getByRole('button', { name: /Vicki — Taryn Manning/ }).click();
  await expect(page.locator('#g-vicki')).toHaveAttribute('open', '');
  await expect(page.locator('#g-vicki')).toContainText('Starlet');
});

test('a character card lists where the character appears and leads there and back', async ({ page }) => {
  await open(page);
  // Found through the app-wide search, in Russian.
  await searchFor(page, 'Галифакс');
  await page.getByRole('button', { name: /Benedict Halifax/ }).click();
  const halifax = page.locator('#g-benedict-halifax');
  await expect(halifax).toHaveAttribute('open', '');
  await expect(halifax.getByRole('heading', { name: 'Где встречается' })).toBeVisible();

  // A story mission opens from the card, and Back returns to the same card.
  await halifax.getByRole('button', { name: /Dubious Provenance/ }).click();
  await expect(page.getByRole('heading', { name: 'Dubious Provenance' })).toBeVisible();
  await page.getByRole('button', { name: 'Назад' }).click();
  await expect(page.locator('#g-benedict-halifax')).toHaveAttribute('open', '');

  // A character with everything: missions, a side line, an encounter and map points.
  const search = page.getByRole('searchbox', { name: 'Поиск по персонажам' });
  await search.fill('Shirley');
  const shirley = page.locator('#g-shirley-baker');
  await shirley.locator('summary').click();
  await expect(shirley.getByRole('button', { name: /Tourist Trap/ })).toBeVisible();
  await expect(shirley.getByRole('button', { name: /Встреча на карте/ })).toBeVisible();
  await expect(shirley.getByRole('button', { name: /Точка на карте/ })).toBeVisible();

  // Side missions open on the right line.
  await shirley.getByRole('button', { name: /Побочные задания/ }).click();
  await expect(page.getByRole('heading', { name: 'Побочные задания' })).toBeVisible();
  await expect(page.locator('#g-side-shirley')).toHaveAttribute('open', '');
  await page.getByRole('button', { name: 'Назад' }).click();
  await expect(page.locator('#g-shirley-baker')).toHaveAttribute('open', '');

  // A map point opens as a place card over the page; closing it leaves the character card as it was.
  await page.locator('#g-shirley-baker').getByRole('button', { name: /Точка на карте/ }).click();
  const place = page.getByRole('dialog');
  await expect(place).toContainText('Shirley');
  await expect(place.getByRole('button', { name: 'На карте' })).toBeVisible();
  await place.getByRole('button', { name: 'Закрыть' }).click();
  await expect(page.locator('#g-shirley-baker')).toHaveAttribute('open', '');

  // The encounter opens with its "what to do" block.
  await page.locator('#g-shirley-baker').getByRole('button', { name: /Встреча на карте/ }).click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Что делать' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Закрыть' }).click();

  // A lead gets a way to the full mission list instead of ninety rows.
  await search.fill('Dylan Rourke');
  await page.locator('#g-jason-duval summary').click();
  await expect(page.locator('#g-jason-duval')).toContainText(/вы играете в \d+ миссиях из 91/);

  // A role known only from the credits says so honestly.
  await search.fill('Donatello Lambrini');
  await page.locator('#g-credit-donatello-lambrini summary').click();
  await expect(page.locator('#g-credit-donatello-lambrini')).toContainText('пока не упоминается');
});

test('codes page lists safes and doors with their codes, and place cards show the code', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /Коды и сейфы/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Коды и сейфы' })).toBeVisible();
  // Checked codes come first and say how well they are confirmed.
  const garage = page.locator('#g-garage-016');
  await expect(garage).toContainText('92665');
  await expect(garage).toContainText('Несколько источников');
  await expect(garage).toContainText('Где узнать в игре');

  // The rules are one tap away and name the shops whose code is fixed only inside a job.
  await page.getByText('Какие коды постоянные, а какие меняются').click();
  await expect(page.locator('.lz-codehow.is-rules')).toContainText('Casa de Empeño 1680');

  // Search by the place or by the digits themselves.
  const search = page.getByRole('searchbox', { name: 'Поиск по кодам' });
  await search.fill('7700');
  await expect(page.locator('.lz-codecard')).toHaveCount(1);
  await expect(page.locator('#g-fence-005')).toContainText('Миссия Lab Fees');

  // Guides that disagree are shown side by side, never merged.
  await search.fill('Palmer');
  const palmer = page.locator('#g-safe-035');
  await expect(palmer).toContainText('Версии расходятся');
  await expect(palmer.locator('.lz-code')).toHaveCount(2);

  // A robbery safe: reported values are examples, and the way to get the real code is explained.
  await search.fill('Avery');
  const avery = page.locator('#g-safe-108');
  await expect(avery).toContainText('Меняется каждый раз');
  await avery.getByText('Как узнать код при ограблении').click();
  await expect(avery).toContainText('Threaten or Safe Code?');

  // The same block sits on the place card, for a safe and for a shop without any published code.
  await avery.getByRole('button', { name: /Открыть место/ }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('heading', { name: 'Код', exact: true })).toBeVisible();
  // On a place card a code is a solution: at the strictest spoiler level it opens on request.
  await expect(sheet.getByText('6499')).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Показать код' }).click();
  await expect(sheet).toContainText('6499');
  await sheet.getByRole('button', { name: 'Закрыть' }).click();

  const everywhere = async (query: string) => {
    await page.getByRole('button', { name: 'Поиск по всей базе' }).click();
    await page.getByRole('searchbox', { name: 'Поиск по всей базе' }).fill(query);
  };
  await everywhere('Hamlet Pawn');
  // The base has the shop twice: as a place to sell loot and as a robbery target. The target has the safe.
  await page.getByRole('button', { name: /Hamlet Pawn/ }).filter({ hasText: 'Налёты на витрины' }).first().click();
  await expect(page.getByRole('dialog')).toContainText('Меняется каждый раз');
  await page.getByRole('dialog').getByRole('button', { name: 'Закрыть' }).click();

  // A code the base has no point for is found through the app-wide search.
  await everywhere('Moonstone');
  await page.getByRole('button', { name: /Moonstone Boutique/ }).click();
  await expect(page.locator('#g-code-moonstone')).toContainText('0420');
});

test('tools work on real data: nearby, route and money', async ({ page }) => {
  await open(page);
  await tab(page, 'Инструменты').click();
  await page.getByRole('button', { name: /^Что рядом/ }).click();
  await page.getByLabel('Центр поиска').fill('-2354 -5532');
  await expect(page.getByRole('heading', { name: /Найдено: \d+/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Дом Jason/ }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Назад' }).click();
  await page.getByRole('button', { name: /^План на сессию/ }).click();
  await page.getByRole('button', { name: 'Начать по этому плану' }).click();
  await expect(page.getByText(/0 \/ 15/)).toBeVisible();
  await page.getByRole('checkbox').first().click();
  await expect(page.getByText(/1 \/ 15/)).toBeVisible();
  await page.getByRole('button', { name: 'Назад' }).click();
  await page.getByRole('button', { name: /^Заработок/ }).click();
  await expect(page.getByText(/Целей с указанной суммой: \d+/)).toBeVisible();
  await expect(page.locator('.lz-list .lz-row').first()).toContainText('$');
});

test('the installed app reloads offline with its data and progress', async ({ page, context }) => {
  await open(page, '/?place=atm-001');
  await placeSheet(page, 'Банкомат: Port Gellhorn').getByRole('button', { name: 'Отметить найденным' }).click();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(async () => page.evaluate(async () => (await caches.keys()).length > 0 && Boolean(navigator.serviceWorker.controller) ))
    .toBe(true)
    .catch(async () => {
      await page.reload();
    });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Разделы' })).toBeVisible();
  await expect(placeSheet(page, 'Банкомат: Port Gellhorn').getByRole('button', { name: 'Найдено' })).toHaveAttribute('aria-pressed', 'true');
  await tab(page, 'База').click();
  await expect(page.getByRole('button', { name: /Коллекционное и секреты/ })).toBeVisible();
  await context.setOffline(false);
});

test('missions keep spoilers closed until asked and remember progress', async ({ page }) => {
  await open(page);
  await tab(page, 'Миссии').click();
  await expect(page.getByText('0 / 91')).toBeVisible();
  // Later chapters are closed at spoiler level 0: no mission names from chapter 2 are on screen.
  await expect(page.getByText('Checking Out')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Показать главу 2' })).toBeVisible();

  await page.getByRole('button', { name: /Hey Arnold!/ }).click();
  await expect(page.getByRole('heading', { name: 'Hey Arnold!' })).toBeVisible();
  await expect(page.getByText('Найти пропавшего брокера Брайана.')).toBeVisible();
  // Walkthrough, outcomes and story each wait for their own button.
  await expect(page.getByText(/Crastenburg Hotel/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Показать прохождение' }).click();
  await expect(page.getByText(/Crastenburg Hotel/)).toBeVisible();
  await expect(page.getByText(/Брайан передаст \$10 000/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Показать последствия' }).click();
  await expect(page.getByText(/Брайан передаст \$10 000/)).toBeVisible();
  await expect(page.getByText('советуют руководства')).toBeVisible();
  await expect(page.getByText(/настигают его в доках/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Показать спойлер' }).click();
  await expect(page.getByText(/настигают его в доках/)).toBeVisible();

  await page.getByRole('button', { name: 'Отметить пройденной' }).click();
  await expect(page.getByRole('button', { name: /Пройдена\. Снять отметку/ })).toBeVisible();
  await page.reload();
  await open(page, '/#missions');
  await expect(page.getByText('1 / 91')).toBeVisible();
  // The endings page gives the factors but not the endings themselves.
  await page.getByRole('button', { name: /Концовки и что на них влияет/ }).click();
  await expect(page.getByText('Криминальный профиль')).toBeVisible();
  await expect(page.getByText('Two Years Later')).toHaveCount(0);
});

test('reference pages label what is official and what is only reported', async ({ page }) => {
  await open(page);
  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Баги и глитчи/ }).click();
  await expect(page.getByText(/01\.003\.000/).first()).toBeVisible();
  // Read on Rockstar's own page: official. Read as outlets reproduce Rockstar's notes: several sources.
  const fixed = page.locator('details', { hasText: 'Розыск не сбрасывался' });
  await expect(fixed.getByText('Официально')).toBeVisible();
  const retold = page.locator('details', { hasText: 'GPS вёл неправильно' });
  await expect(retold.getByText('Исправлено')).toBeVisible();
  await expect(retold.getByText('Несколько источников')).toBeVisible();
  await expect(retold.getByText('Официально')).toHaveCount(0);
  const reported = page.locator('details', { hasText: 'Переполнение сумки' });
  await expect(reported.getByText('Из обсуждений')).toBeVisible();
  await expect(reported.getByText('Не подтверждено')).toBeVisible();

  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Чит-коды/ }).click();
  await expect(page.getByRole('button', { name: 'Все 61' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'вверх, вправо, вниз, влево, вверх, влево, вниз, вправо' })).toBeVisible();

  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Трофеи/ }).click();
  await expect(page.getByText('0 / 55')).toBeVisible();
  await page.locator('details', { hasText: 'Cunning Stunts' }).getByRole('button', { name: 'Отметить полученным' }).click();
  await expect(page.getByText('1 / 55')).toBeVisible();

  // Search reaches missions and reference records, typos included.
  await page.getByRole('button', { name: 'Поиск' }).click();
  await page.getByRole('searchbox', { name: 'Поиск по всей базе' }).fill('hey arnlod');
  await page.getByRole('button', { name: /Hey Arnold!.*Миссия, глава 1/ }).click();
  await expect(page.getByRole('heading', { name: 'Hey Arnold!' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('collections and side missions open the right places', async ({ page }) => {
  await open(page);
  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Легендарное оружие/ }).click();
  await expect(page.getByRole('heading', { name: 'Легендарное оружие' })).toBeVisible();
  await expect(page.getByText(/^117 в списке/)).toBeVisible();
  // The same selection is one of the filters and combines with the others.
  await page.getByRole('button', { name: 'Фильтры' }).click();
  await page.getByRole('button', { name: 'Редкие карточки' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Показать 52/ }).click();
  await expect(page.getByText(/^52 в списке/)).toBeVisible();

  await tab(page, 'Миссии').click();
  await page.getByRole('button', { name: /Побочные задания и незнакомцы/ }).click();
  await expect(page.getByText('Papa Audacity', { exact: true })).toBeVisible();
  await page.locator('details', { hasText: 'Tyrone' }).locator('summary').click();
  await page.getByRole('button', { name: 'Связанные места на карте' }).click();
  await expect(page.locator('.atlas-map-caption')).toContainText(/20 объект/);

  // A mission compared only with a compilation says so, and does not claim to be checked.
  await tab(page, 'Миссии').click();
  await page.getByRole('button', { name: 'Показать главу 5' }).click();
  await page.getByRole('button', { name: /Doggie Bag/ }).click();
  await expect(page.getByText('Одно руководство, сравнено со сводным')).toBeVisible();
  await expect(page.getByText('Шаги сверены по двум руководствам')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Сравнено с The Click' })).toHaveAttribute('href', 'https://www.theclick.gg/gta-6-doggie-bag-walkthrough/');
  await page.getByRole('button', { name: 'Показать прохождение' }).click();
  await expect(page.getByText(/независимой проверкой это не считается/)).toBeVisible();
});

test('mission cards show what the second guide confirmed and where guides disagree', async ({ page }) => {
  await open(page, '/#missions');
  await page.getByRole('button', { name: 'Показать главу 3' }).click();
  // Checked against an independent second guide: both versions are kept where they differ.
  await page.getByRole('button', { name: /Caught Slipping/ }).click();
  await expect(page.getByText('Шаги сверены по двум руководствам')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Сверено с VGC' })).toHaveAttribute('href', /videogameschronicle\.com\/guide\/gta-6-caught-slipping-walkthrough\/$/);
  await expect(page.getByText('Где руководства расходятся')).toHaveCount(0);
  await page.getByRole('button', { name: 'Показать прохождение' }).click();
  await expect(page.getByRole('heading', { name: 'Где руководства расходятся' })).toBeVisible();
  await expect(page.getByText(/у PowerPyx первого вора догоняет Джейсон.*у VGC первую погоню ведёт Люсия/)).toBeVisible();

  // A mission whose second guide could not be opened stays "not verified" and says why.
  await page.getByRole('button', { name: 'Назад' }).first().click();
  await page.getByRole('button', { name: 'Показать главу 4' }).click();
  await page.getByRole('button', { name: /Watch It/ }).click();
  await expect(page.getByText('Шаги из одного руководства, не проверено')).toBeVisible();
  await page.getByRole('button', { name: 'Показать прохождение' }).click();
  await expect(page.getByText(/Второе \(The Click\) существует, но его страница не открылась/)).toBeVisible();

  // Sunset carries the point-of-no-return warning that two guides give.
  await page.getByRole('button', { name: 'Назад' }).first().click();
  await page.getByRole('button', { name: /Sunset/ }).click();
  await page.getByRole('button', { name: 'Показать прохождение' }).click();
  await expect(page.getByText(/Точка невозврата четвёртой главы по VGC и The Click/)).toBeVisible();
});

test('map buttons: plus zooms in, a separate button adds a marker, one tap shows every icon, names are written', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page);
  await tab(page, 'Карта').click();
  await expect(page.getByRole('region', { name: 'Leonida interactive map', exact: true })).toBeVisible();
  const caption = page.locator('.atlas-map-caption');
  await expect(caption).toContainText(/6\s512 объектов на экране/);

  // Names: Russian on top, the original under it in a smaller line.
  const vice = page.locator('.atlas-map-name', { hasText: 'Вайс-Сити' }).first();
  await expect(vice).toBeVisible();
  await expect(vice.locator('small')).toHaveText('Vice City');
  await expect(page.locator('.atlas-map-name', { hasText: 'Штат Леонида' })).toBeVisible();

  // Plus only zooms in: fewer places fit the screen and no marker is being placed.
  await page.getByRole('button', { name: 'Приблизить', exact: true }).click();
  await page.getByRole('button', { name: 'Приблизить', exact: true }).click();
  await expect(caption).not.toContainText(/6\s512/);
  await expect(page.getByText('Нажмите на карту, чтобы поставить метку')).toHaveCount(0);
  // The buttons do not overlap: each one is the top element at its own centre.
  for (const name of ['Как пользоваться картой', 'Слои карты', 'Показать все значки сразу', 'Что рядом с точкой', 'Поставить свою метку', 'Приблизить', 'Отдалить', 'Показать весь штат']) {
    const button = page.getByRole('button', { name, exact: true });
    const box = (await button.boundingBox())!;
    const onTop = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest('button')?.getAttribute('aria-label'), [box.x + box.width / 2, box.y + box.height / 2]);
    expect(onTop, name).toBe(name);
  }
  await page.getByRole('button', { name: 'Показать весь штат', exact: true }).click();
  await expect(caption).toContainText(/6\s512/);

  // One tap paints every icon separately; groups are gone at the widest zoom.
  const all = page.getByRole('button', { name: 'Показать все значки сразу', exact: true });
  await expect(all).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.atlas-map-marker.is-cluster').first()).toBeVisible();
  await all.click();
  await expect(all).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('canvas.atlas-all-markers')).toBeVisible();
  await expect(page.locator('.atlas-map-marker.is-cluster')).toHaveCount(0);
  await expect(caption).toContainText(/6\s512/);
  const painted = await page.locator('canvas.atlas-all-markers').evaluate((canvas: HTMLCanvasElement) => {
    const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
    let filled = 0;
    for (let index = 3; index < data.length; index += 4) if (data[index]! > 0) filled += 1;
    return filled;
  });
  expect(painted).toBeGreaterThan(5000);
  // The choice survives a reload, and a tap on a painted icon still opens its card.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Показать все значки сразу', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/?place=fence-005');
  await expect(page.getByRole('dialog').first()).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Закрыть' }).click();
  await page.getByRole('button', { name: 'Показать все значки сразу', exact: true }).click();
  await expect(page.locator('canvas.atlas-all-markers')).toHaveCount(0);

  // The marker button is its own button and says what to do next.
  await page.getByRole('button', { name: 'Поставить свою метку', exact: true }).click();
  await expect(page.getByText('Нажмите на карту, чтобы поставить метку')).toBeVisible();
  await page.getByRole('button', { name: 'Отмена', exact: true }).click();

  // The question mark explains the map; names can be switched off under layers.
  await page.getByRole('button', { name: 'Как пользоваться картой', exact: true }).click();
  const help = page.getByRole('dialog', { name: 'Как пользоваться картой' });
  await expect(help).toContainText('Все значки сразу');
  await expect(help).toContainText('Своя метка');
  await help.getByRole('button', { name: 'Понятно' }).click();
  await page.getByRole('button', { name: 'Слои карты', exact: true }).click();
  const layers = page.getByRole('dialog', { name: 'Слои карты' });
  await layers.getByRole('switch', { name: /Названия на карте/ }).click();
  await expect(page.locator('.atlas-map-name')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('cheats show controller buttons, and each section explains itself', async ({ page }) => {
  await open(page);
  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Чит-коды/ }).click();
  // Every input is drawn as D-pad presses and read out as words.
  const first = page.getByRole('img', { name: 'вверх, вправо, вниз, влево, вверх, влево, вниз, вправо' });
  await expect(first).toBeVisible();
  expect(await first.locator('svg').count()).toBe(8);
  // The rule above the list names the buttons to hold, with their glyphs.
  const rules = page.locator('.lz-steps').first();
  await expect(rules).toContainText('L1');
  expect(await rules.locator('.lz-pad').count()).toBeGreaterThanOrEqual(3);
  await page.getByRole('button', { name: 'Как вводить читы' }).click();
  await expect(page.getByRole('dialog', { name: 'Как вводить читы' })).toContainText('Сначала открыть');
  await page.getByRole('dialog').getByRole('button', { name: 'Понятно' }).click();

  for (const [section, title] of [['Миссии', 'Как читать миссии'], ['База', 'Как пользоваться базой'], ['Инструменты', 'Как пользоваться инструментами']] as const) {
    await tab(page, section).click();
    await page.getByRole('button', { name: title, exact: true }).click();
    await expect(page.getByRole('dialog', { name: title })).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Понятно' }).click();
  }
});

test('transport: ratings by road and off-road, a car card says where to get it, own screenshot stays on the device', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const outside: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (!['127.0.0.1', 'localhost'].includes(url.hostname) && url.protocol.startsWith('http')) outside.push(request.url());
  });
  await open(page);
  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Транспорт/ }).first().click();
  await expect(page.getByRole('heading', { name: /Рейтинги машин/ })).toBeVisible();

  // On the road: the list is sorted by asphalt handling, the best first.
  const rows = page.locator('details[id^="g-car-"]');
  await expect(rows).toHaveCount(10);
  await expect(rows.first()).toContainText('Progen Emerus');
  await expect(rows.first()).toContainText('8,4');

  // A tap shows the bars, where the car is and how to get there.
  await rows.first().locator('summary').click();
  const card = page.locator('#g-car-progen-emerus');
  await expect(card.getByRole('heading', { name: 'Где и как достать' })).toBeVisible();
  for (const label of ['Скорость', 'Разгон', 'Асфальт', 'Грунт', 'Прочность']) await expect(card.locator('.lz-stats4')).toContainText(label);
  await expect(card).toContainText('появляется здесь');
  await expect(card).toContainText('Progen Honeycomb Emerus');
  await expect(card).toContainText('набор Ultra-Luxe');
  await expect(card.locator('.lz-carplace')).toHaveCount(6);

  // The screenshot is the owner's own file: stored on the device, kept after a reload, removable.
  // A real picture, larger than the stored size, so scaling is exercised too.
  const png = await sharp({ create: { width: 1600, height: 900, channels: 3, background: '#ff6a00' } }).png().toBuffer();
  await card.locator('input[type="file"]').setInputFiles({ name: 'emerus.png', mimeType: 'image/png', buffer: png });
  const photo = card.getByRole('img', { name: 'Ваш скриншот: Progen Emerus' });
  await expect(photo).toBeVisible();
  expect(await photo.getAttribute('src')).toMatch(/^blob:/);
  // Stored at no more than 1280 px on the longer side.
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1280);
  await expect(card.getByRole('link', { name: 'Фото в интернете' })).toHaveAttribute('href', /google\.com\/search\?tbm=isch&q=GTA%206%20Progen%20Emerus/);
  await expect(card).toContainText('Чужие снимки в приложение не встроены');

  // Off-road is a different order; a class narrows the list.
  await page.getByRole('button', { name: 'Бездорожье', exact: true }).click();
  await expect(rows.first()).toContainText('Mer-Can Outlaw');
  await expect(rows.first()).toContainText('8,4');
  await page.getByRole('button', { name: 'Пикапы', exact: true }).click();
  await expect(rows).toHaveCount(16);
  await page.getByRole('button', { name: 'Все классы', exact: true }).click();
  await page.getByRole('button', { name: 'И там, и там', exact: true }).click();
  await expect(page.getByText(/Расчёт приложения: меньшая из двух шкал/)).toBeVisible();
  await expect(page.getByText(/Цифры взяты из одной опубликованной таблицы/)).toBeVisible();

  // The fastest list: how to get the car, where it stands, and a way to the map.
  const fast = page.locator('details[id="g-fast-Honeycomb Emerus"]');
  await fast.locator('summary').click();
  await expect(fast).toContainText('У автосалона в Vice City');
  await expect(fast).toContainText('Dolos Exotic Car Rental');
  await fast.getByRole('button', { name: 'Показать на карте' }).click();
  await expect(page.getByRole('region', { name: 'Leonida interactive map', exact: true })).toBeVisible();
  await expect(page.getByRole('dialog').first()).toContainText('Honeycomb Emerus');

  // After a reload the screenshot is still there; then it is removed.
  await open(page);
  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Транспорт/ }).first().click();
  await page.locator('#g-car-progen-emerus summary').click();
  await expect(page.locator('#g-car-progen-emerus').getByRole('img', { name: 'Ваш скриншот: Progen Emerus' })).toBeVisible();
  await page.locator('#g-car-progen-emerus').getByRole('button', { name: 'Убрать' }).click();
  await expect(page.locator('#g-car-progen-emerus').getByRole('img', { name: 'Ваш скриншот: Progen Emerus' })).toHaveCount(0);

  // Search opens a rated car on its own card.
  await page.getByRole('button', { name: 'Поиск' }).click();
  await page.getByRole('searchbox', { name: 'Поиск по всей базе' }).fill('contender');
  await page.getByRole('button', { name: /Karin Contender.*характеристики/ }).click();
  await expect(page.locator('#g-car-karin-contender')).toHaveAttribute('open', '');
  await expect(page.locator('#g-car-karin-contender')).toContainText('Karin Contender (полностью чёрный)');
  // Nothing on this page loads a picture or data from another site.
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});

test('tips say what to do, how to do it and what to press, with a label and sources', async ({ page }) => {
  await open(page);
  // The section is one tap from the home screen and from the database.
  await expect(page.getByRole('button', { name: /^Советы/ }).first()).toBeVisible();
  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Советы и лайфхаки/ }).click();
  await expect(page.getByRole('heading', { name: 'Советы', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Все \d+$/ })).toBeVisible();
  await expect(page.getByText(/Сам справочник в игре их не проверял/)).toBeVisible();

  // The example from the request: knocking an enemy out from behind, unarmed.
  await page.getByRole('button', { name: 'Скрытность и бой', exact: true }).click();
  const tip = page.locator('#g-tip-stealth-takedown');
  await tip.locator('summary').click();
  await expect(tip).toContainText('Работает только со спины');
  const how = tip.locator('.lz-how');
  await expect(how).toContainText('Как сделать');
  await expect(how).toContainText('зажмите');
  await expect(how).toContainText('R2 (');
  await expect(how).toContainText('квадрат (X)');
  // The buttons are drawn, not only named: crouch, grab on both consoles, the finishing button.
  await expect(how.locator('.lz-pad svg')).toHaveCount(4);
  await expect(tip.getByText('Несколько источников')).toBeVisible();
  await tip.getByRole('button', { name: /Источники: 2/ }).click();
  await expect(page.getByText('NoobFeed: тихий захват').first()).toBeVisible();
  await expect(page.getByText('GTABase: управление на PS5 и Xbox').first()).toBeVisible();
  await page.getByRole('button', { name: 'Назад' }).click();

  // Where guides disagree the tip says so; nothing is labelled as coming from discussions.
  await page.getByRole('button', { name: 'Машины и поездки', exact: true }).click();
  const taxi = page.locator('#g-tip-taxi-skip');
  await taxi.locator('summary').click();
  await expect(taxi.getByText('Источники расходятся')).toBeVisible();
  await expect(taxi).toContainText('RydeMe');
  await expect(page.getByText(/Советов «из обсуждений» здесь пока нет/)).toBeVisible();

  // Search by what the player wants to do opens the tip.
  await page.getByRole('button', { name: 'Поиск' }).click();
  await page.getByRole('searchbox', { name: 'Поиск по всей базе' }).fill('половицы');
  await page.getByRole('button', { name: /Наличные пропадают при смерти и аресте.*Совет/ }).click();
  await expect(page.locator('#g-tip-cash-is-lost')).toHaveAttribute('open', '');
  await expect(page.locator('#g-tip-cash-is-lost')).toContainText('треугольник (Y)');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('every object has a Russian name with the original under it, and a bare card says what such objects are for', async ({ page }) => {
  // The example from the request: a bridge point with no description of its own.
  await open(page, '/?place=under-the-bridge-002');
  const card = placeSheet(page, 'Под мостом: Interstate 297 Overpass');
  await expect(card).toBeVisible();
  // Russian on top, the original under it, a little smaller.
  await expect(card.locator('.lz-origname')).toHaveText('Under the Bridge: Interstate 297 Overpass');
  const sizes = await card.evaluate((element) => [
    parseFloat(getComputedStyle(element.querySelector('h2')!).fontSize),
    parseFloat(getComputedStyle(element.querySelector('.lz-origname')!).fontSize),
  ]);
  expect(sizes[1]!).toBeLessThan(sizes[0]!);
  await card.getByRole('button', { name: 'Развернуть карточку' }).click();
  await expect(card).toContainText('У этой точки нет своего описания в базе');
  const note = card.locator('.lz-kindnote');
  await expect(note.getByRole('heading', { name: 'О таких объектах' })).toBeVisible();
  await expect(note).toContainText('Трюк: пролететь под этим мостом');
  await expect(note).toContainText('300 из 397');
  await expect(note).toContainText('Как сделать');
  await expect(note.getByText('Один источник')).toBeVisible();
  await expect(note).toContainText('Это сведения о категории, а не об этом месте');
  await note.getByRole('button', { name: /Источники: 1/ }).click();
  await expect(page.getByText('PowerPyx: список для 100%').first()).toBeVisible();

  // A proper name gets its Russian line by rule; a kind no guide explains says so plainly.
  await open(page, '/?place=under-the-bridge-071');
  const bridge = placeSheet(page, 'Мост Delamore');
  await expect(bridge.locator('.lz-origname')).toHaveText('Delamore Bridge');

  // Lists show both lines too.
  await bridge.getByRole('button', { name: 'Закрыть' }).click();
  await searchFor(page, 'Delamore');
  const row = page.locator('.lz-row', { hasText: 'Мост Delamore' }).first();
  await expect(row.locator('.title').first()).toHaveText('Мост Delamore');
  await expect(row.locator('.orig').first()).toHaveText('Delamore Bridge');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('other languages are offered as a machine translation and the page says which language it is in', async ({ page }) => {
  await open(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await tab(page, 'Моя игра').click();
  await page.getByRole('button', { name: 'Настройки', exact: true }).click();
  const block = page.locator('.lz-block', { has: page.getByRole('heading', { name: 'Другие языки' }) });
  await expect(block.getByText('Машинный перевод', { exact: true })).toBeVisible();
  await expect(block).toContainText('Перевод машинный и может ошибаться');
  await expect(block).toContainText('названия, коды и кнопки оставлены как в игре');
  // Each language is a link to the same site read through Google Translate, from the current language.
  const uzbek = block.getByRole('link', { name: 'Oʻzbekcha' });
  const href = new URL((await uzbek.getAttribute('href'))!);
  expect(href.origin).toBe('https://translate.google.com');
  expect(href.searchParams.get('sl')).toBe('ru');
  expect(href.searchParams.get('tl')).toBe('uz');
  expect(href.searchParams.get('u')).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/);
  await expect(uzbek).toHaveAttribute('target', '_blank');
  expect(await block.getByRole('link').count()).toBeGreaterThanOrEqual(10);
  // Language names are never translated themselves.
  await expect(uzbek).toHaveAttribute('translate', 'no');

  await page.getByRole('group', { name: 'Язык' }).getByRole('button', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Other languages' })).toBeVisible();
  expect(new URL((await page.getByRole('link', { name: 'Español' }).getAttribute('href'))!).searchParams.get('sl')).toBe('en');
  // In-game names are marked so a translator leaves them alone.
  await page.getByRole('navigation').getByRole('button', { name: 'Missions', exact: true }).click();
  await expect(page.locator('.lz-row .title[translate="no"]').first()).toBeVisible();
});

test('comparison tool: two or three cars bar by bar, guns too, and a car card opens it with the car picked', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page);
  await tab(page, 'Инструменты').click();
  await page.getByRole('button', { name: /^Сравнение Машины и оружие бок о бок/ }).click();
  await expect(page.getByText(/Выберите две машины/)).toBeVisible();
  // The third picker is offered only once there is a pair.
  await expect(page.getByLabel('Третья машина, если нужна')).toHaveCount(0);
  await page.getByLabel('Первая машина').selectOption('progen-emerus');
  await page.getByLabel('Вторая машина').selectOption('karin-contender');
  await expect(page.getByRole('heading', { name: 'Сравнение', level: 2 })).toBeVisible();

  // The numbers are the ones the car cards show; the single best value on a bar is marked.
  const speed = page.getByRole('group', { name: 'Скорость' });
  await expect(speed.locator('.lz-vs-line')).toHaveCount(2);
  await expect(speed.locator('.lz-vs-line.is-best')).toHaveText('8,3');
  await expect(speed.getByLabel('Karin Contender: 4,5')).toBeVisible();
  // A car already picked cannot be picked twice.
  await expect(page.getByLabel('Вторая машина').locator('option[value="progen-emerus"]')).toBeDisabled();

  await page.getByLabel('Третья машина, если нужна').selectOption('mer-can-outlaw');
  await expect(speed.locator('.lz-vs-line')).toHaveCount(3);
  await expect(page.getByRole('group', { name: 'Управляемость на бездорожье' }).locator('.lz-vs-line.is-best')).toHaveText('8,4');
  const verdict = page.locator('.lz-vs-verdict');
  await expect(verdict).toHaveCount(3);
  await expect(verdict.nth(0)).toHaveText('Progen Emerus: скорость, разгон, управляемость на асфальте, сводный балл: асфальт');
  await expect(verdict.nth(1)).toHaveText('Karin Contender: ни в чём не впереди');
  await expect(verdict.nth(2)).toContainText('управляемость на бездорожье, прочность');
  await expect(page.getByText(/Общего победителя инструмент не называет/)).toBeVisible();
  await expect(page.getByText(/Шкалы машин взяты из одной опубликованной таблицы/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // From the result to the card that says where the car is, and from that card back with the car picked.
  await page.getByRole('button', { name: 'Где достать: Mer-Can Outlaw' }).click();
  const card = page.locator('#g-car-mer-can-outlaw');
  await expect(card).toHaveAttribute('open', '');
  await card.getByRole('button', { name: 'Сравнить с другой машиной' }).click();
  await expect(page.getByLabel('Первая машина')).toHaveValue('mer-can-outlaw');
  await expect(page.getByLabel('Вторая машина')).toHaveValue('');
  await expect(page.getByRole('heading', { name: 'Сравнение', level: 2 })).toHaveCount(0);

  // Guns: the cheaper one is the better one on the price bar.
  await page.getByRole('group', { name: 'Что сравнивать' }).getByRole('button', { name: 'Оружие' }).click();
  await page.getByLabel('Первый ствол').selectOption('scorpio-nipper-38');
  await page.getByLabel('Второй ствол').selectOption('fortune-son-laird-350');
  const price = page.getByRole('group', { name: 'Цена' });
  await expect(price.locator('.lz-vs-line')).toHaveCount(2);
  await expect(price.locator('.lz-vs-line.is-best').getByLabel(/^Scorpio Nipper \.38: \$/)).toBeVisible();
  await expect(page.getByText(/Шкалы оружия совпали в двух независимых изданиях/)).toBeVisible();
  // The cars picked before are kept while guns are compared.
  await page.getByRole('group', { name: 'Что сравнивать' }).getByRole('button', { name: 'Машины' }).click();
  await expect(page.getByLabel('Первая машина')).toHaveValue('mer-can-outlaw');
  await page.getByRole('group', { name: 'Что сравнивать' }).getByRole('button', { name: 'Оружие' }).click();
  await page.getByRole('button', { name: 'Где взять: Fortune & Son Laird 350' }).click();
  await expect(page.locator('#g-fortune-son-laird-350')).toHaveAttribute('open', '');
  await expect(page.locator('#g-fortune-son-laird-350').getByRole('heading', { name: 'На карте' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('weapons: a gun card leads to its points and shops on the map, and one switch leaves only legendary guns', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const map = page.getByRole('region', { name: 'Leonida interactive map', exact: true });
  const weapons = async () => {
    await tab(page, 'База').click();
    if (!(await page.getByRole('heading', { name: 'Оружие', level: 1 }).count())) await page.getByRole('button', { name: /^Оружие Характеристики/ }).click();
    await expect(page.getByRole('switch', { name: /Только легендарное оружие/ })).toBeVisible();
  };
  await open(page);
  await weapons();

  // A gun on sale: the points where it lies in the world, then the shops, each with a way to the map.
  const laird = page.locator('#g-fortune-son-laird-350');
  await laird.locator('summary').first().click();
  await expect(laird.getByRole('heading', { name: 'На карте' })).toBeVisible();
  await expect(laird).toContainText('Можно подобрать в мире, точек: 6');
  await expect(laird.locator(':scope > .inner > .lz-carplace')).toHaveCount(6);
  const shops = laird.locator('details.lz-stores');
  await expect(shops.locator('summary')).toContainText('Магазины с этим стволом: 17');
  await expect(shops.locator('summary')).toContainText('ассортимент: обычный, охотничий');
  await expect(shops.locator('.lz-carplace').first()).toBeHidden();
  await shops.locator('summary').click();
  await expect(shops.locator('.lz-carplace')).toHaveCount(17);
  await expect(shops.locator('.lz-carplace').first()).toBeVisible();
  await expect(shops).toContainText('Сам справочник полки не проверял');
  await shops.locator('.lz-carplace').first().getByRole('button', { name: 'Показать на карте' }).click();
  await expect(map).toBeVisible();
  await expect(page.getByRole('dialog').first()).toContainText('Pawn & Gun - Port Gellhorn');
  await page.getByRole('dialog').first().getByRole('button', { name: 'Закрыть' }).click();

  // A gun the base has no point for says so instead of guessing.
  await weapons();
  const morgan = page.locator('#g-hawk-little-morgan');
  await morgan.locator('summary').first().click();
  await expect(morgan).toContainText('Точки этого ствола на карте в базе нет.');

  // The switch leaves only the unique guns, all of them at once.
  const only = page.getByRole('switch', { name: /Только легендарное оружие/ });
  await expect(only).toContainText('Уникальных вариантов: 119, из них с точкой на карте: 109');
  await only.click();
  await expect(only).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('heading', { name: /^Легендарное оружие/ })).toBeVisible();
  await expect(page.locator('details[id^="g-"]')).toHaveCount(0);
  await expect(page.locator('[id^="g-u-"]')).toHaveCount(119);
  await expect(page.getByText(/^В продаже:/)).toHaveCount(0);
  // The class chips still narrow the list.
  await page.getByRole('button', { name: 'Револьверы', exact: true }).click();
  expect(await page.locator('[id^="g-u-"]').count()).toBeLessThan(119);
  await page.getByRole('button', { name: 'Все', exact: true }).click();

  // One gun to the map.
  await page.getByRole('button', { name: 'Показать на карте: Quarter Mile ES9' }).click();
  await expect(map).toBeVisible();
  await expect(page.getByRole('dialog').first()).toContainText('Quarter Mile ES9');
  await page.getByRole('dialog').first().getByRole('button', { name: 'Закрыть' }).click();

  // All of them on the map: only the unique-weapon category is left switched on.
  await weapons();
  await page.getByRole('switch', { name: /Только легендарное оружие/ }).click();
  await page.getByRole('button', { name: 'Показать легендарное оружие на карте' }).click();
  await expect(map).toBeVisible();
  await expect(page.locator('.atlas-map-caption')).toContainText(/117 объектов/);
  expect(errors).toEqual([]);
});

test('own map: a third basemap redrawn from the game map, sharp up close, kept across a reload', async ({ page }) => {
  const errors: string[] = [];
  const missing: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.url().includes('/assets/own-map/') && !response.ok()) missing.push(response.url());
  });
  await open(page, '/?place=fence-005');
  await page.getByRole('dialog').getByRole('button', { name: 'Закрыть' }).click();
  await page.getByRole('button', { name: 'Слои карты' }).click();
  const layers = page.getByRole('dialog', { name: 'Слои карты' });
  await layers.getByRole('button', { name: 'Своя', exact: true }).click();
  await expect(layers.getByRole('button', { name: 'Своя', exact: true })).toHaveAttribute('aria-pressed', 'true');
  // One line says what the map is and whose the original is; the long read opens on request.
  await expect(layers.getByText('Всё стоит как в игре (карта © Rockstar Games), нарисовано заново. Неофициальная.')).toBeVisible();
  await expect(layers.getByText(/Откуда взято/)).toBeHidden();
  await layers.getByText('Подробнее и откуда карта').click();
  await expect(layers.getByText(/Откуда взято/)).toBeVisible();
  await expect(layers).toContainText('Своя карта: дороги, дома, берег и железная дорога стоят там же, где в игре, а нарисовано всё заново');
  await expect(layers).toContainText('У жёлтых дорог есть кромка, поэтому видно, где эстакада идёт над другой дорогой');
  // It does not pass for an independent map: the game map and its owner are named.
  await expect(layers).toContainText('расположение всего на этой карте снято программой с карты самой игры (© Rockstar Games)');
  await expect(layers).toContainText('GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org');
  await expect(layers).toContainText('ни одной точки игровой картинки в нём нет');
  await expect(layers).toContainText('её уберут, если попросит правообладатель');
  await expect(layers).not.toContainText('Рисунков Rockstar Games в этой карте нет');
  await layers.getByRole('button', { name: 'Закрыть' }).last().click();

  // Only own tiles are drawn, at the deepest level up close, and none of the game's.
  const tiles = page.locator('.atlas-own-tiles img.leaflet-tile.leaflet-tile-loaded');
  await expect(tiles.first()).toBeVisible();
  await expect(page.locator('.atlas-game-tiles')).toHaveCount(0);
  const sources = await page.locator('.atlas-own-tiles img.leaflet-tile').evaluateAll((items) => items.map((item) => (item as HTMLImageElement).src));
  expect(sources.length).toBeGreaterThan(0);
  for (const source of sources) expect(source).toMatch(/assets\/own-map\/(tiles\/\d\/\d,\d+,\d+|sea)\.webp$/);
  // Zoomed in, the deepest level is drawn: two pixels per game unit, one level past the game map.
  for (let step = 0; step < 5; step += 1) {
    await page.getByRole('button', { name: 'Приблизить' }).click();
    await page.waitForTimeout(700); // a tap during the zoom animation is swallowed
  }
  await expect
    .poll(async () => (await page.locator('.atlas-own-tiles img.leaflet-tile').evaluateAll((items) => items.map((item) => (item as HTMLImageElement).src))).some((source) => /tiles\/6\/6,/.test(source)))
    .toBe(true);
  // A drawn tile really holds a picture of that size.
  const size = await page.locator('.atlas-own-tiles img.leaflet-tile.leaflet-tile-loaded').first().evaluate((item) => [(item as HTMLImageElement).naturalWidth, (item as HTMLImageElement).naturalHeight]);
  expect(size).toEqual([256, 256]);
  // The sea colour of the drawing continues past the tiles.
  await expect(page.locator('.leaflet-container')).toHaveClass(/has-own-tiles/);

  // Far out at sea the pyramid has no files: the shared sea tile stands in, with no failed request.
  await page.getByRole('button', { name: 'Показать весь штат' }).click();
  await expect(page.locator('.atlas-map-caption')).toContainText(/6\s512 объектов/);
  await expect.poll(async () => (await page.locator('.atlas-own-tiles img.leaflet-tile').evaluateAll((items) => items.map((item) => (item as HTMLImageElement).src))).some((source) => source.endsWith('/sea.webp'))).toBe(true);

  // The choice is remembered, and the other two maps are still there.
  await open(page);
  await tab(page, 'Карта').click();
  await expect(page.locator('.atlas-own-tiles img.leaflet-tile.leaflet-tile-loaded').first()).toBeVisible();
  await page.getByRole('button', { name: 'Слои карты' }).click();
  await expect(layers.getByRole('button', { name: 'Своя', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await layers.getByRole('button', { name: 'Игра', exact: true }).click();
  await expect(page.locator('.atlas-game-tiles img.leaflet-tile.leaflet-tile-loaded').first()).toBeVisible();
  await expect(page.locator('.atlas-own-tiles')).toHaveCount(0);
  await layers.getByRole('button', { name: 'Схема', exact: true }).click();
  await expect(page.locator('img.leaflet-tile')).toHaveCount(0);
  expect(missing).toEqual([]);
  expect(errors).toEqual([]);
});

test('community base: a visit does not hide the main base afterwards, and a nameless place says so', async ({ page }) => {
  await open(page);
  const tabs = page.getByRole('navigation', { name: 'Разделы' });
  await tabs.getByRole('button', { name: 'База' }).click();
  await page.getByRole('button', { name: /^База сообщества/ }).click();
  await expect(page.getByRole('heading', { name: 'База сообщества' })).toBeVisible();
  // A third of the community records hold nothing but a position: they are hidden until asked for.
  await expect(page.getByText(/^3\s312 в списке/)).toBeVisible();
  await expect(page.getByText(/Скрыто записей базы сообщества без названия и сведений: 1\s760\./)).toBeVisible();
  await page.getByRole('button', { name: 'Показать все' }).click();
  await expect(page.getByText(/^5\s072 в списке/)).toBeVisible();
  await page.getByRole('button', { name: 'Скрыть их' }).click();
  await expect(page.getByText(/^3\s312 в списке/)).toBeVisible();
  // GTADB writes "?" for a building whose name is not known; the list says it in words.
  await expect(page.locator('.lz-row .title', { hasText: /^Без названия, / }).first()).toBeVisible();
  await expect(page.locator('.lz-row .title', { hasText: /^\?/ })).toHaveCount(0);
  // Under the name: what the record says about the place, not the name of the base repeated on every row.
  await expect(page.locator('.lz-row', { hasText: 'прототип: ' }).first()).toBeVisible();

  // Leaving by the tab bar and coming back: the list is the whole base again, not the community one alone.
  await tabs.getByRole('button', { name: 'Миссии' }).click();
  await tabs.getByRole('button', { name: 'База' }).click();
  await expect(page.getByRole('heading', { name: 'База сообщества' })).toHaveCount(0);
  await expect(page.getByText(/^6\s512 в списке/)).toBeVisible();

  // Leaving by the back arrow does the same.
  await tabs.getByRole('button', { name: 'База' }).click();
  await page.getByRole('button', { name: /^База сообщества/ }).click();
  await expect(page.getByText(/^3\s312 в списке/)).toBeVisible();
  await page.getByRole('button', { name: 'Назад' }).click();
  await page.getByRole('button', { name: /^Все\s6\s512/ }).click();
  await expect(page.getByText(/^6\s512 в списке/)).toBeVisible();

  // "Show on the map" keeps the community places alone on purpose; the filter button counts it and "Reset" ends it.
  await tabs.getByRole('button', { name: 'База' }).click();
  await page.getByRole('button', { name: /^База сообщества/ }).click();
  await page.locator('.lz-row-btns').getByRole('button', { name: 'Показать на карте' }).click();
  // The map now says a filter is on and offers the way out right there.
  await page.locator('.lz-mapwrap').getByRole('button', { name: 'Сбросить фильтры' }).click();
  await tabs.getByRole('button', { name: 'База' }).click();
  await expect(page.getByText(/^6\s512 в списке/)).toBeVisible();
});

test('closest zoom: no numbered circle is left, places on one spot stand side by side', async ({ page }) => {
  // A watch (-1717, -2159) and a gang job (-1715, -2160) two metres apart: at every zoom they used
  // to share one circle with "2". The map is opened right on them at the closest zoom, the way the
  // app itself remembers where the map was left.
  await open(page);
  const spot = { x: -1716, y: -2159.5, zoom: 3 };
  // The app saves the map position itself once the map has settled; write after that and check it stayed.
  await expect
    .poll(
      async () => {
        await page.waitForTimeout(600);
        return page.evaluate(
          (view) =>
            new Promise<number>((resolve, reject) => {
              const request = indexedDB.open('leonida-atlas');
              request.onerror = () => reject(request.error);
              request.onsuccess = () => {
                const store = request.result.transaction('kv', 'readwrite').objectStore('kv');
                const read = store.get('mapView');
                read.onerror = () => reject(read.error);
                read.onsuccess = () => {
                  const zoom = (read.result as { value?: { zoom?: number } } | undefined)?.value?.zoom ?? -99;
                  if (zoom !== view.zoom) store.put({ key: 'mapView', value: view });
                  request.result.close();
                  resolve(zoom);
                };
              };
            }),
          spot,
        );
      },
      { timeout: 15_000 },
    )
    .toBe(3);
  await page.reload();
  await expect(page.getByText('Загружаю карту и базу объектов…')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('button', { name: 'Карта' }).click();
  await expect(page.getByRole('button', { name: 'Приблизить' })).toBeDisabled();
  const markers = page.locator('.atlas-map-marker');
  await expect(markers.first()).toBeVisible();
  await expect(page.locator('.atlas-map-marker.is-cluster')).toHaveCount(0);
  // The two are a whole marker apart, left and right of the middle of the map: neither hides the other.
  const frame = (await page.locator('.leaflet-container').first().boundingBox())!;
  const middle = [frame.x + frame.width / 2, frame.y + frame.height / 2] as const;
  const centres = await markers.evaluateAll((items) => items.map((item) => item.getBoundingClientRect()).map((box) => [box.x + box.width / 2, box.y + box.height / 2]));
  const pair = centres.filter((centre) => Math.hypot(centre[0]! - middle[0], centre[1]! - middle[1]) < 40);
  expect(pair).toHaveLength(2);
  expect(Math.abs(pair[0]![0]! - pair[1]![0]!)).toBeGreaterThan(40);
  expect(Math.abs(pair[0]![1]! - pair[1]![1]!)).toBeLessThan(2);
  // Their names point away from each other: one to the left, one to the right.
  await expect(page.locator('.atlas-place-label.leaflet-tooltip-left')).toHaveCount(1);
  // One step out the circle is back: merging is only switched off where there is nowhere closer to go.
  await page.getByRole('button', { name: 'Отдалить' }).click();
  await expect(page.locator('.atlas-map-marker.is-cluster').first()).toBeVisible();
});

test('first visit: no page of text opens by itself, the home screen offers three ways in', async ({ page }) => {
  // Automated browsers used to be spared the hint sheets; a real visitor was not. Look like a real one.
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await open(page);
  await page.waitForTimeout(1500);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // The subtitle names the right game in full: it used to be cut to "GTA V" under the settings button.
  await expect(page.locator('.lz-tagline')).toHaveText('неофициальный любительский помощник по GTA\u00a0VI');
  const tagline = (await page.locator('.lz-tagline').boundingBox())!;
  const gear = (await page.getByRole('button', { name: 'Настройки' }).boundingBox())!;
  expect(tagline.x + tagline.width).toBeLessThanOrEqual(gear.x);
  // Nothing is marked yet, so instead of "0% found" the top card asks where to start.
  const start = page.getByRole('region', { name: 'С чего начать' });
  await expect(start.getByText('С чего начнём?')).toBeVisible();
  for (const name of ['Карта', 'Миссии', 'Коды и сейфы']) await expect(start.getByRole('button', { name, exact: true })).toBeVisible();
  await expect(page.getByText(/Найдено 0 из/)).toHaveCount(0);
  // The reference is a compact grid of eight; the home screen is two screens long, not three and a half.
  await expect(page.locator('.lz-grid4 .lz-mini')).toHaveCount(8);
  expect(await page.locator('.lz-page').first().evaluate((element) => element.scrollHeight)).toBeLessThan(1500);

  // The map: no sheet, but the five icon buttons are named for a few seconds.
  await start.getByRole('button', { name: 'Карта', exact: true }).click();
  await expect(page.locator('.lz-railtips li')).toHaveText(['Подсказки', 'Слои карты', 'Все значки', 'Что рядом', 'Своя метка']);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.lz-railtips')).toHaveCount(0, { timeout: 10_000 });

  // Missions: the list starts on the first screen; spoiler settings are one row that opens.
  await tab(page, 'Миссии').click();
  await page.waitForTimeout(900);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Gone Fishing/ })).toBeInViewport();
  const protection = page.getByRole('button', { name: /Защита от спойлеров/ });
  await expect(protection).toHaveAttribute('aria-expanded', 'false');
  await expect(protection).toContainText('Без спойлеров, глава: авто');
  await protection.click();
  await page.getByRole('group', { name: 'Уровень спойлеров' }).getByRole('button', { name: '1', exact: true }).click();
  await expect(protection).toContainText('Прохождение, глава: авто');

  // Once something is marked, the top card shows progress again.
  await page.getByRole('button', { name: /Следующая: Prologue/ }).click();
  await page.getByRole('button', { name: 'Отметить пройденной' }).click();
  await tab(page, 'Главная').click();
  await expect(page.getByRole('region', { name: 'Прогресс' })).toContainText('Найдено 0 из');
  await expect(page.getByText('С чего начнём?')).toHaveCount(0);
});

test('the bugs page says what update 01.003.000 fixed, and advice stands before its mission', async ({ page }) => {
  await open(page);
  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Баги и глитчи/ }).click();
  await expect(page.getByText(/Rockstar перечислила 117 исправлений\. Читов и глитча с сумкой среди них нет/)).toBeVisible();
  // One tap leaves only the rows the update touched; nothing is called fixed beyond Rockstar's list.
  const rows = page.locator('details.lz-item');
  await page.getByRole('button', { name: /^Исправлено 3$/ }).click();
  await expect(rows).toHaveCount(3);
  await expect(rows.filter({ hasText: 'Разблокировка частоты кадров на Xbox Series X' })).toContainText('Исправлено');
  await expect(rows.filter({ hasText: 'Вид от первого лица' })).toContainText('Исправлено');
  await page.getByRole('button', { name: /^Возможно, исправлено 15$/ }).click();
  await expect(rows).toHaveCount(15);
  for (const row of await rows.all()) await expect(row).toContainText('Возможно, исправлено');
  await page.getByRole('button', { name: /^Работает и после него 2$/ }).click();
  await expect(rows).toHaveCount(2);
  await expect(rows.filter({ hasText: 'Сумка с добычей' })).toContainText('Работает');
  // Where the list was read is one tap away, and it does not claim Rockstar's own page.
  await page.getByText('Откуда сведения').click();
  await expect(page.getByText(/Отдельной страницы Rockstar для этого обновления найти не удалось/)).toBeVisible();

  // Missions: a line before a mission says there is advice; the advice itself is behind a spoiler button.
  // Chapter 1 is the only one open at the start: eight of its missions carry advice.
  await tab(page, 'Миссии').click();
  const hints = page.getByRole('button', { name: /Перед этой миссией есть советы/ });
  await expect(hints).toHaveCount(8);
  const list = page.locator('.lz-list').first();
  const order = await list.locator('> *').evaluateAll((items) => items.map((item) => item.textContent ?? ''));
  const before = (name: string) => order.findIndex((text, index) => text.includes('Перед этой миссией есть советы') && (order[index + 1] ?? '').includes(name));
  for (const name of ['Prologue', 'Gone Fishing', 'Pipework', 'Coming Home', 'Clear Skies', 'Day Release', 'Don Gone', 'Tourist Trap']) expect(before(name), name).toBeGreaterThanOrEqual(0);
  await list.locator('> *').nth(before('Coming Home')).click();
  await expect(page.getByRole('heading', { name: 'Coming Home' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Перед миссией' })).toBeVisible();
  await expect(page.getByText(/розы \$25/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Показать советы' }).click();
  await expect(page.getByText(/розы \$25/)).toBeVisible();
  await expect(page.getByText(/Fix Steps, Fix Leaky Roof, Fix Railing, Fix Wall, Paint Wall/)).toBeVisible();
  await expect(page.getByText(/Всё это необязательно: миссия начнётся и так/)).toBeVisible();
  await expect(page.getByText(/Сами мы это в игре не проверяли/)).toBeVisible();
  // Once the mission is marked, its line leaves the list.
  await page.getByRole('button', { name: 'Отметить пройденной' }).click();
  await expect(page.getByRole('button', { name: /Пройдена\. Снять отметку/ })).toBeVisible();
  await page.reload();
  await open(page, '/#missions');
  await expect(page.getByRole('button', { name: /Перед этой миссией есть советы/ })).toHaveCount(7);

});
