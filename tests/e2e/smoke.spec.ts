import { expect, test } from '@playwright/test';
import { collectErrors, GL, open, waitReady } from './helpers';

test.describe('locale routing', () => {
  test.use({ locale: 'en-US' });

  test('redirects the root to the browser language', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/en$/);
    await waitReady(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test('switches language and keeps the choice', async ({ page }) => {
  await open(page, '/fr');
  await page.getByRole('link', { name: /Switch to English/ }).click();
  await expect(page).toHaveURL(/\/en(\?.*)?$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/en$/, { timeout: 80_000 });
});

test('renders the home without console errors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(`/fr${GL}`);
  await waitReady(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/NUVÉ/);
  await page.waitForTimeout(1500);
  await expect(page.locator('html')).not.toHaveClass(/nogl/);
  expect(errors).toEqual([]);
});

test('unknown locale shows the not-found page', async ({ page }) => {
  await page.goto(`/de/shop${GL}`);
  await waitReady(page);
  await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible();
});
