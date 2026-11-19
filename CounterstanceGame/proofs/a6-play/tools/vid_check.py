"""Proof A6, clips from video: check the clips vid_retarget.py wrote, from the files alone (the .glb and .json, not the Blender run).

  python vid_check.py [--ref slash1 thrust ...] <name> [<name> ...]      names are the clips' own (clyde_fire reads vid_clyde_fire.glb)

Per clip: that the animation targets Vee's 68 bones (names against idle.glb's), that its length is the json's `frames` at the json's
`fps`, that the marks lie inside it; then, from a forward-kinematics pass over the file's own rotations: which way she faces at the
first frame, where her feet stand, how high her feet are, how fast a foot that is down (within 12 mm of its standing height) moves along the floor, the biggest step any
joint or bone turn makes between two frames (against the same numbers for clips already in the page: --ref), whether a knee bends
the wrong way, and how far the hips travel. Pure numpy, no Blender.
"""
import json
import math
import os
import struct
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
CLIPS = os.path.dirname(HERE) + "/play/clips"


def load(path):
    b = open(path, "rb").read()
    off, js, binc = 12, None, None
    while off < len(b):
        cl, ct = struct.unpack("<II", b[off:off + 8])
        off += 8
        d = b[off:off + cl]
        off += cl
        if ct == 0x4E4F534A:
            js = json.loads(d)
        else:
            binc = d
    return js, binc


def acc(js, binc, i):
    a = js["accessors"][i]
    bv = js["bufferViews"][a["bufferView"]]
    nc = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
    return np.frombuffer(binc, dtype=np.float32, count=a["count"] * nc, offset=bv.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(a["count"], nc)


def qmat(q):
    x, y, z, w = q[..., 0], q[..., 1], q[..., 2], q[..., 3]
    m = np.empty(q.shape[:-1] + (3, 3))
    m[..., 0, 0], m[..., 0, 1], m[..., 0, 2] = 1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)
    m[..., 1, 0], m[..., 1, 1], m[..., 1, 2] = 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)
    m[..., 2, 0], m[..., 2, 1], m[..., 2, 2] = 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)
    return m


def animation(path):
    """names, times (K,), local translation / rotation / scale per node over time, parents: everything needed for forward kinematics"""
    js, binc = load(path)
    nodes = js["nodes"]
    n = len(nodes)
    names = [nd["name"] for nd in nodes]
    par = [-1] * n
    for i, nd in enumerate(nodes):
        for c in nd.get("children", []):
            par[c] = i
    a = js["animations"][0]
    K = acc(js, binc, a["samplers"][0]["input"]).shape[0]
    times = acc(js, binc, a["samplers"][0]["input"])[:, 0]
    T = np.zeros((K, n, 3))
    Q = np.zeros((K, n, 4))
    S = np.ones((K, n, 3))
    for i, nd in enumerate(nodes):
        T[:, i] = nd.get("translation", [0, 0, 0])
        Q[:, i] = nd.get("rotation", [0, 0, 0, 1])
        S[:, i] = nd.get("scale", [1, 1, 1])
    hit = {}
    for ch in a["channels"]:
        s = a["samplers"][ch["sampler"]]
        out = acc(js, binc, s["output"]).astype(float)
        assert len(out) == K, "channels of different lengths"
        i, p = ch["target"]["node"], ch["target"]["path"]
        {"translation": T, "rotation": Q, "scale": S}[p][:, i] = out
        hit.setdefault(names[i], set()).add(p)
    return dict(names=names, par=par, times=times, T=T, Q=Q, S=S, hit=hit, nchan=len(a["channels"]), anim_name=a.get("name"))


def world(an):
    K, n = an["T"].shape[:2]
    W = [None] * n

    def go(i):                                                   # the file lists children before parents: go up first
        if W[i] is None:
            M = np.broadcast_to(np.eye(4), (K, 4, 4)).copy()
            M[:, :3, :3] = qmat(an["Q"][:, i]) * an["S"][:, i][:, None, :]
            M[:, :3, 3] = an["T"][:, i]
            p = an["par"][i]
            W[i] = M if p < 0 else go(p) @ M
        return W[i]
    return np.stack([go(i) for i in range(n)], 1)


def blender_pos(W, names, bone):
    """a bone's place, in Blender's axes (Z up, she faces +X): the glTF file is Y up, so (x, y, z) there is (x, -z, y) here"""
    p = W[:, names.index(bone), :3, 3]
    return np.stack([p[:, 0], -p[:, 2], p[:, 1]], -1)


def angle_steps(Q):
    """the turn of each node between one frame and the next, in degrees (K-1, n)"""
    d = np.abs(np.sum(Q[1:] * Q[:-1], -1))
    return np.degrees(2 * np.arccos(np.clip(d, 0, 1)))


REF = None


def reference():
    global REF
    if REF is None:
        an = animation(CLIPS + "/idle.glb")
        W = world(an)
        names = an["names"]
        REF = dict(names=set(n for n in names if n != "Armature"), ankle=float(blender_pos(W, names, "foot_l")[0, 2]), ball=float(blender_pos(W, names, "ball_l")[0, 2]))
    return REF


def check(name, quiet=False):
    path = "%s/%s.glb" % (CLIPS, name)
    an = animation(path)
    W = world(an)
    names, K = an["names"], len(an["times"])
    ref = reference()
    out = dict(name=name, ok=True, faults=[])
    meta = json.load(open("%s/%s.json" % (CLIPS, name))) if os.path.exists("%s/%s.json" % (CLIPS, name)) else None
    bones = set(an["hit"])
    out["bones_animated"] = len(bones)
    if bones != ref["names"]:
        out["faults"].append("animated nodes differ from Vee's 68: missing %s extra %s" % (sorted(ref["names"] - bones)[:5], sorted(bones - ref["names"])[:5]))
    if any(len(v) != 3 for v in an["hit"].values()):
        out["faults"].append("a bone lacks a translation, rotation or scale track")
    t = an["times"]
    dts = np.diff(t)
    out["frames_in_glb"] = K
    out["fps_in_glb"] = round(float(1.0 / np.median(dts)), 2)
    out["time_step_spread"] = float(dts.max() - dts.min())
    if meta:
        out["json_frames"], out["json_fps"], out["marks"] = meta["frames"], meta["fps"], meta["marks"]
        if meta["frames"] != K:
            out["faults"].append("json frames %d != glb animation length %d" % (meta["frames"], K))
        if abs(out["fps_in_glb"] - meta["fps"]) > 0.05 or out["time_step_spread"] > 1e-4:
            out["faults"].append("json fps %s != glb sampling %.2f" % (meta["fps"], out["fps_in_glb"]))
        if any(not (1 <= v <= K) for v in meta["marks"].values()):
            out["faults"].append("a mark lies outside the clip")
        if meta.get("loop"):
            out["faults"].append("loop is true")
    P = {b: blender_pos(W, names, b) for b in ("pelvis", "foot_l", "foot_r", "ball_l", "ball_r", "thigh_l", "thigh_r", "calf_l", "calf_r", "upperarm_l", "upperarm_r", "hand_l", "hand_r", "head")}
    # which way she faces at the first frame: from her hip line and her shoulder line (left is +Y, forward +X)
    hd = np.zeros(2)
    for a, b in (("thigh_l", "thigh_r"), ("upperarm_l", "upperarm_r")):
        l = P[a][0, :2] - P[b][0, :2]
        u = np.array([l[1], -l[0]])
        hd += u / np.linalg.norm(u)
    out["facing_deg_first_frame"] = round(math.degrees(math.atan2(hd[1], hd[0])), 2)
    if abs(out["facing_deg_first_frame"]) > 2.0:
        out["faults"].append("first frame does not face +X (%.1f deg)" % out["facing_deg_first_frame"])
    mid = (P["foot_l"][0, :2] + P["foot_r"][0, :2]) / 2
    out["feet_middle_xy_first_frame"] = [round(float(x), 3) for x in mid]
    # her feet: heights of ankle and ball against her own rest (idle), and the ground speed of a foot that is down
    slide, floor_gap = [], []
    for s in "lr":
        ank, ball = P["foot_" + s][:, 2], P["ball_" + s][:, 2]
        down = (ball < ref["ball"] + 0.012) | (ank < ref["ankle"] + 0.012)       # within 12 mm of where that joint stands when she stands
        pt = np.where((ball < ref["ball"] + 0.012)[:, None], P["ball_" + s][:, :2], P["foot_" + s][:, :2])
        v = np.linalg.norm(np.gradient(pt, axis=0), axis=1) * 60
        slide.append(np.where(down, v, np.nan))
        floor_gap.append(np.minimum(ank - ref["ankle"], ball - ref["ball"]))
    sl = np.concatenate([x[~np.isnan(x)] for x in slide])
    out["feet_down_frames_pct"] = round(float(100 * (~np.isnan(np.stack(slide))).any(0).mean()), 1)
    out["foot_down_ground_speed_ms"] = dict(median=round(float(np.median(sl)), 3) if len(sl) else None, p90=round(float(np.percentile(sl, 90)), 3) if len(sl) else None, max=round(float(sl.max()), 3) if len(sl) else None)
    run, longest = 0, 0
    for k in range(K):
        if any((not np.isnan(x[k])) and x[k] > 0.25 for x in slide):
            run += 1
            longest = max(longest, run)
        else:
            run = 0
    out["longest_run_frames_a_foot_down_moves_over_0.25ms"] = longest
    lowest_foot = np.minimum(floor_gap[0], floor_gap[1])
    out["lowest_foot_above_its_rest_height_m"] = dict(min=round(float(lowest_foot.min()), 3), max=round(float(lowest_foot.max()), 3))
    # the biggest step between two frames
    pos = np.stack([blender_pos(W, names, b) for b in names if b != "Armature"], 1)
    out["max_joint_step_m_per_frame"] = round(float(np.linalg.norm(np.diff(pos, axis=0), axis=2).max()), 4)
    steps = angle_steps(an["Q"])
    steps[:, [names.index(n) for n in names if "twist" in n or n.startswith(("index", "middle", "ring", "pinky", "thumb"))]] = 0
    out["max_bone_turn_deg_per_frame"] = round(float(steps.max()), 2)
    out["where_biggest_turn"] = "%s at frame %d" % (names[int(np.unravel_index(steps.argmax(), steps.shape)[1])], int(np.unravel_index(steps.argmax(), steps.shape)[0]) + 2)
    # a knee bent the wrong way: the shin turns forward of the thigh's line (positive flex is the normal way)
    worst = 0.0
    for s in "lr":
        lat = P["thigh_l"] - P["thigh_r"]
        lat /= np.linalg.norm(lat, axis=1, keepdims=True)
        th = P["calf_" + s] - P["thigh_" + s]
        ca = P["foot_" + s] - P["calf_" + s]
        th /= np.linalg.norm(th, axis=1, keepdims=True)
        ca /= np.linalg.norm(ca, axis=1, keepdims=True)
        ang = np.degrees(np.arccos(np.clip(np.sum(th * ca, 1), -1, 1)))
        sgn = np.sign(np.sum(np.cross(th, ca) * lat, 1))
        ang = np.where(ang > 150, 0.0, ang)                        # a knee folded right over (kneeling) has no sign worth reading
        worst = min(worst, float((sgn * ang).min()))
    out["knee_most_backward_bend_deg"] = round(worst, 1)
    if worst < -12:
        out["faults"].append("a knee bends backward by %.0f deg" % -worst)
    pel = P["pelvis"]
    out["hips_travel_m"] = round(float(np.linalg.norm(pel[:, :2] - pel[0, :2], axis=1).max()), 3)
    out["hips_height_range_m"] = [round(float(pel[:, 2].min()), 3), round(float(pel[:, 2].max()), 3)]
    out["ok"] = not out["faults"]
    return out


if __name__ == "__main__":
    args = sys.argv[1:]
    refs = []
    if "--ref" in args:
        i = args.index("--ref")
        refs = args[i + 1:]
        args = args[:i]
    res = []
    for n in args:
        r = check("vid_" + n)
        res.append(r)
        print(json.dumps(r))
    if refs:
        print("-- the same numbers for clips already in the page")
        for n in refs:
            r = check(n)
            print(json.dumps({k: r[k] for k in ("name", "max_joint_step_m_per_frame", "max_bone_turn_deg_per_frame", "where_biggest_turn", "foot_down_ground_speed_ms", "knee_most_backward_bend_deg", "faults")}))
