// ─── Counterstance · dialogue: spoken lines on the implant's lens (CS-031, 2026-10-26) ──────────────────────────────────────────────────
// The board: "linear lines, the Hollow Knight approach (short, NPCs changing per visit), plus hold interactions". HQ, 2026-10-26: built here
// as the first use of the street with Rafe and home (CS-030), generic, so the club chapter and the town's people reuse it unchanged; "an
// aside never blocks play and a talk is entered by the player's hold, never forced" (rule 6).
// The shape of it:
//   a line: { who: 'RAFE', text: 'Port. Early ship.' }; text may be a list, one per visit (the first visit's, the second's, ... the last
//     repeats), counted under the talk's key and kept (store 'dlgVisits'). Short: a line over 90 characters warns (Dialogue.long counts them).
//   Dialogue.aside(lines): lines that run on their own while you play, each held for its length, the box small and low; never a key to press.
//   Dialogue.offer({ id, lines, near, label, key, onDone }): a talk you can have: while near() is true a small prompt (HOLD F · label) shows;
//     holding enters it. In a talk each line waits for a hold to go on (0.35 s, F or the box held on a phone); walking away ends it.
//     local: true for an offer that acts on your own body, not a conversation (the club's motor): it's taken on a guest's machine too.
//   Dialogue.talk(lines, o): the same, entered now (a story's own beat, after the player's hold that started it).
//   Dialogue.act = { label, rows, prog }: a held action (the board's "hold interactions"): its log rows, its progress, the hold named; the
//     one who holds is the scene's to read (Input 'use' or Dialogue.touchHold), set every frame it shows, null when done. key: a press, not
//     the hold, named instead ("LMB · PUSH BACK", Chapter 6's option A).
// Co-op: the host's talks and asides are sent resolved (the text each visit chose) over the prologue's channel ('pro', k 'dlg'); both see
// the same line, and either player's hold goes on for both. A guest never starts lines of its own.
// The box is the implant HUD's (hudimplant.js): a skewed, cut-cornered frame, the speaker's name a tab in their colour (Vee's red, Clyde's
// cyan, anyone else paper), the words in Rajdhani with the lens's red and cyan ghosts, typed in with the glitch character the prompts use.
'use strict';

const Dialogue = {
  HOLD: 0.35, MAX: 90, CPS: 70,
  cur: null, asides: [], offers: [], act: null, hold: 0, touchHold: false, long: 0, seq: 0, box: null,
  visits: store.get('dlgVisits', {}),
  // the text a line says on this visit of its talk
  text(line, key) { const n = key ? this.visits[key] || 0 : 0, t = Array.isArray(line.text) ? line.text[Math.min(n, line.text.length - 1)] : line.text; if (t.length > this.MAX) { this.long++; console.warn(`dialogue: a line over ${this.MAX} characters (${t.length}): ${t.slice(0, 40)}...`); } return t; },
  resolve(lines, key) { return lines.map((l) => ({ who: (l.who || '').toUpperCase(), text: this.text(l, key) })); },
  colour(who) { const p = typeof IMP !== 'undefined' && IMP[String(who).toLowerCase()]; return p ? p.main : '#f2f1ec'; },
  guestOnly(net) { return typeof Net !== 'undefined' && Net.guest_ && !net; },
  send(o) { if (typeof Net !== 'undefined' && Net.connected) Net.send('ev', { t: 'pro', k: 'dlg', ...o }); },
  aside(lines, o = {}, net = false) {
    if (this.guestOnly(net)) return; const L = net ? lines : this.resolve(lines, o.key);
    // held 1.4 s and 55 ms a character (about 18 a second), times Settings → HUD → Caption time (the usual reading pace is 13 to 15)
    for (const l of L) this.asides.push({ ...l, t: 0, dur: (1.4 + l.text.length * 0.055) * (Settings.get('capTime') || 1) });
    if (!net) this.send({ a: 'aside', lines: L });
  },
  talk(lines, o = {}, net = false) {
    if (this.guestOnly(net)) return; const L = net ? lines : this.resolve(lines, o.key), id = net ? o.id : ++this.seq;
    this.cur = { id, lines: L, i: 0, t: 0, key: o.key || null, onDone: net ? null : o.onDone || null, near: net ? null : o.near || null, away: 0 }; this.hold = 0; this.asides.length = 0;
    if (!net) this.send({ a: 'talk', id, lines: L });
  },
  offer(o) { this.offers = this.offers.filter((q) => q.id !== o.id); this.offers.push(o); return o; },
  drop(id) { this.offers = this.offers.filter((q) => q.id !== id); if (this.cur && this.cur.offer === id) this.end(false); },
  end(done = true, net = false) {
    const c = this.cur; if (!c) return; this.cur = null; this.hold = 0;
    if (done && c.key) { this.visits[c.key] = (this.visits[c.key] || 0) + 1; store.set('dlgVisits', this.visits); }
    if (!net) this.send({ a: 'end', id: c.id, done }); if (c.onDone) c.onDone(done);
  },
  next(net = false) { const c = this.cur; if (!c) return; if (Net.guest_ && !net) { this.send({ a: 'next', id: c.id, i: c.i }); this.hold = -0.2; return; } c.i++; c.t = 0; this.hold = -0.2; if (!net) this.send({ a: 'go', id: c.id, i: c.i }); if (c.i >= c.lines.length) this.end(true, net); },
  net(m) {
    if (m.a === 'aside') this.aside(m.lines, {}, true);
    else if (m.a === 'talk') this.talk(m.lines, { id: m.id }, true);
    else if (m.a === 'go' && this.cur && this.cur.id === m.id) { this.cur.i = m.i; this.cur.t = 0; this.hold = -0.2; if (m.i >= this.cur.lines.length) this.end(true, true); }
    else if (m.a === 'next' && Net.host_ && this.cur && this.cur.id === m.id && this.cur.i === m.i) this.next();
    else if (m.a === 'end' && this.cur && this.cur.id === m.id) this.end(m.done, true);
  },
  held() { return (Input.held('use') || this.touchHold) && Game.state !== 'paused'; },
  holdWord() { return Settings.get('holdPress') ? 'PRESS' : 'HOLD'; }, // the prompts' word, by Press instead of hold
  // one flourish per screen (HQ, 2026-11-01: "X · GRAPPLE" stayed up beside them through every line of a talk): the move's chip (teach.js, loaded
  // after this file, so wrapped on the first frame) is quiet while a line is up, a talk's or an aside's, or a scene's own HOLD F (two prompts at the
  // seam, HQ 2026-11-01)
  quietTeach() { if (this.tq || typeof Teach === 'undefined') return; this.tq = true; const q0 = Teach.quiet; Teach.quiet = function () { return q0.call(this) || !!(Dialogue.cur || Dialogue.asides.length || Dialogue.offerOn); }; },
  tick(dt) {
    this.quietTeach();
    if (this.asides.length) { const a = this.asides[0]; a.t += dt; if (a.t > a.dur) this.asides.shift(); }
    const c = this.cur;
    if (c) {
      c.t += dt; const line = c.lines[c.i], typed = line && c.t * this.CPS >= line.text.length;
      if (c.near && !c.near()) { c.away += dt; if (c.away > 1.2) { this.end(false); return; } } else c.away = 0; // (walked away: the talk ends, the rest unsaid)
      // Settings → Camera and controls → Press instead of hold (the accessibility lane, 2026-11-04): one press of F does what the hold does
      if (Settings.get('holdPress') && Input.take('use', 0.15)) { if (!typed) c.t = 99; else this.next(); return; }
      if (this.held()) { this.hold += dt; if (!typed && this.hold > 0.12) c.t = 99; else if (typed && this.hold >= this.HOLD) this.next(); } else this.hold = Math.min(0, this.hold + dt);
      return;
    }
    const o = this.offers.find((q) => (!Net.guest_ || q.local) && q.near()); this.offerOn = o || null; // (a guest's talks come from the host; an offer that acts on your own body (local: the motor) is yours on either machine)
    if (o) { if (this.held() || (Settings.get('holdPress') && Input.take('use', 0.15) && (this.hold = this.HOLD))) { this.hold += dt; if (this.hold >= this.HOLD) { this.hold = -0.3; this.offers = this.offers.filter((q) => q !== o); if (o.enter) o.enter(); else this.talk(o.lines, o); } } else this.hold = Math.min(0, this.hold + dt); }
  },
  // ── the box, on the HUD's canvas after the HUD (so in a story's held moment too, where the HUD itself is off) ──
  draw() {
    const ctx = hctx; if (!ctx || Game.state === 'title' || FX.impact) return; const c = this.cur, a = !c && this.asides[0], o = !c && !a && this.offerOn, A = !c && !a && !o && this.act;
    if (!c && !a && !o && !A) { this.box = null; return; }
    const W = hudCanvas.width, H = hudCanvas.height, s = U * Settings.get('hudScale'), phone = typeof Touch !== 'undefined' && Touch.on, k = phone ? 1.15 : 1;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.textBaseline = 'middle';
    if (A) { // a held action: its log on the lens, the bar filling while held, the hold named under it
      const rows = A.rows || [], size = 13 * s * k, lh = size * 1.45, w = Math.min(560 * s, W * (phone ? 0.86 : 0.6)), h = rows.length * lh + 52 * s, x = W / 2 - w / 2, y = H - (phone ? 214 : 160) * s - h, col = A.col || '#f2f1ec';
      HUD.iFrame(ctx, x, y, w, h, s, col, 0.95); rows.forEach((row, i) => HUD.iText(ctx, row, x + 20 * s, y + 18 * s + i * lh, `600 ${size}px ${RJ}`, i === 0 ? col : '#f2f1ec', 'left', W, 0.5));
      const u = clamp01(A.prog || 0), by = y + h - 24 * s; ctx.globalAlpha = 0.18; ctx.fillStyle = '#f2f1ec'; ctx.fillRect(x + 20 * s, by, w - 40 * s, 3 * s); ctx.globalAlpha = 0.95; ctx.fillStyle = col; ctx.fillRect(x + 20 * s, by, (w - 40 * s) * u, 3 * s); ctx.globalAlpha = 1;
      if (A.label) HUD.iText(ctx, u >= 1 ? A.done || 'DONE' : A.key ? `${A.key} · ${A.label}` : `${phone ? 'HOLD' : 'HOLD ' + Input.label('use')} · ${A.label}`, x + w - 20 * s, by + 12 * s, `700 ${11.5 * s * k}px ${RJ}`, u >= 1 ? col : '#f2f1ec', 'right', W, 0.4);
      this.box = { x, y, w, h }; ctx.restore(); return;
    }
    if (o) { // the offer: a small tab where the box would be, the hold filling it
      const label = `${phone ? 'HOLD' : this.holdWord() + ' ' + Input.label('use')} · ${o.label || 'TALK'}`; ctx.font = `700 ${13 * s * k}px ${RJ}`; const w = ctx.measureText(label).width + 40 * s, h = 28 * s * k, x = W / 2 - w / 2, y = H - (phone ? 210 : 150) * s;
      HUD.iFrame(ctx, x, y, w, h, s, '#f2f1ec', 0.85); ctx.globalAlpha = 0.18; ctx.fillStyle = '#f2f1ec'; ctx.fillRect(x + 3 * s, y + 3 * s, (w - 6 * s) * clamp01(this.hold / this.HOLD), h - 6 * s); ctx.globalAlpha = 1;
      HUD.iText(ctx, label, W / 2, y + h / 2, `700 ${13 * s * k}px ${RJ}`, '#f2f1ec', 'center', W); this.box = { x, y, w, h }; ctx.restore(); return;
    }
    const line = c ? c.lines[c.i] : a; if (!line) { ctx.restore(); return; }
    // Settings → HUD → Caption size (the words and the box with them, over the HUD size) and Caption background (a solid card behind the lens's glass)
    const cz = Settings.get('capSize') || 1, cb = Settings.get('capBack') || 0;
    const t = c ? c.t : a.t, fade = c ? 1 : clamp01(Math.min(t * 5, (a.dur - t) * 3)), size = (c ? 18 : 15) * s * k * cz, font = `600 ${size}px ${RJ}`, col = this.colour(line.who);
    const w = Math.min((c ? 640 : 520) * s * Math.max(1, cz * 0.85), W * (phone ? 0.86 : 0.8)), x = W / 2 - w / 2;
    ctx.font = font; const words = line.text.split(' '), rows = []; let r = ''; for (const wd of words) { const tr = r ? r + ' ' + wd : wd; if (ctx.measureText(tr).width > w - 44 * s && r) { rows.push(r); r = wd; } else r = tr; } if (r) rows.push(r);
    const lh = size * 1.32, h = rows.length * lh + (c ? 34 : 22) * s, y = H - (phone ? 214 : c ? 170 : 132) * s - h;
    ctx.globalAlpha = fade; const open = Ease.outCubic(clamp01(t / 0.18)); ctx.beginPath(); ctx.rect(W / 2 - (w / 2 + 16 * s) * open, y - 30 * s, (w + 32 * s) * open, h + 60 * s); ctx.clip();
    if (cb > 0) { ctx.save(); ctx.globalAlpha = fade * cb; ctx.fillStyle = '#020205'; ctx.fillRect(x - 6 * s, y - 4 * s, w + 12 * s, h + 8 * s); ctx.restore(); }
    HUD.iFrame(ctx, x, y, w, h, s, col, c ? 1 : Math.max(0.7, cb));
    if (line.who) { ctx.font = `700 ${12 * s * k}px ${RJ}`; const nw = ctx.measureText(line.who).width + 18 * s; HUD.iPara(ctx, x + 14 * s, y - 9 * s, nw, 18 * s, 4 * s); ctx.fillStyle = col; ctx.fill(); ctx.fillStyle = '#050506'; ctx.textAlign = 'left'; ctx.fillText(line.who, x + 23 * s, y); }
    let n = Math.floor(t * this.CPS) + 1; const G = '#%&01<>/|=+*';
    rows.forEach((row, i) => { const shown = n >= row.length ? row : row.slice(0, Math.max(0, n)) + (n > 0 ? G[Math.floor(t * 40) % G.length] : ''); n -= row.length + 1; if (shown) HUD.iText(ctx, shown, x + 22 * s, y + (c ? 20 : 14) * s + i * lh + lh * 0.3, font, '#f2f1ec', 'left', W, 0.6); });
    if (c) { // the hold to go on: a thin bar along the frame's foot, filling while held; the key named at its end once the line is in
      const typed = t * this.CPS >= line.text.length, u = clamp01(this.hold / this.HOLD); ctx.globalAlpha = fade * 0.9; ctx.fillStyle = col; ctx.fillRect(x + 18 * s, y + h - 5 * s, (w - 36 * s) * u, 2 * s);
      if (typed) { ctx.globalAlpha = fade * (0.45 + 0.25 * Math.sin(Time.real * 4)); HUD.iText(ctx, `${phone ? 'HOLD' : this.holdWord() + ' ' + Input.label('use')} ▸ ${c.i + 1}/${c.lines.length}`, x + w - 18 * s, y + h - 14 * s, `700 ${11 * s * k}px ${RJ}`, '#f2f1ec', 'right', W, 0.4); }
    }
    this.box = { x, y, w, h }; ctx.restore();
  },
  // a phone: the box itself is the button (held, like F); the HUD's canvas takes no touches, so the page's do
  touch(e, on) {
    if (!on) { this.touchHold = false; return; } const b = this.box; if (!b) return;
    if (!(this.cur || this.offerOn || this.act)) return; const X = e.clientX * DPR, Y = e.clientY * DPR; if (X > b.x - 20 * DPR && X < b.x + b.w + 20 * DPR && Y > b.y - 30 * DPR && Y < b.y + b.h + 20 * DPR) { this.touchHold = true; e.preventDefault(); e.stopPropagation(); }
  },
  reset() { this.cur = null; this.asides.length = 0; this.offers.length = 0; this.hold = 0; this.offerOn = null; this.act = null; },
};
// the box draws after the HUD, every frame; the lines tick on the frame's real time (a talk isn't slowed by a slowed fight)
{ const d0 = HUD.draw; HUD.draw = function () { const r = d0.apply(this, arguments); try { Dialogue.draw(); } catch (e) { console.warn('dialogue', e); } return r; }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Dialogue.tick(dt); } catch (e) { console.warn('dialogue', e); } return t0.call(this, dt); }; } // (the game's loop calls the prologue's tick every frame, whatever the state)
addEventListener('pointerdown', (e) => Dialogue.touch(e, true), true); addEventListener('pointerup', (e) => Dialogue.touch(e, false), true); addEventListener('pointercancel', (e) => Dialogue.touch(e, false), true);
// the link: the prologue's channel carries the lines ('pro', k 'dlg'), so net.js stays as it is
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'dlg') { Dialogue.net(m); return; } return n0.call(this, m); }; }
