# Dev-only: a take's frames as one contact sheet, every frame labelled with its take time (the review's eyes, 2026-11-06: the user,
# "review the base footage and gameplay much more critically, frame by frame"). Under each frame, its motion (mean frame difference,
# 0-255 luma at 160x90): under ~3 for more than a third of a second is a still the cut must not hold.
#   python sheet.py <take|file.mp4> [t0] [t1] [fps=10] [out.jpg]
import sys, os, subprocess, numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, '..', 'out', 'v5', 'raw')
a = sys.argv[1]; src = a if a.endswith('.mp4') else os.path.join(RAW, a + '.mp4')
t0 = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0; t1 = float(sys.argv[3]) if len(sys.argv) > 3 else 99.0
fps = float(sys.argv[4]) if len(sys.argv) > 4 else 10.0
out = sys.argv[5] if len(sys.argv) > 5 else os.path.join(HERE, '..', 'out', 'v5', 'sheets', os.path.basename(src)[:-4] + f'_{t0:g}-{t1:g}.jpg')
os.makedirs(os.path.dirname(out), exist_ok=True)
W, H = 320, 180
r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t0), '-i', src, '-t', str(t1 - t0), '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True)
fr = np.frombuffer(r.stdout, np.uint8).reshape(-1, H, W, 3)
g = fr.mean(3)[:, ::2, ::2]; mo = np.concatenate([[0], np.abs(np.diff(g, axis=0)).mean((1, 2))])
step = max(1, int(round(60 / fps))); idx = list(range(0, len(fr), step)); cols = 8; rows = (len(idx) + cols - 1) // cols
im = Image.new('RGB', (cols * W, rows * (H + 14)), 'black'); d = ImageDraw.Draw(im)
for k, i in enumerate(idx):
    x, y = (k % cols) * W, (k // cols) * (H + 14); im.paste(Image.fromarray(fr[i]), (x, y))
    m = mo[max(0, i - step + 1):i + 1].mean(); d.text((x + 4, y + 2), f'{t0 + i / 60:.2f}', fill='yellow')
    d.text((x + 4, y + H), f'motion {m:4.1f}', fill='#ff5050' if m < 3 else '#a0ffa0')
im.save(out, quality=85); print(out, len(fr), 'frames')
