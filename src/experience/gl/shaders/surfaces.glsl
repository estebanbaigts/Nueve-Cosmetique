// ---------------------------------------------------------------------------
// Screen-space surfaces: the milky fluid (opening, unchanged), the four
// texture materials, the ritual strata, the final convergence and the type
// layer. wallC() composes them into the "wall" every scene sits in front of.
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

// Final scene: every product tint spirals into one milky drop.
vec3 converge(vec2 p) {
  float r = length(p), a = atan(p.y, p.x);
  float sw = a + conv * 2.4 / (r + .22) - T * .12;
  vec2 q = vec2(cos(sw), sin(sw)) * r;
  float f = fbm(q * 2.4 + vec2(T * .05, 0.));
  float band = fract(sw / 6.2831 * 2. + f * .7 + r * .6) * 5.;
  int i = int(floor(band));
  vec3 c = mix(TINT[i], TINT[(i + 1) % 5], smoothstep(.55, 1., fract(band)));
  c = mix(c, c * .82, smoothstep(.45, .8, f) * .5);
  vec3 ir = .5 + .5 * cos(6.2831 * (f * 2. + r + vec3(0, .33, .67)));
  c = mix(c, ir, .07);
  c = mix(c, MILK * 1.02, smoothstep(.36, .0, r));
  // pastel, not a rainbow: the tints stay veiled by milk
  return mix(c, MILK, .32);
}

// --- texture experience -----------------------------------------------------

// Water (Hydra Serum): caustic net, light shafts, rising bubbles.
vec3 mWater(vec2 p) {
  float t = T * .3;
  vec2 d = p - M;
  vec2 q = p * 2. - MV * exp(-dot(d, d) * 4.) * 1.6;
  vec2 w = q + .35 * vec2(fbm(q + t * .2), fbm(q - t * .2 + 5.));
  vec2 a = w * 2.6;
  float cs = 0.;
  for (int i = 0; i < 3; i++) {
    a = vec2(a.x + sin(a.y * 1.7 + t * 1.3), a.y + sin(a.x * 1.5 - t));
    cs += 1. / (1. + 12. * abs(sin(a.x) * sin(a.y)));
  }
  cs /= 3.;
  vec3 c = mix(vec3(.25, .44, .5), vec3(.8, .92, .93), smoothstep(-.75, .55, p.y + .12 * fbm(w * 1.3)));
  c += cs * cs * vec3(.75, .95, 1.) * .4 * smoothstep(-.7, .3, p.y);
  c += pow(n2(vec2(p.x * 7. + p.y * 2., t * .4)), 4.) * smoothstep(-.3, .6, p.y) * .2;
  vec2 g = vec2(p.x * 7., p.y * 7. - T * .9);
  vec2 id = floor(g), f = fract(g) - .5;
  float rn = h21(id);
  vec2 off = (vec2(h21(id + 3.), h21(id + 9.)) - .5) * .5;
  off.x += .08 * sin(T * 2. + rn * 6.);
  float br = .03 + .09 * rn, dd = length(f - off), on = step(.7, rn);
  c += on * (smoothstep(.025, 0., abs(dd - br)) * .22 + smoothstep(br, br * .6, dd) * .04 + smoothstep(br * .35, 0., length(f - off - vec2(-.35, .35) * br)) * .45);
  MN = (w - q) * .6;
  return c;
}

// Milk (Daily Moisturizer): plumes dispersing in steel-blue water.
vec3 mMilk(vec2 p) {
  float t = T * .06;
  vec2 d = p - M;
  vec2 q = p * 1.4 - MV * exp(-dot(d, d) * 5.) * 1.2;
  vec2 w1 = vec2(fbm(q + vec2(t, 0)), fbm(q + vec2(3.1, -t)));
  vec2 w2 = vec2(fbm(q * 1.3 + 3. * w1 + vec2(t * 2., 1.7)), fbm(q * 1.3 + 3. * w1 + vec2(5., -t)));
  float m = fbm(q + 3.5 * w2);
  // a second sample a little higher gives the plumes a lit top and a shaded belly
  float m2 = fbm(q + 3.5 * w2 + vec2(.02, .05));
  float plume = smoothstep(.4, .74, m);
  vec3 water = mix(vec3(.6, .69, .75), vec3(.88, .92, .93), smoothstep(-.75, .6, p.y));
  water += pow(n2(vec2(p.x * 5. + p.y * 1.5, t * 2.)), 5.) * smoothstep(-.2, .7, p.y) * .12;
  vec3 milk = mix(vec3(.78, .81, .85), vec3(1., .99, .975), smoothstep(-.06, .1, m - m2 + .03));
  vec3 c = mix(water, milk, plume * .94);
  float rim = smoothstep(.36, .44, m) * (1. - smoothstep(.44, .56, m));
  c += rim * vec3(.05, .07, .1);
  c += (w2.x - .5) * .08 * plume;
  c = mix(c, vec3(.98), exp(-dot(d, d) * 30.) * .3 * min(1., length(MV) * 25.));
  MN = (w2 - .5) * .5;
  return c;
}

// Oil (Glow Concentrate): deep amber, golden droplets that merge (metaballs),
// one of them follows the pointer.
vec3 mOil(vec2 p) {
  float t = T * .25;
  vec3 bg = mix(vec3(.13, .065, .035), vec3(.5, .27, .09), smoothstep(-.8, .7, p.y + .2 * fbm(p * 2. + t * .2)));
  float f = 0.;
  vec2 g = vec2(0);
  float ar = R.x / R.y;
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    vec2 c = vec2(sin(t * .7 + fi * 2.1) * .42 * ar, cos(t * .53 + fi * 1.3) * .3) + vec2(sin(fi * 4.7), cos(fi * 3.3)) * .08;
    float r = .07 + .06 * h21(vec2(fi, 2.));
    vec2 d = p - c;
    float k = dot(d, d) + 1e-4, q = r * r / k;
    f += q;
    g += -2. * q * d / k;
  }
  {
    vec2 d = p - M;
    float k = dot(d, d) + 1e-4, q = .0081 / k;
    f += q;
    g += -2. * q * d / k;
  }
  float m = smoothstep(.97, 1.03, f);
  // height h = 1 - 1/f stays bounded at the centres; its slope is g / f²
  vec2 sl = g / (f * f);
  vec3 n = normalize(vec3(-sl * .045, 1.));
  vec3 L = normalize(vec3(-.4, .6, .7));
  vec3 H = normalize(L + vec3(0, 0, 1));
  float sp = pow(max(dot(n, H), 0.), 90.) * 1.1 + pow(max(dot(n, H), 0.), 12.) * .12;
  float th = smoothstep(1., 4., f);
  vec3 dc = mix(vec3(.93, .6, .2), vec3(1., .82, .42), th);
  dc *= .72 + .38 * n.z;
  dc += pow(1. - n.z, 3.) * vec3(1., .78, .45) * .45;
  dc += sp;
  vec3 c = mix(bg, dc, m);
  // light focused through the drops falls below them
  c += smoothstep(.45, .95, f) * (1. - m) * vec3(.95, .6, .22) * .28;
  MN = sl * .002 * m;
  return c;
}

// Balm (Recovery Cream): blush cream swirl lit as a relief; the pointer
// leaves a soft imprint.
float hCream(vec2 p) {
  vec2 d = p - vec2(.12, -.05);
  float r = length(d), a = atan(d.y, d.x);
  float h = (sin(a * 3. + r * 22. - T * .15 + fbm(p * 2.) * 3.) * .5 + .5) * smoothstep(1.3, .05, r);
  h += fbm(p * 6.) * .25;
  vec2 dm = p - M;
  return h - .55 * exp(-dot(dm, dm) * 40.);
}
vec3 mCream(vec2 p) {
  float e = .004, h = hCream(p);
  vec2 g = vec2(hCream(p + vec2(e, 0)) - h, hCream(p + vec2(0, e)) - h) / e;
  vec3 n = normalize(vec3(-g * .035, 1.));
  vec3 L = normalize(vec3(-.5, .55, .65));
  float dif = (dot(n, L) + .4) / 1.4;
  vec3 base = mix(vec3(.9, .71, .68), vec3(.97, .9, .85), h);
  MN = g * .0006;
  return base * (.6 + .5 * dif) + pow(max(dot(reflect(-L, n), vec3(0, 0, 1)), 0.), 12.) * .25;
}

vec3 matterK(vec2 p, int k) {
  if (k == 0) return mWater(p);
  if (k == 1) return mMilk(p);
  if (k == 2) return mOil(p);
  return mCream(p);
}

// The next consistency rises from the bottom with a bright meniscus.
vec3 matter(vec2 p) {
  float k = clamp(texKind, 0., 3.);
  int i = int(floor(k));
  float f = k - float(i);
  vec3 a = matterK(p, i);
  if (f < .002 || i >= 3) return a;
  vec2 na = MN;
  vec3 b = matterK(p, i + 1);
  float front = mix(-.85, .85, f) + .05 * sin(p.x * 6. + T * 1.5) + .03 * sin(p.x * 13. - T * 2.);
  float m = smoothstep(front + .006, front - .006, p.y);
  if (m < .5) MN = na;
  return mix(a, b, m) + exp(-abs(p.y - front) * 160.) * .45;
}

// Ritual: products deposited as liquid strata, first applied at the bottom.
vec3 strata(vec3 c, vec2 p) {
  float acc = -.5;
  float lo = -9.;
  vec3 col = c;
  bool any = false;
  for (int i = 0; i < 5; i++) {
    float h = sH[i];
    if (h < .002) continue;
    acc += h;
    float fi = float(i);
    float hi = acc + .014 * sin(p.x * 5. + T * .6 + fi * 1.7) + .008 * sin(p.x * 11. - T * .9 + fi);
    if (p.y >= lo && p.y < hi) {
      float k = sK[i];
      float v = fbm(vec2(p.x * 2.5 - T * .05 * (1. + k), p.y * 7. + fi * 3.));
      vec3 lc = sC[i] * (.82 + .3 * v);
      if (k < .5) lc += pow(n2(vec2(p.x * 9., T * .3 + fi)), 6.) * .25;                                     // water: light streaks
      else if (k < 1.5) lc = mix(lc, vec3(.97), smoothstep(.45, .75, fbm(p * 3. + vec2(T * .05, fi))) * .5); // milk: swirls
      else if (k < 2.5) lc = lc * .8 + pow(max(0., sin(p.y * 40. + p.x * 3. + T * .4)), 12.) * .3;          // oil: sheen
      else lc *= .9 + .12 * sin(p.x * 30. + v * 6.);                                                          // balm: ridges
      lc *= mix(.86, 1.04, smoothstep(lo, hi, p.y));
      lc += exp(-abs(p.y - hi) * 140.) * .4;
      col = lc;
      any = true;
    }
    lo = hi;
  }
  if (!any) return c;
  col += smoothstep(.04, 0., abs(fract(p.x * .9 + .2) - .5) - .45) * .06;  // vessel glass streaks
  return mix(c, col, strA);
}

// Type layer: mixing toward the blurred channel and thresholding melts the
// letters; the gradient of the blurred channel gives a lacquer bevel.
vec3 word(vec3 c, vec2 fc, vec2 p) {
  if (wA < .002) return c;
  vec2 uv = vec2(fc.x / R.x, (R.y - fc.y + S) / R.y);
  if (uv.y > 1. || uv.y < 0.) return c;
  uv += WARP * (.004 + melt * .03 + wWarp) + MN * texMix * .05;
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

// Transition: a viscous pearl sheet rises over the screen and leaves.
vec3 sheet(vec3 c, vec2 p) {
  if (curtain <= 0. || curtain >= 1.) return c;
  float front = -.7 + 2.6 * curtain + .05 * sin(p.x * 4. + T * 2.) + .03 * sin(p.x * 9. - T * 3.);
  float trail = front - 1.25 + .06 * sin(p.x * 3. - T * 1.5);
  float m = smoothstep(front + .004, front - .004, p.y) * smoothstep(trail - .004, trail + .004, p.y);
  if (m <= 0.) return c;
  vec2 q = p * 1.5 + vec2(0, -T * .2);
  float f = fbm(q + fbm(q * 2.) * 1.5);
  vec3 s = mix(vec3(.96, .95, .97), PEARL, f);
  s = mix(s, .5 + .5 * cos(6.2831 * (f * 2. + p.y + vec3(0, .33, .67))), .08);
  s += (exp(-abs(p.y - front) * 60.) + exp(-abs(p.y - trail) * 60.)) * .25;
  s -= exp(-abs(p.y - front + .03) * 40.) * .06;
  return mix(c, s, m);
}

vec3 wallC(vec2 fc, vec2 p) {
  vec3 c = fluid(p);
  if (conv > .001) c = mix(c, converge(p), conv);
  MN = vec2(0);
  if (texMix > .001) c = mix(c, matter(p), texMix);
  if (strA > .001) c = strata(c, p);
  c = mix(c, c * vec3(.6, .53, .58) + vec3(.02, .012, .018), deep);
  if (!NOWORD) c = word(c, fc, p);
  if (drop.z > 0.) {
    vec2 dd = p - drop.xy;
    float r = length(dd) / drop.z;
    if (r < 1.) {
      vec3 n = vec3(dd / drop.z, sqrt(1. - r * r));
      float s = pow(max(dot(n, normalize(vec3(-.4, .5, .8))), 0.), 40.);
      c = mix(c, mix(MILK, INK, .18) * (.8 + .2 * n.z) + s, smoothstep(1., .9, r));
    }
  }
  return c;
}
