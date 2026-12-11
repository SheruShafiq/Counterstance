# Clyde C front mask vs a reference picture (transparent PNG), laid over at the same chin-to-sole height, Alien X's outline in red.
# Usage: python dev/tools/clyde-alienx-overlay.py <tag> <ref.png> [ref_chin_px ref_sole_px]
# Writes scratch/clyde_redesign/overlay_<tag>.png and prints widths (m) every 0.04 chin heights, ours vs the reference.
import sys, os
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
tag, ref = sys.argv[1], sys.argv[2]
axchin, axsole = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (160, 1265)
D = os.path.join(ROOT, 'scratch', 'clyde_redesign')
ax = Image.open(ref).convert('RGBA')
m = np.array(Image.open(os.path.join(D, f'cap_{tag}', 'mask_front.png')).convert('RGB')).astype(int)
M = ~((m[:, :, 1] > 180) & (m[:, :, 0] < 90) & (m[:, :, 2] < 90))
ys = np.where(M.any(1))[0]; sole = ys.max()
px = 2.66 / 920; chin = sole - 1.947 / px
k = (sole - chin) / (axsole - axchin)
As = np.array(ax.resize((int(ax.width * k), int(ax.height * k)), Image.LANCZOS))[:, :, 3] > 128
def centre(mask, y):
    xs = np.where(mask[y])[0]; return (xs.min() + xs.max()) / 2, xs.max() - xs.min()
best = max(range(int(chin), int(chin + 0.35 / px)), key=lambda y: centre(M, y)[1] if M[y].any() else 0)
ourc = centre(M, best)[0]
axc = centre(As, int(330 * k))[0]
oy, ox = int(round(chin - axchin * k)), int(round(ourc - axc))
H, W = M.shape
AA = np.zeros_like(M)
for y in range(As.shape[0]):
    yy = y + oy
    if 0 <= yy < H:
        xs = np.where(As[y])[0] + ox; xs = xs[(xs >= 0) & (xs < W)]; AA[yy, xs] = True
cv = np.zeros((H, W, 3), np.uint8) + np.array([141, 143, 150], np.uint8)
cv[M] = [20, 20, 26]
edge = AA & ~(np.roll(AA, 1, 0) & np.roll(AA, -1, 0) & np.roll(AA, 1, 1) & np.roll(AA, -1, 1))
cv[AA & ~M] = [214, 120, 120]; cv[edge] = [255, 40, 40]
Image.fromarray(cv).resize((W * 2, H * 2), Image.NEAREST).crop((0, int(chin * 2) - 200, W * 2, H * 2)).save(os.path.join(D, f'overlay_{tag}.png'))
print('f     ours (m) [l, r]          ref (m) [l, r]')
for f in np.arange(1.04, 0.0, -0.04):
    y = int(round(sole - f * 1.947 / px))
    def seg(mask):
        xs = np.where(mask[y])[0]; return (xs.min(), xs.max()) if len(xs) else None
    fm = lambda s: '%5.2f [%+.2f,%+.2f]' % ((s[1] - s[0]) * px, (s[0] - ourc) * px, (s[1] - ourc) * px) if s else '   -'
    print('%.2f  %s   %s' % (f, fm(seg(M)), fm(seg(AA))))
