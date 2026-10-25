// The mix's two halves measured (CS-050, 2026-10-25; js/audio.js "the mix"): the weight that grows, as the films measure it (the sub's
// length and the snap's height, RESEARCH "Jhanzou's Combat Gods"), for a charge's level tick and the blow it lands at levels 1, 3, 8 and
// 16, both heroes, and a blow by its power; then each duck's depth (a steady probe: dB = LU) and how long it takes to come back.
//   node dev/tools/run.mjs dev/scenarios/mix-weight.js
// sub: from the start until the band under 100 Hz falls 20 dB under its peak for good; snap: the peak above 2 kHz in the first 30 ms, dB;
// loud: the loudest 400 ms, dB RMS (report.mjs gives the LUFS).
Sound.init(); Sound.setVolume(0.8); Settings.set('bakeSfx', false);
await Sound._renderTimeline([[0.1, () => {}]], 0.3); // (the harness's first render waits on the page: a throwaway)
const lp = (x, f, sr) => { const a = Math.exp(-2 * Math.PI * f / sr), y = new Float32Array(x.length); let s1 = 0, s2 = 0; for (let i = 0; i < x.length; i++) { s1 = a * s1 + (1 - a) * x[i]; s2 = a * s2 + (1 - a) * s1; y[i] = s2; } return y; };
const db = (v) => 20 * Math.log10(v + 1e-9);
function measure(buf) {
  const sr = buf.sampleRate, L = buf.getChannelData(0), R = buf.getChannelData(1), m = new Float32Array(L.length); for (let i = 0; i < m.length; i++) m[i] = (L[i] + R[i]) / 2;
  const lo = lp(m, 100, sr), w = Math.round(sr * 0.01), env = []; for (let i = 0; i + w <= lo.length; i += w) { let s = 0; for (let j = i; j < i + w; j++) s += lo[j] * lo[j]; env.push(Math.sqrt(s / w)); }
  const pk = Math.max(...env); let last = 0; env.forEach((v, i) => { if (v > pk * 0.1) last = i; });
  const hi = new Float32Array(m.length), l2 = lp(m, 2000, sr); for (let i = 0; i < m.length; i++) hi[i] = m[i] - l2[i]; let on = 0; while (on < m.length && Math.abs(m[on]) < 1e-3) on++; let sp = 0; for (let i = on; i < Math.min(m.length, on + sr * 0.03); i++) sp = Math.max(sp, Math.abs(hi[i])); // (from the sound's onset: a Release lands after its breath)
  const W = Math.round(sr * 0.4); let best = 0, s = 0; for (let i = 0; i < m.length; i++) { s += m[i] * m[i]; if (i >= W) s -= m[i - W] * m[i - W]; if (i >= W - 1) best = Math.max(best, s); }
  return { sub: +((last + 1) / 100).toFixed(2), snap: +db(sp).toFixed(1), loud: +db(Math.sqrt(best / W)).toFixed(1) };
}
const POW = { 1: 0.75, 3: 1.28, 8: 2.6, 16: 4 }; // (game.js: a Release's power is its debt times 1 + 0.35 per level past one, over 8; debt 6)
const cases = [];
for (const L of [1, 3, 8, 16]) {
  cases.push([`tick L${L}`, () => Sound.releaseLevel(L), 1.5]);
  cases.push([`Vee's Release L${L}`, () => { Sound._charged(L); Sound.release({ power: POW[L] }); }, 4]);
  cases.push([`Clyde's Sun Gun L${L}`, () => { Sound._charged(L); Sound.say('cannonFire', { k: 1 }); }, 4]);
}
for (const p of [1, 1.5, 2, 3]) cases.push([`a blow, power ${p}`, () => Sound.say('hit', { power: p, cut: 0 }), 1.5]);
for (const k of [0, 0.5, 1]) cases.push([`Clyde's limb, k ${k}`, () => Sound.say('pBrute', { limb: 'bar', k }), 1.5]);
for (const p of [1, 2]) cases.push([`Clyde's shot, power ${p}`, () => Sound.say('shotHit', { power: p }), 1.5]);
const out = {};
for (const on of [true, false]) {
  Settings.set('soundMix', on); const T = {};
  for (const [name, fn, sec] of cases) { if (!on && / L(1|16)$|power (1\.5|3)|k 0\.5/.test(name)) continue; const ms = []; for (let i = 0; i < 2; i++) ms.push(measure(await Sound._render(fn, sec))); T[name] = { sub: Math.max(...ms.map((x) => x.sub)), snap: Math.max(...ms.map((x) => x.snap)), loud: Math.max(...ms.map((x) => x.loud)) }; }
  out[on ? 'mix' : 'classic'] = T;
}
Settings.set('soundMix', true);
const ducks = {
  'parry: music and rain': await Sound._duckTrace(() => Sound.parry({})),
  'heavy parry: music and rain': await Sound._duckTrace(() => Sound.parryHeavy({})),
  'Release L1: music and rain': await Sound._duckTrace(() => { Sound._charged(1); Sound.release({ power: 0.75 }); }),
  'Release L8: music and rain': await Sound._duckTrace(() => { Sound._charged(8); Sound.release({ power: 2.6 }); }),
  'your blow: the enemies': await Sound._duckTrace(() => Sound.say('hit', { power: 1 }), { path: 'enemy' }),
  'your heavy blow: the enemies': await Sound._duckTrace(() => Sound.say('hit', { power: 2 }), { path: 'enemy' }),
  'an enemy hit: no duck': await Sound._duckTrace(() => Sound.enemyHit({}), { path: 'bed' }),
};
Settings.set('soundMix', false); const off = await Sound._duckTrace(() => Sound.parry({})); Settings.set('soundMix', true);
return { weight: out, ducks, duckOffWithTheMixOff: off, curve: Object.fromEntries([1, 3, 8, 16].map((e) => [e, Sound.weightOf(e)])) };
