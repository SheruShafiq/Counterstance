#!/usr/bin/env node
// Run a harness scenario headless, from the terminal (dev only).
//
//   node dev/tools/run.mjs dev/scenarios/<name>.js [--size 1280x720] [--seed 1] [--swiftshader] [--headed] [--webkit] [--arg key=value ...]
//                                                   [--path /?switch=1]    start with a game preview enabled
//                                                   [--gl]                the renderer's WebGL 2 backend (?gl=1), as browsers without WebGPU get it
//                                                   [--screenshot NAME]   the whole page as the player sees it, HTML included
//                                                   (the phone's touch buttons are HTML: __shot draws only the 3D and the HUD canvases)
// (each --arg lands in the scenario as ARGS.key; numbers are numbers)   npm run scenario -- dev/scenarios/smoke.js
//
// A scenario is a file whose body is an async function with the harness globals in scope (dev/harness.js: __run, place,
// tap, hold, __cam, __shot...). Whatever it returns is printed as JSON, with every error. Captures land in dev/shots/.
// --webkit: in WebKit, Safari's engine (the iPhone's), for what Chromium hides; the GPU flags are Chromium's, so it draws its own way.
// Exit code 1 if it threw or anything reached __errs.
// It opens the game through dev/headless.mjs (the same server, seeded Math.random and three from node_modules as
// dev/check.mjs), on the real GPU by default so captures look like the game; --swiftshader for a machine without one.
// Why (2026-10-01): the preview pane often doesn't tick requestAnimationFrame, its screenshots time out, and macOS won't let
// it start the dev server inside ~/Documents. check.mjs answers "is anything broken"; this runs one experiment.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { open } from '../headless.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const file = args.find((a, i) => !a.startsWith('--') && (i === 0 || !args[i - 1].startsWith('--')));
if (!file) { console.error('usage: node dev/tools/run.mjs <scenario.js> [--size WxH] [--seed N] [--swiftshader] [--headed] [--arg k=v]'); process.exit(2); }
const [w, h] = opt('--size', '1280x720').split('x').map(Number);
const ARGS = {}; args.forEach((a, i) => { if (a === '--arg') { const [k, ...v] = args[i + 1].split('='); const val = v.join('='); ARGS[k] = val !== '' && !isNaN(+val) ? +val : val; } });

let H, failed = false;
try {
  const at = new URL(opt('--path', '/'), 'http://localhost');
  if (args.includes('--gl')) at.searchParams.set('gl', '1');
  H = await open({ path: at.pathname + at.search + at.hash, w, h, seed: +opt('--seed', 1), gpu: !args.includes('--swiftshader'), headed: args.includes('--headed') });
  await H.page.evaluate(async () => { await import('/dev/drive.js?h=' + Date.now()); });
  const src = fs.readFileSync(path.resolve(file), 'utf8');
  await H.page.evaluate(() => new Promise((ok) => { const t0 = performance.now(), t = () => (!window.WGPU || WGPU.ready || performance.now() - t0 > 15000 ? ok() : (window.__realTimeout || setTimeout)(t, 50)); t(); })); // (WebGPU: its renderer started first, or nothing draws; the harness's own timers stand still)
  const out = await H.page.evaluate(`(async () => { const ARGS = ${JSON.stringify(ARGS)};\n${src}\n })()`);
  const errs = await H.page.evaluate(() => window.__errs || []);
  if (errs.length) failed = true;
  if (opt('--screenshot')) await H.page.screenshot({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'shots', path.basename(opt('--screenshot')) + '.png') });
  const gl = await H.page.evaluate(() => { if (window.WGPU) return 'webgpu (' + WGPU.backend + ')'; const g = R.renderer.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
  console.log(JSON.stringify({ result: out, errs, consoleErrors: H.errs.slice(0, 10), gl }, null, 1));
} catch (e) { failed = true; console.log(JSON.stringify({ threw: String((e && e.stack) || e), consoleErrors: H ? H.errs.slice(0, 10) : [] }, null, 1)); }
if (H) await H.close();
process.exit(failed ? 1 : 0);
