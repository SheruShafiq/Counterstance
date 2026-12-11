// The parry bench's proofs (Variant 'parry' B, 2026-12-11) on the RTX 4090: node dev/tools/parry-bench.mjs [speed,input,film] [--out dir]
//   speed: a clean deflect in sprint, rush, dash, slide, wall run and air against the same take with no blow (speed and heading after it)
//   input: real presses (Input.press) against the bench duelist's real blows: 120 ms early, 50 ms early, a miss at speed and a parry 0.20 s
//          into the tumble, one press on two overlapping blows, and the duelist holding its blow while off camera
//   film:  MP4s (1x, 0.25x) and dense strips of both telegraphs and of the deflect over slide, wall run, dash and air; the blade's reach at apex
// env: BASE=<commit> serves the bench's files from that commit (Shipped's before), ONLY=take,take limits the movement takes.
// Output: scratch/parry_bench (speed.json, input.json, film/*.mp4, film/*_strip.jpg). Dirty js files that aren't the bench's are served from HEAD.
import { open, ROOT, SOFTWARE } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { spawn, execFileSync } from 'node:child_process';
if (SOFTWARE) throw Error('A hardware adapter is required');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i < 0 ? d : argv[i + 1]; };
const WHAT = (argv.find((a, i) => !a.startsWith('--') && !(i && argv[i - 1].startsWith('--'))) || 'speed,input,film').split(',');
const OUT = path.resolve(ROOT, opt('--out', path.join('scratch', 'parry_bench'))), FILM = path.join(OUT, 'film'); fs.mkdirSync(FILM, { recursive: true });
const MINE = ['js/variant.js', 'js/combat.js', 'js/player.js', 'js/movement.js', 'js/deflect.js', 'js/veemove.js', 'js/vee.js', 'js/enemies.js', 'js/audio.js', 'js/playground.js'];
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
    const frame = (txt) => { step(); if (S.render) S.frames.push(grab(txt())); };
    window.PB = { S, step, setup, keys, snap, blowAt, frame, key,
      async take() { const f = await Promise.all(S.frames); S.frames = []; return f; } };
  }, { W, H });
  const save = async (name) => { const fr = await page.evaluate(() => PB.take()); if (!fr.length) return; const d = path.join(FILM, name); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
    fr.forEach((b, i) => fs.writeFileSync(path.join(d, String(i).padStart(4, '0') + '.jpg'), Buffer.from(b, 'base64')));
    const src = path.join(d, '%04d.jpg'), base = path.join(FILM, name);
    await ff(['-framerate', '60', '-i', src, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', base + '_1x.mp4']);
    await ff(['-framerate', '60', '-i', src, '-vf', 'setpts=4*PTS', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', base + '_0.25x.mp4']);
    const n = fr.length, every = Math.max(1, Math.ceil(n / 40)), rows = Math.ceil(Math.ceil(n / every) / 8);
    await ff(['-i', src, '-vf', `select='not(mod(n\\,${every}))',scale=320:-1,tile=8x${rows}`, '-frames:v', '1', '-q:v', '3', base + '_strip.jpg']);
    console.log('  film', name, n, 'frames, strip every', every); };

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
      if (ev >= 0 && f === ev + 3) { blow = PB.blowAt(cls === 'heavy' ? 'heavy' : 'light', cls === 'heavy' ? 28 : 10); res = Combat.strike(blow); }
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
        const film = WHAT.includes('film') && bench && ['slide', 'wallrun', 'dash', 'air'].includes(name);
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
      // sprint past the cross: hit 1 short of her, hit 2 lands as she passes (a miss at speed: thrown down), a press 0.20 s into the tumble, hit 3 deflected
      { PB.setup(9, true); Player.yaw = Math.PI / 2; Player.x = -95 - 12; Player.z = 0; const log = [];
        for (let f = 0; f < 150; f++) { PB.keys({ fwd: f >= 2, dash: f === 20 || f === 21 }); PB.step(); }
        const sp = Math.hypot(Player.vx, Player.vz), ux = Player.vx / sp, uz = Player.vz / sp, def = BENCH.cross, t2 = def.hits[1].t;
        const cx = Player.x + ux * sp * t2, cz = Player.z + uz * sp * t2, e = duel(cx - uz * 1.6 - Player.x, cz + ux * 1.6 - Player.z, Math.atan2(uz, -ux) + Math.PI);
        e.yaw = Math.atan2(cx - e.x, cz - e.z); const hp0 = Player.hp, p0 = Combat.stats.parries; e.startMelee(def); e.atk.locked = true;
        let pressT = null, tumbleAt = -1, pressed = -1, upAt = -1, hitSpeed = null, t0 = Time.real;
        for (let f = 0; f < 110; f++) {
          PB.keys({ fwd: tumbleAt < 0, dash: false }); const was = Player.state, spd = Math.hypot(Player.vx, Player.vz); PB.step();
          if (Player.state === 'stumble' && was !== 'stumble' && tumbleAt < 0) { tumbleAt = f; hitSpeed = +spd.toFixed(2); }
          if (tumbleAt >= 0 && pressed < 0 && Player.state === 'stumble' && Player.stateT >= 0.2 - 1e-6) { Input.press('parry'); pressed = f; pressT = Player.stateT; }
          if (tumbleAt >= 0 && upAt < 0 && Player.state === 'free') upAt = f;
          log.push([f, Player.state, +Math.hypot(Player.vx, Player.vz).toFixed(2), Player.hp, Combat.stats.parries - p0, e.atk ? e.atk.next : '-']);
        }
        out.tumble = { speedAtHit: hitSpeed, tumbled: tumbleAt >= 0, pressSInto: pressT == null ? null : +pressT.toFixed(3), parried: Combat.stats.parries - p0, hpLost: hp0 - Player.hp, upAtFrame: upAt, tumbleAtFrame: tumbleAt, stateAfter: Player.state, log: log.filter((q, i) => i % 3 === 0 || (tumbleAt >= 0 && Math.abs(q[0] - tumbleAt) < 30)) };
      }
      // two blows landing together (two duelists, the same frame): one press catches one
      { PB.setup(9, true); const [fx, fz] = fwd(); const a = duel(fx * 2.1 + fz * 0.9, fz * 2.1 - fx * 0.9), b = duel(fx * 2.1 - fz * 0.9, fz * 2.1 + fx * 0.9); const hp0 = Player.hp, p0 = Combat.stats.parries; a.startMelee(BENCH.overhead); b.startMelee(BENCH.overhead); a.atk.locked = b.atk.locked = true;
        const cf = contactF(BENCH.overhead); for (let f = 0; f < cf + 12; f++) { if (f === cf - 3) Input.press('parry'); PB.step(); }
        out.overlap = { parried: Combat.stats.parries - p0, hpLost: hp0 - Player.hp, states: [a.state, b.state] }; }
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

  // ── the telegraphs, filmed from the side, and the blade's reach at the apex ──
  if (WHAT.includes('film')) {
    for (const [atk, view] of [['cross', 'side'], ['overhead', 'side'], ['cross', 'play'], ['overhead', 'play']]) {
      const m = await page.evaluate(async ({ atk, view }) => {
        PB.setup(9, true); const fx = Math.sin(Player.yaw), fz = Math.cos(Player.yaw); // (in front of her, the way the camera looks)
        const e = Enemies.spawn('duelist', Player.x + fx * 2.6, Player.z + fz * 2.6, { spawn: 'walk' }); e.y = Player.y; e.toIdle(); e.cooldown = 99; e.yaw = Player.yaw + Math.PI; for (let i = 0; i < 20; i++) PB.step();
        const mx = Player.x + fx * 1.3, mz = Player.z + fz * 1.3, press = new Set(BENCH[atk].hits.map((h) => Math.ceil(h.t * 60 - 1e-6) - 4)), pressed = new Set(); // (she answers each blow, pressed 50 ms early: the film shows the deflect and the opening too)
        PB.S.cam = view === 'side' ? () => ({ p: [mx + fz * 7.6, Player.y + 1.6, mz - fx * 7.6], at: [mx, Player.y + 1.35, mz], fov: 44 }) : null; PB.S.render = true;
        const def = BENCH[atk]; e.startMelee(def); e.atk.locked = true; const reach = [];
        const tor = () => { const J = e.J, a = J.hip, b = J.neck, t = J.tip, abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, L2 = abx * abx + aby * aby + abz * abz, u = Math.max(0, Math.min(1, ((t.x - a.x) * abx + (t.y - a.y) * aby + (t.z - a.z) * abz) / L2)); return Math.hypot(t.x - a.x - abx * u, t.y - a.y - aby * u, t.z - a.z - abz * u); };
        const N = Math.ceil((def.end + 0.2) * 60);
        for (let f = 0, k = 0; f < N; f++) { const t = e.atk ? e.atk.t : -1; { const j = e.atk ? Math.round(e.atk.t * 60) : -1; if (press.has(j) && !pressed.has(j)) { pressed.add(j); Input.press('parry'); } } PB.frame(() => !e.atk ? `${atk}  after: duelist ${e.state}` : `${atk}  t=${t.toFixed(3)}s  ${t < def.hits[0].t - def.hits[0].rel - (def.hits[0].ap ? 0 : 0) ? (t < (def.hits[0].ap || 0) ? 'setup' : 'apex hold') : 'release / string'}`); if (e.J && e.atk) reach.push([+e.atk.t.toFixed(3), +tor().toFixed(3)]); }
        PB.S.render = false; PB.S.cam = null; const h0 = def.hits[0], apexT = [h0.ap, h0.t - h0.rel];
        const inHold = reach.filter((q) => q[0] >= apexT[0] && q[0] <= apexT[1]).map((q) => q[1]);
        return { apexTimes: apexT, tipOutsideTorsoM: { min: Math.min(...inHold), max: Math.max(...inHold) }, contact: def.hits.map((h) => h.t) };
      }, { atk, view });
      await save(`telegraph_${atk}_${view}`); console.log(atk, JSON.stringify(m)); if (view === 'side') fs.writeFileSync(path.join(OUT, `telegraph_${atk}.json`), JSON.stringify(m, null, 1));
    }
  }
  console.log('gpu', gpu.devices[0].deviceString, 'errors', errs.length, errs.slice(0, 6));
} finally { await run.close(); }
