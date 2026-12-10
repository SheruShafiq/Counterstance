// Vee's vault on the RTX 4090, per draft (Try options -> Vault: shipped, A, B), over Station 6's three vault hurdles (0.6, 0.9, 1.2 m):
// a sprint, an ultra sprint (the charged rush), a jog with the jump button, and a standing jump-button vault at each height.
//   node dev/tools/vee-vault.mjs <variant,...|all> [take,...|all] [--out dir]
// Output: <out>/<variant>/log/<take>.json (every frame: state, speed, root, joints, the shoulders, the torso's pitch and roll, the head's up,
// the lowest point of each body part against the floor and how deep any of it is inside a hurdle, the saya's lowest point), and with
// FRAMES=1 side (tracking, her left), chase (the game's) and fix (held on the hurdle, from her right) frames to <out>/<variant>/frames/<take>_<cam>/ (labelled; DRAFT burned in on A and B). Dirty js files are served
// from HEAD except MINE (the vault's: movement.js and Vee's move files; BASE=<commit> serves those from that commit). Read them with dev/tools/vee-vault-report.mjs. (2026-12-09)
import { open, ROOT, SOFTWARE } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
if (SOFTWARE) throw Error('A hardware adapter is required');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i < 0 ? d : argv[i + 1]; }, pos = argv.filter((a, i) => !a.startsWith('--') && !(i && argv[i - 1].startsWith('--')));
const VARS = !pos[0] || pos[0] === 'all' ? ['shipped', 'A', 'B'] : pos[0].split(',');
const ONLY = pos[1] && pos[1] !== 'all' ? pos[1].split(',') : null;
const OUT = path.resolve(ROOT, opt('--out', path.join('scratch', 'vee_moves', 'vault', 'cap'))), FRAMES = process.env.FRAMES === '1', W = 1280, H = 720;
const MINE = ['js/movement.js', 'js/veemove.js', 'js/vee-gait.js', 'js/vee-air.js', 'js/vee-combat.js', 'js/variant.js', 'js/dress-figure.js', 'js/rig.js'];
const CAMS = (process.env.CAMS || 'side,chase,fix').split(','); // (front: a front three-quarter from her right, tracking)

// st 5: Station 6, the hurdles at x -20, near faces z 19.4 (0.6 m), 25.4 (0.9 m), 31.4 (1.2 m); 37.4 (1.6 m) is a mantle
const FACES = [19.4, 25.4, 31.4];
const TAKES = String.raw`({
  sprint: { N: 230, setup: (P) => { P.z = 4; }, plan: (f) => ({ fwd: true, dash: f === 10 || f === 11 }) },
  ultra:  { N: 330, setup: (P) => { P.z = -37; }, plan: (f) => ({ fwd: true, dash: f === 10 || f === 11 || (f >= 60 && f < 140) }) },
  jog:    { N: 300, setup: (P) => { P.z = 8; }, plan: (f, P) => ({ fwd: true, jump: press(P) }) },
  stand06: { N: 100, setup: (P) => { P.z = 19.4 - 0.37; }, plan: (f) => ({ fwd: f >= 5, jump: f === 25 || f === 26 }) },
  stand09: { N: 100, setup: (P) => { P.z = 25.4 - 0.37; }, plan: (f) => ({ fwd: f >= 5, jump: f === 25 || f === 26 }) },
  stand12: { N: 110, setup: (P) => { P.z = 31.4 - 0.37; }, plan: (f) => ({ fwd: f >= 5, jump: f === 25 || f === 26 }) },
  sprintD: { N: 230, drawn: true, setup: (P) => { P.z = 4; }, plan: (f) => ({ fwd: true, dash: f === 10 || f === 11 }) },
  ultraD:  { N: 330, drawn: true, setup: (P) => { P.z = -37; }, plan: (f) => ({ fwd: true, dash: f === 10 || f === 11 || (f >= 60 && f < 140) }) },
  jogD:    { N: 300, drawn: true, setup: (P) => { P.z = 8; }, plan: (f, P) => ({ fwd: true, jump: press(P) }) },
})`;

const HEAD = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).toString().trim();
const run = await open({ path: '/#playground/1', w: W, h: H, gpu: true, wait: false, seed: 77 });
const { page, errs } = run;
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 400)); });
page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
try {
  { const dirty = execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd: ROOT }).toString().split('\n').filter((f) => /^js\/.*\.js$/.test(f));
    const body = new Map(); for (const f of dirty) if (!MINE.includes(f)) body.set(f, execFileSync('git', ['show', `HEAD:${f}`], { cwd: ROOT, maxBuffer: 3e7 }));
    if (process.env.BASE) for (const f of MINE) body.set(f, execFileSync('git', ['show', `${process.env.BASE}:${f}`], { cwd: ROOT, maxBuffer: 3e7 })); // (BASE=<commit>: the vault's files as they were then, 2026-12-10)
    await page.route((u) => body.has(new URL(u).pathname.slice(1)), (r) => r.fulfill({ body: body.get(new URL(r.request().url()).pathname.slice(1)), contentType: 'text/javascript' }));
    console.log('HEAD', HEAD, 'pinned to HEAD:', [...body.keys()].join(' ') || '-'); await page.reload(); }
  const cdp = await run.browser.newBrowserCDPSession(); const { gpu } = await cdp.send('SystemInfo.getInfo');
  if (!/RTX 4090/i.test(gpu.devices[0].deviceString)) throw Error('Active 4090 required: ' + gpu.devices[0].deviceString);
  await page.waitForFunction(() => window.WGPU?.ready && typeof Menu !== 'undefined' && Menu.ready && Game.state === 'play', null, { timeout: 120000 });
  await page.evaluate(({ W, H, TAKES, FACES, CAMS }) => {
    Game.frame = () => {}; Game.seed = 77; Time.real = 12; Time.game = 12;
    Game.startPlayground(5); Player.setHero('vee', true); Loading.hide();
    for (const id of ['loadveil', 'title3', 'hud']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    FX.ember = () => ({}); { let ws = 99; const wr = () => { ws = (Math.imul(ws, 1664525) + 1013904223) >>> 0; return ws / 4294967296; }; const oW = World.update; World.update = function (...a) { const r = Math.random; Math.random = wr; try { return oW.apply(this, a); } finally { Math.random = r; } }; }
    const S = { take: null, f: 0, held: {}, camY: 0, vr: 'shipped', cams: CAMS };
    // the jog's jump: shipped vaults only off a touch (an early press is a jump's charge); a draft sees the hurdle a stride out
    globalThis.press = (P) => { if (P.state !== 'free' || !P.onGround) return false; const z = FACES.find((q) => q > P.z - 0.1); if (z === undefined) return false;
      const d = z - P.z; if (S.vr === 'shipped') return !!P.wall && d < 0.5; const hb = World.boxes.find((b) => Math.abs(b.z0 - z) < 0.05 && b.x0 < P.x && b.x1 > P.x); return d - P.r < VeeMove.vaultReach(P, Math.hypot(P.vx, P.vz), hb ? hb.y1 - P.y : 1.2) - 0.04 && d > P.r + 0.02; }; // (r5: the take-off by the hurdle's height)
    const T = (0, eval)(TAKES);
    const KEYS = ['fwd', 'back', 'left', 'right', 'jump', 'dash', 'slide', 'attack', 'walk'];
    const key = (a, d) => { const c = Input.binds.kb[a]; if (d) { Input.keys.add(c); Input.down(a); } else { Input.keys.delete(c); Input.up(a); } };
    const POOL = Array.from({ length: 24 }, () => new THREE.RenderTarget(W, H)); let pi = 0; const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), cam = R.camera, V = THREE.Vector3;
    const step = () => { Game.tick(1 / 60); Player.render(); HeroFigure.finishAll(); };
    const hurdles = () => World.boxes.filter((b) => b.x0 < -19 && b.x1 > -21 && b.y1 < 1.3 && b.y1 > 0.5 && b.z0 > 15 && b.z0 < 35);
    const reset = (name, vr) => {
      const t = T[name]; let seed = 8463; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      S.vr = vr; Variant.set('vault', vr);
      for (const k of KEYS) key(k, false);
      Game.startPlayground(5); Input.keys.clear(); Input.clear(); Combat.debt = 30; FX.reset && FX.reset(); Player.seam = null;
      Player.walkToggle = false; Player.dashCD = 0; Player.vx = Player.vz = 0; Player.onGround = true; Player.vGrip = t.drawn ? VG.FWD : VG.SHEATH; Player.vm = null; if (t.drawn) VeeMove.st(Player).held = true; // (held: out in her hand by choice, never flipped back or sheathed by the calm)
      Player.x = -20; Player.yaw = 0; Cam.yaw = Math.PI;
      t.setup(Player); Player.scarf.reset(Player.x, Player.y + 1.5, Player.z); Player.hair.reset(Player.x, Player.y + 1.7, Player.z); Player.tails[0].reset(Player.x, Player.y + 0.9, Player.z); Player.tails[1].reset(Player.x, Player.y + 0.9, Player.z); Cam.look.set(Player.x, Player.y + 1.3, Player.z);
      for (let i = 0; i < 40; i++) step();
      S.take = t; S.f = 0; S.held = {}; S.probe = window.torsoProbe(); S.name = name; S.camY = Player.y + 0.9; S.boxes = hurdles();
      return t.N;
    };
    const tick = () => { const w = S.take.plan(S.f, Player) || {}; for (const k of KEYS) if (!!w[k] !== !!S.held[k]) { key(k, !!w[k]); S.held[k] = !!w[k]; } step(); S.f++; };
    const label = (txt, draft) => { ctx.font = '600 22px Consolas, monospace'; ctx.textBaseline = 'top'; const w = ctx.measureText(txt).width + 14; ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(10, H - 40, w, 30); ctx.fillStyle = '#ffe680'; ctx.fillText(txt, 17, H - 36);
      if (draft) { ctx.font = '800 54px Arial'; ctx.fillStyle = 'rgba(255,60,60,0.9)'; ctx.fillText('DRAFT', W - 210, 14); } };
    const grab = (which, txt) => { const rt = POOL[pi++ % POOL.length];
      const s = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, asp: cam.aspect };
      if (which === 'side') { const cy = S.camY; cam.position.set(Player.x + 5.2, cy + 0.15, Player.z); cam.fov = 40; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.lookAt(Player.x, cy, Player.z); cam.updateMatrixWorld(true); }
      else if (which === 'front') { const cy = S.camY; cam.position.set(Player.x - 3.2, cy + 1.5, Player.z + 4.6); cam.fov = 38; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.lookAt(Player.x, cy, Player.z); cam.updateMatrixWorld(true); }
      else if (which === 'fix') { const b = S.boxes.find((q) => q.z1 > Player.z - 1.2) || S.boxes[S.boxes.length - 1], zc = (b.z0 + b.z1) / 2 + 0.4;
        cam.position.set(-26.2, b.y1 + 0.45, zc); cam.fov = 36; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.lookAt(-20, b.y1 * 0.75 + 0.35, zc); cam.updateMatrixWorld(true); }
      else { cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
      FX.sync(); R.renderer.setRenderTarget(rt); R.render(); R.renderer.setRenderTarget(null);
      cam.position.copy(s.p); cam.quaternion.copy(s.q); cam.fov = s.fov; cam.aspect = s.asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      return R.renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H).then((px) => { im.data.set(px.subarray(0, im.data.length)); ctx.putImageData(im, 0, 0); label(txt, S.vr !== 'shipped'); return cv.toDataURL('image/jpeg', 0.88).split(',')[1]; }); };
    const KIND = { mSuit: 'suit', mCloth: 'trousers', mBoot: 'boot', mSole: 'boot', mHeelV: 'boot', mHeelEdgeV: 'boot', mHead: 'head', mHair: 'hair' }, v = new V(), hUp = new V(), hF = new V();
    const meshes = () => { const f = Player.fig, mats = new Map(); for (const k in KIND) if (f[k]) mats.set(f[k], KIND[k]); const L = [];
      f.group.updateMatrixWorld(true); f.group.traverse((o) => { if (!o.isMesh) return; for (let p = o; p; p = p.parent) if (!p.visible) return; L.push([o, mats.get(o.material) || 'other']); }); return L; };
    const sayaOf = (o) => { const f = Player.fig, wp = f.weaponParts && f.weaponParts[0] && f.weaponParts[0].g; for (let i = 0; i < 2; i++) if ((f.openHands && o === f.openHands[i]) || (f.hands && o === f.hands[i]) || (f.thumbs && o === f.thumbs[i])) return i ? 'handL' : 'handR';
      for (let q = o; q && q !== f.group; q = q.parent) { if (q === f.vHip) return 'saya'; if (q === wp) return 'sword'; } return null; };
    const r3 = (x) => +x.toFixed(3), v3 = (q) => [r3(q.x), r3(q.y), r3(q.z)];
    const TORSO = [0.125, 0.1];
    const torsoFrame = (J) => { const g = J.spineSeg, up = g ? g.chestUp : J.torsoUp, rt = g ? g.chestRt : J.cRt, fw = g ? g.chestFwd : J.cF;
      const a = g && J.lumbar ? J.lumbar.clone() : J.hip.clone().addScaledVector(J.torsoUp, 0.225), b = J.neck.clone().addScaledVector(up, -0.04); return { a, ax: b.sub(a), rt, fw }; };
    const _iq = new V();
    const inTorso = (T, p, grow) => { const L2 = T.ax.lengthSq(), t = _iq.subVectors(p, T.a).dot(T.ax) / L2; if (t < 0 || t > 1) return 0; _iq.subVectors(p, T.a).addScaledVector(T.ax, -t);
      const A = TORSO[0] + grow, B = TORSO[1] + grow, X = _iq.dot(T.rt), Z = _iq.dot(T.fw), rho = Math.hypot(X / A, Z / B); return rho < 1 ? (1 - rho) * Math.min(A, B) : 0; };
    window.torsoProbe = () => { const J = Player.J, T = torsoFrame(J), f = Player.fig; let w = 0, d = 0; f.group.updateMatrixWorld(true); const o = f.skin && f.skin.mesh; if (!o) return null; const A = o.geometry.attributes.position;
      for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(o.matrixWorld); const t = _iq.subVectors(v, T.a).dot(T.ax) / T.ax.lengthSq(); if (t < 0.2 || t > 0.8) continue; _iq.subVectors(v, T.a).addScaledVector(T.ax, -t); const X = _iq.dot(T.rt), Z = _iq.dot(T.fw);
        if (Math.abs(Z) < 0.025 && Math.abs(X) < 0.2) w = Math.max(w, Math.abs(X)); if (Math.abs(X) < 0.025) d = Math.max(d, Math.abs(Z)); } return { halfW: r3(w), halfD: r3(d) }; };
    const inBox = (x, y, z) => { let d = 0; for (const b of S.boxes) if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1) d = Math.max(d, Math.min(x - b.x0, b.x1 - x, y - b.y0, b.y1 - y, z - b.z0, b.z1 - z)); return d; };
    const stat = () => {
      const P = Player, J = P.J, f = P.fig;
      f.group.updateMatrixWorld(true); hUp.set(0, 1, 0).transformDirection(f.headM.matrixWorld); hF.set(0, 0, 1).transformDirection(f.headM.matrixWorld);
      const low = {}, pen = {}, hy = {}, penAt = {}; // (hy: each hand's lowest point, world y) // per part: the lowest point over the floor (outside the hurdles), and the deepest inside a hurdle (m)
      for (const [o, kind0] of meshes()) { const A = o.geometry.attributes.position; if (!A || A.count > 60000) continue; const st = Math.max(1, Math.floor(A.count / 3000)), kind = sayaOf(o) || kind0;
        for (let i = 0; i < A.count; i += st) { v.fromBufferAttribute(A, i).applyMatrix4(o.matrixWorld); const d = inBox(v.x, v.y, v.z); if (kind[0] === 'h' && kind[1] === 'a' && v.y < (hy[kind] ?? 99)) hy[kind] = v.y; if (d > (pen[kind] || 0)) { pen[kind] = d; penAt[kind] = v3(v); } if (!d) { const h = v.y - World.groundAt(v.x, v.z, Math.max(v.y + 0.02, 0.02)); if (h < (low[kind] ?? 9)) low[kind] = h; } } }
      for (const k in low) low[k] = r3(low[k]); for (const k in pen) pen[k] = r3(pen[k]); for (const k in hy) hy[k] = r3(hy[k]);
      // (2026-12-10) the legs and the trousers against her ribs: an elliptic cylinder from the lumbar joint to just under the neck, in the chest's
      // frame (TORSO: half width, half depth, m); the thigh and shin capsules (grown by their radius) and every trouser vertex; deepest, cm
      const T = torsoFrame(J), tor = { leg: 0, legK: '', cloth: 0, n: 0 };
      for (const [a, b, r, k] of [[J.hpR, J.knR, P.build.r.th, 'thR'], [J.knR, J.ftR, P.build.r.sh, 'shR'], [J.hpL, J.knL, P.build.r.th, 'thL'], [J.knL, J.ftL, P.build.r.sh, 'shL']])
        for (let i = 0; i <= 10; i++) { v.copy(a).lerp(b, i / 10); const d = inTorso(T, v, r * (i < 2 && k[0] === 't' ? 0.6 : 1)); if (d > tor.leg) { tor.leg = d; tor.legK = k; } }
      for (const [o, kind] of meshes()) { if (kind !== 'trousers') continue; const A = o.geometry.attributes.position; for (let i = 0; i < A.count; i += Math.max(1, Math.floor(A.count / 4000))) { v.fromBufferAttribute(A, i).applyMatrix4(o.matrixWorld); const d = inTorso(T, v, 0); tor.n++; if (d > tor.cloth) tor.cloth = d; } }
      tor.leg = r3(tor.leg); tor.cloth = r3(tor.cloth);
      const palm = P.vPalm ? P.vPalm.map((x) => (x ? r3(x.k) : 0)) : null;
      const jp = {}; for (const k of ['hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'knR', 'knL', 'ftR', 'ftL']) jp[k] = v3(J[k]);
      const jpen = {}; for (const k of ['haR', 'haL', 'knR', 'knL', 'ftR', 'ftL', 'hip', 'elR', 'elL']) { const d = inBox(J[k].x, J[k].y, J[k].z); if (d) jpen[k] = r3(d); }
      let saya = null; try { const mA = new V(), mB = new V(); VeeMove.hip(P, P.anim.pose, mA, mB); saya = [...v3(mA), ...v3(mA.clone().addScaledVector(mB, 1.02))]; } catch (e) { /* */ }
      const tu = new V().subVectors(J.neck, J.hip), pitch = Math.atan2(Math.hypot(tu.x, tu.z), tu.y) * 180 / Math.PI;
      const sl = new V().subVectors(J.shR, J.shL), roll = Math.atan2(sl.y, Math.hypot(sl.x, sl.z)) * 180 / Math.PI;
      const M = P.mantle;
      return { pf: ["fRx","fRy","fRz","fLx","fLy","fLz"].map((k) => r3(P.anim.pose[k] || 0)), plant: P.anim.plant ? [!!P.anim.plant.on, !!(P.anim.plant.R && P.anim.plant.R.down), !!(P.anim.plant.L && P.anim.plant.L.down)] : null, penAt, tor, palm, faceP: r3(Math.asin(Math.max(-1, Math.min(1, J.faceF.y))) * 180 / Math.PI), f: S.f, state: P.state, onGround: P.onGround, speed: r3(Math.hypot(P.vx, P.vz)), vy: r3(P.vy), root: v3(P), yaw: r3(P.yaw), j: jp, jpen, low, pen, hy, saya,
        pitch: r3(pitch), roll: r3(roll), headUp: r3(hUp.y), headPitch: r3(Math.asin(Math.max(-1, Math.min(1, hF.y))) * 180 / Math.PI),
        ho: M && M.ho ? { hy: r3(M.ho.hy), want: r3(M.ho.want ?? 0), done: M.ho.done } : null, // (r4: the speed vault's hip handoff after touchdown)
        m: P.state === 'mantle' && M ? { d: M.draft || 'shipped', phys: !!M.phys, t: M.t != null ? r3(M.t) : null, tP: M.tP, tR: M.tR, tL: M.tL, s0: M.s0, vy0: M.vy0, ap: M.ac != null ? M.ac + 30 : null, D: M.D, s: M.s != null ? r3(M.s) : null, sP: M.sP, sR: M.sR, sL: M.sL, sH: M.sH, y1: M.y1, sn: M.sn, ph: M.phys ? r3(VeeMove.svPhase(M, M.t)) : M.draft ? r3(VeeMove.vaultPhase(M, M.s)) : r3(P.stateT / M.T), sg: M.sg } : null,
        vt: !!P.vm?.vt, snd: S.snd, grip: P.vGrip };
    };
    const frame = (cams) => { S.snd = []; tick(); const a = 1 - Math.exp(-4 / 60); S.camY += (Player.y + 0.9 - S.camY) * a; S.camY = Math.min(Math.max(S.camY, Player.y + 0.6), Player.y + 1.2);
      const s = stat(); if (!cams) return { s }; const txt = `${S.vr === 'shipped' ? 'SHIPPED' : 'DRAFT ' + S.vr} ${S.name} f${s.f} ${s.state} ${s.speed.toFixed(1)} m/s`; return { s, g: (S.cams || ['side', 'chase', 'fix']).map((c) => [c, grab(c, txt)]) }; };
    { let depth = 0; for (const k of Object.keys(Sound)) if (typeof Sound[k] === 'function' && !/^(ctx|deep|init|prepare|unlock|resume|now|bake|setPulse|tickAmbience|setAmbience|step|footstep|wind)/.test(k)) { const fn = Sound[k];
      Sound[k] = function (...a) { if (S.snd && !depth) S.snd.push(k + (k === 'say' ? ':' + a[0] : '')); depth++; try { return fn.apply(this, a); } finally { depth--; } }; } }
    const batch = async (n, cams) => { const L = []; for (let i = 0; i < n; i++) L.push(frame(cams)); const out = []; for (const r of L) { const g = {}; if (r.g) for (const [c, p] of r.g) g[c] = await p; out.push({ s: r.s, g }); } return out; };
    window.cap = { reset, batch, names: Object.keys(T), probe: () => S.probe, boxes: () => S.boxes.map((b) => [b.x0, b.x1, b.y0, b.y1, b.z0, b.z1]) };
  }, { W, H, TAKES, FACES, CAMS });
  const names = await page.evaluate(() => cap.names);
  for (const vr of VARS) for (const take of names.filter((n) => !ONLY || ONLY.includes(n))) {
    const LOG = path.join(OUT, vr, 'log'); fs.mkdirSync(LOG, { recursive: true });
    const N = await page.evaluate(([t, v]) => cap.reset(t, v), [take, vr]);
    const log = [], dirs = {};
    for (let i = 0; i < N;) { const rs = await page.evaluate(([k, c]) => cap.batch(k, c), [Math.min(8, N - i), FRAMES]);
      for (const r of rs) { log.push(r.s); const n = String(i).padStart(4, '0') + '.jpg'; i++;
        for (const c in r.g) { const d = dirs[c] || (dirs[c] = path.join(OUT, vr, 'frames', `${take}_${c}`)); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, n), Buffer.from(r.g[c], 'base64')); } } }
    fs.writeFileSync(path.join(LOG, take + '.json'), JSON.stringify({ take, variant: vr, head: HEAD, fps: 60, faces: FACES, probe: await page.evaluate(() => cap.probe()), boxes: await page.evaluate(() => cap.boxes()), frames: log }));
    console.log(vr, take, N, errs.length ? 'errs ' + errs.length : '');
  }
  console.log('gpu', gpu.devices[0].deviceString, 'errors', errs.length, errs.slice(0, 8));
} finally { await run.close(); }
