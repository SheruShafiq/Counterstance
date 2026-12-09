// When the hit window opens (ATTACKS.active[0]), where is the drawn blade? Hitboxes never read the art (by design), so measure how far
// the art is from the hitbox: the blade's bearing off the facing at active[0] and at the contact key, against the sector's half-angle.
const ROOT = '/Users/sheru/Documents/DEV_Personal/Counterstance';
const { loadRig } = await import(ROOT + '/dev/tools/rig-node.mjs'); import fs from 'node:fs'; import vm from 'node:vm';
const R = loadRig(); for (const m of fs.readFileSync(ROOT + '/js/dress.js', 'utf8').matchAll(/^BUILD\.(\w+) = (\{.*\});/gm)) R.BUILD[m[1]] = vm.runInNewContext('(' + m[2] + ')');
const ATK = {}, src = fs.readFileSync(ROOT + '/js/player.js', 'utf8');
for (const m of src.matchAll(/^\s+(\w+): (\{ clip: '\w+'.*\}),/gm)) try { ATK[m[1]] = vm.runInNewContext('(' + m[2] + ')'); } catch (e) {}
for (const m of src.matchAll(/^ATTACKS\.(\w+) = (\{.*\});/gm)) try { ATK[m[1]] = vm.runInNewContext('(' + m[2] + ')'); } catch (e) {}
const start = R.copyPose(R.A.STANCE), D = 180 / Math.PI;
const at = (c, t) => { const p = R.basePose(); R.Animator.evalClip(c, t, start, p); const J = R.newJoints(); R.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: R.BUILD.vee, anim: { pose: p } }, J); const d = J.bDir, tip = J.tip; return { bear: Math.round(Math.atan2(-d.x, d.z) * D), pitch: Math.round(Math.asin(d.y) * D), tipBear: Math.round(Math.atan2(-tip.x, tip.z) * D), tipF: +tip.z.toFixed(2) }; };
console.log('attack  clip      half  active        @open: blade bearing/pitch (tip bearing, tip fwd m)   @contact key       (+ = their right)');
for (const [k, a] of Object.entries(ATK)) { const c = R.A[a.clip]; if (!c || a.spin || a.half >= 180) continue; const ct = R.strikeT(c); const o = at(c, a.active[0]), s = ct === null ? null : at(c, ct);
  const flag = Math.abs(o.tipBear) > a.half ? '  ⚠ tip outside the sector when the hit window opens' : '';
  console.log(`${k.padEnd(11)} ${a.clip.padEnd(9)} ±${String(a.half).padEnd(3)} [${a.active.join(', ')}]  ${String(o.bear).padStart(5)}°/${String(o.pitch).padStart(4)}° (${o.tipBear}°, ${o.tipF})   ${s ? `${s.bear}°/${s.pitch}° (${s.tipBear}°, ${s.tipF})` : 'none'}${flag}`); }
