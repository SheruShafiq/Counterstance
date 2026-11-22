// The results side by side: node report.mjs [--all] [--since=ISO] prints a table of the saved runs (the latest per host and
// mode unless --all), and --html writes results/index.html for a look in a browser.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results');
const args = process.argv.slice(2);
const since = (args.find((a) => a.startsWith('--since=')) || '').slice(8);
const runs = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => {
  try { const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); r.file = f; return r; } catch { return null; }
}).filter((r) => r && r.stats && (!since || r.when >= since)) : [];
runs.sort((a, b) => a.when.localeCompare(b.when));

const key = (r) => `${r.host}|${r.info?.present || ''}|${r.seconds}`;
const latest = new Map();
for (const r of runs) latest.set(key(r), r);
const rows = args.includes('--all') ? runs : [...latest.values()];

const cols = [
  ['HOST', (r) => r.host.slice(0, 44), 44],
  ['PRESENT', (r) => (r.info?.present || '').slice(0, 22), 22],
  ['SIZE', (r) => r.size.join('x'), 9],
  ['S', (r) => String(r.seconds), 3],
  ['FPS', (r) => r.stats.fps.toFixed(1), 7],
  ['MEDIAN', (r) => r.stats.medianMs.toFixed(2), 7],
  ['P99', (r) => r.stats.p99Ms.toFixed(2), 6],
  ['MAX', (r) => r.stats.maxMs.toFixed(1), 6],
  ['SPREAD', (r) => r.stats.stdevMs.toFixed(3), 7],
  ['LATE%', (r) => r.stats.missedPct.toFixed(2), 6],
  ['JS MS', (r) => r.stats.workMeanMs.toFixed(2), 6],
  ['JS P99', (r) => r.stats.workP99Ms.toFixed(2), 6],
  ['WAIT', (r) => (r.stats.waitMeanMs ?? 0).toFixed(2), 5],
  ['GPU MS', (r) => (r.stats.gpuMeanMs ? r.stats.gpuMeanMs.toFixed(2) : '-'), 6],
];
const line = (cells) => cells.map((c, i) => String(c).padEnd(cols[i][2])).join(' ');
console.log(line(cols.map((c) => c[0])));
for (const r of rows) console.log(line(cols.map((c) => c[1](r))));

if (args.includes('--html')) {
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const html = `<!doctype html><meta charset="utf-8"><title>Proof 1 results</title>
<style>body{font:14px system-ui;background:#0d1016;color:#e6e6e6;margin:24px}table{border-collapse:collapse}td,th{padding:4px 10px;border-bottom:1px solid #2a2f3a;text-align:right}td:first-child,th:first-child{text-align:left}th{color:#9aa4b2;font-weight:600}</style>
<h1>Proof 1: one three.js r187 scene on each host</h1><p>Saved runs, latest per host and mode. LATE% is frames later than 1.5 refreshes; JS MS is the main thread's time per frame.</p>
<table><tr>${cols.map((c) => `<th>${c[0]}</th>`).join('')}</tr>${rows.map((r) => `<tr>${cols.map((c) => `<td>${esc(c[1](r))}</td>`).join('')}</tr>`).join('')}</table>`;
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  console.log('wrote ' + path.join(dir, 'index.html'));
}
