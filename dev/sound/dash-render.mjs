// Vee's dash sound from the real game: plays fixed input plans in Playground 1 on the RTX 4090, logs every top-level Sound.* call per
// frame (with its arguments), then renders the dash's calls alone and the whole mix offline through the game's own graph and master
// (Sound._renderTimeline), WAV + MP3. From Gemini 4 Neon's r5 scripts (scratch/vee_moves/dash/r5/capture_live.mjs, render_candidates.mjs),
// one tool, rendering the game's own say('dash') / say('airDash') instead of a candidate. (2026-12-10)
//   node dev/sound/dash-render.mjs --out scratch/vee_moves/dash/r6 [--log-only] [--base dir] [--only stand,air]
//   --base dir: any js/<f>.js under dir replaces the tree's (a baseline's calls, e.g. the tree without a change)
//   --unseeded: Math.random left as a session plays it (default: seeded 12345, which fixes every random draw, the shared modal() strike
//   among them, and so hid how far sessions differ); --sessions N: the dashes alone in N fresh pages, <out>/s1..sN; --mixes sprint,chain3
// Out: <out>/timelines.json, <out>/calls.txt (every call, frame by frame), <out>/dash_<scene>_{alone,alone_raw,mix}.wav, .mp3 of each.
// Scenes: stand (a standing dash), sprint (out of a sprint), air (jump, dash in the air), chain3 (three chained out of a sprint),
// nodash (a run, a jump, a stop, a charged jump: no dash) and ultra (the sprint charged and let go): logged only, for comparing every
// other call against a baseline.
// Measure with dev/sound/dash-metrics.py.
import { open, ROOT, SOFTWARE } from '../headless.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

if (SOFTWARE) throw Error('the real GPU only');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i < 0 ? d : argv[i + 1]; };
const OUT = path.resolve(ROOT, opt('--out', 'scratch/vee_moves/dash/r6')), BASE = opt('--base', null), LOG_ONLY = argv.includes('--log-only');
const ONLY = opt('--only', null)?.split(','), UNSEEDED = argv.includes('--unseeded'), SESSIONS = +opt('--sessions', 1), MIXES = opt('--mixes', null)?.split(',');
fs.mkdirSync(OUT, { recursive: true });

const SCENES = [
  { name: 'stand', pre: 0, N: 90, plan: `f => ({ fwd: f >= 18, dash: f === 20 || f === 21 })` },
  { name: 'sprint', pre: 110, N: 90, plan: `f => ({ fwd: true, dash: f === 10 || f === 11 || f === 130 || f === 131 })` },
  { name: 'air', pre: 0, N: 100, plan: `f => ({ fwd: f >= 10, jump: f === 20 || f === 21, dash: f === 38 || f === 39 })` },
  { name: 'chain3', pre: 80, N: 130, plan: `f => ({ fwd: true, dash: f === 10 || f === 11 || f === 100 || f === 101 || f === 119 || f === 120 || f === 138 || f === 139 })` },
  { name: 'ultra', pre: 0, N: 360, plan: `f => ({ fwd: f < 340, dash: f === 10 || f === 11 || (f >= 90 && f < 200) })` },
  { name: 'nodash', pre: 0, N: 260, plan: `f => ({ fwd: f < 120, jump: f === 60 || f === 61 || (f >= 150 && f < 212) })` },
].filter((s) => !ONLY || ONLY.includes(s.name));

function wav(file, L, R, rate) {
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); }
  fs.writeFileSync(file, b);
  if (!/_raw\.wav$/.test(file)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-codec:a', 'libmp3lame', '-b:a', '192k', file.replace(/\.wav$/, '.mp3')]);
}

const run = await open({ path: '/#playground/1', w: 960, h: 540, gpu: true, wait: false, seed: 77 });
const { page } = run;
try {
  const cdp = await run.browser.newBrowserCDPSession(), { gpu } = await cdp.send('SystemInfo.getInfo');
  if (!/RTX 4090/i.test(gpu.devices[0].deviceString)) throw Error('RTX 4090 required: ' + gpu.devices[0].deviceString);
  if (BASE) {
    const mine = (u) => { const p = path.resolve(ROOT, BASE, new URL(u).pathname.slice(1)); return /\.js$/.test(p) && fs.existsSync(p) ? p : null; };
    await page.context().route((u) => !!mine(u), (r) => r.fulfill({ body: fs.readFileSync(mine(r.request().url())), contentType: 'text/javascript', headers: { 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cache-Control': 'no-store' } }));
    await page.reload();
  }
  const ready = (pg) => pg.waitForFunction(() => window.WGPU?.ready && typeof Menu !== 'undefined' && Menu.ready && typeof Sound !== 'undefined' && Sound._renderTimeline, null, { timeout: 120000 });
  const deep = async (pg) => { await pg.evaluate(() => { Sound.init(); Sound.deepPrepare && Sound.deepPrepare(); }); await pg.waitForFunction(() => Sound.deepStats && Sound.deepStats.queued === 0, null, { timeout: 60000 }).catch(() => {}); };
  await ready(page); await deep(page);

  const logs = await page.evaluate((SCENES) => {
    Game.frame = () => {}; Game.seed = 77; Time.real = 12; Time.game = 12;
    Game.startPlayground(1); Player.setHero('vee', true); Loading.hide();
    const KEYS = ['fwd', 'back', 'left', 'right', 'jump', 'dash', 'slide', 'attack', 'walk', 'reload', 'parry'];
    const key = (a, d) => { const c = Input.binds.kb[a]; if (d) { Input.keys.add(c); Input.down(a); } else { Input.keys.delete(c); Input.up(a); } };
    const S = { f: null }; let depth = 0;
    for (const k of Object.keys(Sound)) {
      if (typeof Sound[k] !== 'function' || /^(ctx|deep|init|prepare|unlock|resume|now|bake|setPulse|tickAmbience|setAmbience|_)/.test(k)) continue;
      const fn = Sound[k];
      Sound[k] = function (...a) {
        if (S.f && !depth) S.f.push([k, JSON.parse(JSON.stringify(a.map((x) => (typeof x === 'number' ? +x.toFixed(4) : x)), (kk, v) => (typeof v === 'object' && v && v.isVector3 ? undefined : typeof v === 'number' ? +v.toFixed(4) : v)) || [])]);
        depth++; try { return fn.apply(this, a); } finally { depth--; }
      };
    }
    const step = () => { Game.tick(1 / 60); Player.render(); HeroFigure.finishAll(); };
    const out = {};
    for (const sc of SCENES) {
      let seed = 8463; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      for (const k of KEYS) key(k, false);
      Game.startPlayground(1);
      Input.keys.clear(); Input.clear(); Combat.debt = 30;
      Player.walkToggle = false; Player.dashCD = 0; Player.vx = Player.vz = 0; Player.onGround = true; Player.vGrip = VG.SHEATH; Player.vm = null;
      for (let i = 0; i < 40; i++) step();
      const plan = (0, eval)(sc.plan), held = {}; let f = 0;
      const tick = () => { const w = plan(f) || {}; for (const k of KEYS) if (!!w[k] !== !!held[k]) { key(k, !!w[k]); held[k] = !!w[k]; } step(); f++; };
      for (let i = 0; i < sc.pre; i++) tick();
      const frames = [];
      for (let i = 0; i < sc.N; i++) {
        S.f = []; tick();
        frames.push({ f: i, state: Player.state, onGround: Player.onGround, sp: +Math.hypot(Player.vx, Player.vz).toFixed(2), dashChain: Player.dashChain || 0, snd: S.f });
      }
      S.f = null; out[sc.name] = frames;
    }
    return out;
  }, SCENES);
  fs.writeFileSync(path.join(OUT, 'timelines.json'), JSON.stringify(logs, null, 1));
  const txt = [];
  for (const [name, frames] of Object.entries(logs)) {
    txt.push(`== ${name}`);
    for (const fr of frames) if (fr.snd.length) txt.push(`f${fr.f} ${fr.state} sp=${fr.sp}: ` + fr.snd.map(([k, a]) => `${k}(${a.map((x) => JSON.stringify(x)).join(',')})`).join(' | '));
    const dashes = frames.filter((fr) => fr.snd.some(([k, a]) => k === 'say' && /^(dash|airDash)$/.test(a[0])));
    console.log(`${name}: ${dashes.map((fr) => `f${fr.f} ` + fr.snd.filter(([k, a]) => k === 'say' && /^(dash|airDash)$/.test(a[0]) || /^(rushGear|rushTear|dashTear)$/.test(k)).map(([k, a]) => `${k}(${a.map((x) => JSON.stringify(x)).join(',')})`).join(' ')).join(' | ') || 'no dash'}`);
    const tears = frames.filter((fr) => fr.snd.some(([k]) => /^(rushGear|rushTear|dashTear)$/.test(k)));
    if (tears.length) console.log(`  tears: ${tears.map((fr) => `f${fr.f} ` + fr.snd.filter(([k]) => /^(rushGear|rushTear|dashTear)$/.test(k)).map(([k, a]) => `${k}(${a})`).join(' ')).join(' | ')}`);
  }
  fs.writeFileSync(path.join(OUT, 'calls.txt'), txt.join('\n') + '\n');
  if (!LOG_ONLY) {

  const render = async (pg, frames, mode, raw) => pg.evaluate(async ({ frames, mode, raw, unseeded }) => {
    Settings.set('bakeSfx', false); Sound._deepOffline = true;
    const LEAD = 0.25, TAIL = 0.6; let seed = 12345; if (!unseeded) Math.random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    const ev = []; let minF = Infinity, maxF = 0;
    for (const fr of frames) for (const [k, a] of fr.snd) {
      if (mode === 'alone' && !(k === 'say' && /^(dash|airDash)$/.test(a[0]))) continue;
      if (typeof Sound[k] !== 'function') continue;
      ev.push([fr.f, () => Sound[k](...a)]); minF = Math.min(minF, fr.f); maxF = Math.max(maxF, fr.f);
    }
    const sh = mode === 'alone' && Number.isFinite(minF) ? minF : 0;
    const secs = mode === 'mix' ? LEAD + frames.length / 60 + TAIL : LEAD + (maxF - sh) / 60 + 0.7;
    const o = await Sound._renderTimeline(ev.map(([f, fn]) => [LEAD + (f - sh) / 60, fn]), secs, { raw }), b = o.buf;
    return { rate: b.sampleRate, L: Array.from(b.getChannelData(0)), R: Array.from(b.getChannelData(1)), made: o.made, threw: o.threw, peak: o.peak };
  }, { frames, mode, raw, unseeded: UNSEEDED });
  const save = (n, r) => { fs.mkdirSync(path.dirname(path.join(OUT, n)), { recursive: true }); wav(path.join(OUT, n + '.wav'), r.L, r.R, r.rate); console.log(`${n}: calls ${r.made} threw ${r.threw} peak ${r.peak} dBFS`); };
  const dashScenes = Object.keys(logs).filter((n) => !/^(nodash|ultra)$/.test(n));
  // Each set on a fresh page that has played nothing live: modal() builds its strike impulse once from Math.random, and the slab's low
  // modes are several dB louder or quieter by that draw; one built by the capture's live dash would differ from Neon's r5 renders' (those
  // were on fresh pages: the first offline render builds it from the render's seed)
  const url = page.url(), fresh = async (fn) => { const p2 = await run.browser.newPage({ viewport: { width: 640, height: 360 } });
    try { await p2.goto(url, { waitUntil: 'domcontentloaded' }); await p2.waitForFunction(() => typeof Sound !== 'undefined' && Sound._renderTimeline && typeof Menu !== 'undefined' && Menu.ready, null, { timeout: 120000 }); await deep(p2); await fn(p2); } finally { await p2.close(); } };
  for (let k = 1; k <= SESSIONS; k++) { const pre = SESSIONS > 1 ? `s${k}/` : ''; await fresh(async (p2) => { for (const n of dashScenes) { save(`${pre}dash_${n}_alone`, await render(p2, logs[n], 'alone', false)); save(`${pre}dash_${n}_alone_raw`, await render(p2, logs[n], 'alone', true)); } }); }
  for (const n of dashScenes.filter((n) => !MIXES || MIXES.includes(n))) await fresh(async (p2) => save(`dash_${n}_mix`, await render(p2, logs[n], 'mix', false))); // (a fresh page per mix: the beds keep their nodes)
  }
} finally { await run.close(); }
