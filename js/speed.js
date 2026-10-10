// ─── Counterstance · Vee's speed hits: the Flash, a prototype (CS-224) ───────────────────────────────────────────────────
// The user, 2026-10-07: "if she comes with high speed into enemies, it's just a sorry little spin attack, her momentum doesn't give
// her power ... the faster you come into enemies the more it delivers". The first try (a slash ridden through them at her own speed,
// tiers at 10 and 20 m/s) was "not great ... the slash isn't nearly as cool as you'd want ... no amount of speed seems to make an
// impact really". Why: the impact lives in the victim (every hit ended in the same flinch), and riding the draw-cut at 10 m/s is
// just a cut that moves. Rebuilt on two references ("Okay go for it, rebuild it"):
//   Zenitsu's Thunderclap and Flash (Demon Slayer): no body in between, a streak; he arrives past them, back turned; the sheath
//     clicks, and then they fall.
//   Genji's Swift Strike (Overwatch): a dash through them, and it comes back at once if it did its job, so they chain.
// THE FLASH: on the ground at speed (a sprint, the rush, out of a dash), attack. She crosses REACH (5 m + 0.45 s × her speed: ~10 m
// from a sprint, ~14 from the rush) in DASH_T, a white streak, cutting everyone along the line, guard or not (it's too fast to
// see). She lands past them in zanshin and stops dead. Everyone she passed stands frozen; DELAY later the
// sheath clicks and every cut lands at once, each body thrown along her line and away from it by the speed (bodies.js: flung,
// skidding, splatted on walls; a blade's kill comes apart). Damage DMG at a sprint (16, her dash cut's; it was 24, "it does a bit too much damage", 2026-10-07), growing with speed, no ceiling ("Damage scaling
// with no cieling is also fine"). THE CHAIN: if it cut anyone, attack again from the landing until CHAIN after the click and she
// flashes at the next one (the stick picks; else the nearest she hasn't just cut), at the chain's speed, as long as each one cuts
// someone and she can pay. Each flash costs COST Weight; can't pay, the ordinary cut. A miss ends it. Behind Try options → Vee → Speed hits (off by default, rule 15). The air is as it was ("Air spin is already
// so good, the auto wheel into whatever enemy, feels INCREDIBLE, DON"T TOCUH IT").
'use strict';

// (JUST_W: the JUST window, metres inside the edge of her reach; JUST_K: how much harder a JUST flash cuts and throws;
// COST: the Weight each flash spends, chain links too (the user, 2026-10-07: "it feels too strong to be just given away for free" ...
// "lets make the weight cost for each flash, no cooldowns"): a chain of three is a level-1 Counter's price; REACH0 + REACH_K × speed: how far a flash goes; DASH_T: how long it takes; MIN_V: the least speed a flash counts (a standing dash
// isn't a rush); DMG: the cut at a sprint, × speed / sprint; WIDTH: how far either side of her line it cuts; DELAY: landing to the
// click; CHAIN: how long after the click the next press still chains; CONE/NEXT: how far round and how far off the next one may be;
// THROW0 + THROW_K × speed: how hard a body is thrown)
const SPD = { COST: 2, JUST_W: 2.5, JUST_K: 1.25, REACH0: 5, REACH_K: 0.45, DASH_T: 0.09, MIN_V: 12, DMG: 16, WIDTH: 1.3, DELAY: 0.24, CHAIN: 0.3, CONE: 75, NEXT: 24, THROW0: 5, THROW_K: 0.55 };

const Speed = {
  hs(P) { return Math.hypot(P.vx, P.vz); },
  live(e) { return e && e.alive && e.state !== 'spawn'; },
  chaining(P) { const F = P.flashC; return !!(F && F.hit && P.time <= F.until); },

  // ── what a press can become: a flash at speed, or the next in a chain ──
  groundReady(P, canAct) {
    if (!P.onGround) return false;
    const v = this.hs(P), dashed = !P.backstep && (P.state === 'dash' || (canAct && P.time - (P.lastDashAt ?? -9) < 0.18)); // (never out of the backstep: that's the dodge, 2026-10-07: "why does the back dash also trigger it??")
    // (the motion pass: only out of the charged sprint, never a plain sprint or a dash: 2026-10-10, the user: "the speed sheethed attack? It
    // triggers waay too often unintentionally"; a dash or a sprint's press is the impale, veemove.js)
    const only = VeeMove.on(P), want = (this.chaining(P) && (P.state === 'through' || canAct)) || (!only && dashed) || (canAct && (P.rush || (!only && P.sprint)) && v > MV.RUN + 1);
    if (!want || P.flashDraw) return false;
    if (this.chaining(P) && Combat.debt < SPD.COST) { this.broke(); P.flashC.until = 0; return false; } // can't pay: the chain ends here
    return true;
  },
  broke() { HUD.notes.push({ text: `FLASH · NEED ${SPD.COST} WEIGHT — PARRY TO EARN IT`, t: 0, color: '#aaa' }); Sound.rust(); },
  // a press at speed: in a chain, the next flash at once; otherwise the draw (the user, 2026-10-07: "Held like a draw sounds the coolest")
  press(P) { if (this.chaining(P)) this.startThrough(P); else this.startDraw(P); },

  // ── THE DRAW: held at speed, she runs on with the blade back in its scabbard and her hand on the hilt; a ring sits on whoever the
  // flash would go for and closes as she closes on them. Let go: the flash. Let go as the ring turns gold (they're at the edge of her
  // reach, the longest flash she can land: the window JUST_W metres deep, so the faster she runs the shorter it is) and it's JUST:
  // free, harder. Otherwise it costs COST, as a tap does. ──
  startDraw(P) {
    P.flashDraw = { t: 0, e: null, d: 0, reach: 0, just: false, w: 0 }; P.sheathed = true;
    Sound.say('sheath', { v: 'finisher' }); const h = P.J.haR; FX.star(h.x, h.y, h.z, 0.5, { color: '#e8f6ff', life: 0.15 });
  },
  drawTick(P, dt) {
    const D = P.flashDraw, v = this.hs(P);
    if (!P.onGround || !['free', 'dash'].includes(P.state) || (v < MV.RUN && D.t > 0.12)) return this.endDraw(P); // stopped, jumped, hit: the hand comes off the hilt
    D.t += dt; D.w = Math.min(1, D.w + dt / 0.08);
    const reach = SPD.REACH0 + SPD.REACH_K * Math.max(v, SPD.MIN_V), dx = v > 1 ? P.vx / v : Math.sin(P.yaw), dz = v > 1 ? P.vz / v : Math.cos(P.yaw);
    const e = this.pick(P, dx, dz, reach + 14, SPD.CONE, null); D.e = e; D.reach = reach;
    if (e) {
      const d = Math.hypot(e.x - P.x, e.z - P.z), early = d > reach + 0.3, late = d < reach - SPD.JUST_W; D.d = d; D.just = !early && !late;
      // the ring: wide while they're out of reach, closing on them as she closes; gold in the window; grey once she's too close
      const r = (early ? 1.3 + Math.min(5, (d - reach) * 0.45) : 1.3) * e.scale, col = D.just ? COL.gold : late ? '#8a8a96' : '#e8f6ff';
      FX.quad(T_GROUND_RING, e.x, e.y + 0.06, e.z, col, D.just ? 1 : 0.7, r, { thick: D.just ? 0.16 : 0.08 });
      if (D.just) { FX.quad(T_GROUND_RING, e.x, e.y + 0.06, e.z, '#ffffff', 0.5, r * (0.6 + 0.15 * Math.sin(P.time * 40)), { thick: 0.06 }); const h = P.J.haR; FX.quad(T_GLOW, h.x, h.y, h.z, COL.gold, 0.9, 0.5); } // and her hand on the hilt burns gold
      if (D.just && !D.wasJust) { Sound.say('swordFlick', { pan: e.pan }); FX.star(e.x, e.y + 1.1 * e.scale, e.z, 0.6, { color: COL.gold, life: 0.12 }); } // the moment: a glint and a tick
      D.wasJust = D.just;
    } else D.just = false;
    if (!Input.held('attack')) { // let go: the flash
      const just = D.just, tgt = D.e && D.d <= D.reach + 0.5 ? D.e : null; this.endDraw(P, true); // (the ring shows who's ahead; the flash only goes as far as its reach)
      if (!just && Combat.debt < SPD.COST) { this.broke(); return; }
      this.startThrough(P, { just, tgt });
    }
  },
  endDraw(P, drawn) { P.flashDraw = null; P.sheathed = false; if (!drawn) Sound.say('swordFlick'); },
  // the run with her hand on the hilt (laid over whatever the legs are doing): Zenitsu's arms (A.ZEN), leaning in
  pose(P, pose) {
    const D = P.flashDraw; if (!D) return; const w = D.w;
    for (const k of ['rR', 'aR', 'yR', 'bY', 'bP', 'rL', 'aL', 'yL', 'grip']) pose[k] += (A.ZEN[k] - pose[k]) * w;
    pose.lean += 12 * Math.PI / 180 * w; pose.hdP += 8 * Math.PI / 180 * w;
  },
  startThrough(P, o = {}) {
    const F = P.flashC, chain = this.chaining(P), just = !!o.just;
    if (P.thru && !P.thru.resolved && P.thru.landAt) this.resolve(P, P.thru); // pressed before the click: the last one's cuts land now
    let v;
    if (chain) v = F.v;
    else {
      const dash = P.state === 'dash' || P.time - (P.lastDashAt ?? -9) < 0.18;
      v = dash ? (P.preDashSpeed || 0) + 4 : this.hs(P); v = Math.max(v, SPD.MIN_V); // a dash counts as the speed you dashed out of, plus its kick
    }
    const reach = SPD.REACH0 + SPD.REACH_K * v;
    // the line: where you push (else where you're going), bent onto whoever's nearest it; in a chain, the next one
    const mv = P.worldMove(Input.stick()), push = Math.hypot(mv[0], mv[1]) > 0.3;
    let dx = push ? mv[0] : this.hs(P) > 1 ? P.vx : Math.sin(P.yaw), dz = push ? mv[1] : this.hs(P) > 1 ? P.vz : Math.cos(P.yaw);
    { const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; }
    const tgt = o.tgt && this.live(o.tgt) ? o.tgt : this.pick(P, dx, dz, chain ? SPD.NEXT : reach + 1, chain && !push ? 180 : SPD.CONE, chain ? F.cut : null);
    if (tgt) { const tx = tgt.x - P.x, tz = tgt.z - P.z, L = Math.hypot(tx, tz) || 1; dx = tx / L; dz = tz / L; }
    const far = tgt ? Math.max(reach, Math.hypot(tgt.x - P.x, tgt.z - P.z) + 2.2) : reach; // through them, always out the other side
    if (just) { HUD.notes.push({ text: 'JUST FLASH · FREE', t: 0, color: COL.gold }); FX.word('JUST', P.x, P.y + 2.4, P.z, 'JUST', { size: 20, color: COL.gold, life: 0.6, pop: 1.5 }); }
    else { Combat.debt -= SPD.COST; HUD.notes.push({ text: `FLASH · −${SPD.COST} WEIGHT`, t: 0, color: '#e8f6ff' }); }
    P.stopSprint(); // (attacking spends the rush, GDD 1.3, SETTLED)
    P.state = 'through'; P.stateT = 0; P.attack = null; P.comboQueued = false; P.yaw = Math.atan2(dx, dz);
    P.thru = { v, dx, dz, far, x0: P.x, z0: P.z, phase: 'dash', cut: [], landAt: 0, just };
    P.flashC = { v, hit: false, until: P.time + SPD.DASH_T + SPD.DELAY + SPD.CHAIN, cut: new Set(chain ? F.cut : []), n: chain ? F.n + 1 : 1 };
    P.vx = dx * far / SPD.DASH_T; P.vz = dz * far / SPD.DASH_T; P.vy = 0;
    P.anim.play(A.iaiRelease, 1); P.anim.clipT = Math.max(0, (strikeT(A.iaiRelease) || 0.05) - 0.01); // the draw at once
    // the launch: the roof gives under the back foot, the air tears
    Sound.say('throughCut', { tier: v >= 20 ? 3 : 2 }); if (v >= 20) Sound.sonicBoom(Math.min(1, 0.3 + v / 60));
    P.groundCracks(P.x - dx * 0.3, P.y, P.z - dz * 0.3, 3 + Math.min(5, Math.floor(v / 8)), 0.8 + v * 0.03, { color: '#e8f6ff', width: 0.035, life: 0.8 });
    FX.dust(P.x, P.y, P.z, 10 + Math.min(20, Math.round(v)), { dir: [-dx, -dz], speed: 4 + v * 0.3 });
    FX.ring(P.x, P.y + 0.05, P.z, 0.3, 1.6 + v * 0.06, { color: '#e8f6ff', life: 0.25, thick: 0.05, ground: true });
    Cam.punchZoom(-0.05 - Math.min(0.05, v * 0.0015)); Cam.kickDir(dx, 0, dz, 0.5); Cam.addTrauma(0.12 + Math.min(0.3, v * 0.008));
  },
  // the one a flash goes for: within cone degrees of the line and within reach, the nearest to it; not one just cut
  pick(P, dx, dz, reach, cone, skip) {
    let best = null, bs = 1e9; const c = Math.cos(d2r(cone));
    for (const e of Enemies.list) {
      if (!this.live(e) || (skip && skip.has(e)) || Math.abs(e.y - P.y) > 1.6) continue;
      const ex = e.x - P.x, ez = e.z - P.z, d = Math.hypot(ex, ez); if (d > reach || d < 0.5) continue;
      const cos = (ex * dx + ez * dz) / d; if (cos < c) continue;
      const sc = d * (2 - cos); if (sc < bs) { bs = sc; best = e; }
    }
    return best;
  },
  stateThrough(P, dt) {
    const T = P.thru;
    if (T.phase === 'dash') { // the streak: a ghost a frame, the line she drew behind her
      FX.ghost(P, '#e8f6ff', 0.16, 0.14); // (thin and bright: the look is black with small hot highlights, not a white bar)
      const sx = P.x, sz = P.z;
      P.move(dt); // (it steps itself at speed: walls stop her)
      this.mark(P, T, sx, sz);
      FX.slashLine(T.x0, P.y + 1.0, T.z0, P.x, P.y + 1.0, P.z, { color: '#ffffff', width: 0.035, life: 0.2 });
      FX.slashLine(T.x0, P.y + 0.96, T.z0, P.x, P.y + 0.96, P.z, { color: COL.gold, width: 0.015, life: 0.3 });
      if (P.stateT >= SPD.DASH_T || Math.hypot(P.x - T.x0, P.z - T.z0) >= T.far - 0.05 || this.hs(P) < 1) this.land(P, T);
      return;
    }
    // out: still, in zanshin, her back to them, until the click
    P.vx = P.vz = 0; P.gravity(dt); P.move(dt);
    if (P.time >= T.landAt + SPD.DELAY) { if (!T.resolved) this.resolve(P, T); if (P.time >= T.landAt + SPD.DELAY + 0.12) { P.state = 'free'; P.thru = null; } }
  },
  // everyone the segment just crossed: marked, frozen where they stand until the click
  mark(P, T, sx, sz) {
    const ax = P.x - sx, az = P.z - sz, L2 = ax * ax + az * az || 1e-6;
    for (const e of Enemies.list) {
      if (!this.live(e) || T.cut.some((c) => c.e === e) || e.y + e.h < P.y - 0.4 || e.y > P.y + 2.3) continue;
      const u = clamp(((e.x - sx) * ax + (e.z - sz) * az) / L2, 0, 1), px = sx + ax * u - e.x, pz = sz + az * u - e.z;
      if (Math.hypot(px, pz) > SPD.WIDTH + e.r) continue;
      const side = ((e.x - T.x0) * T.dz - (e.z - T.z0) * T.dx) >= 0 ? 1 : -1;
      T.cut.push({ e, side }); P.flashC.cut.add(e); P.flashC.hit = true;
      e.freezeFor(SPD.DASH_T + SPD.DELAY + 0.1);
      const c = e.center; FX.slashLine(c[0] - T.dz * 0.4 * side, c[1] + 0.25, c[2] + T.dx * 0.4 * side, c[0] + T.dz * 0.4 * side, c[1] - 0.25, c[2] - T.dx * 0.4 * side, { color: '#ffffff', width: 0.012, life: 0.12 }); // a glint where it went through
    }
  },
  land(P, T) {
    T.phase = 'out'; T.landAt = P.time; P.stateT = 0;
    P.vx = P.vz = 0; P.stopSprint(); // she stops dead on landing (the user, 2026-10-07: "I also wish it killed momentum at the end of her landing"); the chain keeps its own speed (flashC.v)
    FX.dust(P.x, P.y, P.z, 16, { dir: [T.dx, T.dz], speed: 3 + T.v * 0.3 }); Cam.punchZoom(0.02);
    FX.slashLine(P.x - T.dz * 0.9, P.y + 0.05, P.z + T.dx * 0.9, P.x + T.dz * 0.9, P.y + 0.05, P.z - T.dx * 0.9, { color: '#e8f6ff', width: 0.03, life: 0.3 }); // the heels' skid mark
    Cam.kickDir(-T.dx, 0, -T.dz, 0.3);
    if (!T.cut.length) { P.flashC.until = 0; Sound.say('swordFlick'); } // nothing on the line: no chain
  },
  // the click: every cut at once
  resolve(P, T) {
    T.resolved = true; if (!T.cut.length) return;
    const v = T.v, jk = T.just ? SPD.JUST_K : 1, dmg = SPD.DMG * v / MV.SPRINT * jk, k = (SPD.THROW0 + SPD.THROW_K * v) * jk;
    let n = 0;
    for (const { e, side } of T.cut) {
      if (!e.alive) continue; n++;
      const c = e.center, a = crand(-0.45, 0.45), Ls = 1.5, ux = T.dz * side * Math.cos(a), uz = -T.dx * side * Math.cos(a), uy = Math.sin(a);
      FX.slashLine(c[0] - ux * Ls, c[1] - uy * Ls, c[2] - uz * Ls, c[0] + ux * Ls, c[1] + uy * Ls, c[2] + uz * Ls, { color: '#ffffff', width: 0.07, life: 0.3 });
      FX.slashLine(c[0] - ux * Ls * 0.8, c[1] - uy * Ls * 0.8 - 0.05, c[2] - uz * Ls * 0.8, c[0] + ux * Ls * 0.8, c[1] + uy * Ls * 0.8 - 0.05, c[2] + uz * Ls * 0.8, { color: COL.red, width: 0.025, life: 0.35 });
      FX.burst(c[0], c[1], c[2], 18, { dir: [T.dx, 0.2, T.dz], spread: 0.8, speed: [5, 14], colors: ['#fff', COL.gold], life: [0.08, 0.3] });
      e.frozenT = 0;
      // thrown along her line and out to the side she passed them on, harder the faster she came (bodies.js takes it from there)
      const tx = T.dx * k + T.dz * side * k * 0.45, tz = T.dz * k - T.dx * side * k * 0.45;
      e.takeHit({ dmg, dir: [T.dx, T.dz], power: 2.4, kind: 'slash', throw: [tx, 3 + v * 0.12, tz] });
      e.sqAt = Time.real;
    }
    if (!n) return;
    Sound.say('sheath', { v: 'finisher' }); Sound.say('flashCut', { n });
    Time.freeze(0.04); Cam.addTrauma(0.25 + 0.05 * Math.min(n, 6) + Math.min(0.2, v * 0.005)); Cam.snapKick(0, -0.4, 0.03);
    const h = P.J.haR; FX.star(h.x, h.y, h.z, 1, { color: '#ffffff', life: 0.25 });
    if (Time.real - (this.inkAt || -9) > 0.4) { this.inkAt = Time.real; const c = T.cut[0].e.center; FX.impactFrame(c[0], c[1], c[2], { dur: 0.06, mode: 'parry', color: '#ffffff', style: 'cut', ang: crand(-0.3, 0.3) }); } // (one ink frame at most every 0.4 s: the flash limit)
    if (P.flashC) { P.flashC.until = P.time + SPD.CHAIN; if (P.flashC.n > 1) FX.text(P.x, P.y + 2.4, P.z, `×${P.flashC.n}`, { size: 18, color: '#ffffff', life: 0.6, pop: 1.4 }); } // the window runs from the click
  },
  // every frame Vee is in play (her preUpdate): a flash left mid-way (hurt, a parry) still lands its cuts at the click
  tick(P, dt) { if (P.flashDraw) this.drawTick(P, dt); const T = P.thru; if (T && P.state !== 'through' && !T.resolved && T.landAt && P.time >= T.landAt + SPD.DELAY) { this.resolve(P, T); P.thru = null; } },
};

// her own state (player.js runs a hero's states it doesn't know itself)
HEROES.vee.states = Object.assign(HEROES.vee.states || {}, { through: (P, dt) => Speed.stateThrough(P, dt) });
HEROES.vee.preUpdate = (P, dt) => Speed.tick(P, dt);
{ const own = HEROES.vee.pose; HEROES.vee.pose = (P, pose, dt) => { Speed.pose(P, pose); if (own) own(P, pose, dt); }; } // (after hers, not instead: it replaced her flourishes' hook, vee.js, 2026-10-08)
