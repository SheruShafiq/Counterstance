#!/usr/bin/env node
// HQ-2026-11-02-001: the approved motion and the live pass on the same models, clock and cameras.
// One browser, reloaded between sources; no historical game file is written over the checkout.
import './hide-windows.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { open, ROOT, SHOTS } from '../headless.mjs';

const args = process.argv.slice(2), opt = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const tag = opt('--tag', 'live'), against = opt('--against', '312c4505'), liveRef = opt('--live-ref', '26d91fcb'), out = path.resolve(ROOT, opt('--out', 'dev/refs/animation/2026-11-02-hq-review'));
fs.mkdirSync(out, { recursive: true });
const historical = execFileSync('git', ['show', `${against}:js/veemove.js`], { cwd: ROOT, encoding: 'utf8', windowsHide: true });
const variants = args.includes('--include-live') ? ['approved', 'live', tag] : ['approved', tag];
const landed = args.includes('--include-live') ? execFileSync('git', ['show', `${liveRef}:js/veemove.js`], { cwd: ROOT, encoding: 'utf8', windowsHide: true }) : null;
const scenario = fs.readFileSync(path.join(ROOT, 'dev/scenarios/vee-hq-review.js'), 'utf8');
const H = await open({ w: 1280, h: 720, gpu: true, seed: 3 });
let source = historical, ref = against;
// veemove.js's parts since the split (2026-12-09): from the same commit as veemove.js, empty where it has none (the tree's own for the live tag)
const part = (f) => { if (!ref) return fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'); try { return execFileSync('git', ['show', `${ref}:js/${f}`], { cwd: ROOT, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return ''; } };
await H.page.route(/\/js\/(fx-cues|vee-gait|vee-air|vee-combat)\.js(?:\?|$)/, route => route.fulfill({ body: part(new URL(route.request().url()).pathname.split('/').pop()), contentType: 'text/javascript' }));
await H.page.route(/\/js\/veemove\.js(?:\?|$)/, route => route.fulfill({ body: source, contentType: 'text/javascript' }));
const result = { against, liveRef, head: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8', windowsHide: true }).trim(), variants: {} };
try {
  for (const variant of variants) {
    source = variant === 'approved' ? historical : variant === 'live' && landed ? landed : fs.readFileSync(path.join(ROOT, 'js/veemove.js'), 'utf8');
    ref = variant === 'approved' ? against : variant === 'live' && landed ? liveRef : null;
    await H.page.reload();
    await H.page.waitForFunction(() => typeof Game !== 'undefined' && typeof Touch !== 'undefined' && typeof R !== 'undefined' && R.renderer);
    await H.page.evaluate(async () => { await import('/dev/drive.js'); await import('/dev/eye.js'); });
    const data = await H.page.evaluate(`(async()=>{const ARGS=${JSON.stringify({ variant })};\n${scenario}\n})()`);
    result.variants[variant] = data;
    for (const file of data.pictures) fs.copyFileSync(path.join(SHOTS, path.basename(file)), path.join(out, path.basename(file)));
    console.log(`${variant}: ${data.pictures.length} pictures; ${data.errs.length} errors`);
    if (data.errs.length) throw new Error(data.errs.join('\n'));
  }
  // Adjacent panels preserve each capture; clay and play crops use fixed scales, Eye's side details fit each pose.
  for (const tag of variants.slice(1)) for (const oldPath of result.variants.approved.pictures) {
    const before = path.basename(oldPath), after = before.replace('_approved_', `_${tag}_`), name = before.replace('_approved_', `_compare_${tag}_`);
    const encoded = await H.page.evaluate(async ({ a, b, tag }) => {
      const load = src => new Promise((resolve, reject) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = reject; im.src = src; });
      const [a0, b0] = await Promise.all([load(a), load(b)]), c = document.createElement('canvas'); c.width = a0.width + b0.width; c.height = Math.max(a0.height, b0.height) + 38;
      const g = c.getContext('2d'); g.fillStyle = '#222831'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = '18px monospace';
      g.fillText('APPROVED · 312c4505 motion / current model', 12, 26); g.fillText(tag.toUpperCase() + ' · current motion / current model', a0.width + 12, 26); g.drawImage(a0, 0, 38); g.drawImage(b0, a0.width, 38); return c.toDataURL('image/png').split(',')[1];
    }, { a: 'data:image/png;base64,' + fs.readFileSync(path.join(out, before)).toString('base64'), b: 'data:image/png;base64,' + fs.readFileSync(path.join(out, after)).toString('base64'), tag });
    fs.writeFileSync(path.join(out, name), Buffer.from(encoded, 'base64'));
  }
  fs.writeFileSync(path.join(out, `measurements-${tag}.json`), JSON.stringify(result, null, 2) + '\n');
  console.log(out);
} finally { await H.close(); }
