// Proof A6: life in her body. A clip plays the same every time, and standing she was one frozen pose. This lays small moving
// things over whatever clip is playing, none of them the same twice:
//   breath (deeper and quicker after she has run or fought, easing back over some seconds);
//   standing: a slow drift of the chest, the head and the sword;
//   her head turns to the man she is fighting, or into a turn when there is no one, and stays more level than her leaning body;
//   the run: the sword arm swings with her stride (the clip holds it nearly still), and every footfall draws a little
//     difference in how far the chest turns, the shoulders dip, the free arm swings and the head nods;
//   the sword has weight: the blade trails the hand and swings past when the hand stops.
// All of it is put on after the clip has posed her and taken off before the next pose (the player only rewrites a bone when
// the clip moves it, so anything left on would build up).
import * as THREE from 'three';

const Q = () => new THREE.Quaternion(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const wave = (t, a, b, c) => (Math.sin(t * a) + Math.sin(t * b + 1.7) + Math.sin(t * c + 4.1)) / 3;   // a slow wander that does not repeat for minutes
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export class Life {
  constructor(actor, hands) {
    this.B = actor.bones; this.hands = hands; this.sword = hands.sword;
    this.swordAt = this.sword.position.clone(); this.swordTurn = this.sword.quaternion.clone();
    this.saved = new Map();
    this.t = Math.random() * 100; this.breath = 0; this.spent = 0;       // spent: how hard she has been working, 0 to 1
    this.wStand = 1; this.wRun = 0; this.wFree = 1;
    this.look = 0; this.lookV = 0; this.yawWas = null;
    this.vary = { twist: 0, dip: 0, arm: 0, nod: 0 }; this.varyTo = { twist: 0, dip: 0, arm: 0, nod: 0 };
    this.blade = null; this.bladeV = V(); this.bladeWas = null;
  }
  undo() { for (const [b, q] of this.saved) b.quaternion.copy(q); this.saved.clear(); }
  turn(name, axis, angle) {                                           // turn a bone about an axis given in the world
    if (Math.abs(angle) < 1e-5) return;
    const b = this.B[name];
    if (!this.saved.has(b)) this.saved.set(b, b.quaternion.clone());
    const P = b.parent.getWorldQuaternion(Q());
    b.quaternion.premultiply(P.clone().invert().multiply(Q().setFromAxisAngle(axis, angle)).multiply(P));
  }
  onStep() { const r = () => Math.random() * 2 - 1; this.varyTo = { twist: 0.07 * r(), dip: 0.045 * r(), arm: 0.11 * r(), nod: 0.03 * r() }; }

  // s: { state, yaw, speed (0 to 1 of her run), pitch, roll (her lean), watch (a point in the world, or null) }
  body(dt, s) {
    const f = V(Math.cos(s.yaw), 0, -Math.sin(s.yaw)), r = V(Math.sin(s.yaw), 0, Math.cos(s.yaw));
    const ease = (k) => Math.min(1, k * dt), busy = s.state === 'slash1' || s.state === 'slash2' || s.state === 'kill';
    this.t += dt;
    this.wStand += ((s.state === 'idle' ? 1 : 0) - this.wStand) * ease(4);
    this.wRun += ((s.state === 'run' ? 1 : 0) - this.wRun) * ease(8);
    this.wFree += ((busy || s.state === 'backstep' ? 0 : 1) - this.wFree) * ease(busy ? 14 : 5);
    const work = busy ? 1 : s.speed;
    this.spent += (work - this.spent) * ease(work > this.spent ? 0.45 : 0.13);

    // Breath: the chest lifts and the shoulders rise; the neck gives it back so the head stays where it was.
    this.breath += dt * 2 * Math.PI * (0.24 + 0.42 * this.spent);
    const b = Math.sin(this.breath) * (1 + 0.6 * this.spent) * (0.35 + 0.65 * this.wStand + 0.25 * this.wRun);
    this.turn('spine_02', r, 0.011 * b); this.turn('spine_03', r, 0.017 * b);
    this.turn('clavicle_l', f, 0.016 * b); this.turn('clavicle_r', f, -0.016 * b);
    this.turn('upperarm_l', f, -0.013 * b); this.turn('upperarm_r', f, 0.013 * b);   // the arms hang as they were: the sword does not bob with each breath
    this.turn('upperarm_l', r, -0.02 * b); this.turn('upperarm_r', r, -0.02 * b);
    this.turn('neck_01', r, -0.02 * b);

    // Standing: nothing holds perfectly still.
    if (this.wStand > 0.01) {
      const w = this.wStand, t = this.t;
      this.turn('spine_02', f, 0.016 * w * wave(t, 0.41, 0.67, 0.23)); this.turn('spine_02', UP, 0.022 * w * wave(t, 0.31, 0.53, 0.19));
      this.turn('head', r, 0.03 * w * wave(t, 0.37, 0.61, 0.29)); this.turn('head', f, 0.02 * w * wave(t, 0.27, 0.49, 0.71));
      this.turn('lowerarm_r', r, 0.03 * w * wave(t, 0.47, 0.79, 0.33)); this.turn('upperarm_l', f, 0.02 * w * wave(t, 0.35, 0.59, 0.21));
    }

    // The run: the sword arm swings against the legs, and no two steps are quite alike.
    for (const k in this.vary) this.vary[k] += (this.varyTo[k] - this.vary[k]) * ease(10);
    if (this.wRun > 0.01) {
      const w = this.wRun, L = this.B.foot_l.getWorldPosition(V()), R = this.B.foot_r.getWorldPosition(V());
      const stride = clamp(L.sub(R).dot(f) / 0.8, -1, 1);                // +1: left foot forward, so the right arm goes forward
      const sw = s.armSwing ?? 1;                                       // a clip from a real capture swings the sword arm itself
      this.turn('upperarm_r', r, 0.17 * stride * w * sw); this.turn('lowerarm_r', r, 0.12 * stride * w * sw);
      this.turn('spine_03', UP, (this.vary.twist + 0.03 * wave(this.t, 0.9, 1.7, 0.5)) * w);
      this.turn('spine_02', f, this.vary.dip * w);
      this.turn('upperarm_l', r, this.vary.arm * w);
      this.turn('head', r, this.vary.nod * w);
    }

    // Her head: to him, or into the turn; and more level than the body under it.
    const rate = this.yawWas === null ? 0 : Math.atan2(Math.sin(s.yaw - this.yawWas), Math.cos(s.yaw - this.yawWas)) / Math.max(dt, 1e-3);
    this.yawWas = s.yaw;
    let want = clamp(rate * 0.1, -0.4, 0.4);
    if (s.watch) {
      const head = this.B.head.getWorldPosition(V()), to = s.watch.clone().sub(head);
      if (to.length() < 14) want = clamp(Math.atan2(-to.dot(r), to.dot(f)), -1.15, 1.15) * 0.8;
    }
    want *= this.wFree;
    this.lookV += (81 * (want - this.look) - 15 * this.lookV) * dt; this.look += this.lookV * dt;
    this.turn('spine_03', UP, 0.15 * this.look); this.turn('neck_01', UP, 0.35 * this.look); this.turn('head', UP, 0.5 * this.look);
    this.turn('head', f, -0.5 * s.roll * this.wFree); this.turn('head', r, 0.45 * s.pitch * this.wFree);
  }

  // After the hands are set: the blade trails and settles. It turns about the palm, so the grip stays shut on the handle.
  blade_(dt, s) {
    const hand = this.hands.r.hand, sword = this.sword;
    sword.position.copy(this.swordAt); sword.quaternion.copy(this.swordTurn);
    if (sword.parent !== hand) return;
    const hq = hand.getWorldQuaternion(Q()), now = V(0, 0, -1).applyQuaternion(hq.clone().multiply(this.swordTurn));
    if (!this.blade || dt <= 0 || dt > 0.2) { this.blade = now.clone(); this.bladeV.set(0, 0, 0); this.bladeWas = now.clone(); return; }
    const vNow = now.clone().sub(this.bladeWas).divideScalar(dt), n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 1; i <= n; i++) {
      const at = this.bladeWas.clone().lerp(now, i / n);
      this.bladeV.addScaledVector(at.sub(this.blade), 15 * 15 * h).addScaledVector(vNow.clone().sub(this.bladeV), 2 * 0.38 * 15 * h);
      this.blade.addScaledVector(this.bladeV, h);
    }
    this.blade.normalize(); this.bladeWas.copy(now);
    const lag = Q().setFromUnitVectors(now, this.blade), ang = 2 * Math.acos(Math.min(1, Math.abs(lag.w))), most = 0.22 * this.wFree;
    if (ang < 1e-4 || most < 1e-3) return;
    const R = Q().slerp(lag, Math.min(1, most / ang)), local = hq.clone().invert().multiply(R).multiply(hq), palm = this.hands.r.palm;
    sword.quaternion.premultiply(local);
    sword.position.sub(palm).applyQuaternion(local).add(palm);
  }
}
