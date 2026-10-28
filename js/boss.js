// ─── Counterstance · the phase boss: one system on any enemy kind (FB-1076) ──────────────────────────────────────────────────────────────
// HQ, 2026-10-28: "a phase-boss system, js/boss.js, on any enemy kind. The story's first boss is Hal at Day 2's 18:17 street (Storyboard:
// "one of the hardest fights in the game ... Hal, with four phases. His military implants make him faster and stronger than anyone"), and
// more come ... One system: phases by health thresholds; a move set per phase from the kind's own kit (the brute's for Hal); a telegraph
// per move with its own sound (Hal's servo whining before each blow); a charge and a grab (the grab answered by the one parry, rule 1, or a
// break-out); a hook per phase for the story's beats ...; co-op first (the host runs it, both see it); every effect a setting."
// A boss is an ordinary enemy of its kind with a definition attached (Enemies.spawn(kind, x, z, { boss: true, bossId })): its phases, each
// entered when its health falls to the phase's share (at), each with its moves (the kind's own MELEE by name, and 'charge' and 'grab', this
// file's), a speed and a breath between blows; a phase with no moves is the kind's own pick (the arcade's brute: its fight unchanged). The
// host runs it; its blows go out as any enemy's (strikeTo: the partner's judged on the partner's machine); a phase's change and the story's
// hook run on both machines ('bossPhase'). The grab is a heavy blow that only the one parry answers (no guard); landed, it holds the one it
// caught, hurting, until the boss lets go or they break out (attack, dash, jump, each press loosening it). Settings → Effects → Boss tells
// (100%: the tell's ring and the phase's flash; 0: the sounds alone). Hooks: Boss.on(id, phase, fn(enemy, phase, { host })).
'use strict';

const BOSS_DEFS = {
  // the arcade's brute (its boss row): one phase, the kind's own pick, so today's fight is unchanged (the fingerprint the proof)
  arcadeBrute: { kind: 'brute', phases: [{ at: 1 }] },
  // Hal (Day 2, 18:17; the story configures him from here: Boss.define('hal', {...}) replaces it): the brute's kit, faster and harder each
  // phase; the servo before each blow; the charge from the second, the grab from the third (the story's console beat opens it: its hook)
  hal: { kind: 'brute', name: 'HAL', tell: 'servo', hp: 4, phases: [
    { at: 1, moves: [['slam', 2], ['sweep', 2]], speed: 1.15, cool: 0.9 },
    { at: 0.75, moves: [['sweep', 2], ['slam', 1.5], ['charge', 1.5]], speed: 1.3, cool: 0.75 },
    { at: 0.5, moves: [['grab', 2], ['charge', 1.5], ['slam', 1.5], ['sweep', 1]], speed: 1.45, cool: 0.6 },
    { at: 0.25, moves: [['charge', 2], ['grab', 2], ['slam', 2], ['sweep', 1]], speed: 1.65, cool: 0.45 },
  ] },
};
// each move's tell pitch (the servo: the slam low, the grab high) and the charge's and the grab's numbers
const BOSS_TELL = { slam: 0.15, sweep: 0.45, charge: 0.3, grab: 0.9 };
const BOSS_MOVE = {
  charge: { wind: 0.6, speed: 17, max: 0.9, reach: 1.5, dmg: 22, crash: 1.1 }, // (into a wall: a crash, stunned: the dodge rewarded)
  grab: { wind: 0.62, lunge: 7, reach: 2.4, half: 55, dmg: 6, hold: 1.6, tick: 0.4, tickDmg: 4, loosen: 0.22 },
};

const Boss = {
  defs: BOSS_DEFS, hooks: {}, held: null,
  define(id, def) { this.defs[id] = def; },
  on(id, phase, fn) { (this.hooks[id] || (this.hooks[id] = {}))[phase] = fn; },
  fx() { return typeof Settings !== 'undefined' ? Settings.get('bossFx') ?? 1 : 1; },
  // attach a definition to an enemy of its kind (Enemies.spawn with opts.bossId; the host's)
  attach(e, id) {
    const def = this.defs[id]; if (!def) return; e.boss = { id, def, ph: 0, base: e.cfg.speed, cd: 0 };
    if (def.hp) { e.hp *= def.hp; e.maxHp = e.hp; } if (def.name) e.bossName = def.name;
    e.cfg = { ...e.cfg }; this.speed(e);
  },
  phase(e) { return e.boss.def.phases[e.boss.ph]; },
  speed(e) { const p = this.phase(e); e.cfg.speed = e.boss.base * (p.speed || 1); },
  cool(e) { return this.phase(e).cool || 1; }, // (Enemy.endAttack: the breath between blows)
  // every frame, the host: the next phase at its share of the health
  tick(e, dt) {
    const B = e.boss; if (!B || e.remote || !e.alive) return; B.cd -= dt;
    const next = B.def.phases[B.ph + 1]; if (next && e.hp <= e.maxHp * next.at) this.enter(e, B.ph + 1);
  },
  enter(e, n) {
    const B = e.boss; B.ph = n; this.speed(e);
    if (e.state === 'attack') e.cancelAttack(); e.stagger(0.9, 2); // (a beat: the frame giving way, then it comes again, faster)
    this.shift(e, n, true);
    if (Net.host_) Net.send('ev', { t: 'bossPhase', id: e.netId, b: B.id, n });
  },
  // a phase's change, seen on both machines (the guest's from the host's message): its sound, its flash, the story's hook
  shift(e, n, host) {
    Sound.say('boss_phase', { pan: e.pan }); const k = this.fx();
    if (k > 0) { FX.ring(e.x, e.y + 0.05, e.z, 0.6, 9 * k, { color: '#ff9a40', life: 0.9, thick: 0.12, ground: true }); FX.screenFlash(0.18 * k, '#ff7a30'); Cam.addTrauma(0.35 * k); }
    const id = e.boss ? e.boss.id : e.bossId, f = id && this.hooks[id] && this.hooks[id][n]; if (f) { try { f(e, n, { host }); } catch (err) { console.error(err); } }
  },
  onNet(m) { const e = Net.remote && Net.remote.get(m.id); if (!e) return; e.bossId = m.b; this.shift(e, m.n, false); },
  // the tell: the servo (or the definition's own), its pitch the move's; a ring at its feet by the setting
  tell(e, move) {
    const def = e.boss.def; if (def.tell === 'servo') Sound.say('boss_servo', { k: BOSS_TELL[move] ?? 0.5, pan: e.pan });
    const k = this.fx(); if (k > 0) FX.ring(e.x, e.y + 0.05, e.z, 0.4, 2.2 * e.scale * k, { color: move === 'grab' ? '#ffd28a' : '#ff9a40', life: 0.45, thick: 0.06, ground: true });
  },
  // Enemy.pickAttack asks first: a phase's move (true: started); a phase without moves is the kind's own
  pick(e, d) {
    const B = e.boss; if (!B) return false; const p = this.phase(e); if (!p.moves) return false;
    const opts = p.moves.filter(([m]) => m !== 'charge' && (m !== 'grab' || d < BOSS_MOVE.grab.reach + 0.8)); if (!opts.length) return false;
    const m = weighted(opts); this.tell(e, m);
    if (m === 'grab') this.grab(e); else e.startMelee(MELEE[m]);
    return true;
  },
  // Enemy.think asks while closing in: the charge, from far enough, once in a while
  far(e, d, dt) {
    const B = e.boss; if (!B || B.cd > 0) return false; const p = this.phase(e); if (!p.moves || !p.moves.some(([m]) => m === 'charge')) return false;
    if (d < 5 || d > 16 || !e.onGround || !chance(dt * 0.9)) return false;
    B.cd = 3; this.tell(e, 'charge'); this.charge(e); return true;
  },
  // ── the charge: wound up and aimed, then straight through where you stood; a wall stops it hard ──
  charge(e) {
    const M = BOSS_MOVE.charge; e.state = 'attack'; e.stateT = 0; e.attackCount++; e.anim.play(windClip(A.B_WIND, M.wind), 1);
    const at = e.atk = { t: 0, dir: null, hit: false, glinted: false, went: 0 };
    at.custom = (dt) => {
      const P = e.P; at.t += dt;
      if (!at.dir) { e.face(P.x, P.z, 10, dt); e.brake(dt, 30);
        if (!at.glinted && at.t >= M.wind - GLINT_LEAD_HEAVY) { at.glinted = true; e.glint(true, 1); }
        if (at.t >= M.wind) { const dx = P.x - e.x, dz = P.z - e.z, L = Math.hypot(dx, dz) || 1; at.dir = [dx / L, dz / L]; Sound.say('boss_charge', { pan: e.pan }); e.anim.setProc(procEnemyWalk, 0.05); } return; }
      at.went += dt; e.runPhase += dt * 9; e.vx = at.dir[0] * M.speed; e.vz = at.dir[1] * M.speed;
      if (!at.hit && P.state !== 'dead' && Math.hypot(P.x - e.x, P.z - e.z) < M.reach * e.scale && Math.abs(P.y - e.y) < 1.6) {
        at.hit = true; const dx = e.x - P.x, dz = e.z - P.z, L = Math.hypot(dx, dz) || 1;
        e.strikeTo({ src: e, kind: 'melee', weight: 'heavy', dmg: M.dmg, x: P.x + dx / L * 0.5, y: P.y + 1.2, z: P.z + dz / L * 0.5, fx: e.x, fy: e.y + 1.2 * e.scale, fz: e.z,
          onParry: (info) => { e.onParried(info, { weight: 'heavy' }); }, onHit: () => {} });
        if (e.state !== 'attack') return;
      }
      if (World.solidAt(e.x + at.dir[0] * 1.2 * e.scale, e.y + 1, e.z + at.dir[1] * 1.2 * e.scale)) { // a wall: the crash
        e.vx = e.vz = 0; Cam.addTrauma(0.3); FX.dust(e.x, e.y + 0.4, e.z, 14, { speed: 5 }); Sound.say('boss_clamp', { pan: e.pan }); e.endAttack(); e.stagger(M.crash, 0); return; }
      if (at.went >= M.max) { e.brake(dt, 40); e.endAttack(); }
    };
  },
  // ── the grab: a reach and a clamp; only the parry answers it (it goes through a guard) ──
  grab(e) {
    const M = BOSS_MOVE.grab; e.state = 'attack'; e.stateT = 0; e.attackCount++; e.anim.play(windClip(A.B_WIND_S, M.wind), 1); Sound.pierceTell({ pan: e.pan });
    const at = e.atk = { t: 0, done: false, glinted: false, hold: 0 };
    at.custom = (dt) => {
      const P = e.P; at.t += dt;
      if (at.hold > 0) { at.hold -= dt; e.brake(dt, 40); if (at.hold <= 0 || !Boss.holding(e)) e.endAttack(); return; } // (holding someone: still)
      if (!at.done) { if (at.t < M.wind - 0.12) e.face(P.x, P.z, 10, dt); if (!at.glinted && at.t >= M.wind - GLINT_LEAD_HEAVY) { at.glinted = true; e.glint(true, 1); }
        if (at.t >= M.wind) { at.done = true; e.anim.play(E_CLIPS.BSLAM, 1.4); e.vx = Math.sin(e.yaw) * M.lunge; e.vz = Math.cos(e.yaw) * M.lunge;
          if (P.state !== 'dead' && e.inArc(P, M.reach * e.scale, M.half)) { const dx = e.x - P.x, dz = e.z - P.z, L = Math.hypot(dx, dz) || 1;
            e.strikeTo({ src: e, kind: 'melee', weight: 'heavy', dmg: M.dmg, grab: true, pierce: true, x: P.x + dx / L * 0.5, y: P.y + 1.3, z: P.z + dz / L * 0.5, fx: e.x, fy: e.y + 1.3 * e.scale, fz: e.z,
              onParry: (info) => { e.onParried(info, { weight: 'heavy' }); },
              onHit: () => { if (P === Player) Boss.hold(e); at.hold = M.hold; } }); } }
        return; }
      e.brake(dt, 30); if (at.t >= M.wind + 0.7 && !(at.hold > 0)) e.endAttack();
    };
  },
  // the one caught, on their own machine (the host's hero, or the guest's from the strike's grab flag): held and hurt till let go or broken out
  hold(src) {
    if (!src || Player.state === 'dead') return; const M = BOSS_MOVE.grab; this.held = { src, t: 0, loose: 0, max: M.hold, tickT: M.tick, said: false };
    Sound.say('boss_clamp', { pan: src.pan || 0 }); Cam.addTrauma(0.3);
  },
  holding(e) { return !!(this.held && this.held.src === e) || (Net.connected && e.atk && e.atk.hold > 0 && e.P === Partner); },
  // every frame, on each machine: the held one pinned in front of the grip, hurt by the tick; each press loosens it
  frame(dt) {
    const H = this.held; if (!H) return; const e = H.src, P = Player, M = BOSS_MOVE.grab;
    if (!e || !e.alive || P.state === 'dead' || (e.state === 'stagger' || e.state === 'broken')) { this.free(false); return; }
    H.t += dt;
    if (!H.said) { H.said = true; FX.text(P.x, P.y + 2.4, P.z, 'BREAK FREE', { size: 16, color: '#ffd28a', life: 0.9, pop: 1.2 }); }
    const s = e.scale || 1, f = 1.05 * s; P.x = e.x + Math.sin(e.yaw) * f; P.z = e.z + Math.cos(e.yaw) * f; P.y = e.y + 0.55 * s; P.vx = P.vy = P.vz = 0; P.onGround = false; P.yaw = e.yaw + Math.PI;
    if (P.state !== 'hurt') { P.state = 'hurt'; } P.stateT = 0;
    if ((H.tickT -= dt) <= 0) { H.tickT = M.tick; P.takeHit({ src: e, kind: 'melee', weight: 'light', dmg: M.tickDmg, x: P.x, y: P.y + 1.2, z: P.z, fx: e.x, fy: e.y + 1.4 * s, fz: e.z }); FX.redFlash = Math.max(FX.redFlash || 0, 0.4); Cam.addTrauma(0.1); } // (the grip's squeeze: no stop or slow, the catch already had them)
    if (H.t + H.loose >= H.max) this.free(H.loose > 0 && H.t < H.max);
  },
  // the presses that loosen it (Player.update asks first, before its own hands take them)
  mash() { const H = this.held; if (!H) return false; for (const a of ['attack', 'dash', 'jump', 'parry']) if (Input.take(a, 0.1)) { H.loose += BOSS_MOVE.grab.loosen; Cam.addTrauma(0.08); } return true; },
  free(broke) {
    const H = this.held; this.held = null; if (!H) return; const P = Player, e = H.src;
    if (P.state === 'hurt') P.state = 'free'; P.stateT = 0;
    if (e) { const k = broke ? 6 : 9; P.vx = Math.sin(e.yaw) * k; P.vz = Math.cos(e.yaw) * k; P.vy = 4; } // (thrown off, or shoved off if you broke it)
    if (broke && e) FX.text(P.x, P.y + 2.2, P.z, 'FREE', { size: 15, color: '#e8e0d8', life: 0.6, pop: 1.2 });
  },
};
