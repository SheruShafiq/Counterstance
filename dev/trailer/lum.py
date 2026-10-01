# Dev-only: per-frame mean brightness of a clip (finds impact frames and lights-out).  python lum.py clip.mp4
import sys, subprocess, os, numpy as np
FF = os.environ.get('FFMPEG', 'ffmpeg')
raw = subprocess.run([FF, '-loglevel', 'error', '-i', sys.argv[1], '-vf', 'scale=32:18', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
a = np.frombuffer(raw, np.uint8).reshape(-1, 18 * 32).mean(1)
ev = [(i, a[i]) for i in range(len(a)) if a[i] > 120 or (i and a[i] - a[i - 1] > 40)]
print(os.path.basename(sys.argv[1]), 'impact:', ' '.join(f'{i/60:.2f}({v:.0f})' for i, v in ev[:20]))
