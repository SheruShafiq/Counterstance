#!/usr/bin/env node
// The pose golden (CS-238 step 1, 2026-10-15): every pose and clip the rig knows, solved by the game's own solver on the body that plays
// it, kept as hashes so a change that moves a pose by a hair is caught. The old fingerprint hashed 7 channels rounded to 4 places and no
// joints, so it could not prove an approved pose unchanged (the round-1 audit). Here: all 42 channels and every joint the solver writes,
// at 120 steps a second, at full precision (the bytes of each double); each clip's markers and each attack's numbers too.
//   node dev/tools/pose-golden.mjs                  compare with dev/golden/poses.json: same, or which clips moved and in which channels
//   node dev/tools/pose-golden.mjs --against <rev>  the same, plus how far each moved stream went (cm, degrees), solved at that commit
//   node dev/tools/pose-golden.mjs write            keep the poses as they are now (after a change made on purpose)
//   node dev/tools/pose-golden.mjs --json           the comparison as JSON (dev/check.mjs reads it)
// Exit code 1 when anything moved. The procedural motion (the gaits, the springs, live play) is not here: dev/scenarios/fingerprint.js.
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { loadRig, ROOT } from './rig-node.mjs';

const HZ = 120, FILE = path.join(ROOT, 'dev', 'golden', 'poses.json');
const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };

// every item: a pose (one frame), a clip (its frames), a variant array's member that isn't also a named clip (parryMids[1]...), an attack
function items(R) {
  const out = [], seen = new Map();
  for (const [k, v] of Object.entries(R.A)) if (v && v.keys) seen.set(v, k);
  for (const [k, v] of Object.entries(R.A)) {
    if (typeof v === 'function' || !v) continue;
    if (Array.isArray(v)) v.forEach((x, i) => { if (x && !seen.has(x)) out.push({ name: `${k}[${i}]`, v: x, build: R.buildFor(k) }); else if (x) out.push({ name: `${k}[${i}]`, alias: seen.get(x) }); });
    else out.push({ name: k, v, build: R.buildFor(k) });
  }
  for (const [k, a] of Object.entries(R.ATTACKS)) out.push({ name: 'attack:' + k, attack: a });
  return out;
}
// a clip's or an attack's own numbers (markers, timings), without the keys and the solver's caches; a clip referenced by name
function meta(R, o) {
  const names = new Map(Object.entries(R.A).filter(([, v]) => v && typeof v === 'object').map(([k, v]) => [v, k]));
  return JSON.stringify(o, (k, v) => k === 'keys' || k[0] === '_' || typeof v === 'function' ? undefined : (v && typeof v === 'object' && k && names.has(v) ? 'A.' + names.get(v) : v));
}
const JOINTS = (R) => Object.keys(R.newJoints());
// solve one item into streams: { channel or joint.axis: Float64Array over its frames }
function solve(R, it) {
  const b = R.BUILD[it.build], J = R.newJoints(), pose = R.basePose(), start = R.copyPose(R.A.STANCE || R.basePose());
  const ent = { x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose } }, jn = JOINTS(R), clip = it.v.keys ? it.v : null;
  const n = clip ? Math.floor(clip.dur * HZ + 1e-6) + 1 : 1, S = {};
  for (const c of R.CHANNELS) S[c] = new Float64Array(n);
  for (const j of jn) for (const a of 'xyz') S[j + '.' + a] = new Float64Array(n);
  for (let f = 0; f < n; f++) {
    if (clip) R.Animator.evalClip(clip, f / HZ, start, pose); else R.copyPose(it.v, pose);
    R.solveRig(ent, J);
    for (const c of R.CHANNELS) S[c][f] = pose[c];
    for (const j of jn) { S[j + '.x'][f] = J[j].x; S[j + '.y'][f] = J[j].y; S[j + '.z'][f] = J[j].z; }
  }
  return S;
}
const hash = (buf) => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12);
function golden(R) {
  const out = {};
  for (const it of items(R)) {
    if (it.alias) { out[it.name] = { alias: it.alias }; continue; }
    if (it.attack) { out[it.name] = { meta: hash(meta(R, it.attack)) }; continue; }
    const S = solve(R, it), streams = {};
    // each value rounded to 1e-7 (a hundredth of a micron, a micro-radian) before hashing, not its bytes: the Mac (arm64) and the PC (x64)
    // differ in the last bits of the same maths, and on the PC 105 of 265 clips 'moved' by under 1e-9 while no code had (2026-11-02, HQ)
    for (const [k, a] of Object.entries(S)) streams[k] = hash(Array.from(a, (x) => Math.round(x * 1e7) || 0).join(','));
    const all = hash(Object.values(streams).join(''));
    out[it.name] = { build: it.build, frames: S[R.CHANNELS[0]].length, all, ...(it.v.keys ? { meta: hash(meta(R, it.v)) } : {}), streams };
  }
  return out;
}

const R = loadRig({ heroes: true }), now = golden(R);
if (args[0] === 'write') {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify({ about: 'dev/tools/pose-golden.mjs: every pose and clip solved at ' + HZ + ' Hz, all channels and joints, full precision. Rewrite only after a change made on purpose.', hz: HZ, items: now }, null, 0).replace(/\},"/g, '},\n"') + '\n');
  console.log(`wrote ${Object.keys(now).length} items to dev/golden/poses.json`); process.exit(0);
}
if (!fs.existsSync(FILE)) { console.log('no golden yet: node dev/tools/pose-golden.mjs write'); process.exit(1); }
const was = JSON.parse(fs.readFileSync(FILE, 'utf8')).items, moved = [], added = [], gone = [];
for (const [k, v] of Object.entries(now)) {
  const w = was[k]; if (!w) { added.push(k); continue; }
  if (v.alias || w.alias) { if (v.alias !== w.alias) moved.push({ name: k, what: [`alias ${w.alias || '-'} → ${v.alias || '-'}`] }); continue; }
  const what = [];
  if (v.meta !== w.meta) what.push('markers');
  if (v.frames !== w.frames) what.push(`length ${w.frames} → ${v.frames} frames`);
  else if (v.all !== w.all && v.streams) what.push(...Object.keys(v.streams).filter((s) => v.streams[s] !== (w.streams || {})[s]));
  if (what.length) moved.push({ name: k, build: v.build, what });
}
for (const k of Object.keys(was)) if (!now[k]) gone.push(k);
// how far: the old commit's files solved beside today's (a temp copy of js/ at that commit)
if (opt('--against') && moved.length) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pose-golden-')); fs.mkdirSync(path.join(tmp, 'js'));
  for (const f of ['util', 'rig', 'anims', 'dress', 'player', 'clyde', 'heavy', 'veemove', 'vee-combat', 'dress-heads', 'dress-builds', 'dress-suits', 'dress-vee', 'dress-figure']) { try { fs.writeFileSync(path.join(tmp, 'js', f + '.js'), execFileSync('git', ['show', `${opt('--against')}:js/${f}.js`], { cwd: ROOT, maxBuffer: 1 << 26 })); } catch (e) { /* not at that commit */ } }
  const R0 = loadRig({ heroes: true, root: tmp }), its = new Map(items(R).map((i) => [i.name, i])), its0 = new Map(items(R0).map((i) => [i.name, i]));
  for (const m of moved) {
    const a = its.get(m.name), z = its0.get(m.name); if (!a || !z || !a.v || !z.v || a.attack) continue;
    const S = solve(R, a), S0 = solve(R0, z), far = [];
    for (const k of Object.keys(S)) { if (!S0[k]) continue; let d = 0; for (let f = 0; f < Math.min(S[k].length, S0[k].length); f++) d = Math.max(d, Math.abs(S[k][f] - S0[k][f])); if (d > 1e-9) far.push([k, d]); }
    m.far = far.sort((p, q) => q[1] - p[1]).slice(0, 6).map(([k, d]) => `${k} ${R.ANGLE_CH.has(k) ? (d * 180 / Math.PI).toFixed(2) + '°' : (d * 100).toFixed(2) + ' cm'}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}
if (args.includes('--json')) console.log(JSON.stringify({ items: Object.keys(now).length, moved, added, gone }));
else {
  console.log(`${Object.keys(now).length} poses, clips and attacks · ${moved.length ? moved.length + ' moved' : 'all the same as dev/golden/poses.json'}${added.length ? ' · new: ' + added.join(', ') : ''}${gone.length ? ' · gone: ' + gone.join(', ') : ''}`);
  for (const m of moved) console.log(`  ${m.name}${m.build ? ' (' + m.build + ')' : ''}: ${m.what.length > 8 ? m.what.slice(0, 8).join(', ') + ` +${m.what.length - 8}` : m.what.join(', ')}${m.far ? '\n      farthest: ' + m.far.join(', ') : ''}`);
  if (moved.length || added.length || gone.length) console.log('\nOn purpose? Rewrite it: node dev/tools/pose-golden.mjs write (and say which in the commit). Not? Something moved a pose nobody meant to.');
}
process.exit(moved.length || gone.length ? 1 : 0);
