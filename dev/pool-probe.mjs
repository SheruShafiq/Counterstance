// node pool.mjs W script1 script2 N: N runs of each, interleaved, W at a time; prints pass/fail per script
import { execFile } from 'child_process';
const [W, a, b, N] = [+process.argv[2], process.argv[3], process.argv[4], +process.argv[5]];
const jobs = []; for (let i = 0; i < N; i++) jobs.push(a, b);
const res = { [a]: [], [b]: [] }; let next = 0;
await Promise.all(Array.from({ length: W }, async () => { while (next < jobs.length) { const f = jobs[next++], t = Date.now();
  const r = await new Promise((ok) => execFile(process.execPath, [f], { timeout: 480000, maxBuffer: 64 << 20 }, (e, out, err) => ok({ e, out: String(out), err: String(err) })));
  let why = ''; try { const j = JSON.parse(r.out.slice(r.out.indexOf('{'), r.out.lastIndexOf('}') + 1)); why = Object.entries(j).filter(([k, v]) => v === false).map(([k]) => k).join(','); } catch (x) { why = String(r.e && r.e.message || '').split('\n').slice(-3).join(' ').slice(0, 160); }
  res[f].push(r.e ? 'FAIL ' + why : 'pass'); process.stderr.write(`${f} ${r.e ? 'FAIL ' + why : 'pass'} ${((Date.now() - t) / 1000).toFixed(0)} s\n`); } }));
for (const f of [a, b]) console.log(f, res[f].filter((x) => x === 'pass').length + '/' + res[f].length, JSON.stringify(res[f].filter((x) => x !== 'pass')));
