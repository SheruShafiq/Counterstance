# Blender 5.1, from the command line:
#   "C:\Program Files\Blender Foundation\Blender 5.1\blender.exe" --background --factory-startup --python tools/render_vee.py
# Imports vee/vee.glb and renders eight clay views (0..315 degrees, 0 = her front, 90 = her left side, as the approved clay sheet
# counts them) at the approved sheet's scale (350 px crown to sole in a 260 x 480 cell), twice: the body as the approved clay shows it
# (meshes named body_*: skin, head, hair, hands, feet) and dressed (everything). Then one posing test (bones turned) to show the rig poses.
# Writes vee/renders/*.png and vee/renders/info.json. Workbench engine: quick and light on the GPU.
import bpy, os, math, json, sys
from mathutils import Vector, Euler

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GLB = os.path.join(HERE, 'vee', 'vee.glb'); OUT = os.path.join(HERE, 'vee', 'renders'); os.makedirs(OUT, exist_ok=True)
CW, CH = 260, 480

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)
sc = bpy.context.scene
meshes = [o for o in sc.objects if o.type == 'MESH']
arm = next(o for o in sc.objects if o.type == 'ARMATURE')
info = {'objects': [(o.name, o.type, len(o.data.vertices) if o.type == 'MESH' else None) for o in sc.objects],
        'bones': [b.name for b in arm.data.bones]}

def bounds(objs):
    dg = bpy.context.evaluated_depsgraph_get(); lo = Vector((1e9, 1e9, 1e9)); hi = -lo
    for o in objs:
        e = o.evaluated_get(dg); m = e.to_mesh()
        for v in m.vertices:
            p = e.matrix_world @ v.co; lo = Vector(map(min, lo, p)); hi = Vector(map(max, hi, p))
        e.to_mesh_clear()
    return lo, hi

head = [o for o in meshes if o.name.startswith('body_head')]
feet = [o for o in meshes if o.name.startswith('body_foot')]
crown = bounds(head)[1].z; sole = bounds(feet)[0].z
lo, hi = bounds(meshes)
info.update(crown=crown, sole=sole, height_m=crown - sole, bbox=[list(lo), list(hi)])

sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading
sh.light = 'STUDIO'; sh.color_type = 'SINGLE'; sh.single_color = (0.78, 0.76, 0.73); sh.show_cavity = False
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = CW, CH, 100
sc.render.film_transparent = False
world = bpy.data.worlds.new('w'); sc.world = world; world.color = (0.033, 0.038, 0.046)
sc.view_settings.view_transform = 'Standard'
sc.render.image_settings.file_format = 'PNG'

cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
H = (crown - sole) * CH / 350; cam_d.ortho_scale = H * max(CW, CH) / CH  # ortho_scale spans the longer side (height)
cy = (crown + sole) / 2

def shoot(name, a_deg, dist=14):
    a = math.radians(a_deg); d = Vector((math.sin(a), -math.cos(a), 0))  # 0: in front (-Y); 90: her left (+X)
    cam.location = Vector((0, 0, cy)) + d * dist
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)

for set_name, keep in (('body', lambda o: o.name.startswith('body_')), ('dressed', lambda o: True)):
    for o in meshes: o.hide_render = not keep(o)
    for i in range(8): shoot(f'{set_name}_{i * 45:03d}', i * 45)

# posing test: the bones turned in pose mode (right arm raised forward, left elbow bent, right knee lifted, head turned)
for o in meshes: o.hide_render = False
pb = arm.pose.bones
def turn(n, x=0, y=0, z=0):
    if n in pb: b = pb[n]; b.rotation_mode = 'XYZ'; b.rotation_euler = Euler((math.radians(x), math.radians(y), math.radians(z)))
turn('upper_arm.R', 0, 0, 0); turn('upper_arm.R', -70, 0, 0); turn('forearm.L', -60, 0, 0); turn('thigh.R', 60, 0, 0); turn('shin.R', -80, 0, 0); turn('head', 0, 0, 30)
bpy.context.view_layer.update()
for a in (0, 90, 45): shoot(f'pose_{a:03d}', a)
json.dump(info, open(os.path.join(OUT, 'info.json'), 'w'), indent=1)
print('RENDER_VEE_DONE', json.dumps({k: info[k] for k in ('height_m', 'bones')}))
