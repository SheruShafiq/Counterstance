"""Proof A4, the direction pass: the wide flat side shot of the re-timed execution, figures only (the compositor paints the
world), plus overlay.json: where the hidden swing's blade arc, his neck and the bodies' feet land in the picture.

  blender -b <clip_d4.blend> --python exec_scene.py -- <bodies.txt> <sim.txt> <out_dir> <beats.json> <clip_sim.txt>

The look follows the films' standards (RESEARCH.md, Combat Gods part 7): flat silhouettes with no shading, white kept for the
blade, a locked wide side view with the figures about a quarter of the frame's height.
"""
import json
import math
import runpy
import sys
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Quaternion, Vector

ARGS = sys.argv[sys.argv.index("--") + 1:]
bodies_path, sim_path, out_dir, beats_path, clip_sim = ARGS[:5]
ARC_S0, ARC_S1, ARC_DX0 = (float(ARGS[5]), float(ARGS[6]), float(ARGS[7])) if len(ARGS) > 7 else (97.0, 102.0, 0.0)
CAM_X, CAM_D = (float(ARGS[8]), float(ARGS[9])) if len(ARGS) > 9 else (0.15, 12.5)
beats = json.load(open(beats_path))
scene = bpy.context.scene
scene.render.fps = 24
scene.frame_start, scene.frame_end = 1, beats["frames"]
R = beats["release"]

# --- the head parts at the release, not at the old cut --------------------------------------------------------------------
him = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_red"][0]
her = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_white"][0]
meshes = [o for o in bpy.data.objects if o.type == "MESH" and o.parent == him]
if not any(o.modifiers.get("part") for o in meshes):        # no head split yet: make one (as a3's edit_duo.py does)
    body = meshes[0]
    head_obj = body.copy()
    head_obj.data = body.data
    bpy.context.scene.collection.objects.link(head_obj)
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

# --- the look ----------------------------------------------------------------------------------------------------------
scene.render.engine = "BLENDER_WORKBENCH"
sh = scene.display.shading
sh.light = "FLAT"
sh.color_type = "OBJECT"
sh.show_shadows = False
sh.show_cavity = False
sh.show_object_outline = False
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = 1280, 720, 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Standard"
for o in bpy.data.objects:
    if o.type == "MESH":
        if o.name.startswith("sword"):
            o.color = (0.92, 0.92, 0.9, 1)
        elif o.parent == her:
            o.color = (0.035, 0.035, 0.04, 1)
        elif o.parent == him:
            o.color = (0.32, 0.035, 0.035, 1)
        elif o.name.startswith("sword"):
            o.color = (0.92, 0.92, 0.9, 1)
        else:
            o.hide_render = True                                # the ground: the compositor paints the world

cam = scene.camera
cam.data.lens = 35
cam.location = (CAM_X, -CAM_D, 1.1)
cam.rotation_mode = "XYZ"
cam.rotation_euler = (math.radians(85.0), 0.0, 0.0)

# --- key the physics onto the rigs and render (the same code as the clip's import) -----------------------------------------
sys.argv = [sys.argv[0], "--", bodies_path, sim_path, out_dir]
runpy.run_path(__file__.replace("exec_scene.py", "import_sim.py"), run_name="__main__")

# --- overlay: projected points for the compositor ---------------------------------------------------------------------------
W, H = scene.render.resolution_x, scene.render.resolution_y


def px(p):
    v = world_to_camera_view(scene, cam, Vector(p))
    return [round(v.x * W, 1), round((1 - v.y) * H, 1)]


centre = {}
fig = None
for line in open(bodies_path):
    t = line.split()
    if t[0] == "figure":
        fig = t[1]
    elif t[0] == "part":
        centre[(fig, t[1])] = Vector(tuple(map(float, t[4:7])))
B = her.data.bones
palm = B["hand_r"].head_local + 0.7 * (B["middle_01_r"].head_local - B["hand_r"].head_local) + Vector((0, 0, -0.03))
axis = Vector((-0.7071, -0.7071, 0.0))


def load(p):
    d = {}
    for l in open(p):
        t = l.split()
        v = list(map(float, t[3:10]))
        d[(int(t[0]), t[1], t[2])] = (Vector(v[:3]), Quaternion((v[6], v[3], v[4], v[5])))
    return d


clip = load(clip_sim)
sim = load(sim_path)


def blade(pose):
    p, q = pose
    hilt = p + q @ (palm - centre[("her", "hand_r")])
    return hilt + q @ axis * 0.05, hilt + q @ axis * 0.80


# the hidden swing: the blade from the coil to the after-pose, sampled finely from the physical clip
arc = []
s = ARC_S0
while s <= ARC_S1:
    a, b = int(s), s - int(s)
    pa, pb = clip[(a, "her", "hand_r")], clip[(a + 1, "her", "hand_r")]
    q = pa[1].slerp(pb[1], b)
    shift = Vector((ARC_DX0 * (1.0 - (s - ARC_S0) / max(1e-6, ARC_S1 - ARC_S0)), 0, 0))   # the dash's extra distance
    h, t = blade((pa[0].lerp(pb[0], b) + shift, q))
    arc.append([px(h), px(t)])
    s += 0.25
frames = []
for f in range(1, beats["frames"] + 1):
    rec = {"frame": f}
    rec["neck"] = px(sim[(f, "him", "neck_01")][0])
    rec["head"] = px(sim[(f, "him", "head")][0])
    rec["blade"] = [px(x) for x in blade(sim[(f, "her", "hand_r")])]
    rec["feet"] = [px((sim[(f, w, p)][0].x, sim[(f, w, p)][0].y, 0.0)) for w in ("her", "him") for p in ("foot_l", "foot_r", "pelvis")]
    frames.append(rec)
json.dump({"size": [W, H], "horizon_y": px((CAM_X, 2000.0, 0.0))[1], "arc": arc, "frames": frames,
           "px_per_m_at_him": round(px((1.75, 0.0, 1.0))[0] - px((0.75, 0.0, 1.0))[0], 1)},
          open(out_dir.rstrip("/\\") + "/overlay.json", "w"))
print("SCENE done, release at", R)
