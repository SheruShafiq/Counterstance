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

// The pose, written in TSL (2026-11-26) so three writes it in each backend's own language: as hand-written WGSL it compiled on WebGPU
// alone, and on the WebGL 2 backend (?gl=1, or a browser without WebGPU) the crowd broke. One function in the shader (a layout), called
// for a point and for its normal. Every value worked out once and read again is a variable made where WGSL had its `let`: a node read
// first inside a branch would be worked out there only, and read unset after it.
// p0: a point of the body at rest (or a normal, nrm 1), bone: its part; A: x, y, z, yaw; B: phase, style, energy, side; C: size, width,
// hair, clothes; S: the song's beats so far, the heat, seconds, standing still (1)
function poseFn() {
  const { Fn, If, select, mat3, vec3, float, sin, cos, abs, fract, floor, min, max, normalize } = window.TSL;
  // the turns about x, y and z, their numbers column by column (as WGSL and GLSL both read a matrix's)
  const rx = (a) => { const c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, s.negate(), c); };
  const ry = (a) => { const c = cos(a), s = sin(a); return mat3(c, 0, s.negate(), 0, 1, 0, s, 0, c); };
  const rz = (a) => { const c = cos(a), s = sin(a); return mat3(c, s, 0, s.negate(), c, 0, 0, 0, 1); };
  const inputs = Object.entries({ p0: 'vec3', bone: 'float', A: 'vec4', B: 'vec4', C: 'vec4', S: 'vec4', nrm: 'float' }).map(([name, type]) => ({ name, type }));
  return Fn(({ p0, bone, A, B, C, S, nrm }) => {
    const TAU = 6.2831853, PI = 3.1415927;
    const bt = S.x, beat = fract(bt).toVar(), bars = bt.div(4).toVar(), heat = S.y, t = S.z;
    const ph = B.x, style = B.y, side = B.w, dance = style.lessThan(3.5).toVar();
    const e = B.z.mul(float(0.55).add(heat.mul(0.9))).toVar();
    const q = sin(beat.add(ph).mul(TAU)).toVar(), up = abs(sin(beat.add(ph.mul(0.3)).mul(PI))).toVar();
    const idle = sin(t.mul(0.35).add(ph).mul(TAU)).toVar();
    // the move: their own (style) or, every two bars, maybe another of four (a side step, a hop, a head-bang, a groove), so the room never
    // loops in step; hands up for more of them the hotter it gets
    const phrase = floor(bars.div(2).add(ph.mul(3))).toVar();
    const hh = fract(sin(phrase.mul(12.9898).add(ph.mul(78.233))).mul(43758.5453)).toVar(), h2 = fract(hh.mul(7.13).add(ph.mul(3.1))).toVar();
    const mv = style.toVar(); If(dance.and(hh.greaterThan(0.5)), () => { mv.assign(float(6).add(floor(h2.mul(4)))); });
    const hot = dance.and(heat.greaterThan(0.55)).and(ph.lessThan(heat.sub(0.45).mul(1.4))).toVar();
    If(hot.and(mv.lessThan(5.5)), () => { mv.assign(0); });
    // the legs: a bend on each beat, deeper the hotter it is, the weight going from one leg to the other
    const kb = select(dance, float(0.1).add(up.mul(0.34)).mul(min(e, 1.4)), float(0.03).add(abs(idle).mul(0.03))).toVar();
    const shift = select(dance, q.mul(0.35), idle.mul(0.25)).toVar();
    const kL = kb.mul(float(1).add(shift)).toVar(), kR = kb.mul(float(1).sub(shift)).toVar();
    // the hips, the chest, the head
    const sway = select(dance, sin(bars.mul(2).add(ph).mul(PI)).mul(0.08).mul(e), idle.mul(0.025)).toVar();
    const twist = select(dance, sin(bars.add(ph).mul(PI)).mul(0.28).mul(e), sin(t.mul(0.15).add(ph.mul(3)).mul(TAU)).mul(0.12)).toVar();
    const lean = select(dance, float(0.05).add(up.mul(0.1).mul(e)), float(0.02)).toVar();
    const nod = select(dance, up.mul(0.18).mul(e).sub(0.06), idle.mul(0.03)).toVar();
    const hop = float(0).toVar(), shx = float(0).toVar(), liftL = float(0).toVar(), liftR = float(0).toVar();
    // the arms: [flex at the shoulder (negative: up in front), out to the side, the elbow's bend] left, then right
    const fl = float(-0.08).toVar(), al = float(0.1).toVar(), el = float(0.15).toVar(), fr = float(-0.08).toVar(), ar = float(0.1).toVar(), er = float(0.15).toVar();
    const u = bt.add(ph.mul(4)).mul(0.5).toVar(), sx = sin(u.mul(PI)).toVar();
    // (half of them pump the other fist or hold the drink in the other hand: the arms trade places, each kept before it's written over)
    const sides = () => If(side.lessThan(0), () => { const a = fl.toVar(); fl.assign(fr); fr.assign(a); const b0 = el.toVar(); el.assign(er); er.assign(b0); });
    If(mv.lessThan(0.5), () => {
      fl.assign(float(-2.7).add(q.mul(0.2))); fr.assign(float(-2.7).sub(q.mul(0.2))); al.assign(0.25); ar.assign(0.25);
      el.assign(float(0.2).add(up.mul(0.35))); er.assign(float(0.2).add(float(1).sub(up).mul(0.35)));
    }).ElseIf(mv.lessThan(1.5), () => {
      const pump = max(0, q).mul(e).toVar();
      fr.assign(float(-1.4).sub(pump.mul(1.2))); er.assign(float(1.3).sub(pump.mul(1.0))); ar.assign(0.15); fl.assign(float(-0.3).add(q.mul(0.15))); el.assign(1); al.assign(0.15);
      sides();
    }).ElseIf(mv.lessThan(2.5), () => {
      fl.assign(q.mul(0.45).mul(e).sub(0.2)); fr.assign(q.mul(-0.45).mul(e).sub(0.2)); al.assign(0.18); ar.assign(0.18);
      el.assign(float(1).add(up.mul(0.4))); er.assign(float(1).add(up.mul(0.4)));
    }).ElseIf(mv.lessThan(3.5), () => {
      fl.assign(float(-2.2).add(q.mul(0.3))); fr.assign(float(-2.2).sub(q.mul(0.3))); al.assign(float(0.65).add(q.mul(0.15))); ar.assign(float(0.65).sub(q.mul(0.15)));
      el.assign(0.25); er.assign(0.25);
    }).ElseIf(mv.lessThan(4.5), () => {
      fl.assign(float(-0.06).add(idle.mul(0.04))); fr.assign(float(-0.06).sub(idle.mul(0.04)));
    }).ElseIf(mv.lessThan(5.5), () => {
      fl.assign(-0.15); el.assign(0.3); fr.assign(-0.55); er.assign(1.75); ar.assign(0.2);
      sides();
    }).ElseIf(mv.lessThan(6.5), () => { // a side step: the hips over one foot, the other leg's knee up, the arms bent and swinging against it
      shx.assign(sx.mul(0.12)); liftL.assign(max(0, sx.negate()).mul(0.55)); liftR.assign(max(0, sx).mul(0.55)); sway.assign(sx.mul(-0.1)); twist.assign(sx.mul(0.15));
      fl.assign(float(-0.55).add(sx.mul(0.35))); fr.assign(float(-0.55).sub(sx.mul(0.35))); el.assign(1.5); er.assign(1.5); al.assign(0.2); ar.assign(0.2);
    }).ElseIf(mv.lessThan(7.5), () => { // a hop on each beat, higher the hotter the room, both arms up and out
      const jh = max(0, sin(beat.add(0.1).mul(TAU))).toVar();
      hop.assign(jh.mul(0.13).mul(float(0.5).add(heat))); kb.assign(float(0.12).add(float(1).sub(jh).mul(0.3))); kL.assign(kb); kR.assign(kb);
      fl.assign(float(-2.5).add(q.mul(0.2))); fr.assign(float(-2.5).sub(q.mul(0.2))); al.assign(0.45); ar.assign(0.45); el.assign(0.2); er.assign(0.2);
    }).ElseIf(mv.lessThan(8.5), () => { // the head down on the beat, the body after it
      lean.assign(float(0.15).add(up.mul(0.3))); nod.assign(up.mul(0.5).sub(0.1)); fl.assign(float(-0.5).sub(up.mul(0.3))); fr.assign(float(-0.5).sub(up.mul(0.3)));
      el.assign(1.3); er.assign(1.3); al.assign(0.25); ar.assign(0.25);
    }).Else(() => { // a groove: the hips round in a circle over two beats, the shoulders up and down, the arms bent in front
      const c2 = bt.mul(0.5).add(ph).mul(TAU).toVar(); sway.assign(sin(c2).mul(0.12)); twist.assign(cos(c2).mul(0.22)); shx.assign(sin(c2).mul(0.05));
      fl.assign(-0.9); fr.assign(-0.9); el.assign(float(1.6).add(q.mul(0.2))); er.assign(float(1.6).sub(q.mul(0.2)));
      al.assign(float(0.15).add(max(0, q).mul(0.25))); ar.assign(float(0.15).add(max(0, q.negate()).mul(0.25)));
    });
    kL.assign(kL.add(liftL)); kR.assign(kR.add(liftR));
    const drop = float(0.84).mul(float(1).sub(cos(min(kL, kR)))).toVar(); // (the leg that stands decides how low the hips are)
    // child before parent, each about its joint at rest
    const p = p0.toVar(), pt = float(1).sub(nrm).toVar(); // (a normal turns, it doesn't move)
    const turn = (at, M) => { const o = vec3(...at).mul(pt); p.assign(o.add(M.mul(p.sub(o)))); };
    const part = (lo, hi) => bone.greaterThan(lo).and(bone.lessThan(hi));
    If(part(3.5, 4.5), () => turn([0.205, 1.15, 0], rx(el.negate())));
    If(part(5.5, 6.5), () => turn([-0.205, 1.15, 0], rx(er.negate())));
    If(part(2.5, 4.5), () => turn([0.205, 1.43, 0], rz(al).mul(rx(fl))));
    If(part(4.5, 6.5), () => turn([-0.205, 1.43, 0], rz(ar.negate()).mul(rx(fr))));
    If(part(1.5, 2.5), () => turn([0, 1.5, 0], ry(twist.mul(-0.3)).mul(rx(nod))));
    If(part(0.5, 6.5), () => turn([0, 1.05, 0], ry(twist.negate().mul(0.6)).mul(rx(lean))));
    // the legs: the shin back about the knee, the thigh forward about the hip
    If(part(7.5, 8.5), () => turn([0.1, 0.51, 0], rx(kL.mul(2))));
    If(part(9.5, 10.5), () => turn([-0.1, 0.51, 0], rx(kR.mul(2))));
    If(part(6.5, 8.5), () => turn([0.1, 0.92, 0], ry(twist.mul(0.5)).mul(rx(kL.negate()))));
    If(part(8.5, 10.5), () => turn([-0.1, 0.92, 0], ry(twist.mul(0.5)).mul(rx(kR.negate()))));
    // the hips carry the upper body and what hangs from them (a skirt, a coat); the legs only their sway: the feet stay where they are
    If(bone.lessThan(6.5).or(bone.greaterThan(10.5)), () => turn([0, 0.95, 0], ry(twist).mul(rz(sway))))
      .Else(() => turn([0, 0.95, 0], rz(sway.mul(0.5))));
    // down by the knees' bend (up by a hop), over by a step, the person's size and build, turned to face their way, where they stand
    If(nrm.lessThan(0.5), () => {
      const over = select(part(6.5, 10.5), shx.mul(0.3), shx);
      p.assign(p.add(vec3(over, hop.sub(drop), 0)).mul(vec3(C.x.mul(C.y), C.x, C.x.mul(C.y))));
    }).Else(() => { p.assign(normalize(p.div(vec3(C.y, 1, C.y)))); });
    p.assign(ry(A.w).mul(p));
    If(nrm.lessThan(0.5), () => { p.assign(p.add(A.xyz)); });
    return p;
  }, { name: 'cw_pose', type: 'vec3', inputs });
}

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
  const TSL = window.TSL, { attribute, uniform, float, normalLocal, select } = TSL;
  const fn = poseFn();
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
