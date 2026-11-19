"""Proof A6: check the made bodies, from the GLB files alone (no Blender).

  python -I body_verify.py            every body in ../play/models/, against ../play/vee.glb; also written to ../out/models/verify.txt

For each: the file size; 68 joints with Vee's names; a node `sword` under `hand_r` with Vee's own local transform and her sword mesh; a `head` bone;
textures (JPEG, side no more than 1024); each bone's rest rotation against Vee's (largest, and largest on a major bone) and against the source body's;
standing height, lowest point, width; the pelvis height and the k the page will fit clips by; how low each foot's soles lie; that the bind pose
is intact (the inverse bind matrices are the joints' own rest, the position accessors' min and max are true).
"""
import io
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import body_compare   # noqa: E402
import body_make      # noqa: E402
from body_glb import accessor, joints, mesh_extent, read_glb, world_matrices   # noqa: E402

PLAY = body_make.PLAY
OUT = os.path.normpath(os.path.join(HERE, "..", "out", "models"))


def feet(js, binc, W, by):
    """Lowest vertex height among the vertices that belong (weight >= 0.5 in all) to the left foot and ball, and to the right's."""
    sk = js["skins"][0]
    jn = [js["nodes"][j]["name"] for j in sk["joints"]]
    mn = [n for n in js["nodes"] if "skin" in n][0]
    res = {"l": 1e9, "r": 1e9}
    for pr in js["meshes"][mn["mesh"]]["primitives"]:
        a = pr["attributes"]
        P = accessor(js, binc, a["POSITION"])
        J = accessor(js, binc, a["JOINTS_0"]).astype(int)
        Wt = accessor(js, binc, a["WEIGHTS_0"])
        for side in ("l", "r"):
            idx = [jn.index("foot_" + side), jn.index("ball_" + side)]
            w = sum(np.where(J[:, c:c + 1] == i, Wt[:, c:c + 1], 0) for i in idx for c in range(4)).ravel()
            m = w >= 0.5
            if m.any():
                res[side] = min(res[side], float(P[m, 1].min()))
    return res


def check(name, path, vee, ref, src_path=None):
    js, binc, size = read_glb(path)
    W, parent = world_matrices(js)
    by, order = joints(js)
    nodes = js["nodes"]
    out = {"name": name, "size": size, "ok": True, "notes": []}

    def bad(msg):
        out["ok"] = False
        out["notes"].append(msg)

    out["joints"] = len(order)
    if set(order) != set(ref[2]):
        bad("joint names differ from Vee's: %s" % sorted(set(order) ^ set(ref[2])))
    if "head" not in by:
        bad("no head bone")
    sw = [i for i, nd in enumerate(nodes) if nd.get("name") == "sword"]
    if len(sw) != 1:
        bad("%d nodes named sword" % len(sw))
    else:
        out["sword_parent"] = nodes[parent[sw[0]]]["name"] if sw[0] in parent else None
        if out["sword_parent"] != "hand_r":
            bad("sword's parent is %s" % out["sword_parent"])
        vsw = [nd for nd in vee[0]["nodes"] if nd.get("name") == "sword"][0]
        for k in ("translation", "rotation", "scale"):
            if nodes[sw[0]].get(k) != vsw.get(k):
                bad("sword %s differs from Vee's" % k)
        pa = accessor(js, binc, js["meshes"][nodes[sw[0]]["mesh"]]["primitives"][0]["attributes"]["POSITION"])
        pv = accessor(vee[0], vee[1], vee[0]["meshes"][vsw["mesh"]]["primitives"][0]["attributes"]["POSITION"])
        if not np.array_equal(pa, pv):
            bad("sword mesh differs from Vee's")
    # textures
    tex = []
    for im in js["images"]:
        bv = js["bufferViews"][im["bufferView"]]
        raw = binc[bv["byteOffset"]:bv["byteOffset"] + bv["byteLength"]]
        pi = Image.open(io.BytesIO(raw))
        tex.append((pi.format, pi.size))
        if pi.format != "JPEG" or max(pi.size) > 1024:
            bad("texture %s %s" % (pi.format, pi.size))
    out["tex"] = tex
    # rest rotations
    r = body_compare.compare(ref[3], path)
    out["rest_all"], out["rest_major"], out["rest_local"] = r["max_all"], r["max_major"], r["max_local"]
    if r["max_all"][1] > 0.1:
        bad("rest rotation differs from Vee's by %.2f deg on %s" % (r["max_all"][1], r["max_all"][0]))
    if src_path:
        rs = body_compare.compare(body_compare.rests(src_path), path)         # against the source body: how far each bone was turned
        out["moved_all"], out["moved_major"] = rs["max_all"], rs["max_major"]
        out["moved_over3"] = len(rs["over3"])
    # shape
    lo, hi = mesh_extent(js, binc)
    out["height"], out["lowest"] = float(hi[1]), float(lo[1])
    out["width"] = float(hi[0] - lo[0])
    out["depth"] = float(hi[2] - lo[2])
    out["pelvis_y"] = float(W[by["pelvis"]][1, 3])
    out["k"] = out["pelvis_y"] / ref[4]
    out["feet"] = feet(js, binc, W, by)
    # bind pose intact
    sk = js["skins"][0]
    ibm = accessor(js, binc, sk["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)
    e = max(float(np.abs(np.linalg.inv(ibm[k]) - W[j]).max()) for k, j in enumerate(sk["joints"]))
    out["ibm_err"] = e
    if e > 1e-4:
        bad("inverse bind matrices do not match the joints' rest (%.2e)" % e)
    mn = [n for n in nodes if "skin" in n][0]
    me = 0.0
    for pr in js["meshes"][mn["mesh"]]["primitives"]:
        a = js["accessors"][pr["attributes"]["POSITION"]]
        P = accessor(js, binc, pr["attributes"]["POSITION"])
        me = max(me, float(np.abs(P.min(0) - a["min"]).max()), float(np.abs(P.max(0) - a["max"]).max()))
    out["minmax_err"] = me
    if me > 1e-5:
        bad("position min/max not true (%.2e)" % me)
    out["prims"] = len(js["meshes"][mn["mesh"]]["primitives"])
    out["materials"] = [m["name"] for m in js["materials"]]
    if src_path:
        sjs, sbin, ssize = read_glb(src_path)
        slo, shi = mesh_extent(sjs, sbin)
        out["src_height"], out["src_size"] = float(shi[1] - slo[1]), ssize
        sW, _ = world_matrices(sjs)
        sby, _ = joints(sjs)
        out["src_pelvis_y"] = float(sW[sby["pelvis"]][1, 3])
    return out


def main():
    vjs, vbin, vsize = read_glb(body_make.VEE)
    vW, _ = world_matrices(vjs)
    vby, vorder = joints(vjs)
    vee_pelvis = float(vW[vby["pelvis"]][1, 3])
    ref = (vjs, vbin, vorder, body_compare.rests(body_make.VEE), vee_pelvis)
    lines = []
    P = lines.append
    vlo, vhi = mesh_extent(vjs, vbin)
    P("Vee: %s  %.2f MB  height %.3f m  pelvis y %.4f" % (os.path.basename(body_make.VEE), vsize / 1e6, vhi[1] - vlo[1], vee_pelvis))
    allok = True
    for name, src in body_make.BODIES.items():
        path = os.path.join(PLAY, "models", name + ".glb")
        if not os.path.exists(path):
            P("%s: MISSING" % name)
            allok = False
            continue
        o = check(name, path, (vjs, vbin), ref, src)
        allok &= o["ok"]
        P("")
        P("%s  (%s)  %s" % (name, os.path.relpath(path, os.path.join(HERE, "..")), "OK" if o["ok"] else "FAULTS"))
        P("   size %.2f MB (source %.2f MB)   joints %d   sword parent %s   primitives %d  materials %s" % (o["size"] / 1e6, o["src_size"] / 1e6, o["joints"], o.get("sword_parent"), o["prims"], o["materials"]))
        P("   textures %s" % ", ".join("%s %dx%d" % (f, s[0], s[1]) for f, s in o["tex"]))
        P("   rest vs Vee: largest %.3f deg (%s); largest on a major bone %.3f deg (%s); largest parent-relative %.3f deg" % (o["rest_all"][1], o["rest_all"][0], o["rest_major"][1], o["rest_major"][0], o["rest_local"][2]))
        P("   how far the fix turned the bones (new rest vs the source's own): largest %.1f deg (%s); on a major bone %.1f deg (%s); %d bones over 3 deg" % (o["moved_all"][1], o["moved_all"][0], o["moved_major"][1], o["moved_major"][0], o["moved_over3"]))
        P("   height %.3f m (source %.3f m)   lowest point %+.4f m   span %.2f m wide (arms out) %.2f m deep   pelvis y %.4f (source %.4f)  k = %.3f" % (o["height"], o["src_height"], o["lowest"], o["width"], o["depth"], o["pelvis_y"], o["src_pelvis_y"], o["k"]))
        P("   soles (lowest vertex of each foot): left %+.4f m, right %+.4f m   inverse-bind error %.1e   position min/max error %.1e" % (o["feet"]["l"], o["feet"]["r"], o["ibm_err"], o["minmax_err"]))
        for n in o["notes"]:
            P("   FAULT: " + n)
    P("")
    P("ALL OK" if allok else "SOME FAULTS")
    txt = "\n".join(lines)
    print(txt)
    os.makedirs(OUT, exist_ok=True)
    open(os.path.join(OUT, "verify.txt"), "w").write(txt + "\n")


if __name__ == "__main__":
    main()
