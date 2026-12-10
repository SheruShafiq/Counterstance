// Vee's footfalls measured in the live mix, as you'd hear them: the game played in real time on the RTX 4090 (keys held as a player
// would), the page's audio tapped where it leaves for the speakers (after the master's compressor and limiter: every bed, her own takes,
// the limiter's pull), and each heel strike's 70 ms against the 70 ms before it. Offline renders (vee-snd, vee-steps) miss the held beds.
//   node dev/tools/vee-steps-live.mjs <walk|jog|sprint|ultra|ramp,...> [--json out.json] [--wav dir] [--debt 30]
// MINEDIR=<dir>: any js/<f>.js there replaces the tree's (a before/after).
import { open, ROOT } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i < 0 ? d : argv[i + 1]; }, pos = argv.filter((a, i) => !a.startsWith('--') && !(i && argv[i - 1].startsWith('--')));
const GAITS = (pos[0] || 'walk,jog,sprint,ultra').split(','), JS = opt('--json'), WAV = opt('--wav'), DEBT = +opt('--debt', 30);
const wav = (L, R, rate) => { const n = L.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); } return b; };
// the tap: whatever connects to a context's destination goes through one ScriptProcessor that keeps the samples while recording
const TAP = () => {
  const C = AudioNode.prototype.connect; window.__tap = { on: false, L: [], R: [], t0: null, rate: 0 };
  AudioNode.prototype.connect = function (d, ...a) {
    if (!this.__isTap && !(this.context instanceof OfflineAudioContext) && d && d === this.context.__mute) { // (headless.mjs's door: a context's destination is a gain at 0, __mute)
      const c = this.context; if (!c.__tap) { const p = c.createScriptProcessor(4096, 2, 2); p.__isTap = true; window.__tap.rate = c.sampleRate;
        p.onaudioprocess = (e) => { const T = window.__tap; for (let ch = 0; ch < 2; ch++) e.outputBuffer.getChannelData(ch).set(e.inputBuffer.getChannelData(ch)); if (!T.on) return; if (T.t0 == null) T.t0 = e.playbackTime; T.L.push(...e.inputBuffer.getChannelData(0)); T.R.push(...e.inputBuffer.getChannelData(1)); };
        C.call(p, c.destination); c.__tap = p; window.__tap.ctx = c; }
      return C.call(this, c.__tap, ...a);
    }
    return C.call(this, d, ...a);
  };
};
const PLANS = { // [seconds from start, key, down?] and how long to record
  walk: { keys: [[0, 'AltLeft', 1], [0.05, 'AltLeft', 0], [0, 'KeyW', 1]], rec: [1.5, 5] },
  jog: { keys: [[0, 'KeyW', 1]], rec: [1.5, 5] },
  sprint: { keys: [[0, 'KeyW', 1], [0.5, 'ShiftLeft', 1], [0.55, 'ShiftLeft', 0]], rec: [2.5, 6] },
  ramp: { keys: [[0, 'AltLeft', 1], [0.05, 'AltLeft', 0], [0, 'KeyW', 1], [2, 'AltLeft', 1], [2.05, 'AltLeft', 0], [4, 'ShiftLeft', 1], [4.05, 'ShiftLeft', 0], [6, 'ShiftLeft', 1], [9, 'ShiftLeft', 0]], rec: [0.2, 13] }, // (walk 2 s, jog 2, sprint 2, the charge 3, the ultra sprint; walk is a toggle: Alt tapped)
  ultra: { keys: [[0, 'KeyW', 1], [0.5, 'ShiftLeft', 1], [0.55, 'ShiftLeft', 0], [1.6, 'ShiftLeft', 1], [5.6, 'ShiftLeft', 0]], rec: [5.2, 9.5] },
};
const all = {};
for (const g of GAITS) {
  const run = await open({ path: '/#playground/' + (process.env.ST || 2), w: 960, h: 540, gpu: true, wait: true, seed: 77 });
  try {
    await run.page.addInitScript(TAP);
    if (process.env.MINEDIR) await run.page.route((u) => /\.js$/.test(new URL(u).pathname) && fs.existsSync(path.resolve(ROOT, process.env.MINEDIR, new URL(u).pathname.slice(1))), (r) => r.fulfill({ body: fs.readFileSync(path.resolve(ROOT, process.env.MINEDIR, new URL(r.request().url()).pathname.slice(1))), contentType: 'text/javascript' }));
    await run.page.reload();
    await run.page.waitForFunction(() => typeof Sound !== 'undefined' && Menu?.ready && Game.state === 'play' && !Loading.busy, null, { timeout: 180000 });
    await run.page.mouse.click(480, 270); await run.page.keyboard.press('KeyM'); await run.page.keyboard.press('KeyM'); // (a gesture: the audio starts)
    await run.page.evaluate(() => { for (const n of ['stepHeel', 'stepHeelRun', 'stepHeelSprint', 'stepFore', 'stepCloth', 'stepClothRun']) Sound.say(n, { k: 0.001 }); });
    await run.page.waitForFunction(() => Sound.started && Sound.deepStats.ready > 0 && Sound.deepStats.queued === 0, null, { timeout: 60000 });
    await run.page.waitForTimeout(1500);
    await run.page.evaluate((DEBT) => { // the heel strikes logged on the audio clock, with the speed; Weight to burn for the rush
      window.__steps = []; window.__spd = []; window.__brk = []; { const b = Sound.rushBreak; Sound.rushBreak = function () { window.__brk.push(Sound.now()); return b.apply(this, arguments); }; } Settings.set('muteAway', false); Sound.setMuted(false); if (typeof Combat !== 'undefined') Combat.debt = DEBT;
      const say = Sound.say; Sound.say = function (n, o = {}) { if (/^stepHeel/.test(n)) window.__steps.push([Sound.now(), n, o.k, Math.hypot(Player.vx, Player.vz), !!Player.rush, !!Player.sprint]); return say.apply(this, arguments); };
      setInterval(() => window.__spd.push([Sound.now(), +Math.hypot(Player.vx, Player.vz).toFixed(1), +(Player.rushBonus || 0).toFixed(1), Player.state, +Player.coilT.toFixed(2), Combat.debt, Input.held('dash'), Input.held('fwd')]), 100);
    }, DEBT);
    const P = PLANS[g], t0 = Date.now(), at = (s) => new Promise((r) => setTimeout(r, Math.max(0, t0 + s * 1000 - Date.now())));
    const ev = [...P.keys.map(([s, k, d]) => [s, () => (d ? run.page.keyboard.down(k) : run.page.keyboard.up(k))]), [P.rec[0], () => run.page.evaluate(() => { const T = window.__tap; T.on = true; T.t0 = null; T.L = []; T.R = []; const c = T.ctx, m = c.createConstantSource(); m.offset.value = 4; m.connect(c.__tap); T.mark = c.currentTime + 0.25; m.start(T.mark); m.stop(T.mark + 0.005); /* the marker: a 5 ms step at a known clock time, straight into the tap */ })], [P.rec[1], () => run.page.evaluate(() => { window.__tap.on = false; })]].sort((a, b) => a[0] - b[0]);
    for (const [s, f] of ev) { await at(s); await f(); }
    const r = await run.page.evaluate(() => { const T = window.__tap; return { L: T.L, R: T.R, t0: T.t0, rate: T.rate, mark: T.mark, steps: window.__steps, spd: window.__spd, brk: window.__brk }; });
    const dB = (x) => 10 * Math.log10(x + 1e-12), win = (t, d) => { const a = Math.round((t - r.t0) * r.rate), e = a + Math.round(d * r.rate); if (a < 0 || e > r.L.length) return null; let s = 0, p = 0; for (let i = a; i < e; i++) { s += (r.L[i] ** 2 + r.R[i] ** 2) / 2; p = Math.max(p, Math.abs(r.L[i]), Math.abs(r.R[i])); } return [dB(s / (e - a)), 20 * Math.log10(p + 1e-9)]; };
    // the log's audio clock against the recording: the tap hears a block some buffers after the clock that scheduled it; the marker says how far
    let mi = -1; for (let i = 0; i < r.L.length; i++) if (r.L[i] > 3 && r.R[i] > 3) { mi = i; break; } if (mi < 0) throw Error('marker not found (' + g + ', ' + r.L.length + ' samples)');
    for (let i = mi; i < mi + Math.round(0.006 * r.rate); i++) { r.L[i] = 0; r.R[i] = 0; } // (the marker out of the recording)
    const off = r.t0 + mi / r.rate - r.mark; // (win reads (t - t0) * rate: a clock time t lands at sample (t - mark) * rate + mi)
    const W = 0.04, rows = []; for (const [t, n, k, sp, rush, spr] of r.steps) { const A = win(t + off, W), B = win(t + off - W - 0.005, W); if (!A || !B) continue; rows.push({ t, n, k: +(k ?? 1).toFixed(3), sp: +sp.toFixed(1), rush, spr, rms: +A[0].toFixed(1), pk: +A[1].toFixed(1), bg: +B[0].toFixed(1), bgPk: +B[1].toFixed(1), lift: +(A[0] - B[0]).toFixed(1), pkLift: +(A[1] - B[1]).toFixed(1) }); }
    console.log('clock offset', off.toFixed(3), 's');
    // the launch window: per 100 ms from the barrier break (Sound.rushBreak) for 2.5 s, the mix, and the heel strikes in it with their lift
    const launch = []; if (r.brk.length) { const b = r.brk[r.brk.length - 1]; for (let i = 0; i < 25; i++) { const t = b + i * 0.1, A = win(t + off, 0.1); if (!A) continue; const st = r.steps.filter(([u]) => u >= t && u < t + 0.1).map(([u]) => rows.find((x) => Math.abs(x.t - u) < 1e-6)).filter(Boolean);
      launch.push({ ms: i * 100, rms: +A[0].toFixed(1), pk: +A[1].toFixed(1), stepPk: st.map((x) => x.pk), stepLift: st.map((x) => x.pkLift) }); }
      console.log('  launch window (ms from the break): mix rms pk | its heel strikes: peak, lift over the 40 ms before'); for (const w of launch) console.log('  ' + String(w.ms).padStart(5), String(w.rms).padStart(6), String(w.pk).padStart(6), '|', w.stepPk.join(' '), '|', w.stepLift.join(' ')); }
    all[g] = { rows, spd: r.spd, launch };
    if (WAV) { fs.mkdirSync(path.resolve(ROOT, WAV), { recursive: true }); fs.writeFileSync(path.resolve(ROOT, WAV, g + '.wav'), wav(r.L, r.R, r.rate)); }
    if (process.env.DBG) console.log(await run.page.evaluate(() => { const T = window.__tap; let m = 0; for (const v of T.L) m = Math.max(m, Math.abs(v)); return { max: m, n: T.L.length, t0: T.t0, rate: T.rate, st: Sound.started, muted: Sound.muted, steps0: window.__steps[0]?.[0], master: Settings.get('volume') }; }));
    console.log('==', g, 'recorded', (r.L.length / r.rate).toFixed(1), 's, speeds', r.spd.filter((_, i) => i % 5 === 0).map((s) => s.slice(1).join('/')).join(' '));
    for (const x of rows) console.log(' ', x.n.padEnd(15), 'k', x.k.toFixed(2), 'v', String(x.sp).padStart(5), x.rush ? 'R' : x.spr ? 'S' : ' ', 'mix rms', x.rms, 'pk', x.pk, '| before rms', x.bg, 'pk', x.bgPk, '| lift rms', x.lift, 'pk', x.pkLift);
  } finally { await run.close(); }
}
if (JS) fs.writeFileSync(path.resolve(ROOT, JS), JSON.stringify(all));
