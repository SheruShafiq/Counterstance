// ─── Counterstance · telemetry: one report per page load, the machine, its frames, its hitches, its errors ─────────────────────────────
// The director, 2026-12-09: "whenever I am testing on any device or any of our players are, we are able to monitor performance and find
// bugs and hitches per session with hardware info and everything". One report per load, built from what is measured already (one source
// for each number): the frame interval Stutter times (js/stutter.js, its after() is wrapped, no second frame timer), the boot phases,
// pipelines, GPU errors and device loss FallDiag keeps (js/falldiag.js), the machine's words F8 already uses.
//   session: a random id per load, an install id kept in this browser (no account, no name, no IP), the build, the place, the backend
//   hardware: the GPU's full name, the adapter, cores, memory, the platform, the screen, the refresh rate as measured, AA, preset, graphics
//   boot: the phase times, pipelines, whether it reached ready, and if not the stage it stopped in
//   windows: every 30 s per place: frames, avg / p50 / p95 / p99 / longest ms, frames over 34 / 50 / 100 ms, late pipelines, heap, render
//   hitches: each frame over 100 ms (counted here, not by Stutter's relative rule), its place and cause (loading, late pipeline, audio bake,
//   place change, gc, upload, our code, unknown), 50 at most
//   errors: uncaught errors and rejections (deduplicated, counted, 20 at most), GPU errors, device or context lost, a failed start
//   end: pagehide; a load that finds the last one never said goodbye reports it as not ended cleanly
// Cost: a few compares and one histogram bin a frame, nothing allocated; each window is summarised once, when it closes.
// Sending: only with Settings → "Send performance reports" on (off by default) and URL set: a batch every 30 s while there is something new
// and the page is seen, and when the page hides; a CORS fetch, no credentials, keepalive, a plain-text body (a simple request: no preflight,
// and COEP require-corp lets it through; not sendBeacon, which sends credentials a wildcard origin refuses); at most 3 batches kept when
// the network fails, the ticks backing off, never retried in a loop. Off, nothing leaves the device. F8 carries the report either way.
// Read them: dev/tools/telemetry.mjs; the backend: convex/ (http.js /ingest).
'use strict';
const Telemetry = {
  V: 1,
  URL: '', // the Convex HTTP action, https://<deployment>.convex.site/ingest (empty: nothing is ever sent)
  WIN: 30000, MAX_HITCH: 50, MAX_ERR: 20, MAX_Q: 3, KEEP_WIN: 120, BIN: 0.5,
  hist: new Uint32Array(501), // the window's frame intervals in 0.5 ms bins, the last one everything past 250 ms
  w: { n: 0, ms: 0, max: 0, o34: 0, o50: 0, o100: 0, t0: 0, progs: 0 },
  windows: [], hitches: [], errors: {}, nErr: 0, errDirty: false, q: [], seq: 0, sentW: 0, sentH: 0, headSent: false, hz: 0,
  place: null, ready: false, lm: undefined, ls: undefined, hashDirty: true, placeAt: -1e9, t0: performance.now(), end: null,

  id(n) { const a = new Uint8Array(n); try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < n; i++) a[i] = (Date.now() * (i + 7) * 2654435761 >>> 0) & 255; } return Array.from(a, (x) => x.toString(16).padStart(2, '0')).join(''); }, // (not Math.random: the harness seeds it)
  init() {
    this.sid = this.id(8);
    try { this.iid = localStorage.getItem('cs.tele.iid'); if (!this.iid) { this.iid = this.id(8); localStorage.setItem('cs.tele.iid', this.iid); } } catch (e) { this.iid = 'none'; }
    this.unclean(); this.mark();
    const hook = () => { if (typeof Stutter === 'undefined') { setTimeout(hook, 0); return; } const after = this.stutterAfter = Stutter.after, T = this; Stutter.after = function (iv, work) { const p0 = this.progs, l0 = this.log.length; after.call(this, iv, work); T.frame(iv, this.progs, this.progs - p0, this.log.length > l0 || this.log.length === this.MAX ? this.log[this.log.length - 1] : null); }; };
    hook(); // (this file runs early, right after input.js, to catch the other scripts' errors; js/stutter.js comes later in the same task)
    addEventListener('error', (e) => { if (e && e.message !== undefined) this.err('error', e.message, e.filename, e.lineno, e.colno, e.error && e.error.stack); });
    addEventListener('unhandledrejection', (e) => { const r = e && e.reason; this.err('rejection', r && r.message !== undefined ? r.message : String(r), null, 0, 0, r && r.stack); });
    addEventListener('hashchange', () => { this.hashDirty = true; });
    addEventListener('visibilitychange', () => { if (document.hidden) { this.hiddenAt = Date.now(); this.mark(); this.flush('hidden'); } else { this.hiddenAt = null; this.mark(); } });
    addEventListener('pagehide', () => { this.end = 'pagehide'; this.close(); this.flush('pagehide'); try { localStorage.removeItem('cs.tele.open.' + this.sid); } catch (e) { /* fine */ } });
    addEventListener('pageshow', (e) => { if (e.persisted) { this.end = null; this.mark(); } }); // (back from the back-forward cache: the same session goes on)
    setInterval(() => { this.mark(); this.flush('tick'); }, this.WIN);
    setTimeout(() => this.row(), 0); // (after the other scripts, as the prologue's row is)
  },
  on() { return !!(this.URL && typeof Settings !== 'undefined' && Settings.get('telemetry')); },
  // the crash marker, one per session: written while the page lives (each 30 s, and when it hides or shows), removed at pagehide. A load that
  // finds another session's marker, not hidden when last written and silent for over 90 s, reports that session as not ended cleanly; a
  // marker last written hidden (a phone's suspended tab, a tab in the background) or one still being written (another tab) is no crash. A
  // crash before this file has run (a script that never arrived, js/webgpu/boot.js) is not seen here: FallDiag's F8 line keeps that one
  mark() { try { localStorage.setItem('cs.tele.open.' + this.sid, JSON.stringify({ sid: this.sid, seen: Date.now(), hidden: this.hiddenAt || null, place: this.place, stage: this.stage() })); } catch (e) { /* private mode */ } },
  unclean() {
    try {
      const now = Date.now();
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i); if (!k || k.indexOf('cs.tele.open.') !== 0) continue; let m = null; try { m = JSON.parse(localStorage.getItem(k)); } catch (e) { /* torn */ }
        if (!m || !m.seen || now - m.seen > 7 * 86400e3) { localStorage.removeItem(k); continue; } // (a week old: forgotten)
        if (m.hidden || now - m.seen < 90000) continue; // (hidden when last seen, or another tab still alive)
        if (!this.prev) this.prev = m; localStorage.removeItem(k);
      }
    } catch (e) { /* no storage */ }
  },
  stage() { try { return FallDiag.d.load.ready != null ? 'ready' : FallDiag.stage(); } catch (e) { return 'scripts'; } },
  // each frame Stutter times (iv ms), its pipeline count and those made in this frame, the stutter it logged for it
  frame(iv, progs, dProgs, st) {
    if (!(iv > 0) || document.hidden) return;
    if (this.hashDirty || Game.mode !== this.lm || Game.state !== this.ls) this.where();
    if (!this.ready && !(this.ready = typeof FallDiag === 'undefined' || FallDiag.d.load.ready != null)) { if (iv > 100) this.hitch(iv, dProgs, st); return; } // (behind the loading veil: boot has its phase times; only its long frames are kept, as loading)
    const w = this.w, b = iv >= 250 ? 500 : (iv / this.BIN) | 0;
    if (!w.n) { w.t0 = performance.now() - iv; w.progs = progs - dProgs; } // (a window starts with its first frame)
    this.hist[b]++; w.n++; w.ms += iv; if (iv > w.max) w.max = iv;
    if (iv > 34) { w.o34++; if (iv > 50) { w.o50++; if (iv > 100) { w.o100++; this.hitch(iv, dProgs, st); } } }
    if (w.ms >= this.WIN) this.close();
  },
  // the place: the route (#playground/1), else the mode in play, else the state (title)
  where() {
    this.hashDirty = false; this.lm = Game.mode; this.ls = Game.state;
    const h = location.hash.replace(/^#/, ''), p = h || (Game.state === 'play' || Game.state === 'pause' ? Game.mode : Game.state);
    if (p !== this.place) { if (this.place != null) { this.close(); this.placeAt = performance.now(); } this.place = p; }
  },
  hitch(iv, dProgs, st) {
    if (this.hitches.length >= this.MAX_HITCH) return;
    const now = performance.now(), tags = st && Math.abs(st.ms - iv) < 0.2 ? st.tags : null, has = (re) => !!(tags && tags.some((t) => re.test(t)));
    const cause = this.stage() !== 'ready' ? 'loading' : dProgs > 0 || has(/^shaders/) ? 'late pipeline' : has(/^sound baked/) ? 'audio bake' : now - this.placeAt < 2000 ? 'place change' : has(/^gc/) ? 'gc' : has(/^textures|^meshes/) ? 'upload' : has(/^our code/) ? 'our code' : 'unknown';
    this.hitches.push({ i: this.hitches.length, t: +((now - this.t0) / 1000).toFixed(2), place: this.place, ms: Math.round(iv), cause, tags: tags ? tags.join(', ') : undefined });
  },
  // the window closes: its numbers summarised, the histogram cleared
  close() {
    const w = this.w; if (!w.n) return;
    const H = this.hist, pct = (q) => { let k = Math.ceil(w.n * q), c = 0; for (let i = 0; i < H.length; i++) { c += H[i]; if (c >= k) return i === 500 ? Math.round(w.max) : +((i + 0.5) * this.BIN).toFixed(1); } return Math.round(w.max); };
    const p50 = pct(0.5), cv = typeof R !== 'undefined' && R.renderer && R.renderer.domElement, S = typeof Stutter !== 'undefined' ? Stutter : null;
    const mem = performance.memory, row = { i: this.windows.length ? this.windows[this.windows.length - 1].i + 1 : 0, t: +((w.t0 - this.t0) / 1000).toFixed(1), place: this.place, frames: w.n, ms: Math.round(w.ms),
      avg: +(w.ms / w.n).toFixed(2), p50, p95: pct(0.95), p99: pct(0.99), max: Math.round(w.max), o34: w.o34, o50: w.o50, o100: w.o100,
      pipes: S ? Math.max(0, S.progs - w.progs) : null, heapMB: mem ? Math.round(mem.usedJSHeapSize / 1048576) : null,
      render: cv ? cv.width + 'x' + cv.height : null, dyn: typeof Gfx !== 'undefined' && Settings.get('dynRes') ? +(+Gfx.dyn).toFixed(2) : undefined };
    if (w.n > 100 && p50 > 0) this.hz = Math.max(this.hz, Math.round(1000 / p50));
    this.windows.push(row); if (this.windows.length > this.KEEP_WIN) { this.windows.shift(); this.sentW = Math.max(0, this.sentW - 1); }
    H.fill(0); w.n = 0; w.ms = 0; w.max = 0; w.o34 = 0; w.o50 = 0; w.o100 = 0;
  },
  err(kind, msg, file, line, col, stack) {
    const m = String(msg == null ? '' : msg).slice(0, 300), f = file ? String(file).replace(/^.*\/(js\/)/, '$1').replace(/^https?:\/\/[^/]+\//, '') : '', at = f ? f + ':' + (line || 0) + (col ? ':' + col : '') : '';
    const key = kind + '|' + m + '|' + at, e = this.errors[key];
    if (e) { e.n++; e.last = +((performance.now() - this.t0) / 1000).toFixed(1); this.errDirty = true; return; }
    if (this.nErr >= this.MAX_ERR) return; this.nErr++;
    this.errors[key] = { kind, msg: m, at, stack: stack ? String(stack).split('\n').slice(0, 6).map((s) => s.trim().slice(0, 200)).join('\n') : undefined, n: 1, first: +((performance.now() - this.t0) / 1000).toFixed(1), place: this.place };
    this.errDirty = true;
  },
  // what FallDiag kept (GPU errors, the device or context lost, a failed start), folded in once each
  gpuErrs() {
    try {
      const d = FallDiag.d; (d.gpu || []).forEach((m) => this.once('gpu', m)); if (d.lost) this.once('device lost', d.lost); if (d.fail || window.CS_FAILED) this.once('failed start', d.fail || window.CS_FAILED);
      if (window.WGPU && WGPU.startError) this.once('webgpu start', String(WGPU.startError));
      if (!this.glHooked && typeof R !== 'undefined' && R.renderer && R.renderer.domElement) { this.glHooked = true; R.renderer.domElement.addEventListener('webglcontextlost', () => this.err('context lost', 'WebGL context lost')); }
    } catch (e) { /* not yet */ }
  },
  once(kind, msg) { const key = kind + '|' + String(msg).slice(0, 300) + '|'; if (!this.errors[key]) this.err(kind, msg); },
  hardware() {
    const S = typeof Settings !== 'undefined' ? Settings : null, F = typeof FallDiag !== 'undefined' ? FallDiag : null, cv = typeof R !== 'undefined' && R.renderer && R.renderer.domElement;
    let info = null; try { const i = window.WGPU && WGPU.adapter && WGPU.adapter.info; if (i) info = { vendor: i.vendor, architecture: i.architecture, device: i.device, description: i.description }; } catch (e) { /* not given */ }
    const gfx = {}; if (S) for (const k of [...(typeof GFX_KEYS !== 'undefined' ? GFX_KEYS : []), 'gfxPreset', 'resH', 'dynRes', 'fpsCap', 'aa', 'bloomQ']) gfx[k] = S.get(k);
    return { gpu: F ? F.adapter() : null, glRenderer: F ? F.glName() : null, adapter: info, cores: navigator.hardwareConcurrency || null, memGB: navigator.deviceMemory || null,
      platform: (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || null, mobile: navigator.userAgentData ? navigator.userAgentData.mobile : undefined, ua: navigator.userAgent,
      screen: screen.width + 'x' + screen.height, dpr: devicePixelRatio, render: cv ? cv.width + 'x' + cv.height : null, hz: this.hz || null,
      aa: F ? F.msaa() : null, preset: S ? ['low', 'medium', 'high', 'ultra', 'custom'][S.get('gfxPreset')] || String(S.get('gfxPreset')) : null, gfx };
  },
  boot() {
    const F = typeof FallDiag !== 'undefined' ? FallDiag : null; if (!F) return null; const d = F.d, ready = d.load.ready != null;
    return { load: d.load, ready, stage: ready ? 'ready' : this.stage(), pipes: F.pipes(), pipesPlay: d.pipesPlay || 0, latePlay: d.latePlay, playAt: d.playAt, playMode: d.playMode, reh: d.reh || undefined };
  },
  session() {
    return { sid: this.sid, iid: this.iid, build: (typeof NEWS !== 'undefined' && NEWS.build && NEWS.build.hash) || null, route: location.hash || '', place: this.place,
      backend: typeof FallDiag !== 'undefined' ? FallDiag.backend() : null, tz: -new Date().getTimezoneOffset() / 60, started: Date.now() - Math.round(performance.now()), prev: this.prev ? { sid: this.prev.sid, seen: this.prev.seen, place: this.prev.place, stage: this.prev.stage } : undefined };
  },
  // the whole report so far (F8, and the source of every batch)
  report() { this.gpuErrs(); return { v: this.V, session: this.session(), hardware: this.hardware(), boot: this.boot(), windows: this.windows.slice(-20), open: { frames: this.w.n, ms: Math.round(this.w.ms) }, hitches: this.hitches, errors: Object.values(this.errors), end: this.end, sending: this.on() }; },
  json() { try { return JSON.stringify(this.report()); } catch (e) { return '"report failed: ' + e.message + '"'; } },
  // one batch: what is new since the last one sent (the head until it got through once)
  batch(why) {
    this.gpuErrs();
    const b = { v: this.V, sid: this.sid, iid: this.iid, seq: this.seq++, at: Date.now(), why, place: this.place, end: this.end || undefined, boot: this.boot(),
      windows: this.windows.slice(this.sentW), hitches: this.hitches.slice(this.sentH), errors: this.errDirty ? Object.values(this.errors) : [] };
    if (!this.headSent) { b.session = this.session(); b.hardware = this.hardware(); }
    this.sentW = this.windows.length; this.sentH = this.hitches.length; this.errDirty = false;
    let s = JSON.stringify(b); while (s.length > 32000 && (b.windows.length || b.hitches.length || b.errors.length)) { (b.windows.length ? b.windows : b.hitches.length ? b.hitches : b.errors).shift(); s = JSON.stringify(b); } // (the endpoint takes 32 KB; the oldest go)
    return s;
  },
  // a tick sends only what is new and only while the page is seen (hidden, or idle on the title with no new hitch or error: it waits for
  // the next batch); after a failed send the ticks back off, 1, 2, 4 ... 16 of them, so a client that cannot reach the endpoint costs nothing
  fails: 0, skip: 0,
  flush(why) {
    if (!this.on()) return;
    if (why === 'tick') {
      if (this.skip > 0) { this.skip--; return; }
      const fresh = this.hitches.length > this.sentH || this.errDirty, idle = this.place === 'title' || (typeof Game !== 'undefined' && Game.state === 'title');
      if (document.hidden || (this.headSent && !fresh && (idle || this.windows.length === this.sentW))) return;
    }
    try { this.q.push(this.batch(why)); while (this.q.length > this.MAX_Q) this.q.shift(); } catch (e) { return; }
    const q = this.q; this.q = [];
    for (const body of q) {
      const keep = () => { if (this.q.length < this.MAX_Q) this.q.push(body); this.fails++; this.skip = Math.min(16, 1 << Math.min(4, this.fails - 1)); }, head = body.indexOf('"session":') >= 0;
      try { // (cors, no credentials, a text/plain body: a simple request, no preflight, which COEP require-corp lets through and keepalive carries past pagehide)
        fetch(this.URL, { method: 'POST', mode: 'cors', credentials: 'omit', keepalive: true, cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body })
          .then((r) => { if (r.ok) { this.fails = 0; if (head) this.headSent = true; } else if (r.status >= 500 || r.status === 429) keep(); }, keep);
      } catch (e) { keep(); }
    }
  },
  // Settings → Graphics and performance: "Send performance reports", after the Bloom row (index.html and menu.js untouched). It sat after the
  // performance overlay, in the Developer group: a choice every player makes, where only the developer's tools are (2026-12-11, the demo)
  row() {
    try {
      const at = document.getElementById('s-bloomq'), set = at && at.closest('.set'); if (!set || document.getElementById('s-telemetry')) return;
      const d = document.createElement('div'); d.className = 'set';
      d.innerHTML = '<label for="s-telemetry">Send performance reports</label><div class="ctl"><input type="checkbox" id="s-telemetry"></div><p class="d">Every 30 seconds, this device\'s frame times, hitches, errors and graphics hardware go to the developer, so a slowdown or a crash on your machine can be found and fixed. No name, no account, no address. Off: nothing leaves the device.</p>';
      set.after(d); const el = d.querySelector('input'); el.dataset.key = 'telemetry'; el.checked = !!Settings.get('telemetry');
      el.addEventListener('change', () => { Settings.set('telemetry', el.checked); if (el.checked) this.flush('on'); });
    } catch (e) { /* no settings screen: the Setting still works */ }
  },
};
Telemetry.init();
