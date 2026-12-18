// ---------------------------------------------------------------------------
// Screen-space surfaces: the milky fluid of the opening (the pearly backdrop
// every scene stands in front of and the water reflects), the matters that
// live *in* the water, and the type as seen through glass.
// ---------------------------------------------------------------------------

// Milky pearlescent fluid (opening reference): two levels of domain warping,
// cursor push, impact ripple, thin-film iridescence.
vec3 fluid(vec2 p) {
  float t = T * .04;
  vec2 d = p - M;
  p -= MV * exp(-dot(d, d) * 6.) * .6;
  if (rip.z >= 0.) {
    vec2 rd = p - rip.xy;
    float r = length(rd);
    float w = sin(r * 42. - rip.z * 10.) * exp(-r * 2.) * exp(-rip.z * .9) * smoothstep(rip.z * .8 + .08, rip.z * .8 - .25, r);
    p += rd / (r + 1e-3) * w * .02;
  }
  vec2 q = vec2(fbm(p * 1.2 + vec2(0, t)), fbm(p * 1.2 + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p * 1.4 + 2.6 * q + vec2(1.7, 9.2) + t * 1.4), fbm(p * 1.4 + 2.6 * q + vec2(8.3, 2.8) - t));
  float f = fbm(p + 2. * r);
  WARP = r - .5;
  vec3 c = mix(MILK, PEARL, smoothstep(.35, .8, q.x));
  c = mix(c, CREAM, smoothstep(.45, .85, f) * .7);
  c = mix(c, BLUSH, smoothstep(.55, .9, r.y) * .3);
  vec3 ir = .5 + .5 * cos(6.2831 * (f * 2.5 + r.x * 1.5 + t * 3. + vec3(0, .33, .67)));
  float band = smoothstep(.12, 0., abs(f - .56));
  c = mix(c, mix(c, ir, .45) + .05, band * .35);
  c += (smoothstep(.5, .8, r.x) - .3) * .05;
  c = mix(c, c * bgT * 1.12, bgA);
  return c;
}

// --- matters suspended in the pool (world xz of a plane under the surface) ---
// One body of water carries every texture: they differ by viscosity, tint and
// light, never by a hard edge.

// Each matter arrives from one point of the pool and spreads through the water
// as its weight rises (scroll): the change of matter is seen happening.
const vec2 MSRC = vec2(.15, -1.25);
float spreadM(vec2 q, float w, float seed) {
  float d = length(q - MSRC) + (fbm(q * 1.4 + seed) - .5) * 1.1;
  return smoothstep(0., .45, w * 4.2 - d);
}

// Water (Hydra Serum): the light the surface focuses on the floor. Two
// layers of different scale and speed, kept soft: fine, calm and precise,
// never a bright net.
float causticF(vec2 q) {
  float a = fbm(q * 1.7 + vec2(T * .07, T * .045));
  float b = fbm(q * 2.1 + vec2(-T * .06, T * .08) + 3.7);
  float l = 1. - clamp(abs(a - b) * 5.5, 0., 1.);
  float c = fbm(q * 3.4 + vec2(T * .05, -T * .04) + 9.1);
  float d = fbm(q * 3.9 - vec2(T * .04, T * .06) + 1.3);
  float l2 = 1. - clamp(abs(c - d) * 6., 0., 1.);
  return l * l * l * .75 + l2 * l2 * l2 * l2 * .35;
}

// Milk (Gentle Cleanser): milk poured into water. It is not a flat cloud but
// a volume: the refracted ray crosses several depths, each with its own
// curling field; the upper layers catch the light, the deep ones turn cool
// and shadowed, and thin tendrils lead the front as it sinks and spreads.
#ifndef MLAYERS
#define MLAYERS 5
#endif
vec4 milkVol(vec2 sq, vec3 tr, float w) {
  float t = T * .05;
  vec4 acc = vec4(0);
  for (int i = 0; i < MLAYERS; i++) {
    float fi = (float(i) + .5) / float(MLAYERS);
    float depth = .06 + fi * 1.05;
    vec2 q = sq + tr.xz * (depth / max(-tr.y, .18));
    vec2 r = q - MSRC;
    float ang = (.45 + fi * .5) * exp(-dot(r, r) * .3) * sin(t * .9 + fi * 1.7);
    q = MSRC + rot(-ang) * r;
    // the warp and the plumes are broad: two octaves are enough for them
    int fo = FOCT;
    FOCT = 2;
    vec2 v = vec2(fbm(q * .75 + vec2(t, fi * 3.)), fbm(q * .75 + vec2(3.1 + fi, -t)));
    // plumes, with clear water between them
    float plume = smoothstep(.36, .6, fbm(q * .38 + vec2(fi * .7, t * .5) + 11.));
    FOCT = fo;
    float m = fbm(q * (.85 + fi * .45) + 2.6 * v + vec2(-t, t * .6));
    float dens = smoothstep(.4 + fi * .04, .62, m) * (.3 + .7 * plume);
    float rid = 1. - abs(m * 2. - 1.);
    dens = max(dens, pow(rid, 6.) * .55 * (.3 + fi) * plume);
    // the cloud sinks as it spreads: the deep layers arrive later
    float front = w * 4.4 - (length(q - MSRC) + (v.x - .5) * 1.3) - fi * .6;
    dens *= smoothstep(0., .55, front);
    float a = clamp(dens * .9, 0., 1.);
    vec3 lc = mix(vec3(1., .995, .985), vec3(.78, .84, .9), fi * fi) * (1. - .18 * acc.a);
    acc.rgb += (1. - acc.a) * a * lc;
    acc.a += (1. - acc.a) * a;
  }
  return acc;
}

// Oil (Glow Concentrate): drops of oil floating just under the surface, of
// different sizes, drifting slowly and merging (metaballs). g = gradient.
float oilF(vec2 q, out vec2 g) {
  float t = T * .09, f = 0.;
  g = vec2(0);
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    vec2 c = vec2(sin(t * .6 + fi * 2.1) * 1.2, -1.3 + cos(t * .47 + fi * 1.3) * .6) + vec2(sin(fi * 4.7), cos(fi * 3.3)) * .3;
    float r = .09 + .2 * h21(vec2(fi, 2.)) * h21(vec2(fi, 5.));
    r *= smoothstep(fi * .08, fi * .08 + .25, mW.z);
    vec2 d = q - c;
    float k = dot(d, d) + 1e-4, v = r * r / k;
    f += v;
    g += -2. * v * d / k;
  }
  return f;
}

// Balm (Recovery Cream): a thick cream laid down in a ribbon that coils and
// folds over itself. A height field, so it can be lit: rounded crests,
// shadowed folds. It moves very slowly.
float balmH(vec2 q) {
  float t = T * .035;
  vec2 d = q - MSRC;
  float r = length(d), a = atan(d.y, d.x);
  float wv = fbm(q * .6 + vec2(t, -t));
  float f1 = sin(a * 3. + r * 7.5 - t * 3. + wv * 3.2);
  float f2 = sin(dot(q, vec2(4.1, 2.2)) + wv * 4.4 - t * 2.);
  float f3 = sin(dot(q, vec2(-1.7, 5.3)) + wv * 2.6 + t * 1.5);
  // the coil relaxes at its centre: no pinched point
  f1 *= smoothstep(.0, .45, r);
  float h = smoothstep(-.8, .9, f1) * .55 + smoothstep(-.5, .9, f2) * .3 * smoothstep(.2, 1.1, r) + smoothstep(.2, .95, f3) * .15;
  return h + (wv - .5) * .1;
}

// Type layer: mixing toward the blurred channel and thresholding melts the
// letters; the gradient of the blurred channel gives a lacquer bevel.
vec3 word(vec3 c, vec2 fc, vec2 p) {
  if (wA < .002) return c;
  vec2 uv = vec2(fc.x / R.x, (R.y - fc.y + S) / R.y);
  if (uv.y > 1. || uv.y < 0.) return c;
  uv += WARP * (.004 + melt * .03 + wWarp);
  vec2 s = texture(W, uv).rg;
  float v = mix(s.r, s.g * 1.15, melt);
  float aa = .07 + melt * .05;
  float th = .5 + wTh;
  float m = smoothstep(th - aa, th + aa, v);
  if (WR < 9.) m *= smoothstep(WR, WR - .25, length(p - rip.xy));
  float gx = texture(W, uv + vec2(1. / R.x, 0)).g - texture(W, uv - vec2(1. / R.x, 0)).g;
  float gy = texture(W, uv + vec2(0, 1. / R.y)).g - texture(W, uv - vec2(0, 1. / R.y)).g;
  vec3 n = normalize(vec3(-gx, gy, .07));
  vec3 L = normalize(vec3(-.5, .6, .65));
  float sp = pow(max(dot(reflect(-L, n), vec3(0, 0, 1)), 0.), 26.);
  vec3 col = wInk + sp * .75 * vec3(1, .96, .98) + (1. - n.z) * .14 * PEARL;
  return mix(c, col, m * wA);
}

vec3 wallC(vec2 fc, vec2 p) {
  vec3 c = fluid(p);
  c = mix(c, c * vec3(.6, .53, .58) + vec3(.02, .012, .018), deep);
  if (WORDIN) c = word(c, fc, p);
  if (drop.z > 0.) {
    vec2 dd = p - drop.xy;
    float r = length(dd) / drop.z;
    if (r < 1.) {
      vec3 n = vec3(dd / drop.z, sqrt(1. - r * r));
      float s = pow(max(dot(n, normalize(vec3(-.4, .5, .8))), 0.), 40.);
      float cov = smoothstep(1., .9, r);
      c = mix(c, mix(MILK, INK, .18) * (.8 + .2 * n.z) + s, cov);
      if (!WORDIN) DROPC = cov;
    }
  }
  return c;
}
