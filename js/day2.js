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
    if (p === 'yard' && c >= DAY2.YARD - 600 && c < DAY2.GARAGE) return 'yard';
    return null;
  },
  other() { const S = this.scene; return Net.connected && Partner.here ? Partner : S && S.mate; },
  mate(S) { if (Net.connected || S.mate) return; const o = Player.hero === 'clyde' ? 'vee' : 'clyde', P = Player; S.mate = new Kid(o, 'adult', { x: P.x + 1, y: P.y, z: P.z + 0.6, yaw: P.yaw, world: true }); S.kids.push(S.mate); },
  enter(id) {
    this.leave(); const S = this.scene = { id, t: 0, serial: Campaign.serial, kids: [], mesh: [], f: {} };
    if (id === 'morning' || id === 'morningFree') this.homeProps(S);
    if (id === 'morning') this.morningEnter(S); else this.mate(S);
    if (id === 'yard') this.yardEnter(S);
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
    if (id === 'morning') this.morning(S, dt); else if (id === 'yard') this.yard(S, dt); else this.follow(S, dt);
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
  // ── the day's exits: each beat's place opens on the next once its scene is done (campaign.js's chain is the night's; Day 2's runs here) ──
  exit() {
    const b = this.beat(), S = this.scene; if (!b) return undefined; const near = Campaign.nearExit();
    if (b === 'morningFree') return near ? 'Go to the Playground' : '';
    if (b === 'yard') return S && S.f.done && near ? 'Back to the garage' : '';
    return '';
  },
  travel() {
    const b = this.beat(); if (Net.connected && Partner.here && (!Campaign.nearExit(Partner) || Partner.state === 'dead')) { Campaign.say('Wait for your partner at the exit.'); return; }
    const to = b === 'morningFree' ? ['yard', DAY2.YARD] : b === 'yard' ? ['home', DAY2.GARAGE] : null; if (!to) return;
    Campaign.start({ v: 1, place: to[0], stage: 5, clock: to[1], explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath });
  },

  // ── [Day 2 · 06:40] The Playground: "Their sandbox on the edge of the scrapyard, where they test their wacky experiments and sell whatever
  // doesn't explode". The pipe: Clyde throws it at Vee's back, "Her arm comes up on its own; the pipe rings off her blade. Lights out, sparks,
  // the parry." Then she throws it back without warning and his gun hand snaps up. The watchdog (the oath's mechanism, awake; never Oath.arm,
  // which is Chapter 3's): the parry pressed for the body it guards, on the frame the pipe arrives, the one parry (rule 1). Player driven: as
  // Vee you stand on the mark and look away (or he throws anyway, 10 s on); as Clyde you throw, HOLD F. After it, the yard is the campaign's
  // own Playground: sparring bodies that never hit back, all morning
  yardEnter(S) {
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
    const sign = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.81), Lit.track(new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(sc) }), 'color'))); sign.position.set(-2.6, sy + 3.0 + 0.45, 44.05); // (facing you as you come in from the gate)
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
    if (m.a === 'pipe') { if (S.id === 'yard') this.throwPipe(S, m.n); return; }
    if (m.a === 'ph' && m.ph === 'back') { if (S.id === 'yard' && f.ph === 'talk1') { f.ph = 'back'; f.backT = f.T || 0; } return; }
    if (m.a === 'ph') { if (m.ph === 'news' && f.ph !== 'news') { f.ph = 'news'; f.newsT = f.T; } else if (m.ph === 'eyes' && f.ph !== 'eyes') this.eyesBegin(S); else if (m.ph === 'out') this.out(S); else if (m.ph === 'talk' || m.ph === 'talk2' || m.ph === 'talk3') { f.ph = m.ph; f.given = true; } }
    else if (m.a === 'eh') f.otherHold = !!m.on; else if (m.a === 'ep') f.prog = m.p;
  },
};
// Day 2's places are the campaign's (campaign.js keeps only Chapter 1's outside exploring: its clean() refused the yard and started a new game);
// cleaned as an exploring save, then kept as the story's, as story.js does for Pod Row
{ const c0 = Campaign.clean; Campaign.clean = function (s) { if (s && ['yard', 'ring'].includes(s.place) && !s.explore && s.clock >= DAY2.MORNING) { const r = c0.call(this, { ...s, explore: true }); return r && { ...r, explore: false }; } return c0.call(this, s); }; }
// the day's objectives (written) and its exits: home's door out to the Playground once the morning is over (campaign.js has home a dead end)
{ const o0 = Campaign.objective; Campaign.objective = function () { const b = Day2.beat(); if (b === 'morning') return ''; if (b === 'morningFree') return 'The Playground. Test the thing.'; if (b === 'yard') { const f = Day2.scene && Day2.scene.f; return f && f.done ? 'The Playground is yours. The garage opens at 09:30.' : Player.hero === 'vee' ? 'Stand on the mark. Don\'t look.' : 'Throw the pipe at her back.'; } return o0.call(this); }; } // (written)
{ const a0 = Campaign.action; Campaign.action = function () { const r = Day2.exit(); return r !== undefined ? r : a0.call(this); }; }
{ const u0 = Campaign.use; Campaign.use = function () { const r = Day2.exit(); if (r === undefined) return u0.call(this); if (!r || Game.mode !== 'campaign' || Game.state !== 'play' || Player.state === 'dead') return; if (Net.guest_) { Net.send('ev', { t: 'campaignUse' }); return; } Day2.travel(); }; }
// the day's ticks ride the prologue's (every frame), its messages the prologue's channel ('pro', k 'd2'); its held moments are its own cutscene
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Day2.tick(dt); } catch (e) { console.warn('day2', e); } return t0.call(this, dt); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'd2') { Day2.net(m); return; } return n0.call(this, m); }; }
{ const c0 = Cutscene.tick; Cutscene.tick = function (dt) { if (Day2.scene && Day2.scene.f.held) { Cam.update(dt, null); World.update(dt, 0.3); FX.update(dt, dt); FX.realTick(dt); Time.real += dt; return; } return c0.call(this, dt); }; }
