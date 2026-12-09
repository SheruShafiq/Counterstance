// Vee's brake (VeeMove.brakeTick, the one rule) on the RTX 4090: every way into it, logged per frame, frames and clips optional.
//   node dev/tools/vee-brake.mjs <tag> <take,take,...|all|prefix*> [--out dir]
// Output: <out>/{log,frames,clips} (default scratch/vee_moves/brake/<tag>). Every dirty js file is served from HEAD (other sessions' half-edits
// never in a take) except MINE (below), from the working tree; BEFORE=1 serves MINE from HEAD too (the build before the change).
// env: MINEDIR=<dir> serves <dir>/js/... in place of the working tree (a shared file as HEAD plus our hunks: own-hunks.mjs), FRAMES=1 renders side + chase frames and encodes 1x / 0.25x mp4s (the tag burned in), FORCE=1 redoes logged takes.
// The table: dev/tools/vee-brake-report.mjs <dir>; before | after clips side by side: vee-brake-report.mjs --pair <before> <after> <out> take,...
import { open, ROOT, SOFTWARE } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { spawn, execFileSync } from 'node:child_process';
if (SOFTWARE) throw Error('A hardware adapter is required');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i < 0 ? d : argv[i + 1]; }, pos = argv.filter((a, i) => !a.startsWith('--') && !(i && argv[i - 1].startsWith('--')));
const tag = pos[0] || 'now', ONLY = pos[1] && pos[1] !== 'all' ? pos[1].split(',') : null;
const MINE = ['js/vee-gait.js', 'js/movement.js', 'js/moves.js', 'js/vee-air.js', 'js/audio.js'];
const W = 1280, H = 720, OUT = path.resolve(ROOT, opt('--out', path.join('scratch', 'vee_moves', 'brake', tag))), FR = path.join(OUT, 'frames'), LOG = path.join(OUT, 'log'), VID = path.join(OUT, 'clips');
for (const d of [FR, LOG, VID]) fs.mkdirSync(d, { recursive: true });
const FRAMES = process.env.FRAMES === '1', BEFORE = process.env.BEFORE === '1';

// st: playground station index (1 the runway), pre: unrecorded frames, N: recorded, plan(f) -> keys (f from the first pre frame), at(P, f):
// a hook each frame before its tick (the speed sweep sets her velocity on its frame, the stick let go the same frame). Sprint: the dash tap
// at f 10 latches it; the charge: dash held 100-160, let go at 160 (the launch).
const TAKES = String.raw`(() => {
  const T = {};
  const spr = (f) => f === 10 || f === 11, chg = (f) => spr(f) || (f >= 100 && f < 160);
  T.jog_stop = { pre: 100, N: 80, plan: (f) => ({ fwd: f < 120 }) };
  T.sprint_stop = { pre: 150, N: 90, plan: (f) => ({ fwd: f < 170, dash: spr(f) }) };
  T.sprint_back = { pre: 150, N: 90, plan: (f) => ({ fwd: f < 170, back: f >= 170 && f < 200, dash: spr(f) }) };
  T.launch_stop = { pre: 150, N: 110, plan: (f) => ({ fwd: f < 166, dash: chg(f) }) };
  T.launch_back = { pre: 150, N: 110, plan: (f) => ({ fwd: f < 166, back: f >= 166 && f < 196, dash: chg(f) }) };
  T.ultra05_stop = { pre: 175, N: 120, plan: (f) => ({ fwd: f < 190, dash: chg(f) }) };
  T.ultra05_back = { pre: 175, N: 120, plan: (f) => ({ fwd: f < 190, back: f >= 190 && f < 220, dash: chg(f) }) };
  T.ultra3_stop = { pre: 325, N: 120, plan: (f) => ({ fwd: f < 340, dash: chg(f) }) };
  T.ultra3_back = { pre: 325, N: 120, plan: (f) => ({ fwd: f < 340, back: f >= 340 && f < 370, dash: chg(f) }) };
  T.airdash_stop = { pre: 10, N: 110, plan: (f) => ({ fwd: f < 40, jump: f === 20 || f === 21, dash: f === 36 || f === 37 }) };
  T.airdash_back = { pre: 10, N: 110, plan: (f) => ({ fwd: f < 40, back: f >= 64 && f < 100, jump: f === 20 || f === 21, dash: f === 36 || f === 37 }) };
  T.sjump_airdash_stop = { pre: 120, N: 110, plan: (f) => ({ fwd: f < 150, dash: spr(f) || f === 146 || f === 147, jump: f === 130 || f === 131 }) };
  T.dash1_stop = { pre: 50, N: 90, plan: (f) => ({ fwd: f < 62, dash: spr(f) || f === 60 || f === 61 }) };
  T.dash3_stop = { pre: 90, N: 100, plan: (f) => ({ fwd: f < 114, dash: spr(f) || f === 60 || f === 61 || f === 80 || f === 81 || f === 100 || f === 101 }) };
  T.dash3_back = { pre: 90, N: 100, plan: (f) => ({ fwd: f < 114, back: f >= 114 && f < 144, dash: spr(f) || f === 60 || f === 61 || f === 80 || f === 81 || f === 100 || f === 101 }) };
  T.slide_exit_stop = { pre: 120, N: 110, plan: (f) => ({ fwd: f < 136, dash: spr(f), slide: f === 120 || f === 121 || f === 138 || f === 139 }) };
  T.slide_exit_back = { pre: 120, N: 110, plan: (f) => ({ fwd: f < 136, back: f >= 140 && f < 170, dash: spr(f), slide: f === 120 || f === 121 || f === 138 || f === 139 }) };
  T.vault_stop = { st: 5, pre: 80, N: 90, setup: (P) => { P.z = 4; }, plan: (f) => ({ fwd: f < 100, dash: spr(f) }) };
  T.vault_back = { st: 5, pre: 80, N: 90, setup: (P) => { P.z = 4; }, plan: (f) => ({ fwd: f < 100, back: f >= 107 && f < 140, dash: spr(f) }) };
  // the guards: a dodge (the backstep out of a jog), a parry and a hit taken while sprinting, the stick let go with them
  T.dashjog_stop = { pre: 100, N: 80, plan: (f) => ({ fwd: f < 122, dash: f === 120 || f === 121 }) }; // (a dash out of the jog, let go in it: the sprint it latched, braked)
  T.dodge_run = { pre: 100, N: 80, plan: (f) => ({ fwd: f < 120, dash: f === 120 || f === 121 }) }; // (the dodge: the stick let go and Shift, the backstep)
  T.parry_sprint = { pre: 150, N: 90, plan: (f) => ({ fwd: f < 170, dash: spr(f), parry: f >= 170 && f < 176 }) };
  T.hit_sprint = { pre: 150, N: 90, plan: (f) => ({ fwd: f < 170, dash: spr(f) }), at: (P, f) => { if (f === 170) P.takeHit({ dmg: 1, weight: 'heavy', fx: P.x + Math.sin(P.yaw) * 2, fz: P.z + Math.cos(P.yaw) * 2, friendly: true }); } };
  // the speed sweep: at a sprint, her speed set along her path on f 170 and the stick let go (stop) or thrown back (back) the same frame
  for (const v of [6, 7.2, 8, 9, 10.5, 13, 16, 19, 22, 26, 30, 36]) for (const k of ['stop', 'back']) T['v' + String(v).replace('.', '_') + '_' + k] = { pre: 150, N: 60 + Math.round(v * 2.2), v,
    plan: (f) => ({ fwd: f < 170, back: k === 'back' && f >= 170 && f < 200, dash: spr(f) }), at: (P, f) => { if (f === 170) { const h = Math.atan2(P.vx, P.vz); P.vx = Math.sin(h) * v; P.vz = Math.cos(h) * v; } } };
  return T; })()`;

const run = await open({ path: '/#playground/1', w: W, h: H, gpu: true, wait: false, seed: 77 });
const { page, errs } = run;
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 400)); });
page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
const encs = [];
const ff = (args) => new Promise((res) => { const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args]); p.on('close', res); });
const encode = async (move, cam) => {
  const src = path.join(FR, `${move}_${cam}`, '%04d.jpg'), base = path.join(VID, `${move}_${cam}`);
  const txt = `drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='${tag} ${move}  ${cam}  f %{frame_num}':start_number=0:x=12:y=12:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.65:boxborderw=8`;
  await ff(['-framerate', '60', '-i', src, '-vf', txt, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', base + '_1x.mp4']);
  await ff(['-framerate', '60', '-i', src, '-vf', txt + ',setpts=4*PTS', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', base + '_0.25x.mp4']);
};
try {
  { const dirty = execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd: ROOT }).toString().split('\n').filter((f) => /^js\/.*\.js$/.test(f));
    const body = new Map();
    for (const f of dirty) if (BEFORE || !MINE.includes(f)) body.set(f, execFileSync('git', ['show', `HEAD:${f}`], { cwd: ROOT, maxBuffer: 3e7 }));
    // (MINEDIR=<dir>: <dir>/js/... in place of the working tree's: a file another session also has dirty, as HEAD plus our hunks only, own-hunks.mjs --out)
    if (!BEFORE && process.env.MINEDIR) for (const f of MINE) { const q = path.resolve(ROOT, process.env.MINEDIR, f); if (fs.existsSync(q)) body.set(f, fs.readFileSync(q)); }
    await page.route((u) => body.has(new URL(u).pathname.slice(1)), (r) => r.fulfill({ body: body.get(new URL(r.request().url()).pathname.slice(1)), contentType: 'text/javascript' }));
    console.log(BEFORE ? 'BEFORE' : 'AFTER', 'pinned to HEAD:', [...body.keys()].join(' ') || '-'); await page.reload(); }
  const cdp = await run.browser.newBrowserCDPSession(); const { gpu } = await cdp.send('SystemInfo.getInfo');
  if (!/RTX 4090/i.test(gpu.devices[0].deviceString)) throw Error('Active 4090 required: ' + gpu.devices[0].deviceString);
  await page.waitForFunction(() => window.WGPU?.ready && typeof Menu !== 'undefined' && Menu.ready && Game.state === 'play', null, { timeout: 120000 });
  const names = await page.evaluate(({ W, H, TAKES, FRAMES, LBL }) => {
    Game.frame = () => {}; Game.seed = 77; Time.real = 12; Time.game = 12;
    Game.startPlayground(1); Player.setHero('vee', true); Loading.hide();
    for (const id of ['loadveil', 'title3', 'hud']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    const T = (0, eval)(TAKES);
    const KEYS = ['fwd', 'back', 'left', 'right', 'jump', 'dash', 'slide', 'attack', 'walk', 'parry'];
    const key = (a, d) => { const c = Input.binds.kb[a]; if (d) { Input.keys.add(c); Input.down(a); } else { Input.keys.delete(c); Input.up(a); } };
    const POOL = Array.from({ length: 24 }, () => new THREE.RenderTarget(W, H)); let pi = 0; const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), cam = R.camera, V = THREE.Vector3;
    const S = { take: null, f: 0, held: {}, side: null, camY: 0, fx: {}, snd: [], scar: 0 };
    // every effect call counted by name (sparks one by one; chips and dust by their n), every Sound call kept, the scar's dragged length
    const count = (k, n) => { S.fx[k] = (S.fx[k] || 0) + n; };
    { let depth = 0; for (const k of Object.keys(FX)) { const fn = FX[k]; if (typeof fn !== 'function' || /^(update|sync|init|reset|draw|clear|text|p|matter|warm)/.test(k)) continue;
      FX[k] = function (...a) { if (!depth) { const o = a.find((x) => x && typeof x === 'object' && !Array.isArray(x) && !x.isVector3); count(k, k === 'chips' ? (o?.n || 1) : k === 'dust' || k === 'toonDust' ? (typeof a[3] === 'number' ? a[3] : 1) : 1); } depth++; try { return fn.apply(this, a); } finally { depth--; } }; } }
    { const fn = Impact.hit; Impact.hit = function (...a) { count('Impact.' + a[1], 1); return fn.apply(this, a); }; }
    { let depth = 0; for (const k of Object.keys(Sound)) if (typeof Sound[k] === 'function' && !/^(ctx|deep|init|prepare|unlock|resume|now|bake|setPulse|tickAmbience|setAmbience)/.test(k)) { const fn = Sound[k];
      Sound[k] = function (...a) { if (!depth && S.snd) S.snd.push([k, a.filter((x) => typeof x === 'number').map((x) => +x.toFixed(4))]); depth++; try { return fn.apply(this, a); } finally { depth--; } }; } }
    { const fn = VeeMove.scarDrag.bind(VeeMove); VeeMove.scarDrag = (s, tip, ...r) => { const q = s.scarAt ? { x: s.scarAt.x, z: s.scarAt.z } : null; fn(s, tip, ...r); if (q && (!s.scarAt || s.scarAt.x !== q.x || s.scarAt.z !== q.z)) S.scar += Math.hypot(tip.x - q.x, tip.z - q.z); }; }
    const step = () => { Game.tick(1 / 60); Player.render(); HeroFigure.finishAll(); };
    const reset = (name) => {
      const t = T[name]; let seed = 8463; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      for (const k of KEYS) key(k, false);
      Game.startPlayground(t.st ?? 1); Input.keys.clear(); Input.clear(); Combat.debt = 30; FX.reset && FX.reset(); Player.seam = null; if (typeof PG !== 'undefined') PG.invulnerable = false;
      Player.walkToggle = false; Player.dashCD = 0; Player.vx = Player.vz = 0; Player.onGround = true; Player.vGrip = VG.SHEATH; Player.vm = null; Player.hp = Player.maxHp || 100;
      if (t.setup) { t.setup(Player); Player.scarf?.reset(Player.x, Player.y + 1.5, Player.z); Player.hair?.reset(Player.x, Player.y + 1.7, Player.z); Cam.look.set(Player.x, Player.y + 1.3, Player.z); }
      for (let i = 0; i < 40; i++) step();
      S.take = t; S.f = 0; S.held = {}; S.name = name; S.fx = {}; S.snd = []; S.scar = 0;
      for (let i = 0; i < (t.pre || 0); i++) tick();
      const h = Player.yaw; let px = Math.cos(h), pz = -Math.sin(h);
      const fx = Math.sin(h), fz = Math.cos(h), hits = (sg) => { let n = 0; for (let a = -6; a <= 25; a += 1) for (let d = 0.8; d <= 4.6; d += 0.6) for (const y of [0.15, 0.6, 1.2]) if (World.solidAt(Player.x + fx * a + sg * px * d, Player.y + y, Player.z + fz * a + sg * pz * d)) n++; return n; };
      if (hits(-1) < hits(1)) { px = -px; pz = -pz; }
      S.side = [px, pz]; S.camY = Player.y + 0.9; S.dir0 = [fx, fz]; S.fx = {}; S.snd = []; S.scar = 0;
      return t.N;
    };
    const tick = () => { const w = S.take.plan(S.f) || {}; if (S.take.at) S.take.at(Player, S.f); for (const k of KEYS) if (!!w[k] !== !!S.held[k]) { key(k, !!w[k]); S.held[k] = !!w[k]; } step(); S.f++; };
    const label = (txt) => { ctx.font = '600 22px Consolas, monospace'; ctx.textBaseline = 'top'; const w = ctx.measureText(txt).width + 14; ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(10, H - 40, w, 30); ctx.fillStyle = '#ffe680'; ctx.fillText(txt, 17, H - 36);
      ctx.font = '700 34px Consolas, monospace'; const t2 = LBL, w2 = ctx.measureText(t2).width + 18; ctx.fillStyle = LBL === 'BEFORE' ? 'rgba(90,20,20,0.85)' : 'rgba(20,70,30,0.85)'; ctx.fillRect(W - w2 - 10, 10, w2, 44); ctx.fillStyle = '#ffffff'; ctx.fillText(t2, W - w2 + 0, 14); };
    const grab = (which, txt) => { const rt = POOL[pi++ % POOL.length];
      const s = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, asp: cam.aspect };
      if (which === 'side') { const D = 4.6, cy = S.camY, tx = Player.x, tz = Player.z;
        cam.position.set(tx + S.side[0] * D, cy + 0.05, tz + S.side[1] * D); cam.fov = 40; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.lookAt(tx, cy, tz); cam.updateMatrixWorld(true);
      } else { cam.aspect = W / H; cam.updateProjectionMatrix(); }
      FX.sync(); R.renderer.setRenderTarget(rt); R.render(); R.renderer.setRenderTarget(null);
      cam.position.copy(s.p); cam.quaternion.copy(s.q); cam.fov = s.fov; cam.aspect = s.asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      return R.renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H).then((px) => { im.data.set(px.subarray(0, im.data.length)); ctx.putImageData(im, 0, 0); label(txt); return cv.toDataURL('image/jpeg', 0.9).split(',')[1]; });
    };
    // the body's numbers: the head's up, the lowest boot / suit / trouser vertex above the floor, each hand's height
    const KIND = { mSuit: 'suit', mCloth: 'trousers', mBoot: 'boot', mSole: 'boot', mHeelV: 'boot', mHeelEdgeV: 'boot' }, v = new V(), hUp = new V();
    const meshes = () => { const f = Player.fig, mats = new Map(); for (const k in KIND) if (f[k]) mats.set(f[k], KIND[k]); const L = [];
      f.group.updateMatrixWorld(true); f.group.traverse((o) => { if (!o.isMesh || !mats.has(o.material)) return; for (let p = o; p; p = p.parent) if (!p.visible) return; L.push([o, mats.get(o.material)]); }); return L; };
    const r4 = (x) => +(+x).toFixed(4);
    const stat = () => {
      const P = Player, J = P.J, f = P.fig, gy = World.groundAt(P.x, P.z, P.y + 0.3);
      f.group.updateMatrixWorld(true); hUp.set(0, 1, 0).transformDirection(f.headM.matrixWorld);
      const low = { suit: 9, trousers: 9, boot: 9 };
      for (const [o, kind] of meshes()) { const A = o.geometry.attributes.position; for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(o.matrixWorld); const h = v.y - gy; if (h < low[kind]) low[kind] = h; } }
      const b = P.vm?.brake, sp = Math.hypot(P.vx, P.vz), [dx, dz] = S.dir0;
      // the torso's pitch along her path (+ forward): hip to neck
      const tx = J.neck.x - J.hip.x, ty = J.neck.y - J.hip.y, tz = J.neck.z - J.hip.z, lean = Math.atan2(tx * dx + tz * dz, ty);
      const out = { f: S.f - (S.take.pre || 0), state: P.state, onGround: P.onGround, speed: r4(sp), root: [r4(P.x), r4(P.y), r4(P.z)], yaw: r4(P.yaw), ground: r4(gy), sprint: !!P.sprint, rush: !!P.rush,
        hipY: r4(J.hip.y - gy), lean: r4(lean), haR: r4(J.haR.y - gy), haL: r4(J.haL.y - gy), shR: r4(J.shR.y - gy), shL: r4(J.shL.y - gy), knR: r4(J.knR.y - gy), knL: r4(J.knL.y - gy), ftR: r4(J.ftR.y - gy), ftL: r4(J.ftL.y - gy), headUp: r4(hUp.y), suit: r4(low.suit), trousers: r4(low.trousers), bootLow: r4(low.boot),
        bR: J.bootR ? { t: [r4(J.bootR.treadWorld.x), r4(J.bootR.treadWorld.z)], d: J.bootR.down !== false } : null, bL: J.bootL ? { t: [r4(J.bootL.treadWorld.x), r4(J.bootL.treadWorld.z)], d: J.bootL.down !== false } : null,
        brake: b ? { k: b.kind, ph: b.ph, I: r4(b.I), O: r4(b.O ?? -1), R: r4(b.cx?.R ?? b.R ?? -1), v0: r4(b.v0), tz: r4(b.tz), u: r4(b.u), hd: r4(b.hd || 0), aPk: r4(b.aPk ?? -1), real: r4(b.real ?? -1), rel: !!b.rel, bk: r4(P.vm.run?.bk || 0), lead: b.lead } : null,
        jog: P.vm?.run ? r4(P.vm.stopEndT ?? -1) : null, bc: P.vm?.bc ? [r4(P.vm.bc.x), r4(P.vm.bc.z), r4(P.vm.bc.fo ?? P.vm.bc.f), r4(P.vm.bc.sy || 0)] : null, cam: [...R.camera.position.toArray().map(r4), r4(R.camera.fov)],
        fx: S.fx, snd: S.snd, scar: r4(S.scar) };
      S.fx = {}; S.snd = []; S.scar = 0; return out; // (each frame's own: the report sums them)
    };
    const frame = () => { tick(); const a = 1 - Math.exp(-4 / 60); S.camY += (Player.y + 0.9 - S.camY) * a; S.camY = Math.min(Math.max(S.camY, Player.y + 0.6), Player.y + 1.2);
      const s = stat(); if (!FRAMES) return { s };
      const txt = `${S.name} · ${s.state}${s.brake ? ' · ' + s.brake.k + ' ' + s.brake.ph + ' I ' + s.brake.I.toFixed(2) + ' O ' + s.brake.O.toFixed(2) : ''} · ${s.speed.toFixed(1)} m/s`;
      return { s, c: grab('chase', txt), d: grab('side', txt) }; };
    const batch = async (n) => { const L = []; for (let i = 0; i < n; i++) L.push(frame()); const out = []; for (const r of L) out.push({ s: r.s, chase: r.c && await r.c, side: r.d && await r.d }); return out; };
    window.cap = { reset, batch };
    return Object.keys(T);
  }, { W, H, TAKES, FRAMES, LBL: BEFORE ? 'BEFORE' : 'AFTER' });
  const list = ONLY ? names.filter((n) => ONLY.some((o) => o.endsWith('*') ? n.startsWith(o.slice(0, -1)) : n === o)) : names;
  for (const move of list) {
    if (fs.existsSync(path.join(LOG, move + '.json')) && !process.env.FORCE) continue;
    const N = await page.evaluate((m) => cap.reset(m), move);
    const dc = path.join(FR, move + '_chase'), ds = path.join(FR, move + '_side');
    if (FRAMES) for (const d of [dc, ds]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
    const log = [];
    for (let i = 0; i < N;) { const rs = await page.evaluate((k) => cap.batch(k), Math.min(10, N - i));
      for (const r of rs) { log.push(r.s); const n = String(i).padStart(4, '0') + '.jpg'; i++; if (FRAMES) { fs.writeFileSync(path.join(dc, n), Buffer.from(r.chase, 'base64')); fs.writeFileSync(path.join(ds, n), Buffer.from(r.side, 'base64')); } } }
    fs.writeFileSync(path.join(LOG, move + '.json'), JSON.stringify({ move, fps: 60, frames: log }));
    console.log(move, N, errs.length ? 'errs ' + errs.length : '');
    if (FRAMES) encs.push(encode(move, 'chase'), encode(move, 'side'));
  }
  console.log('gpu', gpu.devices[0].deviceString, 'errors', errs.length, errs.slice(0, 8));
  fs.writeFileSync(path.join(OUT, 'run.json'), JSON.stringify({ gpu: gpu.devices[0].deviceString, errs, before: BEFORE, head: execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).toString().trim() }, null, 1));
} finally { await Promise.all(encs); await run.close(); }
