"""Proof A4: a practice sword in her right hand (the same grip as a3's edit_duo.py, so the physics' blade axis holds) and her
left hand on the handle from a frame on.

  blender -b <pair.blend> --python add_sword.py -- <out.blend> <left_hand_from>
"""
import sys
import bmesh
import bpy
from mathutils import Matrix, Vector

out, L0 = sys.argv[sys.argv.index("--") + 1:][:2]
L0 = int(L0)
scene = bpy.context.scene
her = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_white"][0]
B = her.data.bones
me = bpy.data.meshes.new("sword")
bm = bmesh.new()
for (y0, y1, w, t) in ((-0.20, 0.04, 0.032, 0.026), (0.04, 0.05, 0.075, 0.06), (0.05, 0.80, 0.030, 0.008)):
    r = bmesh.ops.create_cube(bm, size=1.0)
    for v in r["verts"]:
        v.co = Vector((v.co.x * t, y0 + (v.co.y + 0.5) * (y1 - y0), v.co.z * w))
bm.to_mesh(me)
bm.free()
sword = bpy.data.objects.new("sword", me)
scene.collection.objects.link(sword)
hb, mb = B["hand_r"], B["middle_01_r"]
palm = hb.head_local + 0.7 * (mb.head_local - hb.head_local) + Vector((0, 0, -0.03))
S_rest = Matrix(((-0.7071, -0.7071, 0, palm.x), (0.7071, -0.7071, 0, palm.y), (0, 0, 1, palm.z), (0, 0, 0, 1)))
sword.parent, sword.parent_type, sword.parent_bone = her, "BONE", "hand_r"
sword.matrix_parent_inverse = (hb.matrix_local @ Matrix.Translation((0, hb.length, 0))).inverted() @ S_rest
t = bpy.data.objects.new("left_hand_on_handle", None)
scene.collection.objects.link(t)
t.parent = sword
t.location = (0.0, -0.13, 0.05)
c = her.pose.bones["lowerarm_l"].constraints.new("IK")
c.target, c.chain_count, c.use_stretch = t, 2, False
for f, v in ((L0 - 6, 0.0), (L0, 1.0), (scene.frame_end, 1.0)):
    c.influence = v
    c.keyframe_insert("influence", frame=max(scene.frame_start, f))
bpy.ops.wm.save_as_mainfile(filepath=out)
print("SWORD done")
