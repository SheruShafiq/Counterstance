# Renders of the finished MakeHuman-based Vee (model/vee_mh.blend), Blender 5.1:
#   blender --background --python tools/render_mh.py
# -> renders/mhx_*.png: the head (front, 3/4, profile, back 3/4, high 3/4) and the body (front, 3/4, side, back) twice:
#    clay (soft grey) and rim (near-black with a bright rim, the sheets' and the game's look, where grey clay hides the silhouette);
#    pose test (the game-engine rig: spine, neck, a raised arm with a bent wrist and a fist, a lifted knee).
import bpy, os, math, json
from mathutils import Vector, Matrix, Euler
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REN = os.path.join(HERE, 'renders')
import sys
TAG = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else ''   # '' the body; 'hair' the model with its hair (model/vee_mh_hair.blend)
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, 'model', 'vee_mh_hair.blend' if TAG == 'hair' else 'vee_mh.blend'))
PRE = 'mhh' if TAG == 'hair' else 'mhx'
sc = bpy.context.scene
rig = next(o for o in sc.objects if o.type == 'ARMATURE'); rig.hide_render = True
body = next(o for o in sc.objects if o.type == 'MESH' and o.parent == rig and o.name != 'Vee_hair')
hair = sc.objects.get('Vee_hair')
for o in sc.objects:
    if o.type == 'MESH' and o is not body and o is not hair: o.hide_render = True
FIT = json.load(open(os.path.join(HERE, 'model', 'vee_mh_fit.json'))); HEAD = FIT['head']
sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'
if not sc.world: sc.world = bpy.data.worlds.new('w')
cam = sc.camera
if cam is None:
    cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'
def look(name, ang, centre, span, w, h, elev=0.0, dist=6):
    a = math.radians(ang); e = math.radians(elev); d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    cam.data.ortho_scale = span; cam.location = Vector(centre) + d * dist; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(REN, name + '.png'); bpy.ops.render.render(write_still=True)
def style(kind):
    if kind == 'clay':
        sc.render.engine = 'BLENDER_WORKBENCH'; sh.light = 'STUDIO'; sh.color_type = 'SINGLE'; sh.single_color = (0.78, 0.76, 0.73); sc.world.color = (0.02, 0.022, 0.026)
    else:   # the shade: black, a white rim where the surface turns away (EEVEE, an emission ramped on the facing angle)
        for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
            try: sc.render.engine = eng; break
            except TypeError: pass
        m = bpy.data.materials.get('shade') or bpy.data.materials.new('shade'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.5
        cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = 0.55; cr.color_ramp.elements[0].color = (0.004, 0.004, 0.008, 1)
        cr.color_ramp.elements[1].position = 0.9; cr.color_ramp.elements[1].color = (0.9, 0.92, 1.0, 1)
        em = nt.nodes.new('ShaderNodeEmission'); out = nt.nodes.new('ShaderNodeOutputMaterial')
        nt.links.new(lw.outputs['Facing'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], em.inputs['Color']); nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
        for ob_ in (body, hair):
            if ob_: ob_.data.materials.clear(); ob_.data.materials.append(m)
        sc.world.use_nodes = False; sc.world.color = (0.015, 0.015, 0.02)
hc = Vector((0, HEAD['back_eye_y'] - 0.08, (HEAD['crown'] + HEAD['chin']) / 2 + 0.0))
for kind in ('clay', 'rim'):
    style(kind)
    for nm, ang, el in (('front', 0, 0), ('q34', 35, 0), ('profile', 90, 0), ('back34', 145, 0), ('high34', 35, 18)):
        look(f'{PRE}_{kind}_head_{nm}', ang, hc, 0.62 if TAG == 'hair' else 0.42, 600, 600, el)
    for nm, ang in (('front', 0), ('q34', 35), ('side', 90), ('back', 180)):
        look(f'{PRE}_{kind}_body_{nm}', ang, (0, 0, 0.88), 1.9, 520, 960)
# the posing test
style('clay'); pb = rig.pose.bones
def rot(n, x=0, y=0, z=0):
    if n in pb: b = pb[n]; b.rotation_mode = 'XYZ'; b.rotation_euler = Euler((b.rotation_euler.x + math.radians(x), b.rotation_euler.y + math.radians(y), b.rotation_euler.z + math.radians(z)))
if TAG == 'hair': rot('ponytail_02', 0, 0, 25); rot('ponytail_03', 0, 0, 20)
for n, v in (('spine_01', (8, 0, 6)), ('spine_02', (6, 0, 8)), ('spine_03', (4, 0, 6)), ('neck_01', (-6, 0, -12)), ('head', (0, 0, -12)),
             ('lowerarm_l', (0, 0, 70)), ('hand_l', (0, 0, 35)), ('thigh_r', (0, 0, 0)), ('calf_r', (0, 0, 0))):
    rot(n, *v)
for f in ('index', 'middle', 'ring', 'pinky'):
    for i in (1, 2, 3): rot(f'{f}_0{i}_l', 0, 0, 70)
rot('thumb_02_l', 0, 0, 40); rot('thumb_03_l', 0, 0, 40)
bpy.context.view_layer.update()
for ang in (0, 45, 90): look(f'{PRE}_pose_{ang:03d}', ang, (0, 0, 0.9), 2.0, 520, 960)
hl = rig.matrix_world @ pb['hand_l'].head
look(f'{PRE}_pose_hand', 30, hl + Vector((0, 0, -0.05)), 0.3, 500, 500)
print('RENDER_MH_DONE')
