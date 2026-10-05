// ─── Counterstance · Vee: the blade (CS-179) ─────────────────────────────────────────────────────────────────────────
// Her moveset, out of player.js (the shared body: input, movement, hits, the parry, the gather, the look) into her own file, as
// Clyde's is in clyde.js. Her definition (heroes.js) says what the attack button does (`attackInput`: the ground and air strings
// and everything that branches off a press: the finisher, the wheel, the catch cut, the air lunge, the blink, the follow, the
// spin cut, the dash and sprint cuts) and what holding it does (`holdInput`: the charged draw-cut, the quick launcher, the wheel
// in the air). Nothing in here changed when it moved (the fingerprint, dev/scenarios/fingerprint.js, is the same before and after).
'use strict';

defineHero('vee', {
  name: 'Vee', rim: '#efe8d8', blade: true,
  look: DRESS.vee, build: BUILD.vee, // her body and clothes (dress.js, CS-006)
  manner: { lean: 1, head: 0, rate: 1.1, depth: 0.9, bank: 1.15, look: 1, stance: null }, // light and quick: her low charge of a run, a quick breath, sharp into a turn, eyes on them (anims.js)
  offence: (P, mv, canAct) => P.attackInput(mv, canAct),
  hold: (P, mv) => P.holdInput(mv),
  render: (ent) => { const f = ent.fig; if (!f) return; for (const w of f.weaponParts) w.g.visible = w.g.userData.hidden !== true; if (f.guns) for (const k in f.guns) f.guns[k].visible = false; }, // the katana in her hands (and nobody's gun)
  // the answer fits the blow: a bind for a sword, a cleave for a fireball or a wave, the blade raised for lightning
  parryClip: (P, cls, dy, pickFrom) => (cls === 'medium' ? pickFrom(A.parryMediums)
    : cls === 'shell' ? A.parryCleave : cls === 'bolt' ? A.parryBolt : cls === 'wave' ? A.parryWave
    : pickFrom(dy > 0.4 ? A.parryHighs : dy < -0.45 ? A.parryLows : A.parryMids)),
});

Object.assign(Player, {
  // ── what a press of attack does ────────────────────────────────────────────────────────────────────────────────────
  attackInput(mv, canAct) {
    if (Abilities.open || this.state === 'elim' || !Input.take('attack', 0.16)) return; // (the level-3 combo reads its own presses)
    this.attackDownAt = this.time; this.attackPressAt = Time.real; // (the Arcade's break reads it: attack to start the next wave)
    const atCancel = this.state === 'attack' && this.attack && this.attack.t >= this.attack.def.cancel;
    const ft = this.followTarget, bf = this.beamFollow;
    const fin = ['free', 'attack', 'dash'].includes(this.state) && this.onGround ? this.finishTarget() : null;
    const juggling = this.followT > 0 && ft && ft.alive && !ft.onGround; // a launched one is the follow's, not the wheel's
    const wheel = fin || juggling ? null : !this.onGround && ['free', 'attack', 'dash', 'grapple', 'wallrun'].includes(this.state) ? this.wheelTarget(false)
      : this.onGround && (canAct || atCancel || this.state === 'dash') ? this.wheelTarget(true) : null;
    const lunge = !fin && !wheel && ['free', 'attack', 'dash', 'wallrun'].includes(this.state) ? this.airLungeTarget() : null;
    const catchE = !fin && ['free', 'attack', 'dash', 'grapple'].includes(this.state) ? this.catchTarget() : null;
    if (catchE) this.startCatch(catchE); // one you yanked, still flying in: the catch cut
    else if (fin) this.startFinisher(fin); // an opened enemy in reach: the finisher (GDD 3.5)
    else if (wheel && this.onGround) { this.leaveMoveState(); this.startWheel(wheel, 0); } // up at a flyer: the wheel
    else if (wheel) { this.leaveMoveState(); this.startWheelCharge(wheel); } // in the air: the wheel (a tap throws it, a hold charges it)
    else if (lunge) this.startAirLunge(lunge); // up at something in the air: close the gap (GDD 3.4)
    else if (bf && bf.e.alive && ['free', 'attack', 'iai'].includes(this.state)) this.startBlink(bf.e); // the beam found them: behind them before they know
    else if (this.followT > 0 && ft && ft.alive && !ft.onGround && ['free', 'attack'].includes(this.state)) this.startFollow(ft); // after whoever went up
    else if (this.state === 'slide') this.startAttack('slideCut', mv);
    else if ((this.state === 'grapple' || (this.state === 'free' && !this.onGround && this.time - (this.relAt ?? -9) < 0.6)) && Math.hypot(this.vx, this.vy, this.vz) > 12) { this.leaveMoveState(); this.startSpinCut(); } // the ODM spin
    else if (this.state === 'wallrun' || this.state === 'climb' || this.state === 'grapple') { this.leaveMoveState(); this.startAttack('air', mv); }
    else if (this.onGround && (this.state === 'dash' || this.rush || (this.sprint && Math.hypot(this.vx, this.vz) > MV.SPRINT - 0.5)) && (canAct || this.state === 'dash') && this.crowdAhead() >= 2) { this.leaveMoveState(); this.startSpinCut(); } // into a group at speed: the spin (the user, 2026-09-29: "like a spinning beyblade entering the fight")
    else if (this.onGround && (this.state === 'dash' || (canAct && this.time - (this.lastDashAt ?? -9) < 0.18))) this.startAttack('dashCut', mv); // right out of a dash
    else if (this.onGround && canAct && this.sprint && Math.hypot(this.vx, this.vz) > MV.RUN + 1) this.startAttack('sprintLunge', mv); // out of a sprint
    else if (canAct || atCancel || this.state === 'dash' || this.state === 'launch') {
      const next = this.nextStringKey();
      if (next) this.startAttack(next, mv);
    } else if (this.state === 'attack') this.comboQueued = true;
  },
  // ── what holding it does: from the start of a string, the charge; held on a later cut of the string, a quick launcher
  // (GDD 3.1); held in the air, the wheel, down into the ground ──
  holdInput(mv) {
    if (this.attackHeld && this.onGround && this.attackDownAt >= 0) {
      const midString = this.state === 'attack' && this.attack && GROUND_STRING.includes(this.attack.key) && this.attack.key !== 's1';
      if (midString && this.time - this.attackDownAt > 0.2) { this.attackDownAt = -1; this.startAttack('riseCut', mv); }
      else if ((this.state === 'attack' || this.state === 'free') && !midString && this.time - this.attackDownAt > 0.3) this.startIaiCharge();
    }
    if (this.attackHeld && !this.onGround && this.attackDownAt >= 0 && !this.wheelUsed && this.time - this.attackDownAt > 0.25 && (this.state === 'free' || (this.state === 'attack' && this.attack && AIR_STRING.includes(this.attack.key)))) { this.leaveMoveState(); this.startWheelCharge(null); } // held in the air: the wheel, down into the ground
  },

  // ── the strings, the wheel, the catch cut, the spin cut ─────────────────────────────────────────────────────────────
  // the next cut of whichever string you're in (ground or air); null after a finisher
  nextStringKey() {
    const S = this.onGround ? GROUND_STRING : AIR_STRING, at = this.state === 'attack' && this.attack ? this.attack.key : null, i = S.indexOf(at);
    if (!this.onGround) { const j = AIR_SEQ.indexOf(at); return j < 0 || j === AIR_SEQ.length - 1 ? 'air' : AIR_SEQ[j + 1]; } // in the air it never ends by itself
    if (i < 0) return S[0];
    return i + 1 < S.length ? S[i + 1] : null;
  },
  // ── The wheel (the user, 2026-09-28: "extremely fun ... our answer to all air combat") ──────────────────────
  // Levi's spin, not a copy of any scene: you hurl yourself at them as a spinning, bladed wheel, and on contact it's
  // not one hit but a storm of them.
  //   From the ground: attack with a flyer as your target and you wheel up to it. It ends in a kick that sends it
  //   8 m off, and you drop back down.
  //   In the air: attack at whoever you're focused on. Someone up there with you (not already beside you) gets the
  //   same kick. Someone below takes the landing. With nobody, hold attack and the wheel goes down into the ground
  //   in front of you, cutting everything round where it lands.
  //   Charged, like everything else: hold attack in the air. Level 1 is free (more hits on landing); past it, each
  //   level costs WHEEL_COST Weight and gives more hits, faster, and more speed. It stops at what you can pay.
  //   Once per trip through the air.
  wheelTarget(fromGround) {
    if (this.wheelUsed) return null;
    const f = Cam.forward(_v1); let best = null, bs = -1e9;
    for (const e of [this.hardLock, this.target, ...Enemies.list]) {
      if (!e || !e.alive || e.state === 'spawn') continue;
      const dx = e.x - this.x, dz = e.z - this.z, d = Math.hypot(dx, dz), dy = e.y - this.y, up = e.cfg.fly || !e.onGround;
      if (fromGround) { if (!e.cfg.fly || dy < 1.3 || d > 16) continue; } // from the ground, only up at a flyer (a launched one is the follow's)
      else if (up) { const r = Math.hypot(d, dy); if (r < 3 || r > 22) continue; } // up here with you, but not already beside you (the air string's)
      else if (-dy < 2.5 || d > 24) continue; // below you: from a height
      const facing = (dx * f.x + dz * f.z) / (d || 1), mine = e === this.hardLock || e === this.target;
      if (!mine && facing < 0.55) continue;
      const sc = (e === this.hardLock ? 5 : 0) + (e === this.target ? 3 : 0) + facing * 3 - d * 0.08;
      if (sc > bs) { bs = sc; best = e; }
    }
    return best;
  },
  // Hold attack in the air: the body curls and turns over, faster with each level; letting go throws the wheel.
  startWheelCharge(e) {
    this.state = 'wheelCharge'; this.stateT = 0; this.attack = null; this.attackDownAt = -1; this.stopSprint();
    this.wc = { e, L: 0, capT: 0, hint: false };
    this.anim.play(A.wheel, 0); this.anim.clipT = (strikeT(A.wheel) || 0.1) + 0.02;
    Sound.say('wheelCharge'); this.gasPuff(0.6);
  },
  stateWheelCharge(dt) {
    const w = this.wc, TH = WHEEL_LEVELS;
    this.vx = approach(this.vx, 0, 30 * dt); this.vz = approach(this.vz, 0, 30 * dt);
    this.vy = approach(this.vy, this.stateT < 1.6 ? -2.5 : -12, (this.vy > -2.5 ? 22 : 14) * dt); // a hang while it winds, then gravity takes it back
    this.move(dt);
    if (w.e && !w.e.alive) w.e = null;
    if (w.e) this.faceTo(w.e.x, w.e.z); else { const f = Cam.forward(_v1); this.yaw = Math.atan2(f.x, f.z); }
    const can = Math.min(TH.length, 1 + Math.floor(Math.max(0, Combat.debt) / WHEEL_COST)); // level 1 is free, each one past it costs Weight
    const want = TH.filter((t) => this.stateT >= t).length;
    if (want > w.L && w.L < can) {
      w.L = Math.min(want, can); Sound.say('wheelLevel', { L: w.L });
      FX.ring(this.x, this.y + 1, this.z, 0.4, 1.6 + w.L * 0.35, { color: w.L >= 3 ? COL.gold : '#e8f6ff', life: 0.25, thick: 0.06 });
      if (w.L >= 2) HUD.notes.push({ text: `WHEEL · LEVEL ${w.L} · −${WHEEL_COST * (w.L - 1)} WEIGHT`, t: 0, color: w.L >= 3 ? COL.gold : '#e8f6ff' });
    }
    if (want > w.L) { w.capT += dt; if (!w.hint) { w.hint = true; FX.text(this.x, this.y + 2.2, this.z, `NO MORE WEIGHT · LEVEL ${w.L}`, { size: 14, color: '#8a8290', life: 1, pop: 1.1 }); Sound.rust(); } }
    this.wheelDisc(0.8 + 0.15 * w.L, 0.5 + 0.5 * Math.min(1, this.stateT / 0.3));
    if (chance(dt * 20 * (w.L + 1))) { const a = rand(0, TAU), rr = rand(1, 2); FX.spark(this.x + Math.cos(a) * rr, this.y + 1 + rand(-1, 1), this.z + Math.sin(a) * rr, -Math.cos(a) * rr * 4, 0, -Math.sin(a) * rr * 4, { color: w.L >= 3 ? COL.gold : '#cfe8ff', life: 0.2, grav: 0 }); }
    const full = w.L >= TH.length && this.stateT > TH[TH.length - 1] + 1;
    if (!this.attackHeld || this.onGround || w.capT > 1 || full) { // let it go
      if (w.L >= 2) Combat.debt -= WHEEL_COST * (w.L - 1);
      const e = w.e || this.wheelTarget(false);
      this.wc = null; this.startWheel(e, w.L);
    }
  },
  startWheel(e, L = 0) {
    this.wheelUsed = true; this.state = 'wheel'; this.stateT = 0; this.attack = null; this.stopSprint();
    if (e) this.target = e;
    let aim = null;
    if (!e) { // nobody: down into the ground in front of you
      const f = Cam.forward(_v1), fl = Math.hypot(f.x, f.z) || 1, h = Math.max(0, this.y - World.groundAt(this.x, this.z, this.y)), run = clamp(h * 0.8, 1.5, 10);
      const [ax, az] = World.clampInside(this.x + f.x / fl * run, this.z + f.z / fl * run, 0.6);
      aim = [ax, World.groundAt(ax, az, this.y), az];
    }
    this.whl = { e, L, aim, phase: 'fly', hits: 0, passed: new Set(), cutAt: 0, N: 12 + 6 * L, iv: Math.max(0.02, 0.04 - 0.005 * L), sp: 38 + 8 * L, area: 2.6 + 0.8 * L };
    if (e) this.faceTo(e.x, e.z); else this.faceTo(aim[0], aim[2]);
    this.anim.play(A.wheel, 0); this.anim.clipT = (strikeT(A.wheel) || 0.1) + 0.02; // blades out
    Sound.say('wheelLaunch', { L }); this.gasPuff(1.4 + 0.3 * L); Cam.punchZoom(-0.06 - 0.01 * L); Cam.addTrauma(0.2 + 0.05 * L);
    const c = e ? e.center : aim; FX.speedLines = Math.max(FX.speedLines, 0.3 + 0.08 * L); FX.speedCenter = [c[0], c[1], c[2]];
  },
  stateWheel(dt) {
    const w = this.whl, e = w.e;
    this.hyperarmor = Math.max(this.hyperarmor, 0.1); // mid-spin, a blow still hurts but can't stop the wheel
    if (e && !e.alive && w.phase === 'fly') { this.state = 'free'; this.whl = null; return; }
    const c = e ? e.center : [w.aim[0], w.aim[1] + 0.9, w.aim[2]];
    if (w.phase === 'fly') { // hyper speed at them, spinning; anything on the way is cut once
      let dx = c[0] - this.x, dy = c[1] - 0.9 - this.y, dz = c[2] - this.z; const d = Math.hypot(dx, dy, dz) || 1; dx /= d; dy /= d; dz /= d;
      this.vx = dx * w.sp; this.vy = dy * w.sp; this.vz = dz * w.sp; if (e) this.faceTo(e.x, e.z);
      this.move(dt);
      if ((w.gh = (w.gh || 0) - dt) <= 0) { w.gh = 0.025; FX.ghost(this, '#e8f6ff', 0.4, 0.2); }
      if ((w.cutAt -= dt) <= 0) { w.cutAt = 0.07; Sound.say('wheelWhir'); }
      this.wheelDisc(1.3 + 0.12 * w.L);
      for (const o of Enemies.list) if (o !== e && o.alive && !w.passed.has(o) && Math.hypot(o.x - this.x, o.z - this.z) < 2.2 && Math.abs(o.y - this.y) < 2.2) { w.passed.add(o); o.takeHit({ dmg: 14, dir: [o.x - this.x, o.z - this.z], power: 1.4, kind: 'slash', launch: 6 }); this.onHitEnemy(o, 1.4, { stop: 0.03, cut: 3 }, null); }
      const arrived = e ? d < 1.6 : this.onGround || d < 0.9;
      if (arrived || this.stateT > 1.2) {
        w.phase = 'grind'; w.t = 0; this.vx = this.vy = this.vz = 0; Cam.addTrauma(0.35 + 0.05 * w.L); Cam.punchZoom(0.04);
        // with nobody there, no ink frame (the user, 2026-09-29: "Wheel with nobody still gives me an impact frame, which feels a bit redundant")
        w.someone = !!e || w.passed.size > 0 || Enemies.list.some((o) => o.alive && Math.hypot(o.x - c[0], o.z - c[2]) < w.area + o.r && Math.abs(o.y - c[1]) < 3);
        if (w.someone) FX.impactFrame(c[0], c[1], c[2], { dur: 0.05, mode: 'parry', color: '#e8f6ff', style: 'drop' });
        w.ground = !e || !(e.cfg.fly || !e.onGround); // it lands: the ground takes it too
        if (w.ground) { const gx = e ? e.x : w.aim[0], gz = e ? e.z : w.aim[2], gy = World.groundAt(gx, gz, this.y + 1); FX.ring(gx, gy + 0.06, gz, 0.4, w.area + 1, { color: '#e8f6ff', life: 0.35, thick: 0.1, ground: true }); FX.dust(gx, gy, gz, 14 + 4 * w.L, { speed: 6, up: 2 }); Sound.say('wheelLand', { k: 0.5 + 0.1 * w.L }); }
      }
      return;
    }
    // the grind: the wheel sits on them (or the ground) and cuts, over and over
    w.t += dt; this.vx = this.vy = this.vz = 0;
    const f = [Math.sin(this.yaw), Math.cos(this.yaw)];
    if (e) { this.x = lerp(this.x, e.x - f[0] * 1.1, 0.3); this.z = lerp(this.z, e.z - f[1] * 1.1, 0.3); this.y = lerp(this.y, e.y + 0.4, 0.3); if (e.alive) e.freezeFor(0.1); }
    else { this.x = lerp(this.x, w.aim[0], 0.3); this.z = lerp(this.z, w.aim[2], 0.3); this.y = lerp(this.y, w.aim[1] + 0.4, 0.3); }
    this.wheelDisc(1.45 + 0.12 * w.L);
    const around = w.ground ? Enemies.list.filter((o) => o !== e && o.alive && o.state !== 'spawn' && Math.hypot(o.x - this.x, o.z - this.z) < w.area + o.r && Math.abs(o.y - this.y) < 3) : [];
    while (w.hits < w.N && w.t >= w.hits * w.iv) {
      w.hits++; const last = w.hits === w.N;
      if (e && e.alive) {
        const kick = last && !w.ground;
        e.takeHit({ dmg: last ? (kick ? 18 + 4 * w.L : 24) : 7, dir: f, power: last ? 3 : 0.3, kind: 'slash', launch: last && !kick ? 14 : 0 });
        Sound.say('wheelHit', { pan: panOf(e.x, e.z), power: last ? 2 : 0.8, cut: w.hits % 5, chain: w.hits, seq: 0 }); e.shake(0.05, 0.05, !e.onGround);
      }
      for (const o of around) if (o.alive) { o.takeHit({ dmg: last ? 12 : 4, dir: [o.x - this.x, o.z - this.z], power: last ? 1.8 : 0.2, kind: 'slash', launch: last ? 9 : 0 }); if (w.hits % 3 === 0) o.freezeFor(0.06); }
      if (!e && !around.length && w.hits % 2) Sound.say('wheelAir'); // cutting air and stone
      const a = rand(0, TAU), r = 0.8; FX.slashLine(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * 0.8, c[2] + f[1] * Math.cos(a) * 0.2, c[0] - Math.cos(a) * r, c[1] - Math.sin(a) * r * 0.8, c[2], { color: w.hits % 2 ? '#ffffff' : '#cfefff', width: 0.03, life: 0.16 });
      FX.burst(c[0], c[1], c[2], 6, { speed: [4, 10], colors: ['#fff', COL.gold], life: [0.06, 0.18] });
      if (w.ground && w.hits % 4 === 0) { const gy = w.aim ? w.aim[1] : World.groundAt(this.x, this.z, this.y + 1); FX.ring(this.x, gy + 0.05, this.z, 0.3, w.area, { color: '#cfefff', life: 0.18, thick: 0.05, ground: true }); if (!e && !around.length) this.stoneSpray(this.x, gy, this.z, f, 0.3); else FX.dust(this.x, gy, this.z, 4, { speed: 5, up: 1 }); }
      if (w.hits % 3 === 0) { Time.freeze(0.02); Cam.addTrauma(0.1); }
      if (last && !e && !around.length) { // nobody there: no ink frame, but it has to END (the user, 2026-10-01: without it "it now feels a bit unsatisfying, as if it never ended")
        const gy = w.aim ? w.aim[1] : World.groundAt(this.x, this.z, this.y + 1);
        Time.freeze(0.035); Cam.snapKick(1, 0, 0.014); Cam.addTrauma(0.22); Cam.punchZoom(0.03); // the blades bite the stone and stop: one hard beat
        FX.ring(this.x, gy + 0.06, this.z, 0.3, w.area + 1.6, { color: '#ffd9a0', life: 0.45, thick: 0.12, ground: true });
        FX.burst(this.x, gy + 0.2, this.z, 26, { dir: [0, 1, 0], spread: 1.1, speed: [4, 11], colors: ['#ffe2b0', COL.gold, '#ff8a3a'], life: [0.2, 0.6], grav: 18 }); // a fountain of sparks off the stone
        this.stoneSpray(this.x, gy, this.z, f, 1 + 0.25 * w.L); // the stone it chewed, thrown (FB-021: "it does look like a bunch a turd on the ground though, should be more like stone particles flyin about")
        this.groundCracks(this.x, gy, this.z, 5 + w.L, 1.1 + 0.25 * w.L, { color: '#e8d8c0', width: 0.025, life: 1.2 }); // its mark: cut lines in the stone, not a stain
        Sound.wheelGround(w.L);
      }
      if (last && (e || around.length)) { Time.freeze(0.1); Cam.snapKick(1, 0, 0.03); FX.impactFrame(c[0], c[1], c[2], { dur: 0.08, mode: 'color', color: '#e8f6ff' }); FX.impactFrame(c[0], c[1], c[2], { dur: 0.1, mode: 'parry', color: COL.gold, chain: true, style: 'ring' }); if (e) e.sqAt = Time.real; }
    }
    if (w.hits >= w.N || (e && !e.alive && !around.length)) {
      if (e && e.alive && !w.ground) return this.wheelKick(e);
      // off the ground: spring up and away
      this.state = 'free'; this.whl = null; this.vy = 7; this.vx = -f[0] * 4; this.vz = -f[1] * 4; this.onGround = false; this.flipT = 0.0001; Sound.say('wheelSpring'); this.gasPuff(0.8);
    }
  },
  // Stone chips off the roof, flung out along the spin (the blades travel across the wheel's front): lit wedges of roof that tumble,
  // bounce and settle, a spray of fine grit (sparks of stone colour), a few hot ones. k scales it (0.3 for each bite, ~1.5 at the end).
  stoneSpray(x, y, z, f, k = 1) {
    const n = Math.round(26 * k), stones = ['#9a90a4', '#b8aec0', '#7e7488', '#d0c6d4', '#8a8094']; // pale enough to catch the light in the dark
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), side = Math.cos(a), sp = rand(4, 11) * (0.7 + 0.3 * k), up = rand(3, 9) * (0.6 + 0.4 * k);
      const vx = Math.cos(a) * sp + f[0] * rand(1, 5), vz = Math.sin(a) * sp + f[1] * rand(1, 5); // thrown out, and forward with the wheel
      FX.shard(x + Math.cos(a) * 0.4, y + 0.1, z + Math.sin(a) * 0.4, vx, up, vz, { size: rand(0.06, 0.17) * (side > 0 ? 1 : 0.8), color: pick(stones), life: rand(1.1, 2), grav: 22 });
      if (i % 2 === 0) FX.spark(x + Math.cos(a) * 0.4, y + 0.1, z + Math.sin(a) * 0.4, vx, up, vz, { color: '#d8d0e0', life: rand(0.3, 0.55), grav: 22, drag: 0, len: 0.07, width: 0.025 }); // a pale streak off every other chip: the eye follows it
    }
    for (let i = 0; i < Math.round(30 * k); i++) { const a = rand(0, TAU), sp = rand(5, 14); FX.spark(x, y + 0.1, z, Math.cos(a) * sp + f[0] * 3, rand(2, 8), Math.sin(a) * sp + f[1] * 3, { color: chance(0.15) ? '#ffb070' : pick(['#8a8090', '#b0a8b8', '#6e6478']), life: rand(0.25, 0.6), grav: 20, len: 0.05, width: 0.02 }); } // grit, a few hot
  },
  // Up there with them, the last blow is a kick: it sends them a set distance off, and you drop back down.
  wheelKick(e) {
    const f = [Math.sin(this.yaw), Math.cos(this.yaw)];
    this.state = 'free'; this.whl = null; this.anim.play(A.wheelKick, 1);
    e.vx = f[0] * 16; e.vz = f[1] * 16; if (!e.cfg.fly) e.vy = Math.max(e.vy, 3); // brakes at 16 m/s²: 8 m off
    const c = e.center;
    FX.ring(c[0], c[1], c[2], 0.3, 2.6, { color: '#ffffff', life: 0.25, thick: 0.08 }); FX.burst(c[0], c[1], c[2], 14, { speed: [6, 14], colors: ['#fff', '#cfefff'], life: [0.08, 0.25] });
    Sound.say('wheelKick'); Cam.kickDir(f[0], 0, f[1], 0.5); Cam.addTrauma(0.3);
    this.vy = -14; this.vx = -f[0] * 3; this.vz = -f[1] * 3; this.onGround = false; this.gasPuff(0.8); // and down you go
  },
  // the spinning disc of blades round the body (the wheel's own light), in the plane of the spin
  wheelDisc(r, alpha = 1) {
    const f = [Math.sin(this.yaw), Math.cos(this.yaw)], t = this.stateT * 22, cy = this.y + 1;
    for (let i = 0; i < 4; i++) { if (alpha < 1 && i % 2) continue; const a0 = t + i * Math.PI / 2, a1 = a0 + 0.7; FX.slashLine(this.x + f[0] * Math.cos(a0) * r, cy + Math.sin(a0) * r, this.z + f[1] * Math.cos(a0) * r, this.x + f[0] * Math.cos(a1) * r, cy + Math.sin(a1) * r, this.z + f[1] * Math.cos(a1) * r, { color: '#ffffff', width: 0.035 * alpha, life: 0.06 }); }
  },
  // ── The catch cut (rebuilt 2026-09-29; the user: "Nothing is happening for catch cut, it just says yanked and that's it").
  // Hook a light enemy and press attack while it's flying in (any time from the bite to its landing): you plant your
  // feet, wait for it, and meet it with one full swing that sends it straight back the way it came, guard or not.
  catchTarget() {
    for (const e of Enemies.list) if (e.alive && e.yankUntil && Time.real < e.yankUntil && !e.caught && Math.hypot(e.x - this.x, e.z - this.z) < 16) return e;
    return null;
  },
  startCatch(e) {
    this.leaveMoveState(); this.state = 'catch'; this.stateT = 0; this.attack = null; this.stopSprint(); this.vx *= 0.2; this.vz *= 0.2;
    this.catchE = e; this.catchHit = false; this.faceTo(e.x, e.z);
    this.anim.play(A.slash2, 0.001); this.anim.clipT = 0; // cocked, waiting for it
    FX.text(this.x, this.y + 2.3, this.z, 'CATCH', { size: 16, color: '#cfefff', life: 0.5, pop: 1.3 }); Sound.say('catchSwing');
  },
  stateCatch(dt) {
    const e = this.catchE; this.physics(dt, [0, 0], 30, 0, false);
    if (!this.catchHit) {
      if (!e || !e.alive) { this.state = 'free'; this.catchE = null; return; }
      this.faceTo(e.x, e.z);
      const d = Math.hypot(e.x - this.x, e.z - this.z);
      if (d < 2.6 || Time.real > e.yankUntil - 0.35 || this.stateT > 1.4) { // it's here: swing
        this.catchHit = true; this.stateT = 0; this.anim.play(A.slash2, 1.5);
        const f = [Math.sin(this.yaw), Math.cos(this.yaw)], dmg = 34;
        e.takeHit({ dmg, dir: f, power: 3, kind: 'slash', launch: 7 });
        if (e.alive) { e.vx = f[0] * 20; e.vz = f[1] * 20; e.vy = Math.max(e.vy || 0, 5); e.onGround = false; } // straight back: ~12 m
        this.onHitEnemy(e, 3, { stop: 0.055, cut: 3 }, null);
        const c = e.center; FX.impactLines(c[0], c[1], c[2], { n: 14, len: [0.8, 2.4], life: 0.16, r0: 0.3, color: '#cfefff' }); FX.ring(c[0], c[1], c[2], 0.3, 2.4, { color: '#cfefff', life: 0.25, thick: 0.07 });
        Sound.say('catchLand'); Cam.kickDir(f[0], 0, f[1], 1); e.caught = true;
      }
      return;
    }
    if (this.stateT > 0.32) { this.state = 'free'; this.catchE = null; }
  },
  // how many are ahead of you, within a few strides, along where you're going (a group to spin into)
  crowdAhead(R = 7) {
    const sp = Math.hypot(this.vx, this.vz), fx = sp > 1 ? this.vx / sp : Math.sin(this.yaw), fz = sp > 1 ? this.vz / sp : Math.cos(this.yaw);
    let n = 0; for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn' || Math.abs(e.y - this.y) > 2) continue; const dx = e.x - this.x, dz = e.z - this.z, d = Math.hypot(dx, dz); if (d < R && (dx * fx + dz * fz) / (d || 1) > 0.5) n++; }
    return n;
  },
  startSpinCut() {
    const sp = Math.hypot(this.vx, this.vz); if (sp > 1) this.yaw = Math.atan2(this.vx, this.vz);
    this.startAttack('spinCut', null);
    Sound.say('spinCut'); this.gasPuff(1.2); Cam.punchZoom(-0.04); FX.whip(1, 0, 0.3);
    FX.ring(this.x, this.y + 1, this.z, 0.4, 2.8, { color: '#e8f6ff', life: 0.3, thick: 0.05, ground: true });
  },
  // ── the charged draw-cut ───────────────────────────────────────────────────
  startIaiCharge() { this.state = 'iaiCharge'; this.stateT = 0; this.iaiT = 0; this.iaiLevel = 0; this.attack = null; this.attackDownAt = -1; this.anim.setProc(procIai, 0.1); },
  stateIaiCharge(dt) {
    this.iaiT += dt;
    this.vx = approach(this.vx, 0, 60 * dt); this.vz = approach(this.vz, 0, 60 * dt); this.gravity(dt); this.move(dt);
    if (this.target) this.yaw += wrapAngle(Math.atan2(this.target.x - this.x, this.target.z - this.z) - this.yaw) * Math.min(1, 8 * dt);
    else { const mv = this.worldMove(Input.stick()); if (Math.hypot(mv[0], mv[1]) > 0.2) this.yaw += wrapAngle(Math.atan2(mv[0], mv[1]) - this.yaw) * Math.min(1, 8 * dt); }
    const L = PL.IAI_LEVELS.filter((t) => this.iaiT * Tune.get('chargeSpeed') >= t).length;
    if (L > this.iaiLevel) {
      this.iaiLevel = L; Sound.say('iaiLevel', { L });
      FX.star(this.J.pom.x, this.J.pom.y, this.J.pom.z, 0.5 + L * 0.3, { color: L >= 3 ? COL.gold : '#fff', life: 0.3 });
      FX.ring(this.x, this.y + 0.05, this.z, 2.2, 0.2, { color: L >= 3 ? COL.gold : '#cfefff', life: 0.25, thick: 0.05, ground: true, ease: 'inCubic' });
    }
    if (chance(dt * 30 * (this.iaiLevel + 1))) { const a = rand(0, TAU), rr = rand(1, 2); FX.spark(this.x + Math.cos(a) * rr, this.y + rand(0.3, 1.8), this.z + Math.sin(a) * rr, -Math.cos(a) * rr * 4, 0, -Math.sin(a) * rr * 4, { color: this.iaiLevel >= 3 ? COL.gold : '#bdf', life: 0.2, grav: 0 }); }
    if (!this.attackHeld) { if (this.iaiLevel >= 1) this.releaseIai(); else { this.state = 'free'; this.anim.setProc(procIdle, 0.12); } }
  },
  // Let go of the charge (GDD 3.2): level 1 the pass-through cut, level 2 the heavy launcher, level 3 the beam.
  releaseIai() {
    const L = this.iaiLevel;
    if (L === 2) { this.state = 'free'; this.startAttack('launcher', this.worldMove(Input.stick())); Sound.say('release', { L: 2 }); return; }
    if (L >= 3) { const e = this.elimTarget(); return e ? this.startElim(e) : this.fireBeam(); } // someone in reach: the teleport combo; nobody: the beam
    this.launchCut(L, PL.IAI_DIST[L], PL.IAI_DMG[L], false);
  },
  // ── the charged loop: follow a launch, slam them down, the beam and the blink ──
  // After a launcher lands: a press takes you up after them, fast, and the first air cut comes with you.
  // The air lunge (the user: "we also need better air combat, that stupid floating mage is horror to fight"):
  // attack at an enemy that's above you (a flyer, or one you launched) and you cross to it in a blink, a
  // rising crescent behind you, and the first air cut comes with you. A cut from the air knocks a flyer down.
  airLungeTarget() {
    if ((this.airLunges || 0) >= 2 && !this.onGround) return null;
    const cands = [this.hardLock, this.target, ...Enemies.list];
    for (const e of cands) {
      if (!e || !e.alive || e.state === 'spawn') continue;
      const up = e.y - this.y, d = Math.hypot(e.x - this.x, e.z - this.z);
      if (!(e.cfg.fly || !e.onGround) || up < 1.3 || d > (e.cfg.fly ? 14 : 8) || up > 9) continue; // a flyer keeps its distance, so the reach to it is longer
      if (e !== this.hardLock && e !== this.target && d > 2) { const f = [Math.sin(this.yaw), Math.cos(this.yaw)]; if (((e.x - this.x) * f[0] + (e.z - this.z) * f[1]) / d < 0.3) continue; }
      return e;
    }
    return null;
  },
  startAirLunge(e) {
    this.airLunges = (this.airLunges || 0) + 1;
    this.startFollow(e);
    const c = e.center;
    FX.slashLine(this.x, this.y + 0.3, this.z, c[0], c[1], c[2], { color: '#cfe8ff', width: 0.06, life: 0.3 });
    FX.ring(this.x, this.y + 0.05, this.z, 0.2, 1.8, { color: '#cfe8ff', life: 0.3, thick: 0.08, ground: true });
    Sound.airLunge();
  },
  startFollow(e) {
    this.followT = 0; this.state = 'follow'; this.stateT = 0; this.attack = null;
    this.fol = { e, from: [this.x, this.y, this.z] };
    this.faceTo(e.x, e.z); this.anim.play(A.airSlash, 1.3);
    Sound.say('follow'); Cam.punchZoom(-0.04); FX.dust(this.x, this.y, this.z, 10, { speed: 4, up: 2 });
  },
  stateFollow(dt) {
    const f = this.fol, e = f.e, u = Math.min(1, this.stateT / 0.16), k = Ease.outCubic(u);
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw), to = [e.x - dx * 1.2, e.y + 0.1, e.z - dz * 1.2];
    this.x = lerp(f.from[0], to[0], k); this.y = lerp(f.from[1], to[1], k); this.z = lerp(f.from[2], to[2], k); this.vx = this.vz = 0; this.vy = 0; this.onGround = false;
    if (this.stateT % 0.03 < dt) FX.ghost(this, '#e8f6ff', 0.3, 0.2);
    if (u >= 1) { this.state = 'free'; this.vy = 2.5; this.juggleT = 1.4; e.vy = Math.max(e.vy, 2); this.target = e; this.startAttack('air', null); }
  },
  // In a juggle, C: grab whoever is up there with you and take them into the ground.
  startDragSlam() {
    let best = null, bd = 4.5;
    for (const e of Enemies.list) if (e.alive && !e.onGround && !e.cfg.fly) { const d = Math.hypot(e.x - this.x, e.y - this.y, e.z - this.z); if (d < bd) { bd = d; best = e; } }
    this.juggleT = 0; this.state = 'dragSlam'; this.stateT = 0; this.attack = null; this.dragged = best; this.dragLanded = false;
    this.anim.play(A.plunge, 1); Sound.say('dragDown'); Cam.punchZoom(-0.05);
    if (best) FX.word('DOWN', best.x, best.y + 2, best.z, 'DOWN', { size: 16, color: COL.gold, life: 0.5, pop: 1.3 });
  },
  stateDragSlam(dt) {
    const e = this.dragged, dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    if (!this.onGround && this.stateT < 1.5) {
      this.vy = -36; this.vx *= 0.8; this.vz *= 0.8; this.move(dt);
      if (e && e.alive) { e.freezeFor(0.05); e.x = this.x + dx * 0.8; e.z = this.z + dz * 0.8; e.y = this.y - 0.5; }
      if (this.stateT % 0.03 < dt) FX.ghost(this, '#e8f6ff', 0.3, 0.15);
      return;
    }
    if (!this.dragLanded) { // the ground
      this.dragLanded = true; this.slammedAt = this.stateT; this.vx = this.vz = 0; this.anim.play(A.plungeLand, 1);
      this.groundSlam(2, [dx, dz], false, 'crater');
      FX.impactFrame(this.x, this.y + 0.6, this.z, { dur: 0.12, mode: 'parry', color: COL.gold, style: 'drop' });
      if (e && e.alive) { e.frozenT = 0; e.y = this.y; e.takeHit({ dmg: 40, dir: [dx, dz], power: 2.2, kind: 'slash', launch: 7 }); this.onHitEnemy(e, 2.2, { stop: 0.1 }); }
      for (const o of Enemies.list) if (o !== e && o.alive && o.state !== 'spawn' && Math.hypot(o.x - this.x, o.z - this.z) < 3.8 + o.r) o.takeHit({ dmg: 15, dir: [o.x - this.x, o.z - this.z], power: 1.4, kind: 'slash', launch: 6 });
    }
    if (this.stateT - this.slammedAt > 0.4) { this.state = 'free'; this.slammedAt = 0; this.dragged = null; }
  },
  // ── Charge level 3, the teleport combo (GDD 3.2a; the user, 2026-10-01: "For level 3 I want a teleporting combo like this",
  // Victor's Élimination Samouraï in Tekken 8). Its rhythm, measured off the clip: fast, fast, HOLD, fast, HOLD, slam. A blink in
  // with a low cut that launches them; a blink above, cutting them down into the roof; a rising cut back up; a blink, the overhead
  // held over the head, then the slam. A guarded first cut skips to the overhead (it breaks the guard). Each blink leaves a
  // steel-white ghost where you were. In the gameplay camera (no cuts, no yaw), no slow motion, the co-op world keeps running.
  // A setting: the whole chain plays out (Automatic), or each blink waits for a well-timed press (Press each).
  elimTarget() {
    const cands = [this.hardLock, this.target, ...Enemies.list], fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    for (const e of cands) {
      if (!e || !e.alive || e.state === 'spawn' || e.cfg.boss) continue;
      const dx = e.x - this.x, dz = e.z - this.z, d = Math.hypot(dx, dz);
      if (d > 9 || Math.abs(e.y - this.y) > 3) continue;
      if (e !== this.hardLock && e !== this.target && d > 1.5 && (dx * fx + dz * fz) / d < 0.35) continue;
      return e;
    }
    let best = null, bd = 6; // nobody in front: the nearest one close by
    for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn' || e.cfg.boss || Math.abs(e.y - this.y) > 3) continue; const d = Math.hypot(e.x - this.x, e.z - this.z); if (d < bd) { bd = d; best = e; } }
    return best;
  },
  // Free flowing (the user, 2026-10-01: "it's locking character into a position, so my final smash can't damage everyone in the
  // area ... It's not as free flowing as the rest of the game"): every blink goes where the stick points (the next one along,
  // or whoever's left if they fall), every cut cleaves whoever stands beside them, nothing guards it (FB-020: "level 3 shouldnt
  // be blocked, it should break enemies gaurd"), the overhead walks while it's held, the slam takes everyone within 6 m, and a
  // dash or a jump leaves the combo at any beat.
  startElim(e) {
    this.state = 'elim'; this.stateT = 0; this.attack = null; this.stopSprint(); this.target = e;
    this.elm = { e, step: -1, at: 0, wait: 0, press: !!Settings.get('elimPress') && !Touch.on, slamAt: 0, done: false, hit: 0 };
    Sound.say('release', { L: 3 }); this.elimNext();
  },
  elimPick(prev) { // who the next blink goes to: where the stick points, else the one you're on, else whoever's nearest
    const mv = this.worldMove(Input.stick()), m = Math.hypot(mv[0], mv[1]), ok = (e) => e && e.alive && e.state !== 'spawn' && !e.cfg.boss && Math.abs(e.y - this.y) < 4;
    if (m > 0.4) {
      let best = null, bs = -1;
      for (const e of Enemies.list) {
        if (!ok(e)) continue; const dx = e.x - this.x, dz = e.z - this.z, d = Math.hypot(dx, dz) || 1;
        if (d > 10) continue; const al = (dx * mv[0] + dz * mv[1]) / (d * m); if (al < 0.45) continue;
        const sc = al * 2 - d / 10; if (sc > bs) { bs = sc; best = e; }
      }
      if (best) return best;
    }
    if (ok(prev)) return prev;
    let best = null, bd = 10; for (const e of Enemies.list) { if (!ok(e)) continue; const d = Math.hypot(e.x - this.x, e.z - this.z); if (d < bd) { bd = d; best = e; } }
    return best;
  },
  elimBlink(x, y, z) { // gone, and there: a cyan afterimage left behind (Victor's holographic ghost), glitch lines through it, a line between
    FX.ghost(this, '#5fd8ff', 0.8, 0.45); FX.ghost(this, '#e8fbff', 0.35, 0.18);
    for (let i = 0; i < 5; i++) { const hy = this.y + rand(0.2, 1.8), w = rand(0.3, 0.8), sx = Math.cos(this.yaw) * w, sz = -Math.sin(this.yaw) * w; FX.slashLine(this.x - sx, hy, this.z - sz, this.x + sx, hy, this.z + sz, { color: '#7fe6ff', width: rand(0.01, 0.025), life: rand(0.12, 0.3) }); }
    FX.slashLine(this.x, this.y + 1, this.z, x, y + 1, z, { color: '#bff2ff', width: 0.04, life: 0.22 });
    FX.ring(this.x, this.y + 0.05, this.z, 0.2, 1.3, { color: '#cfe0f0', life: 0.2, thick: 0.05, ground: true }); // where you were: the roof remembers
    this.x = x; this.y = y; this.z = z; this.vx = this.vy = this.vz = 0; Sound.elimBlink(this.elm ? this.elm.step : 0);
  },
  elimHit(e, dmg, power, launch, color = '#ffd9a0') {
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw), c = e.center;
    e.takeHit({ dmg, dir: [dx, dz], power, kind: 'slash', launch, breakGuard: true });
    FX.slashLine(c[0] - dz * 1.5, c[1] + rand(-0.5, 0.5), c[2] + dx * 1.5, c[0] + dz * 1.5, c[1] + rand(-0.5, 0.5), c[2] - dx * 1.5, { color, width: 0.07, life: 0.3 });
    FX.burst(c[0], c[1], c[2], 14, { dir: [dx, 0.3, dz], spread: 0.9, speed: [4, 12], colors: ['#fff', COL.gold, '#ff8a3a'], life: [0.1, 0.3] });
    this.onHitEnemy(e, power, { stop: (this.elm && this.elm.stop) || 0.04, cut: 3 }, null); // (the chase hits heavier: its own stop)
  },
  elimCleave(main, dmg, power, launch, color) { // the cut lands on them, and on whoever stands beside them (3.2 m, a 150° fan)
    if (main && main.alive) this.elimHit(main, dmg, power, launch, color);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); let n = main ? 1 : 0; const struck = [];
    for (const o of Enemies.list) {
      if (o === main || !o.alive || o.state === 'spawn' || Math.abs(o.y - this.y) > 3) continue;
      const dx = o.x - this.x, dz = o.z - this.z, d = Math.hypot(dx, dz) || 1;
      if (d > 3.2 + o.r || (dx * fx + dz * fz) / d < -0.25) continue;
      o.takeHit({ dmg: Math.round(dmg * 0.7), dir: [dx, dz], power: power * 0.8, kind: 'slash', launch, breakGuard: true }); n++; struck.push(o);
      const c = o.center; FX.slashLine(c[0] - dz / d, c[1], c[2] + dx / d, c[0] + dz / d, c[1], c[2] - dx / d, { color, width: 0.05, life: 0.22 });
    }
    Sound.elimCut(this.elm ? this.elm.step : 0, { pan: main ? panOf(main.x, main.z) : 0, n });
    if (!(this.elm && this.elm.chase)) for (const o of Enemies.list) if (o.alive && !o.remote && Math.hypot(o.x - this.x, o.z - this.z) < 4.5) { o.vx = 0; o.vz = 0; } // juggled where they stand (Victor's opponent never leaves the frame): a cut that knocked them 3-4 m off took them out of the slam's reach
    return struck;
  },
  elimArc(u, v, r, a, { y = 0.8, ...o } = {}) { // a crescent centred on the body, in the plane of u (where it starts) and v (where it sweeps)
    const n = (q) => { const L = Math.hypot(q[0], q[1], q[2]) || 1; return [q[0] / L, q[1] / L, q[2] / L]; }, U = n(u); let V = n(v); const d = U[0] * V[0] + U[1] * V[1] + U[2] * V[2]; V = n([V[0] - U[0] * d, V[1] - U[1] * d, V[2] - U[2] * d]);
    FX.crescent([this.x, this.y + y, this.z], U, V, r, a, o);
  },
  elimNext() { // the next beat of the combo
    if (Variant.is('l3route', 'B')) return this.elimChase();
    const m = this.elm; m.step++;
    if (m.step < 3) { const e = this.elimPick(m.e); if (!e) return this.elimEnd(); m.e = e; this.target = e; }
    const e = m.e;
    if (m.step < 3) this.faceTo(e.x, e.z);
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw), gy = (x, z) => { const g = World.groundAt(x, z, this.y + 3); return Number.isFinite(g) ? g : this.y; };
    if (m.step === 0) { // in: a low cut that launches them (a raised guard shatters under it)
      const [x, z] = World.clampInside(e.x - dx * 1.4, e.z - dz * 1.4, 0.6); this.elimBlink(x, gy(x, z), z); this.faceTo(e.x, e.z);
      this.anim.play(A.elimLow, 1); const k = strikeT(A.elimLow) || 0.31; // the low draw, held still, and then the cut (Victor: fast, HOLD, cut)
      m.pend = { at: this.stateT + k, fn: () => {
        if (!m.e.alive) return; this.faceTo(m.e.x, m.e.z); const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
        this.elimCleave(m.e, 18, 1.6, 12); Time.freeze(0.035); Cam.punchZoom(-0.05);
        this.elimArc([fz, 0, -fx], [fx, 0.3, fz], 1.9, 3.3, { core: '#ffffff', edge: '#fff0c0', rim: '#ff8a3a', w: 0.42, y: 0.7 }); // across them and up, white hot
        FX.screenFlash(0.18, '#fff2dc');
      } };
      m.at = this.stateT + k + 0.26; return;
    }
    if (m.step === 1) { // above them, and down into the roof
      this.elimBlink(e.x - dx * 0.7, e.y + 1.5, e.z - dz * 0.7); this.faceTo(e.x, e.z);
      this.anim.play(A.elimDown, 1); this.anim.clipT = (strikeT(A.elimDown) || 0.1) - 0.02;
      this.elimCleave(e, 14, 1.5, 0, '#ff5a3a'); this.elimArc([0, 1, 0], [dx, 0, dz], 1.7, 3.0, { y: 0.6, w: 0.55 }); // the red crescent, top to bottom through them
      // (Here a comment hid a downward push, a camera kick and a 30 ms freeze from 10-01; restored as an option on 10-05, the user
      // couldn't tell the difference, so level 3 stays as approved and they're gone.)
      this.vy = -10; m.at = this.stateT + 0.3; return;
    }
    if (m.step === 2) { // beside them on the roof, and back up
      const [x, z] = World.clampInside(e.x - dx * 1.2, e.z - dz * 1.2, 0.6); this.elimBlink(x, gy(x, z), z); this.faceTo(e.x, e.z);
      this.anim.play(A.elimRise, 1); this.anim.clipT = (strikeT(A.elimRise) || 0.12) - 0.02;
      this.elimCleave(e, 14, 1.5, 6); this.elimArc([-dz * 0.6, -0.8, dx * 0.6], [dx * 0.6 + dz * 0.4, 0.55, dz * 0.6 - dx * 0.4], 1.8, 2.6, { y: 0.9, w: 0.5 }); // and back up, low left to high right
      // (and here a 0.36 s beat, gone the same way: without it the rising cut moves straight on)
    }
    if (m.step === 3) { // one more blink (toward the stick if it points somewhere, else in front of them), and the overhead: held, then the slam
      const mv = this.worldMove(Input.stick()), mm = Math.hypot(mv[0], mv[1]);
      if (mm > 0.4) { const [x, z] = World.clampInside(this.x + mv[0] / mm * 2.5, this.z + mv[1] / mm * 2.5, 0.6); this.elimBlink(x, gy(x, z), z); this.yaw = Math.atan2(mv[0], mv[1]); }
      else if (e && e.alive) { const [x, z] = World.clampInside(e.x - dx * (1.5 + e.r * 0.5), e.z - dz * (1.5 + e.r * 0.5), 0.6); /* the blade's tip comes down 1.5 m out: they stand on its edge, not over the sword (CS-163, the user: "on top of my sword rather than infront of it") */ this.elimBlink(x, gy(x, z), z); this.faceTo(e.x, e.z); }
      if (e && e.alive && !e.onGround && !e.cfg.fly) e.vy = Math.min(e.vy, -16); /* the rising cut leaves them 2-3 m up: driven back to the roof in ~0.2 s, so they stand in front of the overhead, not over it (CS-163) */
      this.anim.play(A.elimOver, 1); m.slamAt = this.stateT + 0.5; Cam.punchZoom(0.03); Sound.hush(0.12); Sound.elimRaise();
      FX.keyLight(this.x, this.y + 2.2, this.z, 1.4, '#ffd9a0'); m.at = Infinity; return;
    }
  },
  // Charge level 3, the chase (an option, CS-212). The user, 2026-10-05: "all of it very limited to the area it started in, my hope
  // was a wide cut to launch the enemy off into distance, than tp behind them to launch them in the air, then tp infront above them,
  // accounting for roughly where the enemy's juggling ragdoll would end up and overhead slashing them back into the ground. Make it
  // far more mobile, fast and cool"; and the overhead "looks like she's charging mid air about to slash down... but she's static on
  // the ground". The same four cuts: the wide cut sends them ~8 m; a blink to where they're flying, the rising cut sends them up
  // ~3.7 m; a blink in front of them and above, the overhead raised in the air while they hang; then down with them into the roof.
  elimChase() {
    const m = this.elm; m.step++; m.chase = true;
    if (m.step > 0 && !(m.e && m.e.alive)) { const n = this.elimPick(m.e); if (!n) return this.elimEnd(); m.e = n; }
    const e = m.e, gy = (x, z, y = this.y) => { const g = World.groundAt(x, z, y + 3); return Number.isFinite(g) ? g : y; }, free = (q) => q && q.alive && !q.remote && !q.cfg.fly;
    if (m.step === 0) { // the wide cut: in low, held still, then across them and away
      const fx0 = Math.sin(this.yaw), fz0 = Math.cos(this.yaw), [x, z] = World.clampInside(e.x - fx0 * 1.4, e.z - fz0 * 1.4, 0.6);
      this.elimBlink(x, gy(x, z), z); this.faceTo(e.x, e.z);
      this.anim.play(A.elimLow, 1); const k = strikeT(A.elimLow) || 0.31;
      m.pend = { at: this.stateT + k, fn: () => {
        if (!m.e.alive) return; this.faceTo(m.e.x, m.e.z); const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
        m.stop = 0.075; const struck = this.elimCleave(m.e, 18, 1.6, 4); Time.freeze(0.075); Cam.punchZoom(-0.06); Cam.addTrauma(0.35); // heavy (the user: "considering how strong the hits are, the hit stop would be better")
        // across the screen, the way the blade sweeps (her right) and a little on: sent straight ahead they flew down the camera's
        // line of sight and only seemed to go up (the user, 2026-10-05: "the enemy still only goes up, never further")
        const cr = Cam.right(_v1), side = cr.x * -fz + cr.z * fx >= 0 ? 1 : -1, rx = -fz * side, rz = fx * side, L = Math.hypot(rx * 0.85 + fx * 0.45, rz * 0.85 + fz * 0.45) || 1;
        m.dir = [(rx * 0.85 + fx * 0.45) / L, (rz * 0.85 + fz * 0.45) / L];
        if (free(m.e)) { m.e.vx = m.dir[0] * 24; m.e.vz = m.dir[1] * 24; m.e.vy = Math.max(m.e.vy, 6); } // ~7 m by the time she catches them
        // everyone the cut took goes with them (the user: "I'd expect that the'd get draggedd along too"), a little apart
        for (const o of Enemies.list) if (o !== m.e && o.alive && o.state !== 'spawn' && !struck.includes(o) && Math.abs(o.y - m.e.y) < 3 && Math.hypot(o.x - m.e.x, o.z - m.e.z) < 3 + o.r) { o.takeHit({ dmg: 13, dir: m.dir, power: 1.3, kind: 'slash', launch: 4, breakGuard: true }); struck.push(o); } // and whoever stands by them
        m.group = struck.filter(free); for (const o of m.group) { const k = rand(0.8, 0.95), sp = rand(-0.25, 0.25); o.vx = (m.dir[0] + m.dir[1] * sp) * 24 * k; o.vz = (m.dir[1] - m.dir[0] * sp) * 24 * k; o.vy = Math.max(o.vy, rand(5, 7)); }
        m.flyUntil = this.stateT + 0.42; FX.shockwave(m.e.x, m.e.y + 1, m.e.z, 0.9, 1.4);
        this.elimArc([fz, 0, -fx], [fx, 0.3, fz], 2.2, 3.6, { core: '#ffffff', edge: '#fff0c0', rim: '#ff8a3a', w: 0.5, y: 0.7 }); // wide, white hot
        FX.screenFlash(0.18, '#fff2dc');
      } };
      m.at = this.stateT + k + 0.42; return;
    }
    const d = m.dir || [Math.sin(this.yaw), Math.cos(this.yaw)];
    if (m.step === 1) { // behind them, where they're flying to: the rising cut sends them up
      const ex = e.x + e.vx * 0.08, ez = e.z + e.vz * 0.08, [x, z] = World.clampInside(ex + d[0] * 1.5, ez + d[1] * 1.5, 0.6);
      this.elimBlink(x, gy(x, z), z); this.faceTo(e.x, e.z);
      this.anim.play(A.elimRise, 1); this.anim.clipT = (strikeT(A.elimRise) || 0.12) - 0.02;
      m.stop = 0.065; this.elimCleave(e, 14, 1.5, 0); const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      if (free(e)) { e.vx = e.vz = 0; e.vy = 15; }
      for (const o of m.group || []) if (free(o) && Math.hypot(o.x - e.x, o.z - e.z) < 4.5) { o.vx = (e.x - o.x) * 1.5; o.vz = (e.z - o.z) * 1.5; o.vy = rand(13, 16); } // up with them, drawn in toward them
      FX.slashLine(e.x, gy(e.x, e.z), e.z, e.x, gy(e.x, e.z) + 5, e.z, { color: [2.2, 1.8, 1.1], width: 0.12, life: 0.35 }); FX.slashLine(e.x, gy(e.x, e.z), e.z, e.x, gy(e.x, e.z) + 5, e.z, { color: '#ffffff', width: 0.03, life: 0.25 }); // a pillar of light up the cut
      this.elimArc([-fz * 0.6, -0.8, fx * 0.6], [fx * 0.6 + fz * 0.4, 0.55, fz * 0.6 - fx * 0.4], 1.8, 2.6, { y: 0.9, w: 0.5 }); // low left to high right
      Cam.kickDir(0, 1, 0, 0.7); Time.freeze(0.065); Cam.addTrauma(0.3);
      m.at = this.stateT + 0.26; return;
    }
    // in front of them and above, where they'll be a beat from now: the overhead, raised in the air, while they hang
    const T = 0.1, ey = e.y + (e.vy || 0) * T - 15 * T * T, [x, z] = World.clampInside(e.x - d[0] * 1.1, e.z - d[1] * 1.1, 0.6);
    this.elimBlink(x, Math.max(ey + 1.3, gy(x, z) + 2.2), z); this.faceTo(e.x, e.z);
    this.anim.play(A.elimOver, 1); Cam.punchZoom(0.03); Sound.elimRaise(); // (no hush here: the user heard the sound cut out before the last hit)
    FX.keyLight(this.x, this.y + 2.2, this.z, 1.4, '#ffd9a0'); FX.ring(this.x, this.y + 0.8, this.z, 0.2, 2.2, { color: '#ffd9a0', life: 0.3, thick: 0.05 });
    m.step = 3; m.stop = 0.11; m.hoverEnd = this.stateT + 0.26; m.falling = false; m.slamAt = Infinity; m.at = Infinity;
  },
  elimChaseFall(dt) { // the chase's overhead: held in the air over them, then down with them into the roof
    const m = this.elm, e = m.e, ok = e && e.alive && !e.remote;
    const grp = (m.group || []).filter((o) => o.alive && !o.remote && o !== e && Math.hypot(o.x - e.x, o.z - e.z) < 4);
    if (!m.falling) {
      this.vx = this.vz = this.vy = 0; if (ok) { e.freezeFor(0.05); e.vy = 0; } for (const o of grp) { o.freezeFor(0.05); o.vy = 0; o.vx = o.vz = 0; }
      if (this.stateT >= m.hoverEnd) { m.falling = true; this.anim.clipT = Math.max(this.anim.clipT, (strikeT(A.elimOver) || 0.5) - 0.07); Cam.punchZoom(-0.04); }
      return;
    }
    this.vy = -36; this.vx = this.vz = 0; this.move(dt);
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    if (ok) { const g = World.groundAt(e.x, e.z, e.y + 1), ox = this.x + dx * 1.1 - e.x, oz = this.z + dz * 1.1 - e.z; e.freezeFor(0.05); e.x += ox; e.z += oz; e.y = Math.max(Number.isFinite(g) ? g : 0, Math.min(e.y, this.y - 0.6)); // under the blade, never lifted to it
      for (const o of grp) { const g2 = World.groundAt(o.x, o.z, o.y + 1); o.freezeFor(0.05); o.x += ox; o.z += oz; o.y = Math.max(Number.isFinite(g2) ? g2 : 0, Math.min(o.y, this.y - 0.6)); } } // the others come down with them
    if (this.stateT % 0.03 < dt) FX.ghost(this, '#e8f6ff', 0.3, 0.15);
    if (this.onGround || this.stateT > m.hoverEnd + 0.7) this.elimSlam();
  },
  elimSlam() { // the roof erupts under the blade, and it takes everyone around: the move's one ink frame
    const m = this.elm, e = m.e, dx = Math.sin(this.yaw), dz = Math.cos(this.yaw), x = this.x + dx * 1.5, z = this.z + dz * 1.5, y = this.y; // where the tip lands
    const R = 6, R2 = 9; let n = 0; // full blow within 6 m of the blade; the shock past it to 9 m
    if (e && e.alive && Math.hypot(e.x - x, e.z - z) < R + e.r) e.frozenT = 0;
    for (const o of Enemies.list) {
      if (!o.alive || o.state === 'spawn' || Math.abs(o.y - y) > 4) continue;
      const ox = o.x - x, oz = o.z - z, d = Math.hypot(ox, oz) || 1;
      if (d < R + o.r) {
        if (o.onGround || o === e) o.y = Math.max(y, Math.min(o.y, y + 0.4));
        if (o === e) this.elimHit(o, 36, 3, 4, '#ffffff'); else o.takeHit({ dmg: 36, dir: [ox, oz], power: 3, kind: 'slash', launch: 7, breakGuard: true });
        if (o.alive) { const k = 14 * (1 - d / (R + 2)); o.vx = ox / d * k + dx * 4; o.vz = oz / d * k + dz * 4; }
        n++;
      } else if (d < R2 + o.r) { o.takeHit({ dmg: 12, dir: [ox, oz], power: 1.2, kind: 'slash', launch: 4, breakGuard: true }); if (o.alive) { o.vx = ox / d * 7; o.vz = oz / d * 7; } n++; }
    }
    this.groundSlam(2.5, [dx, dz], true); Breakables.blast(x, y, z, R, 5); Destruct.hit(x, y + 1, z, 3.5, 5); Destruct.crater(x, y, z, 2.6); // level 3 leaves its mark (CS-121)
    this.elimArc([0, 1, 0], [dx, 0, dz], 1.5, 2.0, { y: 0.9, w: 0.9, life: 0.6, sweep: 0.05 }); // the blade's path stands up off the roof: a red crescent, held
    m.wall = { x, y, z, sx: -dz, sz: dx, until: this.stateT + 0.5 };
    FX.ring(x, y + 0.06, z, 0.5, R, { color: '#ffd9a0', life: 0.3, thick: 0.12, ground: true, ease: 'outQuart' }); // the reach, drawn: where it took them
    FX.ring(x, y + 0.04, z, 1, R2, { color: '#ff5a2a', life: 0.55, thick: 0.05, ground: true });
    FX.shockwave(x, y + 0.5, z, 1, 1.6);
    FX.impactFrame(x, y + 0.6, z, { dur: 0.1, mode: 'parry', color: COL.gold });
    FX.burst(x, y + 0.2, z, 40, { dir: [0, 1, 0], spread: 1, speed: [5, 16], colors: ['#ffe2b0', '#ff8a3a', '#ff3a20'], life: [0.2, 0.7], grav: 14 }); // the eruption: amber and flame off the roof
    for (let i = 0; i < 14; i++) { const a = rand(0, TAU), sp = rand(6, 13); FX.shard(x + Math.cos(a) * 0.6, y + 0.1, z + Math.sin(a) * 0.6, Math.cos(a) * sp, rand(5, 11), Math.sin(a) * sp, { size: rand(0.12, 0.26), color: '#2a2230', life: 1.3, grav: 24 }); } // slabs of roof, thrown out to the edge of the reach
    for (let i = 0; i < 24; i++) FX.ember(x + rand(-1.5, 1.5), y + 0.1, z + rand(-1.5, 1.5), { vy: rand(2, 6), life: rand(0.6, 1.4), color: chance(0.5) ? '#ffb070' : '#ff5a2a' });
    Decals.add(x, z, y, { kind: 'scorch', size: 3.4, color: '#050304', alpha: 0.95, heat: 1.2, cool: 0.25, life: 45 });
    Time.freeze(m.chase ? 0.11 : 0.055); Cam.snapKick(1, 0, 0.03); Cam.addTrauma(m.chase ? 0.8 : 0.6); Sound.elimSlam(n, 0.06 * Settings.get('hitstop')); // (the chase lands harder: a longer stop)
    m.done = true; m.endAt = this.stateT + 0.5;
  },
  elimEnd() { if (this.state === 'elim') { this.state = 'free'; this.anim.setProc(procIdle, 0.25); } this.elm = null; },
  stateElim(dt) {
    const m = this.elm; if (!m) return this.elimEnd();
    if (Input.peek('jump', 0.12) && this.onGround) return this.elimEnd(); // out at any beat: the jump is free's to take (a dash is moveInput's, which leaves through leaveMoveState)
    this.hyperarmor = Math.max(this.hyperarmor, 0.1); // mid-combo, a blow still hurts but can't stop it
    if (m.pend && this.stateT >= m.pend.at) { const f = m.pend.fn; m.pend = null; f(); }
    else if (m.pend) { if (m.e.alive) m.e.freezeFor(0.05); return; } // the held draw: still, and so are they
    if (m.chase && m.step === 3 && !m.done) return this.elimChaseFall(dt);
    if (m.chase && m.step === 0 && m.flyUntil && this.stateT < m.flyUntil && this.stateT % 0.03 < dt) for (const o of [m.e, ...(m.group || [])]) if (o && o.alive) { FX.ghost(o, '#ffd9a0', 0.35, 0.16); if (o.onGround) FX.dust(o.x, o.y, o.z, 2, { dir: [-o.vx, -o.vz], speed: 3, size: [0.3, 0.6] }); } // the flight leaves a trail, and a skid where they touch the roof
    if (m.step === 3 && !m.done) { // the overhead walks while it's held: the stick carries you (5 m/s) and turns the blade's aim
      const mv = this.worldMove(Input.stick()), mm = Math.hypot(mv[0], mv[1]);
      this.vx = approach(this.vx, mm > 0.2 ? mv[0] / Math.max(1, mm) * 5 : 0, 40 * dt); this.vz = approach(this.vz, mm > 0.2 ? mv[1] / Math.max(1, mm) * 5 : 0, 40 * dt);
      if (mm > 0.2) this.yaw += wrapAngle(Math.atan2(mv[0], mv[1]) - this.yaw) * Math.min(1, 10 * dt);
      this.gravity(dt); this.move(dt);
    } else if (m.step === 1 || m.step === 0) { this.gravity(dt); this.move(dt); } else { this.vx = approach(this.vx, 0, 60 * dt); this.vz = approach(this.vz, 0, 60 * dt); this.gravity(dt); this.move(dt); }
    if (m.step === 3) {
      if (!m.done && this.stateT < m.slamAt) { if (m.e && m.e.alive && Math.hypot(m.e.x - this.x, m.e.z - this.z) < 4) { if (m.e.onGround || m.e.cfg.fly) m.e.freezeFor(0.05); else { m.e.vx = 0; m.e.vz = 0; } } /* held where they stand, but one still up from the rising cut drops back to its feet first: frozen in the air it hung over the falling blade (CS-163) */ if (chance(dt * 20)) { const J = this.J; FX.spark(J.tip.x, J.tip.y, J.tip.z, rand(-1, 1), rand(0, 2), rand(-1, 1), { color: '#ffd9a0', life: 0.2 }); } return; } // the hold
      if (!m.done) return this.elimSlam();
      if (m.wall && this.stateT < m.wall.until) { const W = m.wall; for (let i = 0; i < 3; i++) { const o = rand(-1.6, 1.6); FX.spark(W.x + W.sx * o + rand(-0.3, 0.3), W.y + rand(0, 0.4), W.z + W.sz * o + rand(-0.3, 0.3), rand(-1, 1), rand(5, 12), rand(-1, 1), { color: pick(['#ff3a20', '#ff8a3a', '#ffd0a0', '#ff3a8a']), life: rand(0.25, 0.6), grav: 4, len: 0.08 }); } } // the burning wall the blade left: sparks streaming up off the cut for half a second
      if (this.stateT >= m.endAt) this.elimEnd();
      return;
    }
    if (this.stateT < m.at) return;
    if (m.press) { // Press each: the next blink waits for you (up to half a second); miss it and the combo ends here
      if (Input.take('attack', 0.3)) return this.elimNext();
      if (this.stateT > m.at + 0.5) { const c = m.e.center; FX.text(c[0], c[1] + 1.4, c[2], 'MISSED', { size: 12, color: '#8a8290', life: 0.5 }); return this.elimEnd(); }
      return;
    }
    this.elimNext();
  },
  // Charge level 3: a crescent of light off the blade. If it finds someone, a press puts you behind them.
  fireBeam() {
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    this.state = 'attack'; this.stateT = 0; this.attack = { def: { ...ATTACKS.s1, active: [9, 9], cancel: 0.3 }, key: 'beam', t: 0, hits: new Set(), swung: true, lungeV: 0 };
    this.anim.play(A.slash1, 1.3);
    (this.beams ||= []).push({ x: this.x + dx * 0.8, y: this.y + 1.1, z: this.z + dz * 0.8, dx, dz, t: 0, hit: new Set(), found: null });
    Sound.bladeBeam(); Time.freeze(0.03); Cam.addTrauma(0.3); Cam.kickDir(-dx, 0, -dz, 1.2); this.squash(0.9);
    FX.slashLine(this.x - dz, this.y + 1.1, this.z + dx, this.x + dz, this.y + 1.1, this.z - dx, { color: '#fff3c8', width: 0.08, life: 0.2 });
  },
  updateBeams(dt) {
    if (!this.beams) return;
    for (const b of this.beams) {
      const px = b.x, pz = b.z; b.t += dt; b.x += b.dx * 48 * dt; b.z += b.dz * 48 * dt;
      for (const e of Enemies.list) {
        if (!e.alive || b.hit.has(e) || e.state === 'spawn') continue;
        if (segDist2D(px, pz, b.x, b.z, e.x, e.z) < 1.5 + e.r && Math.abs(e.y + 1 - b.y) < 2) {
          b.hit.add(e); e.takeHit({ dmg: 45, dir: [b.dx, b.dz], power: 1.8, kind: 'slash' }); const c = e.center;
          FX.burst(c[0], c[1], c[2], 20, { dir: [b.dx, 0.2, b.dz], spread: 0.8, speed: [5, 14], colors: ['#fff3c8', COL.gold], life: [0.1, 0.35] }); Sound.say('beamHit', { pan: panOf(e.x, e.z), power: 1.8 });
          if (!b.found && e.alive) { b.found = e; this.beamFollow = { e, t: 0.9 }; FX.text(c[0], c[1] + 1.3, c[2], `${Input.label('attack')} · BLINK`, { size: 13, color: '#fff3c8', life: 0.8, pop: 1.1 }); }
        }
      }
      Threats.cutAlong(px, pz, b.x, b.z, this.y); Destruct.line(px, pz, b.x, b.z, b.y, 0.8, 4, true); // level 3's beam cuts through walls
    }
    this.beams = this.beams.filter((b) => b.t < 0.5);
  },
  drawBeams() { // a crescent, bowed forward, with a fading trail
    if (!this.beams) return;
    for (const b of this.beams) {
      const px = -b.dz, pz = b.dx, a = 1 - b.t / 0.5;
      for (let tr = 0; tr < 3; tr++) {
        const back = tr * 0.9, cx = b.x - b.dx * back, cz = b.z - b.dz * back, al = a * (1 - tr * 0.3);
        let prev = null;
        for (let k = -1; k <= 1.001; k += 0.25) { const q = [cx + px * k * 1.5 + b.dx * (1 - k * k) * 0.6, b.y + k * 0.15, cz + pz * k * 1.5 + b.dz * (1 - k * k) * 0.6]; if (prev) { FX.beamQuad(prev[0], prev[1], prev[2], q[0], q[1], q[2], (0.34 - Math.abs(k) * 0.2) * (1 - tr * 0.25), tr ? '#ffd27a' : '#fff3c8', al); } prev = q; }
      }
      FX.keyLight(b.x, b.y, b.z, 1 * a, '#fff3c8');
    }
  },
  // The blink: behind them faster than they can turn (it isn't a teleport, just nearly). Low on health, a finisher; otherwise up they go.
  // ── finishers (GDD 3.5) ──
  // An opened (posture-broken) enemy in reach: attack finishes it. Three beats: to half, to 1 HP, then the
  // kill. It never locks you in: a dash, a jump, a parry or a hit ends it at once, and whatever beats
  // landed stay landed (so a cancel at the last moment leaves them at 1 HP). Bosses take a chunk instead.
  isOpen(e) { return e && e.alive && (e.remote ? e.netBroken : e.state === 'broken'); },
  finishTarget() {
    const cands = [this.target, ...Enemies.list];
    for (const e of cands) {
      if (!this.isOpen(e)) continue;
      const dx = e.x - this.x, dz = e.z - this.z, d = Math.hypot(dx, dz);
      if (d > 3.6 || Math.abs(e.y - this.y) > 1.5) continue;
      if (e !== this.target && d > 1.2 && (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / d < 0.2) continue;
      return e;
    }
    return null;
  },
  startFinisher(e) {
    this.state = 'finisher'; this.stateT = 0; this.attack = null; this.stopSprint();
    let dx = this.x - e.x, dz = this.z - e.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    // one of the townsfolk gets one cut, not the flurry (the user, 2026-09-29: "The mercy kill should be one hit, not a flurry right?")
    const mercy = e.faction !== 'alien' && !(e.opts && e.opts.boss) && !e.cfg.boss;
    this.fin = { e, from: [this.x, this.z], to: [e.x + dx * 1.25 * e.scale, e.z + dz * 1.25 * e.scale], beat: mercy ? 2 : 0, mercy };
    this.faceTo(e.x, e.z); Sound.say('finisherStep'); FX.ghost(this, '#fff3c8', 0.45, 0.3);
  },
  // The finisher (presentation pass; the user: finishers "nice, albeit not very satisfying"): ta-ta … TAAN.
  // Two quick cuts, then a held draw in the dark with the air sucked out, then the kill, and the body stays
  // standing, whole, until the sheath's chin: they find out after.
  stateFinisher(dt) {
    const f = this.fin, e = f.e, u = Ease.outCubic(Math.min(1, this.stateT / 0.06));
    if (this.parryWin > 0 || Input.peek('jump', 0.05)) { this.state = 'free'; this.fin = null; return; } // cancelled: what landed stays
    this.x = lerp(f.from[0], f.to[0], u); this.z = lerp(f.from[1], f.to[1], u); this.vx = this.vz = 0; this.move(0);
    if (this.stateT < 0.07 && this.stateT - (f.ghostAt ?? -1) > 0.015) { f.ghostAt = this.stateT; FX.ghost(this, '#fff3c8', 0.4, 0.2); }
    if (!e.alive && f.beat < 3) { this.state = 'free'; this.fin = null; return; }
    if (f.beat < 3) this.faceTo(e.x, e.z);
    const BEATS = f.mercy ? [0, 0, 0.42] : [0.08, 0.2, 0.58], boss = !!(e.opts && e.opts.boss) || !!e.cfg.boss; // mercy: one breath, one cut
    if (!f.wh && !f.mercy && this.stateT >= BEATS[1] - 0.04) { f.wh = true; Sound.say('finisherSwing'); }
    if (!f.drawn && f.beat >= 2 && this.stateT >= (f.mercy ? 0.08 : 0.3)) { // the held draw: dark and quiet, only the blade and their rim lit
      f.drawn = true; this.anim.play(A.finDraw, 1);
      FX.blackout(0.36); Sound.hush(0.24); const J = this.J; FX.keyLight(J.tip.x, J.tip.y, J.tip.z, 1.5, '#fff3c8');
      e.hitFlash = 0.8; Cam.punchZoom(0.04);
    }
    while (f.beat < 3 && this.stateT >= BEATS[f.beat]) {
      const i = f.beat++, last = i === 2, mult = this.isOpen(e) ? 2 : 1; // an opened enemy takes double: the numbers are halved to land where they should
      const want = boss ? e.maxHp * (last ? 0.12 : 0.06) : last ? e.hp + 5 : Math.max(0, e.hp - (i === 0 ? e.maxHp * 0.5 : 1));
      const clp = i === 0 ? A.slash1 : i === 1 ? A.slash2 : A.slash3; this.anim.play(clp, last ? 1.25 : 1.6); this.anim.clipT = (strikeT(clp) || 0) + 0.008; // held on the contact frame
      const c = e.center, dx = Math.sin(this.yaw), dz = Math.cos(this.yaw), s = last ? 1.9 : 1.3, up = i === 1 ? 1 : -1;
      if (f.mercy) { // one clean, level line and a few pale motes: no spray, no gold
        FX.slashLine(c[0] - dz * 1.6, c[1] + 0.15, c[2] + dx * 1.6, c[0] + dz * 1.6, c[1] + 0.1, c[2] - dx * 1.6, { color: '#e8f6ff', width: 0.05, life: 0.7 });
        FX.burst(c[0], c[1], c[2], 8, { speed: [1, 3], colors: ['#e8f6ff', '#cfefff'], life: [0.3, 0.7], grav: -1 });
      } else {
        FX.slashLine(c[0] - dz * s, c[1] - up * 0.7, c[2] + dx * s, c[0] + dz * s, c[1] + up * 0.7, c[2] - dx * s, { color: '#fff', width: last ? 0.1 : 0.06, life: last ? 0.45 : 0.22 });
        FX.burst(c[0], c[1], c[2], last ? 30 : 12, { speed: [3, last ? 14 : 8], colors: ['#fff', COL.gold, e.cfg.rim], life: [0.1, 0.4] });
      }
      const soft = last && !boss && e.faction !== 'alien'; // a mercy kill: the plain cut, not the finisher's crash
      if (soft) Sound.mercyCut(); else if (last) Sound.finisherKill(0.14 * Settings.get('hitstop')); else Sound.finisherBeat(i); Cam.kickDir(dx, 0, dz, last ? (soft ? 0.4 : 0.9) : 0.4); Cam.addTrauma(last ? (soft ? 0.15 : 0.5) : 0.18);
      Cam.snapKick(1, 0, last ? 0.03 : 0.012); this.ribbonKick([dx, 0.2, dz], last ? 0.14 : 0.07);
      Time.freeze(last ? 0.14 : 0.05);
      const mercy = last && !boss && e.faction !== 'alien', alien = e.faction === 'alien';
      if (mercy) { // one of the townsfolk: no colour, no crash, the cut and the dark (the user: "quietly and softly put down")
        Sound.hush(0.2);
      } else if (last) { // the kill: a crimson flash into ink (an alien's own green), and gold scratches hang where the cuts went
        FX.impactFrame(c[0], c[1], c[2], { dur: alien ? 0.09 : 0.06, mode: 'color', color: '#ff2440' }); FX.impactFrame(c[0], c[1], c[2], { dur: alien ? 0.2 : 0.12, mode: 'parry', color: COL.gold, chain: true });
        if (alien) { FX.ink(c[0], c[1], c[2], 70, { dir: [dx, 0.5, dz], spread: 1.4, speed: [4, 14], size: [0.04, 0.14], color: BLOOD, accent: BLOOD_HI }); FX.floodTo('#3a0610', 0.5); FX.slashLine(c[0] + dz * 1.8, c[1] + 1.2, c[2] - dx * 1.8, c[0] - dz * 1.8, c[1] - 1.2, c[2] + dx * 1.8, { color: '#ff5060', width: 0.09, life: 0.5 }); } // the brutal one: their insides everywhere, and the second cut across the first
        FX.zoomBlur(c[0], c[1], c[2], 0.6); for (let k = 0; k < 3; k++) FX.slashLine(c[0] + rand(-1, 1), c[1] + rand(-1, 1), c[2] + rand(-1, 1), c[0] + rand(-1, 1), c[1] + rand(-1, 1), c[2] + rand(-1, 1), { color: COL.gold, width: 0.04, life: 0.5 });
      }
      if (want > 0) {
        if (last && !boss) { e.freezeFor(0.6); e.hitFlash = 1; (this.pendingCuts || (this.pendingCuts = [])).push({ e, t: 0.45, dir: [dx, dz], c, mercy }); } // they find out after
        else e.takeHit({ dmg: want / mult, dir: [dx, dz], power: last ? 3 : 0.4, kind: 'finisher', launch: last ? 6 : 0 });
      }
    }
    if (this.stateT > 1.05) { this.state = 'free'; this.fin = null; }
  },
  // A kill that lands after the cut: the body stands whole, the sheath chins, then it falls apart. Kept at the
  // hero's level so a cancel can't lose it.
  // Small things the body does on its own: the chiburi flick after a fight, a glance round when nothing is happening
  details(dt) {
    const idle = this.state === 'free' && this.onGround && Math.hypot(this.vx, this.vz) < 0.5 && !this.guarding;
    if (this.chiburiAt && this.time >= this.chiburiAt) {
      this.chiburiAt = 0;
      if (idle || (this.state === 'free' && this.onGround)) {
        this.anim.playOverlay(A.chiburi); const J = this.J, s = Math.sin(this.yaw + 1.2), c = Math.cos(this.yaw + 1.2);
        setTimeout(() => { const t = this.J.tip; for (let i = 0; i < 9; i++) FX.spark(t.x, t.y, t.z, s * rand(3, 7), rand(-1, 2), c * rand(3, 7), { color: '#3a0612', life: 0.45, grav: 22, width: 0.03, add: false }); Sound.say('chiburi'); }, 70); // the drops flung off the edge
      }
    }
    this.idleT = idle ? (this.idleT || 0) + dt : 0;
    if (this.idleT > 5.5 && !Enemies.list.some((q) => q.alive && Math.hypot(q.x - this.x, q.z - this.z) < 14)) { this.idleT = -rand(2, 5); this.anim.playOverlay(A.glance); }
  },
  updatePendingCuts(dt) {
    if (!this.pendingCuts || !this.pendingCuts.length) return;
    for (const p of this.pendingCuts) {
      p.t -= dt; const e = p.e;
      if (!p.clicked && p.t <= 0.15) { p.clicked = true; Sound.say('sheath', { v: 'finisher' }); }
      if (p.t <= 0) {
        p.done = true; if (!e.alive) continue;
        e.frozenT = 0;
        if (p.mercy) { e.putDown(p.dir); Touch.haptic('parry'); continue; } // laid down, not cut apart
        if (e.faction === 'alien') Sound.brutalTear(); else Sound.say('killLine', { n: 2 }); // the brutal one tears (the user, 2026-10-01: its sound was "not great")
        e.takeHit({ dmg: e.hp + 5, dir: p.dir, power: 3, kind: 'finisher', launch: e.faction === 'alien' ? 12 : 6 });
        // (the 斬 is gone, the user, 2026-09-29: "take the random japnese kanji off ... it's not Edo period japan")
        const alien = e.faction === 'alien';
        FX.floodTo(alien ? '#3a0610' : '#ff2440', alien ? 0.6 : 0.35); Cam.addTrauma(alien ? 0.75 : 0.3); Touch.haptic('finisher');
        if (alien) { Time.freeze(0.055); Cam.snapKick(1, 0, 0.04); Cam.kickDir(p.dir[0], -0.3, p.dir[1], 1.2); FX.impactFrame(p.c[0], p.c[1], p.c[2], { dur: 0.06, mode: 'color', color: '#ff2440' }); } // the body comes apart: a jolt you feel
      }
    }
    this.pendingCuts = this.pendingCuts.filter((p) => !p.done);
  },
  startBlink(e) {
    this.beamFollow = null; this.state = 'blink'; this.stateT = 0; this.attack = null;
    let dx = e.x - this.x, dz = e.z - this.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    this.blk = { e, from: [this.x, this.z], to: [e.x + dx * 1.6, e.z + dz * 1.6] };
    FX.slashLine(this.x, this.y + 1, this.z, this.blk.to[0], this.y + 1, this.blk.to[1], { color: '#fff3c8', width: 0.06, life: 0.3 });
    Sound.say('blink'); FX.ghost(this, '#fff3c8', 0.5, 0.35);
  },
  stateBlink(dt) {
    const b = this.blk, e = b.e, u = Math.min(1, this.stateT / 0.08);
    this.x = lerp(b.from[0], b.to[0], u); this.z = lerp(b.from[1], b.to[1], u); this.vx = this.vz = 0; this.move(0);
    if (u < 1) return;
    if (!b.done) {
      b.done = true; this.faceTo(e.x, e.z);
      if (!e.alive) { this.state = 'free'; return; }
      const low = e.hp <= e.maxHp * 0.35, dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
      if (low) { // the finisher: one cut, and they find out after
        this.anim.play(A.slash3, 1.3); Time.freeze(0.1);
        FX.impactFrame(e.x, e.y + 1.1, e.z, { dur: 0.14, mode: 'parry', color: COL.gold }); FX.zoomBlur(e.x, e.y + 1, e.z, 0.6);
        const c = e.center; FX.slashLine(c[0] - dz * 1.6, c[1] + 1, c[2] + dx * 1.6, c[0] + dz * 1.6, c[1] - 1, c[2] - dx * 1.6, { color: '#fff', width: 0.1, life: 0.4 });
        e.takeHit({ dmg: e.hp + 1, dir: [dx, dz], power: 3, kind: 'slash', launch: 6 }); Sound.say('killLine', { n: 1 }); Cam.addTrauma(0.6);
      } else { // not yet: up they go, and the follow is open
        this.target = e; this.startAttack('launcher', null); return;
      }
    }
    if (this.stateT > 0.45) this.state = 'free';
  },
  launchCut(L, d, dmg, riposte) {
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    this.iaiPath = { x0: this.x, z0: this.z, L, done: false, victims: [], dx, dz, dmg, riposte };
    this.state = 'iai'; this.stateT = 0;
    this.vx = dx * d / 0.1; this.vz = dz * d / 0.1; this.vy = 0;
    this.dashIframes = 0.12;
    this.anim.play(A.iaiRelease, 1);
    Sound.say('release', { L });
    Time.freeze(0.03); Cam.addTrauma(0.2 + L * 0.08); Cam.punchZoom(0.02 * L);
    FX.slashLine(this.x, this.y + 1.1, this.z, this.x + dx * (d + 1), this.y + 1.1, this.z + dz * (d + 1), { color: '#fff', width: 0.05 + L * 0.02, life: 0.35 });
  },
  stateIai(dt) {
    const p = this.iaiPath;
    if (this.stateT < 0.1) {
      this.move(dt);
      if (Math.floor(this.stateT / 0.015) !== Math.floor((this.stateT - dt) / 0.015)) FX.ghost(this, p.L >= 3 ? COL.gold : '#cfefff', 0.5, 0.25);
      for (const e of Enemies.list) {
        if (!e.alive || p.victims.includes(e)) continue;
        const d = segDist2D(p.x0, p.z0, this.x, this.z, e.x, e.z);
        if (d < 1.3 + e.r && Math.abs(e.y - this.y) < 1.6) { p.victims.push(e); e.freezeFor(0.3); }
      }
      Threats.cutAlong(p.x0, p.z0, this.x, this.z, this.y);
    } else {
      this.vx = approach(this.vx, 0, 200 * dt); this.vz = approach(this.vz, 0, 200 * dt); this.gravity(dt); this.move(dt);
      if (!p.done && this.stateT > 0.32) {
        p.done = true; // the delayed cut — they only find out now
        if (p.victims.length) {
          Sound.say('killLine', { n: p.victims.length });
          Time.freeze(0.08); Cam.addTrauma(0.3 + p.L * 0.1); FX.screenFlash(0.15); FX.chroma = 0.8;
          for (const e of p.victims) {
            const cx = e.x, cy = e.y + 1.1 * e.scale, cz = e.z, a = rand(-0.6, 0.6), rr = 1.2;
            FX.slashLine(cx - p.dz * rr, cy - a, cz + p.dx * rr, cx + p.dz * rr, cy + a, cz - p.dx * rr, { color: '#fff', width: 0.07, life: 0.3 });
            e.takeHit({ dmg: p.dmg, dir: [p.dx, p.dz], power: 1 + p.L * 0.5, kind: 'iai' });
            if (p.riposte && e.alive && e.state !== 'broken') { e.posture += 2; if (e.posture >= e.postureMax) e.breakPosture(); }
          }
        }
      }
      if (this.anim.done || this.stateT > 0.72) { this.state = 'free'; this.anim.setProc(procIdle, 0.15); }
    }
  },
});
