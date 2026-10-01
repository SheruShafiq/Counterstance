# Dev-only: review every cut: the frame before, the cut frame, and 0.15 s after, one row per cut.
#   python cuts.py clip.mp4 out.jpg t1 t2 ...
import sys, os, subprocess, io
from PIL import Image, ImageDraw
FF = os.environ.get('FFMPEG', 'ffmpeg'); clip, out = sys.argv[1], sys.argv[2]; ts = [float(t) for t in sys.argv[3:]]
w = 400; rows = []
def grab(t):
    b = subprocess.run([FF, '-loglevel', 'error', '-ss', f'{max(0, t):.4f}', '-i', clip, '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], capture_output=True).stdout
    im = Image.open(io.BytesIO(b)).convert('RGB'); return im.resize((w, int(im.height * w / im.width)))
for t in ts:
    ims = [grab(t - 2 / 60), grab(t + 0.5 / 60), grab(t + 0.15)]
    r = Image.new('RGB', (w * 3, ims[0].height)); [r.paste(im, (i * w, 0)) for i, im in enumerate(ims)]
    ImageDraw.Draw(r).text((6, 6), f'cut {t:.2f}', fill=(255, 255, 0)); rows.append(r)
s = Image.new('RGB', (w * 3 * 2, rows[0].height * ((len(rows) + 1) // 2)))
for i, r in enumerate(rows): s.paste(r, ((i % 2) * w * 3, (i // 2) * r.height))
s.save(out, quality=82)
