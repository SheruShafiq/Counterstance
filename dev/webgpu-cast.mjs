// Two cast bodies may share one WebGPU shader graph. Changing either body's fabric or hit flash must affect only its wearer.
// Run with node dev/webgpu-cast.mjs on a machine with a WebGPU adapter.
import assert from 'node:assert/strict';
import { open } from './headless.mjs';

const h = await open({ path: '/?gpu=1&tombaughWorkers=1&agent', gpu: true, w: 960, h: 540 });
try {
  await h.page.waitForFunction(() => window.WGPU?.ready);
  const result = await h.page.evaluate(async () => {
    await import('/dev/drive.js');
    Bot.declined = true; Game.startPlayground(9); __run(0.4);
    for (const e of Enemies.list) { e.alive = false; e.dispose(); }
    Enemies.list.length = 0; place(-90, 8, Math.PI);
    const workers = ['ronin', 'brute'].map((type, i) => Enemies.spawn(type, -95 + (i ? 1.13 : -1.13), 9, { spawn: 'none' }));
    for (const e of workers) { e.toIdle(); e.cooldown = 60; e.yaw = Math.PI; }
    __run(0.12); Cam.cine = { menu: true, k: 60, pos: new V3(-95, 1.5, 5.4), look: new V3(-95, 1.17, 9), fovAdd: 0, roll: 0 };
    for (let i = 0; i < 30; i++) Cam.update(1 / 60, null);
    Game.draw(0);
    async function pixels() {
      R.render(); const img = new Image(); img.src = await WGPU.still(R); await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0); return ctx.getImageData(0, 0, c.width, c.height);
    }
    const ref = await pixels(), probes = [];
    async function changed() {
      const next = await pixels(), halves = [0, 0];
      for (let i = 0; i < ref.data.length; i += 4) {
        const x = i / 4 % ref.width;
        const delta = Math.abs(ref.data[i] - next.data[i]) + Math.abs(ref.data[i + 1] - next.data[i + 1]) + Math.abs(ref.data[i + 2] - next.data[i + 2]);
        if (delta > 60) halves[x < ref.width / 2 ? 0 : 1]++;
      }
      return halves;
    }
    for (const e of workers) {
      const { aCol: col, aEm: emission } = e.fig.body.geometry.attributes, savedCol = col.array.slice(), savedEm = emission.array.slice();
      for (let i = 0; i < col.count; i++) { col.setXYZ(i, 1, 0, 0.8); emission.setX(i, 1); }
      col.needsUpdate = emission.needsUpdate = true; const fabric = await changed();
      col.array.set(savedCol); emission.array.set(savedEm); col.needsUpdate = emission.needsUpdate = true;
      e.fig.setHit(1); const hit = await changed(); e.fig.setHit(0);
      probes.push({ kind: e.fig.kind, side: R.toScreen(e.x, e.y + e.h / 2, e.z)[0] < R.w / 2 ? 0 : 1, fabric, hit });
    }
    return { backend: WGPU.backend, probes, errors: [...__errs] };
  });
  assert.equal(result.backend, 'webgpu'); assert.deepEqual(result.errors, []); assert.deepEqual(h.errs, []);
  for (const p of result.probes) for (const channel of ['fabric', 'hit']) {
    const own = p[channel][p.side], other = p[channel][1 - p.side];
    assert(own > 200 && other < own * 0.12, p.kind + ' ' + channel + ' changed pixels ' + p[channel]);
  }
  console.log(JSON.stringify(result.probes));
  await h.page.evaluate(() => import('/dev/checks.js').then(() => true));
  for (const prefix of ['Tombaugh workers', 'the oath in the chapel']) {
    const checked = await h.page.evaluate(async prefix => {
      const check = __checks.find(c => c.name.startsWith(prefix));
      return __runCheck(check.name, false);
    }, prefix);
    assert(checked.ok, checked.detail);
    console.log(checked.detail);
  }
  assert.deepEqual(h.errs, []);
} finally { await h.close(); }
