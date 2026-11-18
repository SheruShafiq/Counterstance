"""Proof A6: how far her planted feet slide in hard turns, and how far her travel drifts from the way she faces.
  python tools/turn_check.py out/review/turns.json"""
import json, math, sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import review as R
P, rec = R.read_ours(sys.argv[1])
o = R.Motion(P, "ours")
fr = rec["frames"]
a, b = rec["marks"][2]["at"] - 6, rec["marks"][-1]["at"]                 # from the first turn to the last
out = []
for s in "lr":
    c, toe = o.contact[s], o.P[:, R.I["to" + s]][:, [0, 2]]
    i = a
    while i < b:
        if c[i]:
            j = i
            while j < b and c[j]: j += 1
            out.append(float(np.sum(np.linalg.norm(np.diff(toe[i:j + 1], axis=0), axis=1))) * 100)
            i = j
        else: i += 1
drift = []
for f in fr[a:b]:
    v = math.hypot(f["v"][0], f["v"][2])
    if v > 1:
        d = math.atan2(-f["v"][2], f["v"][0]) - f["yaw"]
        drift.append(abs(math.degrees(math.atan2(math.sin(d), math.cos(d)))))
print("planted feet in the turns: %d contacts, slide %.1f cm on average, %.1f at worst" % (len(out), np.mean(out), np.max(out)))
print("travel off the way she faces: %.1f degrees on average, %.1f at worst" % (np.mean(drift), np.max(drift)))
