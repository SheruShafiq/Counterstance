// Sojourn's Power Slide for Clyde (CS-222 (5), Try options → Clyde → His slide → B; heavy.js powerSlide) beside the approved Apex slide (A),
// through the real input on the open roof: C from standing (B slides 13 m in its second; A, below the Apex slide's entry speed, nothing),
// jump half way (the leap: how far and how high), both charges spent then C at a run (the Apex slide takes over), the charge back after 7 s.
// Frames from his side and the play camera at the slide, the jump, the top of the leap and the landing.
//   node dev/tools/run.mjs dev/scenarios/clyde-power-slide.js [--arg tag=x] → dev/shots/clyde_power_slide_<tag>.png (a JPEG inside)
const P = Player, V3 = THREE.Vector3, TAG = ARGS.tag || 'sheet', CELL = 360, c = R.camera; window.__cells = [];
__reseed(7); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('clyde', true);
const grab = (label, T, size) => { const gl = document.getElementById('gl'), p = R.toScreen(T.x, T.y, T.z), k = gl.width / R.w, cv = document.createElement('canvas'); cv.width = cv.height = CELL; const g = cv.getContext('2d'); g.drawImage(gl, p[0] * k - size / 2, p[1] * k - size / 2, size, size, 0, 0, CELL, CELL); g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText(label, 6, 17); window.__cells.push(cv); };
const shoot = (tag) => { const fov0 = c.fov, B = new V3(P.x, P.y + 0.9, P.z), y = P.yaw - Math.PI / 2; Game.draw(0); grab(`${tag} · play`, B, Math.round(R.h * 0.7));
  c.fov = 40; c.updateProjectionMatrix(); c.position.set(B.x + Math.sin(y) * 7, B.y + 0.4, B.z + Math.cos(y) * 7); c.lookAt(B); c.updateMatrixWorld(); Game.draw(0); grab(`${tag} · side`, B, Math.round(R.h * 0.95)); c.fov = fov0; c.updateProjectionMatrix(); };
const fresh = () => { place(-95, 7, 0); P.vx = P.vz = P.vy = 0; P.state = 'free'; Cam.yaw = Math.PI; Cam.pitch = 0.1; for (const k of ['KeyW', 'KeyC', 'Space']) hold(k, false); if (P.heavy) P.heavy.ps = null; __run(0.6); };
const out = {};
for (const opt of ['A', 'B']) {
  Variant.set('cSlide', opt); fresh();
  const x0 = P.x, z0 = P.z; tap('KeyC'); __run(1.0); out[opt + ': C from standing'] = { state: P.state, moved: +Math.hypot(P.x - x0, P.z - z0).toFixed(1) + ' m in 1 s' };
  if (opt === 'B') {
    fresh(); hold('KeyW', true); __run(0.35); const x1 = P.x, z1 = P.z, y1 = P.y; tap('KeyC'); __run(0.08); shoot('B: the slide'); // (pushing forward, as it's played: away from the camera) __run(0.4); shoot('B: half way');
    let top = y1, land = null; tap('Space'); __run(1 / 60); const lx = P.x, lz = P.z; shoot('B: the jump out');
    for (let i = 0; i < 120; i++) { __run(1 / 60); top = Math.max(top, P.y); if (i === 18) shoot('B: the leap'); if (P.onGround && i > 4) { land = [P.x, P.z]; break; } }
    shoot('B: landed'); hold('KeyW', false); out['B: the leap'] = { long: land ? +Math.hypot(land[0] - lx, land[1] - lz).toFixed(1) + ' m' : 'no landing', high: +(top - y1).toFixed(2) + ' m', fromStart: land ? +Math.hypot(land[0] - x1, land[1] - z1).toFixed(1) + ' m' : null };
    const settle = () => { for (let i = 0; i < 240 && P.state === 'slide'; i++) __run(1 / 60); __run(0.2); }; // (the body's slide runs on after the Power Slide's second: a C inside it stands him up)
    fresh(); tap('KeyC'); settle(); tap('KeyC'); settle(); out['B: charges after two'] = P.heavy.ps.n;
    hold('KeyW', true); __run(1.2); tap('KeyC'); __run(0.2); out['B: a third C at a run'] = { state: P.state, powerSlide: !!P.heavy.pslide, speed: +Math.hypot(P.vx, P.vz).toFixed(1) }; hold('KeyW', false);
    __run(7.2); out['B: charges 7 s later'] = P.heavy.ps.n;
  }
}
Variant.set('cSlide', 'A');
const n = window.__cells.length, cols = 2, s = document.createElement('canvas'); s.width = cols * CELL; s.height = Math.ceil(n / cols) * CELL; const g = s.getContext('2d'); window.__cells.forEach((cv, i) => g.drawImage(cv, (i % cols) * CELL, Math.floor(i / cols) * CELL));
await fetch('/shot?name=clyde_power_slide_' + TAG + '.png', { method: 'POST', body: s.toDataURL('image/jpeg', 0.85) });
return out;
