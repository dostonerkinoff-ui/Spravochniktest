import { expect, test, type Page } from '@playwright/test';

/**
 * The app carries the point base of GTAVIMap. The first scenario covers that base; the second
 * takes the base file away, to keep what the app says and shows without one.
 */
const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Разделы' }).getByRole('button', { name, exact: true });

async function open(page: Page, path = '/'): Promise<void> {
  await page.goto(path);
  await expect(page).toHaveTitle(/Справочник/);
  await expect(page.getByRole('navigation', { name: 'Разделы' })).toBeVisible();
  await expect(page.getByText('Загружаю карту…')).toHaveCount(0);
}

test('the point base is loaded, counted and credited to where it comes from', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page);
  await expect(page.getByText(/Своя база мест для карты ещё собирается/)).toHaveCount(0);
  // The map shows the base, not the community places.
  await tab(page, 'Карта').click();
  await expect(page.locator('.atlas-map-caption')).toContainText(/6\s129 объект/);
  // Safes come with the codes the source gives; a safe without one is not given a code.
  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Коды и сейфы/ }).click();
  await expect(page.getByText(/Своей базы мест у справочника пока нет/)).toHaveCount(0);
  await expect(page.getByText('Moonstone Boutique')).toBeVisible();
  // Both the map that collected the places and the list they were taken through are credited.
  await tab(page, 'Моя игра').click();
  await page.getByRole('button', { name: /Источники и авторы/ }).click();
  await expect(page.getByText('GTAVIMap by Jean Ropke')).toBeVisible();
  await expect(page.getByText('GTA6Help map data')).toBeVisible();
  await expect(page.getByText('Leonida Atlas dataset by phall1 (gta.phall.io)')).toBeVisible();
  await expect(page.getByText(/положение мест не менялось/).first()).toBeVisible();
  await tab(page, 'Моя игра').click();
  await page.getByRole('button', { name: /База объектов/ }).click();
  await expect(page.getByText('Встроенная база')).toBeVisible();
  await expect(page.getByText(/^6\s129$/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('opens on a phone without a point base: six sections, community places on the map, honest notices', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // The same build with the base file missing, as on a fork that ships none.
  await page.route('**/data/leonida/points.v1.json', (route) => route.fulfill({ status: 404, body: '' }));
  await open(page);
  for (const name of ['Главная', 'Миссии', 'Карта', 'База', 'Инструменты', 'Моя игра']) await expect(tab(page, name)).toBeVisible();
  // No prompt to load a file: the home screen says the base is still being collected.
  await expect(page.getByRole('heading', { name: 'Загрузите базу объектов' })).toHaveCount(0);
  await expect(page.getByText(/Своя база мест для карты ещё собирается/)).toBeVisible();
  // Nothing may scroll sideways on a phone.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // The map is not empty: it shows the community places, with credit.
  await tab(page, 'Карта').click();
  await expect(page.getByRole('region', { name: 'Leonida interactive map', exact: true })).toBeVisible();
  await expect(page.locator('.atlas-map-caption')).toContainText(/[1-9][\d\s]* объект/);
  await expect(page.locator('.atlas-map-caption')).not.toContainText(/^0 объект/);
  await page.getByRole('button', { name: 'Слои карты' }).click();
  await expect(page.getByRole('dialog', { name: 'Слои карты' }).getByText(/показаны места сообщества GTADB/)).toBeVisible();
  await page.keyboard.press('Escape');

  // Codes: only what the guides give; the counter says there is nothing to count.
  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Коды и сейфы/ }).click();
  await expect(page.getByText(/Своей базы мест у справочника пока нет, поэтому здесь только коды из гайдов/)).toBeVisible();
  await expect(page.getByText('Moonstone Boutique')).toBeVisible();
  await tab(page, 'Инструменты').click();
  await page.getByRole('button', { name: /Счётчик 100%/ }).click();
  await expect(page.getByText(/считать нечего/)).toBeVisible();

  // The credits page no longer lists a point base, and the base page offers no ready-made file.
  await tab(page, 'Моя игра').click();
  await page.getByRole('button', { name: /Источники и авторы/ }).click();
  await expect(page.getByText(/совпадает с картой/)).toHaveCount(0);
  await expect(page.getByText(/6\s512/)).toHaveCount(0);
  await tab(page, 'Моя игра').click();
  await page.getByRole('button', { name: /База объектов/ }).click();
  await expect(page.getByText('Базы пока нет')).toBeVisible();
  expect(errors).toEqual([]);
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
  const turkish = block.getByRole('link', { name: 'Türkçe' });
  const href = new URL((await turkish.getAttribute('href'))!);
  expect(href.origin).toBe('https://translate.google.com');
  expect(href.searchParams.get('sl')).toBe('ru');
  expect(href.searchParams.get('tl')).toBe('tr');
  expect(href.searchParams.get('u')).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/);
  await expect(turkish).toHaveAttribute('target', '_blank');
  expect(await block.getByRole('link').count()).toBeGreaterThanOrEqual(10);
  // Language names are never translated themselves.
  await expect(turkish).toHaveAttribute('translate', 'no');
  // Uzbek is an interface language of the app itself, not a machine translation.
  await expect(block.getByRole('link', { name: 'Oʻzbekcha' })).toHaveCount(0);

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

test('the bugs page says what the last two updates fixed, and advice stands before its mission', async ({ page }) => {
  await open(page);
  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Баги и глитчи/ }).click();
  // The update of 8 December leads; what only the press reports is "reported closed", not "fixed".
  await expect(page.getByText(/Последнее обновление: 01\.003\.001, 8 декабря 2026/)).toBeVisible();
  await expect(page.getByText(/Rockstar перечислила 13 исправлений/)).toBeVisible();
  await expect(page.getByText(/Rockstar перечислила 117 исправлений\. Читов и глитча с сумкой среди них нет/)).toBeVisible();
  // One tap leaves only the rows the update touched; nothing is called fixed beyond Rockstar's list.
  const rows = page.locator('details.lz-item');
  await page.getByRole('button', { name: /^Исправлено 1$/ }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows.filter({ hasText: 'Провал под карту через телефон' })).toContainText('Исправлено');
  await page.getByRole('button', { name: /^Пишут, что закрыт 1$/ }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows.filter({ hasText: 'Сумка с добычей' })).toContainText('Пишут, что закрыт');
  await page.getByRole('button', { name: /^Исправлено 3$/ }).click();
  await expect(rows).toHaveCount(3);
  await expect(rows.filter({ hasText: 'Разблокировка частоты кадров на Xbox Series X' })).toContainText('Исправлено');
  await expect(rows.filter({ hasText: 'Вид от первого лица' })).toContainText('Исправлено');
  await page.getByRole('button', { name: /^Возможно, исправлено 15$/ }).click();
  await expect(rows).toHaveCount(15);
  for (const row of await rows.all()) await expect(row).toContainText('Возможно, исправлено');
  await page.getByRole('button', { name: /^Работало и после него 1$/ }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows.filter({ hasText: 'Копия машины' })).toContainText('Работает');
  // Where the list was read is one tap away, and what the notes do not say is not put in Rockstar's mouth.
  await page.getByText('Откуда сведения').click();
  await expect(page.getByText(/9 декабря 2026 года она прочитана напрямую/)).toBeVisible();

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

test('tools know the towns again, and an easter egg card carries its guide', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page, '/#tools');
  // The earnings list needs sums the base does not state: no tile that opens an empty screen.
  await expect(page.getByRole('button', { name: /^Заработок/ })).toHaveCount(0);
  // Towns come from the community addresses around each place, named in Russian.
  await page.getByRole('button', { name: /^План на сессию/ }).click();
  await expect(page.getByRole('button', { name: 'Вайс-Сити', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Порт-Геллхорн', exact: true })).toBeVisible();
  await expect(page.getByText(/всё найдено/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Назад' }).click();
  await page.getByRole('button', { name: /^Сравнение городов/ }).click();
  await expect(page.getByRole('button', { name: /Вайс-Бич.*осталось/ })).toBeVisible();

  // A guide written earlier is attached to its place in the new base.
  await tab(page, 'Главная').click();
  await page.getByRole('button', { name: /Найти место/ }).click();
  await page.getByRole('searchbox').first().fill('Bluegrass Radio Mast');
  await page.getByRole('button', { name: /Bluegrass Radio Mast/ }).first().click();
  const card = page.getByRole('dialog').last();
  await expect(card.getByText(/ближайший город: Блюграсс/)).toBeVisible();
  await expect(card.getByRole('button', { name: /Показать, что делать/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the secrets page lists every guide, keeps steps closed, and links a guide to its place', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page, '/#db');
  await page.getByRole('button', { name: /^Секреты и тайные задания/ }).click();
  await expect(page.getByRole('heading', { name: 'Секреты', exact: true })).toBeVisible();
  // A guide whose place nobody has marked is still reachable here.
  const trip = page.locator('details', { hasText: 'Mushroom Trip (Backrooms)' });
  await expect(trip.getByText('На карте не отмечено')).toBeVisible();
  await trip.locator('summary').click();
  await expect(trip.getByText(/озера Lake Tallaloko/)).toBeVisible();
  // Steps and the reward stay closed until asked for.
  await expect(trip.getByText(/Постоянная прибавка к максимальной выносливости/)).toHaveCount(0);
  await trip.getByRole('button', { name: /Показать, что делать/ }).click();
  await expect(trip.getByText(/Постоянная прибавка к максимальной выносливости/)).toBeVisible();
  await expect(trip.getByText('Несколько источников')).toBeVisible();
  // A guide with places opens them on the map.
  const ship = page.locator('details', { hasText: 'Ghost Ship' });
  await expect(ship.getByText('На карте: 4')).toBeVisible();
  // Search reaches a secret by its name.
  await page.getByRole('button', { name: 'Поиск' }).click();
  await page.getByRole('searchbox', { name: 'Поиск по всей базе' }).fill('Killer Karen');
  await page.getByRole('button', { name: /Killer Karen.*Секрет или тайное задание/ }).click();
  await expect(page.locator('details[open]', { hasText: 'Killer Karen (Lake Bonner)' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('Uzbek can be chosen: the interface is in Uzbek, names stay as in the game, guides say they are in Russian', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page);
  await tab(page, 'Моя игра').click();
  await page.getByRole('button', { name: 'Настройки', exact: true }).click();
  await page.getByRole('group', { name: 'Язык' }).getByRole('button', { name: 'Oʻzbekcha' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'uz');
  // The dictionary is fetched on demand; the sections are then named in Uzbek.
  const nav = page.getByRole('navigation');
  for (const name of ['Bosh sahifa', 'Missiyalar', 'Xarita', 'Baza', 'Asboblar', 'Oʻyinim']) await expect(nav.getByRole('button', { name, exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sozlamalar' })).toBeVisible();
  await expect(page.getByText(/qoʻllanma matnlari va joylar tavsiflari hozircha rus tilida/)).toBeVisible();

  // Tools: Uzbek names, and towns as the game writes them.
  await nav.getByRole('button', { name: 'Asboblar', exact: true }).click();
  await page.getByRole('button', { name: /^Seans rejasi/ }).click();
  await expect(page.getByRole('heading', { name: 'Qayerda oʻynayapsiz' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Vice City', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Вайс-Сити', exact: true })).toHaveCount(0);

  // The map counts in Uzbek; a wording with a number inside is translated too.
  await nav.getByRole('button', { name: 'Xarita', exact: true }).click();
  await expect(page.locator('.atlas-map-caption')).toContainText(/6\s129 ta obyekt ekranda/);

  // A reference page: Uzbek around, the guide text in Russian, and a note that says so.
  await nav.getByRole('button', { name: 'Baza', exact: true }).click();
  await page.getByRole('button', { name: /^Sirlar va yashirin topshiriqlar/ }).click();
  await expect(page.getByText(/Qoʻllanma matnlari hozircha faqat rus tilida/)).toBeVisible();
  await expect(page.getByText('Xaritada belgilanmagan').first()).toBeVisible();
  await expect(page.getByText('Xaritada: 4')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // The choice is remembered, and Russian comes back whole.
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'uz');
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Asboblar', exact: true })).toBeVisible();
  await page.getByRole('navigation').getByRole('button', { name: 'Oʻyinim', exact: true }).click();
  await page.getByRole('button', { name: 'Sozlamalar', exact: true }).click();
  await page.getByRole('group', { name: 'Til' }).getByRole('button', { name: 'Русский' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.getByRole('heading', { name: 'Настройки' })).toBeVisible();
  expect(errors).toEqual([]);
});
