# The check, as pictures and numbers (proof A0, item 3 and 4).
#   ../a1-move/.venv/Scripts/python.exe -I tools/compare.py
# -> check_body.jpg      per view (front, side, back): the sheet | the new model in clay | the model's outline (red) over the sheet
#    check_head.jpg      the face sheet's front and profile: sheet | clay | outline over the sheet
#    vee_sheet_port_new.jpg   the sheet, the port from the old game (A1), the new model: same views, same scale
#    ratios.md           the ratios measured the same way on all three front silhouettes
# Every panel is at its true aspect, never squeezed. The renders were made on the sheets' own pixel grids (tools/blender_a0.py), so the
# outlines lie on the sheet without any fitting.
import os, sys, json, numpy as np, cv2
NEW = sys.argv[1] if len(sys.argv) > 1 else 'mh'   # 'mh': the MakeHuman-based model (route 1); 'new': the first, scripted-field attempt
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.normpath(os.path.join(HERE, '..', '..', '..', 'Counterstance', 'dev', 'refs'))
R = os.path.join(HERE, 'renders')
INFO = json.load(open(os.path.join(HERE, 'model', 'vee_a0_joints.json'))); LM = INFO['landmarks_px']
sheet = cv2.imread(os.path.join(REF, 'bodies', '2026-10-18_user_vee_body_front-side-back.jpg'))
smask = cv2.imread(os.path.join(HERE, 'measure', 'body_mask.png'), 0) > 0
face = cv2.imread(os.path.join(REF, 'heads', '2026-10-18_user_vee_face_sheet.jpg'))
PANEL = {'front': (0, 667), 'side': (667, 1333), 'back': (1333, 2000)}

def fig_mask(img):
    bg = img[3, 3].astype(int); return np.abs(img.astype(int) - bg).sum(2) > 30

def outline_over(base, mask, col=(40, 40, 255), th=2):
    out = base.copy(); cs, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(out, cs, -1, col, th); return out

def label(img, t, scale=0.8):
    img = img.copy(); cv2.rectangle(img, (0, 0), (len(t) * int(14 * scale) + 16, int(34 * scale)), (0, 0, 0), -1)
    cv2.putText(img, t, (8, int(25 * scale)), cv2.FONT_HERSHEY_SIMPLEX, 0.7 * scale, (255, 255, 255), 2, cv2.LINE_AA); return img

def vstack(rs):
    W = max(r.shape[1] for r in rs); return np.vstack([np.pad(r, ((0, 0), (0, W - r.shape[1]), (0, 0))) for r in rs])

def iou(a, b): return (a & b).sum() / max(1, (a | b).sum())

# ---- the body: per view, sheet | clay | outline over the sheet ----
rows = []; scores = {}
for v, (x0, x1) in PANEL.items():
    sp = sheet[:, x0:x1]; ren = cv2.imread(os.path.join(R, f'{NEW}_{v}.png'))[:, :x1 - x0]; m = fig_mask(ren)
    sm = smask[:, x0:x1].copy(); sm[:LM['crown'] - 2] = False      # the horns are not the body: the sheet's mask above the crown left out
    m2 = m.copy(); m2[:LM['crown'] - 2] = False
    scores[v] = iou(sm, m2)
    rows.append(np.hstack([label(sp, f'sheet {v}'), label(ren, f'new model {v}, clay'), label(outline_over(sp, m), f'outline over sheet  IoU {scores[v]:.3f}')]))
body = vstack(rows)
cv2.putText(body, 'Red: the new model\'s outline, rendered on the sheet\'s own pixel grid (1 px = %.2f mm), no fitting. IoU ignores the horns (above the crown).' % (INFO['metres_per_px'] * 1000),
            (10, body.shape[0] - 12), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2, cv2.LINE_AA)
cv2.imwrite(os.path.join(HERE, 'check_body.jpg'), body, [cv2.IMWRITE_JPEG_QUALITY, 88])

# ---- the head: the face sheet's bottom panels ----
hrows = []
for v, (x0, x1) in (('front', (0, 746)), ('profile', (746, 1493))):
    sp = face[1000:2000, x0:x1]; ren = cv2.imread(os.path.join(R, f'{NEW}_face_{v}.png')); m = fig_mask(ren)
    hrows.append(np.hstack([label(sp, f'face sheet {v}'), label(ren, f'new head {v}, clay'), label(outline_over(sp, m), 'outline over sheet')]))
q = cv2.imread(os.path.join(R, f'{NEW}_face_q45.png')); sq = face[0:1000, 746:1493]
hrows.append(np.hstack([label(sq, 'face sheet 3/4'), label(q, 'new head ~3/4 (40 deg), clay'), np.zeros_like(sq)]))
head = vstack(hrows)
cv2.imwrite(os.path.join(HERE, 'check_head.jpg'), head, [cv2.IMWRITE_JPEG_QUALITY, 88])

# ---- three in a row: sheet | port | new, per view ----
trip = []
for v, (x0, x1) in PANEL.items():
    sp = sheet[:, x0:x1]; po = cv2.imread(os.path.join(R, f'port_{v}.png'))[:, :x1 - x0]; nw = cv2.imread(os.path.join(R, f'{NEW}_{v}.png'))[:, :x1 - x0]
    trip.append(np.hstack([label(sp, f'sheet {v}'), label(po, f'port (A1) {v}'), label(nw, f'new (A0) {v}')]))
tri = np.hstack(trip)
k = 0.62; tri = cv2.resize(tri, (int(tri.shape[1] * k), int(tri.shape[0] * k)), interpolation=cv2.INTER_AREA)   # uniform: aspect kept
cv2.imwrite(os.path.join(HERE, 'vee_sheet_port_new.jpg'), tri, [cv2.IMWRITE_JPEG_QUALITY, 88])

# ---- ratios, measured the same way on the three front silhouettes (as fractions of crown-to-sole height) ----
def runs(row):
    d = np.diff(np.concatenate([[0], row.astype(np.int8), [0]])); return list(zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0] - 1))
def measure(mask, crown, chin, x0):
    ys = np.nonzero(mask.any(1))[0]; sole = ys.max(); H = sole - crown
    mid = x0
    def body_run(y):
        rr = runs(mask[y]); c = [r for r in rr if r[0] <= mid <= r[1]]; return c[0] if c else None
    crotch = next(y for y in range(int(crown + 0.4 * H), sole) if body_run(y) is None)
    armpit = next(y for y in range(int(chin + 0.05 * H), crotch) if len(runs(mask[y])) >= 3)
    band = lambda a, b: [(y, body_run(y)) for y in range(int(a), int(b)) if body_run(y)]
    sh = max(band(chin + 0.03 * H, armpit + 2), key=lambda q: q[1][1] - q[1][0])
    tor = band(armpit + 5, crotch - 2); waist = min([q for q in tor if q[0] < armpit + 0.7 * (crotch - armpit)], key=lambda q: q[1][1] - q[1][0])  # (the waist: in the trunk's upper 70%)
    hip = max([q for q in tor if q[0] > waist[0]], key=lambda q: q[1][1] - q[1][0])
    tips = [y for y in range(armpit, sole) if any(r[1] < (body_run(y) or (mid, mid))[0] - 2 for r in runs(mask[y]) if r[1] < mid - 0.12 * H)]
    tip = max(tips) if tips else None
    w = lambda q: (q[1][1] - q[1][0] + 1) / H
    return {'heads tall': H / (chin - crown), 'shoulder width': w(sh), 'waist width': w(waist), 'hip width': w(hip),
            'crotch height (leg)': (sole - crotch) / H, 'fingertip height': (sole - tip) / H if tip else float('nan'),
            'waist / hip': w(waist) / w(hip), 'shoulder / hip': w(sh) / w(hip)}
S = INFO['metres_per_px']; PORT_CHIN = 1.5356   # the port's head mesh (body_head in vee.glb), its lowest point, read in Blender 5.1
sheet_m = smask[:, :667].copy(); sheet_m[:LM['crown'] - 2] = False
res = {'sheet (body sheet, front)': measure(sheet_m, LM['crown'], LM['chin'], LM['midline_x'])}
MH = json.load(open(os.path.join(HERE, 'model', 'vee_mh_fit.json'))) if NEW == 'mh' else None
new_chin = MH['head']['chin'] if MH else INFO['joints']['head_end'][2] - 2 * INFO['head_units_m']
for nm, f, chin_z in (('new model (A0)', f'{NEW}_front.png', new_chin), ('port (A1, the game)', 'port_front.png', None)):
    m = fig_mask(cv2.imread(os.path.join(R, f))); ys = np.nonzero(m.any(1))[0]
    if nm.startswith('new'): crown = LM['crown']; chin = LM['sole'] - chin_z / S
    else:
        # the port: crown and chin from its own head mesh (proof A1: crown 1.755 m, chin = the head mesh's lowest point, 1.474 m;
        # read off vee.glb in Blender, see the README)
        crown = LM['sole'] - 1.755 / S; chin = LM['sole'] - PORT_CHIN / S if 'PORT_CHIN' in globals() else None
    if chin is None: continue
    res[nm] = measure(m, crown, chin, LM['midline_x'])
keys = list(res['sheet (body sheet, front)'].keys())
with open(os.path.join(HERE, 'ratios.md'), 'w', encoding='utf-8') as fh:
    fh.write('| measure (fraction of crown-to-sole height, front view) | ' + ' | '.join(res) + ' | new - sheet |\n|---|' + '---|' * (len(res) + 1) + '\n')
    for k in keys:
        vals = [res[n][k] for n in res]; fh.write(f'| {k} | ' + ' | '.join(f'{x:.3f}' for x in vals) + f' | {vals[1] - vals[0]:+.3f} |\n')
print(json.dumps({'iou': scores, 'ratios': res}, indent=1, default=float))
