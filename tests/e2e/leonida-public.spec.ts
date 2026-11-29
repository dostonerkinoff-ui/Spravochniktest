import { expect, test, type Page } from '@playwright/test';

/**
 * The published build ships without the point base and the poster. These checks cover what
 * must work before the owner loads a file: the first-launch prompt, missions and the reference.
 */
const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Разделы' }).getByRole('button', { name, exact: true });

async function skipToGuide(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page).toHaveTitle(/LEONIDA/);
  await expect(page.getByRole('heading', { name: 'Загрузите базу объектов' })).toBeVisible();
  await page.getByRole('button', { name: /Пока без карты/ }).click();
  await expect(page.getByText('0 / 91')).toBeVisible();
}

test('first launch asks for the base and lets the guide be used without it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await skipToGuide(page);
  await page.getByRole('button', { name: /Gone Fishing/ }).click();
  await expect(page.getByRole('heading', { name: 'Gone Fishing' })).toBeVisible();
  await expect(page.getByText('Шаги сверены по двум руководствам')).toBeVisible();
  await page.getByRole('button', { name: 'Показать прохождение' }).click();
  await expect(page.locator('.lz-steps li')).toHaveCount(3);
  await page.getByRole('button', { name: 'Отметить пройденной' }).click();

  // The choice to skip and the progress both survive a reload.
  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Разделы' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Загрузите базу объектов' })).toHaveCount(0);
  await tab(page, 'Миссии').click();
  await expect(page.getByText('1 / 91')).toBeVisible();
  await tab(page, 'Главная').click();
  await expect(page.getByText(/Карта пока пустая/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('single-guide steps are labelled as not verified, and the reference works', async ({ page }) => {
  await skipToGuide(page);
  await page.getByRole('button', { name: 'Показать главу 5' }).click();
  await page.getByRole('button', { name: /Doggie Bag/ }).click();
  await expect(page.getByText('Шаги из одного руководства, не проверено')).toBeVisible();
  await page.getByRole('button', { name: 'Показать прохождение' }).click();
  await expect(page.getByText(/^Не проверено: шаги взяты из одного руководства/)).toBeVisible();
  await expect(page.getByRole('link', { name: /PowerPyx: разбор этой миссии/ })).toBeVisible();

  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Баги и глитчи/ }).click();
  await expect(page.locator('details', { hasText: 'Розыск не сбрасывался' }).getByText('Официально')).toBeVisible();
  await expect(page.locator('details', { hasText: 'Переполнение сумки' }).getByText('Из обсуждений')).toBeVisible();
  await tab(page, 'База').click();
  await page.getByRole('button', { name: /Чит-коды/ }).click();
  await expect(page.getByRole('button', { name: 'Все 61' })).toBeVisible();

  // The poster is not shipped; its page says why and offers to load a file.
  await tab(page, 'Моя игра').click();
  await page.getByRole('button', { name: /Постер Леониды/ }).click();
  await expect(page.getByRole('button', { name: 'Выбрать файл постера' })).toBeVisible();
});
