import { expect, test } from '@playwright/test';

test.describe('locale routing', () => {
  test.use({ locale: 'en-US' });

  test('redirects the root to the browser language', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test('switches language and keeps the choice', async ({ page }) => {
  await page.goto('/fr');
  await page.getByRole('link', { name: 'Switch to English' }).click();
  await expect(page).toHaveURL(/\/en$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/en$/);
});

test('renders without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/fr');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});

test('unknown locale shows the not-found page', async ({ page }) => {
  await page.goto('/de/shop');
  await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible();
});
