// ─── Counterstance 3D · the stutter recorder: every long frame, with what was happening (CS-232) ───
'use strict';
// The user, 2026-10-12: "All of these sound great go for it!" (FB-610; the pitch: "it turns 'it stuttered when…' into a list of causes
// ranked by cost, and it's how we answer whether 120 fps is reachable", QUESTIONS 141). Every frame is timed (the interval since the last
// and the game's own work in it); a frame much longer than the ones around it is kept with its tags: shaders compiled for the first time,
// meshes or textures uploaded, a garbage collection (Chrome: the heap shrank), sounds rendered on the main thread, the sim's catch-up steps,
// what the fight held (enemies, a Counter, the hero's state). F3 shows the count and the top causes; a saved moment carries the log
// (js/replay.js), and `node dev/tools/stutter.mjs <moment>` ranks it. The cost when nothing stutters: two clock reads and four numbers a frame.
const Stutter = {
  log: [], MAX: 400, ivs: new Float32Array(120), k: 0, n: 0, last: null, heap: 0, progs: 0, geos: 0, texs: 0, bakeMs: 0,
  init() {
    const S = this, frame = Game.frame;
    Game.frame = function (now) {
      if (typeof Replay !== 'undefined' && Replay.playing) return frame.call(this, now); // (a replay's frames aren't the machine's)
      const t0 = performance.now(), iv = S.last == null ? 0 : now - S.last; S.last = now;
      try { return frame.call(this, now); } finally { S.after(iv, performance.now() - t0); }
    };
    const resume = Game.resume; Game.resume = function (...a) { S.last = null; return resume.apply(this, a); }; // (a pause isn't a stutter)
  },
  // the long frame: past 25 ms and past twice the recent median (a 120 Hz screen's 17 ms frame counts; a 60 Hz one's doesn't)
  after(iv, work) {
    const inf = R.renderer && R.renderer.info, pl = R.renderer && R.renderer._pipelines, progs = pl && pl.caches ? pl.caches.size : 0, /* (r187's pipelines, each a shader pair compiled once) */ geos = inf ? inf.memory.geometries : 0, texs = inf ? inf.memory.textures : 0;
    const heap = performance.memory ? performance.memory.usedJSHeapSize : 0;
    if (iv > 0 && Game.state === 'play' && !document.hidden) {
      const med = this.median();
      if (iv > 25 && iv > med * 2.2 && this.n > 30) {
        const tags = [];
        if (progs > this.progs) tags.push(`shaders +${progs - this.progs}`);
        if (geos > this.geos + 2) tags.push(`meshes +${geos - this.geos}`);
        if (texs > this.texs) tags.push(`textures +${texs - this.texs}`);
        if (heap && this.heap - heap > 2e6) tags.push(`gc ${((this.heap - heap) / 1e6).toFixed(0)} MB`);
        const b = Sound.bakeStats ? Sound.bakeStats().ms : 0; if (b > this.bakeMs + 2) tags.push(`sound baked ${(b - this.bakeMs).toFixed(0)} ms`); this.bakeMs = b;
        if (Perf.steps >= 4) tags.push(`sim ${Perf.steps} steps`);
        if (work > iv * 0.6) tags.push('our code'); else tags.push('outside our code');
        const e = { at: +(Time.real).toFixed(2), ms: +iv.toFixed(1), work: +work.toFixed(1), med: +med.toFixed(1), tags, hero: Player.hero, state: Player.state, foes: Enemies.list.reduce((c, q) => c + (q.alive ? 1 : 0), 0),
          counter: Game.release ? Game.release.form || 'release' : null, mode: Game.mode, rec: typeof Replay !== 'undefined' && Replay.rec ? Replay.rec.f.length : null };
        this.log.push(e); if (this.log.length > this.MAX) this.log.shift();
      }
      this.ivs[this.k] = iv; this.k = (this.k + 1) % this.ivs.length; this.n = Math.min(this.ivs.length, this.n + 1);
    }
    this.progs = progs; this.geos = geos; this.texs = texs; if (heap) this.heap = heap;
  },
  median() { if (!this.n) return 16.7; const a = Array.from(this.ivs.subarray(0, this.n)).sort((x, y) => x - y); return a[a.length >> 1]; },
  // the causes, ranked by the time they cost (a stutter's cost: its length past the median)
  causeOf(e) { return e.tags.find((t) => /^(shaders|meshes|textures|gc|sound baked)/.test(t))?.split(' ')[0] || (e.tags.includes('our code') ? (e.tags.some((t) => /^sim/.test(t)) ? 'sim catch-up' : 'our code') : 'outside our code'); },
  rank(log = this.log) { const by = {}; for (const e of log) { const c = this.causeOf(e), r = by[c] || (by[c] = { cause: c, n: 0, ms: 0 }); r.n++; r.ms += Math.max(0, e.ms - e.med); } return Object.values(by).sort((a, b) => b.ms - a.ms); },
  line() { if (!this.log.length) return 'stutters: none yet'; const r = this.rank().slice(0, 3); return `stutters ${this.log.length} · ` + r.map((x) => `${x.cause} ${x.n}× (${Math.round(x.ms)} ms)`).join(' · '); },
  clear() { this.log.length = 0; },
};
