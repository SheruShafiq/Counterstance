"""Plain-Python reading of a GLB (no Blender): the node tree, each bone's rest pose as three.js sees it, the mesh's extent.

Used by body_compare.py and body_verify.py. Everything is in glTF terms (Y up, +X forward for these bodies).
  python -I body_glb.py <file.glb> [...]     prints a short summary of each
"""
import json
import struct
import sys

import numpy as np


def read_glb(path):
    b = open(path, "rb").read()
    magic, _ver, _ln = struct.unpack("<4sII", b[:12])
    assert magic == b"glTF", path
    off, js, binc = 12, None, None
    while off < len(b):
        cl, ct = struct.unpack("<I4s", b[off:off + 8])
        body = b[off + 8:off + 8 + cl]
        if ct == b"JSON":
            js = json.loads(body)
        elif ct == b"BIN\x00":
            binc = body
        off += 8 + cl
    return js, binc, len(b)


def quat_to_mat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def node_local(nd):
    if "matrix" in nd:
        return np.array(nd["matrix"], dtype=float).reshape(4, 4).T
    m = np.eye(4)
    s = np.array(nd.get("scale", [1, 1, 1]), dtype=float)
    m[:3, :3] = quat_to_mat(nd.get("rotation", [0, 0, 0, 1])) @ np.diag(s)
    m[:3, 3] = nd.get("translation", [0, 0, 0])
    return m


def world_matrices(js):
    nodes = js["nodes"]
    parent = {}
    for i, nd in enumerate(nodes):
        for c in nd.get("children", []):
            parent[c] = i
    W = {}

    def get(i):
        if i not in W:
            m = node_local(nodes[i])
            W[i] = (get(parent[i]) @ m) if i in parent else m
        return W[i]

    for i in range(len(nodes)):
        get(i)
    return W, parent


def joints(js):
    """name -> node index, for the first skin's joints (in skin order)."""
    s = js["skins"][0]
    return {js["nodes"][j]["name"]: j for j in s["joints"]}, [js["nodes"][j]["name"] for j in s["joints"]]


def rot_of(m):
    """The pure rotation of a world matrix (scale removed)."""
    r = m[:3, :3].copy()
    for k in range(3):
        n = np.linalg.norm(r[:, k])
        if n > 0:
            r[:, k] /= n
    return r


def angle_between(r1, r2):
    c = (np.trace(r1.T @ r2) - 1) / 2
    return float(np.degrees(np.arccos(np.clip(c, -1, 1))))


def accessor(js, binc, idx):
    a = js["accessors"][idx]
    bv = js["bufferViews"][a["bufferView"]]
    comp = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a["componentType"]]
    n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
    off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    stride = bv.get("byteStride", 0)
    item = np.dtype(comp).itemsize * n
    if stride and stride != item:
        raw = np.frombuffer(binc, dtype=np.uint8, count=stride * a["count"], offset=off).reshape(a["count"], stride)[:, :item]
        return np.ascontiguousarray(raw).view(comp).reshape(a["count"], n)
    return np.frombuffer(binc, dtype=comp, count=a["count"] * n, offset=off).reshape(a["count"], n)


def mesh_extent(js, binc, skinned_only=True):
    """Min and max of the POSITION of the skinned mesh's primitives (the sword is left out), in the mesh's own space: the bind pose."""
    lo, hi = np.full(3, 1e9), np.full(3, -1e9)
    ms = [js["meshes"][n["mesh"]] for n in js["nodes"] if "mesh" in n and ("skin" in n or not skinned_only)]
    for m in ms:
        for p in m["primitives"]:
            a = js["accessors"][p["attributes"]["POSITION"]]
            if "min" in a:
                lo, hi = np.minimum(lo, a["min"]), np.maximum(hi, a["max"])
    return lo, hi


def summary(path):
    js, binc, size = read_glb(path)
    W, parent = world_matrices(js)
    byname, order = joints(js)
    lo, hi = mesh_extent(js, binc)
    out = {"size": size, "joints": len(order), "extent_lo": lo, "extent_hi": hi}
    for n in ("pelvis", "foot_l", "foot_r", "ball_r", "hand_r", "head"):
        if n in byname:
            out[n] = W[byname[n]][:3, 3]
    sw = [i for i, nd in enumerate(js["nodes"]) if nd.get("name") == "sword"]
    out["sword_parent"] = js["nodes"][parent[sw[0]]]["name"] if sw and sw[0] in parent else None
    out["images"] = len(js.get("images", []))
    return out


if __name__ == "__main__":
    np.set_printoptions(precision=4, suppress=True)
    for p in sys.argv[1:]:
        s = summary(p)
        print(p)
        for k, v in s.items():
            print("  ", k, v)
