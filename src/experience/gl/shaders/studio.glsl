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

vec3 poolNormal(vec3 hp) {
  vec2 x = hp.xz, g = vec2(0);
  g += .025 * vec2(cos(x.x * 3.1 + T * .7), cos(x.y * 4.3 - T * .5));
  g += .012 * vec2(cos(x.y * 7. + x.x * 2. + T), cos(x.x * 6. - T * 1.3));
  for (int i = 0; i < NB; i++) {
    if (bR[i].y < .01) continue;
    float d = max(footD(hp, i), 0.);
    vec2 dir = normalize(x - bP[i].xz + 1e-4);
    g += dir * cos(d * 55. - T * 4.) * exp(-d * 7.) * .05 * bR[i].y;
  }
  if (rip2.z >= 0.) {
    vec2 d = x - rip2.xy;
    float r = length(d);
    float w = cos(r * 28. - rip2.z * 9.) * exp(-r * 1.5) * exp(-rip2.z * 1.1) * smoothstep(rip2.z * .9 + .1, rip2.z * .9 - .5, r);
    g += d / (r + 1e-3) * w * rip2.w;
  }
  return normalize(vec3(-g.x, 1., -g.y));
}

// Milk mirror without bottle reflections (used through glass and in reflections).
vec3 poolSimple(vec3 hp, vec3 rd, out vec3 n) {
  n = poolNormal(hp);
  vec3 rr = reflect(rd, n);
  vec2 q = vec2(dot(rr, CR), dot(rr, CU)) * camF / max(dot(rr, CW), .08);
  NOWORD = true;
  vec3 refl = wallC(q * R.y + .5 * R, q);
  NOWORD = false;
  float fres = .25 + .75 * pow(1. - max(dot(-rd, n), 0.), 4.);
  vec3 base = mix(MILK, MILK * mix(vec3(1), bgT, .6), clamp(bgA + .2, 0., 1.)) * .93 * (1. - .35 * deep);
  vec3 c = mix(base, refl, fres);
  for (int i = 0; i < NB; i++) {
    if (bR[i].y < .01) continue;
    vec2 d = hp.xz - bP[i].xz;
    float r = .42 * bP[i].w;
    c *= 1. - .35 * bR[i].y * exp(-dot(d, d) / (r * r));
    c += exp(-max(footD(hp, i), 0.) * 90.) * (bHide[i] > .5 ? .16 : .3) * bR[i].y;
  }
  return c;
}

// What is seen through glass: the wall, or the pool when the ray goes down.
vec3 behind(vec2 fc) {
  vec2 p = (fc - .5 * R) / R.y;
  vec3 c = wallC(fc, p);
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
    float lvl = base + .025 * sin(lp.x * 7. + T * 1.4) + .015 * sin(lp.z * 9. - T);
    float body = step(lp.y, top);
    float liq = body * smoothstep(lvl + .004, lvl - .004, lp.y);
    if (mat > 8.5) col *= vec3(1., .7, .36);
    col = mix(col, col * tint * 1.08 + tint * .1, .8 * liq);
    col += exp(-abs(lp.y - lvl) * 140.) * .4 * body;
    if (ty != 1) {
      vec2 g = vec2(atan(lp.z, lp.x) * 1.6, lp.y * 11. - T * (.35 + .5 * bub));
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
    col *= .93 + .07 * sin(lp.y * 400.);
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
#if REFLECT
  vec3 rr = reflect(rd, n);
  int hj;
  float t = marchAll(hp + n * .003, rr, 6., hj);
  if (hj >= 0) {
    vec3 w = hp + rr * t;
    float fres = .35 + .65 * pow(1. - max(dot(-rd, n), 0.), 4.);
    c = mix(c, shade(hj, w, rr, nrmI(w, hj), fc), fres * .75 * bR[hj].y * exp(-t * .6));
  }
#endif
  return c;
}
