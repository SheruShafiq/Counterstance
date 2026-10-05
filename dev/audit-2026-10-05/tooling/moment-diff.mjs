#!/usr/bin/env node
// PROTOTYPE (audit 2026-10-05, not in the repo): a "golden moment" diff. Plays one scripted moment twice in fresh pages,
// as the code is (A) and with a trial edit applied in the page (B), on a harness clock that starts at a fixed value
// (the repo's starts at performance.now(), which makes runs drift), records every frame (body, clip, pose channels,
// hit-stop, light, camera trauma) and every event (freezes, hits, sounds, effects), and prints WHAT changed and WHEN,
// then saves a strip of frames around the first divergence, A over B.
//   node --import use-chrome.mjs moment-diff.mjs <moment.js> [--patch edit.js] [--golden name] [--save-golden name]
// A golden is a saved A: --save-golden keeps this run's record; --golden compares a run (with or without a patch) to it.
import fs from 'node:fs';
import path from 'node:path';
import { open } from '/Users/sheru/Documents/DEV_Personal/Counterstance/dev/headless.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const HERE = path.dirname(new URL(import.meta.url).pathname), GOLD = path.join(HERE, 'goldens');
const momentFile = args[0], patchFile = opt('--patch', null), golden = opt('--golden', null), saveGolden = opt('--save-golden', null);
const t0 = Date.now();

const RECORDER = `
window.__t = 1e5; Game.lastT = 1e5; Game.acc = 0; // a fixed clock start: the same float steps every run
const REC = window.__rec = { frames: [], events: [], cells: [] }; let fi = 0;
const ev = (kind, name, extra) => REC.events.push([fi, kind, name, extra ?? '']);
const site = () => { const L = new Error().stack.split('\\n').slice(3).find((l) => /\\/js\\/\\w+\\.js:\\d+/.test(l)); return L ? L.match(/js\\/(\\w+\\.js:\\d+)/)[1] : ''; };
const Fz = Time.freeze.bind(Time); Time.freeze = (s) => { ev('freeze', site(), Math.round(s * Settings.get('hitstop') * 1000) + 'ms'); return Fz(s); };
const SM = Time.slowmo.bind(Time); Time.slowmo = (a, b, c) => { ev('slowmo', site(), a); return SM(a, b, c); };
const TH = Enemy.prototype.takeHit; Enemy.prototype.takeHit = function (h) { const hp = this.hp; const r = TH.call(this, h); ev('hit', this.cfg && this.cfg.name || 'enemy', Math.round(hp - this.hp) + 'dmg'); return r; };
const NOISY = /^(setPulse|tickAmbience|guard|init|unmuffle|muffle|update|prebake|ctx|_)/;
for (const [obj, tag] of [[Sound, 'sound'], [FX, 'fx']]) for (const k of Object.keys(obj)) { const f = obj[k]; if (typeof f !== 'function' || NOISY.test(k) || /^(update|realTick|sync|reset|tick)/.test(k)) continue;
  obj[k] = function (...a) { ev(tag, k === 'say' ? 'say:' + a[0] : k); return f.apply(this, a); }; }
const clipName = (c) => { if (!c) return '-'; for (const k in A) if (A[k] === c) return k; return '?'; };
window.__recFrame = () => { const P = Player, p = P.anim.pose;
  REC.frames.push({ f: fi, state: P.state, clip: clipName(P.anim.clip), x: +P.x.toFixed(3), y: +P.y.toFixed(3), z: +P.z.toFixed(3), yaw: +P.yaw.toFixed(3),
    hy: +(p.hy || 0).toFixed(3), lean: +(p.lean || 0).toFixed(3), aR: +(p.aR || 0).toFixed(3), bY: +(p.bY || 0).toFixed(3), bP: +(p.bP || 0).toFixed(3),
    stop: Time.hitstop > 0 ? 1 : 0, lit: +FX.lit.toFixed(2), trauma: +Cam.trauma.toFixed(2), foes: Enemies.list.map((e) => Math.round(e.hp)).join('/') });
  if (fi % 3 === 0) { __cell('f' + fi, Player.x, Player.y + 1.0, Player.z, 380); const c = window.__cells.pop(); REC.cells.push(c.toDataURL('image/jpeg', 0.7)); }
  fi++; };
`;
async function play(withPatch) {
  const H = await open({ w: 960, h: 540, seed: 1, gpu: true });
  const { page } = H;
  await page.evaluate(async () => { await import('/dev/drive.js?h=' + Date.now()); });
  await page.evaluate(RECORDER);
  if (withPatch) await page.evaluate(fs.readFileSync(patchFile, 'utf8'));
  await page.evaluate(`(async () => { const run = (sec, each) => __run(sec, (i) => { if (each) each(i); __recFrame(); });\n${fs.readFileSync(momentFile, 'utf8')}\n})()`);
  const rec = await page.evaluate(() => ({ frames: __rec.frames, events: __rec.events, cells: __rec.cells, errs: __errs.slice(0, 3) }));
  await H.close(); return rec;
}
let A, B;
if (golden) { A = JSON.parse(fs.readFileSync(path.join(GOLD, golden + '.json'), 'utf8')); B = await play(!!patchFile); }
else { A = await play(false); B = patchFile ? await play(true) : await play(false); }
if (process.env.DUMP_EVENTS) { const c = {}; for (const e of A.events) c[e[1] + ':' + e[2]] = (c[e[1] + ':' + e[2]] || 0) + 1; console.log(JSON.stringify(c)); }
if (saveGolden) { fs.mkdirSync(GOLD, { recursive: true }); fs.writeFileSync(path.join(GOLD, saveGolden + '.json'), JSON.stringify(A)); }

// per-frame chatter (held sounds updating, embers) isn't an event: drop names that fire on most frames
for (const R of [A, B]) { const c = {}; for (const e of R.events) c[e[1] + ':' + e[2]] = (c[e[1] + ':' + e[2]] || 0) + 1; R.events = R.events.filter((e) => c[e[1] + ':' + e[2]] < R.frames.length * 0.4); }
// ── the diff ──
const out = [], N = Math.min(A.frames.length, B.frames.length), KEYS = ['state', 'clip', 'x', 'y', 'z', 'yaw', 'hy', 'lean', 'aR', 'bY', 'bP', 'stop', 'lit', 'trauma', 'foes'];
let first = -1; const maxd = {};
for (let i = 0; i < N; i++) for (const k of KEYS) { const a = A.frames[i][k], b = B.frames[i][k]; if (a !== b) { if (first < 0) first = i;
  if (typeof a === 'number') { const d = Math.abs(a - b); if (!maxd[k] || d > maxd[k].d) maxd[k] = { d: +d.toFixed(3), f: i }; } else maxd[k] = maxd[k] || { d: `${a} → ${b}`, f: i }; } }
const sec = (f) => (f / 60).toFixed(2) + ' s';
out.push(`moment ${path.basename(momentFile)}: ${A.frames.length} frames${patchFile ? ' · edit ' + path.basename(patchFile) : ' · no edit (a repeat run)'}${golden ? ' · against golden ' + golden : ''}`);
if (first < 0 && JSON.stringify(A.events) === JSON.stringify(B.events)) out.push('IDENTICAL: every frame and every event match');
else {
  if (first >= 0) { const fa = A.frames[first], fb = B.frames[first];
    out.push(`first divergence: frame ${first} (${sec(first)}), A ${fa.state}/${fa.clip} vs B ${fb.state}/${fb.clip}`);
    out.push('largest change per channel: ' + Object.entries(maxd).map(([k, v]) => `${k} ${v.d} @${sec(v.f)}`).join(' · ')); }
  // events: pair them by kind+name in order, report the ones that moved, appeared or vanished
  const key = (e) => e[1] + ':' + e[2], group = (E) => { const g = {}; for (const e of E) (g[key(e)] = g[key(e)] || []).push(e); return g; };
  const gA = group(A.events), gB = group(B.events), lines = [];
  for (const k of new Set([...Object.keys(gA), ...Object.keys(gB)])) { const a = gA[k] || [], b = gB[k] || [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i], y = b[i];
      if (!x) lines.push(`+ ${k} ${y[3]} @${sec(y[0])} (only in B)`); else if (!y) lines.push(`- ${k} ${x[3]} @${sec(x[0])} (only in A)`);
      else if (x[0] !== y[0] || x[3] !== y[3]) lines.push(`~ ${k} #${i + 1}: ${x[3] || ''}@${sec(x[0])} → ${y[3] || ''}@${sec(y[0])} (${y[0] - x[0] >= 0 ? '+' : ''}${y[0] - x[0]} frames)`); } }
  out.push(`events: A ${A.events.length}, B ${B.events.length}; ${lines.length} differ` + (lines.length ? '\n  ' + lines.slice(0, 18).join('\n  ') + (lines.length > 18 ? `\n  (+${lines.length - 18} more)` : '') : ''));
  // a strip: A over B, 8 cells from the first divergence on (every 3rd frame)
  if (first >= 0) { const c0 = Math.floor(first / 3); const pick = (R) => R.cells.slice(c0, c0 + 8);
    fs.writeFileSync(path.join(HERE, 'moment-strip.json'), JSON.stringify({ a: pick(A), b: pick(B), f0: c0 * 3 }));
    const { execFileSync } = await import('node:child_process');
    execFileSync('/Users/sheru/Documents/DEV_Personal/Counterstance/dev/.venv/bin/python', ['-c', `
import json,base64,io
from PIL import Image, ImageDraw
d=json.load(open('${path.join(HERE, 'moment-strip.json')}'))
ims=[[Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).resize((150,150)) for u in d[k]] for k in ('a','b')]
n=max(len(ims[0]),len(ims[1])); W=Image.new('RGB',(150*n,300+14),(0,0,0)); g=ImageDraw.Draw(W)
for r,row in enumerate(ims):
  for i,im in enumerate(row): W.paste(im,(i*150,14+r*150))
for i in range(n): g.text((i*150+3,1),'f%d %.2fs'%(d['f0']+i*3,(d['f0']+i*3)/60),fill=(255,210,120))
W.save('${path.join(HERE, 'moment-strip.png')}')`]);
    out.push(`strip (A top, B bottom, from frame ${c0 * 3}): ${path.join(HERE, 'moment-strip.png')}`); }
}
if (A.errs.length || B.errs.length) out.push('page errors: ' + [...A.errs, ...B.errs].join(' | ').slice(0, 300));
out.push(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(out.join('\n'));
