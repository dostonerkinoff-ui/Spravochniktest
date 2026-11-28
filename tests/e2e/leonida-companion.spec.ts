import { expect, test, type Page } from '@playwright/test';

const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Разделы' }).getByRole('button', { name, exact: true });
const placeSheet = (page: Page, name: string) => page.getByRole('dialog', { name, exact: true });

async function open(page: Page, path = '/'): Promise<void> {
  await page.goto(path);
  await expect(page).toHaveTitle(/LEONIDA/);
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
  await expect(page.getByText(/6\s512 объектов в 115 категориях/)).toBeVisible();
  // Nothing may scroll sideways on a phone.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await tab(page, 'Карта').click();
  await expect(page.getByRole('region', { name: 'Leonida interactive map', exact: true })).toBeVisible();
  await expect(page.locator('.atlas-map-caption')).toContainText(/6\s512 объектов на экране/);
  await expect(page.locator('.atlas-map-marker').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('search understands Russian, typos and coordinates, and opens a place on the map', async ({ page }) => {
  await open(page);
  await searchFor(page, 'банкоматы в вайс сити');
  await expect(page.getByRole('button', { name: /Банкоматы рядом с Vice City/ })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Поиск по всей базе' }).fill('-2354, -5532');
  await expect(page.getByRole('button', { name: /Что рядом с -2354, -5532/ })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Поиск по всей базе' }).fill('starlte motel');
  await page.getByRole('button', { name: 'Показать на карте' }).first().click();
  const sheet = placeSheet(page, 'Starlet Motel');
  await expect(sheet).toBeVisible();
  await expect(sheet.getByText('-5355')).toBeVisible();
  await expect(sheet.getByText('3462')).toBeVisible();
  await expect(tab(page, 'Карта')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.atlas-map-marker.is-selected')).toBeVisible();
  // The map remembers where the user came from.
  await sheet.getByRole('button', { name: 'Закрыть' }).click();
  await page.getByRole('button', { name: 'Главная' }).first().click();
  await expect(tab(page, 'Главная')).toHaveAttribute('aria-current', 'page');
});

test('found marks, favorites and notes survive a reload and feed the tracker', async ({ page }) => {
  await open(page, '/?place=bank-001');
  const sheet = placeSheet(page, 'Fleeca - Washington Beach');
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'Отметить найденным' }).click();
  await sheet.getByRole('button', { name: 'В избранное' }).click();
  await sheet.getByRole('button', { name: 'Описание, заметка и что рядом' }).click();
  await sheet.getByPlaceholder(/Например: код от сейфа/).fill('Заходить со двора');
  await sheet.getByRole('button', { name: 'Сохранить заметку' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Заметка сохранена' })).toBeVisible();
  await page.reload();
  await expect(placeSheet(page, 'Fleeca - Washington Beach').getByRole('button', { name: 'Найдено' })).toHaveAttribute('aria-pressed', 'true');
  await expect(placeSheet(page, 'Fleeca - Washington Beach').getByRole('button', { name: 'В избранном' })).toHaveAttribute('aria-pressed', 'true');
  await placeSheet(page, 'Fleeca - Washington Beach').getByRole('button', { name: 'Описание, заметка и что рядом' }).click();
  await expect(placeSheet(page, 'Fleeca - Washington Beach').getByPlaceholder(/Например: код от сейфа/)).toHaveValue('Заходить со двора');
  await page.keyboard.press('Escape');
  await tab(page, 'Моя игра').click();
  await expect(page.getByRole('button', { name: /^Найдено/ })).toContainText('1');
  await expect(page.getByRole('button', { name: /^Избранное/ })).toContainText('1');
  await expect(page.getByRole('button', { name: /^Заметки/ })).toContainText('1');
});

test('filters combine, show on the map, and Back returns to the same list', async ({ page }) => {
  await open(page);
  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Оружие/ }).click();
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
  const sheet = placeSheet(page, "Jason's House");
  await sheet.getByRole('button', { name: 'Описание, заметка и что рядом' }).click();
  await expect(sheet.getByText(/Chapter 1/)).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Показать спойлер' }).click();
  await expect(sheet.getByText(/first safehouse, in Chapter 1/)).toBeVisible();
});

test('tools work on real data: nearby, route and money', async ({ page }) => {
  await open(page);
  await tab(page, 'Инструменты').click();
  await page.getByRole('button', { name: /^Что рядом/ }).click();
  await page.getByLabel('Центр поиска').fill('-2354 -5532');
  await expect(page.getByRole('heading', { name: /Найдено: \d+/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Jason's House/ }).first()).toBeVisible();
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
  await placeSheet(page, 'ATM: Port Gellhorn').getByRole('button', { name: 'Отметить найденным' }).click();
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
  await expect(placeSheet(page, 'ATM: Port Gellhorn').getByRole('button', { name: 'Найдено' })).toHaveAttribute('aria-pressed', 'true');
  await tab(page, 'База').click();
  await expect(page.getByRole('button', { name: /Коллекционное и секреты/ })).toBeVisible();
  await context.setOffline(false);
});
