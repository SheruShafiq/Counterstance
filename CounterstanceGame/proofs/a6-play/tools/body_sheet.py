"""Proof A6: render a body posed by the page's clips, from the side and the front, with Blender's workbench (small pictures).

  blender -b --factory-startup --python body_sheet.py -- <job.json>

job.json: {"body": "<body.glb>", "vee": "<vee.glb>", "clips": "<clips folder>", "out": "<folder for the frames>",
           "shots": [{"id": "a1", "clip": "slash1" | null, "frame": 13, "view": "side" | "front"}, ...]}
`clip` null is the bind pose (the body as it stands at rest).

The posing is body_pose.py (the page's own rules, in numpy: each clip's bone rotations, the pelvis' place scaled by pelvis height as `fitClip` does,
fingers left at rest); Blender only draws it. The body is imported with Blender's glTF importer for its mesh and textures, then its
vertices are set to the posed ones (and its split normals, so the lighting follows the pose); the armature is not used at all, which is why
this shows what the page will show and not what Blender's own armature import would make of the same bones.
"""
import json
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
sys.path.insert(0, HERE)
import body_pose   # noqa: E402

job = json.load(open(sys.argv[sys.argv.index("--") + 1]))
os.makedirs(job["out"], exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=job["body"])
scene = bpy.context.scene
body = body_pose.Body(job["body"])
vee = body_pose.Body(job["vee"])
clips = {c.name: c for c in body_pose.load_clips(job["clips"])}
k = body_pose.fit_k(body, vee.pelvis_y)

meshes = [o for o in bpy.data.objects if o.type == "MESH"]
skin = max(meshes, key=lambda o: len(o.data.vertices))
M0 = skin.matrix_world.copy()
assert max(abs(M0[i][j] - (1 if i == j else 0)) for i in range(4) for j in range(4)) < 1e-5, "the imported mesh is not at the identity: %s" % (M0,)
for o in meshes:
    if o is not skin:
        bpy.data.objects.remove(o, do_unlink=True)             # the importer's own sword: replaced below by the posed one
for o in list(bpy.data.objects):
    if o.type == "ARMATURE":
        bpy.data.objects.remove(o, do_unlink=True)
skin.modifiers.clear()
skin.parent = None
skin.matrix_world = Matrix.Identity(4)
mesh = skin.data
n = len(mesh.vertices)
assert n == len(body.pos0), "vertex count differs from the GLB (%d vs %d): the importer reordered them" % (n, len(body.pos0))


def to_blender(a):                                              # glTF (x, y up, z) to Blender (x, y, z up)
    return np.stack([a[:, 0], -a[:, 2], a[:, 1]], axis=1)


co = np.empty(n * 3, dtype=np.float32)
mesh.vertices.foreach_get("co", co)
ref = to_blender(body.pos0)
err = float(np.abs(co.reshape(-1, 3) - ref).max())
print("ORDER CHECK max |imported - glb| =", err)
assert err < 1e-4, "the importer changed the vertex order or space"

# the posed sword: one mesh, rebuilt each shot
sw_mesh = bpy.data.meshes.new("sw")
sw_obj = bpy.data.objects.new("sword", sw_mesh)
scene.collection.objects.link(sw_obj)
swm = bpy.data.materials.new("sw")
swm.diffuse_color = (0.88, 0.9, 0.95, 1)
sw_mesh.materials.append(swm)
sw_built = [False]

# the floor
fl = bpy.data.meshes.new("floor")
fl.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)])
fo = bpy.data.objects.new("floor", fl)
scene.collection.objects.link(fo)
fm = bpy.data.materials.new("floor")
fm.diffuse_color = (0.38, 0.34, 0.31, 1)
fl.materials.append(fm)
# a few thin lines on the floor every metre, so travel and height can be read
for i in range(-5, 6):
    for ax in (0, 1):
        a = (i, -5, 0.002) if ax == 0 else (-5, i, 0.002)
        b = (i, 5, 0.002) if ax == 0 else (5, i, 0.002)
        ln = bpy.data.meshes.new("l")
        w = 0.008
        d = Vector((b[0] - a[0], b[1] - a[1], 0)).normalized()
        s = Vector((-d.y, d.x, 0)) * w
        pts = [Vector(a) - s, Vector(a) + s, Vector(b) + s, Vector(b) - s]
        ln.from_pydata([tuple(p) for p in pts], [], [(0, 1, 2, 3)])
        lo = bpy.data.objects.new("l", ln)
        scene.collection.objects.link(lo)
        lm = bpy.data.materials.get("line") or bpy.data.materials.new("line")
        lm.diffuse_color = (0.22, 0.2, 0.18, 1)
        ln.materials.append(lm)

scene.render.engine = "BLENDER_WORKBENCH"
sh = scene.display.shading
sh.light = "STUDIO"
sh.color_type = "TEXTURE"
sh.show_shadows = False
sh.show_cavity = False
sh.show_object_outline = False
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = 480, 320, 100
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 90
scene.view_settings.view_transform = "Standard"
wd = bpy.data.worlds.new("w")
wd.color = (0.62, 0.66, 0.72)
scene.world = wd
cam_d = bpy.data.cameras.new("cam")
cam_d.type = "ORTHO"
cam_d.ortho_scale = 3.5
cam = bpy.data.objects.new("cam", cam_d)
scene.collection.objects.link(cam)
scene.camera = cam
AT = Vector((0, 0, 1.1))


def aim(view, at_xy, f, z=None):
    """f: the way the body faces (Blender x, y, unit). side: the body faces the right of the picture; front: it faces the camera.
    The camera is a little above the floor, so the floor shows."""
    f = Vector((f[0], f[1], 0)).normalized()
    v = Vector((-f.y, f.x, 0)) if view == "side" else Vector((-f.x, -f.y, 0))      # the way the camera looks (horizontally)
    at = Vector((at_xy[0], at_xy[1], AT.z if z is None else z))
    elev = 0.14                                                      # about 8 degrees
    cam.location = at - 8 * v + Vector((0, 0, 8 * elev))
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (at - cam.location).to_track_quat("-Z", "Y")


def facing(c):
    """The way the clip's body faces at its first frame: from the ankles to the balls of the feet, flattened."""
    (pos, nor), sw, W = body.posed(c, 0.0, k)
    d = np.zeros(3)
    for s_ in ("l", "r"):
        d += W[body.by["ball_" + s_]][:3, 3] - W[body.by["foot_" + s_]][:3, 3]
    d[1] = 0
    d = d / np.linalg.norm(d)
    return (d[0], -d[2])                                             # to Blender x, y


for shot in job["shots"]:
    if shot["clip"]:
        c = clips[shot["clip"]]
        (pos, nor), sw, W = body.posed(c, shot["frame"] / c.fps, k)
    else:
        W = body.world()
        pos, nor = body.skin(W)
        sw = body.sword_verts(W)
    bp = to_blender(pos)
    mesh.vertices.foreach_set("co", bp.astype(np.float32).ravel())
    mesh.update()
    mesh.normals_split_custom_set_from_vertices([tuple(v) for v in to_blender(nor)])
    mesh.update()
    if sw is not None:
        sv, st = sw
        sw_mesh.clear_geometry()
        sw_mesh.from_pydata([tuple(v) for v in to_blender(sv)], [], [tuple(int(i) for i in t) for t in st])
        sw_mesh.update()
        sw_mesh.shade_flat()
        sw_obj.hide_render = False
    else:
        sw_obj.hide_render = True
    # keep the camera on the body's own ground place (the hips' place on the floor), so a lunge does not leave the picture
    pel = W[body.by["pelvis"]][:3, 3]
    f = (1.0, 0.0) if shot["clip"] else (0.0, -1.0)                   # a clip's body faces +x (Blender and glTF alike); at rest the T-pose faces -y
    at = shot.get("at")                                              # a close-up: [x, y, z] in glTF terms, with a width in metres
    cam_d.ortho_scale = shot.get("scale", 3.5)
    if at:
        aim(shot["view"], (at[0], -at[2]), f, at[1])
    else:
        aim(shot["view"], (pel[0], -pel[2]), f)
    scene.render.filepath = os.path.join(job["out"], shot["id"] + ".jpg")
    bpy.ops.render.render(write_still=True)
    print("SHOT", shot["id"], "lowest %.3f" % float(pos[:, 1].min()))
print("SHEET frames done")
