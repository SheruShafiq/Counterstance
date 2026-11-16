"""Proof A4: write the two fighters as physical parts for the Jolt program.

  blender -b <pair_edited.blend> --python export_bodies.py -- <out_dir>

Writes <out_dir>/bodies.txt (parts, shapes, joints, collision pairs to skip) and <out_dir>/targets.txt (every part's world
pose on every frame, read after constraints, so it is what the clip renders).

Each part's own frame is the armature's axes in the rest pose (a T-pose facing -Y, Z up), centred on its shape. So at rest
every part has no rotation, and a part's world rotation on a frame is the rig's world rotation times the bone's turn since
rest. Shapes are fitted to the vertices that belong mostly to that part: capsules for limbs and neck, boxes for the hips,
the three spine parts, the head, hands and feet. Joint ranges are the ones in a3-animate/tools/limits.py, re-expressed as
Jolt swing-twist cones (or hinges for elbows and knees), each cone tilted toward the middle of its range.
"""
import math
import sys
import bpy
from mathutils import Matrix, Quaternion, Vector

out_dir = sys.argv[sys.argv.index("--") + 1:][0].rstrip("/\\")
scene = bpy.context.scene
f0, f1 = scene.frame_start, scene.frame_end
FIG = [("her", "place_white"), ("him", "place_red")]
FWD = Vector((0, -1, 0))
R = math.radians

PARTS = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head"]
for s in ("l", "r"):
    PARTS += ["upperarm_" + s, "lowerarm_" + s, "hand_" + s, "thigh_" + s, "calf_" + s, "foot_" + s]
PARENT = {"spine_01": "pelvis", "spine_02": "spine_01", "spine_03": "spine_02", "neck_01": "spine_03", "head": "neck_01"}
CHILD = {"spine_01": "spine_02", "spine_02": "spine_03", "spine_03": "neck_01", "neck_01": "head"}
for s in ("l", "r"):
    PARENT.update({"upperarm_" + s: "spine_03", "lowerarm_" + s: "upperarm_" + s, "hand_" + s: "lowerarm_" + s,
                   "thigh_" + s: "pelvis", "calf_" + s: "thigh_" + s, "foot_" + s: "calf_" + s})
    CHILD.update({"upperarm_" + s: "lowerarm_" + s, "lowerarm_" + s: "hand_" + s, "hand_" + s: "middle_01_" + s,
                  "thigh_" + s: "calf_" + s, "calf_" + s: "foot_" + s, "foot_" + s: "ball_" + s})
CAP_MAX = {"neck_01": 0.05, "upperarm": 0.055, "lowerarm": 0.042, "thigh": 0.085, "calf": 0.062}   # skin, not clothes
CAPSULE = {"neck_01"} | {p + s for p in ("upperarm_", "lowerarm_", "thigh_", "calf_") for s in ("l", "r")}
KIND = {"spine_01": "spine", "spine_02": "spine", "spine_03": "spine", "neck_01": "neck", "head": "neck"}
for s in ("l", "r"):
    KIND.update({"upperarm_" + s: "shoulder", "lowerarm_" + s: "elbow", "hand_" + s: "wrist", "thigh_" + s: "hip",
                 "calf_" + s: "knee", "foot_" + s: "ankle"})


def owner_part(group):
    """which part a vertex group's skin belongs to"""
    if group in PARTS:
        return group
    for pre, part in (("upperarm_twist", "upperarm_"), ("lowerarm_twist", "lowerarm_"), ("thigh_twist", "thigh_"),
                      ("calf_twist", "calf_"), ("ball_", "foot_"), ("clavicle_", None)):
        if group.startswith(pre):
            return "spine_03" if part is None else part + group[-1]
    for f in ("index", "middle", "ring", "pinky", "thumb"):
        if group.startswith(f + "_"):
            return "hand_" + group[-1]
    return None


def perp(a, d):
    return (a - a.project(d)).normalized()


def pct(xs, q):
    xs = sorted(xs)
    return xs[min(len(xs) - 1, max(0, int(q * (len(xs) - 1))))]


def seg_dist(p, a, b):
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-9, ab.dot(ab))))
    return (p - (a + ab * t)).length


def seg_seg(a0, a1, b0, b1, n=24):
    return min(seg_dist(a0.lerp(a1, i / n), b0, b1) for i in range(n + 1))


def fmt(v):
    return " ".join("%.6f" % x for x in v)


bodies = open(out_dir + "/bodies.txt", "w")
info = {}
rigs = {}
for fig, place in FIG:
    rig = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == place][0]
    rigs[fig] = rig
    B = rig.data.bones
    mesh = [o for o in bpy.data.objects if o.type == "MESH" and o.parent == rig and len(o.data.vertices) > 1000][0]
    to_arm = rig.matrix_world.inverted() @ mesh.matrix_world
    names = [g.name for g in mesh.vertex_groups]
    verts = {p: [] for p in PARTS}
    for v in mesh.data.vertices:
        best, w = None, 0.0
        for g in v.groups:
            if g.weight > w:
                best, w = names[g.group], g.weight
        part = owner_part(best) if best else None
        if part:
            verts[part].append(to_arm @ v.co)
    shapes = {}
    for p in PARTS:
        vs = verts[p]
        if p in CAPSULE:
            a, b = B[p].head_local.copy(), B[CHILD[p]].head_local.copy()
            if p.startswith("thigh"):                 # start below the hip socket, so the two thighs can still collide
                a = a.lerp(b, 0.15)
            r = max(0.03, min(CAP_MAX[p.rsplit("_", 1)[0] if p != "neck_01" else p], pct([seg_dist(v, a, b) for v in vs], 0.4)))
            c = (a + b) / 2
            shapes[p] = ("capsule", c, a - c, b - c, r)
        elif p == "head":                         # a ball for the skull (the head's weights take in the hair)
            a = B["head"].head_local + Vector((0, -0.01, 0.06))
            b = a + Vector((0, 0, 0.05))
            c = (a + b) / 2
            shapes[p] = ("capsule", c, a - c, b - c, 0.095)
        else:
            lo = Vector([pct([v[i] for v in vs], 0.03) for i in range(3)])
            hi = Vector([pct([v[i] for v in vs], 0.97) for i in range(3)])
            if p == "pelvis":                         # the pelvis box stops where the thighs and the waist begin
                hi.z = min(hi.z, B["spine_01"].head_local.z + 0.02)
                lo.z = max(lo.z, B["thigh_l"].head_local.z - 0.06)
            c = (lo + hi) / 2
            shapes[p] = ("box", c, (hi - lo) / 2)
    # collision pairs inside one figure to skip: parent and child, and any two parts already touching at rest
    def hull(p):
        s = shapes[p]
        if s[0] == "capsule":
            return s[1] + s[2], s[1] + s[3], s[4]
        return None

    skip = set()
    for i, p in enumerate(PARTS):
        for q in PARTS[i + 1:]:
            if PARENT.get(p) == q or PARENT.get(q) == p:
                skip.add((p, q))
                continue
            hp, hq = hull(p), hull(q)
            if hp and hq:
                touching = seg_seg(hp[0], hp[1], hq[0], hq[1]) < hp[2] + hq[2] + 0.005
            else:
                def box(p):
                    s = shapes[p]
                    if s[0] == "box":
                        return s[1] - s[2], s[1] + s[2]
                    a, b, r = s[1] + s[2], s[1] + s[3], s[4]
                    return Vector([min(a[k], b[k]) - r for k in range(3)]), Vector([max(a[k], b[k]) + r for k in range(3)])
                (l1, h1), (l2, h2) = box(p), box(q)
                touching = all(l1[k] < h2[k] + 0.005 and l2[k] < h1[k] + 0.005 for k in range(3))
            if touching:
                skip.add((p, q))
    bodies.write("figure %s %d\n" % (fig, len(PARTS)))
    for p in PARTS:
        s = shapes[p]
        if s[0] == "capsule":
            bodies.write("part %s %s capsule %s %s %s %.6f\n" % (p, PARENT.get(p, "-"), fmt(s[1]), fmt(s[2]), fmt(s[3]), s[4]))
        else:
            bodies.write("part %s %s box %s %s\n" % (p, PARENT.get(p, "-"), fmt(s[1]), fmt(s[2])))
    # joints, in armature space at rest
    for p in PARTS[1:]:
        k = KIND[p]
        pos = B[p].head_local
        d = (B[CHILD[p]].head_local - B[p].head_local).normalized() if p != "head" else Vector((0, 0, 1))
        side = 1.0 if p.endswith("_l") else -1.0
        if k in ("elbow", "knee"):
            bend = perp(FWD if k == "elbow" else -FWD, d)
            h = d.cross(bend).normalized()
            bodies.write("hinge %s %s %s %s %.6f %.6f\n" % (p, fmt(pos), fmt(h), fmt(d), 0.0, R(150)))
            continue
        # the cone's two swing directions: `fa` is fore and aft (toward fw), `sd` is sideways (toward sx)
        fw = perp(FWD, d)
        sx = d.cross(fw).normalized()
        if k == "spine":
            fa, sd, tw = (-12, 25), (-12, 12), 17
        elif k == "neck":
            fa, sd, tw = (-30, 30), (-22, 22), 40
        elif k == "hip":
            out = perp(Vector((side, 0, 0)), d)                 # abduction (away from the other leg) up to 60, across 30
            fa, sd, tw = (-30, 125), ((-30, 60) if out.dot(sx) > 0 else (-60, 30)), 50
        elif k == "shoulder":
            fa, sd, tw = (-50, 130), (-95, 95), 100
        elif k == "wrist":
            fa, sd, tw = (-75, 75), (-75, 75), 90
        else:                                                   # ankle
            fa, sd, tw = (-45, 45), (-45, 45), 40
        # Jolt six-axis joint, measured from the rest pose like the meter: X = bone direction (twist about it), Y = fw;
        # turning about Z (= X x Y = sx) swings the bone toward fw, so fore-aft goes there; turning about Y swings it
        # toward -sx, so the sideways range is mirrored there
        bodies.write("sixdof %s %s %s %s %.6f %.6f %.6f %.6f %.6f %.6f\n" % (
            p, fmt(pos), fmt(d), fmt(fw), R(fa[0]), R(fa[1]), R(-sd[1]), R(-sd[0]), R(-tw), R(tw)))
    for p, q in sorted(skip):
        bodies.write("skip %s %s\n" % (p, q))
    info[fig] = (rig, shapes)

# the frame his head comes off: the mask on his head's weights switches on there
L = None
for o in bpy.data.objects:
    ad = o.animation_data
    if o.type == "MESH" and o.parent == rigs["him"] and ad and ad.action:
        for fc in getattr(ad.action, "fcurves", []):
            if "show_render" in fc.data_path:
                for kp in fc.keyframe_points:
                    if kp.co[1] > 0.5:
                        L = int(round(kp.co[0])) if L is None else min(L, int(round(kp.co[0])))
if L is None:                                             # Blender 5 layered actions: walk the channelbags
    for o in bpy.data.objects:
        ad = o.animation_data
        if o.type == "MESH" and o.parent == rigs["him"] and ad and ad.action:
            for layer in ad.action.layers:
                for strip in layer.strips:
                    for cb in strip.channelbags:
                        for fc in cb.fcurves:
                            if "show_render" in fc.data_path:
                                for kp in fc.keyframe_points:
                                    if kp.co[1] > 0.5:
                                        L = int(round(kp.co[0])) if L is None else min(L, int(round(kp.co[0])))
bodies.write("cut %d\n" % (L if L is not None else -1))
bodies.write("frames %d %d %d\n" % (f0, f1, scene.render.fps))
bodies.close()
print("EXPORT cut frame", L)

tg = open(out_dir + "/targets.txt", "w")
for f in range(f0, f1 + 1):
    scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    for fig, (rig, shapes) in info.items():
        re = rig.evaluated_get(dg)
        W = re.matrix_world
        for p in PARTS:
            D = re.pose.bones[p].matrix @ rig.data.bones[p].matrix_local.inverted()
            M = W @ D @ Matrix.Translation(shapes[p][1])
            q = M.to_quaternion()
            t = M.translation
            tg.write("%d %s %s %s %.6f %.6f %.6f %.6f\n" % (f, fig, p, fmt(t), q.x, q.y, q.z, q.w))
tg.close()
print("EXPORT done", f1 - f0 + 1, "frames")
