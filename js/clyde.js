// ─── Counterstance · Clyde's gun (CS-005, GDD 3.7a) ─────────────────────────────────────────────────────────────────────
// The user (2026-10-02): "a modular weapon that can become anything. So a heavy pistol by default that becomes like a powerful
// shotgun on counter lvl 1, an ultra powerful sniper on counter lvl 2, akimbo machine guns at 3, and laser canon or sum lvl4";
// ammo: "Magazine + timed reload"; range: "Any range"; the parry: "His forearm". (RESEARCH "Clyde's modular gun": Jak 2's Morph
// Gun is one gun with the same ladder; Bloodborne's trick weapons make the transformation itself an attack.)
//   THE PISTOL: tap to shoot what you're locked on (or what's in front); close in, the same press is gun-fu (a pistol-whip, then
//   a kick); hold to charge a breaker round (it goes through two of them and through a guard). Twelve rounds, then a reload (X):
//   press again while the bar is in the gold and it's done at once with a breaker chambered; miss it and it's slow.
//   THE COUNTERS (E, the same Weight ladder as Vee's) transform it for a while, and you play it: never a cutscene (rule 6).
// Everything is player driven, the camera never turns (the body does), a parry is the one parry, caught on his forearm.
'use strict';

const GUN = { MAG: 12, RELOAD: 1.3, SWEET: [0.42, 0.6], RATE: 0.17, DMG: 15, RANGE: 60, BREAKER: 46, CHARGE: 0.45, CLOSE: 1.9 };
const GUN_FORMS = {
  release: { key: 'shotgun', name: 'THE SCATTER', dur: 7, shots: 8, rate: 0.42, color: '#ffb070' },
  kagura: { key: 'sniper', name: 'THE LONG SHOT', dur: 9, shots: 5, rate: 0.85, color: '#ff3a55' },
  thunder: { key: 'akimbo', name: 'TWIN STORM', dur: 6.5, shots: Infinity, rate: 0.055, color: '#bfe8ff' },
  star: { key: 'cannon', name: 'THE SUN GUN', dur: 10, shots: 3, rate: 0.6, color: '#ffe7a8' },
};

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
  AIMP: { pistol: 'G_AIM', shotgun: 'G_SHOTGUN', sniper: 'G_SNIPER', akimbo: 'G_AKIMBO', cannon: 'G_CANNON' },
  ARMS: ['rR', 'aR', 'yR', 'bY', 'bP', 'bR', 'rL', 'aL', 'yL', 'lY', 'lP', 'grip', 'eR', 'eL'],
  pose(P, p, dt) {
    const G = P.gun; if (!G) return;
    if (P === Player && P.onGround && P.state === 'free') { // strafing: the run's stride turned toward his motion, the chest on the aim
      const v = Math.hypot(P.vx, P.vz);
      if (v > 0.6) {
        const rel = wrapAngle(Math.atan2(P.vx, P.vz) - P.yaw), c = Math.cos(rel), sn = Math.sin(rel); // (the rig's right is F × up)
        for (const [xk, zk] of [['fRx', 'fRz'], ['fLx', 'fLz']]) { const x = p[xk], z = p[zk]; p[xk] = x * c - z * sn; p[zk] = x * sn + z * c; }
        const back = Math.abs(rel) > 1.75, tw = clamp(back ? wrapAngle(rel - Math.PI) : rel, -1.2, 1.2) * 0.4; // the hips go some way with the legs
        p.yaw += tw; p.cYaw -= tw; p.lean *= c >= 0 ? c : c * 0.3; // no forward lean sideways; a little back on a backpedal
      }
    }
    G.kick = Math.max(0, (G.kick || 0) - dt * 7); G.kickL = Math.max(0, (G.kickL || 0) - dt * 7);
    const own = ['attack', 'strain', 'hurt', 'dead', 'gather', 'release', 'mantle', 'climb', 'heroLand', 'finisher', 'catch'].includes(P.state) || P.time - (P.lastParryAt ?? -9) < 0.4;
    G.hw = approach(G.hw ?? 1, own ? 0 : 1, dt * (own ? 14 : 8)); if (G.hw <= 0.001) return;
    const form = G.form || 'pistol', aiming = G.aimT > 0 || G.chargeT > 0.2 || G.spool > 0 || !!P.fpp; // in his eyes the gun is always up, in view
    const R = this.READY[form], AP = A[this.AIMP[form]], t = this._t || (this._t = {});
    if (aiming) {
      for (const k of this.ARMS) t[k] = AP[k] ?? p[k];
      const a = this.aim(P), m = this.muzzle(P), pitch = Math.atan2(a.y - m[1], Math.hypot(a.x - m[0], a.z - m[2]) || 1); // pitched at what it's shooting
      t.bP = (AP.bP || 0) + pitch * 0.9; t.yR = (AP.yR || 0) + Math.sin(pitch) * 0.25; if (form === 'akimbo') { t.lP = (AP.lP || 0) + pitch * 0.9; t.yL = (AP.yL || 0) + Math.sin(pitch) * 0.25; }
      if (P.fpp) { t.rR = 0.56; t.yR = -0.02; t.aR = d2r(14); if (form === 'akimbo') { t.rL = 0.56; t.yL = -0.02; t.aL = d2r(-14); } } // first person: out at arm's length, chest high, right of the view, where a shooter holds it (the left gun mirrored); measured from the eye
      const k = G.kick, kl = G.kickL; t.rR -= 0.07 * k; t.yR += 0.06 * k; t.bP += d2r(form === 'pistol' ? 24 : 16) * k; if (form === 'akimbo') { t.rL -= 0.06 * kl; t.yL += 0.05 * kl; t.lP += d2r(16) * kl; }
    } else for (const k of this.ARMS) t[k] = k in R ? (k === 'aR' || k === 'aL' || k === 'bY' || k === 'bP' || k === 'bR' || k === 'lY' || k === 'lP' ? d2r(R[k]) : R[k]) : p[k];
    if (G.rel > 0 && !G.form) { // the reload: the gun comes up and tips to the left, the off hand drops to the belt for the magazine, slaps it home, then racks the slide
      const u = 1 - G.rel / G.relDur, belt = Math.sin(Math.PI * clamp01(u / 0.45)), rack = clamp01((u - 0.7) / 0.2);
      Object.assign(t, { rR: 0.26, aR: d2r(12), yR: -0.16, bY: d2r(-38), bP: d2r(46), bR: d2r(150), grip: 0 });
      t.rL = lerp(0.2, 0.3, belt); t.aL = d2r(lerp(4, -60, belt)); t.yL = lerp(-0.2, -0.55, belt);
      if (rack > 0) { t.rL = 0.24 - 0.08 * Math.sin(Math.PI * rack); t.aL = d2r(8); t.yL = -0.12; }
      if (u > 0.45 && u < 0.55) t.yR += 0.03 * Math.sin((u - 0.45) * 31); // seated: a jolt
    }
    if (aiming && G.chargeT > 0.2) t.rR -= 0.04; // drawn in a little, bracing for the breaker
    const w = Ease.inOutSine(G.hw), sm = 1 - Math.exp(-dt * 30); // blended in (a whip hands back to the hold over a few frames), and eased so a pose change isn't a snap
    G.cur = G.cur || {}; for (const k of this.ARMS) { const want = lerp(p[k] ?? 0, t[k] ?? 0, w); G.cur[k] = G.cur[k] === undefined ? want : lerp(G.cur[k], want, aiming && (G.kick > 0.6 || G.kickL > 0.6) ? 1 : sm); p[k] = G.cur[k]; }
  },
  // which models show for a form, and which hand each sits in
  shown(form) { return form === 'shotgun' ? ['shotgun'] : form === 'sniper' ? ['sniper'] : form === 'akimbo' ? ['smgR', 'smgL'] : form === 'cannon' ? ['cannon'] : ['pistol']; },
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

  // ── state ──
  init(P) { P.gun = { ammo: GUN.MAG, rel: 0, relDur: 0, tried: false, breaker: false, next: 0, chargeT: 0, form: null, formT: 0, shots: 0, combo: 0, comboT: 0, aimT: 0, hand: 0, held: false, spool: 0 }; },

  // ── aim: a straight free-aim shooter (the user, 2026-10-03: "No lock on actually Just a straight up free aim shooter, no soft lock,
  // no hard lock. Constant crosshairs."). The crosshair is the middle of the screen: a shot goes to the first enemy or wall along the
  // camera's line through it (anything between the camera and Clyde is ignored), else as far as the gun reaches. Worked out once a
  // frame (G.aimHit); the muzzle fires at that point. ──
  aimRay(P) {
    const cam = R.camera, G = P.gun, o = cam.position, d = cam.getWorldDirection(_gD), far = GUN.RANGE * 2;
    const t0 = P.fpp ? 0.3 : Math.max(0.3, (P.x - o.x) * d.x + (P.y + 1.2 - o.y) * d.y + (P.z - o.z) * d.z - 0.8); // from just before Clyde himself along the line (what's between the camera and him doesn't count; one right in front of him does)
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
  muzzle(P, left = false) { const J = P.J, h = left ? J.haL : J.haR, d = left ? J.lDir : J.bDir, L = P.gun.form === 'sniper' ? 0.85 : P.gun.form === 'shotgun' ? 0.6 : P.gun.form === 'cannon' ? 0.65 : 0.28; return [h.x + d.x * L, h.y + d.y * L, h.z + d.z * L]; },

  // ── the frame: input, timers, the body turned to its aim ──
  update(P, dt) {
    if (!P.gun) this.init(P); const G = P.gun;
    if (Input.take('lock', 0.1)) { P.fpp = !P.fpp; Sound.lockOn(P.fpp); } // the middle mouse: in and out of his eyes (he has no lock to put there)
    this.aimRay(P);
    G.next -= dt; G.comboT -= dt; G.aimT -= dt; if (G.comboT <= 0) G.combo = 0;
    if (G.form) { G.formT -= dt; if (G.formT <= 0 || G.shots <= 0) this.endForm(P); }
    // the reload: the bar runs; a second press in the gold finishes it at once with a breaker chambered; outside it, it drags
    if (G.rel > 0) {
      G.rel -= dt; const u = 1 - G.rel / G.relDur;
      if (Input.take('reload', 0.1) && !G.tried) { G.tried = true; if (u >= GUN.SWEET[0] && u <= GUN.SWEET[1]) { G.rel = 0; G.ammo = GUN.MAG; G.breaker = true; this.reloadFx(P, true); return; } G.rel += 0.55; G.relDur += 0.55; Sound.say('reloadJam'); FX.text(P.x, P.y + 2.1, P.z, 'JAM', { size: 14, color: '#ff6a5a', life: 0.6 }); }
      if (G.rel <= 0) { G.ammo = GUN.MAG; this.reloadFx(P, false); }
    } else if (!G.form && Input.take('reload', 0.1) && G.ammo < GUN.MAG) this.startReload(P);
    const can = ['free', 'dash', 'slide', 'wallrun', 'grapple', 'attack'].includes(P.state) && !Abilities.open;
    // a press is kept (a quarter second) until the gun can answer it: taking it at once threw away every click made during the
    // cooldown between shots, so fast clicking dropped shots (the user, 2026-10-02: "so buggy")
    const ready = G.form ? G.next <= 0 : (G.next <= 0 || G.ammo <= 0 || this.closeTarget(P));
    const tapped = can && ready && Input.peek('attack', 0.25) && Input.take('attack', 0.25), held = Input.held('attack') && !Abilities.open;
    if (G.form) this.formInput(P, dt, tapped, held);
    else {
      // hold: a breaker round charges (a ring closing on the muzzle); let go to fire it
      if (held && can && G.ammo > 0 && G.rel <= 0 && P.state !== 'attack') { G.chargeT += dt; if (G.chargeT > 0.2 && G.chargeT - dt <= 0.2) Sound.say('breakerCharge'); if (G.chargeT > 0.2) { const m = this.muzzle(P); if (chance(dt * 30)) FX.spark(m[0], m[1], m[2], rand(-1, 1), rand(-1, 1), rand(-1, 1), { color: '#ffb070', life: 0.15, grav: 0 }); G.aimT = 0.3; } }
      else if (!held && G.chargeT > 0) { const full = G.chargeT >= GUN.CHARGE; G.chargeT = 0; if (full) this.fire(P, { breaker: true }); }
      if (tapped && G.chargeT < 0.2) this.press(P);
    }
  },

  // gun-fu's reach: the nearest within arm's length in front of him (his facing is the crosshair's direction). A close-range strike
  // doesn't wait for the crosshair to be exactly on a body a step away, the way a shooter's quick melee doesn't
  closeTarget(P) {
    if (!P.onGround || P.state === 'attack') return null; let best = null, bd = 1e9; const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
    for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn') continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d > GUN.CLOSE + e.r || d > bd) continue; if ((dx * fx + dz * fz) / (d || 1) < 0.6) continue; bd = d; best = e; }
    return best;
  },
  press(P) {
    const G = P.gun, near = this.closeTarget(P);
    // close in: gun-fu (the press becomes a strike; the string goes whip, shot, kick, shot)
    if (near && (G.combo % 2 === 0)) {
      P.faceTo(near.x, near.z); const key = G.combo % 4 === 0 ? 'gWhip' : 'gKick'; G.combo++; G.comboT = 0.9; P.startAttack(key, null); return;
    }
    if (G.next > 0) return;
    if (G.ammo <= 0) { if (G.rel <= 0) { Sound.say('dryFire'); this.startReload(P); } return; }
    this.fire(P, {}); G.combo = (G.combo + 1) % 4; G.comboT = 0.9;
  },
  startReload(P) { const G = P.gun; if (G.rel > 0) return; G.rel = G.relDur = GUN.RELOAD; G.tried = false; Sound.say('reloadOut'); const h = P.J.haR; FX.shard(h.x, h.y - 0.1, h.z, rand(-1, 1), -1, rand(-1, 1), { size: 0.05, color: '#2a2832', life: 2 }); }, // the empty magazine drops
  reloadFx(P, perfect) {
    Sound.say(perfect ? 'reloadPerfect' : 'reloadIn'); const h = P.J.haR;
    if (perfect) { FX.star(h.x, h.y, h.z, 0.9, { color: '#ffb070', life: 0.3 }); FX.text(P.x, P.y + 2.1, P.z, 'BREAKER', { size: 15, color: '#ffb070', life: 0.8, pop: 1.3 }); }
  },

  // ── a shot: hitscan from the muzzle to the aim, through whatever's in the way ──
  fire(P, { breaker = false, form = null, spread = 0, left = false, dmg = null, pierce = 0, push = 0, power = 1, wall = 0, silent = false } = {}) {
    const G = P.gun; if (!form) { if (G.breaker) { breaker = true; G.breaker = false; } G.ammo--; G.next = GUN.RATE; }
    const a = this.aim(P), m = this.muzzle(P, left);
    let dx = a.x - m[0], dy = a.y - m[1], dz = a.z - m[2]; const L0 = Math.hypot(dx, dy, dz) || 1; dx /= L0; dy /= L0; dz /= L0;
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
    const passes = (breaker ? 2 : 0) + pierce; let end = wallT, n = 0;
    for (const h of hits) {
      if (h.t > wallT) break;
      const e = h.e, guarded = !breaker && form !== 'sniper' && form !== 'cannon' && e.guards && e.guards(P);
      // a raised guard takes half of a plain round and wears down (it used to stop it: a standing swordsman is always guarding, so most shots just ricocheted)
      if (guarded) { const c = e.center; FX.clash(c[0], c[1], c[2], 0.5, '#ffffff'); Sound.say('ricochet', { pan: panOf(e.x, e.z) }); e.posture = Math.min(e.postureMax, (e.posture || 0) + 0.35); if (e.posture >= e.postureMax && e.breakPosture) e.breakPosture(); }
      const D = (dmg ?? (breaker ? GUN.BREAKER : GUN.DMG)) * (guarded ? 0.5 : 1);
      e.takeHit({ dmg: D, dir: [dx, dz], power: breaker ? 2.2 : power, kind: 'shot', launch: breaker ? 5 : 0, breakGuard: breaker || form === 'sniper' });
      if (e.alive && push) { e.vx += dx * push; e.vz += dz * push; }
      const c = e.center; FX.burst(c[0], c[1], c[2], breaker ? 18 : 8, { dir: [dx, dy + 0.2, dz], spread: 0.6, speed: [3, 10], colors: ['#fff', '#ffb070'], life: [0.08, 0.25] });
      P.onHitEnemy(e, breaker ? 2 : power * 0.6, { stop: breaker ? 0.05 : form ? 0.02 : 0.012, cut: 0, hitSnd: 'shotHit' }, null);
      end = h.t; n++; if (n > passes) break;
    }
    // the tracer, the flash, the brass
    const ex = m[0] + dx * end, ey = m[1] + dy * end, ez = m[2] + dz * end, col = form ? GUN_FORMS[G.formKey].color : breaker ? '#ffb070' : '#fff2dc';
    FX.slashLine(m[0], m[1], m[2], ex, ey, ez, { color: col, width: breaker || form === 'sniper' ? 0.05 : 0.022, life: form === 'sniper' ? 0.35 : 0.08 });
    FX.glow(m[0], m[1], m[2], breaker ? 0.6 : 0.35, '#ffd9a0', 0.05); FX.star(m[0], m[1], m[2], breaker ? 0.6 : 0.35, { color: '#fff2dc', life: 0.05, rot: rand(0, 3) });
    for (let i = 0; i < 4; i++) FX.spark(m[0], m[1], m[2], dx * rand(4, 9) + rand(-1, 1), dy * 4 + rand(-1, 1), dz * rand(4, 9) + rand(-1, 1), { color: '#ffd9a0', life: 0.06, grav: 0, len: 0.08 });
    if (!silent && form !== 'cannon') { const h = left ? P.J.haL : P.J.haR, rt = Cam.right(_gV); FX.shard(h.x, h.y + 0.05, h.z, rt.x * (left ? -2 : 2) + rand(-0.5, 0.5), rand(2, 3.5), rt.z * (left ? -2 : 2) + rand(-0.5, 0.5), { size: 0.025, color: '#c8a050', life: 1.4, grav: 18 }); } // the brass
    if (end === wallT && wh) { // it hit the world: sparks, a chip, a mark; heavy rounds take the wall with them
      FX.spark(ex, ey, ez, -dx * 3, 2, -dz * 3, { color: '#ffd9a0', life: 0.15 }); FX.chips(ex, ey, ez, { dir: [-dx, 0.3, -dz], n: breaker || form ? 4 : 2, speed: [2, 6], size: [0.02, 0.05] });
      Decals.add(ex, ez, ey, { kind: 'splat', size: breaker ? 0.35 : 0.15, color: '#050405', alpha: 0.8, life: 120 });
      if (TownStructure.active) TownStructure.hit(ex, ey, ez, wall ? wall * 0.5 : breaker ? 0.8 : 0.22, wall || (breaker ? 3 : 1.2));
      else if (wall) Destruct.hit(ex - dx * 0.2, ey, ez - dz * 0.2, wall * 0.5, wall);
      if (!silent) Sound.say('shotWall', { pan: panOf(ex, ez) });
    }
    Breakables.hitSector && this.propsOnLine(m, dx, dz, end, breaker ? 3 : 1.5);
    if (!silent) Sound.say(form ? 'shot_' + form : breaker ? 'breakerShot' : 'pistolShot', { pan: 0 });
    // the kick back up the arm (an overlay: the legs keep doing what they were doing), the camera along the shot
    G.aimT = 0.7; if (left) G.kickL = 1; else G.kick = 1; // the kick (Gun.pose adds it to the held aim)
    Cam.kickDir(-dx, 0.2, -dz, breaker || form === 'shotgun' ? 0.9 : form === 'sniper' ? 1.4 : 0.3); if (breaker || form) Cam.addTrauma(form === 'akimbo' ? 0.04 : 0.15);
    return { end, ex, ey, ez };
  },
  propsOnLine(m, dx, dz, end, power) { // props the shot passes through
    for (const b of Breakables.list) { if (!b.alive) continue; const ox = b.x - m[0], oz = b.z - m[2], t = ox * dx + oz * dz; if (t < 0 || t > end + 0.5) continue; if (Math.hypot(m[0] + dx * t - b.x, m[2] + dz * t - b.z) < b.r + 0.1 && Math.abs(m[1] - (b.y + b.h * 0.5)) < b.h) Breakables.damage(b, power, [dx, dz]); }
  },

  // ── the Counters: the gun becomes something else for a while, and you play it ──
  startForm(form, level) {
    const P = Player, F = GUN_FORMS[form], debt = Combat.debt, L = Math.max(1, level), G = P.gun || (this.init(P), P.gun);
    Combat.debt = 0; Combat.stats.releases++; Game.settleGather(); P.state = 'free'; P.anim.setProc(procIdle, 0.1);
    G.form = F.key; G.formKey = form; G.formT = F.dur * (1 + 0.15 * (L - 1)); G.shots = F.shots === Infinity ? Infinity : F.shots + (L - 1); G.next = 0.25; G.chargeT = 0; G.rel = 0; G.spool = 0;
    Net.send('ev', { t: 'gform', f: F.key });
    G.formDmg = (60 + 16 * debt) * (1 + 0.35 * (L - 1)) * (1 + 0.12 * Combat.tier); // the same budget as Vee's Counter of that Weight
    // the transformation is itself a blow (Bloodborne's trick weapons): the gun unfolds in a shock round you
    const R = 3 + L * 0.5; FX.ring(P.x, P.y + 0.06, P.z, 0.3, R, { color: F.color, life: 0.4, thick: 0.12, ground: true }); FX.shockwave(P.x, P.y + 1, P.z, 0.8, 1.6); FX.impactFrame(P.x, P.y + 1.2, P.z, { dur: 0.07, mode: 'parry', color: F.color, style: 'ring' });
    for (const e of Enemies.list) if (e.alive && e.state !== 'spawn' && Math.hypot(e.x - P.x, e.z - P.z) < R + e.r) e.takeHit({ dmg: G.formDmg * 0.08, dir: [e.x - P.x, e.z - P.z], power: 2, kind: 'release', launch: 6 });
    Breakables.blast(P.x, P.y, P.z, R, 3);
    FX.word(F.name, P.x, P.y + 2.6, P.z, F.name, { size: 24, color: F.color, life: 1.3, pop: 1.8 });
    Time.freeze(0.05); Cam.addTrauma(0.4); Cam.punchZoom(-0.05); Sound.say('transform', { k: { shotgun: 1, sniper: 2, akimbo: 3, cannon: 4 }[F.key] });
  },
  endForm(P) { const G = P.gun; if (!G.form) return; G.form = null; Net.send('ev', { t: 'gform', f: null }); G.spool = 0; Sound.say('transform', { k: 0 }); const h = P.J.haR; FX.star(h.x, h.y, h.z, 0.8, { color: '#ffb070', life: 0.25 }); G.ammo = GUN.MAG; }, // it folds back, and the pistol's full again
  formInput(P, dt, tapped, held) {
    const G = P.gun, F = GUN_FORMS[G.formKey], per = G.formDmg;
    if (G.form === 'shotgun') { // a wide blast that throws them and takes the clutter with it
      if (tapped && G.next <= 0) { G.next = F.rate; G.shots--; for (let i = 0; i < 9; i++) this.fire(P, { form: 'shotgun', spread: 0.11, dmg: per / 26, push: 7, power: 1.4, wall: i % 3 === 0 ? 3.2 : 0, silent: i > 0 }); Sound.say('shotgunPump'); }
    } else if (G.form === 'sniper') { // one round through everyone in the line, and through the wall behind them
      if (tapped && G.next <= 0) { G.next = F.rate; G.shots--; const r = this.fire(P, { form: 'sniper', dmg: per / 3.5, pierce: 8, power: 2.5, push: 4 }); const m = this.muzzle(P); Destruct.line(m[0], m[2], m[0] + (r.ex - m[0]) * 1.6, m[2] + (r.ez - m[2]) * 1.6, r.ey, 0.6, 6); Time.freeze(0.045); Sound.say('sniperBolt'); }
    } else if (G.form === 'akimbo') { // hold: both hands, alternating, a stream
      if (held && G.next <= 0) { G.next = F.rate; G.hand ^= 1; this.fire(P, { form: 'akimbo', left: !!G.hand, spread: 0.022, dmg: per / 65, power: 0.4, push: 0.6, wall: G.hand ? 0 : 2.6 }); }
    } else if (G.form === 'cannon') { // hold to charge, let go: a beam that cuts the world and leaves a crater where it ends
      if (held && G.next <= 0) { G.spool = Math.min(1.4, G.spool + dt); G.aimT = 0.3; const m = this.muzzle(P); if (chance(dt * 40)) FX.spark(m[0] + rand(-0.4, 0.4), m[1] + rand(-0.4, 0.4), m[2] + rand(-0.4, 0.4), 0, 0, 0, { color: '#ffe7a8', life: 0.2, grav: 0 }); if (G.spool > 0.05 && G.spool - dt <= 0.05) Sound.say('cannonCharge'); }
      else if (!held && G.spool > 0.35) { const k = G.spool / 1.4; G.spool = 0; G.next = F.rate; G.shots--; this.beam(P, k); }
      else if (!held) G.spool = 0;
    }
  },
  beam(P, k) {
    const G = P.gun, a = this.aim(P), m = this.muzzle(P), dx0 = a.x - m[0], dz0 = a.z - m[2], L = Math.hypot(dx0, dz0) || 1, dx = dx0 / L, dz = dz0 / L, len = 70, W = 1.2 + k * 1.6;
    const ex = m[0] + dx * len, ez = m[2] + dz * len;
    for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn') continue; if (segDist2D(m[0], m[2], ex, ez, e.x, e.z) < W + e.r && Math.abs(e.y + 1 - m[1]) < 3) { e.takeHit({ dmg: G.formDmg * (0.22 + 0.2 * k), dir: [dx, dz], power: 3, kind: 'release', launch: 8, breakGuard: true }); if (e.alive) { e.vx += dx * 10; e.vz += dz * 10; } } }
    Destruct.line(m[0], m[2], ex, ez, m[1], W, 10);
    for (let d = 8; d < len; d += 12) { const px = m[0] + dx * d, pz = m[2] + dz * d, gy = World.groundAt(px, pz, m[1] + 2); if (Number.isFinite(gy) && m[1] - gy < 2.5) Destruct.crater(px, gy, pz, 1.2 + k); }
    for (const b of Breakables.list) if (b.alive && segDist2D(m[0], m[2], ex, ez, b.x, b.z) < W + b.r) Breakables.damage(b, 9, [dx, dz], true);
    FX.slashLine(m[0], m[1], m[2], ex, m[1], ez, { color: '#ffe7a8', width: W * 0.9, life: 0.45 }); FX.slashLine(m[0], m[1], m[2], ex, m[1], ez, { color: '#ffffff', width: W * 0.35, life: 0.3 });
    FX.impactFrame(m[0], m[1], m[2], { dur: 0.08, mode: 'parry', color: '#ffe7a8', style: 'cut', ang: P.bladeScreenAng ? P.bladeScreenAng() : 0 }); FX.screenFlash(0.25, '#ffe7a8'); FX.shafts(m[0], m[1], m[2], 1, '#ffe7a8');
    Time.freeze(0.055); Cam.kickDir(-dx, 0.3, -dz, 3); Cam.addTrauma(0.7); P.vx -= dx * 6; P.vz -= dz * 6; // it shoves you back
    G.kick = 1.6; G.aimT = 0.9; Sound.say('cannonFire', { k });
  },
};
// ── the HUD: the rounds (a row of pips by the hero), the reload bar with its gold, the breaker's charge, the form's time ──
Gun.hud = function (ctx, W, H, s, proj) {
  const P = Player, G = P.gun; if (!G || P.state === 'dead') return;
  // the crosshair: the middle of the screen, always (the user, 2026-10-03: "Constant crosshairs"); a dot, four short lines, wider
  // for the spread of the form in his hands, warm when it's over an enemy
  { const cx = W / 2, cy = H / 2, on = G.aimHit && G.aimHit.e, gap = (G.form === 'shotgun' ? 16 : G.form === 'akimbo' ? 10 : 6) * s + (G.kick || 0) * 5 * s, len = 6 * s;
    ctx.save(); ctx.strokeStyle = on ? '#ffb070' : 'rgba(244,239,228,0.9)'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 1.6 * s; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 3 * s;
    ctx.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(cx + dx * gap, cy + dy * gap); ctx.lineTo(cx + dx * (gap + len), cy + dy * (gap + len)); } ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 1.4 * s, 0, TAU); ctx.fill(); ctx.restore(); }
  const x = W / 2, y = H / 2 + 46 * s; ctx.save(); ctx.textAlign = 'center';
  if (G.form) { // the form: its name and its time, as a bar that empties
    const F = GUN_FORMS[G.formKey], k = clamp01(G.formT / (F.dur * 1.6)), w = 70 * s;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - w / 2, y - 4 * s, w, 4 * s); ctx.fillStyle = F.color; ctx.fillRect(x - w / 2, y - 4 * s, w * clamp01(G.formT / F.dur), 4 * s);
    ctx.font = `${10 * s}px ${FONT.mono}`; ctx.fillStyle = F.color; ctx.fillText(F.name + (G.shots !== Infinity ? ' · ' + G.shots : ''), x, y - 12 * s);
    if (G.form === 'cannon' && G.spool > 0) { ctx.strokeStyle = F.color; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(x, y + 14 * s, 9 * s, -Math.PI / 2, -Math.PI / 2 + TAU * G.spool / 1.4); ctx.stroke(); }
  } else if (G.rel > 0) { // the reload: a bar that fills; the gold is the sweet spot
    const u = 1 - G.rel / G.relDur, w = 70 * s, x0 = x - w / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x0, y - 3 * s, w, 6 * s);
    if (!G.tried) { ctx.fillStyle = '#ffb070'; ctx.fillRect(x0 + w * GUN.SWEET[0], y - 3 * s, w * (GUN.SWEET[1] - GUN.SWEET[0]), 6 * s); }
    ctx.fillStyle = '#f4efe4'; ctx.fillRect(x0 + w * u - 1 * s, y - 6 * s, 2 * s, 12 * s);
    ctx.font = `${9 * s}px ${FONT.mono}`; ctx.fillStyle = '#c8c0d0'; ctx.fillText(`${Input.label('reload')} IN THE GOLD`, x, y - 12 * s);
  } else { // the rounds: pips, a gold one if a breaker's chambered
    const n = GUN.MAG, gap = 5 * s, x0 = x - (n - 1) * gap / 2;
    for (let i = 0; i < n; i++) { ctx.fillStyle = i < G.ammo ? (i === G.ammo - 1 && G.breaker ? '#ffb070' : '#f4efe4') : 'rgba(255,255,255,0.15)'; ctx.fillRect(x0 + i * gap - 1.2 * s, y - 4 * s, 2.4 * s, 8 * s); }
    if (G.ammo === 0) { ctx.font = `${9 * s}px ${FONT.mono}`; ctx.fillStyle = '#ff6a5a'; ctx.fillText(`${Input.label('reload')} RELOAD`, x, y - 12 * s); }
    if (G.chargeT > 0.2) { ctx.strokeStyle = '#ffb070'; ctx.lineWidth = 2.5 * s; ctx.beginPath(); ctx.arc(x, y + 14 * s, 8 * s, -Math.PI / 2, -Math.PI / 2 + TAU * clamp01(G.chargeT / GUN.CHARGE)); ctx.stroke(); }
  }
  ctx.restore();
};
const _gUp = new THREE.Vector3(0, 1, 0), _gV = new THREE.Vector3(), _gD = new THREE.Vector3();

// ── the poses (overlays: the upper body aims and kicks, the legs keep running) ──
A.G_AIM = PD({ lean: 4, yaw: -8, cYaw: -4, hdP: 4, rR: 0.5, aR: 6, yR: -0.06, bY: 0, bP: 4, bR: 90, rL: 0.24, aL: -46, yL: -0.36, grip: 0 });
A.gRecoil = clip(0.3, [K(0.025, P({ rR: 0.44, yR: 0.03, bP: d2r(26), lean: d2r(-2) }, A.G_AIM), 'snap'), K(0.11, A.G_AIM, 'outCubic'), K(0.3, A.G_AIM)]);
A.G_AKIMBO = PD({ lean: 4, hdP: 4, rR: 0.5, aR: 10, yR: -0.07, bY: 0, bP: 2, bR: 90, rL: 0.5, aL: -10, yL: -0.07, lY: 0, lP: 2, grip: 0 });
A.gRecoilR = clip(0.12, [K(0.02, P({ rR: 0.45, yR: -0.02, bP: d2r(16) }, A.G_AKIMBO), 'snap'), K(0.12, A.G_AKIMBO, 'outCubic')]);
A.gRecoilL = clip(0.12, [K(0.02, P({ rL: 0.45, yL: -0.02, lP: d2r(16) }, A.G_AKIMBO), 'snap'), K(0.12, A.G_AKIMBO, 'outCubic')]);
A.G_SHOTGUN = PD({ lean: 8, yaw: -14, cYaw: -8, hdP: 6, rR: 0.3, aR: 12, yR: -0.2, bY: 0, bP: 2, bR: 90, rL: 0.5, aL: -6, yL: -0.16, grip: 0 });
A.gRecoilShotgun = clip(0.45, [K(0.03, P({ lean: d2r(-6), rR: 0.24, rL: 0.42, bP: d2r(30) }, A.G_SHOTGUN), 'snap'), K(0.16, A.G_SHOTGUN, 'outCubic'), K(0.26, P({ rL: 0.36 }, A.G_SHOTGUN), 'inOutSine'), K(0.45, A.G_SHOTGUN, 'outCubic')]); // and the pump
A.G_SNIPER = PD({ hy: -0.1, lean: 10, yaw: -20, cYaw: -12, hdP: 10, hdY: 10, rR: 0.22, aR: 20, yR: -0.04, bY: 0, bP: 2, bR: 90, rL: 0.48, aL: -4, yL: -0.06, grip: 0 });
A.gRecoilSniper = clip(0.9, [K(0.03, P({ lean: d2r(-4), rR: 0.18, bP: d2r(14) }, A.G_SNIPER), 'snap'), K(0.25, A.G_SNIPER, 'outCubic'), K(0.5, P({ rR: 0.3, yR: -0.1 }, A.G_SNIPER), 'inOutSine'), K(0.9, A.G_SNIPER, 'outCubic')]); // and the bolt
A.G_CANNON = PD({ hy: -0.08, lean: -4, yaw: -10, hdP: 6, rR: 0.3, aR: 18, yR: -0.3, bY: 0, bP: 4, bR: 90, rL: 0.38, aL: -20, yL: -0.26, grip: 0 });
A.gRecoilCannon = clip(0.7, [K(0.04, P({ lean: d2r(-16), rR: 0.22, bP: d2r(24) }, A.G_CANNON), 'snap'), K(0.35, A.G_CANNON, 'outCubic'), K(0.7, A.G_CANNON)]);
// gun-fu: the pistol-whip (over and down across them) and a front kick
A.gWhip = clip(0.42, [
  K(0.06, PD({ hy: -0.06, lean: -6, yaw: -30, cYaw: -20, hdP: 2, rR: 0.3, aR: 40, yR: 0.3, bY: 160, bP: 50, bR: 90, rL: 0.3, aL: -60, yL: -0.3, grip: 0, fRx: 0.14, fRz: 0.2, fLx: -0.16, fLz: -0.2 }), 'outQuad'),
  K(0.12, PD({ hy: -0.18, hz: 0.2, lean: 30, yaw: 20, cYaw: 16, hdP: 10, rR: 0.42, aR: -10, yR: -0.3, bY: -20, bP: -40, bR: 90, rL: 0.3, aL: -80, yL: -0.3, grip: 0, fRx: 0.14, fRz: 0.45, fLx: -0.16, fLz: -0.25, sq: 0.94 }), 'snap', 1),
  K(0.26, PD({ hy: -0.16, hz: 0.18, lean: 26, yaw: 24, cYaw: 18, hdP: 10, rR: 0.4, aR: -20, yR: -0.34, bY: -30, bP: -44, bR: 90, rL: 0.3, aL: -80, yL: -0.3, grip: 0, fRx: 0.14, fRz: 0.45, fLx: -0.16, fLz: -0.25 }), 'outBackSoft'),
  K(0.42, A.STANCE, 'inOutSine', 0.5),
]);
A.gKick = clip(0.46, [
  K(0.06, PD({ hy: -0.04, lean: -10, hdP: 4, rR: 0.4, aR: 30, yR: -0.1, bY: 0, bP: 4, bR: 90, rL: 0.3, aL: -60, yL: -0.3, fRx: 0.1, fRz: 0.3, fRy: 0.5, fLx: -0.14, fLz: -0.16 }), 'outQuad'),
  K(0.12, PD({ hy: -0.02, lean: -20, hdP: 8, rR: 0.42, aR: 30, yR: -0.06, bY: 0, bP: 4, bR: 90, rL: 0.3, aL: -70, yL: -0.24, fRx: 0.06, fRz: 0.85, fRy: 0.7, fLx: -0.12, fLz: -0.2, sq: 0.95 }), 'snap', 1),
  K(0.26, PD({ hy: -0.03, lean: -16, hdP: 6, rR: 0.42, aR: 30, yR: -0.06, bY: 0, bP: 4, bR: 90, rL: 0.3, aL: -70, yL: -0.24, fRx: 0.08, fRz: 0.7, fRy: 0.55, fLx: -0.12, fLz: -0.2 }), 'outBackSoft'),
  K(0.46, A.STANCE, 'inOutSine', 0.5),
]);
// his parry: on the forearm (the user: "His forearm"): the left forearm across the blow, the gun drawn back to the hip
A.cParryHigh = parryClip(PD({ hy: -0.12, hz: -0.05, lean: -6, hdP: -10, rR: 0.25, aR: 70, yR: -0.3, bY: 0, bP: 0, bR: 90, rL: 0.22, aL: -6, yL: 0.18, grip: 0, eL: 60, fRx: 0.15, fRz: 0.18, fLx: -0.17, fLz: -0.2 }), PD({ hy: -0.16, hz: -0.09, lean: -8, hdP: -8, rR: 0.25, aR: 70, yR: -0.3, bY: 0, bP: 0, bR: 90, rL: 0.22, aL: -6, yL: 0.14, grip: 0, eL: 60, fRx: 0.15, fRz: 0.18, fLx: -0.17, fLz: -0.2 }));
A.cParryMid = parryClip(PD({ hy: -0.12, hz: -0.06, lean: -2, hdP: 2, rR: 0.25, aR: 70, yR: -0.3, bY: 0, bP: 0, bR: 90, rL: 0.3, aL: 4, yL: -0.06, grip: 0, eL: 80, fRx: 0.15, fRz: 0.2, fLx: -0.17, fLz: -0.2 }), PD({ hy: -0.15, hz: -0.1, lean: -6, hdP: 0, rR: 0.25, aR: 70, yR: -0.3, bY: 0, bP: 0, bR: 90, rL: 0.28, aL: 4, yL: -0.08, grip: 0, eL: 80, fRx: 0.15, fRz: 0.2, fLx: -0.17, fLz: -0.2 }));
A.cParryLow = parryClip(PD({ hy: -0.24, hz: -0.04, lean: 14, hdP: 12, rR: 0.25, aR: 70, yR: -0.4, bY: 0, bP: 0, bR: 90, rL: 0.3, aL: 10, yL: -0.42, grip: 0, eL: 90, fRx: 0.17, fRz: 0.24, fLx: -0.19, fLz: -0.24 }), PD({ hy: -0.26, hz: -0.08, lean: 12, hdP: 12, rR: 0.25, aR: 70, yR: -0.4, bY: 0, bP: 0, bR: 90, rL: 0.28, aL: 10, yL: -0.42, grip: 0, eL: 90, fRx: 0.17, fRz: 0.24, fLx: -0.19, fLz: -0.24 }));
A.cParries = [A.cParryHigh, A.cParryMid, A.cParryLow];
ATTACKS.gWhip = { clip: 'gWhip', active: [0.09, 0.17], range: 2.2, half: 70, dmg: 18, lunge: 4, cancel: 0.28, power: 1.5, stop: 0.05, cut: 2, snd: 'gunWhip', hitSnd: 'whipHit' };
ATTACKS.gKick = { clip: 'gKick', active: [0.09, 0.17], range: 2.3, half: 60, dmg: 12, lunge: 3, cancel: 0.3, power: 2, stop: 0.04, cut: 0, push: 9, snd: 'gunKick', hitSnd: 'kickHit' };

// ── who he is (heroes.js): the body reads these at its seams, for the player and for a partner playing him ──
// (They were patches wrapped round Player.update, render and init and Partner.render; CS-179 made them a definition.)
const hideBlade = (ent) => { if (ent.smear) ent.smear.mesh.visible = false; const S = ent.fig && ent.fig.segs; if (S && S[10]) S[10][1].copy(S[10][0]); }; // no blade: no trail, no blade blur
defineHero('clyde', {
  name: 'Clyde', rim: '#bcd8ff', blade: false, sounds: Sound.GUN_SOUNDS, // (his rounds, cached ahead: CS-183)
  lock: false, // a free-aim shooter (the user, 2026-10-03): no lock, no soft lock, the crosshair always there
  cam: { shoulder: 0.78, distK: 0.82, aim: true }, // over his right shoulder, a little closer than Vee's, the aiming pitch range
  // he faces his crosshair whichever way his legs go (the pose turns the stride: strafes and backpedals); a sprint faces the run
  postUpdate: (P, dt) => { if ((P.state === 'free' || P.state === 'dash') && !(P.sprint && Math.hypot(P.vx, P.vz) > MV.RUN + 1)) P.yaw = Math.atan2(-Math.sin(Cam.yaw), -Math.cos(Cam.yaw)); },
  reset: (P) => Gun.init(P),
  enter: (P) => { if (!P.gun) Gun.init(P); Sound.prebake(Sound.GUN_SOUNDS); }, // his rounds rendered ahead, so a storm of them is cheap
  leave: (P) => { if (P.gun && P.gun.form) Gun.endForm(P); P.fpp = false; const f = P.fig; if (f && f.head) { f.head.visible = true; if (f.neckM) f.neckM.visible = true; for (const k in f.acc || {}) f.acc[k].visible = true; } },
  preUpdate: (P, dt) => Gun.update(P, dt), // the gun reads its own presses (kept until it can answer them) and its own cooldown
  parryClip: (P, cls, dy, pickFrom) => pickFrom(A.cParries), // on his forearm
  pose: (P, p, dt) => Gun.pose(P, p, dt),
  render: (ent) => {
    Gun.place(ent, ent === Player ? ent.gun && ent.gun.form : ent.gunForm); hideBlade(ent);
    const f = ent.fig, eyes = ent === Player && !!ent.fpp; // first person: his head and what's on it step out of the way
    if (f && f.head) { f.head.visible = !eyes; if (f.neckM) f.neckM.visible = !eyes; for (const k in f.acc || {}) f.acc[k].visible = !eyes; }
    if (ent.ribbons && ent.ribbons.hair) ent.ribbons.hair.mesh.visible = !eyes && ent.visible !== false;
  },
  counter: (form, level) => Gun.startForm(form, level), // his Counters transform the gun, and you play it
  hud: (ctx, W, H, s, proj) => Gun.hud(ctx, W, H, s, proj),
});
