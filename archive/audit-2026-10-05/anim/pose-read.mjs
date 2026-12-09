#!/usr/bin/env node
// AUDIT PROTOTYPE (scratch, not the repo): a text "perception channel" for poses and clips.
// Solves a clip with the game's own rig (rig-node.mjs) on the hero's real build and prints, per key, the pose in body terms
// (heights as landmarks, directions in degrees off the facing, elbows/knees as joint angles, the blade in words), then per
// segment the motion (tip travel, sweep, spacing per 60 fps frame), then principle checks (anticipation vs strike speed,
// IK clamps, blade through own body, contact key vs ATTACKS.active). Also dumps joints at 120 Hz to JSON for stick.py.
//   node pose-read.mjs slash1 [--build vee|player|clyde] [--atk s1] [--json out.json] [--brief]
import fs from 'node:fs';
import vm from 'node:vm';
const ROOT = '/Users/sheru/Documents/DEV_Personal/Counterstance';
const { loadRig } = await import(ROOT + '/dev/tools/rig-node.mjs');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const R = loadRig();
// the heroes' builds live in dress.js (which needs the page); lift the two BUILD lines out of it
const dress = fs.readFileSync(ROOT + '/js/dress.js', 'utf8');
for (const m of dress.matchAll(/^BUILD\.(\w+) = (\{.*\});/gm)) R.BUILD[m[1]] = vm.runInNewContext('(' + m[2] + ')');
// the attacks, from player.js (one object literal per line)
const ATK = {};
for (const m of fs.readFileSync(ROOT + '/js/player.js', 'utf8').matchAll(/^\s+(\w+): (\{ clip: '\w+'.*\}),/gm)) { try { ATK[m[1]] = vm.runInNewContext('(' + m[2] + ')'); } catch (e) { /* skip */ } }
for (const m of fs.readFileSync(ROOT + '/js/player.js', 'utf8').matchAll(/^ATTACKS\.(\w+) = (\{.*\});/gm)) { try { ATK[m[1]] = vm.runInNewContext('(' + m[2] + ')'); } catch (e) { /* skip */ } }

const name = args.find((a, i) => !a.startsWith('--') && (i === 0 || !args[i - 1].startsWith('--')));
const c = R.A[name]; if (!c || !c.keys) { console.error('no clip ' + name); process.exit(2); }
const bk = opt('--build', 'vee'), b = R.BUILD[bk], brief = args.includes('--brief');
const atkKey = opt('--atk', Object.keys(ATK).find((k) => ATK[k].clip === name)), atk = atkKey ? ATK[atkKey] : null;
const deg = (r) => Math.round(r * 180 / Math.PI);
const start = R.copyPose(R.A.STANCE);
// body frame of the root (yaw 0): F = +z, Rt = -x, up = +y
const loc = (v) => ({ r: -v.x, f: v.z, u: v.y });
const solve = (pose) => { const J = R.newJoints(); R.RigDebug.on = true; R.RigDebug.reset(); R.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose } }, J); const by = new Map(R.RigDebug.by); R.RigDebug.on = false; return { J, short: { armR: by.get(J.haR) || 0, armL: by.get(J.haL) || 0, legR: by.get(J.ftR) || 0, legL: by.get(J.ftL) || 0 } }; };
const at = (t) => { const p = R.basePose(); R.Animator.evalClip(c, t, start, p); return p; };
// words
const side = (r) => Math.abs(r) < 0.05 ? 'centre' : `${Math.abs(r).toFixed(2)} ${r > 0 ? 'R' : 'L'}`;
const fb = (f) => Math.abs(f) < 0.05 ? 'level with chest' : `${Math.abs(f).toFixed(2)} ${f > 0 ? 'fwd' : 'back'}`;
const LAND = [[0.15, 'ankle'], [0.5, 'knee'], [0.85, 'thigh'], [1.0, 'hip'], [1.15, 'waist'], [1.32, 'chest'], [1.45, 'shoulder'], [1.62, 'head'], [9, 'overhead']];
const height = (u) => { for (const [h, w] of LAND) if (u < h) return `${w} (${u.toFixed(2)} m)`; };
const dirWords = (d) => { // a unit vector in the body frame → "62° L of facing, 10° down"
  const yaw = Math.atan2(d.r, d.f), pitch = Math.asin(Math.max(-1, Math.min(1, d.u)));
  if (Math.abs(pitch) > 1.35) return pitch > 0 ? 'straight up' : 'straight down';
  const y = deg(yaw), ay = Math.abs(y), yw = ay < 8 ? 'forward' : ay > 172 ? 'straight back' : `${ay}° ${y > 0 ? 'R' : 'L'} of facing${ay > 90 ? ' (behind)' : ''}`;
  const p = deg(pitch); return `${yw}, ${Math.abs(p) < 5 ? 'level' : `${Math.abs(p)}° ${p > 0 ? 'up' : 'down'}`}`;
};
const ang3 = (a, m, z) => { const u = a.clone().sub(m).normalize(), v = z.clone().sub(m).normalize(); return deg(Math.acos(Math.max(-1, Math.min(1, u.dot(v))))); };
const segDist = (p, q, a, z) => { // closest distance between segments pq and az (sampled; fine for a readout)
  let best = 1e9; for (let i = 0; i <= 10; i++) { const x = p.clone().lerp(q, i / 10), ab = z.clone().sub(a), t = Math.max(0, Math.min(1, x.clone().sub(a).dot(ab) / ab.lengthSq())); best = Math.min(best, x.distanceTo(a.clone().addScaledVector(ab, t))); } return best; };
const describe = (p, label) => {
  const { J, short } = solve(p), L = [];
  const hip = loc(J.hip), neck = loc(J.neck), T = J.neck.clone().sub(J.hip).normalize(), tl = loc(T);
  const chestYaw = deg(p.yaw + p.cYaw), hipYaw = deg(p.yaw);
  L.push(`  body: hips ${hip.u.toFixed(2)} m (${p.hy >= 0 ? '+' : ''}${(p.hy * 100).toFixed(0)} cm${p.hy < -0.25 ? ', deep crouch' : p.hy < -0.1 ? ', crouched' : ''})${Math.abs(hip.f) > 0.05 ? ` shifted ${fb(hip.f)}` : ''} · pelvis ${Math.abs(hipYaw)}° ${hipYaw >= 0 ? 'L' : 'R'}, chest ${Math.abs(chestYaw)}° ${chestYaw >= 0 ? 'L' : 'R'} of facing · spine ${deg(Math.acos(T.y))}° from vertical toward ${dirWords({ r: tl.r, f: tl.f, u: 0 }).split(',')[0]}${p.roll ? ` · rolled ${deg(p.roll)}°` : ''} · head ${deg(p.hdP) >= 0 ? 'down' : 'up'} ${Math.abs(deg(p.hdP))}°${p.hdY ? `, turned ${Math.abs(deg(p.hdY))}° ${p.hdY > 0 ? 'R' : 'L'}` : ''}`);
  for (const [s, ha, el, sh, k] of [['R', J.haR, J.elR, J.shR, 'armR'], ['L', J.haL, J.elL, J.shL, 'armL']]) {
    const h = loc(ha), bend = ang3(sh, el, ha), cross = (s === 'R' ? h.r < -0.02 : h.r > 0.02) ? ' (crossed over the body)' : '';
    L.push(`  ${s} hand: ${height(h.u)}, ${fb(h.f - neck.f)} of the chest, ${side(h.r)}${cross} · elbow ${bend}°${bend > 168 ? ' (straight)' : bend < 70 ? ' (tight)' : ''}${short[k] > 0.005 ? ` · IK SHORT ${(short[k] * 100).toFixed(0)} cm (pose asks more reach than the arm has; rendered straight)` : ''}${s === 'L' ? (p.grip > 0.8 ? ' · on the hilt' : p.grip > 0.2 ? ` · ${Math.round(p.grip * 100)}% toward the hilt` : ' · free') : ''}`);
  }
  const bd = loc(J.bDir), tip = loc(J.tip);
  L.push(`  blade: points ${dirWords(bd)} · tip at ${height(tip.u)}, ${fb(tip.f)}, ${side(tip.r)} · edge roll ${deg(p.bR)}°`);
  const fR = loc(J.ftR), fL = loc(J.ftL), kR = ang3(J.hpR, J.knR, J.ftR), kL = ang3(J.hpL, J.knL, J.ftL);
  const fwdFoot = fR.f > fL.f ? 'R' : 'L';
  L.push(`  legs: ${fwdFoot} foot leads · stance ${Math.abs(fR.f - fL.f).toFixed(2)} long × ${Math.abs(fR.r - fL.r).toFixed(2)} wide · R foot ${fR.u > 0.04 ? `off the ground ${fR.u.toFixed(2)}` : 'down'}, L foot ${fL.u > 0.04 ? `off the ground ${fL.u.toFixed(2)}` : 'down'} · knees R ${kR}°, L ${kL}°${short.legR > 0.005 || short.legL > 0.005 ? ` · IK SHORT leg ${(Math.max(short.legR, short.legL) * 100).toFixed(0)} cm` : ''}`);
  // the blade through its own body: closest approach of the blade (hand→tip) to the spine (hip→neck), against the torso's half-width
  const db = segDist(J.haR.clone().addScaledVector(J.bDir, 0.12), J.tip, J.hip, J.neck);
  if (db < b.r.torsoW * 0.9) L.push(`  ⚠ the blade passes ${(db * 100).toFixed(0)} cm from the spine: THROUGH the torso`);
  return { text: L.join('\n'), J, short };
};
// ── per key ──
const keys = c.keys, contact = R.strikeT(c), out = [];
out.push(`${name} · ${c.dur.toFixed(2)} s (${Math.round(c.dur * 60)} frames @60) · ${keys.length} keys · contact ${contact === null ? 'NONE' : contact.toFixed(3) + ' s'}${atk ? ` · attack ${atkKey}: active ${atk.active[0]}-${atk.active[1]} s, sector ${atk.range} m × ±${atk.half}°` : ''} · build ${bk} (arm ${(b.ua + b.fa).toFixed(2)} m)`);
out.push(`start: ${'STANCE (blend from wherever the body was)'}`);
let prevT = 0; const phases = [];
keys.forEach((k, i) => {
  const isC = contact !== null && Math.abs(k.t - contact) < 1e-6;
  const role = isC ? 'CONTACT' : contact !== null && k.t < contact ? 'anticipation' : i === keys.length - 1 ? 'recovered' : 'follow-through';
  phases.push({ i, t: k.t, role });
  out.push(`K${i + 1} t=${k.t.toFixed(3)} (+${Math.round((k.t - prevT) * 1000)} ms = ${((k.t - prevT) * 60).toFixed(1)} f) ease ${k.e}${k.chain ? ` chain ${k.chain}` : ''} · ${role}`);
  if (!brief) out.push(describe(k.p, 'K' + (i + 1)).text);
  prevT = k.t;
});
// ── motion between keys, sampled at 120 Hz ──
const frames = []; for (let t = 0; t <= c.dur + 1e-6; t += 1 / 120) { const p = at(t), s = solve(p); frames.push({ t, J: s.J, short: s.short, p }); }
const tipSpeed = []; for (let i = 1; i < frames.length; i++) tipSpeed.push(frames[i].J.tip.distanceTo(frames[i - 1].J.tip) * 120);
out.push('motion (blade tip; spacing = cm moved per 60 fps frame):');
let k0 = 0; const segs = [];
keys.forEach((k, i) => {
  const a = i === 0 ? 0 : keys[i - 1].t, z = k.t, F = frames.filter((f) => f.t >= a - 1e-6 && f.t <= z + 1e-6);
  if (F.length < 2) return;
  let travel = 0, sweep = 0, pk = 0; const sp = [];
  for (let j = 1; j < F.length; j++) { const d = F[j].J.tip.distanceTo(F[j - 1].J.tip); travel += d; pk = Math.max(pk, d * 120); }
  for (let j = 2; j < F.length; j += 2) sp.push(Math.round(F[j].J.tip.distanceTo(F[j - 2].J.tip) * 100));
  const y0 = Math.atan2(loc(F[0].J.bDir).r, loc(F[0].J.bDir).f), y1 = Math.atan2(loc(F[F.length - 1].J.bDir).r, loc(F[F.length - 1].J.bDir).f);
  for (let j = 1; j < F.length; j++) { const u = loc(F[j].J.bDir), v = loc(F[j - 1].J.bDir); let dy = Math.atan2(u.r, u.f) - Math.atan2(v.r, v.f); dy = Math.atan2(Math.sin(dy), Math.cos(dy)); sweep += dy; }
  segs.push({ i, a, z, travel, pk, sweep });
  out.push(`  K${i}→K${i + 1} (${Math.round((z - a) * 1000)} ms): tip travels ${travel.toFixed(2)} m, blade turns ${Math.abs(deg(sweep))}° ${sweep < 0 ? 'R→L' : 'L→R'} (horizontal), peak ${pk.toFixed(0)} m/s · spacing ${sp.join('·')}`);
});
// ── principle checks ──
out.push('checks:');
if (contact !== null) {
  const ant = segs.filter((s) => s.z <= contact + 1e-6), strike = segs.find((s) => Math.abs(s.z - contact) < 1e-6), antOnly = ant.filter((s) => s !== strike);
  const pkA = Math.max(0, ...antOnly.map((s) => s.pk)), tA = antOnly.reduce((x, s) => x + s.z - s.a, 0), tS = strike ? strike.z - strike.a : 0, tR = c.dur - contact;
  out.push(`  timing (frames @60): anticipation ${(tA * 60).toFixed(1)} · strike ${(tS * 60).toFixed(1)} · after ${(tR * 60).toFixed(1)}  (ratio ${(tA / Math.max(1e-3, tS)).toFixed(1)} : 1 : ${(tR / Math.max(1e-3, tS)).toFixed(1)})`);
  if (strike && pkA > strike.pk * 0.8) out.push(`  ⚠ the wind-up moves the tip at ${pkA.toFixed(0)} m/s, ${pkA > strike.pk ? 'FASTER than' : 'nearly as fast as'} the cut (${strike.pk.toFixed(0)} m/s): the anticipation reads as a second strike / a pop`);
  if (atk && (contact < atk.active[0] || contact > atk.active[1])) out.push(`  ⚠ contact key ${contact.toFixed(3)} s is outside ATTACKS.${atkKey}.active [${atk.active}] (two sources of truth for "when it hits")`);
  else if (atk) out.push(`  contact key inside ATTACKS.${atkKey}.active [${atk.active}] (hit window opens ${Math.round((contact - atk.active[0]) * 1000)} ms before the contact key)`);
}
const clampF = frames.filter((f) => Math.max(f.short.armR, f.short.armL, f.short.legR, f.short.legL) > 0.005);
if (clampF.length) { const w = Math.max(...clampF.map((f) => Math.max(f.short.armR, f.short.armL, f.short.legR, f.short.legL))); out.push(`  IK clamp on ${clampF.length}/${frames.length} frames, worst ${(w * 100).toFixed(0)} cm (the arm renders straight; what you wrote is not what is drawn)`); }
const thru = frames.filter((f) => segDist(f.J.haR.clone().addScaledVector(f.J.bDir, 0.12), f.J.tip, f.J.hip, f.J.neck) < b.r.torsoW * 0.9);
if (thru.length) out.push(`  ⚠ blade inside the torso on ${thru.length} frames (${thru.slice(0, 1).map((f) => f.t.toFixed(3))}–${thru.slice(-1).map((f) => f.t.toFixed(3))} s)`);
const kinks = []; for (let i = 2; i < frames.length; i++) { const a = frames[i - 1].J.tip.clone().sub(frames[i - 2].J.tip), z = frames[i].J.tip.clone().sub(frames[i - 1].J.tip); if (a.length() > 0.02 && z.length() > 0.02) { const t = deg(a.angleTo(z)); if (t > 75) kinks.push(`${frames[i - 1].t.toFixed(3)}s ${t}°`); } }
if (kinks.length) out.push(`  ⚠ the tip path kinks (turns >75° between two 120 Hz frames while moving): ${kinks.slice(0, 6).join(', ')}${kinks.length > 6 ? ` +${kinks.length - 6}` : ''}`);
console.log(out.join('\n'));
if (opt('--json')) {
  const P = (v) => [+(-v.x).toFixed(3), +v.z.toFixed(3), +v.y.toFixed(3)]; // r, f, u
  const JN = ['hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'tip', 'pom', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL'];
  const dump = (J) => Object.fromEntries(JN.map((k) => [k, P(J[k])]));
  fs.writeFileSync(opt('--json'), JSON.stringify({ name, dur: c.dur, contact, build: bk, keys: keys.map((k, i) => ({ i: i + 1, t: k.t, e: k.e, role: phases[i].role, J: dump(solve(k.p).J), short: solve(k.p).short })), frames: frames.map((f) => ({ t: +f.t.toFixed(4), J: dump(f.J) })) }));
}
