'use strict';
// ─── Counterstance · the implant HUD (CS-202, 2026-10-08) ─────────────────────────────────────────────────────────────────────────────────
// The user: "Yeah let's go with Cyberpunk 2077's HUD without necessarily taking all it's colors, I also want per character optimized UI, so
// Vee's UI should be more specialised for her, compared to Clyde's"; "some variation of colors wouldn't kill us"; "Plenty animation, every
// single instance UI should be animated, for example overhealing should represented in some way, and all weight should be visualized".
// The canon makes it diegetic: everyone has the neural implant, and combat mode is what this is (RESEARCH "Cyberpunk 2077's HUD"). So it
// is drawn as light on a lens: skewed, cut-cornered panels; a square face (Rajdhani); every word split red and cyan, further toward the
// screen's edges and more when you're hurt. Each hero has a palette and a panel of their own: Vee's is her blade (the streak, its tiers,
// her four Counters), Clyde's his gun (its form, the ladder of forms, the shells, the reload). Weight is cells, one a point, each Counter's
// stretch in its colour; overheal is gold cells past the bar's end, shimmering. It is the HUD: the other three styles went on 2026-10-12.
const RJ = '"Rajdhani", "Saira Condensed", "Arial Narrow", sans-serif';
const IMP = {
  vee: { name: 'VEE', main: '#ff4f5e', back: 'rgba(255,79,94,0.16)', weight: '#ffcf5a', alert: '#5fe3ff', text: '#f6ece8', blade: 'BLADE' },
  clyde: { name: 'CLYDE', main: '#3fd2ff', back: 'rgba(63,210,255,0.16)', weight: '#ffb347', alert: '#ff4f7a', text: '#e6f6ff', blade: 'SHOTGUN' },
};
const FORM_COL = { release: '#ffcf5a', kagura: '#ff5a3c', thunder: '#8fd8ff', star: '#fff0b8' }, FORM_NAME = { release: 'RELEASE', kagura: 'FLAME DANCE', thunder: 'THUNDERCLAP', star: 'THE STAR' };
const _iv = new THREE.Vector3();
const IRADAR_TOUCH = 1.5; // the radar's circle on a phone, half as big again (2026-10-17, the user's wife: "The mini map is a little too small. It should be at least 150% of itself")
Object.defineProperties(HUD, Object.getOwnPropertyDescriptors({
  pal() { return IMP[String(Player.def && Player.def.name || 'vee').toLowerCase()] || IMP.vee; },
  // what a Counter is called for this hero (Clyde's rungs pick one of his three: clyde.js GUN_COUNTERS)
  formName(f) { if (Player.def && Player.def.name === 'Clyde' && typeof GUN_COUNTERS !== 'undefined') { const g = GUN_SPECIALS[GUN_COUNTERS[f]]; if (g) return g.name; } return FORM_NAME[f]; },
  iPara(ctx, x, y, w, h, k) { ctx.beginPath(); ctx.moveTo(x + k, y); ctx.lineTo(x + w + k, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); },
  // the frame: skewed, its top right corner cut; a thin edge and a dark glass
  iFrame(ctx, x, y, w, h, s, col, a = 1) {
    const k = h * 0.14, c = 9 * s; ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); ctx.moveTo(x + k, y); ctx.lineTo(x + w - c, y); ctx.lineTo(x + w, y + c); ctx.lineTo(x + w - k, y + h); ctx.lineTo(x, y + h); ctx.closePath();
    const L = this.life, dm = L ? L.dmg : 0, bt = L ? L.beat : 0, f = Math.floor(Time.real * 7 + x * 0.01);
    // the glass: 40% by default; Settings → HUD → HUD backing up to 95% (the accessibility lane, 2026-11-04: over the lifted ground the
    // secondary words read at about 1.5:1 through 40%)
    const gb = Settings.get('hudBack') ?? 0.4; ctx.fillStyle = dm > 0.05 && Math.sin(f * 17.3 + y) > 1 - dm * 0.5 ? `rgba(2,2,5,${(gb * 0.375).toFixed(3)})` : `rgba(2,2,5,${gb})`; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, s) * (1 + bt * 0.6);
    if (dm > 0.05) { const r = (i) => 4 + Math.abs(Math.sin(f * 3.1 + i * 7.7 + y) * 60); ctx.setLineDash([r(1) * s, r(2) * dm * 0.6 * s, r(3) * s, r(4) * dm * s]); }
    ctx.globalAlpha *= 0.5 + bt * 0.35; ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha /= 0.5 + bt * 0.35; ctx.fillStyle = col; ctx.fillRect(x + k, y - 1 * s, 18 * s * (1 + bt * 0.5), 2 * s); ctx.restore(); // a tab on its top edge, stretching on the beat
  },
  // text on the lens: red and cyan ghosts, split further toward the screen's edges (the Kiroshi optics) and more when hurt
  iText(ctx, str, x, y, font, col, align, W, k = 1) {
    if (this.tMin) font = font.replace(/([\d.]+)px/, (m, v) => Math.max(+v, this.tMin) + 'px'); // on a phone, no word under the floor
    if (this.life && this.life.dmg > 0.05) str = this.iCorrupt(str); // broken, its words corrupt (never one with a number in it)
    // the faint words (an rgba) drawn at 75% at the least, 90% with a backing past 60% (HQ, 2026-11-04: "readable by default")
    if (col && col[3] === 'a') col = this.iSolid(col, (Settings.get('hudBack') ?? 0.4) > 0.6 ? 0.9 : 0.75);
    ctx.font = font; ctx.textAlign = align || 'left'; const d = ((x - W / 2) / W) * 3.4 * k * (1 + this.anim.hurtT * 1.6);
    // the red and cyan ghosts: Settings → HUD → Lens ghosts (off for anyone they blur the words for)
    if (Math.abs(d) > 0.35 && Settings.get('lensGhosts') !== false) { const a0 = ctx.globalAlpha; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a0 * 0.42; ctx.fillStyle = '#ff2848'; ctx.fillText(str, x - d, y); ctx.fillStyle = '#28d8ff'; ctx.fillText(str, x + d, y); ctx.globalAlpha = a0; ctx.globalCompositeOperation = 'source-over'; }
    // every word on a dark outline (the glass's darkness, 60% at the least), so a word outside a panel reads over a lit floor too
    { const gb = Math.max(0.6, Settings.get('hudBack') ?? 0.4); { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, parseFloat((font.match(/([\d.]+)px/) || [0, 12])[1]) * 0.24); ctx.strokeStyle = `rgba(2,2,5,${gb})`; ctx.strokeText(str, x, y); } }
    ctx.fillStyle = col; ctx.fillText(str, x, y); return ctx.measureText(str).width;
  },
  iSolid(col, a) { const key = col + a; let v = this.solidC.get(key); if (!v) { const i = col.lastIndexOf(','); v = col.slice(0, i + 1) + Math.max(parseFloat(col.slice(i + 1)), a) + ')'; this.solidC.set(key, v); } return v; }, solidC: new Map(),
  iChip(ctx, t, x, y, s, bg, fg = '#000', align = 'left', px = 11) { if (this.tMin) px = Math.max(px, this.tMin / s); ctx.font = `700 ${px * s}px ${RJ}`; const w = ctx.measureText(t).width + 12 * s, h = (px + 5) * s, x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x; ctx.fillStyle = bg; this.iPara(ctx, x0, y - h / 2, w, h, 3 * s); ctx.fill(); ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, x0 + 6 * s, y + 0.5 * s); return w; },

  // ── the whole of it, after the world's marks (hud.js calls it in the fixed HUD) ──
  iDraw(ctx, W, H, s, proj) {
    const dt = this.step(), boot = this.vis('iboot', Game.state === 'play', dt, 3.5), an = this.anim; this.iLife(dt); // (hudlife.js: damage, the link, the beat, a Counter's clearing)
    ctx.save(); ctx.textBaseline = 'alphabetic';
    if (an.shake > 0.05) ctx.translate((Math.random() - 0.5) * 8 * s * an.shake, (Math.random() - 0.5) * 4 * s * an.shake); // a hit shakes the lens
    // each panel booted one after another (flickering on), and slid off its edge for a Counter: vitals and radar up, Weight and the blade down
    const bk = (i) => { const b = clamp01(boot * 1.8 - i * 0.2); return b > 0 && b < 1 && Math.random() < 0.25 ? b * 0.35 : b; };
    const pan = (i, dy, fn) => { const c = this.iClearK(i), b = bk(i) * (1 - c); if (b <= 0.01) return; ctx.save(); if (c > 0) ctx.translate(0, dy * c * 150 * s); fn(b); ctx.restore(); };
    const gun = (b) => (Player.def && Player.def.name === 'Clyde' ? this.iGun(ctx, W, H, s, dt, b) : this.iBlade(ctx, W, H, s, dt, b));
    const coop = typeof Partner !== 'undefined' && Partner.net && typeof Net !== 'undefined' && Net.connected;
    if (typeof Touch !== 'undefined' && Touch.on) { // a phone: each panel moved off the thumbs and scaled up (iTouchLay)
      const L = this.iTouchLay(W, H, s);
      pan(0, -1, (b) => this.iPanel(ctx, L.vitals, () => this.iVitals(ctx, W, H, s, dt, b))); pan(1, -1, (b) => this.iPanel(ctx, L.radar, () => this.iRadar(ctx, W, H, s, dt, b)));
      // (the top centre is the places' signs' on a phone: the blade or the gun shows there only in a fight, iFighting)
      pan(2, 1, (b) => this.iPanel(ctx, L.weight, () => this.iWeight(ctx, W, H, s, dt, b, proj))); pan(3, -1, (b) => { const k = this.vis('ifight', this.iFighting(), dt, 3); if (k > 0.01) this.iPanel(ctx, L.blade, () => gun(b * k)); }); pan(4, 0, () => { if (!Game.banner) this.iPanel(ctx, L.notes, () => this.iNotes(ctx, W, H, s, dt)); });
    } else { pan(0, -1, (b) => this.iVitals(ctx, W, H, s, dt, b)); if (coop) pan(0, -1, (b) => this.iPartner(ctx, W, H, s, dt, b)); pan(1, -1, (b) => this.iRadar(ctx, W, H, s, dt, b)); pan(2, 1, (b) => this.iWeight(ctx, W, H, s, dt, b, proj)); pan(3, 1, gun); pan(4, 0, () => this.iNotes(ctx, W, H, s, dt)); }
    this.iLifeOver(ctx, W, H, s); this.iReboot(ctx, W, H, s, boot);
    if (an.hurtT > 0.02) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const y = Math.random() * H, h = (2 + Math.random() * 10) * s; ctx.fillStyle = `rgba(255,40,72,${0.12 * an.hurtT})`; ctx.fillRect(0, y, W, h); } ctx.globalCompositeOperation = 'source-over'; } // and tears it with a few bands
    ctx.restore();
  },
  // ── on a phone (CS-119, 2026-10-08; RESEARCH "Mobile"): the thumbs own both bottom corners, and the Weight and blade panels sat under the
  // stick and the Parry button, their words 5 px. So each panel moves where nothing covers it (Genshin's and PUBG's vitals sit bottom
  // centre): the vitals top left, the radar top right, the blade or the gun top centre, Weight bottom centre between the thumbs; scaled up,
  // and no word under 10.5 px. Each: its desktop corner (from), where it goes (to), its scale (k), its size before scaling (w, h), and
  // which corner 'to' is (right, bottom). The layout check (dev/checks.js, phoneLayout) reads it against the buttons
  iTouchLay(W, H, s) {
    const d = DPR, f = Math.min(1, W / (852 * d)), top = 8 * d, gun = Player.def && Player.def.name === 'Clyde' && Player.gun && typeof GUN_LADDER !== 'undefined', bw = (gun ? 270 : 250) * s, bh = (gun ? 96 : 86) * s, gw = this.iWeightGeo(W, H, s).w + 40 * s;
    // (2026-10-13, night, the user on an iPhone 18 Pro Max: "The menus and UI or HUD, nothing is optimised for the phone"; "half the buttons
    // are blocking UI itself": the panels stood at 1.1 to 1.3 times their desktop size and Weight sat between the thumbs, under Clyde's
    // Counter and Kick. Now the whole HUD is one strip along the top, a little under desktop size, Weight under the vitals, and the bottom
    // is the thumbs' alone; the Counter button wears the Weight as its ring, Genshin's burst)
    const kV = 0.95 * f, kR = 0.85 * f, kB = 0.92 * f, kW = 0.82 * f; // (f: an iPhone SE is narrower than a 15 Pro, so the panels shrink with it; their words don't)
    const rw = (250 + 104 * (IRADAR_TOUCH - 1)) * s, rh = 104 * IRADAR_TOUCH * s; // the radar's circle half as big again on a phone, its words as they were (iRadar)
    if (H > W) { const g = Math.min(1, W / (393 * d)), kv = 0.9 * g, kr = 0.8 * g, kb = 0.86 * g, top = Math.max(8 * d, (this.safe && this.safe.t) || 0); // Play upright (touch.js): two columns along the top, the vitals and Weight left, the radar and the blade right (under the island, as a Home Screen app)
      return {
        vitals: { from: [24 * s, 20 * s], to: [10 * d, top], k: kv, w: 356 * s, h: 78 * s },
        radar: { from: [W - 34 * s, 34 * s], to: [W - 10 * d, top + 4 * d], k: kr, w: rw, h: rh, right: true },
        blade: { from: [W - 24 * s, H - (gun ? 128 : 120) * s], to: [W - 10 * d, top + rh * kr + 10 * d], k: kb, w: bw, h: bh, right: true },
        weight: { from: [24 * s, H - 84 * s], to: [10 * d, top + 78 * s * kv + 6 * d], k: 0.8 * g, w: gw, h: 66 * s },
        notes: { from: [W - 34 * s, H * 0.42], to: [W - 10 * d, top + rh * kr + bh * kb + 22 * d], k: g, w: 260 * s, h: 22 * s, right: true }, // (under the blade: the buttons climb the right side)
      };
    }
    return {
      vitals: { from: [24 * s, 20 * s], to: [10 * d, top], k: kV, w: 356 * s, h: 78 * s },
      radar: { from: [W - 34 * s, 34 * s], to: [W - 10 * d, top + 4 * d], k: kR, w: rw, h: rh, right: true },
      blade: { from: [W - 24 * s, H - (gun ? 128 : 120) * s], to: [W / 2 + bw * kB / 2, top], k: kB, w: bw, h: bh, right: true },
      weight: { from: [24 * s, H - 84 * s], to: [10 * d, top + 78 * s * kV + 6 * d], k: kW, w: gw, h: 66 * s }, // under the vitals (from: its frame's top left)
      notes: { from: [W - 34 * s, H * 0.42], to: [W * 0.64, H * 0.25], k: 1.0 * f, w: 260 * s, h: 22 * s, right: true },
    };
  },
  // a fight on (the phone's top-centre panel, HQ 2026-10-29: "the HUD's top panels cover the signs at the top of the frame"): a streak or a
  // tier running, or a living enemy within 20 m; Clyde's gun also while it reloads or isn't full
  iFighting() { const P = Player, G = P.def && P.def.name === 'Clyde' && P.gun; if (Combat.streak > 0 || Combat.tier > 0) return true; if (G && (G.rel > 0 || G.ammo < GUN.MAG)) return true;
    for (const e of Enemies.list) if (e.alive && Math.hypot(e.x - P.x, e.z - P.z) < 20) return true; return false; },
  iRect(L) { return [L.to[0] - (L.right ? L.w * L.k : 0), L.to[1] - (L.bottom ? L.h * L.k : 0), L.w * L.k, L.h * L.k]; }, // on screen
  iPanel(ctx, L, fn) { ctx.save(); ctx.translate(L.to[0], L.to[1]); ctx.scale(L.k, L.k); ctx.translate(-L.from[0], -L.from[1]); this.tL = L; this.tMin = 10.5 * DPR / L.k; fn(); ctx.restore(); this.tL = null; this.tMin = 0; },
  // ── top left: the vitals. The name, COMBAT MODE, the number, 20 cells; overheal as gold cells past the end; the state, when it matters ──
  iVitals(ctx, W, H, s, dt, boot) {
    const P = Player, pal = this.pal(), an = this.anim, now = Time.real, mh = P.maxHp, x = 34 * s + (1 - Ease.outCubic(boot)) * -60 * s, y = 34 * s, w = 280 * s, n = 20, low = P.hp < 30, beat = heartbeat() * Math.min(1, Settings.get('flashes'));
    ctx.save(); ctx.globalAlpha = boot;
    this.iFrame(ctx, x - 10 * s, y - 14 * s, w + 76 * s, 78 * s, s, pal.main);
    const nw = this.iChip(ctx, pal.name, x, y, s, pal.main, '#000', 'left', 13);
    ctx.textBaseline = 'middle'; const blink = Math.floor(now * 1.6) % 2 ? 1 : 0.55; ctx.globalAlpha = boot * blink; this.iText(ctx, 'COMBAT MODE', x + nw + 10 * s, y + 1 * s, `600 ${10.5 * s}px ${RJ}`, pal.main, 'left', W); ctx.globalAlpha = boot;
    const hv = this.num('ihp', Math.max(0, Math.ceil(P.hp)), dt, 12), hit = hv.dir < 0 ? hv.k : 0, heal = hv.dir > 0 ? hv.k : 0;
    ctx.textBaseline = 'alphabetic'; ctx.save(); ctx.translate(x, y + 38 * s); ctx.scale(1 + hit * 0.22, 1 + hit * 0.22);
    const nwid = this.iText(ctx, hv.str, (Math.random() - 0.5) * hit * 6 * s, 0, `700 ${32 * s}px ${RJ}`, hit > 0.05 ? mixHex(pal.text, '#ff3048', Math.min(1, hit * 1.6)) : heal > 0.05 ? mixHex(pal.text, '#9fffc8', heal) : low ? mixHex('#ff8090', '#ff2840', beat) : pal.text, 'left', W); ctx.restore();
    this.iText(ctx, `/ ${mh}  RESOLVE`, x + nwid + 8 * s, y + 37 * s, `600 ${11 * s}px ${RJ}`, 'rgba(246,236,232,0.55)', 'left', W);
    { const [mode, mc] = heroMode(P), on = !['NORMAL', 'MOVE', 'ATTACK', 'AIR'].includes(mode); if (on) { this.cv.imode = mode; this.cv.imodeC = mc; } const mv = this.vis('imode', on, dt, 12); if (mv > 0.02 && this.cv.imode) { ctx.globalAlpha = boot * mv; this.iChip(ctx, this.cv.imode, x + w + 4 * s + (1 - mv) * 20 * s, y + 28 * s, s, this.cv.imodeC === CK.dim ? pal.main : this.cv.imodeC, '#000', 'right', 11); ctx.globalAlpha = boot; } }
    const by = y + 48 * s, bh = 11 * s, f = this.tw('ihpf', clamp01(this.hpShown / mh), dt, 9), tr = clamp01(this.hpTrail / mh);
    this.iCellsRow(ctx, x, by, w, bh, n, s, (i) => { const a = i / n, q = clamp01((f - a) * n), t = clamp01((tr - a) * n); return { q, t, col: low ? mixHex('#b0102a', '#ff3048', beat) : pal.main, trail: 'rgba(255,255,255,0.45)', back: pal.back }; });
    if (an.hurtChunk && now - an.hurtChunk[2] < 0.55) { const [a0, a1, t0] = an.hurtChunk, u = (now - t0) / 0.55, cw = (w - (n - 1) * 2 * s) / n; for (let i = Math.floor(a0 * n); i < Math.min(n, Math.ceil(a1 * n)); i++) { const k = (i + 1) * 0.37; ctx.save(); ctx.globalAlpha = boot * (1 - u); ctx.translate(x + i * (cw + 2 * s) + cw / 2 + Math.sin(k * 13) * u * 10 * s, by + bh / 2 + Math.max(0, u - 0.1) * (24 + 10 * Math.sin(k * 7)) * s); ctx.rotate(Math.sin(k * 5) * u * 1.3); ctx.fillStyle = u < 0.12 ? '#fff' : pal.main; ctx.fillRect(-cw / 2, -bh / 2, cw, bh); ctx.restore(); } } // the lost cells drop out
    if (an.healT > 0) { const u = 1 - an.healT, cw = (w - (n - 1) * 2 * s) / n, hi = Math.floor(f * n * u); for (let i = Math.max(0, hi - 3); i <= hi && i < n; i++) { ctx.globalAlpha = boot * an.healT * (1 - (hi - i) / 4); ctx.fillStyle = '#9fffc8'; this.iPara(ctx, x + i * (cw + 2 * s), by, cw, bh, bh * 0.35); ctx.fill(); } ctx.globalAlpha = boot; } // a heal scans along
    { // overheal: gold cells past the end, a shimmer running through them, its amount on a chip; they drain as it fades
      const o = Math.max(0, P.over || 0), ov = this.tw('iover', o, dt, 6), m = Math.min(10, Math.ceil(ov / mh * n)); if (m > 0) {
        const cw = (w - (n - 1) * 2 * s) / n, x1 = x + w + 6 * s, sh = (now * 1.8) % 1.6 - 0.3;
        for (let i = 0; i < m; i++) { const q = clamp01(ov / mh * n - i), lit = Math.max(0, 1 - Math.abs(i / Math.max(1, m) - sh) * 4); ctx.fillStyle = mixHex('#ffcf5a', '#ffffff', lit * 0.8); ctx.globalAlpha = boot * (0.75 + 0.25 * Math.sin(now * 6 + i)); this.iPara(ctx, x1 + i * (cw + 2 * s), by - 2 * s, cw * q, bh + 4 * s, bh * 0.35); ctx.fill(); }
        ctx.globalAlpha = boot; this.iChip(ctx, `+${Math.round(o)} OVERFLOW`, x1, by - 14 * s, s, '#ffcf5a', '#000', 'left', 9.5); } }
    if (Abilities.surgeT > 0) this.iChip(ctx, `SURGE ×2 WEIGHT · ${Math.ceil(Abilities.surgeT)}s`, x, by + bh + 14 * s, s, '#ffcf5a', '#000', 'left', 10);
    ctx.restore();
  },
  iCellsRow(ctx, x, y, w, h, n, s, cell) { const cw = (w - (n - 1) * 2 * s) / n, k = h * 0.35; for (let i = 0; i < n; i++) { const c = cell(i), cx = x + i * (cw + 2 * s); ctx.fillStyle = c.back; this.iPara(ctx, cx, y, cw, h, k); ctx.fill(); if (c.t > c.q) { ctx.fillStyle = c.trail; this.iPara(ctx, cx, y, cw * c.t, h, k); ctx.fill(); } if (c.q > 0) { ctx.fillStyle = c.col; this.iPara(ctx, cx, y, cw * c.q, h, k); ctx.fill(); } } },
  // ── top right: a radar of who's near (turning with the camera, a sweep lighting them as it passes), the wave and how many are left ──
  iRadar(ctx, W, H, s, dt, boot) {
    const P = Player, pal = this.pal(), now = Time.real, r = 52 * s * (this.tL ? IRADAR_TOUCH : 1), cx = W - 34 * s - r + (1 - Ease.outCubic(boot)) * 70 * s, cy = 34 * s + r, RANGE = 32;
    ctx.save(); ctx.globalAlpha = boot;
    ctx.fillStyle = 'rgba(2,2,5,0.42)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill(); ctx.strokeStyle = pal.main; ctx.lineWidth = Math.max(1, s); ctx.globalAlpha = boot * 0.45; ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, r * 0.5, 0, TAU); ctx.stroke(); ctx.globalAlpha = boot;
    const Lf = this.life, sw = Settings.get('hudBeat') ? (((Lf.beatN + Lf.phase) / 8) % 1) * TAU : (now * 1.4) % TAU, drop = Lf.dmg > 0.25 && (Math.abs(Math.sin(Math.floor(now * 2.3) * 7919.1)) % 1) < Lf.dmg * 0.7; { const g = ctx.createConicGradient ? ctx.createConicGradient(sw - 1.1, cx, cy) : null; if (g) { g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.17, pal.back.replace('0.16', '0.5')); g.addColorStop(0.175, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill(); } } // the sweep (on the beat: two bars a turn)
    R.camera.getWorldDirection(_iv); const fl = Math.hypot(_iv.x, _iv.z) || 1, fx = _iv.x / fl, fz = _iv.z / fl;
    const dot = (wx, wz, col, size, shape) => { const dx = wx - P.x, dz = wz - P.z, sx = dx * -fz + dz * fx, sy = dx * fx + dz * fz, d = Math.hypot(sx, sy), k = Math.min(1, d / RANGE), a = Math.atan2(sx, sy); const px = cx + Math.sin(a) * k * r * 0.94, py = cy - Math.cos(a) * k * r * 0.94;
      let ang = ((Math.atan2(px - cx, -(py - cy)) - sw) % TAU + TAU) % TAU; const lit = 0.45 + 0.55 * Math.exp(-(TAU - ang) * 1.4); ctx.globalAlpha = boot * (d > RANGE ? 0.5 : lit); ctx.fillStyle = col;
      if (shape) { ctx.beginPath(); ctx.moveTo(px, py - size); ctx.lineTo(px + size, py); ctx.lineTo(px, py + size); ctx.lineTo(px - size, py); ctx.closePath(); ctx.fill(); } else { ctx.beginPath(); ctx.arc(px, py, size, 0, TAU); ctx.fill(); } };
    if (drop) { for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * r; ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.4})`; ctx.fillRect(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 2 * s, 2 * s); } ctx.globalAlpha = boot; ctx.textBaseline = 'middle'; this.iText(ctx, 'NO SIGNAL', cx, cy, `700 ${10 * s}px ${RJ}`, pal.main, 'center', W); ctx.textBaseline = 'alphabetic'; } // broken: the radar drops out
    else for (const e of Enemies.list) if (e.alive) dot(e.x, e.z, e.state === 'attack' ? '#ffffff' : '#ff4f5e', (e.elite ? 3.6 : 2.6) * s * (e.scale || 1), e.boss || (Arcade.boss === e));
    if (typeof Partner !== 'undefined' && Partner.here) dot(Partner.x, Partner.z, '#ff8fb0', 3 * s, true);
    ctx.globalAlpha = boot; ctx.fillStyle = pal.text; ctx.beginPath(); ctx.moveTo(cx, cy - 5 * s); ctx.lineTo(cx + 3.5 * s, cy + 4 * s); ctx.lineTo(cx - 3.5 * s, cy + 4 * s); ctx.closePath(); ctx.fill(); // you
    const pg = Game.mode === 'playground', camp = Game.mode === 'campaign', tx = cx - r - 14 * s;
    const left = camp ? Campaign.queue.length + Enemies.list.filter((e) => e.alive).length : pg ? 0 : Game.remaining();
    ctx.textBaseline = 'alphabetic';
    if (camp || pg) { this.iText(ctx, camp ? 'CHAPTER' : 'PLAYGROUND', tx, cy - 22 * s, `600 ${10.5 * s}px ${RJ}`, pal.main, 'right', W); this.iText(ctx, String(camp ? Campaign.def.name : PLAYGROUND.stations[Game.pgStation].name).toUpperCase(), tx, cy - 4 * s, `700 ${17 * s}px ${RJ}`, pal.text, 'right', W); }
    else { const wv = this.num('iwave', Game.wave, dt, 20); this.iText(ctx, 'WAVE', tx, cy - 30 * s, `600 ${10.5 * s}px ${RJ}`, pal.main, 'right', W); ctx.save(); ctx.translate(tx, cy - 2 * s); ctx.scale(1 + wv.k * 0.35, 1 + wv.k * 0.35); this.iText(ctx, wv.str.padStart(2, '0'), 0, 0, `700 ${30 * s}px ${RJ}`, pal.text, 'right', W); ctx.restore(); }
    if (left > 0) { const lv = this.num('ileft', left, dt, 20); this.iText(ctx, `${lv.str} HOSTILE${left > 1 ? 'S' : ''}`, tx, cy + 16 * s, `600 ${12 * s}px ${RJ}`, lv.dir < 0 && lv.k > 0 ? mixHex(pal.text, pal.main, lv.k) : 'rgba(246,236,232,0.7)', 'right', W); }
    if (Game.mode === 'arcade') { const m = Arcade.mult(); this.iText(ctx, Math.round(Arcade.shown).toLocaleString('en-US'), W - 34 * s, cy + r + 30 * s, `700 ${22 * s}px ${RJ}`, pal.text, 'right', W); this.iText(ctx, `SCORE ×${m.toFixed(2)}${Net.connected ? ' · TOGETHER' : ''}   BEST ${Arcade.best.toLocaleString('en-US')}`, W - 34 * s, cy + r + 46 * s, `600 ${10.5 * s}px ${RJ}`, m > 1.4 ? '#ffcf5a' : 'rgba(246,236,232,0.6)', 'right', W); }
    const trying = Variant.active(); if (trying.length) this.iText(ctx, `TRYING · ${trying.join(' · ')}`, W - 34 * s, cy + r + 64 * s, `600 ${10 * s}px ${RJ}`, 'rgba(255,207,90,0.8)', 'right', W);
    ctx.restore();
  },
  // spent Weight flies from these cells (hud.js's watch asks where they were)
  iMarkLayout(d, W, H, s) { const L = this.iWeightGeo(W, H, s), out = [], T = typeof Touch !== 'undefined' && Touch.on ? this.iTouchLay(W, H, s).weight : null; for (let i = 0; i < d; i++) { const row = i < L.top ? 0 : 1 + Math.floor((i - L.top) / L.top), col = i < L.top ? i : (i - L.top) % L.top; const x = L.x + col * (L.cw + L.gap) + L.cw / 2, y = L.y - row * (L.ch + 5 * s) + L.ch / 2; out.push(T ? [(x - T.from[0]) * T.k + T.to[0], (y - T.from[1]) * T.k + T.to[1]] : [x, y]); } return out; },
  iWeightGeo(W, H, s) { const top = COUNTER_FORMS.star.debt, cw = 9 * s, gap = 3 * s; return { top, cw, gap, ch: 15 * s, x: 34 * s, y: H - 52 * s, w: top * (cw + gap) - gap }; },
  // ── bottom left: Weight. One cell a point, each Counter's stretch in its colour, a mark and a name where each begins; the ready one's
  // key and name; the overflow past the Star in white-hot rows above; every gain flies in from you, every spend flies off; the ability ──
  iWeight(ctx, W, H, s, dt, boot, proj) {
    const P = Player, pal = this.pal(), an = this.anim, now = Time.real, d = Combat.debt, c = this.cv, G = this.iWeightGeo(W, H, s), forms = ['release', 'kagura', 'thunder', 'star'];
    if (d > (c.idPrev ?? d) && Game.state === 'play') { const p = proj(P.x, P.y + 1.4, P.z); if (p) for (let i = 0; i < Math.min(6, d - c.idPrev); i++) this.flyers.push({ x: p[0], y: p[1], t: now + i * 0.04, a: crand(-1, 1) }); } c.idPrev = d; if (this.flyers.length > 24) this.flyers.splice(0, this.flyers.length - 24);
    let cur = -1; forms.forEach((f, i) => { if (d >= COUNTER_FORMS[f].debt) cur = i; }); const nx = forms[cur + 1];
    const v = this.vis('iw', true, dt, 5) * boot, x = G.x + (1 - Ease.outCubic(boot)) * -60 * s;
    ctx.save(); ctx.globalAlpha = v;
    // the overflow rows stop at OVER_ROWS; past them the surplus is a number (at 1000 Weight, 40 rows covered the left side to the health panel, the modes QA 2026-11-04)
    const OVER_ROWS = 3, shown = Math.min(d, G.top * (1 + OVER_ROWS)), surplus = Math.floor(d - shown), rowsUp = d > G.top ? Math.min(OVER_ROWS, Math.ceil((d - G.top) / G.top)) : 0, panelH = 66 * s + rowsUp * (G.ch + 5 * s); c.wRows = rowsUp; c.wTop = G.y - panelH + 34 * s; c.wH = H;
    this.iFrame(ctx, x - 10 * s, G.y - panelH + 34 * s, G.w + 40 * s, panelH, s, pal.weight);
    const bandOf = (i) => forms[forms.findIndex((f) => i < COUNTER_FORMS[f].debt)] || 'star', gather = P.state === 'gather', pulse = gather ? 0.5 + 0.5 * Math.sin(now * 14) : 0;
    if (surplus > 0) this.iText(ctx, `+${surplus}`, x + G.w + 8 * s, G.y - rowsUp * (G.ch + 5 * s) + G.ch - 2 * s, `700 ${11 * s}px ${RJ}`, '#fffbe8', 'left', W);
    for (let i = 0; i < Math.max(shown, G.top); i++) { // the cells: empty ones dim in their band's colour, full ones lit, a new one flashes in
      const row = i < G.top ? 0 : 1 + Math.floor((i - G.top) / G.top), col = i < G.top ? i : (i - G.top) % G.top, cx = x + col * (G.cw + G.gap), cy = G.y - row * (G.ch + 5 * s), b = FORM_COL[bandOf(i)], full = i < d;
      const age = now - (an.births[i] ?? -9), k = !full ? 1 : age < 0 ? 0 : age < 0.18 ? Ease.outBack(age / 0.18) : 1;
      ctx.fillStyle = full ? (age < 0.08 ? '#ffffff' : row > 0 ? '#fffbe8' : mixHex(b, '#ffffff', Math.max(pulse * 0.6, this.life.beat * 0.3 * Math.exp(-Math.abs(i / G.top - this.life.phase * 2) * 3)))) : 'rgba(255,255,255,0.07)'; if (!full) { ctx.strokeStyle = b; ctx.globalAlpha = v * 0.35; this.iPara(ctx, cx, cy, G.cw, G.ch, 4 * s); ctx.stroke(); ctx.globalAlpha = v; continue; }
      ctx.save(); ctx.translate(cx + G.cw / 2, cy + G.ch); ctx.scale(1, k); ctx.translate(-(cx + G.cw / 2), -(cy + G.ch)); this.iPara(ctx, cx, cy, G.cw, G.ch, 4 * s); ctx.fill(); ctx.restore();
    }
    ctx.textBaseline = 'alphabetic'; forms.forEach((f, i) => { const fx = x + (COUNTER_FORMS[f].debt - 1) * (G.cw + G.gap) + G.cw, on = i === cur, nxt = i === cur + 1, past = i < cur; ctx.fillStyle = FORM_COL[f]; ctx.globalAlpha = v * (on || past ? 1 : nxt ? 0.75 : 0.35); ctx.fillRect(fx + 1 * s, G.y - 3 * s, 1.5 * s, G.ch + 6 * s); }); ctx.globalAlpha = v; // where each Counter begins
    { let lx = x; if (cur >= 0) lx += this.iText(ctx, this.formName(forms[cur]), lx, G.y + G.ch + 13 * s, `700 ${9.5 * s}px ${RJ}`, FORM_COL[forms[cur]], 'left', W) + 10 * s; if (nx) this.iText(ctx, `NEXT ${this.formName(nx)} +${COUNTER_FORMS[nx].debt - d}`, lx, G.y + G.ch + 13 * s, `600 ${9.5 * s}px ${RJ}`, 'rgba(246,236,232,0.55)', 'left', W); } // the one you have, and the next, on one line
    const wv = this.num('iwt', d, dt, 16), pul = Math.max(c.iwPulse || 0, wv.dir > 0 ? wv.k * 0.6 : 0); c.iwPulse = Math.max(0, (c.iwPulse || 0) - dt * 4);
    const hy = G.y - rowsUp * (G.ch + 5 * s) - 10 * s, lw = this.iText(ctx, 'WEIGHT', x, hy, `600 ${11 * s}px ${RJ}`, pal.weight, 'left', W), nx0 = x + Math.max(54 * s, lw + 8 * s); // (past the word, however big the phone's floor made it)
    ctx.save(); ctx.translate(nx0, hy + 2 * s); ctx.scale(1 + pul * 0.3, 1 + pul * 0.3); this.iText(ctx, wv.str, 0, 0, `700 ${22 * s}px ${RJ}`, pul > 0.05 ? mixHex(pal.weight, '#ffffff', pul) : cur >= 0 ? pal.weight : pal.text, 'left', W); ctx.restore();
    c.wValX = nx0 + 10 * s; c.wValY = hy - 8 * s;
    if (cur >= 0 && !(typeof Touch !== 'undefined' && Touch.on)) { const br = 0.75 + 0.25 * Math.sin(now * 5); ctx.globalAlpha = v * br; this.iChip(ctx, `HOLD ${Input.label('release')} · ${this.formName(forms[cur])}`, x + G.w + 20 * s, hy - 4 * s - (this.tMin ? 22 * s : 0), s, FORM_COL[forms[cur]], '#000', 'right', 11); ctx.globalAlpha = v; }
    ctx.restore();
    this.cReady(ctx, x + G.w - 40 * s, hy - 4 * s, s, (now - an.readyAt) / 0.35);
    for (let i = this.flyers.length - 1; i >= 0; i--) { const q = this.flyers[i], u = (now - q.t) / 0.42; if (u < 0) continue; if (u >= 1) { c.iwPulse = 1; this.flyers.splice(i, 1); continue; } const T = this.tL, qx = T ? (q.x - T.to[0]) / T.k + T.from[0] : q.x, qy = T ? (q.y - T.to[1]) / T.k + T.from[1] : q.y; const ex = c.wValX, ey = c.wValY, mx = (qx + ex) / 2 + q.a * 120 * s, my = Math.min(qy, ey) - 90 * s; for (let k = 0; k < 5; k++) { const e = Ease.inOutCubic(Math.max(0, u - k * 0.03)), o = 1 - e, px = o * o * qx + 2 * o * e * mx + e * e * ex, py = o * o * qy + 2 * o * e * my + e * e * ey; ctx.globalAlpha = (1 - k / 5) * (0.4 + 0.6 * u); ctx.fillStyle = k ? pal.weight : '#fff'; const rr = (3.2 - k * 0.5) * s; ctx.fillRect(px - rr / 2, py - rr / 2, rr, rr); } ctx.globalAlpha = 1; } // a parry's Weight, flying in
    this.iAbility(ctx, W, H, s, dt, boot, x, hy - 30 * s);
  },
  // the ready ability over Weight: its mark, its name, its cost as cells (lit as far as your Weight covers it), tap and hold
  iAbility(ctx, W, H, s, dt, boot, x, y) { // (not on a phone: the Ability button shows its Weight)
    if (Abilities.open || (typeof Touch !== 'undefined' && Touch.on)) return; const ab = Abilities.ab, ok = Abilities.usable(ab), pal = this.pal(), cost = ab.cost, d = Combat.debt;
    ctx.save(); ctx.globalAlpha = boot * (ok ? 1 : 0.5); const bx = x, by = y - 22 * s, sz = 24 * s;
    ctx.fillStyle = 'rgba(2,2,5,0.5)'; this.iPara(ctx, bx, by, sz, sz, 5 * s); ctx.fill(); ctx.strokeStyle = ab.color; ctx.lineWidth = Math.max(1, 1.2 * s); ctx.stroke();
    ctx.textBaseline = 'middle'; this.iText(ctx, this.glyph(ab), bx + sz / 2 + 2.5 * s, by + sz / 2 + 1 * s, `700 ${12 * s}px ${MONO}`, ab.color, 'center', W);
    this.iText(ctx, `${ab.name}`, bx + sz + 10 * s, by + 7 * s, `700 ${12 * s}px ${RJ}`, pal.text, 'left', W);
    for (let i = 0; i < Math.min(12, cost); i++) { ctx.fillStyle = i < d ? ab.color : 'rgba(255,255,255,0.14)'; this.iPara(ctx, bx + sz + 10 * s + i * 7 * s, by + 15 * s, 5 * s, 6 * s, 2 * s); ctx.fill(); }
    this.iText(ctx, `TAP ${Input.label('ability')} · HOLD: CHOOSE`, bx + sz + 10 * s + Math.min(12, cost) * 7 * s + 8 * s, by + 18 * s, `600 ${9.5 * s}px ${RJ}`, 'rgba(246,236,232,0.55)', 'left', W);
    ctx.restore();
  },
  // ── bottom right, Vee's: her blade. The parry streak, its tier, the way to the next; the Wall; a tier bursts out in brackets ──
  iBlade(ctx, W, H, s, dt, boot) {
    const pal = this.pal(), st = Combat.streak, tier = Combat.tier, now = Time.real, w = 230 * s, x = W - 34 * s - w + (1 - Ease.outCubic(boot)) * 70 * s, y = H - 104 * s, tc = tier > 0 ? tierColor(tier, 72) : pal.main;
    ctx.save(); ctx.globalAlpha = boot; this.iFrame(ctx, x - 10 * s, y - 16 * s, w + 20 * s, 86 * s, s, tc);
    ctx.textBaseline = 'alphabetic'; this.iText(ctx, pal.blade, x + 4 * s, y, `700 ${11 * s}px ${RJ}`, pal.main, 'left', W); this.iText(ctx, 'PARRY STREAK', x + w, y, `600 ${10.5 * s}px ${RJ}`, 'rgba(246,236,232,0.6)', 'right', W);
    const pop = 1 + this.streakPop * 0.5, broken = this.broken && st === 0;
    ctx.save(); ctx.translate(x + w, y + 38 * s); ctx.scale(pop, pop); if (broken) { const q = clamp01((this.broken.t - 0.6) / 0.4); ctx.globalAlpha = boot * (1 - q) * (q > 0 && Math.random() < 0.3 ? 0.3 : 1); ctx.translate((q > 0 ? (Math.random() - 0.5) * 10 * s : 0), 0); } this.iText(ctx, broken ? `${this.broken.n}` : `${st}`, 0, 0, `700 ${40 * s}px ${RJ}`, broken ? '#ff3048' : tier > 0 ? tierColor(tier, 80) : pal.text, 'right', W, 1.4); ctx.restore();
    if (broken) { ctx.globalAlpha = boot * (1 - this.broken.t); this.iChip(ctx, 'STREAK LOST', x + 4 * s, y + 24 * s, s, '#ff3048', '#000', 'left', 11); ctx.globalAlpha = boot; }
    else if (tier > 0) this.iChip(ctx, tierName(tier).toUpperCase(), x + 4 * s, y + 24 * s, s, tc, '#000', 'left', 11);
    const c = this.cv; if (broken && !c.ibBroke) { c.ibBroke = 1; c.istf = 0; } else if (!broken) c.ibBroke = 0; // a lost streak doesn't drain: it shatters (below)
    const next = tierThreshold(tier + 1), prev = tier > 0 ? tierThreshold(tier) : 0, f = this.tw('istf', clamp01((st - prev) / (next - prev)), dt, 10); if (st > 0) { c.ibLast = f; c.ibCol = tc; }
    this.iCellsRow(ctx, x + 4 * s, y + 48 * s, w - 4 * s, 6 * s, 15, s, (i) => ({ q: clamp01(f * 15 - i), t: 0, col: tc, trail: tc, back: 'rgba(255,255,255,0.08)' }));
    if (broken && c.ibLast > 0) { // the cells it had break off the row, the last first, flicker red and fall apart (2026-10-10: "how the parry stacks fall off")
      const cw = (w - 4 * s - 28 * s) / 15, n = Math.ceil(c.ibLast * 15), u = this.broken.t;
      for (let i = 0; i < n; i++) { const ui = clamp01((u - (n - 1 - i) * 0.025) / 0.55); if (ui >= 1) continue; const cx = x + 4 * s + i * (cw + 2 * s), sd = Math.sin(i * 12.9898) * 0.5 + 0.5, dy = ui * ui * 34 * s, dx = (sd - 0.5) * 18 * s * ui;
        ctx.save(); ctx.globalAlpha = boot * (1 - ui) * (ui > 0.15 && Math.random() < 0.25 ? 0.3 : 1); ctx.translate(cx + cw / 2 + dx, y + 51 * s + dy); ctx.rotate((sd - 0.5) * 1.6 * ui);
        if (ui < 0.2) { ctx.fillStyle = i % 2 ? '#ffffff' : (c.ibCol || tc); this.iPara(ctx, -cw / 2, -3 * s, cw, 6 * s, 2 * s); ctx.fill(); } else { ctx.fillStyle = '#ff3048'; for (let b = 0; b < 3; b++) ctx.fillRect(-cw / 2 + b * cw / 3 + (b - 1) * ui * 5 * s, -2 * s + (b % 2) * ui * 4 * s, cw / 3 - 1 * s, 3 * s); }
        ctx.restore(); }
    }
    this.iText(ctx, `${next - st} TO ${(tier + 1 <= this.seenTiers ? tierName(tier + 1) : '???').toUpperCase()}`, x + w, y + 66 * s, `600 ${9.5 * s}px ${RJ}`, 'rgba(246,236,232,0.55)', 'right', W);
    if (Combat.flow.active && Combat.flow.count > 0) { const wn = this.num('iwall', Combat.flow.count, dt, 18); ctx.save(); ctx.translate(x + 4 * s, y + 66 * s); ctx.scale(1 + wn.k * 0.22, 1 + wn.k * 0.22); this.iChip(ctx, `THE WALL ×${Combat.flow.count}`, 0, 0, s, wn.k > 0.4 ? '#ffffff' : '#8ff4ff', '#000', 'left', 10); ctx.restore(); }
    { const u = (now - this.anim.tierAt) / 0.5; if (u >= 0 && u < 1) { ctx.strokeStyle = tc; ctx.globalAlpha = boot * (1 - u); ctx.lineWidth = (3 - 2 * u) * s; const e = Ease.outCubic(u), cx = x + w / 2, cy = y + 30 * s, bw = w / 2 + e * 60 * s, bh = 44 * s + e * 30 * s, L = 14 * s; ctx.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(cx + sx * bw, cy + sy * (bh - L)); ctx.lineTo(cx + sx * bw, cy + sy * bh); ctx.lineTo(cx + sx * (bw - L), cy + sy * bh); } ctx.stroke(); } } // a tier: brackets burst out
    ctx.restore();
  },
  // ── bottom right, Clyde's: his gun. Its form, the ladder of forms with his rung on it, the magazine, the reload's gold, the streak ──
  iGun(ctx, W, H, s, dt, boot) {
    const P = Player, G = P.gun, pal = this.pal(); if (!G || typeof GUN_LADDER === 'undefined') return this.iBlade(ctx, W, H, s, dt, boot);
    const S = GUN_LADDER[G.ladder] || {}, rungs = Gun.rungs(P), i = rungs.indexOf(G.ladder), top = Tune.get('gunTop'), w = 250 * s, x = W - 34 * s - w + (1 - Ease.outCubic(boot)) * 70 * s, y = H - 112 * s, fc = S.color || pal.main;
    ctx.save(); ctx.globalAlpha = boot; this.iFrame(ctx, x - 10 * s, y - 16 * s, w + 20 * s, 96 * s, s, fc);
    const nm = this.num('ifn', i, dt, 30); ctx.textBaseline = 'alphabetic';
    ctx.save(); ctx.translate(x + 4 * s, y + 2 * s); ctx.scale(1 + nm.k * 0.25, 1 + nm.k * 0.25); this.iText(ctx, S.name || 'GUN', 0, 0, `700 ${15 * s}px ${RJ}`, nm.k > 0.1 ? '#ffffff' : fc, 'left', W); ctx.restore();
    this.iText(ctx, `RUNG ${G.level}`, x + w, y + 2 * s, `600 ${10.5 * s}px ${RJ}`, 'rgba(230,246,255,0.6)', 'right', W);
    { // the ladder: each form's band, his rung on it
      const bx = x + 4 * s, bw = w - 4 * s, by = y + 12 * s, lv = this.tw('ilv', G.level, dt, 8);
      rungs.forEach((k, j) => { const a = j ? Tune.get(GUN_LADDER[k].at) : 0, b = rungs[j + 1] ? Tune.get(GUN_LADDER[rungs[j + 1]].at) : top, x0 = bx + bw * a / top, x1 = bx + bw * b / top, on = j <= i; ctx.fillStyle = 'rgba(255,255,255,0.08)'; this.iPara(ctx, x0, by, x1 - x0 - 3 * s, 6 * s, 2 * s); ctx.fill(); const q = clamp01((lv - a) / (b - a)); if (q > 0) { ctx.fillStyle = GUN_LADDER[k].color; ctx.globalAlpha = boot * (on ? 1 : 0.4); this.iPara(ctx, x0, by, (x1 - x0 - 3 * s) * q, 6 * s, 2 * s); ctx.fill(); ctx.globalAlpha = boot; } });
    }
    { // the magazine: the count, big; shells as marks (past its size in gold); the reload's bar with its gold window
      const mag = S.mag || 1, am = this.num('iam', G.ammo, dt, 30), low = G.ammo <= Math.ceil(mag / 4);
      ctx.save(); ctx.translate(x + w, y + 52 * s); ctx.scale(1 + (am.dir < 0 ? am.k * 0.18 : am.k * 0.3), 1 + (am.dir < 0 ? am.k * 0.18 : am.k * 0.3)); this.iText(ctx, am.str, 0, 0, `700 ${34 * s}px ${RJ}`, G.ammo === 0 ? '#ff4f7a' : low ? mixHex(pal.text, '#ff4f7a', 0.5 + 0.5 * Math.sin(Time.real * 8)) : pal.text, 'right', W, 1.4); ctx.restore();
      this.iText(ctx, `/ ${mag}`, x + w - 48 * s, y + 52 * s, `600 ${11 * s}px ${RJ}`, 'rgba(230,246,255,0.55)', 'right', W);
      const n = Math.min(16, Math.max(mag, G.ammo)); for (let k = 0; k < n; k++) { ctx.fillStyle = k < G.ammo ? (k >= mag ? pal.weight : pal.text) : 'rgba(255,255,255,0.12)'; this.iPara(ctx, x + 4 * s + k * 9 * s, y + 34 * s, 6 * s, 14 * s, 2 * s); ctx.fill(); }
      if (G.rel > 0) { const u = 1 - G.rel / G.relDur, bx = x + 4 * s, bw = 130 * s, by = y + 56 * s; ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(bx, by, bw, 5 * s); if (!G.tried) { ctx.fillStyle = pal.weight; ctx.fillRect(bx + bw * GUN.SWEET[0], by, bw * (GUN.SWEET[1] - GUN.SWEET[0]), 5 * s); } ctx.fillStyle = '#ffffff'; ctx.fillRect(bx + bw * u - 1 * s, by - 4 * s, 2 * s, 13 * s); this.iText(ctx, `RELOADING · ${Input.label('reload')} IN THE GOLD`, bx, by - 4 * s, `600 ${9.5 * s}px ${RJ}`, pal.weight, 'left', W); }
    }
    const st = Combat.streak, tier = Combat.tier; this.iText(ctx, `STREAK ${st}${tier > 0 ? ' · ' + tierName(tier).toUpperCase() : ''}`, x + 4 * s, y + 76 * s, `600 ${10.5 * s}px ${RJ}`, tier > 0 ? tierColor(tier, 75) : 'rgba(230,246,255,0.6)', 'left', W);
    ctx.restore();
  },
  // ── what still drew in the old styles under the implant (2026-10-10, the user: "I still do see remnants of the previous UI in some
  // animations like how the parry stacks fall off or comeback, it's still not fully redone") ──
  // a word over the fight (PAID, a tier's name, OPEN, THE WALL ×12): a chip on the lens that wipes open from its left, the letters decoding
  // in behind a glitch character, the red and cyan settling; it lifts a little and holds; it leaves by collapsing into its right edge
  iWorldText(ctx, t, p, s, W) {
    const age = t.max - t.life, out = clamp01(t.life / 0.22), inK = Ease.outCubic(clamp01(age / 0.14)), px = Math.max(11, t.size * 0.78) * s, str = String(t.str).toUpperCase();
    const n = Math.min(str.length, Math.floor(age * 75) + 1), G = '#%&01<>/|=+*', shown = n < str.length ? str.slice(0, n) + G[Math.floor(age * 40 + t.seed) % G.length] : str;
    ctx.save(); ctx.font = `700 ${px}px ${RJ}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${px * 0.08}px`; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(str).width, w = tw + px * 0.9, h = px * 1.3, x0 = p[0] - w / 2, y = p[1] - Ease.outCubic(clamp01(age / 0.45)) * 16 * s, L = x0 + w * (1 - out), R = x0 + w * inK;
    if (R - L < 1) { ctx.restore(); return; }
    ctx.beginPath(); ctx.rect(L - 6 * s, y - h, R - L + 12 * s, h * 2); ctx.clip(); ctx.globalAlpha = age < 0.12 && Math.random() < 0.3 ? 0.55 : 1;
    ctx.fillStyle = 'rgba(2,2,5,0.62)'; this.iPara(ctx, x0, y - h / 2, w, h, 4 * s); ctx.fill(); ctx.fillStyle = t.color; ctx.fillRect(L, y - h / 2, 2.5 * s, h);
    const sp = (1 - clamp01(age / 0.25)) * 7 * s + this.anim.hurtT * 3 * s; ctx.textAlign = 'left'; const tx = x0 + px * 0.45;
    if (sp > 0.4) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,40,72,0.55)'; ctx.fillText(shown, tx - sp, y + 1 * s); ctx.fillStyle = 'rgba(40,216,255,0.5)'; ctx.fillText(shown, tx + sp, y + 1 * s); ctx.globalCompositeOperation = 'source-over'; }
    ctx.fillStyle = t.color; ctx.fillText(shown, tx, y + 1 * s); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.restore();
  },
  // which Counter's stretch a Weight cell belongs to, in its colour
  iBand(i) { for (const f of ['release', 'kagura', 'thunder', 'star']) if (i < COUNTER_FORMS[f].debt) return FORM_COL[f]; return FORM_COL.star; },
  // Weight leaving the meter: spent, the cells stream back into you (they become the Counter), the last first; lost to a hit, they break
  // off red and fall apart
  iSpent(ctx, f, s, now, hero) {
    const tt = now - f.t - Math.min(0.2, (f.k || 0) * 0.012); if (tt < 0) return; const u = tt / 0.48; if (u >= 1) return; ctx.save();
    if (f.loss || !hero) {
      const x = f.x + f.vx * tt * 0.5, y = f.y + f.vy * tt * 0.3 + 520 * s * tt * tt, a = 1 - u; ctx.globalAlpha = a * (Math.random() < 0.2 ? 0.35 : 1); ctx.translate(x, y); ctx.rotate(f.vr * tt * 0.4);
      if (u < 0.25) { ctx.fillStyle = u < 0.08 ? '#ffffff' : '#ff3048'; this.iPara(ctx, -4.5 * s, -7.5 * s, 9 * s, 15 * s, 4 * s); ctx.fill(); }
      else { ctx.fillStyle = '#ff3048'; for (let b = 0; b < 3; b++) ctx.fillRect((b - 1) * 4 * s * (1 + u * 3), (b % 2 ? 1 : -1) * 4 * s * u - 2 * s, 3 * s, 4 * s); }
    } else {
      const e = Ease.inOutCubic(u), o = 1 - e, mx = (f.x + hero[0]) / 2 + (f.vx / s) * 0.8 * s, my = Math.min(f.y, hero[1]) - 80 * s, col = this.iBand(f.i || 0);
      for (let k = 0; k < 5; k++) { const q = Ease.inOutCubic(Math.max(0, u - k * 0.035)), r = 1 - q, px = r * r * f.x + 2 * r * q * mx + q * q * hero[0], py = r * r * f.y + 2 * r * q * my + q * q * hero[1]; ctx.globalAlpha = (1 - k / 5) * (1 - u * 0.5); ctx.fillStyle = k ? col : '#ffffff'; const rr = (3.6 - k * 0.55) * s; ctx.fillRect(px - rr / 2, py - rr / 2, rr, rr); }
    }
    ctx.restore();
  },
  // the tutorial's caption: a lens panel that opens from its middle, the words decoding in, the sub under them in the Weight's colour
  iPrompt(ctx, c, W, a) {
    const pal = this.pal(), y = Game.banner ? Math.max(250 * U, ctx.canvas.height * 0.33 + 64 * U) : 250 * U, n = Math.min(c.text.length, Math.floor(c.t * 80) + 1), G = '#%&01<>/|=+*', shown = n < c.text.length ? c.text.slice(0, n) + G[Math.floor(c.t * 40) % G.length] : c.text;
    ctx.save(); ctx.globalAlpha = a; ctx.textBaseline = 'middle'; ctx.font = `600 ${20 * U}px ${RJ}`; const tw = ctx.measureText(c.text).width; ctx.font = `700 ${12 * U}px ${RJ}`; const sw = c.sub ? ctx.measureText(c.sub.toUpperCase()).width : 0;
    const w = Math.max(tw, sw) + 56 * U, h = c.sub ? 62 * U : 40 * U, open = Ease.outCubic(clamp01(c.t / 0.22)), x = W / 2 - w / 2;
    ctx.beginPath(); ctx.rect(W / 2 - (w / 2 + 12 * U) * open, y - 40 * U, (w + 24 * U) * open, h + 60 * U); ctx.clip();
    this.iFrame(ctx, x, y - 20 * U, w, h, U, pal.main); this.iText(ctx, shown, W / 2, y, `600 ${20 * U}px ${RJ}`, pal.text, 'center', W);
    if (c.sub && n >= c.text.length) this.iText(ctx, c.sub.toUpperCase(), W / 2, y + 24 * U, `700 ${12 * U}px ${RJ}`, pal.weight, 'center', W);
    ctx.restore();
  },
  // who your blade is pointed at: corner brackets in your colour that snap in from wide when it changes, and breathe while held
  iTarget(ctx, tg, x0, y0, x1, y1, s) {
    const c = this.cv, now = Time.real; if (c.itg !== tg) { c.itg = tg; c.itgAt = now; } const u = Ease.outCubic(clamp01((now - c.itgAt) / 0.18)), g = (1 - u) * 22 * s + Math.sin(now * 4) * 1.5 * s, L = Math.min(14 * s, (y1 - y0) * 0.18);
    ctx.save(); ctx.strokeStyle = this.pal().main; ctx.globalAlpha = 0.45 + 0.4 * u; ctx.lineWidth = 1.6 * s; ctx.beginPath(); x0 -= g; x1 += g; y0 -= g; y1 += g;
    ctx.moveTo(x0, y0 + L); ctx.lineTo(x0, y0); ctx.lineTo(x0 + L, y0); ctx.moveTo(x1 - L, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + L);
    ctx.moveTo(x0, y1 - L); ctx.lineTo(x0, y1); ctx.lineTo(x0 + L, y1); ctx.moveTo(x1 - L, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - L); ctx.stroke(); ctx.restore();
  },
  // a threat off the screen: a double chevron on the edge (gold for a heavy blow), pulsing out toward it (drawn already turned toward it)
  iEdge(ctx, heavy, a, s) {
    const col = heavy ? '#ffcf5a' : this.pal().main, ph = (Time.real * 3) % 1; ctx.strokeStyle = col; ctx.lineWidth = 3 * s; ctx.lineJoin = 'miter';
    for (let k = 0; k < 2; k++) { const o = (k * 9 + ph * 6) * s; ctx.globalAlpha = a * (k ? 1 - ph * 0.6 : 0.5); ctx.beginPath(); ctx.moveTo(-8 * s + o, -14 * s); ctx.lineTo(6 * s + o, 0); ctx.lineTo(-8 * s + o, 14 * s); ctx.stroke(); }
    ctx.globalAlpha = 1;
  },
  // over you: the parry locked out (rust) as a ring of segments filling back; the gather's level as a chip that pops each level
  iOver(ctx, p, s, kind, v) {
    ctx.save();
    if (kind === 'rust') { const n = 12, f = clamp01(v), fl = Player.rustFlash; for (let i = 0; i < n; i++) { const a0 = -Math.PI / 2 + i * TAU / n + 0.06, on = i / n < f; ctx.strokeStyle = on ? (fl > 0.2 ? '#ffffff' : '#9aa6c8') : 'rgba(255,255,255,0.12)'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(p[0], p[1], 11 * s, a0, a0 + TAU / n - 0.12); ctx.stroke(); } }
    else { const pop = Math.max(0, 1 - this.gatherLT * 4), col = this.iBand(Math.max(0, Combat.debt - 1)); ctx.translate(p[0], p[1]); ctx.scale(1 + pop * 0.4, 1 + pop * 0.4); this.iChip(ctx, `LV ${v}`, 0, 0, s, pop > 0.5 ? '#ffffff' : col, '#000', 'center', 15); }
    ctx.restore();
  },
  // notifications (Weight lost, a charge broken, need more Weight): they slide in on the right, glitch in, and go
  iNotes(ctx, W, H, s) {
    const pal = this.pal(); this.notes.forEach((n, i) => { const inK = Ease.outCubic(clamp01(n.t / 0.18)), out = clamp01(n.end ? (n.end - n.t) * 5 : 2 - n.t), x = W - 34 * s + (1 - inK) * 120 * s, y = H * 0.42 + i * 30 * s; ctx.save(); ctx.globalAlpha = out * inK; ctx.font = `700 ${12 * s}px ${RJ}`; const w = ctx.measureText(n.text).width + 24 * s; this.iFrame(ctx, x - w, y - 12 * s, w, 22 * s, s, n.color === COL.red ? '#ff4f7a' : pal.main); ctx.textBaseline = 'middle'; const gl = n.t < 0.12 ? (Math.random() - 0.5) * 8 * s : 0; this.iText(ctx, n.text, x - 12 * s + gl, y - 1 * s, `700 ${12 * s}px ${RJ}`, n.color === COL.red ? '#ff6a8a' : pal.text, 'right', W); ctx.restore(); });
  },
  // the wave banner: two rules shoot out, the words land split and settle
  iBanner(ctx, b, W, H, s) {
    // the story's cards are quiet (the user, 2026-11-21: "tacky text everywhere ... anything but subtle"): a place's name low on the left, in
    // its own case, its over-line small above it, fading in and out; no scrim, no rules, no split. The arcade's and the Playground's keep theirs
    if (Game.mode === 'campaign' && !b.loud) { const a = b.hold ? Math.min(1, b.t * 1.2) : Math.max(0, Math.min(1, b.t * 1.4, (2.4 - b.t) * 1.4)), x = 44 * s, y = H * 0.8; ctx.save(); ctx.globalAlpha = a * 0.85; ctx.textBaseline = 'alphabetic';
      if (b.over) { if ('letterSpacing' in ctx) ctx.letterSpacing = `${2 * s}px`; this.iText(ctx, String(b.over), x, y - 26 * s, `600 ${10 * s}px ${RJ}`, 'rgba(244,239,228,0.6)', 'left', W); }
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${1.5 * s}px`; this.iText(ctx, String(b.text), x, y, `600 ${22 * s}px ${RJ}`, '#f4efe4', 'left', W); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.restore(); return; }
    const pal = this.pal(), a = b.hold ? Math.min(1, b.t * 2) : Math.min(1, b.t * 3, (2.4 - b.t) * 2), y = H * 0.33; ctx.save(); ctx.globalAlpha = a; ctx.textBaseline = 'middle';
    // the rules stop a letter short of the title (HQ, 2026-10-29: through a long name, "HOME & THE GARAGE", they read as a strikethrough); the kicker sized and lit to read at a glance
    ctx.font = `700 ${50 * s}px ${RJ}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${6 * s}px`; const gap = Math.max(70 * s, ctx.measureText(String(b.text).toUpperCase()).width / 2 + 30 * s); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    // a soft dark scrim behind the words (HQ, 2026-10-29: the kicker ran into the garage's own sign behind it), black at its middle (2026-10-31: at 0.86
    // the wall's OFF THIS ROCK still read through the over-line at 20:40): whatever the world has there never fights the card
    { const sw = gap + 150 * s, g = ctx.createLinearGradient(W / 2 - sw, 0, W / 2 + sw, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.2, 'rgba(0,0,0,1)'); g.addColorStop(0.8, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(W / 2 - sw, y - 62 * s, sw * 2, 104 * s); }
    const rw = Math.min(W * 0.32, 340 * s, Math.max(0, W / 2 - gap - 12 * s)) * Ease.outCubic(clamp01(b.t / 0.35)); ctx.fillStyle = pal.main; ctx.fillRect(W / 2 - rw - gap, y, rw, 2 * s); ctx.fillRect(W / 2 + gap, y, rw, 2 * s);
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${3 * s}px`; this.iText(ctx, (b.over || `WAVE ${String(b.n).padStart(2, '0')}`).toUpperCase(), W / 2, y - 40 * s, `700 ${18 * s}px ${RJ}`, '#ffd2c4', 'center', W); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    const split = Math.max(0, 1 - b.t / 0.4) * 14 * s; ctx.font = `700 ${50 * s}px ${RJ}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${6 * s}px`; ctx.textAlign = 'center';
    if (split > 0.5) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,40,72,0.6)'; ctx.fillText(String(b.text).toUpperCase(), W / 2 - split, y + 6 * s); ctx.fillStyle = 'rgba(40,216,255,0.55)'; ctx.fillText(String(b.text).toUpperCase(), W / 2 + split, y + 6 * s); ctx.globalCompositeOperation = 'source-over'; }
    ctx.fillStyle = pal.text; ctx.fillText(String(b.text).toUpperCase(), W / 2, y + 6 * s); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.restore();
  },
  // the arcade's boss: its name on a chip, a long skewed bar of cells (white where it just lost), the cells it has left counted down
  iBoss(ctx, b, name, W, s) {
    const n = 40, bw = Math.min(W * 0.46, 460 * s), bx = W / 2 - bw / 2, by = 64 * s, f = clamp01(b.hp / b.maxHp), sh = b.iBoss ?? f; b.iBoss = sh + (f - sh) * 0.06; const low = f < 0.3;
    ctx.save(); this.iChip(ctx, String(name).toUpperCase(), bx, by - 14 * s, s, low && Math.sin(Time.real * 10) > 0 ? '#ffffff' : '#ff3a50', '#000', 'left', 11);
    this.iText(ctx, `${Math.ceil(f * 100)}%`, bx + bw, by - 12 * s, `700 ${12 * s}px ${RJ}`, low ? '#ff3a50' : '#f4e2b0', 'right', W);
    this.iCellsRow(ctx, bx, by, bw, 7 * s, n, s, (i) => ({ q: clamp01(f * n - i), t: clamp01(b.iBoss * n - i), col: low ? '#ff3a50' : '#f4e2b0', trail: 'rgba(255,255,255,0.8)', back: 'rgba(255,58,80,0.12)' })); ctx.restore();
  },
  // the arcade's tally at a wave's end: a lens panel sliding in, its lines printing one by one, the bonus counting up and landing on a chip
  iTally(ctx, c, W, H, s) {
    const pal = this.pal(), a = Math.min(1, (2.6 - c.t) * 2), inK = Ease.outCubic(clamp01(c.t / 0.25)), w = 300 * s, h = (40 + c.lines.length * 18) * s, x = W - 34 * s - w + (1 - inK) * 120 * s, y = H * 0.55; // (under the notes, which sit at 0.42)
    ctx.save(); ctx.globalAlpha = a * inK; this.iFrame(ctx, x - 10 * s, y - 20 * s, w + 20 * s, h + 18 * s, s, '#ffcf5a'); ctx.textBaseline = 'middle';
    c.lines.forEach(([k, v], i) => { const u = clamp01((c.t - 0.2 - i * 0.09) / 0.12); if (u <= 0) return; ctx.globalAlpha = a * u; const gold = k === 'UNTOUCHED' || k === 'SWIFT';
      this.iText(ctx, String(k).toUpperCase(), x, y + i * 18 * s, `600 ${11.5 * s}px ${RJ}`, gold ? '#ffcf5a' : 'rgba(246,236,232,0.75)', 'left', W); this.iText(ctx, String(v), x + w, y + i * 18 * s, `700 ${12 * s}px ${RJ}`, gold ? '#ffcf5a' : pal.text, 'right', W); });
    const u = clamp01((c.t - 0.3 - c.lines.length * 0.09) / 0.5), v = Math.round(c.bonus * Ease.outCubic(u)), land = u >= 1 ? Math.max(0, 1 - (c.t - 0.8 - c.lines.length * 0.09) * 4) : 0;
    if (u > 0) { ctx.globalAlpha = a; ctx.save(); ctx.translate(x + w, y + (c.lines.length * 18 + 8) * s); ctx.scale(1 + land * 0.25, 1 + land * 0.25); this.iChip(ctx, `+${v.toLocaleString('en-US')}`, 0, 0, s, land > 0.4 ? '#ffffff' : '#ffcf5a', '#000', 'right', 15); ctx.restore(); }
    ctx.restore();
  },
  // an enemy's bar, over its head: its kind, a skewed bar (white where it just lost), its posture as pips
  iEnemy(ctx, e, p, s) {
    const w = 52 * s * e.scale, x = p[0] - w / 2, y = p[1], a = clamp01(e.shownHpT); ctx.save(); ctx.globalAlpha = a; ctx.textBaseline = 'alphabetic';
    ctx.font = `700 ${9.5 * s}px ${RJ}`; ctx.textAlign = 'left'; ctx.fillStyle = e.elite ? '#ffcf5a' : 'rgba(255,214,218,0.85)'; ctx.fillText(`${String(e.type).toUpperCase()}${e.elite ? ' · ELITE' : ''}`, x, y - 4 * s);
    const f = clamp01(e.hp / e.maxHp), sh = e.iShown ?? f; e.iShown = sh + (f - sh) * 0.08; ctx.fillStyle = 'rgba(0,0,0,0.55)'; this.iPara(ctx, x - 1, y - 1, w + 2, 6 * s, 2 * s); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; this.iPara(ctx, x, y, w * e.iShown, 4 * s, 1.5 * s); ctx.fill(); ctx.fillStyle = '#ff3a50'; this.iPara(ctx, x, y, w * f, 4 * s, 1.5 * s); ctx.fill();
    for (let i = 0; i < e.postureMax; i++) { ctx.fillStyle = i < Math.floor(e.posture) ? '#ffcf5a' : 'rgba(255,255,255,0.2)'; this.iPara(ctx, x + i * 8 * s, y + 7 * s, 6 * s, 3 * s, 1 * s); ctx.fill(); }
    ctx.restore();
  },
}));
