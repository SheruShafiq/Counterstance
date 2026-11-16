"""Proof A5: turn a traced 2D stick pose into goals for the physical body, and read back how well the body met them.

  python pose_solve.py setup <poses.json> <pose_name> <bodies.txt> <out_dir> [frames]
        writes out_dir/bodies.txt, targets.txt, effectors.txt for the Jolt program (a4-physics/build/a4sim.exe)
  python pose_solve.py check <poses.json> <pose_name> <bodies.txt> <sim.txt>
        prints, per limb, the angle between the traced direction and what the body ended at

The trace gives 2D joints in the film frame (x right, y down). Only directions are used, never lengths: the stick figure's
proportions are not a human's. Each direction is laid in the vertical plane she faces along (+X, Z up). Every part is started
at the shortest turn from the rest pose that points it along its goal; the physics then drives each part's direction only
(not its roll) and the joints find the roll, inside human ranges.
"""
import json
import math
import sys

mode, poses_path, pose_name, bodies_path = sys.argv[1:5]
P = json.load(open(poses_path))[pose_name]
YAW = (0.0, 0.0, math.sin(math.pi / 4), math.cos(math.pi / 4))        # rest faces -Y; she faces +X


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


# --- her parts, joints and shapes from bodies.txt ---------------------------------------------------------------------------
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
            a, b = tuple(map(float, t[7:10])), tuple(map(float, t[10:13]))
            seg[t[1]] = norm(sub(b, a))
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
    rest_dir["foot_" + s] = norm(sub(centre["foot_" + s], joint["foot_" + s]))
BLADE = norm((-0.7071, -0.7071, 0.0))                                # the sword's axis in the right hand's own frame
rest_dir["hand_r"] = BLADE


def d2(a, b):
    """traced direction a -> b, into the world's vertical plane"""
    return norm((P[b][0] - P[a][0], 0.0, -(P[b][1] - P[a][1])))


flat_foot = rot(YAW, norm(sub(centre["foot_l"], joint["foot_l"])))
goal = {"pelvis": d2("hip", "neck"), "spine_01": d2("hip", "neck"), "spine_02": d2("hip", "neck"), "spine_03": d2("hip", "neck"),
        "neck_01": d2("neck", "head"), "head": d2("neck", "head"),
        "hand_r": d2("hand_r", "blade_tip")}
for s in ("l", "r"):
    goal["upperarm_" + s] = d2("neck", "elbow_" + s)
    goal["lowerarm_" + s] = d2("elbow_" + s, "hand_" + s)
    goal["thigh_" + s] = d2("hip", "knee_" + s)
    goal["calf_" + s] = d2("knee_" + s, "foot_" + s)
    fd = P.get("foot_dir_" + s)
    goal["foot_" + s] = norm((fd[0], 0.0, fd[1])) if fd else flat_foot
goal["hand_l"] = goal["lowerarm_l"]

if mode == "setup":
    out, frames = sys.argv[5], int(sys.argv[6]) if len(sys.argv) > 6 else 60
    import os
    os.makedirs(out, exist_ok=True)
    q, pos = {}, {}
    for p in parts:
        q[p] = qmul(from_to(rot(YAW, rest_dir[p]), goal[p]), YAW)
        if parent[p] is None:
            pos[p] = (0.0, 0.0, 1.0)
        else:
            j = add(pos[parent[p]], rot(q[parent[p]], sub(joint[p], centre[parent[p]])))
            pos[p] = add(j, rot(q[p], sub(centre[p], joint[p])))
    low = 1e9                                                    # stand the lowest foot corner on the floor
    for s in ("l", "r"):
        h = half["foot_" + s]
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    low = min(low, add(pos["foot_" + s], rot(q["foot_" + s], (sx * h[0], sy * h[1], sz * h[2])))[2])
    for p in parts:
        pos[p] = (pos[p][0], pos[p][1], pos[p][2] - low)
    him = {}                                                     # the other figure stands where the clip first put him, still
    for line in open(os.path.join(os.path.dirname(bodies_path), "targets.txt")):
        t = line.split()
        if t[0] == "1" and t[1] == "him":
            him[t[2]] = " ".join(t[3:])
        elif t[0] != "1":
            break
    with open(out + "/targets.txt", "w") as f:
        for fr in range(1, frames + 1):
            for p in parts:
                f.write("%d her %s %s %s\n" % (fr, p, " ".join("%.6f" % v for v in pos[p]), " ".join("%.6f" % v for v in q[p])))
            for p, v in him.items():
                f.write("%d him %s %s\n" % (fr, p, v))
    with open(out + "/bodies.txt", "w") as f:
        for line in open(bodies_path):
            f.write("frames 1 %d 24\n" % frames if line.startswith("frames ") else "cut -1\n" if line.startswith("cut ") else line)
    with open(out + "/effectors.txt", "w") as f:
        for p in parts:
            if p != "pelvis":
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
        got = rot(sim[(last, p)][3:], rest_dir[p])
        ang = math.degrees(math.acos(max(-1.0, min(1.0, sum(x * y for x, y in zip(got, goal[p]))))))
        worst.append((ang, p))
    worst.sort(reverse=True)
    print("CHECK", pose_name, "mean %.1f deg off |" % (sum(a for a, _ in worst) / len(worst)), ", ".join("%s %.0f" % (p, a) for a, p in worst[:8]))
    drift = max(math.dist(sim[(last, p)][:3], sim[(last - 6, p)][:3]) for p in parts)
    print("CHECK settled: the most any part moved over the last 6 frames is %.1f cm; pelvis height %.2f m" % (drift * 100, sim[(last, "pelvis")][2]))
