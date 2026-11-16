# Puts the Blender clay views beside the approved ones, landscape, cells at their true size (never squeezed).
#   .venv/Scripts/python.exe -I tools/sheet_vee.py
# -> vee/vee_blender_vs_approved.jpg (the body as the approved clay shows it: body, head, hair, hands, feet; no clothes)
#    vee/vee_blender_dressed.jpg      (dressed, beside the approved dressed views whole_vee.png)
#    vee/vee_pose_test.jpg            (bones turned in Blender: the rig poses)
import os
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = os.path.join(HERE, 'vee', 'renders')
REF = os.path.normpath(os.path.join(HERE, '..', '..', '..', 'Counterstance', 'dev', 'refs', 'bodies', '2026-10-30-polish'))
CW, CH = 260, 480
try: F = ImageFont.truetype('consola.ttf', 16); FB = ImageFont.truetype('consolab.ttf', 22)
except OSError: F = FB = ImageFont.load_default()

def grid(cells, labels):
    g = Image.new('RGB', (4 * CW, 2 * CH), '#22262b'); d = ImageDraw.Draw(g)
    for i, (c, l) in enumerate(zip(cells, labels)):
        x, y = (i % 4) * CW, (i // 4) * CH; g.paste(c, (x, y)); d.text((x + 10, y + 8), l, fill='#fff', font=F)
    return g

def sheet(left, ltitle, right, rtitle, foot, out):
    W = left.width + 20 + right.width; H = max(left.height, right.height) + 50 + 34 * len(foot)
    s = Image.new('RGB', (W, H), '#15171a'); d = ImageDraw.Draw(s)
    d.text((10, 12), ltitle, fill='#fff', font=FB); d.text((left.width + 30, 12), rtitle, fill='#fff', font=FB)
    s.paste(left, (0, 50)); s.paste(right, (left.width + 20, 50))
    for i, t in enumerate(foot): d.text((14, 50 + max(left.height, right.height) + 8 + 34 * i), t, fill='#ddd', font=F)
    s.save(os.path.join(HERE, 'vee', out), quality=90); print(out, s.size)

ang = [i * 45 for i in range(8)]
body = grid([Image.open(os.path.join(R, f'body_{a:03d}.png')).convert('RGB') for a in ang], [f'blender {a}°' for a in ang])
appr = Image.open(os.path.join(REF, 'clay_vee.png')).convert('RGB').crop((0, 0, 4 * CW, 2 * CH))
sheet(body, 'Blender 5.1: vee.glb imported, clay (Workbench), body only', appr, 'Approved: dev/refs/bodies/2026-10-30-polish/clay_vee.png (the game, 2026-10-30)',
      ['Same pose (body-clay.js A-pose), same cells (260 x 480), same scale: 350 px from the head mesh\'s crown to the soles; hair above the crown.',
       'Blender meshes shown: body_* (the suit skin, the sheet head, hair, hands, feet), as the approved sheet keeps them. 0° = her front, 90° = her left.',
       'Shading differs on purpose: Workbench studio light here, a matcap there. Compare outlines and volumes, not the light.'], 'vee_blender_vs_approved.jpg')

dressed = grid([Image.open(os.path.join(R, f'dressed_{a:03d}.png')).convert('RGB') for a in ang], [f'blender dressed {a}°' for a in ang])
whole = Image.open(os.path.join(REF, 'whole_vee.png')).convert('RGB')
k = dressed.height / whole.height; whole = whole.resize((round(whole.width * k), dressed.height), Image.LANCZOS)  # uniform scale, aspect kept
sheet(dressed, 'Blender 5.1: vee.glb, dressed (every mesh)', whole, 'Approved: whole_vee.png (the game, dressed, clay then shaded)',
      ['Right: the approved sheet scaled uniformly to the left\'s height (aspect kept); its own cells and scale.'], 'vee_blender_dressed.jpg')

pose = [Image.open(os.path.join(R, f'pose_{a:03d}.png')).convert('RGB') for a in (0, 45, 90)]
p = Image.new('RGB', (3 * CW, CH + 40), '#22262b'); d = ImageDraw.Draw(p)
for i, c in enumerate(pose): p.paste(c, (i * CW, 40))
d.text((10, 10), 'Pose test in Blender: upper_arm.R -70°, forearm.L -60°, thigh.R +60°, shin.R -80°, head 30°', fill='#fff', font=F)
p.save(os.path.join(HERE, 'vee', 'vee_pose_test.jpg'), quality=90); print('vee_pose_test.jpg', p.size)
