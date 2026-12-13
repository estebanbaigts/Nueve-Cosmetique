# Art direction

**Concept: surface tension.** NUVÉ is shown as matter in a fluid state. Water is the continuous thread: every scene is the same water, varied by the matters — milk, oil, balm — and the objects and titles rise out of it, stand on it, and reflect in it. The interface is set in type on that matter, never in boxes floating above it.

The identity system (palette, typefaces, tempos) lives here. It was shown as a section of the public prototype; it has been removed from the site.

## Palette

| Token     | Hex       | Use                                                  |
| --------- | --------- | ---------------------------------------------------- |
| milk      | `#F7F3EE` | base of the fluid, page background, pool             |
| ivory     | `#EFE7DB` | warm shade of the fluid                              |
| pearl     | `#E7E3EF` | cool shade, iridescence                              |
| cream     | `#E9D7C3` | fluid veins, balm                                    |
| nude      | `#C7A08B` | dropper bulb                                         |
| silver    | `#C9CFD8` | collars, bands, caps                                 |
| blush     | `#EFC8C2` | fluid veins, Recovery Cream                          |
| ink       | `#2A2226` | type, buttons                                        |
| ink 2     | `#5E4F55` | secondary text                                       |
| light ink | `#FBF1E2` | the Glow Concentrate label; type over a dark picture |

Product tints (also the shader's `TINT[]`): Hydra Serum `#B9DCE0`, Gentle Cleanser `#DDE6EE`, Glow Concentrate `#E2B36A`, Daily Moisturizer `#EFE2CC`, Recovery Cream `#EFC2BC`.

## Type

- **Instrument Serif** (Regular and Italic, self-hosted with `@fontsource/instrument-serif`): the wordmark, the monumental titles drawn on the water, product names (on the page and on the printed labels), and, in italic, the editorial lines (the words of matter, the beats of the reveal, the signature).
- **Instrument Sans** (variable, at its natural width): text, navigation, prices, buttons, forms. No condensed setting, no width that changes on hover, no decorative capitals: small labels are set in sentence case.
- The wordmark is drawn as NUVE with the accent as a falling drop. In the opening it melts and sets; elsewhere it stands on the water.
- The two pairings were compared side by side before the change (same phrases, sizes and backgrounds): `typography.html` (development server only, not linked from the site), still in `docs/review/typography-board.png`.

## Titles on the water

The important titles (the wordmark, the four words of matter, the product name of the reveal, the collection, the product page, the conclusion) stand on the water line, and the water reflects them:

- the reflection is computed, not copied: the view ray is mirrored on the surface and meets the vertical plane of the letters, so the image is upside down and in perspective;
- the water's normals bend it, a little at the line and more further down; it softens and fades with depth (`exp(−3·depth)`), and stays below 60 % opacity;
- the letters themselves are never moved by the water and keep the antialiasing of the canvas at full screen resolution;
- the product models are reflected the same way (drawn mirrored under the surface, bent by the same normals).

Only those titles are reflected: captions, menus and commerce text stay in the DOM.

## Tempos and easing

| Name    | Curve                           | Use                                               |
| ------- | ------------------------------- | ------------------------------------------------- |
| ease    | `cubic-bezier(.22,.9,.24,1.12)` | settling with a slight overshoot                  |
| visc    | `cubic-bezier(.65,0,.2,1)`      | viscous: slow start, slow end (captions, beats)   |
| damping | `1 − e^(−3.2·dt)`               | every shader value follows the scroll, calmly     |
| type    | 0.55 s melt out, 0.9 s set      | changes of the shader type                        |
| opening | 3.3 s (see ARCHITECTURE)        | the intro, waits for the font and the serum model |

Calm by default: no permanent camera drift, no turning bottle, slow swells on the water, no blur in DOM transitions (opacity and a few pixels of movement only), a static grain under 1 % that never changes from one frame to the next. `prefers-reduced-motion` shows every scene in its final state at once.

## Scenes

The sequence is one continuous body of water. Chapter numbers, counters and the progress rail were removed: the order is carried by the picture.

| Scene      | Matter / light                                                                                                                                                                                          | Interface                                                    |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Opening    | the drop, the ripple, the wordmark setting on the water; the real Hydra Serum model stands in front of it                                                                                               | signature, two calls to action, Hydra Serum line             |
| Into water | the dropper sinks, the gaze turns down into the water                                                                                                                                                   | "Entrer / dans la matière", revealed by a slow mask          |
| Matters    | the same water, varied; each matter spreads from one point as you scroll: moving caustics → a milk cloud blooming and curling → golden oil lenses drifting and merging → a blush ribbon of balm coiling | one word on the water, one caption always in the same place  |
| Reveal     | the serum rises out of the water; macro on the collar; backlight; a drop falls                                                                                                                          | beats in italics, then the commerce strip                    |
| Collection | five packages on calm water, one mise en scène each                                                                                                                                                     | typographic menu, product info, arrows                       |
| Ritual     | the chosen products stand on the water in order of use, each with a soft halo of its tint; removed ones sink                                                                                            | intention, an ordered list (name, price, remove), total, add |
| Conclusion | the range rises from the water, the wordmark stands above it                                                                                                                                            | signature, three exits                                       |

### The ritual

Not a dashboard and not strata: an editorial column on the left (the intention as a line of italic words, an ordered list, the total, one button), and on the right the products themselves, standing on one continuous water surface in the order of use. Removing a product sinks it; restoring it brings it back to its place. Each selected product tints the water around it a little; there are no bands, plates or discs.

Each package has its own form and material, not a recoloured copy:

- Hydra Serum: clear glass dropper, engraved silver collar, nude bulb.
- Gentle Cleanser: frosted glass, milky gel, brushed-aluminium foaming pump.
- Glow Concentrate: slender amber glass, golden oil, ribbed gold collar, plum bulb, light ink label. Shown backlit, on warm amber light (the titles stay in dark ink).
- Daily Moisturizer: double-wall opal jar, pearl lid, band label. Seen from above.
- Recovery Cream: satin rosé tube standing on its silver cap, crimped end.

## Products and materials (December 2026)

The packages are real 3D models (see `PRODUCT_ASSETS.md`), all dressed by one material library so they belong to the same house.

- **Glass.** Clear (serum): thick, nearly colourless, dark edges where the wall is seen edge-on, a thin warm glow when backlit. Frosted (cleanser): rough transmission, the gel reads as a soft column. Amber (glow): absorption towards a deep brown, dark at the edges, the oil burns gold when the light is behind. Opal (jar): milky translucency with a pearly sheen.
- **Liquids.** Never a flat colour: each samples the picture behind the bottle (refraction), absorbs it by thickness, has a meniscus that catches the light, and glows from the back in backlight. Water-clear serum, milky gel, golden oil.
- **Metal.** Polished silver (serum collar, tube cap), brushed aluminium (pump), gold (glow collar), pearl metal. Collars are knurled (fine vertical ribs in the normals) so the macro shot has something to read.
- **Soft parts.** Nude rubber and plum lacquer bulbs, pearl lid, satin rosé tube.
- **Labels.** Printed directly on the glass or the tube: wordmark, hairline, product name in italic, kind, volume, in Instrument Serif. Nothing else.
- **Studio.** A softbox environment (large key, fill, top strip, thin rim) on a dark cyclorama with two black flags, so the glass has long clean highlights and dark edges, not a uniform grey reflection. The light turns with the scene (`lightA`); the rim light follows the backlight.
- **Appearance.** Models dissolve in from the base with a milky edge (noise threshold), rising out of the pool in the reveal; they never pop.
- **Depth of field.** Only in the macro of the reveal, applied to the world behind the product, never to the letters.
- **Water.** Calm: slow low swells, fine ripples faded with distance, a soft contact shadow and a thin meniscus around each product, a fresnel reflection of the backdrop. The matters are variations of the water (viscosity, tint, transparency, light), never layers stacked on it.

## Rules

- No glass panels, no card grids, no rounded "UI cards". Information sits on the matter as type, with hairlines.
- No stock photography. Every still is rendered by the site's own engine.
- No recoloured clones: five silhouettes, five glass or plastic families.
- No aimless rotation: a product turns only to show its label, its collar or its light, and stops.
- One picture per screen; the DOM never draws decoration.
- Text over the picture must stay readable: light ink over dark scenes, and the DOM text never sits over a product.
- Type is always sharp: it is composed at the resolution of the screen, whatever the resolution of the world picture.
- Fictional brand: no claims, certifications, reviews or ratings.
