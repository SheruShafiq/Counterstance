# ─── Counterstance · look before you send: a take's balance, bands, silences and width, from its stems ───
# music.md, "Look before you send (no one here can hear)": each stem's level section by section, which layer owns each octave
# band (two layers in one band is what the user hears as "muffled", take 4), the contrast between a silence and the hit after it
# (a drop lands only with 15-20 dB, take 3), and the stereo width. Written for power-to-resist-1 (2026-10-21, FB-1017).
#
#   dev/.venv/bin/python dev/music/look.py <dir> <take> <bpm> [name=beat0-beat1 ...] [--gap beat0-beat1 ...]
#   e.g. look.py dev/music/out power-to-resist-1 104 intro=0-12 riff=12-36 --gap 1.5-2 --gap 100-100.5
import sys, json, os, numpy as np, librosa

a = sys.argv[1:]; D, NAME, BPM = a[0], a[1], float(a[2]); BT = 60 / BPM; SR = 22050
SECS = [(x.split('=')[0], *map(float, x.split('=')[1].split('-'))) for x in a[3:] if '=' in x]
GAPS = [tuple(map(float, a[i + 1].split('-'))) for i, x in enumerate(a) if x == '--gap']
STEMS = [s['name'] for s in json.load(open(os.path.join(D, f'{NAME}.stems.json')))['stems']]
Y = {s: librosa.load(os.path.join(D, f'{NAME}-{s}.mp3'), sr=SR, mono=True)[0] for s in STEMS}
MIX = librosa.load(os.path.join(D, f'{NAME}.mp3'), sr=SR, mono=False)[0]; MONO = MIX.mean(axis=0)
if not SECS: SECS = [('all', 0, len(MONO) / SR / BT)]
def db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9) if len(x) else -120
def span(s0, s1): return int(s0 * BT * SR), int(s1 * BT * SR)

print('level (dB, RMS)  ' + ' '.join(f'{s:>8}' for s in STEMS) + '      mix')
for nm, s0, s1 in SECS:
    i, j = span(s0, s1); print(f'{nm:16s} ' + ' '.join(f'{db(Y[s][i:j]):8.1f}' for s in STEMS) + f' {db(MONO[i:j]):8.1f}')

BANDS = [(30, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000)]
print('\nwho owns each octave band: the loudest layer, then the next and how far under it (within 3 dB: two layers fight)')
for nm, s0, s1 in SECS:
    i, j = span(s0, s1); P = {}
    for s in STEMS:
        X = np.abs(librosa.stft(Y[s][i:j], n_fft=4096)) ** 2; f = librosa.fft_frequencies(sr=SR, n_fft=4096)
        P[s] = [10 * np.log10(X[(f >= lo) & (f < hi)].sum() / max(1, X.shape[1]) + 1e-12) for lo, hi in BANDS]
    cells = []
    for k, (lo, hi) in enumerate(BANDS):
        r = sorted(STEMS, key=lambda s: -P[s][k]); gap = P[r[1]][k] - P[r[0]][k]
        cells.append(f'{lo}-{hi} {r[0]} {r[1]} {gap:+.0f}' + (' FIGHT' if gap > -3 else ''))
    print(f'  {nm}: ' + ' · '.join(cells))

if GAPS: print('\nthe silences: the gap\'s floor (quietest 50 ms) against the 100 ms after it')
for g0, g1 in GAPS:
    i, j = span(g0, g1); w = int(0.05 * SR)
    floor = min([db(MONO[k:k + w]) for k in range(i, max(i + 1, j - w), max(1, w // 2))]); hit = db(MONO[j:j + int(0.1 * SR)])
    print(f'  beats {g0:g}-{g1:g} ({g0 * BT:.2f}-{g1 * BT:.2f} s): floor {floor:.0f} dB, hit {hit:.0f} dB, contrast {hit - floor:.0f} dB')

print('\nwidth (side over mid; 0 is mono)')
for nm, s0, s1 in SECS:
    i, j = span(s0, s1); m = (MIX[0, i:j] + MIX[1, i:j]) / 2; s = (MIX[0, i:j] - MIX[1, i:j]) / 2
    print(f'  {nm}: {np.sqrt(np.mean(s ** 2)) / (np.sqrt(np.mean(m ** 2)) + 1e-9):.2f}')
