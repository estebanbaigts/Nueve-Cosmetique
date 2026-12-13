import {
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  type Texture,
  type WebGLRenderer,
} from 'three';

/**
 * The studio the products are photographed in, as an environment map.
 *
 * Glass is only as good as what it reflects. Instead of a generic HDRI, the
 * environment is a small set of softboxes around a pearly cyclorama, the way a
 * cosmetic packshot is lit: two tall strip lights (key at camera left, fill at
 * right) that draw the long vertical highlights on glass, a soft overhead, a
 * warm bounce from the milk floor and a cool rim from behind. Built once,
 * prefiltered with PMREM (about 1 MB of GPU memory).
 */
export interface StudioLights {
  key: number;
  fill: number;
  top: number;
  rim: number;
}

export const DEFAULT_LIGHTS: StudioLights = { key: 9, fill: 4, top: 1.8, rim: 5 };

function softbox(w: number, h: number, intensity: number, tint: string): Mesh {
  // A softbox has a bright core and a falloff towards its edge: a flat quad
  // would print a hard rectangle on the glass.
  const mat = new ShaderMaterial({
    uniforms: { I: { value: intensity }, C: { value: new Color(tint) } },
    vertexShader:
      'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader:
      'uniform float I; uniform vec3 C; varying vec2 vUv; void main(){ vec2 d = abs(vUv - .5) * 2.; float f = (1. - smoothstep(.55, 1., d.x)) * (1. - smoothstep(.75, 1., d.y)); gl_FragColor = vec4(C * I * f, 1.); }',
    side: 2,
    toneMapped: false,
  });
  return new Mesh(new PlaneGeometry(w, h), mat);
}

export function buildStudioScene(lights: StudioLights = DEFAULT_LIGHTS): Scene {
  const scene = new Scene();
  // Cyclorama: warm pearl above, milk around, a little darker below.
  const cyc = new Mesh(
    new SphereGeometry(20, 48, 24),
    new ShaderMaterial({
      side: BackSide,
      toneMapped: false,
      vertexShader:
        'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 vP;
        void main(){
          float y = vP.y;
          vec3 floorC = vec3(.62,.58,.56), horizon = vec3(.93,.9,.88), sky = vec3(.86,.85,.9);
          vec3 c = y < 0. ? mix(horizon, floorC, smoothstep(0., -.5, y)) : mix(horizon, sky, smoothstep(0., .8, y));
          gl_FragColor = vec4(c * .42, 1.);
        }`,
    }),
  );
  scene.add(cyc);

  // Key: tall strip, camera left, slightly in front.
  const key = softbox(2.2, 9, lights.key, '#fff6ee');
  key.position.set(-6.5, 1.5, 4);
  key.lookAt(0, 0.5, 0);
  scene.add(key);
  // Fill: narrower strip on the right.
  const fill = softbox(1.1, 8, lights.fill, '#f2f4ff');
  fill.position.set(7, 1, 2.5);
  fill.lookAt(0, 0.5, 0);
  scene.add(fill);
  // Overhead: wide and soft.
  const top = softbox(7, 5, lights.top, '#fffaf4');
  top.position.set(0, 9, 0.5);
  top.lookAt(0, 0, 0);
  scene.add(top);
  // Rim: two thin strips behind the product.
  for (const x of [-3.2, 3.2]) {
    const rim = softbox(0.7, 7, lights.rim, '#eef4ff');
    rim.position.set(x, 1.5, -7);
    rim.lookAt(0, 0.5, 0);
    scene.add(rim);
  }
  // Black flags just outside the frame, slightly behind the product: they
  // draw the dark contour lines that give thick glass its edge.
  for (const x of [-1, 1]) {
    const flag = new Mesh(
      new PlaneGeometry(3.2, 10),
      new MeshBasicMaterial({ color: '#0c0a0b', side: 2, toneMapped: false }),
    );
    flag.position.set(x * 4.2, 1, -2.2);
    flag.lookAt(0, 0.5, 0);
    scene.add(flag);
  }
  // Warm bounce from the milk floor.
  const bounce = new Mesh(
    new BoxGeometry(14, 0.1, 14),
    new MeshBasicMaterial({ color: new Color('#f3e6dc').multiplyScalar(0.55), toneMapped: false }),
  );
  bounce.position.y = -3.2;
  scene.add(bounce);
  return scene;
}

/** Prefiltered environment texture of the studio. The caller owns (and disposes) it. */
export function createStudioEnvironment(renderer: WebGLRenderer, lights?: StudioLights): Texture {
  const pmrem = new PMREMGenerator(renderer);
  const scene = buildStudioScene(lights);
  const rt = pmrem.fromScene(scene, 0.02);
  pmrem.dispose();
  scene.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      (o.material as { dispose(): void }).dispose();
    }
  });
  return rt.texture;
}
