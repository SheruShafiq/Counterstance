"""Proof A6: clips for Vee taken straight from a real person's capture (Carnegie Mellon's database).

  python tools/real_clip.py            writes play/clips/real_<name>.json for every clip listed below

The first run clip (mocap_clip.py) took only directions from a jog, drove a physical body through them and was then played a
third too fast: a jog's bounce at a run's speed, a sword arm held still. Here nothing is driven or sped up. Each clip is a
stretch of real takes, cut on a foot coming down, with every joint's place kept as captured (scaled to her leg length). The
page (play/realclip.js) fits her own skeleton to those places when it loads.

What is written, per frame: where each joint is about a point that travels evenly with her (forward, to her left, up), so
the hips keep their own surge and sway; the speed that goes with that frame (her feet stand still on the ground when she is
moved at it); and whether each foot is down.

Three kinds of clip:
  a stretch of a take (the run, the start, the stop, the sprint);
  a jump: a stretch with the moments he leaves the ground and comes down marked, and his own rise taken out of the frames
    between (the game lifts her; a game's jump is three times a man's);
  a held pose: one frame of a take (the dash), or a pose written here as joint places (the knee slide: nobody in the library
    does one).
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
    "walk": dict(loop=True, parts=[("16", "16_21", 38, 95), ("16", "16_21", 95, 152)], arm=0.3),   # two strides of a brisk walk, 1.6 m/s: the man she fights comes at her on these
    "sprint": dict(loop=True, parts=[("127", "127_08", 23, 62)], arm=0.6),                # the fastest stride in the library: a man driving up to 4.9 m/s
    # a high jump from a stand: he sinks (deepest at "deep"), drives up, leaves the ground, comes down, soaks it up, stands
    "jump": dict(loop=False, parts=[("16", "16_03", 56, 160)], floor=0.0, arm=0.5, air=(91, 126), marks=dict(deep=76, apex=108)),
    # a running jump over something: the last step, the drive off one foot, knees drawn up at the top, legs let down, and running on.
    # Its flight is used for every jump of hers: a jump straight up from a stand is a stiff pencil in the air, in him as much as in her.
    "air": dict(loop=False, parts=[("127", "127_25", 22, 100)], floor=0.0, arm=0.4, air=(30, 67), marks=dict(apex=48, open=55)),   # open: out of the fold, legs coming down, not yet reaching for the floor
    "dash": dict(loop=True, parts=[("127", "127_08", 36, 37)], arm=0.25, hold=True,       # one moment of that stride, held: the back leg long, the front thigh up
                 carry=dict(up=[-0.45, -0.25, -0.86], lo=[-0.55, -0.25, -0.80]), blade=[-0.90, -0.20, 0.38]),
    # Clyde (2026-11-19). His own gaits, his arms not the runner's: both hands stay on the gun (carry, carry_l: upper arm and forearm
    # from his chest), and the gun keeps to the way he is going more than to his chest (steady), as a weight does.
    # A jog, two different strides, 2.6 m/s: he does not walk and he does not run.
    # (2026-11-20: he carries it across his right shoulder, as the concept the user chose has him; his left arm is the runner's.)
    # (2026-11-20, the user of the jog he had: "doesn't convey the weight at all, there's no style or personality to it". Now two
    # strides of a real walk, and the page makes them his (heavy, in realclip.js): each stride longer and wider with his feet
    # held to the ground where they land, his hips sunk and their own rise, fall and sway made larger, his back bent under it.)
    "c_walk": dict(loop=True, parts=[("16", "16_21", 38, 95), ("16", "16_21", 95, 152)], arm=0.0, steady=0.7,
                   # (the same day, of the slab across his shoulder: "Idk if carrying such a thing over your shoulder even makes
                   # sense, there's no style to his wield"; and "His legs are wonky". Now he drags it: his arm back and down, its
                   # far edge on the ground behind him. The strides are stretched less and the knees point the way he goes.)
                   carry=dict(up=[-0.42, -0.22, -0.88], lo=[-0.66, -0.12, -0.74]), blade=[-0.95, -0.08, -0.30],
                   heavy=dict(stride=1.2, wide=0.05, bob=1.4, sway=1.5, sink=0.05, lean=0.34, arm=0.3)),
    # Behind the gun stood up: two strides of a slow walk, 1.0 m/s, his arms out on its back
    "c_shuffle": dict(loop=True, parts=[("16", "16_15", 36, 162)], arm=0.0, steady=0.8,
                      carry=dict(up=[0.62, -0.12, -0.77], lo=[0.97, 0.10, 0.22]), carry_l=dict(up=[0.62, 0.12, -0.77], lo=[0.97, -0.10, 0.22]), blade=[0.20, 0.0, -0.98]),
}
UP = np.array([0.0, 1.0, 0.0])


def part(sub, take, a, b, steady, slowest=0.5, air=None):
    Q, lens, dirs = R.read_all("%s/mocap/cmu%s/%s.asf" % (HERE, sub, sub), "%s/mocap/cmu%s/%s.amc" % (HERE, sub, take))
    k = LEG / (lens["lfemur"] + lens["ltibia"])
    P = np.stack([Q[J[n]] for n in NAMES], axis=1) * k
    floor = np.percentile(np.minimum(P[:, NAMES.index("tol"), 1], P[:, NAMES.index("tor"), 1]), 2)
    P[:, :, 1] -= floor
    n = b - a
    hip = P[:, 0]
    t = hip[b] - hip[a]
    t[1] = 0
    if np.linalg.norm(t) < 0.5:                                      # he hardly travels (a jump on the spot): forward is the way his hips face
        t = np.cross(P[a, NAMES.index("hpl")] - P[a, NAMES.index("hpr")], UP)
        t[1] = 0
    t /= np.linalg.norm(t)
    left = np.cross(UP, t)
    along = (hip - hip[a]) @ t
    if steady:
        trend = along[a] + (along[b] - along[a]) * (np.arange(len(along)) - a) / max(n, 1)
    else:                                                            # she is gathering speed: the travelling point gathers it with her
        trend = R.smooth(along, 31)
    nat = np.gradient(trend) * 60
    rise = np.zeros(len(P))
    if air:                                                          # his own rise, taken out: the game lifts her
        i0, i1 = air
        base = hip[i0, 1] + (hip[i1, 1] - hip[i0, 1]) * (np.arange(i0, i1 + 1) - i0) / (i1 - i0)
        rise[i0:i1 + 1] = hip[i0:i1 + 1, 1] - base
    out = np.zeros((n + 1, len(NAMES), 3))
    for i in range(a, b + 1):
        d = P[i] - hip[a] * np.array([1, 0, 1])
        out[i - a] = np.stack([d @ t - trend[i], d @ left, d[:, 1] - rise[i]], axis=1)
    con = {}
    for s in "lr":
        toe, an = P[:, NAMES.index("to" + s), 1], P[:, NAMES.index("an" + s), 1]
        con[s] = ((toe < 0.045) & (an < np.percentile(an, 3) + 0.07))[a:b + 1]
    return out, np.maximum(nat[a:b + 1], slowest), con, R.rest_tilt(lens, dirs)


def write(name, c, pos, nat, con, source, marks=None, tilt=None):
    out = dict(name=name, fps=60, loop=c["loop"], joints=NAMES, frames=len(pos), speed=round(float(np.mean(nat)), 3),
               arm=c.get("arm"), heavy=c.get("heavy"), carry=c.get("carry"), carry_l=c.get("carry_l"), steady=c.get("steady"), blade=c.get("blade"), marks=marks or {}, tilt=tilt,
               nat=[round(float(x), 3) for x in nat], contact={s: [int(x) for x in con[s]] for s in "lr"},
               pos=[[[round(float(x), 4) for x in j] for j in f] for f in pos], source=source)
    path = "%s/play/clips/real_%s.json" % (HERE, name)
    json.dump(out, open(path, "w", encoding="utf-8", newline="\n"), separators=(",", ":"))
    print("%-6s %3d frames, %.2f s, speed %.2f to %.2f m/s, %d bytes %s" % (name, len(pos), len(pos) / 60, min(nat), max(nat), os.path.getsize(path), marks or ""))


def build(name):
    c = CLIPS[name]
    parts = [part(*p, steady=c["loop"], slowest=c.get("floor", 0.5), air=c.get("air")) for p in c["parts"]]
    nxt = [parts[(i + 1) % len(parts)][0][0] for i in range(len(parts))]            # the pose each part must end on
    if not c["loop"]:
        nxt[-1] = part(*CLIPS[c["into"]]["parts"][0], steady=True)[0][0] if c.get("into") else parts[-1][0][-1]
    if c.get("hold"):
        nxt = [p[0][-1] for p in parts]
    tilt = parts[0][3]
    pos, nat, con = [], [], {"l": [], "r": []}
    for (P, v, k, _), goal in zip(parts, nxt):
        n = len(P) - 1
        ramp = np.linspace(0, 1, n + 1) if c["loop"] else np.clip((np.arange(n + 1) - (n - 18)) / 18, 0, 1)   # a loop's parts are eased over their whole length
        P = P + (goal - P[n])[None] * (ramp * ramp * (3 - 2 * ramp))[:, None, None]
        pos += list(P[:n]); nat += list(v[:n]); con["l"] += list(k["l"][:n]); con["r"] += list(k["r"][:n])
    a = c["parts"][0][2]
    marks = {k: v - a for k, v in c.get("marks", {}).items()}
    if c.get("air"):
        marks.update(takeoff=c["air"][0] - a, land=c["air"][1] - a)
    write(name, c, pos, nat, con, ", ".join("%s.amc frames %d-%d" % (p[1], p[2], p[3]) for p in c["parts"]) + ", Carnegie Mellon motion capture database (mocap.cs.cmu.edu)", marks, tilt)


def slide():
    """The knee slide, written: nobody in the library does one. The user's own design (the old build's veemove.js): the right
    leg out ahead, toes up; the left folded under on its shin; hips low, leaning back; the free arm out; the blade's tip dragging."""
    h = np.array([0.0, 0.0, 0.30])                                    # (forward, to her left, up), metres; her hips
    p = dict(hip=h, lowb=h + [-0.05, 0, 0.09], upb=h + [-0.12, 0, 0.19], chest=h + [-0.19, 0, 0.28], neck=h + [-0.25, 0, 0.36])   # leaning well back
    p["nape"] = p["neck"] + [0.01, 0, 0.07]
    p["head"] = p["nape"] + [0.05, 0, 0.09]                           # her head is up: she looks where she slides
    p["shl"], p["shr"] = p["neck"] + [-0.06, 0.15, -0.03], p["neck"] + [0.05, -0.15, -0.03]     # her chest opens a little to her left
    p["ell"] = p["shl"] + [-0.06, 0.24, -0.03]
    p["wrl"] = p["ell"] + [0.02, 0.22, 0.05]                          # the free arm thrown out to her side, for balance
    p["elr"] = p["shr"] + [-0.05, -0.08, -0.24]
    p["wrr"] = p["elr"] + [-0.10, -0.06, -0.20]
    p["hpl"], p["hpr"] = h + [0, 0.085, -0.02], h + [0, -0.085, -0.02]
    p["knr"] = p["hpr"] + [0.33, -0.04, -0.05]
    p["anr"] = p["knr"] + [0.40, 0.0, -0.17]                          # the right leg out ahead, the knee a little up
    p["tor"] = p["anr"] + [0.07, 0, 0.09]                             # toes up
    p["tipr"] = p["tor"] + [0.03, 0, 0.05]
    p["knl"] = p["hpl"] + [0.29, 0.05, -0.21]                         # the left knee forward and down
    p["anl"] = p["knl"] + [-0.42, -0.06, -0.01]                       # its shin back along the floor, under her
    p["tol"] = p["anl"] + [-0.10, 0, -0.04]
    p["tipl"] = p["tol"] + [-0.05, 0, -0.01]
    pos = [[p[n] for n in NAMES]] * 2
    c = dict(loop=True, arm=0.0, carry=dict(up=[-0.12, -0.30, -0.95], lo=[-0.45, -0.22, -0.86]), blade=[-0.96, -0.26, -0.08])
    write("slide", c, pos, [1.0, 1.0], dict(l=[1, 1], r=[1, 1]), "written (tools/real_clip.py), after the old build's knee slide")


def guard(name, lean, low, hand_r, hand_l, blade, source):
    """A stance on her feet, written (nobody in the library holds a sword): left foot forward, knees bent, both hands low before her
    with the blade up. lean: how far her back leans back (metres at the neck); low: how far her hips are sunk."""
    h = np.array([0.0, 0.0, 0.88 - low])
    p = dict(hip=h, lowb=h + [-0.2 * lean, 0, 0.10], upb=h + [-0.5 * lean, 0, 0.21], chest=h + [-0.8 * lean, 0, 0.32], neck=h + [-lean, 0, 0.42])
    p["nape"] = p["neck"] + [0.005, 0, 0.07]
    p["head"] = p["nape"] + [0.025, 0, 0.10]                          # chin a little down: she is looking at him
    p["shl"], p["shr"] = p["neck"] + [-0.05, 0.15, -0.03], p["neck"] + [0.05, -0.15, -0.03]    # her sword shoulder comes forward
    wr, wl = np.array(hand_r, float), np.array(hand_l, float)
    p["elr"] = (p["shr"] + wr) / 2 + [-0.03, -0.07, -0.07]            # elbows down and a little out
    p["wrr"] = wr
    p["ell"] = (p["shl"] + wl) / 2 + [-0.03, 0.08, -0.07]
    p["wrl"] = wl
    p["hpl"], p["hpr"] = h + [0, 0.085, -0.02], h + [0, -0.085, -0.02]
    p["knl"] = p["hpl"] + [0.17, 0.03, -0.32 + 0.35 * low]            # the left foot forward
    p["anl"] = np.array([0.20, 0.12, 0.10])
    p["tol"] = p["anl"] + [0.13, 0.02, -0.07]
    p["tipl"] = p["tol"] + [0.05, 0.0, 0.0]
    p["knr"] = p["hpr"] + [0.03, -0.07, -0.35 + 0.35 * low]           # the right foot back and turned out
    p["anr"] = np.array([-0.20, -0.20, 0.11])
    p["tor"] = p["anr"] + [0.10, -0.08, -0.08]
    p["tipr"] = p["tor"] + [0.04, -0.03, 0.0]
    c = dict(loop=True, arm=1.0, blade=blade)
    write(name, c, [[p[n] for n in NAMES]] * 2, [1.0, 1.0], dict(l=[1, 1], r=[1, 1]), source)


if __name__ == "__main__":
    if len(sys.argv) > 1:                                            # only the clips named
        for name in sys.argv[1:]:
            build(name)
        raise SystemExit
    for name in CLIPS:
        build(name)
    slide()
    # The parry: the blade stood up before her left shoulder, where a cut from his right comes down (his cut is her own first cut).
    guard("parry", 0.02, 0.05, [0.31, -0.01, 1.20], [0.29, -0.03, 1.09], [0.14, 0.20, 0.97], "written (tools/real_clip.py): the parry, the blade stood up to meet his")
    # and the moment after the blades meet: knocked a little back and down, her blade turned aside over her left shoulder
    guard("deflect", 0.07, 0.09, [0.27, 0.07, 1.27], [0.25, 0.05, 1.16], [-0.14, 0.50, 0.85], "written (tools/real_clip.py): the parry landed, his blade turned aside")
