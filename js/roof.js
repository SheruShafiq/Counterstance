'use strict';
// ─── Counterstance · the roof, Day 3 00:17 (CS-030; the Storyboard's "[Day 3 · 00:12-00:17] The roof") ─────────────────────────────────
// "00:17. The roof comes off. Noor, eyes blue, on the next roof, her two drones and a swarm of the taken behind her. The collapse throws Vee:
// she starts the fight near death. Clyde starts with 20 Weight banked through the military module, which teaches Counter tiers above 1."
// The place is the world-look lane's (town.js's Roof: its spawns, Roof.giveWay); this is the scene on it, played (HQ's GO, 2026-10-29):
//   · the arrival: Vee at 15% health, down among the debris, up in 1.5 s by herself; Clyde's 20 Weight (Combat.debt: solo the one pool),
//     the module's tiers granted (Unlocks: thunderclap, the storyboard over the table for Clyde) with the implant's aside; the storyboard's
//     exchange as asides, "...Good call." on the first Counter that lands, either hero's.
//   · the fight: Noor on her pad with her pair (boss.js's 'noor'), a few of Drones' swarm from beyond her roof, the taken in waves from the
//     lower roofs (Campaign.moreWaves while more are coming: the music holds its bed).
//   · Noor's second phase: the floor gives way under Clyde (Roof.giveWay), he hangs at the edge; Vee's HOLD F, "Give me your hand", hauls
//     him (solo as Clyde, the stand-in comes); no catch in 8 s and he climbs out himself (rule 6). Nothing said about it being the last.
//   · the drone's clip (Boss.on('noor', 'clip')): Vee down out cold and the oath armed (Oath.arm); three of the taken at Clyde's back; her
//     body parries for him (oath.js, its own rule). Noor down: her drones drop out of the air, the taken go down; over Vee as she comes round.
// Co-op: the host runs the fight and its beats and sends them ('pro' events, k 'roof'); each machine places and poses its own hero.
const ROOFT = { WAIT: 173520, T: 173820 }; // (Day 3 00:12, 00:17)
const Rooftop = {
  scene: null,
  beat() { return typeof Campaign !== 'undefined' && Game.mode === 'campaign' && !Campaign.explore && Campaign.place === 'roof' && typeof Roof !== 'undefined' ? 'roof' : null; },
  send(o) { if (Net.connected) Net.send('ev', { t: 'pro', k: 'roof', ...o }); },
  vee() { return Player.hero === 'vee' ? Player : Net.connected && Partner.here ? Partner : this.scene && this.scene.mate; },
  clyde() { return Player.hero === 'clyde' ? Player : Net.connected && Partner.here ? Partner : this.scene && this.scene.mate; },
  tick(dt) {
    if (!this.beat()) { if (this.scene) this.leave(); return; }
    if (!this.scene || this.scene.serial !== Campaign.entry) this.enter();
    const S = this.scene; S.T += dt; this.run(S, dt); for (const k of S.kids) k.update(dt);
  },
  enter() {
    this.leave(); const S = this.scene = { serial: Campaign.entry, T: 0, kids: [], f: { ph: 'rise', q: [], wave: 0, put: [] }, mate: null }, f = S.f, P = Player, at = Roof.at[P.hero] || Roof.at.vee;
    P.x = at[0]; P.y = at[1]; P.z = at[2]; P.vx = P.vy = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0;
    if (P.hero === 'vee') { P.hp = Math.max(1, Math.round(P.maxHp * 0.15)); f.riseT = 1.5; } // (thrown by the collapse: "getting up, bleeding")
    if (P.hero === 'clyde' || !Net.connected) Combat.debt = Math.max(Combat.debt || 0, 20); // (the module's bank; solo the stand-in's pool is the same one, CS-033)
    if (!Net.connected && P.hero === 'vee' && typeof Partner.local !== 'undefined' && !Partner.local.active) { f.local = true; Partner.local.on(); } // (solo as Vee the story brings the stand-in Clyde for the roof, the oath's beat needing him: HQ, rule 6; handed back after)
    else if (!Net.connected) { const o = P.hero === 'clyde' ? 'vee' : 'clyde', a = Roof.at[o]; S.mate = new Kid(o, 'adult', { x: a[0], y: a[1], z: a[2], yaw: Math.PI, world: true }); S.kids.push(S.mate); } // (solo: the other one, beside you)
    if (Game.banner) Game.banner.text = 'THE ROOF';
    if (!Net.guest_) {
      for (const id of ['flameDance', 'thunderclap']) if (typeof Unlocks !== 'undefined') Unlocks.grant(id); // (the module teaches Counter tiers above 1: HQ, the storyboard wins for Clyde here)
      const n = Roof.at.noor, N = f.noor = Enemies.spawn('ronin', n[0], n[2], { bossId: 'noor', boss: true }); N.y = n[1]; N.cooldown = 3; for (const d of N.pair || []) d.y = N.y + 1.9;
      const sw = Roof.at.swarm; f.swarm = Drones.swarm(typeof Touch !== 'undefined' && Touch.on ? 2 : 3, sw[0], sw[2], { owner: N, y: sw[1] });
      const co = Net.connected, spots = Roof.at.takenRoof || Roof.at.taken; f.q = Array.from({ length: co ? 14 : 10 }, (_, i) => ({ s: spots[i % spots.length], kind: ['ronin', 'gunner', 'ronin', 'brute'][i % 4] })); f.cap = co ? 6 : 4; // (over the home roof's parapet, as if they'd climbed it)
      for (const d of [...(N.pair || []), ...f.swarm]) d.cooldown = rand(3.5, 5); f.waveT = 2.5; Campaign.moreWaves = true; Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true);
    }
    if (P.hero === 'clyde') Dialogue.aside([{ who: 'IMPLANT', text: 'MODULE BANK · 20 WEIGHT · COUNTER TIERS 2-3' }], {}, true); // (written; Clyde's own)
  },
  leave() { const S = this.scene; if (!S) return; this.scene = null; if (S.f.tok0 != null) Combat.tokens.meleeBonus = S.f.tok0; this.holeOut(S); if (S.f.local && typeof Partner.local !== 'undefined' && Partner.local.active) Partner.local.off(); for (const k of S.kids) k.dispose(); if (typeof Oath !== 'undefined' && Oath.test === S.mate) Oath.test = null; Dialogue.drop('hand'); },
  // one wave spawn: a taken on its lower roof, its height set (the spawn starts at the street)
  take(S, it) { const [x, y, z] = it.s, e = Enemies.spawn(it.kind, x, z, { spawn: 'walk' }); e.y = y; e.cooldown = rand(0.8, 1.6); return e; },
  run(S, dt) {
    const f = S.f, P = Player;
    { const H = Roof.home; if (H && P.y > H.y - 1.5 && (P.state === 'hurt' || P.state === 'stumble')) { const x = clamp(P.x, H.x0 + 0.3, H.x1 - 0.3), z = clamp(P.z, H.z0 + 0.3, H.z1 - 0.3); if (x !== P.x) { P.x = x; P.vx = 0; } if (z !== P.z && P.z > H.z0 - 3) { P.z = z; P.vz = 0; } } } // (a blow's knockback hops the hero: on the roof it never carries them over the parapet)
    // fallen into the street: back on the home roof, never a lost fight
    if (P.y < 4 && P.state !== 'dead') { f.lowT = (f.lowT || 0) + dt; if (f.lowT > 1.5 && !f.cutT) { f.cutT = 0.15; ProUI.fade(1); } } else f.lowT = 0;
    if (f.cutT > 0) { f.cutT -= dt; if (f.cutT <= 0) { const a = [Roof.at[P.hero], Roof.at.vee, Roof.at.clyde, ...(Roof.at.takenRoof || [])].find((q) => q && World.groundAt(q[0], q[2], q[1] + 1) > q[1] - 0.5) || Roof.at[P.hero] || Roof.at.vee; P.x = a[0]; P.y = a[1]; P.z = a[2]; P.vx = P.vy = P.vz = 0; f.lowT = 0; f.cutT = 0; ProUI.fade(0); } } // (a cut: to black, the hero on their spot, back: HQ, 2026-10-29)
    if (f.riseT > 0) { f.riseT -= dt; P.vx = P.vz = 0; if (f.riseT <= 0 && !f.said) this.exchange(S); }
    else if (!f.said && f.ph === 'rise' && S.T > 1.6) this.exchange(S);
    if (f.noorB && S.T - f.endT < 8) FX.keyLight(f.noorB.x + 0.8, f.noorB.y + 2.0, f.noorB.z + 1.4, 0.85, '#bfe6ff'); // (her fall seen in the roof's light)
    if (S.mate) this.mateTick(S, dt);
    if (!Net.guest_) this.hostTick(S, dt);
    if (f.hang) this.hangTick(S, dt);
    if (f.clipped && !f.oathDone && Player.hero === 'clyde') this.oathWatch(S, dt);
    if (f.ph === 'done' && f.endT != null && S.T - f.endT > 8 && !f.worksOffer) { f.worksOffer = true; Dialogue.offer({ id: 'works', local: true, label: 'TO THE WORKS', near: () => true, enter: () => { if (Net.guest_) this.send({ a: 'works' }); else this.toWorks(); } }); } // (written; the 00:50 flight on the cycle goes here when it lands)
    if (!f.gave && Roof.panel && !Roof.panel.alive) { const E = Roof.edge, P = Player; if (P.x > E[0][0] - 0.4 && P.x < E[1][0] + 0.4 && P.z > E[0][2] - 2.4 && P.z < E[0][2] + 0.3 && P.hero === 'clyde') this.giveWay(S); else f.gave = true; } // (the panel gone some other way: Clyde over it hangs at the edge, the same catch, never a fall)
  },
  // the storyboard's exchange, as asides (the fight is on: never a held talk)
  exchange(S) { const f = S.f; f.said = true; f.ph = 'fight'; if (Net.guest_) return; Dialogue.aside([{ who: 'VEE', text: 'Where\'d you get all that energy?' }, { who: 'CLYDE', text: 'The module. It\'s got a bank.' }, { who: 'VEE', text: 'That\'s not compatible with you!' }, { who: 'CLYDE', text: 'It\'s compatible enough!' }]); },
  counter() { const S = this.scene; if (!S || S.f.goodCall) return; if (Net.guest_) { this.send({ a: 'ctr' }); return; } S.f.goodCall = true; Dialogue.aside([{ who: 'VEE', text: '...Good call.' }]); },
  hostTick(S, dt) {
    const f = S.f; for (const p of f.put) if (!p.done && S.T >= p.at) { p.done = true; if (p.e.alive) p.e.putDown([0, 0]); }
    { const N = f.noor, D = Roof.depot; if (N && N.alive && D) { N.x = clamp(N.x, D.x0 + 0.4, D.x1 - 0.4); N.z = clamp(N.z, D.z0 + 0.4, D.z1 - 1.5); if (N.y < D.y) { N.y = D.y; N.vy = Math.max(0, N.vy || 0); } } } // (Noor keeps her depot: she directs from there, and a ronin's jump would carry her over the gap into the street: CS-029's run)
    if (f.ph !== 'fight') return;
    const alive = Enemies.list.filter((e) => e.alive && e.type !== 'drone' && e !== f.noor).length;
    while (f.q.length && alive + f.wave < f.cap && (f.waveT = (f.waveT || 0) - dt) <= 0) { this.take(S, f.q.shift()); f.wave++; f.waveT = 0.6; }
    f.wave = 0; Campaign.moreWaves = !!(f.q.length || (f.noor && f.noor.alive));
  },
  // the stand-in (solo): stays by you, out of the blows; down, it lies (the oath's body)
  mateTick(S, dt) {
    const m = S.mate, f = S.f, P = Player; if (m.out) return; if (f.hang && f.hang.who === m) return;
    const tx = P.x + 2.2, tz = P.z + 1.6, dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz); if (f.catching) return;
    if (d > 0.6) m.step(dt, dx / d * Math.min(4, d * 2), dz / d * Math.min(4, d * 2), 6); else m.face(f.noor ? f.noor.x : 0, f.noor ? f.noor.z : -14, dt, 3);
  },
  // ── the floor gives way under Clyde (Noor's phase 1, her pair cut down): he hangs at the edge; Vee hauls him ──
  giveWay(S) {
    const f = S.f; if (f.gave) return; f.gave = true; const E = Roof.giveWay(), a = E[0], b = E[1], C = this.clyde(); if (!C) return;
    const t = clamp01(((C.x - a[0]) * (b[0] - a[0])) / ((b[0] - a[0]) ** 2 || 1)), x = a[0] + (b[0] - a[0]) * t;
    f.hang = { who: C, x, y: a[1] - 1.85, z: a[2] - 0.28, T: 0, edge: a[1] }; this.holeLight(S, x, a[1], a[2]); if (!Net.guest_) this.send({ a: 'hang', x: f.hang.x, z: f.hang.z, y: f.hang.y, edge: a[1] });
    if (C === Player) { Dialogue.asides.length = 0; Dialogue.aside([{ who: 'CLYDE', text: 'Vee—' }], {}, true); } // (written; the moment's own line, ahead of any queued)
  },
  hangTick(S, dt) {
    const f = S.f, H = f.hang, C = H.who; H.T += dt; FX.keyLight(H.x, H.y - 1.4, H.z - 0.7, 1.0, '#ffb070'); // (the room's warm light up through the hole on his hands and face: lit and readable at play distance, HQ's gate)
    if (C === Player) { const P = Player; shot(new THREE.Vector3(H.x + 0.7, H.edge + 1.7, H.z + 1.5), new THREE.Vector3(H.x, H.edge - 0.5, H.z - 0.2), H.T < 0.2 ? 1.2 : 2.5, -8); P.x = H.x; P.z = H.z; P.y = H.y; P.vx = P.vz = P.vy = 0; P.onGround = true; if (H.T > 8 && !H.climbOffer) { H.climbOffer = true; Prompt.show(`${Input.label('jump')} · CLIMB`, { dur: 4 }); } if (H.T > 8 && Input.pressed && Input.pressed.has && Input.pressed.has('Space')) this.haul(S); } // (rule 6: no catch in 8 s, he climbs out himself)
    else if (C === S.mate) { C.x = H.x; C.z = H.z; C.y = H.y; }
    const V = this.vee();
    if (V === Player && !f.handOffer) { f.handOffer = true; Dialogue.offer({ id: 'hand', local: true, label: 'GIVE ME YOUR HAND', near: () => !!f.hang && Math.hypot(Player.x - f.hang.x, Player.z - (f.hang.z + 0.9)) < 2.2, enter: () => { this.haul(S); this.send({ a: 'haul' }); } }); } // (written)
    if (V === S.mate && !f.catching) { f.catching = true; f.catchT = 0; }
    if (f.catching && V === S.mate) { f.catchT += dt; const tx = H.x, tz = H.z + 0.95, dx = tx - V.x, dz = tz - V.z, d = Math.hypot(dx, dz); if (d > 0.3) V.step(dt, dx / d * 4, dz / d * 4, 8); else { V.face(H.x, H.z, dt, 6); if (!f.reachT) f.reachT = f.catchT; if (f.catchT - f.reachT > 0.9) this.haul(S); } }
  },
  // the hole lit from below while he hangs (a practical of the town's light: the hole's sides, the edge, the room under it)
  holeLight(S, x, y, z) { const f = S.f; if (f.holeL) return; f.holeL = { x, y: y - 2.2, z: z - 1.0, r: 7, color: '#ffb070', parent: { alive: true } }; TownArt.lights.push(f.holeL); },
  holeOut(S) { const f = S.f; if (!f.holeL) return; TownArt.lights = TownArt.lights.filter((l) => l !== f.holeL); f.holeL = null; },
  haul(S) {
    const f = S.f, H = f.hang; if (!H) return; f.hang = null; f.lastHang = H; this.holeOut(S); if (H.who === Player) Cam.cine = null; f.catching = false; Dialogue.drop('hand'); const C = H.who; // (the composed hang shot glides back to his own camera)
    if (C === Player) { Player.y = H.edge + 0.05; Player.z = H.z + 1.2; Player.vy = 3; Player.onGround = false; Prompt.cur = null; } else if (C === S.mate) { C.y = H.edge; C.z = H.z + 1.2; }
    Sound.say('pickup'); if (Roof.seal) Roof.seal(); if (!Net.guest_) this.send({ a: 'haul' }); // (the hole's back rim up, on every peer: CS-029)
  },
  // ── the clip: a drone's dive lands on Vee; out cold, the oath armed; three of the taken at Clyde's back ──
  clip(S) {
    const f = S.f; if (f.clipped) return; f.clipped = true; const V = this.vee();
    if (V === Player) { if (Net.connected) { Player.die(); f.vOut = true; } else { Player.windedT = Math.max(Player.windedT || 0, 1.8); } } // (solo as Vee there's no one to stand over her: the clip staggers; the oath's beat needs Clyde)
    else if (V === S.mate) { f.vOut = true; const C = this.clyde(); if (C) { V.x = C.x - Math.sin(C.yaw || 0) * 0.85; V.z = C.z - Math.cos(C.yaw || 0) * 0.85; V.y = C.y; } V.out = true; V.oathSide = 'side'; if (typeof Oath !== 'undefined') Oath.test = V; } // (down at his back, between him and the three: their blows at him cross her reach)
    if (!Net.guest_) { if (typeof Oath !== 'undefined') Oath.arm(); this.send({ a: 'clip' }); const C = this.clyde(); f.three = []; f.tok0 = Combat.tokens.meleeBonus; Combat.tokens.meleeBonus = f.tok0 + 3; if (C) { const back = [Math.sin(C.yaw || 0), Math.cos(C.yaw || 0)]; for (let i = 0; i < 3; i++) { const e = Enemies.spawn(['ronin', 'ronin', 'gunner'][i], C.x - back[0] * (1.8 + i * 0.4) + (i - 1) * 1.1, C.z - back[1] * (1.8 + i * 0.4), {}); e.y = C.y; e.cooldown = 0.1 + i * 0.45; if (C === Partner) e.tgt = C; f.three.push(e); } } }
  },
  // the oath ends when he can turn: Clyde facing the ones at his back (within 60 degrees), or none of them left within 5 m (HQ's gate:
  // "a held breath, then he fights": three to eight parries, the last as he turns). Judged on Clyde's machine, sent to the other
  oathWatch(S, dt) {
    const f = S.f, P = Player; f.oathT = (f.oathT || 0) + dt; if (f.oath0 == null && typeof Oath !== 'undefined') f.oath0 = Oath.count; const list = Net.guest_ && Net.remote ? [...Net.remote.values()] : Enemies.list;
    const near = (f.three && f.three.length ? f.three : list).filter((e) => e.alive && e.type !== 'drone' && !(e.boss && e.boss.id === 'noor') && Math.hypot(e.x - P.x, e.z - P.z) < 5); // (the three sent at his back, where this machine spawned them; else whoever's close)
    if (!near.length) { if (f.oathT > 1) this.oathEnd(S, true); return; }
    const cx = near.reduce((a, e) => a + e.x, 0) / near.length, cz = near.reduce((a, e) => a + e.z, 0) / near.length, d = Math.hypot(cx - P.x, cz - P.z) || 1;
    if (((typeof Oath !== 'undefined' ? Oath.count : 0) - (f.oath0 ?? 0) >= 3 || f.oathT > 6) && (Math.sin(P.yaw) * (cx - P.x) + Math.cos(P.yaw) * (cz - P.z)) / d > Math.cos(Math.PI / 3)) this.oathEnd(S, true); // (a held breath first: their first blows are the body's)
  },
  oathEnd(S, mine) { const f = S.f; if (f.oathDone) return; f.oathDone = true; if (f.tok0 != null) { Combat.tokens.meleeBonus = f.tok0; f.tok0 = null; } if (mine) this.send({ a: 'oathEnd' }); },
  // on to the works at 01:40 (until the cycle's flight lands between)
  toWorks() { if (Net.guest_) return; Campaign.start({ v: 1, place: 'works', stage: 5, clock: 178800, explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath }); },
  // Noor down: "Her drones drop out of the air"; the taken with her; over Vee as she comes round
  noorDown(S) {
    const f = S.f; if (f.ph === 'done') return; f.ph = 'done'; Campaign.moreWaves = false; { const N = f.noor, D = Roof.depot; if (N && D) { N.y = D.y; N.vy = 0; N.z = Math.min(N.z, D.z1 - 1.5); } } // ("Noor goes down": on her depot's floor, in its light, not hung in the air where a jump left her)
    for (const e of Enemies.list) if (e.alive && e.type === 'drone') e.die({ dir: [0, 0], kind: 'recoil', power: 0.3 });
    Enemies.list.filter((e) => e.alive).forEach((e, i) => f.put.push({ e, at: S.T + 0.3 + i * 0.15 }));
    f.endT = S.T; const N = f.noor; if (N) this.noorBody(S, N.x, N.y, N.z, N.yaw, N); this.send({ a: 'done', x: N && r3(N.x), y: N && r3(N.y), z: N && r3(N.z), yaw: N && r3(N.yaw) });
    if (f.vOut || (Net.connected && !Net.guest_)) setTimeout(() => { const s = this.scene; if (s && s.f.ph === 'done' && !Net.guest_) { Dialogue.asides.length = 0; } if (s && s.f.ph === 'done' && !Net.guest_) Dialogue.aside([{ who: 'CLYDE', text: 'You were out. You were out and you still—' }, { who: 'VEE', text: 'Told you. Works both ways.' }]); }, 2600);
    if (S.mate && S.mate.out) setTimeout(() => { if (S.mate) { S.mate.out = false; if (typeof Oath !== 'undefined' && Oath.test === S.mate) Oath.test = null; } }, 2200); // (she comes round)
    Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true);
  },
  // her body: on her knees, then down, the blue gone out of her eyes (Hal's way at 18:17: the scene's own body, the enemy's hidden)
  noorBody(S, x, y, z, yaw, N) {
    const f = S.f; if (f.noorB || x == null) return; if (N && N.fig) N.fig.setVisible(false); if (!N && Net.remote) for (const e of Net.remote.values()) if (e.boss && e.boss.id === 'noor' && e.fig) e.fig.setVisible(false);
    const W = f.noorB = new Walker('noor', { x, y, z, yaw, rim: '#7fd8ff' }); if (W.fig.eye) W.fig.eye.material.color.set('#6b3f22'); f.endT = f.endT ?? S.T;
    W.act = (e, out) => { const t = S.T - f.endT; copyPose(A.KNEEL, out); out.lean = (out.lean || 0) + 0.2; if (t > 0.5) KP.facedown(e, out, clamp01((t - 0.5) / 0.8)); }; S.kids.push(W);
  },
  net(m) {
    const S = this.scene; if (!S) return; const f = S.f;
    if (m.a === 'ctr') this.counter(); else if (m.a === 'hang') { const C = this.clyde(); if (C) { f.gave = true; f.hang = { who: C, x: m.x, y: m.y, z: m.z, T: 0, edge: m.edge }; this.holeLight(S, m.x, m.edge, m.z + 0.28); } }
    else if (m.a === 'haul') { if (f.hang) this.haul(S); } else if (m.a === 'clip') this.clip(S); else if (m.a === 'oathEnd') this.oathEnd(S, false); else if (m.a === 'works') this.toWorks(); else if (m.a === 'done') { f.ph = 'done'; Campaign.moreWaves = false; f.endT = S.T; this.noorBody(S, m.x, m.y, m.z, m.yaw, null); }
  },
  // the heroes' own bodies: Clyde hanging by his hands at the edge
  pose(e, p, dt) { const S = this.scene, H = S && S.f.hang; if (!H || H.who !== e) return; p.rL = p.rR = 0.12; p.aL = -0.35; p.aR = 0.35; p.yL = p.yR = 0.62; p.lean = (p.lean || 0) - 0.05; p.hdP = (p.hdP || 0) - 0.3; },
};
// the roof is a story place from Day 3 00:12 (day2.js's yard and ring, the same way: clean() knows only the first places)
{ const c0 = Campaign.clean; Campaign.clean = function (s) { if (s && s.place === 'roof' && !s.explore && s.clock >= ROOFT.WAIT) { const r = c0.call(this, { ...s, explore: true }); return r && { ...r, explore: false }; } return c0.call(this, s); }; }
// the hooks: Noor's phase 1 (her pair cut down) opens the floor under Clyde; a dive landing on Vee is the clip; her death ends it
Boss.on('noor', 1, () => { const S = Rooftop.scene; if (S && !Net.guest_) Rooftop.giveWay(S); });
// her second phase (worn down, she whistles two more in): one of her drones is sent at Vee, so the clip comes in every run (a stand-in included: Drones.dive takes any figure)
Boss.on('noor', 2, () => { const S = Rooftop.scene; if (!S || Net.guest_ || S.f.clipped) return; const V = Rooftop.vee(), N = S.f.noor, d = Enemies.list.find((e) => e.alive && e.type === 'drone' && e.owner === N && e.state !== 'attack') || Enemies.list.find((e) => e.alive && e.type === 'drone'); if (V && d) { d.cooldown = 0; Drones.dive(d, V); } });
Boss.on('noor', 'clip', (d, o) => { const S = Rooftop.scene, h = o && o.hero; if (S && h && (h === Rooftop.vee() || h.hero === 'vee' || h === 'vee')) Rooftop.clip(S); }); // (the hook names the one hit: the hero's entity)
{ const k0 = Game.onEnemyKilled; Game.onEnemyKilled = function (e) { const r = k0.apply(this, arguments); try { const S = Rooftop.scene; if (S && !Net.guest_ && e && ((e.boss && e.boss.id === 'noor') || e.bossId === 'noor')) Rooftop.noorDown(S); } catch (err) { console.warn('roof', err); } return r; }; }
// the oath's parries end with its moment (oathEnd): Vee stays out cold, her body still
{ const t0 = Oath.take; Oath.take = function (s) { const S = Rooftop.scene; if (S && S.f.oathDone) return false; return t0.call(this, s); }; }
{ const sc = Game.startCounter; Game.startCounter = function (...a) { const r = sc.apply(this, a); try { if (Rooftop.scene && Rooftop.scene.f.ph === 'fight') Rooftop.counter(); } catch (err) { console.warn('roof', err); } return r; }; }
for (const id of Object.keys(HEROES)) { const H = HEROES[id], p0 = H.pose; H.pose = function (e, pose, dt) { if (p0) p0.call(this, e, pose, dt); if (e === Player) Rooftop.pose(e, pose, dt); }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Rooftop.tick(dt); } catch (e) { console.warn('roof', e); } return t0.call(this, dt); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'roof') { Rooftop.net(m); return; } return n0.call(this, m); }; }
{ const o0 = Campaign.objective; Campaign.objective = function () { if (Rooftop.beat()) { const f = Rooftop.scene && Rooftop.scene.f; return f && f.hang && f.hang.who !== Player ? 'Clyde. Get to him.' : f && f.ph === 'done' ? '' : 'Noor.'; } return o0.apply(this, arguments); }; } // (written)
