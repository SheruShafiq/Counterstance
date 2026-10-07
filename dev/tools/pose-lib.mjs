// Dev-only: how an LLM sees a pose or a clip (CS-194, 2026-10-05). The game's look was chosen because it hides pose flaws
// ("makes the animations look WAY better than they are"), so a session judging a pose from it is half blind. On ten factual
// questions about slash1 the game's look answered about 1.5, an x-ray stick sheet about 7.5, this text all 10, at the same cost
// (docs/archive/AUDIT_2026-10-05.md §1 B). This solves clips with the game's own rig (rig-node.mjs) on the body that really plays them
// and reports them in words and numbers: the pose in body terms, the motion in 60 fps frames, and the craft checks.
// Used by pose-read.mjs (text) and pose-sheet.mjs (the x-ray picture).
import { loadRig } from './rig-node.mjs';

export const R = loadRig({ heroes: true });
const { V3 } = R;
export const deg = (r) => Math.round(r * 180 / Math.PI);
// the root's frame at yaw 0: forward +z, the body's right -x, up +y  →  { r, f, u } in metres
export const loc = (v) => ({ r: -v.x, f: v.z, u: v.y });
export const JOINTS = ['hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'tip', 'pom', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL'];

export function clipInfo(name, buildKey) {
  const c = R.A[name];
  if (!c || !c.keys) throw new Error(`no clip "${name}" (node dev/tools/pose-read.mjs --list)`);
  const bk = buildKey || R.buildFor(name), b = R.BUILD[bk];
  const atkKey = Object.keys(R.ATTACKS).find((k) => R.ATTACKS[k].clip === name) || null;
  return { name, c, bk, b, atkKey, atk: atkKey ? R.ATTACKS[atkKey] : null, contact: R.strikeT(c) };
}
// one solved frame: the joints, and how far each limb was short of what the pose asked (the IK clamps silently)
export function solve(pose, b) {
  const J = R.newJoints(); R.RigDebug.on = true; R.RigDebug.reset();
  R.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose } }, J);
  const by = new Map(R.RigDebug.by); R.RigDebug.on = false;
  return { J, short: { armR: by.get(J.haR) || 0, armL: by.get(J.haL) || 0, legR: by.get(J.ftR) || 0, legL: by.get(J.ftL) || 0 } };
}
export const poseAt = (c, t, start = R.copyPose(R.A.STANCE)) => { const p = R.basePose(); R.Animator.evalClip(c, t, start, p); return p; };
// every 1/120 s of the clip (the game's step), solved
export function sample(info, hz = 120) {
  const out = [];
  for (let t = 0; t <= info.c.dur + 1e-6; t += 1 / hz) { const p = poseAt(info.c, t), s = solve(p, info.b); out.push({ t, p, J: s.J, short: s.short }); }
  return out;
}

// ── words ──
const side = (r) => Math.abs(r) < 0.05 ? 'centre' : `${Math.abs(r).toFixed(2)} ${r > 0 ? 'R' : 'L'}`;
const fb = (f) => Math.abs(f) < 0.05 ? 'level with the chest' : `${Math.abs(f).toFixed(2)} ${f > 0 ? 'in front' : 'behind'}`;
const LAND = [[0.15, 'ankle'], [0.5, 'knee'], [0.85, 'thigh'], [1.0, 'hip'], [1.15, 'waist'], [1.32, 'chest'], [1.45, 'shoulder'], [1.62, 'head'], [9, 'overhead']];
const height = (u) => { for (const [h, w] of LAND) if (u < h) return `${w} height (${u.toFixed(2)} m)`; };
export const dirWords = (d) => { // a direction in the body frame → "62° R of facing, 10° down"
  const yaw = Math.atan2(d.r, d.f), pitch = Math.asin(Math.max(-1, Math.min(1, d.u)));
  if (Math.abs(pitch) > 1.35) return pitch > 0 ? 'straight up' : 'straight down';
  const y = deg(yaw), ay = Math.abs(y), yw = ay < 8 ? 'forward' : ay > 172 ? 'straight back' : `${ay}° ${y > 0 ? 'R' : 'L'} of facing${ay > 90 ? ' (behind)' : ''}`;
  const p = deg(pitch); return `${yw}, ${Math.abs(p) < 5 ? 'level' : `${Math.abs(p)}° ${p > 0 ? 'up' : 'down'}`}`;
};
const ang3 = (a, m, z) => { const u = a.clone().sub(m).normalize(), v = z.clone().sub(m).normalize(); return deg(Math.acos(Math.max(-1, Math.min(1, u.dot(v))))); };
const segDist = (p, q, a, z) => { let best = 1e9; for (let i = 0; i <= 10; i++) { const x = p.clone().lerp(q, i / 10), ab = z.clone().sub(a), t = Math.max(0, Math.min(1, x.clone().sub(a).dot(ab) / ab.lengthSq())); best = Math.min(best, x.distanceTo(a.clone().addScaledVector(ab, t))); } return best; };
export const bearing = (v) => deg(Math.atan2(loc(v).r, loc(v).f)); // + = the body's right

// one pose in body terms (signs: R/L are the hero's own right and left; "in front"/"behind" the chest)
export function describe(p, b) {
  const { J, short } = solve(p, b), L = [];
  const hip = loc(J.hip), neck = loc(J.neck), T = J.neck.clone().sub(J.hip).normalize(), tl = loc(T);
  // (pose.yaw and cYaw turn the body to its LEFT when positive: frame() in rig.js. Said in words here so nobody has to know.)
  const chestYaw = deg(p.yaw + p.cYaw), hipYaw = deg(p.yaw);
  L.push(`  body: hips ${hip.u.toFixed(2)} m (${p.hy >= 0 ? '+' : ''}${(p.hy * 100).toFixed(0)} cm${p.hy < -0.25 ? ', deep crouch' : p.hy < -0.1 ? ', crouched' : ''})${Math.abs(hip.f) > 0.05 ? `, shifted ${fb(hip.f)}` : ''} · pelvis turned ${Math.abs(hipYaw)}° ${hipYaw >= 0 ? 'L' : 'R'}, chest ${Math.abs(chestYaw)}° ${chestYaw >= 0 ? 'L' : 'R'} · spine ${deg(Math.acos(T.y))}° off vertical toward ${dirWords({ r: tl.r, f: tl.f, u: 0 }).split(',')[0]}${p.roll ? ` · rolled ${deg(p.roll)}°` : ''} · head ${deg(p.hdP) >= 0 ? 'down' : 'up'} ${Math.abs(deg(p.hdP))}°${p.hdY ? `, turned ${Math.abs(deg(p.hdY))}° ${p.hdY > 0 ? 'R' : 'L'}` : ''}`);
  for (const [s, ha, el, sh, k] of [['R', J.haR, J.elR, J.shR, 'armR'], ['L', J.haL, J.elL, J.shL, 'armL']]) {
    const h = loc(ha), bend = ang3(sh, el, ha), cross = (s === 'R' ? h.r < -0.02 : h.r > 0.02) ? ' (across the body)' : '';
    L.push(`  ${s} hand: ${height(h.u)}, ${fb(h.f - neck.f)}, ${side(h.r)}${cross} · elbow ${bend}°${bend > 168 ? ' (straight)' : bend < 70 ? ' (tight)' : ''}${short[k] > 0.005 ? ` · IK SHORT ${(short[k] * 100).toFixed(0)} cm (asks more reach than the arm has: drawn straight)` : ''}${s === 'L' ? (p.grip > 0.8 ? ' · on the hilt' : p.grip > 0.2 ? ` · ${Math.round(p.grip * 100)}% toward the hilt` : ' · free') : ''}`);
  }
  const tip = loc(J.tip);
  L.push(`  blade: points ${dirWords(loc(J.bDir))} · tip at ${height(tip.u)}, ${fb(tip.f)}, ${side(tip.r)} · edge roll ${deg(p.bR)}°`);
  const fR = loc(J.ftR), fL = loc(J.ftL), kR = ang3(J.hpR, J.knR, J.ftR), kL = ang3(J.hpL, J.knL, J.ftL);
  L.push(`  legs: ${fR.f > fL.f ? 'R' : 'L'} foot leads · stance ${Math.abs(fR.f - fL.f).toFixed(2)} long × ${Math.abs(fR.r - fL.r).toFixed(2)} wide · R foot ${fR.u > 0.04 ? `up ${fR.u.toFixed(2)}` : 'down'}, L foot ${fL.u > 0.04 ? `up ${fL.u.toFixed(2)}` : 'down'} · knees R ${kR}°, L ${kL}°${Math.max(short.legR, short.legL) > 0.005 ? ` · IK SHORT leg ${(Math.max(short.legR, short.legL) * 100).toFixed(0)} cm` : ''}`);
  const db = segDist(J.haR.clone().addScaledVector(J.bDir, 0.12), J.tip, J.hip, J.neck);
  if (db < b.r.torsoW * 0.9) L.push(`  ⚠ the blade passes ${(db * 100).toFixed(0)} cm from the spine: THROUGH the torso`);
  return { text: L.join('\n'), J, short };
}

// ── the motion and the craft checks (docs/RESEARCH.md "Principles, and how to measure them") ──
// Each finding: { rule, ok, text }. ok false = worth a look; several approved moves fail some of these on purpose or by accident,
// and changing an approved move is the user's call (rule 12): these are readings, not a gate.
export function analyse(info, F = sample(info)) {
  const { c, contact, atk, atkKey, b } = info, keys = c.keys, segs = [], checks = [];
  const speed = [0]; for (let i = 1; i < F.length; i++) speed.push(F[i].J.tip.distanceTo(F[i - 1].J.tip) * 120);
  keys.forEach((k, i) => {
    const a = i === 0 ? 0 : keys[i - 1].t, z = k.t, idx = F.map((f, j) => j).filter((j) => F[j].t >= a - 1e-6 && F[j].t <= z + 1e-6);
    if (idx.length < 2) return;
    let travel = 0, pk = 0, pkT = a, sweep = 0, offPlane = 0; const sp = [];
    for (let n = 1; n < idx.length; n++) { const j = idx[n]; travel += F[j].J.tip.distanceTo(F[j - 1].J.tip); if (speed[j] > pk) { pk = speed[j]; pkT = F[j].t; } }
    for (let n = 2; n < idx.length; n += 2) sp.push(Math.round(F[idx[n]].J.tip.distanceTo(F[idx[n - 2]].J.tip) * 100));
    for (let n = 1; n < idx.length; n++) { const u = loc(F[idx[n]].J.bDir), v = loc(F[idx[n - 1]].J.bDir); let dy = Math.atan2(u.r, u.f) - Math.atan2(v.r, v.f); dy = Math.atan2(Math.sin(dy), Math.cos(dy)); sweep += dy; }
    // the swing plane: how far the blade strays mid-segment from the shortest turn between its two keys (an overhead cut
    // blended channel by channel swings round the side instead of over the top: slash3 points straight out to the right)
    const b0 = F[idx[0]].J.bDir.clone(), b1 = F[idx[idx.length - 1]].J.bDir.clone(), turn = Math.acos(Math.max(-1, Math.min(1, b0.dot(b1))));
    if (turn > 0.35 && turn < Math.PI - 0.17) {
      const ax = b0.clone().cross(b1).normalize();
      for (const j of idx) offPlane = Math.max(offPlane, Math.abs(Math.asin(Math.max(-1, Math.min(1, F[j].J.bDir.dot(ax))))));
    }
    segs.push({ i, a, z, travel, pk, pkT, sweep, offPlane: deg(offPlane), turn: deg(turn), sp });
  });
  if (contact !== null) {
    const strike = segs.find((s) => Math.abs(s.z - contact) < 1e-6), ant = segs.filter((s) => s.z < contact - 1e-6);
    const tA = ant.reduce((x, s) => x + s.z - s.a, 0), tS = strike ? strike.z - strike.a : 0, tR = c.dur - contact, pkA = Math.max(0, ...ant.map((s) => s.pk));
    checks.push({ rule: 'timing', ok: true, text: `frames @60: wind-up ${(tA * 60).toFixed(1)} · strike ${(tS * 60).toFixed(1)} · after ${(tR * 60).toFixed(1)} (${(tA / Math.max(1e-3, tS)).toFixed(1)} : 1 : ${(tR / Math.max(1e-3, tS)).toFixed(1)})` });
    if (strike) {
      checks.push({ rule: 'windup', ok: pkA <= strike.pk * 0.8, text: pkA <= strike.pk * 0.8 ? `the wind-up (${pkA.toFixed(0)} m/s) is slower than the cut (${strike.pk.toFixed(0)} m/s)` : `the wind-up moves the tip at ${pkA.toFixed(0)} m/s, ${pkA > strike.pk ? 'FASTER than' : 'nearly as fast as'} the cut (${strike.pk.toFixed(0)} m/s): no held anticipation for the eye` });
      const jC = F.findIndex((f) => f.t >= contact - 1e-6), atC = speed[jC] || 0, lead = Math.round((contact - strike.pkT) * 1000);
      checks.push({ rule: 'peak', ok: lead <= 17 && atC >= strike.pk * 0.3, text: `the tip is fastest ${lead > 0 ? `${lead} ms BEFORE` : lead < 0 ? `${-lead} ms after` : 'at'} the contact frame (the frame a hit-stop holds); at contact it moves ${atC.toFixed(0)} m/s, ${Math.round(100 * atC / Math.max(1, strike.pk))}% of its peak${lead > 17 || atC < strike.pk * 0.3 ? ': the freeze holds a blade that has already slowed' : ''}` });
    }
    if (atk) {
      const j0 = F.findIndex((f) => f.t >= atk.active[0] - 1e-6), b0 = j0 >= 0 ? bearing(F[j0].J.tip.clone().sub(F[j0].J.hip)) : 0;
      checks.push({ rule: 'sector', ok: atk.half >= 180 || Math.abs(b0) <= atk.half, text: `when the hit window opens (${atk.active[0]} s, ATTACKS.${atkKey}) the tip is at ${Math.abs(b0)}° ${b0 >= 0 ? 'R' : 'L'} of facing; the hit area is ±${atk.half}°${atk.half < 180 && Math.abs(b0) > atk.half ? ': the hit can land before the blade is there' : ''}` });
      if (contact < atk.active[0] || contact > atk.active[1]) checks.push({ rule: 'window', ok: false, text: `the contact key (${contact.toFixed(3)} s) is outside the hit window [${atk.active}]` });
    }
  } else checks.push({ rule: 'contact', ok: false, text: 'no contact (no snap key, no markers.contact): a hit-stop has no frame to hold' });
  const bent = segs.filter((s) => s.offPlane > 25);
  if (bent.length) checks.push({ rule: 'plane', ok: false, text: bent.map((s) => `K${s.i}→K${s.i + 1} turns ${s.turn}° but strays ${s.offPlane}° off its swing plane mid-way`).join('; ') + ' (the angles blend one by one: an overhead goes round the side)' });
  const clamped = F.filter((f) => Math.max(f.short.armR, f.short.armL, f.short.legR, f.short.legL) > 0.005);
  if (clamped.length) { const w = Math.max(...clamped.map((f) => Math.max(f.short.armR, f.short.armL, f.short.legR, f.short.legL))); checks.push({ rule: 'clamp', ok: w < 0.05, text: `IK short on ${clamped.length}/${F.length} frames, worst ${(w * 100).toFixed(0)} cm (what was written is not what is drawn)` }); }
  const thru = F.filter((f) => segDist(f.J.haR.clone().addScaledVector(f.J.bDir, 0.12), f.J.tip, f.J.hip, f.J.neck) < b.r.torsoW * 0.9);
  if (thru.length) checks.push({ rule: 'through', ok: false, text: `the blade is inside the torso on ${thru.length} frames (${thru[0].t.toFixed(3)}–${thru[thru.length - 1].t.toFixed(3)} s)` });
  return { segs, checks, speed };
}

// the whole readout, as text
export function readout(info, { brief = false } = {}) {
  const { name, c, bk, b, atk, atkKey, contact } = info, F = sample(info), A = analyse(info, F), out = [];
  out.push(`${name} · ${c.dur.toFixed(2)} s (${Math.round(c.dur * 60)} frames @60) · ${c.keys.length} keys · contact ${contact === null ? 'NONE' : contact.toFixed(3) + ' s'}${atk ? ` · ATTACKS.${atkKey}: hits ${atk.active[0]}-${atk.active[1]} s, ${atk.range} m × ±${atk.half}°` : ''} · on ${bk}'s body (arm ${(b.ua + b.fa).toFixed(2)} m)`);
  let prevT = 0;
  c.keys.forEach((k, i) => {
    const isC = contact !== null && Math.abs(k.t - contact) < 1e-6, role = isC ? 'CONTACT' : contact !== null && k.t < contact ? 'wind-up' : i === c.keys.length - 1 ? 'recovered' : 'follow-through';
    out.push(`K${i + 1} ${k.t.toFixed(3)} s (+${((k.t - prevT) * 60).toFixed(1)} f) ${k.e || 'inOutSine'}${k.chain ? ` chain ${k.chain}` : ''} · ${role}`);
    if (!brief) out.push(describe(k.p, b).text);
    prevT = k.t;
  });
  if (!brief) {
    out.push('motion (the blade tip; spacing = cm per 60 fps frame):');
    for (const s of A.segs) out.push(`  K${s.i}→K${s.i + 1} ${Math.round((s.z - s.a) * 1000)} ms: travels ${s.travel.toFixed(2)} m, turns ${Math.abs(deg(s.sweep))}° ${s.sweep < 0 ? 'R→L' : 'L→R'}, peak ${s.pk.toFixed(0)} m/s at ${s.pkT.toFixed(3)} s · spacing ${s.sp.join('·')}`);
  }
  out.push('checks:');
  for (const k of A.checks) out.push(`  ${k.ok ? '·' : '⚠'} ${k.rule}: ${k.text}`);
  return out.join('\n');
}
