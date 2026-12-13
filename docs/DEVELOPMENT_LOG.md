# Development log

Chronological record of the work on NUVÉ: what was done, why, which files changed, and how it was verified.

---

## 2026-12-11 — Phase 1: audit and plan

**Done**

- Audited the local clone and the GitHub repository: both empty (no commits, no files).
- Checked the SNEAKER NEXT repository for visual reference: it has no refs, so there was nothing to compare against.
- Checked the toolchain (Node 22.23.5, npm 10.9.9, preinstalled Chromium + Playwright 1.63.0) and network access to asset hosts.
- Checked current package versions and peer-dependency constraints.
- Wrote the audit, risk register, proposed architecture and phased plan (in French, addressed to the owner).

**Decisions**

- Product imagery will be rendered from procedural 3D models (consistent, branded, licence-free) rather than stock photography. To be validated at the Phase 3 gate.
- Commits are authored under the owner's GitHub identity (noreply address), unsigned, with no tool attribution trailers, on `main` only (owner decision).

**Files**

- `docs/PHASE_1_AUDIT.md`

**Verification**

- Commit and push checked on GitHub: author and committer resolve to the owner's account; `main` is the only branch and the default branch.

---

## 2026-12-11 — Phase 2, step 1: project scaffold

**Done**

- Vite 8 + React 19.3 + TypeScript 5.9 (strict, `noUncheckedIndexedAccess`) + React Router 8.
- ESLint 10 (typescript-eslint strict + stylistic, react-hooks, react-refresh), Prettier, EditorConfig.
- Vitest 5 + Testing Library + jsdom; Playwright 1.63 with `desktop` (1440×900) and `mobile` (390×844, touch) projects running against the production build.
- Bilingual foundation (requirement added by the owner during Phase 2): `/fr` and `/en` route prefixes, root redirect to the preferred locale (stored choice, then browser languages, then French), typed message dictionaries, locale-aware price formatting.

**Decisions**

- **TypeScript 5.9.3, not 7.x.** typescript-eslint 8.75 requires `typescript <6.1.0`.
- **ESLint 10, without `eslint-plugin-jsx-a11y`.** ESLint 9 is end-of-life. jsx-a11y has had no release since October 2024 and does not support ESLint 10. Accessibility is instead checked at runtime with axe-core in the E2E suite.
- **Playwright pinned to 1.63.0** to match the preinstalled Chromium.
- **No i18n library.** Two locales, a typed dictionary per locale (`Messages` is derived from the French dictionary, so a missing or extra key in English fails type-checking) and the native `Intl` APIs cover the need.
- **Route segments are shared between locales** (`/fr/shop`, `/en/shop`). Switching language only swaps the prefix. Localised segments (`/fr/boutique`) are noted as a possible improvement.
- **Prices are integers in cents**, formatted with `Intl.NumberFormat` (`54 €` in French, `€54` in English; decimals only when needed).

**Files**

- `package.json`, `package-lock.json`, `tsconfig*.json`, `vite.config.ts`, `eslint.config.js`, `playwright.config.ts`, `.prettierrc.json`, `.prettierignore`, `.editorconfig`, `.gitignore`, `index.html`, `public/favicon.svg`
- `src/main.tsx`, `src/app/*`, `src/i18n/*`, `src/pages/HomePage.tsx`, `src/pages/NotFoundPage.tsx`, `src/test/setup.ts`
- `tests/e2e/smoke.spec.ts`

**Verification**

- `npm run lint`: clean.
- `npm run typecheck`: clean.
- `npm test`: 2 files, 11 tests passed.
- `npm run build`: passed. Initial JS: 101.6 kB gzip (React, React DOM, React Router).
- `npm run test:e2e`: 8 tests passed (4 desktop, 4 mobile): root redirect by browser language, language switch persisted, no console errors, unknown locale shows the 404 page.
- Fixed during the step: the 404 page was both statically and lazily imported, which Vite reported as an ineffective dynamic import. It is now imported statically only.

---

## 2026-12-11 — Direction preview and first deployment

**Done**

- Art direction proposal in French (`docs/LIQUID_DIRECTION_PROPOSAL.md`): concept "surface tension", palette, Fraunces + Instrument Sans, scenes, risks.
- Standalone interactive preview (`prototypes/direction-preview/index.html`): full-screen shader (milky fluid, melting wordmark, raymarched glass dropper), dive into the serum, collection, ritual, bag.
- GitHub Pages workflow publishing the preview.

**Verification**

- Workflow run succeeded; the Pages URL answered 200 with the preview.

**Owner feedback**

- The opening was approved ("j'adore l'ouverture"); everything after it was judged cheap and hard to read. This started the reconstruction below.

---

## 2026-12-12 — Reconstruction after the opening

**Done**

- Audit and storyboard (`docs/STORYBOARD.md`, French).
- The prototype shader ported into the React app as a modular engine (`src/experience/`): same `fluid()`, `word()` and dropper; the opening timeline replayed exactly by `engine.introStep()`.
- New in the shader: moving camera, milk pool with reflections and contact shadows, four more packages (pump bottle, ribbed amber bottle, jar, tube) with printed labels from a canvas atlas, four matters (water, milk, oil, balm), ritual strata, finale convergence, curtain transition, falling serum drop.
- Home rebuilt as six scroll scenes: Opening, Matter, Reveal, Collection, Ritual, Final touch. The "Identité" section was removed from the site and its content moved to `docs/ART_DIRECTION.md`. SVG bottles, blobs and glass cards are gone.
- Commerce: shop (filters, search, sort, URL state), product pages (turnable 3D bottle, three studio views, details, quantity), bag persisted in `localStorage`, ritual added in one action, demo checkout without any payment field, confirmation with a demo reference.
- Product stills rendered by the engine itself (`scripts/render-packshots.mjs`, 15 WebP files, 304 KB).
- No-WebGL fallback, reduced-motion mode, dark-picture tone for the chrome, quality tiers and adaptive render scale.
- Deployment: the app is built with `VITE_BASE=/<repository>/` and published from `dist/`, with `404.html` for deep links.
- Fonts: Newsreader removed, Fraunces (with SOFT and WONK axes) self-hosted.

**Decisions**

- One raymarched shader rather than Three.js: the opening already was a shader; keeping one pass keeps its look exactly and lets glass refract the type and the matter.
- Packshots rendered by the site's own engine rather than photos: consistent with the 3D scenes, no stock imagery, no rights issue.
- The type layer is in screen space and excluded from reflections (see BUGS_AND_FIXES).

**Verification**

- Screenshots with Playwright (software WebGL, forced scale, damping off) of every scene on desktop (1440×900) and mobile (390×844), plus shop and product pages; the opening compared side by side with the prototype at the same moments. Problems found this way are listed in `docs/BUGS_AND_FIXES.md`.
- Unit tests: 10 files, 43 tests passed (cart, routine, catalogue, demo order, products, stage helpers, scenes, cart store, i18n).
- `npm run check` (lint, typecheck, unit tests, build) passed; Prettier check clean. Initial JS 395 kB (129.5 kB gzip), the home chunk 12 kB.
- `npm run test:e2e`: 34 passed (17 desktop, 17 mobile), in software WebGL. The first runs failed because linking the shader blocked the page (see BUGS_AND_FIXES); fixed before this result.
- Frame rate on real GPUs: not measured (no GPU in the container).

---

## 2026-12-13 — Real 3D product models and art direction upgrade

**Done**

- Research of free and paid sources for real packaging models; 23 downloaded and inspected, 21 compared side by side in a lab with identical camera, light and framing, raw and in clay (`docs/ASSET_RESEARCH.md`, `docs/research/`). Five CC BY 4.0 models selected, one per package type.
- Asset pipeline (`scripts/build-product-models.mjs`): role mapping of parts, straightening, lid seating, scaling, simplification, Meshopt compression. 1.1 MB for the range (`docs/PRODUCT_ASSETS.md`).
- Product layer in three.js sharing the shader's WebGL2 context: the world as a mipmapped backdrop with depth of field, glass with transmission, liquids sampling the world, knurled metal, canvas labels as decals, softbox studio environment, noise dissolve, clipping in the pool for the emergence.
- Scenes using the models: reveal (emergence, macro on the collar, backlight), collection (five mises en scène), product pages (turnable), ritual (the chosen products stand on the strata in routine order), final still life, and the 15 product stills.
- Fallback kept: no models (`?models=off`, load failure) means the shader's own packages.
- Display face: Aalto Display wired from a licensed file (`public/fonts/aalto-display.woff2`), not distributed; Fraunces otherwise and for italics.
- Collar knurling limited to the wide rings (the pump stem and actuator stay smooth); backlit stills turned to keep the label readable; the jar macro reframed on the label and the thick glass base.

**Decisions**

- three.js only for the products, not for the world: the opening and the matter keep their shader look, and the products get real physical materials.
- CC BY 4.0 sources only: paid "royalty-free" licences on the other marketplaces generally forbid distributing the file, which a website does.
- Liquids are not transmissive (three.js cannot see a transmissive object through another): they refract the world picture themselves.

**Verification**

- Lint, typecheck, unit tests (10 files, 43 tests) passed after the changes.
- `npm run build` passed. The product layer is its own chunk (ProductLayer, 666 kB, about 170 kB gzip), loaded after the opening; the initial bundle is unchanged in size (399 kB).
- `npm run test:e2e`: 34 passed (17 desktop, 17 mobile), software WebGL.
- Visual: lab comparison sheets; reveal at six progress points; the five collection presets; finale; ritual (the first placement covered two intentions: moved right, under the total, and smaller); all 15 stills reviewed one by one (four re-rendered after fixes). Software WebGL only; frame rate on real GPUs not measured.
