# Shipped / Bow / Iai side by side: game camera first, then side and three-quarter, at 100% and the release, for the load and the jump
import os
from PIL import Image, ImageDraw
d = os.path.dirname(os.path.abspath(__file__)); V = ['shipped', 'bow', 'iai']
def tile(v, n, a):
    im = Image.open(os.path.join(d, (f'r3_{v}' if v != 'shipped' else 'r2_shipped'), f'{n}_{a}.jpg'))
    return (im.crop((280, 100, 840, 560)) if a == 'game' else im.crop((200, 100, 760, 560))).resize((420, 345))
for move in ['load', 'jump']:
    rows = [(f'{move}100', 'game'), (f'{move}Rel', 'game'), (f'{move}100', 'side'), (f'{move}100', 'tq'), (f'{move}Rel', 'side')]
    S = Image.new('RGB', (420 * len(rows), 345 * 3 + 30), (18, 18, 18)); D = ImageDraw.Draw(S)
    for j, (n, a) in enumerate(rows): D.text((j * 420 + 6, 8), f'{n} {a}', fill=(255, 230, 0))
    for i, v in enumerate(V):
        for j, (n, a) in enumerate(rows): S.paste(tile(v, n, a), (j * 420, 30 + i * 345))
        D.text((6, 30 + i * 345 + 6), v.upper(), fill=(255, 230, 0))
    out = os.path.join(d, f'r3_compare_{move}.jpg'); S.save(out, quality=88); print(out)
