# Measures dash renders (dev/sound/dash-render.mjs) against a reference set: peak, RMS, A-weighted energy, spectral centroid and
# flatness 300-6000 Hz (Wiener entropy: 1 white noise, 0 a pure tone; the shipped dash before 2026-12-10 was 0.44-0.51, "distorted").
# Metrics as Gemini 4 Neon's r5 analyze.py (scratch/vee_moves/dash/r5/analyze.py). (2026-12-10)
#   python dev/sound/dash-metrics.py <dir> [<ref dir> <ref prefix>]
#   e.g. python dev/sound/dash-metrics.py scratch/vee_moves/dash/r6 scratch/vee_moves/dash/r5/final candC_
#   python dev/sound/dash-metrics.py --oneshot <dir> [<before dir>]: every <name>.wav there (dev/sound/oneshot-render.mjs), 300 ms from its
#   onset, against the same name in <before dir>
# Alone: from the clip's onset, 300 ms (chain3 900). Mix: from the first dash's frame (0.25 s lead + frame / 60), the same lengths.
import sys, json, wave, os
import numpy as np
from scipy import signal

FIRST = {'stand': 20, 'sprint': 22, 'air': 38, 'chain3': 22}  # the first dash's frame in each scene (dash-render.mjs's plans)
WIN = {'stand': 300, 'sprint': 300, 'air': 300, 'chain3': 900}

def load(p):
    with wave.open(p, 'rb') as w:
        sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
        x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float64) / 32768.0
    return sr, (x.reshape(-1, 2).mean(1) if ch == 2 else x)

def aw(sr):
    f1, f2, f3, f4 = 20.598997, 107.65265, 737.86223, 12194.217
    num = [(2 * np.pi * f4) ** 2 * 10 ** (1.9997 / 20), 0, 0, 0, 0]
    den = np.polymul([1, 4 * np.pi * f4, (2 * np.pi * f4) ** 2], [1, 4 * np.pi * f1, (2 * np.pi * f1) ** 2])
    den = np.polymul(np.polymul(den, [1, 2 * np.pi * f3]), [1, 2 * np.pi * f2])
    return signal.bilinear(num, den, sr)

def measure(p, start=None, win_ms=300):
    sr, x = load(p)
    if start is None:
        nz = np.where(np.abs(x) > 0.005)[0]
        i0 = max(0, nz[0] - int(0.005 * sr)) if len(nz) else 0
    else:
        i0 = int(start * sr)
    seg = x[i0:i0 + int(win_ms * sr / 1000)]
    pk = float(np.max(np.abs(seg)))
    env = np.sqrt(np.convolve(seg ** 2, np.ones(int(0.004 * sr)) / int(0.004 * sr), mode='same') + 1e-18)
    act = env > pk * 10 ** (-30 / 20)
    rms = float(np.sqrt(np.mean(seg[act] ** 2))) if act.any() else 1e-9
    b, a = aw(sr)
    f, P = signal.welch(seg, fs=sr, nperseg=min(2048, len(seg)))
    m = (f >= 300) & (f <= 6000)
    return {'peak_db': round(20 * np.log10(pk + 1e-12), 2), 'rms_active_db': round(20 * np.log10(rms + 1e-12), 2),
            'dBA_SEL': round(float(10 * np.log10(np.sum(signal.lfilter(b, a, seg) ** 2) / sr + 1e-18)), 2),
            'centroid_hz': round(float(np.sum(f * P) / (np.sum(P) + 1e-18))),
            'flatness_300_6k': round(float(np.exp(np.mean(np.log(P[m] + 1e-18))) / np.mean(P[m] + 1e-18)), 3)}

def oneshot(d, ref=None):
    print(f"{'clip':12s} | {'peak':>6s} {'rms':>6s} {'dBA':>6s} {'cent':>6s} {'flat':>5s}" + (f" || {'before':>6s} {'rms':>6s} {'dBA':>6s} {'cent':>6s} {'flat':>5s} || {'dRMS':>5s} {'ddBA':>5s}" if ref else ''))
    for f in sorted(os.listdir(d)):
        if not f.endswith('.wav') or f.endswith('_raw.wav'): continue
        a = measure(os.path.join(d, f)); line = f"{f[:-4]:12s} | {a['peak_db']:6.1f} {a['rms_active_db']:6.1f} {a['dBA_SEL']:6.1f} {a['centroid_hz']:6.0f} {a['flatness_300_6k']:5.3f}"
        if ref and os.path.exists(os.path.join(ref, f)):
            r = measure(os.path.join(ref, f)); line += f" || {r['peak_db']:6.1f} {r['rms_active_db']:6.1f} {r['dBA_SEL']:6.1f} {r['centroid_hz']:6.0f} {r['flatness_300_6k']:5.3f} || {a['rms_active_db'] - r['rms_active_db']:5.1f} {a['dBA_SEL'] - r['dBA_SEL']:5.1f}"
        print(line)

if __name__ == '__main__' and sys.argv[1] == '--oneshot':
    oneshot(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None); sys.exit(0)
if __name__ == '__main__':
    d = sys.argv[1]; ref = sys.argv[2] if len(sys.argv) > 2 else None; pre = sys.argv[3] if len(sys.argv) > 3 else 'candC_'
    out = {}
    hdr = f"{'clip':14s} | {'peak':>6s} {'rms':>6s} {'dBA':>6s} {'cent':>6s} {'flat':>5s}"
    print(hdr + (f" || {'ref pk':>6s} {'rms':>6s} {'dBA':>6s} {'cent':>6s} {'flat':>5s} || {'dPk':>5s} {'dRMS':>5s} {'dCent%':>6s} {'dFlat%':>6s}" if ref else ''))
    for s in ['stand', 'sprint', 'air', 'chain3']:
        for mode in ['alone', 'mix']:
            st = None if mode == 'alone' else 0.25 + FIRST[s] / 60
            p = os.path.join(d, f'dash_{s}_{mode}.wav')
            if not os.path.exists(p): continue
            a = measure(p, st, WIN[s]); row = {'r6': a}
            line = f"{s + ' ' + mode:14s} | {a['peak_db']:6.1f} {a['rms_active_db']:6.1f} {a['dBA_SEL']:6.1f} {a['centroid_hz']:6.0f} {a['flatness_300_6k']:5.3f}"
            rp = ref and os.path.join(ref, f'{pre}{s}_{mode}.wav')
            if rp and os.path.exists(rp):
                r = measure(rp, st, WIN[s]); row['ref'] = r
                line += f" || {r['peak_db']:6.1f} {r['rms_active_db']:6.1f} {r['dBA_SEL']:6.1f} {r['centroid_hz']:6.0f} {r['flatness_300_6k']:5.3f}"
                line += f" || {a['peak_db'] - r['peak_db']:5.1f} {a['rms_active_db'] - r['rms_active_db']:5.1f} {100 * (a['centroid_hz'] / r['centroid_hz'] - 1):6.1f} {100 * (a['flatness_300_6k'] / r['flatness_300_6k'] - 1):6.1f}"
            out[f'{s}_{mode}'] = row; print(line)
    json.dump(out, open(os.path.join(d, 'metrics.json'), 'w'), indent=1)
