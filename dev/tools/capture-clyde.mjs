// Clyde 7755 Tank (cLook = 'C', DRAFT) — RTX 4090 6-angle turnaround, close-ups, night Playground, Vee scale, motion & metrics.
// Usage: node dev/tools/capture-clyde.mjs <tag>  (writes scratch/clyde_redesign/cap_<tag>/; then python dev/tools/clyde-sheet-cmp.py <tag>)
import '../../dev/tools/hide-windows.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { open, ROOT } from '../headless.mjs';

const LOOK = process.env.CLOOK || 'C'; // (CLOOK=X: the body study)
const TAG = process.argv[2] || 'd2';
const OUT = path.join(ROOT, 'scratch', 'clyde_redesign', `cap_${TAG}`);
fs.mkdirSync(OUT, { recursive: true });

const W = 520, Hh = 920, SPAN = 2.66, FOV = 12, SPAN_TOP = 1.92;
const t0 = Date.now();
const H = await open({ path: '/?off=burn,rehearse#playground/0', w: W, h: Hh, gpu: true, seed: 1 });
const page = H.page;
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));

async function composeGrid(tiles, cols, cellW, cellH, outPath, headerText = '') {
  const b64 = await page.evaluate(async ({ tiles, cols, cellW, cellH, headerText }) => {
    const rows = Math.ceil(tiles.length / cols);
    const hdr = headerText ? 34 : 0;
    const cv = document.createElement('canvas');
    cv.width = cols * cellW;
    cv.height = rows * cellH + hdr;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#101218';
    ctx.fillRect(0, 0, cv.width, cv.height);
    if (headerText) {
      ctx.fillStyle = '#181c26';
      ctx.fillRect(0, 0, cv.width, hdr);
      ctx.fillStyle = '#e8eef8';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(headerText, 14, 22);
    }
    for (let i = 0; i < tiles.length; i++) {
      const img = new Image();
      img.src = 'data:image/png;base64,' + tiles[i].b64;
      await img.decode();
      const c = i % cols, r = Math.floor(i / cols);
      const x = c * cellW, y = hdr + r * cellH;
      ctx.drawImage(img, x, y, cellW, cellH);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.strokeRect(x + 0.5, y + 0.5, cellW - 1, cellH - 1);
      ctx.fillStyle = 'rgba(10,12,18,0.72)';
      ctx.fillRect(x + 6, y + cellH - 24, cellW - 12, 19);
      ctx.fillStyle = '#eef2fa';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(tiles[i].label, x + 11, y + cellH - 11);
    }
    return cv.toDataURL('image/png').split(',')[1];
  }, { tiles, cols, cellW, cellH, headerText });
  fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
}

try {
  await page.waitForFunction(() => typeof Menu !== 'undefined' && Menu.ready && Game.state === 'play' && window.WGPU && WGPU.ready, null, { timeout: 60000 });

  const initInfo = await page.evaluate(async ({ SPAN, FOV, SPAN_TOP, LOOK }) => {
    Variant.set('cLook', LOOK);
    Game.startPlayground(0);
    Loading.hide();
    for (const id of ['loadveil', 'title3', 'hud']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    Player.setHero('clyde', true);
    // Stand on wide-open center tarmac (0, 14); night captures use FOV=24 (~6m dist) so zero Playground poles intersect sightlines
    Player.x = 0; Player.z = 14; Player.y = World.groundAt(0, 14, 2); Player.yaw = 0;
    Combat.debt = 0;
    for (let i = 0; i < 20; i++) { Game.tick(1 / 60); Player.x = 0; Player.z = 14; Player.yaw = 0; Player.render(); }
    Viewer.open('pause');
    Viewer.setMotion('turn');
    Viewer.el.style.display = 'none';
    window.__deg = 0;
    window.__top = false;
    window.__zoom = null;
    window.__fov = FOV;
    const vt = Viewer.tick.bind(Viewer);
    Viewer.tick = (dt) => {
      if (Viewer.motion === 'turn') Player.anim.plant = null;
      vt(dt);
      const Z = window.__zoom, rad = (window.__deg * Math.PI) / 180, s = Viewer.saved, c = R.camera, fov = window.__fov || FOV;
      c.fov = fov; c.updateProjectionMatrix();
      if (window.__top) {
        const spanTop = Z ? Z[1] : SPAN_TOP;
        const dist = (spanTop / 2) / Math.tan((fov / 2) * Math.PI / 180);
        c.position.set(s.x, Viewer.y0 + 1.15 + dist, s.z + 0.001);
        c.up.set(0, 0, -1);
        c.lookAt(s.x, Viewer.y0 + 1.15, s.z);
        c.up.set(0, 1, 0);
      } else {
        const ty = Z ? Z[0] : SPAN / 2 - 0.08;
        const span = Z ? Z[1] : SPAN;
        const dist = (span / 2) / Math.tan((fov / 2) * Math.PI / 180);
        const yaw = Viewer.heroYaw + rad;
        c.position.set(s.x + Math.sin(yaw) * dist, Viewer.y0 + ty, s.z + Math.cos(yaw) * dist);
        c.lookAt(s.x, Viewer.y0 + ty, s.z);
      }
      c.updateMatrixWorld();
    };
    // Let js/dress-clyde.js's real Viewer.tick hook drive the exact in-game turnaround pose!
    window.__step = (n) => { for (let i = 0; i < n; i++) { Viewer.tick(1 / 60); Game.drawScene(1 / 60); } };
    window.__step(90);
    const P = Player, f = P.fig, J = P.J, y = Viewer.y0, bb = new THREE.Box3(), hbb = new THREE.Box3(), sbb = new THREE.Box3();
    f.headM.updateMatrixWorld(true); bb.setFromBufferAttribute(f.headM.geometry.attributes.position).applyMatrix4(f.headM.matrixWorld);
    f.clumpM.updateMatrixWorld(true); hbb.setFromBufferAttribute(f.clumpM.geometry.attributes.position).applyMatrix4(f.clumpM.matrixWorld);
    f.skin.mesh.updateMatrixWorld(true); sbb.setFromBufferAttribute(f.skin.mesh.geometry.attributes.position).applyMatrix4(f.skin.mesh.matrixWorld);
    const marks = {
      cLook: Variant.get('cLook'),
      cC: !!f.cC,
      crown: +(bb.max.y - y).toFixed(4),
      chin: +(bb.min.y - y).toFixed(4),
      headH: +(bb.max.y - bb.min.y).toFixed(4),
      headW: +(bb.max.x - bb.min.x).toFixed(4),
      headD: +(bb.max.z - bb.min.z).toFixed(4),
      hairTop: +(hbb.max.y - y).toFixed(4),
      skinW: +(sbb.max.x - sbb.min.x).toFixed(4),
      skinD: +(sbb.max.z - sbb.min.z).toFixed(4),
      shSpanJoints: +(J.shL.distanceTo(J.shR)).toFixed(4),
      hipSpanJoints: +(J.hpL.distanceTo(J.hpR)).toFixed(4),
      uSheenSuit: f.mSuit?.uniforms?.uSheen?.value,
      uSheenHead: f.mHead?.uniforms?.uSheen?.value,
      uTN: f.mSuit?.uniforms?.uTN?.value,
    };
    for (const k of ['head', 'neck', 'chest', 'hip', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'knR', 'knL', 'ftR', 'ftL']) {
      if (J[k]) marks[k] = [+(J[k].x - P.x).toFixed(3), +(J[k].y - y).toFixed(3), +(J[k].z - P.z).toFixed(3)];
    }
    return marks;
  }, { SPAN, FOV, SPAN_TOP, LOOK });

  fs.writeFileSync(path.join(OUT, 'marks.json'), JSON.stringify({ marks: initInfo, W, H: Hh, SPAN, FOV, SPAN_TOP }, null, 2));
  console.log('INIT MARKS:', JSON.stringify(initInfo));

  // 1. Capture 6-angle turnaround on neutral grey sheet (#8d8f96) + silhouette (for exact measurements) + night Playground
  const ANGLES = [
    ['FRONT', 0, false],
    ['FRONT 3/4', 36, false],
    ['LEFT SIDE', 90, false],
    ['RIGHT SIDE', -90, false],
    ['BACK', 180, false],
    ['TOP DOWN', 0, true],
  ];

  const sheetTiles = [];
  const nightTiles = [];

  for (const back of ['mask', 'sheet', 'night']) {
    await page.evaluate(({ back, FOV }) => {
      Viewer.setBack(back === 'mask' ? 'sheet' : back);
      Viewer.el.style.display = 'none';
      if (back === 'sheet') R.bg.set('#8d8f96');
      if (back === 'mask') { R.bg.set('#00ff00'); if (R.bloom) R.bloom.enabled = false; }
      else if (R.bloom) R.bloom.enabled = true;
      window.__fov = back === 'night' ? 28 : FOV;
    }, { back, FOV });
    for (const [label, deg, isTop] of ANGLES) {
      await page.evaluate(({ deg, isTop, SPAN_TOP }) => {
        window.__deg = deg;
        window.__top = isTop;
        window.__zoom = isTop ? [0, SPAN_TOP] : null;
        window.__step(2);
      }, { deg, isTop, SPAN_TOP });
      const buf = await page.screenshot({ type: 'png' });
      const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      fs.writeFileSync(path.join(OUT, `${back}_${slug}.png`), buf);
      if (back === 'sheet') sheetTiles.push({ label, b64: buf.toString('base64') });
      if (back === 'night') nightTiles.push({ label, b64: buf.toString('base64') });
    }
  }

  await composeGrid(sheetTiles, 6, 360, 640, path.join(OUT, `clyde_c3_${TAG}_turnaround_sheet.png`), `DRAFT ${TAG.toUpperCase()} — CLYDE 7755 TANK · 6-ANGLE TURNAROUND (NEUTRAL SHEET)`);
  await composeGrid(nightTiles, 6, 360, 640, path.join(OUT, `clyde_c3_${TAG}_turnaround_night.png`), `DRAFT ${TAG.toUpperCase()} — CLYDE 7755 TANK · 6-ANGLE TURNAROUND (NIGHT PLAYGROUND)`);

  // 2. Close-up detail contact sheet (4 rows x 4 angles on neutral grey sheet!)
  await page.evaluate((FOV) => { Viewer.setBack('sheet'); Viewer.el.style.display = 'none'; R.bg.set('#8d8f96'); window.__top = false; window.__fov = FOV; }, FOV);
  const DETAIL_ROWS = [
    { name: 'HEAD · CHIN · HAIR · NEURAL BAR', ty: 2.02, span: 0.72, degs: [['FRONT', 0], ['3/4', 42], ['LEFT SIDE', 90], ['BACK', 180]] },
    { name: 'S-CURVE TORSO · PCB · CORE', ty: 1.52, span: 1.08, degs: [['FRONT', 0], ['3/4', 38], ['SIDE', 90], ['BACK', 180]] },
    { name: 'CYBERDECK · STYLIZED HANDS · CUFFS', ty: 1.18, span: 0.86, degs: [['L-FRONT 3/4', 44], ['L-SIDE', 90], ['L-REAR 3/4', 136], ['R-SIDE CUFFS/HAND', -90]] },
    { name: 'BELT · TAILORED THIGHS · GREAVES', ty: 0.74, span: 1.24, degs: [['FRONT', 0], ['3/4', 36], ['SIDE', 90], ['BACK', 180]] },
    { name: 'GREAVES · HEAVY LUGGED BOOTS', ty: 0.30, span: 0.76, degs: [['FRONT', 0], ['3/4', 38], ['LEFT SIDE', 90], ['BACK', 180]] },
  ];
  const detailTiles = [];
  for (const row of DETAIL_ROWS) {
    for (const [dlabel, deg] of row.degs) {
      await page.evaluate(({ deg, ty, span }) => {
        window.__deg = deg;
        window.__top = false;
        window.__zoom = [ty, span * (920 / 520)];
        window.__step(2);
      }, { deg, ty: row.ty, span: row.span });
      const buf = await page.screenshot({ type: 'png', clip: { x: 0, y: 200, width: 520, height: 520 } });
      detailTiles.push({ label: `${row.name} · ${dlabel}`, b64: buf.toString('base64') });
    }
  }
  await composeGrid(detailTiles, 4, 420, 420, path.join(OUT, `clyde_c3_${TAG}_details.png`), `DRAFT ${TAG.toUpperCase()} — CLYDE 7755 TANK · CLOSE-UP DETAILS`);

  // 2b. Head & neck at six angles, larger (the profile is judged here, not in the 4-wide detail row)
  const headTiles = [];
  for (const [hl, deg] of [['FRONT', 0], ['3/4', 40], ['LEFT SIDE', 90], ['REAR 3/4', 140], ['RIGHT SIDE', -90], ['BACK', 180]]) {
    await page.evaluate(({ deg }) => {
      window.__deg = deg; window.__top = false;
      const hy = Player.J.head.y - Viewer.y0;
      window.__zoom = [hy - 0.08, 0.66 * (920 / 520)];
      window.__step(2);
    }, { deg });
    const buf = await page.screenshot({ type: 'png', clip: { x: 0, y: 200, width: 520, height: 520 } });
    headTiles.push({ label: `HEAD · ${hl}`, b64: buf.toString('base64') });
  }
  await composeGrid(headTiles, 6, 400, 400, path.join(OUT, `clyde_c3_${TAG}_head.png`), `DRAFT ${TAG.toUpperCase()} — CLYDE 7755 TANK · HEAD & NECK`);

  // 3. Motion pose check strip (idle, walk, run from multiple angles on neutral sheet!)
  const motionTiles = [];
  for (const [mName, motion, deg, steps] of [
    ['IDLE · 3/4 FRONT', 'idle', 30, 45],
    ['IDLE · SIDE 3/4', 'idle', -52, 20],
    ['WALK · 3/4 FRONT', 'walk', 34, 48],
    ['WALK · SIDE 3/4', 'walk', 68, 22],
    ['RUN · SIDE 3/4', 'run', 64, 45],
    ['RUN · REAR 3/4', 'run', 142, 20],
  ]) {
    await page.evaluate(({ motion, deg, steps }) => {
      Viewer.setMotion(motion);
      Viewer.setBack('sheet');
      Viewer.el.style.display = 'none';
      R.bg.set('#8d8f96');
      window.__deg = deg;
      window.__top = false;
      window.__zoom = null;
      window.__step(steps);
    }, { motion, deg, steps });
    const buf = await page.screenshot({ type: 'png' });
    motionTiles.push({ label: mName, b64: buf.toString('base64') });
  }
  await composeGrid(motionTiles, 6, 340, 600, path.join(OUT, `clyde_c3_${TAG}_motion.png`), `DRAFT ${TAG.toUpperCase()} — CLYDE 7755 TANK · MOTION CHECK (IDLE / WALK / RUN)`);

  // 4. Side-by-side scale comparison vs Vee (neutral night Playground lighting, Combat.debt = 0!)
  await page.setViewportSize({ width: 640, height: 560 });
  const scaleTiles = [];
  await page.evaluate(() => {
    Viewer.close();
    Game.startPlayground(0);
    Loading.hide();
    for (const id of ['loadveil', 'title3', 'hud']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    Combat.debt = 0;
    Player.setHero('clyde', true);
    Player.x = -0.68; Player.z = 14; Player.y = World.groundAt(-0.68, 14, 2); Player.yaw = 0;
    Partner.ensure(); Partner.hero = 'vee'; Partner.useFig('vee');
    Partner.x = 0.68; Partner.z = 14; Partner.y = World.groundAt(0.68, 14, 2); Partner.yaw = 0;
    Partner.net = { st: 'free', og: true, vx: 0, vz: 0, m: Game.mode, gs: 'play', x: 0.68, y: Partner.y, z: 14, yaw: 0 };
    Partner.show(true);
    for (let i = 0; i < 40; i++) {
      Combat.debt = 0;
      Player.iframes = 0; Player.rimPulse = 0;
      Game.tick(1 / 60);
      Player.iframes = 0; Player.rimPulse = 0;
      Player.x = -0.68; Player.z = 14; Player.yaw = 0;
      Player.fig.setHit(0);
      Player.fig.setRim('#e8eef8', 1.0);
      Player.render();
      Player.fig.setHit(0);
      solveRig(Partner, Partner.J);
      Partner.fig.update(Partner.J, Partner, 1 / 60);
    }
    Game.state = 'paused';
  });

  const veeScale = await page.evaluate(() => {
    const bbC = new THREE.Box3(), bbV = new THREE.Box3();
    Player.fig.headM.updateMatrixWorld(true);
    bbC.setFromBufferAttribute(Player.fig.headM.geometry.attributes.position).applyMatrix4(Player.fig.headM.matrixWorld);
    Partner.fig.headM.updateMatrixWorld(true);
    bbV.setFromBufferAttribute(Partner.fig.headM.geometry.attributes.position).applyMatrix4(Partner.fig.headM.matrixWorld);
    return {
      clydeCrownM: +(bbC.max.y - Player.y).toFixed(3),
      veeCrownM: +(bbV.max.y - Partner.y).toFixed(3),
      diffM: +((bbC.max.y - Player.y) - (bbV.max.y - Partner.y)).toFixed(3),
    };
  });
  console.log('SCALE VS VEE:', JSON.stringify(veeScale));

  for (const [label, deg, dist] of [['FRONT vs VEE (NIGHT)', 0, 4.4], ['3/4 FRONT vs VEE (NIGHT)', 34, 4.4], ['REAR 3/4 vs VEE (NIGHT)', 146, 4.4]]) {
    await page.evaluate(({ deg, dist }) => {
      const rad = (deg * Math.PI) / 180, mx = 0, my = 1.12, mz = 14;
      const cx = mx + Math.sin(rad) * dist, cz = mz + Math.cos(rad) * dist;
      R.camera.fov = 34; R.camera.updateProjectionMatrix();
      R.camera.position.set(cx, my + 0.08, cz); R.camera.lookAt(mx, my, mz);
      R.camera.updateMatrixWorld();
      Player.iframes = 0; Player.rimPulse = 0;
      Player.fig.setHit(0);
      Player.fig.setRim('#e8eef8', 1.0);
      Player.render();
      Player.fig.setHit(0);
      solveRig(Partner, Partner.J);
      Partner.fig.update(Partner.J, Partner, 1 / 60);
      HeroFigure.finishAll();
      R.render();
    }, { deg, dist });
    const buf = await page.screenshot({ type: 'png' });
    scaleTiles.push({ label, b64: buf.toString('base64') });
  }
  await composeGrid(scaleTiles, 3, 520, 460, path.join(OUT, `clyde_c3_${TAG}_vs_vee.png`), `DRAFT ${TAG.toUpperCase()} — CLYDE 7755 TANK (${veeScale.clydeCrownM}m) vs VEE (${veeScale.veeCrownM}m)`);

  // 5. Verify Look B still works cleanly with zero errors
  const bCheck = await page.evaluate(() => {
    Variant.set('cLook', 'B');
    Player.setHero('clyde', true);
    Player.render();
    HeroFigure.finishAll();
    R.render();
    return { cLook: Variant.get('cLook'), cC: !!Player.fig?.cC, cB: !!Player.fig?.cB };
  });
  console.log('LOOK B SANITY:', JSON.stringify(bCheck));
  console.log(`Errors: ${errs.length}`, errs, `${((Date.now() - t0) / 1000).toFixed(1)}s`);
} finally {
  await H.close();
}
