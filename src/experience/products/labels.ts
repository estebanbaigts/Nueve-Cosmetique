import {
  Box3,
  CanvasTexture,
  Euler,
  type Mesh,
  MeshPhysicalMaterial,
  Mesh as ThreeMesh,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import { DISPLAY_FONT, DISPLAY_ITALIC_FONT, DISPLAY_WEIGHT, TEXT_FONT } from '../type/typeLayer';

/**
 * Printed labels.
 *
 * NUVÉ prints directly on its packages (screen printing on glass, offset on
 * the tube): no paper label, no sticker edge. A label is drawn once on a
 * canvas at print resolution, then projected onto the package surface with a
 * decal, so it follows the real curvature of the glass in close-ups.
 */
export interface LabelSpec {
  /** Centre of the print, in model units (the package stands on y = -base). */
  y: number;
  width: number;
  height: number;
  /** Ink colour. */
  ink: string;
  /** Opacity of the ink (glass prints are never fully opaque). */
  opacity?: number;
  layout?: 'stack' | 'band';
  /** Self-illumination of the ink (light inks on dark glass need it to read). */
  glow?: number;
}

export interface LabelText {
  name: string;
  kind: string;
  volume: string;
}

const PX_PER_UNIT = 2600;

function tracked(
  x: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  em: number,
): void {
  // canvas letterSpacing is not everywhere yet: set the letters one by one
  const size = Number(/(\d+(?:\.\d+)?)px/.exec(x.font)?.[1] ?? 16);
  const gap = size * em;
  const widths = [...text].map((ch) => x.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (text.length - 1);
  let px = cx - total / 2;
  [...text].forEach((ch, i) => {
    x.fillText(ch, px, y);
    px += (widths[i] ?? 0) + gap;
  });
}

export function drawLabel(spec: LabelSpec, text: LabelText): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.round(spec.width * PX_PER_UNIT);
  c.height = Math.round(spec.height * PX_PER_UNIT);
  const x = c.getContext('2d');
  if (!x) return c;
  const W = c.width;
  const H = c.height;
  x.fillStyle = spec.ink;
  x.textAlign = 'left';
  x.textBaseline = 'alphabetic';
  const u = Math.min(W, H * 1.1);

  if (spec.layout === 'band') {
    // jar: one line around the wall
    x.font = `${DISPLAY_WEIGHT} ${H * 0.44}px ${DISPLAY_FONT}`;
    tracked(x, 'NUVÉ', W * 0.5, H * 0.52, 0.22);
    x.font = `500 ${H * 0.11}px ${TEXT_FONT}`;
    tracked(x, `${text.name.toUpperCase()}  ·  ${text.volume}`, W * 0.5, H * 0.86, 0.2);
    return c;
  }

  // wordmark
  x.font = `${DISPLAY_WEIGHT} ${u * 0.21}px ${DISPLAY_FONT}`;
  tracked(x, 'NUVÉ', W / 2, H * 0.24, 0.2);
  // hairline
  x.globalAlpha = 0.7;
  x.fillRect(W * 0.43, H * 0.33, W * 0.14, Math.max(2, H * 0.004));
  x.globalAlpha = 1;
  // product name, italic display
  x.font = `italic ${DISPLAY_WEIGHT} ${u * 0.13}px ${DISPLAY_ITALIC_FONT}`;
  const name = text.name;
  x.textAlign = 'center';
  x.fillText(name, W / 2, H * 0.5);
  // kind, small caps tracked
  x.textAlign = 'left';
  x.font = `500 ${u * 0.045}px ${TEXT_FONT}`;
  tracked(x, text.kind.toUpperCase(), W / 2, H * 0.63, 0.26);
  // volume
  x.font = `400 ${u * 0.05}px ${TEXT_FONT}`;
  tracked(x, text.volume, W / 2, H * 0.9, 0.12);
  return c;
}

/**
 * Projects the label onto `surface` (a mesh in model space, identity
 * transform), from the front (+z).
 */
export function createLabelMesh(surface: Mesh, spec: LabelSpec, text: LabelText): ThreeMesh {
  const box = new Box3().setFromObject(surface);
  const depth = box.max.z - (box.min.z + box.max.z) / 2;
  const geometry = new DecalGeometry(
    surface,
    new Vector3((box.min.x + box.max.x) / 2, spec.y, box.max.z - depth * 0.5),
    new Euler(0, 0, 0),
    new Vector3(spec.width, spec.height, depth * 1.1),
  );
  const tex = new CanvasTexture(drawLabel(spec, text));
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  const material = new MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    opacity: spec.opacity ?? 0.94,
    roughness: 0.38,
    metalness: 0,
    clearcoat: 0.2,
    // printed ink keeps its tone whatever the glass behind it does
    emissiveMap: tex,
    emissive: '#ffffff',
    emissiveIntensity: spec.glow ?? 0.12,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  material.name = 'label';
  const mesh = new ThreeMesh(geometry, material);
  mesh.name = 'label';
  mesh.renderOrder = 2;
  return mesh;
}
