// ─── Tombaugh · the campaign's first places (CS-177, 2026-10-02) ─────────────
// Storyboard.md is the route. These are playable locations, not finished scenes.
// One district in memory; collision and repeated architecture share the same data.
'use strict';

const TOMBAUGH = [
  { id: 'chapel', name: 'Chapel Square', chapter: 'THE CLUB', kind: 'campaign', size: [90, 120], start: [0, 39], exit: [0, -48], next: 'approach', note: 'Leave the square for the lower ring.', clock: 86220 },
  { id: 'approach', name: 'The Long Streets', chapter: 'THE CLUB', kind: 'campaign', size: [66, 210], start: [0, 91], exit: [0, -91], next: 'club', note: 'Follow the amber signs to the club.', clock: 86400 },
  { id: 'club', name: 'The Club', chapter: 'THE CLUB', kind: 'campaign', size: [62, 90], start: [0, 34], exit: [0, -37], next: 'home', note: 'Find the bar at the back of the dance floor.', clock: 87360 },
  { id: 'home', name: 'Home & the Garage', chapter: 'MORNING', kind: 'campaign', size: [64, 90], start: [0, 33], exit: [0, -35], next: 'yard', note: 'Their workbench, their home, and the jar for two seats.', clock: 108120 },
  { id: 'yard', name: 'The Scrapyard', chapter: 'MORNING', kind: 'campaign', size: [104, 130], start: [0, 51], exit: [0, -53], next: 'ring', note: 'Climb the salvage stacks and cross the crane gantries.', clock: 110400 },
  { id: 'ring', name: 'The Lower Ring', chapter: 'MORNING', kind: 'campaign', size: [90, 180], start: [0, 76], exit: [0, -76], next: 'works', note: 'Market stalls open onto a broad central square.', clock: 151200 },
  { id: 'works', name: 'The Outer Works', chapter: 'INSIDE THE HEART', kind: 'campaign', size: [44, 150], start: [0, 62], exit: [0, -63], next: 'strip', note: 'Follow the service tunnel between the containment braces.', clock: 178800 },
  { id: 'strip', name: 'The Old Honeymoon Strip', chapter: 'INSIDE THE HEART', kind: 'campaign', size: [110, 190], start: [0, 79], exit: [0, -80], next: 'port', note: 'Empty hotels, frozen pools, and rooftops to grapple between.', clock: 183600 },
  { id: 'port', name: 'Tombaugh Spaceport', chapter: 'INSIDE THE HEART', kind: 'campaign', size: [90, 130], start: [0, 51], exit: [0, -53], next: 'line', note: 'The grounded port: departure hall, empty seats, closed gates.', clock: 210600 },
  { id: 'line', name: 'The Quarantine Line', chapter: 'OUR CUSTOMERS', kind: 'campaign', size: [86, 220], start: [0, 95], exit: [0, -94], next: 'chapel', note: 'Long streets lead past barricades toward the AI hub.', clock: 226800 },
];

const TownArt = {
  mats: [], textures: [], clocks: [], batches: null,
  clear() {
    const owned = new Set(this.mats);
    if (World.G) World.G.traverse((o) => { if (o.isInstancedMesh && owned.has(o.material)) o.dispose(); });
    Lit.items = Lit.items.filter((it) => !owned.has(it.o));
    for (const m of this.mats) m.dispose(); for (const t of this.textures) t.dispose();
    this.mats = []; this.textures = []; this.clocks = []; this.minute = -1;
  },
  material(color, glow = false) {
    const m = glow ? Lit.track(new THREE.MeshBasicMaterial({ color }), 'color') : new THREE.MeshLambertMaterial({ color });
    this.mats.push(m); return m;
  },
  box(x, y, z, w, h, d, mat = 'stone', solid = true) {
    this.batches[mat].push([x, y, z, w, h, d]);
    if (solid) World.box({ x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2, z0: z - d / 2, z1: z + d / 2 });
  },
  sign(text, x, y, z, w = 8, h = 1.3, color = '#ffc779', yaw = 0, clock = false) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 160;
    const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.textures.push(t);
    const mat = Lit.track(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'color'); this.mats.push(mat);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = yaw; World.G.add(m);
    const paint = (line) => { g.clearRect(0, 0, 1024, 160); g.fillStyle = '#080807'; g.fillRect(0, 0, 1024, 160); g.strokeStyle = color; g.lineWidth = 2; g.strokeRect(4, 4, 1016, 152); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 52px monospace'; g.fillText(line, 512, 83, 980); t.needsUpdate = true; };
    paint(text); if (clock) this.clocks.push(paint); return m;
  },
  ramp(G, def) { const r = World.ramp(G, def); this.mats.push(G.children[G.children.length - 1].material); return r; },
  tower(x, z, w, d, h, name) {
    this.box(x, h / 2, z, w, h, d); this.box(x, h + 0.12, z, w + 0.5, 0.24, d + 0.5, 'metal');
    for (let y = 4; y < h - 1; y += 5) for (let xx = -w / 2 + 1.5; xx < w / 2 - 0.7; xx += 2.8) {
      if ((Math.floor(y + xx + x) & 3) === 0) continue;
      this.box(x + xx, y, z + d / 2 + 0.025, 0.5, 0.9, 0.05, 'dim', false);
    }
    this.box(x, 0.05, z + d / 2 + 0.7, w + 1, 0.1, 1.4, 'pave');
    if (name) this.sign(name, x, 3, z + d / 2 + 0.08, w * 0.88, 1.3);
  },
  heart(x, z) {
    // This is the plant's shielding and radiators, not a visible, giant black hole.
    this.box(x, 23, z, 9, 46, 9, 'metal');
    const m = this.palette.amber;
    for (const [r, y, tilt] of [[15, 48, 0.22], [11, 52, -0.3], [18, 44, 0]]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(r, 0.25, 6, 64), m); hoop.position.set(x, y, z); hoop.rotation.x = Math.PI / 2 + tilt; World.G.add(hoop);
    }
    const shell = new THREE.Mesh(new THREE.SphereGeometry(8, 24, 16), this.palette.metal); shell.position.set(x, 49, z); World.G.add(shell);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; this.box(x + Math.cos(a) * 8, 49, z + Math.sin(a) * 8, 0.25, 12, 0.25, 'amber', false); }
  },
  build(G, L) {
    this.clear(); this.batches = { stone: [], metal: [], pave: [], amber: [], dim: [], blue: [] };
    this.palette = { stone: this.material('#202124'), metal: this.material('#313238'), pave: this.material('#38363a'), amber: this.material('#ffd18a', true), dim: this.material('#9a6937', true), blue: this.material('#78b9d0', true) };
    const [w, d] = L.size; World.edge = false; World.floorY = -24; World.floorSolid = false;
    World.area = { x0: -w / 2 + 2, x1: w / 2 - 2, z0: -d / 2 + 2, z1: d / 2 - 2 };
    this.box(0, -1, 0, w, 2, d, 'pave');
    // Pavement joints and service covers break up broad surfaces without a texture or screen noise.
    for (let z = -d / 2 + 6; z < d / 2; z += 8) { this.box(0, 0.008, z, w - 2, 0.012, 0.035, 'stone', false); this.box(5, 0.014, z + 2, 1.4, 0.018, 1, 'metal', false); }
    for (const x of [-w / 2 + 3, w / 2 - 3]) this.box(x, 0.15, 0, 3, 0.3, d - 2, 'metal');
    // Low perimeter walls keep the ground route readable; rooftops remain climbable.
    this.box(-w / 2, 2, 0, 1, 4, d); this.box(w / 2, 2, 0, 1, 4, d);
    this.box(0, 2, d / 2, w, 4, 1); this.box(0, 2, -d / 2, w, 4, 1);
    for (let z = -d / 2 + 8; z < d / 2 - 4; z += 14) for (const x of [-8, 8]) this.box(x, 0.012, z, 0.09, 0.024, 6, 'dim', false);
    if (L.id === 'chapel') {
      for (const x of [-23, 23]) { this.tower(x, 4, 15, 24, 14, x < 0 ? 'TOMBAUGH' : 'LOWER RING'); this.tower(x, -39, 13, 16, 22); }
      // Chapel beside the square: an open nave, pews and an antenna bell tower.
      this.box(-20, 0.1, 34, 22, 0.2, 23, 'metal');
      for (const x of [-31, -9]) this.box(x, 5, 34, 0.6, 10, 23);
      this.box(-20, 5, 23, 22, 10, 0.6); this.box(-20, 10, 33, 23, 0.4, 24, 'metal');
      for (const z of [29, 33, 37, 41]) for (const x of [-25, -15]) this.box(x, 0.5, z, 6, 1, 1, 'metal');
      this.box(-20, 0.7, 26, 5, 1.4, 2, 'metal'); this.sign('THE CHAPEL', -20, 8, 45.4, 16, 1.5);
      this.tower(20, -23, 7, 7, 32); for (let i = 0; i < 5; i++) this.box(18 + i, 35 + i % 3, -23, 0.12, 8 + i, 0.12, 'metal');
      this.heart(0, -89); this.sign('THE HEART · TOMBAUGH', 0, 8, -47, 22, 2.2);
    } else if (L.id === 'approach' || L.id === 'line') {
      const labels = L.id === 'approach' ? ['IMPLANTS', 'FOOD / LATE', 'LOWER RING', 'MOTOR CLUB'] : ['REMAIN INDOORS', 'REGIONAL', 'QUARANTINE', 'AI HUB'];
      for (let i = 0; i < 7; i++) for (const side of [-1, 1]) this.tower(side * 23, 70 - i * 25, 14, 18, 12 + (i * 7 % 19), labels[i % 4]);
      // Optional high route: two long wall-runs, awnings and a bridge; street always passes underneath.
      for (const side of [-1, 1]) { this.box(side * 13, 3, 23, 2, 6, 30, 'metal'); this.box(side * 12, 6.2, -18, 6, 0.4, 22, 'metal'); }
      this.box(0, 9, -32, 32, 0.5, 5, 'metal');
      this.ramp(G, { x: 9, z: 51, w: 5, d: 14, lo: 0, hi: 6, up: '-z', color: '#27262a' });
      if (L.id === 'line') for (let z = 35; z > -60; z -= 28) { this.box(-10, 1.2, z, 13, 2.4, 2, 'metal'); this.box(14, 1.2, z - 10, 9, 2.4, 2, 'metal'); this.sign('KEEP CLEAR', 0, 5, z, 10); }
      this.heart(-52, -148);
    } else if (L.id === 'club') {
      // Entry corridor → sunken dance floor → bar → service exit. A balcony loops around the fight.
      for (const x of [-26, 26]) this.box(x, 6, -3, 1, 12, 69, 'metal');
      for (const x of [-18, 18]) { this.box(x, 4.8, -6, 12, 0.5, 43, 'metal'); for (const z of [-23, -5, 14]) this.box(x, 2.3, z, 0.7, 4.6, 0.7, 'metal'); }
      this.ramp(G, { x: -18, z: 23, w: 7, d: 15, lo: 0, hi: 5, up: '-z', color: '#27242b' });
      this.ramp(G, { x: 18, z: 23, w: 7, d: 15, lo: 0, hi: 5, up: '-z', color: '#27242b' });
      for (let x = -10; x <= 10; x += 4) for (let z = -18; z <= 10; z += 4) this.box(x, 0.016, z, 3.6, 0.03, 0.045, 'dim', false);
      this.box(0, 0.65, -25, 16, 1.3, 2, 'metal'); this.box(0, 0.3, -12, 8, 0.6, 4, 'metal');
      for (const x of [-11, 11]) for (const z of [-13, 8]) this.box(x, 2.2, z, 1.4, 4.4, 1.3, 'stone');
      this.sign('MOTOR / OFF', 0, 9, -29, 19, 2.5); this.sign('00:16', 0, 4, -28, 5, 1.1, '#ffc779', 0, true);
      this.sign('SERVICE EXIT', 0, 4.5, -37, 8); this.sign('BAR', 0, 2.8, -24, 4);
      for (const x of [-22, 22]) for (const z of [-18, -4, 10]) { this.box(x, 0.5, z, 3, 1, 2, 'metal'); this.box(x, 0.04, z - 2, 3.2, 0.06, 0.2, 'amber', false); }
    } else if (L.id === 'home') {
      this.tower(-22, -20, 14, 24, 21, 'FOURTH STREET'); this.tower(22, -20, 14, 24, 26, 'REPAIRS');
      for (const x of [-15, 15]) this.box(x, 4, 9, 0.6, 8, 35); this.box(0, 4, -8, 30, 8, 0.7); this.box(0, 8, 9, 30, 0.4, 35, 'metal');
      this.box(-9, 0.85, 1, 7, 1.7, 2, 'metal'); this.box(9, 0.85, 1, 7, 1.7, 2, 'metal');
      this.box(0, 0.5, -4, 5, 1, 3, 'metal'); this.box(-9, 2.7, -3, 1.5, 0.1, 0.9, 'blue', false);
      this.sign('W32.STUXNET / 2010', -8, 4, -7.55, 8, 1.1); this.sign('TWO SEATS', 8, 2.8, 0, 4, 0.7);
      this.box(8, 1.9, 0, 0.4, 0.6, 0.4, 'dim'); this.sign('VEE + CLYDE / REPAIRS', 0, 6.3, 26.6, 21, 1.6);
      // Walk around the workshop to reach the scrapyard; no forced room or locked camera.
    } else if (L.id === 'yard') {
      for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1, z = 35 - Math.floor(i / 2) * 15; this.tower(side * (17 + i % 3 * 8), z, 10, 9, 2 + i % 5 * 2); }
      for (const x of [-27, 27]) this.box(x, 12, -15, 1.5, 24, 2, 'metal'); this.box(0, 24, -15, 58, 1.5, 3, 'metal');
      this.box(0, 9, -15, 1, 18, 1, 'metal'); this.box(0, 2, -15, 9, 3, 5, 'metal');
      this.ramp(G, { x: -17, z: 46, w: 7, d: 12, lo: 0, hi: 3, up: '-z' });
      this.sign("IF IT EXPLODES IT'S NOT FOR SALE", 0, 7, 43, 28, 1.8); this.heart(63, -105);
    } else if (L.id === 'ring') {
      for (let i = 0; i < 5; i++) for (const side of [-1, 1]) { const x = side * 27, z = 52 - i * 27; this.tower(x, z, 13, 19, 12 + i * 3); this.box(side * 18, 1, z, 4, 2, 5, 'metal'); this.box(side * 18, 3.3, z, 7, 0.25, 8, 'metal'); this.sign(i % 2 ? 'BREAD' : 'HOT FOOD', side * 18, 3, z + 4.1, 6, 0.8); }
      this.sign('LOWER RING / 18:16', 0, 8, -28, 20, 1.6, '#ffc779', 0, true); this.heart(0, -145);
    } else if (L.id === 'works') {
      for (const x of [-12, 12]) this.box(x, 6, 0, 1, 12, 150, 'metal'); this.box(0, 12, 0, 25, 0.7, 150, 'metal');
      for (let z = -68; z <= 68; z += 2) for (const x of [-11.3, 11.3]) this.box(x, 5, z, 0.4, 10, 0.3, 'stone');
      for (let z = -64; z < 65; z += 12) { this.box(0, 11, z, 23, 0.4, 0.4, 'metal'); this.box(-10.7, 3, z, 0.05, 3, 0.8, 'amber', false); }
      for (const x of [-9, 9]) this.box(x, 9.5, 0, 0.8, 0.8, 144, 'dim', false);
      this.sign('OUTER SHIELDING / SERVICE 04', 0, 7, 48, 17); this.sign('CUT BETWEEN BRACES / NEVER THROUGH', 0, 5, -45, 19, 1.2);
      this.box(7, 1, 14, 6, 2, 6, 'metal'); this.box(-7, 1, -20, 6, 2, 6, 'metal');
    } else if (L.id === 'strip') {
      for (let i = 0; i < 5; i++) for (const side of [-1, 1]) this.tower(side * (24 + i % 2 * 9), 53 - i * 29, 16, 20, 10 + (i * 11 % 24), i === 0 ? 'VACANCY' : '');
      for (const z of [29, -33]) { this.box(0, 0.06, z, 17, 0.12, 18, 'metal'); this.box(0, 0.13, z, 14, 0.05, 15, 'blue', false); }
      for (const side of [-1, 1]) this.box(side * 13, 7, -9, 15, 0.4, 5, 'metal');
      this.ramp(G, { x: -16, z: 74, w: 5, d: 15, lo: 0, hi: 10, up: '-z' });
      this.sign('LOVE TOWN', 0, 16, 60, 31, 4, '#b38a5f'); this.sign('HONEYMOON SUITES / CLOSED', 0, 11, 60, 26, 1.5); this.heart(-77, -140);
    } else if (L.id === 'port') {
      for (const x of [-32, 32]) this.box(x, 8, 0, 1, 16, 104, 'metal');
      for (let z = -40; z <= 40; z += 20) { this.box(0, 14, z, 66, 0.6, 1, 'metal'); for (const x of [-31, 31]) this.box(x, 7, z, 0.6, 14, 1, 'metal'); }
      for (const x of [-18, 18]) for (const z of [23, 12, 1, -10]) this.box(x, 0.55, z, 15, 1.1, 1.2, 'metal');
      this.box(0, 1, -28, 18, 2, 3, 'metal'); this.sign('ALL DEPARTURES SUSPENDED', 0, 9, -32, 28, 2.5);
      for (const x of [-22, 22]) { this.sign(x < 0 ? '01 / EARTH' : '02 / MARS', x, 5, -46, 15); this.box(x, 2.5, -48, 15, 5, 1, 'metal'); }
      this.sign('TOMBAUGH / DEPARTURES', 0, 11, 30, 28, 2); this.sign('12:16', 0, 5, -31, 7, 1.4, '#ffc779', 0, true);
    }
    this.sign(L.next === 'chapel' ? 'RETURN TO THE SQUARE' : 'CONTINUE →', L.exit[0], 2.8, L.exit[1] - 0.5, 9);
    // One draw per architectural material, independent of how many windows or braces there are.
    const geo = new THREE.BoxGeometry(1, 1, 1), mx = new THREE.Matrix4();
    for (const [key, rows] of Object.entries(this.batches)) { if (!rows.length) continue; const inst = new THREE.InstancedMesh(geo, this.palette[key], rows.length); rows.forEach(([x, y, z, w1, h, d1], i) => { mx.makeScale(w1, h, d1); mx.setPosition(x, y, z); inst.setMatrixAt(i, mx); }); inst.computeBoundingSphere(); G.add(inst); }
    this.batches = null;
    World.fogBaseTarget.setRGB(0.009, 0.008, 0.011); World.fogBase.copy(World.fogBaseTarget); World.fogDensity = World.fogDensityTarget = 0.004;
  },
  tick(seconds) { const m = Math.floor(seconds / 60); if (m === this.minute) return; this.minute = m; const t = Campaign.clockText(seconds); for (const paint of this.clocks) paint(t); },
};

const CLUB_WALK_LINES = [[65, 'VEE: How long do you think until that gate is built?'], [37, 'CLYDE: They keep saying five years.'], [8, 'VEE: You reckon we could honeymoon on Mars someday?'], [-22, "CLYDE: On Mars? We could honeymoon anywhere. That's the whole point of it."], [-51, "CLYDE: Well. After the jar's full."]];

const Campaign = {
  SAVE: 'tombaugh_campaign_v1', place: 'chapel', stage: 0, clock: 86220, explore: false, queue: [], fightT: 0, safe: null, serial: 0, syncT: 0,
  get def() { return TOMBAUGH.find((p) => p.id === this.place) || TOMBAUGH[0]; },
  clockText(t = this.clock) { const s = Math.floor(t) % 86400; return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}`; },
  data() { return { v: 1, place: this.place, stage: this.stage, clock: this.clock, explore: this.explore, serial: this.serial }; },
  clean(s) {
    if (!s || s.v !== 1 || !TOMBAUGH.some((d) => d.id === s.place)) return null;
    const stage = Number.isInteger(s.stage) ? clamp(s.stage, 0, 5) : 0;
    if (!s.explore && !['chapel', 'approach', 'club', 'home'].includes(s.place)) return null;
    return { v: 1, place: s.place, stage, clock: Number.isFinite(s.clock) ? clamp(s.clock, 0, 345600) : 86220, explore: !!s.explore, serial: Number.isInteger(s.serial) ? s.serial : 0 };
  },
  save() { if (!this.explore && !Net.guest_) store.set(this.SAVE, this.data()); },
  start(saved = null, exploreId = null) {
    const s = exploreId ? { v: 1, place: exploreId, stage: 0, clock: (TOMBAUGH.find((d) => d.id === exploreId) || TOMBAUGH[0]).clock, explore: true, serial: this.serial + 1 } : this.clean(saved) || { v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: this.serial + 1 };
    if (Net.guest_ && !Net.applying) { Net.send('ev', { t: 'campaignReq', save: s, join: !exploreId && (Game.mode !== 'campaign' || Game.state === 'title') }); return; }
    this.enter(s);
    if (Net.host_) Net.send('ev', { t: 'campaignEnter', save: this.data() });
  },
  enter(s) {
    s = this.clean(s); if (!s) return;
    Object.assign(this, s); this.serial++; this.awaitingHost = Net.guest_;
    Game.mode = 'campaign'; World.load(this.def); Game.begin(true);
    if (Settings.get('breakables')) { for (const [x, z] of [[-7, 27], [7, 27], [-9, -28], [9, -28]]) if (!World.solidAt(x, 1, z)) Breakables.add('crate', x, 0, z, 0); } this.queue = []; this.fightT = 0; this.syncT = 0; this.dialogue = null; this.lineT = 0; this.talkI = 0;
    const [x, z] = this.def.start; Player.init(x, z); Player.y = 0; Player.onGround = true; Player.yaw = Math.PI; Player.fig.setVisible(true);
    Player.apexY = 0; this.safe = { x, y: 0, z }; Cam.yaw = 0; Cam.look.set(x, 1.3, z); Cam.pos.set(x, 3, z + 5);
    Game.wave = 1; Game.banner = { text: this.def.name.toUpperCase(), over: this.explore ? 'EXPLORE TOMBAUGH · LOCATIONS IN PROGRESS' : 'CHAPTER 1 · THE CLUB', t: 0 };
    Prompt.cur = null; this.checkpoint = { ...this.data() }; this.save();
    if (!this.explore && this.place === 'club' && this.stage >= 2 && this.stage <= 3 && !Net.guest_) this.wave(this.stage);
    if (Net.guest_) Net.stepAside(); this.ui(); this.updateUI();
  },
  objective() {
    if (this.explore) return this.def.note;
    if (this.place === 'chapel') return 'Leave the chapel square. The club is in the lower ring.';
    if (this.place === 'approach') return 'Reach the club at the far end of the street.';
    if (this.place === 'home') return 'Home. The opening combat pass ends here.';
    return ['Find the bar beyond the dance floor.', 'Stay by the bar until 00:17.', 'Survive the taken on the dance floor.', 'The arriving security force has turned. Survive.', 'Get through the service exit. Go home.', 'Go home.'][this.stage];
  },
  nearExit(p = Player) { const e = this.def.exit; return p.state !== 'dead' && Math.hypot(p.x - e[0], p.z - e[1]) < 5 && Math.abs(p.y) < 2; },
  action() {
    if (this.awaitingHost && !Net.connected) return '';
    if (!this.explore && this.place === 'club') { if (this.stage === 0 && Math.hypot(Player.x, Player.z + 21) < 7 && Player.y < 2) return 'Wait at the bar · 00:17'; if (this.stage < 4) return ''; }
    if (!this.explore && this.place === 'home') return '';
    return this.nearExit() ? `Go to ${TOMBAUGH.find((d) => d.id === this.def.next).name}` : '';
  },
  use() {
    if (Game.mode !== 'campaign' || Game.state !== 'play' || Player.state === 'dead' || !this.action()) return;
    if (Net.guest_) { Net.send('ev', { t: 'campaignUse' }); return; }
    if (!this.explore && this.place === 'club' && this.stage === 0) { this.clock = Math.max(this.clock, 87420); this.stage = 2; this.wave(2); this.checkpoint = { ...this.data() }; this.save(); this.sync(true); return; }
    this.travel();
  },
  travel() {
    if (Net.connected && Partner.here && (!this.nearExit(Partner) || Partner.state === 'dead')) { this.say('Wait for your partner at the exit.'); return; }
    const next = this.def.next;
    if (!this.explore && this.place === 'home') return;
    const stage = next === 'club' ? 0 : next === 'home' ? 5 : 0;
    this.start({ v: 1, place: next, stage, clock: next === 'club' ? Math.max(this.clock, 87360) : this.clock, explore: this.explore, serial: this.serial });
  },
  wave(stage) {
    this.stage = stage; this.fightT = 0;
    const types = stage === 2 ? ['ronin', 'ronin', 'ronin', 'gunner', 'ronin', 'dancer', 'ronin', 'ronin'] : ['brute', 'gunner', 'ronin', 'dancer', 'gunner', 'brute'];
    const count = Net.connected ? types.length + 4 : types.length;
    this.queue = Array.from({ length: count }, (_, i) => ({ type: types[i % types.length], at: i * 1.25, x: (i % 2 ? -1 : 1) * (5 + i % 3 * 2), z: 8 - Math.floor(i / 2) * 7 }));
    Game.wave = stage === 2 ? 2 : 4;
    Game.banner = { text: stage === 2 ? '00:17' : 'THEY TURNED TOO', over: stage === 2 ? 'THE CLUB' : 'SECURITY', t: 0 };
    this.say(stage === 2 ? 'The eyes in the crowd turn blue.' : 'The security force arrives. Their eyes turn blue too.');
  },
  say(text, seconds = 5) { this.dialogue = text; this.lineT = seconds; },
  sync(force = false) {
    if (!Net.host_ || (!force && this.syncT > 0)) return; this.syncT = 0.5;
    Net.send('ev', { t: 'campaignState', place: this.place, stage: this.stage, clock: this.clock, explore: this.explore, line: this.dialogue, left: this.queue.length });
  },
  tick(dt) {
    if (Game.mode !== 'campaign') { if (this.el) this.el.hidden = true; return; }
    if (Player.state === 'dead' && !Net.connected) { this.updateUI(); return; }
    if (Game.state !== 'play' && !(Net.connected && Game.state === 'paused')) { this.updateUI(); return; }
    this.clock += dt; this.syncT -= dt; this.lineT -= dt; if (this.lineT <= 0) this.dialogue = null;
    TownArt.tick(this.clock);
    const P = Player;
    if (P.onGround && P.state !== 'dead' && P.y >= 0 && Math.abs(P.x) < this.def.size[0] / 2 - 2 && Math.abs(P.z) < this.def.size[1] / 2 - 2) this.safe = { x: P.x, y: P.y, z: P.z };
    if (P.y < -12 && P.state !== 'dead') { P.x = this.safe.x; P.y = this.safe.y; P.z = this.safe.z; P.vx = P.vy = P.vz = 0; P.state = 'free'; P.onGround = true; P.hp = Math.max(1, P.hp - 15); P.iframes = 1; }
    if (Game.state === 'play' && Input.take('use', 0.15)) this.use();
    if (!Net.guest_ && !this.awaitingHost) {
      if (!this.explore && this.place === 'approach') {
        const lines = CLUB_WALK_LINES;
        if (!this.dialogue && this.talkI < lines.length && P.z < lines[this.talkI][0]) this.say(lines[this.talkI++][1], 6);
      }
      if (!this.explore && this.place === 'club' && (this.stage === 2 || this.stage === 3)) {
        this.fightT += dt;
        if (this.queue.length && this.queue[0].at <= this.fightT && Enemies.list.filter((e) => e.alive).length < (Net.connected ? 8 : 6)) { const q = this.queue.shift(); const e = Enemies.spawn(q.type, q.x, q.z, { spawn: 'walk', hpMult: Net.connected ? 1.2 : 1, leash: World.area }); e.fig.eye.material.color.set('#58bfff'); }
        if (!this.queue.length && !Enemies.list.some((e) => e.alive) && !Game.release) {
          if (this.stage === 2) { this.wave(3); this.checkpoint = { ...this.data() }; this.save(); }
          else { this.stage = 4; this.say('The service exit is clear. Get home.'); this.checkpoint = { ...this.data() }; this.save(); }
          this.sync(true);
        }
      }
      this.sync();
    }
    this.updateUI();
  },
  ui() {
    if (this.el) return;
    const el = document.createElement('section'); el.id = 'campaign-hud';
    el.innerHTML = '<div class="cp-heading"></div><div class="cp-objective"></div><div class="cp-line" aria-live="polite"></div><button class="cp-action" type="button"></button>';
    const css = document.createElement('style'); css.textContent = '#campaign-hud{position:fixed;left:50%;top:max(72px,10vh);transform:translateX(-50%);width:min(580px,86vw);text-align:center;pointer-events:none;z-index:12;color:#f4efe4;text-shadow:0 2px 4px #000;font:12px/1.5 "Chivo Mono",monospace}#campaign-hud[hidden]{display:none}.cp-heading{color:#e7b576;letter-spacing:.12em;font-size:11px}.cp-objective{margin-top:6px}.cp-line{position:fixed;top:56vh;left:50%;transform:translateX(-50%);width:min(640px,85vw);background:#050505db;padding:10px 14px;border-left:2px solid #b68144;font-size:14px}.cp-line:empty{display:none}.cp-action{pointer-events:auto;margin-top:12px;background:#0a0907e8;border:1px solid #b68a56;color:#ffdfa2;padding:12px 20px;font:inherit;cursor:pointer}.cp-action[hidden]{display:none}@media(max-height:500px){#campaign-hud{top:48px}.cp-objective{font-size:10px}.cp-line{top:47vh;font-size:11px}}';
    document.head.appendChild(css); document.body.appendChild(el); this.el = el;
    el.querySelector('button').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.use(); });
  },
  updateUI() {
    this.ui(); this.el.hidden = Game.mode !== 'campaign' || Game.state !== 'play'; if (this.el.hidden) return;
    this.el.querySelector('.cp-heading').textContent = `${this.explore ? 'EXPLORATION' : 'CHAPTER 1'} · DAY ${Math.floor(this.clock / 86400) + 1} · ${this.clockText()}`;
    this.el.querySelector('.cp-objective').textContent = this.awaitingHost && !Net.connected ? 'Host disconnected. Reconnect, or retry this checkpoint solo.' : this.objective(); this.el.querySelector('.cp-line').textContent = this.dialogue || '';
    const a = this.action(), b = this.el.querySelector('button'); b.hidden = !a; b.textContent = `${Touch.on ? '' : Input.label('use') + ' · '}${a}`;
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
