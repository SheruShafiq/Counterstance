# Vee's clay body and head from the user's sheets, as ONE signed-distance field, meshed (proof A0).
#   ../a1-move/.venv/Scripts/python.exe -I tools/build_body.py
# -> model/vee_a0_raw.ply (marching cubes, metres, Z up, her front -Y, her left +X), model/vee_a0_joints.json, model/vee_a0_rows.json
#
# Where each number comes from (the guide, models-from-sheets.md: "say which one a number came from"):
#  - the body sheet, dev/refs/bodies/2026-10-18_user_vee_body_front-side-back.jpg (1116 x 2000): its silhouettes (tools/silhouette.py).
#    FRONT gives every row's widths (trunk, each leg, each arm, the hands); SIDE gives the trunk's and legs' front and back reach.
#    Crown y 124, chin y 260, soles y 1055 (front), read by eye at full size on the sheet (the horns hide the crown; excluded, FB-982).
#  - her height: 1.755 m crown to sole, the old game's (vee.glb of proof A1), so she fits the game; the sheet has no metres.
#  - the head: the approved sections HEAD_SHEET.vee (old build js/dress.js; read off the face sheet by hand in the approved rounds and
#    checked by overlay), with its bridge and eye-recess swells, scaled to the BODY sheet's head (crown to chin 136 px).
#  - NOT measurable on the sheets, so assumed (and listed in the README): the arms' depth (an arm lies over the torso in the side view:
#    taken round, the forearm a little flat), the arms' fore-aft place (from the hand's place in the side view), the hand's build
#    (palm, four fingers in three parts, a thumb) inside the hand's measured length and width, the bust and glute volumes' spacing.
import os, json, numpy as np, cv2
from scipy.ndimage import gaussian_filter1d
from skimage.measure import marching_cubes

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, 'model'); os.makedirs(OUT, exist_ok=True)
M = cv2.imread(os.path.join(HERE, 'measure', 'body_mask.png'), 0) > 0
CROWN, CHIN, SOLE = 124, 260, 1055
HEIGHT = 1.755; S = HEIGHT / (SOLE - CROWN)            # metres per sheet pixel (front view)
FX = (0, 667); SX = (667, 1333)                        # the panels' columns
z_of = lambda y: (SOLE - y) * S                         # sheet row -> height above the soles

def runs(row):
    d = np.diff(np.concatenate([[0], row.astype(np.int8), [0]])); return list(zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0] - 1))

# ---------- landmarks off the FRONT view ----------
F = M[:, FX[0]:FX[1]]; SD = M[:, SX[0]:SX[1]]
def frontruns(y): return [(a + FX[0], b + FX[0]) for a, b in runs(F[y])]
# the crotch: the first row (going down from the waist) where the trunk's run splits in two near the middle
CROTCH = next(y for y in range(520, 700) if len([r for r in frontruns(y) if r[1] - r[0] > 40]) >= 2)
mid_l, mid_r = [r for r in frontruns(CROTCH + 3) if r[1] - r[0] > 40][:2]
X0 = (mid_l[1] + mid_r[0]) / 2                          # the body's middle line (front view)
# the armpit: the first row below the shoulders with three wide runs (arm, trunk, arm)
ARMPIT = next(y for y in range(330, 520) if len([r for r in frontruns(y) if r[1] - r[0] > 15]) >= 3)
ys_side = np.nonzero(SD.any(1))[0]
_nw = [(y, [r for r in frontruns(y) if r[0] <= X0 <= r[1]]) for y in range(CHIN, ARMPIT)]
NECK_BASE = next(y for y, rr in _nw if rr and rr[0][1] - rr[0][0] > 1.6 * min(q[0][1] - q[0][0] for _, q in _nw if q))
z_nb = (SOLE - NECK_BASE) * S
def siderun(y):  # the side view's main run in a row (the widest)
    rr = [(a + SX[0], b + SX[0]) for a, b in runs(SD[y])]; return max(rr, key=lambda r: r[1] - r[0]) if rr else None
c = siderun(CROTCH); Y0 = (c[0] + c[1]) / 2               # the frontal plane: the side view's middle at the crotch
print('landmarks: crotch', CROTCH, 'armpit', ARMPIT, 'midline x', X0, 'side mid', Y0)

# ---------- rows (sheet units -> metres): trunk and neck (above the crotch), legs and feet (below) ----------
trunk = []  # [z, half-width, front(-Y), back(+Y)]
for y in range(CHIN - 2, CROTCH + 1):
    rr = frontruns(y); ctr = [r for r in rr if r[0] <= X0 <= r[1]]
    if not ctr: continue
    a, b = ctr[0]; s = siderun(y)
    if s is None: continue
    trunk.append([z_of(y), (b - a + 1) / 2 * S, (s[0] - Y0) * S, (s[1] + 1 - Y0) * S, y])
trunk = np.array(trunk)
legs = []  # [z, centre x (her left leg, +X), half-width, front, back]
for y in range(CROTCH, SOLE + 1):
    rr = [r for r in frontruns(y) if r[1] - r[0] > 6]
    inner = [r for r in rr if abs((r[0] + r[1]) / 2 - X0) < 140]   # the legs and feet (the hands hang farther out above y ~ 645)
    if len(inner) < 2: continue
    l, r = sorted(inner, key=lambda q: q[0])[:2] if len(inner) == 2 else (min(inner, key=lambda q: q[0]), max(inner, key=lambda q: q[1]))
    s = siderun(y)
    if s is None: continue
    cxl = ((r[0] + r[1]) / 2 - X0) * S; cxr = ((l[0] + l[1]) / 2 - X0) * S   # image right = her left = +X
    legs.append([z_of(y), (cxl - cxr) / 2, ((r[1] - r[0] + 1) + (l[1] - l[0] + 1)) / 4 * S, (s[0] - Y0) * S, (s[1] + 1 - Y0) * S, y])
legs = np.array(legs)
# smooth the rows along the height: at 2 px the mask's pixel steps showed as ledges in clay; 6 px (11 mm) keeps every form the sheet draws
for A, cols in ((trunk, [1, 2, 3]), (legs, [1, 2, 3, 4])):
    for k in cols: A[:, k] = gaussian_filter1d(A[:, k], 6.0, mode='nearest')

# ---------- the arms off the FRONT view: centres and widths of the outer runs, from the armpit to the fingertips ----------
arm_rows = []
for y in range(ARMPIT, 700):
    rr = [r for r in frontruns(y) if r[1] - r[0] > 2]
    # the body's own run in this row: the trunk (it holds the middle line) or, below the crotch, the image-left leg
    body = [r for r in rr if r[0] <= X0 <= r[1]] or [r for r in rr if r[1] < X0 and X0 - (r[0] + r[1]) / 2 < 140 and r[1] - r[0] > 30]
    if not body: continue
    edge = min(q[0] for q in body)
    outer = [r for r in rr if r[1] < edge - 2]
    if not outer: continue
    a = min(q[0] for q in outer); b = max(q[1] for q in outer)   # (the image-left arm: her right; mirrored to her left below)
    arm_rows.append([y, a, b])
arm_rows = np.array(arm_rows, float)
TIP = int(arm_rows[-1, 0])                                     # the lowest fingertip row
w_arm = arm_rows[:, 2] - arm_rows[:, 1] + 1
# the wrist: the narrowest arm between 70% and 92% of the way down; the hand below it
cand = (arm_rows[:, 0] > ARMPIT + 0.6 * (TIP - ARMPIT)) & (arm_rows[:, 0] < ARMPIT + 0.86 * (TIP - ARMPIT))
WRIST = int(arm_rows[cand][np.argmin(w_arm[cand]), 0])
# the arm's axis: a line through the run centres from the armpit to the wrist (her right arm, in the image's pixels)
up = arm_rows[arm_rows[:, 0] <= WRIST]; cx_img = (up[:, 1] + up[:, 2]) / 2
k_ax, b_ax = np.polyfit(up[:, 0], cx_img, 1)                   # x = k*y + b
theta = np.arctan(abs(k_ax))                                   # the arm's angle from vertical
print('arm: wrist', WRIST, 'tip', TIP, 'angle from vertical %.1f deg' % np.degrees(theta))

# ---------- landmark heights ----------
zc, zarm, zw, ztip = z_of(CROTCH), z_of(ARMPIT), z_of(WRIST), z_of(TIP)
z_crown, z_chin = z_of(CROWN), z_of(CHIN)
HL = (z_crown - z_chin) / 2                                    # head units -> metres (the approved head: crown +1, chin -1)
# shoulder joint: on the arm's axis, a little below the top of the shoulder's round (the trunk's widest row above the armpit)
tr_up = trunk[(trunk[:, 4] > CHIN + 20) & (trunk[:, 4] < ARMPIT)]
y_sh = int(tr_up[np.argmax(tr_up[:, 1]), 4]) if len(tr_up) else ARMPIT - 50
SH_Y = y_sh + 0.25 * (ARMPIT - y_sh)
def arm_x(y): return -(k_ax * y + b_ax - X0) * S             # her LEFT arm (+X), mirrored from her right
sh = np.array([arm_x(SH_Y), 0.0, z_of(SH_Y)])
# the arm's fore-aft place: the side view's trunk middle at the shoulder, easing forward to the hand's place (the side view's hand
# lies over the front half of the thigh: taken at the thigh's middle, an assumption)
def side_mid(y): s = siderun(int(y)); return ((s[0] + s[1]) / 2 - Y0) * S
sh[1] = side_mid(SH_Y)
wr = np.array([arm_x(WRIST), side_mid(WRIST), zw])
EL_T = 0.5                                                     # the elbow halfway (upper arm and forearm about equal on the sheet)
el = sh + EL_T * (wr - sh); el[2] = z_of(SH_Y + EL_T * (WRIST - SH_Y))
# radii along the arm (perpendicular to the axis: the run's width times cos(angle)); the upper part, inside the shoulder, from the
# armpit's width
def arm_r(y):
    i = np.argmin(abs(arm_rows[:, 0] - y)); return w_arm[i] / 2 * np.cos(theta) * S
ARM_PTS = []
for t in np.linspace(0, 1, 40):
    y = SH_Y + t * (WRIST - SH_Y); p = sh + t * (wr - sh)
    r = arm_r(max(y, ARMPIT + 4))
    ARM_PTS.append([*p, r])
ARM_PTS = np.array(ARM_PTS); ARM_PTS[:, 3] = gaussian_filter1d(ARM_PTS[:, 3], 1.5, mode='nearest')
ARM_DEPTH = lambda t: 0.95 - 0.12 * np.clip((t - 0.5) / 0.5, 0, 1)   # depth/width: round upper arm, forearm a little flat (assumed)

# ---------- the hand (her left; mirrored): along the arm's line from the wrist, palm toward the thigh ----------
hand_len = (TIP - WRIST) / np.cos(theta) * S
ax = (wr - el); ax /= np.linalg.norm(ax)
hw_rows = arm_rows[(arm_rows[:, 0] > WRIST) & (arm_rows[:, 0] < WRIST + 0.45 * (TIP - WRIST))]
palm_w = float(np.max(hw_rows[:, 2] - hw_rows[:, 1] + 1) * S) if len(hw_rows) else 0.07   # the hand's widest in the front view
# the front view sees the hand at a slant (palm toward the thigh, turned a little forward); its true width is not on the sheet:
# a woman's palm about 0.072 m against her 1.755 m (an assumption, near the measured front-view width; the larger of the two)
PALM_W = max(palm_w, 0.072); PALM_T = 0.026; PALM_L = 0.52 * hand_len; FING_L = 0.48 * hand_len
print('hand: length %.3f m, front-view width %.3f m' % (hand_len, palm_w))

def hand_prims(side):
    """capsules [a, b, r] and an ellipsoid for the palm, for one hand; side +1 her left (+X), -1 her right"""
    w = wr.copy(); w[0] *= side; a = ax.copy(); a[0] *= side
    # the palm's frame: down the hand (a), across it (front-back, f), its normal toward the thigh (n)
    n = np.array([-side, 0, 0.0]); n -= a * n.dot(a); n /= np.linalg.norm(n)
    f = np.cross(a, n); f /= np.linalg.norm(f)
    if f[1] > 0: f = -f                                      # f toward her front (-Y)
    caps = []
    palm_c = w + a * (PALM_L * 0.5 + 0.004)
    ell = (palm_c, a, f, n, (PALM_L * 0.55, PALM_W * 0.5, PALM_T * 0.5))
    # four fingers across the palm's end, relaxed: each joint bent 12 degrees toward the palm
    base = w + a * (PALM_L + 0.002)
    for i, (off, lk, r0) in enumerate(((0.36, 0.95, 0.0085), (0.12, 1.0, 0.0088), (-0.12, 0.94, 0.0083), (-0.35, 0.76, 0.0074))):
        p = base + f * off * PALM_W - a * (0.006 if i in (0, 3) else 0); d = a.copy(); L = FING_L * lk
        for seg, (q, rr) in enumerate(((0.45, r0), (0.30, r0 * 0.92), (0.25, r0 * 0.84))):
            ang = np.radians(12) ; d = np.cos(ang) * d + np.sin(ang) * n; d /= np.linalg.norm(d)
            e = p + d * L * q; caps.append((p, e, rr)); p = e
    # the thumb: from the palm's front edge near the wrist, along the hand and toward the front and the thigh
    tb = w + a * (PALM_L * 0.22) + f * (PALM_W * 0.42)
    td = a * 0.75 + f * 0.35 + n * 0.45; td /= np.linalg.norm(td)
    p = tb
    for q, rr in ((0.042, 0.011), (0.03, 0.0092), (0.026, 0.0085)):
        e = p + td * q; caps.append((p, e, rr)); p = e; td = td * 0.9 + n * 0.25; td /= np.linalg.norm(td)
    return ell, caps

# ---------- the head (the approved sections) placed on the body sheet's head ----------
SEC = np.array([[-1, 0.02, 0.35, 0.33], [-0.96, 0.15, 0.43, 0.25], [-0.83, 0.28, 0.48, 0.02], [-0.62, 0.39, 0.52, -0.28],
                [-0.38, 0.51, 0.57, -0.57], [-0.14, 0.61, 0.61, -0.76], [0.12, 0.67, 0.62, -0.87], [0.38, 0.68, 0.57, -0.89],
                [0.63, 0.60, 0.47, -0.79], [0.82, 0.46, 0.32, -0.63], [0.95, 0.25, 0.12, -0.39], [1, 0.02, -0.12, -0.14]])
def head_section(y, k):  # js/dress.js headSection, the same monotone cubic
    S_ = SEC; i = 0
    while i < len(S_) - 2 and y > S_[i + 1][0]: i += 1
    a, b = S_[i], S_[i + 1]; prev = S_[max(0, i - 1)]; nxt = S_[min(len(S_) - 1, i + 2)]; h = b[0] - a[0]; t = min(max((y - a[0]) / h, 0), 1); d = (b[k] - a[k]) / h
    sl = lambda u, v: 0 if u * v <= 0 else 2 * u * v / (u + v)
    m0 = sl((a[k] - prev[k]) / (a[0] - prev[0]), d) if i else d; m1 = sl(d, (nxt[k] - b[k]) / (nxt[0] - b[0])) if i + 2 < len(S_) else d
    return (2 * t ** 3 - 3 * t * t + 1) * a[k] + (t ** 3 - 2 * t * t + t) * h * m0 + (-2 * t ** 3 + 3 * t * t) * b[k] + (t ** 3 - t * t) * h * m1
HY = np.linspace(-1, 1, 401); HW = np.array([head_section(y, 1) for y in HY]); HFr = np.array([head_section(y, 2) for y in HY]); HBk = np.array([head_section(y, 3) for y in HY])
# the head's fore-aft place: its middle at the eye line on the side view's head middle at that row
y_eye = int(CROWN + 0.47 * (CHIN - CROWN)); s_eye = siderun(y_eye)
side_head_mid = ((s_eye[0] + s_eye[1]) / 2 - Y0) * S
i_eye = np.argmin(abs(HY - (1 - 2 * 0.47))); head_mid_units = (HFr[i_eye] + HBk[i_eye]) / 2
HEAD_Y = side_head_mid + head_mid_units * HL                   # head z (toward the face) is -Y; its middle maps onto the side view's
z_hc = (z_crown + z_chin) / 2
sstep = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))

def head_field(X, Y, Z):
    hy = (Z - z_hc) / HL; hx = X / HL; hz = -(Y - HEAD_Y) / HL     # head units: hz toward the face
    yy = np.clip(hy, -1, 1)
    w = np.interp(yy, HY, HW); fr = np.interp(yy, HY, HFr); bk = np.interp(yy, HY, HBk)
    bridge = 0.045 * np.exp(-((hx / 0.14) ** 2) - (((hy + 0.17) / 0.25) ** 2))
    sock = 0.025 * np.exp(-(((np.abs(hx) - 0.31) / 0.18) ** 2) - (((hy - 0.03) / 0.15) ** 2))
    fr = fr + bridge - sock; mid = (fr + bk) / 2; deep = (fr - bk) / 2; p = 2 + 0.35 * (1 - sstep(0.2, 0.8, yy))
    d = ((np.abs(hx) / w) ** p + (np.abs(hz - mid) / deep) ** p) ** (1 / p) - 1
    return np.maximum(np.abs(hy) - 1, d * np.minimum(w, deep)) * HL

# ---------- bust and glutes: the side view's bumps as two volumes each (the detail sheets draw two) ----------
def bump(col, rows_sel, sign):
    """the profile's bump over a band of rows: returns (apex z, apex reach, base profile with the bump cut out)"""
    z = trunk[:, 0]; v = trunk[:, col].copy(); sel = rows_sel(trunk[:, 4])
    i0, i1 = np.nonzero(sel)[0][[0, -1]]
    base = v.copy(); tt = np.linspace(0, 1, i1 - i0 + 1); base[i0:i1 + 1] = v[i0] + (v[i1] - v[i0]) * tt * tt * (3 - 2 * tt)
    j = i0 + np.argmax(sign * (v[i0:i1 + 1] - base[i0:i1 + 1]))
    base[i0:i1 + 1] = v[i0:i1 + 1] - sign * np.minimum(sign * (v[i0:i1 + 1] - base[i0:i1 + 1]), 0.02)
    return z[j], v[j], base, (z[i1], z[i0])
# the bust band: from a little below the armpit's top to under the bust (the side view's front bulge, measured below)
bust_z, bust_reach, front_base, bust_band = bump(2, lambda yy: (yy > ARMPIT - 45) & (yy < ARMPIT + 55), -1)
glute_z, glute_reach, back_base, glute_band = bump(3, lambda yy: (yy > CROTCH - 110) & (yy <= CROTCH), +1)
trunk_front = front_base; trunk_back = back_base
NECK_ROW = CHIN + 25                                            # under the jaw: the neck's own size (higher up the side view holds the skull)
def trunk_row(z):
    z = min(z, z_of(NECK_ROW))
    w = np.interp(z, trunk[::-1, 0], trunk[::-1, 1]); f = np.interp(z, trunk[::-1, 0], trunk_front[::-1]); b = np.interp(z, trunk[::-1, 0], trunk_back[::-1]); return w, f, b
# above the armpit the front view's run is trunk AND shoulders' round: the trunk's own half-width eases in by the arm's radius there
r_top = ARM_PTS[0, 3]

def superell(X, Y, cx, w, f, b, p):
    mid = (f + b) / 2; deep = np.maximum((b - f) / 2, 1e-4)
    return (((np.abs(X - cx) / w) ** p + (np.abs(Y - mid) / deep) ** p) ** (1 / p) - 1) * np.minimum(w, deep)

def smax(a, b, k): return -smin(-a, -b, k)

def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)

def seg_dist(P, a, b, ra, rb):
    ba = b - a; t = np.clip(((P - a) @ ba) / ba.dot(ba), 0, 1); q = a + t[..., None] * ba
    return np.linalg.norm(P - q, axis=-1) - (ra + (rb - ra) * t)

def ell_dist(P, c, a, f, n, r):
    d = P - c; u = np.stack([d @ a / r[0], d @ f / r[1], d @ n / r[2]], -1); k0 = np.linalg.norm(u, axis=-1)
    u1 = np.stack([d @ a / r[0] ** 2, d @ f / r[1] ** 2, d @ n / r[2] ** 2], -1); k1 = np.linalg.norm(u1, axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)

hands = {s: hand_prims(s) for s in (1, -1)}
VOX = 0.003
xs = np.arange(-0.44, 0.44, VOX); ysg = np.arange(-0.22, 0.24, VOX); zs = np.arange(-0.006, HEIGHT + 0.012, VOX)
X, Y = np.meshgrid(xs, ysg, indexing='ij')
field = np.empty((len(xs), len(ysg), len(zs)), np.float32)
bust_w = np.interp(bust_z, trunk[::-1, 0], trunk[::-1, 1])
glute_w = np.interp(glute_z, trunk[::-1, 0], trunk[::-1, 1])
for iz, z in enumerate(zs):
    d = np.full(X.shape, 1.0)
    # the trunk and neck (to just above the chin, inside the head)
    if zc - 0.06 <= z <= z_chin + 0.08:
        zz = min(z, z_chin); w, f, b = trunk_row(zz)
        if z > zarm - 0.02:
            wc = np.interp(zarm - 0.02, trunk[::-1, 0], trunk[::-1, 1]); wn = np.interp(z_nb, trunk[::-1, 0], trunk[::-1, 1])
            u = np.clip((z - (zarm - 0.02)) / (z_nb - (zarm - 0.02)), 0, 1); w = wn + (wc - wn) * np.sqrt(np.clip(1 - u ** 2.2, 0, 1)) if z < z_nb else w
        # above the bust the section thins toward its ends (shoulders and the yoke are shallow at their outer ends, the chest deep in the middle)
        tap = sstep(bust_z + 0.04, zarm + 0.06, z) * (1 - sstep(z_chin - 0.10, z_chin - 0.04, z))
        mid_ = (f + b) / 2; Yt = mid_ + (Y - mid_) / (1 - 0.42 * tap * sstep(0.45, 1.0, np.abs(X) / w))
        dt = superell(X, Yt, 0, w, f, b, 2.4 - 0.3 * tap)
        dt = smax(dt, zc - 0.03 - z, 0.05)                            # its floor under the crotch, rounded (the legs below)
        dt = smax(dt, z - (z_chin + 0.05), 0.02)                      # the neck's top, inside the head, rounded
        d = dt
    # the legs and feet
    if z <= zc + 0.16:
        zz = min(max(z, legs[-1, 0]), legs[0, 0]); i = np.argmin(abs(legs[:, 0] - zz)); L = legs[i]
        p = 2.3 if z > 0.09 else 2.5                                  # the feet a little squarer
        for side in (1, -1):
            dl = superell(X, Y, side * L[1], L[2], L[3], L[4], p)
            dl = smax(dl, z - (zc + 0.10), 0.05)
            dl = np.maximum(dl, -z)                                   # the soles
            d = smin(d, dl, 0.035)
    P3 = np.stack([X, Y, np.full(X.shape, z)], -1)
    if zarm - 0.08 <= z <= z_nb + 0.06:
        nb = np.array([0, side_mid(NECK_BASE) + 0.01, z_nb - 0.01])
        for side in (1, -1):
            s_ = sh.copy(); s_[0] *= side; s_[2] += 0.012
            d = smin(d, seg_dist(P3, nb, s_, 0.042, r_top * 1.02), 0.03)
            dc = np.array([s_[0] * 0.97, s_[1], s_[2] - 0.02]); d = smin(d, ell_dist(P3, dc, np.array([1, 0, 0.]), np.array([0, 1, 0.]), np.array([0, 0, 1.]), (r_top * 1.05, r_top * 1.15, r_top * 1.5)), 0.03)
    # bust and glutes
    if abs(z - bust_z) < 0.16:
        for side in (1, -1):
            c_ = np.array([side * 0.42 * bust_w, bust_reach + 0.046, bust_z]); r_ = (0.054, 0.048, 0.06)
            d = smin(d, ell_dist(P3, c_, np.array([1, 0, 0.]), np.array([0, 1, 0.]), np.array([0, 0, 1.]), r_), 0.04)
    if abs(z - glute_z) < 0.22:
        for side in (1, -1):
            c_ = np.array([side * 0.42 * glute_w, glute_reach - 0.068, glute_z]); r_ = (0.078, 0.07, 0.095)
            d = smin(d, ell_dist(P3, c_, np.array([1, 0, 0.]), np.array([0, 1, 0.]), np.array([0, 0, 1.]), r_), 0.045)
    # the arms
    if ztip - 0.02 <= z <= sh[2] + 0.1:
        for side in (1, -1):
            da = np.full(X.shape, 1.0)
            for j in range(len(ARM_PTS) - 1):
                a = ARM_PTS[j].copy(); b = ARM_PTS[j + 1].copy(); a[0] *= side; b[0] *= side
                if not (min(a[2], b[2]) - 0.06 <= z <= max(a[2], b[2]) + 0.06): continue
                t = j / (len(ARM_PTS) - 1); k = ARM_DEPTH(t)
                Q = P3.copy(); Q[..., 1] = a[1] + (Q[..., 1] - a[1]) / k     # the depth squashed: an elliptical section
                da = np.minimum(da, seg_dist(Q, a[:3], b[:3], a[3], b[3]) * k)
            ell, caps = hands[side]
            dh = ell_dist(P3, *ell)
            for (pa, pb, rr) in caps: dh = smin(dh, seg_dist(P3, pa, pb, rr, rr * 0.95), 0.004)
            da = smin(da, dh, 0.008)
            d = smin(d, da, 0.018)
    # the head
    if z >= z_chin - 0.03:
        d = smin(d, head_field(X, Y, np.full(X.shape, z)), 0.012)
    field[:, :, iz] = d
verts, faces, normals, _ = marching_cubes(field, 0.0, spacing=(VOX, VOX, VOX))
verts += np.array([xs[0], ysg[0], zs[0]])
print('mesh', len(verts), 'vertices', len(faces), 'triangles')

def write_ply(path, V, Fc):
    with open(path, 'wb') as fh:
        fh.write(f'ply\nformat binary_little_endian 1.0\nelement vertex {len(V)}\nproperty float x\nproperty float y\nproperty float z\nelement face {len(Fc)}\nproperty list uchar int vertex_indices\nend_header\n'.encode())
        fh.write(V.astype('<f4').tobytes())
        fa = np.empty(len(Fc), dtype=[('n', 'u1'), ('i', '<i4', 3)]); fa['n'] = 3; fa['i'] = Fc[:, ::-1]; fh.write(fa.tobytes())
write_ply(os.path.join(OUT, 'vee_a0_raw.ply'), verts, faces)

# ---------- the joints, for the skeleton (her left side; the right mirrored in Blender) ----------
def leg_at(y):
    i = np.argmin(abs(legs[:, 5] - y)); return legs[i]
KNEE_Y = int(CROTCH + 0.5 * (SOLE - CROTCH) - 6)                          # the knee: halfway crotch to sole (the narrowing near y 765)
ANK_Y = SOLE - 55
Lk = leg_at(KNEE_Y); La = leg_at(ANK_Y); Lh = leg_at(CROTCH + 4)
toe = siderun(SOLE - 6)
J = {
    'pelvis': [0, 0, zc + 0.07], 'spine_01': [0, 0.005, zc + 0.17], 'spine_02': [0, 0.0, zc + 0.28], 'spine_03': [0, -0.005, zc + 0.39],
    'neck_01': [0, side_mid(CHIN + 52), z_of(CHIN + 52)], 'neck_02': [0, side_mid(CHIN + 18), z_of(CHIN + 18)],
    'head': [0, HEAD_Y - 0.01, z_chin + 0.35 * (z_crown - z_chin)], 'head_end': [0, HEAD_Y, z_crown],
    'clavicle': [0.025, sh[1] - 0.02, sh[2] + 0.03], 'shoulder': sh.tolist(), 'elbow': el.tolist(), 'wrist': wr.tolist(),
    'hip': [Lh[1], 0.0, zc - 0.02], 'knee': [Lk[1], (Lk[3] + Lk[4]) / 2, z_of(KNEE_Y)], 'ankle': [La[1], (La[3] + La[4]) / 2 + 0.01, z_of(ANK_Y)],
    'ball': [La[1], (toe[0] - Y0) * S + 0.055, 0.025], 'toe_end': [La[1], (toe[0] - Y0) * S, 0.02],
    'fingers': {}, 'thumb': [],
}
ell, caps = hands[1]
names = ['index', 'middle', 'ring', 'pinky']
for i, nm in enumerate(names):
    segs = caps[i * 3:(i + 1) * 3]; J['fingers'][nm] = [segs[0][0].tolist()] + [s_[1].tolist() for s_ in segs]
J['thumb'] = [caps[12][0].tolist()] + [s_[1].tolist() for s_ in caps[12:15]]
J['palm_base'] = wr.tolist()
info = {'landmarks_px': {'crown': CROWN, 'chin': CHIN, 'sole': SOLE, 'crotch': CROTCH, 'armpit': ARMPIT, 'wrist': WRIST, 'fingertip': TIP, 'shoulder_joint': SH_Y,
                         'knee': KNEE_Y, 'ankle': ANK_Y, 'midline_x': X0, 'side_mid_x': Y0}, 'metres_per_px': S, 'height_m': HEIGHT,
        'arm_angle_deg': float(np.degrees(theta)), 'hand_len_m': hand_len, 'palm_w_m': PALM_W, 'head_units_m': HL, 'head_y': HEAD_Y,
        'bust': [bust_z, bust_reach], 'glutes': [glute_z, glute_reach], 'joints': J}
json.dump(info, open(os.path.join(OUT, 'vee_a0_joints.json'), 'w'), indent=1, default=float)
json.dump({'trunk[z,halfw,front,back,row]': trunk.tolist(), 'legs[z,cx,halfw,front,back,row]': legs.tolist(), 'arm[x,y,z,r]': ARM_PTS.tolist()},
          open(os.path.join(OUT, 'vee_a0_rows.json'), 'w'))
print('done')
