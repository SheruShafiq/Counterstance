# Contact sheet: frames at given times (or a range at a rate), each labelled with its time.
import sys, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
import os
FF = os.environ.get('FFMPEG', 'ffmpeg')  # a static ffmpeg works (imageio-ffmpeg ships one)
def grab(path, t, w, h):
    b = subprocess.run([FF, '-v', 'error', '-ss', f'{t:.3f}', '-i', path, '-frames:v', '1', '-vf', f'scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return Image.frombytes('RGB', (w, h), b) if len(b) == w * h * 3 else Image.new('RGB', (w, h))
path, out = sys.argv[1], sys.argv[2]; spec = sys.argv[3]; cols = int(sys.argv[4]) if len(sys.argv) > 4 else 5; w = int(sys.argv[5]) if len(sys.argv) > 5 else 256
h = w * 9 // 16
if ':' in spec: a, b, step = map(float, spec.split(':')); ts = list(np.arange(a, b + 1e-6, step))
else: ts = [float(x) for x in spec.split(',')]
rows = (len(ts) + cols - 1) // cols; sheet = Image.new('RGB', (cols * w, rows * h), 'black'); d = ImageDraw.Draw(sheet)
try: font = ImageFont.load_default(size=max(12, w // 18))
except TypeError: font = ImageFont.load_default()
for i, t in enumerate(ts):
    x, y = (i % cols) * w, (i // cols) * h; sheet.paste(grab(path, t, w, h), (x, y))
    d.rectangle([x, y, x + 58, y + 16], fill='black'); d.text((x + 3, y + 1), f'{t:.2f}s', fill='yellow', font=font)
sheet.save(out); print(out, len(ts), 'frames')
