// Dev-only: open the game in a headless Chromium (Playwright), the same way on every machine. Not shipped.
// Used by dev/check.mjs and dev/lab/report.mjs.
//   const H = await open({ path: '/', seed: 1, w: 960, h: 540 });  ...  await H.close();
// It serves the repo itself (files never cached, POST /shot saves to dev/shots/, /lab is the game with the Lab on it),
// serves three r170 from node_modules in place of jsDelivr (a cloud session can't reach the CDN), stubs the fonts and the
// matchmaker, clears storage and seeds Math.random (the same run every time).
import './tools/hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import http from 'http';
import fs from 'fs';
import os from 'os';
import { load } from './tools/load.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
import { sweepChromeClones } from './tools/chrome-sweep.mjs';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SHOTS = path.join(ROOT, 'dev', 'shots');
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.wasm': 'application/wasm' };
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
  if (chromium) o = realGpu(o);
  if (process.env.CS_USER_ASKED) return chromium ? { ...o, args: noDock(o.args) } : o;
  o = { ...o, headless: true };
  if (!chromium) return o;
  if (o.channel === 'chrome' && !o.__fallback) { delete o.channel; if (!door.told) { door.told = true; console.error("(headless: the Chrome app takes the user's focus; this run uses Playwright's headless shell instead)"); } }
  delete o.__fallback;
  const args = (o.args || []).filter((x) => !/^--(no-)?mute-audio$/.test(x));
  return { ...o, args: noDock([...args, ...(process.env.HEAR ? [] : ['--mute-audio']), ...(process.env.CI ? ['--disable-audio-output'] : [])]) }; // (CI: a runner has no sound device, and Chromium's audio stream overflowed ("ASR: No room in socket buffer") until the browser closed, ~13 min into every run: CS-152)
}

// The real GPU, always (the user, 2026-11-25: the PC at 97% with every core taken while three runs drew the game on SwiftShader,
// the CPU's software GPU; "make sure ... this problem doesn't re-occur"). Whatever a tool asked for, gpu: false included, a run draws
// on the graphics card: on Windows through Playwright's full Chromium (the slim headless shell falls back to SwiftShader). SwiftShader
// only where there is no GPU: CI, or CS_SWIFTSHADER=1 / --swiftshader on the command line, said on purpose.
export const SOFTWARE = !!(process.env.CI || process.env.CS_SWIFTSHADER || process.argv.includes('--swiftshader'));
function realGpu(o) {
  if (SOFTWARE) return o;
  const args = (o.args || []).filter((x) => !/^--enable-unsafe-swiftshader$|^--use-angle=swiftshader|^--use-gl=swiftshader/.test(x));
  for (const a of ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])]) if (!args.includes(a)) args.push(a);
  return { ...o, ...(process.platform === 'win32' && !o.channel ? { channel: 'chromium' } : {}), args };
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

// The quiet switch (node dev/tools/quiet.mjs: "I'm playing") holds every run until it's off. (The browser queue, its budget by cores and
// memory, the low priority and backstage on the efficiency cores, 2026-10-12 to 10-14 for the MacBook Air, were taken out 2026-10-16: below.)
const SLOTS = path.join(os.tmpdir(), 'counterstance-browsers');
export const QUIET = path.join(SLOTS, 'QUIET');
export function quietUntil() { try { const t = +fs.readFileSync(QUIET, 'utf8'); if (t > Date.now()) return t; fs.rmSync(QUIET, { force: true }); } catch (e) { /* off */ } return 0; }
export function browserBudget() { return Infinity; } // (no queue since 2026-10-16: above)
// (the queue, the low priority and backstage are gone, 2026-10-16; the user on the MacBook Pro: "just go for it, undo that whole performance
// thing, I am having to wait faar too long for small requests": a 30 s check had taken 17 minutes, queued and on the efficiency cores while
// they typed. Every run starts at once, at full speed; only the quiet switch still holds them, and only while the user has it on)
// Memory (HQ, 2026-10-30, 00:17: the load at 237 and 9.9 GB in swap while a landing's check ran beside five lanes' own runs; the check's
// co-op scripts failed): a run outside the check slot waits while another job holds the slot and the kernel's free memory is under 35%, so
// the check isn't the one starved. The check's own browsers (safe-commit's private index, GIT_INDEX_FILE) and a slot job's (CS_SLOT) never
// wait, nothing waits past ten minutes, and with memory to spare every run still starts at once (the user, 2026-10-16, above).
const CHECK_SLOT = path.join(os.tmpdir(), 'counterstance-check-slot');
const memFree = () => { try { return +execFileSync('sysctl', ['-n', 'kern.memorystatus_level']).toString().trim() || 100; } catch (e) { return 100; } };
const slotHeld = () => { try { const pid = +fs.readFileSync(path.join(CHECK_SLOT, 'pid'), 'utf8'); if (!pid) return false; try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } } catch (e) { return false; } };
export async function browserSlot() {
  if (quietUntil()) {
    console.error(`(the user is playing: node dev/tools/quiet.mjs is on until ${new Date(quietUntil()).toTimeString().slice(0, 5)}; this run waits, then goes ahead)`);
    while (quietUntil()) await new Promise((r) => setTimeout(r, 2000));
  }
  if (process.env.GIT_INDEX_FILE || process.env.CS_SLOT === '1' || process.platform !== 'darwin') return;
  const t0 = Date.now(); let told = false;
  while (slotHeld() && memFree() < 35 && Date.now() - t0 < 600e3) {
    if (!told) { told = true; console.error(`(memory is short, ${memFree()}% free, while a check runs: this run waits for it, ten minutes at most)`); }
    await new Promise((r) => setTimeout(r, 3000));
  }
}

// SLACK: hang guards (page loads, waits, a child's timeout) twice as long: with no queue, several sessions' browsers share the machine at
// once, and a guard catches a hang, not a busy machine.
export const SLACK = process.env.CI ? 4 : load(250) > os.cpus().length * 1.5 ? 3 : 2; // (a GitHub runner has no GPU: the co-op scripts' 240 s guards timed out, CS-152; and 3 on a Mac loaded past one and a half times its cores when the run starts, HQ 2026-10-29: the check's longest co-op scripts, 110-160 s alone, hit their 240 s guards at load 20 while the lanes worked and failed landings at random)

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

// gpu: kept for the callers that pass it, but every run draws on the real GPU now (realGpu above, 2026-11-25); SwiftShader
// only on CI or with CS_SWIFTSHADER=1 / --swiftshader.
// (dpr: a phone's screen, 2 or 3; 2026-10-13, for the title's stars on a phone)
export async function open({ path: at = '/', seed = 1, w = 960, h = 540, headed = false, gpu = false, dpr = 1, wait = true } = {}) {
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
  // (gpu on Windows: Playwright's full Chromium, headless, not its slim headless shell: WebGPU there needs the DirectX shader compiler
  // (dxil.dll, dxcompiler.dll), which only the full build carries; the shell's requestDevice fails, 2026-11-21)
  const launch = { headless: !headed, ...(gpu && process.platform === 'win32' ? { channel: 'chromium' } : {}), args: ['--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns', ...(gpu ? ['--enable-gpu', '--enable-unsafe-webgpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] : ['--enable-unsafe-swiftshader'])] };
  const browser = ENGINE === 'webkit' ? await pw.webkit.launch({ headless: !headed }) : await launchBrowser(pw, launch);
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  page.setDefaultTimeout(30000 * SLACK);
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  const THREE_DIR = path.join(ROOT, 'node_modules', 'three');
  if (fs.existsSync(THREE_DIR)) await page.route(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//, (route) => {
    const url = route.request().url(), rel = url.replace(/^.*?three@[^/]+\//, ''), r187 = /three@0\.187\.0\//.test(url), f = path.join(r187 ? path.join(ROOT, 'vendor', 'three@0.187.0') : THREE_DIR, rel); // (r187, the game's since 2026-11-26: its own vendor/ copy)
    return fs.existsSync(f) ? route.fulfill({ path: f, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }) : route.continue();
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ body: '', contentType: 'text/css' }));
  await page.route(/peerjs/, (route) => route.abort());
  // WebKit has no --mute-audio, so the user heard the sound session's WebKit runs (2026-10-16, late night: "I am hearing random game sfx and
  // ambient sounds again"): every engine's page gets this too: each live AudioContext's destination is a gain at 0 into the real one, and
  // a media element plays muted. The graph, the offline renders and every measurement are unchanged; only what reaches the speaker. HEAR=1,
  // which the hook allows only when the user asked to listen, leaves it out.
  if (!process.env.HEAR) await page.addInitScript(() => {
    const P = window.BaseAudioContext ? BaseAudioContext.prototype : (window.AudioContext || window.webkitAudioContext || {}).prototype, D = P && Object.getOwnPropertyDescriptor(P, 'destination');
    if (D && D.get) Object.defineProperty(P, 'destination', { configurable: true, get() { if (window.OfflineAudioContext && this instanceof OfflineAudioContext) return D.get.call(this);
      if (!this.__mute) { const g = this.createGain(); g.gain.value = 0; g.connect(D.get.call(this)); this.__mute = g; } return this.__mute; } });
    if (window.HTMLMediaElement) { const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; return play.apply(this, arguments); }; }
    window.__doorMuted = true;
  });
  // Pointer lock is faked (2026-11-23): Playwright's full Chromium, which gpu runs on Windows use, honours requestPointerLock by clipping the
  // user's real Windows cursor to its hidden window, and the clip outlives the browser (the user's mouse trapped in the top-left corner
  // until Alt+Tab; found by another session). The page sees a lock as before (pointerLockElement, pointerlockchange, movementX/Y still
  // reach it), and the OS cursor is never touched.
  await page.addInitScript(() => {
    let el = null; const tell = () => document.dispatchEvent(new Event('pointerlockchange'));
    Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get() { return el; } });
    Element.prototype.requestPointerLock = function () { el = this; setTimeout(tell, 0); return Promise.resolve(); };
    Document.prototype.exitPointerLock = function () { if (el) { el = null; setTimeout(tell, 0); } };
  });
  await page.addInitScript((seed) => {
    try { localStorage.clear(); } catch (e) { /* fine */ }
    let s = seed * 7919; Math.random = () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.__checkSeed = seed;
  }, seed);
  await page.goto(`http://127.0.0.1:${port}${at}`, { timeout: 120000 * SLACK }); // (30 s, Playwright's default, failed whenever other sessions loaded the Mac: 2026-10-12)
  if (wait) await page.waitForFunction(() => typeof Game !== 'undefined' && typeof Touch !== 'undefined' && typeof R !== 'undefined' && R.renderer, null, { timeout: 60000 * SLACK }); // (wait false: a page that may not boot, read for its errors)
  return { page, browser, server, port, errs, async close() { await browser.close(); server.close(); } };
}
