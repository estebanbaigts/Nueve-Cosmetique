// ---------------------------------------------------------------------------
// The five NUVÉ packages as signed distance fields (local units, base near
// y = -.7). Each returns vec2(distance, material).
// Materials: 0 clear glass · 1 silver · 2 nude rubber · 3 frosted glass ·
// 4 gold · 5 plum lacquer · 6 opal glass · 7 pearl plastic · 8 satin tube ·
// 9 amber glass
// ---------------------------------------------------------------------------
float sdRC(vec3 p, float r, float h, float k) {
  vec2 d = vec2(length(p.xz) - r + k, abs(p.y) - h + k);
  return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - k;
}
float smin(float a, float b, float k) {
  float h = clamp(.5 + .5 * (b - a) / k, 0., 1.);
  return mix(b, a, h) - k * h * (1. - h);
}
float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.);
}
float capX(vec3 q, float L, float r) { q.x -= clamp(q.x, 0., L); return length(q) - r; }

// Hydra Serum — the opening dropper (unchanged geometry)
vec2 mDropper(vec3 p) {
  float g = smin(sdRC(p - vec3(0, -.25, 0), .36, .42, .14), sdRC(p - vec3(0, .24, 0), .13, .13, .03), .1);
  float c = sdRC(p - vec3(0, .41, 0), .165, .075, .025);
  float b = sdRC(p - vec3(0, .63, 0), .12, .18, .115);
  vec2 r = vec2(g, 0.);
  if (c < r.x) r = vec2(c, 1.);
  if (b < r.x) r = vec2(b, 2.);
  return r;
}
// Gentle Cleanser — tall frosted pump bottle, ribbed silver collar, pearl head
vec2 mPump(vec3 p) {
  float g = smin(sdRC(p - vec3(0, -.17, 0), .3, .56, .12), sdRC(p - vec3(0, .43, 0), .11, .06, .02), .08);
  float a = atan(p.z, p.x);
  float cl = (sdRC(p - vec3(0, .52, 0), .135, .06, .012) + .0025 * sin(a * 48.)) * .8;
  float st = sdRC(p - vec3(0, .63, 0), .03, .07, .01);
  float hd = sdRC(p - vec3(0, .72, 0), .1, .045, .035);
  float nz = capX(p - vec3(0, .725, 0), .22, .026);
  vec2 r = vec2(g, 3.);
  if (cl < r.x) r = vec2(cl, 1.);
  if (st < r.x) r = vec2(st, 1.);
  float pl = min(hd, nz);
  if (pl < r.x) r = vec2(pl, 7.);
  return r;
}
// Glow Concentrate — slender ribbed amber dropper, gold collar, plum bulb
vec2 mAmber(vec3 p) {
  float a = atan(p.z, p.x);
  float g = smin(sdRC(p - vec3(0, -.2, 0), .24 + .006 * cos(a * 16.), .5, .06), sdRC(p - vec3(0, .34, 0), .095, .06, .02), .07) * .9;
  float cl = sdRC(p - vec3(0, .44, 0), .12, .06, .02);
  float bu = sdRC(p - vec3(0, .63, 0), .085, .15, .08);
  vec2 r = vec2(g, 9.);
  if (cl < r.x) r = vec2(cl, 4.);
  if (bu < r.x) r = vec2(bu, 5.);
  return r;
}
// Daily Moisturizer — wide opal glass jar, pearl lid, silver band
vec2 mJar(vec3 p) {
  float b = sdRC(p - vec3(0, -.46, 0), .48, .22, .12);
  float l = sdRC(p - vec3(0, -.12, 0), .49, .11, .06);
  float band = sdRC(p - vec3(0, -.215, 0), .5, .012, .006);
  vec2 r = vec2(b, 6.);
  if (l < r.x) r = vec2(l, 7.);
  if (band < r.x) r = vec2(band, 1.);
  return r;
}
// Recovery Cream — soft tube standing on its cap, crimped top
vec2 mTube(vec3 p) {
  float cap = sdRC(p - vec3(0, -.6, 0), .16, .1, .03);
  float sh = sdRC(p - vec3(0, -.47, 0), .19, .04, .035);
  float t = clamp((p.y + .45), 0., 1.);
  vec2 sc = vec2(1. + .4 * t, 1. - .78 * t);
  vec2 q = p.xz / sc;
  vec2 d2 = vec2(length(q) - .2, abs(p.y - .08) - .52);
  float body = (min(max(d2.x, d2.y), 0.) + length(max(d2, 0.))) * .55;
  body = smin(body, sh, .04);
  body = smin(body, sdBox(p - vec3(0, .6, 0), vec3(.275, .03, .035)) + .002 * sin(p.x * 140.), .02);
  vec2 r = vec2(body, 8.);
  if (cap < r.x) r = vec2(cap, 1.);
  return r;
}

vec2 mapT(vec3 p, int ty) {
  if (ty == 0) return mDropper(p);
  if (ty == 1) return mPump(p);
  if (ty == 2) return mAmber(p);
  if (ty == 3) return mJar(p);
  return mTube(p);
}
int typeOf(int i) { return int(bR[i].w + .5); }
// world → local bottle space (slot i); the gentle tilt is the opening's sway
vec3 toL(vec3 w, int i) {
  vec3 p = (w - bP[i].xyz) / bP[i].w;
  p.xz = rot(bR[i].x) * p.xz;
  p.xy = rot(.06 * tilt * sin(T * .6 + float(i) * 1.7)) * p.xy;
  return p;
}
float mapI(vec3 w, int i) { return mapT(toL(w, i), typeOf(i)).x * bP[i].w; }
vec3 nrmI(vec3 w, int i) {
  vec2 e = vec2(.0015, -.0015) * bP[i].w;
  return normalize(e.xyy * mapI(w + e.xyy, i) + e.yyx * mapI(w + e.yyx, i) + e.yxy * mapI(w + e.yxy, i) + e.xxx * mapI(w + e.xxx, i));
}

// Nearest bottle along a ray, each slot bounded by a sphere.
float marchAll(vec3 ro, vec3 rd, float tmax, out int hi) {
  float best = tmax;
  hi = -1;
  for (int i = 0; i < NB; i++) {
    if (bR[i].y < .003 || bHide[i] > .5) continue;
    float s = bP[i].w;
    vec3 oc = ro - bP[i].xyz;
    float b = dot(oc, rd), c = dot(oc, oc) - s * s, h = b * b - c;
    if (h < 0.) continue;
    float t = max(-b - sqrt(h), 0.), tm = min(-b + sqrt(h), best);
    for (int k = 0; k < STEPS; k++) {
      if (t > tm) break;
      float d = mapI(ro + rd * t, i);
      if (d < .0006 * s) { best = t; hi = i; break; }
      t += d;
    }
  }
  return best;
}

vec2 proj(vec3 w) {
  vec3 r = w - camP;
  return vec2(dot(r, CR), dot(r, CU)) * camF / max(dot(r, CW), .01);
}
