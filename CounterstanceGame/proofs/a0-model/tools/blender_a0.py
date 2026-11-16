# Blender 5.1, background:
#   blender --background --factory-startup --python tools/blender_a0.py -- build     (the model: mesh, skeleton, weights; .blend and .glb)
#   blender --background --factory-startup --python tools/blender_a0.py -- render    (clay renders on the sheets' own pixel grids)
#   blender --background --factory-startup --python tools/blender_a0.py -- port      (the same renders of proof A1's port, vee.glb)
#   blender --background --factory-startup --python tools/blender_a0.py -- pose      (the posing test)
import bpy, bmesh, os, sys, json, math
from mathutils import Vector, Matrix, Euler
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL = os.path.join(HERE, 'model'); REN = os.path.join(HERE, 'renders'); os.makedirs(REN, exist_ok=True)
INFO = json.load(open(os.path.join(MODEL, 'vee_a0_joints.json')))
MODE = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'build'
S = INFO['metres_per_px']; LM = INFO['landmarks_px']

def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def build():
    clean()
    bpy.ops.wm.ply_import(filepath=os.path.join(MODEL, 'vee_a0_raw.ply'))
    ob = bpy.context.selected_objects[0]; ob.name = 'Vee_A0'; bpy.context.view_layer.objects.active = ob
    # one clean quad surface: voxel remesh at 3.5 mm, then a light smooth that keeps volume
    ob.data.remesh_voxel_size = 0.0035; ob.data.remesh_voxel_adaptivity = 0.0
    bpy.ops.object.voxel_remesh()
    m = ob.modifiers.new('smooth', 'LAPLACIANSMOOTH'); m.iterations = 3; m.lambda_factor = 0.4; m.use_volume_preserve = True
    bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.shade_smooth()
    nv = len(ob.data.vertices); nf = len(ob.data.polygons)
    # the skeleton
    J = INFO['joints']; arm = bpy.data.armatures.new('Vee_A0_rig'); ao = bpy.data.objects.new('Vee_A0_rig', arm); bpy.context.scene.collection.objects.link(ao)
    bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT'); eb = arm.edit_bones
    def bone(name, h, t, parent=None, connect=False, roll=0.0):
        b = eb.new(name); b.head = Vector(h); b.tail = Vector(t); b.roll = roll
        if parent: b.parent = eb[parent]; b.use_connect = connect
        return b
    V = lambda k: Vector(J[k])
    bone('pelvis', V('pelvis'), V('spine_01'))
    bone('spine_01', V('spine_01'), V('spine_02'), 'pelvis', True)
    bone('spine_02', V('spine_02'), V('spine_03'), 'spine_01', True)
    bone('spine_03', V('spine_03'), V('neck_01'), 'spine_02', True)
    bone('neck_01', V('neck_01'), V('neck_02'), 'spine_03', True)
    bone('neck_02', V('neck_02'), V('head'), 'neck_01', True)
    bone('head', V('head'), V('head_end'), 'neck_02', True)
    for sd, k in (('L', 1), ('R', -1)):
        mir = lambda v: Vector((v[0] * k, v[1], v[2]))
        bone(f'clavicle.{sd}', mir(Vector((0.02, J['clavicle'][1], J['clavicle'][2] - 0.005))), mir(V('shoulder')), 'spine_03')
        bone(f'upper_arm.{sd}', mir(V('shoulder')), mir(V('elbow')), f'clavicle.{sd}', True)
        bone(f'forearm.{sd}', mir(V('elbow')), mir(V('wrist')), f'upper_arm.{sd}', True)
        mid_base = Vector(J['fingers']['middle'][0])
        bone(f'hand.{sd}', mir(V('wrist')), mir(mid_base), f'forearm.{sd}', True)
        for fn, pts in J['fingers'].items():
            prev = f'hand.{sd}'
            for i in range(3):
                nm = f'f_{fn}.{i + 1:02d}.{sd}'; bone(nm, mir(Vector(pts[i])), mir(Vector(pts[i + 1])), prev, i > 0); prev = nm
        prev = f'hand.{sd}'
        for i in range(3):
            nm = f'thumb.{i + 1:02d}.{sd}'; bone(nm, mir(Vector(J['thumb'][i])), mir(Vector(J['thumb'][i + 1])), prev, i > 0); prev = nm
        bone(f'thigh.{sd}', mir(V('hip')), mir(V('knee')), 'pelvis')
        bone(f'shin.{sd}', mir(V('knee')), mir(V('ankle')), f'thigh.{sd}', True)
        bone(f'foot.{sd}', mir(V('ankle')), mir(V('ball')), f'shin.{sd}', True)
        bone(f'toe.{sd}', mir(V('ball')), mir(V('toe_end')), f'foot.{sd}', True)
    bpy.ops.armature.select_all(action='SELECT'); bpy.ops.armature.calculate_roll(type='GLOBAL_POS_Z')
    for b in eb:
        if b.name.startswith(('f_', 'thumb', 'hand')): pass
    bpy.ops.object.mode_set(mode='OBJECT')
    # weights: Blender's automatic (bone heat)
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active = ao
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    empty = [g.name for g in ob.vertex_groups if not any(g.index in [x.group for x in v.groups] for v in ob.data.vertices[:0])]
    unweighted = sum(1 for v in ob.data.vertices if not any(x.weight > 0.001 for x in v.groups))
    mat = bpy.data.materials.new('clay'); mat.diffuse_color = (0.78, 0.76, 0.73, 1); ob.data.materials.append(mat)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(MODEL, 'vee_a0.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.join(MODEL, 'vee_a0.glb'), export_format='GLB')
    json.dump({'vertices': nv, 'faces': nf, 'bones': [b.name for b in arm.bones], 'unweighted_vertices': unweighted},
              open(os.path.join(MODEL, 'vee_a0_build.json'), 'w'), indent=1)
    print('BUILD_DONE', nv, nf, len(arm.bones), 'unweighted', unweighted)

def setup_render(w, h):
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading
    sh.light = 'STUDIO'; sh.color_type = 'SINGLE'; sh.single_color = (0.78, 0.76, 0.73); sh.show_cavity = False
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.color = (0.02, 0.022, 0.026); sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'
    cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    return sc, cam

def shoot(sc, cam, name, ang, centre, scale_m_per_px, w, h, dist=8):
    """an orthographic view at angle ang (0 front, 90 her left, 180 back) whose pixel grid is the sheet's: 1 px = scale m,
    the image's middle at the model point `centre` (x, y, z)"""
    a = math.radians(ang); d = Vector((math.sin(a), -math.cos(a), 0))
    cam.data.ortho_scale = max(w, h) * scale_m_per_px
    cam.location = Vector(centre) + d * dist; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(REN, name + '.png'); bpy.ops.render.render(write_still=True)

def body_views(prefix, back_x0=None):
    # the body sheet's three panels, 667 x 1116 each, on its own pixel grid. Front: the image's column c is X = (c - X0) S;
    # side (her left, camera at +X): column c is Y = (c - Y0) S; back: as the front, mirrored, about the back panel's midline.
    W, H = 667, 1116; sc, cam = setup_render(W, H)
    zc = (LM['sole'] - H / 2) * S
    shoot(sc, cam, prefix + '_front', 0, ((W / 2 - LM['midline_x']) * S, 0, zc), S, W, H)
    shoot(sc, cam, prefix + '_side', 90, (0, (667 + W / 2 - LM['side_mid_x']) * S, zc), S, W, H)
    bx0 = back_x0 if back_x0 else 1333 + LM['midline_x']
    shoot(sc, cam, prefix + '_back', 180, (-(1333 + W / 2 - bx0) * S, 0, zc), S, W, H)
    shoot(sc, cam, prefix + '_q45', 45, (0, 0, zc), S, W, H)

def head_views(prefix, crown_z, chin_z, head_y):
    # the face sheet's bottom panels, front and profile (746 x 1000 each): crown at row 1222, chin at 1606 in both;
    # the head's middle placed at the panel's own head middle (front x 376 of 0..746; profile: head middle by eye, x 1153 of 746..1493)
    Hs = (crown_z - chin_z) / (1606 - 1222); W, H = 746, 1000; sc, cam = setup_render(W, H)
    zc = crown_z - (1500 - 1222) * Hs   # the panel's middle row is 1500 (rows 1000..2000)
    shoot(sc, cam, prefix + '_face_front', 0, (-(W / 2 - 376) * Hs, 0, zc), Hs, W, H)
    shoot(sc, cam, prefix + '_face_profile', 90, (0, head_y - (746 + W / 2 - 1153) * Hs * 0 , zc), Hs, W, H)
    shoot(sc, cam, prefix + '_face_q45', 40, (0, head_y, zc), Hs, W, H)

def render():
    clean(); bpy.ops.wm.open_mainfile(filepath=os.path.join(MODEL, 'vee_a0.blend'))
    for o in bpy.context.scene.objects:
        if o.type == 'ARMATURE': o.hide_render = True
    body_views('new')
    J = INFO['joints']; head_views('new', J['head_end'][2], J['head_end'][2] - 2 * INFO['head_units_m'], INFO['head_y'])
    print('RENDER_DONE')

def port():
    clean(); bpy.ops.import_scene.gltf(filepath=os.path.normpath(os.path.join(HERE, '..', 'a1-move', 'vee', 'vee.glb')))
    for o in bpy.context.scene.objects:
        if o.type == 'MESH': o.hide_render = not o.name.startswith('body_')
    body_views('port')
    print('PORT_DONE')

def pose():
    clean(); bpy.ops.wm.open_mainfile(filepath=os.path.join(MODEL, 'vee_a0.blend'))
    ao = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE'); ao.hide_render = True
    pb = ao.pose.bones
    def rot(n, x=0, y=0, z=0):
        b = pb[n]; b.rotation_mode = 'XYZ'; b.rotation_euler = Euler((math.radians(x), math.radians(y), math.radians(z)))
    # a guard-like pose: spine bent and turned, head turned, left arm raised forward with the wrist bent, a fist, right knee up
    rot('spine_01', 8, 0, 6); rot('spine_02', 6, 0, 8); rot('spine_03', 4, 0, 6); rot('neck_02', -6, 0, -14); rot('head', 0, 0, -10)
    rot('upper_arm.L', 0, 0, -50); rot('forearm.L', -70, 0, 0); rot('hand.L', -30, 0, 0)
    for f in ('index', 'middle', 'ring', 'pinky'):
        for i in (1, 2, 3): rot(f'f_{f}.{i:02d}.L', -70, 0, 0)
    rot('thumb.02.L', -40, 0, 0); rot('thumb.03.L', -40, 0, 0)
    rot('upper_arm.R', 30, 0, 20); rot('forearm.R', -40, 0, 0)
    rot('thigh.R', -70, 0, 0); rot('shin.R', 90, 0, 0); rot('foot.R', -20, 0, 0)
    bpy.context.view_layer.update()
    sc, cam = setup_render(520, 860)
    for ang in (0, 45, 90, 315): shoot(sc, cam, f'pose_{ang:03d}', ang, (0, 0, 0.92), 2.1 / 860, 520, 860)
    # the hand close: fist and wrist
    sc.render.resolution_x = sc.render.resolution_y = 500
    wr = ao.matrix_world @ pb['hand.L'].head
    shoot(sc, cam, 'pose_hand', 45, tuple(wr + Vector((0, -0.02, -0.06))), 0.3 / 500, 500, 500)
    print('POSE_DONE')

{'build': build, 'render': render, 'port': port, 'pose': pose}[MODE]()
