// The frame-pacing recorder. Every host calls frame() once per presented frame with the loop's own clock; the stats say how
// even the frames were, which is what a player feels, not just how many there were.

export function createPacing({ capacity = 1 << 15 } = {}) {
  const intervals = new Float64Array(capacity); // ms between frame starts
  const work = new Float64Array(capacity); // ms of JavaScript the frame took (scene update + render submission)
  const wait = new Float64Array(capacity); // ms the host spent waiting for the swap chain to hand over the next image
  const native = new Float64Array(capacity); // ms a native renderer spent on the CPU drawing the frame (the engine core)
  const gpu = new Float64Array(capacity); // ms the GPU took for a recent frame, where the host can time it
  let n = 0, last = -1, recording = false;
  const recent = new Float64Array(240); // the last 240 intervals, for the live graph
  let recentHead = 0, recentCount = 0;

  return {
    get count() { return n; },
    get recording() { return recording; },
    recent, get recentHead() { return recentHead; }, get recentCount() { return recentCount; },
    start() { recording = true; n = 0; },
    stop() { recording = false; },
    frame(now, workMs, waitMs = 0, nativeMs = 0, gpuMs = 0) {
      if (last >= 0) {
        const dt = now - last;
        recent[recentHead] = dt; recentHead = (recentHead + 1) % recent.length; recentCount = Math.min(recentCount + 1, recent.length);
        if (recording && n < capacity) { intervals[n] = dt; work[n] = workMs; wait[n] = waitMs; native[n] = nativeMs; gpu[n] = gpuMs; n++; }
      }
      last = now;
    },
    stats(refreshHz) { return summarise(intervals.subarray(0, n), work.subarray(0, n), refreshHz, wait.subarray(0, n), native.subarray(0, n), gpu.subarray(0, n)); },
    raw() { return { intervals: Array.from(intervals.subarray(0, n), round3), work: Array.from(work.subarray(0, n), round3), wait: Array.from(wait.subarray(0, n), round3) }; },
  };
}

const round3 = (x) => Math.round(x * 1000) / 1000;

export function summarise(iv, wk, refreshHz, wt = new Float64Array(0), nt = new Float64Array(0), gt = new Float64Array(0)) {
  const n = iv.length;
  if (!n) return null;
  const s = Float64Array.from(iv).sort();
  const q = (p) => s[Math.min(n - 1, Math.floor(p * n))];
  let sum = 0; for (let i = 0; i < n; i++) sum += iv[i];
  const mean = sum / n, median = q(0.5);
  let dev = 0, mad = 0; for (let i = 0; i < n; i++) { dev += (iv[i] - mean) ** 2; mad += Math.abs(iv[i] - median); }
  // the slowest 1% of frames, as a frame rate (what "1% low" means in a benchmark)
  const k = Math.max(1, Math.floor(n * 0.01)); let slow = 0; for (let i = n - k; i < n; i++) slow += s[i];
  const vsync = refreshHz ? 1000 / refreshHz : median;
  let over15 = 0, over25 = 0; for (let i = 0; i < n; i++) { if (iv[i] > 1.5 * vsync) over15++; if (iv[i] > 2.5 * vsync) over25++; }
  // frame-to-frame change: a steady 60 is smoother than a 90 that alternates 8 and 14 ms
  let flip = 0; for (let i = 1; i < n; i++) flip += Math.abs(iv[i] - iv[i - 1]);
  let wsum = 0, wmax = 0; for (let i = 0; i < wk.length; i++) { wsum += wk[i]; if (wk[i] > wmax) wmax = wk[i]; }
  const ws = Float64Array.from(wk).sort();
  let tsum = 0; for (let i = 0; i < wt.length; i++) tsum += wt[i];
  let nsum = 0; for (let i = 0; i < nt.length; i++) nsum += nt[i];
  let gsum = 0, gmax = 0; for (let i = 0; i < gt.length; i++) { gsum += gt[i]; if (gt[i] > gmax) gmax = gt[i]; }
  return {
    frames: n, seconds: round3(sum / 1000), fps: round3(1000 / mean),
    meanMs: round3(mean), medianMs: round3(median), p95Ms: round3(q(0.95)), p99Ms: round3(q(0.99)), maxMs: round3(s[n - 1]),
    stdevMs: round3(Math.sqrt(dev / n)), madMs: round3(mad / n), changeMs: round3(n > 1 ? flip / (n - 1) : 0),
    low1Fps: round3(1000 / (slow / k)),
    vsyncMs: round3(vsync), missed: over15, hitches: over25, missedPct: round3((100 * over15) / n),
    workMeanMs: round3(wsum / Math.max(1, wk.length)), workP99Ms: round3(ws.length ? ws[Math.min(ws.length - 1, Math.floor(0.99 * ws.length))] : 0), workMaxMs: round3(wmax),
    waitMeanMs: round3(tsum / Math.max(1, wt.length)),
    nativeMeanMs: round3(nsum / Math.max(1, nt.length)),
    gpuMeanMs: round3(gsum / Math.max(1, gt.length)), gpuMaxMs: round3(gmax),
  };
}

// The last few seconds of frames, for a live readout: frames a second, the median and longest frame, and how many came late.
export function summariseRecent(pacing, refreshHz) {
  const n = pacing.recentCount, rec = pacing.recent, head = pacing.recentHead;
  if (!n) return { fps: 0, median: 0, max: 0, missed: 0 };
  const a = new Float64Array(n); let sum = 0, max = 0, missed = 0; const v = refreshHz ? 1000 / refreshHz : 16.7;
  for (let k = 0; k < n; k++) { const ms = rec[(head - n + k + rec.length) % rec.length]; a[k] = ms; sum += ms; if (ms > max) max = ms; if (ms > 1.5 * v) missed++; }
  a.sort();
  return { fps: 1000 / (sum / n), median: a[n >> 1], max, missed };
}
