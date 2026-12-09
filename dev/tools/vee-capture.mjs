// Vee's takes on the RTX 4090, logged per frame (root, yaw, joints, boots, every FX / Cam / Sound.* call and VeeMove cue), frames optional.
//   node dev/tools/vee-capture.mjs <tag> <take,take,...|all> [--out dir] [--mine js/a.js,js/b.js]
// Output: <out>/{log,frames,clips} (default scratch/vee-capture/<tag>). Dirty js files are served from HEAD (other sessions' half-edits never
// in a take) except MINE, from the working tree: by default the Vee family in index.html's files plus the list below; --mine replaces it.
// env: BASE=<commit> serves MINE from that commit (not across a file split: capture and keep a baseline before it), MINEDIR=<dir> serves
// MINE from <dir>, FRAMES=1 renders chase + side frames (and encodes mp4s), FORCE=1 redoes logged takes, GL=1 on WebGL 2.
// Compare two runs with dev/tools/vee-cmp.mjs and vee-cuecmp.mjs; read one take's effects with vee-fxtl.mjs. (From scratch/vee_moves/fx/f2/tl.mjs.)
import { open, ROOT, SOFTWARE } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { spawn, execFileSync } from 'node:child_process';
if (SOFTWARE) throw Error('A hardware adapter is required');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i < 0 ? d : argv[i + 1]; }, pos = argv.filter((a, i) => !a.startsWith('--') && !(i && argv[i - 1].startsWith('--')));
const tag = pos[0] || 'now', ONLY = pos[1] && pos[1] !== 'all' ? pos[1].split(',') : null;
const BOOTFILES = JSON.parse(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/const files = (\[[^\]]*\])/)[1].replace(/'/g, '"')).map((f) => 'js/' + f + '.js');
const MINE = opt('--mine') ? opt('--mine').split(',') : [...new Set(['js/vee.js', 'js/veemove.js', 'js/moves.js', 'js/rig.js', 'js/player.js', 'js/movement.js', 'js/webgpu/speedfx.js', 'js/render.js', 'js/net.js', 'js/dress.js', 'js/yardplay.js', 'js/chapter5.js', 'js/impact.js', 'js/fx.js', 'js/webgpu/fx.js', 'js/webgpu/screen.js', 'js/kernels.js', 'js/webgpu/scars.js', ...BOOTFILES.filter((f) => /^js\/(vee|dress|fx-cues)/.test(f))])];
const W = +(process.env.W || 1280), H = +(process.env.H || 720), OUT = path.resolve(ROOT, opt('--out', path.join('scratch', 'vee-capture', tag))), FR = path.join(OUT, 'frames'), LOG = path.join(OUT, 'log'), VID = path.join(OUT, 'clips');
for (const d of [FR, LOG, VID]) fs.mkdirSync(d, { recursive: true });
const FRAMES = process.env.FRAMES === '1';

// station st, pre (unrecorded frames), N (recorded), plan(f) → keys (f from the first pre frame). Release/reversal frames chosen so the
// recorded part starts ~20 frames before the event.
const TAKES = String.raw`({
  walk:        { N: 120, plan: (f) => ({ fwd: f >= 10, walk: f >= 10 }) },
  run:         { N: 140, plan: (f) => ({ fwd: f >= 10 && f < 110 }) },
  sprint:      { N: 200, plan: (f) => ({ fwd: f >= 10 && f < 170, dash: f === 40 || f === 41 }) },
  dash_idle:   { N: 90, settle: 50, setup: (P) => { P.x += Math.sin(P.yaw) * 6; P.z += Math.cos(P.yaw) * 6; }, plan: (f) => ({ dash: f === 20 || f === 21 }) }, // (6 m on: clear of the '2' sign behind her, d2)
  dash_run:    { pre: 60, N: 90, plan: (f) => ({ fwd: true, dash: f === 80 || f === 81 }) },
  rush:        { pre: 60, N: 200, plan: (f) => ({ fwd: f < 230, dash: f === 70 || f === 71 || (f >= 100 && f < 170) }) },
  rush_long:   { pre: 60, N: 260, plan: (f) => ({ fwd: f < 300, dash: f === 70 || f === 71 || (f >= 100 && f < 230) }) },
  jump_stand:  { N: 100, plan: (f) => ({ jump: f === 30 || f === 31 }) },
  jump_sprint: { pre: 150, N: 110, plan: (f) => ({ fwd: true, dash: f === 10 || f === 11, jump: f === 180 || f === 181 }) },
  jump_charged:{ N: 200, plan: (f) => ({ jump: f >= 30 && f < 130 }) },
  jump_charged_land: { N: 280, plan: (f) => ({ jump: f >= 30 && f < 130 }) },
  jump_charged_short: { N: 150, plan: (f) => ({ jump: f >= 30 && f < 52 }) },
  jump_c25:    { N: 170, plan: (f) => ({ jump: f >= 30 && f < 51 }) }, // (the charge ramp, 2026-12-09: let go at ~25% / ~50% of the charge, at full before a tier, at Weight tier 3)
  jump_c50:    { N: 180, plan: (f) => ({ jump: f >= 30 && f < 60 }) },
  jump_c75:    { N: 190, plan: (f) => ({ jump: f >= 30 && f < 69 }) }, // (the release ramp, 2026-12-09: ~75%, and a charge just begun)
  jump_c05:    { N: 160, plan: (f) => ({ jump: f >= 30 && f < 44 }) },
  jump_c100:   { N: 210, plan: (f) => ({ jump: f >= 30 && f < 92 }) },
  jump_t3:     { N: 300, plan: (f) => ({ jump: f >= 30 && f < 156 }) },
  double_jump: { N: 150, plan: (f) => ({ jump: f === 30 || f === 31 || f === 54 || f === 55 }) },
  land_light:  { N: 70, setup: (P) => { P.y += 1.2; P.onGround = false; P.vy = 0; }, plan: () => ({}) },
  land_heavy:  { N: 110, setup: (P) => { P.y += 9; P.onGround = false; P.vy = 0; }, plan: () => ({}) },
  sprint_stop: { pre: 150, N: 100, plan: (f) => ({ fwd: f < 170, dash: f === 10 || f === 11 }) },
  dash_side:   { N: 90, plan: (f) => ({ right: f >= 16 && f < 32, dash: f === 20 || f === 21 }) },
  rest:        { N: 30, plan: () => ({}) },
  air_dash:    { N: 100, plan: (f) => ({ jump: f === 30 || f === 31, dash: f === 48 || f === 49 }) },
  chain:       { pre: 60, N: 330, plan: (f) => ({ fwd: f < 330, dash: f === 70 || f === 71 || (f >= 120 && f < 230) }) },
  sprint_180:  { pre: 150, N: 100, plan: (f) => ({ fwd: f < 170, back: f >= 170 && f < 200, dash: f === 10 || f === 11 }) },
  jog_stop:    { pre: 120, N: 90, plan: (f) => ({ fwd: f < 140 }) },
  rush_stop:   { pre: 60, N: 350, plan: (f) => ({ fwd: f < 330, dash: f === 70 || f === 71 || (f >= 120 && f < 230) }) },
})`;
// the cancels: each brake/pivot take with an input at three of its frames (k frames after the event)
const CANCEL = { attack: 'attack', dash: 'dash', parry: 'parry' };
const DRAWN = [] || ['walk_start', 'walk_stop', 'walk_pivot', 'walk_loop', 'walk_to_jog', 'jog_to_walk', 'cut90_run', 'cut135_run', 'cut90_sprint', 'cut135_sprint', 'start_backside', 'walk_turn90'];

const run = await open({ path: process.env.GL ? '/?gl=1#playground/1' : '/#playground/1', w: W, h: H, gpu: true, wait: false, seed: 77 });
const { page, errs } = run;
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 400)); });
page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
const encs = [];
const ff = (args) => new Promise((res) => { const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args]); p.on('close', res); });
const encode = async (move, cam) => {
  const src = path.join(FR, `${move}_${cam}`, '%04d.jpg'), base = path.join(VID, `${move}_${cam}`);
  const txt = `drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='${tag} ${move}  ${cam}  src f %{frame_num}':start_number=0:x=12:y=12:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.65:boxborderw=8`;
  await ff(['-framerate', '60', '-i', src, '-vf', txt, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', base + '_1x.mp4']);
  await ff(['-framerate', '60', '-i', src, '-vf', txt + ',setpts=4*PTS', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', base + '_0.25x.mp4']);
};
try {
  { // the tree under test: MINE from the working tree (or BASE), every other dirty js file (other sessions', the fenced ones) from HEAD
    const dirty = execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd: ROOT }).toString().split('\n').filter((f) => /^js\/.*\.js$/.test(f));
    const body = new Map();
    for (const f of dirty) if (!MINE.includes(f)) body.set(f, execFileSync('git', ['show', `HEAD:${f}`], { cwd: ROOT, maxBuffer: 3e7 }));
    if (process.env.BASE) for (const f of MINE) body.set(f, execFileSync('git', ['show', `${process.env.BASE}:${f}`], { cwd: ROOT, maxBuffer: 3e7 }));
    // MINEDIR=<dir>: MINE from HEAD, but any file under <dir> (e.g. <dir>/js/veemove.js) from there (another session's dirty hunks never in the take)
    if (process.env.MINEDIR) for (const f of MINE) { const q = path.resolve(ROOT, process.env.MINEDIR, f); body.set(f, fs.existsSync(q) ? fs.readFileSync(q) : execFileSync('git', ['show', `HEAD:${f}`], { cwd: ROOT, maxBuffer: 3e7 })); }
    await page.route((u) => body.has(new URL(u).pathname.slice(1)), (r) => r.fulfill({ body: body.get(new URL(r.request().url()).pathname.slice(1)), contentType: 'text/javascript' }));
    console.log('pinned:', [...body.keys()].join(' ') || '-', process.env.BASE ? '(MINE from ' + process.env.BASE + ')' : '');
    await page.reload();
  }
  const cdp = await run.browser.newBrowserCDPSession(); const { gpu } = await cdp.send('SystemInfo.getInfo');
  if (!/RTX 4090/i.test(gpu.devices[0].deviceString)) throw Error('Active 4090 required: ' + gpu.devices[0].deviceString);
  await page.waitForFunction(() => window.WGPU?.ready && typeof Menu !== 'undefined' && Menu.ready && Game.state === 'play', null, { timeout: 120000 });
  const names = await page.evaluate(({ W, H, TAKES, DRAWN, CANCEL, FRAMES, FXOFF, NOEMBER }) => {
    if (FXOFF) { for (const k of ['discharge', 'toonDust', 'chips', 'spark', 'dust', 'slashLine', 'shard', 'burst']) { const o = FX[k]; FX[k] = () => ({}); } Impact.hit = () => {}; VeeMove.seamTick = () => {}; VeeMove.seamFlash = () => {}; VeeMove.seamJolt = () => {};
      for (const k of ['darkHold', 'zoomBlur', 'keyLight', 'impactFrame', 'ripple', 'disc', 'ring', 'chroma', 'flash', 'force', 'groundRing', 'impactLines']) if (typeof FX[k] === 'function') FX[k] = () => ({});
      for (const k of ['sagIn', 'sagP']) Object.defineProperty(FX, k, { get: () => 0, set() {} });
      for (const k of ['vPull', 'vEyeGlow', 'vEyeTrail', 'vRimFlash']) Object.defineProperty(Player, k, { get: () => undefined, set() {}, configurable: true });
      VeeMove.cue = () => {}; }
    if (NOEMBER) FX.ember = () => ({}); // (the world's embers spawn on the real clock: they shift the shared random sequence run to run)
    if (NOEMBER) { let ws = 99; const wr = () => { ws = (Math.imul(ws, 1664525) + 1013904223) >>> 0; return ws / 4294967296; }; const oW = World.update; // (the world's own rolls on its own stream: its state at load differs run to run)
      World.update = function (...a) { const r = Math.random; Math.random = wr; try { return oW.apply(this, a); } finally { Math.random = r; } }; }
    Game.frame = () => {}; Game.seed = 77; Time.real = 12; Time.game = 12;
    Game.startPlayground(1); Player.setHero('vee', true); Loading.hide();
    for (const id of ['loadveil', 'title3', 'hud']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    try { R.renderer.backend.device.addEventListener('uncapturederror', (e) => console.error('webgpu ' + e.error.message)); } catch (e) { /* gl */ }
    const T = (0, eval)(TAKES);
    if (0) for (const k of Object.keys(T)) if (T[k].ev) for (const [c, key] of Object.entries(CANCEL)) for (const d of [2, 6, 12]) {
      const b = T[k]; T[`${k}~${c}${d}`] = { ...b, N: 70, cancel: true, plan: (f) => ({ ...b.plan(f), [key]: f === b.ev + d || f === b.ev + d + 1 }) };
    }
    for (const k of Object.keys(T)) if (T[k].ev && !T[k].cancel) { const b = T[k]; for (const d of []) T[`${k}~rel${d}`] = { ...b, N: 70, cancel: true, plan: (f) => (f >= b.ev + d ? {} : b.plan(f)) }; }
    for (const k of DRAWN) if (T[k]) T[k + '_drawn'] = { ...T[k], drawn: true };
    const KEYS = ['fwd', 'back', 'left', 'right', 'jump', 'dash', 'slide', 'attack', 'walk', 'reload', 'parry'];
    const key = (a, d) => { const c = Input.binds.kb[a]; if (d) { Input.keys.add(c); Input.down(a); } else { Input.keys.delete(c); Input.up(a); } };
    const POOL = Array.from({ length: 24 }, () => new THREE.RenderTarget(W, H)); let pi = 0; const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), cam = R.camera, V = THREE.Vector3;
    const S = { take: null, f: 0, held: {}, side: null, camY: 0, fx: { spark: 0, dust: 0 } };
    // the effects counted (sparks, dust puffs) without changing them
    const oS = FX.spark.bind(FX), oD = FX.dust.bind(FX);
    FX.spark = (...a) => { S.fx.spark++; return oS(...a); }; FX.dust = (...a) => { S.fx.dust += a[3] || 1; return oD(...a); };
    { const oF = VeeMove.footEase.bind(VeeMove); VeeMove.footEase = (P, p, dt) => { const b0 = p.fRz; oF(P, p, dt); if (P === Player) S.feD = [+b0.toFixed(3), +p.fRz.toFixed(3), +P.yaw.toFixed(3)]; }; }
    { const oW = Player.worldMove; Player.worldMove = function (st) { const r = oW.call(this, st); if (S.turnDir && this === Player && Math.hypot(r[0], r[1]) > 0.1) { const m = Math.hypot(r[0], r[1]); return [S.turnDir[0] * m, S.turnDir[1] * m]; } return r; }; }
    // every effect call (top level only): name, call site, colour, position
    S.fxl = []; { let depth = 0; const site = () => { const L = (new Error().stack || '').split(String.fromCharCode(10)).slice(3); for (const l of L) { const m = l.match(/\/js\/([\w\/-]+\.js):(\d+)/); if (m && !/^(fx|webgpu\/fx)\.js$/.test(m[1])) return m[1] + ':' + m[2]; } return '?'; };
      const col = (a) => { const out = []; const walk = (x, d) => { if (d > 2 || x == null) return; if (typeof x === 'string' && /^#[0-9a-f]{3,8}$/i.test(x)) out.push(x); else if (Array.isArray(x)) x.forEach((y) => walk(y, d + 1)); else if (typeof x === 'object' && !x.isVector3 && !x.isObject3D) for (const k in x) walk(x[k], d + 1); }; a.forEach((x) => walk(x, 0)); return [...new Set(out)]; };
      const hook = (obj, nm) => { for (const k of Object.keys(obj)) { const fn = obj[k]; if (typeof fn !== 'function' || /^(update|sync|init|reset|realTick|draw|weldStep|flashOK|p|matter|matterOfColour|warm|warmOff|clear|text)$/.test(k)) continue;
        obj[k] = function (...a) { if (!depth && S.fxl) { const nums = a.filter((x) => typeof x === 'number').slice(0, 3).map((x) => +x.toFixed(2)); { const o = a.find((x) => x && typeof x === 'object' && !Array.isArray(x) && !x.isVector3 && !x.isObject3D); const lf = o && (o.life ?? o.ttl ?? o.dur); S.fxl.push([nm + '.' + k, site(), col(a), nums, lf == null ? null : (Array.isArray(lf) ? lf.map((v) => +(+v).toFixed(2)) : +(+lf).toFixed(2)), o && o.delay != null ? +(+o.delay).toFixed(3) : null]); } } depth++; try { return fn.apply(this, a); } finally { depth--; } }; } };
      hook(FX, 'FX'); { const oC = {}; for (const k of ['addTrauma','joltAt','snapKick','punchZoom','kickDir','tilt']) if (typeof Cam[k] === 'function') { const fn = Cam[k]; Cam[k] = function (...a) { if (S.fxl) S.fxl.push(['Cam.' + k, site(), [], a.filter((x) => typeof x === 'number').slice(0, 4).map((x) => +x.toFixed(3))]); return fn.apply(this, a); }; } { const fz = Time.freeze; Time.freeze = function (...a) { if (S.fxl) S.fxl.push(['Time.freeze', site(), [], a.filter((x) => typeof x === 'number').map((x) => +x.toFixed(3))]); return fz.apply(this, a); }; } } if (typeof Decals !== 'undefined') hook(Decals, 'Decals'); if (typeof Impact !== 'undefined') hook(Impact, 'Impact'); }
    let SFX = null; import('/js/webgpu/speedfx.js').then((m) => { SFX = m.SpeedFX; }).catch(() => {});
    S.sfx = () => SFX ? { k: +SFX.smoothK.toFixed(3), ov: +SFX.smoothOv.toFixed(3), ch: +SFX.smoothCh.toFixed(3), b: +SFX.burstEnv.toFixed(3), cone: !!SFX.coneRoot?.visible, wake: !!SFX.wakeMesh?.visible, air: !!SFX.air?.visible, rb: +(Player.rushBonus || 0).toFixed(2), rc: +(Player.rushCharge || 0).toFixed(2), sm: !!SFX.body?.smear?.visible, ec: (SFX.body?.slots || []).filter((q) => q.mesh.visible).length, rib: !!SFX.ribbonMesh?.visible, oc: typeof VeeMove !== 'undefined' && VeeMove.overCharging ? !!VeeMove.overCharging(Player) : null } : null;
    const step = () => { Game.tick(1 / 60); Player.render(); HeroFigure.finishAll(); };
    // every top-level Sound call per recorded frame (replayed into real-time audio by audio.mjs; nothing changes what plays)
    { let depth = 0; for (const k of Object.keys(Sound)) if (typeof Sound[k] === 'function' && !/^(ctx|deep|init|prepare|unlock|resume|now|bake|setPulse|tickAmbience|setAmbience)/.test(k)) { const fn = Sound[k];
      Sound[k] = function (...a) { if (S.sndF && !depth) S.sndF.push([k, JSON.parse(JSON.stringify(a.map((x) => (typeof x === 'number' ? +x.toFixed(4) : x)), (kk, v) => (typeof v === 'object' && v && v.isVector3 ? undefined : v)) || [])]); depth++; try { return fn.apply(this, a); } finally { depth--; } }; } }
    const reset = (name) => {
      const t = T[name]; let seed = 8463; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      for (const k of KEYS) key(k, false);
      if (NOEMBER) { Player.seam = null; FX.reset && FX.reset(); }
      Game.startPlayground(1); if (typeof Lap !== 'undefined') { Lap.run = true; Lap.next = 1; Lap.t = 0; Lap.cool = 0; Lap.bt = 0; } Input.keys.clear(); Input.clear(); Combat.debt = 30;
      Player.walkToggle = false; Player.dashCD = 0; Player.vx = Player.vz = 0; Player.onGround = true; Player.vGrip = VG.SHEATH; Player.vm = null;
      for (let i = 0; i < 40; i++) step();
      if (t.drawn) { key('reload', true); step(); step(); key('reload', false); for (let i = 0; i < 70; i++) step(); }
      S.take = t; S.turnDir = null; S.f = 0; S.held = {}; S.name = name;
      for (let i = 0; i < (t.pre || 0); i++) tick();
      if (t.setup) { t.setup(Player); S.camY = Player.y + 0.9; for (let i = 0; i < (t.settle || 0); i++) step(); }
      const h = Player.yaw; let px = Math.cos(h), pz = -Math.sin(h);
      const fx = Math.sin(h), fz = Math.cos(h), hits = (sg) => { let n = 0; for (let a = -6; a <= 25; a += 1) for (let d = 0.8; d <= 4.6; d += 0.6) for (const y of [0.15, 0.6, 1.2]) if (World.solidAt(Player.x + fx * a + sg * px * d, Player.y + y, Player.z + fz * a + sg * pz * d)) n++; return n; };
      if (hits(-1) < hits(1)) { px = -px; pz = -pz; }
      S.side = [px, pz]; S.camY = Player.y + 0.9; S.dir0 = [Math.sin(Player.yaw), Math.cos(Player.yaw)];
      return t.N;
    };
    const tick = () => { const w = S.take.plan(S.f) || {}; if (w.turn != null) { if (S.turnDir == null) { const h = Math.hypot(Player.vx, Player.vz) > 0.3 ? Math.atan2(Player.vx, Player.vz) : Player.yaw, a = h - w.turn * Math.PI / 180; S.turnDir = [Math.sin(a), Math.cos(a)]; } } else S.turnDir = null; if (w.gear && !Player.sprint) { Player.sprint = true; Player.walkToggle = false; Player.lostT = 0; } for (const k of KEYS) if (!!w[k] !== !!S.held[k]) { key(k, !!w[k]); S.held[k] = !!w[k]; } step(); S.f++; };
    const label = (txt) => { ctx.font = '600 22px Consolas, monospace'; ctx.textBaseline = 'top'; const w = ctx.measureText(txt).width + 14; ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(10, H - 40, w, 30); ctx.fillStyle = '#ffe680'; ctx.fillText(txt, 17, H - 36); };
    const grab = (which, txt) => { const rt = POOL[pi++ % POOL.length];
      const s = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, asp: cam.aspect };
      if (which === 'side') { const D = 4.6, cy = S.camY, tx = Player.x, tz = Player.z;
        cam.position.set(tx + S.side[0] * D, cy + 0.05, tz + S.side[1] * D); cam.fov = 36; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.lookAt(tx, cy, tz); cam.updateMatrixWorld(true);
      } else { cam.aspect = W / H; cam.updateProjectionMatrix(); }
      FX.sync(); R.renderer.setRenderTarget(rt); R.render(); R.renderer.setRenderTarget(null);
      cam.position.copy(s.p); cam.quaternion.copy(s.q); cam.fov = s.fov; cam.aspect = s.asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      return R.renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H).then((px) => { im.data.set(px.subarray(0, im.data.length)); ctx.putImageData(im, 0, 0); label(txt); return cv.toDataURL('image/jpeg', 0.9).split(',')[1]; });
    };
    // the body's numbers (charge_pose/r4/check.mjs): the head's up, the lowest suit / trouser / boot vertex, the silhouette's width across her
    const KIND = { mSuit: 'suit', mCloth: 'trousers', mBoot: 'boot', mSole: 'boot', mHeelV: 'boot', mHeelEdgeV: 'boot' }, v = new V(), hUp = new V();
    const meshes = () => { const f = Player.fig, mats = new Map(); for (const k in KIND) if (f[k]) mats.set(f[k], KIND[k]); const L = [];
      f.group.updateMatrixWorld(true); f.group.traverse((o) => { if (!o.isMesh || !mats.has(o.material)) return; for (let p = o; p; p = p.parent) if (!p.visible) return; L.push([o, mats.get(o.material)]); }); return L; };
    const r4 = (x) => +x.toFixed(4), r3 = (q) => [r4(q.x), r4(q.y), r4(q.z)];
    const stat = () => {
      const P = Player, J = P.J, f = P.fig, gy = World.groundAt(P.x, P.z, P.y + 0.3);
      f.group.updateMatrixWorld(true); hUp.set(0, 1, 0).transformDirection(f.headM.matrixWorld); const hF = new V(0, 0, 1).transformDirection(f.headM.matrixWorld), hYaw = Math.atan2(hF.x, hF.z), hRoll = Math.asin(Math.max(-1, Math.min(1, new V(1, 0, 0).transformDirection(f.headM.matrixWorld).y)));
      const low = { suit: 9, trousers: 9, boot: 9 }; let wMin = 1e9, wMax = -1e9; const ry = P.visYaw ?? P.yaw, Rx = -Math.cos(ry), Rz = Math.sin(ry);
      for (const [o, kind] of meshes()) { const A = o.geometry.attributes.position;
        for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(o.matrixWorld); const h = v.y - gy; if (h < low[kind]) low[kind] = h;
          if (kind !== 'boot') { const l = v.x * Rx + v.z * Rz; if (l < wMin) wMin = l; if (l > wMax) wMax = l; } } }
      // the hair's ends against the head along her heading at the move's start
      let hairF = -9, hairY = 0, hairS = 0, hairB = -9, hairBy = 0, hairSt = 0; const [dx, dz] = S.dir0;
      for (const r of f.ropes || []) if (r.hair && r.a?.pts?.length) { const P = r.a.pts, q = P[P.length - 1], f = (q.x - J.head.x) * dx + (q.z - J.head.z) * dz; if (f > hairF) { hairF = f; hairY = q.y - J.head.y; let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y, P[i].z - P[i - 1].z); hairSt = len > 0.05 ? Math.hypot(q.x - P[0].x, q.y - P[0].y, q.z - P[0].z) / len : 0; } hairS = Math.max(hairS, Math.abs((q.x - J.head.x) * dz - (q.z - J.head.z) * dx));
        // (hairB: the farthest tip behind the head, and how far it hangs under it; hairSt: the forward-most strand's chord / length, 1 = a rod)
        if (-f > hairB) { hairB = -f; hairBy = q.y - J.head.y; } }
      const boot = (k) => { const B = J['boot' + k]; return B ? { t: r3(B.treadWorld), o: r3(B.origin), p: r4(B.pitch || 0), y: r4(B.yaw || 0), d: B.down === undefined ? null : !!B.down, sk: !!B.skid, cz: r4(B.contactZ ?? -9) } : null; };
      const b = P.vm?.brake;
      const out = { f: S.f - (S.take.pre || 0), state: P.state, proc: P.anim.proc?.name || null, onGround: P.onGround, speed: r4(Math.hypot(P.vx, P.vz)), vx: r4(P.vx), vz: r4(P.vz),
        root: r3(P), yaw: r4(P.yaw), vis: P.visYaw === undefined ? null : r4(P.visYaw), ground: r4(gy), sprint: !!P.sprint, rush: !!P.rush,
        hip: r3(J.hip), neck: r3(J.neck), head: r3(J.head), knR: r3(J.knR), knL: r3(J.knL), ftR: r3(J.ftR), ftL: r3(J.ftL), haR: r3(J.haR), haL: r3(J.haL), tip: r3(J.tip), elR: r3(J.elR), elL: r3(J.elL), hpR: r3(J.hpR), hpL: r3(J.hpL), shR: r3(J.shR), shL: r3(J.shL),
        bR: boot('R'), bL: boot('L'), headUp: r4(hUp.y), suit: r4(low.suit), trousers: r4(low.trousers), bootLow: r4(low.boot), width: r4(wMax - wMin), hairF: r4(hairF), hairY: r4(hairY), hairS: r4(hairS), imp: [f.impK ?? null, r4(f.impT ?? -1), r4(Math.hypot(f.vel?.x || 0, f.vel?.z || 0))], FK: globalThis.__FK, ribA: (f.ropes || []).filter((r) => r.sp?.front && r.a?.pts).slice(0, 1).map((r) => r.a.pts.map((u) => [r4((u.x - J.head.x) * S.dir0[0] + (u.z - J.head.z) * S.dir0[1]), r4(u.y - J.head.y)])), hairB: r4(hairB), hairBy: r4(hairBy), hairSt: r4(hairSt), rib: (f.ropes || []).filter((r) => r.sp?.front && r.a?.pts).map((r) => { const P = r.a.pts, q = P[P.length - 1], m = P[P.length >> 1]; return [q, m].map((u) => [r4((u.x - J.head.x) * S.dir0[0] + (u.z - J.head.z) * S.dir0[1]), r4(u.y - J.head.y)]); }),
        hYaw: r4(hYaw), hRoll: r4(hRoll), wt: P.vm?.wt ? { k: P.vm.wt.kind, ph: P.vm.wt.ph || '', t: r4(P.vm.wt.t || 0) } : null, cut: P.vm?.cut ? { t: r4(P.vm.cut.t), ck: r4(P.vm.run?.ck || 0), pl: P.vm.cut.planted ? 1 : 0, sk: P.vm.cut.skid ? 1 : 0, f: P.vm.cut.foot, K: r4(P.vm.cut.K), I: r4(P.vm.cut.I) } : null, wph: P.vm?.walk?.active ? r4(P.vm.walk.phase) : null, pose: ['hx','hy','hz','lean','roll','yaw','cYaw','hdY','hdP'].map((c) => r4(P.anim?.pose?.[c] ?? 0)), arm: ['rR','aR','yR','eR','rL','aL','yL','eL'].map((c) => r4(P.anim?.pose?.[c] ?? 0)), vp: [P.anim?.pose?._vee?.armPoleMode ?? null, JSON.stringify(P.anim?.pose?._vee?.poleR ?? null)], drive: P.vm?.drive ? { k: P.vm.drive.kind, ph: P.vm.drive.ph, dk: r4(P.vm.run?.dk || 0), t: r4(P.vm.drive.t || 0) } : null, phase: P.vm?.run?.active ? r4(P.vm.run.phase) : null, brake: b ? { k: b.kind, ph: b.ph, bk: r4(P.vm.run?.bk || 0), u: r4(b.u || 0), tz: r4(b.tz), rel: !!b.rel, lead: b.lead, D: b.D } : null, hy: r4(P.vm?.run?.bkHy ?? -9), cam: [...R.camera.position.toArray().map(r4), r4(R.camera.fov)], bc: P.vm?.bc ? [r4(P.vm.bc.x), r4(P.vm.bc.z), r4(P.vm.bc.fo ?? P.vm.bc.f), r4(P.vm.bc.sy || 0), r4(P.vm.bc.rl || 0)] : null, iv2: [P.vm?.idle2?.from?.lean, P.vm?.idle2?.v?.pelvisPitch, P.vm?.idle2?.v?.lumbarPitch, P.vm?.idle2?.v?.chestPitch, P.vm?.lastVee?.lumbarPitch, P.vm?.lastVee?.pelvisPitch, P.vm?.lastVee?.run].map((x) => typeof x === 'number' ? r4(x) : x), iv: [!!P.vm?.idle2?.on, r4(P.vm?.idle2?.age ?? -1), !!P.vm?.idle2?.from, r4((P.time ?? 0) - (P.vm?.lastVee?.t ?? -9)), !!P.vm?.lastVee?.idle, !!globalThis.VEE_WALK_V2], pz: ['hy', 'hz', 'lean', 'cLean', 'hdP', 'yaw', 'cYaw', 'roll'].map((c) => r4(P.anim?.pose?.[c] ?? 0)), dbg: [P.vm?.settle?.active, !!P.vm?.act, !!P.guarding, !!P.vm?.exit, P.jumpCharging?.(), !!P.vm?.settle?.own].map(Number).join(''), fe: P.vm?.fe ? r4(P.vm.fe.t) : null, pl: P.anim.plant ? ['R','L'].map((k) => { const q = P.anim.plant[k]; return (P.anim.plant.on ? 'o' : '-') + (q.down ? 'D' : 'u') + (q.step ? 'S' : '') + (q.fly ? 'F' : '') + r4(q.x - P.x) + '/' + r4(q.z - P.z); }).join(' ') : null, feD: S.feD, pfR: [r4(Player.anim.pose.fRx), r4(Player.anim.pose.fRz), r4(Player.anim.pose.fRy)], spark: S.fx.spark, dust: S.fx.dust, legK: r4(window.SpeedFX?.legK ?? -1),
        ld: P.vm?.ld ? [r4(P.vm.ld.v), r4(P.vm.ld.I), r4(P.vm.ld.t)] : null, grip: P.vGrip, vd: P.def.visYaw ? String(VeeMove.visYaw(P)) + '/' + (P.vm?.brake?.kind) + '/' + (P.vm?.run?.active) : 'nodef' };
      S.fx.spark = 0; S.fx.dust = 0;
      return out;
    };
    const frame = () => { S.sndF = []; S.fxl = []; const CL = typeof VeeMove !== 'undefined' && VeeMove.cueLog, c0 = CL ? CL.length : 0; tick(); const cues = CL ? CL.slice(c0).map((x) => x.join(':')) : []; const a = 1 - Math.exp(-4 / 60); S.camY += (Player.y + 0.9 - S.camY) * a; S.camY = Math.min(Math.max(S.camY, Player.y + 0.6), Player.y + 1.2);
      const s = stat(); s.cue = cues; s.dark = +(FX.dark || 0).toFixed(3); s.ink = [Settings.get('inkFrames'), Settings.get('flashes'), FX.flashLog.length]; { let n = 0, g = 0; for (const p of FX.list) if (p.glow) { n++; g += p.glow * Math.max(0, p.life / p.max); } s.glow = [n, +g.toFixed(1)]; } s.club = typeof Impact !== 'undefined' ? [Impact.list.length, Impact.list.map((q) => q.kind + '/' + q.hot0).join(',')] : null; s.imp = FX.impact ? [FX.impact.style, +FX.impact.t.toFixed(3), +FX.impact.dur.toFixed(3)] : null; s.sag = +(FX.sag || 0).toFixed(3); s.snd = S.sndF; S.sndF = null; s.fxl = S.fxl; S.fxl = null; s.sfx = S.sfx(); s.chg = { jc: +(Player.jumpCharge || Player.chargeT || 0).toFixed(3) }; s.lit = +FX.lit.toFixed(3); s.hs = +Time.hitstop.toFixed(3); s.py = +Player.y.toFixed(3); { const F = Player.fig, M = F && F.seamM; s.sm = M ? [M.visible, +Math.max(...M.geometry.attributes.color.array).toFixed(3), F.seamS === Player.seam, F.constructor.name] : [F && F.constructor.name]; } s.seam = Player.seam ? Object.fromEntries(Object.entries(Player.seam).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(3) : v])) : null; if (!FRAMES) return { s };
      const txt = `${s.state} · ${s.proc || ''}${s.brake ? ' · ' + s.brake.k + ' ' + s.brake.ph : ''}${s.drive ? ' · drive ' + s.drive.k + ' ' + s.drive.ph : ''}${s.wt ? ' · ' + s.wt.k + ' ' + s.wt.ph : ''} · ${s.speed.toFixed(1)} m/s`;
      return { s, c: grab('chase', txt), d: grab('side', txt) }; };
    const batch = async (n) => { const L = []; for (let i = 0; i < n; i++) L.push(frame()); const out = []; for (const r of L) out.push({ s: r.s, chase: r.c && await r.c, side: r.d && await r.d }); return out; };
    window.cap = { reset, batch };
    return Object.keys(T);
  }, { W, H, TAKES, DRAWN, CANCEL, FRAMES, FXOFF: process.env.FXOFF === '1', NOEMBER: process.env.NOEMBER === '1' });
  let list = ONLY ? names.filter((n) => ONLY.some((o) => o.endsWith('*') ? n.startsWith(o.slice(0, -1)) : n === o)) : names.filter((n) => !n.includes('~'));
  for (const move of list) {
    if (fs.existsSync(path.join(LOG, move + '.json')) && !process.env.FORCE) continue;
    const N = await page.evaluate((m) => cap.reset(m), move);
    const dc = path.join(FR, move + '_chase'), ds = path.join(FR, move + '_side');
    if (FRAMES) for (const d of [dc, ds]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
    const log = [];
    for (let i = 0; i < N;) {
      const rs = await page.evaluate((k) => cap.batch(k), Math.min(10, N - i));
      for (const r of rs) { log.push(r.s); const n = String(i).padStart(4, '0') + '.jpg'; i++;
        if (FRAMES) { fs.writeFileSync(path.join(dc, n), Buffer.from(r.chase, 'base64')); fs.writeFileSync(path.join(ds, n), Buffer.from(r.side, 'base64')); } }
    }
    fs.writeFileSync(path.join(LOG, move + '.json'), JSON.stringify({ move, fps: 60, frames: log }));
    console.log(move, N, errs.length ? 'errs ' + errs.length : '');
    if (FRAMES) encs.push(encode(move, 'chase'), encode(move, 'side'));
  }
  console.log('gpu', gpu.devices[0].deviceString, 'errors', errs.length, errs.slice(0, 8));
  fs.writeFileSync(path.join(OUT, 'run.json'), JSON.stringify({ gpu: gpu.devices[0].deviceString, errs, base: process.env.BASE || null }, null, 1));
} finally { await Promise.all(encs); await run.close(); }
