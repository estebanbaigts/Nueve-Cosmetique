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

---

## 2026-12-18 — Finishing pass: distinct scenes, editorial reflections, sharper rendering

**Audit (code and captures, not the documents)**

- Every scene after the opening used one composition: a pale picture, a large centred serif title, a full mirror reflection under it, the product in the middle. Milk and oil were hard to tell apart; in the collection, the reveal and the product page the title was cut by the bottle.
- Milk barely visible; oil drawn as flat coins; balm a flat smear under clear water.
- The world was rendered at 1.15 device px per CSS px (high) and stretched bilinearly to a 2× screen; the adaptive loop could also lower the screen layers (the type) and stepped every 45 frames. No MSAA on dense screens.

**Done**

- Matters (`surfaces.glsl`, `studio.glsl`, `scenes.ts`): one look per matter — camera, light, ink, place of the word, reflection amount — blended by the scroll weights. Water: grazing view, depth, fine crossing ripples, calm two-scale caustics. Milk: a volume integrated over several depths, seen from above. Oil: deep amber body, viscous swell, transparent lenses with an edge line and a crescent meniscus, light ink. Balm: the surface becomes an opaque folded cream lit by its own normals, satin, no reflection.
- Reflections: per scene (see ART_DIRECTION); drawn out, broken by the water, soft from the line, capped at 45 %.
- Collection: left column for the page (menu, name, line, price, action), one campaign framing per product on the right, the range in the depth behind it; portrait for the jar.
- Reveal: the last shot leaves the serum right of centre, its name at left; the backlit beat darkens the room.
- Ritual: larger products, staggered in depth, raking light.
- Conclusion: warmer light; the wordmark is no longer reflected (the opening keeps that signature).
- Product page: the name at left, never behind the glass, soft reflection.
- Materials: lacquered polished silver, brushed aluminium with circular grooves (faded under a pixel), warmer polished gold, dispersion on clear and amber glass. The 15 stills were rendered again.
- Rendering: world 1.5 / 1.25 / 0.85 by tier, Catmull-Rom enlargement, adaptive loop with hysteresis and a cool-down, type never lowered on high and medium, MSAA kept on dense screens (not on low), transmission 0.75 and model reflection 0.5 of the screen on high.
- Removed the slow lateral drift of the matter camera (no permanent camera movement).

**Verification**

- `npm run lint`, `npm run typecheck`, `npm test` (10 files, 71 tests; the scene tests now check that each matter has its own camera and type place, and which titles are reflected), `npm run build`, `npm run test:e2e` (34 passed: 17 desktop, 17 mobile, software WebGL).
- Visual: before/after sheets in `docs/review/` at 1440×900 and 390×844, plus transition sequences. SwiftShader only.
- **Not measured on a GPU**: there is none in the container and no owner's machine was reachable. Relative software costs are in KNOWN_LIMITATIONS.

---

## 2026-12-18 — Fluidity and frame rate

**Audit**

- On the matter scenes the backdrop (five fbm) was computed under the water, where it is entirely hidden, and computed again for the reflection; the milk volume evaluated twenty fbm per pixel.
- The world started at 1.5 device px per CSS px on high (2160×1350 for a 1440×900 Retina screen) and the adaptive loop needed two windows of 45 frames per tenth: 10 to 25 seconds of stutter on a weak device before it settled.
- The product layer draws four passes per frame (mirror, its transmission, transmission, models): the heaviest part of the collection, ritual and finale scenes.
- During the opening the full-screen type canvas (with a blur filter) was redrawn and uploaded every frame, even while the word did not move.

**Done**

- `main.glsl`: the backdrop is skipped where the water covers it.
- `common.glsl`: `FOCT` lowers the octaves of soft content (reflection and matters one less, milk warp and plumes two).
- `quality.ts`: lower starting world (1.25 / 1.0 / 0.75), floors 0.65 / 0.6 / 0.5; the adaptive loop is a ladder (product effects, world, model reflection, then the screen on low only), 24-frame trimmed windows, jumps when very slow, slow climb with a growing hold-off. New unit tests (`quality.test.ts`).
- `ProductLayer.ts`: `setEffects()` lowers transmission and mirror by a third (mirror redrawn every other frame), then gives up the mirror.
- `engine.ts`: the opening redraws its type only when the word moves; `?fps` meter.

**Verification**

- Lint, typecheck, unit tests (11 files, 80 tests), build, e2e (34 passed).
- Before/after captures at 1440×900: water, oil, the scenes with products unchanged to the eye; milk and balm differ slightly in detail, same look.
- Adaptive loop observed in SwiftShader without a forced profile: it went down to the world floor and gave up the model reflection, the screen stayed at full resolution.
- **Not measured on a GPU.** Relative software costs in KNOWN_LIMITATIONS.
