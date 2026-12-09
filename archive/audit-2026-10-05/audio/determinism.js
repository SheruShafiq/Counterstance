Sound.init(); const K = Sound._kit;
const prng = (s) => () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = async (fn, raw) => { const mr = Math.random, ar = window.__audioRnd; Math.random = window.__audioRnd = prng(5); let p; try { p = Sound._render(fn, 2.6, { raw }); } finally { Math.random = mr; window.__audioRnd = ar; } return (await p).getChannelData(0).slice(); };
const diff = (a, b) => { let m = 0, at = -1; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d > m) { m = d; at = i; } } return { maxDiff: +m.toExponential(2), at: +(at / 44100).toFixed(3) }; };
const out = {};
for (const [name, fn] of [['tone', () => K.tone({ f: 440, d: 0.5, gain: 0.3, dest: K.out('sfx', 0) })], ['toneVerb', () => K.tone({ f: 440, d: 0.5, gain: 0.3, dest: K.out('sfx', 0), verbAmt: 0.5 })], ['noise', () => K.noise({ d: 0.3, gain: 0.3, dest: K.out('sfx', 0) })], ['parry', () => Sound.parry({})]]) {
  for (const raw of [false, true]) { const a = await R(fn, raw), b = await R(fn, raw); out[name + (raw ? '_raw' : '_chain')] = diff(a, b); }
}
return out;
