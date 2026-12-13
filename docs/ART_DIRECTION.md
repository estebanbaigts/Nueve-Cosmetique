# Art direction

**Concept: surface tension.** NUVÉ is shown as matter in a fluid state. Every scene is one continuous material — milk, water, oil, balm — and the objects rise out of it, sit on it, and reflect in it. The interface is set in type on that matter, never in boxes floating above it.

The identity system (palette, typefaces, tempos) lives here. It was shown as a section of the public prototype; it has been removed from the site.

## Palette

| Token     | Hex       | Use                                          |
| --------- | --------- | -------------------------------------------- |
| milk      | `#F7F3EE` | base of the fluid, page background, pool     |
| ivory     | `#EFE7DB` | warm shade of the fluid                      |
| pearl     | `#E7E3EF` | cool shade, iridescence                      |
| cream     | `#E9D7C3` | fluid veins, balm                            |
| nude      | `#C7A08B` | dropper bulb                                 |
| silver    | `#C9CFD8` | collars, bands, caps                         |
| blush     | `#EFC8C2` | fluid veins, Recovery Cream                  |
| ink       | `#2A2226` | type, buttons                                |
| ink 2     | `#5E4F55` | secondary text                               |
| light ink | `#FBF1E2` | type over dark pictures (oil, backlit amber) |

Product tints (also the shader's `TINT[]`): Hydra Serum `#B9DCE0`, Gentle Cleanser `#DDE6EE`, Glow Concentrate `#E2B36A`, Daily Moisturizer `#EFE2CC`, Recovery Cream `#EFC2BC`.

## Type

- **Aalto Display** (iFrame Type, commercial): requested display face for the wordmark, titles and the printed labels. Used only when a licensed file is in `public/fonts/aalto-display.woff2`; it is not in the repository.
- **Fraunces** (variable; `SOFT 100`, `WONK 0`, weight 300): fallback display face, and always the italic (the words of matter, the product names on labels, taglines), since Aalto has no italic. Self-hosted with the SOFT and WONK axes.
- **Instrument Sans** (variable width, set at 92 %; 85–88 % on buttons and links, widening to 100 % on hover): text and interface.
- The wordmark is drawn as NUVE with the accent as a falling drop. In the shader it melts, sets, and carries a lacquer relief.

## Tempos and easing

| Name    | Curve                           | Use                                     |
| ------- | ------------------------------- | --------------------------------------- |
| ease    | `cubic-bezier(.22,.9,.24,1.12)` | settling with a slight overshoot        |
| visc    | `cubic-bezier(.65,0,.2,1)`      | viscous: slow start, slow end           |
| damping | `1 − e^(−5·dt)`                 | every shader value follows the scroll   |
| type    | 0.45 s melt out, 0.7 s set      | changes of the shader type              |
| opening | 3.3 s (see ARCHITECTURE)        | the intro, unchanged from the prototype |

## Scenes

| #   | Scene       | Matter / light                                                              | Interface                                         |
| --- | ----------- | --------------------------------------------------------------------------- | ------------------------------------------------- |
| 00  | Opening     | pearly milk fluid, drop, ripple, melting wordmark, glass dropper            | signature, two calls to action, Hydra Serum line  |
| 01  | Dive        | the camera enters the dropper: label, meniscus, bubbles                     | "Entrer / dans la matière", revealed by a mask    |
| 02  | Matter      | water caustics → milk plumes → amber oil drops → blush balm                 | one caption per matter, alternating corners       |
| 03  | Reveal      | the serum rises from the pool; macro on the collar; backlight; a drop falls | beats in italics, a commerce strip always visible |
| 04  | Collection  | five packages on the milk pool, one mise en scène each                      | typographic menu, product info, arrows            |
| 05  | Ritual      | liquid strata, one per product, first applied at the bottom                 | each stratum is the row that controls it          |
| 06  | Final touch | the tints spiral into milk; the five packages rise in an arc                | wordmark, signature, three exits                  |

Each package has its own form and material, not a recoloured copy:

- Hydra Serum: clear glass dropper, engraved silver collar, nude bulb.
- Gentle Cleanser: frosted glass, milky gel, brushed-aluminium foaming pump.
- Glow Concentrate: slender amber glass, golden oil, ribbed gold collar, plum bulb, light ink label. Shown backlit and dark.
- Daily Moisturizer: double-wall opal jar, pearl lid, band label. Seen from above.
- Recovery Cream: satin rosé tube standing on its silver cap, crimped end.

## Products and materials (December 2026)

The packages are real 3D models (see `PRODUCT_ASSETS.md`), all dressed by one material library so they belong to the same house.

- **Glass.** Clear (serum): thick, nearly colourless, dark edges where the wall is seen edge-on, a thin warm glow when backlit. Frosted (cleanser): rough transmission, the gel reads as a soft column. Amber (glow): absorption towards a deep brown, dark at the edges, the oil burns gold when the light is behind. Opal (jar): milky translucency with a pearly sheen.
- **Liquids.** Never a flat colour: each samples the picture behind the bottle (refraction), absorbs it by thickness, has a meniscus that catches the light, and glows from the back in backlight. Water-clear serum, milky gel, golden oil.
- **Metal.** Polished silver (serum collar, tube cap), brushed aluminium (pump), gold (glow collar), pearl metal. Collars are knurled (fine vertical ribs in the normals) so the macro shot has something to read.
- **Soft parts.** Nude rubber and plum lacquer bulbs, pearl lid, satin rosé tube.
- **Labels.** Printed directly on the glass or the tube: wordmark, hairline, product name in italic, kind in small caps, volume. Nothing else.
- **Studio.** A softbox environment (large key, fill, top strip, thin rim) on a dark cyclorama with two black flags, so the glass has long clean highlights and dark edges, not a uniform grey reflection. The light turns with the scene (`lightA`); the rim light follows the backlight.
- **Appearance.** Models dissolve in from the base with a milky edge (noise threshold), rising out of the pool in the reveal; they never pop.
- **Depth of field.** Only in macro and family shots, applied to the world behind the product.

## Rules

- No glass panels, no card grids, no rounded "UI cards". Information sits on the matter as type, with hairlines.
- No stock photography. Every still is rendered by the site's own engine.
- No recoloured clones: five silhouettes, five glass or plastic families.
- No aimless rotation: a product turns only to show its label, its collar or its light, and stops.
- One picture per screen; the DOM never draws decoration.
- Text over the picture must stay readable: a light gradient under the commerce strip, light ink over dark scenes.
- Fictional brand: no claims, certifications, reviews or ratings.
