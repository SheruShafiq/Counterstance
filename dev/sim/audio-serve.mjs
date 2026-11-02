// The sound's load in iOS Safari itself, on the simulator (CS-050, 2026-10-17): Playwright can't drive the simulator's Safari, but an
// offline render needs no tap, so a page there can replay a recorded fight and post its numbers back. Three steps:
//   node dev/tools/run.mjs dev/sim/audio-record.js --swiftshader --arg hero=clyde > /tmp/rec.json    (a wave's Sound calls, recorded)
//   node dev/sim/audio-serve.mjs /tmp/rec.json                                                        (serves js/ and the page, port 8799)
//   xcrun simctl boot <udid>; xcrun simctl openurl <udid> http://127.0.0.1:8799/   (memory ios-simulator); results in dev/sim/result.jsonl
// The page renders the wave's one-shot sounds (the held beds left out: no game around them, cached sounds off) with the finished chains
// cut and not (Sound._cutting), twice each, and a control (nothing against nothing). Shut the simulator down after.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..'), REC = process.argv[2], PORT = +process.argv[3] || 8799;
const rec = JSON.parse(fs.readFileSync(REC, 'utf8')); fs.writeFileSync(path.join(HERE, '.rec.json'), JSON.stringify(rec.result || rec)); // (run.mjs's output: the scenario's result)
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'POST') { const ch = []; req.on('data', (c) => ch.push(c)); req.on('end', () => { fs.appendFileSync(path.join(HERE, 'result.jsonl'), Buffer.concat(ch).toString() + '\n'); res.end('ok'); }); return; }
  const p = u.pathname === '/' || u.pathname === '/sim.html' ? path.join(HERE, 'audio.html') : u.pathname === '/rec.json' ? path.join(HERE, '.rec.json') : u.pathname.startsWith('/js/') ? path.join(ROOT, u.pathname) : null;
  if (!p || !fs.existsSync(p)) { res.statusCode = 404; res.end(); return; }
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', p.endsWith('.js') ? 'text/javascript' : p.endsWith('.json') ? 'application/json' : 'text/html'); fs.createReadStream(p).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log('serving', PORT));
