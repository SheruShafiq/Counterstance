// Dev-only: the same kill filmed with each ragdoll, side by side, headless on the real GPU: ragdoll.js's verlet one, the engine's (Rapier,
// ?rag=core: js/physworld.js) at the game's gravity (30 m/s², RAG.G) and at Earth's 9.8. One video per kill, the columns in that order.
//   node dev/tools/ragdoll-compare.mjs [--kills heavy,light,air,wall] [--place yard] [--type ronin] [--secs 2.6] [--out dev/look-2026-11-26/rag]
// Prints each run's errors and what the dead cost a frame (ms, mean: the corpses' update, the world's step included).
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { open, ROOT } from '../headless.mjs';

const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const kills = opt('--kills', 'heavy,light,air,wall').split(','), place = opt('--place', 'yard'), type = opt('--type', 'ronin'), secs = +opt('--secs', 2.6);
const outBase = opt('--out', 'dev/look-2026-11-26/rag'), FPS = 30, W = 480, H = 360;
const EXTRA = opt('--q', ''), RUNS0 = [{ name: 'verlet (ragdoll.js)', q: '' }, { name: 'core, 30 m/s²', q: '&rag=core' }, { name: 'core, 9.8 m/s²', q: '&rag=core&ragg=9.8' }];
const RUNS = RUNS0.filter((r, i) => !args.includes('--runs') || opt('--runs', '').split(',').includes(String(i))).map((r) => ({ ...r, q: r.q + EXTRA }));
const tmp = path.join(ROOT, 'dev', 'shots', 'ragcmp'); fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(path.dirname(path.join(ROOT, outBase)), { recursive: true });

for (const kill of kills) {
  const cols = [];
  for (const [ri, run] of RUNS.entries()) {
    const P = await open({ path: '/?gpu=1' + run.q, w: W, h: H, gpu: true });
    try {
      await P.page.evaluate(async () => { await import('/dev/drive.js'); });
      const r = await P.page.evaluate(async ([placeId, kill, type, secs, FPS, label]) => {
        await new Promise((ok) => { const t0 = performance.now(), t = () => ((window.WGPU && WGPU.ready && typeof Phys !== 'undefined') || performance.now() - t0 > 20000 ? ok() : __realTimeout(t, 50)); t(); });
        if (Phys.want) await Phys.load();
        Campaign.start(null, placeId); const render = R.render; R.render = () => {}; __run(3); R.render = render; __run(0.25); await WGPU.still(R);
        Player.setHero('clyde', true); __run(0.2);
        const x0 = Player.x, z0 = Player.z; place(x0, z0, 0); __run(0.3);
        for (const e of Enemies.list) e.dispose(); Enemies.list.length = 0;
        const ex = x0, ez = z0 + 3, e = Enemies.spawn(type, ex, ez, { spawn: 'none' }); e.yaw = Math.PI; e.cooldown = 99; __run(0.3);
        Player.x = x0 - 40; // (the hero out of the shot)
        const cy = e.y, cam = () => { const j = e.J.hip, fz = Math.max(ez + 2.2, j.z), fy = Math.max(cy, Math.min(j.y - 0.6, cy + 4)); __cam([ex + 5, fy + 1.6, fz], [ex, fy + 0.4, fz]); }; // (side-on, following the body as ragdoll-film.mjs does)
        const dir = [0, 1], hit = { heavy: { dmg: 9999, dir, power: 3, kind: 'impact', throw: [0, 7, 16] }, light: { dmg: 9999, dir, power: 1, kind: 'impact' }, air: { dmg: 9999, dir, power: 2, kind: 'impact', throw: [0, 2, 5] }, wall: { dmg: 9999, dir, power: 3, kind: 'impact', throw: [0, 4, 24] } }[kill];
        if (kill === 'air') { e.takeHit({ dmg: 1, dir, power: 2, kind: 'impact', throw: [0, 14, 2] }); __run(0.35); }
        cam(); __run(1 / 60); cam(); __run(1 / 60); e.takeHit(hit);
        let ms = 0, frames = 0, stepMs = 0; const u0 = Enemies.updateCorpses.bind(Enemies);
        Enemies.updateCorpses = function (dt) { const a = performance.now(); u0(dt); ms += performance.now() - a; frames++; stepMs += Phys.steps ? Phys.stepMs : 0; };
        const shots = [], n = Math.round(secs * FPS);
        for (let i = 0; i < n; i++) { __run(1 / FPS); cam(); shots.push(await WGPU.still(R)); }
        Enemies.updateCorpses = u0;
        const rag = e.rag; const J = e.J; return { fast: rag && rag.fast != null ? +rag.fast.toFixed(3) : null, hip: [J.hip.x, J.hip.y, J.hip.z].map((v) => +v.toFixed(2)), shots, ms: frames ? ms / frames : 0, stepMs: frames ? stepMs / frames : 0, kind: rag && rag.core ? 'core' : 'verlet', asleep: !!(rag && rag.asleep), errs: window.__errs || [] };
      }, [place, kill, type, secs, FPS, run.name]);
      const dir = path.join(tmp, `${kill}-${ri}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
      r.shots.forEach((s, i) => fs.writeFileSync(path.join(dir, `${String(i).padStart(4, '0')}.png`), Buffer.from(s.split(',')[1], 'base64')));
      cols.push({ dir, name: run.name });
      console.log(kill, run.name, `(${r.kind})`, 'dead ms/frame', r.ms.toFixed(3), '(the step', r.stepMs.toFixed(3) + ')', 'asleep', r.asleep, 'hips at the end', r.hip, 'fastest point at the end', r.fast, 'm/s');
      const errs = [...P.errs, ...r.errs]; if (errs.length) console.log('  errors', JSON.stringify(errs.slice(0, 3)).slice(0, 600));
    } finally { await P.close(); }
  }
  // the columns side by side, each named
  const font = 'C\\:/Windows/Fonts/arial.ttf', ins = cols.flatMap((c) => ['-framerate', String(FPS), '-i', path.join(c.dir, '%04d.png')]);
  const lab = cols.map((c, i) => `[${i}:v]drawtext=fontfile='${font}':text='${c.name.replace(/[:']/g, '')}':x=8:y=8:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.5[v${i}]`).join(';');
  const out = path.join(ROOT, `${outBase}-${kill}.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...ins, '-filter_complex', cols.length > 1 ? `${lab};${cols.map((_, i) => `[v${i}]`).join('')}hstack=inputs=${cols.length}[o]` : lab.replace('[v0]', '[o]'), '-map', '[o]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', out]);
  console.log(out);
}
