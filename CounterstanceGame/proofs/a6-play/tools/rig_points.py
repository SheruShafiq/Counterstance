"""Proof A6: where the sword sits in Vee's hands, measured once from the rig at rest and written to rig.json.

  blender -b <clip.blend> --python rig_points.py -- <rig.json>

All points are offsets from a hand part's centre, in the armature's rest axes (the frame the physics parts use).
"""
import json
import sys
import bpy
from mathutils import Vector

out = sys.argv[sys.argv.index("--") + 1]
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
centre = {}
fig = None
for line in open(bpy.path.abspath("//../bodies.txt")):
    t = line.split()
    if t and t[0] == "figure":
        fig = t[1]
    elif t and fig == "her" and t[0] == "part":
        centre[t[1]] = Vector(tuple(map(float, t[4:7])))
B = her.data.bones
inv = her.matrix_world.inverted()
palm = {s: B["hand_" + s].head_local + 0.7 * (B["middle_01_" + s].head_local - B["hand_" + s].head_local) for s in "lr"}
palm["r"] = palm["r"] + Vector((0, 0, -0.03))
grip = inv @ bpy.data.objects["left_hand_on_handle"].matrix_world.translation
sword = bpy.data.objects["sword"]
zs = [(inv @ sword.matrix_world @ v.co) for v in sword.data.vertices]
axis = Vector((-0.7071, -0.7071, 0.0))
along = sorted((p - palm["r"]).dot(axis) for p in zs)
json.dump({"palm_r": list(palm["r"] - centre["hand_r"]), "palm_l": list(palm["l"] - centre["hand_l"]),
           "left_grip_from_hand_r": list(grip - centre["hand_r"]), "blade_axis": list(axis),
           "sword_along_axis_from_palm": [round(along[0], 3), round(along[-1], 3)]}, open(out, "w"), indent=1)
print("RIG", open(out).read())
