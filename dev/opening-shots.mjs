// Dev-only: stills of the opening, New Game to the window (the fall onto Tombaugh, then Pod Row and the two windows), at any second and
// any size, headless on the WebGPU renderer. For a target picture's base and for showing the game beside its target (CLAUDE.md, "Judged
// by play, after a second eye"). Each still is from a fresh start of the scene, all in one page call (dev/fall-shots.mjs found why:
// a second still of one build came out black, and between calls the page's own loop runs the story on).
//   node dev/opening-shots.mjs <out dir> <t1,t2,...> [width] [height] [--mine=path,path] [--q=a=1&b=2]
// t is the scene's own clock in seconds: the fall is 0 to Fall.T (17), and from there the camera stands in the street between the two
// windows (the choice shows from then on; a still has the 3D only, not the page's text). Other sessions' uncommitted files in the shared
// folder are served as main has them (the game as it ships), except --mine (your own unfinished work).
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { open, ROOT } from './headless.mjs';

const args = process.argv.slice(2), mine = new Set(((args.find((a) => a.startsWith('--mine=')) || '').slice(7)).split(',').filter(Boolean)), pos = args.filter((a) => !a.startsWith('--'));
const OUT = pos[0] || 'dev/shots', TIMES = (pos[1] || '').split(',').filter(Boolean).map(Number), W = +(pos[2] || 1280), Hh = +(pos[3] || 720);
fs.mkdirSync(OUT, { recursive: true });
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28 }).toString();
const HEAD = {}; for (const f of git('diff', '--name-only', '--', 'js', 'index.html').split('\n').filter(Boolean)) if (!mine.has(f)) HEAD[f] = git('show', 'HEAD:' + f);
const Q = (args.find((a) => a.startsWith('--q=')) || '').slice(4), H = await open({ path: '/' + (Q ? '?' + Q : ''), w: W, h: Hh, gpu: true }); // (--q=win=2: the page's own switches)
try {
  await H.page.route('**/*', (r) => { const k = new URL(r.request().url()).pathname.replace(/^\//, ''); if (HEAD[k] != null) return r.fulfill({ status: 200, contentType: k.endsWith('.html') ? 'text/html' : 'text/javascript', body: HEAD[k] }); return r.continue(); });
  await H.page.reload(); await H.page.waitForFunction(() => typeof Game !== 'undefined' && window.WGPU && WGPU.ready, null, { timeout: 180000 });
  const shots = await H.page.evaluate(async ({ TIMES }) => {
    await import('/dev/drive.js'); await new Promise((res) => { const t0 = performance.now(), t = () => (typeof CastFigure !== 'undefined' && typeof Prologue !== 'undefined' && Input.binds || performance.now() - t0 > 30000 ? res() : __realTimeout(t, 100)); t(); });
    window.__descent = true; Settings.set('storyPrologue', true); let M = null;
    const fresh = () => { Prologue.start(); __run(0.05); M = Prologue.M; M.f.dv.warm = false; Descent.tick(M, 0, 1 / 60); R.render(); WGPU.Fall.capturePod(M); };
    const frame = () => { const c = Cam.cine, cam = R.camera; cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll || 0); cam.fov = Settings.get('fov') + c.fovAdd; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); R.render(); R.render(); return WGPU.still(R); };
    const shoot = async (t) => { fresh(); const T = Descent.T;
      if (t < T) { M.t = t; Descent.tick(M, t, 1 / 60); if (t > 16) Descent.tickStreet(M, t); }
      else { M.f.dv.ready = true; M.t = T - 1 / 60; Descent.tick(M, M.t, 1 / 60); for (let i = 0, n = Math.max(30, Math.round((t - T) * 60)); i < n; i++) { M.t += 1 / 60; M.def.tick(M, 1 / 60, Prologue); } } // (the scene's own tick: the fall ends, the windows' move and its easing settle)
      return frame(); };
    const out = []; for (const t of TIMES) out.push(['open-' + String(t).padStart(4, '0').replace('.', '_'), await shoot(t)]);
    return { out, T: Descent.T, errs: (window.__errs || []).slice(0, 3) };
  }, { TIMES });
  for (const [n, png] of shots.out) fs.writeFileSync(path.join(OUT, n + '.png'), Buffer.from(png.split(',')[1], 'base64'));
  console.log('wrote', shots.out.length, 'stills at', W + 'x' + Hh, 'to', OUT, '| the fall is', shots.T, 's | pinned to main:', Object.keys(HEAD).length, 'files | errors', JSON.stringify(shots.errs));
} finally { await H.close(); }
