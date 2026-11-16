"""Proof A5: the coil-to-flick strike from the play camera (third person, behind her right shoulder). Figures only, on a clear
film: the compositor paints the world. Also the hidden strike as a real crescent in the scene (so her body hides the part of
it that is behind her), and overlay.json: where his neck, the blade and the ground under each figure land in the picture.

  blender -b <clip.blend> --python strike_scene.py -- <bodies.txt> <sim.txt> <out_dir> <beats.json>

The crescent is the blade's path through the strike nobody sees: out of the scabbard at her left hip, level across the front
through his neck, round to her right and down into the flick. It is drawn pure green and keyed to white afterwards.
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
out_dir = os.path.abspath(out_dir).replace("\\", "/")           # a relative path would land on the drive's root
beats = json.load(open(beats_path))
scene = bpy.context.scene
scene.render.fps = 24
scene.frame_start, scene.frame_end = 1, beats["frames"]
R = beats["release"]
B = {}
for b in beats["beats"]:
    B.setdefault(b["beat"], []).append(b["frame"])

him = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_red"][0]
her = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_white"][0]

# --- his head parts at the release (as a4's exec_scene.py) ---------------------------------------------------------------
meshes = [o for o in bpy.data.objects if o.type == "MESH" and o.parent == him]
if not any(o.modifiers.get("part") for o in meshes):
    body = meshes[0]
    head_obj = body.copy()
    head_obj.data = body.data
    scene.collection.objects.link(head_obj)
    for o, inv in ((body, True), (head_obj, False)):
        m = o.modifiers.new("part", "MASK")
        m.vertex_group, m.invert_vertex_group, m.threshold = "head", inv, 0.5
    meshes = [body, head_obj]
for o in meshes:
    o.animation_data_clear()
    m = o.modifiers.get("part")
    if not m:
        continue
    head_copy = not m.invert_vertex_group
    for f, on in ((R - 1, False), (R, True)):
        m.show_render = m.show_viewport = on
        m.keyframe_insert("show_render", frame=f)
    if head_copy:
        for f, hide in ((R - 1, True), (R, False)):
            o.hide_render = hide
            o.keyframe_insert("hide_render", frame=f)

# --- the look: the figures as they were judged, on a clear film -----------------------------------------------------------
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = 1280, 720, 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.display.shading.show_shadows = False
for o in bpy.data.objects:
    if o.type == "MESH" and not o.name.startswith("sword") and o.parent not in (her, him):
        o.hide_render = True                                    # the ground: the compositor paints the world

cam = scene.camera
cam.rotation_mode = "QUATERNION"
CAM, AT = Vector((-3.6, -1.5, 2.05)), Vector((0.9, -0.05, 0.9))
cam.location = CAM
cam.data.lens = 35
cam.rotation_quaternion = (AT - CAM).to_track_quat("-Z", "Y")
bpy.context.view_layer.update()

# --- the blade in the physics ------------------------------------------------------------------------------------------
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


def blade(f):
    p, q = sim[(f, "her", "hand_r")]
    hilt = p + q @ (palm - centre[("her", "hand_r")])
    return hilt + q @ axis * 0.05, hilt + q @ axis * 0.80


# --- the crescent ------------------------------------------------------------------------------------------------------
F_COIL, F_AFTER = B["streak"][0], B["invert"][0]
neck = sim[(F_AFTER, "him", "neck_01")][0]
h0, _ = blade(F_COIL)
h4, t4 = blade(F_AFTER)
TIP = [h0, Vector((0.80, 0.60, neck.z - 0.02)), neck + Vector((0.05, 0.0, 0.02)), Vector((1.00, -0.62, neck.z + 0.06)),
       Vector((0.45, -1.15, neck.z - 0.05)), t4]
HILT = [h0, Vector((0.45, 0.28, 1.00)), Vector((0.60, -0.08, 1.05)), Vector((0.42, -0.38, 1.08)), Vector((0.10, -0.52, 1.05)), h4]
U_NECK = 2.0 / (len(TIP) - 1)


def spline(keys, u):
    """Catmull-Rom through the keys, u from 0 to 1"""
    n = len(keys) - 1
    x = min(u * n, n - 1e-6)
    i = int(x)
    t = x - i
    p0, p1, p2, p3 = keys[max(i - 1, 0)], keys[i], keys[i + 1], keys[min(i + 2, n)]
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t)


N = 56
mat = bpy.data.materials.new("crescent")
mat.diffuse_color = (0.0, 1.0, 0.0, 1.0)
mat.specular_intensity = 0.0
mat.roughness = 1.0


def crescent(name, keep, width, frame):
    verts, faces = [], []
    k0 = int(round((1.0 - keep) * N))
    for k in range(k0, N + 1):
        u = k / N
        tip, hilt = spline(TIP, u), spline(HILT, u)
        w = math.sin(math.pi * u) ** 0.6 * (1.0 - 0.45 * u) * width      # thinner where it comes down face-on to the camera
        verts += [tuple(tip), tuple(tip + (hilt - tip) * 0.5 * w)]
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


crescent("crescent_full", 1.0, 1.0, F_AFTER)
for i, w in enumerate((1.0, 0.8, 0.55, 0.3, 0.12)):
    crescent("crescent_%d" % i, 1.0 - 0.17 * i, w, B["hold"][i])

# --- key the physics onto the rigs and render ----------------------------------------------------------------------------
sys.argv = [sys.argv[0], "--", bodies_path, sim_path, out_dir]
runpy.run_path(__file__.replace("a5-trace", "a4-physics").replace("strike_scene.py", "import_sim.py"), run_name="__main__")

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
    """pixels per metre across the screen at p, and how much a metre along the ground away from the camera is squashed"""
    a, b, c = px(p), px(Vector(p) + right), px(Vector(p) + fwd)
    ppm = math.hypot(b[0] - a[0], b[1] - a[1])
    return round(ppm, 1), round(math.hypot(c[0] - a[0], c[1] - a[1]) / ppm, 3)


def ground(f, w):
    p = sim[(f, w, "pelvis")][0]
    return px((p.x, p.y, 0.0))


frames = []
for f in range(1, beats["frames"] + 1):
    frames.append({"frame": f, "neck": px(sim[(f, "him", "neck_01")][0]), "head": px(sim[(f, "him", "head")][0]),
                   "blade": [px(x) for x in blade(f)], "her_ground": ground(f, "her"), "him_ground": ground(f, "him")})
a, b = px(spline(TIP, U_NECK - 0.03)), px(spline(TIP, U_NECK + 0.03))
json.dump({"size": [W, H], "horizon_y": px(CAM + fwd * 5000.0 - Vector((0, 0, CAM.z)))[1],
           "her_scale": scale((0.0, 0.0, 0.0)), "him_scale": scale((neck.x, neck.y, 0.0)),
           "cut_dir": [round(b[0] - a[0], 2), round(b[1] - a[1], 2)],
           "arc": [px(spline(TIP, k / N)) for k in range(N + 1)], "frames": frames},
          open(out_dir + "/overlay.json", "w"))
print("SCENE done, release at", R)
