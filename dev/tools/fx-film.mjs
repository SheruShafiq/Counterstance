// Dev-only: the fight's effects filmed on WebGPU, headless, a row of stills per move, for judging a change beside what was there before.
//   node dev/tools/fx-film.mjs <out.png> [--rev <git rev>] [--place yard] [--moves a,b] [--wide]
// --rev: js/webgpu/fx.js and screen.js as they were at that commit (everything else as on disk). Moves: jumpCharge, sprintCharge, dive,
// release, releaseWide, gatherClose, kagura, thunder, star, slam (the Gigaflare's ground blow: scar, crater, blast). Each runs in a
// fresh place so a long Counter never cuts the next one off. Prints the page's errors.
import fs from 'fs';
import { execFileSync } from 'child_process';
import { open, ROOT } from '../headless.mjs';

const args = process.argv.slice(2), out = args.find((a) => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--')) || 'dev/shots/fx-film.png';
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const rev = opt('--rev', null), place = opt('--place', 'yard'), moves = opt('--moves', 'jumpCharge,sprintCharge,dive,release,kagura,thunder,star').split(',');

const MOVES = {
  jumpCharge: { steps: [['hold', 'Space', 0.45], ['shot'], ['wait', 0.45], ['shot'], ['up', 'Space', 0.05], ['shot'], ['wait', 0.15], ['shot']] },
  sprintCharge: { steps: [['hold', 'KeyW', 0.2], ['tap', 'ShiftLeft', 0.4], ['hold', 'ShiftLeft', 0.5], ['shot'], ['wait', 0.5], ['shot'], ['up', 'ShiftLeft', 0.06], ['shot'], ['wait', 0.18], ['shot'], ['up', 'KeyW', 0]] },
  dive: { steps: [['tap', 'Space', 0.22], ['hold', 'KeyC', 0.3], ['shot'], ['land'], ['wait', 0.03], ['shot'], ['wait', 0.12], ['shot'], ['wait', 0.25], ['shot'], ['up', 'KeyC', 0]] },
  gatherClose: { steps: [['debt', 14], ['hold', 'KeyE', 0.3], ['shot'], ['wait', 0.3], ['shot'], ['wait', 0.3], ['shot'], ['up', 'KeyE', 0.2], ['shot']] },
  release: { far: 1, steps: [['debt', 8], ['hold', 'KeyE', 0.35], ['shot'], ['wait', 0.6], ['shot'], ['up', 'KeyE', 0.15], ['shot'], ['wait', 0.4], ['shot']] },
  releaseWide: { far: 2, steps: [['debt', 8], ['hold', 'KeyE', 0.35], ['shot'], ['wait', 0.3], ['shot'], ['wait', 0.3], ['shot'], ['up', 'KeyE', 0.15], ['shot']] },
  kagura: { far: 1, steps: [['debt', 14], ['hold', 'KeyE', 0.5], ['shot'], ['up', 'KeyE', 0.3], ['tap', 'Mouse0', 0.12], ['shot'], ['tap', 'Mouse0', 0.15], ['shot'], ['wait', 0.4], ['shot']] },
  thunder: { far: 1, steps: [['debt', 18], ['hold', 'KeyE', 0.5], ['shot'], ['wait', 0.6], ['shot'], ['up', 'KeyE', 0.4], ['shot'], ['wait', 0.5], ['shot']] },
  star: { far: 1, steps: [['debt', 26], ['hold', 'KeyE', 0.4], ['shot'], ['wait', 0.7], ['shot'], ['up', 'KeyE', 0.25], ['shot'], ['wait', 0.5], ['shot']] },
  slam: { far: 3, steps: [['slam'], ['wait', 0.06], ['shot'], ['wait', 0.24], ['shot'], ['wait', 0.7], ['shot'], ['wait', 2], ['shot']] },
};

const W = 480, H = 300, sheet = { rows: [] };
for (const name of moves) {
  const M = MOVES[name]; if (!M) { console.log('no move', name); continue; }
  const P = await open({ path: '/?gpu=1', w: W, h: H, gpu: true });
  try {
    if (rev) {
      for (const f of ['js/webgpu/fx.js', 'js/webgpu/screen.js']) { const src = execFileSync('git', ['show', `${rev}:${f}`], { cwd: ROOT }).toString(); await P.page.route('**/' + f, (r) => r.fulfill({ body: src, contentType: 'text/javascript' })); }
      await P.page.reload(); await P.page.waitForFunction(() => typeof Game !== 'undefined' && typeof Campaign !== 'undefined' && window.WGPU, null, { timeout: 60000 });
    }
    await P.page.evaluate(async () => { await import('/dev/drive.js'); });
    const row = await P.page.evaluate(async ([placeId, name, M, W, H]) => {
      await new Promise((ok) => { const t0 = performance.now(), t = () => (WGPU.ready || performance.now() - t0 > 15000 ? ok() : __realTimeout(t, 50)); t(); });
      Campaign.start(null, placeId); const render = R.render; R.render = () => {}; __run(3); R.render = render; __run(0.25); await WGPU.still(R);
      Player.setHero('vee', true); __run(0.3);
      const x0 = Player.x, z0 = Player.z - 6; place(x0, z0, 0); Player.yaw = Math.PI * 0.75; __run(0.6);
      const k = [0.8, 1.7, 5, 1.3][M.far || 0], sx = Player.x, sz = Player.z, sy = Player.y;
      const cam = () => { const fx = M.far === 3 ? sx : Player.x, fz = M.far === 3 ? sz - 7 : Player.z, fy = M.far === 3 ? World.groundAt(fx, fz, sy + 5) : Player.y; __cam([fx + 3.2 * k, fy + 1.5 * k + (M.far === 3 ? 1.2 : 0), fz + 3.6 * k], [fx, fy + (M.far === 3 ? 0.6 : 1), fz]); };
      cam(); __run(0.1);
      const cv = document.createElement('canvas'); cv.width = W * 4; cv.height = H; const g = cv.getContext('2d'); g.font = '15px sans-serif'; g.fillStyle = '#fff';
      let col = 0, t = 0;
      for (const [op, a, b] of M.steps) {
        if (op === 'debt') Combat.debt = a;
        else if (op === 'hold') { hold(a, true); __run(b); t += b; }
        else if (op === 'up') { hold(a, false); if (b) { __run(b); t += b; } }
        else if (op === 'tap') { tap(a); __run(b); t += b; }
        else if (op === 'wait') { __run(a); t += a; }
        else if (op === 'land') { let n = 0; while (!Player.onGround && n++ < 180) { __run(1 / 60); t += 1 / 60; } }
        else if (op === 'slam') { const x = sx, z = sz - 7, y = World.groundAt(x, z, sy + 5); R.actors.visible = false;
          FX.ring(x, y + 0.06, z, 0.5, 5, { color: '#ffd28a', life: 0.9, thick: 0.22, ground: true }); FX.shockwave(x, y + 1, z, 1, 1.2); FX.glow(x, y + 1, z, 4, '#ffd28a', 0.3);
          for (let i = 0; i < 26; i++) { const an = i / 26 * Math.PI * 2, s = 4 + Math.random() * 5; FX.spark(x + Math.cos(an) * 1.2, y + 0.3, z + Math.sin(an) * 1.2, Math.cos(an) * s, 2 + Math.random() * 4, Math.sin(an) * s, { color: '#ffd28a', life: 0.5 }); }
          FX.dust(x, y + 0.05, z, 24, { speed: 6, size: [0.5, 1.2], life: [0.8, 1.6] });
          Impact.hit(800, 'disc', [x, y, z], [0, 1]); Destruct.crater(x, y, z, 2.6); Breakables.blast(x, y, z, 5, 8); if (TownStructure.active) TownStructure.hit(x, y + 1, z, 4, 10); }
        else if (op === 'shot') { cam(); __run(1 / 60); const im = new Image(); im.src = await WGPU.still(R); await im.decode(); g.drawImage(im, col * W, 0, W, H); g.fillText(`${name} ${Player.state} t=${t.toFixed(2)}`, col * W + 8, 18); col++; }
      }
      return cv.toDataURL('image/png');
    }, [place, name, M, W, H]);
    sheet.rows.push(row);
    const errs = [...P.errs, ...(await P.page.evaluate(() => __errs))]; if (errs.length) console.log(name, 'errors', JSON.stringify(errs.slice(0, 3)).slice(0, 400));
  } finally { await P.close(); }
}
// the rows stacked into one picture (in a page: the browser has the canvas)
const P = await open({ path: '/', w: 200, h: 200 });
try {
  const png = await P.page.evaluate(async ([rows, W, H]) => {
    const cv = document.createElement('canvas'); cv.width = W * 4; cv.height = H * rows.length; const g = cv.getContext('2d');
    for (let i = 0; i < rows.length; i++) { const im = new Image(); im.src = rows[i]; await im.decode(); g.drawImage(im, 0, i * H); }
    return cv.toDataURL('image/png');
  }, [sheet.rows, W, H]);
  fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64')); console.log(out);
} finally { await P.close(); }
