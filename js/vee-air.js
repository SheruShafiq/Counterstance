// ─── Counterstance · Vee in the air and the launches (from veemove.js, 2026-12-09): jumps, double jump, landings, dash, air dash, dive,
// the charged jump's load (CL), coil and rush, and the FX cue SHEETS for them. Methods of VeeMove. ───
'use strict';
Object.assign(VeeMove, {
  // a jump's push off the floor  // a jump's push off the floor: a puff of dust round the boots and a little grit, by how hard she left it (a standing hop: a puff; off a sprint: a ring)
  takeoffFx(P, I) { // (2026-12-08, slice 3: on its sheet, SHEETS.jump: the light at +0, what is thrown a frame behind, the flecks after her heels)
    if (P !== Player || !P.J) return; const gy = World.groundAt(P.x, P.z, P.y + 0.3), sp = Math.hypot(P.vx, P.vz), bx = sp > 1 ? -P.vx / sp : 0, bz = sp > 1 ? -P.vz / sp : 0;
    this.cue(P, 'jump', 'launch', { I, gy, bx, bz, sp, x: P.x, z: P.z, feet: [[P.J.ftR.x, P.J.ftR.z], [P.J.ftL.x, P.J.ftL.z]], spk: !!P.vJumpSpk, fc: true }); P.vJumpSpk = false;
  },
  // Unified supersonic sprint visual & audio choreography: layered gear-shift Mach rings, tarmac shear sparks/chips,
  // readable rim-lit sonic echoes, 3D parallax corridor wind streaks, and Running Overdrive charge arcs (pairs with WebGPU SpeedFX).
  // Completely silent at speed <= 11.4 m/s so approved Walk, Jog, and Normal Sprint stay untouched.
  supersonicFx(e, w, dt) {
    if (!w || !e.J || !e.onGround) return;
    const hi = w.hiK || 0, ov = w.ovK || 0, sp = w.speed || 0, oc = w.ovChargeK || 0, mfx = Settings.get('motionFx') || 0;
    const J = e.J, s = e.scale || 1;
    const ux = sp > 0.5 ? e.vx / sp : Math.sin(e.yaw), uz = sp > 0.5 ? e.vz / sp : Math.cos(e.yaw);
    const rx = -uz, rz = ux, gold = (e.rushBonus || 0) > 0;
    const rimCol = '#ffffff', accentCol = '#ffffff'; // (her heel's sparks steel white, never gold; 2026-12-07)

    // Running Overdrive mid-sprint charge (Iansan-style): live crackling kinetic arcs + inward wind wisps while running full speed
    if (false && oc > 0.1 && mfx > 0) { // (2026-12-07, the director: "weird incoherent golden lines spawning out of nowhere": every effect has a cause, the floor or her seams)
      w.ovArcT = (w.ovArcT || 0) - dt;
      if (w.ovArcT <= 0) {
        w.ovArcT = lerp(0.065, 0.026, e.rushCharge || 0);
        const a = crand(0, TAU), r = crand(0.55, 1.35) * s, y0 = e.y + crand(0.2, 1.35) * s;
        const sx = e.x + Math.cos(a) * r + ux * 0.45, sz = e.z + Math.sin(a) * r + uz * 0.45;
        FX.slashLine(sx, y0, sz, e.x - ux * 0.18, e.y + 0.78 * s, e.z - uz * 0.18, { color: gold ? '#ffcf6a' : '#bfefff', width: 0.016, life: 0.11, instant: true });
        FX.spark(e.x + rx * crand(-0.4, 0.4), e.y + 0.08, e.z + rz * crand(-0.4, 0.4), -ux * crand(4, 10) + rx * crand(-2, 2), crand(0.6, 2.2), -uz * crand(4, 10) + rz * crand(-2, 2), { cold: true, color: rimCol, life: 0.16, grav: 4, width: 0.014, len: 0.06 });
      }
    }

    if (hi < 0.08 && sp < 12.2) { w.gear = 0; for (const q of w.feet) { q.freshTouch = false; q.freshOff = false; } return; }

    // Gear-shift supersonic punches: Gear 1 (15.5 m/s), Gear 2 (22.5 m/s), Gear 3 (30 m/s), Gear 4 (38 m/s)
    const wantGear = sp >= 38 ? 4 : sp >= 30 ? 3 : sp >= 22.5 ? 2 : sp >= 15.5 ? 1 : 0;
    if (wantGear > (w.gear || 0)) {
      w.gear = wantGear;
      if (mfx > 0) {
        FX.chroma = Math.max(FX.chroma, 0.28 + 0.12 * wantGear);
        Cam.punchZoom(-0.042 - 0.014 * wantGear);
        Cam.surgeLag = Math.max(Cam.surgeLag || 0, 0.45 + 0.12 * wantGear);
      }
      // (a gear reached out of a dash is the dash's own: its sound is the dash's, not this tear, 2026-12-10: the director dislikes the air's whoosh)
      if (!(e.time - (e.lastDashAt ?? -9) < 0.5)) Sound.rushGear(wantGear);
    } else if (sp < 13.0) w.gear = 0;

    if (!(mfx > 0)) { for (const q of w.feet) { q.freshTouch = false; q.freshOff = false; } return; }

    // Per-footstep supersonic tarmac shear: razor ground-nicks, flying sparks, real tarmac grit chips, and drive-beat wake bursts. (At the
    // rush's 8-10 steps a second, all of it on every strike strobed: the full mark comes at most every VEE_PISTON.mark s, which falls on every
    // third strike or so and so on either boot in turn; the strikes between throw a spark or two)
    for (const q of w.feet) {
      const sg = q.side === 'R' ? 1 : -1;
      if (q.freshTouch) {
        q.freshTouch = false;
        // the tear on a footfall at the pre-stride rate (once every third of ~5.5 steps a second: 0.57 s at 23 m/s, 0.52 s at 33; the steps
        // are 8-10 a second now, so the first after a gap ~half a step shorter: measured against 5fe07932); audio.js rushTear (none in the recorded set)
        if (sp > 18 && e.time - (w.tearAt ?? -9) >= 0.53 - 0.0021 * sp && !(e.time - (e.lastDashAt ?? -9) < 0.5)) { w.tearAt = e.time; Sound.rushTear(0.24 + 0.16 * ov); } // (none in the half second after a dash: the same)
        const p = q.touchPos, gy = p.y + 0.018, full = !(e.time - (w.markAt ?? -9) < VEE_PISTON.mark);
        if (!full) for (let k = 0; k < 1 + Math.round(ov); k++) FX.spark(p.x, gy + 0.015, p.z, -ux * crand(5, 11) + rx * sg * crand(1, 3), crand(0.5, 2), -uz * crand(5, 11) + rz * sg * crand(1, 3), { cold: true, color: rimCol, life: crand(0.1, 0.18), grav: 9, width: 0.012, len: 0.05 });
        else {
          w.markAt = e.time;
          const nLen = 0.62 + 0.42 * hi + 0.35 * ov + (w.beat === 2 ? 0.32 : 0);
          const dx = rx * sg * 0.72 - ux * 0.69, dz = rz * sg * 0.72 - uz * 0.69;
          void nLen, dx, dz; // (no glowing line or arc drawn on the floor: the strike's own sparks and grit below)
          // Violent stiletto spark spray + real ground chips kicked backward
          const nSp = 2 + Math.round(3 * hi + 3 * ov);
          for (let k = 0; k < nSp; k++) {
            const bSp = crand(5, 13) * (0.7 + 0.6 * ov);
            FX.spark(p.x, gy + 0.015, p.z, -ux * bSp + rx * sg * crand(1.2, 4.5), crand(0.6, 2.6 + 1.4 * ov), -uz * bSp + rz * sg * crand(1.2, 4.5), { cold: true, color: k === 0 ? '#ffffff' : rimCol, life: crand(0.14, 0.24), grav: 9, width: 0.014, len: 0.065 });
        }
        if (sp > 16) FX.chips(p.x, gy, p.z, { cold: true, dir: [-ux + rx * sg * 0.35, 0.38, -uz + rz * sg * 0.35], n: 2 + Math.round(3 * ov), speed: [5, 12 + 5 * ov], spread: 0.55, size: [0.02, 0.055], hot: gold ? 0.45 : 0.2, streak: 0.75 });
        }
        if (w.beat === 2 && sp > 18) {
          FX.ghost(e, '#dff6ff', 0.55 + 0.18 * ov, 0.14); // (back, as at bd9e6982^)
          if (false && FX.machShock && sp > 24) FX.machShock(e.x - ux * 0.15, e.y + 0.72 * s, e.z - uz * 0.15, ux, 0, uz, 1.15 + 0.35 * ov, { color: accentCol, warm: gold, life: 0.18 });
        }
      }
      if (q.freshOff) q.freshOff = false;
    }

    // Continuous sonic afterimage echoes at high speed (crisp trailing silhouettes, faster in overdrive/burst)
    if (sp > 18.5) { // (back 2026-12-07, the director on 9d6879f6: "the blur, the afterimages? What happened?"; as at bd9e6982^, its white-blue)
      w.echoT = (w.echoT || 0) - dt;
      if (w.echoT <= 0) {
        w.echoT = w.burstK > 0.2 ? 0.045 : lerp(0.16, 0.075, ov);
        FX.ghost(e, '#dff6ff', 0.45 + 0.25 * ov, lerp(0.13, 0.19, ov));
      }
    }

    // 3D parallax wind-tunnel needles rushing past the corridor around Vee & the chase camera
    if (false && hi > 0.18) { // (no needles hanging in the air)
      w.windT = (w.windT || 0) - dt;
      const rate = lerp(0.028, 0.009, Math.max(hi * 0.6, ov));
      while (w.windT <= 0) {
        w.windT += rate;
        const ahead = crand(4, 17), side = (Math.random() < 0.5 ? -1 : 1) * crand(0.85, 4.6), h = crand(0.18, 2.75);
        const len = (1.1 + 1.8 * ov + crand(0, 0.9)) * clamp(sp / 22, 0.7, 1.9);
        const wx = e.x + ux * ahead + rx * side, wy = e.y + h, wz = e.z + uz * ahead + rz * side;
        FX.slashLine(wx, wy, wz, wx - ux * len, wy, wz - uz * len, { color: Math.random() < 0.32 ? accentCol : '#ffffff', width: crand(0.008, 0.02), life: crand(0.08, 0.15), instant: true });
      }
    }
  },

  // ── System E: jumps and landings (2026-12-07, the hub's brief after the walk and cuts). Her own take-off, air and landing over the shared
  // air proc (mvAir) and in place of the shared landing clips (A.land/landFirm/landHeavy, A.stumbleLand: movement.js onLand asks
  // ownLand first): a pre-load on the press, a drive off the floor (the boots held on it till the legs are straight, then pointed), long
  // and poised rising, a gather at the top, reaching for the floor coming down; the charged jump's release straight out of the coil's
  // depth (the 46 cm one-frame pop: the coil's weight was dropped on the take-off frame). Landing: an absorb scaled by the fall's speed,
  // a hand to the floor on a hard one, a shallow give over the stride when she lands running. Physics, timing and the air time untouched.
  // legs per kind: [x, z (forward), y (the boot's height off the root), toe] for the lead and the trailing boot at the rise, the top, the
  // fall and the reach; body [lean°, head pitch°, hy]; drive: the push's length (s); pre: the press's sink (m)
  JUMP: {
    // (round 2, B, Neon: hers, not a jogger's: the lead leg flexed ~40° (never the 90° knee-lift), the trailing one long behind, its knee
    // ~12°, the toe pointed; a gather at the top (the lead knee ~10° higher, the trailing heel swept in behind); falling, the lead boot
    // reaching down, the trailing one cocked; the sprint's descent pitched 15° (no vertical plank at 10.5 m/s))
    stand: { rise: [[0.085, 0.08, 0.1, 0.7], [-0.075, -0.18, 0.1, 1.0], [6, -3, 0.01]], top: [[0.13, 0.16, 0.2, 0.5], [-0.11, -0.26, 0.2, 0.95], [10, 4, 0.02]], // (round 3: the legs apart at the top, a gap between the trouser columns from behind)
      fall: [[0.1, 0.12, 0.08, 0.3], [-0.09, -0.2, 0.22, 0.7], [10, 14, 0]], reach: [[0.1, 0.12, 0.03, 0.12], [-0.1, -0.1, 0.08, 0.4], [12, 12, -0.01]], drive: 0.08 },
    run: { rise: [[0.08, 0.2, 0.18, 0.5], [-0.07, -0.48, 0.2, 1.0], [14, -6, 0.01]], top: [[0.13, 0.22, 0.24, 0.45], [-0.1, -0.42, 0.26, 0.95], [12, 2, 0.02]],
      fall: [[0.09, 0.16, 0.08, 0.3], [-0.08, -0.22, 0.24, 0.7], [13, 12, 0]], reach: [[0.09, 0.18, 0.04, 0.1], [-0.08, -0.14, 0.1, 0.5], [13, 10, -0.01]], drive: 0.07 },
    sprint: { rise: [[0.08, 0.24, 0.2, 0.5], [-0.07, -0.56, 0.24, 1.0], [20, -8, 0.01]], top: [[0.09, 0.26, 0.26, 0.45], [-0.04, -0.48, 0.28, 0.95], [16, 0, 0.02]],
      fall: [[0.09, 0.2, 0.08, 0.3], [-0.08, -0.26, 0.24, 0.7], [16, 10, 0]], reach: [[0.09, 0.22, 0.04, 0.1], [-0.08, -0.16, 0.1, 0.5], [15, 8, -0.01]], drive: 0.07 },
    charged: { rise: [[0.1, 0.17, 0.2, 0.45], [-0.09, -0.3, 0.04, 1.0], [8, -10, 0.02]], // (round 3: a launch stride, the lead knee cocked, the trailing stiletto long and pointed; legs glued read as a tube from behind)
      top: [[0.09, 0.16, 0.2, 0.5], [-0.05, -0.26, 0.2, 0.95], [10, 4, 0.02]],
      fall: [[0.1, 0.12, 0.08, 0.3], [-0.09, -0.2, 0.22, 0.7], [10, 14, 0]], reach: [[0.1, 0.12, 0.03, 0.12], [-0.1, -0.1, 0.08, 0.4], [12, 12, -0.01]], drive: 0.15 },
    pre: 0.055, preLean: 7, inT: 0.06, fallIn: 0.15,
    // the landing: the hips' sink (soft, hard; running), lean°, the sink's time and the recovery's (soft, hard); I: 0 at 3 m/s, 1 at the
    // knees' limit (MV.FALL_SAFE); the hard one holds its sink through the stumble and puts the free hand on the floor
    land: { drop: [0.09, 0.3], dropRun: [0.03, 0.11], lean: [12, 30], down: [0.06, 0.1], up: [0.2, 0.45], hand: 0.6 },
    // (round 2, Neon: the sink and the torso's pitch by the landing's speed, m/s → [the hips' sink under the stand, lean added (°)]: a
    // light drop 18 cm, a standing or double jump's 33 cm / 27°, a 3 m fall or the charged jump's 48 cm / 41°; hard (the knees' stumble)
    // 72 cm / 60°, the feet wide, a palm on the floor. Down in ~3.5 frames from the contact frame, never a frame up)
    sink: [[9.4, 0.17, 13], [11.3, 0.33, 22], [14.1, 0.34, 22], [15.2, 0.47, 36], [21, 0.52, 40]], hard: [0.55, 55], downT: 0.058,
    // a fall (no take-off: off an edge, out of an air action): the predatory drop, the torso pitched 18°, the lead boot reaching for
    // the floor, the trailing one cocked behind
    drop: { rise: [[0.1, 0.1, 0.06, 0.3], [-0.1, -0.2, 0.24, 0.7], [18, 10, 0]], top: [[0.1, 0.1, 0.06, 0.3], [-0.1, -0.2, 0.24, 0.7], [18, 10, 0]],
      fall: [[0.1, 0.12, 0.04, 0.25], [-0.1, -0.22, 0.24, 0.7], [18, 12, 0]], reach: [[0.1, 0.12, 0.02, 0.12], [-0.1, -0.14, 0.1, 0.45], [16, 14, -0.01]], drive: 0 },
  },
  // the landing's sink (m) and lean (°) at speed v (JUMP.sink, linear between)
  landSink(v) { const S = this.JUMP.sink; if (v <= S[0][0]) return [S[0][1], S[0][2]]; for (let i = 1; i < S.length; i++) if (v <= S[i][0]) { const a = S[i - 1], b = S[i], u = (v - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; } const z = S[S.length - 1]; return [z[1], z[2]]; },
  // the take-off's kind, from her speed and the charge it left with
  jumpKind(P, m, v) { return (m.jcL || 0) > 0.05 ? 'charged' : v > 9 ? 'sprint' : v > 3.5 ? 'run' : 'stand'; },
  jumpLayer(P, p, m, v, dt, free, own) {
    const J = this.JUMP, gy = World.groundAt(P.x, P.z, P.y + 0.1);
    // the press: a sink on the frames between it and the take-off (a held one hands over to the coil at the charge's start)
    const pressing = free && P.onGround && Input.held && Input.held('jump') && !(P.jumpCharging && P.jumpCharging());
    m.jpre = damp(m.jpre || 0, pressing ? 1 : 0, pressing ? 40 : 20, dt); m.jFree = free; m.jOwn = own; // (the sink itself: finishLand, after the stand's own finish)
    if (P.jumpCharging && P.jumpCharging()) m.jcL = Math.max(P.jumpCharge || 0, (P.jumpTier || 0) > 0 ? 1 : 0); else if (P.onGround && !m.jp) m.jcL = 0;
    // the take-off and the walk off an edge
    if (P.onGround) { if (m.jp && m.jp.t > 0.05) m.jp = null; m.jG = true; }
    else if (m.jG && free) { m.jG = false; const up = P.vy > 2, kind = up ? this.jumpKind(P, m, v) : 'fall';
      m.jp = { t: 0, kind, hy0: m.jhy ?? 0, lead: Math.cos(P.runPhase || 0) >= 0 ? 1 : -1 }; if (kind !== 'charged' && kind !== 'fall') this.takeoffFx(P, clamp01(0.25 + Math.hypot(P.vx, P.vz) / 14)); if (kind === 'charged') { this.chargeFx(P, m.jcL || 1); if (m.coilSnap && P.time - (m.coilSnapT ?? -9) < 0.1) { m.jp.snap = { ...m.coilSnap }; m.jp.arms = {}; m.jp.el = m.clEl; for (const k of ['rR', 'aR', 'yR', 'eR', 'rL', 'aL', 'yL', 'eL']) { m.jp.arms[k] = m.jp.snap[k]; delete m.jp.snap[k]; } } } m.jcL = 0; } // (round 3: the arms ripped out of the coil, not eased through her hips)
    else if (!free) m.jG = false;
    else if (!P.onGround && !m.jp) m.jp = { t: 0, kind: 'fall', hy0: 0, lead: 1, w: 0 }; // (back in the air out of an air dash or an air cut: her fall, eased in)
    const jp = m.jp;
    if (jp) jp.w = damp(jp.w ?? 1, free ? 1 : 0, 26, dt); // (an action over the jump (an air dash, an air cut) takes the body over ~5 frames, never at once)
    if (jp && !P.onGround && jp.w > 0.01) {
      jp.t += dt; const K = J[jp.kind === 'fall' ? 'drop' : jp.kind], vy = P.vy, h = Math.max(0, P.y - gy);
      const rise = jp.kind === 'fall' ? 0 : sstep(1.5, 7, vy), fall = jp.kind === 'fall' ? 1 : sstep(-1, -7, vy), top = Math.max(0, 1 - rise - fall);
      const reach = fall * (1 - sstep(0.1, 0.24, h / Math.max(1, -vy)));
      const lr = jp.lead > 0 || jp.kind === 'stand' || jp.kind === 'charged' || jp.kind === 'fall', q = {};
      const mix = (i, c) => { const n = rise + top + fall || 1, a = (rise * K.rise[i][c] + top * K.top[i][c] + fall * K.fall[i][c]) / n; return lerp(a, K.reach[i][c], reach); };
      for (const [side, i] of [['R', lr ? 0 : 1], ['L', lr ? 1 : 0]]) { const sx = side === 'R' ? 1 : -1;
        q['f' + side + 'x'] = Math.abs(mix(i, 0)) * sx; q['f' + side + 'z'] = mix(i, 1); q['f' + side + 'y'] = mix(i, 2); q['t' + side] = mix(i, 3); }
      q.lean = d2r(mix(2, 0)); q.hdP = d2r(mix(2, 1)); q.hy = mix(2, 2);
      const w = jp.kind === 'fall' ? sstep(0, J.fallIn, jp.t) : sstep(0, J.inT, jp.t) * (jp.kind === 'charged' ? 1 : 1);
      // the drive: out of the press's (or the coil's) depth, the hips eased up over the push while the boots stay on the floor till the
      // legs are straight, then leave it pointed
      // (round 2: the charged release a 3-frame ballistic spear out of the coil (Neon), fast off the floor; the others' drive as it was)
      const D = jp.kind === 'fall' ? 0 : jp.snap ? 0.1 : Math.max(K.drive, Math.abs(jp.hy0) * 0.3), E = D > 0 ? (jp.snap ? (u) => 1 - (1 - u) ** 3 : Ease.inOutSine)(clamp01(jp.t / D)) : 1; // (the spear: 7/8 of it in 3 frames, then settled into the legs' length over 3, never stopped dead)
      if (E < 1) { q.hy = lerp(jp.hy0, q.hy, E); const floor = gy - P.y + 0.02;
        for (const side of ['R', 'L']) { const fy = Math.max(floor, Math.min(q['f' + side + 'y'], lerp(q.hy, q['f' + side + 'y'], E))); q['f' + side + 'y'] = fy; q['t' + side] = lerp(0.95, q['t' + side], E) * sstep(0.03, 0.18, fy - floor); } // (the toe pointed only once the boot is off the floor: held to it, it stays flat)
        q.lean = lerp(d2r(jp.kind === 'charged' ? 30 : 10), q.lean, E); }
      this.mixPose(p, q, (E < 1 ? 1 : w) * jp.w);
      if (jp.snap && E < 1) this.mixPose(p, jp.snap, (1 - E) * jp.w); // (the whole coil stretched out of over the push, never dropped on a frame)
      if (jp.arms) { const aw = (1 - sstep(0.02, 0.16, jp.t)) * jp.w; this.mixPose(p, jp.arms, aw); for (const k in jp.el || {}) this.elbowTo(P, p, k, jp.el[k], aw); } // (the braced hands let go of the thigh and the saya over ~8 frames)
    } else if (jp && jp.w <= 0.01) m.jp = null;
  },
  // the double jump's flip, over the jump layer (its table would have the legs long)
  // (round 3, Neon: the double jump's flip had stove-pipe legs and the arms up like ears: a tight, whippy tuck through the turn, the knees
  // driven to her chest, the shins gathered, the hands at her shins, the head down; in over ~3 frames, opened again over the last third)
  // (round 4, Neon: the tuck's knee poles turned 40° out and the feet set under the hips spread the thighs 28-51° (a frog diamond from
  // behind), and the tuck held to 62-95% of the flip's clock while the turn (player.js, outCubic) was over by ~45%: 8 frames sat upright,
  // knees at 110°, the fists out like handlebars. Now the tuck only while she turns fast: the knees in and to her chest, the thighs
  // together and staggered (the lead knee higher), the left hand at the saya, the sword hand at her lead shin; out of it by ~280° of the
  // turn straight into her air shape (the left on the saya, the right and the blade swept back-low, the lead knee cocked, the trailing leg
  // long and pointed), handed to the jump layer's own fall over the turn's slow end)
  flipTuck(P, p) {
    const m = this.st(P); if (P.onGround || !(P.flipT > 0)) { m.ftCut = false; return; } if (P.state !== 'free') m.ftCut = true; if (m.ftCut) return; // (a flip cut (a dash, an attack) never takes the tuck back: it snapped in when the dash let go)
    const u = clamp01(P.flipT / 0.4), open = sstep(0.19, 0.34, u), k = sstep(0, 0.1, u) * (1 - sstep(0.62, 0.97, u)); if (k <= 0) return;
    const dr = P.vGrip !== VG.SHEATH, jp = m.jp, R = !jp || jp.lead > 0 || jp.kind === 'stand' || jp.kind === 'charged' || jp.kind === 'fall'; // (her lead leg: the jump layer's)
    const L = (a, b) => (R ? a : b), q = {};
    // the tuck: the feet up under her seat and in to her midline, the knee poles straight ahead (no turn: the rig's own pole is 0.25 out)
    const tk = { hy: 0.06, lean: d2r(30), hdP: d2r(28), fRx: 0.02, fLx: -0.02, fRz: L(0.26, 0.15), fLz: L(0.15, 0.26), fRy: L(0.6, 0.52), fLy: L(0.52, 0.6), tR: 0.85, tL: 0.85, kR: L(0, d2r(-30)), kL: L(d2r(30), 0), // (the trailing knee turned in more: its foot lower, the rig's pole had it 15° out)
     
      rR: 0.24, aR: d2r(26), yR: -0.42, eR: d2r(24), ...(dr ? { bY: d2r(165), bP: d2r(-40), bR: d2r(90) } : {}) };
    // the opening: her air shape, the lead knee cocked, the trailing leg long and pointed, the hips a little yawed with it
    const op = { hy: 0.02, lean: d2r(16), hdP: d2r(6), fRx: L(0.07, 0.06), fLx: L(-0.06, -0.07), fRz: L(0.22, -0.38), fLz: L(-0.38, 0.22), fRy: L(0.16, 0.12), fLy: L(0.12, 0.16), tR: L(0.35, 0.95), tL: L(0.95, 0.35), kR: 0, kL: 0 };
    for (const c in op) q[c] = lerp(tk[c], op[c], open);
    for (const c in tk) if (!(c in op)) q[c] = tk[c];
    this.mixPose(p, q, k);
    this.dropArms(P, p, k); // (the left hand at the saya through it all, the right swept back-low once open)
    if (open < 1) this.mixPose(p, { rR: tk.rR, aR: tk.aR, yR: tk.yR, eR: tk.eR, ...(dr ? { bY: tk.bY, bP: tk.bP, bR: tk.bR } : {}) }, k * (1 - open));
  },
  // after the stand's own finish (vee.js pose: finishIdle sets the stand's height whole): the press's sink and the landing's absorb
  finishLand(P, p, dt) {
    P.hemSlack = 0; if (!this.on(P)) return; const m = this.st(P), J = this.JUMP, free = m.jFree, own = m.jOwn;
    if (m.jpre > 0.002 && P.onGround) this.mixPose(p, { hy: p.hy - J.pre, lean: p.lean + d2r(J.preLean), hdP: p.hdP - d2r(J.preLean) * 0.6 }, m.jpre);
    const L = m.ld;
    if (L) { L.t += dt; const C = J.land, I = L.I, stumble = P.state === 'stumble';
      // (the stand's own height comes back when the stumble hands her to it (finishIdle): its step carried and eased out, never a pop)
      if (L.b0 != null && Math.abs(p.hy - L.b0) > 0.03) L.off = (L.off || 0) + L.b0 - p.hy; L.b0 = p.hy;
      if (L.off) { L.offV = L.offV || 0; const w = 14, j = L.offV + w * L.off; L.off = (L.off + j * dt) * Math.exp(-w * dt); L.offV = (L.offV - w * j * dt) * Math.exp(-w * dt); p.hy += L.off; if (Math.abs(L.off) < 1e-3) L.off = 0; }
      const live = (free || stumble) && P.onGround && !own; L.w = live ? 1 : damp(L.w ?? 1, 0, 30, dt);
      L.rk = L.rk == null ? (a_isStride(P) ? 1 : 0) : damp(L.rk, a_isStride(P) ? 1 : 0, 9, dt); const run = L.rk > 0.5, rk = L.rk, down = J.downT * (L.hard ? 1.2 : 1), hold = L.hard ? 0.22 : 0.03 + 0.04 * I, up = L.hard ? Math.max(0.3, (P.stumbleDur || 0.5) - down - hold + 0.3) : lerp(C.up[0], C.up[1], I); // (hard: the bottom held ~13 frames (Neon), then a slow rise through the rest of the stumble)
      const k = L.t < down ? Ease.outQuad(Math.max(L.t, 1 / 60) / down) : L.t < down + hold ? 1 : 1 - Ease.inOutSine(clamp01((L.t - down - hold) / up)); // (L.t has this frame's dt: the contact frame is already half way down; round 3: a landing half a frame into its contact frame (the double jump, the short charge) sank as one a whole frame in, or the stand's height popped the hips up 4 cm)
      if (k <= 0 && L.t > down || L.w < 0.01) m.ld = null;
      else { const kk = k * L.w, S = L.hard ? J.hard : this.landSink(L.v), D = lerp(S[0], lerp(C.dropRun[0], C.dropRun[1], I), rk), ln = d2r(S[1]) * (1 - 0.6 * rk); // (rk: into her stride, eased: the stumble's end hands her to the walk or the run)
        const h = L.hard ? 1 : 0, drawn = P.vGrip !== VG.SHEATH;
        P.hemSlack = h * kk; // (dress.js: the hem let drape while she's down)
        this.mixPose(p, { hy: p.hy - D, lean: p.lean + ln, cLean: (p.cLean || 0) + d2r(drawn ? 18 : 12) * h, hdP: p.hdP - ln * (0.75 + 0.15 * h), kR: (p.kR || 0) + d2r(10 + 6 * h) * I, kL: (p.kL || 0) - d2r(10 + 6 * h) * I,
          fRx: lerp(p.fRx, 0.25, h), fLx: lerp(p.fLx, -0.25, h), fRz: lerp(p.fRz, drawn ? -0.12 : 0.16, h), fLz: lerp(p.fLz, drawn ? 0.16 : -0.14, h) }, kk); // (hard: the feet 54 cm apart, staggered under the planted hand)
        // the arms: never reaching forward (Neon): the right out and back 20°, low; the left on the saya (a hard landing's planted hand below)
        if (!run && !L.hard) { if (drawn) this.mixPose(p, P.vGrip === VG.REV ? { rR: 0.36, aR: d2r(140), yR: -0.42, eR: d2r(18), bY: d2r(182), bP: d2r(60), bR: d2r(90) } : { rR: 0.36, aR: d2r(140), yR: -0.42, eR: d2r(18), bY: d2r(155), bP: d2r(-20), bR: d2r(90) }, kk); else this.mixPose(p, { rR: 0.24, aR: d2r(150), yR: -0.5, eR: d2r(12), grip: 0 }, kk); }
        // (round 3, Neon: landing into her run, drawn, the stride's own arm swing took the sword arm on its first beat and the katana kicked out
        // ~75-85° to her right, level, for six frames: the air's carry, swept back-down-right, held through the landing and eased into the run)
        if (run && drawn && P.vGrip === VG.FWD) { const wb = L.w * (1 - sstep(0.12, 0.32, L.t)); if (wb > 0.001) this.mixPose(p, { rR: 0.37, aR: d2r(148), yR: -0.57, eR: d2r(18), bY: d2r(158), bP: d2r(-32), bR: d2r(90) }, wb); }
        if (L.hard && P.J) { const F0 = Math.sin(P.yaw), F2 = Math.cos(P.yaw), R0 = -Math.cos(P.yaw), R2 = Math.sin(P.yaw), g = World.groundAt(P.x, P.z, P.y + 0.3), hw = kk * sstep(0, down, L.t);
          // (Neon: the palm on the concrete, 30-35 cm out to the front-side; sheathed the right (the left holds the saya), drawn the free left,
          // the katana swept back-right off the floor)
          if (drawn) { this.handTo(P, p, 'L', P.x + F0 * 0.36 - R0 * 0.13, g + 0.01, P.z + F2 * 0.36 - R2 * 0.13, hw); this.mixPose(p, { rR: 0.42, aR: d2r(150), yR: -0.22, eR: d2r(20), bY: d2r(P.vGrip === VG.REV ? 182 : 150), bP: d2r(P.vGrip === VG.REV ? 60 : -2), bR: d2r(90) }, kk); }
          else { this.handTo(P, p, 'R', P.x + F0 * 0.3 + R0 * 0.26, g + 0.03, P.z + F2 * 0.3 + R2 * 0.26, hw); p.grip = 0; } }
        if (!run && P.J && (!L.hard || !drawn)) { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, kk); } }
    }
    if (P.onGround) m.jhy = p.hy;
    // (round 2: the coil's last pose, whole, for the release to stretch out of over 3 frames: the one-frame +17.9 cm torso snap)
    if (P.onGround && m.coilW > 0.05 && P.jumpCharging && P.jumpCharging()) { const S = m.coilSnap || (m.coilSnap = {}); for (const k of COIL_KEYS) if (typeof p[k] === 'number') S[k] = p[k]; m.coilSnapT = P.time; }
  },
  // the landing's answer on the contact frame, scaled by the fall (the brakes' family): a fan of dark grit and dust off the boots, a scuff
  // ring, the floor cracked under a hard one; the camera's thump; the heel's crack and the stomp under it (Sound.pivotPlant, under the
  // pivot's own level by snd dB: soft, hard). The shared landing's dust, chips and Sound.land stay under it (movement.js onLand)
  LANDFX: { grit: [4, 18], gritR: [0.3, 0.75], crack: 0.45, thump: { v: [[9.4, 0.025], [11.3, 0.05], [14.1, 0.055], [15.2, 0.1], [21, 0.12]], hard: 0.21 }, trauma: 0.08, snd: [[0.36, 11.75], [0.47, 10.4], [0.68, 9.8], [0.72, 9.6], [1, 12.5]], sub: [[0.36, 0.4], [0.47, 0.6], [0.68, 0.9], [1, 1]], launch: 3, rel: 0 }, // (round 2: snd/sub by the fall's I, [I, dB under / stomp]: the standing landing +1.5 dB, a 3 m fall and the charged one ~+4 with more 50-90 Hz, the light and hard ones as they were)
  landFx(P, L) {
    const tab = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
    if (P !== Player) return; const C = this.LANDFX, I = L.I, x = P.x, y = World.groundAt(P.x, P.z, P.y + 0.3), z = P.z, M = FX.matter?.(x, y, z), col = M ? [M.dark, M.chips[2], '#5c5a62'] : ['#25222a', '#3a3640', '#5c5a62'];
    const own = !L.rel && !!P.J, n = own ? 0 : Math.round(lerp(C.grit[0], C.grit[1], I)); // (own: drawn on the landing's sheet, SHEETS.land)
    for (let i = 0; i < n; i++) { const a = rand(0, TAU), vy = crand(1.1, 2.0), r = crand(C.gritR[0], C.gritR[1]) * lerp(0.6, 1, I), h = r * 22 / (2 * vy);
      FX.shard(x + Math.sin(a) * 0.08, y + 0.03, z + Math.cos(a) * 0.08, Math.sin(a) * h, vy, Math.cos(a) * h, { size: crand(0.018, 0.045) * lerp(1, 1.5, I), color: cpick(col), life: crand(0.45, 0.85), grav: 22 }); }
    if (!L.rel && !own) { // (2026-12-07, Weight as light: a hop a small toon puff; a real fall the light through the landing cracks, a hard-edged ring, her seams flicker once)
      if (I < C.crack) FX.toonDust(x, y, z, Math.round(3 + 5 * I), { spread: 0, speed: 0.7 + 2.5 * I, up: 0.2, size: [0.06, 0.1 + 0.06 * I], life: [0.18, 0.3] });
      else { FX.discharge(x, y, z, 5 + Math.round(7 * I), 0.55 + 1.0 * I, { life: 0.3 + 0.25 * I, width: 0.026 + 0.016 * I, k: 1.6 + 0.4 * I, rate: 0.012, segs: 3 + Math.round(I), r0: 0.22 });
        const m = Math.round(6 + 6 * I); for (let i = 0; i < m; i++) { const a = i / m * TAU + crand(-0.2, 0.2); FX.toonDust(x + Math.sin(a) * 0.15, y, z + Math.cos(a) * 0.15, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed: 2.2 + 3 * I, up: 0.15, size: [0.07, 0.12 + 0.08 * I], life: [0.24, 0.4 + 0.1 * I] }); }
        FX.chips(x, y, z, { cold: true, dir: [0, 0.4, 0], n: Math.round(4 + 6 * I), speed: [3, 6 + 5 * I], spread: 1, size: [0.014, 0.04], hot: 0, streak: 0.3 }); this.seamFlash(P, 0.03); } }
    if (!own && I >= C.crack && P.groundCracks) P.groundCracks(x, y, z, 2 + Math.round(5 * I), 0.45 + 0.7 * I, { cold: true, color: '#d8ccbc', width: 0.018 + 0.014 * I, life: 0.6 + 0.6 * I });
    if (!L.quiet) { const T = C.thump; let A = L.hard ? T.hard : T.v[T.v.length - 1][1]; if (!L.hard) for (let i = 0; i < T.v.length; i++) if (L.v <= T.v[i][0]) { const a = T.v[i - 1] || T.v[0], b = T.v[i]; A = i ? lerp(a[1], b[1], (L.v - a[0]) / (b[0] - a[0])) : b[1]; break; }
      this.st(P).landCam = { A, hard: L.hard }; } if (L.hard) Cam.addTrauma(C.trauma); // (the thump: brakeCam's envelope, frame-exact)
    if (!L.quiet) Sound.pivotPlant(lerp(0.15, 0.9, I * I), Math.pow(10, -tab(C.snd, I) / 20), tab(C.sub, I));
  },
  // the charged jump's release (System E): the floor answers the push, the grit thrown wide and a ring, the camera punched down off it,
  // the launch's crack over the shared jumpLaunch (pivotLaunch, its level under the ultra sprint's launch)
  chargeFx(P, c) {
    if (P !== Player) return; const I = c >= 1 ? 1 : 0.1 + 0.9 * this.chgK(c); // (2026-12-09, the director: it "starts off this aggressive": a short hold a small release, full the one he loves)
    const m = this.st(P), gy = World.groundAt(P.x, P.z, P.y + 0.3); m.coilRel = I;
    // (2026-12-07, the cue sheet (SHEETS.cjump, release): the ink frame, the light through the web, the key light and the front on the real
    // clock with the sound, through the freeze; the thrown matter, the ring, the seams' drain on the game clock as it lets go)
    const L = m.coilLast || {}, tier = L.tier || 0, full = !!L.full, s = tier > 0 || full ? 1 : 0.08 + 0.8 * this.chgK(c); // (s: the charge reached, on the charge's curve: a tap's hold a small release, full the whole)
    this.cue(P, 'cjump', 'release', { I, s, tier, full, L, x: P.x, z: P.z, gy, dk: L.dk || 0, boots: P.J ? [[P.J.ftR.x, P.J.ftR.z], [P.J.ftL.x, P.J.ftL.z]] : [[P.x, P.z]] });
    m.coilLast = null;
    Cam.addTrauma(0.06 * I);
    const gk = I * I; // (the release's sound by the charge, I squared: the master's limiter holds the top flat, so linear left a quarter charge only ~2 dB under full (r9); now ~-20 dB at a quarter, ~-8 at half, ~-2 at three quarters, full as it was)
    Sound.pivotLaunch(lerp(0.2, 0.9, I), Math.pow(10, -this.LANDFX.launch / 20) * gk); Sound.coilRelease(I, Math.pow(10, -this.LANDFX.rel / 20) * gk);
  },
  // movement.js onLand: her own landing in place of the shared clip (true: no clip); hard, the knees' stumble (its state and time as they are)
  ownLand(P, v, hard = false) {
    if (!this.on(P)) return false; const m = this.st(P);
    m.ld = { t: 0, v, I: hard ? 1 : clamp01((v - 3) / (MV.FALL_SAFE - 3)), hard, w: 1 }; m.jp = null;
    this.landFx(P, m.ld);
    if (hard) { const pr = P.def.moves ? P.def.moves(P, procIdle) : procIdle; P.anim.setProc(pr || procIdle, 0.08); }
    return true;
  },
  // the air: rising long, a float at the top, falling open, the arms up for balance; past the knees' height the arms windmill (the fall that
  // warns, §11), desperate past the deadly height; armed for a landing slide, the tuck (§6); out of a charged jump, Superman's rise (§5)
  air(P, p, m, v, t, dt) {
    const vy = P.vy, rise = sstep(3, 8, vy), fall = sstep(-2.5, -9, vy), top = 1 - Math.max(rise, fall), stride = sstep(3, 7, v);
    const gY = World.groundAt(P.x, P.z, P.y + 0.1), drop = Math.max(0, (P.apexY ?? P.y) - gY);
    if (!m.airLead || rise > 0.6 && !m.airRising) m.airLead = Math.cos(P.runPhase || 0) >= 0 ? 1 : -1;
    m.airRising = rise > 0.6; const lead = m.airLead, right = lead > 0, jp = m.jp, jl = jp ? (jp.lead > 0 || jp.kind === 'stand' || jp.kind === 'charged' || jp.kind === 'fall' ? 1 : -1) : lead; // (jl: the jump layer's lead leg: the hips yawed ~15° with it, round 2)
    const q = {
      hy: 0.02, lean: d2r(10 + 6 * stride - 9 * fall), hdP: d2r(-4 * rise + 20 * fall), yaw: d2r(-15 * jl), cYaw: d2r(10 * jl), roll: d2r(4 * lead) * top,
      fRx: 0.095, fLx: -0.095,
      fRz: right ? 0.12 + top * 0.17 : -0.26 - top * 0.16, fRy: right ? 0.22 + top * 0.26 : 0.12 + top * 0.08,
      fLz: right ? -0.26 - top * 0.16 : 0.12 + top * 0.17, fLy: right ? 0.12 + top * 0.08 : 0.22 + top * 0.26,
      tR: right ? 0.25 + top * 0.12 : 0.75, tL: right ? 0.75 : 0.25 + top * 0.12,
      rR: 0.32 + top * 0.08, aR: d2r(112 - fall * 20), yR: -0.34 + top * 0.16 + fall * 0.1, eR: d2r(16),
      rL: 0.35 + top * 0.15, aL: -d2r(54 + top * 18), yL: -0.26 + top * 0.12 + fall * 0.14, eL: -d2r(8), grip: 0,
    };
    this.mixPose(p, q, 1);
    // (round 2, Neon: every phase her drop arms: the left hand on the saya, the right swept back-low, no bent jogging elbow; drawn, the
    // katana her run's carry, swept back-down-right ~30° (held out at 90° like a tightrope walker's pole it read as broken))
    this.dropArms(P, p, 1);
    // (round 3, Neon: the take-off reads bigger from behind: rising, the free arm swept on further back and out, the elbow long)
    if (rise > 0 && !m.sup && P.vGrip === VG.SHEATH) this.mixPose(p, { rR: 0.46, aR: d2r(150), yR: -0.5, eR: d2r(4) }, rise * 0.8);
    // Superman (§5): out of a charged jump, rising fast: dead straight, the arms down along her sides, the legs together, toes pointed
    const sup = m.sup ? sstep(1, 6, vy) : 0;
    // (round 2, Neon: "an elevator mannequin with both hands on her hips": the arms ripped back and down behind her, the body one spear)
    // (round 3, Neon: still a cylinder from behind, the hands tucked behind her back, the legs glued: both arms flung out and back in a wide V
    // (~35° off her sides), the legs split into a launch stride, the lead knee cocked ~25°, the trailing leg long and its stiletto pointed;
    // drawn, the katana flared out-right and down so it reads from the chase camera, never hidden behind her leg)
    if (sup > 0) this.mixPose(p, { lean: d2r(12), hdP: -d2r(12), yaw: -d2r(12), cYaw: d2r(12), rR: 0.5, aR: d2r(134), yR: -0.44, eR: d2r(4), rL: 0.5, aL: -d2r(134), yL: -0.44, eL: -d2r(4),
      fRz: 0.17, fLz: -0.3, fRx: 0.08, fLx: -0.07, fRy: 0.2, fLy: 0.04, tR: 0.45, tL: 0.95, bY: d2r(128), bP: d2r(-38), bR: d2r(90) }, sup);
    // the fall that warns: falling past the knees' height, the arms windmill; past the deadly height, faster, the legs kicking
    // (2026-10-10, the user: "we need some variants of freefall, she's litteraly swinging her arms, all the damn time": the windmill only
    // where it will really hurt; below it (round 2, Neon) no raised-arm \o/ variants: her drop arms, above)
    const warn = fall * sstep(VM.DEADLY - 9, VM.DEADLY - 5, drop) * (P.slideArmed ? 0 : 1), dead = sstep(VM.DEADLY - 3, VM.DEADLY + 3, drop);
    if (warn > 0) {
      m.wind += (9 + 9 * dead) * dt;
      const th = m.wind, r = 0.5, fz = r * Math.cos(th), fy = r * Math.sin(th) - 0.05, fz2 = r * Math.cos(th + Math.PI), fy2 = r * Math.sin(th + Math.PI) - 0.05; // (round her shoulder, the arm long: at 0.36 the hand came in to the shoulder and the elbow turned backwards, the arm audit)
      this.mixPose(p, { rR: Math.hypot(0.26, fz), aR: Math.atan2(0.26, fz), yR: fy, rL: Math.hypot(0.26, fz2), aL: Math.atan2(-0.26, fz2), yL: fy2, hdP: d2r(30), lean: d2r(-4) }, warn);
      if (dead > 0) { const k = Math.sin(t * 14); this.mixPose(p, { fRy: 0.2 + 0.18 * k, fLy: 0.2 - 0.18 * k, fRz: 0.1 * k, fLz: -0.1 * k }, warn * dead); }
    } else m.wind = 0;
    const reach = fall * (1 - sstep(0.1, 0.2, Math.max(0, P.y - gY) / Math.max(1, -vy)));
    if (reach > 0) this.mixPose(p, { fRz: right ? 0.23 : -0.2, fLz: right ? -0.2 : 0.23, fRy: 0.025, fLy: 0.035, tR: -0.08, tL: 0.18, hy: -0.03, lean: d2r(12), roll: 0 }, reach);
    // armed for the landing slide (§6): the knees up to her chest, a lean back, a hand reaching down for the roof
    if (P.slideArmed) this.mixPose(p, { fRy: 0.48, fLy: 0.44, fRz: 0.16, fLz: 0.04, lean: -d2r(8), hdP: d2r(18), rL: 0.24, aL: -d2r(40), yL: -0.78, tR: -0.2, tL: 0.2 }, Math.max(0.4, fall + top));
  },

  // her arms in the air (System E round 2): the left hand on the saya at the koiguchi, the right swept back-low off the torso (no jogging
  // elbow, never up); drawn, the sword arm low and back with the blade swept back-down-right 30°, her run's carry (V_SPRINT.drawn)
  dropArms(P, p, w) {
    if (P.vGrip === VG.REV) this.mixPose(p, { rR: 0.3, aR: d2r(150), yR: -0.48, eR: d2r(14), bY: d2r(182), bP: d2r(60), bR: d2r(90), grip: 0 }, w);
    else if (P.vGrip === VG.FWD) this.mixPose(p, { rR: 0.37, aR: d2r(148), yR: -0.57, eR: d2r(18), bY: d2r(158), bP: d2r(-32), bR: d2r(90), grip: 0 }, w);
    else this.mixPose(p, { rR: 0.37, aR: d2r(142), yR: -0.6, eR: d2r(10), grip: 0 }, w); // (the hand at the arm's length behind her thigh: at the waist it read as hands on hips)
    if (P.J) { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, w); this.elbowTo(P, p, 'L', VE_PIN, w); this.elbowTo(P, p, 'R', [0.25, -0.2, -1], w); } // (the elbows back, never bowed out)
  },
  dashCtx(P) {
    const d = P.dashDir || [Math.sin(P.yaw), Math.cos(P.yaw)], f = P.J.ftL, gy = World.groundAt(f.x, f.z, P.y + 0.3);
    return { dx: d[0], dz: d[1], fx: f.x, fz: f.z, gy, sx: f.x, sz: f.z };
  },
  // the port between her shoulder blades (her suit's vent, the air dash's): a point a hand behind her spine, a third of the way down from her
  // neck; nothing drawn there at rest (Neon: a white core would be too few pixels)
  // the air dash's pressure disc across the dash axis at her chest, with the air bent inside it (WebGPU: SpeedFX.shock made hard; GL: a
  // plain ring, so the fallback is not empty)
  disc(P, c, r, life, rip) { const J = P.J, y = lerp(J.hip.y, J.neck.y, 0.4);
    if (FX.disc) FX.disc(P.x, y, P.z, c.dx, 0, c.dz, r, { life }); else FX.ring(P.x, y, P.z, 0.12 * r, r * 0.9, { color: '#ffffff', life, thick: 0.05 });
    if (rip) FX.ripple(P.x, y, P.z, { r0: 0.15, r1: 1.2, life: 0.13, a: 0.5 }); },
  backPort(P, out) { const J = P.J, F = J.cF || { x: Math.sin(P.yaw), z: Math.cos(P.yaw) }; out[0] = lerp(J.neck.x, J.hip.x, 0.32) - F.x * 0.12; out[1] = lerp(J.neck.y, J.hip.y, 0.32); out[2] = lerp(J.neck.z, J.hip.z, 0.32) - F.z * 0.12; return out; },
  // a needle of vapour from a port: a tapered line drawn new each frame from the port as it is (k of n frames): full in 2, then eaten
  // from the port end outward; three widths laid end to end, hard-edged, never a cloud of billboards (Neon: at an angle those bead into puffs)
  needle(P, at, dir, L, k, n) {
    const g = Math.min(1, (k + 1) / 2), e = k < 2 ? 0 : Ease.inCubic((k - 1) / (n - 1)), a0 = e * L, a1 = g * L; if (a1 - a0 < 0.02) return;
    for (let i = 0; i < 3; i++) { const u0 = lerp(a0, a1, i / 3), u1 = lerp(a0, a1, (i + 1) / 3), w = [0.02, 0.012, 0.006][i] * (1 - 0.4 * e);
      const l = FX.slashLine(at[0] + dir[0] * u0, at[1] + dir[1] * u0, at[2] + dir[2] * u0, at[0] + dir[0] * u1, at[1] + dir[1] * u1, at[2] + dir[2] * u1, { color: '#ffffff', width: w, life: 0.016, instant: true, cold: true }); l.glow = 1.5 - 0.3 * i; }
  },
  // the dash's afterimages (the trail; the director on 9d6879f6: "Dash and air dash have lost a lot of their love, the blur, the afterimages"): as
  // movement.js stateDash drew them before bd9e6982, one each time the dash's clock crosses 0.022 s, in its colours. The smear is SpeedFX's own (bodyFx)
  dashGhosts(P, c, k) { if (k === 0) { P.vGhostOf = c; c.gb = -1; } if (P.vGhostOf !== c || P.state !== 'dash') return; const b = Math.floor(P.stateT / 0.022); if (b === c.gb) return; c.gb = b; // (a newer dash's cue owns them)
    FX.ghost(P, P.dodgeRewardT > 0 ? '#ffffff' : Combat.tier >= 2 ? tierColor(Combat.tier) : '#aae6ff', 0.2, 0.2); },
  ghostCol(P) { return P.dodgeRewardT > 0 ? '#ffffff' : Combat.tier >= 2 ? tierColor(Combat.tier) : '#aae6ff'; },
  // the double jump's kick-off point: under her soles, where the air took the push
  djCtx(P) { const J = P.J, y = Math.min(J.ftR.y, J.ftL.y) - 0.04, x = (J.ftR.x + J.ftL.x) / 2, z = (J.ftR.z + J.ftL.z) / 2; return { x, y, z, at: [x, y, z], fc: true, place: (P, c) => { if (c.placed) return; c.placed = true; const d = VeeMove.djCtx(P); c.x = d.x; c.y = d.y; c.z = d.z; c.at = d.at; } }; }, // (place: where her soles are drawn on the kick frame)
  // a landing's sheet, queued on the contact (movement.js onLand / stumble; true: it draws the landing, the shared dust and chips stand down).
  // k by the impact speed the game measures (9.4 a light drop, 11.4 a plain jump, 14.1 a double jump, 26.3 the 9 m fall); I the old landFx's
  landCue(P, v, hard) {
    if (P !== Player || !P.J) return false; const m = this.st(P); if (m.lcT === P.time && m.lctx) return true; m.lcT = P.time;
    const gy = World.groundAt(P.x, P.z, P.y + 0.3), hs = Math.hypot(P.vx, P.vz), k = clamp01((v - 8) / 18);
    const c = m.lctx = { v, k, I: hard ? 1 : clamp01((v - 3) / (MV.FALL_SAFE - 3)), hard, firm: v > 13, small: v < 6, ks: clamp01((v - MV.FALL_SAFE) / (MV.FALL_HURT - MV.FALL_SAFE)),
      x: P.x, z: P.z, gy, hs, ux: hs > 0.5 ? P.vx / hs : 0, uz: hs > 0.5 ? P.vz / hs : 0, boots: [[P.J.ftR.x, P.J.ftR.z], [P.J.ftL.x, P.J.ftL.z]], skid: null, fc: true };
    this.cue(P, 'land', 'contact', c); return true;
  },
  // through the absorb: the light climbs her from the boots toward her hips as her hips sink (by the sink this landing is due), arriving at the
  // lowest ('deep': the frame they stop sinking); then it fades from there over 10 frames, never snapped off
  landAbsorb(P, c, j) {
    if (c.small || c.end) return; const hy = P.J.hip.y - c.gy, F1 = c.k > 0.5 ? 1 : Math.min(1, 0.55 + 0.9 * c.k), L1 = 0.3 + 0.7 * c.k;
    if (j === 0) { c.h0 = hy; c.hp = hy; c.deep = -1; c.D = c.hard ? this.JUMP.hard[0] : this.landSink(c.v)[0]; }
    if (!P.onGround && j > 0) { c.end = true; if (P.seam) P.seam.cue = null; return; } // (off again before the absorb was through)
    if (c.deep < 0) { const d = c.hp - hy; c.hp = hy;
      if ((j >= 2 && d < 0.015) || j >= 40) { c.deep = j; this.cue(P, 'land', 'deep', c); } // (deep: the frame her hips stop sinking (under 1.5 cm a frame), the lowest held)
      else return this.seamSet(P, lerp(0.3, F1, clamp01((c.h0 - hy) / Math.max(0.05, c.D))), L1); }
    const i = j - c.deep; if (i > 10) { c.end = true; if (P.seam) P.seam.cue = null; return; }
    this.seamSet(P, F1, L1 * (1 - Ease.inOutSine(i / 10)));
  },
  // the landing's thrown matter, two frames behind the light: the hard grey toon dust in place of the shared soft dust (3 shapes on a small one
  // up to 12 on the 9 m fall, biggest first, low and out; with ground speed thrown on along her way), the chips the shared landing and the
  // stumble throw, the old landFx's grit (cool greys, shrinking out eased) and chips, a jump's streaks, a skid's dust and footprint
  landKick(P, c) {
    const k = c.k, I = c.I, x = c.x, y = c.gy, z = c.z, fw = c.hs > 2, af = Math.atan2(c.ux, c.uz);
    if (!c.small) {
      // (hub on 44dd9444: mass by size and life, not count: the lead shapes big and slow, low and out, the last settled by ~+30 on a jump, ~+40 on the 9 m fall)
      // (hub on 17bdd021: standing, the leads spread evenly round her (a third of a turn apart on a jump, all round on a big fall), the small ones
      // between them, each thrown out from under her; with ground speed thrown on along her way. A step darker than the light: the cracks stay the brightest)
      const n = Math.round(3 + 9 * k), m = Math.min(n, 3 + Math.round(3 * k)), Lf = 0.66 + 0.24 * k, rot = rand(0, TAU);
      for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0, s = lerp(0.3 + 0.14 * k, 0.08, Math.sqrt(u)), L = lerp(Lf, 0.34, Math.sqrt(u));
        const a = fw ? af + crand(-0.9, 0.9) : i < m ? rot + i / m * TAU + crand(-0.25, 0.25) : rot + ((i - m + 0.5) / (n - m)) * TAU + crand(-0.3, 0.3);
        FX.toonDust(x + Math.sin(a) * 0.2, y, z + Math.cos(a) * 0.2, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed: (2.2 + 3 * k) * lerp(0.85, 1, u) * (fw ? 1 + c.hs * 0.04 : 1), up: 0.12, size: [s, s], life: [L * 0.92, L], color: '#5a5e64' }); }
      const C = this.LANDFX, g = Math.round(lerp(C.grit[0], C.grit[1], I));
      for (let i = 0; i < g; i++) { const a = rand(0, TAU), vy = crand(1.1, 2.0), r = crand(C.gritR[0], C.gritR[1]) * lerp(0.6, 1, I), h = r * 22 / (2 * vy);
        const q = FX.shard(x + Math.sin(a) * 0.08, y + 0.03, z + Math.cos(a) * 0.08, Math.sin(a) * h, vy, Math.cos(a) * h, { size: crand(0.018, 0.045) * lerp(1, 1.5, I), color: cpick(['#4a5058', '#5f666e', '#7a828c']), life: crand(0.45, 0.85), grav: 22 }); q.eo = 1; }
      if (I >= C.crack) FX.chips(x, y, z, { cold: true, dir: [0, 0.4, 0], n: Math.round(4 + 6 * I), speed: [3, 6 + 5 * I], spread: 1, size: [0.014, 0.04], hot: 0, streak: 0.3 });
      if (c.hard) FX.chips(x, y, z, { dir: [0, 1, 0], n: 4 + Math.round(c.ks * 6), speed: [2, 5], spread: 1.3, cold: true }); // (the stumble's)
      else if (c.firm) FX.chips(x, y, z, { dir: [0, 1, 0], n: 3 + Math.round(c.v * 0.25), speed: [2, 3 + c.v * 0.15], spread: 1.3, cold: true }); // (the shared hard landing's)
      if (I >= C.crack && k <= 0.5) P.groundCracks(x, y, z, 2 + Math.round(5 * I), 0.45 + 0.7 * I, { cold: true, color: '#b4bcc8', width: 0.018 + 0.014 * I, life: 0.6 + 0.6 * I }); // (a jump's streaks; a big one's are its web, at contact)
    }
    const S = c.skid; if (S) { const a0 = Math.atan2(S.ux, S.uz), m = 3 + Math.round(S.hs * 0.15);
      for (let i = 0; i < m; i++) { const a = a0 + crand(-0.5, 0.5); FX.toonDust(x + Math.sin(a) * 0.2, y, z + Math.cos(a) * 0.2, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed: 2 + S.hs * 0.25, up: 0.12, size: [0.07, 0.12], life: [0.22, 0.35], color: '#8e9298' }); }
      P.groundCracks(x, y, z, 3, 0.35, { color: '#e8f2ff', width: 0.025, life: 0.7 }); } // (the skid's footprint, as movement.js footprint drew it)
  },
  landSkid(P, ux, uz, hs) { const c = this.st(P).lctx; if (c) c.skid = { ux, uz, hs }; }, // (a fast arrival's skid: its dust and footprint on the kick's beat)
  // the brace: the last 5 frames before the floor (from her height and fall speed under the fall's gravity) the light rises in her boots
  landBrace(P) {
    if (P.onGround || !(P.vy < -1) || !['free', 'dash', 'attack', 'launch'].includes(P.state)) return;
    const g = MV.GRAV * MV.FALL_MULT, h = P.y - World.groundAt(P.x, P.z, P.y + 0.1); if (!(h > 0.02)) return;
    const w = Math.sqrt(P.vy * P.vy + 2 * g * h), t = (w + P.vy) / g; if (t > 5 / 60 + 1e-4) return; // (w: the speed she will land at)
    const k = clamp01((w - 8) / 18), u = clamp01(1 - (t - 1 / 60) / (4 / 60)); this.seamSet(P, 0.3, (0.4 + 0.6 * k) * Ease.inOutSine(u));
  },
  // ── slice 4 (2026-12-08, the hub's scratch/vee_moves/fx/f2/cues.txt): the sprint stop, the 180 and the plain sprint's stride on their sheets
  // (SHEETS.brake, .stride, .jstop). The brake's boot on the floor this frame; a spray's way, fanned lo-hi degrees off D either side
  DUST: '#4a546a', // (the brake's, the 180's and the sprint tread's hard grey shapes in the landing dust's rendered band (e594cd2f): ~170 at the play camera, cooled against the floor lights' warmth)
  heelOf(P, b) { return P.J['boot' + b.lead]?.treadWorld || b.F[b.lead].at || b.F[b.lead].pos; },
  fanOf(D, sp, lo, hi) { const an = d2r(crand(lo, hi)) * (cchance(0.5) ? 1 : -1), c = Math.cos(an), s = Math.sin(an); return [(D[0] * c - D[1] * s) * sp, (D[1] * c + D[0] * s) * sp]; },
  // the brake's scar (scarDrag's pieces, the 180's hook) held lit from the skid, its newest (leading) end the brightest, until its turn to cool
  // comes in the residue: oldest first, a piece at a time toward her heel (rel0: the residue's first drawn frame, relN: frames it takes); then
  // white to cool grey and gone in ~18 frames. A brake cut short (a dash, a jump ...) lets it all cool at once
  scarHold(P, c) { const L = c.b.scarL; if (!L) return;
    if (c.rel0 == null && P.vm?.brake !== c.b) { c.rel0 = this.rf || 0; c.relN = 3; }
    const n = L.length, f = c.rel0 == null ? -1 : (this.rf || 0) - c.rel0;
    for (let i = 0; i < n; i++) { const q = L[i]; if (q.rel) { if (q.life < q.max * 0.42) q.color = '#c9ced6'; continue; } // (GL draws its colour: the cool grey WebGPU's glow takes)
      if (f >= 0 && f >= Math.round(i / Math.max(1, n - 1) * c.relN)) { q.rel = true; continue; }
      q.life = Math.max(q.life, q.max * 0.7); }
  },
  // ── slice 5 (2026-12-08, scratch/vee_moves/fx/g1/plan.md): the sprint stop's effects on the timeline blocks (js/fx.js FX.tl). The 180's
  // branches of SHEETS.brake are as they were. The stop's scar: each piece white for 3 frames at its leading end, then cool grey, held there till
  // the cooling front reaches it: from the oldest piece at skid +4, paced (once the bite says when the stop ends) to reach her heel ~8 frames
  // before it, each piece thinning and shortening to nothing from its oldest end as it goes (a brake cut short: all of it in 3 frames)
  SCAR5: { hold: 3, valC: [1, 1, 0.42, 'outExpo'], sizeC: [1, 1, 0.7, 'outExpo'] },
  scarCool(P, c, j) { c.sj = j; c.srf = this.rf || 0; const L = c.b.scarL; if (!L) return; const n = L.length;
    if (c.cf == null) { c.cf = 0; c.cr = 1 / 3; } // (cf: the front, in pieces from the oldest; cr: pieces a frame)
    if (P.vm?.brake !== c.b && c.cut == null) { c.cut = j; c.cr = Math.max(c.cr, (n - c.cf) / 3); } // (cut short: the rest in 3 frames)
    else if (c.cut == null && c.bj != null && !c.paced) { c.paced = true; const left = c.bj + (c.res || 25) - 8 - j; c.cr = Math.max(0.15, (n - 1 - c.cf) / Math.max(1, left)); } // (the bite: paced to her heel by end - 8)
    if (j >= 4) c.cf += c.cr;
    for (let i = 0; i < n; i++) { const q = L[i]; if (q.exit === 'shrink') continue;
      if (j >= 4 && i <= c.cf) { q.exit = 'shrink'; q.exitAt = FX.frame - q.f0; continue; } // (the front: it thins and shortens away over the life it has left)
      if (q.tl) q.life = Math.max(q.life, q.L0 * 0.45); else q.life = Math.max(q.life, q.max * 0.7); } // (held at the grey, never run out)
  },
  // speed-coupled emission (block e): a trail's throw this frame by the speed it has left, r (0..1 of its entry): the count through a fractional
  // accumulator (none under lo: a crawl throws nothing, where Math.round(x + 0.3) still did); its reach (the caller's, by r) and its life
  // falling toward a floor of 3-4 frames
  emit(acc, r, rate, lo = 0.12) { if (!(r >= lo)) { acc.n = 0; return 0; } acc.n = (acc.n || 0) + rate * Math.pow(r, 1.2); const n = Math.floor(acc.n); acc.n -= n; return n; },
  emitLife(r, top, floor = 3.5 / 60) { return lerp(floor, top, clamp01(r)); },
  // a hard grey dust lobe of the stop (its wake, its burst's, its bite's kick): grown by +4 (stepped on twos), held 2, breaking up from ~40% of
  // its life (frames: its whole life), drifting back and up as it goes
  lobe5(x, y, z, a, s, speed, frames, D, up = 0.12, rise = 1.1) { const k = crand(0.75, 1.25);
    FX.toonDust(x, y, z, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed, up, size: [s, s], life: [(frames - 6) / 60, (frames - 6) / 60], color: VeeMove.DUST,
      step: 2, rise: 4, hold: 2, sizeC: [0.35, 1, 1.12], exit: 'erode', exitAt: Math.round(frames * 0.4), drift: [-D[0] * 0.9 * k, rise * k, -D[1] * 0.9 * k] }); },
  SHEETS: {
    // the plain jump (tap; very frequent: little, on the beat). launch: the light at the push foot drawn whole and the seams run down into the
    // floor over 4 frames, the hair and hems pulled down by the rise; +1 the toon kick, chips and 3 cold sparks thrown opposite the take-off, a few
    // grey flecks after her heels; at the apex the cloth's overshoot (no effect). The restored SpeedFX runs on through a sprint's jump as it does
    jump: [
      { at: 'launch', name: 'push', fn: (P, c) => { const I = c.I; for (const f of c.feet) FX.discharge(f[0], c.gy, f[1], 2 + Math.round(3 * I), 0.22 + 0.45 * I, { life: 0.13 + 0.12 * I, width: 0.02 + 0.012 * I, k: 1.8 + 0.8 * I, rate: 0.007, instant: true });
        const S = VeeMove.seamOf(P); S.fill = Math.max(S.fill, 0.45 + 0.5 * I); S.pulse = Math.max(S.pulse, 0.55 + 0.45 * I); S.dump = 4 / 60; S.dumpR = S.fill * 15; } }, // (the light leaves her through her boots as she pushes)
      { at: 'launch', name: 'cloth', dur: 3, fn: (P) => { P.clothImpulse = [0, -2.4, 0, 12]; P.vCloth = true; } },
      { at: 'launch', f: 1, name: 'kick', fn: (P, c) => { const I = c.I, n = I > 0.6 ? 4 : 3, run = c.sp > 1, a0 = Math.atan2(c.bx, c.bz);
        for (let i = 0; i < n; i++) { const s = lerp(0.11 + 0.08 * I, 0.065, i / (n - 1)), a = run ? a0 + crand(-0.45, 0.45) : i / n * TAU + crand(-0.3, 0.3); // (biggest first; standing out round her, off a run back along it)
          FX.toonDust(c.x + Math.sin(a) * 0.1, c.gy, c.z + Math.cos(a) * 0.1, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed: 0.8 + 3 * I, up: 0.2, size: [s, s], life: [0.14, 0.2], color: '#8e9298' }); }
        FX.chips(c.x, c.gy, c.z, { cold: true, dir: [c.bx, 0.5, c.bz], n: Math.round(1 + 4 * I), speed: [2, 4 + 4 * I], spread: 0.6, size: [0.012, 0.03], hot: 0, streak: 0.2 });
        if (c.spk) for (let i = 0; i < 3; i++) FX.spark(c.x + crand(-0.12, 0.12), c.gy + 0.03, c.z + crand(-0.12, 0.12), (c.bx + crand(-0.8, 0.8)) * 1.2, crand(1.5, 3.5) * 1.2, (c.bz + crand(-0.8, 0.8)) * 1.2, { cold: true, color: '#ffffff', life: 0.22, grav: 18, width: 0.012, len: 0.03 }); } },
      { at: 'launch', f: 1, name: 'flecks', dur: 3, fn: (P, c, u, k) => { const h = k % 2 ? P.J.ftL : P.J.ftR; // (thin grey flecks drawn up after her heels, 10-25 cm, falling back)
        const q = FX.shard(h.x, h.y + 0.02, h.z, c.bx * 0.6 + crand(-0.3, 0.3), crand(2.1, 3.3), c.bz * 0.6 + crand(-0.3, 0.3), { size: crand(0.012, 0.02), color: '#7d848c', life: 0.3, grav: 22 }); q.eo = 1; } },
      { at: 'launch', f: 2, name: 'apex watch', dur: 90, fn: (P, c) => { if (c.ap) return; if (P.onGround) { c.ap = 1; return; } if (P.vy <= 0) { c.ap = 1; P.clothImpulse = [0, 1.8, 0, 8]; P.vCloth = true; } } }, // (the hair and hems overshoot at the top)
    ],
    // the double jump (in the air: no dust, no floor light). The air dash's family turned to point down: contact the pressure disc flat under
    // her soles, her rim lit from below for 2 frames, a needle of vapour straight down, three afterimages where she kicked from; the seams lit,
    // the cloth snapped down, a seam streak off her legs; +3 the disc's flecks hanging where the air was; the seams out before the apex
    djump: [
      { at: 'contact', name: 'disc', draw: true, fn: (P, c) => { if (FX.disc) FX.disc(c.x, c.y, c.z, 0, 1, 0, 0.9, { life: 0.12 }); else FX.ring(c.x, c.y, c.z, 0.1, 0.85, { color: '#ffffff', life: 0.12, thick: 0.035, ground: true });
        FX.ripple(c.x, c.y, c.z, { r0: 0.15, r1: 1.0, life: 0.13, a: 0.45 }); } },
      { at: 'contact', name: 'rim flash', dur: 3, fn: (P, c, u, k) => { P.vRimFlash = [1, 0.55, 0][k]; } },
      { at: 'contact', name: 'key light', dur: 2, draw: true, fn: (P, c, u, k) => FX.keyLight(c.x, c.y - 0.15, c.z, k ? 0.45 : 0.8, '#ffffff') },
      { at: 'contact', name: 'needle', dur: 8, draw: true, fn: (P, c, u, k) => VeeMove.needle(P, c.at, [0, -1, 0], 0.45, k, 8) },
      { at: 'contact', name: 'afterimages', dur: 5, draw: true, fn: (P, c, u, k) => { if (!(k % 2)) FX.ghost(P, VeeMove.ghostCol(P), 0.2, 0.2); } }, // (3, 0.033 s apart: where she kicked from)
      { at: 'contact', name: 'seams', dur: 12, fn: (P, c, u, k) => { if (k < 2) VeeMove.seamSet(P, 1, 1); else if (k < 10) VeeMove.seamSet(P, 1.3, 1 - Ease.inOutSine((k - 1) / 8)); else if (P.seam) P.seam.cue = null; } }, // (on in one frame; out up her over 8)
      { at: 'contact', f: 1, name: 'cloth', dur: 3, fn: (P) => { P.clothImpulse = [0, -4.2, 0, 30]; P.vCloth = true; } },
      { at: 'contact', f: 1, name: 'seam streak', dur: 10, fn: (P, c, u) => { const J = P.J, pts = [J.knR, J.knL, J.ftR, J.ftL].map((a, i) => [a.x, a.y + (i < 2 ? -0.1 : 0.12), a.z]), q = c.prev; c.prev = pts; if (!q) return;
        for (let i = 0; i < 4; i++) { const a = q[i], b = pts[i]; if (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < 0.02) continue; const l = FX.slashLine(a[0], a[1], a[2], b[0], b[1], b[2], { color: '#ffffff', width: 0.014 * (1 - 0.7 * u), life: 0.1, instant: true }); l.glow = 2 * (1 - u); } } },
      { at: 'contact', f: 3, name: 'flecks', fn: (P, c) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + crand(-0.3, 0.3), r = crand(0.35, 0.5); // (the disc broken into hard flecks hanging at the kick-off height, gone by +18)
        const q = FX.shard(c.x + Math.sin(a) * r, c.y, c.z + Math.cos(a) * r, Math.sin(a) * 0.6, crand(-0.1, 0.2), Math.cos(a) * 0.6, { size: crand(0.016, 0.026), color: cpick(['#e8eef6', '#c4ccd6']), life: 0.25, grav: 0.5 }); q.eo = 1; } } },
    ],
    // every landing, scaled by k: contact the floor answers under both feet with the land sound (a small drop two ticks of light, a jump a
    // small star, a big fall the full web, a dent and its pock), a key light, the seams to her boots, the cloth slammed down; +1 a big one's
    // front along the floor; +2 what is thrown, hard grey toon dust low and out (forward along her way with ground speed), chips, grit, the
    // streaks; through the absorb the light climbs her from the boots to her hips, arriving at 'deep' (her hips' lowest), where a big
    // one's second beat (its cracks a step on, a curl of dust) and the web's cooling begin, the cloth overshoots and the seams fade over 10 f
    land: [
      { at: 'contact', name: 'floor', fn: (P, c) => { if (c.small) return; const k = c.k, I = c.I, x = c.x, y = c.gy, z = c.z, n0 = FX.list.length;
        if (k < 0.15) for (const f of c.boots) FX.discharge(f[0], y, f[1], 2, 0.14, { life: 0.14, width: 0.018, k: 1.5, segs: 1, r0: 0.06, instant: true });
        else { FX.discharge(x, y, z, 5 + Math.round(7 * I), 0.55 + 1.0 * I, { life: k > 0.5 ? 0.55 + 0.35 * k : 0.3 + 0.25 * I, width: 0.026 + 0.016 * I, k: 1.6 + 0.4 * I, rate: 0, segs: 3 + Math.round(I), r0: 0.22, instant: true });
          if (I >= VeeMove.LANDFX.crack) VeeMove.seamFlash(P, 0.03); }
        if (k > 0.5) { P.groundCracks(x, y, z, 2 + Math.round(5 * I), 0.45 + 0.7 * I, { cold: true, color: '#b4bcc8', width: 0.018 + 0.014 * I, life: 1.2 + 0.6 * k, instant: true });
          if (k > 0.8) P.groundCracks(x, y, z, 6, 1.6 + 0.6 * k, { cold: true, color: '#b4bcc8', width: 0.026, life: 2, instant: true });
          if (typeof Impact !== 'undefined') Impact.hit(1.5 + 3 * k, 'point', [x, y, z], [0, 0, 1], { W: 0.12 + 0.14 * k, dust: false, cold: true, ttl: k > 0.8 ? 3.5 : 1.4 }); } // (the dent; past 0.8 its pale pock stays ~3.5 s)
        const add = FX.list.slice(n0); c.web = add.filter((q) => q.glow); c.cr = add.filter((q) => q.slash && !q.glow);
        VeeMove.seamSet(P, 0.3, 0.4 + 0.6 * k); } },
      { at: 'contact', name: 'key light', dur: 2, fn: (P, c, u, j) => { if (c.k > 0.3 && !c.small) FX.keyLight(c.x, c.gy + 0.15, c.z, [0.7, 0.35][j] * (0.5 + 0.5 * c.k), '#ffffff'); } },
      { at: 'contact', name: 'cloth', dur: 3, fn: (P, c) => { if (!c.small) { P.clothImpulse = [0, -(2.5 + 4 * c.k), 0, 30]; P.vCloth = true; } } },
      { at: 'contact', name: 'absorb', dur: 56, fn: (P, c, u, j) => VeeMove.landAbsorb(P, c, j) },
      { at: 'contact', f: 1, name: 'front', fn: (P, c) => { if (c.k > 0.6) FX.ripple(c.x, c.gy + 0.05, c.z, { r0: 0.3, r1: 2 + 3 * c.k, life: 10 / 60, a: 0.3 }); } },
      { at: 'contact', f: 2, name: 'kick', fn: (P, c) => VeeMove.landKick(P, c) },
      { at: 'deep', name: 'second beat', fn: (P, c) => { if (c.k <= 0.6) return; const y = c.gy;
        const tips = (c.cr || []).filter((q) => q.life > 0.1).map((q) => ({ q, d: Math.hypot(q.x2 - c.x, q.z2 - c.z) })).sort((a, b) => b.d - a.d).slice(0, 3);
        for (const { q } of tips) { const dx = q.x2 - q.x1, dz = q.z2 - q.z1, l = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz) + crand(-0.4, 0.4), L = crand(0.25, 0.4);
          const s = FX.slashLine(q.x2, q.y2, q.z2, q.x2 + Math.sin(a) * L, q.y2, q.z2 + Math.cos(a) * L, { color: q.color, width: q.width * 0.8, life: Math.max(0.4, q.life), cold: true, instant: true }); s.glow = 1.2; }
        const kn = P.J.knR, ox = kn.x - c.x, oz = kn.z - c.z, ol = Math.hypot(ox, oz) || 1;
        FX.toonDust(kn.x, y, kn.z, 2, { dir: [ox / ol, oz / ol], spread: 0.3, speed: 1.2, up: 0.1, size: [0.06, 0.09], life: [0.3, 0.4], color: '#8e9298' }); } },
      { at: 'deep', name: 'web cools', dur: 8, fn: (P, c) => { if (c.web) for (const q of c.web) q.glow *= 0.84; } }, // (white to cool grey from here, not before)
      { at: 'deep', name: 'overshoot', fn: (P, c) => { if (!c.small) { P.clothImpulse = [0, 1.4 + 2 * c.k, 0, 8]; P.vCloth = true; } } },
    ],
    // ── slice 4. The plain sprint's strike (low, constant, quieter than the ultra sprint's): heel +0 the light at the boot drawn whole and a
    // packet of seam light up the striking leg alone, boot to hip by +3 (left and right in turn); +1 what is thrown back, a frame behind the
    // light: the toon kick, chips, the odd spark, the tread's puff (one small hard grey shape) and its spark (movement.js fastTread)
    stride: [
      { at: 'heel', name: 'light', fn: (P, c) => { for (const sd of [-1, 1]) FX.discharge(c.x, c.y, c.z, 2, 0.6 * c.k, { dir: [c.rx * sd, c.rz * sd], spread: 1.9, life: 0.15, width: 0.024, k: 2.1, rate: 0.007, r0: 0.04, instant: true }); } },
      { at: 'heel', name: 'packet', dur: 5, fn: (P, c, u, j) => VeeMove.seamLeg(P, c.leg, [0.14, 0.42, 0.72, 1, 1][j], 0.55 * c.k * [1, 1, 0.9, 0.75, 0.35][j], j < 4 ? 1 : 0) },
      { at: 'heel', f: 1, name: 'kick', fn: (P, c) => { const { x, y, z, ux, uz, rx, rz, k } = c;
        FX.toonDust(x, y, z, Math.round(1 + 1.5 * k), { dir: [ux, uz], spread: 0.45, speed: 0.8 + 0.6 * k, up: 0.7, size: [0.07, 0.12 + 0.04 * k], life: [0.13, 0.22] });
        const g = Math.round(1.5 * k); if (g > 0) FX.chips(x, y, z, { cold: true, dir: [ux, 0.38, uz], n: g, speed: [3 + 3 * k, 6 + 5 * k], spread: 0.4, size: [0.014, 0.034], hot: 0, streak: 0.3 });
        if (k > 0.85 && cchance(0.3)) FX.spark(x, y + 0.03, z, ux * crand(4, 9) + rx * crand(-1.5, 1.5), crand(0.5, 2), uz * crand(4, 9) + rz * crand(-1.5, 1.5), { cold: true, color: '#ffffff', life: crand(0.1, 0.18), grav: 9, width: 0.012, len: 0.05 });
        const t = c.tr; if (t) { FX.toonDust(t.x, t.y, t.z, 1, { dir: t.dir, spread: 0.2, speed: 1.8 + 2.4 * t.up, up: 0.26, size: [0.07, 0.09], life: [0.16, 0.22], color: VeeMove.DUST });
          for (let i = 0; i < t.n; i++) FX.spark(t.x, t.y + 0.02, t.z, t.dir[0] * crand(2, 5) + crand(-1, 1), crand(0.6, 2.2), t.dir[1] * crand(2, 5) + crand(-1, 1), { color: '#ffc68a', life: crand(0.1, 0.22), width: 0.012, len: 0.03 }); } } }, // (its colour as it was: the director rules on it)
    ],
    // the stop at the jog: the scuff and a short scar under the boot she stops on; +1 two hard grey shapes on along her way
    jstop: [
      { at: 'release', name: 'scuff', fn: (P, c) => { const { x, y, z, D, k } = c; if (typeof Impact !== 'undefined') Impact.hit(0.8 + 0.6 * k, 'line', [x + D[0] * 0.14, y, z + D[1] * 0.14], [D[0], 0, D[1]], { W: 0.024 + 0.01 * k, L: 0.12 + 0.08 * k, dust: false, cold: true, ttl: 1.2 });
        VeeMove.hotScar([x, y, z], [D[0], 0, D[1]], 0.26 + 0.14 * k, 0.022, 0.4 * k); } },
      { at: 'release', f: 1, name: 'dust', fn: (P, c) => { const a0 = Math.atan2(c.D[0], c.D[1]); for (let i = 0; i < 2; i++) { const s = [0.17, 0.11][i], a = a0 + (i ? -0.6 : 0.5);
        FX.toonDust(c.x, c.y, c.z, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed: 1.6 + 1.2 * c.k, up: 0.15, size: [s, s], life: [0.35, 0.45], color: VeeMove.DUST }); } } },
    ],
    // the sprint stop and the 180 (System A's brake; its motion, its sounds and its camera as they were). Scaled by the entry speed: ck (a
    // stop between the jog and the sprint less), R (its size past the sprint, the brake's O, unbounded: more spray, bigger wake, a longer
    // star, the ripple and dent at the bite growing in from ~13 m/s; at the bite, plus how much harder than her brake the floor stopped her).
    // release: the wind-up, the braking leg's seams climbing boot to knee with the heel sound's first grains (the hems are thrown on by the
    // speed she sheds, brakeFx); skid: the burst thrown forward off the heel, the scar starting under it (scarDrag), then the trail riding the
    // heel: the spray dying with her speed, a hard grey wake peeling off its sides, left on the floor. A stop: bite, its second beat (a star,
    // the seams to her hips), +1 the kick; deep, the hair's overshoot and the residue (the scar cooling from its oldest end, the wake
    // settling). A 180: plant (a star, the spray along the old way), the sweep round with the twist, launch (two cracks, the seams flash
    // and streak), +1 the kick, the residue
    brake: [
      { at: 'release', name: 'wind-up', dur: 6, fn: (P, c, u, j) => { if (P.vm?.brake === c.b) VeeMove.seamLeg(P, c.b.lead === 'L' ? 1 : 0, lerp(0.08, 0.5, Ease.outSine(Math.min(1, j / 5))), 0.5 * c.b.ck, 1); } },
      { at: 'skid', name: 'burst', fn: (P, c) => { const b = c.b, I = b.I, B = VeeMove.BRAKE, st = b.kind !== 'pivot', t = VeeMove.heelOf(P, b), v = b.v0, D = b.D, wide = 1 + 0.6 * I;
        const n = Math.round(lerp(B.burst[0], B.burst[1], I) * c.mul * b.ck * b.hk * (1 + 0.5 * c.R));
        if (st) { const L = c.fan = []; // (slice 5, fix 1: the fan drawn whole and held 3 frames, at the floor; on +3 it breaks into 8-10 needles from its fastest
          // ('needles'), each ~1.8x the first round's, living ~6 frames. Its dust lobes are the wake's first, a frame behind: 'burst dust')
          for (let i = 0; i < n; i++) { const w = cchance(0.6), f = w ? VeeMove.fanOf(D, v * crand(0.35, 0.85), 12, 38) : [D[0] * v * crand(0.25, 0.8) + crand(-2, 2) * wide, D[1] * v * crand(0.25, 0.8) + crand(-2, 2) * wide];
            L.push(FX.spark(t.x, t.y + 0.01, t.z, f[0], crand(0.4, 1.5), f[1], { cold: true, color: w ? cpick(['#ffffff', '#ffe2a8', '#ffb070']) : '#ffffff', life: w ? crand(0.14, 0.34) : crand(0.12, 0.3), grav: 9, len: w ? 0.07 + 0.04 * I : 0.06 + 0.04 * I, width: w ? 0.015 : 0.014,
              hold: 3, valC: [1, 1, 0, 'outExpo'], exit: 'cut', exitAt: 3 })); }
          L.sort((p, q) => Math.hypot(q.vx, q.vz) - Math.hypot(p.vx, p.vz)); L.length = Math.min(L.length, 5);
          return; }
        for (let i = 0; i < n; i++) if (st && cchance(0.6)) { const f = VeeMove.fanOf(D, v * crand(0.35, 0.85), 12, 38); FX.spark(t.x, t.y + 0.01, t.z, f[0], crand(0.8, 3.4), f[1], { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.14, 0.34), grav: 9, len: 0.07 + 0.04 * I, width: 0.015 }); }
          else FX.spark(t.x, t.y + 0.01, t.z, D[0] * v * crand(0.25, 0.8) + crand(-2, 2) * wide, crand(0.8, 3.4), D[1] * v * crand(0.25, 0.8) + crand(-2, 2) * wide, { cold: true, color: '#ffffff', life: crand(0.12, 0.3), grav: 9, len: 0.06 + 0.04 * I, width: 0.014 });
        const m = st ? 3 + Math.round(c.R) : 2, a0 = Math.atan2(D[0], D[1]); for (let i = 0; i < m; i++) { const s = lerp(0.27 + 0.06 * c.R, 0.12, i / (m - 1)) * lerp(0.6, 1, b.ck), a = a0 + (i % 2 ? 1 : -1) * crand(0.5, 1); // (the soft puff that was here: hard grey shapes, biggest first)
          FX.toonDust(t.x, t.y, t.z, 1, { dir: [Math.sin(a), Math.cos(a)], spread: 0.1, speed: 2.4 + 2 * I, up: 0.2, size: [s, s], life: [0.5, 0.65], color: VeeMove.DUST }); } } },
      { at: 'skid', f: 3, name: 'needles', when: (c) => c.b.kind !== 'pivot', fn: (P, c) => { const I = c.b.I; let k = 0; // (the fan's break-up: two needles from each of its 4-5 fastest, where they are, fanned apart)
        for (const p of c.fan || []) for (const g of [-1, 1]) { if (k++ >= 10) break; const an = g * crand(0.12, 0.3), co = Math.cos(an), sn = Math.sin(an), f = crand(0.85, 1.05);
          FX.spark(p.x, p.y, p.z, (p.vx * co - p.vz * sn) * f, p.vy * f, (p.vz * co + p.vx * sn) * f, { cold: true, color: '#ffffff', life: crand(4.5, 5.5) / 60, grav: 9, len: 1.44 * (0.07 + 0.04 * I), width: 0.016, hold: 1, valC: [1, 1, 0.3], exit: 'shrink' }); } } },
      { at: 'skid', f: 1, name: 'burst dust', when: (c) => c.b.kind !== 'pivot', fn: (P, c) => { const b = c.b; if (b.kind === 'pivot') return; const I = b.I, t = VeeMove.heelOf(P, b), D = b.D, a0 = Math.atan2(D[0], D[1]), m = 3 + Math.round(c.R); // (slice 5: the stop's burst lobes, a frame behind the fan: the wake's first and biggest, beside and behind the heel)
        for (let i = 0; i < m; i++) { const s = lerp(0.27 + 0.06 * c.R, 0.12, i / (m - 1)) * lerp(0.6, 1, b.ck), g = i % 2 ? 1 : -1, a = a0 + g * crand(0.5, 1), o = 0.14 + 0.6 * s;
          VeeMove.lobe5(t.x - D[1] * g * o - D[0] * 0.12, t.y, t.z + D[0] * g * o - D[1] * 0.12, a, s, 2.4 + 2 * I, Math.round(lerp(30, 24, i / (m - 1))), D, 0.2); } } },
      { at: 'skid', name: 'scar', dur: 150, fn: (P, c, u, j) => { if (c.b.kind === 'pivot') return VeeMove.scarHold(P, c); if (j === 0) c.b.scarO = VeeMove.SCAR5; VeeMove.scarCool(P, c, j); } },
      { at: 'skid', f: 1, name: 'trail', dur: 900, fn: (P, c, u, j) => { const b = c.b; if (c.tEnd || P.vm?.brake !== b || b.tz >= 0 || !(b.ph === 'in' || b.ph === 'skid')) { c.tEnd = true; return; } // (as long as the skid lasts: a 40 m/s drift is over a second)
        const B = VeeMove.BRAKE, I = b.I, st = b.kind !== 'pivot', sp = Math.min(Math.hypot(P.vx, P.vz), b.real ?? 1e9), r = clamp01(sp / c.vS), t = VeeMove.heelOf(P, b), D = b.D, Rx = -D[1], Rz = D[0], wide = 1 + 0.6 * I; // (sp: her real travel, never spraying against a wall)
        if (st) { // (slice 5: the spray by the speed left, each spark drawn whole a frame and shrinking away in 4-6; none born on or after the bite's frame;
          // the wake a lobe every 2nd frame, the heel's side about, and the trailing boot's, beside and behind them, never over a boot)
          const al = P.vx * D[0] + P.vz * D[1], lost = c.alP == null ? 0 : c.alP - al; c.alP = al; const bite = lost > 0 && al - lost * 1.1 <= 0.02;
          const n = bite ? 0 : VeeMove.emit(c.spA || (c.spA = {}), r, lerp(7, 9.5, I) * b.ck * b.hk * (1 + 0.5 * c.R) * Math.pow(Math.max(r, 0.01), -0.6)), life = VeeMove.emitLife(r, 8 / 60, 6 / 60); // (fix 1: 8-10 a frame at full speed, falling as r^0.6 (the r^1.2 left the rush stop's long tail empty), 7-9 frames with the held one)
          if (bite) c.spA.n = 0;
          for (let i = 0; i < n; i++) { const w = cchance(0.6), f = w ? VeeMove.fanOf(D, Math.max(0.4, sp) * crand(0.5, 1), B.fan[0], B.fan[1]) : [D[0] * sp * crand(0.3, 0.7) + crand(-1.5, 1.5) * wide * r, D[1] * sp * crand(0.3, 0.7) + crand(-1.5, 1.5) * wide * r];
            FX.spark(t.x, t.y + 0.01, t.z, f[0], crand(0.5, 1.8) * (0.4 + 0.6 * r), f[1], { cold: true, color: w ? cpick(['#ffffff', '#ffe2a8', '#ffb070']) : '#ffffff', life: life * crand(0.9, 1), grav: 9, len: (w ? 0.06 : 0.05) + 0.03 * I, width: w ? 0.013 : 0.012, hold: 1, valC: [1, 1, 0.25], exit: 'shrink' }); }
          if (r > 0.08 && j > 0 && j % 2 === 0) { const sg = (j >> 1) % 2 ? 1 : -1, s = lerp(0.08, 0.26 + 0.08 * c.R, r) * lerp(0.6, 1, b.ck), o = P.J['boot' + (b.lead === 'R' ? 'L' : 'R')]?.treadWorld, fr = Math.round(lerp(18, 30, r));
            for (const [q, g, z] of [[t, sg, 1], [o, -b.sg, 0.75]]) if (q) { const sz = s * z, off = 0.14 + 0.6 * sz; VeeMove.lobe5(q.x + Rx * g * off - D[0] * 0.12, q.y, q.z + Rz * g * off - D[1] * 0.12, Math.atan2(Rx * g + D[0] * 0.2, Rz * g + D[1] * 0.2), sz, 1.6 + 2.6 * r, fr, D); } }
          VeeMove.seamLeg(P, b.lead === 'L' ? 1 : 0, 0.5, 0.5 * b.ck * (0.4 + 0.6 * r), 0); return; }
        const n = Math.round(lerp(B.sparks[0], B.sparks[1], I) / 60 * (st ? c.mul : 1) * b.ck * b.hk * 1.5 * Math.pow(r, 1.2) * (1 + 0.6 * c.R) + 0.3); // (the count and the reach the speed she has left of the skid's)
        for (let i = 0; i < n; i++) if (st && cchance(0.6)) { const f = VeeMove.fanOf(D, Math.max(0.4, sp) * crand(0.5, 1), B.fan[0], B.fan[1]); FX.spark(t.x, t.y + 0.01, t.z, f[0], crand(0.7, 2.8) * (0.4 + 0.6 * r), f[1], { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.12, 0.28) * (0.5 + 0.5 * r), grav: 9, len: 0.06 + 0.03 * I, width: 0.013 }); }
          else FX.spark(t.x, t.y + 0.01, t.z, D[0] * sp * crand(0.3, 0.7) + crand(-1.5, 1.5) * wide * r, crand(0.6, 2.6) * (0.4 + 0.6 * r), D[1] * sp * crand(0.3, 0.7) + crand(-1.5, 1.5) * wide * r, { cold: true, color: '#ffffff', life: crand(0.1, 0.24) * (0.5 + 0.5 * r), grav: 9, len: 0.05 + 0.03 * I, width: 0.012 });
        if (r > 0.08) { const sg = j % 2 ? 1 : -1, s = lerp(0.08, 0.26 + 0.08 * c.R, r) * lerp(0.6, 1, b.ck), o = P.J['boot' + (b.lead === 'R' ? 'L' : 'R')]?.treadWorld; // (the wake: a shape a frame off either side of the heel in turn, and the trailing boot's off its outside, out and a little on, stopping where it was born)
          for (const [q, g, z] of [[t, sg, 1], [o, -b.sg, 0.75]]) if (q) FX.toonDust(q.x + Rx * g * 0.2, q.y, q.z + Rz * g * 0.2, 1, { dir: [Rx * g + D[0] * 0.2, Rz * g + D[1] * 0.2], spread: 0.15, speed: 1.6 + 2.6 * r, up: 0.12, size: [s * z, s * z], life: [0.55 + 0.35 * r, 0.6 + 0.4 * r], color: VeeMove.DUST }); }
        VeeMove.seamLeg(P, b.lead === 'L' ? 1 : 0, 0.5, 0.5 * b.ck * (0.4 + 0.6 * r), 0); } },
      { at: 'bite', name: 'star', fn: (P, c, u, j) => { const a = c.at, b = c.b; if (c.sj != null) c.bj = c.sj + (VeeMove.rf || 0) - c.srf; // (the bite's frame on the scar's count: its pacing)
         const hd = c.sh = Math.round(4 + 2 * c.R), so = { life: 0.3 + 0.15 * c.R, width: 0.026, k: 1.9, rate: 0, segs: 2, r0: 0.08, instant: true, hold: hd, exit: 'cut', exitAt: hd }; // (fix 1: whole and white for 4 frames (6 out of the ultra sprint), then shattered into its chips)
        FX.discharge(a.x, a.y, a.z, 5 + Math.round(2 * c.R), (0.42 + 0.35 * c.R) * (0.6 + 0.4 * b.ck), so);
        const rw = sstep(0.15, 0.45, c.R); // (past ~13 m/s, grown in: was a switch at 0.3)
        if (rw > 0) FX.discharge(a.x, a.y, a.z, 3 + Math.round(2 * c.R), 1.5 * c.R * rw * (0.6 + 0.4 * b.ck), Object.assign({}, so, { dir: [b.D[0], b.D[1]], spread: 0.7, segs: 3, width: 0.03, k: 2.1 })); // (RUSH: long spikes on forward)
        if (rw > 0) { FX.ripple(a.x, a.y + 0.05, a.z, { r0: 0.25, r1: 2.5 * c.R, life: 10 / 60, a: 0.32 * rw }); if (typeof Impact !== 'undefined') Impact.hit((1.5 + 1.5 * c.R) * rw, 'point', [a.x, a.y, a.z], [0, 0, 1], { W: 0.1 + 0.06 * c.R, dust: false, cold: true, ttl: 1.6 }); } } }, // (RUSH: the ripple along the floor and its dent)
      { at: 'bite', name: 'seams', dur: 11, fn: (P, c, u, j) => VeeMove.seamLeg(P, c.b.lead === 'L' ? 1 : 0, 1, 0.75 * c.b.ck * (j < 1 ? 1 : 1 - Ease.inOutSine(j / 10)), j < 1 ? 1 : 0) }, // (the speed going into her: up to her hips, out over 10 f)
      { at: 'bite', name: 'deep watch', dur: 12, fn: (P, c, u, j) => { if (c.deep) return; const hy = P.J.hip.y; if (j > 0 && (c.hp - hy < 0.004 || j >= 8)) { c.deep = j; VeeMove.cue(P, 'brake', 'deep', c); } c.hp = hy; } }, // (deep: the frame her hips stop sinking)
      { at: 'bite', f: 1, name: 'kick', fn: (P, c) => { const b = c.b, I = b.I, D = b.D, a0 = Math.atan2(D[0], D[1]); // (slice 5: its sparks are the star's chips now, at +3)
        const m = I > 0.6 ? 4 : 3; for (let i = 0; i < m; i++) { const s = Math.min(0.14, 0.67 * lerp(0.27 + 0.05 * c.R, 0.12, i / (m - 1)) * lerp(0.6, 1, b.ck)), a = a0 + (i % 2 ? 1 : -1) * crand(0.5, 1.1); // (the bite's soft puff: hard grey shapes, forward and out; gone by bite +26. Fix 1: a third smaller, its top under ~0.25 m: below her ankle)
          const o = 0.18 + 0.7 * s; VeeMove.lobe5(c.at.x + Math.sin(a) * o, c.at.y, c.at.z + Math.cos(a) * o, a, s, 3 + 1.5 * I, Math.round(lerp(25, 19, i / (m - 1))), D, 0.04, 0.2); } } }, // (born out from the planted boot, never over it)
      { at: 'bite', f: 4, name: 'chips', dur: 3, fn: (P, c, u, j) => { if (j !== (c.sh || 4) - 4) return; const b = c.b, I = b.I, t = c.tip, D = b.D, Rx = -D[1], Rz = D[0]; // (the star's shatter on the frame its hold ends: the bite's sparks, thrown low and out from the planted foot)
        for (let i = 0, n = Math.round(lerp(20, 32, c.R) * b.ck * b.hk); i < n; i++) { const an = d2r(crand(15, 100)) * (cchance(0.5) ? 1 : -1), co = Math.cos(an), sn = Math.sin(an), v = crand(3, 6) * (0.7 + 0.5 * I) * (1 + 0.3 * c.R);
          FX.spark(t.x, t.y + 0.01, t.z, (D[0] * co + Rx * sn) * v, crand(0.3, 1.2), (D[1] * co + Rz * sn) * v, { cold: true, color: cpick(['#ffffff', '#fff2c8', '#ffd08a']), life: crand(5, 7) / 60, grav: 7, len: 2.2 * (0.08 + 0.05 * I), width: 0.026, hold: 2, valC: [1, 1, 0.3], exit: 'shrink' }); } } },
      { at: 'deep', name: 'overshoot', fn: (P, c) => { const D = c.b.D, k = 1.6 + 1.2 * c.R; P.clothImpulse = [D[0] * k, 0.6, D[1] * k, 8]; P.vCloth = true; } },
      { at: 'deep', f: 6, name: 'fall back', fn: (P, c) => { const D = c.b.D; P.clothImpulse = [-D[0] * 1.1, -0.8, -D[1] * 1.1, 8]; P.vCloth = true; } },
      { at: 'deep', name: 'residue', fn: (P, c) => { c.rel0 = VeeMove.rf || 0; c.relN = Math.max(6, (c.res || 25) - (c.deep || 1) - 17); } },
      { at: 'plant', name: 'star', fn: (P, c) => { const b = c.b, I = b.I, a = c.pat, N = b.N, B = VeeMove.BRAKE;
        FX.discharge(a.x, a.y, a.z, 6, 0.5 * (0.6 + 0.4 * b.ck), { life: 0.32, width: 0.026, k: 2, rate: 0, segs: 2, r0: 0.08, instant: true });
        for (let i = 0, n = Math.round(lerp(B.burst[0], B.burst[1], I) * (0.8 + 0.7 * I) * b.ck * b.hk); i < n; i++) FX.spark(a.x, a.y + 0.01, a.z, -N[0] * crand(2, 6) + crand(-2, 2), crand(0.8, 3), -N[1] * crand(2, 6) + crand(-2, 2), // (the plant's spray as it was: along the old way)
          { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.12, 0.28), grav: 9, len: 0.06 + 0.04 * I, width: 0.014 });
        const a0 = Math.atan2(-N[0], -N[1]); for (let i = 0; i < 3; i++) { const s = lerp(0.25, 0.12, i / 2) * lerp(0.6, 1, b.ck), h = a0 + (i % 2 ? 1 : -1) * crand(0.7, 1.1); // (its soft puff: hard grey shapes, out either side of the scar it ends)
          FX.toonDust(a.x + Math.sin(h) * 0.15, a.y, a.z + Math.cos(h) * 0.15, 1, { dir: [Math.sin(h), Math.cos(h)], spread: 0.1, speed: 2.6 + 2 * I, up: 0.2, size: [s, s], life: [0.45, 0.55], color: VeeMove.DUST }); } } },
      { at: 'plant', f: 1, name: 'sweep', dur: 3, fn: (P, c, u, j) => { const b = c.b, a = c.pat, H = c.hook, h0 = Math.atan2(b.D[0], b.D[1]), dh = H ? H.dh : wrapAngle(Math.atan2(b.N[0], b.N[1]) - h0), sg = Math.sign(dh) || 1;
        for (const i of j < 2 ? [j] : [2, 3]) { const h = h0 + dh * (i + 1) / 4, s = lerp(0.24, 0.13, i / 3) * lerp(0.6, 1, b.ck), tx = Math.sin(h + sg * Math.PI / 2), tz = Math.cos(h + sg * Math.PI / 2); // (a crescent laid round the pivot foot, a shape a frame)
          FX.toonDust(a.x + Math.sin(h) * 0.45, a.y, a.z + Math.cos(h) * 0.45, 1, { dir: [tx, tz], spread: 0.08, speed: 1.3, up: 0.1, size: [s, s], life: [0.42, 0.5], color: VeeMove.DUST });
          if (H) { let x = H.x, z = H.z; for (let q = 1; q <= 4; q++) { const hh = H.h0 + H.dh * (q - 0.5) / 4, dx = Math.sin(hh), dz = Math.cos(hh), l = 0.16 + 0.06 * H.I; // (the hook, as it was drawn at the weld, a piece a frame)
            if (q === i + 1) { if (typeof Impact !== 'undefined') Impact.hit(H.E, 'line', [x, H.y, z], [dx, 0, dz], { W: H.W * (1 - 0.08 * q), L: l, dust: false, cold: true }); const sl = VeeMove.hotScar([x, H.y, z], [dx, 0, dz], l, H.W * (1 - 0.08 * q), 0.3 * H.I); if (b.scarL) b.scarL.push(sl); }
            x += dx * l; z += dz * l; } } } } },
      { at: 'plant', f: 2, name: 'whip', fn: (P, c) => { const N = c.b.N, k = lerp(VeeMove.BRAKE.hair[0], VeeMove.BRAKE.hair[1], c.b.I) * c.b.v0 * 0.6; P.clothImpulse = [N[0] * k, 0, N[1] * k, 6]; P.vCloth = true; } }, // (the hair and hems whipped round, behind the body)
      { at: 'launch', name: 'cracks', fn: (P, c) => { const a = c.lat, N = c.b.N; FX.discharge(a.x, a.y, a.z, 2, 0.38, { dir: [-N[0], -N[1]], spread: 1.3, life: 0.26, width: 0.024, k: 2, rate: 0, segs: 2, r0: 0.05, instant: true }); VeeMove.seamFlash(P, 0.035); } },
      { at: 'launch', name: 'streak', dur: 7, fn: (P, c, u, j) => { const J = P.J, pts = [J.knR, J.knL, J.ftR, J.ftL].map((a, i) => [a.x, a.y + (i < 2 ? -0.1 : 0.12), a.z]), q = c.sq; c.sq = pts; if (!q || j === 0) return; const w = 1 - (j - 1) / 6;
        for (let i = 0; i < 4; i++) { const a = q[i], e = pts[i]; if (Math.hypot(e[0] - a[0], e[2] - a[2]) < 0.02) continue; const l = FX.slashLine(a[0], a[1], a[2], e[0], e[1], e[2], { color: '#ffffff', width: 0.014 * (0.3 + 0.7 * w), life: 0.1, instant: true }); l.glow = 2 * w; } } },
      { at: 'launch', f: 1, name: 'kick', fn: (P, c) => { const b = c.b, I = b.I, a = c.lat, N = b.N, a0 = Math.atan2(-N[0], -N[1]);
        for (let i = 0, n = Math.round((4 + 16 * I) * b.ck * b.hk); i < n; i++) FX.spark(a.x, a.y + 0.01, a.z, -N[0] * crand(2, 6) + crand(-2.5, 2.5), crand(0.6, 2.6), -N[1] * crand(2, 6) + crand(-2.5, 2.5), // (the launch's sparks, as they were)
          { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.1, 0.24), grav: 9, len: 0.05 + 0.04 * I, width: 0.013 });
        for (let i = 0; i < 3; i++) { const s = lerp(0.23, 0.11, i / 2) * lerp(0.6, 1, b.ck), h = a0 + (i ? (i % 2 ? 1 : -1) * crand(0.35, 0.7) : crand(-0.15, 0.15)); // (its soft puff: hard grey shapes back off the new way)
          FX.toonDust(a.x, a.y, a.z, 1, { dir: [Math.sin(h), Math.cos(h)], spread: 0.1, speed: 2.5 + 3 * I, up: 0.2, size: [s, s], life: [0.4, 0.5], color: VeeMove.DUST }); } } },
      { at: 'launch', name: 'residue', fn: (P, c) => { c.rel0 = VeeMove.rf || 0; c.relN = 12; } },
    ],
    // the ground dash (spammed: lean; Neon's set): contact: the floor's star, the key light, the skid line, the cloth thrown back; +1..+8 the
    // seam streak (dash()) and a light eye trail; +2 the kick; end: a small scuff, the seams draining down. The dash camera untouched
    dash: [
      { at: 'contact', name: 'seams on', fn: (P) => VeeMove.seamFlash(P, 0.17) },
      { at: 'contact', name: 'star', fn: (P, c) => { FX.discharge(c.fx, c.gy, c.fz, 7, 1.25, { dir: [-c.dx, -c.dz], spread: 2.4, life: 0.42, width: 0.034, k: 2.2, rate: 0.014, segs: 4, instant: true }); FX.discharge(c.fx, c.gy, c.fz, 3, 0.45, { life: 0.3, width: 0.026, k: 1.8, rate: 0.01, instant: true }); } },
      { at: 'contact', name: 'key light', dur: 2, fn: (P, c, u, k) => FX.keyLight(c.fx, c.gy + 0.2, c.fz, k ? 0.55 : 0.9, '#ffffff') },
      { at: 'contact', name: 'cloth', dur: 4, fn: (P, c) => { P.clothImpulse = [-c.dx * 2.2, 0, -c.dz * 2.2, 40]; P.vCloth = true; } }, // (a fixed 4-frame push, then gone in ~3: Neon)
      { at: 'contact', name: 'skid', dur: 5, fn: (P, c, u, k) => { // a crisp pale line from the push foot along the first ~1.3 m of her way, drawn as she goes, cooling
        const L = 1.3 * Ease.outCubic((k + 1) / 5), x = c.fx + c.dx * L, z = c.fz + c.dz * L, dx = x - c.sx, dz = z - c.sz, l = Math.hypot(dx, dz); if (l < 0.02) return;
        const h = FX.slashLine(c.sx, c.gy + 0.02, c.sz, x, c.gy + 0.02, z, { color: '#ffffff', width: 0.022, life: 0.32, cold: true, instant: true }); h.glow = 1.4; c.sx = x; c.sz = z; } }, // (light only, white cooling to pale and gone: the scar under it read as a dark rod, d2)
      { at: 'contact', f: 1, name: 'eye trail', dur: 10, fn: (P, c, u) => { P.vEyeTrail = 0.5 * (1 - u) ** 2; } },
      { at: 'contact', name: 'afterimages', dur: 24, fn: (P, c, u, k) => VeeMove.dashGhosts(P, c, k) }, // (trail: back 2026-12-07 as at bd9e6982^, movement.js stateDash's, every 0.022 s of the dash)
      { at: 'contact', f: 2, name: 'kick', fn: (P, c) => { FX.toonDust(c.fx - c.dx * 0.55, c.gy, c.fz - c.dz * 0.55, 3, { dir: [-c.dx, -c.dz], spread: 0.3, speed: 6, up: 0.25, size: [0.05, 0.09], life: [0.14, 0.2], color: '#8e9298' }); // (neutral grey, small, thrown clear of the star along the push, d2)
        FX.chips(c.fx, c.gy, c.fz, { cold: true, dir: [-c.dx, 0.3, -c.dz], n: 7, speed: [5, 10], spread: 0.4, size: [0.014, 0.035], hot: 0, streak: 0.4 }); } },
      { at: 'end', name: 'scuff', fn: (P, c) => { const f = P.J.ftR.y < P.J.ftL.y ? P.J.ftR : P.J.ftL, gy = World.groundAt(f.x, f.z, P.y + 0.3); if (!P.onGround) return;
        FX.toonDust(f.x, gy, f.z, 3, { dir: [c.dx, c.dz], spread: 0.5, speed: 1.6, up: 0.1, size: [0.07, 0.1], life: [0.16, 0.2], color: '#8e9298' }); } }, // (one small hard grey scuff at the plant foot, every variant, d2)
      { at: 'end', name: 'seams drain', fn: (P) => { P.vEyeTrail = 0; VeeMove.seamDrain(P, 0.85, 8); } },
    ],
    // the air dash (no floor: no dust of any kind). Contact: the pressure disc across the dash axis at her body with the air bent inside it
    // (the primary: it reads from every side), the key light on her, one needle from the port between her shoulder blades, back along the
    // dash; seams on, the cloth thrown back, the eye trail; end: the seams drain down
    airDash: [
      { at: 'contact', name: 'seams on', fn: (P) => VeeMove.seamFlash(P, 0.17) },
      { at: 'contact', name: 'disc', fn: (P, c) => VeeMove.disc(P, c, 1.1, 0.12, true) },
      { at: 'contact', f: 1, name: 'disc 2', fn: (P, c) => VeeMove.disc(P, c, 0.65, 0.1, false) }, // (a second, smaller, where she is a frame on: two rings she has passed through, depth along the line from behind)
      { at: 'contact', name: 'rim flash', dur: 3, fn: (P, c, u, k) => { P.vRimFlash = [1, 0.55, 0][k]; } }, // (her whole rim white for 2 frames: movement.js renderMove)
      { at: 'contact', name: 'key light', dur: 2, fn: (P, c, u, k) => FX.keyLight(P.x, P.y + 1.1, P.z, k ? 0.5 : 0.85, '#ffffff') },
      { at: 'contact', name: 'needle', dur: 5, fn: (P, c, u, k) => VeeMove.needle(P, VeeMove.backPort(P, c.port || (c.port = [0, 0, 0])), [-c.dx, 0, -c.dz], 0.95, k, 5) },
      { at: 'contact', name: 'cloth', dur: 3, fn: (P, c) => { P.clothImpulse = [-c.dx * 3.6, -0.6, -c.dz * 3.6, 30]; P.vCloth = true; } }, // (sharper than the ground dash's: the kick off nothing, d2)
      { at: 'contact', f: 1, name: 'eye trail', dur: 10, fn: (P, c, u) => { P.vEyeTrail = 0.6 * (1 - u) ** 2; } },
      { at: 'contact', name: 'afterimages', dur: 24, fn: (P, c, u, k) => VeeMove.dashGhosts(P, c, k) }, // (trail: back 2026-12-07 as at bd9e6982^, movement.js stateDash's, every 0.022 s of the dash)
      { at: 'end', name: 'seams drain', fn: (P) => { P.vEyeTrail = 0; VeeMove.seamDrain(P, 0.7, 8); } },
      { at: 'end', name: 'overshoot', fn: (P, c) => { P.clothImpulse = [c.dx * 2.4, 0, c.dz * 2.4, 9]; P.vCloth = true; } }, // (the hair and hems swing on past her as the dash lets go)
    ],
    // the charged jump's beats (the wind-up between them is continuous: coilGround); the release: the light and the dark on the real clock
    // (with the sound, through the freeze), what was held thrown on the game clock as the freeze lets go
    cjump: [
      { at: 'stage', name: 'stage', fn: (P, c) => { const q = VeeMove.CHG_ST[c.st]; FX.sagP = Math.max(FX.sagP, 0.4 * q); VeeMove.slivers(c.L, P, 3); VeeMove.dent(P, (0.4 + 0.25 * c.st) * q, (0.08 + 0.025 * c.st) * q); } }, // (q: the stage's step on the charge's curve, 2026-12-09)
      { at: 'full', name: 'lock', fn: (P, c) => { FX.sagP = Math.max(FX.sagP, 0.8); c.L.flare = 0.9; c.L.slHold = 4 / 60; VeeMove.dent(P, 1.8, 0.22); } },
      { at: 'tier', name: 'tier', fn: (P, c) => { FX.sagP = Math.max(FX.sagP, 0.6); VeeMove.slivers(c.L, P, 3); VeeMove.dent(P, 1.8 + 0.6 * c.tier, 0.24 + 0.03 * c.tier); } },
      // the impact frame (a tier reached): the renderer's own (webgpu/fx.js FX.impactFrame: no ink card, a lift of light, the lens pulled in,
      // the colours split, a star), its star cut to 2 frames: at its own ~0.2 s it sat white over her boots to +11 and buried the release (d2).
      // Under the same settings and budget (Ink frames off: nothing; the flash only within flashOK and the Flashes setting)
      { at: 'release', name: 'ink frame', clock: 'real', fn: (P, c) => { if (c.dk > 0) FX.darkHold(c.dk); if (c.tier < 1 || !Settings.get('inkFrames')) return;
        if (FX.flashOK()) FX.screenFlash(0.11, '#ffffff'); FX.zoomBlur(P.x, c.gy + 0.4, P.z, 0.33); FX.chroma = Math.max(FX.chroma, 0.84); FX.star(P.x, c.gy + 0.4, P.z, 0.9, { color: '#ffffff', life: 2 / 60 }); } },
      { at: 'release', name: 'seams drain', fn: (P) => { P.vPull = null; VeeMove.seamDrain(P, 1, 8); } },
      { at: 'release', name: 'scorch', fn: (P, c) => { if (typeof Impact !== 'undefined') Impact.hit(2 + 5 * c.s, 'point', [c.x, c.gy, c.z], [0, 0, 1], { W: 0.16 + 0.2 * c.s, dust: false, cold: true, ttl: 3.5 }); } }, // (her scorch: a shallow cool grey dent, gone in ~3.5 s)
      // the light through the whole web, sized by the charge reached (s: a stage's hold a small web, full the whole): white-hot for 2 frames
      // (the primary), then down to a mid glow so what is thrown at +3..+5 reads over it; drawn from a hand off her boots so her legs stay clear
      { at: 'release', f: 1, clock: 'real', name: 'light through the cracks', fn: (P, c) => { const n0 = FX.list.length; FX.real(() => { const I = c.I, s = c.s;
        for (const f of c.boots) FX.discharge(f[0], c.gy, f[1], Math.round((6 + 2 * I) * (0.5 + 0.5 * s)), (2.2 + 0.6 * I) * s, { life: 0.5, width: 0.04, k: 2.2, rate: 0.014, segs: 4, r0: 0.28, instant: true });
        P.groundCracks(P.x, c.gy, P.z, Math.round((6 + 4 * I) * (0.5 + 0.5 * s)), (1.2 + 0.8 * I) * s, { cold: true, color: '#d8ccbc', width: 0.03, life: 2.4, instant: true });
        if (s > 0.6) P.groundCracks(P.x, c.gy, P.z, 8, (2.2 + 0.6 * I) * 1.15 * s, { cold: true, color: '#d8ccbc', width: 0.034, life: 2.4, instant: true }); });
        const add = FX.list.slice(n0); c.web = add.filter((q) => q.glow); c.cracks = add.filter((q) => q.slash && !q.glow).concat(c.L && c.L.web || []); } },
      { at: 'release', f: 3, clock: 'real', name: 'web cools', dur: 3, fn: (P, c, u, k) => { if (c.web) for (const q of c.web) q.glow *= [0.55, 0.6, 0.75][k]; if (c.cracks) for (const q of c.cracks) q.life *= 0.8; } }, // (the light 2.2 -> ~0.55 and the cracks half-cooled over 3 frames: eased, never a pop; what is thrown reads over them)
      { at: 'release', f: 1, clock: 'real', name: 'key light', dur: 3, fn: (P, c, u, k) => FX.keyLight(c.x, c.gy + 0.15, c.z, [0.9, 0.5, 0.25][k] * (0.4 + 0.6 * c.s), '#ffffff') },
      { at: 'release', f: 2, clock: 'real', name: 'front', fn: (P, c) => FX.ripple(c.x, c.gy + 0.05, c.z, { r0: 0.4, r1: 1.5 + 3.5 * c.s, life: (5 + 5 * c.s) / 60, a: 0.35 + 0.25 * c.s }) },
      { at: 'release', f: 1, name: 'thrown', fn: (P, c) => { // the freeze lets go: what the coil held goes out, the hanging pebbles and the slivers first, biggest
        for (const q of FX.list) if (q.shard && Math.hypot(q.x - c.x, q.z - c.z) < 1.4 && q.y - c.gy < 0.9) { const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz) || 1, v = crand(3, 6); q.vx = dx / d * v; q.vz = dz / d * v; q.vy = crand(2, 4); q.grav = 22; }
        P.clothImpulse = [0, -(1.5 + 3.5 * c.s), 0, 10]; P.vCloth = true; } },
      { at: 'release', f: 1, name: 'slivers out', dur: 9, fn: (P, c, u) => VeeMove.sliversOut(c.L, P, c, u) },
      { at: 'release', f: 1, name: 'eye trail', dur: 12, fn: (P, c, u) => { const k = 0.3 + 0.7 * c.s; P.vEyeTrail = 0.5 * k * (1 - u) ** 2; P.vEyeGlow = 0.4 * k * (1 - u); } },
      { at: 'release', f: 2, name: 'chunks', fn: (P, c) => { VeeMove.landFx(P, { I: c.I, hard: false, quiet: true, rel: true }); const I = c.I;
        for (let i = 0, n = Math.round((6 + 8 * I) * (0.35 + 0.65 * c.s)); i < n; i++) { const a = rand(0, TAU), r = crand(1.5, 4); FX.shard(P.x + Math.sin(a) * 0.2, c.gy + 0.05, P.z + Math.cos(a) * 0.2, Math.sin(a) * r, crand(4, 8), Math.cos(a) * r, { size: crand(0.04, 0.1), color: cpick(['#25222a', '#3a3640', '#5c5a62']), life: crand(0.7, 1.2), grav: 22 }); } } },
      { at: 'release', f: 3, name: 'chips and ring', fn: (P, c) => { const I = c.I; FX.toonDust(c.x, c.gy, c.z, Math.max(1, Math.round(7 * c.s)), { spread: 0, speed: (3 + 2 * I) * (0.5 + 0.5 * c.s), up: 0.5, size: [0.1, 0.18], life: [0.35, 0.55], color: '#8e9298' });
        if (Settings.get('motionFx') > 0) for (let i = 0, n = Math.round(16 * c.s); i < n; i++) { const a = i / n * TAU + crand(-0.1, 0.1); FX.chips(c.x + Math.sin(a) * 0.4, c.gy, c.z + Math.cos(a) * 0.4, { cold: true, dir: [Math.sin(a), 0.22, Math.cos(a)], n: 1, speed: [6 * (0.5 + 0.5 * c.s), 12 * (0.5 + 0.5 * c.s)], spread: 0.15, size: [0.015, 0.04], hot: 0, streak: 0.5 }); } } },
    ],
    // the sprint charge's beats (the wind-up between them: rushCoil). start: rushHum's start; full: rushLevel (the lock); burn: each rushBurn
    // past full. Each beat: the dark a notch down, the air pinched in, a few slivers, the hair and hems tugged back, the seams pulsed
    rcharge: [
      { at: 'start', name: 'beat 1', fn: (P, c) => { c.L.dkT = 0.1; FX.sagP = Math.max(FX.sagP, 0.3); VeeMove.rushSlivers(c.L, 2); P.clothImpulse = [-Math.sin(P.yaw) * 1.2, -0.8, -Math.cos(P.yaw) * 1.2, 8]; P.vCloth = true; } },
      { at: 'full', name: 'lock', fn: (P, c) => { c.L.dkT = 0.18; c.L.full = true; FX.sagP = Math.max(FX.sagP, 0.7); c.L.flare = 0.9; c.L.slHold = 4 / 60; VeeMove.rushSlivers(c.L, 3); VeeMove.seamFlash(P, 0.035);
        P.clothImpulse = [-Math.sin(P.yaw) * 2, -1.5, -Math.cos(P.yaw) * 2, 10]; P.vCloth = true; } },
      { at: 'burn', name: 'burn', fn: (P, c) => { c.L.dkT = 0.26; FX.sagP = Math.max(FX.sagP, 0.55); c.L.flare = Math.max(c.L.flare, 0.6); VeeMove.rushSlivers(c.L, 3); const S = P.seam; if (S) S.pulse = 1;
        P.clothImpulse = [-Math.sin(P.yaw) * 1.6, -1.2, -Math.cos(P.yaw) * 1.6, 8]; P.vCloth = true; } },
      { at: 'drop', name: 'slivers out', dur: 9, fn: (P, c) => { const sp = Math.hypot(P.vx, P.vz); VeeMove.rushSliverTick(P, c.L, World.groundAt(P.x, P.z, P.y + 0.3), sp > 0.5 ? P.vx / sp : Math.sin(P.yaw), sp > 0.5 ? P.vz / sp : Math.cos(P.yaw), 1 / 60, 3); } },
    ],
    // the ultra sprint's launch, in the charged jump release's order: frame 0 the ink frame (full only) and the seams draining; frame 1 the light
    // through the launch web, whole at once, white for 2 frames then cooling, the key light on her; frame 2 the front running out behind her (all
    // on the real clock, through the 0.07 s freeze); as it lets go the dust wall, the chips and the cloth's whip; left: the cooling web, a cold dent
    ulaunch: [
      { at: 'release', name: 'ink frame', clock: 'real', fn: (P, c) => { if (c.dk > 0) FX.darkHold(c.dk); if (!c.full || !Settings.get('inkFrames')) return;
        if (FX.flashOK()) FX.screenFlash(0.11, '#ffffff'); FX.chroma = Math.max(FX.chroma, 0.84); FX.star(P.x, c.gy + 0.4, P.z, 0.9, { color: '#ffffff', life: 2 / 60 }); } },
      { at: 'release', name: 'seams drain', fn: (P) => { P.vPull = null; P.vEyeGlow = 0; if (P.seam) { P.seam.dump = 0.1; P.seam.dumpR = 13; P.seam.flashT = 0.03; } } }, // (the stored Weight run down her legs into the floor in ~0.1 s)
      { at: 'release', name: 'dent', fn: (P, c) => { if (typeof Impact !== 'undefined') Impact.hit(2 + 4 * c.s, 'point', [c.x, c.gy, c.z], [0, 0, 1], { W: 0.16 + 0.16 * c.s, dust: false, cold: true, ttl: 3.5 }); } },
      { at: 'release', f: 1, clock: 'real', name: 'light through the cracks', fn: (P, c) => { const n0 = FX.list.length; FX.real(() => {
        P.groundCracks(c.x, c.gy, c.z, 4 + Math.round((1.4 + c.c) * 3), 1.4 + c.c, { cold: true, color: '#d8ccbc', width: 0.03, life: 2.4, instant: true });
        for (const f of c.boots) FX.discharge(f[0], c.gy, f[1], Math.round((6 + 2 * c.c) * (0.5 + 0.5 * c.s)), (2.1 + 0.9 * c.c) * c.s, { life: 0.55, width: 0.045, k: 2.4, rate: 0.016, segs: 4, r0: 0.25, instant: true }); });
        const add = FX.list.slice(n0); c.web = add.filter((q) => q.glow); c.cracks = add.filter((q) => q.slash && !q.glow); } },
      { at: 'release', f: 3, clock: 'real', name: 'web cools', dur: 3, fn: (P, c, u, k) => { if (c.web) for (const q of c.web) q.glow *= [0.55, 0.6, 0.75][k]; if (c.cracks) for (const q of c.cracks) q.life *= 0.85; } },
      { at: 'release', f: 1, clock: 'real', name: 'key light', dur: 3, fn: (P, c, u, k) => FX.keyLight(P.x, c.gy + 0.6, P.z, [0.9, 0.5, 0.25][k] * (0.4 + 0.6 * c.s), '#ffffff') },
      { at: 'release', f: 2, clock: 'real', name: 'front', fn: (P, c) => FX.ripple(c.x - c.F0 * 0.6, c.gy + 0.05, c.z - c.F2 * 0.6, { r0: 0.4, r1: 1.5 + 3 * c.s, life: (5 + 5 * c.s) / 60, a: 0.35 + 0.25 * c.s }) },
      { at: 'release', f: 2, name: 'thrown', fn: (P, c) => { // (f 2 on the game clock: the first frame after the freeze)
        FX.toonDust(c.x - c.F0 * 0.5, c.gy, c.z - c.F2 * 0.5, Math.round(3 + 3 * c.s), { dir: [-c.F0, -c.F2], spread: 0.45, speed: 7.5, up: 0.45, size: [0.12, 0.22], life: [0.35, 0.55], color: '#8e9298' }); // (the dust wall: hard grey shapes thrown back, the light showing between them)
        FX.chips(c.x, c.gy, c.z, { cold: true, dir: [-c.F0, 0.35, -c.F2], n: Math.round(6 + 6 * c.s), speed: [6, 14], spread: 0.6, size: [0.016, 0.05], hot: 0, streak: 0.5 });
        if (Settings.get('motionFx') > 0) FX.chips(c.x, c.gy, c.z, { cold: true, dir: [-c.F0, 0.5, -c.F2], n: 6, speed: [4, 9], size: [0.015, 0.045] });
        P.clothImpulse = [-c.F0 * 4.5, 0.5, -c.F2 * 4.5, 24]; P.vCloth = true; } },
      { at: 'release', f: 2, name: 'slivers out', dur: 6, fn: (P, c) => { if (c.L && c.L.sl && c.L.sl.length) VeeMove.rushSliverTick(P, c.L, c.gy, c.F0, c.F2, 1 / 60, 6); } },
    ],
  },
  // the dent under her coil: a shallow cold pock in the slab, a step deeper on each beat (the marks stack), gone with the scorch
  dent(P, E, W) { if (typeof Impact === 'undefined') return; const gy = World.groundAt(P.x, P.z, P.y + 0.3); Impact.hit(E, 'point', [P.x, gy, P.z], [0, 0, 1], { W, dust: false, cold: true, ttl: 4 }); },
  // the coil's slivers: hard-edged grey dust 0.3-0.6 m long sliding IN along the cracks to her boots, a few at a time (n: born now)
  slivers(L, P, n) { if (!L) return; const sl = L.sl || (L.sl = []), R = (0.35 + 0.28 * Math.max(2, L.stage || 0)) * 0.95 + 0.3;
    for (let i = 0; i < n && sl.length < 9; i++) { const a = crand(0, TAU), r = R * crand(0.85, 1.1); sl.push({ a, r, len: crand(0.3, 0.6), v: r / crand(0.5, 0.75) }); } },
  sliverTick(L, P, x, gy, z, dt, k = 1) { const sl = L.sl; if (!sl) return; const kw = lerp(0.4, 1, k); /* (k: the charge's curve, 2026-12-09: thin and dim on a short hold) */ const hold = (L.slHold || 0) > 0; if (hold) L.slHold -= dt;
    for (let i = sl.length - 1; i >= 0; i--) { const q = sl[i]; if (!hold) { q.r -= q.v * dt; if (q.r <= 0.14) { q.len -= q.v * dt; q.r = 0.14; } } if (q.len <= 0.04) { sl.splice(i, 1); continue; }
      const sa = Math.sin(q.a), ca = Math.cos(q.a), h = FX.slashLine(x + sa * q.r, gy + 0.018, z + ca * q.r, x + sa * (q.r + q.len), gy + 0.018, z + ca * (q.r + q.len), { color: '#ffffff', width: 0.06 * kw, life: 0.02, instant: true, cold: true }); h.glow = 0.9 * kw; } }, // (paler and wider than a crack, d2)
  sliversOut(L, P, c, u) { const sl = L && L.sl; if (!sl) return; const k = 1 - u, ks = 0.4 + 0.6 * (c.s ?? 1); // (ks: the charge reached)
    for (const q of sl) { q.r += (2 + 10 * k) / 60; const sa = Math.sin(q.a), ca = Math.cos(q.a); if (k > 0.05) { const h = FX.slashLine(c.x + sa * q.r, c.gy + 0.018, c.z + ca * q.r, c.x + sa * (q.r + q.len * k), c.gy + 0.018, c.z + ca * (q.r + q.len * k), { color: '#ffffff', width: 0.06 * (0.4 + 0.6 * k) * ks, life: 0.02, instant: true, cold: true }); h.glow = 0.9 * k * ks; } }
    if (u >= 1) sl.length = 0; },
  dash(P, p, m) {
    m.dashSeenT = P.time; // (a dash's last frame: the sprint's catch out of it, driveLive)
    const u = clamp01(P.stateT / 0.05), w = Ease.outCubic(u);
    if (!m.dashIn) { m.dashIn = true; m.seamPrev = null; m.dashAir = !P.onGround; if (P === Player && P.J) { m.dashCtx = this.dashCtx(P); this.cue(P, m.dashAir ? 'airDash' : 'dash', 'contact', m.dashCtx); } else this.seamFlash(P, 0.045); }
    // (the lit seams' light left behind for the dash's first ~8 frames, eased out over the last 3 (d2: it chopped off at +9); the air dash's too,
    // along its line (2026-12-07, the hub: its trail))
    this.seamStreak(P, m, P.stateT < 0.155 && (P.onGround || (P === Player && m.dashAir)), 1 - sstep(0.1, 0.155, P.stateT));
    if (P.backstep) this.mixPose(p, { hy: -0.12, hz: 0.04, lean: -d2r(18), yaw: -d2r(14), cYaw: d2r(14), hdP: d2r(12), fRx: 0.12, fRz: 0.26, fRy: 0.05, fLx: -0.13, fLz: -0.1, fLy: 0.06, tR: -0.2, tL: 0.4, rR: 0.36, aR: d2r(40), yR: -0.32, rL: 0.34, aL: -d2r(40), yL: -0.3, grip: 0 }, w);
    else {
      this.mixPose(p, {
        hy: -0.11, hz: 0.08, lean: d2r(40), roll: -d2r(4), yaw: d2r(10), cYaw: -d2r(8), hdP: -d2r(16),
        fRx: 0.11, fRz: 0.36, fRy: 0.28, tR: 0.12, kR: d2r(6), // the front thigh up, level
        fLx: -0.1, fLz: -0.56, fLy: 0.11, tL: 0.8, // the back leg straight behind, the toes pointed
        rR: 0.38, aR: d2r(148), yR: -0.27, eR: d2r(14), // the sword arm thrown back and high
        rL: 0.24, aL: -d2r(14), yL: -0.22, eL: 0, grip: 0, // the free arm forward, bent
      }, w);
      if (P.vGrip === VG.REV) this.mixPose(p, { bY: d2r(162), bP: d2r(30), bR: d2r(90) }, w);
      else if (P.vGrip === VG.FWD) this.mixPose(p, { bY: d2r(178), bP: d2r(36) }, w);
      else { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, w * 0.6); }
    }
  },

  // the dive, the coil (2026-10-10, the user: "she's still too much "standing" for a dive ... I expected it to be more a crouch down preparing to
  // impale the earth"; the coil the pass's pick of three, live 2026-10-17, the stoop and the kneel gone with the row): curled over the blade,
  // the knees tucked to her chest, both hands on the hilt at her chest, the point straight down under her. No squash anywhere (§7)
  dive(P, p, m, v) {
    const k = clamp01(-P.vy / 40), sh = Math.sin(P.time * 47) * 0.012 * k;
    const coil = { hy: 0.06 + 0.025 * k, lean: d2r(34 + 7 * k), roll: -d2r(5), yaw: -d2r(10), cYaw: d2r(10), hdP: d2r(18), hdY: 0, rR: 0.2, aR: 0, yR: -0.24 + sh, bY: 0, bP: d2r(-88), bR: 0, grip: 1,
      fRx: 0.16, fRz: 0.2, fRy: 0.48 + 0.04 * k, tR: 0.45, fLx: -0.17, fLz: -0.12, fLy: 0.3 + 0.04 * k, tL: 0.85, kR: d2r(20), kL: -d2r(20) };
    this.mixPose(p, coil, Ease.outCubic(clamp01(P.stateT / 0.1)));
  },

  // ── the charge's load (rounds 7-8, 2026-12-08/09; shipped 2026-12-10, the director: "for charge load I am a huge fan of the braced pose,
  // it's great"; of round 7's bodies "the best one by far is Catapult"). The charge must look like a body storing an inhuman amount of force
  // that grows as Weight is poured in: a ratchet on the charge's own stages and on every Weight tier (2-3 frames punched down and back, 1-2
  // of rebound, then a taut creep; on full and on each tier a 3-frame over-compress held 1 frame), each tier lower, wider and more wound
  // with diminishing steps and a floor on the hips. The head and gaze locked on the line, no tremor; the tremor small and fast on the
  // shoulders, knees and hands; the planted toes still. Catapult's body: no hand down, a wide staggered base, the hips over the rear heel,
  // the chest counter-twisted against the pelvis; Braced arms (clArms): the right hand planted on the front thigh, the left on the saya.
  // (The old shipped coil / blocks pose, round 7's Coil and Pounce and round 8's Iai-ready and Counterweight arms: git 5e12579c.)
  // (E: just pressed, F: full, W: Weight tier 3; past it on toward W + 29% of the F-W step at most)
  CL: {
    jump: { E: { hy: -0.3, hz: -0.06, lean: 24, cLean: -5, yaw: -12, cYaw: 16, roll: -2, fRx: 0.22, fRz: 0.34, fLx: -0.2, fLz: -0.56, tR: 0.05, tL: 0.65, fRa: 10, fLa: -14, kR: 16, kL: -18 },
      F: { hy: -0.48, hz: -0.13, lean: 50, cLean: -8, yaw: -14, cYaw: 22, kR: 22, kL: -24, tL: 0.85 },
      W: { hy: -0.57, hz: -0.17, lean: 62, cLean: -10, yaw: -16, cYaw: 30, kR: 28, kL: -30, tR: 0.22, tL: 0.98 } },
    rush: { E: { hy: -0.3, hz: -0.06, lean: 30, cLean: -5, yaw: -12, cYaw: 16, roll: -2, fRx: 0.2, fRz: 0.3, fLx: -0.18, fLz: -0.48, tR: 0.1, tL: 0.75, fRa: 10, fLa: -14, kR: 14, kL: -16 },
      F: { hy: -0.47, hz: -0.13, lean: 46, cLean: -9, yaw: -14, cYaw: 22, kR: 20, kL: -22, tL: 0.9 },
      W: { hy: -0.57, hz: -0.18, lean: 62, cLean: -12, yaw: -16, cYaw: 30, kR: 28, kL: -30, tR: 0.28, tL: 0.98 } },
    hyMin: -0.62, // (the floor on the hips, any tier)
    toe: 0.212,
  },
  // a tier's place past full: 1 at tier 3, diminishing, never past 1.29
  clTierK(n) { return n <= 0 ? 0 : (1 - Math.pow(0.62, n)) / (1 - Math.pow(0.62, 3)); },
  // the ratchet's shape on one notch (f: frames since it): 0 -> 1 of the step, with the punch, the rebound and the creep
  clStep(f, big) {
    if (big) { if (f < 3) return 1.3 * f / 3; if (f < 4) return 1.3; if (f < 6) return 1.3 - 0.5 * (f - 4) / 2; if (f < 24) return 0.8 + 0.2 * Ease.inOutSine((f - 6) / 18); return 1; }
    if (f < 3) return Ease.outQuad(f / 3); if (f < 5) return 1 - 0.25 * (f - 3) / 2; if (f < 23) return 0.75 + 0.25 * Ease.inOutSine((f - 5) / 18); return 1;
  },
  // the load shown: R holds the notch in flight ({a, b, t0, big}); target: the stage's (or tier's) load; creep: a slow taut sink on top
  clLoad(R, target, big, t) {
    const f = (t - R.t0) * 60, cur = R.a + (R.b - R.a) * this.clStep(f, R.big) + R.cr * Math.min(1, (t - R.t0) / 1.2);
    if (target !== R.b) { R.a = cur; R.b = target; R.t0 = t; R.big = big; R.cr = 0.035; R.n = (R.n || 0) + 1; R.nAt = t; return R.a; }
    return cur;
  },
  // the pose at load lam (0 just pressed, 1 full, 1 + clTierK(tier) past it)
  clPose(move, lam, out) {
    const T = this.CL[move], b = clamp01(lam), q = Math.max(0, lam - 1), E = T.E, F = T.F, W = T.W;
    for (const k in E) { const e = E[k], f = F[k] ?? e, w = W[k] ?? f, v = e + (f - e) * b + (w - f) * q; out[k] = CL_LIN.has(k) ? v : d2r(v); }
    out.hy = Math.max(this.CL.hyMin, out.hy); out.hdY = out.yaw + out.cYaw; // (the face back on the line over the hips' and chest's turn: the head's turn is the other way round, rig.js dirIn)
    // a heel lifting rolls the boot about its toe (dress.js boot: pitched about the foot's point, then set down on its lowest tread): the
    // foot's point carried on and up so the planted toe stays where it was set and the shin still meets the boot (toe: the toe's reach, m)
    const L = this.CL.toe;
    for (const k of ['R', 'L']) { const t0 = Math.max(0, E['t' + k]), t = Math.max(0, out['t' + k]), d = L * (Math.cos(t0) - Math.cos(t)), fa = out['f' + k + 'a'] || 0;
      const hx = Math.sin(fa) + (k === 'R' ? 0.12 : -0.12), hz = Math.cos(fa), hl = Math.hypot(hx, hz); // (along the boot's own heading, its toe-out too: dress.js boot)
      out['f' + k + 'x'] += d * hx / hl; out['f' + k + 'z'] += d * hz / hl; out['f' + k + 'y'] = L * Math.sin(t); }
    // the head: upright over the lean, the chin a touch down, the gaze up the line (jump: up and ahead; sprint: down the runway)
    // the head: the rig points it from the neck between the chest's line and level ahead by hdP, and the face takes 0.6 of it (rig.js
    // solveRig): -30° keeps the head carried up over the neck as she folds and the eyes ~18° up the jump's line; -10° for the sprint, the
    // head out ahead of the neck and the eyes level down the runway
    out.hdP = -d2r(move === 'jump' ? 30 : 10);
    return out;
  },
  // the tremor: value noise, rate and size up with the load (shoulders, knees, hands, m / rad); never the head or the pelvis
  clTremor(p, t, lam) {
    const A = sstep(0.35, 1, lam) * (1 + 0.35 * Math.max(0, lam - 1)), f = 18 + 8 * clamp01(lam - 1); if (A <= 0) return;
    const n = (s) => 0.62 * vnz(t, f, s) + 0.38 * vnz(t, f * 1.45, s + 7);
    p.sR = (p.sR || 0) + 0.0022 * A * n(11); p.sL = (p.sL || 0) + 0.0022 * A * n(12);
    p.kR += d2r(0.55) * A * n(13); p.kL += d2r(0.55) * A * n(14);
    p.yR += 0.0022 * A * n(15); p.rR += 0.0016 * A * n(16); p.yL += 0.0022 * A * n(17); p.rL += 0.0016 * A * n(18);
  },
  // the hair and cloth on a notch: thrown up and out for 2-3 frames, then pulled in tighter than before (the shipped pull scaled)
  clCloth(P, R, t, lam) {
    if (P !== Player) return; const since = t - (R.nAt ?? -9);
    if (R.n && R.n !== R.nFired) { R.nFired = R.n; const big = R.big, k = big ? 3.2 : 2; P.clothImpulse = [-Math.sin(P.yaw) * k * 0.6, k, -Math.cos(P.yaw) * k * 0.6, big ? 16 : 20]; }
    const V = P.vPull; if (!V) return; const tight = 1 + 0.25 * Math.max(0, lam - 1) + (since > 0.05 && since < 0.4 ? 0.5 * (1 - (since - 0.05) / 0.35) : 0), loose = since < 0.05 ? 0.3 : 1;
    V.g *= tight * loose; V.k *= tight * loose; if (V.pin) V.pin *= tight;
  },
  // the hands' targets, world points from this frame's joints ([kind, x, y, z]): the front thigh's top a hand above the knee (R) and the
  // saya just past its mouth, as idleCarry's (L). The arms are layered on them
  clTargets(P, p, o) {
    const J = P.J; o.R = o.L = null; if (!J || !J.hpR) return o;
    const a = J.hpR, k = J.knR; o.R = ['thigh', lerp(a.x, k.x, 0.7), lerp(a.y, k.y, 0.7) + 0.085, lerp(a.z, k.z, 0.7)];
    this.hip(P, p, _vmA, _vmB); o.L = ['saya', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06];
    return o;
  },
  // the arms, braced (b: the base load 0-1, w: the weight in): the right hand planted on the front thigh, the weight driven down through
  // it, the left on the saya; drawn, the sword hand braced there, the blade laid back along the line. Every hand has a reason (the director
  // on round 7's Catapult: "some of her arm/hand placement doesn't make a lot of sense as to why they are there")
  clArms(P, p, m, b, w) {
    if (!P.J) return; const sh = P.vGrip === VG.SHEATH, rev = P.vGrip === VG.REV, T = this.clTargets(P, p, m.clT || (m.clT = {}));
    // (the targets are this frame's from last frame's joints: their step against her neck carried on, so a stage's 3-frame punch, the chest
    // dropping faster than the hips, never leaves the hand behind; the elbow's direction kept for the launch)
    const tp = m.clTp || (m.clTp = {}), el0 = m.clEl = {}, N = P.J?.neck, put = (k, el) => { const t = T[k]; if (!t) { tp[k] = null; return; } if (el) el0[k] = el;
      const r = N ? [t[1] - N.x, t[2] - N.y, t[3] - N.z] : null, q = tp[k], ok = r && q && q[0] === t[0] && P.time - q[4] < 0.03;
      const x = ok ? t[1] + r[0] - q[1] : t[1], y = ok ? t[2] + r[1] - q[2] : t[2], z = ok ? t[3] + r[2] - q[3] : t[3]; tp[k] = r ? [t[0], r[0], r[1], r[2], P.time] : null;
      this.handTo(P, p, k, x, y, z, w); if (el) this.elbowTo(P, p, k, el, w); };
    put('R', [0.6, 0.1, -0.8]); put('L', VE_PIN); p.grip = 0;
    if (!sh) this.mixPose(p, { bY: d2r(rev ? 182 : 168), bP: d2r(rev ? 50 : 6 + 6 * b), bR: d2r(90) }, w); // (drawn: the sword hand braced on the thigh, the blade laid back along the line off the floor)
  },
  // the whole body on the charge (move: 'jump' or 'rush'; c: the charge 0-1; tier: Weight tiers past full; st: the stage, from the
  // shipped thresholds; full: the charge topped out)
  clBody(P, p, m, move, c, tier, st, nSt, t) {
    const R = m.clR || (m.clR = { a: 0, b: 0, t0: t, big: false, cr: 0, n: 0, t: t });
    const full = c >= 1, target = (full ? 1 : st / nSt * 0.9) + this.clTierK(tier), big = (full && R.b < 1) || (tier > 0 && target > R.b && R.b >= 1);
    const lam = this.clLoad(R, target, big, t), b = clamp01(lam), q = Math.max(0, lam - 1);
    const w = m.clW = Ease.outCubic(clamp01((t - R.t) / 0.1)); // (into the set over 6 frames)
    const S = this.clPose(move, lam, m.clS || (m.clS = {}));
    this.mixPose(p, S, w); p.sq = lerp(p.sq ?? 1, 1, w); // (the crouch's decorative squash (rig.js, about her root) off: it slid the planted toes 1-2 cm as the charge grew)
    this.clArms(P, p, m, b, w);
    this.clTremor(p, t, lam); this.clCloth(P, R, t, lam);
    m.clLam = lam; m.clSnap = m.clSnap || {}; for (const k of COIL_KEYS) if (typeof p[k] === 'number') m.clSnap[k] = p[k]; m.clSnapT = t; m.clMove = move;
  },
  // out of the hold: the hold's last pose let go over 3 frames under whatever comes next (pose only; the launch's speed, camera, effects
  // and sound as they are). The jump's own release carry (coilSnap) runs as well
  clCarry(P, p, m, t) {
    if (!m.clSnapT || m.clMove !== 'rush') return; const u = (t - m.clSnapT) * 60; if (u > 3.5) { m.clSnapT = 0; return; }
    const cw = this.clCarryW(m, t); this.mixNear(p, m.clSnap, cw); for (const k in m.clEl || {}) this.elbowTo(P, p, k, m.clEl[k], cw);
  },
  clCarryW(m, t) { if (!m.clSnapT || m.clMove !== 'rush') return 0; const u = (t - m.clSnapT) * 60; return u > 3.5 ? 0 : 1 - Ease.inQuad(clamp01((u - 0.5) / 3)); },
  clEnd(m) { m.clR = null; m.clW = 0; m.clLam = 0; m.clPk = 0; },
  // the charged jump's hold: the body is the charge's load (clBody, Catapult braced); here the ground, the seams' light, the rumble and the
  // strain under it, deeper with the charge
  coil(P, p, m, t, dt) {
    if (P === Player) { m.coilL = m.coilL || { stage: 0 }; this.coilGround(P, m, Math.min(1, (P.jumpCharge || 0) + (P.jumpTier || 0) * 0.3), m.coilL, dt); }
    const c = Math.max(P.jumpCharge || 0, 0) + Math.min(3, P.jumpTier || 0) * 0.12, w = 0.6 + 0.4 * clamp01(c * 2);
    // (System E round 2, Neon's Pitou test: never plateauing: the load keeps building across the whole hold, the charge, then the time held
    // at full; past 85% the overload. The back's Weight seams flare with it (dress.js coilGlow))
    m.coilW = damp(m.coilW ?? 0, w, 18, dt); m.coilHeld = (m.coilHeld || 0) + (c >= 1 ? dt : 0);
    // (2026-12-09, the director: "I do wish it didn't start off this aggressive": the depth on the charge's curve (chgK: a quiet tight start,
    // a notch at each stage, today's coil exactly at full); the floors under it (hips 0.4 m down, 40° of lean) climb with it from a small set)
    const cc = clamp01(c), K = this.chgK(cc), ld = clamp01(0.82 * K + 0.18 * sstep(0, 0.35, m.coilHeld)), ov = sstep(0.85, 1, cc) * (0.5 + 0.5 * sstep(0, 0.25, m.coilHeld));
    m.coilK = ld; P.coilGlow = ld * (0.45 + 0.55 * ov) * (0.85 + 0.15 * Math.sin(t * 11));
    // (round 3, Neon: past 80% the log showed 0.0 mm side to side and no rumble: the "jagged" shudder was three sines at 1.4-3.8 Hz, a slow
    // sway. Now value noise at 17-19 Hz and ~30 Hz, side to side and up and down, growing as she holds: the shoulders ~2 cm, the camera
    // ±1.5 cm; the heave a hard 1.75 Hz pulse (the shoulders crushed down ~4-5 cm and let up), not a breath; the seams flaring with the
    // load and a one-frame flash as it tops out (dress.js coilGlow, coilFlash))
    const sh = sstep(0.8, 1, cc) * (0.65 + 0.35 * sstep(0, 0.4, m.coilHeld));
    const jx = (0.62 * vnz(t, 19, 1) + 0.38 * vnz(t, 31, 2)) * sh, jy = (0.62 * vnz(t, 17, 3) + 0.38 * vnz(t, 29, 4)) * sh;
    m.coilRum = jy; m.coilRumX = jx;
    if (cc >= 1 && !m.coilFlashed) { m.coilFlashed = true; P.coilFlash = 1; } else if (P.coilFlash) P.coilFlash = Math.max(0, P.coilFlash - dt * 30);
    P.coilGlow = Math.min(1.6, P.coilGlow * (1 + 0.6 * sh) + 0.25 * sh * Math.abs(jx));
    const jc = P.jumpCharge || 0; this.clBody(P, p, m, 'jump', jc, P.jumpTier || 0, jc >= 0.95 ? 5 : jc >= 0.8 ? 4 : jc >= 0.6 ? 3 : jc >= 0.4 ? 2 : jc >= 0.2 ? 1 : 0, 5, t);
    if (P === Player) Sound.coilStrain(dt, ld * (0.25 + 0.75 * K));
  },

  // ── the standing charge (§5, settled 2026-10-09: "I love the idea of back-dash transitioning into a sprint charge, it's AWESOME!") ──
  // Standing, Shift is the backstep, the dodge, on the press as ever (a tap never waits); held past it, the backstep becomes the load: she skids
  // back and sinks into the blocks (the anticipation the opposite way), the pressure builds in her legs, the ground gives; let go and she bursts
  // forward into the same charged sprint (the same charge, the same Weight poured past full, the same break: movement.js launchRush).
  load(P, m, dt) {
    if (!m.loadL && P.state === 'dash' && P.backstep && P.onGround && Input.held('dash') && P.stateT >= 0.12) { m.loadL = { t: 0, c: 0, stage: 0, burn: 0 }; P.state = 'free'; P.stateT = 0; }
    const L = m.loadL; if (!L) return;
    if (!Input.held('dash') || P.state !== 'free' || !P.onGround) { // let go: the burst (a charge that never built is just the step back it was)
      const c = L.c; m.loadL = null; P.rushCharge = 0;
      if (P.state === 'free' && P.onGround && c > 0.12) { P.sprint = true; P.walkToggle = false; P.lostT = 0; P.launchRush(P.worldMove(Input.stick()), c); } // (launchRush fires the burst, once)
      return;
    }
    L.t += dt; P.vx *= Math.exp(-14 * dt); P.vz *= Math.exp(-14 * dt);
    if (L.t > 0.08) {
      if (L.c < 1) { L.c = Math.min(1, L.c + dt * Combat.chargeRate() / MV.RUSH_CHARGE); if (L.c >= 1) Sound.say('rushLevel', { L: 1 }); }
      else if (Combat.debt > 0) { L.burn += dt * Combat.chargeRate(); if (L.burn >= MV.RUSH_BURN_T) { L.burn = 0; Combat.debt--; P.rushBonus += MV.RUSH_GAIN; Sound.rushBurn(P.rushBonus); this.crack(P, 1.4); } }
    }
    P.rushCharge = L.c; Sound.rushHum(L.c, P.rushBonus);
    this.pressure(P, m, L.c, L, dt);
  },
  // the launch out of the blocks, made explosive (2026-10-10, the user: "the actual launch from it isn't as explosive"): the roof breaks under the
  // push, a ring of air off her, the camera punched in, an afterimage left in the blocks; her first step a full-length drive (pose: m.burst)
  burst(P, m, c) {
    m.burst = { t: 0, c }; const k = Settings.get('motionFx') || 0, gy = World.groundAt(P.x, P.z, P.y + 0.3), F0 = Math.sin(P.yaw), F2 = Math.cos(P.yaw);
    // (harder, 2026-11-04, FB-1221: "her exploding into a higher speed also feels a bit weaker": unchanged since 2026-10-10, it read weaker beside
    // the rest; the punch in and the kick back up by half, the frame's jolt (Cam's heavy-hit jolt), the speed lines out of where she's headed)
    // (2026-12-07, the director: the jump charge's effects "incredible", the sprint charge's "meh": the launch in the jump release's order, cue
    // sheet SHEETS.ulaunch: the ink frame and the seams draining, the light through the web whole, the key light, the front out behind her on the
    // real clock through the freeze; the thrown matter and the cloth's whip as it lets go; the restored ribbons, air lines, smear and echoes the
    // trail; the cooling web and a cold dent left. The camera's punch, kick and jolt where they were)
    const L = m.rcL || {}; m.rcL = null;
    this.cue(P, 'ulaunch', 'release', { c, full: c >= 0.999 || !!L.full, s: 0.3 + 0.7 * c, x: P.x, z: P.z, gy, F0, F2, L, dk: L.dk || 0, boots: P.J ? [[P.J.ftR.x, P.J.ftR.z], [P.J.ftL.x, P.J.ftL.z]] : [[P.x, P.z]] });
    Cam.punchZoom(-0.1 - 0.06 * c); Cam.kickDir(-F0, 0, -F2, 0.8 + 0.7 * c); Cam.addTrauma(0.15 + 0.1 * c);
    if (k > 0) FX.ghost(P, '#e8f2ff', 0.5, 0.3);
    Sound.say('rushBurst', { k: c });
  },
  // ── the sprint charge (hold dash at a sprint) in the charged jump's language (2026-12-07; the director: the jump charge "incredible", this
  // one "meh"): the same parts, a beat on each of its own sound's (rushHum's start, rushLevel at full, each rushBurn past it: SHEETS.rcharge),
  // and between them the wind-up driven by the charge (rushCoil, each frame of the hold: movement.js chargeCrackle)
  rushCtx(P) { const m = this.st(P); return { L: m.rcL || (m.rcL = { dk: 0, dkT: 0, sl: [], flare: 0 }) }; },
  rushCoil(P, dt) {
    if (P !== Player || !P.J || !(Settings.get('motionFx') > 0)) return; const m = this.st(P), L = m.rcL || (m.rcL = { dk: 0, dkT: 0, sl: [], flare: 0 }), c = clamp01(P.rushCharge || 0);
    const gy = World.groundAt(P.x, P.z, P.y + 0.3), sp = Math.hypot(P.vx, P.vz), fx = sp > 0.5 ? P.vx / sp : Math.sin(P.yaw), fz = sp > 0.5 ? P.vz / sp : Math.cos(P.yaw);
    // the dark a notch down on each beat (0.10 / 0.18 / 0.26: she is moving, the ceiling under the jump's), eased between
    L.dk += (L.dkT - L.dk) * (1 - Math.exp(-dt * (L.dkT > L.dk ? 30 : 8))); FX.darkHold(L.dk);
    // the air pinched in tight round her; the hair and hems drawn back and down (the jump's pull, its point a pace behind her on the floor)
    FX.sagIn = Math.max(FX.sagIn, 0.3 * c); FX.sagC = [P.x, gy + 0.6, P.z];
    P.vPull = { g: 1.1 * c, x: P.x - fx * 1.4, y: gy, z: P.z - fz * 1.4, k: 4.5 * c, ck: 3 * c, pin: 0 };
    L.flare = Math.max(0, L.flare - dt * 5); P.vEyeGlow = 0.35 * c + L.flare;
    // the running slivers: pale shards of light on the floor streaming in to her feet from ahead and the sides, a few at a time
    if (c > 0.25) { L.slT = (L.slT || 0) - dt; if (L.slT <= 0) { L.slT = 0.2 / (0.4 + c); this.rushSlivers(L, 1); } }
    this.rushSliverTick(P, L, gy, fx, fz, dt);
  },
  // the hold let go without a launch (or the sprint lost): what it held lets go in ~0.15 s
  rushCoilEnd(P, m) { const L = m.rcL; m.rcL = null; P.vPull = null; P.vEyeGlow = 0; if (L && L.sl.length) this.cue(P, 'rcharge', 'drop', { L }); },
  rushSlivers(L, n) { for (let i = 0; i < n && L.sl.length < 8; i++) { const r = crand(1.1, 1.9); L.sl.push({ a: crand(-1.6, 1.6), r, len: crand(0.3, 0.55), v: r / crand(0.3, 0.45) }); } },
  rushSliverTick(P, L, gy, fx, fz, dt, out = 0) {
    const h = Math.atan2(fx, fz), hold = (L.slHold || 0) > 0; if (hold) L.slHold -= dt;
    for (let i = L.sl.length - 1; i >= 0; i--) { const q = L.sl[i]; if (!hold) { q.r -= q.v * dt; if (q.r <= 0.18) { q.len -= q.v * dt; q.r = 0.18; } } if (out) q.len -= out * dt; if (q.len <= 0.04) { L.sl.splice(i, 1); continue; }
      const a = h + q.a, sa = Math.sin(a), ca = Math.cos(a), l = FX.slashLine(P.x + sa * q.r, gy + 0.018, P.z + ca * q.r, P.x + sa * (q.r + q.len), gy + 0.018, P.z + ca * (q.r + q.len), { color: '#ffffff', width: 0.06, life: 0.02, instant: true, cold: true }); l.glow = 0.9; }
  },
  // the pressure in her legs (§5, settled: "I like all the suggestions, especially the clothes, sound and ground giving way"): the ground cracking
  // in stages round her feet, grit hopping, the light climbing her legs; the strain is in her pose (a tremor, the knees sinking)
  pressure(P, m, c, L, dt) {
    const k = Settings.get('motionFx'); if (!(k > 0) || !P.J) return;
    const st = c >= 0.98 ? 3 : c >= 0.6 ? 2 : c >= 0.3 ? 1 : 0; if (st > L.stage) { L.stage = st; this.crack(P, 0.6 + st * 0.35); }
    L.grit = (L.grit || 0) - dt; if (L.grit <= 0) { L.grit = 0.05 / (0.3 + c); const a = crand(0, TAU), r = crand(0.15, 0.6), gy = World.groundAt(P.x, P.z, P.y + 0.3); FX.chips(P.x + Math.sin(a) * r, gy, P.z + Math.cos(a) * r, { cold: true, dir: [0, 1, 0], n: 1, speed: [0.8, 1.6 + 2 * c], size: [0.015, 0.04] }); }
  },
  // the coil's ground failing under her (System E round 2, Neon: the static orange spokes were "a battery meter"; the ultra sprint keeps
  // pressure): grit trembling on the roof from 30%, pebbles lifting off it and hanging from 60%, the slab cracking outward in concrete
  // white stage by stage (20, 40, 60, 80, 95%), each a bigger web; at full, a ring of dust pulled in to her boots every ~0.4 s
  // the charge's curve (2026-12-09, the director: "I do wish it didn't start off this aggressive and eventually reach the level of aggression
  // and power it builds up to ... with more and more charging"): 0 just pressed, 1 at full and nothing past it (the Weight tiers are their
  // own). A slow climb (0.55 c^1.5) with a notch at each of the coil's stages (20, 40, 60, 80, 95%) over ~2 frames: 0.13 at 25%, 0.32 at
  // 50%, 0.57 at 75%, 1 at full. Everything the hold shows rides it: the depth, the camera, the seams, the floor, the pull, the strain's sound
  CHG_N: [[0.2, 0.06], [0.4, 0.07], [0.6, 0.08], [0.8, 0.1], [0.95, 0.14]],
  CHG_ST: [0, 0.35, 0.5, 0.65, 0.82, 1], // (a stage's own beat (its sag, dent, camera kick), stage 5 the full one as it was)
  chgK(c) { c = clamp01(c); if (c >= 1) return 1; let k = 0.55 * Math.pow(c, 1.5); for (const [a, h] of this.CHG_N) k += h * sstep(a, a + (a > 0.9 ? 0.05 : 0.035), c); return Math.min(1, k); },
  // the coil's held web grown by k: each piece's length out from its boot and its width (w0: as drawn); at k 1 exactly as drawn
  webGrow(W, k) { const s = lerp(0.55, 1, k), w = lerp(0.35, 1, k);
    for (const q of W) { const o = q.w0; if (!o) continue; if (k >= 1) { q.width = o[0]; q.x1 = o[1]; q.z1 = o[2]; q.x2 = o[3]; q.z2 = o[4]; continue; }
      q.width = o[0] * w; q.x1 = o[5] + (o[1] - o[5]) * s; q.z1 = o[6] + (o[2] - o[6]) * s; q.x2 = o[5] + (o[3] - o[5]) * s; q.z2 = o[6] + (o[4] - o[6]) * s; } },
  coilGround(P, m, c, L, dt) {
    const k = Settings.get('motionFx'); if (!(k > 0) || !P.J) return; const gy = World.groundAt(P.x, P.z, P.y + 0.3), x = P.x, z = P.z;
    const st = c >= 0.95 ? 5 : c >= 0.8 ? 4 : c >= 0.6 ? 3 : c >= 0.4 ? 2 : c >= 0.2 ? 1 : 0;
    const boots = [P.J.ftR, P.J.ftL], web = (fn, cx, cz) => { const n0 = FX.list.length; fn(); const add = FX.list.slice(n0); for (const q of add) q.w0 = [q.width, q.x1, q.z1, q.x2, q.z2, cx, cz]; (L.web || (L.web = [])).push(...add); }; // (2026-12-07: from her boots, and held lit while she holds)
    if (L.web) for (const q of L.web) if (q.life <= q.max) q.life = Math.max(q.life, q.max * (0.8 + 0.06 * Math.sin(P.time * 11)));
    if (L.web) this.webGrow(L.web, this.chgK(c)); // (2026-12-09: the web thin and short at a stage's first notch, opening out and widening to today's as the charge climbs) // (breathing at the level it reached; cools only once she lets go)
    m.coilLast = L; const tier = Math.min(3, P.jumpTier || 0);
    // the wind-up (cue sheet, Neon's steer): the world dims round her, a step on each stage frame (0 .. 0.25 at full; 0.35 at tier 1, 0.45 at
    // tier 2), eased between; a short hold dims at most 0.12. The air pinches in round her, the hair and hems drawn down and in, the eyes rising
    const dk = tier >= 2 ? 0.45 : tier >= 1 ? 0.35 : [0, 0.04, 0.08, 0.12, 0.12, 0.25][st];
    L.dk = L.dk == null ? 0 : L.dk + (dk - L.dk) * (1 - Math.exp(-dt * (dk > L.dk ? 30 : 8))); FX.darkHold(L.dk);
    const pc = this.chgK(c); // (the pinch and the pull on the charge's curve, 2026-12-09)
    FX.sagIn = Math.max(FX.sagIn, 0.35 * pc); FX.sagC = [x, gy + 0.1, z]; P.vPull = { g: 1.3 * pc, x, y: gy, z, k: 5 * pc, ck: 0, pin: 160 * pc }; // (d2: drawn down and in, clearly by full: the hair toward the floor point, the hems pinned in) L.flare = Math.max(0, (L.flare || 0) - dt * 5); P.vEyeGlow = 0.35 * Math.min(1, c) + L.flare;
    if (st >= 2) { L.slT = (L.slT || 0) - dt; if (L.slT <= 0) { L.slT = 0.22 / (0.4 + c); this.slivers(L, P, 1); } }
    this.sliverTick(L, P, x, gy, z, dt, pc);
    if (st > L.stage) { L.stage = st; const r = 0.35 + 0.28 * st; for (const f of boots) web(() => P.groundCracks(f.x, gy, f.z, 2 + st, r * 0.85, { cold: true, color: '#d8ccbc', width: 0.016 + 0.005 * st, life: 2.6 }), f.x, f.z);
      Cam.kickDir(0, -1, 0, (0.03 + 0.02 * st) * this.CHG_ST[st]); if (st < 5) this.cue(P, 'cjump', 'stage', { L, st }); else this.cue(P, 'cjump', 'full', { L, st }); }
    if (tier > (L.tier || 0)) { L.tier = tier; this.cue(P, 'cjump', 'tier', { L, tier }); }
    if (st >= 5 && !L.full) { L.full = true; // (full: the floor gives: the hanging pebbles snap down in a frame, the web jumps out once by ~40%; the trembling grit and the puff gone 2026-12-07: the slivers carry the pull in, Neon)
      for (const q of FX.list) if (q.shard && q.grav < 1 && Math.hypot(q.x - x, q.z - z) < 1.3) { q.grav = 40; q.vy = -4; q.vx *= 0.2; q.vz *= 0.2; }
      for (const f of boots) web(() => P.groundCracks(f.x, gy, f.z, 5, (0.35 + 0.28 * 5) * 1.25, { cold: true, color: '#d8ccbc', width: 0.03, life: 2.6 }), f.x, f.z);
      this.seamFlash(P, 0.035); Cam.kickDir(0, -1, 0, 0.1); } // (2026-12-07: her seams flare 2 frames as the floor gives)
    L.peb = (L.peb || 0) - dt; if (L.peb <= 0 && c > 0.6 && !L.full) { L.peb = 0.09 / c; const a = crand(0, TAU), r = crand(0.25, 0.9); // (pebbles lifting and hanging: almost no gravity)
      FX.shard(x + Math.sin(a) * r, gy + 0.02, z + Math.cos(a) * r, -Math.sin(a) * 0.08, crand(0.3, 0.7) * c, -Math.cos(a) * 0.08, { size: crand(0.02, 0.05), color: cpick(['#3a3640', '#5c5a62', '#25222a']), life: crand(0.6, 1.0), grav: 0.6 }); }
  },
  crack(P, r) { const gy = World.groundAt(P.x, P.z, P.y + 0.3); P.groundCracks(P.x, gy, P.z, 4 + Math.round(r * 3), r, { cold: true, color: '#d8ccbc', width: 0.03, life: 2.4 }); FX.dust(P.x, gy, P.z, 4, { speed: 1.5 + r, size: [0.15, 0.35] }); Cam.kickDir(0, -1, 0, 0.06 + 0.04 * r); },
  // in the blocks (the standing sprint charge): the charge's load, Catapult braced, on the sprint's stages and Weight tiers
  blocks(P, p, c, t) { this.clBody(P, p, this.st(P), 'rush', c, Math.round((P.rushBonus || 0) / MV.RUSH_GAIN), c >= 0.98 ? 3 : c >= 0.6 ? 2 : c >= 0.3 ? 1 : 0, 3, t); },

  // the dive's landing (§7), the coil's own: the impale; the wave and the pull-out as they are (approved). (The wife's kneel, a fist on the roof,
  // went with the dive's row, 2026-10-17: the coil was the pass's pick)
  heroLand(P, p) {
    if (P.landPhase !== 'buried' && P.landPhase !== 'charge') return;
    const w = clamp01(P.stateT / 0.06), F0 = Math.sin(P.yaw), F2 = Math.cos(P.yaw), R0 = -Math.cos(P.yaw), R2 = Math.sin(P.yaw), gy = World.groundAt(P.x, P.z, P.y + 0.3);
    // the coil lands as the impale: crouched over the blade driven into the roof between her feet, both hands on it, the head bowed
    this.mixPose(p, { hy: -0.56, hz: 0.05, lean: d2r(32), yaw: -d2r(12), cYaw: d2r(12), roll: -d2r(3), hdP: d2r(20), hdY: 0, bY: 0, bP: d2r(-88), bR: 0, grip: 1,
      fRx: 0.22, fRz: 0.28, fRy: 0, tR: 0.05, fLx: -0.23, fLz: -0.24, fLy: 0, tL: 0.55, fRa: d2r(16), fLa: -d2r(22), kR: d2r(25), kL: -d2r(28) }, w);
    if (P.J) this.handTo(P, p, 'R', P.x + F0 * 0.28, gy + 0.36, P.z + F2 * 0.28, w);
  },
});

// ── the vault, DRAFTS (2026-12-09): dev only, Shipped the default and its path untouched (movement.js tryVault/stateMantle run as before
// with it). Gemini on the shipped vault (fix2 2026-12-08): "a crouched mantle pose gliding over a box, not a vault": the hands in the air,
// the front corner clipped, an upright float past the far edge and a straight drop. Its notes, followed here: ~3 frames of take-off drive
// before the box, 5-6 frames over the top with the hand(s) locked on it, a forward-angled drive-out straight into the stride, no stand-up.
// The path is keyed on the distance along the hurdle (not on time), so a sprint's frame counts fall out of its speed and a standing vault
// is the same body, slower. A: the speed vault (one palm, rolled over that arm, the legs whipped through to the free side); B: the kong
// (two palms, hips over the shoulders, the knees tucked through between the arms). Effects and sounds: the shipped vault's own calls.
if (typeof Variant !== 'undefined') Variant.defs.vault = { dev: true, coop: true, def: 'shipped', name: 'Vault (draft)', short: 'Vault', group: 'vee',
  opts: [['shipped', 'Shipped', 'the vault as it is: the mantle tuck carried over the hurdle'],
    ['A', 'A Speed vault', 'DRAFT r2: a low drive off her real speed, one open palm flat on the top, the body rolled onto that arm, the legs swept open past its outside, a real arc down into her stride'],
    ['B', 'B Kong', 'DRAFT: two palms, the hips driven up over the shoulders, the knees tucked through between the arms, out into the stride']] };
const VT = {
  HAND: 0.09, FOOT: 0.1, // (the wrist joint over the top with the hand on it (the hand runs on along the forearm, ~9 cm); the ankle joint over a surface with the sole on it)
  // keys by phase: 0 the take-off seen (her pose then), 1 the palm(s) down, 2 let go, 3 the lead foot down past it, 4 a stride on.
  // l: + her right; s/dy: metres from the hip ('r'), or s along the hurdle from its near face with y over what is under it ('g'),
  // or over the top from the planted palm's mark ('p'). Angles in degrees; sg: the planting side's sign (+1 the right palm)
  B: [
    { f: 0.6, lean: 50, roll: 0, yaw: 0, cYaw: 0, hdP: -18, fR: ['g', -0.5, 0.09, 0], fL: ['r', -0.06, -0.1, -0.58], hR: ['r', 0.6, 0.18, 0.1], hL: ['r', 0.6, -0.18, 0.1] },
    { f: 1, lean: 95, roll: 0, yaw: 0, cYaw: 0, hdP: -48, fR: ['r', -0.52, 0.08, -0.6], fL: ['r', -0.46, -0.1, -0.5], hR: ['p', 0, 0, 0], hL: ['p', 0, 0, 0] },
    { f: 1.25, lean: 106, roll: 0, yaw: 0, cYaw: 0, hdP: -56, fR: ['r', -0.3, 0.12, -0.3], fL: ['r', -0.24, -0.12, -0.3], hR: ['p', 0, 0, 0], hL: ['p', 0, 0, 0] },
    { f: 1.5, lean: 112, roll: 0, yaw: 0, cYaw: 0, hdP: -62, fR: ['r', -0.04, 0.12, -0.26], fL: ['r', 0.0, -0.12, -0.28], hR: ['p', 0, 0, 0], hL: ['p', 0, 0, 0] },
    { f: 2, lean: 96, roll: 0, yaw: 0, cYaw: 0, hdP: -52, fR: ['r', 0.44, 0.1, -0.3], fL: ['r', 0.5, -0.1, -0.28], hR: ['p', 0, 0, 0], hL: ['p', 0, 0, 0] },
    { f: 2.5, lean: 54, roll: 0, yaw: -6, cYaw: 4, hdP: -10, fR: ['r', 0.3, 0.1, -0.55], fL: ['r', 0.64, -0.08, -0.78], hR: ['r', 0.4, 0.26, 0.34], hL: ['r', 0.3, -0.26, 0.28] },
    { f: 3, lean: 32, roll: 0, yaw: -8, cYaw: 4, hdP: 2, fR: ['r', -0.3, 0.08, -0.6], fL: ['G', 0.22, -0.1, 0.03], hR: ['r', 0.34, 0.2, 0.36], hL: ['r', -0.1, -0.24, 0.32] },
    { f: 4, lean: 26, roll: 0, yaw: 0, cYaw: 0, hdP: 4, fR: ['r', 0.25, 0.1, -0.7], fL: ['G', 0.22, -0.1, 0.03], hR: ['r', 0.05, 0.24, 0.3], hL: ['r', 0.1, -0.24, 0.3] },
  ],
  // per draft: the palm's mark along the top, the hips over the top at the plant / mid-plant / let-go / far edge (m over y1), the hand spread
  G: { B: { sH: 0.38, back: 0.82, cl: [0.42, 0.52, 0.44, 0.3], hl: 0.19 } },
};
// a monotone cubic through (xs, ys) at x (Fritsch-Carlson: no overshoot past the keys, so a foot held over the top never dips into it)
const vtCurve = (xs, ys, x) => {
  const n = xs.length; if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
  let i = 0; while (x > xs[i + 1]) i++;
  const d = (k) => (ys[k + 1] - ys[k]) / (xs[k + 1] - xs[k]);
  const tan = (k) => { if (k === 0) return d(0); if (k === n - 1) return d(n - 2); const a = d(k - 1), b = d(k); return a * b <= 0 ? 0 : 3 * (xs[k + 1] - xs[k - 1]) / ((2 * xs[k + 1] - xs[k] - xs[k - 1]) / a + (xs[k + 1] + xs[k] - 2 * xs[k - 1]) / b); };
  const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * tan(i) + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * tan(i + 1);
};
const _vtA = new THREE.Vector3(), _vtB = new THREE.Vector3();
Object.assign(VeeMove, {
  VT,
  vaultDraft(P) { if (typeof Variant === 'undefined' || !Variant.defs.vault || !this.on(P)) return null; const v = Variant.get('vault'); return v === 'A' || v === 'B' ? v : null; },
  // how far ahead a run sees a hurdle: the palm's distance back to where the hips are when it lands, plus ~3 frames of take-off
  vaultReach(P, sp, h = 1.2) { const d = this.vaultDraft(P) || 'A'; if (d === 'A') return this.svTake(sp, h) - (P.r || 0.3); const G = VT.G[d]; return G.back - G.sH + 0.05 * Math.max(sp, 4); }, // (A: the speed vault's take-off distance from the face, svTake, less her radius: the ray meets her grown box)
  // the path: from her pose and the hurdle (an AABB) met on its face n; null if it isn't one to vault
  vaultPlan(P, d, b, n, jumped) {
    const fx = -n[0], fz = -n[1], rx = -fz, rz = fx;
    const cs = [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]].map(([x, z]) => x * fx + z * fz), sn = Math.min(...cs), D = Math.max(...cs) - sn;
    const s0 = P.x * fx + P.z * fz - sn, l0 = P.x * rx + P.z * rz, G = VT.G[d], s = P.scale || 1;
    const v0 = Math.max(Math.hypot(P.vx, P.vz), P.preV || 0), vt = Math.max(v0, P.sprint ? MV.SPRINT + (P.rushBonus || 0) : 5);
    const k = sstep(4, MV.SPRINT, v0), kU = sstep(MV.SPRINT + 1, 22, v0);
    const y0 = P.y, y1 = b.y1, y2 = World.groundAt((sn + D + 1) * fx + l0 * rx, (sn + D + 1) * fz + l0 * rz, y1 + 0.05);
    const sP = Math.max(G.sH - G.back, s0 + 0.12), sR = G.sH + 0.02, sL = D + 0.35 + 0.06 * Math.min(vt, 26);
    // the hips over the top: lower and flatter the faster she comes (a jog or a standing hop clears it higher, slower)
    const slow = 0.08 * (1 - k), cl = G.cl.map((c) => c + slow - 0.03 * kU);
    const sg = P.vGrip === VG.SHEATH ? 1 : -1; // (the sword drawn in her right hand: the left palm goes down, everything mirrored)
    // her body as it was last drawn (the run draws its lean through its own spine, not the channels: read off the joints) and how it was
    // moving then (the entry carries that motion on for its first frames)
    const snap = {}; copyPose(P.anim.pose, snap); const j1 = P.J ? this.vaultJoints(P, {}) : null, pv = P.vm && P.vm.vtPrev2 && P.vm.vtPrev && P.time - P.vm.vtPrev.t < 0.03 ? P.vm.vtPrev : null;
    const vel = {}; if (j1) for (const c in j1) if (Array.isArray(j1[c])) vel[c] = pv && pv[c] ? j1[c].map((v, i) => (v - pv[c][i]) / Math.max(1e-3, j1.t - pv.t)) : [0, 0, 0]; else if (c !== 't') vel[c] = pv && pv[c] != null ? (j1[c] - pv[c]) / Math.max(1e-3, j1.t - pv.t) : 0;
    const hy0 = j1 ? (P.J.hip.y - P.y) / s - BUILD.vee.hipH : snap.hy || 0, Y0 = y0 + (BUILD.vee.hipH + hy0) * s, run = Y0 - y0;
    const k0 = j1 ? { f: 0, lean: j1.lean, roll: j1.roll, yaw: 0, cYaw: 0, hdP: j1.hdP, fR: ['r', ...j1.ftR], fL: ['r', ...j1.ftL], hR: ['r', ...j1.haR], hL: ['r', ...j1.haL] }
      : { f: 0, lean: 30, roll: 0, yaw: 0, cYaw: 0, hdP: 0, fR: ['r', 0, 0.1, -0.95], fL: ['r', 0, -0.1, -0.95], hR: ['r', 0.1, 0.25, 0], hL: ['r', 0, -0.25, 0] };
    const ys = [Y0, Math.max(y1 + cl[0], Y0 - 0.06), y1 + cl[1], y1 + cl[2], Math.max(y1 + cl[3], y2 + run - 0.08), y2 + run - 0.05 * k];
    const xs = [s0, sP, (sP + sR) / 2, sR, Math.max(sR + 0.05, D - 0.1), sL];
    // seen late (at the face, or a standing hop): the take-off is off the foot she stands on, where it stands, and the drive comes up slower
    const late = s0 > G.sH - G.back - 0.25, toff = late && k0.fR ? [s0 + k0.fR[1], k0.fR[2]] : null;
    const T = (sL - s0) / Math.max(4, (v0 + vt) / 2);
    return { draft: d, vault: true, carry: true, fx, fz, rx, rz, sn, D, l0, s: s0, s0, sP, sH: G.sH, sR, sL, y0, y1, y2, Y0, run, hy0, xs, ys, sg, k, kU,
      sp: v0, v0, vt, acc: late ? 26 : 55, toff, exit: vt, T, nx: fx, nz: fz, k0, k0b: k0, snap, vel, t0: P.time, tIn: clamp(0.5 / Math.max(v0, 4), 0.05, 0.11), jumped: !!jumped, planted: false, pulled: false };
  },
  vaultHipY(M, s) { return vtCurve(M.xs, M.ys, s); },
  // her drawn body in the vault's terms: each hand and foot from the hips (along her heading, to her right, up), the torso's pitch and
  // roll and the head's pitch over it (deg)
  vaultJoints(P, o) {
    const J = P.J, F0 = Math.sin(P.yaw), F2 = Math.cos(P.yaw), R0 = -F2, R2 = F0, rel = (q) => { const dx = q.x - J.hip.x, dz = q.z - J.hip.z; return [dx * F0 + dz * F2, dx * R0 + dz * R2, q.y - J.hip.y]; };
    for (const k of ['ftR', 'ftL', 'haR', 'haL']) o[k] = rel(J[k]);
    const tx = J.neck.x - J.hip.x, ty = J.neck.y - J.hip.y, tz = J.neck.z - J.hip.z, r2d = 180 / Math.PI;
    o.lean = Math.atan2(tx * F0 + tz * F2, ty) * r2d; o.roll = Math.atan2(J.shR.y - J.shL.y, Math.hypot(J.shR.x - J.shL.x, J.shR.z - J.shL.z)) * r2d;
    const hx = J.head.x - J.neck.x, hy = J.head.y - J.neck.y, hz = J.head.z - J.neck.z; o.hdP = Math.atan2(hx * F0 + hz * F2, hy) * r2d - o.lean;
    o.t = P.time; return o;
  },
  // the wrist's height over a surface that puts the hand's lowest point 0.5 cm on it: read off the hand as it was last drawn (it hangs
  // on along the forearm, by the forearm's angle), eased so it never jumps
  vaultHandLift(P, side, V) {
    const f = P.fig, i = side === 'R' ? 0 : 1, J = P.J, L = V.hl || (V.hl = {});
    let low = 1e9; for (const o of [f && f.hands && f.hands[i], f && f.thumbs && f.thumbs[i], f && f.openHands && f.openHands[i]]) { if (!o || !o.visible) continue; o.updateMatrixWorld(true);
      const A = o.geometry.attributes.position; for (let k = 0; k < A.count; k++) { _vtB.fromBufferAttribute(A, k).applyMatrix4(o.matrixWorld); if (_vtB.y < low) low = _vtB.y; } }
    const want = low < 1e8 && J ? clamp(J['ha' + side].y - low + 0.005, 0.02, 0.14) : VT.HAND;
    return (L[side] = L[side] == null ? Math.max(want, 0.11) : Math.max(L[side] - 0.004, lerp(L[side], want, 0.5)));
  },
  // the approach (a sprint or the rush seeing the hurdle a few strides out): the planting arm(s) come forward and the body tips into it,
  // so the take-off starts from a body already reaching (its weight up to the moment the vault takes over)
  vaultGather(P, p, m) {
    const v = Math.hypot(P.vx, P.vz); if (!P.onGround || P.state !== 'free' || !(P.sprint || P.rush) || v < 4 || !P.vaultSeen) return;
    const d = this.vaultDraft(P); if (d === 'A') return this.svGather(P, p, m, v);
    const reach = this.vaultReach(P, v), far = v * 0.14, h = P.vaultSeen(reach + far, null); if (!h || h.t < reach) return;
    const g = Ease.inOutSine(clamp01(1 - (h.t - reach) / far)); if (g <= 0) return;
    const sg = P.vGrip === VG.SHEATH ? 1 : -1, pl = sg > 0 ? 'R' : 'L';
    this.mixPose(p, { ['r' + pl]: 0.44, ['a' + pl]: d2r(sg * 10), ['y' + pl]: -0.18 }, g * 0.75);
    if (d === 'B' && P.vGrip === VG.SHEATH) this.mixPose(p, { rL: 0.44, aL: -d2r(10), yL: -0.2 }, g * 0.6);
    p.lean += d2r(10) * g;
  },
  // the phase from the hips' distance along the hurdle: 0 seen, 1 palm(s) down, 2 let go, 3 the lead foot down, 4 a stride on
  vaultPhase(M, s) { return s < M.sP ? (s - M.s0) / Math.max(1e-3, M.sP - M.s0) : s < M.sR ? 1 + (s - M.sP) / (M.sR - M.sP) : s < M.sL ? 2 + (s - M.sR) / (M.sL - M.sR) : 3 + Math.min(1, (s - M.sL) / 0.7); },
  vaultLayer(P, p, m, dt) {
    const M = P.state === 'mantle' && P.mantle && P.mantle.draft ? P.mantle : null;
    if (M && M.phys) { m.vt = null; return this.svLayer(P, p, m, M, dt); }
    if (!M && P.mantle && P.mantle.phys && P.mantle.q && P.svLandAt != null && P.time - P.svLandAt < 0.3) this.svHandoff(P, p, P.mantle, dt); // (A, the speed vault: its own body, svPose; out of it the stride's own entry blends from her last drawn pose)
    if (P.vPalm) P.vPalm = null;
    if (!M && !m.vt) { this.vaultGather(P, p, m); if (P.J) { const o = m.vtPrev2 || {}; m.vtPrev2 = m.vtPrev; m.vtPrev = this.vaultJoints(P, o);
      const w = m.svPrev || (m.svPrev = { hip: new THREE.Vector3(), ftR: new THREE.Vector3(), ftL: new THREE.Vector3(), haR: new THREE.Vector3(), haL: new THREE.Vector3() }); for (const k of ['hip', 'ftR', 'ftL', 'haR', 'haL']) w[k].copy(P.J[k]); w.t = P.time; } return; } // (her last two drawn bodies: the entry's speed)
    if (M && (!m.vt || m.vt.M !== M)) m.vt = { M, td: null };
    const V = m.vt; if (!V) return;
    if (!M) { if (P.state !== 'free') { m.vt = null; return; } if (V.td == null) V.td = P.time; }
    const W = V.M, s = P.x * W.fx + P.z * W.fz - W.sn, f = this.vaultPhase(W, s), out = V.td == null ? 1 : 1 - Ease.inOutSine(clamp01((P.time - V.td) / 0.16));
    if (out <= 0.002) { m.vt = null; return; }
    const q = this.vaultPose(P, W, s, f, V); if (!q) return;
    // in: from her pose as it was moving when the vault took her (carried on at its own speed), eased onto the vault's over ~3-6 frames
    if (out >= 0.999) copyPose(q, p); else this.mixNear(p, q, out);
  },
  // the body at s along the hurdle: the keys' torso channels; hands and feet placed in the world and given to the rig as its channels
  vaultPose(P, M, s, f, V) {
    // the start key carried on at the speed it had (slowing to a stop over ~3-6 frames): no frame of hers stands still
    const tIn = Math.min(P.time - M.t0, M.tIn), kk = tIn * (1 - 0.5 * tIn / M.tIn), B0 = M.k0b, k0 = M.k0 = M.k0 === M.k0b ? { ...B0 } : M.k0;
    if (M.vel.ftR) { for (const c of ['lean', 'roll', 'hdP']) k0[c] = B0[c] + (M.vel[c] || 0) * kk; for (const c of ['fR', 'fL', 'hR', 'hL']) { const j = { fR: 'ftR', fL: 'ftL', hR: 'haR', hL: 'haL' }[c]; k0[c] = ['r', ...B0[c].slice(1).map((v, i) => v + M.vel[j][i] * kk)]; } }
    const K = [k0, ...VT[M.draft]], fs = K.map((k) => k.f), sg = M.sg, sc = P.scale || 1;
    const q = V.q || (V.q = {}); copyPose(M.snap, q);
    // the drive scales with how she came in: a jog's or a hop's roll and twist smaller (the same family, smaller)
    const amt = 0.7 + 0.3 * M.k + 0.1 * M.kU;
    const ch = (c, m = 1) => d2r(vtCurve(fs, K.map((k, i) => (i ? k[c] * m * (c === 'roll' || c === 'yaw' || c === 'cYaw' ? amt : 1) : k[c])), f));
    q.lean = ch('lean'); q.roll = ch('roll', sg); q.yaw = ch('yaw', sg); q.cYaw = ch('cYaw', sg); q.hdP = ch('hdP');
    q.cLean = 0; q.hdY = 0; q.pR = 0; q.sR = q.sL = 0; q.fRa = q.fLa = 0; q.hx = q.hz = 0; q.flip = 0; q.grip = 0;
    q.hy = lerp(M.hy0, -0.08, sstep(0, 3, f));
    const hipY = f < 3 ? this.vaultHipY(M, s) : P.y + (BUILD.vee.hipH + q.hy) * sc;
    const surf = (ss) => (ss < M.D / 2 ? lerp(M.y0, M.y1, sstep(-0.36, -0.14, ss)) : lerp(M.y1, M.y2, sstep(M.D + 0.14, M.D + 0.36, ss))); // (eased onto and off the top: a foot lifted over the edge, never snapped onto it)
    // a key's limb as [s, l, y] along the hurdle (i: the key; the authored ones mirrored by sg, her pose at the start as it was)
    const at = (key, i) => { const [md, a, l0, y] = key, l = i ? l0 * sg : l0;
      if (md === 'r') return [s + a, l, hipY + y];
      if (md === 'p') return [M.sH + a, l, M.y1 + VT.HAND + y];
      if (md === 'g' && M.toff) return [M.toff[0], M.toff[1], surf(M.toff[0]) + VT.FOOT + y]; const ss = (md === 'g' ? M.sP : M.sL) + a; return [ss, l, surf(ss) + VT.FOOT + y]; };
    // side: the limb drawn; own: the key name her start pose has for it; auth: the authored key that drives it (swapped when mirrored)
    const limb = (own, auth) => { const xs = [], A = [[], [], []];
      K.forEach((k, i) => { const key = i ? k[auth] : k[own]; if (!key) return; const pt = at(key, i); xs.push(fs[i]); A[0].push(pt[0]); A[1].push(pt[1]); A[2].push(pt[2]); });
      return xs.length > 1 ? [vtCurve(xs, A[0], f), vtCurve(xs, A[1], f), vtCurve(xs, A[2], f)] : null; };
    const wx = (a) => (a[0] + M.sn) * M.fx + (M.l0 + a[1]) * M.rx, wz = (a) => (a[0] + M.sn) * M.fz + (M.l0 + a[1]) * M.rz;
    const Fx = Math.sin(P.yaw), Fz = Math.cos(P.yaw), Rx = -Fz, Rz = Fx, sw = (k) => (sg > 0 ? k : k[0] + (k[1] === 'R' ? 'L' : 'R'));
    // the feet: never under what is beneath them
    for (const side of ['R', 'L']) {
      const a = limb('f' + side, sw('f' + side)); if (!a) continue;
      a[2] = Math.max(a[2], surf(a[0]) + VT.FOOT + (a[0] > -0.3 && a[0] < M.D + 0.3 ? 0.05 : 0)); // (over the top: the trousers' flare clear of it too)
      const dx = wx(a) - P.x, dz = wz(a) - P.z; q['f' + side + 'x'] = (dx * Rx + dz * Rz) / sc; q['f' + side + 'z'] = (dx * Fx + dz * Fz) / sc; q['f' + side + 'y'] = (a[2] - P.y) / sc; }
    // the hands: the planted one(s) on their mark; the free one on the saya (A, sheathed) or carrying the drawn blade back
    rigTorso(P, _veeTorso, q);
    const hand = (side) => { const a = limb('h' + side, sw('h' + side)); if (!a) return false; const hk = this.vaultHandLift(P, side, V);
      a[2] += hk - VT.HAND; if (a[0] > M.sH - 0.3 && a[0] < M.D + 0.1) a[2] = Math.max(a[2], M.y1 + hk);
      _vtA.set(wx(a), a[2], wz(a)); this.handChannels(P, q, _veeTorso, side, _vtA, 1); return true; };
    const pl = sg > 0 ? 'R' : 'L', fr = sg > 0 ? 'L' : 'R';
    hand(pl); const both = VT[M.draft][0].hL && P.vGrip === VG.SHEATH && hand(fr);
    if (!both) {
      if (P.vGrip === VG.SHEATH) this.sayaHand(P, q, _veeTorso, 1, 0.02);
      else this.mixPose(q, { rR: 0.42, aR: d2r(150), yR: -0.3, eR: d2r(18), bY: d2r(P.vGrip === VG.REV ? 182 : 168), bP: d2r(P.vGrip === VG.REV ? 50 : 18), bR: d2r(90) }, 1);
    }
    // a planted arm's elbow up and back over the hand, out a little (a push, not a hang)
    const plantK = sstep(0.6, 1, f) * (1 - sstep(2, 2.4, f));
    if (plantK > 0) { this.elbowTo(P, q, pl, [sg * 0.45, 0.55, -0.7], plantK); if (both) this.elbowTo(P, q, fr, [-sg * 0.45, 0.55, -0.7], plantK); }
    return q;
  },
});

// ── A, the speed vault, round 2 (2026-12-10; the director on round 1: "her legs just breach into her rib cage", and on an old move: "pre
// programmed/scripted, not procedural"). No path keyed on a spline: her hips fly. The take-off (svTake, by her speed) gives them a drive
// forward and low (vy0), one open palm lands flat on the near half of the top and pushes (ap, at least SV.AP_MIN of her weight, up only),
// it lets go as her hips pass it, and from there she falls under the game's gravity until her hips reach the height her stride takes her
// at (hyT, the one she took off at) and movement.js onLand lands her: the run's own entry, her real speed, the one-rule brake. Solved
// once (svPlan) so that the hips top out over the far half (SV.CLEAR over the top) and come down past the far edge; svStep flies it
// closed-form. Her body (svPose): the spine (_vee) leaned 45-60 deg and rolled ~60 onto the planting arm, the hips turned and the legs swept
// open past the outside of that arm, never under her chest; the chest snapping up as they swing down; her face on where she will land.
// The planted hand is a flat open palm held in the world (P.vPalm, dress-figure.js), solved in the same tick as her body. Drawn: the left palm.
const SV = {
  G: 30, // the vault's gravity: the game's (MV.GRAV), what her jumps rise under
  CLEAR: [0.34, 0.28], // the hips over the top at their highest, a jog .. a sprint (m; her flared trousers need the upper end of a real vault's)
  LOSS: 0.04, // the speed the plant takes (its push turned up)
  AP_MIN: 0.35, // the palm bears at least this share of her weight while it is down
  WRIST: 0.03, // the wrist over the surface with the open palm flat on it (the hand's heel at her 0.74 scale; r5: 0.027 left its heel 2 mm in the top)
  PAST: 0.3, // the hips past the far edge at the earliest landing (r3: sooner; the trailing leg is held over the top till it is past, svPose)
  DEPTH: 1.6, // the deepest top she speed-vaults (a deeper one is not a hurdle)
  V_MIN: 4.5, // the least speed she speed-vaults from (m/s)
  FOOT: 0.1, // the ankle over a surface with the sole on it
  FLARE: 0.1, // and over the top in flight (0.2 lifted the legs into her ribs at a jog, no less of the flare in the top)
  REACH_H: 0.34, // the hips over the top at most as the palm lands (her arm's reach down to it, the chest pitched ~50 deg)
  // the feet from the hips, [phase, forward, toward the planting side, up] (m; the vault's frame: its face's normal, across it, up). The
  // free side's leg is the top one, the planting side's the bottom: both swept open to the free side past the outside of the planting arm,
  // the top one leading; the bottom one catches the floor (its last key is solved from the landing height)
  // r3 (Neon on r2: "a mermaid tail", "an invisible chair"): a scissor, the top leg leading forward and out, the bottom one trailing back and
  // out (~55 deg between the thighs over the top); off the top the lead punches down under her hips to catch the floor (its last key: the
  // landing height) and the trail stays swept behind, bent: a stride's catch, never two feet side by side in front of her
  TOP: [[0.5, 0.08, -0.1, -0.38], [1, 0.22, -0.4, -0.28], [1.5, 0.46, -0.7, -0.12], [2, 0.42, -0.6, -0.24], [2.5, 0.38, -0.12, -0.68], [2.85, 0.12, -0.04, null]],
  // (r5: the lead driven up under her hips first, a knee drive, and forward over the top only once it is up there: it no longer reaches the
  // face 0.6 m ahead of her hips, still low)
  BOT: [[0.5, -0.55, -0.1, -0.74], [1, -0.46, -0.36, -0.52], [1.5, -0.32, -0.66, -0.2], [2, -0.28, -0.5, -0.3], [2.5, -0.1, -0.2, -0.4], [3, -0.2, 0.04, -0.6]], // (r5: the trail tucked forward under her over the far edge, then back into her stride),
  POP: 0.12,
  CATCH: 0.12,
  HO_V: 0.03, // the hips' fall a frame at most out of the touchdown into the stride (m) // the hips over the stride's own height as the lead boot touches down (m: its knee ~25-35 deg, not a sit) // a foot's motion against the hips changes by at most this much from one frame to the next (m; a sprint's own ~0.1)
  LEG_MIN: 0.85, LAT_MIN: 0.7, FOOT_V: 22, // (a foot lifted over the top: the leg at least this much of its length, swung out to the free side at least this far (sin))
  // the planting hand from the palm's mark before it lands [phase, forward, toward the planting side, up], and from the hips after it lets go
  REACH: [[0.5, -0.3, 0.02, 0.3], [0.78, -0.08, 0, 0.07], [0.9, 0, 0, 0]], // (r5: on its mark a frame before it bears her weight (tP): flat once it is there, never sliding into it)
  AFTER: [[2.5, 0.3, 0.3, 0.5], [3, 0.26, 0.24, 0.4]],
  PALM_OUT: 0.4, // the palm's mark out from her line toward the planting side (m: under the shoulder of a body tilted onto that arm)
  // the body by phase, in the world (deg; the vault's frame): how far the lumbar and the chest tilt forward (lF, cF) and over onto the
  // planting arm (lS, cS); the pelvis' heading turned to the free side (yaw: the legs come out of its front, so they point where it faces,
  // forward and out past the planting arm, never under the chest), the chest's heading (cYaw: back near her line, the twist between them
  // spread up the spine), the pelvis' roll (pel: the planting side's hip down, the top leg over the bottom) and its pitch (pp, rad).
  // 2026-12-10 r3: the hips lead and the chest stays up over the planting arm (a 45-55 deg tilt, mostly sideways), the legs out in front of
  // the pelvis: hip and thigh ~110-120 deg apart, never the 40 deg fold of r2's 50 deg forward lean over legs pointing forward
  // r3: laid over onto the planting arm as a blade (the sprint's ~62 deg over and ~26 forward; SCALE by speed: a jog less, an ultra sprint
  // more), the pelvis rolled with it so the legs leave it out to the free side, not forward under the chest; off the top the body rights to a
  // runner's ~30 deg forward for the catch
  BODY: { f: [1, 1.5, 2, 2.5, 3], lF: [20, 20, 18, 24, 26], lS: [24, 44, 42, 12, 0], cF: [24, 26, 24, 30, 30], cS: [34, 62, 58, 16, 0],
    yaw: [8, 12, 12, 6, 0], cYaw: [4, 6, 6, 2, 0], pel: [26, 52, 50, 14, 0], pp: [0.06, 0.04, 0.04, 0.1, 0.14] },
  SCALE: [0.74, 1, 0.26], // the tilt and the pelvis' roll over the top x: a jog, the sprint, + per the ultra's share (kU)
  TILT_MAX: 84, // the torso's tilt from upright at most (deg)
};
const _svH = new THREE.Vector3(), _svF = new THREE.Vector3(), _svG = new THREE.Vector3(), _svA = new THREE.Vector3(), _svB = new THREE.Vector3(), _svC = new THREE.Vector3(), _svD = new THREE.Vector3(), _svE = new THREE.Vector3();
const svKeys = (K, f, c) => vtCurve(K.map((k) => k[0]), K.map((k) => k[c]), f);
Object.assign(VeeMove, {
  SV,
  // the take-off's distance from the face by her speed: 0.9 m at a jog, 1.2 at the sprint, 1.6 from ~16 m/s
  svTake(v, h = 0.6) { return clamp(0.98 + (v - MV.RUN) * 0.0745, 0.88, 1.66) + 0.32 * clamp01((h - 0.6) / 0.6); }, // (r5: a taller top further out, +0.16 m at 0.9, +0.32 at 1.2: the rise spread over the approach, the boots over the near edge in time) // (her reach to it: she leaves the floor ~0.08 m nearer, a frame's run)
  // the approach, the last ~13 frames before the take-off: the planting arm comes forward and the body tips and sinks a little into it
  svGather(P, p, m, v) {
    if (!P.onGround || P.state !== 'free' || !(P.sprint || P.rush) || v < 4 || !P.vaultSeen) return;
    const far = v * 0.22, h = P.vaultSeen(this.vaultReach(P, v) + far, null), reach = h ? this.svTake(v, h.b.y1 - P.y) - (P.r || 0.3) : 0; if (!h || h.t < reach || h.t > reach + far) return;
    const g = Ease.inOutSine(clamp01(1 - (h.t - reach) / far)); if (g <= 0) return;
    const sg = this.svSide(P, h.b, h.n); if (!sg) return; const pl = sg > 0 ? 'R' : 'L';
    this.mixPose(p, { ['r' + pl]: 0.4, ['a' + pl]: d2r(sg * 12), ['y' + pl]: -0.16 }, g * 0.6);
    p.lean += d2r(8) * g; p.hy -= 0.04 * g;
  },
  // the planting side (+1 the right palm, the legs swept out to her left): the right sheathed, the left drawn (the sword in her right hand);
  // the other side when the room the legs sweep through, past the top and out to that side, is not clear (a crate against the hurdle, a
  // wall); 0 when neither is (sheathed) or hers is not (drawn): no speed vault then, the mantle climbs it
  svSide(P, b, n) {
    const fx = -n[0], fz = -n[1], rx = -fz, rz = fx, cs = [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]].map(([x, z]) => x * fx + z * fz);
    const sn = Math.min(...cs), D = Math.max(...cs) - sn, l = P.x * rx + P.z * rz, y1 = b.y1, S = [-0.6, -0.35, -0.12];
    for (let s = 0.1; s < D; s += 0.25) S.push(s); S.push(D + 0.12, D + 0.35, D + 0.6);
    const clear = (sg) => { for (const s of S) for (const lat of [0.3, 0.6, 0.9]) { const L = l - sg * lat, x = (sn + s) * fx + L * rx, z = (sn + s) * fz + L * rz;
      for (const y of [y1 + 0.05, y1 + 0.3, Math.max(P.y + 0.3, y1 - 0.2)]) { if (y < y1 && s > 0 && s < D) continue; if (World.solidAt(x, y, z)) return false; } } return true; };
    const pref = P.vGrip === VG.SHEATH ? 1 : -1;
    return clear(pref) ? pref : P.vGrip === VG.SHEATH && clear(-pref) ? -pref : 0;
  },
  // her joints as the vault's frame sees them from the hips: [forward, right, up]
  svRel(J, k, M, out) { const dx = J[k].x - J.hip.x, dz = J[k].z - J.hip.z; out[0] = dx * M.fx + dz * M.fz; out[1] = dx * M.rx + dz * M.rz; out[2] = J[k].y - J.hip.y; return out; },
  // the flight, planned once off the hurdle met on its face n: null if it is not one to speed-vault
  svPlan(P, b, n, jumped) {
    const fx = -n[0], fz = -n[1], rx = -fz, rz = fx, sc = P.scale || 1, g = SV.G, J = P.J;
    const cs = [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]].map(([x, z]) => x * fx + z * fz), sn = Math.min(...cs), D = Math.max(...cs) - sn;
    if (D > SV.DEPTH || !J) return null;
    const s0 = P.x * fx + P.z * fz - sn, l0 = P.x * rx + P.z * rz, sp = Math.hypot(P.vx, P.vz), v0 = Math.max(sp, P.preV || 0), vh = Math.max(v0, 3.2);
    if (v0 < SV.V_MIN) return null; // (from a walk or a stand it is a climb: the mantle)
    if (!jumped && -s0 > this.svTake(v0, b.y1 - P.y) + v0 / 60) return null; // (r5: not yet: the take-off for this top's height is further on)
    const aF = Math.atan2(fx, fz), da = wrapAngle((sp > 0.5 ? Math.atan2(P.vx, P.vz) : P.yaw) - aF); if (Math.abs(da) > d2r(50)) return null;
    const k = sstep(4, MV.SPRINT, v0), kU = sstep(MV.SPRINT + 1, 22, v0), sg = this.svSide(P, b, n); if (!sg) return null;
    const y0 = P.y, y1 = b.y1, Y0 = J.hip.y, hyT = clamp((Y0 - y0) / sc - BUILD.vee.hipH, -0.16, 0.02);
    // the palm on the near half of the top (further on, the slower she comes: its support carries her further), the hips behind it as it lands
    const palmS = clamp(lerp(0.42, 0.32, k), 0.18, D / 4), sP = Math.max(palmS - 0.45, s0 + 0.12), sR = palmS + 0.42; // (the arm's reach at both ends: the hips 0.45 m short of the palm as it lands (r5: near its quarter), the chest still forward over it; let go 0.3 past, the shoulder over the hips and the arm swung back)
    // the drive: her line turned in from her heading onto the face's normal by the plant (a function of how far along she is), no turn on its first frame
    let s = s0, l = l0, tP = 0; const h = 1 / 600;
    while (s < sP && tP < 1) { const a = da * (1 - sstep(s0, sP, s)); s += vh * Math.cos(a) * h; l -= vh * Math.sin(a) * h; tP += h; }
    const vOut = vh * (1 - SV.LOSS), Tp = (sR - sP) / (vh * (1 - SV.LOSS / 2)), tR = tP + Tp;
    // the far side: where her hips come down to her stride's height, past the far edge
    const sF = D + 1.2, y2 = World.groundAt((sn + sF) * fx + l * rx, (sn + sF) * fz + l * rz, y0 + 0.4), hL = y2 + (BUILD.vee.hipH + hyT + SV.CATCH + 0.04 * k * (1 - kU)) * sc; // (r3: down on the lead boot's ball with that leg near straight, the stride's own height CATCH under: the run's entry sinks her into it)
    const sA = sR + 0.02, tF = Math.max(0, (D + SV.PAST - sR) / vOut);
    let vyR = g * (sA - sR) / vOut;
    let yR = Math.max(y1 + lerp(SV.CLEAR[0], SV.CLEAR[1], k) - 0.02 * kU - vyR * vyR / (2 * g), hL - vyR * tF + 0.5 * g * tF * tF);
    // the take-off's lift and the palm's push that put the hips there (two straight lines in vy0 and ac: the hand's net up, ap - g)
    let vy0 = (yR - Y0 + 0.5 * g * tP * (tP + Tp) - 0.5 * Tp * vyR) / (tP + 0.5 * Tp), ac = (vyR - vy0 + g * tP) / Tp;
    if (ac + g < SV.AP_MIN * g) { ac = (SV.AP_MIN - 1) * g; vy0 = (yR - Y0 + 0.5 * g * tP * tP + g * tP * Tp - 0.5 * ac * Tp * Tp) / (tP + Tp); vyR = vy0 - g * tP + ac * Tp; }
    if (vy0 < 0) { vy0 = 0; ac = 2 * (yR - Y0 + 0.5 * g * tP * tP + g * tP * Tp) / (Tp * Tp); vyR = -g * tP + ac * Tp; }
    // the palm must reach the top: the hips no higher at the plant than her arm and a ~50 deg dive allow (a low top under a running body: a
    // lower drive in, and the palm's push does the lifting; never a push down off the floor)
    let yP = Y0 + vy0 * tP - 0.5 * g * tP * tP; const yPmax = lerp(y1 + SV.REACH_H * sc, Math.min(y1 + SV.REACH_H * sc, Math.max(Y0 + 0.03, y1 + 0.14 * sc)), kU); // (r4: an ultra sprint keeps its low drive into the plant: the palm's push lifts her)
    if (yP > yPmax) { // the push then lifts her only as far as the clearance's apex needs (vyR: the root of apex(vyR) = yC), never more than the plan's release
      vy0 = Math.max(0, (yPmax - Y0 + 0.5 * g * tP * tP) / tP); yP = Y0 + vy0 * tP - 0.5 * g * tP * tP; const vP = vy0 - g * tP, yC = y1 + lerp(SV.CLEAR[0], SV.CLEAR[1], k) - 0.02 * kU;
      const B = 0.5 * Tp, C = yP + 0.5 * Tp * vP - yC, need = (-B + Math.sqrt(Math.max(0, B * B - 2 * C / g))) * g;
      const needF = (hL + 0.5 * g * tF * tF - yP - 0.5 * vP * Tp) / (tF + 0.5 * Tp); // (and her hips still at her stride's height past the far edge)
      vyR = Math.max(need, needF, vP); ac = (vyR - vP) / Tp; yR = yP + 0.5 * (vP + vyR) * Tp; }
    if (vy0 > 9) return null; // (a hop, not a vault)
    const vyP = vy0 - g * tP;
    const tD = (vyR + Math.sqrt(Math.max(0, vyR * vyR + 2 * g * (yR - hL)))) / g, tL = tR + tD;
    // the take-off foot: the one down in her stride (held where it stands till the leg is long); the hips' world frame at the start
    const run = P.vm && P.vm.run && P.vm.run.active ? P.vm.run : null, dn = run && run.feet.find((q) => q.down);
    // (r4: she leaves the floor off a boot that is on it: in her stride's flight, both boots up, she runs on up to 0.35 m nearer for the next
    // contact; never a take-off out of the air, its two legs folded under her)
    if (run && !dn && Math.min(J.ftR.y, J.ftL.y) - y0 > 0.2 && -s0 > this.svTake(v0, y1 - y0) - 0.35) return null;
    const tf = Math.abs(J.ftR.y - J.ftL.y) > 0.03 ? (J.ftR.y < J.ftL.y ? 'R' : 'L') : dn ? dn.side : J.ftR.y < J.ftL.y ? 'R' : 'L'; // (r4: the boot on or nearest the ground drives)
    const pv = P.vm && P.vm.svPrev && P.time - P.vm.svPrev.t < 0.03 ? P.vm.svPrev : null, M0 = { fx, fz, rx, rz };
    const start = {}, vel = {};
    for (const c of ['ftR', 'ftL', 'haR', 'haL']) { start[c] = this.svRel(J, c, M0, []); vel[c] = [0, 0, 0];
      if (pv) { const dt = Math.max(1e-3, P.time - pv.t); for (let i = 0; i < 3; i++) vel[c][i] = (start[c][i] - (i === 0 ? (pv[c].x - pv.hip.x) * fx + (pv[c].z - pv.hip.z) * fz : i === 1 ? (pv[c].x - pv.hip.x) * rx + (pv[c].z - pv.hip.z) * rz : pv[c].y - pv.hip.y)) / dt; } }
    // her body as drawn at the take-off, in the vault's frame (deg): the lumbar's and the chest's tilt forward and to her right, the pelvis'
    // and the chest's headings (+ to her left), the pelvis' roll and pitch; the keys start from exactly these
    const L = P.vm && P.vm.lastVee && P.time - P.vm.lastVee.t <= 0.06 ? P.vm.lastVee : null, r2d = 180 / Math.PI, G = J.spineSeg;
    const tiF = (u) => Math.atan2(u.x * fx + u.z * fz, u.y) * r2d, tiS = (u) => Math.asin(clamp(u.x * rx + u.z * rz, -1, 1)) * r2d, hd = (w) => wrapAngle(Math.atan2(w.x, w.z) - aF) * r2d;
    const lu = G ? G.lumbarUp : J.torsoUp, cu = G ? G.chestUp : J.torsoUp;
    const sp0 = { lF: tiF(lu), lS: tiS(lu), cF: tiF(cu), cS: tiS(cu), yaw: G ? hd(G.pelvFwd) : wrapAngle(P.yaw + (P.anim.pose.yaw || 0) - aF) * r2d, cYaw: G ? hd(G.chestFwd) : hd(J.cF),
      pel: -(P.anim.pose.pR || 0) * r2d, pp: L ? L.pelvisPitch : 0, headRoll: L ? L.headRoll || 0 : 0, shRF: L ? L.shRF || 0 : 0, shLF: L ? L.shLF || 0 : 0 };
    const snap = {}; copyPose(P.anim.pose, snap);
    const pl = sg > 0 ? 'R' : 'L', palm = [(sn + palmS) * fx + (l + sg * SV.PALM_OUT) * rx, y1, (sn + palmS) * fz + (l + sg * SV.PALM_OUT) * rz];
    return { draft: 'A', phys: true, vault: true, carry: true, fx, fz, rx, rz, nx: fx, nz: fz, sn, D, s0, l0, y0, y1, y2, Y0, hyT, hL, sg, pl, fr: tf === 'R' ? 'L' : 'R', k, kU, // (r4: the lead (TOP keys) is the leg swinging through as she leaves the floor; the drive leg trails)
     
      da, aF, sP, sR, palmS, palm, tP, Tp, tR, tL, vh, vOut, vy0, vyP, yP, ac, vyR, yR, t: 0, hipY: Y0, s: s0, l: l0, sp: v0, v0, exit: vOut, T: tL, tf, tfOff: null,
      ftW: [J['ft' + tf].x, J['ft' + tf].y, J['ft' + tf].z], start, vel, snap, sp0, face0: [J.faceF.x, J.faceF.y, J.faceF.z], fs0: P.faceSpine || 0,
      kR0: snap.kR || 0, kL0: snap.kL || 0, t0: P.time, tIn: clamp(0.5 / Math.max(v0, 4), 0.04, 0.1), jumped: !!jumped, planted: false, pulled: false };
  },
  // the hips' height and vertical speed t after the take-off (closed form: the drive, the palm's push, the fall)
  svHip(M, t) {
    const g = SV.G;
    if (t <= M.tP) return [M.Y0 + M.vy0 * t - 0.5 * g * t * t, M.vy0 - g * t];
    if (t <= M.tR) { const u = t - M.tP; return [M.yP + M.vyP * u + 0.5 * M.ac * u * u, M.vyP + M.ac * u]; }
    const u = t - M.tR; return [M.yR + M.vyR * u - 0.5 * g * u * u, M.vyR - g * u];
  },
  // (r5) a hand's or a foot's largest move against her hips in a frame: ~1.5x her own run's at that speed (her run's: ~12 cm at a jog, ~18 at
  // the sprint, ~30 at an ultra sprint)
  svStepMax(M) { return 0.18 + 0.027 * Math.max(0, M.vh - MV.RUN); },
  svPhase(M, t) { return t < M.tP ? t / M.tP : t < M.tR ? 1 + (t - M.tP) / M.Tp : 2 + (t - M.tR) / Math.max(0.02, M.tL - M.tR); },
  // one frame of the flight (movement.js stateVaultDraft): her root under her hips, her speed along her line; down at her stride's height
  svStep(P, M, dt) {
    M.t += dt; const t = M.t, sc = P.scale || 1;
    const a = M.da * (1 - sstep(M.s0, M.sP, M.s)), v = t < M.tP ? M.vh : t < M.tR ? lerp(M.vh, M.vOut, (t - M.tP) / M.Tp) : M.vOut;
    M.s += v * Math.cos(a) * dt; M.l -= v * Math.sin(a) * dt; M.sp = v;
    const ux = Math.cos(a) * M.fx - Math.sin(a) * M.rx, uz = Math.cos(a) * M.fz - Math.sin(a) * M.rz;
    P.x = (M.s + M.sn) * M.fx + M.l * M.rx; P.z = (M.s + M.sn) * M.fz + M.l * M.rz; P.vx = ux * v; P.vz = uz * v;
    P.yaw += wrapAngle(Math.atan2(ux, uz) - P.yaw) * Math.min(1, 16 * dt); // (her facing turns onto her line over the drive: never a snap)
    let [hy, vy] = this.svHip(M, t);
    // (r5: off a tall top she drives down past the far edge: more than gravity once her hips are past it, so the far edge to the touchdown is
    // 3-5 frames, not a 7-13 frame float; tL moved to match, the phase's keys land with her)
    const GX = SV.G * 0.9 * sstep(0.95, 1.2, M.y1 - M.y2);
    if (GX > 0 && M.tE == null && M.s > M.D && t > M.tR) { M.tE = t; let u = 0, y = hy; while (u < 1 && y > M.hL) { u += 1 / 600; y = this.svHip(M, t + u)[0] - 0.5 * GX * u * u; } M.tL = t + u; }
    if (M.tE != null) { const u = t - M.tE; hy -= 0.5 * GX * u * u; vy -= GX * u; }
    M.hipY = hy;
    const floor = World.groundAt(P.x, P.z, P.y + 0.05); // (under her root: inside the hurdle, the floor)
    P.y = Math.max(floor, hy - (BUILD.vee.hipH + M.hyT) * sc); P.vy = vy;
    if (!M.planted && t >= M.tP) { M.planted = true; Cam.kickDir(0, -1, 0, 0.25); Sound.say('vault'); FX.dust(M.palm[0], M.y1 + 0.02, M.palm[2], 2, { speed: 0.5, size: [0.06, 0.13], life: [0.12, 0.25], up: 0.3 }); } // (r3: a palm's puff, not a cloud under her hips) // (no squash: it shrinks her drawn body toward her feet, the palm 6 cm into the top)
    if (!M.pulled && t >= M.tR) { M.pulled = true; Cam.kickDir(0, 0.35, 0, 0.35); FX.ghost(P, '#e8f6ff', 0.25, 0.15); }
    // down: past the far edge, her hips at her stride's height over the floor there (over the top her feet are held clear of it: svPose); or,
    // come down short, on the top itself
    const gH = World.groundAt(P.x, P.z, hy), low = hy - (BUILD.vee.hipH + M.hyT + SV.CATCH + 0.04 * M.k * (1 - M.kU)) * sc, land = t > M.tR && vy < 0 && (M.s > M.D + 0.1 ? low <= gH : hy < M.y1 + 0.12);
    if (land || t > M.tL + 0.6) {
      P.state = 'free'; P.anim.clip = null; P.anim.done = true; P.vaultAt = P.time; // (the stride takes her from here, from her last drawn pose)
      if (land) { P.y = gH; P.onGround = true; P.svLandAt = P.time; if (P.vm) P.vm.svCatch = { lead: M.fr, t: P.time }; // (the stride starts on the lead boot just down: vee-gait.js runState)
        P.vy = vy; P.touchSurface(); P.onLand(-vy); }
      else P.onGround = false;
      P.vy = land ? 0 : vy; P.vPalm = null;
      if (land && (P.slideArmed || Input.held('slide')) && Unlocks.go('slide')) { P.slideArmed = false; P.startSlide([ux, uz]); }
    }
  },
  // r4: the first frames after the touchdown: her hips held where the vault set them down and eased to the stride's at most HO_V a frame
  // (the stride's entry would drop them ~10 cm in one): the lead boot planted by the stride, its knee straightening with them
  svHandoff(P, p, M, dt) {
    const sc = P.scale || 1, h = M.ho || (M.ho = { hy: (M.hipY - P.y) / sc - BUILD.vee.hipH, t: P.time, done: false });
    // (r5: the trailing boot the stride swings through still over the far corner: lifted clear of it, its flare too, never through it)
    const cy = Math.cos(P.yaw), sy = Math.sin(P.yaw);
    for (const k of ['R', 'L']) { const fx = (p['f' + k + 'x'] || 0) * sc, fz = (p['f' + k + 'z'] || 0) * sc, wx = P.x - fx * cy + fz * sy, wz = P.z + fx * sy + fz * cy, ss = wx * M.fx + wz * M.fz - M.sn;
      const yMin = M.y1 + SV.FOOT + SV.FLARE - P.y; if (!(ss > M.D * 0.5 && ss < M.D + 0.2 && (p['f' + k + 'y'] || 0) * sc < yMin)) continue;
      p['f' + k + 'y'] = yMin / sc; const L = (BUILD.vee.th + BUILD.vee.sh) * sc * 0.97, dy = (BUILD.vee.hipH + (p.hy || 0)) * sc - yMin, rh = Math.sqrt(Math.max(0, L * L - dy * dy)), n = Math.hypot(fx, fz); // (and in its leg's reach: drawn in under her)
      if (n > rh) { p['f' + k + 'x'] *= rh / n; p['f' + k + 'z'] *= rh / n; } }
    if (h.done) return; // (her hips where the vault left them, over the floor she is now on)
    const want = p.hy || 0; h.want = want;
    if (P.time > h.t) { const mx = SV.HO_V / sc * (P.time - h.t) * 60; h.t = P.time; h.hy += clamp(want - h.hy, -mx, mx); if (Math.abs(want - h.hy) < 0.002) h.done = true; } // (once a tick: this layer may run twice in one)
    p.hy = h.hy;
  },
  svLayer(P, p, m, M, dt) {
    const q = this.svPose(P, M); if (!q) return;
    copyPose(q, p); p._vee = q._vee; this.keepVee(P, p, q._vee, false); // (the spine she lands with: the run's entry starts from it, vee-gait.js runState spineFrom)
  },
  // the body at time M.t: the spine and the hips' turn by phase; the feet and the planting hand placed in the world and given to the rig
  svPose(P, M) {
    const t = M.t, f = this.svPhase(M, t), sc = P.scale || 1, sg = M.sg, B = SV.BODY, S0 = M.sp0, r2d = Math.PI / 180;
    const q = M.q || (M.q = {}); copyPose(M.snap, q);
    // a key by phase from her start (sd: the keys' sign; the start's tilts are to her right and its headings to her left: the planting side is
    // her right when sg = 1, the free side her left)
    const SS = lerp(SV.SCALE[0], SV.SCALE[1], M.k) + SV.SCALE[2] * M.kU, ch = (c, sd, sc2) => vtCurve([0, ...B.f], [S0[c], ...B[c].map((x, i) => x * sd * (sc2 && B.f[i] <= 2 ? SS : 1))], f);
    const T = { lF: ch('lF', 1, 1), lS: ch('lS', sg, 1), cF: ch('cF', 1, 1), cS: ch('cS', sg, 1) }, yaw = ch('yaw', sg), cYaw = ch('cYaw', sg), pel = ch('pel', sg, 1), pp = ch('pp', 1), uIn = clamp01(t / 0.12);
    // the headings: the pelvis' (aY), the chest's (cY), the lumbar halfway (the twist spread up the spine)
    const aY = M.aF + yaw * r2d, cY = M.aF + cYaw * r2d, lY = aY + wrapAngle(cY - aY) * 0.5;
    q.hx = q.hz = 0; q.flip = 0; q.grip = 0; q.sR = q.sL = 0; q.pR = -pel * r2d;
    q.yaw = wrapAngle(aY - P.yaw); q.cYaw = wrapAngle(cY - lY);
    q.hy = (M.hipY - P.y) / sc - BUILD.vee.hipH;
    const vee = q._vee = { pelvisPitch: pp, lumbarPitch: 0, lumbarRoll: 0, lumbarYaw: wrapAngle(lY - aY), chestPitch: 0, chestRoll: 0, chestYaw: 0,
      headRoll: lerp(S0.headRoll, 0, uIn), shRF: lerp(S0.shRF, 0, uIn), shLF: lerp(S0.shLF, 0, uIn), armSoft: 0.01 };
    // a tilt in the world (deg forward, deg to her right) as the rig's pitch and roll about a heading Y (rig.js veeBasis: pitched, then rolled)
    const toPR = (tf, ts, Y) => { const a = tf * r2d, b = ts * r2d, cb = Math.cos(b), ux = M.fx * Math.sin(a) * cb + M.rx * Math.sin(b), uz = M.fz * Math.sin(a) * cb + M.rz * Math.sin(b);
      return [Math.atan2(ux * Math.sin(Y) + uz * Math.cos(Y), Math.cos(a) * cb), Math.asin(clamp(-ux * Math.cos(Y) + uz * Math.sin(Y), -1, 1))]; };
    // (the pitch in the channels, as the run's own blend reads them on the way out: finishRun moves them back into the spine)
    const setT = (lF, lS, cF, cS) => { const [lp, lr] = toPR(lF, lS, lY), [cp, cr] = toPR(cF, cS, cY); q.lean = lp; q.roll = lr; q.cLean = cp - lp; vee.chestRoll = cr - lr; };
    const tilt = (a, b) => Math.acos(clamp(Math.cos(a * r2d) * Math.cos(b * r2d), -1, 1)) / r2d;
    // the hips in the world and the vault's frame
    const hx = P.x, hz = P.z, hy = M.hipY, F = [M.fx, M.fz], R = [M.rx, M.rz];
    const toW = (rel, out) => out.set(hx + rel[0] * F[0] + rel[1] * R[0], hy + rel[2], hz + rel[0] * F[1] + rel[1] * R[1]);
    const sAt = (w) => w.x * M.fx + w.z * M.fz - M.sn;
    const surf = (ss) => (ss > -0.18 && ss < M.D + 0.18 ? M.y1 : ss < M.D / 2 ? M.y0 : M.y2);
    // the start carried on at the speed it had, slowing to a stop over tIn (no frame of hers stands still), then the keys from it
    const tIn = Math.min(t, M.tIn), kk = tIn * (1 - 0.5 * tIn / M.tIn), st = (c) => M.start[c].map((v, i) => v + M.vel[c][i] * kk);
    const lim = (c, keys, lastUp) => { const s0 = st(c), K = [[0, s0[0], s0[1], s0[2]], ...keys.map((k) => [k[0], k[1], k[2] * sg, k[3] == null ? lastUp : k[3]])]; return [svKeys(K, f, 1), svKeys(K, f, 2), svKeys(K, f, 3)]; };
    const Fx = Math.sin(P.yaw), Fz = Math.cos(P.yaw), Rx = -Fz, Rz = Fx;
    // the feet: the take-off foot held where it stands till her leg is long, then into its sweep; none ever under what is beneath it
    const landUp = -(M.hL - M.y2) + SV.FOOT;
    // the planting hand: from where it was, down onto its mark (fingers forward, a little out), held there, let go into the body's swing
    const pl = M.pl, fr = M.fr, PW = M.palm, wristY = SV.WRIST * sc;
    const h0 = st('ha' + pl), hw = toW(h0, _svA), hr = [(hw.x - PW[0]) * M.fx + (hw.z - PW[2]) * M.fz, (hw.x - PW[0]) * M.rx + (hw.z - PW[2]) * M.rz, hw.y - (PW[1] + wristY)];
    const KR = [[0, ...hr], ...SV.REACH.map((k) => [k[0], k[1], k[2] * sg, k[3]])], ff = Math.min(f, 1);
    const pr = [svKeys(KR, ff, 1), svKeys(KR, ff, 2), svKeys(KR, ff, 3)];
    const hand = (M.hand || (M.hand = new THREE.Vector3())).set(PW[0] + pr[0] * M.fx + pr[1] * M.rx, PW[1] + wristY + pr[2], PW[2] + pr[0] * M.fz + pr[1] * M.rz);
    // (r3: let go early, fh, the moment her shoulder can no longer reach the palm where it lies: never dragged across the top)
    const fh = M.palmOff != null ? Math.max(f, 2 + (t - M.palmOff) * 4.5) : f;
    if (fh > 2) { const KA = [[2, 0, 0.06 * sg, 0.12], ...SV.AFTER.map((k) => [k[0], k[1], k[2] * sg, k[3]])], ar = [svKeys(KA, fh, 1), svKeys(KA, fh, 2), svKeys(KA, fh, 3)];
      const lift = Math.min(0.14, (t - Math.min(M.tR, M.palmOff ?? M.tR)) * 1.4), body = toW(ar, _svD), w = sstep(2, 2.45, fh); hand.y += lift; hand.lerp(body, w); }
    // the reach: while the palm comes down and is down, her body tilts on toward it (over onto the planting arm, forward if it is ahead) until
    // the planting shoulder is within the arm of it; never past TILT_MAX
    // (how much more it needs is found in steps; what is drawn follows that at most ~5 deg a frame, inside an envelope over the reach and the
    // push: a tilt that never jumps)
    const sw = BUILD.vee.sw * sc, armL = (BUILD.vee.ua + BUILD.vee.fa) * sc * 0.96, rk = sstep(0.35, 0.85, f) * (1 - sstep(2, 2.45, f));
    let e = 0, dF = M.dF ?? 0, dR = M.dR ?? sg;
    const apply = (x) => setT(T.lF + 0.6 * x * dF, T.lS + 0.6 * x * dR, T.cF + x * dF, T.cS + x * dR);
    if (f > 0.2 && f < 2.5) for (let it = 0; it < 6; it++) {
      apply(e); rigTorso(P, _veeTorso, q); const G = _veeTorso.spineSeg, sh = _svB.copy(_veeTorso.neck).addScaledVector(_veeTorso.torsoUp, -0.05 * sc).addScaledVector(G.chestRt, sg * sw);
      const d = sh.distanceTo(hand) - armL; if (d <= 0.002) break;
      const ex = hand.x - sh.x, ez = hand.z - sh.z, a = ex * M.fx + ez * M.fz, b = ex * M.rx + ez * M.rz, n = Math.hypot(a, b); if (n > 0.02) { dF = a / n; dR = b / n; }
      const tot = tilt(T.cF + e * dF, T.cS + e * dR); if (tot >= SV.TILT_MAX) break;
      e += Math.min(SV.TILT_MAX - tot, d / (BUILD.vee.torso * sc) / r2d); }
    const dt = Math.max(1e-3, t - (M.tx ?? t - 1 / 60)); M.tx = t; M.ex = M.ex == null ? 0 : M.ex + clamp(e - M.ex, -315 * dt, 315 * dt);
    M.dF = lerp(M.dF ?? dF, dF, Math.min(1, dt * 20)); M.dR = lerp(M.dR ?? dR, dR, Math.min(1, dt * 20)); dF = M.dF; dR = M.dR;
    { let x = M.ex * rk; while (x > 0 && tilt(T.cF + x * dF, T.cS + x * dR) > SV.TILT_MAX) x -= 1; apply(Math.max(0, x)); }
    rigTorso(P, _veeTorso, q);
    // (r5: flat only once it is on its mark: the shoulder within the arm of it; the frames it is still coming down are its reach, not a slide)
    if (!M.onMark && f >= 0.8 && f < 2) { const G = _veeTorso.spineSeg, sh = _svB.copy(_veeTorso.neck).addScaledVector(_veeTorso.torsoUp, -0.05 * sc).addScaledVector(G.chestRt, sg * sw);
      if (sh.distanceTo(_svC.set(PW[0], PW[1] + wristY, PW[2])) <= armL * 1.005) M.onMark = true; }
    if (M.palmOff == null && f >= 1.3 && f < 2) { const G = _veeTorso.spineSeg, sh = _svB.copy(_veeTorso.neck).addScaledVector(_veeTorso.torsoUp, -0.05 * sc).addScaledVector(G.chestRt, sg * sw);
      if (sh.distanceTo(_svC.set(PW[0], PW[1] + wristY, PW[2])) > armL * 0.97) M.palmOff = t; } // (r5: from the plant on, with a margin: let go a frame before the arm runs out, never dragged)
    for (const side of ['R', 'L']) {
      const top = side === M.fr, rel = lim('ft' + side, top ? SV.TOP : SV.BOT, landUp);
      if (top) { const o = M.fp && M.fp[side], yNow = o && o.t >= 0 ? hy + o.y : M.Y0 + rel[2], cl = f < 2 ? sstep(M.y1 + SV.FOOT - 0.06, M.y1 + SV.FOOT + 0.08, yNow) : 1; rel[1] *= Math.max(cl, M.clr = Math.max(M.clr || 0, cl)); rel[2] = Math.min(rel[2], 0.25 * sc); } // (r5: the scissor held closed till the lead boot clears the top by 8 cm; its apex at most 25 cm over the hips, no V-split)
      const w = toW(rel, _svA);
      if (side === M.tf) {
        const hp = _veeTorso['hp' + side], L = (BUILD.vee.th + BUILD.vee.sh) * sc * 0.97;
        if (M.tfOff == null && (t > 0.12 || Math.hypot(hp.x - M.ftW[0], hp.y - M.ftW[1], hp.z - M.ftW[2]) > L)) M.tfOff = t; // (r4: the drive boot pinned where it pushes till her leg is long behind her)
        const u = M.tfOff == null ? 0 : Ease.inOutSine(clamp01((t - M.tfOff) / 0.07));
        w.set(lerp(M.ftW[0], w.x, u), lerp(M.ftW[1], w.y, u), lerp(M.ftW[2], w.z, u));
      }
      // (over the top: the sole and the trousers' flare clear of it, eased on through the plant and off past the far edge: no step in it)
      // (the lift onto it in time, not by where the foot is: off the floor at the take-off, at the top's height by the time her hips are 0.15 m
      // short of the face, so the shin never meets the near edge and never steps up in a frame)
      const ss = sAt(w), tA = M.tArr || (M.tArr = {});
      // (lifted over the whole way from the take-off to the face, a smooth rise)
      if (tA[side] == null) tA[side] = clamp((-0.3 - (top ? 0.6 : 0) - M.s0) / M.vh, 0.07, M.tR); // (r5: the lead boot ~0.6 m ahead of her hips: over the near edge before it reaches it) // (r3: by the time her hips reach the face: the feet trail them over it, lifted from the take-off on) // (the keys swing a trailing foot on faster than she runs: at the latest when her hips are 0.45 m short)
      const over = Math.max(sstep(0, tA[side], t), sstep(-1, -0.15, ss)) * (1 - sstep(M.D + 0.12, M.D + 0.3, ss)), onTop = ss > -0.22 && ss < M.D + 0.2; // (r5: the trailing boot clear of the far corner till 12 cm past it) // (r4: the boot's toe reaches ~0.15 m past its ankle)
      const yMin = lerp(surf(ss) + SV.FOOT, M.y1 + SV.FOOT + SV.FLARE + (top ? 0 : 0.06 * sstep(M.D * 0.5, M.D, ss)), over);
      // (a foot lifted over the top swings the whole leg up and out to the free side about its hip, its length kept (at least LEG_MIN of it):
      // lifted in place close under her hips the leg folds and its knee rises into her chest. An open scissor instead)
      if (w.y < yMin) {
        const hq = _veeTorso['hp' + side], Lg = (BUILD.vee.th + BUILD.vee.sh) * sc * 0.97, Lk = Math.min(Lg, Math.max(w.distanceTo(hq), SV.LEG_MIN * Lg * (top ? 1 : lerp(1, 0.55, sstep(1.8, 2.3, f))))), dy = yMin - hq.y;
        const rh = Math.sqrt(Math.max(0, Lk * Lk - dy * dy)), ox = -sg * M.rx, oz = -sg * M.rz; let hx = w.x - hq.x, hz = w.z - hq.z, n = Math.hypot(hx, hz);
        if (n < 1e-3) { hx = ox; hz = oz; n = 1; } hx /= n; hz /= n;
        const LM = top ? SV.LAT_MIN * (M.clr || 0) : SV.LAT_MIN, lat = hx * ox + hz * oz; if (lat < LM) { const fw = Math.sign(hx * M.fx + hz * M.fz || 1) * Math.sqrt(1 - LM * LM); hx = ox * LM + M.fx * fw; hz = oz * LM + M.fz * fw; } // (r5: the lead swung out only once it is over)
        const u = over; w.set(lerp(w.x, hq.x + hx * rh, u), yMin, lerp(w.z, hq.z + hz * rh, u)); } // (r5: over the far half the trail folds in under her, its knee bent, not lying out flat past the corner)
      // (no foot outruns the body: against the hips it moves at most FOOT_V a second (a sprint's own swing ~18 m/s), then never under the floor or the top)
      // (svPose may run more than once a tick: each measures from the last tick's foot, b)
      { const fp = M.fp || (M.fp = {}), o = fp[side] || (fp[side] = { t: -1, x: 0, y: 0, z: 0, b: null }), hp0 = _veeTorso.hip, rx = w.x - hp0.x, ry = w.y - hp0.y, rz = w.z - hp0.z;
        if (o.t !== t) { if (o.t < 0) { const S = M.start['ft' + side]; o.x = S[0] * M.fx + S[1] * M.rx; o.y = S[2]; o.z = S[0] * M.fz + S[1] * M.rz; o.t = t - 1 / 60; o.v = null; } // (r4: the first tick limited too, from her running foot)
          o.b = { x: o.x, y: o.y, z: o.z, t: o.t, v: o.v }; o.t = t; }
        // (r3: and its motion changes by at most POP a frame, starting from the running foot's own: no snap into the split, 2026-12-10)
        const B0 = o.b; if (B0 && t > B0.t) { const ft = (t - B0.t) * 60, mx = this.svStepMax(M) * sc * ft, // (r5: at most ~1.5x her own run's per-frame travel against her hips at that speed)
          V0 = B0.v || M.vel['ft' + side].map((x) => x / 60), Fv = [M.fx, M.rx], Fz2 = [M.fz, M.rz];
          const pv = B0.v ? V0 : [V0[0] * Fv[0] + V0[1] * Fv[1], V0[2], V0[0] * Fz2[0] + V0[1] * Fz2[1]], A = SV.POP * sc * ft;
          let ddx = rx - B0.x, ddy = ry - B0.y, ddz = rz - B0.z; const ex = ddx - pv[0] * ft, ey = ddy - pv[1] * ft, ez = ddz - pv[2] * ft, en = Math.hypot(ex, ey, ez);
          if (en > A * (1 + 3 * sstep(M.tP, M.tP + 0.1, t))) { const k = A * (1 + 3 * sstep(M.tP, M.tP + 0.1, t)) / en; // (r4: eased off after the plant, never let go in a frame)
            ddx = pv[0] * ft + ex * k; ddy = pv[1] * ft + ey * k; ddz = pv[2] * ft + ez * k; }
          const dd = Math.hypot(ddx, ddy, ddz); if (dd > mx) { const k = mx / dd; ddx *= k; ddy *= k; ddz *= k; }
          w.set(hp0.x + B0.x + ddx, onTop ? Math.max(hp0.y + B0.y + ddy, yMin) : hp0.y + B0.y + ddy, hp0.z + B0.z + ddz); }
        // (r5: a boot under the top never past the near face: held back off it till it is up, the knee tucked over the corner, not through it)
        { const fs = sAt(w), cut = -0.25; if (fs > cut && fs < M.D * 0.5 && w.y < M.y1 + SV.FOOT + SV.FLARE) { const d = fs - cut; w.x -= d * M.fx; w.z -= d * M.fz; } }
        o.v = B0 && t > B0.t ? [(w.x - hp0.x - B0.x) / ((t - B0.t) * 60), (w.y - hp0.y - B0.y) / ((t - B0.t) * 60), (w.z - hp0.z - B0.z) / ((t - B0.t) * 60)] : o.v;
        o.x = w.x - hp0.x; o.y = w.y - hp0.y; o.z = w.z - hp0.z; }
      const dx = w.x - P.x, dz = w.z - P.z; q['f' + side + 'x'] = (dx * Rx + dz * Rz) / sc; q['f' + side + 'z'] = (dx * Fx + dz * Fz) / sc; q['f' + side + 'y'] = (w.y - P.y) / sc;
      q['t' + side] = lerp(M.snap['t' + side] || 0, f < 2.4 ? 0.6 : lerp(0.6, top ? 0.35 : 0.08, sstep(2.4, 3, f)), sstep(0, 0.6, f)); q['f' + side + 'a'] = lerp(M.snap['f' + side + 'a'] || 0, 0, sstep(0, 1, f));
      // the knee: out to the free side through the sweep, forward again for the landing
      const hp = _veeTorso['hp' + side], ax = _svB.subVectors(w, hp).normalize(), d0 = _svC.set(Fx, 0, Fz).addScaledVector(_svD.set(Rx, 0, Rz), side === 'R' ? 0.25 : -0.25);
      // (the knee forward and out to the free side, level: away from her chest, which is up over the planting arm; a leg lying out to that side
      // bends forward like a hurdler's, never up; a leg still under her (the take-off's) keeps it forward)
      d0.addScaledVector(ax, -d0.dot(ax)); const kd = _svD.set(M.fx * 0.6 - sg * M.rx * 0.6, 0.1, M.fz * 0.6 - sg * M.rz * 0.6); kd.addScaledVector(ax, -kd.dot(ax));
      { const a = sstep(0.2, 0.5, kd.length()), kf = _svE.set(M.fx, 0, M.fz); kf.addScaledVector(ax, -kf.dot(ax)); kd.normalize().multiplyScalar(a).addScaledVector(kf.normalize(), 1 - a); }
      const kw = sstep(0.4, 1, f) * (1 - sstep(2.3, 2.9, f)), k0 = M['k' + side + '0'];
      q['k' + side] = d0.lengthSq() > 1e-6 && kd.lengthSq() > 1e-6 ? k0 + wrapAngle(Math.atan2(ax.dot(_svA.crossVectors(d0, kd)), d0.dot(kd)) - k0) * kw : k0;
      // (r5: a knee the bend would put into the top, over its near half, turned up over it only as far as it needs: a tucked knee over the
      // corner, never one forward-down through it, nor one lifted into her ribs where it need not be)
      if (d0.lengthSq() > 1e-6 && f < 2) { const th = BUILD.vee.th * sc, sh = BUILD.vee.sh * sc, ft = _svH.set(P.x + (q['f' + side + 'x'] * Rx + q['f' + side + 'z'] * Fx) * sc, P.y + q['f' + side + 'y'] * sc, P.z + (q['f' + side + 'x'] * Rz + q['f' + side + 'z'] * Fz) * sc), d = Math.min(th + sh - 1e-3, ft.distanceTo(hp)), al = (th * th - sh * sh + d * d) / (2 * d), kh = Math.sqrt(Math.max(0, th * th - al * al));
        d0.normalize(); const c2 = _svF.crossVectors(ax, d0), knee = (a) => _svG.copy(hp).addScaledVector(ax, al).addScaledVector(d0, kh * Math.cos(a)).addScaledVector(c2, kh * Math.sin(a));
        const bad = (a) => { const k = knee(a), ks = sAt(k); return ks > -0.1 && ks < M.D * 0.6 && k.y < M.y1 + 0.1; };
        if (bad(q['k' + side])) { const upP = _svE.set(0, 1, 0).addScaledVector(ax, -ax.y); if (upP.lengthSq() > 1e-6) { upP.normalize(); const aU = Math.atan2(c2.dot(upP), d0.dot(upP)), a0 = q['k' + side];
          for (let i = 1; i <= 8; i++) { const a = a0 + wrapAngle(aU - a0) * i / 8; q['k' + side] = a; if (!bad(a)) break; } } } }
    }
    // (r5: the planting hand, too, never moves more than svStepMax against her hips in a frame (once a tick: this may run twice in one))
    { const hp0 = _veeTorso.hip, o = M.hp || (M.hp = { t: -1, x: 0, y: 0, z: 0, b: null }); if (o.t !== t) { if (o.t < 0) { const S = M.start['ha' + pl]; o.x = S[0] * M.fx + S[1] * M.rx; o.y = S[2]; o.z = S[0] * M.fz + S[1] * M.rz; o.t = t - 1 / 60; } o.b = { x: o.x, y: o.y, z: o.z, t: o.t }; o.t = t; }
      const B0 = o.b; if (B0 && t > B0.t && f < 1) { let dx = hand.x - hp0.x - B0.x, dy = hand.y - hp0.y - B0.y, dz = hand.z - hp0.z - B0.z; const d = Math.hypot(dx, dy, dz), mx = this.svStepMax(M) * sc * (t - B0.t) * 60;
        if (d > mx) { const k = mx / d; hand.set(hp0.x + B0.x + dx * k, hp0.y + B0.y + dy * k, hp0.z + B0.z + dz * k); } }
      o.x = hand.x - hp0.x; o.y = hand.y - hp0.y; o.z = hand.z - hp0.z; }
    this.handChannels(P, q, _veeTorso, pl, hand, 1);
    const pk = sstep(0.55, 0.95, f) * (1 - sstep(2, 2.3, fh));
    if (pk > 0) vee['pole' + pl] = [sg * 0.55 * pk, 0.12, -0.8 * pk - 0.2 * (1 - pk)];
    // the palm open and flat on the top (dress-figure.js): it opens over the reach and closes as it leaves
    const vp = P.vPalm || (P.vPalm = [null, null]), pi = pl === 'R' ? 0 : 1, kP = Math.min(sstep(0.35, 1, f), M.onMark ? 1 : 0.97) * (1 - sstep(2, 2.25, fh)), out = sg * d2r(12);
    vp[pi] = kP > 0 ? { k: kP, fx: Math.cos(out) * M.fx + Math.sin(out) * M.rx, fy: 0, fz: Math.cos(out) * M.fz + Math.sin(out) * M.rz } : null; vp[1 - pi] = null;
    // the other hand: on the saya (sheathed), or the drawn blade carried back and up along her line, clear of the top
    if (P.vGrip === VG.SHEATH && sg > 0) this.sayaHand(P, q, _veeTorso, 1, 0.02);
    else if (P.vGrip === VG.SHEATH) this.mixPose(q, { rR: 0.5, aR: d2r(82), yR: 0.02 }, sstep(0, 0.11, t) * (1 - sstep(2.4, 3, f))); // (the left palm down, sheathed: the right arm thrown out to her side for balance)
    else this.mixPose(q, { rR: 0.4, aR: d2r(158), yR: -0.12, eR: d2r(18), bY: d2r(P.vGrip === VG.REV ? 182 : 172), bP: d2r(P.vGrip === VG.REV ? 40 : 28), bR: d2r(90) }, Ease.inOutSine(clamp01(t / 0.11))); // (r3: over 0.11 s, not by phase: at an ultra sprint the phase ran it in two frames, a whip)
    // the face on the landing: from where it looked, over the far edge to the floor past it
    const sL = M.sn + Math.max(M.D + 1.6, M.s + 2.2); // (always ahead of her: at an ultra sprint she passes D + 1.6 in the air, and the face swung back, upside down)
    const look = _svA.set(sL * M.fx + M.l * M.rx, M.y2 + 0.4, sL * M.fz + M.l * M.rz).sub(_svB.copy(_veeTorso.neck).addScaledVector(_veeTorso.torsoUp, 0.12)).normalize();
    const u = sstep(0, 0.9, f); look.set(lerp(M.face0[0], look.x, u), lerp(M.face0[1], look.y, u), lerp(M.face0[2], look.z, u)).normalize();
    const cF = _veeTorso.cF, cR = _veeTorso.cRt, pitch = Math.max(Math.asin(clamp(look.y, -1, 1)), -d2r(38));
    P.faceSpine = 0; q.hdY = Math.atan2(look.x * cR.x + look.z * cR.z, look.x * cF.x + look.z * cF.z); q.hdP = clamp(-pitch / 0.6, -0.3, 1.1);
    return q;
  },
});
