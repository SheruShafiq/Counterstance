// Vee's charge-load arm drafts (Variant chargeLoad: shipped, iai, braced, counter) on the RTX 4090: one fixed timeline per scene (press f30, held
// 150 frames through full to Weight tier 3, let go, 45 frames of the launch), per frame the numbers the arms are gated on, frames optional.
//   node dev/tools/vee-charge-arms.mjs <out dir> [variants=shipped,iai,braced,counter] [scenes=jump,stand] [grips=SHEATH,FWD]
// env: MINEDIR=<dir> serves any js/<f>.js under it in place of the tree's (dirty js files not under it come from HEAD); FRAMES=1 renders the
// sheathed takes (CAMS=side,tq,chase; DRAFT burned in on drafts) and FRAMES=all the drawn ones too. Then: --report <out dir> prints the gate.
// Per frame: each hand's distance to its target (VeeMove.clTargets: hilt, saya, thigh), hands and elbows against the body (torso, thighs,
// shins as capsules) and the saya, the head's up and its face off her line, the planted toes, and on the launch's first frames every joint's
// move against the root (hands against the neck). (From scratch/charge_pose/r7/run.mjs, round 7.)
import { open, ROOT, SOFTWARE } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawn } from 'node:child_process';
const argv = process.argv.slice(2);
if (argv[0] === '--report') { report(path.resolve(ROOT, argv[1])); process.exit(0); }
if (SOFTWARE) throw Error('A hardware adapter is required');
const dir = path.resolve(ROOT, argv[0] || 'scratch/charge-arms'), VARS = (argv[1] || 'shipped,iai,braced,counter').split(','), SCENES = (argv[2] || 'jump,stand').split(','), GRIPS = (argv[3] || 'SHEATH,FWD').split(',');
const FRAMES = process.env.FRAMES, CAMS = (process.env.CAMS || 'side,tq,chase').split(','), W = 1280, H = 720; fs.mkdirSync(dir, { recursive: true });
const run = await open({ path: '/#playground/1', w: W, h: H, gpu: true, wait: false, seed: 77 }); const { page, errs } = run;
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
const ff = (args) => new Promise((res) => { const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args]); p.on('close', res); }), encs = [];
try {
  { const dirty = execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd: ROOT }).toString().split('\n').filter((f) => /^js\/.*\.js$/.test(f)), body = new Map();
    for (const f of dirty) body.set(f, execFileSync('git', ['show', `HEAD:${f}`], { cwd: ROOT, maxBuffer: 3e7 }));
    if (process.env.MINEDIR) { const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
      const base = path.resolve(ROOT, process.env.MINEDIR); for (const f of walk(base)) if (f.endsWith('.js')) body.set(path.relative(base, f).split(path.sep).join('/'), fs.readFileSync(f)); }
    await page.route((u) => body.has(new URL(u).pathname.slice(1)), (r) => r.fulfill({ body: body.get(new URL(r.request().url()).pathname.slice(1)), contentType: 'text/javascript' }));
    console.log('served:', [...body.keys()].join(' ')); await page.reload(); }
  const cdp = await run.browser.newBrowserCDPSession(); const { gpu } = await cdp.send('SystemInfo.getInfo');
  if (!/RTX 4090/i.test(gpu.devices[0].deviceString)) throw Error('Active 4090 required: ' + gpu.devices[0].deviceString);
  await page.waitForFunction(() => window.WGPU?.ready && typeof Menu !== 'undefined' && Menu.ready && Game.state === 'play', null, { timeout: 120000 });
  await page.evaluate(({ W, H }) => {
    Game.frame = () => {}; Game.seed = 77; Time.real = 12; Time.game = 12; Game.startPlayground(1); Player.setHero('vee', true); Loading.hide();
    for (const id of ['loadveil', 'title3', 'hud']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    const reseed = () => { let seed = 8463; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; };
    const reset = (variant, grip) => { reseed(); Variant.v.chargeLoad = variant; Game.startPlayground(1); Input.keys.clear(); Input.clear(); Combat.debt = 14; Player.x += 32;
      window.keepDrawn = grip !== 'SHEATH'; Player.dashCD = 0; Player.vx = Player.vz = 0; Player.onGround = true; Player.vGrip = VG[grip]; };
    const step = () => { if (window.keepDrawn && Player.vm) Player.vm.lastCut = Player.time; Game.tick(1 / 60); Player.render(); HeroFigure.finishAll(); FX.sync(); };
    const key = (a, d) => { if (d) { Input.keys.add(Input.binds.kb[a]); Input.down(a); } else { Input.keys.delete(Input.binds.kb[a]); Input.up(a); } };
    const V = THREE.Vector3, v = new V(), a = new V(), b = new V(), d = new V(), hUp = new V();
    const segD = (p, A, B) => { a.copy(B).sub(A); const L2 = a.lengthSq(); const t = L2 < 1e-9 ? 0 : Math.max(0, Math.min(1, d.copy(p).sub(A).dot(a) / L2)); return p.distanceTo(b.copy(A).addScaledVector(a, t)); };
    const KIND = { mBoot: 'boot', mSole: 'boot', mHeelV: 'boot', mHeelEdgeV: 'boot' };
    const boots = () => { const f = Player.fig, J = Player.J, mats = new Set(Object.keys(KIND).map((k) => f[k]).filter(Boolean)), L = { R: [], L: [] }; f.group.updateMatrixWorld(true);
      f.group.traverse((o) => { if (!o.isMesh || !mats.has(o.material)) return; for (let p = o; p; p = p.parent) if (!p.visible) return; v.setFromMatrixPosition(o.matrixWorld); (v.distanceTo(J.ftR) < v.distanceTo(J.ftL) ? L.R : L.L).push(o); }); return L; };
    let TOE = null;
    const pickToe = () => { const gy = World.groundAt(Player.x, Player.z, Player.y + 0.3), B = boots(), Fx = Math.sin(Player.yaw), Fz = Math.cos(Player.yaw); TOE = {};
      for (const s of ['R', 'L']) { let best = null, bs = -9; for (const o of B[s]) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (v.y - gy > 0.006) continue; const sc = v.x * Fx + v.z * Fz; if (sc > bs) { bs = sc; best = [o, i]; } } } TOE[s] = best; } };
    const toes = () => { const o = {}; if (!TOE) return o; for (const s of ['R', 'L']) { const q = TOE[s]; if (!q) continue; v.fromBufferAttribute(q[0].geometry.attributes.position, q[1]).applyMatrix4(q[0].matrixWorld); o[s] = [v.x, v.y, v.z]; } return o; };
    const P3 = (x) => [+x.x.toFixed(4), +x.y.toFixed(4), +x.z.toFixed(4)];
    const metrics = () => {
      const P = Player, J = P.J, f = P.fig, p = P.anim.pose, gy = World.groundAt(P.x, P.z, P.y + 0.3), dr = VeeMove.clDraft(); f.group.updateMatrixWorld(true); hUp.set(0, 1, 0).transformDirection(f.headM.matrixWorld);
      const Fx = Math.sin(P.yaw), Fz = Math.cos(P.yaw), ff = J.faceF, faceYaw = Math.atan2(ff.x * Fz - ff.z * Fx, ff.x * Fx + ff.z * Fz) * 57.2958;
      const T = dr ? VeeMove.clTargets(P, p, dr, {}) : { R: null, L: null }, tgt = {}; for (const k of ['R', 'L']) tgt[k] = T[k] ? { kind: T[k][0], d: +(Math.hypot(J['ha' + k].x - T[k][1], J['ha' + k].y - T[k][2], J['ha' + k].z - T[k][3]) * 1000).toFixed(1) } : null;
      // hands and elbows against the body (capsules: torso hip-neck 0.11, thighs 0.075, shins 0.055) and the saya (mouth +0.15 .. +1.0, 0.025)
      const body = [['torso', J.hip, J.neck, 0.11], ['thighR', J.hpR, J.knR, 0.075], ['thighL', J.hpL, J.knL, 0.075], ['shinR', J.knR, J.ftR, 0.055], ['shinL', J.knL, J.ftL, 0.055]];
      const mouth = new V(), sd = new V(); VeeMove.hip(P, p, mouth, sd); const s0 = mouth.clone().addScaledVector(sd, 0.15), s1 = mouth.clone().addScaledVector(sd, 1.0);
      const clr = {}; for (const j of ['haR', 'haL', 'elR', 'elL']) { let m = 9, w = ''; for (const [n, A, B, r] of body) { const c = segD(J[j], A, B) - r; if (c < m) { m = c; w = n; } } clr[j] = [+(m * 1000).toFixed(0), w, +((segD(J[j], s0, s1) - 0.025) * 1000).toFixed(0)]; }
      return { gy, headUp: +hUp.y.toFixed(3), faceYaw: +faceYaw.toFixed(1), hip: +(J.hip.y - gy).toFixed(3), tgt, clr, toe: toes(), root: [P.x, P.y, P.z], onGround: P.onGround, state: P.state,
        c: P.jumpCharging() ? P.jumpCharge : VeeMove.st(P).loadL ? VeeMove.st(P).loadL.c : P.rushCharge, tier: P.jumpCharging() ? P.jumpTier : Math.round((P.rushBonus || 0) / MV.RUSH_GAIN),
        J: Object.fromEntries(['head', 'neck', 'hip', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'knR', 'knL', 'ftR', 'ftL', 'tip'].map((k) => [k, P3(J[k])])) };
    };
    const rt = new THREE.RenderTarget(W, H), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), cam = R.camera;
    let anchor = null; const setAnchor = () => { anchor = { x: Player.x, z: Player.z, y: World.groundAt(Player.x, Player.z, Player.y + 0.3), yaw: Player.yaw }; };
    const grab = async (which, lines, draft) => {
      const s = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, asp: cam.aspect };
      if (which === 'tq' || which === 'side') { const yaw = anchor.yaw + (which === 'tq' ? -0.8 : -Math.PI / 2), c = new V(anchor.x, anchor.y + (which === 'tq' ? 0.55 : 0.75), anchor.z), dd = which === 'tq' ? 2.9 : 4.2;
        cam.position.set(c.x + Math.sin(yaw) * dd, c.y + (which === 'tq' ? 0.25 : 0.15), c.z + Math.cos(yaw) * dd); cam.fov = 40; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.lookAt(c); cam.updateMatrixWorld(true); }
      else { cam.aspect = W / H; cam.updateProjectionMatrix(); }
      FX.sync(); R.renderer.setRenderTarget(rt); R.render(); R.renderer.setRenderTarget(null);
      cam.position.copy(s.p); cam.quaternion.copy(s.q); cam.fov = s.fov; cam.aspect = s.asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      const px = await R.renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H); im.data.set(px.subarray(0, im.data.length)); ctx.putImageData(im, 0, 0);
      ctx.font = '600 24px Consolas, monospace'; ctx.textBaseline = 'top';
      lines.forEach(([txt, col], i) => { const w = ctx.measureText(txt).width + 16, y = i === 0 ? 8 : H - 40; ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(8, y, w, 32); ctx.fillStyle = col; ctx.fillText(txt, 16, y + 4); });
      if (draft) { ctx.font = '800 64px Consolas, monospace'; const t = 'DRAFT', w = ctx.measureText(t).width; ctx.fillStyle = 'rgba(200,30,30,0.8)'; ctx.fillRect(W - w - 40, 14, w + 28, 74); ctx.fillStyle = '#fff'; ctx.fillText(t, W - w - 26, 20); }
      return cv.toDataURL('image/jpeg', 0.9).split(',')[1];
    };
    window.cap = { reset, step, key, metrics, grab, setAnchor, pickToe, clearToe: () => { TOE = null; } };
    reset('shipped', 'SHEATH'); for (let i = 0; i < 60; i++) step();
  }, { W, H });
  const ev = (s) => page.evaluate(s), PRESS = 30, HOLD = 150, AFTER = 45, out = { gpu: gpu.devices[0].deviceString, runs: {} };
  const LBL = { shipped: 'SHIPPED', iai: 'DRAFT 1 · Catapult, Iai-ready arms', braced: 'DRAFT 2 · Catapult, Braced arms', counter: 'DRAFT 3 · Catapult, Counterweight arms' };
  for (const vr of VARS) for (const scene of SCENES) for (const grip of GRIPS) {
    const id = `${vr}_${scene}_${grip === 'SHEATH' ? 'sheathed' : 'drawn'}`, F = [], cams = FRAMES && (grip === 'SHEATH' || FRAMES === 'all') ? CAMS : [];
    for (const c of cams) { const d = path.join(dir, 'frames', `${id}_${c}`); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
    await ev(`cap.reset('${vr}', '${grip}'); cap.clearToe(); for (let i = 0; i < 40; i++) cap.step(); cap.setAnchor();`);
    const k = scene === 'jump' ? 'jump' : 'dash'; let planted = false, pc = 0;
    for (let f = 0; f < PRESS + HOLD + AFTER; f++) {
      if (f === PRESS) await ev(`cap.key('${k}', true)`);
      if (f === PRESS + HOLD) await ev(`cap.key('${k}', false)` + (scene === 'stand' ? "; cap.key('fwd', true)" : ''));
      await ev('cap.step()');
      if (!planted && f > PRESS && (await ev('(Player.jumpCharging() && Player.jumpCharge > 0.25) || (VeeMove.st(Player).loadL?.c > 0.25)')) && ++pc >= 3) { await ev('cap.pickToe()' + (scene === 'stand' ? '; cap.setAnchor()' : '')); planted = f; }
      const m = await ev('cap.metrics()'); m.f = f; m.phase = f < PRESS ? 'pre' : f < PRESS + HOLD ? 'hold' : 'after'; F.push(m);
      for (const c of cams) { const ch = `charge ${(m.c || 0).toFixed(2)}${m.tier ? ` · Weight tier ${m.tier}` : ''}`;
        const b64 = await page.evaluate((a) => cap.grab(...a), [c, [[`${LBL[vr]} · ${scene === 'jump' ? 'charged jump' : 'sprint charge (standing)'} · ${grip === 'SHEATH' ? 'sheathed' : 'drawn'} · ${{ side: 'side', tq: '3/4 front', chase: 'chase cam' }[c]}`, vr === 'shipped' ? '#ffffff' : '#ffd060'], [`f ${String(f).padStart(3, '0')}  ${(f / 60).toFixed(2)} s  ${m.phase === 'hold' ? ch : m.phase === 'after' ? 'released' : ''}`, '#ffe680']], vr !== 'shipped']);
        fs.writeFileSync(path.join(dir, 'frames', `${id}_${c}`, String(f).padStart(4, '0') + '.jpg'), Buffer.from(b64, 'base64')); }
    }
    await ev(`cap.key('fwd', false)`); out.runs[id] = { planted, F }; console.log(id, 'planted', planted);
    for (const c of cams) { const src = path.join(dir, 'frames', `${id}_${c}`, '%04d.jpg'), b = path.join(dir, 'clips', `${id}_${c}`); fs.mkdirSync(path.dirname(b), { recursive: true });
      encs.push(ff(['-framerate', '60', '-i', src, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', b + '_1x.mp4']).then(() => ff(['-i', b + '_1x.mp4', '-vf', 'setpts=4*PTS', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', b + '_0.25x.mp4']))); }
  }
  out.errs = errs; fs.writeFileSync(path.join(dir, 'runs.json'), JSON.stringify(out)); console.log('gpu', out.gpu, 'errors', errs.length, errs.slice(0, 5));
} finally { await Promise.all(encs); await run.close(); }
report(dir);

function report(dir) {
  const D = JSON.parse(fs.readFileSync(path.join(dir, 'runs.json'), 'utf8')), hd = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  for (const [id, R] of Object.entries(D.runs)) {
    const F = R.F, REL = F.findIndex((x) => x.phase === 'after'), p0 = R.planted || 40, Hd = F.filter((x) => x.phase === 'hold' && x.f >= p0 + 6), fail = [];
    // the hands on their targets through the hold (once in: 10 frames after the press), the worst and the 95th percentile, mm
    const tg = {}; for (const k of ['R', 'L']) { const L = Hd.filter((x) => x.tgt[k]).map((x) => x.tgt[k].d).sort((a, b) => a - b); if (L.length) tg[k] = [Hd.find((x) => x.tgt[k]).tgt[k].kind, L[L.length - 1], L[Math.floor(L.length * 0.95)]]; }
    for (const k in tg) if (tg[k][1] > 15) fail.push(`hand ${k} off its ${tg[k][0]} ${tg[k][1]} mm`);
    // inside the body or the saya (the hand that holds the saya is on it by design: its own clearance there not counted)
    const cl = {}; for (const j of ['haR', 'haL', 'elR', 'elL']) { let mb = 9e9, wb = '', ms = 9e9; for (const x of Hd) { const c = x.clr[j]; if (c[0] < mb) { mb = c[0]; wb = c[1]; } if (c[2] < ms) ms = c[2]; } cl[j] = [mb, wb, ms]; }
    for (const j in cl) { const onThigh = j.startsWith('ha') && Hd.some((x) => x.tgt[j[2]]?.kind === 'thigh') && cl[j][1] === 'thighR'; if (cl[j][0] < -10 && !onThigh) fail.push(`${j} in ${cl[j][1]} ${cl[j][0]} mm`); if (cl[j][2] < -5 && j !== 'haL') fail.push(`${j} in the saya ${cl[j][2]} mm`); }
    const slip = {}; for (const s of ['R', 'L']) { const L = Hd.filter((x) => x.toe[s] && (!id.includes('_stand_') || x.f >= p0 + 14)); if (L.length) slip[s] = +(Math.max(...L.map((x) => hd(x.toe[s], L[0].toe[s]))) * 1000).toFixed(1); }
    for (const s in slip) if (slip[s] > 3) fail.push(`toe ${s} slip ${slip[s]} mm`);
    const up = Math.min(...Hd.map((x) => x.headUp)), fy = Math.max(...Hd.map((x) => Math.abs(x.faceYaw))); if (up < 0.85) fail.push('head up ' + up); if (fy > 8) fail.push('face off her line ' + fy);
    // the launch's first frame: hands and elbows against the neck, the rest against the root (cm)
    const pop = {}; if (REL > 0 && F[REL]) { const a = F[REL - 1], b = F[REL];
      for (const j of ['haR', 'haL', 'elR', 'elL', 'tip']) pop[j] = +(dist(sub(b.J[j], b.J.neck), sub(a.J[j], a.J.neck)) * 100).toFixed(1);
      for (const j of ['head', 'neck', 'hip']) pop[j] = +(dist(sub(b.J[j], b.root), sub(a.J[j], a.root)) * 100).toFixed(1); }
    const popA = ['haR', 'haL', 'elR', 'elL'].filter((j) => pop[j] > 3); if (popA.length) fail.push('launch pop ' + popA.map((j) => j + ' ' + pop[j]).join(' '));
    console.log(`${id.padEnd(24)} ${fail.length ? 'FAIL ' + fail.join(', ') : 'pass'}`);
    console.log(`   targets ${JSON.stringify(tg)}  clear (body mm, part, saya mm) ${JSON.stringify(cl)}`);
    console.log(`   toe slip ${JSON.stringify(slip)} head up ${up} face ${fy}°  launch f1 (cm) ${JSON.stringify(pop)}`);
  }
}
