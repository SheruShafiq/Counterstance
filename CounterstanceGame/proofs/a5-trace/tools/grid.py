"""crop a film frame, enlarge it and draw a labelled pixel grid (frame coordinates), for tracing by eye:
   python grid.py <frame.png> <x0> <y0> <x1> <y1> <out.jpg> [step] [scale]"""
import sys
from PIL import Image, ImageDraw
src, x0, y0, x1, y1, out = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
step = int(sys.argv[7]) if len(sys.argv) > 7 else 25
k = int(sys.argv[8]) if len(sys.argv) > 8 else 3
im = Image.open(src).convert("RGB").crop((x0, y0, x1, y1)).resize(((x1 - x0) * k, (y1 - y0) * k), Image.LANCZOS)
d = ImageDraw.Draw(im)
for x in range((x0 // step + 1) * step, x1, step):
    d.line([((x - x0) * k, 0), ((x - x0) * k, im.height)], fill=(0, 255, 255) if x % 100 == 0 else (0, 110, 110), width=1)
    d.text(((x - x0) * k + 2, 2), str(x), fill=(255, 255, 255))
for y in range((y0 // step + 1) * step, y1, step):
    d.line([(0, (y - y0) * k), (im.width, (y - y0) * k)], fill=(0, 255, 255) if y % 100 == 0 else (0, 110, 110), width=1)
    d.text((2, (y - y0) * k + 2), str(y), fill=(255, 255, 255))
im.save(out, quality=92)
