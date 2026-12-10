// A hero standing in the model viewer (js/viewer.js) on the RTX 4090, the motion held, photographed from set views on the grey sheet:
// the before and after of a change to a body, a material or the hair, compared pixel for pixel (2026-12-10, the Try options cleanup).
//   node dev/tools/viewer-still.mjs <out dir> [hero=vee|clyde,...] [views=0,1,2,4] [frames=150 (settling, stepped)]
// env BASE=<commit>: every js file that differs from HEAD in the folder is served from that commit instead (a change's before; untouched
// files are the same either way). Writes <out>/<hero>_v<view>.png and prints the page's errors. Compare two runs with
//   node dev/tools/viewer-still.mjs --cmp <dirA> <dirB>   (per image: identical, or how many pixels differ and by how much at most)
import { open, ROOT, SOFTWARE } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const argv = process.argv.slice(2);
if (argv[0] === '--cmp') {
  const [A, B] = argv.slice(1); let bad = 0;
  // (the pixels through Python's PIL, the repo's image tool: dev/.venv or the system's)
  const py = ['dev/.venv/Scripts/python.exe', 'dev/.venv/bin/python'].map((p) => path.join(ROOT, p)).find((p) => fs.existsSync(p)) || 'python';
  const PIX = 'import sys\nfrom PIL import Image, ImageChops\na,b=[Image.open(p).convert("RGB") for p in sys.argv[1:3]]\nd=ImageChops.difference(a,b).convert("L")\nh=d.histogram()\nprint(sum(h[1:]), max([i for i,v in enumerate(h) if v] or [0]), a.width*a.height)';
  for (const f of fs.readdirSync(A).filter((f) => f.endsWith('.png')).sort()) {
    const a = fs.readFileSync(path.join(A, f)), b = fs.existsSync(path.join(B, f)) ? fs.readFileSync(path.join(B, f)) : null;
    if (!b) { console.log(f, 'missing in', B); bad++; continue; }
    if (a.equals(b)) { console.log(f.padEnd(16), 'identical'); continue; }
    const [n, mx, all] = execFileSync(py, ['-c', PIX, path.join(A, f), path.join(B, f)]).toString().trim().split(' ').map(Number);
    if (n) bad++; console.log(f.padEnd(16), n ? `${n} px differ (${(100 * n / all).toFixed(3)}%), at most ${mx}/255 (grey)` : 'identical pixels');
  }
  console.log(bad ? bad + ' differ' : 'all identical'); process.exit(bad ? 1 : 0);
}
if (SOFTWARE) throw Error('A hardware adapter is required');
const out = path.resolve(ROOT, argv[0] || 'scratch/viewer-still'), A = Object.fromEntries(argv.slice(1).map((a) => a.split('=')));
const heroes = (A.hero || 'vee,clyde').split(','), views = (A.views || '0,1,2,4').split(',').map(Number);
fs.mkdirSync(out, { recursive: true });
const H = await open({ path: '/#viewer', w: 800, h: 1200, gpu: true, wait: false }), page = H.page, errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); }); page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
try {
  if (process.env.BASE) {
    const dirty = execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd: ROOT }).toString().split('\n').filter((f) => /^js\/.*\.js$/.test(f));
    const body = new Map(); for (const f of dirty) { try { body.set(f, execFileSync('git', ['show', `${process.env.BASE}:${f}`], { cwd: ROOT, maxBuffer: 3e7 })); } catch (e) { /* new file */ } }
    await page.route((u) => body.has(new URL(u).pathname.slice(1)), (r) => r.fulfill({ body: body.get(new URL(r.request().url()).pathname.slice(1)), contentType: 'text/javascript' }));
    console.log('from', process.env.BASE + ':', [...body.keys()].join(' ') || '-'); await page.reload();
  }
  const cdp = await H.browser.newBrowserCDPSession(); const { gpu } = await cdp.send('SystemInfo.getInfo');
  if (!/RTX 4090/i.test(gpu.devices[0].deviceString)) throw Error('Active 4090 required: ' + gpu.devices[0].deviceString);
  await page.waitForFunction(() => typeof Viewer !== 'undefined' && typeof Player !== 'undefined' && Player.figs && window.WGPU?.ready, null, { timeout: 120000 });
  await page.waitForTimeout(3000); await page.keyboard.press('Space');
  await page.waitForFunction(() => Viewer.on, null, { timeout: 60000 }).catch(() => page.evaluate(() => Viewer.open('title')));
  // the page's own loop stopped: every frame stepped here at 1/60 s with Math.random seeded, so two runs of one build draw the same pixels
  // (on the page's clock the hair and the cloth settled differently each run, 2-7% of the pixels)
  await page.evaluate(() => { Game.frame = () => {}; for (const id of ['loadveil', 'title3', 'hud']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    for (const e of document.querySelectorAll('body > div')) if (/webgpu \|/.test(e.textContent || '') && e.children.length < 3) e.style.display = 'none'; }); // (the renderer's info line)
  const step = (n) => page.evaluate((n) => { for (let i = 0; i < n; i++) { Viewer.tick(1 / 60); FX.reset(); Game.draw(1 / 60); } }, n); // (no effects: the body alone)
  for (const hero of heroes) {
    await page.evaluate(({ hero }) => {
      let sd = 8463; Math.random = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; }; Time.real = 12;
      Viewer.rate = 1; Viewer.hero(hero); Viewer.setMotion('turn'); Viewer.setBack('sheet'); Viewer.t = 0;
      document.getElementById('vw-bar').hidden = true; document.querySelector('.vw-top').style.visibility = 'hidden'; Viewer.lines.style.visibility = 'hidden'; if (Viewer.cap) Viewer.cap.style.visibility = 'hidden';
    }, { hero });
    // the body's fingerprint: every mesh's rest geometry (positions, indices) and its material's colours and numbers, in scene order, so a
    // change that leaves the body alone can be told from the pixels' run-to-run noise (rain streaks, a glint, a hair's settle)
    console.log(hero, 'body', await page.evaluate((A_list) => { let h = 0x811c9dc5, n = 0; const list = []; const mix = (v) => { const s = typeof v === 'number' ? v.toFixed(5) : String(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } };
      Player.fig.group.traverse((o) => { if (!o.isMesh) return; n++; const h0 = h; h = 0x811c9dc5; const g = o.geometry; mix(o.name); for (const k of ['position', 'normal']) { const a = g.attributes[k]; if (a) { mix(a.count); for (let i = 0; i < a.array.length; i += 7) mix(a.array[i]); } } if (g.index) { mix(g.index.count); for (let i = 0; i < g.index.array.length; i += 11) mix(g.index.array[i]); }
        for (const m of [].concat(o.material)) { mix(m.type); for (const k in m) { if (k === 'id' || k === 'version' || k[0] === '_') continue; const v = m[k]; if (typeof v === 'number' || typeof v === 'boolean') mix(k + v); else if (v && v.isColor) mix(k + v.getHexString()); } } list.push(n + ' ' + (o.name || o.parent && o.parent.name || '-') + ' ' + (g.attributes.position ? g.attributes.position.count : 0) + ' ' + [].concat(o.material).map((m) => m.type + ':' + (m.name || '')).join(',') + ' ' + h.toString(16)); const hm = h; h = h0; mix(hm); });
      return n + ' meshes ' + h.toString(16) + (A_list ? '\n' + list.join('\n') : ''); }, !!A.list));
    await step(+(A.frames || 150)); // (the hair and the cloth settled)
    for (const v of views) {
      await page.evaluate((v) => { Viewer.view(v); }, v); await step(30);
      await page.screenshot({ path: path.join(out, `${hero}_v${v}.png`) });
    }
  }
  console.log('gpu', gpu.devices[0].deviceString, 'errors', errs.length, errs.slice(0, 6));
} finally { await H.close(); }
