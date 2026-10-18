# (Since the field heads (dress.js headField, 2026-10-18) this is the check, not the shape: the outlines to tune the primitives against.)
# The head as the visual hull of the user's sheets (2026-10-18, HQ: "carve the head as the visual hull of the sheets' own silhouettes ...
# each extruded along its view and intersected"). Each view's silhouette of the head alone, set in head units (y 1 the crown, -1 the chin,
# scaled by that view's own crown-to-chin; x the viewer's right in the front view, which is the hero's left; z toward the face); a voxel
# stays if it falls inside every silhouette. Then the hull sampled as a radius in every direction from a point inside it, on a grid of
# directions, smoothed, and written as data for dress.js (HEAD_SHEET[hero].hull).
#   The views: the face sheets (dev/refs/heads/2026-10-18_user_*_face_sheet.jpg; the head drawn alone, no cowl), whose dark head on a dark
#   ground is found inside its bright rim; and the detail sheet's top view (dev/refs/bodies/*_head_and_upper_body_detail.webp), dark on
#   light. The detail sheet's front, side and back views are not used: they draw a cowl falling from the skull to the shoulders, which
#   the face sheets do not have.
#   ~/.venvs/motion/bin/python -I dev/tools/head-hull.py vee masks out.png     (each view's silhouette, to check)
#   ~/.venvs/motion/bin/python -I dev/tools/head-hull.py vee views out.png     (the hull from the front, the side and above)
#   ~/.venvs/motion/bin/python -I dev/tools/head-hull.py vee data             (the radii, for HEAD_SHEET)
import cv2, sys, base64, numpy as np
FACE = {'vee': 'dev/refs/heads/2026-10-18_user_vee_face_sheet.jpg', 'clyde': 'dev/refs/heads/2026-10-18_user_clyde_face_sheet.jpg'}
DETAIL = {'vee': 'dev/refs/bodies/2026-10-18_user_vee_head_and_upper_body_detail.webp', 'clyde': 'dev/refs/bodies/2026-10-18_user_clyde_head_and_upper_body_detail.webp'}
# [view, sheet, how to find the head ('rim' bright outline on dark, 'dark' dark on light), crop (x, y, w, h), the head's box (top, bottom,
# left, right: the skull without horns, crown to chin), in the sheet's pixels; read off on a grid]
V = {'vee': [('front', 'face', 'rim', (180, 1150, 400, 520), (1232, 1610, 240, 510)), ('left', 'face', 'rim', (880, 1080, 480, 560), (1222, 1610, 967, 1322)),
             ('q_front', 'face', 'rim', (880, 250, 480, 520), (295, 730, 952, 1300), 17), ('top', 'detail', 'dark', (1090, 60, 200, 240), (112, 285, 1127, 1240))],
     'clyde': [('front', 'face', 'rim', (60, 640, 340, 460), (782, 1062, 140, 317)), ('left', 'face', 'rim', (760, 640, 340, 460), (782, 1062, 810, 1025)),
               ('q_front_r', 'face', 'rim', (420, 640, 340, 460), (782, 1072, 505, 700)), ('back', 'face', 'rim', (1100, 640, 340, 460), (787, 1067, 1180, 1365)),
               ('top', 'detail', 'dark', (1112, 52, 175, 245), (100, 252, 1150, 1262))]}
# the face's outline from the front below the cheeks, where the neck behind it fills the silhouette: [yn, half-width] in head units, read
# off the faint jaw line the face sheets draw over the neck (Vee's a long V to a fine point, Clyde's straight in to a flat chin)
JAW = {'vee': [[-0.6, 0.5], [-0.84, 0.36], [-0.947, 0.24], [-1.0, 0.13]], 'clyde': [[-0.5, 0.54], [-0.557, 0.52], [-0.7, 0.44], [-0.843, 0.35], [-0.95, 0.27], [-1.0, 0.22]]}
# the jaw's underside, which no silhouette carries (from the side the neck fills it, the throat leaving just behind the chin): from the chin
# it climbs back at [degrees] for [head units], then holds level inside the neck, so the head ends at the jaw and the game's own neck does
# the rest (the detail sheets' profiles: hers steeper, his a longer muzzle)
UNDER = {'vee': (40, 0.5), 'clyde': (30, 0.6)}
# each view's camera direction and its image's right
CAM = {'front': ((0, 0, 1), (1, 0, 0)), 'back': ((0, 0, -1), (-1, 0, 0)), 'left': ((1, 0, 0), (0, 0, -1)), 'right': ((-1, 0, 0), (0, 0, 1)),
       'q_front': ((0.7071, 0, 0.7071), (0.7071, 0, -0.7071)), 'q_front_r': ((-0.7071, 0, 0.7071), (0.7071, 0, 0.7071))}
def silhouette(hero, v):
  view, sheet, how, (x, y, w, h), (t, b, l, r) = v[:5]; cl = v[5] if len(v) > 5 else 11; op = 17 if view in ('left', 'right') else 9 # (cl: how wide a gap in the rim is closed; op: the opening, wider in profile, where the centre horn stands off the forehead)
  im = cv2.imread(FACE[hero] if sheet == 'face' else DETAIL[hero])[y:y + h, x:x + w]; g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
  if how == 'rim': # the ground is what lies outside the bright rim and reaches the top or a side (the neck leaves at the bottom)
    wall = cv2.morphologyEx((g > 90).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((cl, cl), np.uint8)); n, lab = cv2.connectedComponents(1 - wall, connectivity=4)
    seeds = set(np.unique(np.concatenate([lab[0], lab[:, 0], lab[:, -1]]))) - {0}
  else: # dark on light: the ground is what is light and reaches any edge
    n, lab = cv2.connectedComponents((g > 200).astype(np.uint8), connectivity=4); seeds = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
  m = (~np.isin(lab, list(seeds))).astype(np.uint8) * 255; t, b, l, r = t - y, b - y, l - x, r - x
  if view in ('left', 'right'): # the profile below the jaw: where the jaw and the neck are two runs, the jaw's alone (the face's side), so the head ends at the jaw's underside
    for i in range(int(t + (b - t) * 0.55), min(m.shape[0], b + 1)):
      row = m[i] > 0; d = np.diff(np.concatenate([[0], row.astype(np.int8), [0]])); st, en = np.where(d == 1)[0], np.where(d == -1)[0]
      if len(st) > 1: k = 0 if view == 'left' else len(st) - 1; m[i] = 0; m[i, st[k]:en[k]] = 255
  box = np.zeros_like(m); box[max(0, t):b + 1, max(0, l - 2):r + 3] = 255; m = cv2.bitwise_and(m, box) # (the horns above the crown and beside the skull, the neck below the chin)
  if view in ('left', 'right'): # above the brow the forehead only leans back: the centre horn standing off it in front goes
    ib = int(t + (b - t) * 0.5); prev = None; cx = int(np.mean(np.where(m > 0)[1]))
    for i in range(ib, max(0, t) - 1, -1):
      row = m[i] > 0; d = np.diff(np.concatenate([[0], row.astype(np.int8), [0]])); st, en = np.where(d == 1)[0], np.where(d == -1)[0]
      hit = [k for k in range(len(st)) if st[k] <= cx < en[k]]
      if not hit: continue
      m[i] = 0; m[i, st[hit[0]]:en[hit[0]]] = 255; e = st[hit[0]] if view == 'left' else en[hit[0]] - 1 # (the run over the skull's middle alone)
      if prev is not None: e = max(e, prev) if view == 'left' else min(e, prev)
      if view == 'left': m[i, :e] = 0
      else: m[i, e + 1:] = 0
      prev = e
  k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (op, op)); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, k) # (the slivers of horn at the temples)
  n, lab, st, _ = cv2.connectedComponentsWithStats(m); m = lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
  return m, (t, b, l, r), im
def hull(hero, N=150):
  ax = np.linspace(-1.4, 1.4, N); X, Y, Z = np.meshgrid(ax, ax, ax, indexing='ij'); keep = np.ones(X.shape, bool); S = {v[0]: silhouette(hero, v) for v in V[hero]}
  def inside(m, px, py):
    pi, pj = np.round(py).astype(int), np.round(px).astype(int); ok = (pi >= 0) & (pi < m.shape[0]) & (pj >= 0) & (pj < m.shape[1]); o = np.zeros(X.shape, bool); o[ok] = m[pi[ok], pj[ok]]; return o
  def side(view, centre=None): # a view about the vertical: u along its image's right
    m, (t, b, l, r), _ = S[view]; s = (b - t) / 2; rt = CAM[view][1]; u = X * rt[0] + Z * rt[2]
    if centre is None: cols = np.where(m.any(0))[0]; centre = (cols.min() + cols.max()) / 2
    return inside(m, centre + u * s, t + (1 - Y) * s)
  def extent(view): rt = CAM[view][1]; u = (X * rt[0] + Z * rt[2])[keep]; return u.min(), u.max()
  m, (t, b, l, r), _ = S['front']; fw = (r - l) / (b - t); keep &= side('front', (l + r) / 2)
  J = np.array(JAW[hero]); keep &= ~((Y < J[0, 0]) & (np.abs(X) > np.interp(-Y, -J[:, 0], J[:, 1]))) # (the jaw's outline from the front)
  if 'back' in S: m2, (t2, b2, l2, r2), _ = S['back']; keep &= side('back', (l2 + r2) / 2)
  keep &= side('left') # (the side's centre: the middle of its own extent, the face to the back of the skull)
  if 'top' in S: # from above, the face down: scaled by the front's width, centred on the depth the side allows
    m, (t, b, l, r), _ = S['top']; s = (r - l) / 2 / fw; rows = np.where(m.any(1))[0]; lo, hi = Z[keep].min(), Z[keep].max(); cv = (rows.min() + rows.max()) / 2 - (lo + hi) / 2 * s
    keep &= inside(m, (l + r) / 2 + X * s, cv + Z * s)
  for view in (('q_front', 'q_front_r') if Q else ()): # the oblique: centred on what the others already allow in that direction
    if view not in S: continue
    m, (t, b, l, r), _ = S[view]; s = (b - t) / 2; cols = np.where(m.any(0))[0]; lo, hi = extent(view); keep &= side(view, (cols.min() + cols.max()) / 2 - (lo + hi) / 2 * s)
  keep &= keep[::-1, :, :] # (left and right the same: the head is symmetric, the sheets nearly so)
  a, lu = UNDER[hero]; zc = Z[keep & (Y < -0.9)].max(); keep &= Y >= -1.0 + np.clip(zc - Z, 0, lu) * np.tan(np.radians(a))
  return keep, ax
# the radii: from a point inside, along the directions of the head's own grid (nt rows down from the crown by np columns round from the
# front, toward the hero's left first: the sphere dress.js carries onto it), the distance to the hull's surface, found on the hull blurred
# by a voxel and a half (a smooth field, read between voxels, its 0.5 the surface: no stair steps), then a light smoothing over the sphere;
# a byte each over 0 to 1.6 head units
NT, NP, C0 = 37, 48, (0.0, -0.1, 0.12)
# (Q: carve with the 3/4 views too. Off: one-sided, then mirrored, each cut the face's corner from its own side and left a ridge down the
# middle of the face; front, profile, back and top alone, blurred, give the round sections the top views draw)
Q = True
def blur(f, sig=2.4):
  k = np.exp(-0.5 * (np.arange(-4, 5) / sig) ** 2); k /= k.sum()
  for a in range(3): f = np.apply_along_axis(lambda v: np.convolve(v, k, mode='same'), a, f)
  return f
def radii(keep, ax, passes=6):
  f = blur(keep.astype(np.float32)); step = ax[1] - ax[0]; N = len(ax); R = np.zeros((NT, NP))
  def at(p):
    g = (p - ax[0]) / step; i = np.floor(g).astype(int); t = g - i
    if (i < 0).any() or (i >= N - 1).any(): return 0.0
    c = f[i[0]:i[0] + 2, i[1]:i[1] + 2, i[2]:i[2] + 2]; c = c[0] * (1 - t[0]) + c[1] * t[0]; c = c[0] * (1 - t[1]) + c[1] * t[1]; return c[0] * (1 - t[2]) + c[1] * t[2]
  for i in range(NT):
    th = np.pi * i / (NT - 1)
    for j in range(NP):
      ph = 2 * np.pi * j / NP; d = np.array([np.sin(th) * np.sin(ph), np.cos(th), np.sin(th) * np.cos(ph)]); prev, k0 = at(np.array(C0)), 0.0
      for k in np.arange(step / 2, 1.6, step / 2):
        v = at(np.array(C0) + d * k)
        if v < 0.5: R[i, j] = k0 + (k - k0) * (prev - 0.5) / max(1e-6, prev - v); break
        prev, k0 = v, k
  for _ in range(passes): R = 0.6 * R + 0.1 * (np.roll(R, 1, 1) + np.roll(R, -1, 1) + np.vstack([R[:1], R[:-1]]) + np.vstack([R[1:], R[-1:]]))
  R[0], R[-1] = R[0].mean(), R[-1].mean() # (the poles one point)
  return R
if __name__ == '__main__':
  hero, cmd = sys.argv[1], sys.argv[2]
  if cmd == 'masks':
    tiles = []
    for v in V[hero]:
      m, box, im = silhouette(hero, v); tiles.append(np.hstack([cv2.resize(im, (220, 300)), cv2.cvtColor(cv2.resize(m.astype(np.uint8) * 255, (220, 300)), cv2.COLOR_GRAY2BGR)]))
    cv2.imwrite(sys.argv[3], np.hstack(tiles))
  elif cmd == 'views':
    keep, ax = hull(hero); f = keep.any(2).T[::-1]; sd = keep.any(0)[::-1, ::-1]; tp = keep.any(1).T; N = len(ax)
    img = (np.hstack([f, np.ones((N, 3)), sd, np.ones((N, 3)), tp]) * 255).astype(np.uint8); cv2.imwrite(sys.argv[3], cv2.resize(img, None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST))
  elif cmd == 'data':
    keep, ax = hull(hero); R = radii(keep, ax); q = np.clip(np.round(R / 1.6 * 255), 0, 255).astype(np.uint8)
    print({'c': C0, 'nt': NT, 'np': NP, 'r': base64.b64encode(q.tobytes()).decode()})
