"""Proof A6, clips from video: a motion from the jam's vidmo set (BVH, made from video) onto Vee's rig, written as a page clip.

  blender -b <clip_run.blend> --python vid_retarget.py -- [--tiles DIR] [--spread DEG] [--only-sheet] <name> [<name> ...]

  <name> is a source without its vidmo_ prefix: clyde_fire reads vidmo_clyde_fire.bvh and writes play/clips/vid_clyde_fire.glb and .json.
  --tiles DIR   also renders ten frames of each clip from the side and from the front (workbench, small) into DIR/<name>/, and writes
                DIR/<name>/report.json; vid_sheet.py puts them together into out/vid/<name>.jpg
  --spread DEG  turns both arms this far away from the body (the jam found Vee's fuller chest brought her arms through each other: it
                set her upper arms 8 degrees wider in the retarget pose). 0 by default.

The jam's own road for such motion was Unreal's IK Retargeter. This is the same thing done in Blender, so that the result sits on the
rig and in the reset and export the page's other clips came from (bake_clip.py): the rotation of each source joint away from its rest
is taken in the world, turned into Vee's axes, and put on her bone's own rest orientation (her bone roll never matters). Where Vee's
rest differs from the source's rest in a way that would show (the upper arm hangs 7 degrees below the T), the bone is first turned to the
source's direction. Legs, feet and torso keep her own rest, so that a flat source foot is her own standing foot. The hips take the
source's travel scaled by the ratio of leg lengths. The whole clip is turned about the vertical so that its first frame faces +X (the
torso's facing: the mean of the hip line and the shoulder line), set down so that its first frame stands on the floor with the middle of
its feet at the origin, and her lowest point is kept on the floor for the rest of the clip (the video's own height drifts: its feet are
within 7 cm of its floor in all sixteen, none jumps). Fingers, twist bones and the IK helper bones stay at rest.
Marks (frames counted from 1, as the other clips'): see marks(): a blow's `hit` is its hand's quickest moment, a thrust's the quickest
forward, a shot's the kick in the held arm, a reaction's the first frame it is driven; `recover` is the last frame the pose is near its
furthest from the first frame, when the clip then comes back.
"""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import vid_bvh as V                                   # noqa: E402

ROOT = os.path.dirname(HERE)                          # .../a6-play
CLIPS = ROOT + "/play/clips"
SRC_DIR = "D:/code/UnrealGameJam/Handoff/anim/vidmo/vidmo_%s.bvh"
FPS = 60                                              # the page's clips are written at 60 a second

ARGS = sys.argv[sys.argv.index("--") + 1:]
TILES = SPREAD = None
ONLY_SHEET = "--only-sheet" in ARGS
names = []
i = 0
while i < len(ARGS):
    if ARGS[i] == "--tiles":
        TILES = ARGS[i + 1]
        i += 2
    elif ARGS[i] == "--spread":
        SPREAD = float(ARGS[i + 1])
        i += 2
    elif ARGS[i].startswith("--"):
        i += 1
    else:
        names.append(ARGS[i])
        i += 1
SPREAD = SPREAD or 0.0

# what kind of moment each clip has (see marks() below)
KIND = {"clyde_fire": "shot", "clyde_shot": "shot", "clyde_guard": "recover", "clyde_hit": "react", "clyde_raise": "none", "clyde_cut": "blow",
        "guard": "none", "hit_hard": "react", "hit_light": "react", "parried": "react", "stagger": "react", "limp": "none", "knees": "none",
        "sweep": "blow", "thrust": "thrust", "lean": "none"}

# --- the rig, reset as bake_clip.py resets it ----------------------------------------------------------------------------------
scene = bpy.context.scene
her = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_white"][0]
place = her.parent
place.animation_data_clear()
place.location, place.rotation_euler, place.scale = (0, 0, 0), (0, 0, 0), (1, 1, 1)
her.animation_data_clear()
for pb in her.pose.bones:
    for c in list(pb.constraints):
        pb.constraints.remove(c)
    pb.rotation_mode = "QUATERNION"
    pb.location, pb.rotation_quaternion, pb.scale = (0, 0, 0), (1, 0, 0, 0), (1, 1, 1)
bpy.context.view_layer.update()
B = her.data.bones
assert np.allclose(np.array(her.matrix_world), np.eye(4), atol=1e-6), "the armature is not at the origin"
RM = {b.name: np.array(b.matrix_local) for b in B}                # rest places and turns, in the armature's space
PAR = {b.name: (b.parent.name if b.parent else None) for b in B}
ORDER = []


def _visit(n):
    ORDER.append(n)
    for b in B:
        if PAR[b.name] == n:
            _visit(b.name)


_visit([b.name for b in B if PAR[b.name] is None][0])
assert len(ORDER) == 68, len(ORDER)

body = bpy.data.objects["Body"]
nv = len(body.data.vertices)
co = np.empty(nv * 3)
body.data.vertices.foreach_get("co", co)
REST_V = (np.array(body.matrix_world) @ np.c_[co.reshape(nv, 3), np.ones(nv)].T).T[:, :3]
bone_ix = {n: k for k, n in enumerate(ORDER)}
gname = {g.index: g.name for g in body.vertex_groups}
SKIN_I, SKIN_W = np.zeros((nv, 4), int), np.zeros((nv, 4))
for v in body.data.vertices:
    gs = sorted(((g.weight, bone_ix[gname[g.group]]) for g in v.groups if gname[g.group] in bone_ix), reverse=True)[:4]
    s = sum(w for w, _ in gs) or 1.0
    for k, (w, b) in enumerate(gs):
        SKIN_I[v.index, k], SKIN_W[v.index, k] = b, w / s

# --- which of hers takes which of the source's ---------------------------------------------------------------------------------
DRIVEN = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head"]
SRC = {"pelvis": "Hips", "spine_01": "Spine1", "spine_02": "Spine2", "spine_03": "Chest", "head": "Head"}
ALIGN = {}                                                        # bone: (the child whose place gives its direction, the source's two joints)
for s, S in (("l", "Left"), ("r", "Right")):
    DRIVEN += ["clavicle_" + s, "upperarm_" + s, "lowerarm_" + s, "hand_" + s, "thigh_" + s, "calf_" + s, "foot_" + s, "ball_" + s]
    SRC.update({"clavicle_" + s: S + "Shoulder", "upperarm_" + s: S + "Arm", "lowerarm_" + s: S + "ForeArm", "hand_" + s: S + "Hand",
                "thigh_" + s: S + "Leg", "calf_" + s: S + "Shin", "foot_" + s: S + "Foot", "ball_" + s: S + "ToeBase"})
    ALIGN.update({"upperarm_" + s: ("lowerarm_" + s, S + "Arm", S + "ForeArm"), "lowerarm_" + s: ("hand_" + s, S + "ForeArm", S + "Hand"),
                  "hand_" + s: ("middle_01_" + s, S + "Hand", S + "HandMiddleEnd")})
DRIVEN.sort(key=ORDER.index)
C = np.array([[0.0, 0, 1], [1, 0, 0], [0, 1, 0]])                  # source axes (Y up, faces +Z, left +X) to Blender's (Z up, faces +X, left +Y)
Y0 = V.rot("Z", 90.0)                                              # Vee's rest faces -Y: turn her to +X


def rodrigues(a, b):
    """the least turn that takes direction a to direction b"""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v, c = np.cross(a, b), float(a @ b)
    if c < -0.999999:
        raise ValueError("opposite directions")
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx / (1 + c)


def heading(P, ix, f):
    """which way the torso faces at frame f, in degrees from +Z toward +X: the mean of the hip line's and the shoulder line's"""
    out = np.zeros(2)
    for a, b in (("LeftLeg", "RightLeg"), ("LeftArm", "RightArm")):
        l = P[f, ix[a]] - P[f, ix[b]]
        v = np.array([-l[2], l[0]])
        out += v / np.linalg.norm(v)
    return math.degrees(math.atan2(out[0], out[1]))


def fk(rot_basis, loc_basis):
    """pose matrices (K, 4, 4) of every bone in the armature's space, from the bases of the driven bones (the rest of them at rest)"""
    K = len(loc_basis)
    M = {}
    for n in ORDER:
        p = PAR[n]
        if p is None:
            M[n] = np.broadcast_to(RM[n], (K, 4, 4)).copy()
            continue
        rel = np.linalg.inv(RM[p]) @ RM[n]
        bm = np.broadcast_to(np.eye(4), (K, 4, 4)).copy()
        if n in rot_basis:
            bm[:, :3, :3] = rot_basis[n]
            if n == "pelvis":
                bm[:, :3, 3] = loc_basis
        M[n] = M[p] @ rel @ bm
    return M


def skin_z(M, frames):
    """lowest point of her body at each of the frames, by linear blend skinning"""
    out = np.zeros(len(frames))
    inv = {n: np.linalg.inv(RM[n]) for n in ORDER}
    vh = np.c_[REST_V, np.ones(nv)]
    for k, f in enumerate(frames):
        S = np.stack([M[n][f] @ inv[n] for n in ORDER])          # (68, 4, 4)
        zrow = S[SKIN_I][:, :, 2, :]                             # (nv, 4, 4): the z row of each influence
        z = np.einsum("nj,njc,nc->n", SKIN_W, zrow, vh)
        out[k] = z.min()
    return out


def retarget(bvh):
    pos, q = bvh.resample(FPS)
    K = len(pos)
    W, P = bvh.world(pos, q)
    ix = bvh.idx
    h0 = heading(P, ix, 0)
    Ry = V.rot("Y", -h0)                                           # the clip turned so that its first frame faces +Z, then C turns that to +X
    Wc = Ry @ W
    hips = (Ry @ (P[:, ix["Hips"]] - P[0, ix["Hips"]])[..., None])[..., 0]
    Lq = V.quat_to_mat(q)
    toe0 = {s: Lq[0, ix[s + "ToeBase"]] for s in ("Left", "Right")}
    rest = bvh.rest()
    Wsrc = {}
    for t, s in SRC.items():
        Wsrc[t] = Wc[:, ix[s]]
    for s, sl in (("Left", "l"), ("Right", "r")):                  # the toes bend by what they do beyond their first frame's bend
        Wsrc["ball_" + sl] = Wc[:, ix[s + "Foot"]] @ (toe0[s].T @ Lq[:, ix[s + "ToeBase"]])
    qa, qb = V.mat_to_quat(Wc[:, ix["Neck1"]]), V.mat_to_quat(Wc[:, ix["Neck2"]])
    Wsrc["neck_01"] = V.quat_to_mat(V.slerp(qa, qb, np.full(K, 0.5)))
    # the arms: turned first to the source's own rest directions, and then spread
    Kc = {}
    for t, (child, sa, sb) in ALIGN.items():
        d = (RM[child][:3, 3] - RM[t][:3, 3])
        e = rest[ix[sb]] - rest[ix[sa]]
        Kc[t] = rodrigues(Y0 @ d, C @ e)
    G = {}
    for t in DRIVEN:
        g = C @ Wsrc[t] @ C.T @ Kc.get(t, np.eye(3)) @ Y0 @ RM[t][:3, :3]
        if SPREAD and t.split("_")[0] in ("upperarm", "lowerarm", "hand"):
            sgn = 1.0 if t.endswith("_l") else -1.0
            g = V.rot("X", sgn * SPREAD) @ g
        G[t] = g
    rot_basis = {}
    for t in DRIVEN:
        p = PAR[t]
        Gp = G[p] if p in G else RM[p][:3, :3]
        rel = RM[p][:3, :3].T @ RM[t][:3, :3]
        rot_basis[t] = np.swapaxes(Gp @ rel, -1, -2) @ G[t]
    # the hips: her pelvis where her rest has it (turned to face +X), and the source's travel scaled by the legs' lengths
    leg_src = np.linalg.norm(bvh.offset[ix["LeftShin"]]) + np.linalg.norm(bvh.offset[ix["LeftFoot"]])
    leg_her = np.linalg.norm(RM["calf_l"][:3, 3] - RM["thigh_l"][:3, 3]) + np.linalg.norm(RM["foot_l"][:3, 3] - RM["calf_l"][:3, 3])
    r = leg_her / leg_src
    pel = Y0 @ RM["pelvis"][:3, 3] + r * (C @ hips[..., None])[..., 0]            # (K, 3)
    info = dict(frames=K, heading0=round(h0, 1), leg_ratio=round(r, 3), src_hips_rest=round(float(bvh.offset[0][1]), 3), src_hips_f0=round(float(P[0, ix["Hips"], 1]), 3))
    info["src_f0"] = {"hips_line": round(heading(P, ix, 0), 1)}
    return dict(rot=rot_basis, pel=pel, info=info, bvh_P=P, bvh_W=W, ix=ix, Ry=Ry, r=r)


def place(res):
    """the floor and the origin: set her down at frame 0, keep her lowest point on the floor, centre her feet at the origin"""
    pel, rot_basis = res["pel"].copy(), res["rot"]
    Rp = RM["pelvis"][:3, :3]

    def basis_loc(p):
        return (Rp.T @ (p - RM["pelvis"][:3, 3])[..., None])[..., 0]
    M = fk(rot_basis, basis_loc(pel))
    frames = list(range(len(pel)))
    z = skin_z(M, frames)
    z0 = -z[0]
    pel[:, 2] += z0
    z = z + z0
    # The source's height above the floor drifts (it comes from a video, and its feet are within 7 cm of its floor in every one of these
    # clips: none leaves the ground): her lowest point is kept on the floor, the fix fading out above 25 cm so that a real jump would
    # keep its air; smoothed so nothing pops
    box = lambda a, n: np.convolve(np.pad(a, n // 2, mode="edge"), np.ones(n) / n, mode="valid")
    w = np.clip((0.40 - z) / 0.15, 0.0, 1.0)
    snap = box(-z * w, 9)
    pel[:, 2] += snap
    z = z + snap
    lift = np.maximum(0.0, -(z + 0.004))                           # and where she would still sink more than 4 mm: lifted, smoothed, never less than needed
    lift = np.maximum(lift, box(lift, 9))
    pel[:, 2] += lift
    z = z + lift
    lift = lift + snap
    M = fk(rot_basis, basis_loc(pel))
    mid = (M["foot_l"][0, :2, 3] + M["foot_r"][0, :2, 3]) / 2
    pel[:, :2] -= mid
    M = fk(rot_basis, basis_loc(pel))
    return pel, basis_loc(pel), M, z, lift, z0


def marks(bvh, res, M):
    """frames (counted from 1) of the clip's key moment, from the motion itself (see the report)"""
    P, ix = res["bvh_P"], res["ix"]
    K = len(P)
    sm = lambda a, n: np.convolve(np.pad(a, n // 2, mode="edge"), np.ones(n) / n, mode="valid")
    rel = P - P[:, ix["Hips"]][:, None]
    D = sm(np.linalg.norm(rel - rel[0], axis=2).mean(1), 5)         # how far the pose is from its first frame
    hand = np.maximum(*[sm(np.linalg.norm(np.diff(P[:, ix[j]], axis=0, prepend=P[:1, ix[j]]), axis=1) * FPS, 5) for j in ("RightHand", "LeftHand")])
    dmax = D.max()
    plateau = np.where(D >= 0.9 * dmax)[0]
    out, why = {}, []
    kind = KIND.get(res["name"], "none")
    returns = D[-1] < 0.5 * dmax
    if kind in ("blow", "thrust"):                                # the quickest a hand goes, up to where the pose is furthest out; a thrust: the quickest forward
        best = None
        h0 = math.radians(res["info"]["heading0"])
        fwd = np.array([math.sin(h0), 0.0, math.cos(h0)])           # the way the torso faces at the first frame, in the source's axes
        for j in ("RightHand", "LeftHand"):
            vel = np.gradient(P[:, ix[j]], axis=0) * FPS
            spd = sm(np.linalg.norm(vel, axis=1) if kind == "blow" else vel @ fwd, 5)
            spd[plateau[-1] + 1:] = -1.0
            if best is None or spd.max() > best[0]:
                best = (float(spd.max()), int(spd.argmax()), j)
        out["hit"] = best[1] + 1
        why.append("hit: the frame the %s is quickest %s (%.1f m/s), looking up to the end of the furthest-out part of the clip%s" % (
            best[2], "forward" if kind == "thrust" else "in any direction", best[0], " (the quick pull-back before the thrust is a bigger speed but not forward)" if kind == "thrust" else ""))
    elif kind == "shot":
        lo = plateau[0] + 20 if len(plateau) and dmax > 0.05 else 0
        hi = plateau[-1] - 30 if len(plateau) and dmax > 0.05 else K - 1
        seg = hand[lo:hi + 1]
        out["hit"] = int(lo + seg.argmax()) + 1
        why.append("hit: the quickest the hand moves while the arm is held up (%.2f m/s), the kick of the shot, in the held part (frames %d-%d: the first third of a second, while the arm settles, and the last half second, the arm coming down, are left out)" % (seg.max(), lo + 1, hi + 1))
    elif kind == "react":
        rate = sm(np.abs(np.gradient(D)) * FPS, 5)
        out["hit"] = int(np.where(rate >= 0.2 * rate.max())[0][0]) + 1
        why.append("hit: the first frame the pose is driven away from where it stood (rate of change of the pose reaches 20%% of its peak, %.2f/s)" % rate.max())
    if kind in ("blow", "thrust", "react", "recover") and returns:
        out["recover"] = int(plateau[-1]) + 1
        why.append("recover: the last frame the pose is within 10%% of its furthest from the first frame (%.2f m), after which it comes back (ends %.2f m)" % (dmax, D[-1]))
    elif kind in ("blow", "thrust", "react", "recover"):
        why.append("no recover: the clip ends %.2f m from its first frame (furthest %.2f)" % (D[-1], dmax))
    return out, why, D, hand


def sink_info(z, lift):
    return dict(min_z_after=round(float(z.min()), 4), max_raise=round(float(lift.max()), 4), max_lowering=round(float(-lift.min()), 4), frames_moved=int((np.abs(lift) > 1e-3).sum()),
                max_step_per_frame=round(float(np.abs(np.diff(lift)).max()), 4), correction_curve=[round(float(x), 3) for x in lift[::6]],
                lowest_point_curve=[round(float(x), 3) for x in z[::6]])


def write_keys(basis_rot, basis_loc):
    K = len(basis_loc)
    scene.render.fps = FPS
    scene.frame_start, scene.frame_end = 1, K
    prev = {}
    for f in range(K):
        for t in DRIVEN:
            qb = Matrix(basis_rot[t][f].tolist()).to_quaternion()
            if t in prev and qb.dot(prev[t]) < 0:
                qb.negate()
            prev[t] = qb
            pb = her.pose.bones[t]
            pb.rotation_quaternion = qb
            pb.keyframe_insert("rotation_quaternion", frame=f + 1)
            if t == "pelvis":
                pb.location = basis_loc[f].tolist()
                pb.keyframe_insert("location", frame=f + 1)


def check_against_blender(M, frames):
    worst = 0.0
    for f in frames:
        scene.frame_set(f + 1)
        for n in ("hand_r", "hand_l", "head", "foot_l", "ball_r", "spine_03"):
            worst = max(worst, float(np.abs(np.array(her.pose.bones[n].matrix) - M[n][f]).max()))
    return worst


def export(path):
    bpy.ops.object.select_all(action="DESELECT")
    her.hide_set(False)
    her.select_set(True)
    bpy.context.view_layer.objects.active = her
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_animations=True,
                              export_animation_mode="SCENE", export_frame_range=True, export_force_sampling=True, export_optimize_animation_size=False)


def render_tiles(name, M, K, outdir, mk, size=260):
    os.makedirs(outdir, exist_ok=True)
    for o in bpy.data.objects:
        if o.type == "MESH" and o.name != "Body":
            o.hide_render = True
    sh = scene.display.shading
    sh.light, sh.color_type, sh.single_color = "STUDIO", "SINGLE", (0.80, 0.80, 0.84)
    sh.show_shadows, sh.show_cavity, sh.show_object_outline = False, False, True
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False
    scene.world.color = (0.60, 0.62, 0.66)
    pel = M["pelvis"][:, :3, 3]
    xs, ys = pel[:, 0], pel[:, 1]
    reach = 0.9                                                    # the body's reach about the hips, sideways
    span = max(xs.max() - xs.min(), ys.max() - ys.min()) + 2 * reach
    S = max(2.0, span)
    cx, cy, cz = (xs.max() + xs.min()) / 2, (ys.max() + ys.min()) / 2, 0.95
    cams = {}
    for kind, loc, eul in (("s", (cx, -8.0, cz), (math.pi / 2, 0, 0)), ("f", (8.0, cy, cz), (math.pi / 2, 0, math.pi / 2))):
        cd = bpy.data.cameras.new("vid_" + kind)
        cd.type, cd.ortho_scale, cd.clip_end = "ORTHO", S, 100.0
        co_ = bpy.data.objects.new("vid_cam_" + kind, cd)
        scene.collection.objects.link(co_)
        co_.location, co_.rotation_euler = loc, eul
        cams[kind] = co_
    frames = sorted(set([int(round(x)) for x in np.linspace(1, K, 10)] + list(mk.values())))      # ten evenly spaced, and the marked frames
    for f in frames:
        scene.frame_set(f)
        for kind, cam in cams.items():
            scene.camera = cam
            scene.render.filepath = "%s/%s_%04d.png" % (outdir, kind, f)
            bpy.ops.render.render(write_still=True)
    for cam in cams.values():
        bpy.data.objects.remove(cam, do_unlink=True)
    return dict(S=round(float(S), 3), cx=round(float(cx), 3), cy=round(float(cy), 3), cz=cz, size=size, frames=frames)


for name in names:
    bvh = V.Bvh(SRC_DIR % name)
    res = retarget(bvh)
    res["name"] = name
    pel, loc, M, z, lift, z0 = place(res)
    K = len(pel)
    mk, why, D, hand = marks(bvh, res, M)
    # her joints against the source's (about the hips, scaled by the legs): a side swapped or a limb turned the wrong way shows here
    match = {}
    for hers, theirs in (("hand_l", "LeftHand"), ("hand_r", "RightHand"), ("lowerarm_l", "LeftForeArm"), ("lowerarm_r", "RightForeArm"), ("head", "Head"),
                         ("calf_l", "LeftShin"), ("calf_r", "RightShin"), ("foot_l", "LeftFoot"), ("foot_r", "RightFoot"), ("spine_03", "Chest")):
        want = res["r"] * (C @ (res["Ry"] @ (res["bvh_P"][:, res["ix"][theirs]] - res["bvh_P"][:, 0])[..., None]))[..., 0]
        got = M[hers][:, :3, 3] - M["pelvis"][:, :3, 3]
        e = np.linalg.norm(got - want, axis=1)
        match[hers] = [round(float(e.mean()), 3), round(float(e.max()), 3)]
    hitdir = None
    if "hit" in mk:                                                # which way the quicker hand is going at the hit, in degrees from +X (positive: toward her left)
        f = min(max(mk["hit"] - 1, 1), K - 2)
        best = max(("hand_r", "hand_l"), key=lambda h: np.linalg.norm(M[h][f + 1, :3, 3] - M[h][f - 1, :3, 3]))
        v = M[best][f + 1, :2, 3] - M[best][f - 1, :2, 3]
        hitdir = "%s %.0f deg" % (best, math.degrees(math.atan2(v[1], v[0])))
    # her heading afterwards, from her own hips and shoulders
    def her_heading(f):
        v = np.zeros(2)
        for a, b in (("thigh_l", "thigh_r"), ("upperarm_l", "upperarm_r")):
            l = M[a][f, :2, 3] - M[b][f, :2, 3]
            u = np.array([l[1], -l[0]])
            v += u / np.linalg.norm(u)
        return math.degrees(math.atan2(v[1], v[0]))
    report = dict(name=name, **res["info"], marks=mk, why=why, hit_direction=hitdir, her_heading0=round(her_heading(0), 2), floor=sink_info(z, lift), joint_error_mean_max=match, z0=round(float(z0), 4),
                  pelvis_xy_range=[[round(float(a), 3) for a in M["pelvis"][:, :2, 3].min(0)], [round(float(a), 3) for a in M["pelvis"][:, :2, 3].max(0)]],
                  pelvis_z_range=[round(float(M["pelvis"][:, 2, 3].min()), 3), round(float(M["pelvis"][:, 2, 3].max()), 3)],
                  src_travel=round(float(np.linalg.norm((res["bvh_P"][:, 0] - res["bvh_P"][0, 0])[:, [0, 2]], axis=1).max()), 3),
                  D=[round(float(x), 3) for x in D[::6]], hand=[round(float(x), 2) for x in hand[::6]])
    write_keys(res["rot"], loc)
    report["blender_vs_numpy_pose_error"] = round(check_against_blender(M, [0, K // 3, K - 1]), 6)
    scene.frame_set(1)
    if not ONLY_SHEET:
        glb = "%s/vid_%s.glb" % (CLIPS, name)
        export(glb)
        meta = {"name": "vid_" + name, "fps": FPS, "frames": K, "loop": False, "marks": mk, "play": {},
                "source": "vidmo_%s.bvh (D:/code/UnrealGameJam/Handoff/anim/vidmo), tools/vid_retarget.py%s" % (name, (", arms spread %.0f degrees" % SPREAD) if SPREAD else "")}
        json.dump(meta, open("%s/vid_%s.json" % (CLIPS, name), "w"))
    if TILES:
        report["view"] = render_tiles(name, M, K, "%s/%s" % (TILES, name), mk)
        json.dump(report, open("%s/%s/report.json" % (TILES, name), "w"))
    if her.animation_data and her.animation_data.action:
        act = her.animation_data.action
        her.animation_data_clear()
        bpy.data.actions.remove(act)
    print("VID", json.dumps({k: v for k, v in report.items() if k not in ("D", "hand")}))
    for pb in her.pose.bones:
        pb.rotation_quaternion, pb.location = (1, 0, 0, 0), (0, 0, 0)
