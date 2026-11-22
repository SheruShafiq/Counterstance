// ─── Counterstance 3D · the cycle (CS-030's 00:50 flight; HQ's call FB-1144) ───────────────────────────────────────────
'use strict';
// HQ, 2026-10-29: "The Storyboard has the heroes cross the quarantined town on it, and STORY.md wants 'Vee's terrible driving on the cycle'
// and 'the cycle chase'. No vehicle exists yet: build it as a system." Two seats, co-op first: the driver steers with move, throttles (forward),
// brakes (back) and boosts (dash); the rider shoots from the back with their own attacks at whatever their camera faces (Clyde: "SHOOT ·
// WHERE YOU LOOK"). The driver's machine owns the bike (its place, yaw, speed, lean ride the 'st' snapshot as cy); each machine poses its
// own hero on it. Solo, the stand-in takes the other seat; as the driver its Vee drives badly on purpose (late on the turns, over-steering:
// the character, never a crash of its own). Rule 5: the bike carries the camera, nobody's yaw is turned. Arcade handling: a lean in the
// turns, speed to CAP 36 (hook.js's: past it a thin wall is crossed between steps), barricades to steer round, ramps to fly off. A crash
// throws both off: up, back on with one press (use, F), never a game over. The swap (V) is off while riding: the seats are the story's.
// The route: legs through the town as it stands (home → the chapel square → the quarantine line, its checkpoint, to the works' gate), its
// barricades and ramps the route's own placed objects (World boxes and ramps, so feet meet them too). Live everywhere (FB-1159, 2026-10-29).
// Effects (the lights smeared into trails, the road's lines streaming, the dust and sparks, the boost's trail) ride Settings → Motion (motionFx), the camera's lean Settings → Shake.

const CYC = {
  TOP: 30, BOOST_TOP: 36, CAP: 36, ACC: 19, BOOST_ACC: 26, BRAKE: 34, COAST: 2.2, REV: 6, // m/s, m/s²; CAP: the one limit every speed source passes through
  STEER: 2.4, STEER_HI: 1.1, GRIP: 7, LEAN: 0.62, BOOST_T: 1.1, BOOST_CD: 2.6, GRAV: 26,     // rad/s turning slow and fast; the slide's grip; the lean's most (rad)
  CRASH_V: 15, R: 0.45, LEN: 0.9, SEAT: [0.12, -0.5], SEAT_Y: 0.22, MOUNT_R: 2.6,         // a hit harder than CRASH_V throws them; the seats along the bike (driver, rider)
  BOT_LAG: 0.26, BOT_OVER: 1.55,                                                           // the stand-in's driving: a quarter second late, half again too much
};
const _cv = new THREE.Vector3();

const Cycle = {
  bike: null, mine: null, trip: null, fx: null, hooks: {}, held: false, remoteT: 0, serial: -1, botDrive: false, botSteer: [],
  on(ev, fn) { (this.hooks[ev] ||= []).push(fn); },
  emit(ev, a) { for (const f of this.hooks[ev] || []) try { f(a); } catch (e) { console.warn('cycle hook', ev, e); } },
  get active() { return !!this.bike; },
  ownsBike() { return this.mine === 'driver' || (!Net.connected && !!this.bike) || (this.bike && this.bike.owner === 'local'); },
  at() { const b = this.bike; return b ? { x: b.x, y: b.y, z: b.z, yaw: b.yaw, v: b.v } : null; },

  // ── the API (the story lane's flight wires these) ──
  spawn(at, yaw = 0) {
    const b = this.bike || (this.bike = { mesh: this.build() }); R.scene.add(b.mesh);
    Object.assign(b, { x: at.x ?? at[0], z: at.z ?? at[2] ?? at[1], yaw, v: 0, vx: 0, vz: 0, vy: 0, lean: 0, steer: 0, air: false, boostT: 0, boostCD: 0, crashT: 0, spin: 0, owner: 'local', gy: 0, onRamp: false });
    b.y = World.groundAt(b.x, b.z, 3); b.gy = b.y; return b;
  },
  // a hero onto a seat ('driver' | 'rider'): only this machine's own hero (each machine mounts and poses its own)
  mount(P = Player, seat = this.seatFor(P.hero)) {
    if (!this.bike || P !== Player) return false;
    if (P.state === 'grapple') P.releaseGrapple(false); if (P.attack) P.attack = null;
    this.mine = seat; P.state = 'ride'; P.stateT = 0; P.sprint = false; P.rush = false; P.onGround = true; this.place(P);
    this.bike.owner = seat === 'driver' ? 'local' : 'partner'; this.send({ a: 'mount', seat }); this.emit('mount', { seat, hero: P.hero }); return true; // (behind: the bike is the driver's machine's)
  },
  dismount(P = Player) { if (P !== Player || !this.mine) return; const seat = this.mine; this.mine = null; if (P.state === 'ride') { P.state = 'free'; P.stateT = 0; P.y += 0.1; } this.send({ a: 'off', seat }); this.emit('dismount', { seat, hero: P.hero }); },
  dismountAll() { this.dismount(Player); this.send({ a: 'offAll' }); },
  hold(on = true) { this.held = !!on; this.send({ a: 'hold', on: this.held }); },
  seatFor(hero) { return hero === 'vee' ? 'driver' : 'rider'; }, // (the story's seats: Vee drives, Clyde rides; HQ 2026-10-29)
  // a route, from its first leg's start: the bike down, this machine's hero on its seat, the partner's machine told to do the same
  route(id = 'flight', o = {}) {
    const R0 = CYCLE_ROUTES[id]; if (!R0) return false;
    // (a new trip always enters its leg: the last trip's place serial could equal the new load's, a save carrying the same serial, and the
    // bike never came; the solo Clyde check after the barricade's, 2026-11-05)
    this.serial = null;
    this.trip = { id, leg: o.leg || 0, ended: false }; this.held = false; this.send({ a: 'route', id, leg: this.trip.leg });
    if (Campaign.place !== R0.legs[this.trip.leg] || Game.mode !== 'campaign') { this.pendingMount = true; this.go(R0.legs[this.trip.leg]); }
    else this.enterLeg();
    return true;
  },
  // a leg's place, entered as explored; on the story's flight its clock and its card set in the same call, so no frame shows the exploration
  // card or a 00:00 (HQ, 2026-10-31)
  go(id) { Campaign.start(null, id); if (this.story) { Campaign.clock = FLIGHT.CLOCK[id] ?? Campaign.clock; Game.banner = { text: Campaign.def.name.toUpperCase(), over: 'CHAPTER 3 · DAY 3 · ' + Campaign.clockText(), t: 0 }; } },
  stop() { if (this.mine) this.dismount(Player); this.trip = null; this.held = false; // (the route's end holds the bike: a stopped one is let go, or the next ride starts braked)
    if (this.bike) { R.scene.remove(this.bike.mesh); this.bike = null; } this.clearLeg(); Sound.cycleEngine(0, 0); },
  get ROUTES() { return CYCLE_ROUTES; },

  // ── a leg: the bike at the place's start facing its exit, the route's barricades and ramps placed, both mounted ──
  enterLeg() {
    const T = this.trip, R0 = T && CYCLE_ROUTES[T.id]; if (!R0) return; const id = R0.legs[T.leg], L = R0.place[id] || {}, d = Campaign.def;
    this.serial = Campaign.serial; this.clearLeg(); this.placeLeg(L);
    const [[sx, sz], [ex, ez]] = this.ends(L, d), yaw = Math.atan2(ex - sx, ez - sz), keep = this.bike ? this.bike.v : 0;
    this.spawn({ x: sx, z: sz - (this.story ? 9 : 3) * Math.sign(sz - ez || 1) }, yaw); // (the story's legs 9 m in: the camera behind her clear of the doorway) this.bike.v = T.leg ? Math.min(CYC.TOP, keep) : 0; // (a leg after the first: she rides in at the speed she left the last)
    Player.yaw = yaw; this.mount(Player, this.seatFor(Player.hero)); this.pendingMount = false;
    // the arrival's camera behind the bike (a cut into the place, as Campaign's arrival is; it faces -z, the wrong way on a leg ridden backward)
    { const b = this.bike; Cam.yaw = yaw + Math.PI; Cam.look.set(b.x, 1.3, b.z); Cam.pos.set(b.x - Math.sin(yaw) * 5, 3, b.z - Math.cos(yaw) * 5); }
    if (this.story) this.storyLeg(id);
  },
  // a leg's way: the place's start to its exit, or ridden backward (rev: the Long Streets from the club's end, the flight's first leg)
  ends(L, d = Campaign.def) { return L && L.rev ? [d.exit, d.start] : [d.start, d.exit]; },
  placeLeg(L) {
    const made = this.legObjs = { boxes: [], ramps: [], meshes: [] }, G = new THREE.Group(); G.name = 'cycle route'; R.scene.add(G); made.group = G;
    for (const [x, z, w = 3.2, d = 0.9, h = 1.15] of L.bar || []) { const b = World.box({ x0: x - w / 2, x1: x + w / 2, y0: 0, y1: h, z0: z - d / 2, z1: z + d / 2, cycle: true }); made.boxes.push(b); G.add(this.barrier(x, z, w, d, h)); }
    for (const [x, z, w = 4, d = 7, hi = 1.6, up = '-z'] of L.ramp || []) { const r = { x, z, w, d, lo: 0, hi, up, base: 0 }, n = World.ramps.length; World.ramp(G, r); made.ramps.push(...World.ramps.slice(n)); }
    World.index && World.index();
  },
  clearLeg() {
    if (this.storyKids) { for (const k of this.storyKids) k.dispose(); this.storyKids = null; }
    const L = this.legObjs; if (!L) return; this.legObjs = null;
    World.boxes = World.boxes.filter((b) => !L.boxes.includes(b)); World.ramps = World.ramps.filter((r) => !L.ramps.includes(r)); World.index && World.index();
    if (L.group) { R.scene.remove(L.group); L.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  },

  // ── every frame (game.js): the owner simulates; the other follows the snapshot; riders put back on their seat ──
  frame(dt) {
    if (!this.bike && !this.trip) return;
    const T = this.trip;
    if (T && this.serial !== Campaign.serial && Game.mode === 'campaign' && World.loaded !== false) { if (this.pendingMount || T.leg >= 0) this.enterLeg(); }
    const b = this.bike; if (!b) return;
    const P = Player; if (this.mine && ['hurt', 'stumble', 'deflected', 'free'].includes(P.state)) { P.state = 'ride'; this.place(P); } // (a blow costs health, not the seat)
    if (this.mine && P.state === 'dead') this.mine = null;
    b.crashT = Math.max(0, b.crashT - dt);
    if (!this.ownsBike()) this.follow(dt);
    this.legEnd(); if (!this.bike) return; // (the flight's end took the bike away)
    if (this.story) this.storyTick(dt);
    this.effects(dt);
  },
  // the driver's machine: the bike's motion (called from the driver's ride state, so it runs in the simulation's step)
  drive(dt) {
    const b = this.bike, st = this.botDrive ? this.botInput(dt) : Input.stick(), dh = Input.held('dash'), boostIn = this.botDrive ? b.v > 20 && b.boostCD <= 0 && chance(dt * 0.4) : (dh && !this.dashWas) || Input.take('dash', 0.1); this.dashWas = dh; // (the key's edge: the dash's press is the movement's to take first)
    const ease = this.ease ?? 1, thr = this.held || b.crashT ? -1 : ease < 1 && b.v > CYC.TOP * ease ? Math.min(st[1], 0) : Math.min(st[1], ease), steer = this.held ? 0 : clamp(st[0], -1, 1);
    b.boostCD = Math.max(0, b.boostCD - dt); b.boostT = Math.max(0, b.boostT - dt);
    if (boostIn && b.boostCD <= 0 && !b.air && b.v > 4) { b.boostT = CYC.BOOST_T; b.boostCD = CYC.BOOST_CD; Sound.cycleBoost(); Cam.punchZoom(0.6); }
    const top = b.boostT > 0 ? CYC.BOOST_TOP : CYC.TOP;
    if (!b.air) {
      if (thr > 0.1) b.v += (b.boostT > 0 ? CYC.BOOST_ACC : CYC.ACC) * thr * (1 - Math.max(0, b.v) / (top + 4)) * dt;
      else if (thr < -0.1) b.v = b.v > 0 ? Math.max(0, b.v - CYC.BRAKE * -thr * dt) : Math.max(-CYC.REV, b.v - CYC.ACC * 0.4 * -thr * dt);
      else b.v -= Math.sign(b.v) * Math.min(Math.abs(b.v), CYC.COAST * dt);
      if (b.boostT > 0 && thr > -0.1) b.v += CYC.BOOST_ACC * 0.5 * dt;
      // the turn: quick when slow, wide when fast; steering into the turn leans her into it
      const rate = lerp(CYC.STEER, CYC.STEER_HI, clamp01(Math.abs(b.v) / CYC.TOP)) * Math.sign(b.v || 1) * clamp01(Math.abs(b.v) / 3);
      b.yaw -= steer * rate * dt;
    }
    b.steer = damp(b.steer, steer, 10, dt); b.lean = damp(b.lean, -b.steer * CYC.LEAN * clamp01(Math.abs(b.v) / 18), 7, dt);
    b.v = clamp(b.v, -CYC.REV, Math.min(top, CYC.CAP));
    // where the speed goes: along the heading, the old way kept a moment (a little slide out of a hard turn)
    const hx = Math.sin(b.yaw) * b.v, hz = Math.cos(b.yaw) * b.v, g = b.air ? 0.4 : CYC.GRIP;
    b.vx = damp(b.vx, hx, g, dt); b.vz = damp(b.vz, hz, g, dt);
    const sp = Math.hypot(b.vx, b.vz); if (sp > CYC.CAP) { b.vx *= CYC.CAP / sp; b.vz *= CYC.CAP / sp; }
    this.step(dt);
  },
  // moving it through the world: walls (a crash past CRASH_V), the ground and its ramps (a ramp's lip throws her into the air)
  step(dt) {
    const b = this.bike, n = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vz) * dt / 0.4)), h = dt / n; // (sub-steps: no wall crossed between frames)
    for (let i = 0; i < n; i++) {
      const nx = b.x + b.vx * h, nz = b.z + b.vz * h, fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), y = b.y + 0.55;
      // (an end already in a box, a turn having swung it in, may only move out of it: each move was refused, backing off too, and the bike was
      // glued at the Long Streets' barricade, the QA lane's softlock, 2026-11-04)
      const fwd = b.vx * fx + b.vz * fz, tipIn = fwd < 0 && World.solidAt(b.x + fx * CYC.LEN, y, b.z + fz * CYC.LEN), tailIn = fwd > 0 && World.solidAt(b.x - fx * CYC.LEN * 0.8, y, b.z - fz * CYC.LEN * 0.8);
      const hit = (!tipIn && World.solidAt(nx + fx * CYC.LEN, y, nz + fz * CYC.LEN)) || World.solidAt(nx, y, nz) || (!tailIn && World.solidAt(nx - fx * CYC.LEN * 0.8, y, nz - fz * CYC.LEN * 0.8));
      if (hit) { const v = Math.hypot(b.vx, b.vz); if (v > CYC.CRASH_V) return this.crash(v); b.v = 0; b.vx = -fx * 1.5; b.vz = -fz * 1.5; Sound.cycleBump(v / CYC.CRASH_V); Cam.addTrauma(0.08); break; }
      b.x = nx; b.z = nz;
    }
    const gy = World.groundAt(b.x, b.z, b.y + 0.7);
    if (b.air) { b.vy -= CYC.GRAV * dt; b.y += b.vy * dt; if (b.y <= gy) { const k = clamp01(-b.vy / 14); b.y = gy; b.air = false; b.vy = 0; Sound.cycleLand(k); Cam.kickDir(0, -1, 0, 2.5 + 5 * k); Cam.addTrauma(0.04 + 0.08 * k); this.dust(6 + 10 * k); } } // (the landing: the frame drops a little and settles, a spring: render.js kick)
    else if (gy < b.y - 0.25) { b.air = true; b.vy = b.rise || 0; } // off a ramp's lip (or a kerb): she keeps the climb she had
    else { b.rise = dt > 0 ? clamp((gy - b.y) / dt, -4, 16) : 0; b.y = gy; }
    b.spin += b.v * dt / 0.33;
  },
  crash(v) {
    const b = this.bike; b.crashT = 1.0; b.boostT = 0; this.throwOff(Player, v); b.v = 0; b.vx *= -0.1; b.vz *= -0.1;
    Sound.cycleCrash(clamp01(v / CYC.CAP)); Cam.addTrauma(0.4); FX.burst(b.x, b.y + 0.6, b.z, 22, { speed: [3, 9], colors: ['#ffd08a', '#ff8a3a', '#fff'], life: [0.15, 0.45] });
    this.send({ a: 'crash', v: r3(v) }); this.emit('crash', { v });
  },
  // thrown off along the bike's speed: up again, back on with one press (never a game over)
  throwOff(P, v) {
    if (!this.mine || P !== Player) return; const b = this.bike, fx = Math.sin(b.yaw), fz = Math.cos(b.yaw); this.mine = null; this.wasSeat = this.seatFor(P.hero);
    P.state = 'free'; P.stateT = 0; P.onGround = false; P.vx = fx * v * 0.3; P.vz = fz * v * 0.3; P.vy = 5 + v * 0.1; P.y = b.y + 0.6;
    Prompt.show(`${Touch.on ? 'USE' : Input.label('use')} · BACK ON`, { dur: 3 });
  },
  // back on: one press of use (F) near the bike, once she's down
  remount(P) { // (from the player's real-time half, before the abilities can spend the press: player.js realUpdate)
    const b = this.bike; if (!b || this.mine || !this.trip || P !== Player || P.state !== 'free' || !P.onGround) return;
    if (Input.take('use', 0.15)) this.wantOn = true; // (pressed while still tumbling: kept till she's down)
    const auto = typeof BotBrain !== 'undefined' && BotBrain.ready; // (the stand-in gets back on by itself)
    if (b.crashT > 0.4 || Math.hypot(P.x - b.x, P.z - b.z) > 16 || !(auto || this.wantOn)) return;
    this.wantOn = false; b.crashT = 0; this.upright(); FX.ghost(P, '#8ff4ff', 0.4, 0.2); this.mount(P, this.wasSeat || this.seatFor(P.hero));
  },

  // the bike picked up after a crash: off the wall it hit, facing the way on (the leg's exit), at rest
  upright() { const b = this.bike, d = Game.mode === 'campaign' ? Campaign.def : null; if (!b) return; b.x -= Math.sin(b.yaw) * 1.2; b.z -= Math.cos(b.yaw) * 1.2; if (d) b.yaw = Math.atan2(d.exit[0] - b.x, d.exit[1] - b.z); b.v = 0; b.vx = 0; b.vz = 0; b.lean = 0; },
  // ── the ride state (player.js): the seat's place, the driver's input, the rider free to aim ──
  ride(P, dt) {
    if (!this.bike || !this.mine) { P.state = 'free'; return; }
    if (this.mine === 'driver' && this.ownsBike()) this.drive(dt);
    else if (this.mine === 'rider' && !Net.connected) { this.botDrive = true; this.drive(dt); this.botDrive = false; } // (no partner at all, no stand-in: the bike drives itself, as she would)
    this.place(P);
  },
  place(P) {
    const b = this.bike, k = this.mine === 'rider' ? 1 : 0, s = CYC.SEAT[k], fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
    P.x = b.x + fx * s; P.z = b.z + fz * s; P.y = b.y + CYC.SEAT_Y; P.vx = b.vx; P.vz = b.vz; P.vy = b.vy || 0;
    P.onGround = true; P.airK = 0; P.yaw = b.yaw; P.faceYaw = null; P.coyote = 0.1; // (on the seat even in the air: the camera keeps its distance and its lag through a jump, so the bike holds its size on screen, HQ FB-1151)
  },
  // the partner riding: on this screen they sit on this screen's bike (their own place lags it by the link's ease)
  seatPartner(Q) { const b = this.bike; if (!b) return; const s = CYC.SEAT[this.seatFor(Q.hero) === 'rider' ? 1 : 0]; Q.x = b.x + Math.sin(b.yaw) * s; Q.z = b.z + Math.cos(b.yaw) * s; Q.y = b.y + CYC.SEAT_Y; Q.yaw = b.yaw; },
  // the seated body: the driver tucked over the bars, the rider upright behind; both lean with the bike (anims.js's procedural signature)
  proc(e, out) {
    const b = Cycle.bike, rider = e === Player ? Cycle.mine === 'rider' : Cycle.seatFor(e.hero) === 'rider';
    copyPose(rider ? A.CY_RIDE : A.CY_DRIVE, out); if (!b) return out;
    out.roll = (out.roll || 0) + b.lean * 0.9; out.lean += clamp(b.v / CYC.CAP, 0, 1) * (rider ? 0.06 : 0.14) - (b.air ? 0.12 : 0);
    if (!rider) { out.aR += b.steer * -0.16; out.aL += b.steer * -0.16; out.hdY = -b.steer * 0.25; }
    return out;
  },

  // ── the stand-in at the bars: the route's line, steered for a quarter second late and half again too far (her driving) ──
  botInput(dt) {
    const b = this.bike, T = this.trip, R0 = T && CYCLE_ROUTES[T.id], [, [ex, ez]] = this.ends(R0 && R0.place[R0.legs[T.leg]]), fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), rx = fz, rz = -fx; // (rx, rz: her right)
    // the line: at two distances ahead, the open place across the street nearest the way to the exit (the walls and barricades scanned)
    const gx = ex - b.x, gz = ez - b.z, gl = Math.hypot(gx, gz) || 1, clear = (x, z) => !World.solidAt(x, 0.55, z) && !World.solidAt(x + rx * 0.9, 0.55, z + rz * 0.9) && !World.solidAt(x - rx * 0.9, 0.55, z - rz * 0.9);
    let aim = Math.atan2(gx, gz);
    for (const f of [10 + b.v * 0.35, 5 + b.v * 0.15]) {
      const cx = b.x + gx / gl * f, cz = b.z + gz / gl * f; let best = null, bd = 1e9;
      for (let o = -14; o <= 14; o += 1) { const x = cx + (gz / gl) * o, z = cz - (gx / gl) * o; if (!clear(x, z)) continue; let ok = true; for (let u = 0.1; u < 1; u += 0.1) if (!clear(lerp(b.x, x, u), lerp(b.z, z, u))) { ok = false; break; } if (!ok) continue; const dd = Math.abs(o) + Math.abs(wrapAngle(Math.atan2(x - b.x, z - b.z) - b.yaw)) * 6; if (dd < bd) { bd = dd; best = [x, z]; } }
      if (best) { aim = Math.atan2(best[0] - b.x, best[1] - b.z); break; }
    }
    const want = wrapAngle(aim - b.yaw), q = this.botSteer; q.push([Time.game, clamp(-want * 2.4 * CYC.BOT_OVER, -1, 1)]); // (her driving: half again too much, a quarter second late)
    while (q.length > 1 && q[1][0] <= Time.game - CYC.BOT_LAG) q.shift();
    // (from the bike's own nose, CYC.LEN, where step()'s collision is: scanned from 2 m, a box 0.9 m ahead was never blocked, the QA lane's
    // softlock at the Long Streets' barricade, 2026-11-04)
    let blocked = false; for (let f = CYC.LEN; f < 3 + b.v * 0.5 && !blocked; f += 0.5) blocked = !clear(b.x + fx * f, b.z + fz * f); // (never a crash of her own: a wall dead ahead and she brakes)
    // stopped with the throttle on, whatever is or isn't seen ahead (a nose on a barricade): she backs off a second with the wheel the other
    // way, and goes again (she braked and then sat there for good; the same with Vee in the seat, flight-ride.js at u 0.93)
    const going = !this.held && !b.crashT && (this.ease ?? 1) > 0.1;
    this.botStuck = going && Math.abs(b.v) < (blocked ? 2 : 1) ? (this.botStuck || 0) + dt : 0; if (this.botStuck > 0.6) this.botBack = 1;
    if (this.botBack > 0) { this.botBack -= dt; this.botStuck = 0; return [-q[0][1] || 1, -1]; }
    return [q[0][1], blocked && b.v > 6 ? -1 : 1];
  },

  // ── co-op: the owner's bike rides the snapshot; the other machine eases toward it ──
  netOut() { const b = this.bike; if (!b || !this.ownsBike()) return 0; return [r3(b.x), r3(b.y), r3(b.z), r3(b.yaw), r3(b.v), r3(b.lean), r3(b.steer), b.air ? 1 : 0, this.held ? 1 : 0, b.boostT > 0 ? 1 : 0, b.crashT > 0 ? 1 : 0, this.trip ? this.trip.leg : -1]; },
  netIn(c) {
    if (!c || !this.bike || this.ownsBike()) return; const b = this.bike; this.remote = c; this.remoteT = Time.game;
    if (Math.hypot(c[0] - b.x, c[2] - b.z) > 8) { b.x = c[0]; b.z = c[2]; b.y = c[1]; } // (far off: a cut, not a glide)
  },
  follow(dt) {
    const b = this.bike, c = this.remote; if (!c) return; const age = Math.min(0.15, Time.game - this.remoteT), fx = Math.sin(c[3]), fz = Math.cos(c[3]);
    const tx = c[0] + fx * c[4] * age, tz = c[2] + fz * c[4] * age, k = 1 - Math.exp(-14 * dt);
    b.x += (tx - b.x) * k; b.z += (tz - b.z) * k; b.y += (c[1] - b.y) * k; b.yaw += wrapAngle(c[3] - b.yaw) * k; b.v = c[4]; b.lean = c[5]; b.steer = c[6]; b.air = !!c[7]; b.boostT = c[9] ? 0.1 : 0;
    b.vx = fx * c[4]; b.vz = fz * c[4]; b.spin += b.v * dt / 0.33; this.held = !!c[8];
  },
  send(m) { if (Net.connected && !Net.applyingCycle) Net.send('ev', { t: 'cyc', ...m }); },
  onNet(m) {
    Net.applyingCycle = true;
    try {
      if (m.a === 'story') { this.story = { t: 0, leg: null, said: {}, drone: 3 }; this.storyUI(); }
      else if (m.a === 'flightReq') { if (!Net.guest_) this.flight(); }
      else if (m.a === 'route') { this.trip = { id: m.id, leg: m.leg, ended: false }; if (Game.mode === 'campaign' && Campaign.place === CYCLE_ROUTES[m.id].legs[m.leg]) this.enterLeg(); else this.pendingMount = true; }
      else if (m.a === 'mount' && m.seat === 'driver' && this.bike) this.bike.owner = 'partner';
      else if (m.a === 'off' && m.seat === 'driver' && this.bike && this.mine) this.bike.owner = 'local';
      else if (m.a === 'offAll') this.dismount(Player);
      else if (m.a === 'hold') this.held = !!m.on;
      else if (m.a === 'crash') { if (this.bike) this.bike.crashT = 1; this.throwOff(Player, m.v); this.emit('crash', { v: m.v }); }
      else if (m.a === 'end') { if (this.trip && !this.trip.ended) { this.trip.ended = true; this.emit('end', { id: this.trip.id }); } if (this.story) this.storyEnd(); }
      else if (m.a === 'legReq') { if (!Net.guest_ && this.trip) { this.trip.leg = m.leg; this.pendingMount = true; this.go(CYCLE_ROUTES[this.trip.id].legs[m.leg]); } }
      else if (m.a === 'leg') { if (this.trip) { this.trip.leg = m.leg; this.pendingMount = true; } }
    } finally { Net.applyingCycle = false; }
  },
  // the owner sees the leg's exit reached: the next leg (the host moves the campaign), or the route's end on both machines
  legEnd() {
    const T = this.trip, b = this.bike; if (!T || T.ended || !b || !this.ownsBike() || Game.mode !== 'campaign') return; const R0 = CYCLE_ROUTES[T.id], d = Campaign.def;
    const [[sx, sz], [ex, ez]] = this.ends(R0.place[R0.legs[T.leg]], d), along = ((b.x - sx) * (ex - sx) + (b.z - sz) * (ez - sz)) / (Math.hypot(ex - sx, ez - sz) ** 2 || 1);
    if (along < 0.97) return;
    if (T.leg + 1 < R0.legs.length) { T.leg++; this.send({ a: 'leg', leg: T.leg }); this.pendingMount = true; if (!Net.guest_) this.go(R0.legs[T.leg]); else Net.send('ev', { t: 'cyc', a: 'legReq', leg: T.leg }); }
    else { T.ended = true; this.held = true; this.send({ a: 'end' }); this.emit('end', { id: T.id }); if (this.story) this.storyEnd(); }
  },

  // ── the story's 00:50 flight (CS-030, HQ FB-1163; Storyboard "[Day 3 · 00:50] The flight"): from the roof's end (roof.js's onward) a cut
  // to the bike, about a minute's ride (HQ's GO on the story lane's plan, 2026-10-31): the Long Streets ridden backward from the club's end,
  // the Chapel Square past the lit chapel, the Lower Ring to the works at 01:40 (Rooftop.toWorks, chapter4.js's from there). "The cycle, through the quarantined town: barricades, an AI drone repeating "REMAIN
  // INDOORS", taken people standing still in the streets between waves, waiting." The talk rides as asides (both hands on the bars: never a
  // held talk); the drone's voice every few seconds; the taken stand at the street's edges, blue-eyed and still; the chapel's windows lit.
  // The host runs it (the asides go to the guest by Dialogue's own send); each machine stands its own taken, the same spots.
  flight() {
    if (Net.guest_) { Net.send('ev', { t: 'cyc', a: 'flightReq' }); return true; } // (true: the flight has it, on either machine)
    this.story = { t: 0, leg: null, said: {}, drone: 9 }; this.storyUI();
    // two on the bike, solo too: the roof's stand-in handed over (the roof would let it go as it leaves), or one brought for a solo Clyde
    const R0 = typeof Rooftop !== 'undefined' && Rooftop.scene; if (R0 && R0.f.local) { R0.f.local = false; R0.f.early = false; this.story.local = true; if (!Partner.visible && Partner.local.active) Partner.show(true); } // (the roof's early stand-in, unseen there: seen now)
    else if (!Net.connected && typeof Partner.local !== 'undefined' && !Partner.local.active) { Partner.local.on(); this.story.local = true; }
    this.send({ a: 'story' }); this.route('story', { leg: 0 }); // (out of their room straight to the Long Streets' club end: the garage under the torn roof is no road)
    return true;
  },
  // the legs read as the story's, not Exploration's (the places are entered as explored: their own day's scenes stay out of the night): the
  // heading and the objective, wrapped once on the first flight (campaign.js loads after this file)
  storyUI() {
    if (this.uiWrapped) return; this.uiWrapped = true;
    const o0 = Campaign.objective; Campaign.objective = function () { return Cycle.story ? 'To the works.' : o0.call(this); };
    // one card at a time (HQ, 2026-10-30): while a leg's place card shows, the chapter line and the objective wait under it
    const u0 = Campaign.updateUI; Campaign.updateUI = function () { u0.call(this); if (!this.el || this.el.hidden) return; const card = !!Game.banner, h = this.el.querySelector('.cp-heading'), ob = this.el.querySelector('.cp-objective'); if (!Cycle.story) { if (h.style.visibility) h.style.visibility = ob.style.visibility = ''; return; } h.textContent = `CHAPTER 3 · DAY 3 · ${this.clockText()}`; h.style.visibility = ob.style.visibility = card ? 'hidden' : ''; const sb = this.el.querySelector('.cp-sandbox'); if (sb) sb.hidden = true; };
    // the story's HUD on the body, not the arcade's (HQ, 2026-10-30): Diegetic needs !explore, and the legs are entered as explored; its key help goes with it
    // 00:50 is curfew (HQ, 2026-10-31): the places' ordinary townsfolk and their asides stay out; and a leg ends on the cycle's own line, not
    // through a place's doorway
    if (typeof TownFolk !== 'undefined') { const b0 = TownFolk.build; TownFolk.build = function () { if (!Cycle.story) b0.call(this); }; }
    if (typeof TownLines !== 'undefined') { const t0 = TownLines.tick; TownLines.tick = function () { if (!Cycle.story) return t0.apply(this, arguments); }; }
    const p0 = Campaign.passage; Campaign.passage = function (dt) { if (!Cycle.story) return p0.call(this, dt); };
    if (typeof Diegetic !== 'undefined') { const d0 = Diegetic.on; Diegetic.on = function () { return Cycle.story && Game.mode === 'campaign' ? Settings.get('storyHud') !== 'full' : d0.call(this); }; }
  },
  storyLeg(id) {
    const S = this.story, d = Campaign.def; S.leg = id; S.legT = 0; Campaign.clock = FLIGHT.CLOCK[id] ?? Campaign.clock;
    Game.banner = { text: d.name.toUpperCase(), over: 'CHAPTER 3 · DAY 3 · ' + Campaign.clockText(), t: 0 };
    // the taken, still: pairs at the kerbs along the leg's line, facing the road, every 14 m from a third of the way in
    const [[sx, sz], [ex, ez]] = this.ends(CYCLE_ROUTES.story.place[id], d), L = Math.hypot(ex - sx, ez - sz) || 1, ux = (ex - sx) / L, uz = (ez - sz) / L, kids = this.storyKids = [];
    S.way = [sx, sz, ex, ez]; S.u = 0; S.ease = 0;
    const builds = ['ronin', 'gunner', 'brute', 'ronin', 'dancer'];
    for (let a = L * 0.3, i = 0; a < L * 0.9 && kids.length < FLIGHT.TAKEN; a += 14, i++) for (const side of [-1, 1]) {
      const off = FLIGHT.KERB[id] ?? 7, x = sx + ux * a - uz * side * (off + (i % 2) * 1.2), z = sz + uz * a + ux * side * (off + (i % 2) * 1.2);
      if (World.solidAt && World.solidAt(x, 0.5, z)) continue;
      const w = new Walker(builds[(i * 2 + (side > 0)) % builds.length], { x, y: World.groundAt ? World.groundAt(x, z) : 0, z, yaw: Math.atan2(side * uz, -side * ux), rim: '#8aa4c0' });
      if (w.fig.eye) { w.fig.eye.material.color.set('#58bfff'); w.fig.eye.scale.set(2.2, 3.2, 1); } kids.push(w);
    }
  },
  storyTick(dt) {
    const S = this.story; S.t += dt; if (S.leg == null) return; S.legT += dt;
    if (!Net.guest_ && Net.connected && Partner.here && !S.told && this.trip) { S.told = true; this.send({ a: 'story' }); this.send({ a: 'route', id: this.trip.id, leg: this.trip.leg }); } // (a stand-in linked after the route went out: told once)
    if (this.storyKids) for (const k of this.storyKids) { k.update(dt); if (this.bike) k.face(this.bike.x, this.bike.z, dt, 0.6); } // (their heads follow the bike past: still, not idle)
    { const b = this.bike, w = S.way; if (b && w) S.u = clamp01(((b.x - w[0]) * (w[2] - w[0]) + (b.z - w[1]) * (w[3] - w[1])) / ((w[2] - w[0]) ** 2 + (w[3] - w[1]) ** 2 || 1)); } // (how far along the leg: the beats sit on the road, not the clock)
    if (S.leg === 'chapel') { const C = TownArt.CHAPEL; FX.keyLight(C.aisle, 5.2, 26 + C.dz, 0.9, '#ffc890'); } // "Its windows are lit. Nothing around it is broken."
    // the chapel's beat (the story lane, 2026-10-31): no line; with the chapel in view ahead the bike eases off for 3.5 s (the driver's throttle
    // capped at 60%, never the camera turned: rule 5), the beat's last image
    if (S.leg === 'chapel' && (S.u > 0.04 || S.legT > 0.8) && !S.said.chapel) { S.said.chapel = true; S.ease = 3.5; } this.ease = (S.ease = Math.max(0, S.ease - dt)) > 0 ? 0.6 : 1;
    if (Net.guest_) return;
    const due = S.leg === 'approach' && ((S.u > 0.2 && S.u < 0.3) || (S.u > 0.6 && S.u < 0.7)); // (quiet just before a placed line: the talk keeps its place on the road)
    const moving = this.bike && Math.abs(this.bike.v) > 8; // (the drone over a ride, not a nag: stopped, it waited 7 s and said it again thirty times)
    if ((S.drone -= dt) <= 0 && !Dialogue.asides.length && !due && moving) { S.drone = 7; Dialogue.aside([{ who: 'DRONE', text: 'REMAIN INDOORS.' }]); } // (every 7 s, between the talk, never queued behind it)
    const say = (k, at, lines) => { if (!S.said[k] && S.u >= at) { S.said[k] = true; Dialogue.aside(lines); } };
    if (S.leg === 'approach') say('where', 0.3, [{ who: 'VEE', text: 'The works.' }, { who: 'CLYDE', text: 'The tunnels? We haven\'t been down there since we were—' }, { who: 'VEE', text: 'Sixteen. It\'s warm. Nobody goes there.' }]);
    if (S.leg === 'approach') say('plant', 0.7, [{ who: 'CLYDE', text: 'Because it\'s a black-hole plant.' }, { who: 'VEE', text: 'Because it\'s a black-hole plant.' }]);
  },
  storyEnd() {
    const local = this.story && this.story.local; this.story = null; this.ease = 1; Dialogue.asides = Dialogue.asides.filter((a) => a.who !== 'DRONE'); this.stop(); if (Net.guest_) return; // (the drone's voice stays in the streets)
    if (local && typeof Partner.local !== 'undefined') Partner.local.off(); // (the stand-in the flight kept goes, as the roof's would have: the works brings its own)
    if (typeof Rooftop !== 'undefined' && Rooftop.toWorks) Rooftop.toWorks();
    else Campaign.start({ v: 1, place: 'works', stage: 5, clock: 178800, explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath });
  },

  // ── the look: a dark frame, one cold headlight, a thin amber tail (the OLED look); the engine heard from both seats ──
  build() {
    const G = new THREE.Group(), dark = new THREE.MeshBasicMaterial({ color: '#06070a' }), rim = new THREE.MeshBasicMaterial({ color: '#5a3820' }), L = new THREE.Group(); G.add(L); G.userData.lean = L;
    const wheel = () => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.075, 6, 18), dark); w.rotation.y = Math.PI / 2; const hub = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.01, 4, 24), new THREE.MeshBasicMaterial({ color: '#b0703a' })); hub.rotation.y = Math.PI / 2; const g = new THREE.Group(); g.add(w, hub); return g; };
    const wf = wheel(), wb = wheel(); wf.position.set(0, 0.33, 0.72); wb.position.set(0, 0.33, -0.66); L.add(wf, wb); G.userData.wheels = [wf, wb];
    const edge = new THREE.LineBasicMaterial({ color: '#8a5634', transparent: true, opacity: 0.9 }); // (its edges a dim warm line, so the dark shape reads on a dark street; the cold light is the wrong things', HQ FB-1151)
    const box = (w, h, d, x, y, z, m = dark, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = rx; if (m === dark) o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry), edge)); L.add(o); return o; };
    box(0.26, 0.28, 1.1, 0, 0.62, 0.02); box(0.3, 0.1, 0.62, 0, 0.8, -0.28); box(0.2, 0.42, 0.12, 0, 0.66, 0.6, dark, -0.45); box(0.72, 0.04, 0.05, 0, 1.0, 0.5); // the body, the seat, the forks, the bars
    box(0.27, 0.02, 1.0, 0, 0.77, 0.02, rim); // a cold line along it
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff0d8' })); head.position.set(0, 0.86, 0.72); L.add(head);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.03), new THREE.MeshBasicMaterial({ color: '#ff9a3a' })); tail.position.set(0, 0.84, -0.6); L.add(tail); G.userData.tail = tail;
    G.name = 'cycle'; return G;
  },
  render() {
    const b = this.bike; if (!b) return; const G = b.mesh, U = G.userData;
    G.position.set(b.x, b.y, b.z); G.rotation.set(0, b.yaw, 0); U.lean.rotation.z = -b.lean; U.lean.rotation.x = b.air ? -clamp(b.vy * 0.02, -0.25, 0.25) : 0;
    for (const w of U.wheels) w.rotation.x = b.spin;
    const braking = b.v < -0.5 || (this.mine === 'driver' && Input.stick()[1] < -0.2); U.tail.material.color.set(braking ? '#ff3a2a' : '#ff9a3a'); // (brighter red braking)
  },
  effects(dt) {
    const b = this.bike, m = Settings.get('motionFx'); Sound.cycleEngine(this.mine || (Partner.here && Partner.state === 'ride') ? 1 : 0, Math.abs(b.v), b.boostT > 0);
    const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), sp = Math.abs(b.v), u = clamp01((sp - 10) / 22), boost = b.boostT > 0;
    // the speed, sold on screen (HQ 2026-10-29, FB-1151: "film tricks, never yaw"): the lines out of where she's headed, the town's lights
    // smeared into trails toward it in their own colours (render.js's streak: only what is bright, none round her), the road's own lines
    // streaming past her, the view opening with the speed; all of it Settings → Motion
    if (this.mine && m > 0 && sp > 10) {
      // (no speed lines and no zoom blur: a white overlay greys the black and blurs her; only the lights smear, she stays sharp. HQ FB-1151)
      FX.streak = Math.max(FX.streak, 0.25 + 0.5 * u + (boost ? 0.7 : 0)); FX.streakC = [b.x + fx * 80, b.y + 1.3, b.z + fz * 80]; FX.streakHole = [b.x, b.y + 1, b.z];
      this.laneT = (this.laneT || 0) - dt; if (this.laneT <= 0) { this.laneT = 0.035 / Math.min(1, m); const L = 1.2 + sp * 0.09, rx = fz, rz = -fx;
        for (let i = 0; i < 2; i++) { const o = cpick([-1, 1]) * crand(1.1, 3.6), f = crand(2, 14), x = b.x + fx * f + rx * o, z = b.z + fz * f + rz * o, y = World.groundAt(x, z, b.y + 1) + 0.03;
          FX.slashLine(x, y, z, x - fx * L, y, z - fz * L, { color: cchance(0.25) ? '#ff9a3a' : '#5c5866', width: 0.018 + 0.02 * u, life: 0.09 + 0.05 * u }); } }
    }
    if (m <= 0 || b.air || sp < 8) return; this.fxT = (this.fxT || 0) - dt; if (this.fxT > 0) return; this.fxT = 0.06 / Math.min(1, m);
    FX.dust(b.x - fx * 0.8, b.y + 0.05, b.z - fz * 0.8, 1 + (Math.abs(b.lean) > 0.3 ? 2 : 0), { dir: [-fx, -fz], speed: 3 + b.v * 0.15, color: '#5a5660', size: [0.12, 0.3], life: [0.2, 0.4], up: 0.3 });
  },
  dust(n) { const b = this.bike; if (Settings.get('motionFx') > 0) FX.dust(b.x, b.y + 0.05, b.z, n, { speed: 4, color: '#6a646e', size: [0.2, 0.5], life: [0.3, 0.6], up: 1 }); },
  barrier(x, z, w, d, h) { // a quarantine barricade: dark blocks, one amber stripe, a red lamp
    const g = new THREE.Group(), dark = new THREE.MeshBasicMaterial({ color: '#0a0b0e' });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dark); body.position.set(0, h / 2, 0); g.add(body);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w * 1.002, 0.08, d * 1.02), new THREE.MeshBasicMaterial({ color: '#ff9a3a' })); stripe.position.set(0, h * 0.72, 0); g.add(stripe);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: '#ff3a2a' })); lamp.position.set(w / 2 - 0.15, h + 0.07, 0); g.add(lamp);
    g.position.set(x, 0, z); return g;
  },
};

// The routes: legs through the town's places as they stand, each with its own barricades [x, z, width, depth, height] and ramps
// [x, z, width, depth, height, which way it rises]. The flight (Storyboard "[Day 3 · 00:50] The flight"): home, the chapel square,
// the quarantine line (its own barricades staggered across the avenue, its checkpoint's gate at z 36; two ramps of the route's) to the works' gate
// the flight's clock per leg (Day 3: 00:50 the square, 01:00 the line; the works at 01:40), the taken per leg, their kerb's distance off the line
const FLIGHT = { CLOCK: { approach: 175920, chapel: 176160, ring: 176280 }, TAKEN: 10, KERB: { approach: 5.5, chapel: 8, ring: 9 } }; // (00:52, 00:56, 00:58; the Long Streets' clear lane is 13 m)
const CYCLE_ROUTES = {
  // the story's flight (Cycle.flight): the Long Streets backward (the club's tower behind them, shutters down: barricades staggered about
  // every 80 m in its clear lane, one ramp), the Chapel Square, the Lower Ring's dark market barricaded across, to the works
  story: {
    legs: ['approach', 'chapel', 'ring'],
    place: {
      approach: { rev: true, bar: [[-3, -170, 4], [3.2, -90, 4], [-3.4, 70, 4], [3, 150, 4], [-2.8, 215, 4]], ramp: [[0, -10, 4, 8, 1.6, '+z']] },
      get chapel() { return PLANNED_PLACES ? { bar: [[9, -4, 4], [-10, 22, 5], [5, 33, 4]], ramp: [] } : { bar: [[-13, 24, 4], [13, 12, 5], [-4.5, -21, 5]], ramp: [] }; }, // (read when used: this file loads before town.js, where the switch is) // (round the fountain and between the trees, from the chapel's doors to the gate: the founders' hall, 2026-11-22)
      ring: { bar: [[-6, 44, 6], [6, 18, 6], [-5, -12, 6], [5.5, -42, 6]], ramp: [] },
    },
  },
  flight: {
    legs: ['home', 'chapel', 'line'],
    place: {
      home: { bar: [], ramp: [] }, // (out of the garage: the yard's own walls are the turns)
      get chapel() { return PLANNED_PLACES ? { bar: [[9, -4, 4], [-10, 22, 5], [0, 36, 6]], ramp: [[-8, 30, 4, 7, 1.4, '+z']] } : { bar: [[-13, 24, 4], [13, 12, 5], [0, -21, 6]], ramp: [[0, 2, 4, 7, 1.4, '-z']] }; },
      line: { bar: [], ramp: [[0, 47, 4, 8, 1.8, '-z'], [4, -10, 4, 8, 1.6, '-z']] }, // (the line has its own: barricades staggered across the avenue, the checkpoint's gate at z 36)
    },
    get start() { return { place: 'home', at: TOMBAUGH.find((d) => d.id === 'home').start }; },
    get end() { return { place: 'line', at: TOMBAUGH.find((d) => d.id === 'line').exit, next: 'works' }; },
    get points() { return this.legs.map((id) => { const d = TOMBAUGH.find((q) => q.id === id); return { place: id, from: d.start, to: d.exit }; }); },
  },
};
