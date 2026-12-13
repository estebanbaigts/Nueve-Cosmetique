import { BY_SLOT, type Product } from '../../data/products';
import type { Locale } from '../../i18n/locales';
import { HERO_WORDMARK, type SceneFn } from '../engine';
import {
  BASE_OFFSET,
  clamp01,
  FLOOR_Y,
  hexToVec3,
  INK,
  keyframes,
  mix,
  seatedY,
  seg,
  type StageState,
  type TypeSpec,
  type Vec3,
} from '../stage/stage';

/**
 * Every scene of the site as a function of its scroll progress. Positions are
 * world units; the opening keeps the prototype's screen values × 1.6667
 * (camera at z = 4, focal 2.4).
 */

const LIGHT_INK: Vec3 = [0.98, 0.92, 0.8];
const SCREEN_TO_WORLD = 1.6667;

function bottle(st: StageState, slot: number) {
  const b = st.bottles[slot];
  if (!b) throw new Error(`No bottle slot ${slot}`);
  return b;
}

function setCamera(st: StageState, v: readonly number[]): void {
  st.camP = [v[0] ?? 0, v[1] ?? 0, v[2] ?? 4];
  st.camT = [v[3] ?? 0, v[4] ?? 0, v[5] ?? 0];
}

function studio(st: StageState, tint: string, amount = 0.3): void {
  st.glb = 1;
  st.flA = 1;
  st.flY = FLOOR_Y;
  st.tilt = 0;
  st.bgT = hexToVec3(tint);
  st.bgA = amount;
  st.bub = 0.25;
}

// --- 00 + 01 · opening and the dive into the serum --------------------------
export const opening: SceneFn = (st, c) => {
  const d = seg(c.pr, 0.08, 0.55);
  const m = c.mobile;
  const b = bottle(st, 0);
  b.x = 0;
  b.y = mix(m ? 0.1 : -0.03, m ? 0.3 : 0.32, d) * SCREEN_TO_WORLD;
  b.z = 0;
  b.s = mix(m ? 0.42 : 0.6, m ? 2.4 : 2.9, d);
  b.rot = c.t * 0.25 + d * 2.2;
  b.a = 1 - seg(c.pr, 0.84, 0.97);
  b.reveal = 1;
  st.bub = mix(0.15, 1, d);
  st.wA = 1;
  st.melt = seg(c.pr, 0.08, 0.42) * 0.9;
  st.wTh = seg(c.pr, 0.12, 0.45) * 0.55;
  st.wWarp = seg(c.pr, 0.08, 0.45) * 0.08;
  st.bgA = 0.15 * d;
  st.texMix = seg(c.pr, 0.8, 0.97);
  st.texKind = 0;
  return HERO_WORDMARK;
};

// --- 02 · texture experience -----------------------------------------------
const MATTER_WORDS: Record<Locale, string[]> = {
  fr: ['fluide', 'lacté', 'soyeux', 'fondant'],
  en: ['fluid', 'milky', 'silken', 'melting'],
};
const WORD_POS = [
  [0.3, 0.36],
  [0.68, 0.6],
  [0.5, 0.42],
  [0.32, 0.62],
] as const;

export function matterWord(i: number, locale: Locale, mobile: boolean): TypeSpec {
  const pos = WORD_POS[i] ?? [0.5, 0.5];
  return {
    kind: 'title',
    text: MATTER_WORDS[locale][i] ?? '',
    x: mobile ? 0.5 : pos[0],
    y: mobile ? 0.3 : pos[1],
    size: mobile ? 0.13 : 0.26,
    italic: true,
  };
}

/** Index of the material shown at progress `pr` (also used by the DOM captions). */
export function matterIndex(pr: number): number {
  const s = pr * 4;
  const i = Math.min(3, Math.floor(s));
  return i < 3 && s - i > 0.8 ? i + 1 : i;
}

export function texture(locale: Locale): SceneFn {
  return (st, c) => {
    const s = c.pr * 4;
    const i = Math.min(3, Math.floor(s));
    st.texMix = 1;
    st.texKind = i + (i < 3 ? seg(s - i, 0.72, 1) : 0);
    const wi = matterIndex(c.pr);
    st.wA = 1;
    st.wInk = wi === 2 ? LIGHT_INK : [...INK];
    st.bgA = 0;
    return matterWord(wi, locale, c.mobile);
  };
}

// --- 03 · Hydra Serum reveal ------------------------------------------------
export const REVEAL_BEATS = {
  emerge: 0.2,
  macro: 0.4,
  orbit: 0.56,
  drop: 0.7,
  name: 0.74,
} as const;

export function reveal(locale: Locale, product: Product): SceneFn {
  return (st, c) => {
    st.curtain = clamp01(c.pr / 0.14);
    if (c.pr < 0.07) {
      st.texMix = 1;
      st.texKind = 3;
      st.wA = 1;
      return matterWord(3, locale, c.mobile);
    }
    studio(st, product.tint, 0.3);
    const m = c.mobile;
    const s = clamp01((c.pr - 0.1) / 0.9);
    const sc = m ? 0.5 : 0.62;
    const b = bottle(st, product.slot);
    const e = seg(s, 0, REVEAL_BEATS.emerge);
    b.x = 0;
    b.z = 0;
    b.s = sc;
    b.y = seatedY(product.slot, sc) - (1 - e) * 1.5 * sc;
    // A partial turn with an intention: the label comes round to face the
    // camera for the macro, turns towards the light for the backlit beat, and
    // settles in front for the name and the price.
    b.rot =
      keyframes(s, [
        [0, [-1.3]],
        [0.2, [-0.55]],
        [0.4, [-0.12]],
        [0.56, [0.7]],
        [0.72, [0.12]],
        [1, [0]],
      ])[0] ?? 0;
    b.a = 1;
    b.reveal = 1;
    // depth of field: the background melts away in the macro, then comes back
    st.dof =
      seg(s, 0.24, 0.38) * (1 - seg(s, 0.5, 0.64)) * 0.95 +
      seg(s, 0.5, 0.58) * (1 - seg(s, 0.64, 0.72)) * 0.45;
    const far = m ? 1.45 : 1;
    const cam = keyframes(s, [
      [0, [0, 0.15, 4.4 * far, 0, -0.3, 0]],
      [0.2, [0, 0.12, 3.8 * far, 0, -0.28, 0]],
      [0.4, [0.35, 0.06, 1.15 * (m ? 1.2 : 1), 0, -0.04, 0]],
      [0.56, [-1.1, -0.2, 1.15, 0, -0.42, 0]],
      [0.7, [0, 0, 3 * far, 0, -0.26, 0]],
      [1, [0, -0.02, 3.5 * far, 0, -0.22, 0]],
    ]);
    setCamera(st, cam);
    st.lightA =
      keyframes(s, [
        [0.44, [0]],
        [0.56, [0.6]],
        [0.7, [0.15]],
      ])[0] ?? 0;
    st.back = seg(s, 0.42, 0.56) * (1 - seg(s, 0.62, 0.72)) * 0.9;
    st.deep = st.back * 0.35;
    if (s > 0.58 && s < 0.7) {
      const k = (s - 0.58) / 0.12;
      st.dropW = [0.42, mix(0.9, FLOOR_Y, k * k), 0.28, 0.03];
    }
    if (s >= 0.7) st.rip2 = [0.42, 0.28, (s - 0.7) * 9, 0.25];
    if (s < REVEAL_BEATS.name) return null;
    st.wA = 1;
    return { kind: 'title', text: product.name, x: 0.5, y: m ? 0.28 : 0.38, size: m ? 0.1 : 0.2 };
  };
}

// --- 04 · collection --------------------------------------------------------
interface Preset {
  cam: number[];
  lightA: number;
  back: number;
  deep: number;
}
/** One mise en scène per product (slot order). */
export const PRESETS: readonly Preset[] = [
  { cam: [0, 0.15, 4.3, 0, -0.3, 0], lightA: 0.2, back: 0.1, deep: 0 },
  { cam: [-0.35, -0.2, 4.1, 0, -0.22, 0], lightA: -0.25, back: 0.05, deep: 0 },
  { cam: [0.25, 0.02, 3.9, 0, -0.3, 0], lightA: -0.8, back: 0.95, deep: 0.62 },
  { cam: [0, 1.35, 3.6, 0, -0.5, 0], lightA: 0.3, back: 0, deep: 0 },
  { cam: [0.4, 0.1, 4, 0, -0.25, 0], lightA: 0.5, back: 0.2, deep: 0.05 },
];

export function collection(get: () => { slot: number; changedAt: number }): SceneFn {
  return (st, c) => {
    const { slot: sel, changedAt } = get();
    const product = BY_SLOT[sel];
    if (!product) return null;
    studio(st, product.tint, sel === 2 ? 0.55 : 0.4);
    const preset = PRESETS[sel] ?? PRESETS[0];
    const m = c.mobile;
    if (preset) {
      setCamera(
        st,
        preset.cam.map((v, i) => (i === 2 && m ? v * 1.5 : v)),
      );
      st.lightA = preset.lightA;
      st.back = preset.back;
      st.deep = preset.deep;
    }
    st.wInk = sel === 2 ? LIGHT_INK : [...INK];
    let selX = 0;
    let selZ = 0;
    for (let i = 0; i < 5; i++) {
      const k = ((i - sel + 7) % 5) - 2;
      const b = bottle(st, i);
      const scale = k === 0 ? (m ? 0.56 : 0.78) : m ? 0.38 : 0.56;
      const e = seg(c.pr, 0.02 + Math.abs(k) * 0.06, 0.22 + Math.abs(k) * 0.06);
      b.x = k * (m ? 0.6 : 1.05);
      b.z = -Math.abs(k) * 0.9;
      b.s = scale;
      b.y = seatedY(i, scale) - (1 - (i === 0 ? 1 : e)) * 1.6;
      b.rot = k === 0 ? 0.35 + c.pointer.x * 0.8 : k * 0.5;
      b.a = 1;
      b.reveal = 1;
      if (k === 0) {
        selX = b.x;
        selZ = b.z;
      }
    }
    const age = c.t - changedAt;
    if (age < 4) st.rip2 = [selX, selZ, age, 0.22];
    st.wA = 1;
    return {
      kind: 'title',
      text: product.name,
      x: 0.5,
      y: m ? 0.25 : 0.3,
      size: m ? 0.09 : 0.17,
      maxW: m ? 0.9 : 0.6,
    };
  };
}

// --- 05 · ritual strata ------------------------------------------------------
/** Share of the viewport height filled by the strata, from the bottom (DOM rows align on it). */
export const strataHeight = (mobile: boolean) => (mobile ? 0.36 : 0.5);

export function ritual(get: () => { steps: Product[]; tint: string }): SceneFn {
  return (st, c) => {
    const { steps, tint } = get();
    st.strA = 1;
    st.tilt = 0;
    st.bottles.forEach((b, i) => {
      b.x = (i - 2) * 0.8;
      b.z = 0;
      b.s = 0.5;
      b.y = FLOOR_Y - 1.4;
      b.a = 0;
    });
    const rise = seg(c.pr, 0, 0.3);
    const height = (strataHeight(c.mobile) / Math.max(steps.length, 1)) * rise;
    // Desktop: the chosen packages stand on the strata in the order of the
    // routine, each above the layer of its own texture. A product removed
    // from the routine dissolves; one put back dissolves in.
    if (!c.mobile && steps.length) {
      st.glb = 1;
      // to the right of the intentions and under the total, so the products
      // never cover a choice or a price
      const n = steps.length;
      const gap = n > 3 ? 0.3 : 0.38;
      const k = n > 3 ? 0.72 : 0.8;
      steps.forEach((p, i) => {
        const b = bottle(st, p.slot);
        const x = 0.6 + (i - (n - 1) / 2) * gap;
        const s = (p.slot === 3 ? 0.32 : p.slot === 1 ? 0.36 : 0.33) * k;
        b.x = x;
        b.z = 0;
        b.s = s;
        b.y = 0.02 + (BASE_OFFSET[p.slot] ?? 0.7) * s - (1 - rise) * 0.4;
        b.rot = Math.atan2(x, 4) + 0.15;
        b.a = rise;
        b.reveal = 1;
      });
    }
    steps.forEach((p, i) => {
      st.sH[i] = height;
      st.sC.splice(i * 3, 3, ...hexToVec3(p.tint));
      st.sK[i] = p.matter;
    });
    st.bgT = hexToVec3(tint);
    st.bgA = 0.25;
    return null;
  };
}

// --- 06 · final touch --------------------------------------------------------
/** Still-life composition of the range (slot order): position, scale, rise order, turn. */
const FAMILY = [
  { x: -0.22, z: 0.32, s: 0.38, order: 1, turn: -0.15 }, // Hydra Serum, forward
  { x: -0.62, z: -0.5, s: 0.5, order: 0, turn: 0.1 }, // Gentle Cleanser, tall, at the back
  { x: 0.34, z: -0.08, s: 0.37, order: 2, turn: 0.2 }, // Glow Concentrate
  { x: 0.66, z: 0.28, s: 0.34, order: 4, turn: -0.1 }, // Daily Moisturizer, low, in front
  { x: 1.08, z: -0.78, s: 0.42, order: 3, turn: 0.25 }, // Recovery Cream, closing the line
] as const;
export const finale: SceneFn = (st, c) => {
  st.glb = 1;
  st.conv = seg(c.pr, 0, 0.45);
  st.flA = seg(c.pr, 0.2, 0.45);
  st.flY = FLOOR_Y;
  st.tilt = 0;
  const camZ = c.mobile ? 6.4 : 4.6;
  setCamera(st, [0.15, 0.32, camZ, 0.12, -0.18, 0]);
  // The family, as a still life rather than a shelf: real relative sizes, the
  // tall pump at the back, the serum forward, the jar low in front, the tube
  // closing the composition. Each rises from the milk in turn.
  FAMILY.forEach((f, slot) => {
    const b = bottle(st, slot);
    const x = f.x * (c.mobile ? 0.62 : 1);
    b.x = x;
    b.z = f.z;
    b.s = f.s;
    b.y = seatedY(slot, f.s) - (1 - seg(c.pr, 0.3 + f.order * 0.05, 0.56 + f.order * 0.05)) * 1.2;
    // label towards the camera, each package a little off-axis
    b.rot = Math.atan2(x - 0.15, camZ - f.z) + f.turn;
    b.a = 1;
    b.reveal = 1;
  });
  st.lightA = 0.25;
  st.dof = 0.25 * seg(c.pr, 0.5, 0.8);
  if (c.pr > 0.55) st.rip2 = [0.05, 0.1, (c.pr - 0.55) * 14, 0.18];
  if (c.pr < 0.35) return null;
  st.wA = 1;
  return {
    kind: 'wordmark',
    sp: 0.02,
    k: 1,
    y: c.mobile ? 0.22 : 0.22,
    scale: c.mobile ? 0.62 : 0.5,
  };
};

/** Bottle turn that brings the printed label in front of the studio camera. */
const PACKSHOT_ROT = -0.2;

// --- pages ---------------------------------------------------------------------
export function productStage(product: Product, getOrbit: () => number, showName = true): SceneFn {
  return (st, c) => {
    studio(st, product.tint, product.slot === 2 ? 0.55 : 0.35);
    const preset = PRESETS[product.slot] ?? PRESETS[0];
    const az = getOrbit();
    const dist = c.mobile ? 5 : 3.4;
    const hgt = product.slot === 3 ? 0.9 : 0.12;
    st.camP = [Math.sin(az) * dist, hgt, Math.cos(az) * dist];
    st.camT = [c.mobile ? 0 : -0.35, product.slot === 3 ? -0.45 : -0.25, 0];
    if (preset) {
      st.lightA = preset.lightA;
      st.back = preset.back;
      st.deep = preset.deep;
    }
    st.wInk = product.slot === 2 ? LIGHT_INK : [...INK];
    const b = bottle(st, product.slot);
    const s = c.mobile ? 0.55 : 0.74;
    b.x = 0;
    b.z = 0;
    b.s = s;
    b.y = seatedY(product.slot, s);
    b.rot = PACKSHOT_ROT;
    b.a = 1;
    b.reveal = 1;
    if (!showName) return null;
    st.wA = 1;
    return {
      kind: 'title',
      text: product.name,
      x: c.mobile ? 0.5 : 0.38,
      y: c.mobile ? 0.2 : 0.32,
      size: c.mobile ? 0.09 : 0.16,
      maxW: c.mobile ? 0.9 : 0.64,
    };
  };
}

export const calm: SceneFn = (st) => {
  st.bgT = [0.906, 0.89, 0.937];
  st.bgA = 0.1;
  return null;
};

export type PackshotView = 'front' | 'macro' | 'light';
const MACRO_Y = [0.41, 0.62, 0.44, -0.42, 0.55];

/** Studio framings used to render the product photographs (4:5). */
export function packshot(product: Product, view: PackshotView): SceneFn {
  return (st: StageState) => {
    studio(st, product.tint, 0.3);
    st.grain = 0;
    const s = 0.7;
    const b = bottle(st, product.slot);
    b.x = 0;
    b.z = 0;
    b.s = s;
    b.y = seatedY(product.slot, s);
    b.rot = PACKSHOT_ROT;
    b.a = 1;
    b.reveal = 1;
    const preset = PRESETS[product.slot] ?? PRESETS[0];
    const centre = b.y + (product.slot === 3 ? -0.2 : 0.05) * s;
    if (view === 'front') {
      st.camP = [0.95, 0.08, 3.15];
      st.camT = [0, centre, 0];
      st.lightA = preset?.lightA ?? 0;
      st.back = preset?.back ?? 0;
      st.deep = (preset?.deep ?? 0) * 0.6;
    } else if (view === 'macro') {
      st.dof = 0.75;
      const y = b.y + (MACRO_Y[product.slot] ?? 0) * s;
      st.camP = [0.45, y + 0.12, 1.05];
      st.camT = [0, y - 0.04, 0];
      st.lightA = 0.25;
    } else {
      st.camP = [-0.6, -0.15, 2.9];
      st.camT = [0, centre, 0];
      st.lightA = -0.9;
      st.back = 1;
      st.deep = 0.55;
      // three-quarter turn: the label stays readable, the side of the glass takes the light
      b.rot = 0.5;
    }
    return null;
  };
}
