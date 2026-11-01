'use strict';
// The townsfolk's MotionBricks clips (HQ, 2026-11-01, FB-1180/FB-1183/FB-1188: the spike's verdict, "adopt for the gaps only"): the motion a
// place's people had none of, generated offline from our own poses and baked (js/mbclips-data.js), played on TownFolk's walkers from
// outside (town.js untouched). A walker reaching its line's end turns in one movement (plant, pivot, set off), or one time in three stops,
// looks round, turns on the spot and walks back; one standing at a shopfront now and then looks round or moves its weight onto a leg. The
// plain walk stays kidPose's. The clip carries its own root: the walker goes where the clip goes, then walks on from its last speed. Only
// seen, so its dice are crand/cpick (never the game's). Setting: townMotion (rule 10), on.
const MBClips = {
  base: null, len: null,
  on() { return Settings.get('townMotion') !== false && typeof MB_CLIPS !== 'undefined'; },
  // a clip, decoded once: int16 thousandths, a row per 1/30 s (the root's right, forward, turn, then MB_CLIPS.ch)
  clip(name) {
    const c = MB_CLIPS.clips[name];
    if (!c.a) { const b = atob(c.d), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); c.a = new Int16Array(u.buffer); c.w = 3 + MB_CLIPS.ch.length; c.dur = (c.n - 1) / MB_CLIPS.fps; }
    return c;
  },
  at(c, t, j) { const f = clamp(t * MB_CLIPS.fps, 0, c.n - 1), i = Math.min(c.n - 2, Math.floor(f)), u = f - i; return (c.a[i * c.w + j] * (1 - u) + c.a[(i + 1) * c.w + j] * u) / 1000; },
  // a walker of a place's: its step and face pass through here first (the instance's own, so the class and every other walker stay as they were)
  equip(w) {
    if (w.mbOn) return; w.mbOn = true; w.mb = null; w.mbWant = null; w.mbIdle = crand(3, 9);
    w.step = function (dt, wx, wz, acc) { if (MBClips.step(this, dt, wx, wz)) return; Walker.prototype.step.call(this, dt, wx, wz, acc); };
    w.face = function (x, z, dt, k) { if (!this.mb) Walker.prototype.face.call(this, x, z, dt, k); };
  },
  // a clip's path clear of walls (a pause walks ~1.1 m on past a line's end, a turn 0.55 m: at Chapel Square's first line, 0.45 m from a wall,
  // every pause was cut after 0.6 s and the walker snapped back to its own walk, 2026-11-01)
  fits(w, name) {
    if (!w.world) return true; const c = this.clip(name), b = w.build, k = (b.th + b.sh) * (w.scale || 1) / MB_CLIPS.leg, s = Math.sin(w.yaw), co = Math.cos(w.yaw);
    for (let t = 0; t <= c.dur; t += 0.2) { const r = this.at(c, t, 0) * k, f = this.at(c, t, 1) * k; if (World.solidAt(w.x - co * r + s * f, w.y + 0.35, w.z + s * r + co * f)) return false; }
    return true;
  },
  // a line's end: one time in three the pause, where it fits; else the turn, where that fits; else the walker's own turn (null)
  lineEnd(w, pause = cchance(0.35)) { return pause && this.fits(w, 'pause') ? 'pause' : this.fits(w, 'turn') ? 'turn' : null; },
  play(w, name) {
    const c = this.clip(name), b = w.build;
    w.mb = { c, name, t: 0, x0: w.x, z0: w.z, yaw0: w.yaw, k: (b.th + b.sh) * (w.scale || 1) / MB_CLIPS.leg, proc: w.anim.proc };
    w.anim.setProc(MBClips.pose, 0.25);
  },
  // back to the walker's own pose; its gait's phase set by which foot the clip ended forward on, so the walk picks up on the right step
  stop(w) { const m = w.mb, j = 3 + MB_CLIPS.ch.indexOf('fRz'); w.mb = null; w.runPhase = this.at(m.c, m.c.dur, j) > this.at(m.c, m.c.dur, j + 3) ? 0 : Math.PI; w.anim.setProc(m.proc || kidPose, 0.3); },
  step(w, dt, wx, wz) {
    const m = w.mb;
    if (m) {
      m.t += dt; if (!this.on() || m.t >= m.c.dur) { this.stop(w); return false; }
      const r = this.at(m.c, m.t, 0) * m.k, f = this.at(m.c, m.t, 1) * m.k, s = Math.sin(m.yaw0), co = Math.cos(m.yaw0), nx = m.x0 - co * r + s * f, nz = m.z0 + s * r + co * f; // (the root frame: F = (sin, cos), Rt = (-cos, sin))
      if (w.world && World.solidAt(nx, w.y + 0.35, nz)) { this.stop(w); return false; } // (a wall in the clip's way: the walker's own step takes over)
      w.vx = (nx - w.x) / dt; w.vz = (nz - w.z) / dt; w.x = nx; w.z = nz; w.yaw = m.yaw0 + this.at(m.c, m.t, 2);
      return true;
    }
    if (!this.on() || !w.spot) return false;
    if (w.spot.walk) { // a line's end: the wanted way turns back while the walker still walks the old one
      if (Math.hypot(wx, wz) < 0.1) return false;
      const want = Math.atan2(wx, wz), back = w.mbWant !== null && Math.cos(want - w.mbWant) < -0.5 && Math.hypot(w.vx, w.vz) > 0.6; w.mbWant = want;
      const n = back && this.lineEnd(w);
      if (n) { this.play(w, n); return this.step(w, dt, wx, wz); }
      return false;
    }
    if (Math.hypot(wx, wz) < 0.01 && Math.hypot(w.vx, w.vz) < 0.05 && (w.mbIdle -= dt) <= 0) { w.mbIdle = crand(6, 14); this.play(w, cpick(['look', 'shift'])); return this.step(w, dt, wx, wz); }
    return false;
  },
  // the pose: the clip's channels at its time, the lengths at this body's leg length; a look at someone still turns the head (kidPose's)
  pose(e, out) {
    const M = MBClips, m = e.mb; if (!m) return kidPose(e, out);
    if (!M.base) { M.base = basePose(); M.len = new Set(MB_CLIPS.len); }
    copyPose(M.base, out); const ch = MB_CLIPS.ch;
    for (let j = 0; j < ch.length; j++) out[ch[j]] = M.at(m.c, m.t, 3 + j) * (M.len.has(ch[j]) ? m.k : 1);
    if (e.lookAt) { const L = e.lookAt, b = e.build, s = e.scale || 1, dy = L.y - (e.y + (b.hipH + b.torso + b.neck) * s), dh = Math.hypot(L.x - e.x, L.z - e.z); out.hdY = clamp(wrapAngle(Math.atan2(L.x - e.x, L.z - e.z) - e.yaw - out.yaw - out.cYaw), -1.1, 1.1); out.hdP = clamp(-Math.atan2(dy, dh), -0.7, 0.7); }
    return out;
  },
};
// each place's people, as the place is made
{ const b0 = TownFolk.build; TownFolk.build = function () { const r = b0.apply(this, arguments); for (const w of this.list) MBClips.equip(w); return r; }; }
