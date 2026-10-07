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
// post passes summed), what the GPU holds, the render scale, and the simulation steps run this frame.
const Perf = {
  ms: new Float32Array(240), n: 0, i: 0, calls: 0, tris: 0, steps: 0,
  get on() { return !!Settings.get('perfHud'); },
  begin() { if (!this.on || !R.renderer) return; R.renderer.info.autoReset = false; R.renderer.info.reset(); },
  end(dtReal) {
    if (!this.on) { if (R.renderer && !R.renderer.info.autoReset) R.renderer.info.autoReset = true; return; }
    this.ms[this.i] = dtReal * 1000; this.i = (this.i + 1) % this.ms.length; this.n = Math.min(this.ms.length, this.n + 1);
    const inf = R.renderer.info; this.calls = inf.render.calls; this.tris = inf.render.triangles;
  },
  draw(ctx, s) {
    if (!this.on || !this.n) return;
    const a = Array.from(this.ms.subarray(0, this.n)).sort((x, y) => x - y), avg = a.reduce((x, y) => x + y, 0) / a.length, p95 = a[Math.floor(a.length * 0.95)], worst = a[a.length - 1];
    const inf = R.renderer.info, pr = R.renderer.getPixelRatio(), lines = [
      `${(1000 / avg).toFixed(0)} FPS · ${avg.toFixed(1)} ms avg · ${p95.toFixed(1)} p95 · ${worst.toFixed(1)} worst`,
      `${this.calls} draw calls · ${(this.tris / 1000).toFixed(0)}k triangles`,
      `${inf.memory.geometries} geometries · ${inf.memory.textures} textures · ${inf.programs ? inf.programs.length : '?'} shaders`,
      `render scale ${pr.toFixed(2)}${typeof Touch !== 'undefined' && Touch.on ? ` · auto ${(Touch.dynScale ?? 1).toFixed(2)}` : ''} · ${this.steps} sim steps`,
    ];
    // what the browser says sound adds after the picture (the motion manual: "audio needs its own timeline"; for CS-056's
    // calibration). Bluetooth headphones show up here as a big output figure. Safari may not report outputLatency (0).
    const ac = Sound.ctx; if (ac && ac.baseLatency !== undefined) lines.push(`audio ${(ac.baseLatency * 1000).toFixed(0)} ms base · ${ac.outputLatency ? (ac.outputLatency * 1000).toFixed(0) + ' ms output' : 'output not reported'}`);
    // the sound's own health (CS-183): cached sounds ready, the mix put back, the clock restarted, the master rebuilt
    if (ac) { const b = Sound.bakeStats(); lines.push(`sound ${b.ready} cached (${b.mb} MB)${b.queued ? ' · ' + b.queued + ' baking' : ''} · restores ${Sound.restores} · stalls ${Sound.stalls} · heals ${Sound.heals}`); }
    ctx.save(); ctx.textAlign = 'left'; ctx.font = `${txs(11, s)}px ${FONT.mono}`;
    const x = 12 * s, y0 = 16 * s, lh = 15 * s; ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 6 * s, y0 - 12 * s, 360 * s, lh * lines.length + 8 * s);
    lines.forEach((l, i) => { ctx.fillStyle = i === 0 ? (p95 > 17 ? '#ff8a5a' : p95 > 9 ? '#ffd27a' : '#9fffc8') : '#e8e0d8'; ctx.fillText(l, x, y0 + i * lh); });
    ctx.restore();
  },
};
addEventListener('keydown', (e) => { if (e.code === 'F3') { e.preventDefault(); Settings.set('perfHud', !Settings.get('perfHud')); } });
// the fonts, by HUD style (Settings → HUD style; CS-202): classic is the samurai prototype's (Anton, Chivo Mono, Shippori Mincho), the code
// styles the title's (JetBrains Mono, Saira Condensed). Everything that draws on the HUD reads them here, so it all switches together
const FONT_CLASSIC = { num: '"Anton", Impact, "Arial Narrow", sans-serif', mono: '"Chivo Mono", Consolas, monospace', serif: '"Shippori Mincho B1", "Yu Mincho", Georgia, serif' };
const FONT_CODE = { num: '"JetBrains Mono", "SFMono-Regular", Consolas, monospace', mono: '"JetBrains Mono", "SFMono-Regular", Consolas, monospace', serif: '"Saira Condensed", "Arial Narrow", sans-serif' };
const FONT = { get num() { return (HUD.code ? FONT_CODE : FONT_CLASSIC).num; }, get mono() { return (HUD.code ? FONT_CODE : FONT_CLASSIC).mono; }, get serif() { return (HUD.code ? FONT_CODE : FONT_CLASSIC).serif; } };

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
    const a = Math.min(1, c.t * 4, (c.dur - c.t) * 2), y = 250 * U;
    if (HUD.code) return HUD.cPrompt(ctx, c, W, a);
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `600 ${22 * U}px ${FONT.serif}`;
    const tw = ctx.measureText(c.text).width, h = c.sub ? 76 * U : 44 * U;
    ctx.fillStyle = 'rgba(8,6,12,0.72)'; ctx.fillRect(W / 2 - tw / 2 - 26 * U, y - 22 * U, tw + 52 * U, h);
    ctx.fillStyle = COL.red; ctx.fillRect(W / 2 - tw / 2 - 26 * U, y - 22 * U, 3 * U, h);
    ctx.fillStyle = '#f4efe4'; ctx.fillText(c.text, W / 2, y);
    if (c.sub) { ctx.font = `${15 * U}px ${FONT.mono}`; ctx.fillStyle = COL.gold; ctx.fillText(c.sub, W / 2, y + 32 * U); }
    ctx.restore();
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
    U = Math.min(hudCanvas.height / 720, hudCanvas.width / 1100);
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
  watch(W, H, s, cx) {
    const a = this.anim, now = Time.real, dt = Math.min(0.1, now - (a.t || now)); a.t = now;
    const hp = Player.hp, mh = Player.maxHp;
    if (a.hpPrev === null) a.hpPrev = hp;
    if (hp < a.hpPrev - 0.5) { // hurt: the bar jolts and cracks where it lost, ink spatters the edges
      const lost = (a.hpPrev - hp) / mh; a.hurtT = 1; a.hurtChunk = [hp / mh, a.hpPrev / mh, now]; a.shake = Math.min(1, 0.4 + lost * 4);
      for (let i = 0; i < 3 + Math.min(4, Math.round(lost * 20)); i++) { const edge = Math.random() < 0.5; a.splats.push({ x: edge ? crand(0, W * 0.3) : crand(0, W), y: edge ? crand(0, H * 0.25) : H - crand(0, H * 0.12), r: crand(10, 34) * s, t: now, n: 5 + Math.floor(crand(0, 5)), seed: Math.random() * 10 }); }
      if (a.splats.length > 14) a.splats.splice(0, a.splats.length - 14);
    } else if (hp > a.hpPrev + 0.5) a.healT = 1;
    a.hpPrev = hp;
    a.hurtT = Math.max(0, a.hurtT - dt * 2.2); a.healT = Math.max(0, a.healT - dt * 1.4); a.shake = Math.max(0, a.shake - dt * 3);
    const d = Combat.debt;
    if (d > a.debtPrev) { for (let i = a.debtPrev; i < d; i++) a.births[i] = now + (i - a.debtPrev) * 0.025; } // each new mark slashes in, a stagger apart
    else if (d < a.debtPrev) { // spent: the marks fly off
      const lay = this.markLayout(a.debtPrev, W, H, s, cx);
      for (let i = d; i < a.debtPrev && a.fly.length < 60; i++) { const p = lay[i]; a.fly.push({ x: p[0], y: p[1], vx: crand(-80, 80) * s, vy: crand(-260, -120) * s, rot: 0.35, vr: crand(-12, 12), t: now }); }
      a.births.length = d;
    }
    if (a.debtPrev < Tune.get('costRelease') && d >= Tune.get('costRelease')) a.readyAt = now; // the Counter is ready: a gold sweep and a stamp
    a.debtPrev = d;
    if (Combat.tier > a.tierPrev) a.tierAt = now; a.tierPrev = Combat.tier;
    a.fly = a.fly.filter((f) => now - f.t < 0.7); a.splats = a.splats.filter((q) => now - q.t < 0.9);
  },
  markLayout(d, W, H, s, cx) {
    const by = H - 40 * s, per = 30, rows = Math.ceil(d / per), out = [];
    for (let i = 0; i < d; i++) { const row = Math.floor(i / per), col = i % per, inRow = row === rows - 1 ? d - row * per : per; out.push([cx + (col - (inRow - 1) / 2) * 9 * s, by - row * 12 * s]); }
    return out;
  },
  // a slanted bar, like a brush stroke laid down fast (square in the code styles: a terminal has no brush)
  slant(ctx, x, y, w, h, k = 0.45) { if (w <= 0) return; const sk = this.code ? 0 : h * k; ctx.beginPath(); ctx.moveTo(x + sk, y); ctx.lineTo(x + w + sk, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill(); },
  streakBroken(n) { this.broken = { n, t: 0 }; },
  debtLost(n, reason) { if (n > 0) this.notes.push({ text: reason === 'broken' ? `CHARGE BROKEN  −${n} WEIGHT` : reason ? `WEIGHT ABANDONED  −${n}` : `−${n} WEIGHT`, t: 0, color: COL.red }); },
  notEnough() { this.notes.push({ text: `NEED ${Tune.get('costRelease')} WEIGHT — PARRY TO EARN IT`, t: 0, color: '#aaa' }); },
  gatherLevel() { this.gatherLT = 0; },
  edgeWarn(e, heavy) { this.edges.push({ e, t: 0, heavy }); },
  edgeWarnAt(x, y, z) { this.edges.push({ p: [x, y, z], t: 0 }); },
  worldText(x, y, z, str, { size = 22, color = '#fff', life = 1.2, vy = 30, pop = 1.6, num = false, tag = '', code = '' } = {}) {
    if (!num) for (let k = 0; k < 5; k++) { if (!this.texts.some((t) => Math.hypot(t.x - x, t.z - z) < 1.5 && Math.abs(t.y - y) < 0.4)) break; y += 0.45; }
    const t = { x, y, z, str, size, color, life, max: life, rise: 0, vy, pop, num, tag, code, vx: num ? crand(-55, 55) : 0, dx: 0, tilt: num ? crand(-0.12, 0.12) : 0, seed: Math.random() * 100 };
    this.texts.push(t); return t;
  },
  worldKanji(x, y, z, ch, { size = 48, life = 0.3 } = {}) { this.kanjis.push({ x, y, z, ch, size, life, max: life, rot: crand(-0.2, 0.2) }); },

  update(dt) {
    this.hpShown = damp(this.hpShown, Player.hp, 20, dt);
    this.hpTrail = this.hpTrail > this.hpShown ? Math.max(this.hpShown, this.hpTrail - dt * 40) : this.hpShown;
    this.streakPop = Math.max(0, this.streakPop - dt * 5);
    if (this.broken) { this.broken.t += dt; if (this.broken.t > 1) this.broken = null; }
    for (const n of this.notes) n.t += dt; this.notes = this.notes.filter((n) => n.t < 2);
    for (const e of this.edges) e.t += dt; this.edges = this.edges.filter((e) => e.t < 0.6);
    for (const t of this.texts) {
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
    for (const t of this.texts) {
      const p = proj(t.x, t.y, t.z); if (!p) continue;
      if (t.num) { this.drawNumber(ctx, t, p, s); continue; }
      const a = clamp01(t.life / t.max * 3), u = 1 - t.life / t.max, sc = 1 + (t.pop - 1) * (1 - Ease.outCubic(Math.min(1, u * 6)));
      ctx.save(); ctx.translate(p[0], p[1] - t.rise); ctx.scale(sc, sc); ctx.globalAlpha = a; ctx.textAlign = 'center';
      if (this.code) { this.cWorldText(ctx, t, s); ctx.restore(); continue; }
      ctx.font = `${t.size * s}px ${FONT.num}`; ctx.lineJoin = 'round'; ctx.lineWidth = t.size * s * 0.16; ctx.strokeStyle = '#0b0a10';
      ctx.strokeText(t.str, 0, 0); ctx.fillStyle = t.color; ctx.fillText(t.str, 0, 0); ctx.restore();
    }
    ctx.globalAlpha = 1;
    // target brackets — who your blade is pointed at
    const tg = Player.target;
    if (tg && tg.alive && Game.state === 'play') {
      const top = proj(tg.x, tg.y + tg.h + 0.15, tg.z), bot = proj(tg.x, tg.y - 0.05, tg.z);
      if (top && bot) {
        const hh = bot[1] - top[1], ww = hh * 0.42, cx = (top[0] + bot[0]) / 2, L = Math.min(14 * s, hh * 0.18);
        ctx.strokeStyle = 'rgba(244,239,228,0.6)'; ctx.lineWidth = 1.5 * s; ctx.beginPath();
        const x0 = cx - ww / 2, x1 = cx + ww / 2, y0 = top[1], y1 = bot[1];
        ctx.moveTo(x0, y0 + L); ctx.lineTo(x0, y0); ctx.lineTo(x0 + L, y0); ctx.moveTo(x1 - L, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + L);
        ctx.moveTo(x0, y1 - L); ctx.lineTo(x0, y1); ctx.lineTo(x0 + L, y1); ctx.moveTo(x1 - L, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - L);
        ctx.stroke();
      }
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
    // enemy health & posture
    for (const e of Enemies.list) {
      if (!e.alive || e.shownHpT <= 0) continue;
      const p = proj(e.x, e.y + e.h + 0.35, e.z); if (!p) continue;
      const w = 46 * s * e.scale; ctx.globalAlpha = clamp01(e.shownHpT);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(p[0] - w / 2 - 1, p[1] - 1, w + 2, 5 * s);
      ctx.fillStyle = e.cfg.rim; ctx.fillRect(p[0] - w / 2, p[1], w * clamp01(e.hp / e.maxHp), 3 * s);
      for (let i = 0; i < e.postureMax; i++) { ctx.fillStyle = i < Math.floor(e.posture) ? COL.gold : 'rgba(255,255,255,0.2)'; ctx.fillRect(p[0] - w / 2 + i * 8 * s, p[1] + 6 * s, 6 * s, 2.5 * s); }
    }
    ctx.globalAlpha = 1;
    // rust: parry locked out
    if (Player.rust > 0 || Player.rustFlash > 0) {
      const p = proj(Player.x, Player.y + 2.25, Player.z);
      if (p) { ctx.strokeStyle = `rgba(150,150,170,${0.4 + Player.rustFlash * 0.6})`; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(p[0], p[1], 9 * s, -Math.PI / 2, -Math.PI / 2 + TAU * (Player.rust / PARRY_RUST)); ctx.stroke(); }
    }
    // gather level numeral
    if (Player.state === 'gather' && Player.gatherLevel > 0) {
      const p = proj(Player.x, Player.y + 2.6, Player.z);
      if (p) {
        const Rn = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'], t = this.code ? `L${Player.gatherLevel}` : Rn[Player.gatherLevel - 1] || `${Player.gatherLevel}`; // (a level, as code writes it)
        ctx.textAlign = 'center'; ctx.font = `${(40 + Math.max(0, 1 - this.gatherLT * 4) * 12) * s}px ${FONT.num}`;
        ctx.lineWidth = 6 * s; ctx.strokeStyle = 'rgba(8,6,12,0.8)'; ctx.strokeText(t, p[0], p[1]); ctx.fillStyle = COL.gold; ctx.fillText(t, p[0], p[1]);
      }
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
      ctx.fillStyle = w.heavy ? rgba(COL.gold, a) : rgba(COL.red, a);
      ctx.beginPath(); ctx.moveTo(16 * s, 0); ctx.lineTo(-8 * s, -18 * s); ctx.lineTo(-8 * s, 18 * s); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // ── fixed HUD (inside the safe area)
    const sf = this.safe; ctx.save(); ctx.translate(sf.l, sf.t); ox = sf.l; oy = sf.t; W = W0 - sf.l - sf.r; H = H0 - sf.t - sf.b;
    const cxw = W / 2; this.watch(W, H, s, cxw); const an = this.anim, now = Time.real, shk = Settings.get('shake');
    const line = this.line, Hb = line ? H - 26 * s : H; // the status line takes the bottom; what sat there moves up over it
    // ink spatter at the edges when you're hurt (a torn signal in the code styles)
    if (this.code) this.cTear(ctx, W, H, s); else for (const q of an.splats) { const u = (now - q.t) / 0.9, al = (1 - u) * 0.55 * Math.min(1, Settings.get('flashes') + 0.3); ctx.fillStyle = `rgba(90,4,16,${al})`; for (let k = 0; k < q.n; k++) { const a2 = q.seed + k * 2.39, rr = q.r * (k ? 0.35 + 0.3 * Math.sin(q.seed * 3 + k) : 1), dd = k ? q.r * (0.9 + 0.5 * Math.sin(q.seed + k * 5)) * Math.min(1, u * 6) : 0; ctx.beginPath(); ctx.arc(q.x + Math.cos(a2) * dd, q.y + Math.sin(a2) * dd, Math.max(1, rr), 0, TAU); ctx.fill(); } }
    const jx = (Math.random() - 0.5) * 10 * s * an.shake * shk, jy = (Math.random() - 0.5) * 5 * s * an.shake * shk;
    const hx = 34 * s + jx, hy = 36 * s + jy, hw = 280 * s;
    if (line) { /* (the status line draws it) */ } else if (this.code) this.cResolve(ctx, hx, hy + 26 * s, hw, s); else {
    ctx.fillStyle = 'rgba(8,6,12,0.6)'; this.slant(ctx, hx - 5 * s, hy - 7 * s, hw + 10 * s, 14 * s);
    ctx.fillStyle = COL.red; this.slant(ctx, hx, hy - 3 * s, hw * clamp01(this.hpTrail / Player.maxHp), 6 * s);
    ctx.fillStyle = Player.hp < 30 ? mixHex('#b0102a', COL.red, heartbeat() * Math.min(1, Settings.get('flashes'))) : COL.paper; this.slant(ctx, hx, hy - 3 * s, hw * clamp01(this.hpShown / Player.maxHp), 6 * s);
    if (an.hurtChunk && now - an.hurtChunk[2] < 0.5) { // the chunk that was lost: white, then cracking away
      const [a0, a1, t0] = an.hurtChunk, u = (now - t0) / 0.5, x0 = hx + hw * a0, x1 = hx + hw * a1;
      ctx.fillStyle = `rgba(255,255,255,${(1 - u) * 0.9})`; this.slant(ctx, x0, hy - 3 * s - u * 4 * s, (x1 - x0) * (1 - u * 0.3), 6 * s);
      ctx.strokeStyle = `rgba(20,4,8,${1 - u})`; ctx.lineWidth = 1.5 * s; ctx.beginPath();
      for (let k = 0; k < 3; k++) { const px = x0 + (x1 - x0) * (0.2 + k * 0.3); ctx.moveTo(px + 3 * s, hy - 5 * s); ctx.lineTo(px - 2 * s, hy); ctx.lineTo(px + 2 * s, hy + 5 * s); }
      ctx.stroke();
    }
    if (an.healT > 0) { const u = 1 - an.healT, gx = hx + hw * clamp01(this.hpShown / Player.maxHp) * u; const g = ctx.createLinearGradient(gx - 40 * s, 0, gx + 10 * s, 0); g.addColorStop(0, 'rgba(143,255,200,0)'); g.addColorStop(1, `rgba(143,255,200,${an.healT})`); ctx.fillStyle = g; this.slant(ctx, gx - 40 * s, hy - 4 * s, 50 * s, 8 * s); } // a heal sweeps light along it
    if (Player.over > 0.5) { ctx.fillStyle = COL.gold; ctx.fillRect(hx, hy - 8 * s, hw * clamp01(Player.over / Player.maxHp), 3 * s); } // overflow: a gold line above the bar
    if (Abilities.surgeT > 0) { ctx.font = `${txs(11, s)}px ${FONT.mono}`; ctx.textAlign = 'left'; ctx.fillStyle = COL.gold; ctx.fillText(`SURGE ×2 WEIGHT · ${Math.ceil(Abilities.surgeT)}`, hx + hw + 14 * s, hy); }
    ctx.font = `${txs(11, s)}px ${FONT.mono}`; ctx.fillStyle = 'rgba(244,239,228,0.6)'; ctx.textAlign = 'left'; ctx.fillText('RESOLVE', hx, hy + 18 * s);
    }
    if (typeof Net !== 'undefined' && Net.connected) { ctx.save(); try { Net.drawHUD(ctx, s, proj, W, H); } finally { ctx.restore(); } } // co-op: your partner's bar, where they are, who's down
    ctx.textAlign = 'right'; ctx.font = `${txs(13, s)}px ${FONT.mono}`; ctx.fillStyle = 'rgba(244,239,228,0.7)';
    const story = Game.mode === 'story', pg = Game.mode === 'playground';
    const f = story && Level.fight, left = Game.mode === 'campaign' ? Campaign.queue.length + Enemies.list.filter((e) => e.alive).length : story || pg ? (f ? f.queue.length + Enemies.list.length : 0) : Game.remaining();
    if (this.code && !line) this.cWave(ctx, W, s);
    if (!line && !this.code) ctx.fillText(this.lc(Game.mode === 'campaign' ? Campaign.def.name.toUpperCase() : pg ? `PLAYGROUND · ${PLAYGROUND.stations[Game.pgStation].name}` : story ? (f ? NIGHT_ONE.rooms[f.i].name : `${NIGHT_ONE.title} · ${Level.cleared}/${NIGHT_ONE.rooms.length}`) : `WAVE ${Game.wave}`), W - 34 * s, 34 * s);
    ctx.fillStyle = 'rgba(244,239,228,0.45)';
    ctx.fillText(left > 0 && !line && !this.code ? this.lc(`${left} REMAIN`) : '', W - 34 * s, 54 * s);
    const trying = Variant.active(); if (trying.length && !(this.code && !line)) { ctx.fillStyle = 'rgba(255,207,90,0.75)'; ctx.fillText(this.lc(`TRYING · ${trying.join(' · ')}`), W - 34 * s, 72 * s); } // pause → Try options (CS-199)
    ctx.fillText(Sound.muted && !(this.code && !line) ? this.lc('SOUND OFF') : '', W - 34 * s, 74 * s);
    // streak
    const st = Combat.streak, tier = Combat.tier, cx = W / 2, cy = 62 * s;
    if (line) { /* (the status line draws it) */ } else if (this.code) this.cStreak(ctx, cx, cy, s); else if (st > 0 || this.broken) {
      const pop = 1 + this.streakPop * 0.35;
      if (st > 0) { ctx.save(); ctx.translate(cx, cy - 4 * s); ctx.fillStyle = 'rgba(8,6,12,0.55)'; const sw = (90 + this.streakPop * 40) * s; this.slant(ctx, -sw / 2, -24 * s, sw, 40 * s, 0.35); ctx.fillStyle = tier > 0 ? tierColor(tier, 60) : 'rgba(244,239,228,0.5)'; this.slant(ctx, -sw / 2, 16 * s, sw * (0.4 + 0.6 * clamp01((Time.real - (this.anim.streakAt || 0)) * 6)), 2 * s, 0.35); ctx.restore(); } // an ink swipe under the number
      { const u = (Time.real - this.anim.tierAt) / 0.45; if (u >= 0 && u < 1) { ctx.save(); ctx.translate(cx, cy - 6 * s); ctx.globalAlpha = 1 - u; ctx.strokeStyle = tierColor(tier, 70); ctx.lineWidth = (6 - u * 5) * s; ctx.beginPath(); ctx.arc(0, 0, (30 + u * 110) * s, 0, TAU); ctx.stroke(); for (let k = 0; k < 10; k++) { const a2 = k / 10 * TAU + 0.2; ctx.beginPath(); ctx.moveTo(Math.cos(a2) * (40 + u * 90) * s, Math.sin(a2) * (40 + u * 90) * s); ctx.lineTo(Math.cos(a2) * (60 + u * 150) * s, Math.sin(a2) * (60 + u * 150) * s); ctx.stroke(); } ctx.restore(); } } // a tier: a ring and rays burst out of it
      ctx.save(); ctx.translate(cx, cy); ctx.scale(pop, pop); ctx.textAlign = 'center';
      ctx.font = `${54 * s}px ${FONT.num}`; ctx.lineWidth = 7 * s; ctx.strokeStyle = 'rgba(8,6,12,0.85)'; ctx.lineJoin = 'round';
      if (this.broken && st === 0) {
        const u = this.broken.t, txt = `${this.broken.n}`; ctx.globalAlpha = 1 - u;
        for (const [y0, sg] of [[-80, -1], [0, 1]]) { ctx.save(); ctx.beginPath(); ctx.rect(-200 * s, y0 * s, 400 * s, 80 * s); ctx.clip(); ctx.translate(sg * u * 30 * s, sg * u * 16 * s); ctx.rotate(sg * u * 0.2); ctx.strokeText(txt, 0, 0); ctx.fillStyle = COL.red; ctx.fillText(txt, 0, 0); ctx.restore(); }
      } else {
        const txt = `${st}`; ctx.strokeText(txt, 0, 0); ctx.fillStyle = tier > 0 ? tierColor(tier, 78) : COL.paper; ctx.fillText(txt, 0, 0);
        if (this.streakPop > 0.3) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = this.streakPop - 0.3; ctx.fillStyle = '#fff'; ctx.fillText(txt, 0, 0); }
      }
      ctx.restore();
      if (st > 0) {
        ctx.textAlign = 'center';
        const next = tierThreshold(tier + 1), prev = tier > 0 ? tierThreshold(tier) : 0;
        const nextName = tier + 1 <= this.seenTiers ? tierName(tier + 1) : '? ? ?';
        ctx.font = `${txs(12, s)}px ${FONT.mono}`; ctx.fillStyle = tier > 0 ? tierColor(tier, 75) : 'rgba(244,239,228,0.6)';
        ctx.fillText(tier > 0 ? `PARRY STREAK · ${tierName(tier)}` : 'PARRY STREAK', cx, cy + 42 * s); // parries in a row without being hit; each tier adds to the score and the music
        const bw = 150 * s;
        ctx.fillStyle = 'rgba(244,239,228,0.15)'; ctx.fillRect(cx - bw / 2, cy + 56 * s, bw, 2 * s);
        ctx.fillStyle = tier > 0 ? tierColor(tier, 70) : COL.paper; ctx.fillRect(cx - bw / 2, cy + 56 * s, bw * clamp01((st - prev) / (next - prev)), 2 * s);
        { // what it gives now, and what to hunt next: on a dark plate so it reads over the city (and two lines apart by the font, for the phone)
          const fs = txs(10, s), l1 = tier > 0 ? `WEIGHT +${10 * tier}% · DAMAGE +${5 * tier}% · ${Array.from({ length: tier }, (_, i) => perkAt(i + 1).short).filter((x, i) => i < 7 || i === tier - 1).join(' · ')}${Combat.halo ? ' · HALO READY' : ''}` : 'EVERY TIER: MORE WEIGHT, MORE DAMAGE, AND A PERK';
          const l2 = `NEXT ${nextName} AT ${next}: ${perkAt(tier + 1).text.toUpperCase()}`, y1 = cy + 64 * s + fs * 0.6, y2 = y1 + fs * 1.45;
          ctx.font = `${fs}px ${FONT.mono}`; const w = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 16 * s;
          ctx.fillStyle = 'rgba(8,6,12,0.62)'; ctx.fillRect(cx - w / 2, y1 - fs * 0.95, w, fs * 2.9);
          ctx.fillStyle = tier > 0 ? tierColor(tier, 82) : 'rgba(244,239,228,0.85)'; ctx.fillText(l1, cx, y1);
          ctx.fillStyle = 'rgba(244,239,228,0.85)'; ctx.fillText(l2, cx, y2);
        }
      }
    }
    if (Combat.flow.active && Combat.flow.count > 0) {
      ctx.textAlign = 'center'; ctx.font = `${22 * s}px ${FONT.num}`; ctx.fillStyle = COL.cyan; ctx.globalAlpha = 0.9;
      ctx.fillText(this.lc(`THE WALL  ×${Combat.flow.count}`), cx, line ? 40 * s : cy + 96 * s); ctx.globalAlpha = 1;
    }
    // debt marks
    const d = Combat.debt;
    if (this.code && !line) this.cWeight(ctx, cx, H, s, proj, pg); else if (d > 0 && !line) {
      const by = H - 40 * s, per = 30, rows = Math.ceil(d / per);
      const sweepU = (Time.real - this.anim.readyAt) / 0.35, sweepX = cx + (sweepU - 0.5) * per * 9 * s * 1.2;
      for (let i = 0; i < d; i++) {
        const row = Math.floor(i / per), col = i % per, inRow = row === rows - 1 ? d - row * per : per;
        const x = cx + (col - (inRow - 1) / 2) * 9 * s, y = by - row * 12 * s;
        const age = Time.real - (this.anim.births[i] ?? -9), k = age < 0 ? 0 : age < 0.18 ? Ease.outBack(age / 0.18) : 1; // each new mark slashes in
        if (k <= 0) continue;
        const lit = sweepU >= 0 && sweepU < 1 && Math.abs(x - sweepX) < 18 * s;
        ctx.fillStyle = age < 0.08 || lit ? '#ffffff' : d >= Tune.get('costRelease') ? COL.gold : 'rgba(255,207,90,0.5)';
        ctx.save(); ctx.translate(x, y - (1 - k) * 8 * s); ctx.rotate(0.35 + (1 - k) * 0.8); ctx.scale(1, k); ctx.fillRect(-1.5 * s, -6 * s, 3 * s, 12 * s); ctx.restore();
      }
      { // the Counter ladder under the marks (the user, 2026-10-01: the bar should show "which counter am I on right now, with some kinda rough indicator how long until the next one, previous one")
        const forms = ['release', 'kagura', 'thunder', 'star'], top = COUNTER_FORMS.star.debt, lw = Math.min(380 * s, W * 0.6), x0 = cx - lw / 2, ly = by - rows * 12 * s - 30 * s, X = (v) => x0 + lw * clamp01(v / top);
        let cur = -1; forms.forEach((f, i) => { if (d >= COUNTER_FORMS[f].debt) cur = i; });
        ctx.fillStyle = 'rgba(244,239,228,0.14)'; ctx.fillRect(x0, ly, lw, 2 * s);
        ctx.fillStyle = cur >= 0 ? COUNTER_FORMS[forms[cur]].color : 'rgba(255,207,90,0.5)'; ctx.fillRect(x0, ly, X(d) - x0, 2 * s);
        ctx.font = `${txs(9, s)}px ${FONT.mono}`; ctx.textAlign = 'center';
        const SHORT = this.code ? { release: 'release', kagura: 'flame dance', thunder: 'thunderclap', star: 'the star' } : { release: 'RELEASE', kagura: 'FLAME DANCE', thunder: 'THUNDERCLAP', star: 'THE STAR' };
        // labels that would overlap one already drawn on their row are left out, the current and the next first: on a phone the
        // ladder is narrow and all four names ran into each other (2026-10-05, the sweep's phone capture)
        const placed = [], order = [cur + 1, cur, ...forms.map((_, i) => i)].filter((i, k, a) => i >= 0 && i < forms.length && a.indexOf(i) === k);
        for (const i of order) {
          const f = forms[i], c = COUNTER_FORMS[f], x = X(c.debt), on = i === cur, next = i === cur + 1;
          ctx.fillStyle = on ? c.color : next ? 'rgba(244,239,228,0.55)' : i < cur ? 'rgba(244,239,228,0.22)' : 'rgba(244,239,228,0.3)';
          ctx.fillRect(x - 1 * s, ly - (on ? 5 : 3) * s, 2 * s, (on ? 12 : 8) * s);
          const label = next ? `${SHORT[f]} · ${c.debt - d} ${this.lc('MORE')}` : SHORT[f], row = i % 2, w = ctx.measureText(label).width, lx = Math.max(x0 + w / 2, Math.min(x0 + lw - w / 2, x));
          if (placed.some((p) => p.row === row && Math.abs(p.x - lx) < (p.w + w) / 2 + 6 * s)) continue;
          placed.push({ row, x: lx, w });
          // (the rows sit a line of text apart: on a phone the old 8 and 18 px, scaled, were closer than the text is tall)
          const fpx = txs(9, s), y0 = ly - Math.max(8 * s, 4 * s + 4), y1 = y0 - Math.max(10 * s, fpx + 2);
          ctx.globalAlpha = on ? 1 : next ? 0.85 : 0.6; ctx.fillText(label, lx, row ? y1 : y0); ctx.globalAlpha = 1;
        }
        if (d > top) { ctx.textAlign = 'left'; ctx.fillStyle = COUNTER_FORMS.star.color; ctx.fillText(`+${d - top}`, x0 + lw + 6 * s, ly + 4 * s); }
      }
      if (this.code) this.cReady(ctx, cx, by - rows * 12 * s - 66 * s, s, sweepU); else if (sweepU >= 0 && sweepU < 1.6) { const u = Math.min(1, sweepU / 1.6); ctx.save(); ctx.textAlign = 'center'; ctx.globalAlpha = 1 - u; ctx.font = `${(26 + (1 - Math.min(1, sweepU * 5)) * 14) * s}px ${FONT.num}`; ctx.fillStyle = COL.gold; ctx.fillText('READY', cx, by - rows * 12 * s - 66 * s); ctx.restore(); } // the Counter is live
      ctx.textAlign = 'center'; ctx.font = `${txs(12, s)}px ${FONT.mono}`;
      const ready = d >= Tune.get('costRelease'), key = Input.label('release');
      ctx.fillStyle = ready ? mixHex('#b08a3a', COL.gold, 0.55 + 0.45 * Math.sin(Time.real * 4)) : 'rgba(244,239,228,0.5)'; // it breathes, not blinks
      ctx.fillText(this.code ? (ready && !pg ? `weight ${d} · hold [${key}] → counter` : `weight ${d}`) : ready && !pg ? `WEIGHT ${d} · HOLD [${key}] · COUNTER` : `WEIGHT ${d}`, cx, by - rows * 12 * s - 8 * s);
    }
    for (const f of this.anim.fly) { const u = (Time.real - f.t) / 0.7, tt = Time.real - f.t; ctx.save(); ctx.globalAlpha = 1 - u; ctx.fillStyle = COL.gold; ctx.translate(f.x + f.vx * tt, f.y + f.vy * tt + 600 * s * tt * tt); ctx.rotate(f.rot + f.vr * tt); ctx.fillRect(-1.5 * s, -6 * s, 3 * s, 12 * s); ctx.restore(); } // spent Weight flies off
    ctx.textAlign = 'center';
    this.notes.forEach((n, i) => { const inK = Ease.outCubic(clamp01(n.t / 0.16)), y = Hb - 150 * s - i * 20 * s - n.t * 10 * s; ctx.globalAlpha = clamp01(2 - n.t) * inK; ctx.font = `${txs(13, s)}px ${FONT.mono}`; ctx.fillStyle = n.color; ctx.fillText(this.lc(n.text), cx + (1 - inK) * 26 * s, y);
      const w = ctx.measureText(n.text).width * Ease.outCubic(clamp01((n.t - 0.05) / 0.22)); ctx.fillRect(cx - w / 2, y + 9 * s, w, 1.5 * s); }); // slid in, and underlined in ink
    ctx.globalAlpha = 1;
    if (Settings.get('hints') && !Touch.on && (pg || (story ? Level.cleared <= 1 : Game.wave <= 3 || Net.connected)) && Game.state === 'play') {
      ctx.textAlign = 'left'; ctx.font = `${txs(11, s)}px ${FONT.mono}`; ctx.fillStyle = 'rgba(244,239,228,0.42)';
      const L = (a) => Input.label(a), pad = Input.lastDevice === 'pad';
      const mv = pad ? 'STICKS move · look' : `${L('fwd')}${L('left')}${L('back')}${L('right')} move · mouse look${Input.locked ? '' : ' (click to capture)'}`;
      const lines = pg // short lines, kept in the left column clear of the Weight tally
        ? Game.pgStation === 9 ? [mv, `${L('attack')} attack · ${L('parry')} parry (hold: guard) · ${L('release')} hold: gather, let go: Counter`, 'TAB go anywhere, summon anything · T again · H clear', 'G +10 weight · 1–9, 0 stations']
        : [mv, `${L('jump')} jump ×2 · hold: charge · into a wall, hold: climb`, `${L('dash')} sprint · sprinting: tap dash, hold charge`, `${L('slide')} slide / stand · air: tap slide, hold dive`, `${L('grapple')} grapple (hold: aim) · ${L('walk')} walk`, 'TAB go anywhere, summon anything · T again · 1–9 stations · G +10 weight · F3 readout']
        : [`${mv} · ${L('jump')} jump ×2 · ${L('dash')} dash (hold: sprint) · ${L('slide')} slide`, `${L('attack')} attack (hold: draw-cut; beside an opened enemy: finish) · ${L('parry')} parry (hold: guard) · ${L('release')} collect · ${L('lock')} lock`];
      lines.push(`${L('ability')} tap: ability · hold: choose · ${L('use')} hold: pour more`);
      if (this.code) { const out = [], maxW = W * 0.3; for (const ln of lines) { let cur = ''; for (const part of ln.split(' · ')) { const t = cur ? cur + ' · ' + part : part; if (cur && ctx.measureText(t).width > maxW) { out.push(cur); cur = part; } else cur = t; } out.push(cur); } lines.length = 0; lines.push(...out); } // kept to the left third, clear of the Weight meter
      lines.forEach((ln, i) => ctx.fillText(ln, 34 * s, Hb - 24 * s - (lines.length - 1 - i) * 17 * s));
    }
    // the duel: his resolve along the bottom
    const boss = story && Level.boss;
    if (boss && boss.alive) {
      const bw = Math.min(W * 0.5, 520 * s), bx = W / 2 - bw / 2, by = H - 96 * s;
      ctx.textAlign = 'left'; ctx.font = `800 ${16 * s}px ${FONT.serif}`; ctx.fillStyle = COL.paper; ctx.fillText('Kagerō', bx, by - 14 * s);
      ctx.textAlign = 'right'; ctx.font = `${txs(10, s)}px ${FONT.mono}`; ctx.fillStyle = 'rgba(244,239,228,0.55)'; ctx.fillText('THE SWORD THAT WAITS', bx + bw, by - 14 * s);
      ctx.fillStyle = 'rgba(8,6,12,0.7)'; ctx.fillRect(bx - 3 * s, by - 4 * s, bw + 6 * s, 11 * s);
      ctx.fillStyle = boss.hp < boss.maxHp * 0.5 ? COL.red : '#f4e2b0'; ctx.fillRect(bx, by - 1 * s, bw * clamp01(boss.hp / boss.maxHp), 5 * s);
      for (let i = 0; i < boss.postureMax; i++) { ctx.fillStyle = i < Math.floor(boss.posture) ? COL.gold : 'rgba(255,255,255,0.18)'; ctx.fillRect(bx + i * 14 * s, by + 9 * s, 11 * s, 3 * s); }
    }
    ctx.save(); try { Arcade.drawHUD(ctx, s, W, Hb); } finally { ctx.restore(); }
    ctx.save(); try { Abilities.drawHUD(ctx, s, W, Hb, proj); } finally { ctx.restore(); }
    // wave banner
    const b = Game.banner;
    if (b && Game.state === 'play' && this.code) this.cBanner(ctx, b, W, H, s);
    else if (b && Game.state === 'play') {
      const a = b.hold ? Math.min(1, b.t * 2) : Math.min(1, b.t * 3, (2.4 - b.t) * 2);
      ctx.globalAlpha = a; ctx.textAlign = 'center';
      ctx.font = `${txs(13, s)}px ${FONT.mono}`; ctx.fillStyle = COL.red; ctx.fillText(b.over || `WAVE ${b.n}`, W / 2, H * 0.34 - 36 * s);
      const slam = 1 + (1 - Ease.outCubic(Math.min(1, b.t * 8))) * 0.25; ctx.save(); ctx.translate(W / 2 + (1 - Ease.outCubic(Math.min(1, b.t * 2))) * 40 * s, H * 0.34); ctx.scale(slam, slam);
      ctx.font = `800 ${46 * s}px ${FONT.serif}`; ctx.fillStyle = COL.paper; ctx.fillText(b.text, 0, 0); ctx.restore();
      { const tw = Math.min(W * 0.6, 420 * s) * Ease.outCubic(clamp01((b.t - 0.1) / 0.25)); ctx.fillStyle = COL.red; this.slant(ctx, W / 2 - tw / 2, H * 0.34 + 26 * s, tw, 3 * s, 1.5); } // a red brush rule draws itself under it
      ctx.globalAlpha = 1;
    }
    this.drawAltimeter(ctx, W, H, s);
    const hd = Player.def; if (hd.hud) hd.hud(ctx, W, Hb, s, proj); // the hero's own (Clyde's rounds and reload)
    if (line && Game.state === 'play') this.cStatus(ctx, W, H, s);
    ctx.restore(); ox = oy = 0; W = W0; H = H0; // back to the whole screen: the crosshair sits at its true middle
    Perf.draw(ctx, s);
    this.drawMove(ctx, W, H, s);
    ctx.restore();
    Prompt.draw(ctx, W, H);
    { const now = Time.real, dtr = Math.min(0.1, now - (this.lbT ?? now)); this.lbT = now; Game.tableauT = Math.max(0, (Game.tableauT || 0) - dtr);
      const want = Settings.get('cinematic') && ((Game.release && Cam.cine) || Game.tableauT > 0) ? 1 : 0;
      this.lb = want > (this.lb || 0) ? Math.min(1, (this.lb || 0) + dtr / 0.18) : Math.max(0, (this.lb || 0) - dtr / 0.3);
      if (this.lb > 0) { const h = H * 0.12 * (want ? Ease.outCubic(this.lb) : this.lb); ctx.fillStyle = '#07060a'; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h); } } // 2.35:1 letterbox
  },
  // Big air: a tape on the right edge with the height scrolling past, and the speed (the distance, conveyed)
  drawAltimeter(ctx, W, H, s) {
    const P = Player, K = P.airK || 0; if (K < 0.08 || Game.state !== 'play' || !Settings.get('hints') && Game.mode === 'story') return;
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
  // Damage numbers (GDD 3.8): slammed in huge, white for a frame, then their colour; skewed forward, with a
  // dark offset shadow; thrown aside as they rise. A hit that adds to one re-slams it.
  drawNumber(ctx, t, p, s) {
    const ds = Settings.get('dmgStyle'); if (ds === 1) return this.drawNumberData(ctx, t, p, s); if (ds === 2) return this.drawNumberStrike(ctx, t, p, s); if (ds === 3) return this.drawNumberCallout(ctx, t, p, s); // Settings → Damage numbers style (0 is the classic below)
    const age = t.max - t.life, a = clamp01(t.life / t.max * 2.5), k = Settings.get('dmgSize');
    const slam = age < 0.07 ? lerp(2.3, 1.2, age / 0.07) : age < 0.16 ? lerp(1.2, 1, (age - 0.07) / 0.09) : 1;
    const sz = t.size * s * k;
    ctx.save(); ctx.translate(p[0] + t.dx, p[1] - t.rise); ctx.rotate(t.tilt); ctx.scale(slam, slam); ctx.transform(1, 0, -0.16, 1, 0, 0); ctx.globalAlpha = a;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${sz}px ${FONT.num}`; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(5,4,8,0.85)'; ctx.fillText(t.str, sz * 0.07, sz * 0.09); // the shadow
    ctx.lineWidth = sz * 0.2; ctx.strokeStyle = '#07060a'; ctx.strokeText(t.str, 0, 0);
    ctx.fillStyle = age < 0.05 ? '#ffffff' : t.color; ctx.fillText(t.str, 0, 0);
    if (t.tag) { const w = ctx.measureText(t.str).width; ctx.font = `${sz * 0.45}px ${FONT.num}`; ctx.lineWidth = sz * 0.1; ctx.strokeText(t.tag, w / 2 + sz * 0.35, -sz * 0.35); ctx.fillStyle = COL.gold; ctx.fillText(t.tag, w / 2 + sz * 0.35, -sz * 0.35); }
    ctx.restore();
  },
  // Damage numbers as data (the user, 2026-09-29: "a bit too arcady, I want them more codey or cyberpunky, blade runner,
  // cyberpunk2077"; RESEARCH "Damage numbers as data"): a monospaced readout that decodes in (the digits scramble and
  // settle left to right), splits red and cyan for a beat like an optic that can't keep up, rises straight, and
  // flickers out. A small code says what it was (CTR a Counter, RET a return, ×2 an opened enemy). Classic is a setting.
  drawNumberData(ctx, t, p, s) {
    const age = t.max - t.life, k = Settings.get('dmgSize'), sz = t.size * s * k * 0.8;
    const out = t.life < 0.18 ? (Math.floor(t.life * 60) % 2 ? 0.25 : 1) * (t.life / 0.18) : 1, a = clamp01(Math.min(age / 0.03, 1)) * out;
    if (a <= 0.01) return;
    // the decode: each character settles 22 ms after the one before it; until then it's noise
    const G = '0123456789ABCDEF#%'; let str = '';
    for (let i = 0; i < t.str.length; i++) { const c = t.str[i]; str += age > 0.05 + i * 0.022 || !/[0-9]/.test(c) ? c : G[Math.floor((t.seed * 7 + i * 13 + age * 90) % G.length)]; }
    const x = p[0] + t.dx * 0.25, y = p[1] - t.rise * 0.8;
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.font = `600 ${sz}px ${FONT.mono}`;
    const w = ctx.measureText(str).width, x0 = -w / 2;
    // the split: strongest as it lands, a hair after
    const split = age < 0.16 ? (1 - age / 0.16) * sz * 0.12 + 1 : 0.6;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,40,70,0.55)'; ctx.fillText(str, x0 - split, 0);
    ctx.fillStyle = 'rgba(40,220,255,0.45)'; ctx.fillText(str, x0 + split, 0);
    ctx.globalCompositeOperation = 'source-over';
    // a glitch: for its first beat a band of it slips sideways
    if (age < 0.12) { ctx.save(); ctx.beginPath(); ctx.rect(x0 - 4, -sz * 0.55, w + 8, sz * 0.22); ctx.clip(); ctx.fillStyle = age < 0.04 ? '#ffffff' : t.color; ctx.fillText(str, x0 + (Math.sin(t.seed + age * 200) * sz * 0.18), 0); ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(x0 - 4, -sz * 0.33, w + 8, sz * 0.5); ctx.clip(); }
    ctx.fillStyle = age < 0.04 ? '#ffffff' : t.color; ctx.fillText(str, x0, 0);
    if (age < 0.12) ctx.restore();
    // the frame: a thin tick under it, and its code
    const code = [t.code, t.tag].filter(Boolean).join(' ');
    ctx.globalAlpha = a * 0.7; ctx.fillStyle = t.color; ctx.fillRect(x0, sz * 0.18, Math.min(w, sz * 0.8 + w * clamp01(age / 0.15)), Math.max(1, sz * 0.05));
    if (code) { ctx.font = `${Math.max(9, sz * 0.36)}px ${FONT.mono}`; ctx.globalAlpha = a * 0.85; ctx.fillStyle = t.tag ? COL.gold : t.color; ctx.fillText(code, x0 + w + sz * 0.18, -sz * 0.45); }
    ctx.restore();
  },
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
