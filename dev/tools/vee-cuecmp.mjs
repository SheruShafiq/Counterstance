// node dev/tools/vee-cuecmp.mjs dirA dirB: per take, every VeeMove cue sheet's cues identical per frame (all sheets; --sheets a,b for some)
import fs from 'node:fs'; import path from 'node:path';
const load = (...p) => JSON.parse(fs.readFileSync(path.resolve(...p), 'utf8'));
const argv = process.argv.slice(2), [A, B] = argv.filter((a) => !a.startsWith('--')), si = argv.indexOf('--sheets'), LOCK = si < 0 ? /^/ : new RegExp('^(' + argv[si + 1].split(',').join('|') + '):');
let bad = 0; for (const f of fs.readdirSync(A + '/log').sort()) { if (!fs.existsSync(B + '/log/' + f)) continue;
  const a = load(A, 'log', f).frames, b = load(B, 'log', f).frames; let d = 0, n = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) { const x = (a[i].cue || []).filter((c) => LOCK.test(c)), y = (b[i].cue || []).filter((c) => LOCK.test(c)); n += y.length; if (JSON.stringify(x) !== JSON.stringify(y)) d++; }
  if (d) bad++; console.log(f.replace('.json', '').padEnd(14), 'cues', n, 'frames differing', d); }
console.log(bad ? bad + ' differ' : 'cues identical'); process.exitCode = bad ? 1 : 0;
