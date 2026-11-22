// ─── Counterstance · the intro's end: the street with Rafe, home and the oath (CS-030, 2026-10-26) ─────────────────────────────────────
// Storyboard.md, Chapter 1: "The Street": "Running, they turn a corner straight into a few friends strolling through town, Rafe among them, a
// bag over his shoulder, heading toward the port. With no way to explain what just happened, Clyde and Vee act normal, say hello, and walk
// home." "Home": "At home they hold each other and finally fall apart ... Clyde has an idea: a system in each other's bodies that is always
// ready to defend the other ... They build it that night. The introduction, the first half hour, ends here."
// HQ, 2026-10-26: the street is walked, the home entered, the oath the one held moment (rule 6); an aside never blocks play, a talk is entered
// by the player's hold (js/dialogue.js). The street is a place of its own between the club and home (Pod Row on the map: their street,
// the descent's and the walk home's), built from the town's own pieces (town.js), so it is the game's world, its look, its physics.
// The lines marked (written) below are not in the storyboard: written in its voice for the user to read (STORY.md's standards: plain; the
// oath "plain code still running, not love"; nothing of Rafe's sale said, only his bag and the port).
'use strict';

// ── the place: Pod Row, between the club and home (the town plan: dev/maps/tombaugh-places.js 'home') ──
{ const i = TOMBAUGH.findIndex((p) => p.id === 'club'); if (i >= 0 && !TOMBAUGH.some((p) => p.id === 'podrow')) { TOMBAUGH[i].next = 'podrow'; TOMBAUGH.splice(i + 1, 0, { id: 'podrow', name: 'Pod Row', chapter: 'THE CLUB', kind: 'campaign', size: [40, 150], start: [0, 66], exit: [0, -68], gateStyle: 'shutter', next: 'home', note: 'Their street. Walk home.', clock: 88200 }); } }
TownArt.podrow = function (G, L) { // (its own name: TownArt.street builds the other places' streets)
  let sd = 13; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  // the pods: stacked on their sides either side of the street, each stack on a plinth (the plinths are what you collide with), a porthole lit in some
  for (const sx of [-1, 1]) for (let z = 66; z > -66; z -= 11) {
    if (sx > 0 && z < 0 && z > -16) continue; // (the corner: the alley Rafe's friends come out of)
    const x = sx * (15.5 + r() * 1.5), base = this.box(x, 1.4, z, 6, 2.8, 7.4, 'dark'); const n = 1 + Math.floor(r() * 2); // (two high at most, every 11 m: the phone's frame, 2026-10-26)
    for (let k = 0; k < n; k++) { const y = 4.3 + k * 3.1, p = this.cyl(x + (r() - 0.5) * 0.6, y, z + (r() - 0.5), 1.5, 7.2, k % 2 ? 'stone' : 'dark', false, { rx: Math.PI / 2, supports: [base] });
      if (r() < 0.55) this.box(x - sx * 1.52, y + (r() - 0.5) * 0.4, z + (r() - 0.5) * 4, 0.06, 0.62, 0.62, r() < 0.85 ? 'amber' : 'blue', false, { supports: [p] }); }
    if (r() < 0.5) this.box(x - sx * 3.02, 1.1, z + (r() - 0.5) * 3, 0.06, 1.9, 1.0, 'dim', false, { supports: [base] }); // (a lit door)
    // lived in (CS-029, HQ 2026-10-30, the bar for every place): a ladder up to the pod, a mailbox at the plinth, a dish on the top pod
    { const lx = x - sx * 3.15, lz = z + 2.6; for (const dz of [-0.25, 0.25]) this.box(lx, 2.9 + n * 1.5, lz + dz, 0.05, 5.8, 0.05, 'dark', false, { supports: [base] }); for (let y = 0.4; y < 5.6; y += 0.45) this.box(lx, y, lz, 0.05, 0.04, 0.5, 'dark', false, { supports: [base] }); }
    this.box(x - sx * 3.15, 1.05, z - 2.6, 0.4, 0.5, 0.3, 'dark', false, { supports: [base] }); if (r() < 0.6) this.cyl(x, 4.3 + n * 3.1, z + 2, 0.7, 0.06, 'dark', false, { rz: sx * 0.9, supports: [base] });
  }
  // the alley at the corner, its far end walled; lamps strung across the street on cables, a little light each
  this.box(26, 3, -8, 2, 6, 16, 'dark'); this.box(19, 1.4, -1.2, 9, 2.8, 1, 'dark'); this.box(19, 1.4, -14.8, 9, 2.8, 1, 'dark');
  for (let z = 52; z > -60; z -= 16) { this.box(0, 7.2, z, 30, 0.04, 0.04, 'metal', false); for (const x of [-7, 0, 7]) this.box(x, 6.9, z, 0.3, 0.3, 0.3, 'amber', false); this.pool(0, 0.045, z, 5, '#e3b982'); } // (one wide pool a cable, not one a lamp: the pools are drawn over each other, the phone's cost)
  this.sign('POD ROW', 0, 6.2, 60, 9, 1.3, '#ffc779', Math.PI); this.sign('THE LANTERNS', -12, 3.4, 68, 7, 1, '#ff5a8c', Math.PI);
  // laundry strung across between the stacks, the street's other overhead; their garage at the street's end, the way home (its roller door the
  // exit: TownArt.exitGate) under VEE + CLYDE / REPAIRS, the street's landmark from the club's corner; neighbours out, away from Rafe's corner
  for (const z of [44, 18, -30, -50]) { const y = 5.6; this.beam([-12, y + 0.4, z], [12, y + 0.2, z + 2], 0.02, 'dark'); for (let i = 0; i < 7; i++) { const t = (i + 1) / 8, cx = -12 + 24 * t; this.box(cx, y - 0.25 + 0.4 * (1 - 4 * t * (1 - t)) * 0, z + 2 * t, 0.5 + (i % 3) * 0.2, 0.7, 0.04, 'dark', false); } }
  { const g = this.box(0, 7.4, -69.2, 12, 6, 1, 'dark', false); this.sign('VEE + CLYDE / REPAIRS', 0, 8.6, -68.6, 11, 1.4, '#ffc779', 0, false, g); this.glowAt(0, 8, -66.5, 8, '#ffc779', g); }
  TownFolk.add(-11.8, 40, Math.PI / 2, { kind: 'gunner' }); TownFolk.add(12.2, 28, -Math.PI / 2, { kind: 'dancer' }); TownFolk.add(-11.5, -38, Math.PI / 2, { kind: 'ronin' }); TownFolk.add(-4, 30, Math.PI, { kind: 'dancer', walk: [-4, -40] });
  this.tower(-26, -40, 12, 30, 22, '', 'stone'); this.tower(28, 36, 12, 30, 18, '', 'stone');
};
// a save made on Pod Row is kept (campaign.js keeps only the chapter's places outside exploring); its objective; the night before Day 2
{ const c0 = Campaign.clean; Campaign.clean = function (s) { if (s && s.place === 'podrow' && !s.explore) { const r = c0.call(this, { ...s, explore: true }); return r && { ...r, explore: false }; } return c0.call(this, s); }; }
{ const o0 = Campaign.objective; Campaign.objective = function () { if (!this.explore && this.place === 'podrow') return 'Walk home. Act normal.'; if (!this.explore && Story.night()) return Story.oathDone ? '' : 'Home.'; return o0.call(this); }; }

// the place card and the HUD's heading say the place's own chapter (campaign.js wrote CHAPTER 1 · THE CLUB on every place: the morning at home
// read as the club, HQ's gate 2026-10-26); the chapters are Storyboard.md's
const CHAPTERS = ['THE CLUB', 'MORNING', 'THE CLOCK', 'INSIDE THE HEART', 'OUR CUSTOMERS', 'THE LAST DANCE', 'THE OATH'];
// the chapter is the story's hour, not the place's (the playthrough's #5, 2026-10-29: 12:17 on the Long Streets carded THE CLUB, 18:00 in the
// ring MORNING's place card by luck): the first night is Chapter 1, Day 2 to 20:40 Chapter 2, from 20:40 Chapter 3 (Storyboard's headings);
// a place of a later chapter keeps its own
Campaign.chapterText = function () { const t = this.clock, own = this.def.chapter, c = t < 108000 ? 'THE CLUB' : t < 160800 ? 'MORNING' : ['THE CLUB', 'MORNING'].includes(own) ? 'THE CLOCK' : own, n = CHAPTERS.indexOf(c) + 1; return n ? `CHAPTER ${n} · ${c}` : c; }; // (was: home at night is still Chapter 1's: the oath)
// every arrival is a new scene (the playthrough's restores, 2026-10-29: a save loaded in the place you're in, or a retry, brings back the same
// serial, so a scene keyed on it went on as it was: the club's find restored to the old beat, empty): Campaign.entry counts the arrivals
{ const e0 = Campaign.enter; Campaign.enter = function (s) { this.entry = (this.entry || 0) + 1; const r = e0.call(this, s); this.stamp = `${this.place}${this.explore ? 'x' : ''}@${Math.round((s && s.clock) ?? this.clock ?? 0)}`; if (!this.explore && Game.banner && Game.mode === 'campaign') { Game.banner.over = Story.over(); Story.clockSeen = this.clock; } return r; }; }
{ const u0 = Campaign.updateUI; Campaign.updateUI = function () { u0.call(this); if (this.el && !this.el.hidden && !this.explore) { const h = this.el.querySelector('.cp-heading'); h.textContent = h.textContent.replace(/^CHAPTER 1/, this.chapterText().split(' · ')[0]); } }; }

// the exit in co-op: the partner judged with a step's room (the playthrough's #15: both on the exit, the host's first press refused, "Wait for your
// partner", because the host sees the partner where the link last put them, a beat behind)
{ const n0 = Campaign.nearExit, at = (e, x, y, z) => Math.hypot(x - e[0], z - e[1]) < 4.5 && (y || 0) >= World.floorY - 0.1 && (y || 0) < 8; Campaign.nearExit = function (p = Player) { if (typeof Partner !== 'undefined' && p === Partner && Net.connected) { const e = this.def.exit, n = p.net; if (p.state === 'dead') return false; if (at(e, p.x, p.y, p.z) || (n && n.x != null && at(e, n.x, n.y, n.z))) { this.partnerAt = { T: Time.real, place: this.place }; return true; } return !!(this.partnerAt && this.partnerAt.place === this.place && Time.real - this.partnerAt.T < 1.0); } return n0.call(this, p); }; } // (the one test for "Wait for your partner at the exit." (campaign.js's use() and day2.js's): the partner where the link last put them, or there within the last second, counts: the playthrough's #15, both on the exit and the first press refused, the smoothed body still a step behind)

// one voice teaches in the story: the implant's (the playthrough's #7, 2026-10-29: the arcade's tips, "BARRAGE — parry only the FIRST shot.",
// "That was one decision.", fired beside the implant's lessons). The arcade's are the ones shown once by a key (hud.js Prompt); the story's
// own prompts have none, and stay
{ const p0 = Prompt.show; Prompt.show = function (text, o = {}) { if (typeof Prologue !== 'undefined' && Prologue.live && Prologue.montage) { if (!(o && o.key)) Story.tipLater = [text, o]; return; } if (o && o.key && typeof Game !== 'undefined' && ((Game.mode === 'campaign' && !Campaign.explore) || (typeof Prologue !== 'undefined' && Prologue.live))) return; return p0.call(this, text, o); }; }

// the walk to the club's lines (campaign.js CLUB_WALK_LINES, said as the old line under the objective) go in the dialogue box as asides on the
// way: CS-031's second use (HQ, 2026-10-26). Campaign.say's other words (what happens: "The eyes in the crowd turn blue.") stay where they were
{ const s0 = Campaign.say; Campaign.say = function (text, seconds) { const m = typeof text === 'string' && /^(VEE|CLYDE): (.+)$/.exec(text); if (m && !this.explore && Game.mode === 'campaign') { Dialogue.aside([{ who: m[1], text: m[2] }]); this.dialogue = ''; this.lineT = Math.max(this.lineT || 0, 1.4 + m[2].length * 0.055); return; } return s0.call(this, text, seconds); }; } // (the line's own time still passes before the next is said)

// a townsperson who walks: the old ink body (Extra), moved like the children (prologue.js kidPose and Kid's step)
class Walker extends Extra {
  constructor(build, o) { super(build, o); Object.assign(this, { vx: 0, vz: 0, runPhase: 0, sway: 0, walk: 1.3, run: 1.3, bounds: null, world: true, act: null, post: null, lookAt: null, age: 'adult' }); this.anim.setProc(kidPose, 0.001); }
  step(dt, wx, wz, acc) { Kid.prototype.step.call(this, dt, wx, wz, acc); }
  face(x, z, dt, k) { Kid.prototype.face.call(this, x, z, dt, k); }
}

const Story = {
  scene: null, oathDone: false,
  night() { return Game.mode === 'campaign' && Campaign.place === 'home' && !Campaign.explore && Campaign.clock < 100000; },
  send(o) { if (Net.connected) Net.send('ev', { t: 'pro', k: 'st', ...o }); },
  // the other one: your partner in co-op, or, solo, the other hero walking beside you (a body of the prologue's, grown)
  other() { const S = this.scene; if (Net.connected && Partner.here) return Partner; return S && S.mate; },
  mate(S) { if (Net.connected || S.mate) return; const o = Player.hero === 'clyde' ? 'vee' : 'clyde', P = Player; S.mate = new Kid(o, 'adult', { x: P.x + 1, y: P.y, z: P.z + 0.6, yaw: P.yaw, world: true }); S.kids.push(S.mate); },
  follow(S, dt) { const k = S.mate; if (!k || S.held) return; const P = Player, rx = -Math.cos(P.yaw), rz = Math.sin(P.yaw), tx = P.x + rx * 0.8 - Math.sin(P.yaw) * 0.3, tz = P.z + rz * 0.8 - Math.cos(P.yaw) * 0.3, dx = tx - k.x, dz = tz - k.z, d = Math.hypot(dx, dz), v = Math.min(5.5, d * 2.5);
    k.step(dt, d > 0.15 ? dx / d * v : 0, d > 0.15 ? dz / d * v : 0, 6); if (d < 0.4) k.face(k.x + Math.sin(P.yaw), k.z + Math.cos(P.yaw), dt, 4); },
  enter(id) {
    this.leave(); const S = this.scene = { id, t: 0, kids: [], extras: [], mesh: [], f: {} }; this.mate(S);
    if (id === 'street') {
      // Rafe and two friends, strolling out of the alley at the corner and up the street toward the port road; the bag over his shoulder
      // on the cast (CS-191, 2026-11-04): Rafe in his own body (the depot's jacket, the satchel on its strap, so no box bag), his friends two of
      // the street's own people, each on their own rig
      const castOn = !!Cast.actor('rafe'), pal = (i) => { const sd = Cast.local(60 + i), W = castTownsfolk(sd); return { sd, W }; };
      const f = S.f; f.group = [['gunner', '#e0d2c0', 13, -6.4], ['dancer', '#d8c4d0', 14.2, -8.6], ['player', '#c8d4e0', 12.6, -9.4]].map(([b, rim, x, z], i) => {
        const T = castOn && i ? pal(i) : null, w = new Walker(castOn ? (i ? T.W.build : 'rafe') : b, { x, y: 0, z, yaw: -Math.PI / 2, rim, scale: T ? T.W.scale : 1 }); S.extras.push(w);
        if (castOn) { w.fig.dispose(); w.stancePose = A.CAST_REST; w.fig = i ? new CastFigure(BUILD[T.W.build], { cast: 'townsfolk', castOpts: { seed: T.sd }, rim: '#e8e0d8', eyes: '#e8e0d8', weapon: 'none' }) : new CastFigure(BUILD.rafe, { cast: 'rafe', rim, eyes: '#e8e0d8', weapon: 'none' }); }
        return w; });
      // his bag: a satchel at the hip, the strap across his chest to the far shoulder, in his own body's ink (its rim), so it reads at a talk's
      // distance (HQ's gate, 2026-10-26: the storyboard's plant for the port, "a bag at his feet, two printed tickets")
      f.rafe = f.group[0]; f.phase = 'out'; if (!castOn) { const ink = f.rafe.fig.mat, bag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.14), ink), flap = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.12, 0.15), f.rafe.fig.backMat || ink), strap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6), ink);
      flap.position.y = 0.11; flap.position.z = 0.006; bag.add(flap); R.scene.add(bag); R.scene.add(strap); S.mesh.push(bag, strap); f.bag = bag; f.strap = strap; }
      Dialogue.aside([{ who: Player.hero === 'clyde' ? 'VEE' : 'CLYDE', text: 'Walk. Don\'t run.' }, { who: Player.hero === 'clyde' ? 'CLYDE' : 'VEE', text: 'Act normal.' }]); // (written)
    }
  },
  leave() { const S = this.scene; if (!S) return; this.scene = null; for (const k of S.kids) k.dispose(); for (const x of S.extras) x.dispose(); for (const m of S.mesh) { if (m.parent) m.parent.remove(m); if (m.geometry) m.geometry.dispose(); } Dialogue.reset(); if (S.ui && !this.oathDone) ProUI.show(false); if (S.f.held) Cam.cine = null; }, // (after the oath the black stays up over the cut to the morning: tick's tail lifts it)
  tail: 0,
  tick(dt) {
    if (this.tail > 0) { this.tail -= dt; if (this.tail <= 0) { ProUI.fade(0); ProUI.set('.pu-stamp', ''); this.oathDone = false; this.hideT = 1; } } else if (this.hideT > 0) { this.hideT -= dt; if (this.hideT <= 0) ProUI.show(false); }
    const id = Game.mode === 'campaign' && !Campaign.explore ? (Campaign.place === 'podrow' ? 'street' : this.night() ? 'home' : null) : null;
    if (!id) { if (this.scene) this.leave(); return; }
    if (!this.scene || this.scene.id !== id || this.scene.serial !== Campaign.entry) { this.enter(id); this.scene.serial = Campaign.entry; }
    const S = this.scene; S.t += dt; if (Game.state === 'play') this.follow(S, dt);
    if (id === 'street') this.street(S, dt); else this.home(S, dt);
    for (const k of S.kids) k.update(dt); for (const x of S.extras) x.update(dt);
  },
  // ── the street: they meet at the corner; HOLD F · SAY HELLO, or walk on (they call after you) ──
  street(S, dt) {
    const f = S.f, P = Player, R0 = f.rafe, me = P.hero === 'clyde' ? 'CLYDE' : 'VEE', you = me === 'CLYDE' ? 'VEE' : 'CLYDE';
    if (f.bag) { const J = R0.J, out = new V3().subVectors(J.hpL, J.hip).setY(0).normalize(); f.bag.position.copy(J.hpL).addScaledVector(out, 0.17).add(new V3(0, 0.1, 0)).addScaledVector(J.cF, -0.02); f.bag.rotation.set(0, R0.yaw, 0);
      const top = f.bag.position.clone().add(new V3(0, 0.16, 0)), sh = J.shR.clone().addScaledVector(J.cF, 0.05).add(new V3(0, 0.04, 0)), mid = top.clone().lerp(sh, 0.5).addScaledVector(J.cF, 0.11); // (across the chest: bowed out over it)
      placeBetween(f.strap, top, sh); f.strap.position.copy(mid); f.strap.scale.set(1, top.distanceTo(sh), 1); }
    const near = () => Math.hypot(P.x - R0.x, P.z - R0.z) < 5.5 && P.state !== 'dead';
    if (f.phase === 'out') { // out of the alley to the middle of the street, then up it, unhurried
      for (const [i, w] of f.group.entries()) { const tx = 1.4 - i * 1.1, tz = -6 - i * 0.9 + (S.t > 6 ? (S.t - 6) * 1.2 : 0), dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz); w.step(dt, d > 0.2 ? dx / d * w.walk : 0, d > 0.2 ? dz / d * w.walk : 0, 3); }
      if (!Net.guest_ && Math.hypot(P.x - R0.x, P.z - R0.z) < 9) { f.phase = 'meet'; this.send({ a: 'meet' }); }
    }
    if (f.phase === 'meet' || f.phase === 'talk') { // they stop and turn to the two of them
      for (const [i, w] of f.group.entries()) { const tx = P.x + (i - 1) * 1.1 + 0.4, tz = P.z - 2.6 - (i ? 0.7 : 0), dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz); // (they come up to the two of them, a step off, and stop)
        w.step(dt, d > 0.4 && f.phase === 'meet' ? dx / d * w.walk : 0, d > 0.4 && f.phase === 'meet' ? dz / d * w.walk : 0, 5); if (d <= 0.4 || f.phase === 'talk') w.face(P.x, P.z, dt, 5); w.lookAt = new V3(P.x, P.y + 1.6, P.z); }
      if (f.phase === 'meet' && !f.offered && !Net.guest_ && Math.hypot(P.x - R0.x, P.z - R0.z) < 3.6) { f.offered = true; f.metT = S.t;
        Dialogue.offer({ id: 'rafe', label: 'SAY HELLO', near, key: 'rafe-street', onDone: () => this.parted(S), lines: [ // (written: the storyboard has the beat, not the words)
          { who: 'RAFE', text: `${you === 'VEE' ? 'Vee' : 'Clyde'}! ${me === 'CLYDE' ? 'Clyde' : 'Vee'}! Thought you two were dancing all night.` },
          { who: you, text: 'We were. Long night.' }, { who: me, text: 'Where are you off to with that?' },
          { who: 'RAFE', text: ['Port. Early start.', 'Port. Same as ever.'] }, { who: 'RAFE', text: 'Go home, you two. You look wrecked.' }, { who: me, text: 'Yeah. Night, Rafe.' }] });
        f.phase = 'talk'; }
      if (f.phase === 'talk' && !Net.guest_ && !Dialogue.cur && (P.z < R0.z - 6 || S.t - f.metT > 14)) { Dialogue.drop('rafe'); Dialogue.aside([{ who: 'RAFE', text: 'Night, you two!' }]); this.parted(S); } // (walked past: they call after you; never forced)
    }
    if (f.phase === 'on') for (const [i, w] of f.group.entries()) { w.lookAt = null; const tz = 80, dx = (1.4 - i * 1.1) - w.x; w.step(dt, dx * 0.8, w.walk, 3); if (w.z > 64) w.fig.setVisible(false); }
  },
  parted(S) { if (S.f.phase === 'on') return; S.f.phase = 'on'; this.send({ a: 'on' }); },
  // ── home at night: hold your partner (a talk entered by the hold), then the bench: both hold to build the oath ──
  home(S, dt) {
    const f = S.f, P = Player, o = this.other();
    if (!f.held && !f.offered && o && !Net.guest_ && !this.oathDone) { f.offered = true; const her = P.hero === 'clyde' ? 'HER' : 'HIM';
      Dialogue.offer({ id: 'hold', label: `HOLD ${her}`, near: () => { const q = this.other(); return q && Math.hypot(P.x - q.x, P.z - q.z) < 1.8 && Game.state === 'play'; }, enter: () => { this.hold(S); this.send({ a: 'hold' }); } }); }
    if (f.held) this.moment(S, dt);
  },
  // the held moment: the two of them, held, the camera close; the talk; then the bench and the oath (the one watched beat, rule 6)
  hold(S) {
    const f = S.f; if (f.held) return; f.held = true; f.T = 0; f.ph = 'hold'; f.prog = 0;
    const P = Player, o = this.other() || { x: P.x + 0.8, z: P.z, y: P.y }, mx = (P.x + o.x) / 2, mz = (P.z + o.z) / 2, a = Math.atan2(o.x - P.x, o.z - P.z);
    Game.state = 'cutscene'; Player.visible = false; if (S.mate) S.mate.fig.setVisible(false); if (Partner.fig) f.pVis = Partner.fig.group.visible, Partner.fig.setVisible(false);
    const C = new Kid('clyde', 'adult', { x: mx - Math.sin(a) * 0.2, y: 0, z: mz - Math.cos(a) * 0.2, yaw: a, world: true }), V = new Kid('vee', 'adult', { x: mx + Math.sin(a) * 0.2, y: 0, z: mz + Math.cos(a) * 0.2, yaw: a + Math.PI, world: true });
    if (P.hero === 'vee') { const t = C.x; C.x = V.x; V.x = t; const u = C.z; C.z = V.z; V.z = u; C.yaw = a + Math.PI; V.yaw = a; }
    S.kids.push(C, V); f.C = C; f.V = V; f.mx = mx; f.mz = mz; f.a = a;
    const hug = (e, out) => { out.rR = out.rL = 0.44; out.aR = 0.25; out.aL = -0.25; out.yR = out.yL = -0.05; out.lean = 0.1; out.hdP = 0.15; out.hdY = 0.6; out.fRz = 0.05; out.fLz = -0.08; }; // (by the numbers, 2026-10-26: heads 0.21 m apart, their radii 0.19; each hand 0.16 m off the other's spine, at the back, the torsos 0.11-0.13)
    C.act = V.act = hug;
    Dialogue.talk([ // (written: the storyboard's beats, "how scared they were, how they'll never be separated again ... Clyde has an idea")
      { who: 'VEE', text: 'I let go of your hand.' }, { who: 'CLYDE', text: 'I couldn\'t find you. I couldn\'t find you anywhere.' },
      { who: 'VEE', text: 'Never again. Whatever happens.' }, { who: 'CLYDE', text: 'Then we make it so it can\'t happen.' },
      { who: 'CLYDE', text: 'Something in both of us. It defends the other, whatever state we\'re in.' },
      { who: 'VEE', text: 'Out cold?' }, { who: 'CLYDE', text: 'Out cold. Not there. Dead. Code doesn\'t stop because I did.' }, { who: 'VEE', text: 'Then we build it tonight.' },
    ], { onDone: () => { f.ph = 'bench'; f.T = 0; this.send({ a: 'bench' }); } });
  },
  moment(S, dt) {
    const f = S.f, C = f.C, V = f.V; f.T += dt; const K = 1 - Math.exp(-2 * dt);
    if (f.ph === 'hold') { // the camera goes round them as they talk, three quarters of the way over 30 s, closing from 2.2 m to 1.6 (camA, camD: a harness's fixed angle)
      const k = Math.min(1, f.T / 30), ang = f.a + Math.PI / 2 + (f.camA ?? Ease.inOutSine(k) * TAU * 0.75), dist = f.camD ?? 2.2 - 0.6 * k;
      shot(new V3(f.mx + Math.sin(ang) * dist, 1.55, f.mz + Math.cos(ang) * dist), new V3(f.mx, 1.45, f.mz), 1.5, -12); return; }
    if (f.ph === 'bench') { // under a quick black, to the bench: side by side, the work lamp on, their hands at it
      if (!f.atBench) { f.atBench = true; ProUI.show(true); ProUI.fade(1); S.ui = true; setTimeout(() => ProUI.fade(0), 350);
        C.act = V.act = null; C.x = -10; C.z = 1.25; V.x = -8.2; V.z = 1.25; C.yaw = V.yaw = Math.PI; C.y = V.y = 0; C.act = V.act = KP.type; cutTo(new V3(-7.2, 2.7, 3.6), new V3(-9.1, 1.4, 0.3)); f.prog = 0; }
      FX.keyLight(-9.1, 3.2, 1.6, 1.1, '#ffd9a0'); shot(new V3(-7.0 + Math.sin(f.T * 0.2) * 0.3, 2.6, 3.4), new V3(-9.1, 1.45, 0.3), 1.2, -8); // (over her shoulder, down onto their hands at the bench)
      // both hold (co-op: each their own; solo: your hold is both of yours)
      const mine = Input.held('use') || Dialogue.touchHold, both = Net.connected ? mine && f.otherHold : mine;
      if (Net.guest_) { if (mine !== f.sentHold) { f.sentHold = mine; this.send({ a: 'bh', on: mine ? 1 : 0 }); } }
      else { f.prog = clamp01(f.prog + (both ? dt / 4.2 : -dt / 12)); if (Net.connected && (f.syncT = (f.syncT || 0) - dt) <= 0) { f.syncT = 0.1; this.send({ a: 'prog', p: +f.prog.toFixed(3) }); } }
      if (both && cchance(dt * 22)) FX.ember(-9.1 + crand(-0.8, 0.8), 1.85, 0.6 + crand(-0.2, 0.2), { vy: crand(0.4, 1.4), life: crand(0.3, 0.7), color: cpick(['#ffe2b0', '#ffb65c', '#7adae6']) });
      const bar = Math.round(f.prog * 14), L = ['OATH.SYS', 'PEER LINK ········ CLYDE ⇄ VEE', 'TRIGGER ·········· THE OTHER UNDER THREAT', 'RUNS WHEN ········ AWAKE · OUT COLD · ABSENT · DEAD', 'MOTOR CONTROL ···· ITS OWN', 'COMPILING ········ ' + '▓'.repeat(bar) + '░'.repeat(14 - bar)];
      const n = Math.min(L.length, 1 + Math.floor(f.prog * 7)); Dialogue.act = { rows: L.slice(0, n), prog: f.prog, label: `${Net.connected ? 'BOTH OF YOU · ' : ''}BUILD IT`, done: 'ARMED', col: typeof IMP !== 'undefined' ? IMP[Player.hero === 'clyde' ? 'clyde' : 'vee'].main : '#f2f1ec' }; // (the oath's log on the lens, the implant's own panel: dialogue.js)
      if (f.prog >= 1 && !f.armedT) { f.armedT = f.T; ProSound.play('calib'); }
      if (f.armedT && f.T - f.armedT > 2.6 && !Net.guest_) this.end(S);
    }
    if (f.ph === 'end') { // black, the end of the introduction, Day 2 at 06:02 (on the game's clock, so both machines and the harness run it alike)
      f.eT += dt; if (f.eT > 1.4 && !f.day2) { f.day2 = true; ProUI.set('.pu-stamp', '7755-04-27 06:02 · DAY 2', true); }
      if (f.eT > 3.6 && !f.morning) { f.morning = true; this.leave(); Player.visible = true; if (Partner.fig && Net.connected) Partner.fig.setVisible(true); if (!Net.guest_) Campaign.start({ v: 1, place: 'home', stage: 5, clock: 108120, explore: false, serial: Campaign.serial }); this.tail = 0.6; }
    }
  },
  // the end of the introduction: black, then Day 2 at 06:02, home (Storyboard, "Chapter 2: Morning")
  end(S) {
    if (this.oathDone) return; this.oathDone = true; if (!Net.guest_) this.send({ a: 'end' }); Dialogue.act = null; ProUI.show(true); S.ui = true; ProUI.fade(1); ProUI.set('.pu-stamp', ''); S.f.ph = 'end'; S.f.eT = 0; // (black, then the date: the montage's grammar; no "introduction" said to the player)
  },
  net(m) {
    const S = this.scene; if (!S) return; const f = S.f;
    if (m.a === 'meet' && f.phase === 'out') f.phase = 'meet';
    else if (m.a === 'on') this.parted(S);
    else if (m.a === 'hold') this.hold(S);
    else if (m.a === 'bench' && f.held) { f.ph = 'bench'; f.T = 0; }
    else if (m.a === 'bh') f.otherHold = !!m.on;
    else if (m.a === 'prog') f.prog = m.p;
    else if (m.a === 'end') this.end(S);
  },
};
// the story's ticks ride the prologue's (the game's loop calls it every frame) and its messages the prologue's channel ('pro', k 'st')
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Story.tick(dt); } catch (e) { console.warn('story', e); } return t0.call(this, dt); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'st') { Story.net(m); return; } return n0.call(this, m); }; }

// the wedding night's walk, solo: the other one beside you from the chapel doors to the club (story QA, 2026-11-04, docs/FIRSTHOUR.md: the
// user, "the story beats before [the club] are too short"; in solo Chapel Square and the Long Streets had nobody with you, Vee alone in every
// frame and the walk's lines said by no one there; Day 2, Pod Row and the club each bring the same stand-in body). Gone the moment a real
// partner is linked. Left behind (a sprint, a climb) it catches up out of the camera's sight, never popping in view
const NightWalk = {
  S: null,
  // (and on into the club through its vestibule, the same body (HQ, 2026-11-04: "one solo stand-in all night"), till the club's own takes over
  // when the lights come back at 00:17 (club.js apartInit))
  on() { return Game.mode === 'campaign' && !Campaign.explore && !Net.connected && (Campaign.place === 'chapel' || Campaign.place === 'approach' || (Campaign.place === 'club' && Campaign.stage === 0 && !!this.S && !(typeof Club !== 'undefined' && Club.scene && Club.scene.sp))) && !(typeof Prologue !== 'undefined' && Prologue.live); },
  tick(dt) {
    this.teach(); if (!this.on()) { if (this.S) this.leave(); return; }
    const P = Player; if (this.S && this.S.serial !== Campaign.entry && Campaign.lastSeam) { const sh = Campaign.lastSeam, k = this.S.mate; k.x += sh.dx; k.z += sh.dz; this.S.serial = Campaign.entry; } // (through a seam: carried across, never made again)
    if (!this.S || this.S.serial !== Campaign.entry) { this.leave(); const o = P.hero === 'clyde' ? 'vee' : 'clyde'; this.S = { serial: Campaign.entry, held: false, mate: new Kid(o, 'adult', { x: P.x + 0.9, y: P.y, z: P.z + 0.6, yaw: P.yaw, world: true }) }; this.S.mate.anim.setProc((e, out) => { kidPose(e, out); NightWalk.pose(e, out); return out; }, 0.001); }
    const S = this.S, k = S.mate;
    if (Game.state === 'play') {
      const rx = -Math.cos(P.yaw), rz = Math.sin(P.yaw), tx = P.x + rx * 0.8 - Math.sin(P.yaw) * 0.3, tz = P.z + rz * 0.8 - Math.cos(P.yaw) * 0.3, dx = tx - k.x, dz = tz - k.z, d = Math.hypot(dx, dz);
      if (d > 10 && !kidSeen(k)) { const g = World.groundAt(tx, tz, P.y + 0.45); if (!World.solidAt(tx, (g > -50 ? g : P.y) + 0.35, tz)) { k.x = tx; k.z = tz; k.y = g > -50 ? g : P.y; k.vx = P.vx || 0; k.vz = P.vz || 0; } } // (out of sight: back at your shoulder)
      else { const v = Math.min(9, d * 4.5); k.step(dt, d > 0.15 ? dx / d * v : 0, d > 0.15 ? dz / d * v : 0, 6); if (d < 0.4) k.face(k.x + Math.sin(P.yaw), k.z + Math.cos(P.yaw), dt, 4); }
    }
    this.hand(dt); k.update(dt);
  },
  leave() { const S = this.S; if (!S) return; this.S = null; S.mate.dispose(); },
};
// the Long Streets teach their movement pieces where they stand (story QA, 2026-11-04, docs/FIRSTHOUR.md; the Storyboard: "The long walk
// teaches movement: charged sprint, jump, double jump, wall-run and more"): near a piece of town.js's movement line (FB-1193) its own move's
// chip shows beside you, under Teach's own rules (unlocked, not yet done a few times, resting after a use); only the sprint's chip showed
// before, the pieces off to the sides, untaught. The awning and the gantry the hook; the blank front the wall-run (the jump's row: "Into a
// wall, hold to run along it"); the fire escape the charged jump; the bay's half shutter the slide
const MOVE_PIECE_ROW = { awning: 'grapple', gantry: 'grapple', front: 'jump', escape: 'chargedJump', bay: 'slide' };
// (teach.js loads after this file: wrapped on the first frame of the walk, as dialogue.js wraps Teach.quiet)
// the pieces near you whose move a chip names; the chip's row a stand-in for the move's own (the same id, so a use counts), whose when() is
// "still coming up to one of its pieces", so it goes once you're past (a row like the charged jump's has no when of its own)
NightWalk.near = function (P, id) {
  if (Game.mode !== 'campaign' || Campaign.explore || Campaign.place !== 'approach' || typeof TownArt === 'undefined' || !TownArt.MOVES) return false;
  return (TownArt.planMoves || TownArt.MOVES).some(([z, k, sd]) => MOVE_PIECE_ROW[k] === id && P.z <= z + 16 && P.z >= z - 4 && sd * P.x >= -4); // (coming up to it: from the middle of the street or its own side)
};
NightWalk.teach = function () { if (this.taught || typeof Teach === 'undefined') return; this.taught = true; const p0 = Teach.pick, rows = {}; Teach.pick = function (P) {
  if (!this.fight) for (const id of ['grapple', 'jump', 'chargedJump', 'slide']) {
    const r = this.rows.find((q) => q.id === id); if (!r || !NightWalk.near(P, id) || this.done(r) || !this.forHero(r, P) || (r.un && !Unlocks.has(r.un)) || (this.rest[r.id] || 0) > Time.real) continue;
    return { r: rows[id] || (rows[id] = Object.assign(Object.create(r), { when: (Q) => (NightWalk.near(Q, id) ? tMe(Q) : null) })), at: tMe(P) };
  }
  return p0.call(this, P);
}; };

// their hands (the Storyboard: "Their hands keep touching", "they'll always hold each other's hand no matter how bad it gets"; story QA,
// 2026-11-04, docs/FIRSTHOUR.md): walking (the walk, not a run) at each other's side, the two hands meet, the club's own reach (Club.meet,
// Club.handTo: the standing hold, the hands where two arms reach); a run, a jump, a step apart lets go. No prompt and no line: you find it
NightWalk.hand = function (dt) {
  const S = this.S, k = S && S.mate, P = Player; if (!k) return; const sp = Math.hypot(P.vx || 0, P.vz || 0);
  const on = !!(k.J && P.J) && Game.state === 'play' && P.onGround && P.state === 'free' && sp < 2.6 && Math.hypot(k.x - P.x, k.z - P.z) < 1.2;
  S.handK = clamp01((S.handK || 0) + (on ? dt * 2.5 : -dt * 4)); if (S.handK > 0) S.at = Club.meet(P, k, 0.35, S.at || new V3()) || S.at;
};
NightWalk.pose = function (e, pose) { const S = this.S; if (!S || !(S.handK > 0) || !S.at || (e !== Player && e !== S.mate)) return; Club.handTo(e, pose, S.at, Ease.inOutCubic(S.handK)); };
for (const id of Object.keys(HEROES)) { const H = HEROES[id], p0 = H.pose; H.pose = function (e, pose, dt) { if (p0) p0.call(this, e, pose, dt); NightWalk.pose(e, pose); }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { NightWalk.tick(dt); } catch (e) { console.warn('nightwalk', e); } return t0.call(this, dt); }; }
// a story's card is a shared moment in co-op (HQ, 2026-11-03: "when either player triggers a card, the host relays it and both machines show
// it"; the playthrough lane's probe: the host at 3.46 m saw 18:17's, the guest at 5.99 m never did): every card on one machine (a place's, a
// clock's, TO BE CONTINUED) shows on the other's too, whichever of you walked up; a held one there lets go by that player's own input. One
// rule, at the banner, so every scene's card falls under it. One that arrives mid-fight waits there under the card's own rule (none of the
// taken awake within 25 m of that player, HQ 2026-11-03), then shows. Nothing saved (the save stays the host's)
const StoryCards = {
  sent: null, cont: null, wait: null,
  tick(dt) {
    // a card's clock runs in a held scene too (Game.tick times it only in play: a load at 00:16 kept Chapter 5's card up through the sit and
    // over Chapter 6's slash, HQ 2026-11-03)
    if (Game.banner && Game.state === 'cutscene') { Game.banner.t += dt; if (Game.banner.t > 2.4 && !Game.banner.hold) Game.banner = null; }
    const b = Game.banner; if (Game.mode !== 'campaign' || !Net.connected) { this.sent = null; this.cont = null; this.wait = null; return; }
    if (b && !b.net && b !== this.sent) { this.sent = b; Net.send('ev', { t: 'pro', k: 'card', text: b.text, over: b.over || '', hold: !!b.hold, strip: !!b.strip }); }
    const w = this.wait; if (w && !Enemies.list.some((e) => e.alive && !e.still && Math.hypot(e.x - Player.x, e.z - Player.z) < 25)) { this.wait = null; Game.banner = { ...w, t: 0, net: true }; this.cont = null; }
    if (b && b.net && b.hold) { const c = this.cont || (this.cont = { t: 0, at: Time.real }); c.t += dt; if (Rooftop.letGo(c, 0.6)) { Game.banner = null; this.cont = null; } } else this.cont = null;
  },
  net(m) { if (Game.mode !== 'campaign') return; const b = Game.banner; if (b && b.text === m.text && (b.over || '') === m.over) return; this.wait = { text: m.text, over: m.over, hold: m.hold, strip: m.strip }; },
};
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { StoryCards.tick(dt); } catch (e) { console.warn('cards', e); } return t0.call(this, dt); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'card') { StoryCards.net(m); return; } return n0.call(this, m); }; }
// the held moment is a cutscene the story runs itself: Cutscene.tick (cutscene.js) would take the frame, so the story's camera and bodies run here
{ const c0 = Cutscene.tick; Cutscene.tick = function (dt) { if (Story.scene && Story.scene.f.held) { Cam.update(dt, null); World.update(dt, 0.3); FX.update(dt, dt); FX.realTick(dt); Time.real += dt; return; } return c0.call(this, dt); }; }

// the clock cards (the playthrough's #10, 2026-10-29: the club's door jumped 23:58 to 00:16 with nothing said): every place card carries the time;
// a jump of five minutes or more inside a place, with no card up, gets the place's own card again, its chapter and the time on its over-line
// (HQ, 2026-10-31: the garage at 11:10 had a small time-only stamp where every other place has the big card: one card, the same for every place)
// one rule for a card's over-line (the playthrough lane, 2026-11-01: the Lower Ring read "CHAPTER 2 · MORNING · 18:27" at 18:27 and "DAY 2 · 18:00" at
// 18:00, the chapter's name over an evening clock and two styles for one place): the chapter's name on its first card, every other card the day
// and the time
Story.over = function () { const c = Campaign.chapterText(), d = `DAY ${Math.floor(Campaign.clock / 86400) + 1} · ${Campaign.clockText()}`; if (this.cardChapter === c) return d; this.cardChapter = c; return `${c.split(' · ')[0]} · ${d}`; }; // (the chapter's number on its card, not its name, 2026-11-21: "OUR CUSTOMERS", "THE LAST DANCE" gave the turns away before they came)
Story.clockStamp = function () {
  if (Game.mode !== 'campaign' || Campaign.explore || Game.state === 'title') { this.clockSeen = null; return; }
  const c = Campaign.clock; if (this.clockSeen == null || c < this.clockSeen) this.clockSeen = c;
  else if (c - this.clockSeen >= 300) { this.clockSeen = c; } // (no card for the clock's jump any more, 2026-11-21: the clocks in the world carry the time; a card every five minutes was the HUD talking over the place)
  else if (c - this.clockSeen > 120) this.clockSeen = c - 120;
};
{ const d0 = HUD.draw; HUD.draw = function () { const r = d0.apply(this, arguments); try { Story.clockStamp(); if (typeof Partner !== 'undefined' && Net.connected && Partner.here && Game.mode === 'campaign') Campaign.nearExit(Partner); const T = Story.tipLater; if (T && !(typeof Prologue !== 'undefined' && Prologue.live) && Game.state === 'play') { Story.tipLater = null; Prompt.show(T[0], T[1]); } } catch (e) { console.warn('clock stamp', e); } return r; }; } // (a tip held through the watched montage (net.js's co-op tip, the playthrough's #12) shown once play is back)
