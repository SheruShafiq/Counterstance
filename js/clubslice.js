// ─── Counterstance · the club slice, played (?slice=club, 2026-11-28; CLAUDE.md "Current Focus": the 30 seconds of the Club Fight) ─────
// Track 3 of the slice: the Sky-Dome club (js/plans/club.js, js/webgpu/looks.js), its Taken shades (js/webgpu/figure.js, fx.js) and the
// rebuilt heroes on their 60-bone clips (js/rigwear.js RigClip, models/clips/club.*.json) made one fight with the five verbs:
//   PARRY    RMB: the shared parry (combat.js), flurries tapped; every parry adds to one uncapped Weight, shown in both heroes' white seams
//            (RigClip.weight, the seams' glow uniform)
//   MOVE     Vee: the body's dash, jump, vault and steered dive (movement.js). Clyde: the sprint that keeps gathering (Mass × Speed: the
//            longer he runs the faster, and the ram's push with it), the low power-slide, C held in the air the meteor
//   ATTACK   LMB. Vee: three sweeping cuts of the Long Cutter, held on the ground the draw-cut (through a guard), held in the air the
//            Super-Dive. Clyde: tap a door-wide cleave or bash (three in a string), sprinting or held the Bulldozer Ram (whoever is in
//            front is carried and packed together; the slab bends toward the next one ahead), F the Triple-Bore Breach Blast (point
//            blank shreds and throws; in the air or a slide its recoil moves him), X the Meathook (reels one in; in the air or with jump
//            held, launches it)
//   COUNTER  E: the whole Weight spent in one directional nuke, as big as the seams are bright. Vee: the Long Cutter Flash (on the ground),
//            the Super-Dive Nuke (in the air). Clyde: the Concussive Bulkhead Breach (on the ground), the Meteor Plant (in the air)
//   SWITCH   V: the other hero, at once, the camera carried to them (never turned). The partner is in this page's own loop (Mate, below:
//            no hidden <iframe> game). Hold-Through: whatever the hero you leave was holding, it holds or does: Vee in the air hangs
//            there (V again, or the Counter, drops her into the pack), Vee's held draw-cut is cut, Clyde's ram runs on, his meteor lands
// The Taken (below, TAKEN): a telegraphed pipe swing, a quick swing, an overdriven multi-hit lunge that rewards rapid parries; staggered or
// blasted they go down hard; six on the floor, another walking in a breath after one falls; a finish gives a little health back.
// Nothing here runs without ?slice=club (but the binding, input.js).
'use strict';

const ClubSlice = {
  on: typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search) && !/[?&]bot=1\b/.test(location.search),
  // the Playground Lab (?slice=club&pg=1 or ?slice=club#playground/N): the Playground's stations, one hero, the slice's rig, blades and kit,
  // and Club Taken summoned one at a time to drill against (playground.js); no partner, no swarm, no music
  pg: typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search) && !/[?&]bot=1\b/.test(location.search) && (/[?&]pg=1\b/.test(location.search) || /^#\/?playground\b/i.test(location.hash)),
  started: false, t: 0, spawnT: 0, cluster: null, errAt: -9, bootMs: 0, log: [],
  stats: { parries: 0, mateParries: 0, kills: 0, swaps: 0, holds: 0, counters: 0, rams: 0, herdMax: 0, blasts: 0, hooks: 0, drops: 0, dropHits: 0 },
  N: 6, RESPAWN_T: 1.4, // Taken on the floor at once; the breath before another walks in
  note(k, o) { this.log.push({ t: +this.t.toFixed(2), k, ...(o || {}) }); if (this.log.length > 400) this.log.shift(); }, // (what happened, for the harness's film)
};

if (ClubSlice.on) (function slice() {
  const S = ClubSlice, TAU_ = Math.PI * 2;
  const fwdOf = (yaw) => [Math.sin(yaw), Math.cos(yaw)];
  const say = (n, o) => { try { Sound.say(n, o); } catch (e) { /* a missing sound never stops the fight */ } };
  // Track 4's club cues (audio.js: the sample bank's club_* takes); the synth's own sound where a cue isn't there (or its takes haven't come)
  const cue = (n, o, alt) => { try { if (typeof Sound[n] === 'function' && Sound[n](o || {}) !== false) { S.cues[n] = (S.cues[n] || 0) + 1; return true; } } catch (e) { /* fine */ } if (alt) say(alt, o); return false; }; // (S.cues: each club cue's count, for the harness)
  const live = () => Enemies.list.filter((e) => e.alive && e.state !== 'spawn');
  const panAt = (x, z) => (typeof panOf === 'function' ? panOf(x, z) : 0);
  const contactLight = (x, y, z, k, color = '#ffffff') => {
    FX.keyLight(x, y, z, Math.min(1.35, k * 0.45), color);
    if (typeof ClubLights !== 'undefined') ClubLights.contact(x, z, Math.min(1.4, k * 0.65));
  };
  const W = () => Combat.debt; // the Weight: one pool, uncapped
  S.seq = 0;
  // a move's clip carried past its state (wave 3): the blast's settle, the ram's slam, the Flash's zanshin, a landing; played on the game's
  // clock while the body is in one of `states`, let go to the legs once it has run `min` and the stick moves (clubPick)
  const act = (ent, n, T, states, min = 0.2) => { ent.cpAct = { n, at: ent.time, T, states, min, id: ++S.seq }; };
  // the partner held through a switch and waiting for the word (V again, or the Counter): Vee poised in the air, Clyde braced or still ramming
  const holding = () => !!(Mate.on && Mate.hold && ['hang', 'brace', 'ram'].includes(Mate.hold.kind));

  // ── the clips the game's animator plays: their names are what RigClip picks the baked clips by (rigwear.js RigClip.rules) ──
  const still = (d, k = 0.3) => clip(d, [K(d * k, A.STANCE, 'outQuad'), K(d, A.STANCE, 'inOutSine')]);
  const named = (c, n) => { c.name = n; return c; };
  Object.assign(A, {
    sliceRam: named(clip(0.8, [K(0.2, A.STANCE, 'outQuad'), K(0.8, A.STANCE, 'linear')], true), 'sliceRam'),
    sliceBlast: named(still(0.62, 0.2), 'sliceBlast'), sliceMeteor: named(still(1, 0.5), 'sliceMeteor'), sliceDive: named(still(1, 0.5), 'sliceDive'),
    sliceFlash: named(still(0.66, 0.25), 'sliceFlashCut'), sliceHurt: named(still(0.5), 'sliceHurt'), sliceParry: named(still(0.5), 'sliceParry'), sliceLand: named(still(0.5), 'sliceLand'),
  });

  // The attack clock drives gameplay and the baked clips. Procedural keys are the fallback when a rig is unavailable.
  const CLYDE_STRING = ['bkC1', 'bkC2', 'bkC3'];
  const VEE_STR = ['vC1', 'vC2', 'vC3', 'vC4'], VEE_AIR = ['vA1', 'vA2'];
  const OPENERS = ['vDash', 'vSprint'], KEY_CLIP = {};
  const cut = (key, baked, fallback, dur, o) => {
    const contact = strikeT(fallback) ?? fallback.dur / 2, peak = o.active[0];
    const keys = fallback.keys.map((k) => ({ ...k, t: k.t <= contact
      ? k.t / contact * peak : lerp(peak, dur, (k.t - contact) / (fallback.dur - contact)) }));
    const legacy = 'slice_' + key;
    A[legacy] = named(clip(dur, keys), legacy);
    KEY_CLIP[key] = baked;
    ATTACKS[key] = { clip: legacy, clubAttack: true, dur, range: 3.2, half: 80, lunge: 0, stop: 0.05, ...o };
  };
  cut('vC1', 'attack1', A.slash1, 0.48, { swing: 0.10, active: [0.11, 0.19], cancel: 0.24, lunge: 5.5, dmg: 13, power: 1.15, stop: 0.045, cut: 0 });
  cut('vC2', 'attack2', A.slash2, 0.50, { swing: 0.10, active: [0.11, 0.20], cancel: 0.25, lunge: 6, dmg: 14, power: 1.25, stop: 0.048, cut: 1 });
  cut('vC3', 'attack3', A[ATTACKS.s3.clip], 0.64, { swing: 0.12, active: [0.13, 0.30], cancel: 0.40, lunge: 3.5, dmg: 16, power: 1.45, spin: [0.12, 0.29], stop: 0.055, range: 3.4, half: 180, cut: 3 });
  cut('vC4', 'attack4', A.fallCut, 0.72, { swing: 0.18, active: [0.19, 0.31], cancel: 0.52, lunge: 9.5, dmg: 26, power: 2.5, launch: 5.5, stop: 0.095, finisher: true, range: 3.6, half: 70, cut: 4,
    throwAt: (P, e, at) => { const [fx, fz] = fwdOf(P.yaw); return [fx * 8, at.def.launch, fz * 8]; },
  });
  cut('vCharge', 'chargeCut', A.slash2, 0.62, { swing: 0.03, active: [0.04, 0.14], cancel: 0.38, lunge: 10, dmg: 32, power: 2.6, stop: 0.09, guardBreak: true, range: 4.2, half: 110, cut: 2 });
  cut('vA1', 'airSlash1', A.slash1, 0.44, { swing: 0.06, active: [0.07, 0.15], cancel: 0.21, dmg: 13, power: 1.1, range: 3, half: 85, cut: 0 });
  cut('vA2', 'airSlash2', A.slash2, 0.48, { swing: 0.06, active: [0.07, 0.15], cancel: 0.21, dmg: 15, power: 1.4, range: 3, half: 85, cut: 1 });
  cut('vDash', 'attack1', A.slash1, 0.44, { swing: 0.06, active: [0.07, 0.16], cancel: 0.22, lunge: 8.5, dmg: 13, power: 1.25, stop: 0.048, half: 95, cut: 0 });
  cut('vSprint', 'attack1', A.slash1, 0.50, { swing: 0.09, active: [0.10, 0.19], cancel: 0.26, lunge: 8, dmg: 15, power: 1.35, stop: 0.05, cut: 0 });
  const cleave = (n, dur, o) => cut('bkC' + n, 'attack' + n, n % 2 ? A.slash1 : A.slash2, dur, {
    range: 3.1, half: 88, cut: 0, guardBreak: true, kind: 'impact', blunt: true, hitSnd: 'bootHit', ...o,
    throwAt: o.throwK ? (P) => { const [fx, fz] = fwdOf(P.yaw); return [fx * o.throwK, o.up, fz * o.throwK]; } : undefined,
    onHit: o.finisher ? undefined : (P, e) => {
      if (!e.alive || e.inBody()) return;
      const [fx, fz] = fwdOf(P.yaw);
      const inward = clamp(((e.x - P.x) * fz - (e.z - P.z) * fx) * .85, -1.8, 1.8);
      const forward = n === 1 ? 2.25 : 2.8;
      e.vx = fx * forward - fz * inward;
      e.vz = fz * forward + fx * inward;
    },
  });
  cleave(1, 0.58, { swing: 0.16, active: [0.17, 0.28], cancel: 0.34, lunge: 5, dmg: 18, power: 1.55, stop: 0.065 });
  cleave(2, 0.64, { swing: 0.18, active: [0.19, 0.30], cancel: 0.38, lunge: 5.5, dmg: 21, power: 1.75, stop: 0.072 });
  cleave(3, 0.80, { swing: 0.22, active: [0.23, 0.36], cancel: 0.56, lunge: 6.5, dmg: 28, power: 3, throwK: 13, up: 4.5, stop: 0.10, finisher: true });
  A.sliceCharge = named(clip(1, [K(0.2, A.STANCE, 'outQuad'), K(1, A.STANCE, 'linear')], true), 'sliceCharge');
  { const freeze = HITS.land.freeze; HITS.land.freeze = (context) => context.def.clubAttack ? context.def.stop : freeze(context); }

  // ── the Taken's blows (enemies.js startMelee's shape: the glint, the barrage and every parry are the shared ones) ──
  const TAKEN = {
    pipe: { wind: A.R_WIND_H, hits: [{ t: 0.86, clip: 'H', st: 0.12, dmg: 18, weight: 'heavy', range: 2.7, half: 70, lunge: 6.5, yOff: 0.35 }], end: 1.45, taken: 'pipe' }, // the pipe up over the head: long, readable
    swing: { wind: A.R_WIND_S, hits: [{ t: 0.5, clip: 'S', st: 0.07, dmg: 10, weight: 'medium', range: 2.5, half: 80, lunge: 5, yOff: 0 }], end: 0.95, taken: 'swing' },
    // overdriven: the implant past what a body should do, five blows in 0.6 s from a lunge (a parry each, tapped; the Wall carries a read front)
    rush: { wind: A.D_WIND, hits: [0, 1, 2, 3, 4].map((i) => ({ t: 0.6 + i * 0.15, clip: 'D' + (i % 4), st: 0.04, dmg: 6, weight: i === 4 ? 'medium' : 'light', range: 2.7, half: 85, lunge: i ? 2.5 : 11, yOff: [0.3, -0.1, 0.2, -0.3, 0.1][i] })), end: 0.6 + 5 * 0.15 + 0.55, flurry: true, taken: 'rush' },
  };

  // ── the partner: the other hero, in this page's own loop (no second game) ──
  const Mate = {
    on: false, hero: 'clyde', x: 2, y: 0, z: 5, yaw: Math.PI, vx: 0, vy: 0, vz: 0, onGround: true, hp: 100, maxHp: 100, r: 0.35, h: 1.8, scale: 1, time: 0,
    state: 'free', stateT: 0, J: null, anim: { pose: basePose(), clip: null, proc: null }, build: BUILD.clyde, figs: {}, fig: null,
    hold: null, cd: 0.6, tgt: null, tgtT: 0, string: 0, act: null, hurtT: 0, visible: true, iframes: 0, ms: 0,
    hurtH() { return this.hold && this.hold.kind === 'drop' ? 1 : 1.8; },
    get def() { return heroDef(this.hero); },
    useFig(h) {
      const H = HEROES[h] || HEROES.vee;
      if (!this.figs[h]) this.figs[h] = new HeroFigure(H.build, H.look, { rim: '#ffffff', weapon: 'katana', accessories: ['headband'] });
      for (const k in this.figs) if (k !== h) this.figs[k].setVisible(false);
      this.fig = this.figs[h]; this.build = H.build || BUILD.player; this.hero = h; if (this.J) solveRig(this, this.J);
    },
    ensure() { if (this.J) return; this.J = newJoints(); this.useFig(this.hero); solveRig(this, this.J); },
    clipNow(n, T = 0.9, t0 = 0) { this.cp = n ? { n, T, at: this.time - t0, id: ++S.seq } : null; this.clipAt = this.time; }, // (the baked clip it plays, clubPick)
    place(h, x, z, yaw) { this.ensure(); this.useFig(h); this.x = x; this.z = z; this.y = World.groundAt(x, z, 2); this.yaw = yaw; this.vx = this.vy = this.vz = 0; this.onGround = true; this.state = 'free'; this.hold = null; this.hp = this.maxHp; this.on = true; },
  };
  S.Mate = Mate;

  // ── Clyde, the slice's kit: his definition (heroes.js) read at the body's seams; no gun, the Bulkhead in his hands ──
  const Kit = {
    // what the press of attack does
    clydeAttack(P, mv, canAct) {
      if (!Input.take('attack', 0.16)) return;
      P.attackDownAt = P.time; P.attackPressAt = Time.real;
      if (P.state === 'sliceRam' || P.state === 'sliceBlast' || P.state === 'sliceMeteor') return;
      if (!P.onGround && ['free', 'dash', 'attack'].includes(P.state) && !P.clubNeedUp) { this.meteor(P); return; } // (in the air: the slab brought down, his aerial meteor; never the story's air string)
      const sp = Math.hypot(P.vx, P.vz);
      if (P.onGround && (P.sprint || sp > MV.RUN + 1.2) && (canAct || P.state === 'dash' || P.state === 'slide')) { this.startRam(P, 'sprint'); return; }
      if (P.state === 'attack' && P.attack && P.attack.t < P.attack.def.cancel) { P.comboQueued = true; return; }
      if (canAct || P.state === 'attack' || P.state === 'slide') { const at = P.state === 'attack' && P.attack ? CLYDE_STRING.indexOf(P.attack.key) : -1; P.startAttack(CLYDE_STRING[at < 0 ? 0 : (at + 1) % 3], mv); }
    },
    // what holding it does: the Bulldozer Ram, from a stand
    clydeHold(P) {
      if (!P.attackHeld || P.attackDownAt < 0 || P.time - P.attackDownAt < 0.3 || !P.onGround) return;
      if (P.state === 'free' || (P.state === 'attack' && P.attack && P.attack.key === 'bkC1')) { P.attackDownAt = -1; this.startRam(P, 'hold'); }
    },
    // Mass × Speed: his sprint keeps gathering, up to 40% past the body's, and the ram starts from it
    momentum(P, dt) {
      if (P.hero !== 'clyde') { P.mass = 0; return; }
      const sp = Math.hypot(P.vx, P.vz), mov = P.sprint && P.onGround && P.state === 'free' && sp > 6;
      P.mass = mov ? Math.min(1, (P.mass || 0) + dt / 1.6) : Math.max(0, (P.mass || 0) - dt * 2);
      const want = MV.SPRINT * (1 + 0.4 * P.mass); if (mov && sp < want) { const k = Math.min(want, sp + 10 * dt) / sp; P.vx *= k; P.vz *= k; }
      if (mov && P.mass > 0.5 && Math.floor(P.time * 14) !== Math.floor((P.time - dt) * 14)) FX.dust(P.x, P.y, P.z, 2, { dir: [-P.vx / sp, -P.vz / sp], speed: 2 + sp * 0.2, size: [0.12, 0.3] });
    },
    // ─ the ram: forward, whoever is in front carried along and packed together ─
    startRam(P, how) {
      if (P.leaveMoveState) P.leaveMoveState(); if (P.stopSprint) P.stopSprint();
      const sp = Math.hypot(P.vx, P.vz), mv = P.worldMove(Input.stick()); if (Math.hypot(mv[0], mv[1]) > 0.3) P.yaw = Math.atan2(mv[0], mv[1]); else if (P.target && P.target.alive) P.faceTo(P.target.x, P.target.z);
      P.state = 'sliceRam'; P.stateT = 0; P.attack = null; P.ram = { t: 0, how, v: Math.max(9.5, sp * 1.05) * (1 + 0.15 * (P.mass || 0)), herd: [], dur: how === 'sprint' ? 1.9 : 2.1 };
      P.anim.play(A.sliceRam, 1); S.stats.rams++; S.note('ram', { how });
      cue('bulkheadRam', { pan: 0 }, 'dashSlash'); Cam.punchZoom(-0.04); FX.dust(P.x, P.y, P.z, 12, { dir: [-Math.sin(P.yaw), -Math.cos(P.yaw)], speed: 5 });
    },
    // one step of a ram for any body (the player's Clyde, or the partner holding it through)
    ramStep(ent, R, dt, steer) {
      R.t += dt;
      if (steer && Math.hypot(steer[0], steer[1]) > 0.3) { const want = Math.atan2(steer[0], steer[1]); if (Math.abs(wrapAngle(want - ent.yaw)) > 0.35) ent.yaw += clamp(wrapAngle(want - ent.yaw), -2.4 * dt, 2.4 * dt); }
      // the herding bend: the slab drifts toward the next one ahead not yet carried (within 8.5 m, ±70°), so a ram sweeps up a crowd, not a line
      { let best = null, bs = 1e9; for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn' || R.herd.includes(e)) continue; const dx = e.x - ent.x, dz = e.z - ent.z, d = Math.hypot(dx, dz); if (d > 8.5 || d < 1) continue; const a = wrapAngle(Math.atan2(dx, dz) - ent.yaw); if (Math.abs(a) > 1.22) continue; const s = d + Math.abs(a) * 3; if (s < bs) { bs = s; best = a; } }
        if (best !== null) ent.yaw += clamp(best, -2.2 * dt, 2.2 * dt); }
      const [fx, fz] = fwdOf(ent.yaw), rx = fz, rz = -fx;
      const v = R.v * (R.t < 0.12 ? R.t / 0.12 : 1); ent.vx = fx * v; ent.vz = fz * v;
      const travel = Math.max(0, v * dt), reach = 1.35 + travel;
      const sx = ent.x + fx * reach * .5, sz = ent.z + fz * reach * .5, ids = [];
      TownStructure.near(sx, sz, reach + 1, (n) => {
        if (!TownStructure.furniture(n) || n.maxHp > 8 || n.b.y1 < ent.y || n.b.y0 > ent.y + 1.9) return;
        const y = clamp(ent.y + .65, n.b.y0, n.b.y1);
        if (TownStructure.rayNode(n, ent.x, y, ent.z, fx, 0, fz, reach, .88)) ids.push(n.id);
      });
      if (TownStructure.apply(ids, 8, ent.x, ent.y + .65, ent.z, true, 0, 1, null, [fx, .1, fz])) {
        Cam.addTrauma(.14);
        contactLight(sx, ent.y + .65, sz, 1.25, '#ffbd81');
      }
      // gather: in front, as wide as the slab and a little more for each already carried
      for (const e of Enemies.list) {
        if (!e.alive || e.state === 'spawn' || R.herd.includes(e)) continue;
        const dx = e.x - ent.x, dz = e.z - ent.z, f = dx * fx + dz * fz, l = dx * rx + dz * rz;
        if (f > -0.2 && f < 2.5 && Math.abs(l) < 1.7 + 0.3 * R.herd.length && Math.abs(e.y - ent.y) < 1.6) {
          R.herd.push(e); e.cancelAttack(); Combat.releaseToken(e);
          e.takeHit({ dmg: 6 + v * 0.4, dir: [fx, fz], power: 0.9, kind: 'recoil' }); if (!e.alive) continue;
          FX.burst(e.x, e.y + 1.1, e.z, 10, { dir: [fx, 0.3, fz], speed: [3, 8], colors: ['#fff', '#ffd29a'], life: [0.08, 0.22] }); Cam.addTrauma(0.25); say('bootHit', { pan: panAt(e.x, e.z) }); Time.freeze(0.03);
        }
      }
      // carried: packed into slots across the slab's face, two rows, held helpless
      const H = R.herd.filter((e) => e.alive); R.herd = H; const n = H.length; S.stats.herdMax = Math.max(S.stats.herdMax, n);
      H.sort((a, b) => ((a.x - ent.x) * rx + (a.z - ent.z) * rz) - ((b.x - ent.x) * rx + (b.z - ent.z) * rz));
      const k = 1 - Math.exp(-14 * dt);
      H.forEach((e, i) => { const row = n > 3 ? i % 2 : 0, col = n > 3 ? Math.floor(i / 2) - (Math.ceil(n / 2) - 1) / 2 : i - (n - 1) / 2, lat = col * 0.62, dep = 1.35 + row * 0.55 + (e.r || 0.35) * 0.4;
        const tx = ent.x + fx * dep + rx * lat, tz = ent.z + fz * dep + rz * lat; e.x += (tx - e.x) * k; e.z += (tz - e.z) * k; e.vx = ent.vx; e.vz = ent.vz;
        e.state = 'hitstun'; e.stateT = 0; e.stunDur = 0.6; e.yaw = Math.atan2(-fx, -fz); e.frozenT = 0; });
      if (n) { let cx = 0, cz = 0; for (const e of H) { cx += e.x; cz += e.z; } S.cluster = { x: cx / n, z: cz / n, n, t: Time.game }; }
      if (Math.floor(R.t / 0.05) !== Math.floor((R.t - dt) / 0.05)) FX.dust(ent.x - fx * 0.3, ent.y, ent.z - fz * 0.3, 3 + n, { dir: [-fx, -fz], speed: 3 + n });
      return n;
    },
    ramEnd(ent, R) {
      this.ramSkids(ent, R, true);
      const [fx, fz] = fwdOf(ent.yaw), H = R.herd.filter((e) => e.alive);
      for (const e of H) { e.state = 'stagger'; e.stateT = 0; e.stunDur = 1.6; e.vx = fx * 2.5; e.vz = fz * 2.5; e.anim.play(E_CLIPS.STAGGER || E_CLIPS.FLINCH, 0.8); e.cooldown = Math.max(e.cooldown, 1.4); }
      if (H.length) { let cx = 0, cz = 0; for (const e of H) { cx += e.x; cz += e.z; } S.cluster = { x: cx / H.length, z: cz / H.length, n: H.length, t: Time.game };
        FX.ring(S.cluster.x, ent.y + 0.05, S.cluster.z, 0.3, 1.6 + H.length * 0.3, { color: '#ffd29a', life: 0.4, thick: 0.06, ground: true }); Cam.addTrauma(0.35); say('wheelLand'); }
      S.note('ramEnd', { herd: H.length, t: +R.t.toFixed(2), why: R.why, at: [+ent.x.toFixed(1), +ent.z.toFixed(1)], alive: live().length, near: live().filter((e) => Math.hypot(e.x - ent.x, e.z - ent.z) < 6).length });
      ent.vx *= 0.25; ent.vz *= 0.25; R.done = true;
    },
    ramSkids(ent, R, final = false) {
      const start = R.skid, next = [ent.x, ent.y, ent.z];
      if (!start) { R.skid = next; return; }
      const dx = next[0] - start[0], dz = next[2] - start[2], d = Math.hypot(dx, dz);
      if (d < (final ? .12 : .62)) return;
      const fx = dx / d, fz = dz / d;
      for (const side of [-.34, .34]) Impact.hit(5, 'line', [
        (start[0] + next[0]) * .5 + side * fz, next[1] + .12, (start[2] + next[2]) * .5 - side * fx,
      ], [fx, fz], { L: d * .59, W: .076, dust: false, cold: true, joins: 3 });
      R.skid = next;
    },
    stateRam(P, dt, mv) {
      const R = P.ram; if (!R) { P.state = 'free'; return; }
      this.ramStep(P, R, dt, mv); P.gravity(dt); P.move(dt); this.ramSkids(P, R);
      const stop = R.t > R.dur || (R.how === 'hold' && R.t > 0.45 && !Input.held('attack')) || (R.t > 0.25 && Math.hypot(P.vx, P.vz) < 2.5);
      if (stop) { R.why = R.t > R.dur ? 'time' : Math.hypot(P.vx, P.vz) < 2.5 ? 'blocked' : 'let go'; this.ramEnd(P, R); P.ram = null; P.state = 'free'; P.anim.setProc(procIdle, 0.15); act(P, 'ramOut', 0.62, ['free'], 0.3); }
    },
    // ─ the Triple-Bore Breach Blast: point blank shreds and throws; in the air or a slide, the recoil moves him ─
    blast(P) {
      if ((P.blastCD || 0) > P.time || ['dead', 'release', 'sliceRam'].includes(P.state)) return false;
      P.blastCD = P.time + 0.62; S.stats.blasts++;
      const mv = P.worldMove(Input.stick()); if (P.target && P.target.alive && Math.hypot(P.target.x - P.x, P.target.z - P.z) < 8) P.faceTo(P.target.x, P.target.z); else if (Math.hypot(mv[0], mv[1]) > 0.3 && P.onGround) P.yaw = Math.atan2(mv[0], mv[1]); else { const f = Cam.forward(new V3()); P.yaw = Math.atan2(f.x, f.z); }
      const air = !P.onGround, sliding = P.state === 'slide';
      if (sliding && P.endSlide) P.endSlide(true);
      if (!air && !sliding) { P.vx *= 0.3; P.vz *= 0.3; }
      P.state = 'sliceBlast'; P.stateT = 0; P.attack = null; P.anim.play(A.sliceBlast, 1);
      act(P, air ? 'blastAir' : sliding ? 'blastSlide' : 'blast', air ? 0.55 : sliding ? 0.6 : 0.85, ['sliceBlast', 'free'], 0.36);
      // (wave 5: the shot leaves the bores on the clip's frame they come level (models/clips/club.clyde.json blast 0.08 s, blastAir and
      // blastSlide 0.04 s: the slab is already levelled there), not on the press, out of a slab still being hauled up)
      P.blastPend = { air, sliding, at: air ? this.FIRE_T_AIR : sliding ? this.FIRE_T_SLIDE : this.FIRE_T };
      return true;
    },
    FIRE_T: 0.09, FIRE_T_SLIDE: 0.04, FIRE_T_AIR: 0.06, // (the air's a breath later: its clip fades in from the jump's pose)
    blastFire(P) {
      const { air, sliding } = P.blastPend; P.blastPend = null;
      const n = this.blastHit(P, 1); S.note('blast', { n, air, sliding });
      const [fx, fz] = fwdOf(P.yaw);
      if (air) { P.vx = -fx * 12 + P.vx * 0.3; P.vz = -fz * 12 + P.vz * 0.3; P.vy = Math.max(P.vy, 8); } // (in the air: thrown back and up off the recoil)
      else if (sliding) { P.vx = -fx * 9; P.vz = -fz * 9; P.vy = 7.5; P.onGround = false; } // (out of a slide: a recoil hop back out of it)
      else { P.vx = -fx * 5; P.vz = -fz * 5; }
    },
    // the Bulkhead's three barrel mouths (models/w_bulkhead.rig.json muzzles, top to bottom) in the world, and the way the shot goes: the
    // hero's facing, pitched as the bores are (a little); a slab not pointing ahead (no clip yet, a pose off) fires from the forward place
    // it would be (the slab's length ahead of the hand)
    muzzle(ent) {
      const [fx, fz] = fwdOf(ent.yaw), Wp = ent.fig && ent.fig.wear && ent.fig.wear.weapon, mz = this._mz || (this._mz = []), md = this._md || (this._md = new V3());
      if (Wp && Wp.muzzles && Wp.muzzles(mz, md) && md.x * fx + md.z * fz > 0.55) {
        const dy = clamp(md.y, -0.15, 0.04), L = Math.hypot(fx, dy, fz), pts = mz.map((v) => [v.x, v.y, v.z]);
        // (a slab driven down at the floor (the Breach's slam) keeps its mouths above it: the three lifted together, never fired from under it)
        const gy = World.groundAt(pts[1][0], pts[1][2], pts[1][1] + 1), lo = Math.min(...pts.map((p) => p[1])) - (gy + 0.18); if (lo < 0) for (const p of pts) p[1] -= lo;
        return { pts, dir: [fx / L, dy / L, fz / L], real: true };
      }
      const J = ent.J, h = J && J.haR ? [J.haR.x, J.haR.y, J.haR.z] : [ent.x, ent.y + 1.1, ent.z], o = [h[0] + fx * 2.5, Math.max(ent.y + 0.7, h[1] + 0.1), h[2] + fz * 2.5];
      return { pts: [[o[0], o[1] + 0.29, o[2]], o, [o[0], o[1] - 0.29, o[2]]], dir: [fx, 0, fz], real: false };
    },
    // the blast's cone from any body (the player's, or the partner's): k scales it (a Counter's breach is a big one)
    blastHit(ent, k = 1, nuke = false) {
      const [fx, fz] = fwdOf(ent.yaw), R = (nuke ? 5.5 : 6.4) * Math.sqrt(k), half = nuke ? 62 : 48, M = this.muzzle(ent), m = M.pts[1], [dx0, dy0, dz0] = M.dir;
      let n = 0; const hitSet = new Set();
      // point blank to mid range: the cone shreds and throws (as before: the slice's feel)
      for (const e of Enemies.list) {
        if (!e.alive || e.state === 'spawn') continue;
        const dx = e.x - ent.x, dz = e.z - ent.z, d = Math.hypot(dx, dz); if (d - e.r > R || Math.abs(e.y - ent.y) > 2.4) continue;
        if (d > 0.7 && (dx * fx + dz * fz) / d < Math.cos(d2r(half))) continue;
        const pb = d < 2.4, near = 1 - clamp01(d / R) * 0.55, dmg = (nuke ? 30 + 10 * k : 24) * near + (pb ? (nuke ? 16 : 14) : 0), ux = dx / (d || 1), uz = dz / (d || 1), sp = (nuke ? 19 : 13) * near + (pb ? 6 : 0);
        e.takeHit({ dmg, dir: [ux, uz], power: 3, kind: 'blast', throw: [ux * sp, (nuke ? 7 : 5) + (pb ? 2 : 0), uz * sp], y: e.y + 1.2 }); n++; hitSet.add(e);
        const c = e.center; FX.burst(c[0], c[1], c[2], pb ? 26 : 14, { dir: [ux, 0.25, uz], spread: 0.8, speed: [6, 16], colors: ['#fff', '#ffd29a', '#ff9a3c'], life: [0.1, 0.35] }); if (pb) FX.star(c[0], c[1], c[2], 1.1, { color: '#fff', life: 0.12 });
      }
      // the buckshot and slag (wave 5): 16 (a Breach 22) tracers out of the three bores, 16 m (18), each stopping at the first Taken, wall or
      // floor it meets; past the cone each pellet chips and staggers, a table or stool in its path is smashed
      const NP = nuke ? 22 : 16, RANGE = nuke ? 18 : 16, spr = d2r(nuke ? 26 : 15), chip = new Map(), props = new Set(), BR = typeof Breakables !== 'undefined' ? Breakables.list : [];
      const sx = -dz0, sz = dx0; let structs = 0;
      const hitProps = new Set();
      // The blast's near pressure fan reaches low props below the three bore lines.
      const pressure = [], candidates = [];
      const depth = Math.hypot(m[0] - ent.x, m[2] - ent.z) + (nuke ? 3.1 : 1.9);
      TownStructure.near(ent.x, ent.z, depth, (prop) => {
        if (TownStructure.furniture(prop) && prop.b.y0 <= m[1] && prop.b.y1 >= ent.y - .15) candidates.push(prop);
      });
      for (const prop of candidates) {
        const [x, , z] = TownStructure.closest(prop, ent.x, ent.y + .6, ent.z);
        const dx = x - ent.x, dz = z - ent.z, forward = dx * dx0 + dz * dz0;
        if (forward <= 0 || forward > depth || Math.abs(dx * sx + dz * sz) > .48 + forward * Math.tan(spr)) continue;
        const span = Math.hypot(dx, dz), wall = World.raycast(ent.x, ent.y + .65, ent.z, dx / span, 0, dz / span, span);
        if (!wall || wall.box?.town === prop || TownStructure.furniture(wall.box?.town)) pressure.push(prop.id);
      }
      if (TownStructure.apply(pressure, nuke ? 9 : 6, ent.x, ent.y + .65, ent.z, true, 0, depth, null, M.dir)) structs += pressure.length;
      Impact.hit(nuke ? 39 : 24, 'cone', m, [dx0, dz0], { L: 3.2, W: nuke ? .22 : .14, ang: spr, dust: false });
      for (let i = 0; i < NP; i++) {
        const o = M.pts[i % 3], a = crand(-spr, spr) * (i < 6 ? 0.45 : 1), ca = Math.cos(a), sa = Math.sin(a);
        let ux = dx0 * ca + sx * sa, uz = dz0 * ca + sz * sa; const uy = dy0 + crand(-0.07, 0.035), L = Math.hypot(ux, uy, uz); ux /= L; const vy = uy / L; uz /= L;
        let t = RANGE * crand(0.78, 1), what = 'air', hit = null;
        for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn') continue; const c = e.center, qx = c[0] - o[0], qy = c[1] - o[1], qz = c[2] - o[2], tt = qx * ux + qy * vy + qz * uz; if (tt < 0 || tt > t) continue;
          const px = qx - ux * tt, py = qy - vy * tt, pz = qz - uz * tt; if (px * px + pz * pz < (e.r + 0.3) ** 2 && Math.abs(py) < 1.1) { t = tt; hit = e; what = 'body'; } }
        for (let layer = 0; layer < 3; layer++) {
          const wall = World.raycast(...o, ux, vy, uz, t);
          const prop = TownStructure.ray(...o, ux, vy, uz, wall ? Math.min(t, wall.d + .015) : t,
            (n) => TownStructure.furniture(n) && !hitProps.has(n), .012);
          if (prop) {
            const n = prop.n;
            hitProps.add(n);
            if (TownStructure.apply([n.id], nuke ? 9 : 6, ...o, true, 0, RANGE, () => [prop.x, prop.y, prop.z], [ux, vy, uz])) structs++;
            if (!n.alive || !n.solid) continue;
          }
          if (wall) { t = wall.d; hit = null; what = wall.ny > .5 ? 'floor' : 'wall'; }
          break;
        }
        const X = o[0] + ux * t, Y = o[1] + vy * t, Z = o[2] + uz * t;
        FX.slashLine(o[0] + ux * 0.25, o[1] + vy * 0.25, o[2] + uz * 0.25, X, Y, Z, { color: i % 3 ? '#ffc070' : '#fff4dc', width: crand(0.036, 0.055), life: crand(0.12, 0.2), delay: crand(0, 0.02) });
        if (hit) { chip.set(hit, (chip.get(hit) || 0) + 1); FX.burst(X, Y, Z, 5, { dir: [ux, 0.2, uz], spread: 0.9, speed: [3, 9], colors: ['#fff', '#ffb060'], life: [0.06, 0.18], width: [0.012, 0.025] }); }
        else if (what !== 'air') {
          FX.burst(X, Y + 0.02, Z, 6, { dir: what === 'floor' ? [ux, 0.6, uz] : [-ux, 0.3, -uz], spread: 0.9, speed: [3, 10], colors: ['#ffffff', '#ffc070', '#ff8a30'], life: [0.08, 0.3], width: [0.01, 0.022], grav: 12 });
          if (what === 'floor' && i % 2 === 0) Impact.hit(6, 'point', [X, Y + .02, Z], [ux, uz], { W: .032, dust: false });
        }
        for (const b of BR) { if (!b.alive || props.has(b)) continue; const qx = b.x - o[0], qy = b.y + (b.h || 0.8) * 0.5 - o[1], qz = b.z - o[2], tt = qx * ux + qy * vy + qz * uz; if (tt < 0 || tt > t + 0.3) continue;
          const px = qx - ux * tt, pz = qz - uz * tt; if (px * px + pz * pz < (b.r + 0.2) ** 2 && Math.abs(qy - vy * tt) < (b.h || 0.8) * 0.5 + 0.4) props.add(b); }
      }
      for (const [e, c] of chip) { if (hitSet.has(e) || !e.alive) continue; const dx = e.x - ent.x, dz = e.z - ent.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
        e.takeHit({ dmg: 4.5 * c * (nuke ? 1.5 : 1), dir: [ux, uz], power: c >= 3 ? 2 : 1, kind: 'blast', throw: [ux * (2 + c * 1.2), 1.2 + c * 0.5, uz * (2 + c * 1.2)], y: e.y + 1.2 }); n++; }
      for (const b of BR) { if (!b.alive || props.has(b)) continue; const dx = b.x - ent.x, dz = b.z - ent.z, d = Math.hypot(dx, dz); if (d < R && d > 0.3 && (dx * fx + dz * fz) / d > Math.cos(d2r(half)) && Math.abs(b.y - ent.y) < 2) props.add(b); }
      for (const b of props) Breakables.damage(b, nuke ? 5 : 3.5, [b.x - ent.x, b.z - ent.z], true);
      S.lastBlast = { t: S.t, muzzle: M.real, pts: M.pts.map((p) => p.map((v) => +v.toFixed(2))), dir: M.dir.map((v) => +v.toFixed(2)), pellets: NP, chipped: chip.size, props: props.size, structs, nuke }; // (for the harness)
      S.stats.props = (S.stats.props || 0) + props.size + structs;
      this.blastFx(ent, M, k, nuke);
      Cam.addTrauma(nuke ? 1 : 0.55); Cam.kickDir(-dx0, 0.15, -dz0, nuke ? 1 : 0.6); Cam.punchZoom(nuke ? -0.1 : -0.05); Time.freeze(nuke ? 0.09 : n ? 0.06 : 0.03);
      cue('breachBlast', { pan: ent === Player ? 0 : panAt(ent.x, ent.z), k: nuke ? 1 : 0.55 }, 'blast'); if (n) say('bootHit');
      return n;
    },
    // the discharge as it is seen (wave 5, the user: "Clyde's sword gunslab shoots nothing"): at each of the three mouths a white-hot core
    // and a fire cone thrown forward (js/webgpu/fx.js FX.muzzleBlast: the cones, the pressure ring square to the shot, the amber light),
    // sparks driven out of each bore, a blast cloud and a hot smoke plume left where it went off, embers, and hot shell sparks thrown off
    // the slab's sides. A Breach is all of it bigger: a wall of fire fanned across the floor, a second ring, the air itself bent
    blastFx(ent, M, k, nuke) {
      const [dx, dy, dz] = M.dir, m = M.pts[1], s = nuke ? 1.6 * Math.min(1.5, Math.sqrt(k)) : 1, gy = World.groundAt(m[0], m[2], m[1]);
      if (FX.muzzleBlast) FX.muzzleBlast(M.pts, M.dir, s, nuke);
      for (const p of M.pts) {
        FX.glow(p[0] + dx * 0.15, p[1] + dy * 0.15, p[2] + dz * 0.15, 0.32 * s, '#ffffff', 0.07); FX.glow(p[0] + dx * 0.7, p[1] + dy * 0.7, p[2] + dz * 0.7, 0.45 * s, '#ffb060', 0.1);
        FX.burst(p[0], p[1], p[2], nuke ? 22 : 14, { dir: [dx, dy + 0.05, dz], spread: 0.35, speed: [12, 30], colors: ['#ffffff', '#ffe2b0', '#ff9a3c'], life: [0.06, 0.2], grav: 2 });
        FX.smoke(p[0] + dx * 0.6, p[1], p[2] + dz * 0.6, { r: 0.35 * s, life: crand(1.1, 1.8), color: '#2a2320', vy: 0.7, alpha: 0.32 });
      }
      FX.cloud(m[0] + dx * 0.3, m[1], m[2] + dz * 0.3, dx, dy, dz, nuke ? 1.8 : 0.85, null, { color: '#d9cfc4', life: 0.6, reach: nuke ? 10 : 7, alpha: 0.75, floor: gy });
      for (let i = 0; i < (nuke ? 18 : 9); i++) { const v = crand(4, 12); FX.ember(m[0] + crand(-0.3, 0.3), m[1] + crand(-0.3, 0.3), m[2] + crand(-0.3, 0.3), { vx: dx * v + crand(-1.5, 1.5), vy: crand(0.5, 3), vz: dz * v + crand(-1.5, 1.5), life: crand(0.6, 1.4), size: crand(0.02, 0.05), color: '#ff9a3c' }); }
      // hot shell sparks, thrown off both faces of the slab near the guard, tumbling to the floor
      const g = [m[0] - dx * 1.9, m[1] - dy * 1.9, m[2] - dz * 1.9];
      for (let i = 0; i < (nuke ? 8 : 5); i++) { const sd = i % 2 ? 1 : -1, v = crand(2, 4.5); FX.spark(g[0], g[1] + 0.1, g[2], -dz * sd * v - dx * 1.5, crand(2.5, 4.5), dx * sd * v - dz * 1.5, { color: '#ffb050', life: crand(0.5, 0.9), width: 0.035, len: 0.05, grav: 14, drag: 1 }); }
      FX.dust(m[0] + dx * 0.8, gy, m[2] + dz * 0.8, nuke ? 18 : 10, { dir: [dx, dz], speed: nuke ? 10 : 7 });
      contactLight(m[0], m[1], m[2], nuke ? 3.6 : 2.4, '#ffb060'); FX.screenFlash(nuke ? 0.35 : 0.12, '#fff0dc');
      if (nuke) { FX.shockwave(m[0] + dx * 2, m[1], m[2] + dz * 2, 1.2, 1.6); FX.ring(ent.x, ent.y + 0.05, ent.z, 0.4, 7, { color: '#ffd29a', life: 0.45, thick: 0.08, ground: true }); }
      else if (!FX.muzzleBlast) FX.ring(m[0], m[1], m[2], 0.2, 3.5, { color: '#ffe2b0', life: 0.22, thick: 0.05 });
    },
    stateBlast(P, dt, mv) {
      if (P.blastPend && P.stateT >= P.blastPend.at) this.blastFire(P);
      if (P.onGround) { P.vx = approach(P.vx, 0, 30 * dt); P.vz = approach(P.vz, 0, 30 * dt); } else { P.vx = approach(P.vx, mv[0] * 4, 6 * dt); P.vz = approach(P.vz, mv[1] * 4, 6 * dt); }
      P.gravity(dt); P.move(dt);
      if (P.stateT > (P.onGround ? 0.34 : 0.26)) { P.state = 'free'; P.anim.setProc(procIdle, 0.12); }
    },
    // ─ the Meathook: X, at whoever is nearest the crosshair in reach; reeled in, or (in the air, or jump held) launched ─
    hook(P) {
      if ((P.hookCD || 0) > P.time) return true;
      const f = Cam.forward(new V3()), fl = Math.hypot(f.x, f.z) || 1, ax = f.x / fl, az = f.z / fl;
      let best = null, bs = Infinity;
      for (const e of live()) { const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d > 16 || d < 1.2) continue; const c = (dx * ax + dz * az) / d; if (c < Math.cos(d2r(38))) continue; const s = d * (2 - c); if (s < bs) { bs = s; best = e; } }
      if (!best) { say('chainRattle'); FX.slashLine(P.x, P.y + 1.3, P.z, P.x + ax * 3, P.y + 1.3, P.z + az * 3, { color: '#9aa6b8', width: 0.03, life: 0.15 }); P.hookCD = P.time + 0.35; return true; }
      P.hookCD = P.time + 1.1; P.faceTo(best.x, best.z); S.stats.hooks++;
      act(P, 'hookFire', 0.42, ['free', 'attack'], 0.2); P.sliceHook = { e: best, t: 0, T: Math.max(0.06, Math.hypot(best.x - P.x, best.z - P.z) / 70), launch: !P.onGround || Input.held('jump') }; cue('meathookFire', { pan: 0 }, 'chainRattle'); S.note('hook', { launch: P.sliceHook.launch });
      return true;
    },
    hookTick(P, dt) {
      const H = P.sliceHook; if (!H) return; H.t += dt; const e = H.e;
      if (!e.alive) { P.sliceHook = null; return; }
      const a = P.J.haR, c = e.center, u = Math.min(1, H.t / H.T);
      if (!H.bit) FX.slashLine(a.x, a.y, a.z, lerp(a.x, c[0], u), lerp(a.y, c[1], u), lerp(a.z, c[2], u), { color: '#c8d0dc', width: 0.035, life: 0.05 });
      if (u >= 1 && !H.bit) { H.bit = true; H.t0 = H.t; cue('meathookReel', { pan: panAt(e.x, e.z) }); e.cancelAttack(); Combat.releaseToken(e); FX.burst(c[0], c[1], c[2], 12, { speed: [3, 8], colors: ['#fff', '#ff9a3c'], life: [0.08, 0.2] }); Time.freeze(0.04); Cam.addTrauma(0.3);
        act(P, 'hookReel', 0.5, ['free', 'attack'], 0.25); if (H.launch) { e.takeHit({ dmg: 9, dir: [e.x - P.x, e.z - P.z], power: 1.2, kind: 'hook', throw: [0, 15, 0] }); FX.text(c[0], c[1] + 1, c[2], 'UP', { size: 16, color: '#ffd29a', life: 0.6, pop: 1.4 }); P.sliceHook = null; return; }
        e.takeHit({ dmg: 7, dir: [P.x - e.x, P.z - e.z], power: 0.8, kind: 'recoil' }); }
      if (H.bit) { // reeled: in to the slab's face in a fifth of a second, held there, open
        const [fx, fz] = fwdOf(P.yaw), tx = P.x + fx * 1.7, tz = P.z + fz * 1.7, k = 1 - Math.exp(-22 * dt);
        FX.slashLine(a.x, a.y, a.z, c[0], c[1], c[2], { color: '#c8d0dc', width: 0.035, life: 0.04 });
        e.x += (tx - e.x) * k; e.z += (tz - e.z) * k; e.vx = e.vz = 0; e.state = 'hitstun'; e.stateT = 0; e.stunDur = 0.85;
        if (H.t - H.t0 > 0.24) { P.sliceHook = null; say('wheelKick'); }
      }
    },
    // ─ the meteor: C held in the air, straight down; the floor cracks round where he lands ─
    meteor(P) { if (P.onGround) return false; if (P.leaveMoveState) P.leaveMoveState(); P.state = 'sliceMeteor'; P.stateT = 0; P.attack = null; P.vy = Math.min(P.vy, -24); P.anim.play(A.sliceMeteor, 1); say('dragDown'); return true; },
    stateMeteor(P, dt, mv) {
      if (P.meteorNuke && P.onGround) { P.meteorNuke = false; this.crater(P, P.meteorK || 1, true); return; }
      P.vx = approach(P.vx, mv[0] * 5, 10 * dt); P.vz = approach(P.vz, mv[1] * 5, 10 * dt); P.vy = Math.max(-40, P.vy - 60 * dt); P.move(dt);
      if (P.onGround && P.state === 'sliceMeteor') { /* (the body's landing may have cratered it already: def.landing) */ const nk = !!P.meteorNuke; P.meteorNuke = false; this.crater(P, nk ? P.meteorK || 1 : 1, nk); }
    },
    landing(P, v) { if (P.state !== 'sliceMeteor') return false; const nk = !!P.meteorNuke; P.meteorNuke = false; this.crater(P, nk ? P.meteorK || 1 : 1 + Math.max(0, v - 20) * 0.02, nk); return true; },
    crater(ent, k = 1, nuke = false) {
      const R = (nuke ? 3.8 : 3.2) * Math.sqrt(k); let n = 0;
      Breakables.blast(ent.x, ent.y, ent.z, R, nuke ? 11 : 8);
      Impact.hit(nuke ? 66 : 42, 'disc', [ent.x, ent.y + .1, ent.z], null,
        { L: Math.min(2.4, R * .54), W: .18, crack: nuke ? 2 : 1.5, dust: false });
      for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn') continue; const dx = e.x - ent.x, dz = e.z - ent.z, d = Math.hypot(dx, dz); if (d - e.r > R || Math.abs(e.y - ent.y) > 2.5) continue;
        const ux = dx / (d || 1), uz = dz / (d || 1), near = 1 - clamp01(d / R) * 0.5; e.takeHit({ dmg: (nuke ? 30 + 9 * k : 22) * near, dir: [ux, uz], power: 3, kind: 'dive', throw: [ux * 9 * near, 9 * near + 2, uz * 9 * near] }); n++; }
      FX.ring(ent.x, ent.y + 0.05, ent.z, 0.3, R * 1.3, { color: '#ffd29a', life: 0.5, thick: 0.09, ground: true }); FX.ring(ent.x, ent.y + 0.05, ent.z, 0.2, R * 0.8, { color: '#fff', life: 0.3, thick: 0.05, ground: true });
      FX.dust(ent.x, ent.y, ent.z, 26, { speed: 8, size: [0.4, 1] }); FX.shockwave(ent.x, ent.y + 0.5, ent.z, nuke ? 1.6 : 1, 1.3); contactLight(ent.x, ent.y + 1, ent.z, nuke ? 4 : 2.6, '#ffb060');
      Cam.addTrauma(nuke ? 1.1 : 0.8); Cam.punchZoom(-0.08); Time.freeze(nuke ? 0.1 : 0.07); say('wheelLand'); say('blast');
      if (ent === Player) { ent.state = 'free'; ent.vx *= 0.2; ent.vz *= 0.2; ent.vy = 0; ent.anim.play(A.sliceLand, 1); act(ent, ent.hero === 'vee' ? 'diveLand' : 'meteorLand', ent.hero === 'vee' ? 0.6 : 0.9, ['free'], 0.3); }
      S.note('crater', { n, nuke, who: ent === Player ? 'player' : 'mate' });
      return n;
    },
    // ─ Vee's Super-Dive: from the air to the pack (the last ram's cluster, else the thickest knot of them, else ahead), a crater where she lands ─
    // where a dive lands: near (the player, for a partner unleashed) the thickest knot of them within 7 m of it; else the last ram's pack;
    // else the thickest knot within 16 m of the diver; else ahead
    dropTarget(ent, near) {
      const knot = (cx, cz, R) => { let best = null, bn = 0; for (const e of live()) { if (Math.hypot(e.x - cx, e.z - cz) > R) continue; const ns = live().filter((q) => Math.hypot(q.x - e.x, q.z - e.z) < 2.6); if (ns.length > bn) { bn = ns.length; let x = 0, z = 0; for (const q of ns) { x += q.x; z += q.z; } best = [x / ns.length, z / ns.length, ns.length]; } } return best; };
      if (near) { const k = knot(near.x, near.z, 7); if (k) return k; }
      const c = S.cluster; if (c && Time.game - c.t < 8 && Math.hypot(c.x - ent.x, c.z - ent.z) < 22) { const n2 = live().filter((e) => Math.hypot(e.x - c.x, e.z - c.z) < 3); if (n2.length) { let x = 0, z = 0; for (const e of n2) { x += e.x; z += e.z; } return [x / n2.length, z / n2.length, n2.length]; } }
      const k = knot(ent.x, ent.z, 16); if (k) return k;
      if (near) { const [fx, fz] = fwdOf(near.yaw); return [near.x + fx * 2.5, near.z + fz * 2.5, 0]; }
      const [fx, fz] = fwdOf(ent.yaw); return [ent.x + fx * 4, ent.z + fz * 4, 0];
    },
    // the dive (or, from the floor, the leap): from the air straight at them, faster as it goes; from the floor an arc up and down onto them
    dropStart(ent, nuke = false, k = 1, near = null) {
      const [tx, tz, n] = this.dropTarget(ent, near), ty = World.groundAt(tx, tz, ent.y + 1), arc = ent.y - ty < 1.2;
      ent.drop = { tx, ty, tz, nuke, k, t: 0, x0: ent.x, y0: ent.y, z0: ent.z, L0: Math.max(0.5, Math.hypot(tx - ent.x, ty - ent.y, tz - ent.z)), u: 0, arc, T: arc ? 0.6 : 0, h: arc ? 3.2 + Math.hypot(tx - ent.x, tz - ent.z) * 0.12 : 0 };
      ent.yaw = Math.atan2(tx - ent.x, tz - ent.z); S.stats.drops++;
      if (!arc && ent.y - ty < 2.2) ent.y = ty + 2.2; // (a little up first: the dive is from above)
      if (ent === Player) { if (ent.leaveMoveState) ent.leaveMoveState(); ent.state = 'sliceDrop'; ent.stateT = 0; ent.attack = null; ent.anim.play(A.sliceDive, 1); ent.onGround = false; ent.cpDropId = ++S.seq; }
      cue('cutterDive', { pan: ent === Player ? 0 : panAt(ent.x, ent.z) }, 'dragDown'); FX.ring(ent.x, ent.y + 1, ent.z, 0.2, 1.4, { color: '#fff', life: 0.2 }); if (nuke) FX.screenFlash(0.18, '#ffffff');
      S.note('drop', { who: ent === Player ? 'player' : 'mate', hero: ent.hero, at: n, nuke, arc });
    },
    dropLand(ent, D) {
      ent.x = D.tx; ent.z = D.tz; ent.y = D.ty; ent.vx = ent.vy = ent.vz = 0; ent.onGround = true; ent.drop = null;
      const n = this.crater(ent, D.nuke ? D.k : Math.max(1.2, D.k), D.nuke); S.stats.dropHits = Math.max(S.stats.dropHits, n);
      if (FX.impactFrame) FX.impactFrame(ent.x, ent.y + 1, ent.z, { dur: D.nuke ? 0.12 : 0.07, mode: 'parry', color: '#ffffff', style: 'ring' });
      if (D.nuke || n >= 3) { Time.slowmo(0.25, 0.18, 0.5); FX.text(ent.x, ent.y + 2.6, ent.z, n >= 3 ? `${n} DOWN` : 'DOWN', { size: 22, color: '#ffffff', life: 1.1, pop: 1.8 }); }
      if (ent === Player) { ent.state = 'free'; ent.anim.play(A.sliceLand, 1); act(ent, ent.hero === 'vee' ? 'diveLand' : 'meteorLand', ent.hero === 'vee' ? 0.6 : 0.9, ['free'], 0.3); }
      return true;
    },
    dropStep(ent, dt) {
      const D = ent.drop; if (!D) return true; D.t += dt;
      if (D.arc) { const u = Math.min(1, D.t / D.T), e = u * u * (3 - 2 * u); D.u = u;
        const px = ent.x, py = ent.y, pz = ent.z; ent.x = lerp(D.x0, D.tx, e); ent.z = lerp(D.z0, D.tz, e); ent.y = lerp(D.y0, D.ty, u) + Math.sin(Math.PI * u) * D.h;
        ent.vx = (ent.x - px) / Math.max(dt, 1e-4); ent.vy = (ent.y - py) / Math.max(dt, 1e-4); ent.vz = (ent.z - pz) / Math.max(dt, 1e-4); ent.onGround = false;
        if (Math.hypot(D.tx - D.x0, D.tz - D.z0) > 0.3) ent.yaw = Math.atan2(D.tx - D.x0, D.tz - D.z0);
        if (Math.floor(D.t / 0.03) !== Math.floor((D.t - dt) / 0.03)) FX.spark(ent.x, ent.y + 1, ent.z, 0, -2, 0, { color: '#fff', life: 0.18, grav: 0 });
        return u >= 1 ? this.dropLand(ent, D) : false; }
      const dx = D.tx - ent.x, dy = D.ty - ent.y, dz = D.tz - ent.z, L = Math.hypot(dx, dy, dz), sp = Math.min(46, 16 + D.t * 90);
      D.u = clamp01(1 - L / D.L0);
      if (L <= sp * dt + 0.05 || (D.t > 0.05 && ent.y <= World.groundAt(ent.x, ent.z, ent.y + 1) + 0.02)) return this.dropLand(ent, D);
      ent.vx = dx / L * sp; ent.vy = dy / L * sp; ent.vz = dz / L * sp; ent.x += ent.vx * dt; ent.y += ent.vy * dt; ent.z += ent.vz * dt; ent.yaw = Math.atan2(dx, dz);
      if (Math.floor(D.t / 0.02) !== Math.floor((D.t - dt) / 0.02)) { if (ent === Player && FX.ghost) FX.ghost(ent, '#ffffff', 0.4, 0.18); FX.spark(ent.x, ent.y + 1, ent.z, -ent.vx * 0.2, -ent.vy * 0.2, -ent.vz * 0.2, { color: '#fff', life: 0.18, grav: 0 }); }
      return false;
    },
    stateDrop(P, dt) { if (this.dropStep(P, dt) && P.state === 'sliceDrop') P.state = 'free'; },
    // ─ the Long Cutter Flash: Vee's Counter on the ground, a line through all of them, as long as the seams are bright ─
    flash(ent, k) {
      const [fx, fz] = fwdOf(ent.yaw), L = 6 + 3.2 * k, w = 1.3 + 0.25 * k, x0 = ent.x, z0 = ent.z, y = ent.y;
      const [endX, endZ] = World.clampInside(x0 + fx * L, z0 + fz * L, .4), path = Math.hypot(endX - x0, endZ - z0);
      TownStructure.lance(x0, y + .8, z0, endX, y + .8, endZ, w, 10);
      Impact.hit(36, 'line', [(x0 + endX) / 2, y + .5, (z0 + endZ) / 2], [endX - x0, endZ - z0], { L: path / 2, W: .06, dust: false });
      const panel = World.raycast(x0, y + 1.1, z0, fx, 0, fz, path + .6);
      if (panel) Impact.clubWall(36, panel, [fz, .18, -fx], .052, .85);
      let n = 0; for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn') continue; const dx = e.x - x0, dz = e.z - z0, f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (f < -0.5 || f > L + 0.6 || l > w + e.r || Math.abs(e.y - y) > 2.6) continue;
        e.takeHit({ dmg: 34 + 11 * k, dir: [fx, fz], power: 3, kind: 'release', launch: 7 + k, throw: [fx * 6, 7 + k, fz * 6] }); n++; const c = e.center; FX.burst(c[0], c[1], c[2], 20, { speed: [5, 14], colors: ['#fff', '#cfe6ff'], life: [0.1, 0.35] }); }
      let ex = x0 + fx * L, ez = z0 + fz * L; [ex, ez] = World.clampInside(ex, ez, 1); if (Math.hypot(ex, ez) > 11) { const s = 11 / Math.hypot(ex, ez); ex *= s; ez *= s; }
      for (let i = 0; i < 3; i++) FX.slashLine(x0, y + 1.0 + i * 0.12, z0, ex, y + 1.0 + i * 0.12, ez, { color: i === 1 ? '#ffffff' : '#cfe6ff', width: i === 1 ? 0.12 : 0.05, life: 0.9 });
      ent.x = ex; ent.z = ez; ent.y = World.groundAt(ex, ez, y + 1);
      FX.screenFlash(0.45, '#ffffff'); FX.shockwave(ex, y + 1, ez, 1.4, 1.5); contactLight(ex, y + 1.4, ez, 4); Cam.addTrauma(1); Time.freeze(0.08); Time.slowmo(0.2, 0.22, 0.6); say('release'); say('killLine');
      if (ent === Player) { ent.state = 'free'; ent.anim.play(A.sliceFlash, 1); ent.vx = fx * 3; ent.vz = fz * 3; }
      return n;
    },
    // ─ the Counter: the whole Weight in one directional nuke, by hero and by where they are ─
    counter(P) {
      if (Mate.on && holding()) { S.unleash(true, 'E'); return; } // (a partner held through: the Counter lets them go, the seams' whole Weight in it)
      if (W() < 3) { HUD.notes.push({ text: 'PARRY TO FILL THE SEAMS', t: 0, color: '#cfd6e0' }); say('rust'); return; }
      if (['dead', 'release', 'sliceCounter', 'sliceDown'].includes(P.state)) return;
      const k = 1 + W() / 12, w0 = W(); Combat.debt = 0; Combat.stats.releases++; S.stats.counters++;
      try { if (Sound._clubDuck) { Sound._clubDuck('counter', k * k); S.cues.counterDuck = (S.cues.counterDuck || 0) + 1; } } catch (e) { /* fine */ } // (the music dips on the Counter's frame, deeper as the seams were brighter)
      const mv = P.worldMove(Input.stick()); if (Math.hypot(mv[0], mv[1]) > 0.3) P.yaw = Math.atan2(mv[0], mv[1]); else if (P.target && P.target.alive) P.faceTo(P.target.x, P.target.z); else { const f = Cam.forward(new V3()); P.yaw = Math.atan2(f.x, f.z); }
      if (P.leaveMoveState) P.leaveMoveState(); if (P.state === 'slide' && P.endSlide) P.endSlide(true); P.attack = null;
      const name = P.hero === 'vee' ? (P.onGround ? 'FLASH' : 'SUPER-DIVE') : (P.onGround ? 'BREACH' : 'METEOR PLANT');
      FX.text(P.x, P.y + 2.6, P.z, name, { size: 24, color: '#ffffff', life: 1.1, pop: 2 }); S.note('counter', { name, w: w0 });
      if (!P.onGround) { if (P.hero === 'vee') this.dropStart(P, true, k); else { P.state = 'sliceMeteor'; P.stateT = 0; P.vy = -36; P.meteorK = k; P.anim.play(A.sliceMeteor, 1); P.meteorNuke = true; } return; }
      // on the floor: the startup first (drawn back low, or the slab hauled up), the seams at their brightest, then it goes (stateCounter)
      P.state = 'sliceCounter'; P.stateT = 0; P.counterK = k; P.vx *= 0.2; P.vz *= 0.2; P.iframes = Math.max(P.iframes || 0, 0.4);
      act(P, P.hero === 'vee' ? 'flash' : 'breach', P.hero === 'vee' ? 1.0 : 1.1, ['sliceCounter', 'sliceBlast', 'free'], 0.5);
      FX.glow(P.x, P.y + 1.1, P.z, 1.4, '#ffffff', 0.25); FX.ring(P.x, P.y + 0.05, P.z, 2.2, 0.3, { color: '#ffffff', life: 0.16, thick: 0.05, ground: true }); Time.slowmo(0.4, 0.16, 0.2);
    },
    COUNTER_UP: { vee: 0.14, clyde: 0.17 },
    stateCounter(P, dt) {
      P.vx = approach(P.vx, 0, 30 * dt); P.vz = approach(P.vz, 0, 30 * dt); P.gravity(dt); P.move(dt);
      if (Math.random() < dt * 40) { const h = P.J && P.J.haR; if (h) FX.spark(h.x, h.y, h.z, crand(-2, 2), crand(0, 3), crand(-2, 2), { color: '#ffffff', life: 0.2, grav: 0 }); }
      if (P.stateT < this.COUNTER_UP[P.hero]) return;
      const k = P.counterK || 1;
      if (P.hero === 'vee') this.flash(P, k);
      else { P.state = 'sliceBlast'; P.stateT = 0; P.blastPend = null; P.anim.play(A.sliceBlast, 1); this.blastHit(P, k, true); const [fx, fz] = fwdOf(P.yaw); P.vx = -fx * 7; P.vz = -fz * 7; Time.slowmo(0.25, 0.2, 0.5); }
    },
  };
  S.Kit = Kit; S.TAKEN = TAKEN;

  const SLICE_STATES = { sliceCounter: (P, dt) => Kit.stateCounter(P, dt), sliceDown: (P, dt) => Kit.stateDown(P, dt) };
  // ── the third-person camera (wave 5, the user's Round 2: "I am almost playing a top down game ... the 3rd person experience I was going
  // for was more ff7 rebirth/elden ring"). Low and close behind the hero's right shoulder, looking across the floor at the Taken, the bar,
  // the dome, the Heart and the Gate rising behind them: the pivot at the upper torso (Vee 1.35 m, Clyde 1.55 m), the camera ~2.2 m (Clyde
  // ~2.35 m) up and ~10° (~8.5°) down by default (pulled back, it backs off level: flat); the mouse alone pitches it, 15° up (the dome, a partner hanging) to 42° down, nothing pulls it back;
  // looking up it comes in along its line as it meets the floor (js/render.js reads these: pivot, rise, pitch, floorPull). Its distance:
  // Vee 4.9 m, Clyde 5.4 m, pulled back up to 1 m as the fight presses in, a Hold-Through or a heavy verb (Game.camDist, below) ──
  const CAM3P = { shoulder: 0.38, distK: 1, aim: false, pivot: 1.35, rise: 0, pitch: [-d2r(15), d2r(42)], floorPull: true };
  S.CAM = { pitch0: 0.175, vee: 4.9, clyde: 5.4, pull: 1.0 };
  { const cd = Game.camDist; Game.camDist = function () {
      const P = Player; if (!S.started || P.aiming) return cd.call(this);
      let near = 0, close = 0; for (const e of live()) { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < 9) near++; if (d < 3.5) close++; }
      let k = Math.min(1, near * 0.1 + close * 0.15);
      if (holding()) k = 1; else if (['sliceRam', 'sliceBlast', 'sliceCounter', 'sliceMeteor', 'sliceDrop'].includes(P.state)) k = Math.max(k, 0.8);
      S.camPull = k; return (P.hero === 'clyde' ? S.CAM.clyde : S.CAM.vee) + S.CAM.pull * k; }; }
  // Clyde's definition under the slice: the body's dash and sprint, his slide, no gun; the Bulkhead's verbs above
  const C0 = HEROES.clyde;
  const SLICE_CLYDE = defineHero('clydeSlice', {
    ...C0, id: 'clyde', name: 'Clyde', rim: '#ffffff', lock: true, cam: { ...CAM3P, shoulder: 0.42, pivot: 1.55, rise: -0.15, flat: 5.4 },
    preUpdate: undefined, pose: undefined, postUpdate: undefined, hud: undefined, aim: undefined, onStreak: undefined, onHitLoss: undefined, counter: undefined, gather: undefined, gatherPose: undefined,
    reset: (P) => Gun.init(P), enter: (P) => { if (!P.gun) Gun.init(P); }, leave: (P) => { P.ram = null; P.sliceHook = null; },
    render: (ent) => { const f = ent.fig; if (f && f.guns) for (const k in f.guns) f.guns[k].visible = false; hideBlade(ent); },
    offence: (P, mv, canAct) => Kit.clydeAttack(P, mv, canAct), hold: (P) => Kit.clydeHold(P),
    groundString: () => CLYDE_STRING, attackDef: undefined,
    dash: undefined, jumpHold: undefined, hook: (P) => Kit.hook(P), slideJump: undefined, onKill: undefined,
    dive: (P) => Kit.meteor(P), landing: (P, v) => Kit.landing(P, v), diving: (P) => P.state === 'sliceMeteor',
    states: { sliceRam: (P, dt, mv) => Kit.stateRam(P, dt, mv), sliceBlast: (P, dt, mv) => Kit.stateBlast(P, dt, mv), sliceMeteor: (P, dt, mv) => Kit.stateMeteor(P, dt, mv), sliceDrop: (P, dt) => Kit.stateDrop(P, dt), ...SLICE_STATES },
  });
  HEROES.clydeHeavy = SLICE_CLYDE; // (heroDef routes Clyde here: heroes.js)
  // Vee under the slice: her own kit (above, VEE_STR), every press and hold read here; the story's (vee.js attackInput, holdInput: the
  // wheel, the catch, the finisher, the blink, the follow, the spin cut, the impale, the launcher, the iai) never runs under the slice
  Object.assign(Kit, {
    veeAttack(P, mv, canAct) {
      if (!Input.take('attack', 0.16)) return;
      P.attackDownAt = P.time; P.attackPressAt = Time.real;
      if (P.clubNeedUp || ['sliceDrop', 'sliceCounter', 'sliceDown', 'sliceCharge', 'strain'].includes(P.state)) return;
      const at = P.state === 'attack' && P.attack ? P.attack : null;
      if (at && at.t < at.def.cancel) { P.comboQueued = true; return; }
      if (!(canAct || at || ['dash', 'slide', 'heroLand', 'launch', 'hurt', 'dive'].includes(P.state))) return;
      const opener = P.onGround && !at ? (P.state === 'dash' || P.state === 'slide' ? 'vDash'
        : P.sprint || P.rush ? 'vSprint' : null) : null;
      if (P.state === 'slide' && P.endSlide) P.endSlide(true); if (P.leaveMoveState && P.state !== 'attack') P.leaveMoveState();
      const k = opener || P.nextStringKey(); if (k) P.startAttack(k, mv);
    },
    veeHold(P) {
      if (!P.attackHeld || P.attackDownAt < 0 || P.clubNeedUp) return;
      const held = P.time - P.attackDownAt;
      if (!P.onGround && held > 0.22 && ['free', 'attack', 'dash', 'dive'].includes(P.state)) { P.attackDownAt = -1; this.dropStart(P, false); return; }
      if (P.onGround && held > 0.28 && (P.state === 'free' || (P.state === 'attack' && P.attack && P.attack.key === 'vC1' && P.attack.t >= P.attack.def.cancel && !P.comboQueued))) { P.attackDownAt = -1; this.startCharge(P); }
    },
    // the draw: planted, the blade drawn back low behind her, the seams climbing; let go and it's cut (vCharge: through a guard)
    startCharge(P) {
      if (P.leaveMoveState) P.leaveMoveState(); if (P.stopSprint) P.stopSprint();
      P.state = 'sliceCharge'; P.stateT = 0; P.attack = null; P.chargeK = 0; P.anim.play(A.sliceCharge, 1); say('iaiLevel'); S.note('charge');
    },
    stateCharge(P, dt, mv) {
      P.vx = approach(P.vx, mv[0] * 1.2, 20 * dt); P.vz = approach(P.vz, mv[1] * 1.2, 20 * dt); P.gravity(dt); P.move(dt);
      if (P.target && P.target.alive) P.yaw += wrapAngle(Math.atan2(P.target.x - P.x, P.target.z - P.z) - P.yaw) * Math.min(1, 8 * dt);
      else if (Math.hypot(mv[0], mv[1]) > 0.3) P.yaw += wrapAngle(Math.atan2(mv[0], mv[1]) - P.yaw) * Math.min(1, 8 * dt);
      const was = P.chargeK; P.chargeK = Math.min(2, P.stateT * 1.6); if (Math.floor(was) !== Math.floor(P.chargeK)) { FX.ring(P.x, P.y + 0.05, P.z, 0.3, 1.6 + P.chargeK, { color: '#ffffff', life: 0.25, thick: 0.05, ground: true }); say('wheelSpring'); }
      if (Math.random() < dt * (10 + 20 * P.chargeK)) { const h = P.J.tip; FX.spark(h.x, h.y, h.z, crand(-1, 1), crand(0, 2), crand(-1, 1), { color: '#ffffff', life: 0.2, grav: 0 }); }
      if (!Input.held('attack') || P.stateT > 3) { const kk = P.chargeK; P.state = 'free'; P.startAttack('vCharge', mv); if (P.attack) P.attack.dmgK = 1 + kk * 0.5; Cam.punchZoom(-0.05); S.note('chargeCut', { k: +kk.toFixed(2) }); }
    },
    // hurt by a heavy blow you didn't answer: off the feet, down, and up again (iframes while down)
    stateDown(P, dt) { P.physics(dt, [0, 0], 14); if (P.stateT > 1.45) { P.state = 'free'; P.anim.setProc(procIdle, 0.15); } },
  });
  { const V = HEROES.vee; V.rim = '#ffffff'; V.cam = { ...CAM3P, flat: 4.9 };
    V.states = { ...V.states, sliceDrop: (P, dt) => Kit.stateDrop(P, dt), sliceCharge: (P, dt, mv) => Kit.stateCharge(P, dt, mv), ...SLICE_STATES };
    V.offence = (P, mv, canAct) => Kit.veeAttack(P, mv, canAct); V.hold = (P) => Kit.veeHold(P);
    V.groundString = () => [...VEE_STR, ...OPENERS]; V.attackDef = undefined; V.hook = () => {}; // (X: nothing of hers under the slice; the grapple is the story's)
    // The club's rig keeps the Long Cutter in hand. Story grip, sheath and flourish do not own it here.
    V.pose = V.postUpdate = V.render = undefined;
    V.dive = (P) => { if (P.onGround) return false; Kit.dropStart(P, false); return true; }; } // (C held in the air: the Super-Dive, her aerial dive)
  { const nk = Player.nextStringKey; Player.nextStringKey = function () {
    if (this.hero === 'clyde') { if (!this.onGround) return null; const i = this.attack ? CLYDE_STRING.indexOf(this.attack.key) : -1; return CLYDE_STRING[i < 0 ? 0 : (i + 1) % 3]; }
    if (this.hero !== 'vee') return nk.call(this);
    const at = this.state === 'attack' && this.attack ? this.attack.key : null;
    if (this.onGround) { if (OPENERS.includes(at)) return 'vC2'; const i = VEE_STR.indexOf(at); return i < 0 ? VEE_STR[0] : i + 1 < VEE_STR.length ? VEE_STR[i + 1] : null; }
    if ((this.airSlashes || 0) >= 2) return null; this.airSlashes = (this.airSlashes || 0) + 1; return VEE_AIR.indexOf(at) === 0 ? 'vA2' : 'vA1'; }; }

  // Start the recorded transient on the swing frame, skipping its lead-in. A short fade avoids a sample discontinuity.
  function swingSound(at) {
    const d = at.def, name = d.blunt ? 'club_bulk_cleave' : 'club_cutter_slash';
    const cueName = d.blunt ? 'bulkheadCleave' : 'cutterSlash', c = Sound.ctx;
    const takes = typeof Samples !== 'undefined' && (Samples.book?.[name] || []).filter((t) => Samples.buf.has(t.f));
    if (typeof Sound[cueName] !== 'function' || c?.state !== 'running' || !takes?.length || !Sound.sfxOut) {
      say(d.blunt ? 'gunKick' : 'swing', { c: d.cut, p: d.power, air: d.blunt ? 0 : 1 });
      return;
    }
    const take = takes[Math.floor(Math.random() * takes.length)], now = c.currentTime;
    const out = Sound.sfxOut('sfx', 0);
    if (!out) return;
    const src = c.createBufferSource(), gain = c.createGain();
    src.buffer = Samples.buf.get(take.f);
    const step = d.blunt ? CLYDE_STRING.indexOf(at.key) : VEE_STR.indexOf(at.key);
    src.playbackRate.value = d.blunt ? 1 - Math.max(step, 0) * 0.065 : 1.1 - Math.max(step, 0) * 0.065;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(10 ** (((Samples.LEVEL[name] ?? -6) + 3 * (d.power - 1)) / 20), now + 0.004);
    src.connect(gain); gain.connect(out);
    src.onended = () => { gain.disconnect(); out.disconnect(); };
    src.start(now, Math.max(0, (take.on || 0) - 0.004));
    S.cues[cueName] = (S.cues[cueName] || 0) + 1;
  }

  function markSwing(P, at, dir) {
    const d = at.def, [fx, fz] = dir, { x, y, z } = P;
    const E = d.power * (d.blunt ? 15 : 11), W = d.blunt ? .115 : .047;
    const reach = d.range * .7, px = x + fx * reach, pz = z + fz * reach;
    if (!d.blunt && (at.key === 'vCharge' || OPENERS.includes(at.key))) {
      Impact.hit(E, 'line', [x + fx * reach * .6, y + .25, z + fz * reach * .6], dir,
        { L: 1.22, W, dust: false, reach: 3.1 });
    } else {
      Impact.hit(E, 'arc', [px, y + .25, pz], dir,
        { pivot: [x, z], L: reach, W, ang: d.spin ? 2.72 : d.finisher ? .74 : 1.05, dust: false, reach: 3.1 });
    }
    if (d.blunt && d.finisher) {
      Impact.hit(45, 'disc', [px, y + .25, pz], dir, { L: .8, W: .12, dust: false });
      Breakables.blast(px, y, pz, 1.5, 5);
      FX.ring(px, World.groundAt(px, pz, y + .5) + .02, pz, .18, 2.8, { color: '#ffca91', life: .24, thick: .055, ground: true });
    }
    for (const a of [-.53, 0, .53]) {
      const yaw = P.yaw + a, [dx, dz] = fwdOf(yaw);
      const hit = World.raycast(x, y + .83, z, dx, 0, dz, d.range);
      if (hit) Impact.clubWall(E, hit, [fz, .22, -fx], W, d.blunt ? .7 : .58);
    }
  }

  { const start = Player.startAttack; Player.startAttack = function (key, mv) {
    const opening = OPENERS.includes(key), speed = Math.hypot(this.vx, this.vz), yaw = Math.atan2(this.vx, this.vz);
    const r = start.call(this, key, mv);
    if (!KEY_CLIP[key]) return r;
    const at = this.attack;
    at.cpId = ++S.seq;
    at.lungeV = at.def.lunge;
    if (opening && speed > 1) this.yaw = yaw;
    if (this.smear) { this.smear.hist.length = 0; this.smear.holdUntil = 0; }
    return r;
  }; }

  { const attack = Player.stateAttack; Player.stateAttack = function (dt, mv) {
    const at = this.attack, d = at.def;
    if (!KEY_CLIP[at.key]) return attack.call(this, dt, mv);
    const prev = at.t;
    at.t += dt;
    const [fx, fz] = fwdOf(this.yaw);
    if (!at.swung && at.t >= d.swing) {
      at.swung = true;
      if (this.onGround) {
        const speed = Math.max(at.lungeV, this.vx * fx + this.vz * fz);
        this.vx = fx * speed; this.vz = fz * speed;
      }
      swingSound(at);
      this.squash(d.finisher ? 0.86 : 0.93);
    }
    if (d.spin) {
      const turn = Math.max(0, Math.min(at.t, d.spin[1]) - Math.max(prev, d.spin[0]));
      this.yaw += TAU_ * turn / (d.spin[1] - d.spin[0]);
    }
    if (at.t >= d.active[0] && prev < d.active[1]) {
      if (!at.marked) { at.marked = true; markSwing(this, at, [fx, fz]); }
      const hits = at.hits.size;
      this.tipPrev = [this.J.tip.x, this.J.tip.y, this.J.tip.z];
      solveRig(this, this.J);
      S.sampleTrail(this);
      this.hitScan(d, at);
      if (!this.onGround && at.hits.size > hits) {
        const hang = 1 - this.airTired();
        this.vy = Math.max(this.vy, 1.75 * hang);
      }
    }
    if (this.onGround) {
      const k = Math.exp(-(at.t < d.swing ? 2.8 : at.t <= d.active[1] ? 5 : 13) * dt);
      this.vx *= k; this.vz *= k;
    } else {
      this.vx = approach(this.vx, mv[0] * MV.RUN, 8 * dt);
      this.vz = approach(this.vz, mv[1] * MV.RUN, 8 * dt);
    }
    this.gravity(dt, this.onGround || !at.hits.size ? 1 : lerp(0.14, 1, this.airTired()));
    this.move(dt);
    if (this.comboQueued && at.t >= d.cancel) {
      const next = this.nextStringKey();
      this.comboQueued = false;
      if (next && this.onGround === !VEE_AIR.includes(next)) { this.startAttack(next, mv); return; }
    }
    if (at.t > d.active[1] && this.onGround && Input.peek('jump', 0.12)) {
      Input.take('jump'); this.state = 'free'; this.attack = null; this.jump(MV.JUMP); return;
    }
    if (at.t >= d.dur || (at.t >= d.cancel && Math.hypot(...mv) > 0.3)) {
      this.state = 'free'; this.attack = null; this.combo = 0; this.atkEndAt = this.time;
      this.anim.setProc(this.onGround && Math.hypot(...mv) > 0.3 ? procRun : procIdle, 0.1);
    }
  }; }

  { const hit = Player.onHitEnemy; Player.onHitEnemy = function (e, power, d, at) {
    if (at && KEY_CLIP[at.key] && !at.impact) {
      at.impact = true;
      const [x, y, z] = e.center;
      contactLight(x, y, z, d.finisher ? 2.8 : 0.75 + power * 0.55, d.blunt ? '#ffc68b' : '#ffffff');
      if (d.finisher) {
        at.inked = true;
        FX.impactFrame(x, y, z, { dur: 0.1, mode: 'parry', color: '#ffffff', cut: 'finisher' });
        if (d.blunt) FX.shockwave(x, y, z, 1.25, 1.25);
        else {
          const [dx, dy, dz] = this.cutDir();
          FX.slashLine(x - dx * 1.7, y - dy * 1.7, z - dz * 1.7, x + dx * 1.7, y + dy * 1.7, z + dz * 1.7,
            { color: '#ffffff', width: 0.085, life: 0.21 });
          FX.zoomBlur(x, y, z, 0.5);
        }
      }
    }
    return hit.call(this, e, power, d, at);
  }; }

  const trailHilt = new V3(), trailTip = new V3();
  S.sampleTrail = function (P, push = Smear.prototype.push) {
    const smear = P.smear, at = P.state === 'attack' && P.attack, d = at && at.def;
    if (!smear) return;
    const trail = smear.club ||= { time: 0, blunt: false };
    trail.time = P.time;
    smear.keep = 0.14;
    if (!at || !KEY_CLIP[at.key] || at.t < d.swing * 0.58 || at.t > d.active[1] + 0.045) return;
    if (smear.hist.at(-1)?.t === P.time) return;
    trail.blunt = !!d.blunt;
    const weapon = P.fig?.wear?.weapon;
    const hilt = weapon?.ready ? weapon.point('grip', trailHilt) : P.J.haR;
    const tip = weapon?.ready ? weapon.point('tip', trailTip) : P.J.tip;
    push.call(smear, hilt, tip, P, P.time);
    if (d.blunt && at.swung && at.t >= (at.nextEmber || 0)) {
      at.nextEmber = at.t + 0.023;
      const prev = smear.hist.at(-2);
      if (!prev) return;
      const dx = tip.x - prev.tx, dy = tip.y - prev.ty, dz = tip.z - prev.tz, speed = Math.hypot(dx, dy, dz);
      if (speed > 0.06) FX.burst(tip.x, tip.y, tip.z, d.finisher ? 5 : 3,
        { dir: [dx / speed, dy / speed + 0.15, dz / speed], spread: 0.4, speed: [3, 10],
          colors: ['#ffaf62', '#fff1d7', '#ffffff'], width: [0.012, 0.026], life: [0.07, 0.24], grav: 10 });
    }
  };
  // the story's leftovers cut under the slice: the enemy step (jump beside one in the air), the drag slam (C in a juggle), the dodge's
  // riposte draw-cut (a read dodge now opens the finisher of the hero's own string)
  Player.enemyStepTarget = function () { return null; };
  Player.startDragSlam = function () { this.juggleT = 0; };
  Player.startRiposte = function (t) { this.dodgeRewardT = 0; this.faceTo(t.x, t.z); this.startAttack(this.hero === 'vee' ? (this.onGround ? 'vC4' : 'vA1') : 'bkC3', null); };
  // a heavy blow taken unanswered: knocked down (sliceDown), and up again
  { const th = Player.takeHit; Player.takeHit = function (s) { const r = th.apply(this, arguments);
    if (this.state === 'hurt' && s && s.weight === 'heavy' && this.hp > 0) { this.state = 'sliceDown'; this.stateT = 0; this.iframes = Math.max(this.iframes || 0, 1.3); this.attack = null; const dx = this.x - (s.fx ?? this.x), dz = this.z - (s.fz ?? this.z), L = Math.hypot(dx, dz) || 1; this.vx = dx / L * 5; this.vz = dz / L * 5; S.note('down'); }
    return r; }; }
  // a dash on the floor in a fight keeps the eyes on the one you're fighting: a sidestep, a step back, a burst in (dashL/R/B/F, clubPick)
  { const sd = Player.startDash; Player.startDash = function (mv) { const y0 = this.yaw, r = sd.apply(this, arguments), t = this.hardLock || this.target;
    if (this.state === 'dash' && this.onGround && t && t.alive && Math.hypot(t.x - this.x, t.z - this.z) < 7) this.yaw = Math.atan2(t.x - this.x, t.z - this.z); else if (this.state !== 'dash') this.yaw = y0;
    return r; }; }
  // a parry pressed in the draw lets the draw go (as the story's iai: the guard comes first)
  // any Player.init (station jump, retry, respawn, restart) resets Player.time to 0: drop every clip stamp taken on the old clock
  { const pi = Player.init; Player.init = function () { const r = pi.apply(this, arguments); this.cpParry = null; this.cpAct = null; this.cpAirAt = null; this.cpState = null; this.cpAt = 0; return r; }; }
  { const tp = Player.tryParry; Player.tryParry = function () { if (this.state === 'sliceCharge') { this.state = 'free'; this.attack = null; } return tp.apply(this, arguments); }; }
  // a parry: which side, how high, for the clip (clubPick: the deflect to that side; a flurry alternates)
  { const op = Player.onParry; Player.onParry = function (s, heavy, cls) { const r = op.apply(this, arguments);
    this.cpParry = { at: this.time, id: ++S.seq, side: this.parrySide, high: !!s && (s.y - (this.y + 1.25) > 0.3 || heavy) };
    contactLight(this.x, this.y + 1.15, this.z, heavy ? 2.8 : 1.45, '#f1f7ff');
    return r; }; }

  // the slice's own inputs, before the body's frame: the Counter, the blast, the hook's reel; after it, Clyde's sprint gathering
  const pre = (P, dt) => {
    if (P.clubNeedUp && !Input.held('attack')) P.clubNeedUp = false; if (P.onGround) P.airSlashes = 0;
    if (Input.take('release', 0.12)) Kit.counter(P);
    if (P.hero === 'clyde' && Input.take('blast', 0.12)) Kit.blast(P); else Input.take('blast', 0);
    Kit.hookTick(P, dt);
  };
  { const up = Player.update; Player.update = function (dt) {
    const go = Game.state === 'play' && this.state !== 'dead' && this.state !== 'release';
    if (go) { try { pre(this, dt); } catch (e) { S.err(e); } }
    const r = up.call(this, dt);
    if (go) { try { Kit.momentum(this, dt); } catch (e) { S.err(e); } }
    return r; }; }

  // ── the partner's mind: near the fight, at its own target, parrying most of what comes, in this page's loop ──
  Mate.pickTarget = function () {
    let best = null, bs = Infinity;
    for (const e of live()) { const d = Math.hypot(e.x - this.x, e.z - this.z), dp = Math.hypot(e.x - Player.x, e.z - Player.z); const s = d + (e.slT === Mate ? -2 : 0) + Math.max(0, dp - 9) * 0.6; if (s < bs) { bs = s; best = e; } }
    return best;
  };
  Mate.update = function (dt) {
    if (!this.on) return;
    this.time += dt; this.stateT += dt; this.cd -= dt; this.hurtT = Math.max(0, this.hurtT - dt); this.iframes = Math.max(0, this.iframes - dt);
    const H = this.hold;
    if (H) { H.t = (H.t || 0) + dt; this.hurtT = 0; this.act = null; }
    if (H && H.kind === 'hang') { // Vee held through: up into the air over where she was, poised, the blade overhead, the seams bright; dropped by V or the Counter
      const gy = World.groundAt(this.x, this.z, this.y + 1), want = Math.max(gy + 3.4, H.y0 || this.y); this.y += (want - this.y) * (1 - Math.exp(-5 * dt)); this.vx = this.vz = this.vy = 0; this.onGround = false;
      const d = Kit.dropTarget(this, Player); this.yaw += wrapAngle(Math.atan2(d[0] - this.x, d[1] - this.z) - this.yaw) * Math.min(1, 4 * dt);
      if (H.t > 12) S.unleash(false, 'time');
      return;
    }
    if (H && H.kind === 'brace') { // Clyde held through: down on his feet, side-on behind the slab, braced; he goes on V or the Counter
      this.vx = approach(this.vx, 0, 30 * dt); this.vz = approach(this.vz, 0, 30 * dt); this.physics(dt);
      const d = Kit.dropTarget(this, Player); this.yaw += wrapAngle(Math.atan2(d[0] - this.x, d[1] - this.z) - this.yaw) * Math.min(1, 5 * dt);
      if (H.t > 12) S.unleash(false, 'time');
      return;
    }
    if (H && H.kind === 'drop') { if (Kit.dropStep(this, dt)) { this.hold = null; this.clipNow(this.hero === 'vee' ? 'diveLand' : 'meteorLand', this.hero === 'vee' ? 0.6 : 0.9); this.cd = 0.5; } return; }
    if (H && H.kind === 'ram') { const R = H.R; Kit.ramStep(this, R, dt, null); this.physics(dt); Kit.ramSkids(this, R); if (R.t > R.dur || (R.t > 0.25 && Math.hypot(this.vx, this.vz) < 2.5)) { Kit.ramEnd(this, R); this.hold = { kind: 'brace', t: 0 }; this.clipNow('ramOut', 0.62); } return; }
    if (H && H.kind === 'meteor') { this.vy = Math.max(-40, this.vy - 60 * dt); this.physics(dt); if (this.onGround) { Kit.crater(this, H.k || 1, !!H.nuke); this.hold = { kind: 'brace', t: 0 }; this.clipNow('meteorLand', 0.9); } return; }
    // its own fight
    if ((this.tgtT -= dt) <= 0 || !this.tgt || !this.tgt.alive) { this.tgtT = 0.35; this.tgt = this.pickTarget(); }
    const e = this.tgt, vee = this.hero === 'vee', reach = vee ? 2.1 : 2.4, busy = this.act && this.time - this.act.at < this.act.T;
    let mx = 0, mz = 0, speed = 0;
    if (this.hurtT > 0) { if (!this.cp || this.cp.n !== 'stagger') this.clipNow('stagger', 0.7); }
    else if (e) {
      const dx = e.x - this.x, dz = e.z - this.z, d = Math.hypot(dx, dz);
      if (!busy) this.yaw += wrapAngle(Math.atan2(dx, dz) - this.yaw) * Math.min(1, 10 * dt);
      if (d > reach && !busy) { mx = dx / d; mz = dz / d; speed = d > 6 ? (vee ? 7.2 : 6.2) : vee ? 5 : 4.4; }
      else if (!busy && this.cd <= 0 && e.state !== 'spawn') this.swing(e);
    } else { // no one to fight: back beside the player
      const dx = Player.x - this.x, dz = Player.z - this.z, d = Math.hypot(dx, dz);
      if (d > 3.2) { mx = dx / d; mz = dz / d; speed = d > 8 ? 7 : 4; this.yaw += wrapAngle(Math.atan2(dx, dz) - this.yaw) * Math.min(1, 6 * dt); }
    }
    if (busy) this.actTick(dt);
    // apart from the player and the others
    for (const o of [Player, ...Enemies.list]) { if (o === this || (o !== Player && !o.alive)) continue; const dx = this.x - o.x, dz = this.z - o.z, d = Math.hypot(dx, dz), m = o === Player ? 1.4 : 0.9; if (d < m && d > 1e-3) { mx += dx / d * (m - d) * 2; mz += dz / d * (m - d) * 2; speed = Math.max(speed, 3); } }
    const L = Math.hypot(mx, mz); if (L > 1e-3) { this.vx = approach(this.vx, mx / L * speed, 30 * dt); this.vz = approach(this.vz, mz / L * speed, 30 * dt); } else { this.vx = approach(this.vx, 0, 30 * dt); this.vz = approach(this.vz, 0, 30 * dt); }
    this.physics(dt);
  };
  Mate.physics = function (dt) {
    this.vy = Math.max(-40, this.vy - 30 * dt);
    const b = { x: this.x, y: this.y, z: this.z, vx: this.vx, vy: this.vy, vz: this.vz, r: this.r, h: this.h, step: this.onGround && this.vy <= 0.5 };
    World.moveBody(b, dt); this.x = b.x; this.y = b.y; this.z = b.z; this.vx = b.vx; this.vy = b.vy; this.vz = b.vz; const g = World.groundAt(this.x, this.z, this.y + 0.6); this.onGround = this.y <= g + 0.03; if (this.onGround) { this.y = Math.max(this.y, g); this.vy = Math.max(0, this.vy); }
    if (Math.hypot(this.x, this.z) > 15) { const s = 15 / Math.hypot(this.x, this.z); this.x *= s; this.z *= s; }
  };
  // a blow of its own: Vee's string of three, Clyde's cleave (now and then a blast into two or more)
  Mate.swing = function () {
    const vee = this.hero === 'vee', n = this.string = (this.string % 3) + 1, ahead = live().filter((q) => Math.hypot(q.x - this.x, q.z - this.z) < 5.5).length;
    if (!vee && ahead >= 2 && Math.random() < 0.35) { this.act = { kind: 'blast', at: this.time, T: 0.6, hitAt: Kit.FIRE_T }; this.clipNow('blast', 0.85); this.cd = 1.5; return; }
    this.act = { kind: 'cut', n, at: this.time, T: vee ? [0.42, 0.42, 0.6][n - 1] : [0.62, 0.68, 0.85][n - 1], hitAt: vee ? 0.17 : 0.28 };
    this.clipNow(vee ? ['attack1', 'attack2', 'attack4'][n - 1] : 'attack' + n, vee ? [0.62, 0.62, 0.8][n - 1] : [0.78, 0.88, 0.92][n - 1], vee ? [0.06, 0.05, 0.11][n - 1] : [0.05, 0.11, 0.1][n - 1]); this.cd = n === 3 ? (vee ? 0.75 : 0.95) : vee ? 0.08 : 0.15;
    if (vee) cue('cutterSlash', { pan: panAt(this.x, this.z), power: n === 3 ? 2 : 1 }, 'swing'); else cue('bulkheadCleave', { pan: panAt(this.x, this.z), power: n }, 'swing');
  };
  Mate.actTick = function () {
    const a = this.act; if (!a || a.hit || this.time - a.at < a.hitAt) return; a.hit = true;
    const vee = this.hero === 'vee', [fx, fz] = fwdOf(this.yaw);
    if (a.kind === 'blast') { Kit.blastHit(this, 0.8); return; }
    if (a.kind !== 'cut') return;
    let n = 0;
    for (const e of live()) { const dx = e.x - this.x, dz = e.z - this.z, d = Math.hypot(dx, dz); if (d - e.r > (vee ? 2.7 : 3) || Math.abs(e.y - this.y) > 2) continue; if (d > 0.6 && (dx * fx + dz * fz) / d < Math.cos(d2r(vee ? 70 : 85))) continue;
      const fin = a.n === 3; e.takeHit({ dmg: (vee ? 9 : 13) * (fin ? 1.5 : 1), dir: [dx, dz], power: fin ? 2 : 1.2, kind: vee ? 'slash' : 'impact', throw: !vee && fin ? [fx * 10, 3.5, fz * 10] : undefined, partner: true, breakGuard: !vee }); n++;
      const c = e.center; FX.burst(c[0], c[1], c[2], 10, { dir: [fx, 0.2, fz], speed: [4, 10], colors: ['#fff', '#ffd29a'], life: [0.08, 0.22] }); }
    if (vee) { const y = this.y + 1.1; FX.slashLine(this.x + fz * 1.2, y + (a.n === 2 ? -0.3 : 0.3), this.z - fx * 1.2, this.x + fx * 2.4 - fz * 1.2, y, this.z + fz * 2.4 + fx * 1.2, { color: '#fff', width: 0.06, life: 0.2 }); }
    if (n) { Time.freeze(0.03); Cam.addTrauma(0.12); say(vee ? 'wheelHit' : 'bootHit', { pan: panAt(this.x, this.z) }); }
  };
  // a blow aimed at the partner (enemies.js strikeTo, below): parried most of the time, the shared Weight fed at half
  Mate.struck = function (e, s) {
    if (!this.on) return Combat.strike(s);
    const H = this.hold, mid = this.act && this.act.kind === 'cut' && this.time - this.act.at < this.act.T && this.time - this.act.at > this.act.hitAt * 0.5;
    if (H && (H.kind === 'hang' || H.kind === 'drop' || H.kind === 'meteor' || H.kind === 'ram')) { if (s.onDodge) s.onDodge(); return 'dodge'; }
    const p = H ? 1 : this.hurtT > 0 ? 0.5 : mid ? 0.65 : 0.9;
    if (Math.random() < p) {
      const heavy = s.weight === 'heavy'; this.mParry = (this.mParry || 0) + 1; this.clipNow(heavy && s.y > this.y + 1.5 ? 'parryHigh' : this.mParry % 2 ? 'parryL' : 'parryR', 0.42); this.act = { kind: 'parry', at: this.time, T: 0.32, hitAt: 99 }; this.yaw = Math.atan2(s.fx - this.x, s.fz - this.z);
      if (s.onParry) s.onParry({ manual: false, auto: true, heavy }); FX.clash((s.x + this.x) / 2, s.y, (s.z + this.z) / 2, heavy ? 1.2 : 0.9);
      try { Sound.enemyBlock({ pan: panAt(this.x, this.z) }); } catch (er) { /* fine */ }
      Combat.gain(0, Math.max(0.5, weightOf(s) * 0.75)); S.stats.mateParries++; return 'parry';
    }
    this.hp = Math.max(1, this.hp - s.dmg * 0.6 * Tune.get('enemyDmg')); this.hurtT = 0.32; this.act = null; this.cd = 0.5;
    const dx = this.x - s.fx, dz = this.z - s.fz, L = Math.hypot(dx, dz) || 1; this.vx = dx / L * 4; this.vz = dz / L * 4;
    FX.burst(this.x, this.y + 1.1, this.z, 10, { dir: [dx / L, 0.3, dz / L], spread: 1.0, speed: [3, 8], colors: ['#ffffff', '#ffd29a'], width: [0.014, 0.03], life: [0.1, 0.24] }); if (s.onHit) s.onHit(false);
    return 'hit';
  };
  // Under ?slice=club, sealed pressure-suit shades emit sharp metallic/electric sparks & blue overload singes instead of cartoon red ink/blood
  if (typeof FX !== 'undefined' && typeof FX.ink === 'function') {
    FX.ink = function (x, y, z, n = 8, o = {}) {
      const col = o.color === COL.cyan || o.color === '#58bfff' ? ['#58bfff', '#b5e3ff', '#ffffff'] : ['#ffffff', '#ffd29a', '#ffae66'];
      FX.burst(x, y, z, Math.max(4, Math.min(14, n)), { dir: o.dir || [0, 0.5, 0], spread: o.spread ?? 1.1, speed: o.speed || [2.5, 7], colors: col, width: [0.012, 0.026], life: [0.08, 0.22], grav: 11 });
    };
  }
  if (typeof Impact !== 'undefined' && typeof Impact.blood === 'function') {
    Impact.blood = function (at, dir) {
      if (!at) return;
      const d = dir && Math.hypot(dir[0], dir[2]) > 0.05 ? [dir[0], dir[2]] : [1, 0];
      Impact.hit(13, 'arc', [at[0], at[1], at[2]], d, { L: 0.45, W: 0.025, ang: 1.0, dust: false, temper: 'blue' });
    };
  }
  Mate.render = function () {
    if (!this.on || !this.fig) { for (const k in this.figs) this.figs[k].setVisible(false); return; }
    const t0 = performance.now();
    for (const k in this.figs) if (k !== this.hero) this.figs[k].setVisible(false);
    this.fig.setVisible(true); solveRig(this, this.J); this.fig.update(this.J, this); this.fig.setRim('#ffffff', 1);
    const f = this.fig; if (f.guns) for (const k in f.guns) f.guns[k].visible = false; if (f.weaponParts) for (const w of f.weaponParts) w.g.visible = false;
    this.ms += (performance.now() - t0 - this.ms) * 0.05;
  };

  // ── the Taken: whoever they're going for (the nearer hero, the partner taking up to three), their blows, how they go down ──
  const EP = Enemy.prototype, pGet = Object.getOwnPropertyDescriptor(EP, 'P').get;
  { const guardUp = EP.guardUp; EP.guardUp = function () { return !this.taken && guardUp.call(this); }; }
  { const land = EP.land; EP.land = function () {
    const r = land.call(this);
    if (this.taken && this.state === 'downed') {
      const speed = Math.hypot(this.vx, this.vz), dir = speed > .2 ? [this.vx / speed, this.vz / speed] : fwdOf(this.yaw);
      const at = [this.x + dir[0] * .25, this.y + .08, this.z + dir[1] * .25];
      Impact.hit(5, 'line', at, dir, { L: .4 + Math.min(.8, speed * .06), W: .14, cold: true, dust: false });
      Impact.hit(13, 'arc', [this.x, at[1], this.z], dir, { L: .52, W: .028, ang: 1.15, dust: false, temper: 'blue' });
      contactLight(this.x, this.y + .2, this.z, 1.15, '#59a9ff');
    }
    return r;
  }; }
  Object.defineProperty(EP, 'P', { configurable: true, get() { return this.slT === Mate && Mate.on ? Mate : pGet.call(this); } });
  { const st = EP.strikeTo; EP.strikeTo = function (s) { if (this.slT === Mate && Mate.on) return Mate.struck(this, s); return st.call(this, s); }; }
  { const pa = EP.pickAttack; EP.pickAttack = function (d) {
    if (this.boss || this.worker) return pa.call(this, d);
    const r = Math.random(), def = d > 2.6 ? (r < 0.6 ? TAKEN.rush : TAKEN.pipe) : r < 0.42 ? TAKEN.pipe : r < 0.75 ? TAKEN.swing : TAKEN.rush;
    this.startMelee(def); if (def === TAKEN.rush && this.atk && this.atk.def === def) cue('takenSurge', { pan: this.pan }); }; }
  { const ea = EP.endAttack; EP.endAttack = function () { const r = ea.call(this); this.cooldown *= 0.55; return r; }; } // (aggressive: half the breath between blows)
  { const ra = EP.runAttack; EP.runAttack = function (dt) { // the tell: the implant's blue up the pipe before a swing, the veins crackling through an overdrive
    const at = this.atk, def = at && at.def;
    if (def && def.taken && at.t < def.hits[0].t) { const h = this.J && (def.taken === 'pipe' ? this.J.tip : this.J.haR); if (h && Math.random() < dt * (def.taken === 'rush' ? 50 : 26)) FX.spark(h.x + crand(-0.15, 0.15), h.y + crand(-0.1, 0.2), h.z + crand(-0.15, 0.15), crand(-1.5, 1.5), crand(0, 2.5), crand(-1.5, 1.5), { color: '#5ab8ff', life: 0.2, grav: 0, width: 0.025 });
      if (def.taken === 'rush' && Math.random() < dt * 30) { const c = this.center; FX.spark(c[0] + crand(-0.3, 0.3), c[1] + crand(-0.6, 0.6), c[2] + crand(-0.3, 0.3), crand(-2, 2), crand(-2, 2), crand(-2, 2), { color: '#8fd0ff', life: 0.12, grav: 0, width: 0.02 }); } }
    return ra.call(this, dt); }; }
  { const op = EP.onParried; EP.onParried = function (info, h) { const r = op.call(this, info, h); // a heavy blow parried, or the posture gone: down hard
    if (this.alive && ((this.state === 'stagger' && info.heavy) || this.state === 'broken') && !this.inBody()) { const dx = this.x - Player.x, dz = this.z - Player.z, L = Math.hypot(dx, dz) || 1; this.addThrow([dx / L * 6.5, 4, dz / L * 6.5]); this.downCueAt = Time.real; cue('takenDown', { pan: this.pan }); }
    if (!info.auto || this.slT !== Mate) S.stats.parries++; return r; }; }
  // a finish: a little health back, to whoever finished them, and the amber run up into them
  { const k0 = Game.onEnemyKilled; Game.onEnemyKilled = function (e) { const r = k0.apply(this, arguments); S.stats.kills++;
    if (e && !(Time.real - (e.downCueAt || -9) < 0.5)) { e.downCueAt = Time.real; cue('takenDown', { pan: e.pan || 0 }); } // (the body going down: Track 4's fall, once)
    if (e) { const to = e.lastHitBy === 'partner' && Mate.on ? Mate : Player; if (to === Player) Player.gainHp(8); else to.hp = Math.min(to.maxHp, to.hp + 8);
      const c = e.center; for (let i = 0; i < 10; i++) FX.spark(c[0], c[1], c[2], (to.x - c[0]) * 3 + crand(-2, 2), 3 + crand(0, 3), (to.z - c[2]) * 3 + crand(-2, 2), { color: '#ffb35a', life: 0.35, grav: 6, width: 0.03 });
      FX.glow(to.x, to.y + 1.1, to.z, 0.8, '#ffb35a', 0.25); }
    return r; }; }

  // ── V: the other hero; and Hold-Through (wave 3, made plain for a player's hands) ──
  // In the air, or with attack held (a cut charging, the draw, the ram, the dive), V leaves the hero you were HOLDING: Vee rises and hangs
  // poised over the fight, Clyde plants himself braced behind the slab (a ram runs on first, a meteor lands first). A white ring and tether
  // mark them, a chime says it took. While they hold, V (or the Counter) is the word: they come down on whatever is round you, Vee's dive
  // or Clyde's leap and slam, the Counter's with the seams' whole Weight in it. hudState() says which of these it is, every frame.
  const SWAP_FROM = new Set(['free', 'attack', 'dash', 'slide', 'dive', 'sliceRam', 'sliceBlast', 'sliceMeteor', 'sliceDrop', 'sliceCharge', 'iaiCharge', 'hurt', 'stumble', 'deflected', 'wallrun', 'launch', 'mantle', 'heroLand', 'strain', 'climb', 'grapple']);
  const primed = (P) => P.state !== 'dead' && P.state !== 'sliceDown' && (!P.onGround || ['sliceCharge', 'sliceRam', 'sliceMeteor', 'sliceDrop', 'iaiCharge'].includes(P.state) || (Input.held('attack') && !P.clubNeedUp));
  const chime = (k = 1) => { try { Sound.lockOn(true); } catch (e) { /* fine */ } say('transform', { k }); };
  S.unleash = function (nuke = false, why = 'V') {
    const H = Mate.hold; if (!holding()) return false;
    let k = 1.4;
    if (nuke && W() >= 3) { k = 1 + W() / 12; Combat.debt = 0; S.stats.counters++; try { if (Sound._clubDuck) { Sound._clubDuck('counter', k * k); S.cues.counterDuck = (S.cues.counterDuck || 0) + 1; } } catch (e) { /* fine */ } } else nuke = false;
    if (H.kind === 'ram') Kit.ramEnd(Mate, H.R);
    Mate.hold = { kind: 'drop', t: 0, id: ++S.seq, from: H.kind };
    Kit.dropStart(Mate, nuke, k, Player);
    S.stats.unleashes = (S.stats.unleashes || 0) + 1; S.note('unleash', { hero: Mate.hero, nuke, why, from: H.kind });
    chime(1); FX.slashLine(Mate.x, Mate.y + 1.2, Mate.z, Player.x, Player.y + 1.2, Player.z, { color: '#ffffff', width: 0.05, life: 0.25 });
    FX.ring(Mate.x, Mate.y + 1, Mate.z, 0.3, 2.2, { color: '#ffffff', life: 0.3, thick: 0.07 }); Cam.addTrauma(0.15);
    return true;
  };
  S.swap = function () {
    const P = Player; if (!Mate.on || Game.state !== 'play') return false;
    if (holding()) return S.unleash(false, 'V'); // (V again: the word)
    if (Mate.hold || !SWAP_FROM.has(P.state)) return false; // (mid-dive or mid-leap: let it land)
    const was = { h: P.hero, x: P.x, y: P.y, z: P.z, yaw: P.yaw, vx: P.vx, vy: P.vy, vz: P.vz, og: P.onGround, hp: P.hp }, mate = { h: Mate.hero, x: Mate.x, y: Mate.y, z: Mate.z, yaw: Mate.yaw, vx: Mate.vx, vy: Mate.vy, vz: Mate.vz, og: Mate.onGround, hp: Mate.hp };
    // Hold-Through: what the hero you leave was holding, they hold
    let hold = null;
    if (primed(P)) {
      if (P.hero === 'vee') hold = { kind: 'hang', t: 0, y0: P.onGround ? P.y + 3.4 : Math.max(P.y + 0.6, World.groundAt(P.x, P.z, P.y + 1) + 3) };
      else if (P.state === 'sliceRam' && P.ram) hold = { kind: 'ram', t: 0, R: { ...P.ram, dur: Math.max(P.ram.t + 0.7, P.ram.dur) } };
      else if (P.state === 'sliceMeteor') hold = { kind: 'meteor', t: 0, k: P.meteorK || 1, nuke: !!P.meteorNuke };
      else hold = { kind: 'brace', t: 0 };
    }
    P.ram = null; P.drop = null; P.sliceHook = null; P.meteorNuke = false; P.mass = 0; P.cpAct = null;
    // the player into the partner's hero, where it stands (Bot.take: the body's state let go, the hero put on, its health)
    Bot.take(P, mate, true); P.anim.setProc(procIdle, 0.1); P.iframes = Math.max(P.iframes, 0.2);
    Input.unlatch(); Input.take('attack', 1); P.attackDownAt = -1; P.clubNeedUp = Input.held('attack'); // (the press that started the hold was the old hero's: the new one waits for it to be let go)
    // the partner into what the player was
    Mate.useFig(was.h); Mate.x = was.x; Mate.y = was.y; Mate.z = was.z; Mate.yaw = was.yaw; Mate.vx = was.vx; Mate.vy = was.vy; Mate.vz = was.vz; Mate.onGround = was.og; Mate.hp = Math.max(1, was.hp); Mate.hold = hold; Mate.act = null; Mate.cd = 0.4; Mate.hurtT = 0; Mate.cp = null; Mate.drop = null;
    if (hold && hold.kind === 'ram') for (const e of hold.R.herd) if (e.alive) e.state = 'hitstun';
    S.stats.swaps++; if (hold) S.stats.holds++; S.note('swap', { to: P.hero, hold: hold && hold.kind });
    // the seams flare on both; the camera carried, never turned (rule 5: its yaw kept, its follow takes it to the new place)
    FX.slashLine(was.x, was.y + 1.2, was.z, mate.x, mate.y + 1.2, mate.z, { color: '#ffffff', width: 0.03, life: 0.22 });
    FX.ring(P.x, P.y + 1, P.z, 0.2, 1.2, { color: '#ffffff', life: 0.25 }); FX.ring(Mate.x, Mate.y + 1, Mate.z, 0.2, hold ? 2 : 1.2, { color: '#ffffff', life: hold ? 0.4 : 0.25, thick: hold ? 0.08 : 0.04 }); say('transform', { k: 0 });
    if (hold) chime(0.5);
    return true;
  };
  // the hold, seen: a white ring breathing round them, a thin tether to you, sparks off them (every frame they wait)
  S.holdFx = function (dt) {
    if (!holding()) return; const M = Mate, H = M.hold; H.fxT = (H.fxT || 0) - dt;
    FX.slashLine(M.x, M.y + 1.2, M.z, Player.x, Player.y + 1.2, Player.z, { color: '#ffffff', width: 0.012, life: 0.045 });
    if (H.fxT <= 0) { H.fxT = 0.45; FX.ring(M.x, M.y + (H.kind === 'hang' ? 1 : 0.05), M.z, 0.4, 1.6, { color: '#ffffff', life: 0.45, thick: 0.05, ground: H.kind !== 'hang' }); FX.glow(M.x, M.y + 1.1, M.z, 0.9, '#ffffff', 0.3); }
    if (Math.random() < dt * 22) FX.spark(M.x + crand(-0.4, 0.4), M.y + crand(0.4, 1.6), M.z + crand(-0.4, 0.4), 0, crand(-1, 1), 0, { color: '#ffffff', life: 0.25, grav: 0 });
  };
  // what a HUD shows (Account #1's, js/hud.js): the hero, the partner, the Weight, and the hold: none, primed (V now would leave them
  // holding) or holding (V or the Counter lets them go), with the words for it
  S.hudState = function () {
    const P = Player, w = W(), hold = holding(), pr = !hold && !Mate.hold && Mate.on && primed(P) && SWAP_FROM.has(P.state), L = (a) => (typeof Input.label === 'function' ? Input.label(a) : a);
    const nm = (h) => (h === 'vee' ? 'VEE' : 'CLYDE');
    return { hp: Math.round(P.hp), maxHp: P.maxHp, weight: +w.toFixed(2), weightTier: w < 3 ? 0 : w < 10 ? 1 : w < 20 ? 2 : 3, hero: P.hero, partnerHero: Mate.hero, partnerHp: Math.round(Mate.hp), partnerMaxHp: Mate.maxHp,
      holdState: hold ? 'holding' : pr ? 'primed' : 'none',
      // (the same, in the words js/hud.js reads: what V does now, the partner and its hold)
      holdThrough: { active: hold, ready: pr, kind: hold ? Mate.hold.kind : pr ? (P.hero === 'vee' ? 'hang' : P.state === 'sliceRam' ? 'ram' : P.state === 'sliceMeteor' ? 'meteor' : 'brace') : null },
      partner: { on: Mate.on, hero: Mate.hero, hp: Math.round(Mate.hp), maxHp: Mate.maxHp, hold: Mate.hold ? Mate.hold.kind : null }, canSwitch: Mate.on && Game.state === 'play' && (hold || (!Mate.hold && SWAP_FROM.has(P.state))),
      holdLabel: hold ? L('swap') + ' / ' + L('release') + ' · ' + nm(Mate.hero) + (Mate.hero === 'vee' ? ' DIVES' : ' SLAMS') + ' ON THEM' : pr ? L('swap') + ' · LEAVE ' + nm(P.hero) + (P.hero === 'vee' ? ' POISED' : ' BRACED') : '' };
  };
  // ── clubPick (wave 3): every state either hero can be in, its own baked 60-bone clip (models/clips/club.<hero>.json), never a guess
  // from the old animator's clip names and never the 15-point puppet. The player's: its state, its cut (on the cut's own clock, so the
  // blade passes through the front on the hit's frame), its parry (the side and height of the blow; a flurry alternates), the air (the
  // take-off, going up, coming down), a landing, a move's settle carried past its state (act, above). The partner's: its hold, the clip
  // its fight asked for (clipNow), else its legs ──
  const loco = (ent, isP) => {
    const sp = Math.hypot(ent.vx || 0, ent.vz || 0), f = (v) => clamp(sp / v, 0.6, 1.5);
    if (sp < 0.35) return 'idle';
    if (sp < 2.6) return { n: 'walk', speed: f(1.7) };
    if ((isP && ent.sprint) || sp > 5.4) return { n: 'sprint', speed: f(ent.hero === 'clyde' ? 6.2 : 6.5) };
    return { n: 'run', speed: f(3.6) };
  };
  // every clip clock below guards against the body's clock going backward (Player.init on a station jump / retry resets time to 0)
  const air = (ent, id) => { const dtA = ent.time - (ent.cpAirAt ?? -9); return dtA >= 0 && dtA < 0.32 && ent.vy > 0 ? { n: 'jump', id: 'j' + id } : ent.vy > 1.2 ? 'rise' : 'fall'; };
  // the air and the landing, for either body: when it left the floor, how fast it came down, a landing's clip when it meets it again
  const track = (ent) => {
    if (ent.cpAirAt != null && ent.time < ent.cpAirAt) ent.cpAirAt = null;
    if (!ent.onGround) { if (ent.cpAirAt == null) { ent.cpAirAt = ent.time; ent.cpAirId = ++S.seq; ent.cpMinVy = 0; } ent.cpMinVy = Math.min(ent.cpMinVy, ent.vy || 0); return; }
    if (ent.cpAirAt == null) return;
    const up = ent.time - ent.cpAirAt, fresh = (ent.cpAct && ent.cpAct.at >= ent.cpAirAt) || (ent.cp && ent.cp.at >= ent.cpAirAt); ent.cpAirAt = null;
    if (up > 0.28 && !fresh && !['sliceDrop', 'sliceMeteor', 'sliceDown', 'heroLand', 'attack', 'sliceBlast'].includes(ent.state)) { const heavy = ent.cpMinVy < -15; if (ent === Mate) { if (!ent.hold) ent.clipNow(heavy ? 'landHeavy' : 'land', heavy ? 0.8 : 0.45); } else act(ent, heavy ? 'landHeavy' : 'land', heavy ? 0.8 : 0.45, ['free'], heavy ? 0.3 : 0.12); }
  };
  const actNow = (ent, moving) => { const a = ent.cpAct; if (!a) return null; const t = ent.time - a.at;
    if (t < 0 || t >= a.T || !a.states.includes(ent.state) || (ent.state === 'free' && moving && t > a.min)) { if (t < 0 || t >= a.T || !a.states.includes(ent.state)) ent.cpAct = null; return null; }
    return { n: a.n, id: a.id, t }; };
  const STATE_CLIP = { wallrun: 'sprint', climb: 'jump', mantle: 'jump', launch: 'rise', grapple: 'rise', heroLand: 'landHeavy', stumble: 'land', iaiCharge: 'charge', iai: 'chargeCut', dive: 'fall' };
  function playerPick(P) {
    const st = P.state, t = P.time;
    if (st !== P.cpState) { P.cpState = st; P.cpAt = t; P.cpId = ++S.seq;
      if (st === 'dash') { const dd = P.dashDir || [P.vx, P.vz], a = wrapAngle(Math.atan2(dd[0], dd[1]) - P.yaw), sp = P.dashDir ? 1 : Math.hypot(P.vx, P.vz); P.cpDash = P.backstep || sp < 1 || Math.abs(a) > 2.35 ? 'dashB' : Math.abs(a) < 0.8 ? 'dashF' : a > 0 ? 'dashL' : 'dashR'; }
      if (st === 'hurt' || st === 'deflected') act(P, 'stagger', 0.85, ['hurt', 'deflected', 'free'], 0.3); }
    if (P.cpAt == null || t < P.cpAt) P.cpAt = t;
    track(P);
    const since = t - P.cpAt, moving = Math.hypot(...Input.stick()) > 0.3;
    if (st === 'dead') return { n: 'knockdown', id: 'dead' + P.cpId, t: Math.min(0.8, since) };
    if (st === 'sliceDown') return { n: 'knockdown', id: P.cpId, t: since };
    // a parry answered: the deflect to that side (overhead for a high or heavy one), alternating through a flurry; a heavy one's strain
    const pa = P.cpParry; if (pa) { const pt = t - pa.at; if (pt < 0 || pt >= 0.42) P.cpParry = null; else if (!['attack', 'dash', 'sliceDrop', 'sliceCounter'].includes(st)) return { n: pa.high ? 'parryHigh' : pa.side ? 'parryL' : 'parryR', id: pa.id, t: pt }; }
    if (st === 'strain') return { n: pa && pa.high ? 'parryHigh' : 'parryHeavy', id: P.cpId, alt: 'parryHigh' };
    if (st === 'attack' && P.attack) {
      const at = P.attack;
      if (!at.cpId) at.cpId = ++S.seq;
      // The moving openers share attack1. Align contact and keep each opener's recovery.
      let t = at.t;
      if (OPENERS.includes(at.key)) {
        const contact = at.def.active[0], base = ATTACKS.vC1;
        t = t <= contact ? t * base.active[0] / contact
          : lerp(base.active[0], base.dur, clamp01((t - contact) / (at.def.dur - contact)));
      }
      return { n: KEY_CLIP[at.key] || (P.onGround ? 'attack1' : 'airSlash1'), id: at.cpId, t, fade: .035 };
    }
    if (st === 'sliceCharge') return 'charge';
    if (st === 'sliceDrop') { const D = P.drop; return { n: 'air', id: 'drop' + P.cpDropId, t: D ? 0.2 + 0.37 * (D.u || 0) : 0.57 }; }
    if (st === 'sliceRam' && P.ram) return P.ram.t < 0.3 ? { n: 'ramIn', id: 'ram' + P.cpId, t: P.ram.t } : { n: 'ram', speed: clamp(Math.hypot(P.vx, P.vz) / 9.5, 0.8, 1.5) };
    if (st === 'sliceMeteor') return { n: 'meteor', id: P.cpId };
    if (st === 'dash') return { n: P.cpDash || 'dashF', id: P.cpId };
    if (st === 'slide') return { n: 'slide', id: P.cpId };
    if (P.sliceHook) { const H = P.sliceHook; return H.bit ? { n: 'hookReel', id: 'hr' + P.cpId, t: H.t - (H.t0 || 0) } : { n: 'hookFire', id: 'hf' + P.cpId }; }
    const a = actNow(P, moving); if (a) return a;
    if (STATE_CLIP[st]) return { n: STATE_CLIP[st], id: P.cpId };
    if (st === 'free' || st === 'hurt' || st === 'deflected') {
      if (!P.onGround) return air(P, P.cpAirId);
      if (P.guarding || (P.parryWin > 0 && !P.caught)) return 'guard';
      return loco(P, true);
    }
    return P.onGround ? loco(P, true) : air(P, P.cpAirId); // (a state of the body's this table doesn't name: legs, never the puppet)
  }
  function matePick(M) {
    track(M);
    const H = M.hold;
    if (H) {
      if (H.kind === 'hang') return 'hang';
      if (H.kind === 'brace') return M.onGround ? (M.cp && M.time >= M.cp.at && M.time - M.cp.at < Math.min(M.cp.T, 0.6) ? { n: M.cp.n, id: M.cp.id, t: M.time - M.cp.at } : 'brace') : 'fall';
      if (H.kind === 'ram') return 'ram';
      if (H.kind === 'meteor') return { n: 'meteor', id: 'm' + H.id };
      if (H.kind === 'drop') { const D = M.drop; if (M.hero === 'vee') return { n: 'air', id: 'd' + H.id, t: D ? (D.arc ? 0.6 * D.u : 0.3 + 0.27 * (D.u || 0)) : 0.57 }; return { n: 'air', id: 'd' + H.id, t: D ? 0.6 * (D.u || 0) : 0.6 }; }
    }
    const c = M.cp, sp = Math.hypot(M.vx, M.vz);
    if (c) { const t = M.time - c.at; if (t >= 0 && t < c.T && !(sp > 2 && t > 0.35)) return { n: c.n, id: c.id, t }; M.cp = null; }
    if (!M.onGround) return air(M, M.cpAirId);
    return loco(M, false);
  }
  // ── takenPick (wave 4): every state a Taken can be in, its own clip of the Taken's pack (models/clips/club.taken.json, worn through
  // rigwear.js CRig.taken), never the puppet: a blow on the blow's own clock (the pipe's slam, the swing, the rush's five: each strike on its
  // hit's frame), a parry's recoil and a hit's flinch stretched to the stun the game gave, thrown (flailing), down (slack, twitching), getting
  // up (pulled up like a puppet), and the legs: the hunch, the stalk, the chase ──
  const TK_ATK = { pipe: 'heavy', swing: 'swing', rush: 'flurry' };
  function takenPick(e) {
    const st = e.state, t = e.stateT || 0;
    if (st !== e.cpState) { e.cpState = st; e.cpId = ++S.seq; }
    if (st === 'attack' && e.atk && e.atk.def) { const d = e.atk.def, n = TK_ATK[d.taken]; if (!e.atk.cpId) e.atk.cpId = ++S.seq;
      return { n: n || 'swing', id: e.atk.cpId, t: n ? e.atk.t : e.atk.t * 0.5 / (d.hits[0].t || 0.5), fade: 0.08 }; }
    if (st === 'stagger' || st === 'broken') return { n: 'parried', id: e.cpId, t: Math.min(0.8, t * 0.8 / (e.stunDur || 0.8)), fade: 0.03 };
    if (st === 'hitstun') return { n: 'stagger', id: e.cpId, t: Math.min(0.45, t * 0.45 / Math.max(0.3, e.stunDur || 0.45)), fade: 0.03 };
    if (st === 'flung' || st === 'splat') return 'launch';
    if (st === 'downed') return 'down';
    if (st === 'rising') return { n: 'getup', id: e.cpId, t: Math.min(0.9, t * 2) };
    const sp = Math.hypot(e.vx || 0, e.vz || 0);
    if (sp < 0.3) return 'idle';
    if (sp < 2.4) return { n: 'walk', speed: clamp(sp / 1.6, 0.7, 1.5) };
    return { n: 'run', speed: clamp(sp / 4.2, 0.7, 1.4) };
  }
  if (typeof CRig !== 'undefined') CRig.hookTaken();
  RigClip.pick = (ent) => (ent === Player ? playerPick(ent) : ent === Mate ? matePick(ent) : ent && ent.taken ? takenPick(ent) : null);
  { const sw = Bot.swap; Bot.swap = function () { return S.swap() || sw.apply(this, arguments); }; }
  Bot.watch = function () {}; // (no hidden second game under the slice)

  // ── the room: the Sky-Dome's floor, six Taken; another walks in from the edge a breath after one falls ──
  S.spawnTaken = function (x, z, o = {}) {
    const e = Enemies.spawn('ronin', x, z, { spawn: 'walk', leash: { x0: -12, x1: 12, z0: -12, z1: 12 }, ...o });
    if (e) { e.yaw = Math.atan2(-x, -z); e.taken = true; e.guard = 0; if (e.fig && e.fig.eye && e.fig.eye.material) e.fig.eye.material.color.set('#58bfff');
      // (one of three coat shades and a height of its own, 0.94-1.06: one crowd, each body its own; rigwear.js CRig.takenTex)
      const k = 0.94 + Math.random() * 0.12; e.scale *= k; e.r *= k; e.h *= k; e.takenShade = (S.shade = ((S.shade || 0) + 1) % 3); }
    return e;
  };
  S.fill = function () { const a0 = Math.random() * TAU_; for (let i = 0; i < this.N; i++) { const a = a0 + i / this.N * TAU_, r = 6.2 + (i % 2) * 1.6, e = this.spawnTaken(Math.sin(a) * r, Math.cos(a) * r - 1); if (e) e.cooldown = 0.6 + i * 0.35; } Game.wave = 2; };
  // ── the Playground Lab's sparring partners (playground.js): one Taken at a time, put where the drill wants it ──
  const labNote = (text, color = '#58bfff') => HUD.notes.push({ text, t: 0, color });
  const labFwd = () => { let fx = Math.sin(Player.yaw), fz = Math.cos(Player.yaw);
    try { const f = Cam.forward(new V3()), L = Math.hypot(f.x, f.z); if (L > 1e-3) { fx = f.x / L; fz = f.z / L; } } catch (e) { /* the hero's facing */ }
    return [fx, fz]; };
  const faceHero = (e) => { e.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); };
  // one Taken ~3.2 m in front, facing you. passive: a combo target that stands, never swings and heals itself (S.step)
  S.spawnDummy = function (passive = false) {
    const [fx, fz] = labFwd(), [x, z] = World.clampInside(Player.x + fx * 3.2, Player.z + fz * 3.2, 2);
    const e = this.spawnTaken(x, z, { leash: null, spawn: 'fade' }); if (!e) return null;
    faceHero(e);
    if (passive) { e.passive = true; e.cooldown = 99; labNote('PASSIVE TAKEN DUMMY · COMBO TARGET', '#cfd6e0'); } else labNote('TAKEN SUMMONED');
    FX.ring(x, (e.y || 0) + 0.04, z, 1.6, 0.2, { color: '#58bfff', life: 0.6, thick: 0.06, ground: true, ease: 'inCubic' });
    return e;
  };
  // a blow on demand: the nearest Taken (or a fresh one) brought within reach and made to throw it now (swing, pipe or the 5-hit rush)
  S.triggerDummy = function (kind = 'swing') {
    const def = TAKEN[kind] || TAKEN.swing, L = Enemies.list.filter((e) => e.alive);
    let e = null, best = Infinity;
    for (const q of L) { const d = Math.hypot(q.x - Player.x, q.z - Player.z); if (d < best) { best = d; e = q; } }
    if (!e) { const [fx, fz] = labFwd(), [x, z] = World.clampInside(Player.x + fx * 2.4, Player.z + fz * 2.4, 2); e = this.spawnTaken(x, z, { leash: null, spawn: 'fade' }); if (!e) return null; best = 2.4; }
    else if (best > 5) { const [fx, fz] = labFwd(), [x, z] = World.clampInside(Player.x + fx * 2.3, Player.z + fz * 2.3, 2); e.x = x; e.z = z; e.vx = e.vz = 0; if (World.groundAt) { const y = World.groundAt(x, z, Player.y + 1); if (Number.isFinite(y)) e.y = y; } }
    e.passive = false; e.cooldown = 0; faceHero(e);
    const go = (tries) => {
      if (!e.alive) return;
      if (e.state === 'spawn' || e.state === 'downed' || e.state === 'broken') { if (tries > 0) setTimeout(() => go(tries - 1), 50); return; } // (a fresh one finishes walking in, a fallen one stands)
      if (e.state === 'attack') e.cancelAttack();
      faceHero(e); e.cooldown = 0; e.startMelee(def);
      if (kind === 'rush') cue('takenSurge', { pan: e.pan });
    };
    go(40);
    return e;
  };
  // who each one is going for: the nearer hero, the partner taking at most three, a while before changing
  S.assign = function () {
    let toMate = 0; const L = live();
    for (const e of L) if (e.slT === Mate) toMate++;
    for (const e of L) { if (e.state === 'attack') continue; const dp = Math.hypot(e.x - Player.x, e.z - Player.z), dm = Mate.on ? Math.hypot(e.x - Mate.x, e.z - Mate.z) : 1e9;
      const wantMate = Mate.on && !Mate.hold && dm + 1 < dp && (e.slT === Mate || toMate < 3);
      if (wantMate && e.slT !== Mate) { e.slT = Mate; toMate++; } else if (!wantMate && e.slT === Mate) { e.slT = null; toMate--; } }
  };
  S.step = function (dt) {
    if (!this.started || Game.state !== 'play') return;
    this.t += dt;
    try {
      Combat.tier = 0; Combat.halo = false; // (no streak tiers, no perks: the five verbs only)
      if (this.pg) { // the Lab: no partner, no swarm, no bowl to fall from; a passive dummy stands, never swings and is whole again
        for (const e of Enemies.list) if (e.alive && e.passive) { e.cooldown = Math.max(e.cooldown || 0, 5); if (e.state === 'attack') e.cancelAttack(); e.hp = e.maxHp; }
        return;
      }
      if ((this.assignT = (this.assignT || 0) - dt) <= 0) { this.assignT = 0.3; this.assign(); }
      Mate.update(dt); this.holdFx(dt);
      const n = Enemies.list.filter((e) => e.alive).length;
      if (n < this.N) { this.spawnT += dt; if (this.spawnT > this.RESPAWN_T) { this.spawnT = 0; const a = Math.random() * TAU_, r = 9 + Math.random() * 2; this.spawnTaken(Math.sin(a) * r, Math.cos(a) * r); } } else this.spawnT = 0;
      if (Player.y < -2) { Player.x = 0; Player.z = 3; Player.y = World.groundAt(0, 3, 3); Player.vy = 0; }
    } catch (e) { this.err(e); }
  };
  S.err = function (e) { if (Time.real - this.errAt > 2) { this.errAt = Time.real; console.error('club slice', e); } };
  { const sim = Game.simulate; Game.simulate = function (dt) { const r = sim.call(this, dt); S.step(dt); return r; }; }
  { const pr = Partner.render; Partner.render = function () { const r = pr.apply(this, arguments); try { Mate.render(); } catch (e) { S.err(e); } return r; }; }
  // the seams: both heroes' white lines as bright as the Weight is big (no ceiling: a log, so a hundred still reads brighter than fifty;
  // the clips' own glow rides on it, rigwear.js)
  { const dr = Game.drawScene; Game.drawScene = function (dt) { RigClip.weight = 0.7 + 0.62 * Math.log(1 + W() / 4); const t0 = performance.now(), r = dr.apply(this, arguments);
    if (S.started && S.draws.length < 40) S.draws.push([Math.round(t0), Math.round(performance.now() - t0)]); // (the first frames of the fight: when each began, how long it took; the boot's real end is the first one drawn)
    return r; }; }
  S.draws = [];
  // every read is worth a whole Weight at least (a flurry's light blows were 0.4 each: five parries barely lit the seams); the partner's half
  { const g = Combat.gain; Combat.gain = function (n = 1, w = n) { return g.call(this, n, n > 0 ? Math.max(1, w * 1.5) : w); }; }
  // the five verbs only: no ability wheel, no streak perks (CLAUDE.md, the 5-verb core)
  Abilities.update = function () { this.open = false; }; window.tierFor = () => 0;
  // no tutorial chips or arcade lines over the fight (they teach the old kits: Clyde's FIRE, Shift as his blast); the five verbs, once, small,
  // at the bottom left for the first ten seconds, in whatever the bindings are (Settings → Controls)
  Prompt.show = function () {};
  if (typeof ParryTeach !== 'undefined') ParryTeach.off = true; // (its time-stop teach froze the fight under a giant overlay: the slice teaches by its HUD)
  Teach.tick = function () {};
  Teach.draw = function (ctx, s, proj, Wd, Hd) {
    const L = (a) => Input.label(a), hs = S.hudState();
    if (hs.holdState !== 'none' && !(typeof HUD !== 'undefined' && HUD.clubHold)) { // (the hold's word, low and centred, until a HUD of its own says it: HUD.clubHold)
      const pulse = hs.holdState === 'holding' ? 0.75 + 0.25 * Math.sin(Time.real * 8) : 0.6;
      ctx.save(); ctx.globalAlpha = pulse; ctx.font = `700 ${Math.round(15 * s)}px "Rajdhani", sans-serif`; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(hs.holdLabel, Wd / 2, Hd - 64 * s); ctx.restore();
    }
    if (S.pg) return; // (the Lab's keys and its slow-motion pill are SliceHUD's: js/hud.js)
    const k = clamp01((10 - S.t) / 1.5); if (k <= 0) return;
    const line = `${L('parry')} PARRY  ·  ${L('attack')} ATTACK  ·  ${L('blast')} BLAST  ·  ${L('grapple')} HOOK  ·  ${L('release')} COUNTER  ·  ${L('swap')} SWITCH  (IN THE AIR OR HOLDING ${L('attack')}: THEY HOLD; ${L('swap')} AGAIN: THEY STRIKE)`;
    ctx.save(); ctx.globalAlpha = 0.55 * k; ctx.font = `600 ${Math.round(12 * s)}px "Rajdhani", sans-serif`; ctx.fillStyle = '#f4ece0'; ctx.textBaseline = 'bottom'; ctx.fillText(line, 34 * s, Hd - 10 * s); ctx.restore();
  };
  // the slice keeps to its fight: no exit, no campaign card or line
  Campaign.passage = function () {}; { const u = Campaign.updateUI; Campaign.updateUI = function () { u.apply(this, arguments); if (this.el) this.el.hidden = true; }; }

  // ── the sound of the slice (Track 4's cues, js/audio.js; the music, js/clubmusic.js) ──
  // the parry's three takes by the Weight built (club_parry_1 under 10, _2 to 20, _3 past it; a heavier blow nudges it up): the seams and
  // the ring grow together. The old call (and its synthesis) stands when the club's take can't play yet
  if (typeof Club !== 'undefined' && typeof ClubMusic !== 'undefined') {
    const songAt = Club.songAt;
    Club.songAt = function (t) {
      const clock = ClubMusic.clock();
      if (clock.playing && clock.part === 'fight' && Sound.ctx) {
        const beat = Math.max(0, Sound.ctx.currentTime - clock.t0) / clock.BEAT;
        return { beat: beat % 1, n: Math.floor(beat), bar: Math.floor(beat / 4), phase: this.scene?.phase, part: 'fight' };
      }
      return songAt.call(this, t);
    };
  }
  const wTier = (hw) => Math.min(1.2, W() / 30 + hw);
  for (const [k, b] of [['parry', 0], ['parryMedium', 0.15], ['parryHeavy', 0.3]]) { const f = Sound[k]; if (typeof f !== 'function') continue;
    Sound[k] = function (o = {}) { const p = o || {}, w = wTier(b || (p.weight === 'heavy' ? 0.3 : p.weight === 'medium' ? 0.15 : 0));
      if (Sound.cutterParry && Sound.cutterParry({ pan: p.pan || 0, weight: w }) !== false) { const t = 'parry' + (w < 0.34 ? 1 : w < 0.67 ? 2 : 3); S.cues[t] = (S.cues[t] || 0) + 1; return; }
      return f.apply(this, arguments); }; }
  // a browser plays nothing before a press: the first click, key or touch makes the context (main.js's Sound.init), resumes one left
  // suspended, and decodes the takes and the groove (their bytes fetched at load) on it at once, not on a poll a second later
  { const EV = ['pointerdown', 'keydown', 'touchend'], wake = () => { try { Sound.init(); const c = Sound.ctx; if (c && c.state === 'suspended') c.resume().catch(() => {});
      if (typeof Samples !== 'undefined') Samples.decode(); if (typeof ClubMusic !== 'undefined' && !S.pg) ClubMusic.load(); if (c && c.state === 'running') for (const ev of EV) window.removeEventListener(ev, wake, true); } catch (e) { /* the sound never costs a press */ } };
    for (const ev of EV) window.addEventListener(ev, wake, true); }
  // a clean screen (dev/targets/club_fight_wide.jpg): no floating words over the fight (OPEN, UP, NOW, the Counter's name, N DOWN); the pose,
  // the rim, the seams and the sound carry them. Damage numbers stay Settings → Damage numbers' to say
  { const wt = HUD.worldText; HUD.worldText = function (x, y, z, str, o) { if (!(o && o.num)) return null; return wt.apply(this, arguments); }; }
  S.cues = {};

  // ── the boot: straight in (main.js asks; no title, no prologue) ──
  // (first the heroes' rigged models, their weapons and clips, fetched since the scripts ran (rigwear.js CRig): a hero drawn before its model
  // has come builds its procedural body, every dressed part waited on in the first frame, 7 s of it measured 2026-11-28)
  S.ready = function () { const h = typeof CRig !== 'undefined' && CRig.heroes, T = h && CRig.taken; return !h || (['vee', 'clyde'].every((k) => h[k].data && h[k].wdata && h[k].pack) && (!T || (T.data && T.wdata && T.pack && T.img !== undefined))); }; // (and the Taken's model, pipe and clips: wave 4)
  S.boot = function () {
    if (!this.ready() && performance.now() - (this.waitFrom || (this.waitFrom = performance.now())) < 8000) { setTimeout(() => this.boot(), 16); return; }
    const t0 = performance.now(); this.waitMs = Math.round(t0 - this.waitFrom);
    try { const t = document.getElementById('title'); if (t && t.classList.contains('splash')) Menu.unsplash('slice'); } catch (e) { /* fine */ }
    if (this.pg) { // the Playground Lab: straight to the station the address names, the hero it names (Vee by default)
      const r = typeof Route !== 'undefined' ? Route.parse(location.hash) : null;
      const stIdx = r && r.mode === 'playground' && r.n ? clamp(r.n - 1, 0, PLAYGROUND.stations.length - 1) : 0, hero = r && r.hero && HEROES[r.hero] ? r.hero : 'vee';
      Player.setHero(hero, true);
      Game.startPlayground(stIdx);
      Combat.debt = 0; Game.banner = null; Mate.on = false;
      Cam.yaw = Player.yaw + Math.PI; Cam.pitch = S.CAM.pitch0; Cam.distTarget = Cam.dist = hero === 'clyde' ? S.CAM.clyde : S.CAM.vee; Cam.look.set(Player.x, Player.y + 1.35, Player.z);
      this.started = true; this.t = 0; this.bootMs = performance.now(); this.enterMs = performance.now() - t0;
      console.info(`club slice: Playground Lab, station ${stIdx + 1}, ${hero} (${Math.round(this.enterMs)} ms to build it)`);
      return;
    }
    Player.setHero('vee', true);
    Campaign.start({ v: 1, place: 'club', stage: 2, clock: 87420, explore: true, serial: 0 });
    if (typeof Club !== 'undefined' && Club.night) Club.night(true); // (the club after 00:17: the house wash down, the lamp rings the light)
    Campaign.queue = []; Game.banner = null;
    Player.x = 0; Player.z = 3.2; Player.y = World.groundAt(0, 3.2, 3); Player.yaw = Math.PI; Player.hp = Player.maxHp; Combat.debt = 0;
    Cam.yaw = 0; Cam.pitch = S.CAM.pitch0; Cam.distTarget = Cam.dist = S.CAM.vee; Cam.look.set(0, Player.y + 1.35, 3.2); Cam.pos.set(0.38, Player.y + 2.1, 8.1);
    Mate.place('clyde', 1.9, 4.6, Math.PI);
    this.started = true; this.t = 0; this.fill();
    this.bootMs = performance.now(); this.enterMs = performance.now() - t0;
    console.info(`club slice: in the fight ${Math.round(this.bootMs)} ms after the page began (${Math.round(this.enterMs)} ms to build it)`);
  };
})();
