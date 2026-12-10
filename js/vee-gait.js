// ─── Counterstance · Vee's gait (from veemove.js, 2026-12-09): walk, run, sprint, starts, stops, brakes, pivots and turns, strides and
// their feet, carries and foley, slides. Methods of VeeMove (Object.assign at the top level, so dev/tools/impact.mjs sees them). ───
'use strict';
Object.assign(VeeMove, {
  setWalkV2(on) { globalThis.VEE_WALK_V2 = !!on; },
  walkEligible(e) {
    if (!globalThis.VEE_WALK_V2 || !this.on(e) || e.state !== 'free' || !e.onGround ||
        e.sprint || e.rush || e.rushCharge > 0 || e.guarding || e.jumpCharging() || e.vm?.loadL || e.vm?.story) return false;
    const speed = Math.hypot(e.vx, e.vz);
    if (e.vm?.walk?.active && e.vm.walk.pv && e.anim.proc === mvVeeWalk) return true; // (System C's pivot: through the reversal's slow frames)
    return speed > 0.8 && speed < (e.anim.proc === mvVeeWalk ? 2.45 : 2.2);
  },
  // Beat 3: one stride from the jog through the sprint, the brake, the launch and the extreme speeds (no speed ceiling);
  // the standing blocks' load (loadL) and a charged jump keep their own poses
  runEligible(e) {
    if (!globalThis.VEE_WALK_V2 || !this.on(e) || (e.state !== 'free' && e.state !== 'launch') || !e.onGround ||
        e.guarding || e.jumpCharging() || e.vm?.loadL || e.vm?.story) return false;
    if (e.vm?.brake) { if ((!e.vm.brake.done || e.vm.brake.rel) && this.brakeLive(e)) return true; this.endBrake(e); } // (System A's brake, down to zero and its recoil)
    if (this.driveLive(e) && e.vm.drive.kind !== 'walk') return true; // (System B's drive start, from her first frame of it: never the walk's stride on the way; out of the walk the run takes her when it always has)
    const speed = Math.hypot(e.vx, e.vz);
    return speed >= (e.anim.proc === mvVeeRun ? 2.2 : 2.45);
  },
  // Mid-sprint charge: Iansan-style Running Overdrive locked in (zero momentum kill while holding Shift mid-sprint)
  overCharging(e) {
    return !!e && e.hero === 'vee' && !!globalThis.VEE_WALK_V2 && e.sprint && e.coilT >= MV.RUSH_TAP && e.state === 'free' && e.onGround;
  },
  runState(e) {
    const m = this.st(e), now = e.time, speed = Math.hypot(e.vx, e.vz), hd = Math.atan2(e.vx, e.vz);
    if (!m.run?.active) {
      const rear = e.anim.pose.fRz < e.anim.pose.fLz ? 0 : 1;
      const burst = e.state === 'launch'; // (out of the blocks: the front boot comes straight down, the back one is already driving)
      const svc = m.svCatch && now - m.svCatch.t < 0.05 ? m.svCatch : null; // (out of the speed vault, vee-air.js svStep: its lead boot just down, the trail one swinging)
      m.run = { active: true, phHold: m.drive?.kind === 'idle', phase: svc ? (svc.lead === 'R' ? 0.02 : 0.52) : m.drive?.pv ? (m.drive.outside === 'R' ? 0.17 : 0.67) : (burst ? 0.32 : 0.17) + rear * 0.5, // (a pivot start: the stride's clock set so its outside boot is the one down)
         blend: burst ? VEE_PISTON.blend : mvVeeRun.blend, last: now, age: 0, hd, turn: 0, straight: 1, speed, keys: [], events: [], stepN: 0, beat: 0, gear: 0, fanT: 0,
        from: copyPose(e.anim.procFrom), spineFrom: now - (m.lastVee?.t ?? -9) <= 0.06 ? { ...m.lastVee } : null, drawn: e.vGrip === VG.SHEATH ? 0 : 1,
        feet: ['R', 'L'].map(side => ({ side, down: null, yaw: e.J['boot' + side]?.yaw ?? e.yaw - e.anim.procFrom['f' + side + 'a'],
          flat: new V3(), ankle: new V3(), departure: new V3(), touchPos: new V3(), offPos: new V3(), touchAt: -9, offAt: -9 })) };
    }
    const w = m.run;
    w.dt = clamp(now - w.last, 0, 0.05); w.last = now; w.age += w.dt;
    this.brakeTick(e, m, w, speed, now);
    const U = VEE_ULTRA;
    // (the heading only while she moves: in the coil, standing, it is her facing)
    if (w.dt > 0) w.turn = damp(w.turn, speed > 0.6 ? wrapAngle(hd - w.hd) / w.dt : 0, 20, w.dt);
    w.hd = speed > 0.6 ? hd : e.yaw; w.speed = speed;
    const R = VEE_RUN, k = sstep(2.2, MV.RUN, speed);
    w.rate = R.hz * lerp(R.rateJog, 1, k);
    w.duty = lerp(R.dutyJog, R.travel * R.hz / MV.RUN, k);
    w.travel = R.travel; w.grav = R.grav;
    const F = VEE_FAST, launch = e.state === 'launch', on = e.sprint || e.rush || launch, ovCh = this.overCharging(e);
    const spT = on ? 1 : speed > MV.RUN + 0.05 ? sstep(MV.RUN, MV.SPRINT, speed) : 0;
    const hiT = Math.max(sstep(11.4, 19.5, speed), launch ? 0.55 : 0), ovT = sstep(21, 34, speed);
    const buT = m.burst ? 1 - Ease.inQuad(clamp01(m.burst.t / 0.3)) : 0;
    const ease = (key, to, rate) => { const x = w[key] === undefined ? to : damp(w[key], to, rate, w.dt); w[key] = Math.abs(x - to) < 1e-4 && to === 0 ? 0 : x; };
    ease('spK', spT, 6); ease('hiK', hiT, hiT > (w.hiK || 0) ? 10 : 5); ease('ovK', ovT, 4); ease('burstK', buT, 18);
    ease('ovChargeK', ovCh ? clamp01(0.35 + 0.65 * (e.rushCharge || 0)) : 0, 12);
    w.fxK = e.rush || launch ? 1 : 0;
    w.beat = (w.stepN || 0) % 3;
    if (w.spK + w.hiK + w.ovK + w.burstK > 0) {
      const gS = Math.min(w.spK, sstep(MV.RUN, MV.SPRINT, speed)), hi = w.hiK, ov = w.ovK;
      w.rate = lerp(lerp(w.rate, F.rate, gS), lerp(U.rate[0], U.rate[1], ov) + U.rateUp * Math.log2(Math.max(1, speed / 34)), hi);
      w.travel = lerp(lerp(R.travel, F.travel, gS), lerp(U.travel[0], U.travel[1], ov), hi);
      w.duty = lerp(w.duty, clamp(w.travel * w.rate / Math.max(speed, 0.5), 0.055, 0.4), Math.max(gS, hi));
      w.grav = 9.81 * lerp(lerp(F.grav[0], F.grav[1], w.spK), U.grav, hi);
    }
    w.straight = damp(w.straight, 1 / (1 + 0.36 * Math.abs(w.turn) + 2.5 * Math.abs(wrapAngle(e.yaw - w.hd))), 20, w.dt);
    w.reach = speed * w.duty / (w.rate * w.travel * (e.scale || 1)) * lerp(0.42, 1, w.straight);
    w.drawn = damp(w.drawn, e.vGrip === VG.SHEATH ? 0 : 1, 15, w.dt);
    this.cutTick(e, m, w, speed);
    this.driveTick(e, m, w, speed);
    if (w.phHold) { if (speed >= 2.45) w.phHold = false; return w; } // (a start from standing: the stride's clock starts where the jog's always has, at 2.45 m/s, so from there it is today's run)
    w.phase += w.dt * w.rate * (1 - (e.vm?.brake?.rel ? 0 : w.bk || 0)) * (w.cR || 1); // (held still under a brake, running again the frame it lets go: brakeTick; warped by the cut: cutTick)
    return w;
  },
  walkState(e) {
    const m = this.st(e), now = e.time;
    if (!m.walk?.active) {
      const rear = e.anim.pose.fRz < e.anim.pose.fLz ? 0 : 1;
      let phase = 0.31 - rear * 0.5;
      if (m.run?.active) { // (System C's downshift: the walk's clock taken from the jog's feet, the boot it stands on at its place in a walk's stance; it
        // had stood the jog's lifting back boot down 43 cm behind her, dragged it 17 cm and popped the hips 5.8 cm as it let go)
        const sp = Math.hypot(e.vx, e.vz), D = sp > 0.3 ? [e.vx / sp, e.vz / sp] : [Math.sin(e.yaw), Math.cos(e.yaw)];
        const z = (k) => { const f = e.J['ft' + k]; return (f.x - e.x) * D[0] + (f.z - e.z) * D[1]; };
        const dn = m.run.feet.find((q) => q.down), k = dn ? dn.side : z('R') >= z('L') ? 'R' : 'L', reach = 0.5 * VEE_WALK_DUTY * MV.WALK / VEE_WALK_HZ;
        phase = (dn ? clamp((reach - z(k)) / (2 * reach), 0.05, 0.92) : 0) * VEE_WALK_DUTY - (k === 'L' ? 0.5 : 0);
      }
      m.walk = { active: true, phase, last: now, keys: [0, 0], correction: 0, events: [{ type: 'settle', side: 'L', tick: Math.round(now * 120), load: 0.6 }],
        fromRun: m.run?.active ? copyPose(e.anim.procFrom) : null,
        feet: ['R', 'L'].map(side => ({ start: new V3(), flat: new V3(), goal: new V3(), ankle: new V3(), side, down: null, band: '' })) };
    }
    const w = m.walk;
    w.dt = clamp(now - w.last, 0, 0.05); w.last = now; w.age = (w.age || 0) + w.dt;
    const speed = Math.hypot(e.vx, e.vz);
    // (how fast her heading turns, rad/s, eased: the landing's look-ahead shortens with it, walkLanding)
    if (speed > 0.3) { const hd = Math.atan2(e.vx, e.vz), yr = w.hd === undefined || w.dt <= 0 ? 0 : wrapAngle(hd - w.hd) / w.dt; w.hd = hd; w.turn = (w.turn || 0) + (yr - (w.turn || 0)) * (1 - Math.exp(-20 * w.dt)); }
    w.rate = VEE_WALK_HZ * clamp(speed / MV.WALK, 0.62, 1.24);
    const C = this.WALKT;
    // (System C's start: out of the stand, the clock held while the weight goes over the standing boot, made up by T)
    if (w.st === undefined) { const L = m.lastVee, c0 = veeCycle(w.phase), c1 = veeCycle(w.phase + 0.5);
      // (the boot she stands on: the other one steps first, the one up or nearest its toe-off; round 1 had them the wrong way round, so her
      // hips went out over the stepping boot)
      const step = c0 >= VEE_WALK_DUTY ? 'R' : c1 >= VEE_WALK_DUTY ? 'L' : c0 > c1 ? 'R' : 'L';
      w.st = L && L.idle && now - L.t <= 0.06 ? { t: 0, o: 0, d: C.start.hold * w.rate, stance: step === 'R' ? 'L' : 'R', step, cloth: false, heel: false, c: step === 'R' ? c0 : c1 } : null; }
    let off = 0;
    if (w.st) { const S = w.st; S.t += w.dt;
      if (S.out == null && (e.parryWin > 0 || e.guarding || e.anim.overlay)) S.out = S.t; // (an action over the walk: the start eased out over 0.1 s, its clock made up as it goes)
      S.fade = S.out == null ? 1 : 1 - sstep(S.out, S.out + 0.1, S.t);
      const g = (S.t < C.start.hold ? S.t / C.start.hold : 1 - sstep(C.start.hold, C.start.T, S.t)) * S.fade, o = -S.d * g; off = o - S.o; S.o = o;
      if (!S.cloth && S.t >= C.start.hold * 0.5 && S.out == null && e === Player) { S.cloth = true; Sound.say('stepCloth', { pan: 0, k: 0.85, sp: speed }); }
      if (!S.swish && S.t >= C.start.hold * 1.1 && S.out == null && e === Player) { S.swish = true; Sound.say('stepClothRun', { pan: S.step === 'R' ? 0.06 : -0.06, k: C.start.swishK, sp: speed }); } // (the trousers' swish as the weight goes across: a whisper under the heel, Neon's round 2)
      { const c = veeCycle(w.phase + (S.step === 'L' ? 0.5 : 0)); // (the first step's heel placed: a clear click on its landing)
        if (!S.heel && c < S.c - 0.5) { S.heel = true; if (S.out == null && e === Player) Sound.say('stepHeelRun', { pan: S.step === 'R' ? 0.08 : -0.08, k: C.start.heelK, sp: speed }); } S.c = c; }
      if (S.t >= C.start.T || S.fade <= 0 || !e.onGround || e.state !== 'free') { off -= S.o; w.st = null; } }
    // (the pivot: the stick thrown back against her path at a walk)
    const mv = e.worldMove(Input.stick()), mag = Math.hypot(mv[0], mv[1]);
    if (!w.pv && w.age > 0.1 && speed > 0.45 && mag > 0.5 && (mv[0] * e.vx + mv[1] * e.vz) / (mag * speed) < C.pivot.dot) {
      const H0 = w.hd0 ?? Math.atan2(e.vx, e.vz), HN = Math.atan2(mv[0], mv[1]); let d = wrapAngle(HN - H0);
      if (Math.abs(d) > d2r(150)) { const sy = wrapAngle(e.yaw - H0); d = (Math.abs(sy) > 0.02 ? Math.sign(sy) : 1) * Math.abs(d); } // (her physics' own way round)
      const c0 = veeCycle(w.phase), c1 = veeCycle(w.phase + 0.5), dn0 = c0 < VEE_WALK_DUTY, dn1 = c1 < VEE_WALK_DUTY;
      const foot = dn0 && dn1 ? (c0 < c1 ? 'R' : 'L') : dn0 ? 'R' : dn1 ? 'L' : (c0 > c1 ? 'R' : 'L'); // (the boot she stands on; in double support the one just landed)
      const r = 1 - (foot === 'R' ? c1 : c0); // (the other boot's way to its landing, of a cycle)
      w.pv = { t: 0, H0, HN, turn: d, s: Math.sign(d) || 1, foot, k: clamp(r / (C.pivot.land * w.rate), 0.5, 2), landed: false, ball: null, y0: 0, fx: false };
      if (w.st) { off -= w.st.o; w.st = null; }
      if (e === Player) for (const nm of ['stepHeel', 'stepHeelRun']) Sound.say(nm, { pan: foot === 'R' ? 0.08 : -0.08, k: C.pivot.plantK, sp: 1.8 }); // (the ball's plant, firm: the heel and its weight)
      const k = C.pivot.hair; e.clothImpulse = [Math.sin(H0) * k, 0, Math.cos(H0) * k, C.pivot.hairK]; // (hairK: dies a little quicker than the stop's, so the outer strands never kick across her collarbone, Neon's round 2)
    }
    if (speed > 0.6 && !w.pv) w.hd0 = Math.atan2(e.vx, e.vz);
    m.walkT = now; // (settleFeet: a stand straight out of the walk is its stop)
    let rk = 1;
    if (w.pv) { const P = w.pv; P.t += w.dt;
      if (P.out == null && (e.parryWin > 0 || e.guarding || e.anim.overlay || (e.anim.clip && !e.anim.done))) P.out = P.t; // (an action over it: eased out over 0.1 s, the heading handed back)
      P.fade = P.out == null ? 1 : 1 - sstep(P.out, P.out + 0.1, P.t);
      if (!P.landed) rk = lerp(1, P.k, P.fade);
      if (!P.fx && P.t >= C.pivot.hold + 0.04 && P.out == null && e === Player) { P.fx = true; Sound.say('stepCloth', { pan: 0, k: 0.8, sp: speed }); }
      if (!P.tw && P.t >= C.pivot.hold + C.pivot.twist && P.out == null && e === Player) { P.tw = true; Sound.say('stepFore', { pan: P.foot === 'R' ? 0.08 : -0.08, k: C.pivot.twistK, sp: 1.8 }); } // (the ball ground round on the concrete: a dry scuff mid-turn)
      if (P.t >= C.pivot.T || P.fade <= 0 || !e.onGround || e.state !== 'free') w.pv = null; }
    w.phase += w.dt * w.rate * rk + off;
    return w;
  },
  // System C's body over the walk's: the start's weight over the standing boot and the hips caught up behind the first step; the pivot's
  // dip, the head leading round, the chest lagging the hips' whip, the lean into the turn
  walkBody(e, w, p, v) {
    const C = this.WALKT;
    if (w.st) { const A = C.start, t = w.st.t, sg = w.st.stance === 'R' ? 1 : -1, f = w.st.fade ?? 1, a = sstep(0, A.hold, t) * (1 - sstep(A.hold + 0.05, 0.3, t)) * f, b = sstep(0, A.hold, t) * (1 - sstep(A.hold, A.hold + 0.22, t)) * f;
      const x = sstep(0, A.hold, t) * (1 - sstep(A.hold + 0.03, A.hold + 0.2, t)) * f; // (the hips over the standing boot, then across onto the first step's heel as it lands)
      p.hx -= sg * A.hx * x; p.pR -= sg * d2r(A.tilt) * x; p.hy -= A.drop * a; /* (hx: + is toward her left, measured) */ p.hz += A.hz * b; v.lumbarPitch += d2r(A.lean) * a; v.chestPitch += d2r(A.chest) * a; if (!e.anim.overlay) p.hdP -= d2r(A.lean + A.chest) * 0.6 * a; }
    if (w.pv) { const A = C.pivot, P = w.pv, t = P.t, f = P.fade ?? 1, E = this.pivE(t), env = sstep(0, 0.06, t) * (1 - sstep(A.whip, A.T, t)) * f;
      p.hy -= A.drop * Math.sin(Math.PI * clamp01(t / (A.T * 0.85))) * f;
      const look = Math.min(d2r(A.head), Math.abs(P.turn) * (1 - E)) * sstep(0, A.hold, t) * (1 - sstep(A.whip, A.T, t)) * f;
      if (!e.anim.overlay) { p.hdY -= P.s * look; p.cYaw -= P.s * d2r(A.lag) * Math.sin(Math.PI * E) * f; } // (an overlay's upper body starts from the drawn one, head turn and all: never added twice)
      p.roll -= P.s * d2r(A.roll) * env; }
  },
  // the walk pivot's turn, 0 -> 1: one sine ease from 2 frames on over ~14 (at most ~20° a frame: Neon's round 1, a composed turn, not a snap)
  pivE(t) { const C = this.WALKT.pivot; return Ease.inOutSine(clamp01((t - C.hold) / (C.whip - C.hold))); },
  // the pivot's standing boot: turned on its ball, the ball where it stands
  walkPivotFoot(e, P, q, s) {
    const B = VEE_BOOT_BALL * s;
    if (!P.ball) { P.ball = new V3(q.flat.x + Math.sin(q.yaw) * B, q.flat.y, q.flat.z + Math.cos(q.yaw) * B); P.y0 = q.yaw; }
    q.yaw = P.y0 + P.turn * 0.75 * this.pivE(P.t);
    q.flat.x = P.ball.x - Math.sin(q.yaw) * B; q.flat.z = P.ball.z - Math.cos(q.yaw) * B;
  },
  // the walk pivot's drawn heading (visYaw): held a beat (the head goes first), whipped round, then the physics' own
  walkVis(e) {
    const m = e.vm, P = m?.walk?.active && m.walk.pv;
    if (!P) { if (m?.wvOff && e.time - m.wvT < 0.15) { const k = 1 - Ease.inOutSine(clamp01((e.time - m.wvT) / 0.12)); if (k > 0) return e.yaw + m.wvOff * k; } return undefined; } // (cut short: handed back over ~7 frames)
    const C = this.WALKT.pivot, E = this.pivE(P.t), v0 = P.H0 + P.turn * E, v1 = P.t <= C.whip ? v0 : v0 + wrapAngle(e.yaw - v0) * sstep(C.whip, C.T * 0.9, P.t), v = P.out == null ? v1 : e.yaw + wrapAngle(v1 - e.yaw) * (P.fade ?? 1);
    m.wvOff = wrapAngle(v - e.yaw); m.wvT = e.time; return v;
  },
  // ── System B: the drive start (2026-12-07, round 2 after Neon's review, scratch/neon_review/starts_r1_2026-12-07.md). Push the stick from
  // standing or out of the walk and she coils on her mark for ~3 frames (the hips sunk and pulled back against the first drift, the hips
  // turned off the push side and the shoulders wound against them, the right hand ripped off the hilt and flung back wide), then explodes:
  // on the acceleration itself the pelvis surges on, the welded back boot drives out to a straight leg, grit and sparks spit back off it,
  // the sound and the camera's snap; two strides rise tall into the jog. More than 65° off her facing she pivots first on the outside boot
  // (welded, the hips and shoulders wound round it into the new line) and drives once she faces it. A dash that latches the sprint lands
  // into a short low catch on its landing; the sprint latched without a dash (touch's full tilt) a gear-change drive. An overlay on the
  // stride (mvVeeRun) for ~0.3 s: the stride's clock and feet are the jog's own, so once it has gone she is in today's run frame for frame;
  // the physics is never touched. Any other input ends it (driveLive).
  // drop/lean/tip: the coil's; hz: the pelvis pulled back in the coil and surged on at the kick (m, root-local); coil: hip yaw, shoulder
  // counter-yaw, shoulder roll (deg); kick: when the push fires (s, on the acceleration); cam: FOV snap (deg), lag-pull (m), the coil's
  // compress (deg, m) and the catch's thump (m)
  DRIVE: { end: 0.1, pivotAt: 65, faceAt: 75, pivotT: 0.065, pvKick: 0.025, pvMin: 0.07, pvZ: 0.05,
    idle: { drop: 0.105, lean: 28, tip: 0.22, hz: [-0.09, 0.06], coil: [18, 24, 7], rise: 0.045, kick: 0.05, T: 0.3, fall: 0.28, I: 0.6, cam: [3, 0.32, -0.7, -0.025, 0] },
    walk: { drop: 0.09, lean: 20, tip: 0.16, hz: [-0.05, 0.05], coil: [12, 16, 5], rise: 0.04, kick: 0.035, T: 0.24, fall: 0.28, I: 0.45, cam: [2, 0.22, -0.5, -0.018, 0] },
    dash: { drop: 0.045, lean: 8, tip: 0.08, hz: [0, 0.04], coil: [12, 16, 6], rise: 0.03, kick: 0, T: 0.22, fall: 0.3, I: 1, cam: [3.2, 0.35, 0, 0, -0.035], flare: [0.5, 25, 0.06, 0.12] },
    gear: { drop: 0.06, lean: 12, tip: 0.1, hz: [-0.03, 0.05], coil: [15, 20, 6], rise: 0.035, kick: 0.015, T: 0.26, fall: 0.3, I: 0.8, cam: [2.6, 0.28, -0.5, -0.015, 0], flare: [0.21, 32, 0.06, 0.13] } }, // (flare: the sprint carry's whip, fastCarry: m out, blade deg, its fade [from, to] s)
  // ── System C: the walk's own start, stop and 180° pivot (2026-12-07; scratch/neon_review/starts_stops_advice_2026-12-06.md 1.1, 1.2,
  // 1.8). Her composed walk, not a small run: quiet (the stiletto's click, the cloth), heavy, no dust and no camera. The start: the stride's
  // clock held ~3 frames while the weight goes over the standing boot (the hips across and down, the back heel peeling), then a deliberate
  // first step, lifted higher, the hips caught up behind it; the clock made up by 0.4 s, so the walk after is today's frame for frame. The
  // stop: the hips dip into the catch and carry on past the feet before they settle, the chest overshoots and recoils once, the hair and
  // cuffs thrown on. The pivot: thrown back at a walk she turns on the ball of the boot she stands on, the head first, the hips whipping
  // round after it (the drawn yaw; physics untouched), the other boot stepping out along the new way on time; the walk never drops out.
  // start: hold (s), the hips across (m), down (m), back (m), the lumbar (°), the first step's lift (×); stop: dip (m), the hips on (m),
  // chest over / back (°), lumbar (°), the hair's throw; pivot: stick against her path, head lead (s), the whip (s), dip (m), head (°),
  // the swing boot's landing (s), roll (°), the chest's lag (°)
  WALKT: { start: { T: 0.45, hold: 0.085, hx: 0.04, tilt: 2.5, drop: 0.03, hz: -0.035, lean: 4, chest: -2, lift: 2.1, heelK: 0.75, swishK: 0.6 },
    stop: { T: 0.55, drop: 0.04, hz: 0.045, over: 4, back: -3.5, lean: 5, hair: 2.4, gap: 0.13, step: [0.19, 0.16], lift: 0.035, close: 0.04, catchK: 1.2 },
    pivot: { T: 0.42, dot: -0.55, hold: 0.03, whip: 0.26, drop: 0.045, head: 65, land: 0.26, roll: 5, lag: 24, hair: 1.7, hairK: 6.5, plantK: 1.2, twist: 0.09, twistK: 1.2 } },
  // ── System D: the cut (2026-12-07; the advice's 1.11). Thrown 55-135° off her path at a run or a sprint (past that it is System A's
  // pivot), she cuts: the boot down (the outside one when it is) bites and skids on ~0.1 s along her line throwing sparks and grit
  // outward, then locks and drives her out of it; the hips drop and the body banks into the corner, the head into the new line and
  // counter-rolled level, the inside shoulder dipped, the hair and cuffs flung outward; the camera tilts into the bank, a light thump on
  // the plant and a little lag on the drive. All of it between an ordinary curve and the pivot by the angle (K) and the speed (I). The
  // physics is the physics' own: only her drawn body, the boot's skid and its effects. Any action, the stick let go (System A's stop) or
  // thrown on round (its pivot) ends it, eased over 0.2 s.
  // lo: the band's start (°, off her path); T: its length (s); out: its ease out (s); drop (m), bank (°), lean (°) by [I 0, 1];
  // head (°, the most the head leads); hroll: the head's counter-roll (of the bank); skid: the plant's slide on along her old line (m) and
  // its time (s); sparks, rate (a second), dust: by I; cam: FOV (°) [I 0, 1], lag (m) [I 0, 1], roll (°); hair: the outward throw
  CUT: { lo: 55, from: 4.5, T: 0.5, out: 0.2, drop: [0.08, 0.14], bank: [13, 24], lean: [6, 14], head: 40, hroll: 0.7, shoulder: 0.06, skid: [0.14, 0.28], skidT: 0.1,
    sparks: [6, 18], rate: [50, 130], dust: [24, 60], cam: [0.7, 1.3, 0.06, 0.13, 0.2], hair: [3.5, 5.5], hairSide: 0.55, hairK: 7, fin: 22, sparkL: 1.8, sparkW: 1.7, grit: [8, 16], gritRate: [70, 140], gritT: 0.14, gritBig: 1.6, gritMid: '#5c5a62', gritR: [0.35, 0.55], roll: [0.15, 0.3], thump: [0.015, 0.02],
    snd: [[1.9, 4.0, 2.2, -1.9], [4.0, 5.1, 1.0, -0.9]], sub: [0.9, 0.1], hand: 0, pref: 0.12, landR: 2, landIn: 0.1, hold: 1.4, inT: 0.12, after: 0.08 }, // pref: the outside boot preferred by this much of a stride; landR: the clock driving the plant down; hold: its stance stretched by; inT: the body's ease in (s); after: held past its toe-off (s); snd: the plant's and the drive's level under the pivot's (dB): [run, sprint, run's and sprint's gain toward a sharp cut]; sub: the plant's stomp, more (run, sprint)
  // ── the moves' context (2026-12-07, the director: "how intensely they happen more smartly and context/speed and ground dependent"):
  // one 0-1 from her speed at the event, 0 at the jog (movement.js MV.RUN 7.2) up to 1 at the sprint (MV.SPRINT 10.5, full from 10.4 so
  // the sprint's own speed is exactly 1 and its moves are frame for frame what passed), smoothstepped between. The starts, stops, 180°
  // pivots and cuts scale their sparks, scars, camera and sound by it; the dust keeps a floor (dust), the sound's level one (snd, -8 dB);
  // a jog's start keeps a slight lean of the drive's pose (pose), no push-off. jog: no skid on a stop (a plain stop: the stride steps
  // out of it and the stand settles her, settleFeet)
  CTX: { jog: 7.2, sprint: 10.4, dust: 0.35, snd: 0.4, pose: 0.3 },
  ctxK(v) { return sstep(this.CTX.jog, this.CTX.sprint, v); },
  ctxDust(k) { return k >= 1 ? 1 : lerp(this.CTX.dust, 1, k); },
  ctxG(k) { return k >= 1 ? 1 : lerp(this.CTX.snd, 1, k); }, // (exactly 1 at the sprint)
  ctxA(k) { return k >= 1 ? [] : [this.ctxG(k)]; }, // (a level for a call that takes one last, left off at the sprint: its call the same)
  // the ground under her (World.surfaceKind): sparks and scars only off a hard floor; none off soft ground (a town's planted 'leaf' and
  // 'pool' beds). Where nothing names it (the playground's concrete) it is hard. The dust stays everywhere (the floor's own colour: FX.matter)
  SOFT: new Set(['leaf', 'pool']),
  ctxHard(x, y, z) { const k = World.surfaceKind?.(x, y, z); return k && this.SOFT.has(k) ? 0 : 1; },
  driveLive(e) {
    const m = this.st(e), d = m.drive, speed = Math.hypot(e.vx, e.vz);
    const ok = e.state === 'free' && e.onGround && !e.guarding && !m.loadL && !m.story && !(e.rushCharge > 0) && !(e.anim.clip && !e.anim.done) && !m.brake && !(e.jumpCharging && e.jumpCharging());
    const mv = e.worldMove(Input.stick()), mag = Math.hypot(mv[0], mv[1]), fresh = e.time - (m.stickLowT ?? -9) < 0.12;
    if (mag < 0.5) m.stickLowT = e.time; // (a start is the stick pushed: held into a wall she stands, as today)
    const gearUp = !!e.sprint && !m.sprintWas; m.sprintWas = !!e.sprint; // (the sprint latched this frame)
    if (d) { if (ok && !e.walkToggle && d.t - (d.t0 || 0) <= d.T && !(d.t > 0.1 && speed < 0.5)) return true; m.drive = null; if (m.run) { m.run.dk = 0; m.run.dkPush = null; } return false; }
    if (!ok || mag < 0.5 || e.walkToggle || e.rush) return false;
    const walk = e.anim.proc === mvVeeWalk; let kind;
    if (e.sprint) { const dash = e.time - (m.dashSeenT ?? -9) < 0.05;
      if (dash && speed >= 9) kind = 'dash'; else if (gearUp && !(e.time - (m.dashSeenT ?? -9) < 0.4) && e.anim.proc === mvVeeRun && speed > 4 && speed < 8.5) kind = 'gear'; else return false; }
    else if (walk && speed < 3.2) kind = 'walk'; else if (!walk && speed < 1 && fresh && e.anim.proc !== mvVeeRun) kind = 'idle'; else return false;
    const D = this.DRIVE[kind], N = speed > 0.3 ? [e.vx / speed, e.vz / speed] : [mv[0] / mag, mv[1] / mag];
    // (from standing more than 65° off her facing: a pivot on the outside boot first; turning right, the left boot is the outside one)
    const off = kind === 'idle' ? wrapAngle(Math.atan2(N[0], N[1]) - e.yaw) : 0, pv = Math.abs(off) > d2r(this.DRIVE.pivotAt);
    const ck = this.ctxK(e.sprint ? this.CTX.sprint : this.CTX.jog); // (from standing or the walk she starts into the jog: 0; the sprint's catch and gear change 1)
    m.drive = { kind, ck, hk: this.ctxHard(e.x, e.y, e.z), P: ck >= 1 ? 1 : lerp(this.CTX.pose, 1, ck), t: 0, t0: pv ? null : 0, T: D.T, I: D.I, N, ph: pv ? 'pivot' : 'load', out: 0, seeded: kind === 'dash' || kind === 'gear', kickT: null, pv, outside: pv ? (off < 0 ? 'L' : 'R') : null, sg: 1 };
    if (m.run) m.run.dk = 0;
    return true;
  },
  // the drive's clock (d.tt, from the coil; a pivot first holds it at 0 till she faces the new line) and the push-off on the acceleration
  cutTick(e, m, w, speed) {
    const C = this.CUT, B = this.BRAKE; let c = m.cut;
    if (c && e.time - c.last > 0.1) { c = m.cut = null; } // (an action had her in between: gone)
    // the stride's clock (only her drawn stride's: the physics never reads it) warped by the cut and paid back after it, so the stride
    // comes out of the corner in today's step
    w.cR = 1;
    if (!c && w.cDebt) { w.cR = 1 + clamp(w.cDebt / (w.rate * 0.18), -0.45, 0.9); if (Math.abs(w.cDebt) < 0.004) w.cDebt = 0; else w.cDebt -= w.dt * w.rate * (w.cR - 1); }
    const ok = e.state === 'free' && e.onGround && !e.guarding && !(e.rushCharge > 0) && !m.loadL && !m.story && !m.brake && !m.drive && !(e.anim.clip && !e.anim.done) && !(e.jumpCharging && e.jumpCharging());
    const mv = e.worldMove(Input.stick()), mag = Math.hypot(mv[0], mv[1]);
    const lp = (side) => veeCycle(w.phase + (side === 'L' ? 0.5 : 0));
    if (!c) {
      w.ck = 0;
      if (!ok || speed < C.from || (w.bkHeldT || 0) < 0.25 || mag < 0.5 || (w.hiK || 0) > 0.5) return;
      const D = [e.vx / speed, e.vz / speed], dot = (mv[0] * D[0] + mv[1] * D[1]) / mag;
      if (dot > Math.cos(d2r(C.lo)) || dot < B.pivotDot) return;
      const d = wrapAngle(Math.atan2(mv[0], mv[1]) - Math.atan2(D[0], D[1])), sg = Math.sign(d) || 1, outside = sg > 0 ? 'R' : 'L';
      // the plant: a boot early in its stance takes it now; else the one that comes down soonest, the outside boot when it is near enough,
      // driven down at twice the stride's rate
      let best = null;
      for (const side of ['R', 'L']) { const p = lp(side), at = p < 0.4 * w.duty ? 0 : 1 - p, sc = at - (side === outside ? C.pref : 0); if (!best || sc < best.sc) best = { side, at, sc }; }
      const foot = best.side, a = best.at;
      if (w.cDebt) w.cDebt = 0;
      c = m.cut = { t: 0, D, N: [mv[0] / mag, mv[1] / mag], s: sg, I: clamp01((speed - C.from) / 6), ck: this.ctxK(Math.max(speed, w.vEv ?? 0)), hk: this.ctxHard(e.x, e.y, e.z), K: lerp(0.45, 1, sstep(d2r(C.lo), d2r(135), Math.abs(d))), foot, outside,
        a, st: a > 0 ? 'land' : 'stance', pP: lp(foot), mS: 1, debt: 0, planted: false, P0: null, SD: null, pt: 0, last: e.time, sparkAcc: 0, dustAcc: 0, out: null, skid: false, bit: false, off: false };
    }
    c.last = e.time; c.t += w.dt; if (!e.anim.onSwitch) e.anim.onSwitch = (fn) => this.cutHandoff(e, fn);
    if (mag > 0.5) { c.N[0] = mv[0] / mag; c.N[1] = mv[1] / mag; }
    const q = w.feet.find((f) => f.side === c.foot), p = lp(c.foot);
    // the clock: down fast, the stance slowed through the corner, then paid back
    if (c.st === 'land' && p < c.pP - 0.5) c.st = 'stance'; // (its clock wrapped: down)
    c.pP = p;
    if (c.st === 'stance' && !c.mSset) { c.mSset = true; c.mS = Math.max(0.35, 1 / C.hold); }
    if (c.st === 'stance' && p >= w.duty) c.st = 'swing';
    w.cR = c.out != null ? 1 : c.st === 'land' ? 1 + (C.landR - 1) * sstep(0, C.landIn, c.t) : c.st === 'stance' ? c.mS : 1; // (the clock eased up to speed: a stride hurried in one frame threw the hips)
    c.debt += w.dt * w.rate * (1 - w.cR);
    if (c.out == null && (!ok || c.t >= C.T || (c.st === 'swing' && c.pt > 0 && c.sw > C.after))) c.out = c.t;
    c.act = damp(c.act ?? 1, ok ? 1 : 0, 22, w.dt); // (an action's own pose takes her: the cut's drop given up to it at once)
    if (c.st === 'swing') c.sw = (c.sw || 0) + w.dt;
    const fade = c.out == null ? 1 : 1 - sstep(c.out, c.out + C.out, c.t);
    w.ck = sstep(0, C.inT, c.t) * fade;
    if (q && !c.planted && q.down && c.st !== 'land' && c.out == null && p < w.duty) {
      c.planted = true; c.P0 = q.flat.clone(); q.weld = true; const v = Math.max(speed, 0.5); c.SD = [e.vx / v, e.vy === undefined ? 0 : 0, e.vz / v]; this.cutPlant(e, c, q); }
    if (c.planted && q) {
      c.pt += w.dt;
      if (c.pt < C.gritT && q.down && c.out == null) { c.gritAcc = (c.gritAcc || 0) + w.dt * lerp(C.gritRate[0], C.gritRate[1], c.I) * c.K * c.ck; const g = Math.floor(c.gritAcc); if (g > 0) { c.gritAcc -= g; this.cutGrit(e, c, e.J['boot' + q.side]?.treadWorld || q.flat, g); } }
      if (q.down && q.weld) {
        const S = lerp(C.skid[0], C.skid[1], c.I) * c.K, u = Ease.outCubic(clamp01(c.pt / C.skidT)); // (the plant skids on along her line, then bites)
        q.flat.x = c.P0.x + c.SD[0] * S * u; q.flat.z = c.P0.z + c.SD[2] * S * u;
        c.skid = c.pt < C.skidT && c.out == null;
        if (c.skid) { this.cutFx(e, c, q, speed, w.dt); if (e === Player && c.ck * c.hk > 0) { const a = e.J['boot' + q.side]?.treadWorld; if (a) this.scarDrag(c, { x: q.flat.x, y: a.y, z: q.flat.z }, (0.03 + 0.02 * c.I) * c.ck, 1 + 1.2 * c.I, c.I); } } // (the heel's scar drawn as it skids)
        else if (!c.bit) { c.bit = true; if (e === Player) Sound.heelScrape(0); const a = c.ck * c.hk > 0 ? e.J['boot' + q.side]?.treadWorld : null; // (no scar at the jog)
          if (a && typeof Impact !== 'undefined') { if (e === Player) this.scarDrag(c, { x: q.flat.x, y: a.y, z: q.flat.z }, (0.03 + 0.02 * c.I) * c.ck, 1 + 1.2 * c.I, c.I, true); else Impact.hit(1 + 1.2 * c.I, 'line', [c.P0.x, a.y, c.P0.z], [c.SD[0], 0, c.SD[2]], { W: (0.03 + 0.02 * c.I) * c.ck, L: Math.max(0.3, S + 0.12), dust: false, cold: true }); } } // (the heel's short scar)
      } else if (!q.down && !c.off) { c.off = true; if (c.skid && e === Player) Sound.heelScrape(0); c.skid = false; this.cutDrive(e, c); }
    }
    if (fade <= 0) { if (c.skid && e === Player) Sound.heelScrape(0); w.cDebt = (w.cDebt || 0) + c.debt; m.cut = null; w.ck = 0; }
  },
  // the cut's sound, dB under the pivot's own (Neon's round 1: the run's cut too polite): the run's ~3.5 dB under, the sprint's ~5.5-6 (the
  // pivot's level climbs with the speed on its own), a sharper angle a little louder at a run; which: 0 the plant, 1 the drive
  cutDb(c, which) { const S = this.CUT.snd[which], k = (c.K - 0.64) / 0.36; return lerp(S[0], S[1], c.I) - lerp(S[2], S[3], c.I) * k; },
  // the plant: a bite of sparks and grit flung out off the boot, the cloth and hair thrown outward, the heel's stab (the pivot's, lighter)
  cutPlant(e, c, q) {
    const C = this.CUT, I = c.I * c.K, at = q.flat, Rx = -c.D[1], Rz = c.D[0], ox = c.s * Rx, oz = c.s * Rz; // (o: outward, away from the corner)
    FX.dust(at.x, at.y, at.z, Math.round((3 + 6 * I) * this.ctxDust(c.ck)), { dir: [c.D[0] * 0.6 + ox, c.D[1] * 0.6 + oz], speed: 2.5 + 3 * I, up: 0.45, size: [0.12, 0.3], life: [0.3, 0.55] });
    for (let i = 0, n = Math.round(lerp(C.sparks[0], C.sparks[1], c.I) * c.K * c.ck * c.hk); i < n; i++) { const v = crand(2.5, 6.5) * (0.6 + 0.6 * I);
      FX.spark(at.x, at.y + 0.01, at.z, (c.D[0] * crand(0.3, 0.9) + ox * crand(0.5, 1.1)) * v, crand(0.8, 3), (c.D[1] * crand(0.3, 0.9) + oz * crand(0.5, 1.1)) * v,
        { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.18, 0.38), grav: 9, len: (0.06 + 0.04 * I) * C.sparkL, width: 0.014 * C.sparkW }); }
    this.cutGrit(e, c, at, Math.round(lerp(C.grit[0], C.grit[1], c.I) * c.K * c.ck)); // (the bite's dark grit, flung out)
    const k = lerp(C.hair[0], C.hair[1], c.I) * c.K, L = C.hairSide; e.clothImpulse = [ox * k * L + c.D[0] * k * 0.4, 0, oz * k * L + c.D[1] * k * 0.4, C.hairK]; // (hairSide: less sideways, so the hair never sets in a flat plank, Neon's round 2)
    if (e === Player) { Sound.pivotPlant(lerp(0.2, 0.8, I), Math.pow(10, -this.cutDb(c, 0) / 20) * this.ctxG(c.ck), lerp(C.sub[0], C.sub[1], c.I)); if (c.ck > 0) Cam.kickDir(ox, -0.5, oz, (0.006 + 0.01 * I) * c.ck); }
    e.vm.run?.events.push(this.footEvent(e, 'strike', q.side, at, 1));
  },
  // dark grit off the biting boot: the floor's own dark chips thrown out of the corner, landing ~35-55 cm out past the boot (Neon's round 1:
  // the grit read nowhere from behind)
  cutGrit(e, c, at, n) {
    const C = this.CUT, ox = -c.s * c.D[1], oz = c.s * c.D[0], M = FX.matter?.(at.x, at.y, at.z), col = M ? [M.dark, M.chips[2]] : ['#25222a', '#3a3640'];
    for (let i = 0; i < n; i++) { const vy = crand(1.1, 1.9), h = crand(C.gritR[0], C.gritR[1]) * 22 / (2 * vy), a = crand(-0.5, 0.5), dx = ox + c.D[0] * (0.35 + a), dz = oz + c.D[1] * (0.35 + a), L = Math.hypot(dx, dz) || 1;
      FX.shard(at.x + crand(-0.03, 0.03), at.y + 0.03, at.z + crand(-0.03, 0.03), dx / L * h, vy, dz / L * h, { size: crand(0.018, 0.04) * lerp(1, C.gritBig, c.I), color: cpick(c.I > 0.5 ? [...col, C.gritMid] : col), life: crand(0.5, 0.9), grav: 22 }); } // (the sprint's chunks bigger, some mid-charcoal: they read on shadowed tarmac from behind)
  },
  // the skid: sparks and grit streamed off the biting boot, outward and on along her line, the steel's scrape
  cutFx(e, c, q, speed, dt) {
    const C = this.CUT, I = c.I * c.K, tip = e.J['boot' + q.side]?.treadWorld || q.flat, Rx = -c.D[1], Rz = c.D[0], ox = c.s * Rx, oz = c.s * Rz;
    if (e === Player) Sound.heelScrape(speed, 0.3, lerp(0.15, 0.4, I), 0, ...this.ctxA(c.ck));
    c.sparkAcc += dt * lerp(C.rate[0], C.rate[1], c.I) * c.K * c.ck * c.hk;
    for (; c.sparkAcc >= 1; c.sparkAcc--) { const v = Math.max(2.5, speed) * crand(0.35, 0.8);
      FX.spark(tip.x, tip.y + 0.01, tip.z, (c.D[0] * crand(0.3, 0.8) + ox * crand(0.4, 1)) * v, crand(0.6, 2.6), (c.D[1] * crand(0.3, 0.8) + oz * crand(0.4, 1)) * v,
        { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.14, 0.3), grav: 9, len: (0.05 + 0.04 * I) * C.sparkL, width: 0.013 * C.sparkW }); }
    c.dustAcc += dt * lerp(C.dust[0], C.dust[1], c.I) * c.K * this.ctxDust(c.ck);
    for (; c.dustAcc >= 1; c.dustAcc--) FX.dust(tip.x, tip.y, tip.z, 1, { dir: [c.D[0] * 0.5 + ox, c.D[1] * 0.5 + oz], speed: 2 + 3 * I, up: 0.4, size: [0.1, 0.26], life: [0.28, 0.5] }); // (the rooster tail, outward)
  },
  // the drive out of it: the plant boot's toe-off, a burst of grit back off it along the old line and the launch's crack (lighter)
  cutDrive(e, c) {
    const q = e.vm.run?.feet.find((f) => f.side === c.foot), a = q?.lastTread || q?.flat; if (!a) return; const I = c.I * c.K, N = c.N;
    FX.dust(a.x, a.y, a.z, Math.round((2 + 6 * I) * this.ctxDust(c.ck)), { dir: [-N[0], -N[1]], speed: 2.5 + 3 * I, up: 0.4, size: [0.1, 0.28], life: [0.25, 0.5] });
    for (let i = 0, n = Math.round((3 + 10 * I) * c.ck * c.hk); i < n; i++) FX.spark(a.x, a.y + 0.01, a.z, -N[0] * crand(2, 5.5) + crand(-1.5, 1.5), crand(0.5, 2.2), -N[1] * crand(2, 5.5) + crand(-1.5, 1.5),
      { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.12, 0.26), grav: 9, len: (0.05 + 0.03 * I) * this.CUT.sparkL, width: 0.012 * this.CUT.sparkW });
    if (e === Player) Sound.pivotLaunch(lerp(0.15, 0.7, I), Math.pow(10, -this.cutDb(c, 1) / 20) * this.ctxG(c.ck));
  },
  // an action over a live cut (a dash, a slide: its proc blends from her solved pose and its speed, rig.js setProc): the cut's own speed taken
  // out of them and a share of its offset, so the action takes over from her body, not from the cut's drop still under way (Neon's round 1:
  // the cancels in its first frames popped ~1 cm more than today's)
  cutHandoff(e, proc) {
    const fn_isSlide = (f) => typeof PROC_SLIDE !== 'undefined' && (f === PROC_SLIDE || f === globalThis.mvSlide);
    const w = e.vm?.run, S = e.anim?.solved, o = w?.cOff; if (!o || !S || proc === mvVeeRun || e.anim.proc !== mvVeeRun || !(w.ck > 0)) return;
    if (fn_isSlide(proc)) { w.cOff = null; return; } // (the slide goes on down: the cut's sink is its own way, kept)
    for (const c in o) { S.vel[c] -= w.cVel[c] || 0; S.pose[c] -= o[c] * this.CUT.hand; }
    w.cOff = null;
  },
  // the cut's body over the stride's: low and banked into the corner, the head in the new line and level, the inside shoulder dipped
  cutBody(e, w, out) {
    const c = e.vm.cut, k = w.ck || 0; if (!c || !(k > 0)) { w.cOff = null; return; }
    const o0 = { hy: out.hy, lean: out.lean, hdP: out.hdP, roll: out.roll, pR: out.pR, hx: out.hx, hdY: out.hdY };
    const C = this.CUT, I = c.I, K = c.K, sg = c.s, bank = d2r(lerp(C.bank[0], C.bank[1], I)) * K * k, lean = d2r(lerp(C.lean[0], C.lean[1], I)) * K * k;
    c.dip = damp(c.dip ?? 0.55, c.planted ? 1 : 0.55, 9, w.dt); const dip = c.dip; // (deepest once the plant bites, sunk into over ~0.15 s)
    out.hy -= lerp(C.drop[0], C.drop[1], I) * K * k * dip * (c.act ?? 1); out.lean += lean; out.hdP -= lean * 0.6;
    out.roll -= sg * bank; out.pR -= sg * bank * 0.55; out.hx -= sg * bank * 0.08;
    const rem = clamp(wrapAngle(Math.atan2(c.N[0], c.N[1]) - e.yaw), -d2r(C.head), d2r(C.head)); out.hdY -= rem * k;
    if (sg > 0) out.sL -= C.shoulder * K * k; else out.sR -= C.shoulder * K * k; // (the inside shoulder dipped into the apex)
    { const o = {}, v = w.cVel || (w.cVel = {}), was = w.cOff; for (const ch in o0) { o[ch] = out[ch] - o0[ch]; v[ch] = was && w.dt > 0 ? (o[ch] - was[ch]) / w.dt : 0; } w.cOff = o; } // (cutHandoff)
    w.ckHR = sg * bank * C.hroll;
  },
  driveTick(e, m, w, speed) {
    const d = m.drive; if (!d) { w.dk = 0; w.dkP = 0; w.dkF = 0; return; }
    const D = this.DRIVE[d.kind], dt = w.dt, mv = e.worldMove(Input.stick()), held = Math.hypot(mv[0], mv[1]) > 0.1;
    if (speed > 0.3) { d.N[0] = e.vx / speed; d.N[1] = e.vz / speed; }
    if (!d.seeded) { d.seeded = true; this.seedStride(e, w);
      const q = w.feet.find((f) => f.down); w.dkPush = q ? q.side : null; d.push = w.dkPush; w.dkPush0 = w.dkPush; w.dkSeed = !!q; if (q) q.weld = true; // (the push boot taken from where it stands, never blended toward the stand's root-carried foot: runBoot)
      e.anim.procBlendDur = Math.min(e.anim.procBlendDur, 0.1); w.blend = 0.1; } // (the coil on its own frames: the stand's pose handed over in ~0.1 s, never sprung in over the jog's 0.24)
    if (d.kind === 'dash' || d.kind === 'gear') { const q = w.feet.find((f) => f.down); if (q && !d.push) d.push = q.side; }
    d.sg = (d.push || 'L') === 'L' ? 1 : -1;
    d.t += dt;
    // the pivot: the welded outside boot turned on its ball with her, the drive's clock held till she faces where she is going
    if (d.t0 == null) { const face = Math.abs(wrapAngle(Math.atan2(d.N[0], d.N[1]) - e.yaw));
      // (2026-12-07 r3: turned on the ball's heel side, between the ball and the ankle: about the toe's tread the ankle swung 34 cm round)
      const q = w.feet.find((f) => f.weld); if (q) { const Lz = (VEE_HEEL_ROWS.at(-1)[0] - this.DRIVE.pvZ) * (e.scale || 1), y0 = q.yaw;
        q.yaw += wrapAngle(e.yaw - q.yaw) * (1 - Math.exp(-30 * dt)); q.flat.x += Lz * (Math.sin(q.yaw) - Math.sin(y0)); q.flat.z += Lz * (Math.cos(q.yaw) - Math.cos(y0)); }
      w.dkP = sstep(0, 0.05, d.t) * sstep(d2r(this.DRIVE.faceAt) - 0.2, d2r(this.DRIVE.faceAt) + 0.3, face);
      if (face < d2r(this.DRIVE.faceAt) || d.t >= this.DRIVE.pivotT) d.t0 = d.t; }
    else w.dkP = damp(w.dkP || 0, 0, 30, dt);
    const tt = d.t0 == null ? 0 : d.t - d.t0; d.tt = tt;
    if (!held && !d.out) d.out = Math.max(tt, 1e-4); // (the stick let go: it eases out over ~0.1 s, the stride and the stop have her)
    const K = d.pv ? this.DRIVE.pvKick : D.kick; // (out of a pivot the load is already in her: the push follows in 1.5 frames)
    const rise = d.t0 == null ? 0 : sstep(0, D.rise, tt), fall = d.out ? 1 - sstep(d.out, d.out + this.DRIVE.end, tt) : 1 - sstep(D.T * D.fall, D.T, tt);
    w.dkF = D.flare ? rise * fall * (1 - sstep(D.flare[2], D.flare[3], tt)) : 0; // (the sprint's carry whipped out and back on the hilt in ~4-6 frames)
    w.dk = rise * fall * d.P; w.dkH = (d.t0 == null ? 0 : sstep(0, Math.max(D.rise, 0.075), tt)) * fall * (d.kind === 'idle' ? 1 - 0.7 * sstep(K, K + 0.1, tt) : 1) * d.P; // (P: a jog's start keeps a slight lean of it: ctxK) if (d.out && tt >= d.out + this.DRIVE.end) d.t = d.T + (d.t0 || 0) + 1; // (dkH: the hips' height sunk over ~4.5 frames, under the gate's 5 cm a frame; the coil itself on its 3)
    d.ph = d.t0 == null ? 'pivot' : d.kickT == null ? 'load' : tt < K + 0.08 ? 'drive' : 'rise';
    m.sharpLegs = d.kind === 'dash' && tt < 0.06;
    // the push-off, on the acceleration (out of a dash, its landing): dust and grit thrown back off the push boot's tread, a scuff on the
    // tarmac, the cloth and hair snapped back, the sound, the camera's snap
    // (a pivot's push never before ~4 frames: a quick quarter-turn still loads; caught in a stride's flight, the push waits up to 0.1 s for
    // the next boot down and goes off that one: never sparks off a boot in the air)
    const qp = d.push && w.feet.find((f) => f.side === d.push), qd = qp?.down ? qp : w.feet.find((f) => f.down);
    if (d.kickT == null && d.t0 != null && tt >= K && !(d.pv && d.t < this.DRIVE.pvMin) && (qd || !qp || tt >= K + 0.1)) {
      d.kickT = 0; const N = d.N, I = D.I, Rx = -N[1], Rz = N[0], q = qd || qp;
      const B = e.J['boot' + (q?.side || d.push || 'L')], a = _vkU.copy(q && q.down ? q.flat : (B?.treadWorld || _vkU.set(e.x, e.y, e.z))); a.y = World.groundAt(a.x, a.z, e.y + 0.32);
      const twin = d.kind === 'dash' ? 2 : 1, grit = (!!qd || !qp) && d.ck > 0; // (grit, sparks and the scuff only off a boot on the floor; none into the jog)
      if (grit) for (let j = 0; j < twin; j++) { const sd = twin > 1 ? (j ? 1 : -1) : 0, n = Math.round(lerp(10, 18, I) / twin * d.ck);
        for (let i = 0; i < n; i++) { const l = crand(-0.18, 0.18) + sd * 0.14, ang = sd * d2r(crand(18, 40)), c = Math.cos(ang), sn = Math.sin(ang);
          if (d.kind === 'dash') { if (i < 2 && j === 0) FX.toonDust(a.x + Rx * l, a.y, a.z + Rz * l, 1, { dir: [-(N[0] * c - Rx * sn), -(N[1] * c - Rz * sn)], speed: crand(2, 3), up: 0.1, size: [0.06, 0.09], life: [0.14, 0.2], color: '#8e9298' }); } // (out of a dash: one small hard grey scuff, no soft cloud, d2)
          else FX.dust(a.x + Rx * l, a.y, a.z + Rz * l, 1, { dir: [-(N[0] * c - Rx * sn), -(N[1] * c - Rz * sn)], speed: crand(4.5, 7), up: 0.14, size: [0.07, 0.19], life: [0.18, 0.36] }); } }
      if (grit) for (let i = 0, n = Math.round(lerp(12, 22, I) * d.ck * d.hk); i < n; i++) FX.spark(a.x, a.y + 0.01, a.z, -N[0] * crand(3, 7) + Rx * crand(-2, 2), crand(0.3, 1.6), -N[1] * crand(3, 7) + Rz * crand(-2, 2),
        { cold: true, color: cpick(['#ffffff', '#fff2c8', '#ffd08a']), life: crand(0.1, 0.22), grav: 9, len: crand(0.08, 0.12), width: 0.013 });
      if (grit && typeof Impact !== 'undefined' && e.onGround) Impact.hit(1 + 0.8 * I, 'line', [a.x - N[0] * 0.38, a.y, a.z - N[1] * 0.38], [N[0], 0, N[1]], { W: 0.07 * d.ck * d.hk, L: lerp(0.65, 0.85, I), dust: false, cold: true });
      const k = lerp(8, 10, I) * d.P; e.clothImpulse = [-N[0] * k, -1.5, -N[1] * k, 6]; // (the trousers' cuffs and the hair thrown back and a little down, its tips drooping off sooner than the brake's: r3, no clump)
      if (e === Player && d.ck > 0) { Sound.driveKick(I); Cam.kickDir(N[0], -0.4, N[1], (0.014 + 0.014 * I) * d.ck); } // (into the jog: the stride's own footfall only)
    } else if (d.kickT != null) d.kickT += dt;
  },
  // the drive's pose over the stride's: the coil (sunk, the hips pulled back, the hips turned off the push side and the shoulders wound
  // against them) and the surge at the kick; in a pivot only the hips and shoulders leading round into the new line, no crouch
  driveBody(e, w, out) {
    const d = e.vm.drive, k = w.dk || 0, kp = w.dkP || 0; if (!d || !(k > 0 || kp > 0)) return;
    const D = this.DRIVE[d.kind], tt = d.tt || 0, sg = d.sg, hd = out.hdY;
    if (kp > 0) { const off = clamp(wrapAngle(Math.atan2(d.N[0], d.N[1]) - e.yaw), -1.2, 1.2), c = Math.cos(e.yaw), sn = Math.sin(e.yaw), r = -0.09 * kp / (e.scale || 1);
      out.yaw += off * 0.65 * kp; out.cYaw += off * 0.55 * kp; out.hdY = hd + off * 0.8 * kp; out.hy -= 0.03 * kp;
      out.hz += r * (d.N[0] * sn + d.N[1] * c); out.hx += r * (-d.N[0] * c + d.N[1] * sn); } // (the hips held back off the new line, root-local: she winds before she goes)
    if (!(k > 0)) return;
    const K = d.pv ? this.DRIVE.pvKick : D.kick, surge = sstep(K, K + 0.05, tt), recoil = sstep(0, D.rise, tt) * (1 - surge), hzK = (D.hz[0] * recoil + D.hz[1] * surge * (1 - sstep(K + 0.08, D.T, tt))) * d.P / (e.scale || 1);
    out.hy -= D.drop * (w.dkH ?? k); out.hz += hzK; out.lean += d2r(D.lean) * k; out.cLean += d2r(4) * k; out.hdP -= d2r(D.lean) * 0.7 * k;
    const [hy, cy, cr] = D.coil, kc = d.kind === 'dash' ? w.dkF || 0 : k; // (out of a dash, the shoulders roll on the landing's 3-4 frames)
    out.yaw += sg * d2r(hy) * kc; out.cYaw -= sg * d2r(hy + cy) * kc; out.roll += sg * d2r(cr) * kc;
    out.hdY = hd + (out.hdY - hd) * (1 - k); // (the head stays on the road)
    w.dkTip = D.tip * k;
  },
  // ── System A: the brake (2026-12-06; round 2 after Neon's review, scratch/neon_review/brake_r1_2026-12-06.md). Let go of the stick at a
  // run or a sprint and she brakes side-on: the lead boot stabbed out ahead on its stiletto's tip, toes up, the hips thrown back behind it
  // and the pelvis twisted 40-50° toward the lead side, the shoulders countering, the torso leaned back against the skid, the free arm flung
  // wide and low; both boots carve the tarmac (sparks off the heel, dust, the scrape) until under ~1.2 m/s they weld. On the zero-speed
  // frame the lead slaps flat, the hips bottom out, the chest plunges forward in two frames and the hand snaps to the hilt; then the
  // trailing boot lifts and steps into a ready stance while the lead stays welded, and the stand takes her where she stands (settleFeet).
  // Driven by the physics' own speed, never a clock of its own. Any other input ends it on its frame (runEligible, brakeLive); the feet
  // are eased into whatever takes them (footEase, seedStride).
  // One rule (2026-12-09, the director: "supposed to happen whenever she's going too fast ... it seems pre programmed / scripted, not
  // procedural"): on the ground, free, with more speed along her path than her stick asks for (let go, or thrown back past ~135°), she
  // brakes, however she got it (a run, a sprint, a launch, a landing, a dash's end, a chain of dashes, a slide's or a vault's exit), on its
  // first grounded frame; the physics sheds it at MV.DECEL (1.2x thrown back: the pivot), so the slide grows as the square of the speed.
  // Its size from the speed she brings in: I, 0 at 4.5 m/s to 1 at the sprint (the approved stop, 180 and their timings, unchanged up to
  // there), and O past it, unbounded and soft (log2: 0 at 10.5 m/s, 1 at 19, 2 at 36), which carries the effects' counts and sizes, the scar,
  // the heel's grain and level, and (eased, 1 - e^-O) the hips' drop, the lean back, the twist and at the top the free hand down on the floor
  // (over). A wall that stops her short: the bite's size by the deceleration it gave (brakeAb); the skid's effects by her real travel.
  // Straight stops at or under the jog (7.2 m/s) stay the plain stop (jogStop)
  BRAKE: { from: 4.5, weld: 1.2, inT: 0.09, bodyT: 0.08, relT: 0.12, pivotDot: -0.7, launchT: 0.12, push: 0.55, easeT: 0.18,
    hy: [-0.235, -0.3], bite: [0.025, 0.04], hold: [1 / 60, 2 / 60], stepT0: 0.07, stepT: [0.14, 0.16], riseT: [0.25, 0.28], stepLift: [0.1, 0.115], hyUp: 0.06, gap: 0.24,
    home: { lead: [0.2, 0.22], rear: [0.2, 0.22], gap: 0.6, lift: [0.045, 0.055], hz: 0.012, hy: 0.136 }, // (r3, the director: "transition into leaning standing idle and then ... normal idle": the stop's rise is the step home, homeT)
    lead: { z: [[0.72, 0.66], [0.71, 0.64]], x: [0.1, 0.12], t: [-0.37, -0.43], a: [8, 10] }, rear: { z: [-0.34, -0.30], x: [0.1, 0.12], t: [0.42, 0.50], a: [22, 26] },
    hz: [-0.14, -0.19], back: [19, 26], plunge: [11, 13], twist: [40, 50], counter: [26, 32], pelvis: [0.3, 0.42], chest: [11, 15], side: [0, 0], level: [0.5, 0.7], // (side: the drift's lean off the slide, 10-14°, taken out in r2; level: the counter-roll of the twisted lean, skid and bite)
    pivot: { lead: [0.43, 0.47], rear: [-0.42, -0.47], hy: [-0.22, -0.25], roll: [17, 21], drive: [0.56, 0.6], lift: [0.1, 0.13], lean: [21, 34], hz: 0.1, oblique: 15, launchHy: [-0.17, -0.2], relT: 0.24 },
    sparks: [40, 120], burst: [10, 26], dust: [26, 60], kick: [0.011, 0.025], cloth: [2.0, 2.6], hair: [0.75, 0.95], hairFade: 4.5,
    cam: { over: [0.18, 0.29], punch: [1.75, 2.5], shake: [0.0125, 0.0275], roll: [0.06, 0.12], thump: [0.0125, 0.0175], coil: [1.4, 2.1], kick: [1.5, 2.5], lag: [0.15, 0.25] }, // (r2, the director: "the camera is very aggressive": half, the roll near none) // (the chase camera's answer, render.js Cam: m, degrees)
    oblique: [15, 20], fx: [2, 2.5], fan: [35, 60], mark: [1.2, 2.5], // (the stop's: its skid line turned off her path, a hockey stop's; its spray's count and lateral fan; the heel's scar on the floor, m)
    // past the sprint, by 1 - e^-O: the hips lower (m), the lean back and the twist further (°), the pivot's roll (°); the free hand down to the
    // floor from O hand[0] to hand[1] (~16 to ~27 m/s) out to its side (m) and back off her hips (m), the body rolled over it (°)
    over: { hy: 0.12, back: 9, twist: 8, roll: 8, hand: [0.6, 1.5], handX: 0.3, handZ: -0.28, reach: 50, handHy: 0.14, handBack: 16 } },
  // the speed past what her legs ask for, as the brake's size: O (above)
  brakeO(v) { return Math.log2(1 + Math.max(0, v - MV.SPRINT) / 8.5); },
  // the stick asking for none of her speed: let go, or thrown back past ~135° off her path (the Player's own stick: VeeMove.on is hers alone)
  brakeAsk(e) { const mv = e.worldMove(Input.stick()), mag = Math.hypot(mv[0], mv[1]), sp = Math.hypot(e.vx, e.vz);
    return mag <= 0.1 || (sp > 0.5 && (mv[0] * e.vx + mv[1] * e.vz) / (mag * sp) < this.BRAKE.pivotDot); },
  brakeLive(e) {
    const b = e.vm?.brake;
    return !!b && (!b.done || !!b.rel) && e.state === 'free' && e.onGround && !e.guarding && !(e.jumpCharging && e.jumpCharging()) && !e.vm.loadL && !e.vm.story &&
      !(e.rushCharge > 0) && !(e.anim.clip && !e.anim.done);
  },
  endBrake(e) { const m = e.vm; if (!m) return; if (m.brake && e === Player) Sound.heelScrape(0); if (m.brake?.kind === 'stop' && m.brake.done) m.stopEndT = Time.game; m.brake = null; m.sharpLegs = false; e.hemLift = null; if (m.run) { m.run.bk = 0; m.run.bkF = null; m.run.bkHy = null; m.run.bkHv = 0; m.run.bkLag = 0; } },
  // ended by anything else (an attack, a parry, a dash, a jump, a slide): the action has its frame, the feet are eased from where the
  // brake had them into wherever it puts them over ~4 frames (footEase)
  cutBrake(e) { const J = e.J, m = e.vm; if (m && J?.ftR) { const o = _vkU.set(e.x, e.y, e.z); m.fe = { t: 0, R: J.ftR.clone().sub(o), L: J.ftL.clone().sub(o) }; } // (each foot's place off her root, carried with her: a dash's first frame moves the root 0.35 m)
    // (an action's clip holds its planted feet in the world (rig.js footPlant): held from where the brake's boots stand, stepped from there)
    const an = e.anim; if (J?.ftR && an) { const pl = an.plant || (an.plant = { on: false, R: { x: 0, z: 0, down: false, step: null }, L: { x: 0, z: 0, down: false, step: null } });
      for (const k of ['R', 'L']) { const q = pl[k], f = J['ft' + k], B = J['boot' + k]; if (B && B.down === false) { q.down = false; continue; } q.down = true; q.step = null; q.x = f.x; q.z = f.z; q.lift = 0; q.fly = false; q.seed = true; } }
    this.endBrake(e); },
  footEase(P, p, dt) {
    const m = P.vm, V = p._vee;
    // (under the brake the pose's foot channels carry the brake's boots (the rig draws the boots either way): whatever the next frame blends
    // from (an action's clip, Animator) starts from where her feet are)
    if (m?.brake && m.run?.bk > 0) { const s = P.scale || 1, sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
      for (const k of ['R', 'L']) { const Bo = V?.['boot' + k]; if (!Bo) continue; const a = veeBootAnkle(veeBootTransform(Bo, s), s, _vkO), dx = a.x - P.x, dz = a.z - P.z;
        p['f' + k + 'x'] = (-dx * cy + dz * sy) / s; p['f' + k + 'z'] = (dx * sy + dz * cy) / s; p['f' + k + 'y'] = (a.y - P.y) / s; } }
    const fe = m?.fe; if (!fe) return;
    fe.t += dt || 1 / 60; const k = 1 - Ease.inOutSine(clamp01(fe.t / this.BRAKE.easeT));
    if (k <= 0 || V?.bootR || V?.bootL) { m.fe = null; return; } // (a stride's boots own their feet: seedStride)
    const s = P.scale || 1, sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
    const pl = P.anim?.plant?.on && P.anim.plant;
    for (const k2 of ['R', 'L']) { const a = fe[k2], dx = a.x, dz = a.z, q = pl && pl[k2];
      if (q?.down) { q.x = lerp(q.x, P.x + a.x, k); q.z = lerp(q.z, P.z + a.z, k); } // (a clip's planted foot: held from the eased place, stepped on from there: rig.js footPlant)
      p['f' + k2 + 'x'] = lerp(p['f' + k2 + 'x'] || 0, (-dx * cy + dz * sy) / s, k); p['f' + k2 + 'z'] = lerp(p['f' + k2 + 'z'] || 0, (dx * sy + dz * cy) / s, k);
      p['f' + k2 + 'y'] = lerp(p['f' + k2 + 'y'] || 0, a.y / s, k); }
  },
  // the stride's feet seeded from the brake's boots where they stand: the down one planted on its ball, the other swinging from where it is
  seedStride(e, w) {
    const J = e.J, s = e.scale || 1, toe = VEE_HEEL_ROWS.at(-1);
    for (const [i, q] of w.feet.entries()) { const Bt = J['boot' + q.side]; if (!Bt?.quaternion) continue;
      const at = _vkU.set(0, toe[2] * s, toe[0] * s).applyQuaternion(Bt.quaternion).add(Bt.origin);
      if (veeCycle(w.phase + i * 0.5) < w.duty) { q.down = true; q.flat.copy(at); q.flat.y = World.groundAt(at.x, at.z, e.y + 0.32); q.yaw = Bt.yaw ?? e.yaw; q.release = null; if (q.departure) q.departure.set(0, 0, 0); }
      else { q.down = false; q.release = at.clone(); q.lastTread = q.release; } }
  },
  // the hips under a brake: following the pose's target at up to 8 cm a frame, their speed changing by at most 4 cm a frame (never a pop)
  hipFollow(w, want) {
    if (w.bkHy == null) { w.bkHy = want; w.bkHv = 0; w.bkLag = 0; return want; }
    const f = (w.dt || 1 / 60) * 60, A = 0.03 * f, V = 0.08 * f, d = want - w.bkHy, vd = Math.sign(d) * Math.min(V, A * (Math.sqrt(1 + 8 * Math.abs(d) / A) - 1) / 2); // (the speed it can still brake from in whole frames)
    w.bkHv += clamp(vd - w.bkHv, -A, A); w.bkHy += w.bkHv; w.bkLag = Math.abs(want - w.bkHy) + Math.abs(w.bkHv) * 0.5; return w.bkHy;
  },
  // her stand's place for a foot (settleFeet's stance)
  stanceOf(e, f) { const sheath = e.vGrip === VG.SHEATH; if (globalThis.VEE_WALK_V2 && this.on(e)) return (sheath ? VEE_IDLE.sheath : VEE_IDLE.drawn)[f];
    return f ? [sheath ? -0.12 : -0.16, sheath ? -0.13 : -0.2, -d2r(12)] : [sheath ? 0.095 : 0.13, sheath ? 0.17 : 0.24, d2r(10)]; },
  brakeTick(e, m, w, speed, now) {
    const B = this.BRAKE, prev = w.vPrev ?? speed, pd = w.vDir || (w.vDir = [Math.sin(e.yaw), Math.cos(e.yaw)]);
    if (speed > 0.5) { pd[0] = e.vx / speed; pd[1] = e.vz / speed; }
    w.vPrev = speed; w.vEv = prev; // (vEv: her speed the frame before, the cut's context: its turn has already shed some by its first frame)
    let b = m.brake;
    if (b && !this.brakeLive(e)) { this.cutBrake(e); b = null; }
    const st = Input.stick(), mv = e.worldMove(st), mag = Math.hypot(mv[0], mv[1]), moving = mag > 0.1;
    // (the stride's own clock: the stick held through a quarter second of this stride. Only the jog's plain stop and the cut ask for it; a brake asks nothing of how she came)
    const gap = now - (w.bkLast ?? -9) > 0.1; w.bkLast = now;
    const held = (w.bkHeldT || 0) >= 0.25; w.bkHeldT = moving && !gap && e.state === 'free' ? (w.bkHeldT || 0) + w.dt : 0;
    if (!b) {
      // (the speed she brings into this frame, before its physics took its first share: stateFree's; out of another state this frame, where it left her)
      const vIn = e.preVT === e.time && e.preV != null ? e.preV : gap ? speed : prev;
      if (e.state !== 'free' || !e.onGround || vIn < B.from || e.guarding || (e.rushCharge > 0) || m.loadL || m.story || (e.anim.clip && !e.anim.done) || (e.jumpCharging && e.jumpCharging())) { w.bk = 0; w.bkF = null; return; }
      const D = [pd[0], pd[1]], J = e.J, rev = moving && (mv[0] * D[0] + mv[1] * D[1]) / mag < B.pivotDot; // (the stick let go: a stop; thrown back past ~135°: a pivot)
      if (moving && !rev) { w.bk = 0; w.bkF = null; return; }
      if (!rev && !(this.ctxK(vIn) > 0)) { w.bk = 0; w.bkF = null; if (e === Player && J && held) this.jogStop(e, D, vIn); return; } // (at the jog a plain stop: no skid, the stride and the stand have her: ctxK)
      // the lead: whichever boot is further ahead along her path
      const ahead = (k) => { const t = J['boot' + k]?.treadWorld || J['ft' + k]; return (t.x - e.x) * D[0] + (t.z - e.z) * D[1]; };
      const lead = ahead('R') >= ahead('L') ? 'R' : 'L';
      b = m.brake = { kind: 'stop', D, H: Math.atan2(D[0], D[1]), v0: vIn, I: clamp01((vIn - B.from) / 6), O: this.brakeO(vIn), ck: this.ctxK(vIn), hk: this.ctxHard(e.x, e.y, e.z), lead, sg: lead === 'R' ? 1 : -1, t: 0, u: 0, tz: -1,
        ph: 'in', weld: false, done: false, sparkAcc: 0, dustAcc: 0, F: {}, root0: new V3(e.x, e.y, e.z), aPk: 0, real: vIn, lx: null, lz: null };
      for (const k of ['R', 'L']) { const Bt = J['boot' + k]; b.F[k] = { o0: Bt?.origin ? Bt.origin.clone() : J['ft' + k].clone(), p0: Bt?.pitch || 0, y0: Bt?.yaw ?? e.yaw, pos: new V3(), at: null, pitch: 0, yaw: 0, cz: 0, cy: 0, skid: false, air: false }; }
      if (rev) this.pivotSet(b, mv, mag);
      if (e === Player && J) { b.scarL = []; b.cx = { b, R: b.O, fc: true }; this.cue(e, 'brake', 'release', b.cx); } // (her brake's sheet, SHEETS.brake; R: its size past the sprint, O)
      w.bkHy = null; w.bkHv = 0;
      w.events.push(this.footEvent(e, 'strike', b.lead, J['ft' + b.lead], 1)); // (no slide's drop here: it spiked the skid's start over the bite, round 5)
    } else if (!b.rel) {
      const fwd = moving ? (mv[0] * b.D[0] + mv[1] * b.D[1]) / mag : 0;
      if (b.kind === 'stop' && moving && fwd < B.pivotDot && b.tz < 0) this.pivotSet(b, mv, mag); // (thrown back mid-stop, still moving: the stop's bite is the pivot's)
      else if (b.kind === 'stop' ? moving : fwd > 0.3 && b.tz < 0) { this.seedStride(e, w); b.rel = 1e-6; b.relK = w.bk || 0; b.ph = 'rel'; m.sharpLegs = false; } // (the stick again, at any point of it, or back forward mid-pivot: the physics has it this frame, the feet and body follow)
    }
    const I = b.I, dt = w.dt;
    if (b.rel) { // (the release: the brake's body and boots handed to the stride, its phase running again as they go; never a pop)
      const rT = b.relT || B.relT; b.rel += dt; w.bk = b.relK * (1 - Ease.inOutSine(clamp01(b.rel / rT))); w.bkF = b.F;
      if (b.rel >= rT && !(w.bkLag > 0.01)) { this.endBrake(e); w.bk = 0; w.bkF = null; return; }
      w.bk = Math.max(w.bk, 1e-4); // (held open until the hips are back in the stride's: hipFollow)
      if (b.kind !== 'pivot' || b.tz < 0) this.brakeFeet(e, w, b, speed);
      return;
    }
    b.t += dt;
    // (what the floor really took: her travel this frame (a wall stops her short of her speed) and the deceleration's peak, brakeAb)
    if (dt > 0 && b.lx != null) { b.real = Math.hypot(e.x - b.lx, e.z - b.lz) / dt; b.aPk = Math.max(b.aPk, ((b.vL ?? b.v0) - Math.min(speed, b.real)) / dt); } b.lx = e.x; b.lz = e.z; b.vL = Math.min(speed, b.real);
    const along = e.vx * b.D[0] + e.vz * b.D[1];
    b.u = Math.max(b.u, 1 - clamp01(along / b.v0));
    const zero = b.tz < 0 && (along <= 0.02 || speed < 0.02);
    if (zero) { b.tz = 0; if (b.kind === 'pivot') this.pivotPlant(e, m, w, b); else this.brakeBite(e, m, w, b); } else if (b.tz >= 0) b.tz += dt;
    if (!b.weld && speed <= B.weld) { b.weld = true; this.brakeWeld(e, b); }
    const stepT = lerp(B.stepT[0], B.stepT[1], I);
    if (b.kind === 'pivot') {
      b.ph = b.tz >= 0 ? 'launch' : b.t < B.inT ? 'in' : 'skid';
      if (b.tz >= B.launchT) { b.fRel = this.visFrac(b); this.pivotHand(e, w, b); b.rel = 1e-6; b.relK = w.bk || 0; b.relT = B.pivot.relT; b.ph = 'rel'; m.sharpLegs = false; }
    } else {
      b.ph = b.tz < 0 ? (b.t < B.inT ? 'in' : 'skid') : b.tz < B.stepT0 ? 'bite' : 'step';
      if (b.tz >= B.stepT0 + this.homeT(b)[3]) { b.done = true; m.brakeExit = Time.game; }
    }
    w.bk = Ease.inOutSine(clamp01(b.t / B.bodyT)); w.bkF = b.F;
    m.sharpLegs = true;
    this.brakeFeet(e, w, b, speed);
    this.brakeFx(e, w, b, speed, along, dt);
  },
  // each boot's place this frame: [contact point on the floor (world), pitch, yaw, contact (stiletto tip or toe)]; skidding with her root
  // until the weld, held where it is after; blended in from where the stride had it over the first 70 ms
  brakeFeet(e, w, b, speed) {
    const B = this.BRAKE, I = b.I, s = e.scale || 1, D = b.D, Rx = -D[1], Rz = D[0], toe = VEE_HEEL_ROWS.at(-1), tip = VEE_HEEL_SPIKE.tip, pv = b.kind === 'pivot';
    const a = Ease.inOutSine(clamp01(b.t / B.inT)), slap = b.tz < 0 ? 0 : sstep(0, 0.03, b.tz), P = B.pivot;
    for (const k of ['R', 'L']) {
      const F = b.F[k], lead = k === b.lead, sgn = lead ? b.sg : -b.sg, L = lead ? B.lead : B.rear;
      if (pv && b.tz >= 0 && F.wy0 !== undefined) { this.launchFoot(e, b, F, lead, k); continue; }
      if (!pv && F.at && b.tz >= B.stepT0 + (lead ? 0 : this.homeT(b)[1])) { this.stepFoot(e, b, F, k); continue; }
      let z, x, pitch, yaw, heel;
      const coil = pv ? sstep(0.1, 0.85, b.u) : 0;
      if (lead) { const zz = L.z[0]; z = pv ? lerp(P.lead[0], P.lead[1], I) : lerp(lerp(zz[0], zz[1], b.u), lerp(L.z[1][0], L.z[1][1], b.u), I); x = sgn * lerp(L.x[0], L.x[1], I);
        pitch = lerp(L.t[0], L.t[1], I) * (1 - slap); yaw = b.H - sgn * d2r(lerp(L.a[0], L.a[1], I)) + (pv ? b.s * d2r(35) * coil : 0); heel = 1; }
      else { z = pv ? lerp(P.rear[0], P.rear[1], I) : lerp(L.z[0], L.z[1], I); x = sgn * lerp(L.x[0], L.x[1], I); pitch = lerp(L.t[0], L.t[1], I) * (1 - 0.5 * slap);
        yaw = b.H - sgn * d2r(lerp(L.a[0], L.a[1], I)) + (pv ? b.s * d2r(60) * coil : 0); heel = 0; }
      F.cz = heel ? tip[0] : toe[0]; F.cy = heel ? tip[1] : toe[2];
      if (!pv) { const o = b.sg * d2r(lerp(B.oblique[0], B.oblique[1], I)) * a, c = Math.cos(o), sn = Math.sin(o), x0 = x; x = x0 * c + z * sn; z = z * c - x0 * sn; } // (the stop's skid turned 15-20° off her path: a hockey stop, both legs seen from behind)
      if (pv) { const o = b.sg * d2r(P.oblique) * coil, c = Math.cos(o), sn = Math.sin(o), x0 = x; x = x0 * c + z * sn; z = z * c - x0 * sn; } // (the coil's line turned ~22° off her path: its width seen from behind)
      if (!F.at) { F.pos.set(e.x + (D[0] * z + Rx * x) * s, 0, e.z + (D[1] * z + Rz * x) * s); F.pos.y = World.groundAt(F.pos.x, F.pos.z, e.y + 0.32); }
      F.pitch = pitch; F.yaw = yaw; F.skid = !F.at && speed > B.weld; F.air = false;
      F.a = a;
    }
    // (the trouser hems, dress.js: the biting boot's hem lifted off its vamp through the skid, the push foot's cuff cleared as it drives)
    const rk = b.lead === 'R' ? 'L' : 'R', H = e.hemLift || (e.hemLift = { R: 0, L: 0 });
    H[b.lead] = pv ? (b.tz >= 0 ? 0.3 * (1 - sstep(0.18, 0.32, b.tz)) : 0) : b.tz < 0 ? 1 : 1 - sstep(0.05, 0.2, b.tz); H[rk] = 0; // (a pivot's push boot is its stabbed lead: only its cuff is lifted; the bent front leg's hem stays on its shoe)
  },
  // the stop's recovery, one motion into her stand (r3; it was the trailing boot stepped up beside the welded lead, the hips risen over them
  // ~55 cm ahead of her root, a breath held there, then two steps back home: "transition into leaning standing idle and then ... normal idle").
  // Now the rise is the step home: the stabbed lead drawn back to its place in her stand, low, and as it comes the trailing boot lifted and set
  // down in its own; the hips rise straight up over her root with them (brakeBody), so she arrives in the stand once
  homeT(b) { const H = this.BRAKE.home, TL = lerp(H.lead[0], H.lead[1], b.I), TR = lerp(H.rear[0], H.rear[1], b.I); return [TL, TL * H.gap, TR, TL * H.gap + TR]; }, // ([lead's step, the rear's start, its step, the end] after stepT0)
  stepFoot(e, b, F, k) {
    const B = this.BRAKE, H = B.home, I = b.I, s = e.scale || 1, lead = k === b.lead, [TL, t1, TR] = this.homeT(b), T = lead ? TL : TR, t0 = B.stepT0 + (lead ? 0 : t1);
    if (!F.step) { const ST = this.stanceOf(e, k === 'R' ? 0 : 1), yawT = e.yaw - ST[2], w = Moves.toWorld(e, ST[0], ST[1], [0, 0]), d = (F.cz + 0.014) * s; // (its contact point (the lead's stiletto, the rear's toe) that far along the boot from its ankle's place)
      const to = new V3(w[0] + Math.sin(yawT) * d, 0, w[1] + Math.cos(yawT) * d); to.y = World.groundAt(to.x, to.z, e.y + 0.32);
      F.step = { from: F.at.clone(), to, p0: F.pitch, y0: F.yaw, y1: yawT, landed: false }; }
    const S = F.step, u = clamp01((b.tz - t0) / T), eu = Ease.inOutSine(u), L = lead ? H.lift : B.stepLift, lift = lerp(L[0], L[1], I) * s;
    F.at = (F.stepAt || (F.stepAt = new V3())).copy(S.from).lerp(S.to, eu); F.at.y += lift * Math.sin(Math.PI * Math.min(1, u * 1.08));
    F.pitch = lerp(S.p0, 0, sstep(0, 0.75, u)) + (lead ? 0.08 : 0.15) * Math.sin(Math.PI * Math.min(1, u / 0.75)); F.yaw = S.y0 + wrapAngle(S.y1 - S.y0) * eu; // (flat before it lands)
    F.skid = false; F.air = u > 0.02 && u < 0.98; F.a = 1;
    if (u >= 1 && !S.landed) { S.landed = true; const m = e.vm; m.run?.events.push(this.footEvent(e, 'settle', k, S.to, 0.7)); }
  },
  // the boot as drawn: its origin from its contact point, pitch and yaw; blended from the stride's own origin over the entry
  brakeBoot(e, F, phase) {
    const s = e.scale || 1, q = _vkQ.setFromEuler(_vkE.set(F.pitch, F.yaw, 0, 'YXZ'));
    const o = _vkO.set(0, -F.cy * s, -F.cz * s).applyQuaternion(q).add(F.at || F.pos);
    let pitch = F.pitch, yaw = F.yaw;
    if (F.a < 1) { o.lerp(F.o0, 1 - F.a); o.y += 0.07 * s * Math.sin(Math.PI * F.a) * clamp01(F.o0.distanceTo(o) / 0.15); pitch = lerp(F.p0, pitch, F.a); yaw = F.y0 + wrapAngle(yaw - F.y0) * F.a; }
    return veeBootTransform({ yaw, pitch, roll: 0, pivotZ: VEE_BOOT_BALL, contactZ: F.cz, contactY: F.cy, origin: o.clone(), ankleOffset: VEE_BOOT_ANKLE, down: !F.air, phase, run: true, skid: F.skid }, s);
  },
  // ── the 180° pivot (System A): thrown back past ~135° at a run or a sprint. The decel is a wide, low, side-on skid (0.8-0.95 m between the
  // boots along her path), the drawn body (visYaw; the gameplay yaw and physics are the physics') fully coiled before zero, leaning into the
  // new way, the head leading. On the zero-speed frame she launches: the stabbed boot slapped flat and up onto its ball to drive her off,
  // the other boot (the braced back one, ahead of her now) lifted with its knee driven on ahead of her hips, landing ~0.4 m out in front;
  // the stride is seeded there (pivotHand), that boot in its first stance and the push boot in its first swing: no legs-together beat
  pivotSet(b, mv, mag) {
    const N = [mv[0] / mag, mv[1] / mag], HN = Math.atan2(N[0], N[1]);
    let d = wrapAngle(HN - b.H); const s = Math.abs(d) < d2r(165) ? Math.sign(d) : b.lead === 'R' ? 1 : -1; if (d * s < 0) d += s * TAU;
    Object.assign(b, { kind: 'pivot', N, HN, s, turn: d, lead: s > 0 ? 'R' : 'L', sg: s > 0 ? 1 : -1 });
  },
  visFrac(b) { return b.tz < 0 ? 0.45 * Ease.inOutSine(sstep(0.1, 0.85, b.u)) : lerp(0.45, 1, Ease.outCubic(clamp01(b.tz / (this.BRAKE.launchT * 0.8)))); },
  // the body's drawn heading under a pivot (player.js animate, vee.js): undefined otherwise
  visYaw(e) {
    const r = this.visYawBase(e), m = e.vm; if (!m) return r;
    // the wall run's catch: the physics faces her along the wall on its frame (up to 45 deg at once); her drawn heading turns there over
    // 0.12 s, from the one she was drawn with (fix1 2026-12-08: the turn alone swung her hands ~30 cm in a frame)
    const y = r === undefined ? e.yaw : r;
    if (e.state !== 'wallrun') { m.wrVis = null; m.visLast = y; return r; }
    if (!m.wrVis) m.wrVis = { y0: m.visLast ?? y, t0: e.time };
    const u = clamp01((e.time - m.wrVis.t0) / 0.12), out = u >= 1 ? y : y + wrapAngle(m.wrVis.y0 - y) * (1 - Ease.inOutSine(u));
    m.visLast = out; return u >= 1 ? r : out;
  },
  visYawBase(e) {
    const b = e.vm?.brake; if (!b || b.kind !== 'pivot' || !e.vm.run?.active) return this.walkVis(e);
    const v = b.H + b.turn * (b.rel ? (b.fRel ?? this.visFrac(b)) : this.visFrac(b));
    return b.rel ? e.yaw + wrapAngle(v - e.yaw) * (1 - Ease.inOutSine(clamp01(b.rel / this.BRAKE.relT))) : v;
  },
  pivotPlant(e, m, w, b) {
    const B = this.BRAKE, I = b.I, J = e.J, s = e.scale || 1, toe = VEE_HEEL_ROWS.at(-1);
    if (!b.weld) { b.weld = true; this.brakeWeld(e, b); }
    for (const k of ['R', 'L']) { const F = b.F[k], Bt = J['boot' + k]; if (!Bt?.quaternion) continue;
      F.wp0 = Bt.pitch || 0; F.wy0 = Bt.yaw ?? F.yaw;
      if (k === b.lead) { F.atTip = (F.at || F.pos).clone(); F.atToe = null; continue; }
      F.P0 = _vkU.set(0, toe[2] * s, toe[0] * s).applyQuaternion(Bt.quaternion).add(Bt.origin).clone(); F.P0.y = World.groundAt(F.P0.x, F.P0.z, e.y + 0.32); F.at = F.P0.clone(); }
    const at = b.F[b.lead].at || b.F[b.lead].pos, N = b.N;
    w.events.push(this.footEvent(e, 'strike', b.lead, at, 1)); if (e === Player) Sound.pivotPlant(I, ...this.ctxA(b.ck)); // (the pivot's plant: a dry steel stab, short, so the launch is clear)
    if (b.cx) { b.cx.pat = at.clone(); this.cue(e, 'brake', 'plant', b.cx); } // (Player's: on its sheet, SHEETS.brake: the star and the spray now, the sweep round after)
    else FX.dust(at.x, at.y, at.z, Math.round((4 + 6 * I) * this.ctxDust(b.ck)), { dir: [-N[0], -N[1]], speed: 3 + 2.5 * I, up: 0.5, size: [0.14, 0.34], life: [0.3, 0.6] });
    const n = b.cx ? 0 : Math.round(lerp(B.burst[0], B.burst[1], I) * (0.8 + 0.7 * I) * b.ck * b.hk);
    for (let i = 0; i < n; i++) FX.spark(at.x, at.y + 0.01, at.z, -N[0] * crand(2, 6) + crand(-2, 2), crand(0.8, 3), -N[1] * crand(2, 6) + crand(-2, 2),
      { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.12, 0.28), grav: 9, len: 0.06 + 0.04 * I, width: 0.014 });
    if (e === Player && b.ck > 0) Cam.kickDir(N[0], -0.6, N[1], lerp(B.kick[0], B.kick[1], I) * b.ck);
    const k = lerp(B.hair[0], B.hair[1], I) * b.v0; e.clothImpulse = [b.D[0] * k, 0, b.D[1] * k];
  },
  // a boot through the launch: the push one slapped flat over its tip, up onto its ball and off it; the drive one lifted, its knee driven
  // on, landing ahead of her hips
  launchFoot(e, b, F, push, k) {
    const B = this.BRAKE, P = B.pivot, I = b.I, s = e.scale || 1, toe = VEE_HEEL_ROWS.at(-1), tip = VEE_HEEL_SPIKE.tip, N = b.N, lk = clamp01(b.tz / B.launchT);
    F.skid = false; F.a = 1;
    if (push) {
      const f1 = sstep(0, 0.2, lk), f2 = sstep(0.15, B.push, lk), off = sstep(B.push, 1, lk);
      if (f2 <= 0) { F.cz = tip[0]; F.cy = tip[1]; F.at = F.atTip; F.pitch = lerp(F.wp0, 0, f1); F.yaw = F.wy0; F.air = false; return; }
      if (!F.atToe) F.atToe = new V3(F.atTip.x + Math.sin(F.wy0) * (toe[0] - tip[0]) * s, F.atTip.y, F.atTip.z + Math.cos(F.wy0) * (toe[0] - tip[0]) * s);
      F.cz = toe[0]; F.cy = toe[2]; F.pitch = 0.75 * f2 + 0.35 * off; F.yaw = F.wy0 + wrapAngle(b.HN - F.wy0) * f2 * 0.6;
      // (off its ball it is carried after her, trailing ~0.5 m behind her hips and lifting: where the stride's first swing takes it from)
      const T = _vkF.set(e.x - N[0] * 0.5 * s, 0, e.z - N[1] * 0.5 * s); T.y = World.groundAt(T.x, T.z, e.y + 0.32) + 0.1 * s;
      F.at = (F.offAt || (F.offAt = new V3())).copy(F.atToe).lerp(T, Ease.inOutSine(off)); F.air = off > 0.05;
      if (off > 0 && !F.offFx) { F.offFx = true; const a = F.atToe; if (e === Player) Sound.pivotLaunch(I, ...this.ctxA(b.ck)); // (the toe-off's burst: the drive's, bigger at the sprint)
        if (b.cx) { b.cx.lat = a.clone(); this.cue(e, 'brake', 'launch', b.cx); return; } // (Player's: the cracks and the seams' flash now, the kick a frame behind, SHEETS.brake)
        FX.dust(a.x, a.y, a.z, Math.round((2 + 8 * I) * this.ctxDust(b.ck)), { dir: [-N[0], -N[1]], speed: 2.5 + 3 * I, up: 0.45, size: [0.12, 0.32], life: [0.3, 0.6] });
        for (let i = 0, n = Math.round((4 + 16 * I) * b.ck * b.hk); i < n; i++) FX.spark(a.x, a.y + 0.01, a.z, -N[0] * crand(2, 6) + crand(-2.5, 2.5), crand(0.6, 2.6), -N[1] * crand(2, 6) + crand(-2.5, 2.5),
          { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.1, 0.24), grav: 9, len: 0.05 + 0.04 * I, width: 0.013 }); }
      return;
    }
    const sg = k === 'R' ? 1 : -1, Rx = -N[1], Rz = N[0], d = lerp(P.drive[0], P.drive[1], I), x = -sg * b.s * 0 + sg * 0.09; // (its own side of her new path)
    const T = _vkF.set(e.x + (N[0] * d - Rx * x) * s, 0, e.z + (N[1] * d - Rz * x) * s); T.y = World.groundAt(T.x, T.z, e.y + 0.32);
    const eu = Ease.inOutSine(lk);
    F.at = (F.drv || (F.drv = new V3())).copy(F.P0).lerp(T, eu); F.at.y += lerp(P.lift[0], P.lift[1], I) * s * Math.sin(Math.PI * lk);
    F.cz = toe[0]; F.cy = toe[2]; F.pitch = lerp(F.wp0, 0.05, eu) - 0.25 * Math.sin(Math.PI * lk); F.yaw = F.wy0 + wrapAngle(b.HN - F.wy0) * Ease.outCubic(lk);
    F.air = lk > 0.02 && lk < 0.98; F.land = (F.landV || (F.landV = new V3())).copy(T);
  },
  // the stride seeded at the launch's landing: the drive boot in its first stance where it landed, the push boot in its first swing
  pivotHand(e, w, b) {
    const drive = b.lead === 'R' ? 'L' : 'R', Fd = b.F[drive], Fp = b.F[b.lead];
    w.hd = b.HN; w.straight = 1; w.turn = 0;
    w.phase = veeCycle(0.03 - (drive === 'L' ? 0.5 : 0));
    for (const q of w.feet) {
      if (q.side === drive) { q.down = true; q.flat.copy(Fd.land || Fd.at); q.yaw = b.HN; q.release = null; if (q.departure) q.departure.set(0, 0, 0); }
      else { q.down = false; q.release = (Fp.at || Fp.pos).clone(); q.lastTread = q.release; }
    }
    w.events.push(this.footEvent(e, 'strike', drive, Fd.land || Fd.at, 1));
  },
  brakeWeld(e, b) { for (const k of ['R', 'L']) { const F = b.F[k]; F.at = F.pos.clone(); } },
  // zero: the lead boot slaps flat, the hips bottom out, the hair and the cuffs thrown on past her, the camera given its drop
  // the chase camera's answer to a stop or a pivot (render.js Cam.update reads e.vm.bc; none outside them, so every other camera is
  // the same frame for frame): a stop's skid carries the camera on past her (0.25 m at the jog, 0.45 at the sprint), the bite narrows the
  // view 2-3.5° and jolts it for three frames, and it springs back over ~10 frames; a pivot's coil narrows it 2-3°, its launch opens it
  // 3-5° and the camera lags 0.3-0.5 m behind her new way, springing home
  COILCAM: { in: 0.4, drop: 0.24, fov: 4, slam: 0.15, kick: 9 },
  brakeCam(e, dt) {
    const m = e.vm, b = m?.brake; let c = m?.bc;
    const dv = m?.drive && (m.drive.kickT == null ? m.drive.t0 != null : m.drive.kickT < 0.3) ? m.drive : null; // (the drive's coil, then its kick)
    const ct = !b && !dv && m?.cut?.planted && (m.run?.ck || 0) > 0 ? m.cut : null; // (System D's cut)
    const co = !b && !dv && !ct && m && (m.coilK > 0.001 || m.coilRel || (m.bc?.ck || 0) > 0.002) ? m : null; // (round 2: the charged jump's coil and its release)
    if (!b && !c && !dv && !ct && !co && !m?.landCam) return null;
    if (!c) c = m.bc = { x: 0, z: 0, vx: 0, vz: 0, f: 0, fv: 0, sx: 0, sy: 0, sh: 0, shA: 0, y: 0, vy: 0 };
    const C = this.BRAKE.cam, I = b ? b.I : 0, q = b ? b.ck ?? 1 : 1, mfx = Settings.get('motionFx'); let tx = 0, tz = 0, tf = 0, ty = 0, w = 16, wf = 18;
    if (b && !b.rel && b.kind === 'stop') {
      const A = lerp(C.over[0], C.over[1], I) * mfx * q; // (q: the context, ctxK)
      if (b.tz < 0) { const k = Ease.inOutSine(sstep(0.05, 0.85, b.u)); tx = b.D[0] * A * k; tz = b.D[1] * A * k; w = 22; }
      else w = 13;
      if (b.tz >= 0 && !b.camHit) { b.camHit = true; const sk = Settings.get('shake'); c.sh = 1; c.shE = [-0.45, -0.9, -1, -0.7, -0.35, -0.08, 0.06, 0.03, 0]; c.shN = 0; c.shA = lerp(C.shake[0], C.shake[1], I) * sk * q;
        c.pT = 0; c.pIn = 5 / 60; c.pA = lerp(C.punch[0], C.punch[1], I) * Math.max(0.25, mfx) * q; c.rT = 0; c.rA = b.sg * d2r(lerp(C.roll[0], C.roll[1], I)) * sk * q; } // (the bite: punched in over 5 frames (r2; 2 before), a vertical jolt, a roll toward the skid)
    } else if (!b && dv) { // (the drive's push-off: the view opened a little and the camera left behind her, springing home; well under the ultra sprint's)
      const K = this.DRIVE[dv.kind].cam, dq = dv.ck ?? 1; // (dq: into the jog, none)
      if (dv.kickT == null) { tf = K[2] * mfx * dq; ty = K[3] * mfx * dq; wf = 42; w = 34; } // (the coil: the view tightened and dipped with her)
      else { tf = K[0] * mfx * dq; wf = 42; tx = -dv.N[0] * K[1] * mfx * dq; tz = -dv.N[1] * K[1] * mfx * dq; w = 34;
        if (K[4] && !dv.camHit) { dv.camHit = true; c.sh = 1; c.shE = [1, 0.3, 0]; c.shN = 0; c.shA = K[4] * Settings.get('shake') * dq; } } // (the catch's landing: one thump down)
    } else if (ct) { // (the cut: a light thump on the plant, the view tightened through the skid and opened on the drive, the camera left behind a little)
      const K = this.CUT.cam, k = ct.I * ct.K, ck = (m.run?.ck || 0) * (ct.ck ?? 1); // (ct.ck: the context, ctxK)
      if (!ct.camHit) { ct.camHit = true; c.sh = 1; c.shE = [-0.5, -1, -0.75, -0.4, -0.12, 0]; c.shN = 0; c.shA = lerp(this.CUT.thump[0], this.CUT.thump[1], ct.I) * Settings.get('shake') * (ct.ck ?? 1); } // (the plant's thump, 1.5-2 cm (r2; 3-4 before))
      tf = (ct.skid ? -0.5 : 1) * lerp(K[0], K[1], k) * mfx * ck; wf = 26;
      const L = lerp(K[2], K[3], k) * mfx * ck * (ct.skid ? 0 : 1); tx = -ct.N[0] * L; tz = -ct.N[1] * L; w = 26;
    } else if (co) { // (round 2, Neon: through the coil the camera comes in 40 cm, drops 24 cm and the view tightens 4°, oppressive, a low rumble
      // past 80%; on the release it is slammed down ~15 cm and the view kicked ~9° wider, letting her rocket up through the frame)
      c.ck = (m.coilK || 0) >= (c.ck || 0) ? m.coilK || 0 : damp(c.ck, 0, 3.5, dt); // (let go slowly: the slam lands on the dropped camera, not under a spring back up)
      const K = this.COILCAM, k = Ease.inOutSine(c.ck) * mfx, F = Cam.forward(_vmA); tx = F.x * K.in * k; tz = F.z * K.in * k; ty = -K.drop * k; tf = -K.fov * k; w = 9; wf = 9;
      if (m.coilRel) { const I = m.coilRel; m.coilRel = 0; c.sh = 1; c.shE = [-0.55, -1, -0.8, -0.5, -0.22, -0.06, 0]; c.shN = 0; c.shA = K.slam * lerp(0.2, 1, I) * Settings.get('shake'); c.pT = 0; c.pIn = null; c.pA = -K.kick * lerp(0.2, 1, I) * Math.max(0.25, mfx); } // (the slam and kick by the charge: a short hold's small, 2026-12-09)
    } else if (b && b.kind === 'pivot') {
      const lk = b.tz < 0 ? -1 : b.tz / this.BRAKE.launchT;
      if (lk >= 0 && !b.camHit) { b.camHit = true; c.sh = 1; c.shE = [-0.5, -1, -0.75, -0.4, -0.12, 0]; c.shN = 0; c.shA = lerp(C.thump[0], C.thump[1], I) * Settings.get('shake') * q; } // (the plant's thump)
      if (lk < 0) { tf = -lerp(C.coil[0], C.coil[1], I) * sstep(0.1, 0.85, b.u) * q; wf = 14; }
      else if (lk < 1.6 && !(b.rel > 0.05)) { tf = lerp(C.kick[0], C.kick[1], I) * mfx * q; wf = 20; const L = lerp(C.lag[0], C.lag[1], I) * mfx * q; tx = -b.N[0] * L; tz = -b.N[1] * L; w = 26; } // (r2: wf 30 -> 20, the launch's view opened over ~5 frames, not 2)
    }
    // (round 2, D, Neon: the landing's thump felt: down on the contact frame by the fall (light 2.5, standing 5, a 3 m fall or the charged
    // jump 10, hard 21 cm), critically sprung back over ~10 frames; a hard one shaken ±2 cm side to side for 3 frames)
    if (m?.landCam) { const A = m.landCam.A * Settings.get('shake'); c.sh = 1; c.shE = [-0.7, -1, -0.86, -0.66, -0.47, -0.31, -0.19, -0.1, -0.04, 0]; c.shN = 0; c.shA = A;
      c.shX = m.landCam.hard ? [0, 0.02, -0.02, 0.012, 0].map((x) => x * Settings.get('shake')) : null; if (m.landCam.hard) { c.pT = 0; c.pIn = null; c.pA = -2.5 * Math.max(0.25, Settings.get('motionFx')); } m.landCam = null; } // (round 3: a hard one's view punched 2.5° wider on the impact)
    // springs, a little under-damped: the camera sails on and settles back
    const sp = (x, v, t, W, z) => v + (W * W * (t - x) - 2 * z * W * v) * dt;
    c.vx = sp(c.x, c.vx, tx, w, 0.6); c.vz = sp(c.z, c.vz, tz, w, 0.6); c.x += c.vx * dt; c.z += c.vz * dt;
    c.fv = sp(c.f, c.fv, tf, wf, 0.55); c.f += c.fv * dt;
    c.vy = sp(c.y || 0, c.vy || 0, ty, 34, 0.8); c.y = (c.y || 0) + c.vy * dt;
    // the bite's punch: an envelope, not a spring (no rebound): in over 2 frames, out critically damped over ~11
    let pf = 0; if (c.pT != null) { c.pT += dt; const t2 = c.pIn || 2 / 60, u = c.pT - t2, W = 24; pf = -c.pA * (c.pT < t2 ? c.pT / t2 : (1 + W * u) * Math.exp(-W * u)); if (c.pT > 0.45) c.pT = c.pIn = null; } // (pIn: the stop's punch eased in over 5 frames, r2; the landing's and the coil's on their 2)
    c.fo = c.f + pf;
    if (c.sh > 0) { c.sx = c.shX ? c.shX[c.shN] || 0 : 0; c.sy = c.shA * c.shE[c.shN++]; if (c.shN >= c.shE.length) { c.sh = 0; c.shX = null; } } else c.sx = c.sy = 0;
    if (co && (m.coilRum || m.coilRumX)) { const sk = Settings.get('shake'); c.sy += K_RUM * (m.coilRum || 0) * sk; c.sx += K_RUM * (m.coilRumX || 0) * sk; } // (the overload's rumble: ±1.5 cm, up-down and side to side, jagged (round 3: it was a 1.4-3.8 Hz sway, never seen))
    c.sy += c.y; // (vertical, a frame at a time: a damped thump down and one small rebound, never a buzz)
    c.rl = 0; if (c.rT != null) { c.rT += dt; c.rl = c.rA * Math.sin(Math.PI * Math.min(1, c.rT / 0.18)) ** 2; if (c.rT > 0.18) c.rT = null; } // (r2: eased in and out, never a one-frame step)
    { const cr = m?.cut && !b ? m.cut.s * d2r(lerp(this.CUT.roll[0], this.CUT.roll[1], m.cut.I)) * lerp(0.84, 1, clamp01((m.cut.K - 0.64) / 0.36)) * (m.run?.ck || 0) * (m.cut.ck ?? 1) * Settings.get('motionFx') : 0; c.cr = damp(c.cr || 0, cr, 14, dt); c.rl += c.cr; } // (the cut: the view tilted into the bank)
    if (!b && !dv && !ct && !co && Math.abs(c.cr || 0) < 1e-4 && Math.abs(c.x) + Math.abs(c.z) + Math.abs(c.vx) + Math.abs(c.vz) + Math.abs(c.y) + Math.abs(c.vy) < 1e-4 && Math.abs(c.f) + Math.abs(c.fv) < 1e-3 && c.sh <= 0 && c.pT == null && c.rT == null) { m.bc = null; return null; }
    return c;
  },
  // how much harder than her own brake the floor stopped her (a wall, an edge): 0 for the stop and the pivot, +0.5 a doubling past it
  brakeAb(b) { return 0.5 * Math.log2(Math.max(1, (b.aPk || 0) / (1.25 * MV.DECEL))); },
  brakeBite(e, m, w, b) {
    const B = this.BRAKE, I = b.I, F = b.F[b.lead], at = F.at || F.pos;
    w.events.push(this.footEvent(e, 'strike', b.lead, at, 1));
    if (!b.cx) FX.dust(at.x, at.y, at.z, Math.round((3 + 5 * I) * this.ctxDust(b.ck)), { dir: [b.D[0], b.D[1]], speed: 2.5 + 1.5 * I, up: 0.6, size: [0.14, 0.32], life: [0.3, 0.6] });
    if (e === Player) { if (b.ck > 0) Cam.kickDir(0, -1, 0, lerp(B.kick[0], B.kick[1], I) * b.ck); Sound.brakeBite(I); }
    if (b.cx) { const c = b.cx; c.R = b.O + this.brakeAb(b); c.at = at.clone(); c.tip = (e.J['boot' + b.lead]?.treadWorld || at).clone(); c.res = Math.round((B.stepT0 + this.homeT(b)[3]) * 60); this.cue(e, 'brake', 'bite', c); } // (Player's: its star, the seams and the kick a frame behind on its sheet, SHEETS.brake)
    // (the bite's own burst: a quarter of the stop's sparks at once, fanned 40-65° either side, long-lived so they still blaze 3 frames on)
    else { const tip = e.J['boot' + b.lead]?.treadWorld || at, D = b.D, Rx = -D[1], Rz = D[0];
      for (let i = 0, n = Math.round(lerp(12, 30, I) * b.ck * b.hk); i < n; i++) { const an = d2r(crand(40, 65)) * (cchance(0.5) ? 1 : -1), c = Math.cos(an), sn = Math.sin(an), v = crand(3, 6.5) * (0.7 + 0.5 * I);
        FX.spark(tip.x, tip.y + 0.01, tip.z, (D[0] * c + Rx * sn) * v, crand(1, 3.6), (D[1] * c + Rz * sn) * v, { cold: true, color: cpick(['#ffffff', '#fff2c8', '#ffd08a']), life: crand(0.22, 0.42), grav: 7, len: 0.08 + 0.05 * I, width: 0.017 }); } }
    if (!b.hairOut) { const k = lerp(B.hair[0], B.hair[1], I) * b.v0; e.clothImpulse = [b.D[0] * k, 0, b.D[1] * k, B.hairFade]; }
  },
  brakeFx(e, w, b, speed, along, dt) {
    const B = this.BRAKE, I = b.I, D = b.D, J = e.J, wide = 1 + 0.6 * I, Rx = -D[1], Rz = D[0]; // (wide: the spray fanned out sideways, a drift's, at the sprint)
    // (a stop's spray: more of it, and fanned 35-60° off her path either side, so it bursts out past her trousers seen from behind)
    const st = b.kind !== 'pivot', mul = st ? lerp(B.fx[0], B.fx[1], I) : 1, _f = [0, 0];
    const fan = (sp) => { const an = d2r(crand(B.fan[0], B.fan[1])) * (cchance(0.5) ? 1 : -1), c = Math.cos(an), sn = Math.sin(an); _f[0] = (D[0] * c + Rx * sn) * sp; _f[1] = (D[1] * c + Rz * sn) * sp; return _f; };
    // the cloth thrown on with the speed she sheds (dress.js clothImpulse); the hair's own throw is the bite's
    const lost = Math.max(0, (w.alongPrev ?? along) - along); w.alongPrev = along;
    if (lost > 0 && b.tz < 0) { const k = lost * lerp(B.cloth[0], B.cloth[1], I) * 0.6; e.clothImpulse = [D[0] * k, 0, D[1] * k]; }
    // (a stop's hair is thrown the frame before the bite, so it is already flying when her head plunges: no snap back behind it)
    if (b.kind === 'stop' && b.tz < 0 && !b.hairOut && b.planted && along > 0 && along <= lost * 1.05) { b.hairOut = true; const k = lerp(B.hair[0], B.hair[1], I) * b.v0; e.clothImpulse = [D[0] * k, 0, D[1] * k, B.hairFade]; }
    if (!(b.ph === 'in' || b.ph === 'skid') && e === Player && !b.scrOff) { b.scrOff = true; Sound.heelScrape(0); }
    if (b.ph === 'in' || b.ph === 'skid') {
      const lead = b.F[b.lead], rear = b.F[b.lead === 'R' ? 'L' : 'R'], tip = J['boot' + b.lead]?.treadWorld || lead.pos;
      if (b.t >= B.inT && !b.planted) { b.planted = true; if (e === Player && b.ck > 0) Cam.kickDir(D[0], -0.35, D[1], lerp(B.kick[0], B.kick[1], I) * 0.8 * b.ck);
        if (b.cx) { const c = b.cx; c.vS = Math.max(0.5, speed); c.mul = mul; this.cue(e, 'brake', 'skid', c); } else { // (Player's: its burst, its wake and the spray dying with her speed on its sheet, SHEETS.brake)
        // (the heel's strike: a burst off the stiletto as it bites, the entry speed's, so a short jog stop still throws fire)
        const n = Math.round(lerp(B.burst[0], B.burst[1], I) * mul * b.ck * b.hk), v = b.v0;
        for (let i = 0; i < n; i++) if (st && cchance(0.6)) { const f = fan(v * crand(0.35, 0.85)); FX.spark(tip.x, tip.y + 0.01, tip.z, f[0], crand(0.8, 3.4), f[1], { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.14, 0.34), grav: 9, len: 0.07 + 0.04 * I, width: 0.015 }); } else FX.spark(tip.x, tip.y + 0.01, tip.z, D[0] * v * crand(0.25, 0.8) + crand(-2, 2) * wide, crand(0.8, 3.4), D[1] * v * crand(0.25, 0.8) + crand(-2, 2) * wide,
          { cold: true, color: '#ffffff', life: crand(0.12, 0.3), grav: 9, len: 0.06 + 0.04 * I, width: 0.014 });
        FX.dust(tip.x, tip.y, tip.z, Math.round((2 + 4 * I) * mul * this.ctxDust(b.ck)), { dir: [D[0], D[1]], speed: 2 + 2 * I, up: 0.4, size: [0.12, 0.28], life: [0.3, 0.55] }); } }
      const sR = Math.min(speed, b.real ?? speed); // (her real travel: braked into a wall, the heel goes quiet with her)
      if (e === Player) Sound.heelScrape(sR, clamp01(1 - speed / Math.max(1, b.v0)), I, b.tz < 0 && along > 0 && along <= lost * (b.kind === 'stop' ? 2.05 : 1.05) ? 1 : 0, ...(b.O > 0 ? [this.ctxG(b.ck), b.O] : this.ctxA(b.ck))); // (O: louder and denser past the sprint, audio.js; at or under it the call as it was) // (the steel heel on the tarmac, rising as she sheds speed, ducked the frame before the bite (a stop bites in the frame it reaches its mark): audio.js)
      const k = sstep(0.4, 3, sR), sw = 1 + 0.25 * (b.O || 0), se = 1 + 0.35 * (b.O || 0); // (the scar wider and deeper past the sprint)
      if (!b.planted || !(k > 0)) return;
      if (b.cx) { if (!b.trail) b.trail = tip.clone(); if (b.ck * b.hk > 0) this.scarDrag(b, tip, (st ? (0.035 + 0.02 * I) * b.ck : 1.3 * (0.03 + 0.02 * I) * b.ck) * sw, (st ? 1.2 + 1.5 * I : 1.7 * (1.2 + 1.5 * I)) * se, I); return; } // (Player's spray and wake: SHEETS.brake 'trail', a drawn frame each)
      b.sparkAcc += dt * lerp(B.sparks[0], B.sparks[1], I) * k * mul * b.ck * b.hk;
      for (; b.sparkAcc >= 1; b.sparkAcc--) if (st && cchance(0.6)) { const f = fan(Math.max(2.5, speed) * crand(0.45, 0.9)); FX.spark(tip.x, tip.y + 0.01, tip.z, f[0], crand(0.7, 2.8), f[1], { cold: true, color: cpick(['#ffffff', '#ffe2a8', '#ffb070']), life: crand(0.12, 0.28), grav: 9, len: 0.06 + 0.03 * I, width: 0.013 }); } else FX.spark(tip.x, tip.y + 0.01, tip.z, D[0] * speed * crand(0.3, 0.7) + crand(-1.5, 1.5) * wide, crand(0.6, 2.6), D[1] * speed * crand(0.3, 0.7) + crand(-1.5, 1.5) * wide,
        { cold: true, color: '#ffffff', life: crand(0.1, 0.24), grav: 9, len: 0.05 + 0.03 * I, width: 0.012 });
      b.dustAcc += dt * lerp(B.dust[0], B.dust[1], I) * k * mul * this.ctxDust(b.ck);
      for (; b.dustAcc >= 1; b.dustAcc--) { const f = cchance(0.65) ? tip : (J['boot' + (b.lead === 'R' ? 'L' : 'R')]?.treadWorld || rear.pos);
        if (st) { const d = fan(1); FX.dust(f.x, f.y, f.z, 1, { dir: [d[0], d[1]], speed: 2 + 3 * I * k, up: 0.4, size: [0.12, 0.3], life: [0.3, 0.6] }); continue; }
        const j = crand(-0.75, 0.75) * (wide - 0.4); FX.dust(f.x, f.y, f.z, 1, { dir: [D[0] + Rx * j, D[1] + Rz * j], speed: 1.5 + 2.5 * I * k, up: 0.35, size: [0.1, 0.24], life: [0.25, 0.5] }); }
      if (!b.trail) b.trail = tip.clone();
      if (e === Player && b.ck * b.hk > 0) this.scarDrag(b, tip, st ? (0.035 + 0.02 * I) * b.ck : 1.3 * (0.03 + 0.02 * I) * b.ck, st ? 1.2 + 1.5 * I : 1.7 * (1.2 + 1.5 * I), I); // (the heel's scar drawn as it drags, 2026-12-07)
    }
    if (b.weld && b.trail && !b.scorched) { b.scorched = true; const tip = b.ck * b.hk > 0 ? J['boot' + b.lead]?.treadWorld : null; // (the heel's line on the tarmac, at the sprint; none at the jog)
      if (tip && !st && typeof Impact !== 'undefined') { // (a pivot's scar: the stabbed heel's slide, then its hook round onto the new way, in short pieces)
        const W = 1.3 * (0.03 + 0.02 * I) * b.ck * (1 + 0.25 * (b.O || 0)), L0 = Math.max(Math.hypot(tip.x - b.trail.x, tip.z - b.trail.z), lerp(0.8, 1.6, I)), E = 1.7 * (1.2 + 1.5 * I) * (1 + 0.35 * (b.O || 0)); // (30% wider and deeper than the stop's: it has to read from the chase camera)
        if (e === Player) this.scarDrag(b, tip, W, E, I, true); else Impact.hit(E, 'line', [tip.x - D[0] * L0, tip.y, tip.z - D[1] * L0], [D[0], 0, D[1]], { W, L: L0, dust: false, cold: true }); // (Vee's slide drawn as it dragged: only its last piece now)
        const h0 = Math.atan2(D[0], D[1]), dh = wrapAngle(Math.atan2(b.N[0], b.N[1]) - h0); let x = tip.x, z = tip.z;
        if (b.cx) b.cx.hook = { x, y: tip.y, z, h0, dh, W, E, I }; // (Player's hook drawn round with the twist, a piece a frame after the plant: SHEETS.brake 'sweep')
        else for (let j = 1; j <= 4; j++) { const h = h0 + dh * (j - 0.5) / 4, dx = Math.sin(h), dz = Math.cos(h), l = 0.16 + 0.06 * I; Impact.hit(E, 'line', [x, tip.y, z], [dx, 0, dz], { W: W * (1 - 0.08 * j), L: l, dust: false, cold: true }); if (e === Player) this.hotScar([x, tip.y, z], [dx, 0, dz], l, W * (1 - 0.08 * j), 0.3 * I); x += dx * l; z += dz * l; } }
      if (tip && st && typeof Impact !== 'undefined') { const dx = tip.x - b.trail.x, dz = tip.z - b.trail.z, L = Math.max(Math.hypot(dx, dz), lerp(B.mark[0], B.mark[1], I));
        if (e === Player) this.scarDrag(b, tip, (0.035 + 0.02 * I) * b.ck * (1 + 0.25 * (b.O || 0)), (1.2 + 1.5 * I) * (1 + 0.35 * (b.O || 0)), I, true); else Impact.hit(1.2 + 1.5 * I, 'line', [tip.x - D[0] * L, tip.y, tip.z - D[1] * L], [D[0], 0, D[1]], { W: (0.035 + 0.02 * I) * b.ck, L, dust: false, cold: true }); } // (Vee's: drawn as it dragged, its last piece now) // (the heel's scar on the floor, 1.2-2.5 m)
    }
  },
  // the body over it: channels on the stride's pose (mvVeeRun), weighted by w.bk
  brakeBody(e, w, out) {
    const b = e.vm.brake, B = this.BRAKE, I = b.I, k = w.bk; if (!b || !(k > 0)) return;
    const tz = b.tz, pre = tz < 0, sg = b.sg, set = (c, v) => { out[c] = lerp(out[c], v, k); };
    const depth = sstep(0, 0.45, b.u), biteK = pre ? sstep(0.55, 0.92, b.u) : 1 - sstep(0.02, 0.07, tz);
    const OV = B.over, Ov = 1 - Math.exp(-(b.O || 0)); // (past the sprint: over, eased)
    let hy, lean, hz, yaw, cYaw, roll, hdP, look = 0, tip, cl = 0, hx = 0, pR = 0;
    if (b.kind !== 'pivot') {
      const riseT = this.homeT(b)[3], up = pre ? 0 : (x => 1 - (1 - x) * (1 - x))(clamp01((tz - B.stepT0) / riseT)); // (the rise is the steps home: up with them, its speed falling from the first frame to none as the second boot lands)
      const back = d2r(lerp(B.back[0], B.back[1], I) + OV.back * Ov), plunge = d2r(lerp(B.plunge[0], B.plunge[1], I)), hzB = lerp(B.hz[0], B.hz[1], I);
      hy = lerp(lerp(-0.06, lerp(B.hy[0], B.hy[1], I) - OV.hy * Ov, depth) - lerp(B.bite[0], B.bite[1], I) * biteK, B.home.hy, up);
      // the torso: back against the skid; on the bite plunged forward in two frames; recovering to her stand through the step
      if (pre) lean = lerp(d2r(4), -back, sstep(0.05, 0.5, b.u));
      else { const a = Ease.outCubic(sstep(0, 0.035, tz)); lean = lerp(lerp(-back, plunge, a), VEE_IDLE.spine.lumbarPitch, up); } // (r3: into her stand's spine with the rise, so the stand takes it over without a move of its own)
      b.hzEnd = B.home.hz; // (her stand's hips, over her root: the feet come home to them, stepFoot)
      hz = pre ? hzB * sstep(0, 0.5, b.u) : lerp(hzB + 0.05 * sstep(0, 0.035, tz), b.hzEnd, up);
      const tw = pre ? sstep(0, 0.5, b.u) : 1 - up;
      const Q = VEE_IDLE.pose, st = pre ? 0 : up; // (r3: the rise ends in the stand's own body, its contrapposto and all: idleTall)
      yaw = sg * d2r(lerp(B.twist[0], B.twist[1], I) + OV.twist * Ov) * tw + Q.yaw * st; cYaw = -sg * d2r(lerp(B.counter[0], B.counter[1], I)) * tw + Q.cYaw * st; roll = -sg * d2r(lerp(B.side[0], B.side[1], I)) * tw + Q.roll * st; // (leaned off the slide, a drift's)
      hx = Q.hx * st; pR = Q.pR * st;
      // (the top end's hand to the floor, the body rolled over to it: brakeCarry; out with the rise)
      b.hd = (b.O > OV.hand[0] ? sstep(OV.hand[0], OV.hand[1], b.O) : 0) * (pre ? sstep(0.08, 0.4, b.u) : 1 - sstep(0, 0.6, up)); if (b.hd > 0) { const hs = e.vGrip === VG.SHEATH ? 1 : -1, rr = d2r(OV.reach) * b.hd; roll += hs * rr; hy -= OV.handHy * b.hd; lean += d2r(OV.handBack) * b.hd - 0.65 * (1 + hs * sg) * rr * Math.sin(Math.abs(yaw)); } // (down to it: lower, rolled over it, less far back; the roll about her twisted pelvis tips her along her path, back with one lead and forward with the other: the forward one's taken out, both leads lean back alike)
      roll += sg * B.level[pre ? 0 : 1] * Math.sin(Math.abs(yaw)) * lean; // (r2, the director: "a weird lean rightwards during her drift": the lean back and the bite's plunge are about her twisted pelvis and tipped her ~7-9° sideways with them; this rolls that back out, so the weight goes back against her path, not off it)
      cl = pre ? d2r(lerp(B.chest[0], B.chest[1], I)) * sstep(0.05, 0.5, b.u) : lerp(d2r(lerp(B.chest[0], B.chest[1], I)), VEE_IDLE.spine.chestPitch, up); // (the chest tucked over the brace)
      hdP = lerp(-lean * 0.75 + d2r(5) * biteK, Q.hdP, st);
      tip = lerp(lerp(B.pelvis[0], B.pelvis[1], I), VEE_IDLE.spine.pelvisPitch + 0.025 * Math.sin(TAU * w.phase), st); w.bkUp = up; // (finishRun: the stand's pelvis at the end, the stride's frozen roll taken out)
    } else {
      const P = B.pivot, S = b.s, lk = pre ? 0 : clamp01(tz / B.launchT), coil = pre ? sstep(0.1, 0.85, b.u) : 1 - Ease.outCubic(sstep(0, 0.7, lk));
      // (the launch stays low and drives out, ~0.85 m, the lean steep; the rise is the release's, over the second stride: w.bk, hipFollow)
      hy = lerp(lerp(-0.06, lerp(P.hy[0], P.hy[1], I) - 0.5 * OV.hy * Ov, depth) - lerp(B.bite[0], B.bite[1], I) * biteK, lerp(P.launchHy[0], P.launchHy[1], I), Ease.outCubic(sstep(0, 0.45, lk)));
      lean = pre ? -d2r(5) * coil : lerp(-d2r(5), d2r(lerp(P.lean[0], P.lean[1], I)), Ease.outCubic(sstep(0, 0.5, lk)));
      hz = pre ? 0 : P.hz * Ease.outCubic(lk);
      yaw = -S * d2r(16) * coil; cYaw = S * d2r(22) * coil; roll = -S * d2r(lerp(P.roll[0], P.roll[1], I) + OV.roll * Ov) * coil;
      hdP = -lean * 0.6;
      const rem = Math.abs(b.turn) * (1 - this.visFrac(b)); look = Math.min(d2r(75), rem) * sstep(0, 0.3, b.u);
      tip = lerp(B.pelvis[0], B.pelvis[1], I) * coil; w.bkUp = 0;
    }
    out.hy = lerp(out.hy, this.hipFollow(w, lerp(out.hy, hy, k)), Math.min(1, k * 40)); // (the follower's own: hipFollow)
    set('hx', hx); set('hz', hz); set('lean', lean); set('cLean', cl); set('yaw', yaw); set('cYaw', cYaw); set('roll', roll); set('pR', pR); set('hdP', hdP);
    out.hdY = out.yaw + out.cYaw - (b.kind === 'pivot' ? b.s * look * k : 0);
    w.bkTip = tip; // (the pelvis' tip: finishRun)
  },
  // the arms over the stride's carry (runCarry), on this tick's torso. Sheathed: the left hand clamping the saya; the right flung wide and
  // low behind her through the skid (35-50° out), snapped onto the tsuka on the bite. Drawn: through the skid the sword arm swept out low
  // and wide behind her, the blade ~40° off the saya's line, the tip snapped forward into a low diagonal guard on the bite; the free hand
  // low over the lead knee. The pivot: the blade trailing the whip ~30° before it is pulled into the run's carry
  brakeCarry(e, p, J, w, drawn) {
    const b = e.vm.brake, k = w.bk; if (!(k > 0) || !b) return;
    const s = e.scale || 1, I = b.I, R = _vkR, L = _vkL, pv = b.kind === 'pivot', tz = b.tz;
    const g = pv ? 0 : tz < 0 ? 0 : Ease.outCubic(sstep(0, 0.04, tz)), gS = pv || tz < 0 ? 0 : Ease.inOutSine(sstep(this.BRAKE.stepT0, this.BRAKE.stepT0 + 0.12, tz)); // (the snap to guard on the bite; sheathed, the hilt only as she rises)
    const kk = pv && tz >= 0 ? k * (1 - sstep(0.3, 1, clamp01(tz / this.BRAKE.launchT))) : k;
    if (!drawn) {
      this.hip(e, p, L, _vkF, J); L.addScaledVector(_vkF, 0.05 * s).y += 0.012 * s;
      if (pv) { // (the pivot: the elbow bent through the skid, then ripped forward and across her chest on the whip; the sprint's lower and wider)
        const rip = tz < 0 ? 0 : Ease.outCubic(sstep(0, 0.05, tz));
        this.armHand(e, J, p, 'R', lerp(-0.25, lerp(1.0, 1.25, I), rip), d2r(lerp(85, lerp(95, 80, I), rip)), lerp(0.24, lerp(-0.12, 0.02, I), rip), R);
        if (rip > 0 && I > 0.5) R.y -= 0.08 * s * rip * (I - 0.5) * 2;
      } else { const wd = tz < 0 ? sstep(0, 0.6, b.u) : 1; // (flung wide and low off her side through the skid and the bite: her width from behind)
        this.armHand(e, J, p, 'R', lerp(-0.62, -0.35, wd), d2r(lerp(16, 42, wd)), lerp(lerp(0.36, 0.44, I), lerp(0.58, 0.7, I), wd), R); R.y -= 0.15 * s * wd; }
      const gg = pv ? 0 : gS; if (gg > 0) { this.hiltHand(e, p, J, _vkU); R.lerp(_vkU, gg); }
    } else {
      const pf = pv && tz >= 0 ? Ease.outCubic(sstep(0, 0.05, tz)) : 0; // (the pivot's launch: the sword arm's elbow bent in to ~120°, the blade whipped in close)
      this.armHand(e, J, p, 'R', lerp(-0.95, 0.45, g), d2r(lerp(lerp(18, 52, g), 62, pf)), lerp(lerp(0.34, 0.42, I), 0.1, g), R);
      this.armHand(e, J, p, 'L', 0.55, d2r(40), 0.03, L); L.y -= 0.1 * s;
    }
    if (b.hd > 0) { // (the top end: the free hand down flat on the floor out to its side and a little behind her hips, carried with her: brakeBody's b.hd)
      const OV = this.BRAKE.over, side = drawn ? 'L' : 'R', X = drawn ? L : R, sg = side === 'R' ? 1 : -1, F = _vkF.set(e.x, 0, e.z).addScaledVector(J.Rt, sg * OV.handX * s);
      F.x += b.D[0] * OV.handZ * s; F.z += b.D[1] * OV.handZ * s; F.y = World.groundAt(F.x, F.z, e.y + 0.32) + 0.045 * s; X.lerp(F, b.hd); }
    this.runHand(e, p, J, 'R', R, kk); this.runHand(e, p, J, 'L', L, kk);
    if (!drawn) return;
    const fwd = p.yaw + p.cYaw;
    let bY = fwd + d2r(180) + d2r(40) * (pv ? 0.3 : 1), bP = d2r(-26);
    if (pv) bY += (tz < 0 ? 0 : -b.s * d2r(30) * Math.sin(Math.PI * clamp01(tz / this.BRAKE.launchT)));
    else if (g > 0) { bY = lerp(bY, fwd + d2r(18), g); bP = lerp(bP, d2r(-24), g); }
    p.bY += wrapAngle(bY - p.bY) * kk;
    p.bP = lerp(p.bP, bP, kk);
    p.bR += wrapAngle(d2r(190) - p.bR) * kk;
  },
  footEvent(e, type, side, at, load) {
    return { type, side, tick: Math.round(e.time * 120), worldPos: at.toArray(), surface: World.surfaceAt(at.x, at.y, at.z), load };
  },
  // The target is a flat boot origin. Its heel and ball anchor use the same
  // yaw and world point through their respective parts of stance.
  walkLanding(e, side, until, rate, out) {
    const vx = e.vx, vz = e.vz, speed = Math.hypot(vx, vz), yaw = Math.atan2(vx, vz);
    const s = e.scale || 1, reach = 0.5 * VEE_WALK_DUTY * speed / rate + VEE_WALK_FWD * clamp01(speed / MV.WALK) * s;
    const lat = (side === 'R' ? 1 : -1) * VEE_WALK_TRACK * 0.5 * s;
    // (2026-12-02, the user circling W, D, S, A at a walk: the legs split 60-80 cm wide. Her velocity carried straight on out of a tight turn
    // flung the landing off the circle: the look-ahead shortens as the heading turns, and the landing stays in a corridor about where she
    // will be, in her facing's frame: a hand out to its own side (4 cm across at most), a hand behind, a stride ahead. A straight walk never reaches either)
    const turn = Math.abs(e.vm?.walk?.turn || 0), ahead = until / (1 + turn * 0.45), px = e.x + vx * ahead, pz = e.z + vz * ahead;
    out.set(px + Math.sin(yaw) * reach - Math.cos(yaw) * lat, e.y, pz + Math.cos(yaw) * reach + Math.sin(yaw) * lat);
    const rx = -Math.cos(e.yaw), rz = Math.sin(e.yaw), fx = rz, fz = -rx, dx = out.x - px, dz = out.z - pz;
    const sg = side === 'R' ? 1 : -1, lx = dx * rx + dz * rz, lz = dx * fx + dz * fz, cx = sg * clamp(sg * lx, -0.04 * s, 0.14 * s), cz = clamp(lz, -0.14 * s, 0.46 * s);
    if (cx !== lx || cz !== lz) out.set(px + rx * cx + fx * cz, e.y, pz + rz * cx + fz * cz);
    out.y = World.groundAt(out.x, out.z, e.y + 0.32);
    return yaw;
  },
  // a planted foot through a spin (2026-12-02, the WASD circle): left where it landed while she turned 180-360° under it, it ended far out
  // to her side or across her. Past 30° off her heading the boot pivots toward it; past 16 cm out to its side, or 6 cm across her midline,
  // it is drawn back in. A straight walk never comes near either (its feet ±3 cm out, its turn under a few degrees)
  plantGuard(e, w, q, s, tight = false) {
    const c = Math.cos(e.yaw), sn = Math.sin(e.yaw), dx = q.flat.x - e.x, dz = q.flat.z - e.z, sg = q.side === 'R' ? 1 : -1, u = sg * (-c * dx + sn * dz), drift = wrapAngle(e.yaw - q.yaw);
    const lo = (tight ? -0.012 : -0.06) * s, hi = (tight ? 0.082 : 0.16) * s;
    const turn = d2r(tight ? 18 : 30);
    if (Math.abs(drift) <= turn && u >= lo && u <= hi) return;
    const k = 1 - Math.exp(-(tight ? 34 : 16) * (w.dt || 0));
    if (Math.abs(drift) > turn) q.yaw += (drift - Math.sign(drift) * turn) * k;
    if (u < lo || u > hi) { const d = sg * (clamp(u, lo, hi) - u) * k; q.flat.x += -c * d; q.flat.z += sn * d; }
  },
  walkBoot(e, flat, yaw, pitch, down, phase) {
    const pivotZ = pitch < 0 ? VEE_BOOT_HEEL : pitch > 0 ? VEE_BOOT_BALL : 0;
    const distance = pivotZ * (e.scale || 1);
    const treadWorld = new V3(flat.x + Math.sin(yaw) * distance, flat.y, flat.z + Math.cos(yaw) * distance);
    const B = veeBootTransform({ yaw, pitch, roll: 0, pivotZ, treadWorld, ankleOffset: VEE_BOOT_ANKLE, down, phase }, e.scale || 1);
    // (2026-12-06: rolled up about the ball, the rigid sole's flat toe past it went 5.6 cm under the floor at every toe-off: the boot is
    // lifted by just what its toe's end would have sunk, so it rolls over the toe there; anywhere the toe is clear of the floor, as it was)
    if (pitch > 0) {
      const toe = VEE_HEEL_ROWS.at(-1), s = e.scale || 1, at = _vmB.set(0, toe[2] * s, toe[0] * s).applyQuaternion(B.quaternion).add(B.origin);
      const sink = World.groundAt(at.x, at.z, e.y + 0.32) - at.y;
      if (sink > 0) { B.origin.y += sink; B.treadWorld.y += sink; }
    }
    return B;
  },
  // the pose hook's last word (vee.js): the stride's or the stand's finish, then the coaxial draw and sheathe on that final torso
  finishWalk(e, p) {
    // the saya settling into its rest in her obi while she stands or walks sheathed, and stabilized by her left hand during run (sayaCalm)
    const m = this.st(e), a = e.anim, dt = clamp(e.time - (m.srT ?? e.time), 0, 0.05); m.srT = e.time;
    const rest = e.vGrip === VG.SHEATH && !m.tr && !a.overlay && !(a.clip && !a.done) && (a.proc === mvVeeWalk || this.idleV2(e)) ? 1 : 0;
    m.sayaRest = (m.sayaRest ?? rest) + (rest - (m.sayaRest ?? rest)) * (1 - Math.exp(-VCX.SAYA_REST.rate * dt));
    const calm = a.proc === mvVeeRun && !a.clip && !a.overlay ? 1 : 0;
    m.sayaCalm = (m.sayaCalm ?? calm) + (calm - (m.sayaCalm ?? calm)) * (1 - Math.exp(-12 * dt));
    // (Beat 3: the saya streamlined with the sprint and the rush, VCX.SAYA_SPRINT; 0 at a walk or a jog)
    const run = calm && m.run?.active ? m.run : null;
    for (const [key, to] of [['sayaSprint', run ? run.spK || 0 : 0], ['sayaRush', run ? run.hiK || 0 : 0]]) {
      const x = m[key] === undefined ? to : damp(m[key], to, VCX.SAYA_SPRINT.rate, dt);
      m[key] = to === 0 && x < 1e-4 ? 0 : x;
    }
    if (e.onGround && (e.anim.proc === mvVeeRun || e.anim.proc === mvVeeWalk)) m.runT = e.time; // (the stand's settle tidies its feet out of her walk or run: settleFeet)
    if (e.anim.proc === mvVeeRun && !e.anim.clip) this.finishRun(e, p);
    else if (e.anim.proc === mvVeeWalk && !e.anim.clip) this.finishStride(e, p);
    else this.finishIdle(e, p);
    this.coax(e, p);
    // Turning sharply while freely jogging or walking drawn never leaves an attack slash smear across her legs.
    if (e.smear && e.state === 'free' && !(e.parryWin > 0) && !(e.vfl && e.vfl.u > 0) && (a.proc === mvVeeRun || a.proc === mvVeeWalk || this.idleV2(e))) e.smear.hist.length = 0;
  },
  runBoot(e, w, q, phase, weight, J) {
    const R = VEE_RUN, s = e.scale || 1, duty = w.duty, down = phase < duty, sg = q.side === 'R' ? 1 : -1;
    const step = down ? phase / duty : (phase - duty) / (1 - duty);
    const yaw = e.yaw + wrapAngle(w.hd - e.yaw) * w.straight;
    const flat = w.flat || (w.flat = new V3());
    // (Beat 3: the swing keys scaled to the stage's sweep (the stance still sweeps exactly its own travel, key units of R.travel), the whole
    // stride moved behind the hips as the line leans, the swing's clearance raised, the push's toe pitched further; at the extremes the
    // piston's own swing, VEE_PISTON)
    const F = VEE_FAST, U = VEE_ULTRA, hi = w.hiK || 0, fast = w.spK + hi > 0, tS = w.travel / R.travel, back = fast ? F.back * w.spK + U.back * hi : 0;
    const target = z => flat.copy(J.hip).addScaledVector(J.F, (z * tS * w.reach - back) * s).addScaledVector(J.Rt, (sg * R.track * 0.5 - e.anim.pose.hx) * s);
    const corridor = at => {
      const x = sg * ((at.x - e.x) * J.Rt.x + (at.z - e.z) * J.Rt.z);
      const d = sg * (clamp(x, -0.012 * s, 0.098 * s) - x);
      at.addScaledVector(J.Rt, d);
    };
    let pitch, bootYaw;
    if (down) {
      target(R.swing.at(-1)[1] - R.travel * step);
      if (!q.down) {
        // Backdate the landing to the phase crossing. The plant's only moves after this are the turn and reach guards.
        q.flat.copy(flat);
        q.flat.y = World.groundAt(q.flat.x, q.flat.z, e.y + 0.32);
        q.yaw = yaw;
        q.release = null;
      } else if (!q.weld) this.plantGuard(e, w, q, s, true);
      if (!q.weld) corridor(q.flat); // (the drive's welded push boot stands where it stood till it leaves: driveTick)
      q.departure.subVectors(q.flat, flat).setY(0);
      flat.copy(q.flat);
      const push = fast ? lerp(lerp(F.push[0], F.push[1], w.spK), F.push[2], hi) : R.push;
      pitch = R.strike * (1 - sstep(0, 0.24, step)) + push * sstep(0.49, 1, step);
      if (w.dk > 0 && q.side === w.dkPush) pitch += 0.45 * w.dk * sstep(0.15, 1, step); // (the drive's push boot up onto its ball and driven through it: driveTick)
      bootYaw = q.yaw;
    } else {
      const weld = q.weld; q.weld = false;
      const edge = w.edge || (w.edge = [0, 0, 0]); edge[0] = -R.travel * (1 - duty) / duty; // (the boot's speed against the pelvis at toe-off and strike: the ground's)
      let [z, lift, angle] = veeWalkKeys(R.swing, step, w.keys, false, edge);
      if (w.spK > 0) { const L = veeWalkKeys(VEE_STEP.swing, step, w.leapKeys || (w.leapKeys = []), false, edge); z = lerp(z, L[0], w.spK); lift = lerp(lift, L[1], w.spK); angle = lerp(angle, L[2], w.spK); }
      if (hi > 0) { edge[1] = 0; const L = veeWalkKeys(VEE_PISTON.swing, step, w.leapKeys || (w.leapKeys = []), false, edge); z = lerp(z, L[0], hi); lift = lerp(lift, VEE_PISTON.stroke(step), hi); angle = lerp(angle, L[1], hi); }
      target(z).addScaledVector(q.departure, 1 - sstep(0, 0.32, step));
      flat.y = Math.max(e.y, World.groundAt(flat.x, flat.z, e.y + 0.32)) + lift * (fast ? 1 + F.lift * w.spK * (1 - hi) : 1) * s;
      if (q.down && (w.straight < 0.9 || weld)) q.release = q.lastTread; // (and the drive's welded boot: it leaves from where it stood)
      if (q.release) flat.lerp(q.release, 1 - sstep(0, 0.16, step));
      if (weld) q.wRel = true; else if (q.down) q.wRel = false;
      if (q.wRel) { const c0 = (w.wRelC || (w.wRelC = new V3())).copy(flat); corridor(flat); flat.lerp(c0, 1 - sstep(0, 0.3, step)); } else corridor(flat); // (the welded boot's stance width eased into the stride's)
      pitch = angle; bootYaw = q.yaw + wrapAngle(yaw - q.yaw) * sstep(0, 0.62, step);
    }
    const p0 = w.from, side = q.side;
    pitch = lerp(p0['t' + side], pitch, weight);
    const fromYaw = e.yaw - p0['f' + side + 'a'];
    bootYaw = fromYaw + wrapAngle(bootYaw - fromYaw) * weight;
    // The rigid sole extends beyond the ball. Keep the toe end on the floor as the boot rolls over it.
    const toe = VEE_HEEL_ROWS.at(-1), tip = VEE_HEEL_SPIKE.tip;
    let B = veeBootTransform({ yaw: bootYaw, pitch, roll: 0, pivotZ: VEE_BOOT_BALL, contactZ: toe[0], contactY: toe[2],
      treadWorld: flat.clone(), ankleOffset: VEE_BOOT_ANKLE, down, phase }, s);
    const bf = w.bkF && w.bkF[q.side]; // (System A's brake: the boot where the brake has it, brakeFeet)
    if (bf) { const bb = this.brakeBoot(e, bf, phase), rk = e.vm.brake?.rel ? 1 - Ease.inOutSine(clamp01(e.vm.brake.rel / this.BRAKE.relT)) : 1; // (in the release, the stride's boot taken back by w.bk)
      if (rk >= 1) B = bb; else { B.origin.lerp(bb.origin, rk); B.quaternion.slerp(bb.quaternion, rk); B.treadWorld.lerp(bb.treadWorld, rk); B.pitch = lerp(B.pitch, bb.pitch, rk); B.yaw = B.yaw + wrapAngle(bb.yaw - B.yaw) * rk; } }
    veeBootAnkle(B, s, q.ankle);
    const shift = w.shift || (w.shift = new V3());
    if (weight < 1 && !(w.dkSeed && side === w.dkPush0)) {
      shift.copy(J.root).addScaledVector(J.F, p0['f' + side + 'z'] * s).addScaledVector(J.Rt, p0['f' + side + 'x'] * s);
      shift.y += p0['f' + side + 'y'] * s;
      shift.sub(q.ankle).multiplyScalar(1 - weight);
      B.origin.add(shift); B.treadWorld.add(shift); q.ankle.add(shift);
      // (2026-12-07: out of a dash the blend toward the dash's feet drove the planted boot's toe 12 cm into the floor: it stands on it)
      // (2026-12-07 r2: and its heel: landing a jump into the run, the swing boot's tread sat on the floor heel-down, its spike 22 mm under)
      { const g = World.groundAt(B.treadWorld.x, B.treadWorld.z, e.y + 0.32), hl = _vmH.set(0, tip[1] * s, tip[0] * s).applyQuaternion(B.quaternion).add(B.origin);
        const sink = Math.max(g - B.treadWorld.y, World.groundAt(hl.x, hl.z, e.y + 0.32) - hl.y); if (sink > 0) { B.origin.y += sink; B.treadWorld.y += sink; q.ankle.y += sink; } }
    }
    const socket = J['hp' + side], reach = (e.build.th + e.build.sh) * s - 0.003, planted = down || (!!bf && !e.vm.brake?.rel);
    shift.subVectors(socket, q.ankle);
    const d = shift.length();
    const swingReach = veeLegReach(e.build, d2r(12)) * s, easeReach = 0.0035 * s;
    if (d > (planted ? reach : swingReach - easeReach)) {
      if (planted) {
        // Keep the pivot on the ground through a hard turn or a step down.
        const h = Math.hypot(shift.x, shift.z), most = Math.sqrt(Math.max(0, reach ** 2 - shift.y ** 2));
        shift.y = Math.max(0, shift.y - reach);
        const k = h > most ? (h - most) / h : 0;
        shift.x *= k; shift.z *= k;
      } else {
        const planned = swingReach - easeReach * Math.exp(-(d - swingReach + easeReach) / easeReach);
        shift.multiplyScalar((d - planned) / d);
      }
      B.origin.add(shift); B.treadWorld.add(shift); q.ankle.add(shift);
      if (down) { q.departure.x += shift.x; q.departure.z += shift.z; }
    }
    const quiet = weight < 1 || !!bf; // (no footfalls under the brake: its are its own, brakeTick)
    if (down && q.down === false && !quiet) {
      w.events.push(this.footEvent(e, 'forefoot', side, B.treadWorld, 1));
      if (hi > 0.06) { w.stepN = (w.stepN || 0) + 1; q.touchAt = e.time; q.touchPos.copy(B.treadWorld); q.freshTouch = true; }
    }
    // (a start's first strike, and a dash's: the stride still blending in, so it's heard when the boot is drawn on the floor; the grit and the rings wait for the next)
    if (!down) q.first = false; else if (q.down === false && quiet) q.first = true;
    if (q.first && B.treadWorld.y - World.groundAt(B.treadWorld.x, B.treadWorld.z, e.y + 0.32) < 0.012) { q.first = false; w.events.push(this.footEvent(e, 'strike', side, B.treadWorld, 0.9)); }
    if (!down && q.down && !quiet) {
      w.events.push(this.footEvent(e, 'toeOff', side, q.lastTread, 0.38));
      if (hi > 0.06) { q.offAt = e.time; q.offPos.copy(q.lastTread || B.treadWorld); q.freshOff = true; }
    }
    if (down) q.lastTread = B.treadWorld;
    q.band = down ? 'forefoot' : 'swing'; q.down = down;
    return B;
  },
  finishRun(e, p) {
    const m = e.vm, w = m.run, roll = Math.sin(TAU * w.phase), twist = Math.cos(TAU * (w.phase - 0.05)), J = _veeTorso;
    if (m.idle2) m.idle2.on = false;
    const own = !!e.anim.overlay || (m.tr && m.tr.how === 'flip');
    const weight = sstep(0, w.blend, w.age);
    // The run supplies its own ribcage and turn response. Keep manner's look, breath and effort.
    p.roll -= e.bankK || 0; p.cLean -= e.rock || 0; p.hdP += (e.rock || 0) * 0.5;
    // (Beat 3: the pelvis tipping on with the line: at the extremes under the lumbar, one straight line with it)
    const F = VEE_FAST, U = VEE_ULTRA, hi = w.hiK || 0;
    let tip = w.spK + hi > 0 ? F.pelvis * w.spK + U.pelvis[0] * hi + U.pelvis[1] * (w.ovK || 0) * hi : 0;
    const bk = w.bk || 0; if (bk > 0) tip = lerp(tip, (w.bkTip || 0) - 0.14, bk); // (System A's brake: brakeBody)
    if (w.dk > 0) tip += w.dkTip || 0; // (System B's drive: driveBody)
    const v = p._vee = { gait: 'run', pelvisPitch: lerp(w.spineFrom?.pelvisPitch ?? 0, 0.14 - 0.025 * roll * (1 - 0.8 * hi) + tip, weight),
      lumbarPitch: p.lean, chestPitch: p.cLean, headRoll: 0.038 * roll * weight * (1 - U.calm * hi),
      shRF: -0.02 * twist * weight, shLF: 0.02 * twist * weight, armPoleMode: 'loco', kneePoleMode: 'narrow',
      armSoft: hi > 0 ? lerp(0.04, 0.006, hi) : 0.04 }; // (the extremes' long sword arm near straight: rig.js ik3's soft band narrowed)
    if (bk > 0 && w.bkUp > 0) { const u = bk * w.bkUp, S = VEE_IDLE.spine; for (const c of ['lumbarRoll', 'lumbarYaw', 'chestRoll', 'chestYaw', 'headRoll', 'shRF', 'shLF']) v[c] = lerp(v[c] || 0, S[c], u); } // (r3: a stop's rise ends in the stand's whole spine: idleTall takes it over still)
    p.lean = p.cLean = 0;
    // the face goes with the spine as the line flattens (rig.js faceSpine): at a sprint a little, at the extremes the whole way
    e.faceSpine = lerp(clamp01(w.spK * 0.45 + hi * 0.55), 0.6, bk * (1 - (w.bkUp || 0))); // (a stop's risen stand hands the face back to the idle's)
    if (w.dk > 0) e.faceSpine = lerp(e.faceSpine, 0.65, w.dk);
    const clw = this.clCarryW(m, e.time); if (clw > 0) { // (the sprint charge's hold: its one-piece torso (no _vee) let go with its pose: its twist and chest pitch in the lumbar too, the face off the spine)
      const cl = v.chestPitch || 0; v.lumbarPitch += clw * cl; v.chestPitch = cl - clw * cl; v.lumbarYaw = clw * (p.cYaw || 0); v.chestYaw = -clw * (p.cYaw || 0);
      v.pelvisPitch = lerp(v.pelvisPitch, 0, clw); e.faceSpine = lerp(e.faceSpine, 0, clw); }
    if (w.ck > 0) v.headRoll += w.ckHR || 0; // (System D's cut: the head counter-rolled against the bank, eyes level)
    this.footfall(p, v, w, weight * (1 - bk));
    rigTorso(e, J, p);
    for (const [i, q] of w.feet.entries()) {
      const B = v['boot' + q.side] = this.runBoot(e, w, q, veeCycle(w.phase + i * 0.5), weight, J);
      this.footChannels(e, p, q.side, q.ankle);
      p['f' + q.side + 'a'] = wrapAngle(e.yaw - B.yaw);
      p['t' + q.side] = B.pitch;
    }
    const passes = Math.floor((w.phase - 0.5 - w.duty / 2) * 2); // (the swing boot passing the other's mid-contact)
    if (w.passAt !== undefined && passes !== w.passAt && weight === 1) {
      const side = passes % 2 === 0 ? 'R' : 'L', foot = w.feet[side === 'R' ? 0 : 1];
      const pace = foot.prev ? foot.ankle.distanceTo(foot.prev) / Math.max(w.dt, 1e-4) : 0;
      w.events.push({ type: 'pass', side, tick: Math.round(e.time * 120), load: clamp(pace / 13, 0.22, 1) });
    }
    w.passAt = passes;
    for (const q of w.feet) { q.prev = q.prev || new V3(); q.prev.copy(q.ankle); }
    if (!own) this.runCarry(e, p, J, w, weight, twist);
    if (!own && bk > 0) this.brakeCarry(e, p, J, w, e.vGrip !== VG.SHEATH);
    if (!own && w.ck > 0 && m.cut && e.vGrip !== VG.SHEATH) p.bY -= m.cut.s * d2r(this.CUT.fin) * m.cut.K * w.ck; // (drawn, the blade swept out across the outside of the turn: a fin against the bank)
    this.keepVee(e, p, v, false);
  },
  // each strike answered by the body, in real time off the stride's own phase (VEE_STEP): the hips give and hang back a beat, then drive
  // up and on; the chest nods after them and the head stays on the road. In the rush (VEE_PISTON) a short hard shudder
  footfall(p, v, w, k) {
    const S = VEE_STEP, Q = VEE_PISTON, hi = w.hiK || 0, run = sstep(4, MV.RUN, w.speed), half = (w.phase % 0.5 + 0.5) % 0.5, t = half / w.rate;
    const amp = run * lerp(0.6, 1, Math.max(w.spK, hi)) * k, T = lerp(S.hit, Q.hit, hi), hit = S.pulse(t, T) * amp, late = S.pulse(t - lerp(0.018, 0.006, hi), T * 1.3) * amp;
    p.hy -= lerp(S.give, Q.give, hi) * hit;
    p.hz -= lerp(S.lag, Q.lag, hi) * hit;
    const jolt = lerp(S.jolt, Q.jolt, hi) * late;
    v.chestPitch += jolt; p.hdP -= jolt;
    p.sR -= 0.01 * late; p.sL -= 0.01 * late;
  },
  runCarry(e, p, J, w, weight, twist) {
    const s = e.scale || 1, drawn = e.vGrip !== VG.SHEATH, fast = w.spK + (w.hiK || 0) > 0;
    const v = p._vee, poles = drawn ? { poleR: [0.16, -1, -0.84], poleL: [-0.42, -1, -0.66] } : _VEE_POLES.sheathRun;
    const def = [[0.55, -1, -0.35], [-0.55, -1, -0.35]];
    for (const [i, k] of ['poleR', 'poleL'].entries()) {
      const pole = w[k] || (w[k] = (e.vm.lastVee?.[k] || def[i]).slice());
      const to = fast ? this.fastPole(poles[k], k, drawn, w, _vmP0) : poles[k];
      for (let j = 0; j < 3; j++) pole[j] = damp(pole[j], to[j], 18, w.dt);
      v[k] = pole;
    }
    p.grip *= 1 - weight; p.eR *= 1 - weight; p.eL *= 1 - weight;
    const sink = (w.load?.hand || 0) * s; // (the hands and the blade sinking a beat after the hips catch her: moves.js VEE_RUN.follow)
    if (fast) return this.fastCarry(e, p, J, w, weight, twist, drawn, sink);
    if (!drawn) {
      this.sayaHand(e, p, J, weight, 0.042);
      // (2026-12-02: grounded, gruff, economical fighter swing — lower heavier arm (~34-43° flex) riding down beside her hip/outer thigh
      // instead of a dainty 60° princess tuck pumping high across her ribs; both hands on the hilt are the sprint's, Beat 3)
      const fwd = -Math.cos(TAU * (w.phase - 0.03));
      const dk = w.dk || 0; // (the drive: the right hand ripped off the hilt and flung back past her hip)
      this.hangHand(e, p, J, lerp(-0.12 + 0.25 * fwd, -1, dk), lerp(d2r(36) + d2r(7) * fwd, d2r(44), dk), lerp(0.068 - 0.01 * fwd, 0.26, dk), _vmA);
      _vmA.y -= sink;
      this.runHand(e, p, J, 'R', _vmA, weight);
      return;
    }
    // Drawn jog: left hand calmly steadying the stabilized empty saya; right arm long and low behind her right hip (no chicken-wing elbow)
    // with the katana streaming sleekly back-and-down, cutting edge facing down-and-slightly-out in every world heading
    this.sayaHand(e, p, J, weight, 0.03);
    const dk = w.dk || 0, d = 0.51 * s, o = lerp(0.072, 0.2, dk) * s, sw = lerp(-0.36 - 0.04 * twist, -1, dk), h = Math.sqrt(Math.max(0, d * d - o * o)); // (the drive: the sword arm flung back and out, the blade swept out past her hip)
    this.shoulder(e, J, p, 'R', _vmA);
    _vmA.addScaledVector(J.Rt, o).addScaledVector(J.F, Math.sin(sw) * h);
    _vmA.y -= Math.cos(sw) * h + sink;
    this.runHand(e, p, J, 'R', _vmA, weight);
    p.bY += wrapAngle(d2r(160 + 2 * twist - 40 * dk) + p.yaw + p.cYaw - p.bY) * weight;
    p.bP = lerp(p.bP, d2r(-22 + 2 * twist), weight);
    p.bR += wrapAngle(d2r(192) - p.bR) * weight;
  },
  // Beat 3's elbows, blended jog -> sprint (spK) -> the extremes (hiK): the sprint's (sheathed, both hands at the belt: the right elbow
  // out, low and wide, clear of her ribs; drawn, the sword arm long and low behind her, the free elbow out and down), the extremes' (drawn,
  // the sword arm's elbow streaming back along her line, the free one back under her; sheathed, both pumping tight, back)
  fastPole(jog, k, drawn, w, out) {
    const r = k === 'poleR', oc = w.ovChargeK || 0;
    const S = drawn ? (r ? [0.1, -1, -0.55] : [-0.55, -1, -0.35]) : (r ? [0.85, -1, -0.1] : [-0.55, -1, -0.35]);
    // Supersonic elbows: sleek aerodynamic slipstream tuck, ZERO chicken-wing or arm-pump elbows
    const H = drawn
      ? (r ? [0.22, -0.42, -0.88] : [-0.42, -0.48, -0.82])
      : (r ? [lerp(0.26, 0.78, oc), lerp(-0.42, -0.92, oc), lerp(-0.88, -0.18, oc)] : [-0.48, -0.82, -0.42]);
    for (let j = 0; j < 3; j++) out[j] = lerp(lerp(jog[j], S[j], w.spK), H[j], w.hiK || 0);
    return out;
  },
  // a hand streamed back from its shoulder in her heading: `swing` rad back of straight down, `out` m to its side, `d` of the arm's reach
  wingHand(e, J, p, side, swing, out, d, at) {
    const s = e.scale || 1, L = d * (e.build.ua + e.build.fa) * s, o = out * s * (side === 'R' ? 1 : -1), h = Math.sqrt(Math.max(0, L * L - o * o));
    this.shoulder(e, J, p, side, at);
    at.addScaledVector(J.Rt, o).addScaledVector(J.F, Math.sin(swing) * h);
    at.y -= Math.cos(swing) * h;
    return at;
  },
  // either hand from its shoulder in her heading: swung `swing` rad forward of straight down, the elbow bent `flex` (that sets the span),
  // the wrist `out` m out to its own side
  armHand(e, J, p, side, swing, flex, out, at) {
    const b = e.build, d = Math.sqrt(b.ua * b.ua + b.fa * b.fa + 2 * b.ua * b.fa * Math.cos(flex)) / (b.ua + b.fa);
    return this.wingHand(e, J, p, side, swing, out, d, at);
  },
  // Beat 3's carries (docs/refs/vee/sheet2-jog-run-sprint.jpg 3-4, sprint-sword-back.jpg, the 009 Re:Cyborg run), each hand's place
  // blended jog -> sprint (spK) -> the extremes (hiK). Sheathed sprint: both hands on the
  // sword at her belt, the left on the saya by its mouth, the right on the tsuka. Drawn sprint, never two mirrored wings: the sword arm
  // swept back and low beside her right hip, the blade streaming back, and the free hand forward and low before her left hip, guarding,
  // swinging a little against her stride. The extremes: drawn, the sword arm long back along her line with the blade flat over her back
  // and the free arm tucked under her ribs, driving with the leaps; sheathed, both arms pumping tight and fierce (the saya streamlined on
  // her hip, VeeMove.hip)
  fastCarry(e, p, J, w, weight, twist, drawn, sink) {
    const s = e.scale || 1, sp = w.spK, hi = w.hiK || 0, ov = w.ovK || 0, R0 = _vmA, L0 = _veC, R1 = _veD, L1 = _vmX;
    const fwdR = -Math.cos(TAU * (w.phase - 0.03)); // (+1: the right hand at its furthest forward, as the left leg is)
    // the jog's own hands (as runCarry places them)
    this.hip(e, p, L0, _vmB, J);
    if (!drawn) {
      L0.addScaledVector(_vmB, VCX.REST * s).y += 0.042 * s;
      this.hangHand(e, p, J, -0.12 + 0.25 * fwdR, d2r(36) + d2r(7) * fwdR, 0.068 - 0.01 * fwdR, R0);
    } else {
      L0.addScaledVector(_vmB, VCX.REST * s).y += 0.03 * s;
      const d = 0.51 * s, o = 0.072 * s, sw = -0.36 - 0.04 * twist, h = Math.sqrt(Math.max(0, d * d - o * o));
      this.shoulder(e, J, p, 'R', R0); R0.addScaledVector(J.Rt, o).addScaledVector(J.F, Math.sin(sw) * h); R0.y -= Math.cos(sw) * h;
    }
    // the sprint's
    if (!drawn) {
      this.hip(e, p, L1, _vmB, J); L1.addScaledVector(_vmB, 0.05 * s).y += 0.012 * s;
      this.hiltHand(e, p, J, R1); R1.addScaledVector(_vmB, 0.02 * s).y -= 0.02 * s; // (on the lower tsuka, at her belt)
    } else {
      this.armHand(e, J, p, 'R', -0.62 - 0.05 * twist, d2r(36), 0.085, R1);
      this.armHand(e, J, p, 'L', 0.42 - 0.12 * fwdR, d2r(62), 0.12, L1);
    }
    R0.lerp(R1, sp); L0.lerp(L1, sp);
    // the extremes': ZERO arm pumping! Asymmetric aerodynamic supersonic silhouette (blade-runner / stealth jet line)
    const oc = w.ovChargeK || 0;
    if (hi > 0) {
      const shear = 0.018 * Math.sin(e.time * 42); // subtle aerodynamic airflow vibration, never a jog swing
      if (drawn) {
        // Drawn: sword arm swept dead-straight back along fuselage; free left arm swept sleekly back-and-low (asymmetric stagger, zero pumping)
        this.armHand(e, J, p, 'R', -1.48 - 0.08 * ov - 0.02 * twist + shear, d2r(12), 0.075, R1);
        this.armHand(e, J, p, 'L', lerp(-1.16 - 0.12 * ov, -0.86, oc) - shear, d2r(lerp(22, 36, oc)), lerp(0.095, 0.065, oc), L1);
      } else {
        // Sheathed: left hand locked cleanly on the streamlined saya mouth/hip; right hand swept sleekly back cutting the slipstream
        // (while Running Overdrive charging, right hand snaps smoothly forward onto the hilt coiled for Mach launch!)
        this.hip(e, p, L1, _vmB, J); L1.addScaledVector(_vmB, 0.045 * s).y += 0.01 * s;
        this.armHand(e, J, p, 'R', -1.30 - 0.14 * ov - 0.02 * twist + shear, d2r(18), 0.085, R1);
        if (oc > 0.01) {
          this.hiltHand(e, p, J, _vmY); _vmY.addScaledVector(_vmB, 0.02 * s).y -= 0.02 * s;
          R1.lerp(_vmY, oc);
        }
      }
      R0.lerp(R1, hi); L0.lerp(L1, hi);
    }
    // the drive's whip (a sprint caught or geared up, driveTick's dkF; over a dash's fading extremes too): the sword hand ripped back and out, off the hilt, and home
    const fw = w.dkF || 0, FL = fw > 0 ? this.DRIVE[e.vm.drive?.kind]?.flare : null;
    if (FL) { if (!drawn) this.hangHand(e, p, J, -1, d2r(44), FL[0], R1);
      else { const d = 0.51 * s, o = FL[0] * s, h = Math.sqrt(Math.max(0, d * d - o * o)); this.shoulder(e, J, p, 'R', R1); R1.addScaledVector(J.Rt, o).addScaledVector(J.F, -Math.sin(1) * h); R1.y -= Math.cos(1) * h; }
      R0.lerp(R1, fw); }
    R0.y -= sink; L0.y -= sink * (1 - hi);
    const ext = lerp(0.955, 0.985, hi); // (the extremes' reach: still inside rig.js ik3's hard limit, never a clamp)
    this.runHand(e, p, J, 'R', R0, weight, ext);
    this.runHand(e, p, J, 'L', L0, weight, ext);
    if (!drawn) return;
    // the blade from the trailing hand straight back along her slipstream: its spine up, the edge down and out in every heading; flat
    // over her back at the extremes
    let by = lerp(lerp(160 + 2 * twist, 166, sp), 176, hi) - (FL ? FL[1] * fw : 0), bp = lerp(lerp(-22 + 2 * twist, -5, sp), 3 + 2 * ov, hi);
    p.bY += wrapAngle(d2r(by) + p.yaw + p.cYaw - p.bY) * weight;
    p.bP = lerp(p.bP, d2r(bp), weight);
    p.bR += wrapAngle(d2r(lerp(192, 190, Math.max(sp, hi))) - p.bR) * weight;
  },
  // the sword arm hanging from its shoulder (rig.js' own socket, on this torso): swung `swing` rad forward of straight down in the chest's
  // heading, the elbow bent `flex` (that sets the shoulder-to-wrist span), the wrist `out` m to the side of the shoulder
  hangHand(e, p, J, swing, flex, out, at) {
    const b = e.build, s = e.scale || 1, d = Math.sqrt(b.ua * b.ua + b.fa * b.fa + 2 * b.ua * b.fa * Math.cos(flex)) * s;
    this.shoulder(e, J, p, 'R', at);
    const fl = Math.hypot(J.cF.x, J.cF.z) || 1, fx = J.cF.x / fl, fz = J.cF.z / fl, o = out * s, h = Math.sqrt(Math.max(0, d * d - o * o));
    at.x += -fz * o + fx * Math.sin(swing) * h; at.z += fx * o + fz * Math.sin(swing) * h; at.y -= Math.cos(swing) * h;
    return at;
  },
  runHand(e, p, J, side, at, weight, ext = 0.955) {
    // Place the wrist inside the soft-IK band before converting it to the chest frame (ext: of the arm's length; the rush's nearer 1)
    this.shoulder(e, J, p, side, _veA);
    _veB.subVectors(at, _veA);
    const reach = ext * (e.build.ua + e.build.fa) * (e.scale || 1);
    if (_veB.lengthSq() > reach * reach) at.copy(_veA).addScaledVector(_veB.normalize(), reach);
    this.handChannels(e, p, J, side, at, weight);
  },
  finishStride(e, p) {
    // (Beat 1: the ribcage answers the pelvis ~0.08 of a cycle late, and the head's roll gently against the chest's: the eyes glide)
    const w = e.vm.walk, ph = w.phase, turn = Math.sin(TAU * (ph - 0.08)), counter = Math.cos(TAU * (ph - 0.08));
    const v = p._vee = { pelvisPitch: 0.09 + 0.02 * Math.cos(2 * TAU * ph), lumbarPitch: 0.045, lumbarRoll: -0.018 * turn,
      chestPitch: -0.105, chestRoll: 0.013 * turn, chestYaw: -0.025 * counter, headRoll: 0.012 * Math.sin(TAU * ph),
      shRF: -0.017 * counter, shLF: 0.014 * counter, armPoleMode: 'loco', kneePoleMode: 'narrow' };
    // out of the standing idle (Beat 1 idle): its spine eases into the walk's over the animator's own 0.3 s, never a jump
    const m0 = e.vm; if (m0.idle2) m0.idle2.on = false; // (the stand starts over from the walk's last pose when she stops)
    if (w.fromIdle === undefined) w.fromIdle = m0.lastVee && m0.lastVee.idle && e.time - m0.lastVee.t <= 0.06 ? { ...m0.lastVee } : null;
    if (w.fromIdle && w.age < 0.3) { const k = Ease.inOutSine(clamp01(w.age / 0.3)); for (const key of VEE_IDLE_KEYS) v[key] = lerp(w.fromIdle[key] || 0, v[key] || 0, k); }
    const fromRun = w.fromRun, runBlend = fromRun ? sstep(0, 0.22, w.age) : 1;
    if (runBlend < 1) { v.lumbarPitch *= runBlend; v.chestPitch *= runBlend; }
    const s = e.scale || 1, flat = w.flat || (w.flat = new V3());
    for (const [i, q] of w.feet.entries()) {
      const phase = veeCycle(ph + i * 0.5), down = phase < VEE_WALK_DUTY;
      const t = down ? phase / VEE_WALK_DUTY : (phase - VEE_WALK_DUTY) / (1 - VEE_WALK_DUTY);
      let pitch, yaw;
      if (down) {
        if (!q.down) {
          q.yaw = this.walkLanding(e, q.side, -phase / w.rate, w.rate, q.flat);
          // Entering mid-stance: the foot stays where it stands, turned as it was.
          if (q.down === null) { const f = e.J['ft' + q.side]; q.flat.set(f.x, e.y, f.z); q.yaw = e.yaw - (e.anim.procFrom?.['f' + q.side + 'a'] || 0);
            if (fromRun) q.wFrom = f.clone(); // (System C's downshift: out of the jog a standing boot is blended from where it stands, not carried on with her root)
            // (out of the standing idle the boot stands flat where it was drawn: its own origin and turn, so the first step slides nothing)
            const B = w.fromIdle && e.J['boot' + q.side]; if (B && B.origin) { q.flat.set(B.origin.x, e.y, B.origin.z); q.yaw = B.yaw; } }
          // Sample the surface at the actual strike point.
          q.floor = q.flat.y;
          if (w.pv && q.side !== w.pv.foot && q.down === false) w.pv.landed = true; // (System C's pivot: the step out along the new way is down)
        } else if (w.pv && q.side === w.pv.foot) this.walkPivotFoot(e, w.pv, q, s);
        else this.plantGuard(e, w, q, s);
        yaw = q.yaw; flat.copy(q.flat);
        pitch = VEE_WALK_STRIKE * (1 - sstep(0, 0.24, t)) + veeWalkPush(t);
        if (w.pv && q.side === w.pv.foot) pitch = lerp(pitch, Math.max(pitch, 0.14), sstep(0, 0.08, w.pv.t)); // (up onto its ball, the heel clear: the turn is on the ball)
      } else {
        const swingPitch = (u) => lerp(VEE_WALK_PUSH, VEE_WALK_STRIKE, sstep(0.02, 0.94, u)) + 0.12 * Math.sin(Math.PI * clamp01(u / 0.4)); // (the push's roll carries on a little after the toe leaves)
        if (q.down !== false) {
          q.t0 = 0;
          if (q.down) { q.start.copy(q.flat); q.swingYaw = q.yaw; }
          else { // entering mid-swing: the rest of the swing, from where the foot is (no jump onto the path)
            q.start.copy(e.J['ft' + q.side]).setY(e.y); q.t0 = t;
            const B = w.fromIdle && e.J['boot' + q.side]; if (B && B.origin) q.start.set(B.origin.x, e.y, B.origin.z);
            [q.lift0, q.travel0] = veeWalkKeys(VEE_WALK_SWING, t, w.keys);
            q.pitch0 = (e.anim.procFrom?.['t' + q.side] || 0) - swingPitch(t);
            q.swingYaw = B && B.origin ? B.yaw : e.yaw - (e.anim.procFrom?.['f' + q.side + 'a'] || 0);
          }
        }
        let [lift, travel] = veeWalkKeys(VEE_WALK_SWING, t, w.keys);
        if (q.t0 > 0) { travel = clamp01((travel - q.travel0) / Math.max(1e-3, 1 - q.travel0)); lift -= q.lift0 * (1 - travel); }
        if (w.st && q.side !== w.st.stance) lift *= this.WALKT.start.lift; // (System C's start: the first step deliberate, lifted clear)
        let goalYaw = this.walkLanding(e, q.side, (1 - phase) / w.rate, w.rate, q.goal);
        if (w.pv) { goalYaw = w.pv.H0 + w.pv.turn; let dy = wrapAngle(goalYaw - q.swingYaw); if (Math.abs(dy) > 2.6 && Math.sign(dy) !== w.pv.s) dy += w.pv.s * TAU; goalYaw = q.swingYaw + dy; } // (the pivot's step out: turned the way she turns)
        flat.copy(q.start).lerp(q.goal, travel); flat.y += lift * s;
        { // (in the air, a boot that lifted from behind her before a sharp turn is out to her side: drawn in softly, 16 cm out / 6 across at most)
          const c = Math.cos(e.yaw), sn = Math.sin(e.yaw), sg = q.side === 'R' ? 1 : -1, u = sg * (-c * (flat.x - e.x) + sn * (flat.z - e.z));
          const soft = (x, a, b) => a + b * Math.tanh((x - a) / b), v2 = u > 0.1 * s ? soft(u, 0.1 * s, 0.06 * s) : u < -0.02 * s ? -soft(-u, 0.02 * s, 0.04 * s) : u;
          if (v2 !== u) { const d = sg * (v2 - u); flat.x += -c * d; flat.z += sn * d; } }
        yaw = w.pv ? q.swingYaw + (goalYaw - q.swingYaw) * travel : q.swingYaw + wrapAngle(goalYaw - q.swingYaw) * travel;
        pitch = swingPitch(t) + (q.t0 > 0 ? q.pitch0 * (1 - travel) : 0);
      }
      if (runBlend < 1) {
        pitch = lerp(fromRun['t' + q.side], pitch, runBlend);
        const fromYaw = e.yaw - fromRun['f' + q.side + 'a'];
        yaw = fromYaw + wrapAngle(yaw - fromYaw) * runBlend;
      }
      const boot = v['boot' + q.side] = this.walkBoot(e, flat, yaw, pitch, down, phase);
      q.wasDown = q.down;
      q.down = down;
      veeBootAnkle(boot, s, q.ankle);
      if (runBlend < 1) {
        const old = w.shift || (w.shift = new V3()), x = fromRun['f' + q.side + 'x'], z = fromRun['f' + q.side + 'z'];
        const c = Math.cos(e.yaw), sn = Math.sin(e.yaw);
        if (q.wFrom) old.copy(q.wFrom); else old.set(e.x + (-c * x + sn * z) * s, e.y + fromRun['f' + q.side + 'y'] * s, e.z + (sn * x + c * z) * s);
        old.sub(q.ankle).multiplyScalar(1 - runBlend);
        q.ankle.add(old); boot.origin.add(old); boot.treadWorld.add(old);
        boot.runHandoff = true;
      }
    }
    this.walkBody(e, w, p, v);
    p.hy += w.correction;
    rigTorso(e, _veeTorso, p);
    if (w.fromIdle && w.age < 0.5) { // (out of the stand the hips come down from its height over the blend: never past a planted leg's reach)
      const most = (e.build.th + e.build.sh - 0.0018) * s; let drop = 0;
      for (const q of w.feet) { if (!q.down) continue; const S = _veeTorso['hp' + q.side], h2 = (S.x - q.ankle.x) ** 2 + (S.z - q.ankle.z) ** 2;
        if (h2 < most * most) drop = Math.max(drop, (S.y - q.ankle.y) - Math.sqrt(most * most - h2)); }
      if (drop > 0) { p.hy -= drop / s; rigTorso(e, _veeTorso, p); }
    }
    { // (a sharp turn, the WASD circle: a planted leg left past its reach as she turns off it. The hips come down to it, 5 cm at most,
      // and past that the boot is drawn in toward its socket (a pivot's slide): never the leg stretched into the rig's clamp. A straight
      // walk's legs stay inside it)
      const L = (e.build.th + e.build.sh) * s, most = L - 0.0015; let drop = 0; // (inside rig.js ik3's clamp, a.b - 1 mm)
      for (const q of w.feet) { if (!q.down) continue; const S = _veeTorso['hp' + q.side], h2 = (S.x - q.ankle.x) ** 2 + (S.z - q.ankle.z) ** 2, dy = S.y - q.ankle.y;
        if (h2 + dy * dy > most * most) drop = Math.max(drop, h2 < most * most ? dy - Math.sqrt(most * most - h2) : 0.05 * s); }
      if (drop > 0) { p.hy -= Math.min(drop, 0.05 * s) / s; rigTorso(e, _veeTorso, p); }
      for (const q of w.feet) { if (!q.down) continue; const S = _veeTorso['hp' + q.side], dy = S.y - q.ankle.y, hx = q.ankle.x - S.x, hz = q.ankle.z - S.z, h = Math.hypot(hx, hz), hm = Math.sqrt(Math.max(0, most * most - dy * dy));
        if (h > hm && h > 1e-6) { const k = (hm - h) / h, sx = hx * k, sz = hz * k, B = v['boot' + q.side]; q.flat.x += sx; q.flat.z += sz; q.ankle.x += sx; q.ankle.z += sz; B.origin.x += sx; B.origin.z += sz; B.treadWorld.x += sx; B.treadWorld.z += sz; } }
    }
    const reach = (e.build.th + e.build.sh) * s - 0.003;
    let terrainDrop = 0;
    for (const q of w.feet) {
      const boot = v['boot' + q.side], hip = _veeTorso['hp' + q.side];
      const d = hip.distanceTo(q.ankle);
      if (!q.down && d > reach) {
        // Shorten the swing toward the socket before reach can feed back into
        // the pelvis. Both boot landmarks move together with the ankle.
        const shift = w.shift || (w.shift = new V3());
        shift.subVectors(hip, q.ankle).multiplyScalar((d - reach) / d);
        boot.origin.add(shift); boot.treadWorld.add(shift); q.ankle.add(shift);
      } else if (q.down && e.y - q.floor > 0.003) {
        const dx = hip.x - q.ankle.x, dz = hip.z - q.ankle.z;
        const maxY = Math.sqrt(Math.max(0, reach * reach - dx * dx - dz * dz));
        terrainDrop = Math.max(terrainDrop, (hip.y - q.ankle.y - maxY) / s - w.correction);
      }
      const band = q.down ? boot.pitch < 0 ? 'heel' : 'forefoot' : 'swing';
      if (band !== q.band && q.wasDown !== null && runBlend === 1) {
        if (band === 'swing') w.events.push(this.footEvent(e, 'toeOff', q.side, q.lastTread, 0.35));
        else w.events.push(this.footEvent(e, band, q.side, boot.treadWorld, band === 'heel' ? 0.7 : 1));
      }
      q.band = band;
      q.lastTread = boot.treadWorld;
      this.footChannels(e, p, q.side, q.ankle);
      p['f' + q.side + 'a'] = wrapAngle(e.yaw - boot.yaw);
      p['t' + q.side] = boot.pitch;
    }
    w.correction = damp(w.correction, -clamp(terrainDrop, 0, 0.06), 24, w.dt);
    // the legs passing (the swing foot by the stance ankle, twice a stride): the hem's swish
    const cyc = veeCycle(ph + 0.245) * 2, was = w.passAt ?? cyc;
    if (Math.floor(cyc) !== Math.floor(was) && w.dt > 0) w.events.push({ type: 'pass', side: cyc < 1 ? 'R' : 'L', tick: Math.round(e.time * 120), load: 1 });
    w.passAt = cyc;
    const m = e.vm, carry = !(m.tr && m.tr.how === 'flip') && !e.anim.overlay; // (under a draw or a sheathe too: its paths start and end on the carry, VeeMove.coax)
    if (carry) this.walkCarry(e, p, m, _veeTorso);
    // the elbows' authored poles, eased so a transition (its arms on the rig's own pole) never snaps them
    const kP = 1 - Math.exp(-14 * (w.dt || 0)), want = carry ? this.carryPoles(e) : null;
    for (const [k, def] of [['poleR', [0.55, -1, -0.35]], ['poleL', [-0.55, -1, -0.35]]]) {
      const goal = want ? want[k] : def, cur = w[k] || (w[k] = def.slice()); // (from the rig's own pole: where the elbow was)
      for (let i = 0; i < 3; i++) cur[i] += (goal[i] - cur[i]) * kP;
      v[k] = cur;
    }
    this.keepVee(e, p, v, false);
  },
  // Beat 1 (2026-12-01; the user on walk_05x: "I don't like her second hand moving freely around ... Maybe she holds on to her
  // sheath?"): the left hand rests on the saya below its mouth. Sheathed, the right rests on the tsuka low at her belt, the elbow out by
  // her waist (2026-12-02, the user: "I didn't say take her right arm off sheath ... the arm angle where her hand actually rests": the arm
  // had reached nearly straight across her to a hilt 18 cm left of her middle, the elbow in front of her, the forearm under her chest); drawn (R), the blade is carried low and
  // forward, the point some 24° under level, the left hand steadying the empty saya. Each breathes a little with the stride and the chest's
  // counter-turn (the hand ~1 cm, the blade ~1.5°).
  walkCarry(e, p, m, J) {
    const w = m.walk; if (!w) return;
    const s = e.scale || 1, ph = w.phase, lag = TAU * (ph - 0.08), c = Math.cos(lag), sn = Math.sin(lag), b2 = Math.sin(2 * TAU * ph - 0.6);
    // (into the walk the hands come to their rest over a quarter second, on the animator's own blend: never a jump to the hilt)
    const u = m.walkCarryU = clamp01((w.age || 0) / 0.28), k = Ease.inOutSine(u);
    m.hiltFwd = 0; p.grip = lerp(p.grip || 0, 0, k); p.eR = lerp(p.eR || 0, 0, k); p.eL = lerp(p.eL || 0, 0, k);
    if (e.vGrip === VG.SHEATH) {
      this.sayaHand(e, p, J, k, 0.05);
      // the right hand riding the tsuka, carried on the hips' sway
      this.hiltHand(e, p, J, _vmA);
      _vmA.addScaledVector(J.cF, 0.006 * c * s).addScaledVector(J.cRt, 0.005 * sn * s); _vmA.y += 0.004 * b2 * s;
      this.handChannels(e, p, J, 'R', _vmA, k);
      return;
    }
    // drawn: the left hand on the empty saya's mouth
    this.sayaHand(e, p, J, k, 0.03);
    const turn = (a, b) => a + wrapAngle(b - a) * k;
    if (e.vGrip === VG.FWD) {
      // the sword hand low by her right hip, a little ahead; the blade forward and down, cutting edge down-out, gliding on the stride
      p.rR = lerp(p.rR, 0.33 + 0.005 * c, k); p.aR = turn(p.aR, d2r(31) + d2r(1.2) * c); p.yR = lerp(p.yR, -0.53 + 0.006 * b2, k);
      p.bY = turn(p.bY, d2r(6) + d2r(1.5) * c); p.bP = lerp(p.bP, d2r(-24) + d2r(1.4) * sn, k); p.bR = turn(p.bR, d2r(-15));
    } else {
      this.mixPose(p, VA.rev, k); p.aR += d2r(2) * c * k; p.yR += 0.005 * b2 * k;
    }
  },
  // the elbows for walkCarry ([right, up, forward], the chest's frame): out and down, never back into the waist
  carryPoles(e) {
    if (e.vGrip === VG.SHEATH) return _VEE_POLES.sheath;
    return e.vGrip === VG.FWD ? _VEE_POLES.fwd : _VEE_POLES.rev;
  },
  footChannels(e, p, side, foot) {
    const dx = foot.x - e.x, dz = foot.z - e.z, s = e.scale || 1;
    p['f' + side + 'x'] = (-Math.cos(e.yaw) * dx + Math.sin(e.yaw) * dz) / s;
    p['f' + side + 'y'] = (foot.y - e.y) / s;
    p['f' + side + 'z'] = (Math.sin(e.yaw) * dx + Math.cos(e.yaw) * dz) / s;
  },
  // past a run, the grit each strike throws back off the boot, more and flatter with her speed (the push's own dust: movement.js runTread)
  // (2026-12-07, option B, ground only: almost nothing at a jog, a low fan of dust and grit thrown back from each strike at a sprint, an
  // occasional chip and white heel spark; the sprint charge's strikes scar the floor longer with the charge, its jet flatter and thicker, and
  // at full each strike cracks the slab a little; the ultra sprint tears grit and dust up with its speed and leaves a dotted line of scuffs
  // that fade in ~1.5 s. Born at the strike, thrown back along her path, settling and gone)
  scuff(e, events, speed) {
    if (speed > 6) this.strikeFx(e, events, speed);
    const k = sstep(8.6, 30, speed); if (speed < 8.6) return;
    // (the rush, VEE_PISTON: the strike drives the ground back, a low flat jet of grit off the boot and the camera given a small jolt down;
    // motion effects 0 keeps only the plain dust, the shake setting scales the jolt (render.js Cam.kick))
    const ux = -e.vx / speed, uz = -e.vz / speed, hi = e.vm?.run?.hiK || 0, jet = (Settings.get('motionFx') || 0) * sstep(0.5, 1, hi), top = sstep(18, 30, speed);
    for (const { type, worldPos: at } of events) {
      if (type !== 'forefoot') continue;
      if (!(jet > 0)) continue;
      if (e === Player) Cam.kickDir(0, -1, 0, (0.05 + 0.07 * top) * jet);
    }
  },
  // a heel's scar born white-hot: a line of light along it (from at, dir * L: where the floor's mark lies whatever its anchor) cooling to the pale scuff
  // a heel's scar drawn as it drags (2026-12-07, Neon: the whole stop scar popped in at the bite): each frame the piece from where it last
  // drew to the heel now, a white-hot line that cools behind the heel (pale in ~0.3 s) and the floor's own pale mark laid in the same piece
  scarDrag(s, tip, W, E, I, end = false) {
    const q = s.scarAt; if (!q) { if (!end) s.scarAt = { x: tip.x, y: tip.y, z: tip.z }; return; }
    const dx = tip.x - q.x, dz = tip.z - q.z, l = Math.hypot(dx, dz); if (l < (end ? 0.01 : 0.04)) return;
    const o = { color: '#ffffff', width: Math.max(0.016, W), life: 0.22 + 0.12 * clamp01(I), cold: true, instant: true }; if (s.scarO) Object.assign(o, s.scarO); // (scarO: the sprint stop's timeline, SHEETS.brake 'scar')
    let bx = q.x, bz = q.z; if (s.scarO) { o.width = Math.max(0.01, W * 0.5); const e = Math.min(0.16 * l, 0.06); bx -= dx / l * e; bz -= dz / l * e; } // (the stop's: half as thick, each piece reaching back over the last's soft end, one ribbon)
    const h = FX.slashLine(bx, tip.y + 0.02, bz, tip.x, tip.y + 0.02, tip.z, o); h.glow = 1.1 + 0.5 * clamp01(I); if (s.scarL) s.scarL.push(h); // (Player's brake: held and cooled from its oldest end, SHEETS.brake 'scar')
    if (typeof Impact !== 'undefined') Impact.hit(E, 'line', [q.x + dx / 2, tip.y, q.z + dz / 2], [dx / l, 0, dz / l], { W, L: l / 2 + W, dust: false, cold: true }); // (a line's L is its half-length, about its centre; +W: each piece overlaps the last, one line, not a dotted one)
    q.x = tip.x; q.y = tip.y; q.z = tip.z; if (end) s.scarAt = null;
  },
  hotScar(at, dir, L, W, I = 1) {
    const l = FX.slashLine(at[0], at[1] + 0.02, at[2], at[0] + dir[0] * L, at[1] + 0.02, at[2] + dir[2] * L, { color: '#ffffff', width: Math.max(0.018, W * 1.2), life: 0.3 + 0.2 * clamp01(I) }); l.glow = 1.6 + 0.8 * clamp01(I); return l;
  },
  // Beat 1 foley, off the same signal (js/deep-vee.js): the stiletto's heel click, a softer forefoot, the hem's swish as the legs pass,
  // the saya settling as a walk starts or a draw ends. The old wet-roof footstep stays off while the walk owns contact (movement.js).
  walkFoley(e, events, sig) {
    if (!events.length) return;
    const f = e._veeFoley || (e._veeFoley = { heel: 0, forefoot: 0, strike: 0, pass: 0, settle: 0, played: 0 });
    const quiet = e.time - (e.atkEndAt ?? -9) <= 0.25 || (e.state !== 'free' && e.state !== 'launch');
    const hem = sig ? Math.hypot(sig.hemVel[0], sig.hemVel[2]) : 0, speed = sig ? sig.speed : 0;
    const run = e.vm?.run, fast = sig && sig.gait === 'run' && (e.sprint || e.rush || speed > 8.6); // (Beat 3: the sprint's and the rush's strike)
    for (const ev of events) {
      const pan = ev.side === 'R' ? 0.08 : ev.side === 'L' ? -0.08 : 0;
      let name = null, k = 1;
      if (ev.type === 'heel') { name = 'stepHeel'; k = clamp(0.75 + 0.15 * speed, 0.6, 1.1); }
      else if (ev.type === 'strike') { name = 'stepHeel'; k = ev.load; }
      else if (ev.type === 'forefoot') { name = 'stepFore'; k = clamp(0.7 + 0.15 * speed, 0.6, 1); }
      else if (ev.type === 'pass') { name = 'stepCloth'; k = clamp(hem / 2.2, 0.25, 1); }
      else if (ev.type === 'settle') { name = 'sheathSettle'; k = clamp(ev.load || 0.5, 0.2, 1); }
      if (!name || !Number.isFinite(k)) continue;
      if (sig.gait === 'run') {
        name = ev.type === 'pass' ? 'stepClothRun' : 'stepHeelRun';
        k = ev.type === 'pass' ? ev.load : clamp(speed / MV.RUN, 0.55, 1.1);
        if (fast && ev.type !== 'pass') { name = 'stepHeelSprint'; k = clamp(0.88 + (run?.spK || 0) * 0.14 + (run?.hiK || 0) * 0.18, 0.85, 1.25); }
      }
      f[ev.type]++;
      if (quiet && ev.type !== 'settle') continue;
      f[name] = (f[name] || 0) + 1;
      f.played++; Sound.say(name, { pan, k, sp: Math.hypot(e.vx, e.vz) });
    }
  },
  // the wife's dance: "Hips and shoulders move parallel to one another. Legs stay facing forward and barely sway with the hips. Head slightly
  // extruded forward, while chin moves closer to chest. Making neck appear shorter." The arms bent, hands up by her shoulders; the shoulders
  // up in turn; the torso rocking side to side as one block (the opposite of her contrapposto: that's why it reads silly)
  dance(P, p, w, t) {
    if (w <= 0) return;
    const ph = t * TAU * 1.7, s = Math.sin(ph), s2 = Math.abs(Math.sin(ph));
    this.mixPose(p, { hy: -0.04 + 0.012 * s2, hx: 0.05 * s, roll: d2r(14) * s, pR: d2r(13) * s, yaw: 0, cYaw: d2r(12) * s, lean: d2r(2), hdP: d2r(26), hdY: 0,
      rR: 0.23, aR: d2r(44), yR: -0.08 + 0.025 * s, rL: 0.21, aL: -d2r(48), yL: -0.04 - 0.025 * s, eR: d2r(10), eL: -d2r(10), grip: 0,
      sR: 0.035 * Math.max(0, s), sL: 0.035 * Math.max(0, -s), fRx: 0.12, fRz: 0.05, fLx: -0.12, fLz: -0.05, fRy: 0.025 * Math.max(0, s), fLy: 0.025 * Math.max(0, -s), tR: 0.18 * Math.max(0, s), tL: 0.18 * Math.max(0, -s), fRa: d2r(8), fLa: -d2r(8) }, w);
  },

  // The walk is loose; the run draws a clean diagonal; speed lowers that same line without folding the waist.
  // Hands describe the action: relaxed at a walk, sword trailing at speed, the free hand reaching into the rush.
  loco(P, p, m, v, t) {
    // HQ-2026-11-02-001: the play-camera comparison favors the approved skim; keep the redesigned ordinary run.
    const fp = m.fp || 0; if (fp > 0.999) return this.firstPass(P, p, m, v);
    let Q = null; if (fp > 0.001) { Q = m.fpT || (m.fpT = {}); copyPose(p, Q); }
    this.locoRun(P, p, m, v, t);
    if (Q) { const hf = m.hiltFwd, face = P.faceSpine; this.firstPass(P, Q, m, v); this.mixPose(p, Q, fp); m.hiltFwd = lerp(hf, m.hiltFwd, fp); P.faceSpine = lerp(face, P.faceSpine, fp); }
  },
  locoRun(P, p, m, v, t) {
    const run = sstep(1.8, 7.2, v), fast = sstep(7.2, 17, v), rush = sstep(13, 17, v), sw = Math.cos(P.runPhase || 0);
    const turn = P.anim.proc === mvRun ? 0 : clamp(-(P.turn || 0) * 0.035, -0.18, 0.18), breath = Math.sin(m.breath);
    // the gait's own rise and fall kept through the redesigned line (FB-1218, 2026-11-04: "a bit too stable, feels weird, the little bit of
    // bobbing around she used to do looked nice"): the stride's height about its running mean rides on the line's hips (the redesign set them
    // flat with a 1.6 cm sine: walk and run 5.0 and 6.2 cm before it, dev/scenarios/vee-bob.js)
    const hy0 = p.hy; m.hyAv = m.hyAv === undefined || Math.abs(hy0 - m.hyAv) > 0.25 ? hy0 : m.hyAv + (hy0 - m.hyAv) * 0.012;
    p.hy = lerp(-0.035, -0.09, run) - 0.13 * fast + (hy0 - m.hyAv) * (1 - 0.5 * fast);
    p.hz = 0.025 + 0.055 * run; p.lean = d2r(lerp(5, 40, run) + 22 * fast); p.cLean = -0.025;
    p.cYaw = -p.yaw * lerp(0.5, 0.92, run); p.roll *= lerp(0.65, 0.3, run); p.roll += turn;
    p.hdP = -Math.min(d2r(19), p.lean * 0.38); p.hdY = -p.cYaw * 0.12; P.faceSpine = run;
    p.fRx = lerp(0.085, 0.09, fast); p.fLx = -p.fRx; p.fRy *= 1 - 0.32 * fast; p.fLy *= 1 - 0.32 * fast; p.sR = p.sL = breath * 0.003;
    m.hiltFwd = P.vGrip === VG.SHEATH ? run : 0;
    if (P.vGrip === VG.SHEATH) {
      this.hip(P, p, _vmA, _vmB);
      this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, 1); this.elbowTo(P, p, 'L', VE_PIN, 1);
      this.mixPose(p, { rR: 0.16, aR: d2r(92 + 18 * sw), yR: -0.56 + 0.015 * sw, eR: -0.12, grip: 0 }, 1);
      this.handTo(P, p, 'R', _vmA.x - _vmB.x * 0.1, _vmA.y - _vmB.y * 0.1, _vmA.z - _vmB.z * 0.1, run);
      this.elbowTo(P, p, 'R', [1, -0.3, 0.25], run);
    } else {
      this.mixPose(p, P.vGrip === VG.FWD ? VA.fwd : VA.rev, 1);
      this.mixPose(p, { rR: lerp(0.5, 0.53, fast), aR: d2r(148 + 6 * fast), yR: lerp(-0.22, -0.19, fast), eR: d2r(12),
        rL: lerp(0.26, 0.36, rush), aL: d2r(lerp(-38, -22, rush)), yL: lerp(-0.26, -0.29, rush), eL: -d2r(12), grip: 0 }, run);
      if (run < 1) { p.aR += d2r(5) * sw * (1 - run); p.yR += 0.008 * sw * (1 - run); this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.05, _vmA.y + 0.03, _vmA.z + _vmB.z * 0.05, 1 - run); }
      // The blade follows the forearm at speed; its reverse grip and forward grip share a believable wrist.
      const J = P.J; if (J && run > 0) { _vmA.subVectors(J.haR, J.elR).normalize(); const by = Math.atan2(_vmA.dot(J.cRt), _vmA.dot(J.cF)), bp = Math.asin(clamp(_vmA.y, -1, 1)); p.bY += wrapAngle(by - p.bY) * run; p.bP = lerp(p.bP, bp, run); }
    }
  },

  firstPass(P, p, m, v) {
    const run = sstep(3.5, 7, v), fast = sstep(7.2, 16, v), rush = P.rush ? sstep(MV.SPRINT, MV.SPRINT + 5, v) : 0;
    p.lean += fast * d2r(14) + rush * d2r(6);
    const back = Math.max(fast, rush), two = m.twoH && P.vGrip === VG.FWD;
    m.hiltFwd = P.vGrip === VG.SHEATH ? run : 0;
    if (P.vGrip === VG.SHEATH) {
      this.hip(P, p, _vmA, _vmB);
      this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.06, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.06, 1); this.elbowTo(P, p, 'L', VE_PIN, 1);
      const hx = _vmA.x - _vmB.x * 0.1, hy = _vmA.y - _vmB.y * 0.1, hz = _vmA.z - _vmB.z * 0.1; // (the hilt on its axis, near the guard: 19636e9)
      this.mixPose(p, V_SPRINT.loose, 1 - run);
      if (run > 0) { this.handTo(P, p, 'R', hx, hy, hz, run); this.elbowTo(P, p, 'R', V_SPRINT.elbow, run); }
      p.grip = 0;
    } else {
      this.mixPose(p, two ? VA.two : P.vGrip === VG.FWD ? VA.fwd : VA.rev, 1); if (two) p.grip = 1 - run;
      if (!two) { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'L', _vmA.x + _vmB.x * 0.05, _vmA.y + 0.02, _vmA.z + _vmB.z * 0.05, 1 - run); this.elbowTo(P, p, 'L', VE_PIN, 1 - run); }
      if (run > 0) this.mixPose(p, V_SPRINT.free, run * (1 - back)); // (the free arm where its pump was centred)
      if (P.vGrip === VG.REV) { p.bP = lerp(p.bP, d2r(lerp(68, 22, back)), back); p.bY += wrapAngle(d2r(168) - p.bY) * back; }
    }
    if (back > 0) this.skim(P, p, m, v, back);
    // the neck (FB-1018, 2026-10-19: "breaking her neck"; dev/scenarios/vee-gate.js): its head tipped back 45 to 50° here; the line's rule
    // instead, the head on the spine and raised at most 23° to look down the road
    p.hdP = Math.max(p.hdP, -Math.min(d2r(23), p.lean * 0.55)); P.faceSpine = 1;
    // the blade from the hand (19636e9, FB-1004): the hilt in the fist, the blade on the forearm's line
    const J = P.J; if (J && J.elR && P.vGrip === VG.REV) {
      _vmA.subVectors(J.haR, J.elR).normalize(); const bY = Math.atan2(_vmA.dot(J.cRt), _vmA.dot(J.cF)), bP = Math.asin(clamp(_vmA.y, -1, 1));
      p.bY += wrapAngle(bY - p.bY) * back; p.bP = lerp(p.bP, bP, back);
    }
  },
  // the skim (5f61609's "the sprint": skim): low and fast, short quick steps, the reversed blade trailing as a rudder, its tip scraping sparks
  // off the roof. Legs from the gait's own feet, rescaled
  skim(P, p, m, v, w) {
    const ph = P.runPhase || 0, g = Object.assign(m.skimG || (m.skimG = {}), gaitAt(v)); g.A *= 0.85; g.lift *= 0.45;
    const R = footAt(ph, g), L = footAt(ph + Math.PI, g);
    const sheath = P.vGrip === VG.SHEATH, q = sheath ? (m.skimS || (m.skimS = {})) : (m.skimD || (m.skimD = {}));
    q.fRz = R[0]; q.fRy = R[1]; q.fLz = L[0]; q.fLy = L[1]; q.tR = clamp(-R[0] * 1.4, -0.25, 0.75); q.tL = clamp(-L[0] * 1.4, -0.25, 0.75);
    q.hy = -0.24; q.lean = d2r(26); q.hdP = -d2r(18); q.grip = 0;
    if (!sheath) Object.assign(q, V_SPRINT.drawn);
    this.mixPose(p, q, w);
    if (P.vGrip !== VG.SHEATH && P.J && w > 0.6 && Settings.get('motionFx') > 0) { const tp = P.J.tip, gy = World.groundAt(tp.x, tp.z, tp.y + 0.3); if (tp.y - gy < 0.15 && crand(0, 1) < 0.6) FX.spark(tp.x, gy + 0.02, tp.z, -P.vx * crand(0.2, 0.5), crand(1, 3), -P.vz * crand(0.2, 0.5), { color: COL.gold, life: crand(0.12, 0.3) }); }
  },

  // Traversal belongs to the same diagonal family; the grapple's anchor hand remains the solver's.
  traverse(P, p, m, v, t) {
    if (P.state === 'wallrun') {
      const roll = p.roll, hx = p.hx; this.locoRun(P, p, m, v, t); p.roll = roll; p.hx = hx;
      p.lean = Math.min(p.lean + d2r(5), d2r(58)); p.hdP = -d2r(17); P.faceSpine = 1;
    } else if (P.state === 'grapple') {
      const k = sstep(3, 18, v), sw = Math.sin(t * 2);
      p.hy = 0; p.lean = -d2r(8 + 9 * k); p.cLean = -0.035; p.roll = d2r(5) * sw; p.hdP = -d2r(10);
      p.fRx = 0.1; p.fLx = -0.1; p.fRz = 0.2 + 0.12 * k; p.fLz = -0.28; p.fRy = 0.28 + 0.1 * k; p.fLy = 0.12; p.tR = 0.2; p.tL = 0.75;
      p.rR = 0.4; p.aR = d2r(128); p.yR = -0.28; p.eR = d2r(12); p.grip = 0; p.bY = d2r(164); p.bP = -d2r(24);
    } else {
      const sw = Math.sin(P.climbPhase || 0); p.hx = sw * 0.035; p.yaw = sw * 0.08; p.cYaw = -p.yaw * 0.6; p.roll = -sw * 0.04;
      p.fRx = 0.18; p.fLx = -0.18; p.kR = d2r(16); p.kL = -d2r(16); p.hdP = -d2r(10); p.eR = d2r(20); p.eL = -d2r(20);
    }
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
      hz: -0.06, hx: -0.025, pR: d2r(6), lean: -d2r(8) - k * d2r(14) - downhill * d2r(10) + endk * d2r(12), roll: -d2r(6) + m.bank, yaw: -d2r(18), cYaw: d2r(12),
      hdP: d2r(16) + k * d2r(6), hdY: 0,
      fRx: 0.12, fRz: 0.72 + 0.04 * k, fRy: 0.035, tR: -0.3, kR: d2r(5),
      fLx: -0.2, fLz: -0.27, fLy: 0.04, tL: 0.85, kL: d2r(-18),
      // the free arm out and back for balance, the fingertips down toward the roof
      rL: 0.36, aL: -d2r(116), yL: -0.48, eL: d2r(16), grip: 0,
    };
    this.mixPose(p, q, drop);
    // the blade: forward or reversed, trailing low behind her, its tip on the roof; sheathed, her right hand pins the hilt at her hip
    if (P.vGrip === VG.SHEATH) { this.hip(P, p, _vmA, _vmB); this.handTo(P, p, 'R', _vmA.x - _vmB.x * 0.12, _vmA.y + 0.03, _vmA.z - _vmB.z * 0.12, drop); }
    else {
      const len = (P.build.blade || 1) * (p.bK ?? 1), hy = P.J ? P.J.haR.y - World.groundAt(P.J.haR.x, P.J.haR.z, P.J.haR.y) : 0.4; // the tip on the roof, never through it
      this.mixPose(p, { rR: 0.38, aR: d2r(108), yR: -0.48, bY: d2r(152), bP: -Math.asin(clamp((hy - 0.025) / len, 0, 0.95)), bR: P.vGrip === VG.REV ? d2r(90) : 0, eR: d2r(20) }, drop);
    }
    // the tip on the roof: sparks off the steel, a hot scrape line behind it (its own sound: Sound.say('bladeDrag'), when it exists)
    // her real speed over the ground (not her velocity: blocked, it can read 4.5 m/s while she stands still: the drag then screeched for ever)
    const real = dt > 0 && m.slX !== undefined ? Math.hypot(P.x - m.slX, P.z - m.slZ) / dt : 0; m.slX = P.x; m.slZ = P.z;
    if (P.vGrip !== VG.SHEATH && P.J && v > 3 && real > 3 && Settings.get('motionFx') > 0) {
      const tp = P.J.tip, gy = World.groundAt(tp.x, tp.z, tp.y + 0.3);
      if (tp.y - gy < 0.12) {
        m.sparkT -= dt;
        m.dragSnd = (m.dragSnd || 0) - dt; if (m.dragSnd <= 0) { m.dragSnd = 0.1; Sound.say('bladeDrag', { v }); } // (its own sound, the sound session's: FB-508)
        if (m.sparkT <= 0) { m.sparkT = 0.03; FX.spark(tp.x, gy + 0.02, tp.z, -P.vx * crand(0.3, 0.6) + crand(-1, 1), crand(1, 3.5), -P.vz * crand(0.3, 0.6) + crand(-1, 1), { cold: true, color: COL.gold, life: crand(0.15, 0.35) }); }
        if (m.tipPt && v > 3) FX.slashLine(m.tipPt[0], gy + 0.025, m.tipPt[1], tp.x, gy + 0.025, tp.z, { cold: true, color: '#ffffff', width: 0.02, life: 0.35 });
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
  // a stop at the jog (no brake of its own under ~7.2 m/s, ctxK: the stride and the stand take her): the scuff, a short scar, two dust shapes
  jogStop(e, D, v) { const J = e.J; let t = null; for (const k of ['R', 'L']) { const w = J['boot' + k]?.treadWorld; if (w && (!t || w.y < t.y)) t = w; } if (!t) return;
    this.cue(e, 'jstop', 'release', { x: t.x, y: World.groundAt(t.x, t.z, e.y + 0.3), z: t.z, D, k: clamp01((v - 4.5) / 2.7), fc: true }); },
});
