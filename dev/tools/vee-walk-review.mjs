#!/usr/bin/env node
// Vee walk review gate (Beat 0, Beat 1): the native Playground Lab on the real GPU, the simulation stepped at its own 120 Hz, the same ticks
// seen through three cameras: the genuine play camera (no Cam.cine), a 35° rear three-quarter and a strict side (90°, 0° elevation, 4.1 m: inside the runway's posts).
//   node dev/tools/vee-walk-review.mjs --walk-v2 --out scratch/vee_beat1
// Beat 1: the walk starts 30 m down the runway (past the station's ring, nothing between the cameras and her), a sheathed pass and a
// drawn pass (R mid-walk), with measurements for the carries and foley.
// Options: --quick (the 120 Hz walk and 60 Hz parity only, no pictures) · --dump (every tick of the 120 Hz run as JSON) · --station 2 (Playground station, 1-10) · --against <sha> (Clyde/default regression: that commit's Beat-0 files served in
// memory, default 28a0ee7a) · --walk-v2 (the calibration walk, VeeMove.setWalkV2) · --out <dir> · --no-video · --w 1280 --h 720
// --idle (Beat 1 idle): HEAD's idle against this tree's, standing sheathed and drawn, five views each (sheet_idle_before_vs_after.png), the
// --run: the normal run in both grips, its contacts, turns and handoffs, at 120 Hz on the runway; the anti-hitch guardrails (the pelvis'
// fore-aft offset ≤ 2 cm peak to peak, its forward speed within 0.45 m/s of hers) and the dense strip (run_hitch_strip.png). --src <rev>.
// walk stopping into it and starting out of it (idle_walk_stop_1x.mp4, idle_walk_stop_05x.mp4) and its measures (metrics.json); --before <rev>.
// --run also measures the run's weight (2026-12-02): the hips' travel, the chest's nod, the head, shoulders and pelvic roll following them
// (metrics.json weight, limits in WEIGHT), and its dense strip is run_weight_strip.png. --hand: the sheathed sword hand at rest, standing in
// three revisions (--hand-revs, default c8688e7a,f3a2fed1, then this tree) and walking in this tree, six views each with a tight front torso
// (sheet_hand_on_sword_fix.png, metrics_hand.json).
// Writes poses_sheathed_3view.png, poses_drawn_3view.png, walk_sheathed_1x.mp4, walk_sheathed_05x.mp4 and walk_drawn_05x.mp4 (60 fps,
// retimed from the same 120 Hz ticks: 1x every second tick, 0.5x every tick) and metrics.json. Nothing in the checkout is written; served files come from disk or from `git show` in memory.
import './hide-windows.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { open, ROOT, SOFTWARE } from '../headless.mjs';

const args = process.argv.slice(2), opt = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d, flag = (k) => args.includes(k);
const RUN = flag('--run'), HAND = flag('--hand');
const STATION = clamp(+opt('--station', 2) || 2, 1, 10), AGAINST = opt('--against', RUN ? '6889f26a' : '28a0ee7a'), WALK_V2 = RUN || HAND || flag('--walk-v2');
const OUT = path.resolve(ROOT, opt('--out', RUN ? 'scratch/vee_beat2_run' : 'scratch/vee_beat1')), QUICK = flag('--quick'), VIDEO = !flag('--no-video') && !QUICK, W = +opt('--w', 1280), H = +opt('--h', 720);
const BEAT0 = ['rig', 'moves', 'veemove', 'fx-cues', 'vee-gait', 'vee-air', 'vee-combat', 'movement', 'player', 'embodied', 'anims', 'vee'];
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
if (SOFTWARE) { console.error('vee-walk-review: real GPU only (SwiftShader requested by CI / CS_SWIFTSHADER / --swiftshader)'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', windowsHide: true, maxBuffer: 1 << 27 });
// veemove.js's parts since the split (2026-12-09): served from the same commit, empty where that commit has none, so an old veemove.js runs alone
const VEE_PARTS = ['fx-cues', 'vee-gait', 'vee-air', 'vee-combat'], show = (rev, f) => { try { return execFileSync('git', ['show', `${rev}:js/${f}.js`], { cwd: ROOT, encoding: 'utf8', windowsHide: true, maxBuffer: 1 << 27, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { if (VEE_PARTS.includes(f) || /^dress-/.test(f)) return ''; throw e; } };

// Concurrent writers: a dress.js / figure.js mid-edit that doesn't parse is served from HEAD, in memory only.
const fenced = {};
for (const f of ['js/dress.js', 'js/webgpu/figure.js']) {
  const r = spawnSync(process.execPath, ['--check', path.join(ROOT, f)], { encoding: 'utf8', windowsHide: true });
  if (r.status !== 0) { fenced[f] = git('show', 'HEAD:' + f); console.error(`(${f} does not parse on disk; serving HEAD's copy in memory)`); }
}
const againstSrc = Object.fromEntries(BEAT0.map((f) => [`js/${f}.js`, show(AGAINST, f)]));
// --src <rev> (--run): Vee's gait and carries (moves.js, veemove.js) served from that commit, for a before capture with the same harness
const SRC = opt('--src'), srcFiles = SRC ? Object.fromEntries(['moves', 'veemove', ...VEE_PARTS].map((f) => [`js/${f}.js`, show(SRC, f)])) : {};
let serve = {}; // path → source for the current pass

const H0 = await open({ path: '/package.json', w: W, h: H, gpu: true, seed: 3, wait: false });
const page = H0.page;
await page.route(/\/js\/[\w/.-]+\.js(?:\?.*)?$/, (route) => {
  const rel = new URL(route.request().url()).pathname.replace(/^\//, ''), src = serve[rel] ?? fenced[rel];
  return src === undefined ? route.continue() : route.fulfill({ body: src, contentType: 'text/javascript' });
});
const frames = { dir: null, n: 0 };
const newFrames = () => { if (frames.dir) fs.rmSync(frames.dir, { recursive: true, force: true }); frames.dir = fs.mkdtempSync(path.join(OUT, '.frames-')); frames.n = 0; };
await page.exposeFunction('__gateSave', (name, url) => {
  const buf = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
  fs.writeFileSync(name.startsWith('frame:') ? path.join(frames.dir, name.slice(6)) : path.join(OUT, name), buf); return buf.length;
});

async function boot(label, sources) {
  serve = sources; H0.errs.length = 0;
  // (a service worker caches what the last boot was served, and answers the next boot's script requests before page.route sees them)
  await page.evaluate(async () => { try { for (const r of await navigator.serviceWorker?.getRegistrations?.() || []) await r.unregister(); for (const k of await caches.keys()) await caches.delete(k); } catch (e) {} }).catch(() => {});
  // (about:blank between: a goto to the same URL and hash is a same-document navigation, and the last boot's scripts kept running)
  await page.goto('about:blank');
  await page.goto(`http://127.0.0.1:${H0.port}/#playground/${STATION}`, { timeout: 240000 });
  await page.waitForFunction(() => typeof Game !== 'undefined' && typeof R !== 'undefined' && R.renderer && Game.mode === 'playground' && Game.state === 'play', null, { timeout: 240000 });
  await page.evaluate(async () => { await import('/dev/drive.js'); });
  await page.evaluate(installGate, RUN || HAND);
  const bootErrs = H0.errs.filter((e) => !/package.json|404/.test(e));
  return { label, bootErrs };
}

// ── in the page ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function installGate(runReview) {
  const G = window.__gate = {}, P = Player, V = THREE.Vector3, arr = (v) => v ? [v.x, v.y, v.z] : null;
  const procName = (f) => f === (typeof mvVeeWalk === 'function' && mvVeeWalk) ? 'mvVeeWalk' : f === (typeof mvRun === 'function' && mvRun) ? 'mvRun' : f === (typeof mvIdle === 'function' && mvIdle) ? 'mvIdle' : f ? (f.name || 'proc') : null;
  const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'ShiftLeft', 'Space', 'Mouse0', 'Mouse2'];
  const _a = new V(), _b = new V(), _q = new THREE.Quaternion();
  G.sample = (i, hz) => {
    const J = P.J, a = P.anim, sig = P._veeSignal, run = a.pose._vee?.gait === 'run', w = run ? P.vm?.run : P.vm?.walk, s = P.scale || 1;
    const o = { i, hz, t: P.time, st: P.state, proc: procName(a.proc), clip: !!a.clip && !a.done, v: Math.hypot(P.vx, P.vz), p: [P.x, P.y, P.z], yaw: P.yaw, vel: [P.vx, P.vz], ground: P.onGround,
      walkOn: !!(w && w.active), idleV2: typeof VeeMove !== 'undefined' && VeeMove.idleV2 ? VeeMove.idleV2(P) : null, idleOn: !!P.vm?.idle2?.on, hy: a.pose.hy, settle: !!P.vm?.settle?.active, procBlend: a.procBlend, grip: P.vGrip, hero: P.hero, smear: P.smear?.hist?.length || 0, rushCharge: P.rushCharge || 0, rush: !!P.rush };
    for (const k of ['hip', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL', 'neck', 'head', 'haR', 'haL', 'shR', 'shL', 'tip']) o[k] = arr(J[k]);
    if (J.spineSeg) { o.lumbUp = arr(J.spineSeg.lumbarUp); o.chestUp = arr(J.spineSeg.chestUp); o.pelvFwd = arr(J.spineSeg.pelvFwd); o.pelvRt = arr(J.spineSeg.pelvRt); }
    o.bDir = arr(J.bDir); o.elR = arr(J.elR); o.elL = arr(J.elL); o.tr = P.vm?.tr ? P.vm.tr.how : null; o.held = !!P.vm?.held;
    if (typeof VeeMove !== 'undefined' && P.hero === 'vee') { VeeMove.hip(P, a.pose, _a, _b); o.mouth = arr(_a); o.sdir = arr(_b); }
    o.foley = P._veeFoley ? { ...P._veeFoley } : null;
    if (runReview) {
      o.runPhase = run ? w.phase : null; o.runDuty = run ? w.duty ?? 0.37 : null; o.runRate = run ? w.rate : null; o.poseHz = a.pose.hz || 0;
      o.spine = run ? { lumbar: a.pose._vee.lumbarPitch, chest: a.pose._vee.chestPitch, twist: a.pose.cYaw, hipYaw: a.pose.yaw, hipRoll: a.pose.pR, head: a.pose.hdP, shoulder: a.pose.sR || 0 } : null;
      o.events = G.events.splice(0);
      o.guard = P.guarding; o.parry = P.parryWin > 0;
      const cx = P.vm?.cx;
      if (cx?.s > 0 && cx.wH === 1) o.coaxHandError = cx.handDev;
    }
    for (const side of ['R', 'L']) {
      const B = J['boot' + side]; if (!B) continue;
      const band = w?.feet?.[side === 'R' ? 0 : 1]?.band || '';
      _a.copy(B.ankleOffset).multiplyScalar(s).applyQuaternion(B.quaternion).add(B.origin); // the target ankle
      const err = _a.distanceTo(J['ft' + side]);
      const pivot = B.contactZ ?? (band === 'heel' ? -0.031 : 0.115); // the band's own contact point, from the solved ankle
      _b.set(0, B.contactY || 0, pivot).sub(B.ankleOffset).multiplyScalar(s).applyQuaternion(B.quaternion).add(J['ft' + side]);
      o['boot' + side] = { band, phase: B.phase, down: B.down, pitch: B.pitch, err, tread: arr(_b), target: arr(B.treadWorld),
        groundY: World.groundAt(_b.x, _b.z, _b.y + 0.2), lift: B.lift ?? (band === 'swing' ? 1 : band ? 0 : null),
        heel: arr(new V(0, 0, -0.031 * s).applyQuaternion(B.quaternion).add(B.origin)), ball: arr(new V(0, 0, 0.115 * s).applyQuaternion(B.quaternion).add(B.origin)) };
    }
    if (sig && sig !== G.lastSig) { G.lastSig = sig; o.ev = sig.events.map((e) => [e.type, e.side, e.load]); o.pitch = { R: J.bootR?.pitch, L: J.bootL?.pitch }; o.sig = { accel: sig.accel, yawRate: sig.yawRate, hemVel: sig.hemVel, sayaVel: sig.sayaVel }; }
    o.dtT = G.lastTime === undefined ? null : P.time - G.lastTime; G.lastTime = P.time;
    let bad = false; for (const k in o) { const x = o[k]; if (Array.isArray(x) && x.some((n) => typeof n === 'number' && !Number.isFinite(n))) bad = true; }
    o.nan = bad || (runReview && CHANNELS.some(k => !Number.isFinite(a.pose[k])));
    return o;
  };
  // the three views: genuine play camera, a 35° rear three-quarter at 10° elevation, a strict side (90°, 0°) on a long lens
  const saved = { p: new V(), q: new THREE.Quaternion(), fov: 0 }; // (R.camera is read at each capture: the game can replace it)
  const VIEWS = [{ k: 'play' }, { k: 'rear34', yaw: Math.PI + 0.6109, elev: 0.1745, dist: 4.6, fov: 32 }, { k: 'side', yaw: -Math.PI / 2, elev: 0, dist: 4.1, fov: 36 }];
  const toURL = async () => (window.WGPU && WGPU.ready) ? WGPU.still(R) : (R.render(), document.getElementById('gl').toDataURL('image/png'));
  const img = (url) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = url; });
  G.VIEWS5 = [{ k: 'play' }, { k: 'rear34', yaw: Math.PI + 0.6109, elev: 0.1745, dist: 4.6, fov: 32 }, { k: 'side', yaw: -Math.PI / 2, elev: 0, dist: 4.1, fov: 36 },
    { k: 'front34', yaw: 0.6109, elev: 0.1, dist: 4.4, fov: 32 }, { k: 'front', yaw: 0, elev: 0.05, dist: 4.4, fov: 32 }];
  G.VIEWS6 = [...G.VIEWS5, { k: 'front torso', yaw: 0.12, elev: 0.04, dist: 2.1, fov: 30, lookY: 1.18, full: true }]; // (a tight front on the chest, belt and hands)
  G.views = async (list = VIEWS) => {
    const cam = R.camera;
    saved.p.copy(cam.position); saved.q.copy(cam.quaternion); saved.fov = cam.fov;
    const out = [], heading = Math.atan2(P.vx, P.vz), fy = Math.hypot(P.vx, P.vz) > 0.3 ? heading : P.yaw, look = new V();
    try {
      for (const vw of list) {
        look.set(P.x, P.y + (vw.lookY ?? 0.95), P.z);
        if (vw.yaw !== undefined) {
          const a = fy + vw.yaw; cam.fov = vw.fov; cam.updateProjectionMatrix();
          cam.position.set(look.x + Math.sin(a) * Math.cos(vw.elev) * vw.dist, look.y + Math.sin(vw.elev) * vw.dist, look.z + Math.cos(a) * Math.cos(vw.elev) * vw.dist);
          cam.lookAt(look); cam.updateMatrixWorld(true);
          R.render(); // (a frame of its own: the WebGPU scene pass draws once a node-frame, so a bare still() re-reads the play camera's)
        }
        let url = await toURL(); if (window.WGPU && WGPU.ready && (!runReview || !G.viewPrimed)) url = await toURL();
        const sc = (j) => { const q = new V(...j.toArray()).project(cam); return [(q.x + 1) / 2, (1 - q.y) / 2]; }, hd = sc(P.J.head), fr = sc(P.J.ftR), fl = sc(P.J.ftL);
        const view = { k: vw.k, url, hip: sc(P.J.hip), top: hd[1], bottom: Math.max(fr[1], fl[1]), full: !!vw.full };
        if (runReview) {
          const J = P.J, points = [J.head, J.haR, J.haL, J.ftR, J.ftL];
          VeeMove.hip(P, P.anim.pose, _a, _b);
          points.push(_a.clone().addScaledVector(_b, 1.02));
          if (P.vGrip === VG.FWD) points.push(J.tip);
          const xs = points.map(p => sc(p)[0]);
          view.bounds = [Math.min(...xs), Math.max(...xs)];
        }
        out.push(view);
        cam.position.copy(saved.p); cam.quaternion.copy(saved.q); cam.fov = saved.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      }
    } finally { cam.position.copy(saved.p); cam.quaternion.copy(saved.q); cam.fov = saved.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
    G.viewPrimed = true;
    return out;
  };
  // the anti-hitch strip: consecutive ticks seen from a side camera fixed in the world (no follow), each cell cropped about where a body
  // gliding at a constant speed would be (the yellow line); the pelvis (cyan) stays on it if nothing surges. And the play camera's view
  G.strip = { side: [], play: [], full: [] };
  G.stripShot = async (o, k) => {
    const S = G.strip, cam = R.camera, root = new V(P.x, P.y, P.z);
    if (!S.anchor) { const hd = Math.atan2(P.vx, P.vz), f = new V(Math.sin(hd), 0, Math.cos(hd)); S.anchor = { root: root.clone(), f, t: P.time, v: Math.hypot(P.vx, P.vz), hd }; }
    const A = S.anchor, glide = A.root.clone().addScaledVector(A.f, A.v * (P.time - A.t));
    const [pv] = await G.views([{ k: 'play' }]); S.play.push(pv); // (first: the play camera's own frame, before the fixed camera renders over it)
    saved.p.copy(cam.position); saved.q.copy(cam.quaternion); saved.fov = cam.fov;
    try {
      const mid = A.root.clone().addScaledVector(A.f, A.v * 0.19).setY(A.root.y + 0.95), a = A.hd - Math.PI / 2, dist = 5.2;
      cam.fov = 36; cam.updateProjectionMatrix();
      cam.position.set(mid.x + Math.sin(a) * dist, mid.y, mid.z + Math.cos(a) * dist); cam.lookAt(mid); cam.updateMatrixWorld(true);
      R.render(); let url = await toURL(); if (window.WGPU && WGPU.ready && !S.primed) { R.render(); url = await toURL(); S.primed = true; }
      const sc = (j) => { const q = new V(j.x, j.y, j.z).project(cam); return [(q.x + 1) / 2, (1 - q.y) / 2]; };
      const rec = { url, k, t: P.time - A.t, glide: sc(glide), glideTop: sc(glide.clone().setY(glide.y + 1.9)), hip: sc(P.J.hip), root: sc(root),
        offCm: (P.J.hip.clone().sub(glide)).dot(A.f) * 100, hipFromRootCm: (P.J.hip.clone().sub(root)).dot(A.f) * 100, seg: o.seg, v: o.v,
        upCm: (P.J.hip.y - P.y) * 100, chestDeg: (P.anim.pose._vee?.chestPitch || 0) * 180 / Math.PI };
      S.side.push(rec);
    } finally { cam.position.copy(saved.p); cam.quaternion.copy(saved.q); cam.fov = saved.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); R.render(); }
  };
  G.stripSheet = async (name, title) => {
    const S = G.strip, n = S.side.length, cw = 170, ch = 380, top = 34, c = document.createElement('canvas');
    const ims = await Promise.all(S.side.map((r) => img(r.url))), pims = await Promise.all(S.play.map((r) => img(r.url))), W0 = ims[0].width, H0 = ims[0].height;
    const onionH = 440; c.width = n * cw; c.height = top + 2 * ch + 24 + onionH; const g = c.getContext('2d');
    g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = '15px monospace'; g.fillText(title, 8, 22);
    S.side.forEach((r, i) => { // side, fixed world camera: the crop follows the constant-speed glide, not her
      const im = ims[i], span = Math.abs(r.glideTop[1] - r.glide[1]) * H0 * 1.22, sh = span, sw = sh * cw / ch, cx = r.glide[0] * W0, cy = (r.glide[1] + r.glideTop[1]) / 2 * H0;
      g.drawImage(im, cx - sw / 2, cy - sh / 2, sw, sh, i * cw, top, cw, ch);
      const px = (x) => i * cw + (x * W0 - (cx - sw / 2)) / sw * cw, py = (y) => top + (y * H0 - (cy - sh / 2)) / sh * ch;
      g.strokeStyle = '#ff0'; g.lineWidth = 1; g.beginPath(); g.moveTo(px(r.glide[0]), top); g.lineTo(px(r.glide[0]), top + ch); g.stroke();
      g.fillStyle = '#0ff'; g.beginPath(); g.arc(px(r.hip[0]), py(r.hip[1]), 4, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = '12px monospace'; g.fillText(`+${Math.round(r.t * 1000)} ms`, i * cw + 4, top + 14); g.fillText(`${r.offCm >= 0 ? '+' : ''}${r.offCm.toFixed(1)} cm`, i * cw + 4, top + ch - 6);
      const lo = Math.min(...S.side.map((q) => q.upCm)); g.fillStyle = '#f8f'; g.fillText(`hip +${(r.upCm - lo).toFixed(1)}`, i * cw + 4, top + 30); g.fillText(`chest ${r.chestDeg.toFixed(1)}°`, i * cw + 4, top + 46);
      const pim = pims[i], pvw = S.play[i], psp = Math.max(0.05, pvw.bottom - pvw.top) * pim.height * 1.3, psw = psp * cw / ch, pcx = pvw.hip[0] * pim.width, pcy = (pvw.top + pvw.bottom) / 2 * pim.height;
      g.drawImage(pim, pcx - psw / 2, pcy - psp / 2, psw, psp, i * cw, top + ch + 4, cw, ch);
      g.fillStyle = '#fff'; g.fillText(`play +${Math.round(r.t * 1000)}`, i * cw + 4, top + ch + 18);
      g.strokeStyle = '#333'; g.strokeRect(i * cw + 0.5, top + 0.5, cw - 1, 2 * ch + 3);
    });
    // the onion: every side frame over the others (lighten), the whole run of positions evenly spaced if she glides
    const oy = top + 2 * ch + 24, first = S.side[0], last = S.side.at(-1), x0 = Math.min(first.glide[0], last.glide[0]) * W0 - 120, x1 = Math.max(first.glide[0], last.glide[0]) * W0 + 120;
    const yTop = first.glideTop[1] * H0 - 30, yBot = first.glide[1] * H0 + 30, sc2 = Math.min(c.width / (x1 - x0), onionH / (yBot - yTop)), dw = (x1 - x0) * sc2, dh = (yBot - yTop) * sc2, ox = (c.width - dw) / 2;
    g.save(); g.globalCompositeOperation = 'lighten'; ims.forEach((im) => g.drawImage(im, x0, yTop, x1 - x0, yBot - yTop, ox, oy, dw, dh)); g.restore();
    S.side.forEach((r) => { const x = ox + (r.glide[0] * W0 - x0) * sc2, hx = ox + (r.hip[0] * W0 - x0) * sc2, hy = oy + (r.hip[1] * H0 - yTop) * sc2;
      g.strokeStyle = 'rgba(255,255,0,0.55)'; g.beginPath(); g.moveTo(x, oy + dh - 26); g.lineTo(x, oy + dh); g.stroke(); g.fillStyle = '#0ff'; g.beginPath(); g.arc(hx, hy, 3, 0, 7); g.fill(); });
    g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText('onion skin, fixed side camera: yellow ticks = constant-speed glide every 25 ms, cyan = pelvis (its rise and fall: the weight); pink = hip height over the strip\'s lowest, chest nod', 8, oy + 16);
    return window.__gateSave(name, c.toDataURL('image/png'));
  };
  G.composite = async (views, label) => { // play full-size on top, rear 3/4 and side at half size beneath: 1280×1080 at 1280×720
    const ims = await Promise.all(views.map((v) => img(v.url))), w = ims[0].width, h = ims[0].height, c = document.createElement('canvas');
    c.width = w; c.height = h + h / 2; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(ims[0], 0, 0, w, h); g.drawImage(ims[1], 0, h, w / 2, h / 2); g.drawImage(ims[2], w / 2, h, w / 2, h / 2);
    g.fillStyle = '#fff'; g.font = '20px monospace'; g.fillText(label, 12, 28); g.font = '16px monospace';
    g.fillText('PLAY CAMERA', 12, h - 12); g.fillText('REAR 3/4 · 35°', 12, h + h / 2 - 12); g.fillText('SIDE · 90° 0°', w / 2 + 12, h + h / 2 - 12);
    return c.toDataURL('image/jpeg', 0.9);
  };
  G.cells = []; G.cell = async (views, label, room = 1) => { // a portrait crop of each view about the hips, for the 3-view pose sheet
    const ims = await Promise.all(views.map((v) => img(v.url))), col = [];
    for (let i = 0; i < 3; i++) { const im = ims[i], view = views[i], cw = 300, ch = 420, span = Math.max(0.05, view.bottom - view.top) * im.height;
      let sh = span * 1.3 * room, sw = sh * cw / ch, cx = view.hip[0] * im.width;
      if (view.bounds) {
        const [left, right] = view.bounds.map(x => x * im.width);
        const margin = span * 0.12;
        sw = Math.max(sw, right - left + 2 * margin); sh = sw * ch / cw;
        cx = Math.max(right + margin - sw / 2, Math.min(left - margin + sw / 2, cx));
      }
      const cy = (view.top + view.bottom) / 2 * im.height + sh * 0.05, c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch); g.drawImage(im, cx - sw / 2, cy - sh / 2, sw, sh, 0, 0, cw, ch);
      g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText(i ? '' : label, 6, 16); g.fillText(views[i].k, 6, ch - 8); col.push(c); }
    G.cells.push(col);
  };
  G.sheet = (name, title) => { const n = G.cells.length, c = document.createElement('canvas'); c.width = n * 300; c.height = 3 * 420 + 30; const g = c.getContext('2d');
    g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = '16px monospace'; g.fillText(title, 8, 21);
    G.cells.forEach((col, x) => col.forEach((cc, y) => g.drawImage(cc, x * 300, 30 + y * 420))); return window.__gateSave(name, c.toDataURL('image/png')); };
  G.rows = []; G.row = async (views, label) => { // Beat 1 idle: one pose, five portrait cells about the hips
    const ims = await Promise.all(views.map((v) => img(v.url))), row = [];
    for (let i = 0; i < views.length; i++) { const im = ims[i], cw = 300, ch = 440, full = views[i].full, span = Math.max(0.05, views[i].bottom - views[i].top) * im.height, sh = full ? im.height : span * 1.25, sw = sh * cw / ch;
      const cx = full ? im.width / 2 : views[i].hip[0] * im.width, cy = full ? im.height / 2 : (views[i].top + views[i].bottom) / 2 * im.height + sh * 0.04, c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch); g.drawImage(im, cx - sw / 2, cy - sh / 2, sw, sh, 0, 0, cw, ch);
      g.fillStyle = '#fff'; g.font = '14px monospace'; if (!i) g.fillText(label, 6, 18); g.fillText(views[i].k, 6, ch - 8); row.push(c); }
    G.rows.push(row);
  };
  G.rowSheet = (name, title) => { const n = Math.max(...G.rows.map((r) => r.length)), c = document.createElement('canvas'); c.width = n * 300; c.height = G.rows.length * 440 + 30; const g = c.getContext('2d');
    g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = '16px monospace'; g.fillText(title, 8, 21);
    G.rows.forEach((row, y) => row.forEach((cc, x) => g.drawImage(cc, x * 300, 30 + y * 440))); return window.__gateSave(name, c.toDataURL('image/png')); };
  // a scripted run: segments of held keys at a fixed frame rate (each frame one Game.frame on the harness clock: 1/120 s, one fixed step)
  // Only the gate drives frames: the game's last real requestAnimationFrame (queued before the harness stubbed it) would otherwise fire
  // during the first awaited GPU readback and run one clamped 50 ms frame (six steps in one tick).
  if (!Game.__gateFrame) { const f = Game.frame; Game.__gateFrame = f; Game.frame = function (now) { return window.__gateDriving ? f.call(this, now) : undefined; }; }
  const drive = (now) => { window.__gateDriving = true; try { Game.frame(now); } finally { window.__gateDriving = false; } };
  const key = (k, on) => {
    hold(k, on);
    if (runReview && k.startsWith('Mouse')) Input.mouse.b[+k[5]] = on;
  };
  if (runReview) {
    G.events = [];
    const after = VeeMove.afterSolve;
    VeeMove.afterSolve = function (e, dt) {
      after.call(this, e, dt);
      if (dt > 0 && e._veeSignal?.gait === 'run') G.events.push(...e._veeSignal.events.map(event => ({ ...event, t: e.time })));
    };
  }
  G.run = async ({ segs, hz = 120, capture = null }) => {
    const out = [], segInfo = []; let i = 0; Game.lastT = window.__t;
    for (const s of segs) {
      for (const k of KEYS) key(k, !!(s.keys || []).includes(k));
      if (s.cameraYaw) Cam.yaw += s.cameraYaw;
      const n = Math.round(s.sec * hz), start = i, e0 = __errs.length;
      for (let f = 0; f < n; f++) {
        P.walkToggle = !!s.walk; if (s.tap && f === 1) for (const k of s.tap) key(k, false);
        window.__t += 1000 / hz;
        RigDebug.reset(); RigDebug.on = true;
        try { drive(window.__t); window.__fireTimers(); } finally { RigDebug.on = false; }
        const o = G.sample(i, hz); o.seg = s.name;
        o.rigClamps = RigDebug.clamps; o.rigClampWorst = RigDebug.worst; if (RigDebug.clamps) o.rigBy = [...RigDebug.by].map(([j, d]) => (['haR', 'haL', 'ftR', 'ftL', 'elR', 'elL', 'knR', 'knL'].find((k) => P.J[k] === j) || '?') + ':' + (d * 1000).toFixed(1)); out.push(o);
        if (capture && (capture.seg === s.name || capture.seg === '*') && f >= capture.from * hz && f < capture.to * hz) await capture.fn(o, f);
        i++;
      }
      segInfo.push({ name: s.name, from: start, to: i, errs: __errs.slice(e0) });
    }
    for (const k of KEYS) key(k, false); P.walkToggle = false;
    return { samples: out, segs: segInfo };
  };
  G.hairActs = async () => {
    const was = Variant.get('veeHair'), out = [], presets = [...(Variant.defs.veeHair?.opts || []).map((o) => o[0]), 'legacy-unknown'];
    for (const k of presets) {
      if (k === 'legacy-unknown') Variant.v.veeHair = k; else Variant.set('veeHair', k);
      P.vGrip = VG.SHEATH; const m = VeeMove.st(P); m.tr = null; m.act = null; P.vx = P.vz = 0;
      const e0 = __errs.length; VeeMove.startAct(P, m, 'hair'); const started = m.act?.k === 'hair'; let ran = 0, nan = 0;
      for (let f = 0; f < 3.4 * 120; f++) { window.__t += 1000 / 120; drive(window.__t); window.__fireTimers(); if (m.act?.k === 'hair') ran++; if (!Number.isFinite(P.J.haR.x + P.J.haL.y + P.J.head.z)) nan++; }
      out.push({ preset: k, available: VeeMove.hairActAvailable(), started, ranTicks: ran, nan, errors: __errs.slice(e0).slice(0, 3) });
    }
    if (Variant.defs.veeHair?.opts?.some((o) => o[0] === was)) Variant.set('veeHair', was); else Variant.v.veeHair = was;
    return out;
  };
  G.setup = ({ hero, walkV2, station }) => {
    __reseed(3); Game.startPlayground(station - 1);
    if (P.hero !== hero) P.setHero(hero, true);
    if (typeof VeeMove !== 'undefined' && VeeMove.setWalkV2) VeeMove.setWalkV2(!!walkV2); else window.VEE_WALK_V2 = !!walkV2;
    for (const e of Enemies.list.slice()) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0;
    Cam.cine = null; window.__camFn = null; Settings.set('motionFx', 1);
    // down the runway, clear of the station's ring (Beat 1: the ring sat in front of the play and rear cameras for the first metres)
    if (station === 2) { P.x += 30; P.vx = P.vz = 0; if (Cam.snap) Cam.snap(); }
    if (P.vm) { P.vm.held = false; P.vm.tr = null; } P._veeFoley = null; P.vGrip = P.hero === 'vee' ? VG.SHEATH : P.vGrip;
    return { hero: P.hero, station: Game.pgStation + 1, mode: Game.mode, walkV2: !!window.VEE_WALK_V2, x: P.x, z: P.z, yaw: P.yaw };
  };
}

// ── the scenarios ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const VEE_SEGS = [
  { name: 'settle', sec: 0.6 },
  { name: 'walk', sec: 6.0, keys: ['KeyW'], walk: true },
  { name: 'stop', sec: 1.2 },
  { name: 'start', sec: 1.5, keys: ['KeyW'], walk: true },
  { name: 'shallowTurn', sec: 0.6, keys: ['KeyW'], walk: true, cameraYaw: 0.32 },
  { name: 'turn90', sec: 1.5, keys: ['KeyD'], walk: true, cameraYaw: -0.32 },
  { name: 'turn180', sec: 1.5, keys: ['KeyA'], walk: true },
  { name: 'draw', sec: 1.5, keys: ['KeyA', 'KeyR'], tap: ['KeyR'], walk: true },
  { name: 'sheathe', sec: 1.6, keys: ['KeyA', 'KeyR'], tap: ['KeyR'], walk: true },
  { name: 'attack', sec: 1.4, keys: ['KeyA', 'Mouse0'], tap: ['Mouse0'], walk: true },
  { name: 'rewalk', sec: 1.2, keys: ['KeyA'], walk: true },
  { name: 'jump', sec: 1.6, keys: ['KeyA', 'Space'], tap: ['Space'], walk: true },
  { name: 'run', sec: 1.6, keys: ['KeyA'] },
  { name: 'walkFromRun', sec: 1.6, keys: ['KeyA'], walk: true },
  { name: 'stop2', sec: 1.4 },
  { name: 'sprint', sec: 1.2, keys: ['KeyW', 'ShiftLeft'], tap: ['ShiftLeft'] },
  { name: 'charge', sec: 1.0, keys: ['KeyW', 'ShiftLeft'] },
  { name: 'launch', sec: 1.2, keys: ['KeyW'] },
  { name: 'stop3', sec: 1.6 },
];
const DRAWN_SEGS = [
  { name: 'settle', sec: 0.4 },
  { name: 'walkIn', sec: 1.6, keys: ['KeyW'], walk: true },
  { name: 'drawWalk', sec: 5.6, keys: ['KeyW', 'KeyR'], tap: ['KeyR'], walk: true },
  { name: 'sheatheWalk', sec: 2.0, keys: ['KeyW', 'KeyR'], tap: ['KeyR'], walk: true },
  { name: 'stop', sec: 1.2 },
];
const LOCO_SEGS = [{ name: 'settle', sec: 0.5 }, { name: 'walk', sec: 2.5, keys: ['KeyW'], walk: true }, { name: 'run', sec: 2.5, keys: ['KeyW'] },
  { name: 'turn', sec: 1.5, keys: ['KeyD'] }, { name: 'sprint', sec: 1.5, keys: ['KeyD', 'ShiftLeft'], tap: ['ShiftLeft'] }, { name: 'stop', sec: 1.5 }];

// ── the measures ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a);
const deg = (r) => r * 180 / Math.PI, mean = (x) => x.length ? x.reduce((s, v) => s + v, 0) / x.length : null, r3 = (x, k = 3) => x == null ? null : +x.toFixed(k);
const kneeFlex = (o, s) => { const a = sub(o['hp' + s], o['kn' + s]), b = sub(o['ft' + s], o['kn' + s]); return Math.PI - Math.acos(clamp(dot(a, b) / (len(a) * len(b)), -1, 1)); };
function walkMetrics(S, from, to) {
  const W = S.slice(from, to), dt = 1 / W[0].hz, heel = [], toe = [], fore = [], hipH = [], width = [], lumb = [], chest = [], slips = [], clamps = { R: 0, L: 0 }, down = { R: 0, L: 0 };
  let maxErr = 0, maxContactHeight = 0;
  for (let i = 0; i < W.length; i++) {
    const o = W[i], f = [Math.sin(o.yaw), 0, Math.cos(o.yaw)], rt = [-Math.cos(o.yaw), 0, Math.sin(o.yaw)];
    hipH.push(o.hip[1] - o.p[1]); width.push(Math.abs(dot(sub(o.ftR, o.ftL), rt)));
    if (o.lumbUp) { lumb.push(deg(Math.atan2(dot(o.lumbUp, f), o.lumbUp[1]))); chest.push(deg(Math.atan2(dot(o.chestUp, f), o.chestUp[1]))); }
    for (const e of o.ev || []) (e[0] === 'heel' ? heel : e[0] === 'toeOff' ? toe : e[0] === 'forefoot' ? fore : []).push({ i, side: e[1] });
    for (const s of ['R', 'L']) {
      const B = o['boot' + s]; if (!B) continue;
      if (B.err > 0.001) clamps[s]++;
      maxErr = Math.max(maxErr, B.err);
      if (B.band && B.band !== 'swing') {
        down[s]++;
        maxContactHeight = Math.max(maxContactHeight, Math.abs(B.tread[1] - B.groundY));
      }
    }
  }
  // tread slip: the band's own contact point on the solved ankle, its drift from where the band began
  for (const s of ['R', 'L']) { let band = '', at = null, worst = 0;
    for (const o of W) { const B = o['boot' + s]; const b = B ? B.band : '';
      if (b !== band) { if (at && band !== 'swing') slips.push({ side: s, band, cm: worst * 100 }); band = b; at = B && b !== 'swing' ? B.tread : null; worst = 0; }
      else if (at) worst = Math.max(worst, Math.hypot(B.tread[0] - at[0], B.tread[2] - at[2])); } }
  const fullSlips = slips.slice(1, -1);
  const cycles = []; const hR = heel.filter((h) => h.side === 'R');
  for (let k = 1; k < hR.length; k++) { const seg = hipH.slice(hR[k - 1].i, hR[k].i); cycles.push(Math.max(...seg) - Math.min(...seg)); }
  const at = (list, fn) => list.map((h) => fn(W[h.i], h.side)).filter((x) => x != null);
  const opp = (s) => s === 'R' ? 'L' : 'R';
  const swingPeak = []; for (const s of ['R', 'L']) { let pk = 0; for (const o of W) { const B = o['boot' + s]; if (B && B.band === 'swing') pk = Math.max(pk, kneeFlex(o, s)); else if (pk) { swingPeak.push(pk); pk = 0; } } }
  const secs = W.length * dt, cyc = hR.length > 1 ? (hR.at(-1).i - hR[0].i) / (hR.length - 1) : 96, stance = (W[0].duty || 0.59) * cyc;
  const fw = (o) => [Math.sin(o.yaw), 0, Math.cos(o.yaw)], rtv = (o) => [-Math.cos(o.yaw), 0, Math.sin(o.yaw)];
  const pitchAt = (list) => list.map((h) => W[h.i].pitch?.[h.side]).filter((x) => x != null);
  // the boot's pitch a few ticks before each heel strike (the swing's dorsiflexion), the swing's tread clearance, the rear ankle's reach
  const preStrike = heel.map((h) => W[h.i - 3]?.['boot' + h.side]?.pitch).filter((x) => x != null);
  const clear = []; for (const s of ['R', 'L']) { let pk = -1; for (const o of W) { const B = o['boot' + s]; if (B && B.band === 'swing') pk = Math.max(pk, B.tread[1] - o.p[1]); else if (pk >= 0) { clear.push(pk); pk = -1; } } }
  const rearReach = at(heel, (o, s) => -dot(sub(o['ft' + opp(s)], o.hip), fw(o)));
  const range = (x) => x.length ? Math.max(...x) - Math.min(...x) : null;
  const pelvYaw = W.filter((o) => o.pelvFwd).map((o) => deg(Math.atan2(dot(o.pelvFwd, rtv(o)), dot(o.pelvFwd, fw(o)))));
  const pelvRoll = W.filter((o) => o.pelvRt).map((o) => deg(Math.asin(clamp(o.pelvRt[1], -1, 1))));
  const lat = W.map((o) => dot(sub(o.hip, o.p), rtv(o)));
  // the carries: the right hand from the hilt (sheathed) and its sway in the pelvis' frame; the left from the saya's mouth; the blade's pitch
  const hilt = (o) => o.mouth && [o.mouth[0] - o.sdir[0] * 0.13, o.mouth[1] - o.sdir[1] * 0.13 + 0.022, o.mouth[2] - o.sdir[2] * 0.13];
  const carry = W.filter((o) => o.mouth && !o.tr);
  const handHilt = carry.filter((o) => o.grip === 1).map((o) => len(sub(o.haR, hilt(o))));
  const swayR = (axis) => range(carry.map((o) => dot(sub(o.haR, o.hip), axis(o))));
  const sayaL = carry.map((o) => len(sub(o.haL, [o.mouth[0] + o.sdir[0] * 0.06, o.mouth[1] + o.sdir[1] * 0.06, o.mouth[2] + o.sdir[2] * 0.06])));
  const bladePitch = carry.filter((o) => o.grip !== 1 && o.bDir).map((o) => deg(Math.asin(clamp(o.bDir[1], -1, 1))));
  const elbowOut = carry.map((o) => dot(sub(o.elR, o.shR), rtv(o)));
  const inStance = (u) => at(heel, (o, s) => { const j = W.indexOf(o) + Math.round(u * stance); return W[j] ? kneeFlex(W[j], s) : null; });
  return {
    seconds: r3(secs), cadenceSpm: r3(heel.length / secs * 60, 1), strideHz: r3(hR.length / secs),
    duty: { R: r3(down.R / W.length), L: r3(down.L / W.length) }, speed: r3(mean(W.map((o) => o.v))),
    kneeDeg: { leadAtHeel: r3(deg(mean(at(heel, (o, s) => kneeFlex(o, s)))), 1), trailAtOppHeel: r3(deg(mean(at(heel, (o, s) => kneeFlex(o, opp(s))))), 1),
      atToeOff: r3(deg(mean(at(toe, (o, s) => kneeFlex(o, s)))), 1), loading: r3(deg(mean(inStance(0.15))), 1), midStance: r3(deg(mean(inStance(0.4))), 1), lateStance: r3(deg(mean(inStance(0.7))), 1), swingPeak: r3(deg(mean(swingPeak)), 1) },
    ankleWidthCm: { mean: r3(mean(width) * 100, 2), atHeel: r3(mean(at(heel, (o) => Math.abs(dot(sub(o.ftR, o.ftL), [-Math.cos(o.yaw), 0, Math.sin(o.yaw)])))) * 100, 2),
      signedAtHeel: r3(mean(at(heel, (o) => dot(sub(o.ftR, o.ftL), rtv(o)))) * 100, 2) },
    hipBobCm: { mean: r3(mean(cycles) * 100, 2), min: r3(Math.min(...cycles) * 100, 2), max: r3(Math.max(...cycles) * 100, 2), cycles: cycles.length },
    pitchDeg: { lumbar: r3(mean(lumb), 2), chest: r3(mean(chest), 2), chestOpenVsLumbar: r3(mean(lumb) - mean(chest), 2) },
    treadSlipCm: { max: r3(Math.max(0, ...fullSlips.map((x) => x.cm)), 3), mean: r3(mean(fullSlips.map((x) => x.cm)), 3), contacts: fullSlips.length, limit: 0.3, pass: fullSlips.every((x) => x.cm <= 0.3) },
    contactHeightErrorCm: r3(maxContactHeight * 100),
    ikClamp: { ticks: clamps, maxErrMm: r3(maxErr * 1000, 2) },
    rigDebug: { clamps: W.reduce((n, o) => n + o.rigClamps, 0), worstMm: r3(Math.max(0, ...W.map(o => o.rigClampWorst)) * 1000, 2) },
    events: { heel: heel.length, forefoot: fore.length, toeOff: toe.length },
    ankleDeg: { bootPitchAtToeOff: r3(deg(mean(pitchAt(toe))), 1), bootPitchBeforeHeel: r3(deg(mean(preStrike)), 1) },
    swingTreadClearanceCm: { mean: r3(mean(clear) * 100, 2), max: r3(Math.max(...clear) * 100, 2) },
    rearAnkleReachCm: r3(mean(rearReach) * 100, 1),
    pelvisDeg: { yawRange: r3(range(pelvYaw), 2), rollRange: r3(range(pelvRoll), 2) }, lateralShiftCm: r3(range(lat) * 100, 2),
    carry: { ticks: carry.length, handToHiltCm: handHilt.length ? { mean: r3(mean(handHilt) * 100, 2), max: r3(Math.max(...handHilt) * 100, 2) } : null,
      handSwayCm: { fwd: r3(swayR(fw) * 100, 2), side: r3(swayR(rtv) * 100, 2), up: r3(range(carry.map((o) => o.haR[1] - o.hip[1])) * 100, 2) },
      leftToSayaCm: sayaL.length ? { mean: r3(mean(sayaL) * 100, 2), max: r3(Math.max(...sayaL) * 100, 2) } : null,
      bladePitchDeg: bladePitch.length ? { mean: r3(mean(bladePitch), 1), min: r3(Math.min(...bladePitch), 1), max: r3(Math.max(...bladePitch), 1) } : null,
      rightElbowOutCm: r3(mean(elbowOut) * 100, 1) },
  };
}
function popMetrics(S, from = 0, to = S.length) {
  let hip = 0, at = -1, joint = 0, jAt = -1, jK = '';
  for (let i = from + 1; i < to - 1; i++) {
    const a = S[i - 1], b = S[i], c = S[i + 1]; if (a.p[1] !== b.p[1] || b.p[1] !== c.p[1] || !b.ground) continue; // (on flat ground only: a jump's arc is not a pop)
    const d = Math.abs(a.hip[1] - 2 * b.hip[1] + c.hip[1]); if (d > hip) { hip = d; at = i; }
    for (const k of ['ftR', 'ftL', 'knR', 'knL', 'head', 'haL', 'haR']) { const dd = len([a[k][0] - 2 * b[k][0] + c[k][0], a[k][1] - 2 * b[k][1] + c[k][1], a[k][2] - 2 * b[k][2] + c[k][2]]); if (dd > joint) { joint = dd; jAt = i; jK = k; } }
  }
  return { hipVertMm: r3(hip * 1000, 2), hipAt: at >= 0 ? `${S[at].seg}@${at}` : null, jointMm: r3(joint * 1000, 2), joint: jK, jointAt: jAt >= 0 ? `${S[jAt].seg}@${jAt}` : null };
}
function signalCounts(S) { const c = {}; let cont = 0; for (const o of S) { for (const e of o.ev || []) c[e[0]] = (c[e[0]] || 0) + 1; if (o.sig) cont++; } return { ...c, continuousTicks: cont }; }
function trackDiff(A, B) { // the same scripted run at two commits: how far every joint went apart, per segment
  const out = {}; const n = Math.min(A.length, B.length);
  for (let i = 0; i < n; i++) { const a = A[i], b = B[i], seg = a.seg; let d = 0;
    for (const k of ['hip', 'neck', 'head', 'ftR', 'ftL', 'knR', 'knL', 'haR', 'haL', 'tip']) if (a[k] && b[k]) d = Math.max(d, len(sub(a[k], b[k])));
    out[seg] = Math.max(out[seg] || 0, d); }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, r3(v * 100, 4)]));
}

const ff = (every, name, into = metrics) => {
  // Each image has a source tick. Select the ticks before assigning 60 Hz
  // timestamps, so the image demuxer's default clock cannot drop or duplicate poses.
  const filters = every === 2 ? ['select=not(mod(n\\,2))'] : [];
  filters.push('setpts=N/60/TB', 'format=yuv420p');
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '60', '-start_number', '0',
    '-i', path.join(frames.dir, '%05d.jpg'), '-vf', filters.join(','), '-c:v', 'libx264', '-crf', '16',
    '-preset', 'medium', path.join(OUT, name)], { encoding: 'utf8', windowsHide: true });
  if (r.status !== 0) into.errors.push({ pass: 'ffmpeg', list: [String(r.error || r.stderr).slice(0, 400)] });
  return Math.ceil(frames.n / every);
};
// ── the passes ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const metrics = { tool: 'dev/tools/vee-walk-review.mjs', head: git('rev-parse', 'HEAD').trim(), src: SRC || 'working tree', against: AGAINST, station: STATION, walkV2: WALK_V2, gpu: null, fenced: Object.keys(fenced), errors: [], passes: {} };
const errorsOf = (label, run, boot, into = metrics) => { const list = [...boot.bootErrs, ...run.segs.flatMap((s) => s.errs.map((e) => `${s.name}: ${e}`))]; if (list.length) into.errors.push({ pass: label, list: list.slice(0, 20) }); return list.length; };
const pageErrs = () => H0.errs.filter((e) => !/__vee_walk_review_blank|404 \(Not Found\)/.test(e));
async function outsPass(M, beforeSrc) {
  // 3. the rest of the moves out of the stand: run, jump, guard (RMB), attack (LMB), dash, hair act
  const OUTS = [{ name: 'idle', sec: 1.6 }, { name: 'run', sec: 1.0, keys: ['KeyW'] }, { name: 'idle2', sec: 1.6 }, { name: 'jump', sec: 1.4, keys: ['Space'], tap: ['Space'] }, { name: 'idle3', sec: 1.4 },
    { name: 'guard', sec: 1.2, keys: ['Mouse2'] }, { name: 'idle4', sec: 1.4 }, { name: 'attack', sec: 1.2, keys: ['Mouse0'], tap: ['Mouse0'] }, { name: 'idle5', sec: 2.4 },
    { name: 'dash', sec: 0.8, keys: ['KeyW', 'ShiftLeft'], tap: ['ShiftLeft'] }, { name: 'idle6', sec: 1.8 }];
  const outsOf = (outs) => ({ segments: outs.segs.map((q) => { const a = Math.max(0, q.from - 20), z = Math.min(outs.samples.length, q.from + 60); return { name: q.name, procs: [...new Set(outs.samples.slice(q.from, q.to).map((o) => o.proc))],
    states: [...new Set(outs.samples.slice(q.from, q.to).map((o) => o.st))], errors: q.errs.length, entryPops: popMetrics(outs.samples, a, z), ikClampTicks: outs.samples.slice(q.from, q.to).reduce((n, o) => n + (o.rigClamps || 0), 0) }; }),
    ikClampTicks: outs.samples.reduce((n, o) => n + (o.rigClamps || 0), 0), nanTicks: outs.samples.filter((o) => o.nan).length });
  let b = await boot('outs-before', beforeSrc); await page.evaluate((o) => __gate.setup(o), { hero: 'vee', walkV2: true, station: STATION });
  const outsB = await page.evaluate(({ segs }) => __gate.run({ segs, hz: 120 }), { segs: OUTS }); errorsOf('outs-before', outsB, b, M);
  b = await boot('outs', {}); await page.evaluate((o) => __gate.setup(o), { hero: 'vee', walkV2: true, station: STATION });
  const outs = await page.evaluate(({ segs }) => __gate.run({ segs, hz: 120 }), { segs: OUTS }); errorsOf('outs', outs, b, M);
  if (flag('--dump')) fs.writeFileSync(path.join(OUT, 'samples_outs.json'), JSON.stringify({ now: outs.samples, before: outsB.samples }));
  M.passes.outs = outsOf(outs); M.passes.outsBefore = outsOf(outsB); // (the same moves out of BEFORE's idle: what the old stand already did)
}
// ── Beat 1 idle: standing tall out of the walk ─────────────────────────────────────────────────────────────────────────────────────
async function idleReview() {
  const BEFORE = opt('--before', 'HEAD'), beforeSrc = Object.fromEntries(['veemove', ...VEE_PARTS, 'moves'].map((f) => [`js/${f}.js`, show(BEFORE, f)]));
  const M = { tool: 'dev/tools/vee-walk-review.mjs --idle', head: git('rev-parse', 'HEAD').trim(), before: BEFORE, station: STATION, fenced: Object.keys(fenced), errors: [], passes: {} };
  if (flag('--outs-only')) { await outsPass(M, beforeSrc); fs.writeFileSync(path.join(OUT, 'metrics_outs.json'), JSON.stringify(M, null, 2) + '\n'); return true; }
  const SETTLE = [{ name: 'stand', sec: 2.2 }];
  const pose = async (label, sources, rows) => { // stand still 2.2 s (each row its own moment after it), then five views of each row
    const b = await boot(label, sources);
    M.gpu = M.gpu || await page.evaluate(() => { const gpu = window.WGPU, info = gpu?.adapter?.info; return { webgpu: !!gpu?.ready, adapter: info?.description || info?.vendor || null, fallback: !!info?.isFallbackAdapter }; });
    if (!M.gpu.webgpu || !M.gpu.adapter || M.gpu.fallback || /swiftshader|software/i.test(M.gpu.adapter)) throw new Error('vee-walk-review --idle requires hardware WebGPU');
    await page.evaluate((o) => __gate.setup(o), { hero: 'vee', walkV2: true, station: STATION });
    const out = [];
    for (const r of rows) {
      const run = await page.evaluate(async ({ segs, label }) => { const q = await __gate.run({ segs, hz: 120 }); await __gate.row(await __gate.views(__gate.VIEWS5), label); return q; }, { segs: r.segs, label: r.label });
      errorsOf(label + ':' + r.label, run, b, M); out.push(run);
    }
    return out;
  };
  // 1. the sheet: HEAD's standing idle (the hunch), this tree's sheathed and drawn
  const WALKROW = [{ name: 'walk', sec: 2.25, keys: ['KeyW'], walk: true }];
  const before = await pose('before', beforeSrc, [{ label: `BEFORE (${BEFORE}) sheathed`, segs: SETTLE }, { label: `BEFORE (${BEFORE}) walking sheathed`, segs: WALKROW }]);
  const rowsBefore = await page.evaluate(() => __gate.rows.map((r) => r.map((c) => c.toDataURL('image/png'))));
  const after = await pose('after', {}, [{ label: 'AFTER sheathed', segs: SETTLE }, { label: 'AFTER walking sheathed', segs: WALKROW },
    { label: 'AFTER drawn (R)', segs: [{ name: 'draw', sec: 0.2, keys: ['KeyR'], tap: ['KeyR'] }, { name: 'stand', sec: 2.0 }] }]);
  await page.evaluate(async ({ urls, name, before }) => { const load = (u) => new Promise((ok) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); ok(c); }; im.src = u; });
    const rows = []; for (const r of urls) rows.push(await Promise.all(r.map(load))); __gate.rows.unshift(...rows);
    return __gate.rowSheet(name, 'Vee standing & walking · rows 1-2 before (' + before + ') stand / walk, sheathed · rows 3-4 after stand / walk, sheathed · row 5 after drawn (R) · play / rear 3/4 35° / side / front 3/4 / front'); },
    { urls: rowsBefore, name: opt('--sheet', 'sheet_idle_before_vs_after.png'), before: BEFORE });
  const standOf = (run) => run.samples.slice(-60);
  M.passes.stand = { before: idleStats(standOf(before[0])), sheathed: idleStats(standOf(after[0])), drawn: idleStats(standOf(after[2])),
    rightHand: { before: handStats(standOf(before[0])), after: handStats(standOf(after[0])), walkBefore: handStats(standOf(before[1])), walkAfter: handStats(standOf(after[1])) } };
  // 2. the walk stopping into the stand and starting out of it, sheathed and drawn, captured at 120 Hz (three views)
  const SEGS = [{ name: 'idle0', sec: 1.0 }, { name: 'walk1', sec: 3.0, keys: ['KeyW'], walk: true }, { name: 'stop1', sec: 2.0 },
    { name: 'draw', sec: 1.3, keys: ['KeyR'], tap: ['KeyR'] }, { name: 'walk2', sec: 3.0, keys: ['KeyW'], walk: true }, { name: 'stop2', sec: 2.0 },
    { name: 'walk3', sec: 1.4, keys: ['KeyW'], walk: true }, { name: 'stop3', sec: 1.6 }];
  let b = await boot('stopgo', {}); await page.evaluate((o) => __gate.setup(o), { hero: 'vee', walkV2: true, station: STATION });
  newFrames(); await page.exposeFunction('__gateFrameIndex', () => frames.n++).catch(() => {});
  const run = await page.evaluate(async ({ segs, video }) => {
    const capture = { seg: null, from: 0, to: 1e9, fn: async (o) => { if (!video) return; const views = await __gate.views(), label = `tick ${o.i} · ${(o.i / 120).toFixed(3)} s · ${o.seg} · ${o.proc} · grip ${o.grip}${o.tr ? ' · ' + o.tr : ''}`;
      const n = await window.__gateFrameIndex(); await window.__gateSave('frame:' + String(n).padStart(5, '0') + '.jpg', await __gate.composite(views, label)); } };
    const r = { samples: [], segs: [] };
    for (const s of segs) { capture.seg = s.name; const q = await __gate.run({ segs: [s], hz: 120, capture }); const off = r.samples.length;
      for (const o of q.samples) { o.i += off; r.samples.push(o); } for (const g of q.segs) r.segs.push({ ...g, from: g.from + off, to: g.to + off }); }
    return r;
  }, { segs: SEGS, video: VIDEO });
  errorsOf('stopgo', run, b, M);
  if (flag('--dump')) fs.writeFileSync(path.join(OUT, 'samples_stopgo.json'), JSON.stringify(run));
  if (VIDEO) M.video = { ticks: frames.n, idle_walk_stop_1x: ff(2, 'idle_walk_stop_1x.mp4', M), idle_walk_stop_05x: ff(1, 'idle_walk_stop_05x.mp4', M) };
  const seg = (n) => run.segs.find((q) => q.name === n), S = run.samples;
  const walkHip = (n) => { const q = seg(n); return mean(S.slice(q.from + 120, q.to).map((o) => o.hip[1] - o.p[1])); };
  M.passes.stopgo = {
    idleAfterStop: { sheathed: idleStats(S.slice(seg('stop1').to - 90, seg('stop1').to)), drawn: idleStats(S.slice(seg('stop2').to - 90, seg('stop2').to)) },
    hipHeightCm: { walkSheathed: r3(walkHip('walk1') * 100, 2), walkDrawn: r3(walkHip('walk2') * 100, 2), idleSheathed: r3(mean(S.slice(seg('stop1').to - 90, seg('stop1').to).map((o) => o.hip[1] - o.p[1])) * 100, 2),
      idleDrawn: r3(mean(S.slice(seg('stop2').to - 90, seg('stop2').to).map((o) => o.hip[1] - o.p[1])) * 100, 2) },
    transitions: Object.fromEntries(['stop1', 'draw', 'walk2', 'stop2', 'walk3', 'stop3'].map((n) => { const q = seg(n), a = Math.max(0, q.from - 30), z = Math.min(S.length, q.from + 60);
      return [n, { pops: popMetrics(S, a, z), hipRangeCm: r3((Math.max(...S.slice(a, z).map((o) => o.hip[1] - o.p[1])) - Math.min(...S.slice(a, z).map((o) => o.hip[1] - o.p[1]))) * 100, 2),
        lumbarRangeDeg: r3(range(S.slice(a, z).map(pitchOf('lumbUp')).filter((x) => x != null)), 2), chestRangeDeg: r3(range(S.slice(a, z).map(pitchOf('chestUp')).filter((x) => x != null)), 2) }]; })),
    walkSteadyPops: popMetrics(S, seg('walk1').from + 240, seg('walk1').to), drawnWalkSteadyPops: popMetrics(S, seg('walk2').from + 240, seg('walk2').to),
    plantedSlipCm: plantSlip(S), ikClampTicks: S.reduce((n, o) => n + (o.rigClamps || 0), 0), ikClampAt: S.flatMap((o, i) => o.rigClamps ? [{ i, proc: o.proc, by: o.rigBy }] : []).slice(0, 8), rigClampWorstMm: r3(Math.max(0, ...S.map((o) => o.rigClampWorst || 0)) * 1000, 3),
    spineWhileIdle: S.filter((o) => o.proc === 'procIdle').every((o) => o.lumbUp), nanTicks: S.filter((o) => o.nan).length,
    segments: run.segs.map((q) => ({ name: q.name, procs: [...new Set(S.slice(q.from, q.to).map((o) => o.proc))], grips: [...new Set(S.slice(q.from, q.to).map((o) => o.grip))], errors: q.errs.length })),
  };
  if (!flag('--idle-quick')) {
  await outsPass(M, beforeSrc);
  M.passes.hairActs = await page.evaluate(() => __gate.hairActs());
  // 4. control: Clyde, and Vee with the walk off, this tree against BEFORE's veemove/moves (identical expected)
  for (const [hero, v2] of [['clyde', false], ['vee', false], ['clyde', true]]) {
    const runs = {};
    for (const [tag, src] of [['now', {}], ['before', beforeSrc]]) { b = await boot(`${hero}-${v2}-${tag}`, src); await page.evaluate((o) => __gate.setup(o), { hero, walkV2: v2, station: STATION });
      runs[tag] = await page.evaluate(({ segs }) => __gate.run({ segs, hz: 120 }), { segs: LOCO_SEGS }); errorsOf(`${hero}-${v2}-${tag}`, runs[tag], b, M); }
    M.passes[`control_${hero}_walkV2${v2 ? 'On' : 'Off'}`] = { maxJointDeltaCm: trackDiff(runs.now.samples, runs.before.samples) };
  }
  }
  M.pageErrors = pageErrs().slice(0, 20);
  const st = M.passes.stopgo;
  M.ok = !M.errors.length && !M.pageErrors.length && st.nanTicks === 0 && st.ikClampTicks === 0 && st.plantedSlipCm.max <= 0.3 && st.spineWhileIdle;
  fs.writeFileSync(path.join(OUT, 'metrics.json'), JSON.stringify(M, null, 2) + '\n');
  const sh = M.passes.stand.sheathed;
  console.log(`${OUT}\n  ${M.ok ? 'OK' : 'CHECK'} · gpu ${JSON.stringify(M.gpu)}\n  stand: lumbar ${sh.lumbarDeg}° chest ${sh.chestDeg}° knees back ${sh.kneeBackDeg}° front ${sh.kneeFrontDeg}° · hip ${sh.hipCm} cm · width ${sh.ankleWidthCm} cm · ahead ${sh.aheadCm} cm\n  slip ${JSON.stringify(st.plantedSlipCm)} · clamps ${st.ikClampTicks} · errors ${M.errors.length + M.pageErrors.length}`);
  return M.ok;
}
const range = (x) => x.length ? Math.max(...x) - Math.min(...x) : null;
// the sword hand sheathed (2026-12-02, "her hand is coming right under her boobs"): where the right wrist is against her centre line and
// her shoulder, how far it is below the neck, and the elbow's bend
function handStats(W) {
  const rt = (o) => [-Math.cos(o.yaw), 0, Math.sin(o.yaw)], f = (o) => [Math.sin(o.yaw), 0, Math.cos(o.yaw)];
  const elbow = (o) => { const a = sub(o.shR, o.elR), b = sub(o.haR, o.elR); return 180 - deg(Math.acos(clamp(dot(a, b) / (len(a) * len(b)), -1, 1))); };
  return { rightOfCentreCm: r3(mean(W.map((o) => dot(sub(o.haR, o.hip), rt(o)))) * 100, 1), aheadOfHipCm: r3(mean(W.map((o) => dot(sub(o.haR, o.hip), f(o)))) * 100, 1),
    belowNeckCm: r3(mean(W.map((o) => o.neck[1] - o.haR[1])) * 100, 1), elbowDeg: r3(mean(W.map(elbow)), 1),
    fwdSwingCm: r3(range(W.map((o) => dot(sub(o.haR, o.hip), f(o)))) * 100, 1), minRightOfCentreCm: r3(Math.min(...W.map((o) => dot(sub(o.haR, o.hip), rt(o)))) * 100, 1),
    handAboveHipCm: r3(mean(W.map((o) => o.haR[1] - o.hip[1])) * 100, 1), elbowAboveHipCm: r3(mean(W.map((o) => o.elR[1] - o.hip[1])) * 100, 1),
    elbowOutOfCentreCm: r3(mean(W.map((o) => dot(sub(o.elR, o.hip), rt(o)))) * 100, 1),
    // the forearm's highest point under the neck (the chest's underside sits ~22-26 cm under it on her build)
    forearmTopBelowNeckCm: r3(mean(W.map((o) => o.neck[1] - Math.max(o.elR[1], o.haR[1]))) * 100, 1) };
}
const pitchOf = (k) => (o) => { const u = o[k]; if (!u) return null; const f = [Math.sin(o.yaw), 0, Math.cos(o.yaw)]; return deg(Math.atan2(dot(u, f), u[1])); };
function idleStats(W) { // the stand: forward pitch of each spine segment (+ forward), the torso line, the knees (back = weight), the stance
  const f = (o) => [Math.sin(o.yaw), 0, Math.cos(o.yaw)], rt = (o) => [-Math.cos(o.yaw), 0, Math.sin(o.yaw)];
  const back = (o) => dot(sub(o.ftR, o.ftL), f(o)) < 0 ? 'R' : 'L', front = (o) => back(o) === 'R' ? 'L' : 'R';
  const torso = W.map((o) => { const d = sub(o.neck, o.hip); return deg(Math.atan2(dot(d, f(o)), d[1])); }), head = W.map((o) => { const d = sub(o.head, o.neck); return deg(Math.atan2(dot(d, f(o)), d[1])); });
  return { ticks: W.length, procs: [...new Set(W.map((o) => o.proc))], idleV2: [...new Set(W.map((o) => o.idleV2))], idleOn: [...new Set(W.map((o) => o.idleOn))], spine: !!W[0]?.lumbUp, lumbarDeg: r3(mean(W.map(pitchOf('lumbUp')).filter((x) => x != null)), 2), chestDeg: r3(mean(W.map(pitchOf('chestUp')).filter((x) => x != null)), 2),
    hipToNeckDeg: r3(mean(torso), 2), neckToHeadDeg: r3(mean(head), 2), headAheadOfHipCm: r3(mean(W.map((o) => dot(sub(o.head, o.hip), f(o)))) * 100, 2),
    hipCm: r3(mean(W.map((o) => o.hip[1] - o.p[1])) * 100, 2), headCm: r3(mean(W.map((o) => o.head[1] - o.p[1])) * 100, 2),
    kneeBackDeg: r3(deg(mean(W.map((o) => kneeFlex(o, back(o))))), 1), kneeFrontDeg: r3(deg(mean(W.map((o) => kneeFlex(o, front(o))))), 1),
    ankleWidthCm: r3(mean(W.map((o) => Math.abs(dot(sub(o.ftR, o.ftL), rt(o))))) * 100, 2), aheadCm: r3(mean(W.map((o) => Math.abs(dot(sub(o.ftR, o.ftL), f(o))))) * 100, 2),
    pelvisRollDeg: r3(mean(W.filter((o) => o.pelvRt).map((o) => deg(Math.asin(clamp(o.pelvRt[1], -1, 1))))), 2), boots: !!W[0]?.bootR,
    handToHiltCm: W[0]?.grip === 1 && W[0].mouth ? r3(mean(W.map((o) => len(sub(o.haR, [o.mouth[0] - o.sdir[0] * 0.16, o.mouth[1] - o.sdir[1] * 0.16 + 0.021, o.mouth[2] - o.sdir[2] * 0.16])))) * 100, 2) : null,
    leftToSayaCm: W[0]?.mouth ? r3(mean(W.map((o) => len(sub(o.haL, [o.mouth[0] + o.sdir[0] * 0.12, o.mouth[1] + o.sdir[1] * 0.12, o.mouth[2] + o.sdir[2] * 0.12])))) * 100, 2) : null,
    bladePitchDeg: W[0]?.grip !== 1 && W[0]?.bDir ? r3(mean(W.map((o) => deg(Math.asin(clamp(o.bDir[1], -1, 1))))), 1) : null };
}
// planted slip outside the walk: a boot on the ground (no lift) keeps its contact point (the lower of heel and ball, both when level) still
function plantSlip(S) {
  const spans = [];
  for (const side of ['R', 'L']) { let run = null;
    for (let i = 1; i < S.length; i++) { const a = S[i - 1]['boot' + side], b = S[i]['boot' + side];
      const planted = a && b && a.lift === 0 && b.lift === 0 && S[i].i === S[i - 1].i + 1 && S[i].ground;
      if (!planted) { if (run) spans.push(run); run = null; continue; }
      const gy = b.groundY ?? S[i].p[1], dh = (b.heel[1] - gy), db = (b.ball[1] - gy), mv = (k) => Math.hypot(b[k][0] - a[k][0], b[k][2] - a[k][2]);
      const step = Math.abs(dh - db) < 0.002 ? Math.min(mv('heel'), mv('ball')) : dh < db ? mv('heel') : mv('ball');
      run = run || { side, from: S[i].i, cm: 0 }; run.cm += step * 100; run.to = S[i].i; }
    if (run) spans.push(run); }
  return { max: r3(Math.max(0, ...spans.map((x) => x.cm)), 3), spans: spans.length, worst: spans.sort((x, y) => y.cm - x.cm).slice(0, 3).map((x) => ({ ...x, cm: r3(x.cm, 3) })), limit: 0.3 };
}
async function runReview() {
  const settle = { name: 'idle', sec: 0.35 }, start = { name: 'walk', sec: 0.65, keys: ['KeyW'], walk: true };
  const run = { name: 'run', sec: 4.65, keys: ['KeyW'] }, stop = { name: 'stop', sec: 0.9 };
  const toggle = name => ({ name, sec: 1.15, keys: ['KeyW', 'KeyR'], tap: ['KeyR'] });
  const drawn = { name: 'drawn', sec: 2.45, keys: ['KeyW'] };
  const setup = { hero: 'vee', walkV2: true, station: STATION };
  const summaries = {};
  const record = async (label, segs, sheet, grip) => {
    const b = await boot(label, srcFiles);
    metrics.setup = await page.evaluate(o => __gate.setup(o), setup);
    metrics.gpu ??= await page.evaluate(() => {
      const gpu = window.WGPU, info = gpu?.adapter?.info;
      return { webgpu: !!gpu?.ready, backend: gpu?.backend, adapter: info?.description || info?.vendor, fallback: !!info?.isFallbackAdapter };
    });
    if (metrics.gpu.backend !== 'webgpu' || !/nvidia|4090|0x10de/i.test(metrics.gpu.adapter) || metrics.gpu.fallback) {
      throw new Error('vee-walk-review --run requires NVIDIA hardware WebGPU');
    }
    if (VIDEO) newFrames();
    const result = await page.evaluate(async ({ segs, sheet, label, grip, video, quick, strip }) => {
      let n = 0, first = null, next = 0, stripAt = null, stripN = 0;
      const capture = { seg: '*', from: 0, to: 1e9, fn: async (o, f) => {
        const phase = o.runPhase;
        // the anti-hitch strip: 16 consecutive frames 25 ms apart (every 3rd 120 Hz tick) from a right forefoot strike, deep in the steady run
        if (strip && stripAt === null && o.seg === 'run' && f >= 1.6 * 120 && o.v > 7.19 && o.events.some(e => e.type === 'forefoot' && e.side === 'R')) stripAt = f;
        if (strip && stripAt !== null && o.seg === 'run' && stripN < 16 && f - stripAt === stripN * 3) { await __gate.stripShot(o, stripN++); if (stripN === 16) await __gate.stripSheet('run_weight_strip.png', `Vee normal run (sheathed) · 16 consecutive frames, 25 ms apart (${(15 * 25)} ms, from a right forefoot strike at 7.2 m/s) · row 1: strict side, camera FIXED in the world, crop follows a constant-speed glide (yellow) · cyan = pelvis · row 2: play camera`); }
        if (first === null && o.seg === sheet && o.grip === grip && o.v > 7.19 && o.events.some(e => e.type === 'forefoot' && e.side === 'R')) first = Math.floor(phase);
        const cell = !quick && o.seg === sheet && first !== null && next < 8 && phase >= first + next / 8;
        if (!video && !cell) return;
        const views = await __gate.views(), mark = `${o.seg} · ${o.v.toFixed(2)} m/s · ${o.tr || (o.grip === 1 ? 'sheathed' : 'drawn')}`;
        if (cell) await __gate.cell(views, `${Math.round(next++ * 100 / 8)}% stride`, 1.08);
        if (video) await window.__gateSave('frame:' + String(n++).padStart(5, '0') + '.jpg', await __gate.composite(views, mark));
      } };
      const result = await __gate.run({ segs, capture });
      if (!quick) await __gate.sheet(`poses_run_${label}_3view.png`, `Vee normal run · ${label} · play / rear 3/4 35° / side 90°`);
      return { ...result, frames: n, cells: next, strip: stripN };
    }, { segs, sheet, label, grip, video: VIDEO, quick: QUICK, strip: label === 'sheathed' && !QUICK });
    errorsOf(label, result, b);
    const sample = runSegment(result, sheet);
    summaries[label] = { gait: runMetrics(sample), cells: result.cells, foley: result.samples.at(-1).foley, nanTicks: result.samples.filter(o => o.nan).length,
      transitions: result.segs.map(s => {
        const W = result.samples.slice(s.from, s.to);
        return { name: s.name, procs: [...new Set(W.map(o => o.proc))], states: [...new Set(W.map(o => o.st))],
          grip: W.at(-1).grip, coaxMaxWristErrorCm: r3(Math.max(0, ...W.map(o => o.coaxHandError || 0)) * 100),
          pops: popMetrics(result.samples, Math.max(0, s.from - 2), s.to) };
      }) };
    if (VIDEO) {
      frames.n = result.frames;
      summaries[label].video = { halfSpeedFrames: ff(1, `run_${label}_05x.mp4`) };
      if (label === 'sheathed') summaries[label].video.realSpeedFrames = ff(2, 'run_sheathed_1x.mp4');
    }
    if (flag('--dump')) fs.writeFileSync(path.join(OUT, `samples_${label}.json`), JSON.stringify(result));
  };
  await record('sheathed', [settle, start, run, stop], 'run', 1);
  await record('drawn', [settle, { ...run, sec: 0.7 }, toggle('draw'), drawn, toggle('sheathe'), stop], 'drawn', 3);
  Object.assign(metrics.passes, summaries);
  const b = await boot('run60', srcFiles);
  await page.evaluate(o => __gate.setup(o), setup);
  const parity = await page.evaluate(segs => __gate.run({ segs, hz: 60 }), [settle, start, run, stop]);
  errorsOf('run60', parity, b);
  const at60 = runMetrics(runSegment(parity, 'run')), at120 = summaries.sheathed.gait;
  const delta = {};
  for (const k of ['cadenceSpm', 'hipBobCm', 'flightShare', 'rearReachCm', 'spreadCm', 'horizontalSlipCm', 'verticalSlipCm', 'pelvisHzPeakToPeakCm', 'maxPelvisFwdVelRippleMs']) delta[k] = r3(at60[k] - at120[k]);
  metrics.passes.parity = { at60, delta };
  const circleBoot = await boot('turn-transitions', srcFiles);
  await page.evaluate(o => __gate.setup(o), setup);
  const circle = Array.from({ length: 16 }, (_, i) => ({ name: 'circle', sec: 0.22, keys: [['KeyW'], ['KeyD'], ['KeyS'], ['KeyA']][i % 4] }));
  const actions = [
    { name: 'sprint', sec: 0.72, keys: ['KeyW', 'ShiftLeft'], tap: ['ShiftLeft'] }, stop,
    { ...run, name: 'jumpIn', sec: 0.55 }, { name: 'jump', sec: 1.0, keys: ['KeyW', 'Space'], tap: ['Space'] },
    { name: 'dash', sec: 0.5, keys: ['KeyW', 'ShiftLeft'], tap: ['ShiftLeft'] }, stop,
    { ...run, name: 'attackIn', sec: 0.56 }, { name: 'attack', sec: 0.65, keys: ['KeyW', 'Mouse0'], tap: ['Mouse0'] },
    { ...run, name: 'parryIn', sec: 0.6 }, { name: 'parryGuard', sec: 0.58, keys: ['KeyW', 'Mouse2'] }, stop,
  ];
  const test = await page.evaluate(segs => __gate.run({ segs }), [settle, ...circle, stop, { ...run, sec: 0.8 }, ...actions]);
  errorsOf('turn-transitions', test, circleBoot);
  const turns = test.samples.filter(o => o.seg === 'circle' && o.proc === 'mvVeeRun');
  if (flag('--dump')) fs.writeFileSync(path.join(OUT, 'samples_turns_actions.json'), JSON.stringify(test));
  metrics.passes.circle = { runTicks: turns.length,
    maxWidthCm: r3(Math.max(0, ...turns.map(o => Math.abs(dot(sub(o.ftR, o.ftL), [-Math.cos(o.yaw), 0, Math.sin(o.yaw)])))) * 100),
    clampTicks: turns.filter(o => o.rigClamps).length, pops: popMetrics(turns) };
  metrics.passes.actions = test.segs.filter(s => actions.some(a => a.name === s.name)).map(s => {
    const W = test.samples.slice(s.from, s.to);
    return { name: s.name, states: [...new Set(W.map(o => o.st))], procs: [...new Set(W.map(o => o.proc))],
      guardTicks: W.filter(o => o.guard).length, parryTicks: W.filter(o => o.parry).length,
      clampTicks: W.filter(o => o.rigClamps).length, pops: popMetrics(test.samples, Math.max(0, s.from - 2), s.to) };
  });
  if (!QUICK) {
    const checks = {};
    for (const [label, src] of [['clyde', srcFiles], ['clydeBaseline', againstSrc]]) {
      const b = await boot(label, src);
      await page.evaluate(o => __gate.setup(o), { ...setup, hero: 'clyde' });
      checks[label] = await page.evaluate(segs => __gate.run({ segs }), LOCO_SEGS);
      errorsOf(label, checks[label], b);
    }
    metrics.passes.clydeRegression = trackDiff(checks.clyde.samples, checks.clydeBaseline.samples);
    metrics.passes.poseGolden = runGolden();
  }
  metrics.audio = await page.evaluate(() => ['stepHeelRun', 'stepClothRun'].map(name => {
    const def = Sound.DEEP[name], take = Deep.render(def.own, 0, {}, 48000);
    return { name, recipe: def.own, rank: Sound.rankOf(name), reference: def.ref(0), loudness: Deep.loudK(take.L, take.R, 48000) };
  }));
  metrics.antiHitch = { limits: { pelvisHzPeakToPeakCm: WEIGHT.hz, maxPelvisFwdVelRippleMs: WEIGHT.ripple }, ...Object.fromEntries(Object.entries(summaries).map(([k, s]) =>
    [k, { pelvisHzPeakToPeakCm: s.gait.pelvisHzPeakToPeakCm, maxPelvisFwdVelRippleMs: s.gait.maxPelvisFwdVelRippleMs, meanPelvisFwdVelRippleMs: s.gait.meanPelvisFwdVelRippleMs }])) };
  const clyde = metrics.passes.clydeRegression, golden = metrics.passes.poseGolden;
  metrics.weight = { limits: { hipBobCm: [WEIGHT.bob, WEIGHT.bobMax], chestPitchPeakToPeak: WEIGHT.chest, pelvisHzPeakToPeakCm: WEIGHT.hz, maxPelvisFwdVelRippleMs: WEIGHT.ripple, treadSlipCm: 0, ikClamps: 0 },
    ...Object.fromEntries(Object.entries(summaries).map(([k, s]) => { const g = s.gait; return [k, { hipBobCm: g.hipBobCm, chestPitchPeakToPeak: g.spineDeg.chest.peakToPeak, headPitchPeakToPeak: g.spineDeg.head.peakToPeak,
      shoulderSettleCm: g.shoulderCm, pelvicRollDeg: g.spineDeg.hipRoll, loadKneeDeg: g.kneeDeg.load, pelvisHzPeakToPeakCm: g.pelvisHzPeakToPeakCm, maxPelvisFwdVelRippleMs: g.maxPelvisFwdVelRippleMs,
      treadSlipCm: [g.horizontalSlipCm, g.verticalSlipCm], ikClamps: g.clampTicks }]; })),
    consoleAndPageErrors: metrics.errors.length + pageErrs().length, clydeMaxDiffCm: clyde ? Math.max(...Object.values(clyde)) : null,
    poseGolden: golden ? `${golden.items - (golden.moved?.length || 0) - (golden.gone?.length || 0)}/${golden.items}` : null };
  metrics.pageErrors = pageErrs();
  metrics.ok = !metrics.errors.length && !metrics.pageErrors.length && Object.values(summaries).every(s => {
    const g = s.gait;
    return (QUICK || s.cells === 8) && !s.nanTicks && !g.clampTicks && g.cadenceSpm >= 205 && g.cadenceSpm <= 230 &&
      g.horizontalSlipCm <= 0.3 && g.verticalSlipCm <= 0.3 && g.pelvisHzPeakToPeakCm <= WEIGHT.hz && g.maxPelvisFwdVelRippleMs <= WEIGHT.ripple &&
      g.hipBobCm >= WEIGHT.bob && g.hipBobCm <= WEIGHT.bobMax && g.spineDeg.chest.peakToPeak >= WEIGHT.chest;
  }) && (!metrics.passes.clydeRegression || Object.values(metrics.passes.clydeRegression).every(v => v === 0)) &&
    (!metrics.passes.poseGolden || metrics.passes.poseGolden.status === 0);
  fs.writeFileSync(path.join(OUT, 'metrics.json'), JSON.stringify(metrics, null, 2) + '\n');
  console.log(`${OUT}\n  ${metrics.ok ? 'OK' : 'ERRORS'} · ${metrics.gpu.adapter} · ${at120.speed} m/s · ${at120.cadenceSpm} spm · duty ${at120.duty} · tread slip ${at120.horizontalSlipCm}/${at120.verticalSlipCm} cm · clamps ${at120.clampTicks}` +
    `\n  anti-hitch: pelvis hz p2p ${at120.pelvisHzPeakToPeakCm} cm (<= ${WEIGHT.hz}) · fwd velocity ripple max ${at120.maxPelvisFwdVelRippleMs} m/s (<= ${WEIGHT.ripple}) · drawn ${summaries.drawn.gait.pelvisHzPeakToPeakCm} cm / ${summaries.drawn.gait.maxPelvisFwdVelRippleMs} m/s` +
    `\n  weight: hip travel ${at120.hipBobCm} cm (${WEIGHT.bob}-${WEIGHT.bobMax}) · chest nod p2p ${at120.spineDeg.chest.peakToPeak}° (>= ${WEIGHT.chest}) · head ${at120.spineDeg.head.peakToPeak}° · shoulders ${at120.shoulderCm} cm · pelvic roll p2p ${at120.spineDeg.hipRoll.peakToPeak}° · load knee ${at120.kneeDeg.load}°`);
  return metrics.ok;
}

function runGolden() {
  // The checked-in golden predates Beat 1. Compare exact solver hashes from the two revisions using a capture-local golden.
  const dir = fs.mkdtempSync(path.join(OUT, '.golden-')), js = path.join(dir, 'js'), tool = path.join(dir, 'dev', 'tools');
  fs.mkdirSync(js); fs.mkdirSync(tool, { recursive: true });
  for (const f of ['pose-golden.mjs', 'rig-node.mjs', 'hide-windows.mjs']) fs.copyFileSync(path.join(ROOT, 'dev', 'tools', f), path.join(tool, f));
  const run = args => spawnSync(process.execPath, [path.join(tool, 'pose-golden.mjs'), ...args], { cwd: dir, encoding: 'utf8', windowsHide: true });
  const names = ['util', 'rig', 'anims', 'dress', 'player', 'clyde', 'heavy', 'pull', 'veemove', 'vee-combat', 'dress-heads', 'dress-builds', 'dress-suits', 'dress-vee', 'dress-figure'];
  try {
    for (const name of names) { const t = show(AGAINST, name); if (t) fs.writeFileSync(path.join(js, name + '.js'), t); }
    const baseline = run(['write']);
    if (baseline.status !== 0) return { status: baseline.status, error: baseline.stderr };
    for (const name of names) fs.copyFileSync(path.join(ROOT, 'js', name + '.js'), path.join(js, name + '.js'));
    const current = run(['--json']);
    return { status: current.status, against: AGAINST, ...(current.stdout ? JSON.parse(current.stdout) : { error: current.stderr }) };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

function runSegment(run, name) {
  const seg = run.segs.find(s => s.name === name), hz = run.samples[seg.from].hz;
  return run.samples.slice(seg.from + Math.round(0.55 * hz), seg.to).filter(o => o.proc === 'mvVeeRun' && o.v > 7.19);
}

// the run's weight (2026-12-02, the user on f3a2fed1: "almost like she has no weight"): the hips' travel, the chest's nod, and the anti-hitch
// guardrails kept (the pelvis' fore-aft offset and its forward speed against hers)
const WEIGHT = { bob: 7.2, bobMax: 8.2, chest: 5.0, hz: 1.6, ripple: 0.35 };
function runMetrics(W) {
  if (!W.length) return { nanTicks: 1 };
  const strike = [], toe = [], load = [], swing = [], reaches = [], spreads = [], width = [], heights = [];
  const bands = {};
  let flight = 0, hSlip = 0, vSlip = 0, minFlightTread = Infinity;
  for (const o of W) {
    const fwd = [Math.sin(o.yaw), 0, Math.cos(o.yaw)], rt = [-fwd[2], 0, fwd[0]];
    const gap = dot(sub(o.ftR, o.ftL), fwd);
    heights.push(o.hip[1] - o.p[1]);
    width.push(Math.abs(dot(sub(o.ftR, o.ftL), rt)));
    if (!o.bootR.down && !o.bootL.down) {
      flight++;
      for (const B of [o.bootR, o.bootL]) minFlightTread = Math.min(minFlightTread, B.heel[1] - B.groundY, B.tread[1] - B.groundY);
    }
    for (const e of o.events) if (e.type === 'forefoot') strike.push(e.t);
    for (const s of ['R', 'L']) {
      const B = o['boot' + s], k = deg(kneeFlex(o, s));
      if (B.down) {
        const initial = bands[s] || (bands[s] = B.tread);
        hSlip = Math.max(hSlip, Math.hypot(B.tread[0] - initial[0], B.tread[2] - initial[2]));
        vSlip = Math.max(vSlip, Math.abs(B.tread[1] - B.groundY));
        if (B.phase >= 0.4 * o.runDuty && B.phase <= 0.52 * o.runDuty) load.push(k);
      } else {
        delete bands[s];
        swing.push(k);
      }
      if (B.phase >= o.runDuty - 0.003 && B.phase <= o.runDuty + 0.041) {
        toe.push(k); reaches.push(-dot(sub(o['ft' + s], o.hip), fwd)); spreads.push(Math.abs(gap));
      }
    }
  }
  const spread = x => Math.max(...x) - Math.min(...x), degrees = key => W.map(o => deg(o.spine[key]));
  // the anti-hitch guardrails: the pelvis' forward offset from her root (the old out.hz slingshot), and its world forward velocity against
  // the run's own speed, by central differences over consecutive ticks (2026-12-02: c8688e7a surged ~+5.6 m/s in every flight)
  const fwdOf = o => [Math.sin(o.yaw), 0, Math.cos(o.yaw)], hz = W[0].hz, ripple = [];
  const hzOff = W.map(o => dot(sub(o.hip, o.p), fwdOf(o)));
  for (let i = 1; i < W.length - 1; i++) {
    const a = W[i - 1], b = W[i], c = W[i + 1]; if (a.i !== b.i - 1 || c.i !== b.i + 1) continue;
    ripple.push(Math.abs(dot(sub(c.hip, a.hip), fwdOf(b)) * hz / 2 - b.v));
  }
  const series = key => ({ mean: r3(mean(degrees(key))), peakToPeak: r3(spread(degrees(key))) });
  const lead = W.flatMap(o => ['R', 'L'].filter(s => o['boot' + s].down && o['boot' + s].phase <= 0.018).map(s => deg(kneeFlex(o, s))));
  const cadence = 60 * (strike.length - 1) / (strike.at(-1) - strike[0]);
  return { speed: r3(mean(W.map(o => o.v))), cadenceSpm: r3(cadence), strideHz: r3(cadence / 120),
    duty: r3((1 - flight / W.length) / 2), flightShare: r3(flight / W.length), minFlightTreadCm: r3(minFlightTread * 100),
    hipBobCm: r3(spread(heights) * 100), rearReachCm: r3(Math.max(...reaches) * 100), spreadCm: r3(Math.max(...spreads) * 100),
    ankleWidthCm: r3(mean(width) * 100), kneeDeg: { strike: r3(mean(lead)), load: r3(mean(load)), trail: r3(mean(toe)), swing: r3(Math.max(...swing)) },
    spineDeg: Object.fromEntries(['lumbar', 'chest', 'twist', 'hipYaw', 'hipRoll', 'head'].map(k => [k, series(k)])), shoulderCm: r3(spread(W.map(o => o.spine.shoulder)) * 100),
    horizontalSlipCm: r3(hSlip * 100), verticalSlipCm: r3(vSlip * 100), clampTicks: W.filter(o => o.rigClamps).length,
    pelvisHzPeakToPeakCm: r3(spread(hzOff) * 100), poseHzPeakToPeakCm: r3(spread(W.map(o => o.poseHz)) * 100), maxPelvisFwdVelRippleMs: r3(Math.max(0, ...ripple)),
    meanPelvisFwdVelRippleMs: r3(mean(ripple)), rate: r3(mean(W.map(o => o.runRate))), stanceDuty: r3(mean(W.map(o => o.runDuty))),
    rightHand: handStats(W),
    maxBootErrorMm: r3(Math.max(...W.flatMap(o => [o.bootR.err, o.bootL.err])) * 1000),
    signals: signalCounts(W), nanTicks: W.filter(o => o.nan).length };
}

// ── the sheathed sword hand at rest (2026-12-02): standing in each revision, walking in this tree, six views each ──────────────────────
async function handReview() {
  const revs = opt('--hand-revs', 'c8688e7a,f3a2fed1').split(',').filter(Boolean), M = { tool: 'dev/tools/vee-walk-review.mjs --hand', head: git('rev-parse', 'HEAD').trim(), revs, errors: [], passes: {} };
  const STAND = [{ name: 'stand', sec: 2.2 }], WALK = [{ name: 'walk', sec: 2.25, keys: ['KeyW'], walk: true }];
  const take = async (label, sources, rows) => {
    const b = await boot(label, sources);
    M.gpu = M.gpu || await page.evaluate(() => { const gpu = window.WGPU, info = gpu?.adapter?.info; return { webgpu: !!gpu?.ready, adapter: info?.description || info?.vendor || null, fallback: !!info?.isFallbackAdapter }; });
    if (!M.gpu.webgpu || !/nvidia|4090|0x10de/i.test(M.gpu.adapter || '') || M.gpu.fallback) throw new Error('vee-walk-review --hand requires NVIDIA hardware WebGPU');
    await page.evaluate((o) => __gate.setup(o), { hero: 'vee', walkV2: true, station: STATION });
    const out = [];
    for (const r of rows) {
      const run = await page.evaluate(async ({ segs, label }) => { const q = await __gate.run({ segs, hz: 120 }); await __gate.row(await __gate.views(__gate.VIEWS6), label); return q; }, { segs: r.segs, label: r.label });
      errorsOf(label + ':' + r.label, run, b, M); out.push({ label: r.label, stats: handStats(run.samples.slice(-60)), idle: idleStats(run.samples.slice(-60)), clamps: run.samples.reduce((n, o) => n + (o.rigClamps || 0), 0) });
    }
    const urls = await page.evaluate(() => __gate.rows.map((r) => r.map((c) => c.toDataURL('image/png'))));
    return { out, urls };
  };
  const rows = [], all = [];
  for (const rev of revs) {
    const src = Object.fromEntries(['veemove', 'moves'].map((f) => [`js/${f}.js`, git('show', `${rev}:js/${f}.js`)]));
    const r = await take(rev, src, [{ label: `${rev} standing sheathed`, segs: STAND }]); rows.push(...r.urls); all.push(...r.out.map((x) => ({ rev, ...x })));
  }
  const now = await take('now', {}, [{ label: 'NEW standing sheathed', segs: STAND }, { label: 'NEW walking sheathed', segs: WALK }]);
  rows.push(...now.urls); all.push(...now.out.map((x) => ({ rev: 'working tree', ...x })));
  await page.evaluate(async ({ urls, name, title }) => { const load = (u) => new Promise((ok) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); ok(c); }; im.src = u; });
    __gate.rows.length = 0; for (const r of urls) __gate.rows.push(await Promise.all(r.map(load))); return __gate.rowSheet(name, title); },
    { urls: rows, name: 'sheet_hand_on_sword_fix.png', title: `Vee's sheathed sword hand · rows: ${revs.join(' standing · ')} standing · NEW standing · NEW walking · play / rear 3/4 / side / front 3/4 / front / front torso` });
  M.passes.rows = all;
  // the coaxial draw and sheathe out of the new rest and back into it: standing, then walking, then a run and its stop (0.5x video, three views)
  const DS = [{ name: 'stand', sec: 1.2 }, { name: 'draw', sec: 1.5, keys: ['KeyR'], tap: ['KeyR'] }, { name: 'standDrawn', sec: 0.8 }, { name: 'sheathe', sec: 1.8, keys: ['KeyR'], tap: ['KeyR'] },
    { name: 'settle', sec: 1.0 }, { name: 'walk', sec: 1.2, keys: ['KeyW'], walk: true }, { name: 'walkDraw', sec: 1.5, keys: ['KeyW', 'KeyR'], tap: ['KeyR'], walk: true },
    { name: 'walkSheathe', sec: 1.8, keys: ['KeyW', 'KeyR'], tap: ['KeyR'], walk: true }, { name: 'stop', sec: 1.4 }, { name: 'run', sec: 1.2, keys: ['KeyW'] }, { name: 'runStop', sec: 1.6 }];
  const b = await boot('drawSheathe', {}); await page.evaluate((o) => __gate.setup(o), { hero: 'vee', walkV2: true, station: STATION });
  if (VIDEO) newFrames();
  const ds = await page.evaluate(async ({ segs, video }) => { let n = 0;
    const capture = { seg: '*', from: 0, to: 1e9, fn: async (o) => { if (!video || !['draw', 'sheathe', 'walkDraw', 'walkSheathe', 'run', 'runStop'].includes(o.seg)) return; const views = await __gate.views();
      await window.__gateSave('frame:' + String(n++).padStart(5, '0') + '.jpg', await __gate.composite(views, `${o.seg} · ${o.tr || (o.grip === 1 ? 'sheathed' : 'drawn')} · ${o.v.toFixed(2)} m/s`)); } };
    const r = await __gate.run({ segs, capture }); return { ...r, frames: n }; }, { segs: DS, video: VIDEO });
  errorsOf('drawSheathe', ds, b, M);
  if (VIDEO) { frames.n = ds.frames; M.video = { draw_sheathe_rest_05x: ff(1, 'draw_sheathe_rest_05x.mp4', M) }; }
  M.passes.drawSheathe = ds.segs.map((q) => { const W = ds.samples.slice(q.from, q.to); return { name: q.name, grip: W.at(-1).grip, procs: [...new Set(W.map((o) => o.proc))],
    coaxMaxWristErrorMm: r3(Math.max(0, ...W.map((o) => o.coaxHandError || 0)) * 1000, 2), clampTicks: W.filter((o) => o.rigClamps).length, pops: popMetrics(ds.samples, Math.max(0, q.from - 2), q.to) }; });
  M.pageErrors = pageErrs().slice(0, 20);
  M.ok = !M.errors.length && !M.pageErrors.length && all.every((x) => !x.clamps) && M.passes.drawSheathe.every((q) => !q.clampTicks && q.coaxMaxWristErrorMm <= 25);
  fs.writeFileSync(path.join(OUT, 'metrics_hand.json'), JSON.stringify(M, null, 2) + '\n');
  console.log(`${OUT}\n  ${M.ok ? 'OK' : 'CHECK'} · ${M.gpu.adapter}\n` + M.passes.drawSheathe.map((q) => `  ${q.name}: grip ${q.grip} · coax wrist ${q.coaxMaxWristErrorMm} mm · clamps ${q.clampTicks} · pops hip ${q.pops.hipVertMm} mm, joint ${q.pops.jointMm} mm (${q.pops.joint})`).join('\n') + '\n' + all.map((x) => `  ${x.label}: hand ${x.stats.handAboveHipCm} cm over the hip, ${x.stats.rightOfCentreCm} cm right, elbow ${x.stats.elbowAboveHipCm} cm over the hip / ${x.stats.elbowOutOfCentreCm} cm out, forearm top ${x.stats.forearmTopBelowNeckCm} cm under the neck, hilt ${x.idle.handToHiltCm} cm, saya ${x.idle.leftToSayaCm} cm, clamps ${x.clamps}`).join('\n'));
  return M.ok;
}
if (HAND) {
  let ok = false;
  try { ok = await handReview(); } finally { await H0.close(); if (frames.dir) fs.rmSync(frames.dir, { recursive: true, force: true }); }
  process.exit(ok ? 0 : 1);
}
if (RUN) {
  let ok = false;
  try { ok = await runReview(); } finally { await H0.close(); if (frames.dir) fs.rmSync(frames.dir, { recursive: true, force: true }); }
  process.exit(ok ? 0 : 1);
}
if (flag('--idle')) {
  let ok = false;
  try { ok = await idleReview(); } finally { await H0.close(); if (frames.dir) fs.rmSync(frames.dir, { recursive: true, force: true }); }
  process.exit(ok ? 0 : 1);
}
try {
  // 1. Vee, the walk under review, 120 Hz, captured
  let b = await boot('vee120', {}); metrics.gpu = await page.evaluate(() => {
    const gpu = window.WGPU, info = gpu?.adapter?.info;
    return { webgpu: !!gpu?.ready, backend: gpu?.backend || 'webgl', adapter: info?.description || info?.vendor || null, fallback: !!info?.isFallbackAdapter };
  });
  if (metrics.gpu.backend !== 'webgpu' || !metrics.gpu.adapter || metrics.gpu.fallback || /swiftshader|software/i.test(metrics.gpu.adapter)) {
    throw new Error('vee-walk-review requires hardware WebGPU');
  }
  metrics.setup = await page.evaluate((o) => __gate.setup(o), { hero: 'vee', walkV2: WALK_V2, station: STATION });
  newFrames();
  await page.exposeFunction('__gateFrameIndex', () => frames.n++).catch(() => {});
  const vee = await page.evaluate(async ({ segs, video }) => {
    let sheetFrom = -1; const cellTicks = new Set();
    const capture = { seg: 'walk', from: 2.0, to: 6.0, fn: async (o, f) => {
      if (sheetFrom < 0 && (o.ev || []).some((e) => e[0] === 'heel' && e[1] === 'R')) { sheetFrom = f; for (let k = 0; k < 8; k++) cellTicks.add(f + Math.round(k * 120 / 8 / (Player.vm?.walk?.rate || 1.25))); }
      const want = cellTicks.has(f); if (!video && !want) return;
      const views = await __gate.views(), label = `tick ${o.i} · ${(o.i / 120).toFixed(3)} s · ${o.proc} · R:${o.bootR?.band || '-'} L:${o.bootL?.band || '-'}`;
      if (want) await __gate.cell(views, `t${o.i} R:${o.bootR?.band || '-'} L:${o.bootL?.band || '-'}`);
      if (video) { const n = await window.__gateFrameIndex(); await window.__gateSave('frame:' + String(n).padStart(5, '0') + '.jpg', await __gate.composite(views, label)); }
    } };
    const r = await __gate.run({ segs, hz: 120, capture });
    await __gate.sheet('poses_sheathed_3view.png', `Vee SHEATHED walk · one stride from a right heel strike · play / rear 3/4 35° / side 90° · ${window.VEE_WALK_V2 ? 'walk v2' : 'default walk'}`);
    return r;
  }, { segs: VEE_SEGS, video: VIDEO });
  const n120 = errorsOf('vee120', vee, b);
  if (VIDEO) metrics.videoSheathed = { ticks: frames.n, walk_sheathed_1x: ff(2, 'walk_sheathed_1x.mp4'), walk_sheathed_05x: ff(1, 'walk_sheathed_05x.mp4') };
  metrics.hairActs = await page.evaluate(() => __gate.hairActs());
  if (flag('--dump')) fs.writeFileSync(path.join(OUT, 'samples_vee120.json'), JSON.stringify(vee));
  const segOf = (run, name) => run.segs.find((s) => s.name === name);
  const walkSeg = segOf(vee, 'walk'), steady = [walkSeg.from + 240, walkSeg.to];
  const walkProcShare = vee.samples.slice(...steady).filter((o) => o.proc === 'mvVeeWalk').length / (steady[1] - steady[0]);
  metrics.passes.vee120 = { errors: n120, walk: walkMetrics(vee.samples, ...steady), walkProcShare: r3(walkProcShare), pops: popMetrics(vee.samples), signals: signalCounts(vee.samples),
    rush: (() => { const seg = (n) => { const q = vee.segs.find((x) => x.name === n); return vee.samples.slice(q.from, q.to); }, load = [...seg('charge'), ...seg('launch')];
      return { chargeTicks: load.filter((o) => o.rushCharge > 0).length, rushTicks: load.filter((o) => o.rush).length, maxSmearDuringLoadAndLaunch: Math.max(0, ...load.filter((o) => o.rushCharge > 0 || o.rush || o.st === 'launch').map((o) => o.smear)),
        rushReleaseEvents: load.reduce((n, o) => n + (o.ev || []).filter((e) => e[0] === 'rushRelease').length, 0) }; })(),
    nanTicks: vee.samples.filter((o) => o.nan).length, clockGlitches: vee.samples.filter((o, k) => k && o.dtT != null && o.dtT > 1 / 120 + 1e-6).length, hitstopTicks: vee.samples.filter((o, k) => k && o.dtT === 0).length,
    segments: vee.segs.map((s) => { const S = vee.samples.slice(s.from, s.to), procs = [...new Set(S.map((o) => o.proc))], states = [...new Set(S.map((o) => o.st))];
      return { name: s.name, procs, states, errors: s.errs.length, nan: S.filter((o) => o.nan).length, pops: popMetrics(vee.samples, Math.max(0, s.from - 2), Math.min(vee.samples.length, s.to + 2)), endSpeed: r3(S.at(-1).v), endGrip: S.at(-1).grip }; }) };
  // 1b. the drawn walk: R mid-walk (the draw on the move), the calm forward carry, R again to sheathe, the stop
  b = await boot('drawn120', {}); await page.evaluate((o) => __gate.setup(o), { hero: 'vee', walkV2: WALK_V2, station: STATION });
  newFrames();
  const drawn = await page.evaluate(async ({ segs, video }) => {
    __gate.cells.length = 0; let sheetFrom = -1; const cellTicks = new Set();
    const capture = { seg: 'drawWalk', from: 0, to: 5.6, fn: async (o, f) => {
      if (f >= 2.4 * 120 && sheetFrom < 0 && (o.ev || []).some((e) => e[0] === 'heel' && e[1] === 'R')) { sheetFrom = f; for (let k = 0; k < 8; k++) cellTicks.add(f + Math.round(k * 120 / 8 / (Player.vm?.walk?.rate || 1.25))); }
      const want = cellTicks.has(f); if (!(video && f < 4.2 * 120) && !want) return;
      const views = await __gate.views(), label = `DRAWN · tick ${o.i} · ${(o.i / 120).toFixed(3)} s · ${o.proc} · grip ${o.grip}${o.tr ? ' · ' + o.tr : ''} · R:${o.bootR?.band || '-'} L:${o.bootL?.band || '-'}`;
      if (want) await __gate.cell(views, `t${o.i} R:${o.bootR?.band || '-'} L:${o.bootL?.band || '-'}`);
      if (video && f < 4.2 * 120) { const n = await window.__gateFrameIndex(); await window.__gateSave('frame:' + String(n).padStart(5, '0') + '.jpg', await __gate.composite(views, label)); }
    } };
    const r = await __gate.run({ segs, hz: 120, capture });
    await __gate.sheet('poses_drawn_3view.png', `Vee DRAWN walk (R) · one stride from a right heel strike · play / rear 3/4 35° / side 90° · ${window.VEE_WALK_V2 ? 'walk v2' : 'default walk'}`);
    return r;
  }, { segs: DRAWN_SEGS, video: VIDEO });
  const nDrawn = errorsOf('drawn120', drawn, b);
  if (VIDEO) metrics.videoDrawn = { ticks: frames.n, walk_drawn_05x: ff(1, 'walk_drawn_05x.mp4') };
  { const dw = drawn.segs.find((x) => x.name === 'drawWalk');
    metrics.passes.drawn120 = { errors: nDrawn, walk: walkMetrics(drawn.samples, dw.from + 300, dw.to), pops: popMetrics(drawn.samples), signals: signalCounts(drawn.samples),
      nanTicks: drawn.samples.filter((o) => o.nan).length, foley: drawn.samples.at(-1).foley,
      segments: drawn.segs.map((s) => { const S = drawn.samples.slice(s.from, s.to); return { name: s.name, procs: [...new Set(S.map((o) => o.proc))], grips: [...new Set(S.map((o) => o.grip))], trs: [...new Set(S.map((o) => o.tr).filter(Boolean))], held: S.at(-1).held, errors: s.errs.length, pops: popMetrics(drawn.samples, Math.max(0, s.from - 2), Math.min(drawn.samples.length, s.to + 2)) }; }) }; }
  metrics.passes.vee120.foley = vee.samples.at(-1).foley;
  metrics.audio = await page.evaluate(() => { try { return { deep: Sound.deepStats, walkSounds: ['stepHeel', 'stepFore', 'stepCloth', 'sheathSettle'].map((k) => [k, !!Sound.DEEP?.[k]]) }; } catch (e) { return { error: String(e) }; } });
  // 2. 60 vs 120 Hz parity: the same run, two fixed steps a frame
  b = await boot('vee60', {}); await page.evaluate((o) => __gate.setup(o), { hero: 'vee', walkV2: WALK_V2, station: STATION });
  const vee60 = await page.evaluate(({ segs }) => __gate.run({ segs, hz: 60 }), { segs: VEE_SEGS.slice(0, 3) });
  errorsOf('vee60', vee60, b);
  const w60 = vee60.segs.find((s) => s.name === 'walk'), m60 = walkMetrics(vee60.samples, w60.from + 120, w60.to), m120 = metrics.passes.vee120.walk;
  const endOf = (run, name) => { const s = run.samples[run.segs.find((q) => q.name === name).to - 1]; return [s.p[0], s.p[2]]; };
  const e120 = endOf(vee, 'walk'), e60 = endOf(vee60, 'walk');
  metrics.passes.parity = { at60: m60, delta: { cadenceSpm: r3(m60.cadenceSpm - m120.cadenceSpm, 2), hipBobCm: r3(m60.hipBobCm.mean - m120.hipBobCm.mean, 3), leadKneeDeg: r3(m60.kneeDeg.leadAtHeel - m120.kneeDeg.leadAtHeel, 2),
    treadSlipMaxCm: r3(m60.treadSlipCm.max - m120.treadSlipCm.max, 3), endPosCm: r3(Math.hypot(e60[0] - e120[0], e60[1] - e120[1]) * 100, 3) } };
  // 3. Clyde and the default Vee (walk v2 off): this tree against AGAINST's Beat-0 files, same seed, same inputs
  if (!QUICK) for (const hero of ['clyde', 'vee']) {
    const runs = {};
    for (const [tag, src] of [['now', {}], ['again', {}], ['against', againstSrc]]) {
      b = await boot(`${hero}-${tag}`, src); await page.evaluate((o) => __gate.setup(o), { hero, walkV2: false, station: STATION });
      runs[tag] = await page.evaluate(({ segs }) => __gate.run({ segs, hz: 120 }), { segs: LOCO_SEGS }); errorsOf(`${hero}-${tag}`, runs[tag], b);
    }
    metrics.passes[hero === 'clyde' ? 'clydeRegression' : 'veeDefaultVsAgainst'] = { maxJointDeltaCm: trackDiff(runs.now.samples, runs.against.samples), noiseFloorCm: trackDiff(runs.now.samples, runs.again.samples), pops: popMetrics(runs.now.samples), popsAgainst: popMetrics(runs.against.samples) };
  }
  metrics.pageErrors = pageErrs().slice(0, 20);
} finally { await H0.close(); }

if (frames.dir) fs.rmSync(frames.dir, { recursive: true, force: true });
metrics.ok = !metrics.errors.length && !metrics.pageErrors?.length && metrics.passes.vee120?.nanTicks === 0 && (QUICK || metrics.passes.drawn120?.nanTicks === 0);
if (WALK_V2) metrics.ok &&= metrics.passes.vee120.walkProcShare === 1 && metrics.passes.vee120.walk.treadSlipCm.pass && metrics.passes.drawn120.walk.treadSlipCm.pass;
fs.writeFileSync(path.join(OUT, 'metrics.json'), JSON.stringify(metrics, null, 2) + '\n');
const m = metrics.passes.vee120?.walk;
console.log(`${OUT}\n  ${metrics.ok ? 'OK' : 'ERRORS'} · gpu ${JSON.stringify(metrics.gpu)}${m ? `\n  walk: ${m.speed} m/s · ${m.cadenceSpm} spm · duty ${m.duty.R}/${m.duty.L} · bob ${m.hipBobCm.mean} cm · width ${m.ankleWidthCm.mean} cm · slip max ${m.treadSlipCm.max} cm · knee lead ${m.kneeDeg.leadAtHeel}° toe-off ${m.kneeDeg.atToeOff}° · clamps ${JSON.stringify(m.ikClamp)}` : ''}`);
process.exit(metrics.ok ? 0 : 1);
