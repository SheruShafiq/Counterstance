"""Proof A5: a pose written as 3D limb directions, turned into goals for the physical body; and the check afterwards.

  python pose3d_solve.py setup <poses3d.json> <pose> <bodies.txt> <him_sim.txt> <out_dir> [frames]
  python pose3d_solve.py check <poses3d.json> <pose> <bodies.txt> <sim.txt>

Axes: X toward the opponent, Y her left, Z up. The hips, the chest and the feet are given a full orientation (which way they
face matters); every other part is given only the direction it points, and the joints find its roll inside human ranges.
The opponent kneels ahead of her, taken from the physical clip (him_sim, frame 100), 1.25 m away.
"""
import json
import math
import os
import sys

mode, poses_path, pose_name, bodies_path = sys.argv[1:5]
P = json.load(open(poses_path))[pose_name]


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
fig = None
for line in open(bodies_path):
    t = line.split()
    if t[0] == "figure":
        fig = t[1]
    elif fig == "her" and t[0] == "part":
        parts.append(t[1])
        parent[t[1]] = None if t[2] == "-" else t[2]
        centre[t[1]] = tuple(map(float, t[4:7]))
        if t[3] == "capsule":
            seg[t[1]] = norm(sub(tuple(map(float, t[10:13])), tuple(map(float, t[7:10]))))
        else:
            half[t[1]] = tuple(map(float, t[7:10]))
    elif fig == "her" and t[0] in ("hinge", "sixdof", "swing"):
        joint[t[1]] = tuple(map(float, t[2:5]))
UP = (0.0, 0.0, 1.0)
rest_dir = dict(seg)
rest_dir["pelvis"] = UP
for a, b in (("spine_01", "spine_02"), ("spine_02", "spine_03"), ("spine_03", "neck_01")):
    rest_dir[a] = norm(sub(joint[b], joint[a]))
rest_dir["head"] = UP
for s in ("l", "r"):
    rest_dir["hand_" + s] = norm(sub(centre["hand_" + s], joint["hand_" + s]))
rest_dir["hand_r"] = norm((-0.7071, -0.7071, 0.0))                   # the sword's axis in the right hand's own frame
FULL = ("pelvis", "spine_03", "foot_l", "foot_r")                    # parts given a whole orientation

torso = norm(P["torso"])
pelvis_dir = norm(P.get("pelvis", P["torso"]))
mid = norm(add(torso, pelvis_dir))
goal = {"pelvis": pelvis_dir, "spine_01": mid, "spine_02": torso, "spine_03": torso, "neck_01": norm(add(norm(P["head"]), torso)),
        "head": norm(P["head"]), "hand_r": norm(P["blade"]), "hand_l": norm(P.get("hand_l", P["lowerarm_l"]))}
for k in ("upperarm_l", "lowerarm_l", "upperarm_r", "lowerarm_r", "thigh_l", "calf_l", "thigh_r", "calf_r"):
    goal[k] = norm(P[k])
q = {}
hb, cb = base(P["hips"]), base(P["chest"])
q["pelvis"] = qmul(from_to(rot(hb, rest_dir["pelvis"]), goal["pelvis"]), hb)
q["spine_03"] = qmul(from_to(rot(cb, rest_dir["spine_03"]), goal["spine_03"]), cb)
for s in ("l", "r"):
    heading, pitch = P["foot_" + s]
    fb = base(heading)
    q["foot_" + s] = qmul(axis_angle(rot(fb, (1, 0, 0)), -pitch), fb)   # heel raised about the foot's own side axis
for p in parts:
    if p not in q:
        b = hb if p.startswith(("thigh", "calf", "spine_01", "spine_02")) else cb
        if "look" in P and p in ("head", "neck_01"):                 # optional: which way the face points, apart from the chest
            b = base(P["look"] if p == "head" else (P["look"] + P["chest"]) / 2.0)
        q[p] = qmul(from_to(rot(b, rest_dir[p]), goal[p]), b)

if mode == "setup":
    him_sim, out = sys.argv[5], sys.argv[6]
    frames = int(sys.argv[7]) if len(sys.argv) > 7 else 72
    os.makedirs(out, exist_ok=True)
    pos = {}
    for p in parts:
        if parent[p] is None:
            pos[p] = (0.0, 0.0, 1.0)
        else:
            j = add(pos[parent[p]], rot(q[parent[p]], sub(joint[p], centre[parent[p]])))
            pos[p] = add(j, rot(q[p], sub(centre[p], joint[p])))
    low = 1e9
    for s in ("l", "r"):
        h = half["foot_" + s]
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    low = min(low, add(pos["foot_" + s], rot(q["foot_" + s], (sx * h[0], sy * h[1], sz * h[2])))[2])
    midfeet = [(pos["foot_l"][i] + pos["foot_r"][i]) / 2 for i in range(2)]     # her feet stand around the origin
    if P.get("anchor") == "pelvis":                                  # optional: the hips stay over the origin (a run in place)
        midfeet = [pos["pelvis"][0], pos["pelvis"][1]]
    low -= P.get("lift", 0.0)                                        # optional: metres the lowest foot is off the floor
    for p in parts:
        pos[p] = (pos[p][0] - midfeet[0], pos[p][1] - midfeet[1], pos[p][2] - low)
    him = {}
    for line in open(him_sim):
        t = line.split()
        if t[0] == "100" and t[1] == "him":
            him[t[2]] = list(map(float, t[3:]))
    him_x = float(sys.argv[8]) if len(sys.argv) > 8 else 1.25       # how far ahead he kneels (far away = she is alone)
    dx, dy = him_x - him["pelvis"][0], -him["pelvis"][1]
    with open(out + "/targets.txt", "w") as f:
        for fr in range(1, frames + 1):
            for p in parts:
                f.write("%d her %s %s %s\n" % (fr, p, " ".join("%.6f" % v for v in pos[p]), " ".join("%.6f" % v for v in q[p])))
            for p, v in him.items():
                f.write("%d him %s %.6f %.6f %s\n" % (fr, p, v[0] + dx, v[1] + dy, " ".join("%.6f" % x for x in v[2:])))
    with open(out + "/bodies.txt", "w") as f:
        for line in open(bodies_path):
            f.write("frames 1 %d 24\n" % frames if line.startswith("frames ") else "cut -1\n" if line.startswith("cut ") else line)
    with open(out + "/effectors.txt", "w") as f:
        for p in parts:
            if p not in FULL:
                f.write("aim her %s 1 %d %.6f %.6f %.6f\n" % (p, frames, *rest_dir[p]))
    print("SETUP", pose_name, "pelvis height %.2f m" % pos["pelvis"][2])
else:
    sim = {}
    for line in open(sys.argv[5]):
        t = line.split()
        if t[1] == "her":
            sim[(int(t[0]), t[2])] = tuple(map(float, t[3:]))
    last = max(k[0] for k in sim)
    worst = []
    for p in parts:
        if p in FULL and p != "pelvis" and p != "spine_03":
            continue
        got = rot(sim[(last, p)][3:], rest_dir[p])
        ang = math.degrees(math.acos(max(-1.0, min(1.0, sum(x * y for x, y in zip(got, goal[p]))))))
        worst.append((ang, p))
    worst.sort(reverse=True)
    drift = max(math.dist(sim[(last, p)][:3], sim[(last - 6, p)][:3]) for p in parts)
    print("CHECK %-6s mean %.1f deg off | %s | settle %.1f cm | pelvis %.2f m" % (
        pose_name, sum(a for a, _ in worst) / len(worst), ", ".join("%s %.0f" % (p, a) for a, p in worst[:6]), drift * 100, sim[(last, "pelvis")][2]))
