"""Proof A6: make a body for the test page out of one of the jam's fitted characters, so that Vee's clips play on it.

  python -I body_make.py <source.glb> <out.glb>        one body
  python -I body_make.py --all                         the seven bodies the page asks for, into ../play/models/

Plain Python (numpy and Pillow), no Blender: the GLB's own node tree is edited and its mesh and textures rewritten. Vee's rig and
her sword are read from ../play/vee.glb (which bake_clip.py `model` wrote from clip_run.blend; body_vee_check.py confirms the two agree).

The page plays a clip by setting each bone's local rotation to the clip's value, so a body only moves like Vee when every bone's rest
rotation (in armature space) is Vee's. The jam's bodies are the same 68 bones but stand in their own rest poses (arms lower, hands
rolled, feet turned out, and on several the neck, feet and finger tips carry other frames). So, for each body:

  1. Re-pose: every bone's rest rotation is set to Vee's exactly. The mesh is carried to the new rest pose by its own skin weights
     (linear blend skinning), keeping every bone where it was in length and joint: it is the same man, standing as she stands.
     The turn each part of the body is given is found from the bones' PLACES, not from the old frames (those cannot be trusted):
     each bone turns by the least turn that points it at its child as Vee's points at hers (so no part is twisted by a rest pose
     that differed only by roll), and the hand also takes the roll of its knuckle line (index to little finger knuckle, against Vee's), with
     the forearm's twist bone taking half of that roll, so the turn is spread along the forearm and not all at the wrist.
  2. Feet: each foot is turned about the vertical only, to point where Vee's points, so its sole stays flat (the ankle-to-ball bone is not
     the sole, and matching its pitch would tip a shoe into the floor); then the whole body is moved so the lowest point is on the floor.
  3. Sword: Vee's sword mesh is added as a node `sword`, child of `hand_r`, with her local transform to that bone, exactly.
  4. Textures: the three images are shrunk to at most 1024 px and kept as JPEG.

Nothing in the page's hands, clips or main.js is touched.
"""
import argparse
import io
import json
import os
import struct
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)          # -I leaves the script's own folder off the path
from body_glb import accessor, joints, quat_to_mat, read_glb, rot_of, world_matrices   # noqa: E402

PLAY = os.path.normpath(os.path.join(HERE, "..", "play"))
VEE = os.path.join(PLAY, "vee.glb")
JAM = "D:/code/UnrealGameJam/Handoff/characters_in/meshy_20261113/fitted"
BODIES = {
    "clyde": JAM + "/clydev3_ue.glb",
    "judge": JAM + "/judgev3_ue.glb",
    "axon": JAM + "/axonv3c_ue.glb",
    "npc_casual": JAM + "/npc/npc_casual_ue.glb",
    "npc_ponytail": JAM + "/npc/npc_ponytail_ue.glb",
    "npc_suitm": JAM + "/npc/npc_suitm_ue.glb",
    "npc_suitw": JAM + "/npc/npc_suitw_ue.glb",
}


# ---------------------------------------------------------------- the skeleton -------------------------------------------------------
class Rig:
    """A GLB's skeleton as three.js sees it at load: each joint's parent, children, rest position and rest rotation (world, Y up)."""

    def __init__(self, path):
        self.js, self.bin, self.size = read_glb(path)
        js = self.js
        W, parent = world_matrices(js)
        self.W, self.parent_of = W, parent
        self.by, self.order = joints(js)
        nodes = js["nodes"]
        self.p = {n: W[self.by[n]][:3, 3].copy() for n in self.order}
        self.R = {n: rot_of(W[self.by[n]]) for n in self.order}
        self.par = {n: (nodes[parent[self.by[n]]]["name"] if self.by[n] in parent and nodes[parent[self.by[n]]].get("name") in self.by else None) for n in self.order}
        self.kids = {n: [nodes[c]["name"] for c in nodes[self.by[n]].get("children", []) if nodes[c].get("name") in self.by] for n in self.order}


def swing(a, b):
    """The least rotation (3x3) that turns unit vector a onto unit vector b."""
    c = float(np.dot(a, b))
    if c > 1 - 1e-12:
        return np.eye(3)
    if c < -1 + 1e-9:
        ax = np.cross(a, [1, 0, 0])
        if np.linalg.norm(ax) < 1e-6:
            ax = np.cross(a, [0, 1, 0])
        return axis_angle(ax / np.linalg.norm(ax), np.pi)
    v = np.cross(a, b)
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


def axis_angle(ax, ang):
    ax = ax / np.linalg.norm(ax)
    k = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
    return np.eye(3) + np.sin(ang) * k + (1 - np.cos(ang)) * (k @ k)


def unit(v):
    return v / np.linalg.norm(v)


def twist_angle(R, ax):
    """How far the rotation R turns about axis ax, in the swing-twist split about that axis (radians, signed)."""
    tr = np.trace(R)
    if tr > 0:
        s = np.sqrt(tr + 1) * 2
        q = np.array([(R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, s / 4])
    else:
        i = int(np.argmax(np.diag(R)))
        j, k = (i + 1) % 3, (i + 2) % 3
        s = np.sqrt(R[i, i] - R[j, j] - R[k, k] + 1) * 2
        q = np.zeros(4)
        q[i] = s / 4
        q[j] = (R[j, i] + R[i, j]) / s
        q[k] = (R[k, i] + R[i, k]) / s
        q[3] = (R[k, j] - R[j, k]) / s
    return 2 * np.arctan2(float(np.dot(q[:3], ax)), float(q[3]))


def limb_children(vee):
    """For each bone, the child its bone runs toward (not a twist or IK bone): the child that lies most along Vee's frame Y."""
    out = {}
    for n in vee.order:
        ks = [k for k in vee.kids[n] if not k.startswith("ik_") and "twist" not in k]
        if not ks:
            out[n] = None
            continue
        out[n] = max(ks, key=lambda k: float(np.dot(unit(vee.p[k] - vee.p[n]), vee.R[n][:, 1])))
    return out


def hand_frame(rig, side):
    """The hand from the bones' places: Y along the middle finger, X across the knuckles (index to little finger), Z out of the palm."""
    y = unit(rig.p["middle_01_" + side] - rig.p["hand_" + side])
    x = rig.p["pinky_01_" + side] - rig.p["index_01_" + side]
    x = unit(x - np.dot(x, y) * y)
    return np.stack([x, y, np.cross(x, y)], axis=1)


def repose(src, vee, report):
    """Per-bone world turn Q[b] and new place P[b], so that the body stands in Vee's rest pose."""
    lc = limb_children(vee)
    Q, P = {}, {}
    roll = {}
    for side in ("l", "r"):                                     # the hand's roll, beyond the swing: from the knuckle line
        Qh = hand_frame(vee, side) @ hand_frame(src, side).T
        roll[side] = Qh
    def place(n):
        if n in Q:
            return
        par = src.par[n]
        if par is None:                                         # root
            Q[n], P[n] = np.eye(3), src.p[n].copy()
            return
        place(par)
        Qp = Q[par]
        P[n] = P[par] + Qp @ (src.p[n] - src.p[par])
        if n.startswith("ik_"):
            Q[n] = np.eye(3)
            P[n] = src.p[n].copy()
            return
        child = lc[n]
        if n.startswith("hand_"):
            Q[n] = roll[n[-1]]                                  # swing and roll together, from the hand's own frame
            return
        if child is None or "twist" in n:                       # an end bone (head, ball, finger tips) or a twist bone: moves with its parent
            Q[n] = Qp
            if n.startswith("lowerarm_twist"):                  # the forearm's twist bone takes half the hand's roll about the forearm
                side = n[-1]
                ax = unit(vee.p["hand_" + side] - vee.p["lowerarm_" + side])
                eps = twist_angle(roll[side] @ Qp.T, ax)
                Q[n] = axis_angle(ax, eps / 2) @ Qp
            return
        if n.startswith("foot_"):
            # A foot is turned about the vertical only, to point as Vee's does: the bodies stand with their soles flat, and the ankle-to-ball bone
            # is not the sole (the ball bone sits at other heights on other bodies), so matching that bone's pitch would tip the shoe.
            a_src = src.p[child] - src.p[n]
            a_vee = vee.p[child] - vee.p[n]
            psi = np.arctan2(a_vee[0], a_vee[2]) - np.arctan2(a_src[0], a_src[2])
            Q[n] = axis_angle(np.array([0.0, 1.0, 0.0]), psi)
            return
        d_old = Qp @ unit(src.p[child] - src.p[n])              # where the bone's limb points now, carried by its parent
        d_new = unit(vee.p[child] - vee.p[n])                   # where Vee's points
        Q[n] = swing(d_old, d_new) @ Qp
    for n in src.order:
        place(n)
    return Q, P


def angle_deg(R):
    return float(np.degrees(np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))))


# ---------------------------------------------------------------- GLB writing --------------------------------------------------------
def jpeg(raw, max_px, quality):
    im = Image.open(io.BytesIO(raw)).convert("RGB")
    if max(im.size) > max_px:
        s = max_px / max(im.size)
        im = im.resize((max(1, round(im.size[0] * s)), max(1, round(im.size[1] * s))), Image.LANCZOS)
    out = io.BytesIO()
    im.save(out, "JPEG", quality=quality, optimize=True, progressive=False)
    return out.getvalue(), im.size


def write_glb(path, js, views):
    """views: list of bytes, one per js['bufferViews'] entry (the entries' offsets are rewritten here)."""
    blob = bytearray()
    for i, bv in enumerate(js["bufferViews"]):
        while len(blob) % 4:
            blob.append(0)
        bv["buffer"] = 0
        bv["byteOffset"] = len(blob)
        bv["byteLength"] = len(views[i])
        blob += views[i]
    while len(blob) % 4:
        blob.append(0)
    js["buffers"] = [{"byteLength": len(blob)}]
    jb = json.dumps(js, separators=(",", ":")).encode()
    while len(jb) % 4:
        jb += b" "
    total = 12 + 8 + len(jb) + 8 + len(blob)
    with open(path, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total))
        f.write(struct.pack("<I4s", len(jb), b"JSON") + jb)
        f.write(struct.pack("<I4s", len(blob), b"BIN\x00") + bytes(blob))
    return total


def view_bytes(js, binc, idx):
    bv = js["bufferViews"][idx]
    o = bv.get("byteOffset", 0)
    return binc[o:o + bv["byteLength"]]


def build(src_path, out_path, vee_path=VEE, tex_max=1024, quality=88, fix=True, floor=True, log=print):
    src, vee = Rig(src_path), Rig(vee_path)
    js = json.loads(json.dumps(src.js))
    views = [view_bytes(js, src.bin, i) for i in range(len(js["bufferViews"]))]
    nodes = js["nodes"]
    names = set(vee.order)
    assert set(src.order) == names, "bone names differ: %s" % (set(src.order) ^ names)

    # --- the skin: positions and normals carried to Vee's rest pose --------------------------------------------------------------
    if fix:
        Q, P = repose(src, vee, log)
    else:
        Q = {n: np.eye(3) for n in src.order}
        P = {n: src.p[n].copy() for n in src.order}
    skin = js["skins"][0]
    jn = [nodes[j]["name"] for j in skin["joints"]]
    Qj = np.stack([Q[n] for n in jn])                            # (J,3,3)
    tj = np.stack([P[n] - Q[n] @ src.p[n] for n in jn])          # (J,3): the new place of a point is Q x + t
    meshnode = [n for n in nodes if "skin" in n][0]
    for n in nodes:
        if n.get("name") in ("Armature", "Body"):
            assert not any(k in n for k in ("translation", "rotation", "scale", "matrix")), "%s is not the identity" % n["name"]
    lo = np.full(3, 1e9)
    hi = np.full(3, -1e9)
    new_pos = []
    for prim in js["meshes"][meshnode["mesh"]]["primitives"]:
        a = prim["attributes"]
        pos = accessor(js, src.bin, a["POSITION"]).astype(np.float64)
        nor = accessor(js, src.bin, a["NORMAL"]).astype(np.float64)
        J = accessor(js, src.bin, a["JOINTS_0"]).astype(int)
        Wt = accessor(js, src.bin, a["WEIGHTS_0"]).astype(np.float64)
        npos = np.zeros_like(pos)
        nnor = np.zeros_like(nor)
        for k in range(4):
            Qk = Qj[J[:, k]]
            npos += Wt[:, k:k + 1] * (np.einsum("nij,nj->ni", Qk, pos) + tj[J[:, k]])
            nnor += Wt[:, k:k + 1] * np.einsum("nij,nj->ni", Qk, nor)
        nnor /= np.maximum(np.linalg.norm(nnor, axis=1, keepdims=True), 1e-12)
        new_pos.append((a, npos, nnor))
        lo, hi = np.minimum(lo, npos.min(0)), np.maximum(hi, npos.max(0))

    # --- feet on the floor: the whole body (bones and mesh) is moved straight up or down so the lowest point is at y = 0 -------------
    drop = float(lo[1]) if floor else 0.0
    for a, npos, nnor in new_pos:
        npos[:, 1] -= drop
        for key, arr in (("POSITION", npos), ("NORMAL", nnor)):
            acc = js["accessors"][a[key]]
            assert acc.get("byteOffset", 0) == 0
            views[acc["bufferView"]] = arr.astype("<f4").tobytes()
        acc = js["accessors"][a["POSITION"]]
        acc["min"], acc["max"] = [float(x) for x in npos.min(0)], [float(x) for x in npos.max(0)]
    for n in P:
        if src.par[n] is not None:                                         # everything but the root bone, which stays on the floor at the origin
            P[n] = P[n] - np.array([0, drop, 0])
    # the joints' world rest matrices as written: rotation Vee's, place P
    M = {}
    for n in src.order:
        m = np.eye(4)
        m[:3, :3] = vee.R[n]
        m[:3, 3] = P[n]
        M[n] = m
    ibm = np.stack([np.linalg.inv(M[n]).T for n in jn]).astype("<f4")      # glTF stores matrices column-major
    views[js["accessors"][skin["inverseBindMatrices"]]["bufferView"]] = ibm.tobytes()

    # --- the nodes: Vee's local rotations, the places as FK from the new world places ---------------------------------------------
    for n in src.order:
        nd = nodes[src.by[n]]
        par = src.par[n]
        vnode = vee.js["nodes"][vee.by[n]]
        nd["rotation"] = [float(x) for x in vnode.get("rotation", [0, 0, 0, 1])]
        nd.pop("scale", None)
        nd.pop("matrix", None)
        if par is None:
            t = P[n]                                                       # the root is a child of the Armature, which is the identity in both files
        else:
            t = vee.R[par].T @ (P[n] - P[par])
        nd["translation"] = [float(x) for x in t]
        if all(abs(x) < 1e-12 for x in nd["translation"]):
            nd.pop("translation")

    # --- the sword: Vee's mesh, a child of hand_r, with her transform ---------------------------------------------------------------
    sw_i = [i for i, nd in enumerate(vee.js["nodes"]) if nd.get("name") == "sword"][0]
    sw = vee.js["nodes"][sw_i]
    vmesh = vee.js["meshes"][sw["mesh"]]
    new_attr = {}
    for key, aidx in vmesh["primitives"][0]["attributes"].items():
        new_attr[key] = add_accessor(js, views, vee.js, vee.bin, aidx, 34962)
    idx_acc = add_accessor(js, views, vee.js, vee.bin, vmesh["primitives"][0]["indices"], 34963)
    js["meshes"].append({"name": "sword", "primitives": [{"attributes": new_attr, "indices": idx_acc}]})
    sword_node = {"name": "sword", "mesh": len(js["meshes"]) - 1}
    for k in ("translation", "rotation", "scale"):
        if k in sw:
            sword_node[k] = sw[k]
    nodes.append(sword_node)
    nodes[src.by["hand_r"]].setdefault("children", []).append(len(nodes) - 1)

    # --- the images ------------------------------------------------------------------------------------------------------------------
    sizes = []
    for im in js["images"]:
        raw = views[im["bufferView"]]
        new, size = jpeg(raw, tex_max, quality)
        views[im["bufferView"]] = new
        im["mimeType"] = "image/jpeg"
        sizes.append(size)
    js["asset"]["extras"] = {"made_by": "body_make.py (Counterstance A6)", "from": os.path.basename(src_path), "rest_pose": "Vee's" if fix else "own"}
    total = write_glb(out_path, js, views)
    # report
    height = float(hi[1] - drop)
    info = {"size": total, "height": height, "drop": drop, "tex": sizes}
    return info, Q, P


def add_accessor(js, views, vjs, vbin, aidx, target):
    """Copy one accessor (and its buffer view) of Vee's file into js; return the new accessor's index."""
    a = json.loads(json.dumps(vjs["accessors"][aidx]))
    bv = vjs["bufferViews"][a["bufferView"]]
    raw = vbin[bv.get("byteOffset", 0):bv.get("byteOffset", 0) + bv["byteLength"]]
    js["bufferViews"].append({"buffer": 0, "byteOffset": 0, "byteLength": len(raw), "target": target})
    views.append(raw)
    a["bufferView"] = len(js["bufferViews"]) - 1
    js["accessors"].append(a)
    return len(js["accessors"]) - 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("source", nargs="?")
    ap.add_argument("out", nargs="?")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--vee", default=VEE)
    ap.add_argument("--tex", type=int, default=1024)
    ap.add_argument("--no-repose", action="store_true", help="keep the body's own rest pose (only for comparison)")
    a = ap.parse_args()
    jobs = []
    if a.all:
        os.makedirs(os.path.join(PLAY, "models"), exist_ok=True)
        jobs = [(src, os.path.join(PLAY, "models", name + ".glb")) for name, src in BODIES.items()]
    else:
        jobs = [(a.source, a.out)]
    for src, out in jobs:
        info, Q, P = build(src, out, a.vee, a.tex, fix=not a.no_repose)
        print("%-14s %8.2f MB  height %.3f m  moved %.4f m  textures %s" % (os.path.basename(out), info["size"] / 1e6, info["height"], -info["drop"], info["tex"]))


if __name__ == "__main__":
    main()
