// Dev-only, page side of the trailer recorder (capture.mjs loads it). Not shipped.
// A shot is window.SHOT = { pre, dur, setup(), each(k, t), hud, mask, stills }:
//   pre    seconds simulated (with sound) before recording starts, so the scene is already alive
//   dur    seconds recorded
//   setup  builds the scene (Game.start..., spawns); runs once, before frame 0
//   each   called before every frame: k the frame index from the start of pre, t seconds from the
//          start of the recording (negative during pre). Press keys, steer the camera, here.
//   timescale  optional slow motion (2026-10-13): a number, or a function of t (recording seconds) returning one; 1 = normal, 0.25 = four
//          times slower. The game's whole clock (sim, camera, FX, timers) is fed 1/60 s x scale per recorded frame. Pre-roll is always 1.
//          Not in co-op (the game forbids it: Time.coop). each(k, t, gt) gets gt, game seconds since the recording began.
//          slowAudio 'mute' (default; the sounds are placed on the recorded frames but play at full speed, wrong for a slowed picture)
//          or 'keep': the WAV is silenced over every frame with scale < 1. `smooth: false` turns off the sim-step alignment below.
//   masks  optional replacement for the default HUD mask rectangles (e.g. a narrower top-left one so a centred Counter banner survives)
//   hud    'clean' (default): the fixed HUD is masked (bars, score, ability, Weight) and only world
//          text, the streak and the letterbox remain · 'full': everything · 'none': no HUD at all
await import('/dev/drive.js');
await import('/dev/trailer/sets.js?v=' + Date.now()); // the Love Town sets
Sound.setPulse = () => {}; // the streak's drum pulse would fight the trailer's music
Prompt.show = () => {}; // no tutorial lines in a trailer
window.cam = (o) => { for (const k in o) Settings.v[k] = o[k]; }; // per-shot settings, never saved (camDist, fov, shake...)
// timers run on the game's clock, not the wall clock (the sound's unmuffles, the boss's thunder)
// a wall-clock timer (dev/harness.js puts the page's own timers on the fixed clock): one from a fresh frame's window
const _rf = document.createElement('iframe'); _rf.style.display = 'none'; document.body.appendChild(_rf);
const timers = [], realTimeout = (f, ms) => _rf.contentWindow.setTimeout(f, ms); window.__realTimeout = realTimeout;
const prof = { step: 0, grab: 0, send: 0, audio: 0, n: 0 }; window.__prof = prof;
window.setTimeout = (fn, ms = 0, ...a) => { timers.push({ at: window.__t + ms, fn, a }); return timers.length; };
const fire = () => { for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= window.__t) { const q = timers.splice(i, 1)[0]; try { q.fn(...q.a); } catch (e) { __errs.push(String(e)); } } };
// other loops on requestAnimationFrame (the title's own, CS-202) run on the recorder's clock too: queued, then called after the game's frame
window.__gameRaf = '(t) => this.frame(t)'; // the game's own loop re-queues itself every frame: the recorder already calls it
const rafQ = window.__rafQ || []; window.requestAnimationFrame = (f) => { rafQ.push(f); return rafQ.length; };
// slow motion (v4, the user, 2026-10-12: "feel free to use some cool slow mo moments"): the game's clock steps rate/60 a frame, so every
// frame is a fresh one (no blended frames); SHOT.rate(t) sets it per recorded frame, window.__gt is the game's seconds since recording began
window.__rate = 1; window.__gt = 0;
window.sm01 = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }; // a smoothstep for speed ramps
window.__step = () => { window.__t += 1000 / 60 * window.__rate; if (window.__clean || window.__noNotes) HUD.notes.length = 0; Game.frame(window.__t); fire(); const q = rafQ.splice(0); for (const f of q) { if (window.__gameRaf && f.toString() === window.__gameRaf) continue; try { f(window.__t); } catch (e) { __errs.push('raf ' + e); } } };
// SHOT.timescale (2026-10-13, the evolution trailer) drives the same clock (__rate); while it slows, each frame runs exactly ONE 120 Hz sim
// step shortened to that frame's share of game time (a 1/240 s frame would otherwise step every OTHER frame: positions 0, 9, 0, 9 cm, a
// judder). Only for timescale shots (window.__smooth); SHOT.rate shots are untouched.
window.__ts = 1; window.__smooth = false; window.__simK = 0;
{ const _tu = Time.update, _sim = Game.simulate;
  Time.update = function (d) { _tu.call(this, d); window.__simK = 0;
    if (window.__smooth && window.__ts < 0.999) { const sc = this.scale; if (sc > 0 && !(Game.release && !this.coop)) { Game.acc = STEP - d * sc + 1e-9; window.__simK = d * sc / STEP; } } };
  Game.simulate = function (dt) { return _sim.call(this, window.__simK ? dt * window.__simK : dt); }; }
window.__run = (sec, each) => { const n = Math.max(1, Math.round(sec * 60)); for (let i = 0; i < n; i++) { window.__step(); if (each && each(i)) break; } };

// input helpers (on top of drive.js's hold/tap)
const MB = { Mouse0: 0, Mouse1: 1, Mouse2: 2 };
window.key = (code, on) => { if (code in MB) Input.mouse.b[MB[code]] = on; hold(code, on); };
window.press = (code) => key(code, true);
window.up = (code) => key(code, false);
// steer: hold a world direction ({x, z}, or null to give the keys back) whatever the camera does, as a stick would
const _stick = Input.stick.bind(Input);
window.__steer = null;
Input.stick = function () { const d = window.__steer; if (!d) return _stick(); const F = Cam.forward(_v1), Rr = Cam.right(_v2), L = Math.hypot(d.x, d.z) || 1, k = d.k ?? 1; return [(d.x * Rr.x + d.z * Rr.z) / L * k, (d.x * F.x + d.z * F.z) / L * k]; };
window.steer = (x, z, k = 1) => { window.__steer = x === null ? null : { x, z, k }; };
// a trailer camera for movement: behind the way you're moving, above, a little to the side; it eases, never snaps.
//   chase({ back, up, side, ahead, k, fov }) each frame; chase(null) gives the camera back to the game.
const _ch = { yaw: null, pos: null, look: null };
window.chase = (o) => {
  if (!o) { Cam.cine = null; _ch.yaw = null; return; }
  const P = Player, sp = Math.hypot(P.vx, P.vz), want = sp > 2 ? Math.atan2(P.vx, P.vz) : P.yaw;
  _ch.yaw = _ch.yaw === null ? (o.yaw ?? want) : _ch.yaw + wrapAngle((o.yaw ?? want) - _ch.yaw) * (o.turn ?? 0.04);
  const fx = Math.sin(_ch.yaw), fz = Math.cos(_ch.yaw), rx = Math.cos(_ch.yaw), rz = -Math.sin(_ch.yaw), b = o.back ?? 5, s = o.side ?? 1.2, a = o.ahead ?? 2;
  const pos = new THREE.Vector3(P.x - fx * b + rx * s, P.y + (o.up ?? 2.2), P.z - fz * b + rz * s), look = new THREE.Vector3(P.x + fx * a, P.y + (o.lookUp ?? 1.1), P.z + fz * a);
  Cam.cine = { pos, look, k: o.k ?? 9, fovAdd: o.fov ?? 0 };
};
// a steady operator: a camera at a fixed side of the action, framing the midpoint of the given bodies, easing slowly
window.operator = (bodies, o = {}) => {
  let x = 0, y = 0, z = 0; for (const b of bodies) { x += b.x; y += b.y; z += b.z; } x /= bodies.length; y /= bodies.length; z /= bodies.length;
  const a = o.yaw ?? 0, d = o.dist ?? 7, pos = new THREE.Vector3(x + Math.sin(a) * d, (o.floor ?? 0) + (o.up ?? 1.6) + (y - (o.floor ?? 0)) * (o.follow ?? 0.7), z + Math.cos(a) * d);
  Cam.cine = { pos, look: new THREE.Vector3(x, y + (o.lookUp ?? 1.2), z), k: o.k ?? 4, fovAdd: o.fov ?? 0 };
};
// the player's mouse (v4, the user, 2026-10-12: "I prefer having shots from the actual gameplay camera"): turn the game's own camera onto
// a point or an enemy by up to k of the way each frame, yaw and pitch, as a hand on a mouse would; the crosshair (Clyde's aim) follows
window.look = (t, k = 0.25, dy = 1.1) => { if (!t) return; const P = Player, ty = (t.y || 0) + dy; Cam.yaw += wrapAngle(Math.atan2(P.x - t.x, P.z - t.z) - Cam.yaw) * k;
  const want = clamp(Math.atan2(ty - (P.y + 1.6), Math.hypot(t.x - P.x, t.z - P.z)) * -1, -0.6, 0.9); Cam.pitch += (want - Cam.pitch) * k; };
window.yawTo = (x, z, k = 1) => { const a = Math.atan2(Player.x - x, Player.z - z); Cam.yaw += wrapAngle(a - Cam.yaw) * k; }; // look at a point, as a mouse would turn you
window.nearest = (pred = () => true) => { let b = null, bd = 1e9; for (const e of Enemies.list) { if (!e.alive || !pred(e)) continue; const d = Math.hypot(e.x - Player.x, e.z - Player.z); if (d < bd) { bd = d; b = e; } } return b; };
window.clearEnemies = () => { for (const e of Enemies.list.slice()) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0; Game.queue.length = 0; };
window.autoParry = (on) => { window.__auto = on; };
// an input script: [[t, what, code], ...] with what 'tap' (one frame), 'down', 'up', or a function. t is recording time.
window.timeline = (list) => { const L = list.map((e) => ({ t: e[0], w: e[1], c: e[2], done: false })); return (t) => {
  for (const e of L) { if (e.done || t < e.t - 1e-6) continue; e.done = true;
    if (typeof e.w === 'function') e.w(); else if (e.w === 'down') press(e.c); else if (e.w === 'up') up(e.c); else if (e.w === 'tap') { press(e.c); e.tapped = true; } }
  for (const e of L) if (e.tapped && t >= e.t + 1 / 60 - 1e-6) { up(e.c); e.tapped = false; }
}; };
window.arena = (yaw = Math.PI, x = 0, z = 6) => { Game.start(1); __run(0.3); clearEnemies(); Game.banner = null; Game.hz = {}; Arcade.onCleared = () => {}; place(x, z, yaw); }; // the rooftop, empty, no wave card, no hazards
window.ring = (type, n, r, cx = 0, cz = 0, a0 = 0, opts = {}) => { const out = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; out.push(Enemies.spawn(type, cx + Math.sin(a) * r, cz + Math.cos(a) * r, opts)); } return out; };
// a shot as a script: SHOT.script = function* () { press('KeyW'); yield 30; yield () => cond(); ... } — a number waits that many frames,
// a function waits until it returns true (each() runs the script once a frame when SHOT.script is set)
window.__runScript = (S) => { if (!S.__gen) S.__gen = S.script(); const g = S.__gen; if (S.__done) return;
  if (S.__wait) { if (typeof S.__wait === 'number') { if (--S.__wait > 0) return; } else if (!S.__wait()) return; S.__wait = null; }
  const r = g.next(); if (r.done) { S.__done = true; return; } S.__wait = r.value ?? 1; };
// Tombaugh (js/campaign.js): a place in explore mode (no story triggers), the hero placed; blue(e): a turned townsperson's eyes
window.town = (place, x, z, yaw = Math.PI, hero = 'vee', clock = 87300) => { Player.setHero(hero, true); Campaign.explore = true; Campaign.start({ v: 1, place, stage: 0, clock, explore: true, serial: 1 }); __run(0.2); Game.banner = null; if (x !== undefined) place2(x, z, yaw); };
window.place2 = (x, z, yaw) => { const P = Player; P.x = x; P.z = z; P.y = World.groundAt(x, z, 50); P.vx = P.vy = P.vz = 0; P.state = 'free'; P.onGround = true; P.yaw = yaw; Cam.yaw = yaw + Math.PI; Cam.look.set(x, P.y + 1.3, z); P.hp = P.maxHp; };
window.blue = (e) => { try { e.fig.eye.material.color.set('#58bfff'); } catch (x) {} return e; };
window.tough = (e, hp = 5000) => { e.hp = e.maxHp = hp; e.guards = () => false; e.cooldown = 99; return e; }; // a sparring dummy: takes every cut, never attacks

const cap = document.createElement('canvas'), g = cap.getContext('2d');
// the implant HUD (2026-10-12, hudStyle 3): the four corner panels, the centre's prompts and crosshair; the town's clock (top centre) stays
const MASKS = [[0, 0, 780, 270], [1460, 40, 1920, 225], [0, 820, 560, 1070], [1450, 860, 1920, 1050], [860, 470, 1060, 670]];
async function grab(mode, extraMask) {
  if (mode === 'screen') return null; // the whole page (canvas and HTML), taken by capture.mjs
  const gl = document.getElementById('gl'), hud = document.getElementById('hud');
  cap.width = gl.width; cap.height = gl.height;
  g.drawImage(gl, 0, 0, cap.width, cap.height);
  if (mode !== 'none') {
    if (mode === 'full') g.drawImage(hud, 0, 0, cap.width, cap.height);
    else {
      const k = cap.width / 1920; g.drawImage(hud, 0, 0, cap.width, cap.height);
      for (const [x0, y0, x1, y1] of ((window.SHOT && SHOT.masks) || MASKS).concat(extraMask || [])) { const sx = x0 * k, sy = y0 * k, w = (x1 - x0) * k, h = (y1 - y0) * k; g.drawImage(gl, sx * gl.width / cap.width, sy * gl.height / cap.height, w * gl.width / cap.width, h * gl.height / cap.height, sx, sy, w, h); } // the game's picture painted back over the masked HUD
      if (HUD.lb > 0) { const want = Settings.get('cinematic') && ((Game.release && Cam.cine) || Game.tableauT > 0), h = cap.height * 0.12 * (want ? Ease.outCubic(HUD.lb) : HUD.lb); g.fillStyle = '#07060a'; g.fillRect(0, 0, cap.width, h); g.fillRect(0, cap.height - h, cap.width, h); }
    }
  }
  const blob = await new Promise((r) => cap.toBlob(r, 'image/jpeg', 0.95));
  return blob;
}

window.__record = async (S) => {
  const SR = 48000, pre = S.pre ?? 1, dur = S.dur, N = Math.round((pre + dur) * 60), P = Math.round(pre * 60);
  const actx = new OfflineAudioContext(2, Math.ceil(SR * (N / 60 + 0.05)), SR);
  const resume = actx.resume.bind(actx); actx.resume = () => Promise.resolve(); // only the recorder moves this clock
  window.AudioContext = function () { return actx; }; window.webkitAudioContext = window.AudioContext;
  // the deep kit (CS-228) and the fight bed skip any OfflineAudioContext (they're live-only), so a recording would carry the classic
  // sounds: this one context passes as live (the game's own offline renders, its bakes and test hooks, are untouched)
  const _isOff = Function.prototype[Symbol.hasInstance];
  Object.defineProperty(OfflineAudioContext, Symbol.hasInstance, { configurable: true, value: (o) => o !== actx && _isOff.call(OfflineAudioContext, o) });
  window.__clean = (S.hud || 'clean') === 'clean'; window.__smooth = S.smooth !== false && !!S.timescale && !S.coop;
  // notes: false (v5, 2026-11-06): the HUD on, but not its passing notes (the streak's tier perks, "A STREAK ISN'T SPENT ...": long teaching
  // lines at the right edge on every tier-up); told: the once-a-session explanations marked as already said, as a player's tenth hour has them
  window.__noNotes = S.notes === false; if (S.told !== false) { Game.toldStreak = true; }
  S.setup && S.setup();
  if (S.coop && window.__guestSetup) await window.__guestSetup();
  Sound.init(); Sound._force(true); // a suspended offline clock still takes sounds
  if (Sound.ctx !== actx) __errs.push('Sound.ctx is not the recording context (initialised before the recorder)');
  // every deep take rendered before the first frame (the worker answers in real time; the stepped clock has no idle moments)
  if (Sound.deepPrepare) { const t0 = performance.now(); Sound.deepPrepare(); for (let i = 0; i < 600 && Sound.deepStats.queued > 0; i++) { await new Promise((r) => realTimeout(r, 50)); } console.log('deep takes', JSON.stringify({ ready: Sound.deepStats.ready, queued: Sound.deepStats.queued }), ((performance.now() - t0) | 0) + ' ms'); }
  if (Sound.bedPrepare) { const t1 = performance.now(); Sound.bedPrepare(); console.log('bed', ((performance.now() - t1) | 0) + ' ms'); }
  window.__frameK = 0;
  const log = [], slowAt = []; // slowAt[i]: the clock scale of recorded frame i (for muting its sound)
  let gt = 0;
  const scaleAt = (k, t) => { if (k < P || !S.timescale || S.coop) return 1; const v = typeof S.timescale === 'function' ? S.timescale(t) : S.timescale; return Math.max(0.02, Math.min(8, +v || 1)); };
  const one = async (k) => {
    window.__frameK = k;
    // (a throw in rate() would stall the recorder until its watchdog; __gt sat after this comment on its line until 2026-11-06, so it never ran)
    try { if (S.rate) window.__rate = k >= P ? Math.max(0.02, S.rate((k - P) / 60)) : 1; } catch (e) { __errs.push('rate ' + e); window.__rate = 1; }
    window.__gt = k <= P ? (k - P) / 60 : window.__gt + window.__rate / 60;
    window.__ts = scaleAt(k, (k - P) / 60); if (S.timescale) window.__rate = window.__ts; // SHOT.timescale rides the same clock
    if (k >= P) { slowAt.push(window.__ts); if (k > P) gt += window.__ts / 60; } else gt = 0;
    try { if (S.script) __runScript(S); S.each && S.each(k, (k - P) / 60, S.timescale ? gt : window.__gt); } catch (e) { __errs.push('each ' + e.stack); }
    let q = performance.now(); if (S.coop && window.__guestStep) await window.__guestStep(k, (k - P) / 60, window.__rate); window.__step(); prof.step += performance.now() - q; prof.n++; // (the guest first: an await between the draw and the grab lets the canvas clear)
    // a dry run (DRY=1): no video, only the log and a still every __stillEvery frames (v4: try a take's script in a fraction of the time)
    const still = (S.stills && S.stills.includes(k - P)) || (window.__stillEvery && (k - P) % window.__stillEvery === 0);
    if (k >= P && (!window.__dry || still)) {
      q = performance.now(); const blob = await grab(S.hud || 'clean', S.mask); prof.grab += performance.now() - q;
      q = performance.now(); if (!window.__dry) { if (blob) await fetch(__CAP + '/frame', { method: 'POST', body: blob }); else await window.__screen(); } prof.send += performance.now() - q;
      if (still && blob) await fetch(__CAP + '/still?n=' + (k - P), { method: 'POST', body: blob });
    }
    if (S.log) { const l = S.log(k); if (l) log.push(l); }
  };
  await one(0);
  let k = 1;
  const done = new Promise((resolve) => {
    let qa = performance.now();
    const tick = async () => {
      prof.audio += performance.now() - qa;
      await one(k); k++;
      if (k < N) actx.suspend(k / 60).then(tick);
      qa = performance.now(); resume();
      if (k >= N) resolve();
    };
    actx.suspend(1 / 60).then(tick);
  });
  const rendered = actx.startRendering();
  await done;
  const buf = await rendered;
  const s0 = Math.round(pre * SR), n = Math.round(dur * SR), L = buf.getChannelData(0), Rr = buf.getChannelData(1), f = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { f[2 * i] = L[s0 + i] || 0; f[2 * i + 1] = Rr[s0 + i] || 0; }
  if (S.timescale && !S.coop && S.slowAudio !== 'keep') { // slow motion: the sounds can't stretch, so the slowed frames go silent (a 5 ms fade at each edge)
    const F = Math.round(SR / 60), W = Math.round(SR * 0.005), m = new Float32Array(n).fill(1);
    for (let i = 0; i < slowAt.length; i++) if (slowAt[i] < 0.999) m.fill(0, Math.min(n, i * F), Math.min(n, (i + 1) * F));
    const sm = new Float32Array(n); let acc = 0; for (let i = 0; i < n + W; i++) { if (i < n) acc += m[i]; if (i >= W) acc -= m[i - W]; if (i - (W >> 1) >= 0 && i - (W >> 1) < n) sm[i - (W >> 1)] = acc / W; } // a 5 ms box blur: no clicks at the edges
    m.set(sm);
    for (let i = 0; i < n; i++) { f[2 * i] *= m[i]; f[2 * i + 1] *= m[i]; }
  }
  await fetch(__CAP + '/audio', { method: 'POST', body: f.buffer });
  let peak = 0; for (let i = 0; i < f.length; i++) peak = Math.max(peak, Math.abs(f[i]));
  const pr = Object.fromEntries(Object.entries(prof).map(([a, b]) => [a, a === 'n' ? b : +(b / Math.max(1, prof.n)).toFixed(1)]));
  return { errs: __errs.slice(0, 5), peak: +peak.toFixed(3), prof: pr, log };
};
export default true;
