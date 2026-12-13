# NUVÉ

_Beauty in a fluid state._

NUVÉ is a fictional skincare brand and a demo storefront, built as a liquid, scroll-driven WebGL experience. Matter, light, the five bottles and every product still are rendered in real time by one fragment shader; the interface is typography laid on that matter.

**Live:** https://estebanbaigts.github.io/Nueve-Cosmetique/

> Demo only. The brand, products and formulas are fictional. Payment is simulated: no card details are asked for and nothing is shipped.

## The experience

| Scene      | What happens                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------- |
| Opening    | A drop falls, the wordmark sets on the water and reflects in it; the Hydra Serum stands before it. |
| Into water | The dropper sinks and the gaze turns down into the water.                                          |
| Matters    | The same water, varied: clear, milky, golden oil, a ribbon of balm; it answers the cursor.         |
| Reveal     | Hydra Serum rises from the water; the camera studies it; price and button follow.                  |
| Collection | Five distinct packages on calm water, each with its own light.                                     |
| Ritual     | Choose an intention; the products stand on the water in order of use; add the routine at once.     |
| Conclusion | The range rises from the water, NUVÉ returns above it.                                             |

Plus a shop (filters, search, sort, URL state), product pages with a turnable 3D bottle, a persistent bag, and a demo checkout. French and English.

## Run it

Requires Node 22.

```bash
npm ci
npm run dev          # http://localhost:5173
npm run check        # lint, typecheck, unit tests, build
npm run test:e2e     # Playwright, desktop and mobile
```

Render the product stills again after a shader change (dev server running):

```bash
node scripts/render-packshots.mjs            # all 15
node scripts/render-packshots.mjs glow-      # one product
```

URL flags for testing: `?gl=low:0.5` forces a quality tier and the world resolution (`?gl=low:0.5:1` also the screen resolution); `&snap` disables damping so each scene shows its target state.

## Documentation

- [Architecture](docs/ARCHITECTURE.md): engine, shaders, scenes, commerce, deployment.
- [Art direction](docs/ART_DIRECTION.md): concept, palette, type, tempos, scenes.
- [Asset research](docs/ASSET_RESEARCH.md) and [Product assets](docs/PRODUCT_ASSETS.md): how the 3D packages were chosen and prepared.
- [Storyboard](docs/STORYBOARD.md) (French): the audit and plan of the reconstruction.
- [Development log](docs/DEVELOPMENT_LOG.md), [Bugs and fixes](docs/BUGS_AND_FIXES.md), [Known limitations](docs/KNOWN_LIMITATIONS.md), [Project review](docs/PROJECT_REVIEW.md), [Roadmap](docs/ROADMAP.md).
- [Prototype](prototypes/direction-preview/index.html): the standalone preview the opening was approved on.

## Credits

Typefaces: Instrument Serif and Instrument Sans (Instrument, SIL OFL), self-hosted through Fontsource. No photography.

Product models (CC BY 4.0, modified): Beauty Oil Bottle by Melina.Thadea, Pump Bottle by nurhadimli, Bottle with dropper by 1catalogue, Cosmetic Jar by obb404, Beauty Cream Tube by zainzafar, all from Sketchfab. Details and links: [public/models/LICENSES.md](public/models/LICENSES.md).
