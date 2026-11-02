#!/usr/bin/env node
// The moments (CS-232): a fight the user marked with ` (or Pause → Save this moment), played again exactly, headless (js/replay.js).
//
//   node dev/tools/moment.mjs import                 bring in the moments from ~/Downloads (cs-moment-*.json[.gz]) into dev/moments/,
//                                                    their notes into TEST_FEEDBACK.md (with the file's name, so the line can be replayed)
//   node dev/tools/moment.mjs list                   every moment kept, newest first: when, hero, mode, the note
//   node dev/tools/moment.mjs <file|latest> [--before 10] [--after 0] [--every 6] [--sheet] [--frames] [--video] [--size 1280x720]
//        replays it: runs ahead to `before` seconds ahead of the mark without drawing, then draws to the mark (+after) and keeps
//        --sheet   a contact sheet of every `every`th frame (dev/shots/moment-<name>.png)
//        --frames  every frame as a PNG (dev/shots/moment-<name>-f00000.png...)     --video  those frames as an MP4 (needs ffmpeg on the PATH)
//        and always says whether the replay held: the fight's hash every second against the one recorded (drift: where it split)
//   node dev/tools/moment.mjs selftest               records a scripted fight in one page and replays it in another (dev/check.mjs runs it)
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { open, ROOT, SHOTS } from '../headless.mjs';

const args = process.argv.slice(2), cmd = args[0] || 'list';
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
const DIR = path.join(ROOT, 'dev', 'moments'); fs.mkdirSync(DIR, { recursive: true });
const read = (f) => { const b = fs.readFileSync(f); return JSON.parse((f.endsWith('.gz') ? zlib.gunzipSync(b) : b).toString()); };
const kept = () => fs.readdirSync(DIR).filter((f) => /^cs-moment-.*\.json(\.gz)?$/.test(f)).sort((a, b) => fs.statSync(path.join(DIR, b)).mtimeMs - fs.statSync(path.join(DIR, a)).mtimeMs); // newest first

if (cmd === 'import') {
  const dl = path.join(os.homedir(), 'Downloads'), found = fs.existsSync(dl) ? fs.readdirSync(dl).filter((f) => /^cs-moment-.*\.json(\.gz)?$/.test(f)) : [];
  if (!found.length) { console.log('no moments in ~/Downloads (cs-moment-*.json.gz)'); process.exit(0); }
  const tf = path.join(ROOT, 'TEST_FEEDBACK.md'); let lines = '';
  for (const f of found) {
    const dest = path.join(DIR, f); fs.renameSync(path.join(dl, f), dest);
    let m; try { m = read(dest); } catch (e) { console.log('unreadable:', f, e.message); continue; }
    console.log(`${f}  ${m.hero} · ${m.mode} · ${(m.mark / 60).toFixed(0)} s in${m.note ? '  "' + m.note + '"' : ''}`);
    if (m.note) lines += `- ${m.note.replace(/\n+/g, ' ')} (moment: dev/moments/${f})\n`;
  }
  if (lines) { fs.appendFileSync(tf, (fs.existsSync(tf) && !fs.readFileSync(tf, 'utf8').endsWith('\n') ? '\n' : '') + lines); console.log(`\nthe notes went into TEST_FEEDBACK.md`); }
  process.exit(0);
}
if (cmd === 'list') {
  for (const f of kept()) { try { const m = read(path.join(DIR, f)); console.log(`${f}  ${m.hero} · ${m.mode} · ${(m.mark / 60).toFixed(0)} s in${m.touch ? ' · touch' : ''}${m.segs.some((s) => s.coop) ? ' · co-op' : ''}${m.note ? '\n    "' + m.note + '"' : ''}`); } catch (e) { console.log(f, 'unreadable'); } }
  if (!kept().length) console.log('no moments yet: ` in the game marks one; `node dev/tools/moment.mjs import` brings them in from ~/Downloads');
  process.exit(0);
}

const [w, h] = opt('--size', '1280x720').split('x').map(Number);
async function page(gpu) { const H = await open({ w, h, seed: 1, gpu }); await H.page.evaluate(async () => { await import('/dev/drive.js?h=' + Date.now()); }); return H; }
// plays a moment in a page: ahead without drawing to `from` (a frame index), then drawn, calling shot(i) on the frames wanted
async function play(H, m, { from = 0, to = Infinity, every = 0, frames = false, name = 'moment' } = {}) {
  return H.page.evaluate(async ({ m, from, to, every, frames, name }) => {
    Replay.begin(m); const p = Replay.playing, n = Math.min(p.s.f.length, to), shots = [];
    for (let i = 0; i < n; i++) {
      window.__t = p.s.f[p.i][0]; const draw = i >= from;
      if (!Replay.step(!draw)) break; window.__fireTimers && window.__fireTimers();
      if (draw && ((every && (i - from) % every === 0) || frames)) { if (frames) __shot(`${name}-f${String(i - from).padStart(5, '0')}`); else __cell(`${((p.s.f[i][0] - p.s.f[n - 1][0]) / 1000).toFixed(2)} s`); shots.push(i); }
    }
    if (every && !frames) await __sheet(name, 6); await Promise.all(window.__shots || []);
    const out = { frames: p.i, of: p.s.f.length, checked: p.checked, drift: p.drift, shots: shots.length, errs: (window.__errs || []).slice(0, 5) }; Replay.stop(); return out;
  }, { m, from, to, every, frames, name });
}

if (cmd === 'selftest') {
  // one page plays a scripted fight (summons from the menu's own calls, a string, a parry, a jump, the camera turned), the other
  // replays what the first recorded; the hashes must agree every second
  const A = await page(false); let m;
  try {
    m = await A.page.evaluate(() => {
      Game.startPlayground(9); PG.callDojo('ronin'); __run(0.2); PG.callDojo('brute');
      for (let i = 0; i < 6; i++) { tap('Mouse0'); __run(0.2); }
      Input.mouse.dx += 120; __run(0.3); hold('KeyW', true); __run(0.6); tap('Space'); __run(0.5); hold('KeyW', false);
      hold('Mouse2', true); Input.mouse.b[2] = true; __run(0.4); hold('Mouse2', false); Input.mouse.b[2] = false;
      PG.addWeight(); __run(0.2); for (let i = 0; i < 4; i++) { tap('Mouse0'); __run(0.25); } __run(1.5);
      return Replay.pack({ mark: Replay.rec.f.length, rec: Replay.rec, prev: null, hero: Player.hero, mode: Game.mode, state: Game.state, note: 'selftest' });
    });
  } finally { await A.close(); }
  const B = await page(false); let r;
  try { r = await play(B, m); } finally { await B.close(); }
  const ok = !r.drift && r.frames === m.mark && r.checked > 3 && !r.errs.length;
  console.log(JSON.stringify({ ok, recorded: m.mark, hashes: m.segs.at(-1).h.length, size: JSON.stringify(m).length, ...r }));
  process.exit(ok ? 0 : 1);
}

// a moment: replay it
const file = cmd === 'latest' ? kept()[0] && path.join(DIR, kept()[0]) : fs.existsSync(cmd) ? cmd : path.join(DIR, cmd);
if (!file || !fs.existsSync(file)) { console.error('no such moment: ' + cmd); process.exit(2); }
const m = read(file), s = m.segs.at(-1), name = 'moment-' + path.basename(file).replace(/^cs-moment-|\.json(\.gz)?$/g, '');
const fps = (() => { const f = s.f, n = Math.min(120, f.length - 1); return n > 0 ? 1000 * n / (f[f.length - 1][0] - f[f.length - 1 - n][0]) : 60; })();
const before = +opt('--before', 10), after = +opt('--after', 0), end = m.mark + Math.round(after * fps), from = Math.max(0, m.mark - Math.round(before * fps));
const want = { sheet: args.includes('--sheet'), frames: args.includes('--frames') || args.includes('--video') };
console.log(`${path.basename(file)}: ${m.hero}, ${m.mode}, ${(m.mark / fps).toFixed(1)} s into the fight at ~${fps.toFixed(0)} fps${m.note ? `\n  "${m.note}"` : ''}`);
const H = await page(want.sheet || want.frames); let r;
try { r = await play(H, m, { from, to: end, every: want.sheet ? +opt('--every', 6) : 0, frames: want.frames, name }); } finally { await H.close(); }
console.log(JSON.stringify(r));
console.log(r.drift ? `DRIFTED at ${r.drift.sec} s (frame ${r.drift.frame}): from there on this isn't exactly what happened` : r.checked ? `held: ${r.checked} checks, every one the same as the game` : 'too short to check (a hash every 60 frames): no drift seen');
if (want.sheet) console.log('sheet: dev/shots/' + name + '.png');
if (args.includes('--video')) {
  const out = path.join(SHOTS, name + '.mp4'), pngs = fs.readdirSync(SHOTS).filter((f) => f.startsWith(name + '-f') && f.endsWith('.png'));
  try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(Math.round(fps)), '-i', path.join(SHOTS, name + '-f%05d.png'), '-pix_fmt', 'yuv420p', '-crf', '16', out]); console.log('video: ' + path.relative(ROOT, out)); if (!args.includes('--frames')) for (const f of pngs) fs.unlinkSync(path.join(SHOTS, f)); }
  catch (e) { console.log('no video: ffmpeg missing or failed (' + String(e.message).split('\n')[0] + '); the frames are dev/shots/' + name + '-f*.png'); }
}
