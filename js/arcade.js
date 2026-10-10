// ─── Counterstance 3D · Arcade, rebuilt for co-op ────────────────────────────
// The user, 2026-09-26: "the arcade mode needs to be more extravagant, cuz that's kinda the only mode
// worth playing in CO OP." So every wave has a name and a twist, every fifth is a boss with an
// entrance, gold-rimmed elites come in, there's a shared score with a multiplier, a tally at the end of
// each wave that pays for going untouched, and it scales for two. The host runs the waves; the guest is
// told what's happening (wave cards, tallies, score) and plays in it.
'use strict';

// A wave's twist. Each changes what comes and how the world behaves.
const ARCADE_MODS = {
  '':        { name: '', names: ['THE QUESTION', 'FROM EVERY SIDE', 'THE ROOF', 'NIGHT SHIFT'] },
  SWARM:     { name: 'SWARM', sub: 'MANY, AND QUICK', names: ['THE CROWD', 'THE TIDE', 'A HUNDRED HANDS'] },
  CROSSFIRE: { name: 'CROSSFIRE', sub: 'LEAD AND FIRE FROM RANGE', names: ['LEAD AND FIRE', 'THE FIRING LINE', 'NO COVER'] },
  ELITES:    { name: 'ELITES', sub: 'THE GOLD ONES HIT BACK HARDER', names: ['GOLD EDGES', 'THE BEST OF THEM', 'CROWNS'] },
  STORM:     { name: 'STORM', sub: 'THE SKY JOINS IN', names: ['WEATHER', 'THE CITY FALLS', 'THUNDERHEAD'] },
  BLACKOUT:  { name: 'BLACKOUT', sub: 'READ THE GLINTS', names: ['LIGHTS OUT', 'NEW MOON', 'IN THE DARK'] },
  FRENZY:    { name: 'FRENZY', sub: 'NO BREATH BETWEEN BLOWS', names: ['NO BREATH', 'RED LINE', 'THE RUSH'] },
};
const ARCADE_CYCLE = ['', 'SWARM', 'CROSSFIRE', 'ELITES', null, 'STORM', 'FRENZY', 'BLACKOUT', 'ELITES', null]; // null: a boss
const ARCADE_BOSSES = [['duelist', 'THE DUELIST', 'THE SWORD THAT WAITS'], ['dancer', 'THE DANCER', 'A HUNDRED CUTS, ONE BODY'], ['brute', 'THE WALL', 'IT DOES NOT MOVE FOR YOU'], ['herald', 'THE ONE CUT', 'EVERY BLOW KILLS · ONE COMES WITHOUT WARNING']];
const ARCADE_COST = { ronin: 1, gunner: 1.2, brute: 2.6, dancer: 2.2, caster: 2.2 };

const Arcade = {
  score: 0, shown: 0, pops: [], best: store.get('arcadeBest', 0), plan: null, stats: null, card: null, boss: null, darkT: 0,

  mult() { return 1 + Combat.tier * 0.25 + (Net.connected ? 0.25 : 0); },
  add(n, x, y, z, fromNet = false) { // shared in co-op: what either of you earns, both of you see
    n = Math.round(n); if (!n) return;
    this.score += n; if (this.score > this.best) { this.best = this.score; store.set('arcadeBest', this.best); }
    if (x !== undefined) FX.text(x, y, z, `+${n}`, { size: 13 + Math.min(12, n / 60), color: n >= 300 ? COL.gold : '#e8e0d8', life: 0.7, pop: 1.25 });
    if (!fromNet && Net.connected) Net.send('ev', { t: 'pts', n });
  },

  // ── the plan for wave n ──
  planWave(n) {
    const bossWave = n % 5 === 0, coop = Net.connected;
    let modKey = bossWave ? null : ARCADE_CYCLE[(n - 1) % ARCADE_CYCLE.length];
    if (!bossWave && n > 10 && chance(0.4)) modKey = pick(['SWARM', 'CROSSFIRE', 'ELITES', 'STORM', 'FRENZY', 'BLACKOUT']);
    const mod = modKey === null ? null : ARCADE_MODS[modKey];
    const spawns = [], hz = {};
    const eliteChance = modKey === 'ELITES' ? 0.4 : n > 10 ? 0.15 : n > 5 ? 0.06 : 0;
    const hpScale = (1 + Math.max(0, n - 6) * 0.05) * (coop ? 1.25 : 1);
    let budget = (3.5 + n * 1.5) * (coop ? 1.55 : 1) * (modKey === 'SWARM' ? 1.5 : 1) * ([0.6, 1, 1.45][Settings.get('arcadeCount')] ?? 1); // Settings → Enemies
    let pool = n < 3 ? [['ronin', 3], ['gunner', 1]] : n < 5 ? [['ronin', 3], ['gunner', 2], ['brute', 1]] : [['ronin', 3], ['gunner', 2], ['brute', 1.5], ['dancer', 1], ['caster', 1.2]];
    if (modKey === 'SWARM') pool = [['ronin', 6], ['dancer', 0.5]];
    if (modKey === 'CROSSFIRE') pool = [['gunner', 4], ['caster', 2.5], ['ronin', 1]];
    let t = 0;
    if (bossWave) { // the boss, and a little company
      const [type, bname, bsub] = ARCADE_BOSSES[(n / 5 - 1) % ARCADE_BOSSES.length];
      spawns.push([type, 1.6, { boss: true, elite: true, hpMult: (type === 'duelist' || type === 'herald' ? 1 : type === 'brute' ? 4 : 5) * (1 + n / 12) * (coop ? 1.4 : 1) }]);
      this.bossName = [bname, bsub];
      budget *= 0.35; t = 6;
    }
    const weighted = (opts) => { const tot = opts.reduce((q, o) => q + o[1], 0); let r = rand(0, tot); for (const o of opts) { r -= o[1]; if (r <= 0) return o[0]; } return opts[0][0]; };
    while (budget > 0.8) {
      const type = weighted(pool), cost = ARCADE_COST[type];
      if (cost > budget + 0.5) { budget -= 0.5; continue; }
      const elite = chance(eliteChance);
      spawns.push([type, t, { hpMult: hpScale * (modKey === 'SWARM' ? 0.7 : 1), elite, frenzy: modKey === 'FRENZY' }]);
      budget -= cost * (elite ? 1.8 : 1); t += rand(0.5, modKey === 'SWARM' ? 0.9 : 2);
    }
    if (n >= 4 || modKey === 'STORM') { hz.lightning = Math.max(3.5, 10 - n * 0.25); hz.rain = Math.max(5, 13 - n * 0.3); }
    if (n >= 7) hz.gust = Math.max(6, 15 - n * 0.3);
    if (n >= 9) hz.artillery = Math.max(5, 13 - n * 0.3);
    if (n >= 6 || modKey === 'CROSSFIRE') hz.sniper = modKey === 'CROSSFIRE' ? 6 : Math.max(7, 16 - n * 0.3); // read it by ear
    if (n >= 8 || modKey === 'STORM') hz.embers = modKey === 'STORM' ? 7 : Math.max(8, 15 - n * 0.3);
    if (modKey === 'STORM') { hz.lightning = 2.6; hz.rain = 5; hz.gust = 7; hz.collapse = 8; }
    if (bossWave) { hz.lightning = 6; }
    const name = bossWave ? this.bossName[0] : pick(mod.names);
    return { n, modKey, mod, boss: bossWave, name, over: bossWave ? `WAVE ${n} · BOSS · ${this.bossName[1]}` : `WAVE ${n}${mod.name ? ' · ' + mod.name + ' · ' + mod.sub : ''}`, spawns, hazards: hz };
  },

  // ── Game.startWave, rebuilt ──
  startWave(n) {
    const G = Game;
    G.wave = n; G.waveT = 0; G.interT = 0;
    this.stats = { t0: Time.game, kills: 0, parries: 0, hurt: false, elites: 0 }; this.card = null; this.boss = null;
    if (Net.guest_) { G.queue = []; G.hz = {}; return; } // the host runs the waves and tells us
    const plan = this.plan = this.planWave(n);
    G.queue = plan.spawns.map((q) => ({ type: q[0], t: q[1] + 1.4, opts: q[2] || {} }));
    G.hz = plan.hazards; G.hzT = {}; for (const k in G.hz) G.hzT[k] = G.hz[k] * rand(0.5, 0.9) + 3;
    World.storm = clamp01((n - 2) / 6 + (plan.modKey === 'STORM' ? 0.5 : 0));
    Combat.tokens.meleeBonus = (n >= 8 ? 1 : 0) + (Net.connected ? 1 : 0) + (plan.modKey === 'FRENZY' ? 2 : 0); // on top of the tuned attackers (2 by default, as the old base)
    Combat.tokens.ranged = 2 + (Net.connected ? 1 : 0) + (plan.modKey === 'CROSSFIRE' ? 1 : 0);
    this.card0 = { n, name: plan.name, over: plan.over, boss: plan.boss, modKey: plan.modKey, storm: r3(World.storm) }; // what the guest is shown (with the mode, when a run starts)
    this.announce(this.card0);
    if (Net.host_ && !Net.starting) Net.send('ev', { t: 'wave', ...this.card0 });
  },
  announce(w) { // the wave card: the whole roof answers it (each machine plays its own)
    Game.wave = w.n; this.modKey = w.modKey;
    if (Net.guest_ && w.storm !== undefined) World.storm = w.storm;
    Game.banner = { text: w.name, over: w.over, t: 0, n: w.n, boss: w.boss };
    Net.muted++;
    try {
      Sound.hush(w.boss ? 0.5 : 0.18); const t0 = Sound.now() + (w.boss ? 0.5 : 0.18); // silence, then one slam as the title lands
      Sound.taiko(t0, 1.3); Sound.dropBoom(t0); if (w.boss) setTimeout(() => { Net.muted++; try { Sound.say('thunderFar'); } finally { Net.muted--; } }, 500);
      const P = Player;
      FX.ring(P.x, P.y + 0.05, P.z, 0.5, 34, { color: w.boss ? COL.red : w.modKey === 'ELITES' ? COL.gold : '#e8e0d8', life: 1.2, thick: 0.1, ground: true });
      if (w.boss) { FX.screenFlash(0.35, '#ff2040'); Game.tableauT = 1.6; } Cam.addTrauma(w.boss ? 0.6 : 0.12);
      if (w.boss) { World.moonCut = 0; FX.blackout(1.2); }
    } finally { Net.muted--; }
  },
  // Game.spawnEnemy: in front of one of you (either hero, in co-op)
  spawnEnemy(q) {
    const heroes = [Player]; if (Net.host_ && Partner.here && Partner.state !== 'dead') heroes.push(Partner);
    const H = pick(heroes.filter((h) => h.state !== 'dead')) || Player;
    const f = H === Player ? Cam.forward(_v1) : _v1.set(Math.sin(H.yaw), 0, Math.cos(H.yaw));
    const a = Math.atan2(f.x, f.z) + rand(-1.1, 1.1), r = q.opts.boss ? 10 : rand(8, 13);
    const [x, z] = World.clampInside(H.x + Math.sin(a) * r, H.z + Math.cos(a) * r, 1.5);
    const e = Enemies.spawn(q.type, x, z, { ...q.opts, spawn: q.type === 'caster' ? 'fade' : 'drop' });
    const gy = World.groundAt(x, z);
    FX.ring(x, gy + 0.04, z, 1.6, 0.2, { color: e.elite ? COL.gold : e.cfg.rim, life: 0.6, thick: 0.06, ground: true, ease: 'inCubic' });
    if (q.opts.boss) { // the entrance: the sky splits over where it lands
      this.boss = e;
      Threats.lightning(x, z); FX.text(x, gy + 3.2, z, this.bossName ? this.bossName[0] : 'BOSS', { size: 30, color: COL.red, life: 2.2, pop: 1.8 });
      FX.impactFrame(x, gy + 1, z, { dur: 0.14, mode: 'color', color: '#ff2040' }); Cam.addTrauma(0.8);
    }
  },

  // ── as it happens ──
  onKill(e) {
    if (Game.mode !== 'arcade' || Net.guest_) return;
    this.stats.kills++; if (e.elite) this.stats.elites++;
    const c = e.center, base = e.opts && e.opts.boss ? 1500 : e.elite ? 180 : 50 + e.maxHp * 0.3;
    this.add(base * this.mult(), c[0], c[1] + 1.4, c[2]);
    if (e === this.boss) this.bossDown(e);
  },
  bossDown(e) { // both machines (the guest hears of it from the host's 'die')
    if (e !== this.boss) return;
    this.boss = null;
    Net.muted++; try { FX.screenFlash(0.4, '#fff3c8'); Sound.bossFelled(); Cam.addTrauma(0.6); FX.text(e.x, e.y + 3 * e.scale, e.z, 'FELLED', { size: 34, color: COL.gold, life: 2, pop: 2 }); } finally { Net.muted--; }
  },
  onParry() { if (Game.mode !== 'arcade') return; if (this.stats) this.stats.parries++; this.add(10 * this.mult()); },
  onHurt() { if (Game.mode !== 'arcade' || !this.stats) return; if (!this.stats.hurt) { this.stats.hurt = true; if (Net.guest_) Net.send('ev', { t: 'hurt' }); } },
  // the host: everyone's down on this wave
  onCleared() {
    const G = Game, n = G.wave, s = this.stats || { kills: 0, parries: 0, hurt: true, t0: Time.game };
    const secs = Time.game - s.t0, clean = !s.hurt, fast = secs < 20 + n * 4;
    const lines = [[`KILLS`, s.kills], [`PARRIES`, s.parries], [`TIME`, `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`]];
    let bonus = 150 * n; if (clean) { bonus += 400 * n; lines.push(['UNTOUCHED', `+${400 * n}`]); } if (fast) { bonus += 150 * n; lines.push(['SWIFT', `+${150 * n}`]); }
    const card = { n, lines, bonus: Math.round(bonus * this.mult()), clean, t: 0 };
    this.cleared(card);
    if (Net.host_) Net.send('ev', { t: 'clr', card });
    this.add(card.bonus);
    G.interT = 0.001; G.banner = { text: clean ? 'UNTOUCHED' : 'CLEARED', t: 0, n };
  },
  cleared(card) { // both: the tally, and what it pays
    this.card = { ...card, t: 0 };
    Net.muted++; try { Sound.taiko(Sound.now(), 1.2); } finally { Net.muted--; }
    if (Player.state === 'dead' && Net.connected) Net.revive(0.5, 'UP FOR THE NEXT WAVE'); // a cleared wave brings the fallen back
    if (Player.state !== 'dead') Player.hp = Math.max(Player.hp, Player.maxHp * 0.4); if (card.clean) Player.gainOver(30); // a cleared wave brings you up to at least 40%, never beyond what you had (the user, 2026-09-28); going untouched pays in overflow
    if (Combat.flow.active) Combat.endFlow();
  },

  // every frame (host and guest)
  tick(dt) {
    if (Game.mode !== 'arcade') return;
    if (this.card) this.card.t += dt;
    if (this.modKey === 'BLACKOUT' && Game.state === 'play' && !Game.interT) FX.blackout(0.4); // read the glints
    this.shown += (this.score - this.shown) * Math.min(1, dt * 8);
  },

  drawHUD(ctx, s, W, H) {
    if (Game.mode !== 'arcade') return;
    // the score, top right (the implant HUD draws its own under the radar)
    if (!HUD.imp) {
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.font = `${30 * s}px ${FONT.num}`; ctx.fillStyle = COL.paper; ctx.fillText(Math.round(this.shown).toLocaleString('en-US'), W - 34 * s, 98 * s);
    const m = this.mult();
    ctx.font = `${txs(12, s)}px ${FONT.mono}`; ctx.fillStyle = m > 1.4 ? COL.gold : 'rgba(244,239,228,0.6)'; ctx.fillText(HUD.lc(`SCORE ×${m.toFixed(2)}${Net.connected ? ' · TOGETHER' : ''}`), W - 34 * s, 122 * s);
    ctx.fillStyle = 'rgba(244,239,228,0.4)'; ctx.fillText(HUD.lc(`BEST ${this.best.toLocaleString('en-US')}`), W - 34 * s, 140 * s);
    }
    // the boss's bar
    const b = this.boss;
    if (b && b.alive && HUD.imp) HUD.iBoss(ctx, b, this.bossName ? this.bossName[0] : 'BOSS', W, s); // (the implant's: hudimplant.js)
    else if (b && b.alive) {
      const bw = 420 * s, bx = W / 2 - bw / 2, by = 60 * s;
      ctx.textAlign = 'center'; ctx.font = `${txs(13, s)}px ${FONT.mono}`; ctx.fillStyle = COL.red; ctx.fillText(this.bossName ? this.bossName[0] : 'BOSS', W / 2, by - 14 * s);
      ctx.fillStyle = 'rgba(8,6,12,0.7)'; ctx.fillRect(bx - 3 * s, by - 5 * s, bw + 6 * s, 10 * s);
      ctx.fillStyle = b.hp < b.maxHp * 0.3 ? COL.red : '#f4e2b0'; ctx.fillRect(bx, by - 2 * s, bw * clamp01(b.hp / b.maxHp), 4 * s);
    }
    // the tally
    const c = this.card;
    if (c && c.t < 2.6 && HUD.imp) HUD.iTally(ctx, c, W, H, s);
    else if (c && c.t < 2.6) {
      const a = Math.min(1, c.t * 4, (2.6 - c.t) * 2), cx = W / 2, cy = H * 0.5;
      ctx.globalAlpha = a; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(8,6,12,0.55)'; ctx.fillRect(cx - 170 * s, cy - 20 * s, 340 * s, (46 + c.lines.length * 20) * s);
      c.lines.forEach(([k, v], i) => { ctx.font = `${txs(13, s)}px ${FONT.mono}`; ctx.textAlign = 'left'; ctx.fillStyle = k === 'UNTOUCHED' || k === 'SWIFT' ? COL.gold : 'rgba(244,239,228,0.75)'; ctx.fillText(k, cx - 150 * s, cy + i * 20 * s); ctx.textAlign = 'right'; ctx.fillText(String(v), cx + 150 * s, cy + i * 20 * s); });
      ctx.textAlign = 'center'; ctx.font = `${22 * s}px ${FONT.num}`; ctx.fillStyle = COL.gold; ctx.fillText(`+${c.bonus.toLocaleString('en-US')}`, cx, cy + (c.lines.length * 20 + 8) * s);
      ctx.globalAlpha = 1;
    }
  },
};

// Game's wave logic now runs through the arcade
Object.assign(Game, {
  startWave(n) { Arcade.startWave(n); },
  spawnEnemy(q) { Arcade.spawnEnemy(q); },
});
