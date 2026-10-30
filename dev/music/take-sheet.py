# ─── Counterstance · a take's sheet: its spectrogram and each stem's level, with its sections marked ─────────────────────────────────
# What a standalone take is judged by here, where nobody can hear (2026-10-30, the outer works and the flight): where each layer sits,
# bar by bar, and where the sections turn. Reads <dir>/<take>.mp3 and its stems (<take>-<stem>.mp3), writes <out.png>.
#   dev/.venv/bin/python dev/music/take-sheet.py <dir> <take> <bpm> <bars> <out.png> "<title>" [bar=label ...]
#   e.g. take-sheet.py dev/refs/music/takes/flight-2026-10-30 flight 124 32 out.png "The flight, take 2" 0=ride 8=city 16=taken 24=chapel
import sys, os, glob, subprocess, numpy as np, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
D, TAKE, BPM, BARS, OUT, TITLE = sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4]), sys.argv[5], sys.argv[6]
MARKS = [(int(a.split('=', 1)[0]), a.split('=', 1)[1]) for a in sys.argv[7:]]
SR, BAR = 48000, 60 / BPM * 4
def load(f):
    r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(r, np.float32)
fig, (a1, a2) = plt.subplots(2, 1, figsize=(16, 8), facecolor='#0b0b0d', gridspec_kw={'height_ratios': [3, 2]})
for a in (a1, a2): a.set_facecolor('#0b0b0d'); a.tick_params(colors='#bbb'); [s.set_color('#444') for s in a.spines.values()]
a1.specgram(load(f'{D}/{TAKE}.mp3'), NFFT=4096, Fs=SR, noverlap=3072, cmap='magma', vmin=-130, vmax=-40)
a1.set_yscale('symlog', linthresh=200); a1.set_ylim(30, 12000); a1.set_ylabel('Hz', color='#bbb'); a1.set_title(TITLE, color='#eee')
for b, lab in MARKS:
    for a in (a1, a2): a.axvline(b * BAR, color='#f0a040', lw=1)
    a1.text(b * BAR + 0.2, 9000, lab, color='#f0c080', fontsize=9)
COL = ['#f0a040', '#70a0f0', '#d070d0', '#80c080', '#e06060', '#60d0d0']
stems = sorted(f for f in glob.glob(f'{D}/{TAKE}-*.mp3'))
n = int(BAR * SR / 2)
for i, f in enumerate(stems):
    y = load(f); v = [20 * np.log10(np.sqrt(np.mean(y[k * n:(k + 1) * n] ** 2)) + 1e-9) for k in range(BARS * 2)]
    a2.step(np.arange(BARS * 2) * BAR / 2, v, where='post', color=COL[i % len(COL)], label=os.path.basename(f)[len(TAKE) + 1:-4])
for a in (a1, a2): a.set_xlim(0, BARS * BAR)
a2.set_ylim(-80, -5); a2.set_ylabel('dB RMS per half bar', color='#bbb'); a2.set_xlabel('seconds', color='#bbb')
a2.legend(facecolor='#16161a', labelcolor='#ddd', loc='lower left', ncol=len(stems))
plt.tight_layout(); plt.savefig(OUT, dpi=90, facecolor='#0b0b0d')
