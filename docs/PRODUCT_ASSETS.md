# Product assets

The five packages of the range are real 3D models (glTF binary, CC BY 4.0), prepared by a script and dressed at runtime with the site's own materials. Licences and credits: `public/models/LICENSES.md`. Selection: `docs/ASSET_RESEARCH.md`.

## The range

| Slot | Product           | File                            | Source model (author)             | Tris  | Size   | Parts and materials                                                                                                   |
| ---- | ----------------- | ------------------------------- | --------------------------------- | ----- | ------ | --------------------------------------------------------------------------------------------------------------------- |
| 0    | Hydra Serum       | `public/models/serum.glb`       | Beauty Oil Bottle (Melina.Thadea) | 34.5k | 238 KB | clear thick glass · clear aqueous serum · glass pipette · knurled silver collar (120 ribs) · nude rubber bulb · label |
| 1    | Gentle Cleanser   | `public/models/cleanser.glb`    | Pump Bottle (nurhadimli)          | 54.5k | 321 KB | frosted glass · milky gel · brushed-aluminium pump (90 ribs) · milky dip tube · label                                 |
| 2    | Glow Concentrate  | `public/models/glow.glb`        | Bottle with dropper (1catalogue)  | 18.9k | 132 KB | amber glass · golden oil · tinted pipette · ribbed gold collar · plum lacquer bulb · light ink label                  |
| 3    | Daily Moisturizer | `public/models/moisturizer.glb` | Cosmetic Jar (obb404)             | 37.6k | 220 KB | double-wall opal glass · pearl lid · band label (cream mesh hidden: the jar is closed)                                |
| 4    | Recovery Cream    | `public/models/recovery.glb`    | Beauty Cream Tube (zainzafar)     | 35k   | 185 KB | satin rosé tube and crimp · silver cap · label printed on the body                                                    |

Total: about 1.1 MB for the five, Meshopt-compressed. The Hydra Serum model loads when the opening starts (the opening waits for it, at most 4 s), the others after it, one at a time.

## Pipeline

`node scripts/build-product-models.mjs` (sources downloaded once from Sketchfab to `.lab-cache/`, not committed).

For each model, the `MODELS` table in the script gives the source, a regular expression per part that maps source meshes to a **role** (`glass`, `liquid`, `pipette`, `collar`, `bulb`, `pump`, `dip`, `lid`, `cream`, `body`, `crimp`, `cap`, `label`), the target height and the base. The script then:

1. flattens the scene graph and bakes node transforms;
2. drops props (boxes, floors, duplicate caps, source labels: labels are drawn by the site);
3. straightens a model that leans (rotation found from the axis of the main part) and seats a floating lid on its shoulder;
4. scales to scene units and puts the base at the right offset (`BASE_OFFSET`);
5. merges each role into one mesh, simplifies to a budget of 14 000 triangles per mesh, welds, prunes;
6. writes Meshopt-compressed GLB (quantized attributes).

Materials of the source files are discarded: every role gets a material from `src/experience/products/materials.ts`, so the five products share the same physical vocabulary.

## Runtime

- `assets.ts`: the description of each product (file, role → material, hidden parts, label spec), in slot order.
- `loader.ts`: `GLTFLoader` + `MeshoptDecoder`, one fetch per file (cached); `bake()` dequantizes to Float32 and applies node matrices; materials assigned by role; the contact footprint is measured from the base vertices (the shader's milk pool uses it for the meniscus and the hole under the product); the label is projected with a decal.
- `ProductLayer.ts`: a three.js renderer sharing the engine's WebGL2 context. The raymarched world renders into an sRGB texture with the products hidden (`bHide`), three draws it as the background (with depth-of-field blur), then the models with transmission. One context, one canvas.
- `?models=off` turns the layer off (the raymarched packages are drawn instead). If the layer fails, the engine falls back to the shader packages too.

## Labels

Drawn on a canvas at load (wordmark, hairline, product name in Instrument Serif, kind, volume), projected with `DecalGeometry`. The ink is also used as an emissive map so it stays legible behind glass. No barcode, no claims, no invented certifications.

## Adding or replacing a product

1. Put the source GLB in `.lab-cache/candidates/<uid>.glb` and look at it in the lab: `npm run dev`, then `/lab.html?set=candidates&mode=clay`.
2. Add an entry to `MODELS` in `scripts/build-product-models.mjs` (part regexes, height, base) and run it.
3. Add the entry to `PRODUCT_ASSETS` in `src/experience/products/assets.ts` (materials, label).
4. Check it in the range lab (`/lab.html?set=range`), then in the scenes.
5. Add the credit to `public/models/LICENSES.md` and the README. Only CC BY or CC0 sources, or a bought licence that allows real-time distribution.
