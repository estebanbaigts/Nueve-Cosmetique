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

## Titles on the water, and when not

The reflection under a title is NUVÉ's signature, so it is used where it tells something, not on every title (December 2026 finishing pass):

| Scene                | Reflection        | Why                                                                                         |
| -------------------- | ----------------- | ------------------------------------------------------------------------------------------- |
| Opening (wordmark)   | full              | the signature: the name sets on the water                                                   |
| Water ("fluide")     | full              | the one matter that is a true mirror                                                        |
| Oil ("soyeux")       | soft (0.55), warm | a glossy surface; the reflection is drawn out and tinted by the oil                         |
| Reveal (Hydra Serum) | soft (0.7)        | the serum is water                                                                          |
| Product page         | soft (0.55)       | the product stands on the same water                                                        |
| Milk, balm           | none              | seen from above / a matte cream: nothing mirrors                                            |
| Collection, finale   | none              | the name is set on the page beside the product; the finale reflects the range, not the name |

How a reflection is drawn:

- it is computed, not copied: the view ray is mirrored on the surface and meets the vertical plane of the letters, so the image is upside down and in perspective;
- it is never a clean mirror: drawn out downward (×1.2, as on rippled water), broken sideways by the water normals (more with depth), soft from the line itself and softer further down, partly erased where the surface tilts away, under 45 % opacity and fading with `exp(−4·depth)`;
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

The sequence is one continuous body of water. Chapter numbers, counters and the progress rail were removed: the order is carried by the picture. Each scene has its own camera, light and place for the type, so it can be recognised without reading its title.

| Scene      | Matter / light / framing                                                                                                                                                          | Type                                                          |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Opening    | the drop, the ripple, the wordmark setting on the water; the real Hydra Serum model stands in front of it                                                                         | wordmark, reflected; signature, two calls to action           |
| Into water | the dropper sinks, the gaze lowers to grazing over the water                                                                                                                      | "Entrer / dans la matière", revealed by a slow mask           |
| Water      | grazing view, horizon high; transparent, depth that cools with distance, fine crossing ripples, calm two-scale caustics                                                           | the word at left, on the water, reflected                     |
| Milk       | the gaze goes down into the glass; milk diffusing as a **volume** (several depths, lit tops, cool shaded depths, tendrils at the front) in cooler, darker water                   | the word high at right, no reflection                         |
| Oil        | very close to a deep amber body; floating lenses that magnify and focus the light, a dark line inside the edge, a crescent of meniscus on the lit side; viscous (the swell slows) | a small word in light ink, low and centred, a warm reflection |
| Balm       | raking light over an **opaque, folded cream**: a height field with lit crests, shaded folds and a satin sheen; the surface hardly moves                                           | the word at top left in a warm dark ink, no reflection        |
| Reveal     | the serum rises; macro on the collar; backlight (the room darkens behind it); a drop falls; the last shot leaves it right of centre                                               | beats in italics, then the name at left on the water          |
| Collection | one campaign picture per product (below); the range stands behind it in the depth                                                                                                 | menu, name, product line, price and action in one left column |
| Ritual     | the chosen products, larger and staggered in depth, in order of use, under a raking light; removed ones sink                                                                      | intention, ordered list, total, add                           |
| Conclusion | the range rises from the water in a warmer, lower light                                                                                                                           | wordmark (not reflected), signature, three exits              |

### The collection

Not a carousel with a title behind the product. The left of the frame is the page (menu, the product's name, what it is, its price, the action); the right is a picture, different for each product:

- Hydra Serum: eye level, three quarters, clear and calm.
- Gentle Cleanser: low angle, the tall pump against the light, its reflection long in the water.
- Glow Concentrate: closer, backlit, the room darker behind the amber.
- Daily Moisturizer: from above, a portrait (the others leave the water).
- Recovery Cream: close and frontal, the satin of the tube.

The four others stand behind the selected product, smaller, receding toward the page side, so each picture is also a view of the family. Changing product moves the camera and the light; the selected package sends a ripple across the water.

### The ritual

Not a dashboard and not strata: an editorial column on the left (the intention as a line of italic words, an ordered list, the total, one button), and on the right the products themselves, standing on one continuous water surface in the order of use. They are composed as a still life (every other one a step back, a raking light that lays their shade and their tint on the water), not lined up on a shelf. Removing a product sinks it; restoring it brings it back to its place. Each selected product tints the water around it a little; there are no bands, plates or discs.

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
- **Metal.** Polished silver under a thin lacquer (serum collar, tube cap: crisp lines and a second, sharper reflection), brushed aluminium (pump: rougher, lighter, fine circular grooves around the axis spread each highlight into a band, fading before they get finer than a pixel), polished warm gold (glow collar). Collars are knurled (fine vertical ribs in the normals) so the macro shot has something to read.
- **Glass dispersion.** A trace of dispersion on the clear and amber glass: colour fringes only at the shoulders and the base.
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
