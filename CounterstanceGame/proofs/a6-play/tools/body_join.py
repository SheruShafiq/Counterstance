"""Proof A6: put rendered frames into one contact sheet, a label on each.

  python -I body_join.py <manifest.json>
manifest: {"out": "<sheet.jpg>", "title": "...", "cols": 6, "tiles": [{"file": "<frame.jpg>", "label": "..."} , ...]}
Tiles keep their own size (480x320); nothing is squeezed.
"""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

m = json.load(open(sys.argv[1]))
tiles = m["tiles"]
cols = m.get("cols", 6)
ims = [Image.open(t["file"]).convert("RGB") for t in tiles]
w, h = ims[0].size
rows = (len(ims) + cols - 1) // cols
head = 34
sheet = Image.new("RGB", (cols * w, rows * h + head), (24, 24, 28))
d = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype("arial.ttf", 18)
    small = ImageFont.truetype("arial.ttf", 15)
except OSError:
    font = small = ImageFont.load_default()
d.text((10, 7), m.get("title", ""), fill=(235, 235, 235), font=font)
for i, (im, t) in enumerate(zip(ims, tiles)):
    x, y = (i % cols) * w, (i // cols) * h + head
    sheet.paste(im, (x, y))
    d.rectangle([x, y, x + w - 1, y + h - 1], outline=(24, 24, 28))
    d.text((x + 8, y + 6), t["label"], fill=(20, 20, 24), font=small, stroke_width=2, stroke_fill=(245, 245, 245))
sheet.save(m["out"], quality=88)
print("SHEET", m["out"], sheet.size)
