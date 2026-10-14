// Dev-only: open the game in a headless Chromium (Playwright), the same way on every machine. Not shipped.
// Used by dev/check.mjs and dev/lab/report.mjs.
//   const H = await open({ path: '/', seed: 1, w: 960, h: 540 });  ...  await H.close();
// It serves the repo itself (files never cached, POST /shot saves to dev/shots/, /lab is the game with the Lab on it),
// serves three r170 from node_modules in place of jsDelivr (a cloud session can't reach the CDN), stubs the fonts and the
// matchmaker, clears storage and seeds Math.random (the same run every time).
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { sweepChromeClones } from './tools/chrome-sweep.mjs';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SHOTS = path.join(ROOT, 'dev', 'shots');
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.wav': 'audio/wav' };
const LAB_TAG = '<script type="module" src="/dev/lab/lab.js"></script>';

export function playwright() {
  const require = createRequire(import.meta.url);
  // Chrome's leftover copies of itself (1-1.5 GB each; 44 GB in 15 hours, 2026-10-14), swept once per run: dev/tools/chrome-sweep.mjs
  if (!playwright.swept) { playwright.swept = true; try { sweepChromeClones(); } catch (e) { /* never in a run's way */ } }
  let pw = null;
  try { pw = require('playwright'); } catch (e) { /* not local */ }
  if (!pw) try { pw = createRequire((process.env.PLAYWRIGHT_DIR || execFileSync('npm', ['root', '-g']).toString().trim()) + '/')('playwright'); } catch (e) { return null; }
  if (!pw.__slotted) { pw.__slotted = true; for (const t of [pw.chromium, pw.webkit]) { const launch = t.launch.bind(t); t.launch = async (o = {}, ...a) => { await browserSlot(); return launch(door(o, t === pw.chromium), ...a); }; } }
  return pw;
}

// The door every launch goes through (the hook .claude/hooks/browser-door.mjs refuses the others): whatever a tool asked for, the
// browser is headless (a window takes the user's focus and cursor: 2026-10-09, "I keep loosing control of my cursor"), muted
// (2026-10-12, "I keep hearing the rain/ambience in my headphones"), out of the Dock (below) and Playwright's own headless shell,
// not the Chrome app, which takes the focus at every launch. CS_USER_ASKED (the user asked, in chat, to watch or to hear a run)
// lets a tool have its window, its sound or its Chrome. What a run draws, measures or captures is the same either way.
function door(o, chromium) {
  if (process.env.CS_USER_ASKED) return chromium ? { ...o, args: noDock(o.args) } : o;
  o = { ...o, headless: true };
  if (!chromium) return o;
  if (o.channel === 'chrome' && !o.__fallback) { delete o.channel; if (!door.told) { door.told = true; console.error("(headless: the Chrome app takes the user's focus; this run uses Playwright's headless shell instead)"); } }
  delete o.__fallback;
  const args = (o.args || []).filter((x) => !/^--(no-)?mute-audio$/.test(x));
  return { ...o, args: noDock([...args, ...(process.env.HEAR ? [] : ['--mute-audio'])]) };
}

// No Dock icon per run: on a Mac the headless shell's audio service, a process of its own, registers as a foreground app, and
// macOS draws it with Claude's icon (the shell has no bundle, so it is put down to the app that started it); a day of runs filled
// the Dock with them (the user, 2026-10-14: "my dock looks crazy if you spin up one too many headless browsers"). Audio inside
// the browser process instead: measured, the run then has no Foreground process at all. Every chromium.launch through here gets it.
// Chromium reads only the last --disable-features, so the lists are merged into one, not appended.
export function noDock(args = []) {
  const off = ['AudioServiceOutOfProcess'], rest = [];
  for (const a of args) { const m = /^--disable-features=(.*)$/.exec(a); if (m) off.push(...m[1].split(',').filter(Boolean)); else rest.push(a); }
  return [...rest, '--disable-features=' + [...new Set(off)].join(',')];
}

// One machine, a few browsers: every session's runs used to launch headless Chrome at once, and the user's MacBook Air (16 GB, no
// fan) ground to a halt, load 19 on 10 cores and 30 s page loads timing out (2026-10-12: "My macbook has been struggling alot with
// intensive agentic work"). So a run takes one of the machine's browser slots before its first launch and holds it until it exits;
// its child processes share it (the co-op scripts check.mjs starts can't deadlock on their parent). A slot whose process is gone is
// taken over. How many slots is the machine's (browserBudget, below), never a number in a session's command.
// The quiet switch (node dev/tools/quiet.mjs: "I'm playing") holds every run until it's off. And while the user is at the Mac, a run
// and its browsers sit on the efficiency cores (backstage, below).
const SLOTS = path.join(os.tmpdir(), 'counterstance-browsers');
export const QUIET = path.join(SLOTS, 'QUIET');
export function quietUntil() { try { const t = +fs.readFileSync(QUIET, 'utf8'); if (t > Date.now()) return t; fs.rmSync(QUIET, { force: true }); } catch (e) { /* off */ } return 0; }
// The budget scales with the hardware (the user, 2026-10-14: "make sure this rule auto scales with available hardware I dont want
// sessions to be stuck waiting if I am on let's say a much more capable machine"). One run (check.mjs: the game drawn in software
// plus its page and node) keeps about 3 cores and 2-3 GB busy, so: a slot per 3 performance cores and per 12 GB, 1 to 8. The Air
// (4 performance cores, 16 GB) gets 1; a 12-core 36 GB laptop 3; a Mac Studio or a 4090 tower 4 to 8. And now, not only on paper:
// a run takes a slot past the first only while the machine has room (the 1-minute load under three quarters of its cores), so a
// big machine already busy with something else queues like the Air. The first slot is always there: nothing waits on nothing.
// (CS_BROWSER_JOBS is the user's own override; the hook keeps sessions from setting it)
export function browserBudget() {
  const n = (k) => { try { return +execFileSync('sysctl', ['-n', k], { encoding: 'utf8' }).trim() || 0; } catch (e) { return 0; } };
  const perf = process.platform === 'darwin' ? (n('hw.perflevel0.physicalcpu') || n('hw.physicalcpu')) : Math.max(1, Math.floor(os.cpus().length / 2));
  return Math.max(1, Math.min(8, Math.floor(perf / 3), Math.floor(os.totalmem() / 2 ** 30 / 12)));
}
const roomFor = () => os.loadavg()[0] < os.cpus().length * 0.75 || process.platform === 'win32'; // (Windows has no load average: always 0)
let slotHeld = null;
export async function browserSlot() {
  const jobs = +(process.env.CS_BROWSER_JOBS ?? browserBudget());
  if (slotHeld || !jobs || process.env.CS_BROWSER_SLOT) return;
  try { os.setPriority(10); } catch (e) { /* not allowed: fine */ }
  backstage();
  fs.mkdirSync(SLOTS, { recursive: true });
  if (quietUntil()) {
    console.error(`(the user is playing: node dev/tools/quiet.mjs is on until ${new Date(quietUntil()).toTimeString().slice(0, 5)}; this run waits, then goes ahead)`);
    while (quietUntil()) await new Promise((r) => setTimeout(r, 2000));
  }
  const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
  const start = Date.now(); let told = false;
  for (;;) {
    for (let i = 0; i < jobs; i++) {
      if (i > 0 && !roomFor()) break;
      const f = path.join(SLOTS, 'slot' + i);
      try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slotHeld = f; }
      catch (e) { const pid = +fs.readFileSync(f, 'utf8') || 0; if (pid && alive(pid)) continue; try { if ((+fs.readFileSync(f, 'utf8') || 0) === pid) fs.rmSync(f); } catch (e2) { /* another run took it over first */ } continue; }
      process.env.CS_BROWSER_SLOT = String(process.pid);
      process.on('exit', () => { try { if (+fs.readFileSync(f, 'utf8') === process.pid) fs.rmSync(f); } catch (e) { /* gone already */ } });
      if (told) console.error(`(browser slot free after ${((Date.now() - start) / 1000).toFixed(0)} s)`);
      return;
    }
    // (never forever: after 20 minutes a run goes ahead anyway, rather than a stuck slot blocking every session)
    if (Date.now() - start > 20 * 60e3) { console.error('(browser queue: waited 20 min, starting anyway)'); return; }
    if (!told) { told = true; console.error(`(waiting for a browser slot: this machine's budget is ${jobs} at once${jobs > 1 ? ', fewer while it is busy' : ''} (dev/headless.mjs browserBudget); this run goes ahead when one frees)`); }
    await new Promise((r) => setTimeout(r, 500));
  }
}

// Backstage (the user, 2026-10-14: "the lag"): on a Mac, while the user is at it (a key or the mouse in the last 3 minutes), a run
// and every browser it starts take macOS's background policy (taskpolicy -b): the efficiency cores only, low disk and GPU
// priority, so the user's game, the windows and the other apps keep the performance cores. Measured on the M-series Air (4
// performance + 6 efficiency cores, under load 40): a loop 1.0 s plain, 2.6-3.6 s backstage. Nothing a run decides, draws or
// captures changes (the clock is fixed: the same frames, slower), only how long it takes. When the user steps away the run gets the
// whole machine back, and loses it again when they return (checked every 5 s, the browsers included). Never for the timing tools
// (profile, stutter, ui/prof): a frame's cost measured on the slow cores is a wrong number, so they run in front (CS_FG=1 for
// another tool that times frames; the hook allows it only for those).
// SLACK: a run that can be backstaged gets its hang guards (page loads, waits, a child's timeout) four times as long; they catch a
// hang, not a slow machine (2026-10-14: the co-op prologue, 49 s in front, hit check.mjs's 120 s guard backstage).
export const SLACK = process.platform === 'darwin' && !process.env.CS_FG && !/dev[\\/](tools[\\/](profile|stutter)|ui[\\/]prof)\.mjs$/.test(process.argv[1] || '') ? 4 : 1;
const TIMING = /dev[\\/](tools[\\/](profile|stutter)|ui[\\/]prof)\.mjs$/;
let backstaged = null;
function backstage() {
  if (process.platform !== 'darwin' || process.env.CS_FG || TIMING.test(process.argv[1] || '')) return;
  const idle = () => { try { const m = /"HIDIdleTime" = (\d+)/.exec(execFileSync('ioreg', ['-c', 'IOHIDSystem'], { encoding: 'utf8', maxBuffer: 1 << 24 })); return m ? +m[1] / 1e9 : 0; } catch (e) { return 0; } };
  const tree = () => { const kids = new Map(); try { for (const l of execFileSync('ps', ['-A', '-o', 'pid=,ppid='], { encoding: 'utf8' }).split('\n')) { const [a, b] = l.trim().split(/\s+/).map(Number); if (a) (kids.get(b) || kids.set(b, []).get(b)).push(a); } } catch (e) { /* none */ } const out = [process.pid]; for (let i = 0; i < out.length; i++) out.push(...(kids.get(out[i]) || [])); return out; };
  const set = () => {
    const bg = idle() < 180; if (bg === backstaged) return;
    for (const pid of tree()) try { execFileSync('taskpolicy', [bg ? '-b' : '-B', '-p', String(pid)], { stdio: 'ignore' }); } catch (e) { /* gone, or not ours */ }
    backstaged = bg;
  };
  set();
  setInterval(set, 5000).unref();
}

// Playwright's own Chromium is a separate download (`npx playwright install chromium`, or bash dev/tools/setup.sh). Where it
// was never downloaded (the Mac, 2026-10-05: every check failed at boot), use the Chrome that's installed instead. Only as a
// fallback: the full Chrome app takes the Mac's focus at every launch (the user, 2026-10-09: "I keep loosing control of my
// cursor"), the headless shell doesn't.
let fellBack = false;
async function launchBrowser(pw, opts) {
  // Muted: a headless run played the game's rain and ambience through the user's headphones while they worked (the user,
  // 2026-10-12: "Everytime you are working in the bg on the game I keep hearing the rain/ambience in my headphones"). Only the
  // speakers go quiet: the AudioContext still runs, and the sound lab renders offline. HEAR=1 to listen on purpose.
  // (the --mute-audio flag is the door's now, for every tool: HEAR=1, which the hook allows only when the user asked, to listen)
  try { return await pw.chromium.launch(opts); }
  catch (e) {
    if (!/Executable doesn't exist|playwright install/i.test(String(e.message))) throw e;
    try { const b = await pw.chromium.launch({ ...opts, channel: 'chrome', __fallback: true }); if (!fellBack) { fellBack = true; console.error("(headless: Playwright's Chromium isn't installed; using the installed Google Chrome, which on a Mac flashes in the Dock and takes the focus at every launch. `npx playwright install --only-shell chromium` gives the default back.)"); } return b; }
    catch (e2) { throw new Error(`no browser to run the game in: Playwright's Chromium is missing and so is Google Chrome. Run: bash dev/tools/setup.sh  (${String(e2.message).split('\n')[0]})`); }
  }
}

// A page of HTML (an SVG sheet, a chart) to a PNG, through the same browser: the dev tools draw their pictures as SVG and this
// rasterises them, so they need nothing but what the checks already need (pose-sheet.mjs, 2026-10-05).
export async function renderHTML(html, out, { w = 1200, h = 800 } = {}) {
  const pw = playwright(); if (!pw) throw new Error('Playwright not found: bash dev/tools/setup.sh');
  const browser = await launchBrowser(pw, { headless: true });
  try { const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); await page.setContent(html); await page.screenshot({ path: out, fullPage: true }); }
  finally { await browser.close(); }
}

// --webkit on any tool's command line (or ENGINE=webkit, which the co-op scripts check.mjs starts inherit): run the game in WebKit,
// Safari's engine, the one the iPhone runs; Chromium hides Safari-only bugs (2026-10-09). Desktop WebKit, not iOS Safari: close,
// not the same. `npx playwright install webkit` once.
export const ENGINE = process.env.ENGINE || (process.argv.includes('--webkit') ? 'webkit' : 'chromium');
process.env.ENGINE = ENGINE;

// gpu: draw with the machine's real GPU (macOS: Metal through ANGLE) instead of SwiftShader, for captures that must look
// like the game (dev/tools/run.mjs scenarios, reference comparisons). The checks don't draw, so they keep the default.
// (dpr: a phone's screen, 2 or 3; 2026-10-13, for the title's stars on a phone)
export async function open({ path: at = '/', seed = 1, w = 960, h = 540, headed = false, gpu = false, dpr = 1 } = {}) {
  const pw = playwright(); if (!pw) throw new Error('Playwright not found: npm i -g playwright, or set PLAYWRIGHT_DIR to the node_modules holding it');
  fs.mkdirSync(SHOTS, { recursive: true });
  const server = http.createServer((req, res) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin'); res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp'); // isolated, as the live site (vercel.json): the worker threads' shared memory (js/jobs.js)
    const url = new URL(req.url, 'http://x');
    if (req.method === 'POST') { const ch = []; req.on('data', (c) => ch.push(c)); req.on('end', () => { const body = Buffer.concat(ch).toString(), name = path.basename(url.searchParams.get('name') || 'shot'); fs.writeFileSync(path.join(SHOTS, name + (name.includes('.') ? '' : '.png')), Buffer.from(body.split(',')[1] || body, 'base64')); res.end('ok'); }); return; }
    if (url.pathname === '/lab' || url.pathname === '/lab/') { res.setHeader('Content-Type', 'text/html'); res.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('</body>', LAB_TAG + '\n</body>')); return; }
    let p = path.join(ROOT, decodeURIComponent(url.pathname)); if (p.endsWith('/') || p.endsWith(path.sep)) p = path.join(p, 'index.html'); // path.join turns '/' into '' on Windows (2026-10-13: every boot check 404'd there)
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; res.end(); return; }
    res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  // (--disable-features=WebRtcHideLocalIpsWithMdns: two pages on one machine can only open a WebRTC link without mDNS names; the
  // co-op scripts timed out after 30 s without it, 2026-10-05)
  const launch = { headless: !headed, args: ['--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns', ...(gpu ? ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] : ['--enable-unsafe-swiftshader'])] };
  const browser = ENGINE === 'webkit' ? await pw.webkit.launch({ headless: !headed }) : await launchBrowser(pw, launch);
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  page.setDefaultTimeout(30000 * SLACK);
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  const THREE_DIR = path.join(ROOT, 'node_modules', 'three');
  if (fs.existsSync(THREE_DIR)) await page.route(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//, (route) => {
    const rel = route.request().url().replace(/^.*?three@[^/]+\//, ''), f = path.join(THREE_DIR, rel);
    return fs.existsSync(f) ? route.fulfill({ path: f, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }) : route.continue();
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ body: '', contentType: 'text/css' }));
  await page.route(/peerjs/, (route) => route.abort());
  await page.addInitScript((seed) => {
    try { localStorage.clear(); } catch (e) { /* fine */ }
    let s = seed * 7919; Math.random = () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.__checkSeed = seed;
  }, seed);
  await page.goto(`http://127.0.0.1:${port}${at}`, { timeout: 120000 * SLACK }); // (30 s, Playwright's default, failed whenever other sessions loaded the Mac: 2026-10-12)
  await page.waitForFunction(() => typeof Game !== 'undefined' && typeof Touch !== 'undefined' && typeof R !== 'undefined' && R.renderer, null, { timeout: 60000 * SLACK });
  return { page, browser, server, port, errs, async close() { await browser.close(); server.close(); } };
}
