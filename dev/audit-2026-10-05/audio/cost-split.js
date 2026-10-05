Sound.init(); const K = Sound._kit, out = {};
let t0 = performance.now(); for (let k = 0; k < 5; k++) { K.makeNoise('white'); K.makeNoise('pink'); K.makeNoise('brown', 4); } out.makeNoiseAll3Ms = +((performance.now() - t0) / 5).toFixed(1);
const ir = (() => { const c = Sound.ctx, L = Math.floor(44100 * 3.2), b = c.createBuffer(2, L, 44100); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); } return b; })();
const conv = async (n) => { const c = new OfflineAudioContext(2, Math.ceil(44100 * 2.6), 44100); for (let k = 0; k < n; k++) { const v = c.createConvolver(); v.buffer = ir; const o = c.createOscillator(); o.connect(v); v.connect(c.destination); o.start(); } const t = performance.now(); await c.startRendering(); return performance.now() - t; };
out.oneConvolver3s2Ms = +(await conv(1)).toFixed(1); out.twoConvolversMs = +(await conv(2)).toFixed(1);
const comp = async () => { const c = new OfflineAudioContext(2, Math.ceil(44100 * 2.6), 44100); const o = c.createOscillator(); const a = c.createDynamicsCompressor(), b = c.createDynamicsCompressor(); o.connect(a); a.connect(b); b.connect(c.destination); o.start(); const t = performance.now(); await c.startRendering(); return performance.now() - t; };
out.twoCompressorsMs = +(await comp()).toFixed(1);
// the parry itself without the game chain: kit calls straight into an offline context's destination are not possible (the kit reads Sound's ctx), so: game chain empty vs parry, averaged
const avg = async (fn, n = 8) => { let s = 0; for (let k = 0; k < n; k++) { const t = performance.now(); await Sound._render(fn, 2.6); s += performance.now() - t; } return +(s / n).toFixed(1); };
out.emptyChainMs = await avg(() => {}); out.parryMs = await avg(() => Sound.parry({})); out.hitNewMs = await avg(() => { Settings.v.classicSfx = false; try { Sound.say('hit', { power: 2 }); } finally { Settings.v.classicSfx = true; } });
out.elimSlamMs = await avg(() => Sound.elimSlam(3));
return out;
