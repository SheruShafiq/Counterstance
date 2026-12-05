// Vee's charge poses on the RTX 4090: the high-jump coil, the standing blocks (backstep held), the mid-sprint overdrive charge.
// node scratch/charge_pose/cap.mjs <tag> [variant] [strips:0|1]
import { open, ROOT, SOFTWARE } from '../../dev/headless.mjs';
import fs from 'node:fs'; import path from 'node:path';
const tag = process.argv[2] || 'before', variant = process.argv[3] || '', doStrips = process.argv[4] !== '0';
if (SOFTWARE) throw Error('A hardware adapter is required');
const dir = path.join(ROOT, 'scratch', 'charge_pose', tag); fs.mkdirSync(dir, { recursive: true });
const run = await open({ path: '/#playground/1', w: 960, h: 640, gpu: true, wait: false, seed: 77 });
const { page, errs } = run;
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
try {
  if (process.env.ORIG) { const { execFileSync } = await import('node:child_process'); const prior = execFileSync('git', ['show', 'HEAD:js/veemove.js'], { cwd: ROOT, maxBuffer: 8e6 }); await page.route(/\/js\/veemove\.js(?:\?|$)/, r => r.fulfill({ body: prior, contentType: 'text/javascript' })); await page.reload(); }
  const cdp = await run.browser.newBrowserCDPSession(); const { gpu } = await cdp.send('SystemInfo.getInfo');
  if (!/RTX 4090/i.test(gpu.devices[0].deviceString)) throw Error('Active 4090 required: ' + gpu.devices[0].deviceString);
  await page.waitForFunction(() => window.WGPU?.ready && typeof Menu !== 'undefined' && Menu.ready && Game.state === 'play', null, { timeout: 100000 });
  await page.evaluate((variant) => {
    if (variant) Variant.v.chargePose = variant; if (!window.FXON) Settings.set('motionFx', 0);
    Game.frame = () => {}; Game.seed = 77; Time.real = 12; Time.game = 12;
    let seed = 8463; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    Game.startPlayground(1); Player.setHero('vee', true); Loading.hide();
    R.renderer.backend.device.addEventListener('uncapturederror', e => console.error(e.error.message));
    const reset = (grip) => {
      Game.startPlayground(1); Input.keys.clear(); Input.clear(); Combat.debt = 0; Player.x += 32;
      window.keepDrawn = grip === VG.FWD; Player.dashCD = 0; Player.vx = Player.vz = 0; Player.onGround = true; Player.vGrip = grip || VG.SHEATH;
    };
    const W = 960, H = 640, rt = new THREE.RenderTarget(W, H), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H);
    const step = (n = 1) => { for (let i = 0; i < n; i++) { if (window.keepDrawn && Player.vm) Player.vm.lastCut = Player.time; Game.tick(1 / 60); Player.render(); HeroFigure.finishAll(); } };
    const key = (a, d) => { if (d) { Input.keys.add(Input.binds.kb[a]); Input.down(a); } else { Input.keys.delete(Input.binds.kb[a]); Input.up(a); } };
    const stat = () => { const J = Player.J, gy = World.groundAt(Player.x, Player.z, Player.y + 0.3);
      const low = Math.min(J.ftR.y, J.ftL.y, J.haR?.y ?? 9, J.haL?.y ?? 9, J.tip?.y ?? 9) - gy;
      return { state: Player.state, jump: Player.jumpCharge, load: Player.vm?.loadL?.c ?? null, rush: Player.rushCharge, speed: Math.hypot(Player.vx, Player.vz), head: J.head.y - Player.y, hip: J.hip ? J.hip.y - Player.y : J.pelvis ? J.pelvis.y - Player.y : null, tip: J.tip ? J.tip.y - gy : null, ft: Math.min(J.ftR.y, J.ftL.y) - gy, ha: Math.min(J.haR?.y ?? 9, J.haL?.y ?? 9) - gy, low, proc: Player.anim.proc?.name, torsoDeg: Math.round(Math.acos(Math.min(1, (J.neck.y - J.hip.y) / J.neck.distanceTo(J.hip))) * 57.3), headDeg: Math.round(Math.acos(Math.min(1, (J.head.y - J.neck.y) / J.head.distanceTo(J.neck))) * 57.3), knL: J.knL.y - gy, knR: J.knR.y - gy, elL: J.elL.y - gy, shL: J.shL.y - gy, haL: J.haL.y - gy, haR: J.haR.y - gy, plantL: Player.vPlantL, saya: (() => { const a = new THREE.Vector3(), b = new THREE.Vector3(); VeeMove.hip(Player, Player.anim.pose, a, b); return a.y + b.y * 1.02 * (Player.scale || 1) - gy; })() }; };
    // angle: degrees round her from straight ahead (0 = front); far: the game camera's distance
    const grab = async (angle = -45, low = false, far = false) => {
      const yaw = Player.yaw + angle * Math.PI / 180, c = new THREE.Vector3(Player.x, Player.y + 0.8, Player.z), d = far ? 5.2 : 3.1;
      R.camera.position.set(c.x + Math.sin(yaw) * d, c.y + (low ? -0.55 : far ? 1.5 : 0.15), c.z + Math.cos(yaw) * d);
      R.camera.fov = 42; R.camera.aspect = 1.5; R.camera.updateProjectionMatrix(); R.camera.lookAt(c); R.camera.updateMatrixWorld(true);
      FX.sync(); R.renderer.setRenderTarget(rt); R.render(); R.renderer.setRenderTarget(null);
      const px = await R.renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H); im.data.set(px.subarray(0, im.data.length)); ctx.putImageData(im, 0, 0);
      return cv.toDataURL('image/jpeg', 0.9).split(',')[1];
    };
    const sprint = (sp) => { Player.sprint = true; Player.broke = sp > 20; Player.rushBonus = 0; Player.vx = Math.sin(Player.yaw) * sp; Player.vz = Math.cos(Player.yaw) * sp; key('fwd', true); };
    window.cap = { reset, step, key, stat, grab, sprint };
    reset(); step(60);
  }, variant);
  const ev = s => page.evaluate(s);
  const snap = async (name, args) => fs.writeFileSync(path.join(dir, name + '.jpg'), Buffer.from(await page.evaluate(a => cap.grab(...a), args), 'base64'));
  const ANG = [['front', 0, false], ['tq', -45, false], ['side', -90, false], ['back', 180, false], ['lowfront', -15, true], ['game', 160, false, true]];
  const log = {};
  const multi = async (name) => { log[name] = await ev('cap.stat()'); for (const [a, deg, low, far] of ANG) await snap(`${name}_${a}`, [deg, low, !!far]); console.log(name, JSON.stringify(log[name])); };
  const strip = async (name, n, between) => { if (!doStrips) return; const d = path.join(dir, 'strip_' + name); fs.mkdirSync(d, { recursive: true }); const L = [];
    for (let i = 0; i < n; i++) { if (between) await ev(between(i)); await ev('cap.step(1)'); L.push(await ev('cap.stat()')); await snap(`strip_${name}/${String(i).padStart(3, '0')}`, [-90, false, false]); }
    log['strip_' + name] = L; };
  // gate on the charge's real value, not frame counts
  const until = async (expr, max = 200) => { for (let i = 0; i < max; i++) { if (await ev(expr)) return; await ev('cap.step(1)'); } throw Error('never: ' + expr); };

  for (const grip of process.env.FAST ? ['SHEATH'] : ['SHEATH', 'FWD']) {
    const g = grip === 'SHEATH' ? '' : '_drawn';
    // ── A: the high-jump coil ──
    await ev(`cap.reset(VG.${grip}); cap.step(40); cap.key('jump', true)`);
    await until('Player.jumpCharging()'); await multi('jump0' + g);
    await until('Player.jumpCharge >= 0.5'); await multi('jump50' + g);
    await until('Player.jumpCharge >= 1'); await ev('cap.step(10)'); await multi('jump100' + g);
    await ev("cap.key('jump', false); cap.step(4)"); await multi('jumpRel' + g);
    if (!g) {
      await ev(`cap.reset(VG.${grip}); cap.step(40); cap.key('jump', true)`);
      await strip('jumpBuild', 60);
      await ev("cap.key('jump', false)"); await strip('jumpRel', 30);
    }
    // ── B: the standing blocks (Shift held from a stand) ──
    await ev(`cap.reset(VG.${grip}); cap.step(40); cap.key('dash', true)`);
    await until('Player.vm?.loadL'); await multi('load0' + g);
    await until('Player.vm.loadL.c >= 0.5'); await multi('load50' + g);
    await until('Player.vm.loadL.c >= 1'); await ev('cap.step(10)'); await multi('load100' + g);
    await ev("cap.key('dash', false); cap.key('fwd', true); cap.step(4)"); await multi('loadRel' + g);
    if (!g) {
      await ev(`cap.reset(VG.${grip}); cap.step(40); cap.key('dash', true)`);
      await strip('loadBuild', 80);
      await ev("cap.key('dash', false); cap.key('fwd', true)"); await strip('loadRel', 30);
    }
    // ── C: the mid-sprint charge (Shift held while sprinting), at a sprint and at rush speed ──
    for (const sp of process.env.FAST ? [] : [10.5, 22]) {
      const n = 'run' + Math.round(sp);
      await ev(`cap.reset(VG.${grip}); cap.step(30); cap.sprint(${sp}); cap.step(40); cap.key('dash', true)`);
      await until(`Player.coilT >= MV.RUSH_TAP`); await multi(n + '_0' + g);
      await until('Player.rushCharge >= 0.5'); await multi(n + '_50' + g);
      await until('Player.rushCharge >= 1'); await ev('cap.step(10)'); await multi(n + '_100' + g);
      await ev("cap.key('dash', false); cap.step(4)"); await multi(n + '_Rel' + g);
      if (!g && sp === 10.5) {
        await ev(`cap.reset(VG.${grip}); cap.step(30); cap.sprint(${sp}); cap.step(30)`);
        await strip('runBuild', 80, i => i === 10 ? "cap.key('dash', true)" : 'void 0');
        await ev("cap.key('dash', false)"); await strip('runRel', 30);
      }
    }
  }
  fs.writeFileSync(path.join(dir, 'log.json'), JSON.stringify({ gpu: gpu.devices[0].deviceString, variant, errs, log }, null, 1));
  console.log('errors', errs.length, errs.slice(0, 5));
} finally { await run.close(); }
