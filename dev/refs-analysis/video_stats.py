# Per-frame statistics for a video: brightness, darkness, colour, change; cut detection.
import subprocess, sys, json, numpy as np
import os
FF = os.environ.get('FFMPEG', 'ffmpeg')  # a static ffmpeg works (imageio-ffmpeg ships one)
def frames(path, w=192, h=108):
    p = subprocess.Popen([FF, '-v', 'error', '-i', path, '-vf', f'scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    n = w * h * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3).astype(np.float32) / 255
name, fps = sys.argv[1], float(sys.argv[2])
rows, prev = [], None
for i, f in enumerate(frames(name)):
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    L = 0.2126 * r + 0.7152 * g + 0.0722 * b
    mx, mn = f.max(-1), f.min(-1); sat = np.where(mx > 0.02, (mx - mn) / np.maximum(mx, 1e-6), 0)
    # hue of saturated, visible pixels
    vis = (sat > 0.35) & (mx > 0.25)
    hue = None
    if vis.mean() > 0.002:
        rr, gg, bb = r[vis], g[vis], b[vis]; M = np.maximum(np.maximum(rr, gg), bb); m = np.minimum(np.minimum(rr, gg), bb); d = np.maximum(M - m, 1e-6)
        h = np.where(M == rr, ((gg - bb) / d) % 6, np.where(M == gg, (bb - rr) / d + 2, (rr - gg) / d + 4)) * 60
        hist = np.histogram(h, bins=12, range=(0, 360))[0]; hue = int(np.argmax(hist) * 30 + 15)
    small = L[::4, ::4]
    diff = float(np.abs(small - prev).mean()) if prev is not None else 0.0
    prev = small
    rows.append(dict(t=round(i / fps, 3), L=round(float(L.mean()), 4), L95=round(float(np.percentile(L, 95)), 4), black=round(float((L < 0.06).mean()), 3), white=round(float((L > 0.9).mean()), 3), sat=round(float(sat[mx > 0.1].mean()) if (mx > 0.1).any() else 0, 3), vis=round(float(vis.mean()), 4), hue=hue, diff=round(diff, 4), R=round(float(r.mean()), 3), G=round(float(g.mean()), 3), B=round(float(b.mean()), 3)))
json.dump(rows, open(name + '.stats.json', 'w'))
d = np.array([x['diff'] for x in rows]); L = np.array([x['L'] for x in rows])
# a cut: a change spike well above its neighbourhood
cuts = [0.0]
for i in range(1, len(d)):
    lo, hi = max(0, i - 6), min(len(d), i + 7); loc = np.median(d[lo:hi])
    if d[i] > 0.09 and d[i] > 3 * loc and rows[i]['t'] - cuts[-1] > 2.5 / fps: cuts.append(rows[i]['t'])
json.dump(cuts, open(name + '.cuts.json', 'w'))
sh = np.diff(cuts + [rows[-1]['t']])
print(f"{name}: {len(rows)} frames, {rows[-1]['t']:.1f}s | cuts {len(cuts)} | shot mean {sh.mean():.2f}s median {np.median(sh):.2f}s, <0.5s: {(sh < 0.5).sum()}, >2s: {(sh > 2).sum()}")
print(f"  luma mean {L.mean():.3f} median {np.median(L):.3f} | frames mostly black (>60% px < 0.06): {np.mean([x['black'] > 0.6 for x in rows]):.0%} | frames bright (luma > 0.5): {np.mean(L > 0.5):.0%}")
# flashes: luma jumps up by > 0.2 within 2 frames
fl = [rows[i]['t'] for i in range(2, len(L)) if L[i] - L[i - 2] > 0.2]
fl2 = []
for t in fl:
    if not fl2 or t - fl2[-1] > 0.15: fl2.append(t)
print(f"  flashes (luma +0.2 in 2 frames): {len(fl2)}; densest 1 s window: {max([sum(1 for u in fl2 if t <= u < t + 1) for t in fl2] or [0])}")
hues = [x['hue'] for x in rows if x['hue'] is not None]
if hues: print('  dominant hue share:', {h: f"{hues.count(h) / len(rows):.0%}" for h in sorted(set(hues), key=lambda h: -hues.count(h))[:6]})
