# Vee's head and neck envelope, meshed in head units: crown z +1, chin z -1, x across, the face toward -Y (Blender's front).
#   ../a1-move/.venv/Scripts/python.exe -I tools/head_env.py  -> model/head_env.ply, model/head_env_rows.json
#
# v2 (2026-11-10, after the user: "It looks awesome from all angles except the side"; the silhouette over the face sheet's profile
# showed why: the approved table is shallower front to back than the sheet, ~0.75 of the head's height against ~0.86, and has no neck):
#  - the WIDTHS (front view): the approved table HEAD_SHEET.vee (old build js/dress.js), unchanged.
#  - the FRONT and BACK reach: off the face sheet's PROFILE (2026-10-18_user_vee_face_sheet.jpg, panel x 746..1493; crown row 1222,
#    chin row 1606: 192 px a head unit), its silhouette's edges row by row (tools/silhouette.py's mask) where it is readable, rows
#    1340..1600; above 1340 the horns cover the forehead: the sheet's correction eases to nothing at the crown (the approved shape).
#    The back of the skull at the eye row (col 1320) is the approved -0.875, so the two are in one frame.
#  - the NECK: its own slices below the skull, smooth-joined: front and back off the same profile (rows 1614..1710, where the mask
#    breaks the neck's dark into pieces they were read by eye off the mask's runs: noted below), its width off the sheet's FRONT
#    panel (rows 1614..1662, 138 px: 0.36 head units a side).
import os, json, numpy as np, cv2
from scipy.ndimage import gaussian_filter1d
from skimage.measure import marching_cubes
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEC = np.array([[-1, 0.02, 0.35, 0.33], [-0.96, 0.15, 0.43, 0.25], [-0.83, 0.28, 0.48, 0.02], [-0.62, 0.39, 0.52, -0.28],
                [-0.38, 0.51, 0.57, -0.57], [-0.14, 0.61, 0.61, -0.76], [0.12, 0.67, 0.62, -0.87], [0.38, 0.68, 0.57, -0.89],
                [0.63, 0.60, 0.47, -0.79], [0.82, 0.46, 0.32, -0.63], [0.95, 0.25, 0.12, -0.39], [1, 0.02, -0.12, -0.14]])
def sec(y, k):
    i = 0
    while i < len(SEC) - 2 and y > SEC[i + 1][0]: i += 1
    a, b = SEC[i], SEC[i + 1]; prev = SEC[max(0, i - 1)]; nxt = SEC[min(len(SEC) - 1, i + 2)]; h = b[0] - a[0]; t = min(max((y - a[0]) / h, 0), 1); d = (b[k] - a[k]) / h
    sl = lambda u, v: 0 if u * v <= 0 else 2 * u * v / (u + v)
    m0 = sl((a[k] - prev[k]) / (a[0] - prev[0]), d) if i else d; m1 = sl(d, (nxt[k] - b[k]) / (nxt[0] - b[0])) if i + 2 < len(SEC) else d
    return (2 * t ** 3 - 3 * t * t + 1) * a[k] + (t ** 3 - 2 * t * t + t) * h * m0 + (-2 * t ** 3 + 3 * t * t) * b[k] + (t ** 3 - t * t) * h * m1
HY = np.linspace(-1, 1, 801); HW = np.array([sec(y, 1) for y in HY]); HF = np.array([sec(y, 2) for y in HY]); HB = np.array([sec(y, 3) for y in HY])
sstep = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
bridge = lambda x, y: 0.045 * np.exp(-((x / 0.14) ** 2) - (((y + 0.17) / 0.25) ** 2))
sock = lambda x, y: 0.025 * np.exp(-(((np.abs(x) - 0.31) / 0.18) ** 2) - (((y - 0.03) / 0.15) ** 2))

# ---- the face sheet's profile, row by row ----
CR, CH = 1222, 1606; U = (CH - CR) / 2
row_hy = lambda r: 1 - (r - CR) / U
col_hz = lambda c: -0.875 + (1320 - c) / U                       # the back of the skull at the eye row = the approved back there
m = cv2.imread(os.path.join(HERE, 'measure', 'face_mask.png'), 0) > 0
def run_at(r, c):
    row = m[r]
    if not row[c]: return None
    a = c
    while a > 0 and row[a - 1]: a -= 1
    b = c
    while b < len(row) - 1 and row[b + 1]: b += 1
    return a, b
prof = []
for r in range(1370, 1601, 2):   # (from 1370: above it the horn roots stand on the forehead)
    q = run_at(r, 1150)
    if q: prof.append([row_hy(r), col_hz(q[0]), col_hz(q[1])])
prof = np.array(prof)                                            # [hy, front hz, back hz], hy descending
prof[:, 1] = gaussian_filter1d(prof[:, 1], 2.5, mode='nearest'); prof[:, 2] = gaussian_filter1d(prof[:, 2], 2.5, mode='nearest')
# the correction to the approved front and back (the approved front includes the bridge on the middle line, which the profile shows)
appF = np.interp(prof[:, 0], HY, HF) + bridge(0, prof[:, 0]); appB = np.interp(prof[:, 0], HY, HB)
dF_rows = prof[:, 1] - appF; dB_rows = prof[:, 2] - appB
o = np.argsort(prof[:, 0])
dF = np.interp(HY, prof[o, 0], dF_rows[o]); dB = np.interp(HY, prof[o, 0], dB_rows[o])
top = prof[:, 0].max()
fade = 1 - sstep(top - 0.05, 1.0, HY)                            # above the readable rows the correction eases out over the whole dome (a fast fade made a brow corner)
dF *= fade; dB *= fade
# the back below the skull belongs to the neck: the head's own back keeps the approved under-curve below hy -0.45
dB *= sstep(-0.55, -0.3, HY)
# the profile's fine features (the nose's point, the lip recess, the chin) belong to the middle line; across the face only the smooth part
# (applied across the whole width they made bands: a brow ridge and a mouth groove from ear to ear, 2026-11-10)
dF_s = gaussian_filter1d(dF, 0.2 / (HY[1] - HY[0]), mode='nearest'); dF_r = dF - dF_s
HF2 = HF + dF_s; HB2 = HB + dB
# ---- the neck: front and back (profile) and half-width (front panel), by row; hy from -0.5 (inside the jaw) to -1.95 ----
# profile rows 1614, 1638, 1662, 1686, 1710 (read by eye off the mask's runs: front 1106, 1118, 1126, 1130, 1130; back 1266, 1272,
# then the mask breaks: continued at the same lean, 1278, 1284, 1290); the front panel's neck 138 px wide at rows 1614..1662
NR = np.array([1500, 1614, 1638, 1662, 1686, 1710, 1760])
NF = np.array([1106, 1106, 1118, 1126, 1130, 1130, 1128]); NB = np.array([1262, 1266, 1272, 1278, 1284, 1290, 1300])
NW = np.array([69, 69, 69, 69, 71, 76, 84]) / U
neck_hy = row_hy(NR); neck_f = col_hz(NF); neck_b = col_hz(NB)
def neck_rows(y):
    o = np.argsort(neck_hy); return np.interp(y, neck_hy[o], neck_f[o]), np.interp(y, neck_hy[o], neck_b[o]), np.interp(y, neck_hy[o], NW[o])

V = 0.008
gx = np.arange(-1.0, 1.0, V); gy = np.arange(-2.05, 1.12, V); gz = np.arange(-1.2, 1.25, V)
X, Yh, Z = np.meshgrid(gx, gy, gz, indexing='ij')
yy = np.clip(Yh, -1, 1); w = np.interp(yy, HY, HW); fr = np.interp(yy, HY, HF2) + np.interp(yy, HY, dF_r) * np.exp(-(X / 0.16) ** 2) + bridge(X, Yh) - sock(X, Yh); bk = np.interp(yy, HY, HB2)
mid = (fr + bk) / 2; deep = (fr - bk) / 2; p = 2 + 0.35 * (1 - sstep(0.2, 0.8, yy))
dh = np.maximum(np.abs(Yh) - 1, (((np.abs(X) / w) ** p + (np.abs(Z - mid) / deep) ** p) ** (1 / p) - 1) * np.minimum(w, deep))
nf, nb, nw = neck_rows(np.clip(Yh, -1.95, -0.5)); nmid = (nf + nb) / 2; ndeep = (nf - nb) / 2
dn = (np.sqrt((X / nw) ** 2 + ((Z - nmid) / ndeep) ** 2) - 1) * np.minimum(nw, ndeep)
dn = np.maximum(dn, np.maximum(Yh - (-0.5), -1.95 - Yh))         # the neck between hy -0.5 and -1.95
k = 0.12; h = np.clip(0.5 + 0.5 * (dn - dh) / k, 0, 1); d = dn * (1 - h) + dh * h - k * h * (1 - h)
v, f, _, _ = marching_cubes(d.astype(np.float32), 0.0, spacing=(V, V, V)); v += np.array([gx[0], gy[0], gz[0]])
P = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)                      # Blender: x, y = -face, z = up
with open(os.path.join(HERE, 'model', 'head_env.ply'), 'wb') as fh:
    fh.write(f'ply\nformat binary_little_endian 1.0\nelement vertex {len(P)}\nproperty float x\nproperty float y\nproperty float z\nelement face {len(f)}\nproperty list uchar int vertex_indices\nend_header\n'.encode())
    fh.write(P.astype('<f4').tobytes()); fa = np.empty(len(f), dtype=[('n', 'u1'), ('i', '<i4', 3)]); fa['n'] = 3; fa['i'] = f; fh.write(fa.tobytes())
json.dump({'profile_rows[hy,front,back]': prof.tolist(), 'front_correction_at_eye_row': float(np.interp(0.03, HY, dF)),
           'depth_at_eye_row_approved': float(np.interp(0.03, HY, HF) - np.interp(0.03, HY, HB)), 'depth_at_eye_row_new': float(np.interp(0.03, HY, HF2 + dF_r) - np.interp(0.03, HY, HB2))},
          open(os.path.join(HERE, 'model', 'head_env_rows.json'), 'w'), indent=1)
print('head_env', len(P), 'vertices; front correction at the eye row %.3f; depth approved %.3f -> new %.3f (head units)' % (np.interp(0.03, HY, dF), np.interp(0.03, HY, HF) - np.interp(0.03, HY, HB), np.interp(0.03, HY, HF2) - np.interp(0.03, HY, HB2)))
