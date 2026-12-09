// The brake takes' sound: each take's Sound.* calls (logged per recorded frame by cap.mjs, s.snd) replayed in real time into the live
// AudioContext and recorded off the master bus behind the harness's mute (the method of the dive timing pass: nothing reaches
// the speakers, never HEAR). Writes <tag>/log/audio_<take>.wav and muxes it into <tag>/clips/<take>_{chase,side}.mp4 (real time only).
//   node dev/sound/replay-capture.mjs <capture dir> <take,...>   (a dev/tools/vee-capture.mjs output; or: solo brakeBite:0.45,... each call alone,
//   written to scratch/replay-solo/log). (From scratch/vee_moves/jumps/audio.mjs.)
import '../tools/hide-windows.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { open, ROOT } from '../headless.mjs';
if (process.env.HEAR) throw Error('no HEAR: the recorder taps the muted bus');
const [tag, takes] = process.argv.slice(2), OUT = tag === 'solo' ? path.join(ROOT, 'scratch', 'replay-solo') : path.resolve(ROOT, tag), LOG = path.join(OUT, 'log'), VID = path.join(OUT, 'clips');
const SOLO = tag === 'solo'; // node audio.mjs solo brakeBite:0.45,brakeBite:1,...  (each call alone; a scrape as heelScrape:<I> held 0.4 s at k 0.6)
const logs = {}; if (SOLO) for (const c of takes.split(',')) { const [k, I] = c.split(':'), n = 72, calls = k === 'heelScrape' ? Array.from({ length: 24 }, (_, i) => [i, k, [6, 0.6, +I, 0]]).concat([[24, k, [0]]]) : [[0, k, [+I]]]; logs[c] = { ticks: n, calls }; }
else for (const t of takes.split(',')) { const F = JSON.parse(fs.readFileSync(path.join(LOG, t + '.json'))).frames; logs[t] = { ticks: F.length, calls: F.flatMap((s, i) => (s.snd || []).map(([k, a]) => [i, k, a])) }; }
const H = await open({ path: '/#playground/1', w: 640, h: 360, gpu: true, seed: 917 });
try {
  const p = H.page;
  if (process.env.AUDIOJS) { const body = fs.readFileSync(process.env.AUDIOJS); await p.route((u) => new URL(u).pathname === '/js/audio.js', (r) => r.fulfill({ body, contentType: 'text/javascript' })); await p.reload(); } // (a given audio.js, e.g. a scratch copy, in place of the working tree's)
  await p.waitForFunction(() => { document.querySelector('#fn-ok')?.click(); return window.WGPU?.ready && Game.state === 'play' && typeof Sound !== 'undefined' && Sound.ctx; }, null, { polling: 100, timeout: 120000 });
  const rec = await p.evaluate(async (logs) => {
    Game.state = 'paused';
    const C = Sound.ctx; if (C.state !== 'running') await C.resume();
    if (Sound.deepPrepare) Sound.deepPrepare();
    for (let i = 0; i < 200 && Sound.deepStats && Sound.deepStats.queued > 0; i++) await new Promise((r) => (window.__realTimeout || setTimeout)(r, 50));
    const src = `class CsRec extends AudioWorkletProcessor { constructor() { super(); this.N = 16384; this.L = new Float32Array(this.N); this.R = new Float32Array(this.N); this.i = 0; this.f0 = 0;
        this.port.onmessage = (e) => { if (e.data === 'flush') { this.flush(); this.port.postMessage('done'); } }; }
      process(ins) { const x = ins[0] || [], l = x[0], r = x[1] || x[0]; if (this.i === 0) this.f0 = currentFrame;
        if (l) { this.L.set(l, this.i); this.R.set(r, this.i); } else { this.L.fill(0, this.i, this.i + 128); this.R.fill(0, this.i, this.i + 128); }
        this.i += 128; if (this.i >= this.N) this.flush(); return true; }
      flush() { if (!this.i) return; this.port.postMessage({ f: this.f0, L: this.L.slice(0, this.i), R: this.R.slice(0, this.i) }); this.i = 0; } }
      registerProcessor('cs-rec', CsRec);`;
    await C.audioWorklet.addModule(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    const m = C.__mute; if (!m) throw new Error('no mute gain');
    const node = new AudioWorkletNode(C, 'cs-rec', { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit' });
    const chunks = []; let flushed = null;
    node.port.onmessage = (e) => { if (e.data === 'done') flushed && flushed(); else chunks.push(e.data); };
    m.disconnect(); m.gain.value = 1; m.connect(node);
    const sleep = (ms) => new Promise((r) => (window.__realTimeout || setTimeout)(r, ms));
    await sleep(1500);
    const S = {}, mc = new MessageChannel(), yieldNow = () => new Promise((r) => { mc.port1.onmessage = r; mc.port2.postMessage(0); });
    for (const [id, L] of Object.entries(logs)) {
      const byTick = []; for (const c of L.calls) (byTick[c[0]] || (byTick[c[0]] = [])).push(c);
      const T0 = C.currentTime + 0.3, fired = []; let i = 0, failed = 0;
      while (i < L.ticks) {
        const t = C.currentTime - T0;
        while (i < L.ticks && i / 60 <= t) { const late = C.currentTime - (T0 + i / 60); for (const [, k, a] of byTick[i] || []) { try { Sound[k](...a); } catch (e) { failed++; } } if (byTick[i]) fired.push([i, +late.toFixed(4)]); i++; }
        await yieldNow();
      }
      S[id] = { T0, fired, failed };
      for (const [k, a] of [['wind', [0, false, 0]], ['rushHum', [0]], ['slideScrape', [0]], ['heelScrape', [0]]]) try { Sound[k](...a); } catch (e) {}
      await sleep(1500);
    }
    await new Promise((r) => { flushed = r; node.port.postMessage('flush'); });
    chunks.sort((a, b) => a.f - b.f);
    const f0 = chunks[0].f, last = chunks[chunks.length - 1], n = last.f + last.L.length - f0, out = new Float32Array(n * 2);
    for (const c of chunks) for (let j = 0; j < c.L.length; j++) { const o = (c.f - f0 + j) * 2; out[o] = c.L[j]; out[o + 1] = c.R[j]; }
    const u8 = new Uint8Array(out.buffer); let bin = ''; for (let j = 0; j < u8.length; j += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(j, j + 0x8000));
    return { rate: C.sampleRate, f0, n, b64: btoa(bin), scenes: S };
  }, logs);
  const pcm = Buffer.from(rec.b64, 'base64'), all = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength / 4);
  const wav = (file, a, b) => { const data = Buffer.from(all.buffer, all.byteOffset + a * 8, (b - a) * 8), h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22);
    h.writeUInt32LE(rec.rate, 24); h.writeUInt32LE(rec.rate * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40); fs.writeFileSync(file, Buffer.concat([h, data])); };
  for (const id of Object.keys(logs)) {
    const S = rec.scenes[id], lags = S.fired.map((x) => x[1]).sort((p, q) => p - q), lag = lags[lags.length >> 1] || 0;
    const a = Math.round((S.T0 + lag) * rec.rate) - rec.f0, b = Math.min(rec.n, a + Math.round((logs[id].ticks / 60) * rec.rate));
    let peak = 0, sq = 0; for (let j = a * 2; j < b * 2; j++) { peak = Math.max(peak, Math.abs(all[j])); sq += all[j] * all[j]; }
    if (SOLO) { const N = b - a, sp = Math.round(0.01 * rec.rate); let m10 = 0; for (let j = a; j + sp < b; j += sp >> 2) { let q = 0; for (let i = j; i < j + sp; i++) q += ((all[i * 2] + all[i * 2 + 1]) / 2) ** 2; m10 = Math.max(m10, q / sp); }
      console.log(id.padEnd(18), 'peak', (20 * Math.log10(peak)).toFixed(1), 'dBFS  loudest 10 ms', (10 * Math.log10(m10)).toFixed(1), 'dB'); fs.mkdirSync(LOG, { recursive: true }); wav(path.join(LOG, `solo_${id.replace(':', '_')}.wav`), a, b); continue; }
    const w = path.join(LOG, `audio_${id}.wav`); wav(w, a, b);
    // the loudness by frame (dBFS RMS over each 1/60 s), so the hits can be read against the frames
    const per = []; const spf = rec.rate / 60; for (let f = 0; f < logs[id].ticks; f++) { let q = 0, nn = 0; for (let j = Math.round(a + f * spf) * 2; j < Math.round(a + (f + 1) * spf) * 2 && j < b * 2; j++) { q += all[j] * all[j]; nn++; } per.push(nn ? Math.round(10 * Math.log10(q / nn + 1e-12)) : -120); }
    fs.writeFileSync(path.join(LOG, `audio_${id}.json`), JSON.stringify({ peak, rmsDb: 10 * Math.log10(sq / Math.max(1, (b - a) * 2) + 1e-12), perFrameDb: per }));
    console.log(id, 'calls fired on', S.fired.length, 'frames, failed', S.failed, 'lateness', lag, 's, peak', peak.toFixed(3), 'dB/frame 20..50', per.slice(20, 50).join(' '));
    for (const cam of ['chase', 'side']) { const src = path.join(VID, `${id}_${cam}.mp4`); if (!fs.existsSync(src)) continue; const tmp = path.join(VID, `_tmp_${id}_${cam}.mp4`);
      const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-i', w, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', tmp], { encoding: 'utf8' });
      if (r.status !== 0) throw Error(r.stderr); fs.renameSync(tmp, src); console.log('  muxed', path.basename(src)); }
  }
} finally { await H.close(); }
