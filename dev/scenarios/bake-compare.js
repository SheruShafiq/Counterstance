// Cached sounds against the same sounds made live (CS-183): level (peak, RMS), brightness (spectral centroid) and length, averaged
// over takes, for each cached action in the set that's on. A cached take is the same synthesis rendered once, so they should match.
//   node dev/tools/run.mjs dev/scenarios/bake-compare.js [--arg classic=1]
Sound.init(); Sound.setVolume(0.8); Settings.set('classicSfx', !!ARGS.classic);
const names = [...Sound.GUN_SOUNDS, ...Sound.FIGHT_SOUNDS]; Settings.set('bakeSfx', true); await Sound.prebake(names);
const SR = Sound._kit.ctx.sampleRate; // rendered at the live rate (a few sounds scale with it)
const fn = (n) => (n in Sound.SFX ? () => Sound.say(n, { pan: 0 }) : () => Sound[n]({ pan: 0 }));
const stats = (buf) => { const d = buf.getChannelData(0), e = buf.getChannelData(1), R = buf.sampleRate; let pk = 0, ss = 0, last = 0; for (let i = 0; i < d.length; i++) { const v = (d[i] + e[i]) / 2; if (Math.abs(v) > pk) pk = Math.abs(v); ss += v * v; if (Math.abs(v) > 1e-3) last = i; } // brightness: zero crossings per second of the louder part
  let zc = 0, n = 0; for (let i = 1; i < last; i++) { const v = (d[i] + e[i]) / 2, u = (d[i - 1] + e[i - 1]) / 2; if (Math.abs(v) > pk * 0.05) { n++; if ((v > 0) !== (u > 0)) zc++; } }
  return { pk: 20 * Math.log10(pk + 1e-9), rms: 10 * Math.log10(ss / d.length + 1e-12), zc: n ? zc / n * R / 2 : 0, len: last / R }; };
const avg = (a) => { const o = {}; for (const k of Object.keys(a[0])) o[k] = a.reduce((s, x) => s + x[k], 0) / a.length; return o; };
const rows = [];
for (const n of names) {
  const live = [], bake = [];
  for (let i = 0; i < 6; i++) { Settings.set('bakeSfx', false); live.push(stats(await Sound._render(() => { Sound._force(true); fn(n)(); }, 2, { rate: SR }))); Settings.set('bakeSfx', true); bake.push(stats(await Sound._render(() => { Sound._force(true); fn(n)(); }, 2, { rate: SR }))); }
  const L = avg(live), B = avg(bake);
  rows.push(`${n.padEnd(14)} peak ${L.pk.toFixed(1)} / ${B.pk.toFixed(1)}  rms ${L.rms.toFixed(1)} / ${B.rms.toFixed(1)}  bright ${Math.round(L.zc)} / ${Math.round(B.zc)} Hz  len ${L.len.toFixed(2)} / ${B.len.toFixed(2)} s  ${Math.abs(L.rms - B.rms) > 0.5 ? '  <-- level' : ''}`);
}
Settings.set('classicSfx', true);
return { set: ARGS.classic ? 'classic' : 'new', note: 'live / cached', rows, stats: Sound.bakeStats() };
