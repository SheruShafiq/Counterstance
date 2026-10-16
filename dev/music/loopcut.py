# ─── Counterstance · cut a seamless loop out of a render ────────────────────
# A loop is rendered as two cycles and the second kept: its start carries the first cycle's tails, as a looping one would. But a
# note held across the seam picks up mid-waveform and clicks (measured on devil-idle and devil-romance, 2026-10-16: the seam's jump
# 3x the file's largest sample step). So the loop's last `xf` ms are blended into the `xf` ms that came right before its start in the
# render: the end then flows into the start exactly as the render itself did.
#
#   dev/.venv/bin/python dev/music/loopcut.py <render.wav|mp3> <start s> <length s> <out.wav> [xf ms = 30]
import sys, numpy as np, soundfile as sf, librosa

src, t0, dur, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]; xf = float(sys.argv[5]) / 1000 if len(sys.argv) > 5 else 0.03
y, sr = librosa.load(src, sr=None, mono=False); y = np.atleast_2d(y).T
a, n, k = int(round(t0 * sr)), int(round(dur * sr)), int(round(xf * sr))
loop = y[a:a + n].copy(); pre = y[a - k:a]
w = np.sin(np.linspace(0, np.pi / 2, k))[:, None] ** 2  # smooth, equal gain (the two are nearly the same sound): 0 -> 1
loop[n - k:] = loop[n - k:] * (1 - w) + pre * w
sf.write(out, loop, sr, subtype='FLOAT')
