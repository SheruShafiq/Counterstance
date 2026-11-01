// MotionBricks motion retargeted onto the game's rig, beside the hand-made townsfolk motion (kidPose) at the same frames (the
// MotionBricks spike, 2026-11-01). Run from the repo root:
//   nice node dev/motion/motionbricks/sheet.mjs dev/refs/motion/2026-11-01_motionbricks_spike/clips <scenario> [--build gunner] [--out dir]
// The retarget is by positions, because the game's rig is IK channels (rig.js solveRig): feet in the root frame, the hips' offset and
// height, the pelvis's and the chest's yaw, the spine's lean and roll, the head's look, the hands as targets from the neck. MotionBricks'
// SOMA joints are scaled by leg length (legs, hips) and arm length (hands), the root is the hips' path and facing smoothed over 0.5 s.
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import url from 'node:url';

const ROOT = process.cwd();
// three from the repo's node_modules (this script lives outside the repo)
const THREE = await import(url.pathToFileURL(createRequire(path.join(ROOT, 'package.json')).resolve('three')).href);
const { renderHTML } = await import(path.join(ROOT, 'dev', 'headless.mjs'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const DIR = args[0], NAME = args[1], OUT = opt('--out', path.join(DIR, 'sheets'));
const ctx = { THREE, console, Math, Date, Set, Map, Float32Array, performance: { now: () => 0 } }; ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext('const V3 = THREE.Vector3;', ctx);
for (const f of ['util', 'rig', 'anims']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
const pro = fs.readFileSync(path.join(ROOT, 'js', 'prologue.js'), 'utf8'), a = pro.indexOf('const _kp = basePose();'), b = pro.indexOf('\nclass Kid');
if (a < 0 || b < a) throw new Error('kidPose moved in prologue.js');
vm.runInContext(pro.slice(a, b), ctx, { filename: 'prologue.js (kidPose)' });
const G = vm.runInContext('({ V3, BUILD, solveRig, newJoints, basePose, kidPose, gaitRate, damp, wrapAngle, RigDebug, frame })', ctx);
const { V3 } = G;

const SCEN = { // the hand-made side: what the game does for the same case today (wanted speed by time, as town.js / day2.js / the stand-in)
  town_walk: { build: 'gunner', v: (t) => (t > 1.2 && t < 7.4 ? 1.2 : 0), note: 'TownFolk walking a line (town.js, 1.1 m/s; day2.js 1.25), from standing, then stopping' },
  town_turn: { build: 'gunner', v: (t) => (t < 2.5 ? 1.2 : -1.2), note: 'the end of a TownFolk line: w.dir flips, the walker brakes through zero and turns (acc 4)' },
  town_idle: { build: 'dancer', v: () => 0, note: 'a TownFolk at a shopfront: kidPose standing (breath only)' },
  town_hurt: { build: 'ronin', v: () => 0.8, old: true, note: "the nearest hand-made: day2.js's old walker (kidPose, stooped, 0.8 m/s); no hurt walk exists" },
  town_vault: { build: 'gunner', v: () => 1.3, note: 'no vault exists: the walker walks on (a crate is walked around by the builder)' },
  standin_catchup: { build: 'player', v: (t) => (t < 2.5 ? 2.6 : t < 5.5 ? 1.25 : 0), note: 'the solo stand-in (a Kid, kidPose) catching up, walking beside, stopping' },
};
const S = SCEN[NAME], B = G.BUILD[opt('--build', S.build)];
const D = JSON.parse(fs.readFileSync(path.join(DIR, NAME + '.json'), 'utf8')), N = D.j.Hips.length, FPS = D.fps;
const v3 = (p) => new V3(p[0], p[1], p[2]), J = (k, i) => v3(D.j[k][i]);
const dist = (k1, k2) => { let s = 0; for (let i = 0; i < N; i++) s += J(k1, i).distanceTo(J(k2, i)); return s / N; };
const kL = (B.th + B.sh) / (dist('RightLeg', 'RightShin') + dist('RightShin', 'RightFoot')), kA = (B.ua + B.fa) / (dist('RightArm', 'RightForeArm') + dist('RightForeArm', 'RightHand'));
const lo = (k) => Math.min(...D.j['Right' + k].map((p) => p[1]), ...D.j['Left' + k].map((p) => p[1])) + 0.005;
const HIPS_REST = 0.99, ANKLE_REST = lo('Foot'), TOE_REST = lo('ToeBase');
const yawOf = (d) => Math.atan2(d.x, d.z), facing = (l) => new V3(-l.z, 0, l.x).normalize(); // left x up = forward (Y up)
const F = new V3(), Rt = new V3(), cF = new V3(), cRt = new V3();
// the root: the hips' ground path and the pelvis's facing, each averaged over 0.5 s (so the sway and the hip turn stay in the pose)
const W = Math.round(FPS * 0.25), root = [];
for (let i = 0; i < N; i++) {
  const p = new V3(), f = new V3(); let n = 0;
  for (let k = Math.max(0, i - W); k <= Math.min(N - 1, i + W); k++) { p.add(J('Hips', k)); f.add(facing(J('LeftLeg', k).sub(J('RightLeg', k)))); n++; }
  p.divideScalar(n); root.push({ x: p.x, z: p.z, yaw: yawOf(f) });
}
// foot locking from MotionBricks' own predicted contacts (heel, toe per foot): while either is down the rig's one-point foot holds where it
// landed, flat on the ground; lifted, it eases back onto the ankle over 4 frames, its height the lower of the heel's and the toe's lift
const feet = {};
for (const [s, ank, toe, ch, ct] of [['R', 'RightFoot', 'RightToeBase', 2, 3], ['L', 'LeftFoot', 'LeftToeBase', 0, 1]]) {
  const out = []; let lock = null, rel = 99;
  for (let i = 0; i < N; i++) {
    const a = J(ank, i), down = Math.max(D.contacts[i][ch], D.contacts[i][ct]) > 0.5, y = Math.max(0, Math.min(a.y - ANKLE_REST, J(toe, i).y - TOE_REST));
    if (down) { if (!lock) lock = new V3(a.x, 0, a.z); out.push(lock.clone()); rel = 0; continue; }
    if (lock) { rel = 0; lock = null; }
    const k = Math.min(1, ++rel / 4), prev = out[i - 1] || a; out.push(new V3(a.x, y, a.z).lerp(new V3(prev.x, y, prev.z), rel <= 4 ? 1 - k : 0));
  }
  feet[s] = out;
}
const clampA = (x) => Math.max(-1, Math.min(1, x));
function retarget(i) {
  const r = root[i], p = G.basePose(); G.frame(r.yaw, F, Rt);
  const rel = (v) => v.clone().sub(new V3(r.x, 0, r.z));
  const hips = J('Hips', i), hr = rel(hips);
  p.hx = hr.dot(Rt) * kL; p.hz = hr.dot(F) * kL; p.hy = (hips.y - HIPS_REST) * kL;
  const pelvis = yawOf(facing(J('LeftLeg', i).sub(J('RightLeg', i)))), chest = yawOf(facing(J('LeftArm', i).sub(J('RightArm', i))));
  p.yaw = G.wrapAngle(pelvis - r.yaw); p.cYaw = G.wrapAngle(chest - pelvis);
  G.frame(chest, cF, cRt);
  const t = J('Neck1', i).sub(hips).normalize(); p.lean = Math.asin(clampA(t.dot(cF))); p.roll = Math.asin(clampA(t.dot(cRt) / Math.cos(p.lean)));
  const hf = v3(D.headF[i]); p.hdY = Math.atan2(hf.dot(cRt), hf.dot(cF)); p.hdP = Math.max(-0.7, Math.min(0.7, Math.asin(clampA(-hf.y))));
  // the rig's foot is one point: its height is the lower of the heel's and the toe's lift (a heel rolling up on a planted toe stays down)
  for (const s of ['R', 'L']) { const f = feet[s][i], a = rel(f); p['f' + s + 'x'] = a.dot(Rt) * kL; p['f' + s + 'z'] = a.dot(F) * kL; p['f' + s + 'y'] = f.y * kL; }
  // the hands: our shoulder plus MotionBricks' shoulder-to-hand at our arm length, then as the rig's target from the neck (rR, aR, yR)
  // (the root's path scaled with the legs, so a planted foot stays planted: world foot = kL x MotionBricks' foot)
  const e = { x: r.x * kL, y: 0, z: r.z * kL, yaw: r.yaw, build: B, scale: 1 }, Jg = G.newJoints(); G.solveRig(e, Jg, p);
  for (const [s, sh, ha, gs] of [['R', 'RightArm', 'RightHand', Jg.shR], ['L', 'LeftArm', 'LeftHand', Jg.shL]]) {
    const v = gs.clone().addScaledVector(J(ha, i).sub(J(sh, i)), kA).sub(Jg.neck);
    p['a' + s] = Math.atan2(v.dot(Jg.cRt), v.dot(Jg.cF)); p['r' + s] = Math.hypot(v.dot(Jg.cRt), v.dot(Jg.cF)); p['y' + s] = v.y;
  }
  return { e, p };
}
// the hand-made side: the walker's own step (prologue.js Kid.step, no world) and kidPose, at the game's 120 Hz, kept at 30 Hz
function handMade() {
  const e = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, runPhase: 0, time: 0, sway: 0, age: 'adult', act: null, post: null, lookAt: null, build: B, scale: 1 }, out = [], dt = 1 / 120;
  const acc = NAME === 'standin_catchup' ? 6 : 4;
  for (let s = 0; s < N * 4; s++) {
    const t = s * dt, w = S.v(t); e.vx = G.damp(e.vx, 0, acc, dt); e.vz = G.damp(e.vz, w, acc, dt); e.x += e.vx * dt; e.z += e.vz * dt; e.time += dt;
    const v = Math.hypot(e.vx, e.vz); if (v > 0.08) e.yaw += G.wrapAngle(Math.atan2(e.vx, e.vz) - e.yaw) * (1 - Math.exp(-10 * dt));
    if (v > 0.03) e.runPhase += G.gaitRate(v / (e.scale * (B.th + B.sh) / 0.96)) * dt;
    if (s % 4 === 0) { const p = G.kidPose(e, {}); if (S.old) { p.lean += 0.3; p.hdP += 0.25; p.hy -= 0.05; p.rR += 0.04; p.rL += 0.04; } out.push({ e: { ...e }, p }); }
  }
  return out;
}
const solve = ({ e, p }) => { const Jx = G.newJoints(); G.RigDebug.on = true; G.RigDebug.reset(); G.solveRig(e, Jx, p); const short = G.RigDebug.clamps; G.RigDebug.on = false; return { J: Jx, e, short }; };
const MB = []; for (let i = 0; i < N; i++) MB.push(solve(retarget(i)));
const HM = handMade().map(solve);

// ── numbers: what the eye judges in a walk, measured the same way on both ──
function measure(F) {
  const hipY = F.map((f) => f.J.hip.y), wl = F.map((f) => Math.hypot(f.e.vx ?? 0, f.e.vz ?? 0));
  let slide = 0, planted = 0; const frames = F.length;
  for (let i = 1; i < frames; i++) for (const k of ['ftR', 'ftL']) { const a = F[i].J[k], b0 = F[i - 1].J[k]; if (a.y < 0.005 && b0.y < 0.005) { slide += Math.hypot(a.x - b0.x, a.z - b0.z); planted++; } }
  const body = (f, v) => { G.frame(f.e.yaw, F_, R_); const d = v.clone().sub(new V3(f.e.x, 0, f.e.z)); return { r: d.dot(R_), f: d.dot(F_), u: v.y }; };
  const swing = F.map((f) => body(f, f.J.haR).f - body(f, f.J.shR).f), roll = F.map((f) => Math.atan2(body(f, f.J.neck).r - body(f, f.J.hip).r, f.J.neck.y - f.J.hip.y));
  const rng = (a) => Math.max(...a) - Math.min(...a);
  return { bob: rng(hipY) * 100, swing: rng(swing) * 100, roll: rng(roll) * 180 / Math.PI, slide: slide * 100 / Math.max(1, frames / FPS), short: F.filter((f) => f.short > 0).length };
}
const F_ = new V3(), R_ = new V3();
const mM = measure(MB), mH = measure(HM);

// ── the sheet ──
const loc = (f, v) => { G.frame(f.e.yaw, F_, R_); const d = v.clone().sub(new V3(f.e.x, 0, f.e.z)); return { r: d.dot(R_), f: d.dot(F_), u: v.y }; };
const BONES = [['hip', 'neck', 'body'], ['neck', 'head', 'body'], ['shR', 'shL', 'body'], ['hpR', 'hpL', 'body'], ['shR', 'elR', 'R'], ['elR', 'haR', 'R'], ['shL', 'elL', 'L'], ['elL', 'haL', 'L'], ['hpR', 'knR', 'R'], ['knR', 'ftR', 'R'], ['hpL', 'knL', 'L'], ['knL', 'ftL', 'L']];
const COL = { R: '#ff4a4a', L: '#4aa8ff', body: '#e8e8e8', grid: '#222' };
const SC = 78, CW = 190, CH = 230;
const VIEWS = [['SIDE', (q) => [CW / 2 + q.f * SC, CH - 20 - q.u * SC]], ['BACK', (q) => [CW / 2 + q.r * SC, CH - 20 - q.u * SC]]];
function cell(view, f, label) {
  const [vn, P] = view, o = [`<svg width="${CW}" height="${CH}" style="background:#0a0a0a">`];
  for (let m = -1; m <= 1.01; m += 0.5) { const x = CW / 2 + m * SC; o.push(`<line x1="${x}" y1="0" x2="${x}" y2="${CH}" stroke="${COL.grid}"/>`); }
  for (let m = 0; m <= 2.51; m += 0.5) { const y = CH - 20 - m * SC; o.push(`<line x1="0" y1="${y}" x2="${CW}" y2="${y}" stroke="${m ? COL.grid : '#444'}"/>`); }
  for (const [p, q, c] of BONES) { const [x1, y1] = P(loc(f, f.J[p])), [x2, y2] = P(loc(f, f.J[q])); o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${COL[c]}" stroke-width="3" stroke-linecap="round"/>`); }
  const [hx, hy] = P(loc(f, f.J.head)); o.push(`<circle cx="${hx}" cy="${hy}" r="${B.headR * SC}" fill="none" stroke="#e8e8e8" stroke-width="2"/>`);
  o.push(`<text x="4" y="13" fill="#888" font-size="11">${label} · ${vn}</text></svg>`); return o.join('');
}
// play distance: side-on silhouettes as the game camera shows a townsperson 10 m away (fov 58°, 1080 px high: ~97 px/m), a strobe
// every 4 frames (0.13 s) laid out along their real travel, MotionBricks above, hand-made below
const PX = 1080 / (2 * 10 * Math.tan(29 * Math.PI / 180));
function strobe(Fr, label) {
  const step = 4, sel = Fr.filter((f, i) => i % step === 0), xs = sel.map((f) => -Math.hypot(f.e.x - Fr[0].e.x, f.e.z - Fr[0].e.z));
  const travel = Math.max(1, ...xs.map((x) => -x)), wpx = Math.max(900, travel * PX + 200), h = Math.round(2.0 * PX) + 24, o = [`<svg width="${wpx}" height="${h}" style="background:#050505">`];
  sel.forEach((f, k) => {
    const ox = 60 - xs[k] * PX + (travel < 1.5 ? k * 0.18 * PX : 0), P = (v) => { const q = loc(f, v); return [ox + q.f * PX, h - 8 - q.u * PX]; }, a = 0.25 + 0.75 * (k / sel.length);
    for (const [p, q] of BONES) { const [x1, y1] = P(f.J[p]), [x2, y2] = P(f.J[q]); o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(255,190,120,${a})" stroke-width="${p === 'hip' ? 5 : 2.5}" stroke-linecap="round"/>`); }
    const [hx, hy] = P(f.J.head); o.push(`<circle cx="${hx}" cy="${hy}" r="${B.headR * PX}" fill="rgba(255,190,120,${a})"/>`);
  });
  o.push(`<text x="6" y="14" fill="#aaa" font-size="12">${label}</text></svg>`); return o.join('');
}
const rows = 8, idx = Array.from({ length: rows }, (_, k) => Math.round(k * (N - 1) / (rows - 1)));
const fmt = (m) => `hip bob ${m.bob.toFixed(1)} cm · arm swing ${m.swing.toFixed(0)} cm · spine sway ${m.roll.toFixed(1)}° · foot slide ${m.slide.toFixed(1)} cm/s · IK-short frames ${m.short}`;
const html = `<html><body style="margin:0;background:#050505;color:#ddd;font:12px monospace;padding:8px;width:max-content">
<div style="font-size:14px;color:#fff">${NAME} · ${(N / FPS).toFixed(1)} s · on ${opt('--build', S.build)}'s body · R red, L blue · left: MotionBricks (SOMA, retargeted) · right: hand-made today</div>
<div style="color:#aaa">hand-made: ${S.note}</div>
<div style="color:#ffbe78">MotionBricks: ${fmt(mM)}</div><div style="color:#9fd0ff">hand-made: &nbsp;&nbsp;${fmt(mH)}</div>
<div style="margin:6px 0">${strobe(MB, 'MotionBricks at play distance (10 m, side-on, every 0.13 s)')}</div>
<div style="margin:6px 0">${strobe(HM, 'hand-made at play distance (10 m, side-on, every 0.13 s)')}</div>
${idx.map((i) => `<div style="display:flex;gap:6px;margin-bottom:6px;align-items:flex-start">${VIEWS.map((v) => cell(v, MB[i], 'MB')).join('')}<div style="width:16px"></div>${VIEWS.map((v) => cell(v, HM[i], 'hand')).join('')}<div style="width:90px">${(i / FPS).toFixed(2)} s<br>frame ${i}</div></div>`).join('\n')}
</body></html>`;
fs.mkdirSync(OUT, { recursive: true });
const png = path.join(OUT, `mb_${NAME}.png`);
await renderHTML(html, png, { w: 4 * CW + 140, h: 300 });
fs.writeFileSync(path.join(OUT, `mb_${NAME}.json`), JSON.stringify({ name: NAME, build: opt('--build', S.build), kL, kA, motionbricks: mM, handMade: mH }, null, 1));
console.log(png, '\n MB  ', fmt(mM), '\n hand', fmt(mH));
