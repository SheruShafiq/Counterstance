// Real play as the director plays it: /#playground/2, no flags, the game's own loop, real key events; screenshots + a read-only FX census.
// node dev/tools/vee-perf.mjs <tag> [--out dir] [--mine js/a.js,...]   (other dirty js from HEAD; MINE from the working tree; env BASE=<commit>
// serves MINE from that commit, URLQ=?gl=1 for WebGL 2). Frame times per phase to <out>/ft.json (default scratch/vee-perf/<tag>). (From scratch/vee_moves/fx/f2/perf2.mjs.)
import { open, ROOT } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i < 0 ? d : argv[i + 1]; }, pos = argv.filter((a, i) => !a.startsWith('--') && !(i && argv[i - 1].startsWith('--')));
const tag = pos[0] || 'now', OUT = path.resolve(ROOT, opt('--out', path.join('scratch', 'vee-perf', tag))); fs.mkdirSync(OUT, { recursive: true });
const BOOTFILES = JSON.parse(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/const files = (\[[^\]]*\])/)[1].replace(/'/g, '"')).map((f) => 'js/' + f + '.js');
const MINE = opt('--mine') ? opt('--mine').split(',') : [...new Set(['js/veemove.js', 'js/movement.js', 'js/webgpu/speedfx.js', 'js/fx.js', 'js/webgpu/fx.js', 'js/moves.js', 'js/impact.js', 'js/dress.js', 'js/webgpu/screen.js', 'js/player.js', ...BOOTFILES.filter((f) => /^js\/(vee|dress|fx-cues)/.test(f))])];
const run = await open({ path: (process.env.URLQ || '') + '/#playground/2', w: 1280, h: 720, gpu: true, wait: false });
const { page, errs } = run; page.on('pageerror', (e) => errs.push(e.message));
const dirty = execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd: ROOT }).toString().split('\n').filter((f) => /^js\/.*\.js$/.test(f));
const body = new Map(); for (const f of dirty) if (!MINE.includes(f) || process.env.BASE) body.set(f, execFileSync('git', ['show', `${process.env.BASE && MINE.includes(f) ? process.env.BASE : 'HEAD'}:${f}`], { cwd: ROOT, maxBuffer: 3e7 }));
if (process.env.BASE) for (const f of MINE) body.set(f, execFileSync('git', ['show', `${process.env.BASE}:${f}`], { cwd: ROOT, maxBuffer: 3e7 }));
await page.route((u) => body.has(new URL(u).pathname.slice(1)), (r) => r.fulfill({ body: body.get(new URL(r.request().url()).pathname.slice(1)), contentType: 'text/javascript' }));
await page.reload();
await page.waitForFunction(() => window.WGPU?.ready && typeof Game !== 'undefined' && Game.state === 'play', null, { timeout: 120000 });
await page.waitForTimeout(1500);
console.log('hero', await page.evaluate(() => Player.hero), 'motionFx', await page.evaluate(() => Settings.get('motionFx')));
await page.screenshot({ type: 'jpeg' }); await page.screenshot({ type: 'jpeg' });
const log = []; let label = 'idle';
await page.evaluate(() => { window.__ft = []; let t0 = performance.now(); const f = (t) => { window.__ft.push([t - t0, window.__lab || '', Math.hypot(Player.vx, Player.vz)]); t0 = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
const K = page.keyboard, wait = (ms) => page.waitForTimeout(ms);
const tap = async (k, ms = 60) => { await K.down(k); await wait(ms); await K.up(k); };
const seq = async (l, fn) => { label = l; await page.evaluate((l) => { window.__lab = l; }, l); await fn(); };
const KB = await page.evaluate(() => Input.binds.kb); console.log('keys', KB.fwd, KB.back, KB.dash);
await seq('idle', () => wait(600));
for (let r = 0; r < 3; r++) {
  await seq('sprint', async () => { await K.down(KB.fwd); await wait(150); await tap(KB.dash); await wait(1800); });
  await seq('stop', async () => { await K.up(KB.fwd); await wait(1200); });
  await seq('sprint', async () => { await K.down(KB.fwd); await wait(150); await tap(KB.dash); await wait(1800); });
  await seq('turn', async () => { await K.up(KB.fwd); await K.down(KB.back); await wait(500); await K.up(KB.back); await wait(900); });
}
const ft = await page.evaluate(() => window.__ft); fs.writeFileSync(path.join(OUT, 'ft.json'), JSON.stringify(ft));
const by = {}; for (const [d, l, sp] of ft.slice(5)) { const k = l === 'ultra' && sp > 12 ? 'ultra>12' : l; (by[k] || (by[k] = [])).push(d); }
for (const k in by) { const a = by[k].sort((x, y) => x - y); console.log(k.padEnd(14), 'n', a.length, 'mean', (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2), 'p95', a[Math.floor(a.length * 0.95)].toFixed(2)); }
console.log('errs', errs.length, errs.slice(0, 3));
await run.close?.(); process.exit(0);
