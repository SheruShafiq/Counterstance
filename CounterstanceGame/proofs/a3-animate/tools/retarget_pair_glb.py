"""Proof A3: two solved motions (BVH on the 30-joint SOMA skeleton, from GEM-X) onto two copies of a rigged GLB body
with Unreal-style bone names (pelvis, spine_01.., upperarm_l..), rendered from the side as the video was shot.

  blender -b --factory-startup --python retarget_pair_glb.py -- <body.glb> <her.bvh> <him.bvh> <out_dir> <track_x.json>

Same method as retarget_pair.py: per bone and frame, the source bone's world rotation since its rest pose, applied to
the target's rest pose after turning the target's rest direction onto the source's. Sideways travel comes from the
video (track_x.json, metres from the frame centre); height comes from the solve. Fingers stay at rest. No props.
"""
import json
import math
import sys
import bpy
from mathutils import Matrix, Vector

body_glb, her_bvh, him_bvh, out_dir, track_path = sys.argv[sys.argv.index("--") + 1:][:5]
TRACK = json.load(open(track_path))

MAP = {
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

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def import_body():
    old = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=body_glb)
    new = set(bpy.data.objects) - old
    rig = [o for o in new if o.type == "ARMATURE"][0]
    for o in list(new):
        if o.type == "MESH" and o.parent != rig:          # the importer's bone-shape sphere
            bpy.data.objects.remove(o)
    return rig


def import_bvh(path):
    old = set(bpy.data.objects)
    bpy.ops.import_anim.bvh(filepath=path, global_scale=0.01, axis_forward="-Z", axis_up="Y",
                            update_scene_fps=True, update_scene_duration=True)
    return [o for o in set(bpy.data.objects) - old if o.type == "ARMATURE"][0]


def retarget(src, tgt):
    f0, f1 = int(src.animation_data.action.frame_range[0]), int(src.animation_data.action.frame_range[1])
    sw, tw = src.matrix_world.copy(), tgt.matrix_world.copy()
    tscale = tw.to_scale()[0]
    tb = tgt.data.bones
    root = [b for b in tb if b.parent is None][0].name
    srest_q = {n: (sw @ src.data.bones[n].matrix_local).to_quaternion() for n in MAP}
    shead = {b.name: sw @ b.head_local for b in src.data.bones}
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
    twi = tw.inverted()
    for pb in tgt.pose.bones:
        pb.rotation_mode = "QUATERNION"
    for f in range(f0, f1 + 1):
        scene.frame_set(f)
        arm = {root: tb[root].matrix_local.copy()}
        for n in ORDER:
            t = MAP[n][0]
            spb = src.pose.bones[n]
            sq = (sw @ spb.matrix).to_quaternion()
            qw = (sq @ srest_q[n].inverted()) @ (D[n] @ trest_q[t] if D[n] is not None else trest_q[t])
            qa = (twi.to_quaternion() @ qw)
            bone = tb[t]
            base = arm[bone.parent.name] @ (bone.parent.matrix_local.inverted() @ bone.matrix_local)
            pb = tgt.pose.bones[t]
            if n == "Hips":
                z = (sw @ spb.matrix).translation.z * k
                rest_head = bone.head_local
                head = Vector((rest_head.x, rest_head.y, (twi @ Vector((0, 0, z))).z))
                m = Matrix.Translation(head) @ qa.to_matrix().to_4x4()
                basis = base.inverted() @ m
                pb.location = basis.translation
                pb.rotation_quaternion = basis.to_quaternion()
                pb.keyframe_insert("location", frame=f)
            else:
                bq = base.to_quaternion().inverted() @ qa
                pb.rotation_quaternion = bq
                m = base @ bq.to_matrix().to_4x4()
            pb.keyframe_insert("rotation_quaternion", frame=f)
            arm[t] = m
    return f0, f1


rig_her, rig_him = import_body(), import_body()
src_her, src_him = import_bvh(her_bvh), import_bvh(him_bvh)
f0, f1 = retarget(src_her, rig_her)
retarget(src_him, rig_him)
for s in (src_her, src_him):
    s.hide_render = True

red = bpy.data.materials.new("opponent_red")
red.diffuse_color = (0.7, 0.05, 0.05, 1)
for o in bpy.data.objects:
    if o.type == "MESH" and o.parent == rig_him:
        o.data = o.data.copy()
        o.data.materials.clear()
        o.data.materials.append(red)

for rig, key, yaw in ((rig_her, "white", math.pi / 2), (rig_him, "red", -math.pi / 2)):
    e = bpy.data.objects.new("place_" + key, None)
    scene.collection.objects.link(e)
    e.rotation_euler = (0, 0, yaw)
    rig.parent = e
    for i, xv in enumerate(TRACK[key]):
        e.location = (xv, 0, 0)
        e.keyframe_insert("location", frame=f0 + i)

bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
floor_mat = bpy.data.materials.new("floor")
floor_mat.diffuse_color = (0.62, 0.62, 0.62, 1)
bpy.context.object.data.materials.append(floor_mat)
cam = bpy.data.objects.new("sidecam", bpy.data.cameras.new("sidecam"))
scene.collection.objects.link(cam)
cam.location = (0, -6.4, 1.0)
cam.rotation_euler = (math.radians(90), 0, 0)
cam.data.lens = 50
cam.data.sensor_width = 36
scene.camera = cam
scene.render.engine = "BLENDER_WORKBENCH"
sh = scene.display.shading
sh.light = "STUDIO"
sh.color_type = "TEXTURE"
sh.show_shadows = True
sh.show_object_outline = True
scene.world = bpy.data.worlds.new("w")
scene.world.color = (0.85, 0.85, 0.85)
scene.render.resolution_x, scene.render.resolution_y = 1280, 720
scene.render.resolution_percentage = 100
scene.frame_start, scene.frame_end = f0, f1
scene.render.image_settings.file_format = "JPEG"
scene.render.filepath = out_dir.rstrip("/\\") + "/f_"
bpy.ops.render.render(animation=True)
bpy.ops.wm.save_as_mainfile(filepath=out_dir.rstrip("/\\") + "/pair.blend")
print("DONE frames", f0, f1, "fps", scene.render.fps)
