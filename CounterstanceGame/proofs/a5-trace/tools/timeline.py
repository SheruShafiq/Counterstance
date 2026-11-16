"""Proof A5: the coil-to-flick timeline. The strike is never shown: she holds the coil, the timeline jumps, she is in the flick.

  python timeline.py <bodies.txt> <coil_sim.txt> <cut_sim.txt> <flick_sim.txt> <out_dir>

The three sims are the solved held poses (pose3d_solve.py); their last frames are poses the body can really take. Written here:
<out_dir>/targets.txt (every part, every frame, 24 a second), bodies.txt (frames, the release frame as the cut, the way his head
is sent) and beats.json (what each frame is, for the compositor). The beats are the Slaughter Pass's, with a longer coil.

What moves, and it is little on purpose (a composed body, only the blade reaching):
  coil     still, then over the last eight frames the chest winds six degrees further and the head bows
  after    she arrives with the sword arm a little short of the flick and the blade finishes coming down over six frames
"""
import json
import math
import os
import sys

bodies_in, coil_sim, cut_sim, flick_sim, out = sys.argv[1:6]
os.makedirs(out, exist_ok=True)
BEATS = [("coil", 18), ("streak", 1), ("invert", 1), ("hold", 11), ("dark", 1), ("strobe", 7), ("red", 22), ("cutline", 1), ("release", 30)]
WIND_FRAMES, WIND_DEG, BOW_DEG = 8, 6.0, 5.0
SETTLE_FRAMES = 6
SHORT = {"upperarm_r": 0.15, "lowerarm_r": 0.25, "hand_r": 0.35}      # how far back toward the cut pose she arrives


def qmul(a, b):
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return (aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz)


def rot(q, v):
    x, y, z, w = q
    ux, uy, uz = v
    tx, ty, tz = 2 * (y * uz - z * uy), 2 * (z * ux - x * uz), 2 * (x * uy - y * ux)
    return (ux + w * tx + y * tz - z * ty, uy + w * ty + z * tx - x * tz, uz + w * tz + x * ty - y * tx)


def axis_angle(ax, deg):
    h = math.radians(deg) / 2
    s = math.sin(h)
    return (ax[0] * s, ax[1] * s, ax[2] * s, math.cos(h))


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


def last(path):
    d = {}
    for line in open(path):
        t = line.split()
        d[(int(t[0]), t[1], t[2])] = tuple(map(float, t[3:10]))
    n = max(k[0] for k in d)
    return {(k[1], k[2]): (v[:3], v[3:]) for k, v in d.items() if k[0] == n}


COIL, CUT, FLICK = last(coil_sim), last(cut_sim), last(flick_sim)


def fk(pose, q):
    """where the parts sit when turned to q, hung from the pose's own hips"""
    pos = {}
    for p in order:
        if parent[p] is None:
            pos[p] = pose[("her", p)][0]
        else:
            j = add(pos[parent[p]], rot(q[parent[p]], sub(joint[p], centre[parent[p]])))
            pos[p] = add(j, rot(q[p], sub(centre[p], joint[p])))
    return pos


def turned(pose, q_new, parts):
    """the pose with some parts turned: they move by what the turn moves them, every other part stays where it was"""
    q_old = {p: pose[("her", p)][1] for p in order}
    q = dict(q_old)
    q.update(q_new)
    a, b = fk(pose, q_old), fk(pose, q)
    return {p: (add(pose[("her", p)][0], sub(b[p], a[p])) if p in parts else pose[("her", p)][0], q[p]) for p in order}


UPPER = ("spine_03", "neck_01", "head", "upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r")


def wind(w):
    yaw, half = axis_angle((0, 0, 1), WIND_DEG * w), axis_angle((0, 0, 1), WIND_DEG * w / 2)
    bow = axis_angle((0, 1, 0), BOW_DEG * w)
    q = {"spine_02": qmul(half, COIL[("her", "spine_02")][1])}
    for p in UPPER:
        q[p] = qmul(yaw, COIL[("her", p)][1])
    for p in ("neck_01", "head"):
        q[p] = qmul(bow, q[p])
    return turned(COIL, q, ("spine_02",) + UPPER)


def after(k):
    q = {p: slerp(FLICK[("her", p)][1], CUT[("her", p)][1], s * k) for p, s in SHORT.items()}
    return turned(FLICK, q, tuple(SHORT))


beats, o, release = [], 0, None
tg = open(out + "/targets.txt", "w")
for name, n in BEATS:
    for i in range(n):
        o += 1
        if name == "coil":
            u = max(0.0, (i - (n - WIND_FRAMES) + 1) / WIND_FRAMES)
            her = wind(u * u)                                   # slow in: she gathers
        elif name == "streak":
            her = wind(1.0)
        elif name == "invert":
            her = after(1.0)
        elif name == "hold":
            u = min(1.0, (i + 1) / SETTLE_FRAMES)
            her = after((1 - u) ** 2)                           # ease out: the blade finishes its flick
        else:
            her = after(0.0)
        if name == "release" and release is None:
            release = o
        beats.append({"frame": o, "beat": name, "i": i, "n": n})
        for p in order:
            tg.write("%d her %s %s %s\n" % (o, p, " ".join("%.6f" % x for x in her[p][0]), " ".join("%.6f" % x for x in her[p][1])))
        for (f_, p), v in FLICK.items():
            if f_ == "him":
                tg.write("%d him %s %s %s\n" % (o, p, " ".join("%.6f" % x for x in v[0]), " ".join("%.6f" % x for x in v[1])))
tg.close()
with open(out + "/bodies.txt", "w") as f:
    for line in open(bodies_in):
        if line.startswith("cut "):
            f.write("cut %d\npush 0.25 -1 0\n" % release)       # the cut runs from her left to her right: his head goes that way
        elif line.startswith("frames "):
            f.write("frames 1 %d 24\n" % o)
        elif not line.startswith("push "):
            f.write(line)
json.dump({"fps": 24, "frames": o, "release": release, "beats": beats}, open(out + "/beats.json", "w"), indent=1)
print("TIMELINE", o, "frames at 24 fps, release at", release)
