// ─── Counterstance · the drones (Chapter 3, the roof: HQ, 2026-10-29) ──────────────────────────────────────────────────────────────────
// Storyboard, "[Day 3 · 00:12-00:17] The roof": "Noor, eyes blue, on the next roof, her two drones and a swarm of the taken behind her";
// "a drone clips Vee and she goes down, out cold". HQ: "a drone enemy kind: small and flying, the cast's Noor drones as its body, its rotor
// glow its tell, its dive a blow the one parry answers (rule 1), its fall when cut; a swarm that circles and dives in turns, never all at
// once; co-op first".
// A drone is an enemy of its own kind ('drone', ETYPES) on the enemy's machinery (health, tokens, the strike, the net's puppets), with its
// own mind, body and death set on each one at its spawn (Drones.init, on both machines):
//   · the body (DroneFigure): Noor's drones as the cast draws them at her shoulders (a dark disc, its band lit cold), with four rotors
//     whose glow is the tell: a dim cold idle, white-hot as it winds up a dive. The glow rides the pose's grip channel, so the guest's
//     puppet shows the host's tell with nothing new on the wire.
//   · the swarm: each circles its hero at its own radius and height (out of a standing cut's reach), and the dives come in turns: one at a
//     time at each hero, a breath between them (Drones.next), and the enemies' melee token besides.
//   · the dive: the wind-up (it rises back, the rotors whine, the glow climbs; the glint lands GLINT_LEAD before it arrives), then straight
//     at where the chest was, committed (a step aside and it overshoots): one light blow, the one parry's. Parried, it is knocked out of
//     the air to the ground, downed a while (a cut there finishes it); landed, it climbs back to its circle.
//   · cut, it dies: the rotors die, sparks, and the wreck falls and lies there burning out (a corpse, under Settings → Bodies that stay).
// The story's API: Drones.spawn(x, z, opts), Drones.swarm(n, x, z, opts), Drones.dive(drone, target) (a dive at anyone, a story figure
// too), and Boss.on(id, 'clip', fn): called on the host when a dive lands on someone (fn(drone, { hero })), id the owner's boss id
// ('noor' for her pair and the swarm she calls) or 'drone' for any other. The story puts Vee down and arms the oath there (Oath.arm).
'use strict';

ETYPES.drone = { build: 'caster', hp: 12, posture: 1, speed: 8, scale: 0.34, rim: '#7fd8ff', stance: A.C_STANCE, weapon: 'none', acc: [], fly: true, drone: true };
const DRONE = {
  R: [4.4, 6.8], H: [2.4, 3.1], W: 0.75, // (the circle: its radius and its height over the hero's ground, out of a standing cut's reach; its turn in rad/s)
  tell: 0.6, back: 0.9, speed: 15, reach: 0.95, dmg: 9, out: 0.55, // (the wind-up, how far it rises back in it, the dive's speed, its reach, its blow, the climb after)
  gap: 0.75, gapCoop: 0.55, // (the breath between two dives at one hero; in co-op a little less: two heroes share the swarm)
  lift: 0.3, // (its middle above its feet: where cuts aim and its body hangs)
};
const DRONE_GEO = {}, _dnV = new THREE.Vector3(), _dnE = new THREE.Euler(), _dnC = new THREE.Color(), _dnC2 = new THREE.Color();
// parts placed and merged into one geometry per material (a drone in five draws, not sixteen: eight of them on a phone)
function droneMerge(parts) {
  const P = [], N = [], m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const [g0, x, y, z, ry] of parts) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal; m.makeRotationY(ry || 0).setPosition(x, y, z); nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); } }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return out;
}
function droneGeo() {
  if (DRONE_GEO.body) return DRONE_GEO;
  DRONE_GEO.hull = new THREE.CylinderGeometry(0.17, 0.2, 0.08, 18); DRONE_GEO.cap = new THREE.SphereGeometry(0.12, 14, 6, 0, TAU, 0, Math.PI / 2); DRONE_GEO.cap.translate(0, 0.03, 0);
  DRONE_GEO.band = new THREE.CylinderGeometry(0.205, 0.205, 0.022, 24, 1, true); DRONE_GEO.arm = new THREE.BoxGeometry(0.62, 0.022, 0.035);
  DRONE_GEO.hub = new THREE.CylinderGeometry(0.03, 0.03, 0.05, 8); DRONE_GEO.rotor = new THREE.RingGeometry(0.095, 0.122, 24); DRONE_GEO.rotor.rotateX(-Math.PI / 2); DRONE_GEO.fill = new THREE.CircleGeometry(0.095, 20); DRONE_GEO.fill.rotateX(-Math.PI / 2);
  DRONE_GEO.lens = new THREE.SphereGeometry(0.034, 10, 8);
  const R4 = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [x * 0.22, z * 0.22]);
  DRONE_GEO.body = droneMerge([[DRONE_GEO.hull, 0, 0, 0], [DRONE_GEO.cap, 0, 0, 0], [DRONE_GEO.arm, 0, 0, 0, Math.PI / 4], [DRONE_GEO.arm, 0, 0, 0, -Math.PI / 4], ...R4.map(([x, z]) => [DRONE_GEO.hub, x, 0.03, z])]);
  DRONE_GEO.rings = droneMerge(R4.map(([x, z]) => [DRONE_GEO.rotor, x, 0.06, z])); DRONE_GEO.fills = droneMerge(R4.map(([x, z]) => [DRONE_GEO.fill, x, 0.058, z]));
  return DRONE_GEO;
}
// the body: the ordinary figure's interface (enemies, bodies and the net reach into it) with every part of the person hidden, and the
// drone hung where the enemy is (the group sits at the world's origin, like every figure's)
class DroneFigure extends Figure {
  constructor(build, opts) {
    super(build, { ...opts, weapon: 'none', accessories: [] }); const G = droneGeo();
    this.hide = []; this.group.traverse((o) => { if (o.isMesh || o.isLine || o.isPoints) this.hide.push(o); });
    const dr = this.dr = new THREE.Group(), band = this.bandMat = new THREE.MeshBasicMaterial({ color: '#7fd8ff' }), rot = this.rotorMat = new THREE.MeshBasicMaterial({ color: '#7fd8ff', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), fill = this.fillMat = new THREE.MeshBasicMaterial({ color: '#7fd8ff', transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const M = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); dr.add(q); return q; };
    M(G.body, this.mat); M(G.band, band, 0, -0.005, 0); this.lens = M(G.lens, new THREE.MeshBasicMaterial({ color: '#58bfff' }), 0, -0.035, 0.16); // (the hull, cap, arms and hubs in the ink, its rim the enemy's; the band and the lens lit)
    this.rotors = [M(G.rings, rot), M(G.fills, fill)];
    this.group.add(dr); this.eye = this.lens; this.spin = 0; this.verts = 0; dr.traverse((o) => { if (o.isMesh) this.verts += o.geometry.attributes.position.count; });
  }
  update(J, ent) {
    for (const o of this.hide) o.visible = false;
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0);
    const dr = this.dr; if (this.wreck) return; // (a wreck's body is the wreck's to move: Drones.die)
    const g = clamp01(ent.remote ? (ent.anim.pose.grip || 0) : (ent.glow || 0)), down = (ent.groundedT || 0) > 0.8;
    dr.position.set(ent.x, ent.y + DRONE.lift, ent.z);
    // banked into its velocity, a wobble at rest, tumbling a moment when parried or knocked down
    const vx = ent.vx || 0, vz = ent.vz || 0, c = Math.cos(ent.yaw), s = Math.sin(ent.yaw), fwd = vx * s + vz * c, side = vx * c - vz * s;
    this.spin = Math.max(0, this.spin - 1 / 60); const t = ent.time + ent.seed;
    _dnE.set(clamp(fwd * 0.045, -0.5, 0.5) + Math.sin(t * 3.1) * 0.04 + (down ? 0.35 : 0), ent.yaw, clamp(-side * 0.045, -0.5, 0.5) + Math.sin(t * 2.3) * 0.04 + this.spin * Math.sin(t * 40) * 0.6, 'YXZ');
    dr.rotation.copy(_dnE); dr.scale.setScalar(1);
    // the rotors: thin cold rings at rest, white-hot through a dive's wind-up (the tell) with a glow at its heart that reads at the play
    // camera's distance; dark when downed
    const on = down ? 0.05 : 1; this.rotorMat.opacity = (0.5 + 0.5 * g) * on; this.fillMat.opacity = (0.06 + 0.3 * g * g) * on; for (const m of [this.rotorMat, this.fillMat]) m.color.copy(_dnC.set('#7fd8ff').lerp(_dnC2.set('#fff2d8'), g));
    if (g > 0.05 && g < 0.99 && !down) FX.glow(dr.position.x, dr.position.y + 0.03, dr.position.z, 0.1 + 0.32 * g, g > 0.6 ? '#fff2d8' : '#7fd8ff', 0.02); // (the wind-up's only: on the dive itself, at your chest, it would hide the parry)
    this.bandMat.color.copy(_dnC.set('#7fd8ff').multiplyScalar(down ? 0.3 : 1));
  }
  dispose() { this.group.remove(this.dr); for (const m of [this.bandMat, this.rotorMat, this.fillMat, this.lens.material]) m.dispose(); super.dispose(); } // (the geometries are every drone's: kept)
}

// its pose: the stance, and the rotor glow on the grip channel (the net's snapshot carries the pose: the guest sees the tell)
function procDrone(e, out) { copyPose(e.stancePose, out); out.grip = e.glow || 0; return out; }

const Drones = {
  next: new Map(), at: new Map(), // (the hero → the time the next dive at them may start; the hero → the drone diving at them)
  list() { return Enemies.list.filter((e) => e.alive && e.cfg.drone); },
  // a drone made of an enemy at its spawn (both machines: the host's, and the guest's puppet of it)
  init(e) {
    e.fig.dispose(); e.fig = new DroneFigure(e.build, { rim: e.cfg.rim }); e.r = 0.34; e.h = 0.5; e.glow = 0; e.rope = null; e.ribbon = null;
    Object.defineProperty(e, 'center', { get() { return [this.x, this.y + DRONE.lift, this.z]; }, configurable: true });
    e.glintPoint = () => [e.x, e.y + DRONE.lift + 0.08, e.z];
    e.orbR = DRONE.R[0] + (e.seed % 1) * (DRONE.R[1] - DRONE.R[0]); e.orbH = DRONE.H[0] + ((e.seed * 7.3) % 1) * (DRONE.H[1] - DRONE.H[0]); e.orbW = DRONE.W * (0.85 + ((e.seed * 3.1) % 1) * 0.3);
    e.think = (dt) => this.think(e, dt); e.physics = (dt) => this.physics(e, dt); e.die = (h) => this.die(e, h); e.toIdle = () => { e.state = 'idle'; e.stateT = 0; e.atk = null; e.anim.setProc(procDrone, 0.1); };
    e.anim.setProc(procDrone, 0.001); e.spawnMode = 'fade';
    return e;
  },
  spawn(x, z, opts = {}) { const e = Enemies.spawn('drone', x, z, { spawn: 'fade', ...opts }); if (opts.owner) e.owner = opts.owner; if (opts.y !== undefined) e.y = opts.y; return e; },
  // n drones in a loose cloud round (x, z), coming in from above
  swarm(n, x, z, opts = {}) { const out = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = 1.5 + (i % 3) * 0.9; out.push(this.spawn(x + Math.sin(a) * r, z + Math.cos(a) * r, opts)); } return out; },
  // ── the mind: circling its hero, one dive at a time at each ──
  think(e, dt) {
    const P = e.P; e.anim.setProc(procDrone, 0.1); e.glow = Math.max(0, e.glow - dt * 3);
    const gy = World.groundAt(P.x, P.z, P.y + 0.5);
    if (P.state === 'dead') { e.hoverAt = gy + e.orbH + 1; this.steer(e, e.x, e.z, dt, 4); return; }
    if (e.orbA === undefined) e.orbA = Math.atan2(e.x - P.x, e.z - P.z);
    e.orbA += dt * e.orbW * e.side; const tx = P.x + Math.sin(e.orbA) * e.orbR, tz = P.z + Math.cos(e.orbA) * e.orbR;
    e.hoverAt = Math.max(gy + e.orbH, World.groundAt(e.x, e.z, e.y + 1) + 1.2); this.steer(e, tx, tz, dt, e.cfg.speed * Tune.get('enemySpeed'));
    e.face(P.x, P.z, 6, dt); if (chance(dt * 0.08)) e.side *= -1;
    if (e.cooldown <= 0 && e.distTo(P) < e.orbR + 1.5 && this.mayDive(e, P) && Combat.requestToken(e, 'melee')) this.dive(e, P);
  },
  steer(e, tx, tz, dt, sp) { const dx = tx - e.x, dz = tz - e.z, L = Math.hypot(dx, dz), v = Math.min(sp, L * 2.2); e.vx = approach(e.vx, L ? dx / L * v : 0, 24 * dt); e.vz = approach(e.vz, L ? dz / L * v : 0, 24 * dt); },
  mayDive(e, P) { const d = this.at.get(P); if (d && d.alive && d.state === 'attack') return false; return Time.game >= (this.next.get(P) || 0); },
  // ── the dive: a wind-up the eye can read, then committed, one light blow ──
  dive(e, P, o = {}) {
    if (!e.alive || e.remote) return false; if (e.state === 'attack') e.cancelAttack();
    e.state = 'attack'; e.stateT = 0; e.attackCount++; this.at.set(P, e); Sound.say('drone_tell', { pan: e.pan });
    const at = { t: 0, ph: 'tell', dir: null, went: 0, dist: 0, struck: false, glinted: false };
    const hero = P === Player || P === Partner, chest = () => [P.x, (P.y || 0) + 1.15, P.z];
    at.custom = (dt) => {
      at.t += dt;
      if (at.ph === 'tell') { // rises back off its line, faces in, the rotors climbing
        const c = chest(), dx = c[0] - e.x, dz = c[2] - e.z, L = Math.hypot(dx, dz) || 1; e.face(c[0], c[2], 12, dt);
        e.vx = approach(e.vx, -dx / L * DRONE.back / DRONE.tell * 1.6, 30 * dt); e.vz = approach(e.vz, -dz / L * DRONE.back / DRONE.tell * 1.6, 30 * dt); e.vy = approach(e.vy, 0.6, 20 * dt);
        e.glow = clamp01(at.t / DRONE.tell);
        const T = Math.hypot(c[0] - e.x, c[1] - e.y - DRONE.lift, c[2] - e.z) / DRONE.speed;
        if (!at.glinted && DRONE.tell - at.t + T <= GLINT_LEAD) { at.glinted = true; if (hero) e.glint(false, 0.8); }
        if (at.t >= DRONE.tell) { const ex = c[0] - e.x, ey = c[1] - e.y - DRONE.lift, ez = c[2] - e.z; at.dist = Math.hypot(ex, ey, ez) || 1; at.dir = [ex / at.dist, ey / at.dist, ez / at.dist]; at.ph = 'dive'; at.went = 0; Sound.say('drone_dive', { pan: e.pan }); }
        return;
      }
      if (at.ph === 'dive') { // straight at where the chest was: committed
        e.glow = 1; const v = DRONE.speed; e.vx = at.dir[0] * v; e.vy = at.dir[1] * v; e.vz = at.dir[2] * v; at.went += v * dt;
        const c = chest(), d = Math.hypot(c[0] - e.x, c[1] - e.y - DRONE.lift, c[2] - e.z);
        if (!at.struck && d < DRONE.reach) { at.struck = true; this.strike(e, P, hero); if (e.state !== 'attack') return; }
        if (at.went >= at.dist + 1.2 || World.solidAt(e.x + at.dir[0] * 0.4, e.y + DRONE.lift, e.z + at.dir[2] * 0.4)) { at.ph = 'out'; at.t = 0; }
        return;
      }
      // the climb back to its circle
      e.glow = Math.max(0, e.glow - dt * 3); e.vy = approach(e.vy, 4, 30 * dt); e.brake(dt, 14);
      if (at.t >= DRONE.out) this.end(e, P);
    };
    e.atk = { custom: at.custom, onCancel: () => { e.glow = 0; this.free(e, P); } };
    return true;
  },
  // the blow: a hero's is the strike (the one parry's); anyone else's (a story's figure) lands
  strike(e, P, hero) {
    if (!hero) { this.clipped(e, P); return; }
    const dx = e.x - P.x, dz = e.z - P.z, L = Math.hypot(dx, dz) || 1;
    e.strikeTo({ src: e, kind: 'melee', weight: 'light', dmg: DRONE.dmg, x: P.x + dx / L * 0.5, y: P.y + 1.2, z: P.z + dz / L * 0.5, fx: e.x, fy: e.y + DRONE.lift, fz: e.z,
      onParry: (info) => this.parried(e, info, P), onHit: () => this.clipped(e, P) });
  },
  // parried: knocked out of the air, down on the roof a while (a cut there finishes it)
  parried(e, info, P) {
    if (!e.alive) return; const dx = e.x - P.x, dz = e.z - P.z, L = Math.hypot(dx, dz) || 1;
    e.cancelAttack(); this.free(e, P); e.posture = 0; e.knockDown(); e.vx = dx / L * (info.heavy ? 9 : 6); e.vz = dz / L * (info.heavy ? 9 : 6); e.vy = -10; e.glow = 0; e.fig.spin = 0.6;
  },
  // landed on someone: the story's hook (the host's), then back up to its circle
  clipped(e, P) {
    const id = (e.owner && e.owner.boss && e.owner.boss.id) || 'drone'; Boss.emit(id, 'clip', e, { hero: P });
  },
  end(e, P) { this.free(e, P); e.endAttack(); e.cooldown = Math.max(e.cooldown, 1.4 + (e.seed % 1)); },
  free(e, P) { const T = P || e.P; if (this.at.get(T) === e) this.at.delete(T); this.next.set(T, Time.game + (Net.connected ? DRONE.gapCoop : DRONE.gap)); },
  // ── flight: its own (no hover pull while it dives; a downed one on the roof, then up again) ──
  physics(e, dt) {
    e.groundedT = Math.max(0, (e.groundedT || 0) - dt); const gy = World.groundAt(e.x, e.z, e.y + 0.6);
    if (e.groundedT > 0.8) { e.vy = e.y > gy + 0.02 ? Math.max(-18, e.vy - 30 * dt) : 0; e.brake(dt, e.y > gy + 0.02 ? 2 : 14); }
    else if (e.groundedT > 0) e.vy = approach(e.vy, 3, 20 * dt);
    else if (e.state !== 'attack') e.vy = approach(e.vy, ((e.hoverAt ?? gy + 2.6) - e.y) * 3, 20 * dt);
    const nx = e.x + e.vx * dt, nz = e.z + e.vz * dt; if (World.solidAt(nx, e.y + DRONE.lift, nz)) { e.vx *= -0.3; e.vz *= -0.3; } else { e.x = nx; e.z = nz; }
    e.y = Math.max(gy, e.y + e.vy * dt); [e.x, e.z] = World.clampInside(e.x, e.z, 1); if (e.leash) e.keepIn();
  },
  // ── cut: the rotors die, sparks, and the wreck falls and lies there burning out ──
  die(e, h) {
    if (!e.alive) return; const [dx0, dz0] = h.dir || [0, 1], L = Math.hypot(dx0, dz0) || 1, dx = dx0 / L, dz = dz0 / L;
    e.alive = false; e.cancelAttack(); e.state = 'dead'; Combat.releaseToken(e); Combat.stats.kills++; this.free(e);
    if (Net.host_ && e.netId) Net.send('ev', { t: 'die', id: e.netId, dir: [dx, dz], b: 0, k: e.lastHitBy === 'partner' ? 1 : 0 });
    const c = e.center, k = Settings.get('motionFx') ?? 1;
    for (let i = 0; i < Math.round(14 * k); i++) FX.spark(c[0], c[1], c[2], dx * crand(1, 6) + crand(-4, 4), crand(1, 7), dz * crand(1, 6) + crand(-4, 4), { color: cpick(['#bfefff', '#7fd8ff', '#fff2d8']), life: crand(0.2, 0.55), grav: 18, len: 0.07, width: 0.016 });
    FX.glow(c[0], c[1], c[2], 0.9, '#7fd8ff', 0.18); Sound.say('drone_down', { pan: e.pan });
    Time.freeze(HITS.kill.freeze(h.kind === 'slash' || h.kind === 'finisher' || h.kind === 'dive') * 0.5);
    Enemies.corpses.push(this.wreck(e, dx, dz));
    Game.onEnemyKilled(e); if (Player.def.onKill) Player.def.onKill(Player, e);
  },
  wreck(e, dx, dz) {
    const f = e.fig, dr = f.dr; f.wreck = true; f.rotorMat.opacity = 0; f.fillMat.opacity = 0; f.bandMat.color.set('#1a3a48'); f.lens.material.color.set('#0e1a22');
    const W = { x: e.x, y: e.y + DRONE.lift, z: e.z, vx: e.vx * 0.3 + dx * 3, vy: Math.max(1, e.vy * 0.2) + 2, vz: e.vz * 0.3 + dz * 3, rx: crand(-9, 9), rz: crand(-9, 9), t: 0, life: 40, rest: false, gy: World.groundAt(e.x, e.z, e.y + 1), groups: [f.group], smokeT: 0,
      update(dt) { this.t += dt;
        if (!this.rest) { this.vy -= 26 * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; dr.rotation.x += this.rx * dt; dr.rotation.z += this.rz * dt;
          if (this.y <= this.gy + 0.05) { this.y = this.gy + 0.05; if (this.vy < -4) { this.vy *= -0.3; this.vx *= 0.5; this.vz *= 0.5; this.rx *= 0.4; this.rz *= 0.4; FX.dust(this.x, this.gy, this.z, 3, { speed: 2 }); Sound.say('chip_metal', { pan: panOf(this.x, this.z) }); } else { this.rest = true; dr.rotation.x = crand(-0.25, 0.25); dr.rotation.z = crand(-0.25, 0.25); } } }
        dr.position.set(this.x, this.y, this.z);
        if (this.t < 2.5 && (this.smokeT -= dt) <= 0) { this.smokeT = 0.12; FX.spark(this.x, this.y + 0.05, this.z, crand(-1, 1), crand(1, 3), crand(-1, 1), { color: '#ffb070', life: 0.25, grav: 6, len: 0.03, width: 0.012 }); } },
      dispose() { f.dispose(); } };
    dr.position.set(W.x, W.y, W.z); return W;
  },
};
// every drone made a drone at its spawn, the host's and the guest's puppet alike
{ const s0 = Enemies.spawn.bind(Enemies); Enemies.spawn = function (type, x, z, opts) { const e = s0(type, x, z, opts); if (type === 'drone' && e.alive) Drones.init(e); return e; }; }
