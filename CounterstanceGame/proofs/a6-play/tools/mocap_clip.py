"""Proof A6: a looping clip for Vee from a motion-capture take (Carnegie Mellon's database, .asf skeleton and .amc motion).

  python tools/mocap_clip.py <skeleton.asf> <motion.amc> <name>

Only directions are taken from the capture: which way each limb points, which way the hips and chest face, how the hips rise
and sway. They are written as the same kind of pose the hand-written moves use (posekit.py) and Vee's physical body is driven
through them (a4's Jolt program, inside her joint ranges), so the result is her proportions, not the performer's. The sword
arm is ours: held low with the blade trailing, moving a quarter as much as the performer's arm. One stride is found where the
legs best repeat, its end blended into its start, and baked as a loop at 60 frames a second, in place; the speed that goes
with it (no sliding feet) is written beside the clip.
"""
import json
import math
import os
import subprocess
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import posekit as pk

HERE = pk.HERE
A4 = HERE + "/../a4-physics"
SIM = A4 + "/build/a4sim.exe"
BLENDER = "C:/Program Files/Blender Foundation/Blender 5.1/blender.exe"
BLEND = A4 + "/data/run/clip_run.blend"
asf_path, amc_path, NAME = sys.argv[1:4]
SCALE = (1.0 / 0.45) * 0.0254                                    # the files' length unit to metres
LEAD = 6                                                         # frames of run-up before the frames the loop is closed with
SETTLE, BLEND_N, STEP = 30, 8, 2                                 # frames held first; frames blended to close the loop; 120 to 60 a second
ARM_R = {"upperarm_r": (-0.20, -0.30, -0.93), "lowerarm_r": (-0.05, -0.38, -0.92)}
BLADE = (-0.72, -0.30, -0.62)


def rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def euler(x, y, z):
    return rz(math.radians(z)) @ ry(math.radians(y)) @ rx(math.radians(x))


# --- the skeleton ----------------------------------------------------------------------------------------------------------
bones, par = {}, {}
sec, cur = None, None
for line in open(asf_path):
    t = line.split()
    if not t or t[0].startswith("#"):
        continue
    if t[0].startswith(":"):
        sec = t[0]
        continue
    if sec == ":bonedata":
        if t[0] == "begin":
            cur = {"dof": []}
        elif t[0] == "end":
            bones[cur["name"]] = cur
        elif t[0] == "name":
            cur["name"] = t[1]
        elif t[0] == "direction":
            cur["dir"] = np.array(list(map(float, t[1:4])))
        elif t[0] == "length":
            cur["len"] = float(t[1])
        elif t[0] == "axis":
            cur["C"] = euler(*map(float, t[1:4]))
        elif t[0] == "dof":
            cur["dof"] = t[1:]
    elif sec == ":hierarchy" and t[0] not in ("begin", "end"):
        for c in t[1:]:
            par[c] = t[0]
order = []


def visit(n):
    for c in [k for k, v in par.items() if v == n]:
        order.append(c)
        visit(c)


visit("root")

# --- the motion ------------------------------------------------------------------------------------------------------------
takes, f = [], None
for line in open(amc_path):
    t = line.split()
    if not t or t[0][0] in "#:":
        continue
    if len(t) == 1 and t[0].isdigit():
        f = {}
        takes.append(f)
    elif f is not None:
        f[t[0]] = list(map(float, t[1:]))


def joints(fr):
    """where every bone ends, in the capture's own axes (Y up), in metres"""
    r = fr["root"]
    M = {"root": euler(*r[3:6])}
    P = {"root": np.array(r[0:3]) * SCALE}
    for n in order:
        b = bones[n]
        a = {"rx": 0.0, "ry": 0.0, "rz": 0.0}
        for k, v in zip(b["dof"], fr.get(n, [])):
            a[k] = v
        M[n] = M[par[n]] @ b["C"] @ euler(a["rx"], a["ry"], a["rz"]) @ b["C"].T
        P[n] = P[par[n]] + M[n] @ b["dir"] * b["len"] * SCALE
    return P


J = [joints(fr) for fr in takes[::STEP]]
N = len(J)
FPS = 120 // STEP
trav = J[-1]["root"] - J[0]["root"]
fwd = np.array([trav[0], 0.0, trav[2]])
dist = float(np.linalg.norm(fwd))
fwd /= dist
up = np.array([0.0, 1.0, 0.0])
left = np.cross(up, fwd)


def ours(v):
    return (float(v @ fwd), float(v @ left), float(v @ up))


assert ours(J[0]["lhipjoint"] - J[0]["rhipjoint"])[1] > 0, "the skeleton's left is not on our left"
leg_cap = (bones["lfemur"]["len"] + bones["ltibia"]["len"]) * SCALE
S = pk.LEG_LEN / leg_cap                                         # her legs against the performer's
speed = S * dist / ((N - 1) / FPS)


def yaw(v):
    return math.degrees(math.atan2(v[1], v[0])) - 90.0


def unit(v):
    return pk.norm(ours(v))


def mix(a, b, w):
    return pk.norm(tuple(x * (1 - w) + y * w for x, y in zip(a, b)))


elev = {s: [] for s in "lr"}
for j in J:
    for s in "lr":
        v = ours(j[s + "foot"] - j[s + "tibia"])
        elev[s].append(math.degrees(math.atan2(-v[2], math.hypot(v[0], v[1]))))
flat = {}
for s in "lr":                                                   # the foot's own slope when it is flat: taken while its ankle is lowest
    h = [ours(j[s + "tibia"])[2] for j in J]
    low = sorted(range(N), key=lambda k: h[k])[:max(3, N // 7)]
    flat[s] = float(np.median([elev[s][k] for k in low]))

poses = []
for k, j in enumerate(J):
    hipmid = (j["lhipjoint"] + j["rhipjoint"]) / 2
    P = {"hips": yaw(ours(j["lhipjoint"] - j["rhipjoint"])), "chest": yaw(ours(j["lclavicle"] - j["rclavicle"])),
         "pelvis": unit(j["lowerback"] - hipmid), "torso": unit(j["thorax"] - j["lowerback"]), "head": unit(j["head"] - j["lowerneck"]),
         "blade": BLADE}
    P["look"] = 0.3 * P["chest"]
    for s in "lr":
        P["thigh_" + s] = unit(j[s + "femur"] - j[s + "hipjoint"])
        P["calf_" + s] = unit(j[s + "tibia"] - j[s + "femur"])
        v = ours(j[s + "foot"] - j[s + "tibia"])
        P["foot_" + s] = (math.degrees(math.atan2(v[1], v[0])), elev[s][k] - flat[s])
        P["upperarm_" + s] = unit(j[s + "humerus"] - j[s + "clavicle"])
        P["lowerarm_" + s] = unit(j[s + "radius"] - j[s + "humerus"])
    for p, d in ARM_R.items():
        P[p] = mix(d, P[p], 0.25)
    poses.append(P)

# --- one stride: where the legs best repeat ------------------------------------------------------------------------------------
F = np.array([sum((p[k] for k in ("thigh_l", "calf_l", "thigh_r", "calf_r")), ()) for p in poses])
dF = np.gradient(F, axis=0)
best = None
for i in range(BLEND_N + LEAD, N):
    for j2 in range(i + int(0.45 * FPS), min(N - 1, i + int(0.95 * FPS)) + 1):
        c = float(((F[i] - F[j2]) ** 2).sum() + 6.0 * ((dF[i] - dF[j2]) ** 2).sum())
        if best is None or c < best[0]:
            best = (c, i, j2)
_, I0, I1 = best
A = I0 - BLEND_N - LEAD                                          # the first captured frame the physics is given

# --- her hips: the performer's rise, sway and surge, scaled to her legs ---------------------------------------------------------
root = np.array([ours(j["root"]) for j in J])
t = np.arange(N)
surge = root[:, 0] - np.polyval(np.polyfit(t, root[:, 0], 1), t)
sway = root[:, 1] - root[A:I1 + 1, 1].mean()
qs = [pk.turns(p) for p in poses]
hips = [(S * surge[k], S * sway[k], S * root[k, 2]) for k in range(N)]
lift = -min(pk.feet_low(pk.hang(qs[k], hips[k]), qs[k]) for k in range(A, I1 + 1))     # so the lowest footfall touches the floor
hips = [(h[0], h[1], h[2] + lift) for h in hips]

out = HERE + "/build/moves/" + NAME
os.makedirs(out, exist_ok=True)
him = {}
for line in open(A4 + "/out/s2/sim.txt"):
    w = line.split()
    if w[0] == "100" and w[1] == "him":
        him[w[2]] = list(map(float, w[3:]))
seq = [A] * SETTLE + list(range(A, I1 + 1))
with open(out + "/targets.txt", "w") as fh:
    for o, k in enumerate(seq, 1):
        pos = pk.hang(qs[k], hips[k])
        for p in pk.parts:
            fh.write("%d her %s %s %s\n" % (o, p, " ".join("%.6f" % x for x in pos[p]), " ".join("%.6f" % x for x in qs[k][p])))
        for p, v in him.items():
            fh.write("%d him %s %.6f %.6f %s\n" % (o, p, v[0] - 40.0, v[1], " ".join("%.6f" % x for x in v[2:])))
NS = len(seq)
with open(out + "/bodies.txt", "w") as fh:
    for line in open(pk.BODIES):
        if line.startswith("cut "):
            fh.write("cut -1\n")
        elif line.startswith("frames "):
            fh.write("frames 1 %d %d\n" % (NS, FPS))
        elif not line.startswith("push "):
            fh.write(line)
with open(out + "/effectors.txt", "w") as fh:
    for p in pk.parts:
        if p not in pk.FULL:
            fh.write("aim her %s 1 %d %.6f %.6f %.6f\n" % (p, NS, *pk.rest_dir[p]))
r = subprocess.run([SIM, out + "/bodies.txt", out + "/targets.txt", out, "0.6", "4", "1.0", "1", "400", "3000"], capture_output=True, text=True)
if r.returncode != 0:
    raise SystemExit(r.stdout[-2000:] + r.stderr[-2000:])
meters = [l.split("physics:")[1].strip() for l in r.stdout.splitlines() if "within_one_fighter" in l or "into_floor" in l]

# --- cut the stride out of the physics run and close the loop ------------------------------------------------------------------
sim = {}
for line in open(out + "/sim.txt"):
    w = line.split()
    if w[1] == "her":
        sim[(int(w[0]), w[2])] = tuple(map(float, w[3:10]))


def slerp(a, b, u):
    d = sum(x * y for x, y in zip(a, b))
    if d < 0:
        b, d = [-x for x in b], -d
    q = [x + (y - x) * u for x, y in zip(a, b)] if d > 0.9995 else None
    if q is None:
        th = math.acos(d)
        q = [(math.sin((1 - u) * th) * x + math.sin(u * th) * y) / math.sin(th) for x, y in zip(a, b)]
    n = math.sqrt(sum(x * x for x in q))
    return tuple(x / n for x in q)


at = lambda k: SETTLE + (k - A) + 1                              # a captured frame's number in the physics run
L = I1 - I0
with open(out + "/loop.txt", "w") as fh:
    for o in range(L + 1):
        k = I0 + (o % L)
        w = max(0.0, (o - (L - BLEND_N)) / BLEND_N) if o < L else 0.0   # the last frames lean toward what came before the start
        for p in pk.parts:
            v = sim[(at(I0 + o) if o < L else at(I0), p)]
            if w > 0:
                e = sim[(at(I0 - (L - o)), p)]
                v = tuple(a + (b - a) * w for a, b in zip(v[:3], e[:3])) + slerp(v[3:], e[3:], w)
            fh.write("%d her %s %s\n" % (o + 1, p, " ".join("%.6f" % x for x in v)))
NF = L + 1
job = {"frames": NF, "fps": FPS, "sheet_dir": out + "/sheet", "sheet_step": max(1, NF // 16), "arc_hand": None}
json.dump(job, open(out + "/job.json", "w"))
import shutil
shutil.rmtree(out + "/sheet", ignore_errors=True)
os.makedirs(out + "/sheet")
os.makedirs(HERE + "/play/clips", exist_ok=True)
glb = HERE + "/play/clips/" + NAME + ".glb"
r = subprocess.run([BLENDER, "-b", BLEND, "--python", HERE + "/tools/bake_clip.py", "--", pk.BODIES, out + "/loop.txt", glb, out + "/job.json", out + "/baked.json"],
                   capture_output=True, text=True)
if r.returncode != 0 or not os.path.exists(glb):
    raise SystemExit(r.stdout[-3000:] + r.stderr[-3000:])
json.dump({"name": NAME, "fps": FPS, "frames": NF, "loop": True, "marks": {}, "play": {"speed": round(speed, 2)},
           "source": os.path.basename(amc_path) + ", Carnegie Mellon motion capture database (mocap.cs.cmu.edu)"},
          open(HERE + "/play/clips/" + NAME + ".json", "w"))
print("MOCAP %s: stride = captured frames %d to %d of %d (%.2f s), her legs %.2f of the performer's, speed %.2f m/s; physics self-overlap %s; floor %s" % (
    NAME, I0, I1, N, L / FPS, S, speed, meters[0], meters[1]))
