// ─── Counterstance · Clyde's PULL (his Counter on the Flame Dance's rung: 12+ Weight) ──────────────────────────────────────────
// The skeet shooter's call. Let go of E and the meathook goes out from under the barrel at whoever is nearest the crosshair; it bites,
// and he hauls them in on the chain. As they arrive he meets them with the stock, a rising butt stroke under the jaw, and they go up.
// The swing doesn't stop: its turn carries the gun on round his hand, butt over muzzle, until the barrel comes up at them and his left
// hand catches the pump, and the catch racks it. At the top of their flight the world slows (he doesn't: bullet time is his), and the
// shells the Counter gave him are yours to fire, aimed where you aim, at whatever is up there. A hit in the air throws them higher.
// When the shells are gone the world comes back and he lays the gun on his shoulder.
//
// Made to the animation principles, as a test of them (the user, 2026-11-25: "really follow the established principals of what makes a
// good animation"). Every beat is the anticipation of the next: the aim is the hook's, the haul on the chain is the wind-up, the swing
// is the launch, the follow-through is the spin, the spin is the reload, the reload is the aim. What each beat does with them:
//   ANTICIPATION  the haul: the gun dragged back to his right hip, his weight onto the back foot, hips and chest turned away; held while
//                 they fly in (a moving hold: he keeps sinking, the hold stretched to however long the chain takes, never a stop)
//   STAGING       his head never leaves them; one thing moves at a time (the hook, the body coming, the blow, the gun, the shots)
//   TIMING        the swing is golf's kinematic sequence measured (Neal 2007): the pelvis ~7 frames ahead of the blow, the chest 4-5, the
//                 hands last, and each brakes as the next fires (the rig's chain delays, keyed); contact is held by a hit-stop of six
//                 frames (a heavy blow's: Sakurai); the recoil is one frame and a slow settle (a shotgun's kick is ~10 ms: Hall 2008)
//   SQUASH        no bone stretches: the body does it, the knees down into the plant and the catch, up on his toes after the blow
//   ARCS          the butt's path is a hook under and up; the muzzle's a full turn and a bit, one direction, never back
//   FOLLOW-       the swing carries on past the blow (the gun overhead, butt up) and the spin is that same turn going on; the left
//   THROUGH       hand lets go, trails, and catches; the head arrives after the chest
//   SECONDARY     the chain, the shell thrown from the rack, the pump's slide, the free hand's fingers
//   SLOW IN/OUT   the hold sinks slow, the swing is fast in and slow out (the weight goes into the follow-through: Cooper)
//   EXAGGERATION  the throw: a man under a rifle butt goes up four metres, and hangs at the top (half a flight is its top quarter)
//   SOLID POSES   no twins: his arms never mirror, his feet are staggered and turned, his weight is over one foot or between, never
//                 neither; the line of action from his back heel to the stock reads in silhouette at the blow
//   APPEAL        the catch and the moving hold in the air; the gun laid on his shoulder at the end
// The clips are below (A.pullStroke and the rest); dev/tools/anim-film.mjs dev/film/pull.js films it frame by frame for review.
'use strict';

const PULL = {
  REACH: 18,                 // the hook's reach (m)
  CLOSE: 2.4,                // nearer than this, no hook: they're already there (the stroke on its own)
  HOOK_V: 140,               // the hook's flight (m/s: the meathook's)
  REEL: [0.3, 0.55],         // the chain's pull, near and far (s): the clip's hold is stretched to fit, never the swing
  REEL_K: 1.5,               // how the body comes: s = u^REEL_K (slow off the mark, fast into the blow)
  LAUNCH: 13.5, AWAY: 6,    // the throw at the blow (m/s up, away): ~3 m up, the top ~0.45 s later, ~3.7 m out: a clay's flight, out and up, ~35° above him
  WAVE_R: 2.6,               // anyone this near in front at the blow goes up too (smaller)
  STROKE: 0.22, WAVE: 0.12,  // the blow's share of the Counter's damage (never a kill: the clay has to fly), and the wave's
  SHOT: 1.6,                 // a shell's pellets, against the gun's own (gold rounds)
  SLOW: 0.2,                 // the world's pace in the hang
  HANG: [1.4, 0.3],          // the hang's longest (real s): its base, and more a charge level
  SHELLS: [2, 1, 6],         // shells: the base, more a charge level, the most
  COOL: 0.3,                 // between shots (real s): the pump's cycle
  POP: [3, 7],               // a hit in the air throws them on (away, up: m/s)
};
// Vee's Flame Dance rung was the Spree's a second time: PULL is his own there (Gun.counterKey asks Pull.on()). A Try option: A is the Spree on
// it, as approved; B, PULL, is the default because the user asked for it by name (2026-11-25), and A stays a click away
Variant.defs.cPull = { name: 'His Counter at 12 Weight', short: 'PULL', group: 'clyde', def: 'B',
  opts: [['A', 'The Spree', 'the Spree, as on the rung below'], ['B', 'PULL', 'the hook hauls them in, the stock puts them up, the world slows and the shells are yours']] };
GUN_SPECIALS.pull = { name: 'PULL', color: '#ffd28a', dur: 0, tint: { main: '#ffd28a', hi: '#ffffff', list: ['#ffd28a', '#ffb070', '#fff2dc'] } };

// ── the clips (dev/tools/rig-node.mjs loads this block for the pose tools) ──
// Channel conventions (rig.js): yaw/cYaw + turns him LEFT, but aR/bY/hdY + is to his RIGHT (so a head kept on what's ahead while
// the chest is turned is hdY = yaw + cYaw); bP + up and, past 90°, over and back (bP alone sweeps the gun round; the clip is marked spin
// so the angles blend, never wrap). Feet in the root's frame (x right, z forward); hands round the neck (r out, a round, y up from it).
// The gun in his right hand at the grip, the barrel along bY/bP; the stock 0.3 m the other way. His left hand is put on the fore-end by
// the code (lh: its share, at `along` m up the barrel), so between keys it stays on the gun.
A.PULL_GATHER = PD({ hy: -0.13, lean: 9, yaw: -18, cYaw: -10, hdP: 4, hdY: -28, rR: 0.27, aR: 34, yR: -0.4, bY: -6, bP: -14, bR: 90, rL: 0.4, aL: -8, yL: -0.36, grip: 0, fRx: 0.19, fRz: -0.2, fLx: -0.15, fLz: 0.2, fRa: 24, tR: 4 });
// the beats (seconds into the clip): 0.06 the haul, 0.06-0.16 the hold (stretched to the chain), 0.21 the front foot down, 0.25 the
// butt at the bottom of its hook, 0.275 the gun along his right flank (never through him), 0.30 the blow, 0.40 the follow-through (on
// his toes, the gun up at his right, butt up), 0.47 the spin half way (the muzzle forward and down, the left hand out for it), 0.54 the
// catch (the muzzle up at them, his weight down into it), 0.575 the rack (the pump back), 0.62 forward, 0.70 settled
// The swing's order (golf's, measured: Neal 2007): the hips turn most from the plant to the bottom (7-5 frames before the blow) and
// brake; the chest most from the bottom to the flank (4-2 frames); the hands and the gun last, into the blow
const PULL_HAUL = { hy: -0.12, hz: -0.06, lean: -2, yaw: -26, cYaw: -14, roll: 2, hdP: 2, hdY: -38, rR: 0.22, aR: 74, yR: -0.48, bY: -10, bP: 36, bR: 90, grip: 0, fRx: 0.19, fRz: -0.24, fLx: -0.13, fLz: 0.34, fRa: 28, tR: 0, sq: 0.98 };
const PULL_COIL = { ...PULL_HAUL, hy: -0.17, hz: -0.07, hx: 0.04, lean: 4, yaw: -33, cYaw: -17, roll: 3, hdY: -48, rR: 0.2, aR: 82, yR: -0.53, bP: 42, tL: 14, sq: 0.97 }; // (the front heel up: his weight back on the right foot; the foot itself stays put)
const PULL_PLANT = { ...PULL_COIL, hy: -0.17, hz: 0.0, hx: 0, lean: 10, yaw: -19, cYaw: -24, roll: 1, hdY: -42, rR: 0.22, aR: 76, yR: -0.58, bP: 56, tL: 0, tR: 12, sq: 0.96 }; // (the heel down hard: the stamp the swing goes off)
const PULL_LOW = { ...PULL_PLANT, hy: -0.16, hz: 0.06, lean: 12, yaw: -3, cYaw: -12, hdY: -16, rR: 0.36, aR: 58, yR: -0.56, bY: -30, bP: 100, tR: 24 };
const PULL_FLANK = { ...PULL_LOW, hy: -0.11, hz: 0.11, lean: 12, yaw: 5, cYaw: 3, roll: -1, hdP: -2, hdY: 6, rR: 0.44, aR: 40, yR: -0.36, bY: -28, bP: 182, tR: 34, fRa: 34 };
const PULL_HIT = { hy: -0.05, hz: 0.15, lean: 10, yaw: 9, cYaw: 10, roll: -3, hdP: -8, hdY: 18, rR: 0.48, aR: 8, yR: -0.12, bY: -12, bP: 252, bR: 90, grip: 0, fRx: 0.19, fRz: -0.26, fLx: -0.13, fLz: 0.34, fRa: 40, tR: 42, sq: 1.0 };
const PULL_THRU = { ...PULL_HIT, hy: -0.03, hz: 0.17, lean: 3, yaw: 13, cYaw: 11, hdP: -14, hdY: 22, rR: 0.48, aR: -4, yR: 0.04, bY: -9, bP: 268, tR: 46 };
const PULL_UP = { ...PULL_HIT, hy: 0.0, hz: 0.18, lean: -8, yaw: 17, cYaw: 12, roll: -2, hdP: -24, hdY: 26, rR: 0.46, aR: -14, yR: 0.3, bY: -6, bP: 276, tR: 52, fRy: 0.02, sq: 1.04 };
const PULL_SPIN = { ...PULL_UP, hy: -0.06, hz: 0.1, lean: -4, yaw: 8, cYaw: 4, hdP: -26, hdY: 12, rR: 0.42, aR: 22, yR: 0.06, bY: -2, bP: 332, tR: 24, fRy: 0, sq: 1.0, rL: 0.44, aL: -14, yL: -0.06, eL: 20 };
const PULL_CATCH = { hy: -0.14, hz: 0.06, lean: -5, yaw: -8, cYaw: -6, roll: 1, hdP: -28, hdY: -6, rR: 0.29, aR: 46, yR: 0.08, bY: -4, bP: 401, bR: 90, grip: 0, fRx: 0.21, fRz: -0.26, fLx: -0.15, fLz: 0.3, fRa: 30, tR: 6, sq: 0.97 };
const PULL_GIVE = { ...PULL_CATCH, hy: -0.16, lean: -7, hdP: -33, rR: 0.26, aR: 51, yR: 0.11, bP: 410, sq: 0.96 }; // (the stock driven into his shoulder by the turn it carried)
const PULL_SETTLE = { ...PULL_CATCH, hy: -0.11, lean: -5, hdP: -30, rR: 0.28, aR: 47, yR: 0.09, bP: 404, sq: 1.0 };
A.PULL_HOLD = PD(PULL_SETTLE); // the hold in the air: the shooting stance, aimed by the code
A.pullStroke = clip(0.7, [
  K(0.06, PD(PULL_HAUL), 'inOutSine'),          // the haul: a jerk back, fast in
  K(0.16, PD(PULL_COIL), 'inOutSine'),          // the hold: sinking, turning away, the front foot up (stretched to the chain)
  K(0.21, PD(PULL_PLANT), 'inOutSine'),         // the front foot down; the pelvis goes first, the chest stays wound (the X-factor stretch)
  K(0.245, PD(PULL_LOW), 'inOutSine', 0.5),     // the butt at the bottom of its hook, the hips square and braking
  K(0.278, PD(PULL_FLANK), 'inOutSine'),        // the chest through, the gun back along his right side
  K(0.30, PD(PULL_HIT), 'snap'),                // the blow: the butt under the jaw, at its fastest (each stretch quicker than the last)
  K(0.325, PD(PULL_THRU), 'inOutSine'),         // and on through it, still fast: the slow out is the follow-through's, not the blow's
  K(0.40, PD(PULL_UP), 'inOutSine'),            // the follow-through: up on his toes, the gun up at his right, butt up, his eyes on them
  K(0.47, PD(PULL_SPIN), 'inOutSine'),          // the spin half way: the muzzle forward and down, the left hand reaching for it
  K(0.54, PD(PULL_CATCH), 'inOutSine'),         // the catch: the muzzle up at them, his weight down into it
  K(0.565, PD(PULL_GIVE), 'inOutSine'),         // the give: the gun's turn carried a few degrees past and taken in the knees (a hard accent)
  K(0.70, PD(PULL_SETTLE), 'inOutSine'),        // back up out of the catch: the hold in the air begins
]);
A.pullStroke.spin = true; A.pullStroke.arms = true;
A.pullStroke.markers = { contact: 0.30, holdA: 0.06, holdB: 0.16, catch: 0.54 };
// the left hand on the gun (share) and how far up the barrel (m), by the clip's time: on through the haul and the blow, off at the top of
// the follow-through, out and reaching through the spin, back on at the catch; then the rack (the pump back and forward)
A.pullStroke.lh = [[0, 1, 0.26], [0.36, 1, 0.26], [0.42, 0, 0.3], [0.5, 0, 0.3], [0.54, 1, 0.3], [0.575, 1, 0.12], [0.62, 1, 0.3]];
// the end: the gun brought down to low ready and laid on his shoulder (Flourish's own) as he stands up out of the brace
A.PULL_DOWN = PD({ hy: -0.08, lean: 5, yaw: -12, cYaw: -6, hdP: 6, hdY: -18, rR: 0.27, aR: 32, yR: -0.36, bY: -16, bP: -26, bR: 90, grip: 0, fRx: 0.19, fRz: -0.2, fLx: -0.15, fLz: 0.24, fRa: 24, tR: 2 });
A.pullDown = clip(0.42, [K(0.12, P({ hy: -0.12, lean: d2r(-2) }, A.PULL_DOWN), 'inOutSine'), K(0.42, A.PULL_DOWN, 'inOutSine')]);
A.pullDown.arms = true; A.pullDown.lh = [[0, 1, 0.26]]; A.pullDown.markers = { contact: 0.12 }; // (its accent: the dip as the gun comes down; no blow lands in it)
// ── end of the clips ──

const _pv = new THREE.Vector3(), _pJ = typeof newJoints === 'function' ? newJoints() : null;
const Pull = {
  on() { return Variant.is('cPull', 'B'); },
  // ── the press (Gun.startForm, the kagura rung) ──
  start(P, form, level) {
    const G = P.gun || (Gun.init(P), P.gun), L = Math.max(1, level), debt = Game.counterCost(form);
    Combat.debt -= debt; Combat.stats.releases++; Game.settleGather(); if (P.state === 'attack') P.attack = null;
    G.preview = null; Gun.sendForm(P); if (P.fpp) { P.fpp = false; G.fppBack = true; } // seen from outside, as his other Counters are
    const dmg = (60 + 16 * debt) * (1 + 0.35 * (L - 1)) * (1 + 0.12 * Combat.tier);
    const e = this.target(P), d = e ? Math.hypot(e.x - P.x, e.z - P.z) : 0, hook = !!e && d > PULL.CLOSE && !isBoss(e);
    const S = P.pull = { t: 0, real: 0, phase: hook ? 'hook' : 'stroke', e, hook, L, dmg, shells: Math.min(PULL.SHELLS[2], PULL.SHELLS[0] + PULL.SHELLS[1] * (L - 1)), hangMax: PULL.HANG[0] + PULL.HANG[1] * (L - 1), up: [], cool: 0, rack: -9, kick: 0, kickJ: 0, shots: 0, from: null, x0: e ? e.x : 0, z0: e ? e.z : 0, y0: e ? e.y : 0 };
    S.reel = clamp(lerp(PULL.REEL[0], PULL.REEL[1], (d - 4) / 12), PULL.REEL[0], PULL.REEL[1]); S.hookT = 0.08; S.flight = d / PULL.HOOK_V;
    P.state = 'pull'; P.stateT = 0; P.vx = P.vz = 0; P.hyperarmor = 99; P.iframes = Math.max(P.iframes || 0, 1.1); // (untouchable through the haul and the blow)
    if (e) P.yaw = Math.atan2(e.x - P.x, e.z - P.z); else P.yaw = Math.atan2(-Math.sin(Cam.yaw), -Math.cos(Cam.yaw));
    S.yaw = P.yaw;
    if (e && !hook) this.grab(P, S, 0); // already there: the stroke on its own (the hold short)
    if (!e) { S.reel = 0.3; P.anim.play(A.pullStroke, 0); }
    if (hook) { P.anim.setProc(procIdle, 0.06); }
    FX.word('PULL', P.x, P.y + 2.6, P.z, 'PULL', { size: 22, color: GUN_SPECIALS.pull.color, life: 1.0, pop: 1.5 });
    Cam.addTrauma(0.15);
  },
  // who the hook goes for: whoever's nearest the crosshair in reach (by the turn from it: across within 22°, up or down within 40°, since
  // the camera over his shoulder looks down on him and a crosshair on someone's feet still means them), behind no wall; nearer wins a tie
  target(P) {
    let best = null, bd = 1e9; const cam = R.camera, o = cam.position; cam.getWorldDirection(_pv); const cy = Math.atan2(_pv.x, _pv.z), cp = Math.asin(clamp(_pv.y, -1, 1));
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn') continue; const c = e.center, rx = c[0] - o.x, ry = c[1] - o.y, rz = c[2] - o.z, h = Math.hypot(rx, rz), d = Math.hypot(e.x - P.x, e.z - P.z); if (d > PULL.REACH || h < 0.5) continue;
      const ay = Math.abs(wrapAngle(Math.atan2(rx, rz) - cy)) - Math.atan2((e.r || 0.4) + 0.3, h), ap = Math.abs(Math.atan2(ry, h) - cp); if (ay > 0.38 || ap > 0.7) continue;
      const w = d > 1 ? World.raycast(P.x, P.y + 1.3, P.z, (c[0] - P.x) / d, 0, (c[2] - P.z) / d, d) : null; if (w && w.d < d - 0.6) continue; // (behind a wall: no)
      const sc = Math.max(0, ay) + 0.25 * ap + d * 0.01; if (sc < bd) { bd = sc; best = e; }
    }
    return best;
  },
  // the hook bites (or they're near enough already): the reel begins, and the clip with it
  grab(P, S, at) {
    const e = S.e; S.phase = 'reel'; S.t0 = at; S.x0 = e.x; S.z0 = e.z; S.y0 = e.y;
    if (e.cancelAttack) e.cancelAttack(); Combat.releaseToken && Combat.releaseToken(e);
    e.state = 'hitstun'; e.stateT = 0; e.stunDur = 9; e.vx = e.vz = 0; e.vy = 0; e.noPhys = true; e.pulled = true; e.anim.play(E_CLIPS.FLINCH, 1);
    // where the blow lands: the butt's place at the clip's contact, solved on his own body here (so a change to the pose moves the target with it)
    const B = this.buttAt(P, A.pullStroke.markers.contact), dx = B[0] - P.x, dz = B[2] - P.z, f = Math.hypot(dx, dz);
    const reach = f + 0.08 * (e.scale || 1); // their chin a hand in front of their feet
    S.ax = P.x + Math.sin(P.yaw) * reach; S.az = P.z + Math.cos(P.yaw) * reach;
    if (!S.hook) S.reel = Math.max(0.24, Math.min(0.3, Math.hypot(e.x - S.ax, e.z - S.az) / 6 + 0.24));
    P.anim.play(A.pullStroke, 0); S.tau = 0;
  },
  // the butt's place (the stock's end, 0.3 m from his hand back along the gun) at the clip's time t, standing where he stands
  buttAt(P, t) {
    const pose = basePose(); Animator.evalClip(A.pullStroke, t, A.PULL_GATHER, pose);
    const ent = { x: P.x, y: P.y, z: P.z, yaw: P.yaw, build: P.build || P.def.build, scale: P.scale || 1, anim: { pose } }; solveRig(ent, _pJ);
    return [_pJ.haR.x - _pJ.bDir.x * 0.3, _pJ.haR.y - _pJ.bDir.y * 0.3, _pJ.haR.z - _pJ.bDir.z * 0.3];
  },
  // the clip's time for this moment: as played, but the hold (holdA..holdB) stretched or squeezed so the blow lands as they arrive
  tau(S, t) {
    const M = A.pullStroke.markers, pre = M.holdA, post = M.contact - M.holdB, hold = Math.max(0.02, S.reel - pre - post);
    if (t <= pre) return t; if (t <= pre + hold) return pre + (t - pre) / hold * (M.holdB - M.holdA);
    return M.holdB + (t - pre - hold);
  },
  // ── the state, every step (on the world's clock until the hang, then on his own: Time.heroOwn) ──
  tick(P, dt) {
    const S = P.pull; if (!S) { P.state = 'free'; return; }
    S.t += dt; if (S.hang && (S.phase !== 'down' || Time.slow < 0.999)) Time.heroOwn = 0.2; // (his own clock while the world hangs and until it's back up to pace: renewed, never left on)
    P.vx = P.vz = 0; P.gravity(dt); P.move(dt);
    Input.take('dash', 0.1); Input.take('jump', 0.1); Input.take('slide', 0.1); Input.take('grapple', 0.1); // (nothing else takes him out of it)
    const e = S.e;
    if (S.phase === 'hook') {
      if (!e || !e.alive) return this.end(P);
      if (S.t >= S.hookT && !S.fired) { S.fired = true; const m = Gun.muzzle(P); Samples.play('pull_hook', { pan: 0 }); Sound.say('hookFire'); FX.burst(m[0], m[1], m[2], 6, { speed: [4, 10], colors: ['#ffffff', '#ffd9a0'], life: [0.05, 0.12] }); Cam.addTrauma(0.08); }
      if (S.fired) {
        const u = Math.min(1, (S.t - S.hookT) / Math.max(0.03, S.flight)), m = Gun.muzzle(P), c = e.center; Heavy.chain(m, [lerp(m[0], c[0], u), lerp(m[1], c[1], u), lerp(m[2], c[2], u)]);
        if (u >= 1) { // the bite: a jolt down the chain
          Samples.play('pull_bite', { pan: panOf(e.x, e.z) }); Samples.play('pull_reel', { pan: panOf(e.x, e.z), delay: 0.03 });
          FX.impactLines(c[0], c[1], c[2], { n: 8, len: [0.3, 0.9], life: 0.12, r0: 0.1, color: '#ffd9a0' }); FX.star(c[0], c[1], c[2], 0.7, { color: '#ffd9a0', life: 0.15 });
          Cam.punchZoom(-0.04); Cam.addTrauma(0.14); Time.freeze(0.03);
          this.grab(P, S, S.t);
        }
      }
      return;
    }
    if (S.phase === 'reel' || S.phase === 'stroke') {
      const t = S.t - (S.t0 || 0), tau = this.tau(S, t), C = A.pullStroke.markers.contact; S.tau = tau;
      P.anim.clipT = tau; P.anim.speed = 0; P.anim.done = false;
      if (e && e.pulled) { // reeled in along the chain: slow off the mark, fast at the end, a little off the ground in the middle
        const u = clamp01(t / S.reel), s = Math.pow(u, PULL.REEL_K), gy = World.groundAt(S.ax, S.az, P.y + 1);
        e.x = lerp(S.x0, S.ax, s); e.z = lerp(S.z0, S.az, s); e.y = lerp(S.y0, gy, s) + (S.hook ? 0.35 * Math.sin(Math.PI * u) * clamp01(Math.hypot(S.x0 - S.ax, S.z0 - S.az) / 4) : 0);
        e.yaw = Math.atan2(P.x - e.x, P.z - e.z); e.vx = e.vz = e.vy = 0;
        if (S.hook && u < 1) { const m = Gun.muzzle(P), c = e.center; Heavy.chain(m, c); }
      }
      if (!S.swung && tau >= C - 0.075) { S.swung = true; Samples.play('pull_swing', { pan: 0 }); }
      if (!S.hit && tau >= C) this.blow(P, S);
      if (S.hit && !S.spun && tau >= 0.44) { S.spun = true; Samples.play('pull_flip', { pan: 0 }); }
      if (S.hit && !S.racked && tau >= A.pullStroke.markers.catch + 0.025) { S.racked = true; Samples.play('pull_rack', { pan: 0.1 }); this.shell(P, 0.05); }
      // the hang begins at the top of their flight (or, with no one up, the stroke just ends)
      const top = S.up.find((q) => q.alive && q.state === 'flung');
      if (S.hit && top && top.vy < 3.5 && tau >= 0.5 && !S.hang) this.hang(P, S);
      if (tau >= A.pullStroke.dur) { if (S.hang) { S.phase = 'hang'; S.from = { ...P.anim.pose }; S.fromT = 0; } else if (!S.up.length || !top) return this.end(P); }
      return;
    }
    if (S.phase === 'hang') return this.hangTick(P, S, dt);
    if (S.phase === 'down') { if (P.anim.done) this.finish(P); }
  },
  // the blow: the hit-stop, the throw, the crack; whoever else is in front goes up with them
  blow(P, S) {
    S.hit = true; const e = S.e, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), B = [P.J.haR.x - P.J.bDir.x * 0.3, P.J.haR.y - P.J.bDir.y * 0.3, P.J.haR.z - P.J.bDir.z * 0.3];
    const mult = Tune.get('playerDmg') * Combat.dmgBonus();
    const launch = (q, k, share) => {
      if (!q.alive || q.state === 'spawn') return; q.noPhys = false; q.pulled = false;
      const dm = Math.min(S.dmg * share, Math.max(0, q.hp - 1) / mult); // never the kill: the clay has to fly
      const boss = isBoss(q), m = Math.pow(q.massK ? q.massK() : 1, 0.7); // (a brute goes up too: not as high, never a pebble)
      q.takeHit({ dmg: dm, dir: [fx, fz], power: 3, kind: 'release', breakGuard: true, throw: boss ? [fx * 2, 0, fz * 2] : [fx * PULL.AWAY * k * m, PULL.LAUNCH * k * m, fz * PULL.AWAY * k * m] });
      if (!boss) S.up.push(q);
    };
    if (e && e.alive) launch(e, 1, PULL.STROKE);
    for (const q of Enemies.list) { if (q === e || !q.alive || q.state === 'spawn') continue; const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz); if (d < PULL.WAVE_R + (q.r || 0.4) && (dx * fx + dz * fz) / (d || 1) > 0.2) launch(q, 0.85, PULL.WAVE); }
    // the hard accent: six frames held, the flash on the stock, the camera knocked up the way the blow goes
    Time.freeze(0.1); Samples.play('pull_crack', { pan: 0 }); Sound.say('bootHit');
    FX.impactFrame(B[0], B[1], B[2], { dur: 0.06, mode: 'parry', color: '#ffd28a', style: 'cut', ang: -Math.PI / 2, cut: 'counter' });
    FX.star(B[0], B[1], B[2], 1.1, { color: '#fff2dc', life: 0.12, rot: 0.3 }); FX.impactLines(B[0], B[1], B[2], { n: 10, len: [0.4, 1.2], life: 0.14, r0: 0.15, color: '#ffe2b0' });
    for (let i = 0; i < 10; i++) FX.spark(B[0], B[1], B[2], crand(-2, 2) + fx * 2, crand(3, 8), crand(-2, 2) + fz * 2, { color: '#ffd9a0', life: crand(0.15, 0.35) });
    Cam.addTrauma(0.35); Cam.kickDir(0, 1, 0, 0.8); Cam.punchZoom(0.05);
    if (S.up.length) P.starCam = { fov: 7, lift: 1.1 }; // the view rises and widens with them (the Star's: it never turns; the aim stays yours)
    if (!S.up.length) Sound.say('swing');
  },
  // a spent shell thrown out of the port by the rack, turning, onto the roof (and its sound when it lands)
  shell(P, at = 0) {
    const h = P.J.haR, d = P.J.bDir, r = P.J.cRt, x = h.x + d.x * 0.12, y = h.y + d.y * 0.12, z = h.z + d.z * 0.12;
    FX.shard(x, y, z, r.x * 2.4 + crand(-0.4, 0.4), 2.6 + crand(0, 1), r.z * 2.4 + crand(-0.4, 0.4), { size: 0.035, color: '#b0302a', life: 1.1 });
    Samples.play('pull_shell', { pan: 0.2, delay: at + 0.45 / Math.max(0.25, Time.slow) }); // (its fall on the world's clock: long in slow motion)
  },
  // ── the hang: the world at a fifth, he at his own pace; the shells yours ──
  hang(P, S) {
    S.hang = true; S.hangT = 0; Time.slowmo(PULL.SLOW, S.hangMax, 0.35); Time.heroOwn = 0.2;
    Samples.play('pull_slow', { pan: 0, real: true }); Sound.muffle && Sound.muffle(0.35);
    FX.screenFlash(0.12, '#fff2dc'); Cam.punchZoom(-0.03);
  },
  hangTick(P, S, dt) {
    S.hangT += dt; S.cool -= dt; S.fromT += dt; const G = P.gun; Time.heroOwn = 0.2; // (the lease renewed: his own clock while this runs)
    const up = S.up.filter((q) => q.alive && q.state === 'flung');
    if (S.shells > 0 && S.cool <= 0 && Input.take('attack', 0.25)) this.fire(P, S);
    const spent = S.shells <= 0, over = S.hangT >= S.hangMax || (!up.length && S.hangT > 0.5);
    if ((spent || over) && S.cool > -0.1) return; // (never before the last shot's kick and rack have played)
    if (spent || over) { Time.slowHold = 0; Samples.play('pull_back', { pan: 0, real: true }); Sound.unmuffle && Sound.unmuffle(0.3); S.phase = 'down'; this.down(P); S.from = null; return; }
    if (G) G.aimT = 0.6; // (his face: the crosshair)
  },
  fire(P, S) {
    const G = P.gun; S.shells--; S.cool = PULL.COOL; S.kick = 1; S.kickJ = crand(-1, 1); S.rack = S.hangT; S.shots++;
    const hp = new Map(); for (const q of S.up) hp.set(q, q.hp);
    Gun.blast(P, G.ladder, true, Gun.stat(G, 'dmg') * PULL.SHOT, 1);
    Samples.play('pull_shot', { pan: 0, real: true }); Cam.addTrauma(0.22); Cam.kickDir(0, 1, 0, 0.5);
    for (const [q, h0] of hp) if (q.hp < h0 || !q.alive) { // a hit in the air: on and up (the clay breaks)
      const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz) || 1, c = q.center; q.addThrow([dx / d * PULL.POP[0], PULL.POP[1], dz / d * PULL.POP[0]]);
      Samples.play('pull_airhit', { pan: panOf(q.x, q.z) }); FX.star(c[0], c[1], c[2], 0.9, { color: '#fff2dc', life: 0.1, rot: crand(0, 3) });
    }
    if (G.ladder !== 'pump') Samples.play('pull_rack', { pan: 0.1, delay: 0.14, real: true }); this.shell(P, 0.16); Heavy.did && P.heavy && Heavy.did(P, 'pull'); // (the pump's blast racks itself: Gun.blast)
  },
  end(P) { const S = P.pull; if (S && S.e && S.e.pulled) { S.e.pulled = false; S.e.noPhys = false; S.e.stunDur = 0.3; } P.state = 'pull'; S.phase = 'down'; this.down(P); },
  // down to low ready: the gun's angle unwound first (after the spin it's a turn and more round: 404° and 410°), so it comes down the short way
  down(P) { const a = P.anim; for (const p of [a.pose, a.prev]) { p.bP = wrapAngle(p.bP); p.bY = wrapAngle(p.bY); } a.speed = 1; a.play(A.pullDown, 1); },
  finish(P) {
    const S = P.pull; if (S && S.e && S.e.pulled) { S.e.pulled = false; S.e.noPhys = false; }
    Time.heroOwn = 0; P.pull = null; P.starCam = null; P.state = 'free'; P.stateT = 0; P.hyperarmor = 0.4; P.anim.done = true; P.anim.speed = 1;
    const G = P.gun; if (G) { G.hw = 1; if (G.cur) { G.cur.bP = wrapAngle(G.cur.bP || 0); G.cur.bY = wrapAngle(G.cur.bY || 0); } if (G.fppBack) { P.fpp = true; G.fppBack = false; } }
    Flourish.start(P, 'shoulder', 0.8); // (the gun laid on his shoulder: the moving hold to end on)
  },
  // ── the body: the clip's pose with his left hand kept on the gun; in the hook, the gun on the line; in the hang, on the crosshair ──
  pose(P, p, dt) {
    const S = P.pull, G = P.gun; if (!S) return;
    if (S.phase === 'hook') { // the gun up on the line to them, from the charge: a dip back first (two frames), then on it
      const e = S.e, k = Ease.inOutSine(clamp01(S.t / 0.09)), dip = Math.sin(Math.PI * clamp01(S.t / 0.06)) * 0.1; // (five frames onto the line, eased both ends; a dip back first)
      copyPose(A.PULL_GATHER, p); // (his legs stay braced where the charge put them; only the arms go up on the line)
      if (e) { const c = e.center; this.aimLong(P, p, c[0], c[1], c[2], k); p.bP -= dip; p.hdY = lerp(p.hdY, p.bY, k); p.hdP = lerp(p.hdP, -p.bP * 0.8, k); }
      if (S.fired) { const u = clamp01((S.t - S.hookT) / 0.1); p.bP += 0.14 * Math.sin(Math.PI * u); p.rR -= 0.04 * Math.sin(Math.PI * u); } // the hook's kick
      p.lean = lerp(p.lean, d2r(6), k); p.hy = lerp(p.hy, -0.1, k);
      this.leftHand(p, 1, 0.26);
    } else if (S.phase === 'hang') {
      const a0 = Gun.aim(P), q = S.aimP || (S.aimP = { x: a0.x, y: a0.y, z: a0.z }), ka = 1 - Math.exp(-dt * 25); q.x += (a0.x - q.x) * ka; q.y += (a0.y - q.y) * ka; q.z += (a0.z - q.z) * ka;
      const a = q; // on the crosshair (followed over ~40 ms: a flick of the mouse never snaps his arms): the stock in his shoulder, his cheek down to it, leaning back as it climbs; the kick, the rack
      // his feet stay where they are: the hips and chest turn to the crosshair; past 70° the feet go round too
      const rel = wrapAngle(Math.atan2(a.x - P.x, a.z - P.z) - S.yaw); if (Math.abs(rel) > 1.2) S.yaw += (rel - Math.sign(rel) * 1.2) * (1 - Math.exp(-dt * 10)); P.yaw = S.yaw;
      const r2 = wrapAngle(Math.atan2(a.x - P.x, a.z - P.z) - P.yaw);
      copyPose(A.PULL_HOLD, p); p.yaw += r2 * 0.4; p.cYaw += r2 * 0.3; // (the rest of the turn the arms take: aimLong)
      const pitch = Math.atan2(a.y - (P.y + 1.4), Math.hypot(a.x - P.x, a.z - P.z));
      p.lean = d2r(-3) - 0.14 * Math.max(0, pitch); p.hy = -0.11 - 0.03 * Math.max(0, pitch);
      const br = Math.sin(P.time * 2.1) * 0.012; p.hy += br; p.hdP += br * 2; // (a moving hold: he breathes, and the gun with him)
      this.aimLong(P, p, a.x, a.y, a.z, 1); p.hdP = -p.bP * 0.85 + d2r(6); p.hdY = p.bY + d2r(4); // (his face along the barrel, the cheek down on the stock)
      const k = S.kick; if (k > 0) { p.bP += d2r(14) * k; p.rR -= 0.07 * k; p.yR += 0.03 * k; p.cYaw += 0.04 * S.kickJ * k; } // (the gun's kick in his arms; his body takes it as every blast of his does: Embodied's brace, embodied.js) // the kick: a frame up and back, then the settle
      S.kick = Math.max(0, S.kick - dt / 0.16);
      const r = (S.hangT - S.rack - 0.06) / 0.22; this.leftHand(p, 1, r >= 0 && r <= 1 ? 0.3 - 0.18 * Math.sin(Math.PI * r) : 0.3);
      if (S.from) { const w = Ease.inOutSine(clamp01(S.fromT / 0.14)); const f = S.from; f.bP = wrapAngle(f.bP); f.bY = wrapAngle(f.bY); lerpPose(f, p, w, p); if (w >= 1) S.from = null; }
    } else { // the clip's own, the left hand on the gun by the clip's curve
      const c = P.anim.clip, T = c && c.lh ? c.lh : [[0, 1, 0.26]], t = P.anim.clipT || 0; let i = 0; while (i < T.length - 1 && T[i + 1][0] <= t) i++;
      const a = T[i], b = T[Math.min(T.length - 1, i + 1)], u = b[0] > a[0] ? Ease.inOutSine(clamp01((t - a[0]) / (b[0] - a[0]))) : 0;
      this.leftHand(p, lerp(a[1], b[1], u), lerp(a[2], b[2], u));
    }
    // his hands: the right round the grip; the left round the pump when it's on, open and reaching when it's off
    P.handPose = P.handPose || [0.5, 0.5]; P.handPose[0] = 0.75; P.handPose[1] = p._lh > 0.5 ? 0.8 : -0.4;
    if (G) { G.cur = G.cur || {}; for (const k of Gun.ARMS) G.cur[k] = p[k]; G.hw = 1; G.kick = 0; }
  },
  // the left hand put on the fore-end, `along` m up the barrel from his right, by share w (off: wherever the pose has it)
  leftHand(p, w, along) {
    p._lh = w; if (w <= 0.001) return; const o = { rR: p.rR, aR: p.aR, yR: p.yR, bY: p.bY, bP: p.bP, rL: 0, aL: 0, yL: 0 }; Moves.onGun(o, along, 0.03);
    // (round the body, not through it: the angle blended the short way)
    p.rL = lerp(p.rL, o.rL, w); p.aL = p.aL + wrapAngle(o.aL - p.aL) * w; p.yL = lerp(p.yL, o.yL, w); p.grip = 0;
  },
  // a long gun on a point: its stock in his right shoulder, the grip ahead of it along the line, the barrel on the point; by share k
  aimLong(P, p, tx, ty, tz, k = 1) {
    const J = P.J, sh = J.shR, nk = J.neck, ch = P.yaw + p.yaw + p.cYaw, fx = Math.sin(ch), fz = Math.cos(ch), rx = -Math.cos(ch), rz = Math.sin(ch);
    let dx = tx - sh.x, dy = ty - sh.y, dz = tz - sh.z; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    const bY = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz), bP = Math.asin(clamp(dy, -1, 1)), pocket = 0.26;
    const hx = sh.x + dx * pocket - nk.x, hy = sh.y - 0.04 + dy * pocket - nk.y, hz = sh.z + dz * pocket - nk.z, hf = hx * fx + hz * fz, hr = hx * rx + hz * rz;
    p.bY = lerp(p.bY, bY, k); p.bP = lerp(wrapAngle(p.bP), bP, k); p.bR = lerp(p.bR, Math.PI / 2, k);
    p.rR = lerp(p.rR, Math.hypot(hf, hr), k); p.aR = p.aR + wrapAngle(Math.atan2(hr, hf) - p.aR) * k; p.yR = lerp(p.yR, hy, k);
  },
};

// cut short (his hero put down, a fresh start, death, anything that takes him out of the state): let go of whoever's on the chain, the
// world's clock back, the camera's lift down. Never leaves him on his own clock or someone hanging
Pull.abort = function (P) {
  const S = P.pull; if (!S) return; P.pull = null; P.starCam = null; P.anim.speed = 1; Time.heroOwn = 0;
  if (S.hang) { Time.slowHold = 0; Sound.unmuffle && Sound.unmuffle(0.2); }
  if (S.e && S.e.pulled) { S.e.pulled = false; S.e.noPhys = false; S.e.stunDur = 0.3; }
  if (P.state === 'pull') { P.state = 'free'; P.stateT = 0; P.anim.done = true; } P.hyperarmor = Math.min(P.hyperarmor || 0, 0.3);
};
// his: the state; and the watch on it, each frame (a PULL whose state something else took is let go of)
for (const h of [HEROES.clyde, HEROES.clydeHeavy]) {
  if (!h) continue; if (h.states) h.states.pull = (P, dt) => Pull.tick(P, dt);
  const pose = h.pose, leave = h.leave, reset = h.reset; // (on the pose: it runs every frame, dead or alive)
  h.pose = (P, p, dt) => { if (P.pull && P.state !== 'pull') Pull.abort(P); return pose && pose(P, p, dt); };
  h.leave = (P) => { Pull.abort(P); return leave && leave(P); };
  h.reset = (P) => { Pull.abort(P); return reset && reset(P); };
}
