"""Proof A3: put two solved motions (BVH on the 30-joint SOMA skeleton, from GEM-X) onto two copies of Vee's
MakeHuman body and render them from the side, as the video was shot.

  blender -b --factory-startup <vee_mh_hair.blend> --python retarget_pair.py -- <her.bvh> <him.bvh> <out_dir> [gap_m]

Method per bone and frame: the source bone's world rotation since its rest pose, applied to the target bone's rest
pose after turning the target's rest direction onto the source's (so an A-pose body takes a T-pose skeleton's
motion). Fingers are left at rest: the solver gives none. No hand props. The two figures are placed facing each
other `gap_m` apart; their contact is NOT solved here.
"""
import sys
import bpy
from mathutils import Matrix, Vector

her_bvh, him_bvh, out_dir = sys.argv[sys.argv.index("--") + 1:][:3]
rest = sys.argv[sys.argv.index("--") + 4:]
GAP = float(rest[0]) if rest else 3.4
import json
TRACK = json.load(open(rest[1])) if len(rest) > 1 else None   # lateral travel from the video, metres from frame centre

MAP = {  # SOMA joint -> (MakeHuman bone, SOMA joint that gives its direction, MakeHuman bone that gives its direction)
    "Hips": ("pelvis", "Spine1", "spine_01"), "Spine1": ("spine_01", "Spine2", "spine_02"),
    "Spine2": ("spine_02", "Chest", "spine_03"), "Chest": ("spine_03", "Neck1", "neck_01"),
    "Neck1": ("neck_01", "Head", "head"), "Head": ("head", None, None),
}
for S, s in (("Left", "l"), ("Right", "r")):
    MAP.update({
        S + "Shoulder": ("clavicle_" + s, S + "Arm", "upperarm_" + s), S + "Arm": ("upperarm_" + s, S + "ForeArm", "lowerarm_" + s),
        S + "ForeArm": ("lowerarm_" + s, S + "Hand", "hand_" + s), S + "Hand": ("hand_" + s, S + "HandMiddleEnd", "middle_01_" + s),
        S + "Leg": ("thigh_" + s, S + "Shin", "calf_" + s), S + "Shin": ("calf_" + s, S + "Foot", "foot_" + s),
        S + "Foot": ("foot_" + s, S + "ToeBase", "ball_" + s),
    })
ORDER = ["Hips", "Spine1", "Spine2", "Chest", "Neck1", "Head"] + [S + n for S in ("Left", "Right") for n in
         ("Shoulder", "Arm", "ForeArm", "Hand", "Leg", "Shin", "Foot")]

scene = bpy.context.scene
blend = "D:/code/MeProjects/CounterstanceGame/proofs/a3-animate/onbody/vee_copy.blend"
rig_her = bpy.data.objects["Human.rig"]
before = set(bpy.data.objects)
with bpy.data.libraries.load(blend) as (src, dst):
    dst.objects = [n for n in src.objects if n in ("Human", "Human.rig", "Vee_hair")]
for o in dst.objects:
    scene.collection.objects.link(o)
rig_him = [o for o in set(bpy.data.objects) - before if o.type == "ARMATURE"][0]


def import_bvh(path):
    old = set(bpy.data.objects)
    try:
        bpy.ops.import_anim.bvh(filepath=path, global_scale=0.01, axis_forward="-Z", axis_up="Y",
                                update_scene_fps=True, update_scene_duration=True)
    except AttributeError:
        import addon_utils
        addon_utils.enable("io_anim_bvh")
        bpy.ops.import_anim.bvh(filepath=path, global_scale=0.01, axis_forward="-Z", axis_up="Y",
                                update_scene_fps=True, update_scene_duration=True)
    return [o for o in set(bpy.data.objects) - old if o.type == "ARMATURE"][0]


def retarget(src, tgt):
    f0, f1 = int(src.animation_data.action.frame_range[0]), int(src.animation_data.action.frame_range[1])
    sw, tw = src.matrix_world.copy(), tgt.matrix_world.copy()
    tloc, tscale = tw.translation.copy(), tw.to_scale()[0]
    srest_q = {n: (sw @ src.data.bones[n].matrix_local).to_quaternion() for n in MAP}
    shead = {b.name: sw @ b.head_local for b in src.data.bones}
    tb = tgt.data.bones
    D = {}
    for n, (t, sc, tc) in MAP.items():
        if sc is None:
            D[n] = None
            continue
        sd = (shead[sc] - shead[n]).normalized()
        td = ((tw @ tb[tc].head_local) - (tw @ tb[t].head_local)).normalized()
        D[n] = td.rotation_difference(sd)
    trest_q = {t: (tw @ tb[t].matrix_local).to_quaternion() for t, _, _ in MAP.values()}
    k = (tw @ tb["pelvis"].head_local).z / shead["Hips"].z
    for pb in tgt.pose.bones:
        pb.rotation_mode = "QUATERNION"
    start = None
    for f in range(f0, f1 + 1):
        scene.frame_set(f)
        arm = {"Root": tb["Root"].matrix_local.copy()}          # armature-space matrices of posed target bones
        for n in ORDER:
            t = MAP[n][0]
            spb = src.pose.bones[n]
            sq = (sw @ spb.matrix).to_quaternion()
            delta = sq @ srest_q[n].inverted()
            qw = delta @ (D[n] @ trest_q[t] if D[n] is not None else trest_q[t])
            bone = tb[t]
            parent_m = arm[bone.parent.name]
            L = bone.parent.matrix_local.inverted() @ bone.matrix_local
            base = parent_m @ L
            pb = tgt.pose.bones[t]
            if n == "Hips":
                p = (sw @ spb.matrix).translation
                if start is None:
                    start = Vector((p.x, p.y, 0.0))
                p = (p - start) * k
                if TRACK:
                    p = Vector((0.0, 0.0, p.z))                    # sideways travel comes from the video, below
                head = Vector(((p.x) / tscale, (p.y) / tscale, (p.z - tloc.z) / tscale))
                m = Matrix.Translation(head) @ qw.to_matrix().to_4x4()
                basis = base.inverted() @ m
                pb.location = basis.translation
                pb.rotation_quaternion = basis.to_quaternion()
                pb.keyframe_insert("location", frame=f)
            else:
                bq = base.to_quaternion().inverted() @ qw
                pb.rotation_quaternion = bq
                m = base @ bq.to_matrix().to_4x4()
            pb.keyframe_insert("rotation_quaternion", frame=f)
            arm[t] = m
            if n.endswith("Foot"):                                   # toes ride the foot
                tt = "ball_" + t[-1]
                arm[tt] = m @ (bone.matrix_local.inverted() @ tb[tt].matrix_local)
    return f0, f1


src_her, src_him = import_bvh(her_bvh), import_bvh(him_bvh)
f0, f1 = retarget(src_her, rig_her)
retarget(src_him, rig_him)
for s in (src_her, src_him):
    s.hide_render = True

# place them as the video was shot: she on the left facing right (+X), he on the right facing left
import math
for rig, x, yaw in ((rig_her, -GAP / 2, math.pi / 2), (rig_him, GAP / 2, -math.pi / 2)):
    e = bpy.data.objects.new("place_" + rig.name, None)
    scene.collection.objects.link(e)
    e.location = (x, 0, 0)
    e.rotation_euler = (0, 0, yaw)
    rig.parent = e
    if TRACK:
        tr = TRACK['white' if rig == rig_her else 'red']
        for i, xv in enumerate(tr):
            e.location = (xv, 0, 0)
            e.keyframe_insert('location', frame=f0 + i)
for o in bpy.data.objects:
    if o.type == "MESH":
        o.color = (0.75, 0.05, 0.05, 1) if (o.parent == rig_him) else (0.05, 0.05, 0.06, 1)

bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
bpy.context.object.color = (0.78, 0.78, 0.78, 1)
cam = bpy.data.objects.new("sidecam", bpy.data.cameras.new("sidecam"))
if cam.name not in scene.collection.objects:
    try:
        scene.collection.objects.link(cam)
    except RuntimeError:
        pass
cam.location = (0, -6.4, 1.0)
cam.rotation_euler = (math.radians(90), 0, 0)
cam.data.type = "PERSP"
cam.data.lens = 50
cam.data.sensor_width = 36
scene.camera = cam
scene.render.engine = "BLENDER_WORKBENCH"
sh = scene.display.shading
sh.light = "STUDIO"
sh.color_type = "OBJECT"
sh.show_shadows = True
sh.show_object_outline = True
scene.world = scene.world or bpy.data.worlds.new("w")
scene.world.color = (0.85, 0.85, 0.85)
scene.render.resolution_x, scene.render.resolution_y = 1280, 720
scene.render.resolution_percentage = 100
scene.render.film_transparent = False
scene.frame_start, scene.frame_end = f0, f1
scene.render.image_settings.file_format = "JPEG"
scene.render.filepath = out_dir.rstrip("/\\") + "/f_"
bpy.ops.render.render(animation=True)
bpy.ops.wm.save_as_mainfile(filepath=out_dir.rstrip("/\\") + "/pair.blend")
print("DONE frames", f0, f1, "fps", scene.render.fps)
