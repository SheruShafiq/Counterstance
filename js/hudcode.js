'use strict';
// ─── Counterstance · the HUD in the code language (CS-202, 2026-10-07) ─────────────────────────────────────────────────────────────────
// The user: "Yeah revamp all the HUD, battle too, and retain if not upgrade the hud animations and visuals"; the language, from the title
// and the menus: "everything should be represented in a coding/software developent like theme with small hints and refrences for any actual
// developers, but be still legible enough for anyone to play the game". Settings → HUD style: readouts (the default), status line, classic.
// The fonts are the title's (JetBrains Mono for data, Saira Condensed for words that shout); the ink and brush shapes of the samurai
// prototype become a terminal's: cells, rules, brackets, inverse video, a block cursor. Every animation the old HUD had is kept, translated:
// the hurt chunk falls out of the bar cell by cell, a heal scans along it, the edges tear like a bad signal instead of spattering ink, each
// Weight mark still slashes in and flies off when spent, READY flashes in inverse video, a tier bursts out in brackets, a broken streak
// still splits. hud.js draws the rest and asks HUD.code where the two differ.
const MONO = '"JetBrains Mono", "SFMono-Regular", Consolas, monospace', DISP = '"Saira Condensed", "Arial Narrow", sans-serif';
const CK = { ink: '#f2f1ec', dim: 'rgba(242,241,236,0.55)', faint: 'rgba(242,241,236,0.14)', plate: 'rgba(3,3,5,0.66)', red: '#ff4a5e', mint: '#9fffc8' };
// what the hero is doing, as an editor's mode (vim's NORMAL is the nod): legible to anyone, a wink to anyone who's used one
function heroMode(P) {
  const st = P.state;
  if (st === 'dead' || P.hp <= 0) return ['DOWN', CK.red];
  if (st === 'gather') return [`GATHER ${P.gatherLevel > 0 ? 'L' + P.gatherLevel : ''}`.trim(), COL.gold];
  if (st === 'hurt' || st === 'stumble' || st === 'deflected') return ['HIT', CK.red];
  if (P.rust > 0) return ['NO PARRY', '#a9a9bd'];
  if (P.guarding) return ['GUARD', '#bfe0ff'];
  if (/attack|chain|follow|finisher|launch|iai|wheel|dragSlam|spray|elim|catch/.test(st)) return ['ATTACK', CK.ink];
  if (/dash|blink|slide|dive|grapple|wallrun|climb|mantle|heroLand/.test(st)) return ['MOVE', CK.ink];
  return [P.onGround === false ? 'AIR' : 'NORMAL', CK.dim];
}
Object.defineProperties(HUD, Object.getOwnPropertyDescriptors({ // (descriptors, not assign: assign would freeze the getters into values)
  get code() { return Settings.get('hudStyle') > 0; },
  get line() { return Settings.get('hudStyle') === 2; },
  lc(t) { return this.code ? String(t).toLowerCase() : t; },
  // the abilities' marks as a programmer would write them (the old ✚ ✦ ◈ ➶ ⇡ ✺ read as kanji: 2026-10-07, "alot of moves with some kinda
  // kanji or katakana in them, revamp those to match the theme too")
  GLYPH: { heal: '+', revive: '<3', shield: '[ ]', lance: '->', launch: '^', surge: 'x2' },
  glyph(ab) { return this.code ? this.GLYPH[ab.id] || ab.glyph : ab.glyph; },
  font(w, px, fam = MONO) { return `${w} ${px}px ${fam}`; },
  spaced(ctx, em) { if ('letterSpacing' in ctx) ctx.letterSpacing = em ? `${em}px` : '0px'; },

  // ── resolve: a row of cells, each 4% (the lost ones flash white and fall out; a heal scans along; low, they pulse red) ──
  cResolve(ctx, x, y, w, s) {
    const P = Player, an = this.anim, now = Time.real, mh = P.maxHp, n = 25, gap = 2 * s, cw = (w - gap * (n - 1)) / n, ch = 8 * s;
    const shown = clamp01(this.hpShown / mh), trail = clamp01(this.hpTrail / mh), low = P.hp < 30, beat = heartbeat() * Math.min(1, Settings.get('flashes'));
    const [mode, mc] = heroMode(P);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.font = this.font(600, txs(12, s));
    const name = (P.def && P.def.name || 'you').toLowerCase(); ctx.fillStyle = CK.ink; ctx.fillText(name, x, y - 9 * s);
    let tx = x + ctx.measureText(name).width + 10 * s; ctx.font = this.font(400, txs(11, s));
    ctx.fillStyle = CK.dim; ctx.fillText('resolve', tx, y - 9 * s); tx += ctx.measureText('resolve ').width;
    ctx.font = this.font(600, txs(12, s)); ctx.fillStyle = low ? mixHex(CK.red, '#ffffff', beat * 0.4) : CK.ink; const hv = `${Math.max(0, Math.ceil(P.hp))}`; ctx.fillText(hv, tx, y - 9 * s); tx += ctx.measureText(hv + '  ').width;
    { ctx.font = this.font(600, txs(10, s)); const mw = ctx.measureText(mode).width + 10 * s; ctx.fillStyle = mc === CK.dim ? 'rgba(242,241,236,0.12)' : mc; ctx.fillRect(x + w - mw, y - 21 * s, mw, 15 * s); ctx.fillStyle = mc === CK.dim ? CK.dim : '#000'; ctx.textAlign = 'right'; ctx.fillText(mode, x + w - 5 * s, y - 9.5 * s); ctx.textAlign = 'left'; } // the mode, in inverse video like vim's
    for (let i = 0; i < n; i++) {
      const a = i / n, cx = x + i * (cw + gap), f = clamp01((shown - a) * n), tf = clamp01((trail - a) * n);
      ctx.fillStyle = CK.faint; ctx.fillRect(cx, y, cw, ch);
      if (tf > f) { ctx.fillStyle = 'rgba(255,74,94,0.55)'; ctx.fillRect(cx, y, cw * tf, ch); } // what was just lost, draining
      if (f > 0) { ctx.fillStyle = low ? mixHex('#b0102a', CK.red, beat) : CK.ink; ctx.fillRect(cx, y, cw * f, ch); }
    }
    if (an.hurtChunk && now - an.hurtChunk[2] < 0.55) { // the cells that were lost: white for a beat, then they drop out of the row
      const [a0, a1, t0] = an.hurtChunk, u = (now - t0) / 0.55, i0 = Math.floor(a0 * n), i1 = Math.min(n, Math.ceil(a1 * n));
      for (let i = i0; i < i1; i++) { const k = (i - i0 + 1) * 0.37, dy = Math.max(0, u - 0.12) * (18 + 10 * Math.sin(k * 7)) * s, dx = Math.sin(k * 13) * u * 6 * s;
        ctx.save(); ctx.globalAlpha = 1 - u; ctx.translate(x + i * (cw + gap) + cw / 2 + dx, y + ch / 2 + dy); ctx.rotate(Math.sin(k * 5) * u * 0.9); ctx.fillStyle = u < 0.12 ? '#ffffff' : CK.red; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); ctx.restore(); }
    }
    if (an.healT > 0) { const u = 1 - an.healT, hi = Math.floor(shown * n * u); for (let i = Math.max(0, hi - 3); i <= hi && i < n; i++) { ctx.globalAlpha = an.healT * (1 - (hi - i) / 4); ctx.fillStyle = CK.mint; ctx.fillRect(x + i * (cw + gap), y, cw, ch); } ctx.globalAlpha = 1; } // a heal scans along it
    if (P.over > 0.5) { ctx.fillStyle = COL.gold; ctx.fillRect(x, y - 4 * s, w * clamp01(P.over / mh), 2 * s); } // overflow: a gold line over the cells
    if (Abilities.surgeT > 0) { ctx.font = this.font(500, txs(11, s)); ctx.fillStyle = COL.gold; ctx.fillText(`surge ×2 weight · ${Math.ceil(Abilities.surgeT)}s`, x, y + ch + 16 * s); }
  },
  // hurt: the screen's edges tear like a bad signal (it was ink spattering in): bands slip sideways, split red and cyan
  cTear(ctx, W, H, s) {
    const an = this.anim, now = Time.real, k = Math.min(1, Settings.get('flashes') + 0.3);
    for (const q of an.splats) {
      const u = (now - q.t) / 0.9; if (u >= 1) continue; const a = (1 - u) * 0.5 * k, bw = q.r * (5 + (q.seed % 3)), bh = Math.max(2, q.r * 0.22), sh = Math.sin(q.seed * 9 + u * 30) * q.r * 0.6 * (1 - u);
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,40,70,${a})`; ctx.fillRect(q.x - bw / 2 + sh, q.y, bw, bh); ctx.fillStyle = `rgba(40,200,255,${a * 0.6})`; ctx.fillRect(q.x - bw / 2 - sh * 0.7, q.y + bh * 0.6, bw * 0.8, bh * 0.5);
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(0,0,0,${a * 0.9})`; ctx.fillRect(q.x - bw / 2 + sh * 1.6, q.y + bh * 1.4, bw * 0.6, Math.max(1, bh * 0.4));
    }
  },
  // the streak: the count, its tier as a tag, what it gives and what's next as comments under it
  cStreak(ctx, cx, cy, s) {
    const st = Combat.streak, tier = Combat.tier, pop = 1 + this.streakPop * 0.35, col = tier > 0 ? tierColor(tier, 78) : CK.ink;
    { const u = (Time.real - this.anim.tierAt) / 0.5; if (u >= 0 && u < 1) { // a tier: selection brackets burst out of it, a scanline across
      ctx.save(); ctx.translate(cx, cy - 8 * s); ctx.globalAlpha = 1 - u; ctx.strokeStyle = tierColor(tier, 70); ctx.lineWidth = (3 - u * 2) * s; const e = Ease.outCubic(u), bw = (40 + e * 150) * s, bh = (26 + e * 70) * s, L = 14 * s;
      ctx.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(sx * bw, sy * (bh - L)); ctx.lineTo(sx * bw, sy * bh); ctx.lineTo(sx * (bw - L), sy * bh); } ctx.stroke();
      ctx.globalAlpha = (1 - u) * 0.6; ctx.fillStyle = tierColor(tier, 70); ctx.fillRect(-bw * 1.4, -1 * s, bw * 2.8, 2 * s); ctx.restore(); } }
    ctx.save(); ctx.translate(cx, cy); ctx.scale(pop, pop); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = this.font(600, 56 * s); ctx.lineJoin = 'round'; ctx.lineWidth = 6 * s; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    if (this.broken && st === 0) { // broken: it splits, red
      const u = this.broken.t, txt = `${this.broken.n}`; ctx.globalAlpha = 1 - u;
      for (const [y0, sg] of [[-80, -1], [0, 1]]) { ctx.save(); ctx.beginPath(); ctx.rect(-200 * s, y0 * s, 400 * s, 80 * s); ctx.clip(); ctx.translate(sg * u * 30 * s, sg * u * 16 * s); ctx.strokeText(txt, 0, 0); ctx.fillStyle = CK.red; ctx.fillText(txt, 0, 0); ctx.restore(); }
      ctx.font = this.font(500, txs(11, s)); ctx.fillStyle = CK.red; ctx.fillText('streak lost', 0, 40 * s);
    } else {
      const txt = `${st}`; ctx.strokeText(txt, 0, 0); ctx.fillStyle = col; ctx.fillText(txt, 0, 0);
      if (this.streakPop > 0.3) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = this.streakPop - 0.3; ctx.fillStyle = '#fff'; ctx.fillText(txt, 0, 0); }
    }
    ctx.restore();
    if (st <= 0) return;
    const next = tierThreshold(tier + 1), prev = tier > 0 ? tierThreshold(tier) : 0, nextName = tier + 1 <= this.seenTiers ? tierName(tier + 1) : '???';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = this.font(500, txs(11, s));
    const lab = tier > 0 ? `parry streak  [${tierName(tier).toLowerCase()}]` : 'parry streak'; ctx.fillStyle = tier > 0 ? tierColor(tier, 75) : CK.dim; ctx.fillText(lab, cx, cy + 36 * s);
    const bw = 150 * s, n = 15, cw = (bw - (n - 1) * 2 * s) / n, f = clamp01((st - prev) / (next - prev)); // the way to the next tier, in cells
    for (let i = 0; i < n; i++) { ctx.fillStyle = i / n < f ? (tier > 0 ? tierColor(tier, 70) : CK.ink) : CK.faint; ctx.fillRect(cx - bw / 2 + i * (cw + 2 * s), cy + 48 * s, cw, 3 * s); }
    const fs = txs(10, s), l1 = tier > 0 ? `// weight +${10 * tier}% · damage +${5 * tier}% · ${Array.from({ length: tier }, (_, i) => perkAt(i + 1).short).filter((x, i) => i < 7 || i === tier - 1).join(' · ').toLowerCase()}${Combat.halo ? ' · halo ready' : ''}` : '// every tier: more weight, more damage, and a perk';
    const l2 = `// next: ${nextName.toLowerCase()} at ${next} — ${perkAt(tier + 1).text.toLowerCase()}`, y1 = cy + 62 * s + fs * 0.6, y2 = y1 + fs * 1.45;
    ctx.font = this.font(400, fs); const w = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 16 * s;
    ctx.fillStyle = CK.plate; ctx.fillRect(cx - w / 2, y1 - fs * 0.95, w, fs * 2.9);
    ctx.fillStyle = tier > 0 ? tierColor(tier, 82) : CK.dim; ctx.fillText(l1, cx, y1); ctx.fillStyle = CK.dim; ctx.fillText(l2, cx, y2);
  },
  // READY: the word flashes in inverse video, then breathes amber
  cReady(ctx, cx, y, s, sweepU) {
    if (!(sweepU >= 0 && sweepU < 1.6)) return; const u = Math.min(1, sweepU / 1.6);
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = this.font(700, (20 + (1 - Math.min(1, sweepU * 5)) * 10) * s); this.spaced(ctx, 4 * s);
    const w = ctx.measureText('READY').width + 22 * s, h = 30 * s, inv = sweepU < 0.5 && Math.floor(sweepU * 14) % 2 === 0;
    ctx.globalAlpha = 1 - u; if (inv) { ctx.fillStyle = COL.gold; ctx.fillRect(cx - w / 2, y - h / 2, w, h); } else { ctx.strokeStyle = COL.gold; ctx.lineWidth = 1.5 * s; ctx.strokeRect(cx - w / 2, y - h / 2, w, h); }
    ctx.fillStyle = inv ? '#000' : COL.gold; ctx.fillText('READY', cx + 2 * s, y + 1 * s); this.spaced(ctx, 0); ctx.restore();
  },
  // the wave banner: a prompt types the command, the word lands, a rule draws itself out behind a block cursor
  cBanner(ctx, b, W, H, s) {
    const a = b.hold ? Math.min(1, b.t * 2) : Math.min(1, b.t * 3, (2.4 - b.t) * 2), y = H * 0.34; ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const cmd = `$ ${(b.over || `wave ${b.n}`).toLowerCase()}`, typed = cmd.slice(0, Math.max(2, Math.floor(b.t * 60)));
    ctx.font = this.font(500, txs(13, s)); ctx.fillStyle = CK.dim; ctx.fillText(typed, W / 2, y - 40 * s);
    const slam = 1 + (1 - Ease.outCubic(Math.min(1, b.t * 8))) * 0.25; ctx.save(); ctx.translate(W / 2 + (1 - Ease.outCubic(Math.min(1, b.t * 2))) * 40 * s, y); ctx.scale(slam, slam);
    ctx.font = this.font(600, 50 * s, DISP); this.spaced(ctx, 7 * s); ctx.fillStyle = CK.ink; ctx.fillText(String(b.text).toUpperCase(), 0, 0); this.spaced(ctx, 0); ctx.restore();
    const tw = Math.min(W * 0.6, 420 * s) * Ease.outCubic(clamp01((b.t - 0.1) / 0.35)), ry = y + 30 * s; ctx.fillStyle = CK.dim; ctx.fillRect(W / 2 - tw / 2, ry, tw, 1.5 * s);
    if (tw > 0 && Math.floor(b.t * 3) % 2 === 0) { ctx.fillStyle = CK.ink; ctx.fillRect(W / 2 + tw / 2 + 2 * s, ry - 6 * s, 7 * s, 13 * s); } // the cursor at the rule's head
    ctx.restore();
  },
  // a caption (the tutorial's): a line printed in a terminal, its sub as a comment
  cPrompt(ctx, c, W, a) {
    const y = 250 * U; ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const main = `› ${c.text}`, n = Math.min(main.length, Math.floor(c.t * 90) + 1), shown = main.slice(0, n);
    ctx.font = this.font(500, 19 * U); const tw = ctx.measureText(main).width; ctx.font = this.font(400, 13 * U); const sw = c.sub ? ctx.measureText('// ' + c.sub.toLowerCase()).width : 0;
    const w = Math.max(tw, sw) + 44 * U, h = c.sub ? 70 * U : 42 * U, x = W / 2 - w / 2;
    ctx.fillStyle = CK.plate; ctx.fillRect(x, y - 21 * U, w, h); ctx.fillStyle = CK.ink; ctx.fillRect(x, y - 21 * U, 2 * U, h);
    ctx.font = this.font(500, 19 * U); ctx.fillStyle = CK.ink; ctx.fillText(shown, x + 22 * U, y);
    if (n < main.length || Math.floor(c.t * 2.4) % 2 === 0) { ctx.fillRect(x + 22 * U + ctx.measureText(shown).width + 3 * U, y - 10 * U, 9 * U, 20 * U); } // the cursor, typing then blinking
    if (c.sub && n >= main.length) { ctx.font = this.font(400, 13 * U); ctx.fillStyle = COL.gold; ctx.fillText('// ' + c.sub.toLowerCase(), x + 22 * U, y + 30 * U); }
    ctx.restore();
  },
  // a word over the fight (GUARDED, PAID, a Counter's name): condensed caps, spaced, on a dark stroke
  cWorldText(ctx, t, s) {
    ctx.font = this.font(600, t.size * s, DISP); this.spaced(ctx, t.size * s * 0.08); ctx.lineJoin = 'round'; ctx.lineWidth = t.size * s * 0.2; ctx.strokeStyle = 'rgba(0,0,0,0.88)';
    const str = String(t.str).toUpperCase(); ctx.strokeText(str, 0, 0); ctx.fillStyle = t.color; ctx.fillText(str, 0, 0); this.spaced(ctx, 0);
  },

  // ── the status line (HUD style 2): everything you track, along the bottom like an editor's (vim's, tmux's), the middle left clear ──
  cStatus(ctx, W, H, s) {
    const P = Player, h = 26 * s, y = H - h, mh = P.maxHp, [mode, mc] = heroMode(P), d = Combat.debt, ready = d >= Tune.get('costRelease'), an = this.anim, now = Time.real;
    ctx.save(); ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(3,3,5,0.78)'; ctx.fillRect(0, y, W, h); ctx.fillStyle = CK.faint; ctx.fillRect(0, y, W, 1);
    let x = 0; const seg = (txt, fg, bg, w0) => { ctx.font = this.font(600, txs(12, s)); const w = w0 || ctx.measureText(txt).width + 22 * s; if (bg) { ctx.fillStyle = bg; ctx.fillRect(x, y, w, h); } ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.fillText(txt, x + 11 * s, y + h / 2 + 1); x += w; ctx.fillStyle = CK.faint; ctx.fillRect(x, y + 5 * s, 1, h - 10 * s); return w; };
    seg(` ${mode} `, mc === CK.dim ? '#000' : '#000', mc === CK.dim ? CK.ink : mc);
    seg((P.def && P.def.name || 'you').toLowerCase(), CK.ink);
    { // resolve, as cells inside the line
      const low = P.hp < 30, n = 20, cw = 5 * s, gap = 2 * s, x0 = x + 11 * s; ctx.font = this.font(400, txs(11, s)); ctx.fillStyle = CK.dim; ctx.textAlign = 'left'; ctx.fillText('resolve', x0, y + h / 2 + 1); const bx = x0 + ctx.measureText('resolve ').width;
      const f0 = clamp01(this.hpShown / mh), tr = clamp01(this.hpTrail / mh), beat = heartbeat() * Math.min(1, Settings.get('flashes'));
      for (let i = 0; i < n; i++) { const a = i / n, f = clamp01((f0 - a) * n), tf = clamp01((tr - a) * n), cx = bx + i * (cw + gap); ctx.fillStyle = CK.faint; ctx.fillRect(cx, y + 8 * s, cw, h - 16 * s); if (tf > f) { ctx.fillStyle = 'rgba(255,74,94,0.6)'; ctx.fillRect(cx, y + 8 * s, cw * tf, h - 16 * s); } if (f > 0) { ctx.fillStyle = low ? mixHex('#b0102a', CK.red, beat) : CK.ink; ctx.fillRect(cx, y + 8 * s, cw * f, h - 16 * s); } }
      if (an.hurtChunk && now - an.hurtChunk[2] < 0.5) { const u = (now - an.hurtChunk[2]) / 0.5; ctx.fillStyle = `rgba(255,255,255,${1 - u})`; const i0 = Math.floor(an.hurtChunk[0] * n), i1 = Math.ceil(an.hurtChunk[1] * n); ctx.fillRect(bx + i0 * (cw + gap), y + 8 * s - u * 6 * s, (i1 - i0) * (cw + gap), h - 16 * s); }
      ctx.font = this.font(600, txs(12, s)); ctx.fillStyle = low ? CK.red : CK.ink; const vx = bx + n * (cw + gap) + 6 * s; ctx.fillText(`${Math.max(0, Math.ceil(P.hp))}`, vx, y + h / 2 + 1);
      x = vx + ctx.measureText('000').width + 12 * s; ctx.fillStyle = CK.faint; ctx.fillRect(x, y + 5 * s, 1, h - 10 * s);
    }
    { // Weight: the count, its marks in miniature, the next Counter and how far
      const forms = ['release', 'kagura', 'thunder', 'star'], SHORT = { release: 'release', kagura: 'flame dance', thunder: 'thunderclap', star: 'the star' }; let cur = -1; forms.forEach((f, i) => { if (d >= COUNTER_FORMS[f].debt) cur = i; });
      const nx = forms[cur + 1], key = Input.label('release'), x0 = x + 11 * s; ctx.font = this.font(400, txs(11, s)); ctx.fillStyle = CK.dim; ctx.textAlign = 'left'; ctx.fillText('weight', x0, y + h / 2 + 1);
      let tx = x0 + ctx.measureText('weight ').width; ctx.font = this.font(600, txs(12, s)); ctx.fillStyle = ready ? COL.gold : CK.ink; ctx.fillText(`${d}`, tx, y + h / 2 + 1); tx += ctx.measureText(`${d} `).width + 2 * s;
      const shownMarks = Math.min(d, 24); for (let i = 0; i < shownMarks; i++) { const age = now - (an.births[i] ?? -9), k = age < 0 ? 0 : age < 0.18 ? Ease.outBack(age / 0.18) : 1; if (k <= 0) continue; ctx.save(); ctx.translate(tx + i * 4 * s, y + h / 2); ctx.rotate(0.35); ctx.scale(1, k); ctx.fillStyle = age < 0.08 ? '#fff' : ready ? COL.gold : 'rgba(255,207,90,0.55)'; ctx.fillRect(-0.8 * s, -5 * s, 1.6 * s, 10 * s); ctx.restore(); }
      tx += shownMarks * 4 * s + 10 * s; ctx.font = this.font(400, txs(11, s));
      const msg = cur >= 0 ? `${SHORT[forms[cur]]} ready · hold [${key}]${nx ? ` · ${SHORT[nx]} in ${COUNTER_FORMS[nx].debt - d}` : ''}` : `release in ${Tune.get('costRelease') - d}`;
      ctx.fillStyle = cur >= 0 ? COUNTER_FORMS[forms[cur]].color : CK.dim; ctx.fillText(msg, tx, y + h / 2 + 1); x = tx + ctx.measureText(msg).width + 12 * s;
      const sweepU = (now - an.readyAt) / 0.35; if (sweepU >= 0 && sweepU < 1) { ctx.globalAlpha = 1 - sweepU; ctx.fillStyle = COL.gold; ctx.fillRect(x0 - 11 * s, y, x - x0 + 11 * s, h); ctx.globalAlpha = 1; }
    }
    { // the right end: the streak, then where you are
      const st = Combat.streak, tier = Combat.tier; ctx.textAlign = 'right'; let rx = W - 14 * s;
      const story = Game.mode === 'story', pg = Game.mode === 'playground', where = Game.mode === 'campaign' ? Campaign.def.name : pg ? `playground/${PLAYGROUND.stations[Game.pgStation].name}` : story ? (Level.fight ? NIGHT_ONE.rooms[Level.fight.i].name : NIGHT_ONE.title) : `wave ${Game.wave}`, left = Game.mode === 'arcade' ? Game.remaining() : 0;
      if (left > 0) { ctx.font = this.font(400, txs(11, s)); ctx.fillStyle = CK.dim; ctx.fillText(`${left} remain`, rx, y + h / 2 + 1); rx -= ctx.measureText(`${left} remain`).width + 10 * s; ctx.fillStyle = CK.faint; ctx.fillRect(rx + 4 * s, y + 5 * s, 1, h - 10 * s); rx -= 6 * s; }
      ctx.font = this.font(400, txs(11, s)); ctx.fillStyle = CK.dim; ctx.fillText(String(where).toLowerCase(), rx, y + h / 2 + 1); rx -= ctx.measureText(String(where)).width + 14 * s;
      ctx.fillStyle = CK.faint; ctx.fillRect(rx + 6 * s, y + 5 * s, 1, h - 10 * s);
      ctx.font = this.font(600, txs(12, s)); const pop = this.streakPop; ctx.fillStyle = this.broken && st === 0 ? CK.red : tier > 0 ? tierColor(tier, 78) : CK.ink; const sv = this.broken && st === 0 ? `${this.broken.n} lost` : `${st}`; ctx.fillText(sv, rx, y + h / 2 + 1 - pop * 3 * s);
      rx -= ctx.measureText(sv).width + 6 * s; ctx.font = this.font(400, txs(11, s)); ctx.fillStyle = CK.dim; ctx.fillText(tier > 0 ? `streak [${tierName(tier).toLowerCase()}]` : 'streak', rx, y + h / 2 + 1);
    }
    ctx.restore();
  },
}));
