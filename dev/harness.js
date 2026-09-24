// Dev-only test harness (not shipped). Load in the console:
//   await import('/dev/harness.js')
// Drives the game on a fake clock (the preview pane may not tick rAF),
// captures GL+HUD frames to the dev server, and can auto-parry for scripted runs.
window.requestAnimationFrame = () => 0;
window.__errs = [];
window.addEventListener('error', (e) => window.__errs.push(e.message + ' @' + e.filename + ':' + e.lineno));
window.__t = performance.now(); Game.lastT = window.__t;
window.__run = (sec, each) => {
  const n = Math.max(1, Math.round(sec * 60));
  for (let i = 0; i < n; i++) {
    window.__t += 1000 / 60;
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
export default true;
