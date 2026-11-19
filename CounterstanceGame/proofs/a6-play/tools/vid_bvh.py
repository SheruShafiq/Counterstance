"""Proof A6, clips from video: read a BVH from the jam's vidmo set (D:\\code\\UnrealGameJam\\Handoff\\anim\\vidmo) and give its joints back
as numbers: the skeleton, the pose at any time (resampled to the page's 60 a second), and the world places and turns of every joint.

The files are the SOMA skeleton (Hips, Spine1, ..., 30 joints) written by the jam's gem_to_bvh_cam.py: centimetres, Y up, the figure
facing +Z with its left side on +X, 30 frames a second, every joint's rest turn zero (so a joint's world turn at the rest pose is
the identity, and its turn in a frame is also its turn away from the rest). Rotation channels are Z X Y, applied as Rz Rx Ry.
Pure numpy: used inside Blender (vid_retarget.py) and outside it (vid_check.py).
"""
import numpy as np

AX = {"X": 0, "Y": 1, "Z": 2}


def rot(axis, deg):
    """rotation matrices about one axis, for an array of angles in degrees: shape (..., 3, 3)"""
    a = np.radians(np.asarray(deg, float))
    c, s = np.cos(a), np.sin(a)
    m = np.zeros(a.shape + (3, 3))
    m[..., 0, 0] = m[..., 1, 1] = m[..., 2, 2] = 1.0
    i, j = [k for k in range(3) if k != AX[axis]]
    m[..., i, i], m[..., i, j], m[..., j, i], m[..., j, j] = c, -s, s, c
    if axis == "Y":                                   # the right-handed pair for Y runs the other way round
        m[..., i, j], m[..., j, i] = s, -s
    return m


def mat_to_quat(m):
    """(..., 3, 3) to (..., 4) as w, x, y, z (Shepperd's method, vectorised)"""
    m = np.asarray(m, float)
    t = m[..., 0, 0] + m[..., 1, 1] + m[..., 2, 2]
    q = np.zeros(m.shape[:-2] + (4,))
    c0 = t > 0
    c1 = ~c0 & (m[..., 0, 0] >= m[..., 1, 1]) & (m[..., 0, 0] >= m[..., 2, 2])
    c2 = ~c0 & ~c1 & (m[..., 1, 1] >= m[..., 2, 2])
    c3 = ~c0 & ~c1 & ~c2
    with np.errstate(all="ignore"):
        s = np.sqrt(np.maximum(1.0 + t, 1e-12)) * 2
        q0 = np.stack([0.25 * s, (m[..., 2, 1] - m[..., 1, 2]) / s, (m[..., 0, 2] - m[..., 2, 0]) / s, (m[..., 1, 0] - m[..., 0, 1]) / s], -1)
        s = np.sqrt(np.maximum(1.0 + m[..., 0, 0] - m[..., 1, 1] - m[..., 2, 2], 1e-12)) * 2
        q1 = np.stack([(m[..., 2, 1] - m[..., 1, 2]) / s, 0.25 * s, (m[..., 0, 1] + m[..., 1, 0]) / s, (m[..., 0, 2] + m[..., 2, 0]) / s], -1)
        s = np.sqrt(np.maximum(1.0 + m[..., 1, 1] - m[..., 0, 0] - m[..., 2, 2], 1e-12)) * 2
        q2 = np.stack([(m[..., 0, 2] - m[..., 2, 0]) / s, (m[..., 0, 1] + m[..., 1, 0]) / s, 0.25 * s, (m[..., 1, 2] + m[..., 2, 1]) / s], -1)
        s = np.sqrt(np.maximum(1.0 + m[..., 2, 2] - m[..., 0, 0] - m[..., 1, 1], 1e-12)) * 2
        q3 = np.stack([(m[..., 1, 0] - m[..., 0, 1]) / s, (m[..., 0, 2] + m[..., 2, 0]) / s, (m[..., 1, 2] + m[..., 2, 1]) / s, 0.25 * s], -1)
    for c, qq in ((c0, q0), (c1, q1), (c2, q2), (c3, q3)):
        q[c] = qq[c]
    return q / np.linalg.norm(q, axis=-1, keepdims=True)


def quat_to_mat(q):
    q = np.asarray(q, float)
    w, x, y, z = q[..., 0], q[..., 1], q[..., 2], q[..., 3]
    m = np.empty(q.shape[:-1] + (3, 3))
    m[..., 0, 0], m[..., 0, 1], m[..., 0, 2] = 1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)
    m[..., 1, 0], m[..., 1, 1], m[..., 1, 2] = 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)
    m[..., 2, 0], m[..., 2, 1], m[..., 2, 2] = 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)
    return m


def slerp(a, b, u):
    """quaternions (..., 4) a to b at u (broadcast), the short way round"""
    d = np.sum(a * b, -1, keepdims=True)
    b = np.where(d < 0, -b, b)
    d = np.abs(d)
    u = np.asarray(u, float)[..., None]
    th = np.arccos(np.clip(d, -1, 1))
    st = np.sin(th)
    near = st < 1e-6
    wa = np.where(near, 1 - u, np.sin((1 - u) * th) / np.where(near, 1, st))
    wb = np.where(near, u, np.sin(u * th) / np.where(near, 1, st))
    q = wa * a + wb * b
    return q / np.linalg.norm(q, axis=-1, keepdims=True)


class Bvh:
    def __init__(self, path):
        self.path = path
        self.names, self.parent, self.offset, self.order = [], [], [], []
        toks = open(path).read().split()
        i, stack, self.nchan = 0, [], []
        while toks[i] != "MOTION":
            t = toks[i]
            if t in ("ROOT", "JOINT"):
                self.names.append(toks[i + 1])
                self.parent.append(stack[-1] if stack else -1)
                stack.append(len(self.names) - 1)
                i += 2
            elif t == "End":
                i += 2                                # End Site
                depth = 0
                while True:
                    if toks[i] == "{":
                        depth += 1
                    elif toks[i] == "}":
                        depth -= 1
                        if depth == 0:
                            break
                    i += 1
                i += 1
            elif t == "OFFSET":
                self.offset.append([float(x) for x in toks[i + 1:i + 4]])
                i += 4
            elif t == "CHANNELS":
                n = int(toks[i + 1])
                ch = toks[i + 2:i + 2 + n]
                self.nchan.append(ch)
                self.order.append("".join(c[0] for c in ch if c.endswith("rotation")))
                i += 2 + n
            elif t == "}":
                stack.pop()
                i += 1
            else:
                i += 1                                # "{" and HIERARCHY
        i += 1
        assert toks[i] == "Frames:"
        self.F = int(toks[i + 1])
        assert toks[i + 2] == "Frame" and toks[i + 3] == "Time:"
        self.dt = float(toks[i + 4])
        data = np.array(toks[i + 5:], float)
        ncol = sum(len(c) for c in self.nchan)
        data = data.reshape(self.F, ncol)
        self.offset = np.array(self.offset) * 0.01            # metres
        n = len(self.names)
        self.rootpos = data[:, 0:3] * 0.01
        assert self.nchan[0][:3] == ["Xposition", "Yposition", "Zposition"]
        col = 0
        R = np.zeros((self.F, n, 3, 3))
        for j in range(n):
            ch = self.nchan[j]
            rots = [(c[0], data[:, col + k]) for k, c in enumerate(ch) if c.endswith("rotation")]
            m = np.broadcast_to(np.eye(3), (self.F, 3, 3)).copy()
            for ax, deg in rots:                          # first channel listed is the outermost turn
                m = m @ rot(ax, deg)
            R[:, j] = m
            col += len(ch)
        self.R = R                                        # local turns per frame
        self.q = mat_to_quat(R)
        self.idx = {nm: k for k, nm in enumerate(self.names)}

    def resample(self, fps=60):
        """root places (K, 3) and local quaternions (K, n, 4) at fps, from time 0 to the last frame"""
        T = (self.F - 1) * self.dt
        K = int(np.floor(T * fps + 1e-6)) + 1
        u = np.arange(K) / fps / self.dt
        i0 = np.minimum(np.floor(u + 1e-9).astype(int), self.F - 2)
        f = u - i0
        pos = self.rootpos[i0] * (1 - f)[:, None] + self.rootpos[i0 + 1] * f[:, None]
        q = slerp(self.q[i0], self.q[i0 + 1], f[:, None])
        return pos, q

    def world(self, pos, q):
        """world turns (K, n, 3, 3) and places (K, n, 3) for root places pos (K, 3) and local quaternions q (K, n, 4)"""
        L = quat_to_mat(q)
        K, n = L.shape[:2]
        W = np.zeros((K, n, 3, 3))
        P = np.zeros((K, n, 3))
        for j in range(n):
            p = self.parent[j]
            if p < 0:
                W[:, j] = L[:, j]
                P[:, j] = pos
            else:
                W[:, j] = W[:, p] @ L[:, j]
                P[:, j] = P[:, p] + (W[:, p] @ self.offset[j][:, None])[..., 0]
        return W, P

    def rest(self):
        """places of every joint in the rest pose (hips at their offset)"""
        P = np.zeros((len(self.names), 3))
        for j in range(len(self.names)):
            p = self.parent[j]
            P[j] = self.offset[j] if p < 0 else P[p] + self.offset[j]
        return P
