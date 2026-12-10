// Vee's footfalls measured in the mix, per take of a vee-capture log: the take's sound calls replayed offline through the game's whole
// graph (Sound._renderTimeline, her own takes played too: Sound._deepOffline) four ways: the full mix, the full mix raw (no compressor or
// limiter), her steps alone, and the mix without her steps. Per heel strike (stepHeel, stepHeelRun, stepHeelSprint): the call's k and
// speed, its peak and RMS alone and in the mix over 70 ms from the call, and how far it lifts the mix over the same window without it.
// A take with a Sound.rushBreak also gets its launch window per 100 ms and the break alone by 0.5 s.
//   node dev/tools/vee-steps.mjs <capture dir> <take,take,...> [--json out.json] [--wav dir]
// MINEDIR=<dir>: any js/<f>.js there replaces the tree's (a before/after of audio.js).
import { open, ROOT } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i < 0 ? d : argv[i + 1]; }, pos = argv.filter((a, i) => !a.startsWith('--') && !(i && argv[i - 1].startsWith('--')));
const DIR = path.resolve(ROOT, pos[0]), TAKES = pos[1].split(','), JS = opt('--json'), WAV = opt('--wav');
const wav = (L, R, rate) => { const n = L.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); } return b; };
const run = await open({ path: '/#playground/1', w: 640, h: 360, gpu: true, wait: true, seed: 77 });
const all = {};
try {
  if (process.env.MINEDIR) { await run.page.route((u) => /\.js$/.test(new URL(u).pathname) && fs.existsSync(path.resolve(ROOT, process.env.MINEDIR, new URL(u).pathname.slice(1))), (r) => r.fulfill({ body: fs.readFileSync(path.resolve(ROOT, process.env.MINEDIR, new URL(r.request().url()).pathname.slice(1))), contentType: 'text/javascript' })); await run.page.reload(); }
  await run.page.waitForFunction(() => typeof Sound !== 'undefined' && Sound._renderTimeline && typeof Menu !== 'undefined' && Menu.ready && Game.state === 'play', null, { timeout: 120000 });
  await run.page.evaluate(() => { for (const n of ['stepHeel', 'stepHeelRun', 'stepHeelSprint', 'stepFore', 'stepCloth', 'stepClothRun', 'sheathSettle']) Sound.say(n, { k: 0.01 }); }); // (her takes wanted, rendered ahead)
  await run.page.waitForFunction(() => Sound.deepStats.ready > 0 && Sound.deepStats.queued === 0, null, { timeout: 60000 });
  for (const take of TAKES) {
    const frames = JSON.parse(fs.readFileSync(path.join(DIR, 'log', take + '.json'), 'utf8')).frames;
    const calls = frames.map((s, f) => [f, s.snd || [], { sp: Math.hypot(s.vx || 0, s.vz || 0), rush: !!s.rush, sprint: !!s.sprint }]);
    const r = await run.page.evaluate(async ({ calls }) => {
      const LEAD = 0.1, isStep = (k, a) => k === 'say' && /^(step|sheathSettle)/.test(a[0]), HEEL = /^stepHeel/;
      const ren = async (keep, raw) => { const ev = []; for (const [f, L] of calls) for (const [k, a] of L) if (typeof Sound[k] === 'function' && keep(k, a)) ev.push([LEAD + f / 60, () => Sound[k](...a)]);
        let sd = 12345; Math.random = () => { sd = (sd * 48271) % 2147483647; return sd / 2147483647; }; // (seeded: a before and an after render the same noise)
        Sound._deepOffline = true; try { return (await Sound._renderTimeline(ev, LEAD + calls.length / 60 + 0.5, { raw })).buf; } finally { Sound._deepOffline = false; } };
      const full = await ren(() => true), raw = await ren(() => true, true), alone = await ren(isStep), without = await ren((k, a) => !isStep(k, a));
      const win = (b, t, d = 0.07) => { const L = b.getChannelData(0), R = b.getChannelData(1), a = Math.floor(t * b.sampleRate), e = Math.min(L.length, a + Math.floor(d * b.sampleRate)); let s = 0, p = 0; for (let i = a; i < e; i++) { s += (L[i] * L[i] + R[i] * R[i]) / 2; p = Math.max(p, Math.abs(L[i]), Math.abs(R[i])); } return [10 * Math.log10(s / (e - a) + 1e-12), 20 * Math.log10(p + 1e-9)]; };
      const out = []; for (const [f, L, m] of calls) for (const [k, a] of L) if (k === 'say' && HEEL.test(a[0])) { const t = LEAD + f / 60, A = win(alone, t), F = win(full, t), W = win(without, t), Rw = win(raw, t);
        out.push({ f, name: a[0], k: a[1]?.k, sp: m.sp, rush: m.rush, sprint: m.sprint, aloneRms: A[0], alonePk: A[1], mixRms: F[0], mixPk: F[1], bgRms: W[0], rawPk: Rw[1], lift: F[0] - W[0] }); }
      // the launch window (a take with Sound.rushBreak): per 100 ms from the break for 2 s, the mix, the mix without her steps, her steps
      // alone; and the break alone (its own call), limited and raw, by 0.5 s
      const fb = calls.findIndex(([, L]) => L.some(([k]) => k === 'rushBreak')), win2 = [];
      let brk = null; if (fb >= 0) { const t0 = LEAD + fb / 60; for (let i = 0; i < 20; i++) { const t = t0 + i * 0.1; win2.push([i * 100, ...win(full, t, 0.1), ...win(without, t, 0.1), ...win(alone, t, 0.1)]); }
        const only = (raw) => ren((k) => k === 'rushBreak', raw), bl = await only(false), br = await only(true); brk = [0, 0.5, 1, 1.5].map((x) => [x, ...win(bl, t0 + x, 0.5), ...win(br, t0 + x, 0.5)]); }
      return { win2, brk, steps: out, L: Array.from(full.getChannelData(0)), R: Array.from(full.getChannelData(1)), rate: full.sampleRate };
    }, { calls });
    all[take] = { steps: r.steps, launch: r.win2, brk: r.brk };
    if (WAV) { fs.mkdirSync(path.resolve(ROOT, WAV), { recursive: true }); fs.writeFileSync(path.resolve(ROOT, WAV, take + '.wav'), wav(r.L, r.R, r.rate)); }
    console.log('==', take); for (const s of r.steps) console.log(String(s.f).padStart(4), s.name.padEnd(15), 'k', (s.k ?? 1).toFixed(2), 'v', s.sp.toFixed(1).padStart(5), s.rush ? 'R' : s.sprint ? 'S' : ' ', 'alone rms/pk', s.aloneRms.toFixed(1), s.alonePk.toFixed(1), '| mix rms/pk', s.mixRms.toFixed(1), s.mixPk.toFixed(1), 'bg', s.bgRms.toFixed(1), 'lift', s.lift.toFixed(1), 'rawPk', s.rawPk.toFixed(1));
    if (r.win2.length) { console.log('  launch window, from the break (ms): mix rms/pk | without steps rms/pk | steps alone rms/pk'); for (const w of r.win2) console.log('  ' + String(w[0]).padStart(5), w.slice(1).map((x) => x.toFixed(1).padStart(6)).join(' ')); }
    if (r.brk) { console.log('  the break alone (s from it, 0.5 s windows): limited rms/pk | raw rms/pk'); for (const w of r.brk) console.log('  ' + w[0].toFixed(1), w.slice(1).map((x) => x.toFixed(1).padStart(6)).join(' ')); }
  }
} finally { await run.close(); }
if (JS) fs.writeFileSync(path.resolve(ROOT, JS), JSON.stringify(all));
