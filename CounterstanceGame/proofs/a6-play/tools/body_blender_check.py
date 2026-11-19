"""Proof A6: play the page's clips on a body with Blender's own armature, and compare with body_pose.py (which the sheets are drawn from).

  blender -b --factory-startup --python body_blender_check.py -- <body.glb> [<body.glb> ...]

For each body: import it (bone orientations kept: bone_heuristic BLENDER), import clips/slash1.glb and clips/idle.glb (armature + action), give the
body's armature the clip's action (the clips animate bones by name), evaluate the skinned mesh at some frames, and compare every vertex with
body_pose's numpy skinning of the same frame. Blender's import turns a clip's location into an offset from the clip's own rest, so the hips are
moved by (clip - Vee's rest) from the body's own rest; body_pose is given that rule for this check (the page itself puts the hips at the clip's
place scaled by k). Finger tracks are included here (the page leaves them to hands.js). Prints the largest vertex difference in metres.
"""
import os
import sys

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
sys.path.insert(0, HERE)
import body_pose   # noqa: E402

files = sys.argv[sys.argv.index("--") + 1:]
PLAY = body_pose.PLAY
vee = body_pose.Body(os.path.join(PLAY, "vee.glb"))
vee_pelvis_t = np.array(vee.js["nodes"][vee.by["pelvis"]]["translation"])
SHOTS = [("idle", 0), ("slash1", 7), ("slash1", 13), ("slash1", 31)]
clips = {c.name: c for c in body_pose.load_clips()}


def to_blender(a):
    return np.stack([a[:, 0], -a[:, 2], a[:, 1]], axis=1)


def clear():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for a in list(bpy.data.actions):
        bpy.data.actions.remove(a)


for f in files:
    clear()
    bpy.ops.import_scene.gltf(filepath=f, bone_heuristic="BLENDER")
    arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
    skin = max([o for o in bpy.data.objects if o.type == "MESH"], key=lambda o: len(o.data.vertices))
    body = body_pose.Body(f)
    pel_rest_t = np.array(body.js["nodes"][body.by["pelvis"]]["translation"])
    worst = 0.0
    msgs = []
    for cname, frame in SHOTS:
        before = set(bpy.data.objects.keys())
        bpy.ops.import_scene.gltf(filepath=os.path.join(PLAY, "clips", cname + ".glb"), bone_heuristic="BLENDER")
        new = [bpy.data.objects[n] for n in bpy.data.objects.keys() if n not in before]
        carm = [o for o in new if o.type == "ARMATURE"][0]
        act = carm.animation_data.action
        arm.animation_data_create()
        arm.animation_data.action = act
        try:
            arm.animation_data.action_slot = act.slots[0]
        except Exception:
            pass
        kf = None
        for fc in act.fcurves if hasattr(act, "fcurves") else []:
            if fc.data_path == 'pose.bones["pelvis"].rotation_quaternion':
                kf = [p.co[0] for p in fc.keyframe_points]
                break
        if kf is None:                                           # slotted actions (Blender 4.4+): look through the layers
            for layer in act.layers:
                for strip in layer.strips:
                    for cb in strip.channelbags:
                        for fc in cb.fcurves:
                            if fc.data_path == 'pose.bones["pelvis"].rotation_quaternion':
                                kf = [p.co[0] for p in fc.keyframe_points]
                                break
        fr = kf[frame]                                           # the importer lays keys at time x the scene's fps, so not on whole frames
        bpy.context.scene.frame_set(int(np.floor(fr)), subframe=float(fr - np.floor(fr)))
        bpy.context.view_layer.update()
        ev = skin.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = ev.to_mesh()
        co = np.empty(len(me.vertices) * 3, dtype=np.float32)
        me.vertices.foreach_get("co", co)
        ev.to_mesh_clear()
        c = clips[cname]
        rots, pel = c.sample(frame / c.fps, 1.0, fingers=True)
        pel_rel = pel_rest_t + (pel - vee_pelvis_t)
        (pos, nor) = body.skin(body.world(rots, pel_rel))
        d = float(np.abs(co.reshape(-1, 3) - to_blender(pos)).max())
        worst = max(worst, d)
        msgs.append("%s f%d %.5f" % (cname, frame, d))
        for o in new:
            bpy.data.objects.remove(o, do_unlink=True)
    print("BLENDERCHECK %-16s largest vertex difference between Blender's armature and body_pose.py: %.5f m   (%s)" % (os.path.basename(f), worst, "; ".join(msgs)))
