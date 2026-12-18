// ---------------------------------------------------------------------------
// Composition at the full resolution of the screen.
//
// The world (fluid, water, matters, raymarched glass) arrives from a target
// that may be smaller than the screen. Here, at one pixel per device pixel:
//   1. the world is scaled up (and softened for the depth of field),
//   2. the title's reflection is laid in the water: the title stands on the
//      surface, so its mirror image is found by reflecting the view ray on
//      a flat surface and meeting the vertical plane of the letters; the
//      water's normals then bend it, more the further it lies from the line,
//   3. the reflection of the product models (drawn mirrored by the product
//      layer) is laid in the water the same way,
//   4. the letters themselves are drawn sharp: at rest their coverage is the
//      canvas antialiasing itself; only when they melt are they thresholded,
//   5. a static, almost invisible grain (it never changes from frame to frame).
// Only the reflection is disturbed by the water: the letters are never moved
// by it.
// ---------------------------------------------------------------------------
precision highp float;

uniform vec2 R;            // size of this target (px)
uniform sampler2D WORLD;   // the world (display-referred colour), mipmapped for the depth of field
uniform sampler2D SURF;    // rg: flow or water normal · b: reflectivity of the water · a: type visible
uniform sampler2D W;       // type layer: r = sharp glyphs, g = blurred, mipmapped
uniform sampler2D REFL;    // the product models drawn mirrored under the surface (linear, alpha)
uniform float reflOn;

uniform float melt, WR, wTh, wA, wWarp, S, gloss;
uniform vec3 wInk, rip;
uniform float dof, grain, lin;

// reflection of the type
uniform float refA;        // amount (0 = none)
uniform float wLine;       // the line the letters stand on (fraction of the layer height, from the top)
uniform vec3 camP, camT;
uniform float camF, flY;

out vec4 o;

const vec3 PEARL = vec3(.906, .89, .937);

float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 toDisplay(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }

// Catmull-Rom upscaling in five bilinear taps: when the world is drawn below
// the screen's resolution, it is enlarged without the bilinear softness.
vec3 worldSharp(vec2 uv) {
  vec2 size = vec2(textureSize(WORLD, 0));
  if (size.x >= R.x * .98) return textureLod(WORLD, uv, 0.).rgb;
  vec2 sp = uv * size, tp = floor(sp - .5) + .5, f = sp - tp;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f));
  vec2 w1 = 1. + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (.5 + f * (2. - 1.5 * f));
  vec2 w3 = f * f * (-.5 + .5 * f);
  vec2 w12 = w1 + w2;
  vec2 t12 = (tp + w2 / w12) / size, t0 = (tp - 1.) / size, t3 = (tp + 2.) / size;
  vec3 c = textureLod(WORLD, vec2(t12.x, t0.y), 0.).rgb * (w12.x * w0.y) +
           textureLod(WORLD, vec2(t0.x, t12.y), 0.).rgb * (w0.x * w12.y) +
           textureLod(WORLD, t12, 0.).rgb * (w12.x * w12.y) +
           textureLod(WORLD, vec2(t3.x, t12.y), 0.).rgb * (w3.x * w12.y) +
           textureLod(WORLD, vec2(t12.x, t3.y), 0.).rgb * (w12.x * w3.y);
  float ws = w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
  return clamp(c / ws, 0., 1.);
}

vec3 world(vec2 uv) {
  if (dof < .02) return worldSharp(uv);
  // a few taps at a coarser level of the mip chain: a soft, round bokeh
  float lod = dof * 3.2;
  vec2 r = exp2(lod) * 1.2 / vec2(textureSize(WORLD, 0));
  vec3 c = textureLod(WORLD, uv, lod).rgb * .28;
  c += textureLod(WORLD, uv + vec2(r.x, r.y * .4), lod).rgb * .18;
  c += textureLod(WORLD, uv + vec2(-r.x * .4, r.y), lod).rgb * .18;
  c += textureLod(WORLD, uv + vec2(-r.x, -r.y * .4), lod).rgb * .18;
  c += textureLod(WORLD, uv + vec2(r.x * .4, -r.y), lod).rgb * .18;
  return c;
}

// uv of the type layer for a point of the screen (p: height = 1, origin at the centre)
vec2 typeUV(vec2 p) { return vec2(p.x * R.y / R.x + .5, .5 - p.y + S / R.y); }

void main() {
  vec2 fc = gl_FragCoord.xy, uv0 = fc / R, p = (fc - .5 * R) / R.y;
  vec3 c = world(uv0);
  vec4 sv = texture(SURF, uv0);
  float water = sv.b;
  vec2 nrm = (sv.rg - .5) / 2.5;

  // --- 2. the title's reflection -------------------------------------------
  float wl = .5 - wLine + S / R.y;  // the line the letters stand on, in p units
  if (refA > .001 && wA > .002 && water > .002 && p.y < wl) {
    vec3 CW = normalize(camT - camP), CR = normalize(cross(CW, vec3(0, 1, 0))), CU = cross(CR, CW);
    vec3 rd = normalize(p.x * CR + p.y * CU + camF * CW);
    vec3 rl = normalize(p.x * CR + wl * CU + camF * CW);
    if (rd.y < -1e-4 && rl.y < -1e-4) {
      vec3 hp = camP + rd * ((flY - camP.y) / rd.y);
      vec3 pw = camP + rl * ((flY - camP.y) / rl.y);
      vec3 F = normalize(vec3(CW.x, 0., CW.z));
      float ahead = dot(pw - hp, F);  // > 0: this water lies between the camera and the letters
      if (ahead > 0.) {
        vec3 rf = vec3(rd.x, -rd.y, rd.z);
        vec3 w = hp + rf * (ahead / max(dot(rf, F), 1e-3));
        vec3 r = w - camP;
        vec2 q = vec2(dot(r, CR), dot(r, CU)) * camF / max(dot(r, CW), .01);
        float below = wl - p.y;
        // on moving water a reflection is drawn out downward and broken
        // sideways by the ripples; it is never a clean mirror image
        q.y = wl + (q.y - wl) * .84;
        q += nrm * vec2(.02 + below * .55, .006 + below * .25);
        vec2 uvr = typeUV(q);
        if (uvr.y > 0. && uvr.y < 1. && uvr.x > 0. && uvr.x < 1.) {
          // soft from the line itself, softer as it goes down
          float soft = smoothstep(0., .18, below);
          vec2 s = textureLod(W, uvr, .7 + soft * 2.6).rg;
          float v = mix(s.r, min(s.g * 1.1, 1.), .35 + .65 * soft);
          // the reflection keeps the dissolve of the letters
          v *= 1. - smoothstep(0., .35, wTh + melt * .4);
          // the surface erases it in places: where it tilts away from the letters
          float erase = clamp(1. - abs(nrm.y) * 22., .35, 1.);
          float a = refA * wA * v * clamp(water * 1.25, 0., 1.) * exp(-below * 4.) * .5 * erase;
          // a reflection is the letter's colour seen through the water's own
          c = mix(c, mix(wInk, c, .42), clamp(a, 0., .45));
        }
      }
    }
  }

  // --- 3. the product models under the surface -------------------------------
  if (reflOn > .5 && water > .002) {
    vec4 r = texture(REFL, uv0 + nrm * vec2(.03, .05));
    if (r.a > .002) {
      vec3 rc = toDisplay(r.rgb / r.a);
      c = mix(c, mix(rc, c, .2), clamp(r.a * (.25 + .75 * water), 0., 1.) * .62);
    }
  }

  // --- 4. the letters ----------------------------------------------------------
  if (wA > .002) {
    vec2 uv = vec2(uv0.x, 1. - uv0.y + S / R.y);
    if (uv.y > 0. && uv.y < 1.) {
      // the backdrop's flow drags the letters while they melt (never on the water)
      vec2 warp = water > .01 ? vec2(0) : (sv.rg - .5) * 2.;
      uv += warp * (.004 + melt * .03 + wWarp);
      vec2 s = texture(W, uv).rg;
      float v = mix(s.r, s.g * 1.15, melt);
      float aa = .07 + melt * .05;
      float th = .5 + wTh;
      float molten = smoothstep(th - aa, th + aa, v);
      // at rest the coverage of the canvas is the antialiasing: no thresholding, no stair-steps
      float m = mix(s.r, molten, clamp((melt + wTh) * 6., 0., 1.));
      if (WR < 9.) m *= smoothstep(WR, WR - .25, length(p - rip.xy));
      if (m > .001) {
        vec2 px = 1. / R;
        float gx = texture(W, uv + vec2(px.x, 0)).g - texture(W, uv - vec2(px.x, 0)).g;
        float gy = texture(W, uv + vec2(0, px.y)).g - texture(W, uv - vec2(0, px.y)).g;
        vec3 n = normalize(vec3(-gx, gy, .07));
        vec3 L = normalize(vec3(-.5, .6, .65));
        float sp = pow(max(dot(reflect(-L, n), vec3(0, 0, 1)), 0.), 26.);
        vec3 col = wInk + (sp * .75 * vec3(1, .96, .98) + (1. - n.z) * .14 * PEARL) * gloss;
        c = mix(c, col, m * wA * sv.a);
      }
    }
  }

  // --- 5. grain: fixed to the screen, never animated --------------------------
  c += (h21(floor(fc) + .5) - .5) * .008 * grain;

  o = vec4(lin > .5 ? toLinear(clamp(c, 0., 1.)) : c, 1);
}
