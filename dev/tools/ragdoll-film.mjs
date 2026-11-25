// Dev-only: a killed body filmed, headless: a row of stills per kill, for judging the dead's fall beside what was there before.
//   node dev/tools/ragdoll-film.mjs <out.png> [--rev <git rev>] [--gl] [--place yard] [--kills heavy,light,air,wall] [--type ronin]
// --rev: js/bodies.js and index.html as they were at that commit (the body before ragdoll.js). --gl: WebGL (default: WebGPU, ?gpu=1).
// Kills: heavy (a big throw), light (a kill with no throw: it crumples), air (launched, then killed in the air), wall (thrown into the
// nearest wall). Prints the page's errors and what the corpses cost a frame (ms, mean over the run).
import fs from 'fs';
import { execFileSync } from 'child_process';
import { open, ROOT } from '../headless.mjs';

const args = process.argv.slice(2), out = args.find((a) => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--')) || 'dev/shots/ragdoll-film.png';
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const rev = opt('--rev', null), place = opt('--place', 'yard'), kills = opt('--kills', 'heavy,light,air').split(','), type = opt('--type', 'ronin'), gl = args.includes('--gl');
const TIMES = [0, 0.12, 0.3, 0.55, 0.9, 2.2], W = 400, H = 260, rows = [];

for (const kill of kills) {
  const P = await open({ path: gl ? '/?gl=1' : '/?gpu=1', w: W, h: H, gpu: !gl });
  try {
    if (rev) {
      for (const f of ['js/bodies.js', 'index.html']) { const src = execFileSync('git', ['show', `${rev}:${f}`], { cwd: ROOT }).toString(); await P.page.route((u) => new URL(u).pathname === '/' + f || (f === 'index.html' && new URL(u).pathname === '/'), (r) => r.fulfill({ body: src, contentType: f.endsWith('.js') ? 'text/javascript' : 'text/html' })); }
      await P.page.reload(); await P.page.waitForFunction(() => typeof Game !== 'undefined' && typeof Campaign !== 'undefined', null, { timeout: 60000 });
    }
    await P.page.evaluate(async () => { await import('/dev/drive.js'); });
    const row = await P.page.evaluate(async ([placeId, kill, type, TIMES, W, H, gl]) => {
      if (!gl) await new Promise((ok) => { const t0 = performance.now(), t = () => (window.WGPU && WGPU.ready || performance.now() - t0 > 15000 ? ok() : __realTimeout(t, 50)); t(); });
      Campaign.start(null, placeId); const render = R.render; R.render = () => {}; __run(3); R.render = render; __run(0.25); if (!gl) await WGPU.still(R);
      Player.setHero('clyde', true); __run(0.2);
      const x0 = Player.x, z0 = Player.z; place(x0, z0, 0); __run(0.3);
      for (const e of Enemies.list) e.dispose(); Enemies.list.length = 0;
      const ex = x0, ez = z0 + 3, e = Enemies.spawn(type, ex, ez, { spawn: 'none' }); e.yaw = Math.PI; e.cooldown = 99; __run(0.3);
      // the camera side-on to the blow (it goes +z, away from the hero)
      const cy = e.y, cam = () => { const j = e.J.hip, fx = ex, fz = Math.max(ez + 2.2, j.z), fy = Math.max(cy, Math.min(j.y - 0.6, cy + 4)); __cam([fx + 7.5, fy + 1.8, fz], [fx, fy + 0.6, fz]); };
      const dir = [0, 1], hit = { heavy: { dmg: 9999, dir, power: 3, kind: 'impact', throw: [0, 7, 16] }, light: { dmg: 9999, dir, power: 1, kind: 'impact' }, air: { dmg: 9999, dir, power: 2, kind: 'impact', throw: [0, 2, 5] }, wall: { dmg: 9999, dir, power: 3, kind: 'impact', throw: [0, 4, 24] } }[kill];
      if (kill === 'air') { e.takeHit({ dmg: 1, dir, power: 2, kind: 'impact', throw: [0, 14, 2] }); __run(0.35); }
      const cv = document.createElement('canvas'); cv.width = W * TIMES.length; cv.height = H; const g = cv.getContext('2d'); g.font = '14px sans-serif'; g.fillStyle = '#fff';
      const shot = async (col, label) => { cam(); let src; if (gl) { R.render(); src = R.renderer.domElement.toDataURL('image/png'); } else src = await WGPU.still(R); const im = new Image(); im.src = src; await im.decode(); g.drawImage(im, col * W, 0, W, H); g.fillText(label, col * W + 6, 16); };
      cam(); __run(1 / 60); cam(); __run(1 / 60); e.takeHit(hit); __run(1 / 60);
      let t = 0, ms = 0, frames = 0; const u0 = Enemies.updateCorpses.bind(Enemies);
      Enemies.updateCorpses = function (dt) { const a = performance.now(); u0(dt); ms += performance.now() - a; frames++; };
      for (let i = 0; i < TIMES.length; i++) { if (TIMES[i] > t) { __run(TIMES[i] - t); t = TIMES[i]; } await shot(i, `${kill} t=${t.toFixed(2)}`); }
      Enemies.updateCorpses = u0;
      const c = Enemies.corpses[Enemies.corpses.length - 1]; let sleptAt = null; for (let k = 0; k < 120 && c; k++) { if (c.still || c.e?.rag?.asleep) { sleptAt = t; break; } __run(0.1); t += 0.1; }
      return { png: cv.toDataURL('image/png'), ms: frames ? ms / frames : 0, asleep: sleptAt, errs: window.__errs || [] };
    }, [place, kill, type, TIMES, W, H, gl]);
    rows.push(row.png); console.log(kill, 'corpses ms/frame', row.ms.toFixed(3), 'asleep at (s)', row.asleep);
    const errs = [...P.errs, ...row.errs]; if (errs.length) console.log(kill, 'errors', JSON.stringify(errs.slice(0, 3)).slice(0, 600));
  } finally { await P.close(); }
}
const P = await open({ path: '/', w: 200, h: 200 });
try {
  const png = await P.page.evaluate(async ([rows, w, H]) => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = H * rows.length; const g = cv.getContext('2d');
    for (let i = 0; i < rows.length; i++) { const im = new Image(); im.src = rows[i]; await im.decode(); g.drawImage(im, 0, i * H); }
    return cv.toDataURL('image/png');
  }, [rows, W * TIMES.length, H]);
  fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64')); console.log(out);
} finally { await P.close(); }
