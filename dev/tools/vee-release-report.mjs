// The charged jump's release, per take: the charge let go at, the camera calls on the take-off (kick, zoom, trauma, freeze), the launch's
// sound (peak and the RMS over its first 0.5 s, dBFS, from vee-snd.mjs) and the effect calls over the release's 20 frames, by kind (the
// world's own ambience, world.js, left out).
//   node dev/tools/vee-release-report.mjs <capture dir> [take,take,...]   (run vee-snd.mjs --release --out <dir>/sndrel on it first for the
//   sound columns: the take-off's one-shots alone; SND=snd reads a whole-take render)
import fs from 'node:fs'; import path from 'node:path';
const [DIR, LIST] = process.argv.slice(2), takes = LIST ? LIST.split(',') : fs.readdirSync(path.join(DIR, 'log')).map((f) => f.replace('.json', ''));
const W = 20, fx = (n) => n.toFixed(3);
console.log('take'.padEnd(12), 'jc'.padStart(6), 'f'.padStart(4), 'kick'.padStart(6), 'zoom'.padStart(7), 'trauma'.padStart(7), 'frz'.padStart(6), 'pk dB'.padStart(7), 'rms dB'.padStart(7), ' fx calls (total: by kind)');
for (const t of takes) {
  const F = JSON.parse(fs.readFileSync(path.join(DIR, 'log', t + '.json'), 'utf8')).frames;
  let r = F.findIndex((s) => (s.cue || []).some((c) => c === 'cjump:@release' || c === 'jump:@launch')); if (r < 0) { console.log(t, 'no release'); continue; }
  const jc = r ? F[r - 1].chg.jc : 0; let kick = 0, zoom = 0, tr = 0, frz = 0; const kinds = {};
  for (const [k, , , a] of F[r].fxl || []) { if (k === 'Cam.kickDir') kick += a[3]; if (k === 'Cam.punchZoom') zoom += a[0]; if (k === 'Cam.addTrauma') tr += a[0]; if (k === 'Time.freeze') frz += a[0]; }
  for (let i = r; i < Math.min(F.length, r + W); i++) for (const [k, site] of F[i].fxl || []) if (/^FX\./.test(k) && !/^world\.js/.test(site)) kinds[k.slice(3)] = (kinds[k.slice(3)] || 0) + 1;
  let pk = '', rms = ''; const L = path.join(DIR, process.env.SND || 'sndrel', t + '.level.json');
  if (fs.existsSync(L)) { const J = JSON.parse(fs.readFileSync(L, 'utf8')), o = Math.round(J.lead * 60) + r, seg = J.level.slice(o, o + 30); pk = Math.max(...seg.map((x) => x[1])).toFixed(1); rms = (10 * Math.log10(seg.reduce((s, x) => s + 10 ** (x[0] / 10), 0) / seg.length)).toFixed(1); }
  const tot = Object.values(kinds).reduce((a, b) => a + b, 0);
  console.log(t.padEnd(12), jc.toFixed(3).padStart(6), String(r).padStart(4), fx(kick).padStart(6), fx(zoom).padStart(7), fx(tr).padStart(7), fx(frz).padStart(6), pk.padStart(7), rms.padStart(7), ' ' + tot + ': ' + Object.entries(kinds).sort().map(([k, n]) => k + ' ' + n).join(', '));
}
