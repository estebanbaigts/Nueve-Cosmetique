// ---------------------------------------------------------------------------
// The world pass. With the default camera (0,0,4) → origin, focal 2.4, no
// pool and one dropper, this reproduces the opening of the prototype. It is
// drawn below screen resolution when the device needs it; the type, its
// reflection and the grain are added afterwards at full resolution
// (composite.glsl), so they never lose their sharpness.
// ---------------------------------------------------------------------------
void main() {
  vec2 fc = gl_FragCoord.xy, p = (fc - .5 * R) / R.y;
  CW = normalize(camT - camP);
  CR = normalize(cross(CW, vec3(0, 1, 0)));
  CU = cross(CR, CW);
  vec3 rd = normalize(p.x * CR + p.y * CU + camF * CW);

  float tf = 1e5;
  if (flA > .001 && rd.y < -1e-4) {
    tf = (flY - camP.y) / rd.y;
    if (tf < 0.) tf = 1e5;
  }
  int hi;
  float th = marchAll(camP, rd, 40., hi);

  // The backdrop is the costliest thing here (five fbm). Where the water covers
  // it completely it is not drawn: it is only seen there through its reflection.
  bool hidden = tf < 1e4 && th >= tf && flA > .999 && drop.z <= 0.;
  vec3 c = hidden ? vec3(0) : wallC(fc, p);
  // surface info: flow of the backdrop, no water, the type visible except behind the drop
  vec4 sv = vec4(WARP * .5 + .5, 0., 1. - DROPC);

  // tinted glow behind floating bottles (opening), not over the water
  if (flA < .999) {
    for (int i = 0; i < NB; i++) {
      if (bR[i].y < .002) continue;
      vec3 rel = bP[i].xyz - camP;
      float z = max(dot(rel, CW), .01);
      float hd = length(p - proj(bP[i].xyz)) / (bP[i].w * camF / z);
      c = mix(c, c * bL[i] * 1.06, .45 * exp(-hd * hd) * bR[i].y * (1. - flA));
    }
  }

  if (hi >= 0 && th < tf) {
    vec3 w = camP + rd * th;
    vec3 sc = shade(hi, w, rd, nrmI(w, hi), fc);
    vec3 lp = toL(w, hi);
    float nz = n2(lp.xy * 6. + 3.);
    float vis = smoothstep(nz - .06, nz + .06, bR[hi].z * 1.2 - .1);
    float a = bR[hi].y * vis;
    c = mix(c, sc, a);
    // the package stands in front of the type: the glass shows it refracted instead
    sv.a *= 1. - a;
  } else if (tf < 1e4) {
    vec3 hp = camP + rd * tf;
    vec3 pc = poolFull(hp, rd, fc);
    float refl = PFRES;
    vec3 pn = PN;
    if (hi >= 0) {
      // part of a bottle still under the surface
      vec3 w = camP + rd * th;
      float dep = flY - w.y;
      vec3 sc = shade(hi, w, rd, nrmI(w, hi), fc);
      pc = mix(pc, sc * mix(vec3(1), MILK, .4), .42 * exp(-dep * 3.5) * bR[hi].y);
    }
    c = mix(c, pc, flA);
    sv = vec4(clamp(pn.xz * 2.5 + .5, 0., 1.), refl * flA, sv.a);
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
      sv = vec4(.5, .5, 0., 0.);
    }
  }

  o = vec4(c, 1);
  o1 = sv;
}
