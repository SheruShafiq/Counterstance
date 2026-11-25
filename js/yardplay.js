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

{ const t0 = Game.tick; Game.tick = function (dt) { t0.call(this, dt); try { Spar.tick(dt); } catch (e) { console.error('spar', e); } }; }
