import {
  DirectionalLight,
  Group,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  Plane,
  Scene,
  SRGBColorSpace,
  type Texture,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import type { EffectsLevel, QualityTier } from '../gl/quality';
import type { StageState } from '../stage/stage';
import { PRODUCT_ASSETS, type ProductAsset } from './assets';
import { fetchModel, loadProductModel, type ProductModel } from './loader';
import { createWorldUniforms, type WorldUniforms } from './materials';
import { createStudioEnvironment } from './studioEnvironment';

/**
 * The product layer: the five NUVÉ packages as real 3D models, drawn with
 * three.js in the same WebGL2 context as the shader world.
 *
 * Each frame where the scene shows products:
 * 1. `renderReflection` draws the models mirrored under the water plane into
 *    a small transparent target (their reflection);
 * 2. the engine composes the picture (world, title, the title's reflection,
 *    the models' reflection, grain) into `backdrop`, an sRGB target at screen
 *    resolution, with the packages themselves left out;
 * 3. `render` draws that picture as the scene background and the models over
 *    it, with the camera and the transforms of the same StageState. Glass
 *    refracts the backdrop (three's transmission pass), liquids sample it
 *    directly (see materials.ts), and the contact shadows and ripples of the
 *    pool are computed by the shader from the package positions, so the
 *    models sit in the water.
 *
 * The layer is loaded after the opening (dynamic import). Until a model has
 * arrived, its slot keeps the raymarched package; when it arrives it
 * dissolves in.
 */
const SWAP_IN = 0.9; // seconds of the dissolve when a model replaces the raymarched package

interface Slot {
  asset: ProductAsset;
  model: ProductModel | null;
  holder: Group;
  loading: boolean;
  since: number;
  /** A load was attempted (and is over when loading is false). */
  tried: boolean;
}

export interface ProductLayerOptions {
  tier: QualityTier;
  /** Models appear at once instead of dissolving in (screenshots, packshots). */
  instant?: boolean;
}

export class ProductLayer {
  readonly three: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 0.05, 60);
  private readonly backdrop: WebGLRenderTarget;
  /** The models mirrored under the surface (null on the low tier). */
  private readonly mirror: WebGLRenderTarget | null;
  private readonly world: WorldUniforms = createWorldUniforms();
  private readonly env: Texture;
  private readonly rim = new DirectionalLight('#ffe6c8', 0);
  private readonly floor = new Plane(new Vector3(0, 1, 0), 10);
  private readonly slots: Slot[];
  private readonly hide = new Float32Array(5);
  /** Base radius of each slot's model (local units), for the pool shader. */
  readonly footprints = new Float32Array(5);
  private readonly background: Mesh<PlaneGeometry, ShaderMaterial>;
  private framebuffer: WebGLFramebuffer | null = null;
  private clock = 0;
  private disposed = false;
  private readonly instant: boolean;
  /** Size of the mirrored pass relative to the screen, and of the transmission pass, at full quality. */
  private readonly mirrorBase: number;
  private readonly transmissionBase: number;
  private mirrorScale: number;
  /** See EffectsLevel (quality.ts): 2 = the models are not reflected in the water. */
  private effects: EffectsLevel = 0;
  private width = 1;
  private height = 1;

  constructor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, options: ProductLayerOptions) {
    this.instant = options.instant ?? false;
    this.mirrorBase = options.tier === 'high' ? 0.5 : 1 / 3;
    this.mirrorScale = this.mirrorBase;
    this.three = new WebGLRenderer({ canvas, context: gl, antialias: false });
    const r = this.three;
    r.autoClear = true;
    r.outputColorSpace = SRGBColorSpace;
    r.toneMapping = NeutralToneMapping;
    r.toneMappingExposure = 1;
    r.localClippingEnabled = true;
    r.setPixelRatio(1);
    // The transmission pass is the costliest part. What it shows through the
    // glass is the label behind and the world: three quarters of the screen on
    // the high tier keeps the refracted type legible, half elsewhere.
    this.transmissionBase = options.tier === 'high' ? 0.75 : 0.5;
    r.transmissionResolutionScale = this.transmissionBase;
    this.backdrop = new WebGLRenderTarget(1, 1, {
      colorSpace: SRGBColorSpace,
      depthBuffer: false,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      generateMipmaps: false,
    });
    this.mirror =
      options.tier === 'low'
        ? null
        : new WebGLRenderTarget(1, 1, {
            colorSpace: SRGBColorSpace,
            minFilter: LinearFilter,
            magFilter: LinearFilter,
            generateMipmaps: false,
          });
    this.world.texture.value = this.backdrop.texture;
    // The backdrop is a full-screen quad rather than scene.background: it is part of
    // what glass refracts. The depth of field is already in it (composite.glsl).
    this.background = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        uniforms: { map: this.world.texture },
        vertexShader:
          'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, .9999, 1.); }',
        fragmentShader: `uniform sampler2D map; varying vec2 vUv;
          void main(){
            gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.);
            #include <colorspace_fragment>
          }`,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.background.frustumCulled = false;
    this.background.renderOrder = -1000;
    this.scene.add(this.background);
    this.env = createStudioEnvironment(r);
    this.scene.environment = this.env;
    this.rim.position.set(0, 2, -4);
    this.scene.add(this.rim);
    this.slots = PRODUCT_ASSETS.map((asset) => {
      const holder = new Group();
      holder.visible = false;
      this.scene.add(holder);
      return { asset, model: null, holder, loading: false, tried: false, since: 0 };
    }).sort((a, b) => a.asset.slot - b.asset.slot);
    r.resetState();
  }

  /** Starts downloading the models, `first` (a slot) before the others. */
  preload(first = 0): void {
    const order = [...this.slots].sort((a, b) =>
      a.asset.slot === first ? -1 : b.asset.slot === first ? 1 : 0,
    );
    // one after the other: the hero arrives first and the network is never saturated
    void order.reduce<Promise<unknown>>(
      (chain, slot) => chain.then(() => this.load(slot)),
      Promise.resolve(),
    );
  }

  private async load(slot: Slot): Promise<void> {
    if (slot.loading || slot.model || this.disposed) return;
    slot.loading = true;
    slot.tried = true;
    try {
      await fetchModel(slot.asset);
      const model = await loadProductModel(slot.asset, { world: this.world });
      if (this.disposed) {
        model.dispose();
        return;
      }
      model.root.traverse((o) => {
        const m = (o as { material?: { clippingPlanes: Plane[] | null } }).material;
        if (m) m.clippingPlanes = [this.floor];
      });
      // compile now rather than on the first visible frame
      slot.holder.add(model.root);
      slot.holder.visible = true;
      await this.three.compileAsync(this.scene, this.camera).catch(() => undefined);
      slot.holder.visible = false;
      this.three.resetState();
      slot.model = model;
      slot.since = this.clock;
      this.footprints[slot.asset.slot] = model.footprint;
    } catch (error) {
      // the raymarched package stays in place
      console.warn(`NUVÉ: model ${slot.asset.product} unavailable`, error);
    } finally {
      slot.loading = false;
    }
  }

  /** Is the model of this slot loaded (or out of reach: the raymarched package stays)? */
  settled(slot: number): boolean {
    const s = this.slots.find((x) => x.asset.slot === slot);
    return !s || s.model !== null || (!s.loading && s.tried);
  }

  get readyCount(): number {
    return this.slots.filter((s) => s.model).length;
  }

  /** Does this frame show at least one real model? */
  active(st: StageState): boolean {
    if (st.glb < 0.5) return false;
    return this.slots.some((s) => s.model && (st.bottles[s.asset.slot]?.a ?? 0) > 0.003);
  }

  /** Slots the shader must leave out (their model is drawn here). */
  hiddenSlots(st: StageState): Float32Array {
    for (const s of this.slots) this.hide[s.asset.slot] = st.glb > 0.5 && s.model ? 1 : 0;
    return this.hide;
  }

  get backdropTarget(): WebGLFramebuffer | null {
    return this.framebuffer;
  }

  /**
   * Lowers what the layer spends when the device is slow (driven by the
   * adaptive loop): the mirrored pass and the transmission pass are reduced
   * by a third, then the mirrored pass is given up.
   */
  setEffects(level: EffectsLevel): void {
    if (level === this.effects) return;
    this.effects = level;
    const k = level === 0 ? 1 : 2 / 3;
    this.three.transmissionResolutionScale = this.transmissionBase * k;
    this.mirrorScale = this.mirrorBase * k;
    this.setSize(this.width, this.height);
  }

  setSize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    const r = this.three;
    r.setSize(width, height, false);
    this.backdrop.setSize(width, height);
    // half (high tier) or a third of the screen: the reflection is bent and softened by the water
    const k = this.mirrorScale;
    this.mirror?.setSize(Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k)));
    this.mirrorFresh = false;
    this.world.resolution.value.set(width, height);
    // make three allocate the target, then hand its framebuffer to the shader pass
    r.setRenderTarget(this.backdrop);
    r.setRenderTarget(null);
    const props = r.properties.get(this.backdrop) as { __webglFramebuffer?: WebGLFramebuffer };
    this.framebuffer = props.__webglFramebuffer ?? null;
    this.camera.aspect = width / Math.max(height, 1);
    r.resetState();
  }

  /** Camera, light and the transform of every model for this frame. */
  private place(st: StageState): boolean {
    // the shader camera: focal length camF over a screen one unit tall
    const cam = this.camera;
    cam.fov = (2 * Math.atan(0.5 / Math.max(st.camF, 0.1)) * 180) / Math.PI;
    cam.position.set(st.camP[0], st.camP[1], st.camP[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(st.camT[0], st.camT[1], st.camT[2]);
    cam.updateProjectionMatrix();
    // the studio turns with the light of the scene; a warm rim for backlit moments
    this.scene.environmentRotation.set(0, -st.lightA, 0);
    this.scene.environmentIntensity = 1 - 0.3 * st.deep;
    this.rim.intensity = st.back * 2.5;
    let any = false;
    for (const s of this.slots) {
      const b = st.bottles[s.asset.slot];
      const m = s.model;
      if (!b || !m || st.glb < 0.5 || b.a < 0.003) {
        s.holder.visible = false;
        continue;
      }
      any = true;
      s.holder.visible = true;
      s.holder.position.set(b.x, b.y, b.z);
      s.holder.scale.setScalar(Math.max(b.s, 1e-3));
      s.holder.rotation.set(0, -b.rot, 0);
      const swap = this.instant ? 1 : Math.min(1, (this.clock - s.since) / SWAP_IN);
      m.reveal.value = Math.min(b.reveal, b.a, swap * swap * (3 - 2 * swap));
    }
    return any;
  }

  /**
   * Draws the models mirrored under the water plane (scale −1 in y about the
   * surface, cut above it) into a small transparent target. Seen with the same
   * camera, that picture is exactly what a flat water surface reflects; the
   * composition bends it with the water's normals. Returns null when there is
   * nothing to reflect.
   */
  renderReflection(st: StageState): WebGLTexture | null {
    const target = this.mirror;
    if (!target || this.effects >= 2 || st.flA < 0.5 || !this.place(st)) {
      this.mirrorFresh = false;
      return null;
    }
    const r = this.three;
    // reduced effects: the reflection is drawn every other frame (the water bends
    // and blurs it; one frame of delay does not show)
    this.mirrorTick += 1;
    if (this.effects >= 1 && this.mirrorFresh && this.mirrorTick % 2 === 1)
      return this.mirrorTexture();
    r.resetState();
    for (const s of this.slots) {
      if (!s.holder.visible) continue;
      s.holder.position.y = 2 * st.flY - s.holder.position.y;
      s.holder.scale.y = -s.holder.scale.y;
    }
    this.background.visible = false;
    this.floor.normal.set(0, -1, 0);
    this.floor.constant = st.flY;
    r.setClearColor(0x000000, 0);
    r.setRenderTarget(target);
    const scale = r.transmissionResolutionScale;
    r.transmissionResolutionScale = 0.25;
    r.render(this.scene, this.camera);
    r.transmissionResolutionScale = scale;
    r.setRenderTarget(null);
    r.setClearColor(0x000000, 1);
    this.floor.normal.set(0, 1, 0);
    this.background.visible = true;
    r.resetState();
    this.mirrorFresh = true;
    return this.mirrorTexture();
  }

  private mirrorTick = 0;
  /** The mirror target holds a picture of the current size. */
  private mirrorFresh = false;
  private mirrorTexture(): WebGLTexture | null {
    if (!this.mirror) return null;
    const tex = (
      this.three.properties.get(this.mirror.texture) as { __webglTexture?: WebGLTexture }
    ).__webglTexture;
    return tex ?? null;
  }

  /** Draws the models over the backdrop (call right after the composition pass). */
  render(st: StageState, time: number, dt: number): void {
    const r = this.three;
    r.resetState();
    this.clock += dt;
    this.world.time.value = time;
    this.world.back.value = st.back;
    this.world.blur.value = st.dof;
    this.place(st);
    // below the water surface the packages are cut (they emerge from the pool)
    this.floor.normal.set(0, 1, 0);
    this.floor.constant = st.flA > 0.5 ? -st.flY : 50;
    r.setRenderTarget(null);
    r.render(this.scene, this.camera);
  }

  dispose(): void {
    this.disposed = true;
    for (const s of this.slots) s.model?.dispose();
    this.backdrop.dispose();
    this.mirror?.dispose();
    this.background.geometry.dispose();
    this.background.material.dispose();
    this.env.dispose();
    this.three.dispose();
  }
}
