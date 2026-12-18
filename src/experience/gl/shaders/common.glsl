// ---------------------------------------------------------------------------
// NUVÉ — shared uniforms, constants and noise.
// The whole site is drawn by one fullscreen fragment shader. The opening
// (fluid + melting wordmark + raymarched dropper) is the reference; every
// later scene is a set of uniform values for the same program.
// ---------------------------------------------------------------------------
precision highp float;
#define NB 5

uniform vec2 R;          // size of the world target (px); the world is drawn below screen resolution
uniform float T;         // time (s)
uniform vec2 M, MV;      // pointer (screen units, height = 1) and its velocity

// type layer (wordmark / titles drawn in a 2D canvas; R = sharp, G = blurred). The world only
// samples it for what is seen *through* glass; the letters themselves are composed afterwards
// at full resolution (composite.glsl), with their reflection in the water.
uniform sampler2D W;
uniform float melt;      // 0 sharp → 1 molten
uniform float WR;        // reveal radius around the impact (intro)
uniform float wTh;       // extra threshold: dissolves the letters
uniform float wA;        // layer opacity
uniform float wWarp;     // extra drift by the fluid flow
uniform float S;         // vertical offset of the layer (px of this target)
uniform vec3 wInk;       // letter colour
uniform vec3 drop, rip;  // 2D falling drop (xy, radius) and impact ripple (xy, age)

// product label atlas (5 rows, one per product, white text on black)
uniform sampler2D LBL;

// the pearly backdrop and the water
uniform vec3 bgT; uniform float bgA;  // tint of the milky fluid
uniform float deep;                    // darker, deeper grade
uniform vec4 mW;                       // matters suspended in the water: clear water, milk, oil, balm
uniform float clar;                    // 0 = opaque milk pool, 1 = clear pearly water (the matters show)
uniform float ptr;                     // the pointer troubles the surface (0..1)
uniform float halo;                    // the water takes the tint of the products standing in it

// camera
uniform vec3 camP, camT; uniform float camF;

// studio: the pool
uniform float flA, flY;  // pool amount and height
uniform vec4 rip2;       // ripple on the pool: xz, age (<0 = none), amplitude
uniform float lightA, back, bub, tilt;

// bottles: one slot per product (type == slot)
uniform vec4 bP[NB];     // world position xyz, scale
uniform vec4 bR[NB];     // rotation y, alpha, reveal, type
uniform vec3 bL[NB];     // liquid / material tint
uniform vec4 dropW;      // falling serum drop in world space (xyz, radius)
uniform float bHide[NB]; // 1 = the slot is drawn by the product layer (real model): not raymarched
uniform float bFoot[NB]; // radius of the real model's base (local units), for the pool

// Two targets: the picture, and what the composition needs to know about each pixel:
// rg = flow of the backdrop (letters drift with it) or normal of the water, b = how much the
// water reflects here (0 off the pool), a = 1 where nothing stands in front of the type.
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 o1;

const vec3 MILK = vec3(.969, .953, .933), CREAM = vec3(.914, .843, .765), PEARL = vec3(.906, .89, .937),
           BLUSH = vec3(.937, .784, .761), INK = vec3(.165, .133, .149);
const vec3 TINT[5] = vec3[5](vec3(.725, .863, .878), vec3(.867, .902, .933), vec3(.886, .702, .416),
                             vec3(.937, .886, .8), vec3(.937, .761, .737));

vec2 WARP;  // flow offset of the last fluid() call, used to drag the letters
bool WORDIN = false; // the type is drawn into the world only where it is seen through glass
float DROPC = 0.;    // coverage of the 2D drop of the opening (it falls in front of the type)
vec3 CR, CU, CW;

float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y);
}
// Octaves of fbm for the next calls: OCT for what is seen directly (the backdrop),
// fewer for what is soft by nature (reflections, caustics, the depths of the milk):
// the last octave is a sixteenth of the amplitude and does not show there.
int FOCT = OCT;
float fbm(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < OCT; i++) {
    if (i >= FOCT) { v += a * .5; break; }  // the mean of the missing octaves keeps the level
    v += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5;
  }
  return v;
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float sm01(float a, float b, float x) { return smoothstep(a, b, x); }
