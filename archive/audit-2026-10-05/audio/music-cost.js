// Audit experiment (audio): what the synth orchestra costs to render, and how wide/balanced it is, using the trailer's song
// (dev/trailer/music_trailer.js, spliced into an in-memory copy of js/music.js exactly as dev/trailer/render_music.mjs does).
const AA = await import('/dev/lab/audio-analysis.js');
let src = await (await fetch('/js/music.js')).text(); const song = await (await fetch('/dev/trailer/music_trailer.js')).text();
src = src.replace('  const mk = {};', '  const mk = {};\n' + song).replace('const Music = (', 'window.MusicT = (');
(0, eval)(src);
Sound.init();
const S = MusicT.song('trailer'), out = { events: S.ev.length, songSeconds: S.len };
const byFn = {}; for (const e of S.ev) byFn[e.fn] = (byFn[e.fn] || 0) + 1; out.eventsByInstrument = byFn;
for (const [from, secs] of [[16, 4], [16, 8], [16, 12]]) { const t0 = performance.now(); const buf = await MusicT.render('trailer', from, secs); out[`render_${secs}s_ms`] = Math.round(performance.now() - t0); out.last = buf; }
const buf = out.last; delete out.last;
const L = buf.getChannelData(0), R = buf.getChannelData(1); let lr = 0, ll = 0, rr = 0, mm = 0, ss = 0;
for (let i = 0; i < L.length; i++) { lr += L[i] * R[i]; ll += L[i] * L[i]; rr += R[i] * R[i]; const m = (L[i] + R[i]) / 2, s = (L[i] - R[i]) / 2; mm += m * m; ss += s * s; }
out.lrCorrelation = +(lr / Math.sqrt(ll * rr)).toFixed(3); out.sideUnderMidDb = +(10 * Math.log10(mm / (ss + 1e-12))).toFixed(1);
const m = AA.analyse(buf).m; out.bands = Object.fromEntries(Object.entries(m.bands).map(([k, v]) => [k, Math.round(v * 100) + '%'])); out.centroid = Math.round((m.centroidEarlyHz + m.centroidLateHz) / 2);
// nodes made per second of music (each instrument call builds its own oscillators, filters, gains)
const c = new OfflineAudioContext(2, 44100, 44100); let nodes = 0; for (const k of ['createOscillator', 'createGain', 'createBiquadFilter', 'createBufferSource', 'createWaveShaper', 'createConvolver', 'createDynamicsCompressor']) { const f = c[k].bind(c); c[k] = (...a) => { nodes++; return f(...a); }; }
const ev = S.ev.filter((e) => e.t >= 16 && e.t < 28); out.eventsIn12s = ev.length;
return out;
