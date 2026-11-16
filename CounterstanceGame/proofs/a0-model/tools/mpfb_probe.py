# Probe: can MPFB be scripted in Blender 5.1 from the isolated profile? Makes one human and prints what it has.
#   BLENDER_USER_RESOURCES=<proofs/a0-model/blender_profile> blender --background --python tools/mpfb_probe.py
import bpy, sys, importlib
mods = [m for m in sys.modules if m.endswith('mpfb')]
print('PROBE mpfb modules', mods)
pkg = next((m for m in ('bl_ext.user_default.mpfb',) if importlib.util.find_spec(m)), None)
print('PROBE package', pkg)
HS = importlib.import_module(pkg + '.services.humanservice').HumanService
TS = importlib.import_module(pkg + '.services.targetservice').TargetService
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
macro = TS.get_default_macro_info_dict(); macro.update(gender=0.0, age=0.5, muscle=0.5, weight=0.45, proportions=1.0, height=0.5, cupsize=0.55, firmness=0.8)
h = HS.create_human(macro_detail_dict=macro)
import mathutils
zs = [(h.matrix_world @ v.co).z for v in h.data.vertices]
print('PROBE human', h.name, len(h.data.vertices), 'verts; height', max(zs) - min(zs), 'shape keys', len(h.data.shape_keys.key_blocks) if h.data.shape_keys else 0)
print('PROBE target path', TS.target_full_path('torso-scale-horiz-incr'))
rig = HS.add_builtin_rig(h, 'game_engine')
print('PROBE rig', rig.name, len(rig.data.bones), [b.name for b in rig.data.bones][:60])
print('PROBE modifiers', [(m.type, m.name) for m in h.modifiers])
