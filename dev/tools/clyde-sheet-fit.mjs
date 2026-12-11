// Clyde body study vs the design sheet (RTX 4090): the figure in the sheet's own poses (the A-pose from the front, arms hanging from
// the side and the back), near-orthographic, as green-screen masks and as lit stills. dev/tools/clyde-sheet-fit.py lays them over the sheet.
// Usage: [CLOOK=X] node dev/tools/clyde-sheet-fit.mjs <tag> [poses.json]   →  scratch/clyde_redesign/fit_<tag>/{front,quarter,side,back}[w]_{mask,lit}.png
//   poses.json (optional): { "A": {pose keys}, "H": {pose keys}, "W": {pose keys} } laid over the defaults below
import '../../dev/tools/hide-windows.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { open, ROOT } from '../headless.mjs';

const LOOK = process.env.CLOOK || 'X';
const TAG = process.argv[2] || 'f1';
const OVER = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : {};
const DIR = path.join(ROOT, 'scratch', 'clyde_redesign', `fit_${TAG}`);
fs.mkdirSync(DIR, { recursive: true });
const W = 720, Hh = 920, SPAN = 2.66, FOV = 4;
const STILL = { hx: 0, hy: 0, hz: 0, yaw: 0, lean: 0, roll: 0, cYaw: 0, cLean: 0, hdP: 0, hdY: 0, fRx: 0.139, fLx: -0.139, fRz: -0.075, fLz: -0.075, fRy: 0, fLy: 0, kR: 0, kL: 0, fRa: 0, fLa: 0, tR: 0, tL: 0 };
const POSES = {
  A: { ...STILL, rR: 0.66, aR: 1.5708, yR: -0.62, rL: 0.66, aL: -1.5708, yL: -0.62, eR: 0, eL: 0, ...(OVER.A || {}) }, // the sheet's "T-pose" (an A-pose)
  H: { ...STILL, rR: 0.31, aR: 1.5, yR: -0.72, rL: 0.31, aL: -1.5, yL: -0.72, eR: -0.5, eL: 0.5, ...(OVER.H || {}) }, // arms hanging
  W: OVER.W || null, // Use the viewer's actual X stance unless testing a pose override.
};
const VIEWS = [['front', 'A', 0], ['side', 'H', -90], ['back', 'H', 180], ['frontw', 'W', 0], ['quarterw', 'W', -35], ['sidew', 'W', -90], ['backw', 'W', 180]];

const H = await open({ path: '/?off=burn,rehearse#playground/0', w: W, h: Hh, gpu: true, seed: 1 });
const page = H.page;
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
try {
  await page.waitForFunction(() => typeof Menu !== 'undefined' && Menu.ready && Game.state === 'play' && window.WGPU && WGPU.ready, null, { timeout: 60000 });
  await page.evaluate(({ SPAN, FOV, LOOK }) => {
    Variant.set('cLook', LOOK);
    Game.startPlayground(0);
    Loading.hide();
    for (const id of ['loadveil', 'title3', 'hud']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    Player.setHero('clyde', true);
    Player.x = 0; Player.z = 14; Player.y = World.groundAt(0, 14, 2); Player.yaw = 0;
    Combat.debt = 0;
    for (let i = 0; i < 20; i++) { Game.tick(1 / 60); Player.x = 0; Player.z = 14; Player.yaw = 0; Player.render(); }
    Viewer.open('pause');
    Viewer.setMotion('turn');
    Viewer.setBack('sheet');
    Viewer.el.style.display = 'none';
    window.__deg = 0;
    window.__ov = null;
    const vt = Viewer.tick.bind(Viewer);
    Viewer.tick = (dt) => {
      if (Viewer.motion === 'turn') Player.anim.plant = null;
      vt(dt);
      if (window.__ov) { Object.assign(Player.anim.pose, window.__ov); solveRig(Player, Player.J); }
      if (window.__ov) Player.handPose = [0.15, 0.15];
      const rad = (window.__deg * Math.PI) / 180, s = Viewer.saved, c = R.camera;
      c.fov = FOV; c.near = 1; c.far = 200; c.updateProjectionMatrix();
      const ty = SPAN / 2 - 0.08, dist = (SPAN / 2) / Math.tan((FOV / 2) * Math.PI / 180), yaw = Viewer.heroYaw + rad;
      c.position.set(s.x + Math.sin(yaw) * dist, Viewer.y0 + ty, s.z + Math.cos(yaw) * dist);
      c.lookAt(s.x, Viewer.y0 + ty, s.z);
      c.updateMatrixWorld();
    };
    window.__step = (n) => { for (let i = 0; i < n; i++) { Viewer.tick(1 / 60); Game.drawScene(1 / 60); } };
    window.__step(60);
  }, { SPAN, FOV, LOOK });
  for (const [name, pk, deg] of VIEWS) {
    for (const kind of ['lit', 'mask']) {
      const J = await page.evaluate(({ pose, deg, kind }) => {
        window.__ov = pose; window.__deg = deg;
        if (kind === 'mask') { R.bg.set('#00ff00'); if (R.bloom) R.bloom.enabled = false; } else { R.bg.set('#8d8f96'); if (R.bloom) R.bloom.enabled = true; }
        window.__step(14);
        const J = Player.J, P = Player, y = Viewer.y0, r = (k) => [+(J[k].x - P.x).toFixed(3), +(J[k].y - y).toFixed(3), +(J[k].z - P.z).toFixed(3)];
        return Object.fromEntries(['hip', 'neck', 'head', 'shR', 'elR', 'haR', 'knR', 'ftR'].map((k) => [k, r(k)]));
      }, { pose: POSES[pk], deg, kind });
      if (kind === 'lit') console.log(name, JSON.stringify(J));
      fs.writeFileSync(path.join(DIR, `${name}_${kind}.png`), await page.screenshot({ type: 'png' }));
    }
  }
  console.log('Wrote', DIR, 'Errors:', errs.length, errs.slice(0, 5).join(' | '));
} finally {
  await H.close();
}
