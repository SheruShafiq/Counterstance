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
// a press of parry with her blade reversed (2026-11-26): the reversed blade raised along her forearm, as a real parry from it is taken
// (veemove.js parryFrom), not flipped 150° to the forward guard in two frames
A.whiffRev = clip(0.22, [K(0.04, PD({ rR: 0.3, aR: 40, yR: -0.16, bY: 164, bP: 40, bR: 90, grip: 0 }), 'outQuad'), K(0.22, PD({ rR: 0.24, aR: 70, yR: -0.36, bY: 164, bP: 50, bR: 90, grip: 0 }))]);
A.land.armsIn = 0.22; A.landFirm.armsIn = 0.14; A.landHeavy.armsIn = 0.16; A.stumbleLand.armsIn = 0.2; // (a landing's arms come into its guard over its first part: rig.js armsIn, 2026-11-26)

// hit sectors: range (m), half-angle (deg), damage
const DIVE_WAVE_COST = 10; // the dive's second wave needs this much Weight to charge, and spends all you hold
// Combo pass 1 (2026-09-25): a five-cut ground string whose shapes alternate so the smears draw a
// pattern (draw, return, thrust, wheel, fall); an air string of two cuts and a plummet; a dash-slash
// and a sprint lunge that carry their speed. stop = hit-stop, cut = which swing sound.
const ATTACKS = {
  s1: { clip: 'slash1', swing: 0.06, active: [0.105, 0.17], range: 2.4, half: 72, dmg: 12, lunge: 5.5, cancel: 0.22, power: 1, stop: 0.045, cut: 0 },
  s2: { clip: 'slash2', swing: 0.05, active: [0.1, 0.16], range: 2.4, half: 72, dmg: 12, lunge: 6, cancel: 0.22, power: 1, stop: 0.05, cut: 1 },
  s3: { clip: 'thrust', swing: 0.07, active: [0.105, 0.17], range: 3.5, half: 24, dmg: 15, lunge: 10, cancel: 0.26, power: 1.3, stop: 0.06, cut: 2 },
  s4: { clip: 'wheel', active: [0.08, 0.28], range: 2.7, half: 180, dmg: 14, lunge: 3, cancel: 0.3, power: 1.3, stop: 0.05, cut: 3, spin: [0.08, 0.28] },
  s5: { clip: 'fallCut', active: [0.27, 0.35], range: 3.1, half: 70, dmg: 30, lunge: 5, cancel: 0.6, power: 2.2, stop: 0.1, cut: 4, hop: 0.1, slam: 0.27, launch: 4, finisher: true },
  // the air string (pass 3): four cuts that each have their own shape, the last one sending them off
  air: { clip: 'airRise', active: [0.08, 0.16], range: 2.4, half: 80, dmg: 14, lunge: 0, cancel: 0.2, power: 1, stop: 0.05, cut: 0 },      // 1 the rising cut: low left to high right
  air2: { clip: 'airTurn', active: [0.06, 0.26], range: 2.7, half: 180, dmg: 13, lunge: 0, cancel: 0.28, power: 1.1, stop: 0.04, cut: 3, spin: [0.06, 0.26] }, // 2 the turn: the whole body round once, flat
  air3: { clip: 'airSplit', active: [0.12, 0.18], range: 2.5, half: 70, dmg: 20, lunge: 0, cancel: 0.26, power: 1.6, stop: 0.07, cut: 1 },   // 3 the split: straight down from over the head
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
ATTACKS.riseCut = { clip: 'riseCut', swing: 0.05, active: [0.104, 0.17], range: 2.7, half: 70, dmg: 14, lunge: 3, cancel: 0.3, power: 1.4, launch: 15, stop: 0.07, cut: 1, follow: true };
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
const WHEEL_LEVELS = [0.3, 0.65, 1.0, 1.35], WHEEL_COST = 5, SPRAY_COST = 2; // the wheel's charge: level 1 free, each one past it costs Weight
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
    this.hero = HEROES[Settings.get('hero')] ? Settings.get('hero') : 'vee'; // who you play (heroes.js), every hero's state fresh
    this.useFig(this.hero);
    if (!this.J) {
      this.J = newJoints();
      this.scarf = new Rope3(11, 0.085, x, 1.5, z); this.hair = new Rope3(5, 0.07, x, 1.7, z);
      this.tails = [new Rope3(5, 0.1, x, 0.9, z), new Rope3(5, 0.1, x, 0.9, z)];
      this.ribbons = { scarf: new Ribbon(11, 0.12, 0.04, '#f2efe6'), hair: new Ribbon(5, 0.07, 0.01, '#0b0a10'), t0: new Ribbon(5, 0.16, 0.06, '#0b0a10'), t1: new Ribbon(5, 0.14, 0.05, '#15121c') };
      this.smear = new Smear('#e6f6ff', 24, true);
    }
    solveRig(this, this.J);
    this.scarf.reset(x, 1.5, z); this.hair.reset(x, 1.7, z); this.tails[0].reset(x, 0.9, z); this.tails[1].reset(x, 0.9, z);
    this.smear.hist.length = 0;
    for (const k in HEROES) if (HEROES[k].reset) HEROES[k].reset(this);
    this.fig.setRim(this.def.rim);
    // A fresh start is a clean slate (CS-179): the hero's clock starts again and nothing it remembers is "a moment ago". A restart
    // carried these over (the next parry's side and variant, a backstep, the stride's phase, when you last parried or dashed), so a
    // retry's first parry could play unlike the first run's, and repeat runs of a test drifted (the checks put them back by hand).
    Object.assign(this, { time: 0, lastParryAt: -9, prevParryAt: -9, atkEndAt: -9, lastDashAt: -9, relAt: -9, stepAt: -9, stepE: null, mendDryAt: 0, chiburiAt: 0, attackDownAt: -1,
      hitTick: -1, hitsThisTick: 0, caught: false, backstep: false, runPhase: 0, parrySide: 0, parryVar: 0, preDashSpeed: 0, rimPulse: 0,
      exert: 0, breathPh: 0, turn: 0, bankK: 0, rock: 0, rockV: 0, lookY: 0, lookP: 0, accelLean: 0, _h: undefined, _fv: undefined }); // (how they carry themselves, fresh: manner, anims.js)
    this.smear.holdUntil = 0;
  },
  parryActive() { return this.parryWin > 0; },
  heal(n) { if (this.state !== 'dead') this.hp = Math.min(this.maxHp, this.hp + n); },
  // Overflow (the user, 2026-09-26): health mended past full isn't wasted; it becomes a gold layer
  // on top (up to another full bar) that takes hits first and fades slowly.
  over: 0,
  gainOver(n) { if (this.state !== 'dead') this.over = Math.min(this.maxHp, this.over + n); },
  gainHp(n) { if (this.state === 'dead') return; const room = this.maxHp - this.hp; if (n <= room) this.hp += n; else { this.hp = this.maxHp; this.gainOver(n - room); } },
  get chestY() { return this.y + 1.25; },
  hurtH() { return this.state === 'slide' ? 0.9 : this.state === 'iaiCharge' || this.state === 'heroLand' ? 1.3 : this.h; },

  // ═══ real-time half: parry is read every frame, even inside hit-stop ═══════
  realUpdate(dtReal) {
    if (this.hero === 'vee' && this.vCues && typeof VeeMove !== 'undefined') VeeMove.cueTick(this, dtReal, 'real'); // (her cue sheets' real clock: the light and the sound's beats play through a hit-stop, veemove.js)
    if (Time.hitstop <= 0) {
      const was = this.parryWin;
      this.parryWin = Math.max(0, this.parryWin - dtReal);
      if (was > 0 && this.parryWin <= 0 && !this.caught) { this.rust = benchParry() ? BENCH_PARRY.rust : PARRY_RUST; this.rustAt = Time.real; }
      this.rust = Math.max(0, this.rust - dtReal);
    }
    this.rustFlash = Math.max(0, this.rustFlash - dtReal * 4);
    if (Time.hitstop <= 0) this.dodgeRewardT = Math.max(0, this.dodgeRewardT - dtReal);
    Boss.mash(); // (held in a phase boss's grip: every press loosens it, boss.js)
    if (Input.take('swap', 0.1) && this.state !== 'ride' && !Bot.swap()) this.soloSwap(); // (V: the partner swap with the partner in the page, else the solo hot swap: heroes.js)
    if (Cycle.trip && !Cycle.mine) Cycle.remount(this); // thrown off the cycle: one press of use and back on (cycle.js) // V: the other hero, in solo with the partner (CS-033, bot.js)
    if (this.state !== 'dead' && this.state !== 'release' && Input.take('parry', 0.1)) this.tryParry();
    if (this.state === 'gather') this.gatherReal(dtReal);
    this.drawBeams();
    this.airDrive(dtReal);
  },
  // The blade's air (audio.js bladeAir): while a cut that had the old swing's tick is on, the tip's speed against the hero's own body,
  // every frame of real time, so a hit's freeze stops the air where the blade stops. Smoothed over ~12 ms: a frame between two steps of
  // the simulation reads no travel.
  airDrive(dtReal) {
    const at = this.attack, on = this.state === 'attack' && at && !at.def.snd && this.def.blade && this.J && dtReal > 0;
    if (!on) { if (this.airTip) { this.airTip = null; this.airV = 0; Sound.bladeAir(0); } return; }
    const J = this.J, x = J.tip.x - this.x, y = J.tip.y - this.y, z = J.tip.z - this.z, p = this.airTip;
    if (!p) { this.airTip = [x, y, z]; this.airV = 0; return; }
    const v = Math.hypot(x - p[0], y - p[1], z - p[2]) / dtReal; p[0] = x; p[1] = y; p[2] = z;
    this.airV += (v - this.airV) * (1 - Math.exp(-dtReal / 0.012)); Sound.bladeAir(this.airV);
  },

  // ═══ simulation half ═══════════════════════════════════════════════════════
  update(dt) {
    const H = this.def; // the hero being played (heroes.js): its seams below
    if (H.preUpdate && this.state !== 'dead' && this.state !== 'release' && Game.state === 'play') H.preUpdate(this, dt); // a gun that reads its own presses first (Clyde)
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
    // (standing like people off-combat, FB-1249: rig.js's standTall, up in half a second standing still in the story with no fight within 25 m;
    // down in a quarter when you move off, in a tenth the moment a fight, a guard or a parry starts: in combat the approved 45-48° knees, untouched)
    { const fight = !(this.state === 'free' && this.onGround && Game.mode === 'campaign') || this.guarding || this.parryWin > 0 || this.rushCharge > 0 || Enemies.list.some((e) => e.alive && Math.abs(e.x - this.x) < 25 && Math.abs(e.z - this.z) < 25);
      // (never under a dance: the club floor's or Vee's idle acts (the lean on the sword, her dance) keep the knees they were made with)
      const t = this.standTall || 0, own = (this.vm && this.vm.act) || (typeof ClubDance !== 'undefined' && ClubDance.on()); this.standTall = !fight && !own && Math.hypot(this.vx, this.vz) < 0.8 ? Math.min(1, t + dt * 2) : Math.max(0, t - dt * (fight ? 10 : 4)); }
    const st = Input.stick();
    const mv = this.worldMove(st);
    const canAct = this.state === 'free';
    this.guarding = Input.held('parry') && this.parryWin <= 0 && canAct && !benchParry(); // (the bench: holding it is one press, no guard)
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
    if (H.offence) H.offence(this, mv, canAct); // what a press of attack does: the hero's own (heroes.js; Vee's string in vee.js, Clyde's gun reads its own in preUpdate)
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
      case 'ride': Cycle.ride(this, dt); break; // on the cycle: the driver drives it, the rider aims and shoots (cycle.js)
      case 'dive': this.stateDive(dt, mv); break;
      case 'launch': this.stateLaunch(dt); break;
      case 'mantle': this.stateMantle(dt); break;
      case 'heroLand': this.stateHeroLand(dt, mv); break;
      case 'hurt': this.physics(dt, [0, 0], 18); if (this.stateT > 0.32) this.state = 'free'; break;
      case 'stumble': this.physics(dt, [0, 0], this.tumble ? 26 : 40); if (this.stateT > this.stumbleDur) { this.state = 'free'; this.tumble = null; } break; // a hard landing: the knees give, then you stand (movement.js stumble)
      case 'deflected': this.physics(dt, [0, 0], 16); if (this.stateT > 0.45) this.state = 'free'; break;
      case 'strain': this.stateStrain(dt); break;
      case 'iaiCharge': this.stateIaiCharge(dt); break;
      case 'iai': this.stateIai(dt); break;
      case 'spray': this.stateSpray(dt); break;
      case 'chain': this.stateChain(dt); break;
      case 'gather': this.stateGather(dt); break;
      default: if (H.states && H.states[this.state]) H.states[this.state](this, dt, mv); // a hero's own (Clyde's Counters: the Spree's dash and spin, the Dome)
    }
    this.moveAfter(dt);
    if (H.postUpdate && this.state !== 'dead' && this.state !== 'release') H.postUpdate(this, dt); // after the move (Clyde: he faces his crosshair)
    if (this.state !== 'grapple') Sound.grappleReel(0); // the winch never outlives the rope
    this.updateLedgePop(dt);
    this.updateBeams(dt);
    if (this.over > 0) this.over = Math.max(0, this.over - 1.5 * dt); // overflow fades, slowly
    if (H.hold) H.hold(this, mv); // what holding it does (Vee: the charge, the quick launcher, the wheel in the air)
    if (!this.attackHeld) this.attackDownAt = -1;
    this.animate(dt);
  },

  // (a duel view swinging the camera round, render.js Cam: the push you began keeps its meaning until you let go, so holding toward
  // them still closes on them while the view turns; a new push reads the view as it is)
  worldMove(st) {
    if (!((Cam.duelK || 0) > 0.05 && Math.hypot(st[0], st[1]) > 0.2) || this.moveYaw === undefined) this.moveYaw = Cam.yaw;
    const y = this.moveYaw, fx = -Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y);
    return [fx * st[1] + rx * st[0], fz * st[1] + rz * st[0]];
  },
  // soft lock: the enemy in the direction you're pushing (or looking), never a random one
  pickTarget(mv) {
    if (this.def.lock === false) { this.target = null; return; } // nor a soft lock: the crosshair is the aim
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
    if (this.def.lock === false) { this.hardLock = null; return; } // a free-aim shooter has no lock (Clyde; the middle mouse is his view)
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
  // a burst of gas off the rig (ODM): a white puff thrown back along the move
  gasPuff(k = 1) {
    const sp = Math.hypot(this.vx, this.vy, this.vz) || 1, bx = -this.vx / sp, by = -this.vy / sp, bz = -this.vz / sp;
    FX.dust(this.x, this.y + 0.9, this.z, Math.round(6 + 8 * k), { dir: [bx, bz], speed: 3 + 5 * k, color: '#dfe6ee', size: [0.2, 0.55], life: [0.25, 0.55], up: by * 3 });
    for (let i = 0; i < 6 * k; i++) FX.spark(this.x, this.y + 0.9, this.z, bx * rand(6, 14) + rand(-2, 2), by * rand(6, 14) + rand(-1, 2), bz * rand(6, 14) + rand(-2, 2), { color: '#f4f8ff', life: 0.18, grav: 0, drag: 4, width: 0.02 });
  },
  groundString() { return (this.def.groundString && this.def.groundString(this)) || GROUND_STRING; }, // (a hero's own string: Vee's six cuts in the motion pass, veemove.js)
  startAttack(key, mv) {
    let def = ATTACKS[key]; const od = this.def.attackDef && this.def.attackDef(this, key, def); if (od) def = od; // (a hero's own take on a shared cut: Vee's air string in the motion pass, veemove.js)
    const chained = this.state === 'attack' && this.attack && (this.groundString().includes(this.attack.key) || AIR_STRING.includes(this.attack.key));
    this.state = 'attack'; this.stateT = 0;
    this.attack = { def, key, t: 0, hits: new Set(), swung: false, lungeV: def.lunge };
    this.combo = Math.max(this.groundString().indexOf(key), AIR_STRING.indexOf(key)) + 1;
    this.chainHits = chained ? this.chainHits || 0 : 0;
    this.comboQueued = false;
    const carrySpeed = Math.hypot(this.vx, this.vz);
    this.stopSprint();
    this.tipPrev = [this.J.tip.x, this.J.tip.y, this.J.tip.z];
    if (def.carry) { // keep the line and speed you came in with: the cut rides it
      if (carrySpeed > 1) this.yaw = Math.atan2(this.vx, this.vz);
      if (def.boost) { const sp = Math.max(carrySpeed, def.boost); this.vx = Math.sin(this.yaw) * sp; this.vz = Math.cos(this.yaw) * sp; }
      this.anim.play(A[def.clip], def.boost ? 1.4 : 1.15);
      Sound.say(def.snd || 'swing', { c: def.cut, p: def.power, air: this.def.blade && !def.snd ? 1 : 0 }); this.attack.swung = true; this.squash(0.9);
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
    else if (this.hardLock && this.hardLock.alive) this.faceTo(this.hardLock.x, this.hardLock.z);
    else { const f = Cam.forward(_v1); this.yaw = Math.atan2(f.x, f.z); }
    this.anim.play(A[def.clip], 1);
  },
  // Vee's held wind-up (CS-238, 2026-10-15; Try options → Vee → the cut's weight): the eye measured her wind-ups moving the blade nearly as
  // fast as the cuts (the wheel 112 m/s against 133; slash1 71 against 78), so the cut never stood out from its preparation. Up to the key
  // before the strike (the wind-up's extreme) the attack's clock and its clip run at 62%, then hold there two frames, then the strike at full
  // speed: the hit window, the lunge and the swing's sound keep to the clip (they share the clock). About four frames longer to the hit.
  windWarp(at, dt) {
    const an = this.anim, c = an.clip;
    // (the base is the clip's own speed, the last warp taken out: a new cut on the same clip, with no play() between, read the slowed speed as
    // its base and compounded it, and the slowdown outlived the attack: determinism's runs drifted ~1 cm after the abilities check, 2026-10-17)
    if (at.wk === undefined) { const sT = strikeT(c), i = sT === null || !c ? -1 : c.keys.findIndex((k) => Math.abs(k.t - sT) < 1e-6); at.wk = { base: an.speed / (an.warpK || 1), ext: i > 0 ? c.keys[i - 1].t : null, held: 0, clip: c }; }
    const w = at.wk; if (w.ext === null || an.clip !== w.clip) return 1;
    const k = an.clipT < w.ext - 1e-4 ? 0.62 : w.held < 0.034 ? 0.06 : 1; if (k === 0.06) w.held += dt;
    an.speed = w.base * k; an.warpK = k; return k;
  },
  stateAttack(dt, mv) {
    const at = this.attack, def = at.def;
    at.t += dt * (this.hero === 'vee' ? this.windWarp(at, dt) : 1); // (the cut's weight, Vee's, live 2026-10-17)
    if (def.plummet) return this.statePlummet(dt, at, def);
    // the swing (the lunge, its sound, the squash) has its own start, def.swing, when a cut's hit window opens later than the body commits
    // (CS-207, 2026-10-25: the window opens where the blade reaches the hit area; the lunge stays where it was). Default: just before the window
    if (!at.swung && at.t >= (def.swing ?? def.active[0] - 0.03)) {
      at.swung = true;
      if (this.onGround) { this.vx = Math.sin(this.yaw) * at.lungeV; this.vz = Math.cos(this.yaw) * at.lungeV; }
      Sound.say(def.snd || 'swing', { c: def.cut, p: def.power, air: this.def.blade && !def.snd ? 1 : 0 }); this.squash(def.finisher ? 0.86 : 0.93);
      if (!this.onGround && AIR_STRING.includes(at.key)) this.airCuts = (this.airCuts || 0) + 1; // no hop: you hang by connecting (below), and a miss falls
    }
    if (def.hop && !at.hopped && at.t >= def.hop) { at.hopped = true; this.vy = 5.5; this.onGround = false; }
    if (def.slam && at.hopped && at.t >= def.slam - 0.07 && !this.onGround) this.vy = Math.min(this.vy, -20); // driven down
    if (def.slam && !at.slammed && at.t >= def.slam) { at.slammed = true; if (def.zanshin && this.def.zanshin) this.def.zanshin(this, at, def); else this.groundSlam(1, [Math.sin(this.yaw), Math.cos(this.yaw)]); } // (a hero's own finish in place of the blast: Vee's zanshin, veemove.js)
    if (def.spin && at.t >= def.spin[0] && at.t <= def.spin[1]) this.yaw += TAU * (def.spinN || 1) * dt / (def.spin[1] - def.spin[0]); // the whole body turns (once, or twice for the spin cut)
    if (def.rehit && !at.rehitDone && at.t >= def.rehit) { at.rehitDone = true; at.hits.clear(); } // the second turn cuts them again
    if (def.rehits) { let n = 0; for (const x of def.rehits) if (at.t >= x) n++; if (n > (at.rehitN || 0)) { at.rehitN = n; at.hits.clear(); } } // a flurry: each of its cuts cuts again (Vee's knife, veemove.js)
    if (def.momentum && at.t - (at.spiralAt ?? -1) > 0.03) { at.spiralAt = at.t; const a = this.yaw, r = 1.5; FX.slashLine(this.x + Math.sin(a) * r * 0.4, this.y + 1.05, this.z + Math.cos(a) * r * 0.4, this.x + Math.sin(a) * r, this.y + 1.0, this.z + Math.cos(a) * r, { color: '#ffffff', width: 0.03, life: 0.18 }); } // the spiral it cuts through the air
    if (def.ghosts && at.t - (at.ghostAt ?? -1) > 0.045) { at.ghostAt = at.t; FX.ghost(this, '#e8f6ff', 0.22, 0.16); }
    if (at.t >= def.active[0] && at.t <= def.active[1]) this.hitScan(def, at);
    this.tipPrev = [this.J.tip.x, this.J.tip.y, this.J.tip.z];
    if (this.onGround) { const s = Math.hypot(this.vx, this.vz), ns = Math.max(0, s - (def.carry ? (def.boost ? 22 : 16) : 55) * dt); if (s > 0) { this.vx *= ns / s; this.vz *= ns / s; } }
    else if (def.momentum) { const k = Math.exp(-0.6 * dt); this.vx *= k; this.vz *= k; } // the swing's speed carries the whole spin
    else { this.vx = approach(this.vx, mv[0] * MV.RUN, 12 * dt); this.vz = approach(this.vz, mv[1] * MV.RUN, 12 * dt); }
    this.gravity(dt, this.onGround ? 1 : def.momentum ? 0.35 : at.hits.size ? lerp(0.12, 1, this.airTired()) : 1); // a cut that connects holds you where you are (DMC's hang on contact); a miss falls; the budget ends it
    this.move(dt);
    if (this.comboQueued && at.t >= def.cancel) { const next = this.nextStringKey(); if (next && (this.onGround === this.groundString().includes(next))) { this.startAttack(next, mv); return; } }
    if (at.t > def.active[1] && this.onGround && Input.peek('jump', 0.12)) { Input.take('jump'); this.state = 'free'; this.attack = null; this.jump(MV.JUMP); return; }
    if (at.t >= def.cancel && Math.hypot(mv[0], mv[1]) > 0.3 && !this.comboQueued) { this.state = 'free'; this.attack = null; this.atkEndAt = this.time; this.setRunProc(0.12); return; }
    if (this.anim.done) { this.state = 'free'; this.attack = null; this.combo = 0; this.atkEndAt = this.time; }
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
        e.takeHit({ dmg: def.dmg * (at.dmgK || 1), dir: [e.x - this.x, e.z - this.z], power: def.power, kind: def.kind || 'slash', launch: def.launch, throw: def.throwAt ? def.throwAt(this, e, at) : undefined, y: def.hitY ? def.hitY(this) : this.J.tip.y }); // (dmgK: the hit's own scale, momentum; throwAt: a body sent flying, bodies.js; the heavy's boot)
        if (airborne && e.alive) { const k = 1 - this.airTired(); e.vy = Math.max(e.vy, 3.5 * k); e.vx *= 0.3; e.vz *= 0.3; this.vy = Math.max(this.vy, 0); this.juggleT = 1.2; } // a juggle: the cut stops your fall (it doesn't lift you), and keeps them up
        this.airSend(e, def, at);
        if (def.push && e.alive) { const dx = e.x - this.x, dz = e.z - this.z, L = Math.hypot(dx, dz) || 1; e.vx += dx / L * def.push; e.vz += dz / L * def.push; } // a kick sends them
        if (def.onHit) def.onHit(this, e, at); // (what this attack does on landing besides: the heavy's boot, heavy.js)
        if (def.follow && e.alive && !this.followT && Unlocks.has('followup')) { this.followTarget = e; this.followT = 0.7; e.vx *= 0.2; e.vz *= 0.2; FX.text(e.x, e.y + 2.4, e.z, `${Input.label('attack')} · FOLLOW`, { size: 13, color: '#e8e0d8', life: 0.6, pop: 1.1 }); }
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
    const c = e.center, fx = Math.sin(e.yaw), fz = Math.cos(e.yaw), contact = ContactRig.hit(this, e, def, at, true);
    const hx = contact ? contact.x : c[0] + fx * 0.45 * e.scale, hy = contact ? contact.y : c[1] + 0.2, hz = contact ? contact.z : c[2] + fz * 0.45 * e.scale;
    FX.burst(hx, hy, hz, 14, { dir: [-fx, 0.3, -fz], spread: 1.1, speed: [3, 9], colors: ['#ffffff', '#bfe0ff', '#7fa8d8'], life: [0.06, 0.2] });
    FX.star(hx, hy, hz, 0.7, { color: '#dff0ff', life: 0.08 });
    FX.slashLine(hx - fz * 0.5, hy + 0.35, hz + fx * 0.5, hx + fz * 0.5, hy - 0.35, hz - fx * 0.5, { color: '#bfe0ff', width: 0.035, life: 0.12 }); // their blade, where it caught yours
    Sound.enemyBlock({ pan: contact ? panOf(hx, hz) : e.pan, n: (e.blockN || 0) });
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
  bluntDir(e) { const dx = e.x - this.x, dz = e.z - this.z, L = Math.hypot(dx, dz) || 1; return [dx / L, 0.1, dz / L]; }, // a blow without a blade: from him to them
  cutDir() {
    const J = this.J, p = this.tipPrev || [J.tip.x, J.tip.y - 0.1, J.tip.z];
    let d = [J.tip.x - p[0], J.tip.y - p[1], J.tip.z - p[2]]; const L = Math.hypot(...d);
    if (L < 0.01) d = [Math.cos(this.yaw), 0, -Math.sin(this.yaw)]; else d = d.map((v) => v / L);
    return d;
  },
  onHitEnemy(e, power, def = {}, at = null) {
    if (Combat.tier >= 4 && Time.real - (this.staticAt || -9) > 0.12) { // STATIC: the cut jumps to the nearest other enemy as a bolt
      let o = null, bd = 7; for (const q of Enemies.list) { if (q === e || !q.alive || q.state === 'spawn') continue; const d = Math.hypot(q.x - e.x, q.z - e.z); if (d < bd) { bd = d; o = q; } }
      if (o) { this.staticAt = Time.real; const a = e.center, b = o.center; this.bolt(a[0], a[1], a[2], b[0], b[1], b[2], { color: tierColor(4, 80), width: 0.03, life: 0.14 }); o.takeHit({ dmg: 4 + 2 * Combat.tier, dir: [o.x - e.x, o.z - e.z], power: 0.3, kind: 'slash' }); Sound.streakStatic(panOf(o.x, o.z)); }
    }
    if (Tune.get('weightPerHit') > 0) Combat.addWeight(Tune.get('weightPerHit'));
    const big = power > 1.5, d = def.blunt ? this.bluntDir(e) : this.cutDir(); // (blunt: a boot, a round, no blade: no cut's lines, heavy.js)
    // the held frame shows the blade through them (its strike key), not still cocked back (on the curves it arrives there at the
    // cut's pace, rig.js; the "hits freeze on" option went with the cleanup of 2026-10-07)
    const an = this.anim, sT = strikeT(an.clip);
    // (Q163, 2026-10-15, live 2026-10-17 with her animation pass: every cut of Vee's holds the blade's fastest frame, where it reads as speed,
    // not the contact key just after it, where it has slowed; FF7 Remake's heavy hits, FB-787)
    const pk = this.state === 'attack' && an.clip && this.hero === 'vee' ? peakT(an.clip, this.build) : null;
    if (pk !== null) { if (an.clipT < pk && pk - an.clipT < 0.1) an.clipT = pk; }
    else if (this.state === 'attack' && sT !== null && an.clipT < sT && sT - an.clipT < 0.1) an.clipT = sT + 0.008;
    // its answers (the per-hit table, hits.js): the stop (Vee: the light cuts' shorter, the heavy ones' and the finishers' longer: the eye measured
    // her string's at 3 to 6 frames, light and heavy barely apart; live 2026-10-17), the victim's longer hold, the camera along the cut
    const HL = HITS.land, hs = Settings.get('hitstop'), stop = HL.freeze({ def, big, hero: this.hero });
    // caught mid-wind-up: a punish (it reads as the interrupt it is)
    const punish = e.state === 'attack' && e.atk && e.atk.def && e.atk.def.hits && e.atk.t < e.atk.def.hits[0].t;
    Time.freeze(stop);
    e.freezeFor(HL.hold({ stop, big, alive: e.alive, punish }) * hs); // the victim holds longer than the blade: the cut carries on through a body that's still stopped
    { const sk = HL.shake({ stop: stop * hs, power }); e.shake(sk[0], sk[1] * (Cam.dist / 4.2), !e.onGround); } // and trembles with the force going through it
    Cam.addTrauma(HL.camera.trauma(power)); Cam.kickDir(d[0], d[1] * 0.6, d[2], HL.camera.kick(power));
    const r = Cam.right(_v1), lat = d[0] * r.x + d[2] * r.z; Cam.tilt(-Math.sign(lat) * HL.camera.tilt(power)); // the frame leans with the cut
    Cam.snapKick(lat, d[1], HL.camera.snap(power)); // and the view snaps along it, then settles
    this.ribbonKick(d, 0.06 * Math.min(1.6, power)); // the scarf and hair whip with the cut
    if (!def.blunt) this.smear.holdUntil = this.time + 0.09; // the blade's arc lingers
    if (!def.blunt) { const H = this.smear.hist, n = H.length; for (let i = Math.max(1, n - 7); i < n; i++) FX.slashLine(H[i - 1].tx, H[i - 1].ty, H[i - 1].tz, H[i].tx, H[i].ty, H[i].tz, { color: '#ffffff', width: 0.012 + 0.012 * (i / n), life: 0.28 }); } // and its curve hangs in the air a moment
    if (big || def.finisher || def.launch >= 15) e.sqAt = Time.real; // two frames of an extreme squash on the body (Imai: 1-2 frames of 24)
    // the catch cut: a light enemy still flying in on your line, cut as it arrives
    if (e.yankUntil && Time.real < e.yankUntil && !e.caught) { e.caught = true; const c = e.center; FX.impactFrame(c[0], c[1], c[2], { dur: 0.07, mode: 'parry', color: '#cfefff', style: 'cut', ang: 0 }); Time.freeze(HITS.catch.freeze); Sound.say(HITS.catch.sound); FX.word('CATCH', c[0], c[1] + 1.6, c[2], 'CAUGHT', { size: 18, color: '#cfefff', life: 0.7, pop: 1.5 }); Cam.addTrauma(0.25); }
    const contact = ContactRig.hit(this, e, def, at);
    const hx = contact ? contact.x : e.x, hy = contact ? contact.y : e.y + 1.1 * e.scale, hz = contact ? contact.z : e.z, L = 0.9 + power * 0.2;
    ImpactScore.locate(e, hx, hy, hz, d, power);
    if (def.hitSnd !== 'shotHit') { const turn = def.spin || def.momentum || def.half >= 180, hd = Math.hypot(d[0], d[2]) > 0.3 ? [d[0], d[2]] : [Math.sin(this.yaw), Math.cos(this.yaw)]; const mk = HL.mark({ power, def, turn }); Impact.hit(mk.E, mk.shape, [hx, hy, hz], turn ? [hx - this.x, hz - this.z] : hd, turn ? { pivot: [this.x, this.z], L: Math.max(0.6, Math.hypot(hx - this.x, hz - this.z)) } : undefined); } // the ground under the blow keeps it (CS-239): a gash along a cut, a crescent off a turning one, a pock under a thrust or a boot (a round that stopped in a body marks nothing)
    if (!def.blunt) FX.slashLine(hx - d[0] * L, hy - d[1] * L, hz - d[2] * L, hx + d[0] * L, hy + d[1] * L, hz + d[2] * L, { color: '#fff', width: 0.05 + power * 0.02, life: 0.18 });
    if (!def.blunt) FX.slashLine(hx - d[0] * L * 0.8, hy - d[1] * L * 0.8 - 0.04, hz - d[2] * L * 0.8, hx + d[0] * L * 0.8, hy + d[1] * L * 0.8 - 0.04, hz + d[2] * L * 0.8, { color: COL.red, width: 0.02, life: 0.22 });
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
    Sound.say(HL.sound({ def }), { pan: panOf(hx, hz), power, stop: stop * hs, cut: def.cut || 0, chain: this.chainHits, punish, seq: this.hitsThisTick });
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
    const SL = HITS.landing.slam; // (its answers: the per-hit table, hits.js)
    Cam.addTrauma(SL.camera.trauma(k)); Cam.kickDir(0, -1, 0, SL.camera.down(k)); Breakables.blast(x, y, z, 2 + k * 1.2, 1.5 + k);
    if (style === 'column') { Destruct.hit(x, y + 0.6, z, 2.2, 3.5); Destruct.crater(x, y, z, 1.5); } else if (style === 'crater') { Destruct.hit(x, y + 0.8, z, 2.8, 4.5); Destruct.crater(x, y, z, 2.3); } else Destruct.hit(x, y + 0.8, z, 1.6, 3); // the roof under it, and anything standing there
    { const mk = SL.mark(k, style); Impact.hit(mk.E, mk.shape, [x, y, z], dir); } // the roof keeps it: a slam's bowl by its weight (CS-239)
    if (!quiet) Sound.say(SL.sound[style] || SL.sound.slam, { k });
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

  // ── parry ──────────────────────────────────────────────────────────────────
  tryParry() {
    if (this.state === 'dead' || this.state === 'release') return;
    if (this.state === 'gather') this.abandonGather('parry');
    const bench = benchParry(), B = BENCH_PARRY;
    if (bench && this.state === 'stumble' && this.stateT < 0.18) { this.lockedAt = Time.real; benchCall('LOCKED', COL.red); return; } // (the bench's tumble: the parry opens again 0.18 s in)
    if (this.rust > 0) { if (bench) { this.rust = B.rust; this.lockedAt = Time.real; benchCall('LOCKED', COL.red); } this.rustFlash = 1; Sound.rust(); return; } // (the bench: a press inside the lockout starts it over, at the full lockout)
    // pressing again while an unanswered window is still open is a guess, not a read
    if (bench && this.parryWin > 0 && !this.caught) return; // (the bench: a second press inside her own open window is ignored; a nervous double-tap keeps a good read)
    if (this.parryWin > 0 && !this.caught) { this.parryWin = 0; this.rust = bench ? B.rust : PARRY_RUST; this.rustAt = Time.real; this.rustFlash = 1; Sound.rust(); if (bench) { this.lockedAt = Time.real; benchCall('LOCKED', COL.red); } return; }
    if (bench) { const c = Combat.benchLanded; if (c && c.at > (this.parryPressAt ?? -9) && Time.real - c.at < 0.25) benchCall(`LATE BY ${Math.max(1, Math.round((Time.real - c.at - B.late) * 1000))} MS`, '#ffcf5a'); } // (pressed after a blow already landed, within 250 ms of its contact: never an early press for the next one)
    this.parryWin = bench ? B.early : PARRY_WINDOW * Tune.get('parryWindow'); this.caught = false; this.parryPressAt = Time.real;
    if (bench) { // (the bench: a press never slows her: no slide cancel, no sprint stopped; her movement keeps its clip)
      if (this.state === 'attack' || this.state === 'iaiCharge') { this.state = 'free'; this.attack = null; this.anim.setProc(procIdle, 0.05); }
    } else {
    if (this.state === 'attack' || this.state === 'iaiCharge' || this.state === 'slide') { this.state = 'free'; this.attack = null; this.anim.setProc(procIdle, 0.05); }
    if (!(this.hero === 'vee' && this.rush && !RUSH.endsOn.parry)) this.stopSprint(); // (a parry keeps Vee's rush: GDD 1.3, HQ 2026-10-26, hits.js RUSH; anyone else's plants the feet)
    }
    const rev = this.hero === 'vee' && typeof VG !== 'undefined' && this.vGrip === VG.REV && this.vm; if (rev) { this.vm.parryFrom = VG.REV; this.vm.parryAt = this.time; } // (the reversed grip held through the window, veemove.js revParry)
    if (this.hero === 'vee' && typeof VG !== 'undefined' && this.vGrip === VG.SHEATH && this.vm && (this.state === 'free' || this.state === 'hurt')) this.vm.iai = { at: this.time, parry: true }; // (from the scabbard: the press draws into the guard, veemove.js iaiDraw)
    if (this.state === 'free' || this.state === 'hurt') this.anim.playOverlay(rev ? A.whiffRev : A.whiff);
    else if (bench && ['slide', 'dash', 'wallrun', 'dive', 'stumble'].includes(this.state)) this.anim.playOverlay(rev ? A.whiffRev : A.whiff); // (the bench: the arms over any movement)
    if (bench) { this.benchOv = this.anim.overlay; this.benchAim = 0; this.benchAt = -9; } // (the bench's upper-body overlay over her movement: veemove.js benchTop)
    Combat.onParryOpened();
  },
  // Every answer — pressed, or carried inside the Wall — is the same parry.
  // The body snaps onto the blow (the blade has already met it; easing would
  // have the body arrive after the thing it did) and plays the same deflect,
  // alternating sides when they come quick. Planted, it's the whole body;
  // moving or airborne, the same pose rides on top of the legs.
  onParry(s, heavy, cls = heavy ? 'heavy' : 'light') {
    if (benchParry() && !s.ground && (cls === 'light' || cls === 'medium' || cls === 'heavy')) return this.benchDeflect(s, heavy, cls);
    this.caught = true; this.parryWin = Math.max(this.parryWin, CATCH_EXTEND); this.rust = 0; this.bladeFlash = 1;
    this.anim.overlay = null; this.anim.ovW = 0; // a pressed parry's whiff arms go: pressed and carried are the same pose
    this.rimPulse = 1; // the hero's rim carries the parry's energy for a beat
    const was = this.yaw;
    if (!(this.def.parryFace && this.def.parryFace(this, s))) this.faceTo(s.fx, s.fz); // (a hero's own: Vee's motion pass turns only part of the way, planted)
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
      const c = this.def.heavyParry ? this.def.heavyParry(this, dy, s) : dy > 0.3 ? A.parryRoof : dy < -0.35 ? A.parryGround : pick([A.parryHeavy, A.parryHeavy, A.parryRoof, A.parryGround]); // (a hero's own: Clyde's arm, knee, elbow and sole)
      const push = c.push ?? (c === A.parryHeavy ? 9 : 6); this.shoveT = c.shoveT ?? 0.43; this.strainDur = c.strainDur ?? 0.6; // (a clip's own: the films' Sink holds its ground at push 0 and the Catch holds longer, clyde.js FILM)
      this.state = 'strain'; this.stateT = 0; this.vx = bx * push; this.vz = bz * push;
      this.anim.play(c, 1);
    } else if (cls === 'bullet') this.anim.playOverlay((this.def.flick && this.def.flick(this, this.parrySide, s)) || A.parryFlicks[this.parrySide]); // only the wrist moves (Clyde: his open hand)
    else if (cls === 'beam') { if (!(this.beamHold > 0)) this.anim.playOverlay((this.def.flick && this.def.flick(this, this.parrySide)) || A.parryFlicks[this.parrySide]); } // (a hook may answer null: Vee's split only reads bullets; an overlay of null threw and the beam parry did nothing, 2026-10-10: "her parrying the casters beam now does nothing??") // then the hold pose takes over
    else {
      const c = this.def.parryClip(this, cls, dy, pickFrom, s); // the hero's own answer (Vee's blade, Clyde's hand, forearm or foot)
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
  // The bench's deflect (Variant 'parry' B): one press, one blow (the window shuts on it), and it never slows her: no turn while she moves, no
  // strain, no knockback, no lift in the air, no slide or sprint ended. The arms answer over whatever her legs are doing (veemove.js
  // benchTop), aimed at the blow by the chest and head; a heavy blow two-handed, held 50 ms at contact. From the tumble, on her feet at once.
  benchDeflect(s, heavy, cls) {
    this.caught = true; this.parryWin = 0; this.rust = 0; this.bladeFlash = 1; this.rimPulse = 1;
    this.anim.overlay = null; this.anim.ovW = 0;
    const sp = Math.hypot(this.vx, this.vz), still = this.onGround && this.state === 'free' && sp <= 3 && Math.hypot(...Input.stick()) <= 0.3;
    const want = Math.atan2(s.fx - this.x, s.fz - this.z);
    if (still) { if (!(this.def.parryFace && this.def.parryFace(this, s))) this.faceTo(s.fx, s.fz); }
    this.benchAim = still ? 0 : clamp(wrapAngle(want - this.yaw), -1.1, 1.1); // (moving: the heading kept; the chest and head turn to it)
    this.parrySide = this.time - this.lastParryAt < 0.6 ? 1 - this.parrySide : (chance(0.5) ? 1 : 0);
    this.lastParryAt = this.time; this.prevParryAt = this.time;
    if (this.state === 'attack' || this.state === 'iaiCharge') { this.state = 'free'; this.attack = null; }
    const rise = this.state === 'stumble' && this.onGround && this.hero === 'vee' && typeof VeeMove !== 'undefined';
    if (this.state === 'stumble' && this.onGround) { this.state = 'free'; this.stateT = 0; this.tumble = null; if (this.vm) this.vm.ld = null; } // (a clean parry from the ground: free at once)
    const dy = s.y - (this.y + 1.25), two = cls === 'heavy' ? 'medium' : cls; // (heavy: the two-handed cross)
    { const rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw); this.benchSide = (s.fx - this.x) * rx + (s.fz - this.z) * rz >= 0 ? 1 : -1; } // (the blow's side: +1 her right)
    const sweep = !rise && !still && this.hero === 'vee' && typeof VeeMove !== 'undefined'; // (moving: the blade swept forward across her path, veemove.js benchSweep)
    const c = rise ? VeeMove.benchRise() : sweep ? VeeMove.benchSweep(cls === 'heavy', this.benchSide) : this.def.parryClip(this, two, dy, (arr) => arr[this.parrySide % arr.length], s);
    if (rise) { this.anim.play(c, 1); if (sp <= 3) this.faceTo(s.fx, s.fz); VeeMove.st(this).tumOut = 0; } // (from the floor: the rising deflect, the whole body; veemove.js benchRise)
    else if (c) { if (still) this.anim.play(c, 1); else this.anim.playOverlay(c); }
    if (sweep) this.benchAim = 0; // (the sweep carries its own chest turn)
    this.benchOv = still || rise ? null : this.anim.overlay; this.benchHold = cls === 'heavy' ? 0.05 : 0.033; this.benchAt = this.time;
    if (!this.onGround) { this.airJumps = 1; this.airDash = 1; }
    { const L = Math.hypot(this.x - s.fx, this.z - s.fz) || 1; this.ribbonKick([(this.x - s.fx) / L, 0.2, (this.z - s.fz) / L], heavy ? 0.12 : 0.08); }
  },
  onFlowEnd(n) {
    if (this.def.flowEnd) this.def.flowEnd(this, n); // (a hero's own: Clyde racks his pump)
    else { if (this.state === 'free' && this.onGround) this.anim.play(A.chiburi, 1); FX.star(this.J.tip.x, this.J.tip.y, this.J.tip.z, 0.8 + Math.min(n, 30) * 0.05, { color: '#fff', life: 0.4 }); }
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
      if (chance(dt * 70) && !this.def.strain) { const m = rand(0.3, 0.8); FX.spark(lerp(J.haR.x, J.tip.x, m), lerp(J.haR.y, J.tip.y, m), lerp(J.haR.z, J.tip.z, m), rand(-5, 5), rand(-2, 5), rand(-5, 5), { color: pick(['#fff', COL.gold, COL.cyan]), life: 0.18 }); }
      Cam.trauma = Math.max(Cam.trauma, 0.22);
    }
    if (this.def.strain) { this.def.strain(this, t, dt); if (this.state !== 'strain') return; } // a hero's own shove (Clyde's through the limb that took it; the films' hold ends on a press and frees him in there)
    else if (t >= 0.43 && !this.shoved) {
      this.shoved = true;
      FX.burst(J.tip.x, J.tip.y, J.tip.z, 18, { dir: [Math.sin(this.yaw), 0.2, Math.cos(this.yaw)], spread: 1, speed: [4, 10], colors: ['#fff', COL.gold], life: [0.1, 0.3] });
      FX.ring(J.tip.x, J.tip.y, J.tip.z, 0.05, 0.9, { color: '#fff', life: 0.2, thick: 0.1 });
      Cam.kickDir(Math.sin(this.yaw), 0, Math.cos(this.yaw), 1); Sound.say('strainShove');
    }
    if (t < (this.shoveT || 0.43)) this.shoved = false;
    if (t > (this.strainDur || 0.6)) { this.state = 'free'; this.shoved = false; }
  },
  onBlock(s, dmg, heavy) {
    this.hp -= dmg; this.guardShake = heavy ? 1 : 0.4;
    const dx = this.x - s.fx, dz = this.z - s.fz, L = Math.hypot(dx, dz) || 1;
    this.vx = dx / L * (heavy ? 8 : 3); this.vz = dz / L * (heavy ? 8 : 3);
    if (heavy) { this.state = 'hurt'; this.stateT = 0.12; this.anim.play(A.hurt, 1.3); }
    if (this.hp <= 0) this.die();
  },
  takeHit(s) {
    if (PG.active && PG.invulnerable) return; // local practice option; never applies to the story or Arcade
    if (this.state === 'gather') this.breakGather();
    if (!s.friendly) Arcade.onHurt(); // a partner's stray cut stings (health, a shove) but costs no streak, no Weight, no UNTOUCHED
    let dmg = Settings.get('oneHit') && !s.friendly ? this.hp + this.over : s.dmg * (s.friendly ? 1 : Tune.get('enemyDmg'));
    if (this.over > 0) { const a = Math.min(this.over, dmg); this.over -= a; dmg -= a; FX.burst(this.x, this.y + 1.2, this.z, 10, { speed: [2, 6], colors: [COL.gold, '#fff'], life: [0.1, 0.3] }); } // the overflow takes it first
    this.hp -= dmg;
    Touch.buzz(35);
    if (Settings.get('playerNumbers') && s.dmg > 0) FX.text(this.x, this.y + 2.1, this.z, `-${Math.round(s.dmg)}`, { size: 22 + 4 * Math.log10(s.dmg), color: '#ff4058', life: 1, vy: 110, num: true }); // what that cost you
    // a hit costs health, that's it: parries stack until spent (the user, 2026-10-05: "Parries will no longer be lost on hit ... Parries
    // stack infinitely until spent. On hit you take damage, that's it."). Whether it still ends the streak (not the Weight) is an option
    // ...but it ends the streak (the user: "streaks ending is the whole point, you dont loose the weight you have built up, but you still have a
    // streak to defend!"), unless a HALO takes it
    if (!s.friendly) { if (Combat.halo) { Combat.halo = false; HUD.notes.push({ text: 'HALO · STREAK KEPT', t: 0, color: tierColor(6, 80) }); FX.ring(this.x, this.y + 2.1, this.z, 0.2, 0.9, { color: '#fff3c8', life: 0.5, thick: 0.06 }); Sound.streakHalo(); } else Combat.breakStreak(); }
    if (this.hyperarmor > 0) { FX.glow(this.x, this.y + 1, this.z, 0.8, COL.red, 0.2); if (this.hp <= 0) this.die(); return; }
    if (benchParry() && !s.friendly) { // (the bench: 0.15 s of grace, and at speed, in the air or on a wall the blow throws her down)
      this.iframes = 0.15; this.benchOv = null;
      const sp = Math.hypot(this.vx, this.vz);
      if (this.hp > 0 && (sp >= 9.5 || !this.onGround || this.state === 'wallrun')) { this.startTumble(sp); return; }
    } else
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
    if (!Time.coop) Time.slowmo(0.2, 0.6, 1); // co-op: your death doesn't slow your partner's world
    FX.screenFlash(0.4, '#ff2040');
    Cam.punchZoom(0.08);
    Game.onPlayerDeath();
  },

  // each hero wears their own body (dress.js, CS-006: Vee and Clyde dressed, their builds); the one put down is hidden
  useFig(h) {
    const H = HEROES[h] || HEROES.vee; this.figs = this.figs || {};
    if (!this.figs[H.id]) this.figs[H.id] = H.look ? new HeroFigure(H.build, H.look, { rim: H.rim, weapon: 'katana', accessories: ['headband'] }) : new Figure(BUILD.player, { rim: H.rim, weapon: 'katana', accessories: ['headband'] });
    for (const k in this.figs) if (k !== H.id) this.figs[k].setVisible(false);
    this.fig = this.figs[H.id]; this.build = H.build || BUILD.player; if (this.J) solveRig(this, this.J);
  },

  // ── the debt ───────────────────────────────────────────────────────────────
  startGather() {
    this.state = 'gather'; this.stateT = 0; this.gatherT = Combat.tier > 7 ? PL.GATHER_LEVELS[Math.min(PL.GATHER_LEVELS.length - 1, Combat.tier - 8)] : 0; this.gatherLevel = 0; this.releaseQueued = false; this.attack = null; this.gatherForm = null; // BEYOND: a level charged already per tier past 7
    this.starSh = null; this.starGrow = 0; this.starLit = false; this.starLevel = 0; this.starCam = null; this.thunderN = -1;
    this.anim.setProc(procGather, 0.12);
    Sound.gatherStart();
    Time.ambientTarget = 0.55;
    Cam.distTarget = 4.6;
    FX.ring(this.x, this.y + 0.05, this.z, 7, 0.3, { color: ((this.def.gatherTint && this.def.gatherTint(Game.counterForm(0))) || GATHER_TINT[Game.counterForm(0)]).main, life: 0.45, thick: 0.05, ground: true, ease: 'inCubic' });
    Game.onGatherStart();
  },
  stateGather(dt) {
    this.vx = approach(this.vx, 0, 60 * dt); this.vz = approach(this.vz, 0, 60 * dt);
    if (!this.onGround) this.vy = Math.max(this.vy - MV.GRAV * dt * 0.08, -1); else this.gravity(dt);
    this.move(dt);
  },
  gatherReal(dtReal) {
    if (Time.hitstop > 1e-6) return;
    this.gatherT += dtReal * Combat.chargeRate();
    const L = PL.GATHER_LEVELS.filter((t) => this.gatherT >= t).length, H = this.def;
    const tint = (H.gatherTint && H.gatherTint(Game.counterForm(this.gatherLevel))) || GATHER_TINT[Game.counterForm(this.gatherLevel)]; // the charge in the Counter's own colours (the user, 2026-09-29: "flame dragon is red yet the charge remains golden")
    if (L > this.gatherLevel) {
      this.gatherLevel = L;
      Sound.releaseLevel(L);
      FX.ring(this.x, this.y + 1.1, this.z, 0.2, 2.4 + L * 0.5, { color: L >= 3 ? tint.hi : tint.main, life: 0.4, thick: 0.05 });
      if (!Beat.replaces('pull', this)) FX.glow(this.x, this.y + 1.1, this.z, 1.6 + L * 0.3, tint.main, 0.25); // (with the Flare-up on, the aura leaps instead: beatfx.js)
      if (tint.bolts) for (let k = 0; k < 2 + L; k++) { const a = rand(0, TAU), rr = rand(1.5, 3 + L * 0.4); this.bolt(this.x + Math.cos(a) * rr, this.y + rand(0, 2.5), this.z + Math.sin(a) * rr, this.x, this.y + 1.1, this.z, { color: '#dff4ff', width: 0.03, life: 0.14, jag: 0.5 }); } // each level cracks in
      Cam.addTrauma(0.08 + L * 0.03); Cam.distTarget = Math.max(3.4, 4.6 - L * 0.25);
      HUD.gatherLevel(L);
    }
    Sound.gatherTick(this.gatherT);
    const pull = 3 + this.gatherLevel * 3 + Combat.debt * 0.3; // the world is pulled toward the blade
    const pullX = this.x, pullY = this.y + 1.1, pullZ = this.z, drawPull = !Beat.replaces('pull', this); // (the Flare-up's aura in its place: the draws the same either way)
    for (let i = 0; i < pull * dtReal * 20; i++) {
      const a = rand(0, TAU), b = rand(-0.6, 0.9), rr = rand(2.5, 6 + this.gatherLevel);
      const px = this.x + Math.cos(a) * rr, py = this.y + 1.1 + b * rr * 0.5, pz = this.z + Math.sin(a) * rr, color = chance(0.7) ? pick(tint.list) : tint.hi, width = rand(0.015, 0.035);
      if (drawPull) FX.spark(px, py, pz, (pullX - px) * 3.2, (pullY - py) * 3.2, (pullZ - pz) * 3.2, { color, life: 0.3, width, grav: 0, drag: 0.5, len: 0.02 });
    }
    // Which Counter: the Weight decided it the moment you started (counters.js). The charge
    // grows it, and the gather shows exactly how: the Release's dome, the Flame Dance's marked
    // targets, the Star's footprint on the ground ahead.
    const form = Game.counterForm(this.gatherLevel), F = COUNTER_FORMS[form], CL = Math.max(1, this.gatherLevel), J = this.J;
    if (H.gather) H.gather(this, dtReal, form, CL); // a hero with its own charge (Clyde: the coming Counter's gun out, braced, drinking the light)
    else { // Vee's: each Counter's own stance and sign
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
        const Rr = Game.releaseRadius(Game.counterCost('release'), CL);
        for (let i = 0; i < 6; i++) { const h = Rr * (i / 6) * 0.55, rr = Math.sqrt(Math.max(0, Rr * Rr - (h / 0.55) * (h / 0.55))); FX.quad(T_GROUND_RING, this.x, this.y + 0.05 + h, this.z, i === 0 ? '#fff3c8' : COL.gold, 0.6 * (1 - i / 7), rr, { thick: i === 0 ? 0.07 : 0.045 }); }
        FX.keyLight(J.tip.x, J.tip.y, J.tip.z, 0.4 + CL * 0.12, COL.gold);
      } else if (form === 'thunder') { // low and still; lightning answers out of the ground; release snaps to your look/movement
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
    }
    if (this.releaseQueued && this.gatherT >= PL.GATHER_LEVELS[0]) { Game.startCounter(this.gatherLevel); return; }
    if (!Input.held('release')) { if (this.gatherT >= PL.GATHER_LEVELS[0]) Game.startCounter(this.gatherLevel); else this.releaseQueued = true; }
  },
  abandonGather(reason) {
    Sound.gatherStop(false); Sound.starHum(0); Sound.thunderHum(0); Cam.cine = null; this.sheathed = false;
    const lost = Game.counterCost(); Combat.debt -= lost; HUD.debtLost(lost, reason); // interrupted: the Counter's price is gone, the rest stays (2026-10-05)
    this.state = 'free'; this.gatherT = 0; this.gatherLevel = 0;
    Time.ambientTarget = 1; Cam.distTarget = Game.camDist();
    this.anim.setProc(procIdle, 0.08);
    FX.burst(this.x, this.y + 1.1, this.z, 20, { speed: [1, 4], colors: [COL.gold], life: [0.2, 0.5], grav: 4 });
  },
  breakGather() {
    Sound.gatherStop(true); Sound.breakCharge(); Sound.starHum(0); Sound.thunderHum(0); Cam.cine = null; this.sheathed = false;
    const was = Combat.debt, lost = Game.counterCost(); Combat.debt -= lost; HUD.debtLost(lost, 'broken'); Combat.lostToHit(lost, was > 0 ? lost / was : 1); // the price, not everything (2026-10-05)
    this.gatherT = 0; this.gatherLevel = 0;
    Time.ambientTarget = 1; Cam.distTarget = Game.camDist();
    for (let i = 0; i < 26; i++) FX.shard(this.x, this.y + 1.1, this.z, rand(-6, 6), rand(2, 8), rand(-6, 6), { size: rand(0.05, 0.12), color: COL.gold, life: 0.9 });
    FX.screenFlash(0.2, COL.gold);
  },

  // ── animation, secondary motion, look ──────────────────────────────────────
  setRunProc(blend) {
    this.anim.setProc(this.hero === 'vee' ? Moves.swapVee(this, procRun) : procRun, blend);
  },
  animate(dt) {
    const a = this.anim;
    if (this.state === 'free' && a.clip && !a.done && this.onGround && Math.hypot(this.vx, this.vz) > 4 && Math.hypot(...Input.stick()) > 0.1 && a.clip.soft) a.done = true;
    if (a.done || (!a.clip && a.proc)) {
      let proc = null;
      if (this.state === 'gather') proc = procGather;
      else if (this.state === 'release' && this.sheathed && Game.release && Game.release.form === 'thunder') proc = procThunderHold;
      else if (this.state === 'iaiCharge') proc = procIai;
      else if (this.state === 'dash' || this.state === 'dead' || this.state === 'mantle' || this.state === 'heroLand' || this.state === 'elim' || this.state === 'stumble') proc = null;
      else if (this.state === 'slide') proc = PROC_SLIDE;
      else if (this.state === 'wallrun') proc = procWallRun;
      else if (this.state === 'climb') proc = procClimb;
      else if (this.beamHold > 0 && this.state === 'free' && this.onGround) proc = procBeamHold;
      else if (this.state === 'grapple') proc = procGrapple;
      else if (this.state === 'ride') proc = Cycle.proc;
      else if (this.state === 'dive') proc = PROC_DIVE;
      else if (this.state === 'launch') proc = PROC_DASH;
      else if (this.def.states && this.def.states[this.state]) proc = null; // a hero's own state keeps its own (the heavy's thrust)
      else if (this.onGround && this.state === 'free' && this.rush && Math.hypot(this.vx, this.vz) > MV.SPRINT) proc = procRush;
      else if (this.onGround && this.state === 'free' && ((this.jumpCharging() && Math.hypot(this.vx, this.vz) < 3) || (this.rushCharge > 0.05 && Math.hypot(this.vx, this.vz) < 1))) proc = PROC_CROUCH;
      else if (!this.onGround) proc = this.rush ? PROC_LEAP : procAir;
      else if (Math.hypot(this.vx, this.vz) > 0.8 && this.state === 'free') proc = procRun;
      else proc = procIdle;
      if (proc && this.def.moves) proc = this.def.moves(this, proc); // a hero's own locomotion in place of the shared one (Clyde's basics, moves.js)
      // (into and out of Vee's calibration walk the hips travel ~12 cm: blended over 0.3 s, not 0.12, so the change is a settle, not a pop)
      if (proc && proc !== a.proc) a.setProc(proc, !this.onGround ? 0.1 : (proc === mvVeeWalk || a.proc === mvVeeWalk) ? 0.3 : 0.12);
    }
    a.update(dt, this);
    // (a hero's drawn heading where it parts from the gameplay one (Vee's pivot, vee.js visYaw): the pose and the rig built on it, the yaw
    // given back after; the physics, the camera and everything else keep the gameplay one)
    const visYaw = this.visYaw = this.def.visYaw ? this.def.visYaw(this) : undefined, yaw0 = this.yaw;
    if (visYaw !== undefined) this.yaw = visYaw;
    const H = this.def;
    try {
    manner(this, a.pose, dt); // how this hero carries themselves: breath, head, turns, starts and stops, posture (anims.js)
    if (this.hp < 30 && this.state === 'free' && this.onGround && Math.hypot(this.vx, this.vz) < 3) { const b = heartbeat(this.time); a.pose.lean += 0.12; a.pose.hy -= 0.04 + 0.03 * b; a.pose.hdP += 0.1 * b; } // hurt: hunched, the breath heaving
    if (this.state === 'wheel') a.pose.flip = (this.stateT * 22) % TAU;
    else if (this.state === 'wheelCharge') a.pose.flip = (this.stateT * (5 + 3 * (this.wc ? this.wc.L : 0)) * Math.min(1, this.stateT * 4)) % TAU; // winding: the body turns over, faster with each level
    else if (this.flipT > 0) {
      this.flipT += dt; const u = clamp01(this.flipT / 0.4);
      a.pose.flip = Ease.outCubic(u) * TAU;
      if (u < 1) { a.pose.fRy = Math.max(a.pose.fRy, 0.4); a.pose.fLy = Math.max(a.pose.fLy, 0.3); }
      else { this.flipT = 0; a.pose.flip = 0; }
    } else a.pose.flip = 0;
    if (H.pose) H.pose(this, a.pose, dt); // what rides on the pose (Clyde's arms carry the gun, whatever the legs are doing)
    if (Boss.held && this === Player) Boss.heldPose(this, a.pose); // (hanging from a phase boss's grip: boss.js)
    solveRig(this, this.J);
    } finally { this.yaw = yaw0; }
    const J = this.J;
    const rushMotion = this.hero === 'vee' && (this.state === 'launch'
      || (this.state === 'free' && (this.rushCharge > 0 || this.coilT >= 0 || this.rush || this.vm?.loadL || this.vm?.burst))
      || (this.state === 'dash' && (this.backstep && Input.held('dash') || this.sprint && this.onGround)) // (Beat 3: the dash that latches her sprint is footwork, not a cut)
      || (this.state === 'free' && (this.anim.proc === mvVeeRun || this.anim.proc === mvVeeWalk) && !(this.parryWin > 0) && !(this.vfl && this.vfl.u > 0)) // (walking, jogging, sprinting: no blade trail, not even one sample)
      // (System E round 2, Neon: jumps, falls, landings and the charge's coil draw no attack smear either; an attack's own linger kept)
      || ((this.state === 'free' || this.state === 'stumble') && !(this.parryWin > 0) && !(this.vfl && this.vfl.u > 0) && this.time > (this.smear.holdUntil || 0)
        && (!this.onGround || this.vm?.jp || this.vm?.ld || (this.jumpCharging && this.jumpCharging()))));
    if (rushMotion) this.smear.hist.length = 0;
    else if (H.blade) this.smear.push(J.haR, J.tip, this, this.time); // (no blade, no blade trail: a phantom sword swung with Clyde, CS-005)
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
    Beat.watch(this); // the serious beats' edges: a full charge, the Counter (beats.js)
    const f = this.fig, J = this.J, H = this.def;
    f.setVisible(this.visible);
    for (const k in this.ribbons) this.ribbons[k].mesh.visible = this.visible && f.ribbonOn(k); // (a dressed hero wears the hair it has, no scarf)
    if (!this.visible) { this.smear.mesh.visible = false; if (H.render) H.render(this); return; }
    f.update(J, this);
    if (this.vCues && this.hero === 'vee' && typeof VeeMove !== 'undefined') VeeMove.cueDraw(this); // (her cues that start where she is drawn: veemove.js cueDraw)
    this.ribbons.scarf.update(this.scarf.pts); this.ribbons.hair.update(this.hair.pts);
    this.ribbons.t0.update(this.tails[0].pts); this.ribbons.t1.update(this.tails[1].pts);
    // debt stains the scarf gold
    const dk = clamp01(Combat.debt / 18), sc = this.ribbons.scarf.mat.color;
    if (this.state === 'gather') sc.set(COL.gold).multiplyScalar(1.5); else sc.set(mixHex('#d9d4c8', '#ffc94a', dk)).multiplyScalar(0.8 + dk * 0.7);
    sc.multiplyScalar(FX.lit);
    const gathering = this.state === 'gather';
    this.rimPulse = Math.max(0, (this.rimPulse || 0) - (Time.real - (this.rimT ?? Time.real)) * 5); this.rimT = Time.real;
    f.setVein(Combat.tier > 0 ? clamp01(Combat.tier / 5) * 0.8 * Math.max(0.3, Settings.get('motionFx')) : 0, Time.real);
    const cg = gathering ? 0 : Beat.rim(this); // the Catch's glow (beatfx.js), after the parry's own rim
    f.setRim(gathering ? COL.gold : this.rimPulse > 0.01 ? mixHex(COL.bone, tierColor(Combat.tier), this.rimPulse) : cg > 0.01 ? mixHex(COL.bone, '#ffb347', Math.min(1, cg * 2)) : COL.bone, gathering ? 1.6 : 1 + 1.4 * this.rimPulse + 1.6 * cg);
    f.setHit(this.iframes > 0 && !(this.graceUntil > this.time) && Math.floor(this.time * 30) % 2 === 0 ? 0.35 : 0); // (a story's grace (graceUntil, a time) is i-frames without the hit's flash: HQ, 2026-10-29)
    // the blade: steel that warms toward gold with the parry streak (the user, 2026-10-04: "her sword's glow should represent her parry
    // streak not her scarf"), flaring while a parry window is open
    const glow = this.parryWin > 0 ? 1 : this.bladeFlash, sk = streakGlow(Combat.streak);
    if (this.rust > 0) f.bladeMat.color.set('#6d7080');
    else { f.bladeMat.color.set('#8e9aac').lerp(_c.setRGB(2.6, 1.55, 0.55), sk * 0.85); if (glow > 0.01) f.bladeMat.color.lerp(_c.setRGB(1.6, 3.2, 3.4), glow * 0.8); }
    f.edgeMat.opacity = Math.max(0.3 + glow * 0.7, 0.3 + sk * 0.6);
    glintBlade(f, f.bladeMat.color, f.edgeMat.opacity);
    this.smear.update(Combat.tier >= 1 ? tierColor(Combat.tier, 80) : '#e6f6ff', Combat.streak); // (the trail grows with the streak: rig.js Smear)
    this.renderMove();
    // aura on deep streaks & gathering
    const tier = Combat.tier;
    if ((tier >= 3 || this.state === 'gather') && chance(0.5)) {
      const col = this.state === 'gather' ? COL.gold : tierColor(tier, 70);
      FX.ember(this.x + rand(-0.3, 0.3), this.y + rand(0.2, 1.5), this.z + rand(-0.3, 0.3), { vx: rand(-0.2, 0.2), vy: rand(1.5, 3), vz: rand(-0.2, 0.2), life: rand(0.3, 0.7), size: rand(0.03, 0.06), color: col });
    }
    if (tier >= 4 && chance(0.25)) { const m = rand(0.2, 1); FX.spark(lerp(J.haR.x, J.tip.x, m), lerp(J.haR.y, J.tip.y, m), lerp(J.haR.z, J.tip.z, m), rand(-2, 2), rand(-2, 2), rand(-2, 2), { color: tierColor(tier, 85), life: 0.12, grav: 0, width: 0.015 }); }
    if (H.render) H.render(this); // what's in the hands (Vee's katana, Clyde's gun in its form)
  },
};

function toBackPoint(e) { return [e.x - Math.sin(e.yaw) * 0.7, e.z - Math.cos(e.yaw) * 0.7]; }
function segDist2D(x1, z1, x2, z2, px, pz) {
  const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1;
  const t = clamp01(((px - x1) * dx + (pz - z1) * dz) / l2);
  return Math.hypot(x1 + dx * t - px, z1 + dz * t - pz);
}
