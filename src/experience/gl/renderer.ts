import common from './shaders/common.glsl?raw';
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
  high: '#define OCT 4\n#define STEPS 90\n#define REFLECT 1\n',
  medium: '#define OCT 4\n#define STEPS 72\n#define REFLECT 0\n',
  low: '#define OCT 3\n#define STEPS 56\n#define REFLECT 0\n',
};

export function fragmentSource(tier: QualityTier): string {
  return `#version 300 es\n${TIER_DEFINES[tier]}${common}\n${surfaces}\n${objects}\n${studio}\n${main}`;
}

const UNIFORMS = [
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
  'conv',
  'curtain',
  'texMix',
  'texKind',
  'strA',
  'sH',
  'sC',
  'sK',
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
  'grain',
  'bP',
  'bR',
  'bL',
  'dropW',
  'bHide',
  'bFoot',
  'lin',
] as const;
type UniformName = (typeof UNIFORMS)[number];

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

function texture(gl: WebGL2RenderingContext): WebGLTexture {
  const tex = gl.createTexture();
  if (!tex) throw new Error('Cannot create texture');
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  return tex;
}

/** Where and how a frame of the shader is drawn. */
export interface RenderPass {
  /** null = the canvas; otherwise the product layer's backdrop target. */
  target: WebGLFramebuffer | null;
  /** Write linear colour (for an sRGB target). */
  linear: boolean;
  /** Per slot: 1 = drawn by the product layer, not raymarched. */
  hide: Float32Array;
  /** Per slot: base radius of the real model (local units). */
  foot: Float32Array;
}

export const SCREEN_PASS: RenderPass = {
  target: null,
  linear: false,
  hide: new Float32Array(5),
  foot: new Float32Array(5),
};

export interface PointerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** Owns the WebGL2 context, the single fullscreen program and its two textures. */
export class Renderer {
  readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly loc = new Map<UniformName, WebGLUniformLocation | null>();
  private readonly typeTex: WebGLTexture;
  private readonly labelTex: WebGLTexture;
  private readonly buffer: WebGLBuffer;
  private readonly vao: WebGLVertexArrayObject;
  private readonly bp = new Float32Array(20);
  private readonly br = new Float32Array(20);
  private readonly bl = new Float32Array(15);
  private readonly shaders: WebGLShader[];
  private readonly parallel: boolean;
  private linked = false;
  private readonly created = performance.now();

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
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: preserve,
    });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    // The fragment shader is large: compiling it can take seconds on some drivers. With
    // KHR_parallel_shader_compile the page keeps running and `ready` is polled each frame.
    this.parallel = gl.getExtension('KHR_parallel_shader_compile') !== null;
    const program = gl.createProgram();
    if (!program) throw new Error('Cannot create program');
    this.shaders = [
      compile(gl, gl.VERTEX_SHADER, VERTEX),
      compile(gl, gl.FRAGMENT_SHADER, fragmentSource(tier)),
    ];
    for (const sh of this.shaders) gl.attachShader(program, sh);
    gl.linkProgram(program);
    this.program = program;
    gl.activeTexture(gl.TEXTURE0);
    this.typeTex = texture(gl);
    gl.activeTexture(gl.TEXTURE1);
    this.labelTex = texture(gl);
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
  }

  /**
   * True once the program is linked and set up. Throws if compiling or linking
   * failed. Without the parallel-compile extension the first call blocks.
   */
  get ready(): boolean {
    if (this.linked) return true;
    const gl = this.gl;
    const program = this.program;
    if (this.parallel && !gl.getProgramParameter(program, COMPLETION_STATUS_KHR)) return false;
    // Without the extension the status query blocks: let the page paint its DOM first.
    if (!this.parallel && performance.now() - this.created < 300) return false;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      for (const sh of this.shaders) checkShader(gl, sh);
      throw new Error(`Program link failed: ${gl.getProgramInfoLog(program) ?? ''}`);
    }
    this.linked = true;
    gl.useProgram(program);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    const attr = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
    for (const name of UNIFORMS) {
      const arrayName = ['sH', 'sC', 'sK', 'bP', 'bR', 'bL', 'bHide', 'bFoot'].includes(name)
        ? `${name}[0]`
        : name;
      this.loc.set(name, gl.getUniformLocation(program, arrayName));
    }
    gl.uniform1i(this.u('W'), 0);
    gl.uniform1i(this.u('LBL'), 1);
    return true;
  }

  private u(name: UniformName): WebGLUniformLocation | null {
    return this.loc.get(name) ?? null;
  }

  setSize(width: number, height: number): void {
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.gl.viewport(0, 0, width, height);
  }

  /**
   * Restores the state this program draws with. The context is shared with the
   * product layer (three.js), which changes programs, textures, blending and
   * pixel-store flags between our frames.
   */
  private bindState(target: WebGLFramebuffer | null): void {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.colorMask(true, true, true, true);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.labelTex);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.typeTex);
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
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.typeTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }

  uploadLabels(source: HTMLCanvasElement): void {
    const gl = this.gl;
    this.pixelStore();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.labelTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.activeTexture(gl.TEXTURE0);
  }

  render(
    st: StageState,
    time: number,
    pointer: PointerState,
    cssHeight: number,
    pass: RenderPass = SCREEN_PASS,
  ): void {
    const gl = this.gl;
    this.bindState(pass.target);
    gl.uniform1f(this.u('lin'), pass.linear ? 1 : 0);
    gl.uniform1fv(this.u('bHide'), pass.hide);
    gl.uniform1fv(this.u('bFoot'), pass.foot);
    const f1 = (n: UniformName, v: number) => gl.uniform1f(this.u(n), v);
    const f3 = (n: UniformName, v: readonly number[]) =>
      gl.uniform3f(this.u(n), v[0] ?? 0, v[1] ?? 0, v[2] ?? 0);
    gl.uniform2f(this.u('R'), this.canvas.width, this.canvas.height);
    f1('T', time);
    gl.uniform2f(this.u('M'), pointer.x, pointer.y);
    gl.uniform2f(this.u('MV'), pointer.vx, pointer.vy);
    f1('melt', st.melt);
    f1('WR', st.WR);
    f1('wTh', st.wTh);
    f1('wA', st.wA);
    f1('wWarp', st.wWarp);
    f1('S', (st.S * this.canvas.height) / Math.max(cssHeight, 1));
    f3('wInk', st.wInk);
    f3('drop', st.drop);
    f3('rip', st.rip);
    f3('bgT', st.bgT);
    f1('bgA', st.bgA);
    f1('deep', st.deep);
    f1('conv', st.conv);
    f1('curtain', st.curtain);
    f1('texMix', st.texMix);
    f1('texKind', st.texKind);
    f1('strA', st.strA);
    gl.uniform1fv(this.u('sH'), st.sH);
    gl.uniform3fv(this.u('sC'), st.sC);
    gl.uniform1fv(this.u('sK'), st.sK);
    f3('camP', st.camP);
    f3('camT', st.camT);
    f1('camF', st.camF);
    f1('flA', st.flA);
    f1('flY', st.flY);
    gl.uniform4f(this.u('rip2'), st.rip2[0], st.rip2[1], st.rip2[2], st.rip2[3]);
    f1('lightA', st.lightA);
    f1('back', st.back);
    f1('bub', st.bub);
    f1('tilt', st.tilt);
    f1('grain', st.grain);
    st.bottles.forEach((b, i) => {
      this.bp.set([b.x, b.y, b.z, Math.max(b.s, 1e-3)], i * 4);
      this.br.set([b.rot, b.a, b.reveal, i], i * 4);
      this.bl.set(this.tints[i] ?? [1, 1, 1], i * 3);
    });
    gl.uniform4fv(this.u('bP'), this.bp);
    gl.uniform4fv(this.u('bR'), this.br);
    gl.uniform3fv(this.u('bL'), this.bl);
    gl.uniform4f(this.u('dropW'), st.dropW[0], st.dropW[1], st.dropW[2], st.dropW[3]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose(): void {
    const gl = this.gl;
    gl.deleteTexture(this.typeTex);
    gl.deleteTexture(this.labelTex);
    gl.deleteBuffer(this.buffer);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
    // The context is not force-lost: the same canvas is reused when React remounts the provider.
  }
}
