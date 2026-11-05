# ─── Counterstance · a story score's parts as the game sums them (js/storymusic.js's MIX), measured ──────────────────────────────────
# Each part's stems at their gains, summed: EBU R128 loudness (integrated and short-term max), the true peak's floor (sample peak), and
# each stem alone. A part meant to sit under another is read against the numbers beside it (the fight score's full -7.9 LUFS at gain 1,
# its bed -19.7, the roof's oath -22.2: docs/guide/music.md). Written for the Last Dance and the Oath, 2026-11-04.
#   dev/.venv/Scripts/python.exe dev/music/parts.py <stems.json>
#   stems.json: {"stems": {"heart": "music/combat/ld-heart.flac", ...}, "parts": {"beg": {"heart": 0.5}, ...}}
import sys, json, numpy as np, soundfile as sf, pyloudnorm as pl

spec = json.load(open(sys.argv[1])); M = pl.Meter(48000)
st = {}
for k, p in spec['stems'].items():
    y, sr = sf.read(p, always_2d=True); assert sr == 48000, p; st[k] = y
def short_max(y):  # the loudest 3 s window, every 1 s
    w, h = 3 * 48000, 48000; return max(M.integrated_loudness(y[i:i + w]) for i in range(0, max(1, len(y) - w), h)) if len(y) > 3 * 48000 else M.integrated_loudness(y)
for k, y in st.items(): print(f'stem {k:8s} {M.integrated_loudness(y):6.1f} LUFS  peak {20 * np.log10(np.abs(y).max() + 1e-9):5.1f} dBFS  {len(y) / 48000:5.2f} s')
for part, mix in spec['parts'].items():
    n = max(len(st[k]) for k in mix); y = np.zeros((n, 2))
    for k, g in mix.items():
        s = st[k]; reps = int(np.ceil(n / len(s))); y += np.tile(s, (reps, 1))[:n] * g
    print(f'part {part:8s} {M.integrated_loudness(y):6.1f} LUFS  short max {short_max(y):6.1f}  peak {20 * np.log10(np.abs(y).max() + 1e-9):5.1f} dBFS')
