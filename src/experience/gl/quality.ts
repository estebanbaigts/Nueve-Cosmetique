/**
 * Quality tiers select shader defines (fbm octaves, raymarch steps, bottle
 * reflections in the pool) and the starting render scale. The scale is then
 * adjusted from measured frame times (see AdaptiveScale).
 */
export type QualityTier = 'high' | 'medium' | 'low';

export interface QualityProfile {
  tier: QualityTier;
  /** Fraction of the device pixel ratio used for the drawing buffer. */
  scale: number;
  maxDpr: number;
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
    return { tier: 'low', scale: 0.6, maxDpr: 1 };
  if (small) return { tier: 'medium', scale: 0.7, maxDpr: 1.5 };
  return { tier: 'high', scale: 1, maxDpr: 1.5 };
}

/** Lowers the render scale when the average frame time stays above budget. */
export class AdaptiveScale {
  private acc = 0;
  private frames = 0;
  scale: number;
  private readonly min: number;
  private readonly budget: number;
  constructor(scale: number, min = 0.5, budget = 0.03) {
    this.scale = scale;
    this.min = min;
    this.budget = budget;
  }

  /** Returns true when the scale changed. */
  sample(dt: number): boolean {
    this.acc += dt;
    this.frames += 1;
    if (this.frames < 90) return false;
    const avg = this.acc / this.frames;
    this.acc = 0;
    this.frames = 0;
    if (avg > this.budget && this.scale > this.min) {
      this.scale = Math.max(this.min, this.scale - 0.15);
      return true;
    }
    return false;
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
 * `?gl=low:0.4` forces a tier and a fixed scale (used by the screenshot and
 * packshot scripts, where the browser renders in software).
 */
export function qualityFromQuery(search: string): QualityProfile | undefined {
  const raw = new URLSearchParams(search).get('gl');
  if (!raw) return undefined;
  const [tier, scale] = raw.split(':');
  if (tier !== 'low' && tier !== 'medium' && tier !== 'high') return undefined;
  const s = Number(scale);
  return { tier, scale: Number.isFinite(s) && s > 0 ? Math.min(2, s) : 1, maxDpr: 2 };
}
