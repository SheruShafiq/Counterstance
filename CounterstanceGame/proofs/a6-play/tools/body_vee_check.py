"""Proof A6: is Vee's rig in clip_run.blend (after bake_clip.py's reset) the one in vee.glb, and do the made bodies' bones agree with it?

  blender -b <clip_run.blend> --python body_vee_check.py -- <glb> [<glb> ...]

Each GLB's joints are placed in the world as three.js would (node tree, Y up), turned into Blender's frame (x, y, z) = (x, -z, y), and each bone's
rest rotation compared with the .blend's bone (armature space, the empty at the origin, pose cleared). Prints the largest angle and where.
For vee.glb it also compares the bones' places, and the sword's world transform at rest.
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
sys.path.insert(0, HERE)
from body_glb import joints, read_glb, rot_of, world_matrices   # noqa: E402

files = sys.argv[sys.argv.index("--") + 1:]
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
C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], dtype=float)           # Blender (x, y, z) to glTF (x, y, z): (x, z, -y)


def ang(a, b):
    return math.degrees(math.acos(max(-1, min(1, (np.trace(a.T @ b) - 1) / 2))))


rest = {}
for b in her.data.bones:
    m = np.array((her.matrix_world @ b.matrix_local))
    rest[b.name] = (C @ rot_of(m), C @ m[:3, 3])
print("BLEND bones", len(rest), " armature object at origin:", np.allclose(np.array(her.matrix_world), np.eye(4), atol=1e-6))
sword = [o for o in bpy.data.objects if o.name.startswith("sword")][0]
swm = np.array(sword.matrix_world)
for f in files:
    js, binc, size = read_glb(f)
    W, parent = world_matrices(js)
    by, order = joints(js)
    worst = (0.0, None)
    wp = (0.0, None)
    missing = [n for n in rest if n not in by]
    extra = [n for n in order if n not in rest]
    for n in order:
        if n not in rest:
            continue
        a = ang(rest[n][0], rot_of(W[by[n]]))
        if a > worst[0]:
            worst = (a, n)
        d = float(np.linalg.norm(rest[n][1] - W[by[n]][:3, 3]))
        if d > wp[0]:
            wp = (d, n)
    line = "CHECK %s: bones only in blend %s, only in glb %s; largest rest rotation difference %.4f deg (%s)" % (os.path.basename(f), missing, extra, worst[0], worst[1])
    if os.path.basename(f) == "vee.glb":
        line += "; largest bone place difference %.5f m (%s)" % wp
        i = [k for k, n in enumerate(js["nodes"]) if n.get("name") == "sword"][0]
        sg = np.eye(4)
        sg[:3, :3] = C @ swm[:3, :3] @ C.T                        # an object (not a bone) keeps the mesh in Y-up terms, so its own axes are turned too
        sg[:3, 3] = C @ swm[:3, 3]
        line += "; sword world transform: place diff %.5f m, rotation diff %.4f deg" % (np.linalg.norm(sg[:3, 3] - W[i][:3, 3]), ang(rot_of(sg), rot_of(W[i])))
    print(line)
