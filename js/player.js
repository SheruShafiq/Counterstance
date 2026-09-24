// ─── Counterstance 3D · the one who answers ─────────────────────────────────
'use strict';

const PL = {
  RUN: 8.5, ACCEL: 70, DECEL: 80, AIR: 32, TURN: 16,
  GRAV: 30, FALL_MULT: 1.25, MAX_FALL: 32,
  JUMP: 11, DJUMP: 10, WALL_J: 8.5,
  DASH: 24, DASH_T: 0.15, DASH_KEEP: 10, DASH_CD: 0.28, SPRINT: 11.5,
  BACKSTEP: 15, BACKSTEP_T: 0.17,
  // Every dash opens the dodge window (Ashina's rule, NieR's feel): a blow that
  // would have landed inside it is read, not taken. The world slows and greys
  // for a beat, and an attack inside that beat cuts back through whoever swung.
  DODGE_WIN: 0.16, DODGE_REWARD: 0.9, DODGE_SLOW: 0.3, RIPOSTE_DMG: 34,
  // The slide keeps and builds momentum: tap for a short one, hold to ride it.
  // The boost only comes back after a beat on your feet, so it can't be chained into flight.
  SLIDE_MIN: 0.4, SLIDE_MAX: 1.15, SLIDE_FRIC: 7, SLIDE_START: 11, SLIDE_CAP: 17, SLIDE_BOOST_CD: 0.6, SLIDE_JUMP: 10.5,
  WALLRUN_MIN: 4.5, WALLRUN_T: 1.5, WALLRUN_SPEED: [9.5, 13], WALL_J_OUT: 7.5,
  HERO_V: 19, COYOTE: 0.1,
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
  sprint: false, slideCD: 0, slideAirAt: -9, wallCD: 0, wallN: null, wallBox: null, wallT: null, wallSpeed: 0, wallRoll: 0, mantle: null, backstep: false,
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
    this.sprint = false; this.slideCD = 0; this.wallCD = 0; this.mantle = null; this.onGround = true; this.airJumps = 1; this.airDash = 1;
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
    // The dash cancels anything ordinary — a swing mid-cut, a charge, a slide, a
    // wall-run. Not being hit, a parry's strain or a counter already thrown.
    if (Input.take('dash', 0.1)) {
      if (this.state === 'gather') this.abandonGather('dash');
      const cancels = canAct || this.state === 'attack' || this.state === 'slide' || this.state === 'iaiCharge' || this.state === 'wallrun' || (this.state === 'heroLand' && this.stateT > 0.1) || (this.state === 'dash' && this.stateT > 0.1);
      if (cancels && this.dashCD <= 0 && (this.onGround || this.airDash > 0 || this.state === 'wallrun')) this.startDash(mv);
    }
    // a read dodge leaves a beat to cut back in
    if (this.dodgeRewardT > 0 && Input.peek('attack', 0.16) && ['free', 'dash', 'slide', 'attack'].includes(this.state)) {
      const t = this.riposteTarget && this.riposteTarget.alive ? this.riposteTarget : this.target;
      if (t && Math.hypot(t.x - this.x, t.z - this.z) < 11) { Input.take('attack'); this.startRiposte(t); }
    }
    if (Input.take('attack', 0.16)) {
      this.attackDownAt = this.time;
      const atCancel = this.state === 'attack' && this.attack && this.attack.t >= this.attack.def.cancel;
      if (this.state === 'slide') this.startAttack('slideCut', mv);
      else if (this.state === 'wallrun') { this.leaveWall(3); this.startAttack('air', mv); }
      else if (canAct || atCancel || this.state === 'dash') {
        if (!this.onGround && Input.held('slide')) this.startPlunge();
        else if (!this.onGround) this.startAttack('air', mv);
        else this.startAttack(this.state === 'attack' ? (this.combo === 1 ? 's2' : this.combo === 2 ? 's3' : 's1') : 's1', mv);
      } else if (this.state === 'attack') this.comboQueued = true;
    }
    this.attackHeld = Input.held('attack');
    // slide: pressed on the ground it cancels straight in; pressed in the air it
    // waits for the landing and turns the fall into speed
    if (Input.peek('slide', 0.12)) {
      if (this.onGround && this.canSlideFrom()) { Input.take('slide'); this.startSlide(mv, 0); }
      else if (!this.onGround && this.state !== 'plunge') { Input.take('slide'); this.slideAirAt = Time.real; }
    }

    switch (this.state) {
      case 'free': this.stateFree(dt, mv); break;
      case 'attack': this.stateAttack(dt, mv); break;
      case 'dash': this.stateDash(dt, mv); break;
      case 'slide': this.stateSlide(dt, mv); break;
      case 'wallrun': this.stateWallRun(dt, mv); break;
      case 'mantle': this.stateMantle(dt); break;
      case 'heroLand': this.stateHeroLand(dt, mv); break;
      case 'hurt': this.physics(dt, [0, 0], 18); if (this.stateT > 0.32) this.state = 'free'; break;
      case 'strain': this.stateStrain(dt); break;
      case 'iaiCharge': this.stateIaiCharge(dt); break;
      case 'iai': this.stateIai(dt); break;
      case 'gather': this.stateGather(dt); break;
      case 'plunge': this.statePlunge(dt); break;
    }
    if (this.attackHeld && this.onGround && (this.state === 'attack' || this.state === 'free') && this.attackDownAt >= 0 && this.time - this.attackDownAt > 0.3) this.startIaiCharge();
    if (!this.attackHeld) this.attackDownAt = -1;
    this.animate(dt);
  },
  canSlideFrom() {
    const s = this.state, at = this.attack;
    if (s === 'free' || s === 'dash' || s === 'iaiCharge') return true;
    if (s === 'heroLand') return this.stateT > 0.06;
    if (s === 'iai') return this.stateT > 0.36;
    // mid-swing, but never inside the frames that cut
    if (s === 'attack' && at && at.def) return at.t < at.def.active[0] - 0.03 || at.t > at.def.active[1];
    return false;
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

  // ── movement core ──────────────────────────────────────────────────────────
  physics(dt, mv, decel = PL.DECEL, speed = PL.RUN, turn = true) {
    const tx = mv[0] * speed, tz = mv[1] * speed, moving = Math.hypot(mv[0], mv[1]) > 0.1;
    if (this.onGround) {
      if (moving) { this.vx = approach(this.vx, tx, PL.ACCEL * dt); this.vz = approach(this.vz, tz, PL.ACCEL * dt); }
      else { const s = Math.hypot(this.vx, this.vz), ns = Math.max(0, s - decel * dt); if (s > 0) { this.vx *= ns / s; this.vz *= ns / s; } }
    } else if (moving) {
      const sp = Math.hypot(this.vx, this.vz);
      if (sp > speed && (this.vx * tx + this.vz * tz) > 0) { this.vx = approach(this.vx, tx, 4 * dt); this.vz = approach(this.vz, tz, 4 * dt); }
      else { this.vx = approach(this.vx, tx, PL.AIR * dt); this.vz = approach(this.vz, tz, PL.AIR * dt); }
    }
    if (turn && moving && !this.guarding) this.yaw += wrapAngle(Math.atan2(mv[0], mv[1]) - this.yaw) * Math.min(1, PL.TURN * dt);
    this.gravity(dt);
    this.move(dt);
  },
  gravity(dt, mult = 1) {
    this.vy = Math.max(-PL.MAX_FALL, this.vy - PL.GRAV * (this.vy < 0 ? PL.FALL_MULT : 1) * mult * dt);
    if (!this.jumpCut && this.vy > 5 && !Input.held('jump') && this.state === 'free') { this.vy *= 0.5; this.jumpCut = true; }
  },
  move(dt) {
    this.prevVy = this.vy;
    const b = { x: this.x, y: this.y, z: this.z, vx: this.vx, vy: this.vy, vz: this.vz, r: this.r, h: this.state === 'slide' ? 0.9 : this.h };
    const res = World.moveBody(b, dt);
    this.x = b.x; this.y = b.y; this.z = b.z; this.vx = b.vx; this.vy = b.vy; this.vz = b.vz;
    this.wasGround = this.onGround; this.onGround = res.ground; this.wall = res.wall ? res.wallN : null; this.wallBox = res.wall ? res.wallBox : null;
    if (this.onGround) { this.coyote = PL.COYOTE; this.airJumps = 1; this.airDash = 1; this.jumpCut = false; this.flipT = 0; }
    if (this.onGround && !this.wasGround) this.onLand(-this.prevVy);
  },
  onLand(v) {
    // a slide pressed on the way down (or held through the landing) turns the fall into speed
    const wantSlide = Input.held('slide') || Time.real - this.slideAirAt < 0.3;
    if (wantSlide && (this.state === 'free' || this.state === 'dash') && (Math.hypot(this.vx, this.vz) > 2.5 || v > 8)) {
      this.slideAirAt = -9; this.startSlide(this.worldMove(Input.stick()), Math.min(6, Math.max(0, v - 6) * 0.35));
      if (v > 12) { FX.dust(this.x, this.y, this.z, 10, { speed: 4 }); Sound.land(true); }
      return;
    }
    if (v > PL.HERO_V && (this.state === 'free' || this.state === 'dash')) { this.startHeroLand(v); return; }
    if (v < 6) return;
    const hard = v > 16;
    FX.dust(this.x, this.y, this.z, hard ? 14 : 6, { speed: 3 });
    FX.ring(this.x, this.y + 0.03, this.z, 0.2, hard ? 2.2 : 1.2, { color: 'rgba(255,255,255,1)', life: 0.25, thick: 0.05, ground: true });
    Sound.land(hard);
    if (this.state === 'free') this.anim.play(A.land, 1);
    if (hard) Cam.addTrauma(0.15);
  },

  stateFree(dt, mv) {
    const moving = Math.hypot(mv[0], mv[1]) > 0.3;
    if (this.sprint && (!Input.held('dash') || !moving || this.guarding)) this.sprint = false;
    const speed = this.guarding ? PL.RUN * 0.45 : this.sprint && this.onGround ? PL.SPRINT : PL.RUN;
    if (Input.peek('jump', 0.12)) {
      if (this.onGround || this.coyote > 0) { Input.take('jump'); this.jump(PL.JUMP); }
      else if (this.wall) {
        Input.take('jump');
        const [nx, nz] = this.wall;
        this.vx = nx * PL.WALL_J; this.vz = nz * PL.WALL_J; this.vy = PL.JUMP; this.jumpCut = false; this.yaw = Math.atan2(nx, nz);
        Sound.wallKick(); FX.dust(this.x - nx * 0.3, this.y + 1, this.z - nz * 0.3, 6, { dir: [nx, nz], speed: 2 });
        FX.ring(this.x - nx * 0.35, this.y + 1, this.z - nz * 0.35, 0.05, 0.6, { color: '#fff', life: 0.2, thick: 0.1 });
      } else if (this.airJumps > 0) {
        Input.take('jump');
        this.airJumps--; this.vy = PL.DJUMP; this.jumpCut = false; this.flipT = 0.0001;
        if (Math.hypot(mv[0], mv[1]) > 0.1) { const sp = Math.max(Math.hypot(this.vx, this.vz), PL.RUN * 0.9); this.vx = mv[0] * sp; this.vz = mv[1] * sp; }
        Sound.flip(); FX.ring(this.x, this.y + 0.1, this.z, 0.1, 1.1, { color: '#fff', life: 0.25, thick: 0.08, ground: true });
      }
    }
    this.physics(dt, mv, PL.DECEL, speed);
    if (this.tryMantle(mv)) return;
    if (this.tryWallRun(mv)) return;
    if (this.guarding && this.target) this.yaw += wrapAngle(Math.atan2(this.target.x - this.x, this.target.z - this.z) - this.yaw) * Math.min(1, 10 * dt);
    // wall slide: slow the fall while pressing into a wall
    if (!this.onGround && this.wall && this.vy < 0 && (mv[0] * -this.wall[0] + mv[1] * -this.wall[1]) > 0.3) {
      this.vy = Math.max(this.vy, -4.5);
      if (chance(dt * 40)) FX.spark(this.x - this.wall[0] * 0.35, this.y + 1.2, this.z - this.wall[1] * 0.35, rand(-1, 1), rand(1, 3), rand(-1, 1), { color: COL.gold, life: 0.25 });
    }
    const sp = Math.hypot(this.vx, this.vz);
    if (this.onGround && sp > 0.8) this.stride(dt, sp);
    if (this.sprint && this.onGround && chance(dt * 20)) FX.dust(this.x, this.y, this.z, 1, { dir: [-this.vx / (sp || 1), -this.vz / (sp || 1)], speed: 2, size: [0.15, 0.3] });
  },
  stride(dt, sp) {
    const s = clamp01(sp / PL.RUN), A_ = 0.42 * (0.35 + 0.65 * s);
    const prev = this.runPhase;
    this.runPhase += (Math.PI * sp / (2 * A_)) * dt * 0.5;
    if (Math.floor(prev / Math.PI) !== Math.floor(this.runPhase / Math.PI)) { Sound.step(0); if (s > 0.8 && chance(0.4)) FX.dust(this.x, this.y, this.z, 1, { speed: 1, size: [0.12, 0.25] }); }
  },

  // ── vault & mantle ─────────────────────────────────────────────────────────
  // Walk into anything waist-high and you're over it; jump at a ledge up to a
  // storey above your feet and you pull yourself onto it.
  tryMantle(mv) {
    const n = this.wall, b = this.wallBox;
    if (!n || !b || b.ward !== undefined || b.off) return false;
    if (mv[0] * -n[0] + mv[1] * -n[1] < 0.5) return false;
    const dh = b.y1 - this.y;
    const reach = this.onGround ? 1.25 : 2.35;
    if (dh < 0.35 || dh > reach || (!this.onGround && this.vy > 7)) return false;
    const tx = this.x - n[0] * 0.6, tz = this.z - n[1] * 0.6;
    if (World.solidAt(tx, b.y1 + 0.9, tz) || World.solidAt(tx, b.y1 + 1.6, tz)) return false; // no room to stand
    const exit = Math.max(Math.hypot(this.vx, this.vz), this.sprint ? PL.SPRINT : 5);
    const T = dh < 1.3 ? 0.2 : 0.3;
    this.mantle = { x0: this.x, y0: this.y, z0: this.z, x1: tx, y1: b.y1, z1: tz, T, nx: -n[0], nz: -n[1], exit, vault: dh < 1.3 };
    this.state = 'mantle'; this.stateT = 0; this.vx = this.vy = this.vz = 0; this.yaw = Math.atan2(-n[0], -n[1]);
    this.anim.play(A.mantle, 0.3 / T);
    Sound.wallKick(); FX.dust(tx, b.y1, tz, 4, { speed: 1.5 });
    return true;
  },
  stateMantle(dt) {
    const m = this.mantle, u = clamp01(this.stateT / m.T);
    // up first, then over: the body lifts before it travels
    this.y = lerp(m.y0, m.y1, Ease.outCubic(clamp01(u * 1.4)));
    const h = Ease.inOutSine(clamp01((u - 0.25) / 0.75));
    this.x = lerp(m.x0, m.x1, h); this.z = lerp(m.z0, m.z1, h);
    if (u >= 1) {
      this.state = 'free'; this.onGround = true; this.vy = 0; this.airJumps = 1; this.airDash = 1;
      this.vx = m.nx * m.exit; this.vz = m.nz * m.exit;
      if (m.vault && Input.held('slide')) this.startSlide([m.nx, m.nz], 0);
    }
  },

  // ── wall-run ───────────────────────────────────────────────────────────────
  // Hit a tall wall at a glancing angle with speed and you run along it. It
  // gives back your air jump and dash. Jump to kick off; let go of it to drop.
  tryWallRun(mv) {
    const n = this.wall, b = this.wallBox;
    if (this.onGround || !n || !b || b.ward !== undefined || this.wallCD > 0 || this.vy > 8) return false;
    if (b.y1 < this.y + 1.7) return false; // not tall enough to run on
    let tx = -n[1], tz = n[0];
    const along = this.vx * tx + this.vz * tz;
    if (Math.abs(along) < PL.WALLRUN_MIN || Math.hypot(mv[0], mv[1]) < 0.3) return false;
    if (along < 0) { tx = -tx; tz = -tz; }
    this.state = 'wallrun'; this.stateT = 0; this.sprint = false;
    this.wallN = n; this.wallT = [tx, tz]; this.wallBox = b;
    this.wallSpeed = clamp(Math.abs(along), PL.WALLRUN_SPEED[0], PL.WALLRUN_SPEED[1]);
    this.vy = Math.max(this.vy, 3.4);
    this.airJumps = 1; this.airDash = 1;
    this.yaw = Math.atan2(tx, tz);
    const rt = [-Math.cos(this.yaw), Math.sin(this.yaw)];
    this.wallRoll = d2r(26) * Math.sign(n[0] * rt[0] + n[1] * rt[1]); // lean away from the wall
    this.anim.setProc(procWallRun, 0.08);
    Sound.wallKick();
    return true;
  },
  stateWallRun(dt, mv) {
    const [nx, nz] = this.wallN, [tx, tz] = this.wallT;
    this.wallSpeed = Math.max(PL.WALLRUN_SPEED[0] * 0.8, this.wallSpeed - 1.5 * dt);
    this.vx = tx * this.wallSpeed - nx * 1.5; this.vz = tz * this.wallSpeed - nz * 1.5; // lean into it to keep the contact
    this.vy = this.vy > 0 ? this.vy - PL.GRAV * 0.45 * dt : Math.max(this.vy - PL.GRAV * 0.12 * dt, -2.2);
    this.move(dt);
    this.stride(dt, this.wallSpeed);
    const b = this.wallBox, J = this.J;
    if (chance(dt * 30)) FX.spark(this.x - nx * 0.35, this.y + 0.2, this.z - nz * 0.35, rand(-1, 1) - tx * 2, rand(0, 2), rand(-1, 1) - tz * 2, { color: COL.gold, life: 0.2 });
    if (chance(dt * 18)) FX.dust(J.ftR.x - nx * 0.1, J.ftR.y, J.ftR.z - nz * 0.1, 1, { speed: 1, size: [0.1, 0.22] });
    if (Input.peek('jump', 0.14)) { Input.take('jump'); this.wallJump(); return; }
    if (this.onGround) { this.state = 'free'; return; }
    const off = !this.wall || (this.wall[0] * nx + this.wall[1] * nz) < 0.9;
    if (this.y + 1.1 > b.y1) { this.leaveWall(0); this.vy = Math.max(this.vy, 6.5); return; } // ran out of wall upward: pop over
    if (off || this.stateT > PL.WALLRUN_T || (mv[0] * nx + mv[1] * nz) > 0.7) this.leaveWall(2);
  },
  leaveWall(push) {
    const [nx, nz] = this.wallN;
    this.state = 'free'; this.wallCD = 0.35;
    this.vx = this.wallT[0] * this.wallSpeed + nx * push; this.vz = this.wallT[1] * this.wallSpeed + nz * push;
  },
  wallJump() {
    const [nx, nz] = this.wallN, [tx, tz] = this.wallT, sp = this.wallSpeed * 0.85;
    this.state = 'free'; this.wallCD = 0.25;
    this.vx = tx * sp + nx * PL.WALL_J_OUT; this.vz = tz * sp + nz * PL.WALL_J_OUT;
    this.jump(PL.JUMP * 0.95); this.flipT = 0.0001;
    this.yaw = Math.atan2(this.vx, this.vz);
    Sound.wallKick(); Sound.flip();
    FX.ring(this.x - nx * 0.35, this.y + 1, this.z - nz * 0.35, 0.05, 0.8, { color: '#fff', life: 0.2, thick: 0.1 });
    FX.dust(this.x - nx * 0.3, this.y + 0.6, this.z - nz * 0.3, 6, { dir: [nx, nz], speed: 2.5 });
  },

  // ── the superhero landing ─────────────────────────────────────────────────
  // Come down from high enough and you land on one knee with a fist in the
  // roof. It knocks back anyone close. Slide or dash out of it early.
  startHeroLand(v) {
    this.state = 'heroLand'; this.stateT = 0; this.vx *= 0.1; this.vz *= 0.1; this.sprint = false;
    this.anim.play(A.heroLand, 1);
    const Rr = 3.4;
    for (const e of Enemies.list) if (e.alive && e.state !== 'spawn' && Math.hypot(e.x - this.x, e.z - this.z) < Rr && Math.abs(e.y - this.y) < 1.5) e.takeHit({ dmg: 10, dir: [e.x - this.x, e.z - this.z], power: 1.3, kind: 'landing', launch: 5 });
    Time.freeze(0.06); Cam.addTrauma(0.5 + Math.min(0.3, (v - PL.HERO_V) * 0.03)); Cam.punchZoom(0.05);
    FX.ring(this.x, this.y + 0.04, this.z, 0.2, Rr + 0.8, { color: '#fff', life: 0.4, thick: 0.07, ground: true });
    FX.ring(this.x, this.y + 0.04, this.z, 0.2, Rr * 0.6, { color: COL.gold, life: 0.25, thick: 0.1, ground: true });
    FX.shockwave(this.x, this.y + 0.3, this.z, 1.1, 1.4);
    FX.dust(this.x, this.y, this.z, 28, { speed: 7, size: [0.3, 0.8] });
    for (let i = 0; i < 14; i++) FX.shard(this.x, this.y + 0.05, this.z, rand(-5, 5), rand(3, 7), rand(-5, 5), { size: rand(0.05, 0.12), color: '#3a2a30', life: 0.8 });
    Sound.land(true); Sound.explosion({ pan: 0, far: false });
  },
  stateHeroLand(dt, mv) {
    this.physics(dt, [0, 0], 40, 0, false);
    if (this.stateT > 0.32 && Math.hypot(mv[0], mv[1]) > 0.3) { this.state = 'free'; this.anim.setProc(procRun, 0.15); return; }
    if (Input.peek('jump', 0.12) && this.stateT > 0.15) { Input.take('jump'); this.state = 'free'; this.jump(PL.JUMP); return; }
    if (this.anim.done) this.state = 'free';
  },
  jump(v) { this.vy = v; this.onGround = false; this.coyote = 0; this.jumpCut = false; Sound.jump(); FX.dust(this.x, this.y, this.z, 5, { speed: 1.5, size: [0.15, 0.35] }); },

  // ── attacks ────────────────────────────────────────────────────────────────
  startAttack(key, mv) {
    const def = ATTACKS[key];
    this.state = 'attack'; this.stateT = 0;
    this.attack = { def, key, t: 0, hits: new Set(), swung: false, lungeV: def.lunge };
    this.combo = key === 's1' ? 1 : key === 's2' ? 2 : key === 's3' ? 3 : 0;
    this.comboQueued = false; this.sprint = false;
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
    else { this.vx = approach(this.vx, mv[0] * PL.RUN, 12 * dt); this.vz = approach(this.vz, mv[1] * PL.RUN, 12 * dt); }
    this.gravity(dt, this.onGround ? 1 : 0.55);
    this.move(dt);
    if (this.comboQueued && at.t >= def.cancel && this.combo > 0 && this.combo < 3 && this.onGround) { this.startAttack(this.combo === 1 ? 's2' : 's3', mv); return; }
    if (at.t > def.active[1] && this.onGround && Input.peek('jump', 0.12)) { Input.take('jump'); this.state = 'free'; this.attack = null; this.jump(PL.JUMP); return; }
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
  startPlunge() { this.state = 'plunge'; this.stateT = 0; this.vx *= 0.2; this.vz *= 0.2; this.vy = 5; this.anim.play(A.plunge, 1); Sound.swing({ power: 1.2 }); },
  statePlunge(dt) {
    if (this.stateT > 0.12) this.vy = -34; else this.vy -= PL.GRAV * dt * 0.3;
    this.vx = approach(this.vx, 0, 20 * dt); this.vz = approach(this.vz, 0, 20 * dt);
    if (this.stateT > 0.1 && chance(0.6)) FX.ghost(this, '#a0f0ff', 0.25, 0.15);
    this.move(dt);
    if (this.onGround) {
      this.state = 'attack'; this.attack = { def: { active: [0, 0], cancel: 0.3 }, t: 0, hits: new Set(), swung: true }; this.combo = 0;
      this.anim.play(A.plungeLand, 1);
      const Rr = 3.2;
      for (const e of Enemies.list) if (e.alive && Math.hypot(e.x - this.x, e.z - this.z) < Rr && Math.abs(e.y - this.y) < 1.5) e.takeHit({ dmg: 26, dir: [e.x - this.x, e.z - this.z], power: 1.8, kind: 'plunge', launch: 9 });
      Time.freeze(0.07); Cam.addTrauma(0.45); Cam.punchZoom(0.03);
      FX.ring(this.x, this.y + 0.04, this.z, 0.2, Rr + 0.5, { color: '#fff', life: 0.35, thick: 0.06, ground: true });
      FX.shockwave(this.x, this.y + 0.2, this.z, 1, 1.6);
      FX.dust(this.x, this.y, this.z, 22, { speed: 6, size: [0.3, 0.7] });
      FX.burst(this.x, this.y + 0.2, this.z, 24, { dir: [0, 1, 0], spread: 1.4, speed: [4, 10], colors: [COL.gold, '#fff'], life: [0.1, 0.4] });
      Sound.slashHit({ power: 2 }); Sound.land(true);
    }
  },

  // ── dash, dodge & slide ───────────────────────────────────────────────────
  // Pushing a direction, the dash goes that way; standing still it's a short
  // step back that keeps you facing the fight. Either one opens the dodge window.
  startDash(mv) {
    let dx = mv[0], dz = mv[1];
    const back = Math.hypot(dx, dz) < 0.2 && this.onGround && this.state !== 'wallrun';
    if (this.state === 'wallrun' && Math.hypot(dx, dz) < 0.2) { dx = this.wallT[0] + this.wallN[0] * 0.6; dz = this.wallT[1] + this.wallN[1] * 0.6; }
    else if (Math.hypot(dx, dz) < 0.2) { dx = Math.sin(this.yaw); dz = Math.cos(this.yaw); }
    if (back) { dx = -dx; dz = -dz; }
    const L = Math.hypot(dx, dz); dx /= L; dz /= L;
    if (!back) this.yaw = Math.atan2(dx, dz);
    this.dashDir = [dx, dz]; this.backstep = back;
    if (this.state === 'wallrun') this.wallCD = 0.35;
    this.state = 'dash'; this.stateT = 0; this.sprint = false;
    const sp = back ? PL.BACKSTEP : PL.DASH;
    this.vx = dx * sp; this.vz = dz * sp; this.vy = 0;
    this.dodgeWin = PL.DODGE_WIN; this.dodgeCredited = false; this.dashCD = PL.DASH_CD;
    if (!this.onGround) this.airDash--;
    this.attack = null;
    this.anim.setProc(back ? PROC_BACKSTEP : PROC_DASH, 0.04);
    Sound.dash();
    FX.dust(this.x, this.y, this.z, 5, { dir: [-dx, -dz], speed: 3 });
    FX.ring(this.x, this.y + 1, this.z, 0.1, 1.2, { color: '#cdefff', life: 0.18, thick: 0.08 });
    Combat.onDodgeOpened(); // a blow that landed a hair before the press is still read
  },
  stateDash(dt, mv) {
    this.vy = 0; this.move(dt);
    if (Math.floor(this.stateT / 0.022) !== Math.floor((this.stateT - dt) / 0.022)) FX.ghost(this, this.dodgeRewardT > 0 ? '#ffffff' : Combat.tier >= 2 ? tierColor(Combat.tier) : '#aae6ff', 0.2, 0.2);
    if (Input.peek('jump', 0.1) && (this.onGround || this.coyote > 0)) { Input.take('jump'); this.state = 'free'; const k = this.backstep ? 6 : 13; this.vx = this.dashDir[0] * k; this.vz = this.dashDir[1] * k; this.jump(PL.JUMP * 0.92); return; }
    if (!this.onGround && this.tryWallRun(mv)) return;
    if (this.stateT >= (this.backstep ? PL.BACKSTEP_T : PL.DASH_T)) {
      this.state = 'free';
      const k = this.backstep ? 2 : PL.DASH_KEEP; this.vx = this.dashDir[0] * k; this.vz = this.dashDir[1] * k;
      // keep holding it and the dash opens into a sprint
      if (!this.backstep && this.onGround && Input.held('dash')) { this.sprint = true; this.vx = this.dashDir[0] * PL.SPRINT; this.vz = this.dashDir[1] * PL.SPRINT; }
    }
  },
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
  startSlide(mv, bonus) {
    let sp = Math.hypot(this.vx, this.vz), dx, dz;
    if (sp > 2) { dx = this.vx / sp; dz = this.vz / sp; }
    else if (Math.hypot(mv[0], mv[1]) > 0.2) { const L = Math.hypot(mv[0], mv[1]); dx = mv[0] / L; dz = mv[1] / L; }
    else { dx = Math.sin(this.yaw); dz = Math.cos(this.yaw); }
    sp = this.slideCD <= 0 ? Math.min(PL.SLIDE_CAP, Math.max(sp + 2.5, PL.SLIDE_START) + bonus) : Math.min(PL.SLIDE_CAP, Math.max(sp, 7) + bonus * 0.5);
    this.state = 'slide'; this.stateT = 0; this.attack = null; this.sprint = false; this.combo = 0;
    this.vx = dx * sp; this.vz = dz * sp; this.yaw = Math.atan2(dx, dz);
    this.anim.setProc(PROC_SLIDE, 0.06);
    FX.dust(this.x, this.y, this.z, 6, { dir: [-dx, -dz], speed: 3 }); Sound.dash();
  },
  stateSlide(dt, mv) {
    let s = Math.hypot(this.vx, this.vz);
    const ns = Math.max(0, s - PL.SLIDE_FRIC * dt);
    if (s > 0) { this.vx *= ns / s; this.vz *= ns / s; s = ns; }
    // a little steer, like leaning on a board
    if (Math.hypot(mv[0], mv[1]) > 0.3 && s > 1) {
      const cur = Math.atan2(this.vx, this.vz), want = Math.atan2(mv[0], mv[1]);
      const a = cur + clamp(wrapAngle(want - cur), -1.3 * dt, 1.3 * dt);
      this.vx = Math.sin(a) * s; this.vz = Math.cos(a) * s; this.yaw = a;
    }
    this.gravity(dt); this.move(dt);
    if (chance(dt * 50)) { const b = toBackPoint(this); FX.spark(b[0], this.y + 0.05, b[1], rand(-2, 2), rand(1, 3), rand(-2, 2), { color: COL.gold, life: 0.25 }); }
    if (chance(dt * 25)) FX.dust(this.x, this.y, this.z, 1, { speed: 1.5, size: [0.15, 0.3] });
    // slide-jump: the long jump — it keeps (and adds to) everything the slide had
    if (Input.peek('jump', 0.12)) {
      Input.take('jump'); this.endSlide();
      const L = s || 1, k = Math.min(16, Math.max(s * 1.08, 9)); this.vx = this.vx / L * k; this.vz = this.vz / L * k;
      this.jump(PL.SLIDE_JUMP); Sound.flip();
      return;
    }
    if (!this.onGround) { this.endSlide(); return; } // off an edge: the momentum goes with you
    const low = World.solidAt(this.x, this.y + 1.4, this.z) || World.solidAt(this.x + this.vx * 0.08, this.y + 1.4, this.z + this.vz * 0.08);
    if (low) { // under something: keep going until there's room to stand
      if (s < 4.5) { const L = s || 1; this.vx = this.vx / L * 4.5; this.vz = this.vz / L * 4.5; }
      return;
    }
    const letGo = this.stateT > PL.SLIDE_MIN && !Input.held('slide');
    if (letGo || s < 3.5 || this.stateT > PL.SLIDE_MAX) this.endSlide();
  },
  endSlide() { this.state = 'free'; this.slideCD = PL.SLIDE_BOOST_CD; },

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
    this.parryWin = PARRY_WINDOW; this.caught = false;
    if (this.state === 'attack' || this.state === 'iaiCharge' || this.state === 'slide') { this.state = 'free'; this.attack = null; this.anim.setProc(procIdle, 0.05); }
    this.sprint = false;
    if (this.state === 'free' || this.state === 'hurt') this.anim.playOverlay(A.whiff);
    Combat.onParryOpened();
  },
  // Every answer — pressed, or carried inside the Wall — is the same parry.
  // The body snaps onto the blow (the blade has already met it; easing would
  // have the body arrive after the thing it did) and plays the same deflect,
  // alternating sides when they come quick. Planted, it's the whole body;
  // moving or airborne, the same pose rides on top of the legs.
  onParry(s, heavy) {
    this.caught = true; this.parryWin = Math.max(this.parryWin, CATCH_EXTEND); this.rust = 0; this.bladeFlash = 1;
    const was = this.yaw;
    this.faceTo(s.fx, s.fz);
    const turn = Math.abs(wrapAngle(this.yaw - was));
    const bx = -Math.sin(this.yaw), bz = -Math.cos(this.yaw);
    this.parrySide = this.time - this.lastParryAt < 0.6 ? 1 - this.parrySide : (chance(0.5) ? 1 : 0);
    this.lastParryAt = this.time;
    if (this.state === 'attack' || this.state === 'iaiCharge') { this.state = 'free'; this.attack = null; }
    if (heavy && this.onGround && this.state === 'free') {
      this.state = 'strain'; this.stateT = 0; this.vx = bx * 9; this.vz = bz * 9;
      this.anim.play(A.parryHeavy, 1);
    } else {
      const dy = s.y - (this.y + 1.25);
      const clipP = (dy > 0.4 ? A.parryHighs : dy < -0.45 ? A.parryLows : A.parryMids)[this.parrySide];
      const moving = Math.hypot(this.vx, this.vz) > 3 || Math.hypot(...Input.stick()) > 0.3;
      if (this.onGround && this.state === 'free' && !moving) { this.anim.play(clipP, 1); const k = s.weight === 'medium' ? 4 : 2.2; this.vx = bx * k; this.vz = bz * k; }
      else this.anim.playOverlay(clipP);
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
    this.state = 'gather'; this.stateT = 0; this.gatherT = 0; this.gatherLevel = 0; this.releaseQueued = false; this.attack = null;
    this.anim.setProc(procGather, 0.12);
    Sound.gatherStart();
    Time.ambientTarget = 0.55;
    Cam.distTarget = 4.6;
    FX.ring(this.x, this.y + 0.05, this.z, 7, 0.3, { color: COL.gold, life: 0.45, thick: 0.05, ground: true, ease: 'inCubic' });
    Game.onGatherStart();
  },
  stateGather(dt) {
    this.vx = approach(this.vx, 0, 60 * dt); this.vz = approach(this.vz, 0, 60 * dt);
    if (!this.onGround) this.vy = Math.max(this.vy - PL.GRAV * dt * 0.08, -1); else this.gravity(dt);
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
    if (this.releaseQueued && this.gatherT >= PL.GATHER_LEVELS[0]) { Game.startRelease(this.gatherLevel); return; }
    if (!Input.held('release')) { if (this.gatherT >= PL.GATHER_LEVELS[0]) Game.startRelease(this.gatherLevel); else this.releaseQueued = true; }
  },
  abandonGather(reason) {
    Sound.gatherStop(false);
    const lost = Combat.debt; Combat.debt = 0; HUD.debtLost(lost, reason);
    this.state = 'free'; this.gatherT = 0; this.gatherLevel = 0;
    Time.ambientTarget = 1; Cam.distTarget = Game.camDist();
    this.anim.setProc(procIdle, 0.08);
    FX.burst(this.x, this.y + 1.1, this.z, 20, { speed: [1, 4], colors: [COL.gold], life: [0.2, 0.5], grav: 4 });
  },
  breakGather() {
    Sound.gatherStop(true); Sound.breakCharge();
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
      else if (!this.onGround) proc = procAir;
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
