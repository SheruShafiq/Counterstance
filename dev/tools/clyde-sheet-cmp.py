# Clyde C vs the Draft C3 design sheet: per-view silhouette overlap and width profiles.
# Usage: python dev/tools/clyde-sheet-cmp.py <tag>   (reads scratch/clyde_redesign/cap_<tag>/mask_*.png + marks.json,
#        written by capture-clyde.mjs; writes cmp_overlay.png and cmp.txt next to them)
# Both figures are scaled so sole-to-chin matches and centred on the hip band; the sheet is the drawn turnaround in
# scratch/clyde_redesign/draft_C3_wing_panels.jpg (soles ~y551, chin ~y146 in every view).
import sys, os, json
from PIL import Image
import numpy as np
from scipy import ndimage as ndi

TAG = sys.argv[1] if len(sys.argv) > 1 else 'd18'
DIR = os.path.join('scratch', 'clyde_redesign', f'cap_{TAG}')
SHEET = os.path.join('scratch', 'clyde_redesign', 'draft_C3_wing_panels.jpg')
meta = json.load(open(os.path.join(DIR, 'marks.json')))
M = meta['marks']
PXM = meta['H'] / meta['SPAN']  # render px per metre

sheet = np.asarray(Image.open(SHEET).convert('L')).astype(int)
# view -> (sheet x0, x1, mirror?) ; chin / sole rows shared across the turnaround
VIEWS = {'front': (370, 575, False), 'left_side': (610, 715, False), 'right_side': (748, 854, False), 'back': (883, 1087, False)}
S_CHIN, S_TOP = 146, 90  # skull top under the hair (front read)

def sheet_mask(x0, x1):
    m = sheet[55:570, x0:x1] < 215
    m = ndi.binary_closing(m, iterations=1)
    lab, n = ndi.label(m)
    k = 1 + int(np.argmax(ndi.sum(m, lab, range(1, n + 1))))
    out = np.zeros(sheet.shape, bool)
    out[55:570, x0:x1] = fill_small(lab == k, 260)
    return out

def fill_small(m, max_area):
    holes = ndi.binary_fill_holes(m) & ~m
    lab, n = ndi.label(holes)
    if n:
        area = ndi.sum(holes, lab, range(1, n + 1))
        keep = np.isin(lab, 1 + np.where(area <= max_area)[0])
        m = m | keep
    return m

def render_mask(v):
    a = np.asarray(Image.open(os.path.join(DIR, f'mask_{v}.png')).convert('RGB')).astype(int)
    m = ~((a[..., 1] > 150) & (a[..., 0] < 110) & (a[..., 2] < 110))
    lab, n = ndi.label(m)
    if n == 0:
        return m
    k = 1 + int(np.argmax(ndi.sum(m, lab, range(1, n + 1))))
    return fill_small(lab == k, 900)

def to_canvas(mask, sole, chin, cx, H=900, sole_y=860, chin_y=180, W=360):
    """Resample a mask so sole->sole_y, chin->chin_y, cx->W/2."""
    k = (sole - chin) / (sole_y - chin_y)
    ys = sole + (np.arange(H) - sole_y) * k
    xs = cx + (np.arange(W) - W / 2) * k
    yi = np.clip(np.round(ys).astype(int), 0, mask.shape[0] - 1)
    xi = np.clip(np.round(xs).astype(int), 0, mask.shape[1] - 1)
    out = mask[yi][:, xi]
    out[(ys < 0) | (ys >= mask.shape[0]), :] = False
    out[:, (xs < 0) | (xs >= mask.shape[1])] = False
    return out

def hip_cx(mask, sole, chin):
    y = int(round(sole - 0.52 * (sole - chin)))
    xs = np.where(mask[y - 3:y + 4].any(0))[0]
    return 0.5 * (xs[0] + xs[-1])

BANDS = [('crown', 1.10), ('eyes', 1.06), ('jaw', 1.01), ('neck', 0.975), ('trapz', 0.945), ('shldr', 0.915), ('delts', 0.87), ('chest', 0.82), ('ribs', 0.76), ('waist', 0.70),
         ('belt', 0.655), ('hips', 0.60), ('thigh', 0.50), ('knee', 0.36), ('calf', 0.26), ('shin', 0.18), ('ankle', 0.10), ('boot', 0.03)]
lines = [f'=== Clyde C {TAG} vs Draft C3 sheet (scaled sole->chin; widths in chin-heights x100) ===']
tiles = []
for v, (x0, x1, mir) in VIEWS.items():
    sm = sheet_mask(x0, x1)
    srows = np.where(sm.any(1))[0]
    s_sole = srows[-1]
    s_cx = hip_cx(sm, s_sole, S_CHIN)
    rm = render_mask(v)
    rrows = np.where(rm.any(1))[0]
    r_sole = rrows[-1]
    r_chin = r_sole - (M['chin'] - 0.0) * PXM
    r_cx = hip_cx(rm, r_sole, r_chin)
    A = to_canvas(sm, s_sole, S_CHIN, s_cx)
    B = to_canvas(rm, r_sole, r_chin, r_cx)
    inter, union = (A & B).sum(), (A | B).sum()
    iou = inter / max(1, union)
    lines.append(f'\n--- {v.upper()}  IoU {iou:.3f}   sheet-only {((A & ~B).sum() / max(1, A.sum())):.3f}   render-only {((B & ~A).sum() / max(1, A.sum())):.3f}')
    lines.append(f'{"band":>7} {"sheet":>7} {"render":>7} {"diff%":>7}   sheet[l,r]  render[l,r] (from centre)')
    for name, f in BANDS:
        y = int(round(860 - f * (860 - 180)))
        def span(M2):
            xs = np.where(M2[y - 2:y + 3].any(0))[0]
            return (xs[0] - 180, xs[-1] - 180) if len(xs) else (0, 0)
        sa, ra = span(A), span(B)
        sw, rw = (sa[1] - sa[0]) / 6.8, (ra[1] - ra[0]) / 6.8
        d = (rw - sw) / sw * 100 if sw else 0
        def segs(M2):
            row = M2[y - 1:y + 2].any(0).astype(int)
            e = np.diff(np.concatenate([[0], row, [0]]))
            st, en = np.where(e == 1)[0], np.where(e == -1)[0]
            return ' '.join(f'{(b - a) / 6.8:.1f}' for a, b in zip(st, en) if b - a > 3)
        lines.append(f'{name:>7} {sw:7.1f} {rw:7.1f} {d:+7.0f}   [{sa[0]:+4d},{sa[1]:+4d}]  [{ra[0]:+4d},{ra[1]:+4d}]   parts sheet({segs(A)}) render({segs(B)})')
    if v == 'left_side':  # the whole side profile, finer (faces left: front = the smaller x)
        lines.append('   side profile, every 0.02 chin-heights: front back (px from the hip centre, 1 px = chin/680)')
        for k in range(122, 0, -2):
            f = k / 100
            y = int(round(860 - f * (860 - 180)))
            def fb(M2):
                xs = np.where(M2[y - 1:y + 2].any(0))[0]
                if not len(xs):
                    return '   --   --'
                row = M2[y - 1:y + 2].any(0).astype(int)
                e = np.diff(np.concatenate([[0], row, [0]]))
                st, en = np.where(e == 1)[0], np.where(e == -1)[0]
                return f'{xs[0] - 180:+5d}{xs[-1] - 180:+5d}  ({len(st)} part{"s" if len(st) > 1 else ""})'
            lines.append(f'   {f:5.2f}  sheet {fb(A):22s} render {fb(B)}')
    rgb = np.full(A.shape + (3,), 245, np.uint8)
    rgb[A & ~B] = (60, 120, 235)   # sheet only: blue
    rgb[B & ~A] = (230, 80, 60)    # render only: red
    rgb[A & B] = (40, 40, 48)      # both: dark
    for f in [0.87, 0.70, 0.36]:
        y = int(round(860 - f * (860 - 180)))
        rgb[y, ::4] = (150, 150, 150)
    tiles.append((v, rgb))

W = sum(t[1].shape[1] for t in tiles)
canvas = Image.new('RGB', (W, 930), (16, 18, 24))
x = 0
from PIL import ImageDraw
d = ImageDraw.Draw(canvas)
for v, rgb in tiles:
    canvas.paste(Image.fromarray(rgb), (x, 30))
    d.text((x + 8, 8), f'{TAG} {v}: blue=sheet only, red=render only', fill=(230, 235, 245))
    x += rgb.shape[1]
canvas.save(os.path.join(DIR, 'cmp_overlay.png'))
open(os.path.join(DIR, 'cmp.txt'), 'w').write('\n'.join(lines) + '\n')
print('\n'.join(lines))
