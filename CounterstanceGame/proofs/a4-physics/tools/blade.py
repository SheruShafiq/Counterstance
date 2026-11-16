"""how far the simulated blade points from the clip's blade: python blade.py <targets.txt> <sim.txt> [frames...]"""
import math, sys
from functools import reduce
def load(p):
    d = {}
    for l in open(p):
        t = l.split(); d[(int(t[0]), t[1], t[2])] = tuple(map(float, t[3:]))
    return d
def rot(q, v):
    x, y, z, w = q
    ux, uy, uz = v
    tx, ty, tz = 2*(y*uz - z*uy), 2*(z*ux - x*uz), 2*(x*uy - y*ux)
    return (ux + w*tx + y*tz - z*ty, uy + w*ty + z*tx - x*tz, uz + w*tz + x*ty - y*tx)
T, S = load(sys.argv[1]), load(sys.argv[2])
ax = (-0.7071, -0.7071, 0.0)
row = []
for f in map(int, sys.argv[3:] or [96, 100, 102, 104, 108, 120]):
    a, b = rot(T[(f, "her", "hand_r")][3:], ax), rot(S[(f, "her", "hand_r")][3:], ax)
    d = max(-1, min(1, sum(p * q for p, q in zip(a, b))))
    hl = math.dist(T[(f, "her", "hand_l")][:3], S[(f, "her", "hand_l")][:3])
    row.append("%d: blade %.0f deg, left hand %.0f cm" % (f, math.degrees(math.acos(d)), hl * 100))
print(" | ".join(row))
