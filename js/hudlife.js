'use strict';
// ─── Counterstance · the implant's life (CS-202, 2026-10-10) ────────────────────────────────────────────────────────────────────────────────
// The user picked five of the pitched ideas ("I like ideas 2, 3, 5, 6, 7"; "Go for it!"): the HUD is the implant, so it lives what you live.
//   2 it takes damage: under 40% health its decoration breaks (frames lose edges, labels corrupt, the radar drops out); a heal repairs it
//     with a scan. What you need to read (your health, Weight, the ready Counter, every number) never corrupts. Settings → HUD damage.
//   3 two implants linked (co-op): your partner's panel under yours, a cable between them carrying data each way, and both heartbeats on
//     one strip; close together they fall into step, and IN STEP runs a pulse down the cable. When they're down the cable breaks and their
//     static bleeds into your HUD until they're up; when you're down your trace goes flat while theirs keeps beating.
//   5 it breathes on the beat: the frames' edges, the radar's sweep and the Weight's cells keep the combat pulse's time (96 BPM, locked to
//     audio.js's pulse when it reports it). Only light moves; never a number, never input (rule 6). Settings → HUD on the beat.
//   6 a Counter clears the screen: the panels slide off for it, its name types out big, a hair of health stays; a hit brings your health
//     panel straight back; after, the HUD reboots panel by panel. Settings → Counters clear the HUD.
//   7 death is a flatline: the trace across the screen, two last beats and then flat, SIGNAL LOST; the crash log reads as the implant's
//     (shell.js) and the next run boots the panels one by one.
const PINK_L = '#ff8fb0';
Object.defineProperties(HUD, Object.getOwnPropertyDescriptors({
  life: { dmg: 0, beat: 0, beatN: 0, phase: 0, clearAt: -9, endAt: -9, clearing: false, form: null, repairAt: -9, hpPrev: 100, stepSeen: 0, stepAt: -9, hbMe: 0, hbThem: 0.4, downK: 0 },
  get iDmg() { return this.life.dmg; },
  // the beat: the pulse's own clock when audio.js reports it (pulseClock) and it's running (it only schedules in a fight), else 96 BPM
  // on the real clock
  iBeatClock() {
    const pc = typeof Sound !== 'undefined' && Sound.pulseClock && Sound.ctx ? Sound.pulseClock() : null;
    if (pc && pc.beat > 0 && pc.at > Sound.ctx.currentTime - 0.5) { const q = pc.beat / 4, T = Sound.ctx.currentTime, j = Math.max(0, Math.ceil((pc.at - T) / q)), idx = pc.step - j, ts = pc.at - j * q, b0 = ts - (((idx % 4) + 4) % 4) * q; return { n: Math.floor(idx / 4), ph: clamp01((T - b0) / pc.beat) }; }
    const B = 60 / 96, t = Time.real / B; return { n: Math.floor(t), ph: t % 1 };
  },
  // everything the panels read, once a frame (iDraw calls it)
  iLife(dt) {
    const L = this.life, P = Player, now = Time.real, mh = P.maxHp || 100, hp = Math.max(0, P.hp);
    L.dmg = this.tw('ldmg', Settings.get('hudDamage') && P.state !== 'dead' ? clamp01((0.4 - hp / mh) / 0.4) : 0, dt, 4);
    if (hp > L.hpPrev + 0.5 && L.dmg > 0.03) L.repairAt = now; L.hpPrev = hp;
    const b = this.iBeatClock(); L.beatN = b.n; L.phase = b.ph; L.beat = Settings.get('hudBeat') ? Math.exp(-b.ph * 5) : 0;
    const on = Settings.get('hudClear') && !!(Game.release || P.state === 'release');
    if (on && !L.clearing) { L.clearing = true; L.clearAt = now; L.form = (Game.release && Game.release.form) || 'release'; } else if (!on && L.clearing) { L.clearing = false; L.endAt = now; }
    // the heartbeats: yours quickens with the fight and with what you've lost; theirs from their health; close together they fall into step
    const net = typeof Partner !== 'undefined' && Partner.here ? Partner.net : null, theirHp = net ? clamp01((net.hp ?? 100) / (net.mhp || 100)) : 1, down = !!(net && Partner.state === 'dead');
    const bpmMe = P.state === 'dead' ? 0 : 66 + 46 * (1 - hp / mh) + 4 * Combat.tier, bpmThem = down ? 0 : 66 + 46 * (1 - theirHp), linked = this.iLinked();
    L.hbMe = (L.hbMe + dt * bpmMe / 60) % 1;
    if (linked) { let d = L.hbMe - L.hbThem; d -= Math.round(d); L.hbThem += d * Math.min(1, dt * 1.6); }
    L.hbThem = (((L.hbThem + dt * (linked ? bpmMe : bpmThem) / 60) % 1) + 1) % 1;
    L.downK = this.tw('ldown', down ? 1 : 0, dt, 5);
    if (typeof Net !== 'undefined' && Net.stepAt && Net.stepAt !== L.stepSeen) { L.stepSeen = Net.stepAt; L.stepAt = now; }
  },
  iLinked() { if (typeof Partner === 'undefined' || !Partner.here || Partner.state === 'dead' || Player.state === 'dead') return false; return Math.hypot(Partner.x - Player.x, Partner.z - Player.z) < 12; },
  // how far a panel has gone for a Counter (0 here, 1 gone): they leave a breath apart, come back slower, one by one; a hit brings the
  // vitals (i 0) straight back
  iClearK(i) {
    const L = this.life, now = Time.real;
    if (i === 0 && this.anim.hurtChunk && now - this.anim.hurtChunk[2] < 1.6) return 0;
    if (L.clearing) return Ease.inCubic(clamp01((now - L.clearAt - i * 0.05) / 0.22));
    return 1 - Ease.outCubic(clamp01((now - L.endAt - 0.1 - i * 0.12) / 0.3));
  },
  // a label, corrupted as the implant breaks (only words: anything with a digit in it is something you read, and stays whole)
  iCorrupt(str) {
    const k = this.life.dmg; if (k < 0.05 || /\d/.test(str)) return str; const G = '#%&01<>/|=+*▓░', f = Math.floor(Time.real * 12); let out = '';
    for (let i = 0; i < str.length; i++) { const r = Math.abs(Math.sin((i + 1) * 12.9898 + f * 78.233 + str.length) * 43758.5453) % 1; out += str[i] !== ' ' && r < k * 0.32 ? G[Math.floor(r * 997) % G.length] : str[i]; }
    return out;
  },
  // ── over the panels, after them: the damage, the repair, the partner's static, the Counter's name, the reboot ──
  iLifeOver(ctx, W, H, s) {
    const L = this.life, now = Time.real, pal = this.pal(), fl = Math.min(1, Settings.get('flashes') + 0.3);
    if (L.dmg > 0.03) { // dead blocks over the panels, a slice of the lens shoved sideways now and then
      const k = L.dmg, f = Math.floor(now * 9), rnd = (i) => Math.abs(Math.sin(i * 91.7 + f * 12.3) * 9973.1) % 1, zones = [[24, 20, 360, 92], [W / s - 300, 20, 280, 120], [24, H / s - 120, 300, 110], [W / s - 280, H / s - 130, 260, 120]];
      for (let i = 0; i < Math.round(k * 10); i++) { const z = zones[i % 4], x = (z[0] + rnd(i) * z[2]) * s, y = (z[1] + rnd(i + 50) * z[3]) * s, w = (6 + rnd(i + 9) * 40) * s, h = (2 + rnd(i + 3) * 7) * s; ctx.fillStyle = rnd(i + 7) < 0.6 ? 'rgba(0,0,0,0.75)' : `rgba(255,40,72,${0.35 * fl})`; ctx.fillRect(x, y, w, h); }
      if (rnd(999) < k * 0.35) { const y = rnd(5) * H, h = (8 + rnd(6) * 30) * s, dx = (rnd(8) - 0.5) * 30 * s; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(ctx.canvas, 0, y, ctx.canvas.width, h, dx, y, ctx.canvas.width, h); ctx.restore(); }
    }
    { const u = (now - L.repairAt) / 0.55; if (u >= 0 && u < 1) { const y = H * Ease.inOutCubic(u), g = ctx.createLinearGradient(0, y - 60 * s, 0, y); g.addColorStop(0, 'rgba(159,255,200,0)'); g.addColorStop(1, `rgba(159,255,200,${0.16 * (1 - u)})`); ctx.fillStyle = g; ctx.fillRect(0, y - 60 * s, W, 60 * s); ctx.fillStyle = `rgba(200,255,225,${0.7 * (1 - u)})`; ctx.fillRect(0, y, W, 1.5 * s); } } // a heal repairs it: a scan down the lens
    if (L.downK > 0.02) { // your partner's down: their signal's static bleeds into yours, breathing with their revive
      const k = L.downK * fl, f = Math.floor(now * 20); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) { const r = (j) => Math.abs(Math.sin((i + 1) * 37.1 + f * 7.7 + j * 3.1) * 4373.3) % 1, y = r(1) * H, x = r(2) < 0.5 ? r(3) * W * 0.22 : W - r(3) * W * 0.22; ctx.fillStyle = `rgba(255,143,176,${(0.05 + 0.12 * r(4)) * k})`; ctx.fillRect(x, y, (10 + r(5) * 80) * s, (1 + r(6) * 3) * s); }
      ctx.restore();
    }
    // a Counter: its name, typed out big in its colour, a rule shooting out under it
    const ck = L.clearing ? clamp01((now - L.clearAt) / 0.2) : 1 - clamp01((now - L.endAt) / 0.3);
    if (ck > 0.01 && L.form) {
      const nm = this.formName(L.form) || 'COUNTER', col = FORM_COL[L.form] || pal.main, age = now - L.clearAt, n = Math.min(nm.length, Math.floor(age * 34) + 1), G = '#%&01<>/|=+*', shown = n < nm.length ? nm.slice(0, n) + G[Math.floor(age * 40) % G.length] : nm, y = H * 0.2;
      ctx.save(); ctx.globalAlpha = ck; ctx.textBaseline = 'middle'; this.iText(ctx, 'COUNTER', W / 2, y - 36 * s, `700 ${12 * s}px ${RJ}`, col, 'center', W);
      ctx.font = `700 ${46 * s}px ${RJ}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${8 * s}px`; const sp = Math.max(0, 1 - age / 0.35) * 12 * s; ctx.textAlign = 'center';
      if (sp > 0.5) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,40,72,0.6)'; ctx.fillText(shown, W / 2 - sp, y); ctx.fillStyle = 'rgba(40,216,255,0.55)'; ctx.fillText(shown, W / 2 + sp, y); ctx.globalCompositeOperation = 'source-over'; }
      ctx.fillStyle = '#ffffff'; ctx.fillText(shown, W / 2, y); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      const rw = Math.min(W * 0.3, 300 * s) * Ease.outCubic(clamp01((age - 0.1) / 0.3)); ctx.fillStyle = col; ctx.fillRect(W / 2 - rw, y + 30 * s, rw * 2, 2 * s); ctx.restore();
      const c0 = this.iClearK(0); if (c0 > 0.05) { ctx.fillStyle = pal.main; ctx.globalAlpha = c0 * 0.85; ctx.fillRect(34 * s, H * 0.12 * (this.lb || 0) + 8 * s, 280 * s * clamp01(Player.hp / Player.maxHp), 2 * s); ctx.globalAlpha = 1; } // a hair of health stays (under the letterbox's top bar)
    }
  },
  // ── co-op: your partner's panel under yours, the cable between them, both heartbeats on one strip ──
  iPartner(ctx, W, H, s, dt, boot) {
    if (typeof Partner === 'undefined' || !Partner.net) return; const n = Partner.net, L = this.life, now = Time.real, pal = this.pal(), here = Partner.here, down = here && Partner.state === 'dead', linked = this.iLinked();
    const x = 34 * s + (1 - Ease.outCubic(boot)) * -60 * s, y = 132 * s, w = 280 * s, hp = clamp01((n.hp ?? 100) / (n.mhp || 100)), stepK = Math.max(0, 1 - (now - L.stepAt) / 0.6);
    ctx.save(); ctx.globalAlpha = boot; this.iFrame(ctx, x - 10 * s, y - 14 * s, w + 76 * s, 50 * s, s, PINK_L);
    const nw = this.iChip(ctx, Partner.label, x, y, s, stepK > 0.3 ? '#ffffff' : PINK_L, '#000', 'left', 11);
    const state = !here ? (n.gs === 'title' ? 'IN THE MENU' : 'ELSEWHERE') : down ? 'DOWN · STAND BESIDE THEM' : n.gs === 'paused' ? 'PAUSED' : linked ? 'LINKED' : `LINK WEAK · ${Math.round(Math.hypot(Partner.x - Player.x, Partner.z - Player.z))} M`;
    ctx.textBaseline = 'middle'; this.iText(ctx, state, x + nw + 8 * s, y + 1 * s, `600 ${10 * s}px ${RJ}`, down ? (Math.sin(now * 8) > 0 ? '#ffffff' : PINK_L) : 'rgba(255,214,226,0.75)', 'left', W);
    this.iCellsRow(ctx, x, y + 14 * s, 150 * s, 7 * s, 12, s, (i) => ({ q: down ? 0 : clamp01(hp * 12 - i), t: 0, col: hp < 0.3 ? '#ff3048' : PINK_L, trail: PINK_L, back: down && Math.sin(now * 8 + i) > 0 ? 'rgba(255,255,255,0.3)' : 'rgba(255,143,176,0.12)' }));
    if (here && !down) this.iText(ctx, `${n.hp ?? 100}${n.ov > 0 ? ' +' + n.ov : ''} · WEIGHT ${n.w ?? 0}`, x, y + 31 * s, `600 ${9.5 * s}px ${RJ}`, 'rgba(255,214,226,0.7)', 'left', W);
    { // the heartbeats, one strip: theirs pink, yours in your colour; in step they lie on each other
      const ex = x + 170 * s, ew = w + 50 * s - 170 * s, ey = y + 20 * s, eh = 18 * s, ecg = (u) => { u = ((u % 1) + 1) % 1; return u < 0.06 ? Math.sin(u / 0.06 * Math.PI) * 0.12 : u < 0.1 ? 0 : u < 0.12 ? -0.2 : u < 0.15 ? 1 : u < 0.18 ? -0.35 : u < 0.3 ? 0 : u < 0.42 ? Math.sin((u - 0.3) / 0.12 * Math.PI) * 0.22 : 0; };
      const trace = (ph, col, flat, a) => { ctx.strokeStyle = col; ctx.globalAlpha = boot * a; ctx.lineWidth = 1.4 * s; ctx.beginPath(); for (let k = 0; k <= 48; k++) { const u = k / 48, v = flat ? 0 : ecg(ph - (1 - u) * 1.6); const px = ex + u * ew, py = ey - v * eh * 0.8; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); };
      trace(L.hbThem, stepK > 0.2 ? '#ffffff' : PINK_L, !here || down, 0.9); trace(L.hbMe, stepK > 0.2 ? '#ffffff' : pal.main, Player.state === 'dead', linked ? 0.55 : 0.75); ctx.globalAlpha = boot;
    }
    { // the cable: from your panel down to theirs along the left edge; data each way while linked, dim and slow apart, broken while they're down
      const cx = x - 18 * s, y0 = 40 * s, y1 = y + 22 * s, len = y1 - y0; ctx.strokeStyle = linked ? pal.main : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.2 * s; ctx.globalAlpha = boot * (linked ? 0.6 : 0.35);
      if (down) { const mid = y0 + len * 0.5, j = (Math.random() - 0.5) * 3 * s; ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, mid - 8 * s); ctx.moveTo(cx + j, mid + 8 * s); ctx.lineTo(cx, y1); ctx.stroke(); if (Math.random() < 0.4) { ctx.fillStyle = PINK_L; ctx.globalAlpha = boot; for (let k = 0; k < 3; k++) ctx.fillRect(cx + (Math.random() - 0.5) * 10 * s, mid + (Math.random() - 0.5) * 12 * s, 1.5 * s, 1.5 * s); } }
      else { if (!linked) ctx.setLineDash([3 * s, 4 * s]); ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, y1); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = boot;
        const sp = linked ? 0.9 : 0.25; for (let k = 0; k < 3; k++) { const a = ((now * sp + k / 3) % 1), b = ((now * sp * 0.8 + k / 3 + 0.17) % 1); ctx.fillStyle = pal.main; ctx.fillRect(cx - 1.5 * s, y0 + a * len, 3 * s, 5 * s); ctx.fillStyle = PINK_L; ctx.fillRect(cx - 1.5 * s, y1 - b * len, 3 * s, 5 * s); }
        if (stepK > 0) { const u = 1 - stepK; ctx.fillStyle = '#ffffff'; ctx.globalAlpha = boot * stepK; ctx.fillRect(cx - 2.5 * s, y0 + u * len - 10 * s, 5 * s, 20 * s); } } // IN STEP: a pulse down it
    }
    ctx.restore();
  },
  // ── the end of a run: the trace across the screen, two last beats, then flat; SIGNAL LOST ──
  iFlat(ctx, W, H, s) {
    const pal = this.pal(), t = Time.real - (Game.deathAt || 0), y = H * 0.52, x0 = W * 0.08, x1 = W * 0.92, head = clamp01(t / 1.1), hx = x0 + (x1 - x0) * head;
    const beatAt = [0.18, 0.42], ecg = (u) => u < 0.02 ? -0.25 * Math.sin(u / 0.02 * Math.PI) : u < 0.045 ? Math.sin((u - 0.02) / 0.025 * Math.PI) : u < 0.06 ? -0.4 * Math.sin((u - 0.045) / 0.015 * Math.PI) : 0;
    ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = pal.main; ctx.shadowColor = pal.main; ctx.shadowBlur = 10 * s; ctx.lineWidth = 2 * s; ctx.beginPath();
    for (let k = 0; k <= 240; k++) { const u = k / 240; if (u > head) break; let v = 0; for (const b of beatAt) if (u >= b) v += ecg(u - b) * (b === beatAt[1] ? 0.6 : 1); const px = x0 + (x1 - x0) * u, py = y - v * 70 * s; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke(); ctx.shadowBlur = 0; if (head < 1) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(hx, y, 3 * s, 0, TAU); ctx.fill(); }
    const a = clamp01((t - 0.75) / 0.25); if (a > 0) { ctx.globalAlpha = a * (t < 1.1 && Math.random() < 0.3 ? 0.4 : 1); ctx.textBaseline = 'middle'; const sp = Math.max(0, 1 - (t - 0.75) / 0.4) * 14 * s; ctx.font = `700 ${44 * s}px ${RJ}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${10 * s}px`; ctx.textAlign = 'center';
      if (sp > 0.5) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,40,72,0.6)'; ctx.fillText('SIGNAL LOST', W / 2 - sp, y - 70 * s); ctx.fillStyle = 'rgba(40,216,255,0.55)'; ctx.fillText('SIGNAL LOST', W / 2 + sp, y - 70 * s); ctx.globalCompositeOperation = 'source-over'; }
      ctx.fillStyle = '#ffffff'; ctx.fillText('SIGNAL LOST', W / 2, y - 70 * s); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; this.iText(ctx, 'RESOLVE 0 · VITALS FLAT', W / 2, y + 40 * s, `600 ${12 * s}px ${RJ}`, pal.main, 'center', W); }
    ctx.restore();
  },
  // the run after: the panels boot one by one (iDraw staggers them); this is the word over it
  iReboot(ctx, W, H, s, boot) {
    if (!this.cv.lwasDead || boot >= 1) { if (boot >= 1) this.cv.lwasDead = false; return; } const pal = this.pal();
    ctx.save(); ctx.globalAlpha = 1 - Ease.inCubic(boot); ctx.textBaseline = 'middle'; this.iText(ctx, 'REBOOT · NEURAL LINK ONLINE', W / 2, H * 0.3, `700 ${14 * s}px ${RJ}`, pal.main, 'center', W);
    ctx.fillStyle = pal.main; ctx.fillRect(W / 2 - 90 * s, H * 0.3 + 14 * s, 180 * s * boot, 2 * s); ctx.restore();
  },
}));
