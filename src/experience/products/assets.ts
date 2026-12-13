import type { ProductId } from '../../data/products';
import type { LabelSpec } from './labels';
import { glass, liquid, metal, soft, type WorldUniforms } from './materials';
import type { Material } from 'three';

/**
 * The five NUVÉ packages: where each model comes from, and how it is dressed.
 *
 * Geometry comes from third-party models (CC BY 4.0, credited below and in
 * public/models/LICENSES.md), prepared by scripts/build-product-models.mjs:
 * parts are named by role and the model stands in the same local frame as
 * the former shader packages (base at y = -base, height in scene units).
 * Materials and labels are NUVÉ's own and are applied at runtime.
 */
export interface ModelCredit {
  name: string;
  author: string;
  url: string;
  license: 'CC BY 4.0';
}

export type PartRole =
  | 'glass'
  | 'liquid'
  | 'pipette'
  | 'collar'
  | 'bulb'
  | 'pump'
  | 'dip'
  | 'lid'
  | 'cream'
  | 'body'
  | 'crimp'
  | 'cap';

export interface ProductAsset {
  product: ProductId;
  slot: number;
  file: string;
  /** Height of the model in scene units (lab framing). */
  height: number;
  model: ModelCredit;
  /** Parts kept in the file but not shown (the cream inside the closed jar). */
  hidden?: PartRole[];
  /** Part that receives the label (projected from the front). */
  printOn: PartRole;
  label: LabelSpec;
  materials: (world: WorldUniforms) => Partial<Record<PartRole, Material>>;
}

const CC = 'CC BY 4.0' as const;

export const PRODUCT_ASSETS: readonly ProductAsset[] = [
  {
    product: 'serum',
    slot: 0,
    file: 'models/serum.glb',
    height: 1.5,
    model: {
      name: 'Beauty Oil Bottle',
      author: 'Melina.Thadea',
      url: 'https://sketchfab.com/3d-models/beauty-oil-bottle-262491a7d9e545a28e587865a5c5b12f',
      license: CC,
    },
    printOn: 'glass',
    label: { y: -0.3, width: 0.4, height: 0.46, ink: '#2a2226', opacity: 0.9 },
    materials: (w) => ({
      glass: glass('clear', w),
      liquid: liquid('water', w, '#b9dce0'),
      pipette: liquid('innerGlass', w),
      collar: metal('silver', 120),
      bulb: soft('nudeRubber'),
    }),
  },
  {
    product: 'cleanser',
    slot: 1,
    file: 'models/cleanser.glb',
    height: 1.52,
    model: {
      name: 'Pump Bottle',
      author: 'nurhadimli',
      url: 'https://sketchfab.com/3d-models/pump-bottle-3fe29274b22048858afc7e7758f1c572',
      license: CC,
    },
    printOn: 'glass',
    label: { y: -0.22, width: 0.34, height: 0.5, ink: '#2a2226', opacity: 0.88 },
    materials: (w) => ({
      glass: glass('frosted', w),
      liquid: liquid('gel', w, '#dde6ee'),
      // ribbed collar ring only: the stem and the actuator stay smooth
      pump: metal('brushed', 90, 0.215),
      dip: soft('milkPlastic'),
    }),
  },
  {
    product: 'glow',
    slot: 2,
    file: 'models/glow.glb',
    height: 1.5,
    model: {
      name: 'Bottle with dropper',
      author: '1catalogue',
      url: 'https://sketchfab.com/3d-models/bottle-with-dropper-5a8437f66cb6495fa8a75473823c8d01',
      license: CC,
    },
    printOn: 'glass',
    label: { y: -0.28, width: 0.34, height: 0.46, ink: '#fff6e8', opacity: 1, glow: 0.8 },
    materials: (w) => ({
      glass: glass('amber', w),
      liquid: liquid('oil', w, '#e2b36a'),
      pipette: liquid('innerGlass', w, '#f3d9b0'),
      collar: metal('gold', 120),
      bulb: soft('plumLacquer'),
    }),
  },
  {
    product: 'moisturizer',
    slot: 3,
    file: 'models/moisturizer.glb',
    height: 0.74,
    model: {
      name: 'Cosmetic Jar',
      author: 'obb404',
      url: 'https://sketchfab.com/3d-models/cosmetic-jar-e9e725d98d104b3397e80f290b25eb34',
      license: CC,
    },
    hidden: ['cream'],
    printOn: 'glass',
    label: { y: -0.42, width: 0.6, height: 0.16, ink: '#2a2226', opacity: 0.85, layout: 'band' },
    materials: () => ({
      glass: glass('opal'),
      lid: soft('pearl'),
    }),
  },
  {
    product: 'recovery',
    slot: 4,
    file: 'models/recovery.glb',
    height: 1.34,
    model: {
      name: 'Beauty Cream Tube',
      author: 'zainzafar',
      url: 'https://sketchfab.com/3d-models/beauty-cream-tube-4066cb4391794554adba4fc21c5287ad',
      license: CC,
    },
    printOn: 'body',
    label: { y: 0.12, width: 0.4, height: 0.56, ink: '#3a2a2e', opacity: 0.92 },
    materials: () => ({
      body: soft('satinTube', '#efcdc6'),
      crimp: soft('satinTube', '#efcdc6'),
      cap: metal('silver'),
    }),
  },
];

export const ASSET_BY_SLOT = new Map(PRODUCT_ASSETS.map((a) => [a.slot, a]));
