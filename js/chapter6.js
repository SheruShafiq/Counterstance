// ─── Counterstance · Chapter 6, "The Last Dance" (CS-030, 2026-11-03) ──────────────────────────────────────────────────────────────
// Storyboard, [Day 4 · 00:17]: "SLASH. Vee is hit by a wheel. It's Clyde. His eyes are blue. Vee throws herself at him and hugs him, begging
// him to stop ... The song starts: the chorus from the club. Vee realises what she has to do. She starts parrying him. It's so easy; she knows
// him inside out ... Whenever he comes at her, she opens her arms as if he's coming in for a hug, and is forced to parry him instead ... someone
// did this to them. There's someone in that direction ... She hugs him one last time, and for a single second he melts into it. In that
// second, she ends it, one clean cut." (PROJECT0 §8: the embrace kill, agreed 2026-10-01; only the head is certain death.)
// HQ, 2026-11-03: "Rule 6: player driven; this is the story's heaviest beat ... the last cut the player's own press"; "the boss from his own
// moves, the beg with the hugs, the chorus parries, the glance, and the last hug with the cut, solo first"; "Give the look only to the first
// parry after the chorus starts and to every fourth or fifth after"; "The unavoidable opening blow is a fair story-first moment ... keep it
// at one". The seam (the story lane's landing 4): at the sit's end the host calls Road.handoff(S), which calls Chapter6.start(S) on each
// machine with Clyde and Vee as Kids on their seats (S.f.C, S.f.V); a load at 00:17 or later enters here by itself.
// Who plays what in co-op is the user's to pick (HQ asked them): role() says what each machine is; 'watch' (option C) until the pick.
//   slash    the one blow she can't stop: his wheel from the seat beside her; the chapter's card
//   beg      her blade does nothing to him; HOLD F beside him is a hug: she holds on, he throws her off and comes again
//   chorus   three hugs or 25 s: the song (the lullaby, the tune the club's chorus carries); she parries; a look on the first and every fifth
//   glance   twelve parries: one held look toward the centre of town (the ripple's source, Road's HEART)
//   last     HOLD F once more: he melts for one second, his arms close; her attack in that second is the cut. Missed, he fights on
//   after    he lies where he fell; DAY 4 · 00:21, saved; Chapter 7 is the next landing
'use strict';
// Co-op, Clyde's player plays him from inside (the user's pick, FB-1207, 2026-11-03: "A: Clyde inside"; watching beside her, C, removed):
// his press against the blue slows the string he's in (RESIST s, once a string: HQ, "mashing can't flatten the fight"), and the last hug
// melts only while his player holds F. HQ's rule against a dead end (2026-11-03): no F from him, the melt comes anyway on her LAST_TRIES-th
const CH6 = { KNEEL_MAX: 40, RESIST: 0.12, BLACK: 1.1, REST: 4.5, T0: 260220, END: 260460, LAST_TRIES: 3, HUGS: 3, BEG_MAX: 25, PARRIES: 12, LOOK_EVERY: 5, NEAR: 2.2, KEEP: 3.4, HOLD: 1.2, MELT: 1.0, OPEN_DMG: 0.1 };
const _c6v = new THREE.Vector3();
const Chapter6 = {
  scene: null,
  // the animation lane's hooks (HQ, 2026-11-03: "Her open-arms guard and a real embrace pose are animation, Codex's files ... Build with a hook
  // for them"): each (body, out) → out, or null for this file's placeholder. her/him the embrace, melt his arms closing, asleep his body after;
  // guard her open arms between his blows, for the hero's pose to read while guarding() is true (no parry pose: rule 1's one parry)
  pose: { her: null, him: null, melt: null, asleep: null, guard: null },
  guarding() { const S = this.scene, f = S && S.f, e = S && S.boss; return !!(f && (f.ph === 'chorus' || f.ph === 'last' || f.ph === 'beg') && !f.hug && e && e.alive && !e.atk && Math.hypot(e.x - Player.x, e.z - Player.z) < 5); },
  beat() { return typeof Campaign !== 'undefined' && Game.mode === 'campaign' && !Campaign.explore && Campaign.place === 'line' && Campaign.clock >= CH6.T0 ? 'last' : null; },
  send(o) { if (Net.connected) Net.send('ev', { t: 'pro', k: 'ch6', ...o }); },
  // this machine's part: Vee's player plays the chapter; Clyde's (co-op) plays him from inside ('watch': his own body unseen beside her)
  role() { return Player.hero === 'vee' ? 'vee' : Net.connected ? 'watch' : 'vee'; },
  vee() { return Player.hero === 'vee' ? Player : Net.connected && Partner.here && Partner.hero === 'vee' ? Partner : null; },
  tick(dt) {
    if (!this.beat()) { if (this.scene) this.leave(); return; }
    // (after Road has entered this load: its enter puts the players at the road's cards, so starting first lost her seat)
    if (!this.scene || this.scene.serial !== Campaign.entry) { if (typeof Road !== 'undefined' && Road.beat() && (!Road.scene || Road.scene.serial !== Campaign.entry)) return; this.start(null); }
    const S = this.scene; S.T += dt; this.run(S, dt); for (const k of S.kids) { k.update(dt); this.blueTick(k); } this.blueTick(S.boss);
  },
  // from the sit (Road.handoff) or a load at 00:17 or later; the sit's Kids are this scene's now
  start(R) {
    this.leave(); const L = TownArt.LINE, f = { ph: Campaign.clock >= CH6.END ? 'after' : 'slash', hugs: 0, p0: 0, looks: 0 }, S = this.scene = { serial: Campaign.entry, T: 0, kids: [], f };
    if (!Net.connected && Player.hero !== 'vee') { f.wasHero = Player.hero; Player.setHero('vee', true); } // (solo, the chapter is hers to play)
    const rs = R || (typeof Road !== 'undefined' && Road.scene); if (rs && rs.f) { rs.f.ph = 'slept'; if (rs.mate) { const i = rs.kids.indexOf(rs.mate); if (i >= 0) rs.kids.splice(i, 1); rs.mate.dispose(); rs.mate = null; } // (the road's solo stand-in: he's the boss now)
    for (const k of ['C', 'V']) { const q = rs.f[k]; if (q) { const i = rs.kids.indexOf(q); if (i >= 0) rs.kids.splice(i, 1); q.dispose(); rs.f[k] = null; } } }
    const [cx, cz] = L.seats[0], [vx, vz] = L.seats[1]; S.seat = [cx, cz];
    // (from the sit: its composed shot let go, gliding home, rule 5; on it the slash played to an empty bench, the co-op seam run 2026-11-03)
    if (R && Cam.cine) Cam.cine = null;
    if (this.role() === 'vee') { const P = Player; P.x = vx + 0.3; P.z = vz + 1.3; P.y = World.groundAt(P.x, P.z, 1); P.vx = P.vy = P.vz = 0; P.yaw = Math.atan2(cx - P.x, cz - P.z); Cam.yaw = P.yaw + Math.PI; }
    if (Game.state === 'cutscene') Game.state = 'play';
    if (f.ph === 'after') { this.body(S, { x: cx, z: cz + 1.5, yaw: 0 }); return; }
    if (!Net.guest_) { this.spawn(S, cx, cz); Campaign.clock = Math.max(Campaign.clock, CH6.T0); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); }
    if (typeof StoryPose !== 'undefined' && StoryPose.riseC) this.riseBegin(S);
  },
  // the rise (HQ, 2026-11-04; storypose.js): the sit's two bodies from the bench, him up and round into the wheel; the players' own bodies
  // and his fight body held unseen where these stand, and given them on the blow's frame (hers) and once his leg is down (his)
  riseBegin(S) {
    const q = TownArt.LINE.seats, at = (k) => ({ x: q[k][0] + (k ? -0.2 : 0.38), y: World.groundAt(q[k][0], q[k][1] + 0.9, 1), z: q[k][1], yaw: 0, world: true }); // (where the sit put them: Road.sitBegin)
    const C = new Kid('clyde', 'adult', at(0)), V = new Kid('vee', 'adult', at(1)), R = S.rise = { t: 0, C, V, C0: [C.x, C.z], V0: [V.x, V.z] }; this.blue(C); S.kids.push(C, V);
    C.act = (k, o) => StoryPose.riseC(k, o, R); V.act = (k, o) => StoryPose.riseV(k, o, R); StoryPose.riseRoots(R);
    S.f.rose = true; Game.state = 'cutscene'; Player.visible = false; this.show(false); const cx = (q[0][0] + q[1][0]) / 2; const cp = new V3(cx + 0.3, 1.45, q[0][1] + 3.6), cl = new V3(cx, 1.05, q[0][1] + 0.2); cutTo(cp, cl); shot(cp, cl, 3, 0); S.f.framed = true; // (the sit's view, risen with them; let go on the blow, gliding home: rule 5)
  },
  riseTick(S, dt, e, V) {
    const R = S.rise; R.t += dt; StoryPose.riseRoots(R); const T = StoryPose.RISE;
    if (e) { e.x = R.C.x; e.z = R.C.z; e.y = -60; e.vx = e.vy = e.vz = 0; e.yaw = R.C.yaw; e.cooldown = Math.max(e.cooldown || 0, 0.6); } // (held under the street: the enemies' draw shows any body it has)
    if (R.V) { if (V === Player) { Player.x = R.V.x; Player.z = R.V.z; Player.yaw = R.V.yaw; Player.vx = Player.vz = 0; } if (V && V.fig && V.fig.setVisible) V.fig.setVisible(false); }
    if (R.t >= T.HIT && R.V) { // her own body on the blow's frame (Chapter6.slash lands it), the camera let go
      const W = R.V, i = S.kids.indexOf(W); if (i >= 0) S.kids.splice(i, 1); W.dispose(); R.V = null; Player.visible = true; if (Game.state === 'cutscene') Game.state = 'play';
      if (V === Player) { Player.yaw = W.yaw; Cam.yaw = Player.yaw + Math.PI; } const W2 = this.vee(); if (W2 && W2.fig && W2.fig.setVisible) W2.fig.setVisible(true); if (W2 === Partner && typeof Partner.setVisible === 'function') Partner.setVisible(true);
      Cam.cine = null; S.f.framed = false;
    }
    if (R.t >= T.END) { const C = R.C, i = S.kids.indexOf(C); if (i >= 0) S.kids.splice(i, 1); if (e) { e.x = C.x; e.z = C.z; e.y = C.y; e.vy = 0; e.yaw = C.yaw; if (e.fig && e.fig.setVisible) e.fig.setVisible(true); } C.dispose(); S.rise = null; }
  },
  leave() {
    const S = this.scene; if (!S) return; this.scene = null; for (const k of S.kids) k.dispose(); Dialogue.drop('ch6hug'); this.aPrompt(null); if (S.f.framed) Cam.cine = null;
    if (S.boss && S.boss.alive) S.boss.alive = false; if (Game.banner && Game.banner.strip) Game.banner = null; this.show(true); this.hideMe(false);
    if (S.f.wasHero && Player.hero !== S.f.wasHero && Game.mode !== 'campaign') Player.setHero(S.f.wasHero, true);
  },
  // him: the brute's frame with his own body (the approved hero's, prologue.js kidFigure), his eyes the taken's
  spawn(S, x, z) {
    const e = S.boss = Enemies.spawn('brute', x, z + 0.4, { spawn: 'none', boss: true, bossId: 'clyde', leash: World.area }); if (!e) return;
    this.dress(e); const V = this.vee() || Player; e.yaw = Math.atan2(V.x - e.x, V.z - e.z); e.cooldown = 0.25; // (risen from the seat toward her) e.ch6 = 0; S.f.p0 = Combat.stats.parries;
  },
  dress(e) {
    if (e.ch6dressed) return; e.ch6dressed = true; const k = kidFigure('clyde', 0); if (e.fig) e.fig.dispose(); e.fig = k.fig; e.build = k.build;
    this.blue(e);
    // her blade does nothing to him until the one second she's given (the cut); a parry is a parry (rule 1: the one code path, untouched)
    const th = e.takeHit.bind(e); e.takeHit = (h) => { const S = this.scene; if (S && S.f.cutOK) return th(h); FX.burst(e.x, (e.y || 0) + 1.3, e.z, 4, { speed: [1, 3], colors: ['#3f9bff', '#fff'], life: [0.05, 0.15] }); return false; };
  },
  // the taken's eyes on his own body: the hero's eyes are drawn from fig.eyes.white each frame (dress.js), built on its first update, so
  // they're turned once they exist (blue: Day2.blueEyes' colour); a cast body's own eye mesh as Day2 does it
  BLUE: new THREE.Color(0.5, 1.45, 2.6),
  blue(w) { w.blueEyes = true; if (typeof Day2 !== 'undefined' && Day2.blueEyes) Day2.blueEyes(w); },
  blueTick(w) { const E = w && w.blueEyes && w.fig && w.fig.eyes; if (E && E.white && E.white !== this.BLUE) E.white = this.BLUE; },
  // the guest's copy of him: dressed the same once its replica appears
  find(S) { if (S.boss && S.boss.alive) return S.boss; const e = Enemies.list.find((q) => q.alive && (q.bossId === 'clyde' || (q.boss && q.boss.id === 'clyde'))); if (e) { this.dress(e); S.boss = e; } return e || null; },
  run(S, dt) {
    const f = S.f, e = this.find(S), V = this.vee(), me = this.role() === 'vee';
    if (this.role() === 'watch' && V) { Player.x = V.x + 1.4; Player.z = V.z + 1.4; Player.y = V.y; Player.vx = Player.vz = 0; this.hideMe(true); this.inside(S, dt); } // (beside her, unseen; option A's presses from inside)
    if (S.rise) this.riseTick(S, dt, e, V);
    if (f.ph === 'slash') this.slash(S, dt, e, V);
    if (f.hug) this.hugTick(S, dt, e, V);
    if (e && e.atk) f.lastAtk = e.atk; // (his strings, for a push's once a string)
    if (e && f.hug) { e.cooldown = Math.max(e.cooldown || 0, 0.4); if (e.state !== 'idle' && e.toIdle) e.toIdle(); } // (held, his wind-up stops)
    // the hug's offer: beside him, him not mid-blow, in the beg and the last
    if (me && e && !f.hug && (f.ph === 'beg' || f.ph === 'last')) this.offer(S, e); else Dialogue.drop('ch6hug');
    if (f.ph === 'beg' && !Net.guest_ && (f.hugs >= CH6.HUGS || S.T - (f.begT || 0) > CH6.BEG_MAX)) this.chorus(S);
    if (f.ph === 'chorus' && !Net.guest_) { const n = Combat.stats.parries - f.p0 + (f.pRemote || 0); if (e) e.ch6 = n; if (n >= CH6.PARRIES) this.glance(S); }
    if (f.ph === 'chorus' && me) this.looks(S, e);
    if (f.q && !f.q.done) this.hold(S, dt, e);
    if (f.low) this.lowerTick(S, dt);
    if (f.ph === 'after') this.afterTick(S, dt);
  },
  // the one blow she can't stop: up off the seat, his wheel through her; then the chapter's card
  slash(S, dt, e, V) {
    // (from the rise, on the wheel's frame; a body that can't rise, at 0.35 s as before: the card and the beg keep their distance from it)
    const f = S.f, at = f.rose ? StoryPose.RISE.HIT : 0.35, d = at - 0.35; if (!f.hit && S.T > at && V === Player && e) { f.hit = true; Sound.say('wheelKick', { pan: 0 }); Player.takeHit({ dmg: Player.maxHp * CH6.OPEN_DMG, fx: e.x, fz: e.z, weight: 'heavy', kind: 'slash' }); FX.burst(Player.x, Player.y + 1.2, Player.z, 14, { speed: [3, 8], colors: ['#3f9bff', '#fff'], life: [0.1, 0.35] }); }
    // (a load at 00:17 has the place's own card up already, Chapter 6's by chapterText below; the sit's handoff has none)
    if (S.T > 1.6 + d && !f.card) { f.card = true; if (!Game.banner || Game.banner.t > 4) Game.banner = { over: 'CHAPTER 6 · THE LAST DANCE · DAY 4 · 00:17', text: 'THE QUARANTINE LINE', t: 0 }; } // (written: the chapter's name is the storyboard's)
    if (S.T > 2.2 + d && !Net.guest_) { f.ph = 'beg'; f.begT = S.T; this.send({ a: 'ph', ph: 'beg' }); }
  },
  offer(S, e) {
    // (beside him, whatever he's doing: she throws herself at him, and the hold is the risk: his blow can land first. Waiting for him to be
    // between blows, he never was long enough in the beg, 2026-11-03)
    const f = S.f, near = () => Game.state === 'play' && Player.state !== 'dead' && !f.hug && Math.hypot(e.x - Player.x, e.z - Player.z) < (Dialogue.offerOn && Dialogue.offerOn.id === 'ch6hug' ? CH6.KEEP : CH6.NEAR); // (once up, it holds while he steps off: the hug closes the gap)
    if (Dialogue.offers.some((q) => q.id === 'ch6hug')) return;
    Dialogue.offer({ id: 'ch6hug', local: true, label: f.ph === 'last' ? 'HOLD HIM' : 'CLYDE', near, enter: () => this.act(S, 'hug') }); // (written: the labels)
  },
  // a press of Vee's player (on whichever machine she's played), carried out by the host and shown on both
  act(S, a) { if (Net.guest_) { this.send({ a: 'ask', what: a }); return; } this.doAct(S, a); },
  doAct(S, a) {
    const f = S.f, e = this.find(S); if (!e || f.hug) return;
    if (a === 'hug') { const last = f.ph === 'last'; if (last) f.lastTries = (f.lastTries || 0) + 1; const melt = last && (!Net.connected || !!f.meltHeld || f.lastTries >= CH6.LAST_TRIES); f.hug = { t: 0, last, melt }; this.send({ a: 'hug', last, melt }); this.hugStart(S, e, melt); if (f.ph === 'beg') { f.hugs++; this.beg(f.hugs); } }
  },
  // (written) her begging, one line a hug
  BEG: ['Clyde. It\'s me.', 'Stop. Please, stop.', 'Come back. Come back to me.'],
  beg(n) { Dialogue.asides.length = 0; Dialogue.aside([{ who: 'VEE', text: this.BEG[Math.min(n, this.BEG.length) - 1] }]); },
  // the embrace: both bodies as Kids at his place, hers held to him; his rigid, or melting the last time (his arms closing round her)
  hugStart(S, e, last) {
    const V = this.vee(), yaw = Math.atan2((V ? V.x : e.x) - e.x, (V ? V.z : e.z + 1) - e.z); this.show(false, e, V);
    const C = new Kid('clyde', 'adult', { x: e.x, y: e.y || 0, z: e.z, yaw, world: true }), W = new Kid('vee', 'adult', { x: e.x + Math.sin(yaw) * 0.42, y: e.y || 0, z: e.z + Math.cos(yaw) * 0.42, yaw: yaw + Math.PI, world: true });
    this.blue(C); S.kids.push(C, W); S.f.hug.C = C; S.f.hug.W = W; // (kidPose plays a Kid's act)
    // her arms round his chest, her head down against him; his arms at his sides, or closing round her as he melts
    const b0 = basePose(), her = PD({ rR: 0.3, aR: 38, yR: -0.02, rL: 0.3, aL: -38, yL: -0.02, lean: 0.18, hdP: 0.32 }, b0), stiff = PD({ rR: 0.24, aR: 80, yR: -0.52, rL: 0.24, aL: -80, yL: -0.52, hdP: -0.05 }, b0), melt = PD({ rR: 0.34, aR: 46, yR: 0.02, rL: 0.34, aL: -46, yL: 0.02, lean: 0.1, hdP: 0.4 }, b0); // (full poses: lerpPose reads every channel)
    const H = this.pose; W.act = (k, out) => (H.her ? H.her(k, out) : copyPose(her, out)); C.act = (k, out) => { const h = S.f.hug, m = h && h.melt && h.t > 0.15 ? Ease.inOutSine(clamp01((h.t - 0.15) / 0.4)) : 0; if (m > 0 && H.melt) return H.melt(k, out, m); if (!m && H.him) return H.him(k, out); if (m > 0) lerpPose(stiff, melt, m, out); else copyPose(stiff, out); return out; };
    if (V === Player) { Player.vx = Player.vz = 0; Player.x = W.x; Player.z = W.z; }
  },
  hugTick(S, dt, e, V) {
    const h = S.f.hug; h.t += dt; this.show(false, e, V); if (V === Player) { Player.vx = Player.vz = 0; Player.x = h.W.x; Player.z = h.W.z; this.twoShot(S, h); }
    // the last: her attack in his one second is the cut (her own press, never the game's: missed, the second passes and he fights on)
    if (h.melt && h.t > 0.15 && h.t < 0.15 + CH6.MELT && V === Player && !h.cutAsked) { if ((this.attackAt || 0) > (h.at || (h.at = Time.real - h.t))) { h.cutAsked = true; this.cutAsk(S); } }
    const end = h.melt ? 0.15 + CH6.MELT + 0.25 : CH6.HOLD; if (h.t < end || Net.guest_) return;
    this.hugEnd(S, e, true); this.send({ a: 'hugEnd' });
  },
  // the embrace seen as two people (HQ's gate: "glide the camera in to a composed two-shot ... gliding home on release", rule 5: an offset):
  // from beside the pair, at their shoulders, both in profile; let go when the hug ends
  twoShot(S, h) { const C = h.C, W = h.W, mx = (C.x + W.x) / 2, mz = (C.z + W.z) / 2, dx = W.x - C.x, dz = W.z - C.z, L = Math.hypot(dx, dz) || 1, sx = -dz / L, sz = dx / L; shot(new V3(mx + sx * 2.3, 1.55, mz + sz * 2.3), new V3(mx, 1.3, mz), h.t < 0.1 ? 1.5 : 3, -12); S.f.hugShot = true; },
  cutAsk(S) { if (Net.guest_) this.send({ a: 'ask', what: 'cut' }); else this.cut(S); },
  // he throws her off and comes again
  hugEnd(S, e, shove, keep) { // (keep: the cut's, its two bodies carried on into the lowering, storypose.js; returned)
    const h = S.f.hug; if (!h) return null; S.f.hug = null; if (S.f.hugShot) { S.f.hugShot = false; Cam.cine = null; } if (keep) return h; for (const K of [h.C, h.W]) { const i = S.kids.indexOf(K); if (i >= 0) S.kids.splice(i, 1); K.dispose(); } const V = this.vee(); this.show(true, e, V);
    if (shove && V === Player && e && Player.state !== 'dead') { const dx = Player.x - e.x, dz = Player.z - e.z, L = Math.hypot(dx, dz) || 1; Player.vx = dx / L * 7; Player.vz = dz / L * 7; Player.vy = 3; Player.onGround = false; Sound.say('bodyHit', { pan: 0 }); }
    if (e) e.cooldown = 0.35;
  },
  // the cut, in the second he melted (PROJECT0 §7: only the head is certain death). HQ's gate (2026-11-03): no red, the taken are spared gore
  // and this is Clyde: the game's own language, the parry's: the lights out, amber and white welding sparks, the struck-steel ring, and one
  // held beat of black after it. He goes quietly (no death of an enemy's: no blood, no number), the same on every machine
  cut(S) {
    const f = S.f, e = this.find(S); if (!e || f.ph === 'after' || !f.hug || !f.hug.melt) return; const at = { x: e.x, z: e.z, yaw: e.yaw };
    const h = this.hugEnd(S, e, false, true); this.gone(e); this.cutFx(at); this.after(S, at, h); this.send({ a: 'cut', x: at.x, z: at.z, yaw: at.yaw });
  },
  gone(e) { if (!e) return; e.hp = 0; e.alive = false; if (e.smear && typeof EnemySmears !== 'undefined') { EnemySmears.give(e.smear); e.smear = null; } if (e.fig) { e.fig.setVisible(false); e.fig.dispose(); } }, // (his blade's smear back to the pool: a removed one's stays frozen where it last swung)
  cutFx(at) { const x = at.x, y = 1.45, z = at.z; FX.blackout(CH6.BLACK); FX.keyLight(x, y, z, 6, '#ffd9a0'); FX.clash(x, y, z, 1.4, '#ffb35a'); FX.weld(x, y, z, 150, { dir: [0, 0.3, 0], spread: 1.4, speed: [3, 12] }); Sound.parry({ pan: 0, weight: 'heavy', tier: 0 }); },
  after(S, at, h) {
    const f = S.f; if (f.ph === 'after') { if (h) for (const K of [h.C, h.W]) { const i = S.kids.indexOf(K); if (i >= 0) S.kids.splice(i, 1); K.dispose(); } return; } f.ph = 'after'; f.afterT = S.T; Dialogue.drop('ch6hug'); Dialogue.asides.length = 0; if (Music.playing) Music.stop(4);
    if (h && h.C && h.W && typeof StoryPose !== 'undefined' && StoryPose.lowerC) this.lowerBegin(S, h); // (her lowering him, then him held where she laid him)
    else { if (h) { for (const K of [h.C, h.W]) { const i = S.kids.indexOf(K); if (i >= 0) S.kids.splice(i, 1); K.dispose(); } this.show(true, null, this.vee()); } this.body(S, at); f.q = { t: -CH6.BLACK, at: Time.real + CH6.BLACK, k: 'rest', max: CH6.REST }; } // (after the beat of black: him, held)
    if (Net.guest_) return; Campaign.clock = Math.max(Campaign.clock, CH6.END); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true);
  },
  // him asleep where he fell: laid flat, face down and turned to the side, legs long (Rafe's prone, port's pose-lib solve; on his own body the
  // side and the top read long and flat, the play camera behind his head foreshortened it to a ball: so the held shot from his side, below)
  body(S, at) {
    const B = S.f.body = new Kid('clyde', 'adult', { x: at.x, y: 0, z: at.z, yaw: at.yaw || 0, world: true }); S.kids.push(B);
    B.act = (k, out) => { if (this.pose.asleep) return this.pose.asleep(k, out); if (typeof Port !== 'undefined' && Port.prone) return Port.prone(k, out); copyPose(PD({ hdP: 0.3 }, basePose()), out); };
  },
  // her lowering him (HQ, 2026-11-04; storypose.js lowerC/lowerW): the hug's two bodies, a watched beat (rule 6: the story first), framed from
  // their side; then him held where she laid him, her kneeling over him till her player moves: the first push of the stick stands her up into
  // the walk, her blade trailing (HQ: "leaving him is the player's"); no push, the held shot holds and the card waits for it, or a long hold
  lowerBegin(S, h) {
    const f = S.f, L = f.low = { t: 0, C: h.C, W: h.W, W0: { x: h.W.x, z: h.W.z, yaw: h.W.yaw } }; this.show(false, null, this.vee());
    h.C.act = (k, o) => StoryPose.lowerC(k, o, L); h.W.act = (k, o) => StoryPose.lowerW(k, o, L);
  },
  lowerTick(S, dt) {
    const f = S.f, L = f.low, V = this.vee(), T = StoryPose.LOW; L.t += dt;
    if (!L.knelt && L.t >= T.DOWN - 0.15) { L.knelt = true; Sound.say('vKneel', { pan: 0 }); } // (her knee to the ground, his weight with her)
    if (!L.stood) { if (V === Player) { Player.x = L.W0.x; Player.z = L.W0.z; Player.yaw = L.W0.yaw; Player.vx = Player.vz = 0; Player.visible = false; } this.show(false, null, V); }
    if (L.t < T.END && !L.stood) { const mx = (L.W0.x + L.C.x) / 2, mz = (L.W0.z + L.C.z) / 2, F = [Math.sin(L.W0.yaw), Math.cos(L.W0.yaw)], sx = F[1], sz = -F[0]; // (the wide shot holds the whole beat, no close cut: HQ 2026-11-05, "the close shot jams the lens into their bodies")
      L.wide = { pos: new V3(mx + sx * 2.5 - F[0] * 0.6, 1.05, mz + sz * 2.5 - F[1] * 0.6), look: new V3(mx, 0.55, mz), rest: [[2.4, 1, 1.15], [1.9, 0.8, 1.15], [2.4, -1, 1.15], [1.6, 0.5, 1.5], [1.6, -0.5, 1.5]].map(([a, b, y]) => ({ pos: new V3(mx + F[0] * a + sx * b, y, mz + F[1] * a + sz * b), look: new V3(mx, 0.3, mz) })) }; shot(L.wide.pos, L.wide.look, L.t < 0.1 ? 1.5 : 2.4, -10); f.framed = true; }
    // (the held shot after: the wide glides round to her front, his length across the frame, their joined hands toward the lens: L.wide.rest; a wall or the kerb in the way, the wide holds)
    if (L.t >= T.END && !f.body) { f.body = L.C; if (L.wide) { const ok = (R) => { const p = R.pos; for (let k = 0; k <= 8; k++) { const u = k / 8; if (World.solidAt(p.x + (R.look.x - p.x) * u, p.y + (R.look.y + 0.2 - p.y) * u, p.z + (R.look.z - p.z) * u)) return false; } return true; }; f.restCam = L.wide.rest.find(ok) || L.wide; } f.q = { t: 0, at: Time.real, k: 'rest', max: CH6.KNEEL_MAX }; } // (him held, from beside him: hold())
    // her player leaving him: a fresh push of the stick once the beat is over (one held from before it isn't one)
    if (!L.stood && L.t >= T.END && V === Player) { const st = Math.hypot(...Input.stick()) > 0.3; if (L.s0 === undefined) L.s0 = st; if (!st) L.s0 = false; if (st && !L.s0) { this.send({ a: 'stood' }); this.stood(S); } }
  },
  stood(S) {
    const f = S.f, L = f.low; if (!L || L.stood) return; L.stood = true; const W = L.W, i = S.kids.indexOf(W); if (i >= 0) S.kids.splice(i, 1); const V = this.vee();
    if (V === Player) { Player.x = W.x; Player.z = W.z; Player.yaw = W.yaw; Player.vx = Player.vz = 0; Player.visible = true; } W.dispose(); L.W = null; this.show(true, null, V);
    if (f.q) f.q.done = true; if (f.framed) { f.framed = false; Cam.cine = null; } // (the card comes now: afterTick; the camera home, rule 5)
  },
  // where to hold the shot of him: low beside him, the side his face is turned to first (prone's head turns to his left), else the other, else
  // higher; a side whose camera or view of him is in a wall is skipped (the seats' kerb and barriers: the first try held a black frame)
  restCam(B) {
    const fx = Math.sin(B.yaw), fz = Math.cos(B.yaw), look = new V3(B.x + fx * 0.35, 0.18, B.z + fz * 0.35), clear = (p) => { for (let k = 0; k <= 8; k++) { const t = k / 8; if (World.solidAt(p.x + (look.x - p.x) * t, p.y + (look.y + 0.2 - p.y) * t, p.z + (look.z - p.z) * t)) return false; } return true; };
    for (const [sd, d, h] of [[1, 2.2, 0.62], [-1, 2.2, 0.62], [1, 2.6, 1.3], [-1, 2.6, 1.3], [0, 2.8, 1.8]]) { const sx = sd ? -fz * sd : fx, sz = sd ? fx * sd : fz, pos = new V3(B.x + sx * d + fx * 0.2, h, B.z + sz * d + fz * 0.2); if (clear(pos)) return { pos, look }; }
    return { pos: new V3(B.x - fx * 2.8, 2.2, B.z - fz * 2.8), look };
  },
  // (no TO BE CONTINUED here once Chapter 7 is in: the walk goes on to 00:58, QA 2026-11-04: "A TO BE CONTINUED card mid-story tells the
  // player the game ended"; chips quiet through the whole last dance: "L-Click · ATTACK" at its start, when the beat asks her to beg)
  afterTick(S, dt) { const f = S.f, B = f.body; if (B && (!f.q || f.q.done) && S.T - f.afterT > CH6.BLACK + 1 && typeof OldStrip !== 'undefined' && typeof Chapter7 === 'undefined') OldStrip.card(S, dt, [B.x, 0, B.z], 'DAY 4 · 00:21'); }, // (the card once the held shot has let go)
  // the song: the lullaby, the tune the club's chorus carries (music.js: "The club's chorus and the Last Dance should carry this tune")
  chorus(S) { const f = S.f; if (f.ph !== 'beg') return; f.ph = 'chorus'; f.p0 = Combat.stats.parries; f.pRemote = 0; if (!Music.playing) Music.play('lullaby_adult'); if (Net.guest_) return; this.send({ a: 'ph', ph: 'chorus' }); },
  // one look on the first parry of the chorus and every fifth after (HQ: "punctuates rather than interrupts"): his face, from beside her
  looks(S, e) { const f = S.f, n = Combat.stats.parries - f.p0; if (!e || !n || n === f.lookN) return; f.lookN = n; if (n !== 1 && (n - 1) % CH6.LOOK_EVERY) return; if (f.q && !f.q.done) return; f.q = { t: -0.3, at: Time.real + 0.3, k: 'face', max: 0.9 }; }, // (0.3 s after the parry: its own impact frame first, the look under it was lost)
  // twelve parries: she looks toward the centre of town; the last hug is hers to give
  glance(S) { const f = S.f; if (f.ph !== 'chorus') return; f.ph = 'glance'; f.q = { t: 0, at: Time.real, k: 'glance', max: 2.6 }; Dialogue.asides.length = 0; Dialogue.aside([{ who: 'VEE', text: 'Someone did this.' }]); if (!Net.guest_) this.send({ a: 'ph', ph: 'glance' }); }, // (written: her line)
  hold(S, dt, e) {
    const f = S.f, q = f.q; q.t += dt; const P = this.vee() || Player; if (q.t < 0) return;
    // (after the lowering: only her leaving him lets the held shot go, stood())
    if (q.t > q.max || (!(q.k === 'rest' && f.low) && Rooftop.letGo(q, q.k === 'rest' ? 1.5 : 0.4)) || P.state === 'dead') { q.done = true; if (f.framed) { f.framed = false; Cam.cine = null; } if (q.k === 'glance' && !Net.guest_) { f.ph = 'last'; this.send({ a: 'ph', ph: 'last' }); } return; }
    if (q.k === 'face' && e && e.J && e.J.head) { const h = e.J.head; const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw); Cam.cine = { menu: true, k: 4, pos: new V3(h.x + fx * 1.3 - fz * 0.45, h.y + 0.02, h.z + fz * 1.3 + fx * 0.45), look: h.clone(), fovAdd: -10, roll: 0, cut: 'ch6face' + f.lookN }; f.framed = true; } // (a cut, not a glide: 0.9 s is too short to arrive; from his own front, wherever he's turned)
    // the held shot of him (HQ: "one composed held shot ... then the card"): low, from the side his face is turned to, his length across the frame
    if (q.k === 'rest' && f.body) { const B = f.body, c = f.restCam || (f.restCam = this.restCam(B)); shot(c.pos, c.look, q.t < 0.1 ? 3 : 1.2, -8); f.framed = true; }
    if (q.k === 'glance') { const c = CH5.HEART; shot(new V3(P.x - 0.9, P.y + 1.7, P.z - 1.6), new V3(c[0], 6, c[1]), q.t < 0.1 ? 1.6 : 2.5, -4); f.framed = true; }
  },
  // a body shown or hidden for the embrace: hers (whoever plays her) and his
  show(v, e, V) { const es = e || (this.scene && this.scene.boss); if (es && es.fig && es.fig.setVisible) es.fig.setVisible(v); const W = V || this.vee(); if (W && W.fig && W.fig.setVisible) W.fig.setVisible(v); if (W === Partner && typeof Partner.setVisible === 'function') Partner.setVisible(v); },
  // option A, the Clyde machine: attack, jump or dash is a push against the blue; F held is him letting go into her arms
  // (the presses as Input.press saw them: his hidden hero's own update takes them before a scene can); his machine's prompts, in the game's
  // held-action box (Dialogue.act), his colour: in the fight the push, in the last hug the hold; none on hers
  inside(S, dt) {
    if (!Net.connected) { this.aPrompt(null); return; } const f = S.f, at = this.pressAt, t = Math.max(at.attack || 0, at.jump || 0, at.dash || 0);
    if (f.pushAt == null) f.pushAt = Time.real; if (t > f.pushAt) { f.pushAt = t; f.pushK = 1; this.mine({ a: 'resist' }); } f.pushK = Math.max(0, (f.pushK || 0) - dt * 2.5);
    const on = Dialogue.held(); if (on !== !!f.meltMine) { f.meltMine = on; this.mine({ a: 'melt', on }); } f.meltK = on ? Math.min(1, (f.meltK || 0) + dt / 0.6) : 0;
    const h = f.hug, last = f.ph === 'last' && (!h || h.last);
    if (last) this.aPrompt({ rows: [`CLYDE ········ ${f.meltK >= 1 ? 'LETTING GO' : 'INSIDE'}`], prog: f.meltK, label: 'LET GO', done: 'LETTING GO' }); // (written: the words)
    else if ((f.ph === 'beg' || f.ph === 'chorus') && !h) this.aPrompt({ rows: [`CLYDE ········ ${f.pushK > 0.2 ? 'PUSHING BACK' : 'INSIDE'}`], prog: f.pushK * 0.9, key: Input.label('attack'), label: 'PUSH BACK' });
    else this.aPrompt(null);
  },
  // a press of his: carried out by the host (his machine may be either), shown by the host on both
  mine(o) { if (Net.guest_) this.send(o); else this.net(o); },
  // option A's prompt on his machine: one held-action box, owned (coopA) so another scene's isn't cleared
  aPrompt(o) { if (o) Dialogue.act = { coopA: true, col: typeof IMP !== 'undefined' ? IMP.clyde.main : '#9fe8ff', ...o }; else if (Dialogue.act && Dialogue.act.coopA) Dialogue.act = null; },
  pressAt: {},
  meltNow(h) { h.melt = true; h.t = 0; h.at = null; },
  // his machine while he's inside (either chapter): the prompt is his whole HUD there (HQ, 2026-11-03: his gun's reticle and rounds hidden)
  insideHim() { if (!Net.connected || Player.hero === 'vee') return false; return !!(this.scene || (typeof Chapter7 !== 'undefined' && Chapter7.scene)); },
  hideMe(h) { if (Player.fig && Player.fig.setVisible) Player.fig.setVisible(!h); },
  net(m) {
    const S = this.scene; if (!S) { if (m.a === 'start') this.start(null); return; } const f = S.f, e = this.find(S);
    if (m.a === 'ask' && !Net.guest_) { if (m.what === 'cut') this.cut(S); else this.doAct(S, m.what); return; }
    if (m.a === 'ph') { if (m.ph === 'chorus') { f.ph = 'beg'; this.chorus(S); } else if (m.ph === 'glance') this.glance(S); else f.ph = m.ph; }
    else if (m.a === 'resist' && !Net.guest_ && e) { f.pushes = (f.pushes || 0) + 1; const k = e.atk || f.lastAtk || 'first'; if (f.pushedOn === k) return; f.pushedOn = k; e.cooldown = (e.cooldown || 0) + CH6.RESIST; f.resists = (f.resists || 0) + 1; } // (once a string: the one he's in, or the one just ended)
    else if (m.a === 'melt' && !Net.guest_) { f.meltHeld = !!m.on; if (m.on && f.hug && f.hug.last && !f.hug.melt) { this.meltNow(f.hug); this.send({ a: 'meltNow' }); } } // (held once she has him: he melts from there)
    else if (m.a === 'meltNow' && f.hug) this.meltNow(f.hug);
    else if (m.a === 'hug' && e && !f.hug) { const melt = m.melt ?? m.last; f.hug = { t: 0, last: m.last, melt }; this.hugStart(S, e, melt); if (!m.last) { f.hugs++; this.beg(f.hugs); } }
    else if (m.a === 'hugEnd') this.hugEnd(S, e, true);
    else if (m.a === 'cut') { const h = f.hug ? this.hugEnd(S, e, false, true) : null; this.gone(e); const at = { x: m.x, z: m.z, yaw: m.yaw }; this.cutFx(at); this.after(S, at, h); }
    else if (m.a === 'stood') this.stood(S);
  },
};
// no move's chip over the embrace (the HUD's rule: one flourish, and none over the story's held moment); teach.js loads after this file
{ const q = () => { if (typeof Teach === 'undefined' || Teach.ch6q) return; Teach.ch6q = true; const q0 = Teach.quiet; Teach.quiet = function () { return q0.call(this) || !!Chapter6.scene || !!(Dialogue.act && Dialogue.act.coopA); }; }; const t0 = Prologue.tick; Prologue.tick = function (dt) { q(); return t0.call(this, dt); }; }
// her attack presses where they come in (the hero's own update takes them from Input.pressed before a scene can read them)
{ const p0 = Input.press; Input.press = function (a) { if (a === 'attack') Chapter6.attackAt = Time.real; if (a === 'attack' || a === 'jump' || a === 'dash') Chapter6.pressAt[a] = Time.real; return p0.call(this, a); }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Chapter6.tick(dt); } catch (e) { console.warn('ch6', e); } return t0.call(this, dt); }; }
// the rise plays in 'cutscene' (no input, no HUD): its composed shot, the world's rain and light carried on as the sit's are (chapter5.js)
{ const c0 = Cutscene.tick; Cutscene.tick = function (dt) { if (Chapter6.scene && Chapter6.scene.rise && Game.state === 'cutscene') { Cam.update(dt, null); World.update(dt, 0.3); FX.update(dt, dt); FX.realTick(dt); Time.real += dt; return; } return c0.call(this, dt); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'ch6') { Chapter6.net(m); return; } return n0.call(this, m); }; }
// the line's exit shut through the chapter (Road's own block ends at 00:17, the story lane's landing 4: the co-op route walked out to the chapel
// mid-fight); after the cut the way on is Chapter 7's (chapter7.js: the line's far end, to the centre of town)
{ const a0 = Campaign.action; Campaign.action = function () { if (Chapter6.beat()) return ''; return a0.call(this); }; }
{ const u0 = Campaign.use; Campaign.use = function () { if (Chapter6.beat()) return; return u0.call(this); }; }
{ const t0 = Campaign.travel; Campaign.travel = function () { if (Chapter6.beat()) return; return t0.apply(this, arguments); }; }
// the line from 00:17 is Chapter 6's (story.js takes the chapter from the place's own, the line's OUR CUSTOMERS)
{ const c0 = Campaign.chapterText; Campaign.chapterText = function () { if (this.place === 'line' && this.clock >= CH6.T0) return 'CHAPTER 6 · THE LAST DANCE'; return c0.apply(this, arguments); }; }
{ const o0 = Campaign.objective; Campaign.objective = function () { if (Chapter6.beat()) { const f = Chapter6.scene && Chapter6.scene.f, ph = f && f.ph; return ph === 'beg' ? 'Clyde.' : ph === 'chorus' || ph === 'glance' ? 'The last dance.' : ph === 'last' ? 'Hold him.' : ''; } return o0.apply(this, arguments); }; } // (written)
// the boss: the brute's frame with his body; his blows his size's (the wheel the sweep, his meteor the slam, the shoulder the thrust); faster
// once the song starts, and again as she parries him (e.ch6: the chorus's parries)
Boss.define('clyde', { kind: 'brute', name: 'CLYDE', hp: 3, cfg: { build: 'clyde', stance: A.HAL_STANCE, weapon: 'none', acc: [], scale: 1, rope: null, rim: '#3f9bff' },
  kit: { wheel: { ...MELEE.sweep, hits: MELEE.sweep.hits.map((h) => ({ ...h, dmg: 12 })) }, meteor: { ...MELEE.slam, hits: [{ ...MELEE.slam.hits[0], dmg: 18 }] }, shoulder: { ...MELEE.thrust, hits: [{ ...MELEE.thrust.hits[0], dmg: 12 }] } },
  phases: [
    { at: 1, moves: [['wheel', 2], ['shoulder', 1]], speed: 1.05, cool: 1.1 },
    { when: (e) => Chapter6.scene && Chapter6.scene.f.ph !== 'beg' && Chapter6.scene.f.ph !== 'slash', moves: [['wheel', 2], ['shoulder', 2], ['meteor', 1]], speed: 1.25, cool: 0.7 },
    { when: (e) => (e.ch6 || 0) >= 6, moves: [['wheel', 2], ['shoulder', 2], ['meteor', 2]], speed: 1.4, cool: 0.5 },
  ] });
