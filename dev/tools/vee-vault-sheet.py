# Contact sheets of the speed vault from a dev/tools/vee-vault.mjs capture (FRAMES=1), every frame, per vault and camera:
#   take-off: 8 frames before the take-off to the palm landing flat; landing: the hips passing the far edge to 10 frames after touchdown.
#   python dev/tools/vee-vault-sheet.py <capdir> <label (vee-vault.mjs's, default vault)> <take> <n: 0,1,2 = the 0.6, 0.9, 1.2 m hurdle> <out dir> [cams=side,front,chase]
# (2026-12-10; r2/r3 used a copy in scratch/vee_moves/vault/r2/sheet.py with fixed ranges)
import sys, json, os
from PIL import Image, ImageDraw, ImageFont
d, vr, take, n, out = sys.argv[1:6]; n = int(n); cams = (sys.argv[6] if len(sys.argv) > 6 else 'side,front,chase').split(',')
F = json.load(open(f'{d}/{vr}/log/{take}.json'))['frames']
st = [i for i, x in enumerate(F) if x['state'] == 'mantle' and (i == 0 or F[i - 1]['state'] != 'mantle')]
a = st[n]; e = a
while e < len(F) and F[e]['state'] == 'mantle': e += 1
td = next((i for i in range(e, len(F)) if F[i].get('onGround')), e)
pi = 1 if (F[a].get('m') or {}).get('sg') == -1 else 0
plant = next((i for i in range(a, e) if F[i].get('palm') and F[i]['palm'][pi] >= 0.999), a + 6)
edge = next((i for i in range(a, e) if F[i].get('m') and F[i]['m'].get('s') is not None and F[i]['m']['s'] > F[i]['m']['D']), e)
try: fnt = ImageFont.truetype('C:/Windows/Fonts/consola.ttf', 18)
except OSError: fnt = ImageFont.load_default()
H = ['06', '09', '12'][n] if not take.startswith('stand') else take[-2:]
os.makedirs(out, exist_ok=True)
def sheet(fr, cam, path, cols=9, W=360, Hh=225):
    rows = (len(fr) + cols - 1) // cols; S = Image.new('RGB', (cols * W, rows * Hh), (12, 12, 14))
    for i, f in enumerate(fr):
        p = f'{d}/{vr}/frames/{take}_{cam}/{f:04d}.jpg'
        if not os.path.exists(p): continue
        im = Image.open(p).convert('RGB').crop((240, 60, 1040, 560)).resize((W, Hh))
        tag = f'f{f - a:+d}' + (' TO' if f == a else ' PALM' if f == plant else ' EDGE' if f == edge else ' TD' if f == td else '')
        ImageDraw.Draw(im).text((6, 4), tag, font=fnt, fill=(255, 255, 0)); S.paste(im, ((i % cols) * W, (i // cols) * Hh))
    S.save(path, quality=85)
for cam in cams:
    sheet(list(range(max(0, a - 8), plant + 1)), cam, f'{out}/{take}_{H}_{cam}_takeoff.jpg')
    sheet(list(range(edge, min(len(F) - 1, td + 10) + 1)), cam, f'{out}/{take}_{H}_{cam}_landing.jpg')
print(take, H, 'takeoff', a, 'plant', plant, 'edge', edge, 'td', td)
