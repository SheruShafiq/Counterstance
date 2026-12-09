// The game's own rig in Node (dev only): util.js, rig.js and anims.js evaluated in a context with three, exactly as the
// browser runs them (classic scripts sharing one global scope). Tools use it to solve poses with the real solver, so a
// number measured here is the number the game produces. Nothing that draws is touched (Figure, Ribbon... need the page).
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import * as THREE from 'three';

export const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..', '..');
// heroes: also the heroes' real builds (dress.js: BUILD.vee, BUILD.clyde), the attacks (player.js, clyde.js) and Clyde's poses and
// clips (clyde.js). Until 2026-10-05 the tools measured BUILD.player, a body nobody plays (Vee's arms clamp on 42% more frames),
// and never saw Clyde's 19 poses. R.CLYDE lists Clyde's clip names; R.buildFor(name) is the body a clip is played on.
// root: another copy of the game's files (dev/tools/pose-golden.mjs --against <rev> solves an older commit's clips beside today's)
export function loadRig({ heroes = false, root = ROOT } = {}) {
  const ctx = { THREE, console, Math, Date, Set, Map, Float32Array, performance: { now: () => 0 } };
  ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext('const V3 = THREE.Vector3;', ctx);
  for (const f of ['util', 'rig', 'anims']) vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
  const R = vm.runInContext('({ THREE, V3, CHANNELS, ANGLE_CH, BUILD, solveRig, newJoints, basePose, copyPose, P, PD, clip, K, A, Animator, d2r, ik3, RigDebug, strikeT, peakT: typeof peakT === "function" ? peakT : null, RIG: typeof RIG === "object" ? RIG : null })', ctx);
  R.CLYDE = []; R.ATTACKS = {}; R.buildFor = () => 'player';
  if (!heroes) return R;
  const read = (f) => fs.readFileSync(path.join(root, 'js', f), 'utf8');
  // the builds: dress.js needs the page, so only its BUILD lines are taken (one object per line)
  // (dress.js and its parts since the split, 2026-12-09, read as one text in load order; an older tree has dress.js alone)
  const dr = ['dress', 'dress-heads', 'dress-builds', 'dress-suits', 'dress-vee', 'dress-figure'].filter((f) => fs.existsSync(path.join(root, 'js', f + '.js'))).map((f) => read(f + '.js')).join('\n');
  for (const m of dr.matchAll(/^BUILD\.(\w+) = (\{.*\});$/gm)) vm.runInContext(`BUILD.${m[1]} = ${m[2]};`, ctx);
  // ...and the edits made to them later in the load, or the tools measure bodies nobody plays (2026-10-15: Vee's legs read ~7% short and
  // Clyde's torso 24% long, round-2 audit I5): one-line Object.assign(BUILD.x, {...}) edits, and Clyde's suit body (CLYDE_BODIES.S with its
  // narrowing, merged the way applyClydeBody does). A heading that moves makes this throw rather than measure the wrong body.
  for (const m of dr.matchAll(/^Object\.assign\(BUILD\.\w+, \{.*\}\);$/gm)) vm.runInContext(m[0], ctx);
  const ca = dr.indexOf('const CLYDE_BASE_R ='), cb = dr.indexOf('function applyClydeBody()');
  if (ca < 0 || cb < ca) throw new Error('rig-node: CLYDE_BASE_R / applyClydeBody moved in dress.js; update dev/tools/rig-node.mjs');
  const ss = dr.match(/^const sstep = .*;$/m); if (!ss) throw new Error('rig-node: sstep moved in dress.js'); vm.runInContext(ss[0], ctx);
  vm.runInContext(dr.slice(ca, cb) + '\nObject.assign(BUILD.clyde, CLYDE_BODIES.S.build, { r: { ...CLYDE_BASE_R, ...CLYDE_BODIES.S.build.r } });', ctx, { filename: 'dress.js (the suit bodies)' });
  // the attacks: player.js's literal, then every `ATTACKS.x = ...` line (player.js and clyde.js)
  const pl = read('player.js'), cl = read('clyde.js');
  vm.runInContext(pl.match(/^const ATTACKS = \{[\s\S]*?^\};/m)[0], ctx);
  // Clyde's poses and clips: the block between these two headings of clyde.js (it only uses the rig's own helpers)
  const a = cl.indexOf('// ── the poses (overlays'), b = cl.indexOf('// ── who he is');
  if (a < 0 || b < a) throw new Error('rig-node: the headings around Clyde\'s poses in clyde.js moved; update dev/tools/rig-node.mjs');
  const before = new Set(Object.keys(vm.runInContext('A', ctx)));
  vm.runInContext(cl.slice(a, b), ctx, { filename: 'clyde.js (poses)' });
  R.CLYDE = Object.keys(vm.runInContext('A', ctx)).filter((k) => !before.has(k));
  // Clyde, the heavy (a first playable, CS-222, GDD 3.7d, 2026-10-07): the block between its own two headings of heavy.js, its clips Clyde's
  const fi = fs.existsSync(path.join(root, 'js', 'heavy.js')) ? read('heavy.js') : '', fa = fi.indexOf('// ── the poses (placeholders'), fb = fi.indexOf('// ── the kit (heroes.js)');
  if (fa >= 0 && fb > fa) { const b2 = new Set(Object.keys(vm.runInContext('A', ctx))); vm.runInContext(fi.slice(fa, fb).replace(/^ATTACKS\..*$/gm, ''), ctx, { filename: 'heavy.js (poses)' }); R.CLYDE.push(...Object.keys(vm.runInContext('A', ctx)).filter((k) => !b2.has(k))); }
  // Clyde's PULL (pull.js, 2026-11-25): its clips, between its two headings
  const pf = fs.existsSync(path.join(root, 'js', 'pull.js')) ? read('pull.js') : '', pa = pf.indexOf('// ── the clips'), pb = pf.indexOf('// ── end of the clips');
  if (pa >= 0 && pb > pa) { const b3 = new Set(Object.keys(vm.runInContext('A', ctx))); vm.runInContext(pf.slice(pa, pb), ctx, { filename: 'pull.js (clips)' }); R.CLYDE.push(...Object.keys(vm.runInContext('A', ctx)).filter((k) => !b3.has(k))); }
  // Vee's motion pass (CS-207, 2026-10-09): the six-cut string's clips and attacks, the block between these two marks of vee-combat.js (veemove.js before the split, 2026-12-09)
  const vf = fs.existsSync(path.join(root, 'js', 'vee-combat.js')) ? read('vee-combat.js') : fs.existsSync(path.join(root, 'js', 'veemove.js')) ? read('veemove.js') : '', va = vf.indexOf('// ── the six-cut string'), vb = vf.indexOf('// ── the end of the string');
  if (va >= 0 && vb > va) vm.runInContext(vf.slice(va, vb), ctx, { filename: 'vee-combat.js (the string)' });
  for (const m of (pl + '\n' + cl + '\n' + fi).matchAll(/^ATTACKS\.[\w.]+ = .*;$/gm)) { try { vm.runInContext(m[0], ctx); } catch (e) { /* a line that needs the page */ } }
  R.ATTACKS = vm.runInContext('ATTACKS', ctx);
  R.buildFor = (name) => R.CLYDE.includes(name) ? 'clyde' : 'vee';
  return R;
}
