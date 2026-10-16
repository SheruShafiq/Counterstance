# Export 2B rip actions as our 17-joint skeleton, one sample per 60 Hz game frame (the file holds NieR's 60 fps motion converted to 24 fps:
# 34 game frames = 13.6 file frames), world metres, z up, she faces -Y. Writes dev/refs/2b-rip/joints/<id>.json.
#   blender -b dev/refs/2b-rip/2B_Rip_v1_6_R.blend -P dev/tools/blender/export-joints.py -- 0002,0006
# The map (dev/refs/2b-rip/README.md): her right arm is bone006-009 (x < 0 while she faces -Y), her right leg bone015-018.
import bpy, sys, json, os
ids = sys.argv[sys.argv.index('--') + 1].split(',')
a = bpy.data.objects['2BRip_Rig']; sc = bpy.context.scene
if not a.animation_data: a.animation_data_create()
MAP = {'hip': 'bone000', 'chest': 'bone003', 'neck': 'bone004', 'head': 'bone005', 'shR': 'bone007', 'elR': 'bone008', 'haR': 'bone009',
       'shL': 'bone011', 'elL': 'bone012', 'haL': 'bone013', 'hpR': 'bone015', 'knR': 'bone016', 'ftR': 'bone017', 'toR': 'bone018',
       'hpL': 'bone019', 'knL': 'bone020', 'ftL': 'bone021', 'toL': 'bone022'}
acts = {x.name[7:11]: x for x in bpy.data.actions}
out_dir = os.path.join(os.path.dirname(bpy.data.filepath), 'joints'); os.makedirs(out_dir, exist_ok=True)
for aid in ids:
    act = acts[aid]; a.animation_data.action = act
    if act.slots: a.animation_data.action_slot = act.slots[0]
    f0, f1 = act.frame_range; n = int(round((f1 - f0) / 0.4)); frames = []
    for i in range(n + 1):
        f = f0 + i * 0.4; sc.frame_set(int(f), subframe=f - int(f))
        J = {}
        for k, b in MAP.items():
            pb = a.pose.bones[b]; h = a.matrix_world @ pb.head; J[k] = [round(h.x, 4), round(h.y, 4), round(h.z, 4)]
        # the head's own up axis, for where the face points
        m = a.matrix_world.to_3x3() @ a.pose.bones['bone005'].matrix.to_3x3(); J['headY'] = [round(m.col[1][j], 4) for j in range(3)]; J['headZ'] = [round(m.col[2][j], 4) for j in range(3)]
        frames.append(J)
    json.dump({'id': 'pl0000_' + aid, 'hz': 60, 'frames': frames}, open(os.path.join(out_dir, aid + '.json'), 'w'))
    print('wrote', aid, len(frames))
