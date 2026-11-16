"""Proof A3: human joint limits for a body with Unreal-style bone names. Two modes, same rules:

  blender -b <pair.blend> --python limits.py -- meter <report.json>      count where each joint leaves its human range
  blender -b <pair.blend> --python limits.py -- clamp <out.blend>        clamp every joint into range, write the keys back

Every rotation is read as the bone's turn since its rest pose (a T-pose facing -Y, Z up), relative to its parent's turn,
so the numbers do not depend on bone roll or where the figure stands. Each joint is split into the direction the bone
points (swing) and its turn about its own length (twist). Ranges are in degrees and are first guesses from anatomy
tables, to be tuned by eye: they are loose on purpose (a fighter, not a patient).

The meter reads the pose AFTER constraints, so it judges what is rendered. The clamp works on the keyed motion only.
"""
import json
import math
import sys
import bpy
from mathutils import Quaternion, Vector

mode, out_path = sys.argv[sys.argv.index("--") + 1:][:2]
scene = bpy.context.scene
f0, f1 = scene.frame_start, scene.frame_end
RIGS = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name.startswith("place_")]
TOL = 2.0
FWD, UP = Vector((0, -1, 0)), Vector((0, 0, 1))


def perp(a, d):
    return (a - a.project(d)).normalized()


# joint: bone, parent, kind, child that gives its rest direction
JOINTS = [("spine_01", "pelvis", "spine", "spine_02"), ("spine_02", "spine_01", "spine", "spine_03"),
          ("spine_03", "spine_02", "spine", "neck_01"), ("neck_01", "spine_03", "neck", "head"), ("head", "neck_01", "neck", None)]
for s in ("l", "r"):
    JOINTS += [("clavicle_" + s, "spine_03", "clavicle", "upperarm_" + s), ("upperarm_" + s, "clavicle_" + s, "shoulder", "lowerarm_" + s),
               ("lowerarm_" + s, "upperarm_" + s, "elbow", "hand_" + s), ("hand_" + s, "lowerarm_" + s, "wrist", "middle_01_" + s),
               ("thigh_" + s, "pelvis", "hip", "calf_" + s), ("calf_" + s, "thigh_" + s, "knee", "foot_" + s),
               ("foot_" + s, "calf_" + s, "ankle", "ball_" + s)]


def clampv(x, lo, hi):
    return max(lo, min(hi, x)), max(0.0, lo - x, x - hi)


def swing_twist(r, d):
    ax = Vector((r.x, r.y, r.z))
    p = ax.project(d)
    tau = 2.0 * math.atan2(p.dot(d), r.w)
    tau = (tau + math.pi) % (2 * math.pi) - math.pi
    tw = Quaternion(d, tau)
    return r @ tw.inverted(), tau


def analyse(r, kind, d, side):
    """returns (worst excess in degrees, clamped rotation)"""
    D = math.degrees
    R = math.radians
    swing, tau = swing_twist(r, d)
    v = (swing @ d).normalized()
    ex = []

    def twist(limit):
        t, e = clampv(D(tau), -limit, limit)
        ex.append(e)
        return Quaternion(d, R(t))

    if kind in ("elbow", "knee"):
        bend = perp(FWD if kind == "elbow" else -FWD, d)             # elbows fold forward, knees fold back
        sidev = d.cross(bend).normalized()
        flex, e1 = clampv(D(math.atan2(v.dot(bend), v.dot(d))), 0.0, 150.0)
        off, e2 = clampv(D(math.asin(max(-1, min(1, v.dot(sidev))))), -12.0, 12.0)
        ex += [e1, e2]
        vc = math.cos(R(off)) * (math.cos(R(flex)) * d + math.sin(R(flex)) * bend) + math.sin(R(off)) * sidev
        tq = twist(5.0 if kind == "elbow" else 10.0)
    elif kind == "hip":
        fw = perp(FWD, d)
        outw = perp(Vector((side, 0, 0)), d)
        a, e2 = clampv(D(math.asin(max(-1, min(1, v.dot(outw))))), -30.0, 60.0)
        f, e1 = clampv(D(math.atan2(v.dot(fw), v.dot(d))), -30.0, 125.0)
        ex += [e1, e2]
        vc = math.cos(R(a)) * (math.cos(R(f)) * d + math.sin(R(f)) * fw) + math.sin(R(a)) * outw
        tq = twist(50.0)
    elif kind in ("spine", "neck"):
        fw = perp(FWD, d)
        sx = d.cross(fw).normalized()
        lim = (-12.0, 25.0, 12.0, 17.0) if kind == "spine" else (-30.0, 30.0, 22.0, 40.0)
        sd, e2 = clampv(D(math.asin(max(-1, min(1, v.dot(sx))))), -lim[2], lim[2])
        fb, e1 = clampv(D(math.atan2(v.dot(fw), v.dot(d))), lim[0], lim[1])
        ex += [e1, e2]
        vc = math.cos(R(sd)) * (math.cos(R(fb)) * d + math.sin(R(fb)) * fw) + math.sin(R(sd)) * sx
        tq = twist(lim[3])
    elif kind == "shoulder":
        fw = perp(FWD, d)
        up = d.cross(fw).normalized()
        a, b, c = v.dot(d), v.dot(fw), v.dot(up)
        a0, b0 = a, b
        if b < -math.sin(R(50.0)):                                      # no further than 50 degrees behind the body
            b = -math.sin(R(50.0))
        if a < 0 and b < 0:                                             # not across the body AND behind it
            b = 0.0
        if a < -0.75:                                                   # not further across the chest than this
            a = -0.75
        vc = (a * d + b * fw + c * up).normalized()
        ex.append(D(v.angle(vc)) if (a != a0 or b != b0) else 0.0)
        tq = twist(100.0)
    else:                                                               # a cone: clavicle, wrist, ankle
        cone, tl = {"clavicle": (25.0, 10.0), "wrist": (75.0, 90.0), "ankle": (45.0, 40.0)}[kind]
        ang = D(d.angle(v)) if v.length > 0 else 0.0
        ex.append(max(0.0, ang - cone))
        vc = v if ang <= cone else d.slerp(v, cone / ang)
        tq = twist(tl)
    vc.normalize()
    return max(ex), d.rotation_difference(vc) @ tq


def rest_dirs(rig):
    B = rig.data.bones
    out = {}
    for bone, parent, kind, child in JOINTS:
        d = (B[child].head_local - B[bone].head_local).normalized() if child else UP.copy()
        out[bone] = d
    return out


def deltas(rig_eval, rig):
    """each bone's turn since rest, in armature axes"""
    B = rig.data.bones
    q = {}
    for name in ["pelvis"] + [j[0] for j in JOINTS]:
        q[name] = (rig_eval.pose.bones[name].matrix.to_3x3() @ B[name].matrix_local.to_3x3().inverted()).to_quaternion()
    return q


if mode == "meter":
    report = {}
    dg = bpy.context.evaluated_depsgraph_get()
    stats = {rig.parent.name: {j[0]: [0, 0.0, 0] for j in JOINTS} for rig in RIGS}
    for f in range(f0, f1 + 1):
        scene.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        for rig in RIGS:
            dirs = rest_dirs(rig)
            q = deltas(rig.evaluated_get(dg), rig)
            for bone, parent, kind, child in JOINTS:
                r = q[parent].inverted() @ q[bone]
                e, _ = analyse(r, kind, dirs[bone], 1.0 if bone.endswith("_l") else -1.0)
                st = stats[rig.parent.name][bone]
                if e > TOL:
                    st[0] += 1
                    if e > st[1]:
                        st[1], st[2] = e, f
    n = f1 - f0 + 1
    for who, js in stats.items():
        bad = {b: {"frames_pct": round(100.0 * s[0] / n, 1), "worst_deg": round(s[1], 1), "worst_frame": s[2]} for b, s in js.items() if s[0]}
        tot = sum(s[0] for s in js.values())
        report[who] = {"joint_frames_out_of_range_pct": round(100.0 * tot / (n * len(JOINTS)), 2), "joints": bad}
        print("METER %s: %.2f%% of joint-frames out of range" % (who, report[who]["joint_frames_out_of_range_pct"]))
        for b, s in sorted(bad.items(), key=lambda kv: -kv[1]["worst_deg"]):
            print("METER   %-12s %5.1f%% of frames, worst %5.1f deg at frame %d" % (b, s["frames_pct"], s["worst_deg"], s["worst_frame"]))
    # how far apart are the two rest poses? (a large gap would make the retarget itself a source of twist error)
    srcs = [o for o in bpy.data.objects if o.type == "ARMATURE" and "Hips" in o.data.bones]
    if srcs and RIGS:
        sb, tb = srcs[0].data.bones, RIGS[0].data.bones
        sw = srcs[0].matrix_world.to_3x3()
        for s_a, s_b, t_a, t_b in (("LeftArm", "LeftForeArm", "upperarm_l", "lowerarm_l"), ("LeftForeArm", "LeftHand", "lowerarm_l", "hand_l"),
                                   ("LeftLeg", "LeftShin", "thigh_l", "calf_l"), ("LeftShin", "LeftFoot", "calf_l", "foot_l"),
                                   ("Spine1", "Chest", "spine_01", "spine_03")):
            sd = (sw @ (sb[s_b].head_local - sb[s_a].head_local)).normalized()
            td = (tb[t_b].head_local - tb[t_a].head_local).normalized()
            print("METER rest pose gap %-11s %.1f deg" % (t_a, math.degrees(sd.angle(td))))
    json.dump(report, open(out_path, "w"), indent=1)
else:
    changed = 0
    for rig in RIGS:
        B = rig.data.bones
        dirs = rest_dirs(rig)
        for f in range(f0, f1 + 1):
            scene.frame_set(f)
            q = deltas(rig, rig)
            new = {"pelvis": q["pelvis"]}
            arm_rot = {"pelvis": rig.pose.bones["pelvis"].matrix.to_3x3().to_quaternion()}
            for bone, parent, kind, child in JOINTS:
                r = new[parent].inverted() @ q[bone]
                e, rc = analyse(r, kind, dirs[bone], 1.0 if bone.endswith("_l") else -1.0)
                if e <= TOL:
                    rc = r
                else:
                    changed += 1
                new[bone] = new[parent] @ rc
                qa = new[bone] @ B[bone].matrix_local.to_3x3().to_quaternion()
                L = (B[parent].matrix_local.inverted() @ B[bone].matrix_local).to_3x3().to_quaternion()
                pb = rig.pose.bones[bone]
                pb.rotation_quaternion = (arm_rot[parent] @ L).inverted() @ qa
                pb.keyframe_insert("rotation_quaternion", frame=f)
                arm_rot[bone] = qa
                # the mesh's twist bones: half the wrist's or ankle's twist down the forearm or shin, and half the
                # shoulder's or hip's twist taken back out near the joint, so the skin does not wring at one ring
                tb = {"wrist": ("lowerarm_twist_01_", parent, 0.5), "ankle": ("calf_twist_01_", parent, 0.5),
                      "shoulder": ("upperarm_twist_01_", bone, -0.5), "hip": ("thigh_twist_01_", bone, -0.5)}.get(kind)
                if tb and (tb[0] + bone[-1]) in B:
                    tname, owner = tb[0] + bone[-1], tb[1]
                    axis = dirs[owner]
                    _, tau = swing_twist(rc if kind in ("wrist", "ankle") else new[parent].inverted() @ new[bone], axis)
                    qt = (new[owner] @ Quaternion(axis, tb[2] * tau)) @ B[tname].matrix_local.to_3x3().to_quaternion()
                    Lt = (B[owner].matrix_local.inverted() @ B[tname].matrix_local).to_3x3().to_quaternion()
                    tp = rig.pose.bones[tname]
                    tp.rotation_mode = "QUATERNION"
                    tp.rotation_quaternion = (arm_rot[owner] @ Lt).inverted() @ qt
                    tp.keyframe_insert("rotation_quaternion", frame=f)
    print("CLAMP corrected", changed, "joint-frames")
    bpy.ops.wm.save_as_mainfile(filepath=out_path)
