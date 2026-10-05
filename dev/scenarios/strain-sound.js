// The body straining past the old ceilings (2026-10-05): a 4 s charge rendered offline, the held bed rising from the ceiling to level
// 30 with a tick every 0.4 s, beside the dive's drone over the same 4 s (the user's reference for "full"). Loudness (RMS dB) per half
// second and the energy's centre (Hz), so the build and the darkness are numbers.
//   node dev/tools/run.mjs dev/scenarios/strain-sound.js [--arg kind=jump|rush|wheel|wave|dive]
Sound.init(); Sound.setVolume(0.8);
const kinds = ARGS.kind ? [ARGS.kind] : ['dive', 'jump', 'rush', 'wheel', 'wave'], SEC = 4.5, out = {};
const from = { jump: 5, rush: 5, wheel: 4, wave: 6 };
for (const kind of kinds) {
  const ev = [];
  for (let t = 0.05; t < 4; t += 1 / 30) { const u = t / 4; ev.push([t, kind === 'dive' ? () => Sound.diveDrone(20 + 60 * u) : () => Sound.strainHold(kind, from[kind] + 25 * u, from[kind])]); }
  if (kind !== 'dive') for (let t = 0.4; t < 4; t += 0.4) ev.push([t, () => Sound.strain(from[kind] + 25 * t / 4, { from: from[kind], d: 0.35, gain: 0.3, kind })]);
  ev.push([4.02, kind === 'dive' ? () => Sound.diveDrone(0) : () => Sound.strainHold(kind, 0, from[kind])]);
  const r = await Sound._renderTimeline(ev, SEC), d = r.buf.getChannelData(0), W = 22050, rows = [];
  for (let w = 0; w + W <= 4 * 44100; w += W) {
    let s = 0, zc = 0; for (let i = w; i < w + W; i++) { s += d[i] * d[i]; if (i > w && (d[i] >= 0) !== (d[i - 1] >= 0)) zc++; }
    rows.push(`${(w / 44100).toFixed(1)}s ${(10 * Math.log10(s / W + 1e-12)).toFixed(1)} dB ~${Math.round(zc / 2 / 0.5)} Hz`);
  }
  out[kind] = { peak: r.peak, bad: r.bad, threw: r.threw, rows: rows.join(' | ') };
}
return out;
