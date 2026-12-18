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

/** A title on the water; `refA` is how much the water reflects it (an editorial choice per scene). */
function title(
  st: StageState,
  spec: Omit<Extract<TypeSpec, { kind: 'title' }>, 'kind'>,
  refA = 1,
): TypeSpec {
  st.wA = 1;
  st.refA = refA;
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
/** The camera of the water (the opening ends on it, the matter scene starts on it). */
const MATTER_CAM = [0, 0.62, 3.6, 0, -0.55, -2.2] as const;
const MATTER_CAM_MOBILE = [0, 0.8, 4.4, 0, -0.6, -2] as const;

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
const LIGHT_INK: Vec3 = [0.984, 0.945, 0.886];

interface TypePlace {
  x: number;
  y: number;
  size: number;
  align: CanvasTextAlign;
}
/**
 * Each matter is its own picture: its own camera, light, place of the word and
 * use of the reflection, so it is recognised before the word is read.
 *
 * - water: a grazing view over a living, transparent surface; the word stands
 *   on the left and the water reflects it (the one matter that truly mirrors);
 * - milk: the gaze goes down into the glass, the cloud is seen from above as a
 *   volume; no horizon, no reflection, the word high on the right;
 * - oil: very close to a dark amber surface, golden lenses; a small word in
 *   light ink low in the frame, its reflection drawn out and warm;
 * - balm: a raking light over a thick folded cream; matte, nothing mirrors.
 */
interface MatterLook {
  cam: readonly number[];
  camM: readonly number[];
  type: TypePlace;
  typeM: TypePlace;
  refA: number;
  ink: Vec3;
  lightA: number;
  deep: number;
}
export const MATTER_LOOKS: readonly MatterLook[] = [
  {
    cam: MATTER_CAM,
    camM: MATTER_CAM_MOBILE,
    type: { x: 0.039, y: 0.47, size: 0.17, align: 'left' },
    typeM: { x: 0.5, y: 0.36, size: 0.1, align: 'center' },
    refA: 1,
    ink: [...INK],
    lightA: 0,
    deep: 0,
  },
  {
    cam: [0.1, 2.7, 0.35, 0.35, FLOOR_Y, -1.3],
    camM: [0.15, 3.3, 0.6, 0.25, FLOOR_Y, -1.25],
    type: { x: 0.93, y: 0.3, size: 0.13, align: 'right' },
    typeM: { x: 0.5, y: 0.2, size: 0.1, align: 'center' },
    refA: 0,
    ink: [...INK],
    lightA: 0.2,
    deep: 0,
  },
  {
    cam: [0.5, 0.25, 2.0, 0, FLOOR_Y, -1.3],
    camM: [0.35, 0.45, 2.6, 0, FLOOR_Y, -1.3],
    type: { x: 0.5, y: 0.6, size: 0.085, align: 'center' },
    typeM: { x: 0.5, y: 0.42, size: 0.075, align: 'center' },
    refA: 0.55,
    ink: LIGHT_INK,
    lightA: -0.5,
    deep: 0.35,
  },
  {
    // the coil of the ribbon lies right of centre: the word has the calm left side
    cam: [-0.75, 1.25, 2.1, -0.35, FLOOR_Y, -1.1],
    camM: [-0.25, 1.7, 2.6, -0.05, FLOOR_Y, -1.2],
    type: { x: 0.039, y: 0.24, size: 0.14, align: 'left' },
    typeM: { x: 0.5, y: 0.2, size: 0.1, align: 'center' },
    refA: 0,
    ink: [0.27, 0.17, 0.17],
    lightA: 0.65,
    deep: 0,
  },
];

export function matterWord(i: number, locale: Locale, mobile: boolean): TypeSpec {
  const look = MATTER_LOOKS[i] ?? MATTER_LOOKS[0];
  const place = look
    ? mobile
      ? look.typeM
      : look.type
    : { x: 0.5, y: 0.36, size: 0.15, align: 'center' as const };
  return {
    kind: 'title',
    text: MATTER_WORDS[locale][i] ?? '',
    x: place.x,
    y: place.y,
    size: place.size,
    align: place.align,
    italic: true,
    maxW: mobile ? 0.86 : 0.6,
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
    // the look of the scene is the blend of the matters' looks (one at a time, soft crossings)
    const sum = w.reduce((a, b) => a + b, 0);
    const wn = sum > 1e-3 ? w.map((v) => v / sum) : [1, 0, 0, 0];
    const cam = [0, 0, 0, 0, 0, 0];
    let refA = 0;
    let lightA = 0;
    let deep = 0;
    let ink: Vec3 = [0, 0, 0];
    MATTER_LOOKS.forEach((look, k) => {
      const wk = wn[k] ?? 0;
      const cv = m ? look.camM : look.cam;
      for (let i = 0; i < 6; i++) cam[i] = (cam[i] ?? 0) + (cv[i] ?? 0) * wk;
      refA += look.refA * wk;
      lightA += look.lightA * wk;
      deep += look.deep * wk;
      ink = [ink[0] + look.ink[0] * wk, ink[1] + look.ink[1] * wk, ink[2] + look.ink[2] * wk];
    });
    setCamera(st, cam);
    st.glb = 1;
    st.flA = 1;
    st.flY = FLOOR_Y;
    st.clar = 1;
    st.ptr = 1;
    st.lightA = lightA;
    st.deep = deep;
    st.mW = [Math.max(w[0] ?? 0, 0.35 * (1 - (w[2] ?? 0))), w[1] ?? 0, w[2] ?? 0, w[3] ?? 0];
    let tint: Vec3 = [0, 0, 0];
    let tsum = 0;
    MATTER_TINTS.forEach((hex, k) => {
      const wk = (w[k] ?? 0) + 1e-3;
      tint = mix3(tint, hexToVec3(hex), wk / (tsum + wk));
      tsum += wk;
    });
    st.bgT = tint;
    st.bgA = 0.35;
    st.wInk = ink;
    st.wA = 1;
    st.refA = refA;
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
      // the last shot leaves the serum right of centre: its name stands on the water at left
      [0.76, [0, 0.38, 3.7 * far, m ? 0 : -0.6, -0.3, 0]],
      [1, [0, 0.38, 3.7 * far, m ? 0 : -0.6, -0.3, 0]],
    ]);
    setCamera(st, cam);
    st.lightA =
      keyframes(s, [
        [0.44, [0]],
        [0.6, [0.55]],
        [0.74, [0.15]],
      ])[0] ?? 0;
    st.back = seg(s, 0.46, 0.58) * (1 - seg(s, 0.64, 0.74)) * 0.8;
    // the room darkens behind the backlit glass, so the serum carries the light
    st.deep = st.back * 0.6;
    if (s > 0.64 && s < 0.73) {
      const k = (s - 0.64) / 0.09;
      st.dropW = [0.38, mix(0.9, FLOOR_Y, k * k), 0.3, 0.028];
    }
    if (s >= 0.73) st.rip2 = [0.38, 0.3, (s - 0.73) * 7, 0.22];
    if (s < REVEAL_BEATS.name) return null;
    // the serum is water: here the reflection belongs to the story, softly
    return title(
      st,
      m
        ? { text: product.name, x: 0.5, y: 0.24, size: 0.085 }
        : { text: product.name, x: 0.039, y: 0.4, size: 0.15, align: 'left', maxW: 0.46 },
      0.7,
    );
  };
}

// --- the collection ---------------------------------------------------------------
interface Preset {
  /** Desktop camera: the product stands right of centre, the left is the page. */
  cam: number[];
  /** Mobile camera (the product centred, above the information). */
  camM: number[];
  lightA: number;
  back: number;
  deep: number;
  /** Scale of the selected package (its real size in the range). */
  s: number;
  /** The others stand behind it (a family) or stay under the water (a portrait). */
  family?: boolean;
}
/**
 * One picture per product, as in a campaign: each package gets the framing
 * that tells its character, not the same centred shot with another colour.
 * - Hydra Serum: eye level, three quarters, clear and calm;
 * - Gentle Cleanser: low angle, the tall pump stands against the sky, its
 *   reflection long in the water;
 * - Glow Concentrate: close, backlit, the amber lit from behind;
 * - Daily Moisturizer: from above, the lid and the band of the jar;
 * - Recovery Cream: close and frontal, the satin of the tube.
 */
export const PRESETS: readonly Preset[] = [
  {
    cam: [0.95, 0.1, 3.6, -0.55, -0.22, 0],
    camM: [0.35, 0.83, 6.3, 0, -0.46, 0],
    lightA: 0.2,
    back: 0.1,
    deep: 0,
    s: 0.76,
  },
  {
    cam: [0.65, -0.52, 4.1, -0.55, -0.1, 0],
    camM: [0.2, 0.2, 6.2, 0, -0.22, 0],
    lightA: -0.25,
    back: 0.05,
    deep: 0,
    s: 0.76,
  },
  {
    cam: [0.55, 0.1, 3.3, -0.5, -0.18, 0],
    camM: [0.35, 0.75, 5.6, 0, -0.44, 0],
    lightA: -0.7,
    back: 0.8,
    deep: 0.38,
    s: 0.76,
  },
  {
    cam: [0.75, 1.5, 3.3, -0.45, -0.6, 0],
    camM: [0.3, 1.6, 5.2, 0, -0.66, 0],
    lightA: 0.3,
    back: 0,
    deep: 0,
    s: 0.82,
    // seen from above the range would stand at the top of the frame: a portrait
    family: false,
  },
  {
    cam: [0.8, -0.08, 3.6, -0.52, -0.18, 0],
    camM: [0.3, 0.7, 5.9, 0, -0.38, 0],
    lightA: 0.5,
    back: 0.2,
    deep: 0.04,
    s: 0.78,
  },
];

/**
 * Where the four others stand while one is shown: desktop, a family receding
 * into the depth behind it, to the right (never in a symmetric row); mobile, a
 * row behind it. `k` is the distance in the menu (1..4).
 */
function familyPlace(k: number, mobile: boolean): { x: number; z: number; s: number } {
  if (mobile) {
    const side = k % 2 ? 1 : -1;
    const r = Math.ceil(k / 2);
    return { x: side * r * 0.62, z: -0.9 * r, s: 0.38 };
  }
  // behind the product and to its left, toward the page: small, further away
  return { x: -0.55 - (k - 1) * 0.42, z: -1.3 - (k - 1) * 0.75, s: 0.5 };
}

export function collection(get: () => { slot: number; changedAt: number }): SceneFn {
  return (st, c) => {
    const { slot: sel, changedAt } = get();
    const product = BY_SLOT[sel];
    if (!product) return null;
    studio(st, product.tint, sel === 2 ? 0.45 : 0.35);
    const preset = PRESETS[sel] ?? PRESETS[0];
    const m = c.mobile;
    if (preset) {
      setCamera(st, m ? preset.camM : preset.cam);
      st.lightA = preset.lightA;
      st.back = preset.back;
      st.deep = preset.deep;
    }
    // the backlit amber stays a light picture: dark ink, and the DOM text stays dark too
    st.wInk = [...INK];
    for (let i = 0; i < 5; i++) {
      const k = (i - sel + 5) % 5;
      const b = bottle(st, i);
      const e = seg(c.pr, 0.02 + k * 0.05, 0.24 + k * 0.05);
      if (k === 0) {
        const scale = (preset?.s ?? 0.76) * (m ? 0.74 : 1);
        b.x = 0;
        b.z = 0;
        b.s = scale;
        b.y = seatedY(i, scale);
        // a measured turn toward the light, and a breath of the pointer
        b.rot = 0.3 + c.pointer.x * 0.15;
      } else {
        const f = familyPlace(k, m);
        const away = !m && preset?.family === false;
        b.x = f.x;
        b.z = f.z;
        b.s = f.s;
        b.y = seatedY(i, f.s) - (away ? 1 : 1 - e) * 1.6;
        b.rot = 0.35 + k * 0.2;
      }
      // a portrait: the others leave the water (no ring, no shadow left behind)
      b.a = k !== 0 && !m && preset?.family === false ? 0 : 1;
      b.reveal = 1;
    }
    const age = c.t - changedAt;
    if (age < 5) st.rip2 = [0, 0, age, 0.16];
    // the name is set on the page, beside the product: no reflection, no title behind the glass
    st.wA = 1;
    st.gloss = TITLE_GLOSS;
    st.refA = 0;
    return {
      kind: 'title',
      text: product.name,
      x: m ? 0.5 : 0.039,
      y: m ? 0.235 : 0.44,
      size: m ? 0.068 : 0.105,
      align: m ? 'center' : 'left',
      maxW: m ? 0.9 : 0.42,
    };
  };
}

// --- the ritual: the routine stands on the water ---------------------------------
/**
 * The chosen products stand on the water in the order of use, left to right.
 * The water around each takes a breath of its tint; a product taken out of the
 * routine sinks back, one put back rises again.
 */
export function ritualLayout(n: number, mobile: boolean): { x: number; z: number; s: number }[] {
  const gap = mobile ? (n > 3 ? 0.3 : 0.36) : n > 3 ? 0.62 : 0.74;
  const cx = mobile ? 0 : 1.05;
  // a still life rather than a shelf: every other product stands a step back
  return Array.from({ length: n }, (_, i) => ({
    x: cx + (i - (n - 1) / 2) * gap,
    z: i % 2 ? -0.38 : 0.05,
    s: mobile ? 0.34 : 0.58,
  }));
}

export function ritual(get: () => { steps: Product[]; tint: string }): SceneFn {
  return (st, c) => {
    const { steps, tint } = get();
    const m = c.mobile;
    studio(st, tint, 0.34);
    st.halo = 1;
    // a raking side light: the products cast their tint and their shade on the water
    st.lightA = 0.55;
    // desktop: the list stands in the left third, the products, close and low, in the
    // right two thirds; mobile: the products stand in the upper half, above the list
    setCamera(st, m ? [0, 1.3, 4.6, 0, -0.9, -0.2] : [0.6, 0.32, 3.9, 0.62, -0.28, -0.1]);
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
      b.z = at.z;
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
  // a warmer, lower light than the rest of the visit: the end of the day
  studio(st, '#EFE2CC', 0.22);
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
  st.lightA = 0.85;
  if (c.pr < 0.3) return null;
  st.wA = 1;
  // the wordmark's reflection belongs to the opening; here the range is reflected, not the name
  st.refA = 0;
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
    // the name stands on the page's side, never behind the glass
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
    st.wInk = [...INK];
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
    return title(
      st,
      {
        text: product.name,
        x: c.mobile ? 0.5 : 0.039,
        y: c.mobile ? 0.19 : 0.27,
        size: c.mobile ? 0.075 : 0.12,
        align: c.mobile ? 'center' : 'left',
        maxW: c.mobile ? 0.9 : 0.46,
      },
      0.55,
    );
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
