#!/usr/bin/env node
// The live eye's door (CS-238, 2026-10-15; dev/eye.js says what it sees and why): one game page kept open, so a look costs a fraction of a
// second instead of a fresh browser per question. The first command starts it (it takes one of the machine's browser slots, dev/headless.mjs,
// and gives it back after IDLE minutes with no command, so other sessions' checks aren't held up); later ones talk to it.
//   node dev/tools/eye.mjs take <name> --hero vee [--v veeSword:voidEdge] [--seed 3] -- "<script>"
//        a take: the script is a function body with E (the eye) and P (the player): E.hold('KeyW'); E.run(1.2); E.tap('ShiftLeft');
//        E.mouse(0); E.click(0); E.foe('ronin', 0, -2.5, { guard: false }). Prints the frames, the states, the clips, the hits and the keys.
//   node dev/tools/eye.mjs keys <name> [--from f --to f]                 the frames worth looking at, and why
//   node dev/tools/eye.mjs shots <name> --frames 12,20,31 [--cams play,side,front,plane,top,3q,orbit:45:10] [--back night|grey|silhouette] [--fx|--no-fx: effects drawn or not; off on the silhouette by default]
//   node dev/tools/eye.mjs chrono <name> [--from f --to f --every 3 --cam plane|side|... --back silhouette|night --follow --trace tip,haR,...]
//   node dev/tools/eye.mjs timeline <name> [--from f --to f]             the impact: blade speed (world, screen), hits, freezes, sounds, effects, camera, victim
//   node dev/tools/eye.mjs reload                                         dev/eye.js read again (after editing it; the takes are forgotten)
//   node dev/tools/eye.mjs words <name> [--from f --to f --every 2]      every frame in body terms: what moved, where the weight and the blade are
//   node dev/tools/eye.mjs js "<code>"                                    anything else, in the page (the harness and Eye in scope)
//   node dev/tools/eye.mjs stop
// Pictures land in dev/shots/eye_*.png. Takes live in the page until it stops (a restart forgets them: take again, it's exact).
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import url from 'node:url';

const HERE = path.dirname(url.fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..'), PORTF = path.join(os.tmpdir(), 'counterstance-eye.json'), IDLE = 4;
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; }, has = (k) => args.includes(k);

// ── the page, kept open (the daemon) ──
if (args[0] === '--serve') {
  const { open } = await import('../headless.mjs');
  const [w, h] = (opt('--size', '1600x1000')).split('x').map(Number);
  const H = await open({ w, h, seed: 1, gpu: !has('--swiftshader') });
  await H.page.evaluate(async () => { await import('/dev/drive.js?h=' + Date.now()); await import('/dev/eye.js?h=' + Date.now()); });
  let last = Date.now(), busy = Promise.resolve();
  const srv = http.createServer((req, res) => {
    const ch = []; req.on('data', (c) => ch.push(c)); req.on('end', () => {
      last = Date.now(); const body = Buffer.concat(ch).toString();
      if (req.url === '/stop') { res.end('{"stopped":true}'); setTimeout(async () => { await H.close(); fs.rmSync(PORTF, { force: true }); process.exit(0); }, 50); return; }
      busy = busy.then(async () => {
        let out; try { const r = await H.page.evaluate(`(async () => { ${body}\n })()`); const errs = await H.page.evaluate(() => { const e = window.__errs.slice(); window.__errs.length = 0; return e; }); out = { result: r, errs: errs.slice(0, 5) }; }
        catch (e) { out = { threw: String(e && e.message || e).split('\n').slice(0, 6).join('\n') }; }
        last = Date.now(); res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(out));
      });
    });
  });
  srv.listen(0, '127.0.0.1', () => fs.writeFileSync(PORTF, JSON.stringify({ port: srv.address().port, pid: process.pid })));
  setInterval(async () => { if (Date.now() - last > IDLE * 60000) { await H.close(); fs.rmSync(PORTF, { force: true }); process.exit(0); } }, 15000);
} else {
  // ── the client ──
  const alive = () => { try { const j = JSON.parse(fs.readFileSync(PORTF, 'utf8')); process.kill(j.pid, 0); return j; } catch (e) { return null; } };
  async function ensure() {
    let j = alive(); if (j) return j;
    const log = fs.openSync(path.join(os.tmpdir(), 'counterstance-eye.log'), 'a');
    spawn(process.execPath, [url.fileURLToPath(import.meta.url), '--serve', ...(opt('--size') ? ['--size', opt('--size')] : []), ...(has('--swiftshader') ? ['--swiftshader'] : [])], { detached: true, stdio: ['ignore', log, log], cwd: ROOT }).unref();
    process.stderr.write('(starting the eye: a browser slot, the game loading...)\n');
    for (let i = 0; i < 1800 && !(j = alive()); i++) await new Promise((r) => setTimeout(r, 500));
    if (!j) throw new Error('the eye did not start: ' + path.join(os.tmpdir(), 'counterstance-eye.log'));
    return j;
  }
  const send = async (code) => { const j = await ensure(); return new Promise((res, rej) => { const rq = http.request({ host: '127.0.0.1', port: j.port, method: 'POST', path: '/' }, (r) => { const ch = []; r.on('data', (c) => ch.push(c)); r.on('end', () => res(JSON.parse(Buffer.concat(ch).toString()))); }); rq.on('error', rej); rq.end(code); }); };
  const num = (k, d) => opt(k) !== undefined ? +opt(k) : d, list = (s) => s ? s.split(',') : null;
  const cam = (c) => c.startsWith('orbit:') ? (([, y, p]) => ({ yaw: +y, pitch: +(p || 0) }))(c.split(':')) : c;
  const show = (o) => { console.log(JSON.stringify(o, null, 1)); if (o.threw || (o.errs && o.errs.length)) process.exitCode = 1; };
  const [cmd, name] = args;
  if (cmd === 'stop') { const j = alive(); if (!j) console.log('not running'); else await new Promise((r) => { const rq = http.request({ host: '127.0.0.1', port: j.port, method: 'POST', path: '/stop' }, () => r()); rq.on('error', () => r()); rq.end(); }); }
  else if (cmd === 'take') {
    const dd = args.indexOf('--'), script = dd >= 0 ? args.slice(dd + 1).join(' ') : '';
    const v = Object.fromEntries((list(opt('--v')) || []).map((kv) => kv.split(':')));
    show(await send(`return Eye.take(${JSON.stringify(name)}, ${JSON.stringify({ hero: opt('--hero', 'vee'), v, seed: num('--seed', 3) })}, ${JSON.stringify(script)});`));
  } else if (cmd === 'keys') show(await send(`return Eye.keys(${JSON.stringify(name)}, ${num('--from', 0)}, ${num('--to', 1e9)});`));
  else if (cmd === 'shots') show(await send(`return await Eye.shots(${JSON.stringify(name)}, ${JSON.stringify({ frames: (list(opt('--frames')) || ['0']).map(Number), cams: (list(opt('--cams')) || ['play', 'side', 'front']).map(cam), back: opt('--back', 'night'), size: num('--size-px', 520), ...(has('--fx') ? { fx: true } : has('--no-fx') ? { fx: false } : {}) })});`));
  else if (cmd === 'chrono') show(await send(`return await Eye.chrono(${JSON.stringify(name)}, ${JSON.stringify({ from: num('--from', 0), to: num('--to', 1e9), every: num('--every', 3), cam: cam(opt('--cam', 'plane')), back: opt('--back', 'silhouette'), follow: has('--follow'), ...(has('--fx') ? { fx: true } : has('--no-fx') ? { fx: false } : {}), ...(opt('--trace') ? { trace: list(opt('--trace')) } : {}), size: num('--size-px', 1100) })});`));
  else if (cmd === 'timeline') show(await send(`return await Eye.timeline(${JSON.stringify(name)}, ${JSON.stringify({ from: num('--from', 0), to: num('--to', 1e9) })});`));
  else if (cmd === 'reload') show(await send(`await import('/dev/eye.js?h=' + Date.now()); return 'reloaded (takes forgotten)';`));
  else if (cmd === 'words') {
    const r = await send(`return Eye.data(${JSON.stringify(name)}, ${num('--from', 0)}, ${num('--to', 1e9)});`); if (r.threw) { show(r); process.exit(1); }
    const { words } = await import('./eye-words.mjs'); console.log(words(r.result, { every: num('--every', 2) }));
  } else if (cmd === 'js') show(await send(args.slice(1).join(' ')));
  else { console.error('usage: node dev/tools/eye.mjs take|keys|shots|chrono|words|js|stop ... (see the head of this file)'); process.exit(2); }
}
