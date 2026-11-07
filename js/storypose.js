// ─── Counterstance · the story's own poses: Chapters 6 and 7 (HQ-2026-11-03-001 and -002, the animation lane, 2026-11-04) ─────────────
// Four clips the chapters asked for through their hooks, each the body's own pose (never how a parry works: rule 1's one parry plays from
// any of them as from any other pose, and a clip or an overlay takes her body at once, so none of them paints over a parry's frames):
//   vOpenGuard  Chapter 6, between his strings: "whenever he comes at her, she opens her arms as if he's coming in for a hug, and is forced
//               to parry him instead". Her arms wide toward him, the blade hanging from her right hand, the weight forward; a breathing
//               loop, shown while Chapter6.guarding() (veemove.js pose() calls StoryPose.hero)
//   vEmbrace    Chapter 6's hug: her arms round his waist under his held-out arms, her cheek on his right shoulder, her blade down across
//               his back (the last hug's cut comes from this hold). His side: rigid, arms held out from him (.him), then closing round
//               her shoulders, his head down to hers (.melt). Solved by the numbers (AGENTS §5, pose-solve with the head goal; the measures
//               are in this pass's commit): her hands 4 cm behind his back, her head 13 cm from his shoulder joint, chests touching
//   vTrailWalk  Chapter 7, the walk to the chapel: "She begins walking, into nothingness, her weapon trailing behind her". Shoulders down,
//               head down, the blade low in her right hand, its point a hand above the ground behind her; over her own walking legs
//   cOathCorpse Chapter 7, his body keeping their oath: "With complete disregard for what a body can and can't do, bending in directions it
//               never should, Clyde's body parries everything". Upright, hung like a puppet from the chest: the head lolling, the hips
//               folded forward and the chest bent back the wrong way, the knees knocking, a foot on its toes. The oath raises the arm to
//               each blow (oath.js); each blow jerks the rest of him the wrong way, the head snapping back and flopping
'use strict';

const SP = {
  // (solved 2026-11-04: pose-solve on Vee's and Clyde's builds, 0.42 m apart as Chapter 6's hug stands them; full poses, every channel)
  HER: PD({ hx: 0.02, hy: -0.075, yaw: 5, lean: 17.4, roll: -16, cYaw: 5, cLean: 17.4, hdP: -10, hdY: -46.1, rR: 0.433, aR: 47.2, yR: -0.234, bY: -76.8, bP: -63.3, rL: 0.336, aL: 8.2, yL: -0.333, fRx: 0.106, fRz: 0.041, fLx: -0.123, fLz: -0.093, eR: -38.7, eL: 26.6, sR: 0.008, sL: 0.004 }, basePose()),
  HIM: PD({ rR: 0.4, aR: 84, yR: -0.52, rL: 0.4, aL: -84, yL: -0.52, eR: -15, eL: 15, hdP: -4, lean: -2, fRx: 0.11, fLx: -0.11, fRz: 0.02, fLz: -0.02 }, basePose()),
  MELT: PD({ hy: -0.03, yaw: 4.7, lean: -3, roll: 3, cYaw: 4.7, cLean: -2, hdP: 26, hdY: 32, rR: 0.398, aR: 40, yR: -0.09, rL: 0.413, aL: -0.5, yL: -0.21, fRx: 0.11, fRz: 0.02, fLx: -0.11, fLz: -0.02, eR: -52, eL: 44.7, sR: 0.01, sL: 0.006 }, basePose()),
  // the corpse: folded at the hips, the chest bent back past them, tilted, the head hanging; arms dead at its sides; the knees together
  // and knocking in, both feet dragging on their toes (HQ's gate, 2026-11-04: "keep the knees together and the feet dragging")
  CORPSE: PD({ hy: -0.06, hz: -0.03, lean: 20, cLean: -21, roll: 9, pR: 7, cYaw: -12, hdP: 58, hdY: 16, rR: 0.17, aR: 98, yR: -0.6, rL: 0.2, aL: -86, yL: -0.58, eR: 20, eL: -10, fRx: 0.05, fRz: 0.03, fLx: -0.06, fLz: -0.05, fLy: 0.02, tR: 22, tL: 36, fRa: -6, fLa: 8, kR: -22, kL: 20, sR: -0.012, sL: 0.006 }, basePose()),
  T: {}, // (the layers' scratch pose: no allocation per frame)
  armed: new WeakSet(),
};

const StoryPose = {
  force: null, at: null, // (a sheet's: dev/scenarios/story-poses.js shows a layer outside its chapter, facing a point)
  // Vee as the player (veemove.js pose(), before the wrist): the chapter's layer eased in and out, gone at once under a clip or an overlay
  // (as the motion pass's own layers: a parry's first frames are the clip's)
  // the story's walk cap, read live from the scenes' own state (2026-11-07: it set the player's walk toggle and gave it back only on a tick
  // inside the scene, so leaving Chapter 7 any other way left Vee walking everywhere after; nothing stored now, so no way out can leak it)
  walkCap(P) {
    if (!P || P.hero !== 'vee') return false;
    const f7 = typeof Chapter7 !== 'undefined' && Chapter7.scene && Chapter7.scene.f, S6 = typeof Chapter6 !== 'undefined' && Chapter6.scene;
    return this.force === 'walk' || !!(f7 && f7.ph === 'walk') || !!(S6 && S6.f.ph === 'after' && S6.f.low && S6.f.low.stood);
  },
  hero(P, p, m, dt, own, free, v) {
    const c6 = !own && free && (this.force === 'guard' || (typeof Chapter6 !== 'undefined' && Chapter6.scene && Chapter6.guarding())) ? 1 : 0;
    const f7 = typeof Chapter7 !== 'undefined' && Chapter7.scene && Chapter7.scene.f, left = typeof Chapter6 !== 'undefined' && Chapter6.scene && Chapter6.scene.f.ph === 'after' && Chapter6.scene.f.low && Chapter6.scene.f.low.stood, c7 = !own && free && P.onGround && (this.force === 'walk' || (f7 && f7.ph === 'walk') || left) ? 1 - sstep(2.6, 4.6, v) : 0; // (left: up from him into the walk, HQ 2026-11-04) // (a run is her own run)
    if (own) m.spG = m.spW = 0; else { m.spG = damp(m.spG || 0, c6, c6 ? 7 : 11, dt); m.spW = damp(m.spW || 0, c7, 5, dt); }
    m.story = m.spG > 0.05 || m.spW > 0.05; // (veemove.js: no sheathing by herself inside them; both are about the blade in her hand)
    if (m.story && P.vGrip === VG.SHEATH && P.state === 'free' && !m.tr) VeeMove.grip(P, VG.REV, 'draw', true);
    // Chapter 7's walk is a walk (HQ, 2026-11-04: "cap her to a walk ... story first; she can still steer"): a sprint let go while it's on; the
    // gait itself capped by walkCap, read by movement.js, never through the player's own walk toggle
    if (this.walkCap(P) && P.sprint && P.stopSprint) P.stopSprint();
    if (m.spG > 0.002) Chapter6.pose.guard(P, p, m.spG, v);
    if (m.spW > 0.002) Chapter7.pose.walk(P, p, m.spW, v);
  },
  // vOpenGuard: the arms open wide toward him, a little forward of her shoulders, elbows soft and down; the blade hanging from the right hand
  // (pointing down and out, harmless: she won't strike); the chest open, the chin up toward him, the weight on the front foot, the back heel
  // up. The breath swells the opening; a slow sway forward and back, offering. Walking, only the arms and the chest
  guard(P, p, w, v) {
    const T = copyPose(p, SP.T), m = VeeMove.st(P), b = Math.sin(m.breath), sway = Math.sin(P.time * 2.1), legs = 1 - sstep(0.5, 1.3, v);
    // (HQ's gate, 2026-11-04: "wide and forward toward him, at chest height ... the exact pose that becomes the embrace if he stepped in")
    T.rR = T.rL = 0.5 + 0.012 * b; T.aR = d2r(41 + 2.5 * b); T.aL = -T.aR; T.yR = T.yL = -0.2 + 0.01 * b; T.grip = 0;
    T.bY = d2r(70); T.bP = d2r(-68); T.bR = 0; T.cLean = d2r(-4); T.sR = T.sL = 0.004 + 0.004 * b; T.cYaw = 0;
    VeeMove.elbowTo(P, T, 'R', [0.6, -1, -0.1], 1); VeeMove.elbowTo(P, T, 'L', [-0.6, -1, -0.1], 1);
    if (legs > 0) { const L = { hy: -0.07 + 0.005 * b, hx: 0, hz: 0.05 + 0.012 * sway, lean: d2r(14 + 1.5 * sway), roll: 0, yaw: 0, pR: 0, fRx: 0.14, fRz: 0.2, fLx: -0.13, fLz: -0.19, fRy: 0, fLy: 0, tL: d2r(24), tR: 0, fRa: d2r(6), fLa: -d2r(14) }; for (const k in L) T[k] = lerp(T[k], L[k], legs); }
    // her face to him (the head and a little of the chest; the body's facing is the player's)
    const e = (Chapter6.scene && Chapter6.scene.boss) || this.at; if (e) { const a = clamp(wrapAngle(Math.atan2(e.x - P.x, e.z - P.z) - P.yaw - T.yaw), -1.4, 1.4); T.cYaw = a * 0.35; T.hdY = clamp(a - T.cYaw, -1.0, 1.0); }
    T.hdP = -d2r(5) - 0.01 * b;
    VeeMove.mixPose(p, T, w);
  },
  // vTrailWalk: over her walking legs (the motion pass's walk), the upper body given up: shoulders down, head down, a slight curl; the right
  // arm hanging long and a little behind, the blade trailing back from it with its point held a hand above the ground (from the hand's own
  // height each frame: the ground under her, slopes and steps); the left arm loose, swinging a little with the stride
  walk(P, p, w, v) {
    const T = copyPose(p, SP.T), ph = P.runPhase || 0, sw = Math.cos(ph), still = 1 - sstep(0.3, 0.9, v);
    T.sR = T.sL = -0.022; T.hdP = d2r(30) + 0.015 * Math.sin(ph * 2); T.hdY *= 0.3; T.lean = d2r(8); T.cLean = d2r(7); T.hy -= 0.015 * still; T.cYaw *= 0.5;
    T.rR = 0.25; T.aR = d2r(122 + 4 * sw); T.yR = -0.55; T.eR = 0; T.grip = 0; T.bK = 1; T.bR = 0; T.bY = d2r(166);
    const J = P.J; if (J && J.haR) { const len = (P.build.blade || 1) * (P.scale || 1), hy = J.haR.y - World.groundAt(J.haR.x, J.haR.z, J.haR.y) - 0.09; T.bP = -Math.asin(clamp(hy / len, 0.2, 1)); } else T.bP = -d2r(56);
    T.rL = 0.2; T.aL = -d2r(100 + 10 * sw); T.yL = -0.55; T.eL = 0;
    VeeMove.mixPose(p, T, w);
  },
  // vEmbrace, hers: the solved hold, a slow breath through it, her cheek pressing in as she holds on; her blade in her hand (the hug's
  // stand-in body is made bladeless: Kid, prologue.js; she is given her own katana the first frame it's hers)
  her(k, out) {
    this.arm(k); copyPose(SP.HER, out); const t = k.time, b = Math.sin(t * 2.3);
    out.hy += 0.004 * b; out.lean += 0.008 * b; out.hdP += d2r(2) * Math.sin(t * 0.8); out.yR += 0.006 * b; out.yL += 0.006 * b;
    return out;
  },
  // his, taken: rigid, the arms held out from him, the head up past her; a faint tremor at the neck (the strings, held)
  him(k, out) { copyPose(SP.HIM, out); out.hdY += d2r(0.8) * Math.sin(k.time * 9); out.hdP += d2r(0.6) * Math.sin(k.time * 6.3); return out; },
  // his, melting (u 0 to 1): the arms come round her, swinging wide first so they pass outside hers, onto her upper back; the head down to hers
  melt(k, out, u) { this.glitch(k, u); lerpPose(SP.HIM, SP.MELT, u, out); const s = Math.sin(u * Math.PI); out.rR += 0.09 * s; out.rL += 0.09 * s; out.yR += 0.05 * s; out.yL += 0.05 * s; return out; },
  arm(k) {
    if (SP.armed.has(k) || typeof HeroFigure === 'undefined') return; SP.armed.add(k); const H = HEROES[k.hero]; if (!H || !H.look) return;
    const f = new HeroFigure(k.build, H.look, { rim: H.rim, weapon: 'katana', accessories: [] }); k.fig.dispose(); k.fig = f;
  },
  // cOathCorpse: kept standing (oath.js reads k.stand: this mode alone; the roof's lying oath is as it was); a slow hanging sway, and each
  // blow (the oath's arm, L.arm) jolts the rest of him the wrong way: the chest thrown back past the hips, the tilt flipped, the chest wrung
  // round toward the blow, the head snapping back then flopping forward past where it hung, the free arm flung, the loose foot dragged
  corpse(k, out) {
    // (his eyes dark: he's dead, HQ 2026-11-04)
    k.stand = true; k.eyeSay = 'dead'; copyPose(SP.CORPSE, out); const t = k.time, s = Math.sin(t * 0.9), s2 = Math.sin(t * 1.37 + 1);
    out.roll += d2r(4) * s; out.hdY += d2r(10) * s2; out.hdP += d2r(5) * Math.sin(t * 0.7); out.aR += d2r(4) * s2; out.aL += d2r(4) * s; out.cYaw += d2r(3) * s;
    const L = typeof Oath !== 'undefined' && Oath.bodies.get(k), a = L && L.arm; if (!a) return out;
    const u = a.t, j = u < 0.035 ? u / 0.035 : Math.exp(-(u - 0.035) * 5.5) * Math.cos((u - 0.035) * 13), hit = u < 0.035 ? u / 0.035 : Math.exp(-(u - 0.035) * 7);
    // (HQ's gate, 2026-11-04: "make the wrongness the spine and neck: the chest twisted against the hips, the head snapping back and lolling to
    // the side, a shoulder hiked unnaturally"; the legs stay together, the free arm dead)
    out.yaw -= d2r(28) * hit; out.cYaw += d2r(70) * hit; out.cLean -= d2r(24) * hit; out.lean -= d2r(8) * hit; out.roll -= d2r(12) * hit; out.sR += 0.075 * hit; out.sL -= 0.02 * hit;
    out.hdP = Math.min(out.hdP - d2r(80) * j, d2r(62)); out.hdY += d2r(48) * hit; // (snapped back, then flopping forward and lolled to the side; the flop stops where a hanging head does)
    out.aL += d2r(12) * j; out.fLy += 0.02 * hit;
    return out;
  },
};
// ── Chapter 6's opening, 00:17 (HQ, 2026-11-04: "the lean off her shoulder, a wrong, too-smooth stand (the taken's way), then the wheel"): the
// sit's two bodies carried on from Road's pose. He lifts off her shoulder at one even speed; stands straight up off the bench with no lean
// into it, the hips gliding forward over feet that stay put, turning to her on the spot, the head level and staring, arms hanging: a body
// pulled up, not standing. She comes up as a person does (the weight forward, then up), turning to him. Then a coil and a wheel kick, a
// turn and a quarter, the right leg out at her chest's height as his right side comes round to her: the blow lands on that frame
// (Chapter6.slash, the chapter's one unavoidable hit, its rules unchanged) and the players' own bodies take over from these.
const RISE = { LIFT: 0.45, UP: 1.15, COIL: 1.27, HIT: 1.7, END: 2.0, AWAY: 0.06, FWD: 0.26 };
Object.assign(SP, {
  TAKEN: PD({ hy: 0, lean: -3, hdP: -6, rR: 0.22, aR: 88, yR: -0.56, rL: 0.22, aL: -88, yL: -0.56, fRx: 0.1, fLx: -0.1, fRz: 0.02, fLz: -0.02 }, basePose()),
  COILP: PD({ hy: -0.07, lean: 6, yaw: -15, cYaw: -40, hdP: -2, rR: 0.3, aR: 30, yR: -0.25, rL: 0.3, aL: -30, yL: -0.25, fRx: 0.14, fRz: -0.05, fLx: -0.04, fLz: 0.05, tR: 10 }, basePose()),
  KICK: PD({ hy: -0.03, lean: -6, roll: -26, cYaw: 10, hdP: -4, rR: 0.28, aR: 70, yR: -0.1, rL: 0.42, aL: -105, yL: -0.02, fRx: 1.02, fRz: 0.04, fRy: 1.08, fLx: -0.03, fLz: 0, tL: 18, tR: -20 }, basePose()),
  LAND: PD({ hy: -0.08, lean: 10, roll: 6, hdP: 2, rR: 0.24, aR: 84, yR: -0.48, rL: 0.24, aL: -84, yL: -0.48, fRx: 0.3, fRz: -0.05, fLx: -0.12, fLz: 0.05 }, basePose()),
  STANDV: PD({ hy: -0.03, lean: 4, hdP: 4, rR: 0.2, aR: 95, yR: -0.55, rL: 0.3, aL: -22, yL: -0.3, fRx: 0.12, fLx: -0.12, fRz: 0.05, fLz: -0.05 }, basePose()),
  SEAT: {}, SEATV: {},
});
Object.assign(StoryPose, {
  RISE,
  // R: { t, C, V, C0: [x, z], V0: [x, z] } (Chapter6.riseBegin); places and turns the two roots, the poses are riseC / riseV
  riseRoots(R) {
    const t = R.t, u = clamp01((t - RISE.LIFT) / (RISE.UP - RISE.LIFT)), F = this.riseFace(R), C = R.C, V = R.V;
    C.x = R.C0[0] - RISE.AWAY * u; C.z = R.C0[1] + RISE.FWD * u;
    if (t < RISE.COIL) C.yaw = F * clamp01((u - 0.45) / 0.55); // (turned on the spot at one even rate, the feet pivoting under him)
    else if (t < RISE.HIT) { const s = (t - RISE.COIL) / (RISE.HIT - RISE.COIL); C.yaw = F + (2 * Math.PI + Math.PI / 2) * (0.4 * s + 0.6 * s * s); }
    else C.yaw = F + Math.PI / 2 + 0.3 * Ease.outQuad(clamp01((t - RISE.HIT) / (RISE.END - RISE.HIT)));
    if (V) { const v = Ease.inOutSine(clamp01((t - 0.3) / 0.75)); V.z = R.V0[1] + RISE.FWD * v; V.yaw = -1.1 * sstep(0.4, 1, v); }
  },
  riseFace(R) { return Math.atan2(R.V0[0] - (R.C0[0] - RISE.AWAY), 0); }, // (where she'll stand from where he will: her side of the bench)
  riseC(k, out, R) {
    const t = R.t, F = this.riseFace(R);
    if (t < RISE.LIFT) { Road.sitAct.C(k, out, 0, 1 - t / RISE.LIFT); return out; } // (one even speed off her shoulder: no ease, nobody moves like that)
    if (t < RISE.UP) { const seat = copyPose(_kp, SP.SEAT); Road.sitAct.C(k, seat, 0, 0); lerpPose(seat, SP.TAKEN, (t - RISE.LIFT) / (RISE.UP - RISE.LIFT), out); out.hdY = d2r(6); return out; }
    if (t < RISE.COIL) { lerpPose(SP.TAKEN, SP.COILP, Ease.inOutSine((t - RISE.UP) / (RISE.COIL - RISE.UP)), out); }
    else if (t < RISE.HIT) { const s = (t - RISE.COIL) / (RISE.HIT - RISE.COIL); lerpPose(SP.COILP, SP.KICK, sstep(0.2, 0.85, s), out); }
    else lerpPose(SP.KICK, SP.LAND, Ease.outQuad(clamp01((t - RISE.HIT) / (RISE.END - RISE.HIT))), out);
    out.hdY = clamp(wrapAngle(F - k.yaw - out.yaw - out.cYaw), -1.2, 1.2); // (his eyes on her as long as the turn lets them: the spot)
    return out;
  },
  riseV(k, out, R) {
    const t = R.t, C = R.C;
    if (t < 0.3) { Road.sitAct.V(k, out, 1 - Math.min(1, t / RISE.LIFT)); }
    else { const seat = copyPose(_kp, SP.SEATV); Road.sitAct.V(k, seat, 1 - Math.min(1, t / RISE.LIFT)); const v = Ease.inOutSine(clamp01((t - 0.3) / 0.75)); lerpPose(seat, SP.STANDV, v, out); out.lean += 0.45 * Math.sin(Math.PI * v); } // (the weight forward over her feet, then up)
    const a = clamp(wrapAngle(Math.atan2(C.x - k.x, C.z - k.z) - k.yaw - out.yaw - out.cYaw), -1.1, 1.1); out.hdY = a * sstep(0.1, 0.6, t); out.hdP -= 0.12 * sstep(0.6, 1.1, t);
    return out;
  },
});
// ── Chapter 6's end, "her lowering him" (HQ, 2026-11-04: "one clean cut, and puts him to an everlasting sleep"): the embrace's two bodies
// carried on past the cut. In the black his arms hold; then he goes slack in her arms, his knees go; his weight takes her down to one knee,
// her left arm under his neck, the blade's point resting on the ground; she lays him on his back, his head last; her hand passes over his
// eyes (they go out under it), then rests on his chest and her head bows. Solved by the numbers (pose-solve: her hand to his neck and head
// within 3 cm, his head on the ground at her left knee, measured in the commit). Face up: the asleep pose is his now (HQ: "face up")
const LOW = { HOLD: 0.5, SLACK: 0.95, DOWN: 1.4, LAID: 2.7, END: 3.6 }; // (HQ's research, 2026-11-04: dead weight, "brutally real": he drops, his weight forces her knee down; then she lays him the rest of the way)
Object.assign(SP, {
  H1: PD({ hy: -0.22, lean: 22, kR: -15, kL: 15, hdP: 45, hdY: 30, rR: 0.2, aR: 80, yR: -0.58, rL: 0.2, aL: -80, yL: -0.58, fRx: 0.11, fLx: -0.11, fRz: 0.04, fLz: -0.04 }, basePose()),
  H2: PD({ hy: -0.8, lean: -45, hdP: 40, hdY: 48, rR: 0.3, aR: 60, yR: -0.42, rL: 0.28, aL: -100, yL: -0.4, fRx: 0.13, fLx: -0.12, fRz: 0.55, fLz: 0.45, fRy: 0, fLy: 0, kR: 10, kL: -10 }, basePose()),
  H3: PD({ hy: -0.88, lean: -84, hdP: -6, hdY: -15, rR: 0.32, aR: 110, yR: -0.08, rL: 0.3, aL: -60, yL: -0.06, fRx: 0.14, fLx: -0.12, fRz: 0.9, fLz: 0.88, fRy: 0.04, fLy: 0.04 }, basePose()),
  W2: PD({ hy: -0.464, hz: 0.02, yaw: -8, lean: 44, roll: -4, cYaw: -6, cLean: 10, hdP: 30, hdY: -18, rR: 0.09, aR: 57.2, yR: -0.459, rL: 0.045, aL: 27, yL: -0.374, fRz: 0.42, fLx: -0.12, fLz: -0.5, fLy: 0.02, eL: -12.3, tL: 40 }, basePose()),
  W3: PD({ hy: -0.464, hz: 0.02, yaw: -12, lean: 62, roll: -6, cYaw: -10, cLean: 6, hdP: 20, hdY: -22, rR: 0.318, aR: 110.8, yR: -0.226, rL: -0.364, aL: 47.7, yL: -0.543, fRz: 0.42, fLx: -0.12, fLz: -0.5, fLy: 0.02, eL: -17.8, tL: 40 }, basePose()),
  W5A: PD({ hy: -0.464, hz: 0.02, yaw: -6, lean: 64, roll: -4, cYaw: -4, cLean: 38.1, hdP: 30, hdY: -14, rR: 0.391, aR: 121.7, yR: 0.053, bY: 24.6, bP: -27.9, rL: -0.482, aL: 0.9, yL: -0.309, fRz: 0.42, fLx: -0.12, fLz: -0.5, fLy: 0.02, eL: -32, tL: 40 }, basePose()), // (her hand just above his, 8 cm off: the two read as two before they close, HQ 2026-11-05)
  W5: PD({ hy: -0.464, hz: 0.02, yaw: -6, lean: 64, roll: -4, cYaw: -4, cLean: 42.5, hdP: 30, hdY: -14, rR: 0.385, aR: 120.9, yR: 0.089, bY: 24.7, bP: -28, rL: -0.486, aL: -0.4, yL: -0.324, fRz: 0.42, fLx: -0.12, fLz: -0.5, fLy: 0.02, eL: -32, tL: 40 }, basePose()), // (her fingers over his, offset up his wrist)
  W1: {}, LT: {},
});
lerpPose(SP.HER, SP.W2, 0.5, SP.W1); // (she bends as he does, her body against his: HQ, 2026-11-04, "she goes down with him")
Object.assign(StoryPose, {
  LOW,
  // his root from in front of her (the hug's 0.42 m) to his place at her left knee, turned to lie across her (her frame: r right, f ahead)
  lowerRoots(L) {
    const t = L.t, u = Ease.inOutSine(clamp01((t - LOW.SLACK) / (LOW.LAID - LOW.SLACK))), W = L.W0, F = [Math.sin(W.yaw), Math.cos(W.yaw)], Rt = [-Math.cos(W.yaw), Math.sin(W.yaw)];
    const r = lerp(0, 0.55, u), f = lerp(0.42, 0.32, u), C = L.C; C.x = W.x + F[0] * f + Rt[0] * r; C.z = W.z + F[1] * f + Rt[1] * r; C.yaw = W.yaw + Math.PI + Math.PI / 2 * u;
  },
  seg(t, a, b) { return clamp01((t - a) / (b - a)); },
  lowerC(k, out, L) {
    const t = L.t; this.lowerRoots(L);
    if (t < LOW.HOLD) lerpPose(SP.HIM, SP.MELT, 1, out);
    else if (t < LOW.SLACK) lerpPose(SP.MELT, SP.H1, Ease.inQuad(this.seg(t, LOW.HOLD, LOW.SLACK)), out); // (gone slack: it starts slow and drops)
    else if (t < LOW.DOWN) lerpPose(SP.H1, SP.H2, Ease.inQuad(this.seg(t, LOW.SLACK, LOW.DOWN)), out);
    else lerpPose(SP.H2, SP.H3, Ease.inOutSine(this.seg(t, LOW.DOWN, LOW.LAID)), out);
    // (the head goes first: dead weight starts at the neck, HQ 2026-11-04: "his head stays upright when slack, which reads alive")
    if (t >= LOW.HOLD && t < LOW.DOWN) { const d = Ease.outQuad(this.seg(t, LOW.HOLD, LOW.HOLD + 0.22)); out.hdP = Math.max(out.hdP, lerp(SP.MELT.hdP, SP.H1.hdP + 0.3, d)); out.hdY = lerp(out.hdY, SP.H2.hdY, d * 0.6); }
    // (his own light, faint after the cut, dimming as he goes down, out under her hand: HQ 2026-11-04; STORY: the cut severs the hack)
    if (k.blueEyes) this.unblue(k); this.dim(k, t < LOW.LAID - 0.6 ? lerp(0.75, 0.5, this.seg(t, 0, LOW.LAID - 0.6)) : 0.5 * (1 - this.seg(t, LOW.LAID - 0.6, LOW.LAID))); k.eyeSay = t >= LOW.LAID ? 'dead' : 'dark'; // (his own glint dims out over 0.6 s as she lays his head down, seen in the wide shot or not at all: HQ 2026-11-05)
    return out;
  },
  lowerW(k, out, L) {
    const t = L.t, b = Math.sin(k.time * 2.1);
    if (t >= LOW.SLACK && !L.drop) this.drop(k, L);
    if (t < LOW.HOLD) copyPose(SP.HER, out);
    else if (t < LOW.SLACK) lerpPose(SP.HER, SP.W1, Ease.inOutSine(this.seg(t, LOW.HOLD, LOW.SLACK)), out);
    else if (t < LOW.DOWN) { lerpPose(SP.W1, SP.W2, Ease.inQuad(this.seg(t, LOW.SLACK, LOW.DOWN)), out); }
    else if (t < LOW.DOWN + 0.12) { copyPose(SP.W2, out); out.hy -= 0.03 * Math.sin(Math.PI * this.seg(t, LOW.DOWN, LOW.DOWN + 0.12)); } // (the knee hits: a dip under his weight)
    else if (t < LOW.LAID) lerpPose(SP.W2, SP.W3, Ease.inOutSine(this.seg(t, LOW.DOWN + 0.12, LOW.LAID)), out);
    // (from his head, laid, to his hand: the hand over his eyes cut, HQ 2026-11-05: it couldn't be read)
    else if (t < LOW.END - 0.3) lerpPose(SP.W3, SP.W5A, Ease.inOutSine(this.seg(t, LOW.LAID, LOW.END - 0.3)), out);
    else { lerpPose(SP.W5A, SP.W5, Ease.inOutSine(this.seg(t, LOW.END - 0.3, LOW.END)), out); out.lean += 0.012 * b; out.hdP += 0.01 * b; } // (kneeling over him, breathing, till the player moves)
    return out;
  },
  // the taken's blue given back to his own eyes (the melt's second: him, back; HQ 2026-11-04): Day2.blueEyes' eye, rim and glow undone
  unblue(k) { k.blueEyes = false; const f = k.fig, H = HEROES[k.hero], e = f && f.eye; if (e) { e.material.color.set(H.rim === '#efe8d8' ? '#ffffff' : H.rim); e.scale.set(1, 1, 1); } if (f && f.setRim) f.setRim(H.rim); if (k.eyeG) k.eyeG.visible = false; k.eyeK = 0; if (f && f.eyes && f.eyes.white) f.eyes.white = new THREE.Color(SUIT_WHITE[k.hero === 'clyde' ? 'clyde' : 'vee']); },
  // the taken's blue glitching to his own in the melt (HQ, 2026-11-04): flickers that thin out, his own for good by u 0.75 (the cut comes after)
  glitch(k, u) {
    if (!k.blueEyes && !k.glitching) return; const f = k.fig, e = f && f.eye; if (!e) return; if (u >= 0.75) { k.glitching = false; if (k.blueEyes) this.unblue(k); return; }
    k.glitching = true; const on = cchance(1 - u * 1.2); if (on === k.gOn) return; k.gOn = on;
    if (on) { e.material.color.setRGB(0.5, 1.45, 2.6); e.scale.set(2.2, 3.2, 1); if (k.eyeG) k.eyeG.visible = true; } else { e.material.color.set(HEROES[k.hero].rim); e.scale.set(1, 1, 1); if (k.eyeG) k.eyeG.visible = false; }
  },
  // his own eyes' light at a (1 his own, 0 out): the eye and the dress's eye whites
  dim(k, a) {
    const f = k.fig, e = f && f.eye, H = HEROES[k.hero]; if (!e || k.dimA === a) return; k.dimA = a; e.material.color.set(H.rim).multiplyScalar(a); e.visible = a > 0.01;
    if (f.eyes && f.eyes.white) f.eyes.white = new THREE.Color(SUIT_WHITE[k.hero === 'clyde' ? 'clyde' : 'vee']).multiplyScalar(Math.max(a, 0.05));
  },
  // her blade let go (HQ, 2026-11-04: "she lets it go, one ring on the floor"): it falls from her hand to lie flat on the stone at her right,
  // pointing away from him; her figure draws it there till she rises (stood: the player's own blade, drawn, trailing: Chapter 7's walk)
  drop(k, L) {
    const W = L.W0, F = [Math.sin(W.yaw), Math.cos(W.yaw)], Rt = [-Math.cos(W.yaw), Math.sin(W.yaw)], f = k.fig, wp = f && f.weaponParts && f.weaponParts.find((w) => w.key === 'R'); if (!wp) return;
    const at = new V3(W.x + Rt[0] * 0.5 - F[0] * 0.05, World.groundAt(W.x, W.z, 1) + 0.025, W.z + Rt[1] * 0.5 - F[1] * 0.05), dir = new V3(Rt[0] * 0.5 - F[0] * 0.86, 0, Rt[1] * 0.5 - F[1] * 0.86).normalize();
    L.drop = { t: L.t, at, q: new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir), from: null, rung: false };
    if (!f.dropWrapped) { f.dropWrapped = true; const up = f.update.bind(f); f.update = (...a) => { const r = up(...a), ent = a[1]; const d = L.drop; if (!d || ent !== k) return r; const u = clamp01((L.t - d.t) / 0.28); if (!d.from) d.from = { p: wp.g.position.clone(), q: wp.g.quaternion.clone() }; wp.g.position.lerpVectors(d.from.p, d.at, u * u); wp.g.quaternion.slerpQuaternions(d.from.q, d.q, Ease.inOutSine(u)); if (u >= 1 && !d.rung) { d.rung = true; Sound.say('vDrop', { pan: 0 }); } return r; }; }
  },
  asleep(k, out) { copyPose(SP.H3, out); k.eyeSay = 'dead'; return out; }, // (a load at 00:21: him where she laid him)
});
// the chapters' hooks (js/chapter6.js, js/chapter7.js: each null until now, their placeholders in use)
if (typeof Chapter6 !== 'undefined') Object.assign(Chapter6.pose, { asleep: (k, o) => StoryPose.asleep(k, o), her: (k, o) => StoryPose.her(k, o), him: (k, o) => StoryPose.him(k, o), melt: (k, o, u) => StoryPose.melt(k, o, u), guard: (P, p, w, v) => StoryPose.guard(P, p, w, v) });
if (typeof Chapter7 !== 'undefined') Object.assign(Chapter7.pose, { walk: (P, p, w, v) => StoryPose.walk(P, p, w, v), corpse: (k, o) => StoryPose.corpse(k, o) });
