# Known limitations

## Verification environment

- **No GPU in the development container.** Chromium renders WebGL with SwiftShader (software, about 1–2 frames per second at 1440×900). The review screenshots of December 2026 (`docs/review/`) were taken at the automatic quality, with motion: a development-only virtual clock (`__nuve.manual(true)`, `__nuve.advance(s)`) steps the simulation at 60 Hz and draws one frame, so captures show the real damping and the transitions, not only the target states. Low-power behaviour was checked with `?gl=low:0.5`. **Frame rate and frame time on real GPUs (desktop, integrated, phones) have not been measured.** The tiers and the adaptive resolution are designed for them but untested.
- Temporal stability was measured in software only: the mean difference between two consecutive 60 Hz frames at rest went from about 1.5/255 (11–14 % of pixels changing, caused by the animated grain) to under 0.03/255 (0–0.04 %).
- The E2E suite also runs in software rendering (`?gl=low:0.25:0.5`). SwiftShader has no parallel shader compile, so each page blocks for about 20 s while the shader links; the tests wait for `html.gl-ready`. On browsers without the extension, real visitors also see one blocking compile (its length on real GPUs was not measured).

- **December 2026 finishing pass (still no GPU).** A real hardware test was attempted: the container has no GPU (no `/dev/dri`, no vendor driver) and no computer of the owner was connected to the session, so Chromium could only use SwiftShader again. **Nothing in this pass was measured on a GPU**: not the renderer string, not the frame time at rest or in transitions, not long-scroll stability, not a high-density screen or a phone. The tier table and the adaptive loop are reasoned, not measured.
- Relative cost in SwiftShader (1440×900, world fixed at 1 px per CSS px, one drawn frame, median of four; milliseconds of the software rasteriser, **not** GPU frame times): water 316 → 353, milk 369 → 655, oil 387 → 693, balm 357 → 401, reveal 455 → 551, collection 619 → 655, ritual 522 → 671, finale 582 → 649. The milk and the oil are the most expensive scenes now: they fill the whole frame with water (no sky), and the milk integrates a volume (5 / 4 / 3 layers by tier, measured with 6). On a real device the adaptive loop lowers the world resolution of those scenes first; the type stays at full resolution.
- What to measure first on real hardware: `chrome://gpu` renderer string, then for each scene `__nuve.resolution()` (development build) after 10 s at rest, and the frame time during the matter transitions on an integrated GPU (MacBook Air class) and a mid-range phone.

## Rendering

- The world (water, matters, raymarched glass) is one fragment shader rendered at an adaptive resolution (1.25 device pixels per CSS pixel on the high tier, 1.0 on medium, 0.75 on low; floors 0.65 / 0.6 / 0.5), then enlarged with a Catmull-Rom filter and composed at screen resolution. On weak GPUs the water and the matters can still look soft at the floor; the type and the models stay sharp. Only the low tier may lower the screen layers (never below 1 CSS pixel unless forced).
- The milk volume is a few layers, not a true volumetric integration: seen at a grazing angle the layers could separate; the scene keeps a view from above for that reason.
- The balm is a height field shaded on the water plane: it has no silhouette against the sky (the camera never shows its horizon).
- The title reflection assumes a flat surface for its geometry and a gentle bend from the water normals: it is a credible approximation, not a ray-traced reflection. Very large ripples (the opening drop) bend it less than they would bend a real reflection.
- The reflection of the models is drawn at half (high) or a third (medium) of the resolution and is off on the low tier.
- **Fluidity pass (December 2026, still no GPU).** Relative SwiftShader cost at 1440×900, world fixed at 1 px per CSS px (ms of the software rasteriser, not GPU times), before → after: opening 437 → 396, water 351 → 283, milk 601 → 452, oil 632 → 485, balm 396 → 311, reveal 542 → 473, collection 656 → 621, ritual 672 → 613, finale 650 → 601. On top of that, the starting world resolution is lower (1.25 instead of 1.5 on high: 31 % fewer world pixels; 1.0 instead of 1.25 on medium: 36 % fewer), and the adaptive loop reacts within about a second instead of 10–25 s. The real frame rate is not known: open the site with `?fps` on the target devices to read it.
- Frame cost was compared in software rendering only: the December 2026 lightening (world resolution, adaptive budget of 18 ms, half-resolution transmission, cheaper reflections, no MSAA on dense screens) cut the cost of a frame by 20–28 % per scene there. The gain on a real GPU was not measured.
- The brushed aluminium grooves are a normal pattern on the model's height (no UVs, no anisotropy); they fade out before they get finer than a pixel, where the roughness alone carries the brushed look.
- Liquid fill levels come from the source models and were not re-modelled.
- The products are real models, but from free CC BY sources (see `docs/ASSET_RESEARCH.md`): no threads, no exact volumes, and the knurled collars and pump ribs are a normal-map effect in the material, not geometry. Exact product design would need custom modelling.
- Liquids inside glass are faked: they sample the world picture behind the bottle, not the glass in front of them, so a liquid seen through two layers of glass does not show the second refraction.
- When the product layer is off (`?models=off`, load failure, no WebGL2), the older raymarched packages are drawn instead; they are approximations (simple SDF unions).
- The product models add about 1.1 MB (GLB) and the three.js chunk. The Hydra Serum model is loaded first, when the opening starts, and the opening waits for it (at most 4 s) so its dropper is the real model; on a slower connection the raymarched dropper stands in and dissolves into the model once it arrives. The other four load one after the other.
- Product frame time on real GPUs (two renderers, transmission) has not been measured.
- The type layer is a canvas at the resolution of the screen (not of the world). While the letters melt they are thresholded and lose some antialiasing for a fraction of a second.
- The packshots are rendered at 800×1000 and compressed to WebP (quality 0.9). They are regenerated by hand (`scripts/render-packshots.mjs`) when the shader changes. They were regenerated for the December 2026 rework (labels in Instrument Serif).

## Typography

- Instrument Serif has a single weight (Regular, with its Italic). Hierarchy comes from size and italic only.
- Aalto Display is no longer wired: the site uses Instrument Serif everywhere. Fraunces remains a development dependency of the lab pages and the typography comparison board only.

## Commerce

- Demo only: no payment, no order is sent anywhere, no stock, no accounts, no emails.
- Prices are fixed in euros; the English site shows euros too.
- The demo order lives in `sessionStorage`: the confirmation page shows a generic thank-you if it is opened in another tab.

## Hosting

- GitHub Pages has no server-side rewrites. Deep links are served by `404.html` (a copy of the app shell): they work, but the HTTP status of a deep link is 404.
- The `/studio` route used to render the stills exists only in development builds.

## Accessibility

- The scenes are visual. Each word drawn by the shader has a DOM equivalent, but the motion itself has no text description beyond the captions and beats.
- Colour contrast over the moving picture is not checked automatically (axe's `color-contrast` rule is disabled in the E2E suite: it cannot read pixels of a WebGL canvas). It was checked by eye on the screenshots.
