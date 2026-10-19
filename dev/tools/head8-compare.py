# The game's head beside the user's detail sheet in its eight views (2026-10-18): a row of the sheet's panels with the game's head outlined over
# each in red (scaled to the head's height in that panel, centred on its width), a row of the game's head in clay, a row of its silhouette.
# The heads' boxes in each panel (top, bottom, left, right, in the sheet's pixels: the skull without its horns, read off on a grid) and the
# panels' crops; dev/scenarios/head8.js makes the game's rows and its head boxes in the same order.
#   node dev/tools/run.mjs dev/scenarios/head8.js --arg hero=vee > h8.json; ~/.venvs/motion/bin/python -I dev/tools/head8-compare.py vee h8.json out.png
import cv2, sys, json, numpy as np
hero, js, out = sys.argv[1], sys.argv[2], sys.argv[3]
SHEET = {'vee': 'dev/refs/bodies/2026-10-18_user_vee_head_and_upper_body_detail.webp', 'clyde': 'dev/refs/bodies/2026-10-18_user_clyde_head_and_upper_body_detail.webp'}
# front, left side, back, right side, 3/4 front, 3/4 back, top (the face down), bottom (the chin up)
HEAD = {'vee': [(120, 252, 57, 155), (130, 227, 215, 310), (122, 252, 410, 485), (130, 227, 585, 680), (115, 247, 740, 850), (115, 247, 920, 1020), (112, 285, 1127, 1240), (67, 230, 1337, 1437)],
        'clyde': [(120, 242, 52, 140), (122, 240, 225, 322), (117, 242, 417, 502), (122, 240, 597, 687), (120, 235, 782, 880), (122, 235, 970, 1062), (100, 252, 1150, 1262), (102, 232, 1350, 1427)]}
sh = cv2.imread(SHEET[hero]); res = json.load(open(js)); res = res.get('result', res); g = cv2.imread(f'dev/shots/head8_{hero}.png'); C = 300  # (one head since 2026-10-19)
top, clay, sil = [], [], []
for i, (t, b, l, r) in enumerate(HEAD[hero]):
  v = res['views'][i]; cell = g[300:600, i * 300:(i + 1) * 300]; k = (b - t) / (v['bottom'] - v['top'])
  big = cv2.resize(cell, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC); mask = (cv2.cvtColor(big, cv2.COLOR_BGR2GRAY) < 100).astype(np.uint8)
  H = int((b - t) * 1.6); cx, cy = (l + r) / 2, (t + b) / 2; x0, y0 = int(cx - H / 2), int(cy - H / 2)
  pad = 400; shp = cv2.copyMakeBorder(sh, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(255, 255, 255)); crop = shp[y0 + pad:y0 + pad + H, x0 + pad:x0 + pad + H].copy()
  ox, oy = int(round(cx - (v['left'] + v['right']) / 2 * k)) - x0, int(round(t - v['top'] * k)) - y0
  m = np.zeros((H, H), np.uint8); sy0, sx0 = max(0, -oy), max(0, -ox); ey, ex = min(mask.shape[0], H - oy), min(mask.shape[1], H - ox)
  if ey > sy0 and ex > sx0: m[oy + sy0:oy + ey, ox + sx0:ox + ex] = mask[sy0:ey, sx0:ex]
  cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); cv2.drawContours(crop, cs, -1, (40, 40, 255), max(1, H // 150))
  top.append(cv2.resize(crop, (C, C))); clay.append(g[0:300, i * 300:(i + 1) * 300]); sil.append(cell)
cv2.imwrite(out, np.vstack([np.hstack(top), np.hstack(clay), np.hstack(sil)]))
