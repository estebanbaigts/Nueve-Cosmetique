import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Matrix4,
  type IUniform,
  type Material,
  Mesh,
  type Object3D,
  type Texture,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getProduct } from '../../data/products';
import type { PartRole, ProductAsset } from './assets';
import { createLabelMesh } from './labels';
import { createWorldUniforms, type WorldUniforms } from './materials';

/**
 * Loads a product package, dresses it with the NUVÉ materials and its printed
 * label, and gives it the dissolve used by every appearance and disappearance
 * (the same noise threshold as the former shader packages).
 */
export interface ProductModel {
  asset: ProductAsset;
  root: Group;
  /** 0 = dissolved, 1 = whole. */
  reveal: IUniform<number>;
  /** Radius of the base, in model units (contact shadow and ripples of the pool). */
  footprint: number;
  dispose(): void;
}

const gltfCache = new Map<string, Promise<GLTF>>();
let loader: GLTFLoader | null = null;

function baseUrl(): string {
  return import.meta.env.BASE_URL ?? '/';
}

/**
 * The files are quantized (EXT_meshopt_compression): positions are stored as
 * integers and each node carries the scale back to model units. The shaders
 * (dissolve noise, knurling around the axis, liquid surface) and the label
 * projection work in model units, so the transforms are baked into float
 * geometry once, when the file arrives.
 */
function bake(gltf: GLTF): GLTF {
  const root = gltf.scene;
  root.updateMatrixWorld(true);
  const inv = new Matrix4().copy(root.matrixWorld).invert();
  const meshes: Mesh[] = [];
  root.traverse((o) => {
    if (o instanceof Mesh) meshes.push(o);
  });
  for (const mesh of meshes) {
    const m = new Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
    const src = mesh.geometry as BufferGeometry;
    const g = new BufferGeometry();
    for (const name of ['position', 'normal'] as const) {
      const a = src.getAttribute(name);
      if (!a) continue;
      const out = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) {
        out[i * 3] = a.getX(i);
        out[i * 3 + 1] = a.getY(i);
        out[i * 3 + 2] = a.getZ(i);
      }
      g.setAttribute(name, new BufferAttribute(out, 3));
    }
    if (src.index) g.setIndex(src.index.clone());
    g.applyMatrix4(m);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    src.dispose();
    mesh.geometry = g;
    mesh.removeFromParent();
    mesh.position.set(0, 0, 0);
    mesh.quaternion.identity();
    mesh.scale.set(1, 1, 1);
    root.add(mesh);
  }
  // drop the now empty nodes
  for (const child of [...root.children]) if (!(child instanceof Mesh)) child.removeFromParent();
  root.position.set(0, 0, 0);
  root.quaternion.identity();
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);
  return gltf;
}

/** Fetch (and cache) the GLB of a product. Safe to call early to preload. */
export function fetchModel(asset: ProductAsset): Promise<GLTF> {
  let p = gltfCache.get(asset.file);
  if (!p) {
    loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    p = loader.loadAsync(`${baseUrl()}${asset.file}`).then(bake);
    p.catch(() => gltfCache.delete(asset.file));
    gltfCache.set(asset.file, p);
  }
  return p;
}

const DISSOLVE_VERT_HEAD = 'varying vec3 vNvLocal;\n';
const DISSOLVE_FRAG_HEAD = `varying vec3 vNvLocal;
uniform float uReveal;
float nvH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float nvN(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(nvH(i), nvH(i + vec2(1, 0)), f.x), mix(nvH(i + vec2(0, 1)), nvH(i + 1.), f.x), f.y);
}
`;

/** Adds the noise dissolve to a material (keeps any existing onBeforeCompile). */
function addDissolve(material: Material, reveal: IUniform<number>): void {
  const previous = material.onBeforeCompile.bind(material);
  const previousKey = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    shader.uniforms.uReveal = reveal;
    shader.vertexShader =
      DISSOLVE_VERT_HEAD +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n  vNvLocal = position;',
      );
    shader.fragmentShader =
      DISSOLVE_FRAG_HEAD +
      shader.fragmentShader
        .replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
  float nvNoise = nvN(vNvLocal.xy * 6. + 3.);
  float nvK = uReveal * 1.2 - .1;
  if (uReveal < .999 && nvNoise > nvK) discard;
  float nvEdge = uReveal < .999 ? smoothstep(nvK - .06, nvK, nvNoise) : 0.;`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          // the dissolving front glows like a film of milk
          '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vec3(.98, .95, .93) * nvEdge * 1.4;',
        );
  };
  material.customProgramCacheKey = () => `${previousKey()}|nv-dissolve`;
}

export interface LoadOptions {
  world?: WorldUniforms;
  /** Lab mode: no world picture, the liquids see a flat studio colour. */
  lab?: boolean;
  /** Backdrop used for the liquids in lab mode. */
  labBackdrop?: Texture;
}

/** A dressed instance of the product (the GLB is cached, the instance is not). */
export async function loadProductModel(
  asset: ProductAsset,
  options: LoadOptions = {},
): Promise<ProductModel> {
  const gltf = await fetchModel(asset);
  const world = options.world ?? createWorldUniforms();
  if (options.labBackdrop) world.texture.value = options.labBackdrop;
  const root = new Group();
  root.name = asset.product;
  const reveal: IUniform<number> = { value: 1 };
  const materials = asset.materials(world);
  const owned = new Set<Material>(Object.values(materials));
  const geometries: { dispose(): void }[] = [];

  const source = gltf.scene.clone(true);
  let printSurface: Mesh | null = null;
  source.traverse((o: Object3D) => {
    if (!(o instanceof Mesh)) return;
    const role = o.name.replace(/_\d+$/, '').replace(/\d+$/, '') as PartRole;
    const material = materials[role];
    if (material) o.material = material;
    o.userData.role = role;
    if (asset.hidden?.includes(role)) o.visible = false;
    if (role === asset.printOn) printSurface ??= o;
  });
  root.add(source);
  root.updateMatrixWorld(true);

  // footprint: widest ring of vertices within 3% of the height above the base
  const pts: number[][] = [];
  let minY = Infinity;
  root.traverse((o) => {
    if (!(o instanceof Mesh) || !o.visible) return;
    const pos = o.geometry.attributes.position;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      minY = Math.min(minY, y);
      pts.push([Math.hypot(pos.getX(i), pos.getZ(i)), y]);
    }
  });
  let footprint = 0;
  for (const [r = 0, y = 0] of pts)
    if (y < minY + asset.height * 0.03) footprint = Math.max(footprint, r);

  const p = getProduct(asset.product);
  if (printSurface) {
    const label = createLabelMesh(printSurface, asset.label, {
      name: p.name,
      kind: p.kind.en,
      volume: `${p.volumeMl} ml`,
    });
    root.add(label);
    owned.add(label.material as Material);
    geometries.push(label.geometry);
  }
  for (const m of owned) addDissolve(m, reveal);

  return {
    asset,
    root,
    reveal,
    footprint,
    dispose() {
      for (const m of owned) {
        const tex = (m as { map?: Texture | null }).map;
        tex?.dispose();
        m.dispose();
      }
      for (const g of geometries) g.dispose();
      root.removeFromParent();
    },
  };
}

/** Free the cached GLB geometry of every product (on leaving the experience). */
export async function disposeModelCache(): Promise<void> {
  const all = [...gltfCache.values()];
  gltfCache.clear();
  for (const p of all) {
    try {
      const g = await p;
      g.scene.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose();
      });
    } catch {
      /* never loaded */
    }
  }
}
