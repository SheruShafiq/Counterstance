# ─── Counterstance · how a track unfolds, window by window ──────────────────
# The title brief (the user, 2026-10-15): the main menu's theme, "kinda like the game's identity", later in sad, battle and
# hype versions; voices welcome; "the closest to my game off of the 72 tracks ... is a marriage between budy ryo and
# interstellar's coward". The single numbers per track (analyze-audio.py) say what a track is; this says how it's built:
# every N seconds the level, where the energy sits (sub, low, mid, high), how busy it is, how bright, its strongest pitches,
# and the lowest steady pitch (the bass or pedal).
#
#   dev/.venv/bin/python dev/music/timeline.py <file> [--every 10]
import sys, numpy as np, librosa
path = sys.argv[1]; every = float(sys.argv[sys.argv.index('--every') + 1]) if '--every' in sys.argv else 10.0
SR = 22050; y, _ = librosa.load(path, sr=SR, mono=True); N = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
peak = np.sqrt(np.mean(y ** 2)) ; h = librosa.effects.harmonic(y)
chroma = librosa.feature.chroma_cqt(y=h, sr=SR, hop_length=1024); ct = librosa.frames_to_time(np.arange(chroma.shape[1]), sr=SR, hop_length=1024)
onsets = librosa.onset.onset_detect(y=y, sr=SR, units='time')
print(f"{'time':>6} {'dB':>6} {'sub':>4} {'low':>4} {'mid':>4} {'high':>4} {'on/s':>5} {'bright':>6}  pitches  bass")
full = 20 * np.log10(np.sqrt(np.mean(y ** 2)) + 1e-9)
for a in np.arange(0, len(y) / SR - 1, every):
    seg = y[int(a * SR):int((a + every) * SR)]
    if len(seg) < SR: break
    S = np.abs(np.fft.rfft(seg)) ** 2; f = np.fft.rfftfreq(len(seg), 1 / SR); tot = S.sum() + 1e-12
    band = lambda lo, hi: 100 * S[(f >= lo) & (f < hi)].sum() / tot
    c = chroma[:, (ct >= a) & (ct < a + every)].sum(1); top = ' '.join(N[i] for i in np.argsort(c)[::-1][:3])
    lowS = S[(f >= 25) & (f < 130)]; lf = f[(f >= 25) & (f < 130)]; bass = lf[np.argmax(lowS)] if len(lowS) else 0
    bn = N[int(round(69 + 12 * np.log2(bass / 440))) % 12] + str(int(round(69 + 12 * np.log2(bass / 440))) // 12 - 1) if bass > 0 else '-'
    cen = float((S * f).sum() / tot)
    print(f"{int(a // 60)}:{int(a % 60):02d} {20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9) - full:6.1f} {band(0, 60):4.0f} {band(60, 250):4.0f} {band(250, 2000):4.0f} {band(2000, 22050):4.0f} "
          f"{np.sum((onsets >= a) & (onsets < a + every)) / every:5.1f} {cen:6.0f}  {top:8s} {bn}")
