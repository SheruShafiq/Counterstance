// ─── Counterstance · Clyde's basics: how he stands, walks, runs, jumps, lands and slides (CS-207, 2026-10-07) ──────────────────────
// The user, 2026-10-07: "his animation work across the board is very poor, his walking animation sucks, his gun holding sucks, all his
// animations look exceedingly awkward"; then "continue on to animations of the basics, better walk run, jump etc etc all the basics ...
// Do proper extended research before you begin so that you can deliver a spectacular product" (RESEARCH.md, "Clyde's basics").
// What it was: Vee's sword gait with the shotgun pinned to his chest (Gun.READY), so the arms never moved; a run that sat back on its
// hips, knees bent throughout and never pushed off; a jump with no push, no tuck and no reach for the ground; and, as he always faces his
// crosshair, a camera turn spun him on the spot with his feet sliding round.
// What this is, his own procedural locomotion (an option at first; settled 2026-10-07 on low ready):
//   the gait      his cadence and stride (heavier than Vee's: fewer, longer steps, more time in the air), the planted foot rolling onto
//                 its toes into a push-off, the swing's heel kick and knee drive and its paw back to the ground, the hips over the feet
//                 (no sitting), the pelvis turning and tilting with the legs, the chest countering them, the head steady
//   the strafe    he faces his aim, so his legs turn toward where he's going (the hips take part, the chest stays on the aim, the
//                 knees and feet point along the stride); going backwards the cycle runs in reverse, a backpedal
//   standing      his feet stay planted while he turns with the camera; past a twist, or out of place after a stop, they step back
//                 under him one at a time (the stop is the same steps); his weight on his back leg; the breath
//   the air       the push off the roof, the knees tucked at the top, the legs reaching for the roof just before it comes (from the time
//                 left to it), and a landing that gives as hard as it was, run through when he's moving
//   the slide     low, the lead leg out, the other folded under, leaning back with the gun forward
//   the gun       at low ready (the user's pick of three), its weight on springs: it lags the body and dips on every footfall
// The feet's channels it writes (rig.js, 2026-10-07): pR the pelvis's tilt, tR/tL each foot's pitch (the push-off), fRa/fLa each foot's
// turn off his facing (a planted foot keeps its own). Root frame: x to his right, z ahead; the arms' frame: the chest's, round the neck.
'use strict';

// his gait from a slow walk to blasted along the roof: half the stance's travel A (m), cadence (phase rad/s; a step is π), how deep the
// hips sit and drop on the planted leg, how high the flight lifts them, the swing's lift (m), the forward lean (rad); the feet's push-off
// pitch; where the stance sits under the hips (off: behind them, so the hips ride ahead of the feet: a run never sits back)
const MOVES = {
  WALK_V: 1.8, RUN_V: 7.2,
  walk: { A: 0.48, hy: -0.035, vault: 0.03, lift: 0.1, lean: 0.05, push: 0.42, off: -0.08 },
  run: { A: 0.45, rate: 10.05, hy: -0.055, dip: 0.065, fly: 0.05, lift: 0.42, lean: 0.21, push: 0.8, off: -0.12 },
  RATE_MAX: 11.6, TOE: 0.17, LEAP_V: 9, LEAP_FULL: 13, // (the foot rolls on its ball, ~17 cm ahead of the ankle on his foot: the ankle rises by this × sin(pitch))
  // where each foot stands, in his stance (root frame): bladed, the gun side back
  stance: [[0.16, -0.09, 0.12], [-0.15, 0.1, -0.06]],
  // the tank's (2.16 m Void-Ronin juggernaut, Moves.tank): grounded heroic bladed warrior stance (right gun foot slightly back, left lead foot steady)
  tankStance: [[0.20, -0.10, 0.22], [-0.18, 0.09, -0.12]],
};
// Vee's legs built his way (CS-238's pilot, 2026-10-15; the user: "No charged sprint, or Vee's whole locomotion in general. It's sad compared
// to Clyde"; Try options → Vee → the legs, developer-only): the same gait (the planted foot rolling onto its toes into a push-off, the swing's
// heel kick and knee drive, the stance set behind the hips so a run never sits back: her sprint measured "seated", FB-532), on her numbers.
// Lighter than his: a narrower track (her hips, 2026-10-06), a shorter stance, more lift, a deeper lean at speed; and her own cadence
// (anims.js gaitRate: "the fast steps the user loved", never his leaps: "now her speed isn't sold as well"), so no leap. Her arms: carry
// below, through his springs (the weight: they lag the body and dip on every footfall).
const MOVES_CLYDE = MOVES;
// the tank's gait (the big Clyde, Moves.tank; the user, 2026-11-26: "monstrously heavy and tanky, kinda like the DOOM guy but not as
// agile in his combat as Vee"): fewer, longer, heavier steps (the same speed from a slower cadence), sunk lower on each, almost no flight,
// no leaps; upright, the lean small; every footfall lands harder in the gun, the chest and the head (HEAVY)
const MOVES_TANK = { ...MOVES,
  walk: { A: 0.56, hy: -0.06, vault: 0.02, lift: 0.08, lean: 0.02, push: 0.32, off: -0.05 },
  run: { A: 0.64, rate: 7.1, hy: -0.045, dip: 0.075, fly: 0.008, lift: 0.28, lean: 0.1, push: 0.55, off: -0.1 }, // (tall over his legs: sunk 10 cm with a 12 cm dip he ran in a crouch, sneaking)
  RATE_MAX: 8.8, LEAP_V: 9, LEAP_FULL: 13, HEAVY: 2.2,
  // (the user, 2026-11-26, on the rigged model: "his movements do not convey the tank monster feeling at all": his weight goes from foot to
  // foot, the hips over the planted one (SWAY m), the shoulders rolled over it (ROLL rad) and swung against the hips (COUNTER))
  SWAY: 0.055, ROLL: 0.09, COUNTER: 0.6, FOOT_X: 0.19 }; // (FOOT_X: a wide track, each foot under its own hip and out: on 11 cm his feet fell on one line, the knees together)
const VEE_MOVES = {
  WALK_V: 1.8, RUN_V: 7.2,
  walk: { A: 0.33, hy: -0.025, vault: 0.025, lift: 0.09, lean: 0.04, push: 0.4, off: -0.06 },
  // (2026-10-15, the eye: she ran seated, hips low over bent knees, the feet circling under her; and off −0.16 had moved her touchdown back
  // to 0.20 m ahead (the survey): taller now, the stance under her, a longer reach, a forward lean that grows with speed)
  // (dip 0.05 → 0.008, fly 0.07 → 0.008, FLY_FAST 0.04 → 0.004, 2026-10-17, FB-935: "she's like slightly bouncing almost bouncing on each
  // stride": the eye measured her hips rising 12 cm a stride at a run and 16 at the charged sprint; the Combat Gods standard 1, the body holds
  // its line: the legs keep their cycle, the hips glide over them)
  run: { A: 0.42, hy: -0.02, dip: 0.026, fly: 0.036, lift: 0.46, lean: 0.3, push: 0.88, off: -0.1 }, FLY_FAST: 0.01, // (off −0.05 → −0.1, 2026-10-16: the stance a little behind her, the line's back leg)
  TOE: 0.15, LEAP_V: 1e9, LEAP_FULL: 2e9, FOOT_X: 0.08, FAST_LEAN: 0.42, COUNTER: 0.5, HL: 0.055,
  // (her line past a run, the user's sheet: the stride lengthens and the stance moves behind her, so at the sprint the push-off leg leaves
  // the ground long behind her and her body carries on its line, instead of a back leg straight down under her hips)
  // her swing (2026-10-17, FB-957: "the way her legs move look goofy"; the Combat Gods sprint, Remake 1:00+20 to 1:02+10, a 6-frame cycle):
  // the heel kicks up high behind, the folded leg passes under the hips, the foot comes through low and plants; no knee driven high and
  // parked out front with the foot dangling under it (his, SWING.run: the eye had her knee at 0.67 m, her hips at 0.8, for six frames)
  SWING_RUN: [[0, -1, 0], [0.26, -1.06, 1], [0.52, -0.25, 0.78], [0.78, 0.72, 0.26], [1, 1, 0]],
  // the rush's (the user's reference, dev/refs/eye/2026-10-19_user_rush_pose_sheet.webp): her legs an open A under her, both feet near the
  // ground. A short stance under her hips (0.34 m ahead to 0.13 behind, the knee open over it); off the ground the leg goes straight to long
  // behind her, the toe 10 cm up, pushing, and holds there; it comes through in one frame, low, to plant ahead again. (Round 1 folded the
  // planted knee to the ground under her hips, "kneeling in mid-air"; round 2 held the back foot 0.3 m up with the front knee shut, "Superman
  // flying"; round 3, 2026-10-19: with her 1.03 m legs an open knee needs her hips ~0.66 m up or more, and a foot that spends no frame
  // 0.3 to 0.6 m behind them)
  SWING_RUSH: [[0, -1, 0], [0.06, -3.1, 0.12], [0.6, -3.25, 0.14], [0.8, -3, 0.16], [0.9, 0.1, 0.22], [1, 1, 0]],
  FAST_A: 0.16, FAST_OFF: 0.16, RUSH_OFF: -0.425, RUSH_A: 0.28, // (RUSH_OFF 0.2 → −0.425 and RUSH_A, 2026-10-19, rounds 2 and 3: the short stance under her hips) // (2026-10-16, night: 0.2, 0.2 with the hips 0.42 m ahead put the whole stance behind her at the rush; the line keeps them 0.12 ahead; the stance a little back so the push-off leg straightens before it leaves)
  rate: (v) => gaitRate(v),
  // the arms: today's run arms (anims.js carryAt) opposite the legs, eased into the sprinter's pump of her rush (procRush) as she goes past a run
  carry(e, o, c) {
    const v = c.v, a = carryAt(v), sw = c.sw, k = clamp01((v - MV.RUN) / (MV.SPRINT + 4 - MV.RUN));
    o.rR = a.rR; o.aR = d2r(a.aR + a.armR * sw); o.yR = a.yR; o.bY = d2r(a.bY); o.bP = d2r(a.bP); o.bR = 0; o.grip = a.grip; o.eR = 0; o.eL = 0;
    o.rL = a.rL + Math.max(0, sw) * 0.08; o.aL = d2r(a.aL + a.armL * 0.5 * sw); o.yL = a.yL + a.pumpY * sw;
    if (c.mode === 'air') { // in the air: the sword arm out and back, the free arm out for balance, both rising as she falls (the motion pass's falls, simpler)
      const f = c.fall || 0, u = c.up || 0;
      o.rR = 0.34; o.aR = d2r(78 - 20 * f); o.yR = -0.12 + 0.28 * f - 0.08 * u; o.bY = d2r(150); o.bP = d2r(-20 + 30 * f); o.bR = 0; o.grip = 0;
      o.rL = 0.34; o.aL = d2r(-72 + 18 * f); o.yL = -0.16 + 0.3 * f - 0.06 * u; o.eR = 0; o.eL = 0; return;
    }
    if (k <= 0) return;
    const pump = (lead, side) => { const f = 0.08 + 0.26 * lead, r = 0.16 * side; return [Math.hypot(f, r), Math.atan2(r, f), lerp(-0.46, -0.1, (lead + 1) / 2), side * 1.5 * clamp01(-lead)]; };
    const L = pump(sw, -1), R = pump(-sw, 1);
    o.rL = lerp(o.rL, L[0], k); o.aL = lerp(o.aL, L[1], k); o.yL = lerp(o.yL, L[2], k); o.eL = lerp(0, L[3], k);
    o.rR = lerp(o.rR, R[0], k); o.aR = lerp(o.aR, R[1], k); o.yR = lerp(o.yR, R[2], k); o.eR = lerp(0, R[3], k);
    o.bY = lerp(o.bY, d2r(180), k); o.bP = lerp(o.bP, d2r(-12 + 14 * sw), k); o.bR = lerp(0, d2r(90), k); o.grip = lerp(o.grip, 0, k); // (the blade streams back from the fist)
  },
};
// the swing, foot by foot (u through the swing; z in units of A about the stance's middle, −1 where it left and +1 where it lands; y in
// units of the lift): the run's heel kicks up behind, the knee drives through high, the leg reaches past and paws back to the roof; the
// walk's foot passes low. Through the keys, never stopping at them (Catmull-Rom: the research's first lesson)
const SWING = {
  run: [[0, -1, 0], [0.28, -0.72, 0.95], [0.55, 0.2, 0.86], [0.8, 1.22, 0.36], [1, 1, 0]],
  walk: [[0, -1, 0], [0.35, -0.42, 1], [0.66, 0.4, 0.72], [0.86, 1.05, 0.3], [1, 1, 0]],
  // a leap (blasted along the roof, 2026-10-07: "he looks weird when he's running at such high speeds ... make them leaps"): the leg that
  // pushed trails far behind through the flight, swings through as the other lands, and reaches far ahead for the next landing
  leap: [[0, -1, 0], [0.22, -1.45, 0.55], [0.45, -1.2, 0.62], [0.53, 0.1, 0.8], [0.63, 1.35, 0.62], [0.85, 1.6, 0.32], [1, 1, 0]],
};
// the foot's pitch through the swing (+ toes down): after the push the foot hangs, then lifts its toes to land (the walk on its heel)
const SWING_TOE = { run: [[0, 0.8], [0.25, 1.05], [0.55, 0.45], [0.85, -0.12], [1, 0]], walk: [[0, 0.42], [0.3, 0.45], [0.7, 0.05], [0.9, -0.2], [1, -0.24]] };
const _cr = [0, 0];
// end: the tangents at the last key, if given (the foot meets the roof moving with it: no skating into the plant)
function crKeys(keys, u, out = _cr, end = null) { // Catmull-Rom through [u, a, b] keys (or [u, a]); non-uniform: the tangents from the neighbours
  const n = keys.length; let i = 0; while (i < n - 2 && u > keys[i + 1][0]) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)], du = k2[0] - k1[0] || 1e-6, t = clamp01((u - k1[0]) / du);
  const t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
  for (let c = 1; c < k1.length; c++) {
    const m1 = (k2[c] - k0[c]) / ((k2[0] - k0[0]) || 1e-6) * du, m2 = (end && i + 2 >= n ? end[c - 1] : (k3[c] - k1[c]) / ((k3[0] - k1[0]) || 1e-6)) * du;
    out[c - 1] = h00 * k1[c] + h10 * m1 + h01 * k2[c] + h11 * m2;
  }
  return out;
}
// (sstep, the smoothstep: dress.js)
// a critically damped spring by its half-life (Holden, "Spring-It-On"): x chases goal, v its speed
function spring(s, goal, hl, dt) {
  const y = 1.3863 / Math.max(1e-4, hl), j0 = s.x - goal, j1 = s.v + j0 * y, e = Math.exp(-y * dt);
  s.x = e * (j0 + j1 * dt) + goal; s.v = e * (s.v - j1 * y * dt); return s.x;
}

const Moves = {
  // ── switches ──
  on(e) { return true; }, // (his, since the user settled it, 2026-10-07: "the leg work is great too, extremely happy with the animations"; the Moves row went)
  LONG: new Set(['shotgun', 'pump', 'double', 'drum', 'howitzer', 'pyre', 'sniper']),
  // the tank: the 2.2 m Void-Ronin Clyde stands tall with open chest and carries his heavy shotgun slung low at his side
  tank(e) { return !!(e && e.fig && (e.fig.wear || e.fig.cB)); },
  carries(e, form) { return this.on(e) && this.LONG.has(form) && !!(e.anim.proc && e.anim.proc.mv); }, // (in his own moves only; the pistol, the twin guns and every other pose keep their holds: Gun.READY)
  // the body's proc, swapped for his own (player.js animate, through his definition's moves)
  swap(e, proc) {
    e.mvT = this.tank(e) ? MOVES_TANK : null; // (his numbers: the body is shared when the player switches hero; the big Clyde's own)
    if (!this.on(e)) return proc;
    if (proc === procIdle) return mvIdle;
    if (proc === procRun || proc === procRush) return mvRun;
    if (proc === procAir || proc === PROC_LEAP) return mvAir;
    if (proc === PROC_SLIDE) return mvSlide;
    if (proc === procWallRun) return mvWallRun; // (the shared one strides at the shared cadence: at his, its feet would skate)
    return proc;
  },
  // Vee's, through her definition's moves while the option is on: the run and the rush (her stand, air, slide and dash stay hers; the coil
  // of a charged sprint stays today's, approved: FB-557 "Back dash charging sprint pose is good")
  swapVee(e, proc) {
    // Beat 3: the jog, the sprint, the brake-skid and its coil (down to a standstill: the crouch's proc too), the barrier-break launch and
    // the extreme speeds are one stride (mvVeeRun) end to end: asked first, so a coil's charge never hands her back to the shared run
    const skid = VeeMove.skidding(e) || proc === PROC_CROUCH || proc === procIdle;
    if ((proc === procRun || proc === procRush || (proc === PROC_DASH && e.state === 'launch') || skid) && VeeMove.runEligible(e)) { e.mvT = null; return mvVeeRun; }
    if (e.guarding || (e.rushCharge || 0) > 0) { e.mvT = null; return proc; } // (her legs Clyde's way, live 2026-10-17)
    if (proc === procRun && VeeMove.walkEligible(e)) { e.mvT = null; return mvVeeWalk; }
    // Sprint/rush/wall-run keep the shared stride clock; veemove.js supplies her current body and arm poses (FB-1189).
    if ((proc === procRun || proc === procRush) && !e.sprint) { e.mvT = VEE_MOVES; return mvRun; }
    if (proc === procAir || proc === PROC_LEAP) { e.mvT = VEE_MOVES; return mvAir; } // (his push, tuck and reach for the ground, with her arms)
    e.mvT = null; return proc;
  },
  // his cadence (movement.js stride, the viewer): a step is π of phase; it never outruns his legs, so a planted foot never skates (the
  // share of the stride on the ground shrinks instead: faster than a run, longer bounds)
  rate(v, T = MOVES) {
    if (T.rate) return T.rate(v);
    const MOVES = T, W = MOVES.walk, R = MOVES.run;
    if (v <= MOVES.WALK_V) { const A = lerp(0.22, W.A, clamp01(v / MOVES.WALK_V)); return Math.PI * 0.6 * Math.max(v, 0.3) / A; }
    const wr = Math.PI * 0.6 * MOVES.WALK_V / W.A;
    if (v <= MOVES.RUN_V) return lerp(wr, R.rate, (v - MOVES.WALK_V) / (MOVES.RUN_V - MOVES.WALK_V));
    const top = Math.min(MOVES.RATE_MAX, R.rate + (v - MOVES.RUN_V) * 0.3); // (past a run: the steps get fewer, not faster; leaps, the user, 2026-10-07: "at that point make them leaps")
    return v <= MOVES.LEAP_V ? top : lerp(R.rate + (MOVES.LEAP_V - MOVES.RUN_V) * 0.3, 7.2, clamp01((v - MOVES.LEAP_V) / 7));
  },
  // ── state, per body ──
  st(e) {
    let m = e.mv; if (m) return m;
    m = e.mv = { t: e.time, dt: 0, ph: e.runPhase || 0, rp: e.runPhase || 0, back: false, legDir: 0, hipY: 0, bank: 0, mode: '', lastV: 0,
      feet: [{ x: 0, z: 0, h: 0, step: null, down: true }, { x: 0, z: 0, h: 0, step: null, down: true }], stepGap: 0,
      land: { t: 9, k: 0 }, stop: { t: 9, k: 0 }, air: { t: 0, run: false, vy: 0, gy: 0, lead: 1 }, inSt: [true, true], hit: 0,
      arm: {}, cl: { x: 0, v: 0 } };
    return m;
  },
  tick(e, mode) { // the time since its last pose (the procs get no dt), and what it was doing
    const m = this.st(e), gap = e.time - m.t, dt = clamp(gap, 0, 0.05); m.t = e.time; m.dt = dt;
    const was = m.mode; m.mode = mode; m.fresh = gap > 0.1 || gap < 0; m.enter = was !== mode || m.fresh; // (a clip played in between: start over from the pose as it is)
    m.yawRate = dt > 0 && !m.fresh ? wrapAngle(e.yaw - (m.yaw ?? e.yaw)) / dt : 0; m.yaw = e.yaw;
    // landed: the give, by how hard (the run carries it through, smaller)
    if (was === 'air' && !m.fresh && mode !== 'air' && mode !== 'slide') { const s = Math.max(0, -m.air.vy); m.land.t = 0; m.land.k = clamp01((s - 2) / 16); m.hit += 0.5 + m.land.k; }
    m.land.t += dt; m.stop.t += dt;
    return m;
  },
  // root frame ↔ world (x to his right, z ahead; the rig's right is (−cos, sin) of the yaw)
  toRoot(e, wx, wz, out) { const dx = wx - e.x, dz = wz - e.z, c = Math.cos(e.yaw), s = Math.sin(e.yaw); out[0] = -dx * c + dz * s; out[1] = dx * s + dz * c; return out; },
  toWorld(e, x, z, out) { const c = Math.cos(e.yaw), s = Math.sin(e.yaw); out[0] = e.x - x * c + z * s; out[1] = e.z + x * s + z * c; return out; },

  // ── the gait: both feet, the hips, the chest, from the phase ──
  gait(e, out, m, v) {
    const MOVES = e.mvT || MOVES_CLYDE, W = MOVES.walk, R = MOVES.run, rate = this.rate(v, MOVES);
    const fast0 = clamp01((v - MOVES.RUN_V) / 8), uR = clamp01((v - MOVES.WALK_V) / (MOVES.RUN_V - MOVES.WALK_V)); let A = (v <= MOVES.WALK_V ? lerp(0.22, W.A, clamp01(v / MOVES.WALK_V)) : lerp(W.A, R.A, uR)) + fast0 * (MOVES.FAST_A || 0); // (FAST_A: a stride that grows past a run, Vee's line)
    const ar = MOVES.RUSH_A ? sstep(13, 17, v) : 0; if (ar > 0) A = lerp(A, MOVES.RUSH_A, ar); // (the rush's short stance under her, round 2)
    const duty = clamp(A * rate / (Math.PI * Math.max(v, 0.3)), 0.07, 0.62), rn = sstep(0.54, 0.4, duty); // rn: how much of a run it is (a walk always has a foot down)
    const lp = MOVES.LEAP_V > 1e8 ? 0 : sstep(MOVES.LEAP_V, MOVES.LEAP_FULL, v), fast = clamp01((v - MOVES.RUN_V) / 8), off = lerp(W.off, R.off, rn) - fast * (MOVES.FAST_OFF ?? 0.04) - (MOVES.RUSH_OFF || 0) * sstep(13, 17, v), lift = lerp(W.lift, R.lift, rn) * (0.6 + 0.4 * clamp01(v / 4)) + fast * 0.08, push = lerp(W.push, R.push, rn);
    // the phase: his own, run backwards for a backpedal (continuous across the switch)
    const dph = (e.runPhase || 0) - m.rp; m.rp = e.runPhase || 0; m.ph += m.back ? -dph : dph;
    const T = m.tmp || (m.tmp = [[0, 0], [0, 0]]); let hyR = 0, flight = true;
    for (let f = 0; f < 2; f++) { // 0 right, 1 left
      const p = (((m.ph + f * Math.PI) % TAU) + TAU) % TAU, st = TAU * duty, onG = p < st;
      let z, y, toe;
      if (onG) { // planted: the ankle goes back under him with the roof; then the heel rises and the foot rolls over its ball
        const u = p / st; flight = false;
        toe = lerp(-0.24 * (1 - sstep(0, 0.16, u)), 0, rn) + push * sstep(lerp(0.6, 0.45, rn), 1, u); const tp = Math.max(0, toe);
        z = off + A - 2 * A * u + MOVES.TOE * (1 - Math.cos(tp)); y = MOVES.TOE * Math.sin(tp);
        hyR += -lerp(0, R.dip, rn) * Math.sin(Math.PI * Math.pow(u, 0.8)) * (0.5 + 0.5 * clamp01(v / 5)) * (1 - chargeStill(e)) * (1 - ar); // the down: the leg takes his weight (none in a held charge)
      } else {
        const u = (p - st) / (TAU - st), land = -2 * (1 - duty) / duty, E = m.end || (m.end = [[0, -3.2], [0, -2.4]]); E[0][0] = land; E[1][0] = land; // (the swing's last moment at the roof's speed under him)
        const a = crKeys(MOVES.SWING_RUN || SWING.run, u, T[0], E[0]); if (ar > 0 && MOVES.SWING_RUSH) { const q = crKeys(MOVES.SWING_RUSH, u, T[3] || (T[3] = [0, 0]), E[0]); a[0] = lerp(a[0], q[0], ar); a[1] = lerp(a[1], q[1], ar); } const b = crKeys(SWING.walk, u, T[1], E[1]), w = (1 - u) * (1 - u);
        let sz = lerp(b[0], a[0], rn), sy = lerp(b[1], a[1], rn); if (lp > 0) { const c = crKeys(SWING.leap, u, T[2] || (T[2] = [0, 0]), E[0]); sz = lerp(sz, c[0], lp); sy = lerp(sy, c[1] * 1.1, lp); }
        z = off + A * sz + MOVES.TOE * (1 - Math.cos(push)) * w; y = lift * sy + MOVES.TOE * Math.sin(push) * w;
        toe = lerp(crKeys(SWING_TOE.walk, u, T[1])[0], crKeys(SWING_TOE.run, u, T[0])[0], rn);
      }
      const k = f ? 'L' : 'R'; out['f' + k + 'z'] = z; out['f' + k + 'y'] = y; out['t' + k] = toe;
      const fx = MOVES.FOOT_X || 0.11; out['f' + k + 'x'] = f ? -fx : fx;
      if (onG && !m.inSt[f]) { m.hit += (lerp(0.25, 0.6, rn) * clamp01(v / 5) + 0.5 * lp) * (MOVES.HEAVY || 1); if (lp > 0.25 && e === Player) this.stomp(e, z, f ? -fx : fx, m.legDir, lp); } // a footfall: the gun and chest take it (the springs, below); a leap's lands like one
      m.inSt[f] = onG;
    }
    // the hips: the walk vaults over the planted leg (highest mid-stance), the run sinks on it and floats between steps
    const pd = Math.PI * duty, ph = m.ph;
    let hy = lerp(W.hy, R.hy, rn) - fast * 0.015 + lerp(W.vault * Math.cos(2 * (ph - pd)), 0, rn) + hyR;
    if (flight && duty < 0.5) { const q = ((ph % Math.PI) + Math.PI) % Math.PI, fu = clamp01((q - 2 * pd) / (Math.PI - 2 * pd)); hy += rn * (R.fly + fast * (MOVES.FLY_FAST ?? 0.04) + lp * 0.1) * Math.sin(Math.PI * fu) * (1 - chargeStill(e)); }
    out.hy = hy; out.hz = 0.02 * rn;
    const side = Math.cos(ph - pd); // +1 over the right foot, −1 over the left
    out.hx = side * (MOVES.SWAY ? lerp(MOVES.SWAY * 0.8, MOVES.SWAY, rn) : lerp(0.024, 0.008, rn)); out.pR = side * (MOVES.SWAY ? 0.11 : lerp(0.09, 0.06, rn)); // over the planted foot; the free side's hip drops (a tank's whole weight goes over it)
    out.yaw = clamp((out.fRz - out.fLz) / (2 * A), -1.2, 1.2) * lerp(0.13, 0.19, rn); // the hip of the leg ahead goes ahead (+ yaw: the right hip forward)
    out.lean = lerp(W.lean, R.lean, rn) + fast * (MOVES.FAST_LEAN || 0.12) + lp * 0.08;
    return { rn, duty, A, side, fast };
  },

  // a leap landing (2026-10-07: "to sell the weight, leave some debris or mini craters where-ever his footlands"): the roof scorched and
  // chipped under the foot, a puff and a ring, a thud you feel (the camera dips)
  stomp(e, z, x, d, k) {
    const c = Math.cos(d), s = Math.sin(d), w = this.toWorld(e, x * c + z * s, -x * s + z * c, this._sw || (this._sw = [0, 0])), y = e.y, sp = Math.hypot(e.vx, e.vz) || 1;
    Impact.hit(2 + 6 * k, 'point', [w[0], y, w[1]], [e.vx, e.vz]); // a foot's pock (CS-239)
    FX.chips(w[0], y, w[1], { dir: [e.vx / sp, 0.7, e.vz / sp], n: 2 + Math.round(4 * k), speed: [2, 5 + 3 * k], size: [0.02, 0.06] });
    FX.dust(w[0], y, w[1], 3 + Math.round(3 * k), { speed: 2 + 2 * k, size: [0.2, 0.5] });
    FX.ring(w[0], y + 0.03, w[1], 0.1, 0.7 + 0.5 * k, { color: '#e8e0d4', life: 0.18, thick: 0.04, ground: true });
    Cam.kickDir(0, -1, 0, 0.12 + 0.12 * k); Sound.say('leapLand', { k });
  },
  // ── the gun: where his hands carry it, moving with the body ──
  // intent, solved to channels: the right hand's grip at (x right, y up, z ahead) from the neck in the chest's level frame, the gun's
  // yaw and pitch (degrees; yaw + to his right), the left hand on its forend d along the barrel, or free
  grip(o, x, y, z, yw, pt) { o.rR = Math.hypot(x, z); o.aR = Math.atan2(x, z); o.yR = y; o.bY = d2r(yw); o.bP = d2r(pt); o.bR = Math.PI / 2; o.grip = 0; },
  onGun(o, d = 0.21, drop = 0.03) {
    const x = o.rR * Math.sin(o.aR), z = o.rR * Math.cos(o.aR), cp = Math.cos(o.bP);
    const lx = x + Math.sin(o.bY) * cp * d, ly = o.yR + Math.sin(o.bP) * d - drop, lz = z + Math.cos(o.bY) * cp * d;
    o.rL = Math.hypot(lx, lz); o.aL = Math.atan2(lx, lz); o.yL = ly;
  },
  free(o, x, y, z) { o.rL = Math.hypot(x, z); o.aL = Math.atan2(x, z); o.yL = y; },
  // c: { mode, rn (run share), sw (+1 the right leg ahead), v, fall (0..1 falling), up (0..1 rising) }
  carry(e, o, c) {
    const sw = c.sw || 0, rn = c.rn || 0, air = c.mode === 'air', sl = c.mode === 'slide';
    o.eR = 0; o.eL = 0; o.lY = 0; o.lP = 0;
    // low ready (the user's pick, 2026-10-07: "I think low ready is my personal favourite, he looks very cool"; one hand and port arms went):
    // the stock at his shoulder, the muzzle down toward the roof ahead; both hands, compact, steady
    if (sl) { this.grip(o, 0.1, -0.12, 0.26, -10, -6); this.onGun(o); return; }
    const lift = air ? 0.05 + 0.04 * c.fall : 0;
    // the tank's: the gun in his right hand down at his side, the muzzle low ahead, its weight hanging from a straight-ish arm; the left
    // arm free, hanging a little out from the body, swinging against the legs as he runs (nothing hugged to the chest: the chest stays open)
    // (by his own arm and shoulders, so they hang the same on any body: the rigged Clyde's 2.18 m reaches further than the hands the
    // numbers once put at his belt, his elbows bent out)
    if (this.tank(e) && !air) { const b = e.build || {}, La = (b.ua + b.fa) || 0.57, sw0 = b.sw || 0.22, kk = La / 0.57;
      // Natural relaxed heavyweight fighter arms at idle (~18-22 deg elbow bend, elbows tucked cleanly back-out, gun angled low-forward with authority)
      // easing smoothly into full heavy arm swing when running
      const reach = (dx, dz, k) => -(0.05 + Math.sqrt(Math.max(0.01, (k * La) ** 2 - dx * dx - dz * dz)));
      const gz = (0.125 - 0.16 * rn * sw) * kk, fz = (0.085 + 0.30 * rn * sw) * kk;
      const rx = lerp(0.048, 0.070, rn), lx = lerp(0.056, 0.092, rn);
      this.grip(o, sw0 + rx, reach(rx, gz, lerp(0.84, 0.92, rn)), gz, lerp(7, 4, rn), lerp(-20, -28, rn));
      this.free(o, -(sw0 + lx), reach(lx, fz, lerp(0.87, 0.95, rn)), fz);
      o.eR = lerp(0.68, 0.85, rn); o.eL = lerp(-0.68, -0.85, rn);
      return; }
    this.grip(o, 0.09 + 0.02 * rn, -0.2 - 0.03 * rn + lift + 0.012 * rn * sw, 0.2 + 0.015 * rn * sw, -14 + 3 * rn * sw, -38 - 10 * rn + (air ? 20 * c.fall + 8 : 0)); this.onGun(o);
  },
  // the arms' weight: the hands chase where the carry puts them through springs, and every footfall or landing dips them
  ARMS: ['rR', 'aR', 'yR', 'bY', 'bP', 'rL', 'aL', 'yL'],
  arms(e, o, m, hl = 0.065) {
    const dt = m.dt, A = m.arm, kick = m.hit; m.hit = 0;
    if (m.fresh || !A.rR) for (const k of this.ARMS) A[k] = { x: o[k], v: 0 };
    for (const k of this.ARMS) {
      const s = A[k] || (A[k] = { x: o[k], v: 0 });
      if (k === 'yR' || k === 'yL') s.v -= kick * 2;
      if (k === 'bP') s.v -= kick * 4;
      o[k] = dt > 0 ? spring(s, o[k], k === 'bY' || k === 'aR' ? hl * 1.3 : hl, dt) : (s.x = o[k]);
    }
    const cl = m.cl; cl.v += kick * 3; o.cLean += dt > 0 ? spring(cl, 0, 0.08, dt) : 0; // the chest takes the step too
    const hd = m.hd || (m.hd = { x: 0, v: 0 }); hd.v += kick * 2.4; o.hdP += dt > 0 ? spring(hd, 0, 0.1, dt) : 0; // and the head nods with it, a beat late (2026-10-07, the user: "his torso and neck feel very stiff still")
  },

  // ── the strafe: he faces his aim; the legs turn toward where he's going ──
  // returns the legs' direction (root frame, + to his right); backwards past ~110° the cycle runs in reverse
  strafe(e, m, v) {
    if (v < 0.4) return m.legDir;
    const mt = wrapAngle(e.yaw - Math.atan2(e.vx, e.vz)), am = Math.abs(mt);
    if (!m.back && am > 1.95) m.back = true; else if (m.back && am < 1.65) m.back = false; // (a little hysteresis: the hips flip once)
    const want = m.back ? wrapAngle(mt - Math.PI) : mt;
    m.legDir += clamp(wrapAngle(want - m.legDir), -1, 1) * clamp01(m.dt * 14);
    return m.legDir;
  },
  // One planted-foot settle for both heroes; only the stance and the entry pose belong to the hero.
  plantFeet(e, out, m, ST, dt) {
    const F = m.feet;
    // each foot: where it stands in his frame, how far off its place, and its turn off his facing
    let worst = -1, wErr = 0; const err = m.err || (m.err = [0, 0]);
    for (let f = 0; f < 2; f++) {
      const q = F[f], t = ST[f], r = this.toRoot(e, q.x, q.z, _r2), fa = wrapAngle(e.yaw - q.h), de = Math.hypot(r[0] - t[0], r[1] - t[1]), ae = Math.abs(wrapAngle(fa - t[2]));
      err[f] = Math.max(de / 0.2, ae / 0.6, q.down ? 0 : 9);
      if (!q.step && err[f] > wErr) { wErr = err[f]; worst = f; }
    }
    m.stepGap -= dt;
    const busy = F[0].step || F[1].step, other = worst >= 0 ? F[1 - worst] : null;
    if (!busy && worst >= 0 && m.stepGap <= 0 && (wErr > 1 || (m.paired && wErr > 0.3))) { // a step: the one furthest out first; its partner follows if it needs to
      const q = F[worst], fast = Math.abs(m.yawRate) > 4 || wErr > 2;
      q.step = { t: 0, dur: m.stepDur ? m.stepDur[fast ? 1 : 0] : fast ? 0.15 : 0.22, x0: q.x, z0: q.z, h0: q.h }; m.paired = !m.paired && err[1 - worst] > 0.3; m.stepGap = 0.02; // (stepDur: a body's own [calm, quick] steps: Vee's tall stand)
    } else if (!busy && wErr <= 0.3) m.paired = false;
    for (let f = 0; f < 2; f++) {
      const q = F[f], t = ST[f], k = f ? 'L' : 'R';
      if (q.step) { // the arc to its place (recomputed as he turns: it lands where the stance wants it then)
        const s = q.step; s.t += dt; const u = clamp01(s.t / s.dur), eu = Ease.inOutSine(u), w = this.toWorld(e, t[0], t[1], _w2);
        q.x = lerp(s.x0, w[0], eu); q.z = lerp(s.z0, w[1], eu); q.h = s.h0 + wrapAngle(e.yaw - t[2] - s.h0) * eu;
        out['f' + k + 'y'] = 0.075 * Math.sin(Math.PI * u); out['t' + k] = -0.18 * Math.sin(Math.PI * u);
        if (u >= 1) { q.step = null; q.down = true; if (typeof Sound !== 'undefined' && e === Player) { if (e.hero === 'vee' && globalThis.VEE_WALK_V2) Sound.say('stepHeel', { pan: f ? -0.08 : 0.08, k: 0.68 }); else Sound.step(f ? -0.3 : 0.3, 0); } m.hit += 0.15; }
      } else { out['f' + k + 'y'] = 0; out['t' + k] = 0; }
      const r = this.toRoot(e, q.x, q.z, _r2); out['f' + k + 'x'] = r[0]; out['f' + k + 'z'] = r[1];
      const fa = wrapAngle(e.yaw - q.h); out['f' + k + 'a'] = fa; out['k' + k] = fa * 0.8;
    }
  },
  turnLegs(o, d) { // the stride's feet, turned to d about him; the knees and feet along it
    const c = Math.cos(d), s = Math.sin(d);
    for (const k of ['R', 'L']) { const x = o['f' + k + 'x'], z = o['f' + k + 'z']; o['f' + k + 'x'] = x * c + z * s; o['f' + k + 'z'] = -x * s + z * c; }
    o.kR = d * 0.9; o.kL = d * 0.9; o.fRa = d * 0.85; o.fLa = d * 0.85;
  },
};

// ── the procs (anims.js's shape: (body, out) → out) ──
function mvRun(e, out) {
  const M = Moves, m = M.tick(e, 'run'), v = Math.hypot(e.vx, e.vz);
  copyPose(A.STANCE, out); out.grip = 0;
  const d = M.strafe(e, m, v), g = M.gait(e, out, m, v), back = m.back;
  if (m.enter) m.brake = 0;
  m.vPk = Math.max(v, (m.vPk || 0) - m.dt * 4); // (the speed he's braking from, for the stop)
  const acc = m.dt > 0 && !m.fresh ? (v - m.lastV) / m.dt : 0; m.brake = damp(m.brake || 0, clamp01(-acc / 28) * clamp01(v / 2), 14, m.dt); // braking: the feet out ahead, the body back
  M.turnLegs(out, d);
  // the hips go some way with the legs; the chest stays on the aim and counters the hips' swing (less with both hands on the gun)
  const T = e.mvT || MOVES, counter = T.COUNTER || 0.32; // (both hands on the gun, but the shoulders still work against the hips: it was 0.18, "very stiff")
  m.hipY = damp(m.hipY, clamp(-d * 0.55, -0.85, 0.85), 10, m.dt); // (+ yaw turns the hips left: toward a stride to the right is −)
  const swing = out.yaw; out.yaw = m.hipY + swing; out.cYaw = -m.hipY - swing * (1 + counter);
  // the lean: into the run ahead of him; sideways a roll into the side he's going; back on a backpedal; into a start; into a turn
  const ahead = back ? -0.45 : Math.cos(d), lat = back ? 0 : Math.sin(d);
  out.lean = out.lean * Math.max(ahead, 0) - (back ? 0.06 * g.rn + 0.02 : 0) + (e.accelLean || 0) - 0.22 * m.brake;
  out.hy -= 0.04 * m.brake; out.fRz += 0.14 * m.brake * ahead; out.fLz += 0.14 * m.brake * ahead;
  out.roll = -out.pR * 0.45 + lat * 0.08 * g.rn; // (into a turn: manner's bank, anims.js, as every run has it)
  out.cLean = 0.06 * g.rn; out.roll += g.side * (T.ROLL || 0.045) * (0.4 + 0.6 * g.rn); // (curled over the gun; the shoulders tip over the planted foot)
  // the head: level, whatever the chest does (a runner's eyes stay still)
  out.hdP = -out.lean * 0.7 - out.cLean * 0.5; out.hdY = 0;
  // landing, still moving: a smaller give, carried through
  const L = m.land; if (L.t < 0.5) { const env = L.t < 0.05 ? L.t / 0.05 : Math.exp(-(L.t - 0.05) / 0.11); out.hy -= (0.02 + 0.07 * L.k) * env * 0.7; out.lean += (0.04 + 0.1 * L.k) * env * 0.6; }
  // the gun, swung against the leg ahead (the right leg ahead: the right arm back)
  const sw = Math.cos(m.ph) * (back ? 0.4 : 1); // (going backwards the arms stay closer: a backpedal is guarded)
  (T.carry ? T : M).carry(e, out, { mode: 'run', rn: g.rn, sw, v });
  M.arms(e, out, m, T.HL || 0.065);
  m.lastV = v;
  return out;
}

// Stance starts at phase zero. The opposite foot runs half a cycle later.
const VEE_WALK_DUTY = 0.59, VEE_WALK_HZ = 1.25, VEE_WALK_TRACK = 0.058;
// Beat 1: the feet land a little nearer under her (FWD, m) so the trailing leg stays long behind her through the opposite heel strike
const VEE_WALK_FWD = -0.03, VEE_WALK_YAW = 0.062, VEE_WALK_SWAY = 0.8;
const VEE_BOOT_HEEL = -0.031, VEE_BOOT_BALL = 0.115;
const VEE_BOOT_ANKLE = new V3(0, 0.105, -0.014);
// Phase, hip height above the heel-strike low, and pelvis sway. Periodic Hermite tangents make the transfer
// between the two loaded feet continuous. Solved from the stance leg (Beat 0 calibration, 2026-12-01): the low
// at heel strike puts the lead knee near 9° of bend, the 5.5 cm rise peaks at mid-stance, and the descent ends
// before the next strike so the trailing knee stays under ~35° until it pushes off.
// (Beat 1: the fall after mid-stance comes a little sooner, [0.36] and [0.44], so the trailing leg is never stretched past its reach before
// its heel lifts)
const VEE_WALK_BODY = [[0, 0, 0], [0.08, 0.026, 0.01], [0.18, 0.05, 0.022], [0.27, 0.055, 0.029], [0.36, 0.044, 0.022], [0.44, 0.021, 0.01],
  [0.5, 0, 0], [0.58, 0.026, -0.01], [0.68, 0.05, -0.022], [0.77, 0.055, -0.029], [0.86, 0.044, -0.022], [0.94, 0.021, -0.01], [1, 0, 0]];
// The heel-strike low: this far under a straight leg over the flat ankle. Heel-off at 70% of stance; the push
// rolls the boot about its ball, accelerating (power 2.5) to 1.05 rad at toe-off, so the trailing knee keeps
// folding through pre-swing (about 22° → 39°) instead of straightening as the hips rise off the new heel.
// Beat 1 (2026-12-01): an earlier, gentler heel rise to a 34° release (it was 60°), the hips a little higher at the strike, the
// swing lower (6-9 cm under the tread) and its heel up ~15° for the strike.
const VEE_WALK_LOW = 0.0605, VEE_WALK_HEELOFF = 0.74, VEE_WALK_PUSH = 0.62, VEE_WALK_PUSH_POW = 2, VEE_WALK_STRIKE = -0.26;
const veeWalkPush = t => VEE_WALK_PUSH * Math.pow(clamp01((t - VEE_WALK_HEELOFF) / (1 - VEE_WALK_HEELOFF)), VEE_WALK_PUSH_POW);
const VEE_WALK_SWING = [[0, 0, 0], [0.18, 0.066, 0.16], [0.46, 0.082, 0.49], [0.78, 0.048, 0.87], [1, 0, 1]];
const veeCycle = p => p - Math.floor(p);
function veeWalkKeys(keys, u, out, periodic = false, edge = null) {
  let i = 0;
  while (u > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], span = b[0] - a[0], t = (u - a[0]) / span;
  const pre = i ? keys[i - 1] : periodic ? keys.at(-2) : a;
  const post = keys[i + 2] || (periodic ? keys[1] : b);
  const preT = periodic && !i ? pre[0] - 1 : pre[0];
  const postT = periodic && i + 2 === keys.length ? post[0] + 1 : post[0];
  for (let k = 1; k < keys[0].length; k++) {
    const m0 = pre === a ? (edge?.[k - 1] || 0) * span : (b[k] - pre[k]) * span / (b[0] - preT);
    const m1 = post === b ? (edge?.[k - 1] || 0) * span : (post[k] - a[k]) * span / (postT - a[0]);
    out[k - 1] = a[k] + t * (m0 + t * (3 * (b[k] - a[k]) - 2 * m0 - m1 + t * (2 * (a[k] - b[k]) + m0 + m1)));
  }
  return out;
}
function mvVeeWalk(e, out) {
  const w = VeeMove.walkState(e), ph = w.phase;
  const [bob, sway] = veeWalkKeys(VEE_WALK_BODY, veeCycle(ph), w.keys, true);
  const twist = Math.cos(TAU * ph), roll = Math.sin(TAU * ph), arm = -twist;
  copyPose(A.STANCE, out);
  out.hy = e.build.th + e.build.sh + VEE_BOOT_ANKLE.y + 0.04 - VEE_WALK_LOW - e.build.hipH + bob;
  out.hx = sway * VEE_WALK_SWAY; out.hz = 0.012; out.yaw = VEE_WALK_YAW * twist; out.pR = -0.05 * roll;
  out.lean = 0.038; out.cLean = 0; out.roll = 0.023 * roll; out.cYaw = -0.12 * twist;
  out.hdP = -0.015; out.hdY = 0.03 * twist;
  out.rR = Math.hypot(0.167, 0.11 * arm); out.aR = Math.atan2(0.167, 0.11 * arm); out.yR = -0.505 + 0.018 * Math.abs(arm);
  out.rL = Math.hypot(0.165, -0.085 * arm); out.aL = Math.atan2(-0.165, -0.085 * arm); out.yL = -0.49;
  out.eR = out.eL = out.grip = 0;
  out.bY = d2r(161); out.bP = d2r(-32); out.bR = Math.PI / 2;
  return out;
}

// The normal run (Beat 2, 2026-12-02 fix; the user on c8688e7a: "she like almost skips forward ... the way she keeps hitching forward looks
// godawful"). Its contact was 0.37 of a stride at 1.84 Hz: 1.45 m of ground went by under a planted foot that the leg could only sweep 1.06 m,
// and the pelvis made up the 39 cm by sliding back through every stance and slingshotting ahead through each 70 ms flight (+9 m/s over her
// speed, 3.7 times a second). Now nothing is made up: the contact is as long as the leg's sweep at her speed (speed · duty / rate = travel ·
// reach, VeeMove.runState), ~0.15 s at 7.2 m/s (duty 0.27, 221 spm), and the pelvis glides at her own speed. Its only fore-aft motion is a
// stance's braking and push (≤ 1 cm); its rise and fall are a flight under gravity and the stance that catches and relaunches it.
const VEE_RUN = {
  hz: 1.84, travel: 1.055, track: 0.072, strike: 0.13, push: 0.69,
  // duty and cadence by speed (sstep from the walk's top to the run's): a jog's longer contact at a lower cadence, the run's short one
  dutyJog: 0.4, rateJog: 0.74,
  // the hips over the boots: their height at toe-off and at the next strike (the rear knee ~13° and the lead ~25°, Beat 2's tuned ends), the
  // flight's gravity, the stance's braking-and-push (m/s, the pelvis against her speed). The gravity is 1.85 g (2026-12-02, the user on
  // f3a2fed1: "it feels very smooth? Like almost like she has no weight"): at 1.35 g the flight hung like a moon's and the hips travelled
  // 5.9 cm; now a quick arc that drops her hard into the catch, the loaded knee to ~48°, and drives her out of it (~7.9 cm of travel)
  liftOff: 0.058, liftOn: 0.043, grav: 9.81 * 1.85, surge: 0.15,
  // the weight carried up through her (2026-12-02: the chest had been frozen at -3°, 0.007° peak to peak, a mannequin over moving hips):
  // each part answers the hips' drop a beat late, by its own lag (s) and reach: the ribcage nods (rad), the head after it (rad, on the
  // chest), the shoulders settle (m), the hands and the blade sink (m, veemove.js runCarry); the pelvis rolls onto the loaded hip (rad)
  follow: { chest: [0.04, d2r(3.2)], head: [0.05, d2r(2.6)], shoulder: [0.035, 0.016], hand: [0.04, 0.022] }, hipRoll: d2r(10.2),
  // Weight shift by half-phase in Beat 2's own timing (contact to 0.37, the flight after it); each run's own contact is mapped onto it.
  sway: [[0, 0], [0.06, 0.009], [0.16, 0.014], [0.255, 0.01], [0.37, 0], [0.437, -0.003], [0.5, 0],
    [0.56, -0.009], [0.66, -0.014], [0.755, -0.01], [0.87, 0], [0.937, 0.003], [1, 0]],
  // Recovery: phase, forward reach from the pelvis, tread lift and toe angle.
  swing: [[0, -0.436, 0, 0.69], [0.12, -0.45, 0.084, 0.74], [0.24, -0.393, 0.192, 0.65],
    [0.39, -0.219, 0.261, 0.34], [0.52, 0.035, 0.257, 0.12], [0.67, 0.27, 0.203, -0.14],
    [0.8, 0.446, 0.113, -0.17], [0.92, 0.617, 0.049, 0.067], [1, 0.619, 0, 0.13]],
};
// Beat 3, the sprint and the extreme speeds (2026-12-02; docs/refs/vee/sheet2-jog-run-sprint.jpg panels 3-4, sprint-sword-back.jpg, the
// 009 Re:Cyborg run). One stride from the jog up, its stages by speed alone (VeeMove.runState): the sprint (spK, 10.5 m/s), the extreme
// speeds (hiK, 11.4 -> 19.5 m/s, whatever threw her that fast: a charged rush, a grapple, a slide's exit, a Counter, a parry's knock-back)
// and the overdrive past them (ovK, 21 -> 34 m/s). Per stage [jog, sprint, extreme]: cadence (Hz), the leg's sweep (m), the flight's
// gravity (g); past a run the steps get fewer, not faster (Moves.rate): at the extremes they are long low leaps, ~74% of the stride in
// the air. The contact is always what the sweep allows at her speed (speed · duty / rate = travel), so a planted boot never slides.
// drop: the hips lower (m) by [sprint, extreme, overdrive, launch]; lean: the lumbar's pitch (°) added by [sprint, sprint drawn] and the
// launch's first drive; line: the lumbar's own pitch (°, from upright) at the extremes and what the overdrive adds, the pelvis tipped
// under it (pelvis, rad by [sprint, extreme, overdrive]) and the chest on it (chest, °): one straight line from the rear toe through the
// hips and the spine to the head; head: raised against the lean (°) by [sprint, extreme]; back: the stride's sweep moved behind the hips
// (m) by [sprint, extreme]; push: the toe's last pitch at the push by [jog, sprint, extreme]; lift: the swing's clearance gained at a sprint
const VEE_FAST = {
  rate: [1.84, 2.22, 1.72], rateTop: 1.52, travel: [1.055, 1.15, 1.36], travelTop: 1.5, grav: [1.85, 2.15, 0.92], gravTop: 0.72,
  drop: [-0.055, -0.135, -0.04, -0.03], lean: [14.5, 0.5, 4], line: [62.5, 9.5], chest: 1, pelvis: [0.12, 0.62, 0.12], head: [8, 26],
  back: [0.04, 0.16], push: [0.69, 0.84, 1.0], lift: 0.12,
};
// Beat 3B (2026-12-03): three supersonic footwork profiles for Vee (never floaty Clyde bounding leaps; capped literal cadence + dead-level
// predatory torso stillness + razor-low stiletto swing trajectories, live-switchable via Variant 'veeUltraFoot')
const VEE_STAB_SWING = [[0, -0.436, 0, 0.69], [0.1, -0.47, 0.085, 0.88], [0.22, -0.2, 0.185, 0.5],
  [0.38, 0.24, 0.19, 0.08], [0.55, 0.47, 0.15, -0.09], [0.74, 0.58, 0.09, -0.05], [0.9, 0.616, 0.035, 0.06], [1, 0.619, 0, 0.13]];
const VEE_ENGRAVE_SWING = [[0, -0.436, 0, 0.69], [0.14, -0.49, 0.055, 0.86], [0.3, -0.31, 0.13, 0.52],
  [0.48, 0.05, 0.155, 0.15], [0.66, 0.35, 0.115, -0.08], [0.84, 0.56, 0.05, 0.02], [0.94, 0.614, 0.018, 0.09], [1, 0.619, 0, 0.13]];
const VEE_SHOCK_SWING = [[0, -0.436, 0, 0.69], [0.11, -0.5, 0.075, 0.9], [0.25, -0.32, 0.17, 0.55],
  [0.44, 0.14, 0.19, 0.12], [0.64, 0.41, 0.135, -0.11], [0.82, 0.57, 0.06, -0.02], [0.93, 0.616, 0.024, 0.08], [1, 0.619, 0, 0.13]];
const VEE_ULTRA = {
  // A: Blade Gait (frozen predatory torso, capped ~240 spm stiletto stabs, rapid strobe snap-through swing, leg-fan ghosts)
  A: { rate: 1.94, rateTop: 2.02, travel: 1.18, travelTop: 1.28, grav: 2.85, gravTop: 3.1, drop: -0.095, dropOv: -0.025,
    line: [32, 6], chest: 0, pelvis: [0.34, 0.08], head: 16, back: 0.09, bobDamp: 0.94, calm: 0.88, swing: VEE_STAB_SWING, meter: null },
  // B: Heel Engraving + Broken Meter (dead-level eyes, uneven 3-beat catch-catch-drive rhythm, low trouser-cuff skim)
  B: { rate: 1.88, rateTop: 1.96, travel: 1.14, travelTop: 1.24, grav: 2.75, gravTop: 3.0, drop: -0.12, dropOv: -0.032,
    line: [39, 7], chest: 1, pelvis: [0.42, 0.09], head: 20, back: 0.11, bobDamp: 0.96, calm: 0.86, swing: VEE_ENGRAVE_SWING,
    meter: [1.11, 1.09, 0.80], meterTravel: [0.89, 0.91, 1.20] },
  // C: Shock-Step Shear (hybrid: frozen upper stillness, 3-beat aggressive drive, fierce aerodynamic lean, low stiletto whip)
  C: { rate: 1.90, rateTop: 1.98, travel: 1.17, travelTop: 1.3, grav: 2.72, gravTop: 2.95, drop: -0.13, dropOv: -0.035,
    line: [43, 8], chest: 1, pelvis: [0.46, 0.1], head: 22, back: 0.13, bobDamp: 0.95, calm: 0.88, swing: VEE_SHOCK_SWING,
    meter: [1.09, 1.07, 0.83], meterTravel: [0.91, 0.93, 1.17] },
};
// the extreme speeds' swing (VeeMove.runBoot, blended in by hiK): the rear leg left long behind her on the line after the push, then the
// knee driven high and forward and the boot reaching out under it for the next strike. [phase, reach ahead of the hips, lift, toe]; its
// ends are VEE_RUN.swing's (the stance between them is the same)
const VEE_LEAP_SWING = [[0, -0.436, 0, 0.69], [0.12, -0.54, 0.19, 1.0], [0.27, -0.56, 0.36, 1.05], [0.4, -0.42, 0.4, 0.8],
  [0.53, -0.08, 0.36, 0.35], [0.66, 0.28, 0.27, -0.05], [0.8, 0.55, 0.14, -0.2], [0.92, 0.65, 0.05, -0.06], [1, 0.619, 0, 0.13]];
// the brake-skid and the coil it settles into (Shift held on the move, Vee: movement.js updateRush): [skidding, locked] the hips' height
// (pose hy), the lumbar's pitch (°), the head raised against it (°), the pelvis' tip (rad). Its boots (VeeMove.runBoot), each [skidding,
// locked]: ahead of her root (m), out to its side (m), the toe's pitch (the right toes up on the stiletto's tip in the skid), turned out
const VEE_SKID_BODY = { hy: [-0.4, -0.44], lean: [38, 51], head: [26, 30], pelvis: [0.45, 0.7] };
const VEE_SKID = { R: { z: [0.34, 0.27], x: 0.12, t: [-0.32, 0.12], a: d2r(8) }, L: { z: [-0.36, -0.46], x: -0.11, t: [0.55, 0.95], a: d2r(14) } };
// the hips' rise (m above the run's base height) and fore-aft surge (m) at half-phase h of a stride at this rate and contact: a ballistic
// flight from the toe-off height to the strike's, and a stance (one Hermite span) that meets its falling and rising speed at both ends
function veeRunBody(h, duty, rate, out, g = VEE_RUN.grav) {
  const R = VEE_RUN, ts = duty / rate, tf = Math.max(1e-3, (0.5 - duty) / rate);
  const up = (R.liftOn - R.liftOff + g * tf * tf / 2) / tf, down = up - g * tf;
  if (h >= duty) { const t = (h - duty) / rate; out[0] = R.liftOff + up * t - g * t * t / 2; out[1] = 0; return out; }
  const s = h / duty, s2 = s * s, s3 = s2 * s;
  out[0] = (2 * s3 - 3 * s2 + 1) * R.liftOn + (s3 - 2 * s2 + s) * down * ts + (3 * s2 - 2 * s3) * R.liftOff + (s3 - s2) * up * ts;
  out[1] = R.surge * ts / TAU * (Math.cos(TAU * s) - 1); // (slowed through the first half of the contact, pushed back up through the second)
  return out;
}
const _veeBody = [0, 0];
// the hips' load at half-phase h, `lag` seconds ago: +1 at the bottom of the catch, -1 at the top of the flight (by the stride's own lowest
// and highest points, sampled), and how much of a full run's travel this stride has (a jog's shallower bounce carries less up through her)
function veeRunLoad(w, h, out) {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < 25; i++) { const y = veeRunBody(i / 50, w.duty, w.rate, _veeBody, w.grav)[0]; lo = Math.min(lo, y); hi = Math.max(hi, y); }
  const span = Math.max(1e-4, hi - lo), at = (lag) => clamp((hi + lo - 2 * veeRunBody(((h - lag * w.rate) % 0.5 + 0.5) % 0.5, w.duty, w.rate, _veeBody, w.grav)[0]) / span, -1, 1);
  const F = VEE_RUN.follow; out.k = Math.min(1, span / 0.07);
  for (const key in F) out[key] = at(F[key][0]) * F[key][1] * out.k;
  return out;
}
function mvVeeRun(e, out) {
  const w = VeeMove.runState(e), phase = veeCycle(w.phase), half = phase % 0.5, R = VEE_RUN, s = e.scale || 1;
  // the sway keyed in Beat 2's timing: this contact (and its flight) mapped onto that one's
  const C = 0.37, warped = (half < w.duty ? half / w.duty * C : C + (half - w.duty) / (0.5 - w.duty) * (0.5 - C)) + (phase >= 0.5 ? 0.5 : 0);
  const [sway] = veeWalkKeys(R.sway, warped, w.keys, true);
  const [bob, surge] = veeRunBody(half, w.duty, w.rate, _veeBody, w.grav);
  const twist = Math.cos(TAU * phase), roll = Math.sin(TAU * phase), drawn = w.drawn, L = veeRunLoad(w, half, w.load || (w.load = {}));
  // the pelvis dropping onto each loaded hip, at its most through the catch (just before mid-contact) and passing level in the flight
  const tilt = Math.sin(TAU * (phase + 0.25 - 0.42 * w.duty)), drop = Math.sign(tilt) * Math.abs(tilt) ** 1.35;
  // Beat 3 (VEE_FAST): the sprint (spK), the extreme speeds (hiK) and their overdrive (ovK), the launch's first drive (burstK) and the
  // brake-skid into the coil (skidK, settling into the locked coil: lockK) each lower the hips and pitch the line on; all 0 at a jog
  const F = VEE_FAST, U = VEE_ULTRA[w.ultra || 'C'] || VEE_ULTRA.C;
  const sp = w.spK, hi = w.hiK, ov = w.ovK, sk = w.skidK, oc = w.ovChargeK || 0, fast = sp + hi + sk + ov + oc + w.burstK > 0;
  // At supersonic speeds, damp vertical head/pelvis bob so her gaze slices dead-level while her legs blur beneath her
  const bobEff = bob * (1 - U.bobDamp * hi);
  copyPose(A.STANCE, out);
  out.hy = e.build.th + e.build.sh + VEE_BOOT_ANKLE.y - 0.071 - e.build.hipH + bobEff;
  out.hx = sway; out.hz = surge * w.straight / s; out.yaw = d2r(8.5) * twist; out.pR = R.hipRoll * drop;
  out.lean = d2r(11.5 + 3.5 * drawn) + d2r(0.7) * Math.cos(2 * TAU * phase);
  out.cLean = d2r(-3) + L.chest * (1 - 0.75 * hi); out.roll = -0.035 * roll;
  // (2026-12-02: calmer, composed upper-body twist — ±19/25° churned her shoulders and arms wildly while jogging)
  out.cYaw = -d2r(11 + 1.5 * drawn) * Math.cos(TAU * (phase - 0.05));
  out.hdY = out.yaw + out.cYaw; out.hdP = -0.025 + L.head * (1 - 0.85 * hi); out.sR = out.sL = -L.shoulder * (1 - 0.8 * hi);
  if (fast) {
    out.hy += F.drop[0] * sp + U.drop * hi + U.dropOv * ov * hi + F.drop[3] * w.burstK;
    out.lean += d2r(F.lean[0] + F.lean[1] * drawn) * sp + d2r(F.lean[2]) * w.burstK * (1 - hi);
    // drawn, the sword side opened a little: the right shoulder drawn back off the trailing blade
    out.cYaw -= d2r(4) * drawn * sp * (1 - hi);
    // supersonic line: razor-low predatory pitch with frozen upper-body stillness (no roadrunner wobble)
    const driveSurge = w.driveK || 0;
    out.lean = lerp(out.lean, d2r(U.line[0] + U.line[1] * ov + 1.2 * driveSurge), hi);
    out.hy += 0.008 * driveSurge * hi;
    out.cLean = lerp(out.cLean, d2r(U.chest) + 0.25 * L.chest, hi);
    const calm = 1 - U.calm * hi;
    out.cYaw *= calm; out.yaw *= 1 - (U.calm * 0.85) * hi; out.hx *= calm; out.roll *= calm; out.pR *= 1 - 0.78 * hi;
    // the head raised against the lean: eyes dead-level down the runway
    out.hdP -= d2r(F.head[0]) * sp + d2r(U.head) * hi;
    // Running Overdrive mid-sprint charge (Iansan-style, no slowdown): drops lower into the stride with live kinetic tension
    if (oc > 0) {
      const tr = 0.0012 * sstep(0.45, 1, e.rushCharge || 0) * oc;
      out.hy -= 0.055 * oc - tr * Math.sin(e.time * 64 + 1.1);
      out.hx += tr * Math.sin(e.time * 82);
      out.lean += d2r(7.5) * oc;
      out.hdP -= d2r(5.5) * oc;
    }
    if (sk > 0) {
      // the Anchor-Snap heel-plant: instant crouched coil with locked yaw and fine tension tremor before snap-turn release
      const B = VEE_SKID_BODY, lk = w.lockK, c = w.coilK, tr = 0.0015 * sstep(0.5, 1, c) * lk;
      out.hy = lerp(out.hy, lerp(B.hy[0], B.hy[1] - 0.03 * c, lk) + tr * Math.sin(e.time * 61 + 1.3), sk);
      out.hx = lerp(out.hx, tr * Math.sin(e.time * 83), sk); out.hz = lerp(out.hz, 0.05, sk);
      out.lean = lerp(out.lean, d2r(lerp(B.lean[0], B.lean[1] + 3 * c, lk)), sk); out.cLean = lerp(out.cLean, d2r(2), sk);
      out.yaw = lerp(out.yaw, -d2r(6), sk); out.cYaw = lerp(out.cYaw, d2r(5), sk); out.roll = lerp(out.roll, -d2r(2), sk); out.pR = lerp(out.pR, 0, sk);
      out.hdP = lerp(out.hdP, -d2r(lerp(B.head[0], B.head[1], lk)), sk);
    }
    out.hdY = out.yaw + out.cYaw;
  }
  out.grip = out.eR = out.eL = 0;
  return out;
}
mvVeeRun.blend = 0.24;

// standing: planted feet, the weight on the back leg, steps back under him when they're out of place
const _w2 = [0, 0], _r2 = [0, 0];
function mvIdle(e, out) {
  const M = Moves, m = M.tick(e, 'idle'), tank = M.tank(e), ST = tank ? MOVES.tankStance : MOVES.stance, dt = m.dt, F = m.feet;
  copyPose(A.STANCE, out); out.grip = 0;
  if (m.enter) { // where the feet are now (out of a stride, a landing, a clip) is where they stay, until they step
    const v0 = m.fresh ? 0 : m.vPk || 0, pv = e.anim.pose; m.stop.t = 0; m.stop.k = clamp01((v0 - 2) / 4.5); // (how fast he was going before he braked)
    for (let f = 0; f < 2; f++) { const j = f ? e.J.ftL : e.J.ftR, q = F[f]; q.x = j.x; q.z = j.z; q.h = e.yaw - ((f ? pv.fLa : pv.fRa) || 0); q.step = null; q.down = j.y - e.y < 0.05; }
    m.stepGap = 0.05;
  }
  M.plantFeet(e, out, m, ST, dt);
  // the weight: on the planted foot while the other steps, else on the back (right) leg; the free hip drops, the knee eases
  const stepping = F[0].step ? 0 : F[1].step ? 1 : -1, onR = stepping === 0 ? 0 : stepping === 1 ? 1 : 0.72;
  m.wt = damp(m.wt ?? onR, onR, stepping >= 0 ? 14 : 3, dt); const wside = m.wt * 2 - 1, sway = Math.sin(e.time * 0.55) * 0.12; // (a slow shift, ~11 s)
  out.hx = (wside + sway) * 0.03; out.pR = (wside + sway) * 0.07; out.hy = -0.03 - 0.012 * Math.abs(wside);
  // the hips follow the feet; the chest stays on the aim
  const avg = wrapAngle((out.fRa + out.fLa) / 2 - (ST[0][2] + ST[1][2]) / 2);
  out.yaw = clamp(-avg * 0.75, -0.9, 0.9) - 0.16; out.cYaw = -out.yaw + 0.04;
  // loose (2026-10-07, "he still stands too stiff and awkward"): settled into the gun, the shoulders tipped against the hips, the chin down a
  // touch and a little off his line, the whole top of him drifting slowly as he breathes
  const t = e.time; out.lean = 0.1 + Math.sin(t * 0.8 + 1) * 0.014; out.roll = -out.pR * 0.9 + Math.sin(t * 0.6) * 0.02; out.cLean = 0.05; out.cYaw += Math.sin(t * 1.1) * 0.035; out.hdY = 0.08 + Math.sin(t * 0.45) * 0.06; out.hy -= 0.015;
  // the tank stands tall & grounded: towering ~2.16 m presence with relaxed contrapposto weight on back leg, subtle bladed chest, unlocked athletic knees
  if (tank) {
    out.lean = 0.025 + Math.sin(t * 0.8 + 1) * 0.008;
    out.cLean = -0.020;
    out.hy = -0.016 - 0.008 * Math.abs(wside);
    out.hx = (wside + sway) * 0.024;
    out.pR = (wside + sway) * 0.05;
    out.roll = -out.pR * 0.7 + Math.sin(t * 0.6) * 0.012;
    out.yaw = clamp(-avg * 0.75, -0.9, 0.9) - 0.14;
    out.cYaw = -out.yaw + 0.06 + Math.sin(t * 0.9) * 0.02;
    out.hdY = 0.03 + Math.sin(t * 0.45) * 0.03;
  }
  // the breath (manner: deep after effort), into the chest and shoulders
  const br = e.breathPh !== undefined ? Math.sin(e.breathPh) * (e.breathK || 1) : Math.sin(e.time * 1.4);
  out.hy += br * 0.008; out.cLean -= br * 0.022; out.hdP = (tank ? 0.02 : 0.08) - br * 0.012;
  // a stop: the body carries on over the planted feet, then settles back
  const P0 = m.stop; if (P0.t < 0.9 && P0.k > 0) { const u = P0.t, f = u < 0.07 ? u / 0.07 : Math.exp(-(u - 0.07) / 0.16) * Math.cos((u - 0.07) * 9); out.lean += P0.k * 0.3 * f; out.hdP -= P0.k * 0.18 * f; out.hy -= P0.k * 0.07 * Math.sin(Math.PI * clamp01(u / 0.4)); m.hit += u < 0.02 ? P0.k * 0.8 : 0; } // (and the gun swings on with it)
  // landing standing still: the knees give, the body folds over them, then up
  const L = m.land; if (L.t < 0.6) { const env = L.t < 0.05 ? L.t / 0.05 : Math.exp(-(L.t - 0.05) / 0.14); out.hy -= (0.03 + 0.12 * L.k) * env; out.lean += (0.06 + 0.16 * L.k) * env; }
  // left alone (still, nobody near) every so often he rolls his neck and settles his shoulders (silent: no gun handled, rule 9)
  const calm = Math.hypot(e.vx, e.vz) < 0.3 && !F[0].step && !F[1].step && m.land.t > 1 && (typeof nearestThreat !== 'function' || !nearestThreat(e, 14));
  m.calmT = calm ? (m.calmT || 0) + dt : 0;
  if (m.calmT > 7 && !(m.fidT > 0)) { m.fidT = 1e-4; m.calmT = -((e.time * 7.31) % 1) * 5; } // (the next one 7-12 s on; not Math.random: the game shares it, CS-170)
  if (m.fidT > 0) {
    m.fidT += dt; const u = m.fidT / 1.8, w = Ease.inOutSine(clamp01(Math.min(u / 0.2, (1 - u) / 0.25))), a = u * TAU * 1.1;
    if (u >= 1 || !calm) m.fidT = 0;
    else { out.hdY += Math.sin(a) * 0.5 * w; out.hdP += (0.25 - Math.cos(a) * 0.25) * w; out.roll += Math.sin(a) * 0.05 * w; out.cLean -= 0.05 * w * Math.max(0, Math.sin(Math.PI * u)); out.hy += 0.012 * w * Math.max(0, Math.sin(Math.PI * u * 2)); }
  }
  M.carry(e, out, { mode: 'idle', rn: 0, sw: 0, v: Math.hypot(e.vx, e.vz) });
  M.arms(e, out, m, 0.07);
  m.lastV = Math.hypot(e.vx, e.vz);
  return out;
}

// the air: the push, the tuck at the top, the reach for the roof before it comes. Legs as [x, z, height, pitch]; the leap's and the
// push's are [the lead leg, the trail leg], the rest [right, left]
const AIR = {
  tuck: [[0.13, 0.06, 0.42, 0.35], [-0.13, -0.05, 0.36, 0.3]], leap: [[0.13, 0.26, 0.36, 0.25], [0.13, -0.28, 0.3, 0.9]],
  drop: [[0.15, 0.1, 0.2, 0.2], [-0.15, -0.07, 0.25, 0.45]], land: [[0.16, 0.1, 0.04, 0.22], [-0.15, -0.06, 0.07, 0.18]],
  push: [[0.13, 0.2, 0.28, -0.1], [0.13, -0.26, 0.06, 0.95]],
  // (2026-11-26, the animation pass; the user: "some of the poses like jumping for Clyde ... make no physical sense": a standing jump left
  // the ground on the running leap's push, the lead knee already driven up and forward, so nothing was seen to push; and he came down
  // sitting, the feet out in front of an upright chest. A standing jump's push now: both legs long under him, the toes pointed, as the roof
  // is left; the drop's feet under his hips, reaching for it)
  pushUp: [[0.13, 0.04, 0.03, 0.9], [-0.13, -0.05, 0.04, 0.85]],
  _m: [[0, 0, 0, 0], [0, 0, 0, 0]],
  mix(a, b, k, f) { const o = this._m[f]; for (let i = 0; i < 4; i++) o[i] = lerp(i ? a[i] : Math.abs(a[i]), i ? b[i] : Math.abs(b[i]), k); return o; }, // (the leap gathering into a tuck at the top)
};
const air4 = (a, b, c, d, i, fall, reach, take) => lerp(lerp(lerp(a[i], b[i], fall), c[i], reach), d[i], take);
function mvAir(e, out) {
  const M = Moves, m = M.tick(e, 'air'), Ai = m.air, v = Math.hypot(e.vx, e.vz);
  if (m.enter) { Ai.t = 0; Ai.run = v > 3.5; Ai.gy = e.y; Ai.lead = (e.mv.inSt && !e.mv.inSt[0]) ? 1 : -1; Ai.push = e.vy > 3; }
  Ai.t += m.dt; Ai.vy = e.vy;
  copyPose(A.STANCE, out); out.grip = 0;
  // the time left to the roof under him (falling): the legs reach for it in the last fifth of a second
  const gy = (typeof World !== 'undefined' && World.groundAt) ? World.groundAt(e.x, e.z, e.y + 0.1) : Ai.gy, h = Math.max(0, e.y - (Number.isFinite(gy) ? gy : Ai.gy));
  const sdn = Math.max(0, -e.vy), g = MV.GRAV * MV.FALL_MULT, tg = e.vy < 0 ? (-sdn + Math.sqrt(sdn * sdn + 2 * g * h)) / g : 9;
  const up = clamp01(e.vy / 9), fall = sstep(1, -7, e.vy), reach = sstep(0.24, 0.07, tg), take = Ai.push ? 1 - sstep(0.07, 0.2, Ai.t) : 0;
  // the legs (root frame x, z, the foot's height, its pitch): the tuck (both knees up, rising and at the top) or a running leap (the lead
  // knee up, the trail leg back), the drop (open, falling), the reach for the roof, and the push off it
  const lead = Ai.lead > 0 ? 0 : 1;
  for (let f = 0; f < 2; f++) {
    const a = Ai.run ? AIR.mix(AIR.leap[f === lead ? 0 : 1], AIR.tuck[f], 0.55 * (1 - up) * (1 - fall), f) : AIR.tuck[f], b = AIR.drop[f], c = AIR.land[f], d = Ai.run ? AIR.push[f === lead ? 0 : 1] : AIR.pushUp[f], k = f ? 'L' : 'R', sx = f ? -1 : 1;
    out['f' + k + 'x'] = Math.abs(air4(a, b, c, d, 0, fall, reach, take)) * sx; out['f' + k + 'z'] = air4(a, b, c, d, 1, fall, reach, take);
    out['f' + k + 'y'] = air4(a, b, c, d, 2, fall, reach, take); out['t' + k] = air4(a, b, c, d, 3, fall, reach, take); out['k' + k] = 0; out['f' + k + 'a'] = 0;
  }
  // the body: stretched up off the push, curled at the top, upright and open falling, a little forward to meet the roof
  out.hy = lerp(-0.02, 0, take) - 0.03 * (1 - fall) * (1 - take); out.hx = 0; out.pR = 0;
  out.lean = lerp(lerp(0.12, 0.04, fall), 0.1, reach) + (Ai.run ? 0.06 * take + 0.08 * (1 - fall) : -0.05 * take + 0.24 * (1 - fall) * (1 - take) * (1 - reach)); // (standing: the chest lifted on the push, curled over the knees at the top, a ball, not sat upright)
  out.yaw = 0; out.cYaw = 0; out.roll = 0; out.cLean = 0.04 * (1 - fall);
  out.hdP = -out.lean * 0.7 + 0.1 * reach; out.hdY = 0;
  const T = e.mvT || MOVES; (T.carry ? T : M).carry(e, out, { mode: 'air', rn: 1, sw: 0, v, fall, up });
  M.arms(e, out, m, 0.08);
  m.lastV = v;
  return out;
}

// running along a wall: his run, tilted off the wall so his feet are on it (anims.js procWallRun's tilt)
function mvWallRun(e, out) {
  mvRun(e, out);
  out.roll += e.wallRoll || 0; out.hx = -Math.sign(e.wallRoll || 0) * 0.12; out.lean += d2r(6); out.hdP -= d2r(4);
  return out;
}

// the slide: low, the lead leg out along the roof, the other folded under him, leaning back, the gun forward
function mvSlide(e, out) {
  const M = Moves, m = M.tick(e, 'slide'), v = Math.hypot(e.vx, e.vz), sk = clamp01((v - 4) / 10);
  copyPose(A.STANCE, out);
  out.hy = -0.53 - 0.04 * sk + Math.sin(e.time * 37) * 0.004 * sk; out.hz = -0.04; out.hx = 0.03; out.pR = 0.12;
  out.fLx = -0.08; out.fLz = 0.78 + 0.04 * sk; out.fLy = 0.03; out.tL = -0.35; out.fLa = -0.1; out.kL = 0;
  out.fRx = 0.24; out.fRz = -0.02; out.fRy = 0; out.tR = 0.55; out.fRa = 1.0; out.kR = 1.1;
  m.bank = damp(m.bank, clamp(-(e.turn || 0) * v * 0.012, -0.28, 0.28), 8, m.dt);
  // (2026-11-26, the animation pass; the user: "sliding for both of them ... make no physical sense": the hips leaned back 26-36° but the
  // chest curled 8° forward over them and the head pitched down with it, so he sat upright on his folded leg at ten metres a second. A
  // slide leans back off the friction at its feet: reclined ~40°, the chest open, the head up looking where he's going)
  out.lean = -0.62 - 0.12 * sk; out.cLean = 0.02; out.roll = 0.06 + m.bank; out.yaw = -0.1; out.cYaw = 0.1;
  out.hdP = -(out.lean + out.cLean) * 0.8; out.hdY = 0;
  M.carry(e, out, { mode: 'slide', rn: 0, sw: 0, v });
  M.arms(e, out, m, 0.06);
  m.lastV = v;
  return out;
}

mvRun.banks = true;
for (const f of [mvRun, mvIdle, mvAir, mvSlide, mvWallRun]) f.mv = true; // (his own: Gun.pose lets them carry the gun)
