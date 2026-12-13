// ---------------------------------------------------------------------------
// Frame composition. With the default camera (0,0,4) → origin, focal 2.4, no
// pool and one dropper, this reproduces the opening of the prototype exactly.
// ---------------------------------------------------------------------------
void main() {
  vec2 fc = gl_FragCoord.xy, p = (fc - .5 * R) / R.y;
  CW = normalize(camT - camP);
  CR = normalize(cross(CW, vec3(0, 1, 0)));
  CU = cross(CR, CW);
  vec3 rd = normalize(p.x * CR + p.y * CU + camF * CW);

  vec3 c = wallC(fc, p);

  // tinted glow behind floating bottles (opening), not in the studio
  if (flA < .999) {
    for (int i = 0; i < NB; i++) {
      if (bR[i].y < .002) continue;
      vec3 rel = bP[i].xyz - camP;
      float z = max(dot(rel, CW), .01);
      float hd = length(p - proj(bP[i].xyz)) / (bP[i].w * camF / z);
      c = mix(c, c * bL[i] * 1.06, .45 * exp(-hd * hd) * bR[i].y * (1. - flA));
    }
  }

  float tf = 1e5;
  if (flA > .001 && rd.y < -1e-4) {
    tf = (flY - camP.y) / rd.y;
    if (tf < 0.) tf = 1e5;
  }
  int hi;
  float th = marchAll(camP, rd, 40., hi);

  if (hi >= 0 && th < tf) {
    vec3 w = camP + rd * th;
    vec3 sc = shade(hi, w, rd, nrmI(w, hi), fc);
    vec3 lp = toL(w, hi);
    float nz = n2(lp.xy * 6. + 3.);
    float vis = smoothstep(nz - .06, nz + .06, bR[hi].z * 1.2 - .1);
    c = mix(c, sc, bR[hi].y * vis);
  } else if (tf < 1e4) {
    vec3 hp = camP + rd * tf;
    vec3 pc = poolFull(hp, rd, fc);
    if (hi >= 0) {
      // part of a bottle still under the milk surface
      vec3 w = camP + rd * th;
      float dep = flY - w.y;
      vec3 sc = shade(hi, w, rd, nrmI(w, hi), fc);
      pc = mix(pc, sc * mix(vec3(1), MILK, .4), .42 * exp(-dep * 3.5) * bR[hi].y);
    }
    c = mix(c, pc, flA);
    // the type is a screen-space layer: it lies over the pool, never inside its reflection
    c = word(c, fc, p);
  }

  // a falling drop of serum (world space)
  if (dropW.w > 0.) {
    vec3 oc = camP - dropW.xyz;
    float b = dot(oc, rd), h = b * b - dot(oc, oc) + dropW.w * dropW.w;
    if (h > 0.) {
      vec3 w = camP + rd * (-b - sqrt(h));
      vec3 n = normalize(w - dropW.xyz);
      vec3 rr = refract(rd, n, .75) - rd;
      vec3 dc = behind(fc + vec2(dot(rr, CR), dot(rr, CU)) * R.y * .3) * mix(vec3(1), TINT[0], .5);
      float fr = pow(1. - max(dot(-rd, n), 0.), 3.);
      c = mix(dc, vec3(1), fr * .5) + strip(reflect(rd, n)) * .6;
    }
  }

  c = sheet(c, p);
  c += (h21(fc + fract(T * 7.) * 91.) - .5) * .02 * grain;
  if (lin > .5) {
    // sRGB → linear: the product layer stores the picture in an sRGB target and composes in linear light
    c = clamp(c, 0., 1.);
    c = mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c));
  }
  o = vec4(c, 1);
}
