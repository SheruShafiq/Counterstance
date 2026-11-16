"""Proof A3: sideways travel of one dark-suited performer on white, from the video, in metres, at the solve's frame rate.

  python track_solo.py <video.mp4> <solve.npz> <out_track.json> [him_x]

Each video frame: the centre of the dark pixels along x. Pixels per metre: the dark silhouette's height over the last second
(a held pose) against the solved body's height over the same frames. Writes {"white": [...], "red": [him_x, ...]}.
"""
import json, subprocess, sys
import numpy as np
vid, npz, out = sys.argv[1:4]
him_x = float(sys.argv[4]) if len(sys.argv) > 4 else 6.0
W, H = 1280, 720
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", vid, "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W)
cx, hpx = [], []
for g in fr:
    m = g < 60
    ys, xs = np.nonzero(m)
    cx.append(xs.mean() if len(xs) else np.nan)
    hpx.append(ys.max() - ys.min() if len(ys) else np.nan)
cx = np.array(cx); hpx = np.array(hpx)
d = np.load(npz, allow_pickle=True)
P = d["positions"] / 100.0               # frames x joints x 3, centimetres to metres
up = int(np.argmax(np.ptp(P.reshape(-1, 3), axis=0) * 0 + np.array([0, 1, 0])))  # Y up (the converter writes Y up)
h_m = (P[:, :, 1].max(1) - P[:, :, 1].min(1))
n_s = len(P)
tail_v, tail_s = slice(len(fr) - 24, len(fr)), slice(n_s - 30, n_s)
ppm = np.nanmedian(hpx[tail_v]) / (np.median(h_m[tail_s]) + 0.10)     # + the head above its joint and the sole under the ankle
t_v = np.arange(len(fr)) / 24.0
t_s = np.arange(n_s) / float(d["fps"])
x = (np.interp(t_s, t_v, cx) - W / 2) / ppm
x -= x[0]
json.dump({"white": [round(float(v), 4) for v in x], "red": [him_x] * n_s}, open(out, "w"))
print("TRACK px per metre %.0f, travel %.2f m, solve frames %d, video frames %d" % (ppm, x.max() - x.min(), n_s, len(fr)))
