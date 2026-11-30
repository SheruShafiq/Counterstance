// Dev-only (2026-11-28, the Club Fight slice, wave 4): the Taken's 60-bone clips, keyed on dev/motion/rigclips.mjs's terms and solver and
// baked on the Taken's own skeleton (models/taken_b.rig.json) for js/rigwear.js's RigClipPlayer → models/clips/club.taken.json.
// Beat 00:17: ordinary Pluto neighbours whose implants have overdriven them, their bodies puppeteered past what a body should do. So: a
// stance that is a person's (a working colonist, slouched) pulled wrong (hunched, coiled, the head tipped on its side), never still for long
// (the overload twitches it: a jerk of the head, a hitch of a shoulder, the claw of the empty hand, the veins flaring with each), and blows
// thrown with a strength a body hasn't got (wound too far, held trembling, then snapped through). Every blow's timing is the game's own
// (js/clubslice.js TAKEN: the pipe's hit at 0.86 s, the swing's at 0.5, the rush's five at 0.6 + 0.15 i), so the clip played on the blow's
// own clock (RigClip.pick { t }) lands each strike on the frame the parry is judged, after a windup that reads.
//   node dev/motion/takenclips.mjs   → models/clips/club.taken.json
//   clips: idle walk run heavy swing flurry guard parried stagger launch down getup knockdown
import { bake, poseAt, pz, flat, runPose, sm, fast, snap, slow, coil, whip, through, overshoot, clamp, lerp, WHIP } from './rigclips.mjs';

// ── the overload's tremor: a pose shaken, the shake made of a few fast sines (at 30 frames a second they alias into a jitter, which is the
// point), the head and the weapon hand most, the glow flaring with it ──
const H = (t, a, b, c) => Math.sin(t * a + 1.3) * 0.5 + Math.sin(t * b + 4.1) * 0.3 + Math.sin(t * c + 2.2) * 0.2;
function shake(p, amp, t) {
  if (amp <= 0) return p; const o = { ...p }, j = (k) => H(t + k, 71, 113, 167) * amp;
  if (o.hd) o.hd = [o.hd[0] + j(0.1) * 6, o.hd[1] + j(0.7) * 5, o.hd[2] + j(1.9) * 7];
  if (o.sp) o.sp = [o.sp[0] + j(2.3) * 3, o.sp[1] + j(3.1) * 3, o.sp[2] + j(4.7) * 2];
  if (o.cl) o.cl = [o.cl[0] + j(5.3) * 5, o.cl[1] + j(6.1) * 5];
  if (o.wR && o.wR.to) o.wR = { ...o.wR, to: o.wR.to.map((x, i) => x + j(7 + i) * 0.05) };
  if (o.aL && o.aL.d) o.aL = { ...o.aL, d: o.aL.d.map((x, i) => x + j(9 + i) * 0.08), e: (o.aL.e || 0) + j(11) * 12 };
  o.gL = clamp((o.gL ?? 0.3) + j(12.5) * 0.4, 0, 1); o.glow = (o.glow ?? 1) * (1 + Math.abs(j(13.3)) * 0.9);
  return o;
}
// a clip of keys whose tremor follows amp(t)
const shaken = (c, amp) => ({ ...c, f: (t) => shake(poseAt({ ...c, f: undefined }, t), amp(t), t) });
// a jerk: a fast snap out and a slower settle back, peaking at t0 (0 outside it)
const jerk = (t, t0, up = 0.05, down = 0.3) => (t < t0 - up || t > t0 + down ? 0 : t < t0 ? fast((t - (t0 - up)) / up) : 1 - sm((t - t0) / down));

// ── the stance: a colonist hunched forward over the hips, the head tipped onto its right shoulder, the pipe hanging from the right hand with
// its torn end near the floor ahead, the left hand a half-open claw; the left foot forward ──
const PIPE_LOW = { to: [-0.32, -0.9, 0.18], r: 0.92, b: [-0.12, -0.78, 0.6], e: [0, 0.55, 0.85] };
const TS = { hip: [0, -0.12, 0.01], pel: [16, 8, 0], sp: [24, -8, 3], hd: [-24, 6, 16], cl: [12, 4], fR: [-0.15, -0.14, -16, 0, 0], fL: [0.13, 0.17, 12, 0, 0],
  wR: PIPE_LOW, aL: { d: [0.38, -0.72, 0.4], e: 48 }, gR: 1, gL: 0.4, two: 0, glow: 1 };
const st = (o) => pz(TS, o);

const TAKEN = {
  // idle: breathing in the hunch, the head tipped, and the overload's jerks: the head snapped further over and back, a shoulder hitched, the
  // claw clenching, a step's weight shifted; the veins flare with each
  idle: { D: 2.4, loop: true, f: (t) => { const b = Math.sin(t / 2.4 * 2 * Math.PI), j1 = jerk(t, 0.55, 0.04, 0.35), j2 = jerk(t, 1.35, 0.05, 0.25), j3 = jerk(t, 1.95, 0.03, 0.3);
    const p = st({ hip: [0.01 * b, -0.12 + 0.01 * b, 0.01], sp: [24 + 1.5 * b + 6 * j2, -8 - 6 * j2, 3], hd: [-24 + 8 * j1 - 5 * j3, 6 - 10 * j1 + 14 * j3, 16 + 16 * j1 - 8 * j3],
      cl: [12 + 14 * j2, 4 + 3 * j1], aL: { d: [0.38 + 0.12 * j3, -0.72 + 0.2 * j3, 0.4 + 0.15 * j3], e: 48 + 30 * j3 }, gL: 0.4 + 0.55 * j3, glow: 1 + 1.4 * Math.max(j1, j2, j3) + 0.1 * b,
      wR: { ...PIPE_LOW, to: [-0.32, -0.9 + 0.05 * j2, 0.18 + 0.05 * j2] } });
    return shake(p, 0.12 + 0.5 * Math.max(j1, j2, j3), t); } },
  // walk (the stalk): leaning into it, the head held level and forward at its prey while the body rolls under it, an uneven, dragging
  // step, the pipe's end scraping along beside the right foot
  walk: { D: 1.1, loop: true, rootMotion: true, v: 1.6, f: (t) => { const c = Math.cos(2 * Math.PI * t / 1.1), s = Math.sin(2 * Math.PI * t / 1.1);
    const p = runPose(t, 1.1, { hipY: -0.15, hipZ: 0.02, bob: 0.018, bobPh: 0.9, lean: 22, twist: 7, swing: 0.25, st: 0.6, len: 0.66, lift: 0.1 });
    p.pel[0] += 10; p.hip[0] = 0.025 * s; p.hd = [-30, -c * 4, 12 + 3 * s]; p.cl = [12, 4 + 3 * c];
    p.wR = { to: [-0.34, -0.88, 0.05 - 0.1 * c], r: 0.93, b: [-0.15, -0.8, 0.4 - 0.2 * c], e: [0, 0.6, 0.8] };
    p.aL = { d: [0.32, -0.75, 0.35 - 0.25 * c], e: 45 + 10 * s }; p.gR = 1; p.gL = 0.45; p.two = 0; p.glow = 1.1;
    return shake(p, 0.1 + 0.4 * jerk(t, 0.7, 0.04, 0.2), t); } },
  // run (the chase): thrown forward past a runner's lean, the head driven out ahead, the claw reaching, the pipe trailing low behind
  run: { D: 0.62, loop: true, rootMotion: true, v: 4.2, f: (t) => { const c = Math.cos(2 * Math.PI * t / 0.62);
    const p = runPose(t, 0.62, { hipY: -0.1, hipZ: 0.1, bob: 0.035, bobPh: 0.6, lean: 36, twist: 12, swing: 0.9, st: 0.34, len: 1.15, lift: 0.3 });
    p.hd = [-38, 0, 8]; p.cl = [8, 10]; p.wR = { to: [-0.35, -0.65, -0.55 - 0.15 * c], r: 0.92, b: [-0.1, -0.35, -1], e: [0, 1, 0] };
    p.aL = { d: [0.3, -0.25, 0.75 * c + 0.2], e: 35 }; p.gR = 1; p.gL = 0.2; p.two = 0; p.glow = 1.4;
    return shake(p, 0.18, t); } },
  // heavy (the pipe overhead: 1.45 s, the hit at 0.86): both hands on it, raised slow and too far (the back arched past a body's, up on its
  // toes), held there trembling as the overload winds it, then snapped down through the front into the floor, the body folded behind it
  heavy: shaken({ D: 1.45, fade: 0.08, lag: WHIP, steps: [{ foot: 'fL', t0: 0.72, t1: 0.86, h: 0.12, toe: -10 }], k: [
    { t: 0, p: TS },
    { t: 0.2, ease: coil, p: st({ hip: [0, -0.22, 0], pel: [20, 0, 2], sp: [22, 0, -2], hd: [-20, 0, 6], wR: { to: [-0.05, -0.55, 0.75], r: 0.78, b: [0.15, 0.25, 1], e: [0, 1, 0] }, two: 1, gL: 1, cl: [10, 10], glow: 1.5 }) },
    { t: 0.52, ease: fast, arc: [0, 0.35, 0.2], p: st({ hip: [0, 0.0, -0.06], pel: [-6, 0, 0], sp: [-20, 0, 0], hd: [6, 0, 8], fR: [-0.15, -0.16, -16, 18, 0.02], wR: { to: [-0.02, 1, -0.08], r: 0.84, b: [0.02, 0.45, -0.9], e: [0, 0.85, 0.5] }, two: 1, gL: 1, cl: [24, 24], aL: undefined, glow: 2.3 }) },
    { t: 0.72, ease: sm, p: st({ hip: [0, 0.03, -0.09], pel: [-12, 0, 0], sp: [-30, 0, 0], hd: [12, 0, 10], fR: [-0.15, -0.16, -16, 24, 0.03], wR: { to: [0.02, 1, -0.12], r: 0.78, b: [0.02, 0.18, -1], e: [0, 0.95, 0.25] }, two: 1, gL: 1, cl: [26, 26], aL: undefined, glow: 3.1 }) },
    { t: 0.86, ease: whip, arc: [0, 0.18, 0.50], p: st({ hip: [0, -0.46, 0.28], pel: [34, 0, 0], sp: [48, 0, 0], hd: [-34, 0, 6], fL: [0.14, 0.64, 10, 0, 0], fR: [-0.15, -0.32, -12, 28, 0], wR: { to: [0.06, -0.45, 0.92], r: 0.78, b: [0.04, -0.8, 0.6], e: [0, -0.6, -0.8] }, two: 1, gL: 1, aL: undefined, cl: [6, 6], glow: 3.7 }) },
    { t: 1.02, ease: through, p: st({ hip: [0, -0.42, 0.24], pel: [28, 0, 0], sp: [40, 0, 0], hd: [-28, 0, 10], fL: [0.14, 0.62, 10, 0, 0], fR: [-0.15, -0.3, -12, 20, 0], wR: { to: [0.02, -0.50, 0.92], r: 0.84, b: [0.06, -0.75, 0.65], e: [0, -0.6, -0.8] }, two: 1, gL: 1, aL: undefined, glow: 2.2 }) },
    { t: 1.45, ease: overshoot, p: TS }] }, (t) => (t < 0.45 ? 0.05 : t < 0.86 ? lerp(0.25, 1.1, (t - 0.45) / 0.41) : t < 1.0 ? 0.6 : 0.15)),
  // swing (0.95 s, the hit at 0.5): the pipe cocked back over the right shoulder, the body wound round to its right, a tremor at the top,
  // then whipped flat across the front from right to left and through
  swing: shaken({ D: 0.95, fade: 0.06, lag: WHIP, steps: [{ foot: 'fL', t0: 0.4, t1: 0.5, h: 0.09, toe: -8 }], k: [
    { t: 0, p: TS },
    { t: 0.34, ease: coil, p: st({ hip: [-0.03, -0.16, -0.05], pel: [10, -42, -5], sp: [12, -34, 5], hd: [-14, 40, 12], wR: { to: [-0.82, 0.45, -0.25], r: 0.86, b: [-0.45, 0.4, -0.8], e: [0.65, 0.1, -0.35] }, cl: [20, 6], aL: { d: [0.75, -0.2, 0.55], e: 40 }, gL: 0.8, glow: 1.9 }) },
    { t: 0.43, ease: sm, p: st({ hip: [-0.03, -0.17, -0.06], pel: [10, -48, -6], sp: [12, -38, 6], hd: [-14, 44, 14], wR: { to: [-0.84, 0.48, -0.32], r: 0.86, b: [-0.4, 0.35, -0.85], e: [0.7, 0.1, -0.3] }, cl: [22, 6], aL: { d: [0.8, -0.15, 0.6], e: 35 }, gL: 0.9, glow: 2.7 }) },
    { t: 0.5, ease: whip, arc: [0, 0.05, 0.7], p: st({ hip: [0.02, -0.26, 0.14], pel: [18, 20, 4], sp: [18, 14, -4], hd: [-18, -8, 8], fL: [0.13, 0.42, 12, 0, 0], wR: flat(0, 8, 1, [0.04, -0.12, 1], 0.96), aL: { d: [0.55, -0.6, -0.4], e: 30 }, glow: 3.4 }) },
    { t: 0.6, ease: through, arc: [0.2, -0.05, 0.4], p: st({ hip: [0.04, -0.26, 0.14], pel: [18, 48, 5], sp: [18, 34, -5], hd: [-18, -32, 6], fL: [0.13, 0.42, 12, 0, 0], wR: flat(118, -14, 1, [0.88, -0.32, 0.25], 0.88), aL: { d: [0.3, -0.6, -0.6], e: 40 }, glow: 2.1 }) },
    { t: 0.95, ease: overshoot, p: TS }] }, (t) => (t > 0.3 && t < 0.5 ? 0.9 : 0.12)),
  // guard: braced hunched pipe-block across the chest when deflecting/recovering
  guard: { D: 1.2, loop: true, f: (t) => { const b = Math.sin(t / 1.2 * 2 * Math.PI);
    return shake(st({ hip: [0, -0.22 + 0.01 * b, -0.04], pel: [18, 10, 0], sp: [26 + b * 1.4, -6, 4], hd: [-22, 4, 14], wR: { to: [0.22, -0.22, 0.78], r: 0.74, b: [-0.75, 0.52, 0.40], e: [0.1, 0.25, 1] }, two: 1, gL: 1, cl: [14, 14], glow: 1.8 + 0.2 * b }), 0.2, t); } },
};
// flurry (the rush: 1.75 s, five blows at 0.6, 0.75, 0.9, 1.05, 1.2): dropped low and coiled, the pipe drawn back, shaking hard (the tell
// that reads: get ready to tap), then five strikes alternating high and low, each from a chamber on the other side, the body driven forward
// through them; overextended after the last, and back
{
  const T0 = 0.6, DT = 0.15, Y = [0.3, -0.1, 0.2, -0.3, 0.1];
  const strike = (i) => { const hi = Y[i] > 0, fore = i % 2 === 0, side = fore ? 1 : -1, ph = hi ? 20 + Y[i] * 40 : -20 + Y[i] * 50, z = 0.06 * i;
    return st({ hip: [0, -0.26, 0.1 + z], pel: [20, side * 22, 0], sp: [24, side * 18, side * 4], hd: [-22, -side * 14, 10], fL: [0.13, 0.32 + z, 12, 0, 0], fR: [-0.15, -0.16 + z * 0.6, -16, 0, 0],
      wR: flat(side * 12, ph, side, [side * 0.12, hi ? 0.1 : -0.35, 1], 0.96), aL: { d: [0.6, -0.4, -0.3], e: 50 }, gL: 0.9, two: 0, cl: [hi ? 18 : 8, 6], glow: 3.4 }); };
  const chamber = (i) => { const hi = Y[i] > 0, fore = i % 2 === 0, side = fore ? 1 : -1, z = 0.06 * Math.max(0, i - 1);
    return st({ hip: [0, -0.24, 0.08 + z], pel: [18, -side * 26, 0], sp: [20, -side * 22, 0], hd: [-22, side * 18, 12], fL: [0.13, 0.3 + z, 12, 0, 0], fR: [-0.15, -0.16 + z * 0.6, -16, 0, 0],
      wR: flat(-side * 85, hi ? 25 : -5, side, [-side * 0.7, hi ? 0.25 : -0.2, 0.25], 0.84), aL: { d: [0.55, -0.5, 0.2], e: 60 }, gL: 0.7, two: 0, cl: [14, 6], glow: 2.4 }); };
  const k = [{ t: 0, p: TS },
    { t: 0.26, ease: sm, p: st({ hip: [0, -0.32, -0.04], pel: [26, -14, 0], sp: [34, -12, 0], hd: [-34, 10, 18], fL: [0.13, 0.26, 12, 0, 0], wR: { to: [-0.6, -0.45, -0.55], r: 0.88, b: [-0.3, -0.25, -1], e: [0, 1, 0] }, aL: { d: [0.45, -0.4, 0.7], e: 55 }, gL: 0.3, cl: [16, 12], glow: 2.2 }) },
    { t: 0.5, ease: sm, p: st({ hip: [0, -0.34, -0.06], pel: [28, -18, 0], sp: [36, -16, 0], hd: [-36, 12, 22], fL: [0.13, 0.26, 12, 0, 0], wR: { to: [-0.62, -0.42, -0.6], r: 0.88, b: [-0.3, -0.2, -1], e: [0, 1, 0] }, aL: { d: [0.5, -0.35, 0.75], e: 50 }, gL: 0.9, cl: [18, 14], glow: 3 }) }];
  for (let i = 0; i < 5; i++) { k.push({ t: T0 + DT * i - 0.075, ease: fast, p: chamber(i) }); k.push({ t: T0 + DT * i, ease: whip, arc: [0, 0, 0.55], p: strike(i) }); }
  k.push({ t: 1.32, ease: fast, p: pz(strike(4), { hip: [0, -0.34, 0.4], sp: [36, 10, 0], pel: [26, 10, 0], fL: [0.13, 0.6, 12, 0, 0], glow: 2 }) }, { t: 1.75, ease: sm, p: TS });
  TAKEN.flurry = shaken({ D: 1.75, fade: 0.05, lag: [0.02, 0.006, -0.01], k }, (t) => (t < 0.2 ? 0.1 : t < 0.56 ? lerp(0.4, 1.3, (t - 0.2) / 0.36) : t < 1.25 ? 0.35 : 0.15));
}
Object.assign(TAKEN, {
  // parried (stagger 0.55-0.85 s after a parry): thrown back hard, the head whipped back, the pipe flung up and the free arm out, a ragged
  // step back to catch it, then hunched forward again; the overload spikes with the shock
  parried: shaken({ D: 0.8, fade: 0.03, lag: [0, 0.01, 0.025], steps: [{ foot: 'fR', t0: 0.06, t1: 0.22, h: 0.11, toe: -15 }, { foot: 'fL', t0: 0.16, t1: 0.3, h: 0.06 }], k: [
    { t: 0, p: st({ hip: [0, -0.22, 0.08], sp: [24, 6, 0], wR: flat(0, 10, 1, [0.04, -0.05, 1], 0.94), glow: 2 }) },
    { t: 0.06, ease: snap, p: st({ hip: [0.02, -0.06, -0.14], pel: [-18, 16, 8], sp: [-32, 20, 12], hd: [38, 22, 24], cl: [26, 16], wR: { to: [-0.55, 0.75, -0.25], r: 0.9, b: [-0.3, 0.8, -0.5], e: [0, 0, 1] }, aL: { d: [0.9, 0.35, -0.3], e: 15 }, gL: 0, two: 0, glow: 3.8 }) },
    { t: 0.24, ease: fast, p: st({ hip: [0.01, -0.2, -0.32], pel: [0, 8, 2], sp: [-8, 10, 4], hd: [14, 10, 18], fR: [-0.15, -0.5, -16, 0, 0], fL: [0.13, -0.02, 12, 0, 0], wR: { to: [-0.6, 0.1, -0.1], r: 0.88, b: [-0.4, 0.3, -0.85], e: [0, 1, 0] }, aL: { d: [0.75, -0.2, 0.1], e: 40 }, gL: 0.2, glow: 2.4 }) },
    { t: 0.44, ease: sm, p: st({ hip: [0, -0.24, -0.26], pel: [22, 6, 0], sp: [32, -6, 0], hd: [-26, 6, 20], fR: [-0.15, -0.5, -16, 0, 0], fL: [0.13, -0.02, 12, 0, 0], glow: 1.6 }) },
    { t: 0.8, ease: sm, p: pz(TS, { hip: [0, -0.12, -0.2], fR: [-0.15, -0.5, -16, 0, 0], fL: [0.13, -0.02, 12, 0, 0] }) }] }, (t) => (t < 0.3 ? 1.2 : 0.4)),
  // stagger (a hit taken standing: a flinch): the head and chest jerked back, the knees giving, and back into the hunch
  stagger: shaken({ D: 0.45, fade: 0.03, k: [
    { t: 0, p: TS },
    { t: 0.05, ease: snap, p: st({ hip: [0, -0.16, -0.06], pel: [4, 10, 4], sp: [-12, 12, 6], hd: [22, 14, -10], cl: [20, 12], aL: { d: [0.8, -0.1, -0.2], e: 30 }, gL: 0.1, glow: 2.6 }) },
    { t: 0.2, ease: fast, p: st({ hip: [0, -0.2, -0.04], sp: [32, -4, 0], hd: [-30, 0, 20], glow: 1.6 }) },
    { t: 0.45, ease: sm, p: TS }] }, (t) => (t < 0.2 ? 1 : 0.3)),
  // launch (thrown through the air by a blast or a dive's wave, its state 'flung': the body turned head over heels by js/bodies.js): the
  // limbs flung out and flailing against it, the pipe let go of in the grip, the veins at their brightest
  launch: { D: 0.7, loop: true, f: (t) => { const a = Math.sin(2 * Math.PI * t / 0.7), b = Math.cos(2 * Math.PI * t / 0.7);
    return shake({ hip: [0, 0.02, 0], pel: [-20, 0, 0], sp: [-26 + 6 * a, 4 * b, 0], hd: [30, 10 * b, 14], cl: [24, 24], fR: [-0.18, 0.25 + 0.15 * a, -20, -20, 0.35 + 0.1 * b], fL: [0.18, -0.1 - 0.15 * a, 20, 20, 0.2 - 0.1 * b],
      wR: { to: [-0.8, 0.5 + 0.2 * a, -0.2], r: 0.92, b: [-0.5, 0.6, -0.6], e: [0, 0, 1] }, aL: { d: [0.85, 0.45 - 0.2 * a, -0.25 + 0.2 * b], e: 20 + 15 * a }, gR: 0.8, gL: 0, two: 0, glow: 3.4 }, 0.5, t); } },
  // down (lying, its state 'downed': laid flat by js/bodies.js about the hips): slack, the legs out, the arms loose, the head lolled; the
  // overload still jerking it
  down: { D: 1.8, loop: true, f: (t) => { const j1 = jerk(t, 0.5, 0.04, 0.3), j2 = jerk(t, 1.3, 0.03, 0.4);
    return shake({ hip: [0, 0, 0], pel: [0, 0, 0], sp: [-6 + 10 * j1, 4 * j2, 0], hd: [12 - 16 * j1, 30, 20 + 10 * j2], cl: [4 + 20 * j2, 4], fR: [-0.18, 0.02, -25, -20, 0.02 + 0.06 * j1], fL: [0.2, 0.06, 25, -20, 0.02],
      wR: { to: [-0.85, -0.45 + 0.4 * j2, 0.05], r: 0.92, b: [-0.6, -0.5, 0.6], e: [0, 0, 1] }, aL: { d: [0.85, -0.45 + 0.3 * j1, -0.05], e: 15 + 50 * j1 }, gR: 0.7, gL: 0.2 + 0.7 * j1, two: 0, glow: 1.3 + 2 * Math.max(j1, j2) }, 0.15 + 0.5 * Math.max(j1, j2), t); } },
  // getup (its state 'rising'): not a person getting up, a puppet pulled up: the chest lifted first as if by a string, the head left
  // hanging behind it, the legs dragged under late, then the head snapped upright
  getup: shaken({ D: 0.9, fade: 0.04, k: [
    { t: 0, p: { hip: [0, -0.62, -0.1], pel: [40, 0, 0], sp: [44, 0, 0], hd: [20, 10, 30], fR: [-0.16, 0.3, -15, 0, 0], fL: [0.17, -0.3, 15, 40, 0], wR: { to: [-0.6, -0.75, 0.3], r: 0.9, b: [-0.3, -0.7, 0.6], e: [0, 0, 1] }, aL: { d: [0.3, -0.9, 0.4], e: 10 }, gR: 1, gL: 0.1, glow: 2.4 } },
    { t: 0.3, ease: fast, p: { hip: [0, -0.4, -0.04], pel: [10, 0, 0], sp: [-14, 0, 0], hd: [34, 6, 34], fR: [-0.16, 0.2, -15, 0, 0], fL: [0.17, -0.25, 15, 30, 0.02], cl: [26, 22], wR: { to: [-0.7, -0.65, 0.1], r: 0.9, b: [-0.3, -0.8, 0.4], e: [0, 0, 1] }, aL: { d: [0.6, -0.75, 0.1], e: 10 }, gR: 1, gL: 0.1, glow: 3 } },
    { t: 0.6, ease: sm, p: st({ hip: [0, -0.18, 0], sp: [10, -6, 0], hd: [20, 6, 30], glow: 2.2 }) },
    { t: 0.72, ease: snap, p: st({ hd: [-28, 6, 18], glow: 3 }) },
    { t: 0.9, ease: sm, p: TS }] }, (t) => (t < 0.7 ? 0.6 : 0.3)),
  // knockdown (whole, for a body that falls where it stands; the films show it): blasted back off its feet, down on its back, a jerk, then
  // pulled up as getup is
  knockdown: shaken({ D: 2.1, fade: 0.03, k: [
    { t: 0, p: TS },
    { t: 0.07, ease: snap, p: st({ hip: [0, -0.12, -0.18], pel: [-26, 6, 4], sp: [-32, 8, 8], hd: [34, 8, 14], wR: { to: [-0.8, 0.5, -0.2], r: 0.92, b: [-0.5, 0.6, -0.6], e: [0, 0, 1] }, aL: { d: [0.9, 0.4, -0.2], e: 20 }, two: 0, gL: 0, cl: [22, 18], glow: 3.6 }) },
    { t: 0.32, ease: slow, p: { hip: [0, -0.52, -0.44], pel: [-50, 0, 0], sp: [-16, 0, 0], hd: [28, 0, 10], fR: [-0.16, 0.3, -15, -10, 0.14], fL: [0.17, 0.12, 15, -10, 0.24], wR: { to: [-0.85, 0.2, -0.2], r: 0.92, b: [-0.5, 0.3, -0.8], e: [0, 0, 1] }, aL: { d: [0.9, 0.1, -0.4], e: 20 }, gR: 0.8, glow: 2.6 } },
    { t: 0.48, ease: fast, p: { hip: [0, -0.78, -0.52], pel: [-74, 0, 0], sp: [-12, 0, 0], hd: [36, 18, 20], fR: [-0.16, 0.5, -15, -30, 0], fL: [0.18, 0.42, 20, -30, 0.06], wR: { to: [-0.85, -0.3, 0.05], r: 0.92, b: [-0.6, -0.3, 0.6], e: [0, 0, 1] }, aL: { d: [0.8, -0.55, -0.2], e: 10 }, gR: 0.7, gL: 0.1, glow: 2 } },
    { t: 0.8, ease: sm, p: { hip: [0, -0.76, -0.5], pel: [-68, 0, 0], sp: [-6, 0, 0], hd: [16, 26, 24], fR: [-0.16, 0.48, -15, -25, 0.06], fL: [0.18, 0.3, 20, -20, 0.1], wR: { to: [-0.85, -0.05, 0.05], r: 0.92, b: [-0.6, 0, 0.6], e: [0, 0, 1] }, aL: { d: [0.8, -0.2, -0.1], e: 60 }, gR: 0.7, gL: 0.9, glow: 3.4 } },
    { t: 1.1, ease: sm, p: { hip: [0, -0.74, -0.48], pel: [-66, 0, 0], sp: [-8, 0, 0], hd: [26, 30, 26], fR: [-0.16, 0.48, -15, -25, 0], fL: [0.18, 0.3, 20, -20, 0.08], wR: { to: [-0.85, -0.3, 0.05], r: 0.92, b: [-0.6, -0.3, 0.6], e: [0, 0, 1] }, aL: { d: [0.8, -0.55, -0.1], e: 14 }, gR: 0.7, gL: 0.1, glow: 1.6 } },
    { t: 1.45, ease: fast, p: { hip: [0, -0.5, -0.06], pel: [12, 0, 0], sp: [-14, 0, 0], hd: [34, 6, 34], fR: [-0.16, 0.2, -15, 0, 0], fL: [0.17, -0.25, 15, 30, 0.02], cl: [26, 22], wR: { to: [-0.7, -0.65, 0.1], r: 0.9, b: [-0.3, -0.8, 0.4], e: [0, 0, 1] }, aL: { d: [0.6, -0.75, 0.1], e: 10 }, gR: 1, gL: 0.1, glow: 3 } },
    { t: 1.75, ease: sm, p: st({ hip: [0, -0.18, 0], sp: [10, -6, 0], hd: [20, 6, 30], glow: 2.2 }) },
    { t: 1.86, ease: snap, p: st({ hd: [-28, 6, 18], glow: 3 }) },
    { t: 2.1, ease: sm, p: TS }] }, (t) => (t < 0.1 ? 1 : t > 0.7 && t < 0.95 ? 0.9 : t > 1.1 ? 0.5 : 0.25)),
});
TAKEN.stalk = TAKEN.walk;

bake('taken', TAKEN);
