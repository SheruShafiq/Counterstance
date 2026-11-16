import bpy
for o in bpy.data.objects:
    print('OBJ', o.type, o.name, [round(x,3) for x in o.dimensions], o.parent.name if o.parent else None)
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
print('ARM', arm.name, 'scale', tuple(arm.scale), 'loc', tuple(arm.location))
for b in arm.data.bones:
    print('B', b.name, '|', b.parent.name if b.parent else '-', '|', [round(x,3) for x in b.head_local], [round(x,3) for x in b.tail_local])
