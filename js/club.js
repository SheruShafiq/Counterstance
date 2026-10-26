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
    for (const w of S.near) { w.step(dt, 0, 0, 4); w.update(dt); }
    { const F = S.far, s = this.songAt(S.t); for (let i = 0; i < F.F; i++) { const [x, y, z, ph, sc] = F.at[i], b = Math.abs(Math.sin((s.beat + ph) * TAU)) * 0.07; F.m.makeScale(sc, sc, sc).setPosition(x, y + b, z); F.inst.setMatrixAt(i, F.m); F.heads.setMatrixAt(i, F.m); } F.inst.instanceMatrix.needsUpdate = F.heads.instanceMatrix.needsUpdate = true; }
    if (Campaign.stage === 0 && Game.state === 'play') this.floor(S, dt);
  },
  onFloor() { return Math.abs(Player.x) < 9.5 && Player.z > -19 && Player.z < 13 && Player.y < 1; },
  // the dance floor: HOLD F · MOTOR OFF (the implant lets go of your body), then the cups now and then, for the one parry
  floor(S, dt) {
    if (!this.motorOff && !Dialogue.offers.some((o) => o.id === 'motor')) Dialogue.offer({ id: 'motor', local: true, label: 'MOTOR OFF', near: () => this.onFloor() && !this.motorOff && Campaign.stage === 0, enter: () => this.release() });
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
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'club') { Club.partnerOff = !!m.off; return; } return n0.call(this, m); }; }

// the dance rides each hero's own pose hook (player.js calls it just before the rig is solved), so the real body, its parry, stay yours
for (const id of Object.keys(HEROES)) { const H = HEROES[id], p0 = H.pose; H.pose = function (e, pose, dt) { if (p0) p0.call(this, e, pose, dt); Club.heroDance(e, pose, dt); }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Club.tick(dt); } catch (e) { console.warn('club', e); } return t0.call(this, dt); }; }
