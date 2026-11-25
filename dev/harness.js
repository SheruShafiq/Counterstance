// Dev-only test harness (not shipped). Load in the console:
//   await import('/dev/harness.js')
// Drives the game on a fake clock (the preview pane may not tick rAF),
// captures GL+HUD frames to the dev server, and can auto-parry for scripted runs.
window.requestAnimationFrame = () => 0;
window.__errs = [];
// the parry's teach stops the world for a press (parryteach.js): scripted runs go without it; a scenario that shows it sets ParryTeach.off = false
if (typeof ParryTeach !== 'undefined') ParryTeach.off = true;
window.addEventListener('error', (e) => window.__errs.push(e.message + ' @' + e.filename + ':' + e.lineno));
// Game.frame catches its own errors and only console.error()s them (one bad frame must never stop the game), so a
// thrown error inside a frame never reached __errs. Mirror console.error into it (2026-10-01: the cutscene test needed it).
if (!console.__wrapped) { const ce = console.error.bind(console); console.error = (...a) => { window.__errs.push(a.map((x) => (x && x.stack) || String(x)).join(' ')); ce(...a); }; console.__wrapped = true; }
// And a warning that carries an Error: every scene guards its tick with `catch (e) { console.warn('club', e); }` so one bad frame never
// stops the game, which also kept each such error out of __errs (2026-10-29: 20:40 drew no bodies for a whole scene, a recursion in
// kidPose, and the run said "errs: []"). For the harness a warned Error is an error; the game itself still warns and goes on.
if (!console.__warnWrapped) { const cw = console.warn.bind(console); console.warn = (...a) => { if (a.some((x) => x && typeof x === 'object' && typeof x.stack === 'string')) window.__errs.push(a.map((x) => (x && x.stack) || String(x)).join(' ')); cw(...a); }; console.__warnWrapped = true; }
// A fixed camera for captures (the motion research's "lab cameras"): the gameplay camera lags a teleporting hero, so fast
// moves frame badly. __cam(pos, look) pins the camera (world coordinates, [x, y, z] arrays); __cam(null) gives it back.
// __camSide(dist, height) films the hero from the side, following them: what a contact sheet of a move usually wants.
window.__cam = (pos, look, fovAdd = 0) => { window.__camFn = pos ? () => ({ menu: true, k: 60, pos: new THREE.Vector3(...pos), look: new THREE.Vector3(...look), fovAdd }) : null; Cam.cine = window.__camFn ? window.__camFn() : null; if (Cam.cine) { Cam.pos.copy(Cam.cine.pos); Cam.look.copy(Cam.cine.look); } }; // jumps there: no glide to wait out
window.__camSide = (dist = 6, h = 1.4) => { window.__camFn = () => { const r = Cam.right(new THREE.Vector3()); return { menu: true, k: 60, pos: new THREE.Vector3(Player.x + r.x * dist, Player.y + h, Player.z + r.z * dist), look: new THREE.Vector3(Player.x, Player.y + 1, Player.z) }; }; };
// The fake clock starts at a fixed time, never the real one: dtReal = (now - lastT) / 1000 rounds differently for every start
// value, and the fixed-step accumulator then moved a 1/120 s step into another frame, so 2 of 5 identical runs gave different
// fights (the sweep, 2026-10-05; with a fixed start, 6 of 6 matched).
window.__t = 1e5; Game.lastT = window.__t;
// Two things still wrote the real clock into Game.lastT behind the harness's back: the game's last real requestAnimationFrame
// (queued before the stub above, it fires once with a real timestamp) and Game.resume() (performance.now()). Either made the
// next frame's dtReal whatever the real clock said (clamped to 50 ms). Every __run starts from the harness's own clock, and
// resume keeps to it.
if (!Game.__resumeWrapped) { const res = Game.resume.bind(Game); Game.resume = function (...a) { const r = res(...a); this.lastT = window.__t; return r; }; Game.__resumeWrapped = true; }
// Start the random sequence over (the same generator dev/headless.mjs seeds the page with). The title screen runs for however
// many real frames it gets before the harness takes over, and every frame of it draws (rain, embers), so a script that needs
// the same run every time reseeds where it starts (dev/scenarios/fingerprint.js does, per segment; 2026-10-02).
Game.seed = 1; // every fight the harness starts rolls the same simulation dice (util.js Sim, CS-170)
window.__reseed = (seed = 1) => { Sim.seed(seed); let s = seed * 7919; Math.random = () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// Timers run on the game's clock, not the wall clock (as the trailer recorder's do): a few effects are scheduled with
// setTimeout (sparks, sounds, prompts), and on the wall clock they fired at whatever moment the harness happened to reach,
// drawing from the shared Math.random at a different point each run, so no two runs were the same (2026-10-01).
// They fire inside __run only. To really wait in a console script, use __realTimeout (the browser's own).
if (!window.__timers) {
  const timers = window.__timers = [], st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window); let id = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { if (typeof fn !== 'function') return st(fn, ms); timers.push({ id: ++id, at: window.__t + (+ms || 0), fn, a }); return id; };
  window.clearTimeout = (h) => { const i = timers.findIndex((q) => q.id === h); if (i >= 0) timers.splice(i, 1); else ct(h); };
  window.__realTimeout = st;
  window.__fireTimers = () => { for (let i = 0; i < timers.length; i++) if (timers[i].at <= window.__t) { const q = timers.splice(i--, 1)[0]; try { q.fn(...q.a); } catch (e) { window.__errs.push(String(e && e.stack || e)); } } };
}
// Sound and music draw random numbers too, some on the audio hardware's clock (real time), so they'd shift the game's own
// sequence by however fast the machine ran. In the harness they draw from a stream of their own (the motion manual:
// "seed presentation RNG"); the game's sequence then depends only on the game.
if (!window.__audioRnd) {
  let s = 99991; window.__audioRnd = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  for (const obj of [Sound, Music]) for (const k of Object.keys(obj)) { const f = obj[k]; if (typeof f !== 'function' || k === '_measure') continue;
    obj[k] = function (...a) { const r = Math.random; Math.random = window.__audioRnd; try { return f.apply(this, a); } finally { Math.random = r; } }; }
}
window.__run = (sec, each) => {
  const n = Math.max(1, Math.round(sec * 60));
  Game.lastT = window.__t;
  for (let i = 0; i < n; i++) {
    window.__t += 1000 / 60;
    if (window.__camFn) Cam.cine = window.__camFn();
    try { Game.frame(window.__t); } catch (e) { window.__errs.push(e.stack); return; }
    window.__fireTimers();
    if (each && each(i)) break;
  }
};
window.__shots = [];
window.__shot = (name) => {
  // (WebGPU: the frame read back through a target of its own, as the stills are; its canvas can't be read reliably, js/webgpu/boot.js still)
  if (window.WGPU && WGPU.ready) { const p = WGPU.still(R).then(() => WGPU.still(R)).then((url) => { /* (twice: the first read after a run of frames can come back blank) */ const img = new Image(); img.src = url; return img.decode().then(() => { const hud = document.getElementById('hud'), c = document.createElement('canvas'); c.width = hud.width; c.height = hud.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height); g.drawImage(hud, 0, 0); return fetch('/shot?name=' + name, { method: 'POST', body: c.toDataURL('image/png') }); }); }); window.__shots.push(p); return p; }
  const gl = document.getElementById('gl'), hud = document.getElementById('hud');
  const c = document.createElement('canvas'); c.width = hud.width; c.height = hud.height;
  const g = c.getContext('2d'); g.drawImage(gl, 0, 0, c.width, c.height); g.drawImage(hud, 0, 0);
  window.__shots.push(fetch('/shot?name=' + name, { method: 'POST', body: c.toDataURL('image/png') })); // lossless: the look lives in the near-black, which JPEG destroys (2026-10-05)
};
window.__cells = [];
window.__cell = (label, x, y, z, size = 420) => {
  const gl = document.getElementById('gl'), hud = document.getElementById('hud');
  const p = R.toScreen(x ?? Player.x, y ?? Player.y + 1.1, z ?? Player.z);
  const k = gl.width / R.w, cx = p[0] * k, cy = p[1] * k;
  const c = document.createElement('canvas'); c.width = 300; c.height = 300;
  const g = c.getContext('2d');
  g.drawImage(gl, cx - size / 2, cy - size / 2, size, size, 0, 0, 300, 300);
  g.fillStyle = '#fff'; g.font = '15px monospace'; g.fillText(label, 8, 20);
  window.__cells.push(c);
};
window.__sheet = (name, cols = 6) => {
  const n = window.__cells.length, rows = Math.ceil(n / cols);
  const s = document.createElement('canvas'); s.width = cols * 300; s.height = rows * 300;
  const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height);
  window.__cells.forEach((c, i) => g.drawImage(c, (i % cols) * 300, Math.floor(i / cols) * 300));
  window.__cells = [];
  return fetch('/shot?name=' + name, { method: 'POST', body: s.toDataURL('image/png') });
};
const orig = Combat.strike.bind(Combat);
window.__auto = false;
Combat.strike = function (s) { if (window.__auto && Player.state !== 'gather') { Player.caught = false; Player.rust = 0; Player.parryWin = PARRY_WINDOW; } return orig(s); };
// Staged scenes. Each clears the wave, places one enemy and records every answer.
//   __stageWall()   the dancer's hundred cuts; the player reads only the first blow
//   __stageSingle() one ronin cut, parried on contact
window.__stage = (type, ex, ez) => {
  Game.start(1); __run(0.3);
  for (const e of Enemies.list.slice()) { e.alive = false; e.dispose && e.dispose(); }
  Enemies.list.length = 0; Game.queue.length = 0;
  Player.x = 0; Player.z = 4; Player.yaw = Math.PI; Cam.yaw = 0; Cam.pitch = 0.18;
  const e = Enemies.spawn(type, ex, ez, { spawn: 'drop' });
  __run(1.2);
  e.state = 'idle'; e.cooldown = 0;
  window.__log = []; window.__frame = 0;
  if (!Combat.__answer) Combat.__answer = Combat.answer;
  Combat.answer = function (s, c) { __log.push({ f: __frame, carried: c, lit: +FX.lit.toFixed(2) }); return Combat.__answer.call(Combat, s, c); };
  return e;
};
window.__readFirst = () => {
  if (!Combat.__strike) Combat.__strike = Combat.strike;
  let done = false;
  Combat.strike = function (s) { if (!done) { done = true; Player.caught = false; Player.rust = 0; Player.parryWin = PARRY_WINDOW; } return Combat.__strike.call(Combat, s); };
};
window.__stageWall = () => { const d = __stage('dancer', 0, -2); __readFirst(); d.startHundred(); Cam.yaw = Math.atan2(Player.x - d.x, Player.z - d.z) + 0.9; return d; };
window.__stageSingle = () => { const r = __stage('ronin', 0, 1.2); __readFirst(); Cam.yaw = 0.9; return r; };
export default true;
