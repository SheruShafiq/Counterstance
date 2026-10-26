// ─── Counterstance · the club, Chapter 1 (CS-035, 2026-10-26) ──────────────────────────────────────────────────────────────────────────
// Storyboard.md, "The Dance Floor": "The party is already wild. People dancing, the music unbelievably loud. Clyde and Vee switch off their
// motor functions and join in ... Every so often a flying cup or can comes Clyde's way, and he parries it with his fist. The parry, first
// learned on the robot at fourteen, comes back in the middle of the dance, for fun." Then, beat by beat (HQ's order, 2026-10-26): something
// is wrong, 00:17, the separation, the reunion, the police wave and the breakout. Built on campaign.js's club (its bar, its waves, its
// breakable rear wall), wrapped, not edited.
// The music is the user's song, not in the repo yet: the picture runs on a placeholder clock, Club.songAt(t) the hook its beat and phases
// will come from (120 bpm until then); nothing composed.
// Player driven (rule 6): the motor goes off by your hold, you dance under your own stick, a cup is the one parry (rule 1), never forced.
'use strict';

const Club = {
  BPM: 120, scene: null, motorOff: false,
  // the song's hook: its beat (0..1 in the beat), its bar, the phase (the user's track replaces the clock; its phases are the chapter's)
  songAt(t) { const b = t * this.BPM / 60; return { beat: b % 1, n: Math.floor(b), bar: Math.floor(b / 4), phase: this.scene ? this.scene.phase : 'dance' }; },
  active() { return Game.mode === 'campaign' && Campaign.place === 'club' && !Campaign.explore; },
  phone() { return typeof Touch !== 'undefined' && Touch.on; },
  enter() {
    this.leave(); const S = this.scene = { t: 0, serial: Campaign.serial, phase: 'dance', near: [], far: null, cupT: 4, cups: 0, parried: 0, mesh: [] }; this.motorOff = false;
    let sd = 29; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, phone = this.phone();
    // the near crowd: ink bodies dancing on the floor round you (12; 8 on a phone), each on its own phase of the beat
    const builds = ['dancer', 'player', 'ronin', 'gunner', 'caster'], rims = ['#ff7fae', '#7adae6', '#ffcf86', '#c8a0ff', '#ff9a6a'], N = phone ? 8 : 12;
    for (let i = 0; i < N; i++) { const a = r() * TAU, d = 3 + r() * 6, w = new Walker(builds[i % 5], { x: Math.cos(a) * d * 0.9, y: 0, z: -3 + Math.sin(a) * d, yaw: r() * TAU, rim: rims[(i * 3) % 5] }); w.ph = r(); w.style = i % 3; w.act = (e, out) => this.dance(e, out); S.near.push(w); }
    // the far crowd: silhouettes round the floor's edge and on the mezzanines, one instanced draw, bobbing on the beat (48; 30 on a phone)
    { const F = phone ? 30 : 48, body = new THREE.CapsuleGeometry(0.2, 0.9, 3, 8); body.translate(0, 0.65, 0); const head = new THREE.SphereGeometry(0.13, 8, 6); head.translate(0, 1.42, 0);
      const mat = Lit.track(new THREE.MeshBasicMaterial({ color: '#07060a' }), 'color'), inst = new THREE.InstancedMesh(body, mat, F), heads = new THREE.InstancedMesh(head, mat, F); for (const m of [inst, heads]) { m.frustumCulled = false; R.scene.add(m); S.mesh.push(m); } // (two draws: the bodies, the heads)
      S.far = { inst, heads, F, at: Array.from({ length: F }, (_, i) => { const up = i < F * 0.3, side = i % 2 ? 1 : -1, x = up ? side * (14 + r() * 8) : (r() - 0.5) * 22, z = up ? -20 + r() * 38 : (r() < 0.5 ? -16 - r() * 4 : 12 + r() * 6); return [x, up ? 4.8 : 0, z, r(), 0.9 + r() * 0.25]; }), m: new THREE.Matrix4() }; }
  },
  leave() { const S = this.scene; if (!S) return; if (this.motorOff && Net.connected) Net.send('ev', { t: 'pro', k: 'club', off: 0 }); this.partnerOff = false; this.scene = null; for (const w of S.near) w.dispose(); for (const m of S.mesh) { R.scene.remove(m); if (m.geometry) m.geometry.dispose(); } this.motorOff = false; Dialogue.drop('motor'); },
  // a dancer's body, motor off: the bounce on the beat, the hips' sway on the bar, arms up or out by their style
  dance(e, out) {
    if (e.blue && e.stillT !== undefined && !(this.scene && this.scene.sw && this.scene.sw.w === e)) { const s0 = this.songAt(e.stillT), q = Math.sin(s0.beat * TAU) * 0.6; out.hy = -0.03; out.roll = 0.05 * q; out.lean = 0.03; out.hdP = -0.06; out.hdY = 0; out.fRz = 0.04 * q; out.fLz = -0.04 * q; out.fRx = 0.13; out.fLx = -0.13; out.rR = out.rL = e.build.sw + 0.06; out.aR = 1.35 + 0.2 * q; out.aL = -1.35 + 0.2 * q; out.yR = out.yL = -0.42 + 0.25 * Math.abs(q); return; } // (taken: stopped dead mid-move, then standing, arms down, staring at you: one still body in a moving crowd)
    if (e.jerkT > 0) { e.jerkT -= 1 / 60; const j = Math.sin(e.jerkT * 47) * e.jerkT; out.lean = 0.3 * j; out.roll = 0.4 * j; out.hdP = 0.6 * j; out.hy = -0.1; out.rR = out.rL = 0.25; out.aR = 1.2; out.aL = -1.2; out.yR = out.yL = 0.2 + 0.4 * j; return; } // (a scream: the body jerks, somewhere between pain and fun)
    const t = (this.scene ? this.scene.t : 0) + e.ph * 0.5, s = this.songAt(t), q = Math.sin(s.beat * TAU), bar = Math.sin(t * Math.PI * this.BPM / 120), b = e.build;
    out.hy = -0.04 - 0.05 * Math.abs(q); out.roll = 0.14 * bar; out.lean = 0.05 + 0.04 * Math.abs(q); out.hdP = 0.12 * Math.abs(q) - 0.05; out.hdY = 0.2 * bar;
    out.fRz = 0.08 * bar; out.fLz = -0.08 * bar; out.fRx = 0.13; out.fLx = -0.13;
    if (e.style === 0) { out.rR = out.rL = 0.16; out.aR = 0.3; out.aL = -0.3; out.yR = 0.48 + 0.08 * q; out.yL = 0.48 - 0.08 * q; } // (arms up)
    else if (e.style === 1) { out.rR = out.rL = b.sw + 0.24; out.aR = 1.2; out.aL = -1.2; out.yR = 0.05 + 0.15 * q; out.yL = 0.05 - 0.15 * q; } // (arms out, rolling)
    else { out.rR = out.rL = 0.3; out.aR = 0.5 + 0.3 * bar; out.aL = -0.5 + 0.3 * bar; out.yR = -0.05 + 0.2 * Math.abs(q); out.yL = -0.05 + 0.2 * Math.abs(q); } // (fists pumping)
  },
  // you, motor off: the same dance laid over your own body while you stand or step (your legs still yours; a parry or a cut takes the body back)
  heroDance(e, p, dt) {
    if (!this.scene || !this.motorOff || e !== Player) { e.danceK = Math.max(0, (e.danceK || 0) - dt * 4); if (!(e.danceK > 0)) return; }
    else e.danceK = Math.min(1, (e.danceK || 0) + dt * 2.5);
    const free = e.state === 'free' && e.onGround && !e.attack, k = (e.danceK || 0) * (free ? 1 : 0); if (k <= 0) return;
    const moving = Math.min(1, Math.hypot(e.vx, e.vz) / 3), t = this.scene ? this.scene.t : 0, s = this.songAt(t), q = Math.sin(s.beat * TAU), bar = Math.sin(t * Math.PI * this.BPM / 120);
    p.hy += -0.045 * Math.abs(q) * k * (1 - moving * 0.6); p.roll += 0.12 * bar * k; p.hdP += (0.1 * Math.abs(q) - 0.04) * k; p.hdY += 0.18 * bar * k;
    const up = k * (1 - moving * 0.5); p.yR = lerp(p.yR, 0.42 + 0.1 * q, up); p.yL = lerp(p.yL, 0.42 - 0.1 * q, up); p.rR = lerp(p.rR, 0.18, up); p.rL = lerp(p.rL, 0.18, up); p.aR = lerp(p.aR, 0.35, up); p.aL = lerp(p.aL, -0.35, up);
  },
  tick(dt) {
    if (!this.active()) { if (this.scene) this.leave(); return; }
    if (!this.scene || this.scene.serial !== Campaign.serial) this.enter();
    const S = this.scene; S.t += dt;
    for (const w of S.near) { w.step(dt, 0, 0, 4); w.update(dt); if (w.blue && !(S.sw && S.sw.w === w)) w.face(Player.x, Player.z, dt, 1.2); if (w.glow) { w.glow.position.copy(w.fig.eye.position); w.glow.material.opacity = Math.min(1, 0.7 + 0.2 * Math.sin(S.t * 9 + w.ph * 6) + (S.flick || 0) * 1.5); } } // (the blue glow on the eye, flickering, flaring on each scream)
    { const F = S.far, s = this.songAt(S.t); for (let i = 0; i < F.F; i++) { const [x, y, z, ph, sc] = F.at[i], b = Math.abs(Math.sin((s.beat + ph) * TAU)) * 0.07; F.m.makeScale(sc, sc, sc).setPosition(x, y + b, z); F.inst.setMatrixAt(i, F.m); F.heads.setMatrixAt(i, F.m); } F.inst.instanceMatrix.needsUpdate = F.heads.instanceMatrix.needsUpdate = true;
      if (F.eyes) { const pa = F.eyes.geometry.attributes.position; for (let i = 0; i < F.nEyes; i++) { const [x, y, z, ph, sc] = F.at[(i * 7) % F.F], b = Math.abs(Math.sin((s.beat + ph) * TAU)) * 0.07; pa.setXYZ(i, x, y + 1.44 * sc + b, z + 0.12); } pa.needsUpdate = true; F.eyes.geometry.setDrawRange(0, F.nEyes); } }
    if (Campaign.stage === 0 && Game.state === 'play') { this.floor(S, dt); this.wrong(S, dt); }
  },
  // ── beat 2, something is wrong (Storyboard: "a tiny scream, then another, then more ... somewhere between pain and fun ... glowing blue
  // eyes in the crowd, a few, then more ... Clyde takes a hit he can parry ... Vee doesn't like how strange it's getting. She feels sick.
  // They head to the bar and put their suits back on and their motor functions back under their own control"). It comes ~18 s into your
  // dance, or ~45 s after you came in if you never dance (never forced, never waiting on you); the bar is where the motor comes back on
  wrong(S, dt) {
    if (S.mid) { this.midnightTick(S, dt); return; }
    if (S.phase === 'dance') { S.danceT = this.motorOff ? (S.danceT || 0) + dt : S.danceT || 0; if (!Net.guest_ && (S.danceT > 18 || S.t > 45)) this.turn(S); return; }
    if (S.phase !== 'wrong') return; S.wt = (S.wt || 0) + dt;
    // the screams, closer together as it goes; one more blue pair of eyes every couple of seconds, near and far
    S.scrT = (S.scrT ?? 0.6) - dt; if (S.scrT <= 0) { S.scrT = Math.max(0.5, 3.2 - S.wt * 0.12) * (0.6 + crand(0, 0.8)); S.flick = 0.3; const free = S.near.filter((q) => !q.blue), w = free.length ? free[(S.scr = (S.scr || 0) + 1) % free.length] : null; if (typeof Sound !== 'undefined') Sound.say('club_scream', { pan: w ? panOf(w.x, w.z) : 0, k: Math.min(1, 0.3 + S.wt / 25) }); if (w) w.jerkT = 0.6; } // (a scream jerks a dancer not yet taken: the taken stay still)
    S.flick = Math.max(0, (S.flick || 0) - dt);
    S.eyeT = (S.eyeT ?? 1) - dt; if (S.eyeT <= 0) { S.eyeT = 1.1; this.taken(S); } // (one more every 1.1 s: by the swing at 7 s the nearest six stand still and stare)
    // one of them comes at you, once: the glint, the swing, the one parry (missed, it lands)
    if (!S.swung && S.wt > 7) this.swing(S); // (in co-op each at their own hero, on their own machine)
    if (S.sw) this.swingTick(S, dt);
    if (S.wt > 10 && !S.sickSaid) { S.sickSaid = true; const vee = Player.hero === 'vee'; Dialogue.aside([{ who: 'VEE', text: 'I don\'t like this. I feel sick.' }, { who: 'CLYDE', text: 'Bar. Suits back on.' }]); } // (written)
    if (!this.motorOff) this.barReady(S); else if (!Dialogue.offers.some((o) => o.id === 'motorOn')) Dialogue.offer({ id: 'motorOn', local: true, label: 'MOTOR ON', near: () => this.atBar() && this.motorOff, enter: () => { this.motorOff = false; if (Net.connected) Net.send('ev', { t: 'pro', k: 'club', off: 0 }); Dialogue.aside([{ who: 'IMPLANT', text: 'MOTOR CONTROL · RESTORED' }]); if (typeof Sound !== 'undefined') Sound.say('club_motor', { on: 1 }); } });
  },
  turn(S) { S.phase = 'wrong'; S.wt = 0; if (Net.connected && Net.host_) Net.send('ev', { t: 'pro', k: 'club', ph: 'wrong' });
    Dialogue.aside([{ who: Player.hero === 'clyde' ? 'VEE' : 'CLYDE', text: 'Was that a scream?' }, { who: Player.hero === 'clyde' ? 'CLYDE' : 'VEE', text: 'Everyone\'s wild tonight.' }]); }, // (written)
  // (the taken turn, slowly, to face you as they dance: their eyes on you, toward the camera, small bright points on a black face)
  // a dancer taken: its eyes go blue (the enemies' blue, campaign.js), a glow on them, and its rim blue, so the shape reads as taken across a
  // pale floor where a blue glow alone was lost; the far crowd's eyes too, as points
  taken(S) {
    const free = S.near.filter((w) => !w.blue).sort((a, b) => Math.hypot(a.x - Player.x, a.z - Player.z) - Math.hypot(b.x - Player.x, b.z - Player.z)); if (free.length) { const w = free[0]; w.blue = true; w.stillT = this.scene ? this.scene.t : 0; w.jerkT = 0; w.fig.eye.material.color.set('#58bfff'); w.fig.eye.scale.set(2.2, 3.2, 1); w.fig.setRim('#3f9bff', 1.25); const g = glowSprite('#4fb4ff', 0.5, 1); w.fig.group.add(g); w.glow = g; } // (the nearest first: the floor goes still round you, one body at a time)
    const F = S.far; if (!F.eyes) { const pos = new Float32Array(F.F * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setDrawRange(0, 0); F.eyes = new THREE.Points(g, new THREE.PointsMaterial({ color: '#58bfff', size: 5.5, sizeAttenuation: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); F.eyes.frustumCulled = false; R.scene.add(F.eyes); S.mesh.push(F.eyes); F.nEyes = 0; }
    F.nEyes = Math.min(F.F, F.nEyes + 2 + (S.wt > 12 ? 2 : 0));
  },
  // the swing: the nearest taken dancer winds up (the glint, the enemies' own language) and swings at you; a fast short throw the parry
  // answers (rule 1, the one parry), 9 damage if it lands
  swing(S) { const P = Player; let w = null, d = 1e9; for (const q of S.near) { const dd = Math.hypot(q.x - P.x, q.z - P.z); if (dd < d) { d = dd; w = q; } } if (!w) return; S.swung = true;
    if (!w.blue) { w.blue = true; w.stillT = S.t; w.fig.eye.material.color.set('#58bfff'); w.fig.eye.scale.set(2.2, 3.2, 1); w.fig.setRim('#3f9bff', 1.25); }
    S.sw = { w, t: 0, fired: false, x0: w.x, z0: w.z }; },
  swingTick(S, dt) {
    const s = S.sw, w = s.w, P = Player; s.t += dt; if (s.t < 0.5) { const dx = P.x - s.x0, dz = P.z - s.z0, d = Math.hypot(dx, dz) || 1, k = Ease.outCubic(s.t / 0.5), reach = Math.max(0, d - 1.3); w.x = s.x0 + dx / d * reach * k; w.z = s.z0 + dz / d * reach * k; } w.face(P.x, P.z, dt, 10); // (it steps in through the crowd as it winds up) w.lookAt = new V3(P.x, P.y + 1.5, P.z);
    w.act = (e, out) => { const k = clamp01(s.t / 0.55), hit = clamp01((s.t - 0.55) / 0.12); out.lean = 0.2 * k - 0.1 * hit; out.rR = 0.3 + 0.25 * hit; out.aR = 1.6 - 1.4 * hit; out.yR = 0.5 * k - 0.3 * hit; out.rL = 0.25; out.aL = -0.6; out.yL = -0.2; out.roll = -0.2 * k; };
    if (s.t > 0.2 && !s.glinted) { s.glinted = true; const h = w.J.haR; FX.star(h.x, h.y, h.z, 0.9, { color: '#bfe6ff', life: 0.35 }); Sound.say('glintEnemy', { pan: panOf(w.x, w.z) }); }
    if (s.t > 0.55 && !s.fired) { s.fired = true; const h = w.J.haR, dx = P.x - h.x, dz = P.z - h.z, L = Math.hypot(dx, dz) || 1, sp = 14; Threats.proj({ x: h.x, y: P.y + 1.3, z: h.z, vx: dx / L * sp, vy: 0, vz: dz / L * sp, r: 0.3, kind: 'fist', dmg: 9, weight: 'medium', life: 0.35, color: '#bfe6ff' }); }
    if (s.t > 1.4) { w.act = (e, out) => this.dance(e, out); w.lookAt = null; S.sw = null; }
  },
  atBar() { return Math.abs(Player.x) < 9.5 && Player.z < -17 && Player.z > -27; },
  barReady(S) { if (!S.ready) { S.ready = true; if (!Net.guest_) Campaign.clock = Math.max(Campaign.clock, 87410); } if (!S.mid && !Net.guest_ && Campaign.clock >= 87420) this.midnight(S); }, // (the motor back on: ten seconds to 00:17, nothing to press)
  // ── beat 3, 00:17 (Storyboard, "The Attack": "The clock behind the bar turns to 00:17. A body lands on the table in front of them, split in
  // half ... The music turns into a horror track, keeping the same chorus. Screams fill the room, and all the lights go out. In the dark,
  // faint hits from nowhere. The lights flicker"). The body is a real one, cut by a blade above the counter, so it falls in the game's own
  // halves (enemies.js); the loudest beats, the landing and the lights going, are where the picture cuts (club_bodyland, club_horror)
  midnight(S) { if (S.mid) return; S.mid = true; S.mt = 0; S.phase = 'horror'; if (Net.host_) Net.send('ev', { t: 'pro', k: 'club', mid: 1 });
    if (!Net.guest_) { const P = Player, x = clamp(P.x + 1.4, -8, 8), z = -28, e = Enemies.spawn('dancer', x, z, { spawn: 'walk', leash: World.area }); if (e) { e.y = 3.2; e.vy = 0; e.onGround = false; S.bodyE = e; S.body = { x, z }; } } // (on the counter, a step to your side: the camera sees it past your back, HQ's gate)
    Dialogue.asides.length = 0; }, // (beat 2's last words cleared: the room is past talking)
  // the blood the storyboard wants ("Blood everywhere"): one call, the impact system's stain kind when it lands (HQ: dark red marks that
  // never cool, after the solo partner); until then nothing
  blood(at, dir, E) { if (typeof Impact !== 'undefined' && Impact.blood) Impact.blood(at, dir, E); },
  // the half that slides off the counter: past its front edge it leaves the cut's own fall (which keeps both halves at the counter's
  // height) and drops to the floor here, the same transform and clipping as enemies.js gives it; it goes back to the cut once it lies still
  slip(S, dt) {
    const c = S.cut; if (!c) return; const EDGE = -27.2;
    if (!S.slip && c.halves[1] && c.t > c.hold && c.halves[1].pivot.z + c.halves[1].off.z > EDGE) { S.slip = { h: c.halves.splice(1, 1)[0], t: 0 }; }
    const sl = S.slip; if (!sl || sl.done) return; const h = sl.h; sl.t += dt;
    h.v.y -= 22 * dt; h.off.addScaledVector(h.v, dt); if (h.pivot.y + h.off.y < 0.3) { h.off.y = 0.3 - h.pivot.y; h.v.y *= -0.25; h.v.x *= 0.6; h.v.z *= 0.6; h.w.multiplyScalar(0.5); }
    h.rot.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(h.w.x * dt, h.w.y * dt, h.w.z * dt)));
    const m = new THREE.Matrix4().makeTranslation(h.pivot.x + h.off.x, h.pivot.y + h.off.y, h.pivot.z + h.off.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(h.rot)).multiply(new THREE.Matrix4().makeTranslation(-h.pivot.x, -h.pivot.y, -h.pivot.z));
    h.grp.matrixAutoUpdate = false; h.grp.matrix.copy(m); h.grp.matrixWorldNeedsUpdate = true; for (let k = 0; k < h.locals.length; k++) { const wp = h.locals[k].clone().applyMatrix4(m); for (const mt of h.mats) mt.clippingPlanes[k].copy(wp); }
    if (sl.t > 2.5 && c.t > c.hold + 3.1) { sl.done = true; c.halves.push(h); } // (back only once the cut has settled: before, its fall would lift the half back to the counter)
  },
  midnightTick(S, dt) {
    S.mt += dt; const t = S.mt, P = Player;
    if (S.bodyE && t > 0.12) { const e = S.bodyE; S.bodyE = null; if (e.alive) { e.y = Math.max(e.y, 2.6); e.takeHit({ dmg: 9999, dir: [0, 1], power: 2, kind: 'slash' }); if (e.numT) { const i = HUD.texts.indexOf(e.numT); if (i >= 0) HUD.texts.splice(i, 1); } const c = Enemies.corpses[Enemies.corpses.length - 1]; // (no damage number over a body nobody hit)
      if (c && c.halves && c.halves.length > 1) { S.cut = c; c.halves[0].v.set(crand(-0.3, 0.3), 0, -0.4); c.halves[1].v.set(crand(-0.4, 0.4), 0.6, 2.3); } } } // (one half thrown toward you: it slides off the counter's front)
    this.slip(S, dt); // (cut once its body is a body: a few frames solved above the counter, so the halves fall from there)
    if (!S.landed && t > 0.55) { S.landed = true; Sound.say('club_bodyland', { pan: 0 }); if (S.body) { TownStructure.hit(S.body.x, 2.2, S.body.z, 1.0, 1.0); this.blood([S.body.x, 1.72, S.body.z], [0, -1, 0], 3); this.blood([S.body.x, 0.02, S.body.z + 1.1], [0, -1, 0], 2); } // (the bottles and lamps swept off; the blood: impact.js's stain kind, to come)
      Cam.addTrauma && Cam.addTrauma(0.35); if (S.body) for (let i = 0; i < 18; i++) FX.dust(S.body.x + crand(-0.6, 0.6), 0.9, S.body.z + crand(-0.4, 0.4), 1, { speed: 2.5, up: 1.5, color: '#7a1010' }); } // (the landing: the picture's first cut)
    if (!S.dark && t > 1.45) { S.dark = true; Sound.say('club_horror'); FX.blackout(4.6); for (let i = 0; i < 4; i++) Sound.say('club_scream', { pan: crand(-1, 1), k: 1 }); } // (the lights go: the second cut, the song's horror phase)
    if (S.dark && t < 5.9) { FX.dark = Math.max(FX.dark, 6.0 - t); // (held dark; the flickers lift it for a blink)
      for (const f of [2.6, 3.7, 4.6]) if (t > f && t - dt <= f) { FX.dark = 0; S.flickT = 0.16; for (let i = 0; i < 3; i++) this.blood([P.x + crand(-4, 4), 0.02, P.z + crand(-4, 4)], [0, -1, 0], 1.5); } // (each flicker reveals more of it)
      if (S.flickT > 0) { S.flickT -= dt; FX.dark = 0; }
      S.hitT = (S.hitT ?? 1.6) - dt; if (S.hitT <= 0 && P.state !== 'dead') { S.hitT = 0.6 + crand(0, 0.5); const a = crand(0, TAU); Sound.say('hit', { pan: Math.sin(a), soft: true }); Cam.addTrauma && Cam.addTrauma(0.12); P.hp = Math.max(P.hp - 2, 20); FX.dust(P.x + Math.sin(a) * 0.4, 1.2, P.z + Math.cos(a) * 0.4, 1, { speed: 1, color: '#c8c0c0' }); } } // (faint hits from nowhere)
    for (const w of S.near) { if (t > 0.9) { const dx = w.x - P.x || 0.1, dz = w.z - P.z, d = Math.hypot(dx, dz) || 1; w.act = null; w.step(dt, dx / d * 4.5, dz / d * 4.5, 6); if (t > 3) w.fig.setVisible(false); } } // (the crowd runs into the dark)
    if (t > 1) for (const m of S.mesh) m.visible = false;
    if (t > 6.1 && !S.waved && !Net.guest_) { S.waved = true; Campaign.clock = Math.max(Campaign.clock, 87420); Campaign.stage = 2; Campaign.wave(2); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); } // (until beat 4: the separation)
  },
  onFloor() { return Math.abs(Player.x) < 9.5 && Player.z > -19 && Player.z < 13 && Player.y < 1; },
  // the dance floor: HOLD F · MOTOR OFF (the implant lets go of your body), then the cups now and then, for the one parry
  floor(S, dt) {
    if (!this.motorOff && !Dialogue.offers.some((o) => o.id === 'motor')) Dialogue.offer({ id: 'motor', local: true, label: 'MOTOR OFF', near: () => this.onFloor() && !this.motorOff && Campaign.stage === 0 && this.scene && this.scene.phase === 'dance', enter: () => this.release() });
    if (!this.motorOff) return;
    S.cupT -= dt; if (S.cupT <= 0 && this.onFloor()) { S.cupT = 5 + crand(0, 4); this.cup(S); }
  },
  release() { this.motorOff = true; if (Net.connected) Net.send('ev', { t: 'pro', k: 'club', off: 1 }); Dialogue.aside([{ who: 'IMPLANT', text: 'MOTOR CONTROL · RELEASED' }, { who: Player.hero === 'clyde' ? 'VEE' : 'CLYDE', text: 'There you are.' }]); if (typeof Sound !== 'undefined' && Sound.say) Sound.say('club_motor'); }, // (written)
  // a cup or a can from the crowd, lobbed at you: a light thrown prop, the one parry's (rule 1); the first one named (the robot at fourteen's)
  cup(S) {
    const w = S.near[(S.cups * 5) % S.near.length], P = Player; if (!w) return; const T = 0.9, sx = w.x, sy = 1.5, sz = w.z, tx = P.x, ty = P.y + 1.35, tz = P.z, g = 9.8;
    const p = Threats.proj({ x: sx, y: sy, z: sz, vx: (tx - sx) / T, vy: (ty - sy) / T + 0.5 * g * T, vz: (tz - sz) / T, grav: g, r: 0.12, kind: 'cup', dmg: 2, weight: 'light', life: 3, color: '#ffcf86', size: S.cups % 2 ? [0.07, 0.12, 0.07] : [0.08, 0.1, 0.08] });
    S.cups++; if (S.cups === 1) Prompt.show(`${Touch.on ? 'PARRY' : Input.label('parry')} · A CUP`, { dur: 1.4 });
  },
};
// the weapons away while the motor is off and nothing real is fighting (HQ's gate, 2026-10-26: "Nobody dances with a drawn blade"): Vee's blade
// home in its scabbard (her motion pass's grip, the sheathe it already has), Clyde's guns out of his hands (as when he lifts something, heavy.js);
// a cut draws again as it always does; the cup is parried by the hand. Your partner's the same, from the link's word of their motor
Club.away = function (e) { return !!this.scene && (e === Player ? this.motorOff : e === Partner && this.partnerOff) && !Enemies.list.some((q) => q.alive) && e.state !== 'attack'; };
{ const u0 = VeeMove.update; VeeMove.update = function (P, dt) { const r = u0.call(this, P, dt); if (Club.away(P) && P.vGrip) { const m = this.st(P); if (P.vGrip === VG.SHEATH) { if (m.tr && m.tr.to !== VG.SHEATH) m.tr = null; } else if (!m.tr || m.tr.to !== VG.SHEATH) this.grip(P, VG.SHEATH, 'sheathe'); } return r; }; }
{ const r0 = R.render; R.render = function () { for (const e of [Player, Partner]) if (e && e.fig && e.fig.guns && Club.away(e)) for (const k in e.fig.guns) e.fig.guns[k].visible = false; return r0.apply(this, arguments); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'club') { if (m.mid) { if (Club.scene) Club.midnight(Club.scene); return; } if (m.ph) { if (Club.scene && Club.scene.phase === 'dance') Club.turn(Club.scene); } else Club.partnerOff = !!m.off; return; } return n0.call(this, m); }; }

// the objective and the bar's action follow the beats: the bar's wait only once the motor is back on
{ const o0 = Campaign.objective; Campaign.objective = function () { const S = Club.scene; if (S && Club.active() && this.stage === 0) { if (S.mid) return ''; if (S.phase === 'wrong') return Club.motorOff ? 'Get to the bar. Get your body back.' : 'Stay by the bar.'; return 'The dance floor.'; } return o0.call(this); }; }
{ const a0 = Campaign.action; Campaign.action = function () { const S = Club.scene; if (S && Club.active() && this.stage === 0) return ''; return a0.call(this); }; } // (the bar's wait is the clock now: nothing to press)

// the dance rides each hero's own pose hook (player.js calls it just before the rig is solved), so the real body, its parry, stay yours
for (const id of Object.keys(HEROES)) { const H = HEROES[id], p0 = H.pose; H.pose = function (e, pose, dt) { if (p0) p0.call(this, e, pose, dt); Club.heroDance(e, pose, dt); }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Club.tick(dt); } catch (e) { console.warn('club', e); } return t0.call(this, dt); }; }
