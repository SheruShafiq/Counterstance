// Dev-only: a cold first load of the game as a browser really makes it (the harness's own stand-ins for jsDelivr and Google Fonts taken
// off), from the request to the title being up with its fonts: how long, how many requests went off this machine, and to where.
// Release hygiene (CS-055), self-hosting three.js and the fonts (HQ, 2026-10-29).
//   node dev/first-load.mjs [--runs 3] [--serve /index.html=<file>,/js/net.js=<file>]   (--serve: a path answered from a file of yours, for a
//   change not on disk yet: another session's edit of the same file can stay where it is)
import { open } from './headless.mjs';
import fs from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const runs = +arg('runs', 3), out = [], serve = Object.fromEntries(String(arg('serve', '')).split(',').filter(Boolean).map((kv) => kv.split('=')));
for (let r = 0; r < runs; r++) {
  const H = await open();
  try {
    await H.page.unrouteAll({ behavior: 'ignoreErrors' });
    const base = new URL(H.page.url()).origin, off = new Map();
    for (const [at, file] of Object.entries(serve)) await H.page.route((u) => u.origin === base && u.pathname === at, (route) => route.fulfill({ body: fs.readFileSync(file), contentType: at.endsWith('.html') ? 'text/html' : 'text/javascript', headers: { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cache-Control': 'no-store' } }));
    H.page.on('requestfinished', (q) => { const u = new URL(q.url()); if (u.origin !== base && u.protocol.startsWith('http')) off.set(u.host, (off.get(u.host) || 0) + 1); });
    H.page.on('requestfailed', (q) => { const u = new URL(q.url()); if (u.origin !== base) off.set(u.host + ' (failed)', (off.get(u.host + ' (failed)') || 0) + 1); });
    const t0 = Date.now(); await H.page.goto(base + '/index.html?fresh=' + Date.now(), { waitUntil: 'load' });
    await H.page.waitForFunction(() => typeof Game !== 'undefined' && Game.state === 'title' && document.fonts && document.fonts.status === 'loaded', null, { timeout: 60000 });
    const ms = Date.now() - t0, fonts = await H.page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')).filter((v, i, a) => a.indexOf(v) === i));
    out.push({ ms, offMachine: Object.fromEntries(off), fonts, errs: H.errs.slice(0, 3) });
  } finally { await H.close(); }
}
const s = out.map((o) => o.ms).sort((a, b) => a - b);
console.log(JSON.stringify({ medianMs: s[s.length >> 1], runs: out }, null, 1));
