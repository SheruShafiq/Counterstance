// ─── Counterstance 3D · the rules of answering ──────────────────────────────
// Every threat — blade, bullet, beam, bolt, slab — reports contact through
// Combat.strike(). It resolves exactly one way: parried, auto-parried (Flow),
// blocked, dodged, or taken.
//
//   PARRY_WINDOW 150ms · PARRY_GRACE 70ms (a hit just before the press still
//   counts) · PARRY_RUST 380ms (a press that catches nothing, or re-pressing
//   inside an open window, locks parry out) · GLINT_LEAD 420ms / heavy 550ms.
//
// Flow runs at FULL SPEED. Each auto-parry is a real snap — same sound family,
// same sparks and flash — with a short rhythmic hit-stop instead of slow motion.
'use strict';

const PARRY_WINDOW = 0.15, PARRY_GRACE = 0.07, PARRY_RUST = 0.38, CATCH_EXTEND = 0.1;
const GLINT_LEAD = 0.42, GLINT_LEAD_HEAVY = 0.55;
const RELEASE_MIN_DEBT = 3;

const TIER_NAMES = ['', 'EMBER', 'TIDE', 'GALE', 'THUNDER', 'ECLIPSE', 'HEAVEN', 'VOID'];
function tierThreshold(k) { let t = 5, inc = 7; for (let i = 1; i < k; i++) { t += inc; inc += 2; } return t; }
function tierFor(streak) { let k = 0; while (streak >= tierThreshold(k + 1)) k++; return k; }
function tierName(k) {
  if (k < TIER_NAMES.length) return TIER_NAMES[k];
  const Rn = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  return 'BEYOND ' + (Rn[k - TIER_NAMES.length] || (k - TIER_NAMES.length + 2));
}
const TIER_HUE = [190, 28, 200, 160, 55, 280, 45, 0, 320, 100, 220];
const tierHue = (k) => TIER_HUE[k % TIER_HUE.length];
const tierColor = (k, l = 70) => k > 0 ? hsl(tierHue(k), 100, l) : COL.cyan;
const panOf = (x, z) => { const r = Cam.right(_v2); return clamp((x - Cam.pos.x) * r.x * 0.12 + (z - Cam.pos.z) * r.z * 0.12, -1, 1); };

const Combat = {
  barrages: new Map(), nextId: 1,
  pending: [],
  flow: { active: false, set: new Set(), lastLive: 0, count: 0, t: 0 },
  streak: 0, best: 0, debt: 0, tier: 0,
  tokens: { melee: 2, ranged: 2 },
  used: { melee: new Set(), ranged: new Set() },
  stats: { parries: 0, walls: 0, bestWall: 0, releases: 0, kills: 0 },

  reset(full = true) {
    this.barrages.clear(); this.pending.length = 0;
    this.flow.active = false; this.flow.set.clear(); this.flow.count = 0;
    this.used.melee.clear(); this.used.ranged.clear();
    this.streak = 0; this.tier = 0; this.debt = 0;
    if (full) { this.best = 0; this.stats = { parries: 0, walls: 0, bestWall: 0, releases: 0, kills: 0 }; }
  },

  newBarrage(source, total, kind = 'melee') { const id = this.nextId++; this.barrages.set(id, { id, source, total, emitted: 0, done: false, live: 0, reached: 0, kind, created: Time.game }); return id; },
  emit(id) { const b = this.barrages.get(id); return b ? b.emitted++ : 0; },
  liveInc(id) { const b = this.barrages.get(id); if (b) b.live++; },
  liveDec(id) { const b = this.barrages.get(id); if (b) b.live = Math.max(0, b.live - 1); },
  finish(id) { const b = this.barrages.get(id); if (b) b.done = true; },
  isLive(b) { return b && (!b.done || b.live > 0); },

  requestToken(e, kind) {
    const set = this.used[kind];
    if (set.has(e)) return true;
    const extra = Player.state === 'gather' ? 2 : 0; // the crowd senses a charge
    if (set.size < this.tokens[kind] + extra) { set.add(e); return true; }
    return false;
  },
  releaseToken(e) { this.used.melee.delete(e); this.used.ranged.delete(e); },

  // ═════════════════════════════════════════════════════════════════════════
  strike(s) {
    const P = Player;
    s.weight = s.weight || 'light';
    if (P.state === 'dead') { s.onHit && s.onHit(true); return 'dead'; }
    if (this.flow.active) { this.autoParry(s); return 'auto'; }
    if (P.parryActive()) { this.parry(s); return 'parry'; }
    if (P.dashIframes > 0) { s.onDodge && s.onDodge(); return 'dodge'; }
    if (s.proj) s.proj.held = true;
    this.pending.push({ s, t: PARRY_GRACE });
    return 'pending';
  },
  onParryOpened() { if (!this.pending.length) return; const list = this.pending.splice(0); for (const p of list) this.parry(p.s); },

  update(dtReal) {
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const p = this.pending[i];
      if (Time.hitstop <= 0) p.t -= dtReal;
      if (p.t > 0) continue;
      this.pending.splice(i, 1);
      const P = Player, s = p.s;
      if (s.proj) s.proj.held = false;
      if (P.state === 'dead') { s.onHit && s.onHit(true); continue; }
      const b = s.barrage && this.barrages.get(s.barrage); if (b) b.reached++;
      if (P.guarding && P.state !== 'gather') this.block(s);
      else if (P.iframes > 0 && P.state !== 'gather') { s.onAbsorb ? s.onAbsorb() : s.onHit && s.onHit(true); }
      else this.hit(s);
    }
    const f = this.flow;
    if (f.active) {
      f.t += dtReal;
      let live = false;
      for (const id of f.set) if (this.isLive(this.barrages.get(id))) live = true;
      if (live) f.lastLive = Time.real;
      if ((Time.real - f.lastLive > 0.42 && Time.hitstop <= 0) || f.t > 12) this.endFlow();
    }
    if (this.barrages.size > 40) for (const [id, b] of this.barrages) if (!this.isLive(b) && Time.game - b.created > 8 && !f.set.has(id)) this.barrages.delete(id);
  },

  gain(n = 1, debtBonus = 0) {
    this.streak += n; this.debt += n + debtBonus;
    this.best = Math.max(this.best, this.streak);
    this.stats.parries += n;
    const t = tierFor(this.streak);
    if (t > this.tier) { this.tier = t; Game.onTierUp(t); }
    Player.heal(1);
    HUD.bumpStreak();
  },
  breakStreak() {
    if (this.streak >= 3) HUD.streakBroken(this.streak);
    this.streak = 0; this.tier = 0;
    if (this.debt > 0) { const lost = Math.ceil(this.debt / 2); this.debt -= lost; HUD.debtLost(lost); }
  },

  // ═════════════════════════════════════════════════════════════════════════
  //  THE SNAP
  // ═════════════════════════════════════════════════════════════════════════
  parry(s) {
    const P = Player;
    const b = s.barrage && this.barrages.get(s.barrage);
    const front = !!b && b.total >= 3 && (b.reached === 0 || s.index <= 1);
    if (b) b.reached++;
    const heavy = s.weight === 'heavy';
    this.gain(1, heavy ? 1 : 0);
    P.onParry(s, heavy);
    if (s.onParry) s.onParry({ manual: true, auto: false, heavy });
    this.snapFX(s, heavy, false);
    this.tierPerks(s, true);
    if (front && !this.flow.active) this.startFlow(b);
    else if (front && this.flow.active) this.flow.set.add(b.id);
    Game.onParry(s, true);
  },

  // One impact vocabulary for manual and auto parries — manual adds the
  // impact frame, the written answer and the biggest camera punch.
  snapFX(s, heavy, auto) {
    const x = s.x, y = s.y, z = s.z;
    let ix = x - s.fx, iy = y - s.fy, iz = z - s.fz; const il = Math.hypot(ix, iy, iz) || 1; ix /= il; iy /= il; iz /= il; // incoming dir
    const tier = this.tier, accent = tierColor(tier);
    const k = heavy ? 1.35 : 1;
    // time: freeze on contact — no slow motion afterward in Flow
    Time.freeze(auto ? 0.035 : heavy ? 0.13 : 0.09);
    if (!auto) Time.slowmo(0.35, 0.0, heavy ? 0.3 : 0.18);
    if (!auto) FX.impactFrame(x, y, z, { dur: heavy ? 0.08 : 0.06, color: accent, ang: Math.atan2(iy, Math.hypot(ix, iz)) + rand(-0.4, 0.4) });
    FX.keyLight(x, y, z, heavy ? 1.6 : auto ? 0.9 : 1.2, accent);
    FX.screenFlash(auto ? 0.05 : heavy ? 0.14 : 0.09, auto ? accent : '#ffffff');
    FX.shockwave(x, y, z, auto ? 0.6 : heavy ? 1.6 : 1.1, auto ? 1.8 : 1.4);
    FX.chroma = Math.max(FX.chroma, auto ? 0.4 : heavy ? 1.2 : 0.8);
    Cam.addTrauma(auto ? 0.2 : heavy ? 0.62 : 0.36);
    Cam.punchZoom(auto ? 0.012 : heavy ? 0.07 : 0.045);
    Cam.kickDir(ix, iy * 0.5, iz, auto ? 0.8 : heavy ? 2.4 : 1.4);
    Cam.tilt((chance(0.5) ? -1 : 1) * (auto ? 0.01 : heavy ? 0.04 : 0.022));
    // light & steel
    FX.glow(x, y, z, 0.42 * k, accent, 0.14);
    FX.glow(x, y, z, 0.12 * k, '#ffffff', 0.06);
    FX.star(x, y, z, 1.05 * k, { color: '#ffffff', life: 0.11, rot: rand(0, 3) });
    FX.star(x, y, z, 0.5 * k, { color: accent, life: 0.18, rot: rand(0, 3) });
    FX.ring(x, y, z, 0.08, 1.0 * k, { color: accent, life: 0.26, thick: 0.06 });
    FX.ring(x, y, z, 0.04, 0.45 * k, { color: '#ffffff', life: 0.13, thick: 0.1 });
    if (!auto) FX.ring(Player.x, Player.y + 0.02, Player.z, 0.3, 3.2 * k, { color: accent, life: 0.4, thick: 0.05, ground: true });
    // sparks fan back along the reflection, plus sprays off the blade face
    FX.burst(x, y, z, (heavy ? 52 : 34) * (auto ? 0.8 : 1), { dir: [-ix, -iy + 0.2, -iz], spread: 1.3, speed: [5, heavy ? 18 : 14], colors: ['#ffffff', accent, COL.gold], life: [0.14, 0.5], width: [0.02, 0.05] });
    FX.burst(x, y, z, 12, { speed: [3, 8], colors: ['#fff', accent], life: [0.1, 0.25], width: [0.015, 0.03] });
    if (!auto) {
      FX.kanji(x, y + 0.9, z, '応', { size: heavy ? 64 : 48, life: heavy ? 0.42 : 0.3 });
      FX.speedLines = Math.max(FX.speedLines, heavy ? 1 : 0.6); FX.speedCenter = [x, y, z];
    }
    const pan = panOf(x, z);
    if (auto) Sound.autoParry({ pan, n: this.flow.count, streak: this.streak, weight: s.weight, tier });
    else Sound.parry({ pan, streak: this.streak, weight: heavy ? 'heavy' : 'light', tier });
  },

  // ═════════════════════════════════════════════════════════════════════════
  //  THE WALL — real time, every answer full weight
  // ═════════════════════════════════════════════════════════════════════════
  startFlow(b) {
    const f = this.flow;
    f.active = true; f.set.clear(); f.set.add(b.id); f.count = 0; f.t = 0; f.lastLive = Time.real;
    Sound.flowStart();
    FX.ring(Player.x, Player.y + 0.02, Player.z, 0.4, 9, { color: COL.cyan, life: 0.7, thick: 0.04, ground: true });
    FX.ring(Player.x, Player.y + 1, Player.z, 0.2, 4, { color: '#fff', life: 0.4, thick: 0.05 });
    Player.flowing = true;
    Game.onFlowStart(b);
  },
  autoParry(s) {
    const P = Player, f = this.flow;
    const b = s.barrage && this.barrages.get(s.barrage);
    if (b) { if (!f.set.has(b.id) && b.total >= 3 && (b.reached === 0 || s.index <= 1)) f.set.add(b.id); b.reached++; }
    f.count++;
    this.gain(1, s.weight === 'heavy' ? 1 : 0);
    P.onAutoParry(s);
    if (s.onParry) s.onParry({ manual: false, auto: true, heavy: s.weight === 'heavy' });
    this.snapFX(s, s.weight === 'heavy', true);
    this.tierPerks(s, false);
    Game.onParry(s, false);
  },
  endFlow() {
    const f = this.flow;
    if (!f.active) return;
    f.active = false; Player.flowing = false;
    this.stats.walls++; this.stats.bestWall = Math.max(this.stats.bestWall, f.count);
    Sound.flowEnd(f.count);
    Player.onFlowEnd(f.count);
    for (const id of f.set) { const b = this.barrages.get(id); if (b && b.source && b.source.alive && b.kind === 'melee') b.source.breakPosture(true); }
    Game.onFlowEnd(f.count);
    f.set.clear();
  },

  tierPerks(s, manual) {
    const t = this.tier, P = Player;
    if (t >= 3 && manual) { // parries burst outward
      const r = 2.6 + t * 0.2;
      FX.ring(P.x, P.y + 0.05, P.z, 0.2, r, { color: tierColor(t), life: 0.3, thick: 0.06, ground: true });
      for (const e of Enemies.list) if (e.alive && Math.hypot(e.x - P.x, e.z - P.z) < r + 0.5) e.takeHit({ dmg: 8 + t * 3, dir: [e.x - P.x, e.z - P.z], power: 0.8, kind: 'burst' });
    }
    if (t >= 5 && manual && s.src && s.src.alive) Threats.crescent(P.x, P.y + 1.1, P.z, s.src, t);
  },

  block(s) {
    const heavy = s.weight === 'heavy', med = s.weight === 'medium';
    const dmg = Math.ceil(s.dmg * (heavy ? 0.4 : med ? 0.25 : 0.15));
    Player.onBlock(s, dmg, heavy);
    if (s.onBlock) s.onBlock(); else if (s.onHit) s.onHit(false);
    FX.burst(s.x, s.y, s.z, heavy ? 18 : 8, { dir: [s.fx - s.x, 0.3, s.fz - s.z], spread: 1.2, speed: [2, 6], colors: [COL.ember, COL.gold], life: [0.1, 0.3] });
    FX.glow(s.x, s.y, s.z, 0.4, COL.ember, 0.1);
    Time.freeze(heavy ? 0.06 : 0.03);
    Cam.addTrauma(heavy ? 0.35 : 0.12);
    Sound.block({ pan: panOf(s.x, s.z), heavy });
  },

  hit(s) {
    const P = Player;
    P.takeHit(s);
    if (s.onHit) s.onHit(false);
    Time.freeze(0.09); Time.slowmo(0.45, 0.04, 0.25);
    FX.redFlash = 1; FX.chroma = Math.max(FX.chroma, 0.8);
    Cam.addTrauma(0.55); Cam.kickDir(s.x - s.fx, 0, s.z - s.fz, 0.1); Cam.tilt(0.03);
    FX.ink(P.x, P.y + 1.1, P.z, 18, { dir: [s.x - s.fx, 0.4, s.z - s.fz], spread: 1.2, speed: [2, 6], color: COL.redDeep, accent: COL.red });
    FX.star(s.x, s.y, s.z, 0.8, { color: COL.red, life: 0.18 });
    Sound.hurt({ pan: 0, big: s.dmg >= 20 });
  },
};
