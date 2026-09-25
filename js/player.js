// ─── Counterstance 3D · the one who answers ─────────────────────────────────
'use strict';

// Movement constants live in movement.js (MV). These are the fighting ones.
const PL = {
  // Every dash opens the dodge window (Ashina's rule, NieR's feel): a blow that
  // would have landed inside it is read, not taken. The world slows and greys
  // for a beat, and an attack inside that beat cuts back through whoever swung.
  DODGE_WIN: 0.16, DODGE_REWARD: 0.9, DODGE_SLOW: 0.3, RIPOSTE_DMG: 34,
  IAI_LEVELS: [0.25, 0.65, 1.15], IAI_DIST: [0, 4, 7, 10.5], IAI_DMG: [0, 30, 55, 95],
  GATHER_LEVELS: (() => { const a = [0.45]; let inc = 0.65; for (let i = 0; i < 30; i++) { a.push(a[a.length - 1] + inc); inc += 0.18; } return a; })(),
};
[A.land, A.chiburi, A.parryMid, A.parryHigh, A.parryLow].forEach((c) => (c.soft = true));

// hit sectors: range (m), half-angle (deg), damage
const ATTACKS = {
  s1: { clip: 'slash1', active: [0.09, 0.17], range: 2.4, half: 72, dmg: 12, lunge: 5.5, cancel: 0.23, power: 1 },
  s2: { clip: 'slash2', active: [0.08, 0.16], range: 2.4, half: 72, dmg: 12, lunge: 6, cancel: 0.23, power: 1 },
  s3: { clip: 'slash3', active: [0.16, 0.26], range: 2.8, half: 50, dmg: 24, lunge: 8, cancel: 0.42, power: 1.8 },
  air: { clip: 'airSlash', active: [0.08, 0.17], range: 2.3, half: 80, dmg: 14, lunge: 0, cancel: 0.2, power: 1 },
  // out of a slide: a rising cut that keeps the slide's speed and lifts them off their feet
  slideCut: { clip: 'slash2', active: [0.06, 0.16], range: 2.7, half: 75, dmg: 16, lunge: 0, cancel: 0.3, power: 1.3, launch: 8, carry: true },
};

const Player = {
  x: 0, y: 0, z: 8, vx: 0, vy: 0, vz: 0, yaw: Math.PI, r: 0.35, h: 1.8,
  onGround: true, wasGround: true, coyote: 0, airJumps: 1, airDash: 1, dashCD: 0,
  state: 'free', stateT: 0, hp: 100, maxHp: 100,
  parryWin: 0, rust: 0, caught: false, rustFlash: 0,
  guarding: false, guardShake: 0, iframes: 0, dashIframes: 0, dodgeWin: 0, dodgeCredited: false, dodgeRewardT: 0, riposteTarget: null,
  sprint: false, slideCD: 0, wallCD: 0, wallN: null, wallBox: null, wallT: null, wallSpeed: 0, wallRoll: 0, mantle: null, backstep: false,
  attack: null, combo: 0, comboQueued: false, attackDownAt: -1, attackHeld: false,
  iaiT: 0, iaiLevel: 0, iaiPath: null, gatherT: 0, gatherLevel: 0, releaseQueued: false,
  dashDir: [0, 1], jumpCut: false, flipT: 0, runPhase: 0, time: 0, accelLean: 0, prevVy: 0,
  anim: null, build: BUILD.player, J: null, fig: null, scale: 1,
  scarf: null, hair: null, tails: null, ribbons: null, smear: null,
  bladeFlash: 0, parrySide: 0, lastParryAt: -9, hyperarmor: 0, visible: true, target: null, wall: null,

  init(x, z) {
    this.x = x; this.y = 0; this.z = z; this.vx = this.vy = this.vz = 0; this.yaw = Math.PI;
    this.state = 'free'; this.stateT = 0; this.hp = this.maxHp;
    this.parryWin = 0; this.rust = 0; this.iframes = 0; this.dashIframes = 0; this.dodgeWin = 0; this.dodgeRewardT = 0; this.riposteTarget = null;
    this.onGround = true; this.resetMove();
    this.attack = null; this.combo = 0; this.gatherT = 0; this.gatherLevel = 0; this.releaseQueued = false;
    this.hyperarmor = 0; this.visible = true; this.guarding = false; this.target = null;
    this.anim = new Animator(); this.anim.setProc(procIdle, 0.001);
    if (!this.fig) {
      this.fig = new Figure(this.build, { rim: '#efe8d8', weapon: 'katana', accessories: ['headband'] });
      this.J = newJoints();
      this.scarf = new Rope3(11, 0.085, x, 1.5, z); this.hair = new Rope3(5, 0.07, x, 1.7, z);
      this.tails = [new Rope3(5, 0.1, x, 0.9, z), new Rope3(5, 0.1, x, 0.9, z)];
      this.ribbons = { scarf: new Ribbon(11, 0.12, 0.04, '#f2efe6'), hair: new Ribbon(5, 0.07, 0.01, '#0b0a10'), t0: new Ribbon(5, 0.16, 0.06, '#0b0a10'), t1: new Ribbon(5, 0.14, 0.05, '#15121c') };
      this.smear = new Smear('#e6f6ff');
    }
    solveRig(this, this.J);
    this.scarf.reset(x, 1.5, z); this.hair.reset(x, 1.7, z); this.tails[0].reset(x, 0.9, z); this.tails[1].reset(x, 0.9, z);
    this.smear.hist.length = 0;
  },
  parryActive() { return this.parryWin > 0; },
  heal(n) { if (this.state !== 'dead') this.hp = Math.min(this.maxHp, this.hp + n); },
  get chestY() { return this.y + 1.25; },
  hurtH() { return this.state === 'slide' ? 0.9 : this.state === 'iaiCharge' || this.state === 'heroLand' ? 1.3 : this.h; },

  // ═══ real-time half: parry is read every frame, even inside hit-stop ═══════
  realUpdate(dtReal) {
    if (Time.hitstop <= 0) {
      const was = this.parryWin;
      this.parryWin = Math.max(0, this.parryWin - dtReal);
      if (was > 0 && this.parryWin <= 0 && !this.caught) this.rust = PARRY_RUST;
      this.rust = Math.max(0, this.rust - dtReal);
    }
    this.rustFlash = Math.max(0, this.rustFlash - dtReal * 4);
    if (Time.hitstop <= 0) this.dodgeRewardT = Math.max(0, this.dodgeRewardT - dtReal);
    if (this.state !== 'dead' && this.state !== 'release' && Input.take('parry', 0.1)) this.tryParry();
    if (this.state === 'gather') this.gatherReal(dtReal);
  },

  // ═══ simulation half ═══════════════════════════════════════════════════════
  update(dt) {
    this.time += dt; this.stateT += dt;
    for (const k of ['iframes', 'dashIframes', 'dodgeWin', 'dashCD', 'coyote', 'hyperarmor', 'slideCD', 'wallCD']) this[k] = Math.max(0, this[k] - dt);
    this.bladeFlash = Math.max(0, this.bladeFlash - dt * 3);
    this.guardShake = Math.max(0, this.guardShake - dt * 4);
    if (this.state === 'dead') { this.physics(dt, [0, 0]); this.animate(dt); return; }
    if (this.state === 'release') { this.animate(dt); return; }
    const st = Input.stick();
    const mv = this.worldMove(st);
    const canAct = this.state === 'free';
    this.guarding = Input.held('parry') && this.parryWin <= 0 && canAct;
    this.pickTarget(mv);

    if (Input.take('release', 0.1)) {
      if (Combat.debt >= RELEASE_MIN_DEBT && (canAct || this.state === 'attack' || this.state === 'slide' || (this.state === 'hurt' && this.stateT > 0.15))) this.startGather();
      else if (Combat.debt < RELEASE_MIN_DEBT) { HUD.notEnough(); Sound.rust(); }
    }
    this.moveInput(dt, mv, canAct); // dash, sprint and rush, slide and dive, grapple, walk (movement.js)
    // a read dodge leaves a beat to cut back in
    if (this.dodgeRewardT > 0 && Input.peek('attack', 0.16) && ['free', 'dash', 'slide', 'attack'].includes(this.state)) {
      const t = this.riposteTarget && this.riposteTarget.alive ? this.riposteTarget : this.target;
      if (t && Math.hypot(t.x - this.x, t.z - this.z) < 11) { Input.take('attack'); this.startRiposte(t); }
    }
    if (Input.take('attack', 0.16)) {
      this.attackDownAt = this.time;
      const atCancel = this.state === 'attack' && this.attack && this.attack.t >= this.attack.def.cancel;
      if (this.state === 'slide') this.startAttack('slideCut', mv);
      else if (this.state === 'wallrun' || this.state === 'climb' || this.state === 'grapple') { this.leaveMoveState(); this.startAttack('air', mv); }
      else if (canAct || atCancel || this.state === 'dash' || this.state === 'launch') {
        if (!this.onGround) this.startAttack('air', mv);
        else this.startAttack(this.state === 'attack' ? (this.combo === 1 ? 's2' : this.combo === 2 ? 's3' : 's1') : 's1', mv);
      } else if (this.state === 'attack') this.comboQueued = true;
    }
    this.attackHeld = Input.held('attack');

    switch (this.state) {
      case 'free': this.stateFree(dt, mv); break;
      case 'attack': this.stateAttack(dt, mv); break;
      case 'dash': this.stateDash(dt, mv); break;
      case 'slide': this.stateSlide(dt, mv); break;
      case 'wallrun': this.stateWallRun(dt, mv); break;
      case 'climb': this.stateClimb(dt, mv); break;
      case 'grapple': this.stateGrapple(dt, mv); break;
      case 'dive': this.stateDive(dt, mv); break;
      case 'launch': this.stateLaunch(dt); break;
      case 'mantle': this.stateMantle(dt); break;
      case 'heroLand': this.stateHeroLand(dt, mv); break;
      case 'hurt': this.physics(dt, [0, 0], 18); if (this.stateT > 0.32) this.state = 'free'; break;
      case 'strain': this.stateStrain(dt); break;
      case 'iaiCharge': this.stateIaiCharge(dt); break;
      case 'iai': this.stateIai(dt); break;
      case 'gather': this.stateGather(dt); break;
    }
    this.moveAfter(dt);
    if (this.attackHeld && this.onGround && (this.state === 'attack' || this.state === 'free') && this.attackDownAt >= 0 && this.time - this.attackDownAt > 0.3) this.startIaiCharge();
    if (!this.attackHeld) this.attackDownAt = -1;
    this.animate(dt);
  },

  worldMove(st) {
    const F = Cam.forward(_v1), Rr = Cam.right(_v2);
    return [F.x * st[1] + Rr.x * st[0], F.z * st[1] + Rr.z * st[0]];
  },
  // soft lock: the enemy in the direction you're pushing (or looking), never a random one
  pickTarget(mv) {
    let dx = mv[0], dz = mv[1];
    if (Math.hypot(dx, dz) < 0.2) { const f = Cam.forward(_v1); dx = f.x; dz = f.z; }
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    let best = null, bs = 1e9;
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn') continue;
      const ex = e.x - this.x, ez = e.z - this.z, d = Math.hypot(ex, ez);
      if (d > 14) continue;
      const cos = (ex * dx + ez * dz) / (d || 1);
      if (cos < 0.35 && d > 2.2) continue;
      const score = (1 - cos) * 6 + d * 0.35 - (e === this.target ? 0.8 : 0);
      if (score < bs) { bs = score; best = e; }
    }
    this.target = best;
  },
  faceTo(x, z) { this.yaw = Math.atan2(x - this.x, z - this.z); },

  // Movement (physics, jumps, vault, climb, wall-run, dash, rush, slide, grapple,
  // dive) lives in movement.js.

  // ── attacks ────────────────────────────────────────────────────────────────
  startAttack(key, mv) {
    const def = ATTACKS[key];
    this.state = 'attack'; this.stateT = 0;
    this.attack = { def, key, t: 0, hits: new Set(), swung: false, lungeV: def.lunge };
    this.combo = key === 's1' ? 1 : key === 's2' ? 2 : key === 's3' ? 3 : 0;
    this.comboQueued = false; this.stopSprint();
    if (def.carry) { // keep the slide's line and speed: the cut rides it
      this.anim.play(A[def.clip], 1.15);
      Sound.swing({ power: def.power }); this.attack.swung = true;
      FX.slashLine(this.x, this.y + 0.4, this.z, this.x + this.vx * 0.12, this.y + 2, this.z + this.vz * 0.12, { color: '#fff', width: 0.05, life: 0.18 });
      return;
    }
    // aim: the locked target if close, else where you're pushing, else the camera
    const t = this.target;
    if (t && Math.hypot(t.x - this.x, t.z - this.z) < 7.5) {
      this.faceTo(t.x, t.z);
      const d = Math.hypot(t.x - this.x, t.z - this.z) - (t.r + 1.1);
      this.attack.lungeV = clamp(d / 0.12, 0, 16) + def.lunge * 0.3;
    } else if (mv && Math.hypot(mv[0], mv[1]) > 0.2) this.yaw = Math.atan2(mv[0], mv[1]);
    else { const f = Cam.forward(_v1); this.yaw = Math.atan2(f.x, f.z); }
    this.anim.play(A[def.clip], 1);
  },
  stateAttack(dt, mv) {
    const at = this.attack, def = at.def;
    at.t += dt;
    if (!at.swung && at.t >= def.active[0] - 0.03) {
      at.swung = true;
      if (this.onGround) { this.vx = Math.sin(this.yaw) * at.lungeV; this.vz = Math.cos(this.yaw) * at.lungeV; }
      Sound.swing({ power: def.power });
    }
    if (at.t >= def.active[0] && at.t <= def.active[1]) this.hitScan(def, at);
    if (this.onGround) { const s = Math.hypot(this.vx, this.vz), ns = Math.max(0, s - (def.carry ? 16 : 55) * dt); if (s > 0) { this.vx *= ns / s; this.vz *= ns / s; } }
    else { this.vx = approach(this.vx, mv[0] * MV.RUN, 12 * dt); this.vz = approach(this.vz, mv[1] * MV.RUN, 12 * dt); }
    this.gravity(dt, this.onGround ? 1 : 0.55);
    this.move(dt);
    if (this.comboQueued && at.t >= def.cancel && this.combo > 0 && this.combo < 3 && this.onGround) { this.startAttack(this.combo === 1 ? 's2' : 's3', mv); return; }
    if (at.t > def.active[1] && this.onGround && Input.peek('jump', 0.12)) { Input.take('jump'); this.state = 'free'; this.attack = null; this.jump(MV.JUMP); return; }
    if (at.t >= def.cancel && Math.hypot(mv[0], mv[1]) > 0.3 && !this.comboQueued) { this.state = 'free'; this.attack = null; this.anim.setProc(procRun, 0.12); return; }
    if (this.anim.done) { this.state = 'free'; this.attack = null; this.combo = 0; }
  },
  inSector(e, range, halfDeg) {
    const dx = e.x - this.x, dz = e.z - this.z, d = Math.hypot(dx, dz);
    if (d - e.r > range) return false;
    if (e.y + e.h < this.y - 0.4 || e.y > this.y + 2.3) return false;
    if (d < e.r + 0.4) return true;
    const cos = (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / d;
    return cos > Math.cos(d2r(halfDeg));
  },
  hitScan(def, at) {
    for (const e of Enemies.list) {
      if (!e.alive || at.hits.has(e) || e.state === 'spawn') continue;
      if (this.inSector(e, def.range, def.half)) {
        at.hits.add(e);
        e.takeHit({ dmg: def.dmg, dir: [e.x - this.x, e.z - this.z], power: def.power, kind: 'slash', launch: def.launch });
        this.onHitEnemy(e, def.power);
      }
    }
    Threats.cutInSector(this, def.range, def.half);
  },
  onHitEnemy(e, power) {
    const big = power > 1.5;
    Time.freeze(big ? 0.085 : 0.05);
    Cam.addTrauma(big ? 0.3 : 0.14); Cam.kickDir(Math.sin(this.yaw), 0, Math.cos(this.yaw), big ? 1 : 0.5);
    const hx = e.x, hy = e.y + 1.1 * e.scale, hz = e.z;
    FX.burst(hx, hy, hz, big ? 22 : 12, { dir: [Math.sin(this.yaw), 0.2, Math.cos(this.yaw)], spread: 1.2, speed: [4, 11], colors: ['#fff', COL.gold], life: [0.08, 0.25] });
    FX.star(hx, hy, hz, big ? 1.1 : 0.7, { color: '#fff', life: 0.12, rot: rand(0, 3) });
    FX.slashLine(hx - Math.cos(this.yaw) * 0.9, hy + rand(-0.4, 0.4), hz + Math.sin(this.yaw) * 0.9, hx + Math.cos(this.yaw) * 0.9, hy + rand(-0.4, 0.4), hz - Math.sin(this.yaw) * 0.9, { color: '#fff', width: 0.05, life: 0.16 });
    Sound.slashHit({ pan: panOf(e.x, e.z), power });
  },
  // ── the perfect dodge ────────────────────────────────────────────────────
  // A blow that would have landed inside the dodge window. The world gives you
  // a moment back: it slows and drains of colour, and an attack inside that
  // moment is a counter. It is worth less than a parry on purpose — no streak,
  // no debt — because the parry is the game and the dodge is the way out.
  onPerfectDodge(s) {
    this.dodgeCredited = true;
    this.dodgeRewardT = PL.DODGE_REWARD;
    const src = s.src && s.src.alive && s.src !== this ? s.src : null;
    this.riposteTarget = src || this.target;
    Time.slowmo(PL.DODGE_SLOW, 0.45, 0.4);
    for (let i = 0; i < 3; i++) FX.ghost(this, '#e8f6ff', 0.55 - i * 0.12, 0.35 + i * 0.1);
    FX.ring(this.x, this.y + 1, this.z, 0.2, 2.2, { color: '#e8f6ff', life: 0.3, thick: 0.05 });
    FX.text(this.x, this.y + 2.3, this.z, 'READ', { size: 20, color: '#e8f6ff', life: 0.9, pop: 1.6 });
    Cam.punchZoom(-0.04);
    Sound.dodgeRead();
    Game.onPerfectDodge();
  },
  // The counter a dodge buys: a draw-cut straight through whoever swung.
  startRiposte(t) {
    this.dodgeRewardT = 0;
    this.faceTo(t.x, t.z);
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    let d = Math.hypot(t.x - this.x, t.z - this.z) + 1.8;
    const [ex, ez] = World.clampInside(this.x + dx * d, this.z + dz * d, 0.6);
    d = Math.max(1.5, Math.hypot(ex - this.x, ez - this.z));
    this.launchCut(2, d, PL.RIPOSTE_DMG, true);
  },
  // ── the charged draw-cut ───────────────────────────────────────────────────
  startIaiCharge() { this.state = 'iaiCharge'; this.stateT = 0; this.iaiT = 0; this.iaiLevel = 0; this.attack = null; this.attackDownAt = -1; this.anim.setProc(procIai, 0.1); },
  stateIaiCharge(dt) {
    this.iaiT += dt;
    this.vx = approach(this.vx, 0, 60 * dt); this.vz = approach(this.vz, 0, 60 * dt); this.gravity(dt); this.move(dt);
    if (this.target) this.yaw += wrapAngle(Math.atan2(this.target.x - this.x, this.target.z - this.z) - this.yaw) * Math.min(1, 8 * dt);
    else { const mv = this.worldMove(Input.stick()); if (Math.hypot(mv[0], mv[1]) > 0.2) this.yaw += wrapAngle(Math.atan2(mv[0], mv[1]) - this.yaw) * Math.min(1, 8 * dt); }
    const L = PL.IAI_LEVELS.filter((t) => this.iaiT >= t).length;
    if (L > this.iaiLevel) {
      this.iaiLevel = L; Sound.chargeTick(L);
      FX.star(this.J.pom.x, this.J.pom.y, this.J.pom.z, 0.5 + L * 0.3, { color: L >= 3 ? COL.gold : '#fff', life: 0.3 });
      FX.ring(this.x, this.y + 0.05, this.z, 2.2, 0.2, { color: L >= 3 ? COL.gold : '#cfefff', life: 0.25, thick: 0.05, ground: true, ease: 'inCubic' });
    }
    if (chance(dt * 30 * (this.iaiLevel + 1))) { const a = rand(0, TAU), rr = rand(1, 2); FX.spark(this.x + Math.cos(a) * rr, this.y + rand(0.3, 1.8), this.z + Math.sin(a) * rr, -Math.cos(a) * rr * 4, 0, -Math.sin(a) * rr * 4, { color: this.iaiLevel >= 3 ? COL.gold : '#bdf', life: 0.2, grav: 0 }); }
    if (!this.attackHeld) { if (this.iaiLevel >= 1) this.releaseIai(); else { this.state = 'free'; this.anim.setProc(procIdle, 0.12); } }
  },
  releaseIai() { const L = this.iaiLevel; this.launchCut(L, PL.IAI_DIST[L], PL.IAI_DMG[L], false); },
  launchCut(L, d, dmg, riposte) {
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    this.iaiPath = { x0: this.x, z0: this.z, L, done: false, victims: [], dx, dz, dmg, riposte };
    this.state = 'iai'; this.stateT = 0;
    this.vx = dx * d / 0.1; this.vz = dz * d / 0.1; this.vy = 0;
    this.dashIframes = 0.12;
    this.anim.play(A.iaiRelease, 1);
    Sound.iaiRelease(L);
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
          Sound.delayedCut(p.victims.length);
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

  // ── parry ──────────────────────────────────────────────────────────────────
  tryParry() {
    if (this.state === 'dead' || this.state === 'release') return;
    if (this.state === 'gather') this.abandonGather('parry');
    if (this.rust > 0) { this.rustFlash = 1; Sound.rust(); return; }
    // pressing again while an unanswered window is still open is a guess, not a read
    if (this.parryWin > 0 && !this.caught) { this.parryWin = 0; this.rust = PARRY_RUST; this.rustFlash = 1; Sound.rust(); return; }
    this.parryWin = PARRY_WINDOW; this.caught = false; this.parryPressAt = Time.real;
    if (this.state === 'attack' || this.state === 'iaiCharge' || this.state === 'slide') { this.state = 'free'; this.attack = null; this.anim.setProc(procIdle, 0.05); }
    this.stopSprint();
    if (this.state === 'free' || this.state === 'hurt') this.anim.playOverlay(A.whiff);
    Combat.onParryOpened();
  },
  // Every answer — pressed, or carried inside the Wall — is the same parry.
  // The body snaps onto the blow (the blade has already met it; easing would
  // have the body arrive after the thing it did) and plays the same deflect,
  // alternating sides when they come quick. Planted, it's the whole body;
  // moving or airborne, the same pose rides on top of the legs.
  onParry(s, heavy, cls = heavy ? 'heavy' : 'light') {
    this.caught = true; this.parryWin = Math.max(this.parryWin, CATCH_EXTEND); this.rust = 0; this.bladeFlash = 1;
    const was = this.yaw;
    this.faceTo(s.fx, s.fz);
    const turn = Math.abs(wrapAngle(this.yaw - was));
    const bx = -Math.sin(this.yaw), bz = -Math.cos(this.yaw);
    this.parrySide = this.time - this.lastParryAt < 0.6 ? 1 - this.parrySide : (chance(0.5) ? 1 : 0);
    this.lastParryAt = this.time;
    if (this.state === 'attack' || this.state === 'iaiCharge') { this.state = 'free'; this.attack = null; }
    // the answer fits the blow: a flick for a bullet, a bind for a sword, a brace or a redirect
    // for something heavy, a cleave for a fireball or a wave, the blade raised for lightning
    const dy = s.y - (this.y + 1.25), quick = this.time - (this.prevParryAt || -9) < 0.6;
    this.prevParryAt = this.time;
    const moving = Math.hypot(this.vx, this.vz) > 3 || Math.hypot(...Input.stick()) > 0.3;
    const planted = this.onGround && this.state === 'free' && !moving;
    const pickFrom = (arr) => { this.parryVar = quick ? ((this.parryVar || 0) + 1) % arr.length : randi(0, arr.length - 1); return arr[this.parryVar]; };
    if (cls === 'heavy' && this.onGround && this.state === 'free') {
      const c = dy > 0.3 ? A.parryRoof : dy < -0.35 ? A.parryGround : pick([A.parryHeavy, A.parryHeavy, A.parryRoof, A.parryGround]);
      const push = c === A.parryHeavy ? 9 : 6;
      this.state = 'strain'; this.stateT = 0; this.vx = bx * push; this.vz = bz * push;
      this.anim.play(c, 1);
    } else if (cls === 'bullet') this.anim.playOverlay(A.parryFlicks[this.parrySide]); // only the wrist moves
    else if (cls === 'beam') { if (!(this.beamHold > 0)) this.anim.playOverlay(A.parryFlicks[this.parrySide]); } // then the hold pose takes over
    else {
      const c = cls === 'medium' ? pickFrom(A.parryMediums)
        : cls === 'shell' ? A.parryCleave : cls === 'bolt' ? A.parryBolt : cls === 'wave' ? A.parryWave
        : pickFrom(dy > 0.4 ? A.parryHighs : dy < -0.45 ? A.parryLows : A.parryMids);
      if (planted) { this.anim.play(c, 1); const k = cls === 'medium' ? 4 : cls === 'light' ? 2.2 : 1.5; this.vx = bx * k; this.vz = bz * k; }
      else this.anim.playOverlay(c);
    }
    // a blow from behind: the blade came round faster than the eye — draw the path it took
    if (turn > 1.6) {
      const r = 1.05, y = this.y + 1.2, n = 6;
      for (let i = 0; i < n; i++) {
        const a0 = was + wrapAngle(this.yaw - was) * (i / n), a1 = was + wrapAngle(this.yaw - was) * ((i + 1) / n);
        FX.slashLine(this.x + Math.sin(a0) * r, y, this.z + Math.cos(a0) * r, this.x + Math.sin(a1) * r, y, this.z + Math.cos(a1) * r, { color: '#ffffff', width: 0.016, life: 0.12, delay: i * 0.008 });
      }
      Sound.swing({ power: 1.4 });
    }
    if (!this.onGround) { this.vy = Math.max(this.vy, heavy ? 7 : 5); this.airJumps = 1; this.airDash = 1; this.jumpCut = true; }
  },
  onFlowEnd(n) {
    if (this.state === 'free' && this.onGround) this.anim.play(A.chiburi, 1);
    FX.star(this.J.tip.x, this.J.tip.y, this.J.tip.z, 0.8 + Math.min(n, 30) * 0.05, { color: '#fff', life: 0.4 });
    FX.ring(this.x, this.y + 0.04, this.z, 0.5, 4 + n * 0.12, { color: '#fff', life: 0.5, thick: 0.04, ground: true });
  },
  stateStrain(dt) { // driven back, feet skidding, blade locked against it
    const s = Math.hypot(this.vx, this.vz), ns = Math.max(0, s - 24 * dt); if (s > 0) { this.vx *= ns / s; this.vz *= ns / s; }
    this.gravity(dt); this.move(dt);
    const t = this.stateT, J = this.J;
    if (t < 0.3) {
      if (chance(dt * 60)) FX.dust(J.ftR.x, this.y, J.ftR.z, 1, { speed: 2, size: [0.15, 0.35] });
      if (chance(dt * 60)) FX.spark(J.ftL.x, this.y + 0.03, J.ftL.z, rand(-3, 3), rand(1, 3), rand(-3, 3), { color: COL.gold, life: 0.2 });
      if (chance(dt * 70)) { const m = rand(0.3, 0.8); FX.spark(lerp(J.haR.x, J.tip.x, m), lerp(J.haR.y, J.tip.y, m), lerp(J.haR.z, J.tip.z, m), rand(-5, 5), rand(-2, 5), rand(-5, 5), { color: pick(['#fff', COL.gold, COL.cyan]), life: 0.18 }); }
      Cam.trauma = Math.max(Cam.trauma, 0.22);
    }
    if (t >= 0.43 && !this.shoved) {
      this.shoved = true;
      FX.burst(J.tip.x, J.tip.y, J.tip.z, 18, { dir: [Math.sin(this.yaw), 0.2, Math.cos(this.yaw)], spread: 1, speed: [4, 10], colors: ['#fff', COL.gold], life: [0.1, 0.3] });
      FX.ring(J.tip.x, J.tip.y, J.tip.z, 0.05, 0.9, { color: '#fff', life: 0.2, thick: 0.1 });
      Cam.kickDir(Math.sin(this.yaw), 0, Math.cos(this.yaw), 1); Sound.swing({ power: 1.5 });
    }
    if (t < 0.43) this.shoved = false;
    if (t > 0.6) { this.state = 'free'; this.shoved = false; }
  },
  onBlock(s, dmg, heavy) {
    this.hp -= dmg; this.guardShake = heavy ? 1 : 0.4;
    const dx = this.x - s.fx, dz = this.z - s.fz, L = Math.hypot(dx, dz) || 1;
    this.vx = dx / L * (heavy ? 8 : 3); this.vz = dz / L * (heavy ? 8 : 3);
    if (heavy) { this.state = 'hurt'; this.stateT = 0.12; this.anim.play(A.hurt, 1.3); }
    if (this.hp <= 0) this.die();
  },
  takeHit(s) {
    if (this.state === 'gather') this.breakGather();
    this.hp -= Settings.get('oneHit') ? this.hp : s.dmg;
    Combat.breakStreak();
    if (this.hyperarmor > 0) { FX.glow(this.x, this.y + 1, this.z, 0.8, COL.red, 0.2); if (this.hp <= 0) this.die(); return; }
    this.iframes = 0.35;
    const dx = this.x - s.fx, dz = this.z - s.fz, L = Math.hypot(dx, dz) || 1;
    const k = s.weight === 'heavy' ? 8 : 5;
    this.vx = dx / L * k; this.vz = dz / L * k; this.vy = this.onGround ? 4 : Math.max(this.vy, 2);
    this.onGround = false;
    this.state = 'hurt'; this.stateT = 0; this.attack = null;
    this.faceTo(s.fx, s.fz);
    this.anim.play(A.hurt, 1);
    if (this.hp <= 0) this.die();
  },
  die() {
    this.hp = 0; this.state = 'dead'; this.stateT = 0;
    this.anim.play(A.death, 1);
    Sound.gatherStop(true); Sound.death();
    Time.slowmo(0.2, 0.6, 1);
    FX.screenFlash(0.4, '#ff2040');
    Cam.punchZoom(0.08);
    Game.onPlayerDeath();
  },

  // ── the debt ───────────────────────────────────────────────────────────────
  startGather() {
    this.state = 'gather'; this.stateT = 0; this.gatherT = 0; this.gatherLevel = 0; this.releaseQueued = false; this.attack = null; this.gatherForm = null;
    this.starSh = null; this.starGrow = 0; this.starLit = false; this.starLevel = 0; this.starCam = null;
    this.anim.setProc(procGather, 0.12);
    Sound.gatherStart();
    Time.ambientTarget = 0.55;
    Cam.distTarget = 4.6;
    FX.ring(this.x, this.y + 0.05, this.z, 7, 0.3, { color: COL.gold, life: 0.45, thick: 0.05, ground: true, ease: 'inCubic' });
    Game.onGatherStart();
  },
  stateGather(dt) {
    this.vx = approach(this.vx, 0, 60 * dt); this.vz = approach(this.vz, 0, 60 * dt);
    if (!this.onGround) this.vy = Math.max(this.vy - MV.GRAV * dt * 0.08, -1); else this.gravity(dt);
    this.move(dt);
  },
  gatherReal(dtReal) {
    if (Time.hitstop > 0) return;
    this.gatherT += dtReal;
    const L = PL.GATHER_LEVELS.filter((t) => this.gatherT >= t).length;
    if (L > this.gatherLevel) {
      this.gatherLevel = L;
      Sound.releaseLevel(L);
      FX.ring(this.x, this.y + 1.1, this.z, 0.2, 2.4 + L * 0.5, { color: L >= 3 ? '#fff' : COL.gold, life: 0.4, thick: 0.05 });
      FX.glow(this.x, this.y + 1.1, this.z, 1.6 + L * 0.3, COL.gold, 0.25);
      Cam.addTrauma(0.08 + L * 0.03); Cam.distTarget = Math.max(3.4, 4.6 - L * 0.25);
      HUD.gatherLevel(L);
    }
    Sound.gatherTick(this.gatherT);
    const pull = 3 + this.gatherLevel * 3 + Combat.debt * 0.3; // the world is pulled toward the blade
    for (let i = 0; i < pull * dtReal * 20; i++) {
      const a = rand(0, TAU), b = rand(-0.6, 0.9), rr = rand(2.5, 6 + this.gatherLevel);
      const px = this.x + Math.cos(a) * rr, py = this.y + 1.1 + b * rr * 0.5, pz = this.z + Math.sin(a) * rr;
      FX.spark(px, py, pz, (this.x - px) * 3.2, (this.y + 1.1 - py) * 3.2, (this.z - pz) * 3.2, { color: chance(0.7) ? COL.gold : '#fff', life: 0.3, width: rand(0.015, 0.035), grav: 0, drag: 0.5, len: 0.02 });
    }
    // Which Counter: the Weight decided it the moment you started (counters.js). The charge
    // grows it, and the gather shows exactly how: the Release's dome, the Flame Dance's marked
    // targets, the Star's footprint on the ground ahead.
    const form = Game.counterForm(this.gatherLevel), F = COUNTER_FORMS[form], CL = Math.max(1, this.gatherLevel), J = this.J;
    if (form !== this.gatherForm) {
      this.gatherForm = form;
      FX.text(this.x, this.y + 2.6, this.z, F.name, { size: 24, color: F.color, life: 1.8, pop: 1.6 });
      FX.ring(this.x, this.y + 1.1, this.z, 0.2, 5, { color: F.color, life: 0.5, thick: 0.08 });
      Sound.jumpTier(form === 'star' ? 6 : form === 'kagura' ? 4 : 2); Cam.addTrauma(0.15);
      if (form === 'star') { // the command: face where the camera looks; the shot opens out to the side of it
        Sound.starCommand(); FX.impactFrame(this.x, this.y + 1.2, this.z, { dur: 0.1, mode: 'color', color: '#ff2440' });
        this.yaw = Math.atan2(-Math.sin(Cam.yaw), -Math.cos(Cam.yaw));
        const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
        this.starSide = (Cam.pos.x - this.x) * fz - (Cam.pos.z - this.z) * fx >= 0 ? 1 : -1;
      }
    }
    this.bladeFlash = Math.max(this.bladeFlash, Math.min(1, 0.25 + CL * 0.1)); // brighter with every level
    if (form === 'release') { // a dome: the reach, growing with the charge
      const Rr = Game.releaseRadius(Combat.debt, CL);
      for (let i = 0; i < 6; i++) { const h = Rr * (i / 6) * 0.55, rr = Math.sqrt(Math.max(0, Rr * Rr - (h / 0.55) * (h / 0.55))); FX.quad(T_GROUND_RING, this.x, this.y + 0.05 + h, this.z, i === 0 ? '#fff3c8' : COL.gold, 0.6 * (1 - i / 7), rr, { thick: i === 0 ? 0.07 : 0.045 }); }
      FX.keyLight(J.tip.x, J.tip.y, J.tip.z, 0.4 + CL * 0.12, COL.gold);
    } else if (form === 'kagura') { // the blade catches crimson flame; every enemy it will reach is marked, near or far
      FX.keyLight(J.tip.x, J.tip.y, J.tip.z, 0.6 + CL * 0.1, '#ff3a55');
      for (let i = 0; i < dtReal * (40 + CL * 12); i++) { const m = rand(0, 1); FX.spark(lerp(J.haR.x, J.tip.x, m), lerp(J.haR.y, J.tip.y, m), lerp(J.haR.z, J.tip.z, m), rand(-0.6, 0.6), rand(1, 3.5), rand(-0.6, 0.6), { color: pick(['#ff2a55', '#ff8a2a', '#ffe28a']), life: 0.3, grav: -3, width: 0.03 }); }
      for (const e of Game.kaguraTargets(CL)) FX.quad(T_GROUND_RING, e.x, e.y + 0.05, e.z, '#ff3a55', 0.8, 1.1 + 0.15 * Math.sin(this.time * 8), { thick: 0.08 });
    } else { // Saber's stance: the blade raised overhead grows into a blade of light as you hold, and its reach lies on the ground ahead
      const sh = this.starSh = Game.starShape(this.gatherT); this.starGrow = sh.g;
      // it goes where you faced when you called it; the stick turns it, slowly, as you hold
      this.yaw -= (Input.stick()[0] || 0) * 1.8 * dtReal; // D turns it right, A left; the mouse turns it too (render.js)
      Cam.yaw = this.yaw + Math.PI; // so the camera comes home behind wherever you aimed
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), b = [J.haR.x, J.haR.y, J.haR.z];
      FX.blackout(0.3); FX.keyLight(b[0], b[1] + 1, b[2], 1 + sh.g * 2.5, '#ffe7a8');
      if (sh.len > 0 && !this.starLit) { // it catches: the light bursts out of the steel
        this.starLit = true; Sound.starIgnite(); FX.screenFlash(0.35, '#fff3c8'); Cam.addTrauma(0.3);
        FX.ring(b[0], b[1], b[2], 0.2, 4, { color: '#fff3c8', life: 0.35, thick: 0.08 }); FX.ring(this.x, this.y + 0.05, this.z, 0.5, 7, { color: '#ffe7a8', life: 0.5, thick: 0.08, ground: true });
      }
      if (sh.len > 0) {
        const lean = 0.02 * Math.sin(this.time * 1.3); // the light sways slowly; the hands tremble, the blade of light doesn't
        Game.starBlade(b, [fx * Math.sin(lean), Math.cos(lean), fz * Math.sin(lean)], sh.len, sh.width, 1, this.time);
        for (let i = 0; i < dtReal * (30 + 90 * sh.g); i++) { // light racing up it
          const m = rand(0, Math.min(sh.len, 25)), s = rand(30, 80);
          FX.spark(b[0] + rand(-0.5, 0.5) * sh.width, b[1] + m, b[2] + rand(-0.5, 0.5) * sh.width, 0, s, 0, { color: chance(0.6) ? '#ffffff' : '#ffe7a8', life: 0.25, grav: 0, drag: 0, width: 0.04, len: 0.05 });
        }
      } else this.bladeFlash = 1;
      // motes rise off the whole ground around and stream into the blade
      for (let i = 0; i < dtReal * (40 + 160 * sh.g); i++) {
        const a = rand(0, TAU), rr = rand(2, 8 + sh.len * 0.08), px = this.x + Math.cos(a) * rr, pz = this.z + Math.sin(a) * rr;
        FX.spark(px, this.y + rand(0, 0.4), pz, (b[0] - px) * 0.55, rand(2.5, 6), (b[2] - pz) * 0.55, { color: chance(0.75) ? '#ffe7a8' : '#ffffff', life: rand(1.1, 1.7), grav: 0, drag: 0, width: 0.035, len: 0.012 });
      }
      // every level the ground gives under the weight of it
      if (this.gatherLevel > this.starLevel) {
        this.starLevel = this.gatherLevel;
        FX.ring(this.x, this.y + 0.05, this.z, 0.5, 5 + sh.width * 2, { color: '#ffe7a8', life: 0.5, thick: 0.1, ground: true });
        this.groundCracks(this.x, this.y, this.z, 3 + this.gatherLevel, 1.5 + sh.width * 0.5, { color: '#ffe7a8', width: 0.04, life: 1.5 });
        FX.dust(this.x, this.y, this.z, 14, { speed: 6, color: '#8a7a70', size: [0.3, 0.7], life: [0.5, 1] });
        Cam.addTrauma(0.2 + sh.g * 0.3);
      }
      // the reach, laid out ahead: exactly where it will land
      const L = Math.max(sh.len, 1), w = sh.width * 0.5, ex = this.x + fx * L, ez = this.z + fz * L;
      for (const sg of [-1, 1]) FX.beamQuad(this.x - fz * w * sg, this.y + 0.04, this.z + fx * w * sg, ex - fz * w * sg, this.y + 0.04, ez + fx * w * sg, 0.08, '#ffe7a8', 0.55);
      FX.beamQuad(this.x + fx, this.y + 0.03, this.z + fz, ex, this.y + 0.03, ez, sh.width, '#ffe7a8', 0.07);
      FX.quad(T_GROUND_RING, ex, this.y + 0.06, ez, '#ffe7a8', 0.8, w + 1 + 0.3 * Math.sin(this.time * 6), { thick: 0.07 });
      // Saber's shot: from the side, one slow glide out (no cuts), pulling back as the blade grows
      this.starCam = { fov: 0, lift: 0, fast: false };
      Cam.cine = Game.starCine(fx, fz, sh.len, this.starSide, 2.2);
    }
    Sound.starHum(form === 'star' ? 0.15 + 0.85 * (this.starSh ? this.starSh.g : 0) : 0);
    if (this.releaseQueued && this.gatherT >= PL.GATHER_LEVELS[0]) { Game.startCounter(this.gatherLevel); return; }
    if (!Input.held('release')) { if (this.gatherT >= PL.GATHER_LEVELS[0]) Game.startCounter(this.gatherLevel); else this.releaseQueued = true; }
  },
  abandonGather(reason) {
    Sound.gatherStop(false); Sound.starHum(0); Cam.cine = null;
    const lost = Combat.debt; Combat.debt = 0; HUD.debtLost(lost, reason);
    this.state = 'free'; this.gatherT = 0; this.gatherLevel = 0;
    Time.ambientTarget = 1; Cam.distTarget = Game.camDist();
    this.anim.setProc(procIdle, 0.08);
    FX.burst(this.x, this.y + 1.1, this.z, 20, { speed: [1, 4], colors: [COL.gold], life: [0.2, 0.5], grav: 4 });
  },
  breakGather() {
    Sound.gatherStop(true); Sound.breakCharge(); Sound.starHum(0); Cam.cine = null;
    const lost = Combat.debt; Combat.debt = 0; HUD.debtLost(lost, 'broken');
    this.gatherT = 0; this.gatherLevel = 0;
    Time.ambientTarget = 1; Cam.distTarget = Game.camDist();
    for (let i = 0; i < 26; i++) FX.shard(this.x, this.y + 1.1, this.z, rand(-6, 6), rand(2, 8), rand(-6, 6), { size: rand(0.05, 0.12), color: COL.gold, life: 0.9 });
    FX.screenFlash(0.2, COL.gold);
  },

  // ── animation, secondary motion, look ──────────────────────────────────────
  animate(dt) {
    const a = this.anim;
    if (this.state === 'free' && a.clip && !a.done && this.onGround && Math.hypot(this.vx, this.vz) > 4 && Math.hypot(...Input.stick()) > 0.1 && a.clip.soft) a.done = true;
    if (a.done || (!a.clip && a.proc)) {
      let proc = null;
      if (this.state === 'gather') proc = procGather;
      else if (this.state === 'iaiCharge') proc = procIai;
      else if (this.state === 'dash' || this.state === 'dead' || this.state === 'mantle' || this.state === 'heroLand') proc = null;
      else if (this.state === 'slide') proc = PROC_SLIDE;
      else if (this.state === 'wallrun') proc = procWallRun;
      else if (this.state === 'climb') proc = procClimb;
      else if (this.beamHold > 0 && this.state === 'free' && this.onGround) proc = procBeamHold;
      else if (this.state === 'grapple') proc = procGrapple;
      else if (this.state === 'dive') proc = PROC_DIVE;
      else if (this.state === 'launch') proc = PROC_DASH;
      else if (this.onGround && this.state === 'free' && this.rush && Math.hypot(this.vx, this.vz) > MV.SPRINT) proc = procRush;
      else if (this.onGround && this.state === 'free' && ((this.jumpCharging() && Math.hypot(this.vx, this.vz) < 3) || (this.rushCharge > 0.05 && Math.hypot(this.vx, this.vz) < 1))) proc = PROC_CROUCH;
      else if (!this.onGround) proc = this.rush ? PROC_LEAP : procAir;
      else if (Math.hypot(this.vx, this.vz) > 0.8 && this.state === 'free') proc = procRun;
      else proc = procIdle;
      if (proc && proc !== a.proc) a.setProc(proc, this.onGround ? 0.12 : 0.1);
    }
    a.update(dt, this);
    if (this.flipT > 0) {
      this.flipT += dt; const u = clamp01(this.flipT / 0.4);
      a.pose.flip = Ease.outCubic(u) * TAU;
      if (u < 1) { a.pose.fRy = Math.max(a.pose.fRy, 0.4); a.pose.fLy = Math.max(a.pose.fLy, 0.3); }
      else { this.flipT = 0; a.pose.flip = 0; }
    } else a.pose.flip = 0;
    solveRig(this, this.J);
    const J = this.J;
    this.smear.push(J.haR, J.tip, this, this.time);
    // secondary motion
    // the storm streams the scarf out behind; motion drags it further
    const wind = [World.wind * 2.5 - J.F.x * 5 - this.vx * 2.4, 1.5 - this.vy * 0.4, -J.F.z * 5 - this.vz * 2.4];
    const o = { gravity: 6, wind, drag: 0.07, flutter: 22 + Math.hypot(this.vx, this.vz) * 2, time: this.time, floor: this.y + 0.05 };
    const dt_ = dt || 0.0001;
    this.scarf.update(J.scarf.x, J.scarf.y, J.scarf.z, dt_, o);
    this.hair.update(J.head.x - J.cF.x * 0.1, J.head.y + 0.06, J.head.z - J.cF.z * 0.1, dt_, { ...o, gravity: 9, flutter: 5 });
    this.tails[0].update(J.hip.x - J.cF.x * 0.1 + J.cRt.x * 0.06, J.hip.y, J.hip.z - J.cF.z * 0.1 + J.cRt.z * 0.06, dt_, { ...o, gravity: 16, flutter: 4 });
    this.tails[1].update(J.hip.x - J.cF.x * 0.1 - J.cRt.x * 0.06, J.hip.y, J.hip.z - J.cF.z * 0.1 - J.cRt.z * 0.06, dt_, { ...o, gravity: 16, flutter: 5, time: this.time + 1 });
  },
  render() {
    const f = this.fig, J = this.J;
    f.setVisible(this.visible);
    for (const k in this.ribbons) this.ribbons[k].mesh.visible = this.visible;
    if (!this.visible) { this.smear.mesh.visible = false; return; }
    f.update(J, this);
    this.ribbons.scarf.update(this.scarf.pts); this.ribbons.hair.update(this.hair.pts);
    this.ribbons.t0.update(this.tails[0].pts); this.ribbons.t1.update(this.tails[1].pts);
    // debt stains the scarf gold
    const dk = clamp01(Combat.debt / 18), sc = this.ribbons.scarf.mat.color;
    if (this.state === 'gather') sc.set(COL.gold).multiplyScalar(1.5); else sc.set(mixHex('#d9d4c8', '#ffc94a', dk)).multiplyScalar(0.8 + dk * 0.7);
    sc.multiplyScalar(FX.lit);
    const gathering = this.state === 'gather';
    f.setRim(gathering ? COL.gold : COL.bone, gathering ? 1.6 : 1);
    f.setHit(this.iframes > 0 && Math.floor(this.time * 30) % 2 === 0 ? 0.35 : 0);
    // the blade: steel, glowing while a parry window is open
    const glow = this.parryWin > 0 ? 1 : this.bladeFlash;
    if (this.rust > 0) f.bladeMat.color.set('#6d7080');
    else if (glow > 0.01) f.bladeMat.color.set('#8e9aac').lerp(_c.setRGB(1.6, 3.2, 3.4), glow * 0.8);
    else f.bladeMat.color.set('#8e9aac');
    f.edgeMat.opacity = 0.3 + glow * 0.7;
    glintBlade(f, f.bladeMat.color, f.edgeMat.opacity);
    this.smear.update(Combat.tier >= 1 ? tierColor(Combat.tier, 80) : '#e6f6ff');
    this.renderMove();
    // aura on deep streaks & gathering
    const tier = Combat.tier;
    if ((tier >= 3 || this.state === 'gather') && chance(0.5)) {
      const col = this.state === 'gather' ? COL.gold : tierColor(tier, 70);
      FX.ember(this.x + rand(-0.3, 0.3), this.y + rand(0.2, 1.5), this.z + rand(-0.3, 0.3), { vx: rand(-0.2, 0.2), vy: rand(1.5, 3), vz: rand(-0.2, 0.2), life: rand(0.3, 0.7), size: rand(0.03, 0.06), color: col });
    }
    if (tier >= 4 && chance(0.25)) { const m = rand(0.2, 1); FX.spark(lerp(J.haR.x, J.tip.x, m), lerp(J.haR.y, J.tip.y, m), lerp(J.haR.z, J.tip.z, m), rand(-2, 2), rand(-2, 2), rand(-2, 2), { color: tierColor(tier, 85), life: 0.12, grav: 0, width: 0.015 }); }
  },
};

function toBackPoint(e) { return [e.x - Math.sin(e.yaw) * 0.7, e.z - Math.cos(e.yaw) * 0.7]; }
function segDist2D(x1, z1, x2, z2, px, pz) {
  const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1;
  const t = clamp01(((px - x1) * dx + (pz - z1) * dz) / l2);
  return Math.hypot(x1 + dx * t - px, z1 + dz * t - pz);
}
