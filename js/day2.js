// ─── Counterstance · Day 2: Chapter 2, Morning, to the module at 21:30 (CS-030, 2026-10-28) ─────────────────────────────────────────────
// Storyboard.md, "Chapter 2: Morning" to "[Day 2 · 21:30] What the module shows"; HQ's plan, 2026-10-28: one commit and one sheet a beat, in
// order: home at 06:02, the Playground (the yard) at 06:40, the garage at 09:30, the priest at 11:10, the walk home at 12:17 (the slide), the
// Lower Ring at 18:00 (the first wave on the clock, the grapple), home at 20:40 and the module at 21:30. Each beat is a place at its hour on
// the campaign's clock; the day moves between places through the exits (Day2.route). The canon is docs/PROJECT0.md (private: the twist never
// shows). Lines not in the storyboard are marked (written), for the user to read. Co-op: the host runs a scene's phases and sends them
// ('pro', k 'd2'); talks go through the dialogue core, which shares them itself; each machine's holds are its own.
'use strict';

// the hours, on the campaign's clock (Day 2 begins at 86400 + 06:00)
const DAY2 = { MORNING: 108120, AFTER: 108720, YARD: 110400, GARAGE: 120600, PRIEST: 126600, WALK: 130620, WAVE: 151200, CLOCK: 160800, MODULE: 163800 };

const Day2 = {
  scene: null,
  send(o) { if (Net.connected) Net.send('ev', { t: 'pro', k: 'd2', ...o }); },
  // the beat this place is at this hour (null: no scene of the day's here)
  beat() {
    if (Game.mode !== 'campaign' || Campaign.explore || typeof Campaign === 'undefined') return null; const p = Campaign.place, c = Campaign.clock;
    if (p === 'home' && c >= DAY2.MORNING - 600 && c < DAY2.YARD) return c < DAY2.AFTER ? 'morning' : 'morningFree';
    return null;
  },
  other() { const S = this.scene; return Net.connected && Partner.here ? Partner : S && S.mate; },
  mate(S) { if (Net.connected || S.mate) return; const o = Player.hero === 'clyde' ? 'vee' : 'clyde', P = Player; S.mate = new Kid(o, 'adult', { x: P.x + 1, y: P.y, z: P.z + 0.6, yaw: P.yaw, world: true }); S.kids.push(S.mate); },
  enter(id) {
    this.leave(); const S = this.scene = { id, t: 0, serial: Campaign.serial, kids: [], mesh: [], f: {} };
    if (id === 'morning' || id === 'morningFree') this.homeProps(S);
    if (id === 'morning') this.morningEnter(S); else this.mate(S);
  },
  leave() {
    const S = this.scene; if (!S) return; this.scene = null; for (const k of S.kids) k.dispose(); for (const m of S.mesh) { if (m.parent) m.parent.remove(m); if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }
    Dialogue.reset(); if (S.ui) ProUI.show(false); // (the scene's talk and box go with it: Story's way)
    for (const sl of S.f.slab || []) if (sl.n.mesh && sl.n.mesh.instanceColor) { sl.n.mesh.setColorAt(sl.n.slot, sl.c0); sl.n.mesh.instanceColor.needsUpdate = true; }
    if (S.f.held) { Cam.cine = null; Player.visible = true; if (Partner.fig && Net.connected) Partner.fig.setVisible(true); if (Game.state === 'cutscene') Game.state = 'play'; Dialogue.act = null; }
  },
  tick(dt) {
    const id = this.beat(); if (!id) { if (this.scene) this.leave(); return; }
    if (!this.scene || this.scene.id !== id || this.scene.serial !== Campaign.serial) this.enter(id);
    const S = this.scene; S.t += dt;
    if (id === 'morning') this.morning(S, dt); else this.follow(S, dt);
    for (const k of S.kids) k.update(dt);
  },
  // solo, the other walking beside you (Story's way)
  follow(S, dt) { const k = S.mate; if (!k || S.f.held) return; const P = Player, tx = P.x - Math.cos(P.yaw) * 0.8, tz = P.z + Math.sin(P.yaw) * 0.8, dx = tx - k.x, dz = tz - k.z, d = Math.hypot(dx, dz), v = Math.min(5.5, d * 2.5);
    k.step(dt, d > 0.15 ? dx / d * v : 0, d > 0.15 ? dz / d * v : 0, 6); if (Math.abs(k.y - P.y) > 1.5) { k.x = tx; k.z = tz; k.y = P.y; } if (d < 0.4) k.face(k.x + Math.sin(P.yaw), k.z + Math.cos(P.yaw), dt, 4); },

  // ── the house's morning things: the mattress on the loft under the window, its blinds lit grey by the reactor district; the news wall ──
  homeProps(S) {
    const add = (m) => { R.scene.add(m); S.mesh.push(m); return m; };
    const bed = add(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.3, 1.4), Lit.track(new THREE.MeshLambertMaterial({ color: '#2a2630' }), 'color'))); bed.position.set(11, 4.35, -7.4);
    const sheet = add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 1.3), Lit.track(new THREE.MeshLambertMaterial({ color: '#4a4652' }), 'color'))); sheet.position.set(11.25, 4.52, -7.4);
    // the blinds: grey morning in slats (a canvas: light bars and their shadows), the light the scene is lit by
    const bc = document.createElement('canvas'); bc.width = 64; bc.height = 128; { const g = bc.getContext('2d'); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#1a1e24' : '#a9b8c6'; g.fillRect(0, i * 8, 64, i % 2 ? 2 : 6); } }
    const blinds = add(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, opacity: 0.85 }))); blinds.position.set(14.82, 5.9, -7.2); blinds.rotation.y = -Math.PI / 2; // (on the side wall beside the bed: turning a face to the light is turning it toward the other)
    // the news wall, muted: the caption the storyboard writes (the count as the feed has it; Clyde's is eleven minutes ahead)
    const nc = document.createElement('canvas'); nc.width = 512; nc.height = 288; const tex = new THREE.CanvasTexture(nc);
    const news = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.46), new THREE.MeshBasicMaterial({ map: tex }))); news.position.set(7.4, 6.2, -9.78);
    S.f.news = { nc, tex, n: 31 }; this.newsDraw(S, 31);
    // the loft bench's rose strip (town.js's), the night they built the oath: a small warm ember now, not the brightest thing in a grey morning
    S.f.slab = []; for (const n of Object.values(TownStructure.nodes || {})) if (n && n.b && (n.mat === 'rose' || n.mat === 'cream') && n.mesh && n.mesh.isInstancedMesh && Math.abs((n.b.x0 + n.b.x1) / 2 - 6) < 0.5 && Math.abs((n.b.z0 + n.b.z1) / 2 + 5.5) < 1) { const c0 = new THREE.Color(1, 1, 1); if (n.mesh.instanceColor) n.mesh.getColorAt(n.slot, c0); n.mesh.setColorAt(n.slot, new THREE.Color(n.mat === 'rose' ? '#3a1a0c' : '#4a4038')); n.mesh.instanceColor.needsUpdate = true; S.f.slab.push({ n, c0 }); } // (its top too)
  },
  newsDraw(S, n) {
    const N = S.f.news; if (!N) return; N.n = n; const g = N.nc.getContext('2d'); g.fillStyle = '#05070a'; g.fillRect(0, 0, 512, 288);
    g.fillStyle = '#16212b'; g.fillRect(0, 0, 512, 200); g.fillStyle = '#7f95a8'; for (let i = 0; i < 9; i++) g.fillRect(40 + i * 48, 120 - (i * 37 % 60), 30, 80 + (i * 37 % 60)); // (a skyline: the lower ring at night, the feed's picture)
    g.fillStyle = '#c4202c'; g.fillRect(0, 200, 512, 30); g.fillStyle = '#f2f1ec'; g.font = '700 18px Rajdhani, sans-serif'; g.fillText('LOWER RING VENUE CLOSED AFTER CROWD INCIDENT.', 12, 222);
    g.fillStyle = '#0c1016'; g.fillRect(0, 230, 512, 58); g.fillStyle = '#e7e2d6'; g.font = '700 22px Rajdhani, sans-serif'; g.fillText(`${n} DEAD. CAUSE UNDER INVESTIGATION.`, 12, 266);
    g.fillStyle = '#ff5a5a'; g.font = '600 14px Rajdhani, sans-serif'; g.fillText('🔇 MUTED', 430, 22); N.tex.needsUpdate = true;
  },

  // ── [Day 2 · 06:02] Home: "Grey light from the reactor district through the blinds. Vee is awake, sitting on the edge of the bed, staring at
  // her hands. Clyde comes in with two cups." Then the talk, the news wall, the eyes ("He takes her chin gently and turns her face to the
  // light. Checks her eyes. She does the same to him."), "We should test the thing." A held moment, the story's (rule 6's exception for its
  // scenes): the talk goes on by your hold, the eyes are both of yours to hold ──
  morningEnter(S) {
    const f = S.f; f.held = true; f.ph = 'in'; f.T = 0; Game.state = 'cutscene'; Player.visible = false; if (Partner.fig) Partner.fig.setVisible(false);
    const V = new Kid('vee', 'adult', { x: 10.55, y: 4.2, z: -6.55, yaw: 0, world: true }), C = new Kid('clyde', 'adult', { x: 7.4, y: 4.2, z: 1.6, yaw: Math.PI, world: true });
    S.kids.push(V, C); f.V = V; f.C = C; const bedSit = (e, out) => { KP.sit(e, out); out.hy = -e.build.hipH + 0.36; out.fRz = 0.24; out.fLz = 0.22; };
    V.act = (e, out) => { bedSit(e, out); out.hdP = 0.55; out.lean = 0.22; out.rR = out.rL = 0.24; out.aR = 0.35; out.aL = -0.35; out.yR = out.yL = -0.48; }; // (on the edge, staring at her hands in her lap)
    f.cups = [0, 1].map(() => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.1, 10), Lit.track(new THREE.MeshLambertMaterial({ color: '#d9cfc0' }), 'color')); R.scene.add(c); S.mesh.push(c); return c; });
    f.bedSit = bedSit; cutTo(new V3(6.2, 5.9, -1.2), new V3(10.6, 4.9, -6.4)); ProUI.show(true); S.ui = true; ProUI.fade(1); setTimeout(() => ProUI.fade(0), 400);
  },
  morning(S, dt) {
    const f = S.f, V = f.V, C = f.C; if (!f.held) return; f.T += dt; FX.keyLight(14.1, 5.9, -7.2, 0.95, '#b8c8d8'); FX.keyLight(6, 5.5, -5.6, 0.25, '#ffb070'); // (the grey light from the blinds onto them; the bench's small warm pool)
    // the cups: two in his hands as he comes in; one in hers once he's sat
    const [c0, c1] = f.cups; if (f.ph === 'eyes' || f.cupsDown) { f.cupsDown = true; c0.position.set(12.2, 4.55, -7.0); c1.position.set(9.9, 4.55, -7.0); } else { c0.position.copy(C.J.haR).add(new V3(0, 0.03, 0)); (f.given ? c1.position.copy(V.J.haL.clone().lerp(V.J.haR, 0.5)).add(new V3(0, 0.04, 0)) : c1.position.copy(C.J.haL).add(new V3(0, 0.03, 0))); } // (set down on the mattress for the eyes)
    if (f.ph === 'in') { // he crosses the loft to her and sits beside her
      const tx = 11.55, tz = -6.55, dx = tx - C.x, dz = tz - C.z, d = Math.hypot(dx, dz); if (!f.sat) C.act = null; // (walking in, his own walk, a cup in each hand)
      if (d > 0.25) { C.step(dt, dx / d * 1.1, dz / d * 1.1, 4); shot(new V3(6.2, 5.9, -1.2), new V3(10.6 + (C.x - 10.6) * 0.3, 4.9, -6.4 + (C.z + 6.4) * 0.2), 1.2, -6); }
      else if (!f.sat) { f.sat = true; f.satT = f.T; C.yaw = 0; C.act = (e, out) => { f.bedSit(e, out); out.rR = 0.3; out.aR = 0.2; out.yR = -0.35; out.rL = 0.42; out.aL = -1.0; out.yL = -0.3; }; } // (sat, holding one out to her)
      if (f.sat && f.T - f.satT > 1.2 && !Net.guest_) { f.given = true; this.talk(S, 0); }
      return;
    }
    // the shots: the two of them from the front, close; the news wall over their shoulders; the eyes, in profile against the window
    if (f.ph === 'talk' || f.ph === 'talk2') shot(new V3(11.05 + Math.sin(f.T * 0.15) * 0.2, 5.25, -3.7), new V3(11.05, 4.95, -6.6), 1.2, -10);
    if (f.ph === 'news') { shot(new V3(10.4, 5.4, -3.6), new V3(7.4, 6.0, -9.78), 1.5, -8); if (f.T - f.newsT > 3.4 && !f.newsDone && !Net.guest_) { f.newsDone = true; this.talk(S, 1); } }
    if (f.ph === 'eyes') this.eyes(S, dt);
    if (f.ph === 'talk3') shot(new V3(11.05, 5.2, -4.5), new V3(11.05, 5.0, -6.6), 1.2, -12);
    if (f.ph === 'out') { f.oT += dt; if (f.oT > 0.7 && !f.placed) this.morningEnd(S); }
  },
  // the morning's talk, as the storyboard writes it, in three parts: before the news, after it, after the eyes
  talk(S, part) {
    const f = S.f, P = [[
      { who: 'CLYDE', text: 'You didn\'t sleep.' }, { who: 'VEE', text: 'You didn\'t either.' }, { who: 'CLYDE', text: 'I slept. Eleven minutes. Very restful.' },
      { who: 'VEE', text: 'Say it was the drinks.' }, { who: 'CLYDE', text: 'It was the drinks.' }, { who: 'VEE', text: 'Now say it like you believe it.' }], [
      { who: 'VEE', text: 'Thirty-one.' }, { who: 'CLYDE', text: 'Thirty-four. The feed\'s eleven minutes behind.' }, { who: 'VEE', text: 'You\'ve been refreshing it all night.' },
      { who: 'CLYDE', text: 'Crowd incident.' }, { who: 'VEE', text: 'Crowds don\'t split people in half, Clyde.' }], [
      { who: 'VEE', text: 'Brown.' }, { who: 'CLYDE', text: 'Brown.' }, { who: 'CLYDE', text: 'We should test the thing. Before we need it.' }]][part];
    f.ph = ['talk', 'talk2', 'talk3'][part]; this.send({ a: 'ph', ph: f.ph });
    Dialogue.talk(P, { key: 'd2-morning-' + part, onDone: () => { if (part === 0) this.news(S); else if (part === 1) this.eyesBegin(S); else this.out(S); } });
  },
  news(S) { const f = S.f; f.ph = 'news'; f.newsT = f.T; this.send({ a: 'ph', ph: 'news' }); }, // (silence: the wall, muted)
  // the eyes: each turns the other's face to the light (both hold: co-op each their own, solo yours is both); the lens reads the iris
  eyesBegin(S) { const f = S.f; f.ph = 'eyes'; f.prog = 0; f.eT = 0; this.send({ a: 'ph', ph: 'eyes' }); this.newsDraw(S, 34); }, // (the feed catches up while they're looking at each other)
  // the eyes, gently (HQ's gate, 2026-10-28: "gentle comes from being close"): the cups set down, they turn to each other and lean in, and each
  // takes the other's chin, the elbow bent, the hand under it: first he turns her face to the blinds' light and reads it, then she his. By the
  // numbers: the hand on the chin by the rig's own arm (club.js handTo), the faces by its look, inside the neck's limits
  eyes(S, dt) {
    const f = S.f, V = f.V, C = f.C; f.eT += dt;
    const mine = Dialogue.held(), both = Net.connected ? mine && f.otherHold : mine;
    if (Net.guest_) { if (mine !== f.sentHold) { f.sentHold = mine; this.send({ a: 'eh', on: mine ? 1 : 0 }); } }
    else { f.prog = clamp01(f.prog + (both ? dt / 3.2 : -dt / 10)); if (Net.connected && (f.syncT = (f.syncT || 0) - dt) <= 0) { f.syncT = 0.1; this.send({ a: 'ep', p: +f.prog.toFixed(3) }); } }
    const turn = Ease.inOutSine(clamp01(f.eT / 0.9)), kC = Ease.inOutSine(clamp01(f.prog / 0.35)), kV = Ease.inOutSine(clamp01((f.prog - 0.4) / 0.35)), light = new V3(14.82, 5.9, -7.2);
    V.yaw = 0.62 * turn; C.yaw = -0.62 * turn; V.x = 10.55 + 0.2 * turn; C.x = 11.55 - 0.2 * turn; // (turned to each other on the mattress's edge, closer)
    const chin = (b) => b.J.head.clone().lerp(b.J.neck, 0.55).addScaledVector(b.J.faceF || b.J.cF, 0.06);
    V.act = (e, out) => { f.bedSit(e, out); out.lean = 0.12 + 0.2 * turn; out.rL = out.rR = 0.24; out.aL = -0.3; out.aR = 0.3; out.yL = out.yR = -0.48; if (kV > 0) Club.handTo(e, out, chin(C), kV); Club.lookAt(e, out, kC > 0 && kV < 0.5 ? light : C.J.head, Math.max(kC, 0.6 * turn)); }; // (her face to the light while he reads it, then on him)
    C.act = (e, out) => { f.bedSit(e, out); out.lean = 0.12 + 0.2 * turn + 0.22 * kV; out.cYaw = -0.25 * kV; out.rL = out.rR = 0.26; out.aL = -0.3; out.aR = 0.3; out.yL = out.yR = -0.46; if (kC > 0) Club.handTo(e, out, chin(V), kC); Club.lookAt(e, out, V.J.head, 0.7 * turn); }; // (his hand stays at her chin; he leans down into hers while she reads his eyes, the blinds' light across his face)
    shot(new V3(11.05, 5.15, -4.6), new V3(11.05, 5.1, -6.6), 1.3, -14);
    const reading = f.prog < 0.5 ? 'HER' : 'HIS', rows = [`IRIS ··········· ${f.prog >= 1 ? 'READ · READ' : 'READING · ' + reading}`, 'COLOUR ········· ' + (f.prog >= 0.4 ? 'BROWN' : '░'.repeat(Math.round(f.prog / 0.4 * 8))) + (f.prog >= 1 ? ' · BROWN' : '')];
    Dialogue.act = { rows, prog: f.prog, label: `${Net.connected ? 'BOTH OF YOU · ' : ''}TO THE LIGHT`, done: 'BROWN', col: IMP[Player.hero === 'clyde' ? 'clyde' : 'vee'].main };
    if (f.prog >= 1 && !f.read) { f.read = true; f.readT = f.T; }
    if (f.read && f.T - f.readT > 1.0 && !Net.guest_ && f.ph === 'eyes') { Dialogue.act = null; this.talk(S, 2); }
  },
  out(S) { const f = S.f; if (f.ph === 'out') return; f.ph = 'out'; f.oT = 0; this.send({ a: 'ph', ph: 'out' }); ProUI.fade(1); },
  // out of the moment: the two of them standing at the bed, the morning theirs to move in; the clock on past the scene (its checkpoint)
  morningEnd(S) {
    const f = S.f; f.placed = true; Dialogue.act = null; const P = Player, vee = P.hero === 'vee';
    P.x = vee ? 10.6 : 11.6; P.z = -5.6; P.y = 4.2; P.vx = P.vz = P.vy = 0; P.yaw = 0; P.onGround = true; Player.visible = true; if (Partner.fig && Net.connected) Partner.fig.setVisible(true);
    Cam.yaw = Math.PI; Cam.cine = null; cutTo(new V3(P.x, P.y + 2.6, P.z + 4.2), new V3(P.x, P.y + 1.3, P.z)); Game.state = 'play'; f.held = false;
    if (!Net.guest_) { Campaign.clock = Math.max(Campaign.clock, DAY2.AFTER); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); }
    setTimeout(() => ProUI.fade(0), 200); setTimeout(() => ProUI.show(false), 900);
  },
  net(m) {
    const S = this.scene; if (!S) return; const f = S.f;
    if (m.a === 'ph') { if (m.ph === 'news' && f.ph !== 'news') { f.ph = 'news'; f.newsT = f.T; } else if (m.ph === 'eyes' && f.ph !== 'eyes') this.eyesBegin(S); else if (m.ph === 'out') this.out(S); else if (m.ph === 'talk' || m.ph === 'talk2' || m.ph === 'talk3') { f.ph = m.ph; f.given = true; } }
    else if (m.a === 'eh') f.otherHold = !!m.on; else if (m.a === 'ep') f.prog = m.p;
  },
};
// the day's objectives (written) and its exits: home's door out to the Playground once the morning is over (campaign.js has home a dead end)
{ const o0 = Campaign.objective; Campaign.objective = function () { const b = Day2.beat(); if (b === 'morning') return ''; if (b === 'morningFree') return 'The Playground. Test the thing.'; return o0.call(this); }; }
// the day's ticks ride the prologue's (every frame), its messages the prologue's channel ('pro', k 'd2'); its held moments are its own cutscene
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Day2.tick(dt); } catch (e) { console.warn('day2', e); } return t0.call(this, dt); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'd2') { Day2.net(m); return; } return n0.call(this, m); }; }
{ const c0 = Cutscene.tick; Cutscene.tick = function (dt) { if (Day2.scene && Day2.scene.f.held) { Cam.update(dt, null); World.update(dt, 0.3); FX.update(dt, dt); FX.realTick(dt); Time.real += dt; return; } return c0.call(this, dt); }; }
