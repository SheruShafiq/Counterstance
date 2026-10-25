// ─── Counterstance 3D · everything else that can hurt you — all parryable ────
'use strict';

const REACH = 0.3; // the blade meets a projectile slightly before the body does
// co-op (net.js): what's drawn here only for the look of it isn't sent to the partner's machine,
// which draws its own copy; and the hero a hazard is aimed at
const netMute = (d) => { if (typeof Net !== 'undefined') Net.muted += d; };
const coopOn = () => typeof Net !== 'undefined' && Net.connected;

const Threats = {
  projs: [], beams: [], hazards: [], waves: [],
  boxGeo: null, boxMat: null,

  init() {
    this.boxGeo = new THREE.BoxGeometry(1, 1, 1);
    this.boxMat = new THREE.MeshLambertMaterial({ color: '#2a1c24', emissive: '#6a2a10' });
  },
  reset() {
    for (const p of this.projs) if (p.mesh) R.actors.remove(p.mesh);
    this.projs.length = 0; this.beams.length = 0; this.hazards.length = 0; this.waves.length = 0;
    if (typeof Net !== 'undefined') Net.ghosts.clear();
  },

  // ─── projectiles ────────────────────────────────────────────────────────────
  proj(o) {
    const p = Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.12, kind: 'bullet', dmg: 7, weight: 'light', owner: null, barrage: null, index: 0, life: 5, grav: 0, reflected: false, held: false, dead: false, color: COL.red, home: 0, t: 0, ignoreT: 0, size: null }, o);
    if (p.barrage) Combat.liveInc(p.barrage);
    if (p.size) { // physical debris gets a mesh
      p.mesh = new THREE.Mesh(this.boxGeo, this.boxMat); p.mesh.scale.set(p.size[0], p.size[1], p.size[2]);
      p.rx = rand(0, TAU); p.ry = rand(0, TAU); p.vr = rand(-4, 4);
      R.actors.add(p.mesh);
    }
    this.projs.push(p);
    if (typeof Net !== 'undefined') Net.mirrorProj(p); // co-op: made on both machines, real only where it's aimed
    return p;
  },
  bullet(x, y, z, d, owner, barrage, index) { const sp = 22; return this.proj({ x, y, z, vx: d[0] * sp, vy: d[1] * sp, vz: d[2] * sp, r: 0.1, kind: 'bullet', dmg: 7, owner, barrage, index, color: '#ff4a5a' }); },
  fireball(x, y, z, d, owner, barrage, index) { const sp = 10; return this.proj({ x, y, z, vx: d[0] * sp, vy: d[1] * sp, vz: d[2] * sp, r: 0.28, kind: 'fireball', dmg: 10, weight: 'medium', owner, barrage, index, home: 1.4, life: 6, color: COL.ember }); },
  shard(x, y, z, vx, vy, vz, barrage, index) { return this.proj({ x, y, z, vx, vy, vz, r: 0.14, kind: 'shard', dmg: 5, life: 4, barrage, index, color: '#e0b0c0' }); },
  debris(x, y, z, heavy, barrage, index) {
    return this.proj({ x, y, z, vx: rand(-1, 1) + World.wind * 0.3, vy: -2, vz: rand(-1, 1), r: heavy ? 0.55 : 0.28, kind: heavy ? 'beam' : 'tile', dmg: heavy ? 18 : 8, weight: heavy ? 'heavy' : 'light', grav: 26, life: 6, barrage, index, color: COL.ember, marker: true, size: heavy ? [1.6, 0.3, 0.3] : [0.55, 0.08, 0.4] });
  },
  shell(x, y, z, tx, ty, tz, T) { // ballistic arc landing at (tx,ty,tz) in T seconds
    const g = 18;
    Sound.whistle({ pan: panOf(tx, tz), dur: T });
    return this.proj({ x, y, z, vx: (tx - x) / T, vy: (ty - y) / T + 0.5 * g * T, vz: (tz - z) / T, grav: g, r: 0.3, kind: 'shell', dmg: 18, weight: 'heavy', life: T + 2, color: COL.ember, explodes: true });
  },
  crescent(x, y, z, target, tier) {
    const d = [target.x - x, target.y + 1 - y, target.z - z], L = Math.hypot(...d) || 1;
    return this.proj({ x, y, z, vx: d[0] / L * 26, vy: d[1] / L * 26, vz: d[2] / L * 26, r: 0.6, kind: 'crescent', dmg: 26 + tier * 3, owner: Player, reflected: true, target, life: 0.8, color: tierColor(tier, 72), pierced: new Set() });
  },
  groundWave(x, y, z, owner) { const w = { x, y, z, r: 0.4, speed: 9, max: 13, hit: false, shattered: false, owner }; this.waves.push(w); if (typeof Net !== 'undefined') Net.mirrorWave(w); },

  // ─── beams & scripted hazards ───────────────────────────────────────────────
  beam(owner, p, dir, dur, tick, barrage) { const b = { owner, p, dir, dur, tick, t: 0, tickT: 0, barrage, dead: false, contact: null, reflectT: 0, end: [0, 0, 0] }; this.beams.push(b); if (typeof Net !== 'undefined') Net.mirrorBeam(b); return b; },
  lightning(x, z, ghost = false) { // ghost: the host's bolt, drawn on the guest's machine (it strikes there by message)
    const gy = World.groundAt(x, z, Player.y + 0.5);
    netMute(1); try { Sound.thunderWarn({ pan: panOf(x, z) }); } finally { netMute(-1); }
    if (!ghost && coopOn() && Net.host_) Net.send('ev', { t: 'lz', x: r3(x), z: r3(z) });
    this.hazards.push({ k: 'lightning', x, y: gy, z, t: 0, T: 1.15, struck: false, glinted: false, seed: rand(0, 100), ghost });
  },
  debrisRain(n = 6, heavyChance = 0.15, at = Player) {
    const barrage = Combat.newBarrage(null, n, 'hazard');
    this.hazards.push({ k: 'rain', n, i: 0, t: 0, iv: 0.13, barrage, heavyChance, at, cx: at.x + at.vx * 0.5, cz: at.z + at.vz * 0.5 });
    Sound.rumble({ dur: 1.2 });
  },
  artillery(at = Player) {
    const a = rand(0, TAU), fx = at.x + Math.cos(a) * 140, fz = at.z + Math.sin(a) * 140;
    FX.glow(fx, 8, fz, 40, COL.ember, 0.7); FX.glow(fx, 8, fz, 14, '#ffffff', 0.4);
    Sound.say('blastFar', { pan: panOf(fx, fz) });
    this.hazards.push({ k: 'artillery', t: 0, T: 0.6, fx, fz, fired: false, at });
  },
  gust(at = Player) {
    const a = rand(0, TAU), dx = Math.cos(a), dz = Math.sin(a); // blowing along (dx,dz)
    const n = Game.wave >= 9 ? 12 : 9;
    const barrage = Combat.newBarrage(null, n, 'hazard');
    World.windTarget = dx * 8;
    this.hazards.push({ k: 'gust', dx, dz, n, i: 0, t: 0, T0: 1.0, iv: 0.1, barrage, glinted: false, at });
    Sound.whistle({ pan: panOf(at.x - dx * 10, at.z - dz * 10), dur: 1.2 });
  },
  // A marksman on a far roof (GDD 10, "be as creative as possible"). No laser, no glint: you read it by
  // ear, the bolt worked on the side it's coming from, then the shot. Sometimes a second one follows.
  sniper(at = Player) {
    const a = rand(0, TAU), R = 68, sx = at.x + Math.cos(a) * R, sz = at.z + Math.sin(a) * R, sy = at.y + rand(7, 14);
    Sound.boltAction({ pan: panOf(sx, sz) });
    this.hazards.push({ k: 'sniper', t: 0, T: 1.05, sx, sy, sz, at, shots: chance(0.3) ? 2 : 1, fired: 0 });
  },
  // Burning shingles off a roof that's on fire: slow, scattered, drifting after you. Each can be cut back.
  emberFall(at = Player, n = 7) {
    const barrage = Combat.newBarrage(null, n, 'hazard');
    this.hazards.push({ k: 'embers', n, i: 0, t: 0, iv: 0.24, barrage, at, cx: at.x + at.vx * 0.4, cz: at.z + at.vz * 0.4 });
    Sound.emberFall();
  },
  collapse(at = Player, ghost = false, xz = null) { // ghost: drawn on the guest's machine; the slab itself comes as a mirrored shot
    const [x, z] = xz || World.clampInside(at.x + at.vx * 0.3, at.z + at.vz * 0.3, 2);
    if (!ghost && coopOn() && Net.host_) Net.send('ev', { t: 'cz', x: r3(x), z: r3(z) });
    this.hazards.push({ k: 'collapse', x, z, gy: World.groundAt(x, z, at.y + 0.5), t: 0, T: 2.0, fired: false, glinted: false, at, ghost });
    netMute(1); try { Sound.rumble({ dur: 2.4 }); } finally { netMute(-1); }
  },

  // an attack cuts incoming projectiles (destroyed, not reflected)
  cutInSector(P, range, half) {
    for (const p of this.projs) {
      if (p.dead || p.reflected) continue;
      const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz);
      if (d > range + p.r || p.y < P.y - 0.3 || p.y > P.y + 2.4) continue;
      if (d > 0.5 && (dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)) / d < Math.cos(d2r(half))) continue;
      this.slice(p);
    }
  },
  cutAlong(x0, z0, x1, z1, y) {
    for (const p of this.projs) if (!p.dead && !p.reflected && Math.abs(p.y - (y + 1)) < 1.6 && segDist2D(x0, z0, x1, z1, p.x, p.z) < 1.3) this.slice(p);
  },
  slice(p) {
    FX.burst(p.x, p.y, p.z, 10, { speed: [2, 7], colors: ['#fff', p.color], life: [0.08, 0.2] });
    Sound.reflect({ pan: panOf(p.x, p.z) });
    if (p.kind === 'tile' || p.kind === 'beam' || p.kind === 'slab') this.splitDebris(p, false); else this.kill(p);
  },
  kill(p) {
    if (p.dead) return;
    p.dead = true;
    if (p.nid && typeof Net !== 'undefined') { if (p.ghost) Net.ghosts.delete(p.nid); else if (Net.connected && !Net.replaying) Net.send('ev', { t: 'pk', id: p.nid }); } // co-op: its copy on the other machine goes too
    if (p.barrage) Combat.liveDec(p.barrage);
    if (p.mesh) { R.actors.remove(p.mesh); p.mesh = null; }
  },

  // ═════════════════════════════════════════════════════════════════════════
  update(dt) {
    const P = Player;
    for (const p of this.projs) {
      if (p.dead || p.held) continue;
      p.t += dt; p.life -= dt; p.ignoreT = Math.max(0, p.ignoreT - dt);
      if (p.life <= 0) { this.kill(p); continue; }
      if (p.home && !p.reflected && p.t < 1.2) { const H = !p.ghost ? P : typeof Partner !== 'undefined' && Partner.here ? Partner : null; if (H) steerToward(p, H.x, H.y + 1.2, H.z, p.home * dt); } // a copy homes on the hero it's really after
      if (p.reflected && p.target && p.target.alive && p.kind !== 'crescent') { const c = p.target.center; steerToward(p, c[0], c[1], c[2], 9 * dt); }
      if (p.kind === 'crescent' && p.target && p.target.alive) { const c = p.target.center; steerToward(p, c[0], c[1], c[2], 4 * dt); }
      p.vy -= p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.mesh) { p.rx += p.vr * dt; p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.set(p.rx, p.ry, p.rx * 0.5); }
      // world collision (an answer flies true: reflected shots ignore rooftops)
      if (p.kind !== 'crescent' && !(p.reflected && p.target && p.target.alive)) {
        const gy = World.groundAt(p.x, p.z, p.y + 0.3);
        let hit = p.y - p.r * 0.5 <= gy && p.vy <= 0;
        if (World.solidAt(p.x, p.y + 0.05, p.z)) hit = true;
        if (hit) { if (p.ghost) this.kill(p); else { if (TownStructure.active) TownStructure.hit(p.x, p.y, p.z, p.kind === 'slab' ? 2.2 : p.kind === 'beam' ? 1.1 : p.kind === 'fireball' ? 0.8 : 0.3, p.kind === 'slab' ? 6 : p.kind === 'fireball' || p.kind === 'beam' ? 2.5 : 0.7); this.impact(p); } continue; } // a copy just goes: the real one's landing arrives as effects
      }
      if (Math.abs(p.x - P.x) > 80 || Math.abs(p.z - P.z) > 80 || p.y < P.y - 40) { this.kill(p); continue; }
      // player contact
      if (!p.reflected && !p.ghost && p.ignoreT <= 0 && P.state !== 'dead') {
        const dxy = Math.hypot(p.x - P.x, p.z - P.z);
        if (dxy < p.r + P.r + REACH && p.y > P.y - p.r && p.y < P.y + P.hurtH() + p.r) this.touchPlayer(p);
      }
      // reflected / player-owned vs enemies
      if (p.reflected && !p.ghost) {
        for (const e of Enemies.list) {
          if (!e.alive || e.state === 'spawn' || (p.pierced && p.pierced.has(e))) continue;
          if (Math.hypot(p.x - e.x, p.z - e.z) < p.r + e.r + 0.1 && p.y > e.y - p.r && p.y < e.y + e.h + p.r) {
            e.takeHit({ dmg: p.rdmg || p.dmg * 1.8, dir: [p.vx, p.vz], power: p.kind === 'crescent' ? 1.2 : 0.9, kind: 'reflect' });
            FX.burst(p.x, p.y, p.z, 12, { dir: norm3(p.vx, p.vy, p.vz), spread: 1.4, speed: [3, 9], colors: [COL.cyan, '#fff'], life: [0.1, 0.25] });
            FX.star(p.x, p.y, p.z, 0.8, { color: COL.cyan, life: 0.14 });
            Sound.enemyHit({ pan: panOf(p.x, p.z) });
            if (p.pierced) p.pierced.add(e); else { if (p.explodes) this.explode(p.x, p.y, p.z, true); this.kill(p); break; }
          }
        }
      }
      // falling debris hits enemies too — the sky doesn't take sides
      if (!p.reflected && !p.ghost && (p.kind === 'tile' || p.kind === 'beam' || p.kind === 'shell' || p.kind === 'slab')) {
        for (const e of Enemies.list) if (e.alive && e.state !== 'spawn' && Math.hypot(p.x - e.x, p.z - e.z) < p.r + e.r && p.y > e.y && p.y < e.y + e.h) { e.takeHit({ dmg: p.dmg, dir: [p.vx, p.vz], power: 1, kind: 'hazard' }); this.impact(p); break; }
      }
    }
    this.projs = this.projs.filter((p) => !p.dead);

    // beams
    for (const b of this.beams) {
      if (b.dead) continue;
      b.t += dt; b.tickT += dt; b.reflectT = Math.max(0, b.reflectT - dt);
      if (!b.owner.alive || b.t > b.dur) { b.dead = true; continue; }
      const [px, py, pz] = b.p, [dx, dy, dz] = b.dir;
      let len = 40;
      for (let s = 0.5; s < 40; s += 0.4) { const x = px + dx * s, y = py + dy * s, z = pz + dz * s; if (y <= World.groundAt(x, z, y + 0.2) || World.solidAt(x, y, z)) { len = s; break; } }
      // contact: closest approach between the beam and the player's axis
      const hit = segSegClosest(px, py, pz, px + dx * len, py + dy * len, pz + dz * len, P.x, P.y + 0.2, P.z, P.x, P.y + P.hurtH(), P.z);
      b.contact = hit.d < 0.55 && P.state !== 'dead' && !b.ghost ? [px + dx * len * hit.s, py + dy * len * hit.s, pz + dz * len * hit.s] : null;
      b.end = b.contact || [px + dx * len, py + dy * len, pz + dz * len];
      if (b.tickT >= b.tick) {
        b.tickT -= b.tick;
        const idx = Combat.emit(b.barrage);
        if (b.contact) {
          Combat.strike({
            src: b.owner, kind: 'beam', weight: 'light', dmg: 4, x: b.contact[0], y: b.contact[1], z: b.contact[2], fx: px, fy: py, fz: pz, barrage: b.barrage, index: idx,
            onParry: () => { b.reflectT = 0.2; const o = b.owner; if (o.alive) o.hitFlash = 0.5; }, // held, not returned: no damage (a parry never hurts)
          });
        }
      }
      if (b.contact && chance(0.8)) FX.spark(b.contact[0], b.contact[1], b.contact[2], -dx * 6 + rand(-4, 4), -dy * 6 + rand(-2, 4), -dz * 6 + rand(-4, 4), { color: b.reflectT > 0 ? COL.cyan : COL.ember, life: 0.2 });
    }
    this.beams = this.beams.filter((b) => !b.dead);

    // brute shockwaves: expanding rings along the ground
    for (const w of this.waves) {
      w.r += w.speed * dt;
      if (chance(dt * 30)) { const a = rand(0, TAU); FX.shard(w.x + Math.cos(a) * w.r, w.y + 0.05, w.z + Math.sin(a) * w.r, Math.cos(a) * 2, rand(3, 6), Math.sin(a) * 2, { size: rand(0.05, 0.12), color: '#3a2a30', life: 0.6 }); }
      const d = Math.hypot(P.x - w.x, P.z - w.z);
      if (!w.hit && !w.ghost && Math.abs(d - w.r) < 0.45 + P.r && P.y - World.groundAt(P.x, P.z, P.y + 0.3) < 0.45 && P.state !== 'dead') {
        w.hit = true;
        const ux = (P.x - w.x) / (d || 1), uz = (P.z - w.z) / (d || 1);
        Combat.strike({ src: w.owner && w.owner.alive ? w.owner : null, kind: 'wave', weight: 'medium', dmg: 12, x: P.x - ux * 0.4, y: P.y + 0.4, z: P.z - uz * 0.4, fx: w.x, fy: w.y + 0.3, fz: w.z,
          onParry: () => { w.shattered = true; for (let i = 0; i < 12; i++) FX.shard(P.x - ux * 0.5, P.y + 0.3, P.z - uz * 0.5, rand(-4, 4), rand(3, 8), rand(-4, 4), { size: rand(0.06, 0.14), color: '#3a2a30' }); } });
      }
      if (!w.ghost) for (const e of Enemies.list) if (e.alive && e !== w.owner && Math.abs(Math.hypot(e.x - w.x, e.z - w.z) - w.r) < 0.4 && !((w.hitE ||= new Set()).has(e))) { w.hitE.add(e); e.takeHit({ dmg: 10, dir: [e.x - w.x, e.z - w.z], power: 1, kind: 'hazard' }); }
    }
    this.waves = this.waves.filter((w) => w.r < w.max);

    for (const h of this.hazards) this.updateHazard(h, dt);
    this.hazards = this.hazards.filter((h) => !h.done);
  },

  touchPlayer(p) {
    Combat.strike({
      src: p.owner && p.owner !== Player ? p.owner : null, kind: 'projectile', proj: p, weight: p.weight, dmg: p.dmg, hazard: !p.owner,
      x: p.x, y: p.y, z: p.z, fx: p.x - p.vx * 0.2, fy: p.y - p.vy * 0.2, fz: p.z - p.vz * 0.2, barrage: p.barrage, index: p.index,
      onParry: (info) => this.onProjParried(p, info),
      onHit: () => { if (p.explodes) this.explode(p.x, p.y, p.z, false, true); this.kill(p); FX.burst(p.x, p.y, p.z, 6, { speed: [1, 4], colors: [p.color], life: [0.1, 0.2] }); },
      onBlock: () => this.kill(p), onAbsorb: () => this.kill(p), onDodge: () => { p.ignoreT = 0.25; },
    });
  },
  onProjParried(p) {
    p.held = false;
    if (p.kind === 'tile' || p.kind === 'beam' || p.kind === 'slab') { this.splitDebris(p, true); return; }
    // reflect — back to whoever threw it, else the nearest enemy
    let target = p.owner && p.owner.alive && p.owner !== Player ? p.owner : null;
    if (!target) target = lockTarget() || nearestEnemy(p.x, p.y, p.z, 25); // the sky's own shots go to your lock target (GDD 4.6)
    const sp = Math.max(24, Math.hypot(p.vx, p.vy, p.vz) * 1.6);
    let d;
    if (target) { const c = target.center; d = norm3(c[0] - p.x, c[1] - p.y, c[2] - p.z); }
    else d = norm3(-p.vx, Math.abs(p.vy) + 6, -p.vz);
    p.vx = d[0] * sp; p.vy = d[1] * sp; p.vz = d[2] * sp;
    p.reflected = true; p.target = target; p.color = COL.cyan; p.grav = 0; p.life = 2.5; p.home = 0;
    if (p.nid && coopOn()) Net.send('ev', { t: 'pk', id: p.nid, rf: [p.x, p.y, p.z, p.vx, p.vy, p.vz].map(r3) }); // co-op: the copy turns round too
    p.rdmg = p.kind === 'bullet' ? 12 : p.kind === 'fireball' ? 22 : p.kind === 'shell' ? 40 : 10;
    if (p.barrage) { Combat.liveDec(p.barrage); p.barrage = null; }
    Sound.reflect({ pan: panOf(p.x, p.z) });
  },
  splitDebris(p, parried) {
    this.kill(p);
    const heavy = p.kind === 'beam' || p.kind === 'slab', slab = p.kind === 'slab';
    if (slab) { // the sky came down and you cut it in half
      Cam.addTrauma(0.7); Cam.punchZoom(0.06); FX.screenFlash(0.3); FX.shockwave(p.x, p.y, p.z, 1.6, 1.2);
      FX.dust(p.x, p.y, p.z, 26, { speed: 7, size: [0.4, 1] });
      FX.slashLine(p.x, p.y + 3, p.z, p.x, p.y - 3, p.z, { color: '#fff', width: 0.1, life: 0.4 });
    }
    const target = parried && !slab ? lockTarget() || nearestEnemy(p.x, p.y, p.z, 14) : null;
    for (let i = 0; i < 2; i++) {
      const sgn = i ? -1 : 1;
      let vx = rand(-3, 3) + sgn * 3, vy = rand(4, 8), vz = rand(-3, 3) - sgn * 3;
      if (slab) { const a = Player.yaw + Math.PI / 2; vx = Math.sin(a) * sgn * 7; vz = Math.cos(a) * sgn * 7; vy = rand(3, 6); }
      if (target && i === 0) { const c = target.center, d = norm3(c[0] - p.x, c[1] - p.y, c[2] - p.z); vx = d[0] * 22; vy = d[1] * 22; vz = d[2] * 22; }
      const q = this.proj({ x: p.x + sgn * 0.1, y: p.y, z: p.z, vx, vy, vz, r: p.r * 0.7, kind: 'half', dmg: heavy ? 30 : 16, grav: target && i === 0 ? 4 : 22, life: 2.2, color: COL.ember, reflected: true, target: i === 0 ? target : null, size: slab ? [2, 1.2, 1.4] : heavy ? [0.8, 0.3, 0.3] : [0.28, 0.08, 0.4], slabHalf: slab });
      q.rdmg = heavy ? 34 : 18;
    }
    FX.burst(p.x, p.y, p.z, heavy ? 24 : 12, { speed: [3, 10], colors: [COL.ember, COL.gold, '#fff'], life: [0.1, 0.35] });
    Sound.debrisBreak({ pan: panOf(p.x, p.z), heavy });
  },
  impact(p) {
    this.kill(p);
    if (p.explodes) { this.explode(p.x, p.y, p.z, p.reflected); return; }
    if(p.townSlab) {
      // A real falling panel, with the same distance/height rules as its visible landing.
      for(const e of Enemies.list)if(e.alive&&Math.hypot(e.x-p.x,e.z-p.z)<2.6&&Math.abs(e.y-p.y)<2.5)e.takeHit({dmg:35,dir:[e.x-p.x,e.z-p.z],power:1.6,kind:'hazard',launch:4});
      TownStructure.landSlab(p);return;
    }
    if (p.size) {
      const big = p.kind === 'slab' || p.slabHalf;
      if (big) { Cam.addTrauma(0.5); FX.dust(p.x, p.y, p.z, 24, { speed: 6, size: [0.4, 1] }); for (const e of Enemies.list) if (e.alive && Math.hypot(e.x - p.x, e.z - p.z) < 2.6) e.takeHit({ dmg: 60, dir: [e.x - p.x, e.z - p.z], power: 2, kind: 'hazard', launch: 7 }); }
      for (let i = 0; i < (big ? 24 : p.kind === 'beam' ? 10 : 5); i++) FX.shard(p.x, p.y + 0.1, p.z, rand(-4, 4), rand(2, 7), rand(-4, 4), { size: rand(0.05, big ? 0.3 : 0.14), color: '#2a1c22' });
      FX.dust(p.x, p.y, p.z, 5, { speed: 2 });
      Sound.debrisBreak({ pan: panOf(p.x, p.z), heavy: p.kind === 'beam' || big });
      if (p.kind === 'beam') Cam.addTrauma(0.15);
    } else if (p.kind === 'fireball') {
      FX.glow(p.x, p.y, p.z, 1.2, COL.ember, 0.25); FX.burst(p.x, p.y, p.z, 12, { speed: [1, 5], colors: [COL.ember, COL.gold], life: [0.2, 0.5] });
    } else FX.burst(p.x, p.y, p.z, 5, { dir: [0, 1, 0], spread: 1.5, speed: [1, 3], colors: [p.color], life: [0.08, 0.2] });
  },
  explode(x, y, z, friendly, noPlayer = false) {
    const Rr = 2.6;
    FX.glow(x, y, z, 3.4, COL.ember, 0.35); FX.glow(x, y, z, 1.2, '#fff', 0.12);
    FX.ring(x, y + 0.05, z, 0.2, Rr + 0.6, { color: COL.gold, life: 0.35, thick: 0.08, ground: true });
    FX.shockwave(x, y, z, 1.2, 1.5);
    FX.burst(x, y, z, 34, { speed: [3, 12], colors: [COL.ember, COL.gold, '#fff'], life: [0.2, 0.6] });
    FX.dust(x, y, z, 14, { speed: 4, color: '#281e28' });
    for (let i = 0; i < 4; i++) FX.smoke(x + rand(-1, 1), y + 0.5, z + rand(-1, 1), { r: rand(0.8, 1.4), life: 2.2, color: '#1a1216', alpha: 0.5 });
    Sound.say('blast', { pan: panOf(x, z) }); Breakables.blast(x, y, z, Rr, 4); Destruct.hit(x, y, z, Rr * 0.6, 4); Destruct.crater(x, y, z, Rr * 0.4); Impact.hit(6, 'disc', [x, y, z], [0, 1]); // (CS-239)
    Cam.addTrauma(0.35);
    for (const e of Enemies.list) if (e.alive && Math.hypot(e.x - x, e.z - z) < Rr + 0.5 && Math.abs(e.y - y) < 2) e.takeHit({ dmg: friendly ? 50 : 22, dir: [e.x - x, e.z - z], power: 1.6, kind: 'blast', launch: 8 });
    const P = Player;
    if (!friendly && !noPlayer && Math.hypot(P.x - x, P.z - z) < Rr && Math.abs(P.y - y) < 2 && P.state !== 'dead') {
      Combat.strike({ src: null, kind: 'blast', weight: 'medium', dmg: 14, hazard: true, x: lerp(P.x, x, 0.3), y: P.y + 1, z: lerp(P.z, z, 0.3), fx: x, fy: y, fz: z,
        onParry: () => FX.slashLine(P.x - 1.6, P.y + 1, P.z, P.x + 1.6, P.y + 1, P.z, { color: '#fff', width: 0.08, life: 0.3 }) }); // the blast itself can be cut
    }
  },

  updateHazard(h, dt) {
    const P = Player;
    h.t += dt;
    switch (h.k) {
      case 'lightning': {
        netMute(1);
        try { // the look of it (both machines draw their own)
          if (!h.glinted && h.t >= h.T - GLINT_LEAD_HEAVY) { h.glinted = true; Sound.say('glintSky', { pan: 0, heavy: true }); FX.star(h.x, h.y + 12, h.z, 2.2, { color: '#bcd4ff', life: 0.3 }); }
          if (!h.struck && h.t >= h.T) {
            World.lightning = 1; FX.screenFlash(0.35, '#cfe0ff'); FX.keyLight(h.x, h.y + 3, h.z, 3, '#bcd4ff');
            Sound.say('lightning', { pan: panOf(h.x, h.z) });
            Cam.addTrauma(0.35 * clamp01(1.2 - Math.hypot(h.x - P.x, h.z - P.z) / 30)); // a bolt by your partner, far off, barely shakes you
            h.bolt = makeBolt(h.x + rand(-4, 4), h.y + 40, h.z + rand(-4, 4), h.x, h.y, h.z);
            FX.glow(h.x, h.y + 0.3, h.z, 3.5, '#bcd4ff', 0.3);
            FX.burst(h.x, h.y + 0.1, h.z, 28, { dir: [0, 1, 0], spread: 2.4, speed: [3, 12], colors: ['#fff', '#bcd4ff'], life: [0.1, 0.4] });
            FX.ring(h.x, h.y + 0.04, h.z, 0.2, 3, { color: '#bcd4ff', life: 0.4, thick: 0.08, ground: true });
          }
        } finally { netMute(-1); }
        if (!h.struck && h.t >= h.T && h.ghost) h.struck = true; // the copy: the look of it only (the host judges the strike)
        if (!h.struck && h.t >= h.T) {
          h.struck = true;
          for (const e of Enemies.list) if (e.alive && Math.hypot(e.x - h.x, e.z - h.z) < 1.2) e.takeHit({ dmg: 35, dir: [0, 1], power: 1.6, kind: 'bolt' });
          if (Net.host_ && Partner.here && Partner.state !== 'dead' && Math.hypot(Partner.x - h.x, Partner.z - h.z) < 1.15) Net.strikeRemote(null, { kind: 'bolt', weight: 'heavy', dmg: 24, x: Partner.x, y: Partner.y + 2, z: Partner.z, fx: h.x, fy: Partner.y + 20, fz: h.z, hazard: true }); // it found the partner: theirs to answer
          if (Math.hypot(P.x - h.x, P.z - h.z) < 1.15 && P.y < h.y + 6 && P.state !== 'dead') {
            Combat.strike({ src: null, kind: 'bolt', weight: 'heavy', dmg: 24, x: P.x, y: P.y + 2, z: P.z, fx: h.x, fy: P.y + 20, fz: h.z, hazard: true,
              onParry: () => { // caught on the blade, thrown at the nearest enemy
                const tip = P.J.tip;
                h.bolt = makeBolt(h.x + rand(-4, 4), h.y + 40, h.z, tip.x, tip.y, tip.z);
                const e = lockTarget() || nearestEnemy(P.x, P.y + 1, P.z, 22);
                if (e) { const c = e.center; h.bolt2 = makeBolt(tip.x, tip.y, tip.z, c[0], c[1], c[2]); e.takeHit({ dmg: 70, dir: [e.x - P.x, e.z - P.z], power: 2, kind: 'bolt', launch: 6 }); FX.glow(c[0], c[1], c[2], 2.5, '#bcd4ff', 0.3); }
                else h.bolt2 = makeBolt(tip.x, tip.y, tip.z, tip.x + rand(-6, 6), tip.y + 30, tip.z + rand(-6, 6));
                Sound.say('lightning', { pan: 0 });
              } });
          }
        }
        if (h.t > h.T + 0.35) h.done = true;
        break;
      }
      case 'rain': {
        while (h.i < h.n && h.t >= 0.9 + h.i * h.iv) {
          const heavy = chance(h.heavyChance);
          const A = h.at || P; this.aiming = A; // co-op: debris over the partner is real on their machine
          this.debris(h.cx + rand(-2.5, 2.5) + A.vx * 0.3, A.y + 13, h.cz + rand(-2.5, 2.5) + A.vz * 0.3, heavy, h.barrage, Combat.emit(h.barrage)); this.aiming = null;
          h.i++;
        }
        if (h.i >= h.n) { Combat.finish(h.barrage); h.done = true; }
        break;
      }
      case 'artillery': {
        if (!h.fired && h.t >= h.T) {
          h.fired = true;
          const A = h.at || P, T = 1.35, tx = A.x + A.vx * T * 0.6, tz = A.z + A.vz * T * 0.6;
          const sx = A.x + (h.fx - A.x) * 0.2, sz = A.z + (h.fz - A.z) * 0.2;
          this.aiming = A; this.shell(sx, 18, sz, tx, World.groundAt(tx, tz, A.y + 1), tz, T); this.aiming = null; // co-op: a shell at the partner is real on their machine
        }
        if (h.fired) h.done = true;
        break;
      }
      case 'gust': {
        const A = h.at || P;
        if (!h.glinted && h.t >= h.T0 - GLINT_LEAD) {
          h.glinted = true; Sound.say('glintSky', { pan: panOf(A.x - h.dx * 10, A.z - h.dz * 10), heavy: false });
          if (A === P) HUD.edgeWarnAt(A.x - h.dx * 20, A.y + 1, A.z - h.dz * 20); else Net.send('ev', { t: 'ew', p: [A.x - h.dx * 20, A.y + 1, A.z - h.dz * 20].map(r3) }); // the partner's warning, on their screen
        }
        while (h.i < h.n && h.t >= h.T0 + h.i * h.iv) {
          const px = -h.dz, pz = h.dx, off = rand(-1.2, 1.2);
          const sx = A.x - h.dx * 22 + px * off, sz = A.z - h.dz * 22 + pz * off, sy = A.y + 1.2 + rand(-0.5, 0.4);
          const T = 22 / 20;
          this.aiming = A; this.shard(sx, sy, sz, (A.x + px * off * 0.3 - sx) / T, (A.y + 1.1 - sy) / T, (A.z + pz * off * 0.3 - sz) / T, h.barrage, Combat.emit(h.barrage)); this.aiming = null;
          h.i++;
        }
        if (h.i >= h.n) { Combat.finish(h.barrage); World.windTarget = rand(-1.5, 1.5); h.done = true; }
        break;
      }
      case 'sniper': {
        const A = h.at || P;
        while (h.fired < h.shots && h.t >= h.T + h.fired * 0.3) {
          h.fired++;
          const lead = 0.5, tx = A.x + A.vx * lead, ty = A.y + 1.2, tz = A.z + A.vz * lead, d = norm3(tx - h.sx, ty - h.sy, tz - h.sz), sp = 72;
          this.aiming = A; this.proj({ x: h.sx, y: h.sy, z: h.sz, vx: d[0] * sp, vy: d[1] * sp, vz: d[2] * sp, r: 0.12, kind: 'bullet', dmg: 16, weight: 'medium', life: 2.5, color: '#ffb070' }); this.aiming = null;
          FX.glow(h.sx, h.sy, h.sz, 3, '#ffd9a0', 0.12); FX.star(h.sx, h.sy, h.sz, 1.4, { color: '#fff', life: 0.1 });
          Sound.sniperShot({ pan: panOf(h.sx, h.sz) });
        }
        if (h.fired >= h.shots) h.done = true;
        break;
      }
      case 'embers': {
        const A = h.at || P;
        h.cx = lerp(h.cx, A.x, dt * 1.5); h.cz = lerp(h.cz, A.z, dt * 1.5); // it drifts after you
        while (h.i < h.n && h.t >= 0.7 + h.i * h.iv) {
          const x = h.cx + rand(-4.5, 4.5), z = h.cz + rand(-4.5, 4.5);
          this.aiming = A; this.proj({ x, y: A.y + 12, z, vx: rand(-1, 1) + World.wind * 0.4, vy: -3, vz: rand(-1, 1), r: 0.26, kind: 'fireball', dmg: 9, weight: 'light', grav: 9, life: 5, home: 0.5, color: COL.ember, marker: true, barrage: h.barrage, index: Combat.emit(h.barrage) }); this.aiming = null;
          h.i++;
        }
        if (h.i >= h.n) { Combat.finish(h.barrage); h.done = true; }
        break;
      }
      case 'collapse': {
        Cam.trauma = Math.max(Cam.trauma, 0.12 + h.t * 0.06);
        if (!h.glinted && h.t >= h.T - GLINT_LEAD_HEAVY) { h.glinted = true; Sound.say('glintSky', { pan: 0, heavy: true }); }
        if (chance(dt * 20)) { netMute(1); try { FX.dust(h.x + rand(-2, 2), h.gy + 12, h.z + rand(-2, 2), 1, { speed: 0.4, color: '#78585a' }); } finally { netMute(-1); } }
        if (!h.fired && h.t >= h.T - 0.45 && h.ghost) h.fired = true; // the copy: the slab comes from the host as a shot
        if (!h.fired && h.t >= h.T - 0.45) {
          h.fired = true;
          this.aiming = h.at || null;
          const p = this.proj({ x: h.x, y: h.gy + 9, z: h.z, vx: 0, vy: -20, vz: 0, grav: 0, r: 1.1, kind: 'slab', dmg: 30, weight: 'heavy', life: 3, color: COL.ember, size: [4, 1.2, 2.4] });
          p.vr = rand(-0.4, 0.4); this.aiming = null;
        }
        if (h.fired) h.done = true;
        break;
      }
    }
  },

  // ─── per-frame drawing into the FX quad buffers ─────────────────────────────
  render() {
    const t = Time.game;
    for (const p of this.projs) {
      const col = p.reflected ? (p.kind === 'crescent' ? p.color : COL.cyan) : p.color;
      const sp = Math.hypot(p.vx, p.vy, p.vz) || 1, d = [p.vx / sp, p.vy / sp, p.vz / sp];
      switch (p.kind) {
        case 'bullet': case 'shard':
          FX.beamQuad(p.x - d[0] * 0.9, p.y - d[1] * 0.9, p.z - d[2] * 0.9, p.x, p.y, p.z, 0.08, col, 0.9);
          FX.quad(T_GLOW, p.x, p.y, p.z, col, 0.9, 0.22); FX.quad(T_GLOW, p.x, p.y, p.z, '#ffffff', 1, 0.07);
          break;
        case 'fireball': case 'shell':
          FX.quad(T_GLOW, p.x, p.y, p.z, col, 0.85, p.r * 3.2); FX.quad(T_GLOW, p.x, p.y, p.z, '#fff', 0.9, p.r * 1.1);
          FX.beamQuad(p.x - d[0] * 1.4, p.y - d[1] * 1.4, p.z - d[2] * 1.4, p.x, p.y, p.z, p.r * 1.6, col, 0.5);
          if (chance(0.5)) FX.ember(p.x, p.y, p.z, { vx: -p.vx * 0.05 + rand(-0.5, 0.5), vy: -p.vy * 0.05 + rand(0, 1), vz: -p.vz * 0.05 + rand(-0.5, 0.5), life: 0.4, color: col });
          break;
        case 'crescent':
          FX.quad(T_RING, p.x, p.y, p.z, col, 0.9, p.r, { thick: 0.12 }); FX.quad(T_GLOW, p.x, p.y, p.z, col, 0.5, p.r);
          break;
        default: // physical debris: glowing hot edge and a trail of embers
          FX.quad(T_GLOW, p.x, p.y, p.z, p.reflected ? COL.cyan : COL.ember, 0.35, p.r * 1.6);
          if (!p.reflected && chance(0.4)) FX.ember(p.x + rand(-0.3, 0.3), p.y, p.z + rand(-0.3, 0.3), { vy: 1, life: 0.6 });
      }
      if (p.marker && !p.reflected) { // landing marker
        const gy = World.groundAt(p.x, p.z, p.y), dd = p.y - gy;
        if (dd > 0 && dd < 16) { const u = clamp01(1 - dd / 16); FX.quad(T_GROUND_RING, p.x, gy + 0.03, p.z, COL.red, 0.3 + u * 0.6, p.r * (2.6 - u * 1.3), { thick: 0.12 }); }
      }
    }
    for (const b of this.beams) {
      const [px, py, pz] = b.p, e = b.end;
      const grow = clamp01(b.t / 0.08), fade = clamp01((b.dur - b.t) / 0.15), w = 0.32 * grow * fade * (0.8 + Math.random() * 0.4);
      FX.beamQuad(px, py, pz, e[0], e[1], e[2], w * 3, COL.ember, 0.35);
      FX.beamQuad(px, py, pz, e[0], e[1], e[2], w, COL.ember, 1);
      FX.beamQuad(px, py, pz, e[0], e[1], e[2], w * 0.35, '#ffffff', 1);
      if (b.contact) {
        FX.quad(T_GLOW, e[0], e[1], e[2], b.reflectT > 0 ? COL.cyan : COL.ember, 0.9, 1 + w * 2);
        if (b.reflectT > 0 && b.owner.alive) { // split and sent home
          const c = b.owner.center;
          FX.beamQuad(e[0], e[1], e[2], c[0], c[1], c[2], w * 1.8, COL.cyan, 0.5);
          FX.beamQuad(e[0], e[1], e[2], c[0], c[1], c[2], w * 0.5, '#e8feff', 1);
        }
      }
    }
    for (const w of this.waves) {
      const a = 1 - w.r / w.max;
      FX.quad(T_GROUND_RING, w.x, w.y + 0.05, w.z, COL.gold, a, w.r, { thick: 0.05 });
      FX.quad(T_GROUND_RING, w.x, w.y + 0.06, w.z, '#ffffff', a * 0.6, w.r - 0.1, { thick: 0.02 });
    }
    for (const h of this.hazards) {
      if (h.k === 'lightning' && !h.struck) {
        const u = h.t / h.T;
        FX.quad(T_GROUND_RING, h.x, h.y + 0.04, h.z, '#bcd4ff', 0.3 + u * 0.6, 1.2, { thick: 0.05 });
        FX.quad(T_GROUND_RING, h.x, h.y + 0.04, h.z, '#bcd4ff', 0.6, 1.2 * (1 - u), { thick: 0.1 });
        if (Math.floor(t * 20 + h.seed) % 3 === 0) strokeBolt(makeBolt(h.x + rand(-3, 3), h.y + 30, h.z + rand(-3, 3), h.x, h.y, h.z, 10), '#bcd4ff', 0.1 + u * 0.25, 0.03);
      }
      if (h.k === 'lightning' && h.struck) {
        const a = clamp01(1 - (h.t - h.T) / 0.35);
        if (h.bolt) { strokeBolt(h.bolt, '#dfe8ff', a, 0.25 * a + 0.05); strokeBolt(h.bolt, '#ffffff', a, 0.06); }
        if (h.bolt2) { strokeBolt(h.bolt2, COL.cyan, a, 0.25 * a + 0.05); strokeBolt(h.bolt2, '#ffffff', a, 0.06); }
      }
      if (h.k === 'collapse' && !h.fired) {
        const u = h.t / h.T;
        FX.quad(T_SOFT, h.x, h.gy + 0.05, h.z, '#000000', 0.25 + u * 0.4, 1.5 + u * 1.5, { add: false });
        FX.quad(T_GROUND_RING, h.x, h.gy + 0.05, h.z, COL.red, 0.3 + 0.5 * Math.abs(Math.sin(t * 10)), 2.4, { thick: 0.05 });
      }
    }
  },
};

function norm3(x, y, z) { const L = Math.hypot(x, y, z) || 1; return [x / L, y / L, z / L]; }
function steerToward(p, tx, ty, tz, maxAng) {
  const sp = Math.hypot(p.vx, p.vy, p.vz) || 1;
  const cur = [p.vx / sp, p.vy / sp, p.vz / sp], want = norm3(tx - p.x, ty - p.y, tz - p.z);
  const k = Math.min(1, maxAng);
  const n = norm3(lerp(cur[0], want[0], k), lerp(cur[1], want[1], k), lerp(cur[2], want[2], k));
  p.vx = n[0] * sp; p.vy = n[1] * sp; p.vz = n[2] * sp;
}
function lockTarget() { const L = Player.hardLock; return L && L.alive ? L : null; }
function nearestEnemy(x, y, z, maxD = 1e9) {
  let best = null, bd = maxD;
  for (const e of Enemies.list) { if (!e.alive || e.state === 'spawn') continue; const c = e.center; const d = Math.hypot(c[0] - x, c[1] - y, c[2] - z); if (d < bd) { bd = d; best = e; } }
  return best;
}
// closest points between two segments → {d, s (param on first)}
function segSegClosest(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
  const d1 = [bx - ax, by - ay, bz - az], d2 = [dx - cx, dy - cy, dz - cz], r = [ax - cx, ay - cy, az - cz];
  const a = d1[0] * d1[0] + d1[1] * d1[1] + d1[2] * d1[2], e = d2[0] * d2[0] + d2[1] * d2[1] + d2[2] * d2[2], f = d2[0] * r[0] + d2[1] * r[1] + d2[2] * r[2];
  const c = d1[0] * r[0] + d1[1] * r[1] + d1[2] * r[2], b = d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2], den = a * e - b * b;
  let s = den > 1e-8 ? clamp01((b * f - c * e) / den) : 0;
  let t = (b * s + f) / e;
  if (t < 0) { t = 0; s = clamp01(-c / a); } else if (t > 1) { t = 1; s = clamp01((b - c) / a); }
  const px = ax + d1[0] * s - (cx + d2[0] * t), py = ay + d1[1] * s - (cy + d2[1] * t), pz = az + d1[2] * s - (cz + d2[2] * t);
  return { d: Math.hypot(px, py, pz), s };
}
function makeBolt(x1, y1, z1, x2, y2, z2, segs = 14) {
  const pts = [[x1, y1, z1]], L = Math.hypot(x2 - x1, y2 - y1, z2 - z1);
  for (let i = 1; i < segs; i++) { const u = i / segs, j = L * 0.06 * Math.sin(u * Math.PI); pts.push([lerp(x1, x2, u) + rand(-j, j), lerp(y1, y2, u) + rand(-j, j) * 0.3, lerp(z1, z2, u) + rand(-j, j)]); }
  pts.push([x2, y2, z2]);
  const forks = [];
  for (let f = 0; f < 2; f++) { const s = pts[randi(2, segs - 3)]; forks.push([s, [s[0] + rand(-1, 1) * L * 0.12, s[1] - L * rand(0.05, 0.12), s[2] + rand(-1, 1) * L * 0.12]]); }
  return { pts, forks };
}
function strokeBolt(b, col, a, w) {
  for (let i = 1; i < b.pts.length; i++) { const p = b.pts[i - 1], q = b.pts[i]; FX.beamQuad(p[0], p[1], p[2], q[0], q[1], q[2], w, col, a); }
  for (const f of b.forks) FX.beamQuad(f[0][0], f[0][1], f[0][2], f[1][0], f[1][1], f[1][2], w * 0.6, col, a * 0.7);
}
