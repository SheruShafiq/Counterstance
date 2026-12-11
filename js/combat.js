// ─── Counterstance 3D · the rules of answering ──────────────────────────────
// Every threat — blade, bullet, beam, bolt, slab — reports contact through
// Combat.strike(). It resolves exactly one way: parried, blocked, dodged, or
// taken. A dodge is a dash whose opening 160ms caught a blow: it's evaded, and
// the first one each dash is a read (Player.onPerfectDodge). A parry is a parry whether the button caught it or the Wall carried
// it: one function, one sound, one look, one freeze.
//
//   PARRY_WINDOW 150ms · PARRY_GRACE 70ms (a hit just before the press still
//   counts) · PARRY_RUST 380ms (a press that catches nothing, or re-pressing
//   inside an open window, locks parry out; a press that catches something
//   gives the guard straight back) · GLINT_LEAD 420ms / heavy 550ms.
//
// The Wall: read the front of a barrage and every blow after it is answered
// for you, from any direction and any attacker, for as long as the blows keep
// coming. Each of those answers is the same parry, one after the other —
// Rengoku meeting every one of Akaza's fists. Nothing slows down.
'use strict';

const PARRY_WINDOW = 0.15, PARRY_GRACE = 0.07, PARRY_RUST = 0.38, CATCH_EXTEND = 0.1;
// the late grace, and the speakers' measured delay on top (Settings → Audio → Audio delay, latency.js: a parry pressed late to a blow heard
// late still counts; 0 by default, so nothing changes until a player measures it; CS-055, HQ 2026-10-29)
const parryGrace = () => (benchParry() ? BENCH_PARRY.late : PARRY_GRACE * Tune.get('parryWindow')) + (Settings.get('audioLag') || 0) / 1000;
// The parry bench (Variant 'parry' B, 2026-12-11): one press, one blow. Its numbers are the Playground's Tuning rows (Bench parry; pass 3):
// a clean window before contact (130 ms) and a grace after it (70 ms); a press that catches nothing locks the parry out (220 ms from the
// window's close), and a press inside the lockout starts it over at the full value, uncapped: mashing never opens a window
const BENCH_PARRY = {
  get early() { return Tune.get('benchEarly') / 1000; }, get late() { return Tune.get('benchLate') / 1000; }, get rust() { return Tune.get('benchLockout') / 1000; },
};
// what the last press did, one short line for 0.9 s at Station 10 under Bench (pass 3: the HUD's notes, the right-hand panel; one at a time)
const benchCall = (text, color = '#e8e0d8') => {
  if (!(benchParry() && Game.mode === 'playground' && Game.pgStation === 9) || typeof HUD === 'undefined') return;
  HUD.notes = HUD.notes.filter((n) => !n.bench); HUD.notes.push({ text, t: 0, end: 0.9, color, bench: true });
};
// The sky is kinder than a sword (the user, 2026-09-26: hazards were "pretty much impossible to parry"):
// against a hazard, a press up to 0.45 s early or 0.3 s late still answers it.
const HAZARD_EARLY = 0.45, HAZARD_GRACE = 0.3;
const PARRY_FREEZE = HITS.parry.light.freeze, PARRY_FREEZE_HEAVY = HITS.parry.heavy.freeze, PARRY_FREEZE_CAP = HITS.parry.cap; // (the per-hit table, hits.js) // the same short freeze on every contact (capped: weight is read from the dark, the light and the sound)
// The chain: after any parry, a blow that arrives within CHAIN_GRACE seconds (game
// time) is answered too, and extends the chain. Two separate attackers
// swinging a beat apart need one read, not two impossible ones.
const CHAIN_GRACE = 0.3;
const GLINT_LEAD = 0.42, GLINT_LEAD_HEAVY = 0.55;
// the Counter needs 6 Weight by default (GDD 6.2): Tune.get('costRelease')
// Weight is force converted (the user, 2026-09-28: "I just parried a beam and got like 20 parries... but then I parry this big
// fat hits and still get one... whereas the whole logic is converting incoming force into weapon"). A parried blow is worth its
// damage, a little more than in proportion so a big telegraphed blow pays clearly more: 12 damage is one Weight, a beam's 4-damage
// tick a quarter, a brute's 26 slam over two and a half. One-Cut blows (999) count as 48. Fractions carry over to the next parry.
const WEIGHT_PER_DMG = 12, WEIGHT_CURVE = 1.25, WEIGHT_FORCE_CAP = 48;
function weightOf(s) { const d = Math.min(WEIGHT_FORCE_CAP, Math.max(1, s.dmg || WEIGHT_PER_DMG)); return Math.pow(d / WEIGHT_PER_DMG, WEIGHT_CURVE); }

const TIER_NAMES = ['', 'EMBER', 'TIDE', 'GALE', 'THUNDER', 'ECLIPSE', 'HEAVEN', 'VOID'];
function tierThreshold(k) { let t = 5, inc = 7; for (let i = 1; i < k; i++) { t += inc; inc += 2; } return t; }
function tierFor(streak) { let k = 0; while (streak >= tierThreshold(k + 1)) k++; return k; }
function tierName(k) {
  if (k < TIER_NAMES.length) return TIER_NAMES[k];
  const Rn = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  return 'BEYOND ' + (Rn[k - TIER_NAMES.length] || (k - TIER_NAMES.length + 2));
}
// What each tier of the streak gives, kept while it lasts (the user, 2026-10-05: "Why are the streak rewards exactly what I said, be
// creative man, add more shit, that the player might enjoy and wanna hound after", and of a hit: "streaks ending is the whole point, you
// dont loose the weight you have built up, but you still have a streak to defend!"). On top of every tier's +10% Weight and +5% damage.
const STREAK_PERKS = [null,
  { name: 'SECOND WIND', short: 'MEND', text: 'each parry mends 2 health' },
  { name: 'QUICKENED', short: 'QUICK', text: 'charges climb a quarter faster' },
  { name: 'FLEET', short: 'FLEET', text: 'a second air dash, 10% faster on foot' },
  { name: 'STATIC', short: 'STATIC', text: 'your cuts arc to the nearest other enemy' },
  { name: 'GENEROUS', short: 'GIFT', text: 'two more free marks, Counters cost a quarter less' },
  { name: 'HALO', short: 'HALO', text: 'one hit forgiven: health, not the streak' },
  { name: 'VOID', short: 'VOID', text: 'a parry staggers everyone near you' }];
const perkAt = (k) => STREAK_PERKS[k] || { name: 'BEYOND', short: `+${k - 7}`, text: `Counters start ${k - 7} level${k > 8 ? 's' : ''} charged` };
const TIER_HUE = [190, 28, 200, 160, 55, 280, 45, 0, 320, 100, 220];
const tierHue = (k) => TIER_HUE[k % TIER_HUE.length];
const tierColor = (k, l = 70) => k > 0 ? hsl(tierHue(k), 100, l) : COL.cyan;
const panOf = (x, z) => { const r = Cam.right(_v2); return clamp((x - Cam.pos.x) * r.x * 0.12 + (z - Cam.pos.z) * r.z * 0.12, -1, 1); };

const Combat = {
  barrages: new Map(), nextId: 1,
  pending: [],
  flow: { active: false, set: new Set(), lastLive: 0, count: 0, t: 0 },
  streak: 0, best: 0, debt: 0, tier: 0, perkAt: -9, chainUntil: -9,
  // the tuning panel's attackers, plus what an Arcade wave adds (late waves, a partner, FRENZY). A plain number here threw: arcade.js
  // assigned to the getter and every Arcade run broke at its first wave (CS-145, found by the trailer recorder, 2026-10-01)
  tokens: { meleeBonus: 0, get melee() { return Tune.get('attackers') + this.meleeBonus; }, ranged: 2 },
  used: { melee: new Set(), ranged: new Set() },
  stats: { parries: 0, walls: 0, bestWall: 0, releases: 0, kills: 0 },

  reset(full = true) {
    this.barrages.clear(); this.pending.length = 0;
    this.flow.active = false; this.flow.set.clear(); this.flow.count = 0; this.chainUntil = -9;
    this.used.melee.clear(); this.used.ranged.clear(); this.tokens.meleeBonus = 0;
    this.streak = 0; this.tier = 0; this.halo = false; this.debt = 0; this.carry = 0; this.beamCarry = 0; // (the halo too: a reset left the last run's kept streak armed)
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
    if (typeof Oath !== 'undefined' && Oath.take(s)) return 'parry'; // a body down beside you keeps the oath: it parries this one (oath.js)
    const charging = P.state === 'gather'; // gathering a Counter is a commitment (GDD 6: a hit while charging costs the charge): the Wall doesn't carry you, just as a press would cancel it
    const bench = benchParry(); // (the bench: no Wall, no chain, no dodge, no dash: only the press answers)
    if (!bench && this.flow.active && !charging) { this.autoParry(s); return 'auto'; }
    if (!bench && Time.game <= this.chainUntil && this.chainable(s) && !charging) { this.autoParry(s); return 'auto'; }
    if (P.parryActive()) { if (bench && !s.hazard) benchCall(`CLEAN · ${Math.round((Time.real - (P.parryPressAt ?? Time.real)) * 1000)} MS EARLY`, '#9fe8ff'); this.parry(s); return 'parry'; }
    if (s.teach && ParryTeach.wide(s) && Time.real - (P.parryPressAt ?? -9) < PT.EARLY && P.state !== 'dead') { P.rust = 0; P.caught = true; this.parry(s); return 'parry'; } // co-op's teach: pressed early, still a read (parryteach.js)
    if (!bench && P.dodgeWin > 0) { this.dodge(s); return 'dodge'; }
    if (!bench && P.dashIframes > 0) { s.onDodge && s.onDodge(); return 'dodge'; }
    if (s.hazard && Time.real - (P.parryPressAt ?? -9) < HAZARD_EARLY) { P.rust = 0; P.caught = true; this.parry(s); return 'parry'; } // pressed a little early for the sky: still a read
    if (s.proj) s.proj.held = true;
    this.pending.push({ s, t: s.hazard ? HAZARD_GRACE : s.teach && ParryTeach.wide(s) ? PT.LATE : parryGrace() });
    return 'pending';
  },
  // The roof, met by the one parry (CS-157, the user, 2026-10-01: "why can't I parry fall damage??"). A hard landing is a blow
  // from below: pressed on the way down (as early as a sky hazard, HAZARD_EARLY) or a hair after (the grace), it's parried, the
  // same parry as any other (rule 1), weighted by the fall; carried by the Wall too. Unanswered, miss() takes the fall as before.
  // No Weight for it (friendly): nothing to farm by jumping off roofs.
  ground(s, miss) {
    const P = Player; s.friendly = true; s.ground = true;
    if (this.flow.active && P.state !== 'gather') { this.autoParry(s); return true; }
    if (P.parryActive() || Time.real - (P.parryPressAt ?? -9) < HAZARD_EARLY) { /* pressed early on the way down: a read, as for the sky's hazards (its whiff's rust forgiven) */ P.caught = false; P.rust = 0; P.parryWin = Math.max(P.parryWin, 0.02); this.parry(s); return true; }
    this.pending.push({ s, t: parryGrace(), miss }); return false;
  },
  onParryOpened() { if (!this.pending.length) return; if (benchParry()) { const p = this.pending.shift(); p.s.lateBy = parryGrace() - p.t; if (!p.s.hazard && !p.miss) benchCall(`CLEAN · ${Math.round(p.s.lateBy * 1000)} MS LATE`, '#9fe8ff'); if (p.s.proj) p.s.proj.held = false; this.parry(p.s); return; } /* (the bench: the earliest blow only) */ const list = this.pending.splice(0); for (const p of list) { p.s.lateBy = parryGrace() - p.t; this.parry(p.s); } }, // lateBy: how far after the blow the press came
  // the same grace as the parry: a dash pressed a hair after contact still reads it
  onDodgeOpened() { if (!this.pending.length || benchParry()) return; const list = this.pending.splice(0); for (const p of list) { if (p.miss) { this.pending.push(p); continue; } /* the ground can't be dodged */ if (p.s.proj) p.s.proj.held = false; this.dodge(p.s); } },
  dodge(s) {
    if (s.onDodge) s.onDodge();
    if (!Player.dodgeCredited && Player.state !== 'dead') Player.onPerfectDodge(s);
  },

  update(dtReal) {
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const p = this.pending[i];
      if (Time.hitstop <= 0) p.t -= dtReal;
      if (p.t > 0) continue;
      this.pending.splice(i, 1);
      const P = Player, s = p.s;
      if (s.proj) s.proj.held = false;
      if (P.state === 'dead') { s.onHit && s.onHit(true); continue; }
      if (p.miss) { p.miss(); continue; } // the ground, unanswered: the fall as it always was
      const b = s.barrage && this.barrages.get(s.barrage); if (b) b.reached++;
      if (benchParry() && !s.hazard) { // (the bench: the blow landed; when it met the press, said once: pass 3)
        const at = Time.real - (parryGrace() - p.t), since = at - (P.parryPressAt ?? -9); this.benchLanded = { at };
        if (!P.caught && since > BENCH_PARRY.early && since < 0.8 && (P.lockedAt ?? -9) < (P.parryPressAt ?? -9)) benchCall(`EARLY BY ${Math.round((since - BENCH_PARRY.early) * 1000)} MS`, '#ffcf5a');
      }
      if (P.guarding && P.state !== 'gather' && s.pierce) { FX.text(P.x, P.y + 2.3, P.z, 'GUARD PIERCED', { size: 16, color: COL.red, life: 0.8, pop: 1.4 }); this.hit(s); } // parry-only (GDD 4.4)
      else if (P.guarding && P.state !== 'gather') this.block(s);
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

  addWeight(w) { this.carry = (this.carry || 0) + w; const whole = Math.floor(this.carry + 1e-6); this.carry -= whole; this.debt += whole; }, // Weight with no parry behind it (Tune: Weight per hit)
  // The streak rewards you (the user, 2026-10-05: "Streaks should have bonuses, for example more weight per parry, increased damage or
  // something? Streaks should defietely reward you"): each tier, +10% Weight per parry and +5% damage, no ceiling (Counters keep their +12%)
  weightBonus() { return 1 + 0.1 * this.tier; },
  chargeRate() { return this.tier >= 2 ? 1.25 : 1; }, // QUICKENED
  fleet() { return this.tier >= 3; }, // FLEET
  dmgBonus() { return 1 + 0.05 * this.tier; },
  gain(n = 1, w = n) { // n: parries for the streak; w: the Weight it's worth (fractions carry)
    this.streak += n; this.carry = (this.carry || 0) + w * Tune.get('weightMult') * this.weightBonus(); const whole = Math.floor(this.carry + 1e-6); this.carry -= whole; this.debt += whole;
    if (n > 0 && Player.def.onStreak) Player.def.onStreak(Player, n); // the hero hears it (Clyde's gun climbs a rung per parry)
    this.best = Math.max(this.best, this.streak);
    this.stats.parries += n;
    const t = tierFor(this.streak);
    if (t > this.tier) { this.tier = t; Game.onTierUp(t); if (t >= 6) this.halo = true; const p = perkAt(t); HUD.notes.push({ text: `${tierName(t)} · ${p.name}: ${p.text}`, t: 0, color: tierColor(t, 78) }); } // HALO is earned again at each tier from 6
    if (n > 0) HUD.bumpStreak();
  },
  breakStreak() {
    if (this.streak >= 3) HUD.streakBroken(this.streak);
    this.streak = 0; this.tier = 0; this.halo = false;
    // (the Weight is no longer touched: since 2026-10-05 it's kept until spent)
  },
  // Weight a hit took (half of it, or all of it when the hit breaks a charge), and what share of it that was: the hero hears it (the
  // user, 2026-10-03, of Clyde's gun: "however much weight you loose on hit, it drops u by that much")
  lostToHit(n, share = 1) { if (n > 0 && Player.def.onHitLoss) Player.def.onHitLoss(Player, n, share); },

  // ═════════════════════════════════════════════════════════════════════════
  //  THE ANSWER — pressed or carried, it is the same parry
  // ═════════════════════════════════════════════════════════════════════════
  // The chain carries any blow except the middle of a barrage nobody read from
  // the front: fluking cut five of twelve must not buy the other seven.
  chainable(s) {
    const b = s.barrage && this.barrages.get(s.barrage);
    return !b || b.reached === 0 || s.index <= 1;
  },
  parry(s) { this.answer(s, false); },
  autoParry(s) { this.answer(s, true); },
  answer(s, carried) {
    const f = this.flow;
    const b = s.barrage && this.barrages.get(s.barrage);
    const front = !!b && b.total >= 3 && (b.reached === 0 || s.index <= 1);
    if (b) b.reached++;
    const heavy = s.weight === 'heavy', cls = Deflect.classify(s);
    if (!s.friendly) { // a partner's blade parried is worth no Weight: nothing to farm
      const w = weightOf(s);
      if (s.kind === 'beam') { this.beamCarry = (this.beamCarry || 0) + w; const n = Math.floor(this.beamCarry + 1e-6); this.beamCarry -= n; this.gain(n, w); } // a held beam counts for the streak by its force too, not per tick
      else this.gain(1, w);
    }
    const bench = benchParry(); // (the bench: no chain, no mend, no posture from a parry, no Wall)
    if (!bench) this.chainUntil = Time.game + CHAIN_GRACE;
    if (!bench && !s.friendly && this.tier >= 1) Player.gainHp(2); // SECOND WIND
    if (!bench && !s.friendly && this.tier >= 7 && Time.real - (this.voidAt || -9) > 0.3) { // VOID: the parry's force goes out through everyone near (posture, never health: GDD 6.1b)
      this.voidAt = Time.real; const P = Player; FX.ring(P.x, P.y + 0.06, P.z, 0.4, 4.5, { color: tierColor(7, 60), life: 0.35, thick: 0.08, ground: true });
      for (const e of Enemies.list) if (e.alive && e.state !== 'spawn' && Math.hypot(e.x - P.x, e.z - P.z) < 4.5 + e.r) { e.freezeFor(0.25); if (e.postureMax) { e.posture = (e.posture || 0) + 1; if (e.posture >= e.postureMax && e.state !== 'broken') e.breakPosture(); } }
      Sound.streakVoid();
    }
    Player.onParry(s, heavy, cls);
    if (s.onParry) s.onParry({ manual: !carried, auto: carried, heavy, caught: !!s.caught }); // (caught: Clyde's Catch holds a boss's weapon still, enemies.js)
    Deflect.fx(s, cls); // the look and sound of the answer, by what was answered (deflect.js)
    if (Game.mode === 'playground' && Game.pgStation === 9) Dojo.report(cls, s, carried);
    this.tierPerks(s);
    if (bench) { /* no Wall */ } else if (f.active) { f.count++; f.lastLive = Time.real; if (front) f.set.add(b.id); } // any answered blow keeps the Wall up
    else if (front) this.startFlow(b);
    Game.onParry(s, !carried);
  },

  // ═════════════════════════════════════════════════════════════════════════
  //  THE WALL — one read at the front of a barrage; the rest are answered
  // ═════════════════════════════════════════════════════════════════════════
  startFlow(b) {
    const f = this.flow;
    f.active = true; f.set.clear(); f.set.add(b.id); f.count = 1; f.t = 0; f.lastLive = Time.real;
    Game.onFlowStart(b);
  },
  endFlow() {
    const f = this.flow;
    if (!f.active) return;
    f.active = false;
    this.stats.walls++; this.stats.bestWall = Math.max(this.stats.bestWall, f.count);
    Sound.flowEnd(f.count);
    Player.onFlowEnd(f.count);
    for (const id of f.set) { const b = this.barrages.get(id); if (b && b.source && b.source.alive && b.kind === 'melee') b.source.breakPosture(true); }
    Game.onFlowEnd(f.count);
    f.set.clear();
  },

  // Deep streaks make every parry more violent — at most once every 0.35s, so
  // a Wall of twenty answers doesn't become twenty explosions.
  tierPerks(s) {
    const t = this.tier, P = Player;
    if (t < 3 || Time.real - this.perkAt < 0.35) return;
    this.perkAt = Time.real;
    const r = 2.6 + t * 0.2; // deep in a streak, parries ring outward: a flourish only. A parry never costs
    FX.ring(P.x, P.y + 0.05, P.z, 0.2, r, { color: tierColor(t), life: 0.3, thick: 0.06, ground: true }); // the attacker health (GDD 6.1b); the prototype's damaging burst and crescent are gone
  },

  block(s) {
    const heavy = s.weight === 'heavy', med = s.weight === 'medium';
    const dmg = Math.ceil(s.dmg * (heavy ? 0.4 : med ? 0.25 : 0.15) * Tune.get('enemyDmg'));
    Player.onBlock(s, dmg, heavy);
    if (s.onBlock) s.onBlock(); else if (s.onHit) s.onHit(false);
    FX.burst(s.x, s.y, s.z, heavy ? 18 : 8, { dir: [s.fx - s.x, 0.3, s.fz - s.z], spread: 1.2, speed: [2, 6], colors: [COL.ember, COL.gold], life: [0.1, 0.3] });
    const B = HITS.block, w = heavy ? 'heavy' : 'light'; // (its answers: the per-hit table, hits.js)
    FX.glow(s.x, s.y, s.z, B.light.glow[0], COL.ember, B.light.glow[1]);
    Time.freeze(B.freeze[w]);
    Cam.addTrauma(B.camera.trauma[w]);
    Sound.block({ pan: panOf(s.x, s.z), heavy });
  },

  hit(s) {
    const P = Player, H = HITS.hurt, C = H.camera; // (its answers: the per-hit table, hits.js)
    P.takeHit(s);
    if (s.onHit) s.onHit(false);
    if (benchParry()) { if (s.src && s.src.freezeFor) s.src.freezeFor(0.06); } else { Time.freeze(H.freeze); Time.slowmo(...H.slow); } // (the bench, pass 3: the world never stops for a blow that lands either, only its blade; the string keeps its rhythm)
    FX.redFlash = H.light.red; FX.chroma = Math.max(FX.chroma, H.light.chroma); FX.floodTo(...H.light.flood); Touch.haptic(H.haptic);
    { const bx = P.x - s.fx, bz = P.z - s.fz, L = Math.hypot(bx, bz) || 1, r = Cam.right(_v1), lat = (bx * r.x + bz * r.z) / L;
      Cam.addTrauma(C.trauma); Cam.kickDir(bx / L, 0, bz / L, C.kick); Cam.tilt(-Math.sign(lat || 1) * C.tilt); Cam.snapKick(lat, C.snap[0], C.snap[1]); P.ribbonKick([bx / L, 0.3, bz / L], 0.12); }
    if (!(benchParry() && P.tumble)) FX.ink(P.x, P.y + 1.1, P.z, 18, { dir: [s.x - s.fx, 0.4, s.z - s.fz], spread: 1.2, speed: [2, 6], color: COL.redDeep, accent: COL.red }); // (the bench's throw-down: her skid's own grit and dust instead, veemove.js benchTumble)
    FX.star(s.x, s.y, s.z, 0.8, { color: COL.red, life: 0.18 });
    Sound.hurt({ pan: 0, big: s.dmg >= H.bigAt });
  },
};
