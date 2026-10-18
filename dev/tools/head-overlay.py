# A hero's head laid over the user's face sheet (2026-10-18, HQ: "before reporting put the game's head beside the sheet in the same three views
# at the same scale ... so the match is checkable by eye"): each view of the sheet with the game's bald silhouette drawn over it as a red outline,
# scaled to the same crown-to-chin height and centred on the same width, and the game's silhouette beside it.
#   node dev/tools/run.mjs dev/scenarios/head-lab.js --arg hero=vee --arg sil=1 > /tmp/x.json   (then)
#   ~/.venvs/motion/bin/python -I dev/tools/head-overlay.py vee <head-lab json> <out.png> [_bare]   (--arg bare=1: the suit without clothes)
import cv2, json, sys, numpy as np
hero, js, out = sys.argv[1], sys.argv[2], sys.argv[3]
# the sheets, measured on a grid (dev/refs/heads/): per view, the head's crown and chin rows and its left and right edges in the sheet's pixels,
# and whether the game's view must be mirrored to face the same way
SHEETS = {
  'vee': ('dev/refs/heads/2026-10-18_user_vee_face_sheet.jpg', {'front': (1232, 1610, 240, 510, False), '3/4': (295, 730, 952, 1300, True), 'profile': (1222, 1610, 967, 1322, True)}),
  'clyde': ('dev/refs/heads/2026-10-18_user_clyde_face_sheet.jpg', {'front': (782, 1062, 140, 317, False), '3/4': (782, 1072, 505, 700, False), 'profile': (782, 1062, 810, 1025, True)}),
}
src, views = SHEETS[hero]; sheet = cv2.imread(src); res = json.load(open(js)); res = res.get('result', res)
tag = sys.argv[4] if len(sys.argv) > 4 else ''; game = cv2.imread(f'dev/shots/headsil_{hero}_S{tag}.png')
tiles = []
for i, v in enumerate(res['views']):
  if v['view'] not in views: continue
  cr, ch, l, r, mir = views[v['view']]; cell = game[:, i * 300:(i + 1) * 300].copy(); gc, gch, gl, gr = v['crown'], v['chin'], v['left'], v['right']
  if mir: cell = cv2.flip(cell, 1); gl, gr = 300 - gr, 300 - gl
  k = (ch - cr) / (gch - gc); big = cv2.resize(cell, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
  ox, oy = int(round((l + r) / 2 - (gl + gr) / 2 * k)), int(round(cr - gc * k))
  # the crop: the head and a little round it
  H = int((ch - cr) * 1.5); x0, y0 = int((l + r) / 2 - H / 2), int(cr - (ch - cr) * 0.2); crop = sheet[max(0, y0):y0 + H, max(0, x0):x0 + H].copy()
  canvas = np.full((H, H, 3), 255, np.uint8); bx, by = ox - x0, oy - y0
  sy0, sx0 = max(0, -by), max(0, -bx); ey, ex = min(big.shape[0], H - by), min(big.shape[1], H - bx)
  if ey > sy0 and ex > sx0: canvas[by + sy0:by + ey, bx + sx0:bx + ex] = big[sy0:ey, sx0:ex]
  mask = (cv2.cvtColor(canvas, cv2.COLOR_BGR2GRAY) < 100).astype(np.uint8)
  cs, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); over = cv2.resize(crop, (H, H)) if crop.shape[:2] != (H, H) else crop
  cv2.drawContours(over, cs, -1, (40, 40, 255), max(2, H // 200))
  for t, lab in ((over, f'the sheet, {v["view"]}: red = the game'), (canvas, f'the game, {v["view"]}')):
    t2 = cv2.resize(t, (420, 420)); cv2.putText(t2, lab, (8, 22), 0, 0.55, (40, 200, 255), 1, cv2.LINE_AA); tiles.append(t2)
top = np.hstack(tiles[0::2]); bot = np.hstack(tiles[1::2]); cv2.imwrite(out, np.vstack([top, bot]))
