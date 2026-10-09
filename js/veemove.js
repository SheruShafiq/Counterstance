// ─── Counterstance · Vee's motion pass (CS-207, 2026-10-09; the user's sheets, the wife's pages, docs/VEE_MOTION.md) ─────────────────
// The user, 2026-10-09: "Alright let's start building what we can in whatever order you think is best, I want you to extensively review
// every single animation from all sides and prespectives". Everything settled in the info dump that's a pose or a body's motion, laid over
// the shared body (player.js, movement.js, anims.js) through her definition's hooks (`pose`, `render`, `postUpdate`), and only while
// pause → Try options → Vee → Motion pass is on (rule 15: off by default until the user plays it). What it is:
//   the sword at her waist   a scabbard on her left hip, always (§2: "Sheethe has to be on her waist"); the sword in it, or in her hands
//   three grips              sheathed out of a fight, the blade reversed along her forearm in one ("the reverse grip", the wife's page:
//                            "Sword held behind VEE at all times while walking"), forward once she cuts (§9, settled); switched by what's
//                            happening, and by hand on R (§2: "automatic and optional key")
//   the idle ladder          the blade upright by her head, then the sheathe, then standing sheathed, breathing (the wife's idle ①); then
//                            leaning on the sword (her idle ②), her hair, and now and then her dance (the wife's page: "a dance she does all
//                            the time"); hurt, she leans on the sword and breathes hard (§3)
//   walking and running      each grip its own arms (§11: the user's sketches); the faster, the further she leans and the arms reach back
//   the air                  rising long, a float at the top, falling open with the arms up for balance; windmilling arms past the knees'
//                            height, desperate past the deadly one (§11, settled: "the fall that warns"); the landing slide's tuck when
//                            armed (§6); Superman's rise out of a charged jump (§5)
//   the slide                the knee slide in five parts: the tuck, the drop, the ride, the exits, the blade's tip dragging (§6)
//   the dash                 one push and a glide in a sprinter's drive (§5: "All dashes start with a none leg work pose"); the backstep
//                            leaning back as she glides away
//   the dive                 a drop into it, the legs split (the user's sketch), the blade point-down
//   the charged jump         Pitou's coil: a deep squat, knees wide, a hand on the roof, the blade's point stabbed beside her (§7)
// Frames: the hands are placed in the chest's frame round the neck (anims.js); `toChest` turns a point in the world into that frame from the
// last solve, so a hand lands on her scabbard or the roof exactly (one frame late, unseen). Nothing here changes what hits or when.
'use strict';

const VM = {
  SHEATHE_AFTER: 5, // calm (s), and she puts the blade away
  REVERSE_AFTER: 1.6, // after her last cut (s), the blade back along her forearm
  THREAT: 14, // m: anyone this close and the blade is out
  DRAW_T: 0.3, SHEATHE_T: 1.25, FLIP_T: 0.24,
  LEAN_AT: 9, HAIR_AT: 20, GOOFY_AT: 31, LADDER: 42, // calm seconds, sheathed: the idle ladder's steps (then round again)
  KNEES: 5.5, DEADLY: 26, // m of fall: where the knees give, where it hurts (GDD 1.5)
};
const VG = { SHEATH: 1, REV: 2, FWD: 3 }; // her grip (Partner reads vGrip from the snapshot)
// a layer of only the channels it names (PD fills every channel from the base pose: mixed whole, an arm layer froze her legs)
const vLayer = (o) => { const q = PD(o), r = {}; for (const k in o) r[k] = q[k]; return r; };
// arm layers, degrees (anims.js channels); the hands that rest on something are placed by toChest instead
const VA = {
  // the reversed blade along the back of her forearm, standing up behind her elbow (the wife: "Load of the sword being carried by forearm
  // muscles and triceps"): the hand low at her right hip, the elbow a little out
  rev: vLayer({ rR: 0.18, aR: 104, yR: -0.56, bY: 164, bP: 54, bR: 90, eR: -18, grip: 0 }),
  // sheathed: her right arm loose at her side
  loose: vLayer({ rR: 0.1, aR: 96, yR: -0.62, bY: 20, bP: -60, bR: 0, grip: 0 }),
  // the wife's idle ②, leaning back on the sword, its point on the roof ahead of her right foot
  lean: vLayer({ hy: -0.06, hx: 0.03, lean: -9, yaw: 8, cYaw: -4, roll: -3, pR: 5, hdP: 14, rR: 0.34, aR: 30, yR: -0.6, bY: 14, bP: -82, bR: 0, grip: 0, eR: 0, fRx: 0.15, fRz: 0.08, fLx: -0.13, fLz: -0.1, fRa: 10, fLa: -12 }),
};
const _vmA = new THREE.Vector3(), _vmB = new THREE.Vector3(), _vmM = new THREE.Matrix4(), _vmX = new THREE.Vector3(), _vmY = new THREE.Vector3(), _vmZ = new THREE.Vector3(), _vmO = [0, 0, 0];

const VeeMove = {
  on(e) { return !!e && e.hero === 'vee' && e === Player && Variant.is('veeMotion', 'on'); },
  st(e) { return e.vm || (e.vm = { calm: 0, lastCut: -9, tr: null, ladder: 0, act: null, acts: 0, wasState: '', exit: null, apex: 0, wind: 0, dashIn: false, slideIn: 0, breath: 0, sparkT: 0, w: { idle: 0, loco: 0, air: 0 } }); },

  // ── the frames ──
  // a world point → the chest's frame round the neck (from the last solve): [r, a, y] for rR/aR/yR
  toChest(e, x, y, z, out = _vmO) { const J = e.J; if (!J || !J.neck) { out[0] = 0.2; out[1] = 0; out[2] = -0.5; return out; } const dx = x - J.neck.x, dz = z - J.neck.z, rx = dx * J.cRt.x + dz * J.cRt.z, fz = dx * J.cF.x + dz * J.cF.z; out[0] = Math.hypot(rx, fz); out[1] = Math.atan2(rx, fz); out[2] = y - J.neck.y; return out; },
  // the scabbard's mouth on her left hip, and its line back to the tip (the hips' frame: they twist with p.yaw)
  hip(e, pose, mouth, dir) {
    const J = e.J, yw = e.yaw + (pose.yaw || 0), F0 = Math.sin(yw), F2 = Math.cos(yw), R0 = -Math.cos(yw), R2 = Math.sin(yw), s = e.scale || 1;
    mouth.set(J.hip.x - R0 * 0.135 * s + F0 * 0.075 * s, J.hip.y - 0.03 * s, J.hip.z - R2 * 0.135 * s + F2 * 0.075 * s);
    const tilt = clamp((pose.lean || 0) * 0.7, -0.35, 0.9), a = 0.64 - tilt, ca = Math.cos(a), sa = Math.sin(a); // ~30° under level, less as she leans
    dir.set(-F0 * ca * 0.97 - R0 * 0.24, -sa, -F2 * ca * 0.97 - R2 * 0.24).normalize(); // back, down, a little out
    if (typeof World !== 'undefined') { const gy = World.groundAt(mouth.x, mouth.z, mouth.y + 0.2), tipY = mouth.y + dir.y * 1.02 * s; if (tipY < gy + 0.04) { dir.y = Math.min(0.3, (gy + 0.04 - mouth.y) / (1.02 * s)); const hz = Math.sqrt(Math.max(0.01, 1 - dir.y * dir.y)) / Math.hypot(dir.x, dir.z); dir.x *= hz; dir.z *= hz; } }
    return mouth;
  },
  // put a hand on a world point: R or L channels
  handTo(e, p, side, x, y, z, w) { const c = this.toChest(e, x, y, z); const k = side; p['r' + k] = lerp(p['r' + k], c[0], w); p['a' + k] = lerp(p['a' + k], c[1], w); p['y' + k] = lerp(p['y' + k], c[2], w); },
  mixPose(p, q, w) { if (w <= 0) return; for (const c in q) if (typeof q[c] === 'number' && c !== 'sq' && c !== 'flip') p[c] = lerp(p[c], q[c], w); },

  // ── every frame, after the body's own update (postUpdate): the grip, the ladder's clock, the slide's exit ──
  update(P, dt) {
    if (!this.on(P)) { if (P.vGrip) P.vGrip = 0; return; }
    const m = this.st(P); if (!P.vGrip) P.vGrip = VG.SHEATH;
    const cutting = P.state === 'attack' || P.state === 'wheel' || P.state === 'wheelCharge' || P.state === 'iaiCharge' || P.state === 'iai' || P.state === 'gather' || P.state === 'release' || P.state === 'heroLand' || P.state === 'dive' || P.state === 'strain' || (P.parryWin > 0) || P.guarding || Input.held('attack');
    if (cutting) m.lastCut = P.time;
    const threat = typeof nearestThreat === 'function' && nearestThreat(P, VM.THREAT);
    const calmNow = !cutting && !threat && P.state !== 'hurt', leaning = (m.act && m.act.k === 'lean') || P.time - (m.leanAt ?? -9) < 0.15;
    // a charged jump's take-off (for Superman's rise): the charge it had the frame before it left
    const charging = !!(P.jumpCharging && P.jumpCharging());
    if (charging) m.jc = Math.max(P.jumpCharge || 0, (P.jumpTier || 0) > 0 ? 1 : 0);
    if (P.onGround) { m.sup = false; if (!charging) m.jc = 0; } else { if (m.wasGround && P.vy > 8 && (m.jc || 0) > 0.3) m.sup = true; m.jc = 0; }
    m.wasGround = P.onGround;
    m.calm = calmNow ? m.calm + dt : 0;
    // the grip: a cut or a parry takes the blade forward at once (the cut's own first frames are the draw: never slower, rule 6); after it,
    // back along the forearm; calm long enough, home in the scabbard. R puts it away or takes it out by hand.
    const revParry = m.parryFrom === VG.REV && P.time - (m.parryAt ?? -9) < 0.45 && P.state !== 'attack'; // (the wife's prototype: the reversed blade takes it, then spins into her two hands)
    if (m.parryFrom === VG.REV && !revParry && P.vGrip === VG.REV && P.time - (m.parryAt ?? -9) < 0.8) { m.parryFrom = 0; this.grip(P, VG.FWD, 'flip'); m.lastCut = P.time; }
    if (cutting && P.vGrip !== VG.FWD && !revParry && !(m.tr && m.tr.how === 'flip')) this.grip(P, VG.FWD, P.vGrip === VG.SHEATH ? 'snapDraw' : 'snap');
    else if (!cutting && P.vGrip === VG.FWD && P.time - m.lastCut > VM.REVERSE_AFTER && P.state === 'free' && !leaning) this.grip(P, VG.REV, 'flip');
    else if (threat && P.vGrip === VG.SHEATH && P.state === 'free' && !m.tr) this.grip(P, VG.REV, 'draw');
    else if (P.vGrip !== VG.SHEATH && m.calm > VM.SHEATHE_AFTER && P.state === 'free' && P.onGround && !m.tr && !m.act && !leaning && P.hp >= 30) this.grip(P, VG.SHEATH, 'sheathe');
    if (Input.take('reload', 0.1) && P.state === 'free' && !m.tr) { if (P.vGrip === VG.SHEATH) this.grip(P, VG.REV, 'draw'); else { this.grip(P, VG.SHEATH, 'sheathe'); m.calm = VM.SHEATHE_AFTER; } }
    if (m.tr) { m.tr.u += dt / m.tr.T; if (m.tr.swapAt !== undefined && !m.tr.swapped && m.tr.u >= m.tr.swapAt) this.swap(P, m.tr); if (m.tr.u >= 1) { if (!m.tr.swapped) this.swap(P, m.tr); m.tr = null; } }
    // the idle ladder's clock: standing still, sheathed and calm
    const still = P.state === 'free' && P.onGround && Math.hypot(P.vx, P.vz) < 0.5 && !(P.anim.clip && !P.anim.done);
    if (!(still && calmNow)) { m.ladder = 0; if (m.act) this.endAct(P, m); } else if (!m.tr) m.ladder += dt;
    if (still && calmNow && !m.act && !m.tr && P.vGrip === VG.SHEATH) {
      const L = m.ladder % VM.LADDER, was = (m.ladder - dt) % VM.LADDER;
      const at = (t) => L >= t && was < t;
      if (at(VM.LEAN_AT)) this.startAct(P, m, 'lean'); else if (at(VM.HAIR_AT)) this.startAct(P, m, 'hair');
      else if (at(VM.GOOFY_AT)) this.startAct(P, m, cchance(0.1) ? 'dance' : 'stretch'); // (goofy once in ten, the user: "once every 10 times or something")
    }
    if (m.act) { m.act.u += dt / m.act.T; if (m.act.u >= 1) this.endAct(P, m); }
    // the slide's exit: fast, a pop straight up into the run; slow, up through a crouch
    if (m.wasState === 'slide' && P.state !== 'slide') m.exit = { t: 0, fast: Math.hypot(P.vx, P.vz) > 6 };
    if (m.exit) { m.exit.t += dt; if (m.exit.t > 0.32 || P.state !== 'free') m.exit = null; }
    m.wasState = P.state;
  },
  // a change of grip: snap (a cut takes it, the clip does the moving), draw, sheathe, flip (forward ↔ reversed)
  grip(P, to, how) {
    const m = this.st(P), from = P.vGrip;
    if (how === 'snap' || how === 'snapDraw') { P.vGrip = to; m.tr = null; if (how === 'snapDraw') this.drawFx(P); return; }
    const T = how === 'draw' ? VM.DRAW_T : how === 'sheathe' ? VM.SHEATHE_T : VM.FLIP_T;
    m.tr = { how, from, to, u: 0, T, swapAt: how === 'draw' ? 0.38 : how === 'sheathe' ? 0.82 : 0.5, swapped: false };
    if (how === 'flip') Sound.say('swordFlick');
  },
  swap(P, tr) {
    tr.swapped = true; P.vGrip = tr.to;
    if (tr.how === 'draw') this.drawFx(P);
    if (tr.how === 'sheathe') { Sound.say('sheath'); this.hip(P, P.anim.pose, _vmA, _vmB); FX.star(_vmA.x, _vmA.y, _vmA.z, 0.35, { color: '#fff3c8', life: 0.22 }); }
  },
  drawFx(P) { this.hip(P, P.anim.pose, _vmA, _vmB); FX.star(_vmA.x, _vmA.y, _vmA.z, 0.5, { color: '#fff', life: 0.18 }); Sound.say('swordFlick'); },
  startAct(P, m, k) { m.act = { k, u: 0, T: { lean: 7.5, hair: 3.2, dance: 6.4, stretch: 3.4 }[k] }; m.acts++; if (k === 'lean') { P.vGrip = VG.FWD; this.drawFx(P); } },
  endAct(P, m) { if (m.act && m.act.k === 'lean' && P.vGrip === VG.FWD) { P.vGrip = VG.SHEATH; Sound.say('sheath'); } m.act = null; },

  // ── the pose, every frame before the solve (her definition's pose hook) ──
  pose(P, p, dt) {
    if (!this.on(P)) return;
    const m = this.st(P), a = P.anim, own = !!a.clip && !a.done, v = Math.hypot(P.vx, P.vz), t = P.time;
    m.breath += dt * (P.hp < 30 ? 7.5 : 2.6);
    const free = P.state === 'free' && !own, W = m.w;
    // each layer eased in and out (a tenth of a second), so a change of what she's doing never pops: each works on its own copy of the body's
    // pose, mixed back by its weight
    const want = { idle: free && P.onGround && v < 0.8 ? 1 : 0, loco: free && P.onGround && v >= 0.8 ? 1 : 0, air: free && !P.onGround ? 1 : 0 };
    for (const k in want) W[k] = damp(W[k], want[k], want[k] ? 14 : 22, dt);
    const T = m.tgt || (m.tgt = {});
    if (W.idle > 0.002) { copyPose(p, T); this.idle(P, T, m, t); this.mixPose(p, T, W.idle); }
    if (W.loco > 0.002) { copyPose(p, T); this.loco(P, T, m, v, t); this.mixPose(p, T, W.loco); }
    if (W.air > 0.002) { copyPose(p, T); this.air(P, T, m, v, t, dt); this.mixPose(p, T, W.air); }
    if (P.state === 'slide') this.slide(P, p, m, v, t, dt);
    else if (P.state === 'dash' && !own) this.dash(P, p, m);
    else if (P.state === 'dive' && !own) this.dive(P, p, m, v);
    if (free && P.onGround && P.jumpCharging && P.jumpCharging() && v < 3) this.coil(P, p, m, t);
    if (m.exit && free) this.exitSlide(P, p, m);
    if (m.tr) this.transition(P, p, m);
    if (P.state !== 'dash') m.dashIn = false;
    if (P.state !== 'slide') m.slideIn = 0;
  },

  // standing: the grip's arms over the stance, the breath, contrapposto when sheathed; the ladder's acts over everything
  idle(P, p, m, t) {
    const b = Math.sin(m.breath), hurt = P.hp < 30;
    if (P.vGrip === VG.SHEATH) {
      // contrapposto: the weight on the back (left) leg, its hip up, the shoulders tilting against it; the breath lifts the chest and shoulders
      p.hy = -0.05; p.hx = -0.035; p.pR = -d2r(7); p.roll = d2r(4); p.yaw = -d2r(14); p.cYaw = d2r(10); p.lean = d2r(3); p.hdP = d2r(3) - b * 0.012;
      p.fRx = 0.1; p.fRz = 0.14; p.fLx = -0.12; p.fLz = -0.12; p.fRa = d2r(14); p.fLa = -d2r(8);
      p.sR = p.sL = 0.006 + b * 0.007; p.hy += b * 0.006;
      this.mixPose(p, VA.loose, 1); p.aR += b * 0.02;
      this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, 1); p.grip = 0;
    } else {
      this.mixPose(p, VA.rev, 1); p.yR += b * 0.01;
      this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.05, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.05, 0.85);
      p.sR = p.sL = b * 0.006;
    }
    if (hurt) this.leanOnSword(P, p, 1, b, true);
    if (m.act) this.act(P, p, m, t, b);
  },
  // the acts of the ladder: each with its own envelope, any input ends it (update: moving or a press resets the ladder)
  act(P, p, m, t, b) {
    const A_ = m.act, u = clamp01(A_.u), env = (a, z) => Ease.inOutSine(clamp01(Math.min(u / a, (1 - u) / (1 - z))));
    if (A_.k === 'lean') this.leanOnSword(P, p, env(0.1, 0.9), b, false);
    else if (A_.k === 'hair') { // both hands up behind her head to her tie, the elbows out, her head tipped a little; fiddling, then down
      const w = env(0.18, 0.82), f = Math.sin(t * 9) * 0.015 * w;
      this.mixPose(p, { rR: 0.09, aR: d2r(160), yR: 0.1 + f, rL: 0.09, aL: -d2r(158), yL: 0.11 - f, eR: -d2r(70), eL: d2r(70), hdP: d2r(16), grip: 0, sR: 0.02, sL: 0.02 }, w);
    } else if (A_.k === 'stretch') { // the arms up over her head, the back long, up on her toes a moment, then down
      const w = env(0.25, 0.7);
      this.mixPose(p, { rR: 0.06, aR: d2r(20), yR: 0.42, rL: 0.06, aL: -d2r(20), yL: 0.42, lean: -d2r(6), hdP: -d2r(14), hy: 0.02, tR: 0.35, tL: 0.35, grip: 0, sR: 0.03, sL: 0.03 }, w);
    } else if (A_.k === 'dance') this.dance(P, p, env(0.08, 0.9), t);
  },
  // the wife's idle ②: "Slight lean back to portray putting weight on the sword. Head slightly bent forward. One arm straight and on the
  // sword handle. Other arm bent at the elbow with hand placed on the sheath." The blade's point on the roof ahead of her right foot.
  leanOnSword(P, p, w, b, hurt) {
    if (w <= 0) return;
    this.mixPose(p, VA.lean, w);
    if (P.J) { const len = (P.build.blade || 1) * (p.bK ?? 1), hy = P.J.haR.y - World.groundAt(P.J.haR.x, P.J.haR.z, P.J.haR.y); p.bP = lerp(p.bP, -Math.asin(clamp(hy / len, 0, 1)), w); } // (the point on the roof, never in it)
    if (hurt) { p.lean = lerp(p.lean, d2r(14), w); p.hdP = lerp(p.hdP, d2r(26) + b * 0.06, w); p.hy = lerp(p.hy, -0.12 - Math.abs(b) * 0.02, w); }
    this.st(P).leanAt = P.time; p.sR = lerp(p.sR, 0.01 + b * (hurt ? 0.02 : 0.006), w);
    this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.03, _vmA.z + _vmB.z * 0.06, w);
    if (P.vGrip !== VG.FWD && w > 0.5) { P.vGrip = VG.FWD; this.drawFx(P); } // (out of the scabbard to lean on: hurt, she stays on it)
  },
  // the wife's dance: "Hips and shoulders move parallel to one another. Legs stay facing forward and barely sway with the hips. Head slightly
  // extruded forward, while chin moves closer to chest. Making neck appear shorter." The arms bent, hands up by her shoulders; the shoulders
  // up in turn; the torso rocking side to side as one block (the opposite of her contrapposto: that's why it reads silly)
  dance(P, p, w, t) {
    if (w <= 0) return;
    const ph = t * TAU * 1.7, s = Math.sin(ph), s2 = Math.abs(Math.sin(ph));
    this.mixPose(p, { hy: -0.04 + 0.012 * s2, hx: 0.05 * s, roll: d2r(14) * s, pR: d2r(13) * s, yaw: 0, cYaw: d2r(12) * s, lean: d2r(2), hdP: d2r(26), hdY: 0,
      rR: 0.16, aR: d2r(30), yR: -0.06, rL: 0.16, aL: -d2r(30), yL: -0.06, eR: d2r(10), eL: -d2r(10), grip: 0,
      sR: 0.045 * Math.max(0, s), sL: 0.045 * Math.max(0, -s), fRx: 0.12, fRz: 0.03, fLx: -0.12, fLz: -0.03, fRa: 0, fLa: 0 }, w);
  },

  // moving: the grip's arms over the gait; the faster, the further she leans and the further the arms reach back (the user's run sketch:
  // "the faster you go, the more she leans forward, arms extend further")
  loco(P, p, m, v, t) {
    const sw = Math.cos(P.runPhase || 0), run = sstep(3.5, 7, v), fast = sstep(7.2, 16, v), rush = P.rush ? sstep(MV.SPRINT, MV.SPRINT + 5, v) : 0;
    p.lean += fast * d2r(14) + rush * d2r(6);
    const back = Math.max(fast, rush);
    if (P.vGrip === VG.SHEATH) {
      this.hip(P, p, _vmA, _vmB);
      // the left hand pins the scabbard (walk, jog); running, the right comes over to the hilt too (the user: "the second hand also holds hilt")
      this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, 1 - back);
      const hx = _vmA.x - _vmB.x * 0.14, hy = _vmA.y - _vmB.y * 0.14 + 0.02, hz = _vmA.z - _vmB.z * 0.14; // the hilt, out of the mouth
      this.mixPose(p, { rR: 0.2, aR: d2r(96 + 34 * sw), yR: -0.58 + 0.03 * Math.abs(sw), grip: 0 }, 1 - run);
      if (run > 0) this.handTo(P, p, 'R', hx, hy, hz, run * (1 - back));
      p.grip = 0;
    } else if (P.vGrip === VG.REV) {
      this.mixPose(p, VA.rev, 1); p.aR += d2r(8) * sw * (1 - run); p.yR += 0.02 * sw;
      this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.05, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.05, 1 - run);
      if (run > 0) this.mixPose(p, { rL: 0.22 + 0.06 * Math.max(0, -sw), aL: d2r(-60 - 40 * sw), yL: -0.42 + 0.08 * sw }, run * (1 - back)); // the free arm pumps
      // fast: the blade streams back off the forearm, level behind her
      this.mixPose(p, { bP: d2r(lerp(68, 8, back)), bY: d2r(182) }, back);
    }
    // the top of it: both arms back, the reversed blade (or the sheath's hilt) trailing (the user's sketches: "arms extend further")
    if (back > 0) this.mixPose(p, { rR: 0.3 + 0.04 * sw, aR: d2r(148 + 8 * sw), yR: -0.42 - 0.06 * sw, rL: 0.3 - 0.04 * sw, aL: -d2r(148 - 8 * sw), yL: -0.42 + 0.06 * sw, eR: d2r(25), eL: -d2r(25), grip: 0, hdP: -d2r(30), bP: d2r(8 + 6 * sw) }, back);
  },

  // the air: rising long, a float at the top, falling open, the arms up for balance; past the knees' height the arms windmill (the fall that
  // warns, §11), desperate past the deadly height; armed for a landing slide, the tuck (§6); out of a charged jump, Superman's rise (§5)
  air(P, p, m, v, t, dt) {
    const vy = P.vy, rise = sstep(3, 8, vy), fall = sstep(-2.5, -9, vy), top = 1 - Math.max(rise, fall), stride = sstep(3, 7, v);
    const gY = World.groundAt(P.x, P.z, P.y + 0.1), drop = Math.max(0, (P.apexY ?? P.y) - gY);
    const q = {
      hy: 0, lean: d2r(lerp(4, 10, stride)) - fall * d2r(6), hdP: fall * d2r(26) - rise * d2r(4), roll: 0,
      // the legs: trailing long and pointed on the way up, the knees up at the top, bent and a little apart coming down (out of a run, a stride)
      fRx: 0.11, fLx: -0.11,
      fRz: lerp(0.02, 0.26, stride) * (1 - rise) - rise * 0.06 + top * 0.1, fRy: rise * 0.12 + top * 0.42 + fall * 0.16, tR: rise * 0.7 + fall * 0.2,
      fLz: lerp(-0.04, -0.3, stride) - rise * 0.18 + top * 0.04, fLy: rise * 0.2 + top * 0.38 + fall * 0.22, tL: rise * 0.8 + fall * 0.25,
      // the arms: low on the way up, spreading at the top, out and rising as she falls
      rR: lerp(0.24, 0.44, top + fall), aR: d2r(lerp(70, 92, fall)), yR: lerp(-0.5, -0.18, top) + fall * 0.2,
      rL: lerp(0.24, 0.44, top + fall), aL: -d2r(lerp(70, 92, fall)), yL: lerp(-0.5, -0.18, top) + fall * 0.22, grip: 0,
    };
    this.mixPose(p, q, 1);
    // the blade: reversed, along the forearm; forward, held out like a tightrope walker's pole; sheathed, a hand pinning the scabbard
    if (P.vGrip === VG.REV) this.mixPose(p, { bY: d2r(182), bP: d2r(60), bR: d2r(90) }, 1);
    else if (P.vGrip === VG.FWD) this.mixPose(p, { bY: d2r(95), bP: d2r(-4), bR: 0 }, 1);
    else { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, 1 - fall * 0.6); }
    // Superman (§5): out of a charged jump, rising fast: dead straight, the arms down along her sides, the legs together, toes pointed
    const sup = m.sup ? sstep(1, 6, vy) : 0;
    if (sup > 0) this.mixPose(p, { lean: 0, hdP: -d2r(6), rR: 0.11, aR: d2r(96), yR: -0.64, rL: 0.11, aL: -d2r(96), yL: -0.64, fRz: 0.0, fLz: 0.0, fRx: 0.05, fLx: -0.05, fRy: 0.02, fLy: 0.02, tR: 0.9, tL: 0.9, bY: d2r(180), bP: d2r(-84) }, sup);
    // the fall that warns: falling past the knees' height, the arms windmill; past the deadly height, faster, the legs kicking
    const warn = fall * sstep(VM.KNEES - 0.5, VM.KNEES + 1.5, drop) * (P.slideArmed ? 0 : 1), dead = sstep(VM.DEADLY - 3, VM.DEADLY + 3, drop);
    if (warn > 0) {
      m.wind += (9 + 9 * dead) * dt;
      const th = m.wind, r = 0.36, fz = r * Math.cos(th), fy = r * Math.sin(th) - 0.06, fz2 = r * Math.cos(th + Math.PI), fy2 = r * Math.sin(th + Math.PI) - 0.06;
      this.mixPose(p, { rR: Math.hypot(0.26, fz), aR: Math.atan2(0.26, fz), yR: fy, rL: Math.hypot(0.26, fz2), aL: Math.atan2(-0.26, fz2), yL: fy2, hdP: d2r(30), lean: d2r(-4) }, warn);
      if (dead > 0) { const k = Math.sin(t * 14); this.mixPose(p, { fRy: 0.2 + 0.18 * k, fLy: 0.2 - 0.18 * k, fRz: 0.1 * k, fLz: -0.1 * k }, warn * dead); }
    } else m.wind = 0;
    // armed for the landing slide (§6): the knees up to her chest, a lean back, a hand reaching down for the roof
    if (P.slideArmed) this.mixPose(p, { fRy: 0.48, fLy: 0.44, fRz: 0.16, fLz: 0.04, lean: -d2r(8), hdP: d2r(18), rL: 0.24, aL: -d2r(40), yL: -0.78, tR: -0.2, tL: 0.2 }, Math.max(0.4, fall + top));
  },

  // the slide (§6): the knee slide; the drop into it, the ride alive (speed, slope, steer, the ground's judder, rising as it slows), the blade's
  // tip dragging in sparks
  slide(P, p, m, v, t, dt) {
    const u = clamp01(P.stateT / 0.14), drop = Ease.outCubic(u), k = clamp01(v / 14), endk = 1 - sstep(MV.SLIDE_END + 0.5, MV.SLIDE_END + 3.5, v);
    m.bank = damp(m.bank || 0, clamp(-(m.yawRate || 0) * v * 0.012, -0.28, 0.28), 8, dt);
    m.yawRate = dt > 0 ? wrapAngle(P.yaw - (m.lastYaw ?? P.yaw)) / dt : 0; m.lastYaw = P.yaw;
    const g = World.slopeAt(P.x, P.z, P.y), downhill = Math.max(0, -(P.vx * g[0] + P.vz * g[1]) / Math.max(1, v));
    const q = {
      // the right leg out ahead along the roof, toes up; the left folded under her, on its shin; the hips low, leaning back
      hy: -0.6 + 0.12 * (1 - k) + endk * 0.1 + Math.sin(t * 37) * 0.004 * k - 0.06 * Math.sin(Math.PI * u) * (1 - u * 0.4),
      hz: -0.04, hx: 0.02, pR: d2r(7), lean: -d2r(10) - k * d2r(20) - downhill * d2r(12) + endk * d2r(16), roll: d2r(4) + m.bank, yaw: -d2r(8), cYaw: d2r(8),
      hdP: d2r(16) + k * d2r(6), hdY: 0,
      fRx: 0.07, fRz: 0.84 + 0.04 * k, fRy: 0.03, tR: -0.35, kR: 0,
      fLx: -0.17, fLz: -0.24, fLy: 0.02, tL: 0.95, kL: d2r(-12),
      // the free arm out and back for balance, the fingertips down toward the roof
      rL: 0.44, aL: -d2r(108), yL: -0.5, eL: d2r(30), grip: 0,
    };
    this.mixPose(p, q, drop);
    // the blade: forward or reversed, trailing low behind her, its tip on the roof; sheathed, her right hand pins the hilt at her hip
    if (P.vGrip === VG.SHEATH) { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'R', _vmA.x - _vmB.x * 0.12, _vmA.y + 0.03, _vmA.z - _vmB.z * 0.12, drop); }
    else {
      const len = (P.build.blade || 1) * (p.bK ?? 1), hy = P.J ? P.J.haR.y - World.groundAt(P.J.haR.x, P.J.haR.z, P.J.haR.y) : 0.4; // the tip on the roof, never through it
      this.mixPose(p, { rR: 0.36, aR: d2r(116), yR: -0.48, bY: d2r(170), bP: -Math.asin(clamp((hy - 0.025) / len, 0, 0.95)), bR: P.vGrip === VG.REV ? d2r(90) : 0, eR: d2r(20) }, drop);
    }
    // the tip on the roof: sparks off the steel, a hot scrape line behind it (its own sound: Sound.say('bladeDrag'), when it exists)
    if (P.vGrip !== VG.SHEATH && P.J && v > 3 && Settings.get('motionFx') > 0) {
      const tp = P.J.tip, gy = World.groundAt(tp.x, tp.z, tp.y + 0.3);
      if (tp.y - gy < 0.12) {
        m.sparkT -= dt;
        if (m.sparkT <= 0) { m.sparkT = 0.03; FX.spark(tp.x, gy + 0.02, tp.z, -P.vx * crand(0.3, 0.6) + crand(-1, 1), crand(1, 3.5), -P.vz * crand(0.3, 0.6) + crand(-1, 1), { color: COL.gold, life: crand(0.15, 0.35) }); }
        if (m.tipPt && v > 3) FX.slashLine(m.tipPt[0], gy + 0.025, m.tipPt[1], tp.x, gy + 0.025, tp.z, { color: '#ffd28a', width: 0.02, life: 0.35 });
        m.tipPt = m.tipPt || [0, 0]; m.tipPt[0] = tp.x; m.tipPt[1] = tp.z;
      } else m.tipPt = null;
    }
  },
  // out of the slide: fast, the folded leg pushes and she pops straight into the run; slow, she rises through a crouch and settles
  exitSlide(P, p, m) {
    const e = m.exit, u = clamp01(e.t / (e.fast ? 0.18 : 0.3)), w = 1 - Ease.inOutSine(u);
    if (e.fast) this.mixPose(p, { hy: -0.3, lean: d2r(30), fLz: -0.35, fLy: 0.04, tL: 0.8 }, w);
    else this.mixPose(p, { hy: -0.36, lean: d2r(18), hdP: d2r(10), fRz: 0.24, fLz: -0.2, rL: 0.38, aL: -d2r(70), yL: -0.42 }, w);
  },

  // the dash (§5): one push off the back foot, then a glide a few centimetres up, no steps: the sprinter's drive (the three photos: one line
  // from the back toe to the head, the back leg straight, the front thigh level, the arms opposite, the back arm thrown high behind her: with
  // the sword in it the blade sweeps up behind her, the user's own sketch). The backstep: leaning back as she glides away.
  dash(P, p, m) {
    const u = clamp01(P.stateT / 0.05), w = Ease.outCubic(u);
    if (!m.dashIn) { m.dashIn = true; if (P.onGround && !P.backstep && P.J) FX.dust(P.J.ftL.x, P.y, P.J.ftL.z, 4, { dir: [-P.vx * 0.05, -P.vz * 0.05], speed: 2.5, size: [0.15, 0.35] }); }
    if (P.backstep) this.mixPose(p, { hy: 0.02, hz: 0.07, lean: -d2r(32), hdP: d2r(18), fRx: 0.1, fRz: 0.22, fRy: 0.05, fLx: -0.1, fLz: 0.12, fLy: 0.04, tR: -0.2, tL: -0.1, rR: 0.36, aR: d2r(40), yR: -0.32, rL: 0.34, aL: -d2r(40), yL: -0.3, grip: 0 }, w);
    else {
      this.mixPose(p, {
        hy: 0.03, hz: 0.05, lean: d2r(44), roll: 0, yaw: d2r(6), cYaw: -d2r(6), hdP: -d2r(30),
        fRx: 0.1, fRz: 0.36, fRy: 0.42, tR: 0.15, kR: 0, // the front thigh up, level
        fLx: -0.1, fLz: -0.62, fLy: 0.16, tL: 0.95, // the back leg straight behind, the toes pointed
        rR: 0.3, aR: d2r(158), yR: -0.12, eR: d2r(60), // the sword arm thrown back and high
        rL: 0.24, aL: -d2r(14), yL: -0.22, eL: 0, grip: 0, // the free arm forward, bent
      }, w);
      if (P.vGrip === VG.REV) this.mixPose(p, { bY: d2r(162), bP: d2r(30), bR: d2r(90) }, w);
      else if (P.vGrip === VG.FWD) this.mixPose(p, { bY: d2r(178), bP: d2r(36) }, w);
      else { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, w * 0.6); }
    }
  },

  // the dive: pitched over in a tenth of a second, then alive: the legs split (the user's sketch from below: one down, the other's knee out),
  // tighter and longer the faster she falls, the blade point-down in both hands
  dive(P, p, m, v) {
    const u = clamp01(P.stateT / 0.1), w = Ease.outCubic(u), k = clamp01(-P.vy / 40);
    this.mixPose(p, { lean: d2r(16 - 6 * k), rR: 0.36, rL: 0.3, aR: d2r(16), bY: d2r(14), fRx: 0.08, fRz: 0.0, fRy: -0.02, tR: 0.9, fLx: -0.34 + 0.08 * k, fLz: 0.08, fLy: 0.44 - 0.1 * k, tL: 0.5, kL: -d2r(70), hdP: d2r(28) }, w);
  },

  // Pitou's coil (§7): a deep squat, the knees wide and high, the free hand flat on the roof between her feet, the head low; the blade's point
  // stabbed into the roof beside her (forward or reversed); deeper with the charge, trembling with it
  coil(P, p, m, t) {
    const c = Math.max(P.jumpCharge || 0, 0) + Math.min(3, P.jumpTier || 0) * 0.12, w = 0.6 + 0.4 * clamp01(c * 2);
    this.mixPose(p, { hy: -0.62 - 0.06 * c + Math.sin(t * 40) * 0.004 * c, hz: 0.0, lean: d2r(58), yaw: 0, cYaw: 0, roll: 0, hdP: d2r(4), hdY: 0,
      fRx: 0.3, fRz: 0.02, fLx: -0.3, fLz: -0.02, fRa: d2r(30), fLa: -d2r(30), kR: d2r(50), kL: -d2r(50), tR: 0.35, tL: 0.35 }, w);
    if (P.J) {
      const F0 = Math.sin(P.yaw), F2 = Math.cos(P.yaw), R0 = -Math.cos(P.yaw), R2 = Math.sin(P.yaw), gy = World.groundAt(P.x, P.z, P.y + 0.3);
      this.handTo(P, p, 'L', P.x + F0 * 0.2 - R0 * 0.04, gy + 0.05, P.z + F2 * 0.2 - R2 * 0.04, w); p.grip = 0;
      if (P.vGrip === VG.SHEATH) this.handTo(P, p, 'R', P.x + F0 * 0.2 + R0 * 0.06, gy + 0.05, P.z + F2 * 0.2 + R2 * 0.06, w);
      else { // the hand beside her right knee, the blade's point down into the roof
        this.handTo(P, p, 'R', P.x + F0 * 0.12 + R0 * 0.42, gy + 0.62, P.z + F2 * 0.12 + R2 * 0.42, w);
        const len = (P.build.blade || 1) * (p.bK ?? 1), hy = P.J.haR.y - gy; p.bY = lerp(p.bY, d2r(70), w); p.bP = lerp(p.bP, -Math.asin(clamp((hy - 0.0) / len, 0, 1)), w); p.bR = lerp(p.bR, 0, w);
      }
    }
  },

  // a change of grip, moving the hands: the draw (the right hand to the hilt at her hip, out across her body), the sheathe (the blade up by
  // her head a beat, the wife's idle ① and the user's "BASE", then across her body, the point to the scabbard's mouth, slid home, a click),
  // the flip (the blade turned once round her hand, forward to reversed or back)
  transition(P, p, m) {
    const T = m.tr, u = clamp01(T.u); this.hip(P, p, _vmA, _vmB);
    const hx = _vmA.x - _vmB.x * 0.14, hy = _vmA.y - _vmB.y * 0.14 + 0.02, hz = _vmA.z - _vmB.z * 0.14;
    if (T.how === 'draw') {
      if (u < 0.38) { const w = Ease.inOutSine(u / 0.38); this.handTo(P, p, 'R', hx, hy, hz, w); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.05, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.05, w); }
      else { const w = 1 - Ease.outCubic((u - 0.38) / 0.62); this.handTo(P, p, 'R', hx, hy, hz, w * 0.6); p.bY = lerp(p.bY, -d2r(150), w * 0.7); }
    } else if (T.how === 'sheathe') {
      const up = Ease.inOutSine(clamp01(u / 0.22)) * (1 - Ease.inOutSine(clamp01((u - 0.36) / 0.16)));
      this.mixPose(p, { rR: 0.24, aR: d2r(34), yR: 0.08, bY: d2r(14), bP: d2r(84), bR: d2r(80), grip: 0, eR: d2r(10) }, up); // the blade upright beside her head, the fist at her ear
      const across = Ease.inOutSine(clamp01((u - 0.4) / 0.24)) * (1 - Ease.inOutSine(clamp01((u - 0.9) / 0.1)));
      if (across > 0) {
        const slide = Ease.inOutSine(clamp01((u - 0.62) / 0.2)), back = 0.62 - 0.5 * slide; // the hilt runs back along the scabbard's line
        this.handTo(P, p, 'R', _vmA.x - _vmB.x * back * 0.4, _vmA.y - _vmB.y * back * 0.4 + 0.02, _vmA.z - _vmB.z * back * 0.4, across);
        this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.04, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.04, across);
        const bd = this.toChest(P, P.J.neck.x + _vmB.x, P.J.neck.y + _vmB.y, P.J.neck.z + _vmB.z); // the blade along the scabbard's line
        p.bY = lerp(p.bY, bd[1], across); p.bP = lerp(p.bP, Math.asin(clamp(_vmB.y, -1, 1)), across); p.bR = lerp(p.bR, 0, across); p.grip = lerp(p.grip, 0, across);
        p.cYaw = lerp(p.cYaw, -d2r(12), across); p.hdP = lerp(p.hdP, d2r(14), across);
      }
    } else if (T.how === 'flip') {
      const sp = Ease.inOutSine(u), w = Math.sin(Math.PI * u);
      p.bP = lerp(p.bP, p.bP + (T.to === VG.REV ? -TAU : TAU) * sp, 1); p.rR = lerp(p.rR, 0.38, w); p.aR = lerp(p.aR, d2r(84), w); p.yR = lerp(p.yR, -0.2, w); p.grip = lerp(p.grip, 0, w); // (out at her side, above the hip: the spin clears her legs)
    }
  },

  // ── the parry: the blade meets the blow (§9, settled 2026-10-09: "Yeah love that") ──
  // Tanjiro against Daki: planted, the blade going to each blow where it arrives, set ACROSS its line, one continuous path. Here: her blade is
  // laid perpendicular to the attacker's own blade and its way in (the cross of the two), at the point the blow meets her, the hand placed
  // so that point is ~40% up her blade; light blows take the wrist and the blade, a medium one both hands and the chest (the texture from the
  // weight, rule 1: still one parry, its path, sound, freeze and darkness untouched); the clip ends near where it met, not back at the stance,
  // so the next one starts from there and the trail draws the figure. From reverse grip she parries on the reversed blade, then spins it
  // into two hands (the wife's prototype); from the scabbard, the draw is the parry's first frames (§2).
  parryFace(P, s) { // planted: she turns only part of the way (the hips and chest do the rest); a blow from behind still turns her round
    if (!this.on(P)) return false;
    const want = Math.atan2(s.fx - P.x, s.fz - P.z), d = wrapAngle(want - P.yaw);
    if (Math.abs(d) > 2.2) return false;
    P.yaw += d * 0.35; this.st(P).pTwist = d * 0.65; return true;
  },
  parryClip(P, cls, dy, s) {
    if (!this.on(P) || !P.J || (cls !== 'light' && cls !== 'medium')) return null;
    const m = this.st(P), J = P.J, len = (P.build.blade || 1) * (P.anim.pose.bK ?? 1), from = P.vGrip;
    // the blow's way in, and the attacker's blade (its axis); no blade to read: a cut from above
    const D = _vmA.set(P.x - s.fx, 0, P.z - s.fz); if (D.lengthSq() < 1e-4) D.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); D.normalize();
    const src = s.src, A = _vmB; if (src && src.J && src.J.bDir) A.copy(src.J.bDir); else A.set(0, 1, 0);
    const B = _vmX.crossVectors(A, D); if (B.lengthSq() < 0.04) B.crossVectors(_vmY.set(0, 1, 0), D); B.normalize();
    if (B.y < -0.25) B.negate(); // the tip up, not down into the roof
    const Rx = -Math.cos(P.yaw), Rz = Math.sin(P.yaw); if (Math.abs(B.y) < 0.35 && B.x * Rx + B.z * Rz > 0) B.negate(); // level: the tip to her left, the hand on her right
    const rev = from === VG.REV; if (rev) B.negate(); // reversed: the blade runs back across her forearm the other way
    // where they meet: ahead of her toward the blow, at its height (s.y), and the hand on her blade's line so that point is 40% up it
    const cy = clamp(s.y - P.y, 0.55, 1.75), C = _vmZ.set(P.x - D.x * 0.55, P.y + cy, P.z - D.z * 0.55);
    const hx = C.x - B.x * len * 0.4, hy = C.y - B.y * len * 0.4, hz = C.z - B.z * len * 0.4;
    const base = copyPose(P.anim.pose), strike = copyPose(base), c = this.toChest(P, hx, hy, hz);
    strike.rR = clamp(c[0], 0.12, 0.58); strike.aR = c[1]; strike.yR = clamp(c[2], -0.75, 0.25);
    const bd = this.toChest(P, J.neck.x + B.x, J.neck.y, J.neck.z + B.z); strike.bY = bd[1]; strike.bP = Math.asin(clamp(B.y, -1, 1)); strike.bR = rev ? d2r(90) : 0;
    const tw = clamp(m.pTwist || 0, -1.1, 1.1); m.pTwist = 0;
    const med = cls === 'medium';
    strike.cYaw = (base.cYaw || 0) + tw * (med ? 0.55 : 0.35); strike.yaw = (base.yaw || 0) + tw * (med ? 0.25 : 0.12);
    strike.lean = (base.lean || 0) + (med ? d2r(6) : d2r(2)); strike.hy = (base.hy || 0) - (med ? 0.05 : 0.02);
    strike.grip = med && !rev ? 1 : 0; if (!strike.grip) { strike.rL = 0.32; strike.aL = -d2r(58); strike.yL = -0.34; } // light: one hand, the other out for balance
    strike.eR = 0; strike.hdY = tw * 0.4; strike.hdP = (base.hdP || 0) + (cy < 0.9 ? d2r(12) : cy > 1.4 ? -d2r(8) : 0);
    // the recoil: the hand driven a little back along the blow, the blade turned by it; then held near where it met, easing toward her guard
    const recoil = copyPose(strike), k = med ? 0.08 : 0.05, rc = this.toChest(P, hx + D.x * k, hy - 0.02, hz + D.z * k);
    recoil.rR = clamp(rc[0], 0.12, 0.58); recoil.aR = rc[1]; recoil.yR = clamp(rc[2], -0.75, 0.25); recoil.bY += (B.x * D.z - B.z * D.x) * 0.18; recoil.hy -= 0.02;
    const hold = lerpPose(recoil, base, 0.35);
    if (from === VG.SHEATH) this.drawFx(P); // from the scabbard: the draw is these first frames
    m.parryFrom = from; m.parryAt = P.time;
    return clip(med ? 0.55 : 0.46, [K(0.035, strike, 'snap', 0.5), K(med ? 0.14 : 0.12, recoil, 'outCubic'), K(med ? 0.55 : 0.46, hold, 'inOutSine')]);
  },

  // ── what's in her hands and at her hip, every frame (her definition's render hook): the scabbard on her left hip always; the sword in it
  // (its hilt out of the mouth) when sheathed, else in her hands ──
  render(ent) {
    const f = ent.fig; if (!f) return;
    const on = ent.vGrip > 0 && !ent.sheathed && ent.visible !== false;
    if (!f.vHip && on && f.weaponParts[0]) { const g = f.weaponParts[0].g.clone(true); f.vHip = g; f.group.add(g); g.children.forEach((c, i) => { c.visible = i >= 3; }); }
    if (!f.vHip) return;
    f.vHip.visible = on;
    if (!on) return;
    const sheathedNow = ent.vGrip === VG.SHEATH, hand = f.weaponParts[0];
    if (hand) hand.g.visible = !sheathedNow && hand.g.userData.hidden !== true;
    if (sheathedNow && ent.smear) ent.smear.hist.length = 0; // (no trail from a blade in its scabbard: drawn, it starts fresh, never a slab from the hip)
    const ch = f.vHip.children; for (let i = 3; i < 6; i++) ch[i].visible = sheathedNow; ch[6].visible = ch[7].visible = true; ch[0].visible = ch[1].visible = ch[2].visible = false;
    // place it: the guard at the scabbard's mouth, +y back along the scabbard, the edge up (the katana's edge is its −x)
    const p = ent.anim.pose; this.hip(ent, p, _vmA, _vmB);
    _vmY.copy(_vmB); _vmX.set(0, -1, 0).addScaledVector(_vmY, _vmY.y).normalize(); _vmZ.crossVectors(_vmX, _vmY);
    _vmM.makeBasis(_vmX, _vmY, _vmZ); f.vHip.quaternion.setFromRotationMatrix(_vmM);
    f.vHip.position.copy(_vmA); f.vHip.scale.setScalar(ent.scale || 1);
    // (squash about the feet: the group scales the whole figure, so the hip's piece rides with it)
  },
};
