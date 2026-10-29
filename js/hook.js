// ─── Counterstance · Vee's hook, the Attack on Titan way (CS-186) ─────────────────────────────────────────────────────────────────
// The user, 2026-10-07: "I do wanna redo Vee's hook too, make it work more like the attack on titan games"; 2026-10-10: "I have very high
// hopes for Vee's grapple hook". A version beside the approved Pathfinder grapple ("soo good, it's beautiful", BOARD §5), never in its
// place: pause → Try options → Vee → Her hook (Variant 'veeHook', localhost only until picked). A is the grapple, untouched (movement.js).
// B is ODM gear, from the research (docs/refs/vee/aot-grapple-research.md, RESEARCH "The Attack on Titan games' ODM gear"):
//   two wires fired from the hips at once (the fan game's Space: a V either side of what you aim at, the pivot their middle), held while X
//   is held (Koei and the fan game: let go and they let go, never sooner than 0.3 s after the shot); a true rope without gas (gravity
//   halved under an anchor above, a pull toward it); gas held (Space) and your speed is never lost, only turned (the fan game's orbit,
//   read in its code: the velocity rotated to ~88° from the anchor, a little faster every second); the stick reels (toward the anchor in,
//   away out: in with gas you fly straight at it at full speed; without, the rope shortens and the speed grows as a skater's spin does);
//   Shift a burst of gas; let go and you keep every bit of it. Attack on a wire bitten into an enemy is Levi's pass (CS-137, S3 ep. 2
//   "Pain", Imai's cut): she rides the line in and spins through them, out the far side.
// The tank (3 s of gas held) fills on any surface, as the grapple's charges do. No HUD for it: an empty tank coughs (less is more).
// Co-op: the partner sees both wires (Hook.ends goes in the state snapshot, net.js; drawn on their body by Hook.drawFor), A's line too.
// The gas plume follows Settings → Motion (motionFx); the wires are gameplay and always drawn.
'use strict';

const ODM = {
  RANGE: 40, SPEED: 170, FAN: 0.06, FAN_MAX: 2.5, SECOND: 0.03, // the hook flies at A's speed; the second a beat behind the first ("chk-chk")
  HOLD_MIN: 0.3, PULL: 26, GRAV_UNDER: 0.5, STEER: 12,           // the fan game: 0.3 s; its pull ~40 u/s² (ours softer: B swings, A hauls)
  GAS_T: 3, GAS_GAIN: 5, THRUST: 14, ORBIT: 1.536, CAP: 36,      // 88°; +5 m/s a second round it, 14 m/s² toward it, up to 36 (the wheel flies at 38)
  PULL_MAX: 18, ORBIT_MIN: 6,                                                  // the pull stops adding once she closes this fast (the speed is the swing's, not the winch's); the orbit takes hold only past 6 m (inside it a 2.5 m loop round the pivot read as a glitch)
  BURST: 8, BURST_COST: 0.5, BURST_CD: 0.3, REEL: 12, REEL_OUT: 8,
  PASS_V: 34, PASS_AT: 3.2,                                      // Levi's pass: in at 34 m/s at least, the spin 3.2 m out
};
// Levi's pass: today's spin cut (guard broken, momentum kept, all round her) at the speed it arrives with, harder; the turns are the drill's
// about the line (Hook.pose), not the spin cut's about the street's up (spin: null: that one stood her up, HQ's gate, 2026-10-29)
ATTACKS.linePass = Object.assign({}, ATTACKS.spinCut, { dmg: 30, cut: 3, stop: 0.05, carry: true, boost: true, spin: null }); // (carry: the street doesn't eat the speed)
const _hv = new THREE.Vector3(), _hp = {}, _hd = {};

const Hook = {
  on(P) { return P === Player && P.hero === 'vee' && !P.def.hook && Variant.is('veeHook', 'B'); },
  st(P) { return P.odm || (P.odm = { gas: ODM.GAS_T, lines: [], firedAt: -9, burstAt: -9, touch: false, plumeT: 0, dryAt: -9 }); },
  held(P) { const o = P.odm; return !!o && (Input.held('grapple') || o.touch); },
  // where a wire leaves her: the launchers at the back of her hips (the anime's gear), left and right
  origin(J, side, out) { const h = side < 0 ? J.hpL : J.hpR; return out.copy(h).addScaledVector(J.F, -0.1).addScaledVector(J.Rt, side * 0.06); },

  // ── X (or HOOK on a phone): both wires out ──
  fire(P, touch) {
    if (touch && !Unlocks.go('grapple')) return;
    const o = this.st(P); o.touch = !!touch;
    if (o.lines.length || P.grapple || P.hook || ['dead', 'release', 'gather', 'strain', 'iai', 'mantle'].includes(P.state)) return;
    const a = this.target(P), J = P.J; o.firedAt = P.time;
    for (const side of [-1, 1]) {
      const from = this.origin(J, side, _hv), L0 = a ? Math.hypot(a.x - from.x, a.y - from.y, a.z - from.z) : 0;
      let tx, ty, tz, miss = !a;
      if (a && a.pair) { const q = a.pair[side]; tx = q.x; ty = q.y; tz = q.z; } // one wire into each side of the street
      else if (a && !a.actor) { // the V: each wire to a point beside the aim, onto whatever is there; nothing there and it takes the middle
        const dx = (a.x - from.x) / L0, dz = (a.z - from.z) / L0, lh = Math.hypot(dx, dz) || 1, off = Math.min(ODM.FAN_MAX, L0 * ODM.FAN) * side;
        const px = a.x + (dz / lh) * off, pz = a.z - (dx / lh) * off, rx = px - from.x, ry = a.y - from.y, rz = pz - from.z, rl = Math.hypot(rx, ry, rz);
        const hit = World.raycast(from.x, from.y, from.z, rx / rl, ry / rl, rz / rl, rl + 1.5);
        if (hit && hit.d > rl - 3) { tx = hit.x; ty = hit.y; tz = hit.z; } else { tx = a.x; ty = a.y; tz = a.z; }
      } else if (a) { tx = a.x; ty = a.y; tz = a.z; }
      else { const c = R.camera; c.getWorldDirection(_v3); tx = from.x + _v3.x * 30; ty = from.y + _v3.y * 30; tz = from.z + _v3.z * 30; } // open sky: out and back
      const d = Math.hypot(tx - from.x, ty - from.y, tz - from.z);
      o.lines.push({ side, tx, ty, tz, t: side > 0 ? -ODM.SECOND : 0, T: d / ODM.SPEED, miss, back: false, bit: false, actor: (a && a.actor) || null, ledge: side < 0 && a ? a.ledge : null });
    }
    Sound.odmFire(o.lines[0].T); const h = J.hip; FX.burst(h.x, h.y, h.z, 6, { speed: [3, 8], colors: ['#ffffff', '#8ff4ff'], life: [0.05, 0.14] }); // (the launchers' spit; a gas puff here bloomed over the camera)
  },
  // what to bite: what the crosshair is on if it can hold (the grapple's own aim: an enemy, your partner, a wall's lip, a wall); else a look
  // round ahead and above, wide (a street's walls sit 40° out), for the best on each side: both found, one wire into each (the anime's
  // street: the pivot above the middle of it, and she flies straight down it); one side only, the rooftop finder's edge or that one; Koei's
  // "the game aims for you"
  target(P) {
    P.updateAim(); const a = P.aim; P.aim = null;
    if (a && (a.actor || a.ledge || Math.abs(a.ny) < 0.5 || a.ny < -0.5) && a.dist > 1.8 && a.dist <= ODM.RANGE) return a;
    const sp = Math.hypot(P.vx, P.vz), f = Cam.forward(_v1), base = sp > 3 ? Math.atan2(P.vx, P.vz) : Math.atan2(f.x, f.z), rx = Math.cos(base), rz = -Math.sin(base);
    const best = { [-1]: null, [1]: null };
    for (const pitch of [0.85, 0.6, 0.38, 0.22, 0.12]) for (const dy of [0, -0.35, 0.35, -0.7, 0.7, -1.05, 1.05]) { // (35 rays, once a press)
      const yaw = base + dy, hit = World.raycast(P.x, P.y + 1.6, P.z, Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch), ODM.RANGE);
      if (!hit || hit.d < 4 || hit.y < P.y + 3) continue; // (an anchor above: a swing, not a drag along the street)
      const lat = (hit.x - P.x) * rx + (hit.z - P.z) * rz, side = lat < 0 ? 1 : -1, score = hit.y - P.y - Math.abs(dy) * 2;
      if (!best[side] || score > best[side].score) best[side] = { ...hit, dist: hit.d, score, lat };
    }
    const L = best[-1], R_ = best[1];
    if (L && R_) return Object.assign({}, L.score > R_.score ? L : R_, { pair: { [-1]: L, [1]: R_ } });
    return P.swingAnchor() || L || R_;
  },
  touchUp(P) { if (P.odm) P.odm.touch = false; },

  // ── every step, after the state machine (movement.js moveAfter) ──
  update(P, dt) {
    const o = P.odm; if (!o) return;
    if (P.onGround || P.state === 'wallrun' || P.state === 'climb') o.gas = ODM.GAS_T; // any surface fills the tank
    if (!(P.grapple && P.grapple.odm)) { Sound.odmReel(0); Sound.odmGas(0); } // off the wires, the winch and the jet stop
    if (!o.lines.length) return;
    const J = P.J, on = P.grapple && P.grapple.odm, keep = this.held(P) || P.time - o.firedAt < ODM.HOLD_MIN;
    for (const l of o.lines) {
      l.t += dt;
      if (l.actor && !l.back) { const e = l.actor; if (e === Partner ? !Partner.here : !e.alive) { l.actor = null; this.retract(P, l); } else { const c = e === Partner ? [Partner.x, Partner.y + 1.1, Partner.z] : e.center; l.tx = c[0]; l.ty = c[1]; l.tz = c[2]; } }
      if (l.back) continue;
      if (!l.bit && l.t >= l.T) { if (l.miss || !keep) this.retract(P, l); else { l.bit = true; this.bite(P, l); } }
    }
    if (on && (!keep || o.lines.every((l) => l.back))) P.releaseGrapple(false); // let go of X: the wires let go, the speed stays
    if (!(P.grapple && P.grapple.odm)) for (const l of o.lines) if (l.bit && !l.back) this.retract(P, l); // anything else ended it (a dash, a cut, a hit)
    o.lines = o.lines.filter((l) => !(l.back && l.t >= l.T));
    if (!o.lines.length) Sound.grappleStow();
  },
  retract(P, l) { // the wire comes home along its own length
    const f = this.origin(P.J, l.side, _hv), d = Math.hypot(l.tx - f.x, l.ty - f.y, l.tz - f.z); l.back = true; l.bit = false; l.t = 0; l.T = Math.max(0.1, d / (ODM.SPEED * 0.8));
  },
  bite(P, l) {
    FX.star(l.tx, l.ty, l.tz, 0.45, { color: '#8ff4ff', life: 0.16 }); FX.burst(l.tx, l.ty, l.tz, 6, { speed: [2, 5], colors: ['#ffffff', '#8ff4ff'], life: [0.08, 0.2] });
    if (!l.actor) FX.dust(l.tx, l.ty, l.tz, 4, { speed: 2.5 });
    Sound.odmBite();
    if (P.grapple && P.grapple.odm) return; // the second bite: the pivot moves to the middle (state)
    if (['dead', 'release', 'gather', 'strain', 'hurt', 'iai', 'mantle'].includes(P.state)) { this.retract(P, l); return; }
    P.leaveMoveState(); if (P.state === 'attack') P.attack = null;
    const d = Math.hypot(l.tx - P.x, l.ty - (P.y + 1.2), l.tz - P.z) || 1;
    P.grapple = { odm: true, x: l.tx, y: l.ty, z: l.tz, L: d, actor: l.actor, ledge: l.ledge, ghostT: 0, pass: false };
    if (P.onGround) P.vy = Math.max(P.vy, 5); // the bite lifts her off her feet
    const ux = (P.x - l.tx) / d, uy = (P.y + 1.2 - l.ty) / d, uz = (P.z - l.tz) / d, vr = P.vx * ux + P.vy * uy + P.vz * uz;
    if (vr > 0) { P.vx -= ux * vr; P.vy -= uy * vr; P.vz -= uz * vr; } // the rope takes what pulls away from it, keeps the rest
    P.state = 'grapple'; P.stateT = 0; P.onGround = false; P.anim.setProc(procGrapple, 0.06);
    Cam.punchZoom(-0.03); Cam.addTrauma(0.08);
  },

  // ── before the movement input (movement.js moveInput): Shift on the wires is a burst of gas, not a dash off them ──
  preInput(P) {
    const o = P.odm; if (!o || !Input.peek('dash', 0.1)) return; Input.take('dash');
    if (P.time - o.burstAt < ODM.BURST_CD) return;
    if (o.gas <= 0) return this.dry(P);
    const mv = P.worldMove(Input.stick()), m = Math.hypot(mv[0], mv[1]), sp = Math.hypot(P.vx, P.vy, P.vz) || 1;
    const bx = m > 0.2 ? mv[0] / m : P.vx / sp, bz = m > 0.2 ? mv[1] / m : P.vz / sp, by = m > 0.2 ? 0 : P.vy / sp;
    P.vx += bx * ODM.BURST; P.vy += by * ODM.BURST + 1; P.vz += bz * ODM.BURST; o.gas = Math.max(0, o.gas - ODM.BURST_COST); o.burstAt = P.time;
    Sound.odmBurst(); P.gasPuff(Settings.get('motionFx') > 0 ? 1 : 0); Cam.punchZoom(0.03);
  },
  plume(P, o, dt) { // the gas behind her while it's held (Settings → Motion)
    if ((o.plumeT -= dt) > 0 || Settings.get('motionFx') <= 0) return; o.plumeT = 0.07; const hp = P.J.hip, sp = Math.hypot(P.vx, P.vy, P.vz) || 1;
    FX.dust(hp.x - P.vx / sp * 0.3, hp.y, hp.z - P.vz / sp * 0.3, 2, { dir: [-P.vx / sp, -P.vz / sp], speed: 4, color: '#dfe6ee', size: [0.1, 0.24], life: [0.15, 0.3], up: -P.vy / sp * 2 });
  },
  dry(P) { const o = P.odm; if (P.time - o.dryAt > 0.6) { o.dryAt = P.time; Sound.grappleDry(); } },
  puff(P, k) { const m = Settings.get('motionFx'); if (m > 0) P.gasPuff(k * Math.min(1, m)); },

  // the one speed limit on the wires: every source (the gas, the orbit, gravity, the stick, the reel, a burst) passes through it before she
  // moves (HQ, 2026-10-29: the orbit reached 39.9 m/s past CAP 36; past it a thin wall can be crossed between steps and the camera's lag stretches)
  cap(P) { const sp = Math.hypot(P.vx, P.vy, P.vz); if (sp > ODM.CAP) { const k = ODM.CAP / sp; P.vx *= k; P.vy *= k; P.vz *= k; } },
  // ── on the wires (movement.js stateGrapple) ──
  state(P, dt, mv) {
    const g = P.grapple, o = this.st(P), bit = o.lines.filter((l) => l.bit && !l.back);
    if (!bit.length) return P.releaseGrapple(false);
    g.x = 0; g.y = 0; g.z = 0; for (const l of bit) { g.x += l.tx / bit.length; g.y += l.ty / bit.length; g.z += l.tz / bit.length; } // two wires in: the pivot is their middle
    let dx = g.x - P.x, dy = g.y - (P.y + 1.2), dz = g.z - P.z; const d = Math.hypot(dx, dy, dz) || 1e-4; dx /= d; dy /= d; dz /= d;
    let sp = Math.hypot(P.vx, P.vy, P.vz);
    if (g.pass) { // Levi's pass: straight down the line at them, and the spin as they arrive
      const v = Math.min(ODM.CAP, Math.max(sp, ODM.PASS_V)); P.vx = dx * v; P.vy = dy * v; P.vz = dz * v; P.move(dt); Sound.odmGas(1); Sound.odmReel(1); // (full gas down the line)
      if (P.state !== 'grapple') return;
      if (!g.actor || !g.actor.alive || d < ODM.PASS_AT) return this.passCut(P);
      if ((g.ghostT -= dt) <= 0) { g.ghostT = 0.04; FX.ghost(P, '#8ff4ff', 0.3, 0.16); }
      return;
    }
    const hl = Math.hypot(dx, dz) || 1, m = Math.hypot(mv[0], mv[1]), fwd = m > 0.2 ? (mv[0] * dx + mv[1] * dz) / hl : 0;
    const reel = clamp(-fwd, -0.8, 0.8), gas = Input.held('jump') && o.gas > 0; o.reel = reel; o.gasOn = gas; // (o.reel, o.gasOn: the flight's pose reads them, below)
    const hs = Math.hypot(P.vx, P.vz); if (hs > 2) P.yaw += wrapAngle(Math.atan2(P.vx, P.vz) - P.yaw) * (1 - Math.exp(-10 * dt)); // she faces where she flies (her body, never the camera: rule 5)
    if (Input.held('jump') && o.gas <= 0) this.dry(P);
    P.vy -= MV.GRAV * (dy > 0.2 ? ODM.GRAV_UNDER : 1) * dt; // under an anchor above, gravity is halved (the fan game)
    if (m > 0.2) { const sx = mv[0] / m - (dx / hl) * fwd / m, sz = mv[1] / m - (dz / hl) * fwd / m; P.vx += sx * ODM.STEER * dt; P.vz += sz * ODM.STEER * dt; } // the stick's sideways part steers round it
    sp = Math.hypot(P.vx, P.vy, P.vz);
    if (gas && sp > 2 && (P.vx * dx + P.vy * dy + P.vz * dz > 0 || d < ODM.ORBIT_MIN)) { // gas, closing on it: the pull and the thrust (the fan game: "roughly twice" the speed)
      const k = (sp < ODM.CAP ? ODM.THRUST : 0) * dt / sp, pl = d < ODM.ORBIT_MIN ? 0 : ODM.PULL * dt; P.vx += P.vx * k + dx * pl; P.vy += P.vy * k + dy * pl; P.vz += P.vz * k + dz * pl;
      o.gas = Math.max(0, o.gas - dt); g.L = d; this.plume(P, o, dt);
    } else if (gas && sp > 2) { // gas, past it: the orbit, the speed kept and turned, never lost
      const wx = P.vx / sp, wy = P.vy / sp, wz = P.vz / sp, th = Math.acos(clamp(dx * wx + dy * wy + dz * wz, -1, 1)), maxA = ODM.ORBIT * (1 + reel);
      let ox = wx, oy = wy, oz = wz; const s = Math.sin(th);
      if (th > maxA && s > 1e-3) { const a = Math.sin(th - maxA) / s, b = Math.sin(maxA) / s; ox = dx * a + wx * b; oy = dy * a + wy * b; oz = dz * a + wz * b; }
      const v = sp < ODM.CAP ? Math.min(ODM.CAP, sp + ODM.GAS_GAIN * dt) : sp; P.vx = ox * v; P.vy = oy * v; P.vz = oz * v;
      o.gas = Math.max(0, o.gas - dt); g.L = d; this.plume(P, o, dt);
    } else { // the rope: a pull toward the anchor, its length kept, the stick reeling it in (the speed grows as it shortens) or out
      if (P.vx * dx + P.vy * dy + P.vz * dz < ODM.PULL_MAX) { P.vx += dx * ODM.PULL * dt; P.vy += dy * ODM.PULL * dt; P.vz += dz * ODM.PULL * dt; }
      const L0 = Math.min(g.L, d); g.L = clamp(L0 + (reel < 0 ? reel / 0.8 * ODM.REEL : reel / 0.8 * ODM.REEL_OUT) * dt, 1.2, ODM.RANGE);
      // reeled in on a taut rope: the speed round it grows as it shortens (only the reel's share; the pull's shortening grew it to 39 m/s)
      if (reel < 0 && g.L < L0 && d >= L0 - 0.3) { const vr = P.vx * -dx + P.vy * -dy + P.vz * -dz, k = Math.min(1.5, L0 / g.L); P.vx = (P.vx + dx * vr) * k - dx * vr; P.vy = (P.vy + dy * vr) * k - dy * vr; P.vz = (P.vz + dz * vr) * k - dz * vr; }
      const gnd = World.groundAt(P.x, P.z, P.y + 1); if (P.y - gnd < 1.4 && P.vy < 0) g.L = Math.max(2, g.L - 14 * dt); // the street comes up: the rope shortens
    }
    this.cap(P); P.move(dt); if (P.state !== 'grapple') return;
    dx = P.x - g.x; dy = P.y + 1.2 - g.y; dz = P.z - g.z; const d2 = Math.hypot(dx, dy, dz) || 1e-4;
    if (!gas && d2 > g.L) { dx /= d2; dy /= d2; dz /= d2; const vr = P.vx * dx + P.vy * dy + P.vz * dz; if (vr > 0) { P.vx -= dx * vr; P.vy -= dy * vr; P.vz -= dz * vr; } } // a rope at its length takes what pulls off it
    sp = Math.hypot(P.vx, P.vy, P.vz);
    Sound.odmReel(Math.min(1, sp / 36) * (gas ? 0.9 : 0.55)); Sound.odmGas(gas ? Math.min(1, sp / 36) : 0); // (the gear's own: audio.js)
    if (sp > 14 && (g.ghostT -= dt) <= 0) { g.ghostT = 0.05; FX.ghost(P, '#8ff4ff', 0.24, 0.16); }
    if (d2 < (g.actor ? 2.3 : 1.9)) return P.releaseGrapple(true); // arrived (a wall's lip: up and over, movement.js)
    if (P.onGround && P.stateT > 0.3 && g.y < P.y + 1.5) return P.releaseGrapple(false);
  },
  // attack on a wire bitten into an enemy (vee.js attackInput): she commits down the line
  pass(P) {
    const g = P.grapple; if (!g || !g.odm || !g.actor || g.actor === Partner || !g.actor.alive || g.pass) return false;
    if (Math.hypot(g.x - P.x, g.y - P.y - 1.2, g.z - P.z) < ODM.PASS_AT + 1) return false; // too close for a run-up: the ordinary cut (Koei: "insufficient acceleration")
    g.pass = true; g.ghostT = 0; Sound.say('grappleArc'); const h = P.J.hip; FX.burst(h.x, h.y, h.z, 8, { speed: [4, 10], colors: ['#ffffff', '#dfe6ee'], life: [0.06, 0.16] }); Cam.punchZoom(-0.04); return true; // (sparks, not the gas cloud: it bloomed over the camera)
  },
  passCut(P) { // through them, and out the far side with the speed (the spin cut's momentum)
    const sp = Math.hypot(P.vx, P.vy, P.vz); P.releaseGrapple(false); P.vy = Math.max(P.vy, 4.5); P.onGround = false; // (off the street: Levi passes through in the air)
    if (sp > 1) P.yaw = Math.atan2(P.vx, P.vz);
    ATTACKS.linePass.dmg = clamp(sp * 1.8, 30, 64); // the blow is the speed it arrives with (the fan game: 10 × closing speed): 34 m/s cuts a ronin in one
    P.startAttack('linePass', null); Sound.say('spinCut'); P.gasPuff(0); Cam.punchZoom(-0.05); FX.whip(1, 0, 0.3);
  },

  // ── the flight, posed (vee.js's pose hook, after her motion pass). HQ's gate on 0942e1a3, 2026-10-29: "she flies upright in the run and jump
  // pose ... The ODM silhouette is the body pitched into the line of travel, legs together and trailing, blades held back low, banked into the
  // orbit when gas turns her"; the stills (RESEARCH, the ODM gear): Imai's riders lie along their speed, the hips slung under the wires.
  // One rule, not a pose: the body's length points where she flies, leaned toward the wires (they pull at her hips), and the rig turns her
  // whole about the hips to it (flip for the pitch, bank for the roll: rig.js); the speed is how much (a slow swing still hangs, 26 m/s lies
  // flat). The burst kicks her forward, the reel tucks her knees. Levi's pass is the drill (S3, the Beast Titan: the body flat along the line,
  // the knees tucked, spinning about it, both hands out with the blade reversed): the spin builds down the line and the cut is three turns of it.
  pose(P, p, dt) {
    const o = P.odm; if (!o) return;
    const g = P.grapple, sp = Math.hypot(P.vx, P.vy, P.vz), wired = P.state === 'grapple' && !!g && !!g.odm;
    if (o.wired && !wired) o.relAt = P.time; o.wired = wired;
    const cut = P.state === 'attack' && !!P.attack && P.attack.key === 'linePass', drill = cut || (wired && g.pass);
    const fly = !drill && (wired || (P.state === 'free' && !P.onGround && P.time - (o.relAt ?? -9) < 1.4 && sp > 9)); // (and after letting go, while the speed lasts)
    o.fw = damp(o.fw || 0, fly ? clamp01((sp - 4) / 14) : 0, fly ? 9 : 6, dt); o.dw = damp(o.dw || 0, drill ? 1 : 0, drill ? 28 : 8, dt);
    o.spin = drill || o.dw > 0.02 ? (o.spin || 0) + dt * TAU * (cut ? 5 : drill ? 2.5 : 5 * o.dw) : 0; // (turns a second: 2.5 down the line, 5 through him, and it winds down as she comes out of it)
    const w = Math.max(o.fw, o.dw); if (w < 0.003) { p.bank = 0; p.twirl = 0; return; }
    // where her length points: along her speed, tilted up a little and toward the wires (the drill: along the line, nothing else)
    let Dx = P.vx / (sp || 1), Dy = P.vy / (sp || 1) + 0.6 * (1 - o.dw), Dz = P.vz / (sp || 1);
    if (wired) { const d = Math.hypot(g.x - P.x, g.y - P.y - 1.2, g.z - P.z) || 1, k = 0.45 * (1 - o.dw); Dx += (g.x - P.x) / d * k; Dy += (g.y - P.y - 1.2) / d * k; Dz += (g.z - P.z) / d * k; }
    const Dl = Math.hypot(Dx, Dy, Dz) || 1, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), f = (Dx * fx + Dz * fz) / Dl, r = (Dx * -fz + Dz * fx) / Dl, u = Math.max(-0.4, Dy / Dl);
    const burst = clamp01(1 - (P.time - o.burstAt) / 0.3), tuck = wired && !o.gasOn ? clamp01(-(o.reel || 0) / 0.8) : 0; // (o.reel is unset on the frame a wire bites, before state() runs: NaN feet baked two meshes, the stutter check, 2026-10-29)
    const T = _hp; // the flight's body, then the drill's, mixed by their weights
    T.flip = clamp(Math.atan2(f, u), -0.3, 1.95) + burst * 0.25; T.bank = Math.asin(clamp(r, -0.75, 0.75)); T.twirl = 0;
    T.lean = d2r(5); T.cLean = d2r(3); T.hdP = -T.flip * 0.45 - d2r(6); T.hdY = 0; T.yaw = 0; T.cYaw = 0; T.roll = 0; T.hx = 0; T.hy = 0; T.hz = 0;
    T.rR = 0.24; T.aR = d2r(128); T.yR = -0.58; T.bY = d2r(170); T.bP = d2r(40); T.bR = d2r(90); T.eR = d2r(-10); T.grip = 0; // the blade reversed, low behind her right hip (veemove.js VA.rev, further back)
    T.rL = 0.24; T.aL = d2r(-128); T.yL = -0.56; T.eL = d2r(10); // the left hand on the other launcher's grip
    T.fRx = 0.06; T.fRz = -0.04 - burst * 0.1; T.fRy = 0.06 + tuck * 0.28; T.tR = d2r(40); T.kR = 0; // legs together and trailing, the toes pointed; the left a little bent behind the right
    T.fLx = -0.05; T.fLz = -0.2 - burst * 0.12; T.fLy = 0.26 + tuck * 0.2; T.tL = d2r(50); T.kL = 0;
    if (o.dw > 0.003) { const D = _hd, k = o.dw; // the drill: flat along the line, knees tucked, arms out to the sides, the blade reversed and standing out from her fist
      Object.assign(D, T, { flip: clamp(Math.atan2(f, u), 0.6, 1.95), bank: 0, twirl: o.spin, lean: 0, cLean: 0, hdP: -d2r(30), rR: 0.5, aR: d2r(96), yR: -0.12, bY: d2r(160), bP: d2r(70), bR: d2r(90), eR: 0,
        rL: 0.46, aL: d2r(-100), yL: -0.16, eL: 0, fRx: 0.07, fRz: 0.02, fRy: 0.4, tR: d2r(40), fLx: -0.07, fLz: -0.06, fLy: 0.46, tL: d2r(40) }); // (the knees tucked up: the Beast Titan cut, dev/refs/vee/aot-odm-imai/beast_drill_v.jpg)
      for (const c in T) T[c] += (D[c] - T[c]) * k;
    }
    p.bank = 0; p.twirl = 0; p.flip = p.flip || 0;
    for (const c in T) p[c] += (T[c] - p[c]) * w;
  },
  netPose(p, hb) { p.bank = hb ? hb[0] : 0; p.twirl = hb ? hb[1] : 0; }, // the partner's: their bank and twirl (not pose channels: net.js sends them beside)
  netBank(P) { const p = P.anim && P.anim.pose; return p && (p.bank || p.twirl) ? [r3(p.bank), r3(p.twirl % TAU)] : 0; },

  // ── the wires, drawn (movement.js renderMove; the partner's from the snapshot, net.js) ──
  ends(P) { // where each of this player's lines ends right now, for the partner: [x, y, z, ...] or null
    const out = [];
    if (P.odm && P.odm.lines.length) { for (const l of P.odm.lines) { const u = this.reach(l); const f = this.origin(P.J, l.side, _hv); out.push(r3(lerp(f.x, l.tx, u)), r3(lerp(f.y, l.ty, u)), r3(lerp(f.z, l.tz, u))); } return out; }
    if (P.hook && P.hook.tx !== undefined) { const h = P.hook, J = P.J, // (Clyde's meathook is P.hook too, with no anchor: heavy.js; it drew NaN wires, the arcade6 co-op check, 2026-10-29)
      u = h.back ? 1 - clamp01(h.t / h.T) : clamp01(h.t / h.T); out.push(r3(lerp(J.haL.x, h.tx, u)), r3(lerp(J.haL.y, h.ty, u)), r3(lerp(J.haL.z, h.tz, u))); }
    else if (P.grapple && !P.grapple.odm && Number.isFinite(P.grapple.x)) out.push(r3(P.grapple.x), r3(P.grapple.y), r3(P.grapple.z));
    return out.length ? out : null;
  },
  reach(l) { return l.back ? 1 - clamp01(l.t / l.T) : l.bit ? 1 : clamp01(l.t / l.T); },
  render(P) {
    const o = P.odm; if (!o || !o.lines.length) return; const J = P.J, sp = Math.hypot(P.vx, P.vy, P.vz);
    for (const l of o.lines) {
      const f = this.origin(J, l.side, _hv), fx = f.x, fy = f.y, fz = f.z, u = this.reach(l), x = lerp(fx, l.tx, u), y = lerp(fy, l.ty, u), z = lerp(fz, l.tz, u);
      this.cable(fx, fy, fz, x, y, z, l.bit ? 0.015 + sp * 0.0015 : (l.back ? 0.25 * u + 0.06 : 0.3 * (1 - u) + 0.05), Time.real * (l.bit ? 70 : 40) + l.side, l.bit ? 0.02 + sp * 0.0005 : 0.017, '#cfefff', l.miss ? 0.6 : 0.92);
      if (!l.bit) FX.quad(T_GLOW, x, y, z, l.miss ? '#8a8290' : '#8ff4ff', 0.8, 0.12);
      else FX.quad(T_GLOW, l.tx, l.ty, l.tz, '#8ff4ff', 0.5 + 0.25 * Math.sin(Time.real * 30 + l.side), 0.16);
    }
  },
  drawFor(E, pts, hips) { // the partner's lines on the partner's body: from the hips (ODM) or the left hand (the grapple)
    const J = E.J; if (!J) return;
    for (let i = 0; i + 2 < pts.length; i += 3) {
      const f = hips ? this.origin(J, i ? 1 : -1, _hv) : J.haL, fx = f.x, fy = f.y, fz = f.z;
      this.cable(fx, fy, fz, pts[i], pts[i + 1], pts[i + 2], 0.03, Time.real * 50 + i, 0.02, '#ffd0dc', 0.85);
      FX.quad(T_GLOW, pts[i], pts[i + 1], pts[i + 2], '#ff8fb0', 0.6, 0.14);
    }
  },
  cable(x0, y0, z0, x1, y1, z1, amp, ph, w, col, a) { // a wire with a wave running down it (the grapple's own look)
    const N = 12, dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, px = -dz / L, pz = dx / L;
    let lx = x0, ly = y0, lz = z0;
    for (let i = 1; i <= N; i++) { const u = i / N, off = amp * Math.sin(u * Math.PI) * Math.sin(u * 9 - ph), x = x0 + dx * u + px * off, y = y0 + dy * u + off * 0.6, z = z0 + dz * u + pz * off; FX.beamQuad(lx, ly, lz, x, y, z, w, col, a); lx = x; ly = y; lz = z; }
  },
};
