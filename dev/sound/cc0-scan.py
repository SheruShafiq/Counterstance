# ─── Counterstance · measure the CC0 foley (Wave 4, 2026-11-28) ────────────────────────────────────────────────────────────────────
# Each file in dev/sfx_raw/cc0_club/raw/index.json, decoded at 48 kHz mono: its events (onsets: a jump of the 5 ms energy over its
# 60 ms floor), and for each event its peak (dBFS), attack (ms to peak), decay (ms to -30 dB under the peak), the first 60 ms's spectral
# centroid (Hz: brightness) and its share of energy under 150 Hz (weight) and over 4 kHz (bite), and how tonal it rings (the top
# spectral peak's height over the median, 60-400 ms in: a sword ring reads high, a thud low). The picker in club-sfx.py cuts events
# by these numbers; this prints them so a person (or Claude, who cannot listen) can choose.
#   python -I dev/sound/cc0-scan.py [filter]
import json, os, subprocess, sys
import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
RAW = os.path.join(ROOT, 'dev', 'sfx_raw', 'cc0_club', 'raw')

def load(path, ch=1):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(b, np.float32).astype(np.float64); return x if ch == 1 else x.reshape(-1, ch).T
def events(x, maxn=12, thr_db=9.0, gap=0.08):
    h = int(0.005 * SR); n = len(x) // h; e = np.array([np.sqrt((x[i * h:(i + 1) * h] ** 2).mean() + 1e-12) for i in range(n)]); db = 20 * np.log10(e)
    fl = np.array([np.median(db[max(0, i - 12):i]) if i > 0 else -120 for i in range(n)]); top = db.max()
    on = [i for i in range(1, n) if db[i] - fl[i] > thr_db and db[i] > top - 30 and db[i] >= db[i - 1]]
    out = []
    for i in on:
        if out and (i - out[-1]) * h < gap * SR: continue
        out.append(i)
    return [i * h for i in out][:maxn]
def feat(x, i0):
    seg = x[i0:i0 + int(1.5 * SR)]
    if len(seg) < int(1.5 * SR): seg = np.pad(seg, (0, int(1.5 * SR) - len(seg)))
    a = np.abs(seg); pk = a[:int(0.08 * SR)].argmax(); pv = a[pk] + 1e-12
    env = np.convolve(a, np.ones(240) / 240, 'same'); below = np.where(env[pk:] < pv * 10 ** (-30 / 20))[0]; dec = (below[0] if len(below) else len(env) - pk) / SR
    w = seg[:int(0.06 * SR)] * np.hanning(int(0.06 * SR)); S = np.abs(np.fft.rfft(w, 8192)) ** 2; f = np.fft.rfftfreq(8192, 1 / SR)
    cen = (S * f).sum() / S.sum(); lo = S[f < 150].sum() / S.sum(); hi = S[f > 4000].sum() / S.sum()
    r = seg[int(0.06 * SR):int(0.4 * SR)]
    if len(r) > 4096:
        R = np.abs(np.fft.rfft(r * np.hanning(len(r)))); fr = np.fft.rfftfreq(len(r), 1 / SR); m = (fr > 300) & (fr < 12000); Rm = R[m]
        ton = 20 * np.log10(Rm.max() / (np.median(Rm) + 1e-12)); tf = fr[m][Rm.argmax()]
    else: ton, tf = 0, 0
    return dict(t=round(i0 / SR - 0.1, 3), pk=round(20 * np.log10(pv), 1), att=round(pk / SR * 1000, 1), dec=round(dec * 1000), cen=int(cen), lo=round(lo, 2), hi=round(hi, 2), ton=round(ton, 1), tf=int(tf))

if __name__ == '__main__':
    idx = json.load(open(os.path.join(RAW, 'index.json'), encoding='utf8')); flt = sys.argv[1].lower() if len(sys.argv) > 1 else ''
    for sid, m in idx.items():
        if flt and flt not in (m['title'] + m['author']).lower() and flt != sid: continue
        x = np.concatenate([np.zeros(int(0.1 * SR)), load(os.path.join(RAW, m['file']))]); ev = events(x)  # (0.1 s lead: an onset at 0 counts)
        print(f"\n{sid} {m['dur']:.2f}s {m['author']} - {m['title']}")
        for i in ev: print('   ', feat(x, i))
