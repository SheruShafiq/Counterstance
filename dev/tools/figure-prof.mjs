// Dev-only: what the hero's figure costs a frame in the Playground (2026-12-09, the figure's CPU pass). Real GPU.
//   node dev/tools/figure-prof.mjs [--runs 3] [--secs 30] [--throttle 4] [--prof] [--out scratch/perf/s5/name.json] [--mine js/a.js,...]
// Loads #playground/1 with the other sessions' dirty js served from HEAD (MINE from the working tree: js/dress*.js and js/manpu.js by
// default; env BASE=<commit> serves MINE from that commit), waits for play, then a scripted run: stand, walk, run, sprint, jumps, dashes.
// Per run: the main thread's time in Game.frame per frame ("render CPU") and the frame interval, by phase (stand, sprint, all); the
// figure's update inclusive per frame (HeroFigure.prototype.update, manpu's wrapper included); Jobs.join's wait per frame (mean, p99,
// worst); the longest frame in the first 10 s of play. --prof adds a CDP CPU profile (100 µs): self time per frame of each function in
// the figure's files, and the top of the whole frame.
import { open, ROOT } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const RUNS = +opt('runs', 1), SECS = +opt('secs', 30), THR = +opt('throttle', 1), PROF = argv.includes('--prof'), OUT = opt('out', null);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MINE = opt('mine') ? opt('mine').split(',') : fs.readdirSync(path.join(ROOT, 'js')).filter((f) => /^(dress.*|manpu)\.js$/.test(f)).map((f) => 'js/' + f);
const FIG = /\/js\/(dress[^/]*|manpu)\.js/;

async function drive(page, secs) {
  const K = page.keyboard, lab = (l) => page.evaluate((l) => { window.__lab = l; }, l), t0 = Date.now(), left = () => secs * 1000 - (Date.now() - t0);
  while (left() > 0) {
    await lab('stand'); await sleep(3000);
    await lab('walk'); await K.down('AltLeft'); await K.down('KeyW'); await sleep(2500); await K.up('AltLeft');
    await lab('run'); await sleep(2000);
    await lab('sprint'); await K.down('ShiftLeft'); await sleep(3500); await K.up('ShiftLeft'); await K.up('KeyW');
    await lab('other'); await sleep(1000);
    await K.press('Space'); await sleep(1300); // jump
    await K.down('KeyW'); await sleep(600); await K.press('ShiftLeft'); await sleep(900); await K.up('KeyW'); // dash
    await K.down('Space'); await sleep(1000); await K.up('Space'); await sleep(1500); // charged jump
  }
  await lab('end');
}

function profTable(profile, frames) {
  const nodes = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map();
  for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const self = new Map(); let tot = 0, idle = 0;
  profile.samples.forEach((id, i) => { const d = (profile.timeDeltas[i] || 0) / 1000; tot += d; self.set(id, (self.get(id) || 0) + d); });
  // inclusive under the figure's update (any frame whose call stack holds update in dress-figure.js or manpu.js's wrapper)
  const upd = (cf) => (/dress-figure\.js/.test(cf.url) && cf.functionName === 'update') || (/manpu\.js/.test(cf.url) && /update/.test(cf.functionName));
  const memo = new Map(), under = (id) => { if (memo.has(id)) return memo.get(id); const n = nodes.get(id); let r = upd(n.callFrame); if (!r && parent.has(id)) r = under(parent.get(id)); memo.set(id, r); return r; };
  const by = new Map(), fig = new Map(); let inFig = 0;
  for (const [id, ms] of self) { const cf = nodes.get(id).callFrame, k = `${cf.functionName || '(anon)'} ${cf.url.replace(/^.*\/\/[^/]+\//, '').replace(/\?.*$/, '')}:${cf.lineNumber + 1}`;
    if (cf.functionName === '(idle)') idle += ms;
    by.set(k, (by.get(k) || 0) + ms); if (under(id)) { inFig += ms; fig.set(k, (fig.get(k) || 0) + ms); } }
  // the figure's files line by line (each node's self time spread over its positionTicks)
  const lines = new Map(); for (const [id, ms] of self) { const n = nodes.get(id), cf = n.callFrame; if (!FIG.test(cf.url) || !n.positionTicks) continue;
    const t = n.positionTicks.reduce((x, p) => x + p.ticks, 0) || 1; for (const p of n.positionTicks) { const k = cf.url.replace(/^.*\/js\//, '').replace(/\?.*$/, '') + ':' + p.line; lines.set(k, (lines.get(k) || 0) + ms * p.ticks / t); } }
  // --callers fn,fn: each named function's self time by its caller (function and line)
  const callers = {}; for (const fn of (opt('callers', '') || '').split(',').filter(Boolean)) { const m = new Map(); for (const [id, ms] of self) { const n = nodes.get(id); if (n.callFrame.functionName !== fn || !parent.has(id)) continue; const q = nodes.get(parent.get(id)).callFrame, k = `${q.functionName} ${q.url.replace(/^.*\/js\//, '')}:${q.lineNumber + 1}`; m.set(k, (m.get(k) || 0) + ms); } callers[fn] = [...m].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, ms]) => [k, +(ms / frames).toFixed(3)]); }
  const busy = tot - idle, rank = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, ms]) => [k, +(ms / frames).toFixed(3), +(ms / busy * 100).toFixed(2)]);
  return { totalMs: +tot.toFixed(0), busyMs: +busy.toFixed(0), frames, figIncl: { msPerFrame: +(inFig / frames).toFixed(3), pctBusy: +(inFig / busy * 100).toFixed(2) }, figSelf: rank(fig, 40), top: rank(by, 30), lines: rank(lines, 60), callers };
}

async function one(i) {
  const H = await open({ path: '/#playground/1', seed: 1, w: 1280, h: 720, gpu: true, wait: false });
  const { page } = H; page.on('pageerror', (e) => H.errs.push(e.message));
  const dirty = execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd: ROOT }).toString().split('\n').filter((f) => /^js\/.*\.js$/.test(f));
  const body = new Map(); for (const f of dirty) if (!MINE.includes(f)) body.set(f, execFileSync('git', ['show', 'HEAD:' + f], { cwd: ROOT, maxBuffer: 3e7 }));
  if (process.env.BASE) for (const f of MINE) body.set(f, execFileSync('git', ['show', `${process.env.BASE}:${f}`], { cwd: ROOT, maxBuffer: 3e7 }));
  await page.route((u) => body.has(new URL(u).pathname.slice(1)), (r) => r.fulfill({ body: body.get(new URL(r.request().url()).pathname.slice(1)), contentType: 'text/javascript' }));
  await page.reload();
  await page.waitForFunction(() => typeof Game !== 'undefined' && Game.state === 'play' && typeof Loading !== 'undefined' && !Loading.busy && document.getElementById('loadveil').hidden, null, { timeout: 180000 });
  const cdp = await page.context().newCDPSession(page);
  // the clocks: Game.frame's own time, the frame interval, the figure's update and Jobs.join's wait, each per frame and labelled
  await page.evaluate(() => { const F = (window.__fp = { rows: [], t0: performance.now(), first: [], last: null, fig: 0, join: 0, joins: 0 });
    const gf = Game.frame; Game.frame = function (t) { const a = performance.now(); F.fig = 0; F.join = 0; F.joins = 0; const r = gf.call(this, t); const b = performance.now();
      if (F.last != null && Game.state === 'play') { const iv = t - F.last; if (b - F.t0 < 10000) F.first.push(iv); F.rows.push([window.__lab || 'pre', b - a, iv, F.fig, F.join, F.joins]); } F.last = t; return r; };
    const up = HeroFigure.prototype.update; HeroFigure.prototype.update = function () { const a = performance.now(); const r = up.apply(this, arguments); F.fig += performance.now() - a; return r; };
    const jn = Jobs.join; Jobs.join = function (h) { const a = performance.now(); const r = jn.call(this, h); if (h >= 0) { F.join += performance.now() - a; F.joins++; } return r; }; });
  if (THR > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: THR });
  await sleep(10500); // (the first 10 s of play: the longest frame, prebuildSuits's)
  const first = await page.evaluate(() => { const a = window.__fp.first; return { n: a.length, max: +Math.max(...a).toFixed(1), o34: a.filter((x) => x > 34).length }; });
  await page.evaluate(() => { window.__fp.rows.length = 0; });
  if (PROF) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 100 }); await cdp.send('Profiler.start'); }
  await drive(page, SECS);
  const prof = PROF ? (await cdp.send('Profiler.stop')).profile : null;
  const rows = await page.evaluate(() => window.__fp.rows.filter((r) => r[0] !== 'pre' && r[0] !== 'end'));
  const st = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = a.reduce((x, y) => x + y, 0) / a.length; return { n: a.length, mean: +m.toFixed(3), p50: +s[Math.floor(s.length / 2)].toFixed(3), p99: +s[Math.floor(s.length * 0.99)].toFixed(3), max: +s[s.length - 1].toFixed(3) }; };
  const ph = {}; for (const l of ['stand', 'sprint', 'all']) { const R = rows.filter((r) => l === 'all' || r[0] === l); ph[l] = { cpu: st(R.map((r) => r[1])), iv: st(R.map((r) => r[2])), fig: st(R.map((r) => r[3])), join: st(R.map((r) => r[4])), joinsPerFrame: R.length ? +(R.reduce((x, r) => x + r[5], 0) / R.length).toFixed(2) : 0 }; }
  const out = { run: i, throttle: THR, first, phases: ph, prof: prof ? profTable(prof, rows.length) : null, errs: H.errs.slice(0, 5) };
  await H.close(); return out;
}

const all = [];
for (let i = 0; i < RUNS; i++) { const r = await one(i); all.push(r);
  const f = (s) => s ? `${s.mean}/${s.p99}/${s.max}` : '-';
  console.log(`run ${i} x${THR} first10s max ${r.first.max} ms (>34: ${r.first.o34})`);
  for (const [l, p] of Object.entries(r.phases)) console.log(`  ${l.padEnd(7)} cpu ${f(p.cpu)}  iv ${f(p.iv)}  fig ${f(p.fig)}  join ${f(p.join)} (${p.joinsPerFrame}/f)  [mean/p99/max ms]`);
  if (r.prof) { console.log('  figure inclusive', r.prof.figIncl, 'frames', r.prof.frames); for (const [k, ms, pc] of r.prof.figSelf.slice(0, 25)) console.log('   ', ms.toFixed(3).padStart(7), 'ms/f', pc.toFixed(2).padStart(6), '%', k);
    console.log('  lines'); for (const [k, ms, pc] of r.prof.lines.slice(0, 40)) console.log('   ', ms.toFixed(3).padStart(7), 'ms/f', pc.toFixed(2).padStart(6), '%', k);
    for (const [fn, L] of Object.entries(r.prof.callers)) console.log('  callers of', fn, JSON.stringify(L));
    console.log('  top overall'); for (const [k, ms, pc] of r.prof.top.slice(0, 15)) console.log('   ', ms.toFixed(3).padStart(7), 'ms/f', pc.toFixed(2).padStart(6), '%', k); }
  if (r.errs.length) console.log('  errs', r.errs); }
if (OUT) { fs.mkdirSync(path.dirname(path.resolve(ROOT, OUT)), { recursive: true }); fs.writeFileSync(path.resolve(ROOT, OUT), JSON.stringify(all, null, 1)); console.log('wrote', OUT); }
process.exit(0);
