/**
 * The stage is the complete description of one frame: every uniform of the
 * shader, in plain numbers. Scenes write a *target* stage; the director damps
 * the *current* stage toward it, so moving between scenes is always continuous.
 */
export type Vec3 = [number, number, number];
export type Vec4 = [number, number, number, number];

export interface BottleState {
  x: number;
  y: number;
  z: number;
  s: number;
  rot: number;
  a: number;
  reveal: number;
}

export interface StageState {
  melt: number;
  WR: number;
  wTh: number;
  wA: number;
  wWarp: number;
  wInk: Vec3;
  drop: Vec3;
  rip: Vec3;
  bgT: Vec3;
  bgA: number;
  deep: number;
  /** Matters suspended in the water: clear water, milk, oil, balm (0..1 each). */
  mW: number[];
  /** 0 = opaque milk pool (studio), 1 = clear pearly water where the matters show. */
  clar: number;
  /** How much the pointer troubles the water. */
  ptr: number;
  /** The water takes the tint of the products standing in it (ritual). */
  halo: number;
  /** Amount of the title's reflection in the water (0 = none). */
  refA: number;
  /** Lacquer relief of the letters (1 = the wordmark's, lower for titles). */
  gloss: number;
  camP: Vec3;
  camT: Vec3;
  camF: number;
  flA: number;
  flY: number;
  rip2: Vec4;
  lightA: number;
  back: number;
  bub: number;
  tilt: number;
  grain: number;
  bottles: BottleState[];
  dropW: Vec4;
  /** Vertical offset of the type layer, in CSS pixels. */
  S: number;
  /**
   * 1 = the packages are the real 3D models of the product layer (studio
   * scenes); 0 = the raymarched packages (the opening keeps its dropper).
   */
  glb: number;
  /** Depth of field of the product layer: 0 sharp backdrop → 1 very soft. */
  dof: number;
}

/** Text drawn in the type layer. */
export type TypeSpec =
  | { kind: 'wordmark'; sp: number; k: number; y?: number; scale?: number }
  | {
      kind: 'title';
      text: string;
      x: number;
      y: number;
      size: number;
      italic?: boolean;
      align?: CanvasTextAlign;
      /** Widest the line may be, as a fraction of the width (default .92). */
      maxW?: number;
    };

export const SLOT_COUNT = 5;
export const INK: Vec3 = [0.165, 0.133, 0.149];
/** Height of the pool surface used by every studio scene. */
export const FLOOR_Y = -0.72;
/** Distance from each package origin to its base, in local units (slot = type). */
export const BASE_OFFSET = [0.67, 0.73, 0.7, 0.68, 0.7];

export function hiddenBottle(): BottleState {
  return { x: 0, y: -3, z: 0, s: 0.5, rot: 0, a: 0, reveal: 1 };
}

export function defaultStage(): StageState {
  return {
    melt: 0,
    WR: 10,
    wTh: 0,
    wA: 0,
    wWarp: 0,
    wInk: [...INK],
    drop: [0, 0, 0],
    rip: [0, 0, -1],
    bgT: [0.725, 0.863, 0.878],
    bgA: 0,
    deep: 0,
    mW: [0, 0, 0, 0],
    clar: 0,
    ptr: 0,
    halo: 0,
    refA: 0,
    gloss: 1,
    camP: [0, 0, 4],
    camT: [0, 0, 0],
    camF: 2.4,
    flA: 0,
    flY: FLOOR_Y,
    rip2: [0, 0, -1, 0],
    lightA: 0,
    back: 0,
    bub: 0.15,
    tilt: 1,
    grain: 1,
    bottles: Array.from({ length: SLOT_COUNT }, hiddenBottle),
    dropW: [0, 0, 0, 0],
    S: 0,
    glb: 0,
    dof: 0,
  };
}

/** y of a package's origin so that it stands on the pool. */
export function seatedY(slot: number, scale: number, floor = FLOOR_Y): number {
  return floor + (BASE_OFFSET[slot] ?? 0.7) * scale;
}

const SNAP = new Set<keyof StageState>([
  'rip',
  'rip2',
  'drop',
  'dropW',
  'S',
  'WR',
  'glb',
]);

function dampArray(cur: number[], tgt: readonly number[], k: number): void {
  for (let i = 0; i < cur.length; i++) {
    const t = tgt[i];
    const c = cur[i];
    if (t !== undefined && c !== undefined) cur[i] = c + (t - c) * k;
  }
}

/** Move `cur` toward `tgt`; `k` is the per-frame blend (0 = frozen, 1 = jump). */
export function dampStage(cur: StageState, tgt: StageState, k: number): void {
  const c = cur as unknown as Record<string, unknown>;
  const t = tgt as unknown as Record<string, unknown>;
  for (const key of Object.keys(t) as (keyof StageState)[]) {
    if (key === 'bottles') continue;
    const tv = t[key];
    const kk = SNAP.has(key) ? 1 : k;
    if (typeof tv === 'number') {
      const cv = c[key] as number;
      c[key] = cv + (tv - cv) * kk;
    } else if (Array.isArray(tv)) {
      dampArray(c[key] as number[], tv as number[], kk);
    }
  }
  cur.bottles.forEach((b, i) => {
    const tb = tgt.bottles[i];
    if (!tb) return;
    b.x += (tb.x - b.x) * k;
    b.y += (tb.y - b.y) * k;
    b.z += (tb.z - b.z) * k;
    b.s += (tb.s - b.s) * k;
    b.rot += (tb.rot - b.rot) * k;
    b.a += (tb.a - b.a) * k;
    b.reveal += (tb.reveal - b.reveal) * k;
  });
}

export function copyStage(src: StageState): StageState {
  return structuredClone(src);
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** Smoothstep of x between a and b. */
export const seg = (x: number, a: number, b: number) => smooth(clamp01((x - a) / (b - a)));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: readonly number[], b: readonly number[], t: number): Vec3 => [
  mix(a[0] ?? 0, b[0] ?? 0, t),
  mix(a[1] ?? 0, b[1] ?? 0, t),
  mix(a[2] ?? 0, b[2] ?? 0, t),
];
export function hexToVec3(hex: string): Vec3 {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Vec3;
}

/** Piecewise keyframes over x with smoothstep between neighbours. */
export function keyframes<T extends readonly number[]>(
  x: number,
  frames: readonly (readonly [number, T])[],
): number[] {
  const first = frames[0];
  if (!first) return [];
  if (x <= first[0]) return [...first[1]];
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i];
    const b = frames[i + 1];
    if (a && b && x <= b[0]) {
      const t = smooth(clamp01((x - a[0]) / (b[0] - a[0])));
      return a[1].map((v, j) => mix(v, b[1][j] ?? v, t));
    }
  }
  return [...(frames[frames.length - 1]?.[1] ?? first[1])];
}
