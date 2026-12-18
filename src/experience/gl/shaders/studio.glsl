// ---------------------------------------------------------------------------
// Studio: the milk pool, studio softboxes, label printing and the material
// shading of every package.
// ---------------------------------------------------------------------------

// Softbox reflections (one wide strip, one thin strip, sky); lightA turns them.
float strip(vec3 rf) {
  rf.xz = rot(lightA) * rf.xz;
  return smoothstep(.07, 0., abs(rf.x - .5) - .1) * smoothstep(-.3, .3, rf.y) +
         .6 * smoothstep(.05, 0., abs(rf.x + .6) - .04) * smoothstep(-.5, .2, rf.y) + .25 * smoothstep(.4, 1., rf.y);
}

// Distance from the pool point to the package footprint. For a slot drawn by
// the product layer the real model's base is a disc of radius bFoot (local units).
float footD(vec3 hp, int i) {
  if (bHide[i] > .5) return length(hp.xz - bP[i].xz) - bFoot[i] * bP[i].w;
  return mapI(hp, i);
}

// Calm water: two long, slow swells, a faint ring around each package, the
// pointer's trouble and the impact ripple. High frequencies fade with the
// distance so the far water never shimmers.
vec3 poolNormal(vec3 hp) {
  vec2 x = hp.xz, g = vec2(0);
  float far = smoothstep(14., 3., length(hp - camP));
  // viscosity: water moves freely, oil slowly, the balm hardly at all
  float vis = 1. - .45 * mW.z - .85 * mW.w;
  g += .016 * vis * vec2(cos(x.x * 2.3 + T * .32), cos(x.y * 3.1 - T * .24));
  g += .006 * far * vis * vec2(cos(x.y * 6. + x.x * 1.7 + T * .45), cos(x.x * 5.2 - T * .5));
  // the living surface of clear water: fine crossing ripples, faded with distance
  g += .0045 * far * mW.x * vec2(cos(x.x * 9.7 + x.y * 3.1 + T * .8) + cos(x.x * 4.3 - x.y * 12.5 - T * .7) * .6,
                                  cos(x.y * 11.3 - x.x * 2.2 - T * .75) + cos(x.y * 5.1 + x.x * 10.6 + T * .65) * .6);
  for (int i = 0; i < NB; i++) {
    if (bR[i].y < .01) continue;
    float d = max(footD(hp, i), 0.);
    vec2 dir = normalize(x - bP[i].xz + 1e-4);
    g += dir * cos(d * 30. - T * 1.4) * exp(-d * 9.) * .022 * bR[i].y * far;
  }
  if (ptr > .001) {
    // the pointer, projected on the water, leaves a soft moving dimple
    vec3 rm = normalize(M.x * CR + M.y * CU + camF * CW);
    if (rm.y < -1e-3) {
      vec2 d = x - (camP + rm * ((flY - camP.y) / rm.y)).xz;
      g += d * exp(-dot(d, d) * 9.) * .5 * ptr * min(length(MV) * 6., 1.);
    }
  }
  if (rip2.z >= 0.) {
    vec2 d = x - rip2.xy;
    float r = length(d);
    float w = cos(r * 22. - rip2.z * 6.) * exp(-r * 1.6) * exp(-rip2.z * .9) * smoothstep(rip2.z * .7 + .1, rip2.z * .7 - .5, r);
    g += d / (r + 1e-3) * w * rip2.w * far;
  }
  return normalize(vec3(-g.x, 1., -g.y));
}

// What lies under the surface: an opaque milk pool in the studio scenes, or
// clear water carrying the matters (clar). The refracted ray meets a plane
// below the surface; the matters are drawn in world space, so they keep their
// place and their perspective as the camera moves. Each matter has its own
// physical behaviour, not a recolouring of the same field:
//   water: transparency, depth, caustics · milk: a scattering volume ·
//   oil: dark amber depth and floating lenses · balm: an opaque, folded cream.
float OILM = 0.;
float BALMM = 0.;
vec3 BALMN = vec3(0, 1, 0);
vec3 poolBody(vec3 hp, vec3 rd, vec3 n) {
  vec3 milk = mix(MILK, MILK * mix(vec3(1), bgT, .6), clamp(bgA + .2, 0., 1.)) * .93;
  OILM = 0.;
  BALMM = 0.;
  if (clar < .002) return milk;
  vec3 tr = refract(rd, n, .75);
  float t = .6 / max(-tr.y, .1);
  vec2 q = hp.xz + tr.xz * t;
  float path = clamp(t * .3, 0., 1.);
  // clear water: pale where it is shallow, a cool depth further away
  vec3 wat = mix(vec3(.86, .92, .92), vec3(.5, .64, .7), path);
  wat = mix(wat, wat * mix(vec3(1), bgT, .55), .5);
  // milk: the water around is a little cooler and darker, so the white has volume
  wat = mix(wat, mix(vec3(.6, .7, .76), vec3(.36, .46, .55), path), mW.y * .9);
  // oil: a deep amber body, darker with distance (the light is held by the oil)
  vec3 amber = mix(vec3(.8, .55, .24), vec3(.3, .15, .05), smoothstep(.05, .95, path));
  // the oil is never one flat colour: slow, broad variations of thickness
  amber *= .82 + .36 * fbm(q * .45 + vec2(T * .01, 0));
  wat = mix(wat, amber, mW.z * .94);
  vec2 og = vec2(0);
  float of = mW.z > .002 ? oilF(hp.xz + tr.xz * .06, og) : 0.;
  float lens = smoothstep(.96, 1.12, of) * mW.z;
  if (mW.x + mW.y + mW.z > .002) {
    // under an oil drop the floor is seen through its lens: magnified, bent
    vec2 cq = q - og / (1. + length(og)) * .16 * lens;
    float ca = causticF(cq) * (1. - path * .85);
    vec3 cc = mix(vec3(1., .99, .95), vec3(1., .78, .42), mW.z);
    wat += ca * cc * (.035 + .085 * mW.x + .05 * mW.z) * (1. - .8 * mW.y) * (1. + lens * 2.);
  }
  if (mW.y > .002) {
    vec4 mv = milkVol(hp.xz, tr, mW.y);
    wat = wat * (1. - mv.a) + mv.rgb;
  }
  if (mW.z > .002) {
    // a lens of oil: clearer and warmer than the body (it focuses the light),
    // a thin dark line just inside its edge, and a bright crescent of meniscus
    // on the side that faces the light. No flat disc, no centred highlight.
    float f = of;
    vec2 g = og / (f * f + 1e-3);
    vec3 dn = normalize(vec3(-g.x * .05, 1., -g.y * .05));
    vec2 Ld = normalize(rot(-lightA) * vec2(-.55, -.8));
    vec3 inner = wat * vec3(1.12, 1.05, .9) + vec3(.06, .04, .01) * smoothstep(1.1, 3., f);
    float edgeIn = smoothstep(1.02, 1.1, f) * (1. - smoothstep(1.1, 1.4, f));
    inner *= 1. - .14 * edgeIn;
    float face = clamp(dot(normalize(-og + 1e-5), Ld) * .5 + .5, 0., 1.);
    float rim = smoothstep(.93, 1.0, f) * (1. - smoothstep(1.0, 1.06, f));
    vec3 oc = inner + strip(reflect(rd, dn)) * .22 * smoothstep(1.05, 1.6, f);
    wat = mix(wat, oc, lens);
    wat += rim * mW.z * vec3(1., .84, .55) * (.03 + .42 * face * face * face);
    OILM = lens;
  }
  vec3 c = mix(milk, wat, clar);
  if (mW.w > .002) {
    // balm: the surface itself turns to a thick cream (opaque, satin)
    vec2 bq = hp.xz;
    float cov = smoothstep(0., .5, mW.w * 4.4 - length(bq - MSRC) - (fbm(bq * 1.3 + 5.3) - .5) * 1.1);
    if (cov > .001) {
      float e = .025, h = balmH(bq);
      float hx = balmH(bq + vec2(e, 0)) - h, hz = balmH(bq + vec2(0, e)) - h;
      vec3 bn = normalize(vec3(-hx / e * .16, 1., -hz / e * .16));
      vec3 L = normalize(vec3(-.45, .75, .5));
      L.xz = rot(-lightA) * L.xz;
      float dif = clamp((dot(bn, L) + .35) / 1.35, 0., 1.);
      float ao = mix(.72, 1., smoothstep(.05, .75, h));
      vec3 base = mix(vec3(.93, .76, .71), vec3(1., .92, .88), smoothstep(.2, .9, h));
      vec3 shadow = vec3(.84, .66, .61);
      vec3 bc = mix(shadow, base, dif) * ao;
      float spec = pow(max(dot(reflect(rd, bn), L), 0.), 14.);
      bc += spec * .16 * vec3(1., .96, .93);
      bc += pow(1. - max(dot(-rd, bn), 0.), 3.) * .1 * vec3(1., .93, .9);
      c = mix(c, bc, cov);
      BALMM = cov;
      BALMN = bn;
    }
  }
  return c;
}

float PFRES = 0.; // reflectivity of the water at the last poolSimple() call
vec3 PN = vec3(0, 1, 0);

// The pool, with the backdrop reflected in it (no bottle reflections: used through glass too).
vec3 poolSimple(vec3 hp, vec3 rd, out vec3 n) {
  n = poolNormal(hp);
  PN = n;
  vec3 rr = reflect(rd, n);
  vec2 q = vec2(dot(rr, CR), dot(rr, CU)) * camF / max(dot(rr, CW), .08);
  bool wi = WORDIN;
  WORDIN = false;
  // the reflected backdrop is bent and dimmed by the water: one octave less
  FOCT = OCT - 1;
  vec3 refl = wallC(q * R.y + .5 * R, q);
  WORDIN = wi;
  // the matters under the surface are soft and slow: one octave less too
  vec3 base = poolBody(hp, rd, n);
  FOCT = OCT;
  // over the oil the sky is seen through a warm film
  refl = mix(refl, refl * vec3(.86, .68, .45), mW.z);
  float f0 = mix(.25, .05, clar);
  // oil lenses and the satin balm reflect less than the open water
  float fres = (f0 + (1. - f0) * pow(1. - max(dot(-rd, n), 0.), 4.)) * (1. - .45 * OILM) * (1. - .88 * BALMM);
  for (int i = 0; i < NB; i++) {
    if (bR[i].y < .01 || halo < .002) continue;
    vec2 d = hp.xz - bP[i].xz;
    float r = .9 * bP[i].w;
    base = mix(base, base * mix(vec3(1), bL[i], .85) * 1.03, halo * bR[i].y * exp(-dot(d, d) / (r * r)));
  }
  base *= 1. - .35 * deep;
  vec3 c = mix(base, refl, fres);
  for (int i = 0; i < NB; i++) {
    if (bR[i].y < .01) continue;
    vec2 d = hp.xz - bP[i].xz;
    float r = .42 * bP[i].w;
    c *= 1. - .3 * bR[i].y * exp(-dot(d, d) / (r * r));
    c += exp(-max(footD(hp, i), 0.) * 90.) * (bHide[i] > .5 ? .14 : .26) * bR[i].y;
  }
  PFRES = fres;
  return c;
}

// What is seen through glass: the wall (with the type), or the pool when the ray goes down.
vec3 behind(vec2 fc) {
  vec2 p = (fc - .5 * R) / R.y;
  WORDIN = true;
  vec3 c = wallC(fc, p);
  WORDIN = false;
  if (flA > .001) {
    vec3 rd = normalize(p.x * CR + p.y * CU + camF * CW);
    if (rd.y < -1e-4) {
      float t = (flY - camP.y) / rd.y;
      if (t > 0.) { vec3 n; c = mix(c, poolSimple(camP + rd * t, rd, n), flA); }
    }
  }
  return c;
}

// Printed label from the atlas (one row per product): returns ink coverage.
float label(vec3 lp, int ty, int slot) {
  float a = mod(atan(lp.z, lp.x) - 1.5708 + 3.14159, 6.28318) - 3.14159;
  float y0, y1, r, wd;
  if (ty == 0) { y0 = -.42; y1 = -.18; r = .36; wd = .5; }
  else if (ty == 1) { y0 = -.33; y1 = -.12; r = .3; wd = .42; }
  else if (ty == 2) { y0 = -.33; y1 = -.16; r = .245; wd = .34; }
  else if (ty == 3) { y0 = -.62; y1 = -.32; r = .48; wd = .6; }
  else { y0 = -.12; y1 = .09; r = 0.; wd = .42; }
  float u = ty == 4 ? .5 + lp.x / wd : .5 - a * r / wd;
  float v = (lp.y - y0) / (y1 - y0);
  if (u < 0. || u > 1. || v < 0. || v > 1. || (ty == 4 && lp.z < 0.)) return 0.;
  return texture(LBL, vec2(u, (float(slot) + 1. - v) / 5.)).r;
}

vec3 shade(int i, vec3 w, vec3 rd, vec3 n, vec2 fc) {
  vec3 lp = toL(w, i);
  int ty = typeOf(i);
  float mat = mapT(lp, ty).y;
  vec3 tint = bL[i];
  vec3 rf = reflect(rd, n);
  float fr = pow(1. - max(dot(-rd, n), 0.), 3.);
  float st = strip(rf);
  float ed = 1. - abs(dot(n, rd));
  vec3 col;
  vec3 L = normalize(vec3(-.4, .7, .6));
  L.xz = rot(-lightA) * L.xz;
  float wrap = (dot(n, L) + .6) / 1.6;
  bool frosted = mat > 2.5 && mat < 3.5;
  if (mat < .5 || mat > 8.5 || frosted) {
    // glass: refract what is behind, liquid with a moving meniscus, bubbles
    vec3 rr = refract(rd, n, .7);
    vec3 dv = rr - rd;
    vec2 fo = fc + vec2(dot(dv, CR), dot(dv, CU)) * R.y * (frosted ? .07 : .22);
    col = behind(fo);
    float top = ty == 0 ? .16 : ty == 2 ? .28 : .38;
    float base = ty == 0 ? .04 : ty == 2 ? .2 : .14;
    float lvl = base + .012 * sin(lp.x * 5. + T * .5) + .008 * sin(lp.z * 7. - T * .4);
    float body = step(lp.y, top);
    float liq = body * smoothstep(lvl + .004, lvl - .004, lp.y);
    if (mat > 8.5) col *= vec3(1., .7, .36);
    col = mix(col, col * tint * 1.08 + tint * .1, .8 * liq);
    col += exp(-abs(lp.y - lvl) * 140.) * .4 * body;
    if (ty != 1) {
      vec2 g = vec2(atan(lp.z, lp.x) * 1.6, lp.y * 11. - T * (.1 + .18 * bub));
      vec2 id = floor(g), f = fract(g) - .5;
      float rn = h21(id);
      vec2 o2 = (vec2(h21(id + 7.), h21(id + 3.)) - .5) * .5;
      float br = (.04 + .1 * rn) / (1. + bub), dd = length(f - o2), bm = step(rn, .12 + .4 * bub) * liq;
      col += smoothstep(.012, 0., abs(dd - br)) * bm * .22 + smoothstep(br * .3, 0., length(f - o2 - vec2(-.4, .4) * br)) * bm * .45;
    }
    if (frosted) col = mix(col, vec3(.95, .96, .975), .5) + wrap * .04;
    if (ty == 0) {
      float lb = smoothstep(.006, 0., abs(lp.y + .3) - .12) * body * (1. - smoothstep(.4, .9, bub));
      col = mix(col, vec3(.975, .965, .955), lb * .62);
    }
    col *= mix(vec3(1), vec3(.88, .91, .95), ed * ed * .8);
    col = mix(col, vec3(1), fr * .35) + st * (.25 + .6 * fr) * (frosted ? .45 : 1.) + pow(ed, 8.) * .25;
    col += pow(ed, 3.) * back * vec3(1., .8, .55) * .6;
  } else if (mat < 1.5 || (mat > 3.5 && mat < 4.5)) {
    // brushed metal: silver, or gold for Glow Concentrate
    col = mix(vec3(.5, .51, .55), vec3(.97, .97, .98), smoothstep(-.5, .7, rf.y)) + st * .6;
    col *= .97 + .03 * sin(lp.y * 160.);
    if (mat > 3.5) col *= vec3(1., .8, .5);
  } else if (mat < 2.5) {
    col = vec3(.79, .64, .56) * (.5 + .55 * wrap) + st * .15 + fr * .15 * vec3(1, .9, .88);
  } else if (mat < 5.5) {
    col = vec3(.26, .16, .2) * (.6 + .5 * wrap) + st * .55 + fr * .25;
  } else if (mat < 6.5) {
    // opal glass: milky, soft subsurface, thin clear coat
    vec3 bgc = behind(fc + n.xy * 18.);
    col = mix(vec3(.95, .94, .92) * (.62 + .45 * wrap), bgc, .12) + st * .45 + fr * .2;
    col += pow(ed, 2.) * vec3(.95, .9, .92) * .15;
  } else if (mat < 7.5) {
    vec3 ir = .5 + .5 * cos(6.2831 * (fr * 1.5 + rf.y * .5 + vec3(0, .33, .67)));
    col = vec3(.95, .93, .94) * (.6 + .45 * wrap) + st * .5 + ir * fr * .12;
  } else {
    // satin tube: soft sheen along the length
    float sheen = pow(1. - abs(dot(n, normalize(-rd + L))), 3.);
    col = tint * (.58 + .5 * wrap) + sheen * .12 + st * .16 + fr * .12 * vec3(1, .9, .9);
  }
  float lab = label(lp, ty, i);
  if (lab > 0.) col = mix(col, ty == 2 ? vec3(.97, .9, .74) : INK, lab * (ty == 0 ? .9 : .85));
  return col;
}

// Pool with the bottles reflected in it.
vec3 poolFull(vec3 hp, vec3 rd, vec2 fc) {
  vec3 n;
  vec3 c = poolSimple(hp, rd, n);
  float pf = PFRES;
#if REFLECT
  // only the raymarched packages are reflected here (the models have their own
  // mirrored pass): nothing to march when every visible package is a model
  bool any = false;
  for (int i = 0; i < NB; i++) any = any || (bR[i].y > .003 && bHide[i] < .5);
  vec3 rr = reflect(rd, n);
  int hj = -1;
  float t = any ? marchAll(hp + n * .003, rr, 6., hj) : 0.;
  if (hj >= 0) {
    vec3 w = hp + rr * t;
    c = mix(c, shade(hj, w, rr, nrmI(w, hj), fc), (.3 + .7 * pf) * .7 * bR[hj].y * exp(-t * .6));
  }
#endif
  // shading the reflected bottle can look through its glass at the pool: restore this point's values
  PFRES = pf;
  PN = n;
  return c;
}
