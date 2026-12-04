// ─── Counterstance · Clyde, the heavy: the shotgun (CS-222, GDD 3.7d; 2026-10-07) ────────────────────────────────────────────
// The user (2026-10-07): "My big fantasy is having a game that has a marraige between Modern Warfare 2019's gun play and feel, with
// Sifu's hand to hand combat mixed in and Apex's + Sojourns movement while having Hulks build ... if CLyde just could be esssentially
// DOom eternal, I'd be happy too". Then "screw the weapon ladder, its a shotgun ladder. Make him all shotgun focused ... he boosts
// himself with shotgun, he jumps high by shooting underneath himself"; played: "This is incredible, so much fun". Then: "replace his
// grapple hook for a shotgun meat cleaver just like Doom eternal"; "no double jump, no dashes for him, all movement is shotgun based";
// "holding primary fire should let you load in multiple shells, and if shells run out, use weight/parries to further charge, same for
// jump, same for slide, same for dash ... 4 or 5 weight per shell"; a kill gives shells back ("one shell on basic enemy and maybe two
// shells on bigger"), "shells should also overflow"; "Make the reload a punishment"; no finishers ("the kinda animation excellency we
// need to make finishers worth putting in, we don't have it"). Behind Try options → Clyde → Kit → the shotgun (rule 15: off by
// default). The mechanics first, then the animation (the user's order): the poses are placeholders.
//   THE SHELLS    every blast is a shell: the magazine's, then (held) Weight's (Tune: Weight per shell, 4). A kill puts shells back
//                 (1; a brute 2, the duelist 4, the One Cut 6; an elite one more), past the magazine's size too. Empty, the reload
//                 starts by itself and it's long (Tune: Shotgun reload, 3.6 s; the gold still finishes it); R reloads any time he's
//                 short of a full magazine, never with the overflow. The shells a kill gives during it can be fired
//   THE LOADER    attack, jump, Shift: a tap fires one shell; held, another every 0.14 s; let go, one blast of all of them (each shell
//                 adds the same push: speed as the root of the shells, so the height and the throw grow with each)
//   THE SHOT      LMB: the ladder all shotguns (clyde.js: the pump, the double barrel, the drum (held it fires, it doesn't load), the
//                 howitzer); three shells or more go through a guard
//   THE BLASTS    the gun swung the way each one goes and fired that way (never out of his back: "it just looks like he's farting").
//                 Shift, moving or in the air: behind him, and he's thrown on (whoever's ahead takes his shoulder). Shift standing:
//                 in front of him, point blank, and the kick throws him back (no dodge in it, so it can be spammed). A jump in the
//                 air: under him (beside an enemy, down into them; on a wall, into it and off). Jump held on the ground: the launch.
//                 Shift in a slide: behind, and the slide takes off. No double jump, no dash, no air dash: an empty gun is a
//                 grounded man. His legs are his own: the run, the jump off the ground, the slide, the wall-run, the climb, the vault
//   THE MEATHOOK  X: a hook from under the barrel on a chain, at whoever's nearest the crosshair (an enemy, or the partner), in reach
//                 and in sight: he flies to them, the small ones held on it, the big ones free to swing at him; jump to let go with
//                 the speed (Doom's swing past), Shift to blast out of it; a recharge, no shell. No grapple: nothing in reach, a rattle
//   MELEE (Z)     the boot (whoever's in front, standing or lying: the lying ones punted), a prop (tap: kick it along the roof into
//                 their knees; hold: lift it, then LMB or Z throws it at the crosshair)
//   THE RUNGS     each moves him its own way (the user: "Why are my gun upgrades not reflected into my movement?"): the pump as above;
//                 the double barrel, both barrels in every blast (two shells, one huge kick); the drum, held, keeps blasting (a
//                 jetpack, 8 a second); the howitzer, every blast an explosion where it leaves the gun (a rocket jump)
//   THE HOOK'S PAY a bite puts a shell in the gun; a shot in the first 0.3 s after arriving is point blank: twice the damage, the throw
//   THE METEOR    C held in the air: the gun up, a blast over him drives him down (held, more of them, faster); the roof cratered
//                 where he lands, bigger the faster he came
//   THE RUN       kills chained within 3.5 s add up points (one more in the air, for a new move, for a big one: the meteor, the
//                 hook's point blank, the stomp, three shells, an overkill); at 8 the kill that gets there is the run's finale: the
//                 duelist's death (the blackout, the flash, the world split), and the magazine filled. The run ends with it
// Bodies that fly, skid, lie and splat: bodies.js.
'use strict';

const HV = {
  BOOST: 27, BOOST_T: 0.2, KEEP: 12,                // the blast behind him: the speed it throws him to (m/s), how long, what it leaves him with
  STAND: 13, STAND_T: 0.17,                         // the blast in front of him, standing: the kick back (m/s), how long
  JUMP: 13.5,                                       // the blast under him: up at this (3 m; each shell more, 3 m more)
  TAP: 0.16, LOAD_T: 0.14,                          // held past TAP, a press loads another shell every LOAD_T
  RAM: 10, MOM: 12,                                 // a shoulder's damage, doubled at 12 m/s: momentum is damage
  SLIDE: 9, CAP: 24, LAUNCH_AT: 13, LAUNCH_V: 13.5, // a blast in a slide: what it adds, the cap; out of a slide faster than LAUNCH_AT, a jump goes up at LAUNCH_V
  HOOK: 21, HOOK_T: 2.4, HOOK_R: 32, HOOK_V: 140, HOOK_CD: 2, // the meathook: the reel (m/s; 34 until 2026-10-07: "pulling me in a bit too fast ... it barely makes a difference" to swing), its longest (s), its reach (m), the hook's flight (m/s), its recharge (s)
  KICK_R: 2.6, KICK: 13,                            // the boot: its reach, the throw's speed (his own speed adds to it)
  LIFT_R: 1.9, PTAP: 0.22, THROW_V: 26,             // a prop: its reach; a tap's length (held longer: a lift); a throw's speed
  HEAD: 1.75,                                       // a head's share of a round
  AUTO_T: 0.12, AUTO_V: 42,                         // the drum held: a blast every AUTO_T; its flight never past AUTO_V (m/s)
  BOOM: 1.35,                                       // the howitzer: its blasts push this much harder
  PB_T: 0.45, PB_EARLY: 0.45,                       // the meathook's point blank: a shot this soon after arriving; a click this soon before it waits for it (0.3 and 0.25 until 2026-10-13: "I still can't land a perfectly timed meathook")
  METEOR_V: 26, METEOR_ADD: 10, METEOR_T: 0.15,     // the meteor: down at this off the first blast, each one more adds this, every METEOR_T held
  RUN_T: 3.5, FINALE: 8,                            // the run: how long a kill keeps it going; the points that make the finale
};
const KILL_SHELLS = { brute: 3, duelist: 6, herald: 8 }; // (doubled for the basic one, 2026-10-07, the user: "Reload is painfully slow and that's intended so it's good, not getting enough shells per kill though": a swordsman 2, a brute 3) // what a kill puts back ("one shell on basic enemy and maybe two shells on bigger, three on bigger etc"); an elite one more
const PS = { N: 2, CD: 7, T: 1.0, V: 13, LEAP_V: 16, LEAP_UP: 11 }; // Sojourn's Power Slide (powerSlide): charges, the cooldown each, how long it holds, its speed, the leap out
const PS_FROM = new Set(['free', 'dash', 'attack', 'thrust']); // where C is a Power Slide
const BLAST_ST = new Set(['free', 'dash', 'slide', 'wallrun', 'climb', 'thrust', 'launch', 'meathook', 'meteor']); // where Shift is a blast
const JUMP_ST = new Set(['free', 'dash', 'wallrun', 'thrust', 'launch']);                             // where a jump in the air is one
const SHOT_ST = new Set(['free', 'dash', 'slide', 'wallrun', 'attack', 'thrust', 'meathook', 'meteor', 'ride']);        // where the gun fires (clyde.js's)
const _hV = new THREE.Vector3();

const Heavy = {
  init(P) {
    P.heavy = { carry: null, liftT: 0, liftK: 0, press: null, ctx: null, slideHit: null, mk: 0, mkHead: false, mkKill: false, tickAt: -1, ld: null, bl: null, hook: null, hookCD: 0, aimE: null, back: null, arriveAt: -9, act: null, run: { pts: 0, t: 0, last: null, add: null } };
    const G = P.gun; if (G) { G.ladder = Gun.ladderOf(G.level, P); G.ammo = GUN_LADDER[G.ladder].mag; G.rel = 0; } // (his rungs are shotguns)
  },
  leave(P) { // put down: whatever he carried breaks where it is; the gun back to its own rungs
    const H = P.heavy; if (!H) return;
    const b = H.carry; if (b && b.alive && Breakables.list.includes(b)) Breakables.breakIt(b, 0, 1, false, true); // (what's already flying lands by itself: Props)
    if (['thrust', 'meathook', 'meteor'].includes(P.state)) P.state = 'free'; P.heavy = null; P.meat = null; P.thr = null;
    const G = P.gun; if (G) { G.ladder = Gun.ladderOf(G.level, P); G.ammo = GUN_LADDER[G.ladder].mag; G.rel = 0; }
  },

  // ── the shells: the magazine's first (a kill's too, even mid-reload), then Weight's, and those only for a held blast (never by
  // accident: a tap on an empty gun is a dry click) ──
  shell(P, weight) {
    const G = P.gun; if (!G || G.form) return false;
    if (G.ammo >= 1) { G.ammo--; return 'mag'; }
    const c = Tune.get('shellWeight'); if (weight && Combat.debt >= c) { Combat.debt -= c; return 'weight'; }
    return false;
  },
  // a kill: shells back into the magazine, past its size if that's where they go (in co-op, only a kill he had a hand in)
  onKill(P, e) {
    const H = P.heavy, G = P.gun; if (!H || !G || G.form) return;
    if (Time.coop && !(P.time - (e.heavyAt ?? -9) < 2.5)) return;
    const n = (KILL_SHELLS[e.type] || 2) + (e.elite ? 1 : 0), c = e.center; G.ammo += n; H.back = { n, t: 0.8 };
    FX.text(c[0], c[1] + 0.8, c[2], `+${n}`, { size: 20 + 2 * n, color: '#ffd28a', life: 0.9, num: true, code: 'SHELLS' }); Sound.say('shellBack', { n });
    const fin = this.runKill(P, e);
    if (fin) Flourish.start(P, 'finale', 1.8); // the finale: spun three times, then slammed onto his shoulder (clyde.js FL)
    else if (P.anim.clip !== A.hPointBlank || P.anim.done) Flourish.start(P, 'spin'); // the gun spun round his hand (the point blank spins its own)
  },
  // ── the run (the user: "like an ending to a sick combo, like player should know that if they see the special kill death animation they
  // have done something cool"): kills chained add up; the one that reaches FINALE ends it with the duelist's death ──
  did(P, k) { P.heavy.act = { k, t: P.time }; }, // what he just did (a kill within a second and a half is that move's)
  runKill(P, e) {
    const H = P.heavy, R = H.run, a = H.act && P.time - H.act.t < 1.5 ? H.act.k : 'shot';
    let pts = 1 + (P.onGround ? 0 : 1) + (a !== R.last ? 1 : 0) + (['meteor', 'hookshot', 'stomp', 'loaded'].includes(a) ? 1 : 0) + (e.hp < -0.5 * e.maxHp ? 1 : 0);
    if (R.t <= 0) R.pts = 0; R.pts += pts; R.t = HV.RUN_T; R.last = a; R.add = { n: pts, t: 0.7 };
    if (R.pts >= HV.FINALE) { const total = R.pts; R.pts = 0; R.t = 0; R.last = null; this.finale(P, e, total); return true; }
    return false;
  },
  // the finale: the duelist's death (game.js, bossKill), on an ordinary body; the magazine filled for it
  finale(P, e, total) {
    const c = e.center, G = P.gun, on = Settings.get('killFinale') !== false, hs = Settings.get('hitstop');
    if (G && !G.form) { G.ammo = Math.max(G.ammo, GUN_LADDER[G.ladder].mag); G.rel = 0; }
    FX.text(c[0], c[1] + 1.4, c[2], `FINALE · ${total}`, { size: 24, color: '#ffd28a', life: 1.3, pop: 1.6, cheer: true }); Touch.haptic('boss');
    if (!on) { Sound.say('killTick'); return; }
    Net.muted++;
    try {
      Time.freeze(0.14 * hs); FX.blackout(1); Sound.hush(0.3); Sound.finisherKill(0.14);
      FX.impactFrame(c[0], c[1], c[2], { dur: 0.08, mode: 'color', color: '#b0001e' }); FX.impactFrame(c[0], c[1], c[2], { dur: 0.16, mode: 'due', color: '#ffffff', chain: true });
      const dx = c[0] - P.x, dz = c[2] - P.z; FX.split = { t: 0, dur: 0.9, ang: Math.atan2(dz, dx) * 0.3, x: c[0], y: c[1], z: c[2], count: 1 };
      FX.burst(c[0], c[1], c[2], 40, { speed: [6, 20], colors: ['#ffffff', '#ffd28a', '#ff6a3a'], life: [0.2, 0.6] }); FX.glow(c[0], c[1], c[2], 2.4, '#ff9a5a', 0.3);
      if (e.faction === 'alien') FX.ink(c[0], c[1], c[2], 80, { dir: [dx, 0.6, dz], spread: 1.4, speed: [5, 16], size: [0.04, 0.14], color: BLOOD, accent: BLOOD_HI }); // (the hacked are spared the gore: GDD 3.5)
      Cam.addTrauma(0.45);
    } finally { Net.muted--; }
  },

  // ── the loader: a press of attack, jump or Shift takes a shell; held past TAP, another every LOAD_T; let go, all of them in one blast ──
  begin(P, key, first = HV.TAP) {
    const H = P.heavy; if (H.ld) { if (H.ld.key === key) return; this.fireNow(P); } // (one blast at a time: a new press fires the one held)
    const G = P.gun, auto = key !== 'attack' && G && G.ladder === 'drum'; // (the drum held: a blast every AUTO_T, no loading)
    const L = H.ld = { key, t: 0, next: auto ? HV.AUTO_T : first, n: 0, mag: 0, go: false, auto };
    for (let i = 0; i < (key !== 'attack' && G && G.ladder === 'double' ? 2 : 1); i++) { const s = this.shell(P, false); if (!s) break; L.n++; L.mag++; } // (the double barrel: both barrels in every blast)
    if (auto) { if (L.n) { H.ld = null; this.fire(P, L); H.ld = L; L.n = L.mag = 0; } else { H.ld = null; this.dry(P, key); } return; }
    if (L.n) this.loadFx(P, L, false);
  },
  loadTick(P, dt) {
    const H = P.heavy, L = H.ld; if (!L) return;
    if (['hurt', 'dead', 'release', 'gather', 'strain', 'mantle'].includes(P.state) || P.parryWin > 0 || (P.gun && P.gun.form)) return this.unload(P); // a blow, a parry, a Counter: the shells back in the gun, the Weight gone
    L.t += dt;
    if (L.auto) { // the drum, held: it keeps going, the magazine's, then Weight's
      if (!Input.held(L.key)) { H.ld = null; return; }
      while (L.t >= L.next) { L.next += HV.AUTO_T; const s = this.shell(P, true); if (!s) { H.ld = null; Sound.say('dryFire'); return; } H.ld = null; H.heldAt = P.time; this.fire(P, { key: L.key, n: 1, mag: 1 }); if (H.ld) return; H.ld = L; }
      return;
    }
    if (!L.go && Input.held(L.key)) {
      while (L.t >= L.next) { L.next += HV.LOAD_T; const s = this.shell(P, true); if (!s) break; L.n++; if (s === 'mag') L.mag++; this.loadFx(P, L, s === 'weight'); }
      return;
    }
    L.go = true; if (L.key === 'attack' && (P.gun.next > 0 || (P.state === 'meathook' && P.meat && P.meat.armed))) return; // (the pump still cycling: it fires the moment it can; on the hook's last stretch it waits to arrive: the point blank)
    H.ld = null; this.fire(P, L);
  },
  fireNow(P) { const H = P.heavy, L = H.ld; H.ld = null; if (L.auto) return; if (L.key === 'attack' && P.gun.next > 0) { P.gun.ammo += L.mag; return; } this.fire(P, L); },
  unload(P) { const H = P.heavy, L = H.ld; H.ld = null; if (L && P.gun && !L.auto) P.gun.ammo += L.mag; },
  loadFx(P, L, gold) { // a shell chambered: a click that climbs with each, a spark at the gun (gold: one bought with Weight)
    if (L.key === 'attack') P.heavy.thumbAt = P.time; // (his left hand thumbs it in: Gun.pose)
    const m = Gun.muzzle(P); FX.spark(m[0], m[1], m[2], crand(-1, 1), crand(1, 3), crand(-1, 1), { color: gold ? '#ffb040' : '#fff2dc', life: 0.2 });
    if (L.n > 1) FX.ring(m[0], m[1], m[2], 0.05, 0.2 + 0.05 * Math.min(10, L.n), { color: gold ? '#ffb040' : '#ffd9a0', life: 0.15, thick: 0.04 });
    if (gold) FX.glow(m[0], m[1], m[2], 0.45, '#ffb040', 0.1);
    Sound.say('shellLoad', { n: L.n, gold: gold ? 1 : 0 });
  },
  fire(P, L) {
    const n = L.n; if (!n) return this.dry(P, L.key);
    if (L.key === 'attack') return Gun.loaded(P, n);
    if (L.key === 'jump') return this.jumpFire(P, n);
    const mv = P.worldMove(Input.stick());
    if (P.state === 'slide') return this.slideBlast(P, n);
    if (Math.hypot(mv[0], mv[1]) <= 0.2 && P.onGround) return this.standBlast(P, n);
    this.thrust(P, mv, n);
  },
  dry(P, key) { // nothing loaded: a dry click (his legs still work: the jump off the ground, the sprint)
    if (key === 'jump' && (P.onGround || P.coyote > 0)) { P.jump(MV.JUMP); P.jumpCut = true; return; }
    if (key === 'dash' && P.onGround) { const mv = P.worldMove(Input.stick()); if (Math.hypot(mv[0], mv[1]) > 0.3) { P.sprint = true; P.walkToggle = false; P.lostT = 0; } }
    Sound.say('dryFire');
  },

  // ── the frame (before the body's): the presses, a held blast, the hook, melee, a prop in his hands, the gun ──
  update(P, dt) {
    if (!P.heavy) this.init(P); const H = P.heavy, G = P.gun;
    H.mk = Math.max(0, H.mk - dt); H.hookCD = Math.max(0, H.hookCD - dt);
    if (H.bl && (H.bl.t -= dt) <= 0) H.bl = null; if (H.back && (H.back.t -= dt) <= 0) H.back = null;
    if (H.ps) this.psTick(P, dt);
    const Q = H.fxq; for (let i = 0; Q && i < Q.length; i++) if (Time.real >= Q[i][0]) { const f = Q[i][1]; Q.splice(i--, 1); f(); } // a blast's light, after its sound (later)
    if (H.run.t > 0) H.run.t -= dt; if (H.run.add && (H.run.add.t -= dt) <= 0) H.run.add = null;
    if (H.hang > 0) { H.hang -= dt; if (!P.onGround && P.state === 'free') P.vy = Math.max(P.vy, -1.5); } // arrived on the chain in the air: a beat hung at point blank to fire in (the point blank's window)
    P.airJumps = 0; P.airDash = 0; // (no double jump, no air dash: every move is the gun's)
    if (G && !G.form && G.ammo <= 0 && G.rel <= 0) Gun.startReload(P); // empty: the reload, long ("Make the reload a punishment")
    this.inputs(P); this.loadTick(P, dt); this.hookTick(P, dt);
    H.aimE = H.hookCD <= 0 && !H.hook && P.state !== 'meathook' && !Game.noDraw ? this.hookTarget(P) : null; // (what X would bite: the HUD shows it; a game that draws nothing, the solo stand-in's, skips it: 0.7 ms a frame of raycasts, 2026-11-02; hookFire finds its own)
    this.melee(P, dt);
    if (H.carry) { // his hands are full: no gun; a click throws it
      this.carryTick(P, dt); Gun.aimRay(P);
      if (H.carry && Input.peek('attack', 0.2) && !Abilities.open) { Input.take('attack'); this.throwProp(P); }
    } else Gun.update(P, dt); // the gun: the drum, the reload and its gold, the aim
    H.liftK = approach(H.liftK, H.carry ? 1 : 0, dt * (H.carry ? 7 : 5));
    if (P.state === 'slide') this.slideHits(P); else H.slideHit = null;
  },
  // the presses he takes before the body sees them: Shift and a jump in the air are blasts, attack loads the gun
  inputs(P) {
    const H = P.heavy, G = P.gun, st = P.state, air = !P.onGround && P.coyote <= 0;
    if (Variant.is('cSlide', 'B') && P.onGround && st !== 'slide' && PS_FROM.has(st) && Input.peek('slide', 0.12) && this.ps(P).n > 0 && Unlocks.has('slide')) { Input.take('slide'); Unlocks.go('slide'); this.powerSlide(P); } // (no charge left: the press goes on to the Apex slide)
    if (Input.peek('dash', 0.1) && (BLAST_ST.has(st) || this.cancels(P))) { Input.take('dash'); this.begin(P, 'dash'); }
    if (air && Input.peek('jump', 0.12) && (JUMP_ST.has(st) || this.cancels(P)) && !this.climbs(P)) { Input.take('jump'); this.begin(P, 'jump'); }
    if (G && !G.form && !H.carry && !GUN_LADDER[G.ladder].auto && SHOT_ST.has(st) && !Abilities.open && Input.peek('attack', 0.25)) { Input.take('attack'); this.begin(P, 'attack'); }
  },
  cancels(P) { return P.state === 'attack' && !!P.attack && P.attack.t >= P.attack.def.cancel; }, // (the boot, past its cancel)
  climbs(P) { if (P.state !== 'free' || !P.wall) return false; const mv = P.worldMove(Input.stick()); return P.intoWall(mv) > 0.6 && !P.climbUsed && !!P.wallBox && P.wallBox.y1 > P.y + 1; }, // (into a tall wall: the climb, his legs')
  jumpHold(P) { if (!BLAST_ST.has(P.state) || (P.gun && P.gun.form)) return false; this.begin(P, 'jump', HV.LOAD_T); return true; }, // jump held on the ground (movement.js asks): the launch loads

  // ── the blasts: the gun swung the way each goes and fired that way, the flash at its muzzle (never out of his back: the user, "it
  // just looks like he's farting"), nine pellets a shell (whoever's there takes them), the bang ──
  // the gun swung that way (the pose follows, below); the muzzle where the rig will put it, from the chest as it last stood
  aimArm(P, dx, dy, dz, t) {
    const H = P.heavy, v = H.planV || this.blastV(P); H.planV = null;
    H.bl = { dx, dy, dz, t, T: t, v }; const J = P.J, a = this.armT(dx, dy, dz, Math.atan2(J.cF.x, J.cF.z), v), s = P.scale || 1;
    const c = Math.atan2(J.cF.x, J.cF.z) - a.tw, fx = Math.sin(c), fz = Math.cos(c), rx = -fz, rz = fx, ca = Math.cos(a.aR), sa = Math.sin(a.aR); // (the chest as the pose will turn it)
    const hx = J.neck.x + (fx * ca + rx * sa) * a.rR * s, hy = J.neck.y + a.yR * s, hz = J.neck.z + (fz * ca + rz * sa) * a.rR * s;
    return [hx + dx * 0.6 * s, hy + dy * 0.6 * s, hz + dz * 0.6 * s];
  },
  // where the gun arm goes to fire a way (the rig's angles round the chest, + to his right: the world's yaw turns the other way): out along
  // it, low and at his side for a blast down (so it's a gun pointed at the roof, not something out of him). Behind him (2026-10-07, the
  // user: "I can't visually see him bringing his arms around to shoot the shotgun behind or under him"): his chest turns right (tw) so the
  // arm reaches back along his right side, out from it and low, where it's seen from behind him, never out of his back
  armT(dx, dy, dz, ch, v = null) {
    const flat = Math.hypot(dx, dz) >= 0.3; let rel = flat ? wrapAngle(ch - Math.atan2(dx, dz)) : 0.9, tw = 0;
    const V = v ? BLAST_V[v.i] : null;
    if (flat) { if (rel < -1.9) rel += TAU; if (rel > 1.9) tw = Math.min(0.75, rel - 1.9); if (V && rel > 1.2) tw = clamp(tw * V.twK + V.tw + 0.08 * v.j, 0, 1.1); rel -= tw; }
    const down = Math.max(0, -dy), back = flat ? clamp01((rel - 1.5) / 0.9) : 0;
    const o = { tw, rR: 0.52 - 0.2 * down + 0.04 * back, aR: clamp(rel, -0.6, 2.6), yR: -0.2 - 0.42 * down - 0.14 * back, bY: rel, bP: Math.asin(clamp(dy, -1, 1)) };
    if (V) { const k = Math.max(back, down), D = down > back ? V.dn : V; o.rR += D.rR * k + 0.02 * v.j; o.yR += D.yR * k; o.aR = clamp(o.aR + D.aR * k + 0.06 * v.j, -0.9, 2.8); } // (the hand moves; the barrel's way, bY and bP, never does)
    return o;
  },
  // a blast's look, varied (the user, 2026-10-07: "the same repeating animations look a bit weird for example when Clyde keeps shooting
  // from the back with the same exact movement and speed"): which way round the gun goes (BLAST_V), how hard it kicks, how far he
  // twists, where the free arm goes; never the same way twice running, the approved one (low along his side) the commonest. Only the look:
  // the blast's push, its speed and its way are the same every time. The drum's burn keeps one look through it
  blastV(P) {
    const H = P.heavy; if (P.time - (H.heldAt ?? -9) < HV.AUTO_T * 2 && H.lastV) return H.lastV;
    const was = H.lastV ? H.lastV.i : -1; let i = was !== 0 && cchance(0.5) ? 0 : cpick([0, 1, 2, 3].filter((x) => x !== was && x !== 0)) ?? 1;
    const f = H.lastV ? (H.lastV.f + 1 + (cchance(0.5) ? 1 : 0)) % BLAST_FREE.length : 0;
    return (H.lastV = { i, j: crand(-1, 1), rec: crand(0.75, 1.3), f, ramp: crand(0.08, 0.15) });
  },
  // the way a blast being loaded will go (Shift: behind his push, or in front standing; a jump: under him, or into the wall), so the gun
  // swings round while it's held and is already there when it fires
  planDir(P, L) {
    const o = this._pd || (this._pd = [0, 0, 0]);
    if (L.key === 'jump') { const N = P.state === 'wallrun' ? P.wallN : P.state === 'free' && !P.onGround ? P.wall : null; if (N) { o[0] = -N[0]; o[1] = -0.15; o[2] = -N[1]; } else { o[0] = 0; o[1] = -1; o[2] = 0; } return o; }
    if (P.state === 'slide') { const s = Math.hypot(P.vx, P.vz) || 1; o[0] = -P.vx / s; o[1] = -0.08; o[2] = -P.vz / s; return o; }
    const mv = P.worldMove(Input.stick());
    if (Math.hypot(mv[0], mv[1]) <= 0.2 && P.onGround) { const a = Gun.aim(P), sh = P.J.shR, L2 = Math.hypot(a.x - sh.x, a.y - sh.y, a.z - sh.z) || 1; o[0] = (a.x - sh.x) / L2; o[1] = (a.y - sh.y) / L2; o[2] = (a.z - sh.z) / L2; return o; }
    let dx = mv[0], dz = mv[1]; if (Math.hypot(dx, dz) <= 0.2) { const f = Cam.forward(_hV); dx = f.x; dz = f.z; } const L3 = Math.hypot(dx, dz) || 1; o[0] = -dx / L3; o[1] = -0.08; o[2] = -dz / L3; return o;
  },
  blastFx(P, dx, dy, dz, snd, n = 1, move = true) { // (move: one that moves him, not a shot at anything: it doesn't raise his aim, Gun.face)
    const G = P.gun, d = Gun.stat(G, 'dmg'), m = this.aimArm(P, dx, dy, dz, 0.34), np = Math.min(45, 9 * n), k = Math.sqrt(n);
    for (let i = 0; i < np; i++) Gun.fire(P, { form: 'shotgun', kit: 'pump', from: m, dir: [dx + rand(-0.12, 0.12), dy + rand(-0.06, 0.06), dz + rand(-0.12, 0.12)], dmg: d * 0.8, push: 4, power: 1.2, wall: i % 3 === 0 ? 2 : 0, silent: true, throwK: 1 / k, move, flash: false });
    Sound.say(snd); Sound.say('shot_shotgun', { pan: 0 }); P.heavy.bl.k = k; // (the recoil's size: pose)
    const mm = [m[0], m[1], m[2]]; this.later(P, this.lead(k), () => this.palmCloud(P, mm, dx, dy, dz, n, k));
    if (G.ladder === 'howitzer') this.burst(P, m[0], m[1], m[2], 2.4 + 0.8 * k, false); // the howitzer: every blast a shell bursting where it leaves the gun
    return m;
  },
  // the films' order (RESEARCH, the Combat Gods standards 14: "Sound leads light": 12 ms on a light clash, 48 to 68 ms on a heavy one or a
  // landing): the bang and his body's kick on the press, the light a beat after; a loaded blast's beat the heavy's
  lead(k) { return k >= 1.6 ? 0.05 : 0.012; },
  later(P, sec, f) { (P.heavy.fxq || (P.heavy.fxq = [])).push([Time.real + sec, f]); },
  // ── the loaded shot (CS-222 (2), the card: "a slug at 3, a breach at 5, a cannon cone at 8"; the user, FB-352: "outside of damage numbers,
  // doesn't quite convey how cool that is and how much more stronger that makes your shot"; FB-699: "charged shot's oomf remains
  // underwhelming"). Past two shells it stops being more of the same pellets and becomes another round, each its own shape, sound and kick:
  //   the slug (3 and 4): every pellet fused into one round straight down the barrel, through three bodies, each thrown at any range; a fat
  //     white-hot line, the Palm Cloud at the muzzle, a short kick back
  //   the breach (5 to 7): the slug, and where it stops (a wall, a body, the floor) it bursts: the guard, the cover and whoever's round it
  //     blown off, the ground cratered; a bigger kick
  //   the cannon (8 and up): a 60° cone of everything, 18 m, every pellet through a guard, the ground fanned out under it, the air streaked
  //     along it; it throws him back off his feet
  // Worth the load: each body the slug goes through takes 80% of what all its pellets would have done landing (60% for the breach, whose
  // burst adds the rest round where it stops); today's pellets gave nearly all of it to the nearest body and nothing past it.
  loadedShot(P, f, brk, d, n) {
    const G = P.gun, S = GUN_LADDER[f], m = Gun.muzzle(P), a = Gun.aim(P); let dx = a.x - m[0], dy = a.y - m[1], dz = a.z - m[2]; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    const tier = !Unlocks.has('charge3') ? 0 : n >= 8 ? 2 : n >= 5 ? 1 : 0, k = Math.sqrt(n), tot = d * S.pellets * n * (brk ? 1.5 : 1), mm = [m[0], m[1], m[2]];
    let end = null;
    if (tier < 2) { // the slug and the breach: one round
      const r = Gun.fire(P, { form: 'slug', kit: 'slug', dir: [dx, dy, dz], dmg: tot * (tier ? 0.6 : 0.8), pierce: 2, guardBreak: true, push: 8, power: 3, wall: tier ? 8 : 4, silent: true, flash: false, throwK: 1 + 0.12 * n, color: '#fff2dc', kind: 'blast' });
      end = [r.ex, r.ey, r.ez];
      this.later(P, this.lead(2), () => { FX.slashLine(mm[0], mm[1], mm[2], end[0], end[1], end[2], { color: '#fff6ea', width: 0.11 + 0.02 * n, life: 0.1 }); FX.slashLine(mm[0], mm[1], mm[2], end[0], end[1], end[2], { color: '#ffb040', width: 0.05, life: 0.22 }); }); // (fat and white, a hot gold core that outlasts it)
      if (tier) this.later(P, this.lead(2), () => { this.burst(P, end[0], end[1], end[2], 2.4 + 0.25 * n, brk); Impact.hit(6 * n, 'disc', end, [dx, dz]); Destruct.hit(end[0], end[1], end[2], 1.2 + 0.15 * n, 8 + n); if (TownStructure.active) TownStructure.hit(end[0], end[1], end[2], 2, 6); });
    } else { // the cannon: a cone of everything
      for (let i = 0, N = Math.min(30, 6 + 3 * n); i < N; i++) Gun.fire(P, { form: 'shotgun', kit: f, dir: [dx, dy, dz], spread: 0.55, dmg: tot * 1.4 / N, // (30 rounds at most, each the weight of several pellets: 72 of them made 2,300 effects at once)
         guardBreak: true, push: 9, power: 2.4, wall: i % 3 === 0 ? 4 : 0, silent: true, flash: false, throwK: 1.5, kind: 'blast' });
      this.later(P, this.lead(3), () => { FX.impactLines(mm[0], mm[1], mm[2], { n: 18, len: [3, 9], color: '#fff6ea', life: 0.14, width: 0.03, dir: [dx, dy, dz], spread: 0.5, r0: 0.6 }); Impact.hit(4 * n, 'cone', mm, [dx, dz], { L: 6, ang: 0.55 }); });
    }
    if (S.blast && end && !tier) this.burst(P, end[0], end[1], end[2], S.blast * 0.7, brk); // (the howitzer's own burst stays on its slug)
    { // the kick back, by the round: a step for the slug, a skid for the breach, the cannon throws him off his feet (standBlast's thrust, backwards)
      const h = Math.hypot(dx, dz) || 1, bx = -dx / h, bz = -dz / h, v = [7, 10, 14][tier];
      if (P.onGround && ['free', 'attack'].includes(P.state)) { P.leaveMoveState(); P.thr = { dx: bx, dz: bz, pre: 0, T: [0.1, 0.15, 0.22][tier], keep: 1, back: true, rams: new Set() }; P.vx = bx * v; P.vz = bz * v; P.state = 'thrust'; P.stateT = 0; P.attack = null; P.anim.setProc(PROC_RECOIL, 0.04); P.squash([1.04, 1.07, 1.12][tier]); }
      else { P.vx += bx * v * 0.6; P.vz += bz * v * 0.6; }
      if (tier === 2) { P.vy = Math.max(P.vy, 4); P.onGround = false; FX.dust(P.x, P.y, P.z, 10, { dir: [bx, bz], speed: 5 }); }
    }
    this.aimArm(P, dx, dy, dz, 0.34); P.heavy.bl.k = [1.6, 2, 2.2][tier] * 1.25; G.kick = [1.6, 2.1, 2.8][tier]; // (his body takes it: pose's recoil, the arm driven up)
    Sound.say(['shotSlug', 'shotBreach', 'shotCannon'][tier], { n }); if (f === 'pump') { Sound.say('shotgunPump'); G.rackAt = P.time; }
    this.later(P, this.lead(k), () => this.palmCloud(P, mm, dx, dy, dz, n, [1.2, 1.4, 1.6][tier]));
    this.oomph(P, m, dx, dy, dz, [1.8, 2.4, 3][tier]);
  },
  // a blast's look (CS-222, the user, 2026-10-07: "now it just looks like he's farting"; FB-361, 2026-10-12: "The blast streak still does feel
  // like a fart"): the smoke puffs that trailed out behind his hips went. The films' gun answer (Combat Gods, the Palm Cloud, R 4:46; the
  // Slam's base ring, R 4:29+12): one white star at the muzzle and a hot core that collapses into it in 90 ms, a flat white cloud thrown
  // out along the blast (on the floor round him, for one fired down), torn to rags in half a second while white dots drift off it, the
  // pellets' streaks, and the ground answering in its shape (Impact.hit: a fan behind a level one, the base ring rolling out under one
  // fired down; scarred only by a loaded one). Settings → Effects → Blast cloud scales the cloud and the dots
  // how the camera sees a cloud fired from m along d: a blast behind him is fired at the camera, and head-on the cloud would sit between the
  // lens and him, so it stops short of it and all but goes (the films never fire at the camera); side-on, their view and a partner's, it's whole
  camView(m, dx, dy, dz) { const C = Cam.pos, ox = C.x - m[0], oy = C.y - m[1], oz = C.z - m[2], cd = Math.hypot(ox, oy, oz) || 1, at = ox * dx + oy * dy + oz * dz, head = clamp01((at / cd - 0.3) / 0.6); return { at, head, near: clamp01((cd - 1.2) / 2.5) * (1 - 0.9 * head) }; },
  camCloud(x, y, z, dx, dy, dz, k, o = {}) { const V = this.camView([x, y, z], dx, dy, dz); if (V.near > 0.05) FX.cloud(x, y, z, dx, dy, dz, k * V.near, o.gy ?? null, { reach: V.at > 0 && o.gy == null ? Math.max(0.6, V.at - 1.8) : 9, alpha: 1 - 0.75 * V.head, floor: o.floor ?? null }); return V; },
  palmCloud(P, m, dx, dy, dz, n, k) {
    const c = Settings.get('blastCloud'), gy = World.groundAt(m[0], m[2], m[1] + 0.5), low = m[1] - gy < 2.6, down = dy < -0.6;
    const { near } = this.camView(m, dx, dy, dz);
    FX.star(m[0], m[1], m[2], (0.5 + 0.2 * k) * (0.5 + 0.5 * near), { color: '#fff2dc', life: 0.06, rot: crand(0, 3) }); // (was 0.85 + 0.25 k: 1.1 m across, three metres from the lens, it bloomed into the white ball)
    const hr = 0.3 + 0.15 * k; FX.glow(m[0], m[1], m[2], hr, '#ffd9a0', 0.08, { grow: -hr / 0.09 }); // the hot core, collapsing into the muzzle
    FX.burst(m[0], m[1], m[2], Math.round(6 + 4 * k), { dir: [dx, dy, dz], spread: 0.4, speed: [10, 22], colors: ['#ffffff', '#ffd9a0'], life: [0.04, 0.12] });
    for (let i = 0; i < 2; i++) { const L = crand(2.5, 4.5) * (0.8 + 0.2 * k), j = [crand(-0.08, 0.08), crand(-0.05, 0.05), crand(-0.08, 0.08)]; FX.slashLine(m[0], m[1], m[2], m[0] + (dx + j[0]) * L, m[1] + (dy + j[1]) * L, m[2] + (dz + j[2]) * L, { color: '#ffd9a0', width: 0.03, life: 0.08 }); } // the way it went, streaked: it reads where he can't
    if (c > 0) {
      this.camCloud(m[0], m[1], m[2], dx, dy, dz, k * c, { gy: down && low ? gy : null, floor: low && !down ? gy : null });
      for (let i = 0, N = Math.round((4 + 3 * k) * c); i < N; i++) { const s = crand(1.2, 3.2) * (0.7 + 0.3 * k), up = down && low; FX.spark(m[0] + dx * crand(0.3, 1.2), up ? gy + 0.3 : m[1] + dy * crand(0.3, 1.2), m[2] + dz * crand(0.3, 1.2), up ? crand(-1, 1) * s : dx * s + crand(-0.8, 0.8), crand(0.2, 1.4), up ? crand(-1, 1) * s : dz * s + crand(-0.8, 0.8), { color: '#fff6ea', life: crand(0.35, 0.7), width: 0.022, drag: 4, grav: 0.8, len: 0.015 }); } // the dots drifting off it
    }
    if (low) Impact.hit(2.5 * n, down ? 'disc' : 'cone', down ? [m[0], gy, m[2]] : m, [dx, dz], n >= 3 ? {} : { scar: false }); // (localhost until the user approves the impact system: production keeps oomph's ring)
    this.muzzle(m, 'double', true);
  },
  // the weight of a blast that throws him, or of a loaded shot (the user, 2026-10-13: "His movement shots need alot more oomf"; "charged shot's
  // oomf remains underwhelming"): one moment for all of them, bigger with the shells in it (k): a loaded one holds the frame a beat (a
  // hit-stop, never slow motion, under 50 ms; a plain one doesn't: his blasts chain, and a stop in each would break the run), the camera punched in and kicked along the blast, the lens split, a ground
  // shockwave where it's close, a ring of torn air at the muzzle, and for a big one (k ≥ 2) the screen flashes and the ink takes a frame
  oomph(P, m, dx, dy, dz, k) {
    if (this.burning(P)) return; // (the drum held: braced into it, not a moment each)
    if (k >= 1.6) Time.freeze(Math.min(0.05, 0.012 * k)); Cam.punchZoom(-0.025 - 0.02 * Math.min(k, 3)); Cam.kickDir(-dx, -dy * 0.5, -dz, 0.7 + 0.45 * k); Cam.addTrauma(0.1 + 0.07 * k);
    const x = m[0], y = m[1], z = m[2], px = P.x, py = P.y, pz = P.z; this.later(P, this.lead(k), () => { // (the light after the bang, as palmCloud's)
      FX.chroma = Math.max(FX.chroma, 0.35 + 0.25 * k); FX.shockwave(x, y, z, 0.5 + 0.35 * k, 1.5);
      FX.ring(x, y, z, 0.1, 0.9 + 0.5 * k, { color: '#fff2dc', life: 0.14, thick: 0.05 }); FX.zoomBlur(x, y, z, 0.06 + 0.05 * Math.min(k, 3));
      const gy = World.groundAt(px, pz, py + 0.5); if (py - gy < 2.5) { FX.ring(px, gy + 0.05, pz, 0.3, 2.2 + 0.9 * k, { color: '#ffd9a0', life: 0.3, thick: 0.07, ground: true }); } // (the ground's dust is the impact system's)
      // a big one: one dark frame in a serious beat (the films' Slam, R 4:29+11; FB-1001: "I like serious combat moments. Not casual little fight here and there"), else the warm flash
      if (k >= 2) { if (typeof Manpu !== 'undefined' && Manpu.serious(P)) FX.killBlink(); else FX.screenFlash(0.18 + 0.06 * Math.min(k, 3), '#ffe2b8'); if (Settings.get('inkFrames') && Settings.get('flashes') >= 0.5) FX.impactFrame(x, y, z, { dur: 0.04, mode: 'color', color: '#ffb070' }); }
    });
  },
  // the drum held (a blast every AUTO_T): past its first, he's braced into it, not thrown by each (the user, 2026-10-07: "he keeps shaking
  // and squeezing in and out" flying up on it): no squash a shot, the recoil a small shudder
  burning(P) { const H = P.heavy; return !!H && P.time - (H.heldAt ?? -9) < 0.02; },
  boom(P) { return P.gun && P.gun.ladder === 'howitzer' ? HV.BOOM : 1; }, // the howitzer's blasts push harder
  // Shift, moving or in the air: a blast behind him, and he's thrown the way you push (no direction in the air: the way you look)
  thrust(P, mv, n) {
    const moving = Math.hypot(mv[0], mv[1]) > 0.2; let dx = mv[0], dz = mv[1]; if (!moving) { const f = Cam.forward(_hV); dx = f.x; dz = f.z; } const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    P.leaveMoveState(); P.meat = null;
    const auto = P.gun && P.gun.ladder === 'drum', k = Math.sqrt(n) * this.boom(P), pre = Math.hypot(P.vx, P.vz), sp = auto ? Math.min(HV.AUTO_V, Math.max(HV.BOOST, pre + 2)) : Math.max(HV.BOOST * k, pre + 6 * k); this.did(P, n >= 3 ? 'loaded' : 'dash');
    P.thr = { dx, dz, pre, T: HV.BOOST_T, keep: Math.max(HV.KEEP * k, pre), back: false, rams: new Set() }; P.vx = dx * sp; P.vz = dz * sp; P.vy = P.onGround ? 0 : Math.max(P.vy, 1);
    P.state = 'thrust'; P.stateT = 0; P.attack = null; P.dashDir = [dx, dz]; P.preDashSpeed = pre; P.backstep = false; P.yaw = Math.atan2(dx, dz);
    if (P.onGround) { P.sprint = true; P.walkToggle = false; P.lostT = 0; } // (the run's top gear after it, as the dash latched it)
    P.anim.setProc(PROC_THRUST, 0.04); if (!this.burning(P)) P.squash(0.86);
    const m = this.blastFx(P, -dx, -0.08, -dz, 'blastBoost', n);
    Cam.kickDir(-dx, 0, -dz, 1.1 + 0.3 * k); Cam.punchZoom(-0.04); Cam.addTrauma(0.14 + 0.04 * k); this.oomph(P, m, -dx, -0.08, -dz, k);
    FX.ring(m[0], m[1], m[2], 0.15, 1.1 + 0.3 * k, { color: '#ffb070', life: 0.2, thick: 0.08 });
    if (P.onGround) { FX.dust(P.x, P.y, P.z, 10, { dir: [-dx, -dz], speed: 7 }); FX.chips(P.x, P.y, P.z, { dir: [-dx, 0.35, -dz], n: 6, speed: [2, 8], size: [0.02, 0.06] }); }
  },
  // Shift standing: a blast in front of him, point blank, and the kick throws him back (no dodge in it, the user's: so it can be spammed)
  standBlast(P, n) {
    const a = Gun.aim(P), s = P.J.shR; let dx = a.x - s.x, dy = a.y - s.y, dz = a.z - s.z; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    const f = Math.hypot(dx, dz) || 1, bx = -dx / f, bz = -dz / f, k = Math.sqrt(n) * this.boom(P); this.did(P, n >= 3 ? 'loaded' : 'stand');
    P.leaveMoveState(); P.thr = { dx: bx, dz: bz, pre: 0, T: HV.STAND_T, keep: 2, back: true, rams: new Set() };
    P.vx = bx * HV.STAND * k; P.vz = bz * HV.STAND * k; P.state = 'thrust'; P.stateT = 0; P.attack = null; P.anim.setProc(PROC_RECOIL, 0.04); P.squash(1.08);
    const m = this.blastFx(P, dx, dy, dz, 'blastBoost', n, false); // (at the crosshair: a shot, he's fighting)
    Cam.kickDir(bx, 0, bz, 0.9 + 0.3 * k); Cam.addTrauma(0.12 + 0.04 * k); FX.dust(P.x, P.y, P.z, 8, { dir: [bx, bz], speed: 4 }); this.oomph(P, m, dx, dy, dz, k);
  },
  stateThrust(P, dt, mv) {
    const T = P.thr; if (!T) { P.state = 'free'; return; }
    const x0 = P.x, z0 = P.z; P.yaw = T.back ? Math.atan2(-T.dx, -T.dz) : Math.atan2(T.dx, T.dz); P.vy = P.onGround ? 0 : Math.max(P.vy - 8 * dt, -2); // flat, as a dash is
    P.move(dt);
    if (Math.floor(P.stateT / 0.03) !== Math.floor((P.stateT - dt) / 0.03)) FX.ghost(P, '#ffb070', 0.22, 0.18);
    if (!T.back) for (const e of Enemies.list) { // his shoulder: whoever's in the way flies, and he ploughs on
      if (!e.alive || e.state === 'spawn' || T.rams.has(e) || Math.abs(e.y - P.y) > 1.6) continue;
      if (segDist2D(x0, z0, P.x, P.z, e.x, e.z) > e.r + 0.75) continue;
      T.rams.add(e); this.ram(P, e, Math.hypot(P.vx, P.vz), T.dx, T.dz);
    }
    for (const b of Breakables.list) if (b.alive && !b.carried && Math.abs(b.y - P.y) < 1.5 && segDist2D(x0, z0, P.x, P.z, b.x, b.z) < b.r + 0.6) Breakables.damage(b, 4, [T.dx, T.dz], true); // through the clutter
    if (Input.peek('jump', 0.1) && (P.onGround || P.coyote > 0)) { Input.take('jump'); P.state = 'free'; P.thr = null; const k = Math.max(13, T.pre); P.vx = T.dx * k; P.vz = T.dz * k; P.jump(MV.JUMP * 0.95); return; } // the dash's own rule: a jump keeps the speed
    if (!P.onGround && !T.back && P.tryWallRun(mv)) { P.thr = null; return; }
    if (P.stateT >= T.T) { // momentum is sacred: never slower than it found him
      P.state = 'free'; P.vx = T.dx * T.keep; P.vz = T.dz * T.keep; P.thr = null;
      if (!T.back && P.onGround && P.sprint) { const s = Math.max(T.keep, P.gaitSpeed()); P.vx = T.dx * s; P.vz = T.dz * s; }
    }
  },
  // a jump: held on the ground, the launch; in the air, under him (beside an enemy, down into them; on a wall, into it and off)
  jumpFire(P, n) {
    if (P.onGround || P.coyote > 0) return this.blastJump(P, n);
    if (P.state === 'wallrun' || (P.state === 'free' && P.wall)) return this.wallBlast(P, n);
    const e = P.state === 'free' ? P.enemyStepTarget() : null; if (e) return this.stomp(P, e, n);
    this.blastJump(P, n);
  },
  blastJump(P, n) {
    const k = Math.sqrt(n) * this.boom(P); this.did(P, n >= 3 ? 'loaded' : 'jump');
    if (P.state === 'thrust') P.thr = null; if (P.state === 'attack') P.attack = null; if (P.state !== 'free') { P.leaveMoveState(); P.state = 'free'; P.stateT = 0; }
    P.vy = Math.max(P.vy, HV.JUMP * k); P.jumpCut = true; P.onGround = false; P.coyote = 0; if (!this.burning(P)) P.squash(1.2); // (a blast is never cut short by letting go of jump)
    const m = this.blastFx(P, 0, -1, 0, 'blastJump', n);
    FX.ring(m[0], m[1], m[2], 0.15, 1.2 + 0.4 * k, { color: '#ffb070', life: 0.25, thick: 0.08 }); FX.impactLines(m[0], m[1], m[2], { n: 8, len: [0.6, 1.6], dir: [0, -1, 0], spread: 0.7, life: 0.12, r0: 0.15 });
    const gy = World.groundAt(m[0], m[2], P.y); if (P.y - gy < 4) { FX.dust(m[0], gy, m[2], 12, { speed: 5 }); FX.ring(m[0], gy + 0.05, m[2], 0.2, 2 + 0.4 * k, { color: '#ffd9a0', life: 0.3, thick: 0.06, ground: true }); }
    Cam.kickDir(0, -1, 0, 1 + 0.3 * k); Cam.addTrauma(0.12 + 0.04 * k); this.oomph(P, m, 0, -1, 0, k);
  },
  wallBlast(P, n) { // into the wall, and off it (the body's kick off a wall: its angle, its speed, its cracks); more shells, higher and further
    const k = Math.sqrt(n) * this.boom(P), N = P.state === 'wallrun' ? P.wallN : P.wall; this.did(P, 'wall');
    if (P.state === 'wallrun') P.wallKick(); else P.wallKickOff();
    P.jumpCut = true; P.vy *= k; P.vx += N[0] * 4 * (k - 1); P.vz += N[1] * 4 * (k - 1);
    const m = this.blastFx(P, -N[0], -0.15, -N[1], 'blastBoost', n); this.oomph(P, m, -N[0], -0.15, -N[1], k);
  },
  stomp(P, e, n) { // beside an enemy in the air: down into them, and up off them (the step off an enemy, his way)
    P.enemyStep(e); const k = Math.sqrt(n) * this.boom(P); P.vy = Math.max(P.vy, HV.JUMP * k); P.jumpCut = true; this.did(P, 'stomp');
    const c = e.center, s = P.J.shR, dx = c[0] - s.x, dy = Math.min(c[1] - s.y, -0.4), dz = c[2] - s.z, L = Math.hypot(dx, dy, dz) || 1;
    this.blastFx(P, dx / L, dy / L, dz / L, 'blastJump', n); Cam.addTrauma(0.1);
  },
  ram(P, e, sp, dx, dz) {
    const c = e.center, k = 1 + sp / HV.MOM, v = sp * 0.6 + 4; e.heavyAt = P.time; this.did(P, 'ram');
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
  slideBlast(P, n) {
    const k = Math.sqrt(n) * this.boom(P), s = Math.hypot(P.vx, P.vz) || 1, dx = P.vx / s, dz = P.vz / s, ns = Math.min(HV.CAP * k, Math.max(s + HV.SLIDE * k, 16)); this.did(P, 'slide');
    P.vx = dx * ns; P.vz = dz * ns;
    const m = this.blastFx(P, -dx, -0.08, -dz, 'blastBoost', n); Cam.kickDir(-dx, 0, -dz, 1); Cam.punchZoom(-0.03); this.oomph(P, m, -dx, -0.08, -dz, k);
    const kn = P.J.knR; for (let i = 0; i < 14; i++) FX.spark(kn.x, P.y + 0.05, kn.z, -dx * crand(4, 10) + crand(-2, 2), crand(0.5, 3), -dz * crand(4, 10) + crand(-2, 2), { color: '#ffd9a0', life: crand(0.15, 0.35) }); // off his knee (Vanquish's)
  },
  slideHits(P) {
    const H = P.heavy, s = Math.hypot(P.vx, P.vz); if (s < 7) return;
    const hit = H.slideHit || (H.slideHit = new Set()), dx = P.vx / s, dz = P.vz / s;
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn' || hit.has(e) || Math.abs(e.y - P.y) > 1.2) continue;
      const ex = e.x - P.x, ez = e.z - P.z, d = Math.hypot(ex, ez); if (d > e.r + 0.9 || ex * dx + ez * dz < -0.2) continue;
      hit.add(e); const k = 1 + s / HV.MOM; e.heavyAt = P.time;
      e.takeHit({ dmg: 7 * k, dir: [dx, dz], power: 1.8, kind: 'impact', throw: [dx * s * 0.3, 9, dz * s * 0.3] }); // up they go (Sojourn's, since 2026-06-30)
      this.impact(P, e, 0.14, dx, dz, 0.03); FX.dust(e.x, e.y, e.z, 8, { speed: 3, up: 2 });
      Sound.say('slideHit', { pan: panOf(e.x, e.z) });
    }
  },
  slideJump(P, s) {
    if (P.heavy.pslide) return this.powerLeap(P);
    if (s < HV.LAUNCH_AT) return; P.vy = Math.max(P.vy, HV.LAUNCH_V); // (the body's slide-jump has already kept the speed)
    Sound.say('slideLaunch'); FX.ring(P.x, P.y + 0.05, P.z, 0.2, 2.2, { color: '#ffb070', life: 0.25, thick: 0.06, ground: true }); FX.dust(P.x, P.y, P.z, 10, { speed: 4, up: 1 }); Cam.kickDir(0, -1, 0, 0.8);
  },

  // ── Sojourn's Power Slide (Try options → Clyde → His slide → B; RESEARCH "Overwatch: Sojourn's slide": "Ground slide that can cancel into a
  // high jump"; the wiki: 1 s, 13 m, the jump 11.7 m; since 2026-06-30 two charges and the jump going long). Its own move beside the Apex
  // slide: C from any speed, the body's slide (its pose, its sound, its knock-up) held at 13 m/s for a second whatever the friction, the
  // way you push; a jump out of it at any moment, long and low; two charges, each back after 7 s; the gun fires all the way ──
  ps(P) { const H = P.heavy; return H.ps || (H.ps = { n: PS.N, cd: [] }); },
  psTick(P, dt) {
    const H = P.heavy, Q = H.ps; for (let i = Q.cd.length - 1; i >= 0; i--) if ((Q.cd[i] -= dt) <= 0) { Q.cd.splice(i, 1); Q.n = Math.min(PS.N, Q.n + 1); if (P === Player) Sound.say('psReady'); }
    const S = H.pslide; if (!S) return; if (P.state !== 'slide') { H.pslide = null; return; }
    S.t -= dt; const s = Math.hypot(P.vx, P.vz) || 1;
    if (S.t > 0) { if (s < PS.V) { P.vx *= PS.V / s; P.vz *= PS.V / s; } if (chance(dt * 40)) { const b = [P.x - P.vx / s * 0.6, P.z - P.vz / s * 0.6]; FX.spark(b[0], P.y + 0.08, b[1], -P.vx * 0.15 + crand(-1, 1), crand(0.5, 2), -P.vz * 0.15 + crand(-1, 1), { color: '#ffd28a', life: 0.25 }); } }
    else H.pslide = null; // (its second over: the body's slide and its friction take it from here)
  },
  powerSlide(P) {
    const H = P.heavy, Q = this.ps(P), mv = P.worldMove(Input.stick());
    if (P.leaveMoveState) P.leaveMoveState(); P.startSlide(mv); // the body's own slide: its pose, its scrape, its knock-up (slideHits)
    const dx = Math.sin(P.yaw), dz = Math.cos(P.yaw); P.vx = dx * PS.V; P.vz = dz * PS.V; H.pslide = { t: PS.T }; Q.n--; Q.cd.push(PS.CD);
    const gy = World.groundAt(P.x, P.z, P.y + 0.5); this.camCloud(P.x - dx * 0.4, gy + 0.35, P.z - dz * 0.4, -dx, 0, -dz, 0.6 * Settings.get('blastCloud'), { floor: gy }); // (a burst off his heels, the blasts' cloud, small; the camera's rule as theirs)
    Impact.hit(4, 'cone', [P.x, gy, P.z], [-dx, -dz], { scar: false }); Cam.kickDir(-dx, 0, -dz, 0.7); Cam.punchZoom(-0.02); Sound.say('powerSlide');
  },
  powerLeap(P) { // out of it: long, not high (Dual Thrusters, 2026-06-30): the body's slide-jump replaced
    const H = P.heavy, s = Math.hypot(P.vx, P.vz) || 1, dx = P.vx / s, dz = P.vz / s; H.pslide = null;
    P.vx = dx * PS.LEAP_V; P.vz = dz * PS.LEAP_V; P.vy = PS.LEAP_UP; P.onGround = false; P.jumpCut = true;
    const gy = World.groundAt(P.x, P.z, P.y + 0.5); FX.ring(P.x, gy + 0.05, P.z, 0.2, 2.4, { color: '#ffd28a', life: 0.25, thick: 0.06, ground: true }); this.camCloud(P.x - dx * 0.3, gy + 0.3, P.z - dz * 0.3, -dx, -0.3, -dz, 0.5 * Settings.get('blastCloud'), { floor: gy });
    Cam.kickDir(-dx, -0.5, -dz, 0.8); Sound.say('powerLeap');
  },

  // ── the meathook (Doom Eternal's, on its Super Shotgun; the user: "replace his grapple hook for a shotgun meat cleaver just like Doom
  // eternal"): X fires a hook from under the barrel at whoever's nearest the crosshair, in reach and in sight; it bites and reels him
  // in, fast, to point blank. The small ones are held on it, the big ones (a brute, a boss) are free to swing at him; a jump lets go
  // with the speed (Doom's swing past), Shift blasts out of it; it recharges, it costs no shell ──
  hookPt(e) { return e === Partner ? [Partner.x, Partner.y + 1.1, Partner.z] : e.center; },
  hookTarget(P) {
    const cam = R.camera, o = cam.position; cam.getWorldDirection(_hV); const ux = _hV.x, uy = _hV.y, uz = _hV.z; let best = null, bd = 1e9;
    const cands = Enemies.list.filter((e) => e.alive && e.state !== 'spawn'); if (typeof Partner !== 'undefined' && Partner.here) cands.push(Partner);
    for (const e of cands) {
      const c = this.hookPt(e), rx = c[0] - o.x, ry = c[1] - o.y, rz = c[2] - o.z, t = rx * ux + ry * uy + rz * uz; if (t < 1) continue;
      const miss = Math.hypot(rx - ux * t, ry - uy * t, rz - uz * t), d = Math.hypot(c[0] - P.x, c[1] - (P.y + 1.3), c[2] - P.z);
      if (d > HV.HOOK_R || d < 2.4 || miss > (e.r || 0.4) + 0.9 + t * 0.03) continue;
      const sc = miss + t * 0.01; if (sc >= bd) continue;
      const w = World.raycast(P.x, P.y + 1.3, P.z, (c[0] - P.x) / d, (c[1] - P.y - 1.3) / d, (c[2] - P.z) / d, d); if (w && w.d < d - 0.6) continue; // (behind a wall: no)
      bd = sc; best = e;
    }
    return best;
  },
  hookFire(P) {
    const H = P.heavy; if (!H || H.hook || P.state === 'meathook' || ['dead', 'release', 'gather', 'strain'].includes(P.state)) return;
    const e = H.hookCD <= 0 ? this.hookTarget(P) : null; if (!e) { Sound.say('hookDry'); return; } // (recharging, or nothing in reach: a rattle)
    const c = this.hookPt(e), s = P.J.shR, L = Math.hypot(c[0] - s.x, c[1] - s.y, c[2] - s.z) || 1;
    H.hook = { e, t: 0, T: L / HV.HOOK_V }; H.hookCD = HV.HOOK_CD;
    const m = this.aimArm(P, (c[0] - s.x) / L, (c[1] - s.y) / L, (c[2] - s.z) / L, 0.2);
    FX.burst(m[0], m[1], m[2], 6, { dir: [(c[0] - s.x) / L, (c[1] - s.y) / L, (c[2] - s.z) / L], spread: 0.3, speed: [4, 10], colors: ['#ffffff', '#ffd9a0'], life: [0.05, 0.12] }); Sound.say('hookFire');
  },
  hookTick(P, dt) {
    const H = P.heavy, h = H.hook; if (!h) return; const e = h.e;
    if (!(e === Partner ? Partner.here : e.alive) || ['dead', 'release', 'hurt', 'gather', 'strain'].includes(P.state)) { H.hook = null; return; } // (gone, or he's hit: the chain comes back)
    h.t += dt; const c = this.hookPt(e), s = P.J.shR, L = Math.hypot(c[0] - s.x, c[1] - s.y, c[2] - s.z) || 1, u = Math.min(1, h.t / h.T);
    const m = this.aimArm(P, (c[0] - s.x) / L, (c[1] - s.y) / L, (c[2] - s.z) / L, 0.12); this.chain(m, [lerp(m[0], c[0], u), lerp(m[1], c[1], u), lerp(m[2], c[2], u)]);
    if (u >= 1) { H.hook = null; this.meathook(P, e); }
  },
  // a shot in the first PB_T after the hook arrives: twice the damage, more throw (clyde.js asks; once)
  pointBlank(P) {
    const H = P.heavy; if (!H || P.time - H.arriveAt > HV.PB_T) return false; H.arriveAt = -9; this.did(P, 'hookshot');
    Time.freeze(0.06); /* (Time.freeze scales by Settings → Hit-stop itself) */ Cam.addTrauma(0.3); Cam.punchZoom(0.05); FX.text(P.x, P.y + 2.3, P.z, 'POINT BLANK', { size: 20, color: '#ffd28a', life: 0.9, pop: 1.8 });
    if (P.state === 'free' || P.state === 'attack') { if (P.state === 'attack') P.attack = null; P.state = 'free'; P.anim.play(A.hPointBlank, 1); Sound.say('spinCock'); } // (it landed: the gun driven in and kicked up, then spun round his hand and racked, the user: "have specialised animation on success")
    return true;
  },
  // the chain: iron links, two strands twisting round each other (a line read as a rope: 2026-10-13, "It needs a chain like ... feel"), a hot
  // glint running along it; the links' phase runs with the reel, so it reads as running in
  chain(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, n = clamp(Math.round(L / 0.7), 3, 18), ph = Time.real * 26;
    let px = -dz / L, pz = dx / L; const pl = Math.hypot(px, pz) || 1; px /= pl; pz /= pl; let p0 = null, q0 = null;
    for (let i = 0; i <= n; i++) { const u = i / n, x = a[0] + dx * u, y = a[1] + dy * u, z = a[2] + dz * u, w = Math.sin(u * n * Math.PI + ph) * 0.022, v = Math.cos(u * n * Math.PI + ph) * 0.022;
      const p = [x + px * w, y + v, z + pz * w], q = [x - px * w, y - v, z - pz * w];
      if (p0) { FX.slashLine(p0[0], p0[1], p0[2], p[0], p[1], p[2], { color: '#5a4c44', width: 0.024, life: 0.03 }); FX.slashLine(q0[0], q0[1], q0[2], q[0], q[1], q[2], { color: '#3e342f', width: 0.022, life: 0.03 }); }
      p0 = p; q0 = q; }
    FX.slashLine(a[0], a[1] + 0.01, a[2], b[0], b[1] + 0.01, b[2], { color: '#ffd9a0', width: 0.006, life: 0.03 });
  },
  meathook(P, e) { // it bites: reeled in
    if (['dead', 'release', 'gather', 'strain', 'hurt', 'mantle'].includes(P.state)) return false;
    if (P.state === 'slide') P.endSlide(); P.leaveMoveState(); if (P.state === 'attack') P.attack = null;
    const big = e === Partner || P.grappleHeavy(e); P.state = 'meathook'; P.stateT = 0; P.meat = { e, big, d0: Math.max(1.5, Math.hypot(e.x - P.x, e.y + (e.h || 1.8) * 0.5 - P.y - 1.1, e.z - P.z) - (e.r || 0.4) - 1.4), rattleT: 0 }; P.thr = null; P.onGround = false; P.vy = Math.max(P.vy, 2);
    if (e !== Partner) { e.heavyAt = P.time; if (!big && e.cancelAttack) e.cancelAttack(); } // (a small one's swing dies on the hook)
    if (e !== Partner && P.gun && !P.gun.form) { P.gun.ammo++; P.heavy.back = { n: 1, t: 0.8 }; Sound.say('shellBack', { n: 1 }); } // the bite pays a shell (Doom's flaming hook pays armour)
    P.anim.setProc(PROC_THRUST, 0.05); Sound.say('meathook', { pan: panOf(e.x, e.z) }); Sound.say('chainRattle', { taut: true, pan: panOf(e.x, e.z) }); Cam.punchZoom(-0.05); Cam.addTrauma(0.16);
    { const c0 = this.hookPt(e), L0 = Math.hypot(c0[0] - P.x, c0[1] - P.y - 1.2, c0[2] - P.z) || 1; Time.freeze(0.03); Cam.kickDir((c0[0] - P.x) / L0, (c0[1] - P.y - 1.2) / L0, (c0[2] - P.z) / L0, 0.9); } // (the chain snapping straight: a jolt toward them)
    const c = this.hookPt(e); FX.impactLines(c[0], c[1], c[2], { n: 8, len: [0.3, 0.9], life: 0.12, r0: 0.1, color: '#ffd9a0' }); FX.star(c[0], c[1], c[2], 0.7, { color: '#ffd9a0', life: 0.15 });
    return true;
  },
  stateMeathook(P, dt, mv) {
    const M = P.meat, e = M && M.e; if (!e || !(e === Partner ? Partner.here : e.alive) || P.stateT > HV.HOOK_T) { P.state = 'free'; P.meat = null; return; }
    const c = this.hookPt(e), dx = c[0] - P.x, dy = c[1] - (P.y + 1.1), dz = c[2] - P.z, d = Math.hypot(dx, dy, dz) || 1, flat = Math.hypot(dx, dz) || 1;
    if (Input.peek('jump', 0.1) && P.stateT > 0.08) { Input.take('jump'); P.state = 'free'; P.meat = null; P.vy = Math.max(P.vy, 8); P.jumpCut = true; P.flipT = 0.0001; Sound.say('grappleHop'); return; } // off the chain with the speed: over them, or past (Doom's swing)
    const gap = d - (e.r || 0.4) - 1.4; // (in three dimensions: by the flat distance alone, under one in the air he'd "arrived" and dangled there, 2026-10-13: "If the enemy is in air, he kinda just hangs off of them?")
    if (gap < 0) { const air = !P.onGround; P.state = 'free'; P.meat = null; P.vx *= air ? 0.15 : 0.08; P.vz *= air ? 0.15 : 0.08; P.vy = air ? Math.max(Math.min(P.vy, 2), 0.5) : Math.min(P.vy, 2); if (air) P.heavy.hang = HV.PB_T; Cam.addTrauma(0.1); P.heavy.arriveAt = P.time; if (P.gun) P.gun.next = Math.min(P.gun.next, 0); FX.ring(c[0], c[1], c[2], 0.2, 1.2, { color: '#ffd28a', life: HV.PB_T, thick: 0.06 }); FX.ring(c[0], c[1], c[2], 0.45, 0.45, { color: '#ffffff', life: HV.PB_T, thick: 0.1 }); FX.glow(c[0], c[1], c[2], 0.9, '#ffd28a', HV.PB_T); Sound.say('pbCue'); return; } // there: point blank, at arm's length (fire now: twice the shot)
    // a click in the last PB_EARLY before he's there waits and fires as he arrives (2026-10-10, the user: "the meathook perfect hit is very hard
    // to nail": a click a hair early fired at range, and the pump's cycle, longer than the window, then shut it); the ring gold from then
    M.armed = gap / Math.max(8, (P.vx * dx + P.vy * dy + P.vz * dz) / d) < HV.PB_EARLY;
    { const u = 1 - clamp01(gap / M.d0), r = 0.45 + 1.6 * (1 - u) * (1 - u); FX.ring(c[0], c[1], c[2], r, r, { color: M.armed ? '#ffd28a' : '#ff9a5a', life: 0.035, thick: 0.03 + 0.05 * u }); } // (closing on them as he comes: when it meets the gold one he's there; fire then, the user: "it needs to be conveyed better")
    if (!M.big) { e.freezeFor(0.06); e.vx = e.vz = 0; } // a small one held on the hook (a big one isn't: it can swing at him)
    // a chain, not a winch (2026-10-07, the user: "I could strafe him as well, in the air with movement keys, a bit more control and more chain
    // like feeling"): it reels in at HOOK; inside its length he's free (gravity swings him, his momentum carries), at its length it holds him
    // and pulls; the movement keys push him round them (a strafe on the chain, as far as a third of the way round)
    if (M.L === undefined) { M.L = d; M.sp = Math.max(HV.HOOK * 0.6, Math.hypot(P.vx, P.vy, P.vz)); }
    M.L = Math.max(1.2, M.L - HV.HOOK * dt);
    const ux = dx / d, uy = dy / d, uz = dz / d, m2 = Math.hypot(mv[0], mv[1]);
    if (m2 > 0.2) { let sx = mv[0] / m2, sz = mv[1] / m2; const along = sx * ux + sz * uz; sx -= along * ux; sz -= along * uz; P.vx += sx * 30 * dt; P.vz += sz * 30 * dt; } // (the keys: across the chain)
    P.vy -= MV.GRAV * 0.55 * dt; // swinging under it
    const pull = P.vx * ux + P.vy * uy + P.vz * uz, want = HV.HOOK * 0.85; if (pull < want) { const a = Math.min(want - pull, 90 * dt); P.vx += ux * a; P.vy += uy * a; P.vz += uz * a; } // reeled: never slower toward them than the chain
    const sp = Math.hypot(P.vx, P.vy, P.vz), cap = HV.HOOK * 1.35; if (sp > cap) { P.vx *= cap / sp; P.vy *= cap / sp; P.vz *= cap / sp; }
    P.faceTo(c[0], c[2]); P.move(dt);
    { const ex = P.x - c[0], ey = P.y + 1.1 - c[1], ez = P.z - c[2], dd = Math.hypot(ex, ey, ez) || 1; if (dd > M.L) { const out = (P.vx * ex + P.vy * ey + P.vz * ez) / dd; if (out > 0) { P.vx -= ex / dd * out; P.vy -= ey / dd * out; P.vz -= ez / dd * out; } const k = Math.min(dd - M.L, 40 * dt) / dd; P.x -= ex * k; P.z -= ez * k; P.y -= ey * k; } } // at its length: no further out, and drawn in as it shortens (a swing that closes)
    const s = P.J.shR, L = Math.hypot(c[0] - s.x, c[1] - s.y, c[2] - s.z) || 1, m = this.aimArm(P, (c[0] - s.x) / L, (c[1] - s.y) / L, (c[2] - s.z) / L, 0.1), slack = clamp01((M.L - d) / 1.5);
    if (slack > 0.05) { const mx = (m[0] + c[0]) / 2, my = (m[1] + c[1]) / 2 - slack * 0.6, mz = (m[2] + c[2]) / 2, mid = this._mid || (this._mid = [0, 0, 0]); mid[0] = mx; mid[1] = my; mid[2] = mz; this.chain(m, mid); this.chain(mid, c); } else this.chain(m, c); // the chain: taut, or sagging when he's inside its length
    if (Math.floor(P.stateT / 0.04) !== Math.floor((P.stateT - dt) / 0.04)) FX.ghost(P, '#ffd9a0', 0.25, 0.18);
    if ((M.rattleT -= dt) <= 0) { M.rattleT = 0.055; Sound.say('chainRattle', { k: clamp01(Math.hypot(P.vx, P.vy, P.vz) / (HV.HOOK * 1.35)), pan: panOf(c[0], c[2]) }); } // the links running in through the gun
  },

  // ── the meteor (the user: "make him shoot above himself, to further increase his speed, and crater the ground he drops on"): C held
  // in the air (movement.js asks at the dive); the gun up, a blast over him drives him down; held, another every METEOR_T while the
  // magazine lasts (empty, a dry click and no more: the user, 2026-10-14, Q161, "Stop when empty"); the roof cratered where he lands, wider
  // and harder the faster he came ──
  meteor(P) {
    if (P.state === 'meathook') return false; P.leaveMoveState(); P.thr = null; P.meat = null; if (P.state === 'attack') P.attack = null;
    P.state = 'meteor'; P.stateT = 0; P.met = { next: HV.METEOR_T, n: 0, y0: P.y, v: 0, swelled: false }; P.anim.setProc(PROC_METEOR, 0.06); this.did(P, 'meteor');
    DiveFX.begin(P);
    Sound.diveStart(); if (DiveFX.mode(P) === 'shipped') FX.ring(P.x, P.y + 1, P.z, 0.2, 1.4, { color: '#ffffff', life: 0.25, thick: 0.06 }); // (the dive's own start: the user, 2026-10-07: "Why is his dive lacking all the work we put in to sell the epicness of Vee's dive?")
    if (this.shell(P, false)) this.meteorBlast(P); else { P.vy = Math.min(P.vy, -12); Sound.say('dryFire'); }
    return true;
  },
  meteorBlast(P) {
    const M = P.met; M.n++; M.lastAt = P.stateT; P.vy = Math.min(P.vy, 0) - (M.n === 1 ? HV.METEOR_V : HV.METEOR_ADD) * this.boom(P); P.vx *= 0.5; P.vz *= 0.5;
    const mz = this.blastFx(P, 0, 1, 0, 'blastJump', 1); Cam.kickDir(0, 1, 0, 0.9); Cam.addTrauma(0.12); if (DiveFX.mode(P) === 'shipped') FX.ghost(P, '#ffb070', 0.3, 0.2); if (M.n === 1) this.oomph(P, mz, 0, 1, 0, 1.2);
  },
  stateMeteor(P, dt, mv) {
    const M = P.met; if (!M) { P.state = 'free'; return; }
    if (Input.held('slide') && P.stateT >= M.next) { M.next += HV.METEOR_T; if (this.shell(P, false)) this.meteorBlast(P); else if (!M.dry) { M.dry = true; Sound.say('dryFire'); } } // (the magazine only: FB-697, "Why does clyde keep shooting on his dive down even when he's out of amno?")
    const m2 = Math.hypot(mv[0], mv[1]); if (m2 > 0.2) { P.vx += mv[0] / m2 * 8 * dt; P.vz += mv[1] / m2 * 8 * dt; } // a little steer on the way down
    P.vy -= MV.GRAV * 1.4 * dt; M.v = Math.max(M.v, -P.vy);
    if (!M.swelled) { const a = MV.GRAV * 1.4, h = P.y - World.groundAt(P.x, P.z, P.y), v = -P.vy, tHit = (-v + Math.sqrt(Math.max(0, v * v + 2 * a * h))) / a; if (tHit < 0.55 && v > 12) { M.swelled = true; Sound.diveSwell(tHit, v); } } // the dive's swell, timed to the roof
    P.move(dt); if (P.state !== 'meteor') return; this.aimArm(P, 0, 1, 0, 0.1);
    P.diveFX(-P.vy, dt); // the dive's air: the streaks, and past ~95 km/h his feet on fire
    if (DiveFX.mode(P) === 'shipped' && Math.floor(P.stateT / 0.03) !== Math.floor((P.stateT - dt) / 0.03)) FX.ghost(P, '#ffb070', 0.22, 0.16);
    if (P.state === 'meteor' && P.onGround) this.crater(P, M); // (the landing itself usually got there first: def.landing)
  },
  crater(P, M) { // the landing: everyone round it thrown out and up, the roof broken where he hit
    // (rebuilt 2026-10-07, the user: "the crater is sad. It's very shit": now the dive's impact, every layer of it, with his gunfire in it:
    // a real hole in the roof, the freeze, the flash, the zoom blur and the ink, the cracks glowing, the shockwave, the km/h; then the
    // shotgun's: a ring of muzzle fire, the spent shells, a smoke column; and he lands in it, one knee down, the gun smoking)
    const v = Math.max(8, M.v), x = P.x, y = P.y, z = P.z, heat = Math.max(0, (v - 26) / 40), R = Math.min(10, 2.6 + v / 10 + 0.3 * M.n), dmg = 18 + v * 1.1 + 6 * M.n;
    P.state = 'free'; P.met = null; P.vx *= 0.1; P.vz *= 0.1; P.vy = 0;
    // it costs him as the dive does, never the last point (the user, 2026-10-07: "the meteor keeps killing me, leave me at 1 hp": the landing went through the fall's damage)
    const pct = clamp01((v - 35) / 160); if (pct > 0) { P.hp = Math.max(1, P.hp - P.maxHp * pct); FX.redFlash = Math.max(FX.redFlash, pct); }
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn') continue; const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d > R + e.r || Math.abs(e.y - y) > 3) continue;
      const k = 1 - d / (R + e.r), L = d || 1; e.heavyAt = P.time;
      e.takeHit({ dmg: dmg * (0.5 + 0.5 * k), dir: [dx / L, dz / L], power: 3, kind: 'blast', gun: true, throw: [dx / L * (5 + 9 * k), 7 + 8 * k, dz / L * (5 + 9 * k)] });
    }
    // the roof: the clutter gone, a hole where he hit (the dive's crater), broken further out
    Breakables.blast(x, y + 0.3, z, R + 1, 5 + v * 0.05); Destruct.hit(x, y + 0.6, z, 1.5 + v * 0.05, 6 + v / 9); if (v > 20) Destruct.crater(x, y, z, 1 + v * 0.04); if (TownStructure.active) TownStructure.hit(x, y, z, R * 0.4, 6);
    // the moment: a freeze by the speed, the camera driven down, solo a beat of slow motion past the fastest (the dive's; never in co-op)
    Time.freeze(Math.min(0.3, 0.06 + v * 0.002)); /* (Time.freeze scales by the setting itself) */ if (!Time.coop && v > 45) Time.slowmo(0.3, 0.1, 0.3);
    Cam.addTrauma(Math.min(0.9, 0.4 + v * 0.01)); Cam.punchZoom(0.03 + v * 0.0006); Cam.kickDir(0, -1, 0, 1.4 + v * 0.04); Touch.haptic('finisher');
    const mode = DiveFX.mode(P), shipped = mode === 'shipped', dustWall = shipped || mode === 'hybrid';
    if (mode === 'astra' || mode === 'hybrid') DiveFX.live.contact(x, y, z, v, heat, R);
    if (dustWall) FX.shockwave(x, y + 0.2, z, 0.9 + v * 0.016, 1.4); if (shipped) FX.zoomBlur(x, y + 0.3, z, Math.min(0.85, 0.25 + v * 0.008)); if (shipped) FX.screenFlash(Math.min(0.5, 0.12 + v * 0.003), heat > 0 ? '#ffd2a0' : '#fff2dc');
    if (shipped && v > 22) P.ink(x, y + 0.6, z, Math.min(1, (v - 22) / 45), '#ff8a3a');
    if (dustWall) FX.ring(x, y + 0.04, z, 0.2, R, { color: '#ffffff', life: 0.45, thick: 0.08, ground: true }); if (dustWall) FX.ring(x, y + 0.05, z, 0.3, R * 1.35, { color: '#ffb070', life: 0.5, thick: 0.14, ground: true });
    if (dustWall) FX.ring(x, y + 0.04, z, 0.2, R * 0.55, { color: '#ff6a2a', life: 0.35, thick: 0.12, ground: true });
    // the cracks, running out and glowing with the heat of it
    if (shipped) for (let i = 0, n = 8 + Math.floor(v / 7); i < n; i++) {
      let a = crand(0, TAU), px = x, pz = z; const L = R * crand(0.6, 1.15);
      for (let k = 0; k < 3; k++) { a += crand(-0.5, 0.5); const s = L / 3, qx = px + Math.sin(a) * s, qz = pz + Math.cos(a) * s; FX.slashLine(px, y + 0.03, pz, qx, y + 0.03, qz, { color: '#ff6a2a', width: 0.05 + v * 0.0012, life: 1.4 + v * 0.012, delay: k * 0.03 }); px = qx; pz = qz; }
    }
    DiveFX.cracks(P, shipped, x, y, z, 8 + Math.round(R), R * 0.9, { color: '#ffb070', width: 0.05, life: 2.4 });
    Impact.hit(0.035 * v * v + 12 * M.n, 'disc', [x, y, z], [Math.sin(P.yaw), Math.cos(P.yaw)]); // (localhost: the scar, by the fall and the rounds behind it: CS-239)
    if (dustWall) FX.impactLines(x, y + 0.2, z, { n: 16 + Math.floor(v * 0.2), len: [1.5, 3 + v * 0.05], flat: true, life: 0.18, r0: 0.8, color: '#ffd2a0', width: 0.04 }); if (dustWall) FX.impactLines(x, y + 0.5, z, { n: 10, len: [1.2, 3], dir: [0, 1, 0], spread: 0.5, life: 0.16, r0: 0.3, color: '#ffffff' });
    // the debris and the gunfire in it: a column of dust and smoke, the roof's chips, sparks and welding fire, the spent shells
    if (dustWall) FX.dust(x, y, z, Math.floor(26 + v * 0.6), { speed: 5 + v * 0.09, size: [0.4, 1 + v * 0.01], up: 3 });
    if (shipped) for (let i = 0; i < 6; i++) FX.dust(x + crand(-0.4, 0.4), y + 0.4 + i * 0.6, z + crand(-0.4, 0.4), 2, { speed: 0.6, size: [0.6, 1.2], up: 2 + i * 0.6 });
    if (shipped) FX.burst(x, y + 0.2, z, 36, { dir: [0, 1, 0], spread: 1.25, speed: [6, 20 + v * 0.1], colors: ['#ffffff', '#ffd9a0', '#ff6a3a'], life: [0.15, 0.5] }); if (shipped) FX.weld(x, y + 0.3, z, Math.floor(20 + v * 0.5), { dir: [0, 1, 0], spread: 1.4, speed: [4, 8 + v * 0.1] });
    if (shipped) for (let i = 0, n = Math.floor(12 + v * 0.3); i < n; i++) FX.shard(x + crand(-1, 1), y + 0.1, z + crand(-1, 1), crand(-5, 5) * (1 + v * 0.02), crand(4, 10) * (1 + v * 0.01), crand(-5, 5) * (1 + v * 0.02), { size: crand(0.05, 0.16), color: '#2a2832', life: 1.6 });
    for (let i = 0; i < 4 + M.n; i++) FX.shard(x + crand(-0.3, 0.3), y + 0.9, z + crand(-0.3, 0.3), crand(-2, 2), crand(3, 6), crand(-2, 2), { size: 0.045, color: '#d8a040', life: 1.4 }); // the spent shells
    if (shipped) for (let i = 0; i < 20 + v * 0.5; i++) FX.ember(x + crand(-R, R) * 0.6, y + 0.1, z + crand(-R, R) * 0.6, { vy: crand(1, 5), life: crand(0.6, 1.6), color: cchance(0.4) ? '#ffe28a' : '#ff6a2a' });
    if (FX.dark <= 0) FX.keyLight(x, y + 0.5, z, 1.5 * Settings.get('flashes'), '#ffb070'); // (2.2 and the welding fire whited the screen out for most of a second)
    if (Game.mode === 'playground') FX.text(x, y + 2.6, z, `${Math.round(v * 3.6)} km/h`, { size: 22 + Math.min(40, v * 0.2), color: '#ff9a5a', life: 1.6, pop: 2 });
    Sound.diveImpact(v); Sound.say('blast', { pan: 0 }); P.squash(Math.max(0.55, 0.78 - v * 0.004));
    P.anim.play(A.hMeteorLand, 1); // down in it, one knee to the roof, the gun smoking; up again (moving cuts it short)
    Flourish.start(P, 'shoulder', 2.5); // and up out of it with the gun on his shoulder
  },

  // ── melee (its own key): by what's in reach; the HUD shows which ──
  canMelee(P) { const s = P.state; return ['free', 'dash', 'slide', 'thrust', 'wallrun', 'launch'].includes(s) || (s === 'attack' && P.attack && P.attack.t >= P.attack.def.cancel); },
  what(P) {
    const H = P.heavy; if (H.carry) return { k: 'throw' };
    if (!this.canMelee(P)) return null;
    const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); let kick = null, kd = 1e9;
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn' || e.state === 'flung' || Math.abs(e.y - P.y) > 1.6) continue;
      const dx = e.x - P.x, dz = e.z - P.z, dd = Math.hypot(dx, dz), d = dd - e.r, front = (dx * fx + dz * fz) / (dd || 1);
      if (d < HV.KICK_R && front > (e.isDown && e.isDown() ? -0.3 : 0.35) && d < kd) { kd = d; kick = e; } // (one lying there: the boot punts it)
    }
    if (kick) return { k: 'kick', e: kick };
    let prop = null, pd = HV.LIFT_R;
    for (const b of Breakables.list) { if (!b.alive || b.carried || Math.abs(b.y - P.y) > 1) continue; const d = Math.hypot(b.x - P.x, b.z - P.z) - b.r; if (d < pd) { pd = d; prop = b; } }
    return prop ? { k: 'prop', b: prop } : null;
  },
  melee(P, dt) {
    const H = P.heavy; H.ctx = this.what(P);
    if (H.press) { // a press by a prop: a tap kicks it, a hold lifts it
      const held = Input.held('melee'); H.press.t += dt;
      if (!held || H.press.t >= HV.PTAP) { const b = H.press.b; H.press = null; if (b.alive && !b.carried && this.canMelee(P)) { if (held) this.lift(P, b); else this.kickProp(P, b); } }
      return;
    }
    if (!Input.peek('melee', 0.15)) return;
    const w = H.ctx; if (!w && !this.canMelee(P)) return; // (kept a moment, until he can)
    Input.take('melee');
    if (!w) return this.kick(P, null); // nothing in reach: the boot at the air
    if (w.k === 'throw') this.throwProp(P);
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
    const f = P.J.ftR, c = e.center, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); e.heavyAt = P.time; this.did(P, 'boot');
    FX.star(f.x, f.y, f.z, 1.1, { color: '#fff2dc', life: 0.07, rot: crand(0, 3) }); FX.ring(c[0], c[1], c[2], 0.2, 1.8, { color: '#ffd9a0', life: 0.18 });
    FX.burst(c[0], c[1], c[2], 18, { dir: [fx, 0.25, fz], spread: 0.5, speed: [6, 16], colors: ['#ffffff', '#ffd9a0'], life: [0.08, 0.22] }); FX.dust(c[0], e.y + 0.6, c[2], 8, { dir: [fx, fz], speed: 5 });
    Cam.addTrauma(0.22);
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
    if (P.parryWin > 0 || P.state === 'hurt' || P.state === 'dead') return this.drop(P); // a parry (always yours) or a blow: it falls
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
  shotThrow(form, brk, dx, dz, dist, K0 = 1) {
    if (brk) return [dx * 9, 3, dz * 9];
    if (form === 'slug') return [dx * 11 * K0, 3 + K0, dz * 11 * K0]; // (the loaded slug: the whole shot in one round, it throws at any range)
    const near = clamp01(1 - (dist - 6) / 8), K = { shotgun: 1.6, pump: 1.6, double: 1.8, drum: 0.9, howitzer: 1.2 }[form]; // a pellet's share: a blast's add up close in (the double's eighteen, the drum's six again and again: a juggle)
    if (K) { const k = K * near * K0; return [dx * k, 0.5 * k, dz * k]; } // (K0: a loaded blast's pellets each a little less, so the throw grows as the root of its shells)
    if (form === 'sniper') return [dx * 10, 3, dz * 10];
    if (form === 'dome' || form === 'spree') return [dx * 0.6, 0.2, dz * 0.6];
    return [dx * 1.2, 0.3, dz * 1.2]; // a pistol round: a shove (a flying body takes it, the standing barely)
  },
  // the howitzer's shell bursting where it landed: whoever's near thrown out of it, the clutter and the walls with it
  burst(P, x, y, z, R, brk) {
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn') continue; const c = e.center, dx = c[0] - x, dz = c[2] - z, d = Math.hypot(dx, c[1] - y, dz); if (d > R + e.r) continue;
      const k = 1 - d / (R + e.r), L = Math.hypot(dx, dz) || 1; e.heavyAt = P.time;
      e.takeHit({ dmg: (18 + 22 * k) * (brk ? 1.4 : 1), dir: [dx / L, dz / L], power: 2.4, kind: 'blast', gun: true, throw: [dx / L * (6 + 10 * k), 5 + 5 * k, dz / L * (6 + 10 * k)] });
    }
    Breakables.blast(x, y, z, R, 4); Destruct.hit(x, y, z, R * 0.5, 5);
    FX.ring(x, y, z, 0.2, R * 1.2, { color: '#ff9a5a', life: 0.3, thick: 0.1 }); FX.burst(x, y, z, 40, { speed: [6, 18], colors: ['#ffffff', '#ffd9a0', '#ff6a3a'], life: [0.1, 0.4] }); FX.glow(x, y, z, R * 0.8, '#ff9a5a', 0.15);
    FX.dust(x, y, z, 16, { speed: 6, size: [0.3, 0.8], up: 2 }); FX.shockwave(x, y, z, 0.6, 1.2); if (FX.dark <= 0) FX.keyLight(x, y, z, 1.6 * Settings.get('flashes'), '#ffb070');
    const dd = Math.hypot(x - P.x, z - P.z); Cam.addTrauma(Math.max(0.12, 0.5 - dd * 0.02)); Sound.say('blast', { pan: panOf(x, z) });
  },
  isHead(e, y) { return !e.inBody() && y > e.y + e.h * 0.8; },
  marker(P, e, head) {
    const H = P.heavy; if (!H) return; H.mk = 0.2; H.mkHead = head; H.mkKill = !e.alive; e.heavyAt = P.time;
    if (H.tickAt === P.time) return; H.tickAt = P.time; // (one tick a step: a shotgun blast is one)
    Sound.say(!e.alive ? 'killTick' : head ? 'headTick' : 'hitTick');
  },

  // ── his body: the gun's hold, the gun swung the way a blast went, a prop held over his head, the gun's kick leaning him back ──
  pose(P, p, dt) {
    Gun.pose(P, p, dt); const H = P.heavy; if (!H || P.state === 'pull') return; // (PULL's body is its own, kick and all: pull.js)
    if (P.anim.clip === A.hPointBlank) p.bP = wrapAngle(p.bP); // (the spin is a full turn: what's handed back is the same angle, never unwound)
    // a blast (or the hook): the gun arm out the way it fires, the barrel along it; swung round while it loads (the press), held after,
    // kicked by the recoil; the free hand off the gun and out for balance; the chest turned for one behind him
    const B = H.bl, L = H.ld; let d = null, w = 0, rec = 0;
    const burn = P.time - (H.heldAt ?? -9) < HV.AUTO_T * 2; // (the drum's burn: braced, a shudder, not a kick a shot)
    if (B) { d = B; w = Ease.outCubic(clamp01(B.t / (B.v ? B.v.ramp : 0.12))); rec = Math.exp(-Math.max(0, B.T - B.t) / (B.k ? 0.08 + 0.03 * Math.min(2, B.k - 1) : 0.05)) * (burn ? 0.2 : B.v ? B.v.rec : 1) * sstep(0, 0.03, B.T - B.t); } // (the kick rises over its first 30 ms: in one frame it jolted his whole body, 2026-11-26) // (a loaded one's kick lasts longer)
    else if (L && !L.auto && L.key !== 'attack' && L.n > 0) { const q = this.planDir(P, L); H.planV = H.planV || this.blastV(P); d = { dx: q[0], dy: q[1], dz: q[2], v: H.planV }; w = Ease.outCubic(clamp01(L.t / 0.07)); } // (a loaded one keeps the look it swung round to)
    if (d) {
      const a = this.armT(d.dx, d.dy, d.dz, P.yaw + p.yaw + p.cYaw, d.v); p.cYaw -= a.tw * w; p.yaw -= a.tw * 0.35 * w;
      for (const k of ['rR', 'aR', 'yR', 'bY', 'bP']) p[k] = lerp(p[k], a[k], w); p.bR = lerp(p.bR || 0, Math.PI / 2, w);
      if (rec > 0.01) { p.rR -= 0.09 * rec * w; p.bP += 0.32 * rec * w; p.cLean -= 0.06 * rec * w; } // the kick: the gun driven back and up, the chest rocked
      if (B && B.k && rec > 0.01) { // and through him (CS-222, the blasts' look): the body thrown off the blast's line, the hips knocked down; a loaded one more
        // (2026-11-26, the user: "when Clyde shoots a big shot his whole body like, folds back in a very unnatural way". The cannon's frame
        // stacked H_RECOIL's 14°, 30° more at the hips here, 14° in the chest, the gun kick's 10° and Embodied's 14°: over 70° of fold at the
        // waist, the head thrown 35° back. One recoil now, the way a body takes a big gun: the arms and the gun take the kick (above), the
        // chest rocks back off the hips (≤ ~12° here), the hips sink into the knees and are driven back, the head lags the chest and comes
        // after it (overlap: a little forward on the kick, never snapped back), and the rest is the shove of the whole body (loadedShot's thrust)
        const K = Math.min(2.2, B.k) * rec, fw = d.dx * Math.sin(P.yaw) + d.dz * Math.cos(P.yaw), dn = Math.max(0, -d.dy);
        p.lean -= 0.07 * fw * K; p.cLean -= 0.05 * K; p.hz = (p.hz || 0) - 0.06 * fw * K; p.hy = (p.hy || 0) - 0.05 * (0.5 + dn) * K;
        p.hdP += 0.06 * K * (1 - rec); p.cYaw += 0.12 * K * (d.v ? Math.sign(d.v.j) || 1 : 1);
      }
      const out = d.dy < -0.6 ? 1 : -1, F = d.v ? BLAST_FREE[d.v.f] : null; p.rL = lerp(p.rL, F ? F.rL : 0.42, w); p.aL = lerp(p.aL, (out > 0 ? -1.2 : -0.7) + (F ? F.aL : 0), w); p.yL = lerp(p.yL, (out > 0 ? -0.1 : -0.25) + (F ? F.yL : 0), w); p.grip = 0; // (the free arm flung out: up and wide over a blast down; varied)
      if (d.v) { p.hdY -= 0.25 * d.v.j * w; p.cLean += 0.05 * d.v.j * w; } // (and the head and chest a little different each time)
    }
    const k = Ease.inOutSine(H.liftK); if (k > 0) { const C = A.H_CARRY; for (const c of ['rR', 'aR', 'yR', 'rL', 'aL', 'yL', 'bY', 'bP', 'lY', 'lP', 'grip', 'hdP']) p[c] = lerp(p[c], C[c], k); p.lean = lerp(p.lean, C.lean, k * 0.6); }
    const g = (P.gun && P.gun.kick) * (burn ? 0.2 : 1) * (B && B.k ? 0.3 : 1); if (g > 0) { p.lean -= 0.04 * g; p.hz = (p.hz || 0) - 0.02 * g; } // the shot's weight goes into him (a loaded one's is the recoil above: not twice)
  },
  render(ent) {
    Gun.place(ent, ent === Player ? Gun.held(ent.gun) : ent.gunForm); hideBlade(ent);
    if ((ent === Player ? Gun.held(ent.gun) : ent.gunForm) === 'giga') Gun.gigaArms(ent, ent === Player ? ent.gun.gigaK || 0 : 1); // the Gigaflare: his arms are the guns
    if (ent.heavy && ent.heavy.liftK > 0.3 && ent.fig && ent.fig.guns) for (const k in ent.fig.guns) ent.fig.guns[k].visible = false; // both hands on what he's lifting
    if (ent === Player && ent.gun && ent.gun.dome) Gun.domeDraw(ent);
    const f = ent.fig, eyes = ent === Player && !!ent.fpp; if (f) f.setHeadVisible(!eyes);
    if (ent.ribbons && ent.ribbons.hair) ent.ribbons.hair.mesh.visible = !eyes && ent.visible !== false && (!f || f.ribbonOn('hair'));
  },
  // ── the HUD: the gun's (crosshair, the shells, the ladder), the hit marker, what melee will do and on whom, the meathook's mark ──
  hud(ctx, W, H0, s, proj) {
    Gun.hud(ctx, W, H0, s, proj);
    const P = Player, H = P.heavy; if (!H || P.state === 'dead') return;
    const cx = W / 2, cy = H0 / 2; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 3 * s;
    if (Variant.is('cSlide', 'B') && H.ps) { const n = H.ps.n; ctx.font = `${9 * s}px ${FONT.mono}`; ctx.textAlign = 'center'; ctx.fillStyle = n ? '#ffd28a' : 'rgba(255,255,255,0.35)'; ctx.fillText(`SLIDE ${'●'.repeat(n)}${'○'.repeat(PS.N - n)}`, cx, cy + 92 * s); } // (the Power Slide's charges)
    if (H.mk > 0) { // the hit marker: four ticks round the crosshair (gold on a head, red and wider on a kill)
      const a = H.mk / 0.2, g = (H.mkKill ? 9 : 7) * s, l = (H.mkKill ? 7 : 5) * s; ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.strokeStyle = H.mkKill ? '#ff4a3a' : H.mkHead ? '#ffd28a' : '#ffffff'; ctx.lineWidth = (H.mkKill ? 2.4 : 1.8) * s; ctx.beginPath();
      for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.moveTo(cx + sx * g, cy + sy * g); ctx.lineTo(cx + sx * (g + l), cy + sy * (g + l)); } ctx.stroke(); ctx.globalAlpha = 1;
    }
    { // the meathook: its recharge (an arc left of the crosshair) and, ready, a hook's mark on what X would bite
      const r = 7 * s, ax = cx - 26 * s, k = 1 - H.hookCD / HV.HOOK_CD; ctx.lineWidth = 2 * s;
      ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.arc(ax, cy, r, 0, TAU); ctx.stroke();
      ctx.strokeStyle = k >= 1 ? '#ffd9a0' : 'rgba(255,217,160,0.55)'; ctx.beginPath(); ctx.arc(ax, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
      const e = H.aimE; if (e) { const c = this.hookPt(e), q = proj(c[0], c[1], c[2]); if (q) { const b = 10 * s; ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 2 * s; ctx.beginPath(); for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.moveTo(q[0] + sx * b, q[1] + sy * (b - 4 * s)); ctx.lineTo(q[0] + sx * b, q[1] + sy * b); ctx.lineTo(q[0] + sx * (b - 4 * s), q[1] + sy * b); } ctx.stroke(); } }
    }
    const w = H.ctx; if (w) { // what melee does now, and on whom
      const L = Input.label('melee'), txt = { kick: `${L} · BOOT`, prop: `${L} · KICK · HOLD: LIFT`, throw: `${L} OR CLICK · THROW` }[w.k];
      ctx.textAlign = 'center'; ctx.font = `${9 * s}px ${FONT.mono}`; ctx.fillStyle = '#e8e0d8'; ctx.fillText(txt, cx, cy - 22 * s);
      const t = w.e || w.b; if (t) { const q = proj(t.x, (t.y || 0) + (w.e ? (w.e.isDown && w.e.isDown() ? 0.6 : t.h * 0.62) : t.h + 0.3), t.z); if (q) { const r = 8 * s; ctx.strokeStyle = 'rgba(232,224,216,0.8)'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(q[0], q[1] - r); ctx.lineTo(q[0] + r, q[1]); ctx.lineTo(q[0], q[1] + r); ctx.lineTo(q[0] - r, q[1]); ctx.closePath(); ctx.stroke(); } }
    }
    ctx.restore();
  },
  // under the crosshair (clyde.js's HUD asks): the magazine's shells, the ones past its size in gold (the overflow), the ones loaded
  // in a held blast lifted out of the row (Weight's in gold) with their count, the reload's bar with its gold, a kill's shells back
  shellsHud(ctx, x, y, s, G, S) {
    const H = Player.heavy, L = H && H.ld, n = S.mag, tot = Math.min(24, Math.max(n, G.ammo)), gap = (tot > 8 ? 5 : 7) * s, w = (tot > 8 ? 2.4 : 3.4) * s, x0 = x - (tot - 1) * gap / 2;
    ctx.font = `${9 * s}px ${FONT.mono}`;
    if (G.rel > 0) { // the reload: a bar that fills under the shells; the gold is the sweet spot (clyde.js Gun.reloadBar: on a phone, big)
      Gun.reloadBar(ctx, x, y + 8 * s, s, G, hudCanvas.width, 5); const tch = typeof Touch !== 'undefined' && Touch.on;
      ctx.font = `${tch ? 13 * DPR : 9 * s}px ${FONT.mono}`; ctx.fillStyle = '#ff8a6a'; ctx.fillText(`RELOADING · ${Input.label('reload')} IN THE GOLD`, x, y - 12 * s); ctx.font = `${9 * s}px ${FONT.mono}`;
    }
    for (let i = 0; i < tot; i++) { ctx.fillStyle = i < G.ammo ? (i >= n ? '#ffd28a' : i === G.ammo - 1 && G.breaker > 0 ? '#ffb070' : '#f4efe4') : 'rgba(255,255,255,0.15)'; ctx.fillRect(x0 + i * gap - w / 2, y - 4 * s, w, 8 * s); }
    if (G.ammo > 24) { ctx.fillStyle = '#ffd28a'; ctx.textAlign = 'left'; ctx.fillText(`+${G.ammo - 24}`, x0 + tot * gap, y + 3 * s); ctx.textAlign = 'center'; }
    if (L && L.n > 0) { // the loaded shells, lifted out of the row
      const lg = 8 * s, lx = x - (L.n - 1) * lg / 2, ly = y - 24 * s;
      for (let i = 0; i < Math.min(L.n, 20); i++) { ctx.fillStyle = i < L.mag ? '#ffffff' : '#ffb040'; ctx.fillRect(lx + i * lg - 2 * s, ly, 4 * s, 9 * s); }
      ctx.fillStyle = L.n > L.mag ? '#ffb040' : '#ffffff'; ctx.fillText(`×${L.n}`, x, ly - 5 * s);
    }
    const R = H && H.run; if (R && R.t > 0 && R.pts > 0) { // the run: its points toward the finale, a hairline that empties as its time does
      const ry = y + 34 * s + (G.rel > 0 ? Gun.relDrop || 0 : 0), w2 = 60 * s; ctx.globalAlpha = Math.min(1, R.t * 2); ctx.fillStyle = R.pts >= HV.FINALE - 2 ? '#ffd28a' : '#e8e0d8'; ctx.fillText(`RUN ${R.pts} / ${HV.FINALE}`, x, ry);
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x - w2 / 2, ry + 4 * s, w2, 1.5 * s); ctx.fillStyle = '#ffd28a'; ctx.fillRect(x - w2 / 2, ry + 4 * s, w2 * clamp01(R.t / HV.RUN_T), 1.5 * s);
      if (R.add) { ctx.fillStyle = '#ffd28a'; ctx.fillText(`+${R.add.n}`, x + 44 * s, ry - (0.7 - R.add.t) * 12 * s); }
      ctx.globalAlpha = 1;
    }
    if (H && H.back) { ctx.globalAlpha = Math.min(1, H.back.t * 2); ctx.fillStyle = '#ffd28a'; ctx.fillText(`+${H.back.n}`, x0 + tot * gap + 10 * s, y - 8 * s - (0.8 - H.back.t) * 10 * s); ctx.globalAlpha = 1; } // a kill's shells, coming back
  },
};

// ── the poses (placeholders: the mechanics first, then the animation pass) ──
// The blast behind: low, leaning into it, a leg trailing; the blast in front, standing: the kick of it rocking him back on his heels;
// the boot: a push kick, the heel driven through with the hips; a prop held over his head, and thrown
A.H_THRUST = PD({ hy: -0.16, hz: 0.08, lean: 26, hdP: -10, rR: 0.32, aR: 60, yR: -0.3, bY: 0, bP: -40, bR: 90, rL: 0.34, aL: -60, yL: -0.32, grip: 0, fRx: 0.14, fRz: -0.38, fRy: 0.18, fLx: -0.13, fLz: 0.28 });
// the ways round for a blast (Heavy.blastV): behind him (scaled by how far behind) and under him (dn); 0 is the approved one, low along his
// right side ("His arm on the back and underneath look awesome", 2026-10-07): the others join it, never replace it
const BLAST_V = [
  { twK: 1, tw: 0, rR: 0, yR: 0, aR: 0, dn: { rR: 0, yR: 0, aR: 0 } }, // low along his side; beside his leg
  { twK: 0.6, tw: 0, rR: -0.18, yR: 0.42, aR: -0.12, dn: { rR: -0.22, yR: 0.04, aR: -0.55 } }, // over his shoulder, the barrel back past his ear; down between his feet
  { twK: 1.3, tw: 0.15, rR: 0.06, yR: 0.1, aR: 0.22, dn: { rR: 0.1, yR: 0.06, aR: 0.35 } }, // out wide at arm's length, twisted round to look; out wide of him
  { twK: 0.8, tw: 0, rR: -0.2, yR: -0.1, aR: -0.2, dn: { rR: -0.12, yR: -0.06, aR: 0.15 } }, // tucked under his arm, close to the hip; close at his side
];
const BLAST_FREE = [{ rL: 0.42, aL: 0, yL: 0 }, { rL: 0.4, aL: -0.7, yL: 0.32 }, { rL: 0.5, aL: 0.4, yL: 0.15 }, { rL: 0.34, aL: -0.35, yL: -0.18 }]; // the free arm: out; up and back; forward for balance; low
const PROC_THRUST = procStatic(A.H_THRUST);
// (2026-11-26: the feet his stance's way round, the left ahead and the gun side braced behind (moves.js MOVES.stance); they were the other
// way, so every big shot swapped his feet in 40 ms. The lean 14° → 6°: Heavy.pose's recoil does the rest, once)
A.H_RECOIL = PD({ hy: -0.12, hz: -0.06, lean: -6, hdP: 8, rR: 0.36, aR: 14, yR: -0.2, bY: 0, bP: 6, bR: 90, rL: 0.4, aL: -12, yL: -0.18, grip: 0, fRx: 0.16, fRz: -0.3, fLx: -0.15, fLz: 0.24, fLy: 0.04 });
const PROC_RECOIL = procStatic(A.H_RECOIL);
// the meteor (2026-10-07, the user: "his pose is also so straight up for falling from such a height and such a speed"): pitched over head
// first into the dive, the legs trailing up behind, the free arm swept back, his eyes on the roof; the faster, the further over; in its
// last fifth of a second he swings his feet under him for the landing (the time left to the roof). The gun arm: up over him (Heavy.pose)
A.H_METEOR = PD({ hy: 0, lean: 52, cLean: 8, hdP: 34, rR: 0.3, aR: 20, yR: 0.3, bY: 0, bP: 88, bR: 90, rL: 0.36, aL: -120, yL: -0.05, grip: 0, fRx: 0.15, fRz: -0.42, fRy: 0.62, fLx: -0.14, fLz: -0.2, fLy: 0.3, tR: 50, tL: 35 });
A.H_METEOR_LAND = PD({ hy: -0.16, lean: 26, hdP: 20, rR: 0.3, aR: 20, yR: 0.3, bY: 0, bP: 88, bR: 90, rL: 0.36, aL: -70, yL: -0.3, grip: 0, fRx: 0.17, fRz: 0.12, fRy: 0.16, fLx: -0.16, fLz: -0.14, fLy: 0.2, tR: 20, tL: 20 });
// Upright, then over (FB-669, 2026-10-13, the user: "his original pose was him shooting the shot gun above him to propell him down
// faster, now he's kinda laying down"; C picked: "C sounds best to me too!"): upright while the blasts come, the gun straight up, the
// knees tucked under him; a breath after the last one he pitches over into the head-first dive. Approved 2026-10-13: "I think I like his new
// upright then bend over meteor pose, 10/10 approved!" (FB-700): it is the meteor, the option gone
A.H_METEOR_UP = PD({ hy: 0, lean: 10, cLean: 4, hdP: 30, rR: 0.3, aR: 20, yR: 0.3, bY: 0, bP: 88, bR: 90, rL: 0.4, aL: -80, yL: -0.35, grip: 0, fRx: 0.16, fRz: 0.14, fRy: 0.32, fLx: -0.15, fLz: 0.04, fLy: 0.62, tR: 30, tL: 70 });
function PROC_METEOR(e, out) {
  const v = Math.max(0, -e.vy), h = Math.max(0, e.y - World.groundAt(e.x, e.z, e.y + 0.1)), g = MV.GRAV * 1.4, tg = (-v + Math.sqrt(v * v + 2 * g * h)) / g, land = sstep(0.24, 0.08, tg);
  lerpPose(A.H_METEOR, A.H_METEOR_LAND, land, out);
  const up = e.met ? (1 - sstep(HV.METEOR_T * 1.3, HV.METEOR_T * 2.4, e.stateT - (e.met.lastAt || 0))) * (1 - land) : 0;
  if (up > 0) lerpPose(out, A.H_METEOR_UP, up, out);
  const k = clamp01((v - 20) / 50) * (1 - up); out.lean += 0.3 * k * (1 - land); out.fRz -= 0.1 * k; out.fRy += 0.1 * k; // (faster: further over, stretched out)
  out.hdY += Math.sin(e.time * 31) * 0.02 * k; return out; // (the air tearing at him)
}
// the point blank, landed (2026-10-07): the shot kicks the gun up out of their chest while he drives on into them; one hand, the arm out, the
// gun spun forward a full turn round his hand; caught, and back to low ready (its own arms: Gun.pose leaves them; moving cuts it short)
A.H_PB_KICK = PD({ hz: 0.12, lean: 18, cLean: 6, hdP: 6, rR: 0.42, aR: 10, yR: 0.02, bY: 0, bP: 40, bR: 90, rL: 0.44, aL: -14, yL: -0.06, grip: 0, hy: -0.05, fRx: 0.15, fRz: 0.34, fLx: -0.15, fLz: -0.24, fLy: 0.03, tL: 30 });
A.H_PB_OUT = PD({ hz: 0.06, lean: 6, cYaw: 10, hdP: 4, rR: 0.5, aR: 46, yR: -0.12, bY: 30, bP: 0, bR: 90, rL: 0.3, aL: -64, yL: -0.36, grip: 0, fRx: 0.16, fRz: 0.24, fLx: -0.15, fLz: -0.2 });
A.hPointBlank = clip(0.85, [
  K(0.05, A.H_PB_KICK, 'snap'), // (the kick is the moment)
  K(0.2, A.H_PB_OUT, 'inOutSine'),
  K(0.42, P({ bP: A.H_PB_OUT.bP - TAU, yR: A.H_PB_OUT.yR + 0.03 }, A.H_PB_OUT), 'linear'), // the spin: a full turn forward round his hand
  K(0.5, P({ bP: A.H_PB_OUT.bP - TAU, yR: A.H_PB_OUT.yR - 0.03 }, A.H_PB_OUT), 'outQuad'), // caught (clack-clack)
  K(0.85, PD({ lean: 8, hdP: 4, rR: 0.2, aR: 24, yR: -0.2, bY: -14, bP: -38 - 360, bR: 90, rL: 0.4, aL: -8, yL: -0.36, grip: 0, fRx: 0.16, fRz: -0.09, fLx: -0.15, fLz: 0.1 }), 'inOutSine'),
]);
A.hPointBlank.soft = true; A.hPointBlank.arms = true; A.hPointBlank.spin = true; // (the lint: the gun's full turn is meant)
// the landing in the crater: one knee down, the free hand on that knee, the gun's barrel pointed into the hole, smoking; held; up
A.H_CRATER = PD({ hy: -0.56, lean: 36, cLean: 6, hdP: 16, hdY: -6, rR: 0.42, aR: 40, yR: -0.5, bY: 14, bP: -64, bR: 90, rL: 0.34, aL: -18, yL: -0.52, grip: 0, fRx: 0.18, fRz: 0.36, fRy: 0, fLx: -0.17, fLz: -0.42, fLy: 0, tL: 60, sq: 0.9 });
A.hMeteorLand = clip(1.0, [K(0.05, A.H_CRATER, 'outQuad'), K(0.45, P({ hy: A.H_CRATER.hy + 0.02, lean: A.H_CRATER.lean - d2r(4) }, A.H_CRATER), 'inOutSine'), K(1.0, A.STANCE, 'inOutSine', 0.5)]);
A.hMeteorLand.soft = true; A.hMeteorLand.arms = true; // (moving cuts it short; its arms are its own: Gun.pose leaves them)
A.hKick = clip(0.48, [
  K(0.09, PD({ hy: -0.04, lean: -6, hdP: 4, rR: 0.36, aR: 40, yR: -0.12, bY: 0, bP: 4, bR: 90, rL: 0.3, aL: -60, yL: -0.24, grip: 0, fRx: 0.1, fRz: 0.28, fRy: 0.62, fLx: -0.14, fLz: -0.12 }), 'outQuad'), // the chamber (0.09 s, was 0.07: slower than the kick, CS-207)
  K(0.113, PD({ hy: -0.03, hz: 0.04, lean: -15, hdP: 7, rR: 0.39, aR: 37, yR: -0.09, bP: 4, bR: 90, aL: -69, yL: -0.21, fRx: 0.07, fRz: 0.7, fRy: 0.71, fLx: -0.13, fLz: -0.12, sq: 0.97 }), 'snap', 1), // the contact: the foot at its fastest, driving through (CS-207)
  K(0.13, PD({ hy: -0.02, hz: 0.06, lean: -22, hdP: 10, rR: 0.42, aR: 34, yR: -0.04, bY: 0, bP: 4, bR: 90, rL: 0.32, aL: -80, yL: -0.18, grip: 0, fRx: 0.06, fRz: 0.95, fRy: 0.78, fLx: -0.12, fLz: -0.12, sq: 0.95 }), 'outQuad'), // (the standing foot under his hips, 0.12 behind, was 0.24: he read as tipping forward over it)
  K(0.27, PD({ hy: -0.03, hz: 0.05, lean: -18, hdP: 8, rR: 0.42, aR: 34, yR: -0.04, bY: 0, bP: 4, bR: 90, rL: 0.32, aL: -80, yL: -0.18, grip: 0, fRx: 0.07, fRz: 0.82, fRy: 0.66, fLx: -0.12, fLz: -0.12 }), 'outBackSoft'),
  K(0.48, A.STANCE, 'inOutSine', 0.5),
]);
// The boot's follow-through (2026-11-26, the animation pass; Try options → Clyde → Boot, A as approved): the leg and the torso snapped
// together, the chest 16° back in two frames on the contact (dev/tools/pop-audit.mjs: the head at 1,000 m/s²). B overlaps them: the leg
// drives out on the same frames, the torso counter-leans a beat behind it and keeps going a little past the contact, the head after it
if (typeof Variant !== 'undefined') Variant.defs.cBoot = { name: 'His boot', short: 'Boot', group: 'clyde', def: 'B',
  opts: [['A', 'As approved', 'the leg and the torso snap back together on the contact'], ['B', 'Overlapped', 'the leg snaps, the torso leans back a beat behind it and carries on past the contact']],
  onSet() { bootKeys(); } };
const BOOT_A = A.hKick.keys.map((k) => ({ ...k, p: copyPose(k.p) }));
const BOOT_B = BOOT_A.map((k, i) => { const q = { ...k, p: copyPose(k.p) }; const L = [null, -11, -15, -21][i], H = [null, 5, 7, 9][i]; if (L !== null && L !== undefined) { q.p.lean = d2r(L); q.p.hdP = d2r(H); } if (i === 3) q.t = 0.22; return q; });
function bootKeys() { A.hKick.keys = typeof Variant === 'undefined' || Variant.is('cBoot', 'B') ? BOOT_B : BOOT_A; delete A.hKick._cv; delete A.hKick._strikeT; delete A.hKick._peakT; }
bootKeys();
A.H_CARRY = PD({ lean: -4, hdP: -8, rR: 0.2, aR: 30, yR: 0.46, bY: 0, bP: 60, bR: 90, rL: 0.2, aL: -30, yL: 0.46, lY: 0, lP: 60, grip: 0 });
A.hToss = clip(0.36, [K(0.06, PD({ lean: -10, hdP: -6, rR: 0.16, aR: 30, yR: 0.48, bY: 0, bP: 70, bR: 90, rL: 0.16, aL: -30, yL: 0.48, lY: 0, lP: 70, grip: 0 }), 'outQuad'), K(0.13, PD({ lean: 18, hdP: 8, rR: 0.45, aR: 12, yR: 0.02, bY: 0, bP: 0, bR: 90, rL: 0.45, aL: -12, yL: 0.02, lY: 0, lP: 0, grip: 0 }), 'snap', 1), K(0.36, PD({ lean: 6, rR: 0.4, aR: 20, yR: -0.2, bY: 0, bP: -20, bR: 90, rL: 0.4, aL: -20, yL: -0.2, grip: 0 }), 'inOutSine')]);
ATTACKS.hKick = { clip: 'hKick', limb: 'ftR', active: [0.1, 0.19], range: 2.7, half: 55, dmg: 14, lunge: 3, cancel: 0.3, power: 2.4, stop: 0.065, cut: 0, guardBreak: true, kind: 'impact', blunt: true, snd: 'gunKick', hitSnd: 'bootHit', hitY: (P) => P.J.ftR.y, throwAt: (P, e, at) => Heavy.kickThrow(P, e, at), onHit: (P, e, at) => Heavy.kickHit(P, e, at) };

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
  aim: (ctx, W, H, s) => Gun.crosshair(ctx, W, H, s), // (drawn when the rest of the HUD is hidden: hud.js)
  dash: () => true, // (the body's dash, never: every Shift is a blast, taken before it gets there)
  jumpHold: (P) => Heavy.jumpHold(P), // jump held on the ground: the launch loads
  hook: (P) => Heavy.hookFire(P), // X: the meathook, never the grapple
  slideJump: (P, s) => Heavy.slideJump(P, s),
  onKill: (P, e) => Heavy.onKill(P, e), // shells back, the run
  dive: (P) => Heavy.meteor(P), // C held in the air: the meteor
  landing: (P, v) => { if (P.state !== 'meteor' || !P.met) return false; Heavy.crater(P, P.met); return true; }, // the meteor lands as its crater, never as a fall
  diving: (P) => P.state === 'meteor', // and it sounds as the dive does (the drone, the wind)
  states: { ...HEROES.clyde.states, thrust: (P, dt, mv) => Heavy.stateThrust(P, dt, mv), meathook: (P, dt, mv) => Heavy.stateMeathook(P, dt, mv), meteor: (P, dt, mv) => Heavy.stateMeteor(P, dt, mv) },
});
