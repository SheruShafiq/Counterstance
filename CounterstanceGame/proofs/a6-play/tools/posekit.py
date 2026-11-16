"""Proof A6: a pose written as limb directions, turned into each body part's turn and place. The same rules as a5's
pose3d_solve.py (kept there for single held poses); here as functions, so a whole captured motion can be fed frame by frame.

Axes: X toward the opponent, Y her left, Z up. The hips, the chest and the feet get a whole orientation; every other part only
the direction it points (the physics finds its roll inside the joint's range).
"""
import math
import os

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace("\\", "/")
BODIES = HERE + "/../a4-physics/data/bodies.txt"


def qmul(a, b):
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return (aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz)


def rot(q, v):
    x, y, z, w = q
    ux, uy, uz = v
    tx, ty, tz = 2 * (y * uz - z * uy), 2 * (z * ux - x * uz), 2 * (x * uy - y * ux)
    return (ux + w * tx + y * tz - z * ty, uy + w * ty + z * tx - x * tz, uz + w * tz + x * ty - y * tx)


def norm(v):
    n = math.sqrt(sum(x * x for x in v)) or 1.0
    return tuple(x / n for x in v)


def axis_angle(ax, deg):
    ax, h = norm(ax), math.radians(deg) / 2
    s = math.sin(h)
    return (ax[0] * s, ax[1] * s, ax[2] * s, math.cos(h))


def from_to(a, b):
    a, b = norm(a), norm(b)
    d = sum(x * y for x, y in zip(a, b))
    if d < -0.99999:
        ax = norm((a[1], -a[0], 0.0)) if abs(a[2]) < 0.9 else (1.0, 0.0, 0.0)
        return (ax[0], ax[1], ax[2], 0.0)
    c = (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
    q = (c[0], c[1], c[2], 1.0 + d)
    n = math.sqrt(sum(x * x for x in q))
    return tuple(x / n for x in q)


def sub(a, b):
    return tuple(x - y for x, y in zip(a, b))


def add(a, b):
    return tuple(x + y for x, y in zip(a, b))


def base(deg):                                                  # the rest pose faces -Y; facing the opponent is +90, plus the turn
    return axis_angle((0, 0, 1), 90.0 + deg)


parts, parent, centre, seg, joint, half = [], {}, {}, {}, {}, {}
_fig = None
for _line in open(BODIES):
    _t = _line.split()
    if not _t:
        continue
    if _t[0] == "figure":
        _fig = _t[1]
    elif _fig == "her" and _t[0] == "part":
        parts.append(_t[1])
        parent[_t[1]] = None if _t[2] == "-" else _t[2]
        centre[_t[1]] = tuple(map(float, _t[4:7]))
        if _t[3] == "capsule":
            seg[_t[1]] = norm(sub(tuple(map(float, _t[10:13])), tuple(map(float, _t[7:10]))))
        else:
            half[_t[1]] = tuple(map(float, _t[7:10]))
    elif _fig == "her" and _t[0] in ("hinge", "sixdof", "swing"):
        joint[_t[1]] = tuple(map(float, _t[2:5]))
UP = (0.0, 0.0, 1.0)
rest_dir = dict(seg)
rest_dir["pelvis"] = UP
for _a, _b in (("spine_01", "spine_02"), ("spine_02", "spine_03"), ("spine_03", "neck_01")):
    rest_dir[_a] = norm(sub(joint[_b], joint[_a]))
rest_dir["head"] = UP
for _s in ("l", "r"):
    rest_dir["hand_" + _s] = norm(sub(centre["hand_" + _s], joint["hand_" + _s]))
rest_dir["hand_r"] = norm((-0.7071, -0.7071, 0.0))                   # the sword's axis in the right hand's own frame
FULL = ("pelvis", "spine_03", "foot_l", "foot_r")
LEG_LEN = math.dist(joint["calf_l"], joint["thigh_l"]) + math.dist(joint["foot_l"], joint["calf_l"])


def turns(P):
    """each part's turn for the pose P (the same keys as poses.json)"""
    torso = norm(P["torso"])
    pelvis_dir = norm(P.get("pelvis", P["torso"]))
    goal = {"pelvis": pelvis_dir, "spine_01": norm(add(torso, pelvis_dir)), "spine_02": torso, "spine_03": torso,
            "neck_01": norm(add(norm(P["head"]), torso)), "head": norm(P["head"]), "hand_r": norm(P["blade"]),
            "hand_l": norm(P.get("hand_l", P["lowerarm_l"]))}
    for k in ("upperarm_l", "lowerarm_l", "upperarm_r", "lowerarm_r", "thigh_l", "calf_l", "thigh_r", "calf_r"):
        goal[k] = norm(P[k])
    q = {}
    hb, cb = base(P["hips"]), base(P["chest"])
    q["pelvis"] = qmul(from_to(rot(hb, rest_dir["pelvis"]), goal["pelvis"]), hb)
    q["spine_03"] = qmul(from_to(rot(cb, rest_dir["spine_03"]), goal["spine_03"]), cb)
    for s in ("l", "r"):
        heading, pitch = P["foot_" + s]
        fb = base(heading)
        q["foot_" + s] = qmul(axis_angle(rot(fb, (1, 0, 0)), -pitch), fb)
    for p in parts:
        if p not in q:
            b = hb if p.startswith(("thigh", "calf", "spine_01", "spine_02")) else cb
            if "look" in P and p in ("head", "neck_01"):
                b = base(P["look"] if p == "head" else (P["look"] + P["chest"]) / 2.0)
            q[p] = qmul(from_to(rot(b, rest_dir[p]), goal[p]), b)
    return q


def hang(q, pelvis_at):
    """every part's place, hung from the hips by the joints"""
    pos = {}
    for p in parts:
        if parent[p] is None:
            pos[p] = tuple(pelvis_at)
        else:
            j = add(pos[parent[p]], rot(q[parent[p]], sub(joint[p], centre[parent[p]])))
            pos[p] = add(j, rot(q[p], sub(centre[p], joint[p])))
    return pos


def feet_low(pos, q):
    """the height of the lowest corner of either foot"""
    low = 1e9
    for s in ("l", "r"):
        h = half["foot_" + s]
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    low = min(low, add(pos["foot_" + s], rot(q["foot_" + s], (sx * h[0], sy * h[1], sz * h[2])))[2])
    return low
