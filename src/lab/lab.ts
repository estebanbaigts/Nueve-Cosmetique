/**
 * Model lab (development only, never built): renders candidate packaging
 * models side by side under identical conditions — same camera, same studio
 * environment, same key light, same resolution, same framing (every model is
 * scaled to the same height and stood on the same floor).
 *
 *   /lab.html?set=candidates&mode=raw    materials as shipped by the author
 *   /lab.html?set=candidates&mode=clay   one neutral material: judges geometry and normals
 *   /lab.html?set=range                  the selected range with the NUVÉ materials
 *
 * Candidate files live in .lab-cache/candidates (git-ignored; see
 * docs/ASSET_RESEARCH.md for their sources and licences).
 */
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource-variable/instrument-sans/wdth.css';
import {
  CanvasTexture,
  NeutralToneMapping,
  Box3,
  Color,
  DirectionalLight,
  Mesh,
  MeshPhysicalMaterial,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { createStudioEnvironment } from '../experience/products/studioEnvironment';
import { PRODUCT_ASSETS } from '../experience/products/assets';
import { loadProductModel } from '../experience/products/loader';
import { createWorldUniforms } from '../experience/products/materials';

interface Candidate {
  id: string;
  label: string;
  /** Material or mesh names to hide (floors, packaging boxes, backdrops). */
  hide?: RegExp;
}

const CANDIDATES: Candidate[] = [
  {
    id: '262491a7d9e545a28e587865a5c5b12f',
    label: 'Beauty Oil Bottle · dropper',
    hide: /floor|stage/i,
  },
  { id: '5a8437f66cb6495fa8a75473823c8d01', label: 'Bottle with dropper · amber' },
  { id: '99487445fdb94cd68f6183978e00ff4a', label: 'Treatment serum dropper' },
  { id: '883dcbd9e3d74891845788c73140c8d3', label: 'Oil serum dropper' },
  { id: '9461887f1ce04d3195b71547cf16b8f2', label: 'Serum bottle (romanoban)' },
  { id: '3d8237d83ee647889640c1e659626bad', label: 'Cosmetic Dropper Bottle' },
  { id: '8dc0298ff0e04779b8ba17c05e26da52', label: 'Dropper, perfect UV', hide: /plane/i },
  { id: 'baed914b020e42b59b113c39b135eddc', label: 'Serum bottle · bronze' },
  { id: 'c7943e4531f54d6e85a57f11a3221f87', label: 'Serum (opaque)' },
  {
    id: '3fe29274b22048858afc7e7758f1c572',
    label: 'Pump Bottle (nurhadimli)',
    hide: /Material\.023/,
  },
  { id: '66d77733e1be423fb45a324764f2a75a', label: 'Cosmetic bottle with pump' },
  { id: '96aa00e885a7404cb8fc617368b5ffdf', label: 'Moisturizing lotion bottle' },
  { id: '48c8eb7b59444cee828748b8e5e14638', label: 'Sanitizer / lotion bottles' },
  { id: '1986b983e79f4c6892e4adc8a91db4f2', label: 'Cosmetic Cream Jar (Wendy.H.L)' },
  { id: 'e9e725d98d104b3397e80f290b25eb34', label: 'Cosmetic Jar (obb404)' },
  { id: '34e191386cb74d4783a6fd17e23a9bcb', label: 'Simple skincare cream jar' },
  { id: '86258fd7d19446ffa9438c8d6732290e', label: 'Aluminium jar' },
  { id: 'da850eea42d5498783bdd0a5ce6d1f14', label: 'Cosmetic tube (hocza)' },
  { id: 'b439d4e1986741988a859094b3d69608', label: 'Cosmetic Tube 1 (Iron_bound)' },
  { id: '4066cb4391794554adba4fc21c5287ad', label: 'Beauty Cream Tube', hide: /box/i },
  {
    id: '8aaf1b896afb41169ab7eb8f72842cc3',
    label: 'Cream Tube (nurhadimli)',
    hide: /Material\.05[57]/,
  },
];

const params = new URLSearchParams(location.search);
const set = params.get('set') ?? 'candidates';
const mode = params.get('mode') ?? 'raw';
const only = params.get('only');
const extraHide = params.get('hide') ? new RegExp(params.get('hide') ?? '') : null;
document.documentElement.style.setProperty('--cols', params.get('cols') ?? '6');
const W = Number(params.get('w') ?? 420);
const H = Math.round(W * 1.3);

const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = NeutralToneMapping;
renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true;
const env = createStudioEnvironment(renderer);

const camera = new PerspectiveCamera(24, W / H, 0.1, 100);
camera.position.set(0, 1.05, 6.2);
camera.lookAt(0, 0.78, 0);

const clay = new MeshPhysicalMaterial({ color: '#ece6e1', roughness: 0.42, clearcoat: 0.3 });

function stage(): Scene {
  const scene = new Scene();
  scene.background = new Color('#efeae4');
  scene.environment = env;
  const sun = new DirectionalLight('#fff4ea', 1.4);
  sun.position.set(-3, 6, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 6;
  sun.shadow.camera.left = -2;
  sun.shadow.camera.right = 2;
  sun.shadow.camera.top = 3;
  sun.shadow.camera.bottom = -1;
  scene.add(sun);
  const floor = new Mesh(new PlaneGeometry(10, 10), new ShadowMaterial({ opacity: 0.18 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  return scene;
}

/** Stand any model on y = 0, centred, 1.6 units tall. */
function normalize(root: Object3D, height = 1.6): void {
  root.updateMatrixWorld(true);
  const box = new Box3().setFromObject(root, true);
  const size = box.getSize(new Vector3());
  const s = height / Math.max(size.y, 1e-6);
  root.scale.multiplyScalar(s);
  root.updateMatrixWorld(true);
  const b2 = new Box3().setFromObject(root, true);
  const c = b2.getCenter(new Vector3());
  root.position.x -= c.x;
  root.position.z -= c.z;
  root.position.y -= b2.min.y;
}

function cell(label: string, sub: string): HTMLCanvasElement {
  const div = document.createElement('div');
  div.className = 'cell';
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const cap = document.createElement('div');
  cap.className = 'cap';
  cap.innerHTML = `<b>${label}</b>${sub}`;
  div.append(cv, cap);
  document.getElementById('grid')?.append(div);
  return cv;
}

function snapshot(scene: Scene, target: HTMLCanvasElement): void {
  renderer.render(scene, camera);
  target.getContext('2d')?.drawImage(renderer.domElement, 0, 0);
}

async function candidates(): Promise<void> {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const list = only ? CANDIDATES.filter((c) => c.id.startsWith(only)) : CANDIDATES;
  for (const c of list) {
    const target = cell(c.label, `${c.id.slice(0, 8)} · ${mode}`);
    try {
      const gltf = await loader.loadAsync(`/.lab-cache/candidates/${c.id}.glb`);
      const root = gltf.scene;
      let tris = 0;
      root.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        const matName = (o.material as { name?: string }).name ?? '';
        if (c.hide && (c.hide.test(o.name) || c.hide.test(matName))) o.visible = false;
        if (extraHide && (extraHide.test(o.name) || extraHide.test(matName))) o.visible = false;
        o.castShadow = true;
        if (o.visible)
          tris += (o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0) / 3;
        if (mode === 'clay') o.material = clay;
      });
      for (let i = root.children.length - 1; i >= 0; i--) {
        const ch = root.children[i];
        if (ch && !ch.visible) root.remove(ch);
      }
      // hidden meshes must not count in the bounds
      const hidden: Object3D[] = [];
      root.traverse((o) => {
        if (!o.visible) hidden.push(o);
      });
      hidden.forEach((o) => o.removeFromParent());
      normalize(root);
      const scene = stage();
      scene.add(root);
      snapshot(scene, target);
      target.parentElement?.querySelector('.cap')?.append(` · ${Math.round(tris / 1000)}k tris`);
    } catch (error) {
      target.parentElement?.querySelector('.cap')?.append(` · failed: ${String(error)}`);
    }
  }
}

function backdrop(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const x = c.getContext('2d');
  if (x) {
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#f3efea');
    g.addColorStop(0.6, '#efeae4');
    g.addColorStop(1, '#d9d1ca');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 256);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

async function range(): Promise<void> {
  await document.fonts.ready;
  await Promise.all([
    document.fonts.load('300 100px "Fraunces Variable"'),
    document.fonts.load('italic 300 100px "Fraunces Variable"'),
    document.fonts.load('500 30px "Instrument Sans Variable"'),
  ]);
  const bd = backdrop();
  const reveal = Number(params.get('reveal') ?? 1);
  for (const asset of PRODUCT_ASSETS) {
    if (only && asset.product !== only) continue;
    const target = cell(asset.product, asset.model.name);
    const world = createWorldUniforms();
    world.resolution.value.set(W, H);
    const model = await loadProductModel(asset, { lab: true, labBackdrop: bd, world });
    model.reveal.value = reveal;
    const root = model.root;
    root.traverse((o) => {
      if (o instanceof Mesh) o.castShadow = true;
    });
    normalize(root, asset.height);
    const scene = stage();
    scene.background = bd;
    scene.add(root);
    snapshot(scene, target);
  }
}

const done = set === 'range' ? range() : candidates();
void done.then(() => {
  (window as unknown as { __labDone: boolean }).__labDone = true;
});
