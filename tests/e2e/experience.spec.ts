import { expect, test } from '@playwright/test';
import { collectErrors, GL, open, waitReady } from './helpers';

test('the opening can be skipped and reveals the chrome', async ({ page }) => {
  await page.goto(`/fr${GL}`);
  await waitReady(page);
  // The opening runs on wall-clock time (3.3 s); in software rendering it can be over
  // before the test acts. When the button is still there, it must end the opening.
  // one atomic step inside the page: the button may unmount at any moment
  const clicked = await page.evaluate(
    "(() => { const b = document.querySelector('.skip-intro'); b?.click(); return Boolean(b); })()",
  );
  if (clicked)
    await expect(page.getByRole('button', { name: 'Passer l’intro' })).toHaveCount(0, {
      timeout: 2_000,
    });
  await expect(page.locator('html')).not.toHaveClass(/is-intro/);
  await expect(page.getByRole('button', { name: /^Panier/ })).toBeVisible();
});

test('every section of the home is reachable by scrolling', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page, '/fr');
  for (const id of ['matiere', 'collection', 'rituel']) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await expect(page.locator(`#${id}`)).toBeInViewport({ ratio: 0.1 });
  }
  await expect(page.getByRole('link', { name: 'Toute la collection' })).toBeAttached();
  expect(errors).toEqual([]);
});

test('the collection is browsable with buttons and the keyboard', async ({ page }) => {
  await open(page, '/fr');
  const section = page.locator('#collection');
  await section.scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Produit suivant' }).click();
  await expect(
    section.locator('.col-menu').getByRole('button', { name: /Gentle Cleanser/ }),
  ).toHaveAttribute('aria-current', 'true');
  await expect(section.locator('.col-info')).toContainText('29');
  await page.getByRole('button', { name: 'Produit suivant' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(
    section.locator('.col-menu').getByRole('button', { name: /Glow Concentrate/ }),
  ).toHaveAttribute('aria-current', 'true');
});

test('the ritual updates its total and goes to the bag in one action', async ({ page }) => {
  await open(page, '/fr');
  const ritual = page.locator('#rituel');
  await ritual.scrollIntoViewIfNeeded();
  await ritual.getByRole('radio', { name: 'Routine quotidienne' }).click();
  await expect(ritual.locator('.strata-rows li')).toHaveCount(4);
  await expect(ritual.locator('.ritual-total')).toHaveText(/177/);
  await ritual.getByRole('button', { name: 'Retirer Recovery Cream du rituel' }).click();
  await expect(ritual.locator('.strata-rows li')).toHaveCount(3);
  await expect(ritual.locator('.ritual-total')).toHaveText(/125/);
  await ritual.getByRole('button', { name: 'Ajouter le rituel au panier' }).click();
  const drawer = page.getByRole('dialog', { name: 'Panier' });
  await expect(drawer).toBeVisible();
  await expect(drawer.locator('.drawer-line')).toHaveCount(3);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows the revealed state at once, without the opening', async ({ page }) => {
    await page.goto(`/fr${GL}`);
    await waitReady(page);
    await expect(page.getByRole('button', { name: 'Passer l’intro' })).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveClass(/is-intro/);
    await expect(page.getByRole('button', { name: /^Panier/ })).toBeVisible();
  });
});
