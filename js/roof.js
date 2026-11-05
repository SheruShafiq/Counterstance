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
const ROOFT = { WAIT: 173520, T: 173820, PAST: 173910 }; // (Day 3 00:12, 00:17; a save at 00:18:30 or later is past Noor: noorDown writes it so)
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
    const retry = this.retryNext; this.retryNext = false; Dialogue.asides.length = 0; // (the playthrough lane, 2026-11-01: a retry's asides stacked on the last one's)
    if (Campaign.clock >= ROOFT.PAST) return this.enterPast(); // (Continue from the save Noor down writes: past the fight, the way down open)
    this.leave(); this.lip(true); const S = this.scene = { serial: Campaign.entry, T: 0, kids: [], f: { ph: 'rise', q: [], wave: 0, put: [], retry }, mate: null }, f = S.f, P = Player, at = Roof.at[P.hero] || Roof.at.vee;
    P.x = at[0]; P.y = at[1]; P.z = at[2]; P.vx = P.vy = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0;
    if (P.hero === 'vee') { P.hp = Math.max(1, Math.round(P.maxHp * (retry ? 0.5 : 0.15))); f.riseT = retry ? 0.6 : 1.5; } // (thrown by the collapse: "getting up, bleeding"; a retry at half (the playthrough lane: 15% into six of them again was a wall, ~40 deaths for the bot), the tension kept)
    if (P.hero === 'clyde' || !Net.connected) Combat.debt = Math.max(Combat.debt || 0, 20); // (the module's bank; solo the stand-in's pool is the same one, CS-033)
    if (!Net.connected && P.hero === 'vee' && typeof Partner.local !== 'undefined' && !Partner.local.active) { f.local = true; Partner.local.on(); } // (solo as Vee the story brings the stand-in Clyde for the roof, the oath's beat needing him: HQ, rule 6; handed back after)
    else if (!Net.connected) { const o = P.hero === 'clyde' ? 'vee' : 'clyde', a = Roof.at[o]; S.mate = new Kid(o, 'adult', { x: a[0], y: a[1], z: a[2], yaw: Math.PI, world: true }); S.kids.push(S.mate); } // (solo: the other one, beside you)
    if (Game.banner) Game.banner.text = 'THE ROOF';
    { const H = Roof.home; for (const n of TownStructure.nodes) if (n && n.alive && n !== Roof.panel && n.x > H.x0 - 0.5 && n.x < H.x1 + 0.5 && n.z > H.z0 - 0.5 && n.z < H.z1 + 0.5 && n.y < H.y && n.h <= 0.35) n.hold = true; } // (the floor they fight on holds, its slabs only: the parapets still break to a blow, as ever; only the weak panel goes, by the story's call)
    if (!Net.guest_) {
      for (const id of ['flameDance', 'thunderclap']) if (typeof Unlocks !== 'undefined') Unlocks.grant(id); // (the module teaches Counter tiers above 1: HQ, the storyboard wins for Clyde here)
      const n = Roof.at.noor, N = f.noor = Enemies.spawn('ronin', n[0], n[2], { bossId: 'noor', boss: true }); N.y = n[1]; N.cooldown = 3; for (const d of N.pair || []) d.y = N.y + 1.9;
      const sw = Roof.at.swarm; f.swarm = Drones.swarm(typeof Touch !== 'undefined' && Touch.on ? 2 : 3, sw[0], sw[2], { owner: N, y: sw[1] });
      const co = Net.connected, spots = Roof.at.takenRoof || Roof.at.taken; f.q = Array.from({ length: co ? 14 : 10 }, (_, i) => ({ s: spots[i % spots.length], kind: ['ronin', 'gunner', 'ronin', 'brute'][i % 4] })); f.cap = co ? 6 : 4; // (over the home roof's parapet, as if they'd climbed it)
      for (const d of [...(N.pair || []), ...f.swarm]) d.cooldown = rand(3.5, 5); f.waveT = 2.5; Campaign.moreWaves = true; Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true);
    }
    if (P.hero === 'clyde') Dialogue.aside([{ who: 'IMPLANT', text: 'MODULE BANK · 20 WEIGHT · COUNTER TIERS 2-3' }], {}, true); // (written; Clyde's own)
  },
  // Continue from Noor down (the save at 00:18:30): her body on her depot, the fight over, the house open under the torn corner; the stand-in beside you
  enterPast() {
    this.leave(); this.lip(true); const S = this.scene = { serial: Campaign.entry, T: 10, kids: [], f: { ph: 'done', q: [], wave: 0, put: [], said: true, endT: 0, fall: { done: true }, two: { done: true }, up: true, past: true }, mate: null }, P = Player, at = Roof.at[P.hero] || Roof.at.vee;
    P.x = at[0]; P.y = at[1]; P.z = at[2]; P.vx = P.vy = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0; Campaign.moreWaves = false;
    if (!Net.connected) { const o = P.hero === 'clyde' ? 'vee' : 'clyde', a = Roof.at[o]; S.mate = new Kid(o, 'adult', { x: a[0], y: a[1], z: a[2], yaw: Math.PI, world: true }); S.kids.push(S.mate); }
    if (Game.banner) Game.banner.text = 'THE ROOF';
    { const H = Roof.home; for (const n of TownStructure.nodes) if (n && n.alive && n !== Roof.panel && n.x > H.x0 - 0.5 && n.x < H.x1 + 0.5 && n.z > H.z0 - 0.5 && n.z < H.z1 + 0.5 && n.y < H.y && n.h <= 0.35) n.hold = true; }
    const n = Roof.at.noor; this.noorBody(S, n[0], n[1], n[2] + 2, Math.PI, null); this.early(S);
  },
  // solo as Clyde, the stand-in Vee brought once the fight is over, unseen while the roof's own Vee stands with you, so she's at the bars
  // from the flight's first frame (HQ, 2026-11-04: her iframe takes seconds to join, and the bike rode the Long Streets with no one at its
  // bars meanwhile; Vee's case brings the stand-in Clyde at the roof's start)
  early(S) { if (Net.connected || Net.guest_ || Player.hero !== 'clyde' || typeof Partner.local === 'undefined' || Partner.local.active || !this.ride()) return; S.f.local = true; S.f.early = true; Partner.local.on(); },
  // the depot's parapet on the gap, lowered to a 0.45 m lip while the scene runs (a scene override of places' geometry, town.js untouched; put
  // back when it ends): HQ, 2026-11-02, co-op first: from the home roof Clyde's line on Noor (his eye 9.6, her chest 10.8) met the parapet at
  // 10.0, half a metre under its 10.5 top, and his fire did nothing; every jump across gets the room too. Her clamp keeps her 1.5 m off it
  LIP: 0.45,
  lip(on) {
    const n = this.lipN && TownStructure.nodes[this.lipN.id] === this.lipN ? this.lipN : (this.lipN = TownStructure.nodes.find((q) => q && q.solid && q.mat === 'stone' && Math.abs(q.x) < 0.2 && Math.abs(q.z + 4.65) < 0.2 && q.w > 15 && q.d < 0.5)); if (!n) return;
    if (on && !n.lip0) { n.lip0 = { y: n.y, h: n.h, y1: n.b.y1 }; const bot = n.y - n.h / 2; n.h = this.LIP; n.y = bot + this.LIP / 2; n.b.y1 = bot + this.LIP; }
    else if (!on && n.lip0) { n.y = n.lip0.y; n.h = n.lip0.h; n.b.y1 = n.lip0.y1; n.lip0 = null; } else return;
    if (n.alive) { TownStructure.draw(n); TownStructure.flush(); } if (World.index) World.index();
  },
  leave() { this.lip(false); const S = this.scene; if (!S) return; this.scene = null; if (S.f.tok0 != null) Combat.tokens.meleeBonus = S.f.tok0; this.holeOut(S); if (S.f.local && typeof Partner.local !== 'undefined' && Partner.local.active) Partner.local.off(); for (const k of S.kids) k.dispose(); if (typeof Oath !== 'undefined' && Oath.test === S.mate) Oath.test = null; Dialogue.drop('hand'); },
  // one wave spawn: a taken on its lower roof, its height set (the spawn starts at the street)
  take(S, it) { const [x, y, z] = it.s, e = Enemies.spawn(it.kind, x, z, { spawn: 'walk' }); e.y = y; e.cooldown = rand(0.8, 1.6); return e; },
  run(S, dt) {
    const f = S.f, P = Player; if (f.ph === 'done') this.retryNext = false; else if ([P, Net.connected && Partner.here ? Partner : null].some((h) => h && h.state === 'dead')) this.retryNext = true; // (either of you down in the fight, a co-op down revived too: the next entry is a retry, on both machines: half health, no exchange again; HQ, 2026-11-02: co-op as solo, rule 11)
    { const H = Roof.home; if (H && P.y > H.y - 1.5 && (P.state === 'hurt' || P.state === 'stumble')) { const x = clamp(P.x, H.x0 + 0.3, H.x1 - 0.3), z = clamp(P.z, H.z0 + 0.3, H.z1 - 0.3); if (x !== P.x) { P.x = x; P.vx = 0; } if (z !== P.z && P.z > H.z0 - 3) { P.z = z; P.vz = 0; } } } // (a blow's knockback hops the hero: on the roof it never carries them over the parapet)
    // fallen into the street: back on the home roof, never a lost fight
    if (P.y < 4 && P.state !== 'dead' && !(this.open() && this.inRoom(P))) { f.lowT = (f.lowT || 0) + dt; if (f.lowT > 1.5 && !f.cutT) { f.cutT = 0.15; ProUI.fade(1); } } else f.lowT = 0;
    if (f.cutT > 0) { f.cutT -= dt; if (f.cutT <= 0) { const a = [Roof.at[P.hero], Roof.at.vee, Roof.at.clyde, ...(Roof.at.takenRoof || [])].find((q) => q && World.groundAt(q[0], q[2], q[1] + 1) > q[1] - 0.5) || Roof.at[P.hero] || Roof.at.vee; P.x = a[0]; P.y = a[1]; P.z = a[2]; P.vx = P.vy = P.vz = 0; f.lowT = 0; f.cutT = 0; ProUI.fade(0); } } // (a cut: to black, the hero on their spot, back: HQ, 2026-10-29)
    if (f.riseT > 0) { f.riseT -= dt; P.vx = P.vz = 0; if (f.riseT <= 0 && !f.said) this.exchange(S); }
    else if (!f.said && f.ph === 'rise' && S.T > 1.6) this.exchange(S);
    if (f.noorB && S.T - f.endT < 8) FX.keyLight(f.noorB.x + 0.8, f.noorB.y + 2.0, f.noorB.z + 1.4, 0.85, '#bfe6ff'); // (her fall seen in the roof's light)
    if (f.fall) this.fallHold(S, dt);
    if (f.ph === 'done' && f.endT != null) this.afterTick(S, dt);
    if (S.mate) this.mateTick(S, dt);
    if (f.early && Partner.visible) Partner.show(false); // (the roof's own Vee is the one you see here)
    if (f.wantOn != null && (Partner.here || S.T - f.wantOn > 8)) { f.wantOn = null; this.onward(true); }
    if (!Net.guest_) this.hostTick(S, dt);
    if (f.hang) this.hangTick(S, dt);
    if (f.clipped && !f.oathDone && Player.hero === 'clyde') this.oathWatch(S, dt);
    if (typeof Campaign.passage !== 'function' && this.open() && !f.gone && this.inRoom(P)) { f.gone = true; if (Net.guest_) this.send({ a: 'works' }); else this.onward(); } // (down into the room, the garage under it: on, with no key: the user, FB-1170)
    if (!f.gave && Roof.panel && !Roof.panel.alive) { const E = Roof.edge, P = Player; if (P.x > E[0][0] - 0.4 && P.x < E[1][0] + 0.4 && P.z > E[0][2] - 2.4 && P.z < E[0][2] + 0.3 && P.hero === 'clyde') this.giveWay(S); else f.gave = true; } // (the panel gone some other way: Clyde over it hangs at the edge, the same catch, never a fall)
  },
  // her pair cut down for real (the playthrough lane, 2026-11-01: in co-op the floor went 1.6 s in, before a blow): the pair seen alive, then each
  // of it killed by a blow (Game.onEnemyKilled); a pair that never showed gives way at 45 s, so the beat can't wait forever at her 46% floor
  pairCut(S) { const f = S.f, N = f.noor; return !!N && f.pairN > 0 && (f.pairKilled || 0) >= f.pairN && !(N.pair || []).some((q) => q.alive); },
  pairTick(S) {
    const f = S.f, N = f.noor; if (!N) return; const alive = (N.pair || []).filter((q) => q.alive).length; if (alive > (f.pairN || 0)) f.pairN = alive;
    if (f.gwWant && !f.gave && (this.pairCut(S) || S.T > 45)) { f.gwWant = false; this.giveWay(S); }
  },
  // the torn corner (open joists over the room, x under -5, z under 6: town.js roofNight's skipped tiles) is an edge to the taken, not a way in
  // (HQ, 2026-11-01: "the taken shouldn't walk over the torn corner's open joists at all"): one standing on the roof that steps into it is put
  // back out at its nearest side; you and your partner drop through it as ever
  holeEdge(S) {
    const H = Roof.home; if (!H) return; const x0 = H.x0 - 0.5, x1 = -5, z0 = H.z0 - 0.5, z1 = 6, f = S.f;
    for (const e of Enemies.list) { if (!e.alive || e.type === 'drone' || e === f.noor || e.y < H.y - 1.2) continue; const m = (e.r || 0.4) + 0.15;
      if (e.x > x1 + m || e.z > z1 + m || e.x < x0 || e.z < z0) continue; if (x1 + m - e.x < z1 + m - e.z) { e.x = x1 + m; if (e.vx < 0) e.vx = 0; } else { e.z = z1 + m; if (e.vz < 0) e.vz = 0; } }
  },
  // the backstop: the taken who still end up in the room under the roof, or in the street (walked over the torn corner's joists, knocked off): back on a roof spot
  // after 1.5 s, unseen (the playthrough lane's solo Clyde run: three of them followed him from below the whole fight)
  strays(S, dt) {
    const f = S.f, H = Roof.home, spots = Roof.at.takenRoof || Roof.at.taken; if (!H || !spots) return;
    for (const e of Enemies.list) { if (!e.alive || e.type === 'drone' || e === f.noor || e.boss) continue; const low = e.y < 4; e.lowT = low ? (e.lowT || 0) + dt : 0;
      if (e.lowT > 1.5) { const P = Player, q = spots.reduce((a, b) => Math.hypot(b[0] - P.x, b[2] - P.z) > Math.hypot(a[0] - P.x, a[2] - P.z) ? b : a); e.x = q[0]; e.y = q[1]; e.z = q[2]; e.vx = e.vy = e.vz = 0; e.lowT = 0; } }
  },
  // the storyboard's exchange, as asides (the fight is on: never a held talk)
  exchange(S) { const f = S.f; f.said = true; f.ph = 'fight'; if (Net.guest_ || f.retry) return; Dialogue.aside([{ who: 'VEE', text: 'Where\'d you get all that energy?' }, { who: 'CLYDE', text: 'The module. It\'s got a bank.' }, { who: 'VEE', text: 'That\'s not compatible with you!' }, { who: 'CLYDE', text: 'It\'s compatible enough!' }]); },
  counter() { const S = this.scene; if (!S || S.f.goodCall) return; if (Net.guest_) { this.send({ a: 'ctr' }); return; } S.f.goodCall = true; Dialogue.aside([{ who: 'VEE', text: '...Good call.' }]); },
  hostTick(S, dt) {
    const f = S.f; for (const p of f.put) if (!p.done && S.T >= p.at) { p.done = true; if (p.e.alive) p.e.putDown([0, 0]); }
    { const N = f.noor, D = Roof.depot; if (N && N.alive && D) { N.x = clamp(N.x, D.x0 + 0.4, D.x1 - 0.4); N.z = clamp(N.z, D.z0 + 0.4, D.z1 - 1.5); if (N.y < D.y) { N.y = D.y; N.vy = Math.max(0, N.vy || 0); } } } // (Noor keeps her depot: she directs from there, and a ronin's jump would carry her over the gap into the street: CS-029's run)
    if (f.ph !== 'fight') return;
    this.pairTick(S); this.holeEdge(S); this.strays(S, dt);
    this.gates(S, dt);
    const alive = Enemies.list.filter((e) => e.alive && e.type !== 'drone' && e !== f.noor).length;
    while (f.q.length && alive + f.wave < f.cap && (f.waveT = (f.waveT || 0) - dt) <= 0) { this.take(S, f.q.shift()); f.wave++; f.waveT = 0.6; }
    f.wave = 0; Campaign.moreWaves = !!(f.q.length || (f.noor && f.noor.alive));
  },
  // each beat a phase (HQ, 2026-10-30): Noor's health floored at the next beat's threshold until it has fired and played, so a burst takes her to
  // the floor and the beat follows, never past it: 46% (just over her 45% call) till the floor has given way and he's up; 30% till the oath is
  // over; then hers to lose. Fallbacks so a floor never holds forever: the clip's drone sent again every 6 s while it hasn't landed (a parried
  // dive), and with no player's Clyde to watch it (none, or the scene's own figure: oathWatch runs on Clyde's machine) the oath ends 6 s after the clip
  floor(f) { return !f.gave || f.hang ? 0.46 : !f.oathDone ? 0.3 : 0; },
  gates(S, dt) {
    const f = S.f, N = f.noor; if (!N || !N.alive) return; const fl = this.floor(f); if (N.hp < fl * N.maxHp) N.hp = fl * N.maxHp;
    // the clip's way through (HQ, 2026-11-01: a soft-lock in co-op, phase 2 with none of her drones alive and her floor at 30% for good): every 6 s a
    // drone of hers dives at Vee; none left, she sends a fresh one, seen leaving her (no fade) and diving 1 s later; and if 20 s of the floor
    // holding brings no clip (every dive parried or shot down), it comes anyway: no beat holds a floor without a way through
    const wait = f.gave && !f.hang && !f.clipped && N.boss && N.boss.ph >= 2; f.clipFloorT = wait ? (f.clipFloorT || 0) + dt : 0;
    if (wait && f.clipFloorT > 20) { const V = this.vee(); if (V) FX.keyLight(V.x, V.y + 2.2, V.z, 0.8, '#bfe6ff'); Sound.say('drone_dive', { pan: 0 }); this.clip(S); }
    if (f.fresh && f.fresh.at <= S.T) { const d = f.fresh.d, V = this.vee(); f.fresh = null; if (d && d.alive && V) { d.cooldown = 0; Drones.dive(d, V); } }
    if (wait && !f.fresh && (f.reDive = (f.reDive ?? 6) - dt) <= 0) { f.reDive = 6; const V = this.vee(), d = Enemies.list.find((e) => e.alive && e.type === 'drone' && e.owner === N && e.state !== 'attack');
      if (V && d) { d.cooldown = 0; Drones.dive(d, V); } else if (V) { const dx = V.x - N.x, dz = V.z - N.z, L = Math.hypot(dx, dz) || 1, n = Drones.spawn(N.x + dx / L * 1.5, N.z + dz / L * 1.5, { owner: N, y: N.y + 3.2, spawn: 'none' }); (N.pair ||= []).push(n); f.fresh = { d: n, at: S.T + 1.0 }; } } // (up off her and a step toward Vee: a dive from her own height met her parapet and broke off)
    if (f.clipped && !f.oathDone && ![Player, Partner].includes(this.clyde())) { f.lone = (f.lone || 0) + dt; if (f.lone > 6) this.oathEnd(S, true); }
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
    if (C === Player) { const P = Player; shot(new THREE.Vector3(H.x + 0.7, H.edge + 1.7, H.z + 1.5), new THREE.Vector3(H.x, H.edge - 0.5, H.z - 0.2), H.T < 0.2 ? 1.2 : 2.5, -8); P.x = H.x; P.z = H.z; P.y = H.y; P.vx = P.vz = P.vy = 0; P.onGround = true; if (H.T > 8 && !H.climbOffer) { H.climbOffer = true; Prompt.show(`${Input.label('jump')} · CLIMB`, { dur: 4 }); } if (H.T > 8 && Input.take('jump', 0.2)) this.haul(S); } // (rule 6: no catch in 8 s, he climbs out himself)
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
  // on from the roof: the 00:50 flight (Cycle.flight: the square, the quarantine line, then toWorks at its end), or the works straight if the
  // build has no cycle. Agreed with the hook lane (FB-1163): THE CYCLE → Cycle.flight(), the flight → Rooftop.toWorks()
  // in their room under the roof, down the stair through the torn corner: once the roof's way on is open, not "the street" (in the fight a
  // fall into it is put back up on the roof, as one into the street: the fight's beats are up there)
  open() { const f = this.scene && this.scene.f; return !!f && f.ph === 'done' && f.endT != null && this.scene.T - f.endT > 4; },
  inRoom(h) { const H = Roof.home; return !!h && h.state !== 'dead' && h.y < H.y - 3 && h.x > H.x0 && h.x < H.x1 && h.z > H.z0 && h.z < H.z1; },
  ride() { return typeof Cycle !== 'undefined' && typeof Cycle.flight === 'function'; },
  onward(ready) { if (Net.guest_) return; const S = this.scene, f = S && S.f; if (!ready && f && f.early && Partner.local.active && !Partner.here) { if (f.wantOn == null) f.wantOn = S.T; return; } if (f) f.early = false; if (this.ride()) Cycle.flight(); else this.toWorks(); }, // (the early stand-in not yet joined: on once she is)
  // on to the works at 01:40 (the flight's end, or the roof's own without a cycle)
  toWorks() { if (Net.guest_) return; Campaign.start({ v: 1, place: 'works', stage: 5, clock: 178800, explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath }); },
  // Noor down: "Her drones drop out of the air"; the taken with her; over Vee as she comes round
  noorDown(S) {
    const f = S.f; if (f.ph === 'done') return; f.ph = 'done'; Campaign.moreWaves = false; this.early(S); { const N = f.noor, D = Roof.depot; if (N && D) { N.y = D.y; N.vy = 0; N.z = Math.min(N.z, D.z1 - 1.5); } } // ("Noor goes down": on her depot's floor, in its light, not hung in the air where a jump left her)
    for (const e of Enemies.list) if (e.alive && e.type === 'drone') e.die({ dir: [0, 0], kind: 'recoil', power: 0.3 });
    Enemies.list.filter((e) => e.alive).forEach((e, i) => f.put.push({ e, at: S.T + 0.3 + i * 0.15 }));
    f.endT = S.T; const N = f.noor; if (N) this.noorBody(S, N.x, N.y, N.z, N.yaw, N); this.send({ a: 'done', x: N && r3(N.x), y: N && r3(N.y), z: N && r3(N.z), yaw: N && r3(N.yaw) });
    if (f.vOut || (Net.connected && !Net.guest_)) setTimeout(() => { const s = this.scene; if (s && s.f.ph === 'done' && !Net.guest_) { Dialogue.asides.length = 0; } if (s && s.f.ph === 'done' && !Net.guest_) Dialogue.aside([{ who: 'CLYDE', text: 'You were out. You were out and you still—' }, { who: 'VEE', text: 'Told you. Works both ways.' }]); }, 2600);
    if (S.mate && S.mate.out) setTimeout(() => { if (S.mate) { S.mate.out = false; if (typeof Oath !== 'undefined' && Oath.test === S.mate) Oath.test = null; } }, 2200); // (she comes round)
    Campaign.clock = Math.max(Campaign.clock, ROOFT.PAST); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); // (the save says she's down: Continue enters past the fight, enterPast; under story.js's five-minute card)
  },
  // a held shot lets go on any input of the player's after 0.5 s: a key or button pressed since it began, or the stick pushed once let go
  // (a key already held when it began, W from the walk up to it, isn't one; the press map can't tell, the game takes a press in its frame)
  letGo(q, after = 0.5) {
    const K = Input.keys, M = Input.mouse.b, held = [...K, ...M.map((b, i) => b && 'Mouse' + i).filter(Boolean)], st = Math.hypot(...Input.stick()) > 0.3 && !Input.keys.size;
    if (!q.k0) { q.k0 = new Set(held); q.s0 = st; } for (const k of q.k0) if (!held.includes(k)) q.k0.delete(k); if (!st) q.s0 = false;
    return q.t > after && (held.some((k) => !q.k0.has(k)) || (st && !q.s0));
  },
  // her fall held 1.5 s (HQ, FB-1157: "a composed 1.5 s hold if play can miss it"; the run's frame was black): from beside you on the home
  // roof, long across the gap, on her kneeling and going face down in her light with her drones falling past her; any input after 0.5 s lets
  // go (Hal's way at 18:17). A Counter's kill is shown by its own shot: then nothing is held
  fallHold(S, dt) {
    const f = S.f, q = f.fall, B = f.noorB, P = Player; if (!q || q.done) return;
    if (!q.on) { const busy = Game.release || Game.state !== 'play' || f.hang || P.state === 'dead'; if (busy && S.T - f.endT < 1.2) return; if (busy) { q.done = true; return; } q.on = true; q.t = 0; q.at = Time.real; }
    q.t += dt; const moved = this.letGo(q);
    if (q.t > 1.5 || moved || !B) { q.done = true; if (f.framed) { f.framed = false; Cam.cine = null; } return; }
    const d = new V3(B.x - P.x, 0, B.z - P.z), L = d.length() || 1; d.divideScalar(L); const sd = new V3(-d.z, 0, d.x);
    shot(new V3(P.x, P.y + 2.0, P.z).addScaledVector(d, Math.min(2.5, L * 0.3)).addScaledVector(sd, 1.4), new V3(B.x, B.y + 1.0, B.z), q.t < 0.1 ? 1.6 : 6, -14); f.framed = true;
  },
  // after it: Vee comes round (solo the stand-in's body, co-op her own machine's revive), and "You were out. You were out and you still—" /
  // "Told you. Works both ways." as a two-shot (HQ, FB-1157): low, beside the two of them on the home roof, her on the roof by his feet
  // getting up; held while the two lines play, any input after 0.5 s lets go
  afterTick(S, dt) {
    const f = S.f, t = S.T - f.endT, P = Player;
    if (t > 2.2 && !f.up) { f.up = true; if (P.hero === 'vee' && P.state === 'dead' && Net.connected) Net.revive(0.35, 'BACK UP'); }
    if (!f.two && t > 2.6 && (f.vOut || Net.connected) && (!f.fall || f.fall.done)) f.two = { t: 0, at: Time.real };
    const q = f.two; if (!q || q.done) return; q.t += dt; const C = this.clyde(), V = this.vee();
    const moved = this.letGo(q);
    if ((q.t > 1.2 && !Dialogue.asides.length) || q.t > 7.5 || moved || !C || !V || P.state === 'dead') { q.done = true; if (f.framed) { f.framed = false; Cam.cine = null; } return; }
    const M = new V3((C.x + V.x) / 2, C.y, (C.z + V.z) / 2), d = new V3(V.x - C.x, 0, V.z - C.z); if (d.length() < 0.3) d.set(Math.sin(C.yaw || 0), 0, Math.cos(C.yaw || 0)); d.normalize();
    const sd = new V3(-d.z, 0, d.x), H = Roof.home, cx = H ? (H.x0 + H.x1) / 2 : M.x, cz = H ? (H.z0 + H.z1) / 2 : M.z, side = q.side || (q.side = (cx - M.x) * sd.x + (cz - M.z) * sd.z >= 0 ? 1 : -1); // (the side toward the roof's middle: never out over the parapet)
    const at = M.clone().addScaledVector(sd, 2.5 * side).addScaledVector(d, -0.4); if (H) { at.x = clamp(at.x, H.x0 + 0.4, H.x1 - 0.4); at.z = clamp(at.z, H.z0 + 0.4, H.z1 - 0.4); } at.y = C.y + 1.25;
    shot(at, new V3(M.x, C.y + 0.85, M.z), q.t < 0.1 ? 1.4 : 3, -6); f.framed = true;
  },
  // her body: on her knees, then down, the blue gone out of her eyes (Hal's way at 18:17: the scene's own body, the enemy's hidden)
  noorBody(S, x, y, z, yaw, N) {
    const f = S.f; if (f.noorB || x == null) return; if (N && N.fig) N.fig.setVisible(false); if (!N && Net.remote) for (const e of Net.remote.values()) if (e.boss && e.boss.id === 'noor' && e.fig) e.fig.setVisible(false);
    // (her Day 2 rose, not the taken cyan: the blue going out of her eyes has to read, the thinking room's review 2026-11-05)
    const W = f.noorB = new Walker('noor', { x, y, z, yaw, rim: '#d6b0c4' }); f.fall = f.fall || { t: 0 }; if (W.fig.eye) W.fig.eye.material.color.set('#6b3f22'); f.endT = f.endT ?? S.T;
    W.act = (e, out) => { const t = S.T - f.endT; copyPose(A.KNEEL, out); out.lean = (out.lean || 0) + 0.2; if (t > 0.5) KP.facedown(e, out, clamp01((t - 0.5) / 0.8)); }; S.kids.push(W);
  },
  net(m) {
    const S = this.scene; if (!S) return; const f = S.f;
    if (m.a === 'ctr') this.counter(); else if (m.a === 'hang') { const C = this.clyde(); if (C) { f.gave = true; f.hang = { who: C, x: m.x, y: m.y, z: m.z, T: 0, edge: m.edge }; this.holeLight(S, m.x, m.edge, m.z + 0.28); } }
    else if (m.a === 'haul') { if (f.hang) this.haul(S); } else if (m.a === 'clip') this.clip(S); else if (m.a === 'oathEnd') this.oathEnd(S, false); else if (m.a === 'works') this.onward(); else if (m.a === 'done') { f.ph = 'done'; Campaign.moreWaves = false; f.endT = S.T; this.noorBody(S, m.x, m.y, m.z, m.yaw, null); }
  },
  // the heroes' own bodies: Clyde hanging by his hands at the edge
  pose(e, p, dt) { const S = this.scene, H = S && S.f.hang; if (!H || H.who !== e) return; p.rL = p.rR = 0.12; p.aL = -0.35; p.aR = 0.35; p.yL = p.yR = 0.62; p.lean = (p.lean || 0) - 0.05; p.hdP = (p.hdP || 0) - 0.3; },
};
// the roof is a story place from Day 3 00:12 (day2.js's yard and ring, the same way: clean() knows only the first places)
{ const c0 = Campaign.clean; Campaign.clean = function (s) { if (s && s.place === 'roof' && !s.explore && s.clock >= ROOFT.WAIT) { const r = c0.call(this, { ...s, explore: true }); return r && { ...r, explore: false }; } return c0.call(this, s); }; }
// the hooks: Noor's phase 1 (her pair cut down) opens the floor under Clyde; a dive landing on Vee is the clip; her death ends it
Boss.on('noor', 1, () => { const S = Rooftop.scene; if (S && !Net.guest_) { if (Rooftop.pairCut(S)) Rooftop.giveWay(S); else S.f.gwWant = true; } }); // (boss.js reads an empty or late pair as cut down: the playthrough lane's co-op run, the floor gone 1.6 s in)
// her second phase (worn down, she whistles two more in): one of her drones is sent at Vee, so the clip comes in every run (a stand-in included: Drones.dive takes any figure)
Boss.on('noor', 2, () => { const S = Rooftop.scene; if (!S || Net.guest_ || S.f.clipped) return; const V = Rooftop.vee(), N = S.f.noor, d = Enemies.list.find((e) => e.alive && e.type === 'drone' && e.owner === N && e.state !== 'attack') || Enemies.list.find((e) => e.alive && e.type === 'drone'); if (V && d) { d.cooldown = 0; Drones.dive(d, V); } });
Boss.on('noor', 'clip', (d, o) => { const S = Rooftop.scene, h = o && o.hero; if (S && h && (h === Rooftop.vee() || h.hero === 'vee' || h === 'vee')) Rooftop.clip(S); }); // (the hook names the one hit: the hero's entity)
{ const k0 = Game.onEnemyKilled; Game.onEnemyKilled = function (e) { const r = k0.apply(this, arguments); try { const S = Rooftop.scene; if (S && !Net.guest_ && e && S.f.noor && e.type === 'drone' && e.lastHitBy && (S.f.noor.pair || []).includes(e)) S.f.pairKilled = (S.f.pairKilled || 0) + 1; if (S && !Net.guest_ && e && ((e.boss && e.boss.id === 'noor') || e.bossId === 'noor')) Rooftop.noorDown(S); } catch (err) { console.warn('roof', err); } return r; }; }
// the oath's parries end with its moment (oathEnd): Vee stays out cold, her body still
{ const t0 = Oath.take; Oath.take = function (s) { const S = Rooftop.scene; if (S && S.f.oathDone) return false; return t0.call(this, s); }; }
{ const sc = Game.startCounter; Game.startCounter = function (...a) { const r = sc.apply(this, a); try { if (Rooftop.scene && Rooftop.scene.f.ph === 'fight') Rooftop.counter(); } catch (err) { console.warn('roof', err); } return r; }; }
for (const id of Object.keys(HEROES)) { const H = HEROES[id], p0 = H.pose; H.pose = function (e, pose, dt) { if (p0) p0.call(this, e, pose, dt); if (e === Player) Rooftop.pose(e, pose, dt); }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Rooftop.tick(dt); } catch (e) { console.warn('roof', e); } return t0.call(this, dt); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'roof') { Rooftop.net(m); return; } return n0.call(this, m); }; }
{ const o0 = Campaign.objective; Campaign.objective = function () { if (Rooftop.beat()) { const f = Rooftop.scene && Rooftop.scene.f; return f && f.hang && f.hang.who !== Player ? 'Clyde. Get to him.' : f && f.ph === 'done' ? (Rooftop.scene.T - f.endT > 4 ? (Rooftop.ride() ? 'Down through the house. The cycle.' : 'Down through the house. The works.') : '') : 'Noor.'; } return o0.apply(this, arguments); }; } // (written)

// the roof's way on is the room under it (FB-1170, agreed with the arcade lane): campaign.js's passage reads this gate (nearExit and a
// non-empty action), fades and calls use; both players in the room in co-op. Open 4 s after Noor is down
{ const n0 = Campaign.nearExit; Campaign.nearExit = function (p = Player) { if (Rooftop.beat()) return Rooftop.open() && Rooftop.inRoom(p); return n0.call(this, p); }; }
{ const a0 = Campaign.action; Campaign.action = function () { if (Rooftop.beat()) return Rooftop.open() && this.nearExit() ? (Rooftop.ride() ? 'The cycle' : 'Go to The Outer Works') : ''; return a0.call(this); }; }
{ const u0 = Campaign.use; Campaign.use = function () { if (!Rooftop.beat()) return u0.call(this); if (Rooftop.open() && !Net.guest_) Rooftop.onward(); }; }
{ const t0 = Campaign.travel; Campaign.travel = function () { if (!Rooftop.beat()) return t0.apply(this, arguments); if (Rooftop.open()) Rooftop.onward(); }; }
// a killing blow before her beats have played leaves her at the floor (whatever the blow: a Counter's, a blink's, a thrown body's)
{ const d0 = Enemy.prototype.die; Enemy.prototype.die = function (h) { const S = Rooftop.scene; if (S && !Net.guest_ && this === S.f.noor && S.f.ph === 'fight') { const fl = Rooftop.floor(S.f); if (fl > 0) { this.hp = Math.max(1, fl * this.maxHp); return; } } return d0.apply(this, arguments); }; }
