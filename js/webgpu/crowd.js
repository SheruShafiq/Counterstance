// The crowd danced on the GPU (2026-11-23): everyone in a place's crowd (js/crowd.js: where they stand, which way they face, their
// style, the room they make for the heroes) as people with whole bodies, posed every frame in the vertex shader on the song's own
// clock. The user, 2026-11-23, of the club: "dancing ... the NPCs ... all that work still could use alot of work"; the crowd was four
// rigid pieces a person, only the arms moving, and under the club's light it read as shop dummies.
//
// A body: hips, chest, head and neck, upper arms, forearms with their hands, thighs, shins with their shoes; each vertex belongs to one
// of those eleven parts and turns about its joint, child before parent (an elbow, then the shoulder, then the chest, then the hips), from
// a pose the shader works out from the beat, the room's heat and the person's own phase, style and energy:
//  - the knees bend on the beat and the hips drop with them (the feet stay down), the weight shifting from one leg to the other;
//  - the hips sway over two beats and twist over a bar, the chest turning back against them, a lean on the beat, the head nodding;
//  - the arms by style: hands up, a fist pumping, loose and swinging, a waving V; those standing about sway a little, one with a drink.
// One draw for the room; js/crowd.js still decides who stands where and moves them aside, and only that is sent each frame.
import { Light } from './light.js';

const WGSL = /* wgsl */`
fn cw_rx(a: f32) -> mat3x3f { let c = cos(a); let s = sin(a); return mat3x3f(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
fn cw_ry(a: f32) -> mat3x3f { let c = cos(a); let s = sin(a); return mat3x3f(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
fn cw_rz(a: f32) -> mat3x3f { let c = cos(a); let s = sin(a); return mat3x3f(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
// p: a point of the body at rest (or a normal, nrm 1), bone: its part; A: x, y, z, yaw; B: phase, style, energy, side; C: size, width,
// hair, clothes; S: the song's beats so far, the heat, seconds, standing still (1)
fn cw_pose(p0: vec3f, bone: f32, A: vec4f, B: vec4f, C: vec4f, S: vec4f, nrm: f32) -> vec3f {
  let TAU = 6.2831853; let PI = 3.1415927;
  let bt = S.x; let beat = fract(bt); let bars = bt / 4.0; let heat = S.y; let t = S.z;
  let ph = B.x; let style = B.y; let side = B.w; let dance = style < 3.5;
  let e = B.z * (0.55 + 0.9 * heat);
  let q = sin((beat + ph) * TAU); let up = abs(sin((beat + ph * 0.3) * PI));
  let idle = sin((t * 0.35 + ph) * TAU);
  // the move: their own (style) or, every two bars, maybe another of four (a side step, a hop, a head-bang, a groove), so the room never
  // loops in step; hands up for more of them the hotter it gets
  let phrase = floor(bars / 2.0 + ph * 3.0);
  let hh = fract(sin(phrase * 12.9898 + ph * 78.233) * 43758.5453); let h2 = fract(hh * 7.13 + ph * 3.1);
  var mv = style; if (dance && hh > 0.5) { mv = 6.0 + floor(h2 * 4.0); }
  let hot = dance && heat > 0.55 && ph < (heat - 0.45) * 1.4;
  if (hot && mv < 5.5) { mv = 0.0; }
  // the legs: a bend on each beat, deeper the hotter it is, the weight going from one leg to the other
  var kb = select(0.03 + 0.03 * abs(idle), (0.1 + 0.34 * up) * min(e, 1.4), dance);
  let shift = select(0.25 * idle, 0.35 * q, dance);
  var kL = kb * (1.0 + shift); var kR = kb * (1.0 - shift);
  // the hips, the chest, the head
  var sway = select(0.025 * idle, sin((bars * 2.0 + ph) * PI) * 0.08 * e, dance);
  var twist = select(sin((t * 0.15 + ph * 3.0) * TAU) * 0.12, sin((bars + ph) * PI) * 0.28 * e, dance);
  var lean = select(0.02, 0.05 + 0.1 * up * e, dance);
  var nod = select(0.03 * idle, 0.18 * up * e - 0.06, dance);
  var hop = 0.0; var shx = 0.0; var liftL = 0.0; var liftR = 0.0;
  // the arms: [flex at the shoulder (negative: up in front), out to the side, the elbow's bend] left, then right
  var fl = -0.08; var al = 0.1; var el = 0.15; var fr = -0.08; var ar = 0.1; var er = 0.15;
  let u = (bt + ph * 4.0) * 0.5; let sx = sin(u * PI);
  if (mv < 0.5) { fl = -2.7 + 0.2 * q; fr = -2.7 - 0.2 * q; al = 0.25; ar = 0.25; el = 0.2 + 0.35 * up; er = 0.2 + 0.35 * (1.0 - up); }
  else if (mv < 1.5) { let pump = max(0.0, q) * e; fr = -1.4 - 1.2 * pump; er = 1.3 - 1.0 * pump; ar = 0.15; fl = -0.3 + 0.15 * q; el = 1.0; al = 0.15;
    if (side < 0.0) { let a = fl; fl = fr; fr = a; let b0 = el; el = er; er = b0; } }
  else if (mv < 2.5) { fl = 0.45 * q * e - 0.2; fr = -0.45 * q * e - 0.2; al = 0.18; ar = 0.18; el = 1.0 + 0.4 * up; er = 1.0 + 0.4 * up; }
  else if (mv < 3.5) { fl = -2.2 + 0.3 * q; fr = -2.2 - 0.3 * q; al = 0.65 + 0.15 * q; ar = 0.65 - 0.15 * q; el = 0.25; er = 0.25; }
  else if (mv < 4.5) { fl = -0.06 + 0.04 * idle; fr = -0.06 - 0.04 * idle; }
  else if (mv < 5.5) { fl = -0.15; el = 0.3; fr = -0.55; er = 1.75; ar = 0.2; if (side < 0.0) { let a = fl; fl = fr; fr = a; let b0 = el; el = er; er = b0; } }
  else if (mv < 6.5) { // a side step: the hips over one foot, the other leg's knee up, the arms bent and swinging against it
    shx = 0.12 * sx; liftL = max(0.0, -sx) * 0.55; liftR = max(0.0, sx) * 0.55; sway = -0.1 * sx; twist = 0.15 * sx;
    fl = -0.55 + 0.35 * sx; fr = -0.55 - 0.35 * sx; el = 1.5; er = 1.5; al = 0.2; ar = 0.2; }
  else if (mv < 7.5) { // a hop on each beat, higher the hotter the room, both arms up and out
    let jh = max(0.0, sin((beat + 0.1) * TAU)); hop = 0.13 * jh * (0.5 + heat); kb = 0.12 + 0.3 * (1.0 - jh); kL = kb; kR = kb;
    fl = -2.5 + 0.2 * q; fr = -2.5 - 0.2 * q; al = 0.45; ar = 0.45; el = 0.2; er = 0.2; }
  else if (mv < 8.5) { // the head down on the beat, the body after it
    lean = 0.15 + 0.3 * up; nod = 0.5 * up - 0.1; fl = -0.5 - 0.3 * up; fr = -0.5 - 0.3 * up; el = 1.3; er = 1.3; al = 0.25; ar = 0.25; }
  else { // a groove: the hips round in a circle over two beats, the shoulders up and down, the arms bent in front
    let c2 = (bt * 0.5 + ph) * TAU; sway = 0.12 * sin(c2); twist = 0.22 * cos(c2); shx = 0.05 * sin(c2);
    fl = -0.9; fr = -0.9; el = 1.6 + 0.2 * q; er = 1.6 - 0.2 * q; al = 0.15 + 0.25 * max(0.0, q); ar = 0.15 + 0.25 * max(0.0, -q); }
  kL = kL + liftL; kR = kR + liftR;
  let drop = 0.84 * (1.0 - cos(min(kL, kR))); // (the leg that stands decides how low the hips are)
  // child before parent, each about its joint at rest
  var p = p0; let pt = 1.0 - nrm; // (a normal turns, it doesn't move)
  let b = bone;
  if (b > 3.5 && b < 4.5) { p = vec3f(0.205, 1.15, 0.0) * pt + cw_rx(-el) * (p - vec3f(0.205, 1.15, 0.0) * pt); }
  if (b > 5.5 && b < 6.5) { p = vec3f(-0.205, 1.15, 0.0) * pt + cw_rx(-er) * (p - vec3f(-0.205, 1.15, 0.0) * pt); }
  if (b > 2.5 && b < 4.5) { p = vec3f(0.205, 1.43, 0.0) * pt + cw_rz(al) * cw_rx(fl) * (p - vec3f(0.205, 1.43, 0.0) * pt); }
  if (b > 4.5 && b < 6.5) { p = vec3f(-0.205, 1.43, 0.0) * pt + cw_rz(-ar) * cw_rx(fr) * (p - vec3f(-0.205, 1.43, 0.0) * pt); }
  if (b > 1.5 && b < 2.5) { p = vec3f(0.0, 1.5, 0.0) * pt + cw_ry(twist * -0.3) * cw_rx(nod) * (p - vec3f(0.0, 1.5, 0.0) * pt); }
  if (b > 0.5 && b < 6.5) { p = vec3f(0.0, 1.05, 0.0) * pt + cw_ry(-twist * 0.6) * cw_rx(lean) * (p - vec3f(0.0, 1.05, 0.0) * pt); }
  // the legs: the shin back about the knee, the thigh forward about the hip
  if (b > 7.5 && b < 8.5) { p = vec3f(0.1, 0.51, 0.0) * pt + cw_rx(2.0 * kL) * (p - vec3f(0.1, 0.51, 0.0) * pt); }
  if (b > 9.5 && b < 10.5) { p = vec3f(-0.1, 0.51, 0.0) * pt + cw_rx(2.0 * kR) * (p - vec3f(-0.1, 0.51, 0.0) * pt); }
  if (b > 6.5 && b < 8.5) { p = vec3f(0.1, 0.92, 0.0) * pt + cw_ry(twist * 0.5) * cw_rx(-kL) * (p - vec3f(0.1, 0.92, 0.0) * pt); }
  if (b > 8.5 && b < 10.5) { p = vec3f(-0.1, 0.92, 0.0) * pt + cw_ry(twist * 0.5) * cw_rx(-kR) * (p - vec3f(-0.1, 0.92, 0.0) * pt); }
  // the hips carry the upper body and what hangs from them (a skirt, a coat); the legs only their sway: the feet stay where they are
  if (b < 6.5 || b > 10.5) { p = vec3f(0.0, 0.95, 0.0) * pt + cw_ry(twist) * cw_rz(sway) * (p - vec3f(0.0, 0.95, 0.0) * pt); }
  else { p = vec3f(0.0, 0.95, 0.0) * pt + cw_rz(sway * 0.5) * (p - vec3f(0.0, 0.95, 0.0) * pt); }
  // down by the knees' bend (up by a hop), over by a step, the person's size and build, turned to face their way, where they stand
  if (nrm < 0.5) { let over = select(shx, shx * 0.3, b > 6.5 && b < 10.5); p = (p + vec3f(over, hop - drop, 0.0)) * vec3f(C.x * C.y, C.x, C.x * C.y); }
  else { p = normalize(p / vec3f(C.y, 1.0, C.y)); }
  p = cw_ry(A.w) * p;
  if (nrm < 0.5) { p = p + A.xyz; }
  return p;
}
`;

// the body at rest, in metres from the feet, facing +z: its parts as [geometry, bone, x, y, z, sx, sy, sz, skin, bead, variant]. A
// variant part is worn by those whose hair or clothes it is (11..15 hair: a ponytail, a bun, long hair, a head of curls, a cap; 21..23
// clothes: a jacket's hem, a skirt or dress, a long coat; bone 11: the hips' own, the skirt and the coat, rigid with them)
function bodyGeometry() {
  const T = window.THREE, parts = [];
  const cap = (r, len, x, y, z, bone, skin = 0, v = 0) => parts.push([new T.CapsuleGeometry(r, len, 2, 7), bone, x, y, z, 1, 1, 1, skin, 0, v]);
  const add = (g, bone, x, y, z, sx = 1, sy = 1, sz = 1, skin = 0, bead = 0, v = 0) => parts.push([g, bone, x, y, z, sx, sy, sz, skin, bead, v]);
  add(new T.CylinderGeometry(0.17, 0.155, 0.24, 9), 0, 0, 0.97, 0, 1, 1, 0.72); // the hips
  add(new T.CylinderGeometry(0.215, 0.17, 0.5, 9), 1, 0, 1.26, 0, 1, 1, 0.62); // the chest, shoulders 0.43 m
  add(new T.SphereGeometry(0.075, 7, 5), 1, 0.2, 1.44, 0); add(new T.SphereGeometry(0.075, 7, 5), 1, -0.2, 1.44, 0); // the shoulders' caps
  add(new T.CylinderGeometry(0.052, 0.06, 0.12, 7), 2, 0, 1.54, 0, 1, 1, 1, 1); // the neck
  add(new T.SphereGeometry(0.11, 9, 7), 2, 0, 1.665, 0.01, 0.9, 1.12, 1, 1); // the head
  // hair
  add(new T.SphereGeometry(0.116, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.62), 2, 0, 1.675, -0.006, 0.93, 1.1, 1.04); // (everyone's: the hair over the crown)
  cap(0.04, 0.2, 0, 1.56, -0.12, 2, 0, 11); // a ponytail, down the back of the head
  add(new T.SphereGeometry(0.065, 7, 5), 2, 0, 1.75, -0.08, 1, 1, 1, 0, 0, 12); // a bun
  add(new T.CylinderGeometry(0.12, 0.15, 0.36, 9, 1, true), 2, 0, 1.58, -0.035, 1, 1, 0.75, 0, 0, 13); // long hair, to the shoulders
  add(new T.SphereGeometry(0.15, 9, 7), 2, 0, 1.7, -0.02, 1.05, 0.95, 1.05, 0, 0, 14); // a head of curls
  add(new T.CylinderGeometry(0.12, 0.12, 0.06, 9), 2, 0, 1.76, 0, 1, 1, 1, 0, 0, 15); add(new T.BoxGeometry(0.2, 0.015, 0.12), 2, 0, 1.735, 0.12, 1, 1, 1, 0, 0, 15); // a cap and its peak
  // clothes
  add(new T.CylinderGeometry(0.205, 0.235, 0.12, 9, 1, true), 1, 0, 1.0, 0, 1, 1, 0.72, 0, 0, 21); // a jacket's hem, flared
  add(new T.CylinderGeometry(0.17, 0.3, 0.46, 10, 1, true), 11, 0, 0.78, 0, 1, 1, 0.85, 0, 0, 22); // a skirt or dress, to the knee
  add(new T.CylinderGeometry(0.235, 0.27, 0.62, 10, 1, true), 11, 0, 0.72, -0.01, 1, 1, 0.8, 0, 0, 23); add(new T.CylinderGeometry(0.235, 0.205, 0.5, 9, 1, true), 1, 0, 1.26, 0, 1.04, 1, 0.68, 0, 0, 23); // a long coat, over the chest to mid-thigh
  for (const [s, ua, fa] of [[1, 3, 4], [-1, 5, 6]]) {
    cap(0.056, 0.2, s * 0.205, 1.29, 0, ua); // the upper arm, shoulder to elbow
    cap(0.046, 0.19, s * 0.205, 1.01, 0, fa); // the forearm
    add(new T.SphereGeometry(0.047, 6, 5), fa, s * 0.205, 0.85, 0.01, 1, 1.25, 0.8, 1); // the hand
    add(new T.SphereGeometry(0.02, 5, 4), fa, s * 0.205, 0.93, 0.05, 1, 1, 1, 0, s); // the implant's light, on the wrist
  }
  for (const [s, th, sh] of [[1, 7, 8], [-1, 9, 10]]) {
    cap(0.078, 0.3, s * 0.1, 0.715, 0, th); // the thigh
    cap(0.06, 0.32, s * 0.1, 0.3, 0, sh); // the shin
    add(new T.BoxGeometry(0.1, 0.07, 0.26), sh, s * 0.1, 0.035, 0.045); // the shoe
  }
  let nv = 0, ni = 0; for (const [g] of parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), part = new Float32Array(nv * 4), idx = new Uint32Array(ni); // (part: its bone, skin or cloth, a bead's side, the variant it belongs to: one buffer, WebGPU allows a draw eight)
  let o = 0, oi = 0;
  for (const [g0, b, x, y, z, sx, sy, sz, sk, bd = 0, v = 0] of parts) {
    const g = g0.scale(sx, sy, sz).translate(x, y, z); g.computeVertexNormals();
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    for (let i = o; i < o + n; i++) { part[i * 4] = b; part[i * 4 + 1] = sk; part[i * 4 + 2] = bd; part[i * 4 + 3] = v; }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[oi++] = g.index.array[i] + o; else for (let i = 0; i < n; i++) idx[oi++] = o + i;
    o += n; g.dispose();
  }
  const out = new T.InstancedBufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3));
  out.setAttribute('aPart', new T.BufferAttribute(part, 4));
  out.setIndex(new T.BufferAttribute(idx, 1));
  return out;
}

let shared = null;
function nodes() {
  if (shared) return shared;
  const TSL = window.TSL, { attribute, wgslFn, uniform, vec4, float, normalLocal, mix, select, abs } = TSL;
  const fn = wgslFn(WGSL.slice(WGSL.indexOf('fn cw_pose')), ['cw_rx', 'cw_ry', 'cw_rz'].map((k) => wgslFn(WGSL.split('\n').find((l) => l.startsWith('fn ' + k)))));
  const song = uniform(new window.THREE.Vector4(0, 0.6, 0, 0));
  const A = attribute('iA', 'vec4'), B = attribute('iB', 'vec4'), C = attribute('iC', 'vec4'), part = attribute('aPart', 'vec4'), bone = part.x, bead = part.z;
  // (a bead shows on the wrist its person wears it on; a variant on those who wear it: the rest are folded to nothing)
  const vg = part.w.div(10).floor(), vv = part.w.sub(vg.mul(10));
  const worn = select(part.w.equal(0), float(1), select(vg.equal(1), select(C.z.equal(vv), float(1), float(0)), select(C.w.equal(vv), float(1), float(0))));
  const show = select(bead.equal(0), float(1), select(bead.mul(B.w).greaterThan(0), float(1), float(0))).mul(worn);
  const posNode = TSL.Fn(() => {
    const p = TSL.positionLocal, n = TSL.normalLocal;
    normalLocal.assign(fn({ p0: n, bone, A, B, C, S: song, nrm: float(1) }));
    return fn({ p0: p.mul(show), bone, A, B, C, S: song, nrm: float(0) });
  })();
  return (shared = { song, posNode, show });
}

export const CrowdGPU = {
  frame(R) {
    if (typeof Crowd === 'undefined') return;
    if (!this.patched) { this.patched = true; const tick = Crowd.tick; Crowd.tick = function (dt) { return this.c && this.c.gpu ? CrowdGPU.tick(this, dt) : tick.call(this, dt); }; }
    const C = Crowd.c; if (C && C.n && !C.gpu && C.meshes.length && C.meshes[0].parent) this.build(C);
  },
  // the place's crowd made as one draw: its people's places and ways into instanced attributes; the four-piece meshes put away
  build(C) {
    const THREE = window.THREE, TSL = window.TSL, G = C.meshes[0].parent, n = C.n, N = nodes();
    const g = bodyGeometry(); g.instanceCount = n;
    const at = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); return a; };
    const iA = at(4).setUsage(THREE.DynamicDrawUsage), iB = at(4), iC = at(4), iD = at(4), iE = at(4), c = new THREE.Color(); // (iD: the clothes' colour, iE: the skin's, and how bright the implant's light)
    for (let i = 0; i < n; i++) { const p = C.P[i];
      // (their hair and clothes, from their own seed: a third short-haired, the rest a ponytail, a bun, long, curls or a cap; trousers
      // alone, a jacket, a skirt or dress, or a coat)
      const hs = (i * 0.618034 + p.ph * 0.37) % 1, cs = (i * 0.381966 + p.ph * 0.71) % 1;
      const hair = hs < 0.33 ? 0 : 1 + Math.min(4, Math.floor((hs - 0.33) / 0.67 * 5)), cloth = cs < 0.3 ? 0 : 1 + Math.min(2, Math.floor((cs - 0.3) / 0.7 * 3));
      iA.setXYZW(i, p.x, p.y, p.z, p.yaw); iB.setXYZW(i, p.ph, p.style, p.e, p.side); iC.setXYZW(i, p.sc, p.w, hair, cloth);
      c.set(p.cloth); iD.setXYZW(i, c.r, c.g, c.b, 0); c.set(p.skin); iE.setXYZW(i, c.r, c.g, c.b, 0.7 + 0.6 * ((i * 0.618) % 1)); }
    for (const [k, a] of Object.entries({ iA, iB, iC, iD, iE })) g.setAttribute(k, a);
    const { attribute, mix, vec3 } = TSL, skin = attribute('aPart', 'vec4').y, bead = attribute('aPart', 'vec4').z.abs(), D = attribute('iD', 'vec4'), E = attribute('iE', 'vec4');
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.93, metalness: 0 });
    m.positionNode = N.posNode;
    m.colorNode = mix(mix(D.xyz, E.xyz, skin), vec3(0.02), bead);
    m.emissiveNode = vec3(1, 0.42, 0.1).mul(E.w).mul(bead).mul(Light.whiteNode()).mul(4); // (the implant's small amber light: it glows, past white)
    // (the ink's law, as the cast's own: near-black shapes, colour only in small lights. A body's lit colour rolls off toward a thirtieth of
    // the camera's white, so under a spot it stays a shape; the implant's light alone goes past it. Lit as it was, the crowd under the club's
    // spots read as shop dummies, the user, 2026-11-23)
    { const { output, vec4, Fn } = TSL, L = Light.whiteNode().mul(0.03);
      m.outputNode = Fn(() => { const c = output.rgb, ink = c.div(c.div(L).add(1)); return vec4(mix(ink, c, bead), output.a); })(); }
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.userData.crowd = true;
    for (const old of C.meshes) { if (old.parent) old.parent.remove(old); old.dispose(); }
    G.add(mesh); C.meshes = [mesh]; mesh.visible = C.state !== 'gone'; C.gpu = { mesh, iA };
  },
  // Crowd.tick on the GPU: the room made for the heroes and the story's dancers as before (js/crowd.js), the dance the shader's
  tick(K, dt) {
    const C = K.c; if (!C || !C.n || C.state === 'gone') return;
    K.t += dt;
    if (!C.placed) { C.placed = true; for (const p of C.P) p.y = typeof World !== 'undefined' && World.groundAt ? World.groundAt(p.x, p.z, p.y0 + 1) : p.y0; }
    if (C.state === 'still') return; // (00:17: the song's clock below stops with them)
    const club = typeof Club !== 'undefined', T = typeof Time !== 'undefined' ? Time.real : K.t, s = club ? Club.songAt(Club.scene ? Club.scene.t : T) : { beat: (T * 2) % 1, n: Math.floor(T * 2) };
    const heat = club && Club.scene ? Math.min(1, K.heat) : 0.6;
    shared.song.value.set(s.n + s.beat, heat, K.t, 0);
    const H = []; if (typeof Player !== 'undefined') H.push(Player); if (typeof Partner !== 'undefined' && Partner.here) H.push(Partner); const av = K.avoid || [];
    const R2 = Math.max(K.clearR, club && Club.scene ? 0 : 2), k = Math.min(1, dt * 3), iA = C.gpu.iA;
    for (let i = 0; i < C.n; i++) {
      const p = C.P[i]; let tx = 0, tz = 0;
      for (const h of H) { const dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz); if (d < R2 && Math.abs((h.y || 0) - p.y) < 2) { const u = (R2 - d) / (d || 1); tx += dx * u; tz += dz * u; } }
      for (const w of av) { const dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz); if (d < 0.7) { const u = (0.7 - d) / (d || 1); tx += dx * u; tz += dz * u; } }
      p.ox += (tx - p.ox) * k; p.oz += (tz - p.oz) * k; p.b = 0;
      iA.setXYZW(i, p.x + p.ox, p.y, p.z + p.oz, p.yaw);
    }
    iA.needsUpdate = true;
  },
};
