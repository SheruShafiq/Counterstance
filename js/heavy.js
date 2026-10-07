// ─── Counterstance · Clyde, the heavy: the shotgun (CS-222, GDD 3.7d; 2026-10-07) ────────────────────────────────────────────
// The user (2026-10-07): "My big fantasy is having a game that has a marraige between Modern Warfare 2019's gun play and feel, with
// Sifu's hand to hand combat mixed in and Apex's + Sojourns movement while having Hulks build ... if CLyde just could be esssentially
// DOom eternal, I'd be happy too"; "Doom's loop in third person sounds awesome, as long as our animations deliver". Played: the bodies
// loved, the kit not ("Clyde's kit as a whole is still nowhere near fun"), the shotgun "the most fun weapon he has". Then: "screw the
// weapon ladder, its a shotgun ladder. Make him all shotgun focused, the original idea I had, he boosts himself with shotgun, he jumps
// high by shooting underneath himself. Heck we can even give him the Doom eternal meat cleaver hook"; the shells for it "from the
// magzine". Behind Try options → Clyde → Kit → the heavy (rule 15: off by default; the gun as he is stays to compare). The mechanics
// first, then the animation (the user's order): the poses are placeholders.
//   THE SHOTGUN   LMB: his ladder is all shotguns (clyde.js: the pump, the double barrel, the drum, the howitzer, on the same rungs);
//                 each shot lights the roof, throws what it hits by its calibre, heads take 1.75×, a hit marker ticks; at point blank
//                 it shoves him back a step. R and the gold reload as ever
//   THE BLASTS    a shell from the magazine each (the user's pick: moving costs shots, the gold reload is the rhythm): Shift fires one
//                 behind him and it throws him forward (on the ground or in the air; whoever's behind takes it, whoever's in his path
//                 takes his shoulder); a jump in the air fires one under him and he rockets up (no shells: the plain dash, the double
//                 jump); Shift in a slide fires one behind and the slide takes off. Standing, Shift is the backstep, the dodge, as ever
//   THE MEATHOOK  the grapple at an enemy (X): the hook bites and reels him to them, fast, firing as he goes, to point blank (Doom
//                 Eternal's); at anything else the grapple as approved
//   THE SLIDE     C, Apex's (approved); sliding into someone knocks them up (Sojourn's); a jump out of a fast slide launches him
//   MELEE (Z)     by what's in reach: a finisher (down, pinned to a wall, or opened), the boot (someone in front), a prop (tap: kick it
//                 along the roof into their knees; hold: lift it, then LMB or Z throws it at the crosshair)
//   THE FINISHER  under half a second, never a lock-in (a dash, a jump or a parry cancel it): a wall behind them, the slam; else the
//                 hurl, thrown where you aim, a body that knocks down whoever it meets. It heals (Doom)
// Bodies that fly, skid, lie and splat: bodies.js.
'use strict';

const HV = {
  BOOST: 27, BOOST_T: 0.2, KEEP: 12,                // the blast behind him: the speed it throws him to (m/s), how long, what it leaves him with
  JUMP: 13.5,                                       // the blast under him: up at this
  RAM: 10, MOM: 12,                                 // a shoulder's damage, doubled at 12 m/s: momentum is damage
  SLIDE: 9, CAP: 24, LAUNCH_AT: 13, LAUNCH_V: 13.5, // a blast in a slide: what it adds, the cap; out of a slide faster than LAUNCH_AT, a jump goes up at LAUNCH_V
  HOOK: 34, HOOK_T: 1.1,                            // the meathook's reel (m/s) and how long it may take
  KICK_R: 2.6, KICK: 13,                            // the boot: its reach, the throw's speed (his own speed adds to it)
  FIN_R: 2.9, HEAL: 12,                             // a finisher's reach, and what it heals
  LIFT_R: 1.9, TAP: 0.22, THROW_V: 26,              // a prop: its reach; a tap's length (held longer: a lift); a throw's speed
  HEAD: 1.75,                                       // a head's share of a round
};
const _hV = new THREE.Vector3();

const Heavy = {
  init(P) {
    P.heavy = { carry: null, liftT: 0, liftK: 0, press: null, ctx: null, fin: null, slideHit: null, mk: 0, mkHead: false, mkKill: false, tickAt: -1 };
    const G = P.gun; if (G) { G.ladder = Gun.ladderOf(G.level, P); G.ammo = GUN_LADDER[G.ladder].mag; G.rel = 0; } // (his rungs are shotguns)
  },
  leave(P) { // put down: whoever he held drops, whatever he carried breaks where it is; the gun back to its own rungs
    const H = P.heavy; if (!H) return; this.release(P);
    const b = H.carry; if (b && b.alive && Breakables.list.includes(b)) Breakables.breakIt(b, 0, 1, false, true); // (what's already flying lands by itself: Props)
    if (['thrust', 'hFinish', 'meathook'].includes(P.state)) P.state = 'free'; P.heavy = null;
    const G = P.gun; if (G) { G.ladder = Gun.ladderOf(G.level, P); G.ammo = GUN_LADDER[G.ladder].mag; G.rel = 0; }
  },

  // ── a shell for a blast that moves him: from the magazine, as a shot is (the user's pick); the last one starts the reload ──
  shellFor(P) {
    const G = P.gun; if (!G || G.form || G.rel > 0 || G.ammo < 1) return false;
    G.ammo--; G.aimT = 0; if (G.ammo <= 0) Gun.startReload(P); return true;
  },
  // the blast itself: the flash, nine pellets the way it points (whoever's there takes them), the bang
  blastFx(P, ox, oy, oz, dx, dy, dz, snd) {
    const G = P.gun, d = Gun.stat(G, 'dmg');
    for (let i = 0; i < 9; i++) Gun.fire(P, { form: 'shotgun', kit: 'pump', from: [ox, oy, oz], dir: [dx + crand(-0.12, 0.12), dy + crand(-0.06, 0.06), dz + crand(-0.12, 0.12)], dmg: d * 0.8, push: 4, power: 1.2, wall: i % 3 === 0 ? 2 : 0, silent: true });
    FX.star(ox, oy, oz, 1.1, { color: '#fff2dc', life: 0.06, rot: crand(0, 3) }); FX.glow(ox, oy, oz, 1, '#ffd9a0', 0.08);
    FX.burst(ox, oy, oz, 16, { dir: [dx, dy, dz], spread: 0.45, speed: [8, 20], colors: ['#ffffff', '#ffd9a0', '#ff9a3a'], life: [0.05, 0.16] });
    this.muzzle([ox, oy, oz], 'double', true); Sound.say(snd); Sound.say('shot_shotgun', { pan: 0 });
  },

  // ── the frame (before the body's): the blasts, melee, a prop in his hands, the gun ──
  update(P, dt) {
    if (!P.heavy) this.init(P); const H = P.heavy;
    H.mk = Math.max(0, H.mk - dt);
    if (H.fin && P.state !== 'hFinish') this.release(P); // hit or cancelled out of a finisher: they drop
    if (P.state === 'slide' && Input.peek('dash', 0.1) && this.slideBlast(P)) Input.take('dash'); // (taken before the body reads it as a dash)
    if (!P.onGround && P.coyote <= 0 && P.state === 'free' && !P.wall && Input.peek('jump', 0.12) && !P.enemyStepTarget() && this.blastJump(P)) Input.take('jump'); // (before the double jump)
    this.melee(P, dt);
    if (H.carry) { // his hands are full: no gun; a click throws it
      this.carryTick(P, dt); Gun.aimRay(P);
      if (H.carry && Input.peek('attack', 0.2) && !Abilities.open) { Input.take('attack'); this.throwProp(P); }
    } else Gun.update(P, dt); // the gun as built: it reads its own presses
    H.liftK = approach(H.liftK, H.carry ? 1 : 0, dt * (H.carry ? 7 : 5));
    if (P.state === 'slide') this.slideHits(P); else H.slideHit = null;
  },

  // ── the blast behind him (Shift, through the body's dash: heroes' `dash` seam) ──
  thrust(P, mv) {
    const H = P.heavy; if (!H || P.state === 'hFinish' || P.state === 'meathook') return false;
    const moving = Math.hypot(mv[0], mv[1]) > 0.2; if (!moving && P.onGround) return false; // standing: the backstep, the dodge
    if (!this.shellFor(P)) return false; // no shell: the plain dash
    let dx = mv[0], dz = mv[1]; if (!moving) { const f = Cam.forward(_hV); dx = f.x; dz = f.z; } const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const pre = Math.hypot(P.vx, P.vz), sp = Math.max(HV.BOOST, pre + 6);
    P.thr = { dx, dz, pre, rams: new Set() }; P.vx = dx * sp; P.vz = dz * sp; P.vy = P.onGround ? 0 : Math.max(P.vy, 1);
    P.state = 'thrust'; P.stateT = 0; P.attack = null; P.dashCD = MV.DASH_CD; P.dashDir = [dx, dz]; P.preDashSpeed = pre; P.backstep = false; P.yaw = Math.atan2(dx, dz);
    P.anim.setProc(PROC_THRUST, 0.04); P.squash(0.86); // (in the air it isn't the air dash: he blasts as long as the shells last)
    const h = P.J.haR; this.blastFx(P, h.x - dx * 0.4, h.y, h.z - dz * 0.4, -dx, 0, -dz, 'blastBoost'); // the gun swung back, fired behind him
    Cam.kickDir(-dx, 0, -dz, 1.4); Cam.punchZoom(-0.04); Cam.addTrauma(0.18);
    FX.ring(P.x, P.y + 1, P.z, 0.2, 1.6, { color: '#ffb070', life: 0.2, thick: 0.08 });
    if (P.onGround) { FX.dust(P.x, P.y, P.z, 10, { dir: [-dx, -dz], speed: 7 }); FX.chips(P.x, P.y, P.z, { dir: [-dx, 0.35, -dz], n: 6, speed: [2, 8], size: [0.02, 0.06] }); }
    return true;
  },
  stateThrust(P, dt, mv) {
    const T = P.thr; if (!T) { P.state = 'free'; return; }
    const x0 = P.x, z0 = P.z; P.yaw = Math.atan2(T.dx, T.dz); P.vy = P.onGround ? 0 : Math.max(P.vy - 8 * dt, -2); // flat, as a dash is
    P.move(dt);
    if (Math.floor(P.stateT / 0.03) !== Math.floor((P.stateT - dt) / 0.03)) FX.ghost(P, '#ffb070', 0.22, 0.18);
    for (const e of Enemies.list) { // his shoulder: whoever's in the way flies, and he ploughs on
      if (!e.alive || e.state === 'spawn' || e.state === 'held' || T.rams.has(e) || Math.abs(e.y - P.y) > 1.6) continue;
      if (segDist2D(x0, z0, P.x, P.z, e.x, e.z) > e.r + 0.75) continue;
      T.rams.add(e); this.ram(P, e, Math.hypot(P.vx, P.vz), T.dx, T.dz);
    }
    for (const b of Breakables.list) if (b.alive && !b.carried && Math.abs(b.y - P.y) < 1.5 && segDist2D(x0, z0, P.x, P.z, b.x, b.z) < b.r + 0.6) Breakables.damage(b, 4, [T.dx, T.dz], true); // through the clutter
    if (Input.peek('jump', 0.1) && (P.onGround || P.coyote > 0)) { Input.take('jump'); P.state = 'free'; P.thr = null; const k = Math.max(13, T.pre); P.vx = T.dx * k; P.vz = T.dz * k; P.jump(MV.JUMP * 0.95); return; } // the dash's own rule: a jump keeps the speed
    if (!P.onGround && P.tryWallRun(mv)) { P.thr = null; return; }
    if (P.stateT >= HV.BOOST_T) { // momentum is sacred: never slower than it found him
      P.state = 'free'; const k = Math.max(HV.KEEP, T.pre); P.vx = T.dx * k; P.vz = T.dz * k; P.thr = null;
      if (P.onGround && P.sprint) { const s = Math.max(k, P.gaitSpeed()); P.vx = T.dx * s; P.vz = T.dz * s; }
    }
  },
  // ── the blast under him: a jump in the air (before the double jump: none without a shell) ──
  blastJump(P) {
    if (!this.shellFor(P)) return false;
    P.vy = Math.max(P.vy, HV.JUMP); P.jumpCut = true; P.squash(1.2); // (a blast is never cut short by letting go of jump)
    this.blastFx(P, P.x, P.y - 0.1, P.z, 0, -1, 0, 'blastJump');
    FX.ring(P.x, P.y, P.z, 0.2, 2, { color: '#ffb070', life: 0.25, thick: 0.08 }); FX.impactLines(P.x, P.y, P.z, { n: 8, len: [0.6, 1.6], dir: [0, -1, 0], spread: 0.7, life: 0.12, r0: 0.2 });
    const gy = World.groundAt(P.x, P.z, P.y); if (P.y - gy < 4) { FX.dust(P.x, gy, P.z, 12, { speed: 5 }); FX.ring(P.x, gy + 0.05, P.z, 0.2, 2.4, { color: '#ffd9a0', life: 0.3, thick: 0.06, ground: true }); }
    Cam.kickDir(0, -1, 0, 1.2); Cam.addTrauma(0.16);
    return true;
  },
  ram(P, e, sp, dx, dz) {
    const c = e.center, k = 1 + sp / HV.MOM, v = sp * 0.6 + 4;
    e.takeHit({ dmg: HV.RAM * k, dir: [dx, dz], power: 2.2, kind: 'impact', throw: [dx * v, 4.5, dz * v] });
    P.vx *= 0.8; P.vz *= 0.8; this.impact(P, e, 0.24 + Math.min(0.2, sp / 150), dx, dz, 0.04);
    FX.burst(c[0], c[1], c[2], 16, { dir: [dx, 0.2, dz], spread: 0.6, speed: [5, 14], colors: ['#ffffff', '#ffd9a0', '#ff9a3a'], life: [0.08, 0.25] });
    Sound.say('ramHit', { pan: panOf(e.x, e.z), k: Math.min(1, sp / 30) });
  },
  // what every blow of his sells, besides the body: a beat held, the body trembling, the camera along it, a star where it landed
  impact(P, e, trauma, dx, dz, stop) {
    const c = e.center, hs = Settings.get('hitstop');
    Time.freeze(stop * hs); e.freezeFor((stop + 0.03) * hs); e.shake(stop * hs + 0.02, 0.06, !e.onGround);
    FX.star(c[0], c[1], c[2], 1, { color: '#fff2dc', life: 0.08, rot: crand(0, 3) }); FX.ring(c[0], c[1], c[2], 0.2, 1.6, { color: '#ffd9a0', life: 0.16 });
    Cam.addTrauma(trauma); Cam.kickDir(dx, 0.1, dz, 0.7); e.sqAt = Time.real;
  },

  // ── the slide: Shift fires a blast behind and it takes off; whoever it meets goes up; a jump out of a fast one launches him ──
  slideBlast(P) {
    if (!this.shellFor(P)) return false;
    const s = Math.hypot(P.vx, P.vz) || 1, dx = P.vx / s, dz = P.vz / s, ns = Math.min(HV.CAP, Math.max(s + HV.SLIDE, 16));
    P.vx = dx * ns; P.vz = dz * ns;
    const h = P.J.haR; this.blastFx(P, h.x - dx * 0.4, h.y, h.z - dz * 0.4, -dx, -0.05, -dz, 'blastBoost'); Cam.kickDir(-dx, 0, -dz, 1); Cam.punchZoom(-0.03);
    const k = P.J.knR; for (let i = 0; i < 14; i++) FX.spark(k.x, P.y + 0.05, k.z, -dx * rand(4, 10) + rand(-2, 2), rand(0.5, 3), -dz * rand(4, 10) + rand(-2, 2), { color: '#ffd9a0', life: rand(0.15, 0.35) }); // off his knee (Vanquish's)
    return true;
  },
  slideHits(P) {
    const H = P.heavy, s = Math.hypot(P.vx, P.vz); if (s < 7) return;
    const hit = H.slideHit || (H.slideHit = new Set()), dx = P.vx / s, dz = P.vz / s;
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn' || e.state === 'held' || hit.has(e) || Math.abs(e.y - P.y) > 1.2) continue;
      const ex = e.x - P.x, ez = e.z - P.z, d = Math.hypot(ex, ez); if (d > e.r + 0.9 || ex * dx + ez * dz < -0.2) continue;
      hit.add(e); const k = 1 + s / HV.MOM;
      e.takeHit({ dmg: 7 * k, dir: [dx, dz], power: 1.8, kind: 'impact', throw: [dx * s * 0.3, 9, dz * s * 0.3] }); // up they go (Sojourn's, since 2026-06-30)
      this.impact(P, e, 0.14, dx, dz, 0.03); FX.dust(e.x, e.y, e.z, 8, { speed: 3, up: 2 });
      Sound.say('slideHit', { pan: panOf(e.x, e.z) });
    }
  },
  slideJump(P, s) {
    if (s < HV.LAUNCH_AT) return; P.vy = Math.max(P.vy, HV.LAUNCH_V); // (the body's slide-jump has already kept the speed)
    Sound.say('slideLaunch'); FX.ring(P.x, P.y + 0.05, P.z, 0.2, 2.2, { color: '#ffb070', life: 0.25, thick: 0.06, ground: true }); FX.dust(P.x, P.y, P.z, 10, { speed: 4, up: 1 }); Cam.kickDir(0, -1, 0, 0.8);
  },

  // ── the meathook (Doom Eternal's): the grapple at an enemy reels him to them, fast, to point blank, firing as he goes (movement.js
  // asks, through heroes' `meathook` seam, when the hook bites an enemy) ──
  meathook(P, e) {
    if (['dead', 'release', 'gather', 'strain', 'hurt', 'iai', 'mantle', 'hFinish'].includes(P.state)) return false;
    P.leaveMoveState(); if (P.state === 'attack') P.attack = null;
    P.state = 'meathook'; P.stateT = 0; P.meat = { e }; P.onGround = false; P.vy = Math.max(P.vy, 2);
    P.anim.setProc(PROC_THRUST, 0.05); Sound.say('meathook'); Cam.punchZoom(-0.05); Cam.addTrauma(0.12);
    const c = e.center; FX.impactLines(c[0], c[1], c[2], { n: 8, len: [0.3, 0.9], life: 0.12, r0: 0.1, color: '#ffd9a0' }); FX.star(c[0], c[1], c[2], 0.7, { color: '#ffd9a0', life: 0.15 });
    return true;
  },
  stateMeathook(P, dt, mv) {
    const M = P.meat, e = M && M.e; if (!e || !e.alive || P.stateT > HV.HOOK_T) { P.state = 'free'; P.meat = null; return; }
    const c = e.center, dx = c[0] - P.x, dy = c[1] - (P.y + 1.1), dz = c[2] - P.z, d = Math.hypot(dx, dy, dz) || 1, flat = Math.hypot(dx, dz) || 1;
    if (Input.peek('jump', 0.1) && P.stateT > 0.08) { Input.take('jump'); P.state = 'free'; P.meat = null; P.vy = Math.max(P.vy, 8); P.flipT = 0.0001; Sound.say('grappleHop'); return; } // off the line, over them
    if (flat - e.r < 1.4) { P.state = 'free'; P.meat = null; P.vx *= 0.08; P.vz *= 0.08; P.vy = Math.min(P.vy, 2); Cam.addTrauma(0.1); return; } // there: point blank, at arm's length
    P.vx = dx / d * HV.HOOK; P.vy = dy / d * HV.HOOK + 1; P.vz = dz / d * HV.HOOK; P.faceTo(c[0], c[2]); P.move(dt);
    const h = P.J.haL; FX.slashLine(h.x, h.y, h.z, c[0], c[1], c[2], { color: '#ffd9a0', width: 0.02, life: 0.03 }); // the line, taut
    if (Math.floor(P.stateT / 0.04) !== Math.floor((P.stateT - dt) / 0.04)) FX.ghost(P, '#ffd9a0', 0.25, 0.18);
  },

  // ── melee (its own key): by what's in reach; the HUD shows which ──
  canMelee(P) { const s = P.state; return ['free', 'dash', 'slide', 'thrust', 'wallrun', 'launch'].includes(s) || (s === 'attack' && P.attack && P.attack.t >= P.attack.def.cancel); },
  what(P) {
    const H = P.heavy; if (H.carry) return { k: 'throw' };
    if (!this.canMelee(P)) return null;
    const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); let fin = null, fd = 1e9, kick = null, kd = 1e9;
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn' || e.state === 'held' || Math.abs(e.y - P.y) > 1.6) continue;
      const dx = e.x - P.x, dz = e.z - P.z, dd = Math.hypot(dx, dz), d = dd - e.r, front = (dx * fx + dz * fz) / (dd || 1);
      const open = (e.isDown && e.isDown()) || e.state === 'broken' || (e.remote && e.netBroken);
      if (open && d < HV.FIN_R && front > -0.3) { if (d < fd) { fd = d; fin = e; } }
      else if (!open && e.state !== 'flung' && d < HV.KICK_R && front > 0.35 && d < kd) { kd = d; kick = e; }
    }
    if (fin) return { k: 'finish', e: fin };
    if (kick) return { k: 'kick', e: kick };
    let prop = null, pd = HV.LIFT_R;
    for (const b of Breakables.list) { if (!b.alive || b.carried || Math.abs(b.y - P.y) > 1) continue; const d = Math.hypot(b.x - P.x, b.z - P.z) - b.r; if (d < pd) { pd = d; prop = b; } }
    return prop ? { k: 'prop', b: prop } : null;
  },
  melee(P, dt) {
    const H = P.heavy; H.ctx = this.what(P);
    if (H.press) { // a press by a prop: a tap kicks it, a hold lifts it
      const held = Input.held('melee'); H.press.t += dt;
      if (!held || H.press.t >= HV.TAP) { const b = H.press.b; H.press = null; if (b.alive && !b.carried && this.canMelee(P)) { if (held) this.lift(P, b); else this.kickProp(P, b); } }
      return;
    }
    if (!Input.peek('melee', 0.15)) return;
    const w = H.ctx; if (!w && !this.canMelee(P)) return; // (kept a moment, until he can)
    Input.take('melee');
    if (!w) return this.kick(P, null); // nothing in reach: the boot at the air
    if (w.k === 'throw') this.throwProp(P);
    else if (w.k === 'finish') this.finish(P, w.e);
    else if (w.k === 'kick') this.kick(P, w.e);
    else H.press = { b: w.b, t: 0 };
  },

  // ── the boot: a front kick that throws them (into the others, a wall, off the roof), harder the faster he came in ──
  kick(P, e) {
    if (P.state === 'slide') P.endSlide(); P.leaveMoveState();
    const speed = Math.hypot(P.vx, P.vz); P.startAttack('hKick', null);
    if (e) { P.faceTo(e.x, e.z); P.attack.lungeV = clamp((Math.hypot(e.x - P.x, e.z - P.z) - e.r - 0.95) / 0.1, 0, 14) + 1; }
    P.attack.speed0 = speed; P.attack.dmgK = 1 + speed / HV.MOM;
  },
  kickThrow(P, e, at) { const v = HV.KICK + (at.speed0 || 0) * 0.6, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); return [fx * v, 3.5, fz * v]; },
  kickHit(P, e, at) {
    const f = P.J.ftR, c = e.center, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
    FX.star(f.x, f.y, f.z, 1.1, { color: '#fff2dc', life: 0.07, rot: crand(0, 3) }); FX.ring(c[0], c[1], c[2], 0.2, 1.8, { color: '#ffd9a0', life: 0.18 });
    FX.burst(c[0], c[1], c[2], 18, { dir: [fx, 0.25, fz], spread: 0.5, speed: [6, 16], colors: ['#ffffff', '#ffd9a0'], life: [0.08, 0.22] }); FX.dust(c[0], e.y + 0.6, c[2], 8, { dir: [fx, fz], speed: 5 });
    Cam.addTrauma(0.22);
  },

  // ── the finisher: a wall behind them, the slam; else the hurl. It heals ──
  finish(P, e) {
    const boss = !!(e.cfg.boss || (e.opts && e.opts.boss)); let dx = e.x - P.x, dz = e.z - P.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    if (P.state === 'slide') P.endSlide(); P.leaveMoveState(); P.stopSprint();
    const wh = boss ? null : World.raycast(e.x, e.y + 1, e.z, dx, 0, dz, 3);
    P.state = 'hFinish'; P.stateT = 0; P.attack = null; P.vx = P.vz = 0; P.faceTo(e.x, e.z);
    P.fin = { e, kind: boss ? 'boss' : wh ? 'slam' : 'hurl', dx, dz, wall: wh ? wh.d : 0, x0: e.x, y0: e.y, z0: e.z, px: P.x, pz: P.z, done: false };
    P.heavy.fin = P.fin; if (!boss) e.hold();
    P.anim.play(P.fin.kind === 'slam' ? A.hSlam : A.hHurl, 1); Sound.say('finGrab'); Cam.punchZoom(0.03);
    const h = P.J.haL; FX.star(h.x, h.y, h.z, 0.6, { color: '#fff2dc', life: 0.06 }); FX.glow(h.x, h.y, h.z, 0.6, '#ffd9a0', 0.08);
  },
  stateFinish(P, dt, mv) {
    const F = P.fin; if (!F) { P.state = 'free'; return; }
    const e = F.e, t = P.stateT;
    if (P.parryWin > 0 || Input.peek('jump', 0.05)) return this.cancelFinish(P); // never a lock-in
    if (Input.peek('dash', 0.08)) { Input.take('dash'); this.cancelFinish(P); P.startDash(mv); return; }
    P.vx = P.vz = 0; P.gravity(dt); P.move(dt);
    if (!F.done && (!e.alive || (F.kind !== 'boss' && e.state !== 'held'))) { F.done = true; }
    if (!F.done) {
      const gx = P.x + F.dx * (0.85 + e.r), gz = P.z + F.dz * (0.85 + e.r); e.yaw = Math.atan2(P.x - e.x, P.z - e.z);
      if (F.kind === 'hurl') {
        const u1 = Ease.outCubic(clamp01(t / 0.09)), u2 = Ease.outCubic(clamp01((t - 0.09) / 0.13));
        if (e.state === 'held') { e.x = lerp(F.x0, gx, u1); e.z = lerp(F.z0, gz, u1); e.y = lerp(F.y0, P.y + 0.12, u1) + 0.65 * u2; }
        if (t >= 0.31) this.hurl(P, F);
      } else if (F.kind === 'slam') {
        const u1 = Ease.outCubic(clamp01(t / 0.09)), u2 = Ease.inCubic(clamp01((t - 0.09) / 0.11)), wx = F.x0 + F.dx * Math.max(0, F.wall - e.r - 0.05), wz = F.z0 + F.dz * Math.max(0, F.wall - e.r - 0.05);
        if (e.state === 'held') { const ax = lerp(F.x0, gx, u1), az = lerp(F.z0, gz, u1); e.x = lerp(ax, wx, u2); e.z = lerp(az, wz, u2); e.y = F.y0 + 0.15 * u1; }
        P.x = lerp(F.px, F.px + F.dx * Math.max(0, F.wall - 0.6), Ease.inCubic(clamp01((t - 0.09) / 0.11))); P.z = lerp(F.pz, F.pz + F.dz * Math.max(0, F.wall - 0.6), Ease.inCubic(clamp01((t - 0.09) / 0.11)));
        if (t >= 0.2) this.slam(P, F);
      } else if (t >= 0.14) this.bossBlast(P, F);
    }
    if (t >= (F.kind === 'slam' ? 0.42 : 0.48)) { P.state = 'free'; P.fin = null; P.heavy.fin = null; }
  },
  // what a finisher pays: health (Doom's glory kill)
  paid(P, e) { P.gainHp(HV.HEAL); FX.ring(P.x, P.y + 1, P.z, 0.2, 1.3, { color: '#ffd28a', life: 0.3, thick: 0.05 }); FX.text(P.x, P.y + 2.3, P.z, `+${HV.HEAL}`, { size: 15, color: '#ffd28a', life: 0.8, pop: 1.3 }); },
  hurl(P, F) {
    const e = F.e; F.done = true; const a = Gun.aimRay(P), c = e.center;
    let dx = a.x - c[0], dy = a.y - c[1], dz = a.z - c[2]; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    if (dx * F.dx + dz * F.dz < 0.2) { dx = F.dx; dz = F.dz; dy = 0.1; } // aimed back at himself: on the way he faces
    const v = 22, mercy = e.faction !== 'alien';
    e.state = 'free'; e.noPhys = false; // (out of his hand)
    e.takeHit({ dmg: e.hp + 5, dir: [dx, dz], power: 3, kind: 'finisher', throw: [dx * v, Math.max(3, dy * v + 3), dz * v] });
    this.finFx(P, e, dx, dz, mercy, 'finHurl'); this.paid(P, e);
  },
  slam(P, F) {
    const e = F.e; F.done = true; const mercy = e.faction !== 'alien';
    e.state = 'free'; e.noPhys = false;
    e.takeHit({ dmg: e.hp + 5, dir: [F.dx, F.dz], power: 3, kind: 'finisher', throw: [F.dx * 12, 0.5, F.dz * 12] }); // into the wall: a splat (bodies.js), not through it
    this.finFx(P, e, F.dx, F.dz, mercy, 'finSlam'); this.paid(P, e);
  },
  bossBlast(P, F) { // a boss isn't lifted: a point-blank blast instead, a share of its health
    const e = F.e; F.done = true; if (!e.alive) return;
    e.takeHit({ dmg: e.maxHp * 0.15, dir: [F.dx, F.dz], power: 3, kind: 'finisher' });
    this.finFx(P, e, F.dx, F.dz, false, 'finSlam'); this.paid(P, e);
  },
  finFx(P, e, dx, dz, mercy, snd) {
    const c = e.center, hs = Settings.get('hitstop');
    Time.freeze(0.07 * hs); Cam.addTrauma(mercy ? 0.3 : 0.5); Cam.kickDir(dx, 0.1, dz, 1); Cam.snapKick(1, 0, 0.03);
    FX.impactFrame(c[0], c[1], c[2], { dur: 0.07, mode: 'parry', color: mercy ? '#cfefff' : COL.gold, style: 'ring' }); FX.zoomBlur(c[0], c[1], c[2], 0.4);
    FX.burst(c[0], c[1], c[2], 26, { dir: [dx, 0.3, dz], spread: 0.6, speed: [6, 18], colors: ['#ffffff', mercy ? '#cfefff' : '#ffd9a0'], life: [0.1, 0.3] });
    if (!mercy) FX.ink(c[0], c[1], c[2], 60, { dir: [dx, 0.5, dz], spread: 1.3, speed: [4, 14], size: [0.04, 0.13], color: BLOOD, accent: BLOOD_HI }); // an alien: torn (GDD 3.5)
    Sound.say(snd, { pan: panOf(e.x, e.z) }); Touch.haptic('finisher');
  },
  cancelFinish(P) { this.release(P); P.state = 'free'; P.fin = null; },
  release(P) { // whoever he held drops where they are
    const H = P.heavy, F = H && H.fin; if (!F) return; H.fin = null; P.fin = null;
    const e = F.e; if (!F.done && e.alive && e.state === 'held') { e.state = 'free'; e.noPhys = false; e.fling(F.dx * 2, 2.5, F.dz * 2); }
  },

  // ── props: a tap kicks one along the roof into their knees (Sifu's table); a hold lifts it over his head (Hulk's). In flight they're
  // the clutter's own (Props, bodies.js): whoever one meets takes it, and it breaks where it lands ──
  lift(P, b) {
    Props.take(b); const H = P.heavy; H.carry = b; H.liftT = 0; H.from = [b.x, b.y, b.z];
    Sound.say('propLift'); FX.dust(b.x, b.y, b.z, 6, { speed: 2 }); Cam.addTrauma(0.06);
  },
  carryTick(P, dt) {
    const H = P.heavy, b = H.carry;
    if (!b.alive || !Breakables.list.includes(b)) { H.carry = null; return; } // (broken, or the fight started over)
    if (P.parryWin > 0 || P.state === 'hurt' || P.state === 'dead' || P.state === 'hFinish') return this.drop(P); // a parry (always yours) or a blow: it falls
    H.liftT += dt; const k = Ease.outCubic(clamp01(H.liftT / 0.25)), fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
    b.x = lerp(H.from[0], P.x + fx * 0.15, k); b.z = lerp(H.from[2], P.z + fz * 0.15, k); b.y = lerp(H.from[1], P.y + 2.05 * (P.scale || 1), k);
    b.g.position.set(b.x, b.y, b.z); b.g.rotation.set(0, P.yaw, 0);
    if (H.liftT > 0.2 && P.onGround && Math.hypot(P.vx, P.vz) > 1 && chance(dt * 3)) b.g.rotation.z = crand(-0.04, 0.04); // it sways with his steps
  },
  drop(P) { const H = P.heavy, b = H.carry; if (!b) return; H.carry = null; Props.launch(b, P.vx * 0.5, 0, P.vz * 0.5, { dropped: true, spin: [crand(-3, 3), crand(-3, 3)] }); },
  throwProp(P) {
    const H = P.heavy, b = H.carry; if (!b) return; H.carry = null;
    const a = Gun.aimRay(P), h = b.K.s[1], sx = b.x, sy = b.y + h * 0.5, sz = b.z;
    let dx = a.x - sx, dy = a.y - sy, dz = a.z - sz; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    Props.launch(b, dx * HV.THROW_V, dy * HV.THROW_V + Math.min(2.5, L * 0.08), dz * HV.THROW_V, { spin: [crand(-9, 9), crand(-6, 6)] });
    P.anim.playOverlay(A.hToss); Sound.say('propThrow'); Cam.kickDir(dx, 0, dz, 0.5); Cam.addTrauma(0.08);
  },
  kickProp(P, b) {
    const f = Cam.forward(_hV), L = Math.hypot(f.x, f.z) || 1, dx = f.x / L, dz = f.z / L;
    P.faceTo(b.x, b.z); P.startAttack('hKick', null); P.faceTo(b.x, b.z); P.attack.lungeV = 0;
    b.y += 0.05; Props.launch(b, dx * 17, 2.5, dz * 17, { kicked: true, spin: [crand(-6, 6), crand(-12, 12)] }); // low along the roof: into their knees
    Sound.say('propKick', { pan: panOf(b.x, b.z) }); FX.dust(b.x, b.y, b.z, 8, { dir: [dx, dz], speed: 4 }); Cam.addTrauma(0.1);
  },

  // ── the gun's weight (clyde.js asks when he's the heavy): light, the throw by calibre, heads, the marker ──
  muzzle(m, form, brk) { if (FX.dark > 0) return; FX.keyLight(m[0], m[1], m[2], (brk ? 0.95 : { shotgun: 1.05, sniper: 0.9, dome: 0.3, spree: 0.3 }[form] || 0.6) * Settings.get('flashes'), '#ffcf98'); }, // a parry's dark stays dark (rule 3)
  shotThrow(form, brk, dx, dz, dist) {
    if (brk) return [dx * 9, 3, dz * 9];
    const near = clamp01(1 - (dist - 6) / 8), K = { shotgun: 1.6, pump: 1.6, double: 1.25, drum: 0.9, howitzer: 1.2 }[form]; // a pellet's share: a blast's add up close in (the double's eighteen, the drum's six again and again: a juggle)
    if (K) { const k = K * near; return [dx * k, 0.5 * k, dz * k]; }
    if (form === 'sniper') return [dx * 10, 3, dz * 10];
    if (form === 'dome' || form === 'spree') return [dx * 0.6, 0.2, dz * 0.6];
    return [dx * 1.2, 0.3, dz * 1.2]; // a pistol round: a shove (a flying body takes it, the standing barely)
  },
  // the howitzer's shell bursting where it landed: whoever's near thrown out of it, the clutter and the walls with it
  burst(P, x, y, z, R, brk) {
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn' || e.state === 'held') continue; const c = e.center, dx = c[0] - x, dz = c[2] - z, d = Math.hypot(dx, c[1] - y, dz); if (d > R + e.r) continue;
      const k = 1 - d / (R + e.r), L = Math.hypot(dx, dz) || 1;
      e.takeHit({ dmg: (18 + 22 * k) * (brk ? 1.4 : 1), dir: [dx / L, dz / L], power: 2.4, kind: 'blast', throw: [dx / L * (6 + 10 * k), 5 + 5 * k, dz / L * (6 + 10 * k)] });
    }
    Breakables.blast(x, y, z, R, 4); Destruct.hit(x, y, z, R * 0.5, 5);
    FX.ring(x, y, z, 0.2, R * 1.2, { color: '#ff9a5a', life: 0.3, thick: 0.1 }); FX.burst(x, y, z, 40, { speed: [6, 18], colors: ['#ffffff', '#ffd9a0', '#ff6a3a'], life: [0.1, 0.4] }); FX.glow(x, y, z, R * 0.8, '#ff9a5a', 0.15);
    FX.dust(x, y, z, 16, { speed: 6, size: [0.3, 0.8], up: 2 }); FX.shockwave(x, y, z, 0.6, 1.2); if (FX.dark <= 0) FX.keyLight(x, y, z, 1.6 * Settings.get('flashes'), '#ffb070');
    const dd = Math.hypot(x - P.x, z - P.z); Cam.addTrauma(Math.max(0.12, 0.5 - dd * 0.02)); Sound.say('blast', { pan: panOf(x, z) });
  },
  isHead(e, y) { return !e.inBody() && y > e.y + e.h * 0.8; },
  marker(P, e, head) {
    const H = P.heavy; if (!H) return; H.mk = 0.2; H.mkHead = head; H.mkKill = !e.alive;
    if (H.tickAt === P.time) return; H.tickAt = P.time; // (one tick a step: a shotgun blast is one)
    Sound.say(!e.alive ? 'killTick' : head ? 'headTick' : 'hitTick');
  },

  // ── his body: the gun's hold, a prop held over his head, the gun's kick leaning him back ──
  pose(P, p, dt) {
    Gun.pose(P, p, dt); const H = P.heavy; if (!H) return;
    const k = Ease.inOutSine(H.liftK); if (k > 0) { const C = A.H_CARRY; for (const c of ['rR', 'aR', 'yR', 'rL', 'aL', 'yL', 'bY', 'bP', 'lY', 'lP', 'grip', 'hdP']) p[c] = lerp(p[c], C[c], k); p.lean = lerp(p.lean, C.lean, k * 0.6); }
    const g = P.gun && P.gun.kick; if (g > 0) { p.lean -= 0.06 * g; p.hz = (p.hz || 0) - 0.02 * g; } // the shot's weight goes into him
  },
  render(ent) {
    Gun.place(ent, ent === Player ? Gun.held(ent.gun) : ent.gunForm); hideBlade(ent);
    if (ent.heavy && ent.heavy.liftK > 0.3 && ent.fig && ent.fig.guns) for (const k in ent.fig.guns) ent.fig.guns[k].visible = false; // both hands on what he's lifting
    if (ent === Player && ent.gun && ent.gun.dome) Gun.domeDraw(ent);
    const f = ent.fig, eyes = ent === Player && !!ent.fpp; if (f) f.setHeadVisible(!eyes);
    if (ent.ribbons && ent.ribbons.hair) ent.ribbons.hair.mesh.visible = !eyes && ent.visible !== false && (!f || f.ribbonOn('hair'));
  },
  // ── the HUD: the gun's (crosshair, the shells, the ladder), the hit marker, what melee will do and on whom ──
  hud(ctx, W, H0, s, proj) {
    Gun.hud(ctx, W, H0, s, proj);
    const P = Player, H = P.heavy; if (!H || P.state === 'dead') return;
    const cx = W / 2, cy = H0 / 2; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 3 * s;
    if (H.mk > 0) { // the hit marker: four ticks round the crosshair (gold on a head, red and wider on a kill)
      const a = H.mk / 0.2, g = (H.mkKill ? 9 : 7) * s, l = (H.mkKill ? 7 : 5) * s; ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.strokeStyle = H.mkKill ? '#ff4a3a' : H.mkHead ? '#ffd28a' : '#ffffff'; ctx.lineWidth = (H.mkKill ? 2.4 : 1.8) * s; ctx.beginPath();
      for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.moveTo(cx + sx * g, cy + sy * g); ctx.lineTo(cx + sx * (g + l), cy + sy * (g + l)); } ctx.stroke(); ctx.globalAlpha = 1;
    }
    const w = H.ctx; if (w && P.state !== 'hFinish') { // what melee does now, and on whom
      const L = Input.label('melee'), txt = { finish: `${L} · FINISH`, kick: `${L} · BOOT`, prop: `${L} · KICK · HOLD: LIFT`, throw: `${L} OR CLICK · THROW` }[w.k];
      ctx.textAlign = 'center'; ctx.font = `${9 * s}px ${FONT.mono}`; ctx.fillStyle = w.k === 'finish' ? '#ffd28a' : '#e8e0d8'; ctx.fillText(txt, cx, cy - 22 * s);
      const t = w.e || w.b; if (t) { const q = proj(t.x, (t.y || 0) + (w.e ? (w.e.isDown && w.e.isDown() ? 0.6 : t.h * 0.62) : t.h + 0.3), t.z); if (q) { const r = 8 * s; ctx.strokeStyle = w.k === 'finish' ? '#ffd28a' : 'rgba(232,224,216,0.8)'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(q[0], q[1] - r); ctx.lineTo(q[0] + r, q[1]); ctx.lineTo(q[0], q[1] + r); ctx.lineTo(q[0] - r, q[1]); ctx.closePath(); ctx.stroke(); } }
    }
    ctx.restore();
  },
};

// ── the poses (placeholders: the mechanics first, then the animation pass) ──
// The thrust: low, leaning into it, a leg trailing (the flames are the calves' and elbows'); the boot: a push kick, the heel driven
// through with the hips; the finisher with his free hand (the left; the gun stays in the right): the grab, the lift, the hurl, the
// slam into a wall; a prop held over his head, and thrown
A.H_THRUST = PD({ hy: -0.16, hz: 0.08, lean: 26, hdP: -10, rR: 0.32, aR: 60, yR: -0.3, bY: 0, bP: -40, bR: 90, rL: 0.34, aL: -60, yL: -0.32, grip: 0, fRx: 0.14, fRz: -0.38, fRy: 0.18, fLx: -0.13, fLz: 0.28 });
const PROC_THRUST = procStatic(A.H_THRUST);
A.hKick = clip(0.48, [
  K(0.07, PD({ hy: -0.04, lean: -6, hdP: 4, rR: 0.36, aR: 40, yR: -0.12, bY: 0, bP: 4, bR: 90, rL: 0.3, aL: -60, yL: -0.24, grip: 0, fRx: 0.1, fRz: 0.28, fRy: 0.62, fLx: -0.14, fLz: -0.12 }), 'outQuad'),
  K(0.13, PD({ hy: -0.02, hz: 0.06, lean: -22, hdP: 10, rR: 0.42, aR: 34, yR: -0.04, bY: 0, bP: 4, bR: 90, rL: 0.32, aL: -80, yL: -0.18, grip: 0, fRx: 0.06, fRz: 0.95, fRy: 0.78, fLx: -0.12, fLz: -0.24, sq: 0.95 }), 'snap', 1),
  K(0.27, PD({ hy: -0.03, hz: 0.05, lean: -18, hdP: 8, rR: 0.42, aR: 34, yR: -0.04, bY: 0, bP: 4, bR: 90, rL: 0.32, aL: -80, yL: -0.18, grip: 0, fRx: 0.07, fRz: 0.82, fRy: 0.66, fLx: -0.12, fLz: -0.24 }), 'outBackSoft'),
  K(0.48, A.STANCE, 'inOutSine', 0.5),
]);
A.H_GRAB = PD({ hy: -0.1, hz: 0.06, lean: 12, yaw: 10, cYaw: 8, hdP: 6, rR: 0.28, aR: 55, yR: -0.42, bY: 30, bP: -50, bR: 90, rL: 0.52, aL: -6, yL: -0.12, grip: 0, fRx: 0.16, fRz: -0.22, fLx: -0.14, fLz: 0.3 });
A.H_LIFT = PD({ hy: -0.16, hz: -0.02, lean: -8, yaw: 6, cYaw: 4, hdP: -14, rR: 0.28, aR: 55, yR: -0.42, bY: 30, bP: -50, bR: 90, rL: 0.42, aL: -4, yL: 0.3, grip: 0, fRx: 0.17, fRz: -0.24, fLx: -0.15, fLz: 0.3 });
A.H_HURL = PD({ hy: -0.12, hz: 0.12, lean: 20, yaw: -22, cYaw: -16, hdP: 8, rR: 0.3, aR: 70, yR: -0.36, bY: 40, bP: -50, bR: 90, rL: 0.48, aL: 12, yL: -0.02, grip: 0, fRx: 0.16, fRz: -0.36, fRy: 0.08, fLx: -0.14, fLz: 0.38 });
A.H_SLAM = PD({ hy: -0.14, hz: 0.16, lean: 24, yaw: 4, cYaw: 2, hdP: 6, rR: 0.28, aR: 60, yR: -0.4, bY: 30, bP: -50, bR: 90, rL: 0.56, aL: -2, yL: -0.08, grip: 0, fRx: 0.15, fRz: -0.42, fRy: 0.05, fLx: -0.14, fLz: 0.42 });
A.hHurl = clip(0.5, [K(0.09, A.H_GRAB, 'outQuad'), K(0.22, A.H_LIFT, 'outCubic'), K(0.31, A.H_HURL, 'snap', 1), K(0.5, A.STANCE, 'inOutSine', 0.5)]);
A.hSlam = clip(0.44, [K(0.09, A.H_GRAB, 'outQuad'), K(0.2, A.H_SLAM, 'snap', 1), K(0.3, A.H_SLAM, 'linear'), K(0.44, A.STANCE, 'inOutSine', 0.5)]);
A.H_CARRY = PD({ lean: -4, hdP: -8, rR: 0.2, aR: 30, yR: 0.46, bY: 0, bP: 60, bR: 90, rL: 0.2, aL: -30, yL: 0.46, lY: 0, lP: 60, grip: 0 });
A.hToss = clip(0.36, [K(0.06, PD({ lean: -10, hdP: -6, rR: 0.16, aR: 30, yR: 0.48, bY: 0, bP: 70, bR: 90, rL: 0.16, aL: -30, yL: 0.48, lY: 0, lP: 70, grip: 0 }), 'outQuad'), K(0.13, PD({ lean: 18, hdP: 8, rR: 0.45, aR: 12, yR: 0.02, bY: 0, bP: 0, bR: 90, rL: 0.45, aL: -12, yL: 0.02, lY: 0, lP: 0, grip: 0 }), 'snap', 1), K(0.36, PD({ lean: 6, rR: 0.4, aR: 20, yR: -0.2, bY: 0, bP: -20, bR: 90, rL: 0.4, aL: -20, yL: -0.2, grip: 0 }), 'inOutSine')]);
ATTACKS.hKick = { clip: 'hKick', active: [0.1, 0.19], range: 2.7, half: 55, dmg: 14, lunge: 3, cancel: 0.3, power: 2.4, stop: 0.065, cut: 0, guardBreak: true, kind: 'impact', blunt: true, snd: 'gunKick', hitSnd: 'bootHit', hitY: (P) => P.J.ftR.y, throwAt: (P, e, at) => Heavy.kickThrow(P, e, at), onHit: (P, e, at) => Heavy.kickHit(P, e, at) };

// ── the kit (heroes.js): Clyde, the heavy; Player.def routes to it when Try options → Clyde → Kit says so ──
defineHero('clydeHeavy', {
  ...HEROES.clyde, id: 'clyde', name: 'Clyde',
  reset: (P) => { Gun.init(P); if (P.def === HEROES.clydeHeavy) Heavy.init(P); else P.heavy = null; }, // (every hero's reset runs at a fresh start: his state only while he's the one played)
  enter: (P) => { if (!P.gun) Gun.init(P); Heavy.init(P); Sound.prebake(Sound.GUN_SOUNDS); },
  leave: (P) => { Heavy.leave(P); HEROES.clyde.leave(P); },
  preUpdate: (P, dt) => Heavy.update(P, dt),
  pose: (P, p, dt) => Heavy.pose(P, p, dt),
  render: (ent) => Heavy.render(ent),
  hud: (ctx, W, H, s, proj) => Heavy.hud(ctx, W, H, s, proj),
  dash: (P, mv) => Heavy.thrust(P, mv), // Shift: a blast behind him (a shell)
  slideJump: (P, s) => Heavy.slideJump(P, s),
  meathook: (P, e) => Heavy.meathook(P, e), // the grapple at an enemy: reeled to them
  states: { ...HEROES.clyde.states, thrust: (P, dt, mv) => Heavy.stateThrust(P, dt, mv), hFinish: (P, dt, mv) => Heavy.stateFinish(P, dt, mv), meathook: (P, dt, mv) => Heavy.stateMeathook(P, dt, mv) },
});
