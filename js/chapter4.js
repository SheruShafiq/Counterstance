'use strict';
// ─── Counterstance · Chapter 4, Inside the Heart (CS-030; Storyboard.md "Chapter 4: Inside the Heart") ─────────────────────────────────
// [Day 3 · 01:40] The outer works: "Service tunnels in the reactor's outer shielding: warm, humming, the Heart's light through the gaps.
// They grew up down here." Played, on the world-look lane's place ('works', its night look: the braces every two metres, the gaps' light,
// her first bad cut and the seam beside it on the west shielding). Two stops on the walk, each the player's: at the scorch mark Clyde's hand
// on it (yours as Clyde, HOLD F; as Vee he goes to it himself) and the first half of the talk; at the seam Vee's hand on it (yours as Vee,
// HOLD F; as Clyde she does) and the rest: "It used to be a joke." Co-op: the host runs the talk; each machine its own hero's hand.
const CH4 = { WORKS: 178800, STRIP: 183600, BCAST: 192600, WAVE: 195420, LOG: 201600, SCORCH: new THREE.Vector3(-11.9, 1.5, 13.0), SEAM: new THREE.Vector3(-11.9, 1.5, 14.4) };
const Chapter4 = {
  scene: null,
  beat() { return typeof Campaign !== 'undefined' && Game.mode === 'campaign' && !Campaign.explore && Campaign.place === 'works' ? 'works' : null; },
  send(o) { if (Net.connected) Net.send('ev', { t: 'pro', k: 'ch4', ...o }); },
  hero(id) { return Player.hero === id ? Player : Net.connected && Partner.here ? Partner : this.scene && this.scene.mate; },
  tick(dt) {
    if (!this.beat()) { if (this.scene) this.leave(); return; }
    if (!this.scene || this.scene.serial !== Campaign.entry) this.enter();
    const S = this.scene; S.T += dt; this.works(S, dt); for (const k of S.kids) k.update(dt);
  },
  enter() {
    this.leave(); const S = this.scene = { serial: Campaign.entry, T: 0, kids: [], f: { ph: 'walk' }, mate: null }, P = Player;
    if (!Net.connected) { const o = P.hero === 'clyde' ? 'vee' : 'clyde'; S.mate = new Kid(o, 'adult', { x: P.x + 1, y: P.y, z: P.z + 0.6, yaw: P.yaw, world: true }); S.kids.push(S.mate); } // (solo: the other one, beside you)
    Combat.debt = Math.max(Combat.debt || 0, 3); // (a tier in hand: the crew way's charged jump needs one, the world-look lane's measure: a free charge peaks at 8.8 m, the gantry's 12)
  },
  leave() { const S = this.scene; if (!S) return; this.scene = null; if (S.f.framed) Cam.cine = null; for (const k of S.kids) k.dispose(); Dialogue.drop('scorch'); Dialogue.drop('seam'); },
  follow(S, dt) { const k = S.mate; if (!k || k.busy) return; const P = Player, tx = P.x - Math.cos(P.yaw) * 0.8, tz = P.z + Math.sin(P.yaw) * 0.8, dx = tx - k.x, dz = tz - k.z, d = Math.hypot(dx, dz), v = Math.min(5.5, d * 2.5); k.step(dt, d > 0.15 ? dx / d * v : 0, d > 0.15 ? dz / d * v : 0, 6); if (Math.abs(k.y - P.y) > 1.5) { k.x = tx; k.z = tz; k.y = P.y; } if (d < 0.4) k.face(k.x + Math.sin(P.yaw), k.z + Math.cos(P.yaw), dt, 4); },
  // a stand-in's hand to a spot on the wall: walk to it, face it, reach (the rig's own arm: club.js handTo)
  reach(S, k, at, dt) { const tx = at.x + 0.75, tz = at.z, dx = tx - k.x, dz = tz - k.z, d = Math.hypot(dx, dz); k.busy = true; if (d > 0.2) { k.step(dt, dx / d * 3.2, dz / d * 3.2, 6); return false; } k.face(at.x, at.z, dt, 6); k.act = (e, out) => { Club.handTo(e, out, at, 1); Club.lookAt(e, out, at, 0.8); }; return true; },
  works(S, dt) {
    const f = S.f, P = Player, C = this.hero('clyde'), V = this.hero('vee'), dS = P.y < 2.5 ? Math.hypot(P.x - CH4.SCORCH.x, P.z - CH4.SCORCH.z) : 99; // (on the floor, under the walkway: the marks are low on the west shielding)
    if (S.mate && !S.mate.busy) this.follow(S, dt);
    if (!f.crew && (P.y > 11 || P.z < 22)) f.crew = true; // (up on the crew way, or past where it ends: its objective done)
    // the scorch mark: within 5 m, Clyde's to touch
    if (f.ph === 'walk' && dS < 5 && !f.near) { f.near = true; if (!Net.guest_) this.send({ a: 'near' }); }
    if (f.near && !f.touched) {
      if (C === P && !f.offer1) { f.offer1 = true; Dialogue.offer({ id: 'scorch', local: true, label: 'TOUCH IT', near: () => Player.y < 2.5 && Math.hypot(Player.x - CH4.SCORCH.x, Player.z - CH4.SCORCH.z) < 2.0, enter: () => { this.touch(S); this.send({ a: 'touch' }); } }); } // (written)
      else if (C === S.mate && this.reach(S, C, CH4.SCORCH, dt) && !f.touchT) { f.touchT = S.T; } if (f.touchT && S.T - f.touchT > 0.6 && !f.touched) this.touch(S);
    }
    if (f.touched && C === P) f.hand = f.ph === 'walk' ? CH4.SCORCH : null; // (his hand on it while it's talked about: the hero's pose hook below)
    // the seam: after the first half, Vee's to lay her hand on
    if (f.ph === 'seam' && !f.laid) {
      if (V === P && !f.offer2) { f.offer2 = true; Dialogue.offer({ id: 'seam', local: true, label: 'THE SEAM', near: () => Player.y < 2.5 && Math.hypot(Player.x - CH4.SEAM.x, Player.z - CH4.SEAM.z) < 2.0, enter: () => { this.lay(S); this.send({ a: 'lay' }); } }); } // (written)
      else if (V === S.mate && this.reach(S, V, CH4.SEAM, dt) && !f.layT) f.layT = S.T; if (f.layT && S.T - f.layT > 0.6 && !f.laid) this.lay(S);
    }
    if (f.laid && V === P && f.ph === 'talk2') f.hand = CH4.SEAM;
    if (f.ph === 'on' && f.hand) f.hand = null;
    // the Heart's warm light through the gaps on them, and the work lamps' cold: the tunnel's own (the night look); a key on the two at the wall
    if (f.touched && f.ph !== 'on') FX.keyLight(-10.2, 3.4, 13.6, 0.7, '#ffb070');
    this.twoShot(S, dt, C, V);
  },
  // each talk at the wall a two-shot (HQ, FB-1157: 'clyde seam' framed like 'vee joke'): from the tunnel's middle, side-on to the two of them
  // and the wall they touch, both whole in frame; held while the talk runs, any move of yours after 0.5 s lets go of it for that talk
  twoShot(S, dt, C, V) {
    const f = S.f, atSeam = f.ph === 'seam' && V === Player && Player.y < 2.5 && Math.hypot(Player.x - CH4.SEAM.x, Player.z - CH4.SEAM.z) < 2.5, k = f.touched && f.ph === 'walk' ? 1 : f.ph === 'talk2' ? 2 : atSeam ? 3 : 0, on = k && (k === 3 || Dialogue.cur) && C && V && !f.let?.[k]; // (3: at the seam's prompt, the same frame before the talk: the play camera there sat between the wall and a brace, the playthrough lane 2026-11-01)
    if (!on) { if (f.framed) { f.framed = false; Cam.cine = null; } f.tsT = 0; f.ts = null; return; }
    if (f.tsK !== k) { f.tsK = k; f.ts = null; f.tsT = 0; } // (a new shot, a new hold: the F that laid her hand at the prompt's frame isn't a move in the talk's)
    f.tsT = (f.tsT || 0) + dt; if (f.ts) f.ts.t = f.tsT;
    if (Rooftop.letGo(f.ts ||= { t: 0 }) && f.tsT > 0.5 && k !== 3) { (f.let ||= {})[k] = true; f.framed = false; Cam.cine = null; return; } // (the prompt's frame, 3, holds while you stand at it: walking up to it is keys, and stepping off it ends it)
    const at = k === 1 ? CH4.SCORCH : CH4.SEAM, o = k === 1 ? V : C, near = Math.hypot(o.x - at.x, o.z - at.z) < 3.5, h = new V3(at.x + 0.8, 0, at.z), y = Player.y;
    const d = near ? new V3(o.x - h.x, 0, o.z - h.z) : new V3(1, 0, 0); if (d.length() < 0.3) d.set(1, 0, 0); d.normalize(); const sd = new V3(-d.z, 0, d.x), M = near ? h.clone().lerp(new V3(o.x, 0, o.z), 0.5) : h, look = new V3(M.x, y + 1.2, M.z);
    const tries = k > 1 ? [[2.6, 2.2], [2.6, -2.2], [3.2, 1.6], [3.2, -1.6], [2.0, 2.8], [2.0, -2.8], [3.6, 0.8], [3.6, -0.8]] : []; // (the seam's: off the wall on the diagonal, side-on to the wall and the two at it, never square behind them: as Clyde the perpendicular put the camera at their backs, HQ's gate 2026-11-01)
    for (const r of [3.3, 2.7, 2.2, 3.9]) for (const sg of [1, -1]) for (const dz of [0, 0.8, -0.8]) tries.push([sd.x * sg * r + d.x * 0.5, sd.z * sg * r + d.z * 0.5 + dz]); // (perpendicular to the line between them, either side, a step along the tunnel either way)
    const cam = (f.camAt ||= {})[k] ||= this.clearSpot(look, tries.filter((q) => look.x + q[0] > at.x + 0.7), y + 1.55, [new V3(C.x, C.y + 1.5, C.z), new V3(V.x, V.y + 1.5, V.z), new V3(at.x + 0.1, at.y, at.z)]); // (framed on the hand at the wall and the other beside it, if near; the first spot with nothing between it and them)
    shot(cam, look, f.tsT < 0.1 ? 1.4 : 3, -4); f.framed = true;
  },
  // a camera spot off the wall (dx out into the tunnel, dz along it) with a clear line to what it looks at, and to each of also (their heads, the
  // mark): no post of the walkway between the two of them (HQ's gate, 2026-11-01); sampled every 10 cm, a post is 30. The nearest the first try
  // that's clear to all; else the one clear to most; the open middle first among equals
  clearSpot(look, tries, y, also = []) {
    const line = (p, q) => { const n = Math.max(10, Math.ceil(p.distanceTo(q) / 0.1)); for (let i = 1; i < n; i++) { const u = i / n; if (World.solidAt(p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u, p.z + (q.z - p.z) * u)) return false; } return true; };
    let best = null, bn = -1; for (const [dx, dz] of tries) { const p = new V3(look.x + dx, y, look.z + dz); if (World.solidAt(p.x, p.y, p.z)) continue; const n = [look, ...also].filter((q) => line(p, q)).length; if (n > bn) { bn = n; best = p; if (n === also.length + 1) break; } } return best || new V3(look.x + 2, y, look.z);
  },
  touch(S) {
    const f = S.f; if (f.touched) return; f.touched = true; Dialogue.drop('scorch'); if (Net.guest_) return;
    Dialogue.talk([{ who: 'CLYDE', text: 'Your first cut.' }, { who: 'VEE', text: 'My first bad cut.' }, { who: 'CLYDE', text: 'You cried for an hour.' }, { who: 'VEE', text: 'Forty minutes.' }], { key: 'd3-works-0', onDone: () => { f.ph = 'seam'; this.send({ a: 'ph', ph: 'seam' }); if (S.mate) { S.mate.busy = false; S.mate.act = null; } } });
  },
  lay(S) {
    const f = S.f; if (f.laid) return; f.laid = true; f.ph = 'talk2'; Dialogue.drop('seam'); if (Net.guest_) return;
    Dialogue.talk([{ who: 'CLYDE', text: 'Braces every two metres.' }, { who: 'VEE', text: 'You cut between them.' }, { who: 'CLYDE', text: 'Never through.' }, { who: 'VEE', text: 'One cut through a brace on the live ring and the whole town goes.' }, { who: 'CLYDE', text: 'You used to say that to scare the new kids.' }, { who: 'VEE', text: 'It used to be a joke.' }], { key: 'd3-works-1', onDone: () => { f.ph = 'on'; this.send({ a: 'ph', ph: 'on' }); if (S.mate) { S.mate.busy = false; S.mate.act = null; } Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); } });
  },
  net(m) { const S = this.scene; if (!S) return; const f = S.f; if (m.a === 'near') f.near = true; else if (m.a === 'touch') this.touch(S); else if (m.a === 'lay') this.lay(S); else if (m.a === 'ph') { f.ph = m.ph; if (m.ph === 'seam') f.touched = true; } },
  // the hero's own hand on the wall (yours, when it's your hero's to touch)
  pose(e, p) { const S = this.scene, at = S && S.f.hand; if (!at || e !== Player) return; Club.handTo(e, p, at, 1); Club.lookAt(e, p, at, 0.7); },
};
// the works is a story place from Day 3 01:40 (clean() knows only the first places: the roof's way)
{ const c0 = Campaign.clean; Campaign.clean = function (s) { if (s && s.place === 'works' && !s.explore && s.clock >= CH4.WORKS) { const r = c0.call(this, { ...s, explore: true }); return r && { ...r, explore: false }; } return c0.call(this, s); }; }
for (const id of Object.keys(HEROES)) { const H = HEROES[id], p0 = H.pose; H.pose = function (e, pose, dt) { if (p0) p0.call(this, e, pose, dt); if (e === Player) Chapter4.pose(e, pose); }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Chapter4.tick(dt); } catch (e) { console.warn('chapter4', e); } return t0.call(this, dt); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'ch4') { Chapter4.net(m); return; } return n0.call(this, m); }; }
// the works' far exit after the talk: the old strip at 03:00; until then (and on the strip) the exit's offer is the story's
Chapter4.toStrip = function () { if (Net.guest_) { Net.send('ev', { t: 'campaignUse' }); return; } if (Net.connected && Partner.here && (!Campaign.nearExit(Partner) || Partner.state === 'dead')) { Campaign.say('Wait for your partner at the exit.'); return; } Campaign.start({ v: 1, place: 'strip', stage: 5, clock: CH4.STRIP, explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath }); };
Chapter4.ready = function () { const f = this.beat() && this.scene && this.scene.f; return !!f && f.ph === 'on' && Campaign.nearExit(); };
// walking into it carries you on (the user, FB-1170: "it should all transition seemlessly into eachother"): campaign.js's passage (the arcade
// lane's: a fade, both players in co-op) through the gate here; a build without it walks you on from the works' own tick
Chapter4.exit = function () { if (OldStrip.beat()) return OldStrip.exit(); if (!this.beat()) return undefined; return this.ready() ? 'Go to The Old Honeymoon Strip' : ''; };
{ const w0 = Chapter4.works; Chapter4.works = function (S, dt) { w0.call(this, S, dt); if (typeof Campaign.passage !== 'function' && Game.state === 'play' && this.ready() && !(S.f.goT > S.T)) { S.f.goT = S.T + 1.5; this.toStrip(); } }; } // (without campaign.js's passage: once a second and a half, a partner still on the way waited for)
{ const a0 = Campaign.action; Campaign.action = function () { const r = Chapter4.exit(); return r !== undefined ? r : a0.call(this); }; }
{ const u0 = Campaign.use; Campaign.use = function () { if (Chapter4.exit() === undefined) return u0.call(this); if (OldStrip.beat()) { if (OldStrip.exit() && Game.state === 'play') OldStrip.go(); return; } if (Chapter4.ready() && Game.state === 'play') Chapter4.toStrip(); }; }
{ const t0 = Campaign.travel; Campaign.travel = function () { if (Chapter4.exit() === undefined) return t0.apply(this, arguments); if (OldStrip.beat()) { if (OldStrip.exit()) OldStrip.go(); return; } if (Chapter4.ready()) Chapter4.toStrip(); }; } // (a guest's walk-in arrives as travel: gated the same, day2.js's lesson)
{ const o0 = Campaign.objective; Campaign.objective = function () { if (Chapter4.beat()) { const f = Chapter4.scene && Chapter4.scene.f; return !f ? '' : f.ph === 'walk' && !f.crew && Unlocks.has('chargedJump') ? 'The crew way, up: a charged jump from the crossing.' : f.ph === 'walk' ? 'Through the outer works.' : f.ph === 'seam' && Player.hero === 'vee' ? 'The seam.' : f.ph === 'on' ? 'The far exit.' : ''; } return o0.apply(this, arguments); }; } // (written)

// ─── [Day 3 · 03:00] The old strip ─────────────────────────────────────────────────────────────────────────────────────────────────────
// "The tunnels' far exit opens onto the old honeymoon strip: the resorts the town was once famous for, dead for twenty years. Hotel towers dark,
// heart-shaped pools frozen solid, a faded sign over all of it: LOVE TOWN ... A second Playground, made of ruins: towers to grapple between,
// and room for every Counter tier and the abilities from the parts they've taken." On the world-look lane's place (town.js stripNight and
// Strip.at, agreed 2026-10-29): out of the tunnel mouth; a few steps on, under the sign, the glance: a held low shot up at LOVE TOWN while the
// two lines play (any input after 0.5 s lets go). Then the strip is theirs until 05:30: the taken stand still among the ruins between waves
// (as on the flight), each waking when it's struck or you come within 2 m, so the sparring is yours to choose (rule 6). Co-op: the host runs
// the beat and the taken; each machine frames its own camera.
const _lensV = new THREE.Vector3();
const OldStrip = {
  scene: null,
  KINDS: ['ronin', 'gunner', 'brute', 'ronin', 'dancer', 'ronin', 'gunner', 'brute'],
  beat() { return typeof Campaign !== 'undefined' && Game.mode === 'campaign' && !Campaign.explore && Campaign.place === 'strip' && typeof Strip !== 'undefined' ? 'strip' : null; },
  send(o) { if (Net.connected) Net.send('ev', { t: 'pro', k: 'strip', ...o }); },
  hero(id) { return Player.hero === id ? Player : Net.connected && Partner.here ? Partner : this.scene && this.scene.mate; },
  tick(dt) {
    if (!this.beat()) { if (this.scene) this.leave(); return; }
    if (!this.scene || this.scene.serial !== Campaign.entry) this.enter();
    const S = this.scene; S.T += dt; this.run(S, dt); for (const k of S.kids) k.update(dt);
  },
  enter() {
    const late = Campaign.clock >= CH4.BCAST, wave = Campaign.clock >= CH4.WAVE, log = Campaign.clock >= CH4.LOG, at = (id) => wave ? [id === 'clyde' ? 1.0 : -1.0, 0, 90] : Strip.at[id] || Strip.at.vee, yaw = Math.PI; // (05:30 too: the rest of the night waited out in the tunnel's warm mouth; 06:17 in it, a step back from its light)
    this.leave(); const S = this.scene = { serial: Campaign.entry, T: 0, kids: [], f: { ph: log ? (this.logged() ? 'onward' : 'morning') : wave ? 'hide' : !late ? 'out' : this.told() ? 'back' : 'climb' }, mate: null }, P = Player, a = at(P.hero);
    P.x = a[0]; P.z = a[2]; P.y = World.groundAt(a[0], a[2], a[1] + 1); P.vx = P.vy = P.vz = 0; P.yaw = yaw; Cam.yaw = yaw + Math.PI; // (out of the mouth, facing down the strip)
    if (!Net.connected) { const o = P.hero === 'clyde' ? 'vee' : 'clyde', b = at(o); S.mate = new Kid(o, 'adult', { x: b[0], y: P.y, z: b[2], yaw, world: true }); S.kids.push(S.mate); } // (solo: the other one, beside you)
    if (log) this.offerLog(S);
    if (Net.guest_) return;
    const gone = this.beaten(); S.f.still = this.spots().map((q, i) => { if (gone.includes(i) || (late && q[2] > 50)) return null; const e = Enemies.spawn(this.KINDS[i % this.KINDS.length], q[0], q[2], { spawn: 'none' }); e.y = World.groundAt(q[0], q[2], q[1] + 1); e.still = true; e.stripI = i; e.yaw = Math.atan2(-q[0], 85 - q[2]); if (e.fig && e.fig.eye) e.fig.eye.material.color.set('#58bfff'); return e; }).filter(Boolean); // (facing the tunnel's mouth, waiting)
    Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true);
  },
  leave() { const S = this.scene; if (!S) return; this.scene = null; if (S.f.framed) Cam.cine = null; for (const k of S.kids) k.dispose(); if (Game.banner && Game.banner.strip) Game.banner = null; },
  // where they stand: each of the world-look lane's spots and a second a few metres off it where the footing is the same (desktop's budget,
  // FB-1167: the strip as full as it wants to feel); the same list on every load, so the beaten stay counted
  // the first group (HQ, CS-032 c and d): three at the foot of the east stair, its head 8 m over them: the lance granted at the seam and the dive
  // at the works' way on both find them within the minute (the bridge at z 60 isn't reached on foot: the stair's head is the high point)
  FIRST: [[13.8, 0, 63.6], [16.4, 0, 64.2], [15.2, 0, 61.8]],
  spots() { const L = this.FIRST.slice(); for (const q of Strip.at.spar) { L.push(q); const a = (q[0] * 7 + q[2] * 3) % 6.28, x = q[0] + Math.sin(a) * 2.6, z = q[2] + Math.cos(a) * 2.6, g = World.groundAt(x, z, q[1] + 1); if (Math.abs(g - q[1]) < 0.3 && !(World.solidAt && World.solidAt(x, q[1] + 0.9, z))) L.push([x, g, z]); } return L; },
  // the ones beaten are gone for good (HQ: "the strip empties as you play"): kept with the save's serial, so a reload doesn't bring them back
  beaten() { const b = store.get('stripBeaten', null); return b && b.serial === Campaign.serial ? b.n : []; },
  beat1(i) { const n = this.beaten(); if (!n.includes(i)) { n.push(i); store.set('stripBeaten', { serial: Campaign.serial, n }); } },
  run(S, dt) {
    const f = S.f, P = Player, V = this.hero('vee'), sg = Strip.at.sign;
    if (S.mate && !S.mate.busy) Chapter4.follow(S, dt);
    if (f.ph === 'out' && !Net.guest_ && S.T > 2.6 && [P, Net.connected && Partner.here ? Partner : null].some((h) => h && Math.hypot(h.x - sg[0], h.z - sg[2]) < 4 && Math.hypot(h.x - Strip.at.start[0], h.z - Strip.at.start[2]) > 2.5)) this.glance(S); // (a few steps out of the mouth, the card gone)
    if (f.look) this.lookHold(S, dt);
    if (!Net.guest_ && f.still) for (const e of f.still) if (!e.alive && !e.counted) { e.counted = true; this.beat1(e.stripI); }
    if (f.ph === 'climb' && !Net.guest_ && [P, Net.connected && Partner.here ? Partner : null].some((h) => h && h.state !== 'dead' && this.onBridge(h))) this.mesh(S);
    if (f.ph === 'mesh') this.meshTick(S, dt);
    if (f.clk && !f.clk.done) this.clockHold(S, dt); // (in any phase: a guest's hold still running when the host's 'back' arrives lets go by itself, the co-op run 2026-11-01)
    if (f.ph === 'back' && !Net.guest_) this.toMouth(S, dt);
    if (f.ph === 'hide' || f.ph === 'after') this.waveTick(S, dt);
    if (f.ph === 'log') this.logTick(S, dt);
    if (f.ph === 'onward') this.card(S, dt, this.FAR, 'DAY 3 · 10:30'); // (where the story goes no further yet: the port at 10:30, the 03:00 card's rule)
    if (f.ph === 'free' && typeof Campaign.passage !== 'function' && Game.state === 'play' && Campaign.nearExit() && !(f.goT > S.T)) { f.goT = S.T + 1.5; this.go(); } // (without campaign.js's passage: walked on from here, the works' way)
    if (V && V !== P && V.lookAt !== undefined) V.lookAt = f.ph === 'glance' ? new V3(0, 16, 66) : null; // (her head up at the sign while she says it)
  },
  // the glance: "VEE: (looking up at the sign) People used to come from Earth for this." "CLYDE: People used to come from Earth."
  glance(S) {
    const f = S.f; if (f.ph !== 'out') return; f.ph = 'glance'; f.look = { t: 0, at: Time.real }; if (Net.guest_) return; this.send({ a: 'glance' });
    Dialogue.asides.length = 0; Dialogue.aside([{ who: 'VEE', text: 'People used to come from Earth for this.' }, { who: 'CLYDE', text: 'People used to come from Earth.' }]);
  },
  // held low behind the two of them, up past their heads at LOVE TOWN, while the two lines play; any input after 0.5 s lets go
  lookHold(S, dt) {
    const f = S.f, q = f.look, P = Player; if (q.done) return; q.t += dt;
    const moved = Rooftop.letGo(q);
    if ((q.t > 1.5 && !Dialogue.asides.length) || q.t > 7.5 || moved) { q.done = true; f.ph = 'free'; if (f.framed) { f.framed = false; Cam.cine = null; } return; }
    shot(new V3(P.x + 0.9, P.y + 1.1, P.z + 2.6), new V3(0, 13.5, 66), q.t < 0.1 ? 1.2 : 2.4, 4); f.framed = true;
  },
  // the way on from 03:00 (HQ: never a vague dead end after two hours' play): the far exit walked into (FB-1170) passes the rest of the night,
  // the strip's own card at 05:30, where they waited it out (the clock's jump inside a place: story.js's one card)
  exit() { const f = this.scene && this.scene.f; return f && f.ph === 'free' && Campaign.clock < CH4.BCAST ? 'Wait for 05:30' : ''; }, // (written)
  go() {
    if (Net.guest_) { Net.send('ev', { t: 'campaignUse' }); return; } if (Net.connected && Partner.here && (!Campaign.nearExit(Partner) || Partner.state === 'dead')) { Campaign.say('Wait for your partner at the exit.'); return; }
    const n = this.beaten(); store.set('stripBeaten', { serial: Campaign.serial + 1, n }); // (the arrival counts a new serial: the beaten stay beaten through the night)
    Campaign.start({ v: 1, place: 'strip', stage: 5, clock: CH4.BCAST, explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath });
  },
  // a card in the place cards' language where the story goes no further yet, held until any input after 0.6 s; the save stays here. Each machine its own
  card(S, dt, at, over) {
    const f = S.f, P = Player, near = P.state !== 'dead' && Math.hypot(P.x - at[0], P.z - at[2]) < 3.5 && P.y < 3 && !Enemies.list.some((e) => e.alive && !e.still && Math.hypot(e.x - P.x, e.z - P.z) < 25); // (never over a fight: none of the taken coming within 25 m, the wave's rule)
    if (near && !f.cont) { f.cont = { t: 0, at: Time.real }; Game.banner = { text: 'TO BE CONTINUED', over, t: 0, hold: true, strip: true }; }
    const c = f.cont; if (!c || c.done) { if (c && c.done && !near) f.cont = null; return; } c.t += dt;
    if (Rooftop.letGo(c, 0.6)) { c.done = true; if (Game.banner && Game.banner.strip) Game.banner = null; }
  },
  // ─── [Day 3 · 05:30] The broadcast: out of the tunnel's mouth, up the north stair onto the bridge (8.4 m, z 60: the south end has no way up
  // Vee can take, her charged jump peaks at 6.5 m), LOVE TOWN over them, the dead strip and the Heart to the south. Clyde's mesh as a
  // walk-and-talk (the player free throughout); on "We'll have that." a composed shot from in front of him, the sign behind, while his lens
  // reads the clock (Settings → Story clock); any input after 0.5 s lets go. Then the save, a few minutes on, and back down to the mouth.
  onBridge(h) { return h.y > 7 && h.z > 56 && h.z < 64; },
  told() { return Campaign.clock >= CH4.BCAST + 240; },
  mesh(S) {
    const f = S.f; if (f.ph !== 'climb') return; f.ph = 'mesh'; f.meshT = S.T; if (Net.guest_) return; this.send({ a: 'mesh' });
    Dialogue.asides.length = 0; Dialogue.aside([{ who: 'CLYDE', text: 'It comes in on the broadcast.' }, { who: 'CLYDE', text: 'But they pass it on, hop to hop, implant to implant: a mesh.' }, { who: 'CLYDE', text: "That's how it reaches people the signal can't." }, { who: 'VEE', text: 'So?' },
      { who: 'CLYDE', text: 'So watch a big crowd turn and it ripples.' }, { who: 'CLYDE', text: 'The ones nearest the source go first, and it rolls outward.' }, { who: 'CLYDE', text: "Walk against the ripple and you walk to whoever's sending it." }, { who: 'VEE', text: "You'd need a lot of people turning at once." }, { who: 'CLYDE', text: "We'll have that." }]);
  },
  meshTick(S, dt) {
    const f = S.f, a = Dialogue.asides[0];
    if (a && a.text === "We'll have that." && !f.clk) f.clk = { t: 0, at: Time.real };
    if (!Net.guest_ && S.T - f.meshT > 1 && !Dialogue.asides.length && (!f.clk || f.clk.done)) this.told1(S);
  },
  // the save, a few minutes on (the talk done is the save's clock past 05:34: under story.js's five-minute card)
  told1(S) {
    const f = S.f; if (f.ph === 'back') return; f.ph = 'back'; if (Net.guest_) return; this.send({ a: 'back' });
    Campaign.clock = Math.max(Campaign.clock, CH4.BCAST + 240); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true);
  },
  // "(looking at the clock) We'll have that.": from in front of him, a little to the side, on his face; held while the line plays
  clockHold(S, dt) {
    const f = S.f, q = f.clk, C = this.hero('clyde'); q.t += dt;
    if (q.t > 3.2 || (q.t > 1.2 && !Dialogue.asides.length) || Rooftop.letGo(q) || !C || Player.state === 'dead') { q.done = true; if (f.framed) { f.framed = false; Cam.cine = null; } return; }
    const fx = q.fx ?? (q.fx = Math.sin(C.yaw || 0)), fz = q.fz ?? (q.fz = Math.cos(C.yaw || 0)); // (where he faces as the line starts: the camera in front of him, his face, not his back)
    shot(new V3(C.x + fx * 3.0 - fz * 1.0, C.y + 1.2, C.z + fz * 3.0 + fx * 1.0), new V3(C.x, C.y + 1.5, C.z), q.t < 0.1 ? 1.4 : 3, -6); f.framed = true;
  },
  // his lens's clock, beside his head in the frame while it's held (clear of the line's box): the time, and under it the next seventeen past
  drawClock() {
    const q = this.scene && this.scene.f.clk; if (!q || q.done || Settings.get('storyClock') === false || typeof hctx === 'undefined' || !hctx) return;
    const ctx = hctx, W = hudCanvas.width, H = hudCanvas.height, s = U * Settings.get('hudScale'), a = Math.min(1, q.t * 3), y = H * 0.36, x = W * 0.68, col = typeof IMP !== 'undefined' && IMP.clyde ? IMP.clyde.main : '#7fe6ff';
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.font = `700 ${54 * s}px Rajdhani, sans-serif`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${6 * s}px`; ctx.fillText(Campaign.clockText(), x, y);
    ctx.globalAlpha = a * 0.6; ctx.font = `600 ${15 * s}px Rajdhani, sans-serif`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${5 * s}px`; ctx.fillText('NEXT · 06:17', x, y + 40 * s); ctx.restore();
  },
  // ─── [Day 3 · 06:17] "(The wave; they stay hidden in the warm dark and listen to the town scream. The player waits it out.)" Back into the
  // tunnel's mouth after 05:30 carries the clock on (the strip's card at 06:17), the two of them a step inside its light, facing out. About 40 s:
  // the town under it all (a crowd bed, rising as it nears) and the ripple heard in rings from the centre of town outward, uneven and
  // overlapping, each nearer and brighter (Sound 'wave_scream', each machine its own, panned to where the centre is from its camera; Settings →
  // The town's screams); halfway, one of the taken walks past through the mouth's light. Stepping out onto the strip wakes the taken there:
  // yours to choose (rule 6). Then DAY 3 · 08:00 · TO BE CONTINUED, held until a key. Co-op: both into the mouth to go on; each machine hears its own.
  inMouth(h) { return !!h && h.state !== 'dead' && Math.abs(h.x) < 4.2 && h.z > 86.5 && h.y < 3; },
  toMouth(S, dt) {
    const f = S.f, P = Player, coop = Net.connected && Partner.here, here = this.inMouth(P), there = !coop || this.inMouth(Partner);
    f.mouthT = here && there ? (f.mouthT || 0) + dt : 0; if (here && !there && !f.waitSaid) { f.waitSaid = true; Campaign.say('Wait for your partner in the tunnel.'); }
    if (f.mouthT > 0.3 && Game.state === 'play') { f.mouthT = -99; Campaign.start({ v: 1, place: 'strip', stage: 5, clock: CH4.WAVE, explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath }); }
  },
  // the ripple's rings: when (s into the beat), how far (1 the centre, 0 the street outside), a scatter in pan; the bed under them from 0.5 s
  RINGS: [[2.0, 1, -0.3], [4.3, 0.93, 0.25], [8.6, 0.8, -0.1], [9.8, 0.86, 0.45], [14.1, 0.62, -0.4], [16.2, 0.55, 0.15], [17.3, 0.66, -0.2], [21.4, 0.38, 0.35], [24.1, 0.3, -0.3], [25.2, 0.22, 0.1], [28.0, 0.14, -0.15]],
  CENTRE: [-70, -175], // (the town's centre from the strip, by the Heart: "It came from the centre of town", Chapter 5)
  scream(o) { const k = Settings.get('waveScreams') ?? 1; if (k <= 0 || typeof Sound === 'undefined') return; const P = Player, c = this.CENTRE, d = new V3(c[0] - P.x, 0, c[1] - P.z).normalize(), r = new V3().setFromMatrixColumn(R.camera.matrixWorld, 0); r.y = 0; r.normalize(); Net.muted++; try { Sound.say('wave_scream', { ...o, k: (o.k ?? 1) * k, pan: clamp(r.dot(d) * 0.8 + (o.pan || 0), -1, 1) }); } finally { Net.muted--; } }, // (each machine plays its own: not sent, or the partner's replay doubled every ring, the co-op run 2026-11-02)
  waveTick(S, dt) {
    const f = S.f, P = Player, t = S.T;
    if (!this.tq && typeof Teach !== 'undefined') { this.tq = true; const q0 = Teach.quiet; Teach.quiet = function () { const g = OldStrip.scene && OldStrip.scene.f; return q0.call(this) || !!(g && g.ph === 'hide' && !g.out); }; } // (no move's chip while you hide and listen; teach.js loads after this file)
    if (!f.bed && t > 0.5) { f.bed = true; this.scream({ bed: true, len: 38, d0: 1, d1: 0.15 }); }
    f.ring = f.ring || 0; while (f.ring < this.RINGS.length && t >= this.RINGS[f.ring][0]) { const [, d, pan] = this.RINGS[f.ring++]; this.scream({ d, pan }); }
    // one of the taken through the mouth's light, east to west at 18 s, slow, not looking in: the scene's own body (no target, no fight), each
    // machine its own on the same clock
    if (!f.passer && t > 18) { const T = ETYPES.ronin, w = f.passer = new Walker(T.build, { x: 13, y: World.groundAt(13, 85.3, 2), z: 85.3, yaw: -Math.PI / 2, rim: '#b8c4d0', scale: T.scale || 1 }); w.walk = w.run = 1.15; if (w.fig.eye) w.fig.eye.material.color.set('#58bfff'); S.kids.push(w); }
    if (f.passer && f.passer.x > -14) f.passer.step(dt, -1.15, 0, 4);
    if (Net.guest_) return;
    // stepping out: the taken on the strip come
    if (f.ph === 'hide' && !f.out && [P, Net.connected && Partner.here ? Partner : null].some((h) => h && h.state !== 'dead' && h.z < 83.5)) { f.out = true; for (const e of Enemies.list) if (e.alive && e.still && e.z > -10) e.still = false; }
    if (f.ph === 'hide' && t > 40) { f.ph = 'after'; this.send({ a: 'after' }); }
    // the wave past: none of the taken coming within 25 m, both in the mouth's dark, and the morning comes (08:00, story.js's one clock card)
    if (f.ph === 'after') { const near = Enemies.list.some((e) => e.alive && !e.still && [P, Net.connected && Partner.here ? Partner : null].some((h) => h && Math.hypot(e.x - h.x, e.z - h.z) < 25)), coop = Net.connected && Partner.here, here = this.inMouth(P), there = !coop || this.inMouth(Partner);
      f.mT = !near && here && there ? (f.mT || 0) + dt : 0; if (!near && here && !there && !f.waitSaid) { f.waitSaid = true; Campaign.say('Wait for your partner in the tunnel.'); }
      if (f.mT > 1.5 && Game.state === 'play') { f.mT = -99; Campaign.start({ v: 1, place: 'strip', stage: 5, clock: CH4.LOG, explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath }); } }
  },
  // ─── [Day 3 · 08:00] Where it went wrong: the two of them in the mouth's light, the morning after the wave. When you choose (HOLD F: as
  // Vee beside him, as Clyde anywhere in the mouth), Clyde reads the module's export log as a walk-and-talk, the player free; from "The module
  // logs every export." a held shot on his face, the log read off his lens beside his eye (amber, tiny), any input after 0.5 s lets go and
  // the camera glides home (rule 5); then the save, a few minutes on, and the far exit: the port, 10:30. Co-op: the host runs the talk; a
  // guest's HOLD F asks the host; each machine frames its own.
  FAR: [0, 0, -80], // (campaign.js's strip exit, the way to the port)
  logged() { return Campaign.clock >= CH4.LOG + 240; },
  offerLog(S) {
    const f = S.f; if (f.ph !== 'morning') return; Dialogue.drop('log');
    Dialogue.offer({ id: 'log', local: true, label: Player.hero === 'clyde' ? 'THE LOG' : 'THE MODULE', near: () => f.ph === 'morning' && Game.state === 'play' && (Player.hero === 'clyde' ? this.inMouth(Player) : this.byClyde()), enter: () => this.ask(S) }); // (written: the two labels)
  },
  byClyde() { const C = this.hero('clyde'); return !!C && C !== Player && Math.hypot(C.x - Player.x, C.z - Player.z) < 2.5; },
  LOG: [{ who: 'CLYDE', text: 'The regional key lives in a hardware module at the depot.' }, { who: 'CLYDE', text: 'Only a handful of people can sign with it.' }, { who: 'CLYDE', text: 'The module logs every export.' }, { who: 'CLYDE', text: 'There was one. Six weeks ago.' }, { who: 'CLYDE', text: '03:12 in the morning.' }, { who: 'CLYDE', text: 'Operator credentials: R. Okafor.' },
    { who: 'VEE', text: 'Rafe.' }, { who: 'CLYDE', text: 'Rafe.' }, { who: 'VEE', text: 'He was on the street that night.' }, { who: 'VEE', text: 'After the club. He waved at us.' }, { who: 'CLYDE', text: 'He was walking to the port.' }],
  ask(S) {
    const f = S.f; if (f.ph !== 'morning') return; if (Net.guest_) { this.send({ a: 'ask' }); return; }
    f.ph = 'log'; f.logT = S.T; this.send({ a: 'log' }); Dialogue.asides.length = 0; Dialogue.aside(this.LOG);
  },
  // the lens's lines, each shown as he says it: what the log shows on his lens (written)
  LENS: [['The module logs every export.', 'DEPOT HSM · REGIONAL KEY · EXPORTS'], ['There was one. Six weeks ago.', 'EXPORT 1 OF 1 · 42 DAYS AGO'], ['03:12 in the morning.', '03:12:07 LOCAL'], ['Operator credentials: R. Okafor.', 'OPERATOR · R. OKAFOR']],
  logTick(S, dt) {
    const f = S.f, a = Dialogue.asides[0], G = Player.hero === 'clyde' && Player.gun; Dialogue.drop('log');
    if (G && typeof Flourish !== 'undefined') { G.restT = Math.min(G.restT || 0, 0); if (G.fl) Flourish.cut(Player, G); } // (his gun low through the talk: the rest's shoulder flourish laid it across his face in the shot, HQ's gate 2026-11-02)
    if (a) { const i = this.LENS.findIndex((q) => q[0] === a.text); if (i >= 0) { f.lensN = Math.max(f.lensN || 0, i + 1); if (!f.lens) f.lens = { t: 0, at: Time.real }; } }
    if (f.lens && !f.lens.done) this.lensHold(S, dt);
    if (!Net.guest_ && S.T - f.logT > 1 && !Dialogue.asides.length && (!f.lens || f.lens.done)) this.logged1(S);
  },
  // the save, a few minutes on (past 08:04: under story.js's five-minute card); then the far exit
  logged1(S) {
    const f = S.f; if (f.ph === 'onward') return; f.ph = 'onward'; if (f.lens) f.lens.done = true; if (f.framed) { f.framed = false; Cam.cine = null; } if (Net.guest_) return; this.send({ a: 'logged' });
    Campaign.clock = Math.max(Campaign.clock, CH4.LOG + 240); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true);
  },
  // his face, from in front and a little to the side, his eyes on the lens; held through the export's four lines and Vee's "Rafe.";
  // any input after 0.5 s lets go (Cam.cine off: the camera glides home on the player's own yaw)
  lensHold(S, dt) {
    const f = S.f, q = f.lens, C = this.hero('clyde'), a = Dialogue.asides[0]; q.t += dt; if (a && a.who === 'VEE' && a.text === 'Rafe.') q.rafe = true;
    if ((q.rafe && a && a.text !== 'Rafe.') || q.t > 16 || (q.t > 1.2 && !Dialogue.asides.length) || Rooftop.letGo(q) || !C || Player.state === 'dead') { q.done = true; if (f.framed) { f.framed = false; Cam.cine = null; } return; }
    const fx = q.fx ?? (q.fx = Math.sin(C.yaw || 0)), fz = q.fz ?? (q.fz = Math.cos(C.yaw || 0));
    shot(new V3(C.x + fx * 1.45 - fz * 0.55, C.y + 1.6, C.z + fz * 1.45 + fx * 0.55), new V3(C.x + fz * 0.12, C.y + 1.58, C.z - fx * 0.12), q.t < 0.1 ? 1.4 : 3, -10); f.framed = true;
    if (Settings.get('storyClock') !== false) FX.keyLight(C.x + fx * 0.5, C.y + 1.7, C.z + fz * 0.5, 0.45, '#ffb455'); // (the lens's glow on his face: the mouth's dark hid it)
  },
  // the log on his lens, read off his face: tiny amber lines on black beside his eye, one more as each is said (Settings → Story clock: his lens)
  drawLens() {
    const f = this.scene && this.scene.f, q = f && f.lens; if (!q || q.done || !f.lensN || Settings.get('storyClock') === false || typeof hctx === 'undefined' || !hctx) return;
    const C = this.hero('clyde'), J = C && C.J; if (!J || !J.head) return; const v = _lensV.copy(J.head); v.y += 0.06; v.project(R.camera); if (v.z > 1) return;
    const ctx = hctx, W = hudCanvas.width, H = hudCanvas.height, s = U * Settings.get('hudScale'), x = (v.x * 0.5 + 0.5) * W + 26 * s, y = (-v.y * 0.5 + 0.5) * H - 18 * s, a = Math.min(1, q.t * 2.5), fs = 11 * s, lh = 15 * s;
    ctx.save(); ctx.font = `600 ${fs}px Rajdhani, sans-serif`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${2 * s}px`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const L = this.LENS.slice(0, f.lensN).map((l) => l[1]), w = Math.max(...L.map((t) => ctx.measureText(t).width)) + 12 * s;
    ctx.globalAlpha = a * 0.78; ctx.fillStyle = '#000'; ctx.fillRect(x - 6 * s, y - lh * 0.6, w, lh * L.length + lh * 0.2);
    L.forEach((t, i) => { ctx.globalAlpha = a * (i === L.length - 1 ? 1 : 0.55); ctx.fillStyle = '#ffb455'; ctx.fillText(t, x, y + i * lh); }); ctx.restore();
  },
  net(m) { const S = this.scene; if (!S) return; if (m.a === 'after') { S.f.ph = 'after'; return; } if (m.a === 'ask') { this.ask(S); return; } if (m.a === 'log') { if (S.f.ph === 'morning') { S.f.ph = 'log'; S.f.logT = S.T; } return; } if (m.a === 'logged') { this.logged1(S); return; } if (m.a === 'glance') this.glance(S); else if (m.a === 'mesh') this.mesh(S); else if (m.a === 'back') this.told1(S); },
};
// the strip is a story place from Day 3 03:00 (the roof's and the works' way)
{ const c0 = Campaign.clean; Campaign.clean = function (s) { if (s && s.place === 'strip' && !s.explore && s.clock >= CH4.STRIP) { const r = c0.call(this, { ...s, explore: true }); return r && { ...r, explore: false }; } return c0.call(this, s); }; }
// the taken standing still between waves: they wait where they stand until struck or come up to (within 2 m); then they fight
{ const t0 = Enemy.prototype.think; Enemy.prototype.think = function (dt) { if (this.still) { const H = this.P; if (this.hp < this.maxHp || (H && Math.hypot(H.x - this.x, H.z - this.z) < 2 && Math.abs((H.y || 0) - this.y) < 2)) this.still = false; else { this.vx = this.vz = 0; if (H && Math.hypot(H.x - this.x, H.z - this.z) < 18) this.face(H.x, H.z, 0.7, dt); return; } } return t0.call(this, dt); }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { OldStrip.tick(dt); } catch (e) { console.warn('strip', e); } return t0.call(this, dt); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'strip') { OldStrip.net(m); return; } return n0.call(this, m); }; }
{ const o0 = Campaign.objective; Campaign.objective = function () { if (OldStrip.beat()) { const f = OldStrip.scene && OldStrip.scene.f; if (f && f.ph === 'free' && (f.still || []).some((e) => e.alive && e.stripI < 3)) return Unlocks.has('dive') ? 'The taken by the east stair. Up, and dive on them.' : 'The taken by the east stair.'; return f && f.ph === 'out' ? 'Out of the tunnel.' : f && f.ph === 'free' ? 'The ruins are yours till dawn. The far exit when you\'re done.' : f && f.ph === 'climb' ? 'Up the stair to the bridge. Look at the town.' : f && f.ph === 'back' ? 'Back into the tunnel, before 06:17.' : f && f.ph === 'hide' ? 'Stay in the dark.' : f && f.ph === 'after' ? 'Back into the dark.' : f && f.ph === 'morning' ? (Player.hero === 'clyde' ? 'Read the module\'s log.' : 'Ask Clyde what the module saw.') : f && f.ph === 'onward' ? 'The port. The far exit.' : ''; } return o0.apply(this, arguments); }; } // (written)
// his lens's clock over the HUD (story.js's draw wrap's way), and its row: Settings → Story clock, beside Story prologue
{ const d0 = HUD.draw; HUD.draw = function () { const r = d0.apply(this, arguments); try { if (OldStrip.beat()) { OldStrip.drawClock(); OldStrip.drawLens(); } } catch (e) { console.warn('strip clock', e); } return r; }; }
// Settings → The town's screams (rule 10): the 06:17 wave's level, 0 off; beside the club's music in Sound
{ const near = document.getElementById('s-clubmusic'), row = near && near.closest('.set');
  if (row && !document.getElementById('s-wavescreams')) { const r = document.createElement('div'); r.className = 'set'; r.innerHTML = '<label for="s-wavescreams">The town\'s screams</label><div class="ctl"><input id="s-wavescreams" type="range" min="0" max="1" step="0.05"><output id="o-wavescreams"></output></div><p class="d">Day 3 at 06:17, the town heard turning from the tunnel: its crowd and the screams rolling out from the centre. 0 turns them off.</p>'; row.after(r); const i = r.querySelector('input'), o = r.querySelector('output'), show = () => { o.textContent = Math.round(i.value * 100) + '%'; }; i.value = Settings.get('waveScreams') ?? 1; show(); i.addEventListener('input', () => { Settings.set('waveScreams', +i.value); show(); }); } }
{ const near = document.getElementById('s-prologue') || document.getElementById('s-skipintro'), row = near && near.closest('.set');
  if (row && !document.getElementById('s-storyclock')) { const r = document.createElement('div'); r.className = 'set'; r.innerHTML = '<label for="s-storyclock">Story clock</label><div class="ctl"><input type="checkbox" id="s-storyclock"></div><p class="d">When the story looks at the time, the hero\'s lens shows it, large, beside them in the frame. Off: the heading\'s clock only.</p>'; row.after(r); const cb = r.querySelector('input'); cb.checked = Settings.get('storyClock') !== false; cb.addEventListener('change', () => Settings.set('storyClock', cb.checked)); } }
