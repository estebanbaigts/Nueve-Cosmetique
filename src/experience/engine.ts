import { BY_SLOT } from '../data/products';
import { AdaptiveScale, pickQuality, type QualityProfile } from './gl/quality';
import { Renderer, SCREEN_PASS, type PointerState } from './gl/renderer';
import type { ProductLayer } from './products/ProductLayer';
import {
  clamp01,
  copyStage,
  dampStage,
  defaultStage,
  hexToVec3,
  smooth,
  type StageState,
  type TypeSpec,
} from './stage/stage';
import { drawLabelAtlas, TypeLayer } from './type/typeLayer';

export interface SceneCtx {
  /** Progress through the section (0 → 1). */
  pr: number;
  t: number;
  mobile: boolean;
  aspect: number;
  pointer: PointerState;
  reduced: boolean;
  /** The opening is playing (its timeline owns part of the stage). */
  intro: boolean;
}

/** A scene writes into the target stage and returns the text of the type layer. */
export type SceneFn = (st: StageState, ctx: SceneCtx) => TypeSpec | null;

interface Registration {
  el: HTMLElement;
  fn: () => SceneFn;
  page: boolean;
}

export interface EngineOptions {
  reduced: boolean;
  /** Fixed quality (packshot studio); otherwise picked from the device. */
  quality?: QualityProfile;
  /** Keep the drawing buffer so it can be read back (packshot studio). */
  preserve?: boolean;
  /** No damping, instant type changes: screenshots show each scene's target. */
  snap?: boolean;
  /** Keep the raymarched packages (no 3D models): `?models=off`. */
  noModels?: boolean;
}

export const HERO_WORDMARK: TypeSpec = { kind: 'wordmark', sp: 0.02, k: 1 };

const INTRO_END = 3.3;
/** Longest the opening waits for the Hydra Serum model (ms). */
const HERO_MODEL_WAIT = 4000;
const eo = (t: number) => 1 - Math.pow(1 - t, 3);
const bounce = (t: number) =>
  t < 0.7 ? eo(t / 0.7) : 1 - Math.sin(((t - 0.7) / 0.3) * Math.PI) * 0.06;
const keyOf = (spec: TypeSpec | null) => (spec ? JSON.stringify(spec) : '');

export function isMobile(): boolean {
  return window.innerWidth < 820 || window.innerWidth < window.innerHeight;
}

/**
 * Runs the frame loop: picks the scene under the middle of the viewport,
 * damps the stage toward it, plays the opening and the type transitions, and
 * renders. One instance lives for the whole visit.
 */
export class Engine {
  private renderer: Renderer;
  private readonly type = new TypeLayer();
  private readonly quality: QualityProfile;
  private readonly adaptive: AdaptiveScale;
  private readonly scenes = new Set<Registration>();
  private current = defaultStage();
  private fresh = true;
  private raf = 0;
  private last = 0;
  private time = 12;
  readonly pointer: PointerState = { x: 0, y: 0, vx: 0, vy: 0 };
  private intro: { start: number; revealed: boolean } | null = null;
  private shownKey = '';
  private shownSpec: TypeSpec | null = null;
  private fade = 1;
  private fontsReady = false;
  private dark = false;
  private introPlayed = false;
  onIntroReveal: () => void = () => undefined;
  /** Called if the shader fails to compile or link (after construction). */
  onFail: (error: Error) => void = () => undefined;
  private failed = false;
  private drawn = false;
  onIntroEnd: () => void = () => undefined;

  private readonly reduced: boolean;
  private readonly snap: boolean;
  private readonly noModels: boolean;
  private products: ProductLayer | null = null;
  private productsRequested = false;
  private productsFailed = false;
  private introRequested = 0;
  readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, options: EngineOptions) {
    this.canvas = canvas;
    this.reduced = options.reduced;
    this.snap = options.snap ?? false;
    this.noModels = options.noModels ?? false;
    this.quality =
      options.quality ??
      pickQuality(
        window.innerWidth,
        window.innerHeight,
        navigator as Navigator & { deviceMemory?: number },
      );
    this.adaptive = new AdaptiveScale(this.quality, window.devicePixelRatio || 1);
    const tints = BY_SLOT.map((p) => hexToVec3(p.tint));
    this.renderer = new Renderer(canvas, this.quality.tier, tints, options.preserve ?? false);
    this.resize();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
  }

  get tier() {
    return this.quality.tier;
  }
  private frames = 0;
  /** `?fps`: a small meter of the real frame rate, for checking a device. */
  private hud: FrameMeter | null =
    typeof location !== 'undefined' && new URLSearchParams(location.search).has('fps')
      ? new FrameMeter()
      : null;
  /** Rung of the adaptive ladder (0 = full quality) and effects level (diagnostics). */
  get adaptiveLevel() {
    return { level: this.adaptive.level, effects: this.adaptive.effects };
  }
  get frameCount() {
    return this.frames;
  }
  get hasFonts() {
    return this.fontsReady;
  }
  /** Shader time, in seconds (frozen with reduced motion). */
  get now() {
    return this.time;
  }
  /** Resolution of the screen layers and of the world, in device px per CSS px (diagnostics). */
  get resolution() {
    return this.adaptive.resolution();
  }
  /** Number of real product models ready to be drawn (0 until the layer has loaded them). */
  get modelsReady() {
    return this.products?.readyCount ?? 0;
  }
  /** Base radii of the loaded models (diagnostics). */
  get footprints(): number[] {
    return Array.from(this.products?.footprints ?? []);
  }

  /**
   * Loads the product layer (three.js and the models) once the opening is done,
   * so the first seconds stay as light as before. Failures leave the raymarched
   * packages in place.
   */
  private requestProducts(): void {
    if (this.productsRequested || this.noModels) return;
    this.productsRequested = true;
    void import('./products/ProductLayer')
      .then(({ ProductLayer }) => {
        const layer = new ProductLayer(this.renderer.gl, this.canvas, {
          tier: this.quality.tier,
          instant: this.snap || this.reduced,
        });
        this.products = layer;
        layer.setEffects(this.adaptive.effects);
        this.resize();
        layer.preload(0);
      })
      .catch((error: unknown) => {
        this.productsFailed = true;
        console.warn('NUVÉ: product layer unavailable, keeping the raymarched packages', error);
      });
  }

  register(el: HTMLElement, fn: () => SceneFn, page = false): () => void {
    const entry: Registration = { el, fn, page };
    this.scenes.add(entry);
    return () => this.scenes.delete(entry);
  }

  /** Fonts are needed by the type layer and the printed labels. */
  fontsLoaded(): void {
    this.fontsReady = true;
    this.renderer.uploadLabels(
      drawLabelAtlas(
        BY_SLOT.map((p) => ({ brand: 'NUVÉ', name: p.name, volume: `${p.volumeMl} ml` })),
      ),
    );
    this.redrawType(this.shownSpec);
  }

  /**
   * Plays the opening once per visit. Returns false when it will not play
   * (reduced motion, already played): the caller shows the revealed state.
   */
  startIntro(): boolean {
    if (this.reduced || this.introPlayed) return false;
    this.introPlayed = true;
    this.intro = { start: this.last, revealed: false };
    this.introRequested = this.last;
    this.requestProducts();
    return true;
  }

  get introRunning(): boolean {
    return this.intro !== null;
  }

  skipIntro(): void {
    if (!this.intro) return;
    this.intro = null;
    const c = this.current;
    c.melt = 0;
    c.WR = 10;
    c.rip = [0, 0, -1];
    c.drop = [0, 0, 0];
    const b = c.bottles[0];
    if (b) b.reveal = 1;
    this.shownKey = keyOf(HERO_WORDMARK);
    this.shownSpec = HERO_WORDMARK;
    this.fade = 0;
    this.redrawType(HERO_WORDMARK);
    this.onIntroReveal();
    this.onIntroEnd();
  }

  start(): void {
    const loop = (now: number) => {
      if (!this.manualClock) this.frame(now);
      this.raf = requestAnimationFrame(loop);
    };
    this.last = performance.now();
    this.raf = requestAnimationFrame(loop);
  }

  dispose(): void {
    document.documentElement.classList.remove('gl-ready');
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointer);
    this.hud?.dispose();
    this.hud = null;
    this.products?.dispose();
    this.products = null;
    this.renderer.dispose();
  }

  private onPointer = (e: PointerEvent) => {
    const nx = (e.clientX - window.innerWidth / 2) / window.innerHeight;
    const ny = -(e.clientY - window.innerHeight / 2) / window.innerHeight;
    this.pointer.vx += nx - this.pointer.x;
    this.pointer.vy += ny - this.pointer.y;
    this.pointer.x = nx;
    this.pointer.y = ny;
  };

  private resizeTimer = 0;
  private onResize = () => {
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => this.resize(), 120);
  };

  /**
   * The canvas (type, its reflection, the product models) follows the device
   * pixel ratio; the world target has its own, adaptive resolution.
   */
  private resize(): void {
    this.adaptive.dpr = window.devicePixelRatio || 1;
    const res = this.adaptive.resolution();
    const px = (css: number, k: number) => Math.max(1, Math.round(css * k));
    const w = px(window.innerWidth, res.screen);
    const h = px(window.innerHeight, res.screen);
    this.renderer.setSize(
      w,
      h,
      px(window.innerWidth, res.world),
      px(window.innerHeight, res.world),
    );
    this.products?.setEffects(this.adaptive.effects);
    this.products?.setSize(w, h);
    this.type.resize(w, h);
    this.typeSize += 1;
    this.redrawType(this.shownSpec);
  }

  private introWordKey = '';
  /** Bumped on every resize: the type canvas is redrawn at its new size. */
  private typeSize = 0;

  private redrawType(spec: TypeSpec | null): void {
    if (!this.fontsReady) return;
    this.type.draw(spec, isMobile());
    this.renderer.uploadType(this.type.canvas);
  }

  private pickScene(): { reg: Registration; pr: number } | null {
    const mid = window.innerHeight / 2;
    let page: Registration | null = null;
    for (const reg of this.scenes) {
      if (reg.page) {
        page = reg;
        continue;
      }
      const r = reg.el.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) {
        const travel = r.height - window.innerHeight;
        const pr = travel > 1 ? clamp01(-r.top / travel) : clamp01((mid - r.top) / r.height);
        return { reg, pr };
      }
    }
    return page ? { reg: page, pr: 0 } : null;
  }

  /**
   * Development tooling (screenshots of motion in software rendering, where a
   * frame takes seconds): stops the real-time loop; `advance` then steps the
   * simulation on a virtual 60 Hz clock and draws only the last step.
   */
  private manualClock = false;
  private pendingDt = 0;
  setManualClock(on: boolean): void {
    this.manualClock = on;
    if (!on) this.last = performance.now();
  }
  advance(seconds: number, fps = 60): void {
    const step = 1000 / fps;
    const n = Math.max(1, Math.round(seconds * fps));
    for (let i = 0; i < n; i++) this.frame(this.last + step, i === n - 1);
  }

  private frame(now: number, draw = true): void {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.failed) return;
    let ready: boolean;
    try {
      ready = this.renderer.ready;
    } catch (error) {
      this.failed = true;
      this.onFail(error instanceof Error ? error : new Error(String(error)));
      return;
    }
    if (!ready) {
      // the opening starts with the first frame that can be drawn
      if (this.intro) this.intro.start = now;
      return;
    }
    if (!this.drawn) {
      this.drawn = true;
      document.documentElement.classList.add('gl-ready');
    }
    if (!this.reduced) this.time += dt;
    const mobile = isMobile();
    const ctx: SceneCtx = {
      pr: 0,
      t: this.time,
      mobile,
      aspect: window.innerWidth / window.innerHeight,
      pointer: this.pointer,
      reduced: this.reduced,
      intro: this.intro !== null,
    };
    const target = defaultStage();
    const active = this.pickScene();
    let spec: TypeSpec | null = null;
    if (active) {
      ctx.pr = active.pr;
      spec = active.reg.fn()(target, ctx);
    }
    // A light type ink means a dark picture: the DOM chrome follows.
    const ink = target.wInk;
    const dark = ink[0] * 0.3 + ink[1] * 0.59 + ink[2] * 0.11 > 0.5;
    if (dark !== this.dark) {
      this.dark = dark;
      document.documentElement.classList.toggle('tone-dark', dark);
    }
    if (this.fresh) {
      // Snap to the first real scene (pages are lazy: frames can run before any is registered).
      this.current = copyStage(target);
      this.fresh = !active;
    } else {
      // slow enough that a change of scene reads as one movement, never as a cut or a jolt
      dampStage(this.current, target, this.reduced || this.snap ? 1 : 1 - Math.exp(-dt * 3.2));
    }
    const st = this.current;

    if (this.intro) this.introStep((now - this.intro.start) / 1000, st, mobile);
    else this.typeTransition(spec, dt, st);

    this.pointer.vx *= 0.9;
    this.pointer.vy *= 0.9;
    const pointer = this.reduced ? { ...this.pointer, vx: 0, vy: 0 } : this.pointer;
    this.requestProducts();
    this.pendingDt += dt;
    if (!draw) return;
    const frameDt = this.pendingDt;
    this.pendingDt = 0;
    const layer = this.productsFailed ? null : this.products;
    if (layer?.active(st) && layer.backdropTarget) {
      try {
        const reflection = layer.renderReflection(st);
        this.renderer.render(st, this.time, pointer, window.innerHeight, this.type, {
          target: layer.backdropTarget,
          linear: true,
          hide: layer.hiddenSlots(st),
          foot: layer.footprints,
          reflection,
        });
        layer.render(st, this.time, frameDt);
      } catch (error) {
        this.productsFailed = true;
        console.warn('NUVÉ: product layer failed, keeping the raymarched packages', error);
        this.renderer.render(st, this.time, pointer, window.innerHeight, this.type, SCREEN_PASS);
      }
    } else {
      this.renderer.render(st, this.time, pointer, window.innerHeight, this.type, SCREEN_PASS);
    }
    this.frames += 1;
    this.hud?.tick(now, () => {
      const r = this.adaptive.resolution();
      return `${this.quality.tier} · rung ${this.adaptive.level} · world ${r.world.toFixed(2)} · screen ${r.screen.toFixed(2)}`;
    });
    if (!this.manualClock && this.adaptive.sample(dt)) this.resize();
  }

  /** Letters melt and dissolve out, the new text is drawn, then it solidifies. */
  private typeTransition(spec: TypeSpec | null, dt: number, st: StageState): void {
    const key = keyOf(spec);
    if (key !== this.shownKey) {
      if (!this.shownKey) this.fade = 1;
      this.fade = this.reduced || this.snap ? 1 : Math.min(1, this.fade + dt / 0.55);
      if (this.fade >= 1) {
        this.shownKey = key;
        this.shownSpec = spec;
        this.redrawType(spec);
      }
    } else {
      this.fade = this.reduced || this.snap ? 0 : Math.max(0, this.fade - dt / 0.9);
    }
    const f = smooth(this.fade);
    st.melt = Math.min(1, st.melt + f * 0.85);
    st.wTh += f * 0.55;
    if (!this.shownKey) st.wA = 0;
  }

  /** The hero model is loaded, failed, or has kept the opening waiting long enough. */
  private heroModelSettled(): boolean {
    if (this.noModels || this.productsFailed) return true;
    if (this.last - this.introRequested > HERO_MODEL_WAIT) return true;
    return this.products?.settled(0) ?? false;
  }

  /** The opening, with the timings of the approved prototype. */
  private introStep(et: number, st: StageState, mobile: boolean): void {
    if (this.intro && (!this.fontsReady || !this.heroModelSettled())) {
      // The timeline waits for the display face (the word must never appear in a
      // fallback font) and for the real Hydra Serum model, so the dropper of the
      // opening is the product itself; after a few seconds it goes on without it.
      this.intro.start = this.last;
      et = 0;
    }
    const cyP = 0.5 - (mobile ? 0.3 : 0.47);
    const cl = clamp01;
    st.drop = et < 0.75 ? [0, 0.62 + (cyP - 0.62) * (et / 0.75) ** 2, 0.032] : [0, 0, 0];
    st.rip = et > 0.75 && et < 5 ? [0, cyP, et - 0.75] : [0, 0, -1];
    st.WR = et < 0.75 ? 0 : (et - 0.75) * 1.5;
    st.melt = 1 - smooth(cl((et - 0.9) / 1.8));
    st.wTh = 0;
    st.wA = 1;
    const sp = -0.36 + 0.38 * eo(cl((et - 0.8) / 1.9));
    const k0 = cl((et - 2.2) / 0.7);
    const k = k0 ? bounce(k0) : 0;
    const b = st.bottles[0];
    if (b) b.reveal = smooth(cl((et - 1.5) / 1.7));
    // once the word has set, the fluid below it settles into a mirror of water
    st.flA = smooth(cl((et - 2.3) / 1.0));
    // the full-screen type canvas is redrawn and uploaded only when the word moves
    // (its letters spread from 0.8 s to 2.7 s, the accent drops until 2.9 s)
    const wordKey = `${sp.toFixed(5)}:${k.toFixed(5)}:${mobile}:${this.typeSize}`;
    if (this.fontsReady && wordKey !== this.introWordKey) {
      this.introWordKey = wordKey;
      this.type.draw({ kind: 'wordmark', sp, k }, mobile);
      this.renderer.uploadType(this.type.canvas);
    }
    if (this.intro && et > 2.6 && !this.intro.revealed) {
      this.intro.revealed = true;
      this.onIntroReveal();
    }
    if (et > INTRO_END) {
      this.intro = null;
      st.melt = 0;
      st.WR = 10;
      st.rip = [0, 0, -1];
      st.drop = [0, 0, 0];
      if (b) b.reveal = 1;
      this.shownKey = keyOf(HERO_WORDMARK);
      this.shownSpec = HERO_WORDMARK;
      this.fade = 0;
      this.redrawType(HERO_WORDMARK);
      this.onIntroEnd();
    }
  }
}

/**
 * `?fps`: frames per second and the slowest frame of the last half second,
 * with the quality the adaptive loop has settled on. Not shown otherwise.
 */
class FrameMeter {
  private readonly el = document.createElement('div');
  private count = 0;
  private worst = 0;
  private since = 0;
  private prev = 0;
  constructor() {
    const el = this.el;
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText =
      'position:fixed;left:8px;bottom:8px;z-index:9999;padding:4px 8px;font:11px/1.4 ui-monospace,monospace;' +
      'background:rgba(20,16,18,.72);color:#fbf1e2;border-radius:4px;pointer-events:none;white-space:pre';
    document.body.appendChild(el);
  }
  tick(now: number, detail: () => string): void {
    if (this.prev) this.worst = Math.max(this.worst, now - this.prev);
    this.prev = now;
    this.count += 1;
    if (!this.since) this.since = now;
    const span = now - this.since;
    if (span < 500) return;
    const fps = (this.count * 1000) / span;
    this.el.textContent = `${fps.toFixed(0)} fps · worst ${this.worst.toFixed(1)} ms\n${detail()}`;
    this.count = 0;
    this.worst = 0;
    this.since = now;
  }
  dispose(): void {
    this.el.remove();
  }
}
