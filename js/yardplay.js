// ─── The yard's games: things that happen when you walk into them ───────────
// The Riggers' Yard was a range you had to set up yourself (the user, 2026-11-25: "it can be alot more fun I think, it looks a little
// boring"). Its ring now spars with you: step in and a drum calls the first pair down; clear them and the next wave comes, bigger, one
// more each time, the heavier ones and the guns joining; step out (or go down) and they stand down. Nothing written on the screen: the
// drum, the drop and the ring are the whole of it.
// A system, not the yard's alone: any place whose plan has a { k: 'ring', x, z, r } part spars in it (Spar.rings reads the plan), in the
// Playground or in a place explored as a sandbox. The host runs it in co-op, like every enemy.
'use strict';

const Spar = {
  // a wave's people, by number: the first two are swordsmen, then a gun, a brute, a dancer, then the elite
  WAVES: [['ronin', 'ronin'], ['ronin', 'ronin', 'gunner'], ['ronin', 'brute', 'ronin', 'gunner'], ['ronin', 'dancer', 'brute', 'gunner', 'ronin'], ['brute', 'dancer', 'ronin', 'gunner', 'ronin', 'dancer']],
  IN: 0.6, OUT: 2.5, GAP: 2.2, BELL: 1.1,
  ph: 'idle', T: 0, n: 0, mine: new Set(), ring: null, key: null,
  rings() {
    const L = World.layout, P = L && typeof Plan !== 'undefined' && Plan.applies(L);
    if (this.key !== L) { this.key = L; this.list = P ? P.parts.filter((p) => p.k === 'ring' && p.r).map((p) => ({ x: p.x, z: p.z, r: p.r - 1 })) : []; this.stop(true); }
    return this.list;
  },
  on() { return (Game.mode === 'playground' || (typeof PG !== 'undefined' && PG.active)) && !Net.guest_; },
  inside(R, p = Player) { return p.state !== 'dead' && Math.hypot(p.x - R.x, p.z - R.z) < R.r && p.y < 6; },
  tick(dt) {
    if (!this.on()) { if (this.ph !== 'idle') this.stop(); return; }
    const list = this.rings(); if (!list.length) return;
    if (this.ph === 'idle') {
      const R = list.find((r) => this.inside(r)); this.T = R ? this.T + dt : 0;
      if (R && this.T > this.IN) { this.ring = R; this.n = 0; this.bell(); }
      return;
    }
    const R = this.ring; this.T += dt;
    // out of the ring a while, or down: they stand down
    this.outT = this.inside(R) ? 0 : (this.outT || 0) + dt;
    if (this.outT > this.OUT || Player.state === 'dead') { this.stop(); return; }
    for (const e of this.mine) if (!e.alive) this.mine.delete(e);
    if (this.ph === 'bell' && this.T > this.BELL) this.wave();
    else if (this.ph === 'fight' && !this.mine.size) { this.ph = 'gap'; this.T = 0; }
    else if (this.ph === 'gap' && this.T > this.GAP) this.bell();
  },
  bell() { this.ph = 'bell'; this.T = 0; this.outT = 0; Net.muted++; try { Sound.taiko(Sound.now(), 1 + Math.min(this.n, 6) * 0.06); } finally { Net.muted--; } },
  wave() {
    const R = this.ring, W = this.WAVES, k = this.n++, list = (W[k] || W[W.length - 1]).concat(k >= W.length ? Array(Math.min(4, k - W.length + 1)).fill('ronin') : []);
    const elite = k >= W.length + 1, a0 = Math.atan2(Player.x - R.x, Player.z - R.z) + Math.PI; // (they come in across the ring from you)
    list.forEach((type, i) => {
      const a = a0 + (i - (list.length - 1) / 2) * Math.min(0.55, 2.6 / list.length), r = type === 'gunner' ? R.r - 0.5 : R.r - 2.5;
      const e = Enemies.spawn(type, R.x + Math.sin(a) * r, R.z + Math.cos(a) * r, { spawn: 'drop', elite: elite && i === 0 && !ETYPES[type].boss });
      if (e) { this.mine.add(e); FX.ring(e.x, 0.04, e.z, 1.6, 0.2, { color: e.cfg.rim, life: 0.6, thick: 0.06, ground: true, ease: 'inCubic' }); }
    });
    this.ph = 'fight'; this.T = 0;
  },
  // they stand down: a bow out, not a death (no Weight, no report)
  stop(quiet) {
    if (!quiet) for (const e of this.mine) if (e.alive) e.die({ dir: [e.x - Player.x, e.z - Player.z], power: 0.4, kind: 'recoil' });
    this.mine.clear(); this.ph = 'idle'; this.T = 0; this.outT = 0; this.ring = null;
  },
};

// ─── The lap: hoops round the yard, against the crews' clock ─────────────────
// A lap of the yard's stations through lit hoops: out along the run lane, into the mast grove, up onto the chimney's landing block,
// through the chimney, onto the top of the wall rack's tallest wall, down the vault lane and home through the hoop you started at. The
// next hoop burns bright, the rest are embers; the clock on its mast by the muster square runs from the first hoop and keeps your best
// (this browser's). A place's plan may name its own: { k: 'lap', list: [[x, z, y?], ...] } (y: the hoop's middle above the ground there).
const Lap = {
  YARD: [[16, 34], [116, 34], [80, -65], [34.25, -152], [34.25, -22], [10, -40], [-20, 56]],
  BOARD: [8, 26, 0], // where the clock stands, and its turn (it faces the start)
  R: 2.6, key: null, hoops: [], next: 0, t: 0, run: false, best: 0,
  places() {
    const L = World.layout, P = L && typeof Plan !== 'undefined' && Plan.applies(L), part = P && P.parts.find((p) => p.k === 'lap');
    return part ? part.list : P && P.id === 'yard' ? this.YARD : null;
  },
  build(list) {
    const THREE = window.THREE, k = R.gpu ? 10 : 1, n = list.length; this.drop();
    const g = this.group = new THREE.Group(); g.name = 'lap'; R.scene.add(g);
    this.hoops = list.map(([x, z, y], i) => {
      const gy = World.groundAt(x, z), [px, pz] = list[(i + n - 1) % n], [nx, nz] = list[(i + 1) % n];
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb35c').multiplyScalar(k), toneMapped: true, fog: false });
      const o = new THREE.Mesh(new THREE.TorusGeometry(this.R, 0.1, 8, 48), m); o.position.set(x, (y ?? gy) + this.R + 0.15, z); o.rotation.y = Math.atan2(nx - px, nz - pz); g.add(o);
      return { o, m, x, y: o.position.y, z };
    });
    // the clock: a board on a mast, its face a canvas
    const [bx, bz, by] = this.BOARD, c = this.canvas = document.createElement('canvas'); c.width = 512; c.height = 192; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.875), new THREE.MeshBasicMaterial({ map: this.tex, color: new THREE.Color(1, 1, 1).multiplyScalar(R.gpu ? 4 : 1), fog: false }));
    face.position.set(bx, 6, bz + 0.13); face.rotation.y = by; g.add(face);
    const dark = new THREE.MeshStandardMaterial({ color: '#1c232b', roughness: 0.6 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.3, 0.24), dark); back.position.set(bx, 6, bz); back.rotation.y = by; g.add(back);
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 0.3), dark); mast.position.set(bx, 2.5, bz - 0.1); g.add(mast);
    try { this.best = +localStorage.getItem('cs.lap.' + (World.layout.id || 'yard')) || 0; } catch (e) { this.best = 0; }
    this.next = 0; this.run = false; this.t = 0; this.shown = ''; this.paint();
  },
  drop() { if (this.group) { this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); this.group.removeFromParent(); this.group = null; if (this.tex) this.tex.dispose(); } this.hoops = []; },
  fmt(t) { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`; },
  paint() {
    const txt = (this.run ? this.fmt(this.t) : this.last ? this.fmt(this.last) : '0:00.00') + '|' + (this.best ? this.fmt(this.best) : '');
    if (txt === this.shown) return; this.shown = txt;
    const g = this.canvas.getContext('2d'), [big, small] = txt.split('|');
    g.fillStyle = '#07090b'; g.fillRect(0, 0, 512, 192);
    g.fillStyle = this.run ? '#ffc070' : '#d89a58'; g.font = 'bold 108px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(big, 256, 82);
    if (small) { g.fillStyle = '#8fd0c8'; g.font = 'bold 34px "Courier New", monospace'; g.fillText(small, 256, 162); }
    this.tex.needsUpdate = true;
  },
  tick(dt) {
    const list = (Game.mode === 'playground' || (typeof PG !== 'undefined' && PG.active)) ? this.places() : null;
    if (this.key !== World.layout || !list !== !this.group) { this.key = World.layout; if (list) this.build(list); else this.drop(); }
    if (!this.group) return;
    const P = Player, H = this.hoops, n = H.length;
    if (this.run) { this.t += dt; if (P.state === 'dead' || this.t > 600) { this.run = false; this.next = 0; } }
    const h = H[this.next % n]; this.cool = Math.max(0, (this.cool || 0) - dt); // (the hoop you finished in starts no new lap till you're out of it)
    if (h && P.state !== 'dead' && !(this.cool > 0 && !this.run) && Math.hypot(P.x - h.x, P.y + 1 - h.y, P.z - h.z) < this.R) {
      if (this.next >= n) Sound.taiko(Sound.now(), 0.8); else Sound.ui();
      if (!this.run) { this.run = true; this.t = 0; this.next = 1; }
      else if (this.next >= n) { this.run = false; this.last = this.t; if (!this.best || this.t < this.best) { this.best = this.t; try { localStorage.setItem('cs.lap.' + (World.layout.id || 'yard'), String(this.t)); } catch (e) {} } this.next = 0; this.cool = 2.5; }
      else this.next++;
    }
    // the next hoop bright, the rest embers (the start hoop, waiting, a slow breath)
    this.bt = (this.bt || 0) + dt; const breathe = 0.55 + 0.45 * Math.sin(this.bt * 2.5); // (on the game's clock, not the wall's: the same frame lit the same way every run, jumps round 3)
    H.forEach((q, i) => { const on = i === this.next % n; q.m.opacity = 1; q.o.scale.setScalar(on ? 1 : 0.92); q.m.color.set(on ? '#ffd9a0' : '#7a4a22').multiplyScalar((R.gpu ? 10 : 1) * (on ? (this.run ? 1.2 : breathe) : 0.25)); });
    this.paint();
  },
};

{ const t0 = Game.tick; Game.tick = function (dt) { t0.call(this, dt); try { Spar.tick(dt); Lap.tick(dt); } catch (e) { console.error('yardplay', e); } }; }
