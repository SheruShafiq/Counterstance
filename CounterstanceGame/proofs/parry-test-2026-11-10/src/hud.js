import { G } from './g.js';

const $ = (id) => document.getElementById(id);
const BODY = `
<g class="pt torso"><line class="o" x1="20" y1="18" x2="20" y2="36"/><line class="f" x1="20" y1="18" x2="20" y2="36"/></g>
<g class="pt aL"><polyline class="o" points="24,19 31,27 33,37"/><polyline class="f" points="24,19 31,27 33,37"/></g>
<g class="pt aR"><polyline class="o" points="16,19 9,27 7,37"/><polyline class="f" points="16,19 9,27 7,37"/></g>
<g class="pt lL"><polyline class="o" points="22,38 25,50 26,62"/><polyline class="f" points="22,38 25,50 26,62"/></g>
<g class="pt lR"><polyline class="o" points="18,38 15,50 14,62"/><polyline class="f" points="18,38 15,50 14,62"/></g>
<g class="pt head"><circle class="o2" cx="20" cy="9" r="6.2"/><ellipse class="eye" cx="17.4" cy="9" rx="1.7" ry="1"/><ellipse class="eye" cx="22.6" cy="9" rx="1.7" ry="1"/></g>`;

export class Hud {
  constructor() {
    this.el = $('hud');
    this.lines = [];
    this.typing = [];
    this.pips = [];
    const pp = $('pips');
    for (let i = 0; i < G.maxStored; i++) { const e = document.createElement('i'); pp.appendChild(e); this.pips.push(e); }
    this.shown = 0;
    for (const id of ['hero-a', 'hero-b']) $(id).querySelector('svg').innerHTML = BODY;
    this.cardT = 0; this.bigT = 0; this.hurtA = 0; this.creditsRun = null;
    this._prompt = ''; this._hint = ''; this._obj = '';
  }
  show(on) { this.el.classList.toggle('hidden', !on); }
  calm(on) { this.el.classList.toggle('calm', on); }
  clock(text, near = false, sub) { $('clock-t').textContent = text; $('clock').classList.toggle('near', near); if (sub) $('clock-sub').textContent = sub; }
  objective(t) { if (t === this._obj) return; this._obj = t; $('objective').textContent = t || ''; }
  hint(html) { if (html === this._hint) return; this._hint = html; const e = $('hint'); e.innerHTML = html || ''; e.style.opacity = html ? 1 : 0; }
  prompt(html, prog) {
    const e = $('prompt');
    if (html !== this._prompt) { this._prompt = html; e.innerHTML = html ? html + (prog !== undefined ? '<span class="bar"><b></b></span>' : '') : ''; e.style.opacity = html ? 1 : 0; }
    if (html && prog !== undefined) { const b = e.querySelector('.bar b'); if (b) b.style.width = Math.round(prog * 100) + '%'; }
  }
  boss(t) { $('bossline').textContent = t || ''; }
  // a line in the suit channel. cls: '' | 'sys' | 'vow'
  say(who, text, cls = '', hold = 7) {
    const d = document.createElement('div'); d.className = 'ln ' + cls;
    const w = document.createElement('span'); w.className = 'who'; w.textContent = who ? who + ' ▸' : '';
    const t = document.createElement('span');
    d.appendChild(w); d.appendChild(t); $('channel').appendChild(d);
    const ln = { d, t, text, i: 0, acc: 0, life: hold + text.length / 34 };
    this.lines.push(ln);
    while (this.lines.length > 6) { const o = this.lines.shift(); o.d.remove(); }
    return ln;
  }
  clearSay() { for (const l of this.lines) l.d.remove(); this.lines.length = 0; }
  panel(html, cls = '') { const e = $('panel'); if (!html) { e.classList.remove('on'); return; } e.className = cls; e.innerHTML = html; requestAnimationFrame(() => e.classList.add('on')); }
  big(text, cls = '', dur = 1.4) { const e = $('bigtime'); e.textContent = text; e.className = 'on ' + cls; this.bigT = dur; }
  card(html, dur = 0, cls = '') { const e = $('card'); if (!html) { e.classList.remove('on'); return; } e.innerHTML = html; e.className = 'on ' + cls; this.cardT = dur; }
  bars(on) { $('bars').classList.toggle('on', on); }
  choice(opts) {
    const e = $('choice');
    if (!opts) { e.classList.remove('on'); return; }
    e.innerHTML = opts.map((o) => `<div><kbd>${o.key}</kbd>${o.label}</div>`).join('');
    e.classList.add('on');
  }
  stored(n) {
    for (let i = 0; i < this.pips.length; i++) {
      const on = i < n, p = this.pips[i];
      if (on !== p.classList.contains('on')) {
        p.classList.toggle('on', on);
        if (on) { p.classList.add('pop'); setTimeout(() => p.classList.remove('pop'), 110); }
      }
    }
  }
  // a = hero in hand, b = the other. Each {name, parts, hollow, note, lost}
  heroes(a, b) {
    const put = (id, h, on) => {
      const e = $(id);
      if (!h) { e.style.display = 'none'; return; }
      e.style.display = '';
      e.classList.toggle('on', on); e.classList.toggle('lost', !!h.lost);
      const nm = e.querySelector('b'); if (nm.textContent !== h.name) nm.textContent = h.name;
      const em = e.querySelector('em'); if (em.textContent !== (h.note || '')) em.textContent = h.note || '';
      for (const k of ['aL', 'aR', 'lL', 'lR', 'head']) {
        const g = e.querySelector('.' + k); if (g) g.classList.toggle('off', !h.parts[k]);
      }
    };
    put('hero-a', a, true); put('hero-b', b, false);
  }
  vow(text, on = true) { const e = $('vow'); e.textContent = text || ''; e.classList.toggle('on', on); }
  hurt(a = 1) { this.hurtA = a; }
  // scrolling credits; calls done() at the end
  credits(html, dur, solid, done) {
    const c = $('credits'), r = $('credits-roll');
    r.innerHTML = html; c.classList.add('on'); c.classList.toggle('solid', !!solid);
    this.creditsRun = { t: 0, dur, done, h: 0 };
  }
  creditsOff() { $('credits').classList.remove('on'); this.creditsRun = null; }

  update(dt) {
    // typewriter
    for (let i = this.lines.length - 1; i >= 0; i--) {
      const l = this.lines[i];
      if (l.i < l.text.length) {
        l.acc += dt * 38;
        const n = Math.min(l.text.length, Math.floor(l.acc));
        if (n > l.i) { l.i = n; l.t.textContent = l.text.slice(0, n); if (n % 2 === 0 && G.audio) G.audio.play('type'); }
      } else {
        l.life -= dt;
        if (l.life < 0 && !l.old) { l.old = true; l.d.classList.add('old'); }
        if (l.life < -1.4) { l.d.remove(); this.lines.splice(i, 1); }
      }
    }
    if (this.shown !== G.stored) { this.shown = G.stored; this.stored(G.stored); }
    if (this.bigT > 0) { this.bigT -= dt; if (this.bigT <= 0) $('bigtime').className = ''; }
    if (this.cardT > 0) { this.cardT -= dt; if (this.cardT <= 0) $('card').classList.remove('on'); }
    if (this.hurtA > 0) { this.hurtA = Math.max(0, this.hurtA - dt * 2.2); $('hurt').style.opacity = this.hurtA; }
    const cr = this.creditsRun;
    if (cr) {
      cr.t += dt;
      const r = $('credits-roll');
      if (!cr.h) cr.h = r.offsetHeight + innerHeight;
      const k = Math.min(1, cr.t / cr.dur);
      r.style.transform = `translateY(${-k * cr.h}px)`;
      if (k >= 1) { const d = cr.done; this.creditsRun = null; d && d(); }
    }
  }
}
