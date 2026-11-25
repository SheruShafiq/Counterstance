// Dev-only: stills of the fall onto Tombaugh (js/webgpu/fall.js) on the WebGPU renderer, headless, each from a fresh build of the memory
// (after the first still of a run, the next came out black, cause not found: 2026-11-23), all in one call (between calls the page's own
// loop ran the story on), and free cameras anywhere on the map.
//   node dev/fall-shots.mjs <out dir> <t1,t2,...> ["name=x,y,z>lx,ly,lz;..."] [--mine=path,path]
// Free cameras are in the map's metres (x east, z south, y above the town's datum), looking at the second point. Other sessions'
// uncommitted files in the shared folder are served as main has them (the game as it ships), except --mine (your own unfinished work).
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { open, ROOT } from './headless.mjs';

const args = process.argv.slice(2), mine = new Set(((args.find((a) => a.startsWith('--mine=')) || '').slice(7)).split(',').filter(Boolean)), pos = args.filter((a) => !a.startsWith('--'));
const OUT = pos[0] || 'dev/shots', TIMES = (pos[1] || '').split(',').filter(Boolean).map(Number);
const FREE = (pos[2] || '').split(';').filter(Boolean).map((s) => { const [n, r] = s.split('='), [p, l] = r.split('>'); return { n, p: p.split(',').map(Number), l: l.split(',').map(Number) }; });
fs.mkdirSync(OUT, { recursive: true });
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28 }).toString();
const HEAD = {}; for (const f of git('diff', '--name-only', '--', 'js', 'index.html').split('\n').filter(Boolean)) if (!mine.has(f)) HEAD[f] = git('show', 'HEAD:' + f);
const H = await open({ path: '/?gpu=1', w: 1280, h: 720, gpu: true });
try {
  await H.page.route('**/*', (r) => { const k = new URL(r.request().url()).pathname.replace(/^\//, ''); if (HEAD[k] != null) return r.fulfill({ status: 200, contentType: k.endsWith('.html') ? 'text/html' : 'text/javascript', body: HEAD[k] }); return r.continue(); });
  await H.page.reload(); await H.page.waitForFunction(() => typeof Game !== 'undefined' && window.WGPU && WGPU.ready, null, { timeout: 120000 });
  const shots = await H.page.evaluate(async ({ TIMES, FREE }) => {
    await import('/dev/drive.js'); await new Promise((res) => { const t0 = performance.now(), t = () => (typeof CastFigure !== 'undefined' && typeof Prologue !== 'undefined' && Input.binds || performance.now() - t0 > 30000 ? res() : __realTimeout(t, 50)); t(); });
    window.__descent = true; Settings.set('storyPrologue', true); let M = null;
    const fresh = () => { Prologue.start(); __run(0.05); M = Prologue.M; M.f.dv.warm = false; Descent.tick(M, 0, 1 / 60); R.render(); WGPU.Fall.capturePod(M); };
    const shoot = async (t, free) => { fresh(); M.t = t; Descent.tick(M, t, 1 / 60); if (t > 16) Descent.tickStreet(M, t); const c = Cam.cine, cam = R.camera;
      if (free) { const [ax, az] = WGPU.Fall.toSet(free.p[0], free.p[2]), [bx, bz] = WGPU.Fall.toSet(free.l[0], free.l[2]); cam.position.set(M.O.x + ax, M.O.y + free.p[1], M.O.z + az); cam.up.set(0, 1, 0); cam.lookAt(M.O.x + bx, M.O.y + free.l[1], M.O.z + bz); cam.fov = 50; cam.far = 5.2e5; cam.near = 1; }
      else { cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll || 0); cam.fov = Settings.get('fov') + c.fovAdd; }
      cam.updateProjectionMatrix(); cam.updateMatrixWorld(); R.render(); R.render(); return WGPU.still(R); };
    const out = []; for (const t of TIMES) out.push(['fall-' + String(t).replace('.', '_'), await shoot(t)]); for (const f of FREE) out.push(['free-' + f.n, await shoot(9, f)]);
    return { out, errs: (window.__errs || []).slice(0, 3) };
  }, { TIMES, FREE });
  for (const [n, png] of shots.out) fs.writeFileSync(path.join(OUT, n + '.png'), Buffer.from(png.split(',')[1], 'base64'));
  console.log('wrote', shots.out.length, 'stills to', OUT, '| pinned to main:', Object.keys(HEAD).length, 'files | errors', JSON.stringify(shots.errs));
} finally { await H.close(); }
