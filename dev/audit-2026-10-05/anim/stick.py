#!/usr/bin/env python3
"""AUDIT PROTOTYPE (scratch): a pose sheet made for a model to read, not for beauty.
Reads the JSON from pose-read.mjs (joints per key and per 120 Hz frame, in the body frame: r right, f forward, u up) and draws,
per key, three orthographic views: BACK (as the player's camera sees them: their right = image right), SIDE (from their right:
forward = image right), TOP (forward = image up, their right = image right). Right limbs red, left limbs blue, spine and head
white, blade yellow (tip dot), the previous key as a grey ghost, the whole clip's blade-tip path as dots every 1/60 s (the gaps ARE
the spacing chart), the segment into this key highlighted. A magenta ring marks a limb the IK could not reach.
    dev/.venv/bin/python stick.py slash1.json out.png [cell]
"""
import json, sys
import numpy as np, cv2

d = json.load(open(sys.argv[1])); out = sys.argv[2]; C = int(sys.argv[3]) if len(sys.argv) > 3 else 220
S = C / 3.2  # px per metre
VIEWS = [  # name, (x from (r,f,u)), (y from (r,f,u)), depth (bigger = farther), origin offset (fraction of cell)
    ('BACK (their R = right)', lambda p: p[0], lambda p: p[2], lambda p: p[1], (0.5, 0.92)),
    ('SIDE from their R (fwd = right)', lambda p: p[1], lambda p: p[2], lambda p: p[0], (0.5, 0.92)),
    ('TOP (fwd = up)', lambda p: p[0], lambda p: p[1], lambda p: -p[2], (0.5, 0.5)),
]
RED, BLUE, WHITE, YEL, GREY, MAG = (70, 70, 255), (255, 150, 60), (235, 235, 235), (40, 220, 255), (90, 90, 90), (255, 60, 255)
BONES = [('hip', 'neck', WHITE, 'c'), ('neck', 'head', WHITE, 'c'), ('shR', 'shL', WHITE, 'c'), ('hpR', 'hpL', WHITE, 'c'),
         ('shR', 'elR', RED, 'R'), ('elR', 'haR', RED, 'R'), ('shL', 'elL', BLUE, 'L'), ('elL', 'haL', BLUE, 'L'),
         ('hpR', 'knR', RED, 'R'), ('knR', 'ftR', RED, 'R'), ('hpL', 'knL', BLUE, 'L'), ('knL', 'ftL', BLUE, 'L'),
         ('pom', 'tip', YEL, 'b')]


def px(v, p, ox, oy):
    _, fx, fy, _, (ax, ay) = v
    return (int(ox + ax * C + fx(p) * S), int(oy + ay * C - fy(p) * S))


def figure(img, v, J, ox, oy, ghost=False):
    fd = v[3]; segs = []
    for a, b, col, side in BONES:
        segs.append(((fd(J[a]) + fd(J[b])) / 2, a, b, col))
    for _, a, b, col in sorted(segs, key=lambda s: -s[0]):  # far first
        c = GREY if ghost else col; w = 1 if ghost else (3 if col != YEL else 2)
        cv2.line(img, px(v, J[a], ox, oy), px(v, J[b], ox, oy), c, w, cv2.LINE_AA)
    if not ghost:
        cv2.circle(img, px(v, J['head'], ox, oy), int(0.1 * S), WHITE, 2, cv2.LINE_AA)
        cv2.circle(img, px(v, J['tip'], ox, oy), 4, YEL, -1, cv2.LINE_AA)
        cv2.circle(img, px(v, J['haR'], ox, oy), 3, RED, -1, cv2.LINE_AA); cv2.circle(img, px(v, J['haL'], ox, oy), 3, BLUE, -1, cv2.LINE_AA)


keys = d['keys']; frames = d['frames']; rows = len(keys)
H0 = 26; img = np.full((H0 + rows * (C + 18), len(VIEWS) * C + 150, 3), 12, np.uint8)
cv2.putText(img, f"{d['name']}  {d['dur']:.2f}s  contact {d['contact']}  build {d['build']}   R=red L=blue blade=yellow  dots: tip every 1/60 s", (6, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.45, WHITE, 1, cv2.LINE_AA)
for ki, k in enumerate(keys):
    y0 = H0 + ki * (C + 18); t0 = keys[ki - 1]['t'] if ki else 0
    lab = f"K{k['i']} {k['t']:.3f}s {k['role']}"
    cv2.putText(img, lab, (len(VIEWS) * C + 6, y0 + 20), cv2.FONT_HERSHEY_SIMPLEX, 0.42, YEL if k['role'] == 'CONTACT' else WHITE, 1, cv2.LINE_AA)
    cv2.putText(img, f"+{(k['t'] - t0) * 60:.1f} f  {k['e']}", (len(VIEWS) * C + 6, y0 + 38), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (180, 180, 180), 1, cv2.LINE_AA)
    sh = [n for n, v in k['short'].items() if v > 0.005]
    if sh: cv2.putText(img, 'IK short: ' + ','.join(f"{n} {k['short'][n]*100:.0f}cm" for n in sh), (len(VIEWS) * C + 6, y0 + 56), cv2.FONT_HERSHEY_SIMPLEX, 0.36, MAG, 1, cv2.LINE_AA)
    for vi, v in enumerate(VIEWS):
        ox, oy = vi * C, y0
        cv2.rectangle(img, (ox, oy), (ox + C - 1, oy + C - 1), (40, 40, 40), 1)
        # grid every 0.5 m, ground line
        for g in np.arange(-1.5, 1.51, 0.5):
            if vi < 2:
                x = int(ox + v[4][0] * C + g * S); cv2.line(img, (x, oy), (x, oy + C), (28, 28, 28), 1)
            else:
                x = int(ox + v[4][0] * C + g * S); y = int(oy + v[4][1] * C - g * S); cv2.line(img, (x, oy), (x, oy + C), (28, 28, 28), 1); cv2.line(img, (ox, y), (ox + C, y), (28, 28, 28), 1)
        if vi < 2:
            for g in np.arange(0, 2.6, 0.5): y = int(oy + v[4][1] * C - g * S); cv2.line(img, (ox, y), (ox + C, y), (40, 40, 40) if g == 0 else (28, 28, 28), 1)
        if ki == 0: cv2.putText(img, v[0], (ox + 4, oy - 4 + 0), cv2.FONT_HERSHEY_SIMPLEX, 0.0001, WHITE, 1)
        cv2.putText(img, v[0], (ox + 4, oy + 12), cv2.FONT_HERSHEY_SIMPLEX, 0.33, (150, 150, 150), 1, cv2.LINE_AA)
        # the whole clip's tip path, every 1/60 s; the segment into this key bright
        for fi in range(0, len(frames), 2):
            f = frames[fi]; inseg = t0 - 1e-6 <= f['t'] <= k['t'] + 1e-6
            cv2.circle(img, px(v, f['J']['tip'], ox, oy), 2 if inseg else 1, YEL if inseg else (70, 110, 120), -1)
        if ki: figure(img, v, keys[ki - 1]['J'], ox, oy, ghost=True)
        figure(img, v, k['J'], ox, oy)
        for n, j in (('armR', 'haR'), ('armL', 'haL'), ('legR', 'ftR'), ('legL', 'ftL')):
            if k['short'][n] > 0.005: cv2.circle(img, px(v, k['J'][j], ox, oy), 8, MAG, 1, cv2.LINE_AA)
cv2.imwrite(out, img)
print(out, img.shape[1], 'x', img.shape[0])
