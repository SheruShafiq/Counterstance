// ─── Counterstance · Clyde's gun (CS-005, CS-178, GDD 3.7a-b) ───────────────────────────────────────────────────────────
// The user (2026-10-02): "a modular weapon that can become anything"; (2026-10-03) "as the parry count goes up the gun automatically
// upgrades ... 10 parries gives u a shotgun, the 10 to 20 the shotgun keeps improving, better firerate, more dmaage and then at 30 it
// auto upgrades to next level"; "gun's level should follow the streak, and however much weight you loose on hit, it drops u by that
// much"; "No lock on actually Just a straight up free aim shooter, no soft lock, no hard lock. Constant crosshairs."
//   THE LADDER: a rung for every parry (as the streak counts them); a hit takes off as many rungs as the Weight it costs you. The
//   pistol (0-9), the shotgun (10-29), the sniper (30-49), the Sun Gun (50+, the user's choice for the top, 2026-10-03), each faster
//   and harder-hitting through its band, each with its own magazine and reload (R; again in the gold: done at once, a breaker
//   chambered). A click shoots where the crosshair is; a hold charges (the pistol a breaker round, the Sun Gun its full beam).
//   Close in, a click is gun-fu (a pistol-whip, then a kick), in every form.
//   THE COUNTERS (E, spending Weight, as Vee's): the Spree (Shion's), the Dome (the user's, with Reaper's blossom) and, at the top,
//   the full Sun Gun until Gigaflare takes its place (CS-188). Played, never watched (rule 6).
// Next (the user, 2026-10-03, CS-188): no gun in his hand at all; a rig he built over his forearm becomes each form.
// Everything is player driven, the camera never turns (the body does), a parry is the one parry, caught on his forearm.
'use strict';

const GUN = { MAG: 12, RELOAD: 1.3, SWEET: [0.42, 0.6], RATE: 0.17, DMG: 15, RANGE: 60, BREAKER: 46, CHARGE: 0.45, CLOSE: 1.9 }; // (the pistol's)
// the ladder's forms, [at the first rung of its band, at its last]; the rung each starts at is a slider (Playground → Tuning → Clyde)
const GUN_LADDER = {
  pistol: { name: 'PISTOL', mag: GUN.MAG, reload: GUN.RELOAD, rate: [GUN.RATE, GUN.RATE], dmg: [GUN.DMG, GUN.DMG], color: '#ffb070' },
  shotgun: { name: 'SHOTGUN', at: 'gunShotgun', mag: 6, reload: 1.4, rate: [0.62, 0.36], dmg: [7, 11], color: '#ffb070' }, // nine pellets a blast
  sniper: { name: 'SNIPER', at: 'gunSniper', mag: 5, reload: 1.6, rate: [0.95, 0.55], dmg: [80, 130], color: '#ff3a55' }, // through everyone in the line, and their guards
  cannon: { name: 'SUN GUN', at: 'gunCannon', mag: 4, reload: 2, rate: [0.5, 0.3], dmg: [55, 95], color: '#ffe7a8' }, // a click: a quick beam; a hold: the full one (the Counter's, smaller)
};
// the heavy's ladder (CS-222, GDD 3.7d; the user, 2026-10-07: "screw the weapon ladder, its a shotgun ladder. Make him all shotgun
// focused"): every rung a shotgun, on the same rungs (Tune: 10, 30, 50), each better through its band; the Sun Gun off it (one of his
// Counters). The pump from the start; the double barrel (Doom's Super Shotgun: both barrels a click, two shells); the drum (held, a
// stream of blasts that keeps bodies in the air); the howitzer (explosive shells: every blast a burst that throws groups and breaks walls)
Object.assign(GUN_LADDER, {
  pump: { name: 'PUMP', mag: 8, reload: 1.3, reloadK: 1, rate: [0.55, 0.38], dmg: [8, 11], pellets: 9, spread: 0.1, color: '#ffb070', snd: 'shot_shotgun' },
  double: { name: 'DOUBLE BARREL', at: 'gunShotgun', mag: 8, reload: 1.5, reloadK: 1.1, rate: [0.62, 0.42], dmg: [9, 13], pellets: 9, spread: 0.17, color: '#ffd28a', snd: 'shot_double' },
  drum: { name: 'DRUM', at: 'gunSniper', mag: 24, reload: 1.8, reloadK: 1.3, rate: [0.15, 0.1], dmg: [6, 8], pellets: 6, spread: 0.09, color: '#ff9a5a', snd: 'shot_drum', auto: true },
  howitzer: { name: 'HOWITZER', at: 'gunCannon', mag: 6, reload: 1.7, reloadK: 1.2, rate: [0.7, 0.5], dmg: [12, 16], pellets: 5, spread: 0.06, color: '#ff6a3a', snd: 'shot_howitzer', blast: 4.4 },
});
const SHOT_LADDER = ['pump', 'double', 'drum', 'howitzer'];
// his Counters: Vee's four Weight rungs pick one of his three (the Spree from the Release's, the Dome from Thunderclap's, the Sun Gun
// from the Star's); tint: the charge's colours
const GUN_COUNTERS = { release: 'spree', kagura: 'spree', thunder: 'dome', star: 'sun' };
const GUN_SPECIALS = {
  spree: { name: 'THE SPREE', color: '#9fe8ff', dur: 8, tint: { main: '#9fe8ff', hi: '#ffffff', list: ['#9fe8ff', '#dff4ff', '#5fc8ff'], bolts: true } },
  dome: { name: 'THE DOME', color: '#ffd28a', dur: 5, tint: { main: '#ffd28a', hi: '#ffffff', list: ['#ffd28a', '#ffb070', '#fff2dc'] } },
  sun: { name: 'THE SUN GUN', color: '#ffe7a8', dur: 10, shots: 3, rate: 0.6, tint: { main: '#ffe7a8', hi: '#ffffff', list: ['#ffe7a8', '#ffffff'] } },
  giga: { name: 'GIGAFLARE', color: '#ffd28a', dur: 2.1, tint: { main: '#ffb070', hi: '#ffffff', list: ['#ffb070', '#ffe7a8', '#ff6a3a'] } },
};
// the Gigaflare (CS-222 (1), RESEARCH "Gigaflare, and guns that are arms": the user, 2026-10-03, "for gigaflare for example, a bunch of canons
// build around both of his arms"; Bahamut Arisen's, FFVII Rebirth): the Star's rung held to this charge level (about 4 s) stops being the Sun
// Gun: the gun goes, barrels assemble round both forearms while the light pours in, and the frame you let go a bundle of beams fires from
// both arms that you sweep yourself across the field (rule 6), ending in a white frame and a gold wave where they land (or press attack:
// the wave now, where you aim). The Sun Gun below it is untouched (approved, 2026-10-03)
const GIGA = { LEVEL: 5, BEAMS: 3, LEN: 45, W: 0.7, TICK: 0.1, HIT: 0.06, WAVE_R: 11, WAVE: 0.6, NEAR: 6, FAR: 25 }; // (the wave lands where the crosshair is, NEAR to FAR m out)
// the Spree's beat, measured off the user's footage of Shion's ultimate (RESEARCH "Overwatch for Clyde"): a ~0.25 s dash of ~10 m,
// a spin with both guns out, a held stance; three of them
const SPREE = { BEATS: 3, DASH: 0.24, DIST: 10, SPIN: 0.6, HOLD: 0.36, TURNS: 2, REACH: 7.5 };
const SHOT_SND = { pistol: 'pistolShot', shotgun: 'shot_shotgun', sniper: 'shot_sniper', dome: 'shot_akimbo', spree: 'shot_akimbo' };

const Gun = {
  // ── the models: one gun that becomes five (built once per figure, shown by form) ──
  build(fig) {
    if (fig.guns) return fig.guns;
    const metal = new THREE.MeshStandardMaterial({ color: '#2a2832', roughness: 0.45, metalness: 0.6 }), dark = new THREE.MeshStandardMaterial({ color: '#141218', roughness: 0.7 });
    const glow = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
    const B = (w, h, d, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = rx; return o; };
    const C = (r0, r1, h, m, x, y, z, seg = 10) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); o.position.set(x, y, z); return o; };
    const g = (parts) => { const G = new THREE.Group(); for (const p of parts) G.add(p); G.visible = false; fig.group.add(G); return G; };
    // barrel along +y from the hand; the grip goes down the arm (-z after the figure's roll)
    const guns = {
      pistol: g([B(0.05, 0.26, 0.06, metal, 0, 0.1, 0.03), C(0.016, 0.016, 0.08, dark, 0, 0.26, 0.04), B(0.042, 0.05, 0.13, dark, 0, -0.01, -0.035, 0.25), B(0.008, 0.18, 0.012, glow('#ffb070'), 0.027, 0.11, 0.04)]),
      shotgun: g([C(0.028, 0.028, 0.62, metal, 0, 0.26, 0.04), C(0.034, 0.034, 0.18, dark, 0, 0.2, -0.02), B(0.05, 0.3, 0.07, dark, 0, -0.16, 0), B(0.008, 0.4, 0.012, glow('#ffb070'), 0.03, 0.25, 0.05)]),
      double: g([C(0.026, 0.026, 0.56, metal, -0.03, 0.24, 0.04), C(0.026, 0.026, 0.56, metal, 0.03, 0.24, 0.04), C(0.05, 0.05, 0.16, dark, 0, 0.02, 0.02), B(0.05, 0.3, 0.07, dark, 0, -0.16, 0), B(0.008, 0.36, 0.012, glow('#ffd28a'), 0, 0.24, 0.07)]),
      drum: g([C(0.03, 0.03, 0.58, metal, 0, 0.25, 0.04), C(0.09, 0.09, 0.08, dark, 0, 0.06, -0.06, 14), B(0.05, 0.3, 0.07, dark, 0, -0.16, 0), B(0.008, 0.4, 0.012, glow('#ff9a5a'), 0.03, 0.25, 0.05)]),
      howitzer: g([C(0.06, 0.07, 0.48, metal, 0, 0.2, 0.05, 14), C(0.075, 0.075, 0.04, glow('#ff6a3a'), 0, 0.42, 0.05, 14), C(0.05, 0.05, 0.14, dark, 0, -0.02, 0.0), B(0.05, 0.28, 0.08, dark, 0, -0.17, 0)]),
      sniper: g([C(0.016, 0.02, 0.95, metal, 0, 0.42, 0.04), C(0.03, 0.03, 0.26, dark, 0, 0.12, 0.1), B(0.05, 0.36, 0.08, dark, 0, -0.18, 0), B(0.006, 0.6, 0.01, glow('#ff3a55'), 0.024, 0.32, 0.05)]),
      smgR: g([B(0.045, 0.24, 0.06, metal, 0, 0.08, 0.03), B(0.03, 0.04, 0.14, dark, 0, 0.0, -0.06), B(0.025, 0.12, 0.03, dark, 0, 0.1, -0.06), B(0.006, 0.16, 0.01, glow('#bfe8ff'), 0.024, 0.08, 0.04)]),
      smgL: g([B(0.045, 0.24, 0.06, metal, 0, 0.08, 0.03), B(0.03, 0.04, 0.14, dark, 0, 0.0, -0.06), B(0.025, 0.12, 0.03, dark, 0, 0.1, -0.06), B(0.006, 0.16, 0.01, glow('#bfe8ff'), 0.024, 0.08, 0.04)]),
      cannon: g([C(0.085, 0.1, 0.8, metal, 0, 0.22, 0.06, 16), C(0.105, 0.105, 0.04, glow('#ffe7a8'), 0, 0.42, 0.06, 16), C(0.105, 0.105, 0.04, glow('#ffe7a8'), 0, 0.26, 0.06, 16), C(0.105, 0.105, 0.04, glow('#ffe7a8'), 0, 0.1, 0.06, 16), B(0.05, 0.12, 0.1, dark, 0, -0.04, -0.06)]),
    };
    fig.guns = guns; return guns;
  },
  // ── the hold: every frame his arms carry the gun (the legs and body stay whatever the move is) ──
  // A first build only posed the arms for an instant at each shot; the rest of the time they were Vee's sword poses, so the pistol
  // trailed behind him when he ran and was held two-handed like a katana when he stood (the user, 2026-10-02: "the Clyde is so buggy").
  // Ready: low and forward. Aiming (after a shot, while charging): the form's aim, pitched at the target, with the kick on top.
  // Left alone: whips and kicks (their clips), parries (his forearm), being hit, the Counter's gather, climbing and mantling.
  READY: {
    pistol: { rR: 0.3, aR: 28, yR: -0.42, bY: 8, bP: -38, bR: 90, rL: 0.26, aL: -40, yL: -0.44, grip: 0 },
    shotgun: { rR: 0.26, aR: 34, yR: -0.3, bY: -24, bP: 24, bR: 90, rL: 0.36, aL: -14, yL: -0.24, grip: 0 },
    sniper: { rR: 0.24, aR: 34, yR: -0.28, bY: -28, bP: 30, bR: 90, rL: 0.34, aL: -16, yL: -0.22, grip: 0 },
    akimbo: { rR: 0.3, aR: 30, yR: -0.42, bY: 8, bP: -36, bR: 90, rL: 0.3, aL: -30, yL: -0.42, lY: -8, lP: -36, grip: 0 },
    cannon: { rR: 0.3, aR: 22, yR: -0.32, bY: 4, bP: 0, bR: 90, rL: 0.38, aL: -18, yL: -0.26, grip: 0 },
  },
  AIMP: { pistol: 'C_AIM', shotgun: 'G_SHOTGUN', sniper: 'G_SNIPER', akimbo: 'G_AKIMBO', cannon: 'G_CANNON', pump: 'G_SHOTGUN', double: 'G_SHOTGUN', drum: 'G_SHOTGUN', howitzer: 'G_SHOTGUN' },
  ARMS: ['rR', 'aR', 'yR', 'bY', 'bP', 'bR', 'rL', 'aL', 'yL', 'lY', 'lP', 'grip', 'eR', 'eL'],
  LONG_HANDS: new Set(['shotgun', 'pump', 'double', 'drum', 'howitzer']), // (the long guns his left hand works: racked, loaded, reloaded)
  // what his hands do (dress.js HAND_SHAPES; the user, 2026-10-08: "his hands are just wide open at all times ... make sure his fingers
  // positioning and bends make sense"): -1 flat, 0 relaxed, 1 a fist, for a hand that isn't holding the gun. The left: a knife-hand to chop,
  // slap or take a beam on, a fist behind a forearm, a shoulder or an elbow; round the pump to rack it or load; closed as he runs, loosely
  // curled at rest, flung open off a blast; the flourishes their own (the palm open for the barrel's taps)
  hands(P) {
    if (P !== Player) return; const G = P.gun, H = P.heavy, sp = Math.hypot(P.vx, P.vz); let l = 0.45;
    if (P.limbT > 0) l = { chop: -1, flick: -1, slap: -0.9, palm: -1, bolt: -0.8, catch: 0.85, bar: 1, arm: 1, elbow: 1, elbowDn: 1, fist: 1, kneeUp: 0.85, kickOff: 0.85, knee: 0.85, sole: 0.85, kick: 0.85, stamp: 0.85, bigkick: 0.85 }[P.limb] ?? 0.45;
    const fc = P.anim.clip; if (fc && fc.handAfter !== undefined && !P.anim.done && P.anim.clipT > FILM.trap.thruT) l = fc.handAfter; // the films' Trap (FB-1035): the fingers together through the hold, the knife-hand only at the stop
    else if (G && G.fl && G.fl.u > 0) l = G.fl.k === 'roll' ? (G.fl.u > 0.55 ? -0.6 : 0.5) : G.fl.k === 'neck' ? 0.35 : 0.6;
    else if (G && (P.time - (G.rackAt ?? -9) < 0.4 || G.rel > 0 || (H && P.time - (H.thumbAt ?? -9) < 0.2))) l = 0.8;
    else if (H && H.bl) l = 0.1;
    else l = sp > MV.RUN ? 0.85 : sp > 1 ? 0.65 : 0.45;
    P.handPose = P.handPose || [0.5, 0.45]; P.handPose[0] = H && H.liftK > 0.3 ? 0.75 : 0.5; P.handPose[1] = l;
  },
  // which way he faces (the user, 2026-10-07: "he's always facing in the direction of the camera ... have the TPP camera for him work more
  // like Fortnite/PUBG"): out of a fight he runs where you push, as Vee does (the body turns him); in one he faces the crosshair, whichever
  // way his legs go (the strafe, the backpedal). In one = aiming, a shot, loading one with attack, a charge, a parry, the meathook, and 1.5 s
  // after any of them. Not the blasts that move him (Shift, a jump): they're how he runs; counted, every one turned him to his run and the
  // fight turned him back, back and forth ("he still jitters back and forth", 2026-10-07). Shots always go to the crosshair.
  face(P, dt) {
    const G = P.gun, H = P.heavy; if (!G || P !== Player) return;
    if (G.aimT > 0 || G.chargeT > 0.2 || G.spool > 0 || G.form || P.fpp || (H && (H.hook || (H.ld && H.ld.key === 'attack'))) || P.time - (P.lastParryAt ?? -9) < 0.3 || P.guarding) P.fightAt = P.time;
    P.fighting = P.time - (P.fightAt ?? -9) < 1.5;
    if (!(P.state === 'free' || P.state === 'dash') || (P.sprint && Math.hypot(P.vx, P.vz) > MV.RUN + 1 && !P.fighting)) { P.faceYaw = null; return; } // (a sprint faces the run, unless he's fighting: on the aim timer alone, shots a second apart flipped him)
    if (!P.fighting) { P.faceYaw = null; return; } // (free: the body's own turn to where he's going)
    if (P.time - (P.lastParryAt ?? -9) < 0.5) { P.faceYaw = P.yaw; return; } // a parry faces the blow (onParry turns him to it) for its half second, then he comes back round to the crosshair (held to the camera, every parry was played facing the same way: FB-449)
    const want = Math.atan2(-Math.sin(Cam.yaw), -Math.cos(Cam.yaw)); if (P.faceYaw == null) P.faceYaw = P.yaw; // (his own, kept apart: the body's turn to his running would pull against it)
    const d = wrapAngle(want - P.faceYaw); P.faceYaw += Math.abs(d) < 0.02 ? d : d * Math.min(1, dt * 16); P.yaw = P.faceYaw; // (~150 ms to come round)
  },
  pose(P, p, dt) {
    const G = P.gun; if (!G) return;
    if (P === Player && (P.state === 'spreeDash' || P.state === 'spreeSpin' || P.state === 'dome')) return this.specialPose(P, p, dt); // his Counters' own bodies
    if (P === Player && P.state === 'pull') return Pull.pose(P, p, dt); // (PULL's: pull.js)
    if (P === Player && G.form === 'giga') return this.gigaPose(P, p);
    const mine = Moves.on(P); // (his own moves, moves.js: the legs turn themselves and the arms carry the gun; the old hold otherwise)
    G.kick = Math.max(0, (G.kick || 0) - dt * 7); G.kickL = Math.max(0, (G.kickL || 0) - dt * 7);
    const own = ['attack', 'strain', 'hurt', 'dead', 'gather', 'release', 'mantle', 'climb', 'heroLand', 'finisher', 'catch'].includes(P.state) || P.time - (P.lastParryAt ?? -9) < 0.4 || !!(P.anim.clip && !P.anim.done && P.anim.clip.arms); // (a clip with its own arms: the meteor's landing, the point blank)
    if (P.time - (P.lastParryAt ?? -9) < 0.05) G.hw = 0; // (a parry owns his arms from its first frame: blended off over 70 ms, the hold was 88% of the pose the freeze holds, FB-418)
    // while something else owns his arms, the hold keeps up with where they are: handed back, it blends from there (it had kept the
    // arms as they were before, and the first frame after a boot or a whip jumped toward them: the gun 30° in pitch and 53° round, 2026-11-26)
    G.hw = approach(G.hw ?? 1, own ? 0 : 1, dt * (own ? 14 : 8)); if (G.hw <= 0.001) { G.cur = G.cur || {}; for (const k of this.ARMS) G.cur[k] = p[k] ?? 0; return; }
    const form = this.held(G), aiming = G.aimT > 0 || G.chargeT > 0.2 || G.spool > 0 || !!P.fpp; // in his eyes the gun is always up, in view
    const R = this.READY[form], AP = A[this.AIMP[form]], t = this._t || (this._t = {});
    if (aiming) {
      for (const k of this.ARMS) t[k] = AP[k] ?? p[k];
      const a = this.aim(P), m = this.muzzle(P), pitch = Math.atan2(a.y - m[1], Math.hypot(a.x - m[0], a.z - m[2]) || 1); // pitched at what it's shooting
      t.bP = (AP.bP || 0) + pitch * 0.9; t.yR = (AP.yR || 0) + Math.sin(pitch) * 0.25; if (form === 'akimbo') { t.lP = (AP.lP || 0) + pitch * 0.9; t.yL = (AP.yL || 0) + Math.sin(pitch) * 0.25; }
      if (P.fpp) { t.rR = 0.56; t.yR = -0.02; t.aR = d2r(14); if (form === 'akimbo') { t.rL = 0.56; t.yL = -0.02; t.aL = d2r(-14); } } // first person: out at arm's length, chest high, right of the view, where a shooter holds it (the left gun mirrored); measured from the eye
      const k = G.kick, kl = G.kickL; t.rR -= 0.07 * k; t.yR += 0.06 * k; t.aR += 0.06 * (G.kickJ || 0) * k; p.cYaw += 0.04 * (G.kickJ || 0) * k; t.bP += d2r(form === 'pistol' ? 24 : 16) * k; if (form === 'akimbo') { t.rL -= 0.06 * kl; t.yL += 0.05 * kl; t.lP += d2r(16) * kl; }
    } else if (mine && Moves.carries(P, form)) for (const k of this.ARMS) t[k] = p[k]; // carried as his moves carry it (moves.js)
    else for (const k of this.ARMS) t[k] = k in R ? (k === 'aR' || k === 'aL' || k === 'bY' || k === 'bP' || k === 'bR' || k === 'lY' || k === 'lP' ? d2r(R[k]) : R[k]) : p[k];
    const tube = this.LONG_HANDS.has(form) && Moves.on(P);
    if (G.rel > 0 && !G.form && tube) { // a shotgun's reload (2026-10-07, the user: "his very detailed other arm ... should incorporated into the animations, reload animations,
      // restocking the gun"): the gun canted, its port up, the left hand from the belt to the port a shell at a time, then the pump racked
      const u = 1 - G.rel / G.relDur, n = Math.max(1, GUN_LADDER[G.ladder] ? GUN_LADDER[G.ladder].mag : 6), cyc = clamp01(u / 0.85) * n, c = cyc % 1, i = Math.floor(cyc);
      Object.assign(t, { rR: 0.22, aR: d2r(16), yR: -0.26, bY: d2r(-26), bP: d2r(-6), bR: d2r(150), grip: 0 });
      if (u < 0.85) { Moves.onGun(t, 0.02, 0.09); const pr = t.rL, pa = t.aL, py = t.yL, bw = Math.sin(Math.PI * c); t.rL = lerp(pr, 0.2, bw); t.aL = lerp(pa, d2r(-74), bw); t.yL = lerp(py, -0.52, bw); t.eL = 0.3 * bw;
        if (P === Player && i !== G.relShell && i > 0 && i <= n) Sound.say('shellLoad', { n: i }); G.relShell = i; } // (a click as each goes in)
      else { const r = clamp01((u - 0.85) / 0.15); t.bR = d2r(lerp(150, 90, Ease.outCubic(clamp01(r * 3)))); Moves.onGun(t, 0.21 - 0.15 * Math.sin(Math.PI * r), 0.03); }
    }
    if (aiming && G.chargeT > 0.2) t.rR -= 0.04; // drawn in a little, bracing for the breaker
    if (tube && !(G.rel > 0)) { // his left hand works the gun (2026-10-07): racks the pump after a shot; thumbs each shell in as a blast is loaded
      const r = (P.time - (G.rackAt ?? -9) - 0.07) / 0.24, h = P.heavy ? (P.time - (P.heavy.thumbAt ?? -9)) / 0.13 : 9;
      if (r >= 0 && r <= 1) Moves.onGun(t, 0.21 - 0.15 * Math.sin(Math.PI * r), 0.03);
      else if (h >= 0 && h <= 1) { const s = Math.sin(Math.PI * h); Moves.onGun(t, lerp(0.21, 0.02, s), lerp(0.03, 0.1, s)); }
    }
    Flourish.apply(P, p, t, dt, aiming); // his flourishes (below), over the hold
    const w = Ease.inOutSine(G.hw), sm = 1 - Math.exp(-dt * 30); // (a shot's kick: two frames to its peak, not one, 2026-11-26) blended in (a whip hands back to the hold over a few frames), and eased so a pose change isn't a snap
    G.cur = G.cur || {}; for (const k of this.ARMS) { const want = lerp(p[k] ?? 0, t[k] ?? 0, w); G.cur[k] = G.cur[k] === undefined ? want : lerp(G.cur[k], want, aiming && (G.kick > 0.6 || G.kickL > 0.6) ? 1 - Math.exp(-dt * 70) : sm); p[k] = G.cur[k]; }
  },
  // the Counters' bodies: the Spree's dash (low, the guns trailing), its spin (both guns straight out to his sides, Shion's) and the
  // stance held after it; the Dome's run round the rim (the chest on the middle, a gun at each target)
  specialPose(P, p, dt) {
    const G = P.gun, st = P.state;
    if (st === 'spreeDash') copyPose(A.C_DASH, p);
    else if (st === 'spreeSpin') { if (P.stateT < SPREE.SPIN) copyPose(A.C_SPIN, p); else lerpPose(A.C_SPIN, A.C_KATA, Ease.outCubic(clamp01((P.stateT - SPREE.SPIN) / 0.12)), p); }
    else {
      procRun(P, p); const v = Math.hypot(P.vx, P.vz);
      if (v > 0.6) { const rel = wrapAngle(Math.atan2(P.vx, P.vz) - P.yaw), c = Math.cos(rel), sn = Math.sin(rel); for (const [xk, zk] of [['fRx', 'fRz'], ['fLx', 'fLz']]) { const x = p[xk], z = p[zk]; p[xk] = x * c - z * sn; p[zk] = x * sn + z * c; } } // running sideways round it
      p.yaw = 0; p.cYaw = 0; p.lean = d2r(8); p.hdP = d2r(10); p.grip = 0; p.bR = d2r(90);
      const a = this.aim(P), t = G.dome && G.dome.last && G.dome.last.alive ? G.dome.last.center : null;
      this.armAt(P, p, false, a.x, a.y, a.z); if (t) this.armAt(P, p, true, t[0], t[1], t[2]); else this.armAt(P, p, true, a.x, a.y, a.z);
      p.rR -= 0.06 * (G.kick || 0); p.rL -= 0.06 * (G.kickL || 0); G.kick = Math.max(0, (G.kick || 0) - dt * 7); G.kickL = Math.max(0, (G.kickL || 0) - dt * 7);
    }
    G.cur = G.cur || {}; for (const k of this.ARMS) G.cur[k] = p[k]; G.hw = 1; // the hold picks up from here when it ends: no snap
  },
  // a hand put out toward a point, its gun along the line: the arm near straight from its shoulder (in the chest's frame)
  armAt(P, p, left, tx, ty, tz) {
    const J = P.J, sh = left ? J.shL : J.shR, ch = P.yaw + p.yaw + p.cYaw, fx = Math.sin(ch), fz = Math.cos(ch);
    let dx = tx - sh.x, dy = ty - sh.y, dz = tz - sh.z; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    const f = dx * fx + dz * fz, r = -dx * fz + dz * fx, reach = 0.5; // (the rig's right is (-cos, sin) of the yaw)
    const hf = f * reach, hr = (left ? -0.18 : 0.18) + r * reach, hu = -0.05 + dy * reach, yaw = Math.atan2(r, f), pitch = Math.asin(clamp(dy, -1, 1));
    if (left) { p.rL = Math.hypot(hf, hr); p.aL = Math.atan2(hr, hf); p.yL = hu; p.lY = yaw; p.lP = pitch; }
    else { p.rR = Math.hypot(hf, hr); p.aR = Math.atan2(hr, hf); p.yR = hu; p.bY = yaw; p.bP = pitch; }
  },
  // which models show for a form, and which hand each sits in
  shown(form) { return form === 'shotgun' || form === 'pump' ? ['shotgun'] : form === 'double' || form === 'drum' || form === 'howitzer' ? [form] : form === 'sniper' ? ['sniper'] : form === 'akimbo' ? ['smgR', 'smgL'] : form === 'cannon' ? ['cannon'] : form === 'giga' ? [] : ['pistol']; },
  place(ent, form) {
    const fig = ent.fig, J = ent.J; if (!fig || !J) return;
    const guns = this.build(fig), on = ent.hero === 'clyde' && fig.group.visible !== false, show = on ? this.shown(form) : [];
    for (const w of fig.weaponParts) w.g.visible = !on && w.g.userData.hidden !== true; // the katana goes away for Clyde
    for (const k in guns) {
      const G = guns[k], vis = show.includes(k); G.visible = vis; if (!vis) continue;
      const left = k === 'smgL', hand = left ? J.haL : J.haR, dir = left ? J.lDir : J.bDir;
      G.position.copy(hand); G.quaternion.setFromUnitVectors(_gUp, dir); G.rotateY(((ent.anim && ent.anim.pose.bR) || 0) + Math.PI / 2); G.scale.setScalar(ent.scale || 1);
    }
  },

  // what's in his hands: a Counter's gun while it lasts (the twin guns for the Spree and the Dome; and for a charge, the coming
  // Counter's), else the ladder's
  held(G) { if (!G) return 'pistol'; const f = G.form || G.preview; return f === 'sun' ? 'cannon' : f === 'giga' ? 'giga' : f === 'pull' ? G.ladder || 'pump' : f ? 'akimbo' : G.ladder || 'pistol'; }, // (PULL: his own shotgun) // (the Gigaflare: no gun, his arms are it)
  counterKey(form, L) { const k = (typeof Pull !== 'undefined' && Pull.on() && form === 'kagura') ? 'pull' : GUN_COUNTERS[form] || 'spree'; return k === 'sun' && L >= GIGA.LEVEL ? 'giga' : k; }, // which of his Counters, the charge's level too (PULL on the Flame Dance's rung: Try options, pull.js)
  sendForm(P) { const f = this.held(P.gun); if (f !== P.gun.sent) { P.gun.sent = f; Net.send('ev', { t: 'gform', f }); } }, // a partner sees what's in his hands

  // ── state ──
  init(P) { P.gun = { ammo: GUN.MAG, rel: 0, relDur: 0, tried: false, breaker: 0, next: 0, chargeT: 0, form: null, formT: 0, shots: 0, combo: 0, comboT: 0, aimT: 0, hand: 0, held: false, spool: 0, level: 0, ladder: 'pump', sent: 'pump', preview: null }; P.gun.ammo = GUN_LADDER.pump.mag; },

  // ── the ladder (the user, 2026-10-03: "gun's level should follow the streak, and however much weight you loose on hit, it drops u by
  // that much"): a rung per parry, and a hit takes off the Weight it cost; each form gets better through its band ──
  ladderOf(level, P = Player) { const L = this.rungs(P); let f = L[0]; for (const k of L) if (GUN_LADDER[k].at && level >= Tune.get(GUN_LADDER[k].at)) f = k; return f; },
  rungs() { return SHOT_LADDER; }, // (all shotguns: the gun kit's pistol, sniper and cannon went with it, 2026-10-09)
  rankK(level, form) { // how far through its band: 0 at its first rung, 1 at its last (the top form stops getting better at the top rung)
    const L = SHOT_LADDER, i = L.indexOf(form), lo = i > 0 ? Tune.get(GUN_LADDER[form].at) : 0, nx = L[i + 1], hi = nx ? Tune.get(GUN_LADDER[nx].at) - 1 : Tune.get('gunTop');
    return hi > lo ? clamp01((level - lo) / (hi - lo)) : 1;
  },
  stat(G, key) { const v = GUN_LADDER[G.ladder][key]; return lerp(v[0], v[1], this.rankK(G.level, G.ladder)); },
  setLevel(P, lv, quiet = false) {
    const G = P.gun; if (!G) return; lv = Math.max(0, Math.round(lv)); if (lv === G.level) return;
    const up = lv > G.level, now = this.ladderOf(lv, P); G.level = lv; if (now === G.ladder) return;
    G.ladder = now; const S = GUN_LADDER[now]; G.ammo = Math.max(G.ammo, S.mag); G.rel = 0; G.chargeT = 0; G.next = Math.max(G.next, 0.15); this.sendForm(P); if (quiet) return;
    const h = P.J.haR; // the beat: the gun unfolds into the next form (or folds back one), on the move, never a stop
    if (up) Flourish.start(P, 'inspect', 2); // (a new gun: looked over)
    if (up) { FX.ring(h.x, h.y, h.z, 0.1, 1.4, { color: S.color, life: 0.3, thick: 0.06 }); FX.burst(h.x, h.y, h.z, 18, { speed: [2, 7], colors: ['#ffffff', S.color], life: [0.1, 0.35], grav: 4 }); FX.glow(h.x, h.y, h.z, 0.9, S.color, 0.15); FX.text(P.x, P.y + 2.3, P.z, S.name, { size: 20, color: S.color, life: 1.1, pop: 1.6 }); Sound.say('transform', { k: Math.max(0, this.rungs(P).indexOf(now)) }); Cam.punchZoom(-0.02); }
    else { for (let i = 0; i < 6; i++) FX.shard(h.x, h.y, h.z, rand(-2, 2), rand(1, 3), rand(-2, 2), { size: rand(0.02, 0.05), color: '#2a2832', life: 1.2 }); FX.text(P.x, P.y + 2.2, P.z, S.name, { size: 15, color: '#9a94a8', life: 0.8 }); Sound.say('gunFold'); }
  },

  // ── aim: a straight free-aim shooter (the user, 2026-10-03: "No lock on actually Just a straight up free aim shooter, no soft lock,
  // no hard lock. Constant crosshairs."). The crosshair is the middle of the screen: a shot goes to the first enemy or wall along the
  // camera's line through it (anything between the camera and Clyde is ignored), else as far as the gun reaches. Worked out once a
  // frame (G.aimHit); the muzzle fires at that point. ──
  aimRay(P) {
    const cam = R.camera, G = P.gun, o = cam.position, d = cam.getWorldDirection(_gD), far = GUN.RANGE * 2;
    const t0 = P.fpp || (G && G.form === 'dome') ? 0.3 : Math.max(0.3, (P.x - o.x) * d.x + (P.y + 1.2 - o.y) * d.y + (P.z - o.z) * d.z - 0.8); // from just before Clyde himself along the line (what's between the camera and him doesn't count; one right in front of him does)
    let best = far, e0 = null;
    for (const e of Enemies.list) { // a vertical capsule round each body: the ray's closest pass to its axis
      if (!e.alive || e.state === 'spawn') continue;
      const r = e.r + 0.08, ax = e.x, az = e.z, y0 = e.y + r * 0.5, y1 = e.y + e.h - r * 0.3;
      const ux = d.x, uz = d.z, wx = o.x - ax, wz = o.z - az, a = ux * ux + uz * uz;
      if (a < 1e-6) continue;
      const tc = -(wx * ux + wz * uz) / a, px = wx + ux * tc, pz = wz + uz * tc, h2 = px * px + pz * pz;
      if (h2 > r * r) continue;
      const t = tc - Math.sqrt((r * r - h2) / a); if (t < t0 || t >= best) continue;
      const y = o.y + d.y * t; if (y < y0 - r || y > y1 + r) continue;
      best = t; e0 = e;
    }
    const wh = World.raycast(o.x + d.x * t0, o.y + d.y * t0, o.z + d.z * t0, d.x, d.y, d.z, far - t0);
    if (wh && wh.d + t0 < best) { best = wh.d + t0; e0 = null; }
    G.aimHit = { e: e0, x: o.x + d.x * best, y: o.y + d.y * best, z: o.z + d.z * best, dist: best };
    return G.aimHit;
  },
  aim(P) { return (P.gun && P.gun.aimHit) || this.aimRay(P); },
  muzzle(P, left = false) { const J = P.J, h = left ? J.haL : J.haR, d = left ? J.lDir : J.bDir, f = this.held(P.gun), L = f === 'sniper' ? 0.85 : f === 'shotgun' || f === 'pump' || f === 'drum' ? 0.6 : f === 'double' ? 0.54 : f === 'howitzer' ? 0.45 : f === 'cannon' ? 0.65 : 0.28; return [h.x + d.x * L, h.y + d.y * L, h.z + d.z * L]; },

  // ── the frame: input, timers, the body turned to its aim ──
  update(P, dt) {
    if (!P.gun) this.init(P); const G = P.gun, S = GUN_LADDER[G.ladder];
    if (G.preview && P.state !== 'gather') { G.preview = null; this.sendForm(P); } // a charge let go of (or spent): the coming Counter's gun goes away
    if (!G.form && Input.take('lock', 0.1)) { P.fpp = !P.fpp; Sound.lockOn(P.fpp); } // the middle mouse: in and out of his eyes (he has no lock to put there)
    // (a game that draws nothing, the solo stand-in's, works the aim out when something reads it, through aim(): the same camera, the same
    // frame, so the same answer, and a frame no one aims costs nothing: its long ray was 0.7 ms a frame, 2026-11-02)
    if (Game.noDraw) G.aimHit = null; else this.aimRay(P);
    G.next -= dt; G.aimT -= dt;
    if (G.form === 'spree') return this.spreeTick(P, dt); // his Counters read their own presses
    if (G.form === 'dome') return this.domeTick(P, dt);
    if (G.form === 'giga') return this.gigaTick(P, dt);
    if (G.form) { G.formT -= dt; if (G.formT <= 0 || G.shots <= 0) this.endForm(P); }
    // the reload: the bar runs; a second press in the gold finishes it at once with a breaker chambered; outside it, it drags
    if (G.rel > 0) {
      G.rel -= dt; const u = 1 - G.rel / G.relDur;
      if (G.relDur - G.rel > 0.15 && Input.take('reload', 0.1) && !G.tried) { // (not in its first 0.15 s: empty, the reload starts itself, and the R pressed for it landed a frame later as the gold's try, at 0%: a jam every time, found 2026-10-09)
        G.tried = true; if (u >= GUN.SWEET[0] && u <= GUN.SWEET[1]) { G.rel = 0; G.ammo = Math.max(G.ammo, S.mag); G.breaker = 1; this.reloadFx(P, true); return; } G.rel += 0.55; G.relDur += 0.55; Sound.say('reloadJam'); FX.text(P.x, P.y + 2.1, P.z, 'JAM', { size: 14, color: '#ff6a5a', life: 0.6 }); }
      if (G.rel <= 0) { G.ammo = Math.max(G.ammo, S.mag); this.reloadFx(P, false); }
    } else if (!G.form && Input.take('reload', 0.1) && G.ammo < S.mag) this.startReload(P); // (the heavy too, the user, 2026-10-07: "R should let me reload unless I have overflow shells")
    const can = ['free', 'dash', 'slide', 'wallrun', 'grapple', 'attack', 'thrust', 'meathook', 'ride'].includes(P.state) && !Abilities.open; // (the heavy shoots through his blasts' burst and on the meathook's reel, heavy.js)
    // a press is kept (a quarter second) until the gun can answer it: taking it at once threw away every click made during the
    // cooldown between shots, so fast clicking dropped shots (the user, 2026-10-02: "so buggy")
    const ready = G.form ? G.next <= 0 : (G.next <= 0 || G.ammo <= 0);
    const tapped = GUN_LADDER[G.ladder].auto && can && ready && Input.peek('attack', 0.25) && Input.take('attack', 0.25), held = Input.held('attack') && !Abilities.open;
    if (G.form) { this.sunInput(P, dt, held); return; }
    if (GUN_LADDER[G.ladder].auto) { if (held && can && G.ammo > 0 && G.next <= 0) this.shoot(P); else if (tapped && G.ammo <= 0) this.press(P); } // the drum: held, it keeps firing (every other shot is heavy.js's: loaded, then fired)
  },

  press(P) { if (P.gun.next > 0) return; this.shoot(P); },
  // one pull of the trigger (the drum's, held; a breaker chambered by the gold reload goes first)
  shoot(P) {
    const G = P.gun, f = G.ladder;
    if (G.ammo <= 0) { if (G.rel <= 0) { Sound.say('dryFire'); this.startReload(P); } return; }
    const brk = G.breaker > 0; if (brk) G.breaker--;
    G.ammo--; G.next = this.stat(G, 'rate'); this.blast(P, f, brk, this.stat(G, 'dmg'));
  },
  // the heavy's shotguns: a blast of pellets (the double barrel's both barrels, two shells, when it has them; the howitzer's shell bursts
  // where it lands); at point blank it shoves him back a step: he's heavy, it's heavier
  // the heavy's shot (heavy.js), its shells already loaded and paid for: n of them in one blast
  loaded(P, n) { const G = P.gun, brk = G.breaker > 0; if (brk) G.breaker--; Heavy.did(P, n >= 3 ? 'loaded' : 'shot'); G.next = this.stat(G, 'rate'); G.aimT = 0.6; this.blast(P, G.ladder, brk, this.stat(G, 'dmg'), n); },
  blast(P, f, brk, d, n = 0) {
    const G = P.gun, S = GUN_LADDER[f], k0 = f === 'double' ? 2 : 1; let k = n; if (!k) { k = 1; if (f === 'double' && G.ammo >= 1) { G.ammo--; k = 2; } } // (not loaded: the drum's, held, a shell a blast)
    if (P.heavy && n >= 3 && !Heavy.pointBlank(P) && Unlocks.has('charge2')) return Heavy.loadedShot(P, f, brk, d, n); // three shells and more: another round, not more pellets (heavy.js)
    const pb = !!P.heavy && Heavy.pointBlank(P), np = S.pellets * k, tk = Math.sqrt(k0 / k) * (pb ? 1.6 : 1), gb = brk || pb || k >= 3; if (pb) d *= 2; let near = 1e9, hx = 0, hy = 0, hz = 0; // (the meathook's point blank: twice the shot) // (each pellet's throw a little less in a loaded blast: the whole grows as the root of its shells; three shells or more go through a guard)
    for (let i = 0; i < np; i++) { const r = this.fire(P, { form: 'shotgun', kit: f, spread: S.spread * (brk ? 0.6 : 1) * (1 + 0.1 * (k - k0)) * (i >= S.pellets ? 1.15 : 1), dmg: d * (brk ? 1.5 : 1), guardBreak: gb, push: 6, power: 1.3, wall: i % 3 === 0 ? 3 : 0, silent: i > 0, throwK: tk }); if (r && r.end < near) { near = r.end; hx = r.ex; hy = r.ey; hz = r.ez; } }
    if (f === 'pump') { Sound.say('shotgunPump'); G.rackAt = P.time; } // (and his left hand racks it: Gun.pose)
    if (S.blast && near < 40) Heavy.burst(P, hx, hy, hz, S.blast * Math.sqrt(k / k0), brk);
    if (P.heavy && near < 3.2 && P.state !== 'thrust') { const a = this.aim(P), m = this.muzzle(P), dx = a.x - m[0], dz = a.z - m[2], L = Math.hypot(dx, dz) || 1, kb = (f === 'double' ? 1.7 : 1.1) * Math.sqrt(k / k0); P.vx -= dx / L * kb; P.vz -= dz / L * kb; } // the kick of it at point blank, half what it was (the user, 2026-10-13: "his default shots make no sense that they propell him that much"; 2.2 to 3.4 m/s a shot; a quarter left him so close his muzzle went past them and the drum lost a third of its damage)
    if (P.heavy && n >= 2) { const a = this.aim(P), m = this.muzzle(P), dx = a.x - m[0], dy = a.y - m[1], dz = a.z - m[2], L = Math.hypot(dx, dy, dz) || 1; Heavy.oomph(P, m, dx / L, dy / L, dz / L, Math.sqrt(k / k0) * 1.25); } // a shot charged by holding (n shells loaded, not the double's two barrels): its moment (heavy.js oomph)
  },
  reloadOf(P) { const f = P.gun.ladder, S = GUN_LADDER[f]; return P.heavy && SHOT_LADDER.includes(f) ? Tune.get('shellReload') * (S.reloadK || 1) : S.reload; }, // (the heavy's: long on purpose, the user: "Make the reload a punishment")
  startReload(P) { const G = P.gun; if (G.rel > 0) return; G.rel = G.relDur = this.reloadOf(P); G.tried = false; G.chargeT = 0; Sound.say('reloadOut'); const h = P.J.haR; FX.shard(h.x, h.y - 0.1, h.z, rand(-1, 1), -1, rand(-1, 1), { size: 0.05, color: '#2a2832', life: 2 }); }, // the empty magazine drops
  reloadFx(P, perfect) {
    Sound.say(perfect ? 'reloadPerfect' : 'reloadIn'); const h = P.J.haR; if (perfect) Flourish.start(P, 'flip'); // (the gold one: the flip-cock)
    if (perfect) { FX.star(h.x, h.y, h.z, 0.9, { color: '#ffb070', life: 0.3 }); FX.text(P.x, P.y + 2.1, P.z, 'BREAKER', { size: 15, color: '#ffb070', life: 0.8, pop: 1.3 }); }
  },

  // ── a round: hitscan from the muzzle to the aim (or along a line given), through whatever's in the way ──
  // form: what fired it (its range, look and sound); light: a round from a stream (no world hit-stop: a stream of them stuttered it)
  fire(P, { move = false, form = 'pistol', kit = null, breaker = false, spread = 0, left = false, dmg = GUN.DMG, pierce = 0, push = 0, power = 1, wall = 0, silent = false, guardBreak = false, dir = null, color = null, kind = 'shot', light = false, from = null, throwK = 1, flash = true } = {}) { // (kit: which of the heavy's shotguns; from: a muzzle other than his hand's; flash false: a blast's pellet, its muzzle the blast's own)
    const G = P.gun, m = from || this.muzzle(P, left);
    let dx, dy, dz; if (dir) { dx = dir[0]; dy = dir[1]; dz = dir[2]; } else { const a = this.aim(P); dx = a.x - m[0]; dy = a.y - m[1]; dz = a.z - m[2]; }
    const L0 = Math.hypot(dx, dy, dz) || 1; dx /= L0; dy /= L0; dz /= L0;
    if (spread) { dx += rand(-spread, spread); dy += rand(-spread, spread) * 0.5; dz += rand(-spread, spread); const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L; }
    const range = form === 'shotgun' ? 16 : GUN.RANGE * (form === 'sniper' ? 2 : 1);
    // what it meets: enemies along the line (nearest first), then the world
    const hits = [];
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn') continue; const c = e.center, ox = c[0] - m[0], oy = c[1] - m[1], oz = c[2] - m[2], t = ox * dx + oy * dy + oz * dz;
      if (t < 0 || t > range) continue; const px = m[0] + dx * t - c[0], py = m[1] + dy * t - c[1], pz = m[2] + dz * t - c[2];
      if (Math.hypot(px, pz) < e.r + 0.15 && Math.abs(py) < e.h * 0.6) hits.push({ e, t });
    }
    hits.sort((p, q) => p.t - q.t);
    const wh = World.raycast(m[0], m[1], m[2], dx, dy, dz, range), wallT = wh ? wh.d : range;
    const passes = (breaker ? 2 : 0) + pierce, hot = color || '#ffb070'; let end = wallT, n = 0;
    for (const h of hits) {
      if (h.t > wallT) break;
      const e = h.e, guarded = !breaker && !guardBreak && e.guards && e.guards(P);
      // a raised guard takes half of a plain round and wears down (it used to stop it: a standing swordsman is always guarding, so most shots just ricocheted)
      if (guarded) { const c = e.center; FX.clash(c[0], c[1], c[2], 0.5, '#ffffff'); Sound.say('ricochet', { pan: panOf(e.x, e.z) }); e.posture = Math.min(e.postureMax, (e.posture || 0) + (form === 'shotgun' ? 0.12 : 0.35)); if (e.posture >= e.postureMax && e.breakPosture) e.breakPosture(); }
      const hv = P.heavy, head = hv && Heavy.isHead(e, m[1] + dy * h.t); // the heavy (heavy.js): heads take more, the round throws by its calibre
      e.takeHit({ dmg: dmg * (guarded ? 0.5 : 1) * (head ? HV.HEAD : 1), dir: [dx, dz], power: breaker ? 2.2 : power, kind, launch: breaker ? 5 : 0, breakGuard: breaker || guardBreak, light, throw: hv ? Heavy.shotThrow(kit || form, breaker, dx, dz, h.t, throwK) : undefined, y: m[1] + dy * h.t });
      if (hv) Heavy.marker(P, e, head); else if (e.alive && push) { e.vx += dx * push; e.vz += dz * push; }
      const c = e.center; FX.burst(c[0], c[1], c[2], breaker ? 18 : 8, { dir: [dx, dy + 0.2, dz], spread: 0.6, speed: [3, 10], colors: ['#fff', hot], life: [0.08, 0.25] });
      if (light) this.lightHit(e); else P.onHitEnemy(e, breaker ? 2 : power * 0.6, { stop: breaker ? 0.05 : form !== 'pistol' ? 0.02 : 0.012, cut: 0, hitSnd: 'shotHit', blunt: !!P.heavy }, null);
      end = h.t; n++; if (n > passes) break;
    }
    // the tracer, the flash, the brass
    const ex = m[0] + dx * end, ey = m[1] + dy * end, ez = m[2] + dz * end, col = color || (breaker ? '#ffb070' : form === 'pistol' ? '#fff2dc' : (GUN_LADDER[form] || GUN_LADDER.pistol).color);
    FX.slashLine(m[0], m[1], m[2], ex, ey, ez, { color: col, width: breaker || form === 'sniper' ? 0.05 : 0.022, life: form === 'sniper' ? 0.35 : 0.08 });
    if (flash) { FX.glow(m[0], m[1], m[2], breaker ? 0.6 : 0.35, '#ffd9a0', 0.05); FX.star(m[0], m[1], m[2], breaker ? 0.6 : 0.35, { color: '#fff2dc', life: 0.05, rot: rand(0, 3) }); } // (a blast's pellets each lit one: nine to 45 stacked into one white ball)
    if (P.heavy && !silent) Heavy.muzzle(m, form, breaker); // the heavy: every shot lights the roof
    for (let i = 0; flash && i < 4; i++) FX.spark(m[0], m[1], m[2], dx * rand(4, 9) + rand(-1, 1), dy * 4 + rand(-1, 1), dz * rand(4, 9) + rand(-1, 1), { color: '#ffd9a0', life: 0.06, grav: 0, len: 0.08 });
    if (!silent) { const h = left ? P.J.haL : P.J.haR, rt = Cam.right(_gV); FX.shard(h.x, h.y + 0.05, h.z, rt.x * (left ? -2 : 2) + rand(-0.5, 0.5), rand(2, 3.5), rt.z * (left ? -2 : 2) + rand(-0.5, 0.5), { size: 0.025, color: '#c8a050', life: 1.4, grav: 18 }); } // the brass
    if (end === wallT && wh) { // it hit the world: sparks, a chip, a mark; heavy rounds take the wall with them
      FX.spark(ex, ey, ez, -dx * 3, 2, -dz * 3, { color: '#ffd9a0', life: 0.15 }); FX.chips(ex, ey, ez, { dir: [-dx, 0.3, -dz], n: breaker || form !== 'pistol' ? 4 : 2, speed: [2, 6], size: [0.02, 0.05] });
      if (Impact.on && ey - World.groundAt(ex, ez, ey + 0.1) < 0.08) Impact.hit(breaker ? 6 : form === 'pistol' ? 0.8 : 2, 'point', [ex, ey, ez], [dx, dz]); else Decals.add(ex, ez, ey, { kind: 'splat', size: breaker ? 0.35 : 0.15, color: '#050405', alpha: 0.8, life: 120 }); // (a round in the ground: the impact system's pock, localhost: CS-239)
      if (TownStructure.active) TownStructure.hit(ex, ey, ez, wall ? wall * 0.5 : breaker ? 0.8 : 0.22, wall || (breaker ? 3 : 1.2));
      else if (wall) Destruct.hit(ex - dx * 0.2, ey, ez - dz * 0.2, wall * 0.5, wall);
      if (!silent) Sound.say('shotWall', { pan: panOf(ex, ez) });
    }
    Breakables.hitSector && this.propsOnLine(m, dx, dz, end, breaker ? 3 : 1.5);
    if (!silent) Sound.say(breaker ? 'breakerShot' : (kit && GUN_LADDER[kit].snd) || SHOT_SND[form] || 'pistolShot', { pan: 0 });
    // the kick back up the arm (Gun.pose adds it to the held aim), the camera along the shot (once a blast, not once a pellet)
    if (!move) G.aimT = 0.7; if (left) G.kickL = 1; else { G.kick = crand(0.8, 1.25); G.kickJ = crand(-1, 1); } // (each shot's kick a little its own: how hard, which way the muzzle climbs, 2026-10-07)
    if (!silent) { Cam.kickDir(-dx, 0.2, -dz, breaker ? 0.9 : { double: 3.2, drum: 0.8, howitzer: 3 }[kit] || { shotgun: 2.4, sniper: 1.4, dome: 0.12, spree: 0.1 }[form] || 0.3); const tr = breaker ? 0.15 : { double: 0.42, drum: 0.08, howitzer: 0.4 }[kit] ?? ({ shotgun: 0.3, sniper: 0.15, dome: 0.02 }[form] || 0); if (tr) Cam.addTrauma(tr); }
    return { end, ex, ey, ez };
  },
  lightHit(e) { // a round from a stream landing: the body's reaction, no hit-stop on the world
    if (Tune.get('weightPerHit') > 0) Combat.addWeight(Tune.get('weightPerHit'));
    const hs = Settings.get('hitstop'); e.freezeFor(0.03 * hs); e.shake(0.03 * hs + 0.02, 0.04, !e.onGround);
    Sound.say('shotHit', { pan: panOf(e.x, e.z) });
  },
  propsOnLine(m, dx, dz, end, power) { // props the shot passes through
    for (const b of Breakables.list) { if (!b.alive) continue; const ox = b.x - m[0], oz = b.z - m[2], t = ox * dx + oz * dz; if (t < 0 || t > end + 0.5) continue; if (Math.hypot(m[0] + dx * t - b.x, m[2] + dz * t - b.z) < b.r + 0.1 && Math.abs(m[1] - (b.y + b.h * 0.5)) < b.h) Breakables.damage(b, power, [dx, dz]); }
  },

  // ── his Counters (E): the Weight picks which (Vee's four rungs onto his three), the charge makes it bigger; the gun becomes it ──
  startForm(form, level) {
    const P = Player, key = this.counterKey(form, level), C = GUN_SPECIALS[key], debt = Game.counterCost(form), L = Math.max(1, level), G = P.gun || (this.init(P), P.gun);
    if (key === 'pull') { if (G.form) this.endForm(P, true); return Pull.start(P, form, level); } // PULL is a move, not a gun he holds for a while (pull.js)
    if (G.form) this.endForm(P, true); // (a second Counter inside the first replaces it)
    Combat.debt -= debt; Combat.stats.releases++; Game.settleGather(); P.state = 'free'; P.anim.setProc(procIdle, 0.1); // its price only (2026-10-05)
    G.form = key; G.formT = G.formMax = C.dur * (1 + 0.15 * (L - 1)); G.shots = C.shots ? C.shots + (L - 1) : Infinity; G.next = 0.25; G.chargeT = 0; G.rel = 0; G.spool = 0; G.preview = null;
    G.formDmg = (60 + 16 * debt) * (1 + 0.35 * (L - 1)) * (1 + 0.12 * Combat.tier); // the same budget as Vee's Counter of that Weight
    if (P.fpp) { P.fpp = false; G.fppBack = true; } // seen from outside while it lasts, as Shion's is, and back into his eyes after
    this.sendForm(P);
    // the transformation is itself a blow (Bloodborne's trick weapons): the gun unfolds in a shock round you
    const R = 3 + L * 0.5; FX.ring(P.x, P.y + 0.06, P.z, 0.3, R, { color: C.color, life: 0.4, thick: 0.12, ground: true }); FX.shockwave(P.x, P.y + 1, P.z, 0.8, 1.6); FX.impactFrame(P.x, P.y + 1.2, P.z, { dur: 0.07, mode: 'parry', color: C.color, style: 'ring' });
    for (const e of Enemies.list) if (e.alive && e.state !== 'spawn' && Math.hypot(e.x - P.x, e.z - P.z) < R + e.r) e.takeHit({ dmg: G.formDmg * 0.08, dir: [e.x - P.x, e.z - P.z], power: 2, kind: 'release', launch: 6 });
    Breakables.blast(P.x, P.y, P.z, R, 3);
    FX.word(C.name, P.x, P.y + 2.6, P.z, C.name, { size: 24, color: C.color, life: 1.3, pop: 1.8 });
    Time.freeze(0.05); Cam.addTrauma(0.4); Cam.punchZoom(-0.05);
    if (key === 'spree') this.spreeStart(P); else if (key === 'dome') this.domeStart(P); else if (key === 'giga') this.gigaStart(P, L); else Sound.say('transform', { k: 4 });
  },
  endForm(P, quiet = false) {
    const G = P.gun; if (!G.form) return; const was = G.form; G.form = null; G.spool = 0; G.spree = null; G.giga = null; G.gigaK = 0;
    if (was === 'dome') this.domeEnd(P);
    if (P.state === 'spreeDash' || P.state === 'spreeSpin') { P.state = 'free'; P.stateT = 0; }
    if (P.fig) P.fig.setRim(P.def.rim); P.iframes = Math.max(P.iframes, 0.3);
    if (G.fppBack) { P.fpp = true; G.fppBack = false; }
    G.ammo = GUN_LADDER[G.ladder].mag; G.rel = 0; G.chargeT = 0; this.sendForm(P); // it folds back to its rung, loaded
    if (!quiet) { Sound.say('transform', { k: 0 }); const h = P.J.haR; FX.star(h.x, h.y, h.z, 0.8, { color: '#ffb070', life: 0.25 }); }
  },
  // THE SUN GUN, the Counter, as it was (the user, 2026-10-03: "I love the sfx, I love the way the laser beam looks, charges and
  // shoots. IT'S LOVELY!"): hold to charge, let go: a beam that cuts the world and leaves a crater where it ends
  sunInput(P, dt, held) {
    const G = P.gun, F = GUN_SPECIALS.sun;
    if (held && G.next <= 0) { G.spool = Math.min(1.4, G.spool + dt); G.aimT = 0.3; const m = this.muzzle(P); if (chance(dt * 40)) FX.spark(m[0] + rand(-0.4, 0.4), m[1] + rand(-0.4, 0.4), m[2] + rand(-0.4, 0.4), 0, 0, 0, { color: '#ffe7a8', life: 0.2, grav: 0 }); if (G.spool > 0.05 && G.spool - dt <= 0.05) Sound.say('cannonCharge'); }
    else if (!held && G.spool > 0.35) { const k = G.spool / 1.4; G.spool = 0; G.next = F.rate; G.shots--; this.beam(P, k); }
    else if (!held) G.spool = 0;
  },
  // the Sun Gun's beam: the Counter's (rung false: the full one), or the ladder's top form's (smaller, since it's fired all the time;
  // k 0 is a click's quick beam, 1 a full charge)
  beam(P, k, rung = false) {
    const G = P.gun, a = this.aim(P), m = this.muzzle(P), dx0 = a.x - m[0], dz0 = a.z - m[2], L = Math.hypot(dx0, dz0) || 1, dx = dx0 / L, dz = dz0 / L;
    const len = rung ? 36 : 70, W = rung ? 0.4 + k * 0.8 : 1.2 + k * 1.6, dmg = rung ? this.stat(G, 'dmg') * (0.5 + k) : G.formDmg * (0.22 + 0.2 * k), big = !rung || k > 0.95;
    const ex = m[0] + dx * len, ez = m[2] + dz * len;
    for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn') continue; if (segDist2D(m[0], m[2], ex, ez, e.x, e.z) < W + e.r && Math.abs(e.y + 1 - m[1]) < 3) { const v = rung ? 3 + 5 * k : 10; e.takeHit({ dmg, dir: [dx, dz], power: rung ? 1.6 + k : 3, kind: rung ? 'shot' : 'release', launch: rung ? 2 + 4 * k : 8, breakGuard: true, throw: P.heavy ? [dx * (v + 6), 4 + 4 * k, dz * (v + 6)] : undefined }); if (e.alive && !P.heavy) { e.vx += dx * v; e.vz += dz * v; } } }
    Destruct.line(m[0], m[2], ex, ez, m[1], W, rung ? 2 + 4 * k : 10); Impact.hit(rung ? 4 + 30 * k : 400, 'line', [(m[0] + ex) / 2, m[1], (m[2] + ez) / 2], [dx, dz], { L: len / 2, W: W * (rung ? 0.25 : 0.4) }); // (its path burnt into the ground under it: CS-239)
    if (!rung) for (let d = 8; d < len; d += 12) { const px = m[0] + dx * d, pz = m[2] + dz * d, gy = World.groundAt(px, pz, m[1] + 2); if (Number.isFinite(gy) && m[1] - gy < 2.5) Destruct.crater(px, gy, pz, 1.2 + k); }
    for (const b of Breakables.list) if (b.alive && segDist2D(m[0], m[2], ex, ez, b.x, b.z) < W + b.r) Breakables.damage(b, rung ? 3 + 4 * k : 9, [dx, dz], true);
    FX.slashLine(m[0], m[1], m[2], ex, m[1], ez, { color: '#ffe7a8', width: W * 0.9, life: rung ? 0.25 + 0.15 * k : 0.45 }); FX.slashLine(m[0], m[1], m[2], ex, m[1], ez, { color: '#ffffff', width: W * 0.35, life: rung ? 0.18 : 0.3 });
    if (big) { FX.impactFrame(m[0], m[1], m[2], { dur: rung ? 0.05 : 0.08, mode: 'parry', color: '#ffe7a8', style: 'cut', ang: P.bladeScreenAng ? P.bladeScreenAng() : 0, cut: rung ? 'kill' : 'counter' }); FX.shafts(m[0], m[1], m[2], rung ? 0.5 : 1, '#ffe7a8'); }
    FX.screenFlash(rung ? 0.1 * k : 0.25, '#ffe7a8'); FX.glow(m[0], m[1], m[2], 0.6 + W * 0.4, '#ffe7a8', 0.08);
    Time.freeze(rung ? 0.015 + 0.03 * k : 0.055); Cam.kickDir(-dx, 0.3, -dz, rung ? 0.8 + 1.8 * k : 3); Cam.addTrauma(rung ? 0.1 + 0.3 * k : 0.7); const sh = rung ? 1 + 3 * k : 6; P.vx -= dx * sh; P.vz -= dz * sh; // it shoves you back
    G.kick = rung ? 0.8 + 0.8 * k : 1.6; G.aimT = 0.9;
    if (rung && k < 0.6) Sound.say('sunShot'); else Sound.say('cannonFire', { k: rung ? 0.4 + 0.4 * k : k });
  },

  // ── THE GIGAFLARE (GIGA, above): his arms are the guns ──
  gigaMuzzles(P) { const J = P.J, out = []; for (const [s, el, ha] of [[1, J.elR, J.haR], [-1, J.elL, J.haL]]) { const ux = ha.x - el.x, uy = ha.y - el.y, uz = ha.z - el.z, L = Math.hypot(ux, uy, uz) || 1; out.push([s, [ha.x + ux / L * 0.32, ha.y + uy / L * 0.32, ha.z + uz / L * 0.32]]); } return out; }, // (where each arm's barrels open: a hand's length past the fist)
  gigaStart(P, L) {
    const G = P.gun; G.giga = { t: 0, L, tick: 0, fr: 0, end: null, hit: new Map() }; G.gigaK = 1; G.formT = G.formMax = GUN_SPECIALS.giga.dur * (1 + 0.1 * (L - GIGA.LEVEL)); G.aimT = 0.6;
    Sound.say('gigaFire', { k: L }); Cam.addTrauma(0.5);
    { const [[, a], [, b]] = this.gigaMuzzles(P); FX.impactFrame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { color: '#ffe7a8', cut: 'giga' }); } // (Cut-in only, the Gigaflare's longest: its star between his two arms' muzzles)
  },
  gigaTick(P, dt) {
    const G = P.gun, Q = G.giga; G.formT -= dt; Q.t += dt; G.aimT = 0.5; P.fightAt = P.time;
    if (Q.t > 0.25 && Input.take('attack', 0.1)) G.formT = 0; // (attack: the wave now, where you aim)
    if (G.formT <= 0 || P.state === 'dead') { if (P.state !== 'dead') this.gigaWave(P); return this.endForm(P); }
    const a = this.aim(P), k = clamp01(Q.t / 0.1) * (1 + 0.08 * (Q.L - GIGA.LEVEL)), hitNow = (Q.tick -= dt) <= 0; if (hitNow) { Q.tick = GIGA.TICK; Q.hit.clear(); } Q.fr ^= 1;
    for (const [side, m] of this.gigaMuzzles(P)) {
      let dx = a.x - m[0], dy = a.y - m[1], dz = a.z - m[2]; const h = Math.hypot(dx, dz) || 1, pitch = Math.atan2(dy, h), yaw0 = Math.atan2(dx, dz);
      // (a beam holds whoever it's on, never throws them out of it: the wave throws them)
      for (let i = 0; i < GIGA.BEAMS; i++) { // the bundle: three an arm, fanned, raking (the films' and the clip's: never one still line)
        const yaw = yaw0 + (i - 1) * 0.07 + side * 0.035 + Math.sin(Q.t * 7 + i * 2.1 + side) * 0.04, pt = pitch + Math.sin(Q.t * 5.3 + i) * 0.02, cx = Math.sin(yaw) * Math.cos(pt), cy = Math.sin(pt), cz = Math.cos(yaw) * Math.cos(pt);
        const wh = World.raycast(m[0], m[1], m[2], cx, cy, cz, GIGA.LEN), len = wh ? wh.d : GIGA.LEN, ex = m[0] + cx * len, ey = m[1] + cy * len, ez = m[2] + cz * len;
        if (Q.fr) FX.slashLine(m[0], m[1], m[2], ex, ey, ez, { color: i === 1 ? '#fff6ea' : '#ffb070', width: (i === 1 ? 0.24 : 0.14) * k, life: 0.05 }); // (every other frame, alive two: half the calls a partner is sent)
        if (hitNow) for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn' || Q.hit.has(e)) continue; if (segDist2D(m[0], m[2], ex, ez, e.x, e.z) < GIGA.W + e.r && Math.abs(e.y + 1 - (m[1] + cy * Math.hypot(e.x - m[0], e.z - m[2]))) < 2.2) { Q.hit.set(e, 1); e.takeHit({ dmg: G.formDmg * GIGA.HIT, dir: [cx, cz], power: 0.6, kind: 'release', launch: 0 }); } }
        if (hitNow && i === 1) { Destruct.line(m[0], m[2], ex, ez, m[1], 0.5, 3); if (Q.fr && Math.floor(Q.t / GIGA.TICK) % 3 === 0) Impact.hit(60, 'line', [(m[0] + ex) / 2, Math.min(m[1], ey), (m[2] + ez) / 2], [cx, cz], { L: len / 2, W: 0.3 }); }
      }
      if (FX.dark <= 0) FX.keyLight(m[0], m[1], m[2], 1.1 * Settings.get('flashes'), '#ffd28a'); // (lights on for him: his own light, never a dark)
    }
    Cam.addTrauma(dt * 1.2); const h = Math.hypot(a.x - P.x, a.z - P.z) || 1; P.vx -= (a.x - P.x) / h * 6 * dt; P.vz -= (a.z - P.z) / h * 6 * dt; // (it pushes him back as it pours out)
  },
  gigaWave(P) { // the end: one dark frame, then the gold wave rolling out where the beams were landing
    const G = P.gun, Q = G.giga, a = this.aim(P), ad = Math.hypot(a.x - P.x, a.z - P.z) || 1, ar = clamp(ad, GIGA.NEAR, GIGA.FAR) / ad, e0 = [P.x + (a.x - P.x) * ar, a.y, P.z + (a.z - P.z) * ar], gy = World.groundAt(e0[0], e0[2], e0[1] + 1), x = e0[0], z = e0[2], y = Number.isFinite(gy) ? gy : e0[1], R = GIGA.WAVE_R * (1 + 0.06 * ((Q ? Q.L : GIGA.LEVEL) - GIGA.LEVEL));
    FX.killBlink(); // (the end is the kill's beat: one dark frame, the films' (FB-1001); the release keeps its white, so the two read as different beats: HQ's gate, 2026-10-25)
    FX.ring(x, y + 0.06, z, 0.5, R, { color: '#ffd28a', life: 0.9, thick: 0.22, ground: true }); FX.ring(x, y + 0.08, z, 0.3, R * 0.7, { color: '#ff8a3a', life: 0.6, thick: 0.12, ground: true }); FX.ring(x, y + 1.2, z, 0.3, R * 0.8, { color: '#fff2dc', life: 0.35, thick: 0.08 });
    FX.shockwave(x, y + 1, z, 1, 1.2); FX.glow(x, y + 1, z, 4, '#ffd28a', 0.3); if (FX.dark <= 0) FX.keyLight(x, y + 1, z, 2 * Settings.get('flashes'), '#ffd28a');
    for (let i = 0; i < 26; i++) { const an = i / 26 * TAU, s = crand(4, 9); FX.spark(x + Math.cos(an) * 1.2, y + 0.3, z + Math.sin(an) * 1.2, Math.cos(an) * s, crand(1, 4), Math.sin(an) * s, { color: '#ffe7a8', life: crand(0.5, 1.1), width: 0.03, drag: 2, grav: 3 }); } // (sparks drifting off the wave)
    for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn') continue; const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d > R + e.r) continue; const u = 1 - 0.5 * d / R, L = d || 1; e.takeHit({ dmg: G.formDmg * GIGA.WAVE * u, dir: [dx / L, dz / L], power: 3, kind: 'release', launch: 8 * u, throw: [dx / L * 12 * u, 6 + 6 * u, dz / L * 12 * u] }); }
    Impact.hit(800, 'disc', [x, y, z], [0, 1]); Destruct.crater(x, y, z, 2.6); Breakables.blast(x, y, z, R, 8); if (TownStructure.active) TownStructure.hit(x, y + 1, z, 4, 10);
    Cam.addTrauma(0.8); Cam.punchZoom(-0.06); Time.freeze(0.06); Sound.say('gigaWave', { k: Q ? Q.L : GIGA.LEVEL });
  },
  // his body while it pours out: square, leaning into it, both arms straight at the crosshair (the legs are his run's)
  gigaPose(P, p) {
    const G = P.gun, a = this.aim(P); p.yaw = 0; p.cYaw = 0; p.lean = d2r(12); p.hdP = d2r(6); p.grip = 0;
    this.armAt(P, p, false, a.x, a.y, a.z); this.armAt(P, p, true, a.x, a.y, a.z); p.rR = Math.min(p.rR, 0.5); p.rL = Math.min(p.rL, 0.5);
    G.cur = G.cur || {}; for (const k of this.ARMS) G.cur[k] = p[k]; G.hw = 1;
  },
  // the barrels round his forearms (anyone's screen: a partner's 'giga' too): four an arm, sliding in from a hand's width out as they assemble;
  // drawn this frame only and never sent (each screen draws its own from where the arms are)
  gigaArms(ent, k = 1) {
    const J = ent.J; if (!J || k <= 0) return; Net.muted++;
    try {
      for (const [el, ha] of [[J.elR, J.haR], [J.elL, J.haL]]) {
        let ux = ha.x - el.x, uy = ha.y - el.y, uz = ha.z - el.z; const L = Math.hypot(ux, uy, uz) || 1; ux /= L; uy /= L; uz /= L;
        let vx = uz, vy = 0, vz = -ux; const vl = Math.hypot(vx, vz) || 1; vx /= vl; vz /= vl; const wx = uy * vz - uz * vy, wy = uz * vx - ux * vz, wz = ux * vy - uy * vx; // (across the forearm, two ways)
        const r = lerp(0.36, 0.085, Ease.outCubic(k)), s0 = 0.06, s1 = L + 0.32;
        for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + Math.PI / 4, ox = (vx * Math.cos(an) + wx * Math.sin(an)) * r, oy = (vy * Math.cos(an) + wy * Math.sin(an)) * r, oz = (vz * Math.cos(an) + wz * Math.sin(an)) * r;
          const x0 = el.x + ux * s0 + ox, y0 = el.y + uy * s0 + oy, z0 = el.z + uz * s0 + oz, x1 = el.x + ux * s1 + ox, y1 = el.y + uy * s1 + oy, z1 = el.z + uz * s1 + oz;
          FX.beamQuad(x0, y0, z0, x1, y1, z1, 0.028, '#ffb070', 0.55 * k); FX.beamQuad(x1 - ux * 0.05, y1 - uy * 0.05, z1 - uz * 0.05, x1, y1, z1, 0.07, '#fff2dc', k); } // (a thin hot line each, the mouth white)
      }
    } finally { Net.muted--; }
  },

  // ── THE SPREE (Shion's Satsuriku Spree; the user, 2026-10-03: "I love her ultimate! It's so good! We need something like that!";
  // RESEARCH "Overwatch for Clyde", the footage measured). Three beats, each yours: press attack (or dash) and he dashes where the
  // crosshair points (~10 m, or into the one it's on), plants, and spins twice with both guns straight out to his sides, firing all
  // the way round (everyone near takes it, again and again), then holds a gun-kata stance. Between beats he moves as he likes. The
  // last beat ends in a pillar of light; so does the time running out (beats unused are lost). ──
  spreeStart(P) {
    const G = P.gun; G.spree = { beats: SPREE.BEATS, hits: new Map(), x0: 0, z0: 0, dx: 0, dz: 1, dist: 0, px: 0, pz: 0, yaw0: 0, spun: 0 };
    if (P.fig) P.fig.setRim('#9fe8ff'); // electric (Shion's ultimate makes her a glowing cyan-white figure)
    for (let i = 0; i < 9; i++) { const a = rand(0, TAU), r = rand(1.2, 3.4); P.bolt(P.x + Math.cos(a) * r, P.y + rand(0, 2.6), P.z + Math.sin(a) * r, P.x, P.y + 1.1, P.z, { color: '#dff4ff', width: 0.04, life: 0.22, jag: 0.5 }); }
    FX.screenFlash(0.3, '#bfe8ff'); FX.keyLight(P.x, P.y + 1.2, P.z, 1.6, '#9fe8ff'); Sound.say('spreeIn');
    HUD.notes.push({ text: `THE SPREE · ${Input.label('attack')} ×${SPREE.BEATS}`, t: 0, color: '#9fe8ff' });
  },
  spreeTick(P, dt) { // between beats: a press is the next one; the time runs; it crackles off him the whole while
    const G = P.gun, S = G.spree; if (!S) return this.endForm(P);
    G.formT -= dt; const busy = P.state === 'spreeDash' || P.state === 'spreeSpin';
    if (busy) { Input.take('grapple', 0.1); Input.take('slide', 0.1); } // nothing else takes him out of a beat
    else if (S.beats > 0 && G.formT > 0 && ['free', 'dash', 'slide', 'attack', 'wallrun'].includes(P.state) && (Input.take('attack', 0.25) || Input.take('dash', 0.15))) this.spreeBeat(P);
    else if (S.beats <= 0 || G.formT <= 0) return this.spreePillar(P);
    if (chance(dt * 24)) { const h = P.J.hip, a = rand(0, TAU), r = rand(0.6, 1.1); P.bolt(h.x + Math.cos(a) * 0.25, h.y + rand(-0.6, 0.7), h.z + Math.sin(a) * 0.25, h.x + Math.cos(a) * r, h.y + rand(-0.3, 1), h.z + Math.sin(a) * r, { color: '#bfe8ff', width: 0.02, life: 0.08, jag: 0.45, n: 4 }); }
  },
  spreeBeat(P) {
    const G = P.gun, S = G.spree, f = Cam.forward(_gV), a = this.aim(P); S.beats--; // (aim(): this frame's aim, worked out if the frame hasn't yet: the stand-in's, above)
    let dist = SPREE.DIST; if (a && a.e && a.e.alive) dist = clamp(Math.hypot(a.e.x - P.x, a.e.z - P.z) - 0.6, 1.5, 12); // into them: the spin happens among them
    const wh = World.raycast(P.x, P.y + 0.9, P.z, f.x, 0, f.z, dist + 0.7); if (wh) dist = Math.max(0.4, wh.d - 0.7); // short of a wall
    Object.assign(S, { x0: P.x, z0: P.z, dx: f.x, dz: f.z, dist, px: P.x, pz: P.z, hits: new Map() });
    if (P.state === 'attack') P.attack = null; P.state = 'spreeDash'; P.stateT = 0; P.yaw = Math.atan2(f.x, f.z); P.iframes = Math.max(P.iframes, SPREE.DASH + SPREE.SPIN + SPREE.HOLD);
    Sound.say('spreeDash'); Cam.punchZoom(0.03); FX.ring(P.x, P.y + 0.06, P.z, 0.2, 1.6, { color: '#9fe8ff', life: 0.25, thick: 0.08, ground: true });
  },
  spreeDash(P, dt) { // the state: a streak along the floor, through whoever's on the line
    const G = P.gun, S = G.spree; if (!S) { P.state = 'free'; return; }
    const u = clamp01(P.stateT / SPREE.DASH), v = S.dist * 3 * (1 - u) * (1 - u) / SPREE.DASH; // ease out: it covers the distance in the time
    P.vx = S.dx * v; P.vz = S.dz * v; P.gravity(dt); P.move(dt);
    for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn' || S.hits.has(e)) continue; if (segDist2D(S.px, S.pz, P.x, P.z, e.x, e.z) < e.r + 0.9 && Math.abs(e.y - P.y) < 2) { S.hits.set(e, [-9, -9]); this.specialHit(e, G.formDmg * 0.12, S.dx, S.dz, '#9fe8ff', 1.6); } }
    FX.slashLine(S.px, P.y + 0.12, S.pz, P.x, P.y + 0.12, P.z, { color: '#9fe8ff', width: 0.16, life: 0.3 }); FX.slashLine(S.px, P.y + 1.1, S.pz, P.x, P.y + 1.1, P.z, { color: '#dff4ff', width: 0.05, life: 0.2 });
    if (Math.floor(P.stateT * 120) % 3 === 0) FX.ghost(P, '#9fe8ff', 0.45, 0.22);
    S.px = P.x; S.pz = P.z;
    if (u >= 1) { P.state = 'spreeSpin'; P.stateT = 0; S.yaw0 = P.yaw; S.spun = 0; P.vx *= 0.2; P.vz *= 0.2; Sound.say('spreeSpin'); FX.ring(P.x, P.y + 0.06, P.z, 0.4, SPREE.REACH, { color: '#9fe8ff', life: 0.5, thick: 0.1, ground: true }); }
  },
  spreeSpin(P, dt) { // the state: he plants and spins, a gun out to each side; each gun's sweep hits whoever it passes, once a turn
    const G = P.gun, S = G.spree; if (!S) { P.state = 'free'; return; }
    P.vx = approach(P.vx, 0, 60 * dt); P.vz = approach(P.vz, 0, 60 * dt); P.gravity(dt); P.move(dt);
    const t = P.stateT;
    if (t <= SPREE.SPIN) {
      const a0 = S.spun, a1 = SPREE.TURNS * TAU * clamp01(t / SPREE.SPIN), per = G.formDmg / 10; S.spun = a1; P.yaw = S.yaw0 + a1;
      for (const side of [1, -1]) { // the right gun points out at the yaw − 90°, the left at + 90°
        const g0 = S.yaw0 + a0 - side * Math.PI / 2, g1 = S.yaw0 + a1 - side * Math.PI / 2, mid = (g0 + g1) / 2, half = (g1 - g0) / 2, m = this.muzzle(P, side < 0), k = side > 0 ? 0 : 1;
        for (const e of Enemies.list) {
          if (!e.alive || e.state === 'spawn') continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d > SPREE.REACH + e.r || Math.abs(e.y - P.y) > 3) continue;
          if (Math.abs(wrapAngle(Math.atan2(dx, dz) - mid)) > half + Math.atan2(e.r + 0.25, Math.max(d, 0.5))) continue;
          const rec = S.hits.get(e) || [-9, -9]; if (a1 - rec[k] < Math.PI) continue; // once each pass
          if (World.rayFrac(P.x, P.y + 1.2, P.z, e.x, e.y + 1, e.z) < 0.98) continue; // not through a wall
          rec[k] = a1; S.hits.set(e, rec); const c = e.center;
          FX.slashLine(m[0], m[1], m[2], c[0], c[1], c[2], { color: '#dff4ff', width: 0.03, life: 0.1 }); this.specialHit(e, per, dx / (d || 1), dz / (d || 1), '#9fe8ff');
        }
        // the rounds going everywhere else: a tracer out along each gun every frame, to the first wall
        const gx = Math.sin(g1), gz = Math.cos(g1), wh = World.raycast(m[0], m[1], m[2], gx, 0, gz, 9), Lr = wh ? wh.d : rand(5, 9);
        FX.slashLine(m[0], m[1], m[2], m[0] + gx * Lr, m[1] + rand(-0.1, 0.1), m[2] + gz * Lr, { color: chance(0.5) ? '#dff4ff' : '#9fe8ff', width: 0.02, life: 0.07 }); FX.glow(m[0], m[1], m[2], 0.3, '#bfe8ff', 0.04);
        if (wh && chance(0.3)) FX.spark(m[0] + gx * Lr, m[1], m[2] + gz * Lr, -gx * 3, 2, -gz * 3, { color: '#dff4ff', life: 0.12 });
      }
      if (chance(dt * 20)) { const a = rand(0, TAU), r = rand(0.8, 2.4), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; P.bolt(x, P.y, z, x + rand(-0.4, 0.4), P.y + rand(1.6, 3.2), z + rand(-0.4, 0.4), { color: '#dff4ff', width: 0.03, life: 0.1, jag: 0.4 }); } // lightning cracking upward
      if (Math.floor(t * 120) % 4 === 0) FX.ring(P.x, P.y + 0.06, P.z, 0.5, 2 + 3 * (t / SPREE.SPIN), { color: '#9fe8ff', life: 0.18, thick: 0.05, ground: true }); // a ring of light running round him
    } else if (t >= SPREE.SPIN + SPREE.HOLD) { P.state = 'free'; P.stateT = 0; P.yaw = Math.atan2(-Math.sin(Cam.yaw), -Math.cos(Cam.yaw)); P.anim.setProc(procIdle, 0.15); }
  },
  spreePillar(P) { // the last beat (or the time out): a pillar of light where he stands, and everyone close is thrown up into it
    const G = P.gun, R = 6;
    for (const e of Enemies.list) if (e.alive && e.state !== 'spawn' && Math.hypot(e.x - P.x, e.z - P.z) < R + e.r) e.takeHit({ dmg: G.formDmg * 0.4, dir: [e.x - P.x, e.z - P.z], power: 2.4, kind: 'release', launch: 9, breakGuard: true });
    FX.slashLine(P.x, P.y, P.z, P.x, P.y + 40, P.z, { color: '#9fe8ff', width: 2.4, life: 0.6 }); FX.slashLine(P.x, P.y, P.z, P.x, P.y + 40, P.z, { color: '#ffffff', width: 0.9, life: 0.45 });
    FX.ring(P.x, P.y + 0.06, P.z, 0.5, R, { color: '#9fe8ff', life: 0.5, thick: 0.12, ground: true }); FX.shafts(P.x, P.y + 1, P.z, 1, '#bfe8ff'); FX.screenFlash(0.3, '#dff4ff');
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + rand(-0.2, 0.2), r = rand(3, R + 1); P.bolt(P.x, P.y + 0.1, P.z, P.x + Math.sin(a) * r, P.y + 0.1, P.z + Math.cos(a) * r, { color: '#dff4ff', width: 0.035, life: 0.25, jag: 0.4 }); }
    Breakables.blast(P.x, P.y, P.z, R, 3); Time.freeze(0.05); Cam.addTrauma(0.5); Sound.say('spreePillar');
    this.endForm(P, true);
  },
  // a Counter's round landing: the body's reaction without the sword's (no hit-stop on the world, which would stutter a spin)
  specialHit(e, dmg, dx, dz, col, power = 1.1) {
    e.takeHit({ dmg, dir: [dx, dz], power, kind: 'release', light: true }); this.lightHit(e);
    const c = e.center; FX.burst(c[0], c[1], c[2], 8, { speed: [3, 9], colors: ['#ffffff', col], life: [0.08, 0.22] }); FX.star(c[0], c[1], c[2], 0.5, { color: '#ffffff', life: 0.08, rot: rand(0, 3) });
  },

  // ── THE DOME (the user, 2026-10-02: "the character goes around in a dome circle really fast and shoots from all directions for like 5
  // seconds"; Reaper's Death Blossom, "empties both Hellfire Shotguns at breakneck speed"). He springs onto a dome of light round the
  // fight and runs its rim at speed, both guns emptying inward. Yours to steer and fire: push where you want to go round it (and
  // he turns back), push in or out to draw the ring tighter or let it wider, jump to hop up the dome; hold attack and the right gun
  // fires where the crosshair is (free aim, as always), the left at whoever's inside the ring, each in turn. The camera frames the
  // dome on the yaw you give it (it never turns by itself) and glides home after. ──
  domeStart(P) {
    const G = P.gun; let cx = 0, cz = 0, n = 0;
    for (const e of Enemies.list) if (e.alive && e.state !== 'spawn' && Math.hypot(e.x - P.x, e.z - P.z) < 16) { cx += e.x; cz += e.z; n++; }
    if (n) { cx /= n; cz /= n; } else { const f = Cam.forward(_gV); cx = P.x + f.x * 5; cz = P.z + f.z * 5; }
    [cx, cz] = World.clampInside(cx, cz, 3); const gy = World.groundAt(cx, cz, P.y + 2), r = clamp(Math.hypot(P.x - cx, P.z - cz), 5, 9);
    G.dome = { cx, cz, cy: Number.isFinite(gy) ? gy : P.y, r, rT: r, a: Math.atan2(P.x - cx, P.z - cz), dir: 1, t: 0, hop: 0, vh: 0, pick: 0, last: null };
    P.state = 'dome'; P.stateT = 0; P.attack = null; P.onGround = false; if (P.fig) P.fig.setRim('#ffd28a'); // he wears its gold, to be found on the rim
    Cam.focus = { x: cx, y: G.dome.cy + 1.1, z: cz, dist: r + 5 }; // the crosshair starts on them at chest height
    Sound.say('domeRise'); FX.ring(P.x, P.y + 0.06, P.z, 0.3, 2.4, { color: '#ffd28a', life: 0.3, thick: 0.08, ground: true });
  },
  domeTick(P, dt) { // the firing, and the dome itself
    const G = P.gun, D = G.dome; if (!D) return this.endForm(P);
    G.formT -= dt; D.t += dt; if (G.formT <= 0 || P.state === 'dead') return this.endForm(P);
    Input.take('grapple', 0.1); Input.take('slide', 0.1); if (Input.take('jump', 0.12) && D.hop < 0.05) D.vh = 6.5; // a hop up the dome
    if (Input.held('attack') && !Abilities.open && G.next <= 0 && P.state === 'dome') {
      G.next = 0.045; G.hand ^= 1; const o = { form: 'dome', dmg: G.formDmg / 36, spread: 0.012, power: 0.6, push: 0.5, guardBreak: true, kind: 'release', light: true, color: '#ffd28a' };
      if (!G.hand) this.fire(P, o); // the right: the crosshair
      else { const t = this.domeTarget(P); D.last = t; const m = this.muzzle(P, true), c = t && t.center; this.fire(P, Object.assign(o, { left: true, dir: c ? [c[0] - m[0], c[1] - m[1], c[2] - m[2]] : null })); } // the left: each of them in turn
    }
  },
  // the dome itself, once a rendered frame (frame quads last one frame: drawn from a simulation step they doubled or flickered with
  // the frame rate): arches of light over the fight, a ring at its foot, and the rim he runs, bright under his feet
  domeDraw(P) {
    const D = P.gun.dome; if (!D) return; const Rd = D.r + 2, Hd = 4.5, k = Ease.outCubic(clamp01(D.t / 0.4)), N = 10, S = 6;
    for (let m = 0; m < N; m++) { const a = (m / N) * TAU + D.t * 0.15, sa = Math.sin(a), ca = Math.cos(a); let px = D.cx + sa * Rd, py = D.cy, pz = D.cz + ca * Rd;
      for (let j = 1; j <= S; j++) { const th = (j / S) * Math.PI / 2, rr = Rd * Math.cos(th), y = D.cy + Hd * Math.sin(th) * k, x = D.cx + sa * rr, z = D.cz + ca * rr; FX.beamQuad(px, py, pz, x, y, z, 0.035, '#ffd28a', 0.22 * k); px = x; py = y; pz = z; } }
    FX.quad(T_GROUND_RING, D.cx, D.cy + 0.05, D.cz, '#ffd28a', 0.35 * k, Rd, { thick: 0.04 });
    FX.quad(T_GROUND_RING, D.cx, P.y + 0.02, D.cz, '#fff2dc', 0.55 * k, D.r, { thick: 0.05 });
    const J = P.J; FX.quad(T_GLOW, J.hip.x, J.hip.y + 0.3, J.hip.z, '#ffd28a', 0.45, 1.3); // a halo: where he is on it, at a glance
  },
  domeTarget(P) { const D = P.gun.dome, list = Enemies.list.filter((e) => e.alive && e.state !== 'spawn' && Math.hypot(e.x - D.cx, e.z - D.cz) < D.r + 1.5); if (!list.length) return null; D.pick = (D.pick + 1) % list.length; return list[D.pick]; },
  domeMove(P, dt) { // the state: round the rim, on the dome's surface
    const G = P.gun, D = G.dome; if (!D) { P.state = 'free'; return; }
    P.iframes = Math.max(P.iframes, 0.12); // up on the dome, out of their reach
    const mv = P.worldMove(Input.stick()), ox = P.x, oz = P.z, sx = Math.sin(D.a), sz = Math.cos(D.a), tx = sz, tz = -sx; // out from the middle, and round it (the way the angle grows)
    const along = mv[0] * tx + mv[1] * tz, out = mv[0] * sx + mv[1] * sz;
    if (along > 0.35) D.dir = 1; else if (along < -0.35) D.dir = -1; // push where you want to go round it
    D.rT = clamp(D.rT + out * 5 * dt, 4, 11); D.r = damp(D.r, D.rT, 6, dt); if (Cam.focus) Cam.focus.dist = D.r + 5;
    D.a += D.dir * (17 + Math.max(0, Math.abs(along) - 0.35) * 8) / D.r * dt; // fast (twice round in five seconds), faster when you push along it
    D.vh -= MV.GRAV * dt; D.hop = Math.max(0, D.hop + D.vh * dt); if (D.hop <= 0) D.vh = 0;
    const Rd = D.r + 2, h = 4.5 * Math.sqrt(Math.max(0, 1 - (D.r / Rd) ** 2)) * Ease.outCubic(clamp01(D.t / 0.3)); // up onto it at the start
    const [x, z] = World.clampInside(D.cx + Math.sin(D.a) * D.r, D.cz + Math.cos(D.a) * D.r, 1);
    P.x = x; P.z = z; P.y = D.cy + h + D.hop; P.vx = (P.x - ox) / dt; P.vz = (P.z - oz) / dt; P.vy = 0; P.onGround = false;
    P.yaw = Math.atan2(D.cx - P.x, D.cz - P.z); P.runPhase += gaitRate(Math.hypot(P.vx, P.vz)) * dt; // the chest on the middle, the legs running round
    FX.slashLine(ox, P.y + 0.04, oz, P.x, P.y + 0.04, P.z, { color: '#ffd28a', width: 0.14, life: 0.5 }); FX.slashLine(ox, P.y + 1.1, oz, P.x, P.y + 1.1, P.z, { color: '#fff2dc', width: 0.04, life: 0.25 }); // streaks of light behind him along the rim: the circle draws itself
    if (Math.floor(P.stateT * 120) % 10 === 0) FX.spark(P.x, P.y + 0.02, P.z, rand(-1, 1), 0.5, rand(-1, 1), { color: '#fff2dc', life: 0.2, grav: 2 }); // its light under each step
  },
  domeEnd(P) {
    const D = P.gun.dome; P.gun.dome = null; Cam.focus = null;
    if (P.state === 'dome') { P.state = 'free'; P.stateT = 0; P.vx *= 0.3; P.vz *= 0.3; P.vy = -2; P.jumpCut = true; }
    if (D) FX.ring(D.cx, D.cy + 0.06, D.cz, D.r + 2, 0.3, { color: '#ffd28a', life: 0.45, thick: 0.08, ground: true, ease: 'inCubic' }); // the dome folds into the middle
    Sound.say('domeEnd');
  },

  // ── his charge (the user, 2026-10-02: "redo counter charge animation, cuz it doesnt make any sense for the gun to be charged like
  // that"): feet planted, the coming Counter's gun out and braced (the twin guns crossed for the Spree and the Dome, the Sun Gun at
  // the hip), facing his crosshair, and light from the air pours into the barrels in that Counter's colours. No sword stance. ──
  gather(P, dt, form, CL) {
    const G = P.gun || (this.init(P), P.gun), key = this.counterKey(form, CL), C = GUN_SPECIALS[key];
    if (key !== P.gatherForm) { P.gatherForm = key; G.preview = key; this.sendForm(P); FX.text(P.x, P.y + 2.6, P.z, C.name, { size: 24, color: C.color, life: 1.8, pop: 1.6 }); FX.ring(P.x, P.y + 1.1, P.z, 0.2, 5, { color: C.color, life: 0.5, thick: 0.08 }); Sound.say('gatherTier', { tier: key === 'sun' ? 6 : key === 'dome' ? 4 : key === 'pull' ? 3 : 2 }); Cam.addTrauma(0.15); }
    P.yaw += wrapAngle(Math.atan2(-Math.sin(Cam.yaw), -Math.cos(Cam.yaw)) - P.yaw) * (1 - Math.exp(-8 * dt)); // on his crosshair
    if (key === 'giga') G.gigaK = Math.min(1, (G.gigaK || 0) + dt / 0.55); // (the barrels assembling: Heavy.render draws them)
    const ms = key === 'sun' || key === 'pull' ? [this.muzzle(P)] : key === 'giga' ? this.gigaMuzzles(P).map((q) => q[1]) : [this.muzzle(P), this.muzzle(P, true)], g = clamp01(P.gatherT / 1.2);
    for (let i = 0; i < dt * (50 + CL * 25); i++) { const m = pick(ms), a = rand(0, TAU), b = rand(-0.5, 0.9), rr = rand(2, 5 + CL * 0.6), px = m[0] + Math.cos(a) * rr * Math.cos(b), py = m[1] + Math.sin(b) * rr, pz = m[2] + Math.sin(a) * rr * Math.cos(b); FX.spark(px, py, pz, (m[0] - px) * 3, (m[1] - py) * 3, (m[2] - pz) * 3, { color: pick(C.tint.list), life: 0.32, width: rand(0.015, 0.03), grav: 0, drag: 0.4, len: 0.03 }); }
    for (const m of ms) FX.glow(m[0], m[1], m[2], key === 'giga' ? 0.1 + 0.06 * g : 0.22 + 0.2 * g + CL * 0.04, C.color, 0.05); // (the Gigaflare's small: stacked a frame on a frame at level 5 they hid him and the barrels in one white ball)
    FX.keyLight(ms[0][0], ms[0][1], ms[0][2], 0.5 + CL * 0.12, C.color);
    if (key === 'spree' && chance(dt * (3 + CL))) { const m = pick(ms), a = rand(0, TAU), r = rand(0.8, 1.8); P.bolt(m[0] + Math.cos(a) * r, m[1] + rand(-0.5, 0.8), m[2] + Math.sin(a) * r, m[0], m[1], m[2], { color: '#dff4ff', width: 0.025, life: 0.1, jag: 0.45 }); }
  },
  gatherPose(e, out) {
    const G = e.gun, key = (G && G.preview) || (e.gunForm === 'cannon' ? 'sun' : e.gunForm === 'giga' ? 'giga' : 'spree'), k = Ease.outCubic(clamp01((e.gatherT || 0) / 0.3)), t = e.time, L = e.gatherLevel || 0;
    lerpPose(A.STANCE, key === 'giga' ? A.C_GATHER_GIGA : key === 'sun' ? A.C_GATHER_SUN : key === 'pull' ? A.PULL_GATHER : A.C_GATHER_TWIN, k, out);
    if (key === 'pull') { const o = { rR: out.rR, aR: out.aR, yR: out.yR, bY: out.bY, bP: out.bP }; Moves.onGun(o, 0.26, 0.03); out.rL = lerp(out.rL, o.rL, k); out.aL = lerp(out.aL, o.aL, k); out.yL = lerp(out.yL, o.yL, k); } // (PULL's: both hands on the gun)
    out.hy -= Math.min(0.1, L * 0.025) * k; out.hy += Math.sin(t * 2.2) * 0.01 * k; out.lean += Math.sin(t * 2.2) * d2r(1) * k; // it breathes, and sinks as it grows
    const tr = (0.003 + L * 0.003) * k; out.bP += Math.sin(t * 61) * tr; out.lP += Math.sin(t * 53) * tr; // the guns tremble with what's pouring in
    return out;
  },
};
// ── the reload's bar with its gold, both kits' (the pistol's under the crosshair, the shotgun's under its shells: heavy.js), y its centre on a
// desktop, half its line's height hy. On a phone it's big enough to see while you fight: 220 px wide, the gold 14 px tall, the line through it
// 44 px, and the first three reloads say what to do under it (2026-10-17, the user: "Clyde's reload preview was too small for her to notice
// that she's supposed to time the reload"; it was 3 px tall on her iPhone). The gold's place and size are the approved timing (GUN.SWEET).
// Gun.relDrop: how much lower than the desktop's bar it reaches, so what's drawn under it moves down ──
Gun.reloadBar = function (ctx, x, y, s, G, W, hy = 6) {
  const tch = typeof Touch !== 'undefined' && Touch.on, dp = typeof DPR !== 'undefined' ? DPR : 1, u = 1 - G.rel / G.relDur, w = tch ? Math.min(220 * dp, W * 0.4) : 70 * s, x0 = x - w / 2;
  const bh = tch ? 14 * dp : (hy - 2) * s, nh = tch ? 44 * dp : hy * 2 * s, yb = tch ? y + nh / 2 : y;
  if (!Gun.relSeen) { Gun.relSeen = true; const n = tch ? store.get('reloadHintN', 0) : 3; Gun.relHint = n < 3; if (Gun.relHint) store.set('reloadHintN', n + 1); } // (once a reload: the first three on a phone)
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x0, yb - bh / 2, w, bh);
  if (!G.tried) { ctx.fillStyle = '#ffb070'; ctx.fillRect(x0 + w * GUN.SWEET[0], yb - bh / 2, w * (GUN.SWEET[1] - GUN.SWEET[0]), bh); }
  if (tch) { ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(x0 + w * u - 3 * dp, yb - nh / 2 - dp, 6 * dp, nh + 2 * dp); } // (edged in black: over his white suit the line vanished)
  ctx.fillStyle = '#f4efe4'; ctx.fillRect(x0 + w * u - (tch ? 1.5 * dp : s), yb - nh / 2, tch ? 3 * dp : 2 * s, nh);
  let bot = yb + nh / 2; if (tch && Gun.relHint) { ctx.save(); ctx.textAlign = 'center'; ctx.font = `${13 * dp}px ${FONT.mono}`; ctx.fillStyle = '#ffb070'; ctx.fillText('tap Reload in the gold: reloaded at once', x, bot + 16 * dp); ctx.restore(); bot += 22 * dp; }
  Gun.relDrop = Math.max(0, bot - (y + hy * s));
};
// ── the crosshair, on its own: the hero's whole HUD is hidden on the story's ground outside a fight (diegetic.js), but a free-aim gun
// is aimed by it, so the HUD draws it whenever he holds one (heroes' `aim`; the user, 2026-11-22: "Clyde can shoot things but has
// no crosshair") ──
Gun.crosshair = function (ctx, W, H, s) {
  // the crosshair: the middle of the screen, always (the user, 2026-10-03: "Constant crosshairs"); a dot, four short lines, wider
  // for the spread of the form in his hands, warm when it's over an enemy
  const P = Player, G = P.gun; if (!G || P.state === 'dead') return;
  const f = Gun.held(G), cx = W / 2, cy = H / 2, on = G.aimHit && G.aimHit.e, gap = (f === 'shotgun' ? 16 : f === 'akimbo' ? 10 : f === 'cannon' ? 9 : 6) * s + (G.kick || 0) * 5 * s, len = 6 * s;
  ctx.save(); ctx.strokeStyle = on ? '#ffb070' : 'rgba(244,239,228,0.9)'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 1.6 * s; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 3 * s;
  ctx.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(cx + dx * gap, cy + dy * gap); ctx.lineTo(cx + dx * (gap + len), cy + dy * (gap + len)); } ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 1.4 * s, 0, TAU); ctx.fill(); ctx.restore();
};
// ── the HUD: the crosshair; under it the rounds (pips), the reload bar with its gold, a charge's ring; the ladder's form and rung
// with a hairline to the next form; a Counter's name and time ──
Gun.hud = function (ctx, W, H, s, proj) {
  const P = Player, G = P.gun; if (!G || P.state === 'dead') return;
  const f = Gun.held(G);
  Gun.crosshair(ctx, W, H, s);
  const x = W / 2, y = H / 2 + 46 * s, ring = (k, col) => { ctx.strokeStyle = col; ctx.lineWidth = 2.5 * s; ctx.beginPath(); ctx.arc(x, y + 14 * s, 8 * s, -Math.PI / 2, -Math.PI / 2 + TAU * clamp01(k)); ctx.stroke(); };
  ctx.save(); ctx.textAlign = 'center';
  if (G.form) { // a Counter: its name and its time, as a bar that empties (the Spree: its beats left; the Sun Gun: its shots)
    const C = GUN_SPECIALS[G.form], w = 70 * s;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - w / 2, y - 4 * s, w, 4 * s); ctx.fillStyle = C.color; ctx.fillRect(x - w / 2, y - 4 * s, w * clamp01(G.formT / (G.formMax || C.dur)), 4 * s);
    ctx.font = `${10 * s}px ${FONT.mono}`; ctx.fillStyle = C.color; ctx.fillText(C.name + (G.form === 'sun' ? ' · ' + G.shots : G.form === 'spree' && G.spree ? ' · ' + '●'.repeat(Math.max(0, G.spree.beats)) : ''), x, y - 12 * s);
    if (G.form === 'sun' && G.spool > 0) { ctx.lineWidth = 3 * s; ring(G.spool / 1.4, C.color); }
  } else {
    const S = GUN_LADDER[G.ladder];
    if (P.heavy) Heavy.shellsHud(ctx, x, y, s, G, S); // (the heavy's shells: what's loaded, the overflow, the reload under them; heavy.js)
    else if (G.rel > 0) { // the reload: a bar that fills; the gold is the sweet spot
      Gun.reloadBar(ctx, x, y, s, G, W, 6); const tch = typeof Touch !== 'undefined' && Touch.on, dp = typeof DPR !== 'undefined' ? DPR : 1;
      ctx.font = `${tch ? 13 * dp : 9 * s}px ${FONT.mono}`; ctx.fillStyle = '#c8c0d0'; ctx.fillText(`${Input.label('reload')} IN THE GOLD`, x, y - 12 * s);
    } else { // the rounds: pips, the first a gold one if a breaker's chambered
      const n = S.mag, gap = (n > 8 ? 5 : 7) * s, x0 = x - (n - 1) * gap / 2;
      for (let i = 0; i < n; i++) { ctx.fillStyle = i < G.ammo ? (i === G.ammo - 1 && G.breaker > 0 ? '#ffb070' : '#f4efe4') : 'rgba(255,255,255,0.15)'; ctx.fillRect(x0 + i * gap - 1.2 * s, y - 4 * s, (n > 8 ? 2.4 : 3.4) * s, 8 * s); }
      if (G.ammo === 0) { ctx.font = `${9 * s}px ${FONT.mono}`; ctx.fillStyle = '#ff6a5a'; ctx.fillText(`${Input.label('reload')} RELOAD`, x, y - 12 * s); }
      if (G.chargeT > 0.2) ring((G.chargeT - (G.ladder === 'cannon' ? 0.2 : 0)) / (G.ladder === 'cannon' ? 0.8 : GUN.CHARGE), S.color);
    }
    // the ladder: the form and the rung it's on, a hairline filling toward the next form (the user: "the gun's level should follow the streak")
    if (!(G.rel > 0)) { Gun.relSeen = false; Gun.relDrop = 0; }
    const LL = Gun.rungs(P), i = LL.indexOf(G.ladder), nx = LL[i + 1], lo = i > 0 ? Tune.get(S.at) : 0, hi = nx ? Tune.get(GUN_LADDER[nx].at) : Tune.get('gunTop'), k = hi > lo ? clamp01((G.level - lo) / (hi - lo)) : 1, w = 46 * s, yl = y + (P.heavy ? 22 : G.chargeT > 0.2 ? 30 : 16) * s + (Gun.relDrop || 0); // (under a phone's big reload bar)
    ctx.font = `${8 * s}px ${FONT.mono}`; ctx.fillStyle = S.color; ctx.globalAlpha = 0.85; ctx.fillText(`${S.name} · ${G.level}`, x, yl);
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x - w / 2, yl + 4 * s, w, 1.5 * s); ctx.fillStyle = S.color; ctx.fillRect(x - w / 2, yl + 4 * s, w * k, 1.5 * s); ctx.globalAlpha = 1;
  }
  ctx.restore();
};
const _gUp = new THREE.Vector3(0, 1, 0), _gV = new THREE.Vector3(), _gD = new THREE.Vector3();
for (const k of SHOT_LADDER) Gun.READY[k] = Gun.READY.shotgun; // (the heavy's shotguns are carried as the shotgun is)

// ── the poses (overlays: the upper body aims and kicks, the legs keep running) ──
// (C_AIM, not G_AIM: the enemy gunner's rifle aim in anims.js is A.G_AIM, and this file loads later, so from 2026-10-02 to
// 2026-10-03 the gunners wound up in Clyde's one-handed pistol pose. check.mjs now fails on a pose or attack named twice.)
A.C_AIM = PD({ lean: 4, yaw: -8, cYaw: -4, hdP: 4, rR: 0.5, aR: 6, yR: -0.06, bY: 0, bP: 4, bR: 90, rL: 0.24, aL: -46, yL: -0.36, grip: 0 });
A.gRecoil = clip(0.3, [K(0.025, P({ rR: 0.44, yR: 0.03, bP: d2r(26), lean: d2r(-2) }, A.C_AIM), 'snap'), K(0.11, A.C_AIM, 'outCubic'), K(0.3, A.C_AIM)]);
A.G_AKIMBO = PD({ lean: 4, hdP: 4, rR: 0.5, aR: 10, yR: -0.07, bY: 0, bP: 2, bR: 90, rL: 0.5, aL: -10, yL: -0.07, lY: 0, lP: 2, grip: 0 });
A.gRecoilR = clip(0.12, [K(0.02, P({ rR: 0.45, yR: -0.02, bP: d2r(16) }, A.G_AKIMBO), 'snap'), K(0.12, A.G_AKIMBO, 'outCubic')]);
A.gRecoilL = clip(0.12, [K(0.02, P({ rL: 0.45, yL: -0.02, lP: d2r(16) }, A.G_AKIMBO), 'snap'), K(0.12, A.G_AKIMBO, 'outCubic')]);
A.G_SHOTGUN = PD({ lean: 8, yaw: -14, cYaw: -8, hdP: 6, rR: 0.3, aR: 12, yR: -0.2, bY: 0, bP: 2, bR: 90, rL: 0.5, aL: -6, yL: -0.16, grip: 0 });
A.gRecoilShotgun = clip(0.45, [K(0.03, P({ lean: d2r(-6), rR: 0.24, rL: 0.42, bP: d2r(30) }, A.G_SHOTGUN), 'snap'), K(0.16, A.G_SHOTGUN, 'outCubic'), K(0.26, P({ rL: 0.36 }, A.G_SHOTGUN), 'inOutSine'), K(0.45, A.G_SHOTGUN, 'outCubic')]); // and the pump
A.G_SNIPER = PD({ hy: -0.1, lean: 10, yaw: -20, cYaw: -12, hdP: 10, hdY: 10, rR: 0.22, aR: 20, yR: -0.04, bY: 0, bP: 2, bR: 90, rL: 0.48, aL: -4, yL: -0.06, grip: 0 });
A.gRecoilSniper = clip(0.9, [K(0.03, P({ lean: d2r(-4), rR: 0.18, bP: d2r(14) }, A.G_SNIPER), 'snap'), K(0.25, A.G_SNIPER, 'outCubic'), K(0.5, P({ rR: 0.3, yR: -0.1 }, A.G_SNIPER), 'inOutSine'), K(0.9, A.G_SNIPER, 'outCubic')]); // and the bolt
A.G_CANNON = PD({ hy: -0.08, lean: -4, yaw: -10, hdP: 6, rR: 0.3, aR: 18, yR: -0.3, bY: 0, bP: 4, bR: 90, rL: 0.38, aL: -20, yL: -0.26, grip: 0 });
A.gRecoilCannon = clip(0.7, [K(0.04, P({ lean: d2r(-16), rR: 0.22, bP: d2r(24) }, A.G_CANNON), 'snap'), K(0.35, A.G_CANNON, 'outCubic'), K(0.7, A.G_CANNON)]);
// his parries by limb (CS-222; GDD 3.7c, the user: "parrying away light hits with hands, stronger with his arms and even stronger with
// legs and knees"; 2026-10-07, FB-374: "for dancer ... he can parry the whole flurry away with essentially just his hand parrying
// everything away with a chop at super fast speed, with the brute he needs his whole arm, the on ground layer can be kicked away to
// parry, Kagero or any bigger hits require his knee or elbow. Beem can be split in half with his hand and bigger projectiles slapped
// away, smaller ones also slapped away at high speed with hands"; FB-380: "the same mechanic but with the style, personality and weight
// of his own"). Still the one parry (rule 1: one press, the ring, the lights out, the freeze); which limb meets it follows the blow.
// Every clip meets the blow on its first key (the freeze holds that frame), then the limb goes on through it fast: batted away, not
// held. The gun drawn back to his hip in his right hand throughout.
const C_HIP = { rR: 0.25, aR: 70, yR: -0.3, bY: 0, bP: 0, bR: 90, grip: 0 };
// his feet between blows are his idle's (moves.js MOVES.stance: bladed, the gun side back, the left foot ahead). Until 2026-11-26 they were
// the other way round (the right ahead), so every planted counter ended by skating both feet through a switch of stance (41 cm in the
// forearm block) and his idle then stepped them back: twice the feet moved for nothing (the animation pass, dev/film/move.js)
const C_FEET = { fRx: 0.16, fRz: -0.09, fLx: -0.15, fLz: 0.1, fRa: 7, fLa: -3 };
A.C_GUARD = PD({ hy: -0.08, lean: 6, yaw: -8, cYaw: 2, hdP: 4, ...C_HIP, rL: 0.3, aL: -12, yL: -0.24, eL: 30, ...C_FEET }); // between blows: the left hand up, open
// a chop: met, then through and past it (40 ms of follow-through at ~8 m/s: what the afterimages draw), then the guard again
// (FB-418: from the play camera, behind his shoulder, an arm reaching ahead is end-on, a dot; so every follow-through crosses the screen:
// out to full arm's length at his side, over his head, across his body, where the camera sees it, and held a beat there)
// (2026-10-08, the user: "using his hands to parry the flurry away, it's looking quite nice, I do wish it was a bit cooler though, the motion is
// very stiff still": only the arm moved, out to a pose and back. Now his body is in each: he sinks into the cut (the knees), the hips and
// chest turn with it, the arm whips past where it stops (an overshoot) and springs back a little before it's held, the head snapping on)
const chop = (hit, thru, dur = 0.3) => {
  const H = PD({ ...C_HIP, ...C_FEET, ...hit, hy: (hit.hy ?? -0.08) - 0.03 }), T = PD({ ...C_HIP, ...C_FEET, ...thru, hy: (thru.hy ?? -0.08) - 0.07, lean: (thru.lean ?? 0) + 4 });
  const O = P({}, T), Rb = P({}, T); for (const k of ['aL', 'yL', 'rL', 'cYaw', 'hdY', 'roll', 'yaw']) { const d = T[k] - H[k]; O[k] = T[k] + d * 0.18; Rb[k] = T[k] - d * 0.07; }
  O.yaw = T.yaw + (T.cYaw - H.cYaw) * 0.35; O.hy = T.hy - 0.02; Rb.hy = T.hy + 0.015; // (the hips follow the chest round; the sink's deepest at the overshoot)
  return clip(dur, [K(0.03, H, 'snap', 0.5), K(0.075, O, 'outCubic'), K(0.13, Rb, 'inOutSine'), K(0.17, T, 'inOutSine'), K(dur, A.C_GUARD, 'inOutSine', 0.4)]);
};
// LIGHT: the knife-hand. Four ways round so a flurry never repeats one: out across his face, in across his chest, down onto a high
// blow, up under a low one; the head turned off each
A.cChopOut = chop({ hy: -0.08, lean: 2, cYaw: -4, hdP: -4, hdY: -12, rL: 0.36, aL: 14, yL: 0.06, eL: 40 }, { hy: -0.1, lean: 0, roll: 6, cYaw: -26, hdP: -2, hdY: -22, rL: 0.56, aL: -100, yL: 0.12, eL: 0 });
A.cChopIn = chop({ hy: -0.1, lean: 6, cYaw: -16, hdP: 4, hdY: -6, rL: 0.46, aL: -50, yL: -0.1, eL: 30 }, { hy: -0.12, lean: 6, roll: -6, cYaw: 24, hdP: 4, hdY: 14, rL: 0.42, aL: 70, yL: -0.18, eL: 20 });
A.cChopDown = chop({ hy: -0.06, lean: -4, cYaw: -6, hdP: -10, hdY: -8, rL: 0.2, aL: -20, yL: 0.42, eL: 40 }, { hy: -0.14, lean: 10, roll: 8, cYaw: -16, hdP: 6, hdY: -14, rL: 0.5, aL: -80, yL: -0.36, eL: 10 });
A.cChopUp = chop({ hy: -0.12, lean: 10, cYaw: 6, hdP: 8, hdY: -4, rL: 0.42, aL: 20, yL: -0.38, eL: 30 }, { hy: -0.06, lean: -4, roll: 6, cYaw: -18, hdP: -10, hdY: -14, rL: 0.28, aL: -60, yL: 0.44, eL: 10 });
A.cChops = [A.cChopOut, A.cChopIn, A.cChopDown, A.cChopUp];
// a bullet: the same hand, smaller and faster, too quick to follow
A.cFlicks = [chop({ hy: -0.08, cYaw: -4, hdY: -8, rL: 0.38, aL: 8, yL: -0.02, eL: 40 }, { hy: -0.08, cYaw: -12, hdY: -12, rL: 0.42, aL: -40, yL: 0.04, eL: 30 }, 0.16),
  chop({ hy: -0.08, cYaw: -8, hdY: -8, rL: 0.4, aL: -30, yL: -0.1, eL: 50 }, { hy: -0.08, cYaw: 8, hdY: -4, rL: 0.38, aL: 22, yL: -0.06, eL: 60 }, 0.16)];
// MEDIUM: the forearm, the shoulder turned in behind it (the left shoulder forward), then driven out through the blade and a half step in
const bar = (hit, thru) => clip(0.38, [K(0.035, PD({ ...C_HIP, ...hit }), 'snap', 0.5), K(0.13, PD({ ...C_HIP, ...thru }), 'outCubic'), K(0.38, A.C_GUARD, 'inOutSine', 0.4)]);
A.cBarHigh = bar({ hy: -0.12, hz: -0.02, lean: -4, yaw: 8, cYaw: 18, hdP: -8, hdY: -14, rL: 0.22, aL: -2, yL: 0.2, eL: 70, fRx: 0.16, fRz: -0.16, fLx: -0.15, fLz: 0.2 },
  { hy: -0.12, hz: 0.08, lean: 4, yaw: -4, roll: 6, cYaw: -20, hdP: -4, hdY: -18, rL: 0.34, aL: -84, yL: 0.36, eL: 30, fRx: 0.16, fRz: -0.16, fLx: -0.16, fLz: 0.3 });
A.cBarMid = bar({ hy: -0.13, hz: -0.02, lean: 6, yaw: 8, cYaw: 20, hdP: 6, hdY: -10, rL: 0.26, aL: 2, yL: -0.06, eL: 80, fRx: 0.16, fRz: -0.16, fLx: -0.15, fLz: 0.2 },
  { hy: -0.13, hz: 0.1, lean: 10, yaw: -6, roll: 6, cYaw: -22, hdP: 6, hdY: -18, rL: 0.56, aL: -96, yL: 0.02, eL: 20, fRx: 0.16, fRz: -0.16, fLx: -0.16, fLz: 0.32 });
A.cBarLow = bar({ hy: -0.2, hz: -0.02, lean: 16, yaw: 8, cYaw: 18, hdP: 12, hdY: -8, rL: 0.3, aL: 4, yL: -0.42, eL: 90, fRx: 0.17, fRz: -0.18, fLx: -0.17, fLz: 0.22 },
  { hy: -0.2, hz: 0.08, lean: 18, yaw: -6, roll: 8, cYaw: -20, hdP: 12, hdY: -16, rL: 0.52, aL: -94, yL: -0.36, eL: 30, fRx: 0.17, fRz: -0.18, fLx: -0.18, fLz: 0.32 });
A.cBars = [A.cBarHigh, A.cBarMid, A.cBarLow];
// LOW (any blow at his shins, planted): kicked away, the knee chambered and the sole (toes up) meeting it shin-high, then swept out
// across it and stamped down; the body leaning back off it, the arms out for balance
A.cKickAway = clip(0.44, [
  K(0.035, PD({ hy: -0.02, lean: -16, yaw: 6, cYaw: 8, hdP: 18, hdY: -6, ...C_HIP, rL: 0.36, aL: -74, yL: -0.26, eL: 20, fRx: 0.15, fRz: -0.1, fLx: -0.06, fLz: 0.46, fLy: 0.36, kL: -30, tL: -50, sq: 0.97 }), 'snap', 0.5),
  K(0.12, PD({ hy: -0.04, lean: -12, yaw: -16, cYaw: -6, hdP: 16, hdY: -16, ...C_HIP, rL: 0.38, aL: -88, yL: -0.2, eL: 20, fRx: 0.15, fRz: -0.1, fLx: -0.48, fLz: 0.3, fLy: 0.26, kL: -50, tL: -30 }), 'outCubic'),
  K(0.22, PD({ hy: -0.12, lean: 8, yaw: -8, cYaw: -2, hdP: 10, hdY: -10, ...C_HIP, rL: 0.32, aL: -40, yL: -0.3, eL: 30, fRx: 0.15, fRz: -0.1, fLx: -0.3, fLz: 0.26, fLy: 0, sq: 0.95 }), 'inCubic'),
  K(0.44, A.C_GUARD, 'inOutSine'),
]);
// a wave along the roof: kicked, then stamped out (FB-449, 2026-10-07: "the kick to parry the wave coming on ground needs to be more obvious
// and agressive, too subtle"): the sole driven through it knee-high, his body thrown back off the kick, the arms out; then that heel
// brought down hard into the roof in front of him (the stomp's own crack, ring and thump at STOMP_T), the weight dropped onto it
A.cStamp = clip(0.7, [
  K(0.035, PD({ hy: -0.02, hz: -0.06, lean: -24, yaw: 8, cYaw: 6, hdP: 22, ...C_HIP, rL: 0.42, aL: -100, yL: -0.12, eL: 10, fRx: 0.16, fRz: -0.18, fLx: -0.08, fLz: 0.62, fLy: 0.46, kL: -10, tL: -50, sq: 0.96 }), 'snap', 0.5),
  K(0.12, PD({ hy: 0.02, hz: -0.04, lean: -18, yaw: 6, cYaw: 4, hdP: 18, ...C_HIP, rL: 0.4, aL: -96, yL: -0.04, eL: 10, fRx: 0.16, fRz: -0.18, fLx: -0.1, fLz: 0.5, fLy: 0.62, kL: -30, tL: -20 }), 'outCubic'),
  K(0.2, PD({ hy: -0.26, hz: 0.12, lean: 22, cYaw: -2, hdP: 24, ...C_HIP, rL: 0.4, aL: -70, yL: -0.36, eL: 20, fRx: 0.17, fRz: -0.24, fLx: -0.14, fLz: 0.46, fLy: 0, tL: 0, sq: 0.86 }), 'inCubic'),
  K(0.34, PD({ hy: -0.24, hz: 0.1, lean: 18, hdP: 20, ...C_HIP, rL: 0.38, aL: -64, yL: -0.38, eL: 20, fRx: 0.17, fRz: -0.24, fLx: -0.14, fLz: 0.46, sq: 0.92 }), 'outCubic'),
  K(0.7, A.C_GUARD, 'inOutSine'),
]);
const STOMP_T = 0.2; // (when the heel hits the roof, A.cStamp's third key)
// a fireball or a shell: slapped somewhere else, a backhand across the whole of him, his head going with it to see where
A.cSlapAway = clip(0.4, [
  K(0.035, PD({ hy: -0.1, lean: 4, yaw: 6, cYaw: 12, hdP: 0, hdY: 0, ...C_HIP, rL: 0.46, aL: 12, yL: -0.04, eL: 20, ...C_FEET }), 'snap', 0.5),
  K(0.13, PD({ hy: -0.12, lean: 2, yaw: -14, cYaw: -26, hdP: 0, hdY: -26, ...C_HIP, rL: 0.5, aL: -86, yL: 0.06, eL: 10, ...C_FEET }), 'outCubic'),
  K(0.4, A.C_GUARD, 'inOutSine'),
]);
// a bolt: caught on the open palm, the arm thrown up by it
A.cCatchBolt = clip(0.42, [
  K(0.035, PD({ hy: -0.14, lean: -6, cYaw: 10, hdP: -10, hdY: -8, ...C_HIP, rL: 0.5, aL: -6, yL: 0.12, eL: 10, ...C_FEET, sq: 0.92 }), 'snap', 0.5),
  K(0.15, PD({ hy: -0.18, lean: -12, cYaw: 4, hdP: -14, hdY: -10, ...C_HIP, rL: 0.34, aL: -20, yL: 0.26, eL: 30, ...C_FEET }), 'outCubic'),
  K(0.42, A.C_GUARD, 'inOutSine'),
]);
// a beam: the open palm held out into it, the shoulder behind it, braced long; it splits a hand's length in front of it (procPalmHold
// trembles it). (2026-10-13, the user: "Clyde deflecting a beam doesnt look great": he stood upright with the split's sparks bursting over
// his own body. Now he's down in it: low, leaning into the push, the back leg long, the gun cocked back at his hip, his face turned from the
// glare; the split out in front of his hand, his feet skidding as it drives him back)
A.C_PALM = PD({ hy: -0.27, hz: -0.06, lean: 22, yaw: 14, cYaw: 16, hdP: 14, hdY: -18, ...C_HIP, rR: 0.2, aR: 96, yR: -0.22, rL: 0.6, aL: -2, yL: -0.08, eL: 0, fRx: 0.17, fRz: -0.46, fLx: -0.15, fLz: 0.38, sq: 0.95 });
function procPalmHold(e, out) { copyPose(A.C_PALM, out); out.hz += Math.sin(e.time * 60) * 0.008; out.rL += Math.sin(e.time * 53) * 0.012; out.yL += Math.sin(e.time * 41) * 0.01; return out; }
A.cShakeOut = clip(0.36, [K(0.06, PD({ hy: -0.08, lean: 4, hdP: 6, hdY: -10, ...C_HIP, rL: 0.3, aL: -40, yL: -0.36, eL: 40, ...C_FEET }), 'outCubic'), K(0.14, PD({ hy: -0.08, lean: 4, hdP: 6, hdY: -10, ...C_HIP, rL: 0.32, aL: -52, yL: -0.4, eL: 60, ...C_FEET }), 'inOutSine'), K(0.36, A.C_GUARD)]); A.cShakeOut.travel = true; // the beam's done: the hand shaken out (no contact by design: clip-lint)
// HEAVY: the strain (driven back, then the shove at 0.43 s). The brute: the whole arm, forearm and shoulder, his weight leaning in behind it,
// the left foot forward and the right braced back; then the arm driven out through it and the brute knocked off his feet
A.cArmCheck = clip(0.8, [
  K(0.04, PD({ hy: -0.16, hz: 0.02, lean: 16, yaw: 22, cYaw: 16, hdP: 14, hdY: -12, ...C_HIP, rL: 0.22, aL: -4, yL: -0.04, eL: 80, fRx: 0.18, fRz: -0.3, fLx: -0.18, fLz: 0.32, tR: 30, sq: 0.93 }), 'snap', 0.5),
  K(0.3, PD({ hy: -0.21, hz: -0.06, lean: 22, yaw: 24, cYaw: 18, hdP: 16, hdY: -12, ...C_HIP, rL: 0.2, aL: -4, yL: -0.06, eL: 80, fRx: 0.18, fRz: -0.34, fLx: -0.18, fLz: 0.28, tR: 40, sq: 0.95 }), 'outCubic'),
  K(0.43, PD({ hy: -0.1, hz: 0.18, lean: 12, yaw: -14, roll: 8, cYaw: -22, hdP: 8, hdY: -16, ...C_HIP, rL: 0.58, aL: -92, yL: 0.04, eL: 10, fRx: 0.18, fRz: -0.22, fLx: -0.22, fLz: 0.4, tR: 20, sq: 1.04 }), 'snap', 1),
  K(0.8, A.C_GUARD),
]);
// Kagerō and every other big blow at his middle: the knee raised and turned out across it (Muay Thai's check), the left elbow down on
// top of it, braced on the other leg; then stamped down through it
A.cCheckKnee = clip(0.8, [
  K(0.04, PD({ hy: -0.04, hz: -0.04, lean: -6, yaw: -18, roll: -10, cYaw: 12, hdP: 8, ...C_HIP, rL: 0.2, aL: -10, yL: -0.06, eL: 70, fRx: 0.16, fRz: -0.1, fLx: -0.36, fLz: 0.24, fLy: 0.6, kL: -60, tL: 20, sq: 0.95 }), 'snap', 0.5),
  K(0.3, PD({ hy: -0.08, hz: -0.08, lean: -10, yaw: -20, roll: -10, cYaw: 14, hdP: 10, ...C_HIP, rL: 0.2, aL: -10, yL: -0.08, eL: 70, fRx: 0.17, fRz: -0.12, fLx: -0.36, fLz: 0.22, fLy: 0.54, kL: -60, tL: 20, sq: 0.97 }), 'outCubic'),
  K(0.43, PD({ hy: -0.14, hz: 0.12, lean: 16, yaw: 8, cYaw: -4, hdP: 10, ...C_HIP, rL: 0.4, aL: -40, yL: -0.2, eL: 20, fRx: 0.16, fRz: -0.2, fLx: -0.18, fLz: 0.46, fLy: 0.04, kL: -10, sq: 0.94 }), 'snap', 1),
  K(0.8, A.C_GUARD),
]);
// a big blow from above: the elbow, raised up in front of his face to meet it (the forearm folded back past his ear), then driven down
// through it as his whole weight drops behind it
A.cCheckElbow = clip(0.8, [
  K(0.04, PD({ hy: -0.08, hz: -0.02, lean: -12, yaw: 10, cYaw: 24, hdP: -2, hdY: -18, ...C_HIP, rL: 0.04, aL: -90, yL: 0.3, eL: 170, fRx: 0.17, fRz: -0.2, fLx: -0.16, fLz: 0.22, sq: 0.96 }), 'snap', 0.5),
  K(0.3, PD({ hy: -0.16, hz: -0.06, lean: -8, yaw: 12, cYaw: 24, hdP: 0, hdY: -18, ...C_HIP, rL: 0.04, aL: -90, yL: 0.24, eL: 170, fRx: 0.18, fRz: -0.24, fLx: -0.16, fLz: 0.2, sq: 0.94 }), 'outCubic'),
  K(0.43, PD({ hy: -0.26, hz: 0.1, lean: 26, yaw: -4, cYaw: 4, hdP: 18, hdY: -8, ...C_HIP, rL: 0.16, aL: -30, yL: -0.3, eL: 150, fRx: 0.18, fRz: -0.24, fLx: -0.16, fLz: 0.32, sq: 0.9 }), 'snap', 1),
  K(0.8, A.C_GUARD),
]);
// a big blow at his shins: the sole, toes up, checking it at the shin; then stamped down through it
A.cCheckSole = clip(0.8, [
  K(0.04, PD({ hy: -0.1, hz: -0.06, lean: -16, cYaw: 8, hdP: 14, ...C_HIP, rL: 0.32, aL: -60, yL: -0.2, eL: 20, fRx: 0.16, fRz: -0.12, fLx: -0.12, fLz: 0.44, fLy: 0.22, tL: -40, sq: 0.95 }), 'snap', 0.5),
  K(0.3, PD({ hy: -0.14, hz: -0.1, lean: -18, cYaw: 8, hdP: 14, ...C_HIP, rL: 0.32, aL: -60, yL: -0.2, eL: 20, fRx: 0.17, fRz: -0.14, fLx: -0.12, fLz: 0.4, fLy: 0.2, tL: -40 }), 'outCubic'),
  K(0.43, PD({ hy: -0.18, hz: 0.1, lean: 18, hdP: 16, ...C_HIP, rL: 0.36, aL: -50, yL: -0.3, eL: 20, fRx: 0.16, fRz: -0.2, fLx: -0.14, fLz: 0.5, fLy: 0, sq: 0.92 }), 'snap', 1),
  K(0.8, A.C_GUARD),
]);
// the brute's sweep (2026-10-08, the user: "Clyde seems to be parrying even the brute with his arm... Where's bigger parries? Like using his
// kick to parry"): a push-kick, the sole into the club hip-high, his body thrown back behind it and the arms out; driven back, the leg
// still out; then the hips driven through it at the shove, the brute kicked off his feet, and the foot stamped down (the slam from above
// keeps the whole arm)
A.cKickBig = clip(0.8, [
  K(0.04, PD({ hy: -0.04, hz: -0.08, lean: -26, yaw: 10, cYaw: 6, hdP: 20, hdY: -6, ...C_HIP, rL: 0.44, aL: -104, yL: -0.08, eL: 10, fRx: 0.16, fRz: -0.2, fLx: -0.06, fLz: 0.62, fLy: 0.78, kL: -10, tL: -60, tR: 20, sq: 0.95 }), 'snap', 0.5),
  K(0.3, PD({ hy: -0.1, hz: -0.14, lean: -30, yaw: 10, cYaw: 6, hdP: 22, hdY: -6, ...C_HIP, rL: 0.42, aL: -100, yL: -0.06, eL: 10, fRx: 0.17, fRz: -0.24, fLx: -0.06, fLz: 0.56, fLy: 0.7, kL: -14, tL: -60, tR: 30 }), 'outCubic'),
  K(0.43, PD({ hy: -0.08, hz: 0.1, lean: -12, yaw: 4, cYaw: 0, hdP: 14, hdY: -4, ...C_HIP, rL: 0.46, aL: -112, yL: 0.02, eL: 0, fRx: 0.16, fRz: -0.26, fLx: -0.06, fLz: 0.8, fLy: 0.8, kL: 0, tL: -70, sq: 1.05 }), 'snap', 1),
  K(0.58, PD({ hy: -0.16, hz: 0.14, lean: 16, hdP: 14, ...C_HIP, rL: 0.38, aL: -70, yL: -0.34, eL: 20, fRx: 0.17, fRz: -0.26, fLx: -0.14, fLz: 0.5, fLy: 0, sq: 0.92 }), 'inCubic'),
  K(0.8, A.C_GUARD),
]);
// SENT AWAY ("Varied and heavy", FB-1019, 2026-10-19, the user: "Kick some hits away, punch or elbow the orhers
// down"): a light or medium blow met and sent off in one stroke, no strain. The elbow raised and driven down through it; the fist hammered
// down onto it; the knee snapped up across it; a push-kick, the sole into it waist-high, his body thrown back behind it. On the move or in the
// air they play over his legs' own motion with the left leg brought along (ovLeg, rig.js): the right keeps running or tucked
A.cElbowDn = clip(0.42, [
  K(0.035, PD({ hy: -0.08, lean: -8, yaw: 10, cYaw: 22, hdP: 0, hdY: -16, ...C_HIP, rL: 0.08, aL: -84, yL: 0.22, eL: 165, ...C_FEET, sq: 0.97 }), 'snap', 0.5),
  K(0.14, PD({ hy: -0.2, hz: 0.06, lean: 22, yaw: -4, cYaw: 2, hdP: 16, hdY: -8, ...C_HIP, rL: 0.18, aL: -34, yL: -0.3, eL: 150, ...C_FEET, sq: 0.92 }), 'outCubic'),
  K(0.42, A.C_GUARD, 'inOutSine'),
]);
A.cFist = clip(0.4, [
  K(0.035, PD({ hy: -0.1, lean: -4, yaw: 8, cYaw: 14, hdP: -4, hdY: -12, ...C_HIP, rL: 0.4, aL: -30, yL: 0.2, eL: 50, ...C_FEET }), 'snap', 0.5),
  K(0.13, PD({ hy: -0.22, hz: 0.06, lean: 20, yaw: -6, cYaw: -8, hdP: 18, hdY: -6, ...C_HIP, rL: 0.5, aL: -50, yL: -0.34, eL: 20, ...C_FEET, sq: 0.92 }), 'outCubic'),
  K(0.4, A.C_GUARD, 'inOutSine'),
]);
A.cKneeUp = clip(0.42, [
  K(0.035, PD({ hy: -0.02, hz: -0.04, lean: -8, yaw: -16, roll: -8, cYaw: 12, hdP: 8, ...C_HIP, rL: 0.22, aL: -14, yL: -0.04, eL: 70, fRx: 0.16, fRz: -0.1, fLx: -0.24, fLz: 0.42, fLy: 0.46, kL: -40, tL: 30, sq: 0.96 }), 'snap', 0.5),
  K(0.15, PD({ hy: -0.1, hz: 0.06, lean: 12, yaw: 6, cYaw: -4, hdP: 10, ...C_HIP, rL: 0.36, aL: -40, yL: -0.2, eL: 30, fRx: 0.16, fRz: -0.16, fLx: -0.18, fLz: 0.4, fLy: 0.1, kL: -14, sq: 0.95 }), 'outCubic'),
  K(0.42, A.C_GUARD, 'inOutSine'),
]);
A.cKickOff = clip(0.44, [
  K(0.035, PD({ hy: -0.04, hz: -0.08, lean: -22, yaw: 10, cYaw: 6, hdP: 18, hdY: -6, ...C_HIP, rL: 0.42, aL: -96, yL: -0.1, eL: 10, fRx: 0.16, fRz: -0.2, fLx: -0.06, fLz: 0.6, fLy: 0.6, kL: -8, tL: -60, tR: 20, sq: 0.96 }), 'snap', 0.5),
  K(0.13, PD({ hy: -0.06, hz: 0.04, lean: -14, yaw: 4, cYaw: 0, hdP: 14, hdY: -4, ...C_HIP, rL: 0.44, aL: -100, yL: -0.04, eL: 10, fRx: 0.16, fRz: -0.22, fLx: -0.06, fLz: 0.74, fLy: 0.56, kL: 0, tL: -60, sq: 1.02 }), 'outCubic'),
  K(0.26, PD({ hy: -0.14, hz: 0.1, lean: 12, hdP: 12, ...C_HIP, rL: 0.36, aL: -60, yL: -0.3, eL: 20, fRx: 0.17, fRz: -0.24, fLx: -0.14, fLz: 0.44, fLy: 0, sq: 0.93 }), 'inCubic'),
  K(0.44, A.C_GUARD, 'inOutSine'),
]);
for (const c of [A.cElbowDn, A.cFist, A.cKneeUp, A.cKickOff, A.cKickAway]) c.ovLeg = true; // (cKickAway's leg was dropped on the move: the overlay held only his arms)
A.cKickBig.push = 5; A.cArmCheck.push = 4; A.cCheckKnee.push = 7; A.cCheckElbow.push = 6; A.cCheckSole.push = 7; // (how far each drives him back: the brute's least, he's leaning into it)

// ── From the films (FB-1035, 2026-10-24, the user: "Go on Clyde", all three; his only parries since HQ's FB-1043, 2026-10-25; the pitch and the
// frames: docs/PITCH_clyde_parries_2026-10-22.md, dev/refs/combat-gods/keys/*_every-frame.jpg). Three shapes, one per blow class, each as
// data: how the body behaves at the stop, through the hold and in the after-pose, the push, how long the sparks drift. The limb is still
// picked as B picks it (by the blow and his motion); the shape wraps the clip that pick returns, so the one parry path stays one (rule 1).
//   the Trap (light and medium, planted, an arm; R 1:21): the defender is the still one: the pelvis, the chest, the head and the roll pinned
//     to the guard's while the hand still crosses to full reach, and the after-pose held 190 ms (the films' 4 to 6 frames) instead of 40
//   the Sink (heavy, an ordinary enemy; R 4:36): the check held a level lower on the spot: the hips drop 16 cm, the feet never move
//     (push 0: no 50 to 63 cm skid), then the shove as today; to the knee (38 cm) only against a boss's heaviest blow (HQ, 2026-10-24)
//   the Catch (a boss's heavy; R 4:44): the weapon caught between the open left hand and the gun's barrel in front of his face and held
//     while the sparks drift and the boss's weapon stays dead still (enemies.js, caught); the hold ends the instant he presses anything (rule 6)
const FILM = {
  trap: { stopT: 0.03, thruT: 0.075, afterT: 0.26, dur: 0.36, cYaw: 6, hy: -0.1, hand: 0.2, after: { yL: [-0.24, -0.12], aL: [-80, 60], rL: [0.44, 0.52], eL: [10, 40] } }, // (after: the hand's band through the sweep and the hold: chest height, turned out to the attacker, never a wave at the head: HQ, 2026-10-24; hand: the fingers together once the chop has met, not the flat hand's spread)
  sink: { stopT: 0.04, holdT: 0.3, drop: [0.16, 0.38], sparks: 0.3, push: 0 },
  catch: { stopT: 0.04, holdT: 0.58, shoveT: 0.62, dur: 0.9, drop: [0.02, 0.3], sparks: 0.58, push: 0 },
};
const still = (p, k) => { const q = copyPose(p); q.yaw = A.C_GUARD.yaw; q.cYaw = A.C_GUARD.cYaw + clamp(p.cYaw - A.C_GUARD.cYaw, -d2r(k.cYaw), d2r(k.cYaw)); q.roll = 0; q.hdY = 0; q.hy = Math.max(p.hy, k.hy); return q; };
const sunk = (p, d) => { const q = copyPose(p); q.hy = p.hy - d; q.hz = 0; q.sq = Math.min(p.sq ?? 1, 0.95); return q; };
// the guard after a hold, with the feet where the shove left them: with no push there is no skid to hide a foot sliding home (the feet
// check: 48 to 63 cm of slide on today's checks reads as travel only while he is driven back); the next move places them again
const settle = (prev) => { const q = copyPose(A.C_GUARD); for (const k of ['fRx', 'fRz', 'fLx', 'fLz', 'fRa', 'fLa', 'tR', 'tL']) q[k] = prev[k]; q.fRy = q.fLy = 0; return q; };
const trapAfter = (p, k) => { const q = still(p, k), a = k.after; q.yL = clamp(p.yL, a.yL[0], a.yL[1]); q.aL = clamp(p.aL, d2r(a.aL[0]), d2r(a.aL[1])); q.rL = clamp(p.rL, a.rL[0], a.rL[1]); q.eL = clamp(p.eL, d2r(a.eL[0]), d2r(a.eL[1])); return q; };
const filmTrap = (src) => { const k = FILM.trap, H = src.keys[0].p, T = trapAfter(src.keys[src.keys.length - 2].p, k), c = clip(k.dur, [K(k.stopT, still(H, k), 'snap', 0.5), K(k.thruT, T, 'outCubic'), K(k.afterT, T, 'inOutSine'), K(k.dur, A.C_GUARD, 'inOutSine', 0.4)]); c.handAfter = k.hand; return c; };
const filmSink = (src, level) => { const k = FILM.sink, S = src.keys[0].p, rest = src.keys.slice(2, -1), last = src.keys[src.keys.length - 1], c = clip(src.dur, [K(k.stopT, S, 'snap', 0.5), K(k.holdT, sunk(S, k.drop[level]), 'outCubic'), ...rest, K(last.t, settle(rest[rest.length - 1].p), last.e, last.chain)]); c.push = k.push; c.sparks = k.sparks; return c; };
// the Catch: the left palm and the gun's barrel crossed in front of the face, the body low and still (the sketch of the pitch); the shove
// is the palm driven forward and the gun back to the hip
A.C_CATCH = PD({ ...C_FEET, hy: -0.16, hz: -0.02, lean: -6, yaw: 6, cYaw: 10, hdP: 10, hdY: -14, rR: 0.36, aR: 2, yR: 0.18, bY: -62, bP: 48, bR: 90, grip: 0, rL: 0.4, aL: -12, yL: 0.3, eL: 30, fRz: -0.22, fLz: 0.3, sq: 0.95 }); // (the palm 2 cm off the barrel's line, the crossing at the face, 35 cm in front: the catch-pose numbers of 2026-10-24)
A.C_CATCH_SHOVE = PD({ ...C_HIP, fRx: 0.16, fRz: -0.26, fLx: -0.16, fLz: 0.42, hy: -0.12, hz: 0.16, lean: 14, yaw: -6, cYaw: -8, hdP: 6, hdY: -6, rL: 0.6, aL: 0, yL: 0, eL: 10, sq: 1.02 });
const filmCatch = (level) => { const k = FILM.catch, c = clip(k.dur, [K(k.stopT, A.C_CATCH, 'snap', 0.5), K(k.holdT, sunk(A.C_CATCH, k.drop[level]), 'outCubic'), K(k.shoveT, A.C_CATCH_SHOVE, 'snap', 1), K(k.dur, settle(A.C_CATCH_SHOVE))]); c.push = k.push; c.sparks = k.sparks; c.shoveT = k.shoveT; c.strainDur = k.dur - 0.12; return c; };
[A.fChopOut, A.fChopIn, A.fChopDown, A.fChopUp] = A.cChops.map(filmTrap); [A.fBarHigh, A.fBarMid, A.fBarLow] = A.cBars.map(filmTrap);
A.fCheckKnee = filmSink(A.cCheckKnee, 0); A.fCheckElbow = filmSink(A.cCheckElbow, 0); A.fCheckSole = filmSink(A.cCheckSole, 0); A.fArmCheck = filmSink(A.cArmCheck, 0); A.fKickBig = filmSink(A.cKickBig, 0);
A.fCheckKnee2 = filmSink(A.cCheckKnee, 1); A.fCheckElbow2 = filmSink(A.cCheckElbow, 1); A.fCheckSole2 = filmSink(A.cCheckSole, 1); A.fArmCheck2 = filmSink(A.cArmCheck, 1); A.fKickBig2 = filmSink(A.cKickBig, 1);
A.fCatch = filmCatch(0); A.fCatch2 = filmCatch(1);
const FILM_OF = new Map([[A.cChopOut, A.fChopOut], [A.cChopIn, A.fChopIn], [A.cChopDown, A.fChopDown], [A.cChopUp, A.fChopUp], [A.cBarHigh, A.fBarHigh], [A.cBarMid, A.fBarMid], [A.cBarLow, A.fBarLow]]); // (the arm blocks; the elbow and the fist driven down are blows and keep their drop; the legs are B's overlays)
const FILM_SINK = new Map([[A.cCheckKnee, [A.fCheckKnee, A.fCheckKnee2]], [A.cCheckElbow, [A.fCheckElbow, A.fCheckElbow2]], [A.cCheckSole, [A.fCheckSole, A.fCheckSole2]], [A.cArmCheck, [A.fArmCheck, A.fArmCheck2]], [A.cKickBig, [A.fKickBig, A.fKickBig2]]]);
const PRESSES = ['attack', 'jump', 'parry', 'dash', 'slide', 'release', 'grapple', 'ability', 'melee']; // (what ends a hold: a press, never the stick he may already be holding)
// which limb, and where on him it meets the blow (the effects and the afterimages follow it): [a joint, the joint it trails from]
const LIMB_R = { elL: 0.065, haL: 0.055, knL: 0.09, ftL: 0.065 }; // each bone's half-thickness, by the joint it ends at (the outline's)
const LIMB_PIVOT = { kneeUp: 'hpL', kickOff: 'hpL', elbowDn: 'shL', fist: 'shL', bigkick: 'hpL', knee: 'hpL', sole: 'hpL', kick: 'hpL', stamp: 'hpL', elbow: 'shL', catch: 'shL' }; // what each limb swings from (the stroke's centre)
const LIMB_CHAIN = { kneeUp: ['hpL', 'knL', 'ftL'], kickOff: ['hpL', 'knL', 'ftL'], elbowDn: ['shL', 'elL', 'haL'], fist: ['shL', 'elL', 'haL'], bigkick: ['hpL', 'knL', 'ftL'], arm: ['shL', 'elL', 'haL'], bar: ['elL', 'haL'], elbow: ['shL', 'elL', 'haL'], knee: ['hpL', 'knL', 'ftL'], sole: ['knL', 'ftL'], kick: ['hpL', 'knL', 'ftL'], stamp: ['knL', 'ftL'], palm: ['elL', 'haL'], bolt: ['shL', 'elL', 'haL'], slap: ['elL', 'haL'], chop: ['elL', 'haL'], flick: ['elL', 'haL'], catch: ['shL', 'elL', 'haL'] }; // what's lit
const C_LIMB = { kneeUp: ['knL', 'hpL'], kickOff: ['ftL', 'knL'], elbowDn: ['elL', 'haL'], fist: ['haL', 'elL'], bigkick: ['ftL', 'knL'], chop: ['haL', 'elL'], flick: ['haL', 'elL'], bar: ['haL', 'elL'], slap: ['haL', 'elL'], palm: ['haL', 'elL'], bolt: ['haL', 'elL'], arm: ['elL', 'shL'], elbow: ['elL', 'haL'], knee: ['knL', 'hpL'], sole: ['ftL', 'knL'], kick: ['ftL', 'knL'], stamp: ['ftL', 'knL'], catch: ['haL', 'elL'] };
// What his parries do beyond the clip (the hooks below): the limb picked by the blow, and his own layer on the shared parry (Deflect.fx
// still plays the signature: the freeze, the lights out, the welding sparks, the ring; none of a blade's: no shing, no scrape, no sparks
// along a blade, no cut through a fireball). Each limb: the afterimages of it going through (a pale trail of the limb, ~0.1 s), a crack of
// light where it met, its own sound (audio.js: pChop ... pPalm).
const Limbs = {
  set(P, limb, s) { P.stompAt = limb === 'stamp' ? P.time + STOMP_T : 0; P.limbF = 0; P.limbA = null; P.limb = limb; P.limbT = P.limbT0 = limb === 'chop' || limb === 'flick' ? 0.18 : ['arm', 'knee', 'elbow', 'sole', 'bigkick', 'catch'].includes(limb) ? 0.6 : ['elbowDn', 'fist', 'kneeUp', 'kickOff'].includes(limb) ? 0.36 : 0.3; P.limbN = (P.limbN || 0) + 1; P.limbSrc = s && s.src && s.src.alive ? s.src : null; P.limbPrev = null; },
  // a light or medium blow (or a shell, a bolt, a wave): the body's parryClip hook (pickFrom is Vee's; his quick run cycles in varied)
  clip(P, cls, dy, pickFrom, s) {
    const planted = P.onGround && P.state === 'free' && Math.hypot(P.vx, P.vz) < 3, quick = P.time - (P.limbAt ?? -9) < 0.6; P.limbAt = P.time;
    if (cls === 'shell') { this.set(P, 'slap', s); return A.cSlapAway; }
    if (cls === 'bolt') { this.set(P, 'bolt', s); return A.cCatchBolt; }
    if (cls === 'wave') { this.set(P, 'stamp', s); return planted ? A.cStamp : A.cChopDown; }
    const c = this.varied(P, cls, dy, quick, s); return FILM_OF.get(c) || c; // the films' (FB-1035, the only way since FB-1043): Varied's pick, the Trap's still body on the arm blocks
  },
  // Varied's pick (FB-1019; the films' shapes wrap it since FB-1043): the limb by the blow and by how he's moving, so it reads as a fighter's choice, never dice.
  // In the air or on the move, the legs: knees and kicks (his hands are busy carrying him); planted, the hand, the elbow and the fist; at
  // his shins, the foot. A quick run of them goes round hand, elbow, knee, kick (the flurry, every limb in turn). Medium blows are sent away:
  // kicked off, elbowed or punched down. (A heavy one in the air or running, which today barred on the forearm, is kicked off.)
  varied(P, cls, dy, quick, s) {
    const air = !P.onGround, moving = !air && Math.hypot(P.vx, P.vz) > 3, legs = air || moving, low = dy < -0.3, high = dy > 0.25;
    const go = (limb, c) => { this.set(P, limb, s); return c; };
    const chop = () => go('chop', high ? A.cChopDown : low ? A.cChopUp : A.cChops[(P.limbN || 0) % 2]);
    if (cls === 'light' && quick) { P.limbRun = (P.limbRun || 0) + 1; const r = P.limbRun % 4; return r === 0 ? go('chop', A.cChops[(P.limbRun >> 2) % 4]) : r === 1 ? go('elbowDn', A.cElbowDn) : r === 2 ? go('kneeUp', A.cKneeUp) : go('kickOff', A.cKickOff); }
    P.limbRun = 0;
    if (low) return go('kick', A.cKickAway); // at his shins: kicked away, planted or not
    const boss = !!s && isBoss(s.src);
    if (boss && cls !== 'light' && !legs) return high ? go('elbow', A.cCheckElbow) : go('knee', A.cCheckKnee);
    if (cls === 'light') return legs ? (high ? go('kickOff', A.cKickOff) : go('kneeUp', A.cKneeUp)) : high ? go('elbowDn', A.cElbowDn) : chop();
    if (legs) return high ? go('kneeUp', A.cKneeUp) : go('kickOff', A.cKickOff); // medium and heavy in the air or running: the legs send it off
    if (high) return go('elbowDn', A.cElbowDn); // medium, planted: elbowed down from above; at his middle punched down or barred, in turn
    return (P.limbN || 0) & 1 ? go('bar', dy < -0.15 ? A.cBarLow : A.cBarMid) : go('fist', A.cFist);
  },
  // a heavy one, planted: the strain. The brute's (anything his size) meets the whole arm; from above, the elbow; at his shins, the sole;
  // the rest (Kagerō's, a ronin's cleave) the knee
  heavy(P, dy, s) {
    const cfg = s && s.src && s.src.cfg, big = !!cfg && cfg.build === 'brute', boss = !!s && isBoss(s.src), elite = !!(s && s.src && s.src.elite); let c;
    if (big) { if (dy > 0.3) { this.set(P, 'arm', s); c = A.cArmCheck; } else { this.set(P, 'bigkick', s); c = A.cKickBig; } } // (the slam from above: the arm; the sweep: the kick)
    else if (dy > 0.3) { this.set(P, 'elbow', s); c = A.cCheckElbow; }
    else if (dy < -0.35) { this.set(P, 'sole', s); c = A.cCheckSole; }
    else { this.set(P, 'knee', s); c = A.cCheckKnee; }
    { // the films' (FB-1035): a boss's heavy is the Catch, the rest the Sink; to the knee only against a boss's heaviest (HQ, 2026-10-24)
      const level = (boss || elite) && (s.dmg || 0) >= 24 ? 1 : 0; // (the heaviest: a boss's or an arcade elite's blow of 24 and more: the ronin's cleave, the brute's slam)
      if (boss && !big) { this.set(P, 'catch', s); s.caught = true; c = level ? A.fCatch2 : A.fCatch; } else c = FILM_SINK.get(c)[level]; // (a bladed boss is caught; the brute, boss or not, keeps the arm and the kick: nothing to catch a club with)
    }
    return c;
  },
  flick(P, side) { this.set(P, 'flick', null); return A.cFlicks[side]; },
  // his layer on Deflect.fx (same frame as the parry; the clip hasn't moved him yet, so it all lands at the blow, where the limb snaps to)
  deflect(P, s, cls, o) {
    const { x, y, z, ix, iz, pan } = o, limb = cls === 'beam' ? 'palm' : cls === 'bullet' ? 'flick' : P.limb || 'chop', L = Limbs;
    if (cls === 'beam') { P.limb = 'palm'; if (o.first) Sound.say('pPalm', { pan }); return; }
    const sx = -iz, sz = ix; // across the blow: where a chop or a slap sends it
    // "Varied and heavy" (FB-1019): his impact leads the sound, one per limb, the weight inside it (audio.js pBrute); the ring stays under
    const brute = !['flick', 'slap', 'bolt', 'stamp'].includes(limb), say = (n, q) => { if (!brute) Sound.say(n, q); };
    // the weight, under whichever limb took it (the user, 2026-10-16: "Clyde's parry sfx and fx aren't varied like Vee's. Can't tell the
    // difference between different kinds of parries"): Vee's weights differ most by how dark they go, and his lights stay on (2026-10-08),
    // so the ground and his body answer instead. A light one stays a crisp crack; a medium one skids his feet and knocks through him; a
    // heavy one drives the ground out from under him: a ring, chips, dust shoved back, a deep drop in the sound
    const wk = cls === 'heavy' ? 1 : cls === 'medium' ? 0.5 : 0;
    if (wk > 0 && (limb === 'chop' || limb === 'bar' || ['arm', 'knee', 'elbow', 'sole', 'bigkick', 'elbowDn', 'fist', 'kneeUp', 'kickOff'].includes(limb))) {
      const gy = P.y + 0.03;
      for (const f of [P.J.ftL, P.J.ftR]) FX.dust(f.x, gy, f.z, wk > 0.7 ? 9 : 5, { dir: [ix, iz], speed: 2 + 4 * wk, size: [0.2, 0.45 + 0.3 * wk], color: '#8a7a84' });
      FX.ring(P.x, gy, P.z, 0.2, 1.4 + 2.8 * wk, { color: wk > 0.7 ? '#fff2dc' : '#ffd9a0', life: 0.22 + 0.2 * wk, thick: 0.05 + 0.06 * wk, ground: true });
      FX.keyLight(x, y, z, 0.9 + 1.1 * wk, '#ffc890');
      if (wk > 0.7) { FX.chips(P.x, gy, P.z, { dir: [0, 1, 0], n: 12, speed: [3, 8], spread: 0.9 }); FX.ring(x, y, z, 0.1, 1.6, { color: '#ffffff', life: 0.14, thick: 0.08 }); Cam.addTrauma(0.18); }
      say('pMass', { pan, k: wk });
    }
    if (brute) Sound.say('pBrute', { pan, limb, k: wk, n: P.limbN || 0, at: cls === 'heavy' ? 0.05 : 0 }); // (a heavy's ring lands 50 ms on, after the hush: parryHeavy)
    if (limb === 'chop' || limb === 'flick') { // a crack of light where the edge of the hand met it, a short spray off along the chop
      const k = limb === 'flick' ? 0.6 : 1, sd = (P.limbN & 1) ? 1 : -1;
      FX.star(x, y, z, 0.25 * k, { color: '#ffffff', life: 0.06 }); FX.impactLines(x, y, z, { n: 5, len: [0.25 * k, 0.6 * k], dir: [sx * sd, 0.2, sz * sd], spread: 0.6, life: 0.08, r0: 0.08, width: 0.018 });
      FX.burst(x, y, z, 8, { dir: [sx * sd - ix * 0.4, 0.3, sz * sd - iz * 0.4], spread: 0.5, speed: [6, 14], colors: ['#ffffff', '#ffe2b0'], life: [0.05, 0.14], width: [0.01, 0.02] });
      say(limb === 'flick' ? 'pFlick' : 'pChop', { pan, n: P.limbRun || 0 });
    } else if (limb === 'bar') { // the forearm: a hard knock and the blade thrown off to his left
      FX.star(x, y, z, 0.35, { color: '#ffffff', life: 0.08 }); FX.impactLines(x, y, z, { n: 8, len: [0.4, 1], dir: [sx, 0.1, sz], spread: 0.9, life: 0.1, r0: 0.12 });
      say('pForearm', { pan });
    } else if (limb === 'elbowDn' || limb === 'fist') { // sent down: the blade driven into the roof under him, a crack of light and lines down after it
      FX.star(x, y, z, 0.42, { color: '#ffffff', life: 0.08 }); FX.impactLines(x, y, z, { n: 9, len: [0.4, 1.1], dir: [-ix * 0.3, -1, -iz * 0.3], spread: 0.7, life: 0.1, r0: 0.12 });
      FX.chips(x - ix * 0.5, P.y + 0.05, z - iz * 0.5, { dir: [0, 1, 0], n: 6, speed: [2, 5] }); Cam.kickDir(0, -1, 0, 0.6);
    } else if (limb === 'kneeUp' || limb === 'kickOff') { // sent back: thrown off the way it came, lines out along it
      FX.star(x, y, z, 0.45, { color: '#ffffff', life: 0.08 }); FX.impactLines(x, y, z, { n: 9, len: [0.5, 1.3], dir: [-ix, 0.15, -iz], spread: 0.6, life: 0.1, r0: 0.14 });
      FX.burst(x, y, z, 10, { dir: [-ix, 0.2, -iz], spread: 0.4, speed: [6, 14], colors: ['#ffffff', '#ffe2b0'], life: [0.05, 0.14], width: [0.01, 0.02] }); Cam.kickDir(-ix, 0.1, -iz, 0.7);
    } else if (limb === 'stamp') { // the wave kicked: the sole through it, the roof's stone thrown back the way it came, a crack split ahead of him
      for (let i = 0; i < 18; i++) FX.shard(x - ix * 0.3, P.y + 0.2, z - iz * 0.3, -ix * crand(4, 9) + crand(-2, 2), crand(2, 6), -iz * crand(4, 9) + crand(-2, 2), { size: crand(0.05, 0.12), color: '#3a3042', life: 0.9 });
      FX.chips(x, P.y + 0.1, z, { dir: [-ix, 0.6, -iz], n: 14, speed: [4, 10] }); FX.dust(x, P.y, z, 12, { dir: [-ix, -iz], speed: 5 });
      FX.impactLines(x, P.y + 0.4, z, { n: 10, len: [0.6, 1.6], dir: [-ix, 0.15, -iz], spread: 0.8, life: 0.12, r0: 0.15 }); FX.star(x, P.y + 0.45, z, 0.6, { color: '#ffffff', life: 0.08 });
      Cam.kickDir(-ix, 0.2, -iz, 1.2); Cam.addTrauma(0.3); Sound.say('pKick', { pan });
    } else if (limb === 'kick') { // the sole: grit and chips off the roof where his foot swept or came down
      FX.chips(x, P.y + 0.05, z, { dir: [-ix, 0.5, -iz], n: 8, speed: [3, 7] }); FX.dust(x, P.y, z, 6, { speed: 2.5 });
      FX.impactLines(x, P.y + 0.3, z, { n: 6, len: [0.3, 0.8], life: 0.1, r0: 0.1, flat: true });
      say(limb === 'stamp' ? 'pStamp' : 'pKick', { pan });
    } else if (limb === 'slap') { // a shell slapped off sideways: it bursts out there, not on him
      const bx = x + sx * 2.4 - ix * 0.6, bz = z + sz * 2.4 - iz * 0.6;
      FX.star(x, y, z, 0.8, { color: '#ffffff', life: 0.08 }); FX.slashLine(x, y, z, bx, y + 0.3, bz, { color: '#ffd9a8', width: 0.03, life: 0.12 });
      FX.burst(bx, y + 0.3, bz, 24, { speed: [3, 10], colors: ['#ffe28a', '#ff7a2a', '#ffffff'], life: [0.15, 0.5] }); FX.keyLight(bx, y + 0.3, bz, 1.2, '#ffb070');
      Sound.say('pSlap', { pan });
    } else if (limb === 'bolt') { // the palm caught it: down his arm, through him, into the roof
      const J = P.J; P.bolt(s.fx, s.fy, s.fz, x, y, z, { color: '#ffffff', width: 0.07, life: 0.22, jag: 0.8, n: 7 });
      for (const [a, b] of [[J.haL, J.elL], [J.elL, J.shL], [J.shL, J.hip], [J.hip, J.ftL], [J.hip, J.ftR]]) P.bolt(a.x, a.y, a.z, b.x, b.y, b.z, { color: '#bfe9ff', width: 0.035, life: 0.3, jag: 0.12, n: 3 });
      Sound.say('pPalm', { pan });
    } else { // heavy: the knee, the elbow, the sole, the arm. A ring off the limb and the body's weight in the sound; the shove comes at 0.43 s (strain)
      FX.star(x, y, z, 0.5, { color: '#ffffff', life: 0.1 }); FX.impactLines(x, y, z, { n: 10, len: [0.6, 1.6], life: 0.12, r0: 0.25 });
      say({ arm: 'pArm', elbow: 'pElbow', knee: 'pKnee', sole: 'pKick', bigkick: 'pArm' }[limb] || 'pKnee', { pan });
    }
  },
  // the stomp after the wave's kick (STOMP_T): the heel into the roof, cracks out from it, a ring along the roof, dust, the thump
  stomp(P) {
    const f = P.J.ftL, y = P.y;
    P.groundCracks(f.x, y, f.z, 7, 2.2, { color: COL.gold, width: 0.045 }); FX.ring(f.x, y + 0.03, f.z, 0.2, 3, { color: '#ffd9a0', life: 0.35, thick: 0.07, ground: true });
    FX.dust(f.x, y, f.z, 16, { speed: 6, size: [0.3, 0.8] }); FX.chips(f.x, y, f.z, { dir: [0, 1, 0], n: 10, speed: [3, 8] }); FX.keyLight(f.x, y + 0.3, f.z, 0.9, '#ffb070');
    Cam.kickDir(0, -1, 0, 1.2); Cam.addTrauma(0.32); P.squash(0.9); Sound.say('pStamp', { pan: 0 });
  },
  // the strain (player.js stateStrain): the feet skid as ever; no sparks along a blade. At 0.43 s the shove: through the limb, and the
  // brute (the arm's) knocked off his feet
  strain(P, t, dt) {
    const j = P.J[(C_LIMB[P.limb] || C_LIMB.knee)[0]], c = P.anim.clip, sT = P.shoveT || 0.43;
    if (t < ((c && c.sparks) || 0.3) && chance(dt * 40)) FX.spark(j.x, j.y, j.z, rand(-3, 3), rand(0, 3), rand(-3, 3), { color: pick(['#ffffff', '#ffe2b0']), life: 0.12 }); // (the Catch: through the whole hold, the films' drifting sparks)
    // "C, from the films" (FB-1035, rule 6): the hold ends the instant he presses anything: the shove plays now and he is free for it
    const early = !P.shoved && t >= 0.12 && t < sT && PRESSES.some((a) => Input.peek(a, 0.06));
    if ((t >= sT || early) && !P.shoved) {
      P.shoved = true; const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
      if (early) { P.state = 'free'; P.stateT = 0; if (c && P.anim.clip === c) P.anim.clipT = Math.max(P.anim.clipT, sT - 0.001); }
      FX.burst(j.x, j.y, j.z, 14, { dir: [fx, 0.2, fz], spread: 0.9, speed: [4, 10], colors: ['#ffffff', COL.gold], life: [0.08, 0.24] });
      FX.ring(j.x, j.y, j.z, 0.05, 0.8, { color: '#ffffff', life: 0.18, thick: 0.08 }); FX.impactLines(j.x, j.y, j.z, { n: 7, len: [0.4, 1], dir: [fx, 0.1, fz], spread: 0.8, life: 0.1, r0: 0.1 });
      if (P.limb === 'knee' || P.limb === 'sole' || P.limb === 'elbow' || P.limb === 'bigkick') { FX.dust(P.x, P.y, P.z, 8, { speed: 3 }); P.groundCracks(P.J.ftL.x, P.y, P.J.ftL.z, 3, 0.9, { color: COL.gold, width: 0.03 }); } // stamped down
      const e = P.limbSrc; if ((P.limb === 'arm' || P.limb === 'bigkick' || P.limb === 'catch') && e && e.alive && !e.remote) { e.vx += fx * 6; e.vz += fz * 6; e.shake && e.shake(0.18, 0.12, false); } // the brute rocked off his feet
      Cam.kickDir(fx, 0, fz, 1.1); Sound.say('pShove', { limb: P.limb });
    }
  },
  // every frame (postUpdate) while the limb goes through (FB-418, 2026-10-07: "at least 10 times more obious ... still can't tell that he's
  // parrying with his limbs"; from the play camera he's a black shape with his back to you and the flare sat on his hand): the limb itself
  // white-hot joint to joint, the brightest thing on the screen, cooling to amber; its afterimages; and a smear along the path its end
  // takes (the chop's arc, the kick's sweep)
  frame(P, dt) {
    if (P.limb === 'stamp' && P.stompAt && P.time >= P.stompAt) { P.stompAt = 0; this.stomp(P); }
    if (!(P.limbT > 0)) return; P.limbT -= dt; const c = C_LIMB[P.limb]; if (!c || !P.J) return;
    const J = P.J, k = clamp01(P.limbT / P.limbT0), hot = k > 0.55 ? '#fff6e8' : k > 0.3 ? '#ffd9a0' : '#ff9a4a';
    // each point drawn 0.3 m BEHIND the limb along the camera's line of sight: the same place on the screen, so the limb is a black shape
    // against its own light, backlit (drawn toward the camera instead, the bloom made it a white cloud that hid the arm, 2026-10-07)
    const C = R.camera.position, v = (j) => { const dx = C.x - j.x, dy = C.y - j.y, dz = C.z - j.z, L = Math.hypot(dx, dy, dz) || 1, m = -0.3 / L; return [j.x + dx * m, j.y + dy * m, j.z + dz * m]; };
    const line = (p, q, o) => FX.slashLine(p[0], p[1], p[2], q[0], q[1], q[2], o);
    const chain = (LIMB_CHAIN[P.limb] || [c[1], c[0]]).map((n) => v(J[n]));
    for (let i = 0; i < chain.length - 1; i++) line(chain[i], chain[i + 1], { color: hot, width: 0.012 + 0.01 * k, life: 0.03 }); // the limb's core, behind it (thin: a thick one bloomed into a white cloud over him, FB-439)
    // its glowing outline, as Vee's blade glows (FB-439, 2026-10-07: "it gets too dark on parry ... unlike Vee's sword his arm doesnt have a
    // glowing outline"): his body takes the lights out with the world, so the limb's edges are drawn as light, both sides of each bone at
    // its thickness, square to the camera's line, 0.15 m toward it (on its own edge, his own surface hid half); held through the strain
    const names = LIMB_CHAIN[P.limb] || [c[1], c[0]], glow = P.state === 'strain' ? 1 : Math.max(k, 0.35), col = glow > 0.6 ? '#eef6ff' : '#bcd8ff';
    for (let i = 0; i < names.length - 1; i++) {
      const A0 = J[names[i]], B0 = J[names[i + 1]], r = LIMB_R[names[i + 1]] || 0.055, sx = B0.x - A0.x, sy = B0.y - A0.y, sz = B0.z - A0.z;
      const mx = (A0.x + B0.x) / 2 - C.x, my = (A0.y + B0.y) / 2 - C.y, mz = (A0.z + B0.z) / 2 - C.z, ml = Math.hypot(mx, my, mz) || 1;
      let px = sy * mz - sz * my, py = sz * mx - sx * mz, pz = sx * my - sy * mx; const pl = Math.hypot(px, py, pz) || 1; px *= r / pl; py *= r / pl; pz *= r / pl;
      const tc = (j, sg) => { const x = j.x + px * sg, y = j.y + py * sg, z = j.z + pz * sg, dx = C.x - x, dy = C.y - y, dz = C.z - z, L = Math.hypot(dx, dy, dz) || 1, m = 0.15 / L; return [x + dx * m, y + dy * m, z + dz * m]; };
      for (const sg of [1, -1]) line(tc(A0, sg), tc(B0, sg), { color: col, width: 0.016 + 0.01 * glow, life: 0.03 });
    }
    const a = v(J[c[0]]), b = v(J[c[1]]); line(b, a, { color: '#7fa8e0', width: 0.012 + 0.012 * k, life: 0.12 }); // its afterimage
    const q = P.limbPrev; if (q) line(q, a, { color: '#c8a070', width: 0.03 * k + 0.012, life: 0.2 }); // the smear of its path
    P.limbPrev = a;
    // the stroke: once the hitstop lets it go, where its end was; five frames on, an arc from there to here round the joint it swings from
    // (a crescent, as Vee's cuts draw, tinted his cold rim colour)
    if (Time.hitstop > 1e-6) return; P.limbF = (P.limbF || 0) + 1;
    if (P.limbF === 1) P.limbA = a;
    else if (P.limbF === 6 && P.limbA) {
      const piv = v(J[LIMB_PIVOT[P.limb] || 'shL']), a0 = P.limbA, d0 = [a0[0] - piv[0], a0[1] - piv[1], a0[2] - piv[2]], d1 = [a[0] - piv[0], a[1] - piv[1], a[2] - piv[2]];
      const r0 = Math.hypot(...d0), r1 = Math.hypot(...d1); if (r0 < 0.15 || r1 < 0.15) return;
      const u = d0.map((x) => x / r0), w = d1.map((x) => x / r1), dot = clamp(u[0] * w[0] + u[1] * w[1] + u[2] * w[2], -1, 1), ang = Math.acos(dot); if (ang < 0.35) return; // (it barely moved: no stroke)
      const pv = [w[0] - u[0] * dot, w[1] - u[1] * dot, w[2] - u[2] * dot], pl = Math.hypot(...pv) || 1;
      FX.crescent(piv, u, pv.map((x) => x / pl), (r0 + r1) / 2, ang, { w: 0.3, sweep: 0.05, tint: '#d8ecff' });
    }
  },
  // the beam held off on his palm (Deflect.frame): it splits there; when it's gone, the hand shaken out
  beamAt(P) { // (every frame of the hold, Deflect.frame: the split a hand's length out, and his feet skidding back under the push)
    const J = P.J, f = [Math.sin(P.yaw), Math.cos(P.yaw)];
    if (P.onGround && chance(0.5)) { const ft = chance(0.5) ? J.ftL : J.ftR; FX.dust(ft.x, P.y + 0.03, ft.z, 1, { dir: [-f[0], -f[1]], speed: 2.5, size: [0.12, 0.3] }); if (chance(0.3)) FX.spark(ft.x, P.y + 0.04, ft.z, -f[0] * crand(2, 5), crand(0.5, 1.5), -f[1] * crand(2, 5), { color: '#ffd9a0', life: 0.2 }); }
    return [J.haL.x + f[0] * 0.42, J.haL.y + 0.02, J.haL.z + f[1] * 0.42];
  },
  beamEnd(P) { P.anim.playOverlay(A.cShakeOut); FX.star(P.J.haL.x, P.J.haL.y, P.J.haL.z, 0.5, { color: '#fff', life: 0.16 }); },
  // the Wall's end: no chiburi (a sword's), the pump racked
  flowEnd(P) { if (P.gun && Gun.LONG_HANDS.has(Gun.held(P.gun))) { P.gun.rackAt = P.time; Sound.say('shotgunPump'); } },
};
// the Counters' bodies: the Spree's dash (low, the guns trailing), its spin (both guns straight out to his sides) and the stance held
// after it (one gun forward, one back); the charge, braced (the twin guns crossed, or the Sun Gun at the hip)
A.C_DASH = PD({ hy: -0.22, hz: 0.1, lean: 28, hdP: 10, rR: 0.5, aR: 150, yR: -0.25, bY: 170, bP: -10, bR: 90, rL: 0.5, aL: -150, yL: -0.25, lY: -170, lP: -10, grip: 0, fRx: 0.14, fRz: 0.5, fLx: -0.14, fLz: -0.45, fLy: 0.1 });
A.C_SPIN = PD({ hy: -0.12, lean: 2, hdP: 0, rR: 0.7, aR: 90, yR: -0.06, bY: 90, bP: 0, bR: 90, rL: 0.7, aL: -90, yL: -0.06, lY: -90, lP: 0, grip: 0, fRx: 0.24, fRz: 0.04, fLx: -0.24, fLz: -0.04 });
A.C_KATA = PD({ hy: -0.18, lean: 10, yaw: -20, cYaw: -10, hdP: 6, rR: 0.62, aR: 20, yR: 0.02, bY: 10, bP: 0, bR: 90, rL: 0.5, aL: -120, yL: -0.1, lY: -150, lP: -10, grip: 0, fRx: 0.2, fRz: 0.3, fLx: -0.2, fLz: -0.3 });
A.C_GATHER_TWIN = PD({ hy: -0.16, lean: 6, hdP: 8, rR: 0.3, aR: -24, yR: -0.3, bY: -60, bP: -40, bR: 90, rL: 0.3, aL: 24, yL: -0.3, lY: 60, lP: -40, grip: 0, fRx: 0.24, fRz: 0.12, fLx: -0.24, fLz: -0.14 });
A.C_GATHER_GIGA = PD({ hy: -0.2, lean: 10, hdP: 6, rR: 0.5, aR: 8, yR: -0.1, bY: 0, bP: 0, bR: 90, rL: 0.5, aL: -8, yL: -0.1, lY: 0, lP: 0, grip: 0, fRx: 0.24, fRz: 0.16, fLx: -0.24, fLz: -0.2 }); // the Gigaflare's gather: both arms out in front, low, braced, the light pouring into them
A.C_GATHER_SUN = PD({ hy: -0.18, lean: 8, hdP: 6, rR: 0.32, aR: 26, yR: -0.42, bY: 4, bP: -30, bR: 90, rL: 0.42, aL: 2, yL: -0.34, grip: 0, fRx: 0.24, fRz: 0.16, fLx: -0.24, fLz: -0.2 });

// ── his flourishes (CS-222, FB-378, FB-402/404; the user, 2026-10-07: "how he plays around with the gun, it's AWESOME, more of that ... crack
// his neck, flip around the gun, twist"): laid over the hold every frame, as the reload is (Gun.pose), never a clip. Each on a moment he's
// earned, never at random: a heavy parry (the neck cracked, then the rack), a kill (the gun spun round his hand), the gold reload (the
// flip-cock), up out of the crater (the gun onto his shoulder), a new rung (the gun looked over), and at rest after a fight (the shoulders
// rolled, the barrel tapped on his palm, or the shoulder; never the same twice running). Rule 6: nothing is held from you; aiming, a shot,
// a blast, a parry, a reload or a Counter cuts one dead; running doesn't (he can spin it on the move).
const FL = {
  neck: { T: 1.5, at: { 0.3: 'neckCrack', 0.58: 'neckCrack', 0.88: 'rack' } },
  spin: { T: 1.1, at: { 0: 'spin', 0.74: 'rack0' } },
  flip: { T: 1.0, at: { 0.08: 'flipCock' } },
  shoulder: { T: 2.2, at: { 0.2: 'gunShoulder' } },
  roll: { T: 2.6, at: { 0.12: 'shoulderRoll', 0.7: 'gunTap', 0.8: 'gunTap' } },
  inspect: { T: 1.4, at: { 0.15: 'gunCheck', 0.8: 'rack' } },
  finale: { T: 2.0, at: { 0.06: 'spin', 0.5: 'slam' } }, // the run's finale (heavy.js): the twirl three times round, then slammed onto his shoulder
};
const Flourish = {
  start(P, k, wait = 1.2) { const G = P.gun; if (!G || G.form || P !== Player) return; G.fl = { k, u: 0, done: {}, until: P.time + wait }; }, // (it waits for its moment: a kill shot leaves him aiming 0.6 s)
  // which one at rest: never the same twice running
  idle(P, G) { const k = G.flLast === 'roll' ? 'shoulder' : 'roll'; G.flLast = k; this.start(P, k); },
  cut(P, G) { if (G.fl && (G.fl.k === 'spin' || G.fl.k === 'flip') && G.cur) { if (G.cur.bP !== undefined) G.cur.bP = wrapAngle(G.cur.bP); if (G.cur.bY !== undefined) G.cur.bY = wrapAngle(G.cur.bY); } G.fl = null; }, // (a cut spin: the gun's angle handed back unwound)
  // every frame from Gun.pose, after the hold's targets (t, the arms) are set and before they're blended in; p is the body
  apply(P, p, t, dt, aiming) {
    const G = P.gun; if (P !== Player) return;
    const H = P.heavy, busy = aiming || G.rel > 0 || G.form || P.parryWin > 0 || !['free', 'strain'].includes(P.state) || (H && (H.ld || H.bl || H.liftK > 0.05)) || P.fpp;
    // at rest after a fight: past 6 s still, nothing near, one of the rest's
    const rest = !busy && Gun.held(G) !== 'pistol' && P.state === 'free' && P.onGround && Math.hypot(P.vx, P.vz) < 0.5 && !nearestThreat(P, 14) && !G.fl;
    G.restT = rest ? (G.restT || 0) + dt : Math.min(0, G.restT || 0); if (G.restT > 6) { G.restT = -9; this.idle(P, G); }
    const F = G.fl; if (!F) return;
    if (F.u === 0) { if (P.time > F.until) { G.fl = null; return; } if (busy) return; } // (not begun: it waits, then gives up)
    else if (busy) return this.cut(P, G);
    const D = FL[F.k]; F.u += dt / D.T; const u = Math.min(1, F.u);
    for (const s in D.at) if (u >= +s && !F.done[s]) { F.done[s] = true; this.cue(P, G, D.at[s]); }
    const env = (a, b) => Ease.inOutSine(clamp01(Math.min(u / a, (1 - u) / (1 - b)))); // in over [0, a], held, out over [b, 1]
    const mix = (k, v, w) => { t[k] = lerp(t[k], v, w); }, mixP = (k, v, w) => { p[k] = lerp(p[k], v, w); };
    const lhOff = (w) => { mix('rL', 0.3, w); mix('aL', d2r(-56), w); mix('yL', -0.4, w); mix('eL', 0.4, w); }; // the free hand off the gun, down at his side
    const bump = (a, b) => Math.sin(Math.PI * clamp01((u - a) / (b - a)));
    switch (F.k) {
      case 'neck': { // the left hand to the back of his neck; the head driven right and down (pop), then left (pop), then up, a breath; the rack
        const w = env(0.14, 0.82); mix('rL', 0.06, w); mix('aL', d2r(-30), w); mix('yL', 0.04, w); mix('eL', 1.5, w); mix('grip', 0, w);
        const a = Ease.inOutSine(clamp01((u - 0.14) / 0.16)) - Ease.inOutSine(clamp01((u - 0.4) / 0.18)) * 2 + Ease.inOutSine(clamp01((u - 0.66) / 0.16)); // right → left → centre
        const dn = bump(0.14, 0.72), up = bump(0.7, 0.95);
        p.hdY += 0.55 * a; p.hdP += 0.42 * dn - 0.18 * up; p.cYaw -= 0.08 * a; p.roll = (p.roll || 0) - 0.05 * a * dn; p.lean -= 0.04 * up;
        if (u >= 0.3 && u < 0.33 || u >= 0.58 && u < 0.61) p.hdP += 0.08; // (the pop: a jolt as it goes)
        break;
      }
      case 'spin': { // after a kill (2026-10-08, the user: the flip after the reload and this one "Too similar"): not end over end in front of him
        // like the flip-cock, but the arm dropped to his side and the gun twirled flat round his trigger finger, a revolver's twirl, twice
        // round; then up again and racked. The head turns from it, to the next one
        const w = env(0.12, 0.7); mix('rR', 0.22, w); mix('aR', d2r(68), w); mix('yR', -0.52, w); mix('bP', d2r(-10), w); mix('bR', d2r(90), w); lhOff(env(0.08, 0.66));
        if (u < 1) t.bY += 2 * TAU * Ease.outQuad(clamp01((u - 0.12) / 0.48)); else if (G.cur) G.cur.bY -= 2 * TAU; // (two turns: handed back unwound)
        p.hdY -= 0.2 * w; p.cYaw += 0.06 * w; p.lean -= 0.03 * w; break;
      }
      case 'flip': { // the flip-cock: flung up and out to his right, the gun over backwards round his hand, caught low and racked by it
        const fl = bump(0.05, 0.55), w = env(0.05, 0.7); mix('rR', t.rR + 0.12, w); mix('aR', t.aR + d2r(30), w); t.yR += 0.24 * fl - 0.05 * bump(0.5, 0.75);
        if (u < 1) t.bP += TAU * Ease.inOutSine(clamp01((u - 0.08) / 0.42)); else if (G.cur) G.cur.bP -= TAU;
        lhOff(env(0.05, 0.65)); p.hdP -= 0.12 * fl; p.cYaw += 0.1 * fl; break;
      }
      case 'finale': { // the run's finale (CS-222 (4), FB-378: "the finale spin"; the card: "the finale's spin and slam to the shoulder"): the arm
        // out at his side and the gun twirled flat round his finger three times, faster than a kill's; then swung up and slammed onto his right
        // shoulder in a twentieth of a second, his body dipping under it; held there, chin up, the free hand down; then down again
        const turns = 3 * TAU * Ease.outQuad(clamp01((u - 0.08) / 0.36)), w1 = Ease.inOutSine(clamp01(u / 0.08)) * (1 - Ease.inOutSine(clamp01((u - 0.44) / 0.06))), w2 = Ease.inCubic(clamp01((u - 0.44) / 0.06)) * (1 - Ease.inOutSine(clamp01((u - 0.86) / 0.14)));
        mix('rR', 0.26, w1); mix('aR', d2r(72), w1); mix('yR', -0.5, w1); mix('bP', d2r(-10), w1); mix('bR', d2r(90), w1);
        if (u < 1) t.bY += turns; else if (G.cur) G.cur.bY -= 3 * TAU; // (three turns: handed back unwound)
        mix('rR', 0.1, w2); mix('aR', d2r(34), w2); mix('yR', 0.02, w2); mix('bY', d2r(168) + turns, w2); mix('bP', d2r(38), w2); mix('bR', d2r(90), w2); mix('eR', -0.3, w2);
        lhOff(Math.max(w1, w2)); const hit = bump(0.5, 0.62);
        p.hy = (p.hy || 0) - 0.05 * hit; p.lean += 0.06 * hit; mixP('hdP', p.hdP - 0.16, w2); p.hdY -= 0.2 * w1; p.cYaw += 0.08 * w2; break;
      }
      case 'shoulder': { // swung up onto his right shoulder, the barrel back over it; held, the chin up; down again
        const w = env(0.2, 0.82); mix('rR', 0.1, w); mix('aR', d2r(34), w); mix('yR', 0.02, w); mix('bY', d2r(168), w); mix('bP', d2r(38), w); mix('bR', d2r(90), w); mix('eR', -0.3, w);
        lhOff(w); mixP('hdP', p.hdP - 0.12, w); p.hdY -= 0.18 * w; p.cYaw += 0.06 * w; break;
      }
      case 'roll': { // the shoulders rolled, the neck round once; then the gun across him and the barrel tapped on his open palm, twice
        const r = env(0.06, 0.55), s = Math.sin(TAU * 2 * clamp01(u / 0.55)), c = Math.cos(TAU * clamp01((u - 0.1) / 0.45));
        p.cLean += 0.07 * s * r; p.hy += 0.02 * Math.abs(s) * r; p.hdY += 0.3 * Math.sin(TAU * clamp01((u - 0.1) / 0.45)) * r; p.hdP += 0.2 * (1 - c) * r * 0.5;
        const w = env(0.6, 0.94) * (u > 0.55 ? 1 : 0), tap = 0.05 * (bump(0.66, 0.74) + bump(0.76, 0.84));
        mix('rR', 0.3, w); mix('aR', d2r(8), w); mix('yR', -0.26 - tap, w); mix('bY', d2r(-58), w); mix('bP', d2r(4) - tap, w); mix('bR', d2r(90), w);
        mix('rL', 0.44, w); mix('aL', d2r(-34), w); mix('yL', -0.32, w); mix('grip', 0, w); p.hdY -= 0.2 * w; p.hdP += 0.15 * w; break;
      }
      case 'inspect': { // the new gun up in front of his face, turned over and looked along; the rack
        const w = env(0.18, 0.72), tw = bump(0.2, 0.7); mix('rR', 0.3, w); mix('aR', d2r(-4), w); mix('yR', -0.04, w); mix('bY', d2r(-66), w); mix('bP', d2r(12), w); t.bR += d2r(80) * tw * w;
        p.hdY -= 0.3 * w; p.hdP += 0.16 * w; break;
      }
    }
    if (u >= 1) G.fl = null;
  },
  cue(P, G, s) {
    const long = Gun.LONG_HANDS.has(Gun.held(G)), h = P.J.haR;
    if (s === 'rack' || s === 'rack0') { if (long) { G.rackAt = P.time; if (s === 'rack') Sound.say('shotgunPump'); } return; } // (rack0: the spin's own sound has the clack)
    if (s === 'spin') return Sound.say('spinCock', { delay: 0.05 });
    if (s === 'slam') { const sh = P.J.shR; Sound.say('shoulderSlam'); FX.star(sh.x, sh.y + 0.08, sh.z, 0.35, { color: '#ffe2b0', life: 0.08, rot: crand(0, 3) }); for (let i = 0; i < 5; i++) FX.spark(sh.x, sh.y + 0.08, sh.z, crand(-1.2, 1.2), crand(0.4, 1.8), crand(-1.2, 1.2), { color: '#ffd9a0', life: crand(0.15, 0.3) }); Cam.addTrauma(0.08); return; } // (the slam: a crack of light off the shoulder, the camera jolted, never turned)
    if (s === 'neckCrack') { const n = P.J.neck; for (let i = 0; i < 3; i++) FX.spark(n.x, n.y + 0.05, n.z, crand(-0.6, 0.6), crand(0.2, 1), crand(-0.6, 0.6), { color: '#ffe2b0', life: 0.12 }); } // (a glint off the pop)
    if (s === 'gunShoulder') FX.dust(h.x, h.y, h.z, 2, { speed: 0.4, size: [0.15, 0.3] });
    if (s === 'flipCock' && long) G.rackAt = P.time + 0.5;
    Sound.say(s);
  },
};

// ── who he is (heroes.js): the body reads these at its seams, for the player and for a partner playing him ──
// (They were patches wrapped round Player.update, render and init and Partner.render; CS-179 made them a definition.)
const hideBlade = (ent) => { if (ent.smear) ent.smear.mesh.visible = false; const S = ent.fig && ent.fig.segs; if (S && S[10]) S[10][1].copy(S[10][0]); }; // no blade: no trail, no blade blur
defineHero('clyde', {
  name: 'Clyde', rim: '#bcd8ff', blade: false, parryDark: 'parryDarkClyde', /* (none by default: the user, 2026-10-08) */ sounds: Sound.GUN_SOUNDS, // (his rounds, cached ahead: CS-183)
  look: DRESS.clyde, build: BUILD.clyde, // his body and clothes (dress.js, CS-006)
  manner: { lean: 0.5, head: 0.8, rate: 0.85, depth: 1.3, bank: 0.65, look: 0.55, stance: { hy: -0.012, lean: -0.05, cLean: -0.03 } }, // heavy: runs tall, head up (it hunched: CS-189), a slow deep breath, wide into a turn, stands back on his heels (anims.js)
  lock: false, // a free-aim shooter (the user, 2026-10-03): no lock, no soft lock, the crosshair always there
  cam: { shoulder: 0.48, distK: 0.82, aim: true }, // over his right shoulder, a little closer than Vee's, the aiming pitch range (FB-1046, 2026-10-25: 0.78 saw his wide back 13.3° from his right and it read as twisted left; 0.48 is Vee's 8°)
  // he faces his crosshair whichever way his legs go (the pose turns the stride: strafes and backpedals); a sprint faces the run
  postUpdate: (P, dt) => { Limbs.frame(P, dt); if (P.wasSt === 'strain' && P.state === 'free' && P.time - (P.neckAt ?? -99) > 25 && cchance(0.3)) { P.neckAt = P.time; Flourish.start(P, 'neck'); } P.wasSt = P.state; Gun.face(P, dt); Gun.hands(P); },
  reset: (P) => Gun.init(P),
  carry: (P) => P.gun ? { level: P.gun.level } : null, restore: (P, s) => { if (P.gun && s) Gun.setLevel(P, s.level, true); }, // the gun's rung rides with you to another station, as the Weight does (FB-103: "no matter how many parries I have, I always have a handgun": every station change put it back to the pistol)
  enter: (P) => { if (!P.gun) Gun.init(P); Sound.prebake(Sound.GUN_SOUNDS); }, // his rounds rendered ahead, so a storm of them is cheap
  leave: (P) => { if (P.gun && P.gun.form) Gun.endForm(P); if (P.gun) P.gun.preview = null; P.fpp = false; if (P.fig) P.fig.setHeadVisible(true); },
  preUpdate: (P, dt) => Gun.update(P, dt), // the gun reads its own presses (kept until it can answer them) and its own cooldown
  parryClip: (P, cls, dy, pickFrom, s) => Limbs.clip(P, cls, dy, pickFrom, s), // by limb (FB-374): the knife-hand, the forearm, a kick; a shell slapped away
  heavyParry: (P, dy, s) => Limbs.heavy(P, dy, s), // a heavy one: the brute's the whole arm, from above the elbow, at his shins the sole, the rest the knee
  flick: (P, side) => Limbs.flick(P, side), // a bullet: slapped aside, too fast to follow
  deflect: (P, s, cls, o) => Limbs.deflect(P, s, cls, o), // his layer on the shared parry (deflect.js): the limb's light and sound, no blade's
  strain: (P, t, dt) => Limbs.strain(P, t, dt), // the heavy's strain and shove through the limb (player.js)
  beamAt: (P) => Limbs.beamAt(P), beamEnd: (P) => Limbs.beamEnd(P), // a beam split on his palm
  flowEnd: (P) => Limbs.flowEnd(P), // the Wall's end: the pump racked, no chiburi
  pose: (P, p, dt) => Gun.pose(P, p, dt),
  moves: (P, proc) => proc === procBeamHold ? procPalmHold : Moves.swap(P, proc), // his own stand, walk, run, jump, landing and slide (moves.js)
  gaitRate: (P, v) => Moves.rate(v, P.mvT || MOVES_CLYDE), // and his own cadence with them (the big Clyde's slower, moves.js MOVES_TANK)
  render: (ent) => {
    Gun.place(ent, ent === Player ? Gun.held(ent.gun) : ent.gunForm); hideBlade(ent); if (ent === Player && ent.gun && ent.gun.dome) Gun.domeDraw(ent);
    const f = ent.fig, eyes = ent === Player && !!ent.fpp; // first person: his head and what's on it step out of the way
    if (f) f.setHeadVisible(!eyes);
    if (ent.ribbons && ent.ribbons.hair) ent.ribbons.hair.mesh.visible = !eyes && ent.visible !== false && (!f || f.ribbonOn('hair'));
  },
  onKill: (P, e) => Flourish.start(P, 'spin'), // a kill: the gun spun round his hand (the heavy's own onKill does it too)
  counter: (form, level) => Gun.startForm(form, level), // his Counters: the Spree, PULL (pull.js), the Dome, the Sun Gun; you play them
  hud: (ctx, W, H, s, proj) => Gun.hud(ctx, W, H, s, proj),
  aim: (ctx, W, H, s) => Gun.crosshair(ctx, W, H, s), // (drawn when the rest of the HUD is hidden: hud.js)
  // the ladder follows the streak: a rung a parry; a hit takes off the Weight it cost you (combat.js)
  onStreak: (P, n) => { if (P.gun) Gun.setLevel(P, P.gun.level + n); },
  // a hit takes the same share of the ladder as of your Weight (half; all of it through a charge). Counted in rungs, the Weight a hit
  // took was more than the parries had earned (a parry: one rung, ~1.5 Weight), so in play the gun hardly left the pistol (the user,
  // 2026-10-03: "Clyde's gun stopped upgrading it seems like")
  onHitLoss: (P, n, share) => { if (P.gun) Gun.setLevel(P, P.gun.level - Math.ceil(P.gun.level * share)); },
  states: { spreeDash: (P, dt) => Gun.spreeDash(P, dt), spreeSpin: (P, dt) => Gun.spreeSpin(P, dt), dome: (P, dt) => Gun.domeMove(P, dt) }, // his Counters' own
  gather: (P, dt, form, CL) => Gun.gather(P, dt, form, CL), // his charge: no sword stance
  gatherPose: (e, out) => Gun.gatherPose(e, out),
  gatherTint: (form) => GUN_SPECIALS[Gun.counterKey(form, 0)].tint,
});
