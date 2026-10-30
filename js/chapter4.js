'use strict';
// ─── Counterstance · Chapter 4, Inside the Heart (CS-030; Storyboard.md "Chapter 4: Inside the Heart") ─────────────────────────────────
// [Day 3 · 01:40] The outer works: "Service tunnels in the reactor's outer shielding: warm, humming, the Heart's light through the gaps.
// They grew up down here." Played, on the world-look lane's place ('works', its night look: the braces every two metres, the gaps' light,
// her first bad cut and the seam beside it on the west shielding). Two stops on the walk, each the player's: at the scorch mark Clyde's hand
// on it (yours as Clyde, HOLD F; as Vee he goes to it himself) and the first half of the talk; at the seam Vee's hand on it (yours as Vee,
// HOLD F; as Clyde she does) and the rest: "It used to be a joke." Co-op: the host runs the talk; each machine its own hero's hand.
const CH4 = { WORKS: 178800, SCORCH: new THREE.Vector3(-11.9, 1.5, 13.0), SEAM: new THREE.Vector3(-11.9, 1.5, 14.4) };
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
  },
  leave() { const S = this.scene; if (!S) return; this.scene = null; for (const k of S.kids) k.dispose(); Dialogue.drop('scorch'); Dialogue.drop('seam'); },
  follow(S, dt) { const k = S.mate; if (!k || k.busy) return; const P = Player, tx = P.x - Math.cos(P.yaw) * 0.8, tz = P.z + Math.sin(P.yaw) * 0.8, dx = tx - k.x, dz = tz - k.z, d = Math.hypot(dx, dz), v = Math.min(5.5, d * 2.5); k.step(dt, d > 0.15 ? dx / d * v : 0, d > 0.15 ? dz / d * v : 0, 6); if (Math.abs(k.y - P.y) > 1.5) { k.x = tx; k.z = tz; k.y = P.y; } if (d < 0.4) k.face(k.x + Math.sin(P.yaw), k.z + Math.cos(P.yaw), dt, 4); },
  // a stand-in's hand to a spot on the wall: walk to it, face it, reach (the rig's own arm: club.js handTo)
  reach(S, k, at, dt) { const tx = at.x + 0.75, tz = at.z, dx = tx - k.x, dz = tz - k.z, d = Math.hypot(dx, dz); k.busy = true; if (d > 0.2) { k.step(dt, dx / d * 3.2, dz / d * 3.2, 6); return false; } k.face(at.x, at.z, dt, 6); k.act = (e, out) => { Club.handTo(e, out, at, 1); Club.lookAt(e, out, at, 0.8); }; return true; },
  works(S, dt) {
    const f = S.f, P = Player, C = this.hero('clyde'), V = this.hero('vee'), dS = P.y < 2.5 ? Math.hypot(P.x - CH4.SCORCH.x, P.z - CH4.SCORCH.z) : 99; // (on the floor, under the walkway: the marks are low on the west shielding)
    if (S.mate && !S.mate.busy) this.follow(S, dt);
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
{ const o0 = Campaign.objective; Campaign.objective = function () { if (Chapter4.beat()) { const f = Chapter4.scene && Chapter4.scene.f; return !f ? '' : f.ph === 'walk' ? 'Through the outer works.' : f.ph === 'seam' && Player.hero === 'vee' ? 'The seam.' : f.ph === 'on' ? 'The far exit.' : ''; } return o0.apply(this, arguments); }; } // (written)
