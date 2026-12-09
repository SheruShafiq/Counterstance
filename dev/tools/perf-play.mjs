// Dev-only: a scripted Playground run on the real GPU, measured (2026-12-09, the sound-bake and paused-draw fixes).
//   node dev/tools/perf-play.mjs [--runs 3] [--secs 60] [--route '#playground/1'] [--out scratch/perf/s3/name.json] [--pause]
// Loads the route, waits for play and the loading veil to lift, then walks, sprints, jumps, charges a jump, dashes and stops for `secs`.
// Per run: frames over 34 / 50 / 100 ms in play (its own rAF clock, and Telemetry's windows and hitches with their causes), the CPU
// profile's self time in the sound bake and the hall (js/audio.js bakeOne, js/introsound.js hallSteps) and the longest unbroken stretch
// of main-thread work inside them, and a hash of every baked take (the same sounds, sample for sample, before and after a change).
// --via-title: opens the title first and goes to the route 1.2 s after its menu is up (as a player picking the Playground does).
// --pause: after the run, pauses and counts the scene renders a second (R.render), then resumes.
import { open } from '../headless.mjs';
import fs from 'fs';
import path from 'path';
import { ROOT } from '../headless.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const RUNS = +arg('runs', 3), SECS = +arg('secs', 60), ROUTE = arg('route', '#playground/1'), OUT = arg('out', null), PAUSE = process.argv.includes('--pause'), VIA = process.argv.includes('--via-title');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// the inputs: one cycle ~14 s, repeated until the time is up
async function drive(page, secs) {
  const K = page.keyboard, t0 = Date.now(), left = () => secs * 1000 - (Date.now() - t0);
  while (left() > 0) {
    await K.down('KeyW'); await sleep(1500); await K.press('ShiftLeft'); await sleep(1500); // run, dash
    await K.down('AltLeft'); await sleep(2000); await K.up('AltLeft'); // walk
    await K.up('KeyW'); await sleep(1000); // stop
    await K.press('Space'); await sleep(1200); // jump
    await K.down('Space'); await sleep(1200); await K.up('Space'); await sleep(1600); // charged jump
    await K.down('KeyW'); await K.down('ShiftLeft'); await sleep(3000); await K.up('ShiftLeft'); await K.up('KeyW'); await sleep(1200); // sprint, stop
  }
}

// the profile: self time and the longest unbroken stretch of samples inside the named code
function inProfile(profile, tests) {
  const nodes = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map();
  for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const hit = new Map(); // node id → which test it's under (or null)
  const under = (id) => { if (hit.has(id)) return hit.get(id); let r = null; const n = nodes.get(id), cf = n.callFrame, url = cf.url || '';
    for (const [name, f] of Object.entries(tests)) if (f(url, cf.lineNumber + 1, cf.functionName)) { r = name; break; }
    if (!r && parent.has(id)) r = under(parent.get(id)); hit.set(id, r); return r; };
  const out = {}; for (const k of Object.keys(tests)) out[k] = { selfMs: 0, longestMs: 0 };
  let cur = null, run = 0, leaves = {};
  const leaf = (id) => { const cf = nodes.get(id).callFrame; return `${cf.functionName || '(anon)'} ${(cf.url || '').replace(/^.*\/js\//, 'js/')}:${cf.lineNumber + 1}`; };
  const end = () => { if (cur && run > out[cur].longestMs) { out[cur].longestMs = run; out[cur].longestTop = Object.entries(leaves).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([f, ms]) => f + ' ' + ms.toFixed(1)); } };
  for (let i = 0; i < profile.samples.length; i++) {
    const dt = (profile.timeDeltas[i] || 0) / 1000, r = under(profile.samples[i]);
    if (r) out[r].selfMs += dt;
    if (r && r === cur) run += dt; else { end(); cur = r; run = r ? dt : 0; leaves = {}; }
    if (r) { const f = leaf(profile.samples[i]); leaves[f] = (leaves[f] || 0) + dt; }
  }
  end();
  for (const k in out) { out[k].selfMs = +out[k].selfMs.toFixed(1); out[k].longestMs = +out[k].longestMs.toFixed(1); }
  return out;
}

async function one(i) {
  const H = await open({ path: VIA ? '/' : '/' + ROUTE, seed: 1, w: 1280, h: 720, gpu: true, wait: false });
  const { page } = H;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
  if (VIA) { await page.waitForFunction(() => typeof Menu !== 'undefined' && Menu.ready && typeof Loading !== 'undefined' && !Loading.busy, null, { timeout: 180000 }); await sleep(1200); await page.evaluate((r) => { location.hash = r; }, ROUTE); await sleep(500); }
  await page.waitForFunction(() => typeof Game !== 'undefined' && Game.state === 'play' && typeof Loading !== 'undefined' && !Loading.busy && document.getElementById('loadveil').hidden, null, { timeout: 180000 });
  // the play clock: every frame's interval while in play
  await page.evaluate(() => { const F = (window.__pf = { iv: [], last: null, bakesAtPlay: Sound.bakeStats(), t0: performance.now() });
    const tick = (t) => { if (F.last != null && Game.state === 'play' && !document.hidden) F.iv.push(t - F.last); F.last = t; if (!F.stop) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  await drive(page, SECS);
  let paused = null;
  if (PAUSE) {
    paused = await page.evaluate(async () => { let n = 0; const r = R.render; R.render = function (...a) { n++; return r.apply(this, a); };
      Game.pause(); await new Promise((res) => setTimeout(res, 500)); n = 0; await new Promise((res) => setTimeout(res, 2000)); const inPause = n / 2;
      Game.resume(); n = 0; await new Promise((res) => setTimeout(res, 1000)); const after = n; R.render = r; return { rendersPerSecPaused: inPause, rendersInSecondAfterResume: after }; });
  }
  const { profile } = await cdp.send('Profiler.stop');
  const res = await page.evaluate(async () => {
    const F = window.__pf; F.stop = true; const iv = F.iv, c = (x) => iv.filter((v) => v > x).length;
    // every baked take, hashed (FNV-1a over the float bits of every channel of every part)
    const hash = (bufs) => { let h = 0x811c9dc5; for (const b of bufs) for (let ch = 0; ch < b.numberOfChannels; ch++) { const u = new Uint32Array(b.getChannelData(ch).slice().buffer); for (let k = 0; k < u.length; k++) { h ^= u[k]; h = Math.imul(h, 16777619) >>> 0; } } return h.toString(16); };
    const takes = {}; for (const [key, state] of Sound._bakeList().map((r) => [r[0], r[1]])) { const T = Sound._takes(key); takes[key] = T ? state + ':' + hash(T.flatMap((t) => t.parts.filter((p) => p.buf).map((p) => p.buf))) + ':' + T.map((t) => t.parts.map((p) => p.p + (p.buf ? '' : '~' + p.k.toFixed(6))).join('')).join('/') : state; }
    const tr = Telemetry.report();
    // the bake's own slices of main-thread work (js/audio.js bakeLog, where the code has it), split at the start of play
    const sl = Sound._bakeSlices ? Sound._bakeSlices() : null, slices = sl && { play: sl.filter((x) => x[0] >= F.t0).length, playMaxMs: +Math.max(0, ...sl.filter((x) => x[0] >= F.t0).map((x) => x[1])).toFixed(1), playOver10: sl.filter((x) => x[0] >= F.t0 && x[1] > 10).length, playMs: +sl.filter((x) => x[0] >= F.t0).reduce((a, x) => a + x[1], 0).toFixed(1), loadMaxMs: +Math.max(0, ...sl.filter((x) => x[0] < F.t0).map((x) => x[1])).toFixed(1) };
    return { slices, frames: iv.length, o34: c(34), o50: c(50), o100: c(100), max: +Math.max(...iv).toFixed(1), bakesAtPlay: F.bakesAtPlay, bakesEnd: Sound.bakeStats(),
      telemetry: { windows: tr.windows.map((w) => ({ place: w.place, frames: w.frames, o34: w.o34, o50: w.o50, o100: w.o100, max: w.max })), hitches: tr.hitches },
      stutters: Stutter.log.map((e) => ({ ms: e.ms, tags: e.tags.join(', ') })), takes };
  });
  const src = fs.readFileSync(path.join(ROOT, 'js', 'audio.js'), 'utf8').split(/\r?\n/), at = (re) => src.findIndex((x) => re.test(x)) + 1;
  const b0 = at(/^\s*function bakeOne\(/), b1 = at(/^\s*function playTake\(/); // (bakeOne and its helpers, up to the player of takes)
  const prof = inProfile(profile, {
    bake: (u, l) => /js\/audio\.js/.test(u) && l >= b0 && l < b1,
    hall: (u, l, f) => /js\/introsound\.js/.test(u) && /hallSteps/.test(f),
  });
  await H.close();
  return { run: i, ...res, profile: prof, paused, errs: H.errs.slice(0, 5) };
}

const all = [];
for (let i = 0; i < RUNS; i++) { const r = await one(i); all.push(r); const { takes, stutters, telemetry, ...brief } = r;
  console.log(JSON.stringify({ ...brief, takes: Object.keys(takes).length, hitches: telemetry.hitches.map((h) => `${h.ms}ms ${h.cause}`), playWindows: telemetry.windows.filter((w) => /playground/.test(w.place)).map((w) => `${w.frames}f o34 ${w.o34} o50 ${w.o50} o100 ${w.o100}`) })); }
if (OUT) { fs.mkdirSync(path.dirname(path.resolve(ROOT, OUT)), { recursive: true }); fs.writeFileSync(path.resolve(ROOT, OUT), JSON.stringify(all, null, 1)); console.log('wrote', OUT); }
