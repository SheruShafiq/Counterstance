// ─── Counterstance · Day 2: Chapter 2, Morning, to the module at 21:30 (CS-030, 2026-10-28) ─────────────────────────────────────────────
// Storyboard.md, "Chapter 2: Morning" to "[Day 2 · 21:30] What the module shows"; HQ's plan, 2026-10-28: one commit and one sheet a beat, in
// order: home at 06:02, the Playground (the yard) at 06:40, the garage at 09:30, the priest at 11:10, the walk home at 12:17 (the slide), the
// Lower Ring at 18:00 (the first wave on the clock, the grapple), home at 20:40 and the module at 21:30. Each beat is a place at its hour on
// the campaign's clock; the day moves between places through the exits (Day2.route). The canon is docs/PROJECT0.md (private: the twist never
// shows). Lines not in the storyboard are marked (written), for the user to read. Co-op: the host runs a scene's phases and sends them
// ('pro', k 'd2'); talks go through the dialogue core, which shares them itself; each machine's holds are its own.
'use strict';

// the hours, on the campaign's clock (Day 2 begins at 86400 + 06:00)
const DAY2 = { MORNING: 108120, AFTER: 108720, YARD: 110400, GARAGE: 120600, PRIEST: 126600, WALK: 130620, WAVE: 151200, STOP: 152160, DAY3: 172800, TURN: 152220, SETTLED: 152820, CLOCK: 160800, MODULE: 163800, PLUGGED: 164700, WAIT: 173520, ROOF: 173820 };
const _d2c = new THREE.Color(), _d2v = new THREE.Vector3();

const Day2 = {
  scene: null,
  send(o) { if (Net.connected) Net.send('ev', { t: 'pro', k: 'd2', ...o }); },
  // the beat this place is at this hour (null: no scene of the day's here)
  beat() {
    if (Game.mode !== 'campaign' || Campaign.explore || typeof Campaign === 'undefined') return null; const p = Campaign.place, c = Campaign.clock;
    if (p === 'home' && c >= DAY2.MORNING - 600 && c < DAY2.YARD) return c < DAY2.AFTER ? 'morning' : 'morningFree';
    if (p === 'yard' && c >= DAY2.YARD - 600 && c < DAY2.GARAGE) return 'yard';
    if (p === 'home' && c >= DAY2.GARAGE - 600 && c < DAY2.PRIEST) return 'garage';
    if (p === 'home' && c >= DAY2.PRIEST && c < DAY2.WALK) return 'priest';
    if (p === 'approach' && c >= DAY2.WALK - 600 && c < DAY2.WAVE) return 'walk';
    if (p === 'ring' && c >= DAY2.WAVE - 600 && c < DAY2.DAY3) return 'street';
    if (p === 'home' && c >= DAY2.CLOCK - 600 && c < DAY2.ROOF + 120) return 'clock'; // (20:40 to midnight: the module, the plug-in, 21:30; then the house is theirs to hold) // (to the day's end: a long walk here never drops the ring back to its old exit, the playthrough's #1)
    return null;
  },
  // a scene's practical: a source the night look lights the room by (TownArt.lights, the sixteen nearest), gone with the scene (HQ, 2026-10-29: "each scene's key prop wants a practical light near it")
  practical(S, x, y, z, r, color) { const l = { x, y, z, r, color, parent: { alive: true } }; (S.f.lights = S.f.lights || []).push(l); TownArt.lights.push(l); return l; },
  other() { const S = this.scene; return Net.connected && Partner.here ? Partner : S && S.mate; },
  mate(S) { if (Net.connected || S.mate) return; const o = Player.hero === 'clyde' ? 'vee' : 'clyde', P = Player; S.mate = new Kid(o, 'adult', { x: P.x + 1, y: P.y, z: P.z + 0.6, yaw: P.yaw, world: true }); S.kids.push(S.mate); },
  enter(id) {
    this.leave(); const S = this.scene = { id, t: 0, serial: Campaign.entry, kids: [], mesh: [], f: {} };
    if (id === 'morning' || id === 'morningFree') this.homeProps(S);
    if (id === 'morning') this.morningEnter(S); else if (id === 'clock') this.clockEnter(S); else this.mate(S);
    if (id === 'yard') this.yardEnter(S); else if (id === 'garage') this.garageEnter(S); else if (id === 'priest') { this.garageThings(S); this.priestEnter(S); } else if (id === 'walk') this.walkEnter(S); else if (id === 'street') this.streetEnter(S);
  },
  leave() {
    const S = this.scene; if (!S) return; this.scene = null; for (const k of S.kids) k.dispose(); Lit.forget(...S.mesh); for (const m of S.mesh) { if (m.parent) m.parent.remove(m); if (m.geometry) m.geometry.dispose(); if (m.material) for (const q of [].concat(m.material)) { if (q.map) q.map.dispose(); q.dispose(); } }
    Dialogue.reset(); if (S.ui) ProUI.show(false); // (the scene's talk and box go with it: Story's way)
    for (const sl of S.f.slab || []) if (sl.n.mesh && sl.n.mesh.instanceColor) { sl.n.mesh.setColorAt(sl.n.slot, sl.c0); sl.n.mesh.instanceColor.needsUpdate = true; }
    for (const q of S.f.hid || []) if (q.m0 && q.mesh) { q.mesh.setMatrixAt(q.slot, q.m0); q.mesh.instanceMatrix.needsUpdate = true; }
    for (const c of S.f.folk || []) if (c.w) c.w.dispose();
    if (S.f.board) { World.boxes = World.boxes.filter((b) => b !== S.f.board && b !== S.f.cart); World.index(); } // (the bridge's board and the cart)
    if (S.f.lights) TownArt.lights = TownArt.lights.filter((l) => !S.f.lights.includes(l)); // (the street's lamps)
    if (S.f.ramp) { World.ramps = World.ramps.filter((r) => r !== S.f.ramp); } if (S.f.stall) { World.boxes = World.boxes.filter((b) => b !== S.f.stall); World.index(); } // (the walk's slope and the stall's roof go with it)
    if (S.f.framed) Cam.cine = null;
    if (S.f.held) { Cam.cine = null; Player.visible = true; if (Partner.fig && Net.connected) Partner.fig.setVisible(true); if (Game.state === 'cutscene') Game.state = 'play'; Dialogue.act = null; }
  },
  tick(dt) {
    if (typeof Heart !== 'undefined' && Heart.emblem) { const S0 = this.scene, held = S0 && S0.id === 'clock' && S0.f.held && !S0.f.cut; Heart.emblem(!(Game.mode === 'campaign' && !Campaign.explore && Campaign.clock >= DAY2.MODULE && !held)); } // (the town's emblem dark from 21:30, the alert's cut, for good: HQ, 2026-10-29; lit again for an earlier save, a new game, any other mode)
    const id = this.beat(); if (!id) { if (this.scene) this.leave(); return; }
    if (!this.scene || this.scene.id !== id || this.scene.serial !== Campaign.entry) this.enter(id); // (each arrival a new scene, story.js)
    const S = this.scene; S.t += dt;
    if (id === 'morning') this.morning(S, dt); else if (id === 'yard') this.yard(S, dt); else if (id === 'garage') { this.follow(S, dt); this.garage(S, dt); } else if (id === 'priest') { this.follow(S, dt); this.priest(S, dt); } else if (id === 'walk') { this.follow(S, dt); this.walk(S, dt); } else if (id === 'street') { this.follow(S, dt); this.street(S, dt); } else if (id === 'clock') { if (!S.f.held) this.follow(S, dt); this.clockTick(S, dt); } else this.follow(S, dt);
    for (const k of S.kids) k.update(dt);
  },
  // solo, the other walking beside you (Story's way)
  follow(S, dt) { const k = S.mate; if (!k || S.f.held || S.f.mateBusy) return; const P = Player, tx = P.x - Math.cos(P.yaw) * 0.8, tz = P.z + Math.sin(P.yaw) * 0.8, dx = tx - k.x, dz = tz - k.z, d = Math.hypot(dx, dz), v = Math.min(5.5, d * 2.5);
    k.step(dt, d > 0.15 ? dx / d * v : 0, d > 0.15 ? dz / d * v : 0, 6); if (Math.abs(k.y - P.y) > 1.5) { k.x = tx; k.z = tz; k.y = P.y; } if (d < 0.4) k.face(k.x + Math.sin(P.yaw), k.z + Math.cos(P.yaw), dt, 4); },

  // ── the house's morning things: the mattress on the loft under the window, its blinds lit grey by the reactor district; the news wall ──
  homeProps(S) {
    const add = (m) => { R.scene.add(m); S.mesh.push(m); return m; };
    const bed = add(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.3, 1.4), Lit.track(new THREE.MeshLambertMaterial({ color: '#2a2630' }), 'color'))); bed.position.set(11, 4.35, -7.4);
    const sheet = add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 1.3), Lit.track(new THREE.MeshLambertMaterial({ color: '#4a4652' }), 'color'))); sheet.position.set(11.25, 4.52, -7.4);
    // the blinds: grey morning in slats (a canvas: light bars and their shadows), the light the scene is lit by
    const bc = document.createElement('canvas'); bc.width = 64; bc.height = 128; { const g = bc.getContext('2d'); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#1a1e24' : '#a9b8c6'; g.fillRect(0, i * 8, 64, i % 2 ? 2 : 6); } }
    const blinds = add(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, opacity: 0.85 }))); blinds.position.set(14.82, 5.9, -7.2); blinds.rotation.y = -Math.PI / 2; this.practical(S, 14.2, 5.4, -7.2, 11, '#c8d8ea'); // (the window: the reactor district's grey morning, the room lit from it) // (on the side wall beside the bed: turning a face to the light is turning it toward the other)
    // the news wall, muted: the caption the storyboard writes (the count as the feed has it; Clyde's is eleven minutes ahead)
    const nc = document.createElement('canvas'); nc.width = 512; nc.height = 288; const tex = new THREE.CanvasTexture(nc);
    const news = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.46), new THREE.MeshBasicMaterial({ map: tex }))); news.position.set(7.4, 6.2, -9.78); this.practical(S, 7.4, 6.0, -9.2, 4.5, '#8fa6bd');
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
  // ── [Day 2 · 20:40] Home, CHAPTER 3 · THE CLOCK: "Lights low. Clyde has Hal's module on the bench, wired into everything he has left. Vee is
  // cleaning blood off her blade, not looking at him." Held like the morning (the talk goes on by your hold): the bench's clock turns 20:41 when
  // they both look at it; the plug-in held (Clyde's hand takes the lead behind his ear, Vee watches his eyes: in co-op both of you hold); the
  // traffic fills his HUD; the cut to 21:30 with its card; what the module shows; the quarantine on the news wall; the planet's reply. Then
  // the house is yours, to midnight (the roof, Day 3) ──
  clockEnter(S) {
    const f = S.f; this.clockProps(S); if (Campaign.clock >= DAY2.PLUGGED) { f.ph = 'free'; f.plugged = true; f.mod.visible = false; this.alertDraw(S, 'cut'); this.mate(S); return; }
    f.held = true; f.ph = 'in'; f.T = 0; f.prog = 0; Player.visible = false; if (Partner.fig) Partner.fig.setVisible(false);
    const C = f.C = new Kid('clyde', 'adult', { x: 5.6, y: 0, z: 1.25, yaw: Math.PI, world: true }), V = f.V = new Kid('vee', 'adult', { x: 2.4, y: 0, z: 3.0, yaw: -Math.PI / 2 - 0.4, world: true }); S.kids.push(C, V); 
    const seat = (e, out) => { KP.sit(e, out); out.hy = -e.build.hipH + 0.53; out.fRz = 0.2; out.fLz = 0.2; };
    V.act = (e, out) => { seat(e, out); const w = f.ph === 'plug' || f.ph === 'traffic'; out.lean = w ? 0.12 : 0.34; out.hdP = w ? 0.1 : 0.5; out.rL = out.rR = 0.24; out.aL = -0.3; out.aR = 0.3; out.yL = out.yR = -0.5; const B = f.bl; if (B) { Club.handTo(e, out, B.hilt, 1); Club.handTo(e, out, B.wipe, w ? 0 : 1); } if (w || f.ph === 'look') Club.lookAt(e, out, f.ph === 'look' ? f.clkAt : C.J.head, 0.9); }; // (on the crate, the blade across her knees, wiping it; she looks up only for the clock and for his eyes)
    C.act = (e, out) => { const k = f.ph === 'plug' || f.ph === 'traffic' ? Ease.inOutSine(clamp01(f.prog / 0.8)) : 0; out.lean = 0.24 * (1 - k); out.hdP = 0.35 * (1 - k); if (f.ph !== 'plug' && f.ph !== 'traffic' && !f.plugged) { Club.handTo(e, out, f.modL, 1); Club.handTo(e, out, f.modR, 1); }
      if (k > 0) Club.handTo(e, out, f.ear(e), k); if (f.shake > 0) out.lean += Math.sin(f.T * 47) * 0.06 * f.shake; if (f.ph === 'look') Club.lookAt(e, out, f.clkAt, 0.9); }; // (inside kidPose: its own act hook, so never kidPose here; bent over the bench, both hands at the module; then the right hand takes it to behind his ear)
    cutTo(new V3(0.4, 2.4, 7.6), new V3(4.3, 1.1, 1.4)); ProUI.show(true); S.ui = true; ProUI.fade(1); setTimeout(() => ProUI.fade(0), 400);
  },
  clockProps(S) {
    S.f.ear = (e) => e.J.head.clone().addScaledVector(e.J.faceF || e.J.cF, -0.07).addScaledVector(e.J.cRt, 0.1); // (behind his ear: the module's place, on every path into the scene)
    const f = S.f, add = (m) => { R.scene.add(m); S.mesh.push(m); return m; }, lam = (c) => Lit.track(new THREE.MeshLambertMaterial({ color: c }), 'color'), bb = World.boxes.find((b) => b.x0 < 5.6 && b.x1 > 5.6 && b.z0 < 0.2 && b.z1 > 0.2 && b.y0 < 0.5 && b.y1 > 1 && b.y1 < 2.5), top = bb ? bb.y1 : 1.7; f.top = top; // (the bench's own top: groundAt finds the loft over it)
    // the module on the bench, its LED, and the cables: "wired into everything he has left"
    f.mod = add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.09), lam('#3a3f48'))); f.mod.position.set(5.6, top + 0.03, 0.72); f.led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), new THREE.MeshBasicMaterial({ color: '#58bfff' })); f.led.position.set(0.05, 0.03, 0); f.mod.add(f.led);
    f.modL = new V3(5.52, top + 0.07, 0.8); f.modR = new V3(5.68, top + 0.07, 0.8);
    for (const [x, z, y] of [[4.2, -0.35, 0], [4.9, -0.4, 0], [6.3, -0.4, 0], [7.4, -0.35, 0], [6.0, 0.98, -top + 0.02]]) { const a = new V3(5.6, top + 0.03, 0.72), b = new V3(x, top + 0.02 + y, z), m = a.clone().lerp(b, 0.5).add(new V3(0, y ? -0.15 : 0.08, 0)), tube = add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 12, 0.006, 4), lam('#141418'))); }
    // the bench's clock (the storyboard's "They both look at the clock. 20:41."): amber digits, drawn when the minute changes
    const cc = document.createElement('canvas'); cc.width = 128; cc.height = 48; f.clk = { cc, tex: new THREE.CanvasTexture(cc), txt: '' }; f.clkAt = new V3(7.55, top + 0.18, 0.62);
    const body = add(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.08), lam('#121214'))); body.position.set(7.55, top + 0.18, 0.58); const face = add(new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.124), new THREE.MeshBasicMaterial({ map: f.clk.tex }))); face.position.set(7.55, top + 0.18, 0.622); face.rotation.y = -0.25; body.rotation.y = -0.25;
    this.clkDraw(S);
    // her crate, the blade on her knees
    { const c = add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.5), lam('#2c2620'))); c.position.set(2.4, 0.25, 3.0); }
    f.blade = add(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.022, 0.005), new THREE.MeshLambertMaterial({ color: '#c8ccd2', emissive: '#262a30' }))); f.blade.visible = false;
    // the news wall on the shop's back wall (the garage's), dark until the alert
    const nc = document.createElement('canvas'); nc.width = 512; nc.height = 288; f.nw = { nc, tex: new THREE.CanvasTexture(nc) }; const news = add(new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.24), new THREE.MeshBasicMaterial({ map: f.nw.tex }))); news.position.set(0, 2.5, -9.78); this.alertDraw(S, false);
    // lights low: the bench lamp, the module's blue, the wall's glow
    this.practical(S, 5.6, 2.2, 1.4, 4.5, '#ffa858'); this.practical(S, 0, 2.4, -9.2, 4, '#5a6a80');
  },
  clkDraw(S) { const f = S.f, c = Campaign.clock % 86400, t = String(Math.floor(c / 3600)).padStart(2, '0') + ':' + String(Math.floor(c % 3600 / 60)).padStart(2, '0'); if (t === f.clk.txt) return; f.clk.txt = t; const g = f.clk.cc.getContext('2d'); g.fillStyle = '#060504'; g.fillRect(0, 0, 128, 48); g.fillStyle = '#ff9a3a'; g.font = '700 36px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 64, 26); f.clk.tex.needsUpdate = true; },
  alertDraw(S, on) {
    const N = S.f.nw, g = N.nc.getContext('2d'); g.fillStyle = '#05070a'; g.fillRect(0, 0, 512, 288); if (!on) { g.fillStyle = '#0c1118'; g.fillRect(0, 0, 512, 288); g.fillStyle = '#2a3440'; g.font = '600 16px Rajdhani, sans-serif'; g.fillText('NO SIGNAL', 210, 150); N.tex.needsUpdate = true; return; }
    this.plantShot(g, 300, 44, 212, 244, on === 'cut'); // (the feed's live shot of the plant, the emblem over it until the cut: HQ, 2026-10-29)
    g.fillStyle = '#c4202c'; g.fillRect(0, 0, 512, 44); g.fillStyle = '#f2f1ec'; g.font = '700 22px Rajdhani, sans-serif'; g.fillText('CITY-WIDE ALERT', 14, 30); g.fillStyle = '#ff5a5a'; g.font = '700 13px Rajdhani, sans-serif'; g.fillText('● LIVE · THE HEART', 392, 28);
    g.fillStyle = '#e7e2d6'; g.font = '700 19px Rajdhani, sans-serif'; ['TOMBAUGH IS UNDER', 'HEALTH QUARANTINE.', 'A NEURAL INFECTION', 'IS SPREADING.', 'ALL DEPARTURES', 'SUSPENDED.'].forEach((l, i) => g.fillText(l, 14, 80 + i * 27 + (i >> 1) * 8));
    g.fillStyle = '#ff5a5a'; g.font = '600 13px Rajdhani, sans-serif'; g.fillText('REPORT SYMPTOMS TO YOUR LOCAL SHELTER.', 14, 270); N.tex.needsUpdate = true;
  },
  // the feed's shot of the plant (the canon's: a black radiator sphere, braces, the white-hot band between them, never the hole) and over it the town's
  // emblem, the lensed black hole on its faint beam; cut, the bare plant is left in the frame
  plantShot(g, x, y, w, h, cut) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#04060a'; g.fillRect(x, y, w, h); const cx = x + w / 2, cy = y + h * 0.72, r = w * 0.3;
    const glow = g.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.9); glow.addColorStop(0, 'rgba(255,170,90,0.35)'); glow.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = glow; g.fillRect(x, y, w, h);
    g.fillStyle = '#07080a'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#fff2d8'; g.lineWidth = 2.2; g.shadowColor = '#ffb060'; g.shadowBlur = 8; g.beginPath(); g.ellipse(cx, cy, r * 1.02, r * 0.16, 0, 0, Math.PI * 2); g.stroke(); g.shadowBlur = 0;
    g.strokeStyle = '#1b1c20'; g.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(cx + i * r * 0.27, cy - Math.sqrt(Math.max(0, 1 - (i * 0.27) ** 2)) * r); g.lineTo(cx + i * r * 0.27, cy + Math.sqrt(Math.max(0, 1 - (i * 0.27) ** 2)) * r); g.stroke(); }
    if (!cut) { const ey = y + h * 0.3, er = w * 0.17, beam = g.createLinearGradient(0, cy - r, 0, ey); beam.addColorStop(0, 'rgba(255,200,140,0.18)'); beam.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = beam; g.fillRect(cx - er * 0.5, ey, er, cy - r - ey);
      g.fillStyle = '#000'; g.beginPath(); g.arc(cx, ey, er * 0.42, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#ffd9a8'; g.shadowColor = '#ff9a4a'; g.shadowBlur = 10; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, ey, er * 1.25, er * 0.22, -0.12, 0, Math.PI * 2); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(cx, ey, er * 0.55, 0, Math.PI * 2); g.stroke(); g.shadowBlur = 0; }
    g.restore();
  },
  clockTalk(S, part) {
    const f = S.f, P = [[
      { who: 'CLYDE', text: 'Club. Midnight seventeen. The market this morning, six seventeen; it was on the news.' }, { who: 'CLYDE', text: 'The square, twelve seventeen. Tonight, eighteen seventeen.' },
      { who: 'VEE', text: 'Every six hours.' }, { who: 'CLYDE', text: 'Seventeen past. It\'s a scheduled job. Somebody wrote a cron line and walked away.' }, { who: 'VEE', text: 'So the next one is—' }], [
      { who: 'CLYDE', text: 'Midnight seventeen.' }, { who: 'VEE', text: 'Three and a half hours.' }, { who: 'CLYDE', text: 'I can\'t see anything with this on the bench. It needs a host.' }, { who: 'VEE', text: 'No.' },
      { who: 'CLYDE', text: 'It\'s the only receiver we\'ve got that can—' }, { who: 'VEE', text: 'It\'s military. It\'s not built for you, it\'s not signed for you, you don\'t know what\'s on it—' }, { who: 'CLYDE', text: 'I\'ll sandbox it.' },
      { who: 'VEE', text: 'You\'ll sandbox a box you pulled out of a dead man\'s neck.' }, { who: 'CLYDE', text: 'If it comes through that door at midnight, I want to be able to stop it. I couldn\'t stop Hal.' },
      { who: 'VEE', text: 'If your eyes change colour, I\'m hitting you with the pipe.' }, { who: 'CLYDE', text: 'Deal.' }], [
      { who: 'CLYDE', text: 'There it is. Not a virus. An update. Our broadcast band, two kilohertz off.' }, { who: 'VEE', text: 'So someone\'s hijacking people.' }, { who: 'CLYDE', text: 'That\'s what I thought. It\'s signed.' },
      { who: 'VEE', text: 'Signed by who?' }, { who: 'CLYDE', text: 'Pluto Regional. The maker\'s own certificate.' }, { who: 'VEE', text: 'Then it\'s forged.' }, { who: 'CLYDE', text: 'It\'s valid. The chain checks out to the root.' },
      { who: 'VEE', text: 'The maker\'s on Earth.' }, { who: 'CLYDE', text: 'Earth\'s five light-hours away. You can\'t ask Earth "is this key still good?" and wait half a day for an answer.' },
      { who: 'CLYDE', text: 'So the maker keeps a key here. At the depot. In a box that melts if you look at it funny.' }, { who: 'VEE', text: 'And the expensive implants?' },
      { who: 'CLYDE', text: 'Check revocation. Want a second signature from the planet registry. Ours can\'t afford the check. Ours trust Regional.' }, { who: 'VEE', text: 'So whoever has that key—' },
      { who: 'CLYDE', text: 'Is the maker. As far as every cheap implant in town can tell.' }, { who: 'VEE', text: 'Every implant we ever sold.' }, { who: 'CLYDE', text: 'Every implant we ever sold.' },
      { who: 'CLYDE', text: 'Hal\'s coils.' }, { who: 'VEE', text: 'What about them?' }, { who: 'CLYDE', text: 'Somebody did this once. Almost six thousand years ago. A worm in a uranium plant: it spun the centrifuges wrong, a little at a time, for a year.' },
      { who: 'CLYDE', text: 'Everyone blamed the engineers.' }, { who: 'VEE', text: 'The thing over your bench.' }, { who: 'CLYDE', text: 'The thing over my bench.' }], [
      { who: 'VEE', text: 'Departures suspended.' }, { who: 'CLYDE', text: 'I\'m filing a report. Planet AI, security priority.' },
      { who: 'PLANET AI', text: 'REPORT REVIEWED. NO ANOMALY DETECTED IN SIGNED FIRMWARE. THANK YOU FOR KEEPING TOMBAUGH SAFE.' }, { who: 'VEE', text: 'How much trouble are we in?' }, { who: 'CLYDE', text: 'I don\'t know.' }]][part]; // (the storyboard's lines; three split at a sentence for the box)
    f.ph = ['talk', 'talk1', 'talk2', 'talk3'][part]; this.send({ a: 'ph', ph: f.ph });
    Dialogue.talk(P, { key: 'd2-clock-' + part, onDone: () => { if (part === 0) this.clockPh(S, 'look'); else if (part === 1) this.clockPh(S, 'plug'); else if (part === 2) this.clockPh(S, 'alert'); else this.clockPh(S, 'out'); } });
  },
  clockPh(S, ph) { const f = S.f; if (f.ph === ph) return; f.ph = ph; f.phT = f.T; if (!Net.guest_) this.send({ a: 'ph', ph }); if (ph === 'alert') this.alertDraw(S, 'on'); if (ph === 'out') ProUI.fade(1); if (ph === 'jump') ProUI.fade(1); },
  clockTick(S, dt) {
    const f = S.f; this.clkDraw(S); if (f.led) f.led.material.color.set(Math.sin((f.T || Time.real) * 6) > 0 ? '#58bfff' : '#1a2a3a'); this.barOffer(S); this.projection(S, dt); if (!f.held) return; f.T += dt; const C = f.C, V = f.V, t = f.T - (f.phT || 0); f.shake = Math.max(0, (f.shake || 0) - dt * 2);
    FX.keyLight(4.4, 2.6, 2.4, 0.95, '#ffb878'); // (the bench lamp between them, high: the ink figures' edges are what reads)
    // the blade across her knees, her right hand wiping it from the guard out
    if (V.J && V.J.cF) { const lap = V.J.neck.clone().addScaledVector(V.J.cF, 0.34).add(new V3(0, -0.5, 0)), d = V.J.cRt, w = 0.5 + 0.5 * Math.sin(f.T * 1.3); f.bl = { hilt: lap.clone().addScaledVector(d, -0.3), wipe: lap.clone().addScaledVector(d, -0.1 + 0.42 * w) }; f.blade.visible = true; f.blade.position.copy(lap).addScaledVector(d, 0.06); f.blade.rotation.set(0, Math.atan2(-d.z, d.x), 0); }
    // the module: on the bench, then in his hand to his ear, then there
    if ((f.ph === 'plug' || f.ph === 'traffic' || f.plugged) && C.J) { const k = Ease.inOutSine(clamp01(f.prog / 0.8)); if (k > 0.05 || f.plugged) { f.mod.position.copy(f.plugged ? f.ear(C) : C.J.haR.clone().lerp(f.ear(C), k * k)); f.mod.rotation.y = C.yaw; } }
    if (f.ph === 'in') { const P = Player; P.x = 4.4; P.z = 6.5; P.vx = P.vz = 0; shot(new V3(0.9, 2.2, 7.0), new V3(4.3, 1.1, 1.4), 1.0, -4); if (t > 2.6 && Game.state === 'play') Game.state = 'cutscene'; if (t > 2.8 && !f.said && !Net.guest_) { f.said = true; this.clockTalk(S, 0); } return; } // (the opening shot in play, the player held out of it: the chapter card draws only in play)
    if (f.ph === 'talk' || f.ph === 'talk3') shot(new V3(9.3, 1.7, 2.3 + Math.sin(f.T * 0.12) * 0.15), new V3(4.6, 1.35, 1.9), 1.2, -8);
    if (f.ph === 'talk1') shot(new V3(6.5, 1.75, 1.6), new V3(2.4, 1.0, 3.0), 1.2, -10);
    if (f.ph === 'talk2') shot(new V3(7.6, 1.6, 2.9), new V3(4.6, 1.3, 1.6), 1.2, -8);
    if (f.ph === 'look') { if (t < 0.05) cutTo(f.clkAt.clone().add(new V3(-0.1, 0.12, 1.25)), f.clkAt); shot(f.clkAt.clone().add(new V3(-0.1, 0.12, 1.25)), f.clkAt, 2.4, -16); if (!Net.guest_) { if (t < 1.1) Campaign.clock = DAY2.CLOCK + 50; else if (!f.turned) { f.turned = true; Campaign.clock = DAY2.CLOCK + 60; Campaign.sync(true); } } if (t > 3.0 && !Net.guest_) this.clockTalk(S, 1); return; } // (20:40 on the clock while they look, then 20:41: the talk's own time doesn't run it past)
    if (f.ph === 'plug') { this.plugTick(S, dt); return; }
    if (f.ph === 'traffic') { this.trafficTick(S, dt); this.plugCam(S, dt); if (t > 3.2 && !Net.guest_) this.clockPh(S, 'jump'); return; }
    if (f.tl && f.ph !== 'traffic') this.trafficTick(S, dt);
    if (f.ph === 'wait' || f.ph === 'crack') { this.waitTick(S, dt); return; }
    if (f.ph === 'jump') { if (t > 0.6 && !f.jumped) { f.jumped = true; if (!Net.guest_) { Campaign.clock = Math.max(Campaign.clock, DAY2.MODULE); Campaign.sync(true); } f.tl = null; setTimeout(() => ProUI.fade(0), 150); } if (t > 2.4 && !Net.guest_ && !f.said2) { f.said2 = true; this.clockTalk(S, 2); } if (t < 0.6) cutTo(f.clkAt.clone().add(new V3(-0.1, 0.12, 1.0)), f.clkAt); shot(f.clkAt.clone().add(new V3(-0.1, 0.12, 1.0)), f.clkAt, 3, -16); return; } // (the card is the bench's clock, out of black: 21:30; the HUD's banner waits for play)
    if (f.ph === 'alert') { if (t > 2.0 && !f.cut) { f.cut = true; this.alertDraw(S, 'cut'); if (typeof Heart !== 'undefined' && Heart.emblem) Heart.emblem(false); } const I = new V3(0.645, 2.41, -9.78); if (t < 3.6) shot(I.clone().add(new V3(-0.25, 0.04, 1.65)), I, t < 0.3 ? 0.8 : 1.4, -6); else shot(new V3(1.8, 2.1, -5.4), new V3(0, 2.5, -9.78), 1.2, -8); if (t > 4.8 && !Net.guest_ && !f.said3) { f.said3 = true; this.clockTalk(S, 3); } return; } // (a watched moment, HQ's gate: in on the feed's live shot until it fills a third of the frame, the emblem cut at 2.0 s, a beat on the bare plant, back out to the wall)
    if (f.ph === 'out') { if (t > 0.7 && !f.placed) this.clockEnd(S); }
  },
  // ── [Day 3 · 00:12-00:17] the wait: "They've barricaded the door and they're both awake, watching the clock. 00:12. 00:14. Outside, a
  // whine of rotors." Held, the morning's way: a shelf across the door, the two of them by the bench's clock; the rotors rising; "Those are
  // ours."; 00:17 and the roof comes off (the cut to the roof, js/roof.js) ──
  // the free house's door: offered from the free phase itself (a 21:45 save starts there, never held: HQ, 2026-10-29, the barricade unreachable)
  // the module's sparring projection (HQ, 2026-10-30, CS-032: the plug-in gives charge level 2, the launch and the follow-up, and nothing is
  // fought till 00:17): in the house's middle, once the traffic's in and the house is theirs, a figure the module throws up in its own cold
  // light, never striking: a level-2 charge, launch it, follow it up in the air. Optional, one; gone when it's beaten or the door's barricaded
  projection(S, dt) {
    const f = S.f, e = f.proj; if (e && e.alive) { e.cooldown = Math.max(e.cooldown, 5); FX.keyLight(e.x, (e.y || 0) + 2.6, e.z + 0.8, 0.7, '#7adae6'); if (f.ph !== 'free') { e.alive = false; e.dispose && e.dispose(); } return; }
    if (Net.guest_ || f.projDone || f.ph !== 'free' || !f.plugged || !(Unlocks.has('charge2') && Unlocks.has('launch'))) return;
    if (f.proj) { f.projDone = true; return; } // (beaten: once)
    const q = f.proj = Enemies.spawn('ronin', 2.5, 9, { spawn: 'fade', simple: true, cfg: { rim: '#7adae6', weapon: 'none' } }); if (!q) return; q.cooldown = 5; if (q.fig && q.fig.eye) q.fig.eye.material.color.set('#bff4ff'); // (the module's cold light, no blade: a shape to hit, not a fighter)
    Dialogue.aside([{ who: 'IMPLANT', text: 'MODULE · SPARRING PROJECTION · CHARGE 2 · LAUNCH · FOLLOW UP' }], {}, true); // (written: the module's own HUD line)
  },
  barOffer(S) { const f = S.f; if (f.ph === 'free' && !f.barOffer) { f.barOffer = true; Dialogue.offer({ id: 'barricade', local: true, label: 'BARRICADE THE DOOR', near: () => S.f.ph === 'free' && Math.hypot(Player.x - 1.5, Player.z - 22.6) < 3, enter: () => { if (Net.guest_) this.send({ a: 'barr' }); else this.waitBegin(S); } }); } }, // (written)
  waitBegin(S) {
    const f = S.f; if (f.ph === 'wait') return; f.T = f.T || 0; f.ph = 'wait'; f.phT = f.T; f.held = true; Dialogue.drop('barricade'); if (!Net.guest_) { Campaign.clock = Math.max(Campaign.clock, DAY2.WAIT); Campaign.sync(true); this.send({ a: 'ph', ph: 'wait' }); } // (a 21:45 load starts the free house unheld, its clock never started)
    Game.state = 'cutscene'; Player.visible = false; if (Partner.fig) Partner.fig.setVisible(false); if (S.mate) S.mate.fig.setVisible(false);
    const add = (m) => { R.scene.add(m); S.mesh.push(m); return m; }, sh = add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.0, 0.45), Lit.track(new THREE.MeshLambertMaterial({ color: '#2a2622' }), 'color'))); sh.position.set(1.5, 1.0, 23.6); sh.rotation.z = 0.04; // (the shelf across the door)
    const C = f.C = new Kid('clyde', 'adult', { x: 6.6, y: 0, z: 1.3, yaw: Math.PI + 0.5, world: true }), V = f.V = new Kid('vee', 'adult', { x: 2.4, y: 0, z: 3.0, yaw: Math.PI - 0.6, world: true }); S.kids.push(C, V);
    V.act = (e, out) => { KP.sit(e, out); out.hy = -e.build.hipH + 0.53; out.fRz = out.fLz = 0.2; out.lean = 0.2; out.rL = out.rR = 0.24; out.aL = -0.3; out.aR = 0.3; out.yL = out.yR = -0.5; Club.lookAt(e, out, f.rot ? new V3(1.5, 6, 30) : f.clkAt, 0.8); }; // (awake, on the crate, watching the clock; then the sound outside)
    C.act = (e, out) => { out.lean = 0.1; out.rL = 0.22; out.aL = -0.4; out.yL = -0.45; Club.lookAt(e, out, f.rot ? new V3(1.5, 6, 30) : f.clkAt, 0.8); };
    cutTo(new V3(0.6, 2.2, 7.2), new V3(4.6, 1.2, 1.2));
  },
  waitTick(S, dt) {
    const f = S.f, t = f.T - (f.phT || 0); FX.keyLight(4.4, 2.6, 2.4, 0.8, '#ffb878');
    if (!Net.guest_) { if (t > 2.4 && Campaign.clock < DAY2.WAIT + 120) { Campaign.clock = DAY2.WAIT + 120; Campaign.sync(true); } } // (00:14)
    if (t < 2.2) shot(new V3(0.6, 2.2, 7.2), new V3(4.6, 1.2, 1.2), 1.0, -4); else if (t < 4.6) shot(f.clkAt.clone().add(new V3(-0.1, 0.12, 1.2)), f.clkAt, 2.4, -16); else shot(new V3(3.4, 1.5, 5.6), new V3(3.6, 1.3, 1.8), 1.2, -10);
    if (t > 3.4 && !f.rot) { f.rot = true; this.rotors(); }
    if (t > 5.2 && !f.waitSaid && !Net.guest_) { f.waitSaid = true; Dialogue.talk([{ who: 'VEE', text: 'Those are ours.' }, { who: 'CLYDE', text: 'What?' }, { who: 'VEE', text: 'The drones. That\'s our motor whine, I rewound those coils myself. That\'s Noor\'s pair.' }], { key: 'd3-wait', onDone: () => { this.send({ a: 'ph', ph: 'crack' }); this.crack(S); } }); }
    if (f.ph === 'crack') { if (t > 0.35 && !f.gone && !Net.guest_) { f.gone = true; Campaign.start({ v: 1, place: 'roof', stage: 5, clock: DAY2.ROOF, explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath }); } }
  },
  // 00:17: "The roof comes off": the crack, the light, the cut
  crack(S) { const f = S.f; f.ph = 'crack'; f.phT = f.T; if (!Net.guest_) { Campaign.clock = DAY2.ROOF; Campaign.sync(true); } Cam.addTrauma(0.6); Sound.say('collapse'); FX.screenFlash && FX.screenFlash(0.9, '#fff4e0'); },
  // the rotors outside: four motors' whine, rising (its own sound, trimmed under the room: HQ, 2026-10-29)
  rotors() {
    const K = Sound._kit; if (!K || !K.ok || !K.ctx || typeof K.tone !== 'function') return; const t = K.now();
    for (let i = 0; i < 4; i++) { const B = K.bus2(-0.5 + i * 0.33, { drive: 0, space: 0.5, world: true }), f0 = 196 + i * 9; K.tone({ type: 'sawtooth', f: f0, f2: f0 * 1.18, t: t + i * 0.3, a: 2.6, d: 5.5, fEnd: 4, gain: 0.0045, dest: B }); K.tone({ type: 'triangle', f: f0 * 2.01, f2: f0 * 2.4, t: t + i * 0.3, a: 2.8, d: 5.5, fEnd: 4, gain: 0.003, dest: B }); }
  },
  // the plug-in: Clyde's hand takes the module to the lead behind his ear, held (yours as Clyde; as Vee, you hold her watching his eyes;
  // in co-op both of you, each your own); at the end a shudder, and the traffic fills his HUD
  plugTick(S, dt) {
    const f = S.f, C = f.C, mine = Dialogue.held(), both = Net.connected ? mine && f.otherHold : mine;
    if (Net.guest_) { if (mine !== f.sentHold) { f.sentHold = mine; this.send({ a: 'ch', on: mine ? 1 : 0 }); } }
    else { f.prog = clamp01(f.prog + (both ? dt / 2.6 : -dt / 10)); if (Net.connected && (f.syncT = (f.syncT || 0) - dt) <= 0) { f.syncT = 0.1; this.send({ a: 'cp', p: +f.prog.toFixed(3) }); } }
    this.plugCam(S, dt);
    const clyde = Player.hero === 'clyde', rows = [`LEAD ··········· ${f.prog >= 0.8 ? 'BEHIND THE EAR' : '░'.repeat(Math.round(f.prog / 0.8 * 10))}`, 'SOURCE ········· HAL\'S MODULE', `SANDBOX ········ ${f.prog >= 1 ? 'ON' : '…'}`];
    Dialogue.act = { rows, prog: f.prog, label: `${Net.connected ? 'BOTH OF YOU · ' : ''}${clyde ? 'PLUG IN' : 'WATCH HIS EYES'}`, done: 'IN', col: IMP[clyde ? 'clyde' : 'vee'].main };
    if (f.prog >= 1 && !Net.guest_) { f.plugged = true; this.send({ a: 'plugged' }); this.plugged(S); }
  },
  // he turns from the bench to her for it ("Deal."); as Vee the camera finds his face, his eyes the beat (the canon's tell is an implant's eyes going blue: HQ's gate); as Clyde it stays behind his shoulder, on what he sees
  plugCam(S, dt) {
    const f = S.f, C = f.C, V = f.V; if (!C.J) return; C.face(V.x, V.z, dt, 2.5); const fw = new V3(Math.sin(C.yaw), 0, Math.cos(C.yaw)), rt = new V3(-fw.z, 0, fw.x), hd = C.J.head.clone();
    if (Player.hero === 'clyde') shot(hd.clone().addScaledVector(fw, -0.95).addScaledVector(rt, 0.55).add(new V3(0, 0.08, 0)), hd.clone().addScaledVector(fw, 1.2), 1.6, -14);
    else { shot(hd.clone().addScaledVector(fw, 1.15).addScaledVector(rt, 0.5).add(new V3(0, -0.04, 0)), hd, 1.6, -16); FX.keyLight(hd.x + fw.x * 0.7, hd.y + 0.1, hd.z + fw.z * 0.7, 0.9, '#cfe4ff'); }
  },
  plugged(S) { const f = S.f; if (f.ph === 'traffic') return; f.plugged = true; Dialogue.act = null; f.shake = 1; Sound.say('pickup'); Cam.addTrauma(0.12); f.ph = 'traffic'; f.phT = f.T; this.trafficOn(S); },
  // his HUD fills with traffic (the module's band; raw frames, nothing read yet: 21:30 reads it)
  trafficOn(S) { const f = S.f; if (f.tl) return; f.tl = []; f.tT = 0; f.tA = 0.85; },
  trafficDraw() { const f = this.scene && this.scene.f; if (!f || !f.tl || !f.tl.length || typeof hctx === 'undefined' || !hctx) return; const ctx = hctx, W = hudCanvas.width, H = hudCanvas.height, s = U * Settings.get('hudScale'), lh = 15 * s, n = Math.min(f.tl.length, Math.floor(H * 0.56 / lh));
    ctx.save(); ctx.globalAlpha = f.tA; ctx.font = `600 ${11 * s}px ui-monospace, Menlo, monospace`; ctx.fillStyle = '#7adae6'; ctx.shadowColor = '#2a9fb0'; ctx.shadowBlur = 6 * s; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; const L = f.tl.slice(-n); for (let i = 0; i < L.length; i++) ctx.fillText(L[i], W * 0.6, H * 0.14 + i * lh); ctx.restore(); },
  trafficTick(S, dt) { const f = S.f; if (!f.tl) return; f.tT -= dt; while (f.tT <= 0) { f.tT += 0.035; const hx = () => Math.floor(crand(0, 256)).toString(16).padStart(2, '0'); f.tl.push(cchance(0.12) ? `RX  CH 7 · +2.0 kHz · SEQ ${Math.floor(crand(1000, 9999))} · ${cpick(['FRAME', 'BURST', 'SYNC'])}` : `${hx()}${hx()}  ${Array.from({ length: 12 }, hx).join(' ')}`); if (f.tl.length > 40) f.tl.shift(); } },
  // out: the two of them by the bench, the house theirs to hold till midnight; the clock on past the scene (its checkpoint)
  clockEnd(S) {
    const f = S.f; f.placed = true; Dialogue.act = null; const P = Player, vee = P.hero === 'vee'; f.tl = null;
    P.x = vee ? 3.4 : 5.6; P.z = vee ? 3.4 : 2.0; P.y = 0; P.vx = P.vz = P.vy = 0; P.yaw = Math.PI; P.onGround = true; Player.visible = true; if (Partner.fig && Net.connected) Partner.fig.setVisible(true);
    for (const k of [f.C, f.V]) { k.dispose(); S.kids = S.kids.filter((q) => q !== k); } f.blade.visible = false; f.mod.position.set(5.6, f.top + 0.03, 0.72); f.mod.visible = false; // (the module's in his head now)
    Cam.yaw = 0; Cam.cine = null; cutTo(new V3(P.x, P.y + 2.6, P.z + 4.2), new V3(P.x, P.y + 1.3, P.z)); Game.state = 'play'; f.held = false; f.ph = 'free'; this.mate(S);
    if (!Net.guest_) { Campaign.clock = Math.max(Campaign.clock, DAY2.PLUGGED); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); }
    setTimeout(() => ProUI.fade(0), 200); setTimeout(() => ProUI.show(false), 900);
  },
  // ── [Day 2 · 09:30] The garage: "Shelves of repaired things, and a ticket jar labelled "OFF THIS ROCK", half full. Above Clyde's bench, a
  // framed print ... "W32.STUXNET, 2010" ... Customers come and go all morning." One at a time through the door to the counter; HOLD F to serve;
  // each a talk, the job held in the middle (the lens's log), the rest of the talk, and out. Old Tobias (the storyboard's: Clyde's lead behind
  // his ear, his little console, the log ending SIGNED · PLUTO REGIONAL · VALID CHAIN, read as fine: the irony before 21:30), Hal (the servo;
  // his cash in the jar), Noor (written: her drones' coils, Vee's own rewind, the motor whine Chapter 3 hears). The news wall: the market at 06:17
  FOLK: {
    get man() { return Day2.MAN; },
    tobias: { name: 'OLD TOBIAS', build: 'caster', rim: '#cfc6b4', old: true, lead: true, job: 'PLUG IN', hero: 'clyde', key: 'd2-tobias',
      before: [['OLD TOBIAS', 'Lost an hour yesterday. Just gone. Sat down at four, stood up at five.'], ['CLYDE', 'Headache after?'], ['OLD TOBIAS', 'Like a nail.']],
      rows: ['LEAD ··········· BEHIND THE EAR', 'UPDATE ········· TUESDAY', 'FIRMWARE ······· 9.4.2', 'SIGNED ········· PLUTO REGIONAL', 'CHAIN ·········· VALID'],
      after: [['CLYDE', 'You took an update Tuesday.'], ['OLD TOBIAS', 'Did I?'], ['CLYDE', 'Firmware 9.4.2. Signed. Valid chain. Everything\'s fine.'], ['VEE', 'So why are you frowning?'], ['CLYDE', 'Because everything\'s fine.']] },
    hal: { name: 'HAL', build: 'brute', rim: '#a8b8cc', hunch: 0, job: 'SWAP THE SERVO', hero: 'vee', key: 'd2-hal', cash: true,
      before: [['HAL', 'It\'s slipping again.'], ['VEE', 'It\'s slipping because you punch walls with it.'], ['HAL', 'One wall.'], ['VEE', 'Three walls, Hal.']],
      rows: ['SERVO ·········· WRIST · R', 'OLD ············ OUT', 'NEW ············ SEATED', 'TORQUE ········· 100%'],
      after: [['HAL', 'Double shifts at the Heart all week. Third crane down at the gate this month.'], ['HAL', 'Two coils cut wrong last Tuesday.'], ['VEE', 'Who cut them?'], ['HAL', 'Locals. That\'s what the report says.'], ['HAL', '"Persistent inability of local crews to do one job."'], ['HAL', 'They\'re shipping a crew in from Mars.'],
        ['CLYDE', 'Did you cut them?'], ['HAL', 'Eleven years on that ring. I\'ve never once cut a coil wrong.'], ['HAL', 'I don\'t remember Tuesday, though.'], ['CLYDE', 'Did you lose any time? Yesterday, last night?'], ['HAL', 'I work nights at a black-hole plant, Clyde. I lose time every day.']] },
    noor: { name: 'NOOR', build: 'dancer', rim: '#d6b0c4', hunch: 0, job: 'REWIND THE COILS', hero: 'vee', key: 'd2-noor', drones: 2, // (written: Noor's visit, HQ's yes; Chapter 3's "That's Noor's pair" is its payoff)
      before: [['NOOR', 'Morning. Both of them are whining again.'], ['VEE', 'Put them on the bench. Let me hear.']],
      rows: ['DRONE · L ······ COIL REWOUND', 'DRONE · R ······ COIL REWOUND', 'MOTOR ·········· OUR WHINE'],
      after: [['NOOR', 'They sound different.'], ['VEE', 'They sound like ours. I rewound them myself. You\'ll hear us coming.'], ['NOOR', 'Deliveries on the upper ring till midnight. Wish me luck.'], ['CLYDE', 'Stay off the rooftops.']] },
  },
  // the man in the square (12:17): the storyboard's lines, Clyde's lead behind his ear, the session's log
  get MAN() { return { name: 'THE MAN', hero: 'clyde', lead: true, job: 'PLUG IN', key: 'd2-man',
    before: [['THE MAN', 'What\'s wrong with me? I don\'t know him.'], ['THE MAN', 'Why would I— I don\'t even know him.'], ['VEE', 'Hey. Look at me. You\'re okay.'], ['THE MAN', 'I was buying bread.'], ['CLYDE', 'What time?'], ['THE MAN', 'Just after twelve.'], ['CLYDE', 'Can I look behind your ear? We do implants. The garage on Fourth.']],
    rows: ['LEAD ··········· BEHIND THE EAR', 'SESSION ········ OPENED 12:17', 'SESSION ········ CLOSED 12:21', 'ORIGIN ········· REMOTE'],
    after: [['CLYDE', 'Session opened at 12:17. Closed at 12:21. Remote origin.'], ['VEE', 'Meaning?'], ['CLYDE', 'Meaning for four minutes, he wasn\'t the one driving.'], ['VEE', '12:17.'], ['CLYDE', 'What?'], ['VEE', 'It\'s 12:23.']] }; },
  garageEnter(S) {
    const f = S.f; f.queue = ['tobias', 'hal', 'noor']; f.folk = []; f.cur = null; f.nextT = 1.0; f.counter = new V3(6.5, 0, 2.2); // (HQ, 2026-10-29: in the bench lamps' light, off the follow camera's line past the player's back; in front of Clyde's bench, the jar and the print behind them, facing whoever serves)
    const add = (m) => { R.scene.add(m); S.mesh.push(m); return m; };
    // the news wall at 09:30, the market at 06:17 (20:40 pays it off: "The market this morning, six seventeen; it was on the news.")
    const nc = document.createElement('canvas'); nc.width = 512; nc.height = 288; const g = nc.getContext('2d'); g.fillStyle = '#05070a'; g.fillRect(0, 0, 512, 288); g.fillStyle = '#1b2430'; g.fillRect(0, 0, 512, 200); g.fillStyle = '#7f95a8'; for (let i = 0; i < 7; i++) g.fillRect(30 + i * 66, 90 + (i * 29 % 50), 40, 110 - (i * 29 % 50)); g.fillStyle = '#d78a2a'; g.fillRect(170, 150, 120, 40);
    g.fillStyle = '#c4202c'; g.fillRect(0, 200, 512, 30); g.fillStyle = '#f2f1ec'; g.font = '700 18px Rajdhani, sans-serif'; g.fillText('MARKET STALL OVERTURNED IN THE LOWER RING · 06:17', 12, 222); g.fillStyle = '#0c1016'; g.fillRect(0, 230, 512, 58); g.fillStyle = '#e7e2d6'; g.font = '700 22px Rajdhani, sans-serif'; g.fillText('TWO MEN HOSPITALISED.', 12, 266); g.fillStyle = '#ff5a5a'; g.font = '600 14px Rajdhani, sans-serif'; g.fillText('🔇 MUTED', 430, 22);
    const news = add(new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.24), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(nc) }))); news.position.set(0, 2.5, -9.78); this.practical(S, 0, 2.4, -9.2, 4.5, '#8fa6bd');
    this.garageThings(S);
    // Clyde's little console (his since he was six) and its lead: in his left hand, to an ear when it's plugged in
    f.con = add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.03), Lit.track(new THREE.MeshLambertMaterial({ color: '#2a2e36' }), 'color'))); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.07), new THREE.MeshBasicMaterial({ color: '#7adae6' })); scr.position.z = 0.016; f.con.add(scr);
    f.lead = add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 5), new THREE.MeshBasicMaterial({ color: '#c8d0d8' }))); f.lead.visible = false;
    if (!Net.guest_) Dialogue.aside([{ who: Player.hero === 'clyde' ? 'VEE' : 'CLYDE', text: 'Doors up. Here they come.' }]); // (written)
  },
  // the jar and the print as things (HQ's gate, 2026-10-28: "objects, not signage"): town.js's two store signs hidden while Day 2 is home
  // (restored on leaving); the jar is its glass cylinder on the bench with a lid, a hand-lettered label and its tickets half full; the print
  // a framed diagram on a post above Clyde's bench (the one at x -9), its caption small
  garageThings(S) {
    const f = S.f, add = (m) => { R.scene.add(m); S.mesh.push(m); return m; }, lam = (c) => Lit.track(new THREE.MeshLambertMaterial({ color: c }), 'color'); f.hid = f.hid || []; this.practical(S, 6.5, 2.3, 3.0, 5.5, '#ffb060'); // (Clyde's bench lamp: the counter they serve over)
    for (const n of Object.values(TownStructure.nodes || {})) if (n && n.b && n.mesh && /^sign/.test(n.mat)) { const cx = (n.b.x0 + n.b.x1) / 2, cy = (n.b.y0 + n.b.y1) / 2, cz = (n.b.z0 + n.b.z1) / 2; if ((Math.abs(cx - 8) < 0.6 && Math.abs(cy - 2.8) < 0.4 && Math.abs(cz) < 0.5) || (Math.abs(cx + 8) < 0.6 && Math.abs(cy - 4) < 0.4 && Math.abs(cz + 9.7) < 0.5)) for (const q of [n, ...(n.supports || []).map((q) => TownStructure.nodes[q] || q)]) if (q && q.mesh && !f.hid.includes(q)) { q.m0 = new THREE.Matrix4(); q.mesh.getMatrixAt(q.slot, q.m0); q.mesh.setMatrixAt(q.slot, new THREE.Matrix4().makeScale(0, 0, 0)); q.mesh.instanceMatrix.needsUpdate = true; f.hid.push(q); } }
    for (const n of Object.values(TownStructure.nodes || {})) if (n && n.b && n.mesh && n.mat === 'glass' && Math.abs((n.b.x0 + n.b.x1) / 2 - 8) < 0.3 && Math.abs((n.b.y0 + n.b.y1) / 2 - 2.1) < 0.3 && Math.abs((n.b.z0 + n.b.z1) / 2) < 0.3 && !f.hid.includes(n)) { n.m0 = new THREE.Matrix4(); n.mesh.getMatrixAt(n.slot, n.m0); n.mesh.setMatrixAt(n.slot, new THREE.Matrix4().makeScale(0, 0, 0)); n.mesh.instanceMatrix.needsUpdate = true; f.hid.push(n); } // (town.js's jar is opaque glass: ours, so the tickets show)
    const glass = add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.65, 18, 1, true), Lit.track(new THREE.MeshLambertMaterial({ color: '#a8d6de', transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide }), 'color'))); glass.position.set(8, 2.1, 0);
    // the jar: tickets in it (the column), a lid, the label on its front, hand-lettered
    f.cash = add(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 1, 14), lam('#c9b77e'))); f.cashH = 0.3; f.cash.position.set(8, 1.78 + f.cashH / 2, 0); f.cash.scale.y = f.cashH;
    const lid = add(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 16), lam('#6c5a44'))); lid.position.set(8, 2.45, 0);
    const lc = document.createElement('canvas'); lc.width = 256; lc.height = 128; { const g = lc.getContext('2d'); g.fillStyle = '#e8dfc8'; g.fillRect(6, 10, 244, 108); g.fillStyle = '#2a2420'; g.font = '700 40px "Permanent Marker", "Marker Felt", sans-serif'; g.textAlign = 'center'; g.save(); g.translate(128, 58); g.rotate(-0.04); g.fillText('OFF THIS', 0, 0); g.fillText('ROCK', 4, 42); g.restore(); }
    const label = add(new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), lam('#ffffff'))); label.material.map = new THREE.CanvasTexture(lc); label.position.set(8, 2.12, 0.262); f.jarAt = new V3(8, 2.1, 0);
    // the print: a frame, the diagram (a worm's path through a plant's controllers to its spinning drums), the caption small
    const pc = document.createElement('canvas'); pc.width = 384; pc.height = 288; { const g = pc.getContext('2d'); g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, 384, 288); g.strokeStyle = '#2a3a52'; g.lineWidth = 3; g.fillStyle = '#2a3a52';
      const box = (x, y, w, h, t) => { g.strokeRect(x, y, w, h); g.font = '600 13px monospace'; g.fillText(t, x + 6, y + 18); }; box(20, 30, 90, 46, 'USB'); box(150, 30, 90, 46, 'WIN'); box(280, 30, 84, 46, 'STEP7'); box(150, 120, 90, 46, 'PLC'); for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(60 + i * 66, 220, 20, 0, Math.PI * 2); g.stroke(); }
      g.beginPath(); g.moveTo(110, 53); g.lineTo(150, 53); g.moveTo(240, 53); g.lineTo(280, 53); g.moveTo(322, 76); g.lineTo(240, 143); g.moveTo(195, 166); g.lineTo(195, 190); for (let i = 0; i < 5; i++) { g.moveTo(195, 190); g.lineTo(60 + i * 66, 200); } g.stroke();
      g.fillStyle = '#5a5248'; g.font = '600 12px serif'; g.fillText('W32.STUXNET, 2010', 270, 278); }
    const frame = add(new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.02, 0.05), lam('#2a1e16'))); frame.position.set(-9, 2.95, -1.05); const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), lam('#ffffff')); pic.material.map = new THREE.CanvasTexture(pc); pic.position.z = 0.027; frame.add(pic);
    const post = add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.06), lam('#3a3430'))); post.position.set(-9, 2.1, -1.08);
  },
  // the jobs, done by their own hero with hands on the thing (HQ's gate: "whoever the player is"): where the worker stands, and where its hands go
  heroB(id) { return Player.hero === id ? Player : this.other(); },
  work(K) {
    const w = K.w, J = w.J; if (!J) return null; const fw = new V3(Math.sin(w.yaw), 0, Math.cos(w.yaw)), rt = new V3(-Math.cos(w.yaw), 0, Math.sin(w.yaw));
    if (K.id === 'tobias' || K.id === 'man') { const ear = J.head.clone().addScaledVector(J.cRt, 0.1).add(new V3(0, -0.02, 0)); return { spot: new V3(w.x, 0, w.z).addScaledVector(rt, 0.52).addScaledVector(fw, 0.22), at: ear, hands: [ear], con: true }; } // (Clyde at his right side, the lead behind the ear)
    if (K.id === 'hal') { const wr = J.haR.clone(); return { spot: new V3(w.x, 0, w.z).addScaledVector(fw, 0.75).addScaledVector(rt, 0.15), at: wr, hands: [wr.clone().addScaledVector(rt, 0.07), wr.clone().addScaledVector(rt, -0.07)] }; } // (Vee in front of him, both hands at his wrist)
    if (K.id === 'noor' && K.dr) { const d = K.dr[K.prog < 0.5 ? 0 : 1].position.clone(); return { spot: new V3(w.x, 0, w.z).addScaledVector(fw, 0.9), at: d, hands: [d.clone().addScaledVector(rt, 0.09), d.clone().addScaledVector(rt, -0.09)] }; } // (Vee at the drones, one then the other)
    return null;
  },
  // the worker's pose this frame (the hero's pose hook for a player, the figure's act for the solo other): hands on the thing, eyes on it
  workPose(e, p, dt) {
    const S = this.scene; if (!S || (S.id !== 'garage' && S.id !== 'walk')) { e.workK = 0; if (S && S.id === 'street') this.streetPose(S, e, p, dt); return; } const K = S.f.cur, D = K && this.FOLK[K.id], on = !!K && (K.ph === 'job' || (D.lead && K.ph === 'after')) && this.heroB(D.hero) === e, W = on && this.work(K);
    e.workK = clamp01((e.workK || 0) + (W ? dt * 3 : -dt * 3)); const k = e.workK; if (k <= 0) return; if (W) e.workW = W; const X = e.workW; if (!X) return;
    for (const T of X.hands) Club.handTo(e, p, T, k); Club.lookAt(e, p, X.at, k); p.lean += 0.08 * k;
    if (X.con && e.J) { const c = e.J.neck.clone().addScaledVector(e.J.cF, 0.32).addScaledVector(e.J.cRt, -0.12).add(new V3(0, -0.28, 0)); Club.handTo(e, p, c, k); } // (his other hand holds the console where he can read it)
  },
  // the job's worker each frame: to the thing, its hands on it (workPose), the camera on both when it's the other; the console's lead to an ear
  workTick(S, K, D, dt) {
    const f = S.f, C = this.clydeB(), w = K.w; if (f.con && C && C.J) { f.con.position.copy(C.J.haL).add(new V3(0, 0.04, 0)); f.con.lookAt(C.J.head); }
    // the worker to the thing: the solo other walks there and works; your own hero is placed there while you hold the job (each machine its own);
    // the camera frames both when it's the other who works
    const Wk = this.heroB(D.hero), X = (K.ph === 'job' || (D.lead && K.ph === 'after')) && this.work(K);
    S.f.mateBusy = !!(X && Wk && Wk === S.mate);
    if (X && Wk) { const dx = X.spot.x - Wk.x, dz = X.spot.z - Wk.z, d = Math.hypot(dx, dz);
      if (Wk === Player) { const k = Math.min(1, dt * 5); Player.x += dx * k; Player.z += dz * k; Player.vx = Player.vz = 0; Player.yaw = Math.atan2(X.at.x - Player.x, X.at.z - Player.z); }
      else if (Wk === S.mate) { if (d > 0.12) Wk.step(dt, dx / d * Math.min(2.4, d * 4), dz / d * Math.min(2.4, d * 4), 8); Wk.face(X.at.x, X.at.z, dt, 6); if (!Wk.act || !Wk.act.work) { const a = (e, out) => { this.workPose(e, out, 1 / 60); }; a.work = true; Wk.act = a; } }
      if (Wk !== Player) { const m = new V3((X.at.x + Wk.x) / 2, 1.35, (X.at.z + Wk.z) / 2), side = new V3(-(X.at.z - Wk.z), 0, X.at.x - Wk.x).normalize(); if ((Player.x - m.x) * side.x + (Player.z - m.z) * side.z > 0) side.negate(); shot(m.clone().addScaledVector(side, 2.6).add(new V3(0, 0.35, 0)), m, 1.6, -6); f.framed = true; } }
    else { if (f.framed) { f.framed = false; Cam.cine = null; } if (S.mate && S.mate.act && S.mate.act.work && S.mate.workK <= 0) S.mate.act = null; }
    // the lead: Clyde's console to Tobias's ear while it's plugged in
    if (D.lead && (K.ph === 'job' || K.ph === 'after') && C && C.J && w.J) { const a = f.con.position, b = w.J.head.clone().add(new V3(0.08, -0.02, 0)); placeBetween(f.lead, a, b); f.lead.scale.set(1, a.distanceTo(b), 1); f.lead.visible = true; } else f.lead.visible = false;
  },
  garage(S, dt) {
    const f = S.f; f.T = (f.T || 0) + dt; const C = this.clydeB(), K = f.cur;
    // the queue: the next one through the door when the counter's free (the host's: sent)
    for (const L of f.leaving || []) if (!L.gone) this.folkLeave(S, L, dt);
    if (!K && f.queue.length && (f.nextT -= dt) <= 0 && !Net.guest_) this.folkIn(S, f.queue[0]);
    if (!K) { if (!f.queue.length && !f.doneT && !Net.guest_) { f.doneT = f.T; this.send({ a: 'gdone' }); } if (f.doneT && f.T - f.doneT > 2.5 && !Net.guest_ && !f.toPriest) { f.toPriest = true; Campaign.clock = Math.max(Campaign.clock, DAY2.PRIEST); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); } return; } // (the morning's work done: on to 11:10)
    const w = K.w, D = this.FOLK[K.id]; w.update(dt);
    if (D.drones && K.dr) K.dr.forEach((d, i) => { const fw = [Math.sin(w.yaw), Math.cos(w.yaw)], rt = [-Math.cos(w.yaw), Math.sin(w.yaw)], down = K.ph === 'job' || K.ph === 'talk' && K.prog !== undefined, a = f.T * 1.6 + i * Math.PI, tx = down ? w.x + fw[0] * 0.6 + rt[0] * (i ? -0.32 : 0.32) : w.x + Math.cos(a) * 0.55, tz = down ? w.z + fw[1] * 0.6 + rt[1] * (i ? -0.32 : 0.32) : w.z + Math.sin(a) * 0.55, ty = down ? 1.3 : w.y + 2.15 + Math.sin(f.T * 5 + i) * 0.06; d.position.x += (tx - d.position.x) * Math.min(1, dt * 4); d.position.y += (ty - d.position.y) * Math.min(1, dt * 4); d.position.z += (tz - d.position.z) * Math.min(1, dt * 4); d.rotation.y = f.T * 0.6 + i; }); // (over her shoulders; down in front of her for the work)
    if (K.ph === 'in' || K.ph === 'out') { const goal = K.ph === 'in' ? f.counter : new V3(1.5, 0, 16), dx = goal.x - w.x, dz = goal.z - w.z, d = Math.hypot(dx, dz); w.step(dt, d > 0.25 ? dx / d * 1.9 : 0, d > 0.25 ? dz / d * 1.9 : 0, 4);
      if (d <= 0.25) { if (K.ph === 'in') { K.ph = 'wait'; w.face(f.counter.x, f.counter.z + 3, dt, 20); } else { w.fig.setVisible(false); if (K.dr) K.dr.forEach((d) => { d.visible = false; }); f.cur = null; f.nextT = 2; } } return; }
    { const P = Player; w.face(P.x, P.z, dt, 4); w.lookAt = new V3(P.x, P.y + 1.55, P.z); } // (to whoever's there)
    if (K.ph !== 'job') FX.keyLight(w.x - 0.3, 2.6, w.z - 1.6, 0.85, '#ffc890'); // (the bench lamps behind him: his edges lit, a named man's first moment reads; ink figures take the key, not the town's practicals)
    if (K.ph === 'wait' && !K.offered && !Net.guest_) { K.offered = true; const near = () => { const P = Player; return Math.hypot(P.x - w.x, P.z - w.z) < 4.6; }; // (across the counter)
      Dialogue.offer({ id: 'serve', label: `SERVE ${D.name}`, near, enter: () => this.folkTalk(S, 'before') }); }
    if (K.ph === 'job') this.folkJob(S, dt);
    this.workTick(S, K, D, dt);
  },
  folkIn(S, id) {
    const f = S.f; if (f.cur) return; f.queue = f.queue.filter((q) => q !== id); const D = this.FOLK[id], CA = Cast.actor(id), w = new Walker(CA ? CA.build : D.build, { x: 1.8, y: 0, z: 10.5, yaw: Math.PI, rim: D.rim, scale: CA ? CA.scale : 1 }); w.walk = w.run = 1.9; // (in from the door's shadow, briskly)
    if (CA) { w.fig.dispose(); w.fig = new CastFigure(BUILD[CA.build], { cast: id, castOpts: { drones: false }, rim: D.rim, eyes: '#e8e0d8', weapon: 'none', accessories: id === 'hal' ? ['servo'] : [] }); w.stancePose = A[CA.stance]; } // (the garage's regulars in their own cast bodies, CS-191: they had come in as the old ink figures)
    if (D.old) { w.walk = w.run = 0.8; w.anim.setProc((e, out) => { kidPose(e, out); out.lean += 0.3; out.hdP += 0.25; out.hy -= 0.05; out.rR += 0.04; out.rL += 0.04; return out; }, 0.001); } // (old: stooped and slower, an age on the walker as the prologue's bodies have)
    if (id === 'hal') w.act = (e, out) => { const K = this.scene && this.scene.f.cur; if (!K || K.w !== e || K.ph !== 'job') return false; out.rR = 0.42; out.aR = 0.35; out.yR = -0.12; }; // (his wrist held out for her)
    const K = f.cur = { id, w, ph: 'in' }; f.folk.push(K); if (D.drones) K.dr = [0, 1].map(() => { const d = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.46), Lit.track(new THREE.MeshLambertMaterial({ color: '#3a3e46' }), 'color')); d.add(body); for (const [x, z] of [[0.26, 0.26], [-0.26, 0.26], [0.26, -0.26], [-0.26, -0.26]]) { const g = glowSprite('#7adae6', 0.34, 0.75); g.position.set(x, 0.06, z); d.add(g); } d.position.set(w.x, 2.1, w.z); R.scene.add(d); S.mesh.push(d); return d; }); // (Noor's pair: bigger, their rotors glowing, to read from the play camera)
    if (Net.connected && !Net.guest_) this.send({ a: 'folk', id });
  },
  // the talk before the job, the job, the talk after (the host's talks: the dialogue core shares them; the job's hold is anyone's)
  folkTalk(S, part) {
    const f = S.f, K = f.cur; if (!K) return; const D = this.FOLK[K.id]; K.ph = part === 'before' ? 'talk' : 'after';
    Dialogue.talk(D[part].map(([who, text]) => ({ who, text })), { key: D.key + '-' + part, onDone: () => { if (part === 'before') { K.ph = 'job'; K.prog = 0; this.send({ a: 'job' }); } else this.folkOut(S); } });
  },
  folkJob(S, dt) {
    const f = S.f, K = f.cur, D = this.FOLK[K.id]; const mine = Dialogue.held(), any = mine || K.otherHold;
    if (Net.guest_) { if (mine !== K.sentHold) { K.sentHold = mine; this.send({ a: 'jh', on: mine ? 1 : 0 }); } }
    else { K.prog = clamp01(K.prog + (any ? dt / 2.6 : 0)); if (Net.connected && (K.syncT = (K.syncT || 0) - dt) <= 0) { K.syncT = 0.1; this.send({ a: 'jp', p: +K.prog.toFixed(3) }); } }
    const n = Math.min(D.rows.length, Math.ceil(K.prog * D.rows.length + 0.01)); Dialogue.act = { rows: D.rows.slice(0, Math.max(1, n)), prog: K.prog, label: D.job, done: 'DONE', col: IMP[Player.hero === 'clyde' ? 'clyde' : 'vee'].main };
    if (K.prog >= 1 && !K.jobDone) { K.jobDone = true; K.doneT = f.T; if (D.cash) { f.cashT = 0; cutTo(f.jarAt.clone().add(new V3(0.55, 0.32, 1.45)), f.jarAt.clone().add(new V3(0, -0.08, 0))); } } // (Hal pays in cash, counts it twice: into the jar, a short beat on it, cut straight to it)
    if (f.cashT !== undefined && f.cashT < 1.8) { f.cashT += dt; const u = clamp01(f.cashT / 1.2); f.cashH = 0.3 + 0.12 * Ease.inOutSine(u); f.cash.scale.y = f.cashH; f.cash.position.y = 1.78 + f.cashH / 2; shot(f.jarAt.clone().add(new V3(0.55, 0.32, 1.45)), f.jarAt.clone().add(new V3(0, -0.08, 0)), 30, -14); f.framed = true; Dialogue.act = null; }
    if (K.jobDone && f.T - K.doneT > (D.cash ? 1.9 : 0.6) && !Net.guest_ && K.ph === 'job') { Dialogue.act = null; this.folkTalk(S, 'after'); }
  },
  folkOut(S) { const f = S.f, K = f.cur; if (!K || K.ph === 'out') return; K.ph = 'out'; Dialogue.act = null; if (S.id === 'garage') { (f.leaving = f.leaving || []).push(K); f.cur = null; f.nextT = 0.6; } this.send({ a: 'fout' }); }, // (the next one in while this one walks out: the playthrough's #9, 13 s to each offer)
  folkLeave(S, L, dt) { const w = L.w, dx = 1.5 - w.x, dz = 16 - w.z, d = Math.hypot(dx, dz); w.update(dt); w.step(dt, d > 0.25 ? dx / d * 1.9 : 0, d > 0.25 ? dz / d * 1.9 : 0, 4); if (L.dr) L.dr.forEach((q, i) => q.position.lerp(_d2v.set(w.x + (i ? 0.4 : -0.4), 2.0, w.z), 0.08)); if (d <= 0.25) { L.gone = true; w.fig.setVisible(false); if (L.dr) L.dr.forEach((q) => { q.visible = false; }); } },
  // ── [Day 2 · 11:10] The priest drops in: "He stands in the doorway and doesn't come in, as if the garage were a little beneath the sermon."
  // The storyboard's lines (the long ones split under the box's 90 characters, the same speaker); "He leaves a printed hymn sheet on the counter
  // and goes": the shelf by the door. He never crosses the threshold. The canon (PROJECT0 §7): his weapon is true sentences; he feels nothing
  priestEnter(S) {
    const f = S.f, add = (m) => { R.scene.add(m); S.mesh.push(m); return m; }; f.door = new V3(1.5, 0, 24.6); f.ph = 'in'; this.practical(S, 1.5, 3.2, 28, 8, '#ffd9a0'); // (the street behind him: his rim's light)
    const w = f.priest = new Walker('caster', { x: 1.5, y: 0, z: 33, yaw: Math.PI, rim: '#ffe2b8', scale: 1.14 }); w.fig.setRim('#ffe2b8', 2.0); w.walk = w.run = 1.1; S.kids.push(w); // (his rim lit hard from the street behind him) // (tall: he looms in the door)
    w.anim.setProc((e, out) => { kidPose(e, out); out.lean -= 0.06; out.hdP -= 0.08; if (f.ph === 'talk') { out.rR = out.rL = 0.22; out.aR = 0.5; out.aL = -0.5; out.yR = out.yL = -0.42; } return out; }, 0.001); // (upright, hands folded in front while he speaks)
    // the garage's door (its front is open: town.js): a roll-up shutter's frame, the shutter half up, so there's a threshold he stops at
    const lam = (c) => Lit.track(new THREE.MeshLambertMaterial({ color: c }), 'color'), dz = 25.2; for (const x of [-0.2, 3.2]) { const p = add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 0.25), lam('#4a4a50'))); p.position.set(x, 1.7, dz); } const hd = add(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 0.3), lam('#3e3e44'))); hd.position.set(1.5, 3.45, dz);
    const rc = document.createElement('canvas'); rc.width = 64; rc.height = 64; { const g = rc.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2c2e34' : '#41444c'; g.fillRect(0, i * 8, 64, 8); } } const tx = new THREE.CanvasTexture(rc); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1, 3);
    const sh = add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 0.06), Lit.track(new THREE.MeshLambertMaterial({ map: tx }), 'color'))); sh.position.set(1.5, 2.75, dz - 0.05); // (the shutter, half up)
    const sill = add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.04, 0.22), lam('#5a5048'))); sill.position.set(1.5, 0.02, dz); f.door.z = dz + 0.55; // (the threshold; he stands just outside it)
    // Pod Row beyond the door, the garage's own street (HQ's gate: not a void): prologue.js's Place kit (its pod stacks, a lamp string,
    // pools of light), a street lamp right behind where he stands so he's a silhouette in the door, a little rain in its light
    const M = { O: new V3(0, 0, 0), root: new THREE.Group() }; add(M.root); const rr = Place.rnd(77);
    for (const x of [-11, -4, 7, 14]) Place.pods(M, x, 34, 3, rr, 0, 0.22, -1); Place.string(M, -14, 16, 29.5, 6.2, 1.1, 4); Place.pool(M, 1.5, 28.4, 2.6, '#ffcf86', 0.55); Place.pool(M, -6, 30, 2, '#ffcf86', 0.35); Place.pool(M, 9, 30.5, 2, '#7adae6', 0.3);
    const lampPost = add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.2, 0.12), lam('#1c1d22'))); lampPost.position.set(2.1, 2.1, 28.3); const lampG = add(glowSprite('#ffd9a0', 3.2, 0.95)); lampG.position.set(1.7, 3.4, 28.2); f.backAt = new V3(1.6, 2.6, 28.2);
    const N = 90, rain = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.012, 0.45), new THREE.MeshBasicMaterial({ color: '#ffe6c0', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }), N); rain.frustumCulled = false; add(rain); f.rain = { m: rain, N, p: Array.from({ length: N }, () => [1.6 + (rr() - 0.5) * 6, rr() * 4, 27.2 + rr() * 2.4]) }; // (rain only where the lamp shows it)
    const shelf = add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.4), lam('#3a3430'))); shelf.position.set(3.7, 1.05, dz - 0.5); f.shelf = shelf.position.clone(); // (the shelf just inside the door: "the counter" he leaves it on, from the doorway)
    const hc = document.createElement('canvas'); hc.width = 128; hc.height = 180; { const g = hc.getContext('2d'); g.fillStyle = '#ece6d6'; g.fillRect(0, 0, 128, 180); g.fillStyle = '#3a3026'; g.font = '700 12px serif'; g.textAlign = 'center'; g.fillText('HYMN 214', 64, 22); g.font = '9px serif'; for (let i = 0; i < 12; i++) g.fillRect(14, 36 + i * 11, 100 - (i % 3) * 14, 2); }
    f.sheet = add(new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.297), Lit.track(new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(hc), side: THREE.DoubleSide }), 'color'))); f.sheet.rotation.x = -Math.PI / 2; f.sheet.visible = false;
  },
  priest(S, dt) {
    const f = S.f, w = f.priest; f.T = (f.T || 0) + dt; const P = Player;
    if (f.rain) { const R0 = f.rain, mm = new THREE.Matrix4(); for (let i = 0; i < R0.N; i++) { const q = R0.p[i]; q[1] -= dt * 7; if (q[1] < 0) q[1] += 4.2; mm.makeTranslation(q[0], q[1], q[2]); R0.m.setMatrixAt(i, mm); } R0.m.instanceMatrix.needsUpdate = true; FX.keyLight(f.backAt.x, f.backAt.y, f.backAt.z, 1.2, '#ffd9a0'); }
    if (f.ph === 'in') { const dx = f.door.x - w.x, dz = f.door.z - w.z, d = Math.hypot(dx, dz); w.step(dt, d > 0.2 ? dx / d * 1.1 : 0, d > 0.2 ? dz / d * 1.1 : 0, 4);
      if (d <= 0.2 && !Net.guest_) { f.ph = 'talk'; this.send({ a: 'ph', ph: 'ptalk' }); this.priestTalk(S); this.toDoor(S); } return; }
    if (f.ph === 'talk') { if (f.stand && Game.state === 'play') { P.x = f.stand.x; P.z = f.stand.z; P.vx = P.vz = 0; } w.face(P.x, P.z, dt, 3); // (held on your mark while he speaks: the story's scene)
      w.lookAt = new V3(P.x, P.y + 1.6, P.z); const m = new V3(w.x, 1.75, w.z), dx = w.x - P.x, dz = w.z - P.z, dl = Math.hypot(dx, dz) || 1; shot(new V3(f.door.x, 0.85, f.door.z - 2.7 - 4.6), new V3(f.door.x, 1.75, f.door.z), 1.4, -30); S.f.mateBusy = true; f.framed = true; return; } // (low, through the gap between the two of them, on a long lens so he and they read at one size: him filling the door, the street's light behind) // (on the door's own axis, through the gap between their marks)
    if (f.ph === 'leave') { S.f.mateBusy = false; if (f.framed) { f.framed = false; Cam.cine = null; } f.lT = (f.lT || 0) + dt; if (f.lT < 1.1) { w.face(f.shelf.x, f.shelf.z, dt, 6); if (f.lT > 0.5 && !f.sheet.visible) { f.sheet.visible = true; f.sheet.position.set(f.shelf.x, f.shelf.y + 0.035, f.shelf.z); } } // (he sets it on the shelf from the doorway, and goes)
      else { w.lookAt = null; w.step(dt, 0, 1.1, 4); if (!f.said && !Net.guest_) { f.said = true; Dialogue.aside([{ who: 'VEE', text: '"Still your own."' }, { who: 'CLYDE', text: 'He says that every Sunday.' }, { who: 'VEE', text: 'He\'s never said it like that.' }]); } if (w.z > 32) { w.fig.setVisible(false); f.ph = 'gone'; } } } // (said as he goes, not after he's gone: the playthrough's 20 s of nothing, 2026-10-30)
    if (f.said && !f.after && !Net.guest_ && !Dialogue.asides.length) { f.after = f.T; }
    if (f.after && f.T - f.after > 0.8 && !f.out && !Net.guest_) { f.out = true; Dialogue.aside([{ who: Player.hero === 'clyde' ? 'VEE' : 'CLYDE', text: 'We need parts. Ring market, then home.' }]); } // (written: what takes them out, for the walk home at 12:17)
  },
  // when he speaks, the two of them come to the door (a cut, the story's): two and a half metres in, facing him
  toDoor(S) { const f = S.f, P = Player, side = P.hero === 'vee' ? -0.78 : 0.78; P.x = f.door.x + side; P.z = f.door.z - 2.7; P.y = 0; P.vx = P.vz = 0; P.yaw = 0; f.stand = new V3(P.x, 0, P.z); const m = S.mate; if (m) { m.x = f.door.x - side; m.z = f.door.z - 2.9; m.y = 0; m.yaw = 0; } },
  priestTalk(S) {
    const f = S.f; Dialogue.talk([
      { who: 'THE PRIEST', text: 'You were at that place last night.' }, { who: 'VEE', text: 'The club. Yes.' },
      { who: 'THE PRIEST', text: 'Thirty-four souls. Do you know what they did, before they died?' }, { who: 'THE PRIEST', text: 'They switched off the body the Lord gave them. To feel something.' },
      { who: 'CLYDE', text: 'That\'s not what—' },
      { who: 'THE PRIEST', text: '"When the unclean spirit finds the house empty, swept and put in order,' }, { who: 'THE PRIEST', text: 'it goes and brings back seven others, more wicked than itself."' },
      { who: 'THE PRIEST', text: 'An empty house invites a tenant.' }, { who: 'THE PRIEST', text: 'Scripture has been plain about that for nine thousand years.' },
      { who: 'VEE', text: 'People are dead, and you\'re quoting—' }, { who: 'THE PRIEST', text: 'The only thing that has ever been right about people.' }, { who: 'CLYDE', text: 'Vee. Let it go.' },
      { who: 'THE PRIEST', text: 'The chapel is open. Thirty came to us last night; more will come tonight.' }, { who: 'THE PRIEST', text: 'Nothing has touched that house, and nothing will. Come. Bring yourselves.' },
      { who: 'THE PRIEST', text: 'And pray you\'re still your own when you get there.' }], { key: 'd2-priest', onDone: () => { f.ph = 'leave'; this.send({ a: 'ph', ph: 'pleave' }); } });
  },
  // ── [Day 2 · 12:17] The walk home, the Long Streets "for the movement": "A crowd in a square, cheering. Two men fighting. One of them has
  // blue eyes. The other lands a clean hit and the blue-eyed man drops. The crowd roars, then loses interest and drifts off." The man comes
  // back to himself; Clyde's lead behind his ear (the garage's job, hands on it); "It's 12:23." and the look ("Some of them look back": no
  // chase, no fight, HQ's call, the first wave is 18:17's). Then off the street fast over the roofs: an old roof gives way under them (the
  // town's own structure) and the slide carries you through, the slide given there (Unlocks.grant)
  walkEnter(S) {
    Campaign.talkI = 99; Campaign.dialogue = null; // (the Long Streets' Chapter 1 lines, the walk to the club, aren't today's)
    const f = S.f, add = (m) => { R.scene.add(m); S.mesh.push(m); return m; }; f.sq = new V3(0, 0, 70); f.ph = 'fight'; f.T = 0; f.cur = null; f.crowd = [];
    // the square's own light (the town is pitch black, light only from what's there): one lamp hung over it, its pool on the stones,
    // the crowd a ring round the pool's edge so the fight is two silhouettes on the light
    { const M = { O: new V3(0, 0, 0), root: new THREE.Group() }; add(M.root); Place.pool(M, 0, 70, 5.2, '#ffcf86', 0.7); this.practical(S, 0, 5.2, 70, 10, '#ffcf86'); const g = add(glowSprite('#ffd9a0', 2.6, 0.95)); g.position.set(0, 5.6, 70); const c = add(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 4, 4), new THREE.MeshBasicMaterial({ color: '#1c1d22' }))); c.position.set(0, 7.6, 70); }
    f.con = add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.03), Lit.track(new THREE.MeshLambertMaterial({ color: '#2a2e36' }), 'color'))); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.07), new THREE.MeshBasicMaterial({ color: '#7adae6' })); scr.position.z = 0.016; f.con.add(scr);
    f.lead = add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 5), new THREE.MeshBasicMaterial({ color: '#c8d0d8' }))); f.lead.visible = false;
    const N = Club.phone() ? 7 : 11, builds = ['player', 'dancer', 'gunner', 'caster'], rims = ['#d8c8b8', '#c8b0c0', '#b8c4d0', '#d0c4a8'];
    for (let i = 0; i < N; i++) { const a = i / N * TAU + 0.2, rr = 4.4 + (i % 3) * 0.5, w = new Walker(builds[i % 4], { x: Math.sin(a) * rr, y: 0, z: 70 + Math.cos(a) * rr, yaw: a + Math.PI, rim: rims[i % 4] }); w.ph = i * 0.37; w.act = (e, out) => this.cheer(S, e, out); S.kids.push(w); f.crowd.push(w); }
    const A = f.A = new Walker('ronin', { x: -0.9, y: 0, z: 70, yaw: Math.PI / 2, rim: '#a8b4c4' }), B = f.B = new Walker('gunner', { x: 0.9, y: 0, z: 70, yaw: -Math.PI / 2, rim: '#c8b8a8' }); S.kids.push(A, B);
    A.eye0 = A.fig.eye.material.color.clone(); A.fig.eye.material.color.set('#58bfff'); A.fig.eye.scale.set(2.2, 3.2, 1); A.act = (e, out) => this.brawl(S, e, out, 0); B.act = (e, out) => this.brawl(S, e, out, 1);
  },
  cheer(S, e, out) { const t = S.t * 7 + e.ph * 6; out.rR = out.rL = 0.2; out.aR = 0.3; out.aL = -0.3; out.yR = 0.38 + 0.14 * Math.sin(t); out.yL = 0.38 + 0.14 * Math.sin(t + 1.3); out.hy = -0.03 * Math.abs(Math.sin(t)); out.lean = 0.06; },
  // the two of them at it: guards up, jabs in turn; at 6 s the other's clean one and the blue-eyed man goes down (face down, then still)
  brawl(S, e, out, side) {
    const f = S.f, t = f.T, hit = t > 6.2; out.rL = 0.22; out.aL = -0.55; out.yL = 0.12; out.lean = 0.12; out.rR = 0.24; out.aR = 0.25; out.yR = 0.1;
    if (side === 0 && hit) { KP.facedown(e, out, clamp01((t - 6.25) / 0.45)); return; }
    const k = hit ? (side === 1 ? clamp01(1 - (t - 6.2) * 2) : 0) : Math.max(0, Math.sin(t * 5.2 + side * Math.PI)) ** 2; out.rR = 0.24 + 0.34 * k; out.aR = 0.15; out.yR = 0.1 + 0.08 * k; out.lean = 0.12 + 0.12 * k; out.roll = (side ? -0.08 : 0.08) * k;
  },
  walk(S, dt) {
    const f = S.f, P = Player; f.T += dt; const A = f.A, B = f.B;
    if (f.ph === 'fight' && !f.seen) { const d = Math.hypot(P.x - f.sq.x, P.z - f.sq.z), fx = Cam.look.x - Cam.pos.x, fz = Cam.look.z - Cam.pos.z, fl = Math.hypot(fx, fz) || 1; if (d < 14 || (d < 30 && ((f.sq.x - Cam.pos.x) * fx + (f.sq.z - Cam.pos.z) * fz) / fl > Math.hypot(f.sq.x - Cam.pos.x, f.sq.z - Cam.pos.z) * 0.64)) f.seen = true; else if (f.T > 5) f.T -= 4.833; } // (they trade jabs until it's in front of you from the square's edge, 30 m, or you're at it: the drop is yours to watch, and nobody waits on it, the playthrough's #14)
    if (f.ph === 'fight') { A.face(B.x, B.z, dt, 4); B.face(A.x, A.z, dt, 4); if (f.T > 6.2 && !f.dropped) { f.dropped = true; f.holdT = 0; f.holdAt = Time.real; Cam.addTrauma && Cam.addTrauma(0.12); FX.dust(A.x, 0.3, A.z, 6, { speed: 1.5, color: '#8a8070' }); if (typeof Sound !== 'undefined') Sound.say('enemyHit', { pan: panOf(A.x, A.z) }); }
      this.dropHold(S, dt);
      if (f.T > 7.0 && !Net.guest_) { f.ph = 'drift'; this.send({ a: 'ph', ph: 'drift' }); Dialogue.aside([{ who: 'VEE', text: 'Look at his eyes.' }, { who: 'CLYDE', text: 'I see them.' }]); } return; }
    this.dropHold(S, dt);
    if (f.ph === 'drift' || f.ph === 'down') { // the crowd loses interest and drifts off; the winner helped away; the man lies there
      f.dT = (f.dT || 0) + dt; f.crowd.forEach((w, i) => { if (!w.goal) { w.act = null; const a = (i / f.crowd.length) * TAU + 0.6, r = 7 + (i % 4) * 1.4; w.goal = new V3(Math.sin(a) * r, 0, 70 + Math.cos(a) * r * 0.8); } const dx = w.goal.x - w.x, dz = w.goal.z - w.z, d = Math.hypot(dx, dz); w.step(dt, d > 0.3 ? dx / d * 1.2 : 0, d > 0.3 ? dz / d * 1.2 : 0, 3); });
      B.act = null; B.step(dt, 0, -1.3, 3); if (B.z < 52) B.fig.setVisible(false);
      if (f.ph === 'drift' && f.dT > 4 && !Net.guest_) { f.ph = 'down'; this.send({ a: 'ph', ph: 'down' }); }
      if (f.ph === 'down' && !Net.guest_ && f.dT > 8 && !f.nudge) { f.nudge = true; Dialogue.aside([{ who: Player.hero === 'clyde' ? 'VEE' : 'CLYDE', text: 'He\'s not getting up.' }]); } // (written: the square empties and nothing moves till you go to him, the playthrough's stall, 2026-10-30)
      if (f.ph === 'down' && !Net.guest_ && Math.hypot(P.x - A.x, P.z - A.z) < 4.5) this.stir(S); return; }
    if (f.ph === 'stir' || f.ph === 'talk') { // he comes back to himself: the blue fades, up on his knees
      f.sT = (f.sT || 0) + dt; const u = clamp01(f.sT / 1.6); A.fig.eye.material.color.copy(new THREE.Color('#58bfff')).lerp(A.eye0, u); A.fig.eye.scale.set(2.2 - 1.2 * u, 3.2 - 2.2 * u, 1); A.face(P.x, P.z, dt, 2);
      if (!A.act || !A.act.work) A.act = (e, out) => { copyPose(Club.kneel(), out); out.hdP = 0.1; out.rR = 0.3; out.aR = 0.4; out.yR = -0.3; }; } // (on his knees, looking at his split knuckles)
    const K = f.cur; if (K) { const D = this.FOLK.man; if (K.ph === 'job') this.folkJob(S, dt); this.workTick(S, K, D, dt); if (K.ph === 'out' && f.ph !== 'look' && f.ph !== 'roofs' && f.ph !== 'home') this.look(S); }
    if (f.ph === 'look') { f.lT += dt; for (const w of f.crowd) { if (w.turned || crand(0, 1) < 0.02) { if (!w.turned) this.paleEyes(w, true); w.turned = true; w.face(P.x, P.z, dt, 2.5); w.lookAt = new V3(P.x, P.y + 1.6, P.z); } } // (one by one, the ones who were cheering look back: their eyes catch, pale)
      const a = -0.35 + f.lT * 0.12, c = new V3(P.x, 1.5, P.z); shot(new V3(c.x + Math.sin(a) * 3.6, 1.3, c.z + Math.cos(a) * 3.6), c.clone().add(new V3(Math.sin(a + Math.PI) * 6, 0.1, Math.cos(a + Math.PI) * 6)), 1.2, -14); f.framed = true; // (slowly round the two of them, the square's faces behind)
      if (f.lT > 4.5 && !f.toRoofs && !Net.guest_) { f.toRoofs = true; this.send({ a: 'ph', ph: 'roofs' }); this.roofs(S); } }
    if (f.ph === 'roofs') { for (const w of f.crowd) { w.face(P.x, P.z, dt, 2); w.lookAt = new V3(P.x, P.y + 1.6, P.z); }
      if (!f.fell && P.y > 3.5 && P.x > 9.6 && P.x < 15.6 && P.z < 67.4 && P.z > 54) this.collapse(S); }
    this.slopeTick(S, dt); this.mateSlide(S, dt);
    if (f.fell && !f.landed && P.onGround && P.y < 1.4 && P.z < 56) { f.landed = true; f.ph = 'home'; Dialogue.aside([{ who: Player.hero === 'clyde' ? 'VEE' : 'CLYDE', text: 'Keep going. Don\'t look back.' }]); } // (written)
  },
  // the square's people looking back at 12:23 (HQ's gate: "a ring of pale eyes turned toward the two of them in the dark"): white and faint,
  // not the taken's blue (they aren't taken; it's a warning), only at this beat; off again as the two of them leave
  paleEyes(w, on) { const e = w.fig && w.fig.eye; if (!e) return; if (on) { if (!w.eye0) { w.eye0 = e.material.color.clone(); w.eyeS = e.scale.clone(); } e.material.color.set('#e8ecf0'); e.scale.set(1.6, 1.8, 1); if (!w.eyeG) { w.eyeG = glowSprite('#eef2f6', 0.32, 0.55); w.eyeG.scale.divide(e.scale); e.add(w.eyeG); } w.eyeG.visible = true; } else if (w.eye0) { e.material.color.copy(w.eye0); e.scale.copy(w.eyeS); if (w.eyeG) w.eyeG.visible = false; } }, // (a faint halo, so the ring of them reads in the dark)
  // the drop held 1.5 s (HQ's call, the story's watched moment): the two of them watching him go down, past him; any input lets go
  dropHold(S, dt) {
    const f = S.f; if (f.holdT === undefined || f.holdT < 0) return; const P = Player, A = f.A; f.holdT += dt;
    const moved = Math.hypot(...Input.stick()) > 0.3 || [...Input.pressed.values()].some((t) => t > f.holdAt + 0.05);
    if (f.holdT > 1.5 || moved) { f.holdT = -1; if (f.framed) { f.framed = false; Cam.cine = null; } return; }
    const C = S.mate ? new V3((P.x + S.mate.x) / 2, 0, (P.z + S.mate.z) / 2) : new V3(P.x, 0, P.z), d = new V3(A.x - C.x, 0, A.z - C.z).normalize(), sd = new V3(-d.z, 0, d.x);
    shot(new V3(A.x, 2.5, A.z).addScaledVector(d, 3.6).addScaledVector(sd, 1.0), new V3(A.x, 0.6, A.z).lerp(C.clone().setY(1.4), 0.62), 6, -14); f.framed = true; // (from beyond him and over the crowd's heads, long: him going down below frame's middle, their faces past the ring)
  },
  stir(S) { const f = S.f; if (f.ph !== 'down') return; f.ph = 'stir'; f.sT = 0; if (!Net.guest_) this.send({ a: 'ph', ph: 'stir' }); const K = f.cur = { id: 'man', w: f.A, ph: 'talk' }; if (!Net.guest_) setTimeout(() => this.folkTalk(S, 'before'), 900); },
  look(S) { const f = S.f; f.ph = 'look'; f.lT = 0; f.cur = null; f.mateBusy = false; if (f.framed) { f.framed = false; Cam.cine = null; } if (f.lead) f.lead.visible = false; Dialogue.act = null; if (!Net.guest_) this.send({ a: 'ph', ph: 'look' }); },
  roofs(S) { const f = S.f; f.ph = 'roofs'; for (const w of f.crowd) if (w.turned) this.paleEyes(w, false); if (f.framed) { f.framed = false; Cam.cine = null; } Dialogue.aside([{ who: 'CLYDE', text: 'Up. The roofs. Now.' }], {}, true); }, // (written: off the street, fast)
  // the old roof gives way under you (the town's own: its panels hit hard, they fall), the slide given there (the story's: Unlocks.grant)
  collapse(S) {
    const f = S.f; f.fell = true; f.cT = 0; this.slope(S); this.send({ a: 'roof' }); Cam.addTrauma && Cam.addTrauma(0.35); if (typeof Sound !== 'undefined') Sound.say('collapse', { pan: 0 });
    if (Net.guest_) this.send({ a: 'slide' }); else Unlocks.grant('slide');
    Dialogue.asides.length = 0; Dialogue.aside([{ who: 'IMPLANT', text: `SLIDE · ${this.key('slide')} · AS YOU LAND` }], {}, true); // (the box as the slope opens, nothing before it: HQ's gate)
  },
  // the old terrace gives way (HQ's gates: "the terrace deck breaks under you into a slope, you slide down it as it falls apart, debris overhead,
  // and land on the next roof"; then "turn the stage, not the camera": the run up the stairs and along the deck points at it, so the deck
  // tips forward along that line and the camera behind you looks down the slope). Its far end breaks out (the town's own structure, sent to
  // the other) and what's left hangs from its near supports as a slope (World.ramp: slopes feed a slide, movement.js) down onto a noodle
  // stall's roof under the bridge, the street beyond. Lit only by what's there: a lamp string over it, and the stall's own lamp low on its
  // roof's edge throwing light up the slope (a lit plane with you on it, the debris falling through it), its sign, its vent
  slope(S) {
    const f = S.f; if (f.ramp) return; const add = (m) => { R.scene.add(m); S.mesh.push(m); return m; }, lam = (c) => Lit.track(new THREE.MeshLambertMaterial({ color: c }), 'color'), z0 = 56.2, z1 = 67.2, lo = 1.25, hi = 3.6;
    TownStructure.line(12.6, 67.6, 12.6, 53.4, 4.1, 2.7, 8);
    const G = add(new THREE.Group()); f.ramp = World.ramp(G, { x: 12.6, z: (z0 + z1) / 2, w: 5.8, d: z1 - z0, lo, hi, up: '+z', base: 0.4 }); G.children[0].material.dispose(); G.children[0].material = lam('#4a4d57');
    const ang = Math.atan2(hi - lo, z1 - z0); for (let i = 0; i < 4; i++) { const x = 10.2 + i * 1.6, k = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, z1 - z0 + 0.2), lam('#23252b')); k.position.set(x, (lo + hi) / 2 + 0.02, (z0 + z1) / 2); k.rotation.x = -ang; G.add(k); } // (the deck's panel seams, running down the slope, so it reads as the deck, tipped)
    f.stall = World.box({ x0: 9.7, x1: 15.5, z0: 50.4, z1: z0, y0: 0, y1: lo }); World.index(); { const b = add(new THREE.Mesh(new THREE.BoxGeometry(5.8, lo, z0 - 50.4), lam('#2a2b31'))); b.position.set(12.6, lo / 2, (z0 + 50.4) / 2); const t = add(new THREE.Mesh(new THREE.BoxGeometry(6, 0.08, z0 - 50.2), lam('#4a4c54'))); t.position.set(12.6, lo, (z0 + 50.4) / 2); }
    const M = { O: new V3(0, 0, 0), root: new THREE.Group() }; add(M.root); Place.string(M, 9.6, 15.8, 61.5, 6.6, 0.7, 4); Place.string(M, 9.6, 15.8, 57.5, 6.0, 0.6, 3, '#ff9a4a');
    const M2 = { O: new V3(0, lo + 0.01, 0), root: new THREE.Group() }; add(M2.root); Place.pool(M2, 12.6, 53.2, 2.6, '#ff9a4a', 0.5);
    const vent = add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.9), new THREE.MeshBasicMaterial({ color: '#ff8a3a' }))); vent.position.set(11.2, lo + 0.07, 52.4); const vg = add(glowSprite('#ff9a4a', 1.6, 0.8)); vg.position.set(11.2, lo + 0.4, 52.4);
    // the stall's lamp, low on its roof's edge at the slope's foot, aimed up the slope: a bulb, its glow, and its light laid on the deck (brightest at the foot)
    const bulb = add(glowSprite('#ffe0a8', 1.4, 1)); bulb.position.set(12.6, lo + 0.35, z0 - 0.2); const hal = add(glowSprite('#ffc070', 4.2, 0.45)); hal.position.set(12.6, lo + 0.5, z0 - 0.1);
    { const lc = document.createElement('canvas'); lc.width = 64; lc.height = 128; const g = lc.getContext('2d'), gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,200,130,0.95)'); gr.addColorStop(0.45, 'rgba(255,180,110,0.35)'); gr.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
      const fan = add(new THREE.Mesh(new THREE.PlaneGeometry(5.6, Math.hypot(hi - lo, z1 - z0)), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); fan.rotation.x = -Math.PI / 2 - ang; fan.position.set(12.6, (lo + hi) / 2 + 0.04, (z0 + z1) / 2); } // (its light up the tipped deck, fading toward the break)
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 64; { const g = sc.getContext('2d'); g.fillStyle = '#100c08'; g.fillRect(0, 0, 256, 64); g.font = '700 38px "Chivo Mono", monospace'; g.textAlign = 'center'; g.shadowColor = '#ffb050'; g.shadowBlur = 14; g.fillStyle = '#ffd08a'; g.fillText('NOODLES · 24H', 128, 46); }
    const sign = add(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc) }))); sign.position.set(12.6, lo + 1.1, 50.35); sign.rotation.y = Math.PI; const sg = add(glowSprite('#ffb050', 3.6, 0.5)); sg.position.set(12.6, lo + 1.1, 50.1); // (over its counter on the street side, under the bridge: seen as you come off the roof)
  },
  // solo, the other goes down the slope with you, beside you and sliding (never left behind you, between the camera and you), till you're down
  mateSlide(S, dt) {
    const f = S.f, k = S.mate, P = Player; if (!k || !f.fell) return; const on = !f.landed || (f.mT = (f.mT || 0) + dt) < 0.6; f.mateBusy = on;
    if (!on) { if (k.act && k.act.slide) k.act = null; return; } if (!k.act || !k.act.slide) { const a = (e, out) => { copyPose(A.SLIDE, out); }; a.slide = true; k.act = a; }
    const side = P.x < 12.6 ? 1 : -1, x = P.x + side * 1.5, z = P.z + 0.5; k.x += (x - k.x) * Math.min(1, dt * 10); k.z += (z - k.z) * Math.min(1, dt * 10); k.y = World.groundAt(k.x, k.z, P.y + 1.2); k.yaw = P.yaw;
  },
  // the deck behind keeps coming down after you (debris overhead), then the rest of the terrace where you broke it
  slopeTick(S, dt) { const f = S.f; if (f.cT === undefined) return; const t0 = f.cT; f.cT += dt; if (Net.guest_) return; if (t0 < 0.45 && f.cT >= 0.45) TownStructure.hit(12.6, 4.1, 69.4, 2.2, 6); },
  // ── [Day 2 · 18:00-18:17] The first wave on the clock: "They're crossing the lower ring with groceries, back to a normal evening on
  // purpose. The clock on a shop front: 18:16. A man at a food stall stops mid-sentence. Then a woman. Then everyone on the street, at once,
  // stops." HQ's calls (2026-10-28/29): the grapple given here, "a gap too far to jump, then a flyer reachable only by rope"; the shield at the
  // 18:17 street; Hal through the boss system (js/boss.js), his fist through Clyde's console at his third phase (n 2), the module taken; the
  // move's first use read from the camera a player who does nothing special has. The gap: the ring's bridge, 8.4 m over the street ahead of
  // you as you come in (the walk home is a normal evening: Clyde's new toy, groceries and all). The people are the street's own: on the cast's
  // option B each wears the cast's body of the kind it turns into (cast.js), so the one who stops is the one who comes at you. The music is
  // the music session's (js/fightmusic.js): FightMusic.cue('dread') when the street stops, 'turn' at 18:17, 'letgo' when Hal's eyes are brown ──
  streetEnter(S) {
    Campaign.talkI = 99; Campaign.dialogue = null; Game.banner = { text: 'THE LOWER RING', over: (Game.banner && Game.banner.over) || Story.over(), t: 0 };
    const f = S.f, P = Player, c = Campaign.clock; f.ph = 'walk'; f.T = 0; f.crowd = []; f.bags = []; f.q = []; f.put = [];
    const turned = Campaign.got.includes('shield'); if (turned && c >= DAY2.SETTLED) { f.ph = 'home'; return; } // (back after the fight: the street is quiet, home is the way)
    if (!turned && c > DAY2.STOP - 60 && !Net.guest_) { Campaign.clock = DAY2.WAVE; Campaign.sync(true); } // (arrived late, the street not yet turned: it's still 18:00 here)
    const N = Club.phone() ? 6 : 10, kinds = ['ronin', 'gunner', 'dancer', 'ronin', 'brute', 'gunner'];
    // the market's own light (the town is lit only by what's in it): lamps strung across the street where the evening walks, and a row along
    // the bridge's face, so the gap reads as a lit edge 8 m up; each a source of the town's light (TownArt.lights), gone with the scene
    { const M = { O: new V3(0, 0, 0), root: new THREE.Group() }; R.scene.add(M.root); S.mesh.push(M.root); for (const z of [28, 14, 0, -12]) { Place.string(M, -11, 11, z, 5.6, 0.9, 5); Place.pool(M, 0, z, 4.5, '#ffcf86', 0.3); } Place.string(M, -19, 19, 42.7, 8.25, 0.35, 9, '#ffd9a0'); Place.pool(M, 0, 44, 5, '#ffd9a0', 0.3);
      f.lights = [28, 14, 0, -12].map((z) => ({ x: 0, y: 5, z, r: 6, color: '#ffcf86' })) /* (6 m, not 9: they met and washed the fight room's floor tan; pools with dark between, HQ 2026-10-30) */.concat([{ x: 0, y: 6, z: 45, r: 9, color: '#ffd9a0' }, { x: -3.35, y: 2.3, z: 3, r: 6.5, color: '#ffb060' }]).map((l) => ({ ...l, parent: { alive: true } })); TownArt.lights.push(...f.lights); }
    // the market's board hung on the bridge's face, toward you as you come in: solid (the hook bites it and its top lip takes you up and over
    // onto the deck; the deck itself is too thin a line to aim at), lit
    f.board = World.box({ x0: -5.5, x1: 5.5, z0: 42.05, z1: 42.45, y0: 5.0, y1: 8.4 }); f.cart = World.box({ x0: -4.0, x1: -2.7, z0: 2.0, z1: 4.0, y0: 0, y1: 1.0 }); World.index();
    { const sc = document.createElement('canvas'); sc.width = 512; sc.height = 158; const g = sc.getContext('2d'); g.fillStyle = '#120d08'; g.fillRect(0, 0, 512, 158); g.strokeStyle = '#ffb050'; g.lineWidth = 3; g.strokeRect(6, 6, 500, 146); g.textAlign = 'center'; g.shadowColor = '#ffb050'; g.shadowBlur = 16; g.fillStyle = '#ffd08a'; g.font = '700 54px "Chivo Mono", monospace'; g.fillText('RING MARKET', 256, 76); g.font = '600 26px "Chivo Mono", monospace'; g.fillStyle = '#c89a5a'; g.fillText('OPEN TILL 22:00', 256, 124);
      const b = new THREE.Mesh(new THREE.BoxGeometry(11, 3.4, 0.4), [0, 0, 0, 0, 1, 0].map((k) => k ? new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc) }) : Lit.track(new THREE.MeshLambertMaterial({ color: '#1a1a1e' }), 'color'))); b.position.set(0, 6.7, 42.25); R.scene.add(b); S.mesh.push(b); const gl = glowSprite('#ffb050', 9, 0.35); gl.position.set(0, 6.7, 42.7); R.scene.add(gl); S.mesh.push(gl); }
    for (let i = 0; i < N; i++) { const lane = (i % 2 ? 1 : -1) * (1.8 + (i * 1.3) % 3.6), z = 32 - i * 4.6, w = this.townBody(kinds[i % kinds.length], lane, z, i % 3 ? Math.PI : 0, i); w.dir = i % 3 ? -1 : 1; S.kids.push(w); f.crowd.push(w); }
    // the food stall: a hand cart in the street on your way, under its own lamp; a man at its counter talking, the woman who runs it behind it
    { const add = (m) => { R.scene.add(m); S.mesh.push(m); return m; }, lam = (c) => Lit.track(new THREE.MeshLambertMaterial({ color: c }), 'color');
      const cb = add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.95, 2.0), lam('#3a2e26'))); cb.position.set(-3.35, 0.475, 3); const top = add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 2.1), lam('#7a6a58'))); top.position.set(-3.35, 0.98, 3);
      const aw = add(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 2.4), lam('#6a2a1e'))); aw.position.set(-3.35, 2.35, 3); for (const z of [2.0, 4.0]) { const po = add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 5), lam('#2a2a2e'))); po.position.set(-2.75, 1.65, z); }
      const bu = add(glowSprite('#ffd6a0', 0.9, 1)); bu.position.set(-3.35, 2.15, 3); const pg = add(glowSprite('#ffb060', 3.2, 0.4)); pg.position.set(-3.35, 2.0, 3);
      const sc = document.createElement('canvas'); sc.width = 256; sc.height = 64; const g = sc.getContext('2d'); g.fillStyle = '#100c08'; g.fillRect(0, 0, 256, 64); g.font = '700 34px "Chivo Mono", monospace'; g.textAlign = 'center'; g.shadowColor = '#ffb050'; g.shadowBlur = 12; g.fillStyle = '#ffd08a'; g.fillText('DUMPLINGS', 128, 44);
      const sg = add(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.38), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc) }))); sg.position.set(-2.62, 2.12, 3); sg.rotation.y = Math.PI / 2; }
    const man = f.man = this.townBody('gunner', -2.05, 3.1, -Math.PI / 2, 21), wo = f.woman = this.townBody('dancer', -4.65, 2.9, Math.PI / 2, 22);
    man.act = (e, out) => this.chat(S, e, out); S.kids.push(man, wo); f.crowd.push(man, wo);
    // the groceries: a paper bag in each one's free hand (dropped at 18:17)
    for (const k of [0, 1]) { const g = new THREE.Group(), bag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.17), Lit.track(new THREE.MeshLambertMaterial({ color: '#7a5c3e' }), 'color')); g.add(bag);
      for (const [x, z, col] of [[-0.06, 0.02, '#e07a2a'], [0.05, -0.03, '#c9d27a'], [0.0, 0.04, '#b8402a']]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), Lit.track(new THREE.MeshLambertMaterial({ color: col }), 'color')); o.position.set(x, 0.17, z); g.add(o); }
      R.scene.add(g); S.mesh.push(g); f.bags.push({ g, k, v: new V3(), drop: false }); }
    // Clyde's console (his handheld: the walk's, at his hip till the fight; it breaks in his hand at Hal's third phase)
    f.con = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.03), Lit.track(new THREE.MeshLambertMaterial({ color: '#2a2e36' }), 'color')); { const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.07), new THREE.MeshBasicMaterial({ color: '#7adae6' })); scr.position.z = 0.016; f.con.add(scr); f.scr = scr; } R.scene.add(f.con); S.mesh.push(f.con); f.con.visible = false;
    if (TOMBAUGH_WORKERS && Net.guest_) this.send({ a: 'crowd?' });
    if (turned) { f.ph = 'resume'; return; } // (back from a fall in the fight: 18:17 again, the street already turned)
    if (!Net.guest_) Dialogue.aside([{ who: 'VEE', text: 'Normal evening. Bread, oranges, home.' }, { who: 'CLYDE', text: 'Normal evening.' }]); // (written)
  },
  // a body of the street: the old ink figure of an enemy's build (option A), or on B the cast's person of the kind it turns into
  townBody(kind, x, z, yaw, seed) {
    // on the cast (B): one of Tombaugh's own people, their trade the kind's, their seed the place's own (CS-191's variety, the user 2026-11-04:
    // "The characters around also look extremely generic": the places had shown the same three enemy uniforms everywhere)
    if (kind === 'child' && !Cast.kind({}, 'dancer')) kind = 'dancer'; // (a child spot, on the old mannequins: an adult)
    if (Cast.kind({}, kind) || kind === 'child') { const age = kind === 'child' ? 'child' : undefined, trade = CAST_TRADE_OF[kind] || null, sd = Cast.local(seed), W = castTownsfolk(sd, { trade, age }), w = new Walker(W.build, { x, y: 0, z, yaw, rim: '#e8e0d8', scale: W.scale }); w.walk = w.run = 1.25; w.kind = kind; w.ph = seed * 0.37;
      w.fig.dispose(); w.stancePose = A.CAST_REST; w.fig = new CastFigure(BUILD[W.build], { cast: 'townsfolk', castOpts: { seed: sd, trade, age }, rim: '#e8e0d8', eyes: '#e8e0d8', weapon: 'none' }); w.eye0 = w.fig.eye.material.color.clone(); if (age) w.walk = w.run = 1.4; return w; }
    const T = ETYPES[kind], w = new Walker(T.build, { x, y: 0, z, yaw, rim: ['#d8c8b8', '#c8b0c0', '#b8c4d0', '#d0c4a8'][seed % 4], scale: T.scale || 1 }); w.walk = w.run = 1.25; w.kind = kind; w.ph = seed * 0.37;
    w.fig.setRim && w.fig.setRim(['#d8c8b8', '#c8b0c0', '#b8c4d0', '#d0c4a8'][seed % 4]);
    w.eye0 = w.fig.eye.material.color.clone(); return w;
  },
  // the man at the stall, talking with his hands (frozen on the frame he stops: "mid-sentence")
  chat(S, e, out) { const t = e.frozen ?? S.f.T; out.rL = 0.24; out.aL = -0.35; out.yL = -0.48; out.rR = 0.32; out.aR = 0.55 + 0.3 * Math.sin(t * 3.1); out.yR = -0.12 + 0.1 * Math.sin(t * 2.3); out.hdY = 0.15 * Math.sin(t * 1.7); },
  street(S, dt) {
    const f = S.f, P = Player, V = this.veeB(), C = this.clydeB(); f.T += dt;
    if (Net.connected && S.mate) { S.kids = S.kids.filter((k) => k !== S.mate); S.mate.dispose(); S.mate = null; } // (the solo partner joined the link: it is the other now)
    this.bagTick(S, dt); this.conTick(S, dt); this.punchTick(S, dt);
    if (f.ph === 'resume') { if (!Net.guest_) { this.turn(S, true); this.send({ a: 'ph', ph: 'turn' }); } return; }
    if (f.ph === 'walk' && f.gave && P.hero === 'clyde' && Net.connected && Partner.here && Partner.y > 6 && !f.anchor) { f.anchor = true; Dialogue.aside([{ who: 'IMPLANT', text: `MEATHOOK · ${this.key('grapple')} · HOOK HER, SHE'S YOUR ANCHOR` }], {}, true); } // (written: his hook bites people, not walls; in co-op she's up there)
    if (f.ph === 'walk') { for (const w of f.crowd) if (w !== f.man && w !== f.woman) { w.step(dt, 0, w.dir * 1.25, 4); if ((w.dir < 0 && w.z < -14) || (w.dir > 0 && w.z > 34)) w.dir = -w.dir; } // (the evening's crowd up and down the street)
      if (!Net.guest_) {
        if (!f.toy && f.T > 6 && P.z < 60) { f.toy = true; Dialogue.aside([{ who: 'CLYDE', text: 'Restrung your hook last night.' }, { who: 'VEE', text: 'And?' }, { who: 'CLYDE', text: 'And the bridge is right there.' }]); } // (written; she's had the hook since the club, the user 2026-11-01: all movement from the start, so his night's work on it, not a gift)
        if (f.toy && !f.gave && !Dialogue.asides.length) { f.gave = true; Unlocks.grant('grapple', () => { f.hooked = true; this.send({ a: 'hooked' }); this.hooked(S); }); Dialogue.asides.length = 0; this.send({ a: 'gave' }); this.gave(S); }
        if (f.gave && !f.hooked && [P, this.other()].some((b) => b && b.y > 6)) { f.hooked = true; this.send({ a: 'hooked' }); } // (already up there, the hook used before he said it: the beat goes on, never waits for a first use that happened)
        if (f.hooked && !f.said && [P, this.other()].some((b) => b && b.y > 6)) { f.said = true; Dialogue.aside([{ who: 'VEE', text: '...Okay. That\'s good.' }, { who: 'CLYDE', text: 'I know.' }]); } // (written; once someone's up there: a dry press counts as a use too)
        if ((f.hooked || f.T > 90 || (P.hero === 'clyde' && !Net.connected)) && P.z < 10 && P.y < 2) { this.still(S); this.send({ a: 'ph', ph: 'still' }); } }
      return; }
    if (f.ph === 'still') { const t = f.T - f.stillT; // the stop: the man mid-word, then the woman, then all at once; Clyde's two words
      for (const w of f.crowd) { if (w.frozen === undefined && t >= w.stopAt) { w.frozen = f.T; w.vx = w.vz = 0; } if (w.frozen === undefined) w.step(dt, 0, (w.dir || 0) * 1.25, 4); else { w.vx = w.vz = 0; w.face(P.x, P.z, dt, t > 3.2 ? 1.2 : 0); } } // (stopped; then, slowly, every face toward you)
      if (!Net.guest_ && t > 2.6 && !f.saw) { f.saw = true; Dialogue.aside([{ who: 'CLYDE', text: 'Vee.' }, { who: 'VEE', text: 'I see it.' }]); }
      if (!Net.guest_ && t > 7) { this.turn(S); this.send({ a: 'ph', ph: 'turn' }); }
      return; }
    if (f.ph === 'turn' || f.ph === 'fight') { this.crowdTick(S, dt); this.sirenTick(S); }
    if (f.ph === 'turn') { const H = f.halE; if (!Net.guest_ && H) { const T = V || P, d = Math.hypot(H.x - T.x, H.z - T.z); H.cooldown = Math.max(H.cooldown, 0.5);
        if (!f.plead && d < 7) { f.plead = f.T; Dialogue.aside([{ who: 'VEE', text: 'Hal. Hal, it\'s Vee, it\'s—' }]); }
        if ((f.plead && f.T - f.plead > 1.8) || f.T - f.turnT > 14) { this.fight(S); this.send({ a: 'ph', ph: 'fight' }); } }
      return; }
    if (S.mate && S.mate === C) { const q = f.punch; if (q && !q.done) { if (!S.mate.act || !S.mate.act.con) { const a = (e, out) => { if (e.J) Club.handTo(e, out, e.J.neck.clone().addScaledVector(e.J.cF, 0.38).addScaledVector(e.J.cRt, -0.14).add(new V3(0, -0.14, 0)), 1); }; a.con = true; S.mate.act = a; } } else if (S.mate.act && S.mate.act.con) S.mate.act = null; }
    if (f.ph === 'fight') { if (!Net.guest_) this.waveTick(S, dt); return; }
    if (f.ph === 'down') { this.downTick(S, dt); return; }
    if (f.ph === 'talk' || f.ph === 'take') { this.afterTick(S, dt); return; }
  },
  // the hook given (each machine its own words): Vee's grapple takes the bridge's board; Clyde's meathook bites people (heavy.js), not walls
  gave(S) { const f = S.f; f.gave = true; Dialogue.aside([{ who: 'IMPLANT', text: Player.hero === 'clyde' ? `MEATHOOK · ${this.key('grapple')} · IT BITES WHO YOU AIM AT AND REELS YOU IN` : `GRAPPLE · ${this.key('grapple')} · HOLD TO AIM AT THE BRIDGE, LET GO` }], {}, true); },
  hooked(S) { S.f.hooked = true; },
  // 18:16: the clock on the shop front; the man stops mid-sentence, then the woman, then everyone; the music's dread
  still(S) {
    const f = S.f; if (f.ph !== 'walk') return; f.ph = 'still'; f.stillT = f.T; Dialogue.drop('hook');
    if (!Net.guest_) { Campaign.clock = Math.max(Campaign.clock, DAY2.STOP); Campaign.sync(true); Dialogue.asides.length = 0; Dialogue.aside([{ who: 'STALL', text: 'So I said, if you want it fresh, you come at six, not—' }]); } // (written)
    f.man.stopAt = 2.2; f.woman.stopAt = 3.0; for (const w of f.crowd) if (w.stopAt === undefined) w.stopAt = 3.6 + crand(0, 0.25); // (the man's line cut on its last word; one beat; then every body on one frame)
    if (typeof FightMusic !== 'undefined') FightMusic.cue('dread');
  },
  // 18:17: every eye on the street blue; sirens over the town; the groceries dropped; Hal pushes through the crowd
  turn(S, resumed = false) {
    const f = S.f; if (f.ph === 'turn' || f.ph === 'fight') return; f.ph = 'turn'; f.turnT = f.T; for (const w of f.crowd) { w.frozen = w.frozen ?? f.T; this.blueEyes(w); }
    for (const b of f.bags) if (!b.drop) { b.drop = true; b.v.set(crand(-0.6, 0.6), 0.4, crand(-0.6, 0.6)); }
    if (typeof FightMusic !== 'undefined') FightMusic.cue('turn'); this.siren(); this.sirenLights(S);
    if (Net.guest_) return; Campaign.clock = Math.max(Campaign.clock, DAY2.TURN);
    const P = Player, z = [28, 14, 0, -12].reduce((a, q) => Math.abs(q - (P.z - 16)) < Math.abs(a - (P.z - 16)) ? q : a), H = f.halE = Enemies.spawn('brute', clamp(P.x + (P.x > 0 ? -4.5 : 4.5), -8, 8), z, { spawn: 'walk', boss: true, bossId: 'hal', leash: World.area }); // (in front of you, at the far side of the crowd: he comes through it)
    if (H) { H.cooldown = 99; if (H.fig) { H.fig.eye.material.color.set('#58bfff'); } }
    Unlocks.grant('shield'); Combat.debt = Math.max(Combat.debt, (ABILITIES.find((a) => a.id === 'shield') || { cost: 3 }).cost); // (its first use paid: the street has given no Weight yet)
    Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true);
    if (resumed) { for (const w of f.crowd) w.fig.setVisible(true); }
  },
  // every eye on the street on one frame, the club's way (club.js taken(): the eye up, the rim blue, a glow), over-bright so the bloom takes it,
  // flaring as it lights (HQ's gate, 2026-10-29: "from the play camera the blue eyes are small dots")
  blueEyes(w) { const e = w.fig && w.fig.eye; if (!e) return; e.material.color.setRGB(0.5, 1.45, 2.6); e.scale.set(2.2, 3.2, 1); if (w.fig.setRim) w.fig.setRim('#3f9bff', 1.25); if (!w.eyeG) { w.eyeG = glowSprite('#4fb4ff', 0.6, 1); w.eyeG.scale.divide(e.scale); w.eyeG.userData.s0 = w.eyeG.scale.clone(); e.add(w.eyeG); } w.eyeK = 1; },
  // the heroes' own bodies in the street's two moments: Clyde's console up before his chest while Hal's fist comes (the punch), Vee down on her
  // knees beside Hal once she's there and still (the after; her player walked her there)
  streetPose(S, e, p, dt) {
    const f = S.f, up = f.punch && !f.punch.done && e === this.clydeB(), kn = f.ph === 'talk' && f.halB && e === this.veeB() && Math.hypot(e.x - f.halB.x, e.z - f.halB.z) < 2.2 && Math.hypot(e.vx || 0, e.vz || 0) < 0.6;
    e.conK = clamp01((e.conK || 0) + (up ? dt * 8 : -dt * 3)); e.kneelK = clamp01((e.kneelK || 0) + (kn ? dt * 2.5 : -dt * 4));
    if (e.conK > 0 && e.J) { const c = e.J.neck.clone().addScaledVector(e.J.cF, 0.38).addScaledVector(e.J.cRt, -0.14).add(new V3(0, -0.14, 0)); Club.handTo(e, p, c, e.conK); Club.lookAt(e, p, c, e.conK * 0.6); }
    if (e.kneelK > 0) { blendPose(p, A.KNEEL, e.kneelK); if (f.halB) Club.lookAt(e, p, f.halB.J.head, e.kneelK); }
  },
  // the crowd as it is while he comes: still, faces turned, shoved aside where he passes
  crowdTick(S, dt) {
    const f = S.f, H = f.halE || (Net.remote && [...Net.remote.values()].find((e) => e.alive && ((e.boss && e.boss.id === 'hal') || e.bossId === 'hal')));
    for (const w of f.crowd) { if (w.gone) continue; w.vx = w.vz = 0; if (w.eyeG && w.eyeK > 0) { w.eyeK = Math.max(0, w.eyeK - dt * 1.4); w.eyeG.scale.copy(w.eyeG.userData.s0).multiplyScalar(1 + 1.8 * w.eyeK); } if (H) { const dx = w.x - H.x, dz = w.z - H.z, d = Math.hypot(dx, dz); if (d < 1.6 && d > 0.01) { w.x += dx / d * (1.6 - d) * Math.min(1, dt * 8); w.z += dz / d * (1.6 - d) * Math.min(1, dt * 8); } } }
  },
  // he swings: the street comes at you (each body the one that stood there), the rest of the taken in from both ends of the ring
  fight(S) {
    const f = S.f; if (f.ph === 'fight') return; f.ph = 'fight'; f.fightT = f.T; f.con.visible = true;
    if (!Net.guest_) {
      if (f.halE) f.halE.cooldown = 0; const hp = Net.connected ? 1.2 : 1;
      // the street comes at you as there's room (the cap), nearest first; the rest stand, blue-eyed, watching, till it's their turn
      f.wait = f.crowd.slice().sort((a, b) => Math.hypot(a.x - Player.x, a.z - Player.z) - Math.hypot(b.x - Player.x, b.z - Player.z)); f.wait.slice(0, Net.connected ? 6 : 4).forEach((w, i) => this.join(S, w, 0.8 + i * 0.4));
      const total = (Net.connected ? 30 : 20) - f.crowd.length, mix = ['ronin', 'ronin', 'gunner', 'dancer', 'caster', 'ronin', 'gunner', 'brute', 'dancer', 'caster'];
      f.q = Array.from({ length: Math.max(0, total) }, (_, i) => ({ type: mix[i % mix.length], z: i % 2 ? 46 : -46, x: crand(-8, 8) })); f.qT = 1.5;
      if (Net.connected || Partner.here) { Dialogue.asides.length = 0; Dialogue.aside([{ who: 'IMPLANT', text: `SHIELD · ${this.key('ability')} · TO YOUR PARTNER'S SIDE` }]); }
    }
  },
  // one of the street's people comes at you: the body that stood there (its walker hidden on both machines: the host's enemy replaces it)
  join(S, w, cd = 0.6) { if (w.gone) return; const f = S.f; f.wait = (f.wait || []).filter((q) => q !== w); w.gone = true; w.fig.setVisible(false); if (Net.guest_) return; const e = Cast.take(w, { leash: World.area, hpMult: Net.connected ? 1.2 : 1 }); if (e) { e.yaw = w.yaw; e.cooldown = cd; if (e.fig) e.fig.eye.material.color.set('#58bfff'); } this.send({ a: 'join', i: f.crowd.indexOf(w) }); },
  waveTick(S, dt) {
    const f = S.f, alive = Enemies.list.filter((e) => e.alive && !e.boss).length, cap = Net.connected ? 8 : 6; f.qT -= dt;
    if (!f.flyer && !f.flyQ && f.T - f.fightT > 6) { f.flyQ = true; f.q.unshift({ type: 'caster', z: Player.z - 9, x: crand(-3, 3) }); f.qT = 0; } // (the first flyer early, out of reach over the street: the rope's)
    if (f.wait.length && !(f.q.length && f.q[0].type === 'caster' && !f.flyer)) { if (f.qT <= 0 && alive < cap) { f.qT = 0.9; this.join(S, f.wait[0]); } return; }
    if (f.q.length && f.qT <= 0 && (alive < cap || (f.q[0].type === 'caster' && !f.flyer))) { f.qT = 1.4; const q = f.q.shift(), e = Enemies.spawn(q.type, q.x, q.z, { spawn: q.type === 'caster' ? 'fade' : 'walk', leash: World.area, hpMult: Net.connected ? 1.2 : 1 }); if (e && e.fig) e.fig.eye.material.color.set('#58bfff');
      if (e && q.type === 'caster' && !f.flyer) { f.flyer = true; this.send({ a: 'flyer' }); this.flyer(S); } }
  },
  // the first flyer, out of reach over the street: the rope's (Vee's; Clyde's gun reaches it anyway)
  flyer(S) { Dialogue.aside([{ who: 'IMPLANT', text: Player.hero === 'clyde' ? `OUT OF REACH · MEATHOOK IT · ${this.key('grapple')}` : `OUT OF REACH · HOOK IT · ${this.key('grapple')}` }], {}, true); },
  // the groceries: in the free hand till 18:17, then on the street, the oranges rolling
  bagTick(S, dt) {
    for (const b of S.f.bags) { const B = b.k ? this.other() : Player;
      if (!b.drop) { if (!B || !B.J || !B.J.haL) { b.g.visible = false; continue; } b.g.visible = true; b.g.position.copy(B.J.haL).y -= 0.2; b.g.rotation.y = B.yaw || 0; continue; }
      if (b.rest) continue; b.v.y -= 9.8 * dt; b.g.position.addScaledVector(b.v, dt); const gy = World.groundAt(b.g.position.x, b.g.position.z, b.g.position.y + 0.3) + 0.16;
      if (b.g.position.y <= gy) { b.g.position.y = gy; b.rest = true; b.g.rotation.z = 1.35; for (let i = 1; i < b.g.children.length; i++) { const o = b.g.children[i]; o.position.set(0.25 + i * 0.22, -0.05, crand(-0.3, 0.3)); } } } // (on its side, the oranges out across the stones)
  },
  // the console: at Clyde's left hand through the fight; Hal's third phase arms it, and his next blow at Clyde goes through it
  conTick(S, dt) {
    const f = S.f, C = this.clydeB(); if (!f.con || !f.con.visible || !C || !C.J || !C.J.haL) return; f.con.position.copy(C.J.haL); f.con.rotation.y = C.yaw || 0;
    if (f.broke || !f.conArm || Net.guest_) return; f.conT += dt; const H = f.halE; if (!H || !H.alive) return; const d = Math.hypot(H.x - C.x, H.z - C.z);
    if ((H.state === 'attack' && H.stateT > 0.4 && d < 3.4) || (f.conT > 12 && d < 6) || f.conT > 20) { this.breakCon(S); this.send({ a: 'con' }); }
  },
  // the console's beat (HQ's gate, 2026-10-29: "Clyde's console up in his hand, Hal's fist through it, sparks, held a beat at a camera that sees
  // both, then back to play"): his left hand brings it up (streetPose), Hal's right fist goes to it (Boss.pose, wrapped below), it shatters on
  // the fist's arrival; the camera from beside the two of them for 1.6 s (any input after 0.5 lets go); nobody hit meanwhile
  punchTick(S, dt) {
    const f = S.f, q = f.punch; if (!q || q.done) return; q.t += dt; const C = this.clydeB(), H = f.halE || (Net.remote && [...Net.remote.values()].find((e) => e.alive && ((e.boss && e.boss.id === 'hal') || e.bossId === 'hal')));
    if (!Net.guest_ && f.halE) { const h = f.halE; h.vx = h.vz = 0; if (C) h.yaw = Math.atan2(C.x - h.x, C.z - h.z); } Player.iframes = Math.max(Player.iframes || 0, 0.3); Player.graceUntil = Player.time + 0.3;
    if (q.t >= 0.14 && !q.hit) { q.hit = true; this.shatter(S); }
    const moved = q.t > 0.5 && (Math.hypot(...Input.stick()) > 0.3 || [...Input.pressed.values()].some((t) => t > q.at + 0.5));
    if (q.t > 1.6 || moved || !C || !H) { q.done = true; if (f.framed) { f.framed = false; Cam.cine = null; } return; }
    const M = new V3((C.x + H.x) / 2, 0, (C.z + H.z) / 2), d = new V3(H.x - C.x, 0, H.z - C.z).normalize(), sd = new V3(-d.z, 0, d.x), cp = f.con.position;
    shot(M.clone().addScaledVector(sd, 3.1).add(new V3(0, 1.55, 0)), cp.clone(), 8, -12); f.framed = true;
  },
  breakCon(S) {
    const f = S.f; if (f.broke) return; f.broke = true; f.punch = { t: 0, at: Time.real }; Prompt.cur = null; Dialogue.asides.length = 0; Player.iframes = Math.max(Player.iframes || 0, 2.4); Player.graceUntil = Player.time + 2.4; // (a story's grace, not a hit's: no flash, player.js)
    if (!Net.guest_) { const C = this.clydeB(), H = f.halE; for (const e of Enemies.list) if (e.alive && e !== H) e.cooldown = Math.max(e.cooldown, 2.4); // (the shot is 1.6 s: a beat back in play before anyone swings)
      if (H && C) { const dx = H.x - C.x, dz = H.z - C.z, d = Math.hypot(dx, dz) || 1; if (H.state === 'attack' && H.cancelAttack) H.cancelAttack(); H.cooldown = Math.max(H.cooldown, 1.6); if (d > 2.0) { H.x = C.x + dx / d * 1.6; H.z = C.z + dz / d * 1.6; } } } // (a fallback's break from further off: he's there, behind the cut)
  },
  shatter(S) {
    const f = S.f, p = f.con.position; if (typeof FightMusic !== 'undefined') FightMusic.cue('console'); f.scr.material.color.set('#0a0c10'); f.con.scale.set(1, 0.7, 1); f.con.rotation.z = 0.5; // (the music's console cut on this frame, the music session's)
    FX.sparks && FX.sparks(p.x, p.y, p.z, 18, { color: '#7adae6' }); for (let i = 0; i < 10; i++) FX.ember(p.x, p.y, p.z, { vx: crand(-3, 3), vy: crand(1, 4), vz: crand(-3, 3), life: crand(0.3, 0.7), size: 0.03, color: cpick(['#7adae6', '#e8f4ff']) });
    Sound.say('enemyHit', { pan: panOf(p.x, p.z) }); Sound.say('collapse', { pan: panOf(p.x, p.z) }); Cam.addTrauma(0.25); FX.glow && FX.glow(p.x, p.y, p.z, 1.2, '#7adae6', 0.4);
    Dialogue.aside([{ who: 'CLYDE', text: 'No—' }], {}, true); // (written; each machine its own)
  },
  // Hal down (the host's, sent): the taken go down with him; his eyes fade back to brown; then the music lets go
  halDown(S, m) {
    const f = S.f; if (f.ph === 'down' || f.ph === 'talk' || f.ph === 'take') return; f.ph = 'down'; f.downT = f.T; f.downAt = Time.real; Prompt.cur = null; if (f.punch) f.punch.done = true; f.q = []; f.halE = null; Dialogue.asides.length = 0;
    const H = f.halB = new Walker('hal', { x: m.x, y: 0, z: m.z, yaw: m.yaw, rim: '#ffb060', scale: 1.45 }); if (Cast.kind({ cast: 'hal' }, 'brute')) { H.fig.dispose(); H.stancePose = A.HAL_STANCE; H.fig = Cast.figure(H.build, { rim: '#ffb060', eyes: '#58bfff', accessories: ['servo'] }, { cast: 'hal' }, 'brute'); }
    { const e = H.fig.eye; e.material.color.setRGB(0.5, 1.45, 2.6); e.scale.set(2.2, 3.2, 1); f.halG = glowSprite('#4fb4ff', 0.5, 1); f.halG.scale.divide(e.scale); e.add(f.halG); }
    H.act = (e, out) => { const t = f.T - f.downT; copyPose(A.KNEEL, out); out.lean = (out.lean || 0) + 0.18; out.hdP = (out.hdP || 0) + 0.25; if (t > 3.4) KP.facedown(e, out, clamp01((t - 3.4) / 0.9)); }; S.kids.push(H); // (on his knees while the blue goes out of his eyes, then down: "He doesn't get up again.")
    f.mod = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.09), Lit.track(new THREE.MeshLambertMaterial({ color: '#3a3f48' }), 'color')); { const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), new THREE.MeshBasicMaterial({ color: '#58bfff' })); led.position.set(0.05, 0.03, 0); f.mod.add(led); f.led = led; } R.scene.add(f.mod); S.mesh.push(f.mod); f.mod.visible = false;
    for (let i = Enemies.corpses.length - 1; i >= 0; i--) { const c = Enemies.corpses[i]; if (Math.hypot((c.x ?? 1e3) - m.x, (c.z ?? 1e3) - m.z) < 2.5) { c.dispose(); Enemies.corpses.splice(i, 1); } } // (his body is the scene's now)
    if (!Net.guest_) Enemies.list.filter((e) => e.alive).forEach((e, i) => f.put.push({ e, at: f.T + 0.15 + i * 0.12 + crand(0, 0.2) })); // (every one of the taken, the hack gone out of them)
  },
  downTick(S, dt) {
    const f = S.f, t = f.T - f.downT, H = f.halB; for (const p of f.put) if (!p.done && f.T >= p.at) { p.done = true; if (p.e.alive) p.e.putDown([0, 0]); }
    // held on him at his eye level, a few seconds of quiet (HQ's gate: "on his knees, then down, the blue fading to brown in the eye glint"); any
    // input after 2.5 s lets go; the music lets go when the brown is in
    const k = clamp01((t - 0.9) / 2.3); if (H) { H.fig.eye.material.color.setRGB(0.5, 1.45, 2.6).lerp(_d2c.set('#6b3f22'), k); if (f.halG) { f.halG.material.color.set('#4fb4ff').lerp(_d2c.set('#7a4a2a'), k); f.halG.material.opacity = 1 - 0.75 * k; } }
    if (t >= 3.6 && !f.letgo) { f.letgo = true; if (typeof FightMusic !== 'undefined') FightMusic.cue('letgo'); }
    const moved = t > 2.5 && (Math.hypot(...Input.stick()) > 0.3 || [...Input.pressed.values()].some((q) => q > f.downAt + 2.5));
    if (H && H.J && t < 5.4 && !moved) { const fw = new V3(Math.sin(H.yaw), 0, Math.cos(H.yaw)), sd = new V3(-fw.z, 0, fw.x); if (!f.eyeY) f.eyeY = H.J.head.y; const g = clamp01((t - 3.3) / 1.0), d = 1.9 + 1.6 * g; // (a still camera at his kneeling eye level, set from his root, not his head (the head pitches into the floor), backing off and up a little as he goes down)
      shot(new V3(H.x + fw.x * d + sd.x * 0.7, f.eyeY - 0.15 + 0.35 * g, H.z + fw.z * d + sd.z * 0.7), H.J.head.clone().lerp(new V3(H.x, 0.5, H.z), g * 0.5), 4, -12); f.framed = true; }
    else if (f.framed) { f.framed = false; Cam.cine = null; }
    if (t >= 5.4 || (moved && t >= 3.6)) { f.ph = 'talk'; f.mod.visible = true; if (f.framed) { f.framed = false; Cam.cine = null; } }
  },
  // after: Vee kneels by him (solo, the other; yours to do as Vee), the talk the storyboard writes once you're beside him, then the module
  afterTick(S, dt) {
    const f = S.f, H = f.halB, P = Player, V = this.veeB(), C = this.clydeB(); if (!H) return; const neck = _d2v.copy(H.J.neck).lerp(H.J.head, 0.35); f.mod.position.copy(neck).y += 0.08; f.mod.rotation.y = H.yaw;
    f.led.material.color.set(Math.sin(f.T * 6) > 0 ? '#58bfff' : '#1a2a3a');
    const m = S.mate; if (m === V && f.ph === 'talk') { const tx = H.x + Math.sin(H.yaw + 1.6) * 0.9, tz = H.z + Math.cos(H.yaw + 1.6) * 0.9, dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz); f.mateBusy = true; if (d > 0.3) m.step(dt, dx / d * 3, dz / d * 3, 6); else { m.face(H.x, H.z, dt, 4); m.act = (e, out) => { copyPose(A.KNEEL, out); return true; }; } }
    if (m === C && f.ph === 'talk') { const tx = H.x + Math.sin(H.yaw - 1.4) * 1.3, tz = H.z + Math.cos(H.yaw - 1.4) * 1.3, dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz); f.mateBusy = true; if (d > 0.3) m.step(dt, dx / d * 2.2, dz / d * 2.2, 6); else m.face(H.x, H.z, dt, 4); } // (Clyde over, after her, the console in his hand)
    if (f.ph === 'talk' && !f.talked && !Net.guest_ && Math.hypot(P.x - H.x, P.z - H.z) < (V === P ? 2.4 : 4.5) && (m !== V || (m.act && Math.hypot(m.x - H.x, m.z - H.z) < 1.3))) { f.talked = true;
      Dialogue.talk([{ who: 'CLYDE', text: 'That was everything. Every log. Every capture.' }, { who: 'VEE', text: 'He was fine this morning. He was complaining about his wrist.' }, { who: 'CLYDE', text: 'That\'s a military-grade comms stack. Proper signal processing.' }, { who: 'CLYDE', text: 'I could read the traffic with that.' }, { who: 'VEE', text: 'Leave it.' }, { who: 'CLYDE', text: 'Vee, the console\'s gone.' }], { onDone: () => { f.ph = 'take'; f.takeT = f.T; this.send({ a: 'ph', ph: 'take' }); } }); } // (Storyboard; the third line split at its sentence for the box)
    if (f.ph !== 'take' || f.took) return;
    // "(Beat. She doesn't answer. He takes it.)": Clyde's hands, yours as Clyde (HOLD F), the other's a beat later
    if (C === P) { if (!Dialogue.offers.some((o) => o.id === 'module')) Dialogue.offer({ id: 'module', local: true, label: 'TAKE IT', near: () => f.ph === 'take' && !f.took && Math.hypot(Player.x - H.x, Player.z - H.z) < 2.2, enter: () => { this.took(S); this.send({ a: 'took' }); } }); }
    else if (m === C && f.T - f.takeT > 2.5) { const dx = H.x - m.x, dz = H.z - m.z, d = Math.hypot(dx, dz); f.mateBusy = true; if (d > 0.9) m.step(dt, dx / d * 2, dz / d * 2, 6); else { m.face(H.x, H.z, dt, 5); if (!f.reachT) f.reachT = f.T; if (f.T - f.reachT > 1.2) this.took(S); } }
  },
  took(S) {
    const f = S.f; if (f.took) return; f.took = true; f.mod.visible = false; Dialogue.drop('module'); f.mateBusy = false; if (S.mate) S.mate.act = null; Sound.say('pickup');
    if (!Net.guest_) { Campaign.clock = Math.max(Campaign.clock, DAY2.SETTLED); f.ph = 'home'; Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); this.send({ a: 'ph', ph: 'home' }); } else f.ph = 'home';
  },
  // the sirens' light (the art lane, 2026-11-09, js/day2.js on loan for it; HQ: "as light only: no gameplay, timing or wave change"; the
  // Storyboard: "Sirens all over town"): four beacons' light in from the side streets at the fight room's edges (|x| 14: among the
  // nearest lights, TownArt.lightFrame), red and blue turning on the wet stones (the town's light: a parry blacks them out with the rest); full for 15 s, gone by 25 s, the fight lit as before
  sirenLights(S) { const f = S.f; if (f.sirens) return; f.sirens = [[-14, 34], [14, 18], [-14, 2], [14, -14]].map(([x, z], i) => { const l = this.practical(S, x, 4.5, z, 15, '#000000'); l.color = new THREE.Color(0); return { l, i }; }); },
  sirenTick(S) { const f = S.f; if (!f.sirens) return; const t = f.T - f.turnT, k = clamp(1 - (t - 15) / 10, 0, 1);
    for (const s of f.sirens) { const on = Math.floor(t / 0.45 + s.i * 0.5) % 2, b = k * (0.55 + 0.45 * Math.abs(Math.sin(t * 6.3 + s.i * 1.7))); if (on) s.l.color.setRGB(2.6 * b, 0.16 * b, 0.12 * b); else s.l.color.setRGB(0.16 * b, 0.45 * b, 2.8 * b); } },
  // the sirens all over town (Storyboard, 18:17): two far off on either side, wailing (synthesized: the sound kit's own voices)
  siren() {
    const K = Sound._kit; if (!K || !K.ok || !K.ctx || typeof K.tone !== 'function') return; const t = K.now();
    for (const [pan, f0, d0] of [[-0.75, 590, 0.2], [0.65, 520, 1.1], [0.1, 460, 2.3]]) { const B = K.bus2(pan, { drive: 0, space: 0.6, world: true });
      for (let i = 0; i < 6; i++) { const s = t + d0 + i * 3.4; K.tone({ type: 'triangle', f: f0, f2: f0 * 1.5, t: s, a: 0.4, d: 1.4, fEnd: 1.6, gain: 0.02, dest: B }); K.tone({ type: 'triangle', f: f0 * 1.5, f2: f0, t: s + 1.6, a: 0.05, d: 1.6, fEnd: 1.7, gain: 0.016, dest: B }); } }
  },
  key(a) { return Club.key(a); },
  // ── the day's exits: each beat's place opens on the next once its scene is done (campaign.js's chain is the night's; Day 2's runs here) ──
  exit() {
    const b = this.beat(), S = this.scene; if (!b) return undefined; const near = Campaign.nearExit();
    if (b === 'morningFree') return near ? 'Go to the Playground' : '';
    if (b === 'yard') return S && S.f.done && near ? 'Back to the garage' : '';
    if (b === 'priest') return S && S.f.out && near ? 'Out for parts' : '';
    if (b === 'walk') return S && S.f.ph === 'home' && near ? 'Home' : '';
    if (b === 'street') return S && S.f.ph === 'home' && near ? 'Home' : '';
    return '';
  },
  travel() {
    const b = this.beat(); if (Net.connected && Partner.here && (!Campaign.nearExit(Partner) || Partner.state === 'dead')) { Campaign.say('Wait for your partner at the exit.'); return; }
    const to = b === 'morningFree' ? ['yard', DAY2.YARD] : b === 'yard' ? ['home', DAY2.GARAGE] : b === 'priest' ? ['approach', DAY2.WALK] : b === 'walk' ? ['ring', DAY2.WAVE] : b === 'street' ? ['home', Math.max(DAY2.CLOCK, Campaign.clock)] : null; if (!to) return;
    Campaign.start({ v: 1, place: to[0], stage: 5, clock: to[1], explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath });
  },

  // ── [Day 2 · 06:40] The Playground: "Their sandbox on the edge of the scrapyard, where they test their wacky experiments and sell whatever
  // doesn't explode". The pipe: Clyde throws it at Vee's back, "Her arm comes up on its own; the pipe rings off her blade. Lights out, sparks,
  // the parry." Then she throws it back without warning and his gun hand snaps up. The watchdog (the oath's mechanism, awake; never Oath.arm,
  // which is Chapter 3's): the parry pressed for the body it guards, on the frame the pipe arrives, the one parry (rule 1). Player driven: as
  // Vee you stand on the mark and look away (or he throws anyway, 10 s on); as Clyde you throw, HOLD F. After it, the yard is the campaign's
  // own Playground: sparring bodies that never hit back, all morning
  yardEnter(S) {
    // the yard's own sign, 7.5 m up over the camera (town.js): one sign, the hand-painted one (HQ's gate) — the board and its posts hidden while Day 2 is here
    for (const n of Object.values(TownStructure.nodes || {})) if (n && n.b && n.mesh && /^sign/.test(n.mat) && Math.abs((n.b.y0 + n.b.y1) / 2 - 7.5) < 1 && Math.abs((n.b.z0 + n.b.z1) / 2 - 42) < 1) { S.f.hid = [n, ...(n.supports || []).map((q) => TownStructure.nodes[q] || q)].filter((q) => q && q.mesh); for (const q of S.f.hid) { q.m0 = new THREE.Matrix4(); q.mesh.getMatrixAt(q.slot, q.m0); q.mesh.setMatrixAt(q.slot, new THREE.Matrix4().makeScale(0, 0, 0)); q.mesh.instanceMatrix.needsUpdate = true; } }
    const f = S.f; f.ph = 'mark'; f.mark = new V3(1.5, 0, 36); f.post = new V3(1.5, 0, 28.5); if (Game.banner) Game.banner.text = 'THE PLAYGROUND'; this.yardProps(S); // (south of their hand-painted sign: looking away from him, you look at it)
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 32), new THREE.MeshBasicMaterial({ color: '#ffb65c', transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(f.mark.x, World.groundAt(f.mark.x, f.mark.z) + 0.03, f.mark.z); R.scene.add(ring); S.mesh.push(ring); f.ring = ring;
    if (S.mate) { const m = S.mate; if (Player.hero === 'vee') { m.x = f.post.x; m.z = f.post.z; } else { m.x = f.mark.x + 1; m.z = f.mark.z + 1; } m.y = World.groundAt(m.x, m.z); }
    if (!Net.guest_) Dialogue.aside([{ who: 'CLYDE', text: 'Okay. Stand there. Don\'t look.' }]);
  },
  // their sandbox (the storyboard: "Half-built rigs, burn marks, a hand-painted sign", the scrapyard they've kept since they were children;
  // HQ's gate, 2026-10-28): the sign at eye level on the first rig where you come in; the burn marks in the impact system's own language,
  // its scars laid already cooled (a crater's bowl and gouges, the seam's trace); salvage piled at the edges, half-built rigs, a bench of
  // parts (two instanced draws: the boxes, the pipe); and in a corner their robot from fourteen, the montage's own model, still in pieces
  yardProps(S) {
    const add = (m) => { R.scene.add(m); S.mesh.push(m); return m; }, gy = (x, z) => World.groundAt(x, z), dummy = new THREE.Object3D(), r = ((sd) => () => (sd = (sd * 16807) % 2147483647) / 2147483647)(41);
    // the scars: Impact.scar's crater bowls and gouges, pushed cooled (t past their cooling): the experiments that went wrong
    for (const [S0, x, z, W, L, a, dep] of [[4, -2.5, 31, 0.5, 1.3, 0, 0.35], [1, 4.2, 33.5, 0.2, 1.5, 0.7, 0.25], [4, -0.6, 25.5, 0.4, 0.9, 0, 0.3], [1, 3.2, 26.2, 0.16, 1.1, -0.4, 0.2], [2, -4.8, 38, 0.2, 1.2, 0.9, 0.2]]) {
      const n = Impact.list.length; Impact.scar(S0, x, gy(x, z), z, Math.cos(a), Math.sin(a), W, L, 0.9, dep, 7 + n, 30); const q = Impact.list[Impact.list.length - 1]; if (q && Impact.list.length > n) q.t = 99; }
    Impact.dirty = true;
    // the salvage and the rigs' pipe: two instanced draws
    const boxes = [], pipes = [], box = (x, y, z, w, h, d, ry = 0) => boxes.push([x, y, z, w, h, d, ry]), pipe = (x0, y0, z0, x1, y1, z1, rr = 0.05) => pipes.push([x0, y0, z0, x1, y1, z1, rr]);
    for (const [cx, cz, n] of [[-9.5, 44, 9], [10, 46, 8], [-10.5, 30, 10], [11, 24, 7], [-9, 19, 6]]) for (let i = 0; i < n; i++) { const w = 0.5 + r() * 1.1, h = 0.35 + r() * 0.8, d = 0.5 + r() * 1.0, x = cx + (r() - 0.5) * 3, z = cz + (r() - 0.5) * 3; box(x, gy(x, z) + h / 2 + (i > n / 2 ? 0.6 + r() * 0.5 : 0), z, w, h, d, r() * 3); } // (salvage piled at the edges)
    const rig = (rx, rz, hgt, sign) => { const y = gy(rx, rz); for (const [dx, dz] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) pipe(rx + dx, y, rz + dz, rx + dx * 0.75, y + hgt, rz + dz * 0.75); pipe(rx - 0.6, y + hgt, rz - 0.45, rx + 0.6, y + hgt, rz - 0.45); pipe(rx - 0.6, y + hgt, rz + 0.45, rx + 0.6, y + hgt, rz + 0.45); if (!sign) pipe(rx, y + hgt, rz, rx + 0.25, y + hgt - 1.2, rz - 0.2, 0.12); return y; }; // (four legs, a top, a barrel hanging off it)
    const sy = rig(-2.6, 44.5, 3.0, true); rig(-4.6, 29, 2.3); rig(6.5, 38, 2.0);
    const bx = 5.2, bz = 28, by = gy(bx, bz); box(bx, by + 0.45, bz, 2.2, 0.9, 0.8); for (let i = 0; i < 6; i++) box(4.4 + i * 0.32, by + 0.98 + (i % 2) * 0.05, bz + (i % 3 - 1) * 0.18, 0.2 + (i % 3) * 0.12, 0.12 + (i % 2) * 0.1, 0.2, i * 0.7); // (the bench of parts)
    const BM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), Lit.track(new THREE.MeshLambertMaterial({ color: '#4b4540' }), 'color'), boxes.length); boxes.forEach(([x, y, z, w, h, d, ry], k) => { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(w, h, d); dummy.updateMatrix(); BM.setMatrixAt(k, dummy.matrix); BM.setColorAt(k, new THREE.Color().setHSL(0.07 + r() * 0.06, 0.18, 0.18 + r() * 0.14)); }); add(BM);
    const PM = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), Lit.track(new THREE.MeshLambertMaterial({ color: '#5d636b' }), 'color'), pipes.length); pipes.forEach(([x0, y0, z0, x1, y1, z1, rr], k) => { const a = new V3(x0, y0, z0), b = new V3(x1, y1, z1); dummy.position.copy(a).lerp(b, 0.5); dummy.quaternion.setFromUnitVectors(new V3(0, 1, 0), b.clone().sub(a).normalize()); dummy.scale.set(rr, a.distanceTo(b), rr); dummy.updateMatrix(); PM.setMatrixAt(k, dummy.matrix); }); add(PM);
    // the sign, hand-painted, on the first rig at eye level, facing whoever comes in
    const sc = document.createElement('canvas'); sc.width = 512; sc.height = 160; { const g = sc.getContext('2d'); g.fillStyle = '#c9b48c'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#a8916a'; for (let i = 0; i < 30; i++) g.fillRect(r() * 512, r() * 160, 40 + r() * 80, 2); // (a board, its grain)
      g.fillStyle = '#7a1c14'; g.font = '700 46px "Permanent Marker", "Marker Felt", Impact, sans-serif'; g.save(); g.translate(256, 64); g.rotate(-0.025); g.textAlign = 'center'; g.fillText('IF IT EXPLODES', 0, 0); g.font = '700 38px "Permanent Marker", "Marker Felt", Impact, sans-serif'; g.rotate(0.04); g.fillText("IT'S NOT FOR SALE", 6, 56); g.restore();
      g.fillStyle = 'rgba(122,28,20,0.7)'; for (const x of [96, 188, 301, 402]) g.fillRect(x, 70 + r() * 10, 3, 14 + r() * 22); } // (the paint ran)
    const stx = new THREE.CanvasTexture(sc), sign = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.81), Lit.track(new THREE.MeshBasicMaterial({ map: stx, color: '#9c8a74' }), 'color'))); sign.position.set(-2.6, sy + 3.0 + 0.45, 44.05); this.practical(S, -2.6, sy + 4.7, 42.6, 7.5, '#ffc070'); // (facing you as you come in from the gate; lit by its own work lamp, the yard's one light: the night look's practicals reach the town's surfaces, not a prop's)
    const back = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.81), Lit.track(new THREE.MeshLambertMaterial({ color: '#6e5e48' }), 'color'))); back.position.set(-2.6, sy + 3.45, 44.03); back.rotation.y = Math.PI; // (its back: the bare board)
    const lamp = add(glowSprite('#ffb65c', 1.6, 0.55)); lamp.position.set(-2.6, sy + 4.05, 44.4); S.f.signAt = new V3(-2.6, sy + 3.45, 44.05);
    // their robot from fourteen, in a corner, in the pieces Vee cut it into (prologue.js's robotBody: the montage's own parts, laid out by hand)
    const W = robotBody({ root: R.scene }), g = W.g; S.mesh.push(g); const ox = 8.6, oz = 41.5, oy = gy(ox, oz); W.eye.material.color.set('#1a1410'); // (its eye dark)
    const ch = g.children; let k = 0; const lay = (m, x, y, z, rx, ry, rz, len) => { m.position.set(ox + x, oy + y, oz + z); m.rotation.set(rx, ry, rz); if (len) m.scale.set(1, len, 1); };
    lay(ch[k++], 0, 0.42, 0, 0, 0, 1.45); lay(ch[k++], 1.1, 0.2, 0.5, 2.4, 0.4, 0.3); lay(ch[k++], 1.3, 0.28, 0.62, 0, 0, 0); // (the torso on its side, the head off, its eye)
    for (const [x, z, ry, rz, len] of [[-0.9, 0.4, 0.3, 1.5, 0.55], [-1.5, 0.9, 1.1, 1.57, 0.5], [0.6, -0.9, 2.0, 1.5, 0.55], [1.4, -1.3, 2.6, 1.57, 0.5], [-0.5, -1.0, 0.8, 1.5, 0.7], [-1.2, -1.6, 1.4, 1.57, 0.65], [0.3, 1.3, 2.9, 1.5, 0.7], [1.0, 1.6, 0.2, 1.57, 0.6]]) { const m = ch[k++]; if (m) lay(m, x, 0.09, z, 0, ry, rz, len); } // (its arms and legs where they fell)
    for (const [x, z, rz] of [[-1.9, -0.3, 0.05], [2.0, 0.8, 1.2]]) { const m = ch[k++]; if (m) lay(m, x, rz > 1 ? 0.3 : 0.05, z, 0, 0.6, rz); } // (one blade flat, one stuck up in the dirt)
    for (; k < ch.length; k++) ch[k].visible = false; // (its halo off: it's dead)
  },
  // the two bodies of the scene: Vee (the target of the first throw) and Clyde
  veeB() { return Player.hero === 'vee' ? Player : this.other(); },
  clydeB() { return Player.hero === 'clyde' ? Player : this.other(); },
  yard(S, dt) {
    const f = S.f, P = Player, V = this.veeB(), C = this.clydeB(); if (!V || !C) return; f.T = (f.T || 0) + dt;
    const m = S.mate; if (m) { // solo: the other plays their part: Clyde at his post, Vee to the mark and her back to him
      if (f.ph !== 'free') { const goal = m === C ? f.post : f.mark, dx = goal.x - m.x, dz = goal.z - m.z, d = Math.hypot(dx, dz); m.step(dt, d > 0.2 ? dx / d * 2.2 : 0, d > 0.2 ? dz / d * 2.2 : 0, 6); if (d <= 0.2) { const o = m === C ? V : C; if (m === V) m.face(m.x + (m.x - C.x), m.z + (m.z - C.z), dt, 4); else m.face(o.x, o.z, dt, 4); } } // (Vee faces away: "Don't look.")
      else this.follow(S, dt);
    }
    if (f.ring) f.ring.material.opacity = f.ph === 'mark' ? 0.55 + 0.3 * Math.sin(f.T * 4) : Math.max(0, f.ring.material.opacity - dt);
    if (f.pipe) this.pipeTick(S, dt);
    const onMark = Math.hypot(V.x - f.mark.x, V.z - f.mark.z) < 0.9;
    if (f.ph === 'mark') {
      if (onMark && !f.warned && !Net.guest_) { f.warned = true; f.markT = f.T; Dialogue.aside([{ who: 'VEE', text: 'If you throw that at my head—' }, { who: 'CLYDE', text: 'That\'s the point. Don\'t look.' }]); }
      if (C === P) { if (!Dialogue.offers.some((o) => o.id === 'throw')) Dialogue.offer({ id: 'throw', local: true, label: 'THROW', near: () => f.ph === 'mark' && Math.hypot(this.veeB().x - f.mark.x, this.veeB().z - f.mark.z) < 0.9, enter: () => this.throwPipe(S, 1) }); } // (as Clyde: your throw)
      else if (m === C && onMark && !Net.guest_) { const fw = Cam.forward(new V3()), dx = C.x - P.x, dz = C.z - P.z, dl = Math.hypot(dx, dz) || 1, away = (fw.x * dx + fw.z * dz) / dl < -0.25; if ((away && f.T - f.markT > 2.2) || f.T - f.markT > 10) this.throwPipe(S, 1); } // (as Vee alone: he throws once you've looked away, or anyway)
    }
    if (f.ph === 'talk1' && !Dialogue.cur && f.talked && !Net.guest_) { f.ph = 'back'; f.backT = f.T; this.send({ a: 'ph', ph: 'back' }); } // (the host's: the guest hears it)
    if (f.ph === 'back') { // she throws it back, without warning: yours as Vee (HOLD F), the other's otherwise
      if (V === P) { if (!Dialogue.offers.some((o) => o.id === 'throwBack')) Dialogue.offer({ id: 'throwBack', local: true, label: 'THROW IT BACK', near: () => f.ph === 'back', enter: () => this.throwPipe(S, 2) }); }
      else if (m === V && f.T - f.backT > 1.6 && !Net.guest_) this.throwPipe(S, 2);
    }
    if (f.ph === 'end' && !f.done && f.T - f.endT > 0.8) { f.done = true; f.ph = 'free'; if (!Net.guest_) Dialogue.aside([{ who: 'IMPLANT', text: 'SPARRING · THEY WON\'T HIT BACK' }], {}, true); }
    if (f.done && !Net.guest_) this.spar(S, dt);
  },
  // a pipe thrown (n 1: Clyde at Vee's back; n 2: Vee back at Clyde): a real projectile at the local body it's thrown at, the watchdog's parry
  // pressed for it on the frame it arrives; at a body that isn't yours, its flight and the one parry's look on that body (Deflect.fx's by)
  throwPipe(S, n) {
    const f = S.f; if (f.pipe || (n === 1 ? f.ph !== 'mark' : f.ph !== 'back')) return; f.ph = n === 1 ? 'thrown' : 'thrown2'; Dialogue.drop('throw'); Dialogue.drop('throwBack'); if (Net.connected) this.send({ a: 'pipe', n });
    const from = n === 1 ? this.clydeB() : this.veeB(), to = n === 1 ? this.veeB() : this.clydeB(); if (!from || !to) return;
    const h = from.J && from.J.haR ? from.J.haR : new V3(from.x, from.y + 1.4, from.z), T = 0.75, tx = to.x, ty = to.y + 1.25, tz = to.z, g = 4;
    f.pipe = { n, to, t: 0, T, from: [h.x, h.y, h.z], at: [tx, ty, tz] };
    if (to === Player) { f.pipe.p = Threats.proj({ x: h.x, y: h.y, z: h.z, vx: (tx - h.x) / T, vy: (ty - h.y) / T + 0.5 * g * T, vz: (tz - h.z) / T, grav: g, r: 0.18, kind: 'pipe', dmg: 3, weight: 'medium', life: 3, color: '#9aa2ab', size: [0.06, 0.06, 0.85] }); }
    else { const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 8), Lit.track(new THREE.MeshLambertMaterial({ color: '#9aa2ab' }), 'color')); R.scene.add(mesh); S.mesh.push(mesh); f.pipe.mesh = mesh; }
    if (typeof Sound !== 'undefined') Sound.say('whoosh', { pan: panOf(h.x, h.z) });
  },
  pipeTick(S, dt) {
    const f = S.f, q = f.pipe; q.t += dt; const u = q.t / q.T;
    if (q.p) { if (!q.pressed && q.t > q.T - 0.1) { q.pressed = true; Input.press('parry'); } if (q.p.dead || q.t > q.T + 0.6) this.pipeDone(S); return; } // (the watchdog: your arm, up on its own; you didn't press it)
    const a = q.from, b = q.at; q.mesh.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 2 * u * (1 - u) * 1.0, a[2] + (b[2] - a[2]) * u); q.mesh.rotation.set(q.t * 14, 0, q.t * 9);
    if (u >= 1 && !q.hit) { q.hit = true; const B = q.to, J = B.J, at = J ? J.haR.clone().lerp(J.neck, 0.4) : new V3(b[0], b[1], b[2]);
      const s = { kind: 'melee', weight: 'medium', x: at.x, y: at.y, z: at.z, fx: a[0], fy: a[1], fz: a[2] }, by = { def: B.def || HEROES[B.hero] || HEROES.vee, J, x: B.x, y: B.y, z: B.z, at: { x: at.x, y: at.y, z: at.z }, beamHold: 0, veinT: 0, squash() {}, groundCracks: (...g) => Player.groundCracks(...g), bolt: (...g) => Player.bolt(...g) };
      try { Deflect.fx(s, Deflect.classify(s), by); } catch (e) { console.warn('day2 pipe', e); } // (the one parry's look, on that body: its blade or its gun hand)
      if (B.act !== undefined) { const r0 = B.act; B.guardT = 0.6; B.act = (e, out) => { if ((B.guardT -= 1 / 60) <= 0) { B.act = r0; return r0 ? r0(e, out) : false; } out.rR = 0.42; out.aR = 0.9; out.yR = 0.35; out.lean = -0.05; }; } // (the other's arm up, a beat)
      q.mesh.visible = false; setTimeout(() => this.pipeDone(S), 350); }
  },
  pipeDone(S) {
    const f = S.f, q = f.pipe; if (!q || q.done) return; q.done = true; f.pipe = null;
    if (q.n === 1) { f.ph = 'talk1'; if (!Net.guest_) { f.talked = true; Dialogue.talk([{ who: 'VEE', text: 'I didn\'t do that.' }, { who: 'CLYDE', text: 'No. I did. Well. The watchdog did. It reads your threat feed and drives the arm when you can\'t.' }, { who: 'VEE', text: 'And if I\'m asleep?' }, { who: 'CLYDE', text: 'Then it drives the arm while you\'re asleep.' }, { who: 'VEE', text: 'And if I\'m—' }, { who: 'CLYDE', text: 'It runs on your reactor, not your heartbeat. It doesn\'t care.' }], { key: 'd2-pipe' }); } }
    else { f.ph = 'end'; f.endT = f.T; if (!Net.guest_) Dialogue.aside([{ who: 'CLYDE', text: 'Rude.' }, { who: 'VEE', text: 'Works both ways.' }]); if (!Net.guest_ && Campaign) { Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); } }
  },
  // the Playground's sparring bodies (HQ, 2026-10-28: "Its targets offer what the story has given you so far"): three that come at you and
  // never strike, back again a few seconds after they fall; every move you have is yours to try on them
  spar(S, dt) {
    const f = S.f; f.spar = f.spar || []; f.spar = f.spar.filter((e) => e.alive); for (const e of f.spar) e.cooldown = Math.max(e.cooldown, 5);
    f.sparT = (f.sparT ?? 0) - dt; if (f.spar.length < 3 && f.sparT <= 0) { f.sparT = 2.5; const i = f.spar.length, e = Enemies.spawn('ronin', -6 + i * 3, 30, { spawn: 'walk', leash: World.area, simple: true }); if (e) { e.cooldown = 5; f.spar.push(e); } }
  },
  net(m) {
    const S = this.scene; if (!S) return; const f = S.f;
    if (S.id === 'garage') { const K = f.cur; if (m.a === 'folk') this.folkIn(S, m.id); else if (m.a === 'job' && K) { K.ph = 'job'; K.prog = 0; } else if (m.a === 'jh' && K) K.otherHold = !!m.on; else if (m.a === 'jp' && K) { K.prog = m.p; if (K.ph !== 'job' && K.prog < 1) K.ph = 'job'; } else if (m.a === 'fout' && K) { K.ph = 'out'; Dialogue.act = null; (f.leaving = f.leaving || []).push(K); f.cur = null; } else if (m.a === 'gdone') f.doneT = f.T || 1; return; }
    if (m.a === 'pipe') { if (S.id === 'yard') this.throwPipe(S, m.n); return; }
    if (S.id === 'clock') { if (m.a === 'barr') { if (!Net.guest_) this.waitBegin(S); return; } if (m.a === 'ph' && m.ph === 'wait') { this.waitBegin(S); return; } if (m.a === 'ph' && m.ph === 'crack') { this.crack(S); return; } if (m.a === 'ph') { if (/^talk/.test(m.ph)) { f.ph = m.ph; f.phT = f.T; } else this.clockPh(S, m.ph); } else if (m.a === 'ch') f.otherHold = !!m.on; else if (m.a === 'cp') f.prog = m.p; else if (m.a === 'plugged') this.plugged(S); return; }
    if (S.id === 'street') { if (m.a === 'crowd?' && Net.host_) { this.send({ a: 'crowd', gone: f.crowd.flatMap((w, i) => w.gone ? [i] : []), ph: f.ph }); return; }
      if (m.a === 'crowd' && Net.guest_) { if (m.ph === 'fight' && f.ph !== 'fight') { this.turn(S, true); this.fight(S); } for (const i of m.gone) if (f.crowd[i]) this.join(S, f.crowd[i]); return; }
      if (m.a === 'ph') { if (m.ph === 'still') this.still(S); else if (m.ph === 'turn') this.turn(S, f.ph === 'resume'); else if (m.ph === 'fight') this.fight(S); else if (m.ph === 'take') { f.ph = 'take'; f.takeT = f.T; } else if (m.ph === 'home') f.ph = 'home'; }
      else if (m.a === 'hooked') this.hooked(S); else if (m.a === 'gave') this.gave(S); else if (m.a === 'flyer') this.flyer(S); else if (m.a === 'join') { const w = f.crowd[m.i]; if (w) this.join(S, w); } else if (m.a === 'con') this.breakCon(S); else if (m.a === 'halDown') this.halDown(S, m); else if (m.a === 'took') this.took(S); return; }
    if (S.id === 'walk') { if (m.a === 'ph') { if (m.ph === 'drift' && f.ph === 'fight') { f.ph = 'drift'; f.T = Math.max(f.T, 7); } else if (m.ph === 'down') f.ph = 'down'; else if (m.ph === 'stir') { f.ph = 'down'; this.stir(S); } else if (m.ph === 'look') this.look(S); else if (m.ph === 'roofs') this.roofs(S); }
      else if (m.a === 'roof') this.slope(S); else if (m.a === 'slide') Unlocks.grant('slide'); else { const K = f.cur; if (m.a === 'job' && K) { K.ph = 'job'; K.prog = 0; } else if (m.a === 'jh' && K) K.otherHold = !!m.on; else if (m.a === 'jp' && K) { K.prog = m.p; if (K.ph !== 'job' && K.prog < 1) K.ph = 'job'; } else if (m.a === 'fout' && K) { K.ph = 'out'; Dialogue.act = null; } } return; }
    if (S.id === 'priest' && m.a === 'ph') { if (m.ph === 'ptalk' && f.ph === 'in') { f.ph = 'talk'; f.priest.x = f.door.x; f.priest.z = f.door.z; this.toDoor(S); } else if (m.ph === 'pleave') f.ph = 'leave'; return; }
    if (m.a === 'ph' && m.ph === 'back') { if (S.id === 'yard' && f.ph === 'talk1') { f.ph = 'back'; f.backT = f.T || 0; } return; }
    if (m.a === 'ph') { if (m.ph === 'news' && f.ph !== 'news') { f.ph = 'news'; f.newsT = f.T; } else if (m.ph === 'eyes' && f.ph !== 'eyes') this.eyesBegin(S); else if (m.ph === 'out') this.out(S); else if (m.ph === 'talk' || m.ph === 'talk2' || m.ph === 'talk3') { f.ph = m.ph; f.given = true; } }
    else if (m.a === 'eh') f.otherHold = !!m.on; else if (m.a === 'ep') f.prog = m.p;
  },
};
// Day 2's places are the campaign's (campaign.js keeps only Chapter 1's outside exploring: its clean() refused the yard and started a new game);
// cleaned as an exploring save, then kept as the story's, as story.js does for Pod Row
{ const c0 = Campaign.clean; Campaign.clean = function (s) { if (s && ['yard', 'ring'].includes(s.place) && !s.explore && s.clock >= DAY2.MORNING) { const r = c0.call(this, { ...s, explore: true }); return r && { ...r, explore: false }; } return c0.call(this, s); }; }
// the day's objectives (written) and its exits: home's door out to the Playground once the morning is over (campaign.js has home a dead end)
{ const o0 = Campaign.objective; Campaign.objective = function () { const b = Day2.beat(); if (b === 'morning') return ''; if (b === 'clock') return Day2.scene && Day2.scene.f.ph === 'free' ? 'Midnight seventeen. Hold the house: barricade the door.' : ''; if (b === 'morningFree') return 'The Playground. Test the thing.'; if (b === 'street') { const f = Day2.scene && Day2.scene.f, ph = f && f.ph; return ph === 'walk' ? (f.gave && !f.hooked && Player.hero === 'vee' ? 'The bridge. Use the hook.' : 'Home, across the ring.') : ph === 'fight' ? 'Survive.' : ph === 'talk' ? 'Hal.' : ph === 'home' ? 'Home.' : ''; } if (b === 'walk') { const f = Day2.scene && Day2.scene.f, ph = f && f.ph; return ph === 'roofs' ? 'Off the street. Up the stairs, over the roofs.' : ph === 'home' ? 'Home. Down the Long Streets.' : ph === 'look' ? '' : ph === 'down' ? 'The man on the ground.' : 'The square.'; } if (b === 'priest') { const f = Day2.scene && Day2.scene.f; return f && f.out ? 'Parts from the ring market. Then home.' : f && f.ph === 'in' ? 'Someone\'s at the door.' : ''; } if (b === 'garage') { const f = Day2.scene && Day2.scene.f; return f && f.cur && f.cur.ph !== 'out' ? `Serve ${Day2.FOLK[f.cur.id].name === 'OLD TOBIAS' ? 'Old Tobias' : Day2.FOLK[f.cur.id].name[0] + Day2.FOLK[f.cur.id].name.slice(1).toLowerCase()}.` : 'The garage is open.'; } if (b === 'yard') { const f = Day2.scene && Day2.scene.f; return f && f.done ? 'The Playground is yours. The garage opens at 09:30.' : Player.hero === 'vee' ? 'Stand on the mark. Don\'t look.' : 'Throw the pipe at her back.'; } return o0.call(this); }; } // (written)
{ const a0 = Campaign.action; Campaign.action = function () { const r = Day2.exit(); return r !== undefined ? r : a0.call(this); }; }
// the guest's press arrives at the host as Campaign.travel (net.js, 'campaignUse'): on Day 2 it goes where Day 2's exits go, gated as the
// host's own press is (a third-party review, 2026-10-30: the guest at the Playground's exit took both to the Lower Ring and saved it there)
{ const t0 = Campaign.travel; Campaign.travel = function () { const r = Day2.exit(); if (r === undefined) return t0.apply(this, arguments); if (r) Day2.travel(); }; }
{ const u0 = Campaign.use; Campaign.use = function () { const r = Day2.exit(); if (r === undefined) return u0.call(this); if (!r || Game.mode !== 'campaign' || Game.state !== 'play' || Player.state === 'dead') return; if (Net.guest_) { Net.send('ev', { t: 'campaignUse' }); return; } Day2.travel(); }; }
// the worker's hands ride each hero's own pose hook (as club.js's do)
for (const id of Object.keys(HEROES)) { const H = HEROES[id], p0 = H.pose; H.pose = function (e, pose, dt) { if (p0) p0.call(this, e, pose, dt); if (e === Player) Day2.workPose(e, pose, dt); }; }
// the day's ticks ride the prologue's (every frame), its messages the prologue's channel ('pro', k 'd2'); its held moments are its own cutscene
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Day2.tick(dt); } catch (e) { console.warn('day2', e); } return t0.call(this, dt); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'd2') { Day2.net(m); return; } return n0.call(this, m); }; }
{ const c0 = Cutscene.tick; Cutscene.tick = function (dt) { if (Day2.scene && Day2.scene.f.held) { Cam.update(dt, null); World.update(dt, 0.3); FX.update(dt, dt); FX.realTick(dt); Time.real += dt; return; } return c0.call(this, dt); }; }
// Hal's fight (the street's): his third phase (n 2, the grab's) arms the console; his kill is the end of it, and the taken go down with him
Boss.on('hal', 2, () => { const S = Day2.scene; if (S && S.id === 'street') { S.f.conArm = true; S.f.conT = 0; } });
{ const k0 = Game.onEnemyKilled; Game.onEnemyKilled = function (e) { const r = k0.apply(this, arguments); try { const S = Day2.scene; if (S && S.id === 'street' && !Net.guest_ && e && e.boss && e.boss.id === 'hal') { const m = { x: e.x, z: e.z, yaw: e.yaw }; Day2.halDown(S, m); Day2.send({ a: 'halDown', ...m }); } } catch (err) { console.warn('day2 hal', err); } return r; }; }
// HQ, 2026-10-29 (the playthrough's #1: the ring's old exit to the Outer Works, which clean() refuses, started New Game and saved over Day 2,
// the oath and every unlock): a story move to a place clean() refuses stays where it is and keeps the last good save; a save clean() would
// refuse is never written. Every chapter to come is protected by it (a place not built yet is a place clean() refuses)
{ const s0 = Campaign.start; Campaign.start = function (saved = null, exploreId = null) { if (saved && !exploreId && Game.mode === 'campaign' && !this.clean({ oath: this.oath, got: this.got.slice(), fresh: this.fresh.slice(), ...saved })) { console.warn('campaign: refused a move to', saved.place, '(not a story place yet); the last good save is kept'); this.say('That way isn\'t open yet.'); return; } return s0.apply(this, arguments); }; }
{ const v0 = Campaign.save; Campaign.save = function () { if (!this.explore && !this.clean(this.data())) { console.warn('campaign: refused to save', this.place, '(clean() refuses it); the last good save is kept'); return; } return v0.apply(this, arguments); }; }
// Clyde's HUD with the module's traffic, on the HUD canvas (the dialogue's way: in every capture, and the phone's too)
{ const d0 = HUD.draw; HUD.draw = function () { const r = d0.apply(this, arguments); try { Day2.trafficDraw(); } catch (e) { console.warn('traffic', e); } return r; }; }
// Hal's fist through the console (the street's punch beat): his right hand to it on the frame the beat begins (boss.js's own reach)
{ const p0 = Boss.pose; Boss.pose = function (e, p, dt) { p0.call(this, e, p, dt); const S = Day2.scene, q = S && S.id === 'street' && S.f.punch; if (!q || q.done || q.t > 0.9 || e.remote || !e.boss || e.boss.id !== 'hal') return; bossReach(e, p, S.f.con.position, 'R', clamp01(q.t / 0.12)); }; }
