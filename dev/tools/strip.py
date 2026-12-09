# A comparison strip: one row per capture folder (a dev/tools/vee-capture.mjs output with FRAMES=1), the same frames of one take side by side.
#   python dev/tools/strip.py <take> <cam> <z> <rel frames, e.g. -4,0,4,8> <out.jpg> <dir>[=label] <dir>[=label] ...
# z: the event's frame; each frame shown is z + rel. (From scratch/vee_moves/fx/f1/strip3g.py.)
import sys
from PIL import Image, ImageDraw, ImageFont
take, cam, z, fl, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), [int(x) for x in sys.argv[4].split(',')], sys.argv[5]
rows = [(a.split('=', 1) + [a.split('=', 1)[0]])[:2] for a in sys.argv[6:]]
try: fnt = ImageFont.truetype('C:/Windows/Fonts/consola.ttf', 22)
except OSError: fnt = ImageFont.load_default()
W, H = 512, 340
S = Image.new('RGB', (len(fl) * W, len(rows) * (H + 30)), (12, 12, 14)); d = ImageDraw.Draw(S)
for r, (tag, lab) in enumerate(rows):
    y0 = r * (H + 30); d.text((8, y0 + 4), f'{lab}  {take} {cam}', font=fnt, fill=(255, 230, 128))
    for k, f in enumerate(fl):
        im = Image.open(f'{tag}/frames/{take}_{cam}/{z + f:04d}.jpg').convert('RGB').crop((160, 40, 1120, 680)).resize((W, H))
        ImageDraw.Draw(im).text((6, 4), f'{f:+d}', font=fnt, fill=(255, 255, 255)); S.paste(im, (k * W, y0 + 30))
S.save(out, quality=86); print(out)
