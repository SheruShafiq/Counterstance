# ─── Counterstance · read a recording the way a composer would ──────────────
# The user's reference tracks (2026-10-14, 72 of them, "took me 4 days") are studied as numbers, since no agent can hear:
# tempo, key, the loudness curve (builds, drops, silences before hits), how the energy sits across bass, middle and top,
# how percussive it is, how busy, and the moments the user named ("at 2:10", "at 0:22") in close-up.
#
#   dev/.venv/bin/python dev/music/analyze-audio.py <file.mp3> [--at 2:10 --at 0:22]
import sys, json, numpy as np, librosa

path = sys.argv[1]
ats = [sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == '--at']
y, sr = librosa.load(path, sr=22050, mono=True)
dur = len(y) / sr
NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
MAJ = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]); MIN = np.array([6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
def key_of(chroma):
    h = chroma.sum(axis=1); best = None
    for k in range(12):
        for prof, q in ((MAJ, 'major'), (MIN, 'minor')):
            r = np.corrcoef(h, np.roll(prof, k))[0, 1]
            if best is None or r > best[0]: best = (r, f'{NAMES[k]} {q}')
    return best
def mmss(t): return f'{int(t // 60)}:{int(t % 60):02d}'
def secs(s): m, x = s.split(':'); return int(m) * 60 + float(x)

hop = 512
harm, perc = librosa.effects.hpss(y)
tempo, beats = librosa.beat.beat_track(y=y, sr=sr, hop_length=hop)
chroma = librosa.feature.chroma_cqt(y=harm, sr=sr, hop_length=hop)
S = np.abs(librosa.stft(y, n_fft=2048, hop_length=hop)) ** 2
freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
bands = {'sub <60': (0, 60), 'low 60-250': (60, 250), 'mid 250-2k': (250, 2000), 'high 2k-6k': (2000, 6000), 'air >6k': (6000, 11025)}
be = {k: S[(freqs >= a) & (freqs < b)].sum() for k, (a, b) in bands.items()}; tot = sum(be.values())
rms = librosa.feature.rms(y=y, hop_length=hop)[0]; t = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop)
db = 20 * np.log10(rms + 1e-9); peak = db.max()
onset = librosa.onset.onset_detect(y=y, sr=sr, hop_length=hop, units='time')
cent = librosa.feature.spectral_centroid(y=y, sr=sr, hop_length=hop)[0]

# the loudness curve in 5 s windows, relative to the loudest moment
win = 5.0; curve = []
for a in np.arange(0, dur, win):
    m = (t >= a) & (t < a + win)
    if m.any(): curve.append(round(float(np.mean(db[m]) - peak), 1))
# drops: a fall of 12 dB or more within 1.5 s, then (often) a return: the silence before a hit
drops = []; s05 = []
for a in np.arange(0, dur - 0.5, 0.25):
    m = (t >= a) & (t < a + 0.5); s05.append((a, float(np.mean(db[m])) if m.any() else -120))
for i in range(6, len(s05) - 8):
    a, v = s05[i]; before = max(x[1] for x in s05[i - 6:i]); after = max(x[1] for x in s05[i + 1:i + 9])
    if before - v >= 12 and after - v >= 10 and (not drops or a - drops[-1][0] > 4): drops.append((a, round(before - v, 1), round(after - v, 1)))
# builds: the longest stretches where the 5 s curve keeps rising
builds = []; i = 0
while i < len(curve) - 1:
    j = i
    while j + 1 < len(curve) and curve[j + 1] >= curve[j] - 0.5: j += 1
    if j - i >= 3 and curve[j] - curve[i] >= 6: builds.append((mmss(i * win), mmss((j + 1) * win), round(curve[j] - curve[i], 1)))
    i = max(j, i + 1)
# sections by harmony and timbre change (librosa's agglomerative segmentation)
feat = np.vstack([librosa.util.normalize(chroma, axis=0), librosa.util.normalize(librosa.feature.mfcc(y=y, sr=sr, hop_length=hop, n_mfcc=13), axis=1)])
k = max(3, min(10, int(dur // 25)))
bounds = librosa.frames_to_time(librosa.segment.agglomerative(feat, k), sr=sr, hop_length=hop)

out = {
  'file': path.split('/')[-1], 'length': mmss(dur), 'tempo_bpm': round(float(np.atleast_1d(tempo)[0]), 1),
  'key': (lambda r: f'{r[1]} (fit {r[0]:.2f})')(key_of(chroma)),
  'percussive_share': round(float(np.sum(perc ** 2) / (np.sum(y ** 2) + 1e-9)), 2),
  'onsets_per_s': round(len(onset) / dur, 2),
  'bands_pct': {k: round(100 * v / tot, 1) for k, v in be.items()},
  'brightness_hz': {'median': int(np.median(cent)), 'p90': int(np.percentile(cent, 90))},
  'dynamic_range_db': round(float(np.percentile(db, 95) - np.percentile(db, 10)), 1),
  'loudness_5s_rel_db': curve,
  'builds': builds, 'drops_before_hits': [(mmss(a), f'-{d} dB, back +{r}') for a, d, r in drops][:12],
  'sections_at': [mmss(b) for b in bounds],
}
for s in ats:
    a = secs(s); z = {}
    for x in np.arange(a - 4, a + 6, 0.5):
        m = (t >= x) & (t < x + 0.5)
        if not m.any(): continue
        fr = librosa.time_to_frames([x, x + 0.5], sr=sr, hop_length=hop); c = chroma[:, fr[0]:fr[1]].sum(axis=1)
        top = [NAMES[i] for i in np.argsort(c)[::-1][:3]]
        no = int(np.sum((onset >= x) & (onset < x + 0.5)))
        z[mmss(x) + f'.{int((x % 1) * 10)}'] = f'{np.mean(db[m]) - peak:.0f} dB, {int(np.mean(cent[m]))} Hz, {no} onsets, {"".join(top)}'
    out['at ' + s] = z
print(json.dumps(out, indent=1, ensure_ascii=False))
