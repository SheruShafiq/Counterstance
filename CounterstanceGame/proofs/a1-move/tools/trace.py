# Trace the yellow and the dark-red stick figure (and their blades) on full-resolution film frames.
#   .venv/Scripts/python.exe -I tools/trace.py <film> <mm-ss> [<n_seconds>]
#     <film>: remake-2026 | ii-2022     frames come from ../../../Counterstance/dev/refs/combat-gods/combat-gods-<film>.mp4
#   -> trace/<film>_<mm-ss>.json, trace/<film>_<mm-ss>_overlay.jpg, frames cached in trace/frames/<film>_<mm-ss>/
# Frame numbering is the frame sheets': frame index = second*24 + ff (ffmpeg passthrough), labelled m:ss+ff.
# Frames marked by eye (flash / smear / close-up) are read from trace/<film>_<mm-ss>_eye.json if it exists; the
# automatic tests below only flag candidates.
import sys, os, json, glob, subprocess
import numpy as np, cv2
from skimage.morphology import skeletonize
from skimage.graph import MCP_Geometric

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILMS = os.path.normpath(os.path.join(HERE, '..', '..', '..', 'Counterstance', 'dev', 'refs', 'combat-gods'))
film, mmss = sys.argv[1], sys.argv[2]
nsec = int(sys.argv[3]) if len(sys.argv) > 3 else 1
mm, ss = map(int, mmss.split('-')); sec0 = mm * 60 + ss
FPS = 24
name = f'{film}_{mmss}' if nsec == 1 else f'{film}_{mmss}_{nsec}s'
fdir = os.path.join(HERE, 'trace', 'frames', name)

def extract():
    if len(glob.glob(os.path.join(fdir, 'f*.png'))) == nsec * FPS: return
    os.makedirs(fdir, exist_ok=True)
    a, b = sec0 * FPS, (sec0 + nsec) * FPS - 1
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', os.path.join(FILMS, f'combat-gods-{film}.mp4'),
                    '-vf', f"select='between(n\\,{a}\\,{b})'", '-fps_mode', 'passthrough', os.path.join(fdir, 'f%03d.png')], check=True)

# ---------- colour masks ----------
def masks(bgr):
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    H, S, V = hsv[..., 0].astype(int), hsv[..., 1].astype(int), hsv[..., 2].astype(int)
    yellow = (H >= 14) & (H <= 32) & (S >= 140) & (V >= 90)
    red = ((H <= 8) | (H >= 170)) & (S >= 170) & (V >= 20) & (V <= 130)
    steel = (S <= 70) & (V >= 150)
    return yellow, red, steel, hsv

def clean(m, k=5):
    m = m.astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    if n <= 1: return np.zeros_like(m, bool), 0
    areas = st[1:, cv2.CC_STAT_AREA]; big = areas.max()
    keep = [i + 1 for i, a in enumerate(areas) if a >= max(250, 0.12 * big)]
    return np.isin(lab, keep), len(keep)

# ---------- skeleton graph ----------
NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
def nbrs(sk, y, x):
    h, w = sk.shape
    return [(y + dy, x + dx) for dy, dx in NB if 0 <= y + dy < h and 0 <= x + dx < w and sk[y + dy, x + dx]]

def prune(sk, minlen):
    sk = sk.copy()
    for _ in range(4):
        changed = False
        ys, xs = np.nonzero(sk)
        ends = [(y, x) for y, x in zip(ys, xs) if len(nbrs(sk, y, x)) == 1]
        for e in ends:
            path, cur, prev = [e], e, None
            while True:
                nb = [p for p in nbrs(sk, *cur) if p != prev and p not in path]
                if len(nb) != 1 or len(nbrs(sk, *cur)) > 2 and cur != e: break
                prev, cur = cur, nb[0]; path.append(cur)
                if len(path) > minlen: break
            if len(path) <= minlen and len(nbrs(sk, *cur)) > 2:
                for p in path[:-1]: sk[p] = False
                changed = True
        if not changed: break
    return sk

def geo(sk, start):
    cost = np.where(sk, 1.0, np.inf)
    m = MCP_Geometric(cost, fully_connected=True)
    d, _ = m.find_costs([start])
    return d, m

def bend(path):
    # the point of greatest distance from the chord, and that distance relative to chord length
    p = np.array(path, float); a, b = p[0], p[-1]; L = np.linalg.norm(b - a) + 1e-6
    v = p - a; t = np.abs((b - a)[0] * v[:, 1] - (b - a)[1] * v[:, 0]) / L
    i = int(t.argmax()); return path[i], float(t[i] / L), i

def trace_fig(mask, steel, opp_x):
    out = {'points': {}, 'conf': {}, 'notes': []}
    area = int(mask.sum())
    if area < 800: out['notes'].append('figure not found'); return out
    dt = cv2.distanceTransform(mask.astype(np.uint8), cv2.DIST_L2, 5)
    sk = skeletonize(mask)
    thick = float(np.median(dt[sk])) if sk.any() else 1.0
    # head = the thickest disc
    hy, hx = np.unravel_index(dt.argmax(), dt.shape); hr = float(dt[hy, hx])
    out['points']['head'] = [int(hx), int(hy)]; out['head_radius'] = round(hr, 1)
    out['conf']['head'] = round(float(np.clip((hr / max(thick, 1) - 1.0) / 0.8, 0, 1)), 2)
    minlen = int(max(10, 2.5 * thick))
    # neck = skeleton point nearest the head disc's rim, in the main skeleton component
    ys, xs = np.nonzero(sk)
    if len(ys) < 10: out['notes'].append('no skeleton'); return out
    dh = np.hypot(ys - hy, xs - hx)
    outside = dh > hr * 1.05
    if not outside.any(): out['notes'].append('all head'); return out
    i = int(np.argmin(np.where(outside, dh, 1e9))); neck = (int(ys[i]), int(xs[i]))
    d, mcp = geo(sk, neck)
    reach = np.isfinite(d) & sk
    raw = [(y, x) for y, x in zip(*np.nonzero(reach)) if len(nbrs(sk, y, x)) == 1 and np.hypot(y - hy, x - hx) > hr * 1.3]
    # greedy branch decomposition: farthest end first; a later end counts only if its own branch (the part of its path
    # not already covered) is at least minlen long; this drops skeleton spurs without walking pixel staircases
    raw.sort(key=lambda p: -d[p])
    covered = np.zeros(sk.shape, np.uint8); ends = []
    for e in raw:
        pth = mcp.traceback(e)
        own = sum(1 for q in pth if not covered[q[0], q[1]])
        if own >= minlen:
            ends.append(e)
            for q in pth: covered[q[0], q[1]] = 1
            covered = cv2.dilate(covered, np.ones((5, 5), np.uint8))
    out['points']['neck'] = [neck[1], neck[0]]
    out['conf']['neck'] = round(min(out['conf']['head'], 0.9), 2)
    frac = reach.sum() / max(1, sk.sum())
    if frac < 0.7: out['notes'].append(f'skeleton broken ({frac:.0%} reachable from neck)')
    if len(ends) < 2: out['notes'].append(f'{len(ends)} limb ends'); return out
    # feet = the two lowest ends; hands = the two farthest of the rest
    ends.sort(key=lambda p: -p[0])
    feet = ends[:2] if len(ends) >= 4 else ends[:min(2, len(ends) - 1)] if len(ends) >= 3 else ends[:1]
    rest = sorted([e for e in ends if e not in feet], key=lambda p: -d[p])[:2]
    path = lambda e: [tuple(q) for q in mcp.traceback(e)]  # neck -> end
    # hips: where the two foot paths part
    if len(feet) == 2:
        pa, pb = path(feet[0]), path(feet[1]); k = 0
        while k < min(len(pa), len(pb)) and pa[k] == pb[k]: k += 1
        hip = pa[max(0, k - 1)]
        out['points']['hips'] = [hip[1], hip[0]]
        out['conf']['hips'] = 0.8 if k > 3 and k < len(pa) - 3 else 0.4
        if k <= 3: out['notes'].append('legs part at the neck: torso not found on the skeleton')
    else:
        hip = None
    for group, tag, root in ((feet, 'foot', hip), (rest, 'hand', neck)):
        if len(group) == 2:
            dist0 = abs(group[0][1] - opp_x); dist1 = abs(group[1][1] - opp_x)
            named = {'near': group[0] if dist0 <= dist1 else group[1], 'far': group[1] if dist0 <= dist1 else group[0]}
        else:
            named = {'one': group[0]} if group else {}
        for s, e in named.items():
            out['points'][f'{tag}_{s}'] = [e[1], e[0]]
            p = path(e)
            if root is not None and tuple(root) in p: p = p[p.index(tuple(root)):]
            n_ends = len(ends)
            out['conf'][f'{tag}_{s}'] = 0.8 if n_ends == 4 else 0.5
            if len(p) > 6:
                j, b, _ = bend(p)
                jn = 'knee' if tag == 'foot' else 'elbow'
                out['points'][f'{jn}_{s}'] = [j[1], j[0]]
                out['conf'][f'{jn}_{s}'] = round(float(np.clip(b / 0.12, 0.15, 0.85)), 2)
    if len(ends) != 4: out['notes'].append(f'{len(ends)} limb ends (4 expected): hand/foot names are guesses')
    out['limb_thickness'] = round(thick * 2, 1)
    return out

def other(p): return p

def blade(steel, fig, hands):
    # longest straight light-grey/white segment with one end within reach of a hand
    if not hands: return None
    m = steel.astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    edges = cv2.Canny(m, 50, 150)
    lines = cv2.HoughLinesP(m, 1, np.pi / 180, 40, minLineLength=60, maxLineGap=12)
    if lines is None: return None
    best = None
    for x1, y1, x2, y2 in lines.reshape(-1, 4):
        L = np.hypot(x2 - x1, y2 - y1)
        # a blade is thin: count light pixels in a band 10..22 px either side of the line; a smear fills it
        nrm = np.array([-(y2 - y1), x2 - x1], float) / max(L, 1)
        side = 0; tot = 0
        for t in np.linspace(0.15, 0.85, 12):
            px, py = x1 + t * (x2 - x1), y1 + t * (y2 - y1)
            for off in (-22, -16, -10, 10, 16, 22):
                qx, qy = int(px + off * nrm[0]), int(py + off * nrm[1])
                if 0 <= qy < steel.shape[0] and 0 <= qx < steel.shape[1]:
                    tot += 1; side += bool(steel[qy, qx])
        if tot and side / tot > 0.35: continue
        for hx, hy in hands:
            d1, d2 = np.hypot(x1 - hx, y1 - hy), np.hypot(x2 - hx, y2 - hy)
            dn = min(d1, d2)
            if dn > 70: continue
            score = L - 2 * dn
            if best is None or score > best[0]:
                hilt, tip = ((x1, y1), (x2, y2)) if d1 < d2 else ((x2, y2), (x1, y1))
                best = (score, hilt, tip, L, dn)
    if best is None: return None
    _, hilt, tip, L, dn = best
    return {'hilt': [int(hilt[0]), int(hilt[1])], 'tip': [int(tip[0]), int(tip[1])],
            'conf': round(float(np.clip(L / 300, 0.2, 0.8) * (1 - dn / 140)), 2)}

def auto_class(bgr, ymask, rmask):
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    bright = (hsv[..., 2] > 225) & (hsv[..., 1] < 60)
    flags = []
    if bright.mean() > 0.18: flags.append(f'flash? ({bright.mean():.0%} of the frame near white)')
    h, w = ymask.shape
    for nm, m in (('yellow', ymask), ('red', rmask)):
        if m.any():
            ys, xs = np.nonzero(m)
            touch = (ys.min() <= 2) + (ys.max() >= h - 3) + (xs.min() <= 2) + (xs.max() >= w - 3)
            if touch and m.mean() > 0.03: flags.append(f'close-up? ({nm} fills {m.mean():.0%} and touches the edge)')
    return flags

BONES = [('head', 'neck'), ('neck', 'hips'), ('neck', 'elbow_near'), ('elbow_near', 'hand_near'), ('neck', 'elbow_far'),
         ('elbow_far', 'hand_far'), ('hips', 'knee_near'), ('knee_near', 'foot_near'), ('hips', 'knee_far'), ('knee_far', 'foot_far'),
         ('neck', 'elbow_one'), ('elbow_one', 'hand_one'), ('hips', 'knee_one'), ('knee_one', 'foot_one')]

def draw(img, rec):
    col = {'yellow': (255, 60, 255), 'red': (255, 255, 0)}  # magenta over yellow, cyan over red (BGR)
    for fname, c in col.items():
        f = rec['fighters'].get(fname)
        if not f: continue
        P, C = f['points'], f['conf']
        if 'head' in P and 'head_radius' in f: cv2.circle(img, tuple(P['head']), int(f['head_radius']), c, 3)
        for a, b in BONES:
            if a in P and b in P:
                th = 6 if min(C.get(a, .5), C.get(b, .5)) >= 0.5 else 2
                cv2.line(img, tuple(P[a]), tuple(P[b]), c, th)
        for k, p in P.items():
            r = 13
            if C.get(k, 0) >= 0.5: cv2.circle(img, tuple(p), r, c, -1)
            else: cv2.circle(img, tuple(p), r, c, 3)
            cv2.circle(img, tuple(p), r, (0, 0, 0), 1)
        bl = f.get('blade')
        if bl:
            cv2.line(img, tuple(bl['hilt']), tuple(bl['tip']), (0, 140, 255), 7)
            cv2.circle(img, tuple(bl['hilt']), 12, (0, 140, 255), -1)
            cv2.drawMarker(img, tuple(bl['tip']), (0, 140, 255), cv2.MARKER_TILTED_CROSS, 40, 6)

def main():
    extract()
    files = sorted(glob.glob(os.path.join(fdir, 'f*.png')))
    eye_path = os.path.join(HERE, 'trace', f'{name}_eye.json')
    eye = json.load(open(eye_path)) if os.path.exists(eye_path) else {}
    first = cv2.imread(files[0]); H, W = first.shape[:2]
    res = {'film': film, 'source': f'combat-gods-{film}.mp4', 'fps': FPS, 'width': W, 'height': H,
           'first_frame_index': sec0 * FPS, 'label_format': 'm:ss+ff (as on the frame sheets)',
           'points_are': 'pixels in the full frame, x right, y down; conf 0..1 is a heuristic, not a measured error',
           'sides': "'near'/'far' = the limb nearer to / farther from the opponent in x, not anatomical left/right",
           'classes_by_eye_from': os.path.basename(eye_path) if eye else None, 'frames': []}
    tiles = []
    for i, f in enumerate(files):
        n = sec0 * FPS + i; s = n // FPS; lab = f'{s // 60}:{s % 60:02d}+{n % FPS:02d}'
        bgr = cv2.imread(f)
        y, r, steel, _ = masks(bgr)
        ym, _ = clean(y); rm, _ = clean(r)
        rec = {'frame': n, 'label': lab, 'auto_flags': auto_class(bgr, ym, rm), 'fighters': {}}
        cls = eye.get(lab)
        if cls: rec['class'] = cls['class']; rec['class_note'] = cls.get('note', '')
        else: rec['class'] = 'traced'
        if rec['class'] == 'traced' or rec['class'].startswith('partial'):
            cx = lambda m: float(np.nonzero(m)[1].mean()) if m.any() else W / 2
            skip = (cls or {}).get('skip', [])
            for fname, m, om in (('yellow', ym, rm), ('red', rm, ym)):
                if fname in skip: continue
                t = trace_fig(m, steel, cx(om))
                for k, pt in t['points'].items():
                    if pt[0] <= 6 or pt[1] <= 6 or pt[0] >= W - 7 or pt[1] >= H - 7:
                        t['conf'][k] = 0.05; t['notes'].append(f'{k} is on the frame edge: the limb leaves the frame, the point is not the joint')
                hands = [tuple(t['points'][k]) for k in t['points'] if k.startswith('hand')]
                b = blade(steel & ~(ym | rm), m, hands)
                if b: t['blade'] = b
                if t['points']: rec['fighters'][fname] = t
        res['frames'].append(rec)
        img = bgr.copy(); draw(img, rec)
        tile = cv2.resize(img, (640, 360), interpolation=cv2.INTER_AREA)
        tag = lab if rec['class'] == 'traced' else f"{lab}  {rec['class'].upper()}"
        if rec['class'] not in ('traced',) and not rec['class'].startswith('partial'):
            tile = (tile * 0.55).astype(np.uint8)
        cv2.rectangle(tile, (0, 0), (len(tag) * 13 + 12, 30), (0, 0, 0), -1)
        cv2.putText(tile, tag, (6, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255, 255, 255), 2, cv2.LINE_AA)
        tiles.append(cv2.copyMakeBorder(tile, 2, 2, 2, 2, cv2.BORDER_CONSTANT, value=(0, 0, 0)))
    cols = 6
    rows = [np.hstack(tiles[k:k + cols] + [np.zeros_like(tiles[0])] * (cols - len(tiles[k:k + cols]))) for k in range(0, len(tiles), cols)]
    sheet = np.vstack(rows)
    legend = np.zeros((44, sheet.shape[1], 3), np.uint8)
    cv2.putText(legend, f'{film} {mmss}: magenta = yellow fighter, cyan = red fighter, orange = blade (dot hilt, x tip). '
                'Filled dot / thick bone = conf >= 0.5; ring / thin = guess. Dimmed = not traced (flash, smear, close-up).',
                (10, 29), cv2.FONT_HERSHEY_SIMPLEX, 0.62, (255, 255, 255), 1, cv2.LINE_AA)
    sheet = np.vstack([legend, sheet])
    cv2.imwrite(os.path.join(HERE, 'trace', f'{name}_overlay.jpg'), sheet, [cv2.IMWRITE_JPEG_QUALITY, 88])
    json.dump(res, open(os.path.join(HERE, 'trace', f'{name}.json'), 'w'), indent=1, default=lambda o: o.item())
    traced = sum(1 for r in res['frames'] if r['class'] == 'traced')
    print(name, len(files), 'frames,', traced, 'traced; sheet', sheet.shape[1], 'x', sheet.shape[0])

main()
