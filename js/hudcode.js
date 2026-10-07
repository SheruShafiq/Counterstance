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

  // ── motion (2026-10-07, the user: the new HUD "needs alot more motion, fluidity and clarity. it's not very obvious what is what") ──
  // every value glides to where it's going, numbers roll and scramble as they change and flash which way they went, each panel slides in
  // when it starts to matter and away when it stops, and a parry's Weight flies from you into its meter. One clock for all of it
  cv: {}, flyers: [],
  step() { const now = Time.real; if (now !== this.cvNow) { this.cvDt = Math.min(0.1, Math.max(0, now - (this.cvNow ?? now))); this.cvNow = now; } return this.cvDt || 0; }, // once a frame, however many widgets ask
  tw(k, target, dt, rate = 10) { const c = this.cv; if (c[k] === undefined || !Number.isFinite(c[k])) c[k] = target; c[k] += (target - c[k]) * (1 - Math.exp(-rate * dt)); if (Math.abs(target - c[k]) < 1e-4) c[k] = target; return c[k]; },
  vis(k, on, dt, rate = 7) { return this.tw('v_' + k, on ? 1 : 0, dt, rate); },
  // a rolling number: it counts toward the value (no scramble: scrambled digits read as wrong numbers) and remembers when and which way it moved
  num(k, v, dt, rate = 14) { const c = this.cv, p = c['n_' + k]; if (p !== undefined && v !== p) { c['dir_' + k] = v > p ? 1 : -1; c['at_' + k] = Time.real; } c['n_' + k] = v;
    const r = this.tw('r_' + k, v, dt, rate), shown = Math.round(r), age = Time.real - (c['at_' + k] ?? -9); let str = `${shown}`;
    return { str, dir: c['dir_' + k] || 0, k: Math.max(0, 1 - age / 0.45) }; },
  label(ctx, t, x, y, s, col = 'rgba(242,241,236,0.72)', align = 'left') { ctx.font = this.font(600, txs(11, s) * 1.05, DISP); this.spaced(ctx, 1.6 * s); ctx.textAlign = align; ctx.fillStyle = col; ctx.fillText(t, x, y); this.spaced(ctx, 0); },
  chip(ctx, t, x, y, s, bg, fg = '#000', align = 'left', px = 10) { ctx.font = this.font(700, txs(px, s)); const w = ctx.measureText(t).width + 10 * s, h = (px + 6) * s, x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x; ctx.fillStyle = bg; ctx.fillRect(x0, y - h / 2, w, h); ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, x0 + 5 * s, y + 0.5 * s); return w; },

  // ── resolve: RESOLVE, the number rolling, 25 cells gliding (the lost ones flash white and fall out; a heal scans; low, they pulse red) ──
  cResolve(ctx, x, y, w, s) {
    const P = Player, an = this.anim, now = Time.real, dt = this.step(), mh = P.maxHp, n = 25, gap = 2 * s, cw = (w - gap * (n - 1)) / n, ch = 9 * s, ty = y - 8 * s; // the label, the number, then the cells
    const shown = clamp01(this.hpShown / mh), trail = clamp01(this.hpTrail / mh), low = P.hp < 30, beat = heartbeat() * Math.min(1, Settings.get('flashes'));
    const intro = this.vis('res', Game.state === 'play', dt, 5), sx = (1 - Ease.outCubic(intro)) * -40 * s; ctx.save(); ctx.globalAlpha = intro; ctx.translate(sx, 0); // slides in as the fight starts
    ctx.textBaseline = 'alphabetic'; this.label(ctx, 'RESOLVE', x, ty - 28 * s, s, low ? mixHex(CK.red, '#ffffff', beat * 0.3) : undefined);
    const hv = this.num('hp', Math.max(0, Math.ceil(P.hp)), dt, 12), hit = hv.dir < 0 ? hv.k : 0, heal = hv.dir > 0 ? hv.k : 0;
    ctx.save(); ctx.translate(x, ty); ctx.scale(1 + hit * 0.25, 1 + hit * 0.25); ctx.font = this.font(600, 26 * s); ctx.textAlign = 'left';
    ctx.fillStyle = hit > 0.05 ? mixHex(CK.ink, CK.red, Math.min(1, hit * 1.6)) : heal > 0.05 ? mixHex(CK.ink, CK.mint, heal) : low ? mixHex('#ff8090', CK.red, beat) : CK.ink;
    ctx.fillText(hv.str, (Math.random() - 0.5) * hit * 6 * s, 0); const vw = ctx.measureText(hv.str).width; ctx.restore();
    ctx.font = this.font(400, txs(11, s)); ctx.fillStyle = CK.dim; ctx.textAlign = 'left'; ctx.fillText(`/ ${mh}`, x + vw + 8 * s, ty - 1 * s);
    { // the state, only when it means something (the old tag said NORMAL most of the time and read as noise): slides in, typed
      const [mode, mc] = heroMode(P), on = !['NORMAL', 'MOVE', 'ATTACK', 'AIR'].includes(mode); if (on) this.cv.modeTxt = mode, this.cv.modeCol = mc;
      const mv = this.vis('mode', on, dt, 12); if (mv > 0.02 && this.cv.modeTxt) { ctx.globalAlpha = intro * mv; const t = this.cv.modeTxt.slice(0, Math.ceil(this.cv.modeTxt.length * Math.min(1, mv * 1.4))); this.chip(ctx, t, x + w + (1 - mv) * 20 * s, ty - 8 * s, s, this.cv.modeCol, '#000', 'right'); ctx.globalAlpha = intro; }
    }
    const fShown = this.tw('hpf', shown, dt, 9); // the cells glide to the value, a wave along the row
    for (let i = 0; i < n; i++) {
      const a = i / n, cx = x + i * (cw + gap), f = clamp01((fShown - a) * n), tf = clamp01((trail - a) * n), edge = Math.abs(fShown * n - i - 0.5) < 1.2;
      ctx.fillStyle = CK.faint; ctx.fillRect(cx, y, cw, ch);
      if (tf > f) { ctx.fillStyle = 'rgba(255,74,94,0.55)'; ctx.fillRect(cx, y, cw * tf, ch); } // what was just lost, draining
      if (f > 0) { ctx.fillStyle = low ? mixHex('#b0102a', CK.red, beat) : CK.ink; const lift = edge && hv.k > 0 ? hv.k * 3 * s : 0; ctx.fillRect(cx, y - lift, cw * f, ch + lift); }
    }
    if (an.hurtChunk && now - an.hurtChunk[2] < 0.55) { // the cells that were lost: white for a beat, then they drop out of the row
      const [a0, a1, t0] = an.hurtChunk, u = (now - t0) / 0.55, i0 = Math.floor(a0 * n), i1 = Math.min(n, Math.ceil(a1 * n));
      for (let i = i0; i < i1; i++) { const k = (i - i0 + 1) * 0.37, dy = Math.max(0, u - 0.12) * (22 + 12 * Math.sin(k * 7)) * s, dx = Math.sin(k * 13) * u * 8 * s;
        ctx.save(); ctx.globalAlpha = (1 - u) * intro; ctx.translate(x + i * (cw + gap) + cw / 2 + dx, y + ch / 2 + dy); ctx.rotate(Math.sin(k * 5) * u * 1.2); ctx.fillStyle = u < 0.12 ? '#ffffff' : CK.red; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); ctx.restore(); }
    }
    if (an.healT > 0) { const u = 1 - an.healT, hi = Math.floor(shown * n * u); for (let i = Math.max(0, hi - 3); i <= hi && i < n; i++) { ctx.globalAlpha = an.healT * (1 - (hi - i) / 4) * intro; ctx.fillStyle = CK.mint; ctx.fillRect(x + i * (cw + gap), y, cw, ch); } ctx.globalAlpha = intro; } // a heal scans along it
    if (P.over > 0.5) { ctx.fillStyle = COL.gold; ctx.fillRect(x, y - 4 * s, w * clamp01(P.over / mh), 2 * s); } // overflow: a gold line over the cells
    if (Abilities.surgeT > 0) { ctx.font = this.font(500, txs(11, s)); ctx.fillStyle = COL.gold; ctx.textAlign = 'left'; ctx.fillText(`SURGE ×2 WEIGHT · ${Math.ceil(Abilities.surgeT)}s`, x, y + ch + 18 * s); }
    ctx.restore();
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
  // ── the wave, top right: WAVE and its number; how many are left, ticking down with a flash as each falls ──
  cWave(ctx, W, s) {
    const dt = this.step(), story = Game.mode === 'story', pg = Game.mode === 'playground', camp = Game.mode === 'campaign', f = story && Level.fight;
    const left = camp ? Campaign.queue.length + Enemies.list.filter((e) => e.alive).length : story || pg ? (f ? f.queue.length + Enemies.list.length : 0) : Game.remaining();
    const x = W - 34 * s, intro = this.vis('wave', Game.state === 'play', dt, 5); ctx.save(); ctx.globalAlpha = intro; ctx.translate((1 - Ease.outCubic(intro)) * 40 * s, 0); ctx.textBaseline = 'alphabetic';
    if (camp || pg || story) { this.label(ctx, camp ? 'CHAPTER' : pg ? 'PLAYGROUND' : 'NIGHT ONE', x, 30 * s, s, undefined, 'right'); ctx.font = this.font(600, txs(15, s), DISP); this.spaced(ctx, 1 * s); ctx.fillStyle = CK.ink; ctx.textAlign = 'right';
      ctx.fillText(String(camp ? Campaign.def.name : pg ? PLAYGROUND.stations[Game.pgStation].name : f ? NIGHT_ONE.rooms[f.i].name : NIGHT_ONE.title).toUpperCase(), x, 50 * s); this.spaced(ctx, 0); }
    else { const wv = this.num('wave', Game.wave, dt, 20); this.label(ctx, 'WAVE', x - 40 * s, 30 * s, s, undefined, 'right'); ctx.save(); ctx.translate(x, 34 * s); ctx.scale(1 + wv.k * 0.4, 1 + wv.k * 0.4); ctx.font = this.font(600, 26 * s); ctx.fillStyle = CK.ink; ctx.textAlign = 'right'; ctx.fillText(wv.str.padStart(2, '0'), 0, 0); ctx.restore(); }
    if (left > 0) { const lv = this.num('left', left, dt, 20); ctx.font = this.font(500, txs(12, s)); ctx.textAlign = 'right'; ctx.fillStyle = lv.dir < 0 && lv.k > 0 ? mixHex(CK.dim, '#ffffff', lv.k) : CK.dim; ctx.fillText(`${lv.str} LEFT`, x + lv.k * -4 * s, 66 * s); }
    const trying = Variant.active(); ctx.font = this.font(400, txs(10, s)); ctx.fillStyle = 'rgba(255,207,90,0.75)'; if (trying.length) ctx.fillText(`TRYING · ${trying.join(' · ')}`.toLowerCase(), x, 164 * s);
    ctx.fillStyle = CK.dim; if (Sound.muted) ctx.fillText('sound off', x, trying.length ? 178 * s : 164 * s);
    ctx.restore();
  },
  // the streak: the count, its tier as a chip, the way to the next tier in cells; what the tier gives only for a few seconds after it lands
  cStreak(ctx, cx, cy, s) {
    const dt = this.step(), st = Combat.streak, tier = Combat.tier, col = tier > 0 ? tierColor(tier, 78) : CK.ink, now = Time.real;
    const v = this.vis('streak', st > 0 || !!this.broken, dt, 8); if (v < 0.01) return; const drop = (1 - Ease.outBack(Math.min(1, v))) * -26 * s;
    ctx.save(); ctx.globalAlpha = Math.min(1, v); ctx.translate(0, drop);
    { const u = (now - this.anim.tierAt) / 0.5; if (u >= 0 && u < 1) { // a tier: selection brackets burst out of it, a scanline across
      ctx.save(); ctx.translate(cx, cy - 8 * s); ctx.globalAlpha = 1 - u; ctx.strokeStyle = tierColor(tier, 70); ctx.lineWidth = (3 - u * 2) * s; const e = Ease.outCubic(u), bw = (40 + e * 150) * s, bh = (26 + e * 70) * s, L = 14 * s;
      ctx.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(sx * bw, sy * (bh - L)); ctx.lineTo(sx * bw, sy * bh); ctx.lineTo(sx * (bw - L), sy * bh); } ctx.stroke();
      ctx.globalAlpha = (1 - u) * 0.6; ctx.fillStyle = tierColor(tier, 70); ctx.fillRect(-bw * 1.4, -1 * s, bw * 2.8, 2 * s); ctx.restore(); } }
    ctx.textBaseline = 'alphabetic'; this.label(ctx, 'PARRY STREAK', cx, cy - 34 * s, s, undefined, 'center');
    const pop = 1 + this.streakPop * 0.45; ctx.save(); ctx.translate(cx, cy); ctx.scale(pop, pop); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = this.font(600, 50 * s); ctx.lineJoin = 'round'; ctx.lineWidth = 6 * s; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    if (this.broken && st === 0) { // broken: it splits, red
      const u = this.broken.t, txt = `${this.broken.n}`; ctx.globalAlpha = Math.min(1, v) * (1 - u);
      for (const [y0, sg] of [[-80, -1], [0, 1]]) { ctx.save(); ctx.beginPath(); ctx.rect(-200 * s, y0 * s, 400 * s, 80 * s); ctx.clip(); ctx.translate(sg * u * 30 * s, sg * u * 16 * s); ctx.strokeText(txt, 0, 0); ctx.fillStyle = CK.red; ctx.fillText(txt, 0, 0); ctx.restore(); }
      ctx.restore(); ctx.textBaseline = 'alphabetic'; this.label(ctx, 'LOST', cx, cy + 40 * s, s, CK.red, 'center'); ctx.restore(); return;
    }
    const txt = `${st}`; ctx.strokeText(txt, 0, 0); ctx.fillStyle = col; ctx.fillText(txt, 0, 0);
    if (this.streakPop > 0.2) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (this.streakPop - 0.2) * Math.min(1, v); ctx.fillStyle = '#fff'; ctx.fillText(txt, 0, 0); }
    ctx.restore();
    const next = tierThreshold(tier + 1), prev = tier > 0 ? tierThreshold(tier) : 0, nextName = tier + 1 <= this.seenTiers ? tierName(tier + 1) : '???';
    if (tier > 0) this.chip(ctx, tierName(tier).toUpperCase(), cx, cy + 36 * s, s, tierColor(tier, 70), '#000', 'center');
    const bw = 150 * s, n = 15, cw = (bw - (n - 1) * 2 * s) / n, f = this.tw('stf', clamp01((st - prev) / (next - prev)), dt, 10); // the way to the next tier, in cells
    for (let i = 0; i < n; i++) { ctx.fillStyle = i / n < f ? (tier > 0 ? tierColor(tier, 70) : CK.ink) : CK.faint; ctx.fillRect(cx - bw / 2 + i * (cw + 2 * s), cy + 50 * s, cw, 3 * s); }
    ctx.font = this.font(400, txs(10, s)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = CK.dim; ctx.fillText(`${next - st} to ${nextName.toLowerCase()}`, cx, cy + 62 * s);
    const pk = this.vis('perk', now - this.anim.tierAt < 4 || now - (this.anim.streakAt || -9) < 3, dt, 6); // less is more: the perks show as a tier lands, then go
    if (pk > 0.02) { const fs = txs(10, s), l1 = tier > 0 ? `// weight +${10 * tier}% · damage +${5 * tier}% · ${perkAt(tier).short.toLowerCase()}${Combat.halo ? ' · halo ready' : ''}` : '// every tier: more weight, more damage, a perk';
      const l2 = `// next: ${perkAt(tier + 1).text.toLowerCase()}`, y1 = cy + 80 * s + (1 - pk) * 8 * s; ctx.globalAlpha = pk * Math.min(1, v); ctx.font = this.font(400, fs); const w = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 16 * s;
      ctx.fillStyle = CK.plate; ctx.fillRect(cx - w / 2, y1 - fs * 0.95, w, fs * 2.9); ctx.fillStyle = tier > 0 ? tierColor(tier, 82) : CK.dim; ctx.fillText(l1, cx, y1); ctx.fillStyle = CK.dim; ctx.fillText(l2, cx, y1 + fs * 1.45); }
    ctx.restore();
  },
  // ── Weight, bottom middle: WEIGHT and its number; a meter to the next Counter with each one's mark on it; READY as a key to press. Every
  // parry's Weight flies from you into it; the marks still slash in under it and fly off when spent ──
  cWeight(ctx, cx, H, s, proj, pg) {
    const dt = this.step(), d = Combat.debt, an = this.anim, now = Time.real, v = this.vis('w', d > 0, dt, 7), c = this.cv;
    if (d > (c.dPrev ?? d) && Game.state === 'play') { const p = proj(Player.x, Player.y + 1.4, Player.z); if (p) for (let i = 0; i < Math.min(6, d - c.dPrev); i++) this.flyers.push({ x: p[0], y: p[1], t: now + i * 0.04, a: crand(-1, 1) }); }
    c.dPrev = d; if (this.flyers.length > 24) this.flyers.splice(0, this.flyers.length - 24);
    const by = H - 40 * s, per = 30, rows = Math.max(1, Math.ceil(d / per)), forms = ['release', 'kagura', 'thunder', 'star'], NAME = { release: 'RELEASE', kagura: 'FLAME DANCE', thunder: 'THUNDERCLAP', star: 'THE STAR' };
    let cur = -1; forms.forEach((f, i) => { if (d >= COUNTER_FORMS[f].debt) cur = i; }); const nx = forms[cur + 1], top = COUNTER_FORMS.star.debt;
    const lw = Math.min(320 * s, ctx.canvas.width * 0.5), x0 = cx - lw / 2, ly = by - rows * 12 * s - 14 * s, hy = ly - 18 * s, tx = x0, valX = x0 + 64 * s;
    if (v > 0.01) {
      ctx.save(); ctx.globalAlpha = Math.min(1, v); ctx.translate(0, (1 - Ease.outCubic(Math.min(1, v))) * 28 * s);
      for (let i = 0; i < d; i++) { // the marks, as before: each slashes in
        const row = Math.floor(i / per), col = i % per, inRow = row === rows - 1 ? d - row * per : per, x = cx + (col - (inRow - 1) / 2) * 9 * s, y = by - row * 12 * s;
        const age = now - (an.births[i] ?? -9), k = age < 0 ? 0 : age < 0.18 ? Ease.outBack(age / 0.18) : 1; if (k <= 0) continue;
        ctx.fillStyle = age < 0.08 ? '#ffffff' : cur >= 0 ? COL.gold : 'rgba(255,207,90,0.5)'; ctx.save(); ctx.translate(x, y - (1 - k) * 8 * s); ctx.rotate(0.35 + (1 - k) * 0.8); ctx.scale(1, k); ctx.fillRect(-1.5 * s, -6 * s, 3 * s, 12 * s); ctx.restore();
      }
      const f = this.tw('wf', clamp01(d / top), dt, 8), fc = cur >= 0 ? COUNTER_FORMS[forms[cur]].color : 'rgba(255,207,90,0.6)'; // the meter glides; each Counter's mark on it
      ctx.fillStyle = CK.faint; ctx.fillRect(x0, ly, lw, 3 * s); ctx.fillStyle = fc; ctx.fillRect(x0, ly, lw * f, 3 * s);
      ctx.fillStyle = '#fff'; ctx.globalAlpha = Math.min(1, v) * (0.5 + 0.5 * Math.sin(now * 6)); ctx.fillRect(x0 + lw * f - 1 * s, ly - 2 * s, 2 * s, 7 * s); ctx.globalAlpha = Math.min(1, v);
      forms.forEach((fm, i) => { const x = x0 + lw * COUNTER_FORMS[fm].debt / top, on = i <= cur; ctx.fillStyle = on ? COUNTER_FORMS[fm].color : 'rgba(242,241,236,0.35)'; ctx.fillRect(x - 1 * s, ly - (on ? 4 : 2) * s, 2 * s, (on ? 11 : 7) * s); });
      ctx.textBaseline = 'alphabetic'; this.label(ctx, 'WEIGHT', tx, hy, s);
      const wv = this.num('w', d, dt, 16), pulse = Math.max(c.wPulse || 0, wv.dir > 0 ? wv.k * 0.6 : 0); c.wPulse = Math.max(0, (c.wPulse || 0) - dt * 4);
      ctx.save(); ctx.translate(valX, hy + 1 * s); ctx.scale(1 + pulse * 0.3, 1 + pulse * 0.3); ctx.font = this.font(600, 22 * s); ctx.textAlign = 'left'; ctx.fillStyle = pulse > 0.05 ? mixHex(COL.gold, '#ffffff', pulse) : cur >= 0 ? COL.gold : CK.ink; ctx.fillText(wv.str, 0, 0); ctx.restore();
      c.wValX = valX + 10 * s; c.wValY = hy - 8 * s;
      const key = Input.label('release'), rx = x0 + lw;
      if (cur >= 0 && !pg) { const br = 0.75 + 0.25 * Math.sin(now * 5); ctx.globalAlpha = Math.min(1, v) * br; this.chip(ctx, `HOLD ${key} · ${NAME[forms[cur]]}`, rx, hy - 6 * s, s, COUNTER_FORMS[forms[cur]].color, '#000', 'right', 11); ctx.globalAlpha = Math.min(1, v); }
      if (nx) { ctx.font = this.font(400, txs(10, s)); ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = CK.dim; ctx.fillText(`${COUNTER_FORMS[nx].debt - d} more to ${NAME[nx].toLowerCase()}`, rx, ly + 18 * s); }
      ctx.restore();
    }
    this.cReady(ctx, cx, hy - 40 * s, s, (now - an.readyAt) / 0.35);
    for (let i = this.flyers.length - 1; i >= 0; i--) { // the Weight a parry earned, flying from you into the meter: a curve, a short trail, a pulse where it lands
      const q = this.flyers[i], u = (now - q.t) / 0.42; if (u < 0) continue; if (u >= 1) { c.wPulse = 1; this.flyers.splice(i, 1); continue; }
      const ex = c.wValX ?? cx, ey = c.wValY ?? H - 80 * s, mx = (q.x + ex) / 2 + q.a * 120 * s, my = Math.min(q.y, ey) - 90 * s;
      for (let k = 0; k < 5; k++) { const e = Ease.inOutCubic ? Ease.inOutCubic(Math.max(0, u - k * 0.03)) : Math.max(0, u - k * 0.03), o = 1 - e; const px = o * o * q.x + 2 * o * e * mx + e * e * ex, py = o * o * q.y + 2 * o * e * my + e * e * ey;
        ctx.globalAlpha = (1 - k / 5) * (0.4 + 0.6 * u); ctx.fillStyle = k ? COL.gold : '#fff'; const r = (3.2 - k * 0.5) * s; ctx.fillRect(px - r / 2, py - r / 2, r, r); }
      ctx.globalAlpha = 1;
    }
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
    if (tw > 0 && b.t < 0.45) { ctx.fillStyle = CK.ink; ctx.fillRect(W / 2 + tw / 2 + 2 * s, ry - 6 * s, 7 * s, 13 * s); } // the cursor at the rule's head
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
    if (n < main.length) { ctx.fillRect(x + 22 * U + ctx.measureText(shown).width + 3 * U, y - 10 * U, 9 * U, 20 * U); } // the cursor while it types, then gone (one cursor a screen: "less is more")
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
// ── damage numbers: callouts (2026-10-07, the user: "the damage numbers on hitting enemies could be cooler"; of strike, callout, data and
// classic: "I like the way Callouts look the most, just wish the text had some more fx"). A leader shoots out from the hit with a spark at
// its head, a box opens along it with a scanline, the number decodes in split red and cyan and glowing in its colour; a flurry on the same
// enemy (enemies.js adds them up) pulses the box, flashes the number and pops a ×N; a Counter's box is gold-framed with brackets and a CTR
// chip; it leaves by folding the box back into the line and the line back into the hit ──
Object.defineProperties(HUD, Object.getOwnPropertyDescriptors({
  drawNumberCallout(ctx, t, p, s) {
    const now = Time.real, age = now - (t.born ?? (t.born = now)), sz = t.size * s * Settings.get('dmgSize') * 0.54, side = (t.seed % 2 < 1 ? 1 : -1), big = t.code === 'CTR' || t.code === 'FIN';
    if ((t.hits || 1) !== (t.seenHits || 1)) { t.seenHits = t.hits; t.bumpAt = now; } const bump = Math.max(0, 1 - (now - (t.bumpAt ?? -9)) / 0.25);
    const outU = t.life < 0.24 ? 1 - t.life / 0.24 : 0, lead = Math.min(1, age / 0.08) * (1 - Ease.inOutCubic(Math.max(0, (outU - 0.5) * 2)));
    const ex = p[0] + side * (30 * s + sz * 0.7) * lead, ey = p[1] - (36 * s + sz * 0.9) * lead - t.rise * 0.25;
    ctx.save(); ctx.lineCap = 'square'; const A = big ? 0.9 : 0.72; ctx.globalAlpha = A; // lighter than it was (2026-10-07: "a bit too opaque and prominent")
    ctx.strokeStyle = t.color; ctx.globalAlpha = A * 0.7; ctx.lineWidth = Math.max(1, 1 * s); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(ex, ey); ctx.lineTo(ex + side * 10 * s * lead, ey); ctx.stroke();
    ctx.globalAlpha = A; ctx.fillStyle = t.color; ctx.fillRect(p[0] - 1.5 * s, p[1] - 1.5 * s, 3 * s, 3 * s);
    if (age < 0.12) { ctx.fillStyle = '#fff'; ctx.shadowColor = t.color; ctx.shadowBlur = 10 * s; ctx.fillRect(ex - 2.5 * s, ey - 2.5 * s, 5 * s, 5 * s); ctx.shadowBlur = 0; } // the spark at the leader's head
    const open = Math.max(0, Math.min(1, (age - 0.07) / 0.08)) * (1 - Ease.inOutCubic(Math.min(1, outU * 2)));
    if (open > 0) {
      const code = [t.code, t.tag].filter(Boolean).join(' '); ctx.font = this.font(800, sz); const w1 = ctx.measureText(t.str).width; ctx.font = this.font(700, Math.max(9, sz * 0.4)); const wc = code ? ctx.measureText(code).width + 10 * s : 0, wh = t.hits > 1 ? ctx.measureText(`×${t.hits}`).width + 8 * s : 0;
      const bw = w1 + wc + wh + 16 * s, bh = sz * 1.3, bx = side > 0 ? ex + 10 * s : ex - 10 * s - bw * open, by = ey - bh / 2, k = 1 + bump * 0.18;
      ctx.translate(ex + side * 10 * s, ey); ctx.scale(k, k); ctx.translate(-(ex + side * 10 * s), -ey);
      ctx.fillStyle = 'rgba(3,3,6,0.42)'; ctx.fillRect(bx, by, bw * open, bh);
      ctx.strokeStyle = big ? COL.gold : t.color; ctx.lineWidth = Math.max(1, (big ? 1.4 : 0.9) * s); ctx.globalAlpha = A * 0.75; ctx.strokeRect(bx, by, bw * open, bh); ctx.globalAlpha = A;
      if (big) { const L = 6 * s, o = 3 * s; ctx.beginPath(); for (const [x, y, dx, dy] of [[bx - o, by - o, 1, 1], [bx + bw * open + o, by - o, -1, 1], [bx - o, by + bh + o, 1, -1], [bx + bw * open + o, by + bh + o, -1, -1]]) { ctx.moveTo(x + dx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * L); } ctx.stroke(); }
      if (open < 1 || age < 0.3) { const u = Math.min(1, (age - 0.07) / 0.23); ctx.globalAlpha = A * 0.5 * (1 - u); ctx.fillStyle = '#fff'; ctx.fillRect(bx, by + bh * u, bw * open, Math.max(1, 1.5 * s)); ctx.globalAlpha = A; } // a scanline down the box as it opens
      if (open >= 1) {
        const rev = age - 0.15, flash = Math.max(bump, rev < 0.08 ? 1 - rev / 0.08 : 0); let str = t.str;
        if (rev < 0.1) { const G = '0123456789#%&'; str = [...t.str].map((ch, i) => /\d/.test(ch) && rev < 0.03 + i * 0.025 ? G[Math.floor((t.seed * 7 + i * 13 + rev * 200) % G.length)] : ch).join(''); } // it decodes in, once
        const tx = bx + 8 * s, ty = by + bh / 2 + 1; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = this.font(800, sz);
        if (flash > 0.05) { const sp = flash * sz * 0.1 + 0.5; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,40,70,${0.7 * flash})`; ctx.fillText(str, tx - sp, ty); ctx.fillStyle = `rgba(40,220,255,${0.6 * flash})`; ctx.fillText(str, tx + sp, ty); ctx.globalCompositeOperation = 'source-over'; }
        ctx.shadowColor = t.color; ctx.shadowBlur = (3 + 9 * flash) * s; ctx.fillStyle = flash > 0.5 ? '#ffffff' : t.color; ctx.fillText(str, tx, ty); ctx.shadowBlur = 0;
        let cx = tx + w1 + 10 * s; ctx.font = this.font(700, Math.max(9, sz * 0.4));
        if (code) { if (big) { const cw = ctx.measureText(code).width + 6 * s; ctx.fillStyle = COL.gold; ctx.fillRect(cx - 3 * s, ty - sz * 0.3, cw, sz * 0.6); ctx.fillStyle = '#000'; } else ctx.fillStyle = t.tag ? COL.gold : 'rgba(242,241,236,0.7)'; ctx.fillText(code, cx, ty + 0.5 * s); cx += ctx.measureText(code).width + 10 * s; }
        if (t.hits > 1) { ctx.save(); ctx.translate(cx, ty); ctx.scale(1 + bump * 0.5, 1 + bump * 0.5); ctx.fillStyle = '#fff'; ctx.fillText(`×${t.hits}`, 0, 0.5 * s); ctx.restore(); }
      }
    }
    ctx.restore();
  },
}));
