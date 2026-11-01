"""MotionBricks npz -> JSON the Node retarget reads (the MotionBricks spike, 2026-11-01).

  ~/.venvs/motionbricks/bin/python -I dev/motion/motionbricks/export.py <motionbricks repo> <out dir>

Per frame: the joints the game's rig needs (Y up, metres) and the head's forward (its world rotation applied to the rest pose's forward,
SOMA's rest faces +Z).
"""
import sys, os, json, glob
REPO, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mb_ort
wp, np, _ = mb_ort.setup(REPO)
from motionbricks.io.usd import load_skeleton_from_usd
from motionbricks.io.utils import SOMA_SKELETON_PRIM_PATH, get_asset_file
from motionbricks.utils.pose_utils import compute_world_poses

skel = load_skeleton_from_usd(get_asset_file('human', 'soma_base_skel_minimal_no_root.usd'), SOMA_SKELETON_PRIM_PATH)
W = wp.empty(skel.num_joints, dtype=wp.transform); compute_world_poses(skel.reference_local_transforms, skel.parent_indices, W)
ref = W.numpy()
KEEP = ['Hips', 'Chest', 'Neck1', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftLeg', 'LeftShin', 'LeftFoot', 'LeftToeBase', 'RightLeg', 'RightShin', 'RightFoot', 'RightToeBase']

def qrot(q, v):
    x, y, z, w = q; u = np.array([x, y, z]); return v + 2 * np.cross(u, np.cross(u, v) + w * v)
def qinv(q): return np.array([-q[0], -q[1], -q[2], q[3]])
def qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return np.array([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz])

q0 = ref[skel.joint_index('Head'), 3:7]
for f in sorted(glob.glob(os.path.join(OUT, '*.npz'))):
    d = np.load(f); J = list(d['joints']); P, Q = d['pos'], d['rot']
    hf = np.array([qrot(qmul(Q[i, J.index('Head')], qinv(q0)), np.array([0.0, 0.0, 1.0])) for i in range(len(P))])
    o = {'fps': float(d['fps']), 'legs': d['legs'].tolist(), 'headF': np.round(hf, 4).tolist(), 'contacts': np.round(d['contacts'], 3).tolist(),
         'j': {k: np.round(P[:, J.index(k)], 4).tolist() for k in KEEP}}
    json.dump(o, open(f[:-4] + '.json', 'w'))
    print(os.path.basename(f), len(P), 'frames')
