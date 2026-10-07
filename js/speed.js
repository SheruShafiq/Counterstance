// ─── Counterstance · Vee's speed hits, a prototype (CS-224) ──────────────────────────────────────────────────────────────
// The user, 2026-10-07: "if she comes with high speed into enemies, it's just a sorry little spin attack, her momentum doesn't give
// her power ... the faster you come into enemies the more it delivers". Why it was sad: the ground spin braked at 55 m/s² (she
// stopped 0.36 s into a 0.46 s spin), every cut's damage and push were flat, whatever her speed. Their pick, the same day: "a heavy
// slash through on ground and Levi ackerman spinnning beyblade ... if you are coming from the air"; damage with no ceiling ("I don't
// think players will achieve ridiclous speeds easily"); the hit-stop toned down "to retain speed". Behind Try options → Vee → Speed
// hits (off by default, rule 15). Everything reads her speed at the moment of contact:
//   THE SLASH-THROUGH (on the ground, attack out of a sprint, the rush or a dash): the draw-cut, ridden at full speed through them.
//     She never brakes; each body costs her a little (a bowling ball through pins). Two tiers you can see and hear (2026-10-07, recalibrated: at 18 and 28 m/s a full sprint, 10.5, looked the same as before, "I sprinted full speed into enemies, and it looks about the same"):
//     from a sprint (BREAK, 10 m/s) it goes through guards and the bodies fly into the others; from a full rush (FLASH, 20 m/s) she's past them before they know: they stand frozen, the cut lines appear a beat late, and they all go at once.
//   THE BEYBLADE (in the air at speed: a running double jump, the grapple, the rush's jump, a fall): the spin cut that never ends while
//     attack is held (FB-064, never built till now): turning faster the faster she goes, cutting everyone round her again and again,
//     the speed carried; on landing it carves on along the ground until she lets go or runs out of speed.
'use strict';

// (damage grows in a straight line with speed, no ceiling: THRU_DMG at a sprint (10.5 m/s, today's dash cut), BLADE_DMG at 12 m/s; BREAK/FLASH: the tiers; BOWL: the speed kept per body; BLEED: the slow loss
// while cutting through, m/s²; THRU_T: how long the slash-through cuts; BLADE_V: the air speed that makes a press the beyblade;
// REHIT: how soon the spin cuts the same one again; FLY: how long a thrown body knocks over whoever it meets)
const SPD = { BREAK: 10, FLASH: 20, BOWL: 0.9, BLEED: 3, THRU_T: 0.4, THRU_MIN: 15, THRU_DMG: 16, BLADE_V: 13.5, BLADE_DMG: 9, BLADE_MIN_T: 0.45, BLADE_MAX_T: 3, REHIT: 0.2, FLY: 0.7, FLASH_DELAY: 0.16 };
const _spdHit = new Set();

const Speed = {
  on() { return Variant.is('veeSpeed', 'on'); },
  hs(P) { return Math.hypot(P.vx, P.vz); },
  // the hit-stop, toned down with speed (the user: "we are gonna have to tone it down to retain speed"): full at a run, a quarter by FLASH
  stop(base, v) { return base * clamp(1 - (v - 8) / 26, 0.25, 1); },
  live(e) { return e && e.alive && e.state !== 'spawn'; },

  // ── what a press can become ──
  groundReady(P, canAct) {
    const v = this.hs(P), justDashed = canAct && P.time - (P.lastDashAt ?? -9) < 0.18;
    return P.onGround && (P.state === 'dash' || justDashed || ((canAct) && (P.rush || P.sprint) && v > MV.RUN + 1));
  },
  airReady(P) {
    if (P.onGround) return false;
    const ok = ['free', 'grapple', 'dash', 'launch'].includes(P.state) || (P.state === 'attack' && P.attack && AIR_STRING.includes(P.attack.key));
    return ok && Math.hypot(P.vx, P.vy, P.vz) >= SPD.BLADE_V;
  },

  // ── the slash-through ──
  startThrough(P) {
    const dash = P.state === 'dash' || P.time - (P.lastDashAt ?? -9) < 0.18;
    let v = this.hs(P); if (dash) v = Math.max(SPD.THRU_MIN, (P.preDashSpeed || 0) + 4); // a dash counts as the speed you dashed out of, plus its kick (a standing dash isn't a rush)
    v = Math.max(v, SPD.THRU_MIN);
    const mv = P.worldMove(Input.stick()); if (this.hs(P) > 1) P.yaw = Math.atan2(P.vx, P.vz); else if (Math.hypot(mv[0], mv[1]) > 0.2) P.yaw = Math.atan2(mv[0], mv[1]);
    P.stopSprint(); // (attacking spends the rush: GDD 1.3, SETTLED; asked again with this prototype)
    const tier = v >= SPD.FLASH ? 3 : v >= SPD.BREAK ? 2 : 1;
    P.state = 'through'; P.stateT = 0; P.attack = null; P.comboQueued = false;
    P.thru = { v, tier, hits: new Set(), ghostAt: -1 };
    P.vx = Math.sin(P.yaw) * v; P.vz = Math.cos(P.yaw) * v;
    P.anim.play(A.iaiRelease, 1.25); P.anim.clipT = (strikeT(A.iaiRelease) || 0.05) - 0.02; // the draw, at once
    P.tipPrev = [P.J.tip.x, P.J.tip.y, P.J.tip.z];
    Sound.say('throughCut', { tier }); P.gasPuff(0.8 + 0.3 * tier); P.squash(0.9);
    if (tier === 3) { Sound.sonicBoom(Math.min(1, 0.45 + (v - SPD.FLASH) / 40)); FX.screenFlash(0.08, '#ffffff'); Cam.addTrauma(0.25); FX.ring(P.x, P.y + 1, P.z, 0.5, 4, { color: '#ffffff', life: 0.22, thick: 0.05 }); }
    Cam.punchZoom(-0.04 - 0.015 * tier);
    FX.dust(P.x, P.y, P.z, 8 + 4 * tier, { dir: [-Math.sin(P.yaw), -Math.cos(P.yaw)], speed: 4 + tier * 2 });
  },
  stateThrough(P, dt) {
    const T = P.thru, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
    T.v = Math.max(0, T.v - SPD.BLEED * dt);
    if (P.onGround) { P.vx = fx * T.v; P.vz = fz * T.v; }
    if (P.stateT - T.ghostAt > 0.035) { T.ghostAt = P.stateT; FX.ghost(P, T.tier === 3 ? '#ffffff' : '#e8f6ff', 0.18 + 0.06 * T.tier, 0.14 + 0.04 * T.tier); }
    if (P.stateT <= SPD.THRU_T) this.throughScan(P, T, fx, fz);
    P.tipPrev = [P.J.tip.x, P.J.tip.y, P.J.tip.z];
    P.gravity(dt); P.move(dt);
    if (P.stateT > SPD.THRU_T) { P.state = 'free'; P.thru = null; } // out at whatever speed is left: the run takes it from there
  },
  throughScan(P, T, fx, fz) {
    for (const e of Enemies.list) {
      if (!this.live(e) || T.hits.has(e)) continue;
      const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz);
      if (d - e.r > 2.7 || e.y + e.h < P.y - 0.4 || e.y > P.y + 2.3) continue;
      if (d > e.r + 0.4 && (dx * fx + dz * fz) / d < Math.cos(d2r(80))) continue; // ahead and to the sides; once you're past them they're done
      T.hits.add(e);
      const v = T.v, tier = T.tier; // the tier is the speed she came in with (a promise kept through the crowd); the damage, the speed at contact
      if (tier < 2 && e.guards(P)) { P.onBlocked(e, ATTACKS.dashCut, null); T.v *= 0.3; continue; } // below BREAK a raised guard still meets it
      if (tier === 3) { this.flashMark(P, e, v, fx, fz); T.v *= SPD.BOWL; continue; }
      const side = (dx * fz - dz * fx) >= 0 ? 1 : -1, k = 4 + v * 0.55; // thrown along her line and out to the side she cut them to
      e.takeHit({ dmg: SPD.THRU_DMG * v / MV.SPRINT, dir: [dx, dz], power: 1.4 + 0.05 * v, kind: 'slash' }); // (through the guard, not a posture break: that would double it, a line of ronin dead at 20 m/s)
      if (e.alive) { e.vx = fx * k + fz * side * k * 0.35; e.vz = fz * k - fx * side * k * 0.35; if (tier >= 2 && !e.cfg.fly) { e.vy = Math.max(e.vy, 3 + v * 0.08); e.onGround = false; this.fly(P, e, 0); } }
      P.onHitEnemy(e, 1.4 + 0.04 * v, { stop: this.stop(0.06, v), cut: 2 }, null);
      if (tier >= 2) { const c = e.center; FX.impactLines(c[0], c[1], c[2], { n: 10, len: [0.8, 2.2], life: 0.14, r0: 0.3, color: '#ffffff' }); Cam.kickDir(fx, 0, fz, 0.6); }
      T.v *= SPD.BOWL;
    }
    Breakables.hitSector(P, 2.7, 80, 1.4 + 0.04 * T.v, null);
  },
  // FLASH: past them before they know. They stand where they were (frozen), a glint where the blade went through; a beat later every
  // one of them goes at once, the cut lines drawn late
  flashMark(P, e, v, fx, fz) {
    const F = P.flash || (P.flash = { list: [], at: 0 });
    F.list.push({ e, v, fx, fz, dmg: SPD.THRU_DMG * v / MV.SPRINT }); F.at = P.time + SPD.FLASH_DELAY + SPD.THRU_T - Math.min(P.stateT, SPD.THRU_T);
    for (const f of F.list) if (f.e.alive) f.e.freezeFor(F.at - P.time + 0.02);
    const c = e.center; FX.slashLine(c[0] - fz * 0.5, c[1] + 0.3, c[2] + fx * 0.5, c[0] + fz * 0.5, c[1] - 0.3, c[2] - fx * 0.5, { color: '#ffffff', width: 0.012, life: 0.1 });
    Sound.say('swordFlick', { pan: panOf(e.x, e.z) });
  },
  flashResolve(P) {
    const F = P.flash; if (!F || !F.list.length || P.time < F.at) return;
    const n = F.list.length; let cx = 0, cy = 0, cz = 0;
    for (const f of F.list) {
      const e = f.e; if (!e.alive) continue; const c = e.center; cx += c[0]; cy += c[1]; cz += c[2];
      const a = crand(-0.5, 0.5), L = 1.6, ux = -f.fz * Math.cos(a), uz = f.fx * Math.cos(a), uy = Math.sin(a);
      FX.slashLine(c[0] - ux * L, c[1] - uy * L, c[2] - uz * L, c[0] + ux * L, c[1] + uy * L, c[2] + uz * L, { color: '#ffffff', width: 0.07, life: 0.3 });
      FX.slashLine(c[0] - ux * L * 0.8, c[1] - uy * L * 0.8 - 0.05, c[2] - uz * L * 0.8, c[0] + ux * L * 0.8, c[1] + uy * L * 0.8 - 0.05, c[2] + uz * L * 0.8, { color: COL.red, width: 0.025, life: 0.35 });
      FX.burst(c[0], c[1], c[2], 18, { dir: [f.fx, 0.2, f.fz], spread: 0.8, speed: [5, 14], colors: ['#fff', COL.gold], life: [0.08, 0.3] });
      e.frozenT = 0;
      e.takeHit({ dmg: f.dmg, dir: [f.fx, f.fz], power: 2.4, kind: 'slash' });
      if (e.alive) { const k = 6 + f.v * 0.5; e.vx = f.fx * k; e.vz = f.fz * k; if (!e.cfg.fly) { e.vy = Math.max(e.vy, 5); e.onGround = false; this.fly(P, e, 0); } }
      e.sqAt = Time.real; e.shake(0.08, 0.08, !e.onGround);
    }
    if (n) { cx /= n; cy /= n; cz /= n; }
    Sound.say('flashCut', { n }); Time.freeze(0.04); Cam.addTrauma(0.3 + 0.06 * Math.min(n, 6)); Cam.snapKick(0, -0.5, 0.03);
    if (n) FX.impactFrame(cx, cy, cz, { dur: 0.06, mode: 'parry', color: '#ffffff', style: 'cut', ang: crand(-0.4, 0.4) });
    F.list.length = 0;
  },

  // ── the beyblade ──
  startBlade(P) {
    const sp = this.hs(P); if (sp > 1) P.yaw = Math.atan2(P.vx, P.vz);
    P.stopSprint();
    P.state = 'blade'; P.stateT = 0; P.attack = null; P.comboQueued = false;
    P.blade = { last: new Map(), turn: 0, turnSaid: 0, landed: false, spiralAt: -1, ghostAt: -1 };
    P.anim.play(A.wheel, 1.6);
    Sound.say('spinCut'); P.gasPuff(1.2); Cam.punchZoom(-0.04); FX.whip(1, 0, 0.3);
    FX.ring(P.x, P.y + 1, P.z, 0.4, 2.8, { color: '#e8f6ff', life: 0.3, thick: 0.05, ground: P.onGround });
  },
  stateBlade(P, dt, mv) {
    const B = P.blade, v3 = Math.hypot(P.vx, P.vy, P.vz), v = Math.max(this.hs(P), v3 * 0.8);
    const held = P.attackHeld || P.stateT < SPD.BLADE_MIN_T;
    if (!held || P.stateT > SPD.BLADE_MAX_T || (P.onGround && this.hs(P) < 6 && P.stateT > SPD.BLADE_MIN_T)) { this.endBlade(P); return; }
    // the turn: faster the faster she goes (2.2 turns a second standing, ~5 at 25 m/s)
    const w = TAU * (2.2 + v / 8); P.yaw += w * dt; B.turn += w * dt;
    if (B.turn - B.turnSaid > TAU) { B.turnSaid = B.turn; Sound.say('bladeTurn', { v }); }
    if (P.anim.clip === A.wheel && P.anim.clipT > 0.2) P.anim.clipT = 0.2; // held out at the cut's widest
    // carried: the air barely slows her and steers a little; on the ground it carves on, slowly giving
    if (P.onGround) {
      if (!B.landed) { B.landed = true; FX.ring(P.x, P.y + 0.05, P.z, 0.4, 3.4, { color: '#e8e0d8', life: 0.3, thick: 0.06, ground: true }); FX.dust(P.x, P.y, P.z, 14, { speed: 5 }); Sound.say('grappleLand'); }
      const s = this.hs(P), ns = Math.max(0, s - 7 * dt); if (s > 0) { P.vx *= ns / s; P.vz *= ns / s; }
      if (P.stateT % 0.05 < dt) FX.dust(P.x, P.y, P.z, 2, { speed: 3, size: [0.15, 0.35] });
    } else { const k = Math.exp(-0.35 * dt); P.vx *= k; P.vz *= k; }
    if (mv && Math.hypot(mv[0], mv[1]) > 0.2) { P.vx += mv[0] * 6 * dt; P.vz += mv[1] * 6 * dt; }
    P.gravity(dt, P.onGround ? 1 : 0.35);
    // the spiral it cuts through the air, and her ghosts
    if (P.stateT - B.spiralAt > 0.025) { B.spiralAt = P.stateT; const a = P.yaw, r = 1.6; FX.slashLine(P.x + Math.sin(a) * r * 0.4, P.y + 1.05, P.z + Math.cos(a) * r * 0.4, P.x + Math.sin(a) * r, P.y + 1.0, P.z + Math.cos(a) * r, { color: '#ffffff', width: 0.03, life: 0.16 }); }
    if (P.stateT - B.ghostAt > 0.05) { B.ghostAt = P.stateT; FX.ghost(P, '#e8f6ff', 0.2, 0.14); }
    this.bladeScan(P, B, v);
    P.tipPrev = [P.J.tip.x, P.J.tip.y, P.J.tip.z];
    P.move(dt);
  },
  bladeScan(P, B, v) {
    _spdHit.clear();
    for (const e of Enemies.list) {
      if (!this.live(e)) continue;
      const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz);
      if (d - e.r > 2.9 || e.y + e.h < P.y - 0.6 || e.y > P.y + 2.3) continue;
      if (P.time - (B.last.get(e) ?? -9) < SPD.REHIT) continue;
      B.last.set(e, P.time); _spdHit.add(e);
      // flung outward and along her line, harder the faster
      const L = d || 1, sx = Math.sin(P.yaw), sz = Math.cos(P.yaw), k = 2.5 + v * 0.4, hx = P.vx / (this.hs(P) || 1), hz = P.vz / (this.hs(P) || 1);
      e.takeHit({ dmg: SPD.BLADE_DMG * v / 12, dir: [dx, dz], power: 1 + 0.03 * v, kind: 'slash', light: true });
      if (e.alive) {
        e.vx = dx / L * k * 0.6 + hx * k * 0.5 + sz * k * 0.3; e.vz = dz / L * k * 0.6 + hz * k * 0.5 - sx * k * 0.3;
        if (!e.cfg.fly && v >= SPD.BREAK) { e.vy = Math.max(e.vy, 3); e.onGround = false; this.fly(P, e, 0); }
      }
      P.onHitEnemy(e, 1 + 0.03 * v, { stop: this.stop(0.03, v), cut: 3 }, null);
      const s = Math.hypot(P.vx, P.vz); if (s > 0) { P.vx *= 0.96; P.vz *= 0.96; } // each body takes a little of her speed
    }
    Breakables.hitSector(P, 2.9, 180, 1.2, null);
  },
  endBlade(P) {
    P.state = 'free'; P.blade = null;
    P.anim.play(A.wheel, 1.2); P.anim.clipT = 0.3; // out of it into the wheel's own recovery
  },

  // ── bodies in flight: whoever a thrown body meets goes down with it (one more along) (Clyde's fists' rule, CS-222) ──
  fly(P, e, gen) { const L = P.spdFly || (P.spdFly = []); if (!L.some((f) => f.e === e)) L.push({ e, t: SPD.FLY, gen, hit: new Set([e]) }); },
  flights(P, dt) {
    const L = P.spdFly; if (!L || !L.length) return;
    for (let i = L.length - 1; i >= 0; i--) {
      const f = L[i], e = f.e; f.t -= dt; const sp = Math.hypot(e.vx, e.vz);
      if (f.t <= 0 || !e.alive || sp < 4) { L.splice(i, 1); continue; }
      for (const o of Enemies.list) {
        if (f.hit.has(o) || !this.live(o) || Math.abs(o.y - e.y) > 1.4) continue;
        if (Math.hypot(o.x - e.x, o.z - e.z) > e.r + o.r + 0.25) continue;
        f.hit.add(o); const ux = e.vx / sp, uz = e.vz / sp;
        o.takeHit({ dmg: sp * 0.9, dir: [ux, uz], power: 2.2, kind: 'impact', breakGuard: true });
        if (o.alive) { o.vx = ux * sp * 0.7; o.vz = uz * sp * 0.7; if (!o.cfg.fly) { o.vy = Math.max(o.vy, 2.5); o.onGround = false; } if (f.gen < 1) this.fly(P, o, f.gen + 1); }
        e.vx *= 0.55; e.vz *= 0.55;
        const mx = (e.x + o.x) / 2, mz = (e.z + o.z) / 2; FX.dust(mx, o.y + 0.9, mz, 10, { dir: [ux, uz], speed: 5 }); FX.star(mx, o.y + 1.1, mz, 0.6, { color: '#ffe8c8', life: 0.07 });
        Sound.say('kickHit', { pan: panOf(mx, mz) }); Cam.addTrauma(0.1);
      }
    }
  },
  // every frame Vee is in play (her preUpdate): the late cuts land, the thrown bodies fly
  tick(P, dt) { this.flashResolve(P); this.flights(P, dt); },
};

// her own states (player.js runs a hero's states it doesn't know itself)
HEROES.vee.states = Object.assign(HEROES.vee.states || {}, { through: (P, dt) => Speed.stateThrough(P, dt), blade: (P, dt, mv) => Speed.stateBlade(P, dt, mv) });
HEROES.vee.preUpdate = (P, dt) => Speed.tick(P, dt);
