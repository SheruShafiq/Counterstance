# Print the 2B rip's armature, bones, objects and a sample of its actions as JSON (dev/refs/2b-rip/README.md)
import bpy, json
d={}
arms=[o for o in bpy.data.objects if o.type=='ARMATURE']
a=arms[0]
d['armature']=a.name; d['nbones']=len(a.data.bones)
d['bones']=[(b.name, b.parent.name if b.parent else None, round(b.length,3)) for b in a.data.bones][:80]
d['objects']=[(o.name,o.type,o.hide_render) for o in bpy.data.objects]
d['scene']=dict(fps=bpy.context.scene.render.fps, engine=bpy.context.scene.render.engine)
d['active_action']=a.animation_data.action.name if a.animation_data and a.animation_data.action else None
acts=bpy.data.actions
d['nactions']=len(acts)
d['sample']=[(x.name, tuple(x.frame_range), len(x.fcurves) if hasattr(x,'fcurves') else None) for x in list(acts)[:10]]
d['dims']=list(a.dimensions)
print('JSON'+json.dumps(d))
