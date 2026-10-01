// Dev-only test harness (not shipped). Load in the console:
//   await import('/dev/harness.js')
// Drives the game on a fake clock (the preview pane may not tick rAF),
// captures GL+HUD frames to the dev server, and can auto-parry for scripted runs.
window.requestAnimationFrame = () => 0;
window.__errs = [];
window.addEventListener('error', (e) => window.__errs.push(e.message + ' @' + e.filename + ':' + e.lineno));
// Game.frame catches its own errors and only console.error()s them (one bad frame must never stop the game), so a
// thrown error inside a frame never reached __errs. Mirror console.error into it (2026-10-02: the cutscene test needed it).
if (!console.__wrapped) { const ce = console.error.bind(console); console.error = (...a) => { window.__errs.push(a.map((x) => (x && x.stack) || String(x)).join(' ')); ce(...a); }; console.__wrapped = true; }
// A fixed camera for captures (the motion research's "lab cameras"): the gameplay camera lags a teleporting hero, so fast
// moves frame badly. __cam(pos, look) pins the camera (world coordinates, [x, y, z] arrays); __cam(null) gives it back.
// __camSide(dist, height) films the hero from the side, following them: what a contact sheet of a move usually wants.
window.__cam = (pos, look, fovAdd = 0) => { window.__camFn = pos ? () => ({ menu: true, k: 60, pos: new THREE.Vector3(...pos), look: new THREE.Vector3(...look), fovAdd }) : null; Cam.cine = window.__camFn ? window.__camFn() : null; };
window.__camSide = (dist = 6, h = 1.4) => { window.__camFn = () => { const r = Cam.right(new THREE.Vector3()); return { menu: true, k: 60, pos: new THREE.Vector3(Player.x + r.x * dist, Player.y + h, Player.z + r.z * dist), look: new THREE.Vector3(Player.x, Player.y + 1, Player.z) }; }; };
window.__t = performance.now(); Game.lastT = window.__t;
window.__run = (sec, each) => {
  const n = Math.max(1, Math.round(sec * 60));
  for (let i = 0; i < n; i++) {
    window.__t += 1000 / 60;
    if (window.__camFn) Cam.cine = window.__camFn();
    try { Game.frame(window.__t); } catch (e) { window.__errs.push(e.stack); return; }
    if (each && each(i)) break;
  }
};
window.__shots = [];
window.__shot = (name) => {
  const gl = document.getElementById('gl'), hud = document.getElementById('hud');
  const c = document.createElement('canvas'); c.width = hud.width; c.height = hud.height;
  const g = c.getContext('2d'); g.drawImage(gl, 0, 0, c.width, c.height); g.drawImage(hud, 0, 0);
  window.__shots.push(fetch('/shot?name=' + name, { method: 'POST', body: c.toDataURL('image/jpeg', 0.85) }));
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
  return fetch('/shot?name=' + name, { method: 'POST', body: s.toDataURL('image/jpeg', 0.85) });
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
