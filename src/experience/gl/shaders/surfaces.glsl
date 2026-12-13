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

// Milk (Gentle Cleanser): a slow plume dispersing below the surface.
float milkF(vec2 q) {
  float t = T * .02;
  vec2 w = vec2(fbm(q * .7 + vec2(t, 0)), fbm(q * .7 + vec2(3.1, -t)));
  float m = fbm(q * .65 + 2.4 * w + vec2(-t, t * .5));
  return smoothstep(.44, .8, m);
}

// Oil (Glow Concentrate): golden drops floating just under the surface; they
// drift and merge very slowly (metaballs). g = gradient of the field.
float oilF(vec2 q, out vec2 g) {
  float t = T * .05, f = 0.;
  g = vec2(0);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec2 c = vec2(sin(t * .7 + fi * 2.1) * 1.3, -.8 + cos(t * .53 + fi * 1.3) * .9) + vec2(sin(fi * 4.7), cos(fi * 3.3)) * .25;
    float r = .1 + .08 * h21(vec2(fi, 2.));
    vec2 d = q - c;
    float k = dot(d, d) + 1e-4, v = r * r / k;
    f += v;
    g += -2. * v * d / k;
  }
  return f;
}

// Balm (Recovery Cream): a blush ribbon folding in the water, like cream poured in.
float balmF(vec2 q) {
  vec2 d = q - vec2(.25, -.9);
  float r = length(d), a = atan(d.y, d.x);
  float h = sin(a * 2. + r * 3.2 - T * .035 + fbm(q * .9 + T * .008) * 2.4);
  return smoothstep(.25, .95, h) * smoothstep(2.8, .4, r);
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
