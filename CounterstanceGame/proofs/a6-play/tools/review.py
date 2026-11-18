"""Proof A6: Claude's eyes on motion, the reading half. Claude can read a still picture and a table, not a moving one, so this
turns motion into stills and numbers, and sets a real person's capture beside ours in the same views.

  python tools/review.py run  <ours.json> <skeleton.asf> <real_run.amc>          a steady run: strip, arcs, graphs, table
  python tools/review.py time <ours.json>                                         the whole stretch on one timeline, with faults
  python tools/review.py stop <ours.json> <skeleton.asf> <real_stop.amc>          a stop: ours beside a real sudden stop
  python tools/review.py mesh <name> <view> <first> <last> [every]                the page's own pictures of her, as one sheet
  python tools/review.py take <skeleton.asf> <real.amc> [first last every]        a real take on its own, to study before using it

<ours.json> is a recording made by play/review.js (out/review/<name>.json). Everything is written to out/review/.
The real capture is scaled to her leg length, nothing else. Left limbs are drawn blue, right limbs red.
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, "out", "review")
SCALE = (1.0 / 0.45) * 0.0254                                    # the capture files' length unit to metres
N = ["hip", "chest", "neck", "head", "shl", "ell", "wrl", "shr", "elr", "wrr", "hpl", "knl", "anl", "tol", "hpr", "knr", "anr", "tor"]
I = {n: i for i, n in enumerate(N)}
OURS = dict(hip="pelvis", chest="spine_03", neck="neck_01", head="head", shl="upperarm_l", ell="lowerarm_l", wrl="hand_l", shr="upperarm_r",
            elr="lowerarm_r", wrr="hand_r", hpl="thigh_l", knl="calf_l", anl="foot_l", tol="ball_l", hpr="thigh_r", knr="calf_r", anr="foot_r", tor="ball_r")
REAL = dict(hip="root", chest="thorax", neck="lowerneck", head="head", shl="lclavicle", ell="lhumerus", wrl="lradius", shr="rclavicle",
            elr="rhumerus", wrr="rradius", hpl="lhipjoint", knl="lfemur", anl="ltibia", tol="lfoot", hpr="rhipjoint", knr="rfemur", anr="rtibia", tor="rfoot")
BONES = [("hip", "chest", 0), ("chest", "neck", 0), ("neck", "head", 0), ("shl", "shr", 0), ("hpl", "hpr", 0),
         ("shl", "ell", 1), ("ell", "wrl", 1), ("hpl", "knl", 1), ("knl", "anl", 1), ("anl", "tol", 1),
         ("shr", "elr", 2), ("elr", "wrr", 2), ("hpr", "knr", 2), ("knr", "anr", 2), ("anr", "tor", 2)]
COL = [(40, 40, 40), (30, 110, 230), (225, 55, 45)]              # middle, her left, her right
UP = np.array([0.0, 1.0, 0.0])
try:
    FONT, SMALL = ImageFont.truetype("arial.ttf", 15), ImageFont.truetype("arial.ttf", 12)
except OSError:
    FONT = SMALL = ImageFont.load_default()


# --- reading -------------------------------------------------------------------------------------------------------------
def rot(axis, deg):
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return {"x": np.array([[1, 0, 0], [0, c, -s], [0, s, c]]), "y": np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]), "z": np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])}[axis]


def euler(x, y, z):
    return rot("z", z) @ rot("y", y) @ rot("x", x)


def read_all(asf, amc):
    """a capture from Carnegie Mellon's database: where every bone ends, 60 times a second, Y up, metres; and the bones' lengths"""
    bones, par, sec, cur = {}, {}, None, None
    for line in open(asf):
        t = line.split()
        if not t or t[0].startswith("#"):
            continue
        if t[0].startswith(":"):
            sec = t[0]
        elif sec == ":bonedata":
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
    takes, f = [], None
    for line in open(amc):
        t = line.split()
        if not t or t[0][0] in "#:":
            continue
        if len(t) == 1 and t[0].isdigit():
            f = {}
            takes.append(f)
        elif f is not None:
            f[t[0]] = list(map(float, t[1:]))
    out = {n: np.zeros((len(takes[::2]), 3)) for n in ["root"] + order}
    for fi, fr in enumerate(takes[::2]):                              # 120 a second to 60
        r = fr["root"]
        M, Q = {"root": euler(*r[3:6])}, {"root": np.array(r[0:3]) * SCALE}
        for n in order:
            b, a = bones[n], {"rx": 0.0, "ry": 0.0, "rz": 0.0}
            for k, v in zip(b["dof"], fr.get(n, [])):
                a[k] = v
            M[n] = M[par[n]] @ b["C"] @ euler(a["rx"], a["ry"], a["rz"]) @ b["C"].T
            Q[n] = Q[par[n]] + M[n] @ b["dir"] * b["len"] * SCALE
        for n in out:
            out[n][fi] = Q[n]
    return out, {n: b["len"] * SCALE for n, b in bones.items()}, {n: b["dir"] for n, b in bones.items()}


def rest_tilt(lens, dirs):
    """The capture puts the middle of his hip joints forward of straight down from the root of his hips, even standing straight.
    This is that angle (radians): the line from one to the other tells how far his hips are tipped only once it is taken off."""
    mid = dirs["lhipjoint"] * lens["lhipjoint"] + dirs["rhipjoint"] * lens["rhipjoint"]
    fwd = dirs["lfoot"] + dirs["rfoot"]
    fwd = np.array([fwd[0], 0.0, fwd[2]])
    return float(math.atan2(mid @ (fwd / np.linalg.norm(fwd)), -mid[1]))


def read_real(asf, amc):
    """the same, as the eighteen joints the review draws"""
    Q, lens, dirs = read_all(asf, amc)
    read_real.tilt = rest_tilt(lens, dirs)
    return np.stack([Q[REAL[n]] for n in N], axis=1)


def read_ours(path):
    rec = json.load(open(path))
    idx = [rec["joints"].index(OURS[n]) for n in N]
    return np.array([[f["j"][i] for i in idx] for f in rec["frames"]], dtype=float), rec


class Motion:
    """joint places through time, with what can be worked out from them"""

    def __init__(self, P, name, fps=60, tilt0=0.0):
        self.name, self.fps, self.n, self.tilt0 = name, fps, len(P), tilt0
        floor = np.percentile(np.minimum(P[:, I["tol"], 1], P[:, I["tor"], 1]), 2)
        P = P.copy()
        P[:, :, 1] -= floor                                           # heights are above the lowest the ball of a foot goes
        self.P = P
        self.leg = float(np.mean(np.linalg.norm(P[:, I["hpl"]] - P[:, I["knl"]], axis=1) + np.linalg.norm(P[:, I["knl"]] - P[:, I["anl"]], axis=1)))
        hip = P[:, I["hip"]]
        v = np.gradient(smooth(hip, 7), axis=0) * fps
        v[:, 1] = 0
        self.speed = np.linalg.norm(v, axis=1)
        left = P[:, I["hpl"]] - P[:, I["hpr"]]
        left[:, 1] = 0
        face = np.cross(unit(left), UP)                               # the way her hips face
        w = np.clip((self.speed - 0.3) / 0.5, 0, 1)[:, None]
        self.t = unit(smooth(unit(v + 1e-9) * w + face * (1 - w), 15))  # the way she is going (the way she faces, at a stand)
        self.l = np.cross(UP, self.t)
        self.contact = {}
        for s in "lr":
            toe, an = P[:, I["to" + s], 1], P[:, I["an" + s], 1]
            c = (toe < 0.045) & (an < np.percentile(an, 3) + 0.07)
            for i in range(1, self.n - 1):                             # no one-frame flickers
                if c[i - 1] == c[i + 1] != c[i]:
                    c[i] = c[i - 1]
            self.contact[s] = c

    def rel(self, joint, a=None, b=None):
        """a joint's place from the hips: forward, to her left, up"""
        sl = slice(a, b)
        d = self.P[sl, I[joint]] - self.P[sl, I["hip"]]
        return np.stack([np.einsum("ij,ij->i", d, self.t[sl]), np.einsum("ij,ij->i", d, self.l[sl]), d[:, 1]], axis=1)

    def scaled(self, leg):
        k = leg / self.leg
        return Motion(self.P * k, self.name, self.fps, self.tilt0)

    def starts(self, s):
        c = self.contact[s]
        return [i for i in range(1, self.n) if c[i] and not c[i - 1]]

    def strides(self, foot="l"):
        """one foot down to the same foot down again, at a steady run"""
        st = self.starts(foot)
        out = [(a, b) for a, b in zip(st, st[1:]) if 12 < b - a < 80]
        if not out:
            return []
        top = max(float(np.mean(self.speed[a:b])) for a, b in out)
        return [(a, b) for a, b in out if np.mean(self.speed[a:b]) > 0.9 * top]


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def smooth(x, n):
    if n < 2 or len(x) < n:
        return x
    k = np.ones(n) / n
    pad = n // 2
    y = np.concatenate([np.repeat(x[:1], pad, axis=0), x, np.repeat(x[-1:], pad, axis=0)])
    return np.stack([np.convolve(y[:, i], k, mode="valid") for i in range(x.shape[1])], axis=1) if x.ndim == 2 else np.convolve(y, k, mode="valid")


def ang(a, b):
    return np.degrees(np.arccos(np.clip(np.einsum("ij,ij->i", unit(a), unit(b)), -1, 1)))


# --- curves over one stride -------------------------------------------------------------------------------------------------
def curves(m, a, b):
    P, sl = m.P, slice(a, b)
    hip = P[sl, I["hip"]]
    t, lf = unit(np.array([hip[-1, 0] - hip[0, 0], 0, hip[-1, 2] - hip[0, 2]])), None
    lf = np.cross(UP, t)
    along = (hip - hip[0]) @ t
    side = (hip - hip[0]) @ lf
    c = {"hip height (cm)": hip[:, 1] * 100, "hip side to side (cm)": (side - np.linspace(side[0], side[-1], len(side))) * 100}

    def yaw(jl, jr):
        d = P[sl, I[jl]] - P[sl, I[jr]]
        return np.degrees(np.arctan2(-(d @ t), d @ lf))                # 0: square to the way she goes; +: her left side back

    def roll(jl, jr):
        d = P[sl, I[jl]] - P[sl, I[jr]]
        return np.degrees(np.arcsin(d[:, 1] / np.linalg.norm(d, axis=1)))
    c["hips turn (deg)"], c["shoulders turn (deg)"] = yaw("hpl", "hpr"), yaw("shl", "shr")
    c["shoulders against hips (deg)"] = c["shoulders turn (deg)"] - c["hips turn (deg)"]
    c["hips tilt (deg)"], c["shoulders tilt (deg)"] = roll("hpl", "hpr"), roll("shl", "shr")
    sp = P[sl, I["neck"]] - hip
    c["lean forward (deg)"] = np.degrees(np.arctan2(sp @ t, sp[:, 1]))
    hp = hip - (P[sl, I["hpl"]] + P[sl, I["hpr"]]) / 2                  # from between the hip joints up to the root of the hips
    c["hips tipped forward (deg)"] = np.degrees(np.arctan2(hp @ t, hp[:, 1]) + m.tilt0)
    low = P[sl, I["chest"]] - hip
    c["hollow of the back (deg): chest's lean less hips' tip"] = np.degrees(np.arctan2(low @ t, low[:, 1])) - c["hips tipped forward (deg)"]
    for s, nm in (("l", "left"), ("r", "right")):
        ua = P[sl, I["el" + s]] - P[sl, I["sh" + s]]
        c[nm + " upper arm, forward of down (deg)"] = np.degrees(np.arctan2(ua @ t, -ua[:, 1]))
        c[nm + " elbow bend (deg)"] = 180 - ang(P[sl, I["sh" + s]] - P[sl, I["el" + s]], P[sl, I["wr" + s]] - P[sl, I["el" + s]])
        c[nm + " knee bend (deg)"] = 180 - ang(P[sl, I["hp" + s]] - P[sl, I["kn" + s]], P[sl, I["an" + s]] - P[sl, I["kn" + s]])
        th = P[sl, I["kn" + s]] - P[sl, I["hp" + s]]
        c[nm + " thigh, forward of down (deg)"] = np.degrees(np.arctan2(th @ t, -th[:, 1]))
        c[nm + " ankle height (cm)"] = P[sl, I["an" + s], 1] * 100
        toe = P[a:b + 1, I["to" + s]]
        g = np.linalg.norm(np.diff(toe[:, [0, 2]], axis=0), axis=1) * m.fps
        c[nm + " foot, speed over the ground (m/s)"] = g[: b - a] if len(g) >= b - a else np.append(g, g[-1])
    c["head height (cm)"] = P[sl, I["head"], 1] * 100
    return c, along


def measure(m, a, b):
    c, along = curves(m, a, b)
    n, T = b - a, (b - a) / m.fps
    rng = lambda k: float(np.max(c[k]) - np.min(c[k]))
    d = {"speed (m/s)": along[-1] / T * n / (n - 1) if n > 1 else 0, "stride length (m)": along[-1] * n / (n - 1), "stride time (s)": T, "steps a minute": 120 / T}
    d["stride length, in leg lengths"] = d["stride length (m)"] / m.leg
    cl, cr = m.contact["l"][a:b], m.contact["r"][a:b]
    d["foot on the ground, share of the stride"] = float((cl.mean() + cr.mean()) / 2)
    d["both feet in the air, share of the stride"] = float((~cl & ~cr).mean())
    d["hips rise and fall (cm)"], d["hips side to side (cm)"] = rng("hip height (cm)"), rng("hip side to side (cm)")
    d["head rise and fall (cm)"] = rng("head height (cm)")
    for k in ("hips turn (deg)", "shoulders turn (deg)", "shoulders against hips (deg)", "hips tilt (deg)", "shoulders tilt (deg)"):
        d[k.replace(" (deg)", ", range (deg)")] = rng(k)
    d["lean forward, mean (deg)"], d["lean forward, range (deg)"] = float(np.mean(c["lean forward (deg)"])), rng("lean forward (deg)")
    d["hips tipped forward, mean (deg)"] = float(np.mean(c["hips tipped forward (deg)"]))
    d["chest's lean less hips' tip, mean (deg): below 0 her back is hollowed, her seat out"] = float(np.mean(c["hollow of the back (deg): chest's lean less hips' tip"]))
    for nm in ("left", "right"):
        d[nm + " arm swing (deg)"] = rng(nm + " upper arm, forward of down (deg)")
        d[nm + " elbow bend, mean (deg)"] = float(np.mean(c[nm + " elbow bend (deg)"]))
        d[nm + " elbow bend, range (deg)"] = rng(nm + " elbow bend (deg)")
        d[nm + " knee bend, most (deg)"] = float(np.max(c[nm + " knee bend (deg)"]))
        d[nm + " thigh swing (deg)"] = rng(nm + " thigh, forward of down (deg)")
        d[nm + " ankle, highest (cm)"] = float(np.max(c[nm + " ankle height (cm)"]))
        con = m.contact[nm[0]][a:b]
        g = c[nm + " foot, speed over the ground (m/s)"]
        d[nm + " foot slides while planted (cm)"] = float(np.sum(g[con]) / m.fps * 100) if con.any() else 0.0
    hz = smooth(m.P[:, I["hip"], 1], 5)
    acc = np.gradient(np.gradient(hz) * m.fps) * m.fps
    air = ~m.contact["l"][a:b] & ~m.contact["r"][a:b]
    d["hips' fall while in the air (g, a real body: -1)"] = float(np.mean(acc[a:b][air]) / 9.81) if air.sum() > 2 else float("nan")
    d["hips' hardest push up (g)"] = float(np.max(acc[a:b]) / 9.81)
    return d


# --- drawing ---------------------------------------------------------------------------------------------------------------
def figure(dr, pts2, ox, oy, k, width=3):
    """one stick figure; pts2: joint -> (x across, y up) in metres"""
    for a, b, c in sorted(BONES, key=lambda x: x[2] == 1):               # her near side last
        dr.line([ox + pts2[a][0] * k, oy - pts2[a][1] * k, ox + pts2[b][0] * k, oy - pts2[b][1] * k], fill=COL[c], width=width)
    hx, hy = ox + pts2["head"][0] * k, oy - pts2["head"][1] * k
    dr.ellipse([hx - 0.09 * k, hy - 0.2 * k, hx + 0.09 * k, hy - 0.02 * k], outline=COL[0], width=2)


def pose2(m, i, view, origin=None):
    """joint -> 2D for one frame. side: seen from her right (forward to the right). front: seen from in front of her."""
    o = m.P[i, I["hip"]] * np.array([1, 0, 1]) if origin is None else origin
    out = {}
    for n in N:
        d = m.P[i, I[n]] - o
        out[n] = ((d @ m.t[i]) if view == "side" else (d @ m.l[i]), d[1])
    return out


def plot(dr, box, series, title, marks=None, shade=None):
    """series: [(ys, colour, dashed)], each drawn across the box's width"""
    x0, y0, x1, y1 = box
    dr.rectangle(box, outline=(170, 170, 170))
    vals = np.concatenate([np.asarray(s[0], float)[np.isfinite(s[0])] for s in series if len(s[0])] or [np.zeros(1)])
    lo, hi = float(vals.min()), float(vals.max())
    if hi - lo < 1e-6:
        lo, hi = lo - 1, hi + 1
    pad = (hi - lo) * 0.08
    lo, hi = lo - pad, hi + pad
    Y = lambda v: y1 - (v - lo) / (hi - lo) * (y1 - y0)
    for sh in shade or []:
        dr.rectangle([x0 + sh[0] * (x1 - x0), y0 + 1, x0 + sh[1] * (x1 - x0), y1 - 1], fill=sh[2])
    if lo < 0 < hi:
        dr.line([x0, Y(0), x1, Y(0)], fill=(200, 200, 200))
    for mk in marks or []:
        dr.line([x0 + mk * (x1 - x0), y0, x0 + mk * (x1 - x0), y1], fill=(120, 200, 120))
    for ys, col, dashed in series:
        ys = np.asarray(ys, float)
        if len(ys) < 2:
            continue
        pts = [(x0 + i / (len(ys) - 1) * (x1 - x0), Y(v)) for i, v in enumerate(ys)]
        for i in range(len(pts) - 1):
            if (not dashed or i % 2 == 0) and np.isfinite(ys[i]) and np.isfinite(ys[i + 1]):
                dr.line([pts[i], pts[i + 1]], fill=col, width=2)
    dr.text((x0 + 4, y0 + 2), title, fill=(0, 0, 0), font=SMALL)
    dr.text((x1 - 46, y0 + 2), "%.3g" % hi, fill=(110, 110, 110), font=SMALL)
    dr.text((x1 - 46, y1 - 15), "%.3g" % lo, fill=(110, 110, 110), font=SMALL)


OC, RC = (230, 120, 20), (40, 90, 200)                              # ours, the real one


def cmd_run(ours_path, asf, amc):
    P, rec = read_ours(ours_path)
    o = Motion(P, "ours")
    rr = read_real(asf, amc)
    r = Motion(rr, "real", tilt0=read_real.tilt).scaled(o.leg)
    foot = "l" if len(r.strides("l")) >= len(r.strides("r")) else "r"        # whichever foot the real take holds whole strides of
    so, sr = o.strides(foot), r.strides(foot)
    if not so or not sr:
        sys.exit("no steady strides found: ours %d, real %d" % (len(so), len(sr)))
    tag = os.path.splitext(os.path.basename(ours_path))[0] + "_vs_" + os.path.splitext(os.path.basename(amc))[0]
    # 1. the strip: one stride, sixteen moments, ours above the real one, from the side and from the front
    K, CW, CH, cols = 150, 150, 300, 16
    im = Image.new("RGB", (cols * CW + 90, CH * 4 + 30), "white")
    dr = ImageDraw.Draw(im)
    for row, (m, st, view) in enumerate([(o, so[len(so) // 2], "side"), (r, sr[len(sr) // 2], "side"), (o, so[len(so) // 2], "front"), (r, sr[len(sr) // 2], "front")]):
        y = row * CH + CH - 20
        dr.line([90, y, im.width, y], fill=(190, 190, 190))
        dr.text((6, row * CH + 120), "%s\n%s" % (m.name.upper(), view), fill=OC if m is o else RC, font=FONT)
        for c in range(cols):
            i = int(round(st[0] + (st[1] - st[0]) * c / cols))
            figure(dr, pose2(m, i, view), 90 + c * CW + CW // 2, y, K)
            if m.contact["l"][i]:
                dr.rectangle([90 + c * CW + 20, y + 4, 90 + c * CW + 60, y + 9], fill=COL[1])
            if m.contact["r"][i]:
                dr.rectangle([90 + c * CW + 90, y + 4, 90 + c * CW + 130, y + 9], fill=COL[2])
    dr.text((90, im.height - 22), "One stride, one foot down to the same foot down again, 16 moments. Bars under a figure: that foot is on the ground (blue her left, red her right).", fill=(0, 0, 0), font=SMALL)
    im.save(os.path.join(OUT, "strip_%s.png" % tag))
    # 2. arcs: the paths of hands, elbows, knees, feet and head about the hips, every frame a dot
    K2, W = 300, 420
    im = Image.new("RGB", (W * 4 + 20, 2 * 560 + 30), "white")
    dr = ImageDraw.Draw(im)
    for row, (m, sts) in enumerate([(o, so), (r, sr)]):
        a, b = sts[0][0], sts[-1][1]
        dr.text((8, row * 560 + 6), "%s: paths about the hips over %d strides, a dot every 1/60 s (even dots = even speed)" % (m.name.upper(), len(sts)), fill=OC if m is o else RC, font=FONT)
        for col, (title, ax) in enumerate([("from her right side", (0, 2)), ("from in front", (1, 2)), ("from above (forward is up)", (1, 0))]):
            ox, oy = col * W + W // 2 + (80 if col == 2 else 0), row * 560 + (330 if col < 2 else 300)
            dr.text((col * W + 10 + (80 if col == 2 else 0), row * 560 + 30), title, fill=(90, 90, 90), font=SMALL)
            dr.line([ox - 8, oy, ox + 8, oy], fill=(0, 0, 0)); dr.line([ox, oy - 8, ox, oy + 8], fill=(0, 0, 0))
            for j, colr in (("wrl", COL[1]), ("ell", (120, 170, 240)), ("anl", COL[1]), ("knl", (120, 170, 240)), ("wrr", COL[2]), ("elr", (240, 150, 140)), ("anr", COL[2]), ("knr", (240, 150, 140)), ("head", COL[0])):
                q = m.rel(j, a, b)
                pts = [(ox + p[ax[0]] * K2 * (1 if col != 2 else 1), oy - p[ax[1]] * K2) for p in q]
                dr.line(pts, fill=colr, width=1)
                for p in pts:
                    dr.ellipse([p[0] - 2, p[1] - 2, p[0] + 2, p[1] + 2], fill=colr)
    im.save(os.path.join(OUT, "arcs_%s.png" % tag))
    # 3. graphs: every curve over one stride, ours (orange) and the real one (blue, dashed)
    co, _ = curves(o, *so[len(so) // 2])
    cr, _ = curves(r, *sr[len(sr) // 2])
    keys = list(co)
    GW, GH, per = 400, 150, 4
    im = Image.new("RGB", (per * GW + 10, math.ceil(len(keys) / per) * GH + 30), "white")
    dr = ImageDraw.Draw(im)
    for i, k in enumerate(keys):
        box = [5 + (i % per) * GW, 5 + (i // per) * GH, (i % per + 1) * GW - 2, (i // per + 1) * GH - 2]
        plot(dr, box, [(cr[k], RC, True), (co[k], OC, False)], k)
    dr.text((8, im.height - 22), "One stride (left foot down to left foot down), left to right. Orange: ours. Blue, broken: the real run.", fill=(0, 0, 0), font=SMALL)
    im.save(os.path.join(OUT, "graphs_%s.png" % tag))
    # 4. the table
    mo, mr = [measure(o, a, b) for a, b in so], [measure(r, a, b) for a, b in sr]
    lines = ["# %s: a steady run, ours beside a real one" % tag, "", "Ours: %d strides. Real (%s, scaled to her legs, %.2f m): %d strides." % (len(so), os.path.basename(amc), o.leg, len(sr)), "",
             "| | ours | real | ours / real | ours, stride to stride | real, stride to stride |", "|---|---|---|---|---|---|"]
    for k in mo[0]:
        a, b = np.array([x[k] for x in mo]), np.array([x[k] for x in mr])
        am, bm = np.nanmean(a), np.nanmean(b)
        lines.append("| %s | %.2f | %.2f | %s | %.2f | %.2f |" % (k, am, bm, ("%.2f" % (am / bm)) if abs(bm) > 1e-6 else "", np.nanstd(a), np.nanstd(b)))
    open(os.path.join(OUT, "table_%s.md" % tag), "w", encoding="utf-8", newline="\n").write("\n".join(lines) + "\n")
    print("\n".join(lines))


def cmd_time(ours_path):
    P, rec = read_ours(ours_path)
    o = Motion(P, "ours")
    fr, n = rec["frames"], len(rec["frames"])
    tag = os.path.splitext(os.path.basename(ours_path))[0]
    rows = []
    gl = np.linalg.norm(np.gradient(o.P[:, I["tol"]][:, [0, 2]], axis=0), axis=1) * 60
    gr = np.linalg.norm(np.gradient(o.P[:, I["tor"]][:, [0, 2]], axis=0), axis=1) * 60
    lean = o.P[:, I["neck"]] - o.P[:, I["hip"]]
    rows.append(("speed (m/s)", [(o.speed, OC, False)]))
    rows.append(("hip height (cm)", [(o.P[:, I["hip"], 1] * 100, OC, False)]))
    rows.append(("left foot (blue) and right foot (red): speed over the ground while planted (m/s): should be 0", [(np.where(o.contact["l"], gl, np.nan), COL[1], False), (np.where(o.contact["r"], gr, np.nan), COL[2], False)]))
    rows.append(("ankle heights (cm)", [(o.P[:, I["anl"], 1] * 100, COL[1], False), (o.P[:, I["anr"], 1] * 100, COL[2], False)]))
    rows.append(("lean forward (deg, orange) and to her left (deg, grey)", [(np.degrees(np.arctan2(np.einsum("ij,ij->i", lean, o.t), lean[:, 1])), OC, False), (np.degrees(np.arctan2(np.einsum("ij,ij->i", lean, o.l), lean[:, 1])), (120, 120, 120), False)]))
    d = o.P[:, I["shl"]] - o.P[:, I["shr"]]
    h = o.P[:, I["hpl"]] - o.P[:, I["hpr"]]
    tw = np.degrees(np.arctan2(-np.einsum("ij,ij->i", d, o.t), np.einsum("ij,ij->i", d, o.l))) - np.degrees(np.arctan2(-np.einsum("ij,ij->i", h, o.t), np.einsum("ij,ij->i", h, o.l)))
    rows.append(("shoulders turned against hips (deg)", [((tw + 180) % 360 - 180, OC, False)]))
    rows.append(("arm in her chest (cm, over 1.8 is a fault)", [(np.array([f["deep"] for f in fr]) * 100, (200, 0, 0), False)]))
    jump = np.zeros(n)
    for j in ("wrl", "wrr", "ell", "elr", "knl", "knr", "head"):
        q = o.rel(j)
        acc = np.linalg.norm(np.gradient(np.gradient(q, axis=0), axis=0), axis=1) * 3600
        jump = np.maximum(jump, acc)
    rows.append(("hardest change of speed of any joint about the hips (m/s2): spikes are pops", [(jump, (150, 0, 150), False)]))
    GH, Wd = 120, 1500
    im = Image.new("RGB", (Wd, len(rows) * GH + 60), "white")
    dr = ImageDraw.Draw(im)
    marks = [m["at"] / n for m in rec["marks"]]
    states, shade, last = [f["st"] for f in fr], [], 0
    tint = {"idle": (245, 245, 245), "run": (255, 250, 235), "stop": (235, 245, 255), "slash1": (255, 235, 235), "slash2": (255, 225, 225), "kill": (240, 230, 255), "backstep": (235, 255, 240)}
    for i in range(1, n + 1):
        if i == n or states[i] != states[last]:
            shade.append((last / n, i / n, tint.get(states[last], (250, 250, 250)), states[last]))
            last = i
    for i, (title, series) in enumerate(rows):
        plot(dr, [5, 30 + i * GH, Wd - 5, 30 + (i + 1) * GH - 4], series, title, marks=marks, shade=[s[:3] for s in shade])
    for s in shade:
        dr.text((8 + s[0] * (Wd - 10), 8), s[3], fill=(0, 0, 0), font=SMALL)
    dr.text((8, im.height - 24), "%s: %.1f s, left to right. Green lines: the keys change (%s). Tints: what she is doing." % (tag, n / 60, "; ".join("+".join(m["held"] + m["press"]) or "none" for m in rec["marks"])), fill=(0, 0, 0), font=SMALL)
    im.save(os.path.join(OUT, "time_%s.png" % tag))
    # what the numbers alone say
    out = []
    for s, g in (("left", gl), ("right", gr)):
        c = o.contact[s[0]]
        moving = c & (o.speed > 1.0)
        if moving.any():
            out.append("%s foot, planted while she runs: slides at %.2f m/s on average, %.2f at worst" % (s, np.nanmean(g[moving]), np.nanmax(g[moving])))
    deep = np.array([f["deep"] for f in fr])
    out.append("arm in chest: worst %.1f cm; %d frames over 1.8 cm" % (deep.max() * 100, int((deep > 0.018).sum())))
    top = np.argsort(jump)[::-1][:6]
    out.append("biggest pops (frame: m/s2, doing): " + ", ".join("%d: %.0f %s" % (i, jump[i], states[i]) for i in sorted(top)))
    for k, m in enumerate(rec["marks"]):
        a, b = m["at"], rec["marks"][k + 1]["at"] if k + 1 < len(rec["marks"]) else n
        seg = np.array([math.hypot(f["v"][0], f["v"][2]) for f in fr[a:b]])     # the speed the game moves her at
        if m["held"] and seg.max() > 1:
            top_v = seg.max()
            t50, t90 = int(np.argmax(seg > 0.5 * top_v)), int(np.argmax(seg > 0.9 * top_v))
            out.append("keys %s at frame %d: half speed after %.2f s, nine tenths after %.2f s (top %.2f m/s)" % ("+".join(m["held"]), a, t50 / 60, t90 / 60, top_v))
        elif not m["held"] and seg[0] > 1:
            still = int(np.argmax(seg < 0.2)) if (seg < 0.2).any() else len(seg)
            dist = float(np.sum(seg[:still]) / 60)
            out.append("keys released at frame %d from %.2f m/s: still after %.2f s and %.2f m" % (a, seg[0], still / 60, dist))
    open(os.path.join(OUT, "time_%s.txt" % tag), "w", encoding="utf-8", newline="\n").write("\n".join(out) + "\n")
    print("\n".join(out))


def cmd_stop(ours_path, asf, amc):
    P, rec = read_ours(ours_path)
    o = Motion(P, "ours")
    r = Motion(read_real(asf, amc), "real").scaled(o.leg)
    rel = [m["at"] for m in rec["marks"] if not m["held"] and m["at"] > 0 and o.speed[m["at"]] > 1][0]   # ours: the keys let go at a run
    pk = r.speed.max()
    onset = int(np.max(np.nonzero(r.speed > 0.9 * pk)[0]))               # the real one: the last moment at nearly full speed
    tag = os.path.splitext(os.path.basename(ours_path))[0] + "_vs_" + os.path.splitext(os.path.basename(amc))[0]
    K, step, cols = 105, 4, 18
    im = Image.new("RGB", (1900, 2 * 330 + 300), "white")
    dr = ImageDraw.Draw(im)
    for row, (m, at) in enumerate([(o, rel), (r, onset)]):
        y = row * 330 + 300
        dr.line([0, y, im.width, y], fill=(190, 190, 190))
        t0 = m.t[max(0, at - 5)]
        origin = m.P[at, I["hip"]] * np.array([1, 0, 1])
        dr.text((8, row * 330 + 8), "%s: a stop from %.1f m/s, a figure every %d/60 s. Under them, to scale: her hips (grey dots, one a frame) and where each planted foot is (blue left, red right; a smear is a sliding foot)" % (m.name.upper(), m.speed[at], step), fill=OC if m is o else RC, font=FONT)
        for c in range(cols):
            i = at - 2 * step + c * step
            if i < 0 or i >= m.n:
                continue
            figure(dr, pose2(m, i, "side"), 110 + c * 100, y - 40, K, width=2)
            dr.text((95 + c * 100, y - 36), "%+.2fs" % ((i - at) / 60), fill=(120, 120, 120), font=SMALL)
        for i in range(max(0, at - 2 * step), min(m.n, at - 2 * step + cols * step)):          # the ground she covers, to scale (300 px a metre)
            x = 110 + float((m.P[i, I["hip"]] - origin) @ t0) * 300 + 2 * step * 0
            dr.ellipse([x - 2, y - 14, x + 2, y - 10], fill=(60, 60, 60))
            for s_, yy, cl in (("l", y - 6, COL[1]), ("r", y + 1, COL[2])):
                if m.contact[s_][i]:
                    fx = 110 + float((m.P[i, I["to" + s_]] - origin) @ t0) * 300
                    dr.rectangle([fx - 2, yy, fx + 2, yy + 4], fill=cl)
        seg = m.speed[at:]
        still = int(np.argmax(seg < 0.25)) if (seg < 0.25).any() else len(seg)
        dr.text((8, row * 330 + 28), "still after %.2f s and %.2f m%s; feet come down %d times" % (still / 60, float(np.sum(seg[:still]) / 60), "" if (seg < 0.25).any() else " (the take ends first)",
                sum(1 for s in "lr" for i in m.starts(s) if at <= i <= at + still)), fill=(0, 0, 0), font=SMALL)
    plot(dr, [5, 670, 940, 950], [(r.speed[onset - 10:onset + 90], RC, True), (o.speed[rel - 10:rel + 90], OC, False)], "speed through the stop (m/s), 1.7 s", marks=[0.1])
    plot(dr, [950, 670, 1895, 950], [(r.P[onset - 10:onset + 90, I["hip"], 1] * 100, RC, True), (o.P[rel - 10:rel + 90, I["hip"], 1] * 100, OC, False)], "hip height through the stop (cm)", marks=[0.1])
    im.save(os.path.join(OUT, "stop_%s.png" % tag))
    print("stop: ours let go at frame %d (%.2f m/s); real slows from frame %d (%.2f m/s)" % (rel, o.speed[rel], onset, r.speed[onset]))


def cmd_take(asf, amc, first="0", last="-1", every="3"):
    """a real take on its own, to study before using it: every few frames from the side and from the front, with what the feet and hips do"""
    m = Motion(read_real(asf, amc), "real").scaled(0.802)
    a, b, st = int(first), (m.n - 1 if int(last) < 0 else min(int(last), m.n - 1)), int(every)
    idx = list(range(a, b + 1, st))[:26]
    K, CW = 105, 92
    im = Image.new("RGB", (len(idx) * CW + 20, 2 * 260 + 150), "white")
    dr = ImageDraw.Draw(im)
    for row, view in enumerate(("side", "front")):
        y = row * 260 + 235
        dr.line([0, y, im.width, y], fill=(190, 190, 190))
        for c, i in enumerate(idx):
            pts = pose2(m, i, view)
            figure(dr, pts, 10 + c * CW + CW // 2, y, K, width=2)
            if row == 0:
                dr.text((10 + c * CW + 4, 4), "%d" % i, fill=(0, 0, 0), font=SMALL)
            for s_, x0, cl in (("l", 14, COL[1]), ("r", 52, COL[2])):
                if m.contact[s_][i]:
                    dr.rectangle([10 + c * CW + x0, y + 4, 10 + c * CW + x0 + 26, y + 8], fill=cl)
    plot(dr, [5, 535, im.width // 2 - 5, 665], [(m.P[a:b + 1, I["hip"], 1] * 100, OC, False)], "hip height (cm), frames %d to %d" % (a, b))
    plot(dr, [im.width // 2 + 5, 535, im.width - 5, 665], [(m.speed[a:b + 1], RC, False)], "speed (m/s)")
    tag = os.path.splitext(os.path.basename(amc))[0]
    im.save(os.path.join(OUT, "take_%s_%d_%d.png" % (tag, a, b)))
    print("take_%s_%d_%d.png" % (tag, a, b), im.size)


def cmd_mesh(name, view, first, last, every="1"):
    shots = os.path.join(HERE, "out", "shots")
    files = sorted(f for f in os.listdir(shots) if f.startswith("rv_%s_%s_" % (name, view)))
    pick = [f for f in files if int(first) <= int(f[-8:-4]) <= int(last)][:: int(every)]
    if not pick:
        sys.exit("no pictures")
    w, h, per = 200, 267, min(12, len(pick))
    im = Image.new("RGB", (per * w, math.ceil(len(pick) / per) * h), "white")
    dr = ImageDraw.Draw(im)
    for i, f in enumerate(pick):
        im.paste(Image.open(os.path.join(shots, f)).resize((w, h)), ((i % per) * w, (i // per) * h))
        dr.text(((i % per) * w + 4, (i // per) * h + 3), f[-8:-4], fill=(255, 255, 0), font=SMALL)
    im.save(os.path.join(OUT, "mesh_%s_%s_%s_%s.jpg" % (name, view, first, last)), quality=88)
    print(im.size, len(pick), "pictures")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    {"run": cmd_run, "time": cmd_time, "stop": cmd_stop, "mesh": cmd_mesh, "take": cmd_take}[sys.argv[1]](*sys.argv[2:])
