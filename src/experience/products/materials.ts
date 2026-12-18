import {
  Color,
  DoubleSide,
  FrontSide,
  type IUniform,
  MeshPhysicalMaterial,
  type Texture,
  Vector2,
} from 'three';

/**
 * NUVÉ material library.
 *
 * Every product is assembled from a short list of physically based materials
 * tuned like a studio packshot: glass that reflects the softboxes and refracts
 * the milk behind it, liquids that sit inside the glass, metals with
 * controlled highlights. Products differ by recipe, not by recolouring the
 * same material.
 *
 * Liquids and inner glass parts are deliberately *not* transmissive. three.js
 * cannot see a transmissive object through another one, so a serum drawn as
 * a second transmissive volume would vanish inside the bottle. Instead the
 * liquid is an opaque surface that samples the picture behind it (the shader
 * world, `world.texture`) with its own refraction and tint: the bottle then
 * refracts the liquid like any opaque object.
 */

/** Uniforms shared by every material of the product layer. */
export interface WorldUniforms {
  /** The picture behind the products (the raymarched world), screen space. */
  texture: IUniform<Texture | null>;
  /** Size of the drawing buffer in pixels. */
  resolution: IUniform<Vector2>;
  time: IUniform<number>;
  /** Backlight of the scene (0..1): liquids and glass edges glow. */
  back: IUniform<number>;
  /** Depth of field: softness of the backdrop (0 sharp → 1 very soft). */
  blur: IUniform<number>;
}

export function createWorldUniforms(): WorldUniforms {
  return {
    texture: { value: null },
    resolution: { value: new Vector2(1, 1) },
    time: { value: 0 },
    back: { value: 0 },
    blur: { value: 0 },
  };
}

export type GlassKind = 'clear' | 'frosted' | 'amber' | 'opal';
export type LiquidKind = 'water' | 'gel' | 'oil' | 'innerGlass';
export type MetalKind = 'silver' | 'brushed' | 'gold' | 'pearlMetal';
export type SoftKind = 'nudeRubber' | 'plumLacquer' | 'pearl' | 'satinTube' | 'milkPlastic';

/** Glass. Thickness is in model units (a 30 ml bottle is ~1.5 units tall). */
export function glass(kind: GlassKind, world?: WorldUniforms): MeshPhysicalMaterial {
  const m = new MeshPhysicalMaterial({
    color: '#ffffff',
    metalness: 0,
    roughness: 0.03,
    transmission: 1,
    ior: 1.52,
    thickness: 0.22,
    specularIntensity: 1,
    envMapIntensity: 1.15,
    clearcoat: 0.35,
    clearcoatRoughness: 0.04,
    side: FrontSide,
  });
  m.name = `glass-${kind}`;
  // Thick glass seen edge-on: the light crosses a long path in the wall and
  // the edge reads as a darker contour line, as in a studio photograph.
  const edge = { clear: 0.5, frosted: 0.22, amber: 0.55, opal: 0.18 }[kind];
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uEdgeDark = { value: edge };
    shader.uniforms.uBack = world?.back ?? { value: 0 };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uEdgeDark, uBack;')
      .replace(
        '#include <transmission_fragment>',
        `#include <transmission_fragment>
  {
    float nvFacing = abs(dot(normalize(normal), normalize(vViewPosition)));
    float nvRim = pow(1. - nvFacing, 2.2);
    // against the light the edge turns from a dark line into a warm glowing one
    totalDiffuse *= 1. - uEdgeDark * nvRim * (1. - uBack);
    totalDiffuse += vec3(1., .8, .55) * uBack * pow(1. - nvFacing, 4.) * .9;
  }`,
      );
  };
  m.customProgramCacheKey = () => 'nv-glass';
  switch (kind) {
    case 'clear':
      // thick, very slightly green-blue in its mass like real flint glass, with a
      // trace of dispersion at the shoulders and the base
      m.attenuationColor = new Color('#e9f6f3');
      m.attenuationDistance = 1.6;
      m.thickness = 0.32;
      m.dispersion = 0.12;
      break;
    case 'frosted':
      // acid-etched: the highlights spread, the content reads as a soft shape
      m.roughness = 0.42;
      m.clearcoat = 0;
      m.thickness = 0.2;
      m.attenuationColor = new Color('#f4f6f8');
      m.attenuationDistance = 2;
      m.envMapIntensity = 0.9;
      break;
    case 'amber':
      // apothecary amber: dark in the mass, clear enough to show the oil level
      m.attenuationColor = new Color('#7a3810');
      m.attenuationDistance = 0.38;
      m.thickness = 0.24;
      m.dispersion = 0.08;
      m.color = new Color('#fff1df');
      break;
    case 'opal':
      // milky glass: lets light through, hides what is inside
      m.transmission = 0.55;
      m.roughness = 0.18;
      m.color = new Color('#f7f3ef');
      m.thickness = 0.6;
      m.attenuationColor = new Color('#f1e8e2');
      m.attenuationDistance = 0.25;
      m.sheen = 0.6;
      m.sheenColor = new Color('#fff6f0');
      m.sheenRoughness = 0.5;
      m.clearcoat = 0.8;
      break;
  }
  return m;
}

/**
 * Fine vertical ribs around the package axis (a knurled collar, a ribbed pump
 * ring), as a normal perturbation: the source parts are smooth.
 */
function addRibs(
  m: MeshPhysicalMaterial,
  count: number,
  depth: number,
  minR: number,
  brush = 0,
): void {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uRibN = { value: count };
    shader.uniforms.uRibK = { value: depth };
    shader.uniforms.uRibR = { value: minR };
    shader.uniforms.uBrush = { value: brush };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vRibXZ; varying vec3 vRibT; varying float vRibY;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n  vRibXZ = position.xz;\n  vRibY = position.y;\n  vRibT = normalize(normalMatrix * vec3(-position.z, 0., position.x) + 1e-6);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vRibXZ; varying vec3 vRibT; varying float vRibY; uniform float uRibN, uRibK, uRibR, uBrush;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
  {
    float a = atan(vRibXZ.y, vRibXZ.x) * uRibN;
    // only on the side wall, not on the flat top
    float side = smoothstep(.8, .97, 1. - abs(dot(normal, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz))));
    // and only on the wide rings (a collar), not on a thin stem
    side *= step(uRibR, length(vRibXZ));
    normal = normalize(normal + normalize(vRibT) * sin(a) * uRibK * side);
    // brushed metal: very fine circular grooves around the axis spread each
    // highlight into a soft vertical band (the parts have no UVs for anisotropy)
    if (uBrush > 0.) {
      vec3 upV = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
      // the grooves fade before they get finer than the pixels (no shimmer)
      float ph = vRibY * 1100.;
      float fade = clamp(1. - fwidth(ph) / 2.5, 0., 1.);
      float g = sin(ph) * .6 + sin(ph * 1.57 + 1.3) * .4;
      normal = normalize(normal + upV * g * uBrush * fade);
    }
  }`,
      );
  };
  m.customProgramCacheKey = () => `nv-ribs-${count}-${minR}-${brush}`;
}

/** `ribs`: knurl count around the axis; `ribMinR`: no ribs closer to the axis than this (model units). */
export function metal(kind: MetalKind, ribs = 0, ribMinR = 0): MeshPhysicalMaterial {
  const m = new MeshPhysicalMaterial({ metalness: 1, roughness: 0.2, envMapIntensity: 1 });
  m.name = `metal-${kind}`;
  if (ribs > 0 || kind === 'brushed')
    addRibs(m, ribs, 0.35, ribMinR, kind === 'brushed' ? 0.07 : 0);
  switch (kind) {
    case 'silver':
      // polished silver under a thin lacquer: crisp softbox lines, a second,
      // sharper reflection on top, never a flat grey
      m.color = new Color('#e6e3e0');
      m.roughness = 0.12;
      m.clearcoat = 0.6;
      m.clearcoatRoughness = 0.03;
      break;
    case 'brushed':
      // brushed aluminium: lighter, cooler, the highlights spread into bands
      m.color = new Color('#d9d8d7');
      m.roughness = 0.36;
      break;
    case 'gold':
      // warm, slightly pink gold, polished
      m.color = new Color('#e6c48c');
      m.roughness = 0.16;
      m.clearcoat = 0.4;
      m.clearcoatRoughness = 0.05;
      break;
    case 'pearlMetal':
      m.color = new Color('#e8e2e4');
      m.roughness = 0.26;
      m.iridescence = 0.55;
      m.iridescenceIOR = 1.5;
      m.iridescenceThicknessMinimum = 260;
      m.iridescenceThicknessMaximum = 520;
      break;
  }
  return m;
}

export function soft(kind: SoftKind, tint?: string): MeshPhysicalMaterial {
  const m = new MeshPhysicalMaterial({ metalness: 0, roughness: 0.5 });
  m.name = `soft-${kind}`;
  switch (kind) {
    case 'nudeRubber':
      m.color = new Color(tint ?? '#e4c3b4');
      m.roughness = 0.58;
      m.sheen = 0.8;
      m.sheenColor = new Color('#fbe9e0');
      m.sheenRoughness = 0.6;
      break;
    case 'plumLacquer':
      m.color = new Color(tint ?? '#4f2333');
      m.roughness = 0.28;
      m.clearcoat = 1;
      m.clearcoatRoughness = 0.06;
      break;
    case 'pearl':
      m.color = new Color(tint ?? '#f1ece9');
      m.roughness = 0.3;
      m.clearcoat = 0.9;
      m.clearcoatRoughness = 0.12;
      m.iridescence = 0.3;
      m.iridescenceThicknessMinimum = 180;
      m.iridescenceThicknessMaximum = 420;
      m.sheen = 0.4;
      m.sheenColor = new Color('#ffffff');
      break;
    case 'satinTube':
      m.color = new Color(tint ?? '#efd3cc');
      m.roughness = 0.42;
      m.clearcoat = 0.35;
      m.clearcoatRoughness = 0.35;
      m.sheen = 0.5;
      m.sheenColor = new Color('#fff1ec');
      m.sheenRoughness = 0.45;
      break;
    case 'milkPlastic':
      m.color = new Color(tint ?? '#f3efec');
      m.roughness = 0.4;
      m.transmission = 0.25;
      m.thickness = 0.05;
      break;
  }
  return m;
}

const LIQUID: Record<
  LiquidKind,
  { tint: string; diffuse: number; refract: number; absorb: number; edge: number }
> = {
  // aqueous serum: almost invisible, a cool tint gathering at the edges
  water: { tint: '#a9dbdf', diffuse: 0.02, refract: 0.05, absorb: 0.32, edge: 0.55 },
  // cleansing gel: clear, a little denser
  gel: { tint: '#d2e0ee', diffuse: 0.06, refract: 0.045, absorb: 0.25, edge: 0.4 },
  // golden oil: rich and warm everywhere, darker with depth
  oil: { tint: '#d9902f', diffuse: 0.04, refract: 0.07, absorb: 0.55, edge: 0.35 },
  // a glass pipette seen through the bottle
  innerGlass: { tint: '#eef7f6', diffuse: 0.015, refract: 0.1, absorb: 0.04, edge: 0.3 },
};

/**
 * A liquid (or a thin glass part) inside a bottle: opaque for three.js, but its
 * colour is the world behind it, refracted along the normal and tinted by the
 * liquid, plus the reflections of the studio.
 */
export function liquid(
  kind: LiquidKind,
  world: WorldUniforms,
  tint?: string,
): MeshPhysicalMaterial {
  const spec = LIQUID[kind];
  const t = new Color(tint ?? spec.tint);
  const m = new MeshPhysicalMaterial({
    color: t.clone().multiplyScalar(spec.diffuse),
    roughness: kind === 'gel' ? 0.12 : 0.05,
    metalness: 0,
    ior: kind === 'oil' ? 1.47 : 1.34,
    specularIntensity: 0.8,
    clearcoat: 0.5,
    envMapIntensity: 0.9,
    side: DoubleSide,
  });
  m.name = `liquid-${kind}`;
  const uniforms = {
    uWorld: world.texture,
    uRes: world.resolution,
    uTint: { value: t },
    uRefract: { value: spec.refract },
    uAbsorb: { value: spec.absorb },
    uEdge: { value: spec.edge },
    uMeniscus: { value: kind === 'innerGlass' ? 0 : 1 },
    uBack: world.back,
    uBlur: world.blur,
  };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLiquidUp;')
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\n  vLiquidUp = normalize(objectNormal).y;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform sampler2D uWorld; uniform vec2 uRes; uniform vec3 uTint; uniform float uRefract, uAbsorb, uEdge, uMeniscus, uBack, uBlur;
varying float vLiquidUp;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
{
  vec3 nV = normalize(vNormal);
  float facing = abs(dot(nV, normalize(vViewPosition)));
  vec2 suv = gl_FragCoord.xy / uRes - nV.xy * uRefract * (1. - facing * .5);
  vec3 seen = textureLod(uWorld, clamp(suv, .001, .999), uBlur * 2.5).rgb;
  // a longer path through the liquid at grazing angles: deeper tint, a little darker
  float a = clamp(uAbsorb + uEdge * pow(1. - facing, 1.5), 0., 1.);
  totalEmissiveRadiance += seen * mix(vec3(1.), uTint, a) * (1. - .3 * a * a);
  // the free surface (normal up, in the package frame): a bright meniscus line
  // where it meets the glass, the surface itself a little lighter
  // backlit, the liquid gathers the light and glows in its own colour
  totalEmissiveRadiance += mix(uTint, uTint * uTint, .5) * uBack * (.12 + .9 * pow(1. - facing, 2.5));
  if (uMeniscus > 0.) {
    float up = smoothstep(.7, .95, vLiquidUp);
    totalEmissiveRadiance += uTint * up * .08 + vec3(1.) * up * pow(1. - facing, 3.) * .5 * uMeniscus;
  }
}`,
      );
  };
  m.customProgramCacheKey = () => `liquid-${kind}`;
  return m;
}
