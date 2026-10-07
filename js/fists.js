// ─── Counterstance · Clyde's fists, a prototype (CS-222, GDD 3.7c; 2026-10-07) ─────────────────────────────────────────
// The user: "wrecking ball of a guy, whos' punches and kicks can shoot things, a punch lands and on contact shotgun fire, coming
// straight out of his knuckles ... he doesnt need a weapon, he is the weapon and the thrusters and launchers enable such a ridiculously
// heavy and strong body to move unnaturally fast"; the aiming: "I want the traditional smooth, flawless FPS feel... but also need a
// Sifu style brawler to work in there"; then "Let's build a prototype to test aiming strategies to see how it works and which one
// actually is fun to play". A second kit for Clyde behind Try options → Clyde → Kit (rule 15: off by default); the gun (clyde.js)
// stays as it is. Only what the aiming needs judging with: a punch the thrusters carry to its target, firing out of his knuckles on
// contact, right and left in turn and a heel-blast kick every third; at no one in reach, a blast where the crosshair points. Momentum
// is damage ("I love the idea of momentum being damage"); a body punched flies into the others ("Body as projectiles is great too"),
// and through walls (Breakables.bodyCheck). Placeholder poses and sounds; his parry is his forearm's, as it was.
//   THE AIMING (Try options → Clyde → Fists: aiming; Z switches in play, the corner says which):
//     A  the crosshair is the fist: whoever the crosshair is on, or nearest it within a few degrees, or anyone a step away in front,
//        out to the thrusters' reach; else a blast at the crosshair
//     B  the keys: the punch goes to whoever you push toward (the soft lock's own rule, Vee's), the blast to the crosshair
//     C  distance decides (the user's pick): A until someone's within 4.5 m; then, until no one's within 6.5 m, pushing toward one of
//        the ones close by punches that one (B's rule), pushing nothing punches where you look (A's)
'use strict';

// (REACH: how far the thrusters carry a punch; CLOSE: a step away, anyone in front counts; CONE: A's pull, degrees off the
// crosshair; IN/OUT: C's brawl, in and out; KEYS: B's reach; LUNGE: the thrust, m/s; MOM: the speed at which a hit's damage has
// doubled; PUSH: how hard a landed punch throws them; FLY: how long a thrown body knocks over whoever it meets)
const FIST = { REACH: 11, CLOSE: 1.8, CONE: 9, IN: 4.5, OUT: 6.5, KEYS: 8, LUNGE: 26, MOM: 12, PUSH: 12, FLY: 0.75, PELLETS: 7, RANGE: 22, BLAST: 7, BEHIND: 7 };
const AIM_NAMES = { A: 'THE CROSSHAIR', B: 'THE KEYS', C: 'DISTANCE DECIDES' };

const Fists = {
  init(P) { P.fists = { combo: 0, comboT: 0, brawl: false, pick: null, aimHit: null, flying: [], lunge: null, label: 2.5, burnT: 0 }; },
  mode() { return Variant.get('clydeAim'); },
  live(e) { return e && e.alive && e.state !== 'spawn'; },

  // the crosshair's line: the first body or wall along it (Gun.aimRay's, kept apart so the gun kit is untouched)
  aimRay(P) {
    const cam = R.camera, o = cam.position, d = cam.getWorldDirection(_fD), far = FIST.RANGE * 3, F = P.fists;
    const t0 = Math.max(0.3, (P.x - o.x) * d.x + (P.y + 1.2 - o.y) * d.y + (P.z - o.z) * d.z - 0.8);
    let best = far, e0 = null;
    for (const e of Enemies.list) {
      if (!this.live(e)) continue;
      const r = e.r + 0.08, wx = o.x - e.x, wz = o.z - e.z, a = d.x * d.x + d.z * d.z; if (a < 1e-6) continue;
      const tc = -(wx * d.x + wz * d.z) / a, px = wx + d.x * tc, pz = wz + d.z * tc, h2 = px * px + pz * pz; if (h2 > r * r) continue;
      const t = tc - Math.sqrt((r * r - h2) / a); if (t < t0 || t >= best) continue;
      const y = o.y + d.y * t; if (y < e.y - r || y > e.y + e.h + r) continue;
      best = t; e0 = e;
    }
    const wh = World.raycast(o.x + d.x * t0, o.y + d.y * t0, o.z + d.z * t0, d.x, d.y, d.z, far - t0);
    if (wh && wh.d + t0 < best) { best = wh.d + t0; e0 = null; }
    return (F.aimHit = { e: e0, x: o.x + d.x * best, y: o.y + d.y * best, z: o.z + d.z * best });
  },
  // C's brawl: in when someone's within IN, out when no one's within OUT (the gap keeps it from flickering at the edge)
  brawlNow(P) {
    const F = P.fists; let near = 1e9;
    for (const e of Enemies.list) if (this.live(e) && Math.abs(e.y - P.y) < 2.5) near = Math.min(near, Math.hypot(e.x - P.x, e.z - P.z) - e.r);
    F.brawl = F.brawl ? near < FIST.OUT : near < FIST.IN;
    return F.brawl;
  },
  // A: the one the crosshair is on (out of reach: nobody, so the press is a blast at them, not a punch at someone else); else the
  // nearest to it within CONE degrees; a step away in front counts whatever the crosshair says
  onCross(P) { const on = P.fists.aimHit && P.fists.aimHit.e; return this.live(on) ? on : null; },
  inReach(P, e) { return Math.hypot(e.x - P.x, e.z - P.z) - e.r <= FIST.REACH; },
  pickAim(P) {
    const cam = R.camera, o = cam.position, f = cam.getWorldDirection(_fD), on = this.onCross(P);
    if (on) return this.inReach(P, on) ? on : null;
    const fx = f.x / (Math.hypot(f.x, f.z) || 1), fz = f.z / (Math.hypot(f.x, f.z) || 1), cone = Math.cos(d2r(FIST.CONE));
    let best = null, bs = 1e9;
    for (const e of Enemies.list) {
      if (!this.live(e)) continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) - e.r; if (d > FIST.REACH || Math.abs(e.y - P.y) > 4) continue;
      const c = e.center, vx = c[0] - o.x, vy = c[1] - o.y, vz = c[2] - o.z, cos = (vx * f.x + vy * f.y + vz * f.z) / (Math.hypot(vx, vy, vz) || 1);
      let s; if (d < FIST.CLOSE && (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1) > 0.5) s = d * 0.1; else if (cos > cone) s = 1 + (1 - cos) * 400 + d * 0.05; else continue;
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  },
  // B: whoever you push toward (or face, pushing nothing), the soft lock's rule; within `reach` (C's brawl: only the ones close by)
  pickKeys(P, mv, reach = FIST.KEYS) {
    let dx = mv[0], dz = mv[1]; if (Math.hypot(dx, dz) < 0.2) { const f = Cam.forward(_fF); dx = f.x; dz = f.z; }
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; let best = null, bs = 1e9;
    for (const e of Enemies.list) {
      if (!this.live(e) || Math.abs(e.y - P.y) > 3) continue; const ex = e.x - P.x, ez = e.z - P.z, d = Math.hypot(ex, ez); if (d - e.r > reach) continue;
      const cos = (ex * dx + ez * dz) / (d || 1); if (cos < 0.35 && d > 2.2) continue;
      const s = (1 - cos) * 6 + d * 0.35 - (e === P.fists.pick ? 0.8 : 0); if (s < bs) { bs = s; best = e; }
    }
    return best;
  },
  // C: free aim (A) until someone's close; then, pushing toward one of the ones close by, that one (B's rule, the far ones left to free
  // aim); pushing nothing, where you look, as A (and if that finds no one, the one close by you face)
  pick(P, mv) {
    const m = this.mode(); if (m === 'A') return this.pickAim(P); if (m === 'B') return this.pickKeys(P, mv);
    if (!this.brawlNow(P)) return this.pickAim(P);
    return Math.hypot(mv[0], mv[1]) > 0.2 ? this.pickKeys(P, mv, FIST.OUT) || this.pickAim(P) : this.pickAim(P) || this.pickKeys(P, mv, FIST.OUT);
  },

  // ── the frame: the pick (the HUD marks it), a press, the bodies in flight ──
  update(P, dt) {
    if (!P.fists) this.init(P); const F = P.fists;
    F.comboT -= dt; if (F.comboT <= 0) F.combo = 0; F.label = Math.max(0, F.label - dt); F.burnT = Math.max(0, F.burnT - dt);
    if (Input.take('release', 0.1)) HUD.notes.push({ text: 'NO COUNTERS IN THE FISTS PROTOTYPE YET', t: 0, color: '#aaa' }); // (taken before the body reads it: no sword Counters without a sword)
    this.aimRay(P); if (this.mode() !== 'C') F.brawl = false;
    const mv = P.worldMove(Input.stick()); F.pick = this.pick(P, mv);
    const can = ['free', 'dash', 'slide'].includes(P.state) || (P.state === 'attack' && P.attack && P.attack.t >= P.attack.def.cancel);
    if (can && !Abilities.open && Input.peek('attack', 0.2)) { Input.take('attack', 0.2); this.press(P, mv); }
    this.flights(dt);
  },
  press(P) {
    const e = P.fists.pick;
    if (!e) return this.airBlast(P);
    if (Math.hypot(e.x - P.x, e.z - P.z) - e.r > 1.25) this.lungeStart(P, e); else this.strike(P, e, 0);
  },
  // ── the thrust: elbows and calves burning, straight at them, then the punch ──
  lungeStart(P, e) {
    const F = P.fists; if (P.leaveMoveState) P.leaveMoveState();
    P.state = 'fLunge'; P.stateT = 0; P.attack = null; F.lunge = { e, t: 0, max: (Math.hypot(e.x - P.x, e.z - P.z) - e.r) / FIST.LUNGE + 0.3 };
    P.faceTo(e.x, e.z); P.anim.play(A.fLunge, 1); P.stopSprint && P.stopSprint();
    Sound.say('fistBurn'); Cam.punchZoom(-0.04); Cam.addTrauma(0.12); F.burnT = 0.25; this.burn(P, 1.6);
  },
  lunge(P, dt) {
    const F = P.fists, L = F.lunge, e = L && L.e;
    if (!L || !this.live(e)) { P.state = 'free'; F.lunge = null; return; }
    L.t += dt; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
    if (d - e.r <= 1.15 || L.t > L.max) { const sp = Math.hypot(P.vx, P.vz); P.vx *= 0.2; P.vz *= 0.2; F.lunge = null; this.strike(P, e, sp); return; }
    P.faceTo(e.x, e.z); P.vx = dx / d * FIST.LUNGE; P.vz = dz / d * FIST.LUNGE; P.vy = P.onGround ? 0 : clamp((e.y - P.y) * 5, -10, 10);
    P.gravity(dt, P.onGround ? 1 : 0.2); P.move(dt); this.burn(P, 0.5);
    if (P.onGround && chance(dt * 30)) FX.dust(P.x, P.y, P.z, 2, { dir: [-dx / d, -dz / d], speed: 4 });
  },
  // the flames: out of the backs of his elbows and calves, thrown behind the way he's going
  burn(P, k) {
    const J = P.J, bx = -Math.sin(P.yaw), bz = -Math.cos(P.yaw);
    for (const j of [J.elR, J.elL, J.knR, J.knL]) for (let i = 0; i < Math.round(2 * k); i++) FX.spark(j.x, j.y, j.z, bx * rand(8, 16) + rand(-1.5, 1.5), rand(-1, 1.5), bz * rand(8, 16) + rand(-1.5, 1.5), { color: chance(0.5) ? '#ffd9a0' : '#ff9a3a', life: rand(0.06, 0.14), grav: 0, drag: 6, width: 0.035 });
    if (k > 1) for (const j of [J.elR, J.elL]) FX.glow(j.x, j.y, j.z, 0.45, '#ffb070', 0.08);
  },
  // ── the strike: right, left, then the heel's kick; on contact the knuckles fire ──
  strike(P, e, speed) {
    const F = P.fists, key = ['fCross', 'fJab', 'fKick'][F.combo % 3]; F.combo++; F.comboT = 0.9;
    P.startAttack(key, null); P.faceTo(e.x, e.z); P.attack.lungeV = 1.5; P.attack.dmgK = 1 + speed / FIST.MOM; P.attack.fist = { e, speed };
  },
  // what a landed punch does (hitScan's onHit): the blast out of the knuckles (the kick's heel) at point zero, on through them into
  // whoever's behind; the body thrown, harder the faster he came in
  onHit(P, e, at) {
    const def = at.def, kick = def.clip === 'fKick', J = P.J, h = kick ? J.ftR : def.clip === 'fJab' ? J.haL : J.haR, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), sp = (at.fist && at.fist.speed) || 0;
    const c = e.center; FX.star(h.x, h.y, h.z, 0.9, { color: '#fff2dc', life: 0.06, rot: rand(0, 3) }); FX.glow(h.x, h.y, h.z, 0.9, '#ffd9a0', 0.07);
    FX.ring(c[0], c[1], c[2], 0.2, 1.4, { color: '#ffd9a0', life: 0.16 });
    FX.burst(c[0], c[1], c[2], 22, { dir: [fx, 0.15, fz], spread: 0.5, speed: [8, 20], colors: ['#ffffff', '#ffd9a0', '#ff9a3a'], life: [0.06, 0.2] });
    for (let i = 0; i < 5; i++) { const a = rand(-0.22, 0.22), y = rand(-0.15, 0.25), ux = fx * Math.cos(a) - fz * Math.sin(a), uz = fz * Math.cos(a) + fx * Math.sin(a); FX.slashLine(c[0], c[1], c[2], c[0] + ux * rand(4, 7), c[1] + y * 3, c[2] + uz * rand(4, 7), { color: '#ffe0b0', width: 0.025, life: 0.07 }); }
    Sound.say('fistBlast', { pan: panOf(e.x, e.z) }); Cam.addTrauma(kick ? 0.32 : 0.22); Cam.kickDir(-fx, 0.2, -fz, 0.8);
    // thrown: harder the faster he came in; a little lift, so they fly rather than slide
    if (e.alive) { const k = FIST.PUSH * (kick ? 1.4 : 1) + sp * 0.55; e.vx = fx * k; e.vz = fz * k; if (!e.cfg.fly) { e.vy = Math.max(e.vy, 3.5); e.onGround = false; } this.fly(P, e, 0); }
    // the blast goes on through them: whoever's behind in a narrow cone takes the rest
    for (const o of Enemies.list) {
      if (o === e || !this.live(o)) continue; const dx = o.x - e.x, dz = o.z - e.z, d = Math.hypot(dx, dz); if (d > FIST.BEHIND || d < 0.1) continue;
      if ((dx * fx + dz * fz) / d < 0.9) continue;
      o.takeHit({ dmg: FIST.BLAST * (1 + sp / FIST.MOM), dir: [fx, fz], power: 1.6, kind: 'shot', breakGuard: true }); if (o.alive) { o.vx += fx * 6; o.vz += fz * 6; }
    }
  },
  // ── bodies in flight: whoever a thrown body meets goes down with it (one more along, no further) ──
  fly(P, e, gen) { const F = P.fists; if (!F.flying.some((f) => f.e === e)) F.flying.push({ e, t: FIST.FLY, gen, hit: new Set([e]) }); },
  flights(dt) {
    const F = Player.fists; if (!F) return;
    for (let i = F.flying.length - 1; i >= 0; i--) {
      const f = F.flying[i], e = f.e; f.t -= dt; const sp = Math.hypot(e.vx, e.vz);
      if (f.t <= 0 || !e.alive || sp < 4) { F.flying.splice(i, 1); continue; }
      for (const o of Enemies.list) {
        if (f.hit.has(o) || !this.live(o) || Math.abs(o.y - e.y) > 1.4) continue;
        if (Math.hypot(o.x - e.x, o.z - e.z) > e.r + o.r + 0.25) continue;
        f.hit.add(o); const ux = e.vx / sp, uz = e.vz / sp;
        o.takeHit({ dmg: sp * 0.9, dir: [ux, uz], power: 2.4, kind: 'impact', breakGuard: true });
        if (o.alive) { o.vx = ux * sp * 0.7; o.vz = uz * sp * 0.7; if (!o.cfg.fly) { o.vy = Math.max(o.vy, 2.5); o.onGround = false; } if (f.gen < 1) this.fly(Player, o, f.gen + 1); }
        e.vx *= 0.55; e.vz *= 0.55;
        const mx = (e.x + o.x) / 2, mz = (e.z + o.z) / 2; FX.dust(mx, o.y + 0.9, mz, 10, { dir: [ux, uz], speed: 5 }); FX.star(mx, o.y + 1.1, mz, 0.6, { color: '#ffe8c8', life: 0.07 });
        Sound.say('kickHit', { pan: panOf(mx, mz) }); Cam.addTrauma(0.1);
      }
    }
  },
  // ── at no one in reach: a punch at the air, the blast where the crosshair points (shot pellets, the nearest first) ──
  airBlast(P) {
    const F = P.fists, a = F.aimHit || this.aimRay(P);
    P.startAttack('fAir', null); P.yaw = Math.atan2(-Math.sin(Cam.yaw), -Math.cos(Cam.yaw)); P.attack.lungeV = 0;
    const h = P.J.haR, m = [h.x + Math.sin(P.yaw) * 0.35, h.y, h.z + Math.cos(P.yaw) * 0.35];
    let dx = a.x - m[0], dy = a.y - m[1], dz = a.z - m[2]; const L0 = Math.hypot(dx, dy, dz) || 1; dx /= L0; dy /= L0; dz /= L0;
    const hitN = new Map();
    for (let p = 0; p < FIST.PELLETS; p++) {
      let ux = dx + rand(-0.045, 0.045), uy = dy + rand(-0.02, 0.02), uz = dz + rand(-0.045, 0.045); const L = Math.hypot(ux, uy, uz); ux /= L; uy /= L; uz /= L;
      let hit = null, ht = FIST.RANGE;
      for (const e of Enemies.list) {
        if (!this.live(e)) continue; const c = e.center, ox = c[0] - m[0], oy = c[1] - m[1], oz = c[2] - m[2], t = ox * ux + oy * uy + oz * uz; if (t < 0 || t > ht) continue;
        const px = m[0] + ux * t - c[0], py = m[1] + uy * t - c[1], pz = m[2] + uz * t - c[2]; if (Math.hypot(px, pz) < e.r + 0.15 && Math.abs(py) < e.h * 0.6) { hit = e; ht = t; }
      }
      const wh = World.raycast(m[0], m[1], m[2], ux, uy, uz, ht); const end = wh ? wh.d : ht;
      if (hit && (!wh || ht <= wh.d)) hitN.set(hit, (hitN.get(hit) || 0) + 1);
      FX.slashLine(m[0], m[1], m[2], m[0] + ux * end, m[1] + uy * end, m[2] + uz * end, { color: '#ffe0b0', width: 0.022, life: 0.07 });
      if (wh && !(hit && ht <= wh.d)) { const ex = m[0] + ux * end, ey = m[1] + uy * end, ez = m[2] + uz * end; FX.spark(ex, ey, ez, -ux * 3, 2, -uz * 3, { color: '#ffd9a0', life: 0.15 }); if (p % 3 === 0) FX.chips(ex, ey, ez, { dir: [-ux, 0.3, -uz], n: 2, speed: [2, 5], size: [0.02, 0.05] }); }
    }
    for (const [e, n] of hitN) { e.takeHit({ dmg: FIST.BLAST * n * 0.5, dir: [dx, dz], power: 0.6 + n * 0.25, kind: 'shot' }); if (e.alive) { e.vx += dx * n * 1.2; e.vz += dz * n * 1.2; } P.onHitEnemy(e, 0.6 + n * 0.15, { stop: 0.02, cut: 0, hitSnd: 'shotHit' }, null); }
    FX.star(m[0], m[1], m[2], 0.8, { color: '#fff2dc', life: 0.06, rot: rand(0, 3) }); FX.glow(m[0], m[1], m[2], 0.7, '#ffd9a0', 0.06);
    Sound.say('fistAir'); Cam.kickDir(-dx, 0.2, -dz, 1.4); Cam.addTrauma(0.12);
    P.vx -= dx * 3; P.vz -= dz * 3; // (the kick of it shoves him back a step: he's heavy, it's heavier)
    F.combo = 0;
  },

  // ── his arms when not striking: a boxer's guard, fists up ──
  pose(P, p, dt) {
    const F = P.fists; if (!F) return; const k = F.guardK = approach(F.guardK || 0, ['free', 'dash', 'slide'].includes(P.state) ? 1 : 0, dt * 6); if (k <= 0) return;
    const G = A.F_GUARD; for (const c of ['cYaw', 'rR', 'aR', 'yR', 'rL', 'aL', 'yL', 'bY', 'bP', 'lY', 'lP', 'grip', 'eR', 'eL']) p[c] += (G[c] - p[c]) * k;
  },
  // ── the HUD: the crosshair (in a brawl, brackets: the fists have it), the next punch's mark, which aiming ──
  hud(ctx, W, H, s, proj) {
    const P = Player, F = P.fists; if (!F || P.state === 'dead') return;
    const cx = W / 2, cy = H / 2, brawl = F.brawl, on = F.pick, col = on ? '#ffb070' : 'rgba(244,239,228,0.9)';
    ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.6 * s; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 3 * s;
    if (brawl) { const g = 14 * s, l = 6 * s; ctx.beginPath(); for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.moveTo(cx + sx * g, cy + sy * (g - l)); ctx.lineTo(cx + sx * g, cy + sy * g); ctx.lineTo(cx + sx * (g - l), cy + sy * g); } ctx.stroke(); }
    else { const g = 6 * s, l = 6 * s; ctx.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(cx + dx * g, cy + dy * g); ctx.lineTo(cx + dx * (g + l), cy + dy * (g + l)); } ctx.stroke(); }
    ctx.beginPath(); ctx.arc(cx, cy, 1.4 * s, 0, TAU); ctx.fill();
    if (on) { const q = proj(on.x, on.y + on.h * 0.62, on.z); if (q) { const r = 9 * s; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(q[0], q[1] - r); ctx.lineTo(q[0] + r, q[1]); ctx.lineTo(q[0], q[1] + r); ctx.lineTo(q[0] - r, q[1]); ctx.closePath(); ctx.stroke(); } }
    const m = Fists.mode(), y = cy + 44 * s; ctx.textAlign = 'center'; ctx.shadowBlur = 4 * s; // (under the crosshair: at the foot of the screen it sat on the Playground's own lines)
    ctx.font = `${(F.label > 0 ? 12 : 9) * s}px ${FONT.mono}`; ctx.globalAlpha = F.label > 0 ? 1 : 0.55; ctx.fillStyle = '#ffd9a0';
    ctx.fillText(`AIMING ${m} · ${AIM_NAMES[m]}${m === 'C' ? (brawl ? ' · BRAWL' : ' · FREE AIM') : ''}   (Z: NEXT)`, cx, y);
    ctx.restore();
  },
};
const _fD = new THREE.Vector3(), _fF = new THREE.Vector3();
// Z: the next aiming, in play (only with the fists on)
window.addEventListener('keydown', (e) => {
  if (e.code !== 'KeyZ' || e.repeat || Game.state !== 'play' || Player.def !== HEROES.clydeFists || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName)) return;
  Variant.set('clydeAim', { A: 'B', B: 'C', C: 'A' }[Variant.get('clydeAim')] || 'C'); if (Player.fists) Player.fists.label = 2.5; Sound.ui();
});

// ── the fists' poses (placeholders: the aiming is what's being tested; his own animation set follows the agreed kit) ──
// A boxer's guard (the lead fist forward at the chin's height, the rear by the cheek), the jab (left), the cross (right, the chest
// turned into it), a front kick with the heel driven through, the air punch (the cross held a beat) and the lunge (low, leaning, the
// right fist cocked back by the hip, the left reaching)
A.F_GUARD = PD({ hy: -0.09, lean: 6, yaw: -14, cYaw: 4, hdP: 4, rR: 0.24, aR: 22, yR: -0.1, bY: 0, bP: -30, bR: 90, rL: 0.32, aL: -4, yL: -0.08, lY: 0, lP: -30, grip: 0, fRx: 0.16, fRz: -0.14, fLx: -0.12, fLz: 0.2 });
A.fJab = clip(0.32, [
  K(0.04, P({ rL: 0.26 }, A.F_GUARD), 'outQuad'),
  K(0.09, PD({ hy: -0.1, hz: 0.06, lean: 12, yaw: -12, cYaw: -8, hdP: 4, rR: 0.24, aR: 22, yR: -0.1, bY: 0, bP: -30, bR: 90, rL: 0.6, aL: -20, yL: -0.08, lY: 0, lP: -4, grip: 0, fRx: 0.16, fRz: -0.14, fLx: -0.12, fLz: 0.26, sq: 0.97 }), 'snap', 1),
  K(0.17, PD({ hy: -0.1, hz: 0.06, lean: 12, yaw: -12, cYaw: -8, hdP: 4, rR: 0.24, aR: 22, yR: -0.1, bY: 0, bP: -30, bR: 90, rL: 0.57, aL: -20, yL: -0.08, lY: 0, lP: -4, grip: 0, fRx: 0.16, fRz: -0.14, fLx: -0.12, fLz: 0.26 }), 'outCubic'),
  K(0.32, A.F_GUARD, 'inOutSine', 0.5),
]);
// (the chest turns into each: right for the jab, bringing the left shoulder through; left for the cross. Yaw here is positive to his left)
A.fCross = clip(0.38, [
  K(0.06, PD({ hy: -0.12, lean: 4, yaw: -20, cYaw: -6, hdP: 4, rR: 0.2, aR: 30, yR: -0.12, bY: 0, bP: -30, bR: 90, rL: 0.3, aL: -6, yL: -0.08, lY: 0, lP: -30, grip: 0, fRx: 0.16, fRz: -0.16, fLx: -0.12, fLz: 0.2 }), 'outQuad'),
  K(0.12, PD({ hy: -0.12, hz: 0.12, lean: 16, yaw: 10, cYaw: 14, hdP: 6, rR: 0.6, aR: 24, yR: -0.07, bY: 0, bP: -4, bR: 90, rL: 0.22, aL: -30, yL: -0.1, lY: 0, lP: -30, grip: 0, fRx: 0.14, fRz: -0.06, fLx: -0.12, fLz: 0.26, sq: 0.96 }), 'snap', 1),
  K(0.22, PD({ hy: -0.12, hz: 0.12, lean: 15, yaw: 10, cYaw: 14, hdP: 6, rR: 0.57, aR: 24, yR: -0.08, bY: 0, bP: -4, bR: 90, rL: 0.22, aL: -30, yL: -0.1, lY: 0, lP: -30, grip: 0, fRx: 0.14, fRz: -0.06, fLx: -0.12, fLz: 0.26 }), 'outCubic'),
  K(0.38, A.F_GUARD, 'inOutSine', 0.5),
]);
A.fKick = clip(0.46, [
  K(0.07, PD({ hy: -0.06, lean: -6, yaw: -6, hdP: 4, rR: 0.26, aR: 22, yR: -0.1, bY: 0, bP: -30, bR: 90, rL: 0.3, aL: -6, yL: -0.08, lY: 0, lP: -30, grip: 0, fRx: 0.08, fRz: 0.2, fRy: 0.45, fLx: -0.12, fLz: -0.1 }), 'outQuad'),
  K(0.14, PD({ hy: -0.04, hz: -0.04, lean: -20, yaw: -4, hdP: 8, rR: 0.28, aR: 26, yR: -0.06, bY: 0, bP: -30, bR: 90, rL: 0.32, aL: -10, yL: -0.04, lY: 0, lP: -30, grip: 0, fRx: 0.06, fRz: 0.86, fRy: 0.72, fLx: -0.12, fLz: -0.16, sq: 0.95 }), 'snap', 1),
  K(0.28, PD({ hy: -0.05, hz: -0.03, lean: -16, yaw: -4, hdP: 6, rR: 0.28, aR: 26, yR: -0.06, bY: 0, bP: -30, bR: 90, rL: 0.32, aL: -10, yL: -0.04, lY: 0, lP: -30, grip: 0, fRx: 0.07, fRz: 0.7, fRy: 0.56, fLx: -0.12, fLz: -0.16 }), 'outBackSoft'),
  K(0.46, A.F_GUARD, 'inOutSine', 0.5),
]);
A.fAir = clip(0.36, [
  K(0.05, PD({ hy: -0.12, hz: 0.1, lean: 12, yaw: 10, cYaw: 14, hdP: 4, rR: 0.6, aR: 24, yR: -0.05, bY: 0, bP: -4, bR: 90, rL: 0.22, aL: -30, yL: -0.1, lY: 0, lP: -30, grip: 0, fRx: 0.14, fRz: -0.1, fLx: -0.12, fLz: 0.24, sq: 0.97 }), 'snap', 1),
  K(0.18, PD({ hy: -0.12, hz: 0.04, lean: 6, yaw: 6, cYaw: 10, hdP: 4, rR: 0.56, aR: 20, yR: -0.04, bY: 0, bP: 4, bR: 90, rL: 0.22, aL: -30, yL: -0.1, lY: 0, lP: -30, grip: 0, fRx: 0.14, fRz: -0.14, fLx: -0.12, fLz: 0.22 }), 'outCubic'),
  K(0.36, A.F_GUARD, 'inOutSine', 0.5),
]);
A.fLunge = clip(0.3, [K(0.08, PD({ hy: -0.16, hz: 0.12, lean: 30, yaw: -18, cYaw: 14, hdP: -8, rR: 0.2, aR: 80, yR: -0.22, bY: 0, bP: -30, bR: 90, rL: 0.5, aL: -6, yL: -0.06, lY: 0, lP: -10, grip: 0, fRx: 0.14, fRz: -0.42, fRy: 0.12, fLx: -0.12, fLz: 0.24 }), 'outQuad'), K(0.3, PD({ hy: -0.16, hz: 0.12, lean: 32, yaw: -18, cYaw: 16, hdP: -8, rR: 0.2, aR: 82, yR: -0.22, bY: 0, bP: -30, bR: 90, rL: 0.52, aL: -6, yL: -0.06, lY: 0, lP: -10, grip: 0, fRx: 0.14, fRz: -0.44, fRy: 0.14, fLx: -0.12, fLz: 0.24 }), 'linear')], true);
A.fLunge.travel = true; // (held on the way: no contact by design, clip-lint skips it)
ATTACKS.fJab = { clip: 'fJab', active: [0.07, 0.15], range: 2.3, half: 55, dmg: 11, lunge: 1.5, cancel: 0.18, power: 1.4, stop: 0.045, cut: 0, guardBreak: true, snd: 'gunKick', hitSnd: 'kickHit', onHit: (P, e, at) => Fists.onHit(P, e, at) };
ATTACKS.fCross = { clip: 'fCross', active: [0.09, 0.17], range: 2.4, half: 55, dmg: 15, lunge: 1.5, cancel: 0.22, power: 1.8, stop: 0.055, cut: 0, guardBreak: true, snd: 'gunKick', hitSnd: 'kickHit', onHit: (P, e, at) => Fists.onHit(P, e, at) };
ATTACKS.fKick = { clip: 'fKick', active: [0.11, 0.2], range: 2.6, half: 50, dmg: 19, lunge: 1.5, cancel: 0.3, power: 2.4, stop: 0.07, cut: 0, guardBreak: true, snd: 'gunKick', hitSnd: 'kickHit', onHit: (P, e, at) => Fists.onHit(P, e, at) };
ATTACKS.fAir = { clip: 'fAir', active: [9, 9], range: 0, half: 0, dmg: 0, lunge: 0, cancel: 0.16, power: 1, stop: 0, cut: 0, snd: 'gunKick' }; // (a pose only: the blast is Fists.airBlast's)

// ── the kit (heroes.js): Clyde, his fists; routed to by Player.def when Try options → Clyde → Kit says so ──
defineHero('clydeFists', {
  ...HEROES.clyde, id: 'clyde', name: 'Clyde', blade: false,
  counter: null, hud: (ctx, W, H, s, proj) => Fists.hud(ctx, W, H, s, proj), onStreak: null, onHitLoss: null, gather: null, gatherPose: null, carry: null, restore: null,
  reset: (P) => Fists.init(P),
  enter: (P) => { Fists.init(P); if (P.gun && P.gun.form && typeof Gun !== 'undefined') Gun.endForm(P, true); P.fpp = false; if (P.fig) P.fig.setHeadVisible(true); },
  leave: (P) => { P.fists = null; if (P.state === 'fLunge') P.state = 'free'; },
  preUpdate: (P, dt) => Fists.update(P, dt),
  pose: (P, p, dt) => Fists.pose(P, p, dt),
  render: (ent) => { const f = ent.fig; if (!f) return; for (const w of f.weaponParts) w.g.visible = false; if (f.guns) for (const k in f.guns) f.guns[k].visible = false; hideBlade(ent); },
  postUpdate: (P, dt) => { if ((P.state === 'free' || P.state === 'dash') && !(P.sprint && Math.hypot(P.vx, P.vz) > MV.RUN + 1)) P.yaw = Math.atan2(-Math.sin(Cam.yaw), -Math.cos(Cam.yaw)); },
  states: { fLunge: (P, dt) => Fists.lunge(P, dt) },
});
