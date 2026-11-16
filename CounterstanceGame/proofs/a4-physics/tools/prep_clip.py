"""Proof A4: two fixes to the edited clip (a3-animate/onbody/d3) that the physics showed were impossible.

  blender -b <pair_edited.blend> --python prep_clip.py -- <out.blend> [depth_m] [in_a in_b out_a out_b]

1. The pass: in the video she dives past him on the camera's side, but the solver recovers no depth, so in 3D she went
   straight through him. Her placement is eased toward the camera (-Y) by depth_m between frames in_a and in_b, held,
   then eased back between out_a and out_b, when she is clear of him and well before the cut.
2. The release: after the cut her left hand let go of the handle and the clip swung that arm back through her own chest
   within six frames. Her left hand now stays on the handle to the end.
"""
import sys
import bpy

args = sys.argv[sys.argv.index("--") + 1:]
out = args[0]
depth = float(args[1]) if len(args) > 1 else 0.35
ia, ib, oa, ob = (int(x) for x in args[2:6]) if len(args) > 5 else (26, 36, 60, 72)
scene = bpy.context.scene

shift = bpy.data.objects.new("depth_shift", None)
scene.collection.objects.link(shift)
place = bpy.data.objects["place_white"]
place.parent = shift
for f, y in ((scene.frame_start, 0.0), (ia, 0.0), (ib, -depth), (oa, -depth), (ob, 0.0), (scene.frame_end, 0.0)):
    shift.location = (0.0, y, 0.0)
    shift.keyframe_insert("location", index=1, frame=f)


def fcurves(action):
    if hasattr(action, "fcurves") and len(action.fcurves):
        return list(action.fcurves)
    fcs = []
    for layer in getattr(action, "layers", []):
        for strip in layer.strips:
            for cb in strip.channelbags:
                fcs += list(cb.fcurves)
    return fcs


for fc in fcurves(shift.animation_data.action):
    for kp in fc.keyframe_points:
        kp.interpolation = "BEZIER"
        kp.easing = "EASE_IN_OUT"

her = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_white"][0]
held = 0
for fc in fcurves(her.animation_data.action):
    if fc.data_path == 'pose.bones["lowerarm_l"].constraints["IK"].influence':
        top = max(kp.co[0] for kp in fc.keyframe_points if kp.co[1] > 0.5)
        for kp in fc.keyframe_points:
            if kp.co[0] > top:
                kp.co[1] = 1.0
                kp.handle_left[1] = kp.handle_right[1] = 1.0
                held += 1
        fc.update()
print("PREP depth", depth, "frames", ia, ib, oa, ob, "| left-hand release keys held:", held)
bpy.ops.wm.save_as_mainfile(filepath=out)
