import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// @axe-core/playwright types a slightly older Page; the runtime object is compatible.
type AxePage = ConstructorParameters<typeof AxeBuilder>[0]['page'];
import { open } from './helpers';

for (const path of ['/fr', '/fr/shop', '/fr/shop/hydra-serum', '/en/checkout']) {
  test(`no serious accessibility violation on ${path}`, async ({ page }) => {
    await open(page, path);
    const result = await new AxeBuilder({ page: page as unknown as AxePage })
      .disableRules(['color-contrast'])
      .analyze();
    const serious = result.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(
      serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    ).toEqual([]);
  });
}
