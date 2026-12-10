// ─── Counterstance 3D · movement: a weighty toy ─────────────────────────────
// GDD chapter 1. NieR's ground and air (walk, run, dash, jump, double jump,
// all cancelling into each other), Apex's slide and climb, Pathfinder's
// grapple, Titanfall's wall-run, Iansan's rush, and a dive that ends in a
// landing with no ceiling.
//
// Two rules hold everywhere:
//   momentum is sacred: no move throws away speed you've earned. The ground
//     only bleeds the excess slowly, and the air never brakes you.
//   direction is a contract: a committed move (dash, slide, wall-run, dive)
//     owns its direction until it ends.
// Touching any surface (ground, wall, ledge) gives back the double jump, the
// air dash and the grapple.
'use strict';

// Big air: the states that own their vertical motion (or are on something), so the stretch below leaves them be.
const AIR_SKIP = ['grapple', 'follow', 'blink', 'dragSlam', 'climb', 'wallrun', 'mantle', 'heroLand', 'finisher', 'strain', 'release', 'gather', 'dead'];
const MV_STILL = [0, 0]; // (no stick: a standing charge holds her in place)
const MV = {
  WALK: 1.8, RUN: 7.2, SPRINT: 10.5,
  ACCEL: 46, DECEL: 50, BLEED: 6, TURN: 14, SKID: 6.5,
  GRAV: 30, FALL_MULT: 1.3,            // no terminal velocity: a long fall keeps getting faster
  JUMP: 10, DJUMP: 12, RUSH_JUMP: 13, COYOTE: 0.1, AIR_ACCEL: 18,
  DASH: 22, DASH_T: 0.15, DASH_KEEP: 9, DASH_CD: 0.28, BACKSTEP: 14, BACKSTEP_T: 0.17,
  // Iansan's charged sprint: tap to sprint, hold while sprinting to coil, let go to burst.
  // Weight poured in past a full coil raises the sprint itself, until the momentum breaks.
  RUSH_TAP: 0.15, RUSH_CHARGE: 0.9, RUSH_BURST: 8.5, RUSH_BURN_T: 0.3, RUSH_GAIN: 1.2, RUSH_BLEED: 1.5, MOMENTUM_LOST: 0.8, MOMENTUM_GRACE: 0.12,
  // Apex's slide (apexmovement.tech, converted at sprint 300 hu/s = 10.5 m/s): no timer, it
  // lasts as long as the speed does. Entering gives +150 hu/s (5.25) up to 400 hu/s (14),
  // once every two seconds. Friction scales with speed, so it tails off like Source's.
  SLIDE_ENTER: 4, SLIDE_AIR_ENTER: 3, SLIDE_BOOST: 5.25, SLIDE_CAP: 14, SLIDE_BOOST_CD: 2,
  SLIDE_FRIC: 0.9, SLIDE_STOP: 4, SLIDE_END: 3.2, SLIDE_STEER: 0.9, SLIDE_GRAV: 0.95, SLIDE_JUMP: 10.5,
  WALLRUN_T: 1.75, WALLRUN_MIN: 8.5, WALLRUN_BOOST: 1.6, KICK_OUT: 9.5, KICK_UP: 10, KICK_BOOST: 1,
  CLIMB_SPEED: 5, CLIMB_T: 1.2,        // Apex: about six metres of wall, then a mantle or a fall
  GRAPPLE_CHARGES: 2, // hooks per trip through the air (a wall or the ground gives them back); a miss costs nothing
  GRAPPLE_RANGE: 25, HOOK_SPEED: 170, GRAPPLE_PULL: 56, GRAPPLE_REEL: 14, GRAPPLE_T: 2.2, GRAPPLE_JUMP: 7, // pass 2 (the user: "nowhere near Pathfinder"): a faster hook, a harder pull
  DIVE_HOLD: 0.16, DIVE_GRAV: 1.6,
  // The charged jump: on the ground, Space jumps when you let go. A tap is a full
  // jump; held, it winds up: a free charge adds a little, and past full every tier
  // burns 3 Weight and adds a lot.
  JC_DELAY: 0.2, JC_CHARGE: 0.6, JC_BURN_T: 0.4, JC_COST: 3, JC_FREE: 0.35, JC_TIER_V: 2.6,
  FALL_SAFE: 21, FALL_DMG: 2.2,        // an undived fall is free up to 21 m/s (about 5.5 m); past that the knees give (a stumble, no damage)
  FALL_HURT: 45,                       // and past 45 m/s (about 26 m) it hurts. The user, 2026-10-05: "fall damage is bad ... for a certain height, the character
                                       // just falls and stumbles ... if they slide then they retain momentum otherwise hardstop and half second-second long recovery"
};

// The rush's control, Tight (2026-12-04, the user: "Ultra speed also doesn't feel great to control and she's still a little too
// floaty"). As shipped, a turn at the rush pulled the velocity across at a fixed 46 m/s²: at 33 m/s a 90° turn took 0.5 s, her path up to 66°
// behind her body, and the speed it cut broke the Weight's raise. Here the path turns and the speed stays (built in, its row gone, 2026-12-06).
const TIGHT = {
  TURN: 4.2, TURN_SLOW: 36, EASE: 24,  // the carve, rad/s: TURN + TURN_SLOW / speed (6.6 at 15 m/s, 5.3 at 33), eased over its last few degrees
  LEAD: 0.2, FACE: 30,                 // she looks this far into the turn (rad), and her body keeps to her path
  BACK: -0.6,                          // past 127° off her path it's a reversal: the brake-skid, then off the other way
  GAP: 0.1,                            // a stick crossing its middle, A let go just before D: not a stop yet
  GLUE: 0.8, GLUE_V: 14,               // a drop up to this high is run down, not flown off
  PULL: 2.2, PULL_V: 14, NEAR: 2.2,    // falling, this much gravity up to this speed (the landing is judged by the fall's own height: pullE); off an
                                       // edge it waits out the late jump's grace, unless the ground is this near
};

Object.assign(Player, {
  resetMove() {
    this.sprint = false; this.rush = false; this.rushCharge = 0; this.rushBonus = 0; this.rushBurnT = 0; this.coilT = -1; this.lostT = 0; this.broke = false;
    this.jcT = -1; this.jumpCharge = 0; this.jumpTier = 0; this.jcBurnT = 0;
    this.skidHold = 0; this.gapT = 0; this.pullE = 0;
    this.sqFx = 1; this.sqV = 0; this.swelled = false;
    this.airJumps = 1; this.airDash = 1; this.grappleCharge = MV.GRAPPLE_CHARGES; this.slideCD = 0; this.wallCD = 0; this.climbUsed = false;
    this.aiming = false; this.aim = null; this.hook = null; this.grapple = null; this.padLock = null;
    this.cDownAt = -1; this.slideArmed = false; this.mantle = null; this.pendingWave = null; this.apexY = this.y; this.climbPhase = 0;
    if (this.walkToggle === undefined) this.walkToggle = false;
  },

  // ── input: everything movement reads from the controls, once per step ──────
  moveInput(dt, mv, canAct) {
    if (Input.take('walk', 0.2)) { this.walkToggle = !this.walkToggle; if (this.walkToggle) this.stopSprint(); }
    // SHIFT. Moving on the ground: a tap dashes and latches the sprint (it keeps going
    // without holding). Already sprinting: a tap is a dash, a hold coils the rush.
    // Standing still it's a step back; in the air, the air dash.
    if (Input.take('dash', 0.1)) {
      if (this.state === 'gather') this.abandonGather('dash');
      const cancels = canAct || ['attack', 'slide', 'iaiCharge', 'wallrun', 'climb', 'grapple', 'heroLand', 'launch', 'finisher', 'elim'].includes(this.state) || (this.state === 'dash' && this.stateT > 0.1);
      const moving = Math.hypot(mv[0], mv[1]) > 0.3;
      if (this.sprint && this.onGround && this.state === 'free' && moving && !this.guarding) {
        this.coilT = 0; this.rushCharge = 0; this.rushBurnT = 0;
      }
      else if (cancels && this.dashCD <= 0 && (this.onGround || this.airDash > 0 || this.state === 'wallrun' || this.state === 'climb')) {
        this.leaveMoveState();
        if (this.onGround && moving && !this.guarding) { this.sprint = true; this.walkToggle = false; this.lostT = 0; }
        this.startDash(mv);
      }
    }
    this.updateRush(dt, mv);
    // C (Apex, toggle crouch): a tap slides, and the slide lasts as long as its speed; tap
    // again to stand. In the air a tap arms the slide for the landing and a hold dives.
    if (Input.take('slide', 0.12)) {
      if (this.state === 'slide') this.endSlide(true);
      else if (this.onGround && this.canSlideFrom() && Math.hypot(this.vx, this.vz) > MV.SLIDE_ENTER) { if (Unlocks.go('slide')) this.startSlide(mv); } // (the story's: CS-032, unlocks.js; locked, the press does nothing)
      else if (!this.onGround) { this.cDownAt = this.time; this.slideArmed = !this.slideArmed && Unlocks.has('slide'); }
    }
    if (this.cDownAt >= 0) {
      if (this.onGround || !Input.held('slide')) this.cDownAt = -1;
      else if (this.time - this.cDownAt >= MV.DIVE_HOLD && this.canDive() && Unlocks.go('dive')) { this.cDownAt = -1; this.slideArmed = false; this.startDive(); }
    }
    this.updateJumpCharge(dt);
    // the grapple: hold to aim, let go to fire
    if (Input.take('grapple', 0.1) && this.state !== 'dead' && this.state !== 'release' && Unlocks.go('grapple')) { if (this.def.hook) this.def.hook(this); else this.aiming = true; } // (the heavy: his meathook, heavy.js)
    if (this.aiming) {
      this.updateAim();
      if (!Input.held('grapple')) { this.aiming = false; this.fireHook(); }
    }
  },
  // anything movement does after the state machine, every step
  moveAfter(dt) {
    Deflect.frame(dt);
    // squash and stretch: snapped to a shape, then sprung back with an overshoot
    this.sqV += (-420 * (this.sqFx - 1) - 15 * this.sqV) * dt; this.sqFx += this.sqV * dt;
    Sound.slideScrape(this.state === 'slide' ? Math.hypot(this.vx, this.vz) : 0);
    this.updateWaveFront(dt);
    Sound.strainHold('jump', this.jcT >= 0 ? this.jumpTier || 0 : 0); Sound.strainHold('rush', this.coilT >= MV.RUSH_TAP ? (this.rushBonus || 0) / MV.RUSH_GAIN : 0); // the body labouring past the old ceilings, held while it charges
    this.strainFX(dt);
    Sound.strainHold('wheel', this.state === 'wheelCharge' && this.wc ? this.wc.L : 0, 4); Sound.strainHold('wave', this.state === 'heroLand' && this.landPhase === 'charge' ? this.waveLevel || 0 : 0, 6);
    const diving = this.state === 'dive' || !!(this.def.diving && this.def.diving(this)); // (a hero's own dive sounds as the dive does: the heavy's meteor)
    Sound.diveDrone(diving ? Math.max(1, -this.vy) : this.state === 'heroLand' && this.landPhase === 'charge' ? 18 + this.waveCharge * 22 : 0);
    this.updateHook(dt); this.updateSwingHold(dt);
    if (this.pendingWave) { this.pendingWave.t -= dt; if (this.pendingWave.t <= 0) this.secondWave(); }
    if (!this.onGround) this.apexY = Math.max(this.apexY, this.y); else this.apexY = this.y;
    // launch pads (the playground's stand-in for being thrown skyward)
    if (World.pads.length) {
      if (this.padLock && Math.hypot(this.x - this.padLock.x, this.z - this.padLock.z) > this.padLock.r + 0.6) this.padLock = null;
      if (this.onGround && !this.padLock && this.state !== 'dead') for (const p of World.pads) if (Math.hypot(this.x - p.x, this.z - p.z) < p.r && Math.abs(this.y - p.y) < 0.3) { this.padLaunch(p); break; }
    }
    if (this === Player && World.lifts && World.lifts.length) Lift.step(this, dt); // (a lift cage you ride to its deck: js/plans/yard.js)
    this.bigAir(dt);
    const climbing = this.vy > 0 && (this.airK || 0) > 0.1;
    Sound.wind(Math.max(0, climbing ? this.vy : -this.vy), diving || (climbing && this.airK > 0.3), Math.hypot(this.vx, this.vz));
  },

  // ── big air (the user, 2026-09-26: "going up in the sky doesn't feel as high or impactful as it needs to ...
  // should feel so weighty and heavy in Gs, same with diving, I am dropping to ground too fast ... I want to
  // prolong it, use animation, timing and imaging tricks to make it look like you are going up with much more
  // speed and coming down with immense speed, while conveying the distance") ──
  // The trick is film's: the flight's vertical runs on a stretched clock high up (down to 0.45 of real time
  // falling, 0.6 climbing), so it lasts about twice as long, while everything that reads as speed (the
  // streaks, the lines, the wind, the numbers, the damage) runs at the full speed. Near the ground the clock
  // is back to real, so the last few metres rush up at you and the landing hits as hard as ever. The apex
  // of a flight is slow anyway: that's the weightless beat.
  airScale() {
    if (this.onGround || AIR_SKIP.includes(this.state) || !Unlocks.has('bigAir')) return 1;
    const h = this.y - World.groundAt(this.x, this.z, this.y), v = Math.abs(this.vy);
    const k = clamp01((h - 8) / 40) * clamp01((v - 14) / 16);
    return 1 - k * (this.vy < 0 ? 0.55 : 0.4);
  },
  bigAir(dt) {
    const skip = this.onGround || AIR_SKIP.includes(this.state) || !Unlocks.has('bigAir');
    const gy = World.groundAt(this.x, this.z, this.y), h = this.y - gy, vy = this.vy, v = Math.abs(vy), up = vy > 0;
    const want = skip ? 0 : clamp01((h - 6) / 30) * clamp01((v - 12) / 24);
    this.airK = skip ? 0 : damp(this.airK || 0, want, 5, dt); const K = this.airK;
    const g = up ? K * clamp01((vy - 12) / 30) : 0; // the G: climbing hard
    FX.gForce = g; Sound.lift(g);
    // the top of a big climb: the world goes quiet for a breath, then the fall
    if (this.airPeak && !up && h > 25) { this.airPeak = false; Sound.muffle(600, 0.1); setTimeout(() => Sound.unmuffle(0.7), 380); Sound.apex(); }
    if (up && K > 0.4) this.airPeak = true; else if (skip) this.airPeak = false;
    const deck = Math.floor(Math.max(0, h) / 40);
    if (K < 0.03) { this.airDeck = deck; if (v < 40) this.boomed = false; return; }
    const x = this.x, y = this.y, z = this.z, dir = up ? 1 : -1, mfx = Settings.get('motionFx');
    // the air rushing past at the speed you're really doing (you only move at the stretched one)
    const cp = R.camera.position;
    for (let i = 0, n = Math.floor(dt * (24 + 90 * K) + rand()); i < n; i++) {
      const a = rand(0, TAU), r = rand(2.5, 11), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (Math.hypot(px - cp.x, pz - cp.z) < 3) continue; // never through the lens: fine threads, not bars
      FX.spark(px, y + 1 + dir * rand(4, 18), pz, 0, -dir * (v * 1.3 + 25), 0, { color: up ? '#e8f2ff' : '#f2eee8', life: rand(0.1, 0.22), grav: 0, drag: 0, width: rand(0.004, 0.011), len: 0.012 + K * 0.012 });
    }
    if (mfx > 0) { FX.speedLines = Math.max(FX.speedLines, K * K * 0.12); FX.speedCenter = [x, y + dir * 90, z]; } // lines out of where you're headed
    FX.zoomBlur(x, y + 1, z, 0.04 + 0.16 * K * K);
    Cam.trauma = Math.max(Cam.trauma, 0.03 + 0.06 * K + g * 0.1); // barely a hum: the jolts belong to the beats (Imai: shake only where it counts)
    if (K > 0.3) this.sqFx = Math.max(this.sqFx, 1 + 0.12 * K); // drawn out along the flight
    this.airGhostT = (this.airGhostT || 0) - dt;
    if (this.airGhostT <= 0 && K > 0.25) { this.airGhostT = 0.05; FX.ghost(this, up ? '#cfe8ff' : '#fff0dc', 0.3 * K, 0.22); } // afterimages strung along the line
    // cloud decks every 40 m: punched through, a burst of mist and a whoosh (the distance, counted)
    if (this.airDeck !== undefined && deck !== this.airDeck && K > 0.3) {
      const cy = gy + Math.max(deck, this.airDeck) * 40;
      FX.dust(x, cy, z, 16 + Math.floor(K * 14), { speed: 4 + K * 8, size: [1.4, 3.6], life: [0.5, 1.1], color: '#9a90ac', up: 0 });
      FX.ring(x, cy, z, 0.6, 7 + K * 7, { color: '#e8e0f0', life: 0.4, thick: 0.05, ground: true });
      Sound.cloudPass(K); Cam.addTrauma(0.12 + 0.1 * K); Cam.punchZoom(-0.015);
    }
    this.airDeck = deck;
    // the barrier: past 60 m/s (216 km/h), a vapour cone snaps round you and a boom, once each way
    if (v > 60 && !this.boomed) {
      this.boomed = true;
      FX.ring(x, y + 1, z, 0.3, 3.4, { color: '#ffffff', life: 0.32, thick: 0.1, ground: true });
      FX.ring(x, y + 1 - dir * 1.6, z, 0.3, 2.4, { color: '#dfe8ff', life: 0.42, thick: 0.06, ground: true });
      FX.burst(x, y + 1, z, 20, { dir: [0, -dir, 0], spread: 0.9, speed: [8, 18], colors: ['#ffffff', '#cfe8ff'], life: [0.1, 0.3], grav: 0 });
      FX.screenFlash(0.1, '#ffffff'); Cam.punchZoom(-0.035); Cam.kickDir(0, -dir, 0, 0.8); Cam.addTrauma(0.35); Sound.sonicBoom(Math.min(1, v / 120));
    }
    if (v < 40) this.boomed = false;
  },
  squash(s) { this.sqFx = s; this.sqV = 0; },
  // Glowing fissures run out across the ground from a point.
  groundCracks(x, y, z, n, R, { color = '#ff6a2a', width = 0.05, life = 1.2, cold = false, instant = false } = {}) { // (cold: a pale cool crack, no blackbody: Vee's, always; instant: drawn whole at once, through a hitstop)
    cold = cold || this.hero === 'vee';
    for (let i = 0; i < n; i++) {
      let a = rand(0, TAU), px = x, pz = z;
      const L = R * rand(0.6, 1.1);
      for (let k = 0; k < 3; k++) {
        a += rand(-0.5, 0.5); const s = L / 3, qx = px + Math.sin(a) * s, qz = pz + Math.cos(a) * s;
        FX.slashLine(px, y + 0.03, pz, qx, y + 0.03, qz, { color, width: width * (1 - k * 0.25), life, delay: instant ? 0 : k * 0.03, cold, instant });
        px = qx; pz = qz;
      }
    }
  },
  // The ink frame: the world stripped to paper and ink for a beat. The user's favourite:
  // used generously on the big moments, and it lingers (0.08-0.24 s).
  ink(x, y, z, k = 0.5, color = COL.cyan) {
    if (FX.impact) return;
    FX.impactFrame(x, y, z, { dur: 0.08 + 0.16 * clamp01(k), mode: k > 0.6 ? 'due' : 'release', color });
  },
  // Cracks in a wall: fissures spreading out in the wall's plane from the contact.
  wallCracks(x, y, z, nx, nz, n, R, { color = COL.gold, width = 0.035, life = 1 } = {}) {
    const tx = -nz, tz = nx;
    for (let i = 0; i < n; i++) {
      let a = rand(0, TAU), pu = 0, pv = 0;
      const L = R * rand(0.5, 1.1);
      for (let k = 0; k < 3; k++) {
        a += rand(-0.6, 0.6); const s = L / 3, qu = pu + Math.cos(a) * s, qv = pv + Math.sin(a) * s;
        FX.slashLine(x + tx * pu - nx * 0.02, y + pv, z + tz * pu - nz * 0.02, x + tx * qu - nx * 0.02, y + qv, z + tz * qu - nz * 0.02, { color, width: width * (1 - k * 0.25), life, delay: k * 0.025 });
        pu = qu; pv = qv;
      }
    }
  },
  // A glowing footprint: a small star of cracks where a foot came down hard.
  footprint(x, y, z, color = COL.gold, R = 0.5) { this.groundCracks(x, y, z, 3, R, { color, width: 0.025, life: 0.7 }); },
  // Rain on the roof: every footfall throws up a little crown of water.
  splash(x, y, z, n = 3, k = 1) {
    for (let i = 0; i < n; i++) FX.spark(x + rand(-0.12, 0.12), y + 0.03, z + rand(-0.12, 0.12), rand(-1, 1) * k, rand(1.5, 3.5) * k, rand(-1, 1) * k, { cold: this.hero === 'vee', color: '#cfe0ff', life: 0.22, grav: 18, width: 0.012, len: 0.03 });
  },
  leaveMoveState() {
    if (this.state === 'grapple') this.releaseGrapple(false);
    else if (this.state === 'wallrun') { this.state = 'free'; this.wallCD = 0.3; }
    else if (this.state === 'climb') this.state = 'free';
    else if (this.state === 'elim') this.elimEnd(); // level 3 left at any beat
  },
  touchSurface() {
    this.airJumps = 1; this.airDash = Combat.fleet() ? 2 : 1; this.airLunges = 0; this.wheelUsed = false; // FLEET: a second air dash
    if (!this.grapple && !(this.hook && !this.hook.miss)) this.grappleCharge = MV.GRAPPLE_CHARGES;
  },
  intoWall(mv) {
    const m = Math.hypot(mv[0], mv[1]);
    return m < 0.2 || !this.wall ? 0 : -(mv[0] * this.wall[0] + mv[1] * this.wall[1]) / m;
  },
  // The body, straining past a charge's old ceiling (the user, 2026-10-05: "maybe some particle effects from the body itself might look
  // good? Like little sparks or electric streaks or smoke? Idk you be the boss"): what the sound does, seen. Each move its own:
  //   the jump: heat off the legs, sparks from the knees and feet, the roof crumbling; the sprint: the rig arcing, electric streaks down the
  //   limbs, steam venting; the wheel: white streaks thrown off the turning body; the wave: dust and embers rising off the buried blade.
  // Grows by the level's logarithm, from the ceiling (two levels before it, a trace); the Effects scale setting scales it.
  strainFX(dt) {
    const kind = this.jcT >= 0 && this.jumpTier > 3 ? 'jump' : this.coilT >= MV.RUSH_TAP && this.rushBonus / MV.RUSH_GAIN > 3 ? 'rush' : this.state === 'wheelCharge' && this.wc && this.wc.L > 2 ? 'wheel' : this.state === 'heroLand' && this.landPhase === 'charge' && this.waveLevel > 4 ? 'wave' : null;
    if (!kind || !Settings.get('strainFx')) return;
    const lv = kind === 'jump' ? this.jumpTier - 3 : kind === 'rush' ? this.rushBonus / MV.RUSH_GAIN - 3 : kind === 'wheel' ? this.wc.L - 2 : this.waveLevel - 4, K = Math.min(6, Math.log2(1 + lv)), J = this.J, rate = dt * (20 + 30 * K);
    const at = (p, j = 0.12) => [p.x + crand(-j, j), p.y + crand(-j, j), p.z + crand(-j, j)];
    for (let i = 0; i < Math.floor(rate) + (cchance(rate % 1) ? 1 : 0); i++) {
      if (kind === 'jump') {
        const p = at(cpick([J.knL, J.knR, J.ftL, J.ftR, J.hpL, J.hpR])), r = crand(0, 1); // in flame colours, apart from the jump's own gold
        if (r < 0.35) FX.ember(p[0], p[1], p[2], { vy: crand(1.5, 3 + K * 0.5), life: crand(0.5, 1), color: cpick(['#ff5a2a', '#ff8a3a', '#ff3a20']) }); // embers lifting off the legs
        else if (r < 0.6) FX.spark(p[0], p[1], p[2], crand(-3, 3), crand(2, 5 + K), crand(-3, 3), { color: cpick(['#ffffff', '#ffe6c4']), life: crand(0.1, 0.22), grav: 9, len: 0.04, width: 0.02 }); // white-hot pops off the joints
        else if (r < 0.75) { const a = cpick([J.hpL, J.hpR]), b = a === J.hpL ? J.ftL : J.ftR; this.bolt(a.x, a.y, a.z, b.x, b.y, b.z, { color: cpick(['#ff6a2a', '#ff3a20']), width: 0.014, life: 0.06, jag: 0.08, n: 4 }); } // the strain running down the leg
        else FX.smoke(p[0], p[1], p[2], { r: 0.1 + 0.03 * K, life: 0.9, color: '#6a5e60', vy: crand(0.6, 1.4), alpha: 0.3 }); // heat off the legs
        if (cchance(0.15)) FX.shard(this.x + crand(-0.7, 0.7), this.y + 0.03, this.z + crand(-0.7, 0.7), crand(-1, 1), crand(1, 3 + K * 0.5), crand(-1, 1), { size: crand(0.03, 0.07), color: '#3a3042', life: 0.6 }); // the roof crumbling under her
      } else if (kind === 'rush') {
        const a = cpick([J.shL, J.shR, J.hip, J.knL, J.knR, J.elL, J.elR]), b = cpick([J.ftL, J.ftR, J.haL, J.haR, J.hip]);
        if (cchance(0.45)) this.bolt(a.x, a.y, a.z, b.x + crand(-0.1, 0.1), b.y, b.z + crand(-0.1, 0.1), { color: cpick(['#bfe9ff', '#ffffff', '#8fd8ff']), width: 0.012 + 0.003 * K, life: 0.07, jag: 0.12, n: 4 }); // the rig arcing down her
        else if (cchance(0.5)) { const p = at(J.hip, 0.2); FX.smoke(p[0], p[1], p[2], { r: 0.08 + 0.02 * K, life: 0.7, color: '#c8d0d8', vy: crand(0.4, 1), alpha: 0.18 }); } // steam venting
        else { const p = at(cpick([J.ftL, J.ftR])); FX.spark(p[0], p[1], p[2], -Math.sin(this.yaw) * crand(2, 6), crand(0.5, 2), -Math.cos(this.yaw) * crand(2, 6), { color: '#cfefff', life: 0.2, grav: 4, len: 0.08, width: 0.015 }); }
      } else if (kind === 'wheel') {
        const p = at(J.hip, 0.5), a = crand(0, TAU); FX.spark(p[0], p[1] + 0.3, p[2], Math.cos(a) * crand(3, 7), crand(-1, 2), Math.sin(a) * crand(3, 7), { color: cpick(['#ffffff', '#e8f6ff']), life: 0.18, grav: 0, len: 0.1 + 0.02 * K, width: 0.012 }); // streaks thrown off the turn
        if (cchance(0.2)) FX.smoke(p[0], p[1], p[2], { r: 0.12, life: 0.5, color: '#d8dce4', vy: 0.2, alpha: 0.12 });
      } else {
        const tp = J.tip; if (cchance(0.5)) FX.ember(tp.x + crand(-0.6, 0.6), this.y + 0.1, tp.z + crand(-0.6, 0.6), { vy: crand(1, 3 + K * 0.4), life: crand(0.6, 1.2), color: cpick(['#ffb070', '#ff6a2a', '#ffd27a']) });
        else FX.dust(this.x + crand(-1.2, 1.2), this.y, this.z + crand(-1.2, 1.2), 1, { speed: 1.5, up: 1.5 + 0.3 * K, size: [0.3, 0.6] }); // the roof lifting around the blade
      }
    }
  },
  gaitSpeed() { return this.gaitSpeed0() * (Combat.fleet() && !this.guarding ? 1.1 : 1); }, // FLEET: 10% faster on foot
  gaitSpeed0() {
    if (this.guarding) return MV.RUN * 0.45;
    if (this.kneeT > 0) return lerp(MV.WALK * 0.5, MV.RUN, 1 - this.kneeT / (this.kneeMax || 1)); // the knees, after a fall: a limp that eases
    // a charge begun standing holds her where she is until it's let go (2026-10-17, FB-959: "Character should be stationary until resolution"):
    // a charged jump, and the back dash's load into a charged sprint (veemove.js load: rushCharge without a sprint under it); a charge begun
    // while sprinting keeps the run (GDD 1.3, 1.4: momentum is sacred)
    if ((this.jumpCharging() || this.rushCharge > 0) && !this.sprint) return 0;
    // (the story's walk, StoryPose.walkCap: a cap of the scene's own, the player's walk toggle left alone)
    if (typeof StoryPose !== 'undefined' && StoryPose.walkCap(this)) return MV.WALK;
    if (this.sprint) return MV.SPRINT + this.rushBonus;
    if (this.walkToggle) return MV.WALK;
    return MV.RUN;
  },

  // ── the core: ground, air, gravity, collision ─────────────────────────────
  physics(dt, mv, decel = MV.DECEL, speed = this.gaitSpeed(), turn = true) {
    const mag = Math.hypot(mv[0], mv[1]), moving = mag > 0.1;
    const sp = Math.hypot(this.vx, this.vz);
    if (this.onGround) {
      if (moving && sp > MV.SKID && this.tightRush()) { this.carve(dt, mv[0] / mag, mv[1] / mag, sp, speed * Math.min(1, mag), decel); turn = false; }
      else if (moving) {
        const ux = mv[0] / mag, uz = mv[1] / mag, want = speed * Math.min(1, mag);
        const rev = sp > 0.5 && (this.vx * ux + this.vz * uz) / sp < VeeMove.BRAKE.pivotDot && this.hero === 'vee' && VeeMove.on(this); // (Vee thrown back past ~135°: her brake's pivot sheds it all, at any speed)
        if (sp > want + 0.5 && !rev) {
          // carrying more than the gait: keep it, bleed it slowly, steer it (the rush's burst bleeds slower still)
          const ns = Math.max(want, sp - (this.broke ? MV.RUSH_BLEED : MV.BLEED) * dt), cur = Math.atan2(this.vx, this.vz);
          const a = cur + clamp(wrapAngle(Math.atan2(ux, uz) - cur), -4 * dt, 4 * dt);
          this.vx = Math.sin(a) * ns; this.vz = Math.cos(a) * ns;
        } else {
          // reversing at speed skids instead of flipping on the spot
          const back = sp > MV.SKID && (this.vx * ux + this.vz * uz) / sp < -0.3;
          const acc = back ? decel * 1.2 : MV.ACCEL;
          // (Vee's 180° pivot at the sprint keeps the sprint: thrown back past ~135°, her momentum check waits out the skid, the turn and the
          // climb back past the floor, as the rush's carve does (2026-12-06, System A; veemove.js pivot))
          if (back && this.sprint && this.hero === 'vee' && (this.vx * ux + this.vz * uz) / sp < VeeMove.BRAKE.pivotDot) this.skidHold = Math.max(this.skidHold || 0, 0.35);
          if (back && chance(dt * 40)) { if (this.hero === 'vee' && this === Player) FX.toonDust(this.x, this.y, this.z, 1, { dir: [this.vx / sp, this.vz / sp], spread: 0.25, speed: 2, up: 0.15, size: [0.08, 0.12], life: [0.3, 0.4], color: VeeMove.DUST }); else FX.dust(this.x, this.y, this.z, 1, { dir: [this.vx / sp, this.vz / sp], speed: 2, size: [0.12, 0.28] }); } // (Vee's: a hard grey shape, the soft puff rendered tan)
          this.vx = approach(this.vx, ux * want, acc * dt); this.vz = approach(this.vz, uz * want, acc * dt);
        }
      } else { const ns = Math.max(0, sp - decel * dt); if (sp > 0) { this.vx *= ns / sp; this.vz *= ns / sp; } }
    } else if (moving) {
      // the air trims the line you jumped on; it never brakes you and never adds past the gait
      const ux = mv[0] / mag, uz = mv[1] / mag;
      this.vx += ux * MV.AIR_ACCEL * dt; this.vz += uz * MV.AIR_ACCEL * dt;
      const ns = Math.hypot(this.vx, this.vz), cap = Math.max(sp, speed * 0.85);
      if (ns > cap) { this.vx *= cap / ns; this.vz *= cap / ns; }
    }
    if (turn && moving && !this.guarding) this.yaw += wrapAngle(Math.atan2(mv[0], mv[1]) - this.yaw) * Math.min(1, MV.TURN * dt);
    this.gravity(dt);
    this.move(dt);
  },
  tightRush() { return this.rush && this.hero === 'vee' && !this.guarding; },
  // the rush on the ground, steered (TIGHT): her path turns at the carve's rate and keeps its speed, her body on it
  carve(dt, ux, uz, sp, want, decel) {
    const cur = Math.atan2(this.vx, this.vz), err = wrapAngle(Math.atan2(ux, uz) - cur);
    let a = cur, ns;
    if (Math.cos(err) < TIGHT.BACK) { // a reversal: the same brake-skid, straight along her path
      ns = Math.max(0, sp - decel * 1.2 * dt); this.skidHold = 0.35; // (the sprint holds through the plant; the Weight's raise is spent, as any stop spends it)
      if (ns <= MV.SKID) this.broke = false;
      if (!(this.hero === 'vee' && VeeMove.on(this)) && chance(dt * 40)) FX.dust(this.x, this.y, this.z, 1, { dir: [this.vx / sp, this.vz / sp], speed: 2, size: [0.12, 0.28] });
    } else {
      const w = TIGHT.TURN + TIGHT.TURN_SLOW / sp; a += clamp(err * Math.min(1, TIGHT.EASE * dt), -w * dt, w * dt);
      ns = sp > want + 0.5 ? Math.max(want, sp - (this.broke ? MV.RUSH_BLEED : MV.BLEED) * dt) : approach(sp, want, MV.ACCEL * dt); // (the speed's own rules, as ever)
    }
    this.vx = Math.sin(a) * ns; this.vz = Math.cos(a) * ns;
    this.yaw += wrapAngle(a + (a === cur ? 0 : clamp(err, -TIGHT.LEAD, TIGHT.LEAD)) - this.yaw) * Math.min(1, TIGHT.FACE * dt);
  },
  gravity(dt, mult = 1) {
    if (!this.onGround && this.vy < 0 && this.vy > -TIGHT.PULL_V && this.state === 'free' && this.tightRush() && (this.coyote <= 0 || this.y - World.groundAt(this.x, this.z, this.y) < TIGHT.NEAR)) { // falling at the rush: down at once, no hang
      const g = MV.GRAV * MV.FALL_MULT * dt, v = this.vy - g * TIGHT.PULL; // (pullE: the v² this step gave past what plain gravity gives over the same drop)
      this.pullE = (this.pullE || 0) + v * v - this.vy * this.vy - (2 * g * -v - g * g); this.vy = v; return;
    }
    if (!this.onGround && this.time - (this.relAt ?? -9) < 1.4 && Math.abs(this.vy) < 3.5) mult *= 0.5; // let go of a swing: a weightless beat at the top (Imai's ODM hang)
    else if (!this.onGround && this.state === 'free' && Math.abs(this.vy) < 2.2) mult *= 0.72; // every jump: a little hang at the peak before the fall
    this.vy -= MV.GRAV * (this.vy < 0 ? MV.FALL_MULT : 1) * mult * dt * this.airScale();
    if (!this.jumpCut && this.vy > 5 && !Input.held('jump') && this.state === 'free') { this.vy *= 0.5; this.jumpCut = true; }
  },
  // Fast bodies move in sub-steps so nothing tunnels through a wall.
  move(dt) {
    TownStructure.body(this, dt); // fast movement punches through thin glazing; structural walls still support a wall-run
    this.prevVy = this.vy;
    const S = this.airScale(); // big air: the vertical runs slower than its speed (see airScale)
    const sp = Math.hypot(this.vx, this.vy * S, this.vz), n = Math.min(32, Math.max(1, Math.ceil(sp * dt / 0.25))); // (32: uncapped sprints go past 180 m/s)
    const h = this.state === 'slide' ? 0.9 : this.h, wasGround = this.onGround;
    let ground = false, wall = null, wallBox = null;
    for (let i = 0; i < n; i++) {
      const b = { x: this.x, y: this.y, z: this.z, vx: this.vx, vy: this.vy * S, vz: this.vz, r: this.r, h, snap: (wasGround || ground) && this.vy <= 0.5 && this.state !== 'grapple' };
      const res = World.moveBody(b, dt / n);
      this.x = b.x; this.y = b.y; this.z = b.z; this.vx = b.vx; this.vy = b.vy / S; this.vz = b.vz;
      if (res.ground) ground = true;
      if (res.wall) { wall = res.wallN; wallBox = res.wallBox; }
    }
    if (!ground && wasGround && this.vy <= 0 && this.state === 'free' && this.tightRush()) { // a kerb, a step, a ramp's end: she runs down it
      const g = World.groundAt(this.x, this.z, this.y);
      if (this.y - g <= TIGHT.GLUE) { this.y = Math.max(g, this.y - TIGHT.GLUE_V * dt); this.vy = 0; ground = true; }
    }
    this.wasGround = wasGround; this.onGround = ground; this.wall = wall; this.wallBox = wallBox;
    const pullE = this.pullE; if (pullE && (ground || this.vy >= 0)) this.pullE = 0;
    if (ground) { this.coyote = MV.COYOTE; this.jumpCut = false; this.flipT = 0; this.climbUsed = false; this.kickChain = 0; this.touchSurface(); }
    else if (wall) this.touchSurface();
    if (ground && !wasGround) this.onLand(pullE ? Math.sqrt(Math.max(0, this.prevVy * this.prevVy - pullE)) : -this.prevVy); // (TIGHT's pull: the speed this height gives)
  },
  jump(v, cue) { this.vaultAt = -9; this.vy = v; this.onGround = false; this.coyote = 0; this.jumpCut = !!this.chargedJump; this.chargedJump = false; /* a charged jump is never cut short */ if (cue && this.def.jumpCue) this.def.jumpCue(this); else Sound.jump(); /* (cue: a plain jump off the ground, a hero's own push in place of the shared one; the charged release, walls, slides and kicks keep it) */ if (this.hero !== 'vee') FX.dust(this.x, this.y, this.z, 5, { speed: 1.5, size: [0.15, 0.35] }); /* (Vee: her own hard toon kick, VeeMove.takeoffFx) */
    this.squash(1.12 + Math.min(0.2, Math.max(0, v - 10) * 0.02)); Cam.punchZoom(-0.006);
    if (this.hero !== 'vee') FX.ring(this.x, this.y + 0.03, this.z, 0.15, 0.9 + Math.max(0, v - 10) * 0.08, { color: '#ffffff', life: 0.2, thick: 0.04, ground: true }); // (Vee: no rings drawn on the floor)
    if (!this.vCjRel) { if (cue && this.hero === 'vee' && this === Player) this.vJumpSpk = true; else this.splash(this.x, this.y, this.z, 5, 1.2); } this.vCjRel = false; // (Vee's charged release: her own sheet, veemove.js SHEETS.cjump)
  },
  stride(dt, sp) {
    const s = clamp01(sp / MV.RUN);
    const prev = this.runPhase;
    this.runPhase += (this.def.gaitRate ? this.def.gaitRate(this, sp) : gaitRate(sp)) * dt; // the cadence that keeps a planted foot planted (anims.js; a hero's own: moves.js)
    if (Math.floor(prev / Math.PI) !== Math.floor(this.runPhase / Math.PI)) {
      const runTread = this.hero === 'vee' && VeeMove.runEligible(this);
      if (runTread) return; // solved treads own the run's footsteps and their dust
      // (Beat 3: Vee's own boots never ring Clyde's wet-roof step: where neither her walk nor her run owns the contact (a guard, a charge on
      // the move), her stiletto's; the wall keeps its own)
      const veeOwn = this.hero === 'vee' && globalThis.VEE_WALK_V2 && VeeMove.on(this) && this.state !== 'wallrun';
      if (veeOwn) { if (!VeeMove.walkEligible(this) && this.time - (this.atkEndAt ?? -9) > 0.25) Sound.say(sp > 8.6 ? 'stepHeelSprint' : sp > 2.4 ? 'stepHeelRun' : 'stepHeel', { k: clamp(sp / MV.RUN, 0.6, 1.1) }); }
      else if (!(this.hero === 'vee' && VeeMove.walkEligible(this)) && this.time - (this.atkEndAt ?? -9) > 0.25) Sound.step(0, clamp01((sp - 6) / 10));
      if (this.onGround && sp > 3) this.splash(this.x, this.y, this.z, sp > 9 ? 4 : 2, 0.8 + sp * 0.04);
      if (this.state === 'wallrun' && this.wallN) { // a foot on the wall: grit and a spark
        const [nx, nz] = this.wallN;
        FX.dust(this.x - nx * 0.35, this.y + 0.3, this.z - nz * 0.35, 2, { dir: [nx, nz], speed: 1.5, size: [0.12, 0.25] });
        FX.spark(this.x - nx * 0.35, this.y + 0.3, this.z - nz * 0.35, nx * 2, rand(0.5, 2), nz * 2, { color: COL.gold, life: 0.18 });
      }
      if (this.rush) { // every push-off kicks up a puff; every other one a ring and a glowing footprint (Iansan, clip 3)
        const vx = this.vx / (sp || 1), vz = this.vz / (sp || 1);
        FX.dust(this.x, this.y, this.z, 3, { dir: [-vx, -vz], speed: 3, size: [0.25, 0.55], life: [0.3, 0.6] });
        this.stepN = (this.stepN || 0) + 1;
        if (this.stepN % 2 === 0) {
        if (Settings.get('motionFx') > 0) FX.ring(this.x, this.y + 0.03, this.z, 0.2, 1.1 + this.rushBonus * 0.05, { color: this.rushBonus > 0 ? COL.gold : '#cfefff', life: 0.22, thick: 0.05, ground: true }); // (motionFx 0: none)
        this.footprint(this.x, this.y, this.z, this.hero === 'vee' ? '#d8ccbc' : this.rushBonus > 0 ? COL.gold : '#bfe9ff', 0.45 + this.rushBonus * 0.04);
        }
      } else if (s > 0.8 && chance(0.4)) FX.dust(this.x, this.y, this.z, 1, { speed: 1, size: [0.12, 0.25] });
    }
  },
  runTread(signal) {
    const speed = signal.speed || 1, dir = [-this.vx / speed, -this.vz / speed];
    for (const { type, worldPos } of signal.events) {
      if (!worldPos || (type !== 'heel' && type !== 'forefoot' && type !== 'toeOff')) continue;
      // (the strike, where her weight lands: a crisper kick of grit off the loaded boot than the toe-off's)
      const [x, y, z] = worldPos, push = type === 'toeOff';
      if (!this.sprint && !this.rush && !(this.hero === 'vee' && speed > 12)) { FX.dust(x, y, z, push ? 1 : 3, { dir, speed: push ? 1.45 : 1.15, up: push ? 0.28 : 0.34, size: push ? [0.055, 0.12] : [0.065, 0.15], life: [0.13, 0.26] }); continue; }
      this.fastTread(x, y, z, push, speed, dir);
    }
  },
  // Beat 3's treads: the sprint's brisker concrete kicked back and a warm steel spark off the stiletto's strike now and then; the rush's
  // wake of grit, cyan and gold heel sparks, and on every other strike a pressure ring and a glowing print (the stride's own, which the
  // solved boots skip, movement.js stride)
  fastTread(x, y, z, push, speed, dir) {
    const mfx = Settings.get('motionFx') || 0, rush = this.rush, up = Math.min(1, speed / 20);
    // (Vee past 12 m/s: Beat 3B's supersonic footwork styles own their tarmac nicks, rings and sparks in VeeMove.supersonicFx)
    if (this.hero === 'vee' && speed > 12) {
      if (push || !(mfx > 0)) return;
      FX.chips(x, y + 0.01, z, { dir: [dir[0], 0.16, dir[1]], n: chance(0.45) ? 2 : 1, speed: [2.5, 5], spread: 0.22, size: [0.011, 0.025], hot: 0, streak: 0.25 });
      return;
    }
    // (Vee's plain sprint, 2026-12-08: the soft puff rendered tan under the lights: one small hard grey toon shape in its place, the toe-off's
    // here, the strike's on its sheet a frame behind the light with the spark below (veemove.js SHEETS.stride))
    const vs = this.hero === 'vee' && this === Player && !rush && !(this.rushCharge > 0) && speed > 8.6; // (where VeeMove.strikeFx takes the strike; the sprint charge's strides as they were)
    if (!vs) FX.dust(x, y, z, push ? 1 : rush ? 2 : 3, { dir, speed: push ? 2.2 + 3 * up : 1.8 + 2.4 * up, up: push ? 0.2 : 0.26, size: push ? [0.05, 0.12] : [0.07, 0.16], life: [0.12, 0.26] });
    else if (push) FX.toonDust(x, y, z, 1, { dir, spread: 0.2, speed: 2.2 + 3 * up, up: 0.2, size: [0.06, 0.08], life: [0.16, 0.22], color: VeeMove.DUST });
    if (push || !(mfx > 0)) { if (vs && !push) this.vTread = { x, y, z, dir, n: 0, up }; return; }
    const n = rush ? 3 : chance(0.45) ? 1 : 0, gold = this.rushBonus > 0;
    if (vs) { this.vTread = { x, y, z, dir, n, up }; return; }
    for (let i = 0; i < n; i++) FX.spark(x, y + 0.02, z, dir[0] * crand(2, 5) + crand(-1, 1), crand(0.6, 2.2), dir[1] * crand(2, 5) + crand(-1, 1),
      { color: rush ? (this.hero === 'vee' ? '#ffffff' : gold || i === 2 ? COL.gold : '#bff4ff') : '#ffc68a', life: crand(0.1, 0.22), width: 0.012, len: 0.03 });
    if (!rush) return;
    this.stepN = (this.stepN || 0) + 1;
    if (this.stepN % 2) return;
    if (mfx > 0 && this.hero !== 'vee') FX.ring(x, y + 0.03, z, 0.2, 1.1 + this.rushBonus * 0.05, { color: gold ? COL.gold : '#cfefff', life: 0.22, thick: 0.05, ground: true }); // (motionFx 0: none)
    this.footprint(x, y, z, this.hero === 'vee' ? '#d8ccbc' : gold ? COL.gold : '#bfe9ff', 0.45 + this.rushBonus * 0.04);
  },

  // ── landing ─────────────────────────────────────────────────────────────────
  onLand(v) {
    if (this.state === 'wheel') return; // the wheel meets the ground on purpose: no fall, no landing
    if (this.state === 'elim' || this.state === 'dragSlam' || this.state === 'chain') return; // an attack that drives you into the roof lands on its own terms: no fall (the chase's slam hurt the knees, 2026-10-05)
    if (this.state === 'attack' && this.attack && this.attack.def.plummet) return; // the plummet too (it drives down at 30 m/s: since 2026-10-05 every one ended in the knees' stumble and its ground pop never ran; found 2026-10-09)
    if (this.state === 'dive') { this.diveImpact(v); return; }
    if (this.def.landing && this.def.landing(this, v)) return; // a hero's own landing (Clyde's meteor: its crater, never the fall's damage)
    const armed = this.slideArmed; this.slideArmed = false;
    const vaulted = this.time - (this.vaultAt ?? -9) < 1; this.vaultAt = -9; // (the landing off a vault: fix2 2026-12-08, slideStart played on each with no slide)
    if (armed && ['free', 'dash', 'attack', 'launch'].includes(this.state) && Math.hypot(this.vx, this.vz) > MV.SLIDE_AIR_ENTER && Unlocks.go('slide')) {
      this.cDownAt = -1;
      if (v > MV.FALL_HURT && this.fallHurt(v)) return;
      this.kneeT = 0; // rolled out of it: a slide landing spares the knees (not the damage)
      this.startSlide(this.worldMove(Input.stick())); // Apex: you land already sliding
      if (v > 12) { FX.dust(this.x, this.y, this.z, 10, { speed: 4 }); Sound.land(v > 30, v); }
      return;
    }
    if (v > MV.FALL_HURT) { if (this.fallHurt(v)) return; }
    else if (v > MV.FALL_SAFE && ['free', 'dash', 'attack', 'launch'].includes(this.state)) { this.stumble(v); return; } // the knees give: no damage, a hard stop
    const vd = this.hero === 'vee' && VeeMove.landCue(this, v, false); // (Vee: her landing's own sheet, veemove.js SHEETS.land: the dust, chips and streaks below on its beats)
    { const hs = Math.hypot(this.vx, this.vz); // a fast arrival skids and settles (the landing given as much care as the flight)
      if (hs > 9 && this.state === 'free') {
        // (Vee, the stick let go or thrown back: her brake takes all of this speed from this frame, its skid, effects and heel sound (VeeMove.brakeTick); no cut, no slide sound of its own)
        const ux = this.vx / hs, uz = this.vz / hs, brk = this.hero === 'vee' && VeeMove.on(this) && (VeeMove.brakeAsk(this) || this.svLandAt != null && this.svLandAt === this.time); // (or the speed vault's landing, A r2: she lands running, her speed kept, no skid; the brake takes it if the stick asks)
        if (!vd) FX.dust(this.x, this.y, this.z, 6 + Math.round(hs * 0.4), { dir: [ux, uz], speed: 2 + hs * 0.25, size: [0.25, 0.6] });
        this.splash(this.x + ux * 0.4, this.y, this.z + uz * 0.4, 6, 1.4); if (vd) { if (!brk) VeeMove.landSkid(this, ux, uz, hs); } else this.footprint(this.x, this.y, this.z, '#e8f2ff', 0.35);
        if (!brk) { this.vx *= 0.82; this.vz *= 0.82; } if (this.svLandAt == null || this.svLandAt !== this.time) this.squash(0.86); if (!vaulted && !brk) Sound.slideStart(); Cam.kickDir(ux, -0.6, uz, 0.25); // (no squash on the speed vault's landing: it scales her whole figure about her feet, the saya with it, down into the hurdle behind her)
      } }
    if (v < 6) return;
    // Without the dive, a landing is a body arriving, not an event (the user, 2026-09-26: "the slightest little
    // height upon landing has far too impactful of a landing"). The spectacle is the dive's; a real fall's
    // weight shows in the knees (fallHurt), and only a big one cracks the roof.
    const firm = v > 13, big = v > 30;
    if (firm && !vd) FX.chips(this.x, this.y, this.z, { dir: [0, 1, 0], n: 3 + Math.round(v * 0.25), speed: [2, 3 + v * 0.15], spread: 1.3, cold: this.hero === 'vee' }); // the roof answers a hard landing (Vee: on her sheet's kick)
    if (!vd) FX.dust(this.x, this.y, this.z, firm ? 8 : 3, { speed: firm ? 2.4 : 1.4 });
    Sound.land(v > 30, v);
    const LF = HITS.landing.fall; // (its answers: the per-hit table, hits.js)
    if (this.svLandAt == null || this.svLandAt !== this.time) this.squash(1 - clamp((v - 4) / 60, 0.04, 0.2)); Cam.kickDir(0, -1, 0, LF.camera.down(v));
    this.splash(this.x, this.y, this.z, Math.floor(3 + v * 0.2), 0.8 + v * 0.02);
    if (big) { // a real fall: the roof shows it
      this.groundCracks(this.x, this.y, this.z, 3 + Math.floor((v - 30) / 5), 0.9 + v * 0.03, { color: '#d8ccbc', width: 0.03, life: 0.8 });
      if (!vd) FX.dust(this.x, this.y, this.z, Math.floor(v * 0.4), { speed: 2 + v * 0.06, size: [0.3, 0.7] });
      if (v > 42) this.ink(this.x, this.y + 0.8, this.z, Math.min(0.8, (v - 42) / 30), '#ffffff');
      Cam.addTrauma(LF.camera.trauma(v));
    }
    if (this.state === 'free' && !(this.def.ownLand && this.def.ownLand(this, v))) this.anim.play(v > MV.FALL_SAFE ? A.landHeavy : firm ? A.landFirm : A.land, 1); // soft clips: moving off cuts them short (a hero's own landing: Vee's, veemove.js ownLand)
    // (the arms come into a landing's guard over its first part, not its first three frames: rig.js armsIn)
    if (firm) { // the air it pushes out: a flat ring of spray and dust along the roof, not a puff
      if (this.hero !== 'vee') FX.ring(this.x, this.y + 0.04, this.z, 0.3, 1.4 + v * 0.05, { color: '#cfd8e8', life: 0.25, thick: 0.05, ground: true });
      if (!vd) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + rand(-0.2, 0.2); FX.dust(this.x + Math.sin(a) * 0.3, this.y, this.z + Math.cos(a) * 0.3, 1, { dir: [Math.sin(a), Math.cos(a)], speed: 3 + v * 0.1, size: [0.2, 0.45], up: 0.4 }); }
    }
  },
  onGroundParry(v, s) { // what's the ground's alone (the parry itself is Deflect's): the roof takes the fall instead of the knees
    this.kneeT = 0; FX.ring(this.x, this.y + 0.04, this.z, 0.3, 2 + v * 0.06, { color: '#fff2dc', life: 0.3, thick: 0.07, ground: true });
    this.groundCracks(this.x, this.y, this.z, 4 + Math.floor((v - MV.FALL_SAFE) / 6), 1 + v * 0.025, { color: '#e8d8c0', width: 0.03, life: 1 });
    FX.text(this.x, this.y + 2.2, this.z, 'GROUNDED', { size: 14, color: '#fff2dc', life: 0.7 });
  },
  // A fall from 5.5 m to ~26 m buckles the knees: a hard stop and a recovery that grows with the height (0.5 s to 1 s), no damage.
  // Landing into a slide (C held as you land) rolls out of it and keeps the momentum: the only way round it (the user, 2026-10-05).
  stumble(v) {
    const k = clamp((v - MV.FALL_SAFE) / (MV.FALL_HURT - MV.FALL_SAFE), 0, 1);
    this.state = 'stumble'; this.stateT = 0; this.stumbleDur = 0.5 + 0.5 * k; this.vx = this.vz = 0; this.stopSprint(); this.attack = null;
    if (!(this.def.ownLand && this.def.ownLand(this, v, true))) this.anim.play(A.stumbleLand, A.stumbleLand.dur / (this.stumbleDur + 0.15));
    if (!(this.hero === 'vee' && VeeMove.landCue(this, v, true))) { FX.dust(this.x, this.y, this.z, 10 + Math.round(k * 10), { speed: 2.5 + k * 2, size: [0.3, 0.7] }); FX.chips(this.x, this.y, this.z, { dir: [0, 1, 0], n: 4 + Math.round(k * 6), speed: [2, 5], spread: 1.3, cold: this.hero === 'vee' }); } // (Vee: on her landing sheet's kick)
    if (this.hero !== 'vee') FX.ring(this.x, this.y + 0.04, this.z, 0.3, 1.6 + k, { color: '#cfd8e8', life: 0.3, thick: 0.05, ground: true });
    this.squash(0.8); Cam.kickDir(0, -1, 0, 0.35 + k * 0.3); Cam.addTrauma(0.1 + k * 0.15);
    Sound.land(true, v); Sound.say('kneeHurt', { k: 0.3 + k * 0.5 });
  },
  // A fall is free up to a point, then the knees give (stumble); past ~26 m it hurts, and it can kill. Only the dive is safe.
  fallHurt(v, late = false) {
    if (v <= MV.FALL_HURT) return false;
    const dmg = (v - MV.FALL_HURT) * MV.FALL_DMG;
    if (!late) { // the ground is a blow from below, and the parry answers it (CS-157): a heavy fall is a heavy parry
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      const s = { kind: 'ground', weight: dmg > 30 ? 'heavy' : dmg > 10 ? 'medium' : 'light', dmg, x: this.x + fx * 0.3, y: this.y + 0.05, z: this.z + fz * 0.3, fx: this.x + fx * 1.2, fy: this.y - 2, fz: this.z + fz * 1.2, onParry: () => this.onGroundParry(v, s) };
      Combat.ground(s, () => { if (this.state !== 'dead') this.fallHurt(v, true); });
      return false; // held for the grace: a press in the next few hundredths still reads it (else the fall lands, via miss)
    }
    this.hp -= dmg;
    // the knees: slow and no sprint for a moment, longer the further you fell (a slide landing rolls it off)
    this.kneeMax = this.kneeT = Math.min(1.4, 0.55 + (v - MV.FALL_SAFE) * 0.045); this.stopSprint(); this.vx *= 0.35; this.vz *= 0.35;
    FX.redFlash = Math.max(FX.redFlash, Math.min(0.7, 0.25 + dmg * 0.01)); Cam.addTrauma(Math.min(0.45, 0.12 + dmg * 0.006)); Cam.kickDir(0, -1, 0, 0.5);
    if (v > 42) this.ink(this.x, this.y + 0.8, this.z, 0.7, COL.red);
    FX.dust(this.x, this.y, this.z, 10 + Math.floor(dmg * 0.3), { speed: 3, size: [0.3, 0.6] });
    if (Settings.get('playerNumbers')) FX.text(this.x, this.y + 2, this.z, `-${Math.round(dmg)}`, { size: 20 + 4 * Math.log10(dmg), color: '#ff4058', life: 1, vy: 90, num: true });
    Sound.say('kneeHurt', { k: Math.min(1, dmg / 40) }); if (dmg > 12) Sound.hurt({ pan: 0, big: dmg > 30 });
    if (this.hp <= 0) { this.die(); return true; }
    if (dmg < 25) return false; // a sting, not a stagger: keep moving
    this.state = 'hurt'; this.stateT = 0; this.anim.play(A.hurt, 1.2); this.vx *= 0.3; this.vz *= 0.3;
    return true;
  },

  // ── free movement: jumps, vaults, climbs, wall-runs ────────────────────────
  stateFree(dt, mv) {
    this.preV = Math.hypot(this.vx, this.vz); this.preVT = this.time; // (her speed before this frame's wall stops it: what a vault carries over, tryVault; the speed a brake starts from, VeeMove.brakeTick)
    if (Input.peek('jump', 0.12)) {
      if (this.onGround) {
        Input.take('jump');
        if (this.tryVault(mv, true) || this.tryVaultAhead(mv, true)) return; // a jump at a ledge is still the vault, at once (the draft vaults: one a stride out too)
        this.jcT = 0;                          // the jump itself leaves on the release (updateJumpCharge)
      } else if (this.coyote > 0) {
        Input.take('jump'); this.jump(this.rush ? MV.RUSH_JUMP : MV.JUMP); // just off an edge: no time to wind up
      } else if (this.wall && this.intoWall(mv) > 0.6 && !this.climbUsed && this.wallBox && this.wallBox.y1 > this.y + 1) {
        Input.take('jump'); this.startClimb(); return;
      } else if (this.wall) { Input.take('jump'); this.wallKickOff(); }
      else if (this.airJumps > 0) {
        Input.take('jump');
        this.airJumps--; this.vy = MV.DJUMP; this.jumpCut = false; this.flipT = 0.0001; if (this.hero === 'vee') { VeeMove.seamJolt(this); VeeMove.cue(this, 'djump', 'contact', VeeMove.djCtx(this)); } // (the Weight fired with no floor: her seams flash, a streak)
        // NieR's double jump redirects without losing a step of speed
        const m = Math.hypot(mv[0], mv[1]);
        if (m > 0.1) { const sp = Math.max(Math.hypot(this.vx, this.vz), MV.RUN * 0.9); this.vx = mv[0] / m * sp; this.vz = mv[1] / m * sp; }
        if (this.def.doubleJumpCue) this.def.doubleJumpCue(this); else Sound.say('doubleJump'); if (this.hero !== 'vee') FX.ring(this.x, this.y + 0.1, this.z, 0.1, 1.1, { color: '#ffffff', life: 0.25, thick: 0.08, ground: true });
        // air kicked downward: a stretch, a ghost left behind, strokes flung down, a blink of blur
        this.squash(1.24); if (this.hero !== 'vee') FX.ghost(this, '#e8f2ff', 0.35, 0.22); // (Vee: in mid-air there is no floor to push off: no ring, afterimage, lines or dust)
        if (this.hero !== 'vee') FX.impactLines(this.x, this.y + 0.1, this.z, { n: 8, len: [0.6, 1.6], dir: [0, -1, 0], spread: 0.7, life: 0.12, r0: 0.2 });
        if (this.hero !== 'vee') FX.dust(this.x, this.y + 0.05, this.z, 4, { speed: 2.5, size: [0.2, 0.45], up: 0.2 });
        FX.zoomBlur(this.x, this.y + 0.8, this.z, 0.1); Cam.punchZoom(-0.012); { const r = Cam.right(_v1), lat = this.vx * r.x + this.vz * r.z; if (Math.abs(lat) > 1) Cam.tilt(-Math.sign(lat) * 0.9); } Cam.kickDir(0, 1, 0, 0.25);
      }
    }
    // (a charge begun standing: the stick moves nothing, she brakes as if it were let go, FB-959; gaitSpeed0's 0 alone kept her sliding on
    // the momentum the run's bleed keeps)
    this.physics(dt, (this.jumpCharging() || this.rushCharge > 0) && !this.sprint && this.onGround ? MV_STILL : mv, MV.DECEL); // (Vee's brake sheds its speed at MV.DECEL let go, 1.2x thrown back: VeeMove.brakeTick)
    if (this.tryVault(mv, false) || this.tryVaultAhead(mv, false)) return;
    // Apex's climb: jump into a wall and keep holding jump
    if (!this.onGround && Input.held('jump') && this.wall && this.intoWall(mv) > 0.6 && !this.climbUsed && this.vy < 7 && this.wallBox && this.wallBox.y1 > this.y + 1) { this.startClimb(); return; }
    if (this.tryWallRun(mv)) return;
    if (this.guarding && this.target) this.yaw += wrapAngle(Math.atan2(this.target.x - this.x, this.target.z - this.z) - this.yaw) * Math.min(1, 10 * dt);
    // wall slide: pressing into a wall slows the fall
    if (!this.onGround && this.wall && this.vy < 0 && this.intoWall(mv) > 0.3) {
      this.vy = Math.max(this.vy, -4.5);
      if (chance(dt * 40)) FX.spark(this.x - this.wall[0] * 0.35, this.y + 1.2, this.z - this.wall[1] * 0.35, rand(-1, 1), rand(1, 3), rand(-1, 1), { color: COL.gold, life: 0.25 });
    }
    const sp = Math.hypot(this.vx, this.vz);
    if (this.onGround && sp > 0.8) this.stride(dt, sp);
    if ((this.sprint || this.rush) && this.onGround && !(this.hero === 'vee' && VeeMove.runEligible(this)) && chance(dt * (this.rush ? 45 : 20))) FX.dust(this.x, this.y, this.z, 1, { dir: [-this.vx / (sp || 1), -this.vz / (sp || 1)], speed: 2, size: [0.15, 0.3] }); // (Vee's solved treads own her run's grit: fastTread)
    if (this.rush) this.rushTrail(dt, sp);
    else if (this.hero === 'vee' && this.onGround && sp > 13.5) this.veeSlip(dt, sp, false); // (thrown that fast by anything else: the same wind, fainter)
    if (this.rush && this.hero !== 'vee' && chance(dt * 30)) FX.spark(this.x + rand(-0.3, 0.3), this.y + rand(0.2, 1.6), this.z + rand(-0.3, 0.3), -this.vx * 0.6, 0, -this.vz * 0.6, { color: '#cfefff', life: 0.18, grav: 0, width: 0.015, len: 0.02 });
  },
  wallKickOff() { // a plain kick off any wall you're touching in the air
    const [nx, nz] = this.wall;
    this.vx = this.vx * 0.5 + nx * 8; this.vz = this.vz * 0.5 + nz * 8; this.jump(MV.JUMP); this.yaw = Math.atan2(this.vx, this.vz);
    Sound.say('wallKickOff'); FX.dust(this.x - nx * 0.3, this.y + 1, this.z - nz * 0.3, 6, { dir: [nx, nz], speed: 2 }); FX.chips(this.x - nx * 0.35, this.y + 0.9, this.z - nz * 0.35, { dir: [nx, 0.2, nz], n: 7, speed: [3, 7] }); // the wall's face gives a little
    FX.ring(this.x - nx * 0.35, this.y + 1, this.z - nz * 0.35, 0.05, 0.6, { color: '#ffffff', life: 0.2, thick: 0.1 });
  },

  // ── vault and mantle: automatic while sprinting, the jump button otherwise ─
  tryVault(mv, jumped) {
    const n = this.wall, b = this.wallBox;
    if (!n || !b || b.ward !== undefined || b.off) return false;
    if (this.intoWall(mv) < 0.5) return false;
    if (this.onGround && !jumped && !(this.sprint || this.rush)) return false;
    const dh = b.y1 - this.y, reach = this.onGround ? 1.3 : 2.4;
    if (dh < 0.35 || dh > reach || (!this.onGround && this.vy > 7)) return false;
    const tx = this.x - n[0] * 0.6, tz = this.z - n[1] * 0.6;
    if (World.solidAt(tx, b.y1 + 0.9, tz) || World.solidAt(tx, b.y1 + 1.6, tz)) return false; // no room to stand
    if (dh < 1.3 && this.onGround && this.hero === 'vee') { const d = VeeMove.vaultDraft(this); if (d === 'A') { const m = VeeMove.svPlan(this, b, n, jumped); if (m) return this.startVaultDraft(m); } else if (d) return this.startVaultDraft(VeeMove.vaultPlan(this, d, b, n, jumped)); } // (the vault DRAFTS: Try options -> Vault; Shipped goes on below, and for A's tops it can't speed-vault)
    const exit = Math.max(Math.hypot(this.vx, this.vz), this.sprint ? MV.SPRINT + this.rushBonus : 5);
    const T = dh < 1.3 ? 0.2 : 0.3;
    this.mantle = { x0: this.x, y0: this.y, z0: this.z, x1: tx, y1: b.y1, z1: tz, T, nx: -n[0], nz: -n[1], exit, vault: dh < 1.3, carry: dh < 1.3 && this.onGround, v0: Math.max(Math.hypot(this.vx, this.vz), this.preV || 0) };
    this.state = 'mantle'; this.stateT = 0; this.vx = this.vy = this.vz = 0; this.yaw = Math.atan2(-n[0], -n[1]);
    if (this.mantle.carry) { this.vx = -n[0] * this.mantle.v0; this.vz = -n[1] * this.mantle.v0; }
    Cam.kickDir(0, -1, 0, 0.25); this.squash(0.9);
    this.anim.play(A.mantle, 0.3 / T);
    Sound.say('vault'); FX.dust(tx, b.y1, tz, 4, { speed: 1.5 });
    return true;
  },
  // ── the vault DRAFTS (2026-12-09, Try options -> Vault; dev only, Shipped the default and the code above and below as it was for it).
  // VeeMove.vaultPlan holds the path, keyed on the distance along the hurdle; VeeMove.vaultLayer draws the body. A sprint sees the hurdle
  // ~3 frames out and takes off before it (the jump button too, a stride out); her speed carried through; the lead foot lands her in stride.
  // the hurdle a draft vault would take on her heading within reach (m): { b, n (its face's normal), t (how far) }, or null; mv: the stick
  // must point into that face (null: the heading alone, the approach's gather)
  vaultSeen(reach, mv) {
    const sp = Math.hypot(this.vx, this.vz), mm = mv ? Math.hypot(mv[0], mv[1]) : 1; if (mm < 0.2 || sp < 1) return null;
    const ux = this.vx / sp, uz = this.vz / sp, r = this.r;
    let hit = null;
    const SV = VeeMove.SV;
    for (const b of World.boxes) { if (b.ward !== undefined || b.off) continue; const dh = b.y1 - this.y; if (dh < 0.35 || dh >= 1.3 || b.y0 > this.y + 0.3) continue;
      // the heading's ray against the box grown by her radius: where it enters, and through which face
      let t0 = -1e9, t1 = 1e9, n = null;
      for (const [p, u, lo, hi, ax] of [[this.x, ux, b.x0 - r, b.x1 + r, 0], [this.z, uz, b.z0 - r, b.z1 + r, 1]]) {
        if (Math.abs(u) < 1e-6) { if (p < lo || p > hi) { t0 = 1e9; break; } continue; }
        const a = (lo - p) / u, c = (hi - p) / u, ta = Math.min(a, c), tb = Math.max(a, c);
        if (ta > t0) { t0 = ta; n = ax ? [0, -Math.sign(uz)] : [-Math.sign(ux), 0]; } t1 = Math.min(t1, tb); }
      if (!n || t0 > t1 || t0 < 0 || t0 > reach || (hit && t0 >= hit.t)) continue;
      if (mv && -(mv[0] * n[0] + mv[1] * n[1]) / mm < 0.5) continue;
      const tx = this.x + ux * (t0 + 0.6), tz = this.z + uz * (t0 + 0.6);
      if (World.solidAt(tx, b.y1 + 0.9, tz) || World.solidAt(tx, b.y1 + 1.6, tz)) continue; // no room to stand
      // (2026-12-10, A r2: a hurdle, not a slab or a ledge: its top no deeper than she can pass over, and past it a floor at her own level
      // with room for her: no vaulting off a roof's edge, onto a step up, or across a 4 m slab)
      const D = n[0] ? b.x1 - b.x0 : b.z1 - b.z0; if (D > SV.DEPTH) continue;
      const fx = -n[0], fz = -n[1], lx = this.x + ux * t0 + fx * (D + 1.2 + r), lz = this.z + uz * t0 + fz * (D + 1.2 + r), gy = World.groundAt(lx, lz, b.y1 + 0.05);
      if (gy < this.y - 0.5 || gy > this.y + 0.3 || World.solidAt(lx, gy + 0.9, lz) || World.solidAt(lx - fx * 0.7, gy + 0.9, lz - fz * 0.7)) continue;
      hit = { b, n, t: t0 }; }
    return hit;
  },
  tryVaultAhead(mv, jumped) {
    if (this.hero !== 'vee' || !this.onGround) return false; const d = VeeMove.vaultDraft(this); if (!d) return false;
    if (!jumped && !(this.sprint || this.rush)) return false;
    const h = this.vaultSeen(VeeMove.vaultReach(this, Math.hypot(this.vx, this.vz)), mv);
    return !!h && this.startVaultDraft(d === 'A' ? VeeMove.svPlan(this, h.b, h.n, jumped) : VeeMove.vaultPlan(this, d, h.b, h.n, jumped));
  },
  startVaultDraft(m) {
    if (!m) return false;
    if (m.phys) { this.mantle = m; this.state = 'mantle'; this.stateT = 0; this.onGround = false; this.anim.play(A.mantle, 0.3 / m.T); return true; } // (A: her heading and speed as they are: svStep turns and flies them)
    this.mantle = m; this.state = 'mantle'; this.stateT = 0; this.vy = 0; this.onGround = false; this.yaw = Math.atan2(m.fx, m.fz); // (off the floor: a clip's planted feet never hold hers)
    this.vx = m.fx * m.sp; this.vz = m.fz * m.sp;
    this.anim.play(A.mantle, 0.3 / m.T);
    return true;
  },
  stateVaultDraft(dt) {
    const m = this.mantle, y = this.y;
    if (m.phys) return VeeMove.svStep(this, m, dt);
    m.sp = approach(m.sp, m.vt, m.acc * dt); m.s += m.sp * dt;
    const s = Math.min(m.s, m.sL), sc = this.scale || 1, hy = lerp(m.hy0, -0.08, sstep(0, 3, VeeMove.vaultPhase(m, s)));
    this.x = (m.s + m.sn) * m.fx + m.l0 * m.rx; this.z = (m.s + m.sn) * m.fz + m.l0 * m.rz;
    this.y = m.s >= m.sL ? m.y2 : VeeMove.vaultHipY(m, s) - (BUILD.vee.hipH + hy) * sc;
    this.vx = m.fx * m.sp; this.vz = m.fz * m.sp; this.vy = (this.y - y) / Math.max(dt, 1e-4);
    // the shipped vault's own calls, on the moments they meant: the palm meeting the top, the pull over, the feet landing
    if (!m.planted && m.s >= m.sP) { m.planted = true; Cam.kickDir(0, -1, 0, 0.25); this.squash(0.9); Sound.say('vault'); FX.dust((m.sH + m.sn) * m.fx + m.l0 * m.rx, m.y1, (m.sH + m.sn) * m.fz + m.l0 * m.rz, 4, { speed: 1.5 }); }
    if (!m.pulled && m.s >= m.sR) { m.pulled = true; Cam.kickDir(0, 0.35, 0, 0.35); FX.ghost(this, '#e8f6ff', 0.25, 0.15); }
    if (m.s >= m.sL) {
      this.state = 'free'; this.onGround = World.groundAt(this.x, this.z, this.y + 0.2) > this.y - 0.05; this.vy = 0; this.touchSurface();
      this.vx = m.fx * m.exit; this.vz = m.fz * m.exit; Cam.kickDir(m.nx, -1, m.nz, 0.12);
      this.vaultAt = this.time; this.anim.clip = null; this.anim.done = true; // (the stride takes her from here: no finished clip left planting her feet, rig.js footPlant)
      if ((this.slideArmed || Input.held('slide')) && Unlocks.go('slide')) { this.slideArmed = false; this.startSlide([m.nx, m.nz]); }
    }
  },
  stateMantle(dt) {
    if (this.mantle.draft) return this.stateVaultDraft(dt);
    const m = this.mantle, u = clamp01(this.stateT / m.T);
    this.y = lerp(m.y0, m.y1, Ease.outCubic(clamp01(u * 1.4))); // up first, then over
    // a vault carries her speed over (eased from the one she came in with to the one she leaves with): it held her at 0 for its 13 frames
    // and gave the sprint back at once on the next (fix2 2026-12-08); the mantle's tuck (A.MANTLE) has her feet up over the edge.
    // Past T on the step it ends on, at the exit speed: that half frame left over was spent standing still (5 m/s on the exit frame)
    if (m.carry) { const t = Math.min(this.stateT, m.T), s = m.v0 * t + (m.exit - m.v0) * t * t / (2 * m.T) + m.exit * Math.max(0, this.stateT - m.T), sp = lerp(m.v0, m.exit, t / m.T);
      const px = m.x0 + m.nx * s, pz = m.z0 + m.nz * s; if (!World.solidAt(px, this.y + 0.9, pz)) { this.x = px; this.z = pz; }
      this.vx = m.nx * sp; this.vz = m.nz * sp; }
    else { const h = Ease.inOutSine(clamp01((u - 0.25) / 0.75)); this.x = lerp(m.x0, m.x1, h); this.z = lerp(m.z0, m.z1, h); }
    if (!m.pulled && u > 0.35) { m.pulled = true; Cam.kickDir(0, 0.35, 0, 0.35); if (m.vault) FX.ghost(this, '#e8f6ff', 0.25, 0.15); } // the pull over: felt in the camera
    if (u >= 1) {
      this.state = 'free'; this.onGround = !m.carry || World.groundAt(this.x, this.z, this.y + 0.2) > this.y - 0.05; this.vy = 0; this.touchSurface(); // (carried past a hurdle's far side: in the air)
      this.vx = m.nx * m.exit; this.vz = m.nz * m.exit; Cam.kickDir(m.vault ? m.nx : 0, -1, m.vault ? m.nz : 0, 0.12); // and the feet landing
      if (m.carry) this.vaultAt = this.time; // (the drop off the hurdle's far side lands as a fast arrival: no slide's sound on it, onLand)
      if (m.vault && (this.slideArmed || Input.held('slide')) && Unlocks.go('slide')) { this.slideArmed = false; this.startSlide([m.nx, m.nz]); }
    }
  },

  // ── climb (Apex): hold jump into a wall, about six metres, then over or off ─
  startClimb() {
    const n = this.wall;
    this.state = 'climb'; this.stateT = 0; this.climbUsed = true; this.stopSprint(); // a climb is a stop
    this.climbN = n; this.climbBox = this.wallBox;
    this.vx = this.vz = 0; this.vy = MV.CLIMB_SPEED;
    this.yaw = Math.atan2(-n[0], -n[1]); Cam.kickDir(0, 0.3, 0, 0.3); // the first reach up
    this.anim.setProc(procClimb, 0.08);
    Sound.say('climb');
  },
  stateClimb(dt, mv) {
    const [nx, nz] = this.climbN, tx = -nz, tz = nx;
    const side = mv[0] * tx + mv[1] * tz; // you can shuffle sideways without letting go
    this.vx = tx * side * 2.5 - nx * 1.2; this.vz = tz * side * 2.5 - nz * 1.2;
    this.vy = MV.CLIMB_SPEED * (1 - 0.35 * this.stateT / MV.CLIMB_T);
    this.move(dt);
    const prev = this.climbPhase; this.climbPhase += dt * 9;
    if (Math.floor(prev / Math.PI) !== Math.floor(this.climbPhase / Math.PI)) { Sound.step(0); FX.dust(this.x - nx * 0.35, this.y + 0.6, this.z - nz * 0.35, 1, { speed: 0.8, size: [0.08, 0.18] }); }
    if (this.wall && this.wallBox && this.y + 1.25 >= this.wallBox.y1 && this.tryVault([-nx, -nz], true)) return; // over the top
    if (!Input.held('jump') || this.stateT > MV.CLIMB_T || !this.wall) {
      this.state = 'free'; this.vy = Math.min(this.vy, 2.5); this.vx = nx * 1.5; this.vz = nz * 1.5;
    }
  },

  // ── wall-run (Titanfall): steer along a wall while airborne ────────────────
  tryWallRun(mv) {
    const n = this.wall, b = n && (TownStructure.active ? TownStructure.wallFace(this,n) : World.wallFace(this, n) || this.wallBox); // (the whole face, not the block touched: World.wallFace)
    if (this.onGround || !n || !b || b.ward !== undefined || b.off || this.wallCD > 0 || this.vy > 7) return false;
    if (b.y1 < this.y + 2 || b.y0 > this.y + 0.4) return false; // too short to run on
    const mag = Math.hypot(mv[0], mv[1]); if (mag < 0.3) return false;
    const ux = mv[0] / mag, uz = mv[1] / mag;
    let tx = -n[1], tz = n[0];
    const along = ux * tx + uz * tz, into = -(ux * n[0] + uz * n[1]);
    if (Math.abs(along) < 0.4 || into < -0.2) return false; // straight in is a climb; steering away is a fall
    if (along < 0) { tx = -tx; tz = -tz; }
    const vAlong = this.vx * tx + this.vz * tz;
    if (vAlong < 2.5) return false;
    this.state = 'wallrun'; this.stateT = 0;
    this.wallN = n; this.wallT = [tx, tz]; this.wallBox = b;
    this.wallSpeed = Math.max(vAlong, MV.WALLRUN_MIN) + MV.WALLRUN_BOOST; // every wall gives a little
    this.vy = Math.max(this.vy * 0.25, 2.6); // Titanfall's little lift as you catch the wall
    this.touchSurface();
    this.yaw = Math.atan2(tx, tz);
    const rt = [-Math.cos(this.yaw), Math.sin(this.yaw)];
    this.wallRoll = d2r(26) * Math.sign(n[0] * rt[0] + n[1] * rt[1]); // lean away from the wall
    this.anim.setProc(procWallRun, 0.08);
    Sound.say('wallCatch');
    return true;
  },
  stateWallRun(dt, mv) {
    const [nx, nz] = this.wallN, [tx, tz] = this.wallT, T = MV.WALLRUN_T;
    this.wallSpeed = Math.max(MV.WALLRUN_MIN * 0.8, this.wallSpeed - 0.7 * dt);
    // gravity comes back slowly: you sink as the run goes on
    const g = this.stateT < T * 0.6 ? 0.1 : 0.1 + 0.9 * (this.stateT - T * 0.6) / (T * 0.4);
    this.vy = Math.max(this.vy - MV.GRAV * g * dt, -6);
    this.vx = tx * this.wallSpeed - nx * 2; this.vz = tz * this.wallSpeed - nz * 2;
    this.move(dt);
    this.stride(dt, this.wallSpeed);
    const J = this.J;
    if (chance(dt * 30)) FX.spark(this.x - nx * 0.35, this.y + 0.2, this.z - nz * 0.35, rand(-1, 1) - tx * 2, rand(0, 2), rand(-1, 1) - tz * 2, { color: COL.gold, life: 0.2 });
    if (chance(dt * 18)) FX.dust(J.ftR.x - nx * 0.1, J.ftR.y, J.ftR.z - nz * 0.1, 1, { speed: 1, size: [0.1, 0.22] });
    { const f = J.ftR, px = f.x - nx * 0.05, pz = f.z - nz * 0.05; if (this.wallPt) FX.slashLine(this.wallPt[0], this.wallPt[1], this.wallPt[2], px, f.y, pz, { color: '#ffb35a', width: 0.02, life: 0.45 }); this.wallPt = [px, f.y, pz]; }
    if (Input.peek('jump', 0.14)) { Input.take('jump'); this.wallKick(); return; }
    if (this.onGround) { this.state = 'free'; return; }
    const face = TownStructure.active ? TownStructure.wallFace(this,this.wallN) : World.wallFace(this, this.wallN); // (a seam between two blocks of a broken wall doesn't end the run)
    const supported = face && face.y0 <= this.y+.4 && face.y1 >= this.y+1.5;
    const off = (!this.wall || (this.wall[0] * nx + this.wall[1] * nz) < 0.9) && !supported;
    const m = Math.hypot(mv[0], mv[1]), away = m > 0.3 && (mv[0] * nx + mv[1] * nz) / m > 0.6;
    if (off || away || this.stateT > T) this.leaveWall(off ? 0 : 1.5);
  },
  leaveWall(push) {
    const [nx, nz] = this.wallN; this.wallPt = null;
    this.state = 'free'; this.wallCD = 0.3;
    this.vx = this.wallT[0] * this.wallSpeed + nx * push; this.vz = this.wallT[1] * this.wallSpeed + nz * push;
  },
  // Off the wall at an angle, faster than you arrived: chaining walls is how speed is built.
  wallKick() {
    const [nx, nz] = this.wallN, [tx, tz] = this.wallT, sp = this.wallSpeed + MV.KICK_BOOST;
    this.state = 'free'; this.wallCD = 0.22;
    this.vx = tx * sp + nx * MV.KICK_OUT; this.vz = tz * sp + nz * MV.KICK_OUT;
    this.jump(MV.KICK_UP); this.flipT = 0.0001; this.airJumps = 1;
    this.yaw = Math.atan2(this.vx, this.vz);
    Sound.say('wallKick'); FX.chips(this.x - nx * 0.35, this.y + 0.5, this.z - nz * 0.35, { dir: [nx, 0.3, nz], n: 8, speed: [3, 8] });
    this.squash(1.18); Cam.kickDir(nx, 0.3, nz, 0.5); { const r = Cam.right(_v1), lat = nx * r.x + nz * r.z; Cam.tilt(-0.6 * Math.sign(lat || 1)); }
    this.kickChain = (this.kickChain || 0) + 1;
    this.wallCracks(this.x - nx * 0.4, this.y + 0.9, this.z - nz * 0.4, nx, nz, 4 + this.kickChain * 2, 0.7 + this.kickChain * 0.2, { color: this.kickChain >= 3 ? '#ff8a3a' : COL.gold });
    FX.impactLines(this.x - nx * 0.35, this.y + 1, this.z - nz * 0.35, { n: 9, len: [0.5, 1.4], dir: [-nx, 0, -nz], spread: 1.3, life: 0.12, r0: 0.1 });
    FX.ring(this.x - nx * 0.35, this.y + 1, this.z - nz * 0.35, 0.05, 0.8, { color: '#ffffff', life: 0.2, thick: 0.1 });
    FX.dust(this.x - nx * 0.3, this.y + 0.6, this.z - nz * 0.3, 6, { dir: [nx, nz], speed: 2.5 });
  },

  // ── dash, sprint and the rush ──────────────────────────────────────────────
  // Pushing a direction, the dash goes that way; standing still it's a short
  // step back that keeps you facing the fight. Either one opens the dodge window.
  startDash(mv) {
    if (this.def.dash && this.def.dash(this, mv)) return; // the hero's own (Clyde, the heavy: none, every Shift is a blast, heavy.js)
    let dx = mv[0], dz = mv[1];
    const back = Math.hypot(dx, dz) < 0.2 && this.onGround;
    if (Math.hypot(dx, dz) < 0.2) { dx = Math.sin(this.yaw); dz = Math.cos(this.yaw); }
    if (back) { dx = -dx; dz = -dz; }
    const L = Math.hypot(dx, dz); dx /= L; dz /= L;
    if (!back) this.yaw = Math.atan2(dx, dz);
    this.dashDir = [dx, dz]; this.backstep = back; this.preDashSpeed = Math.hypot(this.vx, this.vz);
    const sinceDash = this.time - this.lastDashAt; this.dashChain = this.onGround && !back && sinceDash >= 0 && sinceDash < 0.3 ? (this.dashChain || 0) + 1 : 0; // (dashes on the ground back to back: stateDash; lastDashAt: the dash's last frame, player.js)
    if (!this.onGround) { Sound.say('airDash', { speed: this.preDashSpeed }); if (this.hero !== 'vee') this.gasPuff(0.6); } // (Vee: no cloud in mid-air, 2026-12-07: "a little fart cloud"; the camera carries it) // an air dash is a burst off the rig
    this.state = 'dash'; this.stateT = 0;
    this.squash(0.86);
    { const r = Cam.right(_v1), lat = dx * r.x + dz * r.z; Cam.tilt(-0.05 * lat); if (Math.abs(lat) > 0.5) FX.whip(lat, 0, 0.35 * Math.abs(lat)); } // the camera leans into a sideways dash, the frame smeared along it
    if (this.hero !== 'vee') for (let i = 0; i < 8; i++) { const o = rand(-0.5, 0.5), h = rand(0.3, 1.7); FX.spark(this.x - dz * o, this.y + h, this.z + dx * o, -dx * rand(6, 12), 0, -dz * rand(6, 12), { color: '#e8f2ff', life: rand(0.12, 0.22), grav: 0, drag: 2, width: 0.012, len: 0.06 }); }
    const winded = back && this.windedT > 0; // winded: a stumble, no dodge in it, and pressing again only keeps you winded
    if (winded) { this.windedT = PL.WINDED; this.rustFlash = 1; }
    const sp = back ? MV.BACKSTEP * (winded ? 0.25 : 1) : Math.max(MV.DASH, this.preDashSpeed + 4);
    this.vx = dx * sp; this.vz = dz * sp; this.vy = 0;
    this.dashCD = MV.DASH_CD;
    if (back && !winded) { this.dodgeWin = PL.DODGE_WIN; this.dodgeCredited = false; this.dodgeOpen = true; } // only the standing backstep dodges (a dash into a blow takes it)
    if (!this.onGround) this.airDash--;
    this.attack = null;
    this.anim.setProc(back ? PROC_BACKSTEP : PROC_DASH, 0.04);
    if (this.onGround) Sound.say('dash', { speed: this.preDashSpeed, chain: this.dashChain, back }); // (one sound a dash: in the air it is airDash's alone, above)
    if (this.hero !== 'vee') FX.dust(this.x, this.y, this.z, 5, { dir: [-dx, -dz], speed: 3 }); if (this.onGround && this.hero !== 'vee') FX.chips(this.x, this.y, this.z, { dir: [-dx, 0.35, -dz], n: 4, speed: [2, 6], size: [0.02, 0.06] }); // the push-off kicks grit back
    if (this.onGround && this.hero !== 'vee') for (const side of [-0.12, 0.12]) FX.slashLine(this.x - dz * side, this.y + 0.03, this.z + dx * side, this.x - dx * 1.4 - dz * side, this.y + 0.03, this.z - dz * 1.4 + dx * side, { color: '#ffb35a', width: 0.03, life: 0.5 });
    if (this.hero !== 'vee') FX.ring(this.x, this.y + 1, this.z, 0.1, 1.2, { color: '#cdefff', life: 0.18, thick: 0.08 }); // (Vee: every effect has a cause, the floor or her seams (2026-12-07): none of the dash's sparks out of her body, the lines laid on the floor, the ring or the afterimages)
    if (this.dodgeOpen) Combat.onDodgeOpened(); // a blow that landed a hair before the press is still read
  },
  stateDash(dt, mv) {
    this.vy = 0; this.move(dt);
    if (this.hero !== 'vee' && Math.floor(this.stateT / 0.022) !== Math.floor((this.stateT - dt) / 0.022)) FX.ghost(this, this.dodgeRewardT > 0 ? '#ffffff' : Combat.tier >= 2 ? tierColor(Combat.tier) : '#aae6ff', 0.2, 0.2);
    if (Input.peek('jump', 0.1) && (this.onGround || this.coyote > 0)) {
      Input.take('jump'); this.state = 'free';
      const k = this.backstep ? 6 : Math.max(13, this.preDashSpeed); this.vx = this.dashDir[0] * k; this.vz = this.dashDir[1] * k;
      this.jump(this.rush ? MV.RUSH_JUMP : MV.JUMP * 0.92); return;
    }
    if (!this.onGround && this.tryWallRun(mv)) return;
    if (this.stateT >= (this.backstep ? MV.BACKSTEP_T : MV.DASH_T)) {
      this.state = 'free';
      // momentum is sacred: a dash never leaves you slower than it found you
      const k = this.backstep ? 2 : Math.max(MV.DASH_KEEP, this.preDashSpeed); this.vx = this.dashDir[0] * k; this.vz = this.dashDir[1] * k;
      // a dash on the ground opens straight into the sprint it latched
      if (!this.backstep && this.onGround && this.sprint) { const s = Math.max(k, this.gaitSpeed()); this.vx = this.dashDir[0] * s; this.vz = this.dashDir[1] * s; }
      // (Vee's dashes chained on the ground: the chain's speed kept, half of what is left to the dash's own each dash (16 m/s out of the
      // second, 19 out of the third); held on, the gait bleeds it back down; let go, her brake sheds it. One dash: as above)
      if (this.dashChain > 0 && !this.backstep && this.onGround && this.hero === 'vee' && VeeMove.on(this)) {
        const s0 = Math.hypot(this.vx, this.vz), s = lerp(s0, Math.max(s0, MV.DASH), 1 - 0.5 ** this.dashChain); this.vx = this.dashDir[0] * s; this.vz = this.dashDir[1] * s; }
    }
  },
  // Iansan's charged sprint. The sprint is latched (see moveInput); holding SHIFT
  // while sprinting coils it without slowing you. Let go: a burst sized by the
  // coil. Held past full, the coil burns Weight, and each one raises the sprint
  // itself by RUSH_GAIN. That raise lasts exactly as long as the momentum: stop,
  // hit a wall, get slowed by anything, and it's gone.
  stopSprint() { if (this.rushBonus > 0 || this.broke) Sound.rushLost(); this.bonusLostT = 0; this.broke = false; this.sprint = false; this.rush = false; this.rushBonus = 0; this.coilT = -1; this.rushCharge = 0; this.lostT = 0; },
  updateRush(dt, mv) {
    const moving = Math.hypot(mv[0], mv[1]) > 0.3, sp = Math.hypot(this.vx, this.vz);
    Sound.rushHum(this.coilT >= MV.RUSH_TAP ? this.rushCharge : 0, this.rushBonus);
    if (this.sprint) {
      // the momentum check: every state that keeps your speed keeps the sprint
      this.gapT = moving ? 0 : (this.gapT || 0) + dt; this.skidHold = Math.max(0, (this.skidHold || 0) - dt); // (both TIGHT's)
      const stopped = this.guarding || this.state === 'hurt' || this.state === 'dead' || (this.onGround && this.state === 'free' && !moving && !(this.gapT < TIGHT.GAP && this.tightRush()));
      const exempt = ['dash', 'launch', 'mantle', 'grapple'].includes(this.state);
      this.lostT = !exempt && !this.skidHold && sp < MV.RUN * MV.MOMENTUM_LOST ? this.lostT + dt : 0;
      if (stopped || this.lostT > MV.MOMENTUM_GRACE) this.stopSprint();
      // the Weight's raise breaks sooner: slowed below 80% of it (a wall, a scrape, a long slide) and it's spent
      else if (this.rushBonus > 0) {
        this.bonusLostT = !exempt && this.state !== 'slide' && sp < (MV.SPRINT + this.rushBonus) * MV.MOMENTUM_LOST ? (this.bonusLostT || 0) + dt : 0;
        if (this.bonusLostT > MV.MOMENTUM_GRACE) { this.rushBonus = 0; this.bonusLostT = 0; Sound.rushLost(); }
      }
    }
    this.rush = this.sprint && (this.broke || this.rushBonus > 0 || sp > MV.SPRINT + 1); // once through the barrier, the rush holds until the momentum breaks
    if (this.coilT < 0) return;
    if (!this.sprint || this.state !== 'free' || !this.onGround) { this.coilT = -1; this.rushCharge = 0; return; } // the coil needs the sprint under it
    if (Input.held('dash')) {
      const was = this.coilT;
      this.coilT += dt;
      const minT = MV.RUSH_TAP;
      if (this.coilT < minT) return;
      if (was < minT && this.hero === 'vee') VeeMove.cue(this, 'rcharge', 'start', VeeMove.rushCtx(this)); // (Vee's sprint charge, cue sheet: the beats on its own sound's, veemove.js SHEETS.rcharge)
      if (VeeMove.overCharging(this)) this.coilSpeed0 = Math.max(this.coilSpeed0 || 0, sp);
      if (this.rushCharge < 1) {
        this.rushCharge = Math.min(1, this.rushCharge + dt * Combat.chargeRate() / MV.RUSH_CHARGE);
        if (this.rushCharge >= 1) { Sound.say('rushLevel', { L: 1 }); if (this.hero === 'vee') VeeMove.cue(this, 'rcharge', 'full', VeeMove.rushCtx(this)); }
      } else if (Combat.debt > 0) { // past full: pour Weight into the sprint, as much as you hold (no ceiling since 2026-10-05: the user, "we are removing charge caps on things like sprint and jump")
        this.rushBurnT += dt * Combat.chargeRate();
        if (this.rushBurnT >= MV.RUSH_BURN_T) {
          this.rushBurnT = 0; Combat.debt--; this.rushBonus += MV.RUSH_GAIN;
          Sound.rushBurn(this.rushBonus); if (this.hero === 'vee') VeeMove.cue(this, 'rcharge', 'burn', VeeMove.rushCtx(this)); if (Settings.get('motionFx') > 0 && this.hero !== 'vee') FX.ring(this.x, this.y + 0.05, this.z, 1.6, 0.3, { color: COL.gold, life: 0.25, thick: 0.06, ground: true, ease: 'inCubic' });
          if (Math.round(this.rushBonus / MV.RUSH_GAIN) % 5 === 0) { Sound.say('rushLevel', { L: 2 }); FX.ring(this.x, this.y + 1, this.z, 0.2, 1.4, { color: COL.gold, life: 0.3, thick: 0.08 }); } // every fifth: a bigger beat
        }
      }
      this.chargeCrackle(dt);
      return;
    }
    // let go
    const tap = this.coilT < MV.RUSH_TAP, c = this.rushCharge;
    this.coilT = -1; this.rushCharge = 0; this.rushBurnT = 0;
    if (tap) { if (this.dashCD <= 0) this.startDash(mv); } // a tap while sprinting is still the dash (and the dodge)
    else this.launchRush(mv, c);
  },
  launchRush(mv, charge) {
    if (globalThis.VEE_WALK_V2 && VeeMove.on(this)) VeeMove.st(this).rushRelease = { load: charge };
    let dx = mv[0], dz = mv[1];
    if (Math.hypot(dx, dz) < 0.2) { const f = Cam.forward(_v1); dx = f.x; dz = f.z; if (Math.hypot(dx, dz) < 0.01) { dx = Math.sin(this.yaw); dz = Math.cos(this.yaw); } }
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    this.rush = true; this.broke = true;
    // the burst sits on top of the raised sprint and bleeds back down to it (Vee's: on the speed she skidded in with, the brake never costing
    // her the launch)
    const vee = this.hero === 'vee';
    const sp = vee ? Math.max(this.coilSpeed0 || 0, this.gaitSpeed()) + MV.RUSH_BURST * (0.35 + 0.65 * charge) : Math.max(Math.hypot(this.vx, this.vz), this.gaitSpeed() + MV.RUSH_BURST * (0.25 + 0.75 * charge));
    this.coilSpeed0 = 0;
    this.vx = dx * sp; this.vz = dz * sp; this.yaw = Math.atan2(dx, dz);
    this.state = 'launch'; this.stateT = 0;
    const big = (0.5 + 0.5 * charge) * (1 + this.rushBonus * 0.08);
    this.breakBarrier(dx, dz, charge, big);
    if (!vee) FX.ring(this.x, this.y + 0.04, this.z, 0.3, 2.6 * big, { color: '#ffffff', life: 0.3, thick: 0.06, ground: true }); // (not Vee's: a ground ring is a wall of the floor's dust, a fog the chase camera rides in; her break marks the roof with VeeMove.burst's cracks)
    const veeV2 = globalThis.VEE_WALK_V2 && VeeMove.on(this); // (Vee: VeeMove.burst, below, throws the break's grit: one cloud, not two)
    if (!veeV2) FX.dust(this.x, this.y, this.z, 12, { dir: [-dx, -dz], speed: 5 * big, size: [0.25, 0.6] });

    if (!vee) FX.burst(this.x, this.y + 0.2, this.z, 16, { dir: [-dx, 0.4, -dz], spread: 1, speed: [3, 9], colors: ['#ffffff', '#cfefff'], life: [0.1, 0.3] });
    Cam.kickDir(-dx, 0, -dz, 1.2); Cam.addTrauma(0.15 + 0.2 * charge);
    Sound.rushLaunch(this.rushBonus);
    // (Beat 3: her launch's first drive, out of the blocks or out of a sprint's coil alike; VeeMove.load no longer fires its own)
    if (veeV2) VeeMove.burst(this, VeeMove.st(this), charge);
  },
  stateLaunch(dt) { // the step itself: a beat of full commitment
    this.gravity(dt); this.move(dt);
    if (this.hero !== 'vee' && Math.floor(this.stateT / 0.03) !== Math.floor((this.stateT - dt) / 0.03)) FX.ghost(this, '#cfefff', 0.25, 0.2); // (Vee leaves one, VeeMove.burst)
    if (this.stateT > 0.14) this.state = 'free';
  },

  // ── slide (Apex): keeps momentum, and slopes feed it ───────────────────────
  canSlideFrom() {
    const s = this.state, at = this.attack;
    if (s === 'free' || s === 'dash' || s === 'iaiCharge' || s === 'launch') return true;
    if (s === 'heroLand') return this.stateT > 0.06;
    if (s === 'iai') return this.stateT > 0.36;
    if (s === 'attack' && at && at.def) return at.t < (at.def.swing ?? at.def.active[0] - 0.03) || at.t > at.def.active[1]; // never inside the frames that cut (from the swing on: player.js)
    return false;
  },
  startSlide(mv) {
    let sp = Math.hypot(this.vx, this.vz), dx, dz;
    if (sp > 1) { dx = this.vx / sp; dz = this.vz / sp; }
    else if (Math.hypot(mv[0], mv[1]) > 0.2) { const L = Math.hypot(mv[0], mv[1]); dx = mv[0] / L; dz = mv[1] / L; }
    else { dx = Math.sin(this.yaw); dz = Math.cos(this.yaw); }
    // Apex's slide boost: +5.25 m/s but never past 14 from the boost itself, once every two seconds
    if (this.slideCD <= 0) { sp = Math.max(sp, Math.min(sp + MV.SLIDE_BOOST, MV.SLIDE_CAP)); this.slideCD = MV.SLIDE_BOOST_CD; }
    this.state = 'slide'; this.stateT = 0; this.attack = null; this.combo = 0;
    this.vx = dx * sp; this.vz = dz * sp; this.yaw = Math.atan2(dx, dz);
    this.anim.setProc(PROC_SLIDE, 0.14); // (60 ms dropped the hips 50 cm and threw the legs out in four frames; the body goes down into it now, 2026-11-26)
    FX.dust(this.x, this.y, this.z, 6, { dir: [-dx, -dz], speed: 3 }); Sound.slideStart();
    this.squash(0.84); { const r = Cam.right(_v1), lat = this.vx * r.x + this.vz * r.z; if (Math.abs(lat) > 1) Cam.tilt(-0.02 * Math.sign(lat)); }
    FX.burst(this.x, this.y + 0.05, this.z, 10, { dir: [-dx, 0.3, -dz], spread: 0.6, speed: [3, 7], colors: [COL.gold, '#fff3c8'], life: [0.15, 0.35] });
  },
  stateSlide(dt, mv) {
    { const s0 = Math.hypot(this.vx, this.vz); if (s0 > 4 && chance(dt * 18)) FX.chips(this.x, this.y, this.z, { dir: [-this.vx / s0, 0.5, -this.vz / s0], n: 1, speed: [2, 5], size: [0.02, 0.05], streak: 0.8 }); } // grit off the heel as it slides
    // gravity along the slope: downhill it feeds the slide, uphill it drains it
    const g = World.slopeAt(this.x, this.z, this.y), gl = Math.hypot(g[0], g[1]);
    if (gl > 0.01) { const a = MV.GRAV * gl / Math.sqrt(1 + gl * gl) * MV.SLIDE_GRAV; this.vx -= g[0] / gl * a * dt; this.vz -= g[1] / gl * a * dt; }
    let s = Math.hypot(this.vx, this.vz);
    const downhill = gl > 0.05 && (this.vx * g[0] + this.vz * g[1]) < 0;
    // Source-style friction: proportional to speed, so a fast slide sheds fast and then tails off
    let drag = Math.max(s, MV.SLIDE_STOP) * MV.SLIDE_FRIC * (downhill ? 0.25 : 1);
    // Apex steering: very slight, and it costs speed; pushing against the slide costs a lot
    if (Math.hypot(mv[0], mv[1]) > 0.3 && s > 1) {
      const cur = Math.atan2(this.vx, this.vz), off = wrapAngle(Math.atan2(mv[0], mv[1]) - cur);
      const a = cur + clamp(off, -MV.SLIDE_STEER * dt, MV.SLIDE_STEER * dt);
      this.vx = Math.sin(a) * s; this.vz = Math.cos(a) * s; this.yaw = a;
      drag += Math.abs(off) > 2 ? 8 : Math.abs(off) * 1.5;
    }
    const ns = Math.max(0, s - drag * dt);
    if (s > 0) { this.vx *= ns / s; this.vz *= ns / s; s = ns; }
    this.gravity(dt); this.move(dt);
    if (chance(dt * (50 + s * 3))) { const b = toBackPoint(this); FX.spark(b[0], this.y + 0.05, b[1], rand(-2, 2), rand(1, 3), rand(-2, 2), { color: COL.gold, life: 0.25 }); }
    if (chance(dt * 25)) FX.dust(this.x, this.y, this.z, 1, { speed: 1.5, size: [0.15, 0.3] });
    // a hot scrape line drawn on the roof behind the heel, and water sprayed off it
    { const f = this.J.ftR; if (this.scrapePt && s > 3) FX.slashLine(this.scrapePt[0], this.y + 0.03, this.scrapePt[1], f.x, this.y + 0.03, f.z, { color: '#ffb35a', width: 0.025, life: 0.3 }); this.scrapePt = [f.x, f.z]; }
    if (chance(dt * (10 + s * 2))) this.splash(this.x, this.y, this.z, 2, 0.8 + s * 0.05);
    // slide-jump: the long jump keeps (and adds to) everything the slide had
    if (Input.peek('jump', 0.12)) {
      Input.take('jump'); this.endSlide();
      const L = s || 1, k = Math.max(s * 1.05, 9); this.vx = this.vx / L * k; this.vz = this.vz / L * k;
      this.jump(this.takeJumpCharge(MV.SLIDE_JUMP)); Sound.say('slideJump'); if (this.def.slideJump) this.def.slideJump(this, s); // (the heavy: out of a fast slide, a launch)
      return;
    }
    // off an edge: the momentum goes with you, and you're still crouched, so you land sliding
    if (!this.onGround) { this.endSlide(); this.slideArmed = true; return; }
    const low = World.solidAt(this.x, this.y + 1.4, this.z) || World.solidAt(this.x + this.vx * 0.08, this.y + 1.4, this.z + this.vz * 0.08);
    // under something: keep going, unless it can't (blocked under a low slab: a smashed structure's rubble kept her in the slide for ever, pushed at
    // 4.5 m/s into it; found 2026-10-09 through the motion pass's blade-drag sound: "every like 10 seconds or so an extremely loud screeching sound")
    if (low) { const moved = Math.hypot(this.x - (this.slideLastX ?? this.x), this.z - (this.slideLastZ ?? this.z)); this.slideLastX = this.x; this.slideLastZ = this.z; this.slideStuckT = moved < 0.6 * dt ? (this.slideStuckT || 0) + dt : 0; if (this.slideStuckT > 0.3) { this.slideStuckT = 0; this.endSlide(); return; } if (s < 4.5) { const L = s || 1; this.vx = this.vx / L * 4.5; this.vz = this.vz / L * 4.5; } return; }
    this.slideStuckT = 0; this.slideLastX = this.x; this.slideLastZ = this.z;
    if (s < MV.SLIDE_END && !downhill) this.endSlide(); // no timer: it ends when the speed does
  },
  endSlide(stand) { this.state = 'free'; this.scrapePt = null; if (stand) FX.dust(this.x, this.y, this.z, 3, { speed: 1 }); },

  // ── the grapple (Pathfinder) ───────────────────────────────────────────────
  // Hold to aim: a dot at the centre of the screen, blue when it can bite.
  // Aim straight at something and it pulls you in; aim beside it and you swing.
  // The rope lets go once you swing past the anchor, and you keep every bit of
  // speed. Jump as the hook bites and you arc instead of being dragged.
  // Actors can be hooked too (GDD 1.9): a light enemy is yanked to you; a heavy one (a brute, the duelist,
  // a boss) pulls YOU to it; and your partner is an anchor, so you can always get back to each other.
  updateAim() {
    const cam = R.camera, o = cam.position;
    cam.getWorldDirection(_v3);
    const hit = World.raycast(o.x, o.y, o.z, _v3.x, _v3.y, _v3.z, 90);
    let ok = false;
    if (hit && hit.box && Math.abs(hit.ny) < 0.5 && hit.box.y1 - hit.y < 3.5 && hit.box.y1 > this.y + 0.5) { // near a wall's top: take the lip, you'll be pulled up and over
      hit.y = hit.box.y1 + 0.15; hit.x -= hit.nx * 0.35; hit.z -= hit.nz * 0.35; hit.ledge = [-hit.nx, -hit.nz]; // (the way onto the roof)
    }
    if (hit) { const d = Math.hypot(hit.x - this.x, hit.y - (this.y + 1.3), hit.z - this.z); ok = d <= MV.GRAPPLE_RANGE && d > 1.5 && this.grappleCharge > 0; hit.dist = d; }
    // the actor nearest the aim line, if it's in front of whatever the line hits first (a little forgiving) and past her along it: the line
    // starts at the camera, behind her, and a body between the two took the hook (the co-op first hour, 2026-11-02: Clyde 2 m behind Vee at
    // the 18:00 bridge, her hook bit him every time and she never left the street)
    const tWall = hit ? Math.hypot(hit.x - o.x, hit.y - o.y, hit.z - o.z) : 1e9, cands = Enemies.list.filter((e) => e.alive && e.state !== 'spawn');
    const tMe = (this.x - o.x) * _v3.x + (this.y + 1.3 - o.y) * _v3.y + (this.z - o.z) * _v3.z;
    if (typeof Partner !== 'undefined' && Partner.here && Partner.net && Partner.net.v !== 0) cands.push(Partner);
    let best = null, bd = 1e9;
    for (const e of cands) {
      const c = e === Partner ? [Partner.x, Partner.y + 1.1, Partner.z] : e.center, rx = c[0] - o.x, ry = c[1] - o.y, rz = c[2] - o.z;
      const t = rx * _v3.x + ry * _v3.y + rz * _v3.z; if (t < 1 || t <= tMe || t > tWall + 0.5) continue;
      const miss = Math.hypot(rx - _v3.x * t, ry - _v3.y * t, rz - _v3.z * t), d = Math.hypot(c[0] - this.x, c[1] - (this.y + 1.3), c[2] - this.z);
      if (miss < (e.r || 0.4) + 0.55 && d <= MV.GRAPPLE_RANGE && d > 1.8 && miss + t * 0.01 < bd) { bd = miss + t * 0.01; best = { x: c[0], y: c[1], z: c[2], dist: d, actor: e }; }
    }
    if (best) { this.aim = Object.assign(best, { ok: this.grappleCharge > 0 }); return; }
    this.aim = hit ? Object.assign(hit, { ok }) : null;
  },
  // One-tap grapple (a touch assist): what's under the middle of the screen if it can bite; otherwise a
  // look round ahead, high first, for something to hook (a lip over a wall is best).
  autoGrapple() {
    if (this.def.hook) return this.def.hook(this); // (the heavy: his meathook finds its own)
    if (this.hook || this.state === 'grapple' || ['dead', 'release', 'gather'].includes(this.state)) return;
    if (this.grappleCharge <= 0) { this.aim = null; return this.fireHook(); } // the dry throw says why
    this.updateAim();
    if (this.aim && this.aim.ok && (this.aim.actor || this.aim.ledge || Math.abs(this.aim.ny) < 0.5)) return this.fireHook(); // an enemy, your partner, a wall (the floor ahead is no use)
    const f = Cam.forward(_v1), base = Math.atan2(f.x, f.z);
    let best = null;
    for (const pitch of [0.85, 0.6, 0.38, 0.18]) for (const dy of [0, -0.3, 0.3, -0.6, 0.6]) {
      const yaw = base + dy, dx = Math.sin(yaw) * Math.cos(pitch), dz = Math.cos(yaw) * Math.cos(pitch), hy = Math.sin(pitch);
      const hit = World.raycast(this.x, this.y + 1.6, this.z, dx, hy, dz, MV.GRAPPLE_RANGE);
      if (!hit || hit.d < 4) continue;
      if (hit.box && Math.abs(hit.ny) < 0.5 && hit.box.y1 - hit.y < 3.5 && hit.box.y1 > this.y + 0.5) { hit.y = hit.box.y1 + 0.15; hit.x -= hit.nx * 0.35; hit.z -= hit.nz * 0.35; hit.ledge = [-hit.nx, -hit.nz]; }
      const score = (hit.ledge ? 10 : 0) + hit.y - this.y - Math.abs(dy) * 3;
      if (!best || score > best.score) best = { ...hit, score };
    }
    if (!best) { this.aim = null; return this.fireHook(); } // nothing to bite: it flies out and comes back
    best.dist = Math.hypot(best.x - this.x, best.y - (this.y + 1.3), best.z - this.z); best.ok = best.dist <= MV.GRAPPLE_RANGE;
    this.aim = best; this.fireHook();
  },
  // ── the swing (on a phone, the user, 2026-10-13: "its supposed to auto aim me to the ideal point always to get me a full spiderman swing";
  // RESEARCH "The web swing"): Insomniac's split, the anchor is the game's and the release is yours. Hold Hook: the best point on a rooftop's
  // edge ahead and above is picked (where you're heading, a little to the side so the arc clears the wall, high enough for a real pendulum,
  // low enough to swing under), the rope keeps its length (no reel), gravity carries you through the bottom, and you fly on with every bit of
  // speed when you let go. Held through the arc's forward end, it lets go and bites the next one by itself: rooftops in a chain. No charges:
  // the hold is the cost. The desktop's Pathfinder hook (X) is untouched (approved: "soo good, it's beautiful") ──
  swingAnchor() {
    const st = Input.stick(), mv = Math.hypot(st[0], st[1]) > 0.3 ? this.worldMove(st) : null, sp = Math.hypot(this.vx, this.vz);
    let hx0, hz0; if (mv) { hx0 = mv[0]; hz0 = mv[1]; } else if (sp > 3) { hx0 = this.vx; hz0 = this.vz; } else { const f = Cam.forward(_v1); hx0 = f.x; hz0 = f.z; }
    { const L = Math.hypot(hx0, hz0) || 1; hx0 /= L; hz0 /= L; }
    const py = this.y + 1.2, side = this.swingSide || 1, pad = 0.8; let best = null;
    // the line you'll swing along must pass the building, not run into it (a pendulum goes under its anchor): so the heading, and a little
    // either side of it, each tried; the one that bends you least wins (the auto-aim is in the line, not only the point)
    const clear = (hx, hz, len, b) => { let t0 = 0, t1 = len; for (const [o, d, lo, hi] of [[this.x, hx, b.x0 - pad, b.x1 + pad], [this.z, hz, b.z0 - pad, b.z1 + pad]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return true; continue; } let a = (lo - o) / d, c = (hi - o) / d; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return true; } return false; };
    const boxes = [], stamp = (this.swingStamp = (this.swingStamp || 0) + 1); // the town has ten thousand boxes: only those within reach (World's 8 m bands of z)
    for (let c = Math.floor((this.z - 26) / 8); c <= Math.floor((this.z + 26) / 8); c++) for (const b of World.near(c * 8 + 4)) if (b._sw !== stamp) { b._sw = stamp; if (!b.off && b.y1 >= py + 4 && b.y1 <= py + 26 && Math.abs((b.x0 + b.x1) / 2 - this.x) < 30) boxes.push(b); } // (high enough, and not a cliff of a wall to swing under)
    for (const turn of [0, -0.26, 0.26, -0.52, 0.52]) {
      const cs = Math.cos(turn), sn = Math.sin(turn), hx = hx0 * cs - hz0 * sn, hz = hx0 * sn + hz0 * cs;
      for (const b of boxes) {
        const ahead = ((b.x0 + b.x1) / 2 - this.x) * hx + ((b.z0 + b.z1) / 2 - this.z) * hz; if (ahead < 2) continue;
        const t = clamp(ahead, 4, 20), ex = clamp(this.x + hx * t, b.x0, b.x1), ez = clamp(this.z + hz * t, b.z0, b.z1); // its top edge nearest your line
        if (!clear(hx, hz, t * 2 + 4, b)) continue;
        const dx = ex - this.x, dz = ez - this.z, h = Math.hypot(dx, dz), dy = b.y1 - py; if (h < 3 || h > 24) continue;
        const latS = dx * -hz + dz * hx, lat = Math.abs(latS), L = Math.hypot(h, dy), tilt = Math.atan2(h, dy);
        if (L < 7 || L > 30 || tilt < 0.25 || tilt > 1.3 || lat > 9) continue;
        const score = ((dx * hx + dz * hz) / h) * 2 - Math.abs(h - 11) * 0.1 - Math.abs(dy - 11) * 0.08 - Math.abs(lat - 2.5) * 0.3 - Math.abs(turn) * 2.5 + (Math.sign(latS) === side ? 0.3 : 0);
        if (!best || score > best.score) best = { x: ex, y: b.y1 + 0.1, z: ez, score, b, hx, hz, along: dx * hx + dz * hz };
      }
    }
    if (!best) return null;
    const J = this.J, ox = J ? J.haL.x : this.x, oy = J ? J.haL.y : py, oz = J ? J.haL.z : this.z, rx = best.x - ox, ry = best.y - oy, rz = best.z - oz, rl = Math.hypot(rx, ry, rz);
    const hit = World.raycast(ox, oy, oz, rx / rl, ry / rl, rz / rl, rl + 1); if (hit && hit.d < rl - (hit.box === best.b ? 2.5 : 1.2)) return null; // something in the way (its own wall, just under the lip, is fine)
    best.dist = rl; best.ok = true; best.swing = true; best.side = Math.sign((best.x - this.x) * -best.hz + (best.z - this.z) * best.hx); return best;
  },
  swingStart() {
    if (this.def.hook) return this.def.hook(this); // (Clyde: his meathook finds its own)
    this.swingHeld = true;
    if (this.hook || this.state === 'grapple' || ['dead', 'release', 'gather', 'strain', 'iai', 'mantle'].includes(this.state)) return;
    const a = this.swingAnchor(); if (!a) return this.autoGrapple(); // no rooftop to swing from: the hook as ever (a wall's lip, or it comes back)
    this.aim = a; this.fireHook();
  },
  // held and off the rope (a wall run, a jump, back on the roof): the next rooftop, as Spider-Man keeps swinging while the trigger's held
  updateSwingHold(dt) {
    if (!this.swingHeld || this.hook || this.state === 'grapple' || this.def.hook) return;
    if ((this.swingWait = (this.swingWait || 0) - dt) > 0 || ['dead', 'release', 'gather', 'strain', 'iai', 'mantle', 'hurt', 'climb'].includes(this.state)) return;
    this.swingWait = 0.2; const a = this.swingAnchor(); if (a) { this.aim = a; this.fireHook(); }
  },
  swingEnd() { this.swingHeld = false; if (this.state === 'grapple' && this.grapple && this.grapple.swing && this.stateT > 0.05) this.releaseSwing(true); },
  stateSwing(dt, mv) {
    const g = this.grapple, m = Math.hypot(mv[0], mv[1]);
    this.vy -= MV.GRAV * 1.1 * dt; // a full pendulum: gravity does the work
    if (m > 0.2) { this.vx += mv[0] / m * 9 * dt; this.vz += mv[1] / m * 9 * dt; } // you steer it
    let dx = this.x - g.x, dy = this.y + 1.2 - g.y, dz = this.z - g.z, d = Math.hypot(dx, dy, dz) || 1e-4; dx /= d; dy /= d; dz /= d;
    const sp = Math.hypot(this.vx, this.vy, this.vz), down = dy < -0.2 && this.vy < 0;
    if (down && sp > 1 && sp < 30) { const k = 7 * dt / sp; this.vx += this.vx * k; this.vz += this.vz * k; } // the pump: every drop through the bottom adds a little, as a swing does, up to Spider-Man's ~30 m/s
    const gnd = World.groundAt(this.x, this.z, this.y + 1), clear = this.y - gnd; if (clear < 1.6 && this.vy < 0) g.L = Math.max(4, g.L - 14 * dt); // the street comes up: the rope shortens
    if (d > g.L + 0.3) { this.vx -= dx * 70 * dt; this.vy -= dy * 70 * dt; this.vz -= dz * 70 * dt; g.reel = true; } else g.reel = false; // still longer than its rope: hauled up to it (the bite from a roof)
    this.move(dt); if (this.state !== 'grapple') return;
    dx = this.x - g.x; dy = this.y + 1.2 - g.y; dz = this.z - g.z; d = Math.hypot(dx, dy, dz) || 1e-4;
    if (d > g.L && !g.reel) { const k = g.L / d; this.x = g.x + dx * k; this.z = g.z + dz * k; this.y = g.y + dy * k - 1.2; dx /= d; dy /= d; dz /= d; const vr = this.vx * dx + this.vy * dy + this.vz * dz; if (vr > 0) { this.vx -= dx * vr; this.vy -= dy * vr; this.vz -= dz * vr; } } // the rope at its length takes away what pulls off it
    Sound.grappleReel(Math.min(1, sp / 40) * 0.6);
    if (sp > 14 && (g.ghostT -= dt) <= 0) { g.ghostT = 0.05; FX.ghost(this, '#8ff4ff', 0.24, 0.16); }
    // through the forward end of the arc (past the anchor and rising slower): held, the next rooftop; let go of, you fly
    const ahead = (this.x - g.x) * g.hx + (this.z - g.z) * g.hz, ended = this.stateT > 0.35 && ahead > g.L * 0.35 && this.vy < 4;
    if (ended) { this.releaseSwing(false); if (this.swingHeld) { this.swingSide = -(g.side || this.swingSide || 1); const a = this.swingAnchor(); if (a) { this.aim = a; this.fireHook(); } } return; }
    if ((this.onGround && !g.reel && this.stateT > 0.3) || this.stateT > 4) return this.releaseSwing(false);
    g.stall = sp < 3 && this.stateT > 0.3 ? (g.stall || 0) + dt : 0; if (g.stall > 0.25) return this.releaseSwing(false); // stuck on a wall: let go
  },
  releaseSwing(byHand) { // you let go: every bit of speed goes with you; rising when you let go, a little lift (Spider-Man's release at the top)
    const g = this.grapple; this.grapple = null; this.relAt = this.time; if (this.state === 'grapple') this.state = 'free';
    Sound.grappleReel(0); this.jumpCut = true; const sp = Math.hypot(this.vx, this.vy, this.vz);
    if (byHand && this.vy > 0) { this.vy += 2.5; this.vx *= 1.06; this.vz *= 1.06; }
    if (sp > 14) { FX.ring(this.x, this.y + 1, this.z, 0.2, 1.4, { color: '#dff8ff', life: 0.22, thick: 0.05 }); Cam.punchZoom(0.03); }
    Sound.grappleRelease(Math.min(1, sp / 30));
  },
  grappleHeavy(e) { return e === Partner || e.type === 'brute' || isBoss(e); }, // a flyer is light: it's pulled out of the air
  // Pathfinder's hook (the user, 2026-09-26: "I wish the grapple shot like path finder, and if it failed then
  // it simply returned"): a press always throws it. Something to bite, it bites; otherwise it flies out along
  // your aim and reels back (a miss costs no charge). Out of charges, it coughs out a few metres and drops back.
  fireHook() {
    const a = this.aim; this.aim = null;
    if (this.hook || ['dead', 'release', 'gather'].includes(this.state)) return; // one line out at a time
    if (!a || !a.ok) return this.missHook(a);
    if (!a.swing) this.grappleCharge = Math.max(0, this.grappleCharge - 1); // (a swing costs none: the hold is its cost)
    const J = this.J;
    this.hook = { x0: J.haL.x, y0: J.haL.y, z0: J.haL.z, tx: a.x, ty: a.y, tz: a.z, t: 0, T: a.dist / MV.HOOK_SPEED, actor: a.actor || null, ledge: a.ledge || null, swing: !!a.swing, hx: a.hx, hz: a.hz, along: a.along, side: a.side };
    Sound.grappleFire(a.dist / MV.HOOK_SPEED);
    FX.burst(J.haL.x, J.haL.y, J.haL.z, 6, { dir: norm3(a.x - J.haL.x, a.y - J.haL.y, a.z - J.haL.z), spread: 0.4, speed: [4, 10], colors: ['#ffffff', '#8ff4ff'], life: [0.05, 0.15] }); // the launcher's puff
  },
  missHook(a) {
    const J = this.J, hx = J.haL.x, hy = J.haL.y, hz = J.haL.z, dry = this.grappleCharge <= 0;
    let tx, ty, tz;
    if (a) { tx = a.x; ty = a.y; tz = a.z; } // what the crosshair is on, out of range (or too close)
    else { const cam = R.camera, o = cam.position; cam.getWorldDirection(_v3); tx = o.x + _v3.x * 60; ty = o.y + _v3.y * 60; tz = o.z + _v3.z * 60; } // open sky
    const L = Math.hypot(tx - hx, ty - hy, tz - hz) || 1, reach = Math.min(L, dry ? 3.5 : MV.GRAPPLE_RANGE);
    const bit = !dry && L <= MV.GRAPPLE_RANGE; // it reached something, just nothing it can hold
    tx = hx + (tx - hx) / L * reach; ty = hy + (ty - hy) / L * reach; tz = hz + (tz - hz) / L * reach;
    this.hook = { x0: hx, y0: hy, z0: hz, tx, ty, tz, t: 0, T: reach / (dry ? 40 : MV.HOOK_SPEED), miss: true, dry, bit, back: false };
    if (dry) { Sound.grappleDry(); FX.burst(hx, hy, hz, 4, { speed: [1, 3], colors: ['#8a8290'], life: [0.1, 0.2] }); }
    else { Sound.grappleFire(this.hook.T); FX.burst(hx, hy, hz, 6, { dir: norm3(tx - hx, ty - hy, tz - hz), spread: 0.4, speed: [4, 10], colors: ['#ffffff', '#8ff4ff'], life: [0.05, 0.15] }); }
  },
  retractHook(h) { // the line comes home: a miss, a target gone, or no way to take the pull right now
    h.miss = true; h.back = true; h.t = 0; h.T = Math.max(0.12, Math.hypot(h.tx - this.J.haL.x, h.ty - this.J.haL.y, h.tz - this.J.haL.z) / (h.dry ? 30 : MV.HOOK_SPEED * 0.8));
    this.hook = h;
    if (h.dry) return;
    Sound.grappleMiss();
    if (h.bit) { FX.burst(h.tx, h.ty, h.tz, 6, { speed: [2, 5], colors: ['#ffffff', '#8ff4ff'], life: [0.08, 0.18] }); FX.star(h.tx, h.ty, h.tz, 0.3, { color: '#cfefff', life: 0.12 }); } // a spark where it glanced off
  },
  updateHook(dt) {
    const h = this.hook; if (!h) return;
    h.t += dt;
    if (h.miss) { // out and back
      if (h.t < h.T) return;
      if (!h.back) this.retractHook(h); else { this.hook = null; if (!h.dry) Sound.grappleStow(); }
      return;
    }
    const e = h.actor;
    if (e) { // it follows a moving target
      if (e === Partner ? !Partner.here : !e.alive) { this.grappleCharge = Math.min(MV.GRAPPLE_CHARGES, this.grappleCharge + 1); this.retractHook(h); return; } // gone: the charge comes back
      const c = e === Partner ? [Partner.x, Partner.y + 1.1, Partner.z] : e.center; h.tx = c[0]; h.ty = c[1]; h.tz = c[2];
    }
    if (h.t < h.T) return;
    if (['strain', 'hurt', 'iai', 'mantle'].includes(this.state)) { this.grappleCharge = Math.min(MV.GRAPPLE_CHARGES, this.grappleCharge + 1); this.retractHook(h); return; } // can't take the pull now: it comes back, and so does the charge
    this.hook = null;
    if (e && !this.grappleHeavy(e)) this.yank(e); else this.attachGrapple(h);
  },
  yank(e) { // a light enemy: it comes to you, helpless, and lands in front of your blade
    const f = [Math.sin(this.yaw), Math.cos(this.yaw)], to = [this.x + f[0] * 1.6, this.z + f[1] * 1.6];
    e.takeHit({ dmg: 0, dir: [to[0] - e.x, to[1] - e.z], power: 1, kind: 'yank', to });
    Sound.yank({ pan: e.pan }); Time.freeze(0.05); Cam.addTrauma(0.15);
    const c = e.center; FX.impactLines(c[0], c[1], c[2], { n: 8, len: [0.3, 0.9], life: 0.12, r0: 0.1, color: '#cfefff' });
    FX.word('YANKED', c[0], c[1] + 1.2, c[2], 'YANKED', { size: 15, color: '#cfefff', life: 0.7, pop: 1.3 });
    this.yankLine = { e, t: 0.3 };
  },
  attachGrapple(h) {
    if (['dead', 'release', 'gather', 'strain', 'hurt', 'iai', 'mantle'].includes(this.state)) return; // too late: it just lets go
    this.leaveMoveState();
    if (this.state === 'attack') this.attack = null;
    const d = Math.hypot(h.tx - this.x, h.ty - (this.y + 1.2), h.tz - this.z);
    this.grapple = { x: h.tx, y: h.ty, z: h.tz, L: d, arc: false, actor: h.actor || null, ledge: h.ledge, ghostT: 0 };
    if (h.swing) { // the swing: the rope at its length, the speed along it gone, the rest kept; from a standstill, a start forward
      const g = this.grapple, ux = (this.x - h.tx) / d, uy = (this.y + 1.2 - h.ty) / d, uz = (this.z - h.tz) / d, vr = this.vx * ux + this.vy * uy + this.vz * uz; this.vx -= ux * vr; this.vy -= uy * vr; this.vz -= uz * vr;
      g.swing = true; g.hx = h.hx; g.hz = h.hz; g.side = h.side; // (the line it picked: past the building)
      const qx = this.x + g.hx * (h.along || 0), qz = this.z + g.hz * (h.along || 0); g.L = Math.min(d, Math.max(5, h.ty - World.groundAt(qx, qz, h.ty) - 1.8)); // a rope whose arc clears the street under your line (from the roof, the bite hauls you up to it first)
      if (this.onGround) this.vy = Math.max(this.vy, 7);
      const along = this.vx * g.hx + this.vz * g.hz; if (along < 8) { this.vx += g.hx * (8 - along); this.vz += g.hz * (8 - along); }
      this.state = 'grapple'; this.stateT = 0; this.onGround = false; this.anim.setProc(procGrapple, 0.06); Sound.grappleAttach(); FX.star(h.tx, h.ty, h.tz, 0.5, { color: '#8ff4ff', life: 0.18 }); return;
    }
    Cam.punchZoom(-0.05); Cam.addTrauma(0.12);
    if (!h.actor) { FX.dust(h.tx, h.ty, h.tz, 8, { speed: 3 }); for (let i = 0; i < 8; i++) FX.shard(h.tx, h.ty, h.tz, rand(-3, 3), rand(0, 4), rand(-3, 3), { size: rand(0.03, 0.08), color: '#3a3040', life: 0.6 }); } // the hook bites stone
    if (this.onGround) this.vy = Math.max(this.vy, 4); // the bite lifts you off your feet
    this.state = 'grapple'; this.stateT = 0; this.onGround = false;
    if (Input.peek('jump', 0.18)) { Input.take('jump'); this.grappleArc(); }
    this.anim.setProc(procGrapple, 0.06);
    Sound.grappleAttach();
    { const L = Math.hypot(h.tx - this.x, h.ty - this.y, h.tz - this.z) || 1; Cam.kickDir((h.tx - this.x) / L, (h.ty - this.y) / L, (h.tz - this.z) / L, 0.6); Cam.punchZoom(-0.02); }
    FX.impactLines(h.tx, h.ty, h.tz, { n: 8, len: [0.3, 0.9], life: 0.12, r0: 0.1, color: '#cfefff' });
    FX.star(h.tx, h.ty, h.tz, 0.6, { color: '#8ff4ff', life: 0.2 });
    FX.burst(h.tx, h.ty, h.tz, 10, { speed: [2, 6], colors: ['#ffffff', '#8ff4ff'], life: [0.1, 0.25] });
  },
  grappleArc() { this.vy = Math.max(this.vy, 0) + MV.GRAPPLE_JUMP; this.grapple.arc = true; Sound.say('grappleArc'); this.gasPuff(0.8); FX.ring(this.x, this.y + 0.2, this.z, 0.1, 1, { color: '#8ff4ff', life: 0.2, thick: 0.08 }); },
  stateGrapple(dt, mv) {
    const g = this.grapple;
    if (g.swing) return this.stateSwing(dt, mv); // (the phone's swing: above)
    if (g.actor) { // a moving anchor: an enemy that pulls you in, or your partner
      const e = g.actor;
      if (e === Partner ? !Partner.here : !e.alive) return this.releaseGrapple(false);
      const c = e === Partner ? [Partner.x, Partner.y + 1.1, Partner.z] : e.center; g.x = c[0]; g.y = c[1]; g.z = c[2];
    }
    let dx = g.x - this.x, dy = g.y - (this.y + 1.2), dz = g.z - this.z;
    const d = Math.hypot(dx, dy, dz) || 1e-4; dx /= d; dy /= d; dz /= d;
    if (!g.arc && this.stateT < 0.18 && Input.peek('jump', 0.05)) { Input.take('jump'); this.grappleArc(); }
    // the pull, and the rope reeling in
    this.vx += dx * MV.GRAPPLE_PULL * dt; this.vy += dy * MV.GRAPPLE_PULL * dt; this.vz += dz * MV.GRAPPLE_PULL * dt;
    g.L = Math.max(1.4, Math.min(g.L, d) - MV.GRAPPLE_REEL * dt);
    const m = Math.hypot(mv[0], mv[1]); if (m > 0.2) { this.vx += mv[0] / m * 13 * dt; this.vz += mv[1] / m * 13 * dt; } // you steer the swing
    const sp = Math.hypot(this.vx, this.vy, this.vz);
    Sound.grappleReel(Math.min(1, sp / 32)); // the winch, winding faster with you
    if (sp > 15 && (g.ghostT -= dt) <= 0) { g.ghostT = 0.05; FX.ghost(this, '#8ff4ff', 0.28, 0.18); } // afterimages at speed
    if (sp > 12 && chance(dt * 40)) { const a = rand(0, TAU), r = 0.9; FX.spark(this.x + Math.cos(a) * r, this.y + 1 + rand(-0.8, 0.8), this.z + Math.sin(a) * r, -this.vx * 0.8, -this.vy * 0.8, -this.vz * 0.8, { color: '#dff8ff', life: 0.12, grav: 0, width: 0.015 }); } // air tearing past
    this.gravity(dt, 0.7);
    // a rope is a rope: at full length it takes away any speed pulling away from the anchor
    const vr = this.vx * dx + this.vy * dy + this.vz * dz;
    if (d >= g.L && vr < 0) { this.vx -= dx * vr; this.vy -= dy * vr; this.vz -= dz * vr; }
    this.move(dt);
    if (chance(dt * 30)) FX.spark(this.x, this.y + 1, this.z, -this.vx * 0.3, -this.vy * 0.3, -this.vz * 0.3, { color: '#8ff4ff', life: 0.15, grav: 0, width: 0.012 });
    // let go: swung past it (Pathfinder's snap past 90°), arrived, jumped off, or out of rope
    if (this.stateT > 0.15 && vr < 0 && d > 2 && d < g.L + 0.5) return this.releaseGrapple(false);
    if (d < (g.actor ? 2.3 : 2.1)) return this.releaseGrapple(true);
    // never hang on the line (the user: "the grapple doesn't let go on time ... my whole flow is killed"): stalled against a wall
    // or crawling for a beat, it lets go and keeps what speed there is
    g.stall = sp < 4 && this.stateT > 0.2 ? (g.stall || 0) + dt : 0;
    if (g.stall > 0.18 && !g.ledge) return this.releaseGrapple(d < 3.5);
    if (this.stateT > 1.6) return this.releaseGrapple(false);
    if (this.stateT > 0.2 && Input.peek('jump', 0.1)) { Input.take('jump'); this.releaseGrapple(false); this.vy = Math.max(this.vy, 6); this.flipT = 0.0001; Sound.say('grappleHop'); return; }
    if (this.onGround && Math.hypot(g.x - this.x, g.z - this.z) < 2 && g.y - this.y < 2.5) this.releaseGrapple(false); // (an anchor high above: keep hauling you up the wall)
  },
  updateLedgePop(dt) { // after a ledge grapple: once you're above the lip, onto the roof you go
    const L = this.ledgePop; if (!L) return;
    L.t -= dt;
    const past = (this.x - L.lx) * L.dx + (this.z - L.lz) * L.dz; // how far onto the roof
    if (this.y > L.y - 0.35) { if (past < 0.45) { this.vx = L.dx * 4.5; this.vz = L.dz * 4.5; } else { this.vx *= 0.2; this.vz *= 0.2; this.ledgePop = null; return; } } // just past the lip: stop, and land there
    if (L.t <= 0 || (this.onGround && this.y > L.y - 0.5)) this.ledgePop = null;
  },
  releaseGrapple(arrived) {
    const g = this.grapple; this.grapple = null; this.relAt = this.time;
    if (this.state === 'grapple') this.state = 'free';
    Sound.grappleReel(0); this.jumpCut = true; // the rope's momentum is never cut short by the jump button
    const sp = Math.hypot(this.vx, this.vy, this.vz);
    if (arrived) this.vy = Math.max(this.vy, 4);
    if (arrived && g && g.ledge) { // up and over the lip: exactly high enough to clear it, and a nudge onto the roof
      this.vy = Math.max(this.vy, Math.sqrt(2 * MV.GRAV * Math.max(0.5, g.y - this.y + 0.6)));
      this.ledgePop = { t: 1, dx: g.ledge[0], dz: g.ledge[1], y: g.y, lx: g.x, lz: g.z };
      FX.dust(this.x, this.y, this.z, 6, { speed: 3 }); Sound.say('grappleLand');
    }
    if (!arrived && sp > 14) { // flung: the rope snaps and you fly on
      FX.ring(this.x, this.y + 1, this.z, 0.2, 1.4, { color: '#dff8ff', life: 0.22, thick: 0.05 });
      FX.impactLines(this.x, this.y + 1, this.z, { n: 8, len: [0.6, 1.6], life: 0.14, r0: 0.4, color: '#dff8ff' });
      Cam.punchZoom(0.04);
    }
    Sound.grappleRelease(Math.min(1, sp / 30)); // (one release sound, not two)
    if (arrived && g && g.actor) { this.vx *= 0.06; this.vz *= 0.06; this.vy = Math.min(this.vy, 3); if (g.actor !== Partner) this.lastDashAt = this.time; } // at their feet, not past them; at an enemy, a cut now is the dash-slash
  },

  // ── the dive and the landing (Tanjiro's fall) ──────────────────────────────
  canDive() {
    if (this.onGround || !['free', 'dash', 'attack', 'wallrun', 'climb', 'grapple', 'launch'].includes(this.state)) return false;
    return this.y - World.groundAt(this.x, this.z, this.y) > 1.2;
  },
  startDive() {
    if (this.def.dive && this.def.dive(this)) return; // the hero's own (the heavy: the meteor, heavy.js)
    this.swelled = false;
    this.leaveMoveState();
    this.state = 'dive'; this.stateT = 0; this.attack = null; this.stopSprint();
    this.vy = Math.min(this.vy, -3);
    this.anim.setProc(PROC_DIVE, 0.08);
    Sound.diveStart();
    FX.ring(this.x, this.y + 1, this.z, 0.2, 1.4, { color: '#ffffff', life: 0.25, thick: 0.06 });
  },
  stateDive(dt, mv) {
    // half a second out, the swell starts rushing up to meet the ground (it ends on the impact)
    if (!this.swelled) {
      const a = MV.GRAV * (MV.DIVE_GRAV + MV.FALL_MULT), h = this.y - World.groundAt(this.x, this.z, this.y), v = -this.vy;
      const tHit = (-v + Math.sqrt(Math.max(0, v * v + 2 * a * h))) / a / this.airScale(); // (big air runs the drop slower up high)
      if (tHit < 0.55 && v > 12) { this.swelled = true; Sound.diveSwell(tHit, v); }
    }
    const S = this.airScale();
    this.vy -= MV.GRAV * MV.DIVE_GRAV * dt * S; // the dive pulls harder than falling
    this.vy -= MV.GRAV * MV.FALL_MULT * dt * S;
    const m = Math.hypot(mv[0], mv[1]); if (m > 0.2) { this.vx += mv[0] / m * 6 * dt; this.vz += mv[1] / m * 6 * dt; }
    this.move(dt);
    if (this.state === 'dive') this.diveFX(-this.vy, dt);
  },
  // Everything grows with speed, and nothing caps it: wind, streaks, then fire.
  diveFX(v, dt) {
    const J = this.J;
    for (let i = 0, n = Math.floor(v * dt * 1.2 + rand()); i < n; i++) FX.spark(this.x + rand(-1.2, 1.2), this.y + rand(-0.5, 2.5), this.z + rand(-1.2, 1.2), 0, v * 0.5, 0, { color: '#e8f2ff', life: 0.12, grav: 0, width: 0.012, len: 0.02, drag: 0 });
    const heat = Math.max(0, (v - 26) / 40); // past ~95 km/h the air starts to burn, and it never stops getting hotter
    if (heat > 0) {
      for (let i = 0, n = Math.floor(dt * 60 * Math.min(6, 1 + heat * 2) + rand()); i < n; i++) {
        const f = chance(0.5) ? J.ftR : J.ftL;
        FX.ember(f.x + rand(-0.15, 0.15), f.y + rand(-0.1, 0.3), f.z + rand(-0.15, 0.15), { vx: rand(-1, 1), vy: v * 0.35 + rand(0, 3), vz: rand(-1, 1), life: rand(0.15, 0.35), size: rand(0.05, 0.1) * (1 + heat * 0.5), color: chance(0.3) ? '#ffe28a' : '#ff6a2a' });
      }
      FX.glow(J.hip.x, J.hip.y - 0.4, J.hip.z, 0.5 + heat * 0.6, '#ff6a2a', 0.04);
      FX.keyLight(this.x, this.y + 0.3, this.z, Math.min(2.5, heat * 1.2), '#ff7a2a');
      FX.chroma = Math.max(FX.chroma, Math.min(1, heat * 0.4));
      Cam.trauma = Math.max(Cam.trauma, Math.min(0.6, heat * 0.25));
    }
  },
  diveImpact(v) {
    const x = this.x, y = this.y, z = this.z, heat = Math.max(0, (v - 26) / 40);
    const Rr = 2.5 + v * 0.1, dmg = 10 + v * 1.4;
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn') continue;
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < Rr && Math.abs(e.y - y) < 2.5) e.takeHit({ dmg: dmg * (1 - 0.5 * d / Rr), dir: [e.x - x, e.z - z], power: 1.5 + v * 0.02, kind: 'dive', launch: 6 + v * 0.1 });
    }
    const DV = HITS.landing.dive; // (its answers: the per-hit table, hits.js)
    Time.freeze(DV.freeze(v)); Breakables.blast(x, y, z, Rr + 1, 2 + v * 0.06); Destruct.hit(x, y + 0.6, z, 1.5 + v * 0.04, v / 9); if (v > 34) Destruct.crater(x, y, z, 0.8 + v * 0.035); // the dive takes the roof's clutter with it, and leaves a crater
    if (!Time.coop && v > DV.slow.past) Time.slowmo(...DV.slow.at); // solo only (GDD pillar 8)
    Cam.addTrauma(DV.camera.trauma(v)); Cam.punchZoom(DV.camera.zoom(v)); Cam.kickDir(0, -1, 0, DV.camera.down(v));
    FX.shockwave(x, y + 0.2, z, 0.8 + v * 0.015, 1.3);
    FX.ring(x, y + 0.04, z, 0.2, Rr, { color: '#ffffff', life: 0.45, thick: 0.07, ground: true });
    FX.ring(x, y + 0.04, z, 0.2, Rr * 0.6, { color: heat > 0 ? '#ff8a3a' : COL.gold, life: 0.3, thick: 0.1, ground: true });
    // the ground cracks, and the cracks glow if the fall was hot enough
    for (let i = 0, n = 6 + Math.floor(v / 8); i < n; i++) {
      let a = rand(0, TAU), px = x, pz = z;
      const L = Rr * rand(0.6, 1.1);
      for (let k = 0; k < 3; k++) {
        a += rand(-0.5, 0.5); const s = L / 3, qx = px + Math.sin(a) * s, qz = pz + Math.cos(a) * s;
        FX.slashLine(px, y + 0.03, pz, qx, y + 0.03, qz, { color: heat > 0 ? '#ff6a2a' : '#d8d0c8', width: 0.05 + v * 0.001, life: 1.2 + v * 0.01, delay: k * 0.03 });
        px = qx; pz = qz;
      }
    }
    FX.dust(x, y, z, Math.floor(20 + v * 0.6), { speed: 4 + v * 0.08, size: [0.3, 0.8 + v * 0.01] });
    for (let i = 0, n = Math.floor(10 + v * 0.3); i < n; i++) FX.shard(x, y + 0.05, z, rand(-5, 5) * (1 + v * 0.02), rand(3, 7) * (1 + v * 0.015), rand(-5, 5) * (1 + v * 0.02), { size: rand(0.05, 0.14), color: '#3a2a30', life: 0.9 });
    FX.weld(x, y + 0.3, z, Math.floor(30 + v), { dir: [0, 1, 0], spread: 1.4, speed: [4, 8 + v * 0.1] });
    FX.screenFlash(DV.light.flash(v), heat > 0 ? '#ffd2a0' : '#ffffff');
    Impact.hit(DV.mark(v).E, DV.mark(v).shape, [x, y, z], [Math.sin(this.yaw), Math.cos(this.yaw)]); // the crater stays: the impact system's scar, sized by the fall (CS-239)
    this.diveWave = { x, y, z, R: Rr * 1.2, dmg: dmg * 0.5, v, heat }; // held in the ground: C sets it free (stateHeroLand)
    // it isn't free: the harder the landing, the more it costs you, but never the last point
    const pct = clamp01((v - 35) / 160); // small dives nearly free; the biggest leave exactly 1 HP
    if (pct > 0) { this.hp = Math.max(1, this.hp - this.maxHp * pct); FX.redFlash = Math.max(FX.redFlash, pct); }
    Sound.diveImpact(v); this.swelled = false;
    this.squash(Math.max(0.55, 0.8 - v * 0.004));
    FX.impactLines(x, y + 0.2, z, { n: 14 + Math.floor(v * 0.2), len: [1.5, 3 + v * 0.05], flat: true, life: 0.16, r0: 0.8, color: heat > 0 ? '#ffd2a0' : '#ffffff', width: 0.035 });
    FX.impactLines(x, y + 0.5, z, { n: 8, len: [1, 2.5], dir: [0, 1, 0], spread: 0.5, life: 0.14, r0: 0.3 });
    FX.zoomBlur(x, y + 0.3, z, Math.min(0.8, 0.2 + v * 0.008));
    if (v > 25) this.ink(x, y + 0.6, z, (v - 25) / 50, heat > 0 ? '#ff8a3a' : COL.cyan);
    for (let i = 0; i < 20 + v * 0.5; i++) FX.ember(x + rand(-Rr, Rr) * 0.6, y + 0.1, z + rand(-Rr, Rr) * 0.6, { vy: rand(1, 5), life: rand(0.6, 1.6), color: heat > 0 ? (chance(0.4) ? '#ffe28a' : '#ff6a2a') : '#e8f2ff' });
    if (Game.mode === 'playground') FX.text(x, y + 2.6, z, `${Math.round(v * 3.6)} km/h`, { size: 22 + Math.min(40, v * 0.2), color: heat > 0 ? '#ff9a5a' : '#ffffff', life: 1.6, pop: 2 });
    this.state = 'heroLand'; this.stateT = 0; this.vx *= 0.1; this.vz *= 0.1;
    this.landPhase = 'buried'; this.waveCharge = 0; this.waveLevel = 0; this.wavePaid = 0; this.waveHint = false;
    this.anim.play(A.heroHold, 1);
  },
  secondWave() { // the energy wave off the buried blade, as big as the charge made it
    const w0 = this.pendingWave; this.pendingWave = null;
    // It grows with the level you charged (the user, 2026-09-26: "waaay too crazy by default ... maybe it can be
    // that strong eventually if u level the wave up enough"). s runs 0 (let go at once) to 1 (level 6 and past),
    // squared, so the low levels are a modest ring and the old spectacle is what a full charge earns.
    const k = w0.k || 1, s = Math.min(1, (k - 1) / 3), s2 = s * s;
    // Smaller again (the user, 2026-09-29: "it feels too much for what it is, covers far too much area. It feels too OP"):
    // a full charge off a 60 m/s dive now reaches ~15 m (it was ~40 m), and does 2.5× instead of 4×
    const w = { ...w0, R: w0.R * lerp(0.4, 1.2, s2), dmg: w0.dmg * (1 + 0.5 * (k - 1)), v: w0.v * (0.7 + 0.3 * k) }; // level 0 is a small ring (the user: still "way bigger and cooler than it should" by default)
    if (s >= 0.5) this.ink(w.x, w.y + 0.8, w.z, Math.min(1, (k - 1) / 3), w.heat > 0 ? '#ff8a3a' : COL.gold);
    this.groundCracks(w.x, w.y, w.z, 3 + Math.floor(s * 12), w.R * 0.7, { color: w.heat > 0 ? '#ff6a2a' : COL.gold, width: 0.03 + s * 0.04, life: 1 + s * 0.4 });
    if (s > 0.2) FX.impactLines(w.x, w.y + 0.3, w.z, { n: 6 + Math.floor(s * 18), len: [1, 1.5 + 3 * s], flat: true, life: 0.16, r0: 0.6 });
    if (s > 0.3) { FX.zoomBlur(w.x, w.y + 0.3, w.z, 0.05 + 0.6 * s2); Cam.punchZoom(-0.08 * s2); }
    for (let i = 0; i < 6 + s2 * 36; i++) FX.shard(w.x + rand(-1, 1), w.y + 0.05, w.z + rand(-1, 1), rand(-6, 6) * (0.5 + s), rand(3, 10) * (0.5 + s * 0.5), rand(-6, 6) * (0.5 + s), { size: rand(0.05, 0.14), color: '#3a2a30', life: 1 });
    FX.shockwave(w.x, w.y + 0.5, w.z, (0.6 + w.v * 0.01) * (0.4 + 0.6 * s), 1.6);
    Cam.addTrauma(0.06 + (0.14 + w.v * 0.004) * s2);
    // make it READ: a hitch, a flash, a column of light off the blade, and a wall of light that rolls out
    // across the ground, with the camera pulled back to watch it (all of it growing with the level)
    Time.freeze(0.02 + 0.08 * s2);
    if (s > 0.2) FX.screenFlash(0.06 + 0.47 * s2, w.heat > 0 ? '#ffd2a0' : '#fff3c8');
    this.waveFront = { x: w.x, y: w.y, z: w.z, R: w.R * (1 + 0.05 * k * s), k, s, t: 0, dur: lerp(0.5, 1.6, s), heat: w.heat, dmg: w.dmg, hit: new Set() };
    if (s > 0.2) this.waveColumn = { x: w.x, y: w.y, z: w.z, t: 0, k, s };
    if (s > 0.3) { const sk = softLv(k, 4); this.waveCamT = (1.2 + 0.15 * sk) * s; this.waveCamK = sk * s * 0.6; Cam.dist += (0.8 + sk * 0.2) * s2; } // (soft: levels have no ceiling since 2026-10-05)
    if (Game.mode === 'playground') FX.text(w.x, w.y + 3.2, w.z, `WAVE · LEVEL ${Math.round((k - 1) / 0.5)}`, { size: 16 + s * 18, color: w.heat > 0 ? '#ffb070' : '#ffe7a8', life: 1.4, pop: 1.3 + s * 0.7 });
    Sound.waveBoom(w.v * (0.35 + 0.75 * s));
    if (s < 0.7) Sound.waveRoll(1 - s / 0.7, lerp(0.5, 1.6, s)); // the small ones get a voice of their own
  },
  // The wave, every frame: a wall of light rolling outward, the ground bursting up along its front,
  // hitting what it reaches as it reaches it.
  updateWaveFront(dt) {
    if (this.waveCamT > 0) this.waveCamT -= dt;
    const c = this.waveColumn;
    if (c) { // the column of light off the blade
      c.t += dt; const u = c.t / 0.6;
      if (u >= 1) this.waveColumn = null;
      else { const s = c.s ?? 1, w = (0.5 + c.k * 0.3) * (0.35 + 0.65 * s) * (1 - u), H = lerp(2.5, 8 + c.k * 2, s * s); FX.beamQuad(c.x, c.y, c.z, c.x, c.y + H, c.z, w, '#fff3c8', 1 - u); FX.beamQuad(c.x, c.y, c.z, c.x, c.y + H, c.z, w * 0.3, '#ffffff', 1 - u); } // a blade's glint at level 0, a pillar at full
    }
    const f = this.waveFront; if (!f) return;
    f.t += dt; const u = Math.min(1, f.t / f.dur), r = f.R * (0.15 + 0.85 * Ease.outQuad(u)), /* a steady sweep, readable near you */ a = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
    const fs = f.s ?? 1, col = f.heat > 0 ? '#ffb070' : '#ffe7a8', hW = (0.2 + f.k * 0.05) * (0.25 + 0.75 * fs); // a low ring at level 0, a wall at full
    for (let i = 0; i < 5; i++) FX.quad(T_GROUND_RING, f.x, f.y + 0.05 + i * hW, f.z, i === 0 ? '#ffffff' : col, a * (0.4 + 0.6 * fs) * (1 - i / 5.5), r, { thick: i === 0 ? 0.1 : 0.06 }); // a wall, not a line
    for (let i = 0, n = Math.floor(dt * (70 + f.k * 45) * (0.25 + 0.75 * fs) + rand()); i < n; i++) { // the ground bursts up along the front
      const ang = rand(0, TAU), px = f.x + Math.cos(ang) * r, pz = f.z + Math.sin(ang) * r;
      FX.shard(px, f.y + 0.05, pz, Math.cos(ang) * rand(1, 4), rand(3, 7 + f.k), Math.sin(ang) * rand(1, 4), { size: rand(0.05, 0.13), color: '#3a2a30', life: 0.8 });
      if (chance(0.4)) FX.dust(px, f.y, pz, 1, { dir: [Math.cos(ang), Math.sin(ang)], speed: 3, size: [0.3, 0.7] });
      if (chance(0.3)) FX.spark(px, f.y + 0.1, pz, Math.cos(ang) * 3, rand(2, 6), Math.sin(ang) * 3, { color: col, life: 0.3 });
    }
    for (const e of Enemies.list) { // it hits you when it reaches you
      if (!e.alive || e.state === 'spawn' || f.hit.has(e)) continue;
      const d = Math.hypot(e.x - f.x, e.z - f.z);
      if (d <= r && Math.abs(e.y - f.y) < 3) { f.hit.add(e); e.takeHit({ dmg: f.dmg, dir: [e.x - f.x, e.z - f.z], power: 1.2 + f.k * 0.2, kind: 'dive', launch: 4 + f.k }); }
    }
    if (u >= 1) this.waveFront = null;
  },
  // After a dive: kneeling over the buried blade. Hold C (still held from the dive, or pressed
  // again) and the second charge builds: the growl rises, energy streams into the blade, and
  // each level cracks the ground wider. Let go: the blade is dug in deeper and the wave comes
  // out as big as you made it. Either way, getting up is a slow, stylish pull of the sword.
  stateHeroLand(dt, mv) {
    this.physics(dt, [0, 0], 40, 0, false);
    const t = this.stateT, ph = this.landPhase || 'pull', J = this.J;
    const cancel = () => { // you can always leave, just not in a hurry
      if (Input.peek('jump', 0.12)) { Input.take('jump'); this.state = 'free'; this.jump(MV.JUMP); return true; }
      if (Math.hypot(mv[0], mv[1]) > 0.3) { this.state = 'free'; this.setRunProc(0.2); return true; }
      return false;
    };
    if (ph === 'buried') {
      // the second wave costs: 10 Weight to charge it, and letting it go spends everything you hold (the user, 2026-09-25)
      const can = this.diveWave && Combat.debt >= DIVE_WAVE_COST && Unlocks.has('diveWave');
      if (this.diveWave && !can && Unlocks.has('diveWave') && Input.held('slide') && !this.waveHint) { this.waveHint = true; FX.text(this.x, this.y + 2.2, this.z, `WAVE · ${DIVE_WAVE_COST} WEIGHT`, { size: 14, color: '#8a8290', life: 1, pop: 1.1 }); }
      if (can && (Input.held('slide') || (t > 0.45 && Input.take('slide', 0.1))) && Unlocks.go('diveWave')) { this.landPhase = 'charge'; this.stateT = 0; Combat.debt -= DIVE_WAVE_COST; this.wavePaid = DIVE_WAVE_COST; return; } // paid as it charges: interrupted, what's in is gone (2026-10-05)
      if (t > 0.6) { this.landPhase = 'pull'; this.stateT = 0; this.diveWave = null; this.anim.play(A.swordPull, 1); this.pullFX = false; return; }
      if (t > 0.4 && cancel()) { this.diveWave = null; return; }
      return;
    }
    if (ph === 'charge') {
      // each level costs Weight (10 to charge, 5 more a level): the charge stops at the level you can pay for (the user,
      // 2026-09-28: "it doesn't seem to stop charging if the available parries are lower than how much you're charging")
      // past the sixth level, another every second, with no ceiling (2026-10-05: "we are removing charge caps")
      const TH0 = [0.35, 0.8, 1.35, 2, 2.8, 3.8], th = (n) => n < 6 ? TH0[n] : 3.8 + (n - 5), cap = this.waveLevel + Math.max(0, Math.floor(Combat.debt / 5));
      this.waveCharge += dt;
      if (this.waveCharge >= th(cap) - 0.001) { this.waveCharge = th(cap) - 0.001; this.waveCapT = (this.waveCapT || 0) + dt; if (!this.waveCapHint) { this.waveCapHint = true; FX.text(this.x, this.y + 2.2, this.z, `NO MORE WEIGHT · LEVEL ${cap}`, { size: 14, color: '#8a8290', life: 1, pop: 1.1 }); Sound.rust(); } }
      let lv = 0; while (this.waveCharge >= th(lv)) lv++;
      const tip = [J.tip.x, J.tip.y, J.tip.z];
      if (lv > this.waveLevel) { // a level: the ground gives a little more (and takes its 5 Weight now)
        Combat.debt -= 5 * (lv - this.waveLevel); this.wavePaid = (this.wavePaid || 0) + 5 * (lv - this.waveLevel); this.waveLevel = lv;
        const sl = softLv(lv, 6); Sound.say('jumpTier', { tier: Math.min(5, lv) }); Sound.strain(lv, { from: 6, d: 0.4, gain: 0.3, kind: 'wave' }); Cam.addTrauma(0.08 + sl * 0.03); Cam.punchZoom(0.01); this.squash(0.94);
        this.groundCracks(this.x, this.y, this.z, 2 + Math.round(sl), 0.8 + sl * 0.45, { color: lv >= 4 ? '#ff8a3a' : COL.gold, width: 0.035, life: 2.5 });
        FX.ring(this.x, this.y + 0.04, this.z, 2 + sl * 0.5, 0.3, { color: COL.gold, life: 0.35, thick: 0.06, ground: true, ease: 'inCubic' });
      }
      const k = Math.min(1, this.waveCharge / 2);
      this.bladeFlash = Math.max(this.bladeFlash, 0.3 + k * 0.7);
      FX.keyLight(tip[0], this.y + 0.3, tip[2], 0.4 + softLv(this.waveLevel, 6) * 0.25, COL.gold);
      for (let i = 0; i < dt * (30 + softLv(this.waveLevel, 6) * 25); i++) { // energy streams in to the blade
        const a = rand(0, TAU), rr = rand(2, 4 + softLv(this.waveLevel, 6)), px = this.x + Math.cos(a) * rr, pz = this.z + Math.sin(a) * rr, py = this.y + rand(0, 2.5);
        FX.spark(px, py, pz, (tip[0] - px) * 3, (this.y + 0.2 - py) * 3, (tip[2] - pz) * 3, { color: chance(0.7) ? COL.gold : '#ffffff', life: 0.3, grav: 0, drag: 0.5, width: 0.02, len: 0.02 });
      }
      if (chance(dt * 20)) FX.shard(this.x + rand(-1, 1), this.y + 0.05, this.z + rand(-1, 1), rand(-0.3, 0.3), rand(1, 3), rand(-0.3, 0.3), { size: rand(0.03, 0.07), color: '#3a3042', life: 0.8 }); // grit lifting
      // a way out on every device: jump or dash drops the charge (what you'd put in is gone, since 2026-10-05) and you're up; and a full charge
      // held past a beat lets itself go, so it can never hang
      if (Input.peek('jump', 0.12) || Input.peek('dash', 0.12)) {
        const j = Input.peek('jump', 0.12); Input.take(j ? 'jump' : 'dash');
        this.diveWave = null; this.waveLevel = 0; HUD.notes.push({ text: this.wavePaid ? `WAVE DROPPED  −${this.wavePaid} WEIGHT` : 'WAVE DROPPED', t: 0, color: '#8a8290' }); this.wavePaid = 0;
        this.state = 'free'; this.setRunProc(0.15); if (j) this.jump(MV.JUMP);
        return;
      }
      if (!Input.held('slide') || (this.waveCapT || 0) > 1) { // let it go (a charge that can't grow goes by itself)
        this.landPhase = 'dig'; this.stateT = 0; this.anim.play(A.heroDig, 1); this.waveCapT = 0; this.waveCapHint = false;
        HUD.notes.push({ text: `WAVE · LEVEL ${this.waveLevel} · −${this.wavePaid || DIVE_WAVE_COST} WEIGHT`, t: 0, color: COL.gold }); this.wavePaid = 0; // paid as it charged
        this.pendingWave = { ...this.diveWave, t: 0.1, k: 1 + this.waveLevel * 0.5 }; this.diveWave = null;
        Cam.kickDir(0, -1, 0, 0.8);
      }
      return;
    }
    if (ph === 'dig') { if (t > 0.45) { this.landPhase = 'pull'; this.stateT = 0; this.anim.play(A.swordPull, 1); this.pullFX = false; } return; }
    // the pull: the blade drags up out of the ground, then a flick
    if (!this.pullFX && t > 0.42) {
      this.pullFX = true;
      FX.burst(J.tip.x, this.y + 0.05, J.tip.z, 14, { dir: [0, 1, 0], spread: 0.8, speed: [2, 6], colors: ['#fff3c8', COL.gold], life: [0.2, 0.5] });
      for (let i = 0; i < 8; i++) FX.shard(J.tip.x, this.y + 0.05, J.tip.z, rand(-2, 2), rand(2, 5), rand(-2, 2), { size: rand(0.04, 0.1), color: '#3a3042', life: 0.8 });
      Sound.slideStart();
    }
    if (t > 0.62 && t - dt <= 0.62) { FX.star(J.tip.x, J.tip.y, J.tip.z, 0.7, { color: '#fff', life: 0.2 }); Sound.say('swordFlick'); }
    if (t > 0.35 && cancel()) return;
    if (this.anim.done) this.state = 'free';
  },
  padLaunch(p) {
    this.leaveMoveState();
    if (this.state !== 'dead') this.state = 'free';
    this.padLock = p;
    this.vy = Math.sqrt(2 * MV.GRAV * p.h); this.onGround = false; this.jumpCut = true; // the pad decides the height, not the button
    const k = clamp01(p.h / 250); // a big one leaves like a shell out of a gun: pressed flat first, the roof cracking under it
    FX.ring(p.x, p.y + 0.05, p.z, 0.2, p.r * 2.2 + k * 6, { color: '#8ff4ff', life: 0.35 + k * 0.2, thick: 0.08, ground: true });
    FX.burst(this.x, this.y + 0.2, this.z, 18 + Math.floor(k * 30), { dir: [0, 1, 0], spread: 0.6, speed: [6, 14 + k * 20], colors: ['#ffffff', '#8ff4ff'], life: [0.15, 0.4] });
    this.groundCracks(p.x, p.y, p.z, 4 + Math.floor(k * 8), 1.5 + k * 5, { color: '#8ff4ff', width: 0.03 + k * 0.03, life: 1.2 });
    FX.dust(p.x, p.y, p.z, 10 + Math.floor(k * 30), { speed: 4 + k * 8, size: [0.3, 0.9] });
    if (k > 0.1) { FX.shockwave(p.x, p.y + 0.3, p.z, 0.5 + k, 1.4); FX.zoomBlur(this.x, this.y + 1, this.z, 0.2 + k * 0.4); }
    if (k > 0.35) this.ink(this.x, this.y + 1, this.z, 0.3 + k * 0.4, '#8ff4ff');
    this.squash(0.8 - k * 0.1); Cam.kickDir(0, -1, 0, 0.6 + k * 1.6); Cam.punchZoom(-0.03 - k * 0.04);
    Cam.addTrauma(0.2 + k * 0.4); Sound.rushLaunch(4 + k * 10); if (k > 0.2) Sound.sonicBoom(0.3 + k * 0.5);
  },
  // Drawn every frame: the rope, the hook in flight, the coil of the rush.
  // ── the charged jump ─────────────────────────────────────────────────────
  jumpCharging() { return this.jcT >= MV.JC_DELAY; },
  updateJumpCharge(dt) {
    if (this.jcT < 0) return;
    const free = this.state === 'free' && !this.guarding;
    if (!free || (!this.onGround && this.coyote <= 0)) { this.jcT = -1; this.jumpCharge = 0; this.jumpTier = 0; this.jcBurnT = 0; return; } // interrupted: the charge, and its Weight, are gone
    if (!Input.held('jump')) { // let go: jump with whatever's wound up
      const charged = this.jumpCharging();
      if (charged) { const mv = this.worldMove(Input.stick()); if (Math.hypot(mv[0], mv[1]) > 0.2) this.yaw = Math.atan2(mv[0], mv[1]); }
      const push = charged && this.relK() < 1; // (Vee short of full: her plain jump's push under the release, so the sound grows out of her plain jump; below 5% that jump alone, its kick too)
      const v = this.takeJumpCharge(this.rush ? MV.RUSH_JUMP : MV.JUMP);
      if (!charged) this.chargedJump = true; // a tap is a full jump (it can't be cut: the button is already up)
      this.jcT = -1; this.jump(v, !charged || push);
      return;
    }
    this.jcT += dt;
    if (this.jcT < MV.JC_DELAY || !Unlocks.has('chargedJump')) return; // (locked: held, it stays a jump on the let-go)
    if (this.def.jumpHold && this.def.jumpHold(this)) { this.jcT = -1; this.jumpCharge = 0; this.jumpTier = 0; this.jcBurnT = 0; return; } // the hero's own (the heavy: held, it loads shells for a launch, heavy.js)
    if (this.jumpCharge < 1) { this.jumpCharge = Math.min(1, this.jumpCharge + dt * Combat.chargeRate() / MV.JC_CHARGE); if (this.jumpCharge >= 1) { if (this.def.chargedCue) this.def.chargedCue(this); else Sound.say('jumpCharged'); } } // (a hero's own cue at full: Vee's coil, System E round 2)
    else if (Combat.debt >= MV.JC_COST) { // a tier per 3 Weight, as many as you hold (no ceiling since 2026-10-05)
      this.jcBurnT += dt * Combat.chargeRate();
      if (this.jcBurnT >= MV.JC_BURN_T) {
        this.jcBurnT = 0; Combat.debt -= MV.JC_COST; this.jumpTier++;
        const st = softLv(this.jumpTier); Sound.say('jumpTier', { tier: this.jumpTier }); Cam.addTrauma(0.06 + st * 0.02);
        if (this.hero !== 'vee') { FX.ring(this.x, this.y + 0.04, this.z, 2.4, 0.4, { color: COL.gold, life: 0.3, thick: 0.08, ground: true, ease: 'inCubic' });
        FX.burst(this.x, this.y + 0.1, this.z, 6 + Math.round(st * 2), { dir: [0, 1, 0], spread: 0.6, speed: [2, 5], colors: [COL.gold, '#fff3c8'], life: [0.2, 0.4], grav: 0 });
        this.groundCracks(this.x, this.y, this.z, 2 + Math.round(st), 0.6 + st * 0.35, { color: COL.gold, width: 0.03, life: 1.6 }); } // (Vee: a tier is her Weight, no gold ring, burst or cracks; her own coil cracks are the floor's answer, veemove.js coilGround)
        for (let i = 0; i < 4 + st * 2; i++) FX.shard(this.x + rand(-0.8, 0.8), this.y + 0.05, this.z + rand(-0.8, 0.8), rand(-0.5, 0.5), rand(2, 4), rand(-0.5, 0.5), { size: rand(0.03, 0.07), color: '#3a3042', life: 0.7 }); // grit lifting off the ground
      }
    }
    const c = this.jumpCharge, col = this.jumpTier > 0 ? COL.gold : '#e8f2ff';
    if (this.hero !== 'vee' && chance(dt * (15 + 40 * c + softLv(this.jumpTier) * 15))) FX.spark(this.x + rand(-0.35, 0.35), this.y + 0.05, this.z + rand(-0.35, 0.35), rand(-0.5, 0.5), rand(2, 5 + softLv(this.jumpTier)), rand(-0.5, 0.5), { color: col, life: 0.2, grav: 0, width: 0.015 });
  },
  // the release's size by the charge reached (Vee): on the hold's own curve (VeeMove.chgK), 0 below the 5% her body shows as a charge, 1 at
  // full and every Weight tier (2026-12-09, the director: it "starts off this aggressive"); the other heroes 1
  relK(c = this.jumpCharge, T = this.jumpTier) { if (!(this.hero === 'vee' && VeeMove.on(this))) return 1; return T > 0 || c >= 1 ? 1 : c > 0.05 ? VeeMove.chgK(c) : 0; },
  // The jump takes whatever's wound up: a little for free, a lot for Weight.
  takeJumpCharge(v) {
    if (!this.jumpCharging() || this.jumpCharge <= 0) return v;
    const c = this.jumpCharge, T = this.jumpTier, tier = softLv(T), g = this.relK(); // T the real tier (the height); tier for the show (no ceiling since 2026-10-05); g the release's size
    const out = v * (1 + MV.JC_FREE * c) + T * MV.JC_TIER_V;
    this.jcT = -1; this.jumpCharge = 0; this.jumpTier = 0; this.jcBurnT = 0; this.chargedJump = true;
    const k = c + tier * 0.6, x = this.x, y = this.y, z = this.z;
    const vee = this.hero === 'vee'; // (Vee: the release's floor answer is her own, veemove.js chargeFx: no ring, gold ring, ripple, flat lines, gold cracks, gold ink or embers)
    if (!vee) FX.ring(x, y + 0.04, z, 0.3, 1.6 + tier * 0.9, { color: tier ? COL.gold : '#ffffff', life: 0.35, thick: 0.07, ground: true });
    if (vee) this.vCjRel = g > 0; else FX.dust(x, y, z, 8 + tier * 5, { speed: 3 + tier, size: [0.3, 0.7 + tier * 0.1] });
    if (tier > 0) {
      if (!vee) for (let i = 0; i < tier * 4; i++) FX.shard(x + rand(-0.6, 0.6), y + 0.05, z + rand(-0.6, 0.6), rand(-4, 4), rand(4, 8 + tier), rand(-4, 4), { size: rand(0.06, 0.15), color: '#3a3042', life: 1.3 });
      if (!vee) { FX.shockwave(x, y + 0.3, z, 0.3 + tier * 0.15, 1.8);
      FX.ring(x, y + 1, z, 0.2, 1.2 + tier * 0.4, { color: COL.gold, life: 0.25, thick: 0.1 }); }
      FX.chroma = Math.max(FX.chroma, 0.3 + tier * 0.15);
    }
    if (g > 0) { Cam.kickDir(0, -1, 0, (0.6 + k * 0.5) * g); Cam.punchZoom(-0.015 * (1 + tier) * g); Cam.addTrauma((0.08 + tier * 0.06) * g); }
    this.squash(1.16 + c * 0.06 + tier * 0.05);
    if (tier >= 1) { if (!vee) FX.impactLines(x, y + 0.1, z, { n: 8 + tier * 3, len: [1, 2.2 + tier * 0.4], flat: true, life: 0.15, r0: 0.5, color: tier >= 3 ? '#ffe7a8' : '#ffffff' }); FX.zoomBlur(x, y + 0.5, z, 0.1 + tier * 0.07); Time.freeze(0.02 + tier * 0.012); }
    if (tier >= 2 && !vee) this.groundCracks(x, y, z, 3 + tier * 2, 1.5 + tier * 0.6, { color: tier >= 4 ? '#ff6a2a' : COL.gold, width: 0.04 + tier * 0.006 });
    if (tier >= 2 && !vee) this.ink(x, y + 1, z, (tier - 1) / 4, COL.gold);
    if (tier >= 3 && !vee) for (let i = 0; i < 12 + tier * 4; i++) FX.ember(x + rand(-1.5, 1.5), y + 0.1, z + rand(-1.5, 1.5), { vy: rand(1, 4), life: rand(0.6, 1.4), color: chance(0.4) ? '#ffe28a' : '#ff8a3a' });
    if (g >= 1) Sound.jumpLaunch(c, T); else if (g > 0) Sound.jumpLaunch(c, T, g); // the real tier: past ~10 the sound strains (the user: "it kinda conveys how much stress the body is going through")
    return out;
  },
  // ── the charged sprint's look and feel (studied from Iansan's clips, RESEARCH.md) ──
  rushColor() { return this.hero === 'vee' ? '#ffffff' : this.rushBonus > 0 ? COL.gold : '#bfe9ff'; }, // (Vee: her Weight is white, never gold)
  // A jagged bolt, drawn as short straight strokes.
  bolt(x0, y0, z0, x1, y1, z1, { color = '#cfefff', width = 0.035, life = 0.14, jag = 0.35, n = 5 } = {}) {
    let px = x0, py = y0, pz = z0;
    for (let i = 1; i <= n; i++) {
      const u = i / n, j = i < n ? jag : 0;
      const qx = lerp(x0, x1, u) + rand(-j, j), qy = lerp(y0, y1, u) + rand(-j, j) * 0.6, qz = lerp(z0, z1, u) + rand(-j, j);
      FX.slashLine(px, py, pz, qx, qy, qz, { color, width, life });
      px = qx; py = qy; pz = qz;
    }
  },
  // The coil: crackle climbs the body and the rim light builds.
  chargeCrackle(dt) {
    if (this.hero === 'vee') return VeeMove.rushCoil(this, dt); // (Vee: no sparks popping off her joints or rising off the floor; her coil's wind-up, veemove.js rushCoil)
    const c = this.rushCharge, J = this.J, col = this.rushColor(), pts = [J.hip, J.head, J.haL, J.haR, J.ftL, J.ftR];
    if (chance(dt * (20 + 70 * c))) { const p = pts[randi(0, pts.length - 1)]; FX.spark(p.x, p.y, p.z, rand(-2, 2), rand(0.5, 3), rand(-2, 2), { color: col, life: 0.14, grav: 0, width: 0.014, len: 0.05 }); }
    if (c > 0.3 && this.hero !== 'vee' && chance(dt * 10 * c)) { const a = pts[randi(0, pts.length - 1)], b = pts[randi(0, pts.length - 1)]; if (a !== b) this.bolt(a.x, a.y, a.z, b.x, b.y, b.z, { color: col, width: 0.02, life: 0.08, jag: 0.15, n: 3 }); }
    if (chance(dt * 40 * c)) FX.spark(this.x + rand(-0.4, 0.4), this.y + 0.05, this.z + rand(-0.4, 0.4), rand(-1, 1), rand(1, 4), rand(-1, 1), { color: col, life: 0.2, grav: 0, width: 0.015 });
  },
  // The break: the moment the sprint goes through the barrier.
  breakBarrier(dx, dz, charge, big) {
    const x = this.x, y = this.y, z = this.z, col = this.rushColor();
    Time.freeze(0.03 + 0.04 * charge);                      // a hitch, not slow motion: the world catches on it
    if (this.hero === 'vee') return this.veeBreak(dx, dz, charge, big);
    FX.screenFlash(0.12 + 0.16 * charge, '#dff0ff'); // bright, but the hero stays visible at its heart
    FX.chroma = Math.max(FX.chroma, 0.7 + 0.9 * charge);
    FX.speedLines = 0.5; FX.speedCenter = [x + dx * 40, y + 1.2, z + dz * 40]; // a blink of it, at the break only
    FX.shockwave(x, y + 1, z, 0.7 + 0.9 * charge, 1.7);
    FX.keyLight(x, y + 1.2, z, 0.35 + 0.35 * charge, '#cfefff');
    // the barrier: a ring around the body, broken through
    FX.ring(x + dx * 0.5, y + 1.1, z + dz * 0.5, 0.3, 2.4 * big, { color: '#ffffff', life: 0.2, thick: 0.14 });
    FX.ring(x + dx * 0.9, y + 1.1, z + dz * 0.9, 0.2, 3.6 * big, { color: col, life: 0.32, thick: 0.05 });
    FX.ring(x, y + 0.04, z, 0.3, 4 * big, { color: col, life: 0.4, thick: 0.05, ground: true });
    // the ground gives: shards thrown up and back
    for (let i = 0; i < 6 + 10 * charge; i++) FX.shard(x + rand(-0.6, 0.6), y + 0.05, z + rand(-0.6, 0.6), -dx * rand(2, 7) + rand(-2.5, 2.5), rand(3, 9) * (0.6 + 0.4 * charge), -dz * rand(2, 7) + rand(-2.5, 2.5), { size: rand(0.06, 0.16), color: '#3a3042', life: 1.2 });
    // lightning off the body
    for (let i = 0; i < 2 + 3 * charge; i++) this.bolt(x, y + rand(0.4, 1.6), z, x - dx * rand(2, 5) + rand(-1.5, 1.5), y + rand(0, 2.5), z - dz * rand(2, 5) + rand(-1.5, 1.5), { color: i ? col : '#ffffff', width: 0.04, life: 0.18 });
    FX.zoomBlur(x + dx * 2, y + 1.1, z + dz * 2, 0.25 + 0.35 * charge);
    // (Beat 3, Vee: the 009 Re:Cyborg tunnel opens at the break: the world's lights smeared toward where she goes, none round her: render.js
    // streak, which the zoom blur never suppresses; rushTrail holds it while the rush lasts)
    if (this.hero === 'vee') { FX.streak = Math.max(FX.streak, (0.72 + 0.28 * charge) * (Settings.get('motionFx') || 0)); FX.streakC = [x + dx * 80, y + 1.2, z + dz * 80]; FX.streakHole = [x, y + 1, z]; }
    FX.impactLines(x, y + 1.1, z, { n: 10 + Math.floor(10 * charge), len: [1.2, 3], life: 0.14, r0: 0.6, color: col });
    if (this.rushBonus > 0) this.groundCracks(x, y, z, 3 + Math.floor(softLv(this.rushBonus, 6)), 2 + this.rushBonus * 0.2, { color: COL.gold, width: 0.04 });
    this.squash(1.1 + 0.06 * charge);
    if (charge > 0.7) { if (this.hero === 'vee') { if (!FX.impact) FX.impactFrame(x, y + 1.1, z, { dur: 0.08, mode: 'release', color: col }); } else this.ink(x, y + 1.1, z, 0.35 + this.rushBonus * 0.06, col); } // (Vee: the ink beat without its dust wall, which her low chase camera would ride inside)
    // the camera snaps back and wide
    Cam.dist += 1.2 * charge + 0.3; Cam.punchZoom(-0.06 * big);
    Sound.rushBreak(charge, this.rushBonus);
  },
  // Vee's Mach-break: triple-staggered 3D WebGPU shock rings, volumetric vapor-cone flare, lens refraction + chroma snap,
  // radial speed-tunnel burst, and chase-camera launch surge-lag so she visibly rockets forward into the sound barrier.
  veeBreak(dx, dz, charge, big) {
    const x = this.x, y = this.y, z = this.z, gold = this.rushBonus > 0;
    const col = gold ? '#ffe296' : '#dff6ff', mfx = Settings.get('motionFx') || 0;
    FX.chroma = Math.max(FX.chroma, 0.45 + 0.65 * charge);
    FX.zoomBlur(x + dx * 3, y + 0.95, z + dz * 3, 0.22 + 0.28 * charge);
    if (false && FX.machShock) { // (2026-12-07: every effect has a cause; the break is her launch off the floor, veemove.js launch cracks)
      FX.machShock(x + dx * 0.18, y + 0.82, z + dz * 0.18, dx, 0, dz, 1.55 * big, { color: '#ffffff', warm: gold, life: 0.17 });
      FX.machShock(x + dx * 0.65, y + 0.78, z + dz * 0.65, dx, 0, dz, 2.25 * big, { color: col, warm: gold, life: 0.21, delay: 0.025 });
      FX.machShock(x + dx * 1.15, y + 0.74, z + dz * 1.15, dx, 0, dz, 2.85 * big, { color: col, warm: gold, life: 0.24, delay: 0.05 });
    }
    if (mfx > 0) { // (motionFx 0: none of the break's rings, cracks, ghost or sparks)
    FX.ghost(this, '#dff6ff', 0.78, 0.24); // (the break's afterimage back, 2026-12-07, as at bd9e6982^ in its white-blue)
    FX.streak = Math.max(FX.streak, (0.82 + 0.28 * charge) * mfx); FX.streakC = [x + dx * 90, y + 1.05, z + dz * 90]; FX.streakHole = [x, y + 0.85, z];
    FX.speedLines = Math.max(FX.speedLines, (0.68 + 0.32 * charge) * mfx); FX.speedCenter = [x + dx * 90, y + 1.05, z + dz * 90];
    for (let i = 0; i < 0; i++) {
      FX.spark(x + rand(-0.4, 0.4), y + rand(0.15, 1.25), z + rand(-0.4, 0.4), -dx * rand(6, 16) + rand(-3, 3), rand(0.4, 3.5), -dz * rand(6, 16) + rand(-3, 3), { color: i % 3 ? col : '#ffffff', life: rand(0.14, 0.28), grav: 6, width: 0.015, len: 0.08 });
    }
    }
    this.squash(1.12 + 0.08 * charge);
    Cam.surgeLag = Math.max(Cam.surgeLag || 0, 0.9 + 0.35 * charge);
    Cam.punchZoom(-0.11 - 0.05 * charge);
    Sound.rushBreak(charge, this.rushBonus);
  },
  // Holding the rush: lightning trails the heels, the world streams toward one point.
  rushTrail(dt, sp) {
    const J = this.J, col = this.rushColor();
    // wind streaks held in the world, not on the screen: you run past them
    const ux = this.vx / (sp || 1), uz = this.vz / (sp || 1);
    if (this.hero === 'vee') return this.veeSlip(dt, sp, true);
    for (let i = 0, n = Math.floor(dt * (sp - 8) * 7 + rand()); i < n; i++) {
      const ahead = rand(3, 10), side = rand(1, 4) * (chance(0.5) ? 1 : -1);
      FX.spark(this.x + ux * ahead - uz * side, this.y + rand(0.15, 2.8), this.z + uz * ahead + ux * side, -ux * 4, 0, -uz * 4, { color: '#e8f2ff', life: rand(0.25, 0.45), grav: 0, drag: 0, width: 0.01, len: 0.18 });
    }
    // the feet whip round too fast to follow: each leaves a short smear arc (Iansan's wheel-blur)
    for (const [k, f] of [['sL', J.ftL], ['sR', J.ftR]]) {
      const p = this[k];
      if (p && Math.hypot(f.x - p[0], f.y - p[1], f.z - p[2]) < 1.5) FX.slashLine(p[0], p[1] + 0.05, p[2], f.x, f.y + 0.05, f.z, { color: this.rushBonus > 0 ? '#ffe7a8' : '#dff3ff', width: 0.03, life: 0.07 });
      this[k] = [f.x, f.y, f.z];
    }
    const foot = Math.floor(this.time / 0.05) % 2 ? J.ftL : J.ftR;
    if (this.trailPt && Math.floor(this.time / 0.05) !== Math.floor((this.time - dt) / 0.05)) {
      this.bolt(this.trailPt[0], this.trailPt[1], this.trailPt[2], foot.x, foot.y + 0.1, foot.z, { color: col, width: 0.03, life: 0.16, jag: 0.12, n: 3 });
    }
    if (!this.trailPt || Math.floor(this.time / 0.05) !== Math.floor((this.time - dt) / 0.05)) this.trailPt = [foot.x, foot.y + 0.1, foot.z];
  },
  // Vee's continuous supersonic slipstream tunnel + perimeter speed-lines + subtle overdrive edge chroma
  // (3D volumetric Mach vapor cone, ground V-wake, leg-blur arcs & continuous GPU ribbons run in js/webgpu/speedfx.js)
  veeSlip(dt, sp, charged) {
    const mfx = Settings.get('motionFx') || 0, ux = this.vx / (sp || 1), uz = this.vz / (sp || 1);
    const k = charged ? clamp01((sp - 11.5) / 14) * 0.96 * mfx : clamp01((sp - 13.5) / 16) * 0.52 * mfx;
    if (k > 0) {
      FX.streak = Math.max(FX.streak, k);
      FX.streakC = [this.x + ux * 90, this.y + 1.0, this.z + uz * 90];
      FX.streakHole = [this.x, this.y + 0.85, this.z];
      // the speed lines: a quiet few at a steady run, more on a burst or a hard turn, easing in and out (read straight off the turn they flickered)
      const run = this.vm?.run, carveBoost = run?.active ? clamp01(Math.abs(run.turn || 0) / 1.8) * 0.22 : 0;
      const burstBoost = run?.burstK ? run.burstK * 0.30 : 0;
      const baseSl = charged ? clamp01((sp - 13.5) / 19) * 0.46 : clamp01((sp - 15.5) / 18) * 0.28;
      const want = clamp01(baseSl + carveBoost + burstBoost) * mfx, L = this.slipLines && this.time - this.slipLines.t < 0.2 ? this.slipLines : (this.slipLines = { k: 0, t: 0 });
      const sl = L.k += (want - L.k) * (1 - Math.exp(-(want > L.k ? 11 : 4) * dt)); L.t = this.time;
      if (sl > 0.02) { FX.speedLines = Math.max(FX.speedLines, sl); FX.speedCenter = [this.x + ux * 90, this.y + 1.0, this.z + uz * 90]; }
      if (sp > 22) FX.chroma = Math.max(FX.chroma, sstep(22, 38, sp) * 0.30 * mfx);
    }
    // WebGL fallback only: keep lightweight line trails if WebGPU SpeedFX is inactive
    const J = this.J;
    if (!(mfx > 0) || !J || !this.onGround || (typeof WGPU !== 'undefined' && WGPU.ready)) { this.slip = null; return; }
    const S = this.slip && this.time - this.slip.t < 0.05 ? this.slip : (this.slip = { t: this.time }), rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw);
    const color = this.rushBonus > 0 ? '#ffe6a8' : charged ? '#e8f6ff' : '#cfeaff', width = charged ? 0.015 + 0.004 * clamp01((sp - 18) / 12) : 0.01, life = charged ? 0.2 : 0.14;
    const tip = this.vGrip !== VG.SHEATH ? J.tip : J.head, pts = [['shR', J.shR, 0.05, 0], ['shL', J.shL, -0.05, 0], ['tip', tip, 0, 0.06]];
    S.t = this.time;
    for (const [key, j, off, up] of pts) {
      const x = j.x + rx * off - ux * 0.05, y = j.y + up, z = j.z + rz * off - uz * 0.05, p = S[key];
      if (p && Math.hypot(x - p[0], y - p[1], z - p[2]) < 1.8) FX.slashLine(p[0], p[1], p[2], x, y, z, { color, width, life });
      S[key] = [x, y, z];
    }
  },
  renderMove() {
    const J = this.J;
    // the rim light carries the charge and the rush
    if (this.rushCharge > 0.02) this.fig.setRim(this.rushColor(), 1 + this.rushCharge * 1.8);
    else if (this.rush) this.fig.setRim(this.rushColor(), 1.5 + this.rushBonus * 0.05);
    if (this.vRimFlash > 0.01) this.fig.setRim('#ffffff', 1 + 2.4 * this.vRimFlash); // (Vee's air dash: her whole rim white for 2 frames, veemove.js SHEETS.airDash)
    const cable = (x0, y0, z0, x1, y1, z1, amp, ph, w, a) => { // a cable with a wave running down it
      const N = 14, dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, px = -dz / L, pz = dx / L;
      let lx = x0, ly = y0, lz = z0;
      for (let i = 1; i <= N; i++) {
        const u = i / N, off = amp * Math.sin(u * Math.PI) * Math.sin(u * 9 - ph), x = x0 + dx * u + px * off, y = y0 + dy * u + off * 0.6, z = z0 + dz * u + pz * off;
        FX.beamQuad(lx, ly, lz, x, y, z, w, '#cfefff', a); lx = x; ly = y; lz = z;
      }
    };
    if (this.hook) {
      const h = this.hook, u = h.back ? 1 - clamp01(h.t / h.T) : clamp01(h.t / h.T), x = lerp(J.haL.x, h.tx, u), y = lerp(J.haL.y, h.ty, u), z = lerp(J.haL.z, h.tz, u);
      cable(J.haL.x, J.haL.y, J.haL.z, x, y, z, h.back ? 0.3 * u + 0.08 : 0.35 * (1 - u) + 0.05, Time.real * (h.back ? 25 : 40), 0.02, h.miss ? 0.6 : 0.9); // a miss hangs slack on the way home
      FX.quad(T_GLOW, x, y, z, h.miss ? '#8a8290' : '#8ff4ff', 0.9, h.dry ? 0.1 : 0.16); FX.quad(T_STAR, x, y, z, '#ffffff', h.miss ? 0.5 : 0.9, 0.12);
    }
    if (this.yankLine && (this.yankLine.t -= 1 / 60) > 0 && this.yankLine.e.alive) { const c = this.yankLine.e.center; FX.beamQuad(J.haL.x, J.haL.y, J.haL.z, c[0], c[1], c[2], 0.024, '#cfefff', this.yankLine.t * 3); }
    if (this.grapple) {
      const g = this.grapple, sp = Math.hypot(this.vx, this.vy, this.vz);
      cable(J.haL.x, J.haL.y, J.haL.z, g.x, g.y, g.z, 0.02 + sp * 0.002, Time.real * 70, 0.024 + sp * 0.0006, 0.95); // taut, and trembling with the pull
      FX.quad(T_GLOW, g.x, g.y, g.z, '#8ff4ff', 0.6 + 0.3 * Math.sin(Time.real * 30), 0.22);
    }
    if (this.aiming && this.aim && this.aim.ok) FX.quad(T_GLOW, this.aim.x, this.aim.y, this.aim.z, '#8ff4ff', 0.7, 0.2);
    if (this.jumpCharging()) { // the jump's ring closes in on the feet as it winds; gold once Weight is in it
      const c = this.jumpCharge, t = this.jumpTier;
      const vee = this.hero === 'vee'; // (Vee: no ring on the floor, her rim white: never gold)
      if (!vee) FX.quad(T_GROUND_RING, this.x, this.y + 0.03, this.z, t ? COL.gold : '#e8f2ff', 0.3 + c * 0.5, 1.6 - c * 0.9 + t * 0.12, { thick: 0.07 + t * 0.015 });
      this.fig.setRim(t && !vee ? COL.gold : '#e8f2ff', 1 + c * 0.8 + softLv(t) * 0.3);
    }
    if (this.rushCharge > 0.02 && this.onGround && this.hero !== 'vee') {
      const c = this.rushCharge, col = this.rushBonus > 0 ? COL.gold : '#cfefff';
      FX.quad(T_GROUND_RING, this.x, this.y + 0.03, this.z, col, 0.35 + c * 0.5, 0.5 + c * 0.9 + softLv(this.rushBonus, 6) * 0.05, { thick: 0.08 });
    }
  },
});
