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
  hero(P, p, m, dt, own, free, v) {
    const c6 = !own && free && (this.force === 'guard' || (typeof Chapter6 !== 'undefined' && Chapter6.scene && Chapter6.guarding())) ? 1 : 0;
    const f7 = typeof Chapter7 !== 'undefined' && Chapter7.scene && Chapter7.scene.f, c7 = !own && free && P.onGround && (this.force === 'walk' || (f7 && f7.ph === 'walk')) ? 1 - sstep(2.6, 4.6, v) : 0; // (a run is her own run)
    if (own) m.spG = m.spW = 0; else { m.spG = damp(m.spG || 0, c6, c6 ? 7 : 11, dt); m.spW = damp(m.spW || 0, c7, 5, dt); }
    m.story = m.spG > 0.05 || m.spW > 0.05; // (veemove.js: no sheathing by herself inside them; both are about the blade in her hand)
    if (m.story && P.vGrip === VG.SHEATH && P.state === 'free' && !m.tr) VeeMove.grip(P, VG.REV, 'draw', true);
    // Chapter 7's walk is a walk (HQ, 2026-11-04: "cap her to a walk ... story first; she can still steer"): the walk's gait held while it's on,
    // a sprint let go; the player's own walk toggle given back after
    const cap = !!(f7 && f7.ph === 'walk') || this.force === 'walk'; if (cap) { if (!m.spCap) m.spCap = { was: !!P.walkToggle }; P.walkToggle = true; if (P.sprint && P.stopSprint) P.stopSprint(); } else if (m.spCap) { P.walkToggle = m.spCap.was; m.spCap = null; }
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
  melt(k, out, u) { lerpPose(SP.HIM, SP.MELT, u, out); const s = Math.sin(u * Math.PI); out.rR += 0.09 * s; out.rL += 0.09 * s; out.yR += 0.05 * s; out.yL += 0.05 * s; return out; },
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
// the chapters' hooks (js/chapter6.js, js/chapter7.js: each null until now, their placeholders in use)
if (typeof Chapter6 !== 'undefined') Object.assign(Chapter6.pose, { her: (k, o) => StoryPose.her(k, o), him: (k, o) => StoryPose.him(k, o), melt: (k, o, u) => StoryPose.melt(k, o, u), guard: (P, p, w, v) => StoryPose.guard(P, p, w, v) });
if (typeof Chapter7 !== 'undefined') Object.assign(Chapter7.pose, { walk: (P, p, w, v) => StoryPose.walk(P, p, w, v), corpse: (k, o) => StoryPose.corpse(k, o) });
