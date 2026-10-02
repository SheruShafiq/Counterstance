// ─── Counterstance 3D · the one who answers ─────────────────────────────────
'use strict';

// Movement constants live in movement.js (MV). These are the fighting ones.
const PL = {
  // Every dash opens the dodge window (Ashina's rule, NieR's feel): a blow that
  // would have landed inside it is read, not taken. The world slows and greys
  // for a beat, and an attack inside that beat cuts back through whoever swung.
  DODGE_WIN: 0.16, DODGE_REWARD: 0.9, DODGE_SLOW: 0.3, RIPOSTE_DMG: 34,
  // The dodge (the user, 2026-09-28: "a one off here and there life saver", never "an actual good way out"): only the
  // standing backstep dodges; a dash through a blow takes it. A backstep that dodges nothing leaves you WINDED: the
  // next backsteps in that time are a short stumble with no dodge in them. A backstep that reads a blow costs nothing.
  WINDED: 1.2,
  IAI_LEVELS: [0.25, 0.65, 1.15], IAI_DIST: [0, 4, 7, 10.5], IAI_DMG: [0, 30, 55, 95],
  GATHER_LEVELS: (() => { const a = [0.45]; let inc = 0.65; for (let i = 0; i < 30; i++) { a.push(a[a.length - 1] + inc); inc += 0.18; } return a; })(),
};
[A.land, A.landFirm, A.landHeavy, A.chiburi, A.parryMid, A.parryHigh, A.parryLow].forEach((c) => (c.soft = true));

// hit sectors: range (m), half-angle (deg), damage
const DIVE_WAVE_COST = 10; // the dive's second wave needs this much Weight to charge, and spends all you hold
// Combo pass 1 (2026-09-25): a five-cut ground string whose shapes alternate so the smears draw a
// pattern (draw, return, thrust, wheel, fall); an air string of two cuts and a plummet; a dash-slash
// and a sprint lunge that carry their speed. stop = hit-stop, cut = which swing sound.
const ATTACKS = {
  s1: { clip: 'slash1', active: [0.09, 0.17], range: 2.4, half: 72, dmg: 12, lunge: 5.5, cancel: 0.22, power: 1, stop: 0.045, cut: 0 },
  s2: { clip: 'slash2', active: [0.08, 0.16], range: 2.4, half: 72, dmg: 12, lunge: 6, cancel: 0.22, power: 1, stop: 0.05, cut: 1 },
  s3: { clip: 'thrust', active: [0.1, 0.17], range: 3.5, half: 24, dmg: 15, lunge: 10, cancel: 0.26, power: 1.3, stop: 0.06, cut: 2 },
  s4: { clip: 'wheel', active: [0.08, 0.28], range: 2.7, half: 180, dmg: 14, lunge: 3, cancel: 0.3, power: 1.3, stop: 0.05, cut: 3, spin: [0.08, 0.28] },
  s5: { clip: 'fallCut', active: [0.27, 0.35], range: 3.1, half: 70, dmg: 30, lunge: 5, cancel: 0.6, power: 2.2, stop: 0.1, cut: 4, hop: 0.1, slam: 0.27, launch: 4, finisher: true },
  // the air string (pass 3): four cuts that each have their own shape, the last one sending them off
  air: { clip: 'airRise', active: [0.07, 0.16], range: 2.4, half: 80, dmg: 14, lunge: 0, cancel: 0.2, power: 1, stop: 0.05, cut: 0 },      // 1 the rising cut: low left to high right
  air2: { clip: 'airTurn', active: [0.06, 0.26], range: 2.7, half: 180, dmg: 13, lunge: 0, cancel: 0.28, power: 1.1, stop: 0.04, cut: 3, spin: [0.06, 0.26] }, // 2 the turn: the whole body round once, flat
  air3: { clip: 'airSplit', active: [0.1, 0.18], range: 2.5, half: 70, dmg: 20, lunge: 0, cancel: 0.26, power: 1.6, stop: 0.07, cut: 1 },   // 3 the split: straight down from over the head
  airEnd: { clip: 'airSend', active: [0.09, 0.17], range: 2.8, half: 50, dmg: 22, lunge: 0, cancel: 0.34, power: 2.4, stop: 0.09, cut: 2, send: 15 }, // 4 the send-off: point first, and they go ~7 m
  plummet: { clip: 'plunge', active: [0.05, 9], range: 1.7, half: 180, dmg: 16, lunge: 0, cancel: 99, power: 1.6, stop: 0.06, cut: 4, plummet: true },
  // out of a slide: a rising cut that keeps the slide's speed and lifts them off their feet
  slideCut: { clip: 'slash2', active: [0.06, 0.16], range: 2.7, half: 75, dmg: 16, lunge: 0, cancel: 0.3, power: 1.3, launch: 8, carry: true, stop: 0.05, cut: 1 },
  // out of a dash: the dash carries on, through them
  dashCut: { clip: 'slash1', active: [0.03, 0.17], range: 2.8, half: 100, dmg: 16, lunge: 0, cancel: 0.26, power: 1.4, carry: true, ghosts: true, stop: 0.05, cut: 0 },
  // out of a sprint: a flying thrust at the sprint's speed or better
  sprintLunge: { clip: 'thrust', active: [0.05, 0.22], range: 3.5, half: 34, dmg: 18, lunge: 0, cancel: 0.34, power: 1.6, carry: true, ghosts: true, boost: 15, stop: 0.07, cut: 2 },
};
// the launchers: held mid-combo, a quick rising cut; the charge's second level, a heavy one. Either
// leaves a window to leap after whoever went up (GDD 3.2).
ATTACKS.riseCut = { clip: 'riseCut', active: [0.08, 0.17], range: 2.7, half: 70, dmg: 14, lunge: 3, cancel: 0.3, power: 1.4, launch: 15, stop: 0.07, cut: 1, follow: true };
// What gets through an enemy's guard (GDD 8): from above (the plummet), from below (the slide cut), and the
// charge's heavy launcher. Every other basic cut is blocked by an enemy that's facing you and not busy.
ATTACKS.plummet.guardBreak = true; ATTACKS.slideCut.guardBreak = true;
// The spin cut (Arifumi Imai's ODM sequences in Attack on Titan): out of a grapple swing, or just after letting go at speed,
// the body spins twice through everything round it and keeps all its momentum. It comes in too fast to guard.
// The gather's colours by Counter: the pull, the level rings and the glow wear the Counter you're charging
const GATHER_TINT = {
  release: { main: COL.gold, hi: '#ffffff', list: [COL.gold] },
  kagura: { main: '#ff3a55', hi: '#ffe28a', list: ['#ff2a55', '#ff5a2a', '#ff8a2a'] },
  thunder: { main: '#bfe8ff', hi: '#ffffff', list: ['#bfe8ff', '#dff4ff', '#8fc8ff'], bolts: true },
  star: { main: COL.gold, hi: '#ffffff', list: [COL.gold] }, // the Star keeps its gold (approved, 2026-09-28)
};
const WHEEL_LEVELS = [0.3, 0.65, 1.0, 1.35], WHEEL_COST = 5; // the wheel's charge: level 1 free, each one past it costs Weight
ATTACKS.spinCut = { clip: 'wheel', active: [0.03, 0.44], range: 2.9, half: 180, dmg: 16, lunge: 0, cancel: 0.46, power: 1.5, momentum: true, spin: [0.02, 0.44], spinN: 2, ghosts: true, stop: 0.04, cut: 3, guardBreak: true, rehit: 0.22 };
ATTACKS.launcher = { guardBreak: true, clip: 'riseCut', active: [0.08, 0.18], range: 3.1, half: 85, dmg: 30, lunge: 5, cancel: 0.34, power: 2, launch: 16.5, stop: 0.09, cut: 1, follow: true, heavy: true };
const GROUND_STRING = ['s1', 's2', 's3', 's4', 's5'], AIR_STRING = ['air', 'air2', 'air3', 'airEnd', 'plummet'], AIR_SEQ = ['air', 'air2', 'air3', 'airEnd']; // the air string: four cuts, then round again (the air budget brings you down); the plummet is C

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
    this.state = 'free'; this.stateT = 0; this.hp = this.maxHp; this.over = 0;
    this.parryWin = 0; this.rust = 0; this.iframes = 0; this.dashIframes = 0; this.dodgeWin = 0; this.dodgeRewardT = 0; this.riposteTarget = null;
    this.onGround = true; this.resetMove();
    this.attack = null; this.combo = 0; this.gatherT = 0; this.gatherLevel = 0; this.releaseQueued = false;
    this.hyperarmor = 0; this.visible = true; this.guarding = false; this.target = null; this.hardLock = null;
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
  // Overflow (the user, 2026-09-26): health mended past full isn't wasted; it becomes a gold layer
  // on top (up to another full bar) that takes hits first and fades slowly.
  over: 0,
  gainOver(n) { if (this.state !== 'dead') this.over = Math.min(this.maxHp, this.over + n); },
  gainHp(n) { if (this.state === 'dead') return; const room = this.maxHp - this.hp; if (n <= room) this.hp += n; else { this.hp = this.maxHp; this.gainOver(n - room); } },
  // Mend: hold Q (LB). Every 0.2 s, 1 Weight becomes 8 health: yours, or your partner's if they're within
  // 4 m and worse off than you; beside a downed partner it revives them in about half a second.
  updateMend(dt) {
    const want = Input.held('mend') && this.state === 'free' && this.onGround;
    if (!want) { this.mendT = 0; this.mending = false; return; }
    this.mending = true; this.vx = approach(this.vx, 0, 50 * dt); this.vz = approach(this.vz, 0, 50 * dt); // it plants your feet
    const tgt = this.mendTarget(), J = this.J, dest = tgt === 'self' ? [this.x, this.y + 1.1, this.z] : [Partner.x, Partner.y + 1.1, Partner.z];
    if (chance(dt * 40)) { const m = rand(0, 1), hx = lerp(J.haL.x, J.haR.x, m), hy = lerp(J.haL.y, J.haR.y, m), hz = lerp(J.haL.z, J.haR.z, m); FX.spark(hx, hy, hz, (dest[0] - hx) * 3 + rand(-1, 1), (dest[1] - hy) * 3 + rand(0, 2), (dest[2] - hz) * 3 + rand(-1, 1), { color: tgt === 'self' ? COL.gold : '#ff8fb0', life: 0.35, grav: 0, drag: 1, width: 0.03 }); }
    this.mendT = (this.mendT || 0) + dt;
    while (this.mendT >= 0.2) {
      this.mendT -= 0.2;
      if (Combat.debt <= 0) { if (!this.mendDryAt || this.time - this.mendDryAt > 1.5) { this.mendDryAt = this.time; HUD.notEnough(); Sound.rust(); } break; }
      Combat.debt -= 1; this.mendN = (this.mendN || 0) + 1;
      if (tgt === 'revive') { Net.send('ev', { t: 'mendRev', amt: 0.6 }); FX.ring(Partner.x, Partner.y + 0.05, Partner.z, 0.3, 1.8, { color: '#ff8fb0', life: 0.3, thick: 0.06, ground: true }); }
      else if (tgt === 'partner') { Net.send('ev', { t: 'heal', n: 8 }); FX.ring(Partner.x, Partner.y + 1, Partner.z, 0.2, 1.2, { color: '#ff8fb0', life: 0.25, thick: 0.04 }); }
      else { this.gainHp(8); FX.ring(this.x, this.y + 1, this.z, 0.2, 1.2, { color: this.hp >= this.maxHp ? COL.gold : '#fff3c8', life: 0.25, thick: 0.04 }); }
      Sound.mendTick(this.mendN, tgt !== 'self');
    }
  },
  mendTarget() {
    if (!Net.connected || !Partner.here) return 'self';
    const d = Math.hypot(Partner.x - this.x, Partner.z - this.z);
    if (d > 4) return 'self';
    if (Partner.state === 'dead') return 'revive';
    const pf = (Partner.net.hp ?? 100) / (Partner.net.mhp || 100), mf = this.hp / this.maxHp;
    return pf < mf || (mf >= 1 && pf < 1) ? 'partner' : 'self';
  },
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
    this.drawBeams();
  },

  // ═══ simulation half ═══════════════════════════════════════════════════════
  update(dt) {
    this.time += dt; this.stateT += dt;
    for (const k of ['iframes', 'dashIframes', 'dodgeWin', 'dashCD', 'coyote', 'hyperarmor', 'slideCD', 'wallCD', 'shieldT', 'kneeT', 'windedT']) this[k] = Math.max(0, (this[k] || 0) - dt);
    if (this.dodgeOpen && this.dodgeWin <= 0) { this.dodgeOpen = false; if (!this.dodgeCredited) { this.windedT = PL.WINDED; this.rustFlash = 1; Sound.rust(); } } // a backstep at nothing: winded
    this.bladeFlash = Math.max(0, this.bladeFlash - dt * 3);
    this.guardShake = Math.max(0, this.guardShake - dt * 4);
    if (this.state === 'dead') { this.physics(dt, [0, 0]); this.animate(dt); return; }
    if (this.state === 'release') { this.animate(dt); return; }
    Abilities.update(dt); // the radial (abilities.js): while it's open, the attack button uses the ability instead
    this.updatePendingCuts(dt);
    this.details(dt);
    const st = Input.stick();
    const mv = this.worldMove(st);
    const canAct = this.state === 'free';
    this.guarding = Input.held('parry') && this.parryWin <= 0 && canAct;
    if (Touch.a('tLock') && !this.hardLock && Input.peek('attack', 0.05)) { // touch assist: attacking locks on to the nearest enemy
      let best = null, bd = 14; for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn') continue; const d = Math.hypot(e.x - this.x, e.z - this.z); if (d < bd) { bd = d; best = e; } }
      if (best) { this.hardLock = best; this.target = best; }
    }
    this.updateLock(dt);
    this.pickTarget(mv);

    if (Input.take('release', 0.1)) {
      if (Combat.debt >= Tune.get('costRelease') && (canAct || this.state === 'attack' || this.state === 'slide' || (this.state === 'hurt' && this.stateT > 0.15))) this.startGather();
      else if (Combat.debt < Tune.get('costRelease')) { HUD.notEnough(); Sound.rust(); }
    }
    this.followT = Math.max(0, (this.followT || 0) - dt); this.juggleT = Math.max(0, (this.juggleT || 0) - dt);
    if (this.beamFollow) { this.beamFollow.t -= dt; if (this.beamFollow.t <= 0) this.beamFollow = null; }
    if (this.onGround) this.airCuts = 0;
    if (!this.onGround && (this.state === 'free' || (this.state === 'attack' && this.attack && AIR_STRING.includes(this.attack.key))) && Input.peek('jump', 0.12)) { const se = this.enemyStepTarget(); if (se) { Input.take('jump'); this.enemyStep(se); } } // in the air, jump beside an enemy: step off them
    if ((this.juggleT > 0 || (this.state === 'attack' && this.attack && AIR_STRING.includes(this.attack.key))) && !this.onGround && ['free', 'attack'].includes(this.state) && Input.peek('slide', 0.12)) { Input.take('slide'); this.startDragSlam(); } // in a juggle or an air string, C drags them down with you (or slams alone)
    this.moveInput(dt, mv, canAct); // dash, sprint and rush, slide and dive, grapple, walk (movement.js)
    Touch.assistSprint(this, st, dt); // touch assist: full tilt sprints
    // a read dodge leaves a beat to cut back in
    if (this.dodgeRewardT > 0 && Input.peek('attack', 0.16) && ['free', 'dash', 'slide', 'attack'].includes(this.state)) {
      const t = this.riposteTarget && this.riposteTarget.alive ? this.riposteTarget : this.target;
      if (t && Math.hypot(t.x - this.x, t.z - this.z) < 11) { Input.take('attack'); this.startRiposte(t); }
    }
    if (this.state === 'dash') this.lastDashAt = this.time;
    if (this.hero !== 'clyde' && !Abilities.open && this.state !== 'elim' && Input.take('attack', 0.16)) { // (the level-3 combo reads its own presses; Clyde's gun reads its own, clyde.js)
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
    }
    this.attackHeld = Input.held('attack') && !Abilities.open;

    switch (this.state) {
      case 'follow': this.stateFollow(dt); break;
      case 'wheel': this.stateWheel(dt); break;
      case 'wheelCharge': this.stateWheelCharge(dt); break;
      case 'blink': this.stateBlink(dt); break;
      case 'elim': this.stateElim(dt); break;
      case 'finisher': this.stateFinisher(dt); break;
      case 'catch': this.stateCatch(dt); break;
      case 'dragSlam': this.stateDragSlam(dt); break;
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
      case 'deflected': this.physics(dt, [0, 0], 16); if (this.stateT > 0.45) this.state = 'free'; break;
      case 'strain': this.stateStrain(dt); break;
      case 'iaiCharge': this.stateIaiCharge(dt); break;
      case 'iai': this.stateIai(dt); break;
      case 'gather': this.stateGather(dt); break;
    }
    this.moveAfter(dt);
    if (this.state !== 'grapple') Sound.grappleReel(0); // the winch never outlives the rope
    this.updateLedgePop(dt);
    this.updateBeams(dt);
    if (this.over > 0) this.over = Math.max(0, this.over - 1.5 * dt); // overflow fades, slowly
    // holding: from the start of a string, the charge; held on a later cut of the string, a quick launcher (GDD 3.1)
    if (this.hero !== 'clyde' && this.attackHeld && this.onGround && this.attackDownAt >= 0) {
      const midString = this.state === 'attack' && this.attack && GROUND_STRING.includes(this.attack.key) && this.attack.key !== 's1';
      if (midString && this.time - this.attackDownAt > 0.2) { this.attackDownAt = -1; this.startAttack('riseCut', mv); }
      else if ((this.state === 'attack' || this.state === 'free') && !midString && this.time - this.attackDownAt > 0.3) this.startIaiCharge();
    }
    if (this.attackHeld && !this.onGround && this.attackDownAt >= 0 && !this.wheelUsed && this.time - this.attackDownAt > 0.25 && (this.state === 'free' || (this.state === 'attack' && this.attack && AIR_STRING.includes(this.attack.key)))) { this.leaveMoveState(); this.startWheelCharge(null); } // held in the air: the wheel, down into the ground
    if (!this.attackHeld) this.attackDownAt = -1;
    this.animate(dt);
  },

  worldMove(st) {
    const F = Cam.forward(_v1), Rr = Cam.right(_v2);
    return [F.x * st[1] + Rr.x * st[0], F.z * st[1] + Rr.z * st[0]];
  },
  // soft lock: the enemy in the direction you're pushing (or looking), never a random one
  pickTarget(mv) {
    if (this.hardLock && this.hardLock.alive) { this.target = this.hardLock; return; } // the hard lock decides
    if (!Settings.get('softLock')) { this.target = null; return; } // soft lock off (GDD 1.12): your cuts go where you face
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
  // The hard lock (GDD 1.12, 2): its own key (middle mouse · R3). It takes the enemy nearest the middle
  // of the screen; the camera frames you both (your choice, so it may turn) and your cuts go to it. A flick
  // of the mouse or the stick moves it to the next enemy on that side; press again to let go. When it
  // falls, the lock moves to the nearest other, so a fight flows on.
  hardLock: null, lockFlick: 0, lockCD: 0,
  updateLock(dt) {
    this.lockCD = Math.max(0, this.lockCD - dt);
    if (Input.take('lock', 0.1)) {
      if (this.hardLock) { this.hardLock = null; Sound.lockOn(false); }
      else {
        const f = Cam.forward(_v1); let best = null, bs = 1e8;
        for (const e of Enemies.list) {
          if (!e.alive || e.state === 'spawn') continue;
          const dx = e.x - this.x, dz = e.z - this.z, d = Math.hypot(dx, dz); if (d > 30) continue;
          const s = (1 - (dx * f.x + dz * f.z) / (d || 1)) * 12 + d * 0.25; if (s < bs) { bs = s; best = e; }
        }
        if (best) { this.hardLock = best; this.target = best; this.lockFlick = 0; Sound.lockOn(true); } else HUD.notes.push({ text: 'NOTHING TO LOCK ON TO', t: 0, color: '#aaa' });
      }
    }
    const L = this.hardLock;
    if (L && (!L.alive || Math.hypot(L.x - this.x, L.z - this.z) > 40)) { // it fell, or got away: the nearest other
      let best = null, bd = 20;
      for (const e of Enemies.list) { if (!e.alive || e === L || e.state === 'spawn') continue; const d = Math.hypot(e.x - this.x, e.z - this.z); if (d < bd) { bd = d; best = e; } }
      this.hardLock = best; if (best) this.target = best;
    }
  },
  flickLock(look, dt) { // from the camera: sideways look input moves the lock instead of the view
    this.lockFlick = this.lockFlick * Math.exp(-6 * dt) + look;
    if (Math.abs(this.lockFlick) < 0.2 || this.lockCD > 0) return;
    const dir = -Math.sign(this.lockFlick); this.lockFlick = 0; this.lockCD = 0.35; // mouse right turns right
    const L = this.hardLock, r = Cam.right(_v2); let best = null, bs = 1e9;
    for (const e of Enemies.list) {
      if (!e.alive || e === L || e.state === 'spawn') continue;
      const side = ((e.x - L.x) * r.x + (e.z - L.z) * r.z) * dir, d = Math.hypot(e.x - this.x, e.z - this.z);
      if (side <= 0.3 || d > 30) continue;
      const s = side + d * 0.3; if (s < bs) { bs = s; best = e; }
    }
    if (best) { this.hardLock = best; this.target = best; Sound.lockSwitch(); }
  },

  // Movement (physics, jumps, vault, climb, wall-run, dash, rush, slide, grapple,
  // dive) lives in movement.js.

  // ── attacks ────────────────────────────────────────────────────────────────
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
  // a burst of gas off the rig (ODM): a white puff thrown back along the move
  gasPuff(k = 1) {
    const sp = Math.hypot(this.vx, this.vy, this.vz) || 1, bx = -this.vx / sp, by = -this.vy / sp, bz = -this.vz / sp;
    FX.dust(this.x, this.y + 0.9, this.z, Math.round(6 + 8 * k), { dir: [bx, bz], speed: 3 + 5 * k, color: '#dfe6ee', size: [0.2, 0.55], life: [0.25, 0.55], up: by * 3 });
    for (let i = 0; i < 6 * k; i++) FX.spark(this.x, this.y + 0.9, this.z, bx * rand(6, 14) + rand(-2, 2), by * rand(6, 14) + rand(-1, 2), bz * rand(6, 14) + rand(-2, 2), { color: '#f4f8ff', life: 0.18, grav: 0, drag: 4, width: 0.02 });
  },
  startAttack(key, mv) {
    const def = ATTACKS[key];
    const chained = this.state === 'attack' && this.attack && (GROUND_STRING.includes(this.attack.key) || AIR_STRING.includes(this.attack.key));
    this.state = 'attack'; this.stateT = 0;
    this.attack = { def, key, t: 0, hits: new Set(), swung: false, lungeV: def.lunge };
    this.combo = Math.max(GROUND_STRING.indexOf(key), AIR_STRING.indexOf(key)) + 1;
    this.chainHits = chained ? this.chainHits || 0 : 0;
    this.comboQueued = false;
    const carrySpeed = Math.hypot(this.vx, this.vz);
    this.stopSprint();
    this.tipPrev = [this.J.tip.x, this.J.tip.y, this.J.tip.z];
    if (def.carry) { // keep the line and speed you came in with: the cut rides it
      if (carrySpeed > 1) this.yaw = Math.atan2(this.vx, this.vz);
      if (def.boost) { const sp = Math.max(carrySpeed, def.boost); this.vx = Math.sin(this.yaw) * sp; this.vz = Math.cos(this.yaw) * sp; }
      this.anim.play(A[def.clip], def.boost ? 1.4 : 1.15);
      Sound.say(def.snd || 'swing', { c: def.cut, p: def.power }); this.attack.swung = true; this.squash(0.9);
      FX.slashLine(this.x, this.y + 0.4, this.z, this.x + this.vx * 0.12, this.y + 2, this.z + this.vz * 0.12, { color: '#fff', width: 0.05, life: 0.18 });
      if (def.boost) { FX.dust(this.x, this.y, this.z, 10, { dir: [-Math.sin(this.yaw), -Math.cos(this.yaw)], speed: 5 }); Cam.punchZoom(-0.05); }
      return;
    }
    if (def.plummet) { this.vy = Math.max(this.vy, 3); this.anim.play(A[def.clip], 1); Sound.say('plummetStart'); return; } // a hitch at the top, then straight down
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
    if (def.plummet) return this.statePlummet(dt, at, def);
    if (!at.swung && at.t >= def.active[0] - 0.03) {
      at.swung = true;
      if (this.onGround) { this.vx = Math.sin(this.yaw) * at.lungeV; this.vz = Math.cos(this.yaw) * at.lungeV; }
      Sound.say(def.snd || 'swing', { c: def.cut, p: def.power }); this.squash(def.finisher ? 0.86 : 0.93);
      if (!this.onGround && AIR_STRING.includes(at.key)) this.airCuts = (this.airCuts || 0) + 1; // no hop: you hang by connecting (below), and a miss falls
    }
    if (def.hop && !at.hopped && at.t >= def.hop) { at.hopped = true; this.vy = 5.5; this.onGround = false; }
    if (def.slam && at.hopped && at.t >= def.slam - 0.07 && !this.onGround) this.vy = Math.min(this.vy, -20); // driven down
    if (def.slam && !at.slammed && at.t >= def.slam) { at.slammed = true; this.groundSlam(1, [Math.sin(this.yaw), Math.cos(this.yaw)]); }
    if (def.spin && at.t >= def.spin[0] && at.t <= def.spin[1]) this.yaw += TAU * (def.spinN || 1) * dt / (def.spin[1] - def.spin[0]); // the whole body turns (once, or twice for the spin cut)
    if (def.rehit && !at.rehitDone && at.t >= def.rehit) { at.rehitDone = true; at.hits.clear(); } // the second turn cuts them again
    if (def.momentum && at.t - (at.spiralAt ?? -1) > 0.03) { at.spiralAt = at.t; const a = this.yaw, r = 1.5; FX.slashLine(this.x + Math.sin(a) * r * 0.4, this.y + 1.05, this.z + Math.cos(a) * r * 0.4, this.x + Math.sin(a) * r, this.y + 1.0, this.z + Math.cos(a) * r, { color: '#ffffff', width: 0.03, life: 0.18 }); } // the spiral it cuts through the air
    if (def.ghosts && at.t - (at.ghostAt ?? -1) > 0.045) { at.ghostAt = at.t; FX.ghost(this, '#e8f6ff', 0.22, 0.16); }
    if (at.t >= def.active[0] && at.t <= def.active[1]) this.hitScan(def, at);
    this.tipPrev = [this.J.tip.x, this.J.tip.y, this.J.tip.z];
    if (this.onGround) { const s = Math.hypot(this.vx, this.vz), ns = Math.max(0, s - (def.carry ? (def.boost ? 22 : 16) : 55) * dt); if (s > 0) { this.vx *= ns / s; this.vz *= ns / s; } }
    else if (def.momentum) { const k = Math.exp(-0.6 * dt); this.vx *= k; this.vz *= k; } // the swing's speed carries the whole spin
    else { this.vx = approach(this.vx, mv[0] * MV.RUN, 12 * dt); this.vz = approach(this.vz, mv[1] * MV.RUN, 12 * dt); }
    this.gravity(dt, this.onGround ? 1 : def.momentum ? 0.35 : at.hits.size ? lerp(0.12, 1, this.airTired()) : 1); // a cut that connects holds you where you are (DMC's hang on contact); a miss falls; the budget ends it
    this.move(dt);
    if (this.comboQueued && at.t >= def.cancel) { const next = this.nextStringKey(); if (next && (this.onGround === GROUND_STRING.includes(next))) { this.startAttack(next, mv); return; } }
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
        if (!def.guardBreak && e.guards(this)) { this.onBlocked(e, def, at); continue; } // met the guard (GDD 8)
        const airborne = !e.onGround && !this.onGround;
        if (e.cfg.fly && !this.onGround) { e.takeHit({ dmg: def.dmg, dir: [e.x - this.x, e.z - this.z], power: def.power * 0.6, kind: 'slash' }); this.onHitEnemy(e, def.power, def, at); this.vy = Math.max(this.vy, 0); this.airSend(e, def, at); continue; } // cut where it floats (the user: "just let me kill the bastard as he's floating, and if he floats away then chase him down")
        e.takeHit({ dmg: def.dmg, dir: [e.x - this.x, e.z - this.z], power: def.power, kind: 'slash', launch: def.launch });
        if (airborne && e.alive) { const k = 1 - this.airTired(); e.vy = Math.max(e.vy, 3.5 * k); e.vx *= 0.3; e.vz *= 0.3; this.vy = Math.max(this.vy, 0); this.juggleT = 1.2; } // a juggle: the cut stops your fall (it doesn't lift you), and keeps them up
        this.airSend(e, def, at);
        if (def.push && e.alive) { const dx = e.x - this.x, dz = e.z - this.z, L = Math.hypot(dx, dz) || 1; e.vx += dx / L * def.push; e.vz += dz / L * def.push; } // a kick sends them
        if (def.follow && e.alive && !this.followT) { this.followTarget = e; this.followT = 0.7; e.vx *= 0.2; e.vz *= 0.2; FX.text(e.x, e.y + 2.4, e.z, `${Input.label('attack')} · FOLLOW`, { size: 13, color: '#e8e0d8', life: 0.6, pop: 1.1 }); }
        this.onHitEnemy(e, def.power, def, at);
      }
    }
    // friendly fire (co-op, GDD 14): basic attacks can catch your partner, at half damage; they can parry it
    if (Net.ffOn() && Partner.here && Partner.state !== 'dead' && Partner.state !== 'release' && !at.hits.has(Partner) && this.inSector({ x: Partner.x, y: Partner.y, z: Partner.z, r: 0.35, h: 1.8 }, def.range, def.half)) {
      at.hits.add(Partner);
      Net.send('ev', { t: 'ff', dmg: Math.round(def.dmg * 0.5), w: def.power >= 2 ? 'heavy' : def.power >= 1.3 ? 'medium' : 'light', fx: r3(this.x), fz: r3(this.z) });
      FX.clash(Partner.x, Partner.y + 1.2, Partner.z, 0.8, '#ff8fb0'); Time.freeze(0.03);
    }
    Threats.cutInSector(this, def.range, def.half);
    Breakables.hitSector(this, def.range, def.half, def.power, at); // what the cut crosses breaks (CS-121)
  },
  // A cut that met a guard: steel on steel, a jolt back up your arms, and it ends the cut's lunge. The enemy
  // counts them: a third in quick succession and you're thrown off and countered (enemies.js).
  onBlocked(e, def, at) {
    const c = e.center, fx = Math.sin(e.yaw), fz = Math.cos(e.yaw), hx = c[0] + fx * 0.45 * e.scale, hy = c[1] + 0.2, hz = c[2] + fz * 0.45 * e.scale;
    FX.burst(hx, hy, hz, 14, { dir: [-fx, 0.3, -fz], spread: 1.1, speed: [3, 9], colors: ['#ffffff', '#bfe0ff', '#7fa8d8'], life: [0.06, 0.2] });
    FX.star(hx, hy, hz, 0.7, { color: '#dff0ff', life: 0.08 });
    FX.slashLine(hx - fz * 0.5, hy + 0.35, hz + fx * 0.5, hx + fz * 0.5, hy - 0.35, hz - fx * 0.5, { color: '#bfe0ff', width: 0.035, life: 0.12 }); // their blade, where it caught yours
    Sound.enemyBlock({ pan: e.pan, n: (e.blockN || 0) });
    Time.freeze(0.035); Cam.kickDir(-Math.sin(this.yaw), 0, -Math.cos(this.yaw), 0.25);
    if (at) at.lungeV = 0; this.vx *= 0.3; this.vz *= 0.3;
    if (!e.blockTipped) { e.blockTipped = true; FX.word('GUARDED', c[0], c[1] + 1.3, c[2], 'GUARDED', { size: 13, color: '#bfe0ff', life: 0.6, pop: 1.2 }); }
    Prompt.show('Guarded. They block what they see coming.', { sub: 'PARRY THEM TO OPEN THEM UP · OR CUT FROM THE SIDE', dur: 4, key: 'guard' });
    if (e.remote) Net.send('ev', { t: 'blk', id: e.netId }); else e.blocked(Player);
  },
  // Mashed into a guard: thrown off. You're never locked out of the parry, and their counter is coming.
  deflected(fx, fz) {
    if (this.state === 'dead' || this.state === 'release') return;
    if (this.state === 'gather') this.breakGather();
    this.state = 'deflected'; this.stateT = 0; this.attack = null; this.comboQueued = false; this.stopSprint();
    const dx = this.x - fx, dz = this.z - fz, L = Math.hypot(dx, dz) || 1;
    this.vx = dx / L * 3.5; this.vz = dz / L * 3.5; this.faceTo(fx, fz);
    this.anim.play(A.hurt, 1.6);
    FX.word('DEFLECTED', this.x, this.y + 2.3, this.z, 'DEFLECTED', { size: 17, color: '#bfe0ff', life: 0.8, pop: 1.5 });
    FX.burst(this.J.haR.x, this.J.haR.y, this.J.haR.z, 18, { speed: [3, 10], colors: ['#ffffff', '#bfe0ff'], life: [0.08, 0.25] });
    Sound.deflected(); Cam.addTrauma(0.3); Cam.kickDir(dx / L, 0.2, dz / L, 0.6);
    Prompt.show('Deflected. Mashing into a guard gets you thrown off.', { sub: 'THEIR COUNTER IS COMING · PARRY IT', dur: 3.5, key: 'deflected' });
  },
  // Every hit reads along the blade's real motion: the cut mark, the spray and the camera's kick all
  // follow the direction the tip was travelling, so each cut of the string lands differently.
  cutDir() {
    const J = this.J, p = this.tipPrev || [J.tip.x, J.tip.y - 0.1, J.tip.z];
    let d = [J.tip.x - p[0], J.tip.y - p[1], J.tip.z - p[2]]; const L = Math.hypot(...d);
    if (L < 0.01) d = [Math.cos(this.yaw), 0, -Math.sin(this.yaw)]; else d = d.map((v) => v / L);
    return d;
  },
  onHitEnemy(e, power, def = {}, at = null) {
    if (Tune.get('weightPerHit') > 0) Combat.addWeight(Tune.get('weightPerHit'));
    const big = power > 1.5, d = this.cutDir();
    // the held frame shows the blade through them (its strike key), not still cocked back
    const an = this.anim, sT = strikeT(an.clip);
    if (this.state === 'attack' && sT !== null && an.clipT < sT && sT - an.clipT < 0.1) an.clipT = sT + 0.008;
    const stop = def.stop ?? (big ? 0.085 : 0.05), hs = Settings.get('hitstop');
    // caught mid-wind-up: a punish (it reads as the interrupt it is)
    const punish = e.state === 'attack' && e.atk && e.atk.def && e.atk.def.hits && e.atk.t < e.atk.def.hits[0].t;
    Time.freeze(stop);
    e.freezeFor((stop + (big || !e.alive ? 0.05 : 0.03) + (punish ? 0.04 : 0)) * hs); // the victim holds longer than the blade: the cut carries on through a body that's still stopped
    e.shake(stop * hs + 0.02, (0.03 + 0.025 * power) * (Cam.dist / 4.2), !e.onGround); // and trembles with the force going through it
    Cam.addTrauma(0.08 + power * 0.1); Cam.kickDir(d[0], d[1] * 0.6, d[2], 0.35 + power * 0.35);
    const r = Cam.right(_v1), lat = d[0] * r.x + d[2] * r.z; Cam.tilt(-Math.sign(lat) * 0.012 * power); // the frame leans with the cut
    Cam.snapKick(lat, d[1], 0.012 * power); // and the view snaps along it, then settles
    this.ribbonKick(d, 0.06 * Math.min(1.6, power)); // the scarf and hair whip with the cut
    this.smear.holdUntil = this.time + 0.09; // the blade's arc lingers
    { const H = this.smear.hist, n = H.length; for (let i = Math.max(1, n - 7); i < n; i++) FX.slashLine(H[i - 1].tx, H[i - 1].ty, H[i - 1].tz, H[i].tx, H[i].ty, H[i].tz, { color: '#ffffff', width: 0.012 + 0.012 * (i / n), life: 0.28 }); } // and its curve hangs in the air a moment
    if (big || def.finisher || def.launch >= 15) e.sqAt = Time.real; // two frames of an extreme squash on the body (Imai: 1-2 frames of 24)
    // the catch cut: a light enemy still flying in on your line, cut as it arrives
    if (e.yankUntil && Time.real < e.yankUntil && !e.caught) { e.caught = true; const c = e.center; FX.impactFrame(c[0], c[1], c[2], { dur: 0.07, mode: 'parry', color: '#cfefff', style: 'cut', ang: 0 }); Time.freeze(0.08); Sound.say('catchSnap'); FX.word('CATCH', c[0], c[1] + 1.6, c[2], 'CAUGHT', { size: 18, color: '#cfefff', life: 0.7, pop: 1.5 }); Cam.addTrauma(0.25); }
    const hx = e.x, hy = e.y + 1.1 * e.scale, hz = e.z, L = 0.9 + power * 0.2;
    FX.slashLine(hx - d[0] * L, hy - d[1] * L, hz - d[2] * L, hx + d[0] * L, hy + d[1] * L, hz + d[2] * L, { color: '#fff', width: 0.05 + power * 0.02, life: 0.18 });
    FX.slashLine(hx - d[0] * L * 0.8, hy - d[1] * L * 0.8 - 0.04, hz - d[2] * L * 0.8, hx + d[0] * L * 0.8, hy + d[1] * L * 0.8 - 0.04, hz + d[2] * L * 0.8, { color: COL.red, width: 0.02, life: 0.22 });
    FX.burst(hx, hy, hz, big ? 22 : 12, { dir: d, spread: 0.7, speed: [4, 12], colors: ['#fff', COL.gold], life: [0.08, 0.25] });
    FX.star(hx, hy, hz, big ? 1.1 : 0.7, { color: punish ? '#ff4058' : '#fff', life: 0.12, rot: Math.atan2(d[1], Math.hypot(d[0], d[2])) });
    this.squash(big ? 0.9 : 0.95);
    if (def.launch >= 15) { // a launch: a column of dust and air off the ground under them
      FX.ring(e.x, e.y + 0.05, e.z, 0.3, 2.4, { color: '#e8e0d8', life: 0.3, thick: 0.06, ground: true });
      for (let i = 0; i < 10; i++) FX.spark(e.x + rand(-0.4, 0.4), e.y + 0.2, e.z + rand(-0.4, 0.4), rand(-1, 1), rand(8, 16), rand(-1, 1), { color: '#e8e0d8', life: 0.3, grav: 20, width: 0.03 });
      FX.dust(e.x, e.y, e.z, 8, { speed: 3, up: 3 });
      if (def.heavy && at && !at.inked) { at.inked = true; FX.impactFrame(hx, hy, hz, { dur: 0.08, mode: 'parry', color: COL.gold, style: 'cut', ang: this.bladeScreenAng() }); }
    }
    if (def.finisher && at && !at.inked) { at.inked = true; FX.impactFrame(hx, hy, hz, { dur: 0.1, mode: 'parry', color: COL.gold, style: 'ring' }); FX.zoomBlur(hx, hy, hz, 0.5); } // the finisher is the weighty one
    this.chainHits = (this.chainHits || 0) + 1;
    if (this.chainHits >= 4) FX.text(hx, hy + 1.2, hz, `${this.chainHits}`, { size: 14 + Math.min(12, this.chainHits), color: this.chainHits >= 8 ? COL.gold : '#e8e0d8', life: 0.45, pop: 1.3 });
    this.hitsThisTick = this.hitTick === this.time ? (this.hitsThisTick || 0) + 1 : 0; this.hitTick = this.time; // the wheel: several in one tick ratatat instead of piling up
    Sound.say(def.hitSnd || 'hit', { pan: panOf(e.x, e.z), power, stop: stop * hs, cut: def.cut || 0, chain: this.chainHits, punish, seq: this.hitsThisTick });
  },
  // The motion ribbons react to force: a hit flicks them along the cut, a parry blows them back, a kill throws them.
  ribbonKick(d, k) {
    k = Math.min(0.15, k) * Settings.get('motionFx');
    for (const rope of [this.scarf, this.hair, this.tails[0], this.tails[1]]) {
      if (!rope) continue; const n = rope.pts.length;
      for (let i = 1; i < n; i++) { const p = rope.pts[i], w = k * (i / n); p.px -= d[0] * w; p.py -= d[1] * w; p.pz -= d[2] * w; }
    }
  },
  // the fall and the plummet land: the ground takes it
  bladeScreenAng() { // the blade's angle on screen (radians, 0 = right): an ink frame's lines run along the cut that made it
    const a = R.toUV(this.J.haR.x, this.J.haR.y, this.J.haR.z), b = R.toUV(this.J.tip.x, this.J.tip.y, this.J.tip.z), asp = R.camera ? R.camera.aspect : 1.7;
    return Math.atan2(b[1] - a[1], (b[0] - a[0]) * asp);
  },
  // style (CS-161, 2026-10-02: no two moves share a look): 'slam' (a slam attack: as it was), 'column' (the plummet: straight down,
  // so everything goes straight up: a tight ring, a pillar of dust, debris thrown high, a short star of cracks), 'crater' (the drag
  // slam: a body driven in: a low wave of dust rolling outward, slabs thrown wide, long cracks); quiet: the caller plays its own sound
  groundSlam(k, dir, quiet = false, style = 'slam') {
    const x = this.x + dir[0] * 1.2, z = this.z + dir[1] * 1.2, y = this.y;
    if (style === 'column') {
      this.groundCracks(x, y, z, 7, 0.9 + k * 0.5, { color: '#e8d8c0', width: 0.035, life: 1.2 });
      FX.ring(x, y + 0.05, z, 0.2, 1.4 + k * 0.6, { color: '#fff2dc', life: 0.22, thick: 0.12, ground: true, ease: 'outQuart' });
      for (let i = 0; i < 14; i++) FX.dust(x + rand(-0.3, 0.3), y + rand(0, 0.4), z + rand(-0.3, 0.3), 1, { speed: 0.6, up: rand(5, 9), size: [0.35, 0.8], life: [0.5, 1] }); // the pillar
      for (let i = 0; i < 12; i++) FX.shard(x + rand(-0.3, 0.3), y + 0.05, z + rand(-0.3, 0.3), rand(-1.2, 1.2), rand(7, 13), rand(-1.2, 1.2), { size: rand(0.05, 0.12), color: pick(['#9a90a4', '#7e7488', '#b8aec0']), life: 1.3, grav: 24 });
    } else if (style === 'crater') {
      this.groundCracks(x, y, z, 9 + Math.round(k * 2), 2 + k, { color: '#e8d8c0', width: 0.045, life: 1.8 });
      FX.ring(x, y + 0.05, z, 0.5, 3.5 + k * 1.5, { color: '#e8e0d8', life: 0.45, thick: 0.1, ground: true });
      FX.ring(x, y + 0.04, z, 0.3, 1.8 + k * 0.6, { color: '#ffd9a0', life: 0.25, thick: 0.14, ground: true });
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + rand(-0.1, 0.1); FX.dust(x + Math.sin(a) * 0.6, y, z + Math.cos(a) * 0.6, 1, { dir: [Math.sin(a), Math.cos(a)], speed: 6 + k * 2, size: [0.4, 0.9], up: 0.3, life: [0.6, 1.1] }); } // the wave, rolling out low
      for (let i = 0; i < 10; i++) { const a = rand(0, TAU), sp = rand(4, 9); FX.shard(x, y + 0.05, z, Math.sin(a) * sp, rand(3, 6), Math.cos(a) * sp, { size: rand(0.12, 0.22), color: pick(['#2a2230', '#3a3240', '#8a8094']), life: 1.4, grav: 22 }); } // slabs
    } else {
      this.groundCracks(x, y, z, 5 + Math.round(k * 3), 1.4 + k, { color: '#e8d8c0', width: 0.04, life: 1.4 });
      FX.ring(x, y + 0.05, z, 0.3, 2.5 + k * 1.5, { color: '#e8e0d8', life: 0.35, thick: 0.08, ground: true });
      FX.dust(x, y, z, 12 + Math.round(k * 8), { speed: 5 + k * 2, size: [0.3, 0.8], life: [0.4, 0.9] });
      for (let i = 0; i < 8; i++) FX.shard(x, y + 0.05, z, rand(-3, 3), rand(3, 7), rand(-3, 3), { size: rand(0.04, 0.1), color: '#3a3042', life: 0.9 });
    }
    Cam.addTrauma(0.3 + k * 0.2); Cam.kickDir(0, -1, 0, 1 + k); Breakables.blast(x, y, z, 2 + k * 1.2, 1.5 + k);
    if (style === 'column') { Destruct.hit(x, y + 0.6, z, 2.2, 3.5); Destruct.crater(x, y, z, 1.5); } else if (style === 'crater') { Destruct.hit(x, y + 0.8, z, 2.8, 4.5); Destruct.crater(x, y, z, 2.3); } else Destruct.hit(x, y + 0.8, z, 1.6, 3); // the roof under it, and anything standing there
    if (!quiet) Sound.say(style === 'column' ? 'plummetLand' : style === 'crater' ? 'dragLand' : 'slamAttack', { k });
  },
  // the air string's end: straight down, cutting whatever is under you, and the ground pops them up
  statePlummet(dt, at, def) {
    if (at.t < 0.06) { this.vy = Math.max(this.vy - 40 * dt, 0); this.move(dt); return; } // the hitch at the top
    if (!this.onGround && !at.landed) {
      this.vy = -30; this.vx *= 0.9; this.vz *= 0.9; this.move(dt);
      if (chance(0.6)) FX.ghost(this, '#e8f6ff', 0.35, 0.15);
      for (const e of Enemies.list) if (e.alive && !at.hits.has(e) && e.state !== 'spawn' && Math.hypot(e.x - this.x, e.z - this.z) < def.range + e.r && e.y < this.y + 0.5 && e.y + e.h > this.y - 3) { at.hits.add(e); e.takeHit({ dmg: def.dmg, dir: [e.x - this.x, e.z - this.z], power: def.power, kind: 'slash' }); this.onHitEnemy(e, def.power, def, at); }
      return;
    }
    if (!at.landed) { // the ground takes it, and everything near bounces
      at.landed = true; at.landT = at.t; this.vx = this.vz = 0;
      this.anim.play(A.plungeLand, 1); this.groundSlam(1.3, [0, 0], false, 'column');
      for (const e of Enemies.list) if (e.alive && e.state !== 'spawn' && Math.hypot(e.x - this.x, e.z - this.z) < 3.2 + e.r && Math.abs(e.y - this.y) < 1.5) { e.takeHit({ dmg: def.dmg * 0.6, dir: [e.x - this.x, e.z - this.z], power: 1.4, kind: 'slash', launch: 7 }); if (!at.hits.has(e)) this.onHitEnemy(e, 1.4, def, at); }
      FX.impactFrame(this.x, this.y + 0.5, this.z, { dur: 0.09, mode: 'parry', color: COL.gold, style: 'drop' });
    }
    this.move(dt);
    if (at.t - at.landT > 0.42 || (at.t - at.landT > 0.2 && Input.peek('attack', 0.1))) { this.state = 'free'; this.attack = null; this.combo = 0; }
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
    FX.word('READ', this.x, this.y + 2.3, this.z, 'READ', { size: 20, color: '#e8f6ff', life: 0.9, pop: 1.6 });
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
  // The air's budget (the user, 2026-09-26: "player just keeps floating in the air when mashing and never comes
  // back down"): 0 for the first four air cuts, rising to 1 by the eighth. It takes the lift out of the cuts and
  // the juggle and gives gravity back; the ground resets it. Two air lunges a trip, so you can't climb on them.
  airTired() { return clamp01(((this.airCuts || 0) - 4) / 4); },
  // The send-off (the air string's fourth cut): they go ~7 m, you flip back, and it earns another wheel to go after them.
  airSend(e, def, at) {
    if (!def.send || !e.alive) return;
    const f = [Math.sin(this.yaw), Math.cos(this.yaw)];
    e.vx = f[0] * def.send; e.vz = f[1] * def.send; if (!e.cfg.fly) e.vy = Math.max(e.vy, 2.5);
    if (at.sent) return; at.sent = true;
    this.wheelUsed = false; this.vy = 5; this.vx = -f[0] * 3; this.vz = -f[1] * 3; this.flipT = 0.0001;
    const c = e.center; FX.ring(c[0], c[1], c[2], 0.3, 2.2, { color: '#ffffff', life: 0.22, thick: 0.07 }); Cam.kickDir(f[0], 0, f[1], 0.4);
  },
  // Enemy Step (DMC, Bayonetta): jump beside someone in the air and you kick off them. It gives the height back,
  // a fresh double jump, some of the air budget, and the wheel again. It's how a good player stays up.
  enemyStepTarget() {
    let best = null, bd = 3.2; // generous: a step is a skill move, missing it for a hand's width feels wrong
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn' || (e === this.stepE && this.time - this.stepAt < 0.5)) continue;
      const c = e.center, d = Math.hypot(c[0] - this.x, c[1] - (this.y + 0.9), c[2] - this.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  },
  enemyStep(e) {
    this.leaveMoveState(); this.state = 'free'; this.stateT = 0; this.attack = null; this.stepE = e; this.stepAt = this.time;
    this.vy = 9.5; this.airJumps = 1; this.airCuts = Math.max(0, (this.airCuts || 0) - 3); this.wheelUsed = false; this.jumpCut = true; this.flipT = 0.0001;
    const dx = this.x - e.x, dz = this.z - e.z, d = Math.hypot(dx, dz) || 1; this.vx = dx / d * 3; this.vz = dz / d * 3;
    e.freezeFor(0.18); e.shake(0.1, 0.08, !e.onGround); if (!e.cfg.fly && !e.onGround) e.vy = Math.min(e.vy, -3); // stepped on: pushed down a little
    const c = e.center; FX.ring(c[0], c[1] + 0.6, c[2], 0.2, 1.4, { color: '#ffffff', life: 0.22, thick: 0.08 }); FX.dust(c[0], c[1] + 0.6, c[2], 5, { speed: 2 });
    this.squash(1.2); FX.ghost(this, '#e8f2ff', 0.3, 0.2); Sound.say('enemyStep');
  },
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
    this.onHitEnemy(e, power, { stop: 0.04, cut: 3 }, null);
  },
  elimCleave(main, dmg, power, launch, color) { // the cut lands on them, and on whoever stands beside them (3.2 m, a 150° fan)
    if (main && main.alive) this.elimHit(main, dmg, power, launch, color);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); let n = main ? 1 : 0;
    for (const o of Enemies.list) {
      if (o === main || !o.alive || o.state === 'spawn' || Math.abs(o.y - this.y) > 3) continue;
      const dx = o.x - this.x, dz = o.z - this.z, d = Math.hypot(dx, dz) || 1;
      if (d > 3.2 + o.r || (dx * fx + dz * fz) / d < -0.25) continue;
      o.takeHit({ dmg: Math.round(dmg * 0.7), dir: [dx, dz], power: power * 0.8, kind: 'slash', launch, breakGuard: true }); n++;
      const c = o.center; FX.slashLine(c[0] - dz / d, c[1], c[2] + dx / d, c[0] + dz / d, c[1], c[2] - dx / d, { color, width: 0.05, life: 0.22 });
    }
    Sound.elimCut(this.elm ? this.elm.step : 0, { pan: main ? panOf(main.x, main.z) : 0, n });
    for (const o of Enemies.list) if (o.alive && !o.remote && Math.hypot(o.x - this.x, o.z - this.z) < 4.5) { o.vx = 0; o.vz = 0; } // juggled where they stand (Victor's opponent never leaves the frame): a cut that knocked them 3-4 m off took them out of the slam's reach
  },
  elimArc(u, v, r, a, { y = 0.8, ...o } = {}) { // a crescent centred on the body, in the plane of u (where it starts) and v (where it sweeps)
    const n = (q) => { const L = Math.hypot(q[0], q[1], q[2]) || 1; return [q[0] / L, q[1] / L, q[2] / L]; }, U = n(u); let V = n(v); const d = U[0] * V[0] + U[1] * V[1] + U[2] * V[2]; V = n([V[0] - U[0] * d, V[1] - U[1] * d, V[2] - U[2] * d]);
    FX.crescent([this.x, this.y + y, this.z], U, V, r, a, o);
  },
  elimNext() { // the next beat of the combo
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
      this.elimCleave(e, 14, 1.5, 0, '#ff5a3a'); this.elimArc([0, 1, 0], [dx, 0, dz], 1.7, 3.0, { y: 0.6, w: 0.55 }); // the red crescent, top to bottom through them if (e.alive && !e.cfg.fly) e.vy = -24; Cam.kickDir(0, -1, 0, 1); Time.freeze(0.03);
      this.vy = -10; m.at = this.stateT + 0.3; return;
    }
    if (m.step === 2) { // beside them on the roof, and back up
      const [x, z] = World.clampInside(e.x - dx * 1.2, e.z - dz * 1.2, 0.6); this.elimBlink(x, gy(x, z), z); this.faceTo(e.x, e.z);
      this.anim.play(A.elimRise, 1); this.anim.clipT = (strikeT(A.elimRise) || 0.12) - 0.02;
      this.elimCleave(e, 14, 1.5, 6); this.elimArc([-dz * 0.6, -0.8, dx * 0.6], [dx * 0.6 + dz * 0.4, 0.55, dz * 0.6 - dx * 0.4], 1.8, 2.6, { y: 0.9, w: 0.5 }); // and back up, low left to high right Cam.kickDir(0, 1, 0, 0.6); Time.freeze(0.03); m.at = this.stateT + 0.36; return; // a short pop (launch 6, ~0.6 m), so they hang in front of the overhead instead of flying out of it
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
    Time.freeze(0.055); Cam.snapKick(1, 0, 0.03); Cam.addTrauma(0.6); Sound.elimSlam(n, 0.06 * Settings.get('hitstop'));
    m.done = true; m.endAt = this.stateT + 0.5;
  },
  elimEnd() { if (this.state === 'elim') { this.state = 'free'; this.anim.setProc(procIdle, 0.25); } this.elm = null; },
  stateElim(dt) {
    const m = this.elm; if (!m) return this.elimEnd();
    if (Input.peek('jump', 0.12) && this.onGround) return this.elimEnd(); // out at any beat: the jump is free's to take (a dash is moveInput's, which leaves through leaveMoveState)
    this.hyperarmor = Math.max(this.hyperarmor, 0.1); // mid-combo, a blow still hurts but can't stop it
    if (m.pend && this.stateT >= m.pend.at) { const f = m.pend.fn; m.pend = null; f(); }
    else if (m.pend) { if (m.e.alive) m.e.freezeFor(0.05); return; } // the held draw: still, and so are they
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

  // ── parry ──────────────────────────────────────────────────────────────────
  tryParry() {
    if (this.state === 'dead' || this.state === 'release') return;
    if (this.state === 'gather') this.abandonGather('parry');
    if (this.rust > 0) { this.rustFlash = 1; Sound.rust(); return; }
    // pressing again while an unanswered window is still open is a guess, not a read
    if (this.parryWin > 0 && !this.caught) { this.parryWin = 0; this.rust = PARRY_RUST; this.rustFlash = 1; Sound.rust(); return; }
    this.parryWin = PARRY_WINDOW * Tune.get('parryWindow') * (Touch.a('tParry') ? 2 : 1); this.caught = false; this.parryPressAt = Time.real; // touch assist: twice the window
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
    this.anim.overlay = null; this.anim.ovW = 0; // a pressed parry's whiff arms go: pressed and carried are the same pose
    this.rimPulse = 1; // the hero's rim carries the parry's energy for a beat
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
      const c = this.hero === 'clyde' && A.cParries ? pickFrom(A.cParries) : cls === 'medium' ? pickFrom(A.parryMediums)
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
      Sound.say('parryRound');
    }
    if (!this.onGround) { this.vy = Math.max(this.vy, heavy ? 7 : 5); this.airJumps = 1; this.airDash = 1; this.jumpCut = true; }
    { const L = Math.hypot(this.x - s.fx, this.z - s.fz) || 1; this.ribbonKick([(this.x - s.fx) / L, 0.2, (this.z - s.fz) / L], heavy ? 0.12 : 0.08); } // blown back by the blow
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
      if (chance(dt * 40)) FX.chips(J.ftR.x, this.y, J.ftR.z, { dir: [this.vx, 0.4, this.vz], n: 1, speed: [2, 5], size: [0.02, 0.05] }); // the skid gouges the roof
      if (chance(dt * 60)) FX.spark(J.ftL.x, this.y + 0.03, J.ftL.z, rand(-3, 3), rand(1, 3), rand(-3, 3), { color: COL.gold, life: 0.2 });
      if (chance(dt * 70)) { const m = rand(0.3, 0.8); FX.spark(lerp(J.haR.x, J.tip.x, m), lerp(J.haR.y, J.tip.y, m), lerp(J.haR.z, J.tip.z, m), rand(-5, 5), rand(-2, 5), rand(-5, 5), { color: pick(['#fff', COL.gold, COL.cyan]), life: 0.18 }); }
      Cam.trauma = Math.max(Cam.trauma, 0.22);
    }
    if (t >= 0.43 && !this.shoved) {
      this.shoved = true;
      FX.burst(J.tip.x, J.tip.y, J.tip.z, 18, { dir: [Math.sin(this.yaw), 0.2, Math.cos(this.yaw)], spread: 1, speed: [4, 10], colors: ['#fff', COL.gold], life: [0.1, 0.3] });
      FX.ring(J.tip.x, J.tip.y, J.tip.z, 0.05, 0.9, { color: '#fff', life: 0.2, thick: 0.1 });
      Cam.kickDir(Math.sin(this.yaw), 0, Math.cos(this.yaw), 1); Sound.say('strainShove');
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
    if (!s.friendly) Arcade.onHurt(); // a partner's stray cut stings (health, a shove) but costs no streak, no Weight, no UNTOUCHED
    let dmg = Settings.get('oneHit') && !s.friendly ? this.hp + this.over : s.dmg * (s.friendly ? 1 : Tune.get('enemyDmg'));
    if (this.over > 0) { const a = Math.min(this.over, dmg); this.over -= a; dmg -= a; FX.burst(this.x, this.y + 1.2, this.z, 10, { speed: [2, 6], colors: [COL.gold, '#fff'], life: [0.1, 0.3] }); } // the overflow takes it first
    this.hp -= dmg;
    Touch.buzz(35);
    if (Settings.get('playerNumbers') && s.dmg > 0) FX.text(this.x, this.y + 2.1, this.z, `-${Math.round(s.dmg)}`, { size: 22 + 4 * Math.log10(s.dmg), color: '#ff4058', life: 1, vy: 110, num: true }); // what that cost you
    if (!s.friendly) Combat.breakStreak();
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
    if (!Net.connected) Time.slowmo(0.2, 0.6, 1); // co-op: your death doesn't slow your partner's world
    FX.screenFlash(0.4, '#ff2040');
    Cam.punchZoom(0.08);
    Game.onPlayerDeath();
  },

  // ── the debt ───────────────────────────────────────────────────────────────
  startGather() {
    this.state = 'gather'; this.stateT = 0; this.gatherT = 0; this.gatherLevel = 0; this.releaseQueued = false; this.attack = null; this.gatherForm = null;
    this.starSh = null; this.starGrow = 0; this.starLit = false; this.starLevel = 0; this.starCam = null; this.thunderN = -1;
    this.anim.setProc(procGather, 0.12);
    Sound.gatherStart();
    Time.ambientTarget = 0.55;
    Cam.distTarget = 4.6;
    FX.ring(this.x, this.y + 0.05, this.z, 7, 0.3, { color: GATHER_TINT[Game.counterForm(0)].main, life: 0.45, thick: 0.05, ground: true, ease: 'inCubic' });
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
    const tint = GATHER_TINT[Game.counterForm(this.gatherLevel)]; // the charge in the Counter's own colours (the user, 2026-09-29: "flame dragon is red yet the charge remains golden")
    if (L > this.gatherLevel) {
      this.gatherLevel = L;
      Sound.releaseLevel(L);
      FX.ring(this.x, this.y + 1.1, this.z, 0.2, 2.4 + L * 0.5, { color: L >= 3 ? tint.hi : tint.main, life: 0.4, thick: 0.05 });
      FX.glow(this.x, this.y + 1.1, this.z, 1.6 + L * 0.3, tint.main, 0.25);
      if (tint.bolts) for (let k = 0; k < 2 + L; k++) { const a = rand(0, TAU), rr = rand(1.5, 3 + L * 0.4); this.bolt(this.x + Math.cos(a) * rr, this.y + rand(0, 2.5), this.z + Math.sin(a) * rr, this.x, this.y + 1.1, this.z, { color: '#dff4ff', width: 0.03, life: 0.14, jag: 0.5 }); } // each level cracks in
      Cam.addTrauma(0.08 + L * 0.03); Cam.distTarget = Math.max(3.4, 4.6 - L * 0.25);
      HUD.gatherLevel(L);
    }
    Sound.gatherTick(this.gatherT);
    const pull = 3 + this.gatherLevel * 3 + Combat.debt * 0.3; // the world is pulled toward the blade
    for (let i = 0; i < pull * dtReal * 20; i++) {
      const a = rand(0, TAU), b = rand(-0.6, 0.9), rr = rand(2.5, 6 + this.gatherLevel);
      const px = this.x + Math.cos(a) * rr, py = this.y + 1.1 + b * rr * 0.5, pz = this.z + Math.sin(a) * rr;
      FX.spark(px, py, pz, (this.x - px) * 3.2, (this.y + 1.1 - py) * 3.2, (this.z - pz) * 3.2, { color: chance(0.7) ? pick(tint.list) : tint.hi, life: 0.3, width: rand(0.015, 0.035), grav: 0, drag: 0.5, len: 0.02 });
    }
    // Which Counter: the Weight decided it the moment you started (counters.js). The charge
    // grows it, and the gather shows exactly how: the Release's dome, the Flame Dance's marked
    // targets, the Star's footprint on the ground ahead.
    const form = Game.counterForm(this.gatherLevel), F = COUNTER_FORMS[form], CL = Math.max(1, this.gatherLevel), J = this.J;
    if (form !== this.gatherForm) {
      this.gatherForm = form;
      FX.text(this.x, this.y + 2.6, this.z, F.name, { size: 24, color: F.color, life: 1.8, pop: 1.6 });
      FX.ring(this.x, this.y + 1.1, this.z, 0.2, 5, { color: F.color, life: 0.5, thick: 0.08 });
      Sound.say('gatherTier', { tier: form === 'star' ? 6 : form === 'kagura' ? 4 : 2 }); Cam.addTrauma(0.15);
      if (form === 'star') { // the command: face where the camera looks; the shot opens out to the side of it
        Sound.starCommand(); FX.impactFrame(this.x, this.y + 1.2, this.z, { dur: 0.1, mode: 'color', color: '#ff2440' });
        this.yaw = Math.atan2(-Math.sin(Cam.yaw), -Math.cos(Cam.yaw));
        const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
        this.starSide = (Cam.pos.x - this.x) * fz - (Cam.pos.z - this.z) * fx >= 0 ? 1 : -1;
      }
    }
    this.sheathed = form === 'release' || form === 'thunder'; // the iai stances: the blade waits in its scabbard
    this.bladeFlash = Math.max(this.bladeFlash, Math.min(1, 0.25 + CL * 0.1)); // brighter with every level
    if ((form === 'release' || form === 'thunder') && this.gatherT % 1.3 < dtReal) { const h = this.J.head, f = [Math.sin(this.yaw), Math.cos(this.yaw)]; for (let i = 0; i < 3; i++) FX.smoke(h.x + f[0] * 0.18, h.y - 0.05, h.z + f[1] * 0.18, { r: 0.08, life: 0.9, color: '#d8d0c8', vy: 0.25, alpha: 0.35 }); } // the breath, Zenitsu's
    if (form === 'release') { // a dome: the reach, growing with the charge
      const Rr = Game.releaseRadius(Combat.debt, CL);
      for (let i = 0; i < 6; i++) { const h = Rr * (i / 6) * 0.55, rr = Math.sqrt(Math.max(0, Rr * Rr - (h / 0.55) * (h / 0.55))); FX.quad(T_GROUND_RING, this.x, this.y + 0.05 + h, this.z, i === 0 ? '#fff3c8' : COL.gold, 0.6 * (1 - i / 7), rr, { thick: i === 0 ? 0.07 : 0.045 }); }
      FX.keyLight(J.tip.x, J.tip.y, J.tip.z, 0.4 + CL * 0.12, COL.gold);
    } else if (form === 'thunder') { // low and still; lightning answers out of the ground; the path lies ahead, a star at every corner
      const cy = Math.atan2(-Math.sin(Cam.yaw), -Math.cos(Cam.yaw)); this.yaw += wrapAngle(cy - this.yaw) * (1 - Math.exp(-8 * dtReal)); // it goes where you look
      const plan = Game.thunderPlan(this.gatherLevel), gold = plan.god;
      FX.blackout(0.25); FX.keyLight(J.haR.x, J.haR.y, J.haR.z, 0.8 + CL * 0.12, '#bfe8ff');
      FX.quad(T_GLOW, J.haR.x, J.haR.y, J.haR.z, '#ffe7a8', 0.5 + 0.3 * Math.sin(this.time * 9), 0.25); // the guard, a hair out
      if (chance(dtReal * (2 + CL * 1.3))) { const a = rand(0, TAU), rr = rand(0.9, 2.6 + CL * 0.2), x = this.x + Math.cos(a) * rr, z = this.z + Math.sin(a) * rr; this.bolt(x, this.y, z, x + rand(-0.5, 0.5), this.y + rand(1.5, 3 + CL * 0.3), z + rand(-0.5, 0.5), { color: '#dff4ff', width: 0.035, life: 0.12, jag: 0.4 }); }
      // (the path is planned on the map after you let go, 2026-09-28: the charge shows how many points you'll get)
      const nPts = gold ? 10 : Math.max(1, Math.min(9, this.gatherLevel));
      if (this.thunderN !== nPts + (gold ? 100 : 0)) { this.thunderN = nPts + (gold ? 100 : 0); FX.text(this.x, this.y + 2.3, this.z, gold ? '10 POINTS · A HUNDRED' : `${nPts} POINT${nPts > 1 ? 'S' : ''}`, { size: gold ? 24 : 20, color: gold ? '#ffe7a8' : '#bfe8ff', life: gold ? 1.8 : 1, pop: 1.5 }); if (gold) { FX.screenFlash(0.4, '#dff4ff'); Sound.say('thunderCharge'); HUD.notes.push({ text: `LEVEL ${THUNDER_GOD_LEVEL} · LET GO, THEN RAPID CLICK ${Input.label('attack')}`, t: 0, color: '#ffe7a8' }); } }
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
    Sound.thunderHum(form === 'thunder' ? Math.min(1, 0.2 + CL * 0.08) : 0);
    if (this.releaseQueued && this.gatherT >= PL.GATHER_LEVELS[0]) { Game.startCounter(this.gatherLevel); return; }
    if (!Input.held('release')) { if (this.gatherT >= PL.GATHER_LEVELS[0]) Game.startCounter(this.gatherLevel); else this.releaseQueued = true; }
  },
  abandonGather(reason) {
    Sound.gatherStop(false); Sound.starHum(0); Sound.thunderHum(0); Cam.cine = null; this.sheathed = false;
    const lost = Combat.debt; Combat.debt = 0; HUD.debtLost(lost, reason);
    this.state = 'free'; this.gatherT = 0; this.gatherLevel = 0;
    Time.ambientTarget = 1; Cam.distTarget = Game.camDist();
    this.anim.setProc(procIdle, 0.08);
    FX.burst(this.x, this.y + 1.1, this.z, 20, { speed: [1, 4], colors: [COL.gold], life: [0.2, 0.5], grav: 4 });
  },
  breakGather() {
    Sound.gatherStop(true); Sound.breakCharge(); Sound.starHum(0); Sound.thunderHum(0); Cam.cine = null; this.sheathed = false;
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
      else if (this.state === 'release' && this.sheathed && Game.release && Game.release.form === 'thunder') proc = procThunderHold;
      else if (this.state === 'iaiCharge') proc = procIai;
      else if (this.state === 'dash' || this.state === 'dead' || this.state === 'mantle' || this.state === 'heroLand' || this.state === 'elim') proc = null;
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
    if (this.hp < 30 && this.state === 'free' && this.onGround && Math.hypot(this.vx, this.vz) < 3) { const b = heartbeat(this.time); a.pose.lean += 0.12; a.pose.hy -= 0.04 + 0.03 * b; a.pose.hdP += 0.1 * b; } // hurt: hunched, the breath heaving
    if (this.state === 'wheel') a.pose.flip = (this.stateT * 22) % TAU;
    else if (this.state === 'wheelCharge') a.pose.flip = (this.stateT * (5 + 3 * (this.wc ? this.wc.L : 0)) * Math.min(1, this.stateT * 4)) % TAU; // winding: the body turns over, faster with each level
    else if (this.flipT > 0) {
      this.flipT += dt; const u = clamp01(this.flipT / 0.4);
      a.pose.flip = Ease.outCubic(u) * TAU;
      if (u < 1) { a.pose.fRy = Math.max(a.pose.fRy, 0.4); a.pose.fLy = Math.max(a.pose.fLy, 0.3); }
      else { this.flipT = 0; a.pose.flip = 0; }
    } else a.pose.flip = 0;
    if (this.hero === 'clyde' && typeof Gun !== 'undefined') Gun.pose(this, a.pose, dt); // his arms hold the gun, whatever the legs are doing (clyde.js)
    solveRig(this, this.J);
    const J = this.J;
    if (this.hero !== 'clyde') this.smear.push(J.haR, J.tip, this, this.time); // (no blade, no blade trail: a phantom sword swung with Clyde, CS-005)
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
    this.rimPulse = Math.max(0, (this.rimPulse || 0) - (Time.real - (this.rimT ?? Time.real)) * 5); this.rimT = Time.real;
    f.setVein(Combat.tier > 0 ? clamp01(Combat.tier / 5) * 0.8 * Math.max(0.3, Settings.get('motionFx')) : 0, Time.real);
    f.setRim(gathering ? COL.gold : this.rimPulse > 0.01 ? mixHex(COL.bone, tierColor(Combat.tier), this.rimPulse) : COL.bone, gathering ? 1.6 : 1 + 1.4 * this.rimPulse);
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
