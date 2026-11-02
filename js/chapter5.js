// ─── Counterstance · Chapter 5, "Our Customers" (CS-030, 2026-11-02) ──────────────────────────────────────────────────────────────────
// Storyboard, [Day 3 · 15:00] The road to the hub: "The hub is on the far side of the quarantine line, and every street toward it is long. On
// the way they're stopped by what seems an endless flock of people: people they know. People they sold to. Their own customers ... Hordes of
// them, standing still in the streets between waves, waiting for the clock." On the places lane's road (town.js lineNight, TownArt.LINE and
// lineCrowd(): three legs shut by checkpoints, the cards at 16:30 and 18:10, the fight floor round (0,-32), their seats at the line). The
// crowd: cast townsfolk standing where lineCrowd() puts them, facing the centre of town, blue-eyed, still; one you come up to (1.6 m) wakes
// and fights (Day 2's join: its body an enemy's); Old Tobias among them by the path (HQ's pick b, a face they sold to). Far ones keep their
// pose and are drawn by cast.js's far tier; only the near ones are posed each frame (places measured 35 ms a frame posing all 518).
// Co-op: the host wakes them and runs the fight; each machine stands its own crowd from the same spots and seeds.
'use strict';
const CH5 = { ROAD: 226800, LEG2: 232200, LEG3: 238200, TURN: 238620, SEEDS: 16, WAKE: 1.2, FAR: 12 }; // (FAR: the crowd stands still, so the far tier takes them from 12 m, not 25: its drawn cost, the road's measure)
const Road = {
  scene: null,
  beat() { return typeof Campaign !== 'undefined' && Game.mode === 'campaign' && !Campaign.explore && Campaign.place === 'line' && Campaign.clock >= CH5.ROAD && typeof TownArt !== 'undefined' && TownArt.LINE ? 'road' : null; },
  send(o) { if (Net.connected) Net.send('ev', { t: 'pro', k: 'road', ...o }); },
  heroes() { return [Player, Net.connected && Partner.here ? Partner : null].filter((h) => h && h.state !== 'dead'); },
  tick(dt) {
    if (!this.beat()) { if (this.scene) this.leave(); return; }
    if (!this.scene || this.scene.serial !== Campaign.entry) this.enter();
    const S = this.scene; S.T += dt; this.run(S, dt);
  },
  enter() {
    this.leave(); const S = this.scene = { serial: Campaign.entry, T: 0, kids: [], crowd: [], f: { ph: 'road' }, mate: null }, P = Player, L = TownArt.LINE, a = L.cards['15:00'];
    if (Campaign.clock < CH5.LEG2) { P.x = a[0] + (P.hero === 'clyde' ? 1 : -1); P.z = a[1]; } else { const c = L.cards[Campaign.clock >= CH5.LEG3 ? '18:10' : '16:30']; P.x = c[0] + (P.hero === 'clyde' ? 1 : -1); P.z = c[1] + 3; }
    P.y = World.groundAt(P.x, P.z, 1); P.vx = P.vy = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0;
    if (!Net.connected) { const o = P.hero === 'clyde' ? 'vee' : 'clyde'; S.mate = new Kid(o, 'adult', { x: P.x + (o === 'clyde' ? 2 : -2), y: P.y, z: P.z, yaw: P.yaw, world: true }); S.kids.push(S.mate); }
    this.stand(S);
    if (!Net.guest_) { Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); }
  },
  leave() { const S = this.scene; if (!S) return; this.scene = null; for (const k of S.kids) k.dispose(); for (const w of S.crowd) { if (w.farPin) CastFar.unpin(w.fig, w); w.dispose(); } if (Game.banner && Game.banner.strip) Game.banner = null; },
  // the crowd from the place's spots: each a townsperson of one of a few seeds (one far-tier shape per seed), blue-eyed and still, posed once
  stand(S) {
    const spots = TownArt.lineCrowd(), woke = new Set(Net.guest_ ? [] : this.woke()); // (a guest's are the host's, by its word)
    spots.forEach(([x, y, z, ry], i) => {
      const seed = 1 + (i * 7) % CH5.SEEDS, W = castTownsfolk(seed), w = new Walker(W.build, { x, y, z, yaw: ry, rim: '#d8d0c4', scale: W.scale });
      w.fig.dispose(); w.fig = new CastFigure(BUILD[W.build], { cast: 'townsfolk', castOpts: { seed }, rim: '#d8d0c4', eyes: '#58bfff', weapon: 'none' }); w.stancePose = A.CAST_REST; w.hold(A.CAST_REST);
      w.farAt = CH5.FAR; w.i = i; w.kind = ['ronin', 'gunner', 'brute', 'dancer'][i % 4]; w.ground = y < 1; w.phase = i * 0.37; w.time = i * 0.11; w.tickN = i % 10; w.update(0); if (woke.has(i)) { w.gone = true; w.fig.setVisible(false); } S.crowd.push(w);
    });
    // Old Tobias, a customer from the garage, by the path on the second leg (HQ's pick b): a face they know among them
    const t = S.tobias = new Walker('tobias', { x: 3.4, y: World.groundAt(3.4, 4, 1), z: 4, yaw: Math.PI, rim: '#d8d0c4', scale: 0.9 }); t.fig.dispose(); t.fig = new CastFigure(BUILD.tobias || BUILD.player, { cast: 'tobias', rim: '#d8d0c4', eyes: '#58bfff', weapon: 'none' }); t.stancePose = A.CAST_STOOP || A.CAST_REST; t.hold(t.stancePose); t.i = -1; t.kind = 'ronin'; t.ground = true; t.update(0); if (woke.has(-1)) { t.gone = true; t.fig.setVisible(false); } S.crowd.push(t);
  },
  // the woken stay woken through the road, its reloads too (a new walk through the port's gates starts it clean: chapter4.js)
  woke() { const b = store.get('roadWoke', null); return b && Array.isArray(b.n) ? b.n : []; },
  woke1(i) { const n = this.woke(); if (!n.includes(i)) { n.push(i); store.set('roadWoke', { n }); } },
  run(S, dt) {
    const f = S.f; if (S.mate && !S.mate.busy) Chapter4.follow(S, dt); for (const k of S.kids) k.update(dt);
    // the crowd: the near ones posed each frame (their idle and their eyes on you), the far ones only drawn (cast.js's far tier takes them past 25 m)
    const c = R.camera.position, H = this.heroes();
    // (HQ, 2026-11-02: the tick under 10 ms at the crowd's peak; places measured 43 ms posing all 518): past the far tier's reach one is pinned
    // into it (cast.js CastFar.pin: written once, never ticked) and looked at again only every tenth frame; near, on its own body, posed every
    // third frame within 9 m (its eyes on you), else every tenth (it stands still)
    for (const w of S.crowd) { if (w.gone) continue;
      // one of you come up to it (either of you: a guest's partner may be far from this machine's camera, its one pinned here) wakes it
      if (!Net.guest_ && w.ground && H.some((h) => Math.abs(h.x - w.x) < CH5.WAKE && Math.abs(h.z - w.z) < CH5.WAKE && Math.hypot(h.x - w.x, h.z - w.z) < CH5.WAKE && Math.abs(h.y - w.y) < 1.5)) { this.join(S, w); continue; }
      const tk = (w.tickN = (w.tickN + 1) % 10) === 0;
      if (w.farPin) { if (!tk) continue; if (Math.hypot(w.x - c.x, w.z - c.z) < CH5.FAR) { CastFar.unpin(w.fig, w); w.update(dt); } else continue; }
      const d = Math.hypot(w.x - c.x, w.z - c.z);
      if (d >= CH5.FAR) { if (!CastFar.pin(w.fig, w)) { if (!w.fig.farHid || !CastFar.take(w.fig, w)) w.update(dt); } continue; }
      if (d < 9) { if (w.tickN % 3 === 0) { w.lookAt = Player ? (w.look || (w.look = new V3())).set(Player.x, Player.y + 1.5, Player.z) : null; w.update(dt * 3); } } // (their heads after you, at a third of the frames: they stand still)
      else if (tk) { w.lookAt = null; w.update(dt * 10); }
    }
    // the legs' checkpoints: through each, the clock's card (story.js's one card: the hours of the road)
    if (!Net.guest_) for (const [k, T] of [['16:30', CH5.LEG2], ['18:10', CH5.LEG3]]) { const q = TownArt.LINE.cards[k]; if (Campaign.clock < T && H.some((h) => h.z < q[1])) { Campaign.clock = T; Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); } }
    // where the story goes no further yet: the street opening at 18:10, the turn's card (18:17 is the next landing)
    if (Campaign.clock >= CH5.LEG3) OldStrip.card(S, dt, [0, 0, TownArt.LINE.cards['18:10'][1] - 6], 'DAY 3 · 18:17');
  },
  // one of them woken: its body the enemy's (Day 2's join), on every machine (the host's word)
  join(S, w) { if (w.gone) return; w.gone = true; if (w.farPin) CastFar.unpin(w.fig, w); w.fig.setVisible(false); if (Net.guest_) return; this.woke1(w.i); const e = Enemies.spawn(w.kind, w.x, w.z, { spawn: 'none', leash: World.area, hpMult: Net.connected ? 1.2 : 1 }); if (e) { e.y = w.y; e.yaw = w.yaw; e.cooldown = 0.5; if (e.fig && e.fig.eye) e.fig.eye.material.color.set('#58bfff'); } this.send({ a: 'join', i: w.i }); },
  net(m) { const S = this.scene; if (!S) return; if (m.a === 'join') { const w = S.crowd.find((q) => q.i === m.i); if (w) this.join(S, w); } },
};
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Road.tick(dt); } catch (e) { console.warn('road', e); } return t0.call(this, dt); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'road') { Road.net(m); return; } return n0.call(this, m); }; }
// the line is a story place from Day 3 15:00 (the port's gates)
{ const c0 = Campaign.clean; Campaign.clean = function (s) { if (s && s.place === 'line' && !s.explore && s.clock >= CH5.ROAD) { const r = c0.call(this, { ...s, explore: true }); return r && { ...r, explore: false }; } return c0.call(this, s); }; }
{ const a0 = Campaign.action; Campaign.action = function () { if (Road.beat()) return ''; return a0.call(this); }; }
{ const u0 = Campaign.use; Campaign.use = function () { if (Road.beat()) return; return u0.call(this); }; }
{ const t0 = Campaign.travel; Campaign.travel = function () { if (Road.beat()) return; return t0.apply(this, arguments); }; }
{ const o0 = Campaign.objective; Campaign.objective = function () { if (Road.beat()) return Campaign.clock >= CH5.LEG3 ? 'Where the street opens.' : 'The hub. Through the quarantine line.'; return o0.apply(this, arguments); }; } // (written)
