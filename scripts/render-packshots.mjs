// Renders the product stills with the site's own WebGL engine.
// Usage: start `npm run dev` (port 5173), then `node scripts/render-packshots.mjs`.
// Output: public/packshots/{id}-{front|macro|light}.webp (800×1000).
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const BASE = process.env.STUDIO_URL ?? 'http://localhost:5173';
const IDS = ['serum', 'cleanser', 'glow', 'moisturizer', 'recovery'];
const VIEWS = ['front', 'macro', 'light'];
const only = process.argv.slice(2);
const out = new URL('../public/packshots/', import.meta.url);

await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
});
const page = await browser.newPage({
  viewport: { width: 800, height: 1000 },
  deviceScaleFactor: 1,
});
page.on('pageerror', (e) => console.error('page error:', e.message));

for (const id of IDS) {
  for (const view of VIEWS) {
    const name = `${id}-${view}`;
    if (only.length && !only.some((o) => name.startsWith(o))) continue;
    await page.goto(`${BASE}/studio?product=${id}&view=${view}&gl=high:1&snap&studio`);
    await page.waitForFunction(
      // the real model of the product must be in place (the product layer loads after the shader)
      () =>
        window.__studio &&
        window.__studio.fonts() &&
        window.__studio.frames() > 4 &&
        window.__studio.models() >= 5,
      undefined,
      { timeout: 600_000, polling: 500 },
    );
    const start = await page.evaluate(() => window.__studio.frames());
    await page.waitForFunction((n) => window.__studio.frames() > n + 2, start, {
      timeout: 600_000,
      polling: 500,
    });
    const data = await page.evaluate(() =>
      document.querySelector('canvas').toDataURL('image/webp', 0.9),
    );
    await writeFile(new URL(`${name}.webp`, out), Buffer.from(data.split(',')[1], 'base64'));
    console.log('rendered', name);
  }
}
await browser.close();
