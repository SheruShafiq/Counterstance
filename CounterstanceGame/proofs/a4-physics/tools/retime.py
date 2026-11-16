"""Proof A4, the direction pass: re-time the physical clip to the beats of the Slaughter Pass (Combat Gods Remake 3:59+06 to
4:01+11), at the film's 24 frames a second.

  python retime.py <bodies.txt> <sim.txt> <out_dir>

Writes <out_dir>/bodies.txt (frames, fps and the cut frame changed), <out_dir>/targets.txt (each part's pose per output frame,
taken from the physical run so it is already possible) and <out_dir>/beats.json (what each output frame is, for the compositor).
Her pose is sampled from the clip's frames along the map below; his pose is held kneeling until the release, when the physics
lets him go. The strike itself is never sampled: the timeline jumps from the coil to the after-pose, as the film does.
"""
import json
import math
import os
import sys

bodies_in, sim_in, out = sys.argv[1:4]
CFG = json.load(open(sys.argv[4])) if len(sys.argv) > 4 else None     # optional: beats, her shift per beat, his own clip and place
os.makedirs(out, exist_ok=True)

# --- the beats: (name, output frames, her clip frame at the start, at the end, his clip frame) -------------------------
BEATS = [
    ("coil",     12,  97.0,  98.0, 100.0),   # both still: her blade cocked high, him kneeling (a moving hold, she settles)
    ("streak",    1, 100.0, 100.0, 100.0),   # the dash: one streak frame, mid-swing
    ("invert",    1, 101.5, 101.5, 100.0),   # one inverted frame, arriving in the after-pose
    ("hold",     11, 102.0, 103.0, 100.0),   # the after-pose held, blade level at full reach, he kneels unaware; the crescent fades
    ("dark",      1, 103.0, 103.0, 100.0),   # one dark frame
    ("strobe",    7, 103.0, 103.0, 100.0),   # the impact strobe
    ("red",      22, 103.0, 103.5, 100.0),   # the red world, white figures, the blood bursting
    ("cutline",   1, 103.5, 103.5, 100.0),   # a dark frame with the cut line
    ("release",  24, 103.5, 106.0, 100.0),   # the real world again: the head goes, he drops
]

if CFG:
    BEATS = [tuple(b) for b in CFG["beats"]]


def read_sim(path):
    d = {}
    for line in open(path):
        t = line.split()
        d[(int(t[0]), t[1], t[2])] = list(map(float, t[3:]))
    return d


sim = read_sim(sim_in)
him_sim = read_sim(CFG["him_sim"]) if CFG and CFG.get("him_sim") else sim
him_dx = CFG.get("him_shift", [0, 0, 0]) if CFG else [0, 0, 0]
NF = max(k[0] for k in sim)
parts = sorted({k[2] for k in sim if k[1] == "her"})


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
    return [x / n for x in q]


def pose(fig, part, s, shift=(0, 0, 0)):
    src = him_sim if fig == "him" else sim
    nf = max(k[0] for k in src) if fig == "him" else NF
    a = int(math.floor(s))
    u = s - a
    A, B = src[(a, fig, part)], src[(min(a + 1, nf), fig, part)]
    p = [x + (y - x) * u + d for x, y, d in zip(A[:3], B[:3], shift)]
    return p + slerp(A[3:], B[3:], u)


beats, o = [], 0
tg = open(out + "/targets.txt", "w")
release = None
for beat in BEATS:
    name, n, s0, s1, sh = beat[:5]
    her_dx = beat[5] if len(beat) > 5 else 0.0
    for i in range(n):
        o += 1
        u = i / (n - 1) if n > 1 else 0.0
        u = 1 - (1 - u) ** 2                       # ease out: the move settles into the hold
        s = s0 + (s1 - s0) * u
        beats.append({"frame": o, "beat": name, "i": i, "n": n, "her_src": round(s, 3), "her_dx": her_dx})
        if name == "release" and release is None:
            release = o
        for fig, src in (("her", s), ("him", sh)):
            for p in parts:
                v = pose(fig, p, src, (her_dx, 0, 0) if fig == "her" else him_dx)
                tg.write("%d %s %s %s\n" % (o, fig, p, " ".join("%.6f" % x for x in v)))
tg.close()

with open(out + "/bodies.txt", "w") as f:
    for line in open(bodies_in):
        if line.startswith("cut "):
            f.write("cut %d\n" % release)
        elif line.startswith("frames "):
            f.write("frames 1 %d 24\n" % o)
        else:
            f.write(line)
json.dump({"fps": 24, "frames": o, "release": release, "beats": beats,
           "source": "Combat Gods Remake 3:59+06 to 4:01+11 (the Slaughter Pass), measured from dev/refs/combat-gods/frames"},
          open(out + "/beats.json", "w"), indent=1)
print("RETIME", o, "frames at 24 fps, release at", release)
