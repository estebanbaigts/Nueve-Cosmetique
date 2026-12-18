import common from './shaders/common.glsl?raw';
import composite from './shaders/composite.glsl?raw';
import main from './shaders/main.glsl?raw';
import objects from './shaders/objects.glsl?raw';
import studio from './shaders/studio.glsl?raw';
import surfaces from './shaders/surfaces.glsl?raw';
import type { QualityTier } from './quality';
import type { StageState } from '../stage/stage';

const VERTEX = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0., 1.); }`;

const TIER_DEFINES: Record<QualityTier, string> = {
  high: '#define OCT 4\n#define STEPS 90\n#define REFLECT 1\n#define MLAYERS 5\n',
  medium: '#define OCT 4\n#define STEPS 72\n#define REFLECT 0\n#define MLAYERS 4\n',
  low: '#define OCT 3\n#define STEPS 56\n#define REFLECT 0\n#define MLAYERS 3\n',
};

export function fragmentSource(tier: QualityTier): string {
  return `#version 300 es\n${TIER_DEFINES[tier]}${common}\n${surfaces}\n${objects}\n${studio}\n${main}`;
}

export function compositeSource(): string {
  return `#version 300 es\n${composite}`;
}

const WORLD_UNIFORMS = [
  'R',
  'T',
  'M',
  'MV',
  'W',
  'melt',
  'WR',
  'wTh',
  'wA',
  'wWarp',
  'S',
  'wInk',
  'drop',
  'rip',
  'LBL',
  'bgT',
  'bgA',
  'deep',
  'mW',
  'clar',
  'ptr',
  'halo',
  'camP',
  'camT',
  'camF',
  'flA',
  'flY',
  'rip2',
  'lightA',
  'back',
  'bub',
  'tilt',
  'bP',
  'bR',
  'bL',
  'dropW',
  'bHide',
  'bFoot',
] as const;
type WorldUniform = (typeof WORLD_UNIFORMS)[number];
const ARRAYS = new Set<string>(['bP', 'bR', 'bL', 'bHide', 'bFoot']);

const COMPOSITE_UNIFORMS = [
  'R',
  'WORLD',
  'SURF',
  'W',
  'REFL',
  'reflOn',
  'melt',
  'WR',
  'wTh',
  'wA',
  'wWarp',
  'S',
  'gloss',
  'wInk',
  'rip',
  'dof',
  'grain',
  'lin',
  'refA',
  'wLine',
  'camP',
  'camT',
  'camF',
  'flY',
] as const;
type CompositeUniform = (typeof COMPOSITE_UNIFORMS)[number];

// texture units
const UNIT = { type: 0, labels: 1, world: 2, surf: 3, refl: 4 } as const;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Cannot create shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

/** Reads a shader's status. This waits for the driver, so it is only called once it is done. */
function checkShader(gl: WebGL2RenderingContext, shader: WebGLShader): void {
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.isContextLost()
      ? 'context lost'
      : (gl.getShaderInfoLog(shader) ?? 'unknown error');
    gl.deleteShader(shader);
    throw new Error(`Shader compilation failed: ${log}`);
  }
}

// KHR_parallel_shader_compile: lets the page poll instead of blocking on the driver.
const COMPLETION_STATUS_KHR = 0x91b1;

function texture(gl: WebGL2RenderingContext, mipmaps = false): WebGLTexture {
  const tex = gl.createTexture();
  if (!tex) throw new Error('Cannot create texture');
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  return tex;
}

class Program {
  readonly program: WebGLProgram;
  private readonly shaders: WebGLShader[];
  private readonly loc = new Map<string, WebGLUniformLocation | null>();
  private readonly gl: WebGL2RenderingContext;
  constructor(gl: WebGL2RenderingContext, fragment: string) {
    this.gl = gl;
    const program = gl.createProgram();
    if (!program) throw new Error('Cannot create program');
    this.shaders = [
      compile(gl, gl.VERTEX_SHADER, VERTEX),
      compile(gl, gl.FRAGMENT_SHADER, fragment),
    ];
    for (const sh of this.shaders) gl.attachShader(program, sh);
    gl.bindAttribLocation(program, 0, 'a');
    gl.linkProgram(program);
    this.program = program;
  }
  done(parallel: boolean): boolean {
    return !parallel || Boolean(this.gl.getProgramParameter(this.program, COMPLETION_STATUS_KHR));
  }
  check(names: readonly string[]): void {
    const gl = this.gl;
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
      for (const sh of this.shaders) checkShader(gl, sh);
      throw new Error(`Program link failed: ${gl.getProgramInfoLog(this.program) ?? ''}`);
    }
    for (const name of names) {
      this.loc.set(
        name,
        gl.getUniformLocation(this.program, ARRAYS.has(name) ? `${name}[0]` : name),
      );
    }
  }
  u(name: string): WebGLUniformLocation | null {
    return this.loc.get(name) ?? null;
  }
  dispose(): void {
    this.gl.deleteProgram(this.program);
    for (const sh of this.shaders) this.gl.deleteShader(sh);
  }
}

/** Where and how a frame is composed. */
export interface RenderPass {
  /** null = the canvas; otherwise the product layer's backdrop target (sRGB). */
  target: WebGLFramebuffer | null;
  /** Write linear colour (for an sRGB target). */
  linear: boolean;
  /** Per slot: 1 = drawn by the product layer, not raymarched. */
  hide: Float32Array;
  /** Per slot: base radius of the real model (local units). */
  foot: Float32Array;
  /** The product models drawn mirrored under the water (linear, with alpha), if any. */
  reflection: WebGLTexture | null;
}

export const SCREEN_PASS: RenderPass = {
  target: null,
  linear: false,
  hide: new Float32Array(5),
  foot: new Float32Array(5),
  reflection: null,
};

export interface PointerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** The type layer's settings that are not part of the stage. */
export interface TypeFrame {
  /** The line the letters stand on, as a fraction of the layer height from the top (null: none). */
  line: number | null;
}

/**
 * Owns the WebGL2 context and the two full-screen programs: the world (drawn
 * into an offscreen target whose resolution adapts to the device) and the
 * composition (drawn at the full resolution of the screen: the type, its
 * reflection and the grain stay sharp whatever the world's resolution).
 */
export class Renderer {
  readonly gl: WebGL2RenderingContext;
  private readonly world: Program;
  private readonly comp: Program;
  private readonly typeTex: WebGLTexture;
  private readonly labelTex: WebGLTexture;
  private readonly worldTex: WebGLTexture;
  private readonly surfTex: WebGLTexture;
  private readonly blank: WebGLTexture;
  private readonly fbo: WebGLFramebuffer;
  private readonly buffer: WebGLBuffer;
  private readonly vao: WebGLVertexArrayObject;
  private readonly bp = new Float32Array(20);
  private readonly br = new Float32Array(20);
  private readonly bl = new Float32Array(15);
  private readonly parallel: boolean;
  private linked = false;
  private readonly created = performance.now();
  private worldW = 1;
  private worldH = 1;
  private mipsDirty = false;

  readonly canvas: HTMLCanvasElement;
  private readonly tints: readonly (readonly [number, number, number])[];

  constructor(
    canvas: HTMLCanvasElement,
    tier: QualityTier,
    tints: readonly (readonly [number, number, number])[],
    preserve = false,
  ) {
    this.canvas = canvas;
    this.tints = tints;
    const gl = canvas.getContext('webgl2', {
      // multisampling of the canvas: the edges of the product models, their thin
      // highlights and the knurled collars (the full-screen passes are single
      // triangles and are shaded once per pixel). Kept on dense screens too: at
      // 2 device pixels per CSS pixel the silhouettes of glass still stair-step
      // and shimmer without it. Only the low tier gives it up there.
      antialias: tier !== 'low' || (window.devicePixelRatio || 1) < 1.5,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: preserve,
    });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    // The fragment shader is large: compiling it can take seconds on some drivers. With
    // KHR_parallel_shader_compile the page keeps running and `ready` is polled each frame.
    this.parallel = gl.getExtension('KHR_parallel_shader_compile') !== null;
    this.world = new Program(gl, fragmentSource(tier));
    this.comp = new Program(gl, compositeSource());
    this.typeTex = texture(gl, true);
    this.labelTex = texture(gl);
    this.worldTex = texture(gl, true);
    this.surfTex = texture(gl);
    this.blank = texture(gl);
    const fbo = gl.createFramebuffer();
    if (!fbo) throw new Error('Cannot create framebuffer');
    this.fbo = fbo;
    const buffer = gl.createBuffer();
    if (!buffer) throw new Error('Cannot create buffer');
    this.buffer = buffer;
    // An own vertex array: the product layer (three.js) shares this context and binds its own.
    const vao = gl.createVertexArray();
    if (!vao) throw new Error('Cannot create vertex array');
    this.vao = vao;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  /**
   * True once both programs are linked and set up. Throws if compiling or
   * linking failed. Without the parallel-compile extension the first call blocks.
   */
  get ready(): boolean {
    if (this.linked) return true;
    if (!this.world.done(this.parallel) || !this.comp.done(this.parallel)) return false;
    // Without the extension the status query blocks: let the page paint its DOM first.
    if (!this.parallel && performance.now() - this.created < 300) return false;
    this.world.check(WORLD_UNIFORMS);
    this.comp.check(COMPOSITE_UNIFORMS);
    const gl = this.gl;
    this.linked = true;
    gl.useProgram(this.world.program);
    gl.uniform1i(this.world.u('W'), UNIT.type);
    gl.uniform1i(this.world.u('LBL'), UNIT.labels);
    gl.useProgram(this.comp.program);
    gl.uniform1i(this.comp.u('W'), UNIT.type);
    gl.uniform1i(this.comp.u('WORLD'), UNIT.world);
    gl.uniform1i(this.comp.u('SURF'), UNIT.surf);
    gl.uniform1i(this.comp.u('REFL'), UNIT.refl);
    return true;
  }

  /** The canvas (composition, type, models) and the world target, in device pixels. */
  setSize(width: number, height: number, worldWidth: number, worldHeight: number): void {
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    const ww = Math.max(1, Math.round(worldWidth));
    const wh = Math.max(1, Math.round(worldHeight));
    if (ww === this.worldW && wh === this.worldH && this.attached) return;
    this.worldW = ww;
    this.worldH = wh;
    const gl = this.gl;
    for (const tex of [this.worldTex, this.surfTex]) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ww, wh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.worldTex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.surfTex, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.attached = true;
    this.mipsDirty = true;
  }
  private attached = false;

  get worldSize(): [number, number] {
    return [this.worldW, this.worldH];
  }

  private pixelStore(): void {
    const gl = this.gl;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
  }

  uploadType(source: HTMLCanvasElement): void {
    const gl = this.gl;
    this.pixelStore();
    gl.activeTexture(gl.TEXTURE0 + UNIT.type);
    gl.bindTexture(gl.TEXTURE_2D, this.typeTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    // the reflection reads coarser levels as it softens
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  uploadLabels(source: HTMLCanvasElement): void {
    const gl = this.gl;
    this.pixelStore();
    gl.activeTexture(gl.TEXTURE0 + UNIT.labels);
    gl.bindTexture(gl.TEXTURE_2D, this.labelTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }

  /**
   * Restores the state the programs draw with. The context is shared with the
   * product layer (three.js), which changes programs, textures, blending and
   * pixel-store flags between our frames.
   */
  private baseState(): void {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.colorMask(true, true, true, true);
    const bind = (unit: number, tex: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
    };
    bind(UNIT.type, this.typeTex);
    bind(UNIT.labels, this.labelTex);
    // the world target is unbound while it is drawn into (feedback loop otherwise)
    bind(UNIT.world, this.blank);
    bind(UNIT.surf, this.blank);
    bind(UNIT.refl, this.blank);
  }

  render(
    st: StageState,
    time: number,
    pointer: PointerState,
    cssHeight: number,
    type: TypeFrame,
    pass: RenderPass = SCREEN_PASS,
  ): void {
    const gl = this.gl;
    this.baseState();

    // --- the world, at its own resolution ---
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, this.worldW, this.worldH);
    const w = this.world;
    gl.useProgram(w.program);
    const f1 = (n: WorldUniform, v: number) => gl.uniform1f(w.u(n), v);
    const f3 = (n: WorldUniform, v: readonly number[]) =>
      gl.uniform3f(w.u(n), v[0] ?? 0, v[1] ?? 0, v[2] ?? 0);
    gl.uniform1fv(w.u('bHide'), pass.hide);
    gl.uniform1fv(w.u('bFoot'), pass.foot);
    gl.uniform2f(w.u('R'), this.worldW, this.worldH);
    f1('T', time);
    gl.uniform2f(w.u('M'), pointer.x, pointer.y);
    gl.uniform2f(w.u('MV'), pointer.vx, pointer.vy);
    f1('melt', st.melt);
    f1('WR', st.WR);
    f1('wTh', st.wTh);
    f1('wA', st.wA);
    f1('wWarp', st.wWarp);
    f1('S', (st.S * this.worldH) / Math.max(cssHeight, 1));
    f3('wInk', st.wInk);
    f3('drop', st.drop);
    f3('rip', st.rip);
    f3('bgT', st.bgT);
    f1('bgA', st.bgA);
    f1('deep', st.deep);
    gl.uniform4f(w.u('mW'), st.mW[0] ?? 0, st.mW[1] ?? 0, st.mW[2] ?? 0, st.mW[3] ?? 0);
    f1('clar', st.clar);
    f1('ptr', st.ptr);
    f1('halo', st.halo);
    f3('camP', st.camP);
    f3('camT', st.camT);
    f1('camF', st.camF);
    f1('flA', st.flA);
    f1('flY', st.flY);
    gl.uniform4f(w.u('rip2'), st.rip2[0], st.rip2[1], st.rip2[2], st.rip2[3]);
    f1('lightA', st.lightA);
    f1('back', st.back);
    f1('bub', st.bub);
    f1('tilt', st.tilt);
    st.bottles.forEach((b, i) => {
      this.bp.set([b.x, b.y, b.z, Math.max(b.s, 1e-3)], i * 4);
      this.br.set([b.rot, b.a, b.reveal, i], i * 4);
      this.bl.set(this.tints[i] ?? [1, 1, 1], i * 3);
    });
    gl.uniform4fv(w.u('bP'), this.bp);
    gl.uniform4fv(w.u('bR'), this.br);
    gl.uniform3fv(w.u('bL'), this.bl);
    gl.uniform4f(w.u('dropW'), st.dropW[0], st.dropW[1], st.dropW[2], st.dropW[3]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // --- the composition, at the resolution of the screen ---
    gl.bindFramebuffer(gl.FRAMEBUFFER, pass.target);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.activeTexture(gl.TEXTURE0 + UNIT.world);
    gl.bindTexture(gl.TEXTURE_2D, this.worldTex);
    if (st.dof > 0.02) {
      gl.generateMipmap(gl.TEXTURE_2D);
      this.mipsDirty = false;
    } else if (this.mipsDirty) {
      // a mipmapped texture must be complete to be sampled at all
      gl.generateMipmap(gl.TEXTURE_2D);
      this.mipsDirty = false;
    }
    gl.activeTexture(gl.TEXTURE0 + UNIT.surf);
    gl.bindTexture(gl.TEXTURE_2D, this.surfTex);
    gl.activeTexture(gl.TEXTURE0 + UNIT.refl);
    gl.bindTexture(gl.TEXTURE_2D, pass.reflection ?? this.blank);
    const c = this.comp;
    gl.useProgram(c.program);
    const c1 = (n: CompositeUniform, v: number) => gl.uniform1f(c.u(n), v);
    const c3 = (n: CompositeUniform, v: readonly number[]) =>
      gl.uniform3f(c.u(n), v[0] ?? 0, v[1] ?? 0, v[2] ?? 0);
    gl.uniform2f(c.u('R'), this.canvas.width, this.canvas.height);
    c1('reflOn', pass.reflection ? 1 : 0);
    c1('melt', st.melt);
    c1('WR', st.WR);
    c1('wTh', st.wTh);
    c1('wA', st.wA);
    c1('wWarp', st.wWarp);
    c1('S', (st.S * this.canvas.height) / Math.max(cssHeight, 1));
    c1('gloss', st.gloss);
    c3('wInk', st.wInk);
    c3('rip', st.rip);
    c1('dof', st.dof);
    c1('grain', st.grain);
    c1('lin', pass.linear ? 1 : 0);
    c1('refA', type.line === null ? 0 : st.refA * st.flA);
    c1('wLine', type.line ?? 0);
    c3('camP', st.camP);
    c3('camT', st.camT);
    c1('camF', st.camF);
    c1('flY', st.flY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // leave the world texture unbound from unit "world" is not needed: three binds its own units
  }

  dispose(): void {
    const gl = this.gl;
    for (const t of [this.typeTex, this.labelTex, this.worldTex, this.surfTex, this.blank])
      gl.deleteTexture(t);
    gl.deleteFramebuffer(this.fbo);
    gl.deleteBuffer(this.buffer);
    gl.deleteVertexArray(this.vao);
    this.world.dispose();
    this.comp.dispose();
    // The context is not force-lost: the same canvas is reused when React remounts the provider.
  }
}
