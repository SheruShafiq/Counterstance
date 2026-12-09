// ─── Counterstance · VeeMove's cue runner and seam-light primitives (from veemove.js, 2026-12-09): cue(), cueRun, cueTick, cueDraw and the
// seam light (seamOf, seamTick, seamFlash, seamJolt, seamDrain, seamLeg, seamSet, seamStreak), unchanged, still methods of VeeMove. Vee's own
// sheets stay with her moves (vee-air.js). Loads right after veemove.js. ───
'use strict';
Object.assign(VeeMove, {
  // Vee's Weight as light (2026-12-07; the cast law: white Weight circuit seams; the director: "work those in that make sense with the
  // lore"): e.seam, drawn by dress.js seamsAt (her trouser seams, hem to hips) and her suit's own lines past the hips. lvl: how bright;
  // fill: how far up her it has climbed (0 dark, 1 her hips, 1.3 her chest); pulse: a footfall's; flash: the Weight firing (a dash, a
  // launch); dump: the stored light run down into the floor. A sprint lights her legs low, each strike pulsing; the sprint charge climbs
  // her with the charge and breathes at full, draining in ~0.3 s if let go; the ultra sprint's by its speed; braking, it dims with the speed
  seamTick(e, dt, events, speed, running) {
    const S = e.seam || (e.seam = { lvl: 0, fill: 0, pulse: 0, flash: 0, flashT: 0, rise: 0, dump: 0 }), ground = e.onGround;
    const rc = e === Player ? clamp01(e.rushCharge || 0) : 0, sprint = running && ground ? sstep(8.6, 10.4, speed) : 0, ultra = ground && e.state !== 'dash' ? sstep(12, 15, speed) : 0;
    let lvlT = 0.58 * sprint, fillT = sprint > 0.05 ? 1 : 0;
    if (ultra > 0) { lvlT = Math.max(lvlT, lerp(0.58, 1, sstep(15, 30, speed)) * ultra); fillT = Math.max(fillT, 1 + 0.3 * sstep(13, 20, speed) * ultra); } // (past ~20 m/s up onto her suit's own lines: from the chase camera her legs are mostly hidden in the rush's stride)
    if (rc > 0.02) { fillT = Math.max(fillT, 1.3 * rc); lvlT = Math.max(lvlT, (0.35 + 0.65 * rc) * (rc >= 0.99 ? 0.86 + 0.14 * Math.sin(e.time * 4.5) : 1)); }
    // the charged jump's coil: the light climbs her from the boots with the charge; each Weight tier past full a step brighter
    const jt = e === Player && ground && e.jumpCharging && e.jumpCharging() ? Math.min(3, e.jumpTier || 0) : -1, jc = jt < 0 ? 0 : Math.max(clamp01(e.jumpCharge || 0), jt > 0 ? 1 : 0), cc = Math.max(rc, jc);
    if (jc > 0.02) { const k = this.chgK(jc); fillT = Math.max(fillT, 1.3 * k); lvlT = Math.max(lvlT, 0.06 + 0.94 * k + 0.17 * jt); } // (on the charge's curve, 2026-12-09: a faint glow at the boots on a short hold, today's at full)
    if (S.dump > 0) { S.dump -= dt; S.fill = Math.max(0, S.fill - dt * (S.dumpR || 13)); S.rise = 0; } // (the launch: all of it down her legs in ~0.1 s; the charged jump's ~0.08)
    else if (fillT > S.fill) { S.fill = cc > 0.02 && fillT <= 1.3 * cc + 1e-3 ? Math.max(S.fill, fillT) : Math.min(fillT, S.fill + dt * 5); S.rise = 1; }
    else { S.fill = Math.max(fillT, S.fill - dt * 4.3); S.rise = Math.max(0, S.rise - dt * 8); }
    S.lvl = damp(S.lvl, lvlT, lvlT > S.lvl ? 12 : 6, dt);
    if (S.cue) { if (e.time <= S.cue.until) { S.fill = S.cue.f; S.lvl = S.cue.l; } else S.cue = null; } // (held by a cue, frame by frame: seamSet)
    S.pulse *= Math.exp(-dt * 16);
    if (S.ov && !(e.time <= S.ov.until)) S.ov = null; // (one leg's own light, held by a cue: seamLeg)
    const own = e === Player && e.J && !(ultra > 0) && !(rc > 0) && sstep(8.6, 10.4, speed) > 0 && !(sstep(12, 22, speed) > 0); // (the plain sprint's strike: its packet climbs the striking leg alone, SHEETS.stride)
    if (S.lvl > 0.04 && !own) for (const v of events) if (v.type === 'forefoot') S.pulse = Math.max(S.pulse, 0.8 + 0.2 * rc + 0.2 * ultra);
    S.flashT -= dt; S.flash = S.flashT > 0 ? (S.flashUp ? 1 : 0.5) : S.flash * Math.exp(-dt * 20); S.flashUp = S.flashT > 0; // (a one-frame rise, then held, then gone)
  },
  // the Weight fired with no floor to take it (the double jump): her seams flash white for ~2 frames, nothing else (no streak in the air:
  // Neon, its pieces read as strands hanging in empty air)
  seamJolt(e) { this.seamFlash(e, 0.035); },
  seamFlash(e, hold = 0.045) { const S = e.seam || (e.seam = { lvl: 0, fill: 0, pulse: 0, flash: 0, flashT: 0, rise: 0, dump: 0 }); S.flashT = hold + 1 / 60; S.flash = Math.max(S.flash, 0.5); S.flashUp = false; },
  // the seams' light left behind as she snaps away (a dash): short white streaks from where her knees, shins and forearms were to where
  // they are, gone in ~0.1 s; their source the lit seams themselves
  seamStreak(P, m, on, k = 1) {
    const J = P.J; if (!on || !J || k <= 0.02) { m.seamPrev = null; return; }
    const pts = [J.knR, J.knL, J.ftR, J.ftL, J.elR, J.elL].map((a, i) => i < 4 ? [a.x, a.y + (i < 2 ? -0.1 : 0.12), a.z] : [a.x, a.y, a.z]); pts.push([lerp(J.elR.x, J.haR.x, 0.6), lerp(J.elR.y, J.haR.y, 0.6), lerp(J.elR.z, J.haR.z, 0.6)], [lerp(J.elL.x, J.haL.x, 0.6), lerp(J.elL.y, J.haL.y, 0.6), lerp(J.elL.z, J.haL.z, 0.6)]);
    const q = m.seamPrev; if (q) for (let i = 0; i < pts.length; i++) { const a = q[i], b = pts[i]; if (Math.hypot(b[0] - a[0], b[2] - a[2]) < 0.02) continue; const l = FX.slashLine(a[0], a[1], a[2], b[0], b[1], b[2], { color: '#ffffff', width: (i < 4 ? 0.016 : 0.012) * (0.45 + 0.55 * k), life: 0.1, instant: true }); l.glow = 2.2 * k; }
    m.seamPrev = pts;
  },

  // the dash (§5): one push off the back foot, then a glide a few centimetres up, no steps: the sprinter's drive (the three photos: one line
  // from the back toe to the head, the back leg straight, the front thigh level, the arms opposite, the back arm thrown high behind her: with
  // the sword in it the blade sweeps up behind her, the user's own sketch). The backstep: leaning back as she glides away.
  // the dash's push (2026-12-07, option B): grit and dust kicked hard back off the push foot, a short pale scuff where she pushed along the
  // dash's way (any way: a side or a back dash too), fading in ~1.5 s
  // ── the cue sheets (2026-12-07, the hub's slice 1: scratch/vee_moves/fx/d1/cues.txt, with Neon's steer; d0/research.txt found every move
  // firing all of its effects on one frame, then nothing through the compression, the peak or the recovery: "spawn or despawn"). A move's
  // effects are a sheet: each cue on a beat of the move (an anchor: contact, end, stage, full, tier, release), f frames after it, on the
  // game clock (held by a hit-stop with her body) or the real one (playing through it with the sound), once or every frame for dur frames.
  // cue() fires an anchor; cueTick runs each clock (game: VeeMove.update, first; real: Player.realUpdate); cueLog what fired, for the timelines
  cueLog: [],
  cue(P, move, at, ctx = {}) {
    if (P !== Player || !P.J) return; const S = this.SHEETS[move]; if (!S) return; const Q = P.vCues || (P.vCues = []);
    this.cueLog.push([move, '@' + at]);
    for (const c of S) if (c.at === at && (!c.when || c.when(ctx))) { const q = { c, move, ctx, t: -(c.f || 0) / 60, k: 0, rf: this.rf || 0 }; Q.push(q); if (!c.f && !c.draw) this.cueRun(P, q); }
    for (let i = Q.length - 1; i >= 0; i--) if (Q[i].done) Q.splice(i, 1);
  },
  cueRun(P, q) { q.lr = this.rf;
    if (q.k === 0) { this.cueLog.push([q.move, q.c.name]); if (this.cueLog.length > 600) this.cueLog.splice(0, 300); }
    const n = q.c.dur || 1; try { q.c.fn(P, q.ctx, n > 1 ? q.k / (n - 1) : 1, q.k); } catch (e) { q.done = true; throw e; } q.k++; if (q.k >= n) q.done = true;
  },
  // draw: a cue's first frame run where the frame is drawn (Player.render, the figure just posed), not where it fired: the double jump fires
  // in movement.js before the step's solve, a frame of her tuck behind the body seen (its disc was 0.3-0.9 m under her soles, its first
  // afterimage the pose before the kick: fix 2026-12-08). ctx.place, if given, puts the cue where she is drawn, once
  cueDraw(P) { const Q = P.vCues; if (!Q) return; for (const q of Q.slice()) if (!q.done && q.c.draw && q.k === 0) { if (q.ctx.place) q.ctx.place(P, q.ctx); this.cueRun(P, q); } },
  cueTick(P, dt, clock) {
    if (clock === 'real') this.rf = (this.rf || 0) + 1; // (rf: the drawn frame, Player.realUpdate once each)
    const Q = P.vCues; if (!Q || !Q.length || !(dt > 0)) return;
    for (const q of Q.slice()) { if (q.done || (q.c.clock || 'game') !== clock || (q.c.draw && q.k === 0)) continue;
      if (q.ctx.fc && clock === 'game') { if (q.lr === this.rf || (q.k === 0 && (this.rf || 0) - q.rf < (q.c.f || 0))) continue; this.cueRun(P, q); continue; } // (fc: in drawn frames from the one it fired on, one step a drawn frame, whichever of its two 120 Hz steps: the landing and the double jump fire in movement.js before this tick)
      if (q.k > 0) this.cueRun(P, q); else { q.t += dt; if (q.t >= -1e-6) this.cueRun(P, q); } }
    for (let i = Q.length - 1; i >= 0; i--) if (Q[i].done) Q.splice(i, 1);
  },
  // the seams drained from her hips down to her boots over ~8 frames (the dash's and the air dash's end, the charged release): the fill falls
  // from the top, the light dimming as it goes
  seamDrain(P, I = 0.85, frames = 8) { const S = P.seam || (P.seam = { lvl: 0, fill: 0, pulse: 0, flash: 0, flashT: 0, rise: 0, dump: 0 }); S.fill = Math.max(S.fill, 1); S.lvl = Math.max(S.lvl, I); S.flash = 0; S.flashT = 0; S.flashUp = false; S.dump = frames / 60; S.dumpR = S.fill * 60 / frames; },
  seamOf(P) { return P.seam || (P.seam = { lvl: 0, fill: 0, pulse: 0, flash: 0, flashT: 0, rise: 0, dump: 0 }); },
  // the seams held by a cue for this frame (and a beat past it, so a missed frame never drops them): fill how far up her, lvl how bright
  seamSet(P, f, l) { const S = this.seamOf(P); S.cue = { f, l, until: P.time + 2.5 / 60 }; S.dump = 0; },
  // one leg's seams lit on their own for this frame (k 0 her right, 1 her left, -1 both): up to f (0 the hem, 1 the hip), I bright, a packet at
  // its front (front 0..1); over whatever the shared fill draws (dress.js seamsAt)
  seamLeg(P, k, f, I, front = 0) { const S = this.seamOf(P); S.ov = { k, f, I, front, until: P.time + 2.5 / 60 }; },
});
