import bpy, sys
p = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=p)
for o in bpy.data.objects:
    print('OBJ', o.type, o.name, [round(x,3) for x in o.dimensions], o.parent.name if o.parent else None, 'rot', [round(x,2) for x in o.rotation_euler], 'scale', [round(x,3) for x in o.scale], 'mats', [m.name for m in getattr(o.data,'materials',[])] if o.type=='MESH' else '')
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
names=[b.name for b in arm.data.bones]; print('NB', len(names))
for b in arm.data.bones:
    if not any(k in b.name.lower() for k in ('index','middle','ring','pinky','thumb')):
        print('B', b.name, '|', b.parent.name if b.parent else '-', '|', [round(x,3) for x in (arm.matrix_world@b.head_local)])
