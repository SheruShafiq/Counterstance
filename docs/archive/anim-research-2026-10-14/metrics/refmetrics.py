#!/usr/bin/env python3
"""The same posing metrics on a tracked reference (dev/tools/ref_pose.py's pose.json, MediaPipe world landmarks; y down → up).
   python3 refmetrics.py pose.json [t0 t1]   (frames with any hip, knee, ankle or shoulder visibility under 0.6 are skipped)"""
import json, math, sys
d = json.load(open(sys.argv[1])); T0 = float(sys.argv[2]) if len(sys.argv) > 2 else -1; T1 = float(sys.argv[3]) if len(sys.argv) > 3 else 1e9
sub = lambda a, b: [a[i] - b[i] for i in range(3)]; add = lambda a, b: [a[i] + b[i] for i in range(3)]; mul = lambda a, s: [x * s for x in a]; norm = lambda a: math.sqrt(sum(x * x for x in a))
def ang(u, v):
    nu, nv = norm(u), norm(v)
    return 0 if nu < 1e-9 or nv < 1e-9 else math.degrees(math.acos(max(-1, min(1, sum(u[i] * v[i] for i in range(3)) / (nu * nv)))))
rows = []
for f in d['frames']:
    if not f['people'] or not (T0 <= f['t'] <= T1): continue
    im = f['people'][0]['img']
    if min(im[i][3] for i in (23, 24, 25, 26, 27, 28, 11, 12)) < 0.6: continue
    w = f['people'][0]['world']; P = lambda i: [w[i][0], -w[i][1], w[i][2]]
    hip = mul(add(P(23), P(24)), 0.5); sh = mul(add(P(11), P(12)), 0.5); head = P(0); aR, aL, kR, kL, hR, hL, eR, eL = P(28), P(27), P(26), P(25), P(16), P(15), P(14), P(13)
    leg = (norm(sub(P(24), P(26))) + norm(sub(P(26), P(28))) + norm(sub(P(23), P(25))) + norm(sub(P(25), P(27)))) / 2
    standH = leg + norm(sub(sh, hip)) + norm(sub(head, sh)); el = lambda s, e, h: ang(sub(s, e), sub(h, e))
    rows.append(dict(depth=(hip[1] - min(aR[1], aL[1])) / leg, tilt=ang(sub(head, hip), [0, 1, 0]),
                     spread=max(norm(sub(P(i), hip)) for i in [0, 15, 16, 27, 28, 13, 14, 25, 26]) / standH,
                     legTwin=abs(el(P(24), kR, aR) - el(P(23), kL, aL)) < 12 and abs(aR[1] - aL[1]) < 0.05))
pct = lambda v, q: sorted(v)[int(q * (len(v) - 1))]
print(len(rows), 'frames')
for k in ['depth', 'tilt', 'spread']: v = [r[k] for r in rows]; print(f'  {k}: p10 {pct(v, .1):.2f} median {pct(v, .5):.2f} p90 {pct(v, .9):.2f}')
print('  legs twinned:', sum(r['legTwin'] for r in rows), 'of', len(rows)); s = [r['spread'] for r in rows]; print(f'  spread range {min(s):.2f}..{max(s):.2f}')
