// CS-234, 2026-10-12: "I love all 3, especially 1 ... create a branch of your own and go for it".
// A performance on a separate pose. Gameplay keeps its own joints, clocks and authored contact.
// No full ragdoll; the approved tumble still owns fallen bodies. One body since 2026-10-17 (Q167, FB-939: "Body and contact on driven";
// today's, Grounded and Elastic went with the row, FB-965), driven (CS-238, 2026-10-15; the user: "go for all of it, and account for some cool things codex is working on too"): Grounded, and the
// three things the live eye found missing in Vee's moveset (dev/refs/eye/): the hips drive every grounded attack (the weight back in the
// wind-up, forward and down over the planted front foot at contact, the pelvis turning before the chest so the arms arrive last); a parry
// and a hit taken big enough to read (B's springs peak at millimetres: a hip dip of centimetres, the chest knocked back, the head snapping);
// and a foot the clip slides along the ground lifted into a step. Everyone with a contract gets it: Vee, Clyde, the enemies.
'use strict';

const Embodied = {
  rev: 0,
  contracts: new WeakMap(),
  brace: { support: 'auto', weight: 0.6, contact: 0, release: 0.22, reach: 0.38 },
  specialStates: new Set(['elim', 'release', 'dead', 'dive', 'heroLand', 'wheel', 'mantle']),
  channels: ['hx', 'hy', 'hz', 'lean', 'roll', 'cLean', 'cYaw', 'hdP', 'pR'],
  on(e) { return !e.remote; },
  reset() { this.rev++; ImpactScore.reset(); },
  intent(name, support = 'auto', weight = 1) {
    const c = typeof name === 'string' ? A[name] : name; if (!c || !c.keys) return;
    const contact = strikeT(c); if (contact == null) return;
    // (D: the wind-up's extreme is the key before contact; the cut turns the body one way or the other between them)
    const i = c.keys.findIndex((q) => Math.abs(q.t - contact) < 1e-6), ext = i > 0 ? c.keys[i - 1].t : Math.max(0.03, contact * 0.5);
    const turn = i > 0 ? Math.sign((c.keys[i].p.yaw + c.keys[i].p.cYaw) - (c.keys[i - 1].p.yaw + c.keys[i - 1].p.cYaw)) : 0;
    this.contracts.set(c, { support, weight, contact, release: Math.min(c.dur, contact + 0.14), reach: 0.48, ext, turn, clip: c });
  },
  state(e) {
    let s = e.embodied;
    if (s && s.rev === this.rev && s.anim === e.anim && s.hero === e.hero) return s;
    s = e.embodied = { rev: this.rev, anim: e.anim, hero: e.hero, pose: basePose(), joints: newJoints(), work: { poleR: new V3(), hL: new V3(), poleL: new V3(), fR: new V3(), fL: new V3(), pkR: new V3(), pkL: new V3() }, hitPose: basePose(),
      force: new Float64Array(8), carry: new Float64Array(this.channels.length * 2), load: new Float64Array(this.channels.length), loadBase: new Float64Array(this.channels.length),
      x: e.x, y: e.y, z: e.z, vx: e.vx || 0, vz: e.vz || 0, clip: null, clipT: -1, proc: null, age: 9, hitAge: 9, braceAge: 9, victimBlend: 0, stanceLevel: 0, stanceDrop: 0, stanceFrom: 0, stanceAge: 9, contract: null, phase: 9,
      contact: { attack: null, target: null, picked: false, offset: new V3(), spring: new Float64Array(10), bindYaw: 0, bindPitch: 0, applied: 0, gap: 0, bind: new V3(), bindOffset: new V3(), bindAge: 9, bindClip: null, bindOverlay: false, bindTarget: null, bindRoot: new V3(), bindOwnerRoot: new V3() },
      pair: { active: false, age: 9, offset: new V3(), root: new V3(), ownerRoot: new V3(), owner: null, clip: null, overlay: null },
      foot: '', anchor: new V3(), footYaw: 0, support: 0, active: false, began: false, maxCorrection: 0, contactError: 0 };
    copyPose(e.anim.pose, s.pose); return s;
  },
  // Exact critically damped decay, including velocity. No Euler instability when frames are uneven (Holden, Spring-It-On).
  // The pop guard (2026-11-26, the animation pass; the user: "random very jarring movements"): between keyed clips the body is made by
  // layers (the gait and its stops and starts, the manner, the gun's hold and its hand-backs, the recoils), and where one of them jumps,
  // the whole body jumped with it in a frame (a run's brake: the chest 12° in a frame, the head at 500 m/s²; dev/tools/pop-audit.mjs). A
  // channel whose speed changes more in one frame than a body's can has the jump taken out and sprung back in (critically damped, ~0.2 s):
  // the pose still gets where it was going, smoothly. Keyed clips keep their snaps (a strike's contact is meant), the feet are the plant's
  // and the gait's, the weapon's spins are its own. Try options → Blends (A: off).
  PG: [['hx', 1.2], ['hy', 1.2], ['hz', 1.2], ['yaw', 5], ['lean', 5], ['roll', 5], ['cYaw', 5], ['cLean', 5], ['hdP', 6], ['hdY', 6], ['rR', 2.5], ['yR', 2.5], ['rL', 2.5], ['yL', 2.5]], // (not the arms' angles round the neck: near its axis a hand's angle jumps 120° for a few cm, and the guard held a hand 60° off where it was)
  popGuard(s, p, dt, keyed) {
    if (typeof Variant !== 'undefined' && !Variant.is('blendIn', 'B')) { s.pg = null; return; }
    const g = s.pg || (s.pg = { raw: {}, v: {}, off: {}, ov: {} }), w = 22, ex = Math.exp(-w * dt);
    for (const [c, lim] of this.PG) {
      const r = p[c]; if (!(c in g.raw)) { g.raw[c] = r; g.v[c] = 0; g.off[c] = 0; g.ov[c] = 0; continue; }
      let d = r - g.raw[c]; if (Math.abs(d) > Math.PI && ['yaw', 'lean', 'roll', 'cYaw', 'cLean', 'hdP', 'hdY'].includes(c)) d -= TAU * Math.round(d / TAU);
      const v = d / dt;
      if (!keyed && Math.abs(v - g.v[c]) > lim) g.off[c] -= d - g.v[c] * dt;
      g.v[c] = v;
      g.raw[c] = r;
      if (g.off[c] || g.ov[c]) { const j = g.ov[c] + w * g.off[c]; g.off[c] = (g.off[c] + j * dt) * ex; g.ov[c] = (g.ov[c] - w * j * dt) * ex; if (Math.abs(g.off[c]) < 1e-4 && Math.abs(g.ov[c]) < 1e-3) g.off[c] = g.ov[c] = 0; p[c] = r + g.off[c]; }
    }
  },
  spring(a, i, dt, rate = 22) {
    const x = a[i], v = a[i + 1], j = v + rate * x, d = Math.exp(-rate * dt);
    a[i] = (x + j * dt) * d; a[i + 1] = (v - rate * j * dt) * d;
  },
  receive(e, dx, dz, power = 1, height = 0.6, parry = false, incoming = true) {
    if (!this.on(e)) return;
    if (!Number.isFinite(dx) || !Number.isFinite(dz)) { dx = -Math.sin(e.yaw); dz = -Math.cos(e.yaw); }
    const s = this.state(e), l = Math.hypot(dx, dz) || 1, sn = Math.sin(e.yaw), cs = Math.cos(e.yaw);
    // The victim keeps the interrupted silhouette; displacement and the existing spray sell the hit, not another head snap.
    if (Reactive.victimScale() && incoming && (!parry || power >= 2)) {
      if (!parry) { if (!Reactive.victimFlinch(e) || s.hitAge >= 2) copyPose(e.anim.pose, s.hitPose); s.hitAge = 0; }
      if (power >= 2 && e.onGround && !e.inBody?.()) { s.stanceFrom = s.stanceDrop; s.stanceLevel = Math.min(3, s.stanceLevel + 1); s.stanceAge = 0; }
      s.force.fill(0); if (s.pend) s.pend.fill(0); if (parry) s.braceAge = 0; return;
    }
    const forward = (dx * sn + dz * cs) / l, side = (-dx * cs + dz * sn) / l;
    // (sized by the peak each should reach: a critically damped spring at rate r peaks at v / (r·e))
    const high = clamp01(height), w = clamp(power, 0.6, 2.5) / 1.2, P = parry ? { lean: 0.2, side: 0.12, head: 0.12, dip: 0.09 } : { lean: 0.28, side: 0.18, head: high > 0.8 ? 0.32 : 0.2, dip: 0.06 };
    // (the impulse is given over the next 33 ms, not in one frame: all at once it jolted the body a whole frame's travel, the head at 750 m/s²
    // on every shot, dev/tools/pop-audit.mjs, 2026-11-26; the same peak a frame or two later)
    const pend = s.pend || (s.pend = new Float64Array(8)); s.pendT = 0.033;
    pend[1] = clamp(s.force[1] + pend[1] + forward * w * P.lean * 54, -14, 14) - s.force[1]; pend[3] = clamp(s.force[3] + pend[3] + side * w * P.side * 54, -12, 12) - s.force[3];
    pend[5] = clamp(s.force[5] + pend[5] + forward * w * P.head * 76, -20, 20) - s.force[5]; pend[7] = clamp(s.force[7] + pend[7] - w * P.dip * 54, -4, 0) - s.force[7];
    if (parry) s.braceAge = 0;
    if (!parry) { copyPose(s.active ? s.pose : e.anim.pose, s.hitPose); s.hitAge = 0; }
  },
  pose(e) { const s = e.embodied; return this.on(e) && s && s.active && s.rev === this.rev ? s.pose : e.anim.pose; },
  joints(e) { const s = e.embodied; return this.on(e) && s && s.active && s.rev === this.rev ? s.joints : e.J; },
  step(e, dt) {
    if (!this.on(e)) { e.embodied = null; return; }
    let s = this.state(e);
    if (Math.hypot(e.x - s.x, e.y - s.y, e.z - s.z) > 3) { e.embodied = null; s = this.state(e); }
    const p = s.pose, a = e.anim, raw = a.pose;
    // The walk has already applied its contact and reach solve this tick.
    // Its springs rest meanwhile, so nothing from before the walk resumes on the frame it ends.
    if (raw._vee) {
      s.active = false; s.pg = null; s.lastYaw = e.yaw; s.force.fill(0); s.carry.fill(0); s.load.fill(0); s.pend = null;
      s.x = e.x; s.y = e.y; s.z = e.z; s.vx = e.vx || 0; s.vz = e.vz || 0; return;
    }
    copyPose(raw, p); s.active = true; dt = Math.max(0, Math.min(dt, 0.05));
    const fallen = !!(e.inBody && (e.inBody() || e.dead)), special = fallen || Math.abs(raw.flip) > 0.05 || this.specialStates.has(e.state);
    const braced = !special && e.onGround && s.braceAge < this.brace.release && Math.hypot(e.vx || 0, e.vz || 0) < 3;
    const c = !special && (braced ? this.brace : this.contracts.get(a.clip));
    const phase = braced ? s.braceAge : a.clipT;
    const changed = a.clip !== s.clip || a.proc !== s.proc || c !== s.contract || phase < s.phase;
    if (changed) {
      s.age = 0; s.foot = ''; s.support = 0;
      for (let i = 0; i < this.channels.length; i++) { s.carry[i * 2] = clamp(s.carry[i * 2] + s.load[i], -0.15, 0.15); s.carry[i * 2 + 1] = 0; }
      if (c && e.onGround && s.began) {
        const foot = c.support === 'auto' ? (raw.fRy > raw.fLy + 0.04 ? 'L' : raw.fLy > raw.fRy + 0.04 ? 'R' : raw.fRz < raw.fLz ? 'R' : 'L') : c.support;
        s.foot = foot; s.anchor.copy(s.joints['ft' + foot]); s.footYaw = e.yaw + raw['f' + foot + 'a'];
      }
    }
    s.clip = a.clip; s.proc = a.proc; s.clipT = a.clipT; s.age += dt; s.hitAge += dt; s.braceAge += dt; s.contract = c; s.phase = phase;
    if (s.pend && s.pendT > 0 && dt > 0) { const k = Math.min(1, dt / s.pendT); for (let i = 1; i < 8; i += 2) { const g = s.pend[i] * k; s.force[i] += g; s.pend[i] -= g; } s.pendT -= dt; }
    for (let i = 0; i < 8; i += 2) this.spring(s.force, i, dt, i === 4 ? 28 : 20);
    for (let i = 0; i < this.channels.length; i++) { this.spring(s.carry, i * 2, dt, 28); if (!special) p[this.channels[i]] += s.carry[i * 2]; }
    s.load.fill(0);
    if (!special) {
      // Receive from the posture the blow interrupted, then let the authored recovery take over.
      if (Reactive.victimScale()) Reactive.victimBase(e, s, p, dt, special);
      else { const h = Math.max(0, 1 - s.hitAge / 0.16); if (h > 0) lerpPose(p, s.hitPose, h * h * 0.75, p); }
      p.cLean += clamp(s.force[0], -0.25, 0.25); p.roll += clamp(s.force[2], -0.22, 0.22);
      p.hdP += clamp(s.force[4], -0.3, 0.3); p.hy += clamp(s.force[6], -0.1, 0);
      for (let i = 0; i < this.channels.length; i++) s.loadBase[i] = p[this.channels[i]];
      // The incoming running speed loads the supporting leg. This is visual only: the lunge never changes.
      if (c && e.onGround) {
        const t = phase, drive = Math.sin(Math.PI * clamp01(t / Math.max(0.06, c.release))), v = Math.hypot(e.vx, e.vz);
        const load = Math.min(1, v / 9) * drive * c.weight;
        p.hy -= 0.045 * load; p.lean += 0.075 * load; p.cLean -= 0.025 * load;
        const side = (-(e.vx || 0) * Math.cos(e.yaw) + (e.vz || 0) * Math.sin(e.yaw)) / 9;
        p.roll += clamp(side, -1, 1) * drive * 0.05;
        if (c.clip) this.drive(p, c, t);
      }
    }
    s.support = 0;
    const planted = !!(a.plant && a.plant.on); // (the Animator's planted feet own them: rig.js footPlant; this support and D's lift are Try options → Feet A's)
    if (s.foot && c && e.onGround && !special && !planted) {
      const t = phase, F = s.foot, sc = e.scale || 1, dx = s.anchor.x - e.x, dz = s.anchor.z - e.z, sn = Math.sin(e.yaw), cs = Math.cos(e.yaw);
      const x = (-dx * cs + dz * sn) / sc, z = (dx * sn + dz * cs) / sc, y = (s.anchor.y - e.y) / sc;
      const d = Math.hypot(x - raw['f' + F + 'x'], z - raw['f' + F + 'z']);
      const w = Math.min(1, s.age / 0.025) * clamp01((c.release - t) / 0.08) * clamp01((c.reach + 0.12 - d) / 0.12);
      if (Math.abs(y) < 0.2 && raw['f' + F + 'y'] < 0.15) {
        p['f' + F + 'x'] = lerp(p['f' + F + 'x'], x, w); p['f' + F + 'z'] = lerp(p['f' + F + 'z'], z, w);
        p['f' + F + 'y'] = lerp(p['f' + F + 'y'], y, w); p['f' + F + 'a'] = lerp(p['f' + F + 'a'], wrapAngle(s.footYaw - e.yaw), w);
        p.hx += clamp(x - p.hx, -0.18, 0.18) * 0.18 * w; s.support = w;
      }
    }
    if (c && c.clip && !special && !planted) this.lift(p, c, phase, s.foot);
    // Only support/load offsets carry between actions. A force already has its own spring: carrying it too doubles the hit.
    if (!special) for (let i = 0; i < this.channels.length; i++) s.load[i] = p[this.channels[i]] - s.loadBase[i];
    Reactive.victimStance(e, s, p, dt, special);
    // A snap of the facing (a hit turning him to its source, a parry, an attack squaring up to its target, the aim taken back after a
    // stagger: 900 to 9,500°/s for a frame, dev/tools/pop-audit.mjs, 2026-11-26) is drawn as a turn: the body keeps the facing it had and
    // springs round to the new one in about 80 ms, the hips first and the rest above them (the gameplay facing is turned already). A turn
    // the stick makes is never a snap (under 10° a frame) and is drawn as it is.
    if (dt > 0) {
      const jump = wrapAngle(e.yaw - (s.lastYaw ?? e.yaw)); s.lastYaw = e.yaw;
      if (Math.abs(jump) > 0.17 && !special) { s.yawLag = clamp((s.yawLag || 0) - jump, -Math.PI, Math.PI); s.yawLagV = s.yawLagV || 0; }
      if (s.yawLag) { const w = 40, ex = Math.exp(-w * dt), j = (s.yawLagV || 0) + w * s.yawLag; s.yawLag = (s.yawLag + j * dt) * ex; s.yawLagV = ((s.yawLagV || 0) - w * j * dt) * ex; if (Math.abs(s.yawLag) < 1e-3 && Math.abs(s.yawLagV) < 0.05) s.yawLag = s.yawLagV = 0; }
    }
    if (!special && dt > 0) this.popGuard(s, p, dt, !!(a.clip && !a.done)); // (before the facing's lag: the guard would take that out as a jump)
    if (s.yawLag && !special) p.yaw += s.yawLag;
    solveRig(e, s.joints, p, s.work);
    // Near authored contact, compensate the arm for the body's new support. The steel keeps its authored destination.
    s.contactError = 0;
    if (c && Math.abs(phase - c.contact) < 0.055 && !special) {
      const w = 1 - Math.abs(phase - c.contact) / 0.055, J = s.joints, goal = e.J.haR, sc = e.scale || 1;
      const dx = (goal.x - J.neck.x) / sc, dz = (goal.z - J.neck.z) / sc;
      const f = dx * J.cF.x + dz * J.cF.z, r = dx * J.cRt.x + dz * J.cRt.z;
      p.rR = lerp(p.rR, Math.hypot(f, r), w); p.aR += wrapAngle(Math.atan2(r, f) - p.aR) * w;
      p.yR = lerp(p.yR, (goal.y - J.neck.y) / sc, w);
      p.bY -= ((p.yaw + p.cYaw) - (raw.yaw + raw.cYaw)) * w;
      solveRig(e, J, p, s.work); s.contactError = J.haR.distanceTo(goal);
    }
    ContactRig.update(e, s, dt, special);
    s.maxCorrection = Math.max(s.maxCorrection, s.joints.hip.distanceTo(e.J.hip));
    s.x = e.x; s.y = e.y; s.z = e.z; s.began = true;
  },
  // D: the hips drive the cut. d runs from the weight back at the wind-up's extreme (−0.45) to forward and down at contact (+1), then lets go
  // through the follow-through; the pelvis turns ahead of the chest toward the cut's turn, the chest catching up by contact
  drive(p, c, t) {
    const ss = (a, b, x) => { const u = clamp01((x - a) / Math.max(1e-4, b - a)); return u * u * (3 - 2 * u); };
    const d = t < c.ext ? -0.45 * ss(0, c.ext, t) : t < c.contact ? -0.45 + 1.45 * ss(c.ext, c.contact, t) : 1 - ss(c.contact, c.release + 0.12, t);
    const w = c.weight * (c.drive ?? 1), lead = c.turn * 0.16 * w * (t < c.contact ? ss(c.ext * 0.5, c.contact, t) * (1 - ss(c.contact - 0.02, c.contact + 0.1, t)) : 0);
    p.hz += 0.09 * d * w; p.hy -= (d > 0 ? 0.075 * d : -0.02 * d) * w; p.lean += 0.19 * d * w; p.cLean += 0.05 * Math.max(0, d) * w;
    p.yaw += lead; p.cYaw -= lead * 0.85;
  },
  // D: a foot the clip moves along the ground between two keys (both flat) is lifted on the way: a step, not a slide (31 clips slid, pose-lib)
  lift(p, c, t, planted) {
    const K = c.clip.keys; let i = 1; while (i < K.length && K[i].t <= t) i++; if (i >= K.length) return;
    const a = K[i - 1], b = K[i], u = clamp01((t - a.t) / Math.max(1e-4, b.t - a.t));
    for (const F of ['R', 'L']) { if (F === planted) continue; const d = Math.hypot(b.p['f' + F + 'x'] - a.p['f' + F + 'x'], b.p['f' + F + 'z'] - a.p['f' + F + 'z']); if (d > 0.06 && a.p['f' + F + 'y'] < 0.03 && b.p['f' + F + 'y'] < 0.03) p['f' + F + 'y'] += Math.min(0.16, 0.45 * d) * Math.sin(Math.PI * u); }
  },
  draw(e, fn) {
    const s = e.embodied; if (!this.on(e) || !s || !s.active || s.rev !== this.rev) return fn.call(e);
    const j = e.J, p = e.anim.pose; e.J = s.joints; e.anim.pose = s.pose;
    try { return fn.call(e); } finally { e.J = j; e.anim.pose = p; }
  },
};
for (const name of ['slash1', 'slash2', 'slash3', 'thrust', 'vKnife', 'vThrustLong', 'vPause', 'vImpale', 'hPointBlank']) Embodied.intent(name);
for (const name of ['riseCut', 'iaiRelease', 'starSwing']) Embodied.intent(name, 'auto', 1.2);
Embodied.intent('fallCut', 'auto', 0.5);
if (Embodied.contracts.get(A.thrust)) Embodied.contracts.get(A.thrust).drive = 0.7; // (D: the thrust lunges low already; at full drive her hips came down to the ronin's knees) // (it lunges deep already: at 1.2 the drive bent her 65° over)
Embodied.intent('hKick', 'L', 1.25);
for (const name of ['H', 'S', 'T', 'BSLAM', 'BSWEEP']) Embodied.intent(E_CLIPS[name], 'auto', name[0] === 'B' ? 1.3 : 0.8);

// CS-234: choose one reachable contact for a grounded cut. Only the visual wrist moves; sectors still decide every hit.
const ContactRig = {
  parryActive: false, parryPoint: new V3(),
  predicted: basePose(), predictedJ: newJoints(), point: new V3(), blade: new V3(), axis: new V3(), hand: new V3(), delta: new V3(),
  u: new V3(), v: new V3(), w: new V3(), from: new V3(), to: new V3(),
  // Closest points of two finite segments, including parallel and zero-length ones. Outputs are reused, never game joints.
  closest(a, b, c, d) {
    const u = this.u.subVectors(b, a), v = this.v.subVectors(d, c), w = this.w.subVectors(a, c);
    const aa = u.dot(u), bb = u.dot(v), cc = v.dot(v), dd = u.dot(w), ee = v.dot(w), den = aa * cc - bb * bb;
    let t = aa > 1e-10 ? (cc > 1e-10 && den > 1e-10 ? clamp01((bb * ee - cc * dd) / den) : clamp01(-dd / aa)) : 0;
    let q = cc > 1e-10 ? (bb * t + ee) / cc : 0;
    if (q < 0) { q = 0; t = aa > 1e-10 ? clamp01(-dd / aa) : 0; }
    else if (q > 1) { q = 1; t = aa > 1e-10 ? clamp01((bb - dd) / aa) : 0; }
    this.blade.copy(a).addScaledVector(u, t); this.axis.copy(c).addScaledVector(v, q);
    return this.blade.distanceTo(this.axis);
  },
  surface(J, e) {
    // The torso capsule follows the existing gameplay rig, including the victim's hit reaction.
    const r = Math.max(0.1, Math.min(e.r || 0.3, (e.build.r?.torsoW || 0.2) * (e.scale || 1)));
    const d = this.closest(J.haR, J.tip, e.J.hip, e.J.neck);
    this.point.copy(this.axis); if (d > 1e-8) this.point.addScaledVector(this.delta.subVectors(this.blade, this.axis), Math.min(r, d) / d);
    return Math.max(0, d - r);
  },
  meeting(J, e, P, def, blocked = false) {
    if (e.build.blade && (blocked || (!def.guardBreak && e.guards(P)))) {
      const gap = this.closest(J.haR, J.tip, e.J.haR, e.J.tip); this.point.copy(this.axis); return gap;
    }
    return this.surface(J, e);
  },
  sample(P, s, clip, t, overlay = false) {
    const a = P.anim;
    Animator.evalClip(clip, t, overlay ? a.ovStart : a.clipStart, this.predicted, overlay ? a.cvOv : a.cv);
    solveRig(P, this.predictedJ, this.predicted, s.work); return this.predictedJ;
  },
  // A short two-sided impulse, never a constraint chasing the recoil. The existing pose slot carries the host's enemy wrist.
  pairVector(P, foe) {
    if (!Embodied.on(P) || !P.def?.blade || !P.onGround || Embodied.specialStates.has(P.state) || !foe?.anim || !foe.J || !foe.build?.blade || !foe.onGround || !foe.alive || foe.inBody?.()) return false;
    const gap = this.closest(P.J.haR, P.J.tip, foe.J.haR, foe.J.tip);
    if (gap < .001 || gap > .44) return false;
    this.delta.subVectors(this.axis, this.blade).multiplyScalar(.5); return true;
  },
  setPair(e, owner, x, y, z) {
    const s = Embodied.state(e), q = s.pair;
    q.active = true; q.age = 0; q.owner = owner; q.clip = e.anim.clip; q.overlay = e.anim.overlay; q.ownerClip = owner.anim?.clip; q.ownerOverlay = owner.anim?.overlay;
    q.offset.set(x, y, z); q.root.set(e.x, e.y, e.z); q.ownerRoot.set(owner.x, owner.y, owner.z); s.contact.spring.fill(0);
    return s;
  },
  beginPair(P, foe) {
    if (!this.pairVector(P, foe)) return false;
    const x = this.delta.x, y = this.delta.y, z = this.delta.z;
    this.parryPoint.copy(this.blade).add(this.delta);
    const s = this.setPair(P, foe, x, y, z), c = s.contact;
    c.bindTarget = foe; c.bindAge = 0; c.bindClip = P.anim.overlay || P.anim.clip; c.bindOverlay = !!P.anim.overlay;
    c.bindRoot.set(foe.x, foe.y, foe.z); c.bindOwnerRoot.set(P.x, P.y, P.z); c.bindOffset.set(x, y, z);
    // A guest never changes a replica: its reply asks the host for the other half, and the finished pose comes back once.
    if (!foe.remote && Embodied.on(foe)) { this.setPair(foe, P, -x, -y, -z); Embodied.step(foe, 0); }
    Embodied.step(P, 0); this.parryActive = true; return true;
  },
  peerPair(P, foe, kind) {
    if (kind !== 'melee' || !this.pairVector(P, foe)) return null;
    return [-this.delta.x, -this.delta.y, -this.delta.z];
  },
  receivePair(foe, v) {
    if (Net.role !== 'host' || !foe || foe.remote || !foe.alive || !foe.onGround || !foe.build.blade || !Embodied.on(foe) || !Partner.def?.blade || !Partner.net?.og ||
      !Array.isArray(v) || v.length !== 3 || !v.every(Number.isFinite) || Math.hypot(...v) > .220001 || Math.hypot(foe.x - Partner.x, foe.z - Partner.z) > 4) return;
    this.setPair(foe, Partner, v[0], v[1], v[2]); Embodied.step(foe, 0);
  },
  applyPair(e, s, dt, special) {
    const q = s.pair; if (!q.active) return false; q.age += dt;
    const owner = q.owner;
    if (special || !e.onGround || q.age >= .12 || e.anim.clip !== q.clip || e.anim.overlay !== q.overlay || !owner || owner.anim?.clip !== q.ownerClip || owner.anim?.overlay !== q.ownerOverlay || owner.alive === false || owner.state === 'dead' || owner.onGround === false || owner.inBody?.() ||
      Math.hypot(e.x - q.root.x, e.y - q.root.y, e.z - q.root.z) > .6 || Math.hypot(owner.x - q.ownerRoot.x, owner.y - q.ownerRoot.y, owner.z - q.ownerRoot.z) > .6) {
      q.active = false; if (e === Player) this.clearBind(s.contact); return false;
    }
    const w = 1 - q.age / .12;
    this.delta.copy(q.offset).multiplyScalar(w * w); this.moveWrist(e, s, this.delta); return true;
  },
  clearBind(c) {
    c.bindTarget = null; c.bindClip = null; c.bindAge = 9; c.bindYaw = c.bindPitch = 0; c.bindOffset.set(0, 0, 0);
    c.spring.fill(0);
  },
  bind(P, threat) {
    this.parryActive = false;
    // A new answer owns the wrist, even when it is a bullet or an unreachable sword (2026-10-16).
    if (P.embodied) {
      const old = P.embodied.pair.owner;
      if (old?.embodied?.pair.owner === P) old.embodied.pair.active = false;
      P.embodied.pair.active = false; this.clearBind(P.embodied.contact);
    }
    if (!Embodied.on(P) || !P.def.blade || !P.onGround || threat.kind !== 'melee' || !threat.src?.J || !threat.src.build?.blade) return;
    const s = Embodied.state(P), c = s.contact, a = P.anim, overlay = !!a.overlay, clip = overlay ? a.overlay : a.clip;
    if (!clip || Embodied.specialStates.has(P.state)) return;
    if (this.beginPair(P, threat.src)) return;
    const J = this.sample(P, s, clip, Math.min(strikeT(clip) ?? 0.035, clip.dur), overlay), foe = threat.src.J;
    let gap = this.closest(J.haR, J.tip, foe.haR, foe.tip); if (gap > 0.7) return;
    // Turn the steel a little at the wrist, then close the remaining gap with the arm. Never swing it into a different pose.
    const dx = this.axis.x - J.haR.x, dy = this.axis.y - J.haR.y, dz = this.axis.z - J.haR.z;
    let yaw = clamp(wrapAngle(Math.atan2(dx * J.cRt.x + dz * J.cRt.z, dx * J.cF.x + dz * J.cF.z) - this.predicted.bY), -0.22, 0.22);
    let pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)) - this.predicted.bP, -0.22, 0.22);
    dirIn(J.cF, J.cRt, this.predicted.bY + yaw, this.predicted.bP + pitch, this.delta);
    this.to.copy(J.haR).addScaledVector(this.delta, J.haR.distanceTo(J.tip));
    const rotatedGap = this.closest(J.haR, this.to, foe.haR, foe.tip);
    if (rotatedGap < gap) gap = rotatedGap;
    else { yaw = pitch = 0; gap = this.closest(J.haR, J.tip, foe.haR, foe.tip); }
    if (gap > 0.5) return;
    c.bind.copy(this.axis); c.bindAge = 0; c.bindClip = clip; c.bindOverlay = overlay; c.bindYaw = yaw; c.bindPitch = pitch;
    c.bindOffset.subVectors(this.axis, this.blade).clampLength(0, 0.22);
    c.bindTarget = threat.src; c.bindRoot.set(threat.src.x, threat.src.y, threat.src.z); c.bindOwnerRoot.set(P.x, P.y, P.z);
    this.parryPoint.copy(this.blade).add(c.bindOffset); this.parryActive = true;
  },
  eligible(P) { return P === Player && P.def.blade && P.onGround && P.state === 'attack' && P.attack && !P.attack.def.blunt && Embodied.contracts.has(P.anim.clip); },
  update(P, s, dt, special) {
    const c = s.contact; c.applied = 0; c.gap = 0; c.bindAge += dt;
    if (this.applyPair(P, s, dt, special)) return;
    const valid = !special && this.eligible(P), at = valid ? P.attack : null;
    if (at !== c.attack) { c.attack = at; c.target = null; c.picked = false; c.offset.set(0, 0, 0); }
    const foe = c.bindTarget;
    const bind = !special && P === Player && P.def.blade && P.onGround && c.bindAge < 0.12 && (c.bindOverlay ? P.anim.overlay : P.anim.clip) === c.bindClip &&
      foe && foe.alive !== false && !foe.dead && !foe.inBody?.() && Math.hypot(foe.x - c.bindRoot.x, foe.y - c.bindRoot.y, foe.z - c.bindRoot.z) < .6 &&
      Math.hypot(P.x - c.bindOwnerRoot.x, P.y - c.bindOwnerRoot.y, P.z - c.bindOwnerRoot.z) < .6;
    // Let the ordinary expiry decay through the spring; invalidated ownership must release immediately.
    if (foe && !bind) {
      if (c.bindAge >= .12) { c.bindTarget = null; c.bindClip = null; }
      else this.clearBind(c);
    }
    let weight = 0;
    if (valid) {
      const contract = Embodied.contracts.get(P.anim.clip), phase = P.anim.clipT, distance = phase - contract.contact;
      weight = distance < 0 ? clamp01(1 + distance / 0.085) : clamp01(1 - distance / 0.1);
      if (weight > 0) {
        const J = this.sample(P, s, P.anim.clip, contract.contact);
        if (!c.picked) {
          let best = 0.42;
          for (const e of Enemies.list) {
            if (!e.alive || e.state === 'spawn' || e.inBody() || !P.inSector(e, at.def.range, at.def.half)) continue;
            const gap = this.meeting(J, e, P, at.def); if (gap < best) { best = gap; c.target = e; }
          }
          if (c.target) c.picked = true;
        }
        const target = c.target;
        if (target && target.alive && !target.inBody() && P.inSector(target, at.def.range, at.def.half)) {
          const gap = this.meeting(J, target, P, at.def); c.gap = gap;
          if (gap <= 0.42) c.offset.subVectors(this.point, this.blade).clampLength(0, 0.22);
          else weight = 0;
        } else weight = 0;
      }
    } else if (bind) { c.offset.copy(c.bindOffset); weight = clamp01(1 - c.bindAge / 0.12); }
    // Analytic springs keep retarget/release continuous. dt=0 is exactly idempotent during hit-stop.
    for (let i = 0; i < 3; i++) {
      const goal = (i === 0 ? c.offset.x : i === 1 ? c.offset.y : c.offset.z) * weight;
      c.spring[i * 2] -= goal; Embodied.spring(c.spring, i * 2, dt, 70); c.spring[i * 2] += goal;
    }
    for (let i = 3; i < 5; i++) {
      const goal = !valid && bind ? (i === 3 ? c.bindYaw : c.bindPitch) * weight : 0;
      c.spring[i * 2] -= goal; Embodied.spring(c.spring, i * 2, dt, 70); c.spring[i * 2] += goal;
    }
    if (special || !P.onGround || P !== Player || !P.def.blade) { c.spring.fill(0); return; }
    const p = s.pose;
    this.delta.set(c.spring[0], c.spring[2], c.spring[4]).clampLength(0, 0.22);
    if (this.delta.lengthSq() < 1e-10 && Math.abs(c.spring[6]) + Math.abs(c.spring[8]) < 1e-8) return;
    p.bY += clamp(c.spring[6], -0.22, 0.22); p.bP += clamp(c.spring[8], -0.22, 0.22);
    this.moveWrist(P, s, this.delta);
  },
  moveWrist(P, s, offset) {
    const J = s.joints, p = s.pose, sc = P.scale || 1;
    this.hand.copy(J.haR).add(offset); const dx = (this.hand.x - J.neck.x) / sc, dz = (this.hand.z - J.neck.z) / sc;
    const f = dx * J.cF.x + dz * J.cF.z, r = dx * J.cRt.x + dz * J.cRt.z;
    p.rR = Math.hypot(f, r); p.aR += wrapAngle(Math.atan2(r, f) - p.aR); p.yR = (this.hand.y - J.neck.y) / sc;
    this.from.copy(J.haR); solveRig(P, J, p, s.work); s.contact.applied = this.from.distanceTo(J.haR);
  },
  hit(P, enemy, def, at, blocked = false) {
    if (!P.def.blade || def.blunt || !at || !this.eligible(P)) return null;
    // The same capsule/steel location supplies the primary flash, the accent and the sound's pan.
    const s = Embodied.state(P), contract = Embodied.contracts.get(P.anim.clip), J = this.sample(P, s, P.anim.clip, contract.contact);
    if (this.meeting(J, enemy, P, def, blocked) > 0.42) return null;
    return this.point;
  },
};

// A bounded score of simultaneous contacts. This composes the optional accents; it never drops an existing tell or parry.
const ImpactScore = {
  pool: Array.from({ length: 24 }, () => ({ active: false })), serial: 0, clock: 0, quietUntil: 0, soundsAt: -9,
  seed: 234,
  random() { let s = ImpactScore.seed = (ImpactScore.seed + 0x6d2b79f5) | 0; s = Math.imul(s ^ s >>> 15, 1 | s); s ^= s + Math.imul(s ^ s >>> 7, 61 | s); return ((s ^ s >>> 14) >>> 0) / 4294967296; },
  stats: { received: 0, shown: 0, merged: 0, sounds: 0 },
  reset() { for (const e of this.pool) { e.active = false; e.source = null; } this.serial = 0; this.clock = 0; this.quietUntil = 0; this.soundsAt = -9; for (const k in this.stats) this.stats[k] = 0; },
  emit(kind, x, y, z, dx, dy, dz, weight = 1, material = 'stone', remote = false, source = null) {
    if (![x, y, z, dx, dy, dz, weight].every(Number.isFinite)) return;
    const priority = kind === 'parry' ? 5 : kind === 'hit' ? 3 : 1, dist = Math.hypot(x - Player.x, z - Player.z);
    if (dist > 32) return;
    const score = priority * 10 + Math.min(weight, 5) - dist * 0.2;
    // Pellets in one chest and chips at one contact are one accent, not four stacked flashes.
    for (const e of this.pool) if (e.active && kind !== 'parry' && e.kind === kind && e.material === material && e.remote === remote && e.source === source && Math.hypot(e.x - x, e.y - y, e.z - z) < 0.45) {
      e.weight = Math.min(5, e.weight + weight * 0.35); e.score = Math.max(e.score, score); this.stats.received++; this.stats.merged++; return;
    }
    let slot = null;
    for (const e of this.pool) { if (!e.active) { slot = e; break; } if (!slot || e.score < slot.score) slot = e; }
    if (slot.active && slot.score > score) return;
    const l = Math.hypot(dx, dy, dz) || 1;
    Object.assign(slot, { active: true, kind, x, y, z, dx: dx / l, dy: dy / l, dz: dz / l, weight: clamp(weight, 0.1, 5), material, score, remote, source, id: ++this.serial });
    this.stats.received++; if (kind === 'parry') this.quietUntil = this.clock + 0.14;
  },
  locate(source, x, y, z, d, weight) {
    for (const e of this.pool) if (e.active && e.kind === 'hit' && e.source === source) { e.x = x; e.y = y; e.z = z; e.dx = d[0]; e.dy = d[1]; e.dz = d[2]; return; }
    this.emit('hit', x, y, z, d[0], d[1], d[2], weight, 'stone', false, source);
  },
  flush(dt) {
    this.clock += Math.max(0, dt);
    for (let i = 0; i < 4; i++) {
      let e = null; for (const q of this.pool) if (q.active && (!e || q.score > e.score || (q.score === e.score && q.id < e.id))) e = q;
      if (!e) break; e.active = false;
      if (!e.remote && (e.kind === 'hit' || e.kind === 'parry') && Net.connected) Net.send('ev', { t: 'embImpact', k: e.kind, p: [e.x, e.y, e.z], d: [e.dx, e.dy, e.dz], w: e.weight });
      // A synchronous cosmetic stream, like Sound's bake scope. Existing gun flourishes share Math.random and feed the
      // muzzle: consuming their dice changed two combat fingerprints. Never hold this scope across a timer or an await.
      const random = Math.random; this.seed = e.id; Math.random = this.random; Net.muted++;
      try {
        const scale = clamp(Settings.get('motionFx'), 0, 1.5), k = Math.sqrt(e.weight) * scale;
        if (k > 0) {
          if (e.kind === 'debris' || e.kind === 'scrape' || e.kind === 'roll') {
            FX.dust(e.x, e.y + 0.03, e.z, Math.ceil(2 * k), { dir: [e.dx, e.dz], speed: 0.5 + k, size: [0.06, 0.18] });
            if (e.kind === 'debris' && e.material === 'metal') FX.spark(e.x, e.y + 0.03, e.z, e.dx * 2, 1, e.dz * 2, { color: '#ffb070', life: 0.12, width: 0.015, len: 0.05 });
          } else {
            FX.impactLines(e.x, e.y, e.z, { n: Math.ceil(3 * k), dir: [e.dx, e.dy, e.dz], spread: 0.32, len: [0.15, 0.55 + k * 0.2], color: '#ffbd75', life: 0.1, width: 0.018 });
          }
        }
        // One existing, trimmed material voice per 90 ms; a local parry reserves the foreground first.
        if ((e.kind === 'debris' || e.kind === 'scrape' || e.kind === 'roll') && this.clock >= this.quietUntil && this.clock - this.soundsAt >= (e.kind === 'debris' ? 0.09 : 0.14)) {
          const material = MaterialMotion.soundMaterial[e.material] || (MaterialMotion.materials[e.material] ? e.material : 'stone');
          Sound.say((e.kind === 'debris' ? 'chip' : e.kind) + '_' + material, { pan: panOf(e.x, e.z) }); this.soundsAt = this.clock; this.stats.sounds++;
        }
      } finally { Net.muted--; Math.random = random; e.source = null; }
      this.stats.shown++;
    }
    for (const e of this.pool) if (e.active) { e.active = false; e.source = null; this.stats.merged++; }
  },
  receive(m) {
    if (!m || !['hit', 'parry'].includes(m.k) || !Array.isArray(m.p) || !Array.isArray(m.d) || m.p.length !== 3 || m.d.length !== 3) return;
    this.emit(m.k, ...m.p, ...m.d, m.w, 'stone', true);
  },
};

// Cosmetic rubble only. Collision, support destruction and propelled props keep their gameplay rules on both peers.
const MaterialMotion = {
  materials: { wood: [0.18, 0.5, 12, 0.6], clay: [0.12, 0.7, 16, 1.6], metal: [0.46, 0.24, 6, 2.4], tile: [0.25, 0.38, 10, 1.8], stone: [0.16, 0.72, 18, 2], glass: [0.22, 0.3, 9, 2.5] }, // (glass: a shard skates, then lies flat)
  soundMaterial: { upholstery: 'wood', composite: 'wood', 'amber-glass': 'tile' },
  euler: new THREE.Euler(), q: new THREE.Quaternion(), axis: new V3(), target: new THREE.Quaternion(), up: new V3(),
  origin: new Float64Array(3), delta: new Float64Array(3), extent: new Float64Array(3),
  buckets: new Int16Array(1024), links: new Int16Array(1200),
  stats: { tests: 0, contacts: 0, wakes: 0, limited: false },
  hash(x, z) { return (Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) & 1023; },
  bounds(c) {
    const q = c.q, s = c.s;
    c.ex = (Math.abs(1 - 2 * (q.y * q.y + q.z * q.z)) * s[0] + Math.abs(2 * (q.x * q.y - q.w * q.z)) * s[1] + Math.abs(2 * (q.x * q.z + q.w * q.y)) * s[2]) * 0.5;
    c.ey = (Math.abs(2 * (q.x * q.y + q.w * q.z)) * s[0] + Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)) * s[1] + Math.abs(2 * (q.y * q.z - q.w * q.x)) * s[2]) * 0.5;
    c.ez = (Math.abs(2 * (q.x * q.z - q.w * q.y)) * s[0] + Math.abs(2 * (q.y * q.z + q.w * q.x)) * s[1] + Math.abs(1 - 2 * (q.x * q.x + q.y * q.y)) * s[2]) * 0.5;
  },
  collide(a, b) {
    // Swept relative boxes: fast chips cannot cross a sleeping piece between steps. Conservative oriented extents, no rigid-body stack solver.
    const O = this.origin, D = this.delta, E = this.extent;
    O[0] = a.px - b.px; O[1] = a.py - b.py; O[2] = a.pz - b.pz;
    D[0] = a.x - b.x - O[0]; D[1] = a.y - b.y - O[1]; D[2] = a.z - b.z - O[2];
    E[0] = a.ex + b.ex; E[1] = a.ey + b.ey; E[2] = a.ez + b.ez;
    let enter = -Infinity, exit = Infinity, axis = -1, normal = 0, overlap = Infinity, inside = true;
    for (let i = 0; i < 3; i++) {
      const depth = E[i] - Math.abs(O[i]); if (depth < 0) inside = false;
      if (Math.abs(D[i]) < 1e-10) { if (depth < 0) return false; continue; }
      let lo = (-E[i] - O[i]) / D[i], hi = (E[i] - O[i]) / D[i]; if (lo > hi) { const t = lo; lo = hi; hi = t; }
      if (lo > enter) { enter = lo; axis = i; normal = -Math.sign(D[i]); } exit = Math.min(exit, hi);
    }
    if (inside) {
      // Pieces start interleaved when a prop breaks. Let the burst emerge before resolving shallow overlaps.
      if ((a.age || 0) < 0.06 && (b.age || 0) < 0.06 && !a.rest && !b.rest) return false;
      for (let i = 0; i < 3; i++) { const d = E[i] - Math.abs(O[i] + D[i]); if (d < 0) return false; if (d < overlap) { overlap = d; axis = i; normal = Math.sign(O[i] + D[i]) || 1; } }
    } else if (enter < 0 || enter > 1 || enter > exit || axis < 0) return false;
    const key = axis === 0 ? 'vx' : axis === 1 ? 'vy' : 'vz', pos = axis === 0 ? 'x' : axis === 1 ? 'y' : 'z';
    const speed = (a[key] - b[key]) * normal; if (speed >= -0.15) return false;
    const ma = this.materials[a.material] || this.materials.stone, mb = this.materials[b.material] || this.materials.stone;
    const ia = 1 / clamp(a.s[0] * a.s[1] * a.s[2] * ma[3], 0.003, 8), ib = 1 / clamp(b.s[0] * b.s[1] * b.s[2] * mb[3], 0.003, 8);
    const impulse = -(1 + Math.min(ma[0], mb[0])) * speed / (ia + ib);
    if (!inside) {
      a.x = lerp(a.px, a.x, enter); a.y = lerp(a.py, a.y, enter); a.z = lerp(a.pz, a.z, enter);
      b.x = lerp(b.px, b.x, enter); b.y = lerp(b.py, b.y, enter); b.z = lerp(b.pz, b.z, enter);
    } else {
      const correction = Math.min(0.035, overlap * 0.5); a[pos] += normal * correction * ia / (ia + ib); b[pos] -= normal * correction * ib / (ia + ib);
    }
    a[key] += impulse * ia * normal; b[key] -= impulse * ib * normal;
    // A piece lying on another is held up by it, as by the ground: the lower one's top is its floor for a moment (tick), so it slides, stops,
    // drops onto a face and sleeps there. Without it a stack fell into itself every frame, each touch added spin nothing took away and woke the
    // piece below: whole piles spinning on each other forever (the user, 2026-10-15: "all the individual pieces start endlessly spinning").
    let lying = axis === 1 && -speed < 2.5; const top = normal > 0 ? a : b, under = top === a ? b : a;
    // ...but only where its weight is over the one under it: a piece whose middle is past the other's edge tips and slides off, outward, the
    // farther out the faster (2026-11-23: without it a wall's falling blocks landed balanced on each other's corners, standing as towers);
    // so a heap slumps to a slope, as rubble does
    if (lying) { const ox = top.x - under.x, oz = top.z - under.z, off = Math.max(Math.abs(ox) / Math.max(under.ex, 0.02), Math.abs(oz) / Math.max(under.ez, 0.02));
      if (off > 0.6 && (top.slid || 0) < 4) { top.slid = (top.slid || 0) + 1; const l = Math.hypot(ox, oz) || 1, ux = ox / l, uz = oz / l, k = Math.min(1.4, 0.5 + 1.5 * (off - 0.6)), out = top.vx * ux + top.vz * uz;
        if (out < k) { top.vx += ux * (k - out); top.vz += uz * (k - out); } top.w[0] += uz * 2; top.w[2] -= ux * 2; lying = false; this.wake(top); } } // (set to that speed outward, not added to: a heap's pieces kicked each other on forever; four tips at most)
    if (lying) { top.sup = under.y + under.ey; top.supAt = top.age || 0; top.supBy = under; for (let i = 0; i < 3; i++) { top.w[i] *= 0.9; under.w[i] *= 0.9; } }
    this.wake(a); this.wake(b); if (a.rest) a.vx = a.vy = a.vz = 0; if (b.rest) b.vx = b.vy = b.vz = 0;
    // A glancing blow tips the chip; angular speed is bounded. (A piece set down on another is not a blow.)
    const spin = lying ? 0 : Math.min(6, -speed * 0.25); a.w[(axis + 1) % 3] = clamp(a.w[(axis + 1) % 3] + normal * spin, -12, 12); b.w[(axis + 1) % 3] = clamp(b.w[(axis + 1) % 3] - normal * spin, -12, 12);
    if (-speed > 1.8 && (a.age || 0) - (a.contactAt ?? -9) > 0.07) { a.contactAt = a.age || 0; ImpactScore.emit('debris', (a.x + b.x) * 0.5, (a.y + b.y) * 0.5, (a.z + b.z) * 0.5, axis === 0 ? normal : 0, axis === 1 ? normal : 0.15, axis === 2 ? normal : 0, Math.min(2, -speed / 6), a.material || 'stone'); }
    this.stats.contacts++; return true;
  },
  // A real knock wakes a sleeping piece, not a touch; woken, it has four seconds at most to settle again (age 8 of the 12)
  wake(c) { if (c.rest && Math.hypot(c.vx, c.vy, c.vz) > 0.8) { c.rest = false; c.age = Math.min(c.age || 0, 8); c.contactAt = c.grainAt = -9; this.stats.wakes++; } },
  update(chunks, dt) {
    const stat = this.stats; stat.tests = stat.contacts = stat.wakes = 0; stat.limited = false;
    if (!(dt > 0)) return false;
    let speed = 0, moving = false;
    // a piece asleep on another wakes when that one moves or goes (2026-11-23: a wall's falling blocks slept on each other in mid-air, the one
    // under falling away)
    for (const c of chunks) if (c.rest && c.supBy && (c.supBy.gone || (!c.supBy.rest && Math.hypot(c.supBy.vx, c.supBy.vy, c.supBy.vz) > 1))) { c.rest = false; c.supBy = null; c.age = Math.min(c.age || 0, 8); }
    for (const c of chunks) if (!c.rest) { moving = true; speed = Math.max(speed, Math.hypot(c.vx, c.vy, c.vz)); }
    if (!moving) return false;
    const steps = Math.min(8, Math.max(1, Math.ceil(speed * dt / 0.18))), h = dt / steps, n = Math.min(chunks.length, this.links.length);
    let budget = 8192;
    for (let step = 0; step < steps; step++) {
      this.buckets.fill(-1); let radius = 0, travel = 0;
      for (let i = 0; i < chunks.length; i++) {
        const c = chunks[i]; c.px = c.x; c.py = c.y; c.pz = c.z; c.moving = !c.rest;
        if (c.moving) this.tick(c, h);
        if (i >= n) continue; this.bounds(c);
        radius = Math.max(radius, c.ex, c.ez); travel = Math.max(travel, Math.abs(c.x - c.px), Math.abs(c.z - c.pz));
        c.cellX = Math.floor(c.x / 2); c.cellZ = Math.floor(c.z / 2); const hash = this.hash(c.cellX, c.cellZ); this.links[i] = this.buckets[hash]; this.buckets[hash] = i;
      }
      for (let i = 0; i < n && budget > 0; i++) {
        const a = chunks[i]; if (!a.moving) continue;
        const x0 = Math.floor((Math.min(a.x, a.px) - a.ex - radius - travel) / 2), x1 = Math.floor((Math.max(a.x, a.px) + a.ex + radius + travel) / 2);
        const z0 = Math.floor((Math.min(a.z, a.pz) - a.ez - radius - travel) / 2), z1 = Math.floor((Math.max(a.z, a.pz) + a.ez + radius + travel) / 2);
        for (let x = x0; x <= x1 && budget > 0; x++) for (let z = z0; z <= z1 && budget > 0; z++) {
          budget--;
          for (let j = this.buckets[this.hash(x, z)]; j >= 0 && budget > 0; j = this.links[j]) {
            budget--; const b = chunks[j]; if (j === i || (b.moving && j < i) || b.cellX !== x || b.cellZ !== z) continue;
            stat.tests++; this.collide(a, b);
          }
        }
      }
    }
    stat.limited = budget <= 0; return moving;
  },
  walls(c, x, y, z, m) {
    const O = this.origin, D = this.delta, E = this.extent, q = c.q;
    O[0] = x; O[1] = y; O[2] = z; D[0] = c.x - x; D[1] = c.y - y; D[2] = c.z - z;
    E[0] = (Math.abs(1 - 2 * (q.y * q.y + q.z * q.z)) * c.s[0] + Math.abs(2 * (q.x * q.y - q.w * q.z)) * c.s[1] + Math.abs(2 * (q.x * q.z + q.w * q.y)) * c.s[2]) * 0.5;
    E[1] = (Math.abs(2 * (q.x * q.y + q.w * q.z)) * c.s[0] + Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)) * c.s[1] + Math.abs(2 * (q.y * q.z - q.w * q.x)) * c.s[2]) * 0.5;
    E[2] = (Math.abs(2 * (q.x * q.z - q.w * q.y)) * c.s[0] + Math.abs(2 * (q.y * q.z + q.w * q.x)) * c.s[1] + Math.abs(1 - 2 * (q.x * q.x + q.y * q.y)) * c.s[2]) * 0.5;
    let first = 2, axis = -1, normal = 0;
    const loCell = Math.floor((Math.min(z, c.z) - E[2]) / 8), hiCell = Math.floor((Math.max(z, c.z) + E[2]) / 8);
    for (let cell = loCell; cell <= hiCell; cell++) for (const b of World.near(cell * 8 + 4)) {
      if (b.off) continue; let enter = -Infinity, exit = Infinity, ax = -1;
      for (let i = 0; i < 3; i++) {
        const lo = (i === 0 ? b.x0 : i === 1 ? b.y0 : b.z0) - E[i], hi = (i === 0 ? b.x1 : i === 1 ? b.y1 : b.z1) + E[i];
        if (Math.abs(D[i]) < 1e-9) { if (O[i] < lo || O[i] > hi) { exit = -Infinity; break; } continue; }
        let a = (lo - O[i]) / D[i], d = (hi - O[i]) / D[i]; if (a > d) { const t = a; a = d; d = t; }
        if (a > enter) { enter = a; ax = i; } exit = Math.min(exit, d);
      }
      // Floor/roof support is resolved below. Pieces born inside a prop are allowed to leave it.
      if (enter >= 0 && enter <= 1 && enter <= exit && enter < first && ax !== 1) { first = enter; axis = ax; normal = -Math.sign(D[ax]); }
    }
    if (axis < 0) return;
    c.x = x + D[0] * first; c.y = y + D[1] * first; c.z = z + D[2] * first;
    const key = axis === 0 ? 'vx' : 'vz', speed = Math.abs(c[key]); c[key] *= -m[0];
    if (axis === 0) { c.x += normal * 0.002; c.vz *= 1 - m[1] * 0.3; } else { c.z += normal * 0.002; c.vx *= 1 - m[1] * 0.3; }
    for (let i = 0; i < 3; i++) c.w[i] *= 0.75;
    if (speed > 1.8 && c.age - (c.contactAt ?? -9) > 0.07) {
      c.contactAt = c.age; ImpactScore.emit('debris', c.x, c.y, c.z, axis === 0 ? normal : 0, 0.15, axis === 2 ? normal : 0, Math.min(2, speed / 6), c.material || 'stone');
    }
  },
  tick(c, dt) {
    const m = this.materials[c.material] || this.materials.stone;
    c.age = (c.age || 0) + dt;
    // Substeps keep a fast fragment from skipping a narrow roof. No simulation random draws here.
    const steps = Math.min(8, Math.max(1, Math.ceil(Math.hypot(c.vx, c.vy, c.vz) * dt / 0.18))), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const oldX = c.x, oldY = c.y, oldZ = c.z, vin = c.vy; c.vy -= 24 * h; c.x += c.vx * h; c.y += c.vy * h; c.z += c.vz * h;
      this.euler.set(c.w[0] * h, c.w[1] * h, c.w[2] * h); this.q.setFromEuler(this.euler); c.q.premultiply(this.q).normalize();
      const a = c.q, xx = a.x * a.x, zz = a.z * a.z;
      const extent = (Math.abs(2 * (a.x * a.y + a.w * a.z)) * c.s[0] + Math.abs(1 - 2 * (xx + zz)) * c.s[1] + Math.abs(2 * (a.y * a.z - a.w * a.x)) * c.s[2]) * 0.5;
      this.walls(c, oldX, oldY, oldZ, m);
      const g0 = World.groundAt(c.x, c.z, oldY - extent + 0.06), held = c.age - (c.supAt ?? -9) < 0.1 && c.sup <= oldY - extent + 0.1 && !(c.sup <= g0);
      const gy = held ? c.sup : g0, floor = (Number.isFinite(gy) ? gy : -60) + extent;
      if (c.y <= floor) {
      // (floorAt: on the ground itself this step: a piece may sleep there, never on one that falls)
        c.y = floor; if (!held) c.floorAt = c.age; const speed = Math.hypot(c.vx, c.vz), impact = Math.max(0, -vin);
        if (impact > 1.8 && c.age - (c.contactAt || -9) > 0.07) { c.contactAt = c.age; ImpactScore.emit('debris', c.x, floor - extent, c.z, c.vx, 0.15, c.vz, Math.min(2, impact / 6), c.material || 'stone'); }
        if (speed > 0.65 && impact < 1.8 && c.age - (c.grainAt ?? -9) > 0.18) {
          c.grainAt = c.age; const rolling = Math.hypot(c.w[0], c.w[2]) * Math.max(c.s[0], c.s[2]) * 0.5 > speed * 0.35;
          ImpactScore.emit(rolling ? 'roll' : 'scrape', c.x, floor - extent, c.z, c.vx, 0.05, c.vz, Math.min(1, speed / 6), c.material || 'stone');
        }
        c.vy = impact > 1.5 ? Math.max(0, -c.vy * m[0]) : 0;
        const ns = Math.max(0, speed - m[1] * (impact + 24 * h)); if (speed) { c.vx *= ns / speed; c.vz *= ns / speed; }
        const damp = Math.exp(-m[2] * h); for (let n = 0; n < 3; n++) c.w[n] *= damp;
        if (c.vy < 0.55 && ns < 0.45) {
          // Find the nearest face and settle onto it, instead of freezing a corner in mid-air.
          // (a flat piece, a plate, a pane, a slab, goes down on its broad face: its thin axis is favoured, the more the flatter it is)
          const s = c.s, thin = s[0] < s[1] ? (s[0] < s[2] ? 0 : 2) : (s[1] < s[2] ? 1 : 2), mid = s[0] + s[1] + s[2] - s[thin] - Math.max(s[0], s[1], s[2]), bias = 1 + Math.min(1, Math.max(0, 1 - s[thin] / Math.max(mid, 1e-4)) * 1.5);
          let best = 0, pick = 0; for (let n = 0; n < 3; n++) { this.axis.set(n === 0 ? 1 : 0, n === 1 ? 1 : 0, n === 2 ? 1 : 0).applyQuaternion(c.q); const sc = Math.abs(this.axis.y) * (n === thin ? bias : 1); if (sc > pick) { pick = sc; best = Math.abs(this.axis.y); this.up.copy(this.axis).multiplyScalar(this.axis.y < 0 ? -1 : 1); } }
          this.target.setFromUnitVectors(this.up, _U).multiply(c.q); c.q.slerp(this.target, 1 - Math.exp(-16 * h));
          // (asleep on one that sleeps, or all but: two lying on each other each waited for the other)
          if (best > 0.9995 && (!held || !c.supBy || (!c.supBy.gone && (c.supBy.rest || Math.hypot(c.supBy.vx, c.supBy.vy, c.supBy.vz) < 0.5)))) { c.q.copy(this.target); const q = c.q; c.y = (Number.isFinite(gy) ? gy : -60) + (Math.abs(2 * (q.x * q.y + q.w * q.z)) * c.s[0] + Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)) * c.s[1] + Math.abs(2 * (q.y * q.z - q.w * q.x)) * c.s[2]) * 0.5; c.rest = true; c.vx = c.vy = c.vz = 0; c.w[0] = c.w[1] = c.w[2] = 0; }
        }
      }
    }
    // still for a while (resting on others in a heap, never quite touching the ground's own test): asleep where it is (2026-11-23: a wall's
    // rubble in heaps took eight seconds to sleep, every piece of it tested against its neighbours all that time)
    if (!c.rest && (c.floorAt === c.age || (c.supBy && c.supBy.rest && !c.supBy.gone)) && Math.hypot(c.vx, c.vz) < 0.25 && Math.abs(c.vy) < 0.8 && Math.abs(c.w[0]) + Math.abs(c.w[1]) + Math.abs(c.w[2]) < 3) { c.still = (c.still || 0) + dt; if (c.still > 0.6) { c.rest = true; c.vx = c.vy = c.vz = 0; c.w[0] = c.w[1] = c.w[2] = 0; } } else c.still = 0; // (free fall can't stay that slow that long)
    if (c.age > 12 || c.y < -80) c.rest = true;
  },
};

// Narrow integration points. No patches to the approved clips or their evaluator.
{
  const animate = Player.animate, render = Player.render, eAnimate = Enemy.prototype.animate, eRender = Enemy.prototype.render, springHit = Enemy.prototype.hitSpring;
  Player.animate = function (dt) {
    if (typeof ClubSlice !== 'undefined' && ClubSlice.on && this.smear) {
      // Player.animate still solves the live skeleton. Route its generic trail write through the club sampler for both heroes.
      const smear = this.smear, push = smear.push;
      smear.push = () => {};
      try { animate.call(this, dt); } finally { smear.push = push; }
      ClubSlice.sampleTrail(this, push);
      Embodied.step(this, dt);
      return;
    }
    animate.call(this, dt); Embodied.step(this, dt);
    if (VeeMove.on(this)) VeeMove.afterSolve(this, dt);
    if (Embodied.on(this) && this.def.blade && this.embodied?.active) {
      const h = this.smear.hist[this.smear.hist.length - 1], J = this.embodied.joints;
      if (h && h.t === this.time) { h.hx = J.haR.x; h.hy = J.haR.y; h.hz = J.haR.z; h.tx = J.tip.x; h.ty = J.tip.y; h.tz = J.tip.z; }
    }
  };
  Player.render = function () { return Embodied.draw(this, render); };
  Enemy.prototype.animate = function (dt) { eAnimate.call(this, dt); if (!this.remote) Embodied.step(this, dt); };
  Enemy.prototype.render = function () {
    if (!Embodied.on(this) || !Reactive.victimScale() || this.inBody() || this.dead) return Embodied.draw(this, eRender);
    // The separate decorative twist is a flinch too. Keep its decay for a scale change, but draw the moving body without it.
    const twist = (this.twist || 0) * Math.exp(-Math.min(.05, Math.max(0, Time.real - (this.twistT ?? Time.real))) * 12); this.twist = 0;
    try { return Embodied.draw(this, eRender); } finally { this.twist = twist; }
  };
  Enemy.prototype.hitSpring = function (h, x, z) {
    // Keep the original gameplay joints too: a caster's projectile origin reads them after a hit.
    const r = springHit.call(this, h, x, z);
    Embodied.receive(this, x, z, h.power || 1, ((h.y ?? this.y + this.h * 0.65) - this.y) / this.h); return r;
  };
  const answer = Combat.answer;
  Combat.answer = function (s, carried) {
    const result = answer.call(this, s, carried);
    Embodied.receive(Player, s.x - s.fx, s.z - s.fz, s.weight === 'heavy' ? 2.5 : 1, 0.65, true);
    const point = ContactRig.parryActive ? ContactRig.parryPoint : s;
    ImpactScore.emit('parry', point.x, point.y, point.z, s.x - s.fx, s.y - s.fy, s.z - s.fz, s.weight === 'heavy' ? 2 : 1);
    return result;
  };
  const hurt = Player.takeHit, blast = Gun.blast;
  Player.takeHit = function (s) {
    const hp = this.hp, over = this.over, r = hurt.call(this, s);
    if (this.hp < hp || this.over < over) Embodied.receive(this, this.x - s.fx, this.z - s.fz, s.weight === 'heavy' ? 2.5 : 1, 0.65);
    return r;
  };
  Gun.blast = function (P, form, breaker, damage, shells = 0) {
    const r = blast.call(this, P, form, breaker, damage, shells);
    // (a loaded blast, two shells and more, has its recoil in Heavy.pose already: here only the brace, not a second throw of the chest; 2026-11-26)
    Embodied.receive(P, -Math.sin(P.yaw), -Math.cos(P.yaw), P.heavy && shells >= 2 ? 0.7 : 0.8 + Math.min(1.5, Math.sqrt(shells || 1) * 0.4), 0.65, true, false); return r;
  };
  const takeHit = Enemy.prototype.takeHit;
  Enemy.prototype.takeHit = function (h) {
    const hp = this.hp; const result = takeHit.call(this, h);
    if (!this.remote && this.hp < hp) ImpactScore.emit('hit', this.x, h.y ?? this.y + this.h * 0.6, this.z, h.dir ? h.dir[0] : 0, 0.15, h.dir ? h.dir[1] : 1, h.power || 1, 'stone', false, this);
    return result;
  };
  const realTick = FX.realTick, reset = FX.reset;
  FX.realTick = function (dt) { const r = realTick.call(this, dt); ImpactScore.flush(dt); return r; };
  FX.reset = function (...a) { Embodied.reset(); return reset.apply(this, a); };
}
