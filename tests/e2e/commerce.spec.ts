import { expect, test } from '@playwright/test';
import { cartCount, open } from './helpers';

test('the bag survives a reload', async ({ page }) => {
  await open(page, '/fr');
  await page
    .locator('.hero-buy')
    .getByRole('button', { name: /Ajouter au panier — Hydra Serum/ })
    .click();
  await expect.poll(() => cartCount(page)).toBe('1');
  await page.reload();
  await expect.poll(() => cartCount(page)).toBe('1');
  await page.getByRole('button', { name: /^Panier/ }).click();
  const drawer = page.getByRole('dialog', { name: 'Panier' });
  await expect(drawer.getByRole('link', { name: 'Hydra Serum' })).toBeVisible();
  await drawer.getByRole('button', { name: 'Augmenter la quantité' }).click();
  await expect(drawer.getByTestId('cart-total')).toHaveText(/108/);
  await drawer.getByRole('button', { name: 'Retirer Hydra Serum' }).click();
  await expect(drawer.getByText('Votre panier est vide.')).toBeVisible();
});

test('shop → product → bag → demo checkout → confirmation', async ({ page }) => {
  await open(page, '/fr/shop');
  await expect(page.getByRole('heading', { level: 1, name: 'Collection' })).toBeVisible();
  await page.getByRole('button', { name: 'Nettoyer' }).click();
  await expect(page).toHaveURL(/step=cleanse/);
  await expect(page.locator('.shop-item')).toHaveCount(1);
  await page.getByRole('button', { name: 'Tout' }).first().click();
  await expect(page.locator('.shop-item')).toHaveCount(5);

  await page.getByRole('link', { name: 'Recovery Cream' }).click();
  await expect(page).toHaveURL(/\/fr\/shop\/recovery-cream/);
  await expect(page.getByRole('heading', { level: 1, name: 'Recovery Cream' })).toBeAttached();
  await expect(page.getByText(/Formule fictive/)).toBeVisible();
  await page.getByRole('button', { name: 'Augmenter la quantité' }).click();
  await page.getByRole('button', { name: /Ajouter au panier — Recovery Cream/ }).click();
  await expect.poll(() => cartCount(page)).toBe('2');

  await page.getByRole('button', { name: /^Panier/ }).click();
  await page.getByRole('link', { name: 'Passer commande' }).click();
  await expect(page).toHaveURL(/\/fr\/checkout/);
  await expect(page.locator('#main').getByText(/aucune donnée bancaire/)).toBeVisible();
  await expect(page.locator('input[autocomplete^="cc-"]')).toHaveCount(0);

  await page.getByRole('button', { name: 'Confirmer la commande (démo)' }).click();
  await expect(page.getByText('Champ requis').first()).toBeVisible();
  await page.getByLabel('Nom').fill('Ada Test');
  await page.getByLabel('E-mail').fill('ada@example.com');
  await page.getByLabel('Adresse').fill('1 rue de la Démo');
  await page.getByLabel('Code postal').fill('75001');
  await page.getByLabel('Ville').fill('Paris');
  await page.getByRole('button', { name: 'Confirmer la commande (démo)' }).click();

  await expect(page).toHaveURL(/\/fr\/checkout\/confirmation/);
  await expect(page.getByRole('heading', { name: 'Merci.' })).toBeVisible();
  await expect(page.getByText(/NUVE-DEMO-[A-Z2-9]{4}/)).toBeVisible();
  await expect.poll(() => cartCount(page)).toBe('0');
});

test('search finds a product without accents', async ({ page }) => {
  await open(page, '/en/shop');
  await page.getByRole('searchbox').fill('hydra serum');
  await expect(page.locator('.shop-item')).toHaveCount(1);
  await expect(page.locator('.shop-item')).toContainText('Hydra Serum');
  await expect(page).toHaveURL(/q=hydra\+serum/);
});
