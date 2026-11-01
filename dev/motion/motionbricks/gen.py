"""Generate MotionBricks SOMA motion for Counterstance's townsfolk and stand-ins, offline, on the CPU (the MotionBricks spike, 2026-11-01).

  nice -n 15 ~/.venvs/motionbricks/bin/python -I dev/motion/motionbricks/gen.py <motionbricks repo> <out dir> [scenario ...]

Each scenario is a list of targets the character is steered to, the way NVIDIA's docs/examples/locomotion_loop.py drives it (targets
placed ahead along a direction, a new generation when the direction turns or the motion runs out). The poses it played are written as
<out>/<scenario>.npz: world joint positions (Y up, metres, the 30 model joints) and world rotations (quaternions xyzw), 30 Hz.
"""
import sys, os, math, time

REPO, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mb_ort
wp, np, ORTSomaEngine = mb_ort.setup(REPO)
from motionbricks.io.bvh import load_bvh
from motionbricks.io.usd import load_skeleton_from_usd
from motionbricks.io.utils import SOMA_SKELETON_PRIM_PATH, get_asset_file
from motionbricks.model.contract import MODEL_POSES_PER_TOKEN
from motionbricks.model.soma.contract import SOMA_N1_FP32_ONNX_PATH, SOMA_N1_CONTRACT
from motionbricks.runtime.motion_player import GeneratedMotionPlayer
from motionbricks.runtime.target_pose import TargetPoseInferenceParams, adjust_target_pose_speed, place_target_poses
from motionbricks.utils.space_conversion_utils import FacingDirectionType, SpaceConverter
from motionbricks.utils.pose_utils import compute_world_poses

M = os.path.join(REPO, 'assets', 'motions', 'soma')
CLIPS = {
    'walk': 'locomotion/bs_1d_linear/Neutral_walk_forward_002__A057',
    'walk2': 'locomotion/bs_1d_linear/neutral_walk_ff_180_R_002__A536_M',
    'jog': 'locomotion/bs_1d_linear/neutral_jog_ff_180_R_001__A534',
    'idle': 'locomotion/idle/idle_loop_001__A268',
    'relax': 'locomotion/idle/legs_relax_002__A407',
    'look': 'locomotion/idle/neutral_looking_around_R_001__A542',
    'hurt': 'variations/injured_torso_grab_walk_ff_180_001__A549',
    'vault': 'jump/jump_over_obstacle_0_5m_R_001__A415',
}
UPDATE = 30.0
skel = load_skeleton_from_usd(get_asset_file('human', 'soma_base_skel_minimal_no_root.usd'), SOMA_SKELETON_PRIM_PATH)
to_rt = SpaceConverter(FacingDirectionType.MUJOCO).convert_transform(wp.transform_identity())  # model Y up -> world Z up, as the examples
_clips = {}
def clip(k):
    if k not in _clips: _clips[k] = load_bvh(os.path.join(M, CLIPS[k] + '.bvh'), skel)
    return _clips[k]

def window(k, t0, poses, root_offset=None):
    off = wp.mul(root_offset, to_rt) if root_offset is not None else to_rt
    for i in range(MODEL_POSES_PER_TOKEN): clip(k).sample(t0 + i / 30.0, poses[i], root_offset=off)

def canonical(k, t0, speed=None):
    """Four poses of clip k from t0, moved to the origin facing +X (the example's canonical_target); speed rescales the ground motion."""
    P = wp.empty((MODEL_POSES_PER_TOKEN, skel.num_joints), dtype=wp.transform)
    window(k, t0, P)
    r = P.numpy().reshape(4, -1)[:, :3]
    off = r[-1, :2] - r[0, :2]
    if np.linalg.norm(off) > 0.05: hd = math.atan2(off[1], off[0])
    else:  # standing: facing is the hip joints' left-to-right line crossed with up (world Z up: left x Z = forward)
        W = wp.empty_like(P); compute_world_poses(P, skel.parent_indices, W); w = W.numpy()[-1]
        l = w[skel.joint_index('LeftLeg'), :3] - w[skel.joint_index('RightLeg'), :3]; f = np.cross(l, [0.0, 0.0, 1.0]); hd = math.atan2(f[1], f[0])
    org = wp.transform(wp.vec3(r[0, 0], r[0, 1], 0.0), wp.quat_from_axis_angle(wp.vec3(0.0, 0.0, 1.0), hd))
    window(k, t0, P, root_offset=wp.transform_inverse(org))
    if speed: adjust_target_pose_speed(P, speed)
    return P

# A scenario: a start pose and a list of legs (seconds, target clip, clip time, speed m/s or 0 standing, direction in degrees from +X).
# An optional sixth value places the target that far ahead (the vault's crate). Moving legs place the target speed x lead ahead along the direction and regenerate as the locomotion example does; a standing leg
# places its pose once, at a point (stop/idle shift), and lets the motion play out.
SCEN = {
    # the townsfolk's walk up a street at their speed (1.1 to 1.25 m/s in town.js and day2.js), started from standing and stopped
    'town_walk': dict(start=('idle', 1.0), legs=[(1.2, 'walk', 1.8, 1.2, 0), (5.0, 'walk', 1.8, 1.2, 0), (2.5, 'idle', 2.0, 0, 0), (1.5, 'idle', 2.0, 0, 0)]),
    # the end of a townsperson's line: walking, then back the way they came (town.js TownFolk.tick flips w.dir)
    'town_turn': dict(start=('walk', 1.8), legs=[(2.5, 'walk', 1.8, 1.2, 0), (4.0, 'walk', 1.8, 1.2, 180)]),
    # standing at a shopfront: idle shifts, a look round, weight onto a leg
    'town_idle': dict(start=('idle', 1.0), legs=[(3.0, 'look', 2.0, 0, 0), (3.0, 'relax', 3.0, 0, 0), (3.0, 'look', 5.0, 0, 30), (3.0, 'idle', 4.0, 0, 0)]),
    # a hurt townsperson (Day 3's street after the fall): the injured walk
    'town_hurt': dict(start=('idle', 1.0), legs=[(6.0, 'hurt', 2.5, 0.9, 0)]),
    # the solo stand-in catching up to walk beside you: a jog that eases into the walk, then a stop beside you
    # FB-1183's vault: a townsperson (or the stand-in) over a waist-high crate on the way, NVIDIA's 0.5 m jump-over clip as the target
    'town_vault': dict(start=('walk', 1.8), legs=[(1.5, 'walk', 1.8, 1.3, 0), (1.6, 'vault', 3.1, 0, 0, 1.7), (2.5, 'walk', 1.8, 1.3, 0)]),
    'standin_catchup': dict(start=('idle', 1.0), legs=[(2.5, 'jog', 1.0, 2.6, 0), (3.0, 'walk', 1.8, 1.25, 0), (2.5, 'idle', 2.0, 0, 0)]),
}

def run(name, eng):
    S = SCEN[name]
    player = GeneratedMotionPlayer(eng, skel)
    cur = wp.clone(canonical(*S['start'])[MODEL_POSES_PER_TOKEN - 1])
    player.seed_history_from_pose(cur)
    fc = wp.zeros(4, dtype=wp.float32)
    settings = TargetPoseInferenceParams(transition_early_by_frames=4, num_poses_to_use=4)
    dt = 1.0 / UPDATE
    world = wp.empty(skel.num_joints, dtype=wp.transform)
    model_idx = [skel.joint_index(n) for n in SOMA_N1_CONTRACT.joint_names]
    pos, rot, contacts, legs_at = [], [], [], []
    gens, t_inf = 0, 0.0
    for leg in S['legs']:
        secs, k, ct, speed, deg, *more = leg
        ahead = more[0] if more else speed * 1.0  # (the example's lead: a second of travel; a standing pose at the spot, or where a leg says)
        d = np.array([math.cos(math.radians(deg)), math.sin(math.radians(deg)), 0.0], dtype=np.float32)
        tgt = canonical(k, ct, speed if speed > 0 else None); placed = wp.empty_like(tgt)
        legs_at.append(len(pos)); first = True
        for _ in range(round(secs * UPDATE)):
            p = cur.numpy()[0, :3] * np.array([1, 1, 0])
            if first or (speed > 0 and player.time_to_transition <= dt):
                g = p + d * ahead
                place_target_poses(wp.vec3(*g), wp.vec3(*d), tgt, placed)
                t0 = time.time(); player.generate(placed, settings); t_inf += time.time() - t0; gens += 1; first = False
            player.sample(dt, cur, fc)
            player.record_pose(dt, cur)
            compute_world_poses(cur, skel.parent_indices, world)
            w = world.numpy()[model_idx]
            pos.append(w[:, :3].copy()); rot.append(w[:, 3:7].copy()); contacts.append(fc.numpy().copy())
    pos, rot = np.array(pos), np.array(rot)
    # back to Y up (the game's and SOMA's model space): world Z up -> Y up
    inv = wp.transform_inverse(to_rt); qi = np.array(inv.q)
    R = np.array(wp.quat_to_matrix(inv.q)).reshape(3, 3)
    posY = pos @ R.T
    rotY = np.array([[_qmul(qi, q) for q in fr] for fr in rot])
    os.makedirs(OUT, exist_ok=True)
    np.savez_compressed(os.path.join(OUT, name + '.npz'), pos=posY.astype(np.float32), rot=rotY.astype(np.float32), contacts=np.array(contacts, np.float32),
                        joints=np.array(SOMA_N1_CONTRACT.joint_names), legs=np.array(legs_at), fps=UPDATE)
    print(f'{name}: {len(pos)} frames ({len(pos) / UPDATE:.1f} s), {gens} generations, {t_inf / max(gens, 1) * 1000:.0f} ms each on the CPU', flush=True)

def _qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz]

if __name__ == '__main__':
    names = sys.argv[3:] or list(SCEN)
    with ORTSomaEngine(os.path.join(REPO, SOMA_N1_FP32_ONNX_PATH) if not os.path.isabs(str(SOMA_N1_FP32_ONNX_PATH)) else SOMA_N1_FP32_ONNX_PATH, model_to_runtime=to_rt, threads=2) as eng:
        for n in names: run(n, eng)
