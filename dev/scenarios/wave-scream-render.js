// The 06:17 wave's screams rendered alone for listening (HQ's gate, 2026-11-01): dev/lab/wave_scream.js through audio.js's own chain
// (Sound._render, offline), the ripple's rings far to near as the beat plays them; returned as a WAV the runner's caller writes.
//   node dev/tools/run.mjs dev/scenarios/wave-scream-render.js --arg out=1 (the caller decodes info.wav)
await import('/dev/drive.js');
const src = await (await fetch('/dev/lab/wave_scream.js')).text(), f = new Function('K', 'with (K) { return (' + src + '); }')(Sound._kit);
// take 5 (HQ: "six evenly spaced rings of the same shape ... will read as a loop"): uneven, overlapping, the ripple nearing with scatter, over the
// bed; ARGS.take=4 the old even six alone
const RINGS = ARGS.take == 4 ? [[0, 1, -0.3], [6, 0.82, 0.2], [11.5, 0.64, -0.1], [16.5, 0.46, 0.35], [21, 0.3, -0.4], [25, 0.16, 0.1]]
  : [[0.8, 1, -0.4], [3.1, 0.93, 0.3], [7.4, 0.8, -0.1], [8.6, 0.86, 0.55], [12.9, 0.62, -0.5], [15.0, 0.55, 0.2], [16.1, 0.66, -0.2], [20.2, 0.38, 0.4], [22.9, 0.3, -0.35], [24.0, 0.22, 0.1], [26.8, 0.14, -0.15]], secs = 31;
const BED = ARGS.take == 4 ? null : { at: 0, len: 30, d0: 1, d1: 0.15 };
// each ring rendered on its own through the whole chain and laid in at its time (the beat plays them seconds apart, each its own call)
const rate = 44100;
const out = new Float32Array(rate * secs * 2), peaks = [];
for (const [at, d, pan] of RINGS) { const b = await Sound._render(() => f({ d, pan }), 6, { raw: !!ARGS.raw }); const L = b.getChannelData(0), Rr = b.getChannelData(1), o0 = Math.round(at * rate); let pk = 0;
  for (let i = 0; i < L.length && o0 + i < rate * secs; i++) { out[(o0 + i) * 2] += L[i]; out[(o0 + i) * 2 + 1] += Rr[i]; pk = Math.max(pk, Math.abs(L[i]), Math.abs(Rr[i])); } peaks.push([d, +pk.toFixed(3)]); }
if (BED) { const b = await Sound._render(() => f({ bed: true, len: BED.len, d0: BED.d0, d1: BED.d1 }), secs); const L = b.getChannelData(0), Rr = b.getChannelData(1); for (let i = 0; i < L.length && i < rate * secs; i++) { out[i * 2] += L[i]; out[i * 2 + 1] += Rr[i]; } }
let mx = 0; for (const v of out) mx = Math.max(mx, Math.abs(v)); const pcm = new Int16Array(out.length); for (let i = 0; i < out.length; i++) pcm[i] = Math.max(-32767, Math.min(32767, Math.round(out[i] * 32767)));
const hdr = new DataView(new ArrayBuffer(44)), w = (o, s) => { for (let i = 0; i < 4; i++) hdr.setUint8(o + i, s.charCodeAt(i)); };
w(0, 'RIFF'); hdr.setUint32(4, 36 + pcm.byteLength, true); w(8, 'WAVE'); w(12, 'fmt '); hdr.setUint32(16, 16, true); hdr.setUint16(20, 1, true); hdr.setUint16(22, 2, true); hdr.setUint32(24, rate, true); hdr.setUint32(28, rate * 4, true); hdr.setUint16(32, 4, true); hdr.setUint16(34, 16, true); w(36, 'data'); hdr.setUint32(40, pcm.byteLength, true);
const bytes = new Uint8Array(44 + pcm.byteLength); bytes.set(new Uint8Array(hdr.buffer), 0); bytes.set(new Uint8Array(pcm.buffer), 44);
let bin = ''; for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
return { peaks, max: +mx.toFixed(3), wav: btoa(bin) };
