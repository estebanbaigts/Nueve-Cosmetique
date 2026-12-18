/**
 * Quality is split in two, because the picture has two kinds of content.
 *
 * - The **world** (fluid, water, matters, raymarched glass) is soft by nature
 *   and is the costly part: its resolution adapts to the device, from the
 *   tier's starting value down to `minWorld`, from measured frame times. It is
 *   enlarged to the screen with a Catmull-Rom filter (composite.glsl), so a
 *   world at 0.75 of the screen still reads crisp.
 * - The **screen** (type, its reflection, the product models' edges) must stay
 *   sharp: it is drawn at the device pixel ratio up to `maxDpr` and is never
 *   lowered by the adaptive loop on the high and medium tiers (text is never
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
    return { tier: 'low', world: 0.85, minWorld: 0.55, maxDpr: 1.5 };
  if (small) return { tier: 'medium', world: 1.25, minWorld: 0.7, maxDpr: 2 };
  return { tier: 'high', world: 1.5, minWorld: 0.75, maxDpr: 2 };
}

/** Resolution of the two layers, in device pixels per CSS pixel. */
export interface Resolution {
  screen: number;
  world: number;
}

/**
 * Adapts the resolution to the measured frame time. Changes are rare and
 * small, so they do not show while scrolling:
 * - a window of 45 frames is averaged; the resolution only drops after two
 *   slow windows in a row, and only rises after four fast ones;
 * - the window that follows a change is ignored (the change itself costs);
 * - the world moves first, in steps of a tenth, down to its floor;
 * - the screen layers move only on the low tier, and never below 1.
 */
export class AdaptiveScale {
  private acc = 0;
  private frames = 0;
  private worldK = 1;
  private screenK = 1;
  private slow = 0;
  private fast = 0;
  private skip = 0;
  private readonly profile: QualityProfile;
  private readonly budget: number;
  /** Device pixel ratio of the screen (updated on resize: zoom, moving windows). */
  dpr: number;
  // budget: an average frame above 18 ms (under ~55 fps) lowers the resolution
  constructor(profile: QualityProfile, dpr: number, budget = 0.018) {
    this.profile = profile;
    this.dpr = dpr;
    this.budget = budget;
  }

  resolution(): Resolution {
    const p = this.profile;
    // a forced profile (tests in software rendering) may go below one pixel per CSS pixel
    const floor = p.fixed ? Math.min(1, p.maxDpr) : 1;
    const screen = Math.max(floor, Math.min(this.dpr, p.maxDpr) * this.screenK);
    const top = Math.min(p.world, screen);
    const world = Math.max(Math.min(p.minWorld, top), top * this.worldK);
    return { screen, world };
  }

  /** Returns true when the resolution changed. */
  sample(dt: number): boolean {
    if (this.profile.fixed) return false;
    this.acc += dt;
    this.frames += 1;
    if (this.frames < 45) return false;
    const avg = this.acc / this.frames;
    this.acc = 0;
    this.frames = 0;
    if (this.skip > 0) {
      this.skip -= 1;
      return false;
    }
    const before = this.resolution();
    if (avg > this.budget) {
      this.fast = 0;
      this.slow += 1;
      if (this.slow < 2) return false;
      this.slow = 0;
      if (before.world > this.profile.minWorld + 1e-3)
        this.worldK = Math.max(0.1, this.worldK - 0.1);
      else if (this.profile.tier === 'low') this.screenK = Math.max(0.5, this.screenK - 0.15);
    } else if (avg < this.budget * 0.6) {
      this.slow = 0;
      this.fast += 1;
      if (this.fast < 4) return false;
      this.fast = 0;
      if (this.screenK < 1) this.screenK = Math.min(1, this.screenK + 0.15);
      else this.worldK = Math.min(1, this.worldK + 0.05);
    } else {
      this.slow = 0;
      this.fast = 0;
    }
    const after = this.resolution();
    const changed = after.world !== before.world || after.screen !== before.screen;
    if (changed) this.skip = 1;
    return changed;
  }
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
