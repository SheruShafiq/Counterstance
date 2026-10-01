// Dev-only: the one-command check (CS-052, the research's "tests before deploy"). Not shipped.
//   npm install            (once: three r170 for the tools, so no CDN is needed; node_modules is git-ignored)
//   node dev/check.mjs     syntax, the build, then the game booted headless in Chromium and every check in dev/checks.js
// Options:  --only a,b   run only these checks · --perf   add the performance check (draws frames: a few minutes headless)
//           --shots   save frames to dev/shots/check_*.png · --bench   add the defence benchmark (slow) · --seed N   the seed
//           for Math.random (default 1) · --headed   show the browser · --save-baseline   keep this run's numbers (below)
// Writes dev/shots/check.json (every result, the performance numbers) and exits 1 if anything failed.
// Why it exists (2026-10-01): every check used to need a browser tab and a hand pasting into its console, and a cloud
// session can't reach jsDelivr at all, so the game never booted there. This serves three from node_modules instead,
// runs the same harness (dev/harness.js, dev/drive.js), and gives the same answer on every machine.
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'dev', 'shots');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : (process.argv[i + 1] ?? true); };
const flag = (k) => process.argv.includes(k);
const ONLY = arg('--only', null), SEED = +arg('--seed', 1);
const t0 = Date.now(), results = [];
const say = (ok, name, detail = '', ms = 0) => { results.push({ name, ok, detail, ms }); console.log(`${ok === true ? 'PASS' : ok === 'warn' ? 'WARN' : 'FAIL'}  ${name.padEnd(26)} ${detail}${ms ? `  (${(ms / 1000).toFixed(1)} s)` : ''}`); };

// 1. syntax: every game script (classic scripts, so node --check reads them as they run)
const jsFiles = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js'));
const bad = [];
for (const f of jsFiles) { try { execFileSync(process.execPath, ['--check', path.join(ROOT, 'js', f)], { stdio: 'pipe' }); } catch (e) { bad.push(f + ': ' + String(e.stderr).split('\n').slice(0, 4).join(' ')); } }
say(!bad.length, 'syntax', bad.length ? bad.join(' | ') : `${jsFiles.length} files`);

// 2. the boot list: every js/ file is loaded by index.html (a new file left out of the list never runs)
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const listed = JSON.parse(html.match(/const files = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const missing = jsFiles.map((f) => f.slice(0, -3)).filter((f) => !listed.includes(f)), gone = listed.filter((f) => !jsFiles.includes(f + '.js'));
say(!missing.length && !gone.length, 'boot list', missing.length || gone.length ? `not loaded: ${missing.join(', ') || '-'} · listed but missing: ${gone.join(', ') || '-'}` : `${listed.length} scripts in order`);

// 3. the single-file build still builds (into a temp copy: the check never touches dist/)
try {
  const out = execFileSync(process.execPath, [path.join(ROOT, 'tools', 'build.mjs')], { stdio: 'pipe', env: { ...process.env, CS_BUILD_OUT: path.join(SHOTS, 'check_build.html') } }).toString().trim();
  say(true, 'build', out);
} catch (e) { say(false, 'build', String(e.stderr || e.message).split('\n')[0]); }

// 4. the game, headless
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch (e) { try { pw = createRequire((process.env.PLAYWRIGHT_DIR || execFileSync('npm', ['root', '-g']).toString().trim()) + '/')('playwright'); } catch (e2) { pw = null; } }
const THREE_DIR = path.join(ROOT, 'node_modules', 'three');
if (!pw) say(false, 'playwright', 'not found: npm i -g playwright, or set PLAYWRIGHT_DIR to the node_modules holding it');
else {
  fs.mkdirSync(SHOTS, { recursive: true });
  const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
  const server = http.createServer((req, res) => { // the dev server's two jobs (dev/serve.py): files, never cached, and POST /shot
    const url = new URL(req.url, 'http://x');
    if (req.method === 'POST') { const ch = []; req.on('data', (c) => ch.push(c)); req.on('end', () => { const body = Buffer.concat(ch).toString(), name = path.basename(url.searchParams.get('name') || 'shot'); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(body.split(',')[1] || body, 'base64')); res.end('ok'); }); return; }
    let p = path.join(ROOT, decodeURIComponent(url.pathname)); if (p.endsWith('/')) p += 'index.html';
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; res.end(); return; }
    res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await pw.chromium.launch({ headless: !flag('--headed'), args: ['--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) }, deviceScaleFactor: 1 });
  const pageErrs = [];
  page.on('pageerror', (e) => pageErrs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') pageErrs.push(m.text().slice(0, 300)); });
  // three from node_modules when it's installed (cloud sessions can't reach jsDelivr); fonts and the matchmaker stubbed
  if (fs.existsSync(THREE_DIR)) await page.route(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//, (route) => {
    const rel = route.request().url().replace(/^.*?three@[^/]+\//, ''), f = path.join(THREE_DIR, rel);
    return fs.existsSync(f) ? route.fulfill({ path: f, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }) : route.continue();
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ body: '', contentType: 'text/css' }));
  await page.route(/peerjs/, (route) => route.abort());
  await page.addInitScript((seed) => { // a clean profile, and a seeded Math.random: the same run every time
    try { localStorage.clear(); } catch (e) { /* fine */ }
    let s = seed * 7919; Math.random = () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.__checkSeed = seed;
  }, SEED);
  const tb = Date.now();
  try {
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.waitForFunction(() => typeof Game !== 'undefined' && typeof Touch !== 'undefined' && typeof R !== 'undefined' && R.renderer, null, { timeout: 60000 });
    await page.evaluate(async () => { await import('/dev/drive.js'); await import('/dev/checks.js?v=' + Date.now()); });
    say(!pageErrs.length, 'boot', pageErrs.length ? pageErrs.slice(0, 3).join(' | ') : `WebGL ${await page.evaluate(() => R.renderer.capabilities.isWebGL2 ? '2' : '1')}, three r${await page.evaluate(() => THREE.REVISION)}`, Date.now() - tb);
    const names = await page.evaluate(() => window.__checks.map((c) => c.name));
    const want = ONLY ? ONLY.split(',') : names.filter((n) => (n !== 'bench' || flag('--bench')) && (n !== 'shot' || flag('--shots')) && (n !== 'perf' || flag('--perf')));
    for (const n of want) {
      if (!names.includes(n)) { say(false, n, 'no such check'); continue; }
      pageErrs.length = 0; const ts = Date.now();
      try {
        const r = await page.evaluate(async ([n, shots]) => window.__runCheck(n, shots), [n, flag('--shots')]);
        say(r.ok, n, r.detail + (pageErrs.length && r.ok === true ? ` · console: ${pageErrs[0]}` : ''), Date.now() - ts);
        if (r.data) results[results.length - 1].data = r.data;
      } catch (e) { say(false, n, String(e.message).split('\n')[0], Date.now() - ts); }
    }
  } catch (e) { say(false, 'boot', String(e.message).split('\n')[0] + (pageErrs.length ? ' · ' + pageErrs[0] : ''), Date.now() - tb); }
  await browser.close(); server.close();
}
// Approval baselines (the motion manual's idea, for AGENTS rule 12: never dull what the user approved). --save-baseline keeps
// every check's numbers in dev/baseline.json (commit it when the user approves a build); a full run then lists any number
// that moved more than 15%. A drift is a question, not a failure: tuning moves numbers on purpose. Subset runs (--only)
// start from different leftovers, so they aren't compared.
const BASE = path.join(ROOT, 'dev', 'baseline.json');
const nums = (r) => { const o = {}; if (r.data && typeof r.data === 'object' && !Array.isArray(r.data)) for (const [k, v] of Object.entries(r.data)) if (typeof v === 'number') o[k] = v; return o; };
if (flag('--save-baseline')) {
  const b = { at: new Date().toISOString(), seed: SEED, commit: (() => { try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).toString().trim(); } catch (e) { return '?'; } })(), checks: {} };
  for (const r of results) { const n = nums(r); if (Object.keys(n).length) b.checks[r.name] = n; }
  fs.writeFileSync(BASE, JSON.stringify(b, null, 1)); console.log(`baseline saved: dev/baseline.json (${Object.keys(b.checks).length} checks)`);
} else if (!ONLY && fs.existsSync(BASE)) {
  const b = JSON.parse(fs.readFileSync(BASE, 'utf8')), drift = [];
  for (const r of results) { const was = b.checks[r.name]; if (!was) continue; const now = nums(r);
    for (const [k, v] of Object.entries(was)) { const n = now[k]; if (n === undefined) { drift.push(`${r.name}.${k} gone`); continue; } const d = Math.abs(n - v) / Math.max(1, Math.abs(v)); if (d > 0.15) drift.push(`${r.name}.${k} ${v}→${n}`); } }
  say(drift.length ? 'warn' : true, 'baseline', drift.length ? `moved since ${b.commit}: ${drift.join(', ')}` : `matches ${b.commit}`);
}
const failed = results.filter((r) => r.ok === false), warned = results.filter((r) => r.ok === 'warn');
fs.mkdirSync(SHOTS, { recursive: true });
fs.writeFileSync(path.join(SHOTS, 'check.json'), JSON.stringify({ at: new Date().toISOString(), seed: SEED, results }, null, 1));
console.log(`\n${results.length - failed.length - warned.length} passed · ${warned.length} warnings · ${failed.length} failed · ${((Date.now() - t0) / 1000).toFixed(1)} s · dev/shots/check.json`);
process.exit(failed.length ? 1 : 0);
