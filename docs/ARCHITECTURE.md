# Architecture

NUVÉ is a single-page React application. The world (matter, pool, strata, type) comes from **one full-screen WebGL2 fragment shader**; the five products are **real 3D models** drawn over it by a three.js layer that shares the same WebGL2 context. The DOM on top holds only typography, links, buttons and forms.

## Stack

| Layer     | Choice                                                                    |
| --------- | ------------------------------------------------------------------------- |
| UI        | React 19.3, React Router 8 (lazy routes), TypeScript 5.9 strict           |
| Build     | Vite 8; `VITE_BASE` sets the sub-path for GitHub Pages                    |
| Rendering | Raw WebGL2 shader for the world; three.js 0.187 for the product models    |
| Models    | glTF binary, Meshopt-compressed (`scripts/build-product-models.mjs`)      |
| Fonts     | Fraunces (variable, SOFT/WONK/opsz axes) and Instrument Sans, self-hosted |
| Tests     | Vitest + Testing Library (unit), Playwright + axe-core (end-to-end)       |
| Hosting   | GitHub Pages, built and deployed by `.github/workflows/pages.yml`         |

No GSAP or smooth-scroll library. three.js is used only for the product models (see _Product layer_ below), loaded after the opening in its own chunk. The opening already existed as a hand-written shader; porting it into a scene graph would have changed its look. Signed-distance raymarching renders the five packages, the liquid floor and the refraction in the same pass as the fluid, so glass refracts the type and the matter behind it at no extra cost. Animation is scroll-driven and damped in TypeScript (about 200 lines), which is less than a tween library would add.

## Directory map

```
src/
  app/            router, RootLayout (mounts the WebGL stage once), LocaleLayout (chrome, bag)
  experience/     everything that draws
    engine.ts       frame loop: picks the scene, damps the stage, plays the opening, renders
    ExperienceProvider.tsx, context.ts, useScene.ts, fonts.ts, orbit.ts
    stage/stage.ts  StageState (all shader inputs), damping, easing helpers
    scenes/scenes.ts every scene as a pure function of scroll progress
    gl/renderer.ts  program, uniforms, textures; gl/quality.ts tiers + adaptive scale
    gl/shaders/     common, surfaces (fluid, matters, strata, type), objects (SDF packages),
                    studio (pool, lights, labels, materials), main (composition)
    type/typeLayer.ts canvas 2D type layer and the label atlas
  sections/       home sections: Opening, Matter, Reveal, Collection, Ritual, Finale
  pages/          Home, Shop, Product, Checkout, Confirmation, NotFound, Studio (dev only)
  components/     layout (Header, Footer, Wordmark), commerce (AddButton, CartDrawer, Packshot, QtyStepper)
  data/           products.ts (demo catalogue)
  domain/         cart, routine, catalog (filter/sort), order (demo checkout), claims (wording guard)
  store/          cart store (localStorage, useSyncExternalStore)
  hooks/          useProgress (scroll progress → CSS --p), useDocumentTitle
  i18n/           fr/en dictionaries (typed), provider, formatting
  styles/         global, layout, home, commerce, pages
scripts/render-packshots.mjs   renders public/packshots/*.webp with the engine
tests/e2e/                     Playwright specs
prototypes/direction-preview/  the approved standalone prototype (reference for the opening)
```

## How a frame is made

1. **Scenes register.** A section calls `useScene(ref, sceneFn)`. Pages register a _page scene_ (`page = true`) used when no section is under the middle of the viewport.
2. **The engine picks a scene.** Each frame it finds the registered element under the middle of the viewport and computes its progress `pr` (0 → 1 while its sticky stage is pinned): `-top / (height - innerHeight)`.
3. **The scene writes a target.** `sceneFn(target, ctx)` fills a fresh `StageState` (camera, bottles, matter, strata, lights, type) and returns the text the type layer should show.
4. **Damping.** The current state moves toward the target with `1 - exp(-dt·5)`. A few keys snap (impact ripples, the falling drop, the curtain). With reduced motion, or the `snap` test flag, the target is applied at once.
5. **Type layer.** When the requested text changes, the letters melt out (0.45 s), the canvas is redrawn, and they solidify (0.7 s). The canvas holds the sharp text in R and a blurred copy in G; the shader blends and thresholds them to melt the letters and derives the lacquer relief from the gradient.
6. **Render.** `Renderer.render()` uploads the uniforms and draws one triangle.
7. **Tone.** If the scene asks for light type (dark picture: oil, backlit amber), the engine adds `tone-dark` to `<html>` and the DOM chrome switches to light ink.

## The opening is preserved

`engine.introStep()` replays the prototype timeline exactly: the drop falls (0–0.75 s), the impact reveals the word (from 0.75 s), the letters melt then set (0.9–2.7 s) while the tracking opens (−0.36 → 0.02 em from 0.8 s over 1.9 s), the accent drop falls with a bounce (2.2–2.9 s), the dropper dissolves in (1.5–3.2 s), the chrome appears at 2.6 s, and the opening ends at 3.3 s. Wheel, key or touch after 600 ms skips it. With the default uniforms (camera (0,0,4), focal 2.4, no pool, slot 0) the shader's glass branch is the prototype's. The timeline waits for the display face so the word never appears in a fallback font.

## Shader structure

- `common.glsl`: uniforms, palette, the five tints (slot order), noise and fbm (octaves from the tier).
- `surfaces.glsl`: `fluid()` (prototype), `converge()` (finale swirl), the four matters (`mWater`, `mMilk`, `mOil` metaballs, `mCream` relief), `matter()` (the next consistency rises with a meniscus), `strata()` (ritual), `word()`, `sheet()` (curtain), composed by `wallC()`.
- `objects.glsl`: SDFs of the five packages (dropper, pump bottle, amber ribbed bottle, jar, tube), bottle-local transforms, `marchAll()` with bounding spheres.
- `studio.glsl`: softbox strips, milk pool (waves, rings, meniscus, contact shadows, reflections), label sampling, materials (glass, frosted, amber, opal, satin, silver, gold, pearl).
- `main.glsl`: camera, wall, floor intersection, bottle hit with noise dissolve, the falling serum drop, curtain, grain.

The type is a **screen-space layer**: it is composed over the wall and over the pool, but excluded from the pool reflection (otherwise the waves tear the letters).

## Quality and performance

The program is linked asynchronously (`KHR_parallel_shader_compile`): the page stays interactive while the driver compiles, and the first frame (and the opening) waits for it. Browsers without the extension block once, after the DOM has painted.

`pickQuality()` chooses a tier from the device (save-data, memory, cores, screen): fbm octaves, march steps, and pool reflections of the bottles only on `high`. `AdaptiveScale` lowers the render scale by 0.15 when the average frame time over 90 frames exceeds 30 ms. `?gl=tier:scale` forces both (used by the tests and the packshot script, where Chromium renders in software).

## Commerce

- **Catalogue**: `src/data/products.ts`, five demo products, all text in fr/en, formulas labelled as fictional.
- **Bag**: `createCartStore()` keeps `{lines, open}`; lines persist in `localStorage` (`nuve.cart.v1`), corrupted data is discarded, other tabs are followed through the `storage` event. Quantities are clamped to 1–9. Shipping is simulated (4.90 €, free from 60 €).
- **Ritual**: four fixed compositions (`GOALS`), ordered by step; the visitor can remove and restore products; one button adds the remaining ones.
- **Checkout**: contact and address only, validated client-side; no payment step and no card field. The demo order (reference `NUVE-DEMO-XXXX`) is kept in `sessionStorage` for the confirmation page, and the bag is emptied.

## Product stills

`scripts/render-packshots.mjs` opens the dev-only `/studio` route (`?product&view`) with `preserveDrawingBuffer`, waits for the fonts and a few frames, and saves the canvas as WebP (800×1000) into `public/packshots/`. The stills are committed. They serve the shop, the bag, the checkout, the ritual rows, and the no-WebGL fallback.

## Fallbacks and accessibility

- **No WebGL2 / shader failure**: `html.nogl`; the canvas is hidden, a CSS gradient background and a DOM wordmark replace it; product pages show the stills; the opening is skipped.
- **Reduced motion**: no opening, damping disabled, shader time frozen, CSS transitions shortened.
- Every visual word drawn by the shader has a DOM equivalent (visually hidden headings, lists). Sticky sections keep focusable controls in the DOM. The bag is a native `<dialog>` (focus trap, Escape). axe-core runs in the E2E suite.

## Deployment

On push to `main`: `npm ci`, lint, typecheck, unit tests, `npm run build` with `VITE_BASE=/<repository>/`, `dist/index.html` copied to `dist/404.html` (deep links), upload and deploy to GitHub Pages.

## Product layer (three.js)

Added in December 2026 to replace the raymarched packages with real models (see `docs/PRODUCT_ASSETS.md`).

```
src/experience/products/
  assets.ts            the range: file, role → material, label spec, per slot
  loader.ts            GLTFLoader + MeshoptDecoder, bake to Float32, materials, footprint, label decal
  materials.ts         glass (clear, frosted, amber, opal), liquids, metals, soft plastics
  labels.ts            canvas labels projected with DecalGeometry
  studioEnvironment.ts softbox studio baked to a PMREM environment
  ProductLayer.ts      renderer sharing the engine's context, backdrop, slots, dissolve
scripts/build-product-models.mjs  source GLB → public/models/*.glb
lab.html, src/lab/lab.ts          model comparison lab (development only)
```

**One context, two renderers.** `new WebGLRenderer({ canvas, context: gl })`. A frame with models:

1. The shader renders the world into an sRGB render target (`SRGB8_ALPHA8`, mipmapped). Slots drawn as models are hidden in the raymarch (`bHide`), but the pool still knows their footprint (`bFoot`) for the meniscus and the contact hole. `lin = 1` converts the shader's sRGB output to linear before the write.
2. three.js draws that texture as a full-screen background quad (render order −1000), blurred from the mips when the scene asks for depth of field (`dof`).
3. three.js draws the models with the same camera as the shader (`fov = 2·atan(0.5/focal)`), the same bottle position, scale and turn (`StageState.b`). Glass uses `MeshPhysicalMaterial` transmission; liquids and pipettes are opaque materials that sample the world texture themselves (fake refraction with absorption), because three.js cannot see transmissive objects through a transmissive object.
4. `renderer.resetState()`, then the raw renderer re-binds its own VAO, program and pixel-store state (`bindState`).

`StageState.glb` (0/1, snapped) says whether a scene wants models. When the layer is not loaded, failed, or `?models=off`, the frame is the single shader pass and the shader draws its own SDF packages: the site never depends on the models.

**Loading.** The layer is imported dynamically after the opening (not during it). The hero model loads first, then the others in sequence; each is compiled (`compileAsync`) before it appears, and appears with a noise dissolve (0.9 s; instant with reduced motion or `snap`). Models and textures are disposed with the layer.

**Quality.** Transmission buffer at full resolution on the high tier, half otherwise. The adaptive render scale applies to both renderers.
