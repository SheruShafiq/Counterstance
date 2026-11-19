"""Pose a body GLB the way the test page does (three.js), in numpy: no Blender needed for the maths.

  python -I body_pose.py <body.glb> [clips folder]      a table: for every clip, the lowest point of the mesh, and how far any edge is stretched

The page (main.js, `tidy`) keeps from a clip only the bones' rotations (not the fingers: hands.js sets those) and the pelvis' place, scaled
by k = this body's pelvis height / Vee's when that differs by more than 1.5 percent (`fitClip`). Everything else about a bone stays as the
body's own rest. The skin is then the usual linear blend: sum of weight * (bone world * inverse bind) * rest position.
"""
import json
import os
import re
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from body_glb import accessor, joints, node_local, quat_to_mat, read_glb, world_matrices   # noqa: E402

PLAY = os.path.normpath(os.path.join(HERE, "..", "play"))
FINGER = re.compile(r"^(index|middle|ring|pinky|thumb)_0")


def slerp(a, b, t):
    d = float(np.dot(a, b))
    if d < 0:
        b, d = -b, -d
    if d > 0.9995:
        q = a + t * (b - a)
        return q / np.linalg.norm(q)
    th = np.arccos(d)
    return (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.sin(th)


class Clip:
    def __init__(self, path):
        js, binc, _ = read_glb(path)
        self.name = os.path.splitext(os.path.basename(path))[0]
        meta = os.path.splitext(path)[0] + ".json"
        self.meta = json.load(open(meta)) if os.path.exists(meta) else {}
        self.rot, self.pos = {}, {}
        a = js["animations"][0]
        for ch in a["channels"]:
            nm = js["nodes"][ch["target"]["node"]]["name"]
            s = a["samplers"][ch["sampler"]]
            times = accessor(js, binc, s["input"]).astype(float).ravel()
            vals = accessor(js, binc, s["output"]).astype(float)
            if ch["target"]["path"] == "rotation":
                self.rot[nm] = (times, vals)
            elif ch["target"]["path"] == "translation" and nm == "pelvis":
                self.pos[nm] = (times, vals)
        t0 = min(t[0][0] for t in self.rot.values())
        self.t0 = t0
        self.dur = max(t[0][-1] for t in self.rot.values()) - t0
        self.frames = len(next(iter(self.rot.values()))[0])
        self.fps = self.meta.get("fps", 60)

    def sample(self, t, k=1.0, fingers=False):
        """Bone rotations (name -> xyzw) and the pelvis' place at time t (seconds from the clip's start)."""
        t = t + self.t0
        rots = {}
        for nm, (ts, vs) in self.rot.items():
            if not fingers and FINGER.match(nm):
                continue
            i = int(np.searchsorted(ts, t, side="right") - 1)
            i = min(max(i, 0), len(ts) - 1)
            if i >= len(ts) - 1 or t <= ts[0]:
                rots[nm] = vs[i]
            else:
                rots[nm] = slerp(vs[i], vs[i + 1], (t - ts[i]) / (ts[i + 1] - ts[i]))
        pel = None
        if "pelvis" in self.pos:
            ts, vs = self.pos["pelvis"]
            i = int(np.searchsorted(ts, t, side="right") - 1)
            i = min(max(i, 0), len(ts) - 1)
            pel = vs[i] if i >= len(ts) - 1 else vs[i] + (vs[i + 1] - vs[i]) * (t - ts[i]) / (ts[i + 1] - ts[i])
            pel = pel * k
        return rots, pel


class Body:
    def __init__(self, path):
        self.path = path
        js, binc, size = read_glb(path)
        self.js, self.bin = js, binc
        nodes = js["nodes"]
        self.W, self.parent = world_matrices(js)
        self.by, self.order = joints(js)
        sk = js["skins"][0]
        self.jn = [nodes[j]["name"] for j in sk["joints"]]
        self.ibm = accessor(js, binc, sk["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)
        mn = [n for n in nodes if "skin" in n][0]
        P, N, J, Wt, I = [], [], [], [], []
        base = 0
        self.prims = []
        for pr in js["meshes"][mn["mesh"]]["primitives"]:
            a = pr["attributes"]
            P.append(accessor(js, binc, a["POSITION"]).astype(float))
            N.append(accessor(js, binc, a["NORMAL"]).astype(float))
            J.append(accessor(js, binc, a["JOINTS_0"]).astype(int))
            Wt.append(accessor(js, binc, a["WEIGHTS_0"]).astype(float))
            idx = accessor(js, binc, pr["indices"]).astype(np.int64).ravel().reshape(-1, 3) + base
            I.append(idx)
            self.prims.append((base, len(P[-1])))
            base += len(P[-1])
        self.pos0, self.nor0 = np.concatenate(P), np.concatenate(N)
        self.joint_idx, self.weight = np.concatenate(J), np.concatenate(Wt)
        self.tris = np.concatenate(I)
        # the sword, if any
        self.sword = None
        for i, nd in enumerate(nodes):
            if nd.get("name") == "sword" and "mesh" in nd:
                pr = js["meshes"][nd["mesh"]]["primitives"][0]
                self.sword = (i, accessor(js, binc, pr["attributes"]["POSITION"]).astype(float), accessor(js, binc, pr["indices"]).astype(np.int64).ravel().reshape(-1, 3))
        self.size = size
        self.pelvis_y = float(self.W[self.by["pelvis"]][1, 3])
        self._edges = None

    def edges(self):
        if self._edges is None:
            e = np.concatenate([self.tris[:, [0, 1]], self.tris[:, [1, 2]], self.tris[:, [2, 0]]])
            e.sort(axis=1)
            self._edges = np.unique(e, axis=0)
        return self._edges

    def world(self, rots=None, pelvis=None):
        """World matrices of every node with the given bone rotations (name -> xyzw) and pelvis place replacing the rest values."""
        nodes = self.js["nodes"]
        W = {}
        rev = {}
        for i, nd in enumerate(nodes):
            rev[nd.get("name")] = i

        def get(i):
            if i in W:
                return W[i]
            nd = nodes[i]
            m = node_local(nd)
            nm = nd.get("name")
            if rots and nm in rots:
                s = np.array(nd.get("scale", [1, 1, 1]), dtype=float)
                m[:3, :3] = quat_to_mat(rots[nm]) @ np.diag(s)
            if pelvis is not None and nm == "pelvis":
                m[:3, 3] = pelvis
            W[i] = (get(self.parent[i]) @ m) if i in self.parent else m
            return W[i]

        for i in range(len(nodes)):
            get(i)
        return W

    def skin(self, W):
        """Posed vertex positions and normals (the glTF's Y-up world) for node world matrices W."""
        S = np.stack([W[self.by[n]] @ self.ibm[k] for k, n in enumerate(self.jn)])      # (J,4,4)
        pos = np.zeros_like(self.pos0)
        nor = np.zeros_like(self.nor0)
        for c in range(4):
            Sk = S[self.joint_idx[:, c]]
            w = self.weight[:, c:c + 1]
            pos += w * (np.einsum("nij,nj->ni", Sk[:, :3, :3], self.pos0) + Sk[:, :3, 3])
            nor += w * np.einsum("nij,nj->ni", Sk[:, :3, :3], self.nor0)
        nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-12)
        return pos, nor

    def sword_verts(self, W):
        if self.sword is None:
            return None
        i, p, t = self.sword
        M = W[i]
        return p @ M[:3, :3].T + M[:3, 3], t

    def posed(self, clip, t, k=1.0):
        rots, pel = clip.sample(t, k)
        W = self.world(rots, pel)
        return self.skin(W), self.sword_verts(W), W


def fit_k(body, vee_pelvis_y):
    k = body.pelvis_y / vee_pelvis_y
    return k if abs(k - 1) > 0.015 else 1.0


def stress(body, vee_pelvis_y, clips, step=1):
    """Per clip: lowest vertex height, tallest edge stretch (posed length / rest length, edges at least 4 mm long at rest)."""
    k = fit_k(body, vee_pelvis_y)
    e = body.edges()
    l0 = np.linalg.norm(body.pos0[e[:, 0]] - body.pos0[e[:, 1]], axis=1)
    ok = l0 > 0.004
    rows = []
    for c in clips:
        lo, st, worst, p9 = 1e9, 1.0, None, 1.0
        n = c.frames
        for f in range(0, n, step):
            (pos, nor), sw, W = body.posed(c, f / c.fps, k)
            lo = min(lo, float(pos[:, 1].min()))
            l1 = np.linalg.norm(pos[e[:, 0]] - pos[e[:, 1]], axis=1)
            rr = l1[ok] / l0[ok]
            r = float(rr.max())
            p9 = max(p9, float(np.percentile(rr, 99.99)))
            if r > st:
                st, worst = r, f
        rows.append((c.name, n, lo, st, worst, p9))
    return k, rows


def load_clips(folder=os.path.join(PLAY, "clips")):
    out = []
    for f in sorted(os.listdir(folder)):
        if f.endswith(".glb"):
            out.append(Clip(os.path.join(folder, f)))
    return out


if __name__ == "__main__":
    vee = Body(os.path.join(PLAY, "vee.glb"))
    body = Body(sys.argv[1])
    clips = load_clips(sys.argv[2] if len(sys.argv) > 2 else os.path.join(PLAY, "clips"))
    k, rows = stress(body, vee.pelvis_y, clips, step=3)
    print(body.path, "pelvis y", round(body.pelvis_y, 4), "k", round(k, 4))
    for r in rows:
        print("  %-12s frames %3d  lowest %+.3f m   most stretched edge x%.2f (frame %s)   99.99th percentile x%.2f" % r)
