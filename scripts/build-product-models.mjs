#!/usr/bin/env node
/**
 * Turns the downloaded source models (Sketchfab, CC BY 4.0) into the five
 * NUVÉ product files in public/models/.
 *
 *   node scripts/build-product-models.mjs            # all
 *   node scripts/build-product-models.mjs serum      # one product
 *
 * Sources are read from .lab-cache/candidates/<uid>.glb (git-ignored: fetch
 * them with scripts/fetch-model-sources.mjs, see docs/PRODUCT_ASSETS.md).
 *
 * For each model:
 *  1. props that are not the product are removed (floors, boxes, the
 *     author's printed label, overcaps);
 *  2. node transforms are baked, every part is renamed after its role
 *     (glass, liquid, collar, bulb, pipette, pump, lid, ...) and gets one
 *     placeholder material per role: the real materials are NUVÉ's, applied
 *     at runtime (src/experience/products/materials.ts);
 *  3. loose parts are seated (the jar lid is screwed down);
 *  4. the model is scaled to the height of the product in the scenes and
 *     stood on its base (same local frame as the former SDF packages);
 *  5. heavy parts are simplified, textures and UVs dropped, everything is
 *     welded, quantized and compressed with EXT_meshopt_compression.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  clearNodeTransform,
  dedup,
  flatten,
  getBounds,
  meshopt,
  prune,
  simplifyPrimitive,
  transformMesh,
  weld,
} from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const SRC = '.lab-cache/candidates';
const OUT = 'public/models';

/**
 * Each part rule matches a mesh name or a material name of the source. The
 * first rule that matches gives the role; `null` removes the part.
 */
export const MODELS = [
  {
    id: 'serum',
    source: '262491a7d9e545a28e587865a5c5b12f',
    height: 1.5,
    base: 0.67,
    parts: [
      [/stage|floor/i, null],
      [/label/i, null],
      [/NEW-oil|oil_mat/i, 'liquid'],
      [/pipette/i, 'pipette'],
      [/metal_cap/i, 'collar'],
      [/plastic_cap/i, 'bulb'],
      [/bottle/i, 'glass'],
    ],
  },
  {
    id: 'cleanser',
    source: '3fe29274b22048858afc7e7758f1c572',
    height: 1.52,
    base: 0.73,
    parts: [
      [/Material\.018$/, null], // author's label
      [/Material\.022$/, null], // overcap
      [/Material\.023$/, null], // packaging box
      [/Material\.019$/, 'glass'],
      [/Material\.020$/, 'liquid'],
      [/Material\.021$/, 'pump'],
      [/Material\.024$/, 'dip'],
    ],
  },
  {
    id: 'glow',
    source: '5a8437f66cb6495fa8a75473823c8d01',
    height: 1.5,
    base: 0.7,
    parts: [
      [/^liquid/i, 'liquid'],
      [/sucker-glass/i, 'pipette'],
      [/^sucker/i, 'collar'],
      [/rubber/i, 'bulb'],
      [/bottle/i, 'glass'],
    ],
  },
  {
    id: 'moisturizer',
    source: 'e9e725d98d104b3397e80f290b25eb34',
    height: 0.74,
    base: 0.68,
    parts: [
      [/Material\.001$/, null], // author's label patch
      [/Material\.004$/, 'lid'],
      [/Material\.003$/, 'cream'],
      [/Material\.002$/, 'glass'],
    ],
    // the source jar leans by ~5°: stand it on the axis of its own wall
    upright: 'glass',
    // the lid is modelled floating above the neck: screw it down onto the jar shoulder
    seat: { part: 'lid', on: 'glass', gap: 0.003 },
  },
  {
    id: 'recovery',
    source: '4066cb4391794554adba4fc21c5287ad',
    height: 1.34,
    base: 0.7,
    parts: [
      [/box/i, null],
      [/Tube\.006_Top/i, 'crimp'],
      [/Tube\.006_Base/i, 'body'],
      [/Cap/i, 'cap'],
    ],
  },
];

/** Triangle budget per role before simplification kicks in. */
const BUDGET = 14000;

function roleOf(model, node) {
  const mesh = node.getMesh();
  const names = [node.getName(), mesh?.getName() ?? ''];
  for (const prim of mesh?.listPrimitives() ?? []) names.push(prim.getMaterial()?.getName() ?? '');
  for (const [re, role] of model.parts) if (names.some((n) => re.test(n))) return role;
  return undefined;
}

function tris(mesh) {
  return mesh
    .listPrimitives()
    .reduce(
      (n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3,
      0,
    );
}

async function build(io, model) {
  const doc = await io.read(`${SRC}/${model.source}.glb`);
  const root = doc.getRoot();
  let axis = null;
  if (model.upright) {
    // local Y of the main part, in world space
    const node = root.listNodes().find((n) => n.getMesh() && roleOf(model, n) === model.upright);
    const m = node.getWorldMatrix();
    const l = Math.hypot(m[4], m[5], m[6]);
    axis = [m[4] / l, m[5] / l, m[6] / l];
  }
  await doc.transform(flatten());
  for (const node of root.listNodes()) if (node.getMesh()) clearNodeTransform(node);

  const materials = new Map();
  const material = (role) => {
    if (!materials.has(role)) materials.set(role, doc.createMaterial(role));
    return materials.get(role);
  };
  const parts = new Map();
  for (const node of root.listNodes()) {
    if (!node.getMesh()) continue;
    const role = roleOf(model, node);
    if (role === undefined) throw new Error(`${model.id}: no rule for "${node.getName()}"`);
    if (role === null) {
      node.dispose();
      continue;
    }
    node.setName(role);
    const mesh = node.getMesh();
    mesh.setName(role);
    for (const prim of mesh.listPrimitives()) {
      prim.setMaterial(material(role));
      for (const sem of prim.listSemantics())
        if (sem !== 'POSITION' && sem !== 'NORMAL') prim.setAttribute(sem, null);
    }
    if (!parts.has(role)) parts.set(role, []);
    parts.get(role).push(node);
  }

  const meshesOf = (role) => [...new Set(parts.get(role).map((n) => n.getMesh()))];
  const applyAll = (m) => {
    for (const mesh of new Set([...parts.values()].flat().map((n) => n.getMesh())))
      transformMesh(mesh, m);
  };

  if (axis) {
    // rotation taking `axis` to +Y (Rodrigues), column-major
    const [x, y, z] = axis;
    const v = [-z, 0, x]; // axis × up
    const c = y;
    const k = 1 / (1 + c);
    const R = [
      1 - k * (v[1] * v[1] + v[2] * v[2]),
      k * v[0] * v[1] + v[2],
      k * v[0] * v[2] - v[1],
      0,
      k * v[0] * v[1] - v[2],
      1 - k * (v[0] * v[0] + v[2] * v[2]),
      k * v[1] * v[2] + v[0],
      0,
      k * v[0] * v[2] + v[1],
      k * v[1] * v[2] - v[0],
      1 - k * (v[0] * v[0] + v[1] * v[1]),
      0,
      0,
      0,
      0,
      1,
    ];
    applyAll(R);
  }

  /** Radius / height samples of a part, around the axis of the main part. */
  const profile = (role, cx, cz) => {
    const pts = [];
    const v = [0, 0, 0];
    for (const mesh of meshesOf(role))
      for (const prim of mesh.listPrimitives()) {
        const pos = prim.getAttribute('POSITION');
        for (let i = 0; i < pos.getCount(); i++) {
          pos.getElement(i, v);
          pts.push([Math.hypot(v[0] - cx, v[2] - cz), v[1]]);
        }
      }
    return pts;
  };

  if (model.seat) {
    // The lid has an inner liner that reaches lower than its skirt, and the jar
    // a threaded neck above its wall: the skirt (outermost ring of the lid)
    // comes down onto the shoulder (top of the outermost ring of the jar).
    const b = parts.get(model.seat.on).map((n) => getBounds(n));
    const cx = (b[0].min[0] + b[0].max[0]) / 2;
    const cz = (b[0].min[2] + b[0].max[2]) / 2;
    const jar = profile(model.seat.on, cx, cz);
    const jr = Math.max(...jar.map(([r]) => r));
    const shoulder = Math.max(...jar.filter(([r]) => r > jr * 0.97).map(([, y]) => y));
    const lid = profile(model.seat.part, cx, cz);
    const lr = Math.max(...lid.map(([r]) => r));
    const skirt = Math.min(...lid.filter(([r]) => r > lr * 0.97).map(([, y]) => y));
    const dy = shoulder + model.seat.gap - skirt;
    console.log(
      `seat ${model.seat.part}: shoulder ${shoulder.toFixed(3)}, skirt ${skirt.toFixed(3)}, dy ${dy.toFixed(3)}`,
    );
    for (const mesh of meshesOf(model.seat.part))
      transformMesh(mesh, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, dy, 0, 1]);
  }

  // scale and seat: height → model.height, base at -model.base, centred on the main part
  const scene = root.listScenes()[0];
  const all = getBounds(scene);
  const mainRole = parts.has('glass') ? 'glass' : 'body';
  const mb = parts
    .get(mainRole)
    .map((n) => getBounds(n))
    .reduce((a, b) => ({
      min: a.min.map((v, i) => Math.min(v, b.min[i])),
      max: a.max.map((v, i) => Math.max(v, b.max[i])),
    }));
  const s = model.height / (all.max[1] - all.min[1]);
  const cx = (mb.min[0] + mb.max[0]) / 2;
  const cz = (mb.min[2] + mb.max[2]) / 2;
  const m = [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, -cx * s, -all.min[1] * s - model.base, -cz * s, 1];
  const done = new Set();
  for (const nodes of parts.values())
    for (const n of nodes) {
      const mesh = n.getMesh();
      if (done.has(mesh)) continue;
      done.add(mesh);
      transformMesh(mesh, m);
    }

  await doc.transform(weld(), dedup());
  await MeshoptSimplifier.ready;
  for (const mesh of root.listMeshes()) {
    const t = tris(mesh);
    if (t > BUDGET) {
      const ratio = BUDGET / t;
      for (const prim of mesh.listPrimitives()) {
        simplifyPrimitive(prim, {
          simplifier: MeshoptSimplifier,
          ratio,
          error: 0.0008,
          lockBorder: true,
        });
      }
    }
  }
  await doc.transform(prune({ keepLeaves: false }));
  await MeshoptEncoder.ready;
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));

  const stats = {};
  for (const mesh of root.listMeshes())
    stats[mesh.getName()] = (stats[mesh.getName()] ?? 0) + tris(mesh);
  const bin = await io.writeBinary(doc);
  await writeFile(`${OUT}/${model.id}.glb`, bin);
  const b = getBounds(scene);
  return {
    id: model.id,
    bytes: bin.byteLength,
    triangles: Object.values(stats).reduce((a, b) => a + b, 0),
    parts: stats,
    bounds: { min: b.min.map((v) => +v.toFixed(3)), max: b.max.map((v) => +v.toFixed(3)) },
  };
}

const only = process.argv[2];
await mkdir(OUT, { recursive: true });
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
for (const model of MODELS) {
  if (only && model.id !== only) continue;
  const r = await build(io, model);
  console.log(
    `${r.id.padEnd(12)} ${(r.bytes / 1024).toFixed(0).padStart(5)} KB  ${String(r.triangles).padStart(6)} tris  ${JSON.stringify(r.parts)}  ${JSON.stringify(r.bounds)}`,
  );
}
