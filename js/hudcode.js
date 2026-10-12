'use strict';
// ─── Counterstance · the HUD's code language: what the implant HUD shares (CS-202, 2026-10-07) ─────────────────────────────────────────────
// The user: "Yeah revamp all the HUD, battle too, and retain if not upgrade the hud animations and visuals"; the language, from the title
// and the menus: "everything should be represented in a coding/software developent like theme with small hints and refrences for any actual
// developers, but be still legible enough for anyone to play the game". The implant (hudimplant.js, hudlife.js; picked 2026-10-08, FB-461)
// is the only HUD since 2026-10-12; the readouts, the status line and the samurai prototype's classic HUD it grew from are gone. What's
// left here is what it still draws with: the fonts, the motion clock (tw, vis, num), the edges tearing like a bad signal when you're hurt,
// READY in inverse video, and the damage callouts.
const MONO = '"JetBrains Mono", "SFMono-Regular", Consolas, monospace';
const CK = { ink: '#f2f1ec', dim: 'rgba(242,241,236,0.55)', red: '#ff4a5e' };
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
Object.defineProperties(HUD, Object.getOwnPropertyDescriptors({
  lc(t) { return String(t).toLowerCase(); },
  // the abilities' marks as a programmer would write them (the old ✚ ✦ ◈ ➶ ⇡ ✺ read as kanji: 2026-10-07, "alot of moves with some kinda
  // kanji or katakana in them, revamp those to match the theme too")
  GLYPH: { heal: '+', revive: '<3', shield: '[ ]', lance: '->', launch: '^', surge: 'x2' },
  glyph(ab) { return this.GLYPH[ab.id] || ab.glyph; },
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

  // hurt: the screen's edges tear like a bad signal (it was ink spattering in): bands slip sideways, split red and cyan
  cTear(ctx, W, H, s) {
    const an = this.anim, now = Time.real, k = Math.min(1, Settings.get('flashes') + 0.3);
    for (const q of an.splats) {
      const u = (now - q.t) / 0.9; if (u >= 1) continue; const a = (1 - u) * 0.5 * k, bw = q.r * (5 + (q.seed % 3)), bh = Math.max(2, q.r * 0.22), sh = Math.sin(q.seed * 9 + u * 30) * q.r * 0.6 * (1 - u);
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,40,70,${a})`; ctx.fillRect(q.x - bw / 2 + sh, q.y, bw, bh); ctx.fillStyle = `rgba(40,200,255,${a * 0.6})`; ctx.fillRect(q.x - bw / 2 - sh * 0.7, q.y + bh * 0.6, bw * 0.8, bh * 0.5);
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(0,0,0,${a * 0.9})`; ctx.fillRect(q.x - bw / 2 + sh * 1.6, q.y + bh * 1.4, bw * 0.6, Math.max(1, bh * 0.4));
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
