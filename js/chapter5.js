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
const CH5 = { ROAD: 226800, LEG2: 232200, LEG3: 238200, TURN: 238620, END: 260160, SEEDS: CAST_LOOKS, WAKE: 1.2, FAR: 12, HEART: [-75, -185], RIPPLE: 38, KILLS: [44, 60], RING: 19, STEP: 0.55, TIRE: 100, FLOOR: 0.7 }; // (RING: where the closing mass stops round the floor; STEP: a pinned one's stride every tenth frame) // (FAR: the crowd stands still, so the far tier takes them from 12 m, not 25: its drawn cost, the road's measure)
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
    this.leave(); const S = this.scene = { serial: Campaign.entry, T: 0, kids: [], crowd: [], f: { ph: Campaign.clock >= CH5.END + 60 ? 'slept' : Campaign.clock >= CH5.END ? 'done' : Campaign.clock >= CH5.TURN ? 'fight' : 'road', kills: 0 }, mate: null }, P = Player, L = TownArt.LINE, a = L.cards['15:00'];
    if (Campaign.clock < CH5.LEG2) { P.x = a[0] + (P.hero === 'clyde' ? 1 : -1); P.z = a[1]; } else { const c = L.cards[Campaign.clock >= CH5.LEG3 ? '18:10' : '16:30']; P.x = c[0] + (P.hero === 'clyde' ? 1 : -1); P.z = c[1] + 3; }
    P.y = World.groundAt(P.x, P.z, 1); P.vx = P.vy = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0;
    if (!Net.connected) { const o = P.hero === 'clyde' ? 'vee' : 'clyde'; S.mate = new Kid(o, 'adult', { x: P.x + (o === 'clyde' ? 2 : -2), y: P.y, z: P.z, yaw: P.yaw, world: true }); S.kids.push(S.mate); }
    this.stand(S); if (S.f.ph !== 'road') this.turned(S, true);
    if (!Net.guest_) { Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); }
  },
  leave() { const S = this.scene; if (!S) return; this.scene = null; for (const k of S.kids) k.dispose(); for (const w of S.crowd) { if (w.farPin) CastFar.unpin(w.fig, w); w.dispose(); } if (S.eyes) { R.scene.remove(S.eyes); S.eyes.geometry.dispose(); S.eyes.material.dispose(); } if (S.f.framed) Cam.cine = null; if (Game.banner && Game.banner.strip) Game.banner = null; },
  // the crowd from the place's spots: each a townsperson of one of a few seeds (one far-tier shape per seed), blue-eyed and still, posed once
  // the crowd's eyes past the far tier's reach: one cloud of tiny, very bright points, one a head, lit as each one turns (HQ's gate: "the eyes
  // lit at once on the far tier too ... small and very bright: the game's look"); a fixed size on screen, so it reads at 80 m as at 15
  eyes(S) {
    const n = S.crowd.length, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3).fill(-999); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setDrawRange(0, n);
    const m = new THREE.PointsMaterial({ color: '#7fd0ff', size: 4, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const P = S.eyes = new THREE.Points(g, m); P.frustumCulled = false; R.scene.add(P); return P;
  },
  eye(S, w) { const a = S.eyes.geometry.attributes.position, i = S.crowd.indexOf(w); if (i < 0) return; const s = w.scale || 1; if (w.gone || !w.turned) a.setXYZ(i, 0, -999, 0); else a.setXYZ(i, w.x + Math.sin(w.yaw) * 0.12 * s, (w.y || 0) + 1.6 * s, w.z + Math.cos(w.yaw) * 0.12 * s); a.needsUpdate = true; },
  stand(S) {
    const spots = TownArt.lineCrowd(), woke = new Set(Net.guest_ ? [] : this.woke()); // (a guest's are the host's, by its word)
    spots.forEach(([x, y, z, ry], i) => {
      const seed = CAST_CROWD[(i * 7) % CH5.SEEDS], shift = seed % 5, trade = shift === 0 ? 'dock' : shift === 1 ? 'reactor' : undefined, look = TOMBAUGH_WORKERS ? { seed, trade } : { seed }, W = castTownsfolk(seed, look), w = new Walker(W.build, { x, y, z, yaw: ry, rim: '#d8d0c4', scale: W.scale });
      w.fig.dispose(); w.fig = new CastFigure(BUILD[W.build], { cast: 'townsfolk', castOpts: look, rim: '#d8d0c4', eyes: '#58bfff', weapon: 'none' }); w.stancePose = A.CAST_REST; w.hold(A.CAST_REST);
      w.farAt = CH5.FAR; w.i = i; w.kind = ['ronin', 'gunner', 'brute', 'dancer'][i % 4]; w.ground = y < 1; w.phase = i * 0.37; w.time = i * 0.11; w.tickN = i % 10; w.update(0); if (woke.has(i)) { w.gone = true; w.fig.setVisible(false); } S.crowd.push(w);
    });
    // Old Tobias, a customer from the garage, by the path on the second leg (HQ's pick b): a face they know among them
    const t = S.tobias = new Walker('tobias', { x: 3.4, y: World.groundAt(3.4, 4, 1), z: 4, yaw: Math.PI, rim: '#d8d0c4', scale: 0.9 }); t.fig.dispose(); t.fig = new CastFigure(BUILD.tobias || BUILD.player, { cast: 'tobias', rim: '#d8d0c4', eyes: '#58bfff', weapon: 'none' }); t.stancePose = A.CAST_STOOP || A.CAST_REST; t.hold(t.stancePose); t.i = -1; t.kind = 'ronin'; t.ground = true; t.update(0); if (woke.has(-1)) { t.gone = true; t.fig.setVisible(false); } S.crowd.push(t); this.eyes(S); if (TOMBAUGH_WORKERS && Net.guest_) this.send({ a: 'crowd?' });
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
      if (!Net.guest_ && w.ground && (f.ph === 'road' || f.ph === 'turn' || f.ph === 'fight') && H.some((h) => Math.abs(h.x - w.x) < CH5.WAKE && Math.abs(h.z - w.z) < CH5.WAKE && Math.hypot(h.x - w.x, h.z - w.z) < CH5.WAKE && Math.abs(h.y - w.y) < 1.5)) { this.join(S, w); continue; }
      const tk = (w.tickN = (w.tickN + 1) % 10) === 0;
      if (w.farPin) { if (!tk) continue; if (Math.hypot(w.x - c.x, w.z - c.z) < CH5.FAR) { CastFar.unpin(w.fig, w); w.update(dt); } else continue; }
      const d = Math.hypot(w.x - c.x, w.z - c.z);
      if (d >= CH5.FAR) { if (!CastFar.pin(w.fig, w)) { if (!w.fig.farHid || !CastFar.take(w.fig, w)) w.update(dt); } continue; }
      if (w.snap) w.update(dt); else if (w.mv) { w.mv = false; if (w.tickN % 2 === 0) w.update(dt * 2); } // (walking in the mass: every other frame)
      else if (d < 9) { if (w.tickN % 3 === 0) { w.lookAt = Player ? (w.look || (w.look = new V3())).set(Player.x, Player.y + 1.5, Player.z) : null; w.update(dt * 3); } } // (their heads after you, at a third of the frames: they stand still)
      else if (tk) { w.lookAt = null; w.update(dt * 10); }
    }
    // the legs' checkpoints: through each, the clock's card (story.js's one card: the hours of the road)
    if (!Net.guest_) for (const [k, T] of [['16:30', CH5.LEG2], ['18:10', CH5.LEG3]]) { const q = TownArt.LINE.cards[k]; if (Campaign.clock < T && H.some((h) => h.z < q[1])) { Campaign.clock = T; Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); } }
    // where the story goes no further yet: the street opening at 18:10, the turn's card (18:17 is the next landing)
    // ─── [Day 3 · 18:17] "The whole crowd turns at once.": out onto the fight floor, the clock's 18:17 (its card); the turn rolls from the
    // centre of town (the Heart's side) up the road toward them, as the mesh rolls (05:30: "the ones nearest the source go first"): each one
    // faces you as it reaches them, the near ones' eyes the taken's (Day2.blueEyes), the far tier's turned where they stand. Then the fight
    if (f.ph === 'road' && !Net.guest_ && Campaign.clock >= CH5.LEG3 && H.some((h) => h.z < TownArt.LINE.floor[3] - 2)) this.turn(S);
    if (f.ph === 'turn' || f.ph === 'fight') { this.ripple(S); this.lookTick(S, dt); this.close(S, dt); } // (done: the rest stand where the fight left them, none to wake)
    if (f.ph === 'fight' && !Net.guest_) this.fightTick(S, dt);
    // halfway down the queue, Vee sees it (the storyboard's two lines, said over the fight: an aside, never a stop)
    if (f.ph === 'fight' && !Net.guest_ && !f.asked && f.kills >= CH5.KILLS[Net.connected ? 1 : 0] / 2) { f.asked = true; Dialogue.aside([{ who: 'VEE', text: 'You need a minute. I can cover you.' }, { who: 'CLYDE', text: "I'm fine. Keep going." }]); }
    // ─── [Day 3 · 00:16] "After so long, the fight finally ends, and they drop, so exhausted, so tired.": either of you at the kerb seats
    // against the line (the host's word) and they sit, a held scene (the story's, rule 6's exception: the talk goes on by your hold)
    if (f.ph === 'done' && !Net.guest_) { const q = TownArt.LINE.seats; if (H.some((h) => Math.hypot(h.x - (q[0][0] + q[1][0]) / 2, h.z - q[0][1] - 1) < 3 && h.y < 3)) { this.send({ a: 'sit' }); this.sitBegin(S); } }
    if (f.ph === 'sit' || f.ph === 'quiet' || f.ph === 'card') this.sitTick(S, dt);
  },
  // Clyde, tiring (the storyboard: "His movement is sluggish, his parries build slowly, his Counters do less and less, and his mobility is
  // crumbling"): from the fight's start a ramp over CH5.TIRE s down to CH5.FLOOR, kept through the end and the sit. On whichever machine
  // plays him (solo Clyde feels it; solo Vee sees the stand-in's Clyde slow in its own game; in co-op his player's). Never the parry itself:
  // its window and its cost stay whole (the decline is felt, not a lock). 1 for Vee, and outside the fight
  tired(P = Player) {
    const S = this.scene, f = S && S.f; if (!f || P.hero !== 'clyde' || (f.ph !== 'fight' && f.ph !== 'done')) return 1;
    const t = S.T - (f.fightT ?? (f.fightT = S.T)), k = Math.min(1, t / CH5.TIRE); return 1 - (1 - CH5.FLOOR) * k * k * (3 - 2 * k);
  },
  // one of them woken: its body the enemy's (Day 2's join), on every machine (the host's word)
  join(S, w, fight = false) { if (w.gone) return; w.gone = true; if (S.eyes) this.eye(S, w); if (w.farPin) CastFar.unpin(w.fig, w); w.fig.setVisible(false); if (Net.guest_) return; this.woke1(w.i); const e = Cast.take(w, { leash: World.area, hpMult: Net.connected ? 1.2 : 1 }); if (e) { e.road = true; e.y = w.y; e.yaw = w.yaw; e.cooldown = 0.5; if (e.fig && e.fig.eye) e.fig.eye.material.color.set('#58bfff'); } this.send({ a: 'join', i: w.i }); },
  turn(S) { const f = S.f; if (f.ph !== 'road') return; f.ph = 'turn'; f.turnT = S.T; f.look = { t: 0, at: Time.real }; this.hear(); if (Net.guest_) return; this.send({ a: 'turn' }); Campaign.clock = Math.max(Campaign.clock, CH5.TURN); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); },
  // its sound, the 06:17 wave's own (the same broadcast, heard close now): the town's bed rising as it nears, three rings over it, on each
  // machine its own (Settings → The town's screams)
  hear() { if (typeof OldStrip === 'undefined') return; OldStrip.scream({ bed: true, len: 6, d0: 0.35, d1: 1 }); for (const [dt, d] of [[0.6, 0.7], [1.8, 0.85], [3.0, 1]]) setTimeout(() => { if (this.scene && this.scene.f.ph !== 'road') OldStrip.scream({ d, pan: crand(-0.3, 0.3) }); }, dt * 1000); },
  // the one held look the chapter earns (HQ's call, rule 5): from the floor down the road toward the line as it starts there, the farthest
  // first; any input after 0.5 s lets go and the camera glides home
  lookTick(S, dt) {
    const f = S.f, q = f.look; if (!q || q.done) return; q.t += dt;
    if (q.t > 3.6 || Rooftop.letGo(q) || Player.state === 'dead') { q.done = true; if (f.framed) { f.framed = false; Cam.cine = null; } return; }
    const T = TownArt.LINE.turn; shot(new V3(T[0] + 2.2, 3.1, T[1] + 9), new V3(T[0] - 1, 2.2, T[1] - 40), q.t < 0.1 ? 1.6 : 2.5, -6); f.framed = true;
  },
  // each one's moment: its distance from the centre of town over the ripple's speed, the farthest from you first
  ripple(S) {
    const f = S.f, c = CH5.HEART, t = S.T - (f.turnT ?? -99); if (f.rippled) return; let left = 0;
    for (const w of S.crowd) { if (w.gone || w.turned) continue; const at = (Math.hypot(w.x - c[0], w.z - c[1]) - (f.d0 ?? (f.d0 = Math.min(...S.crowd.map((q) => Math.hypot(q.x - c[0], q.z - c[1])))))) / CH5.RIPPLE;
      if (t >= at) this.turn1(S, w); else left++; }
    if (!left) { f.rippled = true; if (f.ph === 'turn') { f.ph = 'fight'; f.fightT = S.T; } }
  },
  // one turned: facing the fight floor, its eyes the taken's when it's on its own body; in the far tier its place again with its new facing
  turn1(S, w) {
    w.turned = true; const T = TownArt.LINE.turn, y1 = Math.atan2(T[0] - w.x, T[1] - w.z); if (S.eyes) { w.yaw = y1; this.eye(S, w); }
    if (w.farPin) { w.yaw = y1; CastFar.pinMove(w); w.anim.setProc(kidPose, 0.05); return; } // (its walk, if it comes near and off the far tier)
    // near, on its body: snapped round in a fifth of a second with a jolt through the head and the shoulders (HQ's gate: "the motion is the read")
    w.snap = { from: w.yaw, to: y1, t: 0 }; if (typeof Day2 !== 'undefined' && Day2.blueEyes) Day2.blueEyes(w);
    w.act = (e, out) => { if (!e.snap) return false; copyPose(A.CAST_REST, out); const k = Math.min(1, e.snap.t / 0.2), j = Math.sin(Math.PI * Math.min(1, e.snap.t / 0.35)); out.hdP = (out.hdP || 0) - 0.35 * j; out.lean = (out.lean || 0) + 0.12 * j; out.hdY = (out.hdY || 0) + 0.4 * j * (1 - k); }; w.anim.setProc(kidPose, 0.05); // (the walker's own pose from here: the snap over the cast's rest, then its walk as it closes)
  },
  // the mass closing in (HQ's gate: "the turned crowd must close in as a mass while only the queue's 6/8 fight"): the ground ones step toward
  // the floor till a ring round it, a stride every tenth frame for one in the far tier (its place rewritten, no pose), walking on its body near
  close(S, dt) {
    const T = TownArt.LINE.turn, R0 = CH5.RING;
    for (const w of S.crowd) { if (w.gone || !w.turned) continue;
      if (w.snap) { w.snap.t += dt; w.yaw = w.snap.from + wrapAngle(w.snap.to - w.snap.from) * Math.min(1, w.snap.t / 0.2); if (w.snap.t > 0.4) w.snap = null; }
      if (!w.ground) continue; const dx = T[0] - w.x, dz = T[1] - w.z, d = Math.hypot(dx, dz); if (d <= R0) continue;
      if (w.farPin) { if (w.tickN !== 0) continue; const st = Math.min(CH5.STEP, d - R0); w.x += dx / d * st; w.z += dz / d * st; w.y = World.groundAt(w.x, w.z, 1); w.yaw = Math.atan2(dx, dz); CastFar.pinMove(w); if (S.eyes) this.eye(S, w); }
      else if (!w.snap) { w.mv = true; w.step(dt, dx / d * 1.2, dz / d * 1.2, 4); w.yaw = Math.atan2(dx, dz); w.y = World.groundAt(w.x, w.z, 1); if (S.eyes && w.tickN === 0) this.eye(S, w); } }
  },
  turned(S, now) { for (const w of S.crowd) if (!w.gone) { this.turn1(S, w); w.snap = null; } S.f.rippled = true; },
  // the fight (the host's): the ground ones nearest the floor come, the queue's six (eight in co-op) at a time, till enough are down; the
  // terraces watch (HQ: only the awake and the near are full bodies)
  fightTick(S, dt) {
    const f = S.f, T = TownArt.LINE.turn, need = CH5.KILLS[Net.connected ? 1 : 0], cap = Net.connected ? 8 : 6, alive = Enemies.list.filter((e) => e.alive && e.road).length;
    if (f.kills >= need) { if (!alive) this.done(S); return; }
    if (!f.rippled || alive >= cap || (f.nextT || 0) > S.T) return; f.nextT = S.T + 0.7 + crand(0, 0.5);
    const w = S.crowd.filter((q) => q.ground && !q.gone).sort((a, b) => Math.hypot(a.x - T[0], a.z - T[1]) - Math.hypot(b.x - T[0], b.z - T[1]))[0]; if (w) this.join(S, w, true);
  },
  done(S) { const f = S.f; if (f.ph === 'done') return; f.ph = 'done'; if (Net.guest_) return; this.send({ a: 'done' }); Campaign.clock = Math.max(Campaign.clock, CH5.END); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); },
  // they sit: their two bodies on the seats (the player's and the partner's hidden for it), facing back up the road they came, the hazard lamp
  // over them warming their rims (Rafe's way: the key light, the place lane's lamp); Clyde on the left, so he leans into her
  sitBegin(S) {
    const f = S.f; if (f.ph !== 'done') return; f.ph = 'sit'; f.T = 0; Game.state = 'cutscene'; Player.visible = false; if (Partner.fig) Partner.fig.setVisible(false); if (S.mate) S.mate.fig.setVisible(false);
    for (const e of Enemies.list) if (e.alive && e.road) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' });
    const q = TownArt.LINE.seats, at = (k) => ({ x: q[k][0] + (k ? -0.2 : 0.38), y: World.groundAt(q[k][0], q[k][1] + 0.9, 1), z: q[k][1], yaw: 0, world: true }); // (the street at their feet: the seat's own top reads as ground)
    // (close on the bench, the seats' two places drawn in: near enough that he can rest against her)
    const C = f.C = new Kid('clyde', 'adult', at(0)), V = f.V = new Kid('vee', 'adult', at(1)); S.kids.push(C, V);
    C.act = (e, out) => this.sitAct.C(e, out, f.laugh || 0, f.lean || 0); V.act = (e, out) => this.sitAct.V(e, out, f.lean || 0);
    const cx = (q[0][0] + q[1][0]) / 2; cutTo(new V3(cx + 0.5, 1.15, q[0][1] + 3.1), new V3(cx, 0.8, q[0][1])); // (a cut to them: the play camera's 50 m back up the road)
  },
  // the two on the seats (Chapter 6 takes them from here, agreed with its lane 2026-11-03): he laughs, his shoulders shaking (L), then it slows
  // and he goes quiet, his head down onto her shoulder (k); she leans her head to his
  sitAct: {
    base(e, out) { KP.sit(e, out); out.hy = -e.build.hipH + 0.5; out.fRz = 0.26; out.fLz = 0.24; out.rL = out.rR = 0.2; out.aL = -0.25; out.aR = 0.25; out.yL = out.yR = -0.4; },
    C(e, out, L = 0, k = 1) { Road.sitAct.base(e, out); out.lean = 0.28 + 0.06 * L * Math.sin(e.time * 15) + 0.1 * k; out.hdP = 0.25 + 0.05 * L * Math.sin(e.time * 15 + 1) + 0.35 * k; out.roll = (out.roll || 0) - 0.34 * k; out.hdR = (out.hdR || 0) - 0.6 * k; },
    V(e, out, k = 1) { Road.sitAct.base(e, out); out.lean = 0.22; out.hdP = 0.12 + 0.1 * k; out.hdR = (out.hdR || 0) + 0.3 * k; out.hdY = (out.hdY || 0) + 0.25 * k; },
  },
  sitTick(S, dt) {
    const f = S.f, L = TownArt.LINE, q = L.seats, m = L.lamp, cx = (q[0][0] + q[1][0]) / 2, z = q[0][1]; f.T += dt;
    FX.keyLight(m[0], m[1], m[2], 0.9, m[3]); shot(new V3(cx + 0.5, 1.15, z + 3.1), new V3(cx, 0.8, z), 1.4, -8);
    const d = Dialogue.cur; if (f.ph === 'sit') f.laugh = d && d.lines && d.i >= 4 ? Math.min(1, (f.laugh || 0) + dt * 3) : f.laugh || 0;
    if (f.ph === 'sit' && f.T > 1.4 && !f.talked && !Net.guest_) { f.talked = true;
      Dialogue.talk([{ who: 'VEE', text: "I think I know where it's coming from." }, { who: 'CLYDE', text: 'Hm?' }, { who: 'VEE', text: 'When they all turned. It rolled. Like you said, a ripple.' },
        { who: 'VEE', text: 'The crowd was big enough that I could almost see it. It came from the centre of town.' }, { who: 'CLYDE', text: 'You were doing maths. In that.' }, { who: 'VEE', text: 'You taught me.' }],
        { key: 'd3-line-sit', onDone: () => { this.send({ a: 'quiet' }); this.quietBegin(S); } }); }
    // "He's still laughing when he slows down and goes quiet. Vee thinks he's passed out from exhaustion. She lets him rest against her."
    if (f.ph === 'quiet') { f.qT += dt; f.laugh = Math.max(0, 1 - f.qT / 3) ** 2; f.lean = Ease.inOutSine(clamp01((f.qT - 1.6) / 2.6)); if (f.qT > 6.5 && typeof Chapter6 !== 'undefined') { if (!Net.guest_) this.handoff(S); } else if (f.qT > 6.5) { f.ph = 'card'; f.cont = { t: 0, at: Time.real }; Game.banner = { text: 'TO BE CONTINUED', over: 'DAY 4 · 00:16', t: 0, hold: true, strip: true }; } }
    // the clock: 00:16, held over them till you let go (any input after 0.6 s), then back to the road where they sat
    if (f.ph === 'card') { f.cont.t += dt; if (Rooftop.letGo(f.cont, 0.6)) this.sitEnd(S); }
  },
  // Chapter 6's (its lane's, 2026-11-03): the host's word, on each machine; the two Kids and the place are its from here
  handoff(S) { const f = S.f; if (f.ph !== 'quiet') return; f.ph = 'slept'; if (!Net.guest_) this.send({ a: 'ch6' }); Chapter6.start(S); },
  quietBegin(S) { const f = S.f; if (f.ph !== 'sit') return; f.ph = 'quiet'; f.qT = 0; },
  sitEnd(S) {
    const f = S.f; f.ph = 'rest'; if (Game.banner && Game.banner.strip) Game.banner = null; for (const k of [f.C, f.V]) { S.kids.splice(S.kids.indexOf(k), 1); k.dispose(); } f.C = f.V = null;
    const P = Player, q = TownArt.LINE.seats[P.hero === 'clyde' ? 0 : 1]; P.x = q[0]; P.z = q[1] + 1.1; P.y = World.groundAt(P.x, P.z, 1); P.vx = P.vz = P.vy = 0; P.yaw = 0; P.onGround = true; Player.visible = true;
    if (Partner.fig && Net.connected) Partner.fig.setVisible(true); if (S.mate) { S.mate.fig.setVisible(true); S.mate.x = TownArt.LINE.seats[P.hero === 'clyde' ? 1 : 0][0]; S.mate.z = P.z; }
    Cam.yaw = Math.PI; Cam.cine = null; Game.state = 'play';
  },
  net(m) { const S = this.scene; if (!S) return;
    if (m.a === 'crowd?' && Net.host_) { this.send({ a: 'crowd', gone: this.woke() }); return; }
    if (m.a === 'crowd' && Net.guest_) { const gone = new Set(m.gone); for (const w of S.crowd) if (gone.has(w.i)) this.join(S, w); return; }
    if (m.a === 'sit') { this.sitBegin(S); return; } if (m.a === 'quiet') { this.quietBegin(S); return; } if (m.a === 'ch6' && typeof Chapter6 !== 'undefined') { this.handoff(S); return; } if (m.a === 'join') { const w = S.crowd.find((q) => q.i === m.i); if (w) this.join(S, w); } else if (m.a === 'turn') this.turn(S); else if (m.a === 'done') this.done(S); },
};
// the decline's four (Road.tired): his feet, his Weight from a parry, his blows and Counters, his jump (by its speed: a 0.85 jump
// at the floor, about 72% of the height)
{ const g0 = Player.gaitSpeed; Player.gaitSpeed = function () { return g0.call(this) * Road.tired(this); }; }
{ const w0 = Combat.weightBonus; Combat.weightBonus = function () { return w0.call(this) * Road.tired(); }; }
{ const d0 = Combat.dmgBonus; Combat.dmgBonus = function () { return d0.call(this) * Road.tired(); }; }
{ const j0 = Player.jump; Player.jump = function (v, ...a) { const k = Road.tired(this); return j0.call(this, k < 1 ? v * (1 - (1 - k) / 2) : v, ...a); }; } // (...a: the jump's other arguments carried through: a hero's own take-off cue, movement.js)
// the sit's held scene runs the camera and the world itself (Day 2's way: Cutscene's own tick has no scene of ours)
{ const c0 = Cutscene.tick; Cutscene.tick = function (dt) { const f = Road.scene && Road.scene.f; if (f && (f.ph === 'sit' || f.ph === 'quiet' || f.ph === 'card') && Game.state === 'cutscene') { Cam.update(dt, null); World.update(dt, 0.3); FX.update(dt, dt); FX.realTick(dt); Time.real += dt; return; } return c0.call(this, dt); }; }
{ const k0 = Game.onEnemyKilled; Game.onEnemyKilled = function (e) { const r = k0.apply(this, arguments); try { const S = Road.scene; if (S && e && e.road && !Net.guest_) S.f.kills++; } catch (err) { console.warn('road kill', err); } return r; }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Road.tick(dt); } catch (e) { console.warn('road', e); } return t0.call(this, dt); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'road') { Road.net(m); return; } return n0.call(this, m); }; }
// the line is a story place from Day 3 15:00 (the port's gates)
{ const c0 = Campaign.clean; Campaign.clean = function (s) { if (s && s.place === 'line' && !s.explore && s.clock >= CH5.ROAD) { const r = c0.call(this, { ...s, explore: true }); return r && { ...r, explore: false }; } return c0.call(this, s); }; }
{ const a0 = Campaign.action; Campaign.action = function () { if (Road.beat()) return ''; return a0.call(this); }; }
{ const u0 = Campaign.use; Campaign.use = function () { if (Road.beat()) return; return u0.call(this); }; }
{ const t0 = Campaign.travel; Campaign.travel = function () { if (Road.beat()) return; return t0.apply(this, arguments); }; }
{ const o0 = Campaign.objective; Campaign.objective = function () { if (Road.beat() && !(Road.scene && Road.scene.f.ph === 'slept')) { const f = Road.scene && Road.scene.f, ph = f && f.ph; return ph === 'turn' || ph === 'fight' ? 'Survive.' : ph === 'done' || ph === 'sit' || ph === 'quiet' || ph === 'card' || ph === 'rest' ? 'The line.' : Campaign.clock >= CH5.LEG3 ? 'Where the street opens.' : 'The hub. Through the quarantine line.'; } return o0.apply(this, arguments); }; } // (written)
