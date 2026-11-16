import * as THREE from 'three';
import { G } from './g.js';
import { rand } from './util.js';
import { buildTown, buildHall, buildShop, buildChapel, buildSpace, buildAfter } from './sets.js';
import { Enemy, EYE_BLUE, EYE_WHITE } from './enemy.js';
import { CHAPTERS } from './chapters.js';

const BUILD = { town: buildTown, hall: buildHall, shop: buildShop, chapel: buildChapel, space: buildSpace, after: buildAfter };
const $ = (id) => document.getElementById(id);

// Runs the night: one generator per chapter, restarted from its top if you lose your head.
export class Story {
  constructor(q) {
    this.q = q; this.idx = 0; this.gen = null; this.pending = null;
    this.uses = []; this.useNow = null; this.holdT = 0;
    this.min = 0; this.clockTo = null; this.clockRate = 0; this.mark = null;
    this.dt = 0; this.deathT = -1; this.storedAt = 0; this.side = 0;
    const box = $('chapters');
    CHAPTERS.forEach((c, i) => { const a = document.createElement('a'); a.textContent = c.name; a.addEventListener('click', (e) => { e.stopPropagation(); this.begin(i); }); box.appendChild(a); });
    $('title').addEventListener('click', () => this.begin(0));
    // a quiet town behind the title
    G.loadSet(buildTown());
    G.flags.hideHeroes = true; G.flags.camFree = true;
    this.titleCam = 0;
    G.cam.setShot(new THREE.Vector3(3, 2.2, -40), new THREE.Vector3(0, 9, 120), 46, true);
    G.audio.music('town', 0.45);
    if (q.has('ch')) { const k = q.get('ch'); const i = CHAPTERS.findIndex((c) => c.id === k); this.begin(i >= 0 ? i : parseInt(k, 10) || 0, true); }
  }
  begin(i, quiet) {
    $('title').style.opacity = 0; setTimeout(() => { $('title').style.display = 'none'; }, 800);
    G.audio.start();
    if (!quiet) G.input.lock();
    G.state = 'play'; G.flags.hideHeroes = false; G.flags.camFree = false;
    G.cam.setShot(null); G.cam.shotW = 0;
    G.stored = 0; this.storedAt = 0;
    G.vee.restore(); G.clyde.restore(); G.clyde.headless = false; G.clyde.lost = false; G.clyde.note = ''; G.clyde.fig.eye = EYE_WHITE.slice(); G.clyde.fig.eyeTo = EYE_WHITE;
    this.load(i);
  }
  toTitle() {
    G.state = 'title'; this.gen = null; G.hud.show(false); G.hud.card(null); G.hud.creditsOff();
    G.loadSet(buildTown()); G.flags.hideHeroes = true; G.flags.camFree = true;
    G.cam.setShot(new THREE.Vector3(3, 2.2, -40), new THREE.Vector3(0, 9, 120), 46, true);
    G.post.snapFade(1, 0x000000); G.post.setFade(0, 0.5);
    $('title').style.display = ''; requestAnimationFrame(() => { $('title').style.opacity = 1; });
    G.audio.setMuffle(0); G.audio.music('town', 0.45);
    if (document.pointerLockElement) document.exitPointerLock();
  }
  load(i) {
    this.idx = i; this.pending = null; this.deathT = -1;
    const H = G.hud;
    H.hint(''); H.prompt(''); H.panel(null); H.objective(''); H.bars(false); H.choice(null); H.boss(''); H.card(null); H.clearSay(); H.creditsOff();
    this.uses = []; this.useNow = null; this.clockTo = null;
    for (const k of ['noAttack', 'noHook', 'noSwap', 'noParry', 'god', 'camFree', 'hideHeroes', 'saidNoOne']) G.flags[k] = false;
    G.flags.maxAtk = 2;
    G.cam.setShot(null); G.post.invert = 0; G.timeScale = undefined;
    G.vee.restore(); if (!G.clyde.headless) G.clyde.restore();
    G.player.reset(); G.partner.auto(); G.partner.foe = null;
    G.stored = this.storedAt;
    G.audio.setMuffle(0);
    H.show(true);
    this.gen = CHAPTERS[i].run(this);
  }
  goto(id) { const i = CHAPTERS.findIndex((c) => c.id === id); this.storedAt = G.stored; this.pending = i; }
  reload() { this.pending = this.idx; }

  // ---------------------------------------------------------------- stage directions
  set(name) { const W = BUILD[name](); G.loadSet(W); return W; }
  // who is here: 'both' | 'alone' | 'body'
  cast(kind) {
    const pl = G.player, pa = G.partner;
    pl.hero = G.vee; pa.hero = G.clyde;
    const c = G.clyde;
    if (kind === 'body') { c.headless = true; c.lost = false; c.fig.parts.head = false; c.note = 'OWNER NOT FOUND'; pa.present = true; }
    else { c.headless = false; c.fig.parts.head = true; c.note = ''; c.fig.visible = true; pa.present = kind === 'both'; if (kind === 'both') { c.lost = false; c.fig.eye = EYE_WHITE.slice(); c.fig.eyeTo = EYE_WHITE; c.restore(); } }
    G.vee.fig.visible = true; c.fig.visible = pa.present;
    G.hud.vow(G.flags.vow ? (kind === 'body' ? 'VOW · HOLDING' : 'VOW ○○') : '', kind === 'body');
  }
  mode(f) {
    G.flags.combat = !!f.combat; G.vee.fig.armed = G.clyde.fig.armed = !!f.armed;
    for (const k of ['noAttack', 'noHook', 'noSwap', 'noParry']) G.flags[k] = !!f[k];
    if (f.maxAtk) G.flags.maxAtk = f.maxAtk;
    G.hud.calm(!f.combat && !f.stored);
  }
  place(p, yaw, q) {
    const fl = G.world.floorAt(p[0], p[2], (p[1] || 0) + 1);
    G.player.place(p[0], Math.max(p[1] || 0, fl), p[2], yaw);
    if (q) G.partner.place(q[0], G.world.floorAt(q[0], q[2], (q[1] || 0) + 1), q[2], yaw);
    G.cam.snapTo(G.player.pos, yaw); G.cam.pitch = -0.08;
  }
  time(h, m = 0) { this.min = h * 60 + m; this.clockTo = null; this._clock(); }
  // let the clock run to h:m over `sec` seconds
  runTo(h, m, sec) { this.clockTo = h * 60 + m; this.clockRate = (this.clockTo - this.min) / sec; }
  _clock() {
    const t = ((Math.floor(this.min) % 1440) + 1440) % 1440, h = Math.floor(t / 60), m = t % 60;
    // the bad minute comes round every six hours
    const since = ((t - 17) % 360 + 360) % 360;
    G.hud.clock(String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'), since > 356 || since < 1);
  }
  sub(t) { $('clock-sub').textContent = t; }
  say(who, text, cls, hold) { return G.hud.say(who, text, cls, hold); }
  hint(h) { G.hud.hint(h); }
  objective(t) { G.hud.objective(t); }
  music(n, v, f) { G.audio.music(n, v, f); }
  news(lines, o) { const W = G.world; if (W.news) for (const s of W.news) s.set(lines, o); }

  // something you can press E on. opts.hold = seconds to hold.
  use(p, r, label, fn, opts = {}) { const u = { p, r, label, fn, on: true, hold: opts.hold || 0, once: opts.once !== false }; this.uses.push(u); return u; }
  tryUse() {
    const u = this.useNow; if (!u) return false;
    if (!u.hold) { if (u.once) u.on = false; G.audio.play('ui'); u.fn(); }
    return true;
  }
  foe(type, x, z, o = {}) {
    const y = o.y !== undefined ? o.y : G.world.floorAt(x, z, 2);
    const e = new Enemy(type, x, y, z, o);
    if (G.partner.present && !o.mine) { this.side++; if (this.side % 3 === 0) e.side = 1; }
    if (o.hostile) { e.fig.eye = e.eyeHost.slice(); e.fig.eyeTo = e.eyeHost; e.wake(); }
    else if (o.turned) { e.fig.eye = e.eyeHost.slice(); e.fig.eyeTo = e.eyeHost; e.state = 'watch'; }
    G.enemies.push(e);
    return e;
  }
  hostile() { let n = 0; for (const e of G.enemies) if (e.hostile && !e.dead) n++; return n; }
  pendingTurn() { let n = 0; for (const e of G.enemies) if (!e.dead && (e.turnT >= 0 || e.wakeT > 0)) n++; return n; }

  // ---------------------------------------------------------------- waiting
  *wait(s) { let t = 0; while (t < s) { t += this.dt; yield; } }
  *until(fn, max = 1e9) { let t = 0; while (!fn() && t < max) { t += this.dt; yield; } return t < max; }
  *fadeIn(rate = 0.8) { G.post.setFade(0, rate); yield* this.until(() => G.post.fade <= 0.02, 4); }
  *fadeOut(rate = 1.2, color = 0x000000) { G.post.setFade(1, rate, color); yield* this.until(() => G.post.fade >= 0.99, 4); }
  *clear() { yield* this.until(() => this.hostile() === 0 && this.pendingTurn() === 0); }
  *lines(arr) { for (const [who, text, gap, cls] of arr) { this.say(who, text, cls); yield* this.wait(gap === undefined ? 1.9 : gap); } }
  // a message she writes and does not send
  *draft(who, text) {
    const ln = this.say(who, text, '', 99);
    yield* this.until(() => ln.i >= text.length, 8); yield* this.wait(1.5);
    let n = text.length;
    while (n > 0) { n -= this.dt * 30; ln.t.textContent = text.slice(0, Math.max(0, Math.floor(n))); yield; }
    ln.life = -0.1;
  }
  *choice(opts) {
    G.hud.choice(opts);
    let r = -1;
    while (r < 0) { if (G.input.hit('one')) r = 0; else if (G.input.hit('two')) r = 1; yield; }
    G.hud.choice(null); G.audio.play('ui');
    return r;
  }
  // one of the wrong choices: roll the credits early
  *ending(n, title, text) {
    G.player.ctrl = false; G.hud.prompt(''); G.hud.panel(null); G.hud.hint('');
    yield* this.fadeOut(1.0); G.audio.music(null, 0, 1.2);
    G.hud.show(false);
    G.hud.card(text); yield* this.wait(5.5); G.hud.card(null); yield* this.wait(0.9);
    let done = false;
    G.hud.credits(`<div class="gap"></div><h3>ENDING ${n} OF 3</h3><h2>${title}</h2><h3>&nbsp;</h3><p>VEE</p><p>CLYDE</p><h3>&nbsp;</h3><p class="end">COUNTERSTANCE · PLUTO · 7755</p><div class="gap"></div>`, 10, true, () => { done = true; });
    yield* this.until(() => done);
    G.hud.creditsOff(); yield* this.wait(0.6);
    this.reload();
  }

  onDeath() { if (this.deathT < 0) this.deathT = 0; }

  // ---------------------------------------------------------------- frame
  update(dt) {
    this.dt = dt;
    if (G.state !== 'play') {
      // title: drift down the avenue toward the Heart
      this.titleCam += dt;
      const z = -40 + Math.sin(this.titleCam * 0.05) * 30;
      G.cam.shot && G.cam.shot.pos.set(3 + Math.sin(this.titleCam * 0.11) * 2, 2.4, z);
      return;
    }
    if (this.clockTo !== null) {
      this.min += this.clockRate * dt;
      if ((this.clockRate > 0 && this.min >= this.clockTo) || (this.clockRate < 0 && this.min <= this.clockTo)) { this.min = this.clockTo; this.clockTo = null; }
      const m = Math.floor(this.min); if (m !== this._lm) { this._lm = m; this._clock(); if (G.flags.tick) G.audio.play('tick'); }
    }
    // death: only the head is final
    if (this.deathT >= 0) {
      const t0 = this.deathT; this.deathT += dt;
      if (t0 < 1.3 && this.deathT >= 1.3) { G.hud.card('<span class="s">OWNER NOT FOUND</span>'); G.post.setFade(1, 0.9); G.audio.music(null, 0, 1.5); }
      if (this.deathT >= 3.4) { G.hud.card(null); this.load(this.idx); }
      return;
    }
    // things in reach
    const p = G.player.pos; let best = null, bd = 1e9;
    if (G.player.ctrl && !G.player.dead) for (const u of this.uses) {
      if (!u.on) continue;
      const d = Math.hypot(u.p[0] - p.x, u.p[2] - p.z);
      if (d < u.r && Math.abs((u.p[1] || 0) - p.y) < 3 && d < bd) { bd = d; best = u; }
    }
    if (best !== this.useNow) { this.useNow = best; this.holdT = 0; }
    if (best) {
      if (best.hold) {
        if (G.input.held('use')) this.holdT += dt; else this.holdT = Math.max(0, this.holdT - dt * 2);
        G.hud.prompt(`<kbd>E</kbd> ${best.label}`, Math.min(1, this.holdT / best.hold));
        if (this.holdT >= best.hold) { best.on = false; this.useNow = null; G.audio.play('ui'); best.fn(); }
      } else G.hud.prompt(`<kbd>E</kbd> ${best.label}`);
    } else if (!this.ownPrompt) G.hud.prompt('');
    if (this.gen) {
      const r = this.gen.next();
      if (r.done && this.pending === null) this.gen = null;
    }
    if (this.pending !== null) this.load(this.pending);
  }
}
export { rand, EYE_BLUE, EYE_WHITE };
