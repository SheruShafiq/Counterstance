# Dev-only: one contact sheet from a dry run's stills (dry.sh's sheet, as a file so it runs on Windows too).
#   python drysheet.py <shot> [cols] [width] [stills dir]   → out/dry/<shot>.jpg (each still stamped with its recording second); the stills
#   are read from out/dry, or the folder named (drybatch.mjs keeps them outside the repo)
import sys, glob, re, os
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); OUTD = os.path.join(HERE, 'out', 'dry'); D = sys.argv[4] if len(sys.argv) > 4 else OUTD
s = sys.argv[1]; c = int(sys.argv[2]) if len(sys.argv) > 2 else 5; W = int(sys.argv[3]) if len(sys.argv) > 3 else 400
fs = sorted(glob.glob(os.path.join(D, f'{s}_*.jpg')), key=lambda f: int(re.findall(r'_(\d+)\.jpg$', f)[0]))
fs = [f for f in fs if re.fullmatch(re.escape(s) + r'_\d+\.jpg', os.path.basename(f))]
if not fs: sys.exit(f'no stills for {s}')
try: font = ImageFont.truetype('arial.ttf', 16)
except Exception: font = ImageFont.load_default()
ims = []
for f in fs:
    im = Image.open(f).convert('RGB'); im = im.resize((W, int(im.height * W / im.width))); n = int(re.findall(r'_(\d+)\.jpg$', f)[0])
    d = ImageDraw.Draw(im); d.rectangle([0, 0, 58, 20], fill=(0, 0, 0)); d.text((4, 2), '%.2f' % (n / 60), fill=(255, 255, 0), font=font); ims.append(im)
h = ims[0].height; S = Image.new('RGB', (c * W, ((len(ims) + c - 1) // c) * h))
for i, im in enumerate(ims): S.paste(im, ((i % c) * W, (i // c) * h))
out = os.path.join(OUTD, f'{s}.jpg'); S.save(out, quality=84); print(out, len(ims), S.size)
