// Vee's whole move set on the RTX 4090 (Part A: the pose takes on the runway, 3 cams, FX off; Part B: slides, wall runs, climbs, vaults,
// grapples), logged per frame with the body's numbers, every Sound.* call, FX / Cam call and VeeMove cue. The baseline for a change to Vee.
//   node dev/tools/vee-audit-capture.mjs <take,take,...|pose|move|all> [--out dir] [--mine js/a.js,...]
// Output: <out>/log (default scratch/vee-audit/<HEAD>), frames (FRAMES=1) to <out>/frames. Dirty js files are served from HEAD (other
// sessions' half-edits never in a take); --mine serves those from the working tree (a change under test, e.g. a file split: untracked
// new files are always served from the folder). env: FORCE=1 redoes logged takes, MINEDIR=<dir> serves js under <dir> instead (and
// <dir>/index.html as the page: a split's new load list tried without touching the shared folder's index.html).
// Compare two runs with dev/tools/vee-cmp.mjs and vee-cuecmp.mjs. (From scratch/vee_moves/audit/cap.mjs.)
import { open, ROOT, SOFTWARE } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
if (SOFTWARE) throw Error('A hardware adapter is required');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i < 0 ? d : argv[i + 1]; }, pos = argv.filter((a, i) => !a.startsWith('--') && !(i && argv[i - 1].startsWith('--')));
const HEAD0 = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).toString().trim();
const W = 1280, H = 720, OUT = path.resolve(ROOT, opt('--out', path.join('scratch', 'vee-audit', HEAD0))), LOG = path.join(OUT, 'log'), TMP = path.join(OUT, 'frames');
const MINE = opt('--mine') ? opt('--mine').split(',') : [];
fs.mkdirSync(LOG, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
const FRAMES = process.env.FRAMES === '1';
const HEAD = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).toString().trim();

// st: station index (0-based, startPlayground), pre: unrecorded frames, N recorded, plan(f) from the first pre frame, pose: 3 cams + no FX
const TAKES = String.raw`({
  // ── Part A (station 2, the runway) ──
  jump_charged:  { pose: 1, st: 1, N: 230, plan: (f) => ({ jump: f >= 30 && f < 150 }) },
  sprint_charge: { pose: 1, st: 1, pre: 60, N: 200, plan: (f) => ({ fwd: f < 250, dash: f === 10 || f === 11 || (f >= 100 && f < 175) }) },
  dash_stand:    { pose: 1, st: 1, N: 70, plan: (f) => ({ dash: f === 20 || f === 21 }) },
  dash_jog:      { pose: 1, st: 1, pre: 60, N: 70, plan: (f) => ({ fwd: true, dash: f === 80 || f === 81 }) },
  dash_side:     { pose: 1, st: 1, N: 70, plan: (f) => ({ right: f >= 16 && f < 32, dash: f === 20 || f === 21 }) },
  airdash_fwd:   { pose: 1, st: 1, N: 100, plan: (f) => ({ fwd: f >= 20, jump: f === 30 || f === 31, dash: f === 48 || f === 49 }) },
  airdash_side:  { pose: 1, st: 1, N: 100, plan: (f) => ({ jump: f === 30 || f === 31, right: f >= 44 && f < 60, dash: f === 48 || f === 49 }) },
  jump_plain:    { pose: 1, st: 1, N: 110, plan: (f) => ({ jump: f === 30 || f === 31 }) },
  double_jump:   { pose: 1, st: 1, N: 140, plan: (f) => ({ jump: f === 30 || f === 31 || f === 54 || f === 55 }) },
  land_light:    { pose: 1, st: 1, N: 70, setup: (P) => { P.y += 1.2; P.onGround = false; P.vy = 0; }, plan: () => ({}) },
  land_heavy:    { pose: 1, st: 1, N: 130, setup: (P) => { P.y += 9; P.onGround = false; P.vy = 0; }, plan: () => ({}) },
  sprint_stop:   { pose: 1, st: 1, pre: 150, N: 100, plan: (f) => ({ fwd: f < 170, dash: f === 10 || f === 11 }) },
  sprint_180:    { pose: 1, st: 1, pre: 150, N: 110, plan: (f) => ({ fwd: f < 170, back: f >= 170 && f < 200, dash: f === 10 || f === 11 }) },
  idle:          { pose: 1, st: 1, N: 40, plan: () => ({}) },
  walk:          { pose: 1, st: 1, pre: 60, N: 60, plan: () => ({ fwd: true, walk: true }) },
  jog:           { pose: 1, st: 1, pre: 60, N: 60, plan: () => ({ fwd: true }) },
  sprint:        { pose: 1, st: 1, pre: 120, N: 60, plan: (f) => ({ fwd: true, dash: f === 10 || f === 11 }) },
  ultra:         { pose: 1, st: 1, pre: 330, N: 60, plan: (f) => ({ fwd: true, dash: f === 10 || f === 11 || (f >= 60 && f < 140) }) },
  // ── Part B ──
  slide_run:     { st: 1, pre: 60, N: 170, plan: (f) => ({ fwd: f < 90, slide: f === 90 || f === 91 }) },
  slide_sprint:  { st: 1, pre: 120, N: 170, plan: (f) => ({ fwd: true, dash: f === 10 || f === 11, slide: f === 150 || f === 151 }) },
  slide_jump:    { st: 1, pre: 120, N: 150, plan: (f) => ({ fwd: true, dash: f === 10 || f === 11, slide: f === 150 || f === 151, jump: f === 176 || f === 177 }) },
  slide_hill:    { st: 2, pre: 20, N: 300, setup: (P) => { P.x = -44; P.z = -96; }, plan: (f) => ({ fwd: f < 100, slide: f === 80 || f === 81 }) },
  wallrun_left:  { st: 3, N: 180, sideAt: (P) => [36.6, 0, 33.2], setup: (P) => { P.x = 32.6; P.z = -24; }, plan: (f) => ({ fwd: true, left: f >= 34, jump: f === 30 || f === 31 }) },
  wallrun_right: { st: 3, N: 180, sideAt: (P) => [31.9, 0, 35.3], setup: (P) => { P.x = 35.9; P.z = -24; }, plan: (f) => ({ fwd: true, right: f >= 34, jump: f === 30 || f === 31 }) },
  wallrun_kick:  { st: 3, N: 220, sideAt: (P) => [36.6, 0, 33.2, 31.9, 0, 35.3], setup: (P) => { P.x = 32.6; P.z = -24; }, plan: (f) => ({ fwd: true, left: f >= 34 && f < 70, right: f >= 72, jump: f === 30 || f === 31 || f === 70 || f === 71 }) },
  climb_st5_4m:  { st: 4, N: 120, setup: (P) => { P.x = -10; P.z = -37.2; }, plan: (f) => ({ fwd: true, jump: f === 20 || f === 21 || f >= 38 }) },
  climb_st5_9m:  { st: 4, N: 120, setup: (P) => { P.x = 10; P.z = -37.2; }, plan: (f) => ({ fwd: true, jump: f === 20 || f === 21 || f >= 38 }) },
  climb_mantle:  { st: 4, N: 200, setup: (P) => { P.x = -10; P.z = -42.6; P.yaw = 0; Cam.yaw = Math.PI; }, plan: (f) => ({ fwd: true, jump: f === 20 || f === 21 || f >= 38 }) },
  climb_mantle6: { st: 4, N: 200, setup: (P) => { P.x = 0; P.z = -42.6; P.yaw = 0; Cam.yaw = Math.PI; }, plan: (f) => ({ fwd: true, jump: f === 20 || f === 21 || f >= 38 }) },
  climb_9m:      { st: 3, N: 220, setup: (P) => { P.x = 33.4; P.z = -45; P.yaw = -Math.PI / 2; Cam.yaw = Math.PI / 2; }, plan: (f) => ({ fwd: true, jump: f === 20 || f === 21 || f >= 38 }) },
  climb_fall:    { st: 6, N: 290, setup: (P) => { P.x = 56.6; P.z = -50; P.yaw = Math.PI / 2; Cam.yaw = -Math.PI / 2; }, plan: (f) => ({ fwd: true, jump: f === 20 || f === 21 || f >= 38 }) },
  vault_sprint:  { st: 5, pre: 0, N: 260, setup: (P) => { P.z = 4; }, plan: (f) => ({ fwd: true, dash: f === 10 || f === 11 }) },
  mantle_2m:     { st: 5, N: 160, setup: (P) => { P.z = 41.2; }, plan: (f) => ({ fwd: true, jump: f === 20 || f === 21 }) },
  grapple_pull:  { st: 6, N: 200, setup: (P) => { const a = Math.atan2(60 - P.x, -50 - P.z); P.yaw = a; Cam.yaw = a + Math.PI; }, plan: (f) => ({ pitch: f >= 10 && f < 60 ? -0.15 : null, grapple: f >= 20 && f < 40 }) },
  grapple_ledge: { st: 6, N: 240, setup: (P) => { const a = Math.atan2(60 - P.x, -50 - P.z); P.yaw = a; Cam.yaw = a + Math.PI; }, plan: (f) => ({ pitch: f >= 10 && f < 60 ? -0.6 : null, grapple: f >= 20 && f < 40 }) },
})`;

const run = await open({ path: '/#playground/1', w: W, h: H, gpu: true, wait: false, seed: 77 });
const { page, errs } = run;
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 400)); });
page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
try {
  { const dirty = execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd: ROOT }).toString().split('\n').filter((f) => /^js\/.*\.js$/.test(f));
    const body = new Map(); for (const f of dirty) if (!MINE.includes(f)) body.set(f, execFileSync('git', ['show', `HEAD:${f}`], { cwd: ROOT, maxBuffer: 3e7 }));
    // MINEDIR=<dir>: any js file under <dir>/js/... served from there (the fix under test), never the shared working tree
    if (process.env.MINEDIR) { const md = path.resolve(ROOT, process.env.MINEDIR); const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, e.name); if (e.isDirectory()) walk(q); else if (q.endsWith('.js')) body.set(path.relative(md, q).split(path.sep).join('/'), fs.readFileSync(q)); } }; walk(md);
      if (fs.existsSync(path.join(md, 'index.html'))) body.set('', fs.readFileSync(path.join(md, 'index.html'))); } // (and <dir>/index.html as the page: a file split's load list, never written in the shared folder)
    await page.route((u) => body.has(new URL(u).pathname.slice(1)), (r) => { const k = new URL(r.request().url()).pathname.slice(1); return r.fulfill({ body: body.get(k), contentType: k === '' ? 'text/html' : 'text/javascript', headers: k === '' ? { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' } : undefined }); });
    console.log('HEAD', HEAD, 'pinned to HEAD:', [...body.keys()].join(' ') || '-'); await page.reload(); }
  const cdp = await run.browser.newBrowserCDPSession(); const { gpu } = await cdp.send('SystemInfo.getInfo');
  if (!/RTX 4090/i.test(gpu.devices[0].deviceString)) throw Error('Active 4090 required: ' + gpu.devices[0].deviceString);
  await page.waitForFunction(() => window.WGPU?.ready && typeof Menu !== 'undefined' && Menu.ready && Game.state === 'play', null, { timeout: 120000 });
  const names = await page.evaluate(({ W, H, TAKES, FRAMES, FRAMES_PC }) => {
    Game.frame = () => {}; Game.seed = 77; globalThis.__PC = !!FRAMES_PC; Time.real = 12; Time.game = 12;
    Game.startPlayground(1); Player.setHero('vee', true); Loading.hide();
    for (const id of ['loadveil', 'title3', 'hud']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    FX.ember = () => ({}); { let ws = 99; const wr = () => { ws = (Math.imul(ws, 1664525) + 1013904223) >>> 0; return ws / 4294967296; }; const oW = World.update; World.update = function (...a) { const r = Math.random; Math.random = wr; try { return oW.apply(this, a); } finally { Math.random = r; } }; }
    const T = (0, eval)(TAKES);
    const KEYS = ['fwd', 'back', 'left', 'right', 'jump', 'dash', 'slide', 'attack', 'walk', 'reload', 'parry', 'grapple'];
    const key = (a, d) => { const c = Input.binds.kb[a]; if (d) { Input.keys.add(c); Input.down(a); } else { Input.keys.delete(c); Input.up(a); } };
    const POOL = Array.from({ length: 36 }, () => new THREE.RenderTarget(W, H)); let pi = 0; const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), cam = R.camera, V = THREE.Vector3;
    const S = { take: null, f: 0, held: {}, side: null, camY: 0 };
    // effects off for the pose takes (the e2 harness's FXOFF, plus the whole FX group hidden at the draw)
    const FXSAVE = {}; const fxOff = (on) => {
      const L = ['discharge', 'toonDust', 'chips', 'spark', 'dust', 'slashLine', 'shard', 'burst', 'darkHold', 'zoomBlur', 'keyLight', 'impactFrame', 'ripple', 'disc', 'ring', 'chroma', 'flash', 'force', 'groundRing', 'impactLines', 'ghost', 'star', 'shockwave', 'text'];
      if (on) { for (const k of L) if (typeof FX[k] === 'function') { FXSAVE[k] = FXSAVE[k] || FX[k]; FX[k] = () => ({}); } FXSAVE.imp = FXSAVE.imp || Impact.hit; Impact.hit = () => {}; for (const k of ['seamTick', 'seamFlash', 'seamJolt', 'cue']) { FXSAVE['v' + k] = FXSAVE['v' + k] || VeeMove[k]; VeeMove[k] = () => {}; } }
      else { for (const k of L) if (FXSAVE[k]) FX[k] = FXSAVE[k]; if (FXSAVE.imp) Impact.hit = FXSAVE.imp; for (const k of ['seamTick', 'seamFlash', 'seamJolt', 'cue']) if (FXSAVE['v' + k]) VeeMove[k] = FXSAVE['v' + k]; } };
    // every effect call (top level), camera call and sound call, per frame (the d0 timeline's inputs)
    S.fxl = null; { let depth = 0; const site = () => { const L = (new Error().stack || '').split(String.fromCharCode(10)).slice(3); for (const l of L) { const m = l.match(/\/js\/([\w\/-]+\.js):(\d+)/); if (m && !/^(fx|webgpu\/fx)\.js$/.test(m[1])) return m[1] + ':' + m[2]; } return '?'; };
      const col = (a) => { const out = []; const walk = (x, d) => { if (d > 2 || x == null) return; if (typeof x === 'string' && /^#[0-9a-f]{3,8}$/i.test(x)) out.push(x); else if (Array.isArray(x)) x.forEach((y) => walk(y, d + 1)); else if (typeof x === 'object' && !x.isVector3 && !x.isObject3D) for (const k in x) walk(x[k], d + 1); }; a.forEach((x) => walk(x, 0)); return [...new Set(out)]; };
      const hook = (obj, nm) => { for (const k of Object.keys(obj)) { const fn = obj[k]; if (typeof fn !== 'function' || /^(update|sync|init|reset|realTick|draw|weldStep|flashOK|p|matter|matterOfColour|warm|warmOff|clear|text|ember)$/.test(k)) continue;
        obj[k] = function (...a) { if (!depth && S.fxl) { const o = a.find((x) => x && typeof x === 'object' && !Array.isArray(x) && !x.isVector3 && !x.isObject3D); const lf = o && (o.life ?? o.ttl ?? o.dur); S.fxl.push([nm + '.' + k, site(), col(a), [], lf == null ? null : (Array.isArray(lf) ? lf.map((v) => +(+v).toFixed(2)) : +(+lf).toFixed(2)), o && o.delay != null ? +(+o.delay).toFixed(3) : null]); } depth++; try { return (obj === FX && FXSAVE[k] && S.take?.pose ? () => ({}) : fn).apply(this, a); } finally { depth--; } }; } };
      hook(FX, 'FX'); for (const k of ['addTrauma', 'joltAt', 'snapKick', 'punchZoom', 'kickDir', 'tilt']) if (typeof Cam[k] === 'function') { const fn = Cam[k]; Cam[k] = function (...a) { if (S.fxl) S.fxl.push(['Cam.' + k, site(), [], a.filter((x) => typeof x === 'number').slice(0, 4).map((x) => +x.toFixed(3))]); return fn.apply(this, a); }; }
      { const fz = Time.freeze; Time.freeze = function (...a) { if (S.fxl) S.fxl.push(['Time.freeze', site(), [], a.filter((x) => typeof x === 'number').map((x) => +x.toFixed(3))]); return fz.apply(this, a); }; }
      if (typeof Decals !== 'undefined') hook(Decals, 'Decals'); if (typeof Impact !== 'undefined') hook(Impact, 'Impact'); }
    { let depth = 0; for (const k of Object.keys(Sound)) if (typeof Sound[k] === 'function' && !/^(ctx|deep|init|prepare|unlock|resume|now|bake|setPulse|tickAmbience|setAmbience)/.test(k)) { const fn = Sound[k];
      Sound[k] = function (...a) { if (S.sndF && !depth) S.sndF.push([k, JSON.parse(JSON.stringify(a.map((x) => (typeof x === 'number' ? +x.toFixed(4) : x)), (kk, v) => (typeof v === 'object' && v && v.isVector3 ? undefined : v)) || [])]); depth++; try { return fn.apply(this, a); } finally { depth--; } }; } }
    let SFX = null; import('/js/webgpu/speedfx.js').then((m) => { SFX = m.SpeedFX; }).catch(() => {});
    const step = () => { Game.tick(1 / 60); Player.render(); HeroFigure.finishAll(); };
    const reset = (name) => {
      const t = T[name]; let seed = 8463; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      fxOff(!!t.pose);
      for (const k of KEYS) key(k, false);
      Game.startPlayground(t.st); Input.keys.clear(); Input.clear(); Combat.debt = 30; FX.reset && FX.reset(); Player.seam = null;
      Player.walkToggle = false; Player.dashCD = 0; Player.vx = Player.vz = 0; Player.onGround = true; Player.vGrip = VG.SHEATH; Player.vm = null; Player.grappleCharge = 3;
      if (t.setup) { t.setup(Player); Player.scarf.reset(Player.x, Player.y + 1.5, Player.z); Player.hair.reset(Player.x, Player.y + 1.7, Player.z); Player.tails[0].reset(Player.x, Player.y + 0.9, Player.z); Player.tails[1].reset(Player.x, Player.y + 0.9, Player.z); Cam.look.set(Player.x, Player.y + 1.3, Player.z); }
      const air = t.setup && !Player.onGround, y0 = Player.y, vy0 = Player.vy;
      if (air) { Player.y = 0; Player.onGround = true; }
      for (let i = 0; i < 40; i++) step();
      if (air) { Player.y = y0; Player.onGround = false; Player.vy = vy0; }
      S.take = t; S.f = 0; S.held = {}; S.name = name;
      for (let i = 0; i < (t.pre || 0); i++) tick();
      const h = Player.yaw; let px = Math.cos(h), pz = -Math.sin(h);
      const fx = Math.sin(h), fz = Math.cos(h), hits = (sg) => { let n = 0; for (let a = -6; a <= 25; a += 1) for (let d = 0.8; d <= 4.6; d += 0.6) for (const y of [0.15, 0.6, 1.2]) if (World.solidAt(Player.x + fx * a + sg * px * d, Player.y + y, Player.z + fz * a + sg * pz * d)) n++; return n; };
      if (hits(-1) < hits(1)) { px = -px; pz = -pz; }
      S.side = [px, pz]; S.camY = Player.y + 0.9; S.dir0 = [fx, fz];
      return t.N;
    };
    const tick = () => { const w = S.take.plan(S.f) || {}; if (w.pitch != null) Cam.pitch = w.pitch; for (const k of KEYS) if (!!w[k] !== !!S.held[k]) { key(k, !!w[k]); S.held[k] = !!w[k]; } step(); S.f++; };
    const label = (txt) => { ctx.font = '600 22px Consolas, monospace'; ctx.textBaseline = 'top'; const w = ctx.measureText(txt).width + 14; ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(10, H - 40, w, 30); ctx.fillStyle = '#ffe680'; ctx.fillText(txt, 17, H - 36); };
    const pv = new V();
    const proj = () => { const J = Player.J, pts = [J.head, J.hip, J.ftR, J.ftL, J.haR, J.haL, J.knR, J.knL]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const q of pts) { pv.set(q.x, q.y, q.z).project(cam); const sx = (pv.x + 1) / 2 * W, sy = (1 - pv.y) / 2 * H; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
      pv.set(J.head.x, J.head.y + 0.15, J.head.z).project(cam); y0 = Math.min(y0, (1 - pv.y) / 2 * H); return [x0, y0, x1, y1].map((v) => Math.round(v)); };
    const grab = (which, txt) => { const rt = POOL[pi++ % POOL.length];
      const s = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, asp: cam.aspect };
      if (which === 'side' && S.take.sideAt) { const a = S.take.sideAt(Player), k = a.length > 3 && Player.x > 34.25 ? 3 : 0, cy = S.camY;
        cam.position.set(a[k], cy + 0.3, Player.z); cam.fov = 50; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.lookAt(a[k + 2], cy, Player.z); cam.updateMatrixWorld(true); }
      else if (which !== 'chase') { const D = 4.6, cy = S.camY, tx = Player.x, tz = Player.z; let dx = S.side[0], dz = S.side[1];
        if (which === 'front') { dx = (S.dir0[0] + S.side[0]) * Math.SQRT1_2; dz = (S.dir0[1] + S.side[1]) * Math.SQRT1_2; }
        cam.position.set(tx + dx * D, cy + 0.05, tz + dz * D); cam.fov = 36; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.lookAt(tx, cy, tz); cam.updateMatrixWorld(true);
      } else { cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
      const bb = proj();
      const fxv = R.fxGroup.visible; if (S.take.pose) { R.fxGroup.visible = false; FX.chroma = 0; }
      FX.sync(); R.renderer.setRenderTarget(rt); R.render(); R.renderer.setRenderTarget(null); R.fxGroup.visible = fxv;
      cam.position.copy(s.p); cam.quaternion.copy(s.q); cam.fov = s.fov; cam.aspect = s.asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      return R.renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H).then((px) => { im.data.set(px.subarray(0, im.data.length)); ctx.putImageData(im, 0, 0); label(txt); return [cv.toDataURL('image/jpeg', 0.88).split(',')[1], bb]; });
    };
    const KIND = { mSuit: 'suit', mCloth: 'trousers', mBoot: 'boot', mSole: 'boot', mHeelV: 'boot', mHeelEdgeV: 'boot', mHead: 'head', mHair: 'hair' }, v = new V(), hUp = new V(), hF = new V(), mA = new V(), mB = new V(), box = new THREE.Box3(), bc = new V();
    const meshes = () => { const f = Player.fig, mats = new Map(); for (const k in KIND) if (f[k]) mats.set(f[k], KIND[k]); const L = [];
      f.group.updateMatrixWorld(true); f.group.traverse((o) => { if (!o.isMesh) return; for (let p = o; p; p = p.parent) if (!p.visible) return; L.push([o, mats.get(o.material) || 'other']); }); return L; };
    const r3 = (x) => +x.toFixed(3), v3 = (q) => [r3(q.x), r3(q.y), r3(q.z)];
    const process_pc = (P) => (globalThis.__PC ? Object.fromEntries(CHANNELS.map((c) => [c, +(+(P.anim.pose[c] ?? 0)).toFixed(4)])).concat ?? Object.fromEntries(CHANNELS.map((c) => [c, +(+(P.anim.pose[c] ?? 0)).toFixed(4)])) : undefined);
    const stat = () => {
      const P = Player, J = P.J, f = P.fig, gy = World.groundAt(P.x, P.z, P.y + 0.3);
      f.group.updateMatrixWorld(true); hUp.set(0, 1, 0).transformDirection(f.headM.matrixWorld); hF.set(0, 0, 1).transformDirection(f.headM.matrixWorld);
      const low = {}; let lowAny = 9, lowWhat = '';
      const tag = (o) => { const wp = f.weaponParts && f.weaponParts[0] && f.weaponParts[0].g; for (let q = o, i = 0; q && q !== f.group; q = q.parent, i++) { if (q === f.vHip) return 'hipSaya/child' + f.vHip.children.indexOf(i ? q.children.find((c) => { let z = o; while (z && z.parent !== q) z = z.parent; return z === c; }) : o); if (q === wp) return 'handSword'; }
        for (const r of f.ropes || []) if (r.ra && r.ra.mesh === o) return 'rope:' + (r.hair ? 'hair' : r.sp?.name || 'cloth'); for (const k in f) if (f[k] === o) return 'fig.' + k; return (o.material?.type || '') + '#' + (o.geometry?.attributes?.position?.count || 0); };
      for (const [o, kind] of meshes()) { const A = o.geometry.attributes.position; if (!A || A.count > 60000) continue; const st = Math.max(1, Math.floor(A.count / 4000));
        for (let i = 0; i < A.count; i += st) { v.fromBufferAttribute(A, i).applyMatrix4(o.matrixWorld); const h = v.y - World.groundAt(v.x, v.z, P.y + 0.3); if (h < (low[kind] ?? 9)) low[kind] = h; if (h < lowAny) { lowAny = h; lowWhat = kind + ':' + tag(o); } } }
      for (const k in low) low[k] = r3(low[k]);
      // the saya's mouth (VeeMove.hip) and the tsuka's centre (the visible one: at the hip sheathed, in the hand drawn)
      let saya = null, hilt = null; try { VeeMove.hip(P, P.anim.pose, mA, mB); saya = v3(mA); } catch (e) { /* */ }
      try { const wp = f.weaponParts && f.weaponParts[0], inHand = wp && wp.g.visible, src = inHand ? wp.g : f.vHip; const tk = src && (inHand ? src.children[4] : src.children[4]);
        if (tk) { box.setFromObject(tk); box.getCenter(bc); hilt = v3(bc); } } catch (e) { /* */ }
      const d = (a, b) => (a && b ? r3(Math.hypot(a[0] - b.x, a[1] - b.y, a[2] - b.z)) : null);
      const fg = (q) => r3(q.y - World.groundAt(q.x, q.z, P.y + 0.3));
      return { f: S.f - (S.take.pre || 0), state: P.state, proc: P.anim.proc?.name || null, onGround: P.onGround, speed: r3(Math.hypot(P.vx, P.vz)), vy: r3(P.vy), py: r3(P.y), ground: r3(gy),
        root: v3(P), yaw: r3(P.yaw), hip: v3(J.hip), head: v3(J.head), ftR: v3(J.ftR), ftL: v3(J.ftL), haR: v3(J.haR), haL: v3(J.haL),
        headUp: r3(hUp.y), headPitch: r3(Math.asin(Math.max(-1, Math.min(1, hF.y))) * 180 / Math.PI), low, lowAny: r3(lowAny), lowWhat,
        footR: fg(J.ftR), footL: fg(J.ftL), hipH: r3(J.hip.y - gy), bootDown: ['R', 'L'].map((k) => { const B = J['boot' + k]; return B && B.down !== undefined ? +!!B.down : null; }),
        saya, hilt, dLsaya: d(saya, J.haL), dRhilt: d(hilt, J.haR), dLhilt: d(hilt, J.haL), grip: P.vGrip, sheathed: !!P.sheathed,
        jc: r3(P.jumpCharge || 0), jt: P.jumpTier || 0, jcT: r3(P.jcT ?? -1), rc: r3(P.rushCharge || 0), rb: r3(P.rushBonus || 0), coilT: r3(P.coilT ?? -1), sprint: !!P.sprint, rush: !!P.rush, airJumps: P.airJumps, airDash: P.airDash,
        wall: P.wall ? P.wall.map(r3) : null, cl: (() => { try { const mv = P.worldMove(Input.stick()); return [r3(P.intoWall(mv)), !!P.climbUsed, P.wallBox ? r3(P.wallBox.y1) : null, mv.map(r3)]; } catch (e) { return String(e).slice(0, 60); } })(), hook: !!P.hook, aim: P.aiming ? (P.aim ? [P.aim.ok, r3(P.aim.dist || 0)] : 'none') : null,
        wt: P.vm?.wt ? P.vm.wt.kind + '/' + (P.vm.wt.ph || '') : null, drive: P.vm?.drive ? P.vm.drive.kind + '/' + P.vm.drive.ph : null, brake: P.vm?.brake ? P.vm.brake.kind + '/' + P.vm.brake.ph : null,
        sfx: SFX ? { cone: !!SFX.coneRoot?.visible, wake: !!SFX.wakeMesh?.visible, air: !!SFX.air?.visible, rib: !!SFX.ribbonMesh?.visible, sm: !!SFX.body?.smear?.visible, b: +(SFX.burstEnv || 0).toFixed(3) } : null,
        hs: +Time.hitstop.toFixed(3), pc: process_pc(P), vmx: [P.vm?.slOut ?? null, P.vm?.slW ?? null, P.anim.clip?.name ?? null, +(P.anim.procBlend ?? -1).toFixed(3), P.vm?.wrW ?? null, P.vm?.run?.from?.fLy ?? null, P.vm?.run?.age ?? null, P.anim.procFrom?.fLy ?? null, P.anim.solved?.pose?.fLy ?? null, P.vm?.solvedPose?.fLy ?? null, !!P.vm?.run?.active], cam: [...R.camera.position.toArray().map(r3), r3(R.camera.fov)] };
    };
    const frame = () => { S.sndF = []; S.fxl = []; const CL = typeof VeeMove !== 'undefined' && VeeMove.cueLog, c0 = CL ? CL.length : 0; tick(); const cues = CL ? CL.slice(c0).map((x) => x.join(':')) : [];
      const a = 1 - Math.exp(-4 / 60); S.camY += (Player.y + 0.9 - S.camY) * a; S.camY = Math.min(Math.max(S.camY, Player.y + 0.6), Player.y + 1.2);
      const s = stat(); s.cue = cues; s.snd = S.sndF; S.sndF = null; s.fxl = S.fxl; S.fxl = null; if (!FRAMES) return { s };
      const txt = `${S.name}  f${s.f}  ${s.state}${s.proc ? ' · ' + s.proc : ''} · ${s.speed.toFixed(1)} m/s`;
      const cams = S.take.pose ? ['chase', 'side', 'front'] : ['chase', 'side'];
      return { s, g: cams.map((c) => [c, grab(c, txt)]) }; };
    const batch = async (n) => { const L = []; for (let i = 0; i < n; i++) L.push(frame()); const out = []; for (const r of L) { const g = {}; if (r.g) for (const [c, p] of r.g) { const [img, bb] = await p; g[c] = img; r.s['bb_' + c] = bb; } out.push({ s: r.s, g }); } return out; };
    window.cap = { reset, batch };
    return Object.entries(T).map(([k, t]) => [k, !!t.pose]);
  }, { W, H, TAKES, FRAMES, FRAMES_PC: process.env.PC === "1" });
  const arg = pos[0] || 'all';
  const list = names.filter(([n, p]) => arg === 'all' || (arg === 'pose' && p) || (arg === 'move' && !p) || arg.split(',').includes(n)).map(([n]) => n);
  for (const move of list) {
    if (fs.existsSync(path.join(LOG, move + '.json')) && !process.env.FORCE) continue;
    const N = await page.evaluate((m) => cap.reset(m), move);
    const log = []; const dirs = {};
    for (let i = 0; i < N;) {
      const rs = await page.evaluate((k) => cap.batch(k), Math.min(8, N - i));
      for (const r of rs) { log.push(r.s); const n = String(i).padStart(4, '0') + '.jpg'; i++;
        for (const c in r.g) { const d = dirs[c] || (dirs[c] = path.join(TMP, `${move}_${c}`)); if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, n), Buffer.from(r.g[c], 'base64')); } }
    }
    fs.writeFileSync(path.join(LOG, move + '.json'), JSON.stringify({ move, head: HEAD, fps: 60, frames: log }));
    console.log(move, N, errs.length ? 'errs ' + errs.length : '');
  }
  console.log('gpu', gpu.devices[0].deviceString, 'errors', errs.length, errs.slice(0, 8));
  fs.writeFileSync(path.join(LOG, '..', 'run_' + arg.replace(/,/g, '+').slice(0, 40) + '.json'), JSON.stringify({ head: HEAD, gpu: gpu.devices[0].deviceString, errs }, null, 1));
} finally { await run.close(); }
