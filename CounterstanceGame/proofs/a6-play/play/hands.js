// Proof A6: hands. The clips leave every finger at rest (flat and open), so the page shapes them. The sword hand closes round
// the handle: each finger turns joint by joint until it meets the handle, so the grip fits where the sword really sits. The free
// hand takes a shape for what she is doing, and closes into the same grip as it comes to the handle.
//
// Everything is worked out once, at rest, in the hand's own frame: +Y runs along the fingers, +Z is out of the palm, X runs
// across the knuckles (the thumb's side is +X on the right hand and -X on the left).
import * as THREE from 'three';

const FINGERS = ['index', 'middle', 'ring', 'pinky'];
const MAX = [1.45, 1.75, 1.2];                       // how far a finger's three joints may turn, radians
const REACH = 0.02;                                  // the handle's radius and half a finger's thickness
const SLIDE = 0.035;                                 // the sword sits this much further out of the hand than the model has it, so the guard clears the fingers
const TURN = 0.42;                                   // the model has the handle running 46 degrees off the fingers, so only one finger crosses it: the wrist turns
                                                     // this much toward the little finger and the sword keeps its line, so the handle lies across the palm
const LEFT_AT = -0.115;                              // the left hand's place on the handle, metres from the right palm toward the pommel
const N = 20;                                        // a shape: 4 fingers x 3 joints, 4 spreads, 4 for the thumb

// A shape: each finger's three joints (radians of curl), each finger's spread, and the thumb: across the palm, lifted out of the
// palm, then its two outer joints (below zero they tuck toward the palm, above zero they fold back down over a handle).
const shape = (curl, spread, thumb) => Float32Array.from([...curl.flat(), ...spread, ...thumb]);
export const SHAPES = {
  relax: shape([[0.22, 0.34, 0.20], [0.30, 0.42, 0.24], [0.38, 0.48, 0.28], [0.46, 0.54, 0.30]], [0.03, 0, -0.03, -0.07], [0.30, 0.15, -0.15, -0.20]),
  cup: shape([[0.55, 0.80, 0.42], [0.66, 0.90, 0.48], [0.74, 0.96, 0.52], [0.80, 1.00, 0.52]], [0, 0, 0, -0.03], [0.50, 0.30, -0.30, -0.35]),
  splay: shape([[0.04, 0.14, 0.08], [0.10, 0.20, 0.12], [0.14, 0.24, 0.14], [0.16, 0.26, 0.14]], [0.20, 0.04, -0.12, -0.26], [-0.20, -0.10, 0.05, 0.05]),
};

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const turn = (axis, a) => new THREE.Quaternion().setFromAxisAngle(axis, a);

class Hand {
  constructor(bones, side, sword) {
    this.hand = bones['hand_' + side];
    this.hand.updateWorldMatrix(true, true);
    const inv = this.hand.matrixWorld.clone().invert(), hq = this.hand.getWorldQuaternion(new THREE.Quaternion()).invert();
    const at = (b) => b.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
    const frame = (b) => hq.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion()));
    const chain = (name, axisOf) => {
      const js = [1, 2, 3].map((i) => bones[`${name}_0${i}_${side}`]);
      const P = js.map(at), axis = axisOf(P);
      return js.map((b, i) => ({ bone: b, q0: b.quaternion.clone(), p: b.position.clone(), Qr: frame(b), axis,
        tip: i === 2 ? P[2].clone().sub(P[1]).multiplyScalar(0.85).applyQuaternion(frame(b).invert()) : null }));
    };
    this.s = Math.sign(at(bones['thumb_01_' + side]).x) || 1;          // which side the thumb is on
    this.fingers = FINGERS.map((f) => chain(f, (P) => P[2].clone().sub(P[0]).normalize().cross(Z).normalize()));
    this.thumb = chain('thumb', (P) => Z.clone().cross(P[2].clone().sub(P[0]).normalize()).normalize());
    this.cur = Float32Array.from(SHAPES.relax);
    // Where the handle runs through this hand when it holds the sword: measured on the right hand, mirrored for the left.
    const u = new THREE.Vector3(0, 0, -1).applyQuaternion(sword.quaternion).normalize(), o = sword.position.clone();
    if (side === 'l') { o.x = -o.x; u.x = -u.x; }
    this.wrist = turn(Z, this.s * TURN);
    this.palm = o; this.along = u.applyQuaternion(this.wrist.clone().invert());
    this.was = null; this.turned = 0;
    this.grip = this.close(o.clone().addScaledVector(u, SLIDE - 0.2), o.clone().addScaledVector(u, SLIDE + 0.03));   // from the pommel to the guard
  }

  // Where a finger's joints and tip are, in the hand's frame, for given angles.
  reachOf(chain, a, first = null) {
    const G = new THREE.Quaternion(), P = new THREE.Vector3(), out = [];
    chain.forEach((j, i) => {
      P.add(j.p.clone().applyQuaternion(G));
      G.multiply(this.local(j, i === 0 && first ? first.clone().multiply(turn(j.axis, a[i])) : turn(j.axis, a[i])));
      out.push(P.clone());
    });
    out.push(P.clone().add(chain[2].tip.clone().applyQuaternion(G)));
    return out;
  }
  thumbBase(across, lift) { return turn(Y, -this.s * across).multiply(turn(X, lift)); }
  local(j, D) { return j.q0.clone().multiply(j.Qr.clone().invert()).multiply(D).multiply(j.Qr); }   // a turn in the hand's frame, as the joint's own

  // The grip: each finger turns, joint by joint from the knuckle, until some part of it meets the handle (or it can turn no more).
  close(a, b) {
    const seg = new THREE.Line3(a, b), c = new THREE.Vector3();
    const touches = (pts, from) => {
      for (let i = from; i < 3; i++) for (let k = 0.35; k <= 1.001; k += 0.13) {
        const p = pts[i].clone().lerp(pts[i + 1], k);
        if (seg.closestPointToPoint(p, true, c).distanceTo(p) < REACH) return true;
      }
      return false;
    };
    const curl = this.fingers.map((chain) => {
      const ang = [0, 0, 0];
      for (let j = 0; j < 3; j++) while (ang[j] < MAX[j] && !touches(this.reachOf(chain, ang), j)) ang[j] += 0.02;
      ang[2] = Math.max(ang[2], 0.4);                                 // a fingertip never stays straight on a closed hand
      return ang;
    });
    return shape(curl, [0, 0, 0, 0], this.thumbOver(curl, seg));
  }

  // The thumb in the grip: laid over the first finger, clear of the handle and of the fingers. Found by trying small changes.
  thumbOver(curl, seg) {
    const idx = this.reachOf(this.fingers[0], curl[0]), mid = this.reachOf(this.fingers[1], curl[1]);
    const lines = [0, 1, 2].flatMap((i) => [new THREE.Line3(idx[i], idx[i + 1]), new THREE.Line3(mid[i], mid[i + 1])]);
    const c = new THREE.Vector3(), on = idx[1].clone().lerp(idx[2], 0.6);
    const goal = on.clone().add(on.clone().sub(seg.closestPointToPoint(on, false, c)).normalize().multiplyScalar(0.017));
    const LIM = [[-0.3, 1.2], [-0.2, 1.3], [-0.5, 1.2], [-0.5, 1.2]];
    const cost = (t) => {
      const P = this.reachOf(this.thumb, [0, t[2], t[3]], this.thumbBase(t[0], t[1]));
      let e = P[3].distanceTo(goal) + 0.004 * (t[2] * t[2] + t[3] * t[3]);
      for (let i = 0; i < 3; i++) for (let k = 0.3; k <= 1.001; k += 0.175) {
        const p = P[i].clone().lerp(P[i + 1], k);
        e += 3 * Math.max(0, REACH - seg.closestPointToPoint(p, true, c).distanceTo(p));
        for (const l of lines) e += 3 * Math.max(0, 0.016 - l.closestPointToPoint(p, true, c).distanceTo(p));
      }
      return e;
    };
    let seed = 7, best = [0.4, 0.9, 0.5, 0.5], eb = cost(best);
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let n = 0; n < 900; n++) {
      const t = best.slice(), i = Math.floor(rnd() * 4), step = 0.5 * (1 - n / 900) + 0.03;
      t[i] = Math.max(LIM[i][0], Math.min(LIM[i][1], t[i] + (rnd() - 0.5) * step));
      const e = cost(t);
      if (e < eb) { best = t; eb = e; }
    }
    this.thumbMiss = eb;
    return best;
  }

  // The wrist's turn: put on after the clip has posed the hand, taken off before the next pose (the player only rewrites a bone
  // when the clip moves it, so a turn left on would build up).
  undo() { if (this.was) { this.hand.quaternion.copy(this.was); this.was = null; } }
  turnWrist(w) {
    this.turned = w;
    if (w < 1e-3) return;
    this.was = this.hand.quaternion.clone();
    this.hand.quaternion.multiply(turn(Z, this.s * TURN * w));
  }

  // Ease toward a shape and write the fingers.
  set(target, k) {
    const c = this.cur;
    for (let i = 0; i < N; i++) c[i] += (target[i] - c[i]) * k;
    this.fingers.forEach((chain, f) => chain.forEach((j, i) => {
      const D = i === 0 ? turn(Z, -this.s * c[12 + f]).multiply(turn(j.axis, c[f * 3])) : turn(j.axis, c[f * 3 + i]);
      j.bone.quaternion.copy(this.local(j, D));
    }));
    this.thumb.forEach((j, i) => {
      const D = i === 0 ? this.thumbBase(c[16], c[17]) : turn(j.axis, c[17 + i]);
      j.bone.quaternion.copy(this.local(j, D));
    });
  }
}

export class Hands {
  constructor(actor) {
    this.actor = actor;
    this.sword = actor.model.getObjectByName('sword');
    actor.model.updateMatrixWorld(true);
    this.r = new Hand(actor.bones, 'r', this.sword);
    this.l = new Hand(actor.bones, 'l', this.sword);
    this.sword.quaternion.premultiply(this.r.wrist.clone().invert());     // the sword, seated again in the turned hand: same line through the same palm
    this.sword.position.copy(this.r.palm).addScaledVector(this.r.along, SLIDE);
    this.onHandle = 0;                                                // how far the left hand has closed on the handle, 0 to 1
    this.mix = new Float32Array(N);
    this.a = new THREE.Vector3(); this.b = new THREE.Vector3();
    this.saved = [];
  }

  // The left hand, put on the handle. The clips bring it near (they were made to, but the two hands' shapes collide in the
  // solver and it stops 4 to 20 cm short), so the page finishes the reach: the hand is turned the least it needs to lie along
  // the handle, set on its place, and the arm's two bones are bent and swung to carry it there. w: how much of the way.
  reach(w) {
    const B = this.actor.bones, up = B.upperarm_l, lo = B.lowerarm_l, hand = this.l.hand, V = () => new THREE.Vector3(), Qn = () => new THREE.Quaternion();
    const col = B.clavicle_l;
    this.saved = [col, up, lo, hand].map((b) => [b, b.quaternion.clone()]);
    const world = (bone, R) => { const P = bone.parent.getWorldQuaternion(Qn()); bone.quaternion.premultiply(P.clone().invert().multiply(R).multiply(P)); };
    const S = up.getWorldPosition(V()), E = lo.getWorldPosition(V()), H = hand.getWorldPosition(V()), Q0 = hand.getWorldQuaternion(Qn());
    const line = this.r.along.clone().transformDirection(this.r.hand.matrixWorld);
    const Q = Qn().setFromUnitVectors(this.l.along.clone().applyQuaternion(Q0).normalize(), line).multiply(Q0);
    // The hand may sit anywhere round the handle: take the side its wrist is already on, so the arm has least to do.
    const p0 = this.l.palm.clone().applyQuaternion(Q).negate(), want = H.clone().sub(this.a);
    p0.addScaledVector(line, -p0.dot(line)); want.addScaledVector(line, -want.dot(line));
    if (p0.lengthSq() > 1e-8 && want.lengthSq() > 1e-8) Q.premultiply(Qn().setFromAxisAngle(line, Math.atan2(line.dot(p0.clone().cross(want)), p0.dot(want))));
    const to = H.clone().lerp(this.a.clone().sub(this.l.palm.clone().applyQuaternion(Q)), w);      // where the wrist goes
    const a = S.distanceTo(E), b = E.distanceTo(H), far = S.distanceTo(to) - (a + b) * 0.98;
    if (far > 0) {                                                     // out of the arm's reach: the shoulder comes forward to help, as a shoulder does
      const C = col.getWorldPosition(V()), cs = S.clone().sub(C), ct = to.clone().sub(C).normalize(), len = cs.length();
      const swing = Qn().setFromUnitVectors(cs.normalize(), ct), ang = 2 * Math.acos(Math.min(1, Math.abs(swing.w)));
      if (ang > 1e-4) world(col, Qn().slerp(swing, Math.min(1, Math.min(0.5, 1.4 * far / len) / ang)));
      up.getWorldPosition(S); lo.getWorldPosition(E); hand.getWorldPosition(H);
    }
    const d = Math.max(Math.abs(a - b) + 1e-3, Math.min((a + b) * 0.999, S.distanceTo(to)));
    const es = S.clone().sub(E).normalize(), eh = H.clone().sub(E).normalize(), n = es.clone().cross(eh);
    if (n.lengthSq() > 1e-8) world(lo, Qn().setFromAxisAngle(n.normalize(), Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - d * d) / (2 * a * b)))) - es.angleTo(eh)));
    world(up, Qn().setFromUnitVectors(hand.getWorldPosition(V()).sub(S).normalize(), to.clone().sub(S).normalize()));
    hand.quaternion.copy(lo.getWorldQuaternion(Qn()).invert().multiply(Q0.slerp(Q, w)));
    this.short = hand.getWorldPosition(V()).distanceTo(to);            // what the arm could not reach
  }
  // left: the free hand's shape by name. right: null for the grip, or a shape's name when the sword has left the hand.
  undo() { this.r.undo(); this.l.undo(); for (const [b, q] of this.saved) b.quaternion.copy(q); this.saved = []; }
  update(dt, left = 'relax', right = null) {
    const k = Math.min(1, 16 * dt), held = !right && this.sword.parent === this.r.hand;
    this.r.turnWrist(1);
    this.r.set(held ? this.r.grip : SHAPES[right || 'relax'], k);
    let w = 0;
    if (held) {                                                       // the left hand closes as its palm comes to its place on the handle
      this.r.hand.updateWorldMatrix(true, false); this.l.hand.updateWorldMatrix(true, false);
      this.a.copy(this.r.palm).addScaledVector(this.r.along, LEFT_AT).applyMatrix4(this.r.hand.matrixWorld);
      this.b.copy(this.l.palm).applyMatrix4(this.l.hand.matrixWorld);
      this.gap = this.a.distanceTo(this.b);
      w = Math.max(0, Math.min(1, (0.36 - this.gap) / 0.13));
      w = w * w * (3 - 2 * w);
    }
    w = this.onHandle += (w - this.onHandle) * Math.min(1, (w > this.onHandle ? 30 : 9) * dt);   // quick to take hold, slower to let go
    if (held && w > 1e-3) this.reach(w);
    const free = SHAPES[left] || SHAPES.relax, g = this.l.grip;
    for (let i = 0; i < N; i++) this.mix[i] = free[i] + (g[i] - free[i]) * w;
    this.l.set(this.mix, k);
  }
}
