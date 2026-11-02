// CS-234: compare the committed ancestor, all options off, and all options on. No changes to the shared checkout.
import './tools/hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, SHOTS, browserSlot } from './headless.mjs';
await browserSlot();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-embodied-baseline-'));
const run = (root, file, name) => {
  const s = execFileSync(process.execPath, ['dev/tools/run.mjs', file], { cwd: root, encoding: 'utf8', maxBuffer: 16e6, timeout: 180000 });
  fs.writeFileSync(path.join(SHOTS, name + '.json'), s); const j = JSON.parse(s);
  if (j.threw || j.errs?.length) throw Error(name + ': ' + s.slice(0, 500)); return j.result;
};
try {
  const archive = execFileSync('git', ['archive', process.env.CS_EMBODIED_BASE || '81ade25', 'index.html', 'js', 'dev/harness.js', 'dev/drive.js', 'dev/headless.mjs', 'dev/tools', 'dev/scenarios/fingerprint.js'], { cwd: ROOT, maxBuffer: 24e6 });
  execFileSync('tar', ['-x', '-C', dir], { input: archive });
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
  // The same browser queue, GPU and boot timeout apply to both copies.
  fs.copyFileSync(path.join(ROOT, 'dev/headless.mjs'), path.join(dir, 'dev/headless.mjs'));
  const reference = path.join(dir, 'dev/scenarios/fingerprint.js'); fs.writeFileSync(reference, 'ARGS.dumpAll = 1;\n' + fs.readFileSync(reference, 'utf8'));
  const baseline = run(dir, 'dev/scenarios/fingerprint.js', 'embodied-baseline');
  console.log('baseline captured');
  const offProbe = path.join(SHOTS, 'embodied-disabled.js'); fs.writeFileSync(offProbe, 'ARGS.dumpAll = 1;\n' + fs.readFileSync(path.join(ROOT, 'dev/scenarios/fingerprint.js'), 'utf8'));
  const off = run(ROOT, offProbe, 'embodied-off');
  const probe = path.join(SHOTS, 'embodied-enabled.js');
  fs.writeFileSync(probe, "ARGS.dumpAll = 1; Variant.set('embodiedMotion', 'B'); Variant.set('embodiedImpact', 'B'); Variant.set('embodiedMaterials', 'B');\n" + fs.readFileSync(path.join(ROOT, 'dev/scenarios/fingerprint.js'), 'utf8'));
  const on = run(ROOT, probe, 'embodied-on');
  const compare = (a, b) => Object.keys(a.segments).filter(k => a.segments[k] !== b.segments[k]);
  // Check gameplay fields as well as the full pose fingerprint. Cosmetic accents must not change the existing muzzle.
  const gameplay = row => { const a = row.split(' '); return [...a.slice(0, 14), ...a.slice(21)].join(' '); };
  const drift = []; for (let i = 0; i < Math.max(off.dump.length, on.dump.length); i++) if (!off.dump[i] || !on.dump[i] || gameplay(off.dump[i]) !== gameplay(on.dump[i])) drift.push(i);
  const result = { offDrift: compare(baseline, off), enabledPoseDifferences: compare(off, on), gameplayDrift: drift, frames: off.dump.length, segments: Object.keys(off.segments).length };
  fs.writeFileSync(path.join(SHOTS, 'embodied-invariance.json'), JSON.stringify(result, null, 2)); console.log(result);
  if (result.offDrift.length || result.enabledPoseDifferences.length || result.gameplayDrift.length) process.exitCode = 1;
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
