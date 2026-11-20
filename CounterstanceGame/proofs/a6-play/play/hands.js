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
// Her chest, as far as her arms are concerned: balls that ride on the spine. [bone, where from that bone's place at rest, radius]
// Measured off the model: the front of her chest is 19 to 20 cm in front of her spine at its fullest, the belly 15 to 17.
const CHEST = [['spine_03', [0.055, 0.015, 0.09], 0.095], ['spine_03', [-0.045, 0.015, 0.09], 0.095], ['spine_02', [0.006, -0.015, 0.05], 0.1], ['spine_01', [0.007, -0.01, 0.03], 0.1]];
const ARM = [0.05, 0.038];                           // half the thickness of her upper arm in its rolled sleeve, and of her forearm
const GIVE = 0.012;                                  // cloth and flesh give this much: an arm may lie that deep on her chest
const SOFT = 0.018;                                  // an elbow is only swung for an arm deeper than this, and only until it is no deeper (so nothing moves at a stand)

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
const V = () => new THREE.Vector3(), Qn = () => new THREE.Quaternion();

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
    this.blade0 = u.clone();                                          // the way the blade points in this hand as the model seats it (realclip.js aims it)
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
    const sk = actor.skinned[0].skeleton;
    this.chest = CHEST.map(([name, at, r]) => {
      const inv = sk.boneInverses[sk.bones.findIndex((b) => b.name === name)];
      return { bone: actor.bones[name], at: new THREE.Vector3().setFromMatrixPosition(inv.clone().invert()).add(new THREE.Vector3(...at)).applyMatrix4(inv), r };
    });
    this.swivel = { l: 0, r: 0 };                                     // how far each elbow is swung round, radians
    this.twist = 0;                                                   // how far her chest is turned into a two-handed hold, radians
  }

  keep(b) { if (!this.saved.some(([x]) => x === b)) this.saved.push([b, b.quaternion.clone()]); }   // a bone as it was, to put back before the next pose
  world(bone, R) { const P = bone.parent.getWorldQuaternion(Qn()); bone.quaternion.premultiply(P.clone().invert().multiply(R).multiply(P)); }   // turn a bone by a turn given in the world
  balls() { return this.chest.map((b) => [b.at.clone().applyMatrix4(b.bone.matrixWorld), b.r]); }
  // How deep an arm is in her chest: shoulder, elbow, wrist. The shoulder's end is joined to the chest and the wrist is where it
  // has to be, so it is the stretch between that is measured.
  deep(balls, S, e, H) {
    const a = S.clone().lerp(e, 0.5), b = e.clone().lerp(H, 0.75), seg = new THREE.Line3(), c = V();
    let worst = -1;
    for (const [at, r] of balls) {
      worst = Math.max(worst, r + ARM[0] - seg.set(a, e).closestPointToPoint(at, true, c).distanceTo(at));
      worst = Math.max(worst, r + ARM[1] - seg.set(e, b).closestPointToPoint(at, true, c).distanceTo(at));
    }
    return worst;
  }
  // The same, at the best place the elbow could be for a wrist at T (elbows do not go above the shoulder).
  least(balls, S, T, a, b, up) {
    const n = T.clone().sub(S), d = Math.max(Math.abs(a - b) + 1e-3, Math.min(n.length(), (a + b) * 0.999));
    n.normalize();
    const x = (a * a - b * b + d * d) / (2 * d), rho = Math.sqrt(Math.max(0, a * a - x * x));
    const u = (Math.abs(n.dot(up)) > 0.95 ? new THREE.Vector3(1, 0, 0) : up).clone().cross(n).normalize(), v = n.clone().cross(u);
    const c = S.clone().addScaledVector(n, x), H = S.clone().addScaledVector(n, d);
    let best = Infinity;
    for (let i = 0; i < 12; i++) {
      const e = c.clone().addScaledVector(u, rho * Math.cos(i * Math.PI / 6)).addScaledVector(v, rho * Math.sin(i * Math.PI / 6));
      if (e.clone().sub(S).dot(up) < 0.04) best = Math.min(best, this.deep(balls, S, e, H));
    }
    return best;
  }

  // An arm kept out of her chest. The wrist stays where it is and the hand keeps facing the way it faces; only the elbow swings
  // round the line from shoulder to wrist, the least it needs to for the upper arm and the forearm to clear her chest.
  clear(side, dt) {
    const B = this.actor.bones, up = B['upperarm_' + side], lo = B['lowerarm_' + side], hand = B['hand_' + side];
    const S = up.getWorldPosition(V()), e0 = lo.getWorldPosition(V()).sub(S), H = hand.getWorldPosition(V()), n = H.clone().sub(S);
    if (n.lengthSq() < 1e-6) return;
    n.normalize();
    const balls = this.balls(), B0 = this.actor.bones, high = B0.neck_01.getWorldPosition(V()).sub(B0.spine_02.getWorldPosition(V())).normalize();
    const into = (phi) => {                                           // how deep, with the elbow swung this far (an elbow lifted above the shoulder counts as no answer)
      const e = e0.clone().applyAxisAngle(n, phi), lift = e.dot(high) - 0.04;
      return Math.max(this.deep(balls, S, S.clone().add(e), H), phi !== 0 && lift > 0 ? SOFT + 0.01 + lift : -1);
    };
    let want = 0, least = into(0);
    if (least > SOFT) {
      search: for (let a = 0.08; a <= 2.6; a += 0.08) for (const sg of this.swivel[side] < 0 ? [-1, 1] : [1, -1]) {
        const d = into(sg * a);
        if (d <= SOFT) {                                              // clear: find where between this and the last try it came clear
          let x = sg * (a - 0.08), y = sg * a;
          for (let i = 0; i < 5; i++) { const m = (x + y) / 2; if (into(m) <= SOFT) y = m; else x = m; }
          want = y; break search;
        }
        if (d + 0.03 * a < least) { least = d + 0.03 * a; want = sg * a; }   // nothing clears: the least bad, not far round
      }
    }
    const phi = this.swivel[side] += (want - this.swivel[side]) * (into(this.swivel[side]) > 0.045 ? 1 : Math.min(1, 24 * dt));   // eased, so an elbow does not twitch; but an arm found deep in her chest (a pose that has just jumped) is swung clear at once
    if (Math.abs(phi) < 1e-3) return;
    const hq = hand.getWorldQuaternion(Qn());
    this.keep(up); if (side === 'l' || !this.r.was) this.keep(hand);
    this.world(up, Qn().setFromAxisAngle(n, phi));
    hand.quaternion.copy(lo.getWorldQuaternion(Qn()).invert().multiply(hq));
  }

  // An arm's wrist carried to a place, the hand left facing a given way: the two bones are bent and swung, and when the place is
  // out of the arm's reach the shoulder comes forward to help, as a shoulder does. Gives back what it could not reach.
  carry(side, to, Qw) {
    const B = this.actor.bones, col = B['clavicle_' + side], up = B['upperarm_' + side], lo = B['lowerarm_' + side], hand = B['hand_' + side];
    this.keep(col); this.keep(up); this.keep(lo); if (side === 'l' || !this.r.was) this.keep(hand);
    const S = up.getWorldPosition(V()), E = lo.getWorldPosition(V()), H = hand.getWorldPosition(V());
    const a = S.distanceTo(E), b = E.distanceTo(H), far = S.distanceTo(to) - Math.max((a + b) * 0.98, S.distanceTo(H));   // further than the arm already is, and than it can go
    if (far > 0) {
      const C = col.getWorldPosition(V()), cs = S.clone().sub(C), ct = to.clone().sub(C).normalize(), len = cs.length();
      const swing = Qn().setFromUnitVectors(cs.normalize(), ct), ang = 2 * Math.acos(Math.min(1, Math.abs(swing.w)));
      if (ang > 1e-4) this.world(col, Qn().slerp(swing, Math.min(1, Math.min(0.5, 1.4 * far / len) / ang)));
      up.getWorldPosition(S); lo.getWorldPosition(E); hand.getWorldPosition(H);
    }
    const d = Math.max(Math.abs(a - b) + 1e-3, Math.min((a + b) * 0.999, S.distanceTo(to)));
    const es = S.clone().sub(E).normalize(), eh = H.clone().sub(E).normalize(), n = es.clone().cross(eh);
    if (n.lengthSq() > 1e-8) this.world(lo, Qn().setFromAxisAngle(n.normalize(), Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - d * d) / (2 * a * b)))) - es.angleTo(eh)));
    this.world(up, Qn().setFromUnitVectors(hand.getWorldPosition(V()).sub(S).normalize(), to.clone().sub(S).normalize()));
    hand.quaternion.copy(lo.getWorldQuaternion(Qn()).invert().multiply(Qw));
    return hand.getWorldPosition(V()).distanceTo(to);
  }

  // Where the left hand goes to hold the handle: turned the least it needs to lie along it, on the side of the handle its wrist
  // is already on, so the arm has least to do.
  // Where the left palm belongs and the line its handle runs along, in the world: on the sword's handle below the right hand,
  // or on a grip of its own when one is given (handle: { on: an object, at and line in that object's frame }).
  place() {
    if (this.handle) {
      const o = this.handle.on;
      o.updateWorldMatrix(true, false);
      return [this.a.copy(this.handle.at).applyMatrix4(o.matrixWorld), this.handle.line.clone().transformDirection(o.matrixWorld)];
    }
    this.r.hand.updateWorldMatrix(true, false);
    return [this.a.copy(this.r.palm).addScaledVector(this.r.along, LEFT_AT).applyMatrix4(this.r.hand.matrixWorld), this.r.along.clone().transformDirection(this.r.hand.matrixWorld)];
  }
  goal() {
    const hand = this.l.hand, H = hand.getWorldPosition(V()), Q0 = hand.getWorldQuaternion(Qn());
    const line = this.place()[1];
    const Q = Qn().setFromUnitVectors(this.l.along.clone().applyQuaternion(Q0).normalize(), line).multiply(Q0);
    const p0 = this.l.palm.clone().applyQuaternion(Q).negate(), want = H.clone().sub(this.a);
    p0.addScaledVector(line, -p0.dot(line)); want.addScaledVector(line, -want.dot(line));
    if (p0.lengthSq() > 1e-8 && want.lengthSq() > 1e-8) Q.premultiply(Qn().setFromAxisAngle(line, Math.atan2(line.dot(p0.clone().cross(want)), p0.dot(want))));
    return { H, Q0, Q, to: this.a.clone().sub(this.l.palm.clone().applyQuaternion(Q)) };
  }

  // Her shoulders turn into a two-handed hold. The clips leave her chest square while the left hand has to come 15 to 20 cm
  // across her body to the handle, and an arm that long can only get there through her chest. So her chest turns toward the
  // handle, the least that lets the left arm come round the front of her; her sword arm is set again so the sword stays exactly
  // where the clip put it, and her neck turns back so her head stays where it was looking.
  // fit: how far her chest would have to turn for the hold, and whether the hold can be had at all (1) or not (0): where even
  // the most she can turn leaves the arm in her chest, the left hand lets go and the cut is finished with one hand.
  fit() {
    const B = this.actor.bones, O = B.spine_02.getWorldPosition(V()), axis = B.neck_01.getWorldPosition(V()).sub(O).normalize();
    const Sl = B.upperarm_l.getWorldPosition(V()), El = B.lowerarm_l.getWorldPosition(V()), a = Sl.distanceTo(El), b = El.distanceTo(this.l.hand.getWorldPosition(V()));
    const Sr = B.upperarm_r.getWorldPosition(V()), Er = B.lowerarm_r.getWorldPosition(V()), Pr = this.r.hand.getWorldPosition(V()), armR = Sr.distanceTo(Er) + Er.distanceTo(Pr);
    const T = this.goal().to, balls = this.balls();
    const seen = (p, th) => p.clone().sub(O).applyAxisAngle(axis, -th).add(O);   // her chest turned by th is the same as the place turned back by th, seen from her chest
    const cost = (th) => (Sr.distanceTo(seen(Pr, th)) > armR * 0.985 + 0.03 ? 9 : this.least(balls, Sl, seen(T, th), a, b, axis));   // 9: the sword arm could not hold the sword where it is
    const sg = Sl.distanceTo(seen(T, 0.1)) < Sl.distanceTo(seen(T, -0.1)) ? 1 : -1;   // only the way that brings the left shoulder toward the handle
    let th = 0, least = cost(0);
    if (least > GIVE) for (let m = 0.04; m <= 0.57; m += 0.04) {
      const d = cost(sg * m);
      if (d <= GIVE) {
        let x = sg * (m - 0.04), y = sg * m;
        for (let k = 0; k < 4; k++) { const h = (x + y) / 2; if (cost(h) <= GIVE) y = h; else x = h; }
        th = y; least = GIVE; break;
      }
      if (d < least) { least = d; th = sg * m; }
    }
    const t = Math.max(0, Math.min(1, (least - GIVE) / 0.02));
    return { th, can: 1 - t * t * (3 - 2 * t) };
  }
  square(want, dt) {
    const B = this.actor.bones, th = this.twist += (want - this.twist) * Math.min(1, 14 * dt);
    if (Math.abs(th) < 1e-3) return;
    const axis = B.neck_01.getWorldPosition(V()).sub(B.spine_02.getWorldPosition(V())).normalize();
    const Pr = this.r.hand.getWorldPosition(V()), Qr = this.r.hand.getWorldQuaternion(Qn());
    for (const [name, k] of [['spine_02', 0.5], ['spine_03', 0.5], ['neck_01', -1]]) { this.keep(B[name]); this.world(B[name], Qn().setFromAxisAngle(axis, th * k)); }
    this.pulled = this.carry('r', Pr, Qr);                             // how far the sword hand was moved by it (it should not be)
  }

  // The left hand, put on the handle. The clips bring it near (they were made to, but the two hands' shapes collide in the
  // solver and it stops 4 to 20 cm short), so the page finishes the reach. w: how much of the way.
  reach(w) {
    const g = this.goal();
    this.short = this.carry('l', g.H.clone().lerp(g.to, w), g.Q0.slerp(g.Q, w));   // what the arm could not reach
  }
  // left: the free hand's shape by name. right: null for the grip, or a shape's name when the sword has left the hand.
  undo() { this.r.undo(); this.l.undo(); for (const [b, q] of this.saved) b.quaternion.copy(q); this.saved = []; }
  update(dt, left = 'relax', right = null) {
    const k = Math.min(1, 16 * dt), held = !right && this.sword.parent === this.r.hand;
    this.r.turnWrist(1);
    if (this.after) this.after();                                     // what he holds may have a part of its own to play, once his wrist is where it will be (a gun's body, turned about its grip)
    this.r.set(held ? this.r.grip : SHAPES[right || 'relax'], k);
    let w = 0, th = 0; this.can = 1;
    if (held && !this.oneHand) {                                      // the left hand closes as its palm comes to its place on the handle (never while she runs: oneHand)
      this.l.hand.updateWorldMatrix(true, false);
      this.place();
      this.b.copy(this.l.palm).applyMatrix4(this.l.hand.matrixWorld);
      this.gap = this.a.distanceTo(this.b);
      w = Math.max(0, Math.min(1, ((this.near ?? 0.36) - this.gap) / 0.13));
      w = w * w * (3 - 2 * w);
      if (w > 1e-3 && !this.plain) { const f = this.fit(); th = f.th; w *= f.can; this.can = f.can; }   // plain: a body whose chest was not measured (the fit is for hers): the hand is simply carried there
    }
    w = this.onHandle += (w - this.onHandle) * Math.min(1, (w > this.onHandle ? (this.take ?? 30) : this.can < 0.5 ? 26 : 9) * dt);   // quick to take hold, slower to let go, quick again when the hold cannot be had
    this.square(th * w, dt);
    if (held && w > 1e-3) this.reach(w);
    const free = SHAPES[left] || SHAPES.relax, g = this.l.grip;
    for (let i = 0; i < N; i++) this.mix[i] = free[i] + (g[i] - free[i]) * w;
    this.l.set(this.mix, k);
    this.clear('r', dt); this.clear('l', dt);
  }
}
