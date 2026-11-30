// ─── Counterstance 3D · HUD & captions (2D canvas over the 3D view) ─────────
'use strict';

let hudCanvas, hctx, U = 1, DPR = 1;
// a readable floor for small mono text: at least ~10 CSS px on a phone, 9 elsewhere
const txs = (n, s) => Math.max(n * s, (typeof Touch !== 'undefined' && Touch.on ? 10.5 : 9) * DPR);
const store = {
  get(k, d) { try { const v = localStorage.getItem('cs3_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('cs3_' + k, JSON.stringify(v)); } catch (e) { /* storage blocked: fine */ } },
};
// The performance overlay (CS-139, the first step of the performance pass: "measure first"). F3, or Settings → HUD.
// Frame time (average, 95th percentile, worst over the last 2 s), the draw calls and triangles of the whole frame (all
// post passes summed), what the GPU holds, the render scale, and the simulation steps run this frame. The frame time is the raw
// interval between frames (Game.dtRaw), not the simulation's clamped one: a 300 ms stall reads as 300 ms (2026-10-12), and stalls past 50 ms are counted.
const Perf = {
  ms: new Float32Array(240), n: 0, i: 0, calls: 0, tris: 0, steps: 0,
  rec: new Float32Array(8192), recN: 0, recI: 0, box: null, note: '', // rec: the last 8192 frames, for the 30 s report (CS-139)
  get on() { return !!Settings.get('perfHud'); },
  begin() { if (!this.on || !R.renderer) return; R.renderer.info.autoReset = false; R.renderer.info.reset(); },
  end(dtReal) {
    PerfBot.tick(dtReal);
    if (!this.on) { if (R.renderer && !R.renderer.info.autoReset) R.renderer.info.autoReset = true; return; }
    this.rec[this.recI] = dtReal * 1000; this.recI = (this.recI + 1) % this.rec.length; this.recN = Math.min(this.rec.length, this.recN + 1);
    this.ms[this.i] = dtReal * 1000; this.i = (this.i + 1) % this.ms.length; this.n = Math.min(this.ms.length, this.n + 1);
    const inf = R.renderer.info; this.calls = inf.render.calls; this.tris = inf.render.triangles;
  },
  draw(ctx, s) {
    if (!this.on || !this.n) return;
    const a = Array.from(this.ms.subarray(0, this.n)).sort((x, y) => x - y), avg = a.reduce((x, y) => x + y, 0) / a.length, p95 = a[Math.floor(a.length * 0.95)], worst = a[a.length - 1];
    const inf = R.renderer.info, pr = R.renderer.getPixelRatio(), lines = [
      `${(1000 / avg).toFixed(0)} FPS · ${avg.toFixed(1)} ms avg · ${p95.toFixed(1)} p95 · ${worst.toFixed(1)} worst${(() => { const n = a.filter((v) => v > 50).length; return n ? ` · ${n} stall${n > 1 ? 's' : ''} over 50 ms` : ''; })()}`,
      `${this.calls} draw calls · ${(this.tris / 1000).toFixed(0)}k triangles`,
      `${inf.memory.geometries} geometries · ${inf.memory.textures} textures · ${inf.programs ? inf.programs.length : '?'} shaders`,
      `render ${R.renderer.domElement.width}×${R.renderer.domElement.height} (pixel ratio ${pr.toFixed(2)}${Settings.get('dynRes') ? ` · dynamic ${Gfx.dyn.toFixed(2)}` : ''}) · ${this.steps} sim steps`,
    ];
    // what the browser says sound adds after the picture (the motion manual: "audio needs its own timeline"; for CS-056's
    // calibration). Bluetooth headphones show up here as a big output figure. Safari may not report outputLatency (0).
    const ac = Sound.ctx; if (ac && ac.baseLatency !== undefined) lines.push(`audio ${(ac.baseLatency * 1000).toFixed(0)} ms base · ${ac.outputLatency ? (ac.outputLatency * 1000).toFixed(0) + ' ms output' : 'output not reported'}`);
    // the sound's own health (CS-183): cached sounds ready, the mix put back, the clock restarted, the master rebuilt
    if (ac) { const b = Sound.bakeStats(); lines.push(`sound ${b.ready} cached (${b.mb} MB)${b.queued ? ' · ' + b.queued + ' baking' : ''} · restores ${Sound.restores} · stalls ${Sound.stalls} · heals ${Sound.heals}`); }
    if (typeof Stutter !== 'undefined') lines.push(Stutter.line()); // every long frame kept with its cause (stutter.js, CS-232)
    lines.push(`build ${buildId()} · tap here or F4: copy report${this.note ? ' · ' + this.note : ''}`); // which code this is (util.js buildId; a reviewer, 2026-10-12: the title showed a hash from weeks ago)
    ctx.save(); ctx.textAlign = 'left'; ctx.font = `${txs(11, s)}px ${FONT.mono}`;
    const x = 12 * s, y0 = 16 * s, lh = 15 * s; this.box = [x - 6 * s, y0 - 12 * s, 360 * s, lh * lines.length + 8 * s]; ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 6 * s, y0 - 12 * s, 360 * s, lh * lines.length + 8 * s);
    lines.forEach((l, i) => { ctx.fillStyle = i === 0 ? (p95 > 17 ? '#ff8a5a' : p95 > 9 ? '#ffd27a' : '#9fffc8') : '#e8e0d8'; ctx.fillText(l, x, y0 + i * lh); });
    ctx.restore();
  },
};
// The report (CS-139: "every build has a phone frame number"): one compact text, the last 30 s of frames (p50 / p95 / p99), the build, the
// device and the Graphics preset. F4 or a tap on the overlay copies it; on a dev host it is also POSTed to the dev server (dev/serve.mjs
// /perf), which files it in dev/perf/<date>-<device>.txt; node dev/tools/digest.mjs prints the latest line per device.
Perf.report = function () {
  const n = this.recN, a = []; let t = 0;
  for (let k = 1; k <= n && t < 30000; k++) { const v = this.rec[(this.recI - k + this.rec.length) % this.rec.length]; a.push(v); t += v; }
  const sorted = a.slice().sort((x, y) => x - y), q = (f) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * f))] : 0, avg = a.length ? t / a.length : 0;
  const gpu = (typeof Gfx !== 'undefined' && Gfx.gpuName()) || '?', pr = R.renderer.getPixelRatio(); // (either backend: gfx.js gpuName)
  const dev = (new URLSearchParams(location.search).get('device') || `${typeof Touch !== 'undefined' && Touch.on ? 'phone' : 'desktop'}-${screen.width}x${screen.height}@${devicePixelRatio}`).replace(/[^\w.@-]+/g, '-');
  const alive = typeof Enemies !== 'undefined' ? Enemies.list.filter((e) => e.alive).length : 0, f1 = (v) => v.toFixed(1);
  return [`== perf report ${new Date().toISOString()}`, `build: ${buildId()}`, `device: ${dev}`, `gpu: ${gpu}`, `browser: ${navigator.userAgent}`,
    `graphics: ${['LOW', 'MEDIUM', 'HIGH', 'ULTRA', 'CUSTOM'][Settings.get('gfxPreset')] || '?'} · render ${R.renderer.domElement.width}x${R.renderer.domElement.height} (pixel ratio ${pr.toFixed(2)}${Settings.get('dynRes') ? ', dynamic' : ''}) · fpsCap ${Settings.get('fpsCap')}`,
    `scene: ${Game.mode} wave ${Game.wave} · ${Player.hero}${Time.coop ? ' co-op' : ''} · ${alive} enemies alive · ${this.calls} draw calls · ${(this.tris / 1000).toFixed(0)}k triangles`,
    `frame: ${(1000 / avg).toFixed(0)} fps · p50 ${f1(q(0.5))} ms · p95 ${f1(q(0.95))} ms · p99 ${f1(q(0.99))} ms · worst ${f1(sorted[sorted.length - 1] || 0)} ms · ${a.length} frames over ${(t / 1000).toFixed(1)} s · ${a.filter((v) => v > 50).length} over 50 ms · display ~${Math.round(1000 / Math.max(1, q(0.05)))} Hz`].join('\n') + '\n' + (typeof Bot !== 'undefined' && Bot.frame ? (() => { try { return `partner: its own game ${Bot.frame.contentWindow.eval('BotBrain.ms').toFixed(2)} ms a frame on this page's thread (${Bot.local ? 'the solo partner' : 'the stand-in'})\n`; } catch (e) { return ''; } })() : '') + (/[?&]impact=ab\b/.test(location.search) ? Impact.benchLine() : '');
};
Perf.copy = function () {
  const txt = this.report(); let ok = false;
  try { navigator.clipboard.writeText(txt).catch(() => {}); ok = true; } catch (e) { /* no clipboard API: the fallback below */ }
  if (!ok) try { const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); ok = true; } catch (e) { /* the POST may still land */ }
  if (DEV_HOST) fetch('/perf', { method: 'POST', body: txt }).then((r) => { this.note = r.ok ? 'sent to dev/perf' : ''; }).catch(() => {});
  this.note = ok ? 'copied' : 'copy failed'; setTimeout(() => { this.note = ''; }, 3000); return txt;
};
addEventListener('keydown', (e) => { if (e.code === 'F4' && Perf.on) { e.preventDefault(); Perf.copy(); } });
addEventListener('pointerdown', (e) => { const b = Perf.box; if (!Perf.on || !b || !hudCanvas) return; const r = hudCanvas.getBoundingClientRect(), px = (e.clientX - r.left) * hudCanvas.width / r.width, py = (e.clientY - r.top) * hudCanvas.height / r.height; if (px >= b[0] && px <= b[0] + b[2] && py >= b[1] && py <= b[1] + b[3]) Perf.copy(); }, true);
// The unattended run (localhost only; the simulator has no hands): ?perf=auto turns the readout on, plays the fight (never dies, closes on the
// nearest enemy, attacks) and, 35 s in (5 s to settle, then the report's 30), copies and POSTs the report. Not the game: a measuring bot.
const PerfBot = {
  t: 0, done: false,
  tick(dt) {
    if (!DEV_HOST || this.done || !/[?&]perf=auto\b/.test(location.search) || Game.state !== 'play') return;
    // (&scene=<name>: dev/perf-<name>.js stages what is measured, once, at the start: the cast's crowd, CS-191)
    if (!this.t) { Settings.set('perfHud', true); const sc = (location.search.match(/[?&]scene=(\w+)/) || [])[1]; if (sc) import('/dev/perf-' + sc + '.js'); } this.t += dt; const P = Player, K = Input.keys, ks = ['KeyW', 'KeyS'];
    P.hp = P.maxHp; let b = null, bd = 1e9;
    for (const e of Enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; b = e; } }
    ks.forEach((k) => K.delete(k)); if (b) { Cam.yaw = Math.atan2(b.x - P.x, b.z - P.z) + Math.PI; const near = P.hero === 'vee' ? 2.2 : 7; if (bd > near) K.add('KeyW'); else if (P.hero !== 'vee' && bd < 4) K.add('KeyS'); if (bd < (P.hero === 'vee' ? 3.5 : 16) && (this.cd = (this.cd || 0) - dt) <= 0) { Input.press('attack'); this.cd = P.hero === 'vee' ? 0.28 : 0.2; } }
    if (!this.settled && this.t > 5) { this.settled = true; Perf.recN = 0; } // (the load's stalls and the first shaders are not the fight's frames)
    if (this.settled && /[?&]impact=ab\b/.test(location.search)) Impact.benchTick(dt); // (the scars' cost, drawn and hidden in turns: CS-239)
    if (this.t > 35) { this.done = true; ks.forEach((k) => K.delete(k)); document.title = 'PERF DONE'; Perf.copy(); }
  },
};
addEventListener('keydown', (e) => { if (e.code === 'F3') { e.preventDefault(); Settings.set('perfHud', !Settings.get('perfHud')); } });
// the fonts (CS-202): the title's, JetBrains Mono for data and Saira Condensed for words that shout (the implant's own face, Rajdhani, is
// hudimplant.js's RJ). Everything that draws on the HUD reads them here
const FONT = { num: '"JetBrains Mono", "SFMono-Regular", Consolas, monospace', mono: '"JetBrains Mono", "SFMono-Regular", Consolas, monospace', serif: '"Saira Condensed", "Arial Narrow", sans-serif' };

const Prompt = {
  cur: null, seen: new Set(),
  show(text, { sub = null, dur = 4, key = null, delay = 0 } = {}) {
    if (key && this.seen.has(key)) return;
    if (key) this.seen.add(key);
    this.cur = { text, sub, t: -delay, dur }; // a delay lets a banner clear first
  },
  update(dt) { if (this.cur) { this.cur.t += dt; if (this.cur.t > this.cur.dur) this.cur = null; } },
  draw(ctx, W, H) {
    const c = this.cur; if (!c || c.t < 0) return;
    HUD.iPrompt(ctx, c, W, Math.min(1, c.t * 4, (c.dur - c.t) * 2)); // (the implant's: hudimplant.js)
  },
};

const HUD = {
  hpShown: 100, hpTrail: 100, streakPop: 0, broken: null, notes: [], edges: [], gatherLT: 0, seenTiers: store.get('seenTiers', 0),
  texts: [], kanjis: [],
  init() {
    hudCanvas = document.getElementById('hud'); hctx = hudCanvas.getContext('2d');
    this.resize();
  },
  resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, window.innerWidth || 1280), h = Math.max(1, window.innerHeight || 720);
    hudCanvas.width = Math.floor(w * DPR); hudCanvas.height = Math.floor(h * DPR);
    U = document.body.classList.contains('upright') && hudCanvas.height > hudCanvas.width ? Math.min(hudCanvas.width / 720, hudCanvas.height / 1100) : Math.min(hudCanvas.height / 720, hudCanvas.width / 1100); // (Play upright, touch.js: the short side sets the size, as on its side)
    // iPhone: the Dynamic Island and the home bar. The fixed HUD keeps inside the safe area (canvas pixels).
    let pr = document.getElementById('safe-probe');
    if (!pr) { pr = document.createElement('div'); pr.id = 'safe-probe'; pr.style.cssText = 'position:fixed;inset:0;pointer-events:none;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(pr); }
    const cs = getComputedStyle(pr), px = (v) => (parseFloat(v) || 0) * DPR;
    this.safe = { t: px(cs.paddingTop), r: px(cs.paddingRight), b: px(cs.paddingBottom), l: px(cs.paddingLeft) };
  },
  safe: { t: 0, r: 0, b: 0, l: 0 },
  bumpStreak() { this.streakPop = 1; if (Combat.streak <= 1) this.anim.streakAt = Time.real; },
  // ── the HUD's own motion: it watches health, Weight and the streak, and animates every change ──
  anim: { t: 0, hpPrev: null, hurtT: 0, hurtChunk: null, splats: [], healT: 0, debtPrev: 0, births: [], fly: [], readyAt: -9, tierPrev: 0, tierAt: -9, shake: 0 },
  watch(W, H, s) {
    const a = this.anim, now = Time.real, dt = Math.min(0.1, now - (a.t || now)); a.t = now;
    const hp = Player.hp, mh = Player.maxHp;
    if (a.hpPrev === null) a.hpPrev = hp;
    if (hp < a.hpPrev - 0.5) { // hurt: the panel shakes, the cells that were lost fall out, the edges tear
      const lost = (a.hpPrev - hp) / mh; a.hurtT = 1; a.hurtChunk = [hp / mh, a.hpPrev / mh, now]; a.shake = Math.min(1, 0.4 + lost * 4);
      for (let i = 0; i < 3 + Math.min(4, Math.round(lost * 20)); i++) { const edge = Math.random() < 0.5; a.splats.push({ x: edge ? crand(0, W * 0.3) : crand(0, W), y: edge ? crand(0, H * 0.25) : H - crand(0, H * 0.12), r: crand(10, 34) * s, t: now, n: 5 + Math.floor(crand(0, 5)), seed: Math.random() * 10 }); }
      if (a.splats.length > 14) a.splats.splice(0, a.splats.length - 14);
    } else if (hp > a.hpPrev + 0.5) a.healT = 1;
    a.hpPrev = hp;
    a.hurtT = Math.max(0, a.hurtT - dt * 2.2); a.healT = Math.max(0, a.healT - dt * 1.4); a.shake = Math.max(0, a.shake - dt * 3);
    const d = Combat.debt;
    if (d > a.debtPrev) { for (let i = a.debtPrev; i < d; i++) a.births[i] = now + (i - a.debtPrev) * 0.025; } // each new mark slashes in, a stagger apart
    else if (d < a.debtPrev) { // spent: the marks fly off
      const lay = this.iMarkLayout(a.debtPrev, W, H, s);
      const loss = now - (a.lossAt ?? -9) < 0.1 || (a.hurtChunk && now - a.hurtChunk[2] < 0.1); // lost to a hit, or to a broken charge: the implant breaks them off instead of streaming them into you
      for (let i = d; i < a.debtPrev && a.fly.length < 60; i++) { const p = lay[i]; a.fly.push({ x: p[0], y: p[1], vx: crand(-80, 80) * s, vy: crand(-260, -120) * s, rot: 0.35, vr: crand(-12, 12), t: now, i, k: a.debtPrev - 1 - i, loss }); }
      a.births.length = d;
    }
    if (a.debtPrev < Tune.get('costRelease') && d >= Tune.get('costRelease')) a.readyAt = now; // the Counter is ready: a gold sweep and a stamp
    a.debtPrev = d;
    if (Combat.tier > a.tierPrev) a.tierAt = now; a.tierPrev = Combat.tier;
    a.fly = a.fly.filter((f) => now - f.t < 0.7); a.splats = a.splats.filter((q) => now - q.t < 0.9);
  },
  streakBroken(n) { this.broken = { n, t: 0 }; },
  debtLost(n, reason) { this.anim.lossAt = Time.real; if (n > 0) this.notes.push({ text: reason === 'broken' ? `CHARGE BROKEN  −${n} WEIGHT` : reason ? `WEIGHT ABANDONED  −${n}` : `−${n} WEIGHT`, t: 0, color: COL.red }); },
  notEnough() { this.notes.push({ text: `NEED ${Tune.get('costRelease')} WEIGHT — PARRY TO EARN IT`, t: 0, color: '#aaa' }); },
  gatherLevel() { this.gatherLT = 0; },
  edgeWarn(e, heavy) { this.edges.push({ e, t: 0, heavy }); },
  edgeWarnAt(x, y, z) { this.edges.push({ p: [x, y, z], t: 0 }); },
  worldText(x, y, z, str, { size = 22, color = '#fff', life = 1.2, vy = 30, pop = 1.6, num = false, tag = '', code = '', cheer = false } = {}) {
    if (!num) for (let k = 0; k < 5; k++) { if (!this.texts.some((t) => Math.hypot(t.x - x, t.z - z) < 1.5 && Math.abs(t.y - y) < 0.4)) break; y += 0.45; }
    const t = { x, y, z, str, size, color, life, max: life, rise: 0, vy, pop, num, tag, code, cheer, vx: num ? crand(-55, 55) : 0, dx: 0, tilt: num ? crand(-0.12, 0.12) : 0, seed: Math.random() * 100 };
    this.texts.push(t); return t;
  },
  worldKanji(x, y, z, ch, { size = 48, life = 0.3 } = {}) { this.kanjis.push({ x, y, z, ch, size, life, max: life, rot: crand(-0.2, 0.2) }); },

  update(dt) {
    if (typeof UISound !== 'undefined') UISound.watch(); // the implant's sounds, each once (uisound.js)
    this.hpShown = damp(this.hpShown, Player.hp, 20, dt);
    this.hpTrail = this.hpTrail > this.hpShown ? Math.max(this.hpShown, this.hpTrail - dt * 40) : this.hpShown;
    this.streakPop = Math.max(0, this.streakPop - dt * 5);
    if (this.broken) { this.broken.t += dt; if (this.broken.t > 1) this.broken = null; }
    if (!(Touch.on && Game.banner)) { for (const n of this.notes) n.t += dt; this.notes = this.notes.filter((n) => n.t < 2); } // (on a phone a note waits out the place's card, then shows: FB-1155)
    for (const e of this.edges) e.t += dt; this.edges = this.edges.filter((e) => e.t < 0.6);
    for (const t of this.texts) {
      if (t.follow) { const c = t.follow.center; if (c && Number.isFinite(c[0])) { t.x = c[0] + t.fo[0]; t.y = c[1] + t.fo[1]; t.z = c[2] + t.fo[2]; } } // a callout stays on the body it hit as it moves (2026-10-07)
      t.life -= dt; t.rise += t.vy * dt * U; t.vy *= Math.exp(-3 * dt);
      if (t.num) { t.dx += t.vx * dt * U; t.vx *= Math.exp(-4 * dt); t.vy -= 40 * dt; } // a number is thrown: out, up, and settling back
    }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const k of this.kanjis) k.life -= dt; this.kanjis = this.kanjis.filter((k) => k.life > 0);
    this.gatherLT += dt;
  },

  draw() {
    const ctx = hctx, W0 = hudCanvas.width, H0 = hudCanvas.height, s = U * Settings.get('hudScale');
    let W = W0, H = H0, ox = 0, oy = 0; // the fixed HUD below draws inside the safe area (ox, oy: its offset)
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    if (Game.state === 'title' || Game.state === 'victory' || Game.state === 'cutscene' || Game.state === 'viewer' || FX.impact) return; // impact frames stay pure ink; cutscenes have no HUD
    const sp = [0, 0, 0];
    const proj = (x, y, z) => { R.toScreen(x, y, z, sp); return sp[2] < 1 ? [sp[0] * DPR - ox, sp[1] * DPR - oy] : null; };
    ctx.save(); ctx.textBaseline = 'middle';
    { // level 3's timed press (Trinity Strike, 2026-10-05): a ring closing on the target for half a second. The same day the user asked
      // for a stronger cue ("could be a subtle UI thing, and also one to let them know that they could have charged the final hit"),
      // then, of the big glowing version: "the ring is ugly and waay too big, subtle, small, missable!" So: a thin ring the size of a
      // coin closing to a dot, a glint of sound when it opens, a small HOLD under the last one, and a thin charge arc in the hang
      const P = Player, m = P.elm, touch = typeof Touch !== 'undefined' && Touch.on;
      if (P.state === 'elim' && m && m.press && (m.step === 0 || m.step === 1) && !m.pend && P.stateT >= m.at && m.e && m.e.alive) {
        const u = clamp01((P.stateT - m.at) / 0.5), c = m.e.center, p = proj(c[0], c[1] + 0.2, c[2]);
        if (p) {
          ctx.globalAlpha = 0.85; ctx.lineWidth = 1.5 * s; ctx.strokeStyle = u > 0.75 ? '#ff8a6a' : '#ffe6c4';
          ctx.beginPath(); ctx.arc(p[0], p[1], (22 - 16 * u) * s, 0, TAU); ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p[0], p[1], 2 * s, 0, TAU); ctx.fill(); // press when the ring meets the dot
          if (m.step === 1) { ctx.globalAlpha = 0.6; ctx.fillStyle = '#ffe6c4'; ctx.font = `${txs(9, s)}px ${FONT.mono}`; ctx.textAlign = 'center'; ctx.fillText('HOLD', p[0], p[1] + 32 * s); } // the last one can be held
          ctx.globalAlpha = 1;
        }
      }
      if (P.state === 'elim' && m && m.chase && m.step === 3 && !m.done && !m.falling) { // the hang: a thin arc filling as she charges, or HOLD fading
        const p = proj(P.x, P.y + 1.2, P.z), t = P.stateT - m.hoverAt;
        if (p && m.charging) { const q = m.charge || 0, R = 16 * s; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.5 * s; ctx.strokeStyle = q > 0.5 ? '#ffd27a' : '#ffe6c4'; ctx.beginPath(); ctx.arc(p[0], p[1] - 40 * s, R, -Math.PI / 2, -Math.PI / 2 + TAU * q); ctx.stroke(); ctx.globalAlpha = 1; }
        else if (p && t < 0.2) { ctx.globalAlpha = 0.6 * (1 - t / 0.2); ctx.fillStyle = '#ffe6c4'; ctx.font = `${txs(9, s)}px ${FONT.mono}`; ctx.textAlign = 'center'; ctx.fillText('HOLD', p[0], p[1] - 40 * s); ctx.globalAlpha = 1; }
      }
    }
    { // level 2's marks (CS-218): a small pale diamond over each one you tagged (gold if bought with Weight), fading out in its last second and a half
      const now = Time.real;
      for (const e of Enemies.list) {
        const g = e.lightTag; if (!e.alive || !g || g.by !== Player || g.until <= now) continue;
        const p = proj(e.x, e.y + (e.h || 1.8) + 0.45, e.z); if (!p) continue;
        const r = 4.5 * s, a = Math.min(1, (g.until - now) / 1.5) * (0.65 + 0.2 * Math.sin(now * 9));
        ctx.globalAlpha = a; ctx.fillStyle = g.paid ? '#ffd27a' : '#d8f0ff'; ctx.beginPath(); ctx.moveTo(p[0], p[1] - r); ctx.lineTo(p[0] + r * 0.7, p[1]); ctx.lineTo(p[0], p[1] + r); ctx.lineTo(p[0] - r * 0.7, p[1]); ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // world texts & the written answer
    for (const k of this.kanjis) {
      const p = proj(k.x, k.y, k.z); if (!p) continue;
      const a = k.life / k.max, u = 1 - a, sc = (1.25 - Ease.outCubic(Math.min(1, u * 4)) * 0.25) * s;
      ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(k.rot); ctx.scale(sc, sc);
      ctx.globalAlpha = a < 0.4 ? a / 0.4 : 1; ctx.textAlign = 'center';
      ctx.font = `800 ${k.size}px ${FONT.serif}`;
      ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(8,6,12,0.85)'; ctx.strokeText(k.ch, 0, 0);
      ctx.fillStyle = '#fff'; ctx.fillText(k.ch, 0, 0); ctx.restore();
    }
    // the story's HUD has no numbers flying off the bodies (2026-11-21, the user: "Yes, do those", of the hit numbers and the enemies' bars):
    // a blow reads in the body, the spark, the sound and the stagger; a heal in the glow. Words that teach or answer a move stay, the
    // arcade and the Playground keep every number. Nor the cheers (cheer: true at the call: PAID, COLLECTED, a tier's name, THE WALL ×n, READ, the
    // co-op multipliers), 2026-11-21, "Yes, quiet them": the hit lands, the music lifts; nobody shouts the score at the newlyweds. Settings → HUD → Story HUD: Full brings them back with the rest
    const bodyHud = typeof Diegetic !== 'undefined' && Diegetic.on();
    for (const t of this.texts) {
      if (bodyHud && (t.num || t.cheer || /^[+-×]?d[d.,]*$/.test(String(t.str).trim()))) continue;
      const p = proj(t.x, t.y, t.z); if (!p) continue;
      if (t.num) this.drawNumber(ctx, t, p, s); else this.iWorldText(ctx, t, p, s, W);
    }
    ctx.globalAlpha = 1;
    // target brackets — who your blade is pointed at
    const tg = Player.target;
    if (tg && tg.alive && Game.state === 'play' && !bodyHud) { // (none in the story: the blade and the camera say who it's at)
      const top = proj(tg.x, tg.y + tg.h + 0.15, tg.z), bot = proj(tg.x, tg.y - 0.05, tg.z);
      if (top && bot) { const ww = (bot[1] - top[1]) * 0.42, cx = (top[0] + bot[0]) / 2; this.iTarget(ctx, tg, cx - ww / 2, top[1], cx + ww / 2, bot[1], s); }
    }
    // the hard lock: a turning red diamond on it
    const hl = Player.hardLock;
    if (hl && hl.alive && Game.state === 'play') {
      const p = proj(hl.x, hl.y + hl.h * 0.55, hl.z);
      if (p) {
        const r = 15 * s, a = Time.real * 1.6;
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(a); ctx.lineWidth = 2 * s; ctx.strokeStyle = COL.red;
        ctx.beginPath(); for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2; ctx.moveTo(Math.cos(q) * r * 0.55, Math.sin(q) * r * 0.55); ctx.lineTo(Math.cos(q) * r, Math.sin(q) * r); } ctx.stroke();
        ctx.rotate(-a); ctx.fillStyle = COL.red; ctx.beginPath(); ctx.moveTo(0, -4 * s); ctx.lineTo(4 * s, 0); ctx.lineTo(0, 4 * s); ctx.lineTo(-4 * s, 0); ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
    // enemy health & posture (the story's HUD reads posture off their bodies as cracks, and has no bars: diegetic.js)
    const onBody = typeof Diegetic !== 'undefined' && Diegetic.on();
    for (const e of Enemies.list) {
      if (!e.alive || e.shownHpT <= 0 || onBody) continue;
      const p = proj(e.x, e.y + e.h + 0.35, e.z); if (!p) continue;
      this.iEnemy(ctx, e, p, s);
    }
    ctx.globalAlpha = 1;
    // rust: parry locked out
    if (Player.rust > 0 || Player.rustFlash > 0) {
      const p = proj(Player.x, Player.y + 2.25, Player.z);
      if (p) this.iOver(ctx, p, s, 'rust', Player.rust / PARRY_RUST);
    }
    // gather level numeral
    if (Player.state === 'gather' && Player.gatherLevel > 0) {
      const p = proj(Player.x, Player.y + 2.6, Player.z);
      if (p) this.iOver(ctx, p, s, 'gather', Player.gatherLevel);
    }
    // off-screen / behind-you threat chevrons
    for (const w of this.edges) {
      const q = w.e ? (w.e.alive ? [w.e.x, w.e.y + 1.2, w.e.z] : null) : w.p;
      if (!q) continue;
      R.toScreen(q[0], q[1], q[2], sp);
      const behind = sp[2] >= 1;
      let x = sp[0] * DPR, y = sp[1] * DPR;
      const onScreen = !behind && x > 0 && x < W && y > 0 && y < H;
      if (onScreen) continue;
      let dx = x - W / 2, dy = y - H / 2; if (behind) { dx = -dx; dy = -dy; }
      const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
      const k = Math.min((W / 2 - 34 * s) / Math.abs(dx || 1e-4), (H / 2 - 34 * s) / Math.abs(dy || 1e-4));
      x = W / 2 + dx * k; y = H / 2 + dy * k;
      const a = 1 - w.t / 0.6, ang = Math.atan2(dy, dx);
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      this.iEdge(ctx, w.heavy, a, s); ctx.restore();
    }
    // ── fixed HUD (inside the safe area)
    const sf = this.safe; ctx.save(); ctx.translate(sf.l, sf.t); ox = sf.l; oy = sf.t; W = W0 - sf.l - sf.r; H = H0 - sf.t - sf.b;
    this.watch(W, H, s);
    this.cTear(ctx, W, H, s); // hurt: the edges tear like a bad signal (hudcode.js)
    if (typeof Net !== 'undefined' && Net.connected) { ctx.save(); try { Net.drawHUD(ctx, s, proj, W, H); } finally { ctx.restore(); } } // co-op: where your partner is, who's down (their panel is hudlife.js's)
    const pg = Game.mode === 'playground';
    // resolve, the streak, Weight and the notes are the implant's panels (iDraw, below); what's spent flies from its cells into you
    const heroP = proj(Player.x, Player.y + 1.2, Player.z); // (proj is already in the safe area's frame)
    for (const f of this.anim.fly) this.iSpent(ctx, f, s, Time.real, heroP);
    ctx.textAlign = 'center'; ctx.globalAlpha = 1;
    if (Settings.get('hints') && !Touch.on && !onBody && pg && Game.state === 'play' && !SliceHUD.on()) { // (the Playground's keys and stations; everywhere else each move is taught as it can be done: teach.js, CS-202)
      ctx.textAlign = 'left'; ctx.font = `600 ${txs(11.5, s)}px ${RJ}`; ctx.fillStyle = 'rgba(244,239,228,0.42)'; // (the implant's face: hudimplant.js)
      const L = (a) => Input.label(a), pad = Input.lastDevice === 'pad';
      const mv = pad ? 'STICKS move · look' : `${L('fwd')}${L('left')}${L('back')}${L('right')} move · mouse look${Input.locked ? '' : ' (click to capture)'}`;
      const lines = Game.pgStation === 9 // short lines, kept in the left column clear of the Weight tally
        ? [mv, `${L('attack')} attack · ${L('parry')} parry (hold: guard) · ${L('release')} hold: gather, let go: Counter`, 'TAB go anywhere, summon anything · T again · H clear', 'G +10 weight · 1–9, 0 stations']
        : [mv, `${L('jump')} jump ×2 · hold: charge · into a wall, hold: climb`, `${L('dash')} sprint · sprinting: tap dash, hold charge`, `${L('slide')} slide / stand · air: tap slide, hold dive`, `${L('grapple')} grapple (hold: aim) · ${L('walk')} walk`, 'TAB go anywhere, summon anything · T again · 1–9 stations · G +10 weight · F3 readout'];
      lines.push(`${L('ability')} tap: ability · hold: choose · ${L('use')} hold: pour more`);
      { const out = [], maxW = W * 0.3; for (const ln of lines) { let cur = ''; for (const part of ln.split(' · ')) { const t = cur ? cur + ' · ' + part : part; if (cur && ctx.measureText(t).width > maxW) { out.push(cur); cur = part; } else cur = t; } out.push(cur); } lines.length = 0; lines.push(...out); } // kept to the left third, clear of the Weight meter
      lines.forEach((ln, i) => ctx.fillText(ln, 34 * s, (Net.connected ? 196 : 152) * s + i * 17 * s)); // (under the vitals: Weight has the bottom left)
    }
    ctx.save(); try { Arcade.drawHUD(ctx, s, W, H); } finally { ctx.restore(); }
    ctx.save(); try { Abilities.drawHUD(ctx, s, W, H, proj); } finally { ctx.restore(); }
    // wave banner
    const b = Game.banner;
    if (b && Game.state === 'play') this.iBanner(ctx, b, W, H, s);
    { const now = Time.real, dt = Math.min(0.1, now - (this.teachT ?? now)); this.teachT = now; if (Game.state === 'play') { Teach.tick(Player, dt); if (!SliceHUD.on()) Teach.draw(ctx, s, proj, W, H); } if (Game.state === 'play' || ParryTeach.held) ParryTeach.draw(ctx, s, proj, W, H); } // a move taught as it can be done, over the banners (teach.js, CS-202)
    if (SliceHUD.on() && Game.state === 'play' && !(Cam.cine && Cam.cine.menu)) { ctx.save(); try { SliceHUD.draw(ctx, W, H, s); } catch (e) { if (!SliceHUD.err) { SliceHUD.err = 1; console.warn('slice hud', e); } } finally { ctx.restore(); } } // (the club slice's own, its verbs in place of the slice's ten-second line: SliceHUD, below)
    this.drawAltimeter(ctx, W, H, s);
    const hd = Player.def, heroHud = !(Cam.cine && Cam.cine.menu) && !(typeof Chapter6 !== 'undefined' && Chapter6.insideHim());
    if (hd.hud && heroHud && !(onBody && !Diegetic.fighting())) hd.hud(ctx, W, H, s, proj); else if (hd.aim && heroHud && Game.state === 'play' && !Cam.cine) hd.aim(ctx, W, H, s); // (outside a fight on the story's ground, a gun's crosshair alone) // the hero's own (Clyde's rounds and reload; the story's HUD shows them only in a fight; none over a composed shot: HQ, 2026-11-02, his reticle sat on his face in the 05:30 and 08:00 shots)
    const shotUp = !!(Cam.cine && Cam.cine.menu); if (Game.state === 'play' && (onBody || SliceHUD.on()) && !shotUp) { const dt = this.step(); this.iLife(dt); } else if (Game.state === 'play' && !shotUp) this.iDraw(ctx, W, H, s, proj); else if (Game.state === 'dead' || Game.state === 'deadmenu') { this.cv.lwasDead = true; this.iFlat(ctx, W, H, s); } // the run's end: a flatline (hudlife.js) // (the story's HUD (diegetic.js): the implant's panels off, its clocks kept running)
    ctx.restore(); ox = oy = 0; W = W0; H = H0; // back to the whole screen: the crosshair sits at its true middle
    Perf.draw(ctx, s);
    this.drawMove(ctx, W, H, s);
    ctx.restore();
    Prompt.draw(ctx, W, H);
    { const now = Time.real, dtr = Math.min(0.1, now - (this.lbT ?? now)); this.lbT = now; Game.tableauT = Math.max(0, (Game.tableauT || 0) - dtr);
      const want = Settings.get('cinematic') && ((Game.release && Cam.cine) || Game.tableauT > 0) ? 1 : 0;
      this.lb = want > (this.lb || 0) ? Math.min(1, (this.lb || 0) + dtr / 0.18) : Math.max(0, (this.lb || 0) - dtr / 0.3);
      if (this.lb > 0) { const h = H * 0.12 * (want ? Ease.outCubic(this.lb) : this.lb); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h); } } // 2.35:1 letterbox
  },
  // Big air: a tape on the right edge with the height scrolling past, and the speed (the distance, conveyed)
  drawAltimeter(ctx, W, H, s) {
    const P = Player, K = P.airK || 0; if (K < 0.08 || Game.state !== 'play') return;
    const h = Math.max(0, P.y - World.groundAt(P.x, P.z, P.y)), up = P.vy > 0, x = W - 44 * s, cy = H * 0.5, ppm = 6 * s, span = 20;
    ctx.save(); ctx.globalAlpha = Math.min(1, K * 2);
    ctx.strokeStyle = 'rgba(244,239,228,0.35)'; ctx.lineWidth = 1 * s; ctx.beginPath(); ctx.moveTo(x, cy - span * ppm); ctx.lineTo(x, cy + span * ppm); ctx.stroke();
    for (let m = Math.ceil((h - span) / 5) * 5; m <= h + span; m += 5) {
      if (m < 0) continue; const y = cy - (m - h) * ppm, big = m % 50 === 0, a = 1 - Math.abs(m - h) / span;
      ctx.globalAlpha = Math.min(1, K * 2) * a; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (big ? 14 : m % 10 === 0 ? 8 : 4) * s, y); ctx.stroke();
      if (big) { ctx.font = `${txs(9, s)}px ${FONT.mono}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(244,239,228,0.6)'; ctx.fillText(`${m}`, x + 17 * s, y); }
    }
    ctx.globalAlpha = Math.min(1, K * 2);
    ctx.fillStyle = up ? '#cfe8ff' : '#ffd9a0'; ctx.beginPath(); ctx.moveTo(x - 3 * s, cy); ctx.lineTo(x - 11 * s, cy - 5 * s); ctx.lineTo(x - 11 * s, cy + 5 * s); ctx.closePath(); ctx.fill();
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.font = `${20 * s}px ${FONT.num}`; ctx.fillStyle = '#f4efe4'; ctx.fillText(`${Math.round(h)} M`, x - 16 * s, cy);
    ctx.font = `${txs(10, s)}px ${FONT.mono}`; ctx.fillStyle = up ? '#cfe8ff' : '#ffd9a0'; ctx.fillText(`${up ? '▲' : '▼'} ${Math.round(Math.abs(P.vy) * 3.6)} KM/H`, x - 16 * s, cy + 20 * s);
    ctx.restore();
  },
  // Damage numbers (GDD 3.8): callouts (2026-10-07, the user, of four styles: "I like the way Callouts look the most, just wish the text had
  // some more fx"; the classic slam, the data readout and the strike are gone). Drawn in hudcode.js
  drawNumber(ctx, t, p, s) { this.drawNumberCallout(ctx, t, p, s); },
  // The grapple's crosshair, and the playground's movement readout (F3).
  drawMove(ctx, W, H, s) {
    const P = Player;
    if (P.aiming && Game.state === 'play') {
      const a = P.aim, ok = a && a.ok, cx = W / 2, cy = H / 2;
      ctx.globalAlpha = 1; ctx.lineWidth = 2 * s;
      const act = a && a.actor, tint = !act ? '#8ff4ff' : act === Partner ? '#ff8fb0' : P.grappleHeavy(act) ? '#ffb040' : '#ff5a6e'; // blue: a place · pink: your partner · amber: it pulls you · red: you pull it
      ctx.strokeStyle = ok ? tint : P.grappleCharge > 0 ? 'rgba(244,239,228,0.55)' : 'rgba(255,60,80,0.7)';
      ctx.beginPath(); ctx.arc(cx, cy, 9 * s, 0, TAU); ctx.stroke();
      ctx.fillStyle = ok ? tint : 'rgba(244,239,228,0.7)'; ctx.beginPath(); ctx.arc(cx, cy, 2.5 * s, 0, TAU); ctx.fill();
      for (let i = 0; i < MV.GRAPPLE_CHARGES; i++) { ctx.beginPath(); ctx.arc(cx + (i - (MV.GRAPPLE_CHARGES - 1) / 2) * 8 * s, cy - 17 * s, 2.2 * s, 0, TAU); if (i < P.grappleCharge) { ctx.fillStyle = '#8ff4ff'; ctx.fill(); } else { ctx.strokeStyle = 'rgba(244,239,228,0.4)'; ctx.lineWidth = 1 * s; ctx.stroke(); } } // the charges left
      if (a && a.dist !== undefined) { ctx.textAlign = 'center'; ctx.font = `${txs(11, s)}px ${FONT.mono}`; ctx.fillStyle = ok ? tint : a.dist > MV.GRAPPLE_RANGE ? 'rgba(255,90,110,0.85)' : 'rgba(244,239,228,0.7)'; ctx.fillText(a.dist > MV.GRAPPLE_RANGE ? `${a.dist.toFixed(0)} m · too far` : `${a.dist.toFixed(1)} m`, cx, cy + 24 * s); }
    }
    if (!Game.moveDebug || Game.mode !== 'playground') return;
    const hs = Math.hypot(P.vx, P.vz), gy = World.groundAt(P.x, P.z, P.y + 0.1);
    const lines = [
      `STATE   ${P.state}${P.onGround ? '' : ' · air'}${P.rush ? ' · RUSH' : P.sprint ? ' · sprint' : ''}${P.walkToggle ? ' · walk' : ''}`,
      `SPEED   ${hs.toFixed(1)} m/s  (${(hs * 3.6).toFixed(0)} km/h)`,
      `VERT    ${P.vy.toFixed(1)} m/s   height ${(P.y - gy).toFixed(1)} m   apex ${(P.apexY - gy).toFixed(1)} m`,
      `AIR     jumps ${P.airJumps} · dash ${P.airDash} · grapple ${P.grappleCharge}${P.climbUsed ? ' · climbed' : ''}`,
      `RUSH    coil ${(P.rushCharge * 100).toFixed(0)}% · bonus +${P.rushBonus.toFixed(1)} m/s`,
      `WEIGHT  ${Combat.debt}   HP ${Math.round(P.hp)}`,
    ];
    ctx.textAlign = 'left'; ctx.font = `${txs(12, s)}px ${FONT.mono}`;
    ctx.fillStyle = 'rgba(8,6,12,0.6)'; ctx.fillRect(18 * s, 70 * s, 430 * s, (lines.length * 17 + 14) * s);
    ctx.fillStyle = '#cfefff'; lines.forEach((l, i) => ctx.fillText(l, 28 * s, (86 + i * 17) * s));
  },
};

// ─── The club slice's HUD (?slice=club, wave 3, 2026-11-28) ─────────────────────────────────────────────────────────────────────────────
// The user, after playing it: "The HUD is very minimal so I have no understanding of how much HP and weight I have" and "I couldn't figure
// out how to do the synergy move". The game's graphic law (CLAUDE.md): stark, monochrome, warm amber and ice; nothing in the middle of the
// screen. So two quiet blocks in the corners:
//   top left: the hero in play (VEE / CLYDE) and their health, white, its loss trailing red, the whole bar pulsing red when low; the
//   shared Weight as a number and a row of pips, one lit per ten, the row warming from white through amber to ice as it climbs (the
//   Counter's size, as the seams show it on the bodies), COUNTER READY once it can be spent; under them the partner's badge, their health
//   and what they're holding for you (Hold-Through), lit when V would do something now.
//   bottom right: the five verbs on their keys as bound (Settings -> Controls), the hero's own lit, the other's dim; when a Hold-Through
//   can be made (Vee in the air or charging, Clyde ramming or falling) or is being held (Vee hanging), the V key lights and says what it
//   does, with one short line above the strip.
// It reads ClubSlice.hudState() when the slice gives it (its own word on the fight), else the game's own state (Player, Combat.debt,
// ClubSlice.Mate) the same way.
const SliceHUD = {
  on() { return typeof ClubSlice !== 'undefined' && ClubSlice.on && ClubSlice.started; },
  hpShown: {}, hpTrail: {}, wShown: 0, hiT: -9, lastHi: '', taught: false,
  // the fight's state, one shape whichever way it came
  state() {
    const P = Player, M = ClubSlice.Mate, cost = typeof Tune !== 'undefined' ? Tune.get('costRelease') : 6;
    let st = null; try { st = typeof ClubSlice.hudState === 'function' ? ClubSlice.hudState() : null; } catch (e) { st = null; }
    st = st || {};
    const mate = st.partner || st.mate || {}, hold = mate.hold !== undefined ? mate.hold : (M && M.hold) || null, hero = st.hero || P.hero || 'vee';
    const o = {
      hero, hp: st.hp ?? P.hp, maxHp: st.maxHp ?? P.maxHp ?? 100,
      weight: st.weight ?? st.W ?? Combat.debt ?? 0, cost: st.counterCost ?? cost,
      mate: { on: mate.on ?? !!(M && M.on), hero: mate.hero || (M && M.hero) || (hero === 'vee' ? 'clyde' : 'vee'), hp: mate.hp ?? (M ? M.hp : 0), maxHp: mate.maxHp ?? (M ? M.maxHp : 100),
        hold: typeof hold === 'string' ? hold : (hold && hold.kind) || null },
    };
    // what V would do now: 'drop' (Vee is hanging: V drops her into the pack), 'hold' (leaving this hero carries their move on), 'switch'
    const ht = st.holdThrough || st.synergy;
    if (ht && typeof ht === 'object') { o.v = ht.active ? 'drop' : ht.ready ? 'hold' : 'switch'; o.vWhat = ht.kind || null; }
    else if (typeof ht === 'string') o.v = ht;
    else {
      const air = !P.onGround, s = P.state;
      if (o.mate.hold === 'hang') o.v = 'drop';
      else if (hero === 'vee' && (air || s === 'dive' || s === 'iaiCharge' || (P.attackHeld && P.attackDownAt >= 0 && P.time - P.attackDownAt > 0.15))) { o.v = 'hold'; o.vWhat = air || s === 'dive' ? 'air' : 'charge'; }
      else if (hero === 'clyde' && (s === 'sliceRam' || s === 'sliceMeteor')) { o.v = 'hold'; o.vWhat = s === 'sliceRam' ? 'ram' : 'meteor'; }
      else o.v = 'switch';
    }
    o.canSwitch = st.canSwitch ?? (o.mate.on && o.mate.hold !== 'drop' && Game.state === 'play');
    return o;
  },
  // the Weight's colour by its size: white, warm amber, hot amber, ice
  wCol(w, a = 1) {
    const stops = [[0, [242, 241, 236]], [10, [255, 196, 120]], [20, [255, 150, 70]], [30, [150, 228, 255]], [50, [205, 246, 255]]];
    let i = 0; while (i < stops.length - 2 && w > stops[i + 1][0]) i++;
    const [w0, c0] = stops[i], [w1, c1] = stops[i + 1], k = clamp01((w - w0) / (w1 - w0)), c = c0.map((v, j) => Math.round(v + (c1[j] - v) * k));
    return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  },
  bar(ctx, x, y, w, h, k, trail, col, s) {
    ctx.fillStyle = 'rgba(242,241,236,0.10)'; ctx.fillRect(x, y, w, h);
    if (trail > k) { ctx.fillStyle = 'rgba(255,72,56,0.75)'; ctx.fillRect(x + w * k, y, w * (trail - k), h); }
    ctx.fillStyle = col; ctx.fillRect(x, y, w * clamp01(k), h);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; for (let i = 1; i < 10; i++) ctx.fillRect(x + Math.round(w * i / 10), y, Math.max(1, s), h); // (a notch a tenth)
  },
  draw(ctx, W, H, s) {
    const o = this.state(), now = Time.real, dt = Math.min(0.1, Math.max(0, now - (this.t ?? now))); this.t = now;
    const NAME = { vee: 'VEE', clyde: 'CLYDE' }, ARM = { vee: 'THE LONG CUTTER', clyde: 'THE BULKHEAD' };
    const SAIRA = '"Saira Condensed", "Arial Narrow", sans-serif', MONO = FONT.mono;
    // ── top left: the hero, health, Weight ──
    const x0 = 30 * s, y0 = 28 * s, bw = 232 * s;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.font = `600 ${Math.round(26 * s)}px ${SAIRA}`; ctx.fillStyle = '#f2f1ec'; const name = NAME[o.hero] || String(o.hero).toUpperCase(); ctx.fillText(name, x0, y0 + 20 * s);
    const nw = ctx.measureText(name).width;
    ctx.font = `500 ${txs(9.5, s)}px ${MONO}`; ctx.fillStyle = 'rgba(242,241,236,0.42)'; ctx.fillText(ARM[o.hero] || '', x0 + nw + 10 * s, y0 + 19 * s);
    // health: white; its loss trails red; low, the bar pulses red
    const k = clamp01(o.hp / (o.maxHp || 100)), key = o.hero;
    this.hpShown[key] = (this.hpShown[key] ?? k) + (k - (this.hpShown[key] ?? k)) * (1 - Math.exp(-18 * dt));
    this.hpTrail[key] = Math.max(this.hpShown[key], (this.hpTrail[key] ?? k) - dt * 0.35);
    const low = k < 0.3, pulse = low ? 0.5 + 0.5 * Math.sin(now * 9) : 0;
    const hpCol = low ? `rgba(255,${Math.round(90 + 60 * pulse)},${Math.round(70 + 50 * pulse)},1)` : '#f2f1ec';
    const hy = y0 + 30 * s; this.bar(ctx, x0, hy, bw, 7 * s, this.hpShown[key], this.hpTrail[key], hpCol, s);
    ctx.font = `600 ${txs(10.5, s)}px ${MONO}`; ctx.fillStyle = low ? hpCol : 'rgba(242,241,236,0.8)'; const hpT = `${Math.max(0, Math.ceil(o.hp))}`; ctx.fillText(hpT, x0 + bw + 9 * s, hy + 7 * s);
    const hw = ctx.measureText(hpT).width; ctx.font = `500 ${txs(8.5, s)}px ${MONO}`; ctx.fillStyle = 'rgba(242,241,236,0.38)'; ctx.fillText('HP', x0 + bw + 14 * s + hw, hy + 7 * s);
    // the Weight: its number, a pip per ten lit (at least five shown, more as it climbs: it has no ceiling), the next ten filling under them
    const w = Math.max(0, o.weight); this.wShown += (w - this.wShown) * (1 - Math.exp(-14 * dt));
    const wy = hy + 30 * s, col = this.wCol(this.wShown), ready = w >= o.cost;
    ctx.font = `500 ${txs(8.5, s)}px ${MONO}`; ctx.fillStyle = 'rgba(242,241,236,0.42)'; ctx.fillText('WEIGHT', x0, wy - 2 * s);
    ctx.save(); ctx.font = `600 ${Math.round(30 * s)}px ${SAIRA}`; ctx.fillStyle = col; if (w >= 10) { ctx.shadowColor = this.wCol(w, 0.8); ctx.shadowBlur = Math.min(22, 6 + w * 0.4) * s; }
    ctx.fillText(String(Math.round(w)), x0, wy + 26 * s); ctx.restore();
    ctx.font = `600 ${Math.round(30 * s)}px ${SAIRA}`; const wn = Math.max(ctx.measureText('00').width, ctx.measureText(String(Math.round(w))).width) + 12 * s;
    const tiers = Math.floor(w / 10), pips = Math.max(5, tiers + 1), pr = 4.2 * s, gap = 13.5 * s, px0 = x0 + wn + pr, py = wy + 10 * s;
    for (let i = 0; i < pips; i++) { const lit = i < tiers, cx = px0 + i * gap, c = this.wCol((i + 1) * 10);
      ctx.save(); ctx.translate(cx, py); ctx.rotate(Math.PI / 4);
      if (lit) { ctx.shadowColor = c; ctx.shadowBlur = 10 * s; ctx.fillStyle = c; ctx.fillRect(-pr, -pr, pr * 2, pr * 2); }
      else { ctx.strokeStyle = 'rgba(242,241,236,0.28)'; ctx.lineWidth = Math.max(1, 1.1 * s); ctx.strokeRect(-pr, -pr, pr * 2, pr * 2); }
      ctx.restore(); }
    const fw = pips * gap - gap + pr * 2; ctx.fillStyle = 'rgba(242,241,236,0.10)'; ctx.fillRect(px0 - pr, py + 10 * s, fw, 2 * s);
    ctx.fillStyle = col; ctx.fillRect(px0 - pr, py + 10 * s, fw * ((this.wShown % 10) / 10), 2 * s);
    // the Counter: ready, and how big
    { const L = (a) => Input.label(a); ctx.font = `600 ${txs(9.5, s)}px ${MONO}`; const tx = px0 - pr, ty = py + 26 * s;
      if (ready) { ctx.save(); ctx.shadowColor = this.wCol(w, 0.7); ctx.shadowBlur = 8 * s; ctx.fillStyle = this.wCol(w, 0.88 + 0.12 * Math.sin(now * 5)); ctx.fillText(`COUNTER READY  [${L('release')}]  ×${(1 + w / 12).toFixed(1)}`, tx, ty); ctx.restore(); }
      else { ctx.fillStyle = 'rgba(242,241,236,0.34)'; ctx.fillText(`PARRY TO BUILD · COUNTER AT ${o.cost}`, tx, ty); } }
    // the partner's badge: their name, their health, what they're holding for you
    if (o.mate.on) {
      const by = wy + 62 * s, mk = clamp01(o.mate.hp / (o.mate.maxHp || 100)), hold = o.mate.hold, act = o.v === 'drop' || o.v === 'hold';
      const rgb = o.v === 'drop' ? '150,228,255' : '255,196,120', glow = act ? 0.55 + 0.45 * Math.sin(now * 7) : 0;
      ctx.fillStyle = act ? `rgba(${rgb},${0.06 + 0.07 * glow})` : 'rgba(242,241,236,0.035)'; ctx.fillRect(x0 - 8 * s, by - 14 * s, 214 * s, 34 * s);
      ctx.fillStyle = act ? `rgba(${rgb},1)` : 'rgba(242,241,236,0.16)'; ctx.fillRect(x0 - 8 * s, by - 14 * s, 2 * s, 34 * s);
      ctx.font = `500 ${txs(8.5, s)}px ${MONO}`; ctx.fillStyle = 'rgba(242,241,236,0.42)'; ctx.fillText('PARTNER', x0, by - 2 * s);
      ctx.font = `600 ${Math.round(15 * s)}px ${SAIRA}`; ctx.fillStyle = '#f2f1ec'; ctx.fillText(NAME[o.mate.hero] || String(o.mate.hero).toUpperCase(), x0 + 54 * s, by - 1 * s);
      this.bar(ctx, x0 + 108 * s, by - 8 * s, 88 * s, 4 * s, mk, mk, mk < 0.3 ? '#ff6a58' : 'rgba(242,241,236,0.85)', s * 0.6);
      const say = hold === 'hang' ? 'HANGING IN THE AIR' : hold === 'ram' ? 'RAMMING ON' : hold === 'meteor' ? 'FALLING' : hold === 'cleave' ? 'CUTTING' : hold === 'drop' ? 'DROPPING' : act ? 'READY TO TAKE OVER' : 'FIGHTING BESIDE YOU';
      ctx.font = `600 ${txs(8.5, s)}px ${MONO}`; ctx.fillStyle = hold || act ? `rgba(${rgb},0.95)` : 'rgba(242,241,236,0.38)'; ctx.fillText(say, x0, by + 13 * s);
    }
    // ── bottom right: the verbs on their keys ──
    this.strip(ctx, W, H, s, o, now);
    if (ClubSlice.pg) this.lab(ctx, W, H, s, x0, y0, SAIRA, MONO);
  },
  // the Playground Lab's own: which station (top right), the slow motion while it's on (top centre), its keys (bottom left, clear of the strip)
  lab(ctx, W, H, s, x0, y0, SAIRA, MONO) {
    ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'right';
    const st = typeof PLAYGROUND !== 'undefined' && PLAYGROUND.stations ? PLAYGROUND.stations[Game.pgStation] : null, n = typeof PLAYGROUND !== 'undefined' && PLAYGROUND.stations ? PLAYGROUND.stations.length : 10;
    ctx.font = `600 ${Math.round(15 * s)}px ${SAIRA}`; ctx.fillStyle = 'rgba(242,241,236,0.82)'; ctx.fillText('PLAYGROUND LAB', W - 30 * s, y0 + 18 * s);
    ctx.font = `500 ${txs(9, s)}px ${MONO}`; ctx.fillStyle = 'rgba(242,241,236,0.42)'; ctx.fillText(`STATION ${(Game.pgStation || 0) + 1}/${n}${st && st.name ? ' · ' + String(st.name).toUpperCase() : ''}`, W - 30 * s, y0 + 32 * s);
    const ls = typeof Time !== 'undefined' ? Time.labScale || 1 : 1;
    if (ls < 0.99) {
      const txt = `SLOW-MO ${+ls.toFixed(2)}×  [F4]`; ctx.font = `700 ${txs(10.5, s)}px ${MONO}`;
      const w = ctx.measureText(txt).width + 26 * s, h = 24 * s, x = W / 2 - w / 2, y = 22 * s;
      ctx.fillStyle = 'rgba(10,14,22,0.78)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2); else ctx.rect(x, y, w, h); ctx.fill();
      ctx.strokeStyle = '#58bfff'; ctx.lineWidth = Math.max(1, 1.5 * s); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, W / 2, y + h / 2 + 0.5 * s); ctx.textBaseline = 'alphabetic';
    }
    // the keys: one line if it clears the strip, else two (never under it: this.stripL is the strip's left edge, strip() above)
    ctx.textAlign = 'left'; ctx.font = `600 ${txs(9.5, s)}px ${MONO}`; ctx.fillStyle = 'rgba(242,241,236,0.55)';
    const parts = ['TAB MENU', '1-0 STATIONS', 'T TAKEN', 'H CLEAR', 'J/U/I DRILLS', 'F4 SLOW-MO', 'G +WEIGHT', 'F3'], one = parts.join(' · '), room = (this.stripL ?? W * 0.5) - x0 - 24 * s;
    if (ctx.measureText(one).width <= room) ctx.fillText(one, x0, H - 24 * s);
    else { const h = Math.ceil(parts.length / 2); ctx.fillText(parts.slice(0, h).join(' · '), x0, H - 36 * s); ctx.fillText(parts.slice(h).join(' · '), x0, H - 20 * s); }
    ctx.restore();
  },
  strip(ctx, W, H, s, o, now) {
    const L = (a) => Input.label(a), MONO = FONT.mono, clyde = o.hero === 'clyde';
    const pg = !!ClubSlice.pg, vSay = pg ? 'HERO' : o.v === 'drop' ? 'DROP PARTNER' : o.v === 'hold' ? 'HOLD-SWITCH' : 'SWITCH'; // (the Lab: no partner, V swaps the hero you play)
    const items = [
      { k: L('parry'), t: 'PARRY', on: true }, { k: L('attack'), t: 'ATTACK', on: true },
      { k: L('blast'), t: 'BLAST', on: clyde }, { k: L('grapple'), t: 'HOOK', on: clyde },
      { k: L('release'), t: 'COUNTER', on: true, hot: o.weight >= o.cost ? 'w' : null },
      pg ? { k: L('swap'), t: vSay, on: true } : { k: L('swap'), t: vSay, on: o.canSwitch, hot: o.v === 'drop' ? 'ice' : o.v === 'hold' ? 'amber' : null },
    ];
    const f = `600 ${txs(9.5, s)}px ${MONO}`, pad = 5 * s, gap = 14 * s, kh = 17 * s, y = H - 26 * s;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = f;
    const widths = items.map((it) => [Math.max(kh, ctx.measureText(it.k).width + pad * 2), ctx.measureText(it.t).width]);
    let x = W - 30 * s - widths.reduce((a, [kw, tw]) => a + kw + 6 * s + tw, 0) - gap * (items.length - 1);
    this.stripL = x; // (its left edge: the Lab's keys keep clear of it)
    items.forEach((it, i) => {
      const [kw, tw] = widths[i], hotC = it.hot === 'ice' ? '150,228,255' : it.hot === 'amber' ? '255,196,120' : null;
      const pulse = it.hot ? 0.6 + 0.4 * Math.sin(now * 7) : 0;
      const c = hotC ? `rgba(${hotC},${0.7 + 0.3 * pulse})` : it.hot === 'w' ? this.wCol(o.weight, 0.85 + 0.15 * pulse) : it.on ? 'rgba(242,241,236,0.78)' : 'rgba(242,241,236,0.26)';
      ctx.save(); if (it.hot) { ctx.shadowColor = c; ctx.shadowBlur = 12 * s * pulse; ctx.fillStyle = hotC ? `rgba(${hotC},0.16)` : 'rgba(255,196,120,0.12)'; ctx.fillRect(x, y - kh / 2, kw, kh); }
      ctx.lineWidth = Math.max(1, s); ctx.strokeStyle = c; ctx.strokeRect(x + 0.5, y - kh / 2 + 0.5, kw - 1, kh - 1);
      ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.fillText(it.k, x + kw / 2, y + 0.5 * s); ctx.textAlign = 'left'; ctx.fillText(it.t, x + kw + 6 * s, y + 0.5 * s); ctx.restore();
      x += kw + 6 * s + tw + gap;
    });
    if (pg) { ctx.textAlign = 'left'; return; } // (the Lab has no partner: no hold-through to teach)
    // the one line that teaches the synergy, above the strip, while V would do something now (and a breath after, so it can be read)
    const V = L('swap'), E = L('release');
    const tell = o.v === 'drop' ? `${V} again: she drops into the pack · ${E}: drops her as a Counter`
      : o.v === 'hold' ? (o.vWhat === 'air' ? `${V} now: Vee hangs in the air while you play Clyde`
        : o.vWhat === 'charge' ? `${V} now: Vee's held cut lands while you play Clyde`
          : o.vWhat === 'ram' ? `${V} now: Clyde's ram runs on while you play Vee` : `${V} now: Clyde's fall lands while you play Vee`)
        : null;
    if (tell) { this.lastHi = tell; this.hiDrop = o.v === 'drop'; this.hiT = now; this.taught = true; }
    const a = tell ? 1 : clamp01(1 - (now - this.hiT) / 0.6), ty = y - kh / 2 - 13 * s;
    ctx.textAlign = 'right'; ctx.font = `600 ${txs(10, s)}px ${MONO}`;
    if (a > 0 && this.lastHi) { ctx.fillStyle = this.hiDrop ? `rgba(150,228,255,${0.92 * a})` : `rgba(255,196,120,${0.92 * a})`; ctx.fillText('HOLD-THROUGH  ·  ' + this.lastHi.toUpperCase(), W - 30 * s, ty); }
    else if (!this.taught) { ctx.fillStyle = 'rgba(242,241,236,0.42)'; ctx.fillText(`HOLD-THROUGH  ·  JUMP AS VEE, THEN ${V}: SHE HANGS WHILE YOU PLAY CLYDE`, W - 30 * s, ty); } // (until it has been done once: the synergy named before it is first possible)
    ctx.textAlign = 'left';
  },
};
