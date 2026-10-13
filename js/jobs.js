'use strict';
// ─── Jobs: the game's worker threads, for any kernel (CS-139, 2026-10-13; the kernels are js/kernels.js) ──────────────────────────────────
// The user: "get the worker up and working, and don't just build it for one isolated case but as a reusable system that we can easily scale
// with as many things as we feel like". Two ways to use it:
//   const h = Jobs.run('cloth', args); ...other work...; Jobs.join(h);   in-frame work: started early, its result needed before the draw.
//       With shared memory (the page cross-origin isolated: vercel.json and the dev servers send COOP/COEP), a worker does it while the main
//       thread carries on, and join() waits for its flag. Without it, run() does the work right there (the same kernel), and join() is free.
//   await Jobs.async('name', args)   background work (a bake, a build): a promise; in a worker by message, else at once on the main thread.
// The arrays an in-frame job writes must come from Jobs.f32 / Jobs.i32 (shared when isolated, plain otherwise): a plain array would be
// copied into the worker and the result lost, so run() keeps such a job on the main thread. Workers are made from the kernels' own source
// (a blob), so they work on the live site, in the one-file build and in the harness alike. Settings → Graphics → Worker threads (rule 10).
const Jobs = {
  workers: [], next: 0, flags: null, slot: 0, asyncN: 0, waiting: new Map(), broken: false, stats: { run: 0, inline: 0, waitMs: 0 },
  get shared() { return typeof SharedArrayBuffer !== 'undefined' && !!self.crossOriginIsolated; },
  get on() { return !this.broken && this.workers.length > 0 && Settings.get('workers') !== false; },
  init() {
    if (this.workers.length || typeof Worker === 'undefined') return;
    const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 2)); // (the main thread, the audio thread and the GPU's keep theirs)
    if (this.shared) this.flags = new Int32Array(new SharedArrayBuffer(4 * 256));
    const src = `'use strict'; self.KERNELS = {};\n${Object.keys(KERNELS).map((k) => `KERNELS[${JSON.stringify(k)}] = ${KERNELS[k].toString()};`).join('\n')}
let flags = null;
onmessage = (e) => { const m = e.data; if (m.init) { flags = m.flags; return; }
  let r, err; try { r = KERNELS[m.name](m.args); } catch (x) { err = String(x && x.stack || x); }
  if (m.slot >= 0) { if (err) console.error('job ' + m.name, err); Atomics.store(flags, m.slot, err ? 2 : 1); } else postMessage({ id: m.id, r, err }); };`;
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    try { for (let i = 0; i < n; i++) { const w = new Worker(url); w.onmessage = (e) => this.reply(e.data); w.onerror = (e) => { console.error('worker', e.message); this.broken = true; }; w.postMessage({ init: true, flags: this.flags }); this.workers.push(w); } }
    catch (e) { console.error('workers', e); this.workers.length = 0; }
  },
  // memory a worker can write: shared when isolated, plain otherwise (the same code either way)
  f32(n) { return this.shared ? new Float32Array(new SharedArrayBuffer(4 * n)) : new Float32Array(n); },
  f64(n) { return this.shared ? new Float64Array(new SharedArrayBuffer(8 * n)) : new Float64Array(n); },
  i32(n) { return this.shared ? new Int32Array(new SharedArrayBuffer(4 * n)) : new Int32Array(n); },
  sharable(args) { for (const k in args) { const v = args[k]; if (ArrayBuffer.isView(v) && !(v.buffer instanceof SharedArrayBuffer)) return false; } return true; },
  // in-frame: start it (a worker if one can, else here and now); join before using what it wrote
  run(name, args) {
    this.stats.run++;
    if (!this.on || !this.shared || !this.sharable(args)) { this.stats.inline++; KERNELS[name](args); return -1; }
    const s = this.slot; this.slot = (this.slot + 1) & 255; Atomics.store(this.flags, s, 0);
    this.workers[this.next].postMessage({ name, args, slot: s }); this.next = (this.next + 1) % this.workers.length;
    return s;
  },
  join(h) {
    if (h < 0) return; const F = this.flags, t0 = performance.now();
    while (Atomics.load(F, h) === 0) { if (performance.now() - t0 > 1000) { console.warn('a worker job took over a second (the machine is overloaded?): worker threads off for this session, the work stays on the main thread'); this.broken = true; break; } } // (spin: the main thread can't sleep on a flag; a worker the OS starved, 2026-10-13 at load 260, mustn't hang the game)
    this.stats.waitMs += performance.now() - t0;
  },
  // background: a promise (by message, so plain arrays are fine: transfer them for speed)
  async(name, args, transfer = []) {
    if (!this.on) { try { return Promise.resolve(KERNELS[name](args)); } catch (e) { return Promise.reject(e); } }
    const id = ++this.asyncN, w = this.workers[this.next]; this.next = (this.next + 1) % this.workers.length;
    return new Promise((res, rej) => { this.waiting.set(id, [res, rej]); w.postMessage({ name, args, slot: -1, id }, transfer); });
  },
  reply(m) { const p = this.waiting.get(m.id); if (!p) return; this.waiting.delete(m.id); if (m.err) p[1](new Error(m.err)); else p[0](m.r); },
};
