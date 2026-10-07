// ─── Counterstance · Clyde, the heavy: a first playable (CS-222, GDD 3.7d; 2026-10-07) ─────────────────────────────────────
// The user (2026-10-07): "My big fantasy is having a game that has a marraige between Modern Warfare 2019's gun play and feel, with
// Sifu's hand to hand combat mixed in and Apex's + Sojourns movement while having Hulks build ... if CLyde just could be esssentially
// DOom eternal, I'd be happy too"; then "Doom's loop in third person sounds awesome, as long as our animations deliver", "I like the
// idea of a dedicated melee button though for sure" and "lets get building, Iam very curious to see what this feels like".
// Doom Eternal's loop played in third person: a heavy gunner driven by thrusters, fuelled by the impact of whatever he hits (GDD 3.7d
// has the why of each piece). Behind Try options → Clyde → Kit → the heavy (rule 15: off by default; the gun as he is stays to compare).
// The mechanics first, then the animation (the user's order): the poses here are placeholders.
//   THE BURN      three thruster charges (pips under the crosshair). Spent by the thrust and the slide's boost; refilled by impact (his
//                 reactor drinks the shock, as an F1 car's KERS does a braking): a boot, a ram, a slide hit, a thrown prop, a parry, a
//                 kill close by, a finisher; and slowly on its own, so he's never stranded
//   THE THRUST    Shift with burn: a burst any way, on the ground or in the air, as many as the burn allows; whoever's in the path
//                 takes his shoulder and flies (momentum is damage), and he ploughs on. No burn: the plain dash. Standing: the backstep,
//                 the dodge, as ever
//   THE SLIDE     C is Apex's slide (approved); Shift in it boosts it; sliding into someone knocks them up (Sojourn's); a jump out of a
//                 fast slide launches him
//   THE GUN       LMB, as built (the ladder, the gold reload), heavier: each shot lights the roof, throws what it hits by its calibre,
//                 heads take 1.75×, a hit marker ticks. Close in it stays a gun: melee has its own key
//   MELEE (Z)     by what's in reach: a finisher (down, pinned to a wall, or opened), the boot (someone in front), a prop (tap: kick it
//                 along the roof into their knees; hold: lift it, then LMB or Z throws it at the crosshair)
//   THE FINISHER  under half a second, never a lock-in (a dash, a jump or a parry cancel it): a wall behind them, the slam; else the
//                 hurl, thrown where you aim, a body that knocks down whoever it meets. It heals (Doom) and refills the burn
// Bodies that fly, skid, lie and splat: bodies.js.
'use strict';

const HV = {
  BURN: 3, REGEN: 3.2,                              // charges; seconds for one to come back on its own
  THRUST: 30, THRUST_T: 0.2, KEEP: 12,              // the burst (m/s, s) and the speed it leaves him with, at least
  RAM: 10, MOM: 12,                                 // a shoulder's damage, doubled at 12 m/s: momentum is damage
  BOOST: 9, CAP: 24, LAUNCH_AT: 13, LAUNCH_V: 13.5, // the slide's boost and its cap; out of a slide faster than LAUNCH_AT, a jump goes up at LAUNCH_V
  KICK_R: 2.6, KICK: 13,                            // the boot: its reach, the throw's speed (his own speed adds to it)
  FIN_R: 2.9, HEAL: 12,                             // a finisher's reach, and what it heals
  LIFT_R: 1.9, TAP: 0.22, THROW_V: 26,              // a prop: its reach; a tap's length (held longer: a lift); a throw's speed
  HEAD: 1.75,                                       // a head's share of a round
  REFUEL: { boot: 0.5, ram: 0.35, slide: 0.35, prop: 0.35, parry: 0.5, kill: 1, finisher: 1.5 },
};
const PROP_DMG = { crate: 22, pot: 14, vent: 26, tiles: 16, pillar: 34 };
const _hV = new THREE.Vector3();

const Heavy = {
  init(P) { P.heavy = { burn: HV.BURN, regenT: 0, pip: 0, carry: null, liftT: 0, liftK: 0, flying: [], press: null, ctx: null, fin: null, boostT: 0, slideHit: null, mk: 0, mkHead: false, mkKill: false, tickAt: -1 }; },
  leave(P) { // put down: whoever he held drops, whatever he carried or threw breaks where it is
    const H = P.heavy; if (!H) return; this.release(P);
    for (const b of [H.carry, ...H.flying.map((f) => f.b)]) if (b && b.alive && Breakables.list.includes(b)) Breakables.breakIt(b, 0, 1, false, true);
    if (P.state === 'thrust' || P.state === 'hFinish') P.state = 'free'; P.heavy = null;
  },

  // ── the burn ──
  spend(P, n = 1) { const H = P.heavy; if (!H || H.burn < n) return false; H.burn -= n; H.regenT = 0; return true; },
  refuel(P, n) {
    const H = P.heavy; if (!H || !(n > 0)) return; const was = Math.floor(H.burn + 1e-6); H.burn = Math.min(HV.BURN, H.burn + n);
    if (Math.floor(H.burn + 1e-6) > was) { H.pip = 0.35; Sound.say('burnRefill', { n: Math.floor(H.burn + 1e-6) }); }
  },

  // ── the frame (before the body's): the burn's own return, the slide's boost, melee, a prop in his hands, the gun, props in flight ──
  update(P, dt) {
    if (!P.heavy) this.init(P); const H = P.heavy;
    if (H.burn < HV.BURN) { H.regenT += dt; if (H.regenT >= HV.REGEN) { H.regenT = 0; this.refuel(P, 1); } } else H.regenT = 0;
    H.pip = Math.max(0, H.pip - dt); H.mk = Math.max(0, H.mk - dt); H.boostT = Math.max(0, H.boostT - dt);
    if (H.fin && P.state !== 'hFinish') this.release(P); // hit or cancelled out of a finisher: they drop
    if (P.state === 'slide' && H.burn >= 1 && Input.peek('dash', 0.1)) { Input.take('dash'); this.slideBoost(P); } // (taken before the body reads it as a dash)
    this.melee(P, dt);
    if (H.carry) { // his hands are full: no gun; a click throws it
      this.carryTick(P, dt); Gun.aimRay(P);
      if (H.carry && Input.peek('attack', 0.2) && !Abilities.open) { Input.take('attack'); this.throwProp(P); }
    } else Gun.update(P, dt); // the gun as built: it reads its own presses
    H.liftK = approach(H.liftK, H.carry ? 1 : 0, dt * (H.carry ? 7 : 5));
    this.flights(P, dt);
    if (P.state === 'slide') this.slideHits(P); else H.slideHit = null;
  },

  // ── the thrust (Shift, through the body's dash: heroes' `dash` seam) ──
  thrust(P, mv) {
    const H = P.heavy; if (!H || P.state === 'hFinish') return false;
    const moving = Math.hypot(mv[0], mv[1]) > 0.2; if (!moving && P.onGround) return false; // standing: the backstep, the dodge
    if (!this.spend(P, 1)) return false; // no burn: the plain dash
    let dx = mv[0], dz = mv[1]; if (!moving) { const f = Cam.forward(_hV); dx = f.x; dz = f.z; } const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const pre = Math.hypot(P.vx, P.vz), sp = Math.max(HV.THRUST, pre + 6);
    P.thr = { dx, dz, pre, rams: new Set() }; P.vx = dx * sp; P.vz = dz * sp; P.vy = P.onGround ? 0 : Math.max(P.vy, 0.5);
    P.state = 'thrust'; P.stateT = 0; P.attack = null; P.dashCD = MV.DASH_CD; P.dashDir = [dx, dz]; P.preDashSpeed = pre; P.backstep = false; P.yaw = Math.atan2(dx, dz);
    P.anim.setProc(PROC_THRUST, 0.04); P.squash(0.86); // (in the air it isn't the air dash: he thrusts as long as the burn lasts, Doom's dash)
    Sound.say('thrustBurn'); this.burnFx(P, 2.4, dx, dz); Cam.kickDir(-dx, 0, -dz, 1.1); Cam.punchZoom(-0.035); Cam.addTrauma(0.1);
    FX.ring(P.x, P.y + 1, P.z, 0.2, 1.6, { color: '#ffb070', life: 0.2, thick: 0.08 });
    if (P.onGround) { FX.dust(P.x, P.y, P.z, 8, { dir: [-dx, -dz], speed: 6 }); FX.chips(P.x, P.y, P.z, { dir: [-dx, 0.35, -dz], n: 5, speed: [2, 7], size: [0.02, 0.06] }); }
    return true;
  },
  stateThrust(P, dt, mv) {
    const T = P.thr; if (!T) { P.state = 'free'; return; }
    const x0 = P.x, z0 = P.z; P.yaw = Math.atan2(T.dx, T.dz); P.vy = P.onGround ? 0 : Math.max(P.vy - 8 * dt, -2); // flat, as a dash is
    P.move(dt); this.burnFx(P, 1, T.dx, T.dz);
    if (Math.floor(P.stateT / 0.03) !== Math.floor((P.stateT - dt) / 0.03)) FX.ghost(P, '#ffb070', 0.22, 0.18);
    for (const e of Enemies.list) { // his shoulder: whoever's in the way flies, and he ploughs on
      if (!e.alive || e.state === 'spawn' || e.state === 'held' || T.rams.has(e) || Math.abs(e.y - P.y) > 1.6) continue;
      if (segDist2D(x0, z0, P.x, P.z, e.x, e.z) > e.r + 0.75) continue;
      T.rams.add(e); this.ram(P, e, Math.hypot(P.vx, P.vz), T.dx, T.dz);
    }
    for (const b of Breakables.list) if (b.alive && !b.carried && Math.abs(b.y - P.y) < 1.5 && segDist2D(x0, z0, P.x, P.z, b.x, b.z) < b.r + 0.6) Breakables.damage(b, 4, [T.dx, T.dz], true); // through the clutter
    if (Input.peek('jump', 0.1) && (P.onGround || P.coyote > 0)) { Input.take('jump'); P.state = 'free'; P.thr = null; const k = Math.max(13, T.pre); P.vx = T.dx * k; P.vz = T.dz * k; P.jump(MV.JUMP * 0.95); return; } // the dash's own rule: a jump keeps the speed
    if (!P.onGround && P.tryWallRun(mv)) { P.thr = null; return; }
    if (P.stateT >= HV.THRUST_T) { // momentum is sacred: never slower than it found him
      P.state = 'free'; const k = Math.max(HV.KEEP, T.pre); P.vx = T.dx * k; P.vz = T.dz * k; P.thr = null;
      if (P.onGround && P.sprint) { const s = Math.max(k, P.gaitSpeed()); P.vx = T.dx * s; P.vz = T.dz * s; }
    }
  },
  ram(P, e, sp, dx, dz) {
    const c = e.center, k = 1 + sp / HV.MOM, v = sp * 0.6 + 4;
    e.takeHit({ dmg: HV.RAM * k, dir: [dx, dz], power: 2.2, kind: 'impact', throw: [dx * v, 4.5, dz * v] });
    P.vx *= 0.8; P.vz *= 0.8; this.impact(P, e, 0.24 + Math.min(0.2, sp / 150), dx, dz, 0.04);
    FX.burst(c[0], c[1], c[2], 16, { dir: [dx, 0.2, dz], spread: 0.6, speed: [5, 14], colors: ['#ffffff', '#ffd9a0', '#ff9a3a'], life: [0.08, 0.25] });
    Sound.say('ramHit', { pan: panOf(e.x, e.z), k: Math.min(1, sp / 30) }); this.refuel(P, HV.REFUEL.ram);
  },
  // what every blow of his sells, besides the body: a beat held, the body trembling, the camera along it, a star where it landed
  impact(P, e, trauma, dx, dz, stop) {
    const c = e.center, hs = Settings.get('hitstop');
    Time.freeze(stop * hs); e.freezeFor((stop + 0.03) * hs); e.shake(stop * hs + 0.02, 0.06, !e.onGround);
    FX.star(c[0], c[1], c[2], 1, { color: '#fff2dc', life: 0.08, rot: crand(0, 3) }); FX.ring(c[0], c[1], c[2], 0.2, 1.6, { color: '#ffd9a0', life: 0.16 });
    Cam.addTrauma(trauma); Cam.kickDir(dx, 0.1, dz, 0.7); e.sqAt = Time.real;
  },
  // the flames: out of the backs of his elbows and calves, thrown behind the way he's going
  burnFx(P, k, dx, dz) {
    const J = P.J, bx = -dx, bz = -dz;
    for (const j of [J.elR, J.elL, J.knR, J.knL]) for (let i = 0; i < Math.round(2 * k); i++) FX.spark(j.x, j.y, j.z, bx * rand(8, 16) + rand(-1.5, 1.5), rand(-1, 1.5), bz * rand(8, 16) + rand(-1.5, 1.5), { color: chance(0.5) ? '#ffd9a0' : '#ff9a3a', life: rand(0.06, 0.14), grav: 0, drag: 6, width: 0.035 });
    if (k > 1) for (const j of [J.knR, J.knL]) FX.glow(j.x, j.y, j.z, 0.45, '#ffb070', 0.08);
  },

  // ── the slide: Shift boosts it; whoever it meets goes up; a jump out of a fast one launches him ──
  slideBoost(P) {
    if (!this.spend(P, 1)) return; const H = P.heavy;
    const s = Math.hypot(P.vx, P.vz) || 1, dx = P.vx / s, dz = P.vz / s, ns = Math.min(HV.CAP, Math.max(s + HV.BOOST, 16));
    P.vx = dx * ns; P.vz = dz * ns; H.boostT = 1.2;
    Sound.say('slideBoost'); this.burnFx(P, 2, dx, dz); Cam.kickDir(-dx, 0, -dz, 0.9); Cam.punchZoom(-0.03);
    const k = P.J.knR; for (let i = 0; i < 14; i++) FX.spark(k.x, P.y + 0.05, k.z, -dx * rand(4, 10) + rand(-2, 2), rand(0.5, 3), -dz * rand(4, 10) + rand(-2, 2), { color: '#ffd9a0', life: rand(0.15, 0.35) }); // off his knee (Vanquish's)
    FX.ring(P.x, P.y + 0.3, P.z, 0.2, 1.4, { color: '#ffb070', life: 0.2, thick: 0.06 });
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
      Sound.say('slideHit', { pan: panOf(e.x, e.z) }); this.refuel(P, HV.REFUEL.slide);
    }
  },
  slideJump(P, s) {
    if (s < HV.LAUNCH_AT) return; P.vy = Math.max(P.vy, HV.LAUNCH_V); // (the body's slide-jump has already kept the speed)
    const dx = P.vx / (Math.hypot(P.vx, P.vz) || 1), dz = P.vz / (Math.hypot(P.vx, P.vz) || 1);
    Sound.say('slideLaunch'); this.burnFx(P, 2, dx, dz); FX.ring(P.x, P.y + 0.05, P.z, 0.2, 2.2, { color: '#ffb070', life: 0.25, thick: 0.06, ground: true }); FX.dust(P.x, P.y, P.z, 10, { speed: 4, up: 1 }); Cam.kickDir(0, -1, 0, 0.8);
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
    Cam.addTrauma(0.22); this.refuel(P, HV.REFUEL.boot);
  },

  // ── the finisher: a wall behind them, the slam; else the hurl. It heals, and refills the burn ──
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
  // what a finisher pays: health (Doom's glory kill) and burn
  paid(P, e) { P.gainHp(HV.HEAL); this.refuel(P, HV.REFUEL.finisher); FX.ring(P.x, P.y + 1, P.z, 0.2, 1.3, { color: '#ffd28a', life: 0.3, thick: 0.05 }); FX.text(P.x, P.y + 2.3, P.z, `+${HV.HEAL}`, { size: 15, color: '#ffd28a', life: 0.8, pop: 1.3 }); },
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

  // ── props: a tap kicks one along the roof into their knees (Sifu's table); a hold lifts it over his head (Hulk's) ──
  takeProp(b) { b.carried = true; if (b.box) { b.box.off = true; const i = World.boxes.indexOf(b.box); if (i >= 0) World.boxes.splice(i, 1); World.index(); } },
  lift(P, b) {
    this.takeProp(b); const H = P.heavy; H.carry = b; H.liftT = 0; H.from = [b.x, b.y, b.z];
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
  drop(P) { const H = P.heavy, b = H.carry; if (!b) return; H.carry = null; H.flying.push({ b, vx: P.vx * 0.5, vy: 0, vz: P.vz * 0.5, spin: [crand(-3, 3), crand(-3, 3)], t: 0, kicked: false, dropped: true, hit: new Set() }); },
  throwProp(P) {
    const H = P.heavy, b = H.carry; if (!b) return; H.carry = null;
    const a = Gun.aimRay(P), h = b.K.s[1], sx = b.x, sy = b.y + h * 0.5, sz = b.z;
    let dx = a.x - sx, dy = a.y - sy, dz = a.z - sz; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    H.flying.push({ b, vx: dx * HV.THROW_V, vy: dy * HV.THROW_V + Math.min(2.5, L * 0.08), vz: dz * HV.THROW_V, spin: [crand(-9, 9), crand(-6, 6)], t: 0, kicked: false, hit: new Set() });
    P.anim.playOverlay(A.hToss); Sound.say('propThrow'); Cam.kickDir(dx, 0, dz, 0.5); Cam.addTrauma(0.08);
  },
  kickProp(P, b) {
    this.takeProp(b); const f = Cam.forward(_hV), L = Math.hypot(f.x, f.z) || 1, dx = f.x / L, dz = f.z / L;
    P.faceTo(b.x, b.z); P.startAttack('hKick', null); P.faceTo(b.x, b.z); P.attack.lungeV = 0;
    b.y += 0.05; P.heavy.flying.push({ b, vx: dx * 17, vy: 2.5, vz: dz * 17, spin: [crand(-6, 6), crand(-12, 12)], t: 0, kicked: true, hit: new Set() }); // low along the roof: into their knees
    Sound.say('propKick', { pan: panOf(b.x, b.z) }); FX.dust(b.x, b.y, b.z, 8, { dir: [dx, dz], speed: 4 }); Cam.addTrauma(0.1);
  },
  // props in flight: whoever one meets takes it (a thrown one sends them flying, a kicked one takes their legs), then it breaks
  flights(P, dt) {
    const H = P.heavy;
    for (let i = H.flying.length - 1; i >= 0; i--) {
      const f = H.flying[i], b = f.b, h = b.K.s[1]; f.t += dt;
      if (!b.alive || !Breakables.list.includes(b)) { H.flying.splice(i, 1); continue; }
      f.vy -= 24 * dt; b.x += f.vx * dt; b.y += f.vy * dt; b.z += f.vz * dt;
      const sp = Math.hypot(f.vx, f.vz), ux = f.vx / (sp || 1), uz = f.vz / (sp || 1), cy = b.y + h * 0.5;
      let end = f.t > 4;
      if (!f.dropped && sp > 4) for (const e of Enemies.list) {
        if (!e.alive || e.state === 'spawn' || e.state === 'held' || f.hit.has(e)) continue;
        if (Math.hypot(e.x - b.x, e.z - b.z) > e.r + b.r * 0.7 + 0.1 || cy < e.y - 0.2 || b.y > e.y + e.h) continue;
        f.hit.add(e);
        if (f.kicked) e.takeHit({ dmg: 10, dir: [ux, uz], power: 1.6, kind: 'impact', throw: [ux * 6, 5.5, uz * 6] }); // the legs taken out from under them
        else e.takeHit({ dmg: PROP_DMG[b.kind] || 18, dir: [ux, uz], power: 2.4, kind: 'impact', throw: [ux * sp * 0.5, 4, uz * sp * 0.5] });
        this.impact(P, e, 0.16, ux, uz, 0.035); Sound.say('propHit', { pan: panOf(e.x, e.z) }); this.refuel(P, HV.REFUEL.prop);
        end = !f.kicked || f.hit.size > 2; if (end) break; // (a kicked one can take a second pair of legs)
      }
      for (const o of Breakables.list) if (o !== b && o.alive && !o.carried && Math.abs(o.y - b.y) < o.h && Math.hypot(o.x - b.x, o.z - b.z) < o.r + b.r * 0.6) Breakables.damage(o, 3, [ux, uz], true);
      const gy = World.groundAt(b.x, b.z, b.y + 0.5);
      if (b.y <= gy) {
        if (f.kicked && sp > 3 && f.t < 2.5) { b.y = gy; f.vy = 0; const ns = Math.max(0, sp - 9 * dt); f.vx = ux * ns; f.vz = uz * ns; if (chance(dt * 30)) FX.dust(b.x, b.y, b.z, 1, { speed: 1.5 }); } // it skids on along the roof
        else end = true;
      }
      if (World.solidAt(b.x, cy, b.z)) end = true;
      if (end) { H.flying.splice(i, 1); b.y = Math.max(b.y, Number.isFinite(gy) ? gy : b.y); Breakables.breakIt(b, ux, uz, true, true); if (b.kind === 'pillar') Destruct.hit(b.x, cy, b.z, 1.2, 4); continue; }
      b.g.position.set(b.x, b.y, b.z); b.g.rotation.x += f.spin[0] * dt; b.g.rotation.z += f.spin[1] * dt;
    }
  },

  // ── the gun's weight (clyde.js asks when he's the heavy): light, the throw by calibre, heads, the marker ──
  muzzle(m, form, brk) { if (FX.dark > 0) return; FX.keyLight(m[0], m[1], m[2], (brk ? 0.95 : { shotgun: 1.05, sniper: 0.9, dome: 0.3, spree: 0.3 }[form] || 0.6) * Settings.get('flashes'), '#ffcf98'); }, // a parry's dark stays dark (rule 3)
  shotThrow(form, brk, dx, dz, dist) {
    if (brk) return [dx * 9, 3, dz * 9];
    if (form === 'shotgun') { const k = 1.6 * clamp01(1 - (dist - 6) / 8); return [dx * k, 0.5 * k, dz * k]; } // nine pellets a blast: close in they add up to a throw
    if (form === 'sniper') return [dx * 10, 3, dz * 10];
    if (form === 'dome' || form === 'spree') return [dx * 0.6, 0.2, dz * 0.6];
    return [dx * 1.2, 0.3, dz * 1.2]; // a pistol round: a shove (a flying body takes it, the standing barely)
  },
  isHead(e, y) { return !e.inBody() && y > e.y + e.h * 0.8; },
  marker(P, e, head) {
    const H = P.heavy; if (!H) return; H.mk = 0.2; H.mkHead = head; H.mkKill = !e.alive;
    if (H.tickAt === P.time) return; H.tickAt = P.time; // (one tick a step: a shotgun blast is one)
    Sound.say(!e.alive ? 'killTick' : head ? 'headTick' : 'hitTick');
  },
  onKill(P, e) { if (P.heavy && Math.hypot(e.x - P.x, e.z - P.z) < 6) this.refuel(P, HV.REFUEL.kill); },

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
  // ── the HUD: the gun's (crosshair, rounds, ladder), the hit marker, the burn's pips, what melee will do and on whom ──
  hud(ctx, W, H0, s, proj) {
    Gun.hud(ctx, W, H0, s, proj);
    const P = Player, H = P.heavy; if (!H || P.state === 'dead') return;
    const cx = W / 2, cy = H0 / 2; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 3 * s;
    if (H.mk > 0) { // the hit marker: four ticks round the crosshair (gold on a head, red and wider on a kill)
      const a = H.mk / 0.2, g = (H.mkKill ? 9 : 7) * s, l = (H.mkKill ? 7 : 5) * s; ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.strokeStyle = H.mkKill ? '#ff4a3a' : H.mkHead ? '#ffd28a' : '#ffffff'; ctx.lineWidth = (H.mkKill ? 2.4 : 1.8) * s; ctx.beginPath();
      for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.moveTo(cx + sx * g, cy + sy * g); ctx.lineTo(cx + sx * (g + l), cy + sy * (g + l)); } ctx.stroke(); ctx.globalAlpha = 1;
    }
    { // the burn: three pips left of the crosshair, the next one filling
      const x0 = cx - 34 * s, y0 = cy + 9 * s, w = 4 * s, hgt = 12 * s;
      for (let i = 0; i < HV.BURN; i++) {
        const x = x0 - i * 7 * s, full = H.burn >= i + 1 - 1e-6, part = !full && H.burn > i ? H.burn - i : !full && Math.floor(H.burn) === i ? H.regenT / HV.REGEN : 0;
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - w / 2, y0 - hgt, w, hgt);
        ctx.fillStyle = full ? (H.pip > 0 ? '#ffffff' : '#ffb070') : 'rgba(255,176,112,0.45)'; const f = full ? 1 : part; if (f > 0) ctx.fillRect(x - w / 2, y0 - hgt * f, w, hgt * f);
      }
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
ATTACKS.hKick = { clip: 'hKick', active: [0.1, 0.19], range: 2.7, half: 55, dmg: 14, lunge: 3, cancel: 0.3, power: 2.4, stop: 0.065, cut: 0, guardBreak: true, kind: 'impact', blunt: true, snd: 'gunKick', hitSnd: 'bootHit', throwAt: (P, e, at) => Heavy.kickThrow(P, e, at), onHit: (P, e, at) => Heavy.kickHit(P, e, at) };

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
  dash: (P, mv) => Heavy.thrust(P, mv), // Shift: the thrusters (with burn)
  slideJump: (P, s) => Heavy.slideJump(P, s),
  onKill: (P, e) => Heavy.onKill(P, e),
  onStreak: (P, n) => { HEROES.clyde.onStreak(P, n); Heavy.refuel(P, HV.REFUEL.parry * n); }, // a parry is an impact too
  states: { ...HEROES.clyde.states, thrust: (P, dt, mv) => Heavy.stateThrust(P, dt, mv), hFinish: (P, dt, mv) => Heavy.stateFinish(P, dt, mv) },
});
