import type { TypeSpec } from '../stage/stage';

/** Display face (titles, product names, editorial lines): Instrument Serif, regular and italic. */
export const DISPLAY_FONT = '"Instrument Serif", Georgia, serif';
export const DISPLAY_ITALIC_FONT = DISPLAY_FONT;
/** The NUVÉ wordmark of the opening and the finale. */
export const WORDMARK_FONT = DISPLAY_FONT;
export const DISPLAY_WEIGHT = 400;
export const TEXT_FONT = '"Instrument Sans Variable", "Instrument Sans", system-ui, sans-serif';

/**
 * Draws the type layer at the full resolution of the screen: red channel =
 * sharp glyphs, green channel = the same glyphs blurred. The composition
 * shader shows the red channel as it is (its antialiasing is the canvas's),
 * mixes and thresholds the two to melt the letters, and reads both, mirrored,
 * for the reflection in the water.
 */
export class TypeLayer {
  readonly canvas = document.createElement('canvas');
  private readonly ctx: CanvasRenderingContext2D;
  /**
   * The line the letters stand on (just under their lowest point), as a
   * fraction of the height from the top; null when nothing is drawn.
   */
  line: number | null = null;

  constructor() {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;
  }

  resize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
  }

  draw(spec: TypeSpec | null, mobile: boolean): void {
    const { ctx: x, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over';
    x.filter = 'none';
    x.fillStyle = '#000';
    x.fillRect(0, 0, w, h);
    this.line = null;
    if (!spec) return;
    if (spec.kind === 'wordmark') this.wordmark(spec.sp, spec.k, mobile, spec.y, spec.scale);
    else this.title(spec);
    x.filter = 'none';
  }

  /** The NUVÉ wordmark of the opening: letter spacing `sp` (em), accent drop progress `k`. */
  private wordmark(sp: number, k: number, mobile: boolean, yFrac?: number, scale = 1): void {
    const { ctx: x, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    const letters = ['N', 'U', 'V', 'E'];
    x.font = `${DISPLAY_WEIGHT} 100px ${WORDMARK_FONT}`;
    const base = letters.reduce((a, c) => a + x.measureText(c).width, 0) + 6;
    const s =
      Math.min(((w * (mobile ? 0.9 : 0.82)) / base) * 100, (h * (mobile ? 0.26 : 0.4)) / 0.72) *
      scale;
    x.font = `${DISPLAY_WEIGHT} ${s}px ${WORDMARK_FONT}`;
    const ws = letters.map((c) => x.measureText(c).width);
    const total = ws.reduce((a, b) => a + b, 0) + sp * s * 3;
    let by = h * (yFrac ?? (mobile ? 0.3 : 0.47)) + s * 0.36;
    // a placed wordmark (the conclusion) keeps its accent clear of the header on short screens
    if (yFrac !== undefined) by = Math.max(by, s * 1.02 + h * 0.13);
    // NUVE has no descender: the letters stand on their baseline, with a hair of air
    this.line = (by + s * 0.035) / h;
    const r = s * 0.05;
    const rest = by - s * 0.8;
    const dy = rest - (1 - k) * h * 0.6;
    for (const [color, blur] of [
      ['#f00', 0],
      ['#0f0', s * 0.06],
    ] as const) {
      x.globalCompositeOperation = 'lighter';
      x.filter = blur ? `blur(${blur}px)` : 'none';
      x.fillStyle = color;
      let px = (w - total) / 2;
      let ex = 0;
      letters.forEach((c, i) => {
        if (i === 3) ex = px;
        x.fillText(c, px, by);
        px += (ws[i] ?? 0) + sp * s;
      });
      if (k > 0) {
        const a = -Math.PI / 3;
        const dist = r * 2.1;
        const b = Math.acos(r / dist);
        const cx = ex + (ws[3] ?? 0) * 0.58;
        x.beginPath();
        x.moveTo(cx + Math.cos(a) * dist, dy + Math.sin(a) * dist);
        x.arc(cx, dy, r, a + b, a - b + Math.PI * 2);
        x.closePath();
        x.fill();
      }
    }
  }

  private title(spec: Extract<TypeSpec, { kind: 'title' }>): void {
    const { ctx: x, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    let size = spec.size * h;
    const style = spec.italic ? `italic ${DISPLAY_WEIGHT}` : `${DISPLAY_WEIGHT}`;
    const face = spec.italic ? DISPLAY_ITALIC_FONT : DISPLAY_FONT;
    x.font = `${style} ${size}px ${face}`;
    const width = x.measureText(spec.text).width;
    const max = w * (spec.maxW ?? 0.92);
    if (width > max) {
      size *= max / width;
      x.font = `${style} ${size}px ${face}`;
    }
    x.textAlign = spec.align ?? 'center';
    x.textBaseline = 'middle';
    // the lowest point of the glyphs (descenders included), then a hair of air above the water
    const bottom = spec.y * h + x.measureText(spec.text).actualBoundingBoxDescent;
    this.line = (bottom + size * 0.05) / h;
    for (const [color, blur] of [
      ['#f00', 0],
      ['#0f0', size * 0.06],
    ] as const) {
      x.globalCompositeOperation = 'lighter';
      x.filter = blur ? `blur(${blur}px)` : 'none';
      x.fillStyle = color;
      x.fillText(spec.text, spec.x * w, spec.y * h);
    }
    x.textAlign = 'left';
    x.textBaseline = 'alphabetic';
  }
}

export interface LabelLine {
  brand: string;
  name: string;
  volume: string;
}

/** Five label rows (512×256 each), white on black, sampled by the bottle shader. */
export function drawLabelAtlas(rows: readonly LabelLine[]): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256 * 5;
  const x = canvas.getContext('2d');
  if (!x) return canvas;
  x.fillStyle = '#000';
  x.fillRect(0, 0, canvas.width, canvas.height);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  rows.forEach((row, i) => {
    const top = i * 256;
    x.font = `${DISPLAY_WEIGHT} 96px ${WORDMARK_FONT}`;
    x.fillText(row.brand, 256, top + 112);
    x.font = `500 30px ${TEXT_FONT}`;
    x.fillText(row.name.toUpperCase().split('').join(' '), 256, top + 166);
    x.fillRect(226, top + 186, 60, 2);
    x.font = `400 24px ${TEXT_FONT}`;
    x.fillText(row.volume, 256, top + 222);
  });
  return canvas;
}
