import { expect, test } from '@playwright/test';
import { collectErrors } from './helpers';

// A browser without WebGL: the launch option forces a separate worker, hence its own file.
test.use({
  launchOptions: { args: ['--disable-webgl', '--disable-webgl2', '--disable-3d-apis'] },
});

test('falls back to typography and stills', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/fr');
  await expect(page.locator('html')).toHaveClass(/nogl/);
  await expect(page.locator('.wm-fallback').first()).toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/is-intro/);
  await page.goto('/fr/shop/hydra-serum');
  await expect(page.getByRole('heading', { level: 1, name: 'Hydra Serum' })).toBeVisible();
  await expect(page.locator('.product-fallback')).toBeVisible();
  expect(errors).toEqual([]);
});
