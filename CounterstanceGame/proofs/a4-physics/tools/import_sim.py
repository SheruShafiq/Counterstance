"""Proof A4: put the simulated parts back on the two rigs, render from the same side camera, save the blend.

  blender -b <clip.blend> --python import_sim.py -- <bodies.txt> <sim.txt> <out_dir>

Every simulated part sets its bone's turn (the hips and his freed head also their place); bones that are not simulated
(clavicles, fingers, twist bones, toes) keep the clip's motion relative to their parent. Her constraints (the left hand
on the handle, the foot pins, the blade aim) are removed first: their effect is already in what the physics tracked.
"""
import sys
import bpy
from mathutils import Matrix, Quaternion, Vector

bodies_path, sim_path, out_dir = sys.argv[sys.argv.index("--") + 1:][:3]
out_dir = out_dir.rstrip("/\\")
scene = bpy.context.scene
FIG = {"her": "place_white", "him": "place_red"}

centre, parent, order, cut = {}, {}, {}, -1
fig = None
for line in open(bodies_path):
    t = line.split()
    if t[0] == "figure":
        fig = t[1]
        order[fig] = []
    elif t[0] == "part":
        centre[(fig, t[1])] = Vector(tuple(map(float, t[4:7])))
        parent[(fig, t[1])] = None if t[2] == "-" else t[2]
        order[fig].append(t[1])
    elif t[0] == "cut":
        cut = int(t[1])

sim = {}
for line in open(sim_path):
    t = line.split()
    p = tuple(map(float, t[3:10]))
    sim[(int(t[0]), t[1], t[2])] = (Vector(p[:3]), Quaternion((p[6], p[3], p[4], p[5])))

rigs = {}
for f_, place in FIG.items():
    rig = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == place][0]
    rigs[f_] = rig
    for pb in rig.pose.bones:
        for c in list(pb.constraints):
            pb.constraints.remove(c)
    for name in order[f_]:
        rig.pose.bones[name].rotation_mode = "QUATERNION"

prev = {}
for f in range(scene.frame_start, scene.frame_end + 1):
    scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    for f_, rig in rigs.items():
        B = rig.data.bones
        W = rig.evaluated_get(dg).matrix_world
        root_m = rig.evaluated_get(dg).pose.bones["root"].matrix.copy()
        A = {}
        for name in order[f_]:
            p, q = sim[(f, f_, name)]
            M = Matrix.Translation(p) @ q.to_matrix().to_4x4()
            A[name] = W.inverted() @ M @ Matrix.Translation(-centre[(f_, name)]) @ B[name].matrix_local
            pn = B[name].parent.name                      # the bone's own parent in the rig (a clavicle for the arms)
            if pn in A:
                P = A[pn]
            elif pn.startswith("clavicle"):
                cb = rig.pose.bones[pn]
                P = A["spine_03"] @ (B["spine_03"].matrix_local.inverted() @ B[pn].matrix_local) @ cb.matrix_basis
            else:
                P = root_m
            basis = (P @ (B[pn].matrix_local.inverted() @ B[name].matrix_local)).inverted() @ A[name]
            pb = rig.pose.bones[name]
            qb = basis.to_quaternion()
            if (f_, name) in prev and qb.dot(prev[(f_, name)]) < 0:
                qb.negate()
            prev[(f_, name)] = qb
            pb.rotation_quaternion = qb
            pb.keyframe_insert("rotation_quaternion", frame=f)
            if name == "pelvis" or (f_ == "him" and name == "head"):
                pb.location = basis.translation
                pb.keyframe_insert("location", frame=f)

scene.frame_set(scene.frame_start)
scene.render.filepath = out_dir + "/f_"
bpy.ops.render.render(animation=True)
bpy.ops.wm.save_as_mainfile(filepath=out_dir + "/pair_physics.blend")
print("IMPORT done")
