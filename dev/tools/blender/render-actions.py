# Render side and front frames of 2B rip actions: blender -b <blend> -P render-actions.py -- <ids,comma> <frames> <outdir> (dev/refs/2b-rip/README.md)
import bpy, sys, math, mathutils
argv=sys.argv[sys.argv.index('--')+1:]
ids=argv[0].split(','); nfr=int(argv[1]); out=argv[2]
sc=bpy.context.scene; a=bpy.data.objects['2BRip_Rig']
if not a.animation_data: a.animation_data_create()
sc.render.engine='BLENDER_WORKBENCH'; sc.display.shading.light='STUDIO'; sc.display.shading.color_type='TEXTURE'
sc.render.resolution_x=320; sc.render.resolution_y=480; sc.render.film_transparent=False
sc.world.color=(0.05,0.05,0.06) if sc.world else None
cam=bpy.data.objects['Camera']; cam.data.type='ORTHO'; cam.data.ortho_scale=2.6
acts={x.name[7:11]:x for x in bpy.data.actions}
for aid in ids:
    act=acts.get(aid)
    if act is None and aid!='rest': continue
    if aid=='rest': a.animation_data.action=None
    else:
        a.animation_data.action=act
        if act.slots: a.animation_data.action_slot=act.slots[0]
    f0,f1=(0,0) if aid=='rest' else act.frame_range
    for i in range(nfr):
        f=f0+(f1-f0)*i/max(1,nfr-1); sc.frame_set(int(f), subframe=f%1)
        h=a.matrix_world @ a.pose.bones['bone000'].head
        for side,(dx,dy) in (('s',(4,0)),('f',(0,-4))):
            cam.location=(h.x+dx, h.y+dy, 1.0); 
            cam.rotation_euler=mathutils.Vector((h.x-cam.location.x, h.y-cam.location.y, 0)).to_track_quat('-Z','Y').to_euler()
            sc.render.filepath=f"{out}/{aid}_{side}_{i:02d}.png"; bpy.ops.render.render(write_still=True)
