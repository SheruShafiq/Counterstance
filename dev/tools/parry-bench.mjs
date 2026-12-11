// The parry bench's proofs (Variant 'parry' B, 2026-12-11) on the RTX 4090: node dev/tools/parry-bench.mjs [speed,input,input3,exchange,pose,film] [--out dir]
//   speed: a clean deflect in sprint, rush, dash, slide, wall run and air against the same take with no blow (speed and heading after it)
//   input: real presses (Input.press) against the bench duelist's real blows: 120 ms early, 50 ms early, a miss at speed and a parry 0.20 s
//          into the tumble, one press on two overlapping blows, the duelist holding its blow while off camera, and the whiff lockout
//          (a press 100 ms after the whiff, then one every 60 ms: over by 380 ms, then a timed press deflects)
//   input3: pass 3 (the Tuning rows): presses mid-window, the snowball, late presses (4/5/6 frames), a double-tap, mashing every 150 ms,
//          five crosses' gaps, the lockout restart, a slider moving a result, the pace slider, the hold of hits 2 and 3 on the blade tip
//   film:  MP4s (1x with the game's own sound rendered offline from the logged Sound.* calls, and .wav; 0.25x silent) and dense strips of both
//          telegraphs, the deflect over slide, wall run, dash and air, the throw-down (play and side camera), whole exchanges under Bench and
//          Shipped, the blade's reach at apex. Parts alone: tumble (needs speed), exchange
// env: BASE=<commit> serves the bench's files from that commit (Shipped's before), ONLY=take,take limits the movement takes.
// Output: scratch/parry_bench (speed.json, input.json, film/*.mp4, film/*_strip.jpg). Dirty js files that aren't the bench's are served from HEAD.
import { open, ROOT, SOFTWARE } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { spawn, execFileSync } from 'node:child_process';
if (SOFTWARE) throw Error('A hardware adapter is required');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i < 0 ? d : argv[i + 1]; };
const WHAT = (argv.find((a, i) => !a.startsWith('--') && !(i && argv[i - 1].startsWith('--'))) || 'speed,input,film').split(',');
const OUT = path.resolve(ROOT, opt('--out', path.join('scratch', 'parry_bench'))), FILM = path.join(OUT, opt('--film', 'film')); // (--film film2: a later pass's films beside the first's)
const FILMS = process.env.FILMS ? new RegExp(process.env.FILMS) : null, want = (n) => !FILMS || FILMS.test(n); // (FILMS=<regex>: only the films whose names match)
fs.mkdirSync(FILM, { recursive: true });
const MINE = ['js/variant.js', 'js/combat.js', 'js/player.js', 'js/movement.js', 'js/deflect.js', 'js/veemove.js', 'js/vee.js', 'js/enemies.js', 'js/audio.js', 'js/playground.js', 'js/fx.js', 'js/webgpu/screen.js', 'js/render.js', 'js/input.js', 'js/report.js', 'js/hud.js', 'js/hudimplant.js'];
const W = 960, H = 540;
const ff = (args) => new Promise((res) => { const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args]); p.on('close', res); });
const run = await open({ path: '/#playground/1', w: W, h: H, gpu: true, wait: false, seed: 77 });
const { page, errs } = run;
page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
try {
  { const dirty = execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd: ROOT }).toString().split('\n').filter((f) => /^js\/.*\.js$/.test(f) && !MINE.includes(f)), body = new Map();
    for (const f of dirty) body.set(f, execFileSync('git', ['show', `HEAD:${f}`], { cwd: ROOT, maxBuffer: 3e7 }));
    if (process.env.BASE) for (const f of MINE) body.set(f, execFileSync('git', ['show', `${process.env.BASE}:${f}`], { cwd: ROOT, maxBuffer: 3e7 })); // (BASE=<commit>: the bench's files as they were, for the Shipped rows' before)
    await page.route((u) => body.has(new URL(u).pathname.slice(1)), (r) => r.fulfill({ body: body.get(new URL(r.request().url()).pathname.slice(1)), contentType: 'text/javascript' }));
    console.log('pinned from HEAD:', [...body.keys()].join(' ') || '-'); await page.reload(); }
  const cdp = await run.browser.newBrowserCDPSession(); const { gpu } = await cdp.send('SystemInfo.getInfo');
  if (!/RTX 4090/i.test(gpu.devices[0].deviceString)) throw Error('Active 4090 required: ' + gpu.devices[0].deviceString);
  await page.waitForFunction(() => window.WGPU?.ready && typeof Menu !== 'undefined' && Menu.ready && Game.state === 'play', null, { timeout: 120000 });
  await page.evaluate(({ W, H }) => {
    Game.frame = () => {}; Loading.hide(); for (const id of ['loadveil', 'title3', 'hud']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    const KEYS = ['fwd', 'back', 'left', 'right', 'jump', 'dash', 'slide', 'attack', 'walk', 'parry'];
    const key = (a, d) => { const c = Input.binds.kb[a]; if (d) { Input.keys.add(c); Input.down(a); } else { Input.keys.delete(c); Input.up(a); } };
    const S = { held: {}, render: false, frames: [], cam: null };
    const step = () => { Game.tick(1 / 60); Player.render(); Enemies.render(); Threats.render(); HeroFigure.finishAll(); };
    const setup = (station, bench) => {
      let seed = 8463; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      Variant.v.parry = bench ? 'B' : 'A';
      for (const k of KEYS) key(k, false); S.held = {};
      Game.startPlayground(station); Player.setHero('vee', true); Input.keys.clear(); Input.clear(); Combat.debt = 30;
      Player.walkToggle = false; Player.dashCD = 0; Player.vx = Player.vz = 0; Player.onGround = true; Player.vGrip = VG.SHEATH; Player.vm = null;
      for (const e of Enemies.list) if (e.alive) { e.alive = false; e.fig && e.fig.setVisible && e.fig.setVisible(false); } Enemies.list.length = 0;
      for (let i = 0; i < 40; i++) step();
    };
    const keys = (w) => { for (const k of KEYS) if (!!w[k] !== !!S.held[k]) { key(k, !!w[k]); S.held[k] = !!w[k]; } };
    const P = () => Player, hd = () => Math.atan2(Player.vx, Player.vz);
    const snap = (f) => ({ x: +Player.x.toFixed(2), z: +Player.z.toFixed(2), f, state: Player.state, sp: +Math.hypot(Player.vx, Player.vz).toFixed(3), hd: +hd().toFixed(4), vy: +Player.vy.toFixed(3), y: +Player.y.toFixed(3), g: Player.onGround, yaw: +Player.yaw.toFixed(4), hp: Player.hp, hs: +Time.hitstop.toFixed(3) });
    // a blow from her side, 1.6 m off her line, at her chest: what an attacker reports (Combat.strike)
    const blowAt = (weight, dmg) => { const sp = Math.hypot(Player.vx, Player.vz), fx = sp > 0.5 ? Player.vx / sp : Math.sin(Player.yaw), fz = sp > 0.5 ? Player.vz / sp : Math.cos(Player.yaw);
      const sx = Player.x - fz * 1.6, sz = Player.z + fx * 1.6, src = { alive: true, x: sx, y: Player.y, z: sz, frozen: 0, freezeFor(t) { this.frozen = Math.max(this.frozen, t); } };
      return { src, kind: 'melee', weight, dmg, x: Player.x - fz * 0.5, y: Player.y + 1.2, z: Player.z + fx * 0.5, fx: sx, fy: Player.y + 1.3, fz: sz }; };
    // the side camera (vee-capture's) and frames
    const POOL = Array.from({ length: 12 }, () => new THREE.RenderTarget(W, H)); let pi = 0; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), cam = R.camera;
    const grab = (txt) => { const rt = POOL[pi++ % POOL.length], s = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, asp: cam.aspect };
      if (S.cam) { const c = S.cam(); cam.position.set(...c.p); cam.fov = c.fov || 38; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.lookAt(...c.at); cam.updateMatrixWorld(true); } else { cam.aspect = W / H; cam.updateProjectionMatrix(); }
      FX.sync(); R.renderer.setRenderTarget(rt); R.render(); R.renderer.setRenderTarget(null);
      cam.position.copy(s.p); cam.quaternion.copy(s.q); cam.fov = s.fov; cam.aspect = s.asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      return R.renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H).then((px) => { im.data.set(px.subarray(0, im.data.length)); ctx.putImageData(im, 0, 0);
        ctx.font = '600 20px Consolas, monospace'; ctx.textBaseline = 'top'; const w = ctx.measureText(txt).width + 14; ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(8, H - 36, w, 28); ctx.fillStyle = '#ffe680'; ctx.fillText(txt, 15, H - 32);
        return cv.toDataURL('image/jpeg', 0.88).split(',')[1]; }); };
    // every top-level Sound.* call, per filmed frame (dev/sound/dash-render.mjs's logger): the film's sound, rendered offline after
    S.snd = null; S.sndFrames = []; let depth = 0;
    for (const k of Object.keys(Sound)) {
      if (typeof Sound[k] !== 'function' || /^(ctx|deep|init|prepare|unlock|resume|now|bake|setPulse|tickAmbience|setAmbience|_)/.test(k)) continue;
      const fn = Sound[k];
      Sound[k] = function (...a) {
        if (S.snd && !depth) S.snd.push([k, JSON.parse(JSON.stringify(a, (kk, v) => (typeof v === 'object' && v && (v.isVector3 || v.isObject3D) ? undefined : typeof v === 'number' ? +v.toFixed(4) : v)) || '[]')]);
        depth++; try { return fn.apply(this, a); } finally { depth--; }
      };
    }
    const frame = (txt) => { if (S.render) S.snd = S.snd || []; step(); if (S.render) { S.frames.push(grab(txt())); S.sndFrames.push(S.snd); S.snd = null; } };
    // a side camera that rides along with her (the speed takes' film camera)
    const sideCam = () => { const P = Player, sp = Math.hypot(P.vx, P.vz), fx = sp > 0.5 ? P.vx / sp : Math.sin(P.yaw), fz = sp > 0.5 ? P.vz / sp : Math.cos(P.yaw); return { p: [P.x + fz * 3.9 - fx * 0.8, P.y + 1.2, P.z - fx * 3.9 - fz * 0.8], at: [P.x + fx * 0.5, P.y + 0.95, P.z + fz * 0.5], fov: 50 }; };
    // the sprint past the cross: hit 1 short of her, hit 2 lands as she passes (a miss at speed: thrown down), a press 0.20 s into the tumble,
    // hit 3 deflected (input's test; film: the same, filmed)
    const tumbleCross = (film) => { PB.setup(9, true); Player.yaw = Math.PI / 2; Player.x = -95 - 12; Player.z = 0; const log = [];
      const duel = (dx, dz, yaw) => { const e = Enemies.spawn('duelist', Player.x + dx, Player.z + dz, { spawn: 'walk' }); e.y = Player.y; e.vy = 0; e.toIdle(); e.cooldown = 99; e.yaw = yaw; return e; };
      for (let f = 0; f < 150; f++) { PB.keys({ fwd: f >= 2, dash: f === 20 || f === 21 }); PB.step(); }
      const sp = Math.hypot(Player.vx, Player.vz), ux = Player.vx / sp, uz = Player.vz / sp, def = BENCH.cross, t2 = def.hits[1].t;
      const cx = Player.x + ux * sp * t2, cz = Player.z + uz * sp * t2, e = duel(cx - uz * 1.6 - Player.x, cz + ux * 1.6 - Player.z, 0);
      e.yaw = Math.atan2(cx - e.x, cz - e.z); const hp0 = Player.hp, p0 = Combat.stats.parries; e.startMelee(def); e.atk.locked = true;
      let pressT = null, tumbleAt = -1, pressed = -1, upAt = -1, hitSpeed = null; PB.S.render = film;
      for (let f = 0; f < 110; f++) {
        PB.keys({ fwd: tumbleAt < 0, dash: false }); const was = Player.state, spd = Math.hypot(Player.vx, Player.vz);
        PB.frame(() => `tumble_recover  ${Player.state}  ${Math.hypot(Player.vx, Player.vz).toFixed(1)} m/s  ${pressed >= 0 ? 'pressed ' + pressT.toFixed(3) + ' s in' : ''}  parried ${Combat.stats.parries - p0}`);
        if (Player.state === 'stumble' && was !== 'stumble' && tumbleAt < 0) { tumbleAt = f; hitSpeed = +spd.toFixed(2); }
        if (tumbleAt >= 0 && pressed < 0 && Player.state === 'stumble' && Player.stateT >= 0.2 - 1e-6) { Input.press('parry'); pressed = f; pressT = Player.stateT; }
        if (tumbleAt >= 0 && upAt < 0 && Player.state === 'free') upAt = f;
        log.push([f, Player.state, +Math.hypot(Player.vx, Player.vz).toFixed(2), Player.hp, Combat.stats.parries - p0, e.atk ? e.atk.next : '-', Player.J ? +(Player.J.hip.y - Player.y).toFixed(3) : null, Player.J ? +(Player.J.head.y - Player.y).toFixed(3) : null]);
      }
      PB.S.render = false;
      return { speedAtHit: hitSpeed, tumbled: tumbleAt >= 0, pressSInto: pressT == null ? null : +pressT.toFixed(3), parried: Combat.stats.parries - p0, hpLost: hp0 - Player.hp, upAtFrame: upAt, tumbleAtFrame: tumbleAt, stateAfter: Player.state, log: log.filter((q, i) => i % 3 === 0 || (tumbleAt >= 0 && Math.abs(q[0] - tumbleAt) < 30)) }; };
    // what of the duelist the play camera sees past her: her body's box on screen (her joints, the blade left out) against his head, both
    // shoulders and his blade's tip; each outside it (true) or not, and by how much (a share of the frame's half-width, + outside)
    const occl = (e) => { const c = R.camera, v = new THREE.Vector3(), pr = (j) => { v.set(j.x, j.y, j.z).project(c); return [v.x, v.y]; };
      const VJ = ['head', 'neck', 'shL', 'shR', 'elL', 'elR', 'haL', 'haR', 'hip', 'knL', 'knR', 'ftL', 'ftR'].map((k) => pr(Player.J[k]));
      const bx = [Math.min(...VJ.map((q) => q[0])), Math.max(...VJ.map((q) => q[0]))], by = [Math.min(...VJ.map((q) => q[1])), Math.max(...VJ.map((q) => q[1]))], o = {};
      for (const k of ['head', 'shL', 'shR', 'tip']) { const [x, y] = pr(e.J[k]); const m = Math.max(bx[0] - x, x - bx[1], (by[0] - y) * c.aspect, (y - by[1]) * c.aspect); o[k] = +m.toFixed(3); }
      o.clear = o.head > 0 && o.shL > 0 && o.shR > 0 && o.tip > 0; o.dist = +Math.hypot(e.x - Player.x, e.z - Player.z).toFixed(2); o.at = ['head', 'shL', 'shR', 'tip'].map((k) => pr(e.J[k]).map((n) => +n.toFixed(3))); o.box = [bx, by].map((q) => q.map((n) => +n.toFixed(3))); return o; };
    window.PB = { S, step, setup, keys, snap, blowAt, frame, key, sideCam, tumbleCross, grab, occl,
      async take() { const f = await Promise.all(S.frames), snd = S.sndFrames; S.frames = []; S.sndFrames = []; return { f, snd }; },
      // the logged calls replayed through the game's own graph and master, offline (Sound._renderTimeline), as the 1x clip's track
      async audio(snd) { Sound.init(); Settings.set('bakeSfx', false); Sound._deepOffline = true; let seed = 12345; const r0 = Math.random; Math.random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
        const ev = []; snd.forEach((calls, f) => { for (const [k, a] of calls) if (typeof Sound[k] === 'function') ev.push([f / 60 + 0.001, () => Sound[k](...a)]); });
        try { const o = await Sound._renderTimeline(ev, snd.length / 60 + 0.05), b = o.buf; return { rate: b.sampleRate, L: Array.from(b.getChannelData(0)), R: Array.from(b.getChannelData(1)), made: o.made, threw: o.threw, peak: o.peak, calls: snd.flatMap((c, f) => c.map(([k]) => f + ':' + k)) }; } finally { Math.random = r0; } } };
  }, { W, H });
  const wav = (file, L, R, rate) => { const n = L.length, b = Buffer.alloc(44 + n * 4); // (16-bit stereo, as dev/sound/dash-render.mjs writes it)
    b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
    b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
    for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); }
    fs.writeFileSync(file, b); };
  const save = async (name) => { const { f: fr, snd } = await page.evaluate(() => PB.take()); if (!fr.length || (FILMS && !FILMS.test(name))) return; const d = path.join(FILM, name); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
    fr.forEach((b, i) => fs.writeFileSync(path.join(d, String(i).padStart(4, '0') + '.jpg'), Buffer.from(b, 'base64')));
    const src = path.join(d, '%04d.jpg'), base = path.join(FILM, name);
    let a = null; if (snd.some((c) => c.length)) { a = await page.evaluate((snd) => PB.audio(snd), snd); wav(base + '.wav', a.L, a.R, a.rate); }
    await ff(['-framerate', '60', '-i', src, ...(a ? ['-i', base + '.wav', '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', base + '_1x.mp4']);
    await ff(['-framerate', '60', '-i', src, '-vf', 'setpts=4*PTS', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', base + '_0.25x.mp4']);
    const n = fr.length, every = Math.max(1, Math.ceil(n / 40)), rows = Math.ceil(Math.ceil(n / every) / 8);
    await ff(['-i', src, '-vf', `select='not(mod(n\\,${every}))',scale=320:-1,tile=8x${rows}`, '-frames:v', '1', '-q:v', '3', base + '_strip.jpg']);
    console.log('  film', name, n, 'frames, strip every', every, a ? `sound: ${a.made} calls, peak ${a.peak} dBFS, threw ${a.threw}` : 'no sound');
    if (a) fs.writeFileSync(base + '_sound.txt', a.calls.join('\n') + '\n'); };

  // ── the movement takes: station, keys by frame, the frame the press comes on (the blow 3 frames, 50 ms, later) ──
  const TAKES = {
    sprint: { st: 1, N: 210, plan: 'f >= 10 ? { fwd: 1, dash: f === 40 || f === 41 } : {}', ev: 170 },
    rush: { st: 1, N: 420, plan: '({ fwd: 1, dash: f === 70 || f === 71 || (f >= 100 && f < 360) })', ev: 'peak' },
    dash: { st: 1, N: 140, plan: '({ fwd: f >= 10, dash: f === 80 || f === 81 })', ev: 82 },
    slide: { st: 1, N: 200, plan: '({ fwd: f >= 10, dash: f === 40 || f === 41, slide: f >= 140 })', ev: 143 },
    air: { st: 1, N: 220, plan: '({ fwd: f >= 10, dash: f === 40 || f === 41, jump: f === 150 || f === 151 })', ev: 162 },
    wallrun: { st: 3, at: [34.25, -30], N: 200, plan: "({ fwd: f >= 5, dash: f === 20 || f === 21, jump: f === 80 || f === 81, right: f >= 72 && f < 140 })", ev: 'wallrun' },
  };
  const takeRun = (name, t, bench, ev, cls, film) => page.evaluate(async ({ name, t, bench, ev, cls, film }) => {
    const plan = new Function('f', 'return ' + t.plan); PB.setup(t.st, bench); if (t.at) { Player.x = t.at[0]; Player.z = t.at[1]; for (let i = 0; i < 10; i++) PB.step(); } const log = []; let blow = null, res = null;
    PB.S.render = film; PB.S.cam = film ? (() => { const P = Player, sp = Math.hypot(P.vx, P.vz), fx = sp > 0.5 ? P.vx / sp : Math.sin(P.yaw), fz = sp > 0.5 ? P.vz / sp : Math.cos(P.yaw); return { p: [P.x + fz * 3.9 - fx * 0.8, P.y + 1.2, P.z - fx * 3.9 - fz * 0.8], at: [P.x + fx * 0.5, P.y + 0.95, P.z + fz * 0.5], fov: 50 }; }) : null;
    for (let f = 0; f < t.N; f++) {
      if (ev >= 0 && f === ev) Input.press('parry');
      if (ev >= 0 && f === ev + 3) { blow = PB.blowAt(cls === 'heavy' ? 'heavy' : 'light', cls === 'heavy' ? 28 : 10); if (film) PB.S.snd = []; res = Combat.strike(blow); } // (its sound in the next frame's log: the strike is answered here, outside the step)
      PB.keys(plan(f));
      const keep = !film || (f >= ev - 25 && f < ev + 45);
      if (keep && film) PB.frame(() => `${name}  ${Variant.label('parry')}  ${Player.state}  ${Math.hypot(Player.vx, Player.vz).toFixed(1)} m/s  f${f - ev - 3}`); else PB.step();
      log.push(PB.snap(f));
    }
    PB.S.render = false; PB.S.cam = null;
    return { log, res, frozen: blow ? blow.src.frozen : null, hitstopSeen: Math.max(...log.map((q) => q.hs)) };
  }, { name, t, bench, ev, cls, film });
  const speed = {};
  if (WHAT.includes('speed') || WHAT.includes('film')) {
    for (const [name, t] of Object.entries(TAKES)) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue;
      const ctrl = await takeRun(name, t, true, -1, 'light', false);
      if (process.env.PROBE) { console.log(name, ctrl.log.filter((q, i) => i % 5 === 0).map((q) => `${q.f}:${q.state}:${q.sp.toFixed(1)}:${q.y.toFixed(1)}@${q.x},${q.z}`).join(' ')); continue; }
      let ev = t.ev;
      if (ev === 'peak') { const i = ctrl.log.findIndex((q) => q.f > 360 && q.sp >= 30); ev = i < 0 ? ctrl.log.reduce((b, q, j) => (q.sp > ctrl.log[b].sp ? j : b), 0) - 3 : i - 1; }
      if (ev === 'wallrun') { const i = ctrl.log.findIndex((q) => q.state === 'wallrun' && q.f > 75); ev = i < 0 ? -1 : i + 10; }
      if (ev < 0) { console.log(name, 'no event frame found', ctrl.log.slice(60, 140).map((q) => q.state + ':' + q.sp.toFixed(1)).join(' ')); continue; }
      speed[name] = { ev };
      for (const [cls, bench] of [['light', true], ['heavy', true], ['light', false]]) {
        if (!WHAT.includes('speed') && !bench) continue;
        const film = WHAT.includes('film') && bench && ['slide', 'wallrun', 'dash', 'air'].includes(name) && want(`deflect_over_${name}_${cls}`);
        const r = await takeRun(name, t, bench, ev, cls, film); if (film) await save(`deflect_over_${name}_${cls}`);
        const c0 = ctrl.log[ev + 2], hit = ev + 3, win = [];
        for (let k = hit; k <= Math.min(hit + 15, t.N - 1); k++) win.push([r.log[k], ctrl.log[k]]);
        const dvy = Math.max(...win.map(([a, b]) => Math.abs(a.vy - b.vy))), stopW = Math.max(...win.map(([a]) => a.hs)), stopC = Math.max(...win.map(([, b]) => b.hs));
        const loss = Math.max(...win.map(([a, b]) => (b.sp - a.sp) / Math.max(1e-3, b.sp))), dh = Math.max(...win.map(([a, b]) => Math.abs(Math.atan2(Math.sin(a.hd - b.hd), Math.cos(a.hd - b.hd)))));
        const row = { variant: bench ? 'Bench' : 'Shipped', cls, answer: r.res, state: c0.state, before: c0.sp, after: r.log[hit + 15]?.sp, ctrlAfter: ctrl.log[hit + 15]?.sp, worstLossPct: +(loss * 100).toFixed(2), headingDegMax: +(dh * 57.2958).toFixed(2), vyDiffMax: +dvy.toFixed(3), stateAfter: r.log[hit + 1]?.state, worldStop: stopW, worldStopNoBlow: stopC, attackerFrozen: r.frozen };
        speed[name][`${row.variant}_${cls}`] = row;
        console.log(name.padEnd(8), row.variant.padEnd(8), cls.padEnd(6), 'answer', String(row.answer).padEnd(8), 'in', row.state.padEnd(8), 'speed', row.before.toFixed(2), '->', String(row.after?.toFixed(2)), '(no blow', String(row.ctrlAfter?.toFixed(2)) + ')', 'worst loss', row.worstLossPct + '%', 'heading', row.headingDegMax + '°', 'vy diff', row.vyDiffMax, 'state after', row.stateAfter, 'world stop', row.worldStop, '(no blow', row.worldStopNoBlow + ')', 'attacker held', row.attackerFrozen);
      }
    }
    fs.writeFileSync(path.join(OUT, 'speed.json'), JSON.stringify(speed, null, 1));
  }

  // ── real input against the bench duelist (Station 10) ──
  if (WHAT.includes('input')) {
    const R_ = await page.evaluate(() => {
      const out = {};
      const fwd = () => [Math.sin(Player.yaw), Math.cos(Player.yaw)];
      const duel = (dx, dz, yaw) => { const e = Enemies.spawn('duelist', Player.x + dx, Player.z + dz, { spawn: 'walk' }); e.y = Player.y; e.vy = 0; e.toIdle(); e.cooldown = 99; e.yaw = yaw ?? Math.atan2(Player.x - e.x, Player.z - e.z); return e; };
      const contactF = (def) => Math.ceil(def.hits[0].t * 60 - 1e-6) - 1; // (the loop's index of the step that lands it: step i is at t = (i + 1) / 60)
      // a standing press n frames before the overhead lands (the duelist 2.2 m in front)
      const standing = (lead) => { PB.setup(9, true); const [fx, fz] = fwd(); const e = duel(fx * 2.2, fz * 2.2); const hp0 = Player.hp, p0 = Combat.stats.parries; e.startMelee(BENCH.overhead); e.atk.locked = true;
        const cf = contactF(BENCH.overhead); let f = 0; for (; f < cf + 12; f++) { if (f === cf - lead) Input.press('parry'); PB.step(); }
        return { pressMsEarly: Math.round(lead * 1000 / 60), parried: Combat.stats.parries - p0, hpLost: hp0 - Player.hp, duelist: e.state, bench: !!e.bench, hp: e.maxHp, rustLeftAtContact: null }; };
      out.early120 = standing(7); out.early50 = standing(3);
      out.tumble = PB.tumbleCross(false);
      // two blows landing together (two duelists, the same frame): one press catches one
      { PB.setup(9, true); const [fx, fz] = fwd(); const a = duel(fx * 2.1 + fz * 0.9, fz * 2.1 - fx * 0.9), b = duel(fx * 2.1 - fz * 0.9, fz * 2.1 + fx * 0.9); const hp0 = Player.hp, p0 = Combat.stats.parries; a.startMelee(BENCH.overhead); b.startMelee(BENCH.overhead); a.atk.locked = b.atk.locked = true;
        const cf = contactF(BENCH.overhead); for (let f = 0; f < cf + 12; f++) { if (f === cf - 3) Input.press('parry'); PB.step(); }
        out.overlap = { parried: Combat.stats.parries - p0, hpLost: hp0 - Player.hp, states: [a.state, b.state] }; }
      // the lockout: a press at nothing whiffs (its window runs out: the lockout, 280 ms), a press 100 ms after that (200 ms left), then a
      // press every 60 ms: the lockout still ends by 380 ms after the whiff; then a press 50 ms before the overhead lands deflects it
      { PB.setup(9, true); const [fx, fz] = fwd(); const e = duel(fx * 2.2, fz * 2.2); const hp0 = Player.hp, p0 = Combat.stats.parries, trace = [];
        Input.press('parry'); let whiffAt = null, f = 0, presses = [], endAt = null;
        for (; f < 120 && whiffAt == null; f++) { PB.step(); if (Player.rust > 0) whiffAt = Player.rustAt; }
        const rel = () => +(Time.real - whiffAt).toFixed(3);
        const lock0 = +Player.rust.toFixed(3); let next = whiffAt + 0.1, after100 = null;
        for (; f < 300 && endAt == null; f++) {
          let pr = null; if (Time.real >= next - 1e-6) { pr = { at: rel(), lockBefore: +Player.rust.toFixed(3) }; Input.press('parry'); next += 0.06; }
          PB.step(); trace.push([rel(), +Player.rust.toFixed(3)]);
          if (pr) { pr.lockAfterStep = +Player.rust.toFixed(3); presses.push(pr); if (after100 == null) after100 = Player.rust; } // (the press is read in the step it lands in)
          if (Player.rust <= 0 && Player.parryWin <= 0) endAt = rel();
        }
        // the presses stopped with the lockout; the overhead from here, pressed 50 ms (3 frames) before it lands
        { const [gx, gz] = fwd(); e.x = Player.x + gx * 2.2; e.z = Player.z + gz * 2.2; e.vx = e.vz = 0; e.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); } // (back in reach: it drifted while she pressed)
        e.cooldown = 99; e.startMelee(BENCH.overhead); e.atk.locked = true; const cf = contactF(BENCH.overhead);
        for (let g = 0; g < cf + 12; g++) { if (g === cf - 3) Input.press('parry'); PB.step(); }
        out.lockout = { firstLock: lock0, afterPress100ms: after100 == null ? null : +after100.toFixed(3), presses, lockoutEndedS: endAt, within380: endAt != null && endAt <= 0.38 + 1 / 60 + 1e-6, thenParried: Combat.stats.parries - p0, hpLost: hp0 - Player.hp, duelist: e.state, log: trace }; }
      // off camera: the duelist behind the camera never starts; in front, it does
      // (the camera turned away from the duelist after every step: the next step's think sees that camera)
      { PB.setup(9, true); const [fx, fz] = fwd(); const e = duel(fx * 2.2, fz * 2.2); e.cooldown = 0; let started = false, off = 0, onIn = 0;
        for (let f = 0; f < 120; f++) { const c = R.camera; c.lookAt(2 * c.position.x - e.x, c.position.y, 2 * c.position.z - e.z); c.updateMatrixWorld(true); if (!e.onCamera()) off++; e.vx = e.vz = 0; PB.step(); if (e.state === 'attack') started = true; }
        const away = started; e.atk = null; e.toIdle(); e.cooldown = 0; started = false;
        for (let f = 0; f < 120; f++) { if (e.onCamera()) onIn++; PB.step(); if (e.state === 'attack') started = true; }
        out.offCamera = { framesOffCamera: off, startedWhileCameraAway: away, framesOnCamera: onIn, startedInView: started }; }
      return out;
    });
    fs.writeFileSync(path.join(OUT, 'input.json'), JSON.stringify(R_, null, 1));
    for (const [k, v] of Object.entries(R_)) { const { log, ...rest } = v; console.log(k.padEnd(10), JSON.stringify(rest)); }
  }

  // ── pass 3 (the Tuning rows, the re-timed cross, the line): real presses against the cross at given times from each contact (a press lands
  // on the last step at or before its time, so it's never later than asked), what each blow did, the line she was shown, and the hold of
  // hits 2 and 3 measured on the duelist's own blade tip ──
  if (WHAT.includes('input3')) {
    const R_ = await page.evaluate(() => {
      const out = {}, fwd = () => [Math.sin(Player.yaw), Math.cos(Player.yaw)];
      const duel = () => { const [fx, fz] = fwd(); const e = Enemies.spawn('duelist', Player.x + fx * 2.2, Player.z + fz * 2.2, { spawn: 'walk' }); e.y = Player.y; e.vy = 0; e.toIdle(); e.cooldown = 99; e.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); return e; };
      const log = []; const wrap = (k) => { const o = Combat[k]; Combat[k] = function (s, ...a) { log.push({ k, at: Time.real }); return o.call(this, s, ...a); }; return () => { Combat[k] = o; }; };
      // offs: per hit, seconds from its contact, or a list of them (null: no press); every: also a press every this many seconds from the
      // attack's start; the contacts are read where the duelist resolves each blow
      const run = (atk, offs, every) => {
        PB.setup(9, true); const e = duel(); for (let i = 0; i < 10; i++) PB.step(); { const [fx, fz] = fwd(); e.x = Player.x + fx * 2.2; e.z = Player.z + fz * 2.2; e.vx = e.vz = 0; e.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); }
        log.length = 0; const un = [wrap('parry'), wrap('hit')], notes = [], presses = [], contacts = [], seen = new Set(); const hp0 = Player.hp, r0 = e.resolveHit, at = []; e.resolveHit = function (...a) { contacts.push(Time.real); at.push({ dist: +Math.hypot(e.x - Player.x, e.z - Player.z).toFixed(2), her: Player.state }); return r0.apply(this, a); };
        const def = BENCH[atk]; e.startMelee(def); e.atk.locked = true; const want = []; const after = []; def.hits.forEach((h, i) => { for (const o of [].concat(offs[i] ?? [])) if (typeof o === 'object') after.push({ hit: i, f: o.f }); else want.push({ hit: i, T: h.t + o }); }); // ({ f }: f frames after the contact)
        let t0 = Time.real, nextMash = 0;
        for (let f = 0; f < Math.ceil((def.end + 0.4) * 60); f++) {
          let press = false;
          if (e.atk) for (const w of want) if (!w.done && e.atk.t + 2 / 60 > w.T + 1e-6) { w.done = true; press = true; presses.push({ hit: w.hit, at: Time.real + 1 / 60 }); }
          if (every && Time.real + 1 / 60 - t0 >= nextMash - 1e-6 && Time.real - t0 < def.end) { press = true; presses.push({ mash: true, at: Time.real + 1 / 60 }); nextMash += every; }
          for (const w of after) if (!w.done && contacts.length > w.hit && Math.round((Time.real + 1 / 60 - contacts[w.hit]) * 60) >= w.f) { w.done = true; press = true; presses.push({ hit: w.hit, at: Time.real + 1 / 60 }); }
          if (press) Input.press('parry');
          PB.step();
          for (const n of HUD.notes) if (n.bench && !seen.has(n)) { seen.add(n); notes.push({ at: +(Time.real - (contacts[0] ?? Time.real)).toFixed(3), text: n.text }); }
        }
        un.forEach((u) => u()); e.resolveHit = r0;
        const hits = def.hits.map((h, i) => { const c = contacts[i], nx = contacts[i + 1] ?? 1e9, pr = presses.filter((p) => p.hit === i).map((p) => Math.round((p.at - c) * 1000));
          const ev = c == null ? null : log.find((q) => q.at >= c - 1e-6 && q.at < c + 0.25 && q.at < nx); return { hit: i + 1, ...at[i], pressMsFromContact: pr.length ? pr : null, result: ev ? (ev.k === 'parry' ? 'deflected' : 'taken') : 'none' }; });
        return { atk, gapsMs: contacts.slice(1).map((c, i) => +((c - contacts[i]) * 1000).toFixed(1)), hits, hpLost: hp0 - Player.hp, notes, mashPresses: presses.filter((p) => p.mash).length };
      };
      const T = Tune.get.bind(Tune), d = { early: T('benchEarly'), late: T('benchLate'), lockout: T('benchLockout'), pace: T('benchPace') }; out.defaults = d;
      const mid = -((d.early - d.late) / 2) / 1000; // (the middle of [-early, +late])
      out.mid = run('cross', [mid, mid, mid]);
      out.snowball = run('cross', [mid, -(d.early + 150) / 1000, mid]);
      out.late67 = run('cross', [{ f: 4 }, { f: 4 }, { f: 4 }]); out.late83 = run('cross', [{ f: 5 }, { f: 5 }, { f: 5 }]); out.late100 = run('cross', [{ f: 6 }, null, null]); // (presses 4 and 5 frames after each contact: 67 and 83 ms)
      out.doubleTap = run('cross', [[mid - 0.03, mid + 0.03], [mid - 0.03, mid + 0.03], [mid - 0.03, mid + 0.03]]); // (two presses 60 ms apart inside each window)
      out.mash150 = run('cross', [], 0.15); // (a press every 150 ms from the attack's start to its end)
      // five crosses, every blow deflected: the contact-to-contact gaps
      out.repeat = []; for (let k = 0; k < 5; k++) out.repeat.push(run('cross', [mid, mid, mid]).gapsMs); out.repeatTaken = run('cross', []).gapsMs; // (and one with every blow taken)
      // the lockout: a press at nothing, a press 100 ms after the whiff, then one every 60 ms for 300 ms: each starts it over; it ends one lockout after the last
      { PB.setup(9, true); const e = duel(); Input.press('parry'); let whiffAt = null, f = 0, endAt = null, last = null; const presses = [];
        for (; f < 120 && whiffAt == null; f++) { PB.step(); if (Player.rust > 0) whiffAt = Player.rustAt; }
        const rel = () => +(Time.real - whiffAt).toFixed(3), first = +Player.rust.toFixed(3); let next = whiffAt + 0.1;
        for (; f < 300 && endAt == null; f++) { let pr = null; if (Time.real >= next - 1e-6 && Time.real - whiffAt < 0.4) { pr = { at: rel(), before: +Player.rust.toFixed(3) }; Input.press('parry'); next += 0.06; }
          PB.step(); if (pr) { pr.after = +Player.rust.toFixed(3); presses.push(pr); last = pr.at; } if (Player.rust <= 0 && Player.parryWin <= 0) endAt = rel(); }
        out.lockout = { lockout: d.lockout / 1000, firstLock: first, presses, lastPressAt: last, endedS: endAt, expectEnd: +(last + d.lockout / 1000).toFixed(3) };
        e.alive = false; }
      // a slider moves the result: the overhead pressed 100 ms before contact with the clean window at 130 ms, then at 60 ms
      out.slider = { at130: run('overhead', [-0.1]).hits[0] }; Tune.set('benchEarly', 60); out.slider.at60 = run('overhead', [-0.1]).hits[0]; Tune.set('benchEarly', d.early);
      // the pace slider: the cross's contacts at 0.6 and 2 (the release never stretched)
      out.pace = {}; for (const p of [0.6, 2]) { Tune.set('benchPace', p); const c = BENCH.cross; out.pace[p] = { contacts: c.hits.map((h) => +h.t.toFixed(3)), rel: c.hits.map((h) => h.rel), holdMs: c.hits.map((h) => h.hold ? Math.round((h.hold[1] - h.hold[0]) * 1000) : null) }; } Tune.set('benchPace', d.pace);
      // the hold of hits 2 and 3 on the blade tip: frames from the apex key to the release where the tip moves under 0.6 m/s
      { PB.setup(9, true); const e = duel(); const def = BENCH.cross; e.startMelee(def); e.atk.locked = true; const tr = []; let prev = null;
        for (let f = 0; f < Math.ceil(def.end * 60); f++) { PB.step(); if (!e.atk) break; const t = e.J.tip, p = [t.x - e.x, t.y, t.z - e.z]; tr.push({ t: e.atk.t, v: prev ? Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]) * 60 : 0 }); prev = p; }
        out.hold = def.hits.slice(1).map((h, i) => { const [a, b] = h.hold, fr = tr.filter((q) => q.t > a + 1e-6 && q.t <= b + 1e-6); return { hit: i + 2, holdMs: Math.round((b - a) * 1000), framesAt60: fr.length, stillFrames: fr.filter((q) => q.v < 0.6).length, maxTipMps: +Math.max(...fr.map((q) => q.v)).toFixed(2) }; }); }
      return out;
    });
    fs.writeFileSync(path.join(OUT, 'input3.json'), JSON.stringify(R_, null, 1));
    for (const [k, v] of Object.entries(R_)) console.log(k.padEnd(10), JSON.stringify(v));
  }

  // ── pose: her deflect at a sprint seen close from three cameras (front three-quarter, side, above-behind), frames 0..10 after the blow,
  // for each weight and side: one sheet per case, <out>/pose_<weight>_<side>.jpg ──
  if (WHAT.includes('pose')) {
    for (const cls of ['light', 'heavy']) for (const side of [1, -1]) {
      const shots = await page.evaluate(async ({ cls, side }) => {
        PB.setup(1, true); const out = [];
        for (let f = 0; f < 171; f++) { PB.keys(f >= 10 ? { fwd: 1, dash: f === 40 || f === 41 } : {}); if (f === 167) Input.press('parry');
          if (f === 170) { const b = PB.blowAt(cls, 10); if (side < 0) { const fx = Math.sin(Player.yaw), fz = Math.cos(Player.yaw); for (const k of ['', 'f']) { const X = k + 'x', Z = k + 'z'; const dx = b[X] - Player.x, dz = b[Z] - Player.z, lat = dx * -fz + dz * fx; b[X] -= 2 * lat * -fz; b[Z] -= 2 * lat * fx; } } Combat.strike(b); }
          PB.step(); }
        const cams = [[2.6, 0.7, 1.4], [0, 3.2, 1.3], [-2.4, 0.8, 2.6]]; // (along, to her right, up) from her
        for (let g = 0; g <= 10; g++) { // (f+0: the step the blow was answered in)
          for (const [a, r, u] of cams) { PB.S.cam = () => { const P = Player, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = -fz, rz = fx; return { p: [P.x + fx * a + rx * r, P.y + u, P.z + fz * a + rz * r], at: [P.x + fx * 0.3, P.y + 1.0, P.z + fz * 0.3], fov: 46 }; }; PB.S.render = true; PB.S.frames.push(PB.grab(`${cls} side ${side} f+${g}`)); }
          PB.S.render = false; PB.step(); }
        PB.S.cam = null; const r = await PB.take(); return r.f; }, { cls, side });
      const d = path.join(OUT, 'pose_tmp'); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
      shots.forEach((b, i) => fs.writeFileSync(path.join(d, String(i).padStart(4, '0') + '.jpg'), Buffer.from(b, 'base64')));
      await ff(['-i', path.join(d, '%04d.jpg'), '-vf', 'crop=520:520:220:10,scale=240:-1,tile=6x6', '-frames:v', '1', '-q:v', '3', path.join(OUT, `pose_${cls}_${side > 0 ? 'right' : 'left'}.jpg`)]);
      console.log('pose', cls, side);
    }
  }

  // ── the throw-down: a miss in each speed take (the same blow at her side, no press), from the play camera and riding alongside ──
  if (WHAT.includes('film') || WHAT.includes('tumble')) {
    for (const [name, take] of [['sprint', 'sprint'], ['rush', 'rush'], ['air', 'air'], ['wallrun', 'wallrun']]) {
      const ev = speed[take]?.ev; if (ev == null) { console.log('tumble', name, 'needs the speed take\'s frame (run with film)'); continue; }
      for (const view of ['play', 'side']) {
        if (!want(`tumble_${name}_${view}`)) continue;
        const r = await page.evaluate(({ name, t, ev, view }) => {
          const plan = new Function('f', 'return ' + t.plan); PB.setup(t.st, true); if (t.at) { Player.x = t.at[0]; Player.z = t.at[1]; for (let i = 0; i < 10; i++) PB.step(); }
          PB.S.cam = view === 'side' ? PB.sideCam : null; let hitAt = -1, sp0 = null, upAt = -1, hp0 = Player.hp, at = null; const sk = [], joints = [];
          for (let f = 0; f < ev + 110 && f < t.N + 110; f++) {
            if (f === ev + 3) { sp0 = +Math.hypot(Player.vx, Player.vz).toFixed(2); at = { state: Player.state, onGround: Player.onGround, y: +Player.y.toFixed(2) }; if (f >= ev - 25) PB.S.snd = []; Combat.strike(PB.blowAt('light', 10)); }
            PB.keys(hitAt >= 0 ? {} : plan(f)); PB.S.render = f >= ev - 25;
            if (PB.S.render) PB.frame(() => `tumble_${name}  ${view}  ${Player.state}  ${Math.hypot(Player.vx, Player.vz).toFixed(1)} m/s  f${f - ev - 3}`); else PB.step();
            if (hitAt < 0 && Player.state === 'stumble') hitAt = f; if (hitAt >= 0 && upAt < 0 && Player.state !== 'stumble') upAt = f;
            if (hitAt >= 0) sk.push(+Math.hypot(Player.vx, Player.vz).toFixed(2));
            if (hitAt >= 0 && (upAt < 0 || f < upAt + 12) && Player.J) { const J = Player.J, gy = World.groundAt(Player.x, Player.z, Player.y + 0.5), ks = ['head', 'neck', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'hip', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL', 'tip'];
              let lo = 9, low = ''; for (const k2 of ks) if (J[k2].y - gy < lo) { lo = J[k2].y - gy; low = k2; }
              joints.push({ f: f - hitAt, state: Player.state, sp: +Math.hypot(Player.vx, Player.vz).toFixed(2), air: !Player.onGround, hip: +(J.hip.y - gy).toFixed(3), head: +(J.head.y - gy).toFixed(3), headFwd: +((J.head.x - J.hip.x) * Math.sin(Player.yaw) + (J.head.z - J.hip.z) * Math.cos(Player.yaw)).toFixed(3), lowest: +lo.toFixed(3), lowJoint: low }); }
          }
          PB.S.render = false; PB.S.cam = null;
          const sl = joints.filter((q) => q.state === 'stumble' && !q.air); return { joints, gate: { frames: joints.length, belowFloor: joints.filter((q) => q.lowest < -0.01).length, lowestM: Math.min(...joints.map((q) => q.lowest)), skidFrames: sl.length, hipUnder045: sl.filter((q) => q.hip < 0.45).length, hipMin: Math.min(...sl.map((q) => q.hip)), headMin: Math.min(...sl.map((q) => q.head)), headMax: Math.max(...sl.map((q) => q.head)) }, speedAtMiss: sp0, atMiss: at, thrown: hitAt >= 0, skidStart: sk[1], groundS: upAt < 0 ? null : +((upAt - hitAt) / 60).toFixed(3), hpLost: hp0 - Player.hp, camDist: +Cam.dist.toFixed(2) };
        }, { name, t: TAKES[take], ev, view });
        await save(`tumble_${name}_${view}`); if (view === 'side') fs.writeFileSync(path.join(OUT, `tumble_${name}.json`), JSON.stringify(r, null, 1)); { const { joints, ...rest } = r; console.log('  ', name, view, JSON.stringify(rest)); }
      }
    }
  }

  // ── a whole exchange as a player sees it (play camera, Station 10): she answers every blow 50 ms early, then cuts twice in the
  // opening; the same two attacks under Shipped (today's glint and rules) beside it. And the throw-down's recovery against the cross ──
  if (WHAT.includes('film') || WHAT.includes('exchange')) {
    for (const [name, atk, bench] of [['exchange_cross', 'cross', true], ['exchange_overhead', 'overhead', true], ['shipped_cross', 'cross', false], ['shipped_overhead', 'overhead', false]]) {
      if (!want(name)) continue;
      const r = await page.evaluate(({ name, atk, bench, side }) => {
        PB.setup(9, bench); const fx = Math.sin(Player.yaw), fz = Math.cos(Player.yaw);
        const e = Enemies.spawn('duelist', Player.x + fx * 2.6, Player.z + fz * 2.6, { spawn: 'walk' }); e.y = Player.y; e.toIdle(); e.cooldown = 99; e.yaw = Player.yaw + Math.PI; for (let i = 0; i < 20; i++) PB.step();
        e.x = Player.x + fx * 2.2; e.z = Player.z + fz * 2.2; e.vx = e.vz = 0; e.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); // (back in reach: it drifts while it settles)
        Cam.yaw = Player.yaw + Math.PI; for (let i = 0; i < 30; i++) PB.step(); e.x = Player.x + fx * 2.2; e.z = Player.z + fz * 2.2; e.vx = e.vz = 0; // (the play camera behind her, facing him, as a player fights him: settled)
        const def = BENCH[atk], press = new Set(def.hits.map((h) => Math.ceil(h.t * 60 - 1e-6) - 4)), pressed = new Set(), last = Math.ceil(def.hits[def.hits.length - 1].t * 60);
        if (side) { const m = () => [(Player.x + e.x) / 2, (Player.z + e.z) / 2]; PB.S.cam = () => { const [mx, mz] = m(); return { p: [mx + fz * 6.5, Player.y + 1.5, mz - fx * 6.5], at: [mx, Player.y + 1.1, mz], fov: 44 }; }; } // (EXCAM=side: a side camera on the two of them, for a look at the poses)
        const hp0 = Player.hp, ehp0 = e.hp, p0 = Combat.stats.parries, cuts = []; let opened = -1, openFor = 0, cutsIn = 0, openEnd = -1, o0 = null; const trace = [], hits = []; PB.S.render = true;
        e.startMelee(def); e.atk.locked = true;
        const N = last + 120;
        for (let f = 0; f < N; f++) {
          const j = e.atk ? Math.round(e.atk.t * 60) : -1; if (press.has(j) && !pressed.has(j)) { pressed.add(j); Input.press('parry'); }
          const dE = Math.hypot(e.x - Player.x, e.z - Player.z);
          if (opened >= 0 && cuts.length < 2 && f >= opened + 4 && dE < 2.6 && f - (cuts[cuts.length - 1] ?? -99) >= 16) { PB.key('attack', true); cuts.push(f); } else if (cuts.includes(f - 2)) PB.key('attack', false);
          if (opened >= 0) PB.keys({ fwd: cuts.length < 2 && f < opened + 60 && dE > 1.9 }); // (in close for two cuts while it's open, then still)
          const eh = e.hp; PB.frame(() => `${name}  ${Variant.label('parry')}  duelist ${e.state}${e.atk ? ' t=' + e.atk.t.toFixed(2) : ''}  HP ${Math.round(e.hp)}  her HP ${Player.hp}`);
          if (opened >= 0 && e.hp < eh && f <= opened + 60) cutsIn++;
          if (opened < 0 && !e.atk && f > 10) { opened = f; o0 = [e.x, e.z]; }
          if (opened >= 0) { trace.push({ f: f - opened, state: e.state, knock: +Math.hypot(e.x - o0[0], e.z - o0[1]).toFixed(3), dist: +Math.hypot(e.x - Player.x, e.z - Player.z).toFixed(3), hp: Math.round(e.hp), cut: cuts.includes(f) }); if (e.hp < eh) hits.push(f - opened); } if (opened >= 0 && openEnd < 0) { if (e.state === 'stagger') openFor++; if (!/^(stagger|hitstun|hurt)$/.test(e.state)) openEnd = f; }
        }
        PB.key('attack', false); PB.keys({}); PB.S.render = false; PB.S.cam = null;
        const stag = trace.filter((q) => q.state === 'stagger'); const pre = trace.filter((q) => hits.length ? q.f < hits[0] : true); return { knockbackM: pre.length ? Math.max(...pre.map((q) => q.knock)) : null, knockbackWithCutsM: stag.length ? Math.max(...stag.map((q) => q.knock)) : null, distAtCuts: trace.filter((q) => q.cut).map((q) => q.dist), cutHitFrames: hits, trace, parried: Combat.stats.parries - p0, blows: def.hits.length, herHpLost: hp0 - Player.hp, duelistHpLost: Math.round(ehp0 - e.hp), cutsLanded: cutsIn, cutFrames: cuts.map((c) => c - opened), staggerS: +(openFor / 60).toFixed(2), cannotActS: openEnd < 0 ? null : +((openEnd - opened) / 60).toFixed(2), stateAfterOpening: e.state, camDist: +Cam.dist.toFixed(2), duelistDist: +Math.hypot(e.x - Player.x, e.z - Player.z).toFixed(2) };
      }, { name, atk, bench, side: process.env.EXCAM === 'side' });
      await save(name + (process.env.EXCAM === 'side' ? '_side' : '')); fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(r, null, 1)); { const { trace, ...rest } = r; console.log('  ', name, JSON.stringify(rest)); }
    }
    // tumble_recover: the input test's sprint past the cross, filmed: hit 2 throws her down, a press 0.20 s in, hit 3 deflected, up
    for (const view of ['play', 'side']) {
      if (!want(`tumble_recover_${view}`)) continue;
      const r = await page.evaluate(({ view }) => { PB.S.cam = view === 'side' ? PB.sideCam : null; const o = PB.tumbleCross(true); PB.S.render = false; PB.S.cam = null; const { log, ...rest } = o; return rest; }, { view });
      await save(`tumble_recover_${view}`); console.log('  recover', view, JSON.stringify(r));
    }
  }

  // ── the telegraphs, filmed from the side, and the blade's reach at the apex ──
  if (WHAT.includes('film')) {
    for (const [atk, view] of [['cross', 'side'], ['overhead', 'side'], ['cross', 'play'], ['overhead', 'play']]) {
      if (!want(`telegraph_${atk}_${view}`)) continue;
      const m = await page.evaluate(async ({ atk, view }) => {
        PB.setup(9, true); const fx = Math.sin(Player.yaw), fz = Math.cos(Player.yaw); // (in front of her, the way the camera looks)
        const e = Enemies.spawn('duelist', Player.x + fx * 2.6, Player.z + fz * 2.6, { spawn: 'walk' }); e.y = Player.y; e.toIdle(); e.cooldown = 99; e.yaw = Player.yaw + Math.PI; for (let i = 0; i < 20; i++) PB.step();
        e.x = Player.x + fx * 2.2; e.z = Player.z + fz * 2.2; e.vx = e.vz = 0; e.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); // (back in reach: it drifts while it settles)
        Cam.yaw = Player.yaw + Math.PI; for (let i = 0; i < 30; i++) PB.step(); e.x = Player.x + fx * 2.2; e.z = Player.z + fz * 2.2; e.vx = e.vz = 0; // (the play camera behind her, facing him, as a player fights him: settled)
        const mx = Player.x + fx * 1.3, mz = Player.z + fz * 1.3, press = new Set(BENCH[atk].hits.map((h) => Math.ceil(h.t * 60 - 1e-6) - 4)), pressed = new Set(); // (she answers each blow, pressed 50 ms early: the film shows the deflect and the opening too)
        PB.S.cam = view === 'side' ? () => ({ p: [mx + fz * 7.6, Player.y + 1.6, mz - fx * 7.6], at: [mx, Player.y + 1.35, mz], fov: 44 }) : null; PB.S.render = true;
        const def = BENCH[atk]; e.startMelee(def); e.atk.locked = true; const reach = [], occ = [], occAll = [];
        const tor = () => { const J = e.J, a = J.hip, b = J.neck, t = J.tip, abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, L2 = abx * abx + aby * aby + abz * abz, u = Math.max(0, Math.min(1, ((t.x - a.x) * abx + (t.y - a.y) * aby + (t.z - a.z) * abz) / L2)); return Math.hypot(t.x - a.x - abx * u, t.y - a.y - aby * u, t.z - a.z - abz * u); };
        const N = Math.ceil((def.end + 0.2) * 60);
        for (let f = 0, k = 0; f < N; f++) { const t = e.atk ? e.atk.t : -1; { const j = e.atk ? Math.round(e.atk.t * 60) : -1; if (press.has(j) && !pressed.has(j)) { pressed.add(j); Input.press('parry'); } } PB.frame(() => !e.atk ? `${atk}  after: duelist ${e.state}` : `${atk}  t=${t.toFixed(3)}s  ${t < def.hits[0].t - def.hits[0].rel - (def.hits[0].ap ? 0 : 0) ? (t < (def.hits[0].ap || 0) ? 'setup' : 'apex hold') : 'release / string'}`); if (e.J && e.atk) reach.push([+e.atk.t.toFixed(3), +tor().toFixed(3)]);
          if (view === 'play' && e.atk) { const tt = e.atk.t, apx = (h) => h.ap ?? h.t - h.st + E_CLIPS[h.clip].keys[0].t, warn = def.hits.some((h) => tt >= apx(h) - 1e-6 && tt <= h.t - h.rel + 1e-6), any = def.hits.some((h) => tt >= h.t - h.st && tt <= h.t - h.rel); if (warn) occ.push({ t: +tt.toFixed(3), ...PB.occl(e) }); else if (any) occAll.push({ t: +tt.toFixed(3), ...PB.occl(e) }); } } // (the warning: each blow's apex held, from its apex key to its release; occAll: its setup's first frames, coming out of the last blow)
        PB.S.render = false; PB.S.cam = null; const h0 = def.hits[0], apexT = [h0.ap, h0.t - h0.rel];
        const inHold = reach.filter((q) => q[0] >= apexT[0] && q[0] <= apexT[1]).map((q) => q[1]);
        return { apexTimes: apexT, tipOutsideTorsoM: { min: Math.min(...inHold), max: Math.max(...inHold) }, contact: def.hits.map((h) => h.t), occlusion: occ.length ? { frames: occ.length, allClear: occ.filter((q) => q.clear).length, worst: Object.fromEntries(['head', 'shL', 'shR', 'tip'].map((k) => [k, Math.min(...occ.map((q) => q[k]))])), camLateral: +(Cam.benchLat || 0).toFixed(2), camDist: +Cam.dist.toFixed(2), setupFrames: { frames: occAll.length, allClear: occAll.filter((q) => q.clear).length }, perFrame: occ, setupPerFrame: occAll } : null };
      }, { atk, view });
      await save(`telegraph_${atk}_${view}`); { const { occlusion, ...rest } = m; console.log(atk, view, JSON.stringify(rest), occlusion ? 'occlusion ' + JSON.stringify({ ...occlusion, perFrame: undefined, setupPerFrame: undefined }) : ''); } if (view === 'side') fs.writeFileSync(path.join(OUT, `telegraph_${atk}.json`), JSON.stringify(m, null, 1)); else fs.writeFileSync(path.join(OUT, `occlusion_${atk}.json`), JSON.stringify(m.occlusion, null, 1));
    }
  }
  console.log('gpu', gpu.devices[0].deviceString, 'errors', errs.length, errs.slice(0, 6));
} finally { await run.close(); }
