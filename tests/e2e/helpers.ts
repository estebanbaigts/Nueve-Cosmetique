import { expect, type Page } from '@playwright/test';

/**
 * Chromium renders WebGL in software here: a small fixed render scale keeps
 * the frame loop light (world at 0.25, screen at 0.5). `snap` disables damping so the scenes are deterministic.
 */
export const GL = '?gl=low:0.25:0.5&snap';

export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

/**
 * Waits until the shader is compiled. SwiftShader has no parallel compile: the
 * first link blocks the page for a long time, so tests start after it.
 */
export async function waitReady(page: Page): Promise<void> {
  await expect(page.locator('html.gl-ready, html.nogl')).toBeAttached({ timeout: 80_000 });
}

/** Opens a page and gets past the opening, whether it plays or not. */
export async function open(page: Page, path: string): Promise<void> {
  await page.goto(`${path}${GL}`);
  await waitReady(page);
  const skip = page.locator('.skip-intro');
  await expect(skip.or(page.locator('html:not(.is-intro) body'))).toBeVisible({ timeout: 30_000 });
  if (await skip.isVisible()) await skip.click();
  await expect(page.locator('html')).not.toHaveClass(/is-intro/, { timeout: 15_000 });
}

export async function cartCount(page: Page): Promise<string> {
  return (await page.locator('.cart-count').textContent()) ?? '';
}
