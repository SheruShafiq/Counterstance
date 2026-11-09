// Dev-only: how an LLM sees a pose or a clip (CS-194, 2026-10-05). The game's look was chosen because it hides pose flaws
// ("makes the animations look WAY better than they are"), so a session judging a pose from it is half blind. On ten factual
// questions about slash1 the game's look answered about 1.5, an x-ray stick sheet about 7.5, this text all 10, at the same cost
// (docs/archive/AUDIT_2026-10-05.md §1 B). This solves clips with the game's own rig (rig-node.mjs) on the body that really plays them
// and reports them in words and numbers: the pose in body terms, the motion in 60 fps frames, and the craft checks.
// Used by pose-read.mjs (text) and pose-sheet.mjs (the x-ray picture).
import fs from 'node:fs';
import path from 'node:path';
import { loadRig, ROOT } from './rig-node.mjs';

export const R = loadRig({ heroes: true });
// Vee's held wind-up in play (player.windWarp, CS-238): up to the key before the strike her clip runs at this pace, so the eye sees the
// wind-up's tip that much slower than the clip alone moves it. Read from player.js so the tool measures what the user sees (HQ, 2026-10-25)
export const WIND_WARP = +((fs.readFileSync(path.join(ROOT, 'js', 'player.js'), 'utf8').match(/an\.clipT < w\.ext - 1e-4 \? ([\d.]+) :/) || [])[1] || 1);
const { V3 } = R;
export const deg = (r) => Math.round(r * 180 / Math.PI);
// the root's frame at yaw 0: forward +z, the body's right -x, up +y  →  { r, f, u } in metres
export const loc = (v) => ({ r: -v.x, f: v.z, u: v.y });
export const JOINTS = ['hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'tip', 'pom', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL'];
// Clip groups are arrays with a keys() method too; they are not one playable clip.
export const isClip = (c) => !!c && Array.isArray(c.keys) && Number.isFinite(c.dur) && c.dur > 0;

export function clipInfo(name, buildKey) {
  const c = R.A[name];
  if (!isClip(c)) throw new Error(`no clip "${name}" (node dev/tools/pose-read.mjs --list)`);
  const bk = buildKey || R.buildFor(name), b = R.BUILD[bk];
  const atkKey = Object.keys(R.ATTACKS).find((k) => R.ATTACKS[k].clip === name) || null;
  return { name, c, bk, b, atkKey, atk: atkKey ? R.ATTACKS[atkKey] : null, contact: R.strikeT(c) };
}
// one solved frame: the joints, and how far each limb was short of what the pose asked (the IK clamps silently)
// (tall: rig.js's standTall, the heroes standing like people off-combat, FB-1249; 0, combat, unless asked)
export function solve(pose, b, tall = 0) {
  const J = R.newJoints(); R.RigDebug.on = true; R.RigDebug.reset();
  R.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose }, standTall: tall }, J);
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

// ── readings judged on the x-ray to be the pose's own (HQ, 2026-10-25: "If a flag is the pose's deliberate style, the tool learns an allow on
// that clip with the reason in the code, never the clip bent to the tool"). Keyed by the clip and the reading as the readout names it; a key
// added or moved renames the stretch, and the reading flags again to be judged again. The plane's numbers: how far the blade strays from the
// best single plane through all its directions in that stretch, beside the check's plane through the two ends (CS-207, 2026-10-26) ──
export const ALLOW = {
  slash1: {
    'plane K0→K1': 'the draw back for a level cut: the blade swept round her right side at chest height into the wind-up, within 20° of one plane; the shortest turn between its ends would lift it over her head',
    'plane K4→K5': 'the return to guard goes round her back, never back along the cut (ABCA, docs/guide/animation.md 12b): within 17° of one plane',
  },
  slash2: { 'plane K4→K5': 'the return from the high finish comes down her right side to guard, not back along the cut (12b): within 15° of one plane' },
  wheel: { 'plane K0→K1': "the wheel's wind-up: the blade wound level round to behind her before the turn, within 23° of one plane" },
  vWheelLong: { 'plane K0→K1': "the wheel's wind-up (grown from the wheel): wound level round to behind her, within 23° of one plane" },
  vKnife: {
    'plane K3→K4': "the reverse grip: the knife hangs ~55° down from her hand through the whole cut, so its direction traces a cone round the hand's level sweep (33° off any one plane); the cut's line is the hand's",
    'plane K9→K10': 'the recovery turns the knife from her reverse grip back to the ordinary one: within 7° of one plane',
  },
  riseCut: {
    'plane K0→K1': "the draw: the blade swung low round her left to trail behind her (the launcher's crouch), within 14° of one plane",
    'plane K1→K2': "the rising cut's ends are 170° apart, where the plane through them is undefined; the cut itself lies within 8° of one plane",
    balance: "rising off the back foot, the front knee lifted, as she drives up after them (the launcher's follow); the foot is down again by 0.32 s: a step up, not a fall",
  },
};
const allowed = (name, key) => (ALLOW[name] || {})[key];

// ── the motion and the craft checks (docs/RESEARCH.md "Principles, and how to measure them") ──
// Each finding: { rule, ok, text }. ok false = worth a look; several approved moves fail some of these on purpose or by accident,
// and changing an approved move is the user's call (rule 12): these are readings, not a gate.
export function analyse(info, F = sample(info)) {
  const { c, contact, atk, atkKey, b } = info, keys = c.keys, segs = [], checks = [];
  // the striking point: the blade's tip, or the limb an attack names (atk.limb: Clyde's kick strikes with his right foot, not his gun's muzzle;
  // CS-207, 2026-10-26). The plane and through checks are the blade's own and read only a blade
  const limb = (atk && atk.limb) || 'tip', pt = (f) => f.J[limb];
  const speed = [0]; for (let i = 1; i < F.length; i++) speed.push(pt(F[i]).distanceTo(pt(F[i - 1])) * 120);
  keys.forEach((k, i) => {
    const a = i === 0 ? 0 : keys[i - 1].t, z = k.t, idx = F.map((f, j) => j).filter((j) => F[j].t >= a - 1e-6 && F[j].t <= z + 1e-6);
    if (idx.length < 2) return;
    let travel = 0, pk = 0, pkT = a, sweep = 0, offPlane = 0; const sp = [];
    for (let n = 1; n < idx.length; n++) { const j = idx[n]; travel += pt(F[j]).distanceTo(pt(F[j - 1])); if (speed[j] > pk) { pk = speed[j]; pkT = F[j].t; } }
    for (let n = 2; n < idx.length; n += 2) sp.push(Math.round(pt(F[idx[n]]).distanceTo(pt(F[idx[n - 2]])) * 100));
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
    // (on Vee's body the wind-up plays at WIND_WARP in the game: its frames longer, its tip slower, as the user sees it)
    const warp = info.bk === 'vee' ? WIND_WARP : 1, tA = ant.reduce((x, s) => x + s.z - s.a, 0) / warp, tS = strike ? strike.z - strike.a : 0, tR = c.dur - contact, pkA = Math.max(0, ...ant.map((s) => s.pk)) * warp;
    checks.push({ rule: 'timing', ok: true, text: `frames @60: wind-up ${(tA * 60).toFixed(1)}${warp < 1 ? ' (in play, her wind-up at ' + Math.round(warp * 100) + '%)' : ''} · strike ${(tS * 60).toFixed(1)} · after ${(tR * 60).toFixed(1)} (${(tA / Math.max(1e-3, tS)).toFixed(1)} : 1 : ${(tR / Math.max(1e-3, tS)).toFixed(1)})` });
    if (strike) {
      checks.push({ rule: 'windup', ok: pkA <= strike.pk * 0.8, text: pkA <= strike.pk * 0.8 ? `the wind-up (${pkA.toFixed(0)} m/s) is slower than the cut (${strike.pk.toFixed(0)} m/s)` : `the wind-up moves the tip at ${pkA.toFixed(0)} m/s, ${pkA > strike.pk ? 'FASTER than' : 'nearly as fast as'} the cut (${strike.pk.toFixed(0)} m/s): no held anticipation for the eye` });
      const jC = F.findIndex((f) => f.t >= contact - 1e-6), atC = speed[jC] || 0, lead = Math.round((contact - strike.pkT) * 1000);
      checks.push({ rule: 'peak', ok: lead <= 17 && atC >= strike.pk * 0.3, text: `the tip is fastest ${lead > 0 ? `${lead} ms BEFORE` : lead < 0 ? `${-lead} ms after` : 'at'} the contact frame (the frame a hit-stop holds); at contact it moves ${atC.toFixed(0)} m/s, ${Math.round(100 * atC / Math.max(1, strike.pk))}% of its peak${lead > 17 || atC < strike.pk * 0.3 ? ': the freeze holds a blade that has already slowed' : ''}` });
    }
    if (atk) {
      const j0 = F.findIndex((f) => f.t >= atk.active[0] - 1e-6), b0 = j0 >= 0 ? bearing(pt(F[j0]).clone().sub(F[j0].J.hip)) : 0;
      checks.push({ rule: 'sector', ok: atk.half >= 180 || Math.abs(b0) <= atk.half, text: `when the hit window opens (${atk.active[0]} s, ATTACKS.${atkKey}) the tip is at ${Math.abs(b0)}° ${b0 >= 0 ? 'R' : 'L'} of facing; the hit area is ±${atk.half}°${atk.half < 180 && Math.abs(b0) > atk.half ? ': the hit can land before the blade is there' : ''}` });
      if (contact < atk.active[0] || contact > atk.active[1]) checks.push({ rule: 'window', ok: false, text: `the contact key (${contact.toFixed(3)} s) is outside the hit window [${atk.active}]` });
    }
  } else checks.push({ rule: 'contact', ok: false, text: 'no contact (no snap key, no markers.contact): a hit-stop has no frame to hold' });
  const bentAll = limb !== 'tip' ? [] : segs.filter((s) => s.offPlane > 25), bent = bentAll.filter((s) => !allowed(info.name, `plane K${s.i}→K${s.i + 1}`));
  for (const s of bentAll) if (!bent.includes(s)) checks.push({ rule: 'plane', ok: true, text: `allowed, K${s.i}→K${s.i + 1} (${s.offPlane}° off the plane through its ends): ${allowed(info.name, `plane K${s.i}→K${s.i + 1}`)}` });
  if (bent.length) checks.push({ rule: 'plane', ok: false, text: bent.map((s) => `K${s.i}→K${s.i + 1} turns ${s.turn}° but strays ${s.offPlane}° off its swing plane mid-way`).join('; ') + ' (the angles blend one by one: an overhead goes round the side)' });
  const clamped = F.filter((f) => Math.max(f.short.armR, f.short.armL, f.short.legR, f.short.legL) > 0.005);
  if (clamped.length) { const w = Math.max(...clamped.map((f) => Math.max(f.short.armR, f.short.armL, f.short.legR, f.short.legL))); checks.push({ rule: 'clamp', ok: w < 0.05, text: `IK short on ${clamped.length}/${F.length} frames, worst ${(w * 100).toFixed(0)} cm (what was written is not what is drawn)` }); }
  const thru = limb !== 'tip' ? [] : F.filter((f) => segDist(f.J.haR.clone().addScaledVector(f.J.bDir, 0.12), f.J.tip, f.J.hip, f.J.neck) < b.r.torsoW * 0.9);
  if (thru.length) checks.push({ rule: 'through', ok: false, text: `the blade is inside the torso on ${thru.length} frames (${thru[0].t.toFixed(3)}–${thru[thru.length - 1].t.toFixed(3)} s)` });
  checks.push(...bodyChecks(info, F));
  return { segs, checks, speed };
}

// ── the body's own checks (CS-238 step 2, "eyes", 2026-10-15): what the sticks and the numbers let through. The round-1 audit found
// hurt's elbow folded to 16° and mantle's knee to 21° (a body can't), the blade turning back on itself mid-cut, and stances whose weight
// sits off both feet; none of the checks above could see them. Readings, not a gate, like the rest.
// a body's centre of mass, roughly (Dempster's segment fractions): the trunk half the weight, the head 8%, the limbs the rest
export function com(J) {
  const m = (a, z) => a.clone().add(z).multiplyScalar(0.5), c = new V3();
  for (const [w, v] of [[0.5, m(J.hip, J.neck)], [0.08, J.head], [0.028, m(J.shR, J.elR)], [0.028, m(J.shL, J.elL)], [0.022, m(J.elR, J.haR)], [0.022, m(J.elL, J.haL)], [0.1, m(J.hpR, J.knR)], [0.1, m(J.hpL, J.knL)], [0.06, m(J.knR, J.ftR)], [0.06, m(J.knL, J.ftL)]]) c.addScaledVector(v, w);
  return c.divideScalar(1.0);
}
// how far the centre of mass falls outside what the feet on the ground hold up (m; 0 inside): a foot holds ~12 cm around it, two feet the
// strip between them; null when no foot is down (a jump, a fall: nothing to balance on)
export function offBalance(J) {
  const g = com(J), down = [J.ftR, J.ftL].filter((f) => f.y < 0.04), d2 = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((g.x - ax) * dx + (g.z - az) * dz) / L)) : 0; return Math.hypot(g.x - ax - dx * t, g.z - az - dz * t); };
  if (!down.length) return null;
  const d = down.length === 1 ? d2(down[0].x, down[0].z, down[0].x, down[0].z) : d2(down[0].x, down[0].z, down[1].x, down[1].z);
  return Math.max(0, d - 0.12);
}
export const FOLD = { elbow: 25, knee: 30 }; // the smallest inside angle a real elbow and knee close to (flexion ~150-155°, the limbs' own flesh in the way)
export function bodyChecks(info, F) {
  const out = [], ang = (a, m, z) => ang3(a, m, z), keys = info.c.keys;
  // folds: a joint closed past what a body can
  const folds = [];
  for (const f of F) for (const [name, a, m, z, lim] of [['R elbow', f.J.shR, f.J.elR, f.J.haR, FOLD.elbow], ['L elbow', f.J.shL, f.J.elL, f.J.haL, FOLD.elbow], ['R knee', f.J.hpR, f.J.knR, f.J.ftR, FOLD.knee], ['L knee', f.J.hpL, f.J.knL, f.J.ftL, FOLD.knee]]) { const v = ang(a, m, z); if (v < lim) folds.push({ name, v, t: f.t }); }
  if (folds.length) { const by = {}; for (const x of folds) if (!by[x.name] || x.v < by[x.name].v) by[x.name] = x; out.push({ rule: 'fold', ok: false, text: Object.values(by).map((x) => `${x.name} closes to ${x.v}° at ${x.t.toFixed(3)} s`).join('; ') + ` (a body stops near ${FOLD.elbow}° at the elbow, ${FOLD.knee}° at the knee)` }); }
  // retrace: within one key's stretch the tip turns back on the path it came along (a scrub, not a cut), at speed
  const back = [];
  const lb = (info.atk && info.atk.limb) || 'tip'; // (the striking point, as in analyse)
  for (let i = 2; i < F.length; i += 2) { if (i < 4) continue; const a = F[i - 4].J[lb], m = F[i - 2].J[lb], z = F[i].J[lb], u = m.clone().sub(a), v = z.clone().sub(m); if (u.length() * 60 > 1.5 && v.length() * 60 > 1.5 && u.normalize().dot(v.normalize()) < -0.5 && !keys.some((k) => k.t > F[i - 4].t + 1e-6 && k.t < F[i].t - 1e-6)) back.push(F[i - 2].t); }
  if (back.length) out.push({ rule: 'retrace', ok: false, text: `the tip doubles back on its own path between keys at ${back.slice(0, 4).map((t) => t.toFixed(3)).join(', ')} s (the curves overshoot: a key's timing or ease fights its neighbours)` });
  // balance at the keys (the poses a player reads): the weight held up by neither foot
  const off = [];
  for (const [i, k] of keys.entries()) { const f = F.reduce((b, x) => Math.abs(x.t - k.t) < Math.abs(b.t - k.t) ? x : b, F[0]), d = offBalance(f.J); if (d !== null && d > 0.12) off.push(`K${i + 1} ${(d * 100).toFixed(0)} cm`); }
  if (off.length && allowed(info.name, 'balance')) out.push({ rule: 'balance', ok: true, text: `allowed (${off.join(', ')} outside the feet): ${allowed(info.name, 'balance')}` });
  else if (off.length) out.push({ rule: 'balance', ok: false, text: `the centre of mass is outside the feet at ${off.join(', ')} (fine mid-lunge or falling; a held key reads as tipping over)` });
  // feet: a planted foot that slides (the clip's own frame: the root stays put, so a foot on the ground should too)
  let slip = 0, slipAt = 0; const plant = { R: null, L: null };
  // (from the first key on: before it the clip blends from whatever played last, here Vee's stance, not the move's own)
  for (const f of F) if (f.t >= keys[0].t - 1e-6) for (const [s, j] of [['R', f.J.ftR], ['L', f.J.ftL]]) { const down = j.y < 0.03; if (down && plant[s]) { const d = Math.hypot(j.x - plant[s].x, j.z - plant[s].z); if (d > slip) { slip = d; slipAt = f.t; } } plant[s] = down ? (plant[s] || j.clone()) : null; }
  // (an attack that moves the root, a lunge, a hop, a carry, slides the feet back in the clip's frame while they stay put on the ground:
  // the game moves the body forward under them, so those are judged in play: dev/scenarios/moves.js)
  const moves = Object.values(R.ATTACKS).some((a) => a && a.clip === info.name && (a.lunge || a.hop || a.carry || a.momentum || a.boost || a.launch || a.plummet));
  if (slip > 0.06 && !info.c.travel && !moves) out.push({ rule: 'feet', ok: slip < 0.12, text: `a planted foot slides ${(slip * 100).toFixed(0)} cm (by ${slipAt.toFixed(3)} s) without lifting: skating, unless the move travels` });
  return out;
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
    out.push(`motion (${atk && atk.limb ? 'the striking ' + atk.limb : 'the blade tip'}; spacing = cm per 60 fps frame):`);
    for (const s of A.segs) out.push(`  K${s.i}→K${s.i + 1} ${Math.round((s.z - s.a) * 1000)} ms: travels ${s.travel.toFixed(2)} m, turns ${Math.abs(deg(s.sweep))}° ${s.sweep < 0 ? 'R→L' : 'L→R'}, peak ${s.pk.toFixed(0)} m/s at ${s.pkT.toFixed(3)} s · spacing ${s.sp.join('·')}`);
  }
  out.push('checks:');
  for (const k of A.checks) out.push(`  ${k.ok ? '·' : '⚠'} ${k.rule}: ${k.text}`);
  return out.join('\n');
}
