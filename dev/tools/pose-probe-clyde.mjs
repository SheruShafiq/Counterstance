// Clyde C turnaround pose probe (RTX 4090): render several pose overrides side by side, front / 3/4 / side, on the neutral sheet.
// Usage: node dev/tools/pose-probe-clyde.mjs <tag> <variants.json>
//   variants.json: [{ "label": "A", "pose": { "rR": 0.3, "aR": 1.4, ... } }, ...]  (pose keys are Player.anim.pose's, radians;
//   an empty pose is the turnaround as js/dress-clyde.js sets it; "hand": -1 flat .. 0 relaxed .. 1 fist). Writes scratch/clyde_redesign/probe_<tag>.png
import '../../dev/tools/hide-windows.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { open, ROOT } from '../headless.mjs';

const LOOK = process.env.CLOOK || 'C'; // (CLOOK=X: the body study)
const TAG = process.argv[2] || 'p1';
const VARIANTS = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const OUT = path.join(ROOT, 'scratch', 'clyde_redesign', `probe_${TAG}.png`);
const W = 520, Hh = 920, SPAN = 2.66, FOV = 12;
const ANGLES = [['FRONT', 0], ['3/4', 36], ['SIDE', 90]];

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
    R.bg.set('#8d8f96');
    window.__deg = 0;
    window.__ov = null;
    const vt = Viewer.tick.bind(Viewer);
    Viewer.tick = (dt) => {
      if (Viewer.motion === 'turn') Player.anim.plant = null;
      vt(dt);
      if (window.__ov) { Object.assign(Player.anim.pose, window.__ov); solveRig(Player, Player.J); }
      if (window.__hand != null) Player.handPose = [window.__hand, window.__hand];
      const rad = (window.__deg * Math.PI) / 180, s = Viewer.saved, c = R.camera;
      c.fov = FOV; c.updateProjectionMatrix();
      const ty = SPAN / 2 - 0.08, dist = (SPAN / 2) / Math.tan((FOV / 2) * Math.PI / 180), yaw = Viewer.heroYaw + rad;
      c.position.set(s.x + Math.sin(yaw) * dist, Viewer.y0 + ty, s.z + Math.cos(yaw) * dist);
      c.lookAt(s.x, Viewer.y0 + ty, s.z);
      c.updateMatrixWorld();
    };
    window.__step = (n) => { for (let i = 0; i < n; i++) { Viewer.tick(1 / 60); Game.drawScene(1 / 60); } };
    window.__step(60);
  }, { SPAN, FOV, LOOK });

  const tiles = [];
  for (const [al, deg] of ANGLES) {
    for (const v of VARIANTS) {
      const J = await page.evaluate(({ pose, hand, deg }) => {
        window.__ov = Object.keys(pose).length ? pose : null;
        window.__hand = hand ?? null;
        window.__deg = deg;
        window.__step(12);
        const J = Player.J, P = Player, y = Viewer.y0, r = (k) => [+(J[k].x - P.x).toFixed(3), +(J[k].y - y).toFixed(3), +(J[k].z - P.z).toFixed(3)];
        return { elR: r('elR'), haR: r('haR'), shR: r('shR'), knR: r('knR'), ftR: r('ftR'), ftL: r('ftL'), hip: r('hip') };
      }, { pose: v.pose, hand: v.hand, deg });
      if (deg === 0) console.log(v.label, JSON.stringify(J));
      const buf = await page.screenshot({ type: 'png' });
      tiles.push({ label: `${v.label} · ${al}`, b64: buf.toString('base64') });
    }
  }
  const cols = VARIANTS.length, big = cols <= 3, cw = big ? 520 : 260, ch = big ? 920 : 460;
  const b64 = await page.evaluate(async ({ tiles, cols, cw, ch, hdr }) => {
    const rows = Math.ceil(tiles.length / cols), cv = document.createElement('canvas');
    cv.width = cols * cw; cv.height = rows * ch + 30;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#101218'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#e8eef8'; ctx.font = 'bold 14px monospace'; ctx.fillText(hdr, 10, 20);
    for (let i = 0; i < tiles.length; i++) {
      const img = new Image(); img.src = 'data:image/png;base64,' + tiles[i].b64; await img.decode();
      const x = (i % cols) * cw, y = 30 + Math.floor(i / cols) * ch;
      ctx.drawImage(img, x, y, cw, ch);
      ctx.fillStyle = 'rgba(10,12,18,0.72)'; ctx.fillRect(x + 4, y + ch - 20, cw - 8, 16);
      ctx.fillStyle = '#eef2fa'; ctx.font = 'bold 10px monospace'; ctx.fillText(tiles[i].label, x + 8, y + ch - 8);
    }
    return cv.toDataURL('image/png').split(',')[1];
  }, { tiles, cols, cw, ch, hdr: `DRAFT POSE PROBE ${TAG.toUpperCase()} — CLYDE ${LOOK}` });
  fs.writeFileSync(OUT, Buffer.from(b64, 'base64'));
  console.log('Wrote', OUT, 'Errors:', errs.length, errs.slice(0, 5).join(' | '));
} finally {
  await H.close();
}
