// ─── Counterstance · the opening's one line ─────────────────────────────────────────────────────────────────────────────────────────
// What this machine did from the page's load through New Game's fall, as one line the user can paste into the chat (the user, 2026-11-26:
// on their machine New Game drew black on the first load, and after a refresh froze ten seconds at the fall's start; on this PC neither
// showed). F8 copies it (and the last run's, kept over a reload, so a black load and the refresh after it both come in one paste); it is
// also printed to the console as "[fall] ..." when the fall ends.
//   load: the loading screen's parts and their times; reh: the fall rehearsed behind it (ms, pipelines made, how it ended)
//   hold: what New Game's hold waited on after the press (ms, whether the rehearsal was adopted, the GPU's quick answers)
//   worst: the longest frame since the press (ms, at which second of the press, in which phase); over33 / over100: frames longer than that
//   pipes: GPU pipelines made after the press (none should be: each is a stall, seconds on a Mac); gpu: errors the device reported
//   (2026-12-08, for any page, not only the fall: fps and p95 over the last 5 s; pipesPlay / latePlay: pipelines made once play showed;
//   the address, the anti-aliasing in force, the render height and preset, the adapter on WebGL 2 too, why WebGPU didn't start, a failed
//   start's reason. The loading veil shows the same in one line while it is up: what runs, its size, the stage, the pipelines so far)
// ?off=<a,b> switches parts off to find what draws black (each one checked where it lives): rehearse (the fall's rehearsal at load), burn
// (the shader burn at load), far (the ground out to 400 km, not 1,000), bloom (no bloom)
'use strict';
const OFF = new Set(((location.search.match(/[?&]off=([\w,]+)/) || [])[1] || '').split(',').filter(Boolean));
const FallDiag = {
  off: (k) => OFF.has(k),
  t0: performance.now(), d: { v: 1, off: [...OFF], load: {}, reh: null, hold: null, worst: 0, worstAt: null, worstIn: null, over33: 0, over100: 0, frames: 0, pipes: 0, gpu: [], lost: null },
  phase: 'load', press: null, last: 0, hooked: false,
  mark(part) { this.d.load[part] = Math.round(performance.now() - this.t0); this.save(); },
  reh(ms, ended) { this.d.reh = { ms: Math.round(ms), pipes: this.d.pipes, ended }; this.save(); },
  hook() {
    const hasR = typeof R !== 'undefined' && R.renderer, dev = hasR && R.renderer.backend && R.renderer.backend.device; if (this.hooked || !hasR) return; const b = R.renderer.backend;
    if (!b || (b.isWebGPUBackend && !dev)) return; this.hooked = true; // (the device made at the renderer's init: counted from then)
    this.d.backend = b && b.isWebGPUBackend ? 'webgpu' : 'webgl2';
    if (dev) {
      try { const i = dev.adapterInfo; if (i) this.d.adapter = [i.vendor, i.architecture, i.description].filter(Boolean).join(' '); } catch (e) { /* not given */ }
      for (const k of ['createRenderPipeline', 'createComputePipeline', 'createRenderPipelineAsync']) { const f = dev[k] && dev[k].bind(dev); if (f) dev[k] = (x) => { this.d.pipes++; if (this.press != null) { this.d.pipesPress = (this.d.pipesPress || 0) + 1; const o = this.ro; if ((this.d.late || (this.d.late = [])).length < 6) this.d.late.push(+((performance.now() - this.press) / 1000).toFixed(2) + ' ' + (o ? [o.object.name || o.object.type, o.object.parent && (o.object.parent.name || o.object.parent.type), o.object.geometry && o.object.geometry.type, o.material.name || o.material.type, o.renderTarget ? 'target' : 'screen'].join('/') : k)); } return f(x); }; }
      for (const k of ['createRenderPipeline', 'createComputePipeline', 'createRenderPipelineAsync']) { const f = dev[k]; if (f) dev[k] = (x) => { if (this.playAt != null && this.press == null) { this.d.pipesPlay++; const o = this.ro; if ((this.d.latePlay || (this.d.latePlay = [])).length < 12) this.d.latePlay.push(+((performance.now() - this.playAt) / 1000).toFixed(2) + ' ' + (o ? [o.object.name || o.object.type, o.object.parent && (o.object.parent.name || o.object.parent.type), o.material.name || o.material.type, o.renderTarget ? 'target' : 'screen'].join('/') : k)); } return f(x); }; } // (once play shows: each one a stall)
      { const P = R.renderer._pipelines; if (P && P.getForRender) { const g0 = P.getForRender.bind(P); P.getForRender = (r, pr) => { this.ro = r; try { return g0(r, pr); } finally { this.ro = null; } }; } } // (what each late pipeline was made for)
      dev.addEventListener && dev.addEventListener('uncapturederror', (e) => { if (this.d.gpu.length < 4) this.d.gpu.push(String(e.error && e.error.message || e).slice(0, 160)); this.save(); });
      dev.lost && dev.lost.then((i) => { this.d.lost = (i && (i.reason + ': ' + i.message)) || 'lost'; this.save(); });
    }
  },
  // each frame from the press: its interval, the phase it was in
  ring: [], infoAt: 0,
  tick(now) {
    this.hook();
    { const R5 = this.ring; if (this.lastAny) R5.push([now, now - this.lastAny]); this.lastAny = now; while (R5.length && now - R5[0][0] > 5000) R5.shift(); }
    const veil = document.getElementById('loadveil'), veilUp = !!(veil && !veil.hidden && !veil.classList.contains('gone'));
    if (this.playAt == null && !veilUp && typeof Game !== 'undefined' && Game.state === 'play') { this.playAt = now; this.d.playAt = Math.round(now - this.t0); this.d.playMode = Game.mode; this.d.pipesPlay = 0; this.save(); }
    if (veilUp && now - this.infoAt > 250) { this.infoAt = now; const el = document.getElementById('lv-info'); if (el) el.textContent = this.info(); }
    const M = typeof Prologue !== 'undefined' && Prologue.M, D = M && M.f && M.f.dv, diving = typeof Title !== 'undefined' && Title.diving && Title.diving();
    if (this.press == null && diving) { this.press = now; this.last = now; this.d.pipesPress = 0; this.d.pressAt = Math.round(now - this.t0); }
    if (this.press != null && !this.done) {
      const dt = now - this.last, s = (now - this.press) / 1000, ph = (diving ? 'dive' : 'title') + '/' + (!M ? '-' : !D ? M.def.id : D.warm ? 'hold' : !D.ended ? 'fall' : 'street');
      this.last = now; this.d.frames++;
      if (dt > this.d.worst) { this.d.worst = Math.round(dt); this.d.worstAt = +s.toFixed(2); this.d.worstIn = ph; }
      if (dt > 33.4) this.d.over33++; if (dt > 100) this.d.over100++;
      if (D && !D.warm && !this.d.hold && D.warmMs != null) { this.d.hold = { ms: D.warmMs, adopted: !!D.adopted, gpuFast: D.gpuFast || 0, ready: D.readyAt ? Math.round(D.readyAt - D.warm0) : null, at: +s.toFixed(2) }; this.save(); }
      if ((D && D.ended && s > 20) || s > 90 || (M && M.def.id !== 'windows' && s > 5)) { this.done = true; this.save(); console.info('[fall] ' + this.line()); }
      else if (this.d.frames % 120 === 0) this.save();
    }
    requestAnimationFrame((t) => this.tick(t));
  },
  // what the frame runs on, read live (the same words in the F8 line, the veil's line and F3)
  backend() { return (window.WGPU && WGPU.backend) || (this.d.backend) || 'starting'; },
  adapter() {
    try { if (this.backend() === 'webgl2') { const b = R.renderer.backend, gl = b && b.gl, x = gl && gl.getExtension('WEBGL_debug_renderer_info'); return x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : 'WebGL 2'; } } catch (e) { /* not given */ }
    let a = this.d.adapter || '?'; try { const i = window.WGPU && WGPU.adapter && WGPU.adapter.info; if (i) a = [i.vendor, i.architecture, i.description].filter(Boolean).join(' ') || 'WebGPU'; } catch (e) { /* not given */ }
    const g = this.glName(); return g && g !== a ? a + ' (' + g + ')' : a;
  },
  // the GPU's full model name: WebGPU gives a family ("nvidia lovelace": a 4060 laptop or a 4090 alike, the director's laptop 2026-12-08),
  // WebGL's renderer string the model. Read once from a throwaway context, let go at once
  glName() {
    if (this.d.gl !== undefined) return this.d.gl; this.d.gl = null;
    try { const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'), x = gl && gl.getExtension('WEBGL_debug_renderer_info'); if (x) this.d.gl = String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)).slice(0, 160); const l = gl && gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } catch (e) { /* not given */ }
    return this.d.gl;
  },
  msaa() { const rt = window.WGPU && WGPU.scenePass && WGPU.scenePass.renderTarget, n = rt ? rt.samples || 0 : null; if (n == null) return '?'; const k = this.backend() === 'webgpu' ? (n >= 4 ? 4 : 0) : n; return k ? k + 'x' : 'off'; }, // (WebGPU draws 1 or 4 samples, nothing between)
  stage() { const L = typeof Loading !== 'undefined' && Loading.parts, p = L && L.find((x) => x.k < 1); if (p) return p.name + ' ' + Math.round(p.k * 100) + '%'; const m = Object.keys(this.d.load); return m.length ? m[m.length - 1] : 'scripts'; },
  pipes() { return this.d.pipes || (window.WGPU && WGPU.pipelines && typeof R !== 'undefined' ? WGPU.pipelines(R) : 0); },
  info() { const c = typeof R !== 'undefined' && R.renderer && R.renderer.domElement; return [this.backend(), this.adapter(), (c ? c.width + 'x' + c.height : '?') + ' @ ' + (+devicePixelRatio.toFixed(2)), this.stage(), 'pipelines ' + this.pipes(), 'F8 copies a report'].join(' | '); },
  fps() { const R5 = this.ring; if (R5.length < 2) return null; const a = R5.map((x) => x[1]).sort((x, y) => x - y), sum = a.reduce((x, y) => x + y, 0); return { fps: Math.round(1000 * a.length / sum), p95: +a[Math.floor(a.length * 0.95)].toFixed(1), worst5s: Math.round(a[a.length - 1]) }; },
  line() {
    const c = typeof R !== 'undefined' && R.renderer && R.renderer.domElement, S = typeof Settings !== 'undefined' ? Settings : null;
    return JSON.stringify(Object.assign({}, this.d, { url: location.search, hash: location.hash, backend: this.backend(), adapter: this.adapter(), msaa: this.msaa(), resH: S ? (typeof RES_H !== 'undefined' ? RES_H[S.get('resH')] || 'native' : S.get('resH')) : null, preset: S ? ['low', 'medium', 'high', 'ultra', 'custom'][S.get('gfxPreset')] || S.get('gfxPreset') : null, last5s: this.fps(), startError: (window.WGPU && WGPU.startError) ? String(WGPU.startError).slice(0, 200) : null, fail: window.CS_FAILED || this.d.fail || null, dpr: devicePixelRatio, px: c ? c.width + 'x' + c.height : null, ua: navigator.userAgent }));
  },
  save() { try { localStorage.setItem('cs.fallDiag', this.line()); } catch (e) { /* private mode */ } },
  copy() {
    let prev = null; try { prev = this.prev; } catch (e) { /* none */ }
    const txt = this.line() + (typeof Telemetry !== 'undefined' ? '\ntelemetry: ' + Telemetry.json() : '') + (prev ? '\nprevious load: ' + prev : ''); // (telemetry.js: the session's report, sent or not)
    const done = (ok) => { const el = document.createElement('div'); el.textContent = ok ? 'copied: paste it into the chat' : 'copy failed: the line is in the console as [fall]'; el.style.cssText = 'position:fixed;left:50%;bottom:4vh;transform:translateX(-50%);z-index:2147483647;font:12px/1 "JetBrains Mono",Menlo,monospace;color:#f2f1ec;background:rgba(0,0,0,.7);padding:8px 12px;pointer-events:none'; document.body.appendChild(el); setTimeout(() => el.remove(), 2500); };
    console.info('[fall] ' + txt);
    try { navigator.clipboard.writeText(txt).then(() => done(true), () => done(false)); } catch (e) { done(false); }
  },
};
try { FallDiag.prev = localStorage.getItem('cs.fallDiag'); } catch (e) { /* none */ }
FallDiag.save();
requestAnimationFrame((t) => FallDiag.tick(t));
addEventListener('keydown', (e) => { if (e.code === 'F8') { e.preventDefault(); FallDiag.copy(); } });
