import { BY_SLOT, type Product } from '../../data/products';
import type { Locale } from '../../i18n/locales';
import { HERO_WORDMARK, type SceneCtx, type SceneFn } from '../engine';
import {
  BASE_OFFSET,
  FLOOR_Y,
  hexToVec3,
  INK,
  keyframes,
  mix,
  mix3,
  seatedY,
  seg,
  type StageState,
  type TypeSpec,
  type Vec3,
} from '../stage/stage';

/**
 * Every scene of the site as a function of its scroll progress. They are not
 * separate set pieces: one pearly body of water runs through the whole home.
 * The opening's fluid settles into it, the gaze goes into it to find the
 * matters, the products rise out of it and stand on it, and the titles stand
 * on its surface with their reflection.
 *
 * Positions are world units. The opening keeps the prototype's screen values
 * × 1.6667 (camera at z = 4, focal 2.4).
 *
 * Rule for every title that is reflected: the line it stands on must lie
 * below the horizon of the water, or there is no water under it to reflect
 * it (see `horizonFrac`, checked by the tests).
 */

const LIGHT_INK: Vec3 = [0.98, 0.93, 0.84];
const SCREEN_TO_WORLD = 1.6667;
/** Gloss of the letters' lacquer: full on the wordmark, discreet on titles. */
const TITLE_GLOSS = 0.3;

function bottle(st: StageState, slot: number) {
  const b = st.bottles[slot];
  if (!b) throw new Error(`No bottle slot ${slot}`);
  return b;
}

function setCamera(st: StageState, v: readonly number[]): void {
  st.camP = [v[0] ?? 0, v[1] ?? 0, v[2] ?? 4];
  st.camT = [v[3] ?? 0, v[4] ?? 0, v[5] ?? 0];
}

/**
 * Height of the water's horizon as a fraction of the screen from the top
 * (negative: above the screen). Titles must stand below it to be reflected.
 */
export function horizonFrac(st: StageState): number {
  const dx = st.camT[0] - st.camP[0];
  const dy = st.camT[1] - st.camP[1];
  const dz = st.camT[2] - st.camP[2];
  const pitch = Math.atan2(-dy, Math.hypot(dx, dz)); // > 0: looking down
  return 0.5 - Math.tan(pitch) * st.camF;
}

/** The studio pool: pearly water, a little clearer than milk. */
function studio(st: StageState, tint: string, amount = 0.3): void {
  st.glb = 1;
  st.flA = 1;
  st.flY = FLOOR_Y;
  st.tilt = 0;
  st.bgT = hexToVec3(tint);
  st.bgA = amount;
  st.bub = 0.25;
  st.clar = 0.22;
}

function title(st: StageState, spec: Omit<Extract<TypeSpec, { kind: 'title' }>, 'kind'>): TypeSpec {
  st.wA = 1;
  st.refA = 1;
  st.gloss = TITLE_GLOSS;
  return { kind: 'title', ...spec };
}

// --- opening: the wordmark on the water, then the gaze goes into the water ---
/** Camera, water level and dropper of the opening (desktop / mobile). */
const HERO = {
  desktop: { camTy: 0, y: -0.03 * SCREEN_TO_WORLD, s: 0.6 },
  // on a tall screen the wordmark is high: the camera looks a little down so that
  // the water's horizon passes above it, and the dropper moves down to keep its place
  mobile: { camTy: -0.36, y: 0.1 * SCREEN_TO_WORLD - 0.36, s: 0.42 },
} as const;
/** The camera of the matters (the opening ends on it, the matter scene keeps it). */
const MATTER_CAM = [0, 1.05, 3.5, 0, FLOOR_Y, -1] as const;
const MATTER_CAM_MOBILE = [0, 1.25, 4.4, 0, FLOOR_Y, -1] as const;

export const opening: SceneFn = (st, c) => {
  const m = c.mobile;
  const h = m ? HERO.mobile : HERO.desktop;
  const heroCam = [0, 0, 4, 0, h.camTy, 0];
  const heroFloor = h.y - (BASE_OFFSET[0] ?? 0.67) * h.s;
  // the dropper sinks back into the water, the wordmark melts into it
  const sink = seg(c.pr, 0.12, 0.5);
  // then the gaze rises and turns down into the water
  const gaze = seg(c.pr, 0.22, 0.9);
  const b = bottle(st, 0);
  b.x = 0;
  b.z = 0;
  b.s = h.s;
  b.y = h.y - sink * 1.25 * h.s;
  b.rot = 0.35;
  b.a = 1 - seg(c.pr, 0.45, 0.6);
  b.reveal = 1;
  // the dropper is the real Hydra Serum model from the first frame it is loaded
  // (the raymarched package only stands in if the model is not there)
  st.glb = 1;
  st.tilt = 1 - sink;
  st.bub = 0.15;
  setCamera(
    st,
    keyframes(gaze, [
      [0, heroCam],
      [1, [...(m ? MATTER_CAM_MOBILE : MATTER_CAM)]],
    ]),
  );
  st.flA = 1;
  st.flY = mix(heroFloor, FLOOR_Y, gaze);
  st.clar = seg(c.pr, 0.3, 0.9);
  st.mW = [seg(c.pr, 0.4, 0.95), 0, 0, 0];
  st.bgT = hexToVec3(BY_SLOT[0]?.tint ?? '#B9DCE0');
  st.bgA = 0.1 + 0.25 * gaze;
  st.wA = 1;
  st.refA = 1;
  st.gloss = 1;
  st.melt = seg(c.pr, 0.1, 0.4) * 0.9;
  st.wTh = seg(c.pr, 0.14, 0.42) * 0.55;
  st.wWarp = seg(c.pr, 0.1, 0.42) * 0.05;
  return HERO_WORDMARK;
};

// --- the matters, in the same water ------------------------------------------
const MATTER_WORDS: Record<Locale, string[]> = {
  fr: ['fluide', 'lacté', 'soyeux', 'fondant'],
  en: ['fluid', 'milky', 'silken', 'melting'],
};
/** Tint of the water for each matter (the product it belongs to). */
const MATTER_TINTS = ['#B9DCE0', '#DDE6EE', '#E2B36A', '#EFC2BC'];

export function matterWord(i: number, locale: Locale, mobile: boolean): TypeSpec {
  return {
    kind: 'title',
    text: MATTER_WORDS[locale][i] ?? '',
    x: 0.5,
    y: mobile ? 0.3 : 0.36,
    size: mobile ? 0.11 : 0.2,
    italic: true,
    maxW: mobile ? 0.86 : 0.7,
  };
}

/** Index of the material shown at progress `pr` (also used by the DOM captions). */
export function matterIndex(pr: number): number {
  return Math.min(3, Math.max(0, Math.floor(pr * 4 + 0.08)));
}

/** Weight of each matter at progress `pr`: long plateaus, soft crossings. */
export function matterWeights(pr: number): number[] {
  const s = pr * 4;
  return [0, 1, 2, 3].map((k) => seg(s, k - 0.35, k + 0.15) * (1 - seg(s, k + 0.75, k + 1.25)));
}

export function texture(locale: Locale): SceneFn {
  return (st, c) => {
    const w = matterWeights(c.pr);
    const m = c.mobile;
    const cam = m ? MATTER_CAM_MOBILE : MATTER_CAM;
    // a very slow lateral drift: the water is looked at, not flown over
    setCamera(st, [cam[0] + mix(-0.12, 0.12, c.pr), cam[1], cam[2], cam[3], cam[4], cam[5]]);
    st.glb = 1;
    st.flA = 1;
    st.flY = FLOOR_Y;
    st.clar = 1;
    st.ptr = 1;
    st.mW = [Math.max(w[0] ?? 0, 0.35), w[1] ?? 0, w[2] ?? 0, w[3] ?? 0];
    let tint: Vec3 = [0, 0, 0];
    let sum = 0;
    MATTER_TINTS.forEach((hex, k) => {
      const wk = (w[k] ?? 0) + 1e-3;
      tint = mix3(tint, hexToVec3(hex), wk / (sum + wk));
      sum += wk;
    });
    st.bgT = tint;
    st.bgA = 0.35;
    st.wInk = [...INK];
    st.wA = 1;
    st.refA = 1;
    st.gloss = TITLE_GLOSS;
    return matterWord(matterIndex(c.pr), locale, m);
  };
}

// --- Hydra Serum rises from the water -------------------------------------------
export const REVEAL_BEATS = {
  emerge: 0.18,
  macro: 0.42,
  light: 0.6,
  drop: 0.74,
  name: 0.76,
} as const;

export function reveal(locale: Locale, product: Product): SceneFn {
  void locale;
  return (st, c) => {
    studio(st, product.tint, 0.3);
    const m = c.mobile;
    const s = c.pr;
    const sc = m ? 0.5 : 0.62;
    const b = bottle(st, product.slot);
    const e = seg(s, 0.02, REVEAL_BEATS.emerge);
    b.x = 0;
    b.z = 0;
    b.s = sc;
    b.y = seatedY(product.slot, sc) - (1 - e) * 1.5 * sc;
    // a partial turn with an intention: the label comes round for the close-up,
    // the shoulder turns to the light for the backlit beat, then it settles
    b.rot =
      keyframes(s, [
        [0, [-0.9]],
        [0.2, [-0.4]],
        [0.42, [-0.1]],
        [0.6, [0.45]],
        [0.76, [0.05]],
        [1, [0]],
      ])[0] ?? 0;
    b.a = 1;
    b.reveal = 1;
    // depth of field only in the close-up, never on the title
    st.dof = seg(s, 0.26, 0.4) * (1 - seg(s, 0.5, 0.62)) * 0.6;
    const far = m ? 1.45 : 1;
    const matterCam = m ? MATTER_CAM_MOBILE : MATTER_CAM;
    const cam = keyframes(s, [
      [0, [...matterCam]],
      [0.16, [0, 0.42, 4.2 * far, 0, -0.32, 0]],
      [0.42, [0.2, 0.12, 1.75 * (m ? 1.3 : 1), 0, -0.02, 0]],
      [0.6, [-0.35, 0.05, 2.1 * (m ? 1.25 : 1), 0, -0.12, 0]],
      [0.76, [0, 0.38, 3.7 * far, 0, -0.3, 0]],
      [1, [0, 0.38, 3.7 * far, 0, -0.3, 0]],
    ]);
    setCamera(st, cam);
    st.lightA =
      keyframes(s, [
        [0.44, [0]],
        [0.6, [0.55]],
        [0.74, [0.15]],
      ])[0] ?? 0;
    st.back = seg(s, 0.46, 0.58) * (1 - seg(s, 0.64, 0.74)) * 0.8;
    st.deep = st.back * 0.25;
    if (s > 0.64 && s < 0.73) {
      const k = (s - 0.64) / 0.09;
      st.dropW = [0.38, mix(0.9, FLOOR_Y, k * k), 0.3, 0.028];
    }
    if (s >= 0.73) st.rip2 = [0.38, 0.3, (s - 0.73) * 7, 0.22];
    if (s < REVEAL_BEATS.name) return null;
    return title(st, { text: product.name, x: 0.5, y: m ? 0.24 : 0.27, size: m ? 0.085 : 0.16 });
  };
}

// --- the collection ---------------------------------------------------------------
interface Preset {
  cam: number[];
  lightA: number;
  back: number;
  deep: number;
}
/** One light per product (slot order); the frame stays the same, only the light moves. */
export const PRESETS: readonly Preset[] = [
  { cam: [0, 0.38, 4.3, 0, -0.32, 0], lightA: 0.2, back: 0.1, deep: 0 },
  { cam: [-0.2, 0.4, 4.25, 0, -0.3, 0], lightA: -0.25, back: 0.05, deep: 0 },
  { cam: [0.15, 0.38, 4.2, 0, -0.32, 0], lightA: -0.7, back: 0.75, deep: 0.35 },
  { cam: [0, 0.7, 4.1, 0, -0.4, 0], lightA: 0.3, back: 0, deep: 0 },
  { cam: [0.2, 0.38, 4.2, 0, -0.3, 0], lightA: 0.5, back: 0.2, deep: 0.04 },
];

export function collection(get: () => { slot: number; changedAt: number }): SceneFn {
  return (st, c) => {
    const { slot: sel, changedAt } = get();
    const product = BY_SLOT[sel];
    if (!product) return null;
    studio(st, product.tint, sel === 2 ? 0.45 : 0.35);
    const preset = PRESETS[sel] ?? PRESETS[0];
    const m = c.mobile;
    if (preset) {
      setCamera(
        st,
        // on a tall screen: further back, and a little higher so the horizon clears the name
        preset.cam.map((v, i) => (m && i === 2 ? v * 1.5 : m && i === 1 ? v + 0.45 : v)),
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
      const scale = k === 0 ? (m ? 0.56 : 0.76) : m ? 0.38 : 0.52;
      const e = seg(c.pr, 0.02 + Math.abs(k) * 0.05, 0.24 + Math.abs(k) * 0.05);
      b.x = k * (m ? 0.6 : 1.05);
      b.z = -Math.abs(k) * 0.9;
      b.s = scale;
      b.y = seatedY(i, scale) - (1 - (k === 0 ? 1 : e)) * 1.6;
      b.rot = k === 0 ? 0.3 + c.pointer.x * 0.2 : k * 0.45;
      b.a = 1;
      b.reveal = 1;
      if (k === 0) {
        selX = b.x;
        selZ = b.z;
      }
    }
    const age = c.t - changedAt;
    if (age < 5) st.rip2 = [selX, selZ, age, 0.16];
    return title(st, {
      text: product.name,
      x: 0.5,
      y: m ? 0.24 : 0.27,
      size: m ? 0.08 : 0.15,
      maxW: m ? 0.9 : 0.6,
    });
  };
}

// --- the ritual: the routine stands on the water ---------------------------------
/**
 * The chosen products stand on the water in the order of use, left to right.
 * The water around each takes a breath of its tint; a product taken out of the
 * routine sinks back, one put back rises again.
 */
export function ritualLayout(n: number, mobile: boolean): { x: number; s: number }[] {
  const gap = mobile ? (n > 3 ? 0.27 : 0.33) : n > 3 ? 0.56 : 0.66;
  const cx = mobile ? 0 : 0.95;
  return Array.from({ length: n }, (_, i) => ({
    x: cx + (i - (n - 1) / 2) * gap,
    s: mobile ? 0.3 : 0.46,
  }));
}

export function ritual(get: () => { steps: Product[]; tint: string }): SceneFn {
  return (st, c) => {
    const { steps, tint } = get();
    const m = c.mobile;
    studio(st, tint, 0.28);
    st.halo = 1;
    st.lightA = 0.2;
    // desktop: the list stands in the left third, the products in the right two thirds;
    // mobile: the products stand in the upper half, above the list
    setCamera(st, m ? [0, 1.55, 5.2, 0, -0.95, -0.2] : [0.35, 0.62, 4.6, 0.35, -0.32, 0]);
    st.bottles.forEach((b, i) => {
      // every package is placed, so one put back rises where it belongs
      b.x = (i - 2) * 0.5 + (m ? 0 : 0.95);
      b.z = -0.4;
      b.s = 0.4;
      b.y = seatedY(i, 0.4) - 0.9;
      b.a = 0;
      b.reveal = 1;
      b.rot = 0;
    });
    const rise = seg(c.pr, 0, 0.28);
    const layout = ritualLayout(steps.length, m);
    steps.forEach((p, i) => {
      const b = bottle(st, p.slot);
      const at = layout[i];
      if (!at) return;
      const s = at.s * (p.slot === 3 ? 0.9 : p.slot === 1 ? 1.06 : 1);
      b.x = at.x;
      b.z = 0;
      b.s = s;
      b.y = seatedY(p.slot, s) - (1 - rise) * 1.2 * s;
      b.rot = -0.15 + (at.x - (m ? 0 : 0.95)) * 0.25;
      b.a = 1;
    });
    st.wA = 0;
    return null;
  };
}

// --- conclusion: the range and the wordmark on the water ---------------------------
/** Still-life composition of the range (slot order): position, scale, rise order, turn. */
const FAMILY = [
  { x: -0.22, z: 0.32, s: 0.38, order: 1, turn: -0.15 }, // Hydra Serum, forward
  { x: -0.62, z: -0.5, s: 0.5, order: 0, turn: 0.1 }, // Gentle Cleanser, tall, at the back
  { x: 0.34, z: -0.08, s: 0.37, order: 2, turn: 0.2 }, // Glow Concentrate
  { x: 0.66, z: 0.28, s: 0.34, order: 4, turn: -0.1 }, // Daily Moisturizer, low, in front
  { x: 1.08, z: -0.78, s: 0.42, order: 3, turn: 0.25 }, // Recovery Cream, closing the line
] as const;
export const finale: SceneFn = (st, c) => {
  studio(st, '#E7E3EF', 0.15);
  const camZ = c.mobile ? 6.4 : 4.6;
  setCamera(st, [0.15, c.mobile ? 0.7 : 0.42, camZ, 0.12, -0.2, 0]);
  // The family, as a still life rather than a shelf: real relative sizes, the
  // tall pump at the back, the serum forward, the jar low in front, the tube
  // closing the composition. Each rises from the water in turn.
  FAMILY.forEach((f, slot) => {
    const b = bottle(st, slot);
    const x = f.x * (c.mobile ? 0.62 : 1);
    b.x = x;
    b.z = f.z;
    b.s = f.s;
    b.y = seatedY(slot, f.s) - (1 - seg(c.pr, 0.04 + f.order * 0.05, 0.3 + f.order * 0.05)) * 1.2;
    b.rot = Math.atan2(x - 0.15, camZ - f.z) + f.turn;
    b.a = 1;
    b.reveal = 1;
  });
  st.lightA = 0.25;
  if (c.pr < 0.3) return null;
  st.wA = 1;
  st.refA = 1;
  st.gloss = 1;
  return {
    kind: 'wordmark',
    sp: 0.02,
    k: 1,
    y: c.mobile ? 0.2 : 0.2,
    scale: c.mobile ? 0.62 : 0.46,
  };
};

/** Bottle turn that brings the printed label in front of the studio camera. */
const PACKSHOT_ROT = -0.2;

// --- pages ---------------------------------------------------------------------
export function productStage(product: Product, getOrbit: () => number, showName = true): SceneFn {
  return (st, c) => {
    studio(st, product.tint, product.slot === 2 ? 0.45 : 0.32);
    const preset = PRESETS[product.slot] ?? PRESETS[0];
    const az = getOrbit();
    const dist = c.mobile ? 5 : 3.4;
    const hgt = product.slot === 3 ? 0.9 : c.mobile ? 0.62 : 0.32;
    st.camP = [Math.sin(az) * dist, hgt, Math.cos(az) * dist];
    // mobile: the product stays in the upper part, clear of the text that follows it
    st.camT = [c.mobile ? 0 : -0.35, product.slot === 3 ? -0.45 : c.mobile ? -0.62 : -0.28, 0];
    if (preset) {
      st.lightA = preset.lightA;
      st.back = preset.back;
      st.deep = preset.deep;
    }
    st.wInk = product.slot === 2 ? LIGHT_INK : [...INK];
    const b = bottle(st, product.slot);
    const s = c.mobile ? 0.46 : 0.74;
    b.x = 0;
    b.z = 0;
    b.s = s;
    b.y = seatedY(product.slot, s);
    b.rot = PACKSHOT_ROT;
    b.a = 1;
    b.reveal = 1;
    if (!showName) return null;
    return title(st, {
      text: product.name,
      x: c.mobile ? 0.5 : 0.38,
      y: c.mobile ? 0.19 : 0.28,
      size: c.mobile ? 0.075 : 0.14,
      maxW: c.mobile ? 0.9 : 0.64,
    });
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

/** Exposed for tests. */
export type { SceneCtx };
