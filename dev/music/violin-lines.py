# ─── Counterstance · what a recording's violin line plays, measured ─────────
# The user, 2026-10-15, after sending seven tracks whose violins they love: "what happened to all the tracks I gave u...? DId
# u learn nothing??". production.py measured how they sound; this measures what the violin plays. The pitch is tracked only in
# the violin's range (G3 and up) on the pitched part, in three 30 s windows (the loudest, the first after the intro, one in
# the middle), and reported as: register; note lengths (short = spiccato-like under 0.15 s, long over 0.6 s); steps (two
# semitones or less) against leaps (a fourth or more); how much of the line repeats (8-note patterns that come back: an
# ostinato); notes per second; and a stretch of the actual notes with their lengths.
#
#   dev/.venv/bin/python dev/music/violin-lines.py <file or folder> [...]
import sys, os, glob, numpy as np, librosa
SR = 22050; N = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
nm = lambda m: f'{N[m % 12]}{m // 12 - 1}'
def notes_in(seg):
    f0, vf, _ = librosa.pyin(seg, fmin=196, fmax=3000, sr=SR, frame_length=2048, hop_length=256)
    hop = 256 / SR; out = []
    for f, v in zip(f0, vf):
        m = int(round(69 + 12 * np.log2(f / 440))) if v and not np.isnan(f) else None
        if out and out[-1][0] == m: out[-1][1] += hop
        else: out.append([m, hop])
    return [(m, d) for m, d in out if m is not None and d >= 0.06]
def study(path):
    y, _ = librosa.load(path, sr=SR, mono=True); h = librosa.effects.harmonic(y)
    rms = librosa.feature.rms(y=y, hop_length=512)[0]; L = len(y) / SR
    loud = int(np.argmax(np.convolve(rms, np.ones(1300), 'same'))) * 512 / SR
    wins = sorted({max(0, min(L - 30, w)) for w in (loud - 15, min(20, L / 5), L / 2)})
    ns = []
    for w in wins: ns += notes_in(h[int(w * SR):int((w + 30) * SR)])
    if len(ns) < 10: return None
    ms = np.array([m for m, _ in ns]); ds = np.array([d for _, d in ns]); iv = np.abs(np.diff(ms)); iv = iv[iv > 0]
    seq = list(ms); grams = [tuple(np.diff(seq[i:i + 8])) for i in range(len(seq) - 8)]
    rep = sum(1 for g in grams if grams.count(g) > 1) / max(1, len(grams))
    best = max(range(0, max(1, len(ns) - 24)), key=lambda i: sum(d for _, d in ns[i:i + 24]) / 24 if i + 24 <= len(ns) else 0)
    return {'register': f'{nm(int(np.percentile(ms, 10)))}–{nm(int(np.percentile(ms, 90)))} (median {nm(int(np.median(ms)))})',
            'short': round(float(np.mean(ds < 0.15)) * 100), 'long': round(float(np.mean(ds > 0.6)) * 100),
            'steps': round(float(np.mean(iv <= 2)) * 100) if len(iv) else 0, 'leaps': round(float(np.mean(iv >= 5)) * 100) if len(iv) else 0,
            'repeats': round(rep * 100), 'notes_per_s': round(len(ns) / (30 * len(wins)), 1),
            'excerpt': ' '.join(f'{nm(m)}/{d:.2f}' for m, d in ns[best:best + 24])}
files = [g for a in sys.argv[1:] for g in (sorted(glob.glob(os.path.join(a, '*.mp3'))) if os.path.isdir(a) else [a])]
for p in files:
    r = study(p); name = os.path.basename(p)[:60]
    if not r: print(f'{name}: too few violin-range notes'); continue
    print(f"{name}\n  register {r['register']} · {r['notes_per_s']} notes/s · short {r['short']}% long {r['long']}% · steps {r['steps']}% leaps {r['leaps']}% · repeating 8-note patterns {r['repeats']}%\n  notes (pitch/seconds): {r['excerpt']}", flush=True)
