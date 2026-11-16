"""Proof A3: the edit pass for the restaged kill (he kneels upright, she cuts level). Opens the retargeted pair and
applies, over the solved motion:
  - a practice sword in her right hand; her left hand on the handle during the wind-up;
  - both her feet pinned in the finish;
  - the blade aimed at his neck at the land frame L, then carried on through and past it (the video model always
    stops the blade at the body, so the follow-through is ours);
  - at L his head parts from the body and falls.

  blender -b <pair.blend> --python edit_duo.py -- <out_dir> <L> [through_degrees]
"""
import math
import sys
import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector

args = sys.argv[sys.argv.index("--") + 1:]
out_dir, L = args[0], int(args[1])
THROUGH = math.radians(float(args[2])) if len(args) > 2 else math.radians(60)
scene = bpy.context.scene
f0, f1 = scene.frame_start, scene.frame_end
her = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_white"][0]
him = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_red"][0]
B = her.data.bones


def key_influence(con, a, b, blend):
    for f, v in ((a - blend, 0.0), (a, 1.0), (b, 1.0)) + (((b + blend, 0.0),) if b < f1 else ()):
        con.influence = v
        con.keyframe_insert("influence", frame=max(f0, f))


def empty(name, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    scene.collection.objects.link(e)
    e.location = loc
    return e


def world(rig, bone, frame):
    scene.frame_set(frame)
    bpy.context.view_layer.update()
    return rig.matrix_world @ rig.pose.bones[bone].matrix


# --- the sword, in her right hand -----------------------------------------------------------------------------------
me = bpy.data.meshes.new("sword")
bm = bmesh.new()
for (y0, y1, w, t) in ((-0.20, 0.04, 0.032, 0.026), (0.04, 0.05, 0.075, 0.06), (0.05, 0.80, 0.030, 0.008)):
    r = bmesh.ops.create_cube(bm, size=1.0)
    for v in r["verts"]:
        v.co = Vector((v.co.x * t, y0 + (v.co.y + 0.5) * (y1 - y0), v.co.z * w))
bm.to_mesh(me)
bm.free()
mat = bpy.data.materials.new("sword_wood")
mat.diffuse_color = (0.85, 0.66, 0.36, 1)
me.materials.append(mat)
sword = bpy.data.objects.new("sword", me)
scene.collection.objects.link(sword)
hb, mb = B["hand_r"], B["middle_01_r"]
palm = hb.head_local + 0.7 * (mb.head_local - hb.head_local) + Vector((0, 0, -0.03))
S_rest = Matrix(((-0.7071, -0.7071, 0, palm.x), (0.7071, -0.7071, 0, palm.y), (0, 0, 1, palm.z), (0, 0, 0, 1)))
sword.parent, sword.parent_type, sword.parent_bone = her, "BONE", "hand_r"
sword.matrix_parent_inverse = (hb.matrix_local @ Matrix.Translation((0, hb.length, 0))).inverted() @ S_rest
HAND_FROM_SWORD = S_rest.to_3x3().inverted() @ hb.matrix_local.to_3x3()

# --- left hand on the handle through the wind-up and the swing --------------------------------------------------------
t = empty("left_hand_on_handle")
t.parent = sword
t.location = (0.0, -0.13, 0.05)
c = her.pose.bones["lowerarm_l"].constraints.new("IK")
c.target, c.chain_count, c.use_stretch = t, 2, False
key_influence(c, L - 16, L, 5)

# --- feet pinned in the finish -----------------------------------------------------------------------------------------
for side in ("l", "r"):
    p = world(her, "foot_" + side, min(f1, L + 22)).translation.copy()
    p.z = (her.matrix_world @ B["foot_" + side].head_local).z
    scene.frame_set(f0)
    p.z = B["foot_" + side].head_local.z                     # rest ankle height above the floor (rig stands on z = 0)
    e = empty("plant_" + side, p)
    c = her.pose.bones["calf_" + side].constraints.new("IK")
    c.target, c.chain_count, c.use_stretch = e, 2, False
    key_influence(c, L + 6, f1, 6)

# --- the blade: onto his neck at L, then through and past ---------------------------------------------------------------
grip = world(her, "hand_r", L).translation.copy()
neck = world(him, "neck_01", L).translation.copy()
head_top = world(him, "head", L).translation.copy()
target = neck.lerp(head_top, 0.5)
aimL = (target - grip)
print("EDIT grip", [round(v, 2) for v in grip], "his neck", [round(v, 2) for v in target], "distance", round(aimL.length, 2), "(blade 0.80)")
aimL.normalize()
# which way the swing turns, seen from above: the sign of the hand's turn about her chest over the frames before L
chest = world(her, "spine_03", L).translation
a_prev = world(her, "hand_r", L - 4).translation - world(her, "spine_03", L - 4).translation
a_now = grip - chest
turn = math.copysign(1.0, a_prev.x * a_now.y - a_prev.y * a_now.x)
print("EDIT swing turns", "counter-clockwise" if turn > 0 else "clockwise", "seen from above")


def hand_quat(aim):
    aim = aim.normalized()
    x = aim.cross(Vector((0, 0, 1))).normalized()
    z = x.cross(aim).normalized()
    return (Matrix((x, aim, z)).transposed() @ HAND_FROM_SWORD).to_quaternion()


aimer = empty("blade_aim")
aimer.rotation_mode = "QUATERNION"
prev = None
for f, ang in ((L, 0.0), (L + 1, 0.30), (L + 2, 0.62), (L + 3, 0.85), (L + 5, 1.0), (f1, 1.0)):
    q = hand_quat(Matrix.Rotation(turn * THROUGH * ang, 3, "Z") @ aimL)
    if prev is not None and q.dot(prev) < 0:
        q.negate()
    prev = q
    aimer.rotation_quaternion = q
    aimer.keyframe_insert("rotation_quaternion", frame=f)
c = her.pose.bones["hand_r"].constraints.new("COPY_ROTATION")
c.target = aimer
key_influence(c, L, f1, 4)

# --- his head --------------------------------------------------------------------------------------------------------
body = [o for o in bpy.data.objects if o.type == "MESH" and o.parent == him][0]
head_obj = body.copy()
head_obj.data = body.data
scene.collection.objects.link(head_obj)
groups = [g.name for g in body.vertex_groups]
print("EDIT head group present:", "head" in groups)
for o, inv in ((body, True), (head_obj, False)):
    m = o.modifiers.new("part", "MASK")
    m.vertex_group, m.invert_vertex_group, m.threshold = "head", inv, 0.5
    for f, on in ((L - 1, False), (L, True)):
        m.show_render = on
        m.show_viewport = on
        m.keyframe_insert("show_render", frame=f)
for f, hide in ((L - 1, True), (L, False)):
    head_obj.hide_render = hide
    head_obj.keyframe_insert("hide_render", frame=f)

hp = him.pose.bones["head"]
M0 = world(him, "head", L).copy()
rig_inv = him.matrix_world.inverted()
vel = Vector((aimL.y * -turn, aimL.x * turn, 0.0)) * 1.6 + Vector((0, -0.5, 2.3))   # along the blade's travel, toward camera, up
floor_z = 0.11
pos, v, spin = M0.translation.copy(), vel.copy(), 0.0
dt = 1.0 / scene.render.fps
for f in range(L, f1 + 1):
    scene.frame_set(f)
    if f > L:
        v.z -= 9.8 * dt
        pos = pos + v * dt
        if pos.z < floor_z:
            pos.z = floor_z
            v = Vector((v.x * 0.55, v.y * 0.55, -v.z * 0.28 if abs(v.z) > 0.6 else 0.0))
        spin += (6.0 if pos.z > floor_z + 0.01 else 2.2 * v.length) * dt
    Mw = Matrix.Translation(pos) @ (Matrix.Rotation(spin, 4, Vector((0.3, 1.0, 0.0)).normalized()) @ M0.to_3x3().to_4x4())
    hp.matrix = rig_inv @ Mw
    hp.keyframe_insert("location", frame=f)
    hp.keyframe_insert("rotation_quaternion", frame=f)

scene.render.filepath = out_dir.rstrip("/\\") + "/f_"
bpy.ops.render.render(animation=True)
bpy.ops.wm.save_as_mainfile(filepath=out_dir.rstrip("/\\") + "/pair_edited.blend")
print("DONE")
