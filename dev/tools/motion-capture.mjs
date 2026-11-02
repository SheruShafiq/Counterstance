#!/usr/bin/env node
// Capture any existing harness scenario, using the shared browser door. Outputs stay in ignored dev/shots by default.
// node dev/tools/motion-capture.mjs dev/scenarios/motion-review.js --out dev/shots/motion-review [--arg mode=B] [--max-frames 1800]
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { open, ROOT, SHOTS } from '../headless.mjs';
import { summarizeMotion, motionMarkdown } from './motion-report.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const file = args[0] && !args[0].startsWith('--') ? path.resolve(args[0]) : path.join(ROOT, 'dev/scenarios/motion-review.js');
const dest = path.resolve(opt('--out', path.join(SHOTS, 'motion-review'))), ARGS = {};
args.forEach((v, i) => { if (v === '--arg') { const [k, ...rest] = args[i + 1].split('='); const s = rest.join('='); ARGS[k] = s !== '' && Number.isFinite(+s) ? +s : s; } });
let H, capture, result, failure = null;
try {
  const src = fs.readFileSync(file, 'utf8'); H = await open({ gpu: !args.includes('--swiftshader'), seed: +opt('--seed', 1) });
  await H.page.evaluate(async options => { await import('/dev/drive.js'); const { startMotionCapture } = await import('/dev/motion-capture.js'); window.__motionRun = startMotionCapture(options); }, { maxFrames: +opt('--max-frames', 1800), maxActors: +opt('--max-actors', 4) });
  try { result = await H.page.evaluate(`(async () => { const ARGS = ${JSON.stringify(ARGS)};\n${src}\n})()`); }
  finally { capture = await H.page.evaluate(() => { const c = window.__motionRun.stop(); delete window.__motionRun; return c; }); }
  capture.errors.push(...await H.page.evaluate(() => window.__errs || []), ...H.errs);
} catch (e) { failure = String(e.stack || e); }
finally { if (H) await H.close(); }
if (capture) {
  if (result?.ok === false) capture.errors.push('Scenario returned ok: false');
  if (failure) capture.errors.push(failure);
  try { capture.revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); capture.dirty = !!execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch (e) { capture.revision = 'unknown'; }
  capture.scenario = path.relative(ROOT, file); capture.args = ARGS; capture.seed = +opt('--seed', 1);
  const summary = summarizeMotion(capture); fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest + '.json', JSON.stringify({ capture, summary, result })); fs.writeFileSync(dest + '.md', motionMarkdown(capture, summary, capture.scenario));
  console.log(JSON.stringify({ json: dest + '.json', report: dest + '.md', frames: summary.sampledFrames, dropped: capture.droppedFrames, corrected: summary.correctedFrames, maxWristCm: summary.maxWrist * 100, errors: capture.errors, result }));
  if (capture.errors.length || !capture.frames.length) process.exitCode = 1;
} else { console.error(failure || 'No motion captured'); process.exitCode = 1; }
