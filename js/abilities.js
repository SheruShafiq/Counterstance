// ─── Counterstance 3D · abilities (GDD 6.3) ───────────────────────────────────
// The user, 2026-09-26: "we desperately need the ability menu too, for revives and healing from a distance".
// Hold Q (LB) and a radial opens, in real time (no slow motion, GDD 6.3): the world goes on and you can
// still move and parry. The wheel (or the d-pad up/down) picks an ability; moving the mouse sideways (or
// the d-pad left/right) picks its target, and any ability can target anyone it reaches, even an enemy with
// a heal (players are allowed mistakes). F or a click (X on a pad) uses it; holding pours more Weight in,
// and the effect grows with no ceiling (pillar 10). A parry or a hit while pouring wastes what's in it.
'use strict';

const ABILITIES = [
  { id: 'heal', name: 'HEAL', glyph: '✚', cost: 1, charge: true, targets: ['self', 'partner', 'enemy'], range: 25, color: '#8fffc8', desc: 'Weight into health: anyone within 25 m. Past full, it becomes gold overflow.' },
  { id: 'revive', name: 'REVIVE', glyph: '✦', cost: 12, targets: ['downed'], range: 40, color: '#ff8fb0', desc: 'Your fallen partner, from up to 40 m, back on their feet.' },
  { id: 'shield', name: 'SHIELD', glyph: '◈', cost: 3, targets: ['partner'], range: 30, color: '#bfe0ff', desc: 'A flash to your partner\'s side, facing the nearest threat. You still have to parry.' },
  { id: 'lance', name: 'LANCE', glyph: '➶', cost: 3, charge: true, targets: ['enemy'], range: 35, color: '#d8b8ff', desc: 'A spear of light through everything in line. More Weight, more damage.' },
  { id: 'launch', name: 'LAUNCH', glyph: '⇡', cost: 2, charge: true, targets: ['self', 'enemy'], range: 20, color: '#ffd9a0', desc: 'Throw yourself up, or an enemy. A flyer is knocked out of the air instead.' },
  { id: 'surge', name: 'SURGE', glyph: '✺', cost: 10, targets: ['self'], range: 0, color: COL.gold, desc: 'For 12 seconds, every parry is worth double Weight.' },
];

const Abilities = {
  open: false, sel: 0, tgtI: 0, flick: 0, cd: 0, cast: null, surgeT: 0, wheel: 0, padPrev: {},

  targetsFor(ab) {
    const P = Player, out = [];
    for (const k of ab.targets) {
      if (k === 'self') out.push(P);
      if (k === 'partner' && typeof Partner !== 'undefined' && Partner.here && Partner.state !== 'dead' && this.dist(Partner) <= ab.range) out.push(Partner);
      if (k === 'downed' && typeof Partner !== 'undefined' && Partner.here && Partner.state === 'dead' && this.dist(Partner) <= ab.range) out.push(Partner);
      if (k === 'enemy') {
        const f = Cam.forward(_v1), es = Enemies.list.filter((e) => e.alive && e.state !== 'spawn' && this.dist(e) <= ab.range);
        const score = (e) => { const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1; return (1 - (dx * f.x + dz * f.z) / d) * 10 + d * 0.15 - (e === P.hardLock ? 5 : 0); };
        es.sort((a, b) => score(a) - score(b)); out.push(...es);
      }
    }
    return out;
  },
  dist(a) { return Math.hypot(a.x - Player.x, a.z - Player.z); },
  defaultTarget(ab, list) { // the obvious one: heal whoever's hurt worst; the rest, the first on the list
    if (ab.id === 'heal') { let best = 0, bf = 9; list.forEach((t, i) => { const f = t === Player ? Player.hp / Player.maxHp : t === Partner ? (Partner.net.hp ?? 100) / (Partner.net.mhp || 100) : 9; if (f < bf) { bf = f; best = i; } }); return best; }
    return 0;
  },
  get ab() { return ABILITIES[this.sel]; },
  get target() { const l = this.targetsFor(this.ab); return l[Math.min(this.tgtI, l.length - 1)] || null; },
  usable(ab) { return Combat.debt >= ab.cost && this.targetsFor(ab).length > 0; },

  // every simulation step (Player.update calls this first)
  update(dt) {
    const P = Player;
    this.surgeT = Math.max(0, this.surgeT - dt); this.cd = Math.max(0, this.cd - dt);
    if (this.surgeT > 0 && chance(dt * 30)) FX.ember(P.x + rand(-0.4, 0.4), P.y + rand(0.2, 1.8), P.z + rand(-0.4, 0.4), { vy: rand(1, 3), life: 0.6, size: 0.05, color: COL.gold });
    const can = !['dead', 'release', 'gather'].includes(P.state) && Game.state === 'play';
    const held = Input.held('ability') && can;
    if (held && !this.open) { this.open = true; this.tgtI = this.defaultTarget(this.ab, this.targetsFor(this.ab)); this.flick = 0; this.wheel = 0; Sound.abilityOpen(); }
    if (!held && this.open) { this.open = false; if (this.cast) this.fire(); }
    if (!this.open) { this.cast = null; return; }
    // choosing: the wheel / d-pad for the ability, a sideways move of the mouse / d-pad for the target
    const pad = Input.pad, pb = (i) => !!(pad && pad.buttons[i] && pad.buttons[i].pressed), edge = (i) => { const v = pb(i), was = this.padPrev[i]; this.padPrev[i] = v; return v && !was; };
    let step = Math.sign(this.wheel); this.wheel = 0;
    if (edge(12)) step = -1; if (edge(13)) step = 1;
    if (step && !this.cast) { this.sel = (this.sel + step + ABILITIES.length) % ABILITIES.length; this.tgtI = this.defaultTarget(this.ab, this.targetsFor(this.ab)); Sound.abilityTick(this.sel); }
    let tstep = 0; if (edge(14)) tstep = -1; if (edge(15)) tstep = 1;
    if (tstep) this.cycleTarget(tstep);
    // using: F, a click, or X on a pad
    const use = Input.take('use', 0.1) || Input.take('attack', 0.1);
    const useHeld = Input.held('use') || Input.held('attack');
    if (use && !this.cast) this.begin();
    if (this.cast) {
      const c = this.cast;
      if (!c.target || (c.target.alive === false) || (c.target === Partner && !Partner.here)) { this.cast = null; return; }
      if (P.parryWin > 0 || P.state === 'hurt' || P.state === 'deflected') { HUD.notes.push({ text: `${c.ab.name} WASTED · −${c.w} WEIGHT`, t: 0, color: COL.red }); Sound.rust(); this.cast = null; return; } // pillar 1: greed has a price
      if (c.ab.charge && useHeld) { // pouring: a Weight every 0.15 s, for as long as you hold and have it
        c.t += dt;
        while (c.t >= 0.15 && Combat.debt > 0) { c.t -= 0.15; Combat.debt--; c.w++; Sound.abilityPour(c.w, c.ab.id); }
        const T = c.target, tp = T === Player ? P : T; if (chance(dt * 30)) FX.spark(P.J.haR.x, P.J.haR.y, P.J.haR.z, (tp.x - P.x) * 1.5, 1.5, (tp.z - P.z) * 1.5, { color: c.ab.color, life: 0.3, grav: 0, width: 0.02 });
      } else this.fire();
    }
  },
  look(dx) { // the mouse's sideways move, while the menu is open: through the targets
    if (!this.open || this.cast) return;
    this.flick = this.flick * 0.9 + dx;
    if (Math.abs(this.flick) > 0.12) { this.cycleTarget(this.flick < 0 ? 1 : -1); this.flick = 0; }
  },
  cycleTarget(d) { const n = this.targetsFor(this.ab).length; if (n > 1) { this.tgtI = (this.tgtI + d + n) % n; Sound.abilityTick(10 + this.tgtI); } },
  quick(id, target) { // one ability at one target, now (Modern's context button): no menu
    const ab = ABILITIES.find((a) => a.id === id); if (!ab) return;
    if (Combat.debt < ab.cost) { HUD.notes.push({ text: `${ab.name} NEEDS ${ab.cost} WEIGHT`, t: 0, color: '#aaa' }); Sound.rust(); return; }
    Combat.debt -= ab.cost; Sound.abilityBegin(ab.id); this['do_' + ab.id](target, ab.cost);
  },
  begin() {
    const ab = this.ab, T = this.target;
    if (!T) { HUD.notes.push({ text: `${ab.name} · NO ONE IN REACH`, t: 0, color: '#aaa' }); Sound.grappleFail(); return; }
    if (Combat.debt < ab.cost) { HUD.notes.push({ text: `${ab.name} NEEDS ${ab.cost} WEIGHT`, t: 0, color: '#aaa' }); Sound.rust(); return; }
    Combat.debt -= ab.cost;
    this.cast = { ab, target: T, w: ab.cost, t: 0 };
    Sound.abilityBegin(ab.id);
  },
  fire() {
    const c = this.cast; this.cast = null; if (!c) return;
    const P = Player, T = c.target, w = c.w;
    this['do_' + c.ab.id](T, w);
    this.cd = 0.25;
  },

  // ── what each one does, with its own look and sound ──
  do_heal(T, w) {
    const n = 8 * w, tp = T === Player ? Player : T;
    if (T === Player) Player.gainHp(n);
    else if (T === Partner) Net.send('ev', { t: 'heal', n });
    else if (T.remote) Net.send('ev', { t: 'eheal', id: T.netId, n }); // healing an enemy: allowed, and a mistake
    else { T.hp = Math.min(T.maxHp, T.hp + n); T.shownHpT = 2.5; FX.text(T.x, T.y + T.h + 0.6, T.z, 'HEALED?', { size: 14, color: '#8fffc8', life: 1 }); }
    const y = tp.y;
    FX.ring(tp.x, y + 0.05, tp.z, 0.2, 1.8 + w * 0.05, { color: '#8fffc8', life: 0.6, thick: 0.08, ground: true });
    for (let i = 0; i < 10 + w * 2; i++) FX.ember(tp.x + rand(-0.6, 0.6), y + rand(0, 0.6), tp.z + rand(-0.6, 0.6), { vy: rand(2, 5), life: rand(0.6, 1.2), size: rand(0.04, 0.08), color: pick(['#8fffc8', '#e8fff4']) });
    FX.glow(tp.x, y + 1.1, tp.z, 1.4, '#8fffc8', 0.3);
    if (T !== Player) FX.slashLine(Player.J.haR.x, Player.J.haR.y, Player.J.haR.z, tp.x, y + 1.1, tp.z, { color: '#8fffc8', width: 0.03, life: 0.35 });
    FX.text(tp.x, y + 2.4, tp.z, `+${n}`, { size: 22 + 4 * Math.log10(n), color: '#8fffc8', life: 1.1, vy: 110, num: true });
    Sound.abilityHeal(w);
  },
  do_revive(T) {
    Net.send('ev', { t: 'reviveAb' });
    const P = Player;
    FX.slashLine(P.J.haR.x, P.J.haR.y, P.J.haR.z, T.x, T.y + 1, T.z, { color: '#ffffff', width: 0.07, life: 0.6 });
    FX.slashLine(P.J.haR.x, P.J.haR.y, P.J.haR.z, T.x, T.y + 1, T.z, { color: '#ff8fb0', width: 0.2, life: 0.4 });
    for (let i = 0; i < 20; i++) FX.ember(T.x + rand(-0.3, 0.3), T.y + rand(0, 3), T.z + rand(-0.3, 0.3), { vy: rand(3, 8), life: rand(0.5, 1), size: 0.06, color: pick(['#ff8fb0', '#ffffff']) });
    FX.ring(T.x, T.y + 0.05, T.z, 0.3, 4, { color: '#ff8fb0', life: 0.8, thick: 0.1, ground: true });
    Sound.abilityRevive();
  },
  do_shield(T) {
    const P = Player; let nx = T.x, nz = T.z, best = null, bd = 1e9;
    for (const e of Enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.x - T.x, e.z - T.z); if (d < bd) { bd = d; best = e; } }
    const a = best ? Math.atan2(best.x - T.x, best.z - T.z) : Math.atan2(P.x - T.x, P.z - T.z); // between them and the nearest threat
    nx += Math.sin(a) * 1.3; nz += Math.cos(a) * 1.3;
    FX.ghost(P, '#bfe0ff', 0.6, 0.4);
    FX.slashLine(P.x, P.y + 1, P.z, nx, T.y + 1, nz, { color: '#bfe0ff', width: 0.09, life: 0.35 });
    P.leaveMoveState && P.leaveMoveState(); P.attack = null;
    P.x = nx; P.z = nz; P.y = World.groundAt(nx, nz, T.y + 1); P.vx = P.vz = 0; P.state = 'free'; P.yaw = a; P.shieldT = 1.8;
    P.scarf.reset(P.x, P.y + 1.5, P.z); P.hair.reset(P.x, P.y + 1.7, P.z); P.tails[0].reset(P.x, P.y + 0.9, P.z); P.tails[1].reset(P.x, P.y + 0.9, P.z); P.smear.hist.length = 0;
    FX.ring(P.x, P.y + 1.1, P.z, 0.3, 1.6, { color: '#bfe0ff', life: 0.35, thick: 0.06 });
    FX.text(P.x, P.y + 2.4, P.z, 'SHIELD', { size: 16, color: '#bfe0ff', life: 0.8 });
    Sound.abilityShield(); Cam.addTrauma(0.2);
  },
  do_lance(T, w) {
    const P = Player, J = P.J, c = T.center, sx = J.tip.x, sy = J.tip.y, sz = J.tip.z;
    const d = norm3(c[0] - sx, c[1] - sy, c[2] - sz), L = Math.hypot(c[0] - sx, c[1] - sy, c[2] - sz) + 6;
    const ex = sx + d[0] * L, ey = sy + d[1] * L, ez = sz + d[2] * L, dmg = 25 + 18 * w;
    P.faceTo(c[0], c[2]);
    for (const e of Enemies.list) {
      if (!e.alive) continue; const q = e.center;
      const t = clamp01(((q[0] - sx) * d[0] + (q[1] - sy) * d[1] + (q[2] - sz) * d[2]) / L), px = sx + d[0] * L * t, py = sy + d[1] * L * t, pz = sz + d[2] * L * t;
      if (Math.hypot(q[0] - px, q[1] - py, q[2] - pz) < 0.9 + e.r) e.takeHit({ dmg, dir: [d[0], d[2]], power: 1.6, kind: 'ability' });
    }
    FX.slashLine(sx, sy, sz, ex, ey, ez, { color: '#ffffff', width: 0.08 + w * 0.006, life: 0.5 });
    FX.slashLine(sx, sy, sz, ex, ey, ez, { color: '#d8b8ff', width: 0.3 + w * 0.02, life: 0.3 });
    for (let i = 0; i < 16; i++) { const u = Math.random(); FX.spark(sx + d[0] * L * u, sy + d[1] * L * u, sz + d[2] * L * u, rand(-3, 3), rand(-1, 4), rand(-3, 3), { color: '#d8b8ff', life: 0.35, width: 0.02 }); }
    FX.glow(c[0], c[1], c[2], 1.6 + w * 0.05, '#d8b8ff', 0.3); FX.star(c[0], c[1], c[2], 1.2, { color: '#ffffff', life: 0.15 });
    Cam.kickDir(-d[0], 0, -d[2], 0.5); Cam.addTrauma(0.25 + w * 0.01); Time.freeze(0.05);
    Sound.abilityLance(w);
  },
  do_launch(T, w) {
    const P = Player;
    if (T === P) { // up you go: it feeds the dive
      P.leaveMoveState && P.leaveMoveState(); P.attack = null; P.state = 'free';
      P.vy = 11 + 2.4 * w; P.onGround = false; P.airJumps = 1; P.airDash = 1; P.jumpCut = true; // never cut short: the Weight decides the height
      FX.ring(P.x, P.y + 0.05, P.z, 0.3, 2.4 + w * 0.1, { color: '#ffd9a0', life: 0.5, thick: 0.1, ground: true });
      FX.dust(P.x, P.y, P.z, 14, { speed: 6 }); FX.slashLine(P.x, P.y, P.z, P.x, P.y + 4 + w * 0.3, P.z, { color: '#ffd9a0', width: 0.08, life: 0.3 });
      Cam.punchZoom(-0.05);
    } else if (T.cfg.fly) { // a flyer is knocked out of the air instead (GDD 3.4: bring them down to you)
      T.takeHit({ dmg: 4 * w, dir: [T.x - P.x, T.z - P.z], power: 1, kind: 'grounded' });
      const c = T.center; FX.slashLine(c[0], c[1] + 3, c[2], c[0], c[1] - 1, c[2], { color: '#ffd9a0', width: 0.1, life: 0.3 });
    } else {
      T.takeHit({ dmg: 6 * w, dir: [T.x - P.x, T.z - P.z], power: 0.5, kind: 'ability', launch: 13 + w * 0.8 });
      FX.ring(T.x, T.y + 0.05, T.z, 0.3, 2, { color: '#ffd9a0', life: 0.4, thick: 0.08, ground: true });
      P.followTarget = T; P.followT = 0.8; // and you can go up after them
    }
    Sound.abilityLaunch(w);
  },
  do_surge() {
    this.surgeT = 12;
    const P = Player;
    FX.ring(P.x, P.y + 0.05, P.z, 0.4, 5, { color: COL.gold, life: 0.8, thick: 0.1, ground: true }); FX.glow(P.x, P.y + 1, P.z, 2.4, COL.gold, 0.4);
    FX.text(P.x, P.y + 2.6, P.z, 'SURGE · ×2 WEIGHT', { size: 20, color: COL.gold, life: 1.4 });
    Sound.abilitySurge();
  },

  // ── the radial ──
  drawHUD(ctx, s, W, H, proj) {
    if (!this.open) return;
    const cx = W / 2, cy = H * 0.5, R = 118 * s, n = ABILITIES.length, now = Time.real;
    ctx.save();
    ctx.fillStyle = 'rgba(6,5,9,0.45)'; ctx.beginPath(); ctx.arc(cx, cy, R + 52 * s, 0, TAU); ctx.fill();
    ABILITIES.forEach((ab, i) => {
      const a = -Math.PI / 2 + i / n * TAU, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, on = i === this.sel, ok = this.usable(ab);
      ctx.globalAlpha = ok ? 1 : 0.35;
      ctx.fillStyle = on ? 'rgba(20,16,26,0.95)' : 'rgba(12,10,16,0.8)'; ctx.beginPath(); ctx.arc(x, y, (on ? 34 : 27) * s, 0, TAU); ctx.fill();
      ctx.lineWidth = (on ? 3 : 1.5) * s; ctx.strokeStyle = on ? ab.color : 'rgba(244,239,228,0.3)'; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ab.color; ctx.font = `${(on ? 26 : 20) * s}px ${FONT.num}`; ctx.fillText(ab.glyph, x, y - 2 * s);
      ctx.font = `${10 * s}px ${FONT.mono}`; ctx.fillStyle = on ? '#f4efe4' : 'rgba(244,239,228,0.6)'; ctx.fillText(`${ab.name} · ${ab.cost}${ab.charge ? '+' : ''}`, x, y + (on ? 48 : 40) * s);
    });
    ctx.globalAlpha = 1;
    // the middle: what it does, who it's for, what's in it
    const ab = this.ab, T = this.target, c = this.cast;
    ctx.textAlign = 'center'; ctx.fillStyle = ab.color; ctx.font = `${22 * s}px ${FONT.num}`; ctx.fillText(ab.name, cx, cy - 16 * s);
    const tname = !T ? 'NO ONE IN REACH' : T === Player ? 'YOU' : T === Partner ? Partner.label : `${T.type.toUpperCase()}${T.elite ? ' · ELITE' : ''} · ${Math.round(this.dist(T))} M`;
    const nT = this.targetsFor(ab).length;
    ctx.font = `${11 * s}px ${FONT.mono}`; ctx.fillStyle = '#f4efe4'; ctx.fillText(nT > 1 ? `◂ ${tname} ▸` : tname, cx, cy + 6 * s);
    if (c) {
      const pre = ab.id === 'heal' ? `+${8 * c.w} HP` : ab.id === 'lance' ? `${25 + 18 * c.w} DAMAGE` : ab.id === 'launch' ? `${c.w} WEIGHT UP` : '';
      ctx.fillStyle = COL.gold; ctx.font = `${16 * s}px ${FONT.num}`; ctx.fillText(`${c.w} WEIGHT · ${pre}`, cx, cy + 28 * s);
      ctx.lineWidth = 4 * s; ctx.strokeStyle = ab.color; ctx.beginPath(); ctx.arc(cx, cy, R - 44 * s, -Math.PI / 2, -Math.PI / 2 + TAU * ((c.w % 10) / 10 || 1)); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(244,239,228,0.55)'; ctx.font = `${10 * s}px ${FONT.mono}`;
      const lines = wrapWords(ab.desc, 34); lines.forEach((l, i) => ctx.fillText(l, cx, cy + (26 + i * 13) * s));
      ctx.fillStyle = COL.gold; ctx.fillText(`${Input.label('use')} / CLICK${ab.charge ? ' · HOLD TO POUR MORE' : ''} · WHEEL: ABILITY · MOUSE: TARGET`, cx, cy + R + 66 * s);
    }
    // the target, in the world
    if (T && T !== Player) {
      const tp = T === Partner ? [Partner.x, Partner.y + 1.1, Partner.z] : T.center, p = proj(tp[0], tp[1], tp[2]);
      if (p) { const r = (20 + 4 * Math.sin(now * 8)) * s; ctx.lineWidth = 2.5 * s; ctx.strokeStyle = ab.color; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(p[0] - r - 6 * s, p[1]); ctx.lineTo(p[0] - r + 4 * s, p[1]); ctx.moveTo(p[0] + r - 4 * s, p[1]); ctx.lineTo(p[0] + r + 6 * s, p[1]); ctx.stroke(); }
    }
    ctx.restore();
  },
  init() {
    // surge: parries are worth double Weight while it lasts
    const g0 = Combat.gain; Combat.gain = function (n = 1, bonus = 0) { return g0.call(this, n, bonus + (Abilities.surgeT > 0 ? n : 0)); };
    window.addEventListener('wheel', (e) => { if (this.open) { this.wheel += Math.sign(e.deltaY); e.preventDefault(); } }, { passive: false });
  },
};
function wrapWords(s, n) { const out = []; let line = ''; for (const w of s.split(' ')) { if ((line + ' ' + w).trim().length > n) { out.push(line.trim()); line = w; } else line += ' ' + w; } if (line.trim()) out.push(line.trim()); return out; }
