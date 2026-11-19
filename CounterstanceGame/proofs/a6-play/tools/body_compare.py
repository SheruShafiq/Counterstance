"""Compare every bone's rest rotation (in armature space, as three.js sees it from the GLB's node tree) with Vee's.

  python -I body_compare.py <vee.glb> <body.glb> [<body.glb> ...]

Prints, for each body: the largest angular difference over all bones and over the major bones, which bone it is, the largest local
(relative to the parent) difference, and the bones that differ by more than 3 degrees. Also each bone's rest position difference
is NOT compared (bodies are different sizes); only orientations matter for the clips, which set absolute local rotations.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))   # -I leaves the script's own folder off the path
from body_glb import angle_between, joints, read_glb, rot_of, world_matrices

MAJOR = {"pelvis", "spine_01", "spine_02", "spine_03", "spine_04", "spine_05", "thigh_l", "thigh_r", "calf_l", "calf_r", "upperarm_l", "upperarm_r",
         "lowerarm_l", "lowerarm_r", "hand_l", "hand_r", "head", "neck_01", "neck_02"}


def rests(path):
    js, binc, size = read_glb(path)
    W, parent = world_matrices(js)
    by, order = joints(js)
    nodes = js["nodes"]
    world = {n: rot_of(W[by[n]]) for n in order}
    local = {}
    for n in order:
        i = by[n]
        local[n] = rot_of(W[i]) if i not in parent else rot_of(W[parent[i]]).T @ rot_of(W[i])
    scale = {n: np.linalg.norm(W[by[n]][:3, :3], axis=0) for n in order}
    return world, local, order, scale


def compare(ref, path, quiet=False):
    rw, rl, rorder, rs = ref
    bw, bl, border, bs = rests(path)
    missing = [n for n in rorder if n not in bw]
    extra = [n for n in border if n not in rw]
    res = {"missing": missing, "extra": extra, "rows": []}
    for n in rorder:
        if n in bw:
            res["rows"].append((n, angle_between(rw[n], bw[n]), angle_between(rl[n], bl[n])))
    allw = max(res["rows"], key=lambda r: r[1])
    maj = [r for r in res["rows"] if r[0] in MAJOR]
    majw = max(maj, key=lambda r: r[1])
    locw = max(res["rows"], key=lambda r: r[2])
    res["max_all"], res["max_major"], res["max_local"] = allw, majw, locw
    res["over3"] = [(n, round(a, 2)) for n, a, l in res["rows"] if a > 3]
    return res


if __name__ == "__main__":
    ref = rests(sys.argv[1])
    for p in sys.argv[2:]:
        r = compare(ref, p)
        print("====", p)
        print("  missing bones:", r["missing"], " extra bones:", r["extra"])
        print("  largest armature-space rest rotation difference: %.2f deg on %s" % (r["max_all"][1], r["max_all"][0]))
        print("  largest on a major bone: %.2f deg on %s" % (r["max_major"][1], r["max_major"][0]))
        print("  largest parent-relative difference: %.2f deg on %s" % (r["max_local"][2], r["max_local"][0]))
        print("  bones over 3 deg:", r["over3"])
