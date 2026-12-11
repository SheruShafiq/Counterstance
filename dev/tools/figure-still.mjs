// One still of a hero on the neutral sheet (RTX 4090), for pixel comparisons of shader or figure changes (front, the viewer's turnaround).
// Usage: node dev/tools/figure-still.mjs <out.png> [hero vee|clyde] [cLook] [deg]
import '../../dev/tools/hide-windows.mjs';
import fs from 'node:fs';
import { open } from '../headless.mjs';

const OUT = process.argv[2], HERO = process.argv[3] || 'vee', LOOK = process.argv[4] || '', DEG = +(process.argv[5] || 0);
const H = await open({ path: '/?off=burn,rehearse#playground/0', w: 520, h: 920, gpu: true, seed: 1 });
const page = H.page, errs = [];
page.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
try {
  await page.waitForFunction(() => typeof Menu !== 'undefined' && Menu.ready && Game.state === 'play' && window.WGPU && WGPU.ready, null, { timeout: 60000 });
  await page.evaluate(({ HERO, LOOK, DEG }) => {
    if (LOOK) Variant.set('cLook', LOOK);
    Game.startPlayground(0); Loading.hide();
    for (const id of ['loadveil', 'title3', 'hud']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    Player.setHero(HERO, true);
    Player.x = 0; Player.z = 14; Player.y = World.groundAt(0, 14, 2); Player.yaw = 0; Combat.debt = 0;
    for (let i = 0; i < 20; i++) { Game.tick(1 / 60); Player.x = 0; Player.z = 14; Player.yaw = 0; Player.render(); }
    Viewer.open('pause'); Viewer.setMotion('turn'); Viewer.setBack('sheet'); Viewer.el.style.display = 'none'; R.bg.set('#8d8f96');
    const vt = Viewer.tick.bind(Viewer), SPAN = 2.66, FOV = 12;
    Viewer.tick = (dt) => {
      if (Viewer.motion === 'turn') Player.anim.plant = null;
      vt(dt);
      const rad = (DEG * Math.PI) / 180, s = Viewer.saved, c = R.camera;
      c.fov = FOV; c.updateProjectionMatrix();
      const ty = SPAN / 2 - 0.08, dist = (SPAN / 2) / Math.tan((FOV / 2) * Math.PI / 180), yaw = Viewer.heroYaw + rad;
      c.position.set(s.x + Math.sin(yaw) * dist, Viewer.y0 + ty, s.z + Math.cos(yaw) * dist);
      c.lookAt(s.x, Viewer.y0 + ty, s.z); c.updateMatrixWorld();
    };
    for (let i = 0; i < 72; i++) { Viewer.tick(1 / 60); Game.drawScene(1 / 60); }
  }, { HERO, LOOK, DEG });
  await new Promise((r) => setTimeout(r, 400));
  fs.writeFileSync(OUT, await page.screenshot({ type: 'png' }));
  console.log('Wrote', OUT, 'Errors:', errs.length, errs.slice(0, 2));
} finally { await H.close(); }
