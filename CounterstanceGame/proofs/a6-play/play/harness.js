// Test harness for the a6-play page, pasted into the Browser pane's tab after each reload (the pane is hidden: the window has no size and the page's own loop does not run).
Object.defineProperty(window, 'innerWidth', { get: () => 1280, configurable: true });
Object.defineProperty(window, 'innerHeight', { get: () => 720, configurable: true });
window.dispatchEvent(new Event('resize'));
{
  const t0 = performance.now();
  while ((!window.__game || !window.__game.enemies.length || !window.__game.clyde || document.getElementById('load')) && performance.now() - t0 < 60000) await new Promise((r) => setTimeout(r, 250));
}
window.dispatchEvent(new Event('resize'));
window.__post = async (name, c) => { const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)); return (await fetch('/shot/' + name, { method: 'POST', body: blob })).status; };
window.__look = (cam) => { const g = window.__game; g.camera.position.set(...cam.p); g.camera.lookAt(...cam.t); g.camera.updateMatrixWorld(); g.renderer.render(g.scene, g.camera); };
window.__shot = async (name, cam) => {
  const g = window.__game;
  if (cam) window.__look(cam);
  const c = document.createElement('canvas'); c.width = 1280; c.height = 720;
  const x = c.getContext('2d');
  x.fillStyle = '#1c1716'; x.fillRect(0, 0, 1280, 720);
  for (const src of [g.fx.underC, g.renderer.domElement, g.fx.overC]) if (src && src.width) x.drawImage(src, 0, 0, 1280, 720);
  return window.__post(name, c);
};
window.__sheet = async (name, cells, cols = 4, W = 480, H = 270) => {   // cells: { label, pre(), cam } drawn one after another into one picture
  const g = window.__game, rows = Math.ceil(cells.length / cols);
  const c = document.createElement('canvas'); c.width = W * cols; c.height = H * rows;
  const x = c.getContext('2d');
  x.fillStyle = '#1c1716'; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    if (cell.pre) await cell.pre();
    if (cell.cam) window.__look(typeof cell.cam === 'function' ? cell.cam() : cell.cam);
    const cx = (i % cols) * W, cy = Math.floor(i / cols) * H;
    for (const src of cell.cam ? [g.renderer.domElement] : [g.fx.underC, g.renderer.domElement, g.fx.overC]) if (src && src.width) x.drawImage(src, cx, cy, W, H);
    x.fillStyle = '#fff'; x.font = '15px sans-serif'; x.fillText(cell.label, cx + 8, cy + 20);
  }
  return window.__post(name, c);
};
window.__step = (n = 1) => { for (let i = 0; i < n; i++) window.__game.tick(1 / 60); };
window.__only = (list) => { const g = window.__game; g.restart(); list.forEach(([i, x, z], n) => { g.spawn(g.enemies[i], n, list.length); g.enemies[i].A.root.position.set(x, 0, z); }); };
window.__waitBolt = () => { const g = window.__game; let f = 0; for (; f < 900 && !g.bolts.length; f++) g.tick(1 / 60); return f; };
// --- Clyde: put him in your hands, read what the gun and his hands are doing, and film a move frame by frame ---------------------
window.__toClyde = () => { const g = window.__game; g.TUNE.foeFights = false; g.pairReset(); window.__only([[3, 18, 0]]); window.__step(10); g.pressed.add('KeyV'); window.__step(80); g.CL.yaw = 0; window.__step(40); };
window.__cam = (dx, dy, dz, tx = 0.5, ty = 1.05) => () => { const p = window.__game.clyde.root.position; return { p: [p.x + dx, dy, p.z + dz], t: [p.x + tx, ty, p.z] }; };
window.__probe = () => {
  const g = window.__game, T = g.THREE, H = g.clydeHands, gun = g.clyde.gun, f = (v) => v.toArray().map((x) => +x.toFixed(2));
  gun.updateWorldMatrix(true, false);
  const corners = []; for (const y of [-0.475, 0.475]) for (const x of [-0.08, 0.08]) corners.push(new T.Vector3(x, y, -1.82).applyMatrix4(gun.matrixWorld).y);
  return { state: g.CL.state, clip: g.clyde.cur, t: +g.clyde.curT.toFixed(2), axis: f(new T.Vector3(0, 0, -1).transformDirection(gun.matrixWorld)), farLow: +Math.min(...corners).toFixed(2),
    portsY: +new T.Vector3(0, 0, -1.9).applyMatrix4(gun.matrixWorld).y.toFixed(2), load: g.CL.charged ? 'power' : g.CL.rock ? 'ground' : 'none', armed: g.CL.armed, gap: +(H.gap ?? -1).toFixed(2), on: +H.onHandle.toFixed(2), short: +(H.short ?? -1).toFixed(3), can: +(H.can ?? 1).toFixed(2), twist: +H.twist.toFixed(2),
    hips: +g.clyde.bones.pelvis.getWorldPosition(new T.Vector3()).y.toFixed(2), feet: ['ball_l', 'ball_r'].map((n) => f(g.clyde.bones[n].getWorldPosition(new T.Vector3()))) };
};
// film(name, start, frames, cams, cols): start() presses the key; the frames named (counted from there) are drawn from each camera into out/shots/clyde_own_<name>.jpg
window.__film = async (name, start, frames, cams, cols, W = 400, H = 330) => {
  const g = window.__game, shots = [], log = [];
  await start();
  for (let f = 0; f <= Math.max(...frames); f++) {
    if (f > 0) window.__step(1);
    if (!frames.includes(f)) continue;
    const p = window.__probe();
    log.push([f, p.state, p.clip, p.t, 'on', p.on, 'short', p.short, 'low', p.farLow, 'hips', p.hips]);
    for (const [cn, c] of cams) {
      window.__look(c());
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const x = cv.getContext('2d'); x.drawImage(g.renderer.domElement, 0, 0, W, H);
      x.fillStyle = '#fff'; x.font = '14px sans-serif'; x.fillText(name + ' +' + f + ' (' + (f / 60).toFixed(2) + ' s) ' + cn + '  ' + p.state, 6, 16);
      shots.push(cv);
    }
  }
  const c = document.createElement('canvas'); c.width = W * cols; c.height = H * Math.ceil(shots.length / cols);
  const x = c.getContext('2d'); x.fillStyle = '#1c1716'; x.fillRect(0, 0, c.width, c.height);
  shots.forEach((s, i) => x.drawImage(s, (i % cols) * W, Math.floor(i / cols) * H));
  return [await window.__post('clyde_own_' + name, c), log];
};
window.__game.S.paused = true; window.__game.sound.mute(true);
'ready'
