// Dev-only: rate a new sound against the approved ones (RESEARCH.md, "Tooling for the PC": spike, CS-050, 2026-11-03). An AI that can't
// hear gets two proxies beyond peak and RMS: CLAP (an audio embedding: how alike two sounds are, 1 the same, about 0.2 unrelated) and
// FFmpeg's ebur128 (integrated loudness in LUFS, true peak, loudness range). Rule 9's level trim reads straight off the second.
//   render: node dev/tools/sound-rate.mjs render <name;;name...|all> [--set classic|new] [--secs 2] [--out dir]
//           each Sound.say(name) rendered offline through the game's whole chain (the Lab's Sound._render), 48 kHz stereo WAV
//   rate:   node dev/tools/sound-rate.mjs rate <new.wav...> --approved <dir|wav...> [--replaces old.wav] [--json out.json]
//           for each: its loudness; its nearest approved sounds by CLAP; the family score (the mean of its 3 nearest, itself and the one it
//           replaces left out); against --replaces (or the approved file of the same name), the likeness and the trim in dB to match it
// Needs: ffmpeg on PATH; the CLAP venv (CLAP_PY, default ~/.venvs/clap): see dev/tools/clap-embed.py.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const [cmd, ...rest] = process.argv.slice(2), opt = (k, d) => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : d; };
const pos = rest.filter((a, i) => !a.startsWith('--') && !(i && rest[i - 1].startsWith('--')));
const HERE = path.dirname(fileURLToPath(import.meta.url));

if (cmd === 'render') {
  const { open } = await import('../headless.mjs'), set = opt('set', 'classic'), secs = +opt('secs', 2), out = opt('out', 'dev/shots/sounds-' + set);
  fs.mkdirSync(out, { recursive: true });
  const H = await open({ path: '/lab' }); const { page } = H;
  try {
    await page.waitForFunction(() => window.Lab && window.LabSound, null, { timeout: 60000 });
    await page.evaluate(() => { if (window.R && R.render) R.render = () => {}; });
    const names = pos[0] === 'all' ? await page.evaluate(() => Object.keys(Sound.SFX || {})) : pos[0].split(';;').map((s) => s.trim());
    const skipped = [];
    for (const n of names) {
      // (the set as Try options chose it before 2026-10-13's removal, Variant 'sounds'; today Classic is the only set and this is a no-op)
      let r; try { r = await page.evaluate(async ([n, set, secs]) => {
        Sound.init(); const b0 = Settings.v.bakeSfx; Settings.v.bakeSfx = false; const c0 = Settings.v.classicSfx; Settings.v.classicSfx = set === 'classic';
        const v0 = typeof Variant !== 'undefined' && Variant.v ? Variant.v.sounds : undefined; if (v0 !== undefined) Variant.v.sounds = set;
        try { const buf = await Sound._render(() => Sound.say(n, {}), secs); const ch = [0, Math.min(1, buf.numberOfChannels - 1)].map((i) => buf.getChannelData(i)), N = ch[0].length, pcm = new Int16Array(N * 2);
          for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) pcm[i * 2 + c] = Math.max(-32768, Math.min(32767, Math.round(ch[c][i] * 32767)));
          let s = ''; const u8 = new Uint8Array(pcm.buffer); for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return { sr: buf.sampleRate, b64: btoa(s) };
        } finally { Settings.v.bakeSfx = b0; Settings.v.classicSfx = c0; if (v0 !== undefined) Variant.v.sounds = v0; }
      }, [n, set, secs]); } catch (e) { skipped.push(n + ': ' + String(e.message).split(String.fromCharCode(10))[0].slice(0, 90)); continue; } // (a sound that wants its arguments, a tier or a level: named, not fatal)
      const data = Buffer.from(r.b64, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(r.sr, 24); h.writeUInt32LE(r.sr * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
      fs.writeFileSync(path.join(out, n + '.wav'), Buffer.concat([h, data])); process.stdout.write(n + ' ');
    }
    console.log(`\n${names.length - skipped.length} rendered (${set})${skipped.length ? `, ${skipped.length} skipped (${skipped.join('; ')})` : ''} → ${out}${H.errs.length ? ' · errors: ' + H.errs.slice(0, 3).join(' | ') : ''}`);
  } finally { await H.close(); }
} else if (cmd === 'rate') {
  const wavs = (l) => l.flatMap((p) => (fs.statSync(p).isDirectory() ? fs.readdirSync(p).filter((f) => /\.wav$/i.test(f)).sort().map((f) => path.join(p, f)) : [p]));
  const news = wavs(pos), apIdx = rest.indexOf('--approved'), approved = wavs(apIdx < 0 ? [] : rest.slice(apIdx + 1).filter((a, i, A) => !a.startsWith('--') && A.slice(0, i).every((q) => !q.startsWith('--'))));
  if (!news.length || !approved.length) { console.error('rate <new.wav...> --approved <dir|wav...> [--replaces old.wav] [--json out.json]'); process.exit(1); }
  // loudness (EBU R128): integrated LUFS, true peak dBTP, loudness range LU; a short sound's integrated figure is gated, so the momentary max too
  const loud = (f) => { const s = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr || '', sum = s.slice(s.lastIndexOf('Summary:')), g = (re) => { const m = sum.match(re); return m ? +m[1] : null; }, M = [...s.matchAll(/ M:\s*(-?[\d.]+)/g)].map((m) => +m[1]).filter((v) => v > -120);
    return { lufs: g(/I:\s+(-?[\d.]+) LUFS/), tp: g(/Peak:\s+(-?[\d.]+) dBFS/), lra: g(/LRA:\s+(-?[\d.]+) LU/), mMax: M.length ? Math.max(...M) : null }; };
  const all = [...new Set([...news, ...approved])], L = Object.fromEntries(all.map((f) => [f, loud(f)]));
  // CLAP: every file embedded once, in one Python run
  const py = process.env.CLAP_PY || path.join(os.homedir(), '.venvs', 'clap', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  const E = JSON.parse(execFileSync(py, ['-I', path.join(HERE, 'clap-embed.py'), ...all], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n').pop()).emb;
  const cos = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }, base = (f) => path.basename(f, '.wav');
  const rows = news.map((f) => {
    const rep = opt('replaces', null) || approved.find((a) => base(a) === base(f) && path.resolve(a) !== path.resolve(f)) || null;
    const near = approved.filter((a) => path.resolve(a) !== path.resolve(f) && a !== rep).map((a) => ({ a: base(a), s: +cos(E[f], E[a]).toFixed(3) })).sort((x, y) => y.s - x.s);
    const fam = +(near.slice(0, 3).reduce((s, q) => s + q.s, 0) / Math.min(3, near.length)).toFixed(3), l = L[f], lr = rep && L[rep];
    return { file: f, ...l, family: fam, nearest: near.slice(0, 3), replaces: rep && base(rep), likeness: rep ? +cos(E[f], E[rep]).toFixed(3) : null, trimDb: lr && l.mMax != null && lr.mMax != null ? +(lr.mMax - l.mMax).toFixed(1) : null };
  });
  for (const r of rows) console.log(`${base(r.file).padEnd(22)} I ${String(r.lufs).padStart(6)} LUFS  M max ${String(r.mMax).padStart(6)}  TP ${String(r.tp).padStart(6)}  family ${r.family}  ${r.replaces ? `vs ${r.replaces}: likeness ${r.likeness}, trim ${r.trimDb > 0 ? '+' : ''}${r.trimDb} dB` : ''}  near ${r.nearest.map((q) => q.a + ' ' + q.s).join(', ')}`);
  if (opt('json', null)) fs.writeFileSync(opt('json'), JSON.stringify(rows, null, 1));
} else { console.error('sound-rate.mjs render|rate (see the header)'); process.exit(1); }
