// Dev-only: New Game as a player starts it, from the title's menu, in real time: every frame's interval through the title's dive, the
// hand-over and the fall's first seconds, with how much of each frame was the game's CPU work, so a lag can be told from a stall.
//   node dev/newgame-frames.mjs [width] [height] [--mine=path,path] [--q=fall=2]   (other sessions' uncommitted files served as main has them)
import { execFileSync } from 'child_process';
import { open, ROOT } from './headless.mjs';

const args = process.argv.slice(2), mine = new Set(((args.find((a) => a.startsWith('--mine=')) || '').slice(7)).split(',').filter(Boolean)), pos = args.filter((a) => !a.startsWith('--'));
const W = +(pos[0] || 1280), Hh = +(pos[1] || 720), PROFILE = args.includes('--profile'), Q = ((args.find((a) => a.startsWith('--q=')) || '').slice(4)); // (--q=fall=2: the page's switches)
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28 }).toString();
const HEAD = {}; for (const f of git('diff', '--name-only', '--', 'js', 'index.html').split('\n').filter(Boolean)) if (!mine.has(f)) HEAD[f] = git('show', 'HEAD:' + f);
const H = await open({ path: '/' + (Q ? '?' + Q : ''), w: W, h: Hh, gpu: true });
try {
  await H.page.route('**/*', (r) => { const k = new URL(r.request().url()).pathname.replace(/^\//, ''); if (HEAD[k] != null) return r.fulfill({ status: 200, contentType: k.endsWith('.html') ? 'text/html' : 'text/javascript', body: HEAD[k] }); return r.continue(); });
  await H.page.addInitScript(() => { window.__descent = true; });
  await H.page.reload(); await H.page.waitForFunction(() => typeof Menu !== 'undefined' && Menu.ready && window.WGPU && WGPU.ready, null, { timeout: 180000 });
  await H.page.evaluate(() => Title.boot('route'));
  await H.page.waitForFunction(() => { const h = document.getElementById('title3'); return h && h.shadowRoot && [...h.shadowRoot.querySelectorAll('.row')].some((e) => /campaign|new/i.test(e.textContent)); }, null, { timeout: 60000 });
  await H.page.waitForTimeout(2000);
  // (--profile: the CPU sampled from the press to the fall's fifth second, the functions with the most time of their own listed)
  const cdp = PROFILE ? await H.page.context().newCDPSession(H.page) : null; if (cdp) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  const r = await H.page.evaluate(async () => {
    const ph = () => { const M = typeof Prologue !== 'undefined' && Prologue.M, D = M && M.f && M.f.dv; return (Title.diving && Title.diving() ? 'dive' : 'title') + '/' + (!M ? '-' : !D ? M.def.id : D.warm ? 'hold' : !D.ended ? 'fall' : 'street'); };
    // the game's own work each frame (Game.frame), against the frame's interval
    let work = 0; const gf = Game.frame.bind(Game); Game.frame = (...a) => { const t0 = performance.now(); try { return gf(...a); } finally { work += performance.now() - t0; } };
    const log = []; let last = performance.now(), done = false;
    const info = R.renderer.info; let calls0 = info.render.drawCalls || 0; const loop = (now) => { const c = info.render.drawCalls || 0; log.push([now, now - last, ph(), work, c - calls0]); calls0 = c; work = 0; last = now; if (!done) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    const h = document.getElementById('title3'), row = [...h.shadowRoot.querySelectorAll('.row')].find((e) => /campaign|new/i.test(e.textContent)), t0 = performance.now();
    row.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await new Promise((res) => { const w = () => { const p = ph(); if ((p.endsWith('fall') && Prologue.M.t > 5) || performance.now() - t0 > 60000) res(); else setTimeout(w, 100); }; w(); });
    done = true;
    const by = {}; for (const [t, d, p, wk, dc] of log) { if (t < t0) continue; const b = by[p] || (by[p] = { n: 0, ms: 0, work: 0, worst: 0, over33: 0, calls: 0 }); b.n++; b.ms += d; b.work += wk; b.calls += Math.max(0, dc); b.worst = Math.max(b.worst, d); if (d > 33.4) b.over33++; }
    for (const b of Object.values(by)) { b.avg = +(b.ms / b.n).toFixed(1); b.work = +(b.work / b.n).toFixed(1); b.worst = Math.round(b.worst); b.calls = Math.round(b.calls / b.n); delete b.ms; }
    by.slow = log.filter(([t, d]) => t >= t0 && d > 33.4).map(([t, d, p, wk]) => `${((t - t0) / 1000).toFixed(2)}s ${p} ${Math.round(d)}ms (work ${Math.round(wk)})`).join(' | ') || 'none';
    return by;
  });
  if (cdp) { const { profile } = await cdp.send('Profiler.stop'), self = new Map(), dt = profile.timeDeltas, byId = new Map(profile.nodes.map((n) => [n.id, n])), tot = new Map();
    profile.samples.forEach((id, i) => { const n = byId.get(id), k = (n.callFrame.functionName || '(anon)') + ' ' + n.callFrame.url.split('/').slice(-2).join('/') + ':' + n.callFrame.lineNumber; self.set(k, (self.get(k) || 0) + (dt[i] || 0)); });
    const all = [...self.values()].reduce((a, b) => a + b, 0); console.log('CPU self time, top 25 of', Math.round(all / 1000), 'ms:'); for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log('  ', String(Math.round(v / 1000)).padStart(6), 'ms', k); }
  console.log(`New Game at ${W}x${Hh}, per phase: frames, average interval ms, average game work ms, worst ms, frames over 33 ms`);
  const slow = r.slow; delete r.slow; for (const [p, b] of Object.entries(r)) console.log('  ' + p.padEnd(14), JSON.stringify(b));
  console.log('  frames over 33 ms (seconds after the press):', slow);
  console.log('  its one line (js/falldiag.js, F8):', await H.page.evaluate(() => typeof FallDiag !== 'undefined' ? FallDiag.line() : 'none'));
} finally { await H.close(); }
