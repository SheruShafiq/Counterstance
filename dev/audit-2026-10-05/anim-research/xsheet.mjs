import { loadRig } from '/Users/sheru/Documents/DEV_Personal/Counterstance/dev/tools/rig-node.mjs';
const R = loadRig();
const [clipName, a0, a1, cancel] = process.argv.slice(2); const c = R.A[clipName];
const J = R.newJoints(), pose = R.basePose(), start = R.copyPose(R.A.STANCE), st = R.strikeT(c);
const dt = 1/60; let prev = null, prevH=null; const rows = [];
const keyAt = (t) => c.keys.find(k => Math.abs(k.t - t) < dt/2);
for (let f = 0; f * dt <= c.dur + 1e-6; f++) {
  const t = f * dt; R.Animator.evalClip(c, t, start, pose); R.solveRig({ x:0,y:0,z:0,yaw:0, build:R.BUILD.player, anim:{pose} }, J);
  const tip = J.tip.clone(), h = J.haR.clone(); const v = prev ? tip.distanceTo(prev)/dt : 0; const vh = prevH? h.distanceTo(prevH)/dt:0; prev = tip; prevH=h;
  const ph = t < +a0 ? 'A' : t <= +a1 ? 'S' : t < +cancel ? 'R' : 'c';
  const k = keyAt(t); const bar = '#'.repeat(Math.min(40, Math.round(v/6)));
  rows.push(`${String(f).padStart(2)} ${ph}${k? (k.e==='snap'?'*':'o'):' '}${Math.abs(t-st)<dt/2?'X':' '} hand${vh.toFixed(0).padStart(4)} tip${v.toFixed(0).padStart(4)} ${bar}`);
}
console.log(`${clipName} @60fps  A=anticipation S=active R=recovery c=cancellable  o=key *=snap key X=contact (strikeT)  bar=tip m/s /6`);
console.log(rows.join('\n'));
