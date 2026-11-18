"""Proof A6: clips for Vee taken straight from a real person's capture (Carnegie Mellon's database).

  python tools/real_clip.py            writes play/clips/real_<name>.json for every clip listed below

The first run clip (mocap_clip.py) took only directions from a jog, drove a physical body through them and was then played a
third too fast: a jog's bounce at a run's speed, a sword arm held still. Here nothing is driven or sped up. Each clip is a
stretch of real takes, cut on a foot coming down, with every joint's place kept as captured (scaled to her leg length). The
page (play/realclip.js) fits her own skeleton to those places when it loads.

What is written, per frame: where each joint is about a point that travels evenly with her (forward, to her left, up), so
the hips keep their own surge and sway; the speed that goes with that frame (her feet stand still on the ground when she is
moved at it); and whether each foot is down.
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import review as R

HERE = R.HERE
LEG = 0.802                                                      # her thigh and shin, metres
J = dict(hip="root", lowb="lowerback", upb="upperback", chest="thorax", neck="lowerneck", nape="upperneck", head="head",
         shl="lclavicle", ell="lhumerus", wrl="lradius", shr="rclavicle", elr="rhumerus", wrr="rradius",
         hpl="lhipjoint", knl="lfemur", anl="ltibia", tol="lfoot", tipl="ltoes", hpr="rhipjoint", knr="rfemur", anr="rtibia", tor="rfoot", tipr="rtoes")
NAMES = list(J)
# name: loop or not, and its parts: (subject, take, first frame, last frame) at 60 a second, each cut where the right foot comes down
CLIPS = {
    "run": dict(loop=True, parts=[("16", "16_45", 6, 47), ("16", "16_46", 8, 49)]),      # two different strides of a steady run, 3.9 and 4.0 m/s
    "start": dict(loop=False, parts=[("16", "16_55", 0, 71)], into="run"),                # from nearly a stand up to a run, his own first steps
    "stop": dict(loop=False, parts=[("16", "16_57", 56, 124)], floor=0.0, arm=0.2),       # the end of a run to a stand: the right foot down, two short steps, he settles
}
UP = np.array([0.0, 1.0, 0.0])


def part(sub, take, a, b, steady, slowest=0.5):
    Q, lens = R.read_all("%s/mocap/cmu%s/%s.asf" % (HERE, sub, sub), "%s/mocap/cmu%s/%s.amc" % (HERE, sub, take))
    k = LEG / (lens["lfemur"] + lens["ltibia"])
    P = np.stack([Q[J[n]] for n in NAMES], axis=1) * k
    floor = np.percentile(np.minimum(P[:, NAMES.index("tol"), 1], P[:, NAMES.index("tor"), 1]), 2)
    P[:, :, 1] -= floor
    n = b - a
    hip = P[:, 0]
    t = hip[b] - hip[a]
    t[1] = 0
    t /= np.linalg.norm(t)
    left = np.cross(UP, t)
    along = (hip - hip[a]) @ t
    if steady:
        trend = np.linspace(0, along[b] - along[a], n + 1)[: n + 1] + along[a]
        trend = along[a] + (along[b] - along[a]) * (np.arange(len(along)) - a) / n
    else:                                                            # she is gathering speed: the travelling point gathers it with her
        trend = R.smooth(along, 31)
    nat = np.gradient(trend) * 60
    out = np.zeros((n + 1, len(NAMES), 3))
    for i in range(a, b + 1):
        d = P[i] - hip[a] * np.array([1, 0, 1])
        out[i - a] = np.stack([d @ t - trend[i], d @ left, d[:, 1]], axis=1)
    toe, an = P[:, NAMES.index("tol"), 1], P[:, NAMES.index("anl"), 1]
    con = {}
    for s in "lr":
        toe, an = P[:, NAMES.index("to" + s), 1], P[:, NAMES.index("an" + s), 1]
        con[s] = ((toe < 0.045) & (an < np.percentile(an, 3) + 0.07))[a:b + 1]
    return out, np.maximum(nat[a:b + 1], slowest), con


def build(name):
    c = CLIPS[name]
    parts = [part(*p, steady=c["loop"], slowest=c.get("floor", 0.5)) for p in c["parts"]]
    nxt = [parts[(i + 1) % len(parts)][0][0] for i in range(len(parts))]            # the pose each part must end on
    if not c["loop"]:
        nxt[-1] = part(*CLIPS[c["into"]]["parts"][0], steady=True)[0][0] if c.get("into") else parts[-1][0][-1]
    pos, nat, con = [], [], {"l": [], "r": []}
    for (P, v, k), goal in zip(parts, nxt):
        n = len(P) - 1
        ramp = np.linspace(0, 1, n + 1) if c["loop"] else np.clip((np.arange(n + 1) - (n - 18)) / 18, 0, 1)   # a loop's parts are eased over their whole length
        P = P + (goal - P[n])[None] * (ramp * ramp * (3 - 2 * ramp))[:, None, None]
        pos += list(P[:n]); nat += list(v[:n]); con["l"] += list(k["l"][:n]); con["r"] += list(k["r"][:n])
    out = dict(name=name, fps=60, loop=c["loop"], joints=NAMES, frames=len(pos), speed=round(float(np.mean(nat)), 3),
               arm=c.get("arm"), nat=[round(float(x), 3) for x in nat], contact={s: [int(x) for x in con[s]] for s in "lr"},
               pos=[[[round(float(x), 4) for x in j] for j in f] for f in pos],
               source=", ".join("%s.amc frames %d-%d" % (p[1], p[2], p[3]) for p in c["parts"]) + ", Carnegie Mellon motion capture database (mocap.cs.cmu.edu)")
    path = "%s/play/clips/real_%s.json" % (HERE, name)
    json.dump(out, open(path, "w", encoding="utf-8", newline="\n"), separators=(",", ":"))
    print("%-6s %3d frames, %.2f s, speed %.2f to %.2f m/s, %d bytes" % (name, len(pos), len(pos) / 60, min(nat), max(nat), os.path.getsize(path)))


if __name__ == "__main__":
    for name in CLIPS:
        build(name)
