#!/usr/bin/env node
// Reference poses → a Counterstance clip, checked against the game's own solver (dev only).
//
//   node dev/tools/pose-to-clip.mjs dev/refs/NAME [--pick t:x,y ...] [--t0 a --t1 b] [--every 1] [--build vee|clyde]
//        [--name refName] [--smooth 0] [--air] [--blade bY,bP] [--blade-from forearm|hands] [--grip auto|0|1]
// --grip 0 when the reference's hands meet without a sword (Victor's overhead): otherwise the grip pins our left hand to the
// hilt, and with a hand-set --blade the hilt is somewhere else (2026-10-01: the left arm 43° off until this).
//
// Reads NAME/pose.json (dev/tools/ref_pose.py) and, for the chosen person, measures every rig channel (rig.js) from the
// tracked joints, scaled to our build's proportions:
//   hips: height (from the feet: the lowest foot is the ground unless --air), the hip's turn (yaw), the chest's turn (cYaw),
//   lean and roll (the torso's tilt in the chest's frame); head pitch and turn (hdP, hdY);
//   each hand (rR, aR, yR / rL, aL, yL) as its distance, angle and height around the neck, from where the reference's
//   hand sits relative to its shoulder; the feet (fRx, fRz, fRy) in the root frame; grip (both hands on the hilt when the
//   wrists are within 0.2 m); the blade (bY, bP): along the line from the left hand to the right when gripping, otherwise
//   along the forearm. A tracker can't see a sword, so the blade is a GUESS and is flagged; edit it by eye.
// --pick t:x,y (image coordinates 0-1) says who to follow from time t: the person whose hips are nearest that point,
// then whoever stays nearest frame to frame. Frames where they're lost are filled by interpolation (counted in the report).
// Then every frame is solved with solveRig and compared with the reference (joint positions relative to the hips, in
// our scale): the report gives the error in cm per joint (RMS and worst), and every frame where IK couldn't reach.
// Writes NAME/clip.js (paste into anims.js: A.<name> = clip(...)), NAME/keys.json and NAME/report.json.
import fs from 'node:fs';
import path from 'node:path';
import { loadRig } from './rig-node.mjs';

const args = process.argv.slice(2);
const dir = args[0]; if (!dir) { console.error('usage: node dev/tools/pose-to-clip.mjs dev/refs/NAME [options]'); process.exit(2); }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const picks = []; args.forEach((a, i) => { if (a === '--pick') { const [t, xy] = args[i + 1].split(':'); const [x, y] = xy.split(',').map(Number); picks.push({ t: +t, x, y }); } });
const t0 = +opt('--t0', 0), t1 = +opt('--t1', 1e9), every = +opt('--every', 1), smooth = +opt('--smooth', 0), air = args.includes('--air');
const bladeFix = opt('--blade', null) ? opt('--blade').split(',').map((d) => +d * Math.PI / 180) : null, bladeFrom = opt('--blade-from', 'auto');
const gripFix = opt('--grip', 'auto'); // auto: from the wrists · 0: the left hand follows the reference · 1: always on the hilt
const name = opt('--name', 'ref_' + path.basename(dir).replace(/\W/g, '_')), buildKey = opt('--build', 'vee'); // (the bodies the game plays: until 2026-10-15 BUILD.player, which nobody plays)
const data = JSON.parse(fs.readFileSync(path.join(dir, 'pose.json'), 'utf8'));
const R = loadRig({ heroes: true }), { V3 } = R, b = R.BUILD[buildKey], U = new V3(0, 1, 0);

// ── 1. who to follow ──
const frames = data.frames.filter((f) => f.t >= t0 - 1e-6 && f.t <= t1 + 1e-6);
const hipOf = (p) => [(p.img[23][0] + p.img[24][0]) / 2, (p.img[23][1] + p.img[24][1]) / 2];
let cur = picks.length ? [picks[0].x, picks[0].y] : null; const chosen = [];
for (const f of frames) {
  const seed = picks.filter((p) => Math.abs(p.t - f.t) < 0.5 / data.fps).pop(); if (seed) cur = [seed.x, seed.y];
  const ppl = (f.people || []).filter(Boolean);
  let best = null, bd = 1e9;
  for (const p of ppl) { const h = hipOf(p), d = cur ? Math.hypot(h[0] - cur[0], h[1] - cur[1]) : 0; if (d < bd) { bd = d; best = p; } }
  if (best && cur && bd > 0.25) best = null; // a jump that big is someone else (or a cut): treat as lost
  if (best) cur = hipOf(best);
  chosen.push(best && best.world ? best : null);
}

// ── 2. measure the channels ──
const W = (p, i) => new V3(p.world[i][0], -p.world[i][1], -p.world[i][2]); // MediaPipe: y down, z away → y up
const mid = (a, c) => a.clone().add(c).multiplyScalar(0.5), horiz = (v) => new V3(v.x, 0, v.z);
const yawOf = (F) => Math.atan2(F.x, F.z), frameOf = (yaw) => [new V3(Math.sin(yaw), 0, Math.cos(yaw)), new V3(-Math.cos(yaw), 0, Math.sin(yaw))];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
let yaw0 = null;
const raw = chosen.map((p) => {
  if (!p) return null;
  const L = (i) => W(p, i), hipC = mid(L(23), L(24)), shC = mid(L(11), L(12));
  const RtH = horiz(L(24).sub(L(23))).normalize(), FH = new V3().crossVectors(U, RtH).normalize(), psi = yawOf(FH);
  if (yaw0 === null) yaw0 = psi;
  const RtS = horiz(L(12).sub(L(11))).normalize(), psiC = yawOf(new V3().crossVectors(U, RtS)), [cF, cRt] = frameOf(psiC);
  const T = shC.clone().sub(hipC).normalize(), lean = Math.asin(Math.max(-1, Math.min(1, T.dot(cF)))), roll = Math.asin(Math.max(-1, Math.min(1, T.dot(cRt) / Math.max(0.2, Math.cos(lean)))));
  const legRef = (L(23).distanceTo(L(25)) + L(25).distanceTo(L(27)) + L(24).distanceTo(L(26)) + L(26).distanceTo(L(28))) / 2, kL = (b.th + b.sh) / legRef;
  const armRef = (L(11).distanceTo(L(13)) + L(13).distanceTo(L(15)) + L(12).distanceTo(L(14)) + L(14).distanceTo(L(16))) / 2, kA = (b.ua + b.fa) / armRef;
  // limbs copy each bone's DIRECTION with our bone lengths (the eye reads angles; copying end positions bent our joints wrong)
  const dirOf = (a, c) => L(c).sub(L(a)).normalize();
  const hipOff = (side) => L(side).sub(hipC); // where the reference's hip joint sits, relative to the hips' centre
  const relR = hipOff(24).multiplyScalar(kL).addScaledVector(dirOf(24, 26), b.th).addScaledVector(dirOf(26, 28), b.sh);
  const relL = hipOff(23).multiplyScalar(kL).addScaledVector(dirOf(23, 25), b.th).addScaledVector(dirOf(25, 27), b.sh);
  const hipY = air ? b.hipH : -Math.min(relR.y, relL.y) + 0.02, hy = hipY - b.hipH;
  const [F0, Rt0] = frameOf(yaw0), hip = new V3(0, hipY, 0), fR = hip.clone().add(relR), fL = hip.clone().add(relL);
  // our neck and shoulders, solved the way rig.js does, then the reference hands placed off them
  const neck = hip.clone().addScaledVector(T, b.torso), sh0 = neck.clone().addScaledVector(T, -0.05);
  const shR = sh0.clone().addScaledVector(cRt, b.sw).addScaledVector(U, -Math.sin(roll) * b.sw), shL = sh0.clone().addScaledVector(cRt, -b.sw).addScaledVector(U, Math.sin(roll) * b.sw);
  const hR = shR.clone().addScaledVector(dirOf(12, 14), b.ua).addScaledVector(dirOf(14, 16), b.fa * 0.999), hL = shL.clone().addScaledVector(dirOf(11, 13), b.ua).addScaledVector(dirOf(13, 15), b.fa * 0.999);
  const handCh = (h) => { const v = h.clone().sub(neck), y = v.y, hz = horiz(v); return [hz.length(), Math.atan2(hz.dot(cRt), hz.dot(cF)), y]; };
  const [rR, aR, yR] = handCh(hR), [rL, aL, yL] = handCh(hL);
  const ears = mid(L(7), L(8)), hd = ears.clone().sub(shC), hdP = Math.atan2(hd.dot(cF), hd.dot(T)) - 0.12, face = horiz(L(0).sub(ears)), hdY = Math.atan2(face.dot(cRt), face.dot(cF));
  // which way the elbows and knees point: the turn of the rig's default IK pole about the limb line onto the reference joint
  const turn = (S, H, pole, joint) => { const ax = H.clone().sub(S).normalize(), p0 = pole.clone().addScaledVector(ax, -pole.dot(ax)), j0 = joint.clone().sub(S); j0.addScaledVector(ax, -j0.dot(ax)); if (p0.length() < 1e-4 || j0.length() < 1e-4) return 0; return Math.atan2(ax.dot(new V3().crossVectors(p0, j0)), p0.dot(j0)); };
  const elRr = shR.clone().addScaledVector(dirOf(12, 14), b.ua), elLr = shL.clone().addScaledVector(dirOf(11, 13), b.ua);
  const eR = turn(shR, hR, new V3().copy(U).multiplyScalar(-1).addScaledVector(cF, -0.35).addScaledVector(cRt, 0.55), elRr);
  const eL = turn(shL, hL, new V3().copy(U).multiplyScalar(-1).addScaledVector(cF, -0.35).addScaledVector(cRt, -0.55), elLr);
  const [hF, hRt] = frameOf(psi), hpR = hip.clone().addScaledVector(hRt, 0.1).addScaledVector(U, -0.04), hpL = hip.clone().addScaledVector(hRt, -0.1).addScaledVector(U, -0.04);
  const knRr = hpR.clone().addScaledVector(dirOf(24, 26), b.th), knLr = hpL.clone().addScaledVector(dirOf(23, 25), b.th);
  const kR = turn(hpR, fR, F0.clone().addScaledVector(Rt0, 0.25), knRr), kLn = turn(hpL, fL, F0.clone().addScaledVector(Rt0, -0.25), knLr);
  const wristGap = L(16).distanceTo(L(15)), grip = gripFix !== 'auto' ? +gripFix : wristGap < 0.2 ? 1 : wristGap < 0.3 ? (0.3 - wristGap) / 0.1 : 0;
  const bd = (bladeFrom === 'hands' || (bladeFrom === 'auto' && grip > 0.5)) ? L(16).sub(L(15)).normalize() : L(16).sub(L(14)).normalize();
  let bP = Math.asin(Math.max(-1, Math.min(1, bd.y))), bY = Math.atan2(bd.dot(cRt), bd.dot(cF));
  if (bladeFix) { bY = bladeFix[0]; bP = bladeFix[1]; } // set by eye from the compare sheet: the tracker can't see the sword
  return { eR, eL, kR, kL: kLn, hy, yaw: wrap(psi - yaw0), cYaw: wrap(psiC - psi), lean, roll, hdP, hdY, rR, aR, yR, rL, aL, yL, grip, bY, bP, bR: 0,
    fRx: fR.dot(Rt0), fRz: fR.dot(F0), fRy: fR.y, fLx: fL.dot(Rt0), fLz: fL.dot(F0), fLy: fL.y,
    _ref: { hR, hL, fR, fL, neck, head: neck.clone().addScaledVector(hd.clone().normalize(), b.neck + b.headR), elR: elRr, elL: elLr, knR: knRr, knL: knLr } };
});

// ── 3. fill the gaps, unwrap angles, smooth ──
const CH = ['eR', 'eL', 'kR', 'kL', 'hy', 'yaw', 'cYaw', 'lean', 'roll', 'hdP', 'hdY', 'rR', 'aR', 'yR', 'rL', 'aL', 'yL', 'grip', 'bY', 'bP', 'bR', 'fRx', 'fRz', 'fRy', 'fLx', 'fLz', 'fLy'];
const ANG = new Set(['eR', 'eL', 'kR', 'kL', 'yaw', 'cYaw', 'lean', 'roll', 'hdP', 'hdY', 'aR', 'aL', 'bY', 'bP', 'bR']);
const ok = raw.map((r) => !!r), lost = ok.filter((x) => !x).length;
if (!ok.some(Boolean)) { console.log(JSON.stringify({ error: 'nobody followed: give --pick t:x,y on a frame where they are visible' })); process.exit(1); }
const series = {};
for (const c of CH) {
  const v = raw.map((r) => (r ? r[c] : null));
  if (ANG.has(c)) { let prev = null; for (let i = 0; i < v.length; i++) if (v[i] !== null) { if (prev !== null) v[i] = prev + wrap(v[i] - prev); prev = v[i]; } }
  const idx = v.map((x, i) => (x === null ? -1 : i)).filter((i) => i >= 0);
  for (let i = 0; i < v.length; i++) if (v[i] === null) { const a = idx.filter((j) => j < i).pop(), z = idx.find((j) => j > i); v[i] = a === undefined ? v[z] : z === undefined ? v[a] : v[a] + (v[z] - v[a]) * (i - a) / (z - a); }
  if (smooth > 0) { const s = v.slice(); for (let i = 0; i < v.length; i++) { let n = 0, sum = 0; for (let k = -smooth; k <= smooth; k++) if (v[i + k] !== undefined) { sum += v[i + k]; n++; } s[i] = sum / n; } series[c] = s; } else series[c] = v;
}

// ── 4. round trip through the game's solver ──
const J = R.newJoints(), errs = { hand: [], elbow: [], knee: [], foot: [], head: [] }, bones = [], unreach = [];
const ang = (a0, a1, b0, b1) => { const u = a1.clone().sub(a0).normalize(), v = b1.clone().sub(b0).normalize(); return Math.acos(Math.max(-1, Math.min(1, u.dot(v)))) * 180 / Math.PI; }; // degrees between two bones
const keys = [];
for (let i = 0; i < frames.length; i++) {
  const pose = R.basePose(); for (const c of CH) pose[c] = series[c][i]; pose.cLean = 0; pose.hx = 0; pose.hz = 0; pose.lY = 0; pose.lP = -0.5; pose.sq = 1; pose.flip = 0;
  R.solveRig({ x: 0, y: 0, z: 0, yaw: yaw0, build: b, anim: { pose } }, J);
  const ref = raw[i] && raw[i]._ref;
  if (ref) {
    const cm = (a, c) => a.distanceTo(c) * 100;
    errs.hand.push(cm(J.haR, ref.hR), cm(J.haL, ref.hL)); errs.elbow.push(cm(J.elR, ref.elR), cm(J.elL, ref.elL)); errs.foot.push(cm(J.ftR, ref.fR), cm(J.ftL, ref.fL)); errs.knee.push(cm(J.knR, ref.knR), cm(J.knL, ref.knL));
    bones.push(ang(J.shR, J.elR, J.shR, ref.elR), ang(J.elR, J.haR, ref.elR, ref.hR), ang(J.shL, J.elL, J.shL, ref.elL), ang(J.elL, J.haL, ref.elL, ref.hL), ang(J.hpR, J.knR, J.hpR, ref.knR), ang(J.knR, J.ftR, ref.knR, ref.fR), ang(J.hpL, J.knL, J.hpL, ref.knL), ang(J.knL, J.ftL, ref.knL, ref.fL)); errs.head.push(cm(J.head, ref.head));
    if (J.shR.distanceTo(ref.hR) > b.ua + b.fa || J.hpR.distanceTo(ref.fR) > b.th + b.sh) unreach.push(+frames[i].t.toFixed(3));
  }
  if (i % every === 0 || i === frames.length - 1) keys.push({ t: +(frames[i].t - frames[0].t).toFixed(4), pose, tracked: !!raw[i] });
}
// ── 5. timing: how fast the hands move, frame to frame (in our scale), the holds (still for 3+ frames) and the peaks ──
const spd = []; for (let i = 1; i < frames.length; i++) { const a = raw[i - 1], c = raw[i]; spd.push(a && c ? (a._ref.hR.distanceTo(c._ref.hR) + a._ref.hL.distanceTo(c._ref.hL)) / 2 / (frames[i].t - frames[i - 1].t) : null); }
const known = spd.filter((v) => v !== null).sort((x, y) => x - y), still = known.length ? Math.max(0.6, known[Math.floor(known.length * 0.25)] * 1.5) : 0.6;
const holds = [], peaks = []; let run = [];
spd.forEach((v, i) => { if (v !== null && v < still) run.push(i + 1); else { if (run.length >= 3) holds.push([+(frames[run[0]].t).toFixed(2), +(frames[run[run.length - 1]].t).toFixed(2)]); run = []; } if (v !== null && i > 0 && i < spd.length - 1 && spd[i - 1] !== null && spd[i + 1] !== null && v > spd[i - 1] && v >= spd[i + 1] && v > still * 4) peaks.push([+frames[i + 1].t.toFixed(2), +v.toFixed(1)]); });
if (run.length >= 3) holds.push([+(frames[run[0]].t).toFixed(2), +(frames[run[run.length - 1]].t).toFixed(2)]);
const timing = { handSpeedMs: spd.map((v) => (v === null ? null : +v.toFixed(2))), holds, peaks, note: 'holds: the hands nearly still (a pose being held); peaks: the fastest moments (likely strikes: mark one as the clip\'s snap)' };
const stat = (a) => a.length ? { rms: +Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length).toFixed(1), worst: +Math.max(...a).toFixed(1) } : null;
const dur = keys[keys.length - 1].t || 1 / data.fps;
const deg = (c, v) => (ANG.has(c) ? +(v * 180 / Math.PI).toFixed(1) : +v.toFixed(3));
const lines = keys.map((k) => `  K(${Math.max(0.001, k.t).toFixed(3)}, PD({ ${CH.filter((c) => c !== 'bR').map((c) => `${c}: ${deg(c, k.pose[c])}`).join(', ')} }), 'linear'),${k.tracked ? '' : ' // filled (the tracker lost them)'}`);
const js = `// ${name}: measured from ${path.relative(process.cwd(), data.clip || dir)} (${frames[0].t.toFixed(2)}-${frames[frames.length - 1].t.toFixed(2)} s, ${keys.length} keys) by dev/tools/pose-to-clip.mjs.\n// The blade (bY, bP) is a guess: a tracker can't see a sword. Mark the strike with 'snap' (or a markers.contact) by hand.\nA.${name} = clip(${dur.toFixed(3)}, [\n${lines.join('\n')}\n]);\n`;
fs.writeFileSync(path.join(dir, 'clip.js'), js);
fs.writeFileSync(path.join(dir, 'keys.json'), JSON.stringify({ name, build: buildKey, yaw0, fps: data.fps, t0: frames[0].t, keys: keys.map((k) => ({ t: k.t, tracked: k.tracked, pose: Object.fromEntries(CH.map((c) => [c, +k.pose[c].toFixed(4)])) })) }));
const BN = ['upperArmR', 'forearmR', 'upperArmL', 'forearmL', 'thighR', 'shinR', 'thighL', 'shinL'], perBone = Object.fromEntries(BN.map((n, k) => [n, stat(bones.filter((_, i) => i % 8 === k))]));
const report = { name, frames: frames.length, boneAngleDeg: stat(bones), perBone, keys: keys.length, duration: +dur.toFixed(3), lostFrames: lost, errorCm: { hands: stat(errs.hand), elbows: stat(errs.elbow), knees: stat(errs.knee), feet: stat(errs.foot), head: stat(errs.head) }, timing: { holds, peaks }, unreachable: unreach.length ? unreach : 'none', grip: gripFix, blade: bladeFix ? 'set by hand (--blade)' : 'guessed (forearm, or the left-to-right hand line when gripping)' };
fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify({ ...report, timing }, null, 1));
console.log(JSON.stringify(report));
