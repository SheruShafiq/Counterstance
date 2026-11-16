"""Proof A5: the basic slash from the play camera (third person, behind her right shoulder). Her alone, on a clear film; the
compositor paints the world. The cut's one fast frame carries a white crescent along the blade's own path (from the timeline:
the sword hand turned through the solved poses), a real shape in the scene so her body hides what passes in front of her.

  blender -b <clip.blend> --python slash_scene.py -- <bodies.txt> <sim.txt> <out_dir> <beats.json>
"""
import json
import math
import os
import runpy
import sys
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Quaternion, Vector

ARGS = sys.argv[sys.argv.index("--") + 1:]
bodies_path, sim_path, out_dir, beats_path = ARGS[:4]
out_dir = os.path.abspath(out_dir).replace("\\", "/")
beats = json.load(open(beats_path))
scene = bpy.context.scene
scene.render.fps = 24
scene.frame_start, scene.frame_end = 1, beats["frames"]
MK = beats["marks"]

him = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_red"][0]
her = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_white"][0]

scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = 1280, 720, 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.display.shading.show_shadows = False
for o in bpy.data.objects:
    if o.type == "MESH" and not o.name.startswith("sword") and o.parent != her:
        o.hide_render = True                                    # the ground, and him: she is alone in this one

cam = scene.camera
cam.rotation_mode = "QUATERNION"
CAM, AT = Vector((-3.6, -1.5, 2.05)), Vector((0.9, -0.05, 0.9))
cam.location = CAM
cam.data.lens = 35
cam.rotation_quaternion = (AT - CAM).to_track_quat("-Z", "Y")
bpy.context.view_layer.update()

centre = {}
fig = None
for line in open(bodies_path):
    t = line.split()
    if not t:
        continue
    if t[0] == "figure":
        fig = t[1]
    elif t[0] == "part":
        centre[(fig, t[1])] = Vector(tuple(map(float, t[4:7])))
HB = her.data.bones
palm = HB["hand_r"].head_local + 0.7 * (HB["middle_01_r"].head_local - HB["hand_r"].head_local) + Vector((0, 0, -0.03))
axis = Vector((-0.7071, -0.7071, 0.0))
sim = {}
for l in open(sim_path):
    t = l.split()
    v = list(map(float, t[3:10]))
    sim[(int(t[0]), t[1], t[2])] = (Vector(v[:3]), Quaternion((v[6], v[3], v[4], v[5])))


def blade_of(p, q):
    hilt = p + q @ (palm - centre[("her", "hand_r")])
    return hilt + q @ axis * 0.05, hilt + q @ axis * 0.80


def blade(f):
    return blade_of(*sim[(f, "her", "hand_r")])


# --- the crescent: the blade's path through the cut ------------------------------------------------------------------------
ARC = [blade_of(Vector(p), Quaternion((q[3], q[0], q[1], q[2]))) for p, q in beats["arc_hand"]]
N = len(ARC) - 1
mat = bpy.data.materials.new("crescent")
mat.diffuse_color = (0.0, 1.0, 0.0, 1.0)
mat.specular_intensity = 0.0
mat.roughness = 1.0


def crescent(name, u0, u1, width, frame):
    verts, faces = [], []
    k0, k1 = int(round(u0 * N)), int(round(u1 * N))
    for k in range(k0, k1 + 1):
        hilt, tip = ARC[k]
        v = (k - k0) / max(1, k1 - k0)
        w = math.sin(math.pi * v) ** 0.6 * (1.0 - 0.3 * v) * width
        verts += [tuple(tip), tuple(tip + (hilt - tip) * 0.55 * w)]
    for k in range(len(verts) // 2 - 1):
        faces.append((2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    ob.color = (0.0, 1.0, 0.0, 1.0)
    scene.collection.objects.link(ob)
    for f, hide in ((frame - 1, True), (frame, False), (frame + 1, True)):
        ob.hide_render = ob.hide_viewport = hide
        ob.keyframe_insert("hide_render", frame=f)
        ob.keyframe_insert("hide_viewport", frame=f)


crescent("crescent_mid", 0.0, 0.5, 1.0, MK["mid"])
crescent("crescent_full", 0.0, 1.0, 1.0, MK["through"])
for i, (u0, w) in enumerate(((0.35, 0.7), (0.60, 0.42), (0.80, 0.18))):
    crescent("crescent_%d" % i, u0, 1.0, w, MK["through"] + 1 + i)

sys.argv = [sys.argv[0], "--", bodies_path, sim_path, out_dir]
runpy.run_path(__file__.replace("a5-trace", "a4-physics").replace("slash_scene.py", "import_sim.py"), run_name="__main__")

# --- overlay -----------------------------------------------------------------------------------------------------------
W, H = scene.render.resolution_x, scene.render.resolution_y
scene.frame_set(1)
bpy.context.view_layer.update()


def px(p):
    v = world_to_camera_view(scene, cam, Vector(p))
    return [round(v.x * W, 1), round((1 - v.y) * H, 1)]


M = cam.matrix_world.to_3x3()
right = M @ Vector((1, 0, 0))
fwd = M @ Vector((0, 0, -1))
fwd.z = 0
fwd.normalize()


def scale(p):
    a, b, c = px(p), px(Vector(p) + right), px(Vector(p) + fwd)
    ppm = math.hypot(b[0] - a[0], b[1] - a[1])
    return round(ppm, 1), round(math.hypot(c[0] - a[0], c[1] - a[1]) / ppm, 3)


THERE = (1.3, 0.0, 1.0)                                         # where an opponent would stand: the light falls there too
frames = []
for f in range(1, beats["frames"] + 1):
    p = sim[(f, "her", "pelvis")][0]
    frames.append({"frame": f, "neck": px(THERE), "head": px(THERE), "blade": [px(x) for x in blade(f)],
                   "her_ground": px((p.x, p.y, 0.0)), "him_ground": px((THERE[0], THERE[1], 0.0))})
json.dump({"size": [W, H], "solo": True, "horizon_y": px(CAM + fwd * 5000.0 - Vector((0, 0, CAM.z)))[1],
           "her_scale": scale((0.0, 0.0, 0.0)), "him_scale": scale((THERE[0], THERE[1], 0.0)), "cut_dir": [1.0, 0.0],
           "arc": [px(t) for _, t in ARC], "frames": frames}, open(out_dir + "/overlay.json", "w"))
print("SCENE done")
