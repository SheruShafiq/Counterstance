# A pose probe's views (dev/tools/pose-probe-clyde.mjs) in one row beside a reference sheet, both at the same height.
# Usage: python dev/tools/clyde-probe-vs-ref.py <tag> [variant column, default 0] [ref image, default the Alien X turnaround's top row]
# Writes scratch/clyde_redesign/<tag>_vs.png
import sys, os
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
D = os.path.join(ROOT, 'scratch', 'clyde_redesign')
tag = sys.argv[1]; col = int(sys.argv[2]) if len(sys.argv) > 2 else 0
ref = sys.argv[3] if len(sys.argv) > 3 else os.path.join(ROOT, 'dev', 'refs', 'alienx', 'ai-pair-turnaround.jpg')
p = Image.open(os.path.join(D, f'probe_{tag}.png')).convert('RGB')
cw = 520 if p.width % 520 == 0 else 260; chh = 920 if cw == 520 else 460; top = 30
tiles = [p.crop((col * cw, top + r * chh, col * cw + cw, top + r * chh + chh - 24)) for r in range((p.height - top) // chh)]
r = Image.open(ref).convert('RGB')
if ref.endswith('ai-pair-turnaround.jpg'): r = r.crop((0, 60, 1301, 920))
H = 900
tiles = [t.resize((int(t.width * H / t.height), H)) for t in tiles]
r = r.resize((int(r.width * H / r.height), H))
out = Image.new('RGB', (sum(t.width for t in tiles) + r.width, H), (200, 200, 200))
x = 0
for t in tiles: out.paste(t, (x, 0)); x += t.width
out.paste(r, (x, 0))
out.save(os.path.join(D, f'{tag}_vs.png'))
print(os.path.join(D, f'{tag}_vs.png'))
