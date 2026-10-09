#!/usr/bin/env node
// Dev-only: which functions of a game file a scenario never called (Chrome's own precise coverage, through the harness). For dead-code
// surgery measured, not guessed (2026-10-09, the gun kit's removal once the shotgun was Clyde: the two were woven through one file).
//   node dev/tools/coverage.mjs dev/scenarios/<play>.js js/clyde.js [js/heavy.js ...] [--arg k=v ...] [--all]
// Prints, per file, each named function or method that ran 0 times (line, name, size in lines); --all prints the counts of every one.
// A function that ran 0 times in one scenario isn't dead by that alone: the scenario must play everything the hero does.
import fs from 'node:fs';
import path from 'node:path';
import { open } from '../headless.mjs';

const args = process.argv.slice(2), files = args.filter((a, i) => a.endsWith('.js') && i > 0 && !args[i - 1].startsWith('--'));
const scen = args[0];
const ARGS = {}; args.forEach((a, i) => { if (a === '--arg') { const [k, ...v] = args[i + 1].split('='); const val = v.join('='); ARGS[k] = val !== '' && !isNaN(+val) ? +val : val; } });
if (!scen || !files.length) { console.error('usage: node dev/tools/coverage.mjs <scenario.js> <js/file.js> [...] [--all]'); process.exit(2); }
const H = await open({ w: 960, h: 540, seed: 1, gpu: false });
const cdp = await H.page.context().newCDPSession(H.page);
await cdp.send('Profiler.enable'); const blocks = args.includes('--blocks'); await cdp.send('Profiler.startPreciseCoverage', { callCount: true, detailed: blocks });
await H.page.evaluate(async () => { await import('/dev/drive.js?h=' + Date.now()); });
let out;
try { out = await H.page.evaluate(`(async () => { const ARGS = ${JSON.stringify(ARGS)};\n${fs.readFileSync(path.resolve(scen), 'utf8')}\n })()`); }
catch (e) { console.log('scenario threw: ' + String(e).slice(0, 300)); }
const errs = await H.page.evaluate(() => window.__errs || []);
const { result } = await cdp.send('Profiler.takePreciseCoverage');
await H.close();
console.log(JSON.stringify({ scenario: out, errs: errs.slice(0, 5) }).slice(0, 1500));
for (const f of files) {
  const src = fs.readFileSync(path.resolve(f), 'utf8'), lineAt = (o) => src.slice(0, o).split('\n').length;
  const sc = result.find((r) => r.url.endsWith('/' + f.replace(/^\.?\//, '')) || r.url.split('?')[0].endsWith(f.replace(/^\.?\//, '')));
  if (!sc) { console.log(`\n${f}: not loaded`); continue; }
  const rows = [];
  for (const fn of sc.functions) {
    const r = fn.ranges[0]; if (!r || !fn.functionName) continue;
    rows.push({ name: fn.functionName, line: lineAt(r.startOffset), lines: lineAt(r.endOffset) - lineAt(r.startOffset) + 1, count: r.count });
  }
  rows.sort((a, b) => a.line - b.line);
  const dead = rows.filter((r) => r.count === 0);
  console.log(`\n${f}: ${rows.length} named functions, ${dead.length} never called (${dead.reduce((s, r) => s + r.lines, 0)} lines)`);
  for (const r of args.includes('--all') ? rows : dead) console.log(`  ${String(r.line).padStart(5)}  ${r.name}  (${r.lines} lines)${args.includes('--all') ? '  ×' + r.count : ''}`);
  if (blocks) { // --blocks: every stretch of code inside a function that ran 0 times (a branch never taken), longest first, with its first words
    const bl = []; for (const fn of sc.functions) for (const r of fn.ranges.slice(1)) if (r.count === 0 && r.endOffset - r.startOffset > 40) bl.push({ fn: fn.functionName || '(anon)', a: lineAt(r.startOffset), b: lineAt(r.endOffset), n: r.endOffset - r.startOffset, txt: src.slice(r.startOffset, r.startOffset + 90).replace(/\s+/g, ' ') });
    bl.sort((x, y) => y.n - x.n); console.log(`  branches never taken: ${bl.length} (${bl.reduce((q, r) => q + r.n, 0)} chars)`);
    for (const r of bl.slice(0, +(ARGS.top || 60))) console.log(`  ${String(r.a).padStart(5)}-${r.b}  ${r.fn}: ${r.n} ch  ${r.txt}`);
  }
}
