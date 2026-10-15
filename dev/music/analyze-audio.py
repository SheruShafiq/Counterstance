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
# ── --deep: what makes a composer's language, not just a track's shape (2026-10-15, for Devilman Crybaby: the first
#    measurements told loudness and tempo and missed the style) ──
if '--deep' in sys.argv:
    bt = librosa.frames_to_time(beats, sr=sr, hop_length=hop)
    # groove: where onsets fall on a 16-step grid of the bar (4 beats), as a share of all onsets
    on_f = librosa.onset.onset_detect(y=perc if np.sum(perc ** 2) > 1e-6 else y, sr=sr, hop_length=hop, units='time')
    grid = np.zeros(16)
    if len(bt) > 8:
        for o in on_f:
            k = np.searchsorted(bt, o) - 1
            if 0 <= k < len(bt) - 1: pos = (k % 4) * 4 + int(4 * (o - bt[k]) / max(1e-3, bt[k + 1] - bt[k])); grid[min(15, pos)] += 1
    out['groove_16'] = [round(x, 2) for x in (grid / max(1, grid.sum()))]
    out['offbeat_share'] = round(float(grid[[1, 3, 5, 7, 9, 11, 13, 15]].sum() / max(1, grid.sum())), 2)
    # harmony: the strongest three pitch classes per bar (4 beats), the first 32 bars, and how often the set changes
    bars = []
    for k in range(0, min(len(beats) - 4, 128), 4):
        c = chroma[:, beats[k]:beats[k + 4]].sum(axis=1); bars.append(''.join(NAMES[i] + ' ' for i in np.argsort(c)[::-1][:3]).strip())
    out['bars_top3'] = bars[:32]
    out['harmony_change_rate'] = round(sum(1 for i in range(1, len(bars)) if set(bars[i].split()) != set(bars[i - 1].split())) / max(1, len(bars) - 1), 2)
    # the lead line: the pitch of the harmonic part, as notes, in its loudest 30 s; the intervals it moves by
    a0 = max(0, int(np.argmax(np.convolve(rms, np.ones(600), 'same'))) * hop - 15 * sr); seg = harm[a0:a0 + 30 * sr]
    f0, vf, _ = librosa.pyin(seg, fmin=110, fmax=1400, sr=sr, frame_length=2048, hop_length=hop)
    notes = []; 
    for f, v_ in zip(f0, vf):
        if v_ and not np.isnan(f):
            m = int(round(69 + 12 * np.log2(f / 440)))
            if not notes or notes[-1][0] != m: notes.append([m, 1])
            else: notes[-1][1] += 1
    notes = [n for n in notes if n[1] >= 4]  # held at least ~90 ms
    mel = [n[0] for n in notes]
    iv = [abs(b - a) % 12 for a, b in zip(mel, mel[1:]) if a != b]
    hist = {name: round(iv.count(k) / max(1, len(iv)), 2) for k, name in [(1, 'semitone'), (2, 'tone'), (3, 'min3'), (4, 'maj3'), (5, 'fourth'), (6, 'tritone'), (7, 'fifth'), (0, 'octave')]}
    out['lead_notes_loudest30s'] = ' '.join(NAMES[m % 12] + str(m // 12 - 1) for m in mel[:48])
    out['lead_intervals'] = hist
    out['lead_range'] = f"{NAMES[min(mel) % 12]}{min(mel) // 12 - 1}–{NAMES[max(mel) % 12]}{max(mel) // 12 - 1}" if mel else None
    # sound colour: noisy or tonal (flatness), how much distortion-like top end, how wide the dynamics move within a bar
    flat = librosa.feature.spectral_flatness(y=y, hop_length=hop)[0]
    out['flatness_median'] = round(float(np.median(flat)), 4)
    out['contrast_mean_db'] = [round(float(x), 1) for x in librosa.feature.spectral_contrast(y=y, sr=sr, hop_length=hop).mean(axis=1)]
    out['pitched_share'] = round(float(np.sum(harm ** 2) / (np.sum(y ** 2) + 1e-9)), 2)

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
