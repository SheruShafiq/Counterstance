// The bowstring (CS-020, 2026-10-24): a Counter's gather as a Shepard-Risset build in the fight music, landing on E on the release's own
// frame; a broken gather falls; co-op, two hands at once. Scripted gathers of 0.5, 2 and 6 s with a release, one broken, then the
// partner's, on the game's clock (the decisions) or, --arg render=1, rendered with the real stems into an OfflineAudioContext
// (--arg save=1 returns the render as base64 16-bit PCM, `wav`, for dev/refs/music/takes/bowstring-*.mp3).
//   node dev/tools/run.mjs dev/scenarios/bowstring.js [--arg render=1 [--arg save=1]]
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
if (ARGS.off) Settings.v.bowstring = false; // (the same script without the string: the layers alone, to measure the build against)
const P = Player; place(-95, 4, 0); const SR = 48000, LEN = 56, octx = ARGS.render ? new OfflineAudioContext(2, SR * LEN, SR) : null;
if (octx) { FightMusic.test({ ctx: octx }); __run(1 / 60); await FightMusic.loaded(); FightMusic.solo = !!ARGS.solo; /* (--arg solo=1: the string alone, the stems muted, to measure it) */ for (let i = 0; i < 8; i++) await null; __run(1 - 1 / 60); } else { FightMusic.test(true); __run(1); }
const FM = FightMusic, L = FM.log, fails = [], note = (ok, what) => { if (!ok) fails.push(what); return ok; };
const foes = []; for (let i = 0; i < 3; i++) { const e = Enemies.spawn('ronin', P.x + (i - 1) * 2, P.z - 7, { spawn: 'none' }); e.hp = e.maxHp = 9999; foes.push(e); }
const pin = () => { for (const e of foes) { e.cooldown = 99; if (Math.hypot(e.x - P.x, e.z - P.z) > 9) { e.x = P.x + 3; e.z = P.z - 6; } } P.hp = P.maxHp; };
__run(5, pin); for (const w of ['light', 'medium', 'heavy']) { Sound.parry({ weight: w }); __run(0.7, pin); } __run(3, pin);
const marks = [], out = [];
const gather = (held, how) => { const t = FM.now; Sound.gatherStart(); __run(held, pin); const tr = FM.now;
  if (how === 'release') { Game.startCounter(1); } else Sound.gatherStop(); marks.push({ held, how, t: +t.toFixed(3), release: +tr.toFixed(3) }); __run(how === 'release' ? 2.5 : 1.5, pin); marks[marks.length - 1].grid = L.filter((e) => e.k === 'grid' && e.why === 'counter' && e.at >= t).length; return tr; };
for (const [h, how] of [[0.5, 'release'], [2, 'release'], [6, 'release'], [2, 'broken']]) { gather(h, how); __run(2.5, pin); if (P.state !== 'free') { P.state = 'free'; } }
// co-op: two hands at once, a fifth apart; the partner's lands on their own
let pst = 'free'; const dh = Object.getOwnPropertyDescriptor(Partner, 'here'), ds = Object.getOwnPropertyDescriptor(Partner, 'state'); /* (their hand, stubbed: the getters read the net) */ Object.defineProperty(Partner, 'here', { get: () => true, configurable: true }); Object.defineProperty(Partner, 'state', { get: () => pst, configurable: true });
Sound.gatherStart(); __run(0.6, pin); pst = 'gather'; __run(1.5, pin); const two = FM.voices.slice(); note(two.length === 2 && two.includes('partner'), `two hands at once: ${two}`);
const tp = FM.now; pst = 'release'; __run(0.1, pin); Sound.gatherStop(); __run(2, pin); pst = 'free'; __run(0.2, pin); // (their release: their string lands, mine falls as a broken one)
Object.defineProperty(Partner, 'here', dh); Object.defineProperty(Partner, 'state', ds);
const bowEv = L.filter((e) => e.k === 'bow');
for (const m of marks.filter((m) => m.how === 'release')) { const e = bowEv.find((e) => e.bow === 'land' && Math.abs(e.at - m.release) < 1e-9); note(!!e, `no landing on the release frame ${m.release}`); if (e) m.latency = +((e.at - m.release) * 1000).toFixed(3); }
note(bowEv.some((e) => e.bow === 'land' && e.who === 'partner' && e.at >= tp && e.at < tp + 0.2), 'the partner string did not land'); note(bowEv.filter((e) => e.bow === 'fall').length >= 1, 'the broken gather did not fall'); note(bowEv.filter((e) => e.bow === 'draw').length >= 6, 'a draw per gather');
for (const m of marks) note(m.held < 1 || (m.grid >= 1) === (m.how === 'release'), `the grid restarts on the strike alone: ${JSON.stringify(m)}`);
let render = null;
if (octx) {
  const buf = await octx.startRendering(), ch = [buf.getChannelData(0), buf.getChannelData(1)];
  const rms = (a, b) => { const i0 = Math.max(0, Math.round(a * SR)), i1 = Math.min(buf.length, Math.round(b * SR)); let s2 = 0; for (let i = i0; i < i1; i++) s2 += (ch[0][i] ** 2 + ch[1][i] ** 2) / 2; return +(10 * Math.log10(s2 / Math.max(1, i1 - i0) + 1e-12)).toFixed(1); };
  const onset = (t) => { const w = Math.round(0.01 * SR); let base = 0; const i0 = Math.round((t - 0.05) * SR); for (let i = i0; i < i0 + w; i++) base = Math.max(base, Math.abs(ch[0][i])); const thr = Math.max(base * 1.8, 0.01); for (let i = Math.round(t * SR); i < Math.round((t + 0.05) * SR); i++) if (Math.abs(ch[0][i]) > thr || Math.abs(ch[1][i]) > thr) return i / SR; return null; };
  for (const m of marks) { const dm = (t0, t1) => rms(t0, t1); m.build = dm(m.release - Math.min(m.held, 1), m.release); m.before = rms(m.t - 1, m.t); m.after = dm(m.release, m.release + 0.3); if (m.how === 'release') { const o = onset(m.release); m.audioLatencyMs = o === null ? null : +((o - m.release) * 1000).toFixed(2); } }
  let peak = 0; for (const c of ch) for (let i = 0; i < c.length; i++) peak = Math.max(peak, Math.abs(c[i])); render = { peakDb: +(20 * Math.log10(peak)).toFixed(1) };
  if (ARGS.save) { const g = peak > 0.89 ? 0.89 / peak : 1, n = buf.length, pcm = new Int16Array(n * 2); for (let i = 0; i < n; i++) { pcm[2 * i] = Math.round(ch[0][i] * g * 32767); pcm[2 * i + 1] = Math.round(ch[1][i] * g * 32767); }
    const u8 = new Uint8Array(pcm.buffer); let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); render.wav = btoa(bin); render.sr = SR; }
}
FM.test(false);
return { ok: fails.length === 0, fails, marks, render, bow: bowEv.map((e) => `${e.bow} ${e.who} at ${e.at.toFixed(3)}${e.held !== undefined ? ' held ' + e.held : ''}`) };
