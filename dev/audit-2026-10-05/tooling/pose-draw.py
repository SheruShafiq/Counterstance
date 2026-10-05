# PROTOTYPE drawer for pose-sheet.mjs: three orthographic stick views per moment. Right side warm, left side cool, blade
# yellow, a limb the IK had to shorten red, the unedited pose (with --patch) grey underneath, the tip's path dotted.
import json, sys
from PIL import Image, ImageDraw, ImageFont
data = json.load(open(sys.argv[1])); out = sys.argv[2]
CW, VH, TH, LH, S = 170, 175, 140, 18, 72   # column width, side/front view height, top view height, label height, px per metre
font = ImageFont.load_default()
rows = data['sheet']; ncol = max(len(r['frames']) for r in rows)
RH = LH + VH * 2 + TH + 6
W, H = CW * ncol, RH * len(rows) + 4
im = Image.new('RGB', (W, H), (8, 8, 12)); d = ImageDraw.Draw(im)
R_COL, L_COL, BODY, BLADE, CLAMP, GHOST = (255, 160, 70), (90, 160, 255), (235, 235, 235), (255, 230, 60), (255, 40, 40), (85, 85, 95)
BONES = [('hip', 'neck', 'body'), ('shR', 'shL', 'body'), ('shR', 'elR', 'R'), ('elR', 'haR', 'R'), ('shL', 'elL', 'L'), ('elL', 'haL', 'L'),
         ('hpR', 'hpL', 'body'), ('hpR', 'knR', 'R'), ('knR', 'ftR', 'R'), ('hpL', 'knL', 'L'), ('knL', 'ftL', 'L'), ('pom', 'tip', 'blade')]
LIMB_OF = {'elR': 'armR', 'haR': 'armR', 'elL': 'armL', 'haL': 'armL', 'knR': 'legR', 'ftR': 'legR', 'knL': 'legL', 'ftL': 'legL'}
def proj(view, p, ox, oy):  # p = [right, up, fwd]
    r, u, f = p
    if view == 'side':  return (ox + CW * 0.42 + f * S, oy + VH - 14 - u * S)
    if view == 'front': return (ox + CW * 0.5 - r * S, oy + VH - 14 - u * S)
    return (ox + CW * 0.5 + r * S * 0.9, oy + TH * 0.62 - f * S * 0.9)       # top: forward is up the page
def draw_fig(view, P, ox, oy, clamps, ghost=False):
    for a, b, kind in BONES:
        col = GHOST if ghost else {'body': BODY, 'R': R_COL, 'L': L_COL, 'blade': BLADE}[kind]
        if not ghost and LIMB_OF.get(b) in clamps: col = CLAMP
        w = 1 if ghost else (3 if kind == 'blade' else 2)
        d.line([proj(view, P[a], ox, oy), proj(view, P[b], ox, oy)], fill=col, width=w)
    hx, hy = proj(view, P['head'], ox, oy); rr = 0.11 * S * (0.9 if view == 'top' else 1)
    d.ellipse([hx - rr, hy - rr, hx + rr, hy + rr], outline=GHOST if ghost else BODY, width=1)
    if not ghost:
        tx, ty = proj(view, P['tip'], ox, oy); d.ellipse([tx - 2, ty - 2, tx + 2, ty + 2], fill=BLADE)
for ri, row in enumerate(rows):
    y0 = 2 + ri * RH
    for ci, f in enumerate(row['frames']):
        x0 = ci * CW
        d.rectangle([x0, y0, x0 + CW - 1, y0 + RH - 3], outline=(40, 40, 50))
        lab = f"{row['name']} {f['label']}" if ci == 0 else f['label']
        d.text((x0 + 4, y0 + 3), lab, fill=(255, 210, 120) if 'STRIKE' in f['label'] else (200, 200, 210), font=font)
        for vi, view in enumerate(['side', 'front', 'top']):
            oy = y0 + LH + vi * VH
            if view != 'top':
                gy = oy + VH - 14; d.line([(x0 + 4, gy), (x0 + CW - 4, gy)], fill=(50, 50, 60))
            for i, p in enumerate(row['trail'][::2]):   # the tip's whole path, dotted
                px, py = proj(view, p, x0, oy); d.point((px, py), fill=(110, 95, 30))
            if f.get('ghost'): draw_fig(view, f['ghost'], x0, oy, {}, ghost=True)
            draw_fig(view, f['P'], x0, oy, f['clamps'])
            if ci == 0: d.text((x0 + 4, oy + 2), {'side': 'SIDE fwd->', 'front': 'FRONT (faces you)', 'top': 'TOP fwd ^'}[view], fill=(110, 110, 125), font=font)
        info = f"v {f['speed']} m/s" + (f"  moved {f['delta']['worstCm']}cm" if f.get('delta') else '')
        d.text((x0 + 4, y0 + RH - 16), info, fill=(150, 150, 160), font=font)
        if f['clamps']: d.text((x0 + 4, y0 + LH + 2 + (12 if ci == 0 else 0)), 'IK ' + ' '.join(f"{k}{v}" for k, v in f['clamps'].items()), fill=CLAMP, font=font)
im.save(out, optimize=True)
