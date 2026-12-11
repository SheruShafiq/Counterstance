# Clyde body study vs a design sheet: lays the masks from dev/tools/clyde-sheet-fit.mjs over the sheet's views at the same
# chin-to-sole height (the sheet's outline in red, where the sheet is wider in pink, where we are wider in blue).
# Usage: python dev/tools/clyde-sheet-fit.py <tag> [lean|heavy|sheet.png]
#   lean: the A-pose sheet (refs2/sheet_short.png); heavy: the four-view wide stance (refs2/sheet_heavy.png)
# Writes scratch/clyde_redesign/fit_<tag>/overlay[_heavy].png and prints, every 5 cm of height, the spans (m off the centre line) ours | sheet.
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
tag, which = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else 'lean')
D = os.path.join(ROOT, 'scratch', 'clyde_redesign')
# per sheet: metres a pixel with its chin at our chin height (1.946 m), its floor line, the rows its dashed floor lines cross, the height
# its views are centred at, and each view's columns and the mask it is laid over
SHEETS = {
    'lean': dict(file='sheet_short.png', sm=0.00316, ground=941, dash=[(913, 922)], cut=962, align=0.20,
                 views={'front': (335, 826, 'front'), 'side': (826, 986, 'side'), 'back': (1008, 1302, 'back')}),
    'heavy': dict(file='sheet_heavy.png', sm=1.946 / 813, ground=1028, dash=[(978, 983)], cut=1043, align=0.50,
                  views={'front': (120, 600, 'frontw'), 'quarter': (610, 1040, 'quarterw'),
                         'side': (1100, 1345, 'sidew'), 'back': (1420, 1880, 'backw')}),
}
sheet = os.path.join(D, 'refs2', SHEETS[which]['file']) if which in SHEETS else which
if which not in SHEETS: which = 'lean'  # custom sheets use the original A-pose layout
C = SHEETS[which]
SM, GROUND = C['sm'], C['ground']
PX = 2.66 / 920                                    # the render: 2.66 m over 920 px
S = np.asarray(Image.open(sheet).convert('RGB')).astype(int)
SF = S.min(axis=2) < 232
for a, b in C['dash']: SF[a:b] = SF[a - 1]
SF[C['cut']:] = False

def spans(row):
    xs = np.where(row)[0]
    if not len(xs): return []
    cut = np.where(np.diff(xs) > 2)[0]
    return [(a[0], a[-1]) for a in np.split(xs, cut + 1) if a[-1] - a[0] >= 2]

def centre(mask, h, px, ground):
    y = int(round(ground - h / px)); sp = spans(mask[y])
    return (sp[0][0] + sp[-1][1]) / 2 if sp else None

tiles, portraits = [], []
for name, (x0, x1, mk) in C['views'].items():
    prefix = os.path.join(D, f'fit_{tag}', mk)
    if name == 'quarter' and not os.path.exists(prefix + '_mask.png'): continue  # older three-view runs
    m = np.asarray(Image.open(prefix + '_mask.png').convert('RGB')).astype(int)
    M = m[:, :, 1] - np.maximum(m[:, :, 0], m[:, :, 2]) < 45  # include the white rim, reject green spill
    ys = np.where(M.any(1))[0]; sole = ys.max()
    if name != 'front': sole = max(y for y in ys if M[y].sum() > 8)
    R = SF[:, x0:x1].copy()
    if which == 'lean' and name == 'side': R[540:660, :12] = False   # the A-pose's hand beside it
    oc, rc = centre(M, C['align'], PX, sole), centre(R, C['align'], SM, GROUND)
    Hh, W = M.shape
    cv = np.zeros((Hh, W, 3), np.uint8) + np.array([141, 143, 150], np.uint8)
    RR = np.zeros_like(M)
    for y in range(Hh):
        h = (sole - y) * PX; ry = int(round(GROUND - h / SM))
        if not (0 <= ry < R.shape[0]): continue
        for (a, b) in spans(R[ry]):
            xa, xb = int(round(oc + (a - rc) * SM / PX)), int(round(oc + (b - rc) * SM / PX))
            RR[y, max(0, xa):min(W, xb + 1)] = True
    cv[M] = [20, 20, 26]; cv[RR & ~M] = [226, 130, 130]; cv[M & ~RR] = [70, 90, 200]
    edge = RR & ~(np.roll(RR, 1, 0) & np.roll(RR, -1, 0) & np.roll(RR, 1, 1) & np.roll(RR, -1, 1))
    cv[edge] = [255, 40, 40]
    tiles.append(cv)
    if which == 'heavy':
        portraits.append(Image.open(prefix + '_lit.png').convert('RGB').crop((150, 0, 570, 920)))
    body = (sole - np.arange(Hh)[:, None]) * PX <= 1.946
    overlap = (M & RR & body).sum() / ((M | RR) & body).sum()
    print(f'{name} silhouette IoU below chin: {overlap:.1%}')
    print(f'\n{name.upper()}   h     ours                                   | sheet')
    for h in np.arange(2.25, 0.0, -0.05):
        y = int(round(sole - h / PX))
        fm = lambda sp, c, k: ' '.join('[%+.3f %+.3f]' % ((a - c) * k, (b - c) * k) for a, b in sp)
        o = fm(spans(M[y]), oc, PX) if 0 <= y < Hh else ''
        ry = int(round(GROUND - h / SM)); r = fm(spans(R[ry]), rc, SM) if 0 <= ry < R.shape[0] else ''
        print('%.2f  %-46s | %s' % (h, o, r))
out = os.path.join(D, f'fit_{tag}', 'overlay.png' if which == 'lean' else f'overlay_{which}.png')
Image.fromarray(np.concatenate(tiles, axis=1)).save(out)
print('wrote', out)
if which == 'heavy' and len(portraits) == 4:
    report = Image.new('RGB', (1680, 1840), '#fff')
    for i, portrait in enumerate(portraits):
        report.paste(portrait, (420 * i, 0))
        centre_x = [355, 820, 1235, 1645][i]
        radius = 155 if i == 2 else 226
        ref = Image.fromarray(S[:1060, centre_x - radius:centre_x + radius].astype(np.uint8))
        half = round(radius * 876 / 1060)
        report.paste(ref.resize((2 * half, 876), Image.Resampling.LANCZOS), (420 * i + 210 - half, 964))
    draw = ImageDraw.Draw(report)
    try:
        font = ImageFont.truetype('arialbd.ttf', 20)
    except OSError:
        font = ImageFont.load_default()
    for y, title in [(0, 'DRAFT   /   CLYDE X   /   IN-GAME MODEL'), (920, 'DESIGN SHEET   /   ORIGINAL')]:
        draw.rectangle((0, y, 1680, y + 44), fill='#181c26')
        draw.text((24, y + 14), title, font=font, fill='white')
    report.save(os.path.join(D, f'fit_{tag}', 'comparison.png'))
