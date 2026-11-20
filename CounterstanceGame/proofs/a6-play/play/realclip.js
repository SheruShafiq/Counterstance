// Proof A6: a clip for her from a real person's capture (tools/real_clip.py wrote where each of his joints is, frame by frame,
// scaled to her leg length). Here her own skeleton is fitted to those places, once, when the page loads, and the result is an
// ordinary clip the page plays like any other.
//
// Fitted by direction, not by place, so her proportions stay hers: her hips and chest are turned the way his face and lean,
// each limb bone is pointed the way his points, and her hips are set where his are. Her feet are then at the height the
// capture's were, and the whole clip is lifted or lowered once so the lowest a foot goes is the floor.
// The sword arm is not his: half his swing, laid over a carry (the arm low at her side, the blade trailing back and down).
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Qn = () => new THREE.Quaternion();
const UP = V(0, 1, 0);
const HIPS = 0.2;                                                     // how much of his hips' forward tip hers keep: the rest of his lean is put in her back, so her seat does not stick out
const ARM = 0.45;                                                     // how much of his right arm's swing her sword arm keeps
const CARRY = { up: [-0.14, -0.30, -0.94], lo: [0.06, -0.28, -0.96] }; // the sword arm at rest in a run: upper arm, forearm (forward, to her left, up)
const BLADE = [-0.80, -0.22, -0.56];                                  // and the way the blade points
const ORDER = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r',
  'neck_01', 'head', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r'];

function basis(left, up) {                                            // a turn from two directions: to her left, and up
  const x = left.clone().normalize(), y = up.clone().addScaledVector(x, -up.dot(x)).normalize(), z = x.clone().cross(y);
  return Qn().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}
const between = (rl, ru, tl, tu) => basis(tl, tu).multiply(basis(rl, ru).invert());   // the turn that takes one such pair to another
const footBasis = (d) => { const l = UP.clone().cross(d).normalize(); return basis(l, d.clone().cross(l)); };

// The same capture with left and right changed over (a stop that begins on the other foot).
export function mirrored(data) {
  const J = data.joints, swap = J.map((n) => J.indexOf(/l$/.test(n) && J.includes(n.slice(0, -1) + 'r') ? n.slice(0, -1) + 'r' : /r$/.test(n) && J.includes(n.slice(0, -1) + 'l') ? n.slice(0, -1) + 'l' : n));
  return { ...data, name: data.name + '_m', contact: { l: data.contact.r, r: data.contact.l }, pos: data.pos.map((f) => swap.map((i) => [f[i][0], -f[i][1], f[i][2]])) };
}

// data: what tools/real_clip.py wrote. lift: metres to raise the whole clip by (left out, it is worked out and handed back).
export function realClip(actor, hands, data, lift) {
  const sk = actor.skinned[0].skeleton, root = actor.root, B = actor.bones;
  const was = [root.position.clone(), root.quaternion.clone(), actor.model.quaternion.clone()];
  root.position.set(0, 0, 0); root.quaternion.identity(); actor.model.quaternion.identity();
  sk.pose(); root.updateMatrixWorld(true);
  const rp = {}, rq = {};
  for (const b of sk.bones) { rp[b.name] = b.getWorldPosition(V()); rq[b.name] = b.getWorldQuaternion(Qn()); }
  const dir = (a, b) => rp[b].clone().sub(rp[a]).normalize();
  const size = root.scale.x;                                          // a body drawn larger than it was made (Clyde): the capture is brought to its size
  // heavy (Clyde's walk): a real walk made a heavy man's. Each stride is longer and wider (the legs' places are moved out from
  // the hips before anything is fitted), and afterwards his hips are sunk until both legs reach, their own rise, fall and sway
  // are made larger, and each leg is bent again so its ankle is where the capture's was: his feet stay where they land.
  const H = data.heavy, SIDE = { l: 1, r: -1 };
  let stretch = false;
  const J = data.joints, at = (f, n) => {                             // (forward, left, up) to the page's (x, up, right)
    let p = data.pos[f][J.indexOf(n)];
    const m = stretch && /^(kn|an|to|tip)([lr])$/.exec(n);
    if (m) { const w = m[1] === 'kn' ? 0.5 : 1; p = [p[0] * (1 + (H.stride - 1) * w), p[1] + SIDE[m[2]] * H.wide * w, p[2]]; }
    return V(p[0], p[2], -p[1]).multiplyScalar(size);
  };
  const carry = data.carry ?? CARRY, bladeTo = data.blade ?? BLADE;   // a clip may carry the sword its own way (a slide drags the tip; a dash throws the arm back)
  const blade0 = hands.r.blade0, N = data.frames, arm = data.arm ?? ARM;   // a clip may ask for less of his arm (a stop: her sword arm comes down to her side)

  const solve = (f, dy) => {
    const T = {}; for (const n of J) T[n] = at(f, n);
    const W = {};                                                      // each bone's turn from rest, in the world
    // Her hips: turned and tilted as his are. How far they tip forward is read from his hips themselves (the root above the
    // hip joints), not from his back: read from his back, all of a runner's lean went into her hips and her seat stuck out.
    const hipLine = T.hpl.clone().sub(T.hpr).normalize(), hipMid = T.hpl.clone().add(T.hpr).multiplyScalar(0.5);
    let hipUp = T.upb.clone().sub(T.hip).normalize();
    if (data.tilt != null) {
      hipUp = T.hip.clone().sub(hipMid).normalize().applyAxisAngle(hipLine, data.tilt);
      const fh = hipLine.clone().cross(UP).normalize();
      hipUp.addScaledVector(fh, -(1 - HIPS) * hipUp.dot(fh)).normalize();
    }
    const Dp = between(rp.thigh_l.clone().sub(rp.thigh_r), data.tilt != null ? UP : rp.spine_02.clone().sub(rp.pelvis), hipLine, hipUp);
    const Dc = between(rp.upperarm_l.clone().sub(rp.upperarm_r), rp.neck_01.clone().sub(rp.spine_02), T.shl.clone().sub(T.shr), T.neck.clone().sub(T.upb));
    if (H && stretch) Dc.premultiply(Qn().setFromAxisAngle(hipLine, H.lean));   // his back bent forward under what he carries; his head is still the walker's, up
    W.pelvis = Dp; W.spine_01 = Dp.clone().slerp(Dc, 0.35); W.spine_02 = Dp.clone().slerp(Dc, 0.7); W.spine_03 = Dc; W.clavicle_l = Dc; W.clavicle_r = Dc;
    const limb = (up, lo, end, D, tU, tL) => {                         // two bones pointed the way his point
      const dU = dir(up, lo), dL = dir(lo, end);
      const DU = Qn().setFromUnitVectors(dU.clone().applyQuaternion(D), tU).multiply(D);
      const DL = Qn().setFromUnitVectors(dL.clone().applyQuaternion(DU), tL).multiply(DU);
      W[up] = DU; W[lo] = DL;
      return DL;
    };
    const d2 = (a, b) => T[b].clone().sub(T[a]).normalize();
    // the sword arm: a carry that rides her chest, with part of his swing
    const fc = V(0, 0, 1).applyQuaternion(Dc).setY(0).normalize();
    if (data.steady) fc.lerp(V(1, 0, 0), data.steady).normalize();    // what is carried keeps to the way it is going more than to the chest (a weight does)
    const lc = UP.clone().cross(fc);
    const body = (v) => fc.clone().multiplyScalar(v[0]).addScaledVector(lc, v[1]).addScaledVector(UP, v[2]).normalize();
    W.hand_l = data.carry_l ? limb('upperarm_l', 'lowerarm_l', 'hand_l', Dc, body(data.carry_l.up), body(data.carry_l.lo))   // a left arm that is written (both hands on a gun), not the runner's
      : limb('upperarm_l', 'lowerarm_l', 'hand_l', Dc, H && stretch ? d2('shl', 'ell').lerp(body([0, 0.5, -0.87]), H.arm).normalize() : d2('shl', 'ell'), d2('ell', 'wrl'));   // (a heavy man's free arm hangs out from his side)
    const tU = body(carry.up).lerp(d2('shr', 'elr'), arm).normalize(), tL = body(carry.lo).lerp(d2('elr', 'wrr'), arm).normalize();
    const Dh = limb('upperarm_r', 'lowerarm_r', 'hand_r', Dc, tU, tL);
    const hq = Dh.clone().multiply(rq.hand_r);                         // the hand as the forearm carries it; then turned so the blade points where it should
    W.hand_r = Qn().setFromUnitVectors(blade0.clone().applyQuaternion(hq), body(bladeTo)).multiply(Dh);
    for (const s of ['l', 'r']) {
      limb('thigh_' + s, 'calf_' + s, 'foot_' + s, Dp, d2('hp' + s, 'kn' + s), d2('kn' + s, 'an' + s));
      W['foot_' + s] = footBasis(d2('an' + s, 'to' + s)).multiply(footBasis(dir('foot_' + s, 'ball_' + s)).invert());
    }
    const Dn = Qn().setFromUnitVectors(dir('neck_01', 'head').applyQuaternion(Dc), d2('neck', 'nape')).multiply(Dc);
    const Dhd = Qn().setFromUnitVectors(UP.clone().applyQuaternion(Dn), d2('nape', 'head')).multiply(Dn);
    const face = V(0, 0, 1).applyQuaternion(Dhd);                      // her head looks more nearly where she is going than his chest does
    W.neck_01 = Dn; W.head = Qn().setFromAxisAngle(UP, -0.7 * Math.atan2(-face.z, face.x)).multiply(Dhd);
    // hips where his are
    const mid = T.hpl.clone().add(T.hpr).multiplyScalar(0.5), midR = rp.thigh_l.clone().add(rp.thigh_r).multiplyScalar(0.5);
    const pelvis = mid.add(rp.pelvis.clone().sub(midR).applyQuaternion(Dp)); pelvis.y += dy;
    const out = { pos: B.pelvis.parent.worldToLocal(pelvis.clone()), q: {} };
    const world = {}; for (const n of ORDER) world[n] = W[n].clone().multiply(rq[n]);
    for (const n of ORDER) { const p = B[n].parent.name; out.q[n] = (world[p] || rq[p]).clone().invert().multiply(world[n]); }
    return out;
  };
  const wear = (pose) => { B.pelvis.position.copy(pose.pos); for (const n of ORDER) B[n].quaternion.copy(pose.q[n]); root.updateMatrixWorld(true); };

  if (lift === undefined) {                                           // the lowest a foot goes is the floor
    let low = Infinity;
    for (let f = 0; f < N; f++) { wear(solve(f, 0)); low = Math.min(low, B.ball_l.getWorldPosition(V()).y, B.ball_r.getWorldPosition(V()).y); }
    lift = rp.ball_l.y - low;
  }
  const frames = [];
  stretch = !!H;
  for (let f = 0; f < N; f++) frames.push(solve(f, lift));
  if (H) {
    const a = rp.calf_l.distanceTo(rp.thigh_l), b = rp.foot_l.distanceTo(rp.calf_l), reach = 0.985 * (a + b);
    let lowAn = Infinity;
    for (let f = 0; f < N; f++) for (const s of 'lr') lowAn = Math.min(lowAn, at(f, 'an' + s).y);
    const up0 = rp.foot_l.y - lowAn;                                   // his ankle at rest stands this much higher than the capture's lowest
    const I = frames.map((pose, f) => {
      wear(pose);
      const o = { hip: B.pelvis.getWorldPosition(V()), th: {}, an: {}, fq: {}, knee: {} };
      for (const s of 'lr') {
        o.th[s] = B['thigh_' + s].getWorldPosition(V()); o.an[s] = at(f, 'an' + s).add(V(0, up0, 0));
        o.fq[s] = B['foot_' + s].getWorldQuaternion(Qn()); o.knee[s] = B['calf_' + s].getWorldPosition(V()).sub(o.th[s]);
      }
      return o;
    });
    // His feet (the user, 2026-11-20: "His feet are also weirdly bent upwards when walking around"). A foot was pointed the way the
    // walker's pointed; but the walker's ankle sits lower over his toes than this body's does in its shoes, so a foot flat on the
    // ground came out with its toes in the air. Now the walker's foot flat on the ground is this body's foot flat on the ground
    // (the same turn is taken off every picture), and no part of his sole goes under the ground: where it would, his ankle is raised.
    sk.pose(); root.updateMatrixWorld(true);
    const solePoints = (s) => {
      const A = rp['foot_' + s], pts = [], v = V();
      for (const m of actor.skinned) {
        const ids = new Set(['foot_' + s, 'ball_' + s].map((n) => m.skeleton.bones.findIndex((b) => b.name === n)).filter((i) => i >= 0));
        const si = m.geometry.attributes.skinIndex, wt = m.geometry.attributes.skinWeight;
        if (!ids.size || !si) continue;
        for (let i = 0; i < si.count; i++) {
          let w = 0;
          for (let k = 0; k < 4; k++) if (ids.has(si.getComponent(i, k))) w += wt.getComponent(i, k);
          if (w > 0.6) pts.push(m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).clone());
        }
      }
      if (pts.length < 8) return [V(0, -A.y, -0.05 * size), V(0, -A.y, 0.12 * size), V(0, -A.y, 0.2 * size)];   // (no shoe found: a heel, a ball and a toe under the ankle)
      const lowY = pts.reduce((t, q) => Math.min(t, q.y), Infinity);
      return pts.filter((q) => q.y < lowY + 0.02 * size).map((q) => q.sub(A));
    };
    actor.feet = {};
    for (const s of 'lr') {
      const sole = solePoints(s), flats = [];
      let lowS = Infinity;
      for (let f = 0; f < N; f++) lowS = Math.min(lowS, at(f, 'an' + s).y);
      for (let f = 0; f < N; f++) if (data.contact[s][f] && at(f, 'an' + s).y < lowS + 0.012 * size) flats.push(Math.asin(at(f, 'to' + s).sub(at(f, 'an' + s)).normalize().y));
      flats.sort((a, b) => a - b);
      const th = (flats.length ? flats[flats.length >> 1] : 0) - Math.asin(dir('foot_' + s, 'ball_' + s).y);
      I.forEach((o, f) => {
        const d = at(f, 'to' + s).sub(at(f, 'an' + s)).normalize();
        o.fq[s] = Qn().setFromAxisAngle(UP.clone().cross(d).normalize(), th).multiply(o.fq[s]);
        const rel = o.fq[s].clone().multiply(rq['foot_' + s].clone().invert());
        let low = Infinity;
        for (const q of sole) low = Math.min(low, q.clone().applyQuaternion(rel).y);
        o.an[s].y = Math.max(o.an[s].y - 0.004 * size, -low);
      });
      actor.feet[s] = { toesUp: +(th * 57.3).toFixed(1), sole: sole.length };
    }
    const my = I.reduce((t, o) => t + o.hip.y, 0) / N, mz = I.reduce((t, o) => t + o.hip.z, 0) / N;
    const move = (o) => V(0, (my + (o.hip.y - my) * H.bob) - o.hip.y, (mz + (o.hip.z - mz) * H.sway) - o.hip.z);
    let drop = 0;
    for (const o of I) for (const s of 'lr') {
      const t = o.th[s].clone().add(move(o)), h = Math.hypot(t.x - o.an[s].x, t.z - o.an[s].z);
      drop = Math.max(drop, t.y - (o.an[s].y + Math.sqrt(Math.max(0, reach * reach - h * h))));
    }
    drop += H.sink * size;
    const turnTo = (bone, from, to) => {
      const Wq = Qn().setFromUnitVectors(from.normalize(), to.normalize()).multiply(bone.getWorldQuaternion(Qn()));
      bone.quaternion.copy(bone.parent.getWorldQuaternion(Qn()).invert().multiply(Wq)); bone.updateWorldMatrix(false, true);
    };
    frames.forEach((pose, f) => {
      const o = I[f];
      wear(pose);
      const hip = o.hip.clone().add(move(o)); hip.y -= drop;
      B.pelvis.position.copy(B.pelvis.parent.worldToLocal(hip.clone())); root.updateMatrixWorld(true);
      for (const s of 'lr') {
        const th = B['thigh_' + s], ca = B['calf_' + s], ft = B['foot_' + s];
        const T0 = th.getWorldPosition(V()), d = o.an[s].clone().sub(T0), L = Math.min(d.length(), a + b - 1e-3), dn = d.clone().normalize();
        const pole = V(1, 0, -0.12 * SIDE[s]).addScaledVector(dn, -(dn.x - 0.12 * SIDE[s] * dn.z));   // his knees point the way he is going, a little out
        pole.normalize();
        const cosA = (a * a + L * L - b * b) / (2 * a * L), K = T0.clone().addScaledVector(dn, a * cosA).addScaledVector(pole, a * Math.sqrt(Math.max(0, 1 - cosA * cosA)));
        turnTo(th, ca.getWorldPosition(V()).sub(T0), K.clone().sub(T0));
        const C0 = ca.getWorldPosition(V());
        turnTo(ca, ft.getWorldPosition(V()).sub(C0), T0.clone().addScaledVector(dn, L).sub(C0));
        ft.quaternion.copy(ca.getWorldQuaternion(Qn()).invert().multiply(o.fq[s])); ft.updateWorldMatrix(false, true);
        for (const n of ['thigh_' + s, 'calf_' + s, 'foot_' + s]) pose.q[n] = B[n].quaternion.clone();
      }
      pose.pos = B.pelvis.position.clone();
    });
    data = { ...data, speed: data.speed * H.stride, nat: data.nat.map((v) => v * H.stride) };
    actor.heavy = { drop, reach, a, b };
  }
  if (data.loop) frames.push(frames[0]);
  const times = frames.map((_, i) => i / data.fps), tracks = [new THREE.VectorKeyframeTrack('pelvis.position', times, frames.flatMap((p) => p.pos.toArray()))];
  for (const n of ORDER) {
    const vals = []; let last = null;
    for (const p of frames) { const q = p.q[n].clone(); if (last && last.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); vals.push(q.x, q.y, q.z, q.w); last = q; }
    tracks.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', times, vals));
  }
  sk.pose();
  root.position.copy(was[0]); root.quaternion.copy(was[1]); actor.model.quaternion.copy(was[2]); root.updateMatrixWorld(true);
  const con = (s) => (data.loop ? [...data.contact[s], data.contact[s][0]] : data.contact[s]);
  return { lift, clip: new THREE.AnimationClip(data.name, -1, tracks),
    meta: { name: data.name, fps: data.fps, frames: frames.length, loop: data.loop, marks: data.marks || {}, real: true, source: data.source,
      play: { speed: data.speed, nat: data.loop ? [...data.nat, data.nat[0]] : data.nat }, contact: { l: con('l'), r: con('r') } } };
}
