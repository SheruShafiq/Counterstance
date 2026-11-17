"""Proof A6: bake one move's parts (the physics or the turned poses) onto Vee's rig and write it as a clip for the test page.

  blender -b <clip.blend> --python bake_clip.py -- <bodies.txt> <sim.txt> <out.glb> <job.json> <baked.json>
  blender -b <clip.blend> --python bake_clip.py -- model <out.glb>

The rig is taken off its placing empty and cleared of the old clip: she stands at the origin and every clip faces +X (toward
the opponent), Z up, in Blender's terms. Bones that are not simulated (collar bones, fingers, twist bones) stay at rest.
`model` writes her mesh, rig and sword with no clip. job.json: frames; sheet_dir (optional: every frame from the play camera,
small, for checking); arc_hand (optional: the sword hand's path through a cut, returned as the blade's tip and inner edge).
"""
import json
import sys
import bpy
from mathutils import Matrix, Quaternion, Vector

ARGS = sys.argv[sys.argv.index("--") + 1:]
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


def export(path, objs, anim):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.hide_set(False)
        o.select_set(True)
    bpy.context.view_layer.objects.active = her
    kw = dict(filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_animations=anim)
    if anim:
        kw.update(export_animation_mode="SCENE", export_frame_range=True, export_force_sampling=True, export_optimize_animation_size=False)
    else:
        kw.update(export_image_format="JPEG", export_jpeg_quality=85)
    bpy.ops.export_scene.gltf(**kw)


if ARGS[0] == "model":
    body = [o for o in bpy.data.objects if o.type == "MESH" and o.parent == her and not o.name.startswith("sword")]
    sword = [o for o in bpy.data.objects if o.name.startswith("sword")]
    export(ARGS[1], [her] + body + sword, False)
    print("MODEL done", [o.name for o in body + sword])
    sys.exit(0)

bodies_path, sim_path, glb_out, job_path, baked_path = ARGS[:5]
job = json.load(open(job_path))
NF = job["frames"]
scene.render.fps = job.get("fps", 24)
scene.frame_start, scene.frame_end = 1, NF

centre, order = {}, []
fig = None
for line in open(bodies_path):
    t = line.split()
    if not t:
        continue
    if t[0] == "figure":
        fig = t[1]
    elif fig == "her" and t[0] == "part":
        centre[t[1]] = Vector(tuple(map(float, t[4:7])))
        order.append(t[1])
sim = {}
for line in open(sim_path):
    t = line.split()
    if t[1] == "her":
        p = tuple(map(float, t[3:10]))
        sim[(int(t[0]), t[2])] = (Vector(p[:3]), Quaternion((p[6], p[3], p[4], p[5])))

B = her.data.bones
W = her.matrix_world.copy()
root_m = B["root"].matrix_local.copy()
prev = {}
for f in range(1, NF + 1):
    A = {}
    for name in order:
        p, q = sim[(f, name)]
        A[name] = W.inverted() @ (Matrix.Translation(p) @ q.to_matrix().to_4x4()) @ Matrix.Translation(-centre[name]) @ B[name].matrix_local
        pn = B[name].parent.name
        if pn in A:
            P = A[pn]
        elif pn.startswith("clavicle"):
            P = A["spine_03"] @ (B["spine_03"].matrix_local.inverted() @ B[pn].matrix_local)
        else:
            P = root_m
        basis = (P @ (B[pn].matrix_local.inverted() @ B[name].matrix_local)).inverted() @ A[name]
        pb = her.pose.bones[name]
        qb = basis.to_quaternion()
        if name in prev and qb.dot(prev[name]) < 0:
            qb.negate()
        prev[name] = qb
        pb.rotation_quaternion = qb
        pb.keyframe_insert("rotation_quaternion", frame=f)
        if name == "pelvis" or name in job.get("loc", []):
            pb.location = basis.translation
            pb.keyframe_insert("location", frame=f)
scene.frame_set(1)
export(glb_out, [her], True)

baked = {}
palm = B["hand_r"].head_local + 0.7 * (B["middle_01_r"].head_local - B["hand_r"].head_local) + Vector((0, 0, -0.03))
axis = Vector((-0.7071, -0.7071, 0.0))
if job.get("blade_frames"):
    baked["blade"] = []
    for f in job["blade_frames"]:
        p, q = sim[(f, "hand_r")]
        hilt = p + q @ (palm - centre["hand_r"])
        baked["blade"].append([[round(x, 4) for x in hilt + q @ axis * 0.05], [round(x, 4) for x in hilt + q @ axis * 0.80]])
if job.get("arc_hand"):
    tips, inner = [], []
    for p, q in job["arc_hand"]:
        p, q = Vector(p), Quaternion((q[3], q[0], q[1], q[2]))
        hilt = p + q @ (palm - centre["hand_r"])
        tip = hilt + q @ axis * 0.80
        tips.append([round(x, 4) for x in tip])
        inner.append([round(x, 4) for x in (tip + (hilt - tip) * 0.55)])
    baked["arc_tip"], baked["arc_inner"] = tips, inner
json.dump(baked, open(baked_path, "w"))

if job.get("sheet_dir"):
    for o in bpy.data.objects:
        if o.type == "MESH" and o.parent is not None and o.parent != her and not o.name.startswith("sword"):
            o.hide_render = True                                 # him
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = 480, 320, 100
    scene.render.image_settings.file_format = "JPEG"
    scene.display.shading.show_shadows = False
    cam = scene.camera
    cam.rotation_mode = "QUATERNION"
    loc, at = Vector((-3.4, -1.3, 1.9)), Vector((0.6, -0.05, 0.95))
    cam.location, cam.data.lens = loc, 35
    cam.rotation_quaternion = (at - loc).to_track_quat("-Z", "Y")
    n = 0
    for f in range(1, NF + 1, job.get("sheet_step", 1)):
        n += 1
        scene.frame_set(f)
        scene.render.filepath = job["sheet_dir"] + "/f_%04d.jpg" % n
        bpy.ops.render.render(write_still=True)
    baked["sheet_n"] = n
    json.dump(baked, open(baked_path, "w"))
print("BAKE done", NF)
