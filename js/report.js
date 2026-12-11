// ─── Counterstance 3D · the fight report: how the parries were timed, what hit you, and why (CS-232) ───
'use strict';
// The user, 2026-10-12: "All of these sound great go for it!" (FB-610; the pitch: "how early or late each parry was against the window,
// how often you got hit, the longest Wall: whether the timing windows feel right, measured instead of guessed"). Every parry pressed is
// kept with when it was pressed against the blow (the window opens 150 ms before contact, the grace runs 70 ms after: combat.js), and
// every blow that landed with what you did about it: nothing, a press just too late, or one too early (its window had closed). Pause →
// This fight's report (a tool for making the game: DEV_HOST, util.js DevGate). It reads what the fight did; it changes nothing in it.
const Report = {
  f: null,
  init() {
    const R = this, wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { const r = o.apply(this, a); try { fn.apply(R, [a, r]); } catch (e) { /* a report never breaks a fight */ } return r; }; };
    wrap(Game, 'begin', () => this.reset());
    wrap(Player, 'tryParry', () => this.press());
    wrap(Combat, 'answer', ([s, carried]) => this.answered(s, carried));
    wrap(Combat, 'hit', ([s]) => this.landed(s));
    wrap(Combat, 'block', () => { if (this.f) this.f.blocks++; });
    wrap(Combat, 'dodge', () => { if (this.f) this.f.dodges++; });
    this.reset();
  },
  reset() { this.f = { at: Time.real, hero: Player.hero, mode: Game.mode, presses: [], parries: [], hits: [], blocks: 0, dodges: 0, lastPress: -9 }; },
  name(s) { const e = s.src, who = e && (e.type || (e.cfg && (e.cfg.id || e.cfg.name))) || (s.hazard ? 'hazard' : s.proj ? 'shot' : '?'); return `${who}${s.weight && s.weight !== 'light' ? ' ' + s.weight : ''}${s.kind && s.kind !== 'melee' ? ' ' + s.kind : ''}`; },
  press() {
    const f = this.f; if (!f || Player.parryPressAt == null || Player.parryPressAt === f.lastPress) return; f.lastPress = Player.parryPressAt; f.presses.push(Time.real);
    const h = f.hits[f.hits.length - 1]; if (h && !h.why && Time.real - h.at < 0.35) h.why = `pressed ${Math.round((Time.real - h.at) * 1000)} ms after it landed`; // just too late
  },
  answered(s, carried) {
    const f = this.f; if (!f) return; if (carried) { f.parries.push({ carried: true }); return; }
    // negative: pressed that long before the blow; positive: the blow came first and the press caught it in the grace
    const ms = s.lateBy != null ? Math.round(s.lateBy * 1000) : Math.round(-(Time.real - (Player.parryPressAt ?? Time.real)) * 1000);
    f.parries.push({ ms, w: s.weight || 'light', who: this.name(s) });
  },
  landed(s) {
    // a blow lands once the grace after contact has run out (combat.js update): the contact was that long ago
    const f = this.f; if (!f) return; const P = Player, [win, grace] = this.win(), at = Time.real - (s.hazard ? 0 : grace), since = at - (P.parryPressAt ?? -9);
    f.hits.push({ at, who: this.name(s), dmg: s.dmg, why: since < 0.6 && since > win ? `pressed ${Math.round((since - win) * 1000)} ms too early (the window had closed)` : null });
  },
  // the window and the late grace in seconds: the parry bench's own when it's on (Variant 'parry' B, its Tuning rows: combat.js BENCH_PARRY)
  win() { const k = Tune.get('parryWindow'); return benchParry() ? [BENCH_PARRY.early, BENCH_PARRY.late] : [PARRY_WINDOW * k, PARRY_GRACE * k]; },
  summary(f = this.f) {
    const pressed = f.parries.filter((p) => !p.carried), carried = f.parries.length - pressed.length, ms = pressed.map((p) => p.ms).sort((a, b) => a - b), med = ms.length ? ms[ms.length >> 1] : null;
    const why = {}; for (const h of f.hits) { const k = h.why ? h.why.replace(/\d+ ms/, 'N ms') : 'no press'; why[k] = (why[k] || 0) + 1; }
    const who = {}; for (const h of f.hits) who[h.who] = (who[h.who] || 0) + 1;
    return { secs: Math.round(Time.real - f.at), pressed: pressed.length, carried, med, early: ms.filter((v) => v < 0).length, late: ms.filter((v) => v >= 0).length, ms, hits: f.hits.length, why, who, blocks: f.blocks, dodges: f.dodges, best: Combat.best, bestWall: Combat.stats.bestWall, counters: Combat.stats.releases };
  },
  open() {
    const S = this.summary(), [win, grace] = this.win().map((v) => Math.round(v * 1000));
    let el = document.getElementById('report');
    if (!el) {
      el = document.createElement('div'); el.id = 'report';
      const st = document.createElement('style'); st.textContent = `#report{position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.7);font:13px "JetBrains Mono",monospace;color:#d8d2cc}#report[hidden]{display:none}
#report .rp{width:min(640px,calc(100vw - 32px));max-height:calc(100vh - 48px);overflow:auto;background:#030303;border:1px solid #333;padding:16px 18px}#report h4{margin:14px 0 6px;color:#fff;font-weight:600;letter-spacing:.12em}#report b{color:#fff}
#report .hist{display:flex;align-items:flex-end;gap:2px;height:90px;border-bottom:1px solid #333;position:relative}#report .hist i{flex:1;background:#e8e0d8;min-height:1px}#report .hist i.late{background:#ffcf5a}#report .hist i.out{background:#ff5a4a}
#report .ax{position:relative;display:flex;justify-content:space-between;opacity:.5;font-size:11px;margin-top:3px}#report button{background:#111;color:#e8e0d8;border:1px solid #3a3a3a;font:inherit;padding:6px 14px;cursor:pointer;margin-top:12px}`;
      document.head.appendChild(st); document.body.appendChild(el);
      for (const t of ['keydown', 'keyup']) el.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'keydown' && e.key === 'Escape') { e.preventDefault(); this.close(); } });
    }
    // the timing, 10 ms bins from the window's start to the grace's end; the bars past either edge in red
    const lo = -win - 20, hi = grace + 20, bins = new Array(Math.ceil((hi - lo) / 10)).fill(0); for (const v of S.ms) bins[clamp(Math.floor((v - lo) / 10), 0, bins.length - 1)]++;
    const top = Math.max(1, ...bins), bars = bins.map((n, i) => { const at = lo + i * 10; return `<i class="${at < -win || at >= grace ? 'out' : at >= 0 ? 'late' : ''}" style="height:${(100 * n / top).toFixed(0)}%" title="${at} to ${at + 10} ms: ${n}"></i>`; }).join('');
    const line = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · ') || 'none';
    el.innerHTML = `<div class="rp"><b>THIS FIGHT</b> · ${S.secs} s · ${this.f.hero} · ${this.f.mode}
<h4>PARRIES</h4>${S.pressed} pressed${S.carried ? `, ${S.carried} carried by the Wall` : ''}. ${S.med == null ? '' : `Your usual press: <b>${Math.abs(S.med)} ms ${S.med < 0 ? 'before' : 'after'}</b> the blow (the window opens ${win} ms before; a press up to ${grace} ms after still counts). ${S.early} early, ${S.late} caught late.`}
<div class="hist">${bars}</div><div class="ax"><span>${lo} ms (before)</span><span style="position:absolute;left:${(100 * (0 - lo) / (hi - lo)).toFixed(1)}%;transform:translateX(-50%)">↑ the blow</span><span>+${hi} ms</span></div>
<h4>HITS TAKEN</h4>${S.hits}${S.hits ? ` · ${line(S.why)}<br>${this.f.hits.slice(-8).map((h) => `${h.who}: ${h.why || 'no press'}`).join('<br>')}` : ''}
<h4>THE REST</h4>blocked ${S.blocks} · dodged ${S.dodges} · longest streak ${S.best} · longest Wall ${S.bestWall} · Counters ${S.counters}
<br><button type="button">Close</button></div>`;
    el.querySelector('button').onclick = () => this.close(); el.hidden = false; Input.unlock();
    el.querySelector('button').focus({ preventScroll: true }); // (the panel's own Esc needs the focus inside it: without, Esc resumed the fight under the report, the modes QA 2026-11-04)
  },
  close() { const el = document.getElementById('report'); if (!el || el.hidden) return; el.hidden = true; if (typeof Menu !== 'undefined' && Menu.cur) Menu.focusFirst(); }, // (back to the menu it was opened from, still paused)
};
