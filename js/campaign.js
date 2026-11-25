// ─── Tombaugh · the campaign's first places (CS-177, 2026-10-02) ─────────────
// Storyboard.md is the route. These are playable locations, not finished scenes.
// One district in memory; collision and repeated architecture share the same data.
'use strict';

const TOMBAUGH = [
  { id: 'chapel', name: 'Chapel Square', chapter: 'THE CLUB', kind: 'campaign', size: PLANNED_PLACES ? [120, 120] : [90, 120], start: PLANNED_PLACES ? [1.5, -12] : [0, 39], exit: PLANNED_PLACES ? [0, 46] : [0, -48], gateStyle: 'gate', next: 'approach', note: 'Leave the square for the lower ring.', clock: 86220 },
  { id: 'approach', name: 'The Long Streets', chapter: 'THE CLUB', kind: 'campaign', size: [66, 520], start: [0, 250], exit: [0, -250], clear: [[-6.5, 6.5, -20, 50]], gateStyle: 'shutter', seamOut: 'vestibule', seamDay1: true, seamClock: [87120, 87360], next: 'club', note: 'The club is at the far end of the street.', clock: 86400 },
  { id: 'club', name: 'The Club', chapter: 'THE CLUB', kind: 'campaign', size: [62, 90], start: [0, 34], exit: [0, -37], gate: [0, -33.1], gateH: 3.1, gateW: 7, gateStyle: 'door', seamIn: 'vestibule', seamAt: [0, 41.65], clear: [[-14, 14, -31, 28]], next: 'home', note: 'The bar is at the back, past the dance floor.', clock: 87360 },
  { id: 'home', name: 'Home & the Garage', chapter: 'MORNING', kind: 'campaign', size: [64, 90], start: [0, 33], exit: [0, -35], next: 'yard', note: 'Their workbench, their home, and the jar for two seats.', clock: 108120 },
  { id: 'yard', name: 'The Scrapyard', chapter: 'MORNING', kind: 'campaign', size: [104, 130], start: [0, 51], exit: [0, -53], next: 'ring', note: 'Climb the salvage stacks and cross the crane gantries.', clock: 110400 },
  { id: 'ring', name: 'The Lower Ring', chapter: 'MORNING', kind: 'campaign', size: [90, 180], start: [0, 76], exit: [0, -76], clear: [[-11, 11, -24, 46]], next: 'works', note: 'Market stalls open onto a broad central square.', clock: 151200 },
  { id: 'works', name: 'The Outer Works', chapter: 'INSIDE THE HEART', kind: 'campaign', size: [44, 150], start: [0, 62], exit: [0, -63], next: 'strip', note: 'Follow the service tunnel between the containment braces.', clock: 178800 },
  { id: 'strip', name: 'The Old Honeymoon Strip', chapter: 'INSIDE THE HEART', kind: 'campaign', size: [110, 190], start: [0, 85], exit: [0, -80], next: 'port', note: 'Empty hotels, frozen pools, and rooftops to grapple between.', clock: 183600 },
  { id: 'port', name: 'Tombaugh Spaceport', chapter: 'INSIDE THE HEART', kind: 'campaign', size: [90, 130], start: [0, 51], exit: [0, -53], next: 'line', note: 'The grounded port: departure hall, empty seats, closed gates.', clock: 210600 },
  { id: 'line', name: 'The Quarantine Line', chapter: 'OUR CUSTOMERS', kind: 'campaign', size: [86, 220], start: [0, 95], exit: [0, -94], next: 'chapel', note: 'Long streets lead past barricades toward the AI hub.', clock: 226800 },
];
// Chapter 3's roof (CS-029, the story lane's scene, CS-030; in production since FB-1153). The street below is where exploring
// starts; the scene puts everyone up top (town.js Roof.at)
TOMBAUGH.push({ id: 'roof', name: 'The Roof', chapter: 'THE CLOCK', kind: 'campaign', size: [80, 100], start: [0, 44], exit: [0, -46], next: 'chapel', note: 'Their home with its roof torn open, Noor\'s depot across the gap, the lower roofs round them.', clock: 172800 + 17 * 60 });

// (spread down the Long Streets' 500 m since FB-1173: a line every 90 m or so, the last well short of the club's door)
// the street's 500 m, start to door, the talk spread over all of it (story QA, 2026-11-04, docs/FIRSTHOUR.md: all five were said in the first
// 360 m, the last 100 m and the door silent); the last two are the storyboard's one line, the beat between them
// the wedding night's clock on the walk (HQ, 2026-11-04, docs/FIRSTHOUR.md: it sat at 23:57 the whole way and jumped to 00:16 at the club's
// door): it moves with how far you've come, not with wall time: [the place's start z, its exit z, the time at its exit]. Lingering costs
// nothing; walking fast brings nothing early (the club's own 00:16 and the wave at 00:17 are the club's)
const CLUB_WALK_CLOCK = { chapel: PLANNED_PLACES ? [-12, 46, 86340] : [39, -48, 86340], approach: [250, -250, 87120] };
const CLUB_WALK_LINES = [[215, 'VEE: How long do you think until that gate is built?'], [95, 'CLYDE: They keep saying five years.'], [-25, 'VEE: You reckon we could honeymoon on Mars someday?'], [-170, "CLYDE: On Mars? We could honeymoon anywhere. That's the whole point of it."], [-175, "CLYDE: Well. After the jar's full."]];

const Campaign = {
  SAVE: 'tombaugh_campaign_v1', place: 'chapel', stage: 0, clock: 86220, explore: false, queue: [], fightT: 0, safe: null, serial: 0, syncT: 0,
  oath: false, // (the oath armed by the story: oath.js's armed; saved with the campaign, the host's for both)
  got: [], fresh: [], // (what the story has given, and of it what is not used yet: unlocks.js; saved with the campaign, the host's for both)
  get def() { return TOMBAUGH.find((p) => p.id === this.place) || TOMBAUGH[0]; },
  clockText(t = this.clock) { const s = Math.floor(t) % 86400; return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}`; },
  data() { return { v: 1, place: this.place, stage: this.stage, clock: this.clock, explore: this.explore, serial: this.serial, oath: this.oath, got: this.got.slice(), fresh: this.fresh.slice() }; },
  clean(s) {
    if (!s || s.v !== 1 || !TOMBAUGH.some((d) => d.id === s.place)) return null;
    const stage = Number.isInteger(s.stage) ? clamp(s.stage, 0, 5) : 0;
    if (!s.explore && !['chapel', 'approach', 'club', 'home'].includes(s.place)) return null;
    return { v: 1, place: s.place, stage, clock: Number.isFinite(s.clock) ? clamp(s.clock, 0, 345600) : 86220, explore: !!s.explore, serial: Number.isInteger(s.serial) ? s.serial : 0, oath: !!s.oath, got: Array.isArray(s.got) ? s.got.filter((k, i, a) => typeof k === 'string' && Unlocks.known(k) && a.indexOf(k) === i) : [], fresh: Array.isArray(s.fresh) ? s.fresh.filter((k, i, a) => typeof k === 'string' && Unlocks.known(k) && a.indexOf(k) === i && Array.isArray(s.got) && s.got.includes(k)) : [] };
  },
  save() { if (!this.explore && !Net.guest_) store.set(this.SAVE, this.data()); },
  start(saved = null, exploreId = null) {
    if (saved && Game.mode === 'campaign' && !exploreId) saved = { oath: this.oath, got: this.got.slice(), fresh: this.fresh.slice(), ...saved }; // (the story moving on to the next place keeps what it armed and gave)
    const s = exploreId ? { v: 1, place: exploreId, stage: 0, clock: (TOMBAUGH.find((d) => d.id === exploreId) || TOMBAUGH[0]).clock, explore: true, serial: this.serial + 1 } : this.clean(saved) || { v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: this.serial + 1 };
    if (Net.guest_ && !Net.applying) { Net.send('ev', { t: 'campaignReq', save: s, join: !exploreId && (Game.mode !== 'campaign' || Game.state === 'title') }); return; }
    this.enter(s);
    if (Net.host_) Net.send('ev', { t: 'campaignEnter', save: this.data(), seam: this.lastSeam || null });
  },
  enter(s) {
    s = this.clean(s); if (!s) return;
    Object.assign(this, s); this.serial++; this.awaitingHost = Net.guest_;
    const sh = this.seamShift; this.seamShift = null; this.lastSeam = sh;
    Game.mode = 'campaign'; World.load(this.def); if (sh) this.seamBegin(); else Game.begin(true);
    if (Settings.get('breakables')) { for (const [x, z] of [[-7, 27], [7, 27], [-9, -28], [9, -28]]) if (!World.solidAt(x, 1, z)) Breakables.add('crate', x, 0, z, 0); } this.queue = []; this.fightT = 0; this.syncT = 0; this.dialogue = null; this.lineT = 0; this.talkI = 0;
    if (sh) this.seamCarry(sh); else { const [x, z] = this.def.start; Player.init(x, z); Player.y = 0; Player.onGround = true; Player.yaw = Math.PI; Player.fig.setVisible(true);
    Player.apexY = 0; this.safe = { x, y: 0, z }; Cam.yaw = 0; Cam.look.set(x, 1.3, z); Cam.pos.set(x, 3, z + 5); }
    // (a place walked into through a seam has no card: you walked there, the door's own sign said where; a load or a jump gets a quiet one)
    Game.wave = 1; Game.banner = sh ? null : { text: this.def.name, over: this.explore ? '' : 'CHAPTER 1', t: 0 };
    Prompt.cur = null; this.checkpoint = { ...this.data() }; this.save();
    if (!this.explore && this.place === 'club' && this.stage >= 2 && this.stage <= 3 && !Net.guest_) this.wave(this.stage);
    if (Net.guest_) Net.stepAside(); this.ui(); this.updateUI();
  },
  objective() {
    if (this.explore) return this.def.note;
    if (this.place === 'chapel') return 'The club is down in the lower ring.';
    if (this.place === 'approach') return 'The club is at the far end of the street.';
    if (this.place === 'home') return '';
    return ['The bar is at the back.', 'Wait at the bar.', '', '', 'The service door, at the back.', 'Home.'][this.stage];
  },
  // in the exit's doorway, not a radius round it (the world-look lane, FB-1172: every exit a lit doorway 4.6 m wide at def.exit, facing
  // back to the start): with the way on walked through (FB-1170), you're in it only once you step into the frame, never as a fight runs past
  nearExit(p = Player) { const e = this.def.exit, s = Math.sign(e[1] - this.def.start[1]) || -1, dz = (p.z - e[1]) * s; return p.state !== 'dead' && Math.abs(p.x - e[0]) < 2.3 && dz > -0.8 && dz < 6 && p.y >= World.floorY - 0.1 && p.y < 8; }, // (s: the way the exit faces, from the place's start: Chapel Square's gate is south, the rest north; 6 m deep, so a run through an open gate is a quarter second in it)
  action() {
    if (this.awaitingHost && !Net.connected) return '';
    if (!this.explore && this.place === 'club') { if (this.stage === 0 && Math.hypot(Player.x, Player.z + 21) < 7 && Player.y < 2) return 'Wait'; if (this.stage < 4) return ''; }
    if (!this.explore && this.place === 'home') return '';
    if (this.seamOn()) return ''; // (through a connector the way on is walked, never offered)
    return this.nearExit() ? `Go to ${TOMBAUGH.find((d) => d.id === this.def.next).name}` : '';
  },
  use(walked) { // (walked: the passage began in the doorway; you have walked on through it while it faded, and still go)
    if (Game.mode !== 'campaign' || Game.state !== 'play' || Player.state === 'dead' || !(this.action() || walked && Math.hypot(Player.x - this.def.exit[0], Player.z - this.def.exit[1]) < 10)) return;
    if (Net.guest_) { Net.send('ev', { t: 'campaignUse' }); return; }
    if (!this.explore && this.place === 'club' && this.stage === 0) { this.clock = Math.max(this.clock, 87420); this.stage = 2; this.wave(2); this.checkpoint = { ...this.data() }; this.save(); this.sync(true); return; }
    this.travel();
  },
  travel() {
    if (Net.connected && Partner.here && (!this.nearExit(Partner) || Partner.state === 'dead')) { this.say('Waiting for your partner.'); return; }
    const next = this.def.next;
    if (!this.explore && this.place === 'home') return;
    const stage = next === 'club' ? 0 : next === 'home' ? 5 : 0;
    this.start({ v: 1, place: next, stage, clock: next === 'club' ? Math.max(this.clock, 87360) : this.clock, explore: this.explore, serial: this.serial });
  },
  // the way on is walked, not pressed (the user, 2026-10-30, FB-1170: "Not enjoying the whole hold F to enter a new zone, it should all
  // transition seemlessly into eacohter"): a quarter second in a place's exit (whatever its scene calls it: every label action() gives
  // at nearExit, day2.js's and chapter4.js's wraps included) fades to black and through to the next place's card. In co-op it goes when
  // both of you are in it: the one there first hears that the other is coming, and the one still away is told where the other waits (a
  // pull, not a wall). The host moves you both (use/travel, as a press did); the guest fades with it and comes up on the host's arrival.
  passage(dt) {
    const P = Player, coop = Net.connected && Partner.here, live = Game.state === 'play' && P.state !== 'dead' && !this.awaitingHost;
    if (this.passT > 0) { this.passT -= dt; this.fade(1 - this.passT / 0.35); if (this.passT <= 0) { this.passT = 0; this.exitT = 0; this.fadeT = Net.guest_ ? 3 : 0.6; if (!Net.guest_ && this.serial === this.passFrom) this.use(true); } return; }
    if (this.fadeT > 0) { if (this.serial !== this.passFrom) this.fadeT = Math.min(this.fadeT, 0.6); this.fadeT = Math.max(0, this.fadeT - Math.min(dt, 0.05)); this.fade(Math.min(1, this.fadeT / 0.6)); } // (clamped: a fade that ran below zero read as still fading, and the next place's exit never opened)
    // (a place left through a connector: its way on is walked, after the fade that brought you here has lifted)
    if (this.seamOn()) { this.waitText = ''; this.seamPass(); return; }
    const here = live && this.nearExit() && !!this.action(), there = coop && Partner.state !== 'dead' && this.nearExit(Partner), who = (Partner.hero === 'clyde' ? 'Clyde' : Partner.hero === 'vee' ? 'Vee' : 'Your partner');
    this.exitT = here ? this.exitT + dt : 0;
    // (each machine's own line, never the host's synced dialogue: on the guest the host's "is on the way" would name the guest itself)
    this.waitText = here && coop && !there && this.exitT > 0.25 ? `Waiting for ${who}.` : !here && there && live ? `${who} is at the door.` : '';
    if (here && (!coop || there) && this.exitT > 0.25 && !this.fadeT) { this.passT = 0.35; this.passFrom = this.serial; }
  },
  // ── the seams (docs/SEAMLESS.md; the first hour's card, dev/refs/lanes/2026-11-06-seamless.md). The user: "Not enjoying the whole hold F to
  // enter a new zone, it should all transition seemlessly" (FB-1170); "one connected seemless experience, not open world" (FB-1217). The way on
  // is a connector built into both places (TownArt.connector: A's copy at this place's exit, B's ending at the next one's door), the next
  // place built ahead (js/streamer.js), and taken at the connector's landmark, where neither place's opening is in view: no fade, no card on
  // black, you and the camera carried across by the two copies' offset. In co-op it goes once the one ahead is past the landmark and both of
  // you are past its gate line, with no prompt and no hold (HQ, 2026-11-07: "the airlock opens only when both players are inside")
  seamOn() { return !!(TownArt.seamA && this.def && this.def.seamOut && Game.mode === 'campaign' && Game.state === 'play' && !this.awaitingHost); },
  // how far along the connector's way (x, z) is, in metres; -1 off it
  along(c, x, z) { let best = 1e9, at = 0, acc = 0; for (let k = 0; k + 1 < c.path.length; k++) { const [ax, az] = c.path[k], [bx, bz] = c.path[k + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), t = clamp01(((x - ax) * dx + (z - az) * dz) / (L * L)), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < best) { best = d; at = acc + t * L; } acc += L; } return best < 3 ? at : -1; },
  // (in co-op the partner counts as outside until their state of this place has arrived: Partner.here false read as solo, and a drawn run's
  // host went through alone while the guest's state lagged, 2026-11-08; each machine's own line says who the airlock waits for)
  seamPass() {
    if (Player.state === 'dead') return; const c = TownArt.seamA, lm = this.along(c, ...c.landmark), me = this.along(c, Player.x, Player.z), coop = Net.connected;
    const them = !coop ? me : !Partner.here || Partner.state === 'dead' ? -1 : this.along(c, Partner.x, Partner.z), who = Partner.hero === 'clyde' ? 'Clyde' : Partner.hero === 'vee' ? 'Vee' : 'Your partner';
    this.waitText = coop && me >= lm - 0.2 && them < 1.4 ? `Waiting for ${who}.` : coop && them >= lm - 0.2 && me < 1.4 ? `${who} is inside.` : '';
    if (Net.guest_ || Math.max(me, them) < lm || Math.min(me, them) < 1.4) return;
    const nd = TOMBAUGH.find((d) => d.id === this.def.next), at = nd.seamAt || nd.start; this.seamShift = { dx: at[0] - c.out[0], dz: at[1] - c.out[1] };
    this.start({ v: 1, place: nd.id, stage: nd.id === 'home' ? 5 : 0, clock: nd.id === 'club' ? Math.max(this.clock, 87360) : this.clock, explore: this.explore, serial: this.serial });
  },
  // a place entered through a seam: what a fight's start resets that the place you left could have left behind, not the rest (the input held,
  // the camera's distance and pitch, the hero's state: you're mid-stride)
  seamBegin() { Enemies.reset(); Threats.reset(); FX.reset(); Breakables.reset(); HUD.texts.length = 0; HUD.kanjis.length = 0; Game.state = 'play'; },
  seamCarry(sh) {
    const P = Player; P.x += sh.dx; P.z += sh.dz; P.fig.setVisible(true); for (const v of [Cam.pos, Cam.look, Cam.lookTarget]) { v.x += sh.dx; v.z += sh.dz; }
    this.safe = { x: P.x, y: Math.max(0, P.y), z: P.z };
  },
  fade(a) {
    if (!this.fadeEl) { const el = this.fadeEl = document.createElement('div'); el.id = 'cp-fade'; el.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:11'; document.body.appendChild(el); }
    const v = String(clamp01(a).toFixed(3)); if (this.fadeEl.style.opacity !== v) this.fadeEl.style.opacity = v;
  },
  wave(stage) {
    this.stage = stage; this.fightT = 0;
    const types = stage === 2 ? ['ronin', 'ronin', 'ronin', 'gunner', 'ronin', 'dancer', 'ronin', 'ronin'] : ['brute', 'gunner', 'ronin', 'dancer', 'gunner', 'brute'];
    const count = Net.connected ? types.length + 4 : types.length;
    this.queue = Array.from({ length: count }, (_, i) => ({ type: types[i % types.length], at: i * 1.25, x: (i % 2 ? -1 : 1) * (5 + i % 3 * 2), z: 8 - Math.floor(i / 2) * 7 }));
    Game.wave = stage === 2 ? 2 : 4; // (no card and no narrator: the eyes, the music and the crowd say it, 2026-11-21)
  },
  // the objective's hint: unseen until the same goal has stood STUCK s unmet, then up for SHOW s every EVERY s while it stands
  STUCK: 35, SHOW: 7, EVERY: 80,
  hintOn(idle) { return idle >= this.STUCK && (idle - this.STUCK) % this.EVERY < this.SHOW; },
  say(text, seconds = 5) { this.dialogue = text; this.lineT = seconds; },
  // another wave coming (HQ, 2026-10-29, FB-1110: the music's chain, js/fightmusic.js): this place's queue (past the club's placeholder that
  // never spawns) or a scene's own flag; the guest's is the host's answer, carried in campaignState
  more() { return !!this.moreWaves || (Net.guest_ ? !!this.moreHost : this.queue.some((q) => q.at < 1e9)); },
  sync(force = false) {
    if (!Net.host_ || (!force && this.syncT > 0)) return; this.syncT = 0.5;
    Net.send('ev', { t: 'campaignState', place: this.place, stage: this.stage, clock: this.clock, explore: this.explore, line: this.dialogue, left: this.queue.length, more: this.more(), oath: this.oath, got: this.got, fresh: this.fresh });
  },
  // the nearest standing ground to (x, z): a ring search out to 8 m for ground at the floor's height (not a roof)
  // with room to stand, inside the place (null if none)
  groundNear(x, z) {
    const W = this.def.size[0] / 2 - 1, D = this.def.size[1] / 2 - 1;
    for (let r = 0; r <= 8; r += 0.75) for (let k = 0, n = r ? Math.ceil(r * 8) : 1; k < n; k++) { const a = k / n * TAU, gx = clamp(x + Math.cos(a) * r, -W, W), gz = clamp(z + Math.sin(a) * r, -D, D), y = World.groundAt(gx, gz, 30); if (y > -0.1 && y < 0.7 && !World.solidAt(gx, y + 1, gz)) return { x: gx, y, z: gz }; }
    return null;
  },
  tick(dt) {
    if (Game.mode !== 'campaign') { if (this.el) this.el.hidden = true; if (this.passT || this.fadeT) { this.passT = this.fadeT = 0; this.fade(0); } return; }
    if (Player.state === 'dead' && !Net.connected) { this.updateUI(); return; }
    if (Game.state !== 'play' && !(Time.coop && Game.state === 'paused')) { this.updateUI(); return; }
    this.clock += dt; this.walkClock(dt); this.syncT -= dt; this.lineT -= dt; if (this.lineT <= 0) this.dialogue = null;
    TownArt.tick(this.clock);
    const P = Player;
    if (P.onGround && P.state !== 'dead' && P.y >= 0 && Math.abs(P.x) < this.def.size[0] / 2 - 2 && Math.abs(P.z) < this.def.size[1] / 2 - 2) this.safe = { x: P.x, y: P.y, z: P.z };
    // below the place's floor (its top is y 0; HQ, 2026-10-29: "anything that does fall below a place's floor comes back to the nearest standing
    // ground at once, not at −12"): you, with the old toll, and every enemy, without one
    if (P.y < -1.5 && P.state !== 'dead') { const g = this.groundNear(P.x, P.z) || this.safe; P.x = g.x; P.y = g.y; P.z = g.z; P.vx = P.vy = P.vz = 0; P.state = 'free'; P.onGround = true; P.hp = Math.max(1, P.hp - 15); P.iframes = 1; }
    if (!Net.guest_) for (const e of Enemies.list) if (e.alive && e.y < -1.5) { const g = this.groundNear(e.x, e.z); if (g) { e.x = g.x; e.y = g.y; e.z = g.z; e.vx = e.vy = e.vz = 0; } }
    this.passage(dt);
    if (!Net.guest_ && !this.awaitingHost) {
      if (!this.explore && this.place === 'approach') {
        // (in co-op a line waits till the two of you are within 12 m: it's their talk, said walking together)
        const lines = CLUB_WALK_LINES;
        if (!this.dialogue && this.talkI < lines.length && P.z < lines[this.talkI][0] && !(Net.connected && Partner.here && Math.hypot(Partner.x - P.x, Partner.z - P.z) > 12)) this.say(lines[this.talkI++][1], 6);
      }
      if (!this.explore && this.place === 'club' && (this.stage === 2 || this.stage === 3)) {
        this.fightT += dt;
        if (this.queue.length && this.queue[0].at <= this.fightT && Enemies.list.filter((e) => e.alive).length < (Net.connected ? 8 : 6)) { const q = this.queue.shift(); const e = Enemies.spawn(q.type, q.x, q.z, { spawn: 'walk', hpMult: Net.connected ? 1.2 : 1, leash: World.area }); e.fig.eye.material.color.set('#58bfff'); }
        if (!this.queue.length && !Enemies.list.some((e) => e.alive) && !Game.release) {
          if (this.stage === 2) { this.wave(3); this.checkpoint = { ...this.data() }; this.save(); }
          else { this.stage = 4; this.checkpoint = { ...this.data() }; this.save(); }
          this.sync(true);
        }
      }
      this.sync();
    }
    this.updateUI();
  },
  // (the host's clock; in co-op whichever of you is furthest along moves it; the guest's holds still between the host's syncs)
  walkClock(dt) {
    const W = !this.explore && CLUB_WALK_CLOCK[this.place]; if (!W) return; this.clock -= dt; if (Net.guest_) return;
    if (this.walkAt !== this.entry) { this.walkAt = this.entry; this.walkC0 = this.clock; this.walkK = 0; }
    const far = (e) => clamp01((W[0] - e.z) / (W[0] - W[1])); this.walkK = Math.max(this.walkK, far(Player), Net.connected && Partner.here ? far(Partner) : 0);
    if (this.walkC0 < W[2]) this.clock = Math.max(this.clock, this.walkC0 + (W[2] - this.walkC0) * this.walkK);
    // (through the club's vestibule 00:12 to 00:16, its mouth to its landmark: the door has no jump, HQ 2026-11-04)
    const c = this.def.seamClock && this.seamOn() && TownArt.seamA; if (c) { const lm = this.along(c, ...c.landmark), k = Math.max(this.along(c, Player.x, Player.z), Net.connected && Partner.here ? this.along(c, Partner.x, Partner.z) : -1); if (k > 0) this.clock = Math.max(this.clock, this.def.seamClock[0] + (this.def.seamClock[1] - this.def.seamClock[0]) * clamp01(k / lm)); }
  },
  ui() {
    if (this.el) return;
    const el = document.createElement('section'); el.id = 'campaign-hud';
    el.innerHTML = '<div class="cp-heading"></div><div class="cp-objective"></div><div class="cp-line" aria-live="polite"></div><button class="cp-action" type="button"></button>';
    const css = document.createElement('style'); css.textContent = '#campaign-hud{position:fixed;left:50%;top:max(72px,10vh);transform:translateX(-50%);width:min(580px,86vw);text-align:center;pointer-events:none;z-index:12;color:#f4efe4;text-shadow:0 2px 4px #000;font:12px/1.5 "Chivo Mono",monospace}#campaign-hud[hidden]{display:none}.cp-heading{display:none}.cp-objective{margin-top:6px;font-size:11px;color:#e9e1d2;opacity:0;transition:opacity 1.6s}.cp-line{position:fixed;top:auto;bottom:13vh;left:50%;transform:translateX(-50%);width:min(640px,85vw);font:14px/1.45 "Chivo Mono",monospace;color:#f4efe4;text-shadow:0 1px 3px #000,0 0 10px #000}.cp-line:empty{display:none}.cp-action{pointer-events:auto;margin-top:12px;background:#0a0907e8;border:1px solid #b68a56;color:#ffdfa2;padding:12px 20px;font:inherit;cursor:pointer}.cp-action[hidden]{display:none}@media(max-height:500px){#campaign-hud{top:48px}.cp-objective{font-size:10px}.cp-line{bottom:9vh;font-size:11px}}';
    document.head.appendChild(css); document.body.appendChild(el); this.el = el;
    // (the sandbox's way in is Tab, as in the Playground: no button over the world; kept as a hidden element for the wraps that look for it)
    const sandbox=document.createElement('button');sandbox.type='button';sandbox.className='cp-action cp-sandbox';sandbox.hidden=true;el.appendChild(sandbox);
    el.querySelector('button').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.use(); });
  },
  updateUI() {
    this.ui(); this.el.hidden = Game.mode !== 'campaign' || Game.state !== 'play'; if (this.el.hidden) return;
    this.el.querySelector('.cp-heading').textContent = `${this.explore ? 'EXPLORATION' : 'CHAPTER 1'} · DAY ${Math.floor(this.clock / 86400) + 1} · ${this.clockText()}`;
    // the objective is a hint, not a headline (the user, 2026-11-21: "tacky text everywhere, like very on the nose things"): the place, its
    // light and its people show the way first; the line fades in, small, only once the same goal has stood STUCK seconds unmet, for a few
    // seconds, then again every so often while it still stands. A lost host is said at once
    { const ob = this.el.querySelector('.cp-objective'), lost = this.awaitingHost && !Net.connected, want = lost ? 'Host disconnected. Reconnect, or retry this checkpoint solo.' : this.objective() || '';
      if (want !== this.obText) { this.obText = want; this.obAt = Time.real; ob.textContent = want; }
      const k = lost ? 1 : this.hintOn(Time.real - this.obAt) ? 0.7 : 0, v = String(k); if (ob.style.opacity !== v) ob.style.opacity = v; }
    this.el.querySelector('.cp-line').textContent = this.dialogue || this.waitText || '';
    // on a phone the place's card owns the screen while it shows (HQ, 2026-10-29, FB-1155: "less is more: on arrival the place card owns the
    // screen"): the chapter line, the objective and the buttons under it wait, then come in
    { const y = Touch.on && !!Game.banner ? '0' : ''; if (this.el.style.opacity !== y) { this.el.style.transition = 'opacity 0.35s'; this.el.style.opacity = y; } }
    const a = this.action(), b = this.el.querySelector('button'); b.hidden = !a || this.nearExit(); b.textContent = `${Touch.on ? '' : Input.label('use') + ' · '}${a}`;
  },
  openLocations() {
    if (!document.getElementById('townmenu')) {
      const el = document.createElement('div'); el.id = 'townmenu'; el.className = 'overlay'; el.hidden = true;
      el.innerHTML = '<div class="panel"><h2>Explore Tombaugh</h2><p>Playable locations in progress. Later story scenes are not built yet.</p><div class="town-grid">' + TOMBAUGH.map((d, i) => `<button class="mi" type="button" data-town="${d.id}"><span class="mi-n">${String(i + 1).padStart(2, '0')}</span><span class="mi-k">${d.name}</span><span class="mi-s">${d.chapter}</span></button>`).join('') + '</div><button class="mi" type="button" data-back>Back</button></div>';
      document.body.appendChild(el); Menu.OVERLAYS.push('townmenu');
      for (const b of el.querySelectorAll('[data-town]')) b.onclick = () => Loading.run(() => this.start(null, b.dataset.town));
      el.querySelector('[data-back]').onclick = () => Menu.open(this.menuBack || 'title');
    }
    this.menuBack = Menu.cur === 'pause' ? 'pause' : 'title'; Menu.open('townmenu');
  },
};
