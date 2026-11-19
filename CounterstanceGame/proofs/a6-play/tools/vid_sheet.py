"""Proof A6, clips from video: put the tiles vid_retarget.py rendered into one contact sheet per clip.

  python vid_sheet.py <tiles dir> <name> [<name> ...]      writes ../out/vid/<name>.jpg

Ten frames across the clip, evenly spaced (and the marked frames, tagged); the top row is seen from the side (she faces right), the bottom row from the front (her left
is on the right of the picture). Every tile has the same scale, drawn in: the floor (a dark line), the origin (a dashed vertical line:
where the first frame stood), a tick every half metre along the floor. Workbench renders, 260 px a tile.
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE) + "/out/vid"
tiles_dir = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
try:
    font = ImageFont.truetype("arial.ttf", 13)
    big = ImageFont.truetype("arial.ttf", 15)
except OSError:
    font = big = ImageFont.load_default()

for name in sys.argv[2:]:
    d = "%s/%s" % (tiles_dir, name)
    rep = json.load(open(d + "/report.json"))
    v = rep["view"]
    T, S, cz = v["size"], v["S"], v["cz"]
    frames, fps = v["frames"], 60.0
    head = 26
    sheet = Image.new("RGB", (T * len(frames), 2 * T + head), (30, 30, 34))
    dr = ImageDraw.Draw(sheet)
    marks = rep.get("marks", {})
    dr.text((6, 5), "vid_%s: %d frames at 60 a second (%.2f s). marks %s.  top: side view, she faces right; bottom: front view, her left on the right.  floor line, dashed line = the origin, ticks every 0.5 m" % (
        name, rep["frames"], rep["frames"] / fps, json.dumps(marks) if marks else "none"), fill=(235, 235, 235), font=font)
    for c, f in enumerate(frames):
        for r, (kind, cen) in enumerate((("s", v["cx"]), ("f", v["cy"]))):
            im = Image.open("%s/%s_%04d.png" % (d, kind, f)).convert("RGB")
            tile = ImageDraw.Draw(im)
            zy = T / 2 - (0 - cz) / S * T                          # the floor
            tile.line([(0, zy), (T, zy)], fill=(40, 40, 40), width=2)
            ox = T / 2 + (0 - cen) / S * T                        # the origin
            for y in range(0, T, 8):
                tile.line([(ox, y), (ox, y + 4)], fill=(200, 60, 60), width=1)
            k = int((cen - S / 2) // 0.5) - 1
            while True:
                xm = k * 0.5
                px = T / 2 + (xm - cen) / S * T
                k += 1
                if px < 0:
                    continue
                if px > T:
                    break
                tile.line([(px, zy), (px, zy + 5)], fill=(40, 40, 40), width=1)
            tag = "".join("  " + k.upper() for k, m in marks.items() if m == f)
            tile.text((5, 4), "f%d  %.2fs%s" % (f, (f - 1) / fps, tag), fill=(170, 20, 20) if tag else (20, 20, 20), font=big)
            sheet.paste(im, (c * T, head + r * T))
        dr.line([(c * T, head), (c * T, head + 2 * T)], fill=(30, 30, 34), width=1)
    path = "%s/%s.jpg" % (OUT, name)
    sheet.save(path, quality=88)
    print("sheet", path, sheet.size)
