# Asset research — 3D packaging models

December 2026. Goal: replace the raymarched (SDF) packages with real, professionally modelled packaging, under licences compatible with commercial use.

## Method

1. **Search.** Sketchfab's API (downloadable models only), 15 queries: serum bottle, dropper bottle, glass dropper, serum dropper glass, cosmetic pump bottle, pump dispenser bottle, airless pump, lotion bottle, frosted glass cosmetic bottle, cosmetic cream jar, cosmetic tube, skincare bottle, skincare packaging, cosmetic packaging, perfume bottle. About 140 distinct models came back.
2. **First filter** (from metadata and thumbnails): the right product type, a licence that allows commercial use, no real brand (Chanel, Garnier, Dettol, POND'S, Curél, Andalou… excluded: trademarks), no AI-generated single-shell meshes, no 1M+ triangle scans. 38 kept.
3. **Download and inspect** 23 of them as GLB: mesh list, materials, separated parts, triangle counts, UVs, textures (`glbinfo` script, results below).
4. **Side-by-side render** of 21 candidates in the model lab (`lab.html`, development only): same camera, same studio environment, same key light and shadow, same resolution, every model scaled to the same height. Two passes: materials as shipped (`?mode=raw`) and one neutral clay material (`?mode=clay`) to judge the geometry, the normals and the proportions alone.

![Candidates, materials as shipped](research/candidates-raw.jpg)
![Candidates, clay](research/candidates-clay.jpg)

## Sources not used

| Source                            | Why                                                                                                                                                                                                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CGTrader                          | Reachable, but the good cosmetic models are paid, and most free ones carry a royalty-free licence that forbids redistributing the file. A website serves the GLB to every visitor, so that counts as redistribution. Not pursued without a purchase decision. |
| TurboSquid                        | Same: paid, and the standard licence restricts real-time distribution of the file.                                                                                                                                                                            |
| Fab                               | Paid or "Standard licence" assets, same redistribution question; no API access from this environment.                                                                                                                                                         |
| BlenderKit                        | Free assets are mostly limited to Blender, and the licence covers renders, not shipping the mesh in a web page.                                                                                                                                               |
| Poly Haven                        | CC0 HDRIs are ideal, but the download host (dl.polyhaven.org) was not reachable from this environment. The studio lighting is a hand-built softbox environment instead (see ART_DIRECTION.md), which also gives more control over the highlights on glass.    |
| Sketchfab "Free Standard" licence | Allows commercial use but not redistributing the asset "as is". Excluded for the same reason as above: only CC BY or CC0.                                                                                                                                     |

## Candidates compared

Tris = triangles after removing props. Every model listed is **CC BY 4.0** (commercial use allowed, attribution required) unless stated.

| Model (author)                              | Type      | Tris | Parts                                                          | Textures / UV       | Notes                                                                                                | Verdict               |
| ------------------------------------------- | --------- | ---- | -------------------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------- | --------------------- |
| Beauty Oil Bottle (Melina.Thadea)           | dropper   | 35k  | glass, liquid, metal collar, bulb, glass pipette, label, floor | none / UV           | Clean Boston round, separate liquid and pipette, 1.4 MB                                              | **Hydra Serum**       |
| Bottle with dropper (1catalogue)            | dropper   | 19k  | glass, liquid, collar, bulb, glass pipette                     | none / no UV        | Slender cylinder, ribbed collar, very light (0.6 MB)                                                 | **Glow Concentrate**  |
| Treatment serum dropper (Ideekay_012)       | dropper   | 221k | glass ×3, rubber ×2, label                                     | none / UV           | Good shape, heavy, glass parts duplicated                                                            | runner-up             |
| Oil serum dropper (raccoons1321)            | dropper   | 330k | bottle ×2, liquid, label, cap ×3                               | none / UV           | Cap far too dense (230k for the cap)                                                                 | rejected (weight)     |
| Serum bottle (romanoban)                    | dropper   | 164k | label, glass, one fused dropper assembly                       | 5 PNG / UV          | Best knurled collar, but no liquid and the dropper is one mesh                                       | rejected (parts)      |
| Cosmetic Dropper Bottle (Wendy.H.L)         | dropper   | 148k | bottle, label, contents, cap, pipette                          | 1 PNG / UV          | Pipette modelled lying beside the bottle                                                             | rejected (pose)       |
| Dropper bottle, perfect UV (cgighost007)    | dropper   | 15k  | glass, dropper                                                 | none / UV           | Opaque, no liquid                                                                                    | rejected              |
| Serum bottle (Cuber_3D)                     | dropper   | 43k  | glass, cap, pipette                                            | none / UV           | Squat proportions                                                                                    | rejected              |
| Serum (Cuber_3D)                            | dropper   | 44k  | opaque body, cap, bulb                                         | none / UV           | Opaque white plastic                                                                                 | rejected              |
| Vitamin C Serum Bottle (Tesnime Ben Salah)  | dropper   | 531k | 10 fragments of one shell                                      | baked colour / UV   | AI-generated shell, no parts                                                                         | rejected              |
| Pump Bottle (nurhadimli)                    | foam pump | 131k | body, liquid, pump head ×2, dip tube, overcap, label, box      | 1 PNG / UV          | Foamer pump (fits a gel that turns to foam), separate liquid                                         | **Gentle Cleanser**   |
| cosmetic bottle with pump (sadiyarafiq2024) | pump      | 35k  | 2 fused meshes                                                 | none / no UV        | Nice Boston pump, but body and pump fused                                                            | rejected (parts)      |
| moisturizing lotion bottle (aegraphy)       | pump      | 36k  | one mesh                                                       | 3 PNG (brand label) | Printed label baked into the texture                                                                 | rejected              |
| Sanitizer / lotion bottles (Octaclee)       | set       | 317k | several bottles                                                | none                | Heavy, generic                                                                                       | rejected              |
| Cosmetic Jar (obb404)                       | jar       | 73k  | lid, cream, double-wall jar, label                             | none / no UV        | Thick double wall (luxury jar), closed form; leans ~5° and the lid floats: fixed in the build script | **Daily Moisturizer** |
| Cosmetic Cream Jar (Wendy.H.L)              | jar       | 100k | jar, cream, lid                                                | none / UV           | Lid modelled open beside the jar                                                                     | runner-up             |
| Simple skincare cream jar (kasihduamonika)  | jar       | 38k  | jar, lid, cream                                                | none / UV           | Thin single wall, open lid                                                                           | rejected              |
| Aluminium jar (A small 3d creator)          | jar       | 15k  | 2                                                              | none / UV           | Apothecary shape, not skincare                                                                       | rejected              |
| Beauty Cream Tube (zainzafar)               | tube      | 40k  | body, crimp, cap ×2, box                                       | none / UV           | Classic tube standing on its flip cap, separate crimp                                                | **Recovery Cream**    |
| Cosmetic Tube 1 (Iron_bound)                | tube      | 116k | cap ×2, body                                                   | none                | Pointed tube, good but less classic                                                                  | runner-up             |
| Cosmetic tube (Jozsef Hocza)                | tube      | 199k | two tubes with printed brand art                               | 1 PNG               | Leaning pair, third-party artwork                                                                    | rejected              |
| Cream Tube (nurhadimli)                     | tube      | 105k | tube, box, cap, duplicates                                     | 2 PNG               | Cone shape, scene props                                                                              | rejected              |

## Why these five

- **One family, five characters.** Two droppers that read differently (a round thick-glass Boston bottle and a slender apothecary cylinder), a tall foaming pump, a wide double-wall jar, a soft tube. Five silhouettes that cannot be confused, even as shadows.
- **Separate parts.** Glass, liquid, collar, bulb, pipette, pump, lid and cap are distinct meshes in the chosen files, so each gets its own material (and the liquid can be a liquid).
- **Weight.** 19k–131k triangles at the source, 1.1 MB for the five once prepared.
- **Quality first.** The runner-ups were not rejected for being hard to integrate: the jar that was chosen needed the most work (straightening, seating the lid), because its double wall is the most credible luxury jar of the set.
- **Licence.** All CC BY 4.0. Credits are in `public/models/LICENSES.md`, next to the files, and in the site credits.

## What a custom Blender model would add

None of the free models has a modelled _guilloché_ collar or a ribbed pump ring: these are added in the material (normal perturbation, see ART_DIRECTION.md). If the brand needs exact product-design packages (precise volumes, threads, a specific shoulder), the next step is modelling them in Blender from the same part list; the pipeline (`scripts/build-product-models.mjs`) would take them unchanged.

## Typography

- **Aalto Display** (iFrame Type), requested as the display face, is a commercial font (sold on Gumroad by iFrame Type; a "personal use" copy also circulates on free-font sites, which does not allow use on a public commercial site). It is **not** included in the repository. The site is wired for it: place a licensed web file at `public/fonts/aalto-display.woff2` and rebuild, and it becomes the display face (wordmark, titles, printed labels). Without it, Fraunces is used.
- Aalto Display has no italic: italic display lines (taglines, product names on the labels) stay in Fraunces italic, rather than a slanted imitation.
- Fraunces and Instrument Sans: SIL Open Font License, self-hosted through Fontsource.
