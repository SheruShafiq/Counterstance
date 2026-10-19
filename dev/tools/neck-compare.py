# The game's neck against the face sheets' (CS-208, FB-994): dev/scenarios/neck-sil.js's silhouettes (head and skin, black on white, the
# left side and the front in the head's frame) laid over the sheets' profile and front panels at the head's height, aligned on the head's
# box (its middle and its height; the skull's back and the face's front then tell how the heads' depths differ), and read row by row below the chin: the
# neck's front and back (profile) and half-width (front), in head units (y 1 the crown, -1 the chin; z toward the face, 0 the head's
# middle at the eye line; x across). The sheet's figure is the dark inside its bright rim; the rim's outer edge is read.
#   node dev/tools/run.mjs dev/scenarios/neck-sil.js --arg hero=vee > ns.json; ~/.venvs/motion/bin/python -I dev/tools/neck-compare.py vee ns.json out.png
import cv2, sys, json, numpy as np
hero, js, out = sys.argv[1], sys.argv[2], sys.argv[3]
# the face sheets: the profile panel's head box and crop, the front panel's (top, bottom, left, right; x, y, w, h), as head-hull.py reads them
FACE = {'vee': ('dev/refs/heads/2026-10-18_user_vee_face_sheet.jpg', (1222, 1610, 967, 1322), (880, 1080, 480, 560), (1232, 1610, 240, 510), (180, 1150, 400, 520)),
        'clyde': ('dev/refs/heads/2026-10-18_user_clyde_face_sheet.jpg', (782, 1062, 810, 1025), (760, 640, 340, 460), (782, 1062, 140, 317), (60, 640, 340, 460))}
path, PB, PC, FB, FC = FACE[hero]; sh = cv2.imread(path); gs = cv2.cvtColor(sh, cv2.COLOR_BGR2GRAY)
txt = open(js).read(); res = json.loads(txt[txt.index('{'):txt.rindex('}') + 1]); res = res.get('result', res); views = {v['view']: v for v in res['views']}
g = cv2.imread(f'dev/shots/neck_sil_{hero}.png'); C = 300
def sil(i): cell = g[0:C, i * C:(i + 1) * C]; return (cv2.cvtColor(cell, cv2.COLOR_BGR2GRAY) < 128).astype(np.uint8) * 255
def warp(mask, box, t, b, l, r, front_left):  # the game's head box onto the sheet's: the height by the crown and chin, the x by the head's middle (the game's head is shallower than the sheet's; aligned on the face's front, its neck read 0.16 forward of where it is)
  s = (b - t) / (box['bottom'] - box['top']); x0 = (l + r) / 2 - (box['left'] + box['right']) / 2 * s
  M = np.float32([[s, 0, x0], [0, s, t - box['top'] * s]]); return cv2.warpAffine(mask, M, (sh.shape[1], sh.shape[0]))
def rim(row, x0, x1):  # the sheet's figure in a row: the rim's outer extent
  xs = np.where(gs[row, x0:x1] > 90)[0]; return (x0 + xs.min(), x0 + xs.max()) if len(xs) else None
def ext(m, row, x0, x1): xs = np.where(m[row, x0:x1] > 0)[0]; return (x0 + xs.min(), x0 + xs.max()) if len(xs) else None
rows = []
# the profile: the face to the image's left in both; z = (zc - px) / s, zc the head's middle at the eye line
t, b, l, r = PB; s = (b - t) / 2; wp = warp(sil(0), views['left side'], t, b, l, r, True); e = rim(int(t + 0.9 * s), l - 10, r + 10); zc = (e[0] + e[1]) / 2
t2, b2, l2, r2 = FB; s2 = (b2 - t2) / 2; wf = warp(sil(1), views['front'], t2, b2, l2, r2, True); e2 = rim(int(t2 + 0.9 * s2), l2 - 10, r2 + 10); xc = (e2[0] + e2[1]) / 2
# the alignment's error: the skull's back at the eye line, sheet against game
eg = ext(wp, int(t + 0.9 * s), l - 10, r + 60); print(f'{hero}: at the eye line the skull\'s back: sheet {(zc - e[1]) / s:.2f}, game {(zc - eg[1]) / s:.2f}; the face\'s front: sheet {(zc - e[0]) / s:.2f}, game {(zc - eg[0]) / s:.2f} (head units, the heads\' middles aligned)')
print('   y      sheet front  back  halfw   |  game front  back  halfw')
for k in range(0, 7):
  y = -0.9 - k * 0.1; row = int(t + (1 - y) * s); row2 = int(t2 + (1 - y) * s2)
  a = rim(row, l - 100, r + 160); ga = ext(wp, row, l - 160, r + 220); c2 = rim(row2, l2 - 120, r2 + 120); gc = ext(wf, row2, l2 - 160, r2 + 160)
  f = lambda v: '  -  ' if v is None else f'{v:5.2f}'
  sf, sb = ((zc - a[0]) / s, (zc - a[1]) / s) if a else (None, None); gf, gb = ((zc - ga[0]) / s, (zc - ga[1]) / s) if ga else (None, None)
  sw = (c2[1] - c2[0]) / 2 / s2 if c2 else None; gw = (gc[1] - gc[0]) / 2 / s2 if gc else None
  print(f'  {y:5.2f}     {f(sf)}  {f(sb)}  {f(sw)}   |   {f(gf)}  {f(gb)}  {f(gw)}'); rows.append((y, sf, sb, sw, gf, gb, gw))
# the picture: the sheet's panels with the game's silhouette edges in red
tiles = []
for (m, (cx, cy, cw, ch)) in ((wp, PC), (wf, FC)):
  ed = cv2.dilate(cv2.Canny(m, 50, 150), np.ones((3, 3), np.uint8)); crop = sh[cy:cy + ch, cx:cx + cw].copy(); crop[ed[cy:cy + ch, cx:cx + cw] > 0] = (0, 0, 255); tiles.append(crop)
hm = max(x.shape[0] for x in tiles); tiles = [cv2.copyMakeBorder(x, 0, hm - x.shape[0], 0, 0, cv2.BORDER_CONSTANT, value=(40, 40, 40)) for x in tiles]
cv2.imwrite(out, np.hstack(tiles))
