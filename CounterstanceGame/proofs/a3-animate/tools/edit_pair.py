"""Proof A3: the edit pass. Opens the retargeted pair (pair.blend from retarget_pair_glb.py) and applies an edit list
(JSON) to HER, as constraints over the solved motion, then renders from the same side camera.

  blender -b <pair.blend> --python edit_pair.py -- <edits.json> <out_dir>

Edit kinds (frames are the clip's, 30 per second; `blend` = frames to fade the edit in):
  {"kind": "sword"}                                             a practice sword in her right hand
  {"kind": "two_hands", "from": F, "blend": N}                  left hand to the sword's handle from frame F
  {"kind": "plant", "foot": "l"|"r", "from": A, "to": B, "at": F, "blend": N, "back": metres}
        ankle pinned to the floor where it is at frame F (pushed `back` metres away from her hips if given)
  {"kind": "hips_drop", "from": A, "blend": N, "dz": metres}     her whole body lowered from frame A (planted feet and hand targets stay)
  {"kind": "reach", "from": A, "to": B, "blend": N, "grip": [dx, z], "aim": [x, y, z]}
        right-hand grip placed dx metres ahead of her hips (at frame A) at height z, sword pointing along aim (world)
"""
import json
import math
import sys
import bpy
from mathutils import Matrix, Vector

edits_path, out_dir = sys.argv[sys.argv.index("--") + 1:][:2]
EDITS = json.load(open(edits_path))
scene = bpy.context.scene
rig = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_white"][0]
B = rig.data.bones
f0, f1 = scene.frame_start, scene.frame_end


def key_influence(con, owner_path, a, b, blend):
    """influence 0 before a-blend, 1 from a to b, held to the end if b is the last frame"""
    for f, v in ((a - blend, 0.0), (a, 1.0), (b, 1.0)) + (((b + blend, 0.0),) if b < f1 else ()):
        con.influence = v
        con.keyframe_insert("influence", frame=max(f0, f))


def empty(name, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    scene.collection.objects.link(e)
    e.location = loc
    return e


def bone_world(name, frame):
    scene.frame_set(frame)
    bpy.context.view_layer.update()
    return rig.matrix_world @ rig.pose.bones[name].matrix


sword = None
S_rest = None
for e in EDITS:
    k = e["kind"]
    if k == "sword":
        import bmesh
        me = bpy.data.meshes.new("sword")
        bm = bmesh.new()
        for (y0, y1, w, t) in ((-0.20, 0.04, 0.032, 0.026), (0.04, 0.05, 0.075, 0.06), (0.05, 0.80, 0.030, 0.008)):
            r = bmesh.ops.create_cube(bm, size=1.0)
            for v in r["verts"]:
                v.co = Vector((v.co.x * t, y0 + (v.co.y + 0.5) * (y1 - y0), v.co.z * w))
        bm.to_mesh(me)
        bm.free()
        mat = bpy.data.materials.new("sword_wood")
        mat.diffuse_color = (0.80, 0.60, 0.32, 1)
        me.materials.append(mat)
        sword = bpy.data.objects.new("sword", me)
        scene.collection.objects.link(sword)
        hb, mb = B["hand_r"], B["middle_01_r"]
        palm = hb.head_local + 0.7 * (mb.head_local - hb.head_local) + Vector((0, 0, -0.03))
        S_rest = Matrix((( -1, 0, 0, palm.x), (0, -1, 0, palm.y), (0, 0, 1, palm.z), (0, 0, 0, 1)))   # blade forward (-Y), arm along -X
        sword.parent = rig
        sword.parent_type = "BONE"
        sword.parent_bone = "hand_r"
        sword.matrix_parent_inverse = (hb.matrix_local @ Matrix.Translation((0, hb.length, 0))).inverted() @ S_rest
    elif k == "two_hands":
        t = empty("left_hand_on_handle")
        t.parent = sword
        t.location = (0.0, -0.13, 0.05)
        c = rig.pose.bones["lowerarm_l"].constraints.new("IK")
        c.target, c.chain_count, c.use_stretch = t, 2, False
        key_influence(c, None, e["from"], f1, e.get("blend", 6))
    elif k == "plant":
        bn = "foot_" + e["foot"]
        m = bone_world(bn, e["at"])
        p = m.translation.copy()
        hips = bone_world("pelvis", e["at"]).translation
        if e.get("back"):
            d = Vector((p.x - hips.x, p.y - hips.y, 0))
            if d.length > 1e-4:
                p += d.normalized() * e["back"]
        p.z = (rig.matrix_world @ B[bn].head_local).z - rig.matrix_world.translation.z + 0.0   # rest ankle height
        t = empty("plant_%s_%d" % (e["foot"], e["from"]), p)
        c = rig.pose.bones["calf_" + e["foot"]].constraints.new("IK")
        c.target, c.chain_count, c.use_stretch = t, 2, False
        key_influence(c, None, e["from"], e["to"], e.get("blend", 5))
    elif k == "hips_drop":
        d = empty("hips_drop")
        rig.parent.parent = d
        for f, z in ((f0, 0.0), (e["from"] - e.get("blend", 8), 0.0), (e["from"], e["dz"]), (f1, e["dz"])):
            d.location = (0, 0, z)
            d.keyframe_insert("location", frame=max(f0, f))
    elif k == "reach":
        hips = bone_world("pelvis", e["from"]).translation
        grip = Vector((hips.x + e["grip"][0], hips.y, e["grip"][1]))
        aim = Vector(e["aim"]).normalized()
        up = Vector((0, 0, 1))
        x = aim.cross(up).normalized()
        z = x.cross(aim).normalized()
        Rs = Matrix((x, aim, z)).transposed()                       # sword world rotation: Y along aim, Z up
        hb = B["hand_r"]
        Rh = Rs @ (S_rest.to_3x3().inverted() @ hb.matrix_local.to_3x3())
        off = hb.matrix_local.to_3x3().inverted() @ (S_rest.translation - hb.head_local)
        wrist = grip - Rh @ off
        t = empty("reach_%d" % e["from"], wrist)
        t.rotation_mode = "QUATERNION"
        t.rotation_quaternion = Rh.to_quaternion()
        c = rig.pose.bones["lowerarm_r"].constraints.new("IK")
        c.target, c.chain_count, c.use_stretch = t, 2, False
        key_influence(c, None, e["from"], e["to"], e.get("blend", 6))
        c2 = rig.pose.bones["hand_r"].constraints.new("COPY_ROTATION")
        c2.target = t
        key_influence(c2, None, e["from"], e["to"], e.get("blend", 6))

scene.render.filepath = out_dir.rstrip("/\\") + "/f_"
bpy.ops.render.render(animation=True)
bpy.ops.wm.save_as_mainfile(filepath=out_dir.rstrip("/\\") + "/pair_edited.blend")
print("DONE")
