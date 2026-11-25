// Scars on WebGPU (2026-11-23): what a blow leaves in the world (js/impact.js: a gouge, a cut's gash, a crater with its fissures, a pool of
// blood), drawn as a change to whatever surface is under it rather than paint laid over it. The user, of the WebGL marks' fixed greys on the
// Riggers' Yard's concrete: "it should have been a destruction system and not just a patch on top of existing envoirnemnt so that it works
// independant of what surface the destuction is happening on".
//
// So a mark is two draws of the same instanced quads, after the place is lit:
//  - the multiply: the lit surface beneath times a factor. The gouge's hollow darkens toward black, its far wall and its torn lip catch the
//    light that is there (a step brighter than the surface round them: in shadow they stay in shadow), the fissures are dark lines, blood
//    stains the surface dark red. Concrete, steel, painted plate, a container's ribs: the mark is that surface, broken.
//  - the light: the heat, which is its own light whatever it lies on (a thin ember line inside the torn edge and down the fissures, amber
//    cooling to dark red), and the faint seam the fight keeps (Settings → Scar seam).
// The shapes and their numbers are the WebGL shader's (js/impact.js ImpactShader), carried across as WGSL.
import { Light } from './light.js';

const WGSL = /* wgsl */`
fn sc_h1(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }
fn sc_ss(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
fn sc_vn(p: vec2f) -> f32 { let i = floor(p); var f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sc_h1(i), sc_h1(i + vec2f(1.0, 0.0)), f.x), mix(sc_h1(i + vec2f(0.0, 1.0)), sc_h1(i + vec2f(1.0, 1.0)), f.x), f.y); }
fn sc_vor(p: vec2f) -> vec3f { let i = floor(p); let f = fract(p); var d1 = 9.0; var d2 = 9.0; var id = 0.0; // (F1, F2 - F1: the distance to the cell's edge, the cell's own number)
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { let g = vec2f(f32(x), f32(y)); let h = sc_h1(i + g); let r = g + vec2f(h, sc_h1(i + g + vec2f(17.3, 5.1))) * 0.85 - f; let d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = h; } else if (d < d2) { d2 = d; } } }
  return vec3f(sqrt(d1), sqrt(d2) - sqrt(d1), id); }
fn sc_seg(p: vec2f, a: vec2f, b: vec2f) -> f32 { let pa = p - a; let ba = b - a; let t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0); return length(pa - ba * t); }
fn sc_nrm(p: vec2f) -> vec2f { let l = length(p); if (l > 1e-6) { return p / l; } return vec2f(0.0); }
fn sc_sdf(q: vec2f, S: f32, W: f32, L: f32, ang: f32, sd: f32) -> vec3f {
  if (S < 0.5) { return vec3f(length(q) - W, sc_nrm(q)); }
  if (S < 1.5) { let u = clamp(q.x / L, -1.0, 1.0); let tl = select(1.0 - step(2.0, ang), 1.0 - (ang - 2.0 * floor(ang / 2.0)), u < 0.0); let p = q - vec2f(u * L, 0.0);
    return vec3f(length(p) - W * (1.0 - 0.85 * u * u * tl), sc_nrm(p)); }
  if (S < 2.5) { let r = length(q); let a = atan2(q.y, q.x); let u = clamp(a / max(ang, 1e-3), -1.0, 1.0); let ea = max(abs(a) - ang, 0.0) * r;
    var g = sc_nrm(q) * sign(r - L); if (ea > abs(r - L)) { g = sc_nrm(q - L * vec2f(cos(ang), sign(a) * sin(ang))); }
    return vec3f(max(abs(r - L), ea) - W * (1.0 - 0.85 * u * u), g); }
  if (S < 3.5) { var m = 9.0; var gm = vec2f(0.0);
    for (var i = 0; i < 5; i++) { let fi = f32(i); let a = ang * (-1.0 + 2.0 * (fi + 0.5) / 5.0 + (sc_h1(vec2f(sd, fi * 1.7)) - 0.5) * 0.3); let ln = L * (0.55 + 0.45 * sc_h1(vec2f(fi, sd * 1.3)));
      let n = vec2f(cos(a), sin(a)); let o = n * L * 0.1 * sc_h1(vec2f(sd * 2.1, fi)); let t = clamp(dot(q - o, n) / ln, 0.0, 1.0); let p = q - o - n * t * ln;
      let dd = length(p) - W * (0.3 + 0.7 * t) * (1.0 - 0.85 * sc_ss(0.7, 1.0, t)); if (dd < m) { m = dd; gm = sc_nrm(p); } }
    return vec3f(m, gm); }
  return vec3f(length(q) - L, sc_nrm(q));
}
fn sc_cracks(q: vec2f, S: f32, W: f32, L: f32, nf: f32, sd: f32, cr: f32) -> f32 {
  if ((S > 0.5 && S < 3.5) || nf < 0.5) { return 9.0; }
  var m = 9.0; let R = select(L, W, S < 0.5);
  for (var i = 0; i < 5; i++) { let fi = f32(i); if (fi >= nf) { break; }
    let a = fi * 6.2832 / nf + (sc_h1(vec2f(sd, fi)) - 0.5) * 1.6; let ln = R * select(0.55, 1.3, S < 0.5) * (0.5 + 0.8 * sc_h1(vec2f(fi, sd))) * cr;
    let n = vec2f(cos(a), sin(a)); let p = vec2f(-n.y, n.x); let o = n * R * 0.85;
    if (length(q - o - n * ln * 0.5) > ln * 1.3 + 0.05) { continue; }
    let b = o + n * ln * 0.4 + p * ln * (sc_h1(vec2f(fi * 3.1, sd)) - 0.5) * 0.5; let c = b + n * ln * 0.35 + p * ln * (sc_h1(vec2f(fi * 5.7, sd)) - 0.5) * 0.6;
    let e = c + n * ln * 0.25 + p * ln * (sc_h1(vec2f(fi * 7.3, sd)) - 0.5) * 0.4;
    m = min(m, min(sc_seg(q, o, b), min(sc_seg(q, b, c), sc_seg(q, c, e)))); }
  return m;
}
// mode 0: the factor the surface beneath is multiplied by; mode 1: the light the mark gives off (in the old shader's units, 1 the camera's white)
fn sc_scar(q: vec2f, A: vec4f, B: vec4f, C: vec4f, K: vec4f, M: vec4f, wq: vec2f, hy: vec2f, vq: vec2f, upv: vec2f, seam: f32, mode: f32) -> vec3f {
  let none = select(vec3f(1.0), vec3f(0.0), mode > 0.5);
  if (hy.x < K.x || hy.x > K.y || hy.y < K.z || hy.y > K.w) { return none; } // (a wall's mark stays on its face)
  if (A.z > 4.5) { // blood: a stain, the surface itself darkened to a deep red, wetter at its edge, drops thrown past it; never hot, no light of its own
    if (mode > 0.5) { return vec3f(0.0); }
    let S = A.z - 5.0; let sd = A.w; let W = B.x; let L = B.y; let ang = B.z;
    let R = select(select(W * 1.6, L, S > 3.5), W, S < 0.5); let tw = max(0.004, min(select(L * 0.45, W, S < 3.5), 0.25));
    let d = sc_sdf(q, S, W, L, ang, sd).x + tw * 0.3 * (sc_vn(q * (3.0 / tw) + sd) - 0.5); var dm = 9.0;
    for (var i = 0; i < 7; i++) { let fi = f32(i); let h = sc_h1(vec2f(sd, fi * 2.3)); let h2 = sc_h1(vec2f(fi, sd * 1.9)); let rr = R * (0.05 + 0.09 * h2); let a0 = fi * 0.9 + sd + h2;
      var c = vec2f(select(L, W, S < 0.5) + R * (0.4 + 2.2 * h), (h2 - 0.5) * R * 2.4); if (S > 3.5) { c = R * (1.12 + 0.55 * h) * vec2f(cos(a0), sin(a0)); }
      dm = min(dm, length(q - c) - rr); }
    let a = sc_ss(0.0, -max(0.003, tw * 0.07), min(d, dm)); let inner = clamp(-d / max(R * 0.6, 1e-3), 0.0, 1.0);
    let zm = (d + tw * 0.09) / (tw * 0.05 + 0.002);
    let dry = C.x; // (blood's own clock, Impact.update: 0 fresh, 1 dried into the surface: browner, darker, its wet edge gone; never hot)
    let wet = mix(vec3f(0.42, 0.025, 0.035), vec3f(0.13, 0.006, 0.012), sc_ss(0.0, 0.7, inner)) + vec3f(0.5, 0.1, 0.1) * exp(-zm * zm) * 0.35 * (1.0 - dry); // (its meniscus catches the light)
    let f = mix(wet, mix(vec3f(0.3, 0.07, 0.05), vec3f(0.17, 0.045, 0.035), sc_ss(0.0, 0.5, inner)) * (0.85 + 0.3 * sc_vn(q * (9.0 / tw) + sd)), dry * 0.85);
    return mix(vec3f(1.0), f, a * C.y * 0.95);
  }
  let S = A.z; let sd = A.w; let W = B.x; let L = B.y; let ang = B.z; let depth = B.w; let heat = C.x;
  let Wn = select(L * 0.45, W, S < 3.5); let tw = min(Wn, 0.25); let rw = clamp(Wn * 0.22, 0.012, 0.07);
  // ang, for a pock or a bowl: its fissures' count, and in its fraction how far they reach (x10; none: as far as they always did)
  let nf0 = select(0.0, ang, S < 0.5 || S > 3.5); let nf = floor(nf0 + 0.001); let cr = select(1.0, fract(nf0 + 0.001) * 10.0, fract(nf0 + 0.001) > 0.02); let Rb = select(L, W, S < 0.5);
  let bowl = S > 3.5; let ej = select(0.0, Rb * 2.35, bowl); // (a bowl's ejecta: the ground it threw out, out to two and a third times its radius)
  if ((S < 0.5 || bowl) && length(q) > max(ej, select(Rb + 0.3 * tw + 2.6 * rw + 0.01, Rb * (0.85 + select(0.55, 1.3, S < 0.5) * 1.3 * cr) + 0.03, nf > 0.5))) { return none; }
  let dg = sc_sdf(q, S, W, L, ang, sd); let g = dg.yz;
  let fw = max(0.004, Wn * select(0.03, 0.09, S < 0.5)) * (0.6 + 0.4 * depth);
  var crk = 9.0; if (dg.x >= -0.3 * Rb) { crk = sc_cracks(q, S, W, L, nf, sd, cr); }
  if (dg.x > 0.3 * tw + 3.0 * rw + 0.005 && crk > fw * 1.1 && length(q) > ej) { return none; }
  // a line laid down in pieces (a trench, a beam's path, Impact.hit's long line): an end joined to the next piece is cut flat there, the next
  // carries on (its round cap and lip drew a circle at every join, 2026-11-23: "it has circles in the black trail"); and its noise is the
  // ground's (wq, along the line's own frame), the same either side of a join, not each piece's own
  let line = S > 0.5 && S < 1.5;
  if (line && ((q.x < -L && fract(ang * 0.5 + 0.01) > 0.25) || (q.x > L && ang > 1.5))) { return none; }
  let nq = select(q, wq, line); let nsd = select(sd, 0.0, line);
  var tear = tw * 0.45 * (sc_vn(nq * (2.2 / tw) + nsd) - 0.5) + tw * 0.15 * (sc_vn(nq * (7.0 / tw) + nsd * 3.0) - 0.5); // (a torn edge, never a clean outline)
  if (bowl || S < 0.5) { tear += Rb * 0.16 * (sc_vn(q * (1.7 / Rb) + sd * 1.7) - 0.5); } // (and at the bowl's own scale: its rim bites in and bulges out, never a circle)
  let d = dg.x + tear;
  let far = max(-dot(g, vq), 0.0); // (the far edge: its lip and the wall below it face the eye)
  let lip = 1.0 + 1.6 * max(-dot(g, upv), 0.0); // (on a wall the lower lip faces up, into the light)
  let soft = max(0.003, Wn * 0.12); let inside = clamp(-d / Wn, 0.0, 1.0);
  let ag = sc_ss(0.0, -soft, d) * (0.62 + 0.38 * depth) * select(0.78 + 0.22 * sqrt(inside), 0.45 + 0.53 * sc_ss(0.0, 0.85, inside), S > 3.5);
  let wall = sc_ss(0.0, -soft, d) * (1.0 - sc_ss(0.0, select(0.5, 0.7, S > 3.5), inside)) * far * (0.5 + 0.5 * depth);
  var rim = 0.0; if (d >= -3.0 * rw) { let z = (d - rw * 0.5) / rw; rim = exp(-z * z) * (0.3 + 0.7 * far) * (0.55 + 0.45 * sc_vn(nq * (9.0 / tw) + nsd * 2.0)) * (0.6 + 0.4 * depth); }
  let fis = (1.0 - sc_ss(fw * 0.5, fw, crk)) * sc_ss(-Wn * 0.2, Wn * 0.1, d) * (0.5 + 0.5 * depth);
  if (mode < 0.5) {
    // the hollow: broken stuff, not a black hole (2026-11-23: the bowl taken to 14% of the surface read as a black smudge). Fresh fracture is
    // paler than a weathered face, so its floor goes either way of the surface, rubble a few centimetres across; the bowl darkens only a
    // little for its depth; the near wall, in the lip's shadow, is the dark of it; the far wall and the torn lip catch the light; fissures dark
    let inB = sc_ss(0.0, -soft, d);
    var rubble = mix(1.0, (0.6 + 0.75 * sc_vn(nq * (16.0 / tw) + nsd * 4.0)) * (0.85 + 0.3 * sc_vn(nq * (5.0 / tw) + nsd * 1.3)), inB);
    var m = 1.0; var tint = vec3f(1.0); var hollow = 0.42;
    // what it broke (Impact.kindAt, M.x): 0 concrete, 1 a composite floor plate, 2 a painted structure (paint over concrete), 3 steel (M.z 1:
    // painted). M.y: the mark's own throw of the dice, so no two of a kind alike (2026-11-23, the user: "its all the same black patch")
    let kind = M.x; let vr = M.y;
    if ((bowl || S < 0.5) && kind > 2.5) {
      // steel: it dents, it doesn't break. A smooth dish (its shading the near and far walls', below), the paint flaked off round it in
      // ragged patches with bright chipped edges, scratches thrown out from the middle catching the light, and where it was hot the temper
      // colours steel takes, straw then blue, in rings
      let r = length(q); let a = atan2(q.y, q.x);
      rubble = mix(1.0, 0.92 + 0.12 * sc_vn(q * (6.0 / Rb) + sd), inB);
      let band = sc_ss(Rb * 0.6, Rb * 0.9, r) * (1.0 - sc_ss(Rb * 1.0, Rb * (1.2 + 0.3 * vr), r * (0.85 + 0.3 * sc_vn(q * (3.0 / Rb) + sd))));
      let fl = sc_vn(q * (22.0 / Rb) + sd * 3.0) * 0.7 + sc_vn(q * (60.0 / Rb) + sd) * 0.3; let flake = sc_ss(0.5, 0.56, fl) * band * M.z; let ce = (fl - 0.53) / 0.02; let chip = exp(-ce * ce) * band * M.z;
      let scr = sc_ss(0.93, 0.99, sc_vn(vec2f(a * (30.0 + 25.0 * vr) + sd, r / Rb * 0.4))) * (1.0 - sc_ss(Rb * 0.6, Rb * 1.7, r));
      let ring = C.w * (1.0 - sc_ss(Rb * 0.5, Rb * 1.0, r));
      let temper = mix(vec3f(1.0), mix(vec3f(0.72, 0.82, 1.15), vec3f(1.12, 1.0, 0.8), sc_ss(Rb * 0.45, Rb * 0.85, r)), ring * 0.45);
      tint = temper * mix(vec3f(1.0), vec3f(0.5, 0.47, 0.45), flake) * (1.0 + 0.6 * chip + 0.45 * scr);
      hollow = 0.22;
    } else if (bowl || S < 0.5) {
      // a bowl or a pock (2026-11-23: it read as a flat grey disc): the surface broken into slabs, smaller toward the middle where the blow
      // pulverised it, each tipped its own way (some catching the light, some in their own shadow), dark cracks between them; grit over all;
      // the middle deeper and darker; soot where it was hot (the scorch that stays when the glow has cooled); round it, the ejecta: the
      // ground it threw out lying in rays and flecks, thinning outward
      // a composite floor plate breaks into fewer, bigger shards, its core paler than its worn top, little soot, a thin spray; concrete into
      // slabs, each mark's own size, its soot and its spray thrown by its own dice; paint over concrete the same, the paint flaking round it
      let plate = kind > 0.5 && kind < 1.5; let painted = kind > 1.5;
      let r = length(q); let cs = Rb * select(0.22 + 0.2 * vr, 0.42 + 0.15 * vr, plate); let w = q + Rb * 0.12 * vec2f(sc_vn(q * (2.5 / Rb) + sd) - 0.5, sc_vn(q * (2.5 / Rb) + sd + 7.1) - 0.5); // (warped: no two slabs alike)
      let v = sc_vor(w / (cs * (0.4 + 0.6 * sc_ss(0.0, Rb, r))) + vec2f(sd * 3.7, sd * 1.3));
      let open = sc_ss(0.35, 0.7, sc_vn(q * (4.0 / Rb) + sd * 2.3)) * (0.5 + 0.5 * (1.0 - sc_ss(0.0, Rb, r))); // (a crack gapes here, is a hairline there; wider toward the middle)
      let lit = select(0.82 + 0.45 * v.z, 0.95 + 0.45 * v.z, plate); // (fresh fracture is paler than a weathered face: the broken floor goes either way of it)
      let slab = lit * (1.0 - (0.3 + 0.45 * open) * (1.0 - sc_ss(0.0, select(0.025 + 0.06 * open, 0.012 + 0.02 * open, plate), v.y)));
      let grit = 0.85 + 0.3 * sc_vn(q * (14.0 / tw) + sd * 4.0);
      rubble = mix(1.0, slab * grit * (1.0 - 0.3 * inside * (0.5 + 0.5 * depth)), inB);
      let soot = C.w * (1.0 - sc_ss(Rb * 0.2, Rb * (0.9 + 0.9 * vr), r)) * select(0.45, 0.3, S < 0.5) * select(0.25 + 0.75 * fract(vr * 7.31), 0.3, plate);
      var eject = 0.0;
      if (bowl) { let a = atan2(q.y, q.x); let fall = sc_ss(Rb * 0.85, Rb * 1.1, r) * (1.0 - sc_ss(Rb * 1.2, ej, r * (0.85 + 0.3 * sc_vn(vec2f(a * 3.0, sd)))));
        let ray = sc_ss(0.42, 0.8, sc_vn(vec2f(a * (4.0 + 8.0 * vr) + sd, r / Rb * 0.6))) * 0.7 + sc_ss(0.5, 0.85, sc_vn(vec2f(a * 19.0 + sd * 2.0, r / Rb * 1.5))) * 0.4;
        let fleck = sc_ss(0.8, 0.86, sc_vn(q * (75.0 / Rb) + sd * 5.0)) * (1.0 - sc_ss(Rb * 0.9, ej * 0.9, r * (0.8 + 0.4 * sc_vn(q * (6.0 / Rb) + sd))));
        eject = clamp(ray * fall * select(0.25 + 0.3 * fract(vr * 3.7), 0.15, plate) + fleck * select(0.35, 0.2, plate), 0.0, 0.55); }
      m = (1.0 - soot) * (1.0 - eject);
      if (painted) { let band = sc_ss(Rb * 0.7, Rb * 0.95, r) * (1.0 - sc_ss(Rb * 1.05, Rb * (1.35 + 0.4 * vr), r)); let fl = sc_vn(q * (8.0 / Rb) + sd * 3.0); let ce = (fl - 0.53) / 0.02;
        tint = mix(vec3f(1.0), vec3f(0.62, 0.6, 0.58), sc_ss(0.5, 0.56, fl) * band) * (1.0 + 0.5 * exp(-ce * ce) * band); }
      hollow = select(0.3, 0.25, plate);
    }
    let nearWall = inB * (1.0 - sc_ss(0.0, 0.45, inside)) * (1.0 - far) * (0.6 + 0.4 * depth);
    m = m * ((1.0 - ag * hollow) * rubble * (1.0 - nearWall * 0.55) + (0.5 * wall + 0.55 * rim) * lip) * (1.0 - fis * 0.9);
    return mix(vec3f(1.0), tint * m, C.y);
  }
  let ew = clamp(Wn * 0.12, 0.005, 0.03); var edge = 0.0; let ze = (d + ew * 0.7) / ew;
  if (abs(d + ew * 0.7) <= 3.2 * ew) { edge = exp(-ze * ze) * (0.45 + 0.55 * sc_vn(q * (14.0 / tw) + sd * 5.0)); }
  let lines = edge + (1.0 - sc_ss(fw * 0.3, fw * 1.1, crk)) * 0.7;
  var P = mix(vec3f(0.4, 0.035, 0.0), vec3f(1.45, 0.52, 0.1), heat) * lines * heat * heat * C.w;
  // (a mark never hot, a prop's scuff: no seam; and it is broken, embers caught here and there along the torn edge, never a ring drawn round
  // the mark: on a floor of craters the rings read as circles, 2026-11-25)
  P += vec3f(0.09, 0.008, 0.0) * edge * seam * (0.4 + 0.6 * depth) * (1.0 - heat) * min(1.0, C.w * 3.0) * sc_ss(0.5, 0.68, sc_vn(nq * (1.3 / max(tw, 0.05)) + nsd * 5.0));
  return P * C.y;
}
`;

let made = null;
function nodes() {
  if (made) return made;
  const TSL = window.TSL, { attribute, positionGeometry, cameraPosition, cameraViewMatrix, cameraProjectionMatrix, vec2, vec3, vec4, float, normalize, cross, dot, abs, select, varying, wgslFn, uniform } = TSL;
  const iPos = attribute('iPos', 'vec3'), iA = attribute('iA', 'vec4'), iB = attribute('iB', 'vec4'), iC = attribute('iC', 'vec4'), iN = attribute('iN', 'vec4'), iK = attribute('iK', 'vec4'), iM = attribute('iM', 'vec4');
  // the mark's own frame on its face: along the blow, across it (a cone's quad sits over its length, not round its apex)
  const Tn = normalize(vec3(iA.x, iN.x, iA.y)), Nn = iN.yzw, Bt = cross(Tn, Nn);
  const shift = select(iA.z.greaterThan(2.5).and(iA.z.lessThan(3.5)), iB.y.mul(0.5), float(0));
  const q = positionGeometry.xy.mul(iC.z).add(vec2(shift, 0)), wp = iPos.add(Tn.mul(q.x)).add(Bt.mul(q.y));
  const clip = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(wp, 1)));
  const vW = varying(wp), vT = varying(Tn), vBt = varying(Bt);
  const hy = vec2(varying(select(abs(Nn.x).greaterThan(0.5), wp.z, wp.x)), vW.y);
  const ve = normalize(cameraPosition.sub(vW)), upv = vec2(vT.y, vBt.y), vq = normalize(vec2(dot(ve, vT), dot(ve, vBt)).add(upv).add(1e-5));
  const fn = wgslFn(WGSL.slice(WGSL.indexOf('fn sc_scar')), helpers());
  const uSeam = uniform(1);
  const wq = vec2(dot(vW, vT), dot(vW, vBt)); // (the world in the mark's own frame: a line's pieces share it, so their noise joins)
  const call = (mode) => fn({ q: varying(q), A: varying(iA), B: varying(iB), C: varying(iC), K: varying(iK), M: varying(iM), wq, hy, vq, upv, seam: uSeam, mode: float(mode) });
  return (made = { clip, call, uSeam });
}
// the helper functions, each its own WGSL node, in the order they call each other
function helpers() {
  const { wgslFn } = window.TSL, src = WGSL.slice(0, WGSL.indexOf('// mode 0'));
  const parts = src.split(/\n(?=fn )/).map((s) => s.trim()).filter((s) => s.startsWith('fn '));
  const out = [], byName = {};
  for (const p of parts) { const name = p.match(/^fn (\w+)/)[1], deps = Object.keys(byName).filter((k) => p.includes(k + '(')).map((k) => byName[k]); byName[name] = wgslFn(p, deps); out.push(byName[name]); }
  return out;
}

export const Scars = {
  // the two materials for Impact's instanced quads (its geometry: the WebGL one, unchanged), the multiply drawn first, the light over it
  build(g, parent) {
    const THREE = window.THREE, { vec4 } = window.TSL, N = nodes();
    const base = { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false };
    const mul = new THREE.NodeMaterial(); Object.assign(mul, base);
    mul.blending = THREE.CustomBlending; mul.blendEquation = THREE.AddEquation; mul.blendSrc = THREE.DstColorFactor; mul.blendDst = THREE.ZeroFactor;
    mul.blendSrcAlpha = THREE.ZeroFactor; mul.blendDstAlpha = THREE.OneFactor; mul.premultipliedAlpha = false;
    mul.vertexNode = N.clip; mul.fragmentNode = vec4(N.call(0), 1);
    const add = new THREE.NodeMaterial(); Object.assign(add, base); add.blending = THREE.AdditiveBlending;
    add.vertexNode = N.clip; add.fragmentNode = vec4(N.call(1).mul(Light.whiteNode()), 1);
    mul.uniforms = { uSeam: N.uSeam }; // (Impact.update sets the seam's amount here, as on the WebGL material)
    const mesh = new THREE.Mesh(g, mul), glow = new THREE.Mesh(g, add);
    mesh.frustumCulled = glow.frustumCulled = false; mesh.renderOrder = 0; glow.renderOrder = 1; mesh.add(glow); parent.add(mesh);
    return mesh;
  },
};
