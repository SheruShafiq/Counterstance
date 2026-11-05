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
  // HQ, 2026-10-28: "No club ... The storyboard's Hal fights with his fists ("his wrist servo, the new one Vee fitted this morning, whines
  // as his fist closes") ... hooks, a two-fist slam, the charge, the grab ... the wrist servo carries a small light that flares on each tell
  // ... a bigger silhouette than the brute's, his security jacket's line" (CS-191 redoes the enemies later: the silhouette and the light only)
  hal: { kind: 'brute', name: 'HAL', tell: 'servo', hp: 4, cfg: { build: 'hal', stance: A.HAL_STANCE, weapon: 'none', acc: ['servo'], scale: 1.45, rope: null, rim: '#ffb060', cast: 'hal' }, // (his jacket is the cast's: cast.js; the band the old figure wore went, HQ 2026-10-28: "a band round his middle reads as a belt")
    kit: { hook: { ...MELEE.sweep, hits: [{ ...MELEE.sweep.hits[0], range: 2.6, half: 75, dmg: 16 }], end: 1.5 }, slam: { ...MELEE.slam, hits: [{ ...MELEE.slam.hits[0], range: 2.6, dmg: 28 }] } }, // (fists: the brute's swings without the club's reach; the hook one blow, the slam two fists)
    phases: [
    { at: 1, moves: [['slam', 2], ['hook', 2]], speed: 1.15, cool: 0.9 },
    { at: 0.75, moves: [['hook', 2], ['slam', 1.5], ['charge', 1.5]], speed: 1.3, cool: 0.75 },
    { at: 0.5, moves: [['grab', 2], ['charge', 1.5], ['slam', 1.5], ['hook', 1]], speed: 1.45, cool: 0.6 },
    { at: 0.25, moves: [['charge', 2], ['grab', 2], ['slam', 2], ['hook', 1]], speed: 1.65, cool: 0.45 },
  ] },
  // Noor (Day 3, the roof; HQ, 2026-10-29: "her phases built around her drones (she directs, they strike; the phase turns when you cut her
  // pair down), her own blows the courier's, quick and light"): a courier, light and quick, the swordsman's frame with no sword (her blows
  // a hand's); first she keeps her distance and directs while her pair dives in turns (close in and she strikes and steps away); her pair
  // cut down, she comes in herself, faster; worn down, she calls two more from the swarm (her whistle) and fights on beside them
  noor: { kind: 'ronin', name: 'NOOR', hp: 4.5, cfg: { build: 'noor', stance: A.N_GUARD, weapon: 'none', smear: false, acc: [], rope: null, rim: '#7fd8ff', cast: 'noor', castOpts: { drones: false }, speed: 6.4 },
    kit: { // her own hands (anims.js N_*: the jab; the flurry's cross, hook and palm heel), quicker than the swordsman's: in and out
      jab: { wind: A.N_WIND, hits: [{ t: 0.5, clip: 'NJAB', st: 0.05, dmg: 8, weight: 'light', range: 2.1, half: 60, lunge: 8, yOff: 0.35 }], end: 0.85 },
      flurry: { wind: A.N_WIND, hits: [{ t: 0.45, clip: 'NF1', st: 0.05, dmg: 6, weight: 'light', range: 2.1, half: 60, lunge: 6, yOff: 0.35 }, { t: 0.63, clip: 'NF2', st: 0.05, dmg: 6, weight: 'light', range: 2.1, half: 80, lunge: 5, yOff: 0.2 },
        { t: 0.83, clip: 'NF3', st: 0.05, dmg: 6, weight: 'light', range: 2.1, half: 60, lunge: 7, yOff: 0.35 }], end: 1.35 } }, // (0.18 and 0.2 s between her blows: room for a parry each, twice the dancer's 0.088)
    attach(e) { e.pair = [-1, 1].map((sd) => Drones.spawn(e.x + Math.cos(e.yaw) * sd * 0.8, e.z - Math.sin(e.yaw) * sd * 0.8, { owner: e, y: e.y + 1.9 })); },
    think(e, dt) { // phase 0: hold a ring 7-10 m out, sidestepping; in close, her own blow (the kind's mind does that)
      const p = Boss.phase(e); if (!p.keep) return false; const P = e.P, d = e.distTo(P); if (d < 3.2 || P.state === 'dead') return false;
      const [r0, r1] = p.keep, ux = (e.x - P.x) / (d || 1), uz = (e.z - P.z) / (d || 1), radial = d < r0 ? 1 : d > r1 ? -1 : 0, sp = e.cfg.speed * 0.8;
      e.face(P.x, P.z, 8, dt); e.steer(ux * radial - uz * e.side * 0.6, uz * radial + ux * e.side * 0.6, sp, dt); e.walk(dt); if (chance(dt * 0.3)) e.side *= -1; Combat.releaseToken(e); return true;
    },
    phases: [
    { at: 1, keep: [7, 10], moves: [['jab', 1]], speed: 1, cool: 1.3 },
    { when: (e) => !(e.pair || []).some((q) => q.alive), moves: [['jab', 2], ['flurry', 2]], speed: 1.3, cool: 0.6 },
    { at: 0.45, on: (e) => { Sound.say('noor_call', { pan: e.pan }); e.pair = Drones.swarm(2, e.x, e.z, { owner: e }); }, moves: [['flurry', 2], ['jab', 1]], speed: 1.45, cool: 0.5 },
  ] },
};
// each move's tell pitch (the servo: the slam low, the grab high) and the charge's and the grab's numbers
const BOSS_TELL = { slam: 0.15, sweep: 0.45, hook: 0.5, charge: 0.3, grab: 0.9 };
const BOSS_MOVE = {
  charge: { wind: 0.6, speed: 17, max: 0.9, reach: 1.5, dmg: 22, crash: 1.1 }, // (into a wall: a crash, stunned: the dodge rewarded)
  grab: { wind: 0.62, lunge: 7, reach: 2.4, half: 55, dmg: 6, hold: 1.6, tick: 0.4, tickDmg: 4, loosen: 0.22 },
};

const _bscol = new THREE.Color(), _bscol2 = new THREE.Color(), _bsv = new THREE.Vector3(), _bsv2 = new THREE.Vector3();
// a hand's pose channels toward a point (the rig's arm: hand = neck + (cF·cos a + cRt·sin a)·r + up·y; club.js's handTo, either side)
const bossReach = (e, p, T, side, k) => { const J = e.J, s = e.scale || 1, n = J.neck, F = J.cF, Rt = J.cRt, dx = (T.x - n.x) / s, dy = (T.y - n.y) / s, dz = (T.z - n.z) / s;
  const den = F.x * Rt.z - F.z * Rt.x; if (Math.abs(den) < 1e-6) return; const x = (dx * Rt.z - dz * Rt.x) / den, z = (F.x * dz - F.z * dx) / den, y = dy - (F.y * x + Rt.y * z), r = Math.hypot(x, z), a = Math.atan2(z, x);
  if (side === 'L') { p.rL = lerp(p.rL, r, k); p.aL = lerp(p.aL, a, k); p.yL = lerp(p.yL, y, k); } else { p.rR = lerp(p.rR, r, k); p.aR = lerp(p.aR, a, k); p.yR = lerp(p.yR, y, k); } };
const Boss = {
  defs: BOSS_DEFS, hooks: {}, held: null,
  define(id, def) { this.defs[id] = def; },
  on(id, phase, fn) { (this.hooks[id] || (this.hooks[id] = {}))[phase] = fn; }, // (a phase's number, or an event's name: 'clip', a drone's dive landing, drones.js)
  // an event for the story's hook (the host's): Boss.on(id, name, fn) → fn(e, info)
  emit(id, name, e, info = {}) { const f = this.hooks[id] && this.hooks[id][name]; if (f) { try { f(e, info); } catch (err) { console.error(err); } } },
  fx() { return typeof Settings !== 'undefined' ? Settings.get('bossFx') ?? 1 : 1; },
  // attach a definition to an enemy of its kind (Enemies.spawn with opts.bossId; the host's)
  attach(e, id) {
    const def = this.defs[id]; if (!def) return; e.boss = { id, def, ph: 0, base: e.cfg.speed, cd: 0 };
    if (def.hp) { e.hp *= def.hp; e.maxHp = e.hp; } if (def.name) e.bossName = def.name;
    e.cfg = { ...e.cfg }; this.speed(e);
    if (def.think) { const t0 = e.think; e.think = (dt) => { if (!def.think(e, dt)) t0.call(e, dt); }; } // (its own mind first: Noor keeps her distance while her drones strike)
    if (def.attach && !Net.guest_ && !e.remote) def.attach(e); // (what comes with it: Noor's pair, the host's)
  },
  phase(e) { return e.boss.def.phases[e.boss.ph]; },
  speed(e) { const p = this.phase(e); e.cfg.speed = e.boss.base * (p.speed || 1); },
  cool(e) { return this.phase(e).cool || 1; }, // (Enemy.endAttack: the breath between blows)
  // every frame, the host: the next phase at its share of the health
  tick(e, dt) {
    const B = e.boss; if (!B || e.remote || !e.alive) return; B.cd -= dt;
    const next = B.def.phases[B.ph + 1]; if (next && (next.when ? next.when(e) : e.hp <= e.maxHp * next.at)) this.enter(e, B.ph + 1); // (a share of the health, or the phase's own test: Noor's pair cut down)
  },
  enter(e, n) {
    const B = e.boss; B.ph = n; this.speed(e);
    if (e.state === 'attack') e.cancelAttack(); e.stagger(0.9, 2); // (a beat: the frame giving way, then it comes again, faster)
    const p = B.def.phases[n]; if (p.on) p.on(e); // (the phase's own act, the host's: Noor calls the swarm)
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
    const def = e.boss.def, kk = BOSS_TELL[move] ?? 0.5; if (def.tell === 'servo') Sound.say('boss_servo', { k: kk, pan: e.pan });
    if (e.fig && e.fig.acc && e.fig.acc.servo) { e.servoK = 1; e.servoCol = _bscol.set('#ffa040').lerp(_bscol2.set('#dff4ff'), kk).getStyle(); const w = e.J.haR; FX.star(w.x, w.y, w.z, 0.25 + 0.3 * kk, { color: e.servoCol, life: 0.3 }); } // (the light at the wrist, its colour the tell's pitch: amber low, white high; the star replicated to the guest)
    const k = this.fx(); if (k > 0) FX.ring(e.x, e.y + 0.05, e.z, 0.4, 2.2 * e.scale * k, { color: move === 'grab' ? '#ffd28a' : '#ff9a40', life: 0.45, thick: 0.06, ground: true });
  },
  // Enemy.pickAttack asks first: a phase's move (true: started); a phase without moves is the kind's own
  pick(e, d) {
    const B = e.boss; if (!B) return false; const p = this.phase(e); if (!p.moves) return false;
    const opts = p.moves.filter(([m]) => m !== 'charge' && (m !== 'grab' || d < BOSS_MOVE.grab.reach + 0.8)); if (!opts.length) return false;
    const m = weighted(opts); this.tell(e, m);
    if (m === 'grab') this.grab(e); else e.startMelee((e.boss.def.kit && e.boss.def.kit[m]) || MELEE[m]);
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
    // (pierce on the atk too, not only its strike: its glint is the parry-only's diamond, not the heavy's star; the thinking room, 2026-11-05)
    const at = e.atk = { t: 0, done: false, glinted: false, hold: 0, pierce: true };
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
    const s = e.scale || 1; P.vx = P.vy = P.vz = 0; P.onGround = false; P.yaw = e.yaw + Math.PI;
    if (!H.placed) { H.placed = true; P.x = e.x + Math.sin(e.yaw) * 1.3 * s; P.z = e.z + Math.cos(e.yaw) * 1.3 * s; P.y = e.y + 0.9 * s; }
    if (P.J && P.J.neck && e.J && e.J.haR) { const N = _bsv2.copy(e.J.haR).addScaledVector(e.J.cF, 0.05 * s); P.x += N.x - P.J.neck.x; P.y += N.y - P.J.neck.y; P.z += N.z - P.J.neck.z; } // (the neck in his hand: the hero's root moved by what last frame's neck missed)
    if (P.state !== 'hurt') { P.state = 'hurt'; } P.stateT = 0;
    if ((H.tickT -= dt) <= 0) { H.tickT = M.tick; P.takeHit({ src: e, kind: 'melee', weight: 'light', dmg: M.tickDmg, x: P.x, y: P.y + 1.2, z: P.z, fx: e.x, fy: e.y + 1.4 * s, fz: e.z }); FX.redFlash = Math.max(FX.redFlash || 0, 0.4); Cam.addTrauma(0.1); } // (the grip's squeeze: no stop or slow, the catch already had them)
    if (H.t + H.loose >= H.max) this.free(H.loose > 0 && H.t < H.max);
  },
  // ── the grab's two bodies, by the numbers (HQ, 2026-10-28: "Hal's hand around the hero's chest or throat, the hero lifted with the feet
  // off the ground and hanging from the grip, the hero's hands on his wrist; every joint inside its limits") ──
  // his: the gripping arm out in front at his shoulder's height, a little in toward his middle (the host's; the guest's puppet takes his pose);
  // and the servo's light falling back after a tell
  pose(e, p, dt) {
    if (e.remote) return; e.servoK = Math.max(0, (e.servoK || 0) - dt * 3);
    const at = e.atk, on = !!(at && at.hold > 0); e.gripK = clamp01((e.gripK || 0) + (on ? dt / 0.15 : -dt / 0.25)); if (e.gripK <= 0) return;
    const J = e.J, b = e.build, s = e.scale || 1, arm = (b.ua + b.fa) * s, T = _bsv.copy(J.shR).addScaledVector(J.cF, arm * 0.8).addScaledVector(J.cRt, -0.12 * s); T.y = J.shR.y + 0.05 * s;
    bossReach(e, p, T, 'R', e.gripK); p.lean = lerp(p.lean, -0.08, e.gripK); // (leaning back a little against the weight)
  },
  // theirs (Player.update, before its rig: the held hero): both hands on his forearm, the head tipped back inside the neck's limit, the legs
  // straight under the hips with the toes down
  heldPose(P, p) {
    const H = this.held; if (!H || !H.src || !H.src.J) return; const k = clamp01(H.t / 0.12), E = H.src.J;
    bossReach(P, p, _bsv.copy(E.elR).lerp(E.haR, 0.5), 'L', k); bossReach(P, p, _bsv.copy(E.elR).lerp(E.haR, 0.75), 'R', k);
    p.hdP = lerp(p.hdP, -0.45, k); p.hdY = lerp(p.hdY, 0, k); p.hy = lerp(p.hy, 0, k); p.lean = lerp(p.lean, 0.06, k); p.grip = lerp(p.grip || 0, 0, k);
    p.fRx = lerp(p.fRx, 0.08, k); p.fLx = lerp(p.fLx, -0.08, k); p.fRz = lerp(p.fRz, -0.06, k); p.fLz = lerp(p.fLz, -0.02, k); p.fRy = lerp(p.fRy, 0, k); p.fLy = lerp(p.fLy, 0, k); p.kR = lerp(p.kR, 0.12, k); p.kL = lerp(p.kL, 0.2, k);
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
