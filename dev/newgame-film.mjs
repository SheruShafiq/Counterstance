// Dev-only: a film of New Game as a player sees it, from the press on the title's menu through the title's dive, the hand-over and
// the fall to the window, in real time, headless on the real GPU (the page as composited: the title's canvas over the game's).
// For showing the minute beside its targets, and for finding a cut or a stall by eye.
//   node dev/newgame-film.mjs <out.mp4> [seconds=24] [width=1280] [height=720] [--mine=path,path] [--frames=dir] [--q=a=1&b=2]
// Other sessions' uncommitted files are served as main has them, except --mine (your own unfinished work).
import fs from 'fs'; import path from 'path'; import os from 'os'; import { execFileSync } from 'child_process';
import { open, ROOT } from './headless.mjs';

const args = process.argv.slice(2), opt = (k) => (args.find((a) => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const mine = new Set(opt('mine').split(',').filter(Boolean)), pos = args.filter((a) => !a.startsWith('--'));
const OUT = pos[0] || 'dev/shots/newgame.mp4', SECS = +(pos[1] || 24), W = +(pos[2] || 1280), Hh = +(pos[3] || 720);
const FR = opt('frames') ? path.resolve(opt('frames')) : fs.mkdtempSync(path.join(os.tmpdir(), 'cs-film-'));
fs.mkdirSync(FR, { recursive: true }); fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28 }).toString();
const HEAD = {}; for (const f of git('diff', '--name-only', '--', 'js', 'index.html').split('\n').filter(Boolean)) if (!mine.has(f)) HEAD[f] = git('show', 'HEAD:' + f);
const Q = opt('q'), H = await open({ path: '/' + (Q ? '?' + Q : ''), w: W, h: Hh, gpu: true }); // (--q=win=2: the page's own switches)
try {
  await H.page.route('**/*', (r) => { const k = new URL(r.request().url()).pathname.replace(/^\//, ''); if (HEAD[k] != null) return r.fulfill({ status: 200, contentType: k.endsWith('.html') ? 'text/html' : 'text/javascript', body: HEAD[k] }); return r.continue(); });
  await H.page.addInitScript(() => { window.__descent = true; });
  await H.page.reload(); await H.page.waitForFunction(() => typeof Menu !== 'undefined' && Menu.ready && window.WGPU && WGPU.ready, null, { timeout: 180000 });
  await H.page.evaluate(() => Title.boot('route'));
  await H.page.waitForFunction(() => { const h = document.getElementById('title3'); return h && h.shadowRoot && [...h.shadowRoot.querySelectorAll('.row')].some((e) => /campaign|new/i.test(e.textContent)); }, null, { timeout: 60000 });
  await H.page.waitForFunction(() => !(WGPU.Fall && WGPU.Fall.pre == null && !WGPU.Fall.S), null, { timeout: 120000 }).catch(() => {});
  await H.page.waitForTimeout(3000);
  await H.page.evaluate(() => { for (const b of document.querySelectorAll('button.ok')) if (b.offsetParent) b.click(); if (typeof WhatsNew !== 'undefined' && WhatsNew.close) try { WhatsNew.close(); } catch (e) {} }); // (the 'since you last played' sheet a fresh storage opens over the title)
  await H.page.waitForTimeout(800);
  const cdp = await H.page.context().newCDPSession(H.page), frames = [];
  cdp.on('Page.screencastFrame', async (f) => { frames.push({ t: f.metadata.timestamp, d: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: W, maxHeight: Hh, everyNthFrame: 1 });
  await H.page.waitForTimeout(400);
  const t0 = Date.now() / 1000;
  await H.page.evaluate(() => { const h = document.getElementById('title3'), row = [...h.shadowRoot.querySelectorAll('.row')].find((e) => /campaign|new/i.test(e.textContent)); row.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  await H.page.waitForTimeout(SECS * 1000);
  await cdp.send('Page.stopScreencast');
  // the frames written at their own times (a constant 30 fps film, each frame held until the next arrived)
  frames.sort((a, b) => a.t - b.t); const list = [];
  frames.forEach((f, i) => { const n = path.join(FR, String(i).padStart(5, '0') + '.jpg'); fs.writeFileSync(n, Buffer.from(f.d, 'base64')); const d = i + 1 < frames.length ? frames[i + 1].t - f.t : 1 / 30; list.push(`file '${n.replace(/\\/g, '/')}'\nduration ${Math.max(0.001, d).toFixed(4)}`); });
  fs.writeFileSync(path.join(FR, 'list.txt'), list.join('\n') + '\n');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(FR, 'list.txt'), '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '20', path.resolve(OUT)]);
  const gaps = frames.slice(1).map((f, i) => f.t - frames[i].t), press = frames.findIndex((f) => f.t >= t0);
  console.log('film', OUT, '|', frames.length, 'frames over', (frames.at(-1).t - frames[0].t).toFixed(1), 's | press at frame', press, '| longest gap between frames', Math.round(Math.max(...gaps) * 1000), 'ms | frames in', FR);
} finally { await H.close(); }
