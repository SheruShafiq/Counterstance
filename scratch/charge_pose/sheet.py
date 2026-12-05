# sheet.py <tag> : multi-angle sheets per move, and dense strips
import sys, os, glob
from PIL import Image, ImageDraw
tag = sys.argv[1]; d = os.path.join(os.path.dirname(__file__), tag)
ANG = ['front', 'tq', 'side', 'back', 'lowfront', 'game']
def sheet(rows, out, scale=0.4):
    ims = [[Image.open(os.path.join(d, f'{r}_{a}.jpg')) for a in ANG] for r in rows if os.path.exists(os.path.join(d, f'{r}_front.jpg'))]
    rows = [r for r in rows if os.path.exists(os.path.join(d, f'{r}_front.jpg'))]
    w, h = int(960 * scale), int(640 * scale)
    S = Image.new('RGB', (w * len(ANG) + 110, h * len(ims)), (20, 20, 20)); D = ImageDraw.Draw(S)
    for i, row in enumerate(ims):
        D.text((6, i * h + h // 2), rows[i], fill=(255, 255, 0))
        for j, im in enumerate(row): S.paste(im.resize((w, h)), (110 + j * w, i * h))
    S.save(os.path.join(d, out), quality=88); print(os.path.join(d, out))
for base, rows in [('jump', ['jump0', 'jump50', 'jump100', 'jumpRel']), ('load', ['load0', 'load50', 'load100', 'loadRel']),
                   ('run11', ['run11_0', 'run11_50', 'run11_100', 'run11_Rel']), ('run22', ['run22_0', 'run22_50', 'run22_100', 'run22_Rel'])]:
    sheet(rows, f'sheet_{base}.jpg'); sheet([r + '_drawn' for r in rows], f'sheet_{base}_drawn.jpg')
for s in sorted(glob.glob(os.path.join(d, 'strip_*'))):
    fs = sorted(glob.glob(os.path.join(s, '*.jpg')))
    if not fs: continue
    cols = 10; w, h = 240, 160; n = len(fs); rws = (n + cols - 1) // cols
    S = Image.new('RGB', (w * cols, h * rws), (20, 20, 20)); D = ImageDraw.Draw(S)
    for i, f in enumerate(fs):
        im = Image.open(f).crop((180, 40, 780, 440)).resize((w, h)); S.paste(im, ((i % cols) * w, (i // cols) * h)); D.text(((i % cols) * w + 4, (i // cols) * h + 4), str(i), fill=(255, 255, 0))
    out = s + '.jpg'; S.save(out, quality=85); print(out)
