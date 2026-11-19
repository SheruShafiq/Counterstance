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
window.__game.S.paused = true; window.__game.sound.mute(true);
'ready'
