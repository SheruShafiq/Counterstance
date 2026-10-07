#!/usr/bin/env node
// Lint every animation clip with the game's own solver (dev only). GPT's motion manual, checked 2026-10-01: the rig silently
// shortens a limb that can't reach, and nothing told us. This plays every clip in anims.js at 120 steps a second on each
// build, and reports:
//   IK_CLAMP    the pose asks a limb for more than it has (how often, and the worst shortfall in cm)
//   ANGLE_WRAP  an angle channel turns more than 180° between two keys (often a typo; a real spin should be marked spin)
//   NO_CONTACT  a clip with no 'snap' key and no markers.contact (hit-stops and effects have no moment to hold)
//   node dev/tools/clip-lint.mjs [--build vee,clyde,player] [--only name,name] [--json]
// Each clip is solved on the body that plays it (2026-10-05: Vee's for anims.js, Clyde's for his own clips in clyde.js). Until then
// it measured BUILD.player, which nobody plays (Vee's arms clamp on 42% more frames) and never saw Clyde's clips.
// For the craft checks (fastest at contact, the swing plane, the hit window against the blade): node dev/tools/pose-read.mjs --attacks
import { loadRig } from './rig-node.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const R = loadRig({ heroes: true }), forced = opt('--build', null), only = opt('--only', null) ? opt('--only').split(',') : null;
const rows = [];
for (const [name, c] of Object.entries(R.A)) {
  if (!c || !c.keys || !c.dur || (only && !only.includes(name))) continue;
  const issues = [];
  for (const bk of forced ? forced.split(',') : [R.buildFor(name)]) {
    const b = R.BUILD[bk], J = R.newJoints(), pose = R.basePose(), start = R.copyPose(R.A.STANCE || R.basePose());
    R.RigDebug.on = true; R.RigDebug.reset(); let frames = 0, clamped = 0;
    for (let t = 0; t <= c.dur + 1e-6; t += 1 / 120) {
      R.Animator.evalClip(c, t, start, pose); const before = R.RigDebug.clamps;
      R.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose } }, J); frames++; if (R.RigDebug.clamps > before) clamped++;
    }
    // (under 2 cm short draws the same as a reach: not worth a line)
    if (clamped && R.RigDebug.worst >= 0.02) issues.push({ rule: 'IK_CLAMP', build: bk, frames: `${clamped}/${frames}`, worstCm: +(R.RigDebug.worst * 100).toFixed(1), limbs: Object.fromEntries([['armR', J.haR], ['armL', J.haL], ['legR', J.ftR], ['legL', J.ftL]].filter(([, j]) => R.RigDebug.by.has(j)).map(([k, j]) => [k, +(R.RigDebug.by.get(j) * 100).toFixed(1)])) });
    R.RigDebug.on = false;
  }
  for (let i = 1; i < c.keys.length; i++) for (const ch of R.ANGLE_CH) { const a = c.keys[i - 1].p[ch], z = c.keys[i].p[ch]; if (Math.abs(z - a) > Math.PI && !c.spin) issues.push({ rule: 'ANGLE_WRAP', channel: ch, at: c.keys[i].t, deg: +((z - a) * 180 / Math.PI).toFixed(0) }); }
  if (R.strikeT(c) === null && !c.travel && !/stance|idle|land|glance|chiburi|mantle|death|hurt/i.test(name)) issues.push({ rule: 'NO_CONTACT' }); // (travel: a pose held on the way, no contact by design: Clyde's fists' lunge)
  if (issues.length) rows.push({ clip: name, dur: +c.dur.toFixed(2), issues });
}
if (args.includes('--json')) console.log(JSON.stringify(rows, null, 1));
else {
  const count = (r) => rows.filter((x) => x.issues.some((i) => i.rule === r)).length;
  console.log(`${Object.keys(R.A).length} poses and clips · ${rows.length} clips with findings · IK_CLAMP ${count('IK_CLAMP')} · ANGLE_WRAP ${count('ANGLE_WRAP')} · NO_CONTACT ${count('NO_CONTACT')}`);
  for (const r of rows) console.log(`  ${r.clip} (${r.dur} s): ${r.issues.map((i) => i.rule === 'IK_CLAMP' ? `IK_CLAMP ${i.build} ${i.frames} frames, worst ${i.worstCm} cm (${Object.entries(i.limbs).map(([k, v]) => k + ' ' + v).join(', ')})` : i.rule === 'ANGLE_WRAP' ? `ANGLE_WRAP ${i.channel} ${i.deg}° at ${i.at}` : i.rule).join(' · ')}`);
}
