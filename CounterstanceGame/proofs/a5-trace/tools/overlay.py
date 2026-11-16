"""draw each traced pose over its film frame, to check the trace by sight: python overlay.py poses.json out_dir"""
import json, sys
from PIL import Image, ImageDraw
P = json.load(open(sys.argv[1]))
BONES = [("hip", "neck"), ("neck", "head"), ("neck", "elbow_r"), ("elbow_r", "hand_r"), ("neck", "elbow_l"), ("elbow_l", "hand_l"),
         ("hand_r", "blade_tip"), ("hip", "knee_l"), ("knee_l", "foot_l"), ("hip", "knee_r"), ("knee_r", "foot_r")]
for name, p in P.items():
    im = Image.open(p["frame"]).convert("RGB")
    d = ImageDraw.Draw(im)
    for a, b in BONES:
        col = (0, 255, 255) if a.endswith("_l") or b.endswith("_l") else (255, 0, 255) if "blade" in b else (0, 255, 0)
        d.line([tuple(p[a]), tuple(p[b])], fill=col, width=3)
    for k, v in p.items():
        if isinstance(v, list):
            d.ellipse([v[0] - 4, v[1] - 4, v[0] + 4, v[1] + 4], fill=(255, 255, 255))
    xs = [v[0] for v in p.values() if isinstance(v, list)]; ys = [v[1] for v in p.values() if isinstance(v, list)]
    box = (max(0, min(xs) - 60), max(0, min(ys) - 80), min(im.width, max(xs) + 60), min(im.height, max(ys) + 60))
    c = im.crop(box); c = c.resize((c.width * 2, c.height * 2), Image.LANCZOS)
    c.save("%s/overlay_%s.jpg" % (sys.argv[2], name), quality=92)
