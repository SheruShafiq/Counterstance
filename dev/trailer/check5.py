# Dev-only (v4): the cut's safety and sound checks.  python check5.py out/counterstance_trailer_v4.mp4
#   flashes: a frame whose mean brightness jumps up by more than 20% of full scale and comes back within 0.5 s is one flash (the photo-
#            sensitivity guideline: no more than 3 in any second; QUESTIONS 74 keeps the game to it); lists every second over the limit
#   loudness: integrated LUFS, true peak and the loudness range, from ffmpeg's ebur128
import sys, os, subprocess, re, numpy as np
FF = os.environ.get('FFMPEG', 'ffmpeg'); clip = sys.argv[1]
w, h = 96, 54
raw = subprocess.run([FF, '-loglevel', 'error', '-i', clip, '-vf', f'scale={w}:{h},format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
L = np.frombuffer(raw, np.uint8).reshape(-1, h, w).mean((1, 2)) / 255.0; n = len(L); fps = 60
ups = [i for i in range(1, n) if L[i] - L[i - 1] > 0.2]
flashes = []
for i in ups:
    base = L[max(0, i - 3):i].min(); back = [j for j in range(i + 1, min(n, i + 30)) if L[j] < base + 0.1]
    if back: flashes.append(i)
worst, bad = 0, []
for s in range(0, n, fps // 4):
    c = sum(1 for f in flashes if s <= f < s + fps); worst = max(worst, c)
    if c > 3: bad.append(s / fps)
print(f'frames {n} ({n / fps:.2f} s); flashes {len(flashes)} at', ', '.join(f'{f / fps:.2f}' for f in flashes))
print(f'most in any second: {worst} (limit 3)', 'OVER at ' + ', '.join(f'{b:.2f}' for b in bad) if bad else 'ok')
r = subprocess.run([FF, '-hide_banner', '-nostats', '-i', clip, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = r[r.rfind('Summary'):]
for k in ['I:', 'LRA:', 'Peak:']:
    q = re.search(re.escape(k) + r'\s+(-?[\d.]+)', m); print(k, q.group(1) if q else '?')
