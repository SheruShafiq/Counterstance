// The charge beats' sounds over the fight's score (CS-239, FB-1002, 2026-10-19; HQ: "Measure with the fight music on"): the score rendered
// offline through a fight and into a gather (js/fightmusic.js lowpasses it to 420 Hz there, CS-020), the gather's own sound beside it, and
// each beat's sound rendered alone (the master's compressor and limiter left out of both, so they add as they would before it). Per band,
// each sound's level against the bed (the score plus the gather's own) over the sound's loudest 400 ms: how far over or under it sits.
// The masking tool (dev/lab/mask.js) needs rewiring since CS-228; this is its question asked of three sounds by hand.
//   node dev/tools/run.mjs dev/scenarios/beat-sounds.js
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const P = Player; place(-95, 4, 0); const SR = 48000, LEN = 16, octx = new OfflineAudioContext(2, SR * LEN, SR);
FightMusic.test({ ctx: octx }); __run(1 / 60); await FightMusic.loaded(); for (let i = 0; i < 8; i++) await null; __run(1 - 1 / 60);
const foes = []; for (let i = 0; i < 3; i++) { const e = Enemies.spawn('ronin', P.x + (i - 1) * 2, P.z - 7, { spawn: 'none' }); e.hp = e.maxHp = 9999; e.cooldown = 99; foes.push(e); }
const pin = () => { for (const e of foes) { e.cooldown = 99; if (Math.hypot(e.x - P.x, e.z - P.z) > 9) { e.x = P.x + 3; e.z = P.z - 6; } } P.hp = P.maxHp; };
__run(4, pin); for (const w of ['light', 'medium', 'heavy']) { Sound.parry({ weight: w }); __run(0.7, pin); } __run(2, pin); // the score in, and hot
const tG = FightMusic.now; Sound.gatherStart(); __run(4, pin); Sound.gatherStop(true); // the gather: the score's 420 Hz build
const music = await octx.startRendering(), r0 = Math.round(tG * SR);
const gatherOwn = await Sound._render(() => Sound.gatherStart(), 4, { rate: SR, raw: true }); Sound.gatherStop(true);
const BANDS = [['sub', 20, 100], ['low', 100, 420], ['mid', 420, 2000], ['high', 2000, 8000], ['air', 8000, 16000]];
const band = async (buf, f0, f1, from = 0, len = buf.length - from) => { // the RMS of a stretch of a buffer within a band (two 4th-order filters)
  const o = new OfflineAudioContext(1, len, SR), b = o.createBuffer(1, len, SR); b.copyToChannel(buf.getChannelData(0).subarray(from, from + len), 0);
  const s = o.createBufferSource(); s.buffer = b; let n = s; for (const [t, f] of [['highpass', f0], ['highpass', f0], ['lowpass', f1], ['lowpass', f1]]) { const q = o.createBiquadFilter(); q.type = t; q.frequency.value = f; n.connect(q); n = q; }
  n.connect(o.destination); s.start(); const d = (await o.startRendering()).getChannelData(0); let e = 0; for (let i = 0; i < d.length; i++) e += d[i] * d[i]; return 10 * Math.log10(e / d.length + 1e-12);
};
const loudest = (buf) => { const d = buf.getChannelData(0), W = Math.round(0.4 * SR); let best = 0, at = 0, e = 0; for (let i = 0; i < d.length; i++) { e += d[i] * d[i]; if (i >= W) e -= d[i - W] * d[i - W]; if (e > best) { best = e; at = i - W + 1; } } return Math.max(0, at); };
const sum = (a, b, aFrom, bFrom, len) => { const o = new AudioBuffer({ numberOfChannels: 1, length: len, sampleRate: SR }), x = o.getChannelData(0), A = a.getChannelData(0), B = b.getChannelData(0); for (let i = 0; i < len; i++) x[i] = (A[aFrom + i] || 0) + (B[bFrom + i] || 0); return o; };
const out = {}, W = Math.round(0.4 * SR);
for (const [name, fn, at] of [['beatFist', () => Sound.beatFist(), 0.5], ['beatFlare', () => { Sound.beatFlare(); setTimeout(() => Sound.beatFlareEnd(), 2500); }, 0.2], ['beatCatch', () => Sound.beatCatch(0), 0.5]]) {
  const snd = await Sound._render(fn, 3, { rate: SR, raw: true }), i = loudest(snd), g0 = Math.round(at * SR) + i; // (the bed: the score that far into the gather, with the gather's own sound)
  const beds = { gather: sum(music, gatherOwn, r0 + g0, g0, W), fight: sum(music, gatherOwn, r0 - Math.round(1.5 * SR), gatherOwn.length, W) }; // (the gather's: the score lowpassed with the gather's own sound; the fight's: the hot score a moment before)
  for (const k in beds) { const row = []; for (const [b, f0, f1] of BANDS) { const s = await band(snd, f0, f1, i, W), m = await band(beds[k], f0, f1); row.push(`${b} ${s < -80 ? '-' : (s - m >= 0 ? '+' : '') + (s - m).toFixed(1)}`); } out[name + ' · ' + k] = row.join(' · '); }
}
const bedRow = []; for (const [b, f0, f1] of BANDS) bedRow.push(`${b} ${(await band(music, f0, f1, r0 + SR, SR)).toFixed(1)}`);
return { note: 'each sound over the bed, dB in each band (sub <100 Hz, low <420, mid <2k, high <8k, air)', bed: `the score 1 s into the gather, dBFS by band: ${bedRow.join(' · ')}`, ...out, errs: __errs.slice(0, 3) };
