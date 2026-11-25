#!/usr/bin/env node
// Dev-only: a move filmed frame by frame on WebGPU, headless, for checking animation the way an animator does: one frame at a time
// from fixed cameras, then the arcs and the spacing. Not a grid of shots: every frame is its own picture, so a pop, a hitch, a hand
// off the gun or a foot that slides is seen on the frame it happens.
//   node dev/tools/anim-film.mjs <scene.js> [--out dir] [--size 640x400] [--fps 30] [--cams game,side,front] [--from 0] [--to 99]
//                                [--arg k=v ...] [--stride 1]
// The scene is a page-side module (dev/film/*.js) that sets `window.FilmScene = { setup(args), step(i, dt), cams(), tracks() }`:
//   setup(args)   builds the moment (a place, the hero, who he fights) and starts the move; async
//   step(i, dt)   advances the game one frame of film (dt s of game time; it may run the sim in smaller steps) and returns
//                 { label, done }: the label is written on the frame (the phase, a key's name)
//   cams()        { name: { pos: [x,y,z], look: [x,y,z], fov? } } for this frame; 'game' (the player's own camera) needs no entry
//   tracks()      { name: [x,y,z] } the points whose arcs are drawn (the muzzle, the butt, the hands, the head, the hips, the feet)
// Writes <out>/<cam>/f000.png ... (the label and the frame's number and time on each), <out>/data.json (every frame's tracks in
// the world and on each camera's screen, and their speed), <out>/arcs_<cam>.png (one frame with every track's path over it, a
// dot a frame: dots far apart are fast, bunched are slow, the classic spacing chart), and prints the spacing table per track.
import fs from 'fs';
import path from 'path';
import { open, ROOT } from '../headless.mjs';

const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const scene = args.find((a, i) => !a.startsWith('--') && (i === 0 || !args[i - 1].startsWith('--')));
if (!scene) { console.error('usage: node dev/tools/anim-film.mjs <scene.js> [--out dir] [--size WxH] [--fps 30] [--cams game,side]'); process.exit(2); }
const [W, H] = opt('--size', '640x400').split('x').map(Number), FPS = +opt('--fps', 30), cams = opt('--cams', 'game,side').split(','), stride = +opt('--stride', 1);
const from = +opt('--from', 0), to = +opt('--to', 999);
const out = path.resolve(opt('--out', path.join(ROOT, 'dev', 'shots', 'film', path.basename(scene, '.js'))));
const SARGS = {}; args.forEach((a, i) => { if (a === '--arg') { const [k, ...v] = args[i + 1].split('='); const val = v.join('='); SARGS[k] = val !== '' && !isNaN(+val) ? +val : val; } });
fs.mkdirSync(out, { recursive: true }); for (const c of cams) fs.mkdirSync(path.join(out, c), { recursive: true });
const rel = '/' + path.relative(ROOT, path.resolve(scene)).replace(/\\/g, '/');

const P = await open({ path: '/?gpu=1', w: W, h: H, gpu: true });
const frames = [];
try {
  await P.page.evaluate(async () => { await import('/dev/drive.js'); });
  await P.page.evaluate(async ([rel, A]) => {
    await new Promise((ok) => { const t0 = performance.now(), t = () => (WGPU.ready || performance.now() - t0 > 15000 ? ok() : __realTimeout(t, 50)); t(); });
    await import(rel);
    // a still from any camera: R.camera moved there for the one picture, then put back (the game's own camera is left to the game)
    window.__filmStill = async (c) => {
      const cam = R.camera, keep = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov };
      if (c) { cam.position.set(...c.pos); cam.lookAt(new THREE.Vector3(...c.look)); if (c.fov) cam.fov = c.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
      // a new frame for three's nodes: its passes draw once a frame, so a second camera in the same frame got the first one's picture
      const nf = R.renderer._nodes && R.renderer._nodes.nodeFrame; if (nf) { nf.update(); R.renderer.info.frame = nf.frameId; }
      const shot = await WGPU.still(R), proj = {};
      const tr = FilmScene.tracks ? FilmScene.tracks() : {};
      for (const k in tr) { const v = new THREE.Vector3(...tr[k]).project(cam); proj[k] = [(v.x + 1) / 2, (1 - v.y) / 2, v.z]; }
      if (c) { cam.position.copy(keep.p); cam.quaternion.copy(keep.q); cam.fov = keep.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
      return { shot, proj, tracks: tr };
    };
    await FilmScene.setup(A);
  }, [rel, SARGS]);
  for (let i = 0; i < 999; i++) {
    const st = await P.page.evaluate(([i, dt]) => FilmScene.step(i, dt), [i, 1 / FPS]);
    if (i >= from && i <= to && (i - from) % stride === 0) {
      const f = { i, t: +(i / FPS).toFixed(4), label: st.label || '', cams: {} };
      for (const c of cams) {
        // (a scene may change the look for its stills only: preStill / postStill, e.g. the playblast's plain materials)
        const r = await P.page.evaluate(async ([c]) => { if (FilmScene.preStill) FilmScene.preStill(); try { R.render(); const cs = FilmScene.cams ? FilmScene.cams() : {}; return await __filmStill(c === 'game' ? null : cs[c]); } finally { if (FilmScene.postStill) FilmScene.postStill(); } }, [c]);
        f.cams[c] = r.proj; f.tracks = r.tracks;
        // the frame's number, time and label written on it (in a page canvas: the browser has one)
        // --marks: this frame's tracked points drawn on it (a ring each, its name's first letters), the gun as a line butt → muzzle
        const png = await P.page.evaluate(async ([src, txt, proj, marks]) => {
          const im = new Image(); im.src = src; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
          if (marks) {
            const COL = ['#ff4a4a', '#ffd23a', '#4aff8a', '#4aa8ff', '#ff4af5', '#ffffff', '#ff9a3a', '#3affff'], at = (k) => proj[k] && [proj[k][0] * cv.width, proj[k][1] * cv.height];
            const hd = at('head'), gz = at('gaze'); if (hd && gz) { g.strokeStyle = '#ff4af5'; g.lineWidth = 2; g.beginPath(); g.moveTo(hd[0], hd[1]); g.lineTo(gz[0], gz[1]); g.stroke(); } // (where he's looking)
            const b = at('butt'), m = at('muzzle'); if (b && m) { g.strokeStyle = 'rgba(255,240,120,0.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(m[0], m[1]); g.stroke(); }
            Object.keys(proj).forEach((k, j) => { const p = at(k); if (!p || proj[k][2] > 1) return; g.strokeStyle = COL[j % COL.length]; g.fillStyle = COL[j % COL.length]; g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], 4, 0, Math.PI * 2); g.stroke(); g.font = '10px monospace'; g.fillText(k.slice(0, 3), p[0] + 5, p[1] - 4); });
          }
          g.font = '14px monospace'; g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, cv.width, 22); g.fillStyle = '#fff'; g.fillText(txt, 8, 16); return cv.toDataURL('image/png');
        }, [r.shot, `${c} f${String(i).padStart(3, '0')} t=${(i / FPS).toFixed(3)}s ${st.label || ''}`, r.proj, args.includes('--marks')]);
        fs.writeFileSync(path.join(out, c, `f${String(i).padStart(3, '0')}.png`), Buffer.from(png.split(',')[1], 'base64'));
      }
      frames.push(f);
    }
    if (st.done) break;
  }
  const errs = [...P.errs, ...(await P.page.evaluate(() => window.__errs || []))]; if (errs.length) console.log('errors', JSON.stringify(errs.slice(0, 5)).slice(0, 800));
  fs.writeFileSync(path.join(out, 'data.json'), JSON.stringify({ fps: FPS, frames }, null, 0));
  // the arcs: every track's path over one frame (the one named by --arcs-on, else the middle), a dot a frame, a ring on every 5th
  const on = +opt('--arcs-on', frames.length ? frames[Math.floor(frames.length / 2)].i : 0);
  const COL = ['#ff4a4a', '#ffd23a', '#4aff8a', '#4aa8ff', '#ff4af5', '#ffffff', '#ff9a3a', '#3affff'];
  for (const c of cams) {
    const bg = path.join(out, c, `f${String(on).padStart(3, '0')}.png`); if (!fs.existsSync(bg)) continue;
    const names = Object.keys(frames[0]?.cams[c] || {});
    const series = names.map((n) => frames.map((f) => f.cams[c][n]));
    const png = await P.page.evaluate(async ([src, names, series, COL]) => {
      const im = new Image(); im.src = src; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d');
      g.globalAlpha = 0.45; g.drawImage(im, 0, 0); g.globalAlpha = 1;
      names.forEach((n, j) => {
        const s = series[j], col = COL[j % COL.length]; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1;
        g.beginPath(); s.forEach((p, k) => { const x = p[0] * cv.width, y = p[1] * cv.height; if (k) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
        s.forEach((p, k) => { const x = p[0] * cv.width, y = p[1] * cv.height; g.beginPath(); g.arc(x, y, k % 5 === 0 ? 3.2 : 1.8, 0, Math.PI * 2); if (k % 5 === 0) g.stroke(); else g.fill(); });
        g.font = '12px monospace'; g.fillText(n, 8, 40 + j * 15);
      });
      return cv.toDataURL('image/png');
    }, [fs.readFileSync(bg).toString('base64').replace(/^/, 'data:image/png;base64,'), names, series, COL]);
    fs.writeFileSync(path.join(out, `arcs_${c}.png`), Buffer.from(png.split(',')[1], 'base64'));
  }
} finally { await P.close(); }
// the spacing table: each track's speed per frame (m/s, from the world positions), so a jump in speed (a pop) or a dead stop shows
const names = Object.keys(frames[0]?.tracks || {});
const rows = [['f', 't', 'label', ...names].join('\t')];
for (let k = 0; k < frames.length; k++) {
  const f = frames[k], p = frames[k - 1];
  rows.push([f.i, f.t.toFixed(3), f.label.slice(0, 14), ...names.map((n) => p ? (Math.hypot(...f.tracks[n].map((v, j) => v - p.tracks[n][j])) / (f.t - p.t)).toFixed(1) : '-')].join('\t'));
}
fs.writeFileSync(path.join(out, 'spacing.tsv'), rows.join('\n'));
console.log(rows.join('\n')); console.log('frames in', out);
