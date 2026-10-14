// Posing metrics over every clip's keys, on the game's own rig (pose-lib). Research scratch from 2026-10-14, kept for reuse.
//   node docs/archive/anim-research-2026-10-14/metrics/posemetrics.mjs
const ROOT = new URL('../../../../', import.meta.url).pathname;
const m = await import(ROOT + 'dev/tools/pose-lib.mjs');
const { R, solve, poseAt } = m;
const deg = (r) => r * 180 / Math.PI;
const ang = (u, v) => deg(Math.acos(Math.max(-1, Math.min(1, u.clone().normalize().dot(v.clone().normalize())))));
function metrics(J, b) {
  const legLen = b.th + b.sh, standH = b.hipH + b.torso + b.neck + b.headR * 2;
  const fr = J.ftR, fl = J.ftL, up = J.head.clone().sub(J.hip);
  const depth = J.hip.y / b.hipH, stance = Math.hypot(fr.x - fl.x, fr.z - fl.z) / legLen;
  const loa = Math.min(ang(J.hip.clone().sub(fr), up), ang(J.hip.clone().sub(fl), up));
  let spread = 0; for (const k of ['head', 'haR', 'haL', 'ftR', 'ftL', 'elR', 'elL', 'knR', 'knL']) spread = Math.max(spread, J[k].distanceTo(J.hip)); spread /= standH;
  const el = (s, e, h) => ang(s.clone().sub(e), h.clone().sub(e));
  const eR = el(J.shR, J.elR, J.haR), eL = el(J.shL, J.elL, J.haL), kR = el(J.hpR, J.knR, J.ftR), kL = el(J.hpL, J.knL, J.ftL);
  return { depth, stance, loa, spread, armTwin: Math.abs(eR - eL) < 15 && Math.abs((J.haR.y - J.shR.y) - (J.haL.y - J.shL.y)) < 0.1, legTwin: Math.abs(kR - kL) < 12 && Math.abs(fr.y - fl.y) < 0.05 };
}
const pct = (arr, q) => { const s = [...arr].sort((a, b) => a - b); return s[Math.floor(q * (s.length - 1))]; };
const rows = [];
for (const name of Object.keys(R.A)) {
  const c = R.A[name]; if (!c || !Array.isArray(c.keys)) continue;
  let bk; try { bk = R.buildFor(name); } catch (e) { bk = 'player'; } const b = R.BUILD[bk] || R.BUILD.player, contact = R.strikeT(c);
  const keys = c.keys.map((k) => ({ t: k.t, ...metrics(solve(poseAt(c, k.t), b).J, b) }));
  let retrace = null;
  if (contact != null && contact < c.dur - 0.05) { const pre = [], post = []; for (let t = 0; t <= c.dur + 1e-6; t += 1 / 120) { const J = solve(poseAt(c, t), b).J; (t <= contact ? pre : post).push(J.haR.clone()); } let s = 0; for (const q of post) { let best = 1e9; for (const p of pre) best = Math.min(best, p.distanceTo(q)); s += best; } retrace = s / post.length; }
  rows.push({ name, keys, contact, retrace });
}
const all = rows.flatMap((r) => r.keys), f = (fn) => { const v = all.map(fn); return `p10 ${pct(v, .1).toFixed(2)} median ${pct(v, .5).toFixed(2)} p90 ${pct(v, .9).toFixed(2)}`; };
console.log(`clips ${rows.length}, keys ${all.length}`);
console.log('depth (hip / standing hip):', f((k) => k.depth)); console.log('stance (feet apart / leg):', f((k) => k.stance)); console.log('spread:', f((k) => k.spread));
console.log('arms twinned', all.filter((k) => k.armTwin).length, 'legs twinned', all.filter((k) => k.legTwin).length, 'of', all.length);
const rt = rows.filter((r) => r.retrace != null); console.log('right hand returns within 5 cm of its way out:', rt.filter((r) => r.retrace < 0.05).map((r) => r.name).join(', '));
