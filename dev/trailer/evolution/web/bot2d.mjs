// Shared bot helpers for Counterstance 2D takes (page-side reactive parry + frame stepping)
export const installBot = (c) => c.js(() => {
  window.__bot = {
    S() {
      const P = Player;
      const hb = P.hurtbox;
      const out = {
        px: P.x, py: P.y, vx: P.vx, vy: P.vy, st: P.state, gnd: P.onGround, face: P.facing, hp: P.hp,
        pw: P.parryWin, rust: P.rust, combo: P.combo, airJ: P.airJumps, dashCD: P.dashCD, gl: P.gatherLevel, iai: P.iaiLevel,
        debt: Combat.debt, streak: Combat.streak, tier: Combat.tier, flow: Combat.flow.active, flowN: Combat.flow.count,
        ts: Time.scale, hs: Time.hitstop, gs: Game.state, wave: Game.wave, rem: Game.remaining(), release: !!Game.release,
        en: Enemies.list.filter(e => e.alive).map(e => ({ t: e.type, x: e.x, y: e.y, st: e.state, hp: e.hp, gl: e.glintT, post: e.posture, fl: e.cfg.fly })),
        pr: Threats.projs.filter(p => !p.reflected && !p.dead).length,
        np: Combat.stats.parries, nk: Combat.stats.kills, nr: Combat.stats.releases, wall: Combat.stats.walls, blocked: P.guardShake,
      };
      return out;
    },
    // returns true when a parry press now would land on the next contact
    threat(horizon = 0.09) {
      const P = Player;
      this.best = 9;
      const sc0 = 1;
      if (P.state === 'dead' || P.state === 'release' || Game.release) return false;
      const gate = P.rust > 0 || (P.parryWin > 0 && !P.caught) || Combat.flow.active;
      const sc = Math.max(Time.scale, 0.02);
      if (Time.hitstop > 0) return false;
      const hb = P.hurtbox;
      let best = 9;
      // melee
      for (const e of Enemies.list) {
        if (!e.alive || e.state !== 'attack' || !e.atk || !e.atk.def || !e.atk.def.hits || !e.atk.def.hits.length) continue;
        const at = e.atk; if (at.next === undefined || at.next >= at.def.hits.length) continue;
        const h = at.def.hits[at.next];
        const tth = (h.t - at.t) / sc;
        if (tth < -0.05) continue;
        const f = e.facing, s = e.scale;
        const box = { x: e.x + (f > 0 ? h.box[0] * s : -h.box[1] * s) - 24, y: e.y + h.box[2] * s - 20, w: (h.box[1] - h.box[0]) * s + 48, h: (h.box[3] - h.box[2]) * s + 40 };
        if (!rectsOverlap(box, hb)) continue;
        best = Math.min(best, tth);
      }
      // projectiles
      for (const p of Threats.projs) {
        if (p.dead || p.reflected || p.held || p.ignoreT > 0) continue;
        if (p.kind === 'crescent') continue;
        const reach = { x: hb.x - REACH, y: hb.y - REACH, w: hb.w + REACH * 2, h: hb.h + REACH * 2 };
        let x = p.x, y = p.y, vx = p.vx, vy = p.vy;
        for (let t = 0; t < 0.4; t += 1 / 120) {
          if (p.kind === 'wave') { if (Math.abs(x - P.x) < 22 + REACH && P.y > p.groundY - 50) { best = Math.min(best, t / sc); break; } }
          else if (rectCircle(reach, x, y, p.r)) { best = Math.min(best, t / sc); break; }
          vy += p.grav * (1 / 120); x += vx / 120; y += vy / 120;
        }
      }
      // beams
      for (const b of Threats.beams) { if (!b.dead && b.contact && b.tickT > b.tick - 0.06) best = Math.min(best, 0.0); }
      // lightning
      for (const h of Threats.hazards) if (h.k === 'lightning' && !h.struck && Math.abs(P.x - h.x) < 36 && P.y > h.y - 260) best = Math.min(best, (h.T - h.t) / sc);
      this.best = best; if (gate) return false; return best <= horizon && best > -0.1;
    },
    // pending enemy attack info for tactics
    nextHit(e) { return null; },
  };
  return true;
});

export class Bot {
  constructor(c) { this.c = c; this.keys = {}; this.pk = 0; this.autoParry = true; this.autoHeal = true; this.last = null; this.parries = 0; }
  async key(k, on) { if (!!this.keys[k] === on) return; this.keys[k] = on; if (on) await this.c.down(k); else await this.c.up(k); }
  // advance exactly one frame, with reactive parry
  async f() {
    const c = this.c;
    if (this.pk > 0) { this.pk--; if (this.pk === 0 && !this.holdParry) await this.key('KeyK', false); }
    const s = await c.js((auto) => { const b = __bot; const s = b.S(); const th = b.threat(); s.thr = auto ? th : false; s.tth = b.best; if (Player.hp < 45 && Game.state === 'play') Player.hp = 70; return s; }, this.autoParry);
    this.ev(s);
    this.last = s;
    if (process.env.DBG && (s.tth < 0.5 || s.thr)) this.c.log(`DBG thr=${s.thr} tth=${s.tth.toFixed(3)} pw=${s.pw.toFixed(2)} rust=${s.rust.toFixed(2)} st=${s.st} px=${s.px.toFixed(0)} flow=${s.flow} en=${s.en.map(e=>e.t+':'+e.st+':'+e.x.toFixed(0)).join(',')} ts=${s.ts.toFixed(2)}`);
    if (s.thr && this.pk === 0) { await this.key('KeyK', true); this.pk = 3; this.parries++; }
    await c.wait(1 / 60);
    return s;
  }
  async fast(pred, max = 8) {
    const n = Math.round(max * 60);
    for (let i = 0; i < n; i++) {
      const s = await this.c.js(() => { const b = __bot; const s = b.S(); b.threat(); s.tth = b.best; return s; });
      this.last = s;
      if (pred(s)) return s;
      await this.c.idle(1 / 60);
    }
    return this.last;
  }
  ev(s) {
    const p = this.prev, f = this.c.frame, L = (m) => console.log(`EV f${f} ${m}`);
    if (p) {
      if (s.np > p.np) L(`parry (total ${s.np}) flow=${s.flow} wave=${s.wave}`);
      if (s.flow && !p.flow) L('FLOW start');
      if (!s.flow && p.flow) L('FLOW end');
      if (s.nk > p.nk) L(`kill (total ${s.nk})`);
      if (s.nr > p.nr) L('RELEASE');
      if (s.st !== p.st && ['plunge','iaiCharge','iai','slide','dash','gather','release','hurt','dead'].includes(s.st)) L('player ' + s.st);
      if (s.hp < p.hp - 3) L(`HIT hp ${p.hp.toFixed(0)}->${s.hp.toFixed(0)}`);
      if (s.wave !== p.wave) L('wave ' + s.wave);
      if (s.airJ < p.airJ && !s.gnd) L('double jump');
      if (s.combo !== p.combo && s.combo > 0) L('combo ' + s.combo);
      if (s.en.length !== p.en.length) L('enemies ' + s.en.map(e => e.t).join(','));
    }
    this.prev = s;
  }
  async frames(n) { for (let i = 0; i < n; i++) await this.f(); return this.last; }
  async secs(t) { return this.frames(Math.round(t * 60)); }
  // loop until predicate on state true or timeout (sec); returns state
  async until(pred, max = 6) { const n = Math.round(max * 60); for (let i = 0; i < n; i++) { const s = await this.f(); if (pred(s)) return s; } return this.last; }
  async tapKey(k, fr = 3) { await this.key(k, true); await this.frames(fr); await this.key(k, false); }
}
