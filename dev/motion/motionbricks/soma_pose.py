"""Our rig's poses written into SOMA's layout, as MotionBricks context and target poses (HQ, 2026-11-01: targets from our own poses only).

ours.mjs gives, per frame, our solved bones as directions (the spine, the neck, each arm and leg segment) and the pelvis's, the chest's and
the face's facing. Each SOMA bone is turned from its rest direction onto ours, its twist set by a facing (two-vector alignment); the bones we
don't have (the clavicles, the hands, the feet, the fingers, the jaw, the eyes) ride their parent as in SOMA's rest pose, the feet kept flat.
SOMA's bone lengths stay SOMA's: only directions are taken. The hips are set so the lower ankle stands at SOMA's standing ankle height.
Game and SOMA model space agree: Y up, facing +Z, left +X.
"""
import numpy as np
from scipy.spatial.transform import Rotation

AIM = {  # joint: (input direction, input facing, child joint whose rest offset is the bone)
    'Spine1': ('spine', 'chestF', 'Spine2'), 'Spine2': ('spine', 'chestF', 'Chest'), 'Chest': ('spine', 'chestF', 'Neck1'),
    'Neck1': ('neck', 'chestF', 'Neck2'), 'Neck2': ('neck', 'chestF', 'Head'),
    'LeftArm': ('armL', 'chestF', 'LeftForeArm'), 'LeftForeArm': ('foreL', 'chestF', 'LeftHand'),
    'RightArm': ('armR', 'chestF', 'RightForeArm'), 'RightForeArm': ('foreR', 'chestF', 'RightHand'),
    'LeftLeg': ('thighL', 'pelvisF', 'LeftShin'), 'LeftShin': ('shinL', 'pelvisF', 'LeftFoot'),
    'RightLeg': ('thighR', 'pelvisF', 'RightShin'), 'RightShin': ('shinR', 'pelvisF', 'RightFoot'),
}
FOLLOW = {'LeftShoulder': 'Chest', 'RightShoulder': 'Chest', 'LeftHand': 'LeftForeArm', 'RightHand': 'RightForeArm'}  # rest offset to that joint's turn
ANKLE_STAND = 0.065  # SOMA's ankle over the ground with the foot flat (measured on generated standing frames, 2026-11-01)
Y, Z = np.array([0.0, 1.0, 0.0]), np.array([0.0, 0.0, 1.0])

def basis(d, v):
    d = d / np.linalg.norm(d); v = v - d * (v @ d); v = v / np.linalg.norm(v)
    return np.stack([d, v, np.cross(d, v)], axis=1)

def turn(d_rest, v_rest, d, v):
    return basis(np.asarray(d, float), np.asarray(v, float)) @ basis(d_rest, v_rest).T

class SomaWriter:
    def __init__(self, skel, ref_local, ref_world):
        """skel: SOMA's skeleton; ref_local, ref_world: its rest local and world transforms (N x 7: position, quaternion xyzw), model space."""
        self.n = skel.num_joints
        self.names = [skel.joint_name(i) for i in range(self.n)]
        self.parent = [skel.joint_parent(i) for i in range(self.n)]
        self.idx = {k: i for i, k in enumerate(self.names)}
        self.lt = ref_local[:, :3].copy()
        self.lr = Rotation.from_quat(ref_local[:, 3:7]).as_matrix()
        self.wp = ref_world[:, :3].copy()
        self.wr = Rotation.from_quat(ref_world[:, 3:7]).as_matrix()

    def pose(self, f, leg_scale):
        """One frame of ours.mjs -> SOMA local transforms (N x 7), the hips' transform in model space."""
        g = {k: np.asarray(v, float) for k, v in f.items() if isinstance(v, list) and len(v) == 3}
        W = [None] * self.n
        for i, name in enumerate(self.names):
            p = self.parent[i]
            if name == 'Hips': R = turn(Y, Z, Y, g['pelvisF']) @ self.wr[i]
            elif name in AIM:
                d, v, c = AIM[name]; dr = self.wp[self.idx[c]] - self.wp[i]
                R = turn(dr, Z, g[d], g[v]) @ self.wr[i]
            elif name == 'Head': R = turn(Z, Y, g['face'], Y) @ self.wr[i]
            elif name in FOLLOW: j = self.idx[FOLLOW[name]]; R = (W[j] @ self.wr[j].T) @ self.wr[i]
            elif name in ('LeftFoot', 'RightFoot'): R = turn(Y, Z, Y, g['pelvisF']) @ self.wr[i]  # flat, turned with the pelvis
            else: R = W[p] @ self.lr[i]
            W[i] = R
        L = np.zeros((self.n, 7))
        for i in range(self.n):
            p = self.parent[i]
            Rl = W[i] if p < 0 else W[p].T @ W[i]
            L[i, 3:7] = Rotation.from_matrix(Rl).as_quat()
            L[i, :3] = self.lt[i]
        # the hips: ours, at SOMA's size, then lifted so the lower ankle stands where SOMA's does (plus our own foot lift)
        hip = g['hip'] / leg_scale; L[0, :3] = hip
        P = self.fk(L)
        a = [P[self.idx['LeftFoot']][1] - g['ftL'][1] / leg_scale, P[self.idx['RightFoot']][1] - g['ftR'][1] / leg_scale]
        L[0, 1] += ANKLE_STAND - min(a)
        return L

    def fk(self, L):
        P, Rw = np.zeros((self.n, 3)), [None] * self.n
        for i in range(self.n):
            p = self.parent[i]; R = Rotation.from_quat(L[i, 3:7]).as_matrix()
            if p < 0: Rw[i] = R; P[i] = L[i, :3]
            else: Rw[i] = Rw[p] @ R; P[i] = P[p] + Rw[p] @ L[i, :3]
        return P
