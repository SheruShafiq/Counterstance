#!/bin/bash
# Dev-only (v4): try a take's script without recording it: DRY=1, a still every N frames (default 30), then one contact sheet.
#   bash dry.sh <shot> [every]   → out/dry/<shot>.jpg and the log line
cd "$(dirname "$0")"; source env.sh; s=$1; n=${2:-30}; rm -f out/dry/${s}_*.jpg
DRY=1 STILLS=$n nice -n 19 node capture.mjs shots/$s.js > $S/$s.dry.log 2>&1; grep -E "^$s |pageerror|fatal|another recording" $S/$s.dry.log | cut -c1-3000
$PY - "$s" <<'PY'
import sys, glob, re
from PIL import Image, ImageDraw
s = sys.argv[1]; fs = sorted(glob.glob(f'out/dry/{s}_*.jpg'), key=lambda f: int(re.findall(r'_(\d+)\.jpg$', f)[0]))
if not fs: sys.exit()
W = 400; ims = []
for f in fs:
    im = Image.open(f).convert('RGB'); im = im.resize((W, int(im.height * W / im.width))); n = int(re.findall(r'_(\d+)\.jpg$', f)[0]); ImageDraw.Draw(im).text((5, 5), '%.2f' % (n / 60), fill=(255, 255, 0)); ims.append(im)
c = 5; h = ims[0].height; S = Image.new('RGB', (c * W, ((len(ims) + c - 1) // c) * h))
for i, im in enumerate(ims): S.paste(im, ((i % c) * W, (i // c) * h))
S.save(f'out/dry/{s}.jpg', quality=82)
PY
