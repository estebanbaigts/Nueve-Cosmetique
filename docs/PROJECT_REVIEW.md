# Project review

State of NUVÉ after the reconstruction of everything that follows the opening (2026-12-12).

## What the brief asked, and where it stands

| Requirement                                             | Status | Notes                                                                                                                     |
| ------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------- |
| Keep the opening exactly                                | Done   | Same shader functions and timeline, ported into the engine; compared side by side with the prototype at the same moments. |
| Fluid continuation (01)                                 | Done   | The camera dives into the dropper; "Entrer dans la matière" is revealed by a mask.                                        |
| Texture experience with real materials (02)             | Done   | Water, milk, oil (merging drops), balm; cursor influence; the next matter rises with a meniscus.                          |
| Monumental product reveal with camera choreography (03) | Done   | Emergence, macro on the collar, backlight, a falling drop with ripples; the commerce strip stays readable.                |
| Collection of distinct 3D objects (04)                  | Done   | Five different packages and materials, one mise en scène each; buttons, keyboard, swipe.                                  |
| Ritual (05)                                             | Done   | Four intentions, ordered strata, remove/restore, live total, add the routine in one action.                               |
| Final touch (06)                                        | Done   | Convergence, the five packages, wordmark, three exits.                                                                    |
| Remove the "Identité" section                           | Done   | Moved to `docs/ART_DIRECTION.md`.                                                                                         |
| Remove SVG bottles, blobs, glass cards                  | Done   | No card grid or glass panel remains.                                                                                      |
| Shop, product pages, persistent bag, demo checkout      | Done   | Payment simulated; no card fields; demo data labelled.                                                                    |
| Credible 3D objects, no stock photos                    | Done   | Raymarched packages; 15 stills rendered by the same engine.                                                               |
| Responsive, no-WebGL fallback, reduced motion, a11y     | Done   | Mobile compositions; fallback and reduced-motion paths tested end to end; axe in the suite.                               |
| Integrated in the real app and deployment               | Done   | The Pages workflow now builds and deploys the React app.                                                                  |

## Strengths

- One rendering path for the whole site: the opening, the scenes and the product stills share the same shader, so the light and the materials are consistent everywhere.
- The interface never covers the picture with boxes; information is set as type and hairlines.
- The commerce logic is plain TypeScript with unit tests (cart, routine, catalogue, demo order), independent of the rendering.

## Weak points

- **Performance on real devices is unmeasured.** Every check here ran in software rendering. The fragment shader is heavy (raymarching five SDFs with reflections); mid-range phones may run at a reduced resolution.
- **Shader compile time.** Linking blocks once on browsers without `KHR_parallel_shader_compile`.
- **Motion was reviewed as still frames.** Screenshots show the targets of each scene, not the transitions between them.
- The packaged forms are simplified SDFs: convincing at the sizes used, but not product-design accurate in macro.
- The backlit ("light") packshots are greyer than the art direction wants.

## Verification done

- Visual: Playwright screenshots of every scene and page at 1440×900 and 390×844; the opening compared with the prototype.
- Automated: lint, typecheck, unit tests, production build, and the Playwright suite on desktop and mobile (results in the development log).

## Next

See `ROADMAP.md`: measuring on real devices comes first.
