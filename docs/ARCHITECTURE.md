# Architecture

NUVÉ is a single-page React application. The world (water, matters, raymarched glass) comes from **one full-screen WebGL2 fragment shader**, composed with the type at screen resolution by a second pass; the five products are **real 3D models** drawn over it by a three.js layer that shares the same WebGL2 context. The DOM on top holds only typography, links, buttons and forms.

## Stack

| Layer     | Choice                                                                 |
| --------- | ---------------------------------------------------------------------- |
| UI        | React 19.3, React Router 8 (lazy routes), TypeScript 5.9 strict        |
| Build     | Vite 8; `VITE_BASE` sets the sub-path for GitHub Pages                 |
| Rendering | Raw WebGL2 shader for the world; three.js 0.187 for the product models |
| Models    | glTF binary, Meshopt-compressed (`scripts/build-product-models.mjs`)   |
| Fonts     | Instrument Serif (Regular, Italic) and Instrument Sans, self-hosted    |
| Tests     | Vitest + Testing Library (unit), Playwright + axe-core (end-to-end)    |
| Hosting   | GitHub Pages, built and deployed by `.github/workflows/pages.yml`      |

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
    gl/shaders/     common, surfaces (fluid, matters), objects (SDF packages), composite (full-resolution pass),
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
3. **The scene writes a target.** `sceneFn(target, ctx)` fills a fresh `StageState` (camera, bottles, matter weights, water clarity, lights, type, reflection) and returns the text the type layer should show.
4. **Damping.** The current state moves toward the target with `1 - exp(-dt·5)`. A few keys snap (impact ripples, the falling drop, the curtain). With reduced motion, or the `snap` test flag, the target is applied at once.
5. **Type layer.** When the requested text changes, the letters melt out (0.55 s), the canvas is redrawn at screen resolution, and they solidify (0.9 s). The canvas holds the sharp text in R and a blurred copy in G (mipmapped); at rest the composite uses the canvas coverage directly (its antialiasing), and only while melting does it threshold the blend. `TypeLayer.line` gives the water line under the glyphs for the reflection.
6. **Render.** Two passes. The world pass draws into an offscreen target at the world resolution with two outputs: the colour (mipmapped, for the depth of field) and a surface buffer (water normal or backdrop flow, reflectivity of the water, visibility of the type). The composite pass (`composite.glsl`) runs at screen resolution: it scales the world up, lays the title reflection in the water (mirrored view ray → plane of the letters → screen, bent by the normals, faded with depth), lays the mirrored models, draws the sharp letters and a static grain.
7. **Tone.** If the scene asks for light type (dark picture: oil, backlit amber), the engine adds `tone-dark` to `<html>` and the DOM chrome switches to light ink.

## The opening is preserved

`engine.introStep()` replays the prototype timeline exactly: the drop falls (0–0.75 s), the impact reveals the word (from 0.75 s), the letters melt then set (0.9–2.7 s) while the tracking opens (−0.36 → 0.02 em from 0.8 s over 1.9 s), the accent drop falls with a bounce (2.2–2.9 s), the dropper dissolves in (1.5–3.2 s), the chrome appears at 2.6 s, and the opening ends at 3.3 s. Wheel, key or touch after 600 ms skips it. With the default uniforms (camera (0,0,4), focal 2.4, no pool, slot 0) the shader's glass branch is the prototype's. The timeline waits for the display face so the word never appears in a fallback font.

## Shader structure

- `common.glsl`: uniforms, palette, the five tints (slot order), noise and fbm (octaves from the tier).
- `surfaces.glsl`: `fluid()` (prototype), the matters (`causticF` two-scale caustics of clear water, `milkVol` a milk volume integrated over several depths along the refracted ray, `oilF` metaball lenses, `balmH` the height field of a folded cream), each spreading from one source point with its weight, `word()`, composed by `wallC()`. `studio.glsl` (`poolBody`) gives each its physical behaviour: water and milk under the surface, oil lenses floating on it (magnification, edge line, crescent meniscus), the balm replacing the surface itself (opaque, lit by its own normals, satin: the water's reflection is turned down). `mW` weights them, `clar` is the clarity of the water, `halo` the tint around ritual products; the swell slows with the viscosity of the matter.
- `objects.glsl`: SDFs of the five packages (dropper, pump bottle, amber ribbed bottle, jar, tube), bottle-local transforms, `marchAll()` with bounding spheres.
- `studio.glsl`: softbox strips, milk pool (waves, rings, meniscus, contact shadows, reflections), label sampling, materials (glass, frosted, amber, opal, satin, silver, gold, pearl).
- `main.glsl`: camera, wall, water intersection, bottle hit with noise dissolve, the falling serum drop; writes colour and surface info.
- `composite.glsl`: the full-resolution composition described above.

The type is a **screen-space layer**: it is composed over the wall and over the pool, but excluded from the pool reflection (otherwise the waves tear the letters).

## Quality and performance

The program is linked asynchronously (`KHR_parallel_shader_compile`): the page stays interactive while the driver compiles, and the first frame (and the opening) waits for it. Browsers without the extension block once, after the DOM has painted.

`pickQuality()` chooses a tier from the device (save-data, memory, cores, screen). Each tier sets shader defines (fbm octaves, march steps, layers of the milk volume — 5 / 4 / 3 —, pool reflections of the bottles only on `high`) and two resolutions:

| Tier   | World (device px per CSS px) | World floor | Screen layers (type, models) | Models: transmission / mirror | Canvas MSAA         |
| ------ | ---------------------------- | ----------- | ---------------------------- | ----------------------------- | ------------------- |
| high   | 1.25                         | 0.65        | `min(devicePixelRatio, 2)`   | 0.75 / 0.5 of the screen      | yes                 |
| medium | 1.0                          | 0.6         | `min(devicePixelRatio, 2)`   | 0.5 / 0.33                    | yes                 |
| low    | 0.75                         | 0.5         | `min(devicePixelRatio, 1.5)` | 0.5 / no reflection           | only under 1.5 dppx |

The world is enlarged to the screen with a Catmull-Rom filter (five bilinear taps, `worldSharp()` in `composite.glsl`) instead of a bilinear stretch, so a world below the screen's resolution stays crisp.

`AdaptiveScale` moves along a ladder of rungs, from the least to the most visible sacrifice: (1) the product layer's transmission and mirrored passes drop by a third and the mirror is redrawn every other frame; (2) the world goes down a tenth at a time to its floor; (3) the models' reflection in the water is given up; (4) on the low tier only, the screen layers (never below 1 CSS pixel). Frames are averaged over windows of 24 (the three slowest left out, so a one-off hitch does not count). One slow window (over 18 ms) steps down; a very slow one jumps two or three rungs, so a weak device settles within about a second. Stepping up takes five fast windows (under 11 ms), one rung at a time; a rung that proved too slow is held off for about 20 s, then twice as long each time, so a device at the limit does not oscillate. The type is never lowered on the high and medium tiers. `?gl=tier:world[:screen]` forces a fixed profile (tests, packshots, low-power checks). `?fps` shows a small meter (frames per second, slowest frame, tier, rung, resolutions) to check a real device.

The world shader skips what cannot be seen: the backdrop is not computed where the water covers it entirely (it is only seen there through its reflection), and soft content uses fewer fbm octaves (`FOCT`): the reflected backdrop and the matters one less than the tier, the warp and plumes of the milk two. During the opening the full-screen type canvas is redrawn and uploaded only while the word moves.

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

**Quality.** Transmission buffer at three quarters of the screen on the high tier (the refracted label and world stay legible), half elsewhere. The models are drawn at screen resolution with the canvas MSAA (kept on dense screens, except on the low tier), their mirrored reflection at half (high) or a third of the resolution with a quarter-resolution transmission pass (off on the low tier). The raymarched reflection of packages in the pool is skipped when every visible package is a model.

**Reflection pass.** Before the main frame, `renderReflection()` draws the visible models mirrored about the water plane (`y → 2·flY − y`, clipped above the surface) into a small transparent target; the composite bends it with the water normals.
