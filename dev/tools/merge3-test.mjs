// Dev-only: the commit door's merges, tested on the real files (HQ, 2026-10-29). Run after any change to safe-commit.mjs's merge3:
//   node dev/tools/merge3-test.mjs
// It pulls merge3 and its helpers out of dev/tools/safe-commit.mjs (between its two markers) and runs six cases on HEAD's js/input.js,
// index.html and dev/check.mjs: two new settings defaults, a changed value beside a new key, one key changed two ways (refused), values
// with commas and parentheses kept whole, two names in the files list, a co-op name beside a change after the bracket. Exit 1 on a FAIL.
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import { spawnSync, execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), src = fs.readFileSync(path.join(ROOT, 'dev/tools/safe-commit.mjs'), 'utf8');
const a = src.indexOf("// Two lanes adding a name to one line's list"), b = src.indexOf("for (const [f, src] of blobs) {\n  const at = +git(['log'");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm3t-')); const merge3 = new Function('spawnSync', 'fs', 'path', 'tmp', 'ROOT', src.slice(a, b) + '\nreturn merge3;')(spawnSync, fs, path, tmp, ROOT);
let fails = 0;
const run = (name, base, ours, theirs, expect) => { const d = fs.mkdtempSync(path.join(tmp, 'c-')), [o, bb, t] = ['o', 'b', 't'].map((k) => path.join(d, k)); fs.writeFileSync(o, ours); fs.writeFileSync(bb, base); fs.writeFileSync(t, theirs);
  const r = merge3(o, bb, t), out = r.stdout.toString(); const ok = expect(r.status, out); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : `\n  status ${r.status}\n  ${out.slice(0, 400)}`)); };
const input = execFileSync('git', ['show', 'HEAD:js/input.js'], { cwd: ROOT }).toString(), L = input.split('\n'), i254 = L.findIndex((l) => /^\s+dmgSize: 1, hudScale: 1/.test(l));
const withLine = (f) => { const c = L.slice(); c[i254] = f(c[i254]); return c.join('\n'); };
run('defaults: two new keys', input, withLine((l) => l.replace(/,?\s*$/, ', heart: 1,')), withLine((l) => l.replace(/,?\s*$/, ', coopSynergy: true,')), (st, out) => st === 0 && /heart: 1/.test(out) && /coopSynergy: true/.test(out) && out.split('\n').length === L.length);
run('defaults: a changed value and a new key', input, withLine((l) => l.replace('hudScale: 1,', 'hudScale: 1.2,')), withLine((l) => l.replace(/,?\s*$/, ', coopSynergy: true,')), (st, out) => st === 0 && /hudScale: 1\.2/.test(out) && /coopSynergy: true/.test(out));
run('defaults: the same key changed two ways', input, withLine((l) => l.replace('hudScale: 1,', 'hudScale: 1.2,')), withLine((l) => l.replace('hudScale: 1,', 'hudScale: 0.8,')), (st) => st !== 0);
run('defaults: values with commas and parens survive', input, withLine((l) => l.replace(/,?\s*$/, ', heart: 1,')), withLine((l) => l.replace(/,?\s*$/, ', coopSynergy: true,')), (st, out) => st === 0 && out.includes(L[i254].split(', ').find((x) => x.includes('(')) || ''));
const html = execFileSync('git', ['show', 'HEAD:index.html'], { cwd: ROOT }).toString();
run('files list: two names', html, html.replace("'town', ", "'town', 'zAlpha', "), html.replace("'farbody', ", "'farbody', 'zBeta', "), (st, out) => st === 0 && /'town', 'zAlpha'/.test(out) && /'farbody', 'zBeta'/.test(out));
const ck = execFileSync('git', ['show', 'HEAD:dev/check.mjs'], { cwd: ROOT }).toString();
run('co-op list: a name and a tail change', ck, ck.replace("'arcade6-coop.mjs']", "'arcade6-coop.mjs', 'zz-coop.mjs']"), ck.replace(".filter((f) => !PART || !PART.includes('=')", ".filter((f) => !PART || !PART.includes('=') /*t*/"), (st, out) => st === 0 && /'zz-coop.mjs'\]/.test(out) && /\/\*t\*\//.test(out));
if (fails) process.exit(1);
