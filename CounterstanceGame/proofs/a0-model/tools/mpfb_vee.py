# Vee from MakeHuman's base (MPFB 2.0.18, CC0 assets), fitted to the user's body sheet by script (proof A0, route 1).
#   BLENDER_USER_RESOURCES=<proofs/a0-model/blender_profile> blender --background --python tools/mpfb_vee.py
# -> model/vee_mh.blend, model/vee_mh.glb, model/vee_mh_fit.json, renders/mh_*.png
# 1. A female MPFB human (macro settings below). 2. Nine detail sliders fitted so nine ratios measured on her front and side
# silhouettes, rendered on the body sheet's own pixel grid, match the same ratios measured on the sheet (least squares, finite
# differences, 4 rounds). 3. The game-engine rig with MPFB's weights; the arms swung to the sheet's angle. 4. Clay renders.
import bpy, os, sys, json, math, importlib, numpy as np
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INFO = json.load(open(os.path.join(HERE, 'model', 'vee_a0_joints.json'))); LM = INFO['landmarks_px']; S = INFO['metres_per_px']
HEIGHT = 1.755; REN = os.path.join(HERE, 'renders'); TMP = os.path.join(HERE, 'renders', '_fit'); os.makedirs(TMP, exist_ok=True)
pkg = 'bl_ext.user_default.mpfb'
HS = importlib.import_module(pkg + '.services.humanservice').HumanService
TS = importlib.import_module(pkg + '.services.targetservice').TargetService
W_, H_ = 667, 1116

# ---------- measuring a front and a side silhouette (the same function for the sheet and the model) ----------
def runs(row):
    d = np.diff(np.concatenate([[0], row.astype(np.int8), [0]])); return list(zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0] - 1))
def measure(front, side, mid_f, crown=None):
    ys = np.nonzero(front.any(1))[0]; crown = ys.min() if crown is None else crown; sole = ys.max(); H = sole - crown
    def body_run(y):
        c = [r for r in runs(front[y]) if r[0] <= mid_f <= r[1]]; return c[0] if c else None
    crotch = next(y for y in range(int(crown + 0.4 * H), sole) if body_run(y) is None)
    armpit = next(y for y in range(int(crown + 0.17 * H), crotch) if len([r for r in runs(front[y]) if r[1] - r[0] > 3]) >= 3)
    wid = lambda y: (lambda r: (r[1] - r[0] + 1) if r else 0)(body_run(y))
    sh = max(wid(y) for y in range(int(crown + 0.17 * H), armpit + 2))
    waist_y = min(range(armpit + 5, int(armpit + 0.7 * (crotch - armpit))), key=wid); waist = wid(waist_y)
    hip = max(wid(y) for y in range(waist_y, crotch - 1))
    neck = min(wid(y) for y in range(int(crown + 0.15 * H), int(crown + 0.2 * H)))
    head_w = wid(int(crown + 0.069 * H))
    def depth(y):
        r = [q for q in runs(side[y]) if q[1] - q[0] > 5]; return max(q[1] - q[0] + 1 for q in r) if r else 0   # the trunk's own run (a hand hanging apart from it is not depth)
    bust_d = max(depth(y) for y in range(armpit - int(0.03 * H), armpit + int(0.08 * H)))
    hip_d = max(depth(y) for y in range(waist_y, crotch))
    return np.array([sh, waist, hip, sole - crotch, neck, head_w, bust_d, hip_d]) / H, dict(crown=crown, sole=sole, crotch=crotch, armpit=armpit, waist=waist_y)
NAMES = ['shoulder width', 'waist width', 'hip width', 'crotch height', 'neck width', 'head height (crown to chin)', 'bust depth (side)', 'hip depth (side)', 'arm length (shoulder to fingertip)']

def load_mask(path, x0=0, x1=None):
    im = bpy.data.images.load(path); w, h = im.size; px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px)
    a = px.reshape(h, w, 4)[::-1, :, :3]; bpy.data.images.remove(im); return a
sheet_rgb = load_mask(os.path.join(HERE, 'measure', 'body_mask.png'))
sm = sheet_rgb[:, :, 0] > 0.5; sm[:LM['crown'] - 2] = False
target, sheet_lm = measure(sm[:, 0:667], sm[:, 667:1333], LM['midline_x'], crown=LM['crown'])
J = INFO['joints']; arm_sheet = (np.linalg.norm(np.array(J['wrist']) - np.array(J['shoulder'])) + INFO['hand_len_m']) / HEIGHT
target[5] = (LM['chin'] - LM['crown']) / (LM['sole'] - LM['crown'])   # the body sheet's head: 136 of 931 px (6.85 heads)
target = np.append(target, arm_sheet)

# ---------- the human ----------
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
macro = TS.get_default_macro_info_dict(); macro.update(gender=0.0, age=0.5, muscle=0.55, weight=0.42, proportions=1.0, height=0.5, cupsize=0.6, firmness=0.85)
human = HS.create_human(macro_detail_dict=macro)
SLIDERS = [('measure-shoulder-dist', ), ('measure-waist-circ', ), ('measure-hips-circ', ), ('upperlegs-height', 'lowerlegs-height'),
           ('measure-neck-circ', ), ('head-scale-horiz', 'head-scale-vert', 'head-scale-depth'), ('measure-bust-circ', ), ('buttocks-volume', ),
           ('measure-upperarm-length', 'measure-lowerarm-length'), ('torso-vshape', ), ('l-upperarm-shoulder-muscle', 'r-upperarm-shoulder-muscle'), ('neck-scale-horiz', )]
for group in SLIDERS:
    for base in group:
        for d in ('incr', 'decr'):
            nm = f'{base}-{d}'; TS.load_target(human, TS.target_full_path(nm), weight=0.0, name=nm)
rig = HS.add_builtin_rig(human, 'game_engine')
ang_sheet = math.radians(INFO['arm_angle_deg'])
_sh, _wr = INFO['joints']['shoulder'], INFO['joints']['wrist']
side_sheet = math.atan2(_wr[1] - _sh[1], _sh[2] - _wr[2])   # the sheet's arm in the side view (-y is forward)
def side_angle(sd):
    h = rig.matrix_world @ rig.pose.bones[f'upperarm_{sd}'].head; w = rig.matrix_world @ rig.pose.bones[f'hand_{sd}'].head; v = w - h
    return math.atan2(v.y, -v.z)
def arm_angle(sd):
    h = rig.matrix_world @ rig.pose.bones[f'upperarm_{sd}'].head; w = rig.matrix_world @ rig.pose.bones[f'hand_{sd}'].head; v = w - h
    return math.atan2(abs(v.x), -v.z)
def pose_arms():
    # swing each arm in the front plane about its shoulder until it hangs at the sheet's angle (checked, two passes)
    for _ in range(3):
        for sd in ('l', 'r'):
            pb = rig.pose.bones[f'upperarm_{sd}']; head = rig.matrix_world @ pb.head
            cur = arm_angle(sd)
            for sgn in (1, -1):
                M0 = pb.matrix.copy(); rot = Matrix.Rotation(sgn * (cur - ang_sheet), 4, 'Y')
                pb.matrix = rig.matrix_world.inverted() @ Matrix.Translation(head) @ rot @ Matrix.Translation(-head) @ rig.matrix_world @ M0
                bpy.context.view_layer.update()
                if abs(arm_angle(sd) - ang_sheet) < abs(cur - ang_sheet): break
                pb.matrix = M0; bpy.context.view_layer.update()
            cur = side_angle(sd)
            for sgn in (1, -1):
                M0 = pb.matrix.copy(); rot = Matrix.Rotation(sgn * (cur - side_sheet), 4, 'X')
                pb.matrix = rig.matrix_world.inverted() @ Matrix.Translation(head) @ rot @ Matrix.Translation(-head) @ rig.matrix_world @ M0
                bpy.context.view_layer.update()
                if abs(side_angle(sd) - side_sheet) < abs(cur - side_sheet): break
                pb.matrix = M0; bpy.context.view_layer.update()
def swing_to(bone_name, pivot_name, end_name, target_fn, axis, tries=3):
    """turn a pose bone about a world axis through its pivot until target_fn(end point) is smallest"""
    pb = rig.pose.bones[bone_name]
    for _ in range(tries):
        piv = rig.matrix_world @ rig.pose.bones[pivot_name].head; cur = target_fn(rig.matrix_world @ rig.pose.bones[end_name].head)
        best = (abs(cur), None)
        for step in (0.08, 0.02, 0.005):
            for sgn in (1, -1):
                M0 = pb.matrix.copy()
                pb.matrix = rig.matrix_world.inverted() @ Matrix.Translation(piv) @ Matrix.Rotation(sgn * step, 4, axis) @ Matrix.Translation(-piv) @ rig.matrix_world @ M0
                bpy.context.view_layer.update()
                v = abs(target_fn(rig.matrix_world @ rig.pose.bones[end_name].head))
                if v < best[0]: best = (v, None)
                else: pb.matrix = M0; bpy.context.view_layer.update()
def pose_legs_hands():
    ax = abs(INFO['joints']['ankle'][0])                          # the sheet's ankle, off the middle line
    for sd, sgn in (('l', 1), ('r', -1)):
        for _ in range(6): swing_to(f'thigh_{sd}', f'thigh_{sd}', f'foot_{sd}', lambda e: e.x - sgn * ax, 'Y', tries=1)
        # the hand straight on the forearm: the tip of the middle finger on the forearm's line
        def off(e):
            a = rig.matrix_world @ rig.pose.bones[f'lowerarm_{sd}'].head; b = rig.matrix_world @ rig.pose.bones[f'hand_{sd}'].head; d = (b - a).normalized()
            return ((e - b) - d * (e - b).dot(d)).length
        for axis in ('X', 'Y', 'X', 'Y'): swing_to(f'hand_{sd}', f'hand_{sd}', f'middle_03_{sd}', off, axis, tries=2)
def set_params(p):
    kb = human.data.shape_keys.key_blocks
    for v, group in zip(p, SLIDERS):
        for base in group:
            kb[f'{base}-incr'].value = max(v, 0); kb[f'{base}-decr'].value = max(-v, 0)
    rig.scale = (1, 1, 1); rig.location = (0, 0, 0); bpy.context.view_layer.update()
    for pb in rig.pose.bones: pb.matrix_basis = Matrix()
    HS.refit(human); bpy.context.view_layer.update(); pose_arms(); pose_legs_hands()

def joint(name):
    dg = bpy.context.evaluated_depsgraph_get(); e = human.evaluated_get(dg)
    gi = human.vertex_groups[name].index; me = human.data
    # the group's vertices, positions with shape keys (evaluated mesh before the mask: the helper groups live in the original indexing)
    co = np.empty(len(me.vertices) * 3, np.float32); sk = human.data.shape_keys
    pos = np.zeros((len(me.vertices), 3)); base = np.empty(len(me.vertices) * 3, np.float32); sk.key_blocks[0].data.foreach_get('co', base); pos = base.reshape(-1, 3).astype(float)
    for kb in sk.key_blocks[1:]:
        if kb.value == 0: continue
        c = np.empty(len(me.vertices) * 3, np.float32); kb.data.foreach_get('co', c); pos += kb.value * (c.reshape(-1, 3) - base.reshape(-1, 3))
    idx = [v.index for v in me.vertices if any(g.group == gi for g in v.groups)]
    return Vector(pos[idx].mean(0)) * rig.scale[0]

sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sh_ = sc.display.shading; sh_.light = 'STUDIO'; sh_.color_type = 'SINGLE'; sh_.single_color = (0.78, 0.76, 0.73)
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W_, H_, 100
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.color = (0.02, 0.022, 0.026); sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'
cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
def shoot(path, ang, centre, scale, w, h, dist=8):
    a = math.radians(ang); d = Vector((math.sin(a), -math.cos(a), 0)); cd.ortho_scale = max(w, h) * scale
    sc.render.resolution_x, sc.render.resolution_y = w, h
    cam.location = Vector(centre) + d * dist; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = path; bpy.ops.render.render(write_still=True)

def place(_obj):
    obj = rig
    """scale to 1.755 m crown to sole, soles at 0, the middle line at x 0, the side's middle at the hips at y 0"""
    obj.scale = (1, 1, 1); obj.location = (0, 0, 0); bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); e = human.evaluated_get(dg); m = e.to_mesh(); P = np.array([human.matrix_world @ v.co for v in m.vertices]); e.to_mesh_clear()
    k = HEIGHT / (P[:, 2].max() - P[:, 2].min()); P *= k
    zc = INFO['landmarks_px']; zh = (LM['sole'] - LM['crotch']) * S
    band = P[np.abs(P[:, 2] - P[:, 2].min() - zh) < 0.01]
    obj.scale = (k, k, k); obj.location = (0, -(band[:, 1].min() + band[:, 1].max()) / 2, -P[:, 2].min()); bpy.context.view_layer.update()

def evaluate(p, tag='fit'):
    set_params(p); place(human)
    zc = (LM['sole'] - H_ / 2) * S
    shoot(os.path.join(TMP, f'{tag}_front.png'), 0, ((W_ / 2 - LM['midline_x']) * S, 0, zc), S, W_, H_)
    shoot(os.path.join(TMP, f'{tag}_side.png'), 90, (0, (667 + W_ / 2 - LM['side_mid_x']) * S, zc), S, W_, H_)
    f = load_mask(os.path.join(TMP, f'{tag}_front.png')); s = load_mask(os.path.join(TMP, f'{tag}_side.png'))
    bg = f[3, 3]; fm = np.abs(f - bg).sum(2) > 0.12; sm_ = np.abs(s - bg).sum(2) > 0.12
    vals, lm = measure(fm, sm_, LM['midline_x'])
    # the head's height, crown to chin, off the posed mesh (the user, 2026-11-11: "I like the body sheet": 6.85 heads, its own 136 of 931 px);
    # it replaces the head's width: the final head's width is the approved envelope's, set by this height
    dg = bpy.context.evaluated_depsgraph_get(); e = human.evaluated_get(dg); mm = e.to_mesh(); Pm = np.array([human.matrix_world @ v.co for v in mm.vertices]); e.to_mesh_clear()
    cr = Pm[:, 2].max(); hb = Pm[Pm[:, 2] > cr - 0.32]; yf = hb[:, 1].min()
    ch = hb[(np.abs(hb[:, 0]) < 0.012) & (hb[:, 1] < yf + 0.045) & (hb[:, 2] < cr - 0.12)][:, 2].min()
    vals[5] = (cr - ch) / (cr - Pm[:, 2].min())
    arm = ((joint('joint-l-shoulder') - joint('joint-l-hand')).length + (joint('joint-l-hand') - joint('joint-l-finger-3-4')).length)
    return np.append(vals, arm / HEIGHT), lm

p = np.zeros(len(SLIDERS)); log = []
if 'probe' in sys.argv:
    v0, _ = evaluate(p); print('PROBE base', np.round(v0 - target, 4).tolist())
    for j, g in enumerate(SLIDERS):
        for h in (1, -1):
            q = p.copy(); q[j] = h; v1, _ = evaluate(q); print('PROBE', g[0], h, np.round(v1 - v0, 4).tolist())
    raise SystemExit
LO = np.array([-1.6 if g[0] in ('measure-shoulder-dist', 'measure-neck-circ', 'neck-scale-horiz', 'torso-vshape', 'head-scale-horiz') else -1 for g in SLIDERS]); HI = -LO
best = (1e9, p.copy())
WT = np.array([1, 1, 1, 3, 1, 3, 1, 1, 2.0])   # proportion first: legs, head height and arms weigh most   # proportion first: the legs' and arms' lengths weigh most
for it in range(6):
    v0, _ = evaluate(p); err = v0 - target
    e_w = np.sqrt(((err * WT) ** 2).mean())
    if e_w < best[0]: best = (e_w, p.copy())
    log.append({'round': it, 'params': p.tolist(), 'values': v0.tolist(), 'error': err.tolist()})
    print('FIT round', it, 'rms error %.4f' % np.sqrt((err ** 2).mean()), np.round(err, 4).tolist())
    Jm = np.zeros((len(target), len(p)))
    for j in range(len(p)):
        q = p.copy(); h = 0.25 if q[j] < 0.75 else -0.25; q[j] += h; v1, _ = evaluate(q); Jm[:, j] = (v1 - v0) / h
    w = WT                                                     # absolute errors, weighted
    dp, *_ = np.linalg.lstsq(Jm * w[:, None], -err * w, rcond=None)
    p = np.clip(p + 0.6 * dp, LO, HI)                         # damped: full steps oscillated
p = best[1]
vF, lmF = evaluate(p, 'final'); errF = vF - target
print('FIT final rms %.4f' % np.sqrt((errF ** 2).mean()), np.round(errF, 4).tolist())
log.append({'round': 'final', 'params': p.tolist(), 'values': vF.tolist(), 'error': errF.tolist()})

# ---------- the rig, its weights, the arms to the sheet's angle ----------
k = rig.scale[0]
print('FIT arm angles (deg)', math.degrees(arm_angle('l')), math.degrees(arm_angle('r')), 'sheet', INFO['arm_angle_deg'], 'side', math.degrees(side_angle('l')), 'sheet', math.degrees(side_sheet))
# ---------- Vee: a bodysuit's surface, and the approved head ----------
for nm in ('nipple-point-decr', 'nipple-size-decr'): TS.load_target(human, TS.target_full_path(nm), weight=1.0, name=nm)
TS.bake_targets(human); bpy.context.view_layer.update()
saved = {pb.name: pb.matrix_basis.copy() for pb in rig.pose.bones}
for pb in rig.pose.bones: pb.matrix_basis = Matrix()
bpy.context.view_layer.update()
me = human.data
# MakeHuman's hidden helper geometry (joint cubes, eye and teeth helpers: everything outside the 'body' group) goes: the shape is
# final, the game never needs it, and its faces held the mouth's and eyes' openings open (no true boundary for the fill to close)
import bmesh
bm = bmesh.new(); bm.from_mesh(me); dl0 = bm.verts.layers.deform.active; bgi0 = human.vertex_groups['body'].index
bmesh.ops.delete(bm, geom=[v for v in bm.verts if dl0 is None or bgi0 not in v[dl0]], context='VERTS')
bm.to_mesh(me); bm.free(); me.update()
for md in list(human.modifiers):
    if md.type == 'MASK': human.modifiers.remove(md)
Pw = np.array([human.matrix_world @ v.co for v in me.vertices])          # rest pose, world
bgi = human.vertex_groups['body'].index
body_idx = np.array([v.index for v in me.vertices if any(g.group == bgi for g in v.groups)])
B = Pw[body_idx]
crown = B[:, 2].max()
# the chin: the lowest point of the face's front near the middle (the face front: within 4.5 cm of the head's frontmost point)
head_b = B[B[:, 2] > crown - 0.30]; yfront = head_b[:, 1].min()
chin = head_b[(np.abs(head_b[:, 0]) < 0.012) & (head_b[:, 1] < yfront + 0.045) & (head_b[:, 2] < crown - 0.12)][:, 2].min()
eye_z = chin + 0.53 * (crown - chin)
back_eye = head_b[(np.abs(head_b[:, 2] - eye_z) < 0.006) & (np.abs(head_b[:, 0]) < 0.02)][:, 1].max()
bpy.ops.wm.ply_import(filepath=os.path.join(HERE, 'model', 'head_env.ply')); env = bpy.context.selected_objects[0]; env.name = 'approved_head'
E = np.array([v.co for v in env.data.vertices]); s_env = (crown - chin) / 2
env_back = E[(np.abs(E[:, 2] - (0.53 * 2 - 1)) < 0.01) & (np.abs(E[:, 0]) < 0.03)][:, 1].max()
env.scale = (s_env, s_env, s_env); env.location = (0, back_eye - env_back * s_env, (crown + chin) / 2); bpy.context.view_layer.update()
# the wrap's weight: the whole head above the chin, fading in over the jaw's last 5 cm (the neck below stays MakeHuman's)
vg = human.vertex_groups.new(name='vee_head')
for i, P_ in enumerate(Pw):
    t = min(max((P_[2] - (chin - 0.105)) / 0.07, 0), 1); w = t * t * (3 - 2 * t)   # the head and the sheet's neck: full from 3.5 cm under the chin, fading out by 10.5 cm
    if w > 0: vg.add([int(i)], float(w), 'REPLACE')
for o in bpy.context.selected_objects: o.select_set(False)
bpy.context.view_layer.objects.active = human; human.select_set(True)
import bmesh
inv_env = env.matrix_world.inverted(); far = inv_env @ Vector((0, -3, (crown + chin) / 2))
ok, cp, nrm, _ = env.closest_point_on_mesh(far); out_sign = 1 if (far - cp).dot(nrm) > 0 else -1     # the PLY's normals: outward or inward
vh = human.vertex_groups['vee_head'].index
inside = set()
for v in me.vertices:
    if not any(g.group == vh and g.weight > 0.6 for g in v.groups): continue
    q = inv_env @ (human.matrix_world @ v.co); ok, cp, nrm, _ = env.closest_point_on_mesh(q)
    if ok and out_sign * (q - cp).dot(nrm) * s_env < -0.008: inside.add(v.index)
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
bmesh.ops.dissolve_verts(bm, verts=[bm.verts[i] for i in inside])          # the faces round them merge across the openings
headv = set(v for v in bm.verts if (human.matrix_world @ v.co).z > chin - 0.01)
edges = [e for e in bm.edges if e.is_boundary and all(v in headv for v in e.verts)]
filled = bmesh.ops.holes_fill(bm, edges=edges, sides=0) if edges else {'faces': []}
ng = [f for f in bm.faces if len(f.verts) > 4]; bmesh.ops.triangulate(bm, faces=ng)
k_w = human.matrix_world.to_scale()[0]
for _ in range(6):
    longe = [e for e in bm.edges if all(v in headv or (human.matrix_world @ v.co).z > chin - 0.01 for v in e.verts) and e.calc_length() * k_w > 0.004 and any(len(f.verts) == 3 and f.calc_area() * k_w * k_w > 2.0e-5 for f in e.link_faces)]
    if not longe: break
    bmesh.ops.subdivide_edges(bm, edges=longe, cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    headv = set(v for v in bm.verts if (human.matrix_world @ v.co).z > chin - 0.01)
bm.to_mesh(me); bm.free(); me.update()
print('FIT head: open edges left in the head', len(edges))
print('FIT head: dissolved', len(inside), 'inner vertices; filled', len(filled['faces']), 'holes')
Pw = np.array([human.matrix_world @ v.co for v in me.vertices])
def wrap_and_smooth(rounds):
    for r in range(rounds):
        m = human.modifiers.new('wrap', 'SHRINKWRAP'); m.target = env; m.wrap_method = 'NEAREST_SURFACEPOINT'; m.vertex_group = 'vee_head'
        bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0); bpy.ops.object.modifier_apply(modifier=m.name)
        if r < rounds - 1:
            m = human.modifiers.new('relax', 'SMOOTH'); m.factor = 0.6; m.iterations = 8; m.vertex_group = 'vee_head'
            bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0); bpy.ops.object.modifier_apply(modifier=m.name)
wrap_and_smooth(6)
# the face's front once more: a stronger relax there alone, then the wrap (specks were folded slivers where the mouth's and eyes'
# corners met), and no stale normals from the original face
vf = human.vertex_groups.new(name='vee_face_front')
Pn = np.array([human.matrix_world @ v.co for v in me.vertices])
for i, P_ in enumerate(Pn):
    if P_[2] > chin - 0.01 and P_[1] < yfront + 0.06:
        w = float(np.clip((yfront + 0.06 - P_[1]) / 0.03, 0, 1)); vf.add([int(i)], w, 'REPLACE')
for r in range(3):
    m = human.modifiers.new('relax2', 'SMOOTH'); m.factor = 0.8; m.iterations = 15; m.vertex_group = 'vee_face_front'
    bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0); bpy.ops.object.modifier_apply(modifier=m.name)
    m = human.modifiers.new('wrap2', 'SHRINKWRAP'); m.target = env; m.wrap_method = 'NEAREST_SURFACEPOINT'; m.vertex_group = 'vee_head'
    bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0); bpy.ops.object.modifier_apply(modifier=m.name)
if me.has_custom_normals:
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.customdata_custom_splitnormals_clear(); bpy.ops.object.mode_set(mode='OBJECT')
# the seam at the old lip line (seen in the shade look as a bright line across the face: slivers and faces turned inside out where
# the mouth was closed): near-duplicate vertices on the face merged, slivers dissolved, every face turned outward, one more wrap
bm = bmesh.new(); bm.from_mesh(me)
dl = bm.verts.layers.deform.active; bgi2 = human.vertex_groups['body'].index
in_body = lambda v: dl is not None and bgi2 in v[dl]          # only the visible skin: MakeHuman's hidden helpers (joint cubes, eye helpers) stay apart
face_v = [v for v in bm.verts if in_body(v) and (human.matrix_world @ v.co).z > chin - 0.02 and (human.matrix_world @ v.co).y < yfront + 0.07]
bmesh.ops.remove_doubles(bm, verts=face_v, dist=0.0006 / human.matrix_world.to_scale()[0])
body_e = [e for e in bm.edges if all(in_body(v) for v in e.verts)]
bmesh.ops.dissolve_degenerate(bm, edges=body_e, dist=0.0002 / human.matrix_world.to_scale()[0])
# the slivers along the old lip line (specks seen up close): the face's edges shorter than 1 mm collapsed, its triangles re-flowed
sk_ = human.matrix_world.to_scale()[0]
fv = set(v for v in bm.verts if in_body(v) and (human.matrix_world @ v.co).z > chin - 0.02 and (human.matrix_world @ v.co).y < yfront + 0.07)
short = [e for e in bm.edges if e.verts[0] in fv and e.verts[1] in fv and e.calc_length() * sk_ < 0.001]
if short: bmesh.ops.collapse(bm, edges=short)
ff = [f for f in bm.faces if all(v in fv for v in f.verts if v.is_valid)]
bmesh.ops.triangulate(bm, faces=[f for f in ff if len(f.verts) > 3])
ff = [f for f in bm.faces if f.is_valid and all(v in fv for v in f.verts)]
bmesh.ops.beautify_fill(bm, faces=ff, edges=list({e for f in ff for e in f.edges}))
bmesh.ops.recalc_face_normals(bm, faces=[f for f in bm.faces if all(in_body(v) for v in f.verts)])
bm.to_mesh(me); bm.free(); me.update()
m = human.modifiers.new('wrap3', 'SHRINKWRAP'); m.target = env; m.wrap_method = 'NEAREST_SURFACEPOINT'; m.vertex_group = 'vee_head'
bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0); bpy.ops.object.modifier_apply(modifier=m.name)
# a second layer lying on the first (the inner lips, wrapped onto the same surface as the face: specks where the two fight): in the
# fully wrapped head, the faces that face away from the head's own surface are that inner layer; they go, the holes are filled, one wrap
def drop_inner_layer():
    bm = bmesh.new(); bm.from_mesh(me); dlh = bm.verts.layers.deform.active; vh2 = human.vertex_groups['vee_head'].index
    Mw = human.matrix_world; inv_e = env.matrix_world.inverted(); bad = []
    for f in bm.faces:
        if not all(dlh and v[dlh].get(vh2, 0) > 0.95 for v in f.verts): continue
        c = Mw @ f.calc_center_median(); n = (Mw.to_3x3() @ f.normal).normalized()
        ok, cp, nrm, _ = env.closest_point_on_mesh(inv_e @ c)
        if not ok: continue
        ne = (env.matrix_world.to_3x3() @ nrm).normalized() * out_sign
        if n.dot(ne) < 0.2: bad.append(f)
    bmesh.ops.delete(bm, geom=bad, context='FACES_ONLY')
    loose = [v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm, geom=loose, context='VERTS')
    edges = [e for e in bm.edges if e.is_boundary]
    if edges: bmesh.ops.holes_fill(bm, edges=edges, sides=0)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me); bm.free(); me.update(); return len(bad)
nb1 = drop_inner_layer()
m = human.modifiers.new('wrap4', 'SHRINKWRAP'); m.target = env; m.wrap_method = 'NEAREST_SURFACEPOINT'; m.vertex_group = 'vee_head'
bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0); bpy.ops.object.modifier_apply(modifier=m.name)
print('FIT head: inner-layer faces removed', nb1)
for poly in me.polygons: poly.use_smooth = True
# the crotch smooth, as a bodysuit (a soft weight round its front)
zc_ = (LM['sole'] - LM['crotch']) * S; vg2 = human.vertex_groups.new(name='vee_suit_smooth')
for i, P_ in enumerate(Pw):
    d2 = (P_[0] / 0.05) ** 2 + ((P_[2] - zc_ - 0.015) / 0.05) ** 2
    if d2 < 4 and P_[1] < 0.02: vg2.add([int(i)], float(np.exp(-d2)), 'REPLACE')
m = human.modifiers.new('suit', 'SMOOTH'); m.factor = 1.0; m.iterations = 25; m.vertex_group = 'vee_suit_smooth'
bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0); bpy.ops.object.modifier_apply(modifier=m.name)
bpy.data.objects.remove(env)
for pb in rig.pose.bones: pb.matrix_basis = saved[pb.name]
bpy.context.view_layer.update()
HEAD = {'crown': float(crown), 'chin': float(chin), 'back_eye_y': float(back_eye)}
mat = bpy.data.materials.new('clay'); mat.diffuse_color = (0.78, 0.76, 0.73, 1); human.data.materials.clear(); human.data.materials.append(mat)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'model', 'vee_mh.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, 'model', 'vee_mh.glb'), export_format='GLB')
rig.hide_render = True
zc = (LM['sole'] - H_ / 2) * S
shoot(os.path.join(REN, 'mh_front.png'), 0, ((W_ / 2 - LM['midline_x']) * S, 0, zc), S, W_, H_)
shoot(os.path.join(REN, 'mh_side.png'), 90, (0, (667 + W_ / 2 - LM['side_mid_x']) * S, zc), S, W_, H_)
shoot(os.path.join(REN, 'mh_back.png'), 180, (-(1333 + W_ / 2 - (1333 + LM['midline_x'])) * S, 0, zc), S, W_, H_)
shoot(os.path.join(REN, 'mh_q45.png'), 45, (0, 0, zc), S, W_, H_)
Hs = (HEAD['crown'] - HEAD['chin']) / (1606 - 1222); zc_h = HEAD['crown'] - (1500 - 1222) * Hs
shoot(os.path.join(REN, 'mh_face_front.png'), 0, (-(746 / 2 - 376) * Hs, 0, zc_h), Hs, 746, 1000)
# profile: the back of the skull at the eye row placed on the face sheet's (x 1320 of 746..1493, row 1414)
shoot(os.path.join(REN, 'mh_face_profile.png'), 90, (0, HEAD['back_eye_y'] - (1320 - 746 - 746 / 2) * Hs, zc_h), Hs, 746, 1000)
shoot(os.path.join(REN, 'mh_face_q45.png'), 40, (0, HEAD['back_eye_y'] - 0.1, zc_h), Hs, 746, 1000)
shoot(os.path.join(REN, 'mh_face_close34.png'), 35, (0, HEAD['back_eye_y'] - 0.1, (HEAD['crown'] + HEAD['chin']) / 2 - 0.02), 0.45 / 746, 746, 1000)

json.dump({'sliders': [list(g) for g in SLIDERS], 'measures': NAMES, 'sheet': target.tolist(), 'final': vF.tolist(), 'params': p.tolist(), 'rounds': log,
           'macro': {k_: v for k_, v in macro.items() if k_ != 'race'}, 'scale': k, 'vertices': len(human.data.vertices), 'bones': len(rig.data.bones), 'head': HEAD},
          open(os.path.join(HERE, 'model', 'vee_mh_fit.json'), 'w'), indent=1)
print('MH_DONE')
