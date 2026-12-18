/**
 * Quality is split in two, because the picture has two kinds of content.
 *
 * - The **world** (fluid, water, matters, raymarched glass) is soft by nature
 *   and is the costly part: its resolution adapts to the device, from the
 *   tier's starting value down to `minWorld`, from measured frame times. It is
 *   enlarged to the screen with a Catmull-Rom filter (composite.glsl), so a
 *   world at 0.65 of the screen still reads crisp.
 * - The **screen** (type, its reflection, the product models' edges) must stay
 *   sharp: it is drawn at the device pixel ratio up to `maxDpr` and is never
 *   lowered by the adaptive loop (see `ladder`) on the high and medium tiers (text is never
 *   blurred to save time). Only the low tier may give it up, never below one
 *   device pixel per CSS pixel.
 *
 * Tiers also select shader defines (fbm octaves, raymarch steps, layers of the
 * milk volume, bottle reflections in the pool) and the product layer's
 * reflection and transmission resolutions.
 */
export type QualityTier = 'high' | 'medium' | 'low';

export interface QualityProfile {
  tier: QualityTier;
  /** World resolution, in device pixels per CSS pixel, before adaptation. */
  world: number;
  /** Lowest world resolution the adaptive loop may reach (device px per CSS px). */
  minWorld: number;
  /** Highest device pixel ratio of the screen layers (type, models). */
  maxDpr: number;
  /** Fixed by `?gl=`: no adaptation. */
  fixed?: boolean;
}

interface NavigatorHints {
  deviceMemory?: number;
  hardwareConcurrency?: number;
  connection?: { saveData?: boolean };
}

export function pickQuality(width: number, height: number, nav: NavigatorHints): QualityProfile {
  const small = width < 820 || width < height;
  const memory = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  if (nav.connection?.saveData || memory <= 2 || cores <= 2)
    return { tier: 'low', world: 0.75, minWorld: 0.5, maxDpr: 1.5 };
  if (small) return { tier: 'medium', world: 1, minWorld: 0.6, maxDpr: 2 };
  return { tier: 'high', world: 1.25, minWorld: 0.65, maxDpr: 2 };
}

/** Resolution of the two layers, in device pixels per CSS pixel. */
export interface Resolution {
  screen: number;
  world: number;
}

/**
 * How much the product layer may spend: 0 = the tier's full reflection and
 * transmission resolutions, 1 = reduced (barely visible: the water bends and
 * softens the reflection), 2 = no mirrored pass at all (the models are no
 * longer reflected in the water; the shader's contact shading stays).
 */
export type EffectsLevel = 0 | 1 | 2;

interface Rung {
  world: number;
  effects: EffectsLevel;
  screen: number;
}

/**
 * Adapts the cost of a frame to the measured frame time, along a ladder of
 * rungs ordered from the least to the most visible sacrifice:
 *   1. the product layer's mirrored pass and transmission are reduced;
 *   2. the world (soft by nature, enlarged with a Catmull-Rom filter) goes
 *      down in steps of a tenth to its floor;
 *   3. the models' reflection in the water is given up;
 *   4. on the low tier only, the screen layers, never below one device pixel
 *      per CSS pixel. On the high and medium tiers the type is never blurred.
 *
 * It must react fast (a slow device should not stutter for long) and must not
 * oscillate (a change of resolution is itself a hitch):
 * - frames are averaged over windows of 24 (about 0.4 s at 60 Hz), leaving
 *   out the three slowest;
 * - one slow window steps down; a very slow one (over 1.6× the budget) jumps
 *   two or three rungs at once;
 * - stepping up takes five fast windows in a row (under 0.6× the budget), one
 *   rung at a time, and a rung that proved too slow is not tried again for a
 *   while, longer each time (it would only stutter again);
 * - the window that follows a change is ignored (the change itself costs).
 */
export class AdaptiveScale {
  private readonly window: number[] = [];
  private fast = 0;
  private skip = 0;
  private rung = 0;
  /** Rungs that were too slow: not tried again before `holdUntil` windows. */
  private ceiling = 0;
  private hold = 0;
  private holdLength = 50;
  private readonly rungs: Rung[];
  private readonly profile: QualityProfile;
  private readonly budget: number;
  /** Device pixel ratio of the screen (updated on resize: zoom, moving windows). */
  dpr: number;
  // budget: an average frame above 18 ms (under ~55 fps) is too slow
  constructor(profile: QualityProfile, dpr: number, budget = 0.018) {
    this.profile = profile;
    this.dpr = dpr;
    this.budget = budget;
    this.rungs = ladder(profile);
  }

  /** Index of the current rung (0 = full quality; diagnostics and tests). */
  get level(): number {
    return this.rung;
  }

  get effects(): EffectsLevel {
    return this.rungs[this.rung]?.effects ?? 0;
  }

  resolution(): Resolution {
    const p = this.profile;
    const r = this.rungs[this.rung] ?? { world: 1, screen: 1, effects: 0 };
    // a forced profile (tests in software rendering) may go below one pixel per CSS pixel
    const floor = p.fixed ? Math.min(1, p.maxDpr) : 1;
    const screen = Math.max(floor, Math.min(this.dpr, p.maxDpr) * r.screen);
    const top = Math.min(p.world, screen);
    const world = Math.max(Math.min(p.minWorld, top), top * r.world);
    return { screen, world };
  }

  /** Returns true when the resolution or the effects level changed. */
  sample(dt: number): boolean {
    if (this.profile.fixed) return false;
    this.window.push(dt);
    if (this.window.length < 24) return false;
    // the three slowest frames are left out: a one-off hitch (a model or a
    // texture arriving, a garbage collection) is not a slow device
    const avg = trimmedMean(this.window, 3);
    this.window.length = 0;
    if (this.hold > 0) this.hold -= 1;
    else this.ceiling = 0;
    if (this.skip > 0) {
      this.skip -= 1;
      return false;
    }
    const last = this.rungs.length - 1;
    let next = this.rung;
    if (avg > this.budget) {
      this.fast = 0;
      const jump = avg > this.budget * 2.4 ? 3 : avg > this.budget * 1.6 ? 2 : 1;
      next = Math.min(last, this.rung + jump);
      // the rung we leave was too slow: stay below it for a while (about 20 s,
      // then twice as long each time it proves too slow again, up to 5 min)
      this.ceiling = next;
      this.hold = this.holdLength;
      this.holdLength = Math.min(800, this.holdLength * 2);
    } else if (avg < this.budget * 0.6) {
      this.fast += 1;
      if (this.fast >= 5) {
        this.fast = 0;
        const up = this.rung - 1;
        if (up >= 0 && !(this.hold > 0 && up < this.ceiling)) next = up;
      }
    } else {
      this.fast = 0;
    }
    if (next === this.rung) return false;
    this.rung = next;
    this.skip = 1;
    return true;
  }
}

function trimmedMean(values: number[], drop: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const kept = sorted.slice(0, Math.max(1, sorted.length - drop));
  return kept.reduce((a, b) => a + b, 0) / kept.length;
}

/** The rungs of a profile, from full quality to the cheapest frame. */
export function ladder(p: QualityProfile): Rung[] {
  const rungs: Rung[] = [{ world: 1, effects: 0, screen: 1 }];
  rungs.push({ world: 1, effects: 1, screen: 1 });
  // the world, a tenth at a time, down to its floor (relative to its top)
  const floor = Math.min(1, p.minWorld / Math.max(p.world, 1e-3));
  for (let k = 0.9; k > floor + 1e-3; k -= 0.1)
    rungs.push({ world: Math.round(k * 100) / 100, effects: 1, screen: 1 });
  rungs.push({ world: floor, effects: 1, screen: 1 });
  rungs.push({ world: floor, effects: 2, screen: 1 });
  if (p.tier === 'low')
    for (const screen of [0.85, 0.7, 0.55]) rungs.push({ world: floor, effects: 2, screen });
  return rungs;
}

export function webgl2Available(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

/**
 * `?gl=low:0.4` forces a tier and a fixed world resolution (device px per CSS
 * px); a third value fixes the screen layers too (`?gl=low:0.25:0.5`, used by
 * the end-to-end tests, where the browser renders in software).
 */
export function qualityFromQuery(search: string): QualityProfile | undefined {
  const raw = new URLSearchParams(search).get('gl');
  if (!raw) return undefined;
  const [tier, scale, screen] = raw.split(':');
  if (tier !== 'low' && tier !== 'medium' && tier !== 'high') return undefined;
  const s = Number(scale);
  const world = Number.isFinite(s) && s > 0 ? Math.min(2, s) : 1;
  const sc = Number(screen);
  const maxDpr = Number.isFinite(sc) && sc > 0 ? Math.min(2, sc) : 2;
  return { tier, world, minWorld: world, maxDpr, fixed: true };
}
