# Dev-only: a contact sheet of frames from a clip.  python sheet.py clip.mp4 out.jpg t0 t1 step [cols] [width]
import sys, subprocess, os, io
from PIL import Image, ImageDraw
FF = os.environ.get('FFMPEG', 'ffmpeg')
clip, out, t0, t1, step = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5])
cols = int(sys.argv[6]) if len(sys.argv) > 6 else 4; w = int(sys.argv[7]) if len(sys.argv) > 7 else 480
ims = []; t = t0
while t <= t1 + 1e-6:
    b = subprocess.run([FF, '-loglevel', 'error', '-ss', f'{t:.3f}', '-i', clip, '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], capture_output=True).stdout
    if b:
        im = Image.open(io.BytesIO(b)).convert('RGB'); im = im.resize((w, int(im.height * w / im.width)))
        ImageDraw.Draw(im).text((6, 6), f'{t:.2f}', fill=(255, 255, 0)); ims.append(im)
    t += step
h = ims[0].height; rows = (len(ims) + cols - 1) // cols
s = Image.new('RGB', (cols * w, rows * h))
for i, im in enumerate(ims): s.paste(im, ((i % cols) * w, (i // cols) * h))
s.save(out, quality=88)
