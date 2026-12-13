# Product models — provenance and licences

The five package models in this folder are derived from third-party models
published on Sketchfab under **Creative Commons Attribution 4.0**
(https://creativecommons.org/licenses/by/4.0/), which allows commercial use
and modification with attribution.

| File              | Product          | Source model        | Author        | Source URL                                                                                  |
| ----------------- | ---------------- | ------------------- | ------------- | ------------------------------------------------------------------------------------------- |
| `serum.glb`       | Hydra Serum      | Beauty Oil Bottle   | Melina.Thadea | https://sketchfab.com/3d-models/beauty-oil-bottle-262491a7d9e545a28e587865a5c5b12f           |
| `cleanser.glb`    | Gentle Cleanser  | Pump Bottle         | nurhadimli    | https://sketchfab.com/3d-models/pump-bottle-3fe29274b22048858afc7e7758f1c572                 |
| `glow.glb`        | Glow Concentrate | Bottle with dropper | 1catalogue    | https://sketchfab.com/3d-models/bottle-with-dropper-5a8437f66cb6495fa8a75473823c8d01         |
| `moisturizer.glb` | Daily Moisturizer| Cosmetic Jar        | obb404        | https://sketchfab.com/3d-models/cosmetic-jar-e9e725d98d104b3397e80f290b25eb34                |
| `recovery.glb`    | Recovery Cream   | Beauty Cream Tube   | zainzafar     | https://sketchfab.com/3d-models/beauty-cream-tube-4066cb4391794554adba4fc21c5287ad           |

## Changes made (CC BY 4.0 §3(a)(1)(B))

Produced by `scripts/build-product-models.mjs`:

- removed props that are not the product (floors, packaging boxes, the
  authors' printed labels, the cleanser's overcap);
- baked node transforms; parts renamed by role (glass, liquid, collar, bulb,
  pipette, pump, lid, cap, …); original materials, textures and UVs removed;
- Cosmetic Jar: straightened (the source leans by about 5°) and its lid
  lowered onto the jar shoulder;
- uniform rescale to the scene units; heavy parts simplified (meshoptimizer);
  quantized and compressed with `EXT_meshopt_compression`.

Materials, labels and branding (NUVÉ, a fictional brand) are applied at
runtime by `src/experience/products/` and are not part of the source models.
The authors do not endorse NUVÉ or this site.
