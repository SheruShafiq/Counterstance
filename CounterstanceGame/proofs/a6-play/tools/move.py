"""Proof A6: one move, from a small data file to a clip the test page can play.

  python tools/move.py moves/<name>.json [--no-sheet]

A move file names solved poses (poses.json) and says how long each beat takes:
  {"pose": P, "frames": n}                       hold P (she is placed there at once if she was elsewhere: a snap)
  {"pose": P, "frames": n, "arrive": {"from": Q, "settle": 4}}
                                                 arrive a little short of P, back toward Q, and finish over `settle` frames
  {"to": P, "frames": n, "ease": "smooth"}       turn from the last pose to P over n frames (smooth, in, out or linear)
  any beat may carry "mark": "name"              the beat's first frame, for the game (hit, cancel ...); a list gives it several names
Top level: "feet": a pose name (her feet stay that pose's in every frame; the legs follow) or "free" (hung from the hips,
for moves whose feet travel); "driven": true runs the physics over the timeline (the body follows inside its muscle limit),
false keeps the turned poses as they are; "loop"; "stroke": {"path": [A, B, C], "mark": "hit", "short_from": B} for a white
stroke along the blade's path; "play": anything the page should know (cancel windows, speeds).

Each pose is solved once onto the physical body (a5's pose3d_solve.py and a4's Jolt program) and cached under build/poses.
Out: play/clips/<name>.glb (the clip, baked in Blender), play/clips/<name>.json (frames, marks, the stroke) and
build/moves/<name>/sheet.jpg (every frame from the play camera, for checking).
"""
import hashlib
import json
import math
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace("\\", "/")
A4, A5 = HERE + "/../a4-physics", HERE + "/../a5-trace"
BODIES, HIM_SIM = A4 + "/data/bodies.txt", A4 + "/out/s2/sim.txt"
SIM = A4 + "/build/a4sim.exe"
BLENDER = "C:/Program Files/Blender Foundation/Blender 5.1/blender.exe"
BLEND = A4 + "/data/run/clip_run.blend"
SHORT = {"upperarm_r": 0.12, "lowerarm_r": 0.20, "hand_r": 0.30}
SHORT_L = {"upperarm_l": 0.12, "lowerarm_l": 0.20, "hand_l": 0.30}     # with both hands on the handle the left arm arrives short too
RIG = json.load(open(os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/rig.json"))
ARC_N = 32
move_path = sys.argv[1]
SHEET = "--no-sheet" not in sys.argv
move = json.load(open(move_path))
NAME = move["name"]
FPS = move.get("fps", 24)
POSES = json.load(open(HERE + "/poses.json"))


def run(cmd, quiet=True):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stdout[-3000:], r.stderr[-3000:])
        raise SystemExit("FAILED: " + " ".join(cmd[:3]))
    return r.stdout


# --- small maths -----------------------------------------------------------------------------------------------------------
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


def qmul(a, b):
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return (aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz)


def sub(a, b):
    return tuple(x - y for x, y in zip(a, b))


def lerp(a, b, u):
    return tuple(x + (y - x) * u for x, y in zip(a, b))


EASE = {"smooth": lambda u: u * u * (3 - 2 * u), "in": lambda u: u * u, "out": lambda u: 1 - (1 - u) ** 2, "linear": lambda u: u}

# --- the body's parts ------------------------------------------------------------------------------------------------------
order, parent, centre, joint = [], {}, {}, {}
fig = None
for line in open(BODIES):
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


def last(path, who, frame=None):
    d = {}
    for line in open(path):
        t = line.split()
        if t[1] == who:
            d[(int(t[0]), t[2])] = tuple(map(float, t[3:10]))
    n = frame or max(k[0] for k in d)
    return {k[1]: (v[:3], v[3:]) for k, v in d.items() if k[0] == n}


# --- solved poses, cached ----------------------------------------------------------------------------------------------------
_solved = {}


def solved(name):
    if name in _solved:
        return _solved[name]
    if "raw" in POSES[name]:                                     # a pose taken whole from a physical clip: turned and set down, not solved
        r = POSES[name]["raw"]
        src = last(HERE + "/" + r["sim"], r["figure"], r["frame"])
        h = math.radians(r.get("turn", 0)) / 2
        qz = (0.0, 0.0, math.sin(h), math.cos(h))
        px, py = src["pelvis"][0][:2]
        ax, ay = r.get("pelvis_at", [0.0, 0.0])
        out_pose = {}
        for part, (pos, q) in src.items():
            v = rot(qz, (pos[0] - px, pos[1] - py, 0.0))
            out_pose[part] = ((v[0] + ax, v[1] + ay, pos[2]), qmul(qz, q))
        _solved[name] = out_pose
        return out_pose
    d = HERE + "/build/poses/" + name
    h = hashlib.sha1(json.dumps(POSES[name], sort_keys=True).encode()).hexdigest()[:12]
    if not (os.path.exists(d + "/hash") and open(d + "/hash").read() == h and os.path.exists(d + "/sim.txt")):
        os.makedirs(d, exist_ok=True)
        run([sys.executable, A5 + "/tools/pose3d_solve.py", "setup", HERE + "/poses.json", name, BODIES, HIM_SIM, d, "72", "40"])
        out = run([SIM, d + "/bodies.txt", d + "/targets.txt", d, "0.4", "10", "1.0", "1", "150", "1500"])
        chk = run([sys.executable, A5 + "/tools/pose3d_solve.py", "check", HERE + "/poses.json", name, BODIES, d + "/sim.txt"]).strip()
        over = [l for l in out.splitlines() if "within_one_fighter" in l]
        print("  solved", chk, "|", over[0].split("physics:")[1].strip() if over else "")
        if POSES[name].get("grip") == "two":                     # second pass: the left hand goes to the handle, its arm follows
            first = last(d + "/sim.txt", "her")
            hp, hq = first["hand_r"]
            g = add(hp, rot(hq, RIG["left_grip_from_hand_r"]))
            lines = []
            for line in open(d + "/targets.txt"):
                t = line.split()
                if t[1] == "her" and t[2] == "hand_l":
                    t[3:6] = ["%.6f" % x for x in g]
                lines.append(" ".join(t))
            open(d + "/targets.txt", "w").write("\n".join(lines) + "\n")
            eff = [l for l in open(d + "/effectors.txt") if l.split()[2] not in ("upperarm_l", "lowerarm_l", "hand_l")]
            open(d + "/effectors.txt", "w").write("".join(eff) + "her 1 72 upperarm_l lowerarm_l\npos her hand_l 1 72\n")
            run([SIM, d + "/bodies.txt", d + "/targets.txt", d, "0.4", "10", "1.0", "1", "150", "1500"])
            two = last(d + "/sim.txt", "her")
            off = math.dist(two["hand_l"][0], g)
            was, now = rot(first["hand_r"][1], RIG["blade_axis"]), rot(two["hand_r"][1], RIG["blade_axis"])
            turned = math.degrees(math.acos(max(-1.0, min(1.0, sum(x * y for x, y in zip(was, now))))))
            print("    both hands: the left hand is %.1f cm from its place on the handle; taking hold turned the blade %.0f degrees%s" % (
                100 * off, turned, "  <-- TOO FAR: the pose is not what was written" if turned > 15 else ""))
        open(d + "/hash", "w").write(h)
    _solved[name] = last(d + "/sim.txt", "her")
    return _solved[name]


FEET_FROM = None if move.get("feet", "free") == "free" else solved(move["feet"])


def hang(q, pelvis, legs):
    """the whole pose from its turns: hung from the hips by the joints; with pinned feet the legs are placed, not hung"""
    pos = {"pelvis": pelvis}
    for p in order:
        if parent[p] is None:
            continue
        if FEET_FROM and p in FEET:
            pos[p] = FEET_FROM[p][0]
        elif FEET_FROM and p in LEGS:
            pos[p] = legs[p]
        else:
            j = add(pos[parent[p]], rot(q[parent[p]], sub(joint[p], centre[parent[p]])))
            pos[p] = add(j, rot(q[p], sub(centre[p], joint[p])))
    return {p: (pos[p], FEET_FROM[p][1] if FEET_FROM and p in FEET else q[p]) for p in order}


def between(A, B, u, q_over=None):
    q = {p: slerp(A[p][1], B[p][1], u) for p in order}
    if q_over:
        q.update(q_over)
    return hang(q, lerp(A["pelvis"][0], B["pelvis"][0], u), {p: lerp(A[p][0], B[p][0], u) for p in LEGS})


def arrive(P, back, short, k):
    return between(P, P, 0.0, {p: slerp(P[p][1], back[p][1], s * k) for p, s in short.items()})


# --- the timeline ------------------------------------------------------------------------------------------------------------
frames, marks, cur = [], {}, None
for beat in move["beats"]:
    n = beat["frames"]
    for mk in ([beat["mark"]] if isinstance(beat.get("mark"), str) else beat.get("mark", [])):   # one name, or several for the same frame
        marks[mk] = len(frames) + 1
    if "to" in beat:
        B = solved(beat["to"])
        e = EASE[beat.get("ease", "smooth")]
        for i in range(n):
            frames.append(between(cur, B, e((i + 1) / n)))
        cur = B
    else:
        P = solved(beat["pose"])
        arr = beat.get("arrive")
        for i in range(n):
            if arr:
                u = min(1.0, i / max(1, arr.get("settle", 4)))
                sh = dict(arr.get("short", SHORT))
                if POSES[beat["pose"]].get("grip") == "two" and POSES[arr["from"]].get("grip") == "two":
                    sh.update(SHORT_L)
                frames.append(arrive(P, solved(arr["from"]), sh, (1 - u) ** 2))
            else:
                frames.append(between(P, P, 0.0))
        cur = P
NF = len(frames)
out = HERE + "/build/moves/" + NAME
os.makedirs(out, exist_ok=True)
him = last(HIM_SIM, "him", 100)                                # frame 100: kneeling and whole
with open(out + "/targets.txt", "w") as f:
    for o, her in enumerate(frames, 1):
        for p in order:
            f.write("%d her %s %s %s\n" % (o, p, " ".join("%.6f" % x for x in her[p][0]), " ".join("%.6f" % x for x in her[p][1])))
        for p, v in him.items():                                 # the physics wants two figures: he waits far behind her
            f.write("%d him %s %.6f %.6f %.6f %s\n" % (o, p, v[0][0] - 40.0, v[0][1], v[0][2], " ".join("%.6f" % x for x in v[1])))
with open(out + "/bodies.txt", "w") as f:
    for line in open(BODIES):
        if line.startswith("cut "):
            f.write("" if move.get("ragdoll") else "cut -1\n")
        elif line.startswith("frames "):
            f.write("frames 1 %d %d\n" % (NF, FPS))
        elif not line.startswith("push "):
            f.write(line)
    rag = move.get("ragdoll")                                    # the body is cut loose at a frame: the head freed and sent, the drive let go
    if rag:
        f.write("victim her\ncut %d\npush %s\n" % (rag["cut"], " ".join("%.3f" % x for x in rag.get("push", [0, 1, 0]))))
note = "poses turned, no physics over the timeline"
if move.get("driven"):
    log = run([SIM, out + "/bodies.txt", out + "/targets.txt", out, "0.6", str(max(1, 240 // FPS)), "1.0", "1", "150", "1500"])
    placed = [l.split(":")[0].replace("A4 frame ", "") for l in log.splitlines() if "placed" in l]
    over = [l.split("physics:")[1].strip() for l in log.splitlines() if "within_one_fighter" in l or "into_floor" in l]
    note = "physics: snapped at %s; self-overlap %s; floor %s" % (", ".join(placed) or "none", over[0], over[1])
else:
    shutil.copyfile(out + "/targets.txt", out + "/sim.txt")

# --- the stroke's path, as the sword hand turned through the poses ----------------------------------------------------------------
job = {"frames": NF, "fps": FPS, "loc": move.get("loc", []), "blade_frames": [marks[m] + d for m, d in move.get("blade_at", [])], "sheet_dir": out + "/sheet" if SHEET else None, "sheet_step": max(1, NF // 18), "arc_hand": None}
st = move.get("stroke")
if st:
    A, B, C = (solved(x) for x in st["path"])
    if st.get("short_from"):
        C = arrive(C, solved(st["short_from"]), dict(SHORT, **SHORT_L) if POSES[st["path"][2]].get("grip") == "two" else SHORT, 1.0)
    job["arc_hand"] = []
    for k in range(ARC_N + 1):
        s = k / ARC_N
        pose = between(A, B, 2 * s) if s < 0.5 else between(B, C, 2 * s - 1)
        job["arc_hand"].append([list(pose["hand_r"][0]), list(pose["hand_r"][1])])
json.dump(job, open(out + "/job.json", "w"))
os.makedirs(HERE + "/play/clips", exist_ok=True)
glb = HERE + "/play/clips/" + NAME + ".glb"
if SHEET:
    shutil.rmtree(out + "/sheet", ignore_errors=True)
    os.makedirs(out + "/sheet")
log = run([BLENDER, "-b", BLEND, "--python", HERE + "/tools/bake_clip.py", "--", BODIES, out + "/sim.txt", glb, out + "/job.json", out + "/baked.json"])
baked = json.load(open(out + "/baked.json"))
meta = {"name": NAME, "fps": FPS, "frames": NF, "loop": bool(move.get("loop")), "marks": marks, "play": move.get("play", {})}
if st:
    meta["stroke"] = {"frame": marks[st["mark"]], "tip": baked["arc_tip"], "inner": baked["arc_inner"]}
if move.get("loc"):
    meta["loc"] = move["loc"]
if baked.get("blade"):
    meta["blade"] = baked["blade"]                               # the sword at the asked frames: [hilt, tip], in the clip's own space
if move.get("neck_at"):                                          # where the neck is in a named pose (for the cut through it)
    meta["neck"] = [round(x, 4) for x in solved(move["neck_at"])["neck_01"][0]]
json.dump(meta, open(HERE + "/play/clips/" + NAME + ".json", "w"))
if SHEET:
    from PIL import Image
    NS = baked.get("sheet_n", NF)
    cols = min(NS, 9)
    rows = (NS + cols - 1) // cols
    sheet = Image.new("RGB", (cols * 320, rows * 320))
    for k in range(NS):
        im = Image.open(out + "/sheet/f_%04d.jpg" % (k + 1))
        w, h = im.size
        sheet.paste(im.crop(((w - h) // 2, 0, (w + h) // 2, h)).resize((320, 320)), ((k % cols) * 320, (k // cols) * 320))
    sheet.save(out + "/sheet.jpg", quality=85)
print("MOVE %s: %d frames at %d (%.2f s), marks %s; %s; clip %d KB" % (NAME, NF, FPS, NF / FPS, marks, note, os.path.getsize(glb) // 1024))
