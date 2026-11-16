"""Proof A5: a basic slash shown in full, as a timeline of solved poses. Nothing is hidden: every frame is her body.

  python slash_timeline.py <bodies.txt> <ready_sim> <wind_sim> <mid_sim> <through_sim> <out_dir>

The four sims are solved held poses (pose3d_solve.py); their last frames are poses the body can really take. Between them the
parts turn the short way and are hung from the hips again each frame, so limbs keep their length. The feet are the ready
stance's in every frame: nothing slides. 24 frames a second:
  ready 8    the stance she starts and ends in (the flick, as judged)
  raise 5    the sword comes up by her right shoulder, slow out and slow in
  wind 2     held
  mid 1      one frame of the cut itself, the arm out toward him
  through 8  she arrives a little short and the blade finishes over four frames, then holds
  recover 9  back to the ready stance
  ready 9
Written: targets.txt, bodies.txt, beats.json (with the sword hand's path through the cut, for the crescent).
"""
import json
import math
import os
import sys

bodies_in, ready_sim, wind_sim, mid_sim, through_sim, out = sys.argv[1:7]
os.makedirs(out, exist_ok=True)
BEATS = [("ready", 8), ("raise", 5), ("wind", 2), ("mid", 1), ("through", 8), ("recover", 9), ("rest", 9)]
SETTLE = 4
SHORT = {"upperarm_r": 0.12, "lowerarm_r": 0.20, "hand_r": 0.30}      # how far back toward the mid pose she arrives
ARC_N = 32


def rot(q, v):
    x, y, z, w = q
    ux, uy, uz = v
    tx, ty, tz = 2 * (y * uz - z * uy), 2 * (z * ux - x * uz), 2 * (x * uy - y * ux)
    return (ux + w * tx + y * tz - z * ty, uy + w * ty + z * tx - x * tz, uz + w * tz + x * ty - y * tx)


def slerp(a, b, u):
    d = sum(x * y for x, y in zip(a, b))
    if d < 0:
        b, d = [-x for x in b], -d
    if d > 0.9995:
        q = [x + (y - x) * u for x, y in zip(a, b)]
    else:
        th = math.acos(d)
        s = math.sin(th)
        q = [(math.sin((1 - u) * th) * x + math.sin(u * th) * y) / s for x, y in zip(a, b)]
    n = math.sqrt(sum(x * x for x in q))
    return tuple(x / n for x in q)


def add(a, b):
    return tuple(x + y for x, y in zip(a, b))


def sub(a, b):
    return tuple(x - y for x, y in zip(a, b))


def lerp(a, b, u):
    return tuple(x + (y - x) * u for x, y in zip(a, b))


def smooth(u):
    return u * u * (3 - 2 * u)


order, parent, centre, joint = [], {}, {}, {}
fig = None
for line in open(bodies_in):
    t = line.split()
    if not t:
        continue
    if t[0] == "figure":
        fig = t[1]
    elif fig == "her" and t[0] == "part":
        order.append(t[1])
        parent[t[1]] = None if t[2] == "-" else t[2]
        centre[t[1]] = tuple(map(float, t[4:7]))
    elif fig == "her" and t[0] in ("hinge", "sixdof", "swing"):
        joint[t[1]] = tuple(map(float, t[2:5]))
LEGS = ("thigh_l", "calf_l", "thigh_r", "calf_r")
FEET = ("foot_l", "foot_r")


def last(path):
    d = {}
    for line in open(path):
        t = line.split()
        d[(int(t[0]), t[1], t[2])] = tuple(map(float, t[3:10]))
    n = max(k[0] for k in d)
    return {k[2]: (v[:3], v[3:]) for k, v in d.items() if k[0] == n and k[1] == "her"}, \
           {k[2]: (v[:3], v[3:]) for k, v in d.items() if k[0] == n and k[1] == "him"}


READY, HIM = last(ready_sim)
WIND, MID, THROUGH = last(wind_sim)[0], last(mid_sim)[0], last(through_sim)[0]


def hang(q, pelvis, legs):
    """the whole pose: the upper body hung from the hips by its joints, the legs where given, the feet the ready stance's"""
    pos = {"pelvis": pelvis}
    for p in order:
        if p in FEET:
            pos[p] = READY[p][0]
        elif p in LEGS:
            pos[p] = legs[p]
        elif parent[p] is not None:
            j = add(pos[parent[p]], rot(q[parent[p]], sub(joint[p], centre[parent[p]])))
            pos[p] = add(j, rot(q[p], sub(centre[p], joint[p])))
    return {p: (pos[p], READY[p][1] if p in FEET else q[p]) for p in order}


def between(A, B, u, q_over=None):
    q = {p: slerp(A[p][1], B[p][1], u) for p in order}
    if q_over:
        q.update(q_over)
    return hang(q, lerp(A["pelvis"][0], B["pelvis"][0], u), {p: lerp(A[p][0], B[p][0], u) for p in LEGS})


def arrive(k):
    return between(THROUGH, THROUGH, 0.0, {p: slerp(THROUGH[p][1], MID[p][1], s * k) for p, s in SHORT.items()})


beats, o = [], 0
marks = {}
tg = open(out + "/targets.txt", "w")
for name, n in BEATS:
    marks[name] = o + 1
    for i in range(n):
        o += 1
        if name in ("ready", "rest"):
            her = between(READY, READY, 0.0)
        elif name == "raise":
            her = between(READY, WIND, smooth((i + 1) / n))
        elif name == "wind":
            her = between(WIND, WIND, 0.0)
        elif name == "mid":
            her = between(MID, MID, 0.0)
        elif name == "through":
            u = min(1.0, i / SETTLE)
            her = arrive((1 - u) ** 2)                           # ease out: the blade finishes
        else:
            her = between(THROUGH, READY, smooth((i + 1) / n))
        beats.append({"frame": o, "beat": "plain", "move": name, "i": i, "n": n})
        for p in order:
            tg.write("%d her %s %s %s\n" % (o, p, " ".join("%.6f" % x for x in her[p][0]), " ".join("%.6f" % x for x in her[p][1])))
        for p, v in HIM.items():                                 # no opponent in this one: he waits far behind the camera
            tg.write("%d him %s %.6f %.6f %.6f %s\n" % (o, p, v[0][0] - 40.0, v[0][1], v[0][2], " ".join("%.6f" % x for x in v[1])))
tg.close()

arc = []
A1 = arrive(1.0)
for k in range(ARC_N + 1):
    s = k / ARC_N
    pose = between(WIND, MID, 2 * s) if s < 0.5 else between(MID, A1, 2 * s - 1)
    arc.append([list(pose["hand_r"][0]), list(pose["hand_r"][1])])

with open(out + "/bodies.txt", "w") as f:
    for line in open(bodies_in):
        if line.startswith("cut "):
            f.write("cut -1\n")
        elif line.startswith("frames "):
            f.write("frames 1 %d 24\n" % o)
        elif not line.startswith("push "):
            f.write(line)
json.dump({"fps": 24, "frames": o, "release": -1, "marks": marks, "arc_hand": arc, "beats": beats}, open(out + "/beats.json", "w"), indent=1)
print("SLASH", o, "frames at 24 fps;", marks)
for a, b, name in ((READY, WIND, "ready-wind"), (WIND, MID, "wind-mid"), (MID, THROUGH, "mid-through"), (THROUGH, READY, "through-ready")):
    worst = max((2 * math.degrees(math.acos(min(1.0, abs(sum(x * y for x, y in zip(a[p][1], b[p][1])))))), p) for p in order)
    print("  %-14s biggest turn %3.0f deg (%s); feet apart from ready by %.1f cm" % (
        name, worst[0], worst[1], 100 * max(math.dist(b[p][0], READY[p][0]) for p in FEET)))
