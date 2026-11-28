# Dev-only (2026-11-28, the Club Fight slice, wave 4): the Taken, a Pluto colonist whose implant has overdriven them, built clean in
# Blender and rigged to the heroes' own skeleton (js/rigwear.js RigWear / RigClipPlayer wear and play it, as models/vee_b and clyde_b).
# Not a generated model cut down: every piece is made here from plain measurements, so each is a clean piece of its own with its own colour
# cell and its own weights (dev/targets/club_fight_close.jpg, the Taken clashing with Vee; club_fight_wide.jpg, the crowd Clyde blasts):
#   the body     a stylized dark-matte pressure suit (one surface: torso, neck, smooth featureless head, arms, legs; voxel-joined and
#                reduced), its tapered tactical trousers the same surface in charcoal, knee pads, wraps at the wrists, heavy boots
#   the coat     a slate working coat draped open over it: the shell over the chest and back (sleeveless, the arms bare in the suit), a
#                layered mantle and the lowered hood bunched round the neck and shoulders, a belt with a buckle and a utility pouch, and
#                skirt panels hung from the belt to the knee, open at the front, ragged at the hem, on a ring of chains (they swing)
#   the head     smooth, faceless; swept spiky dark hair; two narrowed slit eyes and the implant's ring behind the right ear (glow)
#   the overload branching, jagged veins along both forearms, upper arms and over the shoulders (glow; js/modelskin.js tints the glow
#                electric blue for a Taken, js/rigwear.js makes it crackle)
#   the weapon   a ripped club stanchion: a steel pipe with a taped grip, torn off its floor flange at the top (models/w_pipe)
# Writes <out>.rig (CSR2: the mesh, its skin, how much each vertex may glow), <out>.rig.json (the skeleton, the joints at rest, the build,
# the skirt's chains), <out>.jpg (a palette: each piece's flat colour cell, the coat's a worn gradient), and <weapon>.rig/.rig.json/.jpg.
#   blender -b --python dev/tools/blender/taken-model.py -- [out=models/taken_b] [weapon=models/w_pipe] [tris=4200] [test=<prefix>]
# Blender's space here: metres, z up, -y the figure's front, +x its left, the soles at z = 0 (written out as the game's: x, z, -y).
import bpy, bmesh, sys, json, struct, math, random, re, os
import numpy as np
from mathutils import Vector, Matrix
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree

A = dict(a.split('=', 1) for a in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []))
OUT = A.get('out', 'models/taken_b'); WOUT = A.get('weapon', 'models/w_pipe')
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(int(A.get('seed', 17)))
sm = lambda u: (lambda c: c * c * (3 - 2 * c))(max(0.0, min(1.0, u)))
lerp = lambda a, b, u: a + (b - a) * u

# ── the palette: a column a material, 32 texels wide; v down a column a shade (the coat's: lighter at the shoulders, worn, darker to the hem) ──
TS = 256; COLS = ['suit', 'pants', 'coat', 'lining', 'leather', 'boots', 'head', 'glow']
CI = {n: i for i, n in enumerate(COLS)}
def palette():
    P = np.zeros((TS, TS, 3), np.float32); rng = np.random.default_rng(5)  # (row 0 the top: the game reads the picture flipY = false)
    v = np.linspace(0, 1, TS)[:, None]
    def col(i, c, grad=0.0, grit=0.0, streak=0.0):
        x0 = i * 32; c = np.array(c, np.float32); blk = np.ones((TS, 32, 1), np.float32) * c
        if grad: blk = blk * (1 - grad * v[:, :, None])
        if grit: blk = blk * (1 - grit * 0.5 + grit * rng.random((TS, 32, 1)).astype(np.float32))
        if streak: blk = blk * (1 - streak * (np.sin(np.arange(32)[None, :, None] * 1.7 + rng.random((1, 32, 1)) * 6) * 0.5 + 0.5) * (rng.random((TS, 1, 1)) > 0.6))
        P[:, x0:x0 + 32] = blk
    col(CI['suit'], (0.05, 0.052, 0.06), grit=0.15)
    col(CI['pants'], (0.12, 0.125, 0.138), grad=0.25, grit=0.2)
    col(CI['coat'], (0.32, 0.333, 0.362), grad=0.42, grit=0.22, streak=0.2)
    col(CI['lining'], (0.25, 0.258, 0.28), grad=0.3, grit=0.25)
    col(CI['leather'], (0.17, 0.15, 0.13), grit=0.3)
    col(CI['boots'], (0.075, 0.077, 0.084), grad=-0.4, grit=0.2)
    col(CI['head'], (0.035, 0.037, 0.043))
    P[:TS // 2, 7 * 32:] = (0.1, 0.36, 1.0)  # (the glow: a deep electric blue under it; the shader's tint and the mask drive the light)
    P[TS // 2:, 7 * 32:] = (0.34, 0.35, 0.37)  # (worn metal: the buckle, the pouch's clasp)
    return P
def uvc(name, shade=0.5, metal=False):  # (a cell's UV: the column's middle, shade down it; the glow cell's top half, metal its bottom)
    i = CI[name]; u = (i * 32 + 16) / TS
    if name == 'glow': return (u, 0.75 if metal else 0.2)
    return (u, 0.02 + 0.96 * max(0.0, min(1.0, shade)))

# ── the measurements (a 1.80 m colonist; the heroes' proportions, a working body) ──
H_ANK = 0.095; H_KNEE = 0.50; H_HIPJ = 0.93; SH_Z = 1.46; NECK_Z = 1.53; HEAD_C = Vector((0, -0.006, 1.665))
def L_(sd):
    return dict(ankle=Vector((0.10 * sd, 0.0, H_ANK)), knee=Vector((0.10 * sd, -0.012, H_KNEE)), hip=Vector((0.095 * sd, 0.0, H_HIPJ)),
                sh=Vector((0.195 * sd, 0.012, SH_Z)), el=Vector((0.47 * sd, 0.02, SH_Z)), wr=Vector((0.73 * sd, 0.01, SH_Z)),
                toe=Vector((0.105 * sd, -0.125, 0.035)))

# ── building blocks ──
def ring_pt(c, a, W, Df, Db, p=0.85):  # (a torso-like section: a = 0 the front (-y), + toward the figure's left (+x); a superellipse)
    s, co = math.sin(a), math.cos(a); D = Df if co > 0 else Db
    sx = math.copysign(abs(s) ** p, s); cy = math.copysign(abs(co) ** p, co)
    return Vector((c.x + W * sx, c.y - D * cy, c.z))
def loft(bm, rings, cap=(True, True)):  # rings: lists of Vectors, the same count each; quads between, fans at the ends
    V = [[bm.verts.new(p) for p in r] for r in rings]; n = len(rings[0]); F = []
    for a, b in zip(V, V[1:]):
        for i in range(n): F.append(bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])))
    for k, (on, r) in enumerate(zip(cap, (V[0], V[-1]))):
        if not on: continue
        c = bm.verts.new(sum((v.co for v in r), Vector()) / n)
        for i in range(n): F.append(bm.faces.new((r[i], r[(i + 1) % n], c) if k else (r[(i + 1) % n], r[i], c)))
    return F
def tube_rings(pts, rads, n=16, up=Vector((0, 0, 1))):  # (rings round a polyline: each a circle (or ellipse: (r1, r2)) square to it)
    out = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); u = (up - t * up.dot(t)); u = u.normalized() if u.length > 1e-6 else t.orthogonal().normalized(); w = t.cross(u)
        r = rads[i]; r1, r2 = (r, r) if not isinstance(r, tuple) else r
        out.append([p + u * (r1 * math.cos(2 * math.pi * j / n)) + w * (r2 * math.sin(2 * math.pi * j / n)) for j in range(n)])
    return out
def profile(prof, t):  # (a profile of [t, value...] rows, eased between)
    for a, b in zip(prof, prof[1:]):
        if a[0] <= t <= b[0]:
            u = sm((t - a[0]) / max(1e-9, b[0] - a[0])); return [lerp(x, y, u) for x, y in zip(a[1:], b[1:])]
    return list(prof[-1][1:]) if t > prof[-1][0] else list(prof[0][1:])
def new_obj(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def apply_mods(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

# ── 1. the body: one surface (voxel union of the torso, neck, head, deltoids, arms and legs), smoothed, reduced ──
bm = bmesh.new()
TOR = [  # z, half-width, depth to the front, depth to the back, y offset
    (0.84, 0.085, 0.06, 0.07, 0.005), (0.90, 0.15, 0.09, 0.11, 0.005), (0.97, 0.168, 0.095, 0.122, 0.006), (1.04, 0.158, 0.09, 0.105, 0.004),
    (1.10, 0.146, 0.086, 0.092, 0.0), (1.17, 0.152, 0.094, 0.094, 0.0), (1.25, 0.172, 0.108, 0.1, 0.0), (1.32, 0.188, 0.118, 0.104, 0.002),
    (1.39, 0.198, 0.112, 0.104, 0.006), (1.445, 0.19, 0.088, 0.092, 0.01), (1.49, 0.12, 0.066, 0.075, 0.014), (1.525, 0.058, 0.05, 0.055, 0.016)]
NR = 28
loft(bm, [[ring_pt(Vector((0, yo, z)), 2 * math.pi * j / NR, W, Df, Db) for j in range(NR)] for z, W, Df, Db, yo in TOR])
# the neck, up into the head
loft(bm, tube_rings([Vector((0, 0.016, 1.5)), Vector((0, 0.012, 1.56)), Vector((0, 0.004, 1.62))], [0.05, 0.046, 0.046], 16))
# the head: smooth, faceless, the jaw drawn in toward a narrow chin (a shade's head, the heroes' language)
HEAD = [(1.565, 0.03, 0.035, 0.025, -0.025), (1.585, 0.056, 0.072, 0.06, -0.018), (1.61, 0.07, 0.09, 0.085, -0.01), (1.64, 0.079, 0.098, 0.096, -0.006),
        (1.67, 0.083, 0.1, 0.1, -0.006), (1.70, 0.082, 0.097, 0.101, -0.004), (1.73, 0.075, 0.086, 0.094, 0.0), (1.755, 0.06, 0.066, 0.078, 0.002),
        (1.773, 0.038, 0.04, 0.05, 0.004), (1.783, 0.012, 0.012, 0.016, 0.004)]
loft(bm, [[ring_pt(Vector((0, yo, z)), 2 * math.pi * j / 24, W, Df, Db, 0.95) for j in range(24)] for z, W, Df, Db, yo in HEAD])
for sd in (1, -1):
    G = L_(sd)
    # the deltoid: a round cap over the shoulder joint
    d = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=1.0)['verts']
    for v in d: v.co = Vector((v.co.x * 0.062 + 0.2 * sd, v.co.y * 0.058 + 0.008, v.co.z * 0.06 + 1.452))
    # the arm, shoulder to wrist (a biceps, the elbow, the forearm's swell, a narrow wrist)
    ARM = [(0.0, 0.056, 0.058), (0.08, 0.05, 0.053), (0.14, 0.047, 0.051), (0.24, 0.039, 0.041), (0.29, 0.04, 0.042), (0.34, 0.043, 0.046), (0.46, 0.035, 0.037), (0.555, 0.026, 0.03)]
    a0 = Vector((0.165 * sd, 0.012, SH_Z)); L_arm = 0.735 - 0.165
    pts = [a0 + Vector((sd * L_arm * i / 14, 0.002 * (i / 14), 0)) for i in range(15)]
    rads = [tuple(profile(ARM, (p.x * sd - 0.165))) for p in pts]
    loft(bm, tube_rings(pts, [(r[1], r[0]) for r in rads], 14))
    # the leg, hip to ankle (the thigh, the knee, the calf behind)
    LEG = [(0.0, 0.09, 0.0), (0.12, 0.09, 0.0), (0.3, 0.078, 0.0), (0.44, 0.06, 0.0), (0.5, 0.061, 0.004), (0.6, 0.062, 0.01), (0.76, 0.052, 0.006), (0.9, 0.046, 0.0), (1.0, 0.042, 0.0)]
    p0 = G['hip'] + Vector((0, 0, 0.02)); p1 = G['knee']; p2 = G['ankle']; pts = []; rr = []
    for i in range(19):
        t = i / 18; p = (p0.lerp(p1, t / 0.45) if t < 0.45 else p1.lerp(p2, (t - 0.45) / 0.55)); r, yb = profile(LEG, t); pts.append(p + Vector((0, yb, 0))); rr.append(r)
    loft(bm, tube_rings(pts, rr, 16, Vector((0, -1, 0))))
body = new_obj('body', bm)
for m_, kw in (('REMESH', dict(mode='VOXEL', voxel_size=float(A.get('voxel', 0.0065)))), ('SMOOTH', dict(factor=0.6, iterations=6))):
    mo = body.modifiers.new(m_, m_)
    for k_, v_ in kw.items(): setattr(mo, k_, v_)
apply_mods(body)
n0 = len(body.data.polygons); mo = body.modifiers.new('dec', 'DECIMATE'); mo.ratio = min(1.0, int(A.get('tris', 2800)) / max(1, n0 * 2)); mo.use_collapse_triangulate = True
apply_mods(body)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
for p in body.data.polygons: p.use_smooth = True
print('body', n0, '->', len(body.data.polygons), 'triangles')

# ── 2. the skeleton: the heroes' own (dev/tools/blender/rig-model.py: the same bones, names, parents and rolls), from these measurements ──
GL, GR = L_(1), L_(-1)
HIP = Vector((0, 0.0, H_HIPJ + 0.04)); NECK = Vector((0, 0.016, NECK_Z)); HEADP = HEAD_C.copy()
arm = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', arm); bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); E = arm.edit_bones; B = {}
def bone(name, h, t, parent=None, conn=False, roll_up=None):
    b = E.new(name); b.head = h; b.tail = t
    if roll_up is not None: b.align_roll(roll_up)
    if parent: b.parent = B[parent]; b.use_connect = conn
    B[name] = b; return b
UP = Vector((0, 0, 1)); FWD = Vector((0, -1, 0))
s1 = HIP.lerp(NECK, 0.3); s2 = HIP.lerp(NECK, 0.58); s3 = HIP.lerp(NECK, 0.82)
bone('Hips', HIP, HIP + Vector((0, 0, 0.08)), roll_up=FWD)
bone('Spine', HIP, s1, 'Hips', roll_up=FWD)
bone('Spine1', s1, s2, 'Spine', True, FWD); bone('Spine2', s2, s3, 'Spine1', True, FWD); bone('Chest', s3, NECK, 'Spine2', True, FWD)
bone('Neck', NECK, NECK.lerp(HEADP, 0.55), 'Chest', True, FWD); bone('Head', NECK.lerp(HEADP, 0.55), HEADP + (HEADP - NECK).normalized() * 0.12, 'Neck', True, FWD)
FING = {}
for sd, S in ((1, 'L'), (-1, 'R')):
    G = L_(sd); S0, E0, W0 = G['sh'], G['el'], G['wr']; cl0 = Vector((sd * 0.035, NECK.y + 0.01, S0.z + 0.01))
    bone('Clavicle' + S, cl0, S0, 'Chest', False, UP)
    bone('UpperArm' + S, S0, S0.lerp(E0, 0.5), 'Clavicle' + S, True, UP); bone('UpperArmTwist' + S, S0.lerp(E0, 0.5), E0, 'UpperArm' + S, True, UP)
    bone('ForeArm' + S, E0, E0.lerp(W0, 0.5), 'UpperArmTwist' + S, True, UP); bone('ForeArmTwist' + S, E0.lerp(W0, 0.5), W0, 'ForeArm' + S, True, UP)
    # the hand palm down, the fingers side by side along y (the index at the front), the thumb forward from beside the wrist
    kx = 0.825; F = {}
    for f, (n_, y_, ln) in enumerate([('Index', -0.026, 0.084), ('Middle', -0.008, 0.092), ('Ring', 0.01, 0.086), ('Pinky', 0.027, 0.07)]):
        z_ = SH_Z - 0.006; F[n_] = [Vector((sd * (kx + ln * u), y_, z_ - 0.004 * u)) for u in (0, 0.45, 0.74, 1.0)]
    F['Thumb'] = [Vector((sd * 0.75, -0.022, SH_Z - 0.012)), Vector((sd * 0.785, -0.05, SH_Z - 0.014)), Vector((sd * 0.815, -0.068, SH_Z - 0.014)), Vector((sd * 0.842, -0.078, SH_Z - 0.013))]
    FING[sd] = F; kn0 = sum((F[n][0] for n in ('Index', 'Middle', 'Ring', 'Pinky')), Vector()) / 4
    bone('Hand' + S, W0, kn0, 'ForeArmTwist' + S, True, UP)
    for n, c in F.items():
        for j in range(3): bone(n + str(j + 1) + S, c[j], c[j + 1], ('Hand' + S) if j == 0 else (n + str(j) + S), j > 0, UP if n != 'Thumb' else FWD)
    H0, K0, A0 = G['hip'], G['knee'], G['ankle']; T0 = Vector((A0.x, G['toe'].y, G['toe'].z)); T1 = Vector((A0.x, T0.y - 0.06, T0.z))
    bone('UpLeg' + S, H0, K0, 'Hips', False, FWD); bone('Leg' + S, K0, A0, 'UpLeg' + S, True, FWD)
    bone('Foot' + S, A0, T0, 'Leg' + S, True, UP); bone('Toe' + S, T0, T1, 'Foot' + S, True, UP)
bpy.ops.object.mode_set(mode='OBJECT')

# ── 3. the body's skin: bone heat (a clean closed surface: what heat is good at); the hands, fingers and toes are other pieces' ──
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
me = body.data
for v in me.vertices:
    if not [g for g in v.groups if g.weight > 1e-4]: print('warning: an unweighted body vertex at', tuple(round(c, 3) for c in v.co))
# (the fingers are the hands' own pieces: what heat gave them of the body's wrist goes to the hand)
FG = {g.index: g.name for g in body.vertex_groups}
for v in me.vertices:
    for g in list(v.groups):
        n = FG[g.group]
        if re.match(r'^(Index|Middle|Ring|Pinky|Thumb)[123][LR]$', n) and g.weight > 0:
            body.vertex_groups['Hand' + n[-1]].add([v.index], g.weight, 'ADD'); body.vertex_groups[n].remove([v.index])
bpy.context.view_layer.objects.active = body
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)

# the skirt's chains: a ring of NC from the belt to the knee, 0 the front, then toward the figure's left (as rig-model.py's)
NC, NS = 8, 3; BELT_Z = 1.0; HEM_Z = 0.47
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); E = arm.edit_bones
def body_rad(th, z, bvh_):  # (how far out the body is at this angle and height: a ray in from outside)
    d = Vector((math.sin(th), -math.cos(th), 0)); hit = bvh_.ray_cast(Vector((0, 0, z)) + d * 0.6, -d, 0.6)
    return (0.6 - hit[3]) if hit[0] is not None else 0.15
dg = bpy.context.evaluated_depsgraph_get(); BVH = BVHTree.FromObject(body, dg)
SKR = {}
for i in range(NC):
    th = 2 * math.pi * i / NC; seg = []
    for j in range(NS + 1):
        z = lerp(BELT_Z, HEM_Z + 0.02, j / NS); r = max(body_rad(th + dth, z, BVH) for dth in (-0.3, 0, 0.3)) + 0.035 + 0.05 * (j / NS) ** 1.4
        seg.append(Vector((math.sin(th) * r, -math.cos(th) * r, z)))
    SKR[i] = seg; par = E['Hips']
    for j in range(NS): b = E.new('Skirt%d_%d' % (i, j + 1)); b.head = seg[j]; b.tail = seg[j + 1]; b.parent = par; b.use_connect = j > 0; b.align_roll(Vector((0, -1, 0))); par = b
bpy.ops.object.mode_set(mode='OBJECT')
BONES = [b.name for b in arm.bones]
for n in BONES:
    if n not in body.vertex_groups: body.vertex_groups.new(name=n)
GI = {g.name: g.index for g in body.vertex_groups}

# ── 4. every other piece, built into the body's own mesh with its own weights, colour cell and glow ──
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
DL = bm.verts.layers.deform.verify(); GLW = bm.verts.layers.float.new('glow'); UVL = bm.loops.layers.uv.verify(); PART = bm.faces.layers.int.new('part')
# (the body's own surface, kept for the pieces that take their weights from what they lie on)
BV = [(v.co.copy(), v.normal.copy(), dict(v[DL])) for v in bm.verts]; KD = KDTree(len(BV))
for i, (c, _, _) in enumerate(BV): KD.insert(c, i)
KD.balance()
def near_w(p, k=4):  # (the weights of the body under a point: its nearest few, by inverse distance)
    acc = {}; tot = 0
    for c, i, d in KD.find_n(p, k):
        w = 1 / (d + 0.004); tot += w
        for g, x in BV[i][2].items(): acc[g] = acc.get(g, 0) + x * w
    return {g: x / tot for g, x in acc.items()}
def setw(v, ws):  # ws: {bone name or group index: weight}
    v[DL].clear()
    for g, x in ws.items():
        gi = GI[g] if isinstance(g, str) else g
        if x > 1e-4: v[DL][gi] = x
def shade_body(f):
    c = f.calc_center_median(); return 'head' if c.z > 1.56 else 'pants' if c.z < 1.02 else 'suit'
for f in bm.faces:
    nm = shade_body(f); f[PART] = CI[nm]; f.material_index = 0
    for l in f.loops: l[UVL].uv = uvc(nm, 0.3 + 0.4 * (1 - l.vert.co.z / 1.8))
for v in bm.verts: v[GLW] = 0.0
def add_geom(verts, faces, cell, ws_of, glow=0.0, shade_of=None):  # (new pieces: their weights by ws_of(point), one cell, one glow)
    for v in verts: setw(v, ws_of(v.co)); v[GLW] = glow
    for f in faces:
        f[PART] = CI[cell]; f.smooth = True
        for l in f.loops: l[UVL].uv = uvc(cell, shade_of(l.vert.co) if shade_of else 0.5, metal=cell == 'glow' and glow == 0)
def head_w(p): return {'Head': 1.0}
def piece(fn, cell, ws_of, glow=0.0, shade_of=None):  # (build into a scratch list, then weight and colour what was added)
    v0 = set(bm.verts); f0 = set(bm.faces); fn()
    nv = [v for v in bm.verts if v not in v0]; nf = [f for f in bm.faces if f not in f0]; add_geom(nv, nf, cell, ws_of, glow, shade_of)
    TRI[cell + ('*' if glow else '')] = TRI.get(cell + ('*' if glow else ''), 0) + sum(len(f.verts) - 2 for f in nf); return nv, nf
TRI = {}
def coat_shade(p): return (1.55 - p.z) / 1.1  # (the coat's gradient: light at the shoulders, darker to the hem)

# 4a. the coat's shell over the chest and back: the body's torso surface lifted off it, sleeveless, open down the front in a V
def shell(z0, z1, xmax, off, cell, cut, jag=0.0, ws_scale=None):
    src = [f for f in bm.faces if f[PART] in (CI['suit'], CI['pants']) and z0 <= f.calc_center_median().z <= z1 and all(abs(v.co.x) <= xmax for v in f.verts) and not cut(f.calc_center_median())]
    vm = {}; nf = []
    for f in src:
        vs = []
        for v in f.verts:
            if v not in vm:
                n = v.normal.copy(); n.z *= 0.35; n.normalize(); nv_ = bm.verts.new(v.co + n * off); nv_[GLW] = 0.0; vm[v] = nv_
                w = dict(v[DL]); setw(nv_, ws_scale(w) if ws_scale else w)
            vs.append(vm[v])
        try: g = bm.faces.new(vs)
        except ValueError: continue
        g[PART] = CI[cell]; g.smooth = True
        for l in g.loops: l[UVL].uv = uvc(cell, coat_shade(l.vert.co))
        nf.append(g)
    if jag:  # (the lower hem torn: its edge's vertices dropped by a random few cm)
        ed = set(v for f in nf for v in f.verts for e in v.link_edges if len([q for q in e.link_faces if q in set(nf)]) == 1)
        for v in ed:
            if v.co.z < z0 + 0.05: v.co.z -= random.uniform(0, jag)
    return nf
def vcut(c):  # (the open front: a V widening up to the collar)
    return c.y < -0.03 and c.z > 1.3 and abs(c.x) < 0.012 + (c.z - 1.3) * 0.45
shell(0.98, 1.47, 0.215, 0.017, 'coat', vcut)
# 4b. the mantle: a second, heavier layer over the shoulders and the top of the back and chest, its hem torn
def mantle_w(w):  # (it rides the chest and clavicles, the upper arm only a little: a raised arm lifts its edge, never tears it)
    o = {}
    for g, x in w.items():
        n = body.vertex_groups[g].name
        k = 0.45 if n.startswith(('UpperArm', 'ForeArm', 'Hand')) else 1.0; nn = n if k == 1.0 else n; o[GI[nn]] = o.get(GI[nn], 0) + x * k
        if k < 1: o[GI['Clavicle' + n[-1]]] = o.get(GI['Clavicle' + n[-1]], 0) + x * (1 - k)
    t = sum(o.values()) or 1; return {g: x / t for g, x in o.items()}
shell(1.36, 1.535, 0.285, 0.034, 'lining', lambda c: c.y < -0.04 and abs(c.x) < 0.015 + max(0.0, c.z - 1.36) * 0.55, jag=0.05, ws_scale=mantle_w)
# 4c. the lowered hood, bunched behind and round the neck: a thick roll from one collarbone, behind the neck, to the other
def hood():
    pts = []; rr = []
    for i in range(15):
        a = -2.2 + 4.4 * i / 14; pts.append(Vector((math.sin(a) * 0.105, 0.03 - math.cos(a) * -0.07 + (0.04 if abs(a) < 1.2 else 0) * math.cos(a), 1.525 + 0.04 * math.cos(a * 0.5) ** 2)))
        rr.append((0.03 + 0.016 * math.cos(a * 0.5) ** 2, 0.022 + 0.012 * math.cos(a * 0.5) ** 2))
    loft(bm, tube_rings(pts, rr, 10))
def hood_w(p): return near_w(p + Vector((0, 0, -0.03)))
piece(hood, 'lining', lambda p: {**{k: x * 0.4 for k, x in near_w(p).items()}, GI['Chest']: 0.3 + 0.6 * near_w(p).get(GI['Chest'], 0), GI['Neck']: 0.3})
# 4d. the belt (a band round the waist), its buckle, a utility pouch on the right hip, a strap down to it
def belt():
    rings = []
    for z in (BELT_Z - 0.03, BELT_Z + 0.03):
        rings.append([Vector((math.sin(2 * math.pi * j / 32), -math.cos(2 * math.pi * j / 32), 0)) * (body_rad(2 * math.pi * j / 32, z, BVH) + 0.036) + Vector((0, 0, z)) for j in range(32)])
    loft(bm, [rings[0], rings[1], [p + (p - Vector((0, 0, p.z))).normalized() * 0.012 for p in rings[1]], [p + (p - Vector((0, 0, p.z))).normalized() * 0.012 for p in rings[0]]], cap=(False, False))
piece(belt, 'leather', near_w)
def box(c, s, rot=0.0, bev=0.25):  # (a rounded box: a cube's corners cut, as a few quads)
    r = bmesh.ops.create_cube(bm, size=1.0)['verts']; R = Matrix.Rotation(rot, 3, 'Z')
    for v in r: q = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2])); v.co = c + R @ q
    bmesh.ops.bevel(bm, geom=list({e for v in r for e in v.link_edges}), offset=min(s) * bev, segments=2, affect='EDGES')
fr = body_rad(0, BELT_Z, BVH)
piece(lambda: box(Vector((0, -fr - 0.056, BELT_Z)), (0.05, 0.016, 0.05)), 'glow', near_w)  # (the buckle, worn metal: the glow cell's lower half)
pr = body_rad(-2.2, BELT_Z - 0.05, BVH)
piece(lambda: box(Vector((math.sin(-2.2) * (pr + 0.075), -math.cos(-2.2) * (pr + 0.075), BELT_Z - 0.06)), (0.07, 0.045, 0.085), rot=-2.2), 'leather', near_w)
piece(lambda: box(Vector((math.sin(-1.2) * (pr + 0.07), -math.cos(-1.2) * (pr + 0.07), BELT_Z - 0.045)), (0.05, 0.035, 0.06), rot=-1.2), 'leather', near_w)
# 4e. the wraps at the wrists and the knee pads
for sd in (1, -1):
    piece(lambda sd=sd: loft(bm, tube_rings([Vector((sd * x, 0.01, SH_Z)) for x in (0.665, 0.69, 0.715, 0.738)], [0.034, 0.036, 0.035, 0.033], 12, Vector((0, 0, 1)))), 'leather', near_w)
    piece(lambda sd=sd: box(Vector((sd * 0.1, -0.06, H_KNEE + 0.01)), (0.075, 0.03, 0.085), bev=0.35), 'boots', near_w)

# 4f. the hands: a palm, four fingers of three bones, a thumb (gloved in the suit); their weights by where each part lies
def hand(sd):
    S = 'L' if sd > 0 else 'R'; F = FING[sd]; made = []
    def wt_finger(n):
        P_ = F[n]
        def ws(p):
            a = (p - P_[0]).dot((P_[-1] - P_[0]).normalized()) / (P_[-1] - P_[0]).length
            if a < 0.05: return {('Hand' + S): 1 - sm((a + 0.05) / 0.1) * 0.5, (n + '1' + S): sm((a + 0.05) / 0.1) * 0.5}
            seg = 0 if a < 0.45 else 1 if a < 0.74 else 2; return {(n + str(seg + 1) + S): 1.0}
        return ws
    for n in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb'):
        P_ = F[n]; base = P_[0] - (P_[1] - P_[0]).normalized() * (0.012 if n != 'Thumb' else 0.0)
        pts = [base] + [P_[0].lerp(P_[1], 0.5), P_[1], P_[1].lerp(P_[2], 0.5), P_[2], P_[2].lerp(P_[3], 0.5), P_[3] - (P_[3] - P_[2]).normalized() * 0.004]
        r0 = 0.0105 if n != 'Thumb' else 0.012; rr = [r0 * (1 - 0.18 * i / 6) for i in range(7)]
        made.append(piece(lambda pts=pts, rr=rr: loft(bm, tube_rings(pts, [(r, r * 0.88) for r in rr], 6, Vector((0, 0, 1)))), 'suit', wt_finger(n)))
    # the palm: a flattened rounded box from the wrist to the knuckles
    W0 = L_(sd)['wr']; c = (W0 + Vector((sd * 0.82, 0.0, SH_Z - 0.006))) / 2
    def palm_w(p):
        u = (p.x * sd - 0.735) / 0.09; return {('ForeArmTwist' + S): 1 - sm(u / 0.35), ('Hand' + S): sm(u / 0.35)}
    piece(lambda: box(c + Vector((0, 0.0, 0)), (0.1, 0.085, 0.032), bev=0.4), 'suit', palm_w)
for sd in (1, -1): hand(sd)

# 4g. the boots: heavy, a thick sole, the shaft to mid-shin, a cuff; the foot's part on the foot, the toe's on the toe
def boot(sd):
    S = 'L' if sd > 0 else 'R'; x0 = 0.104 * sd; secs = []
    for i in range(9):  # (along the foot, heel to toe: rounded sections, lower toward the toe)
        y = lerp(0.075, -0.175, i / 8); h = lerp(0.125, 0.062, sm((i / 8 - 0.3) / 0.7)); w = lerp(0.052, 0.054, i / 8) - (0.012 * sm((i / 8 - 0.75) / 0.25))
        secs.append([Vector((x0 + w * math.copysign(abs(math.cos(a)) ** 0.6, math.cos(a)), y, 0.018 + h * 0.5 + h * 0.5 * math.copysign(abs(math.sin(a)) ** 0.6, math.sin(a)))) for a in [2 * math.pi * j / 10 for j in range(10)]])
    loft(bm, secs)
    loft(bm, tube_rings([Vector((x0, 0.005, z)) for z in (0.05, 0.12, 0.2, 0.27, 0.305)], [0.058, 0.062, 0.06, 0.059, 0.064], 10, Vector((0, -1, 0))))
    loft(bm, [[Vector((x0 + 0.06 * math.copysign(abs(math.cos(a)) ** 0.4, math.cos(a)), -0.05 + 0.135 * math.copysign(abs(math.sin(a)) ** 0.4, math.sin(a)), z)) for a in [2 * math.pi * j / 16 for j in range(16)]] for z in (0.0, 0.022)])
def boot_w(sd):
    S = 'L' if sd > 0 else 'R'
    def ws(p):
        up = sm((p.z - 0.11) / 0.08); toe = sm((-p.y - 0.09) / 0.05) * (1 - up)
        return {('Leg' + S): up, ('Foot' + S): (1 - up) * (1 - toe), ('Toe' + S): toe}
    return ws
for sd in (1, -1): piece(lambda sd=sd: boot(sd), 'boots', boot_w(sd), shade_of=lambda p: 0.2 + p.z * 2)

# 4h. the hair: swept, spiky blades from the crown, back and up, a few over the brow pushed to one side (each a tapered diamond)
def blade(pts, w0, th0):
    n = len(pts); V_ = []
    for j, c in enumerate(pts):
        tg = (pts[min(j + 1, n - 1)] - pts[max(j - 1, 0)]).normalized(); r = (c - HEAD_C).normalized(); r = (r - tg * r.dot(tg)).normalized(); wd = tg.cross(r).normalized()
        s_ = (1 - j / (n - 1)) ** 0.8
        if j == n - 1: V_.append([bm.verts.new(c)]); break
        V_.append([bm.verts.new(q) for q in (c + wd * w0 * s_, c + r * th0 * s_, c - wd * w0 * s_, c - r * th0 * s_ * 0.4)])
    for a, b in zip(V_, V_[1:]):
        if len(b) == 1:
            for q in range(4): bm.faces.new((a[q], a[(q + 1) % 4], b[0]))
        else:
            for q in range(4): bm.faces.new((a[q], a[(q + 1) % 4], b[(q + 1) % 4], b[q]))
    bm.faces.new(tuple(reversed(V_[0])))
def skull(yaw, pitch, out=0.0):  # (a point on the head's surface: yaw 0 the front, pitch up from the ear line)
    d = Vector((math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), math.sin(pitch)))
    hit = BVH.ray_cast(HEAD_C + d * 0.3, -d, 0.3); return (hit[0] if hit[0] is not None else HEAD_C + d * 0.1) + d * out, d
def hair():
    spikes = []
    for i in range(int(A.get('spikes', 18))):  # (the crown's: swept back, a little up, fanned to the sides)
        yaw = math.pi + random.uniform(-1.7, 1.7); pitch = random.uniform(0.3, 1.2); spikes.append((yaw, pitch, random.uniform(0.13, 0.22), 1.0))
    for i in range(5):  # (the fringe over the brow, swept to the figure's left and back)
        spikes.append((random.uniform(-0.7, 0.5), random.uniform(0.75, 1.05), random.uniform(0.1, 0.15), 0.0))
    for yaw, pitch, Ln, back in spikes:
        p0, d = skull(yaw, pitch, -0.006)
        sweep = Vector((0, 1, 0)) if back else Vector((0.75, 0.6, 0)).normalized()
        dirn = (d * (0.45 if back else 0.35) + sweep * 0.75 + Vector((0, 0, 0.3 if back else 0.12))).normalized()
        pts = []
        for j in range(6):
            u = j / 5; q = p0 + dirn * Ln * u + Vector((0, 0, -0.05 * u * u * (1 - abs(math.sin(yaw)) * 0.5))); c_ = q - HEAD_C
            if c_.length < 0.108: q = HEAD_C + c_.normalized() * 0.108  # (never back into the skull)
            pts.append(q)
        blade(pts, random.uniform(0.032, 0.048), random.uniform(0.006, 0.009))
    # (a cap of hair over the skull, lifted off it, so the spikes grow from hair, not from the bare head)
    rings = []
    for k in range(5):
        pitch = lerp(0.25, 1.45, k / 4); rings.append([skull(2 * math.pi * j / 20, pitch, 0.008 - 0.006 * (k == 0))[0] for j in range(20)])
    for r in rings[:1]:
        for j, p in enumerate(r):
            yaw = 2 * math.pi * j / 20
            if math.cos(yaw) > 0.3: r[j] = skull(yaw, lerp(0.25, 0.75, (math.cos(yaw) - 0.3) / 0.7), 0.006)[0]  # (the hairline up over the brow)
    loft(bm, rings, cap=(False, True))
piece(hair, 'head', head_w, shade_of=lambda p: 0.5)
# 4i. the eyes: two narrowed slits, slanted up at their outer corners (the overload's blue); the implant's ring behind the right ear
EYES = []
for sd in (1, -1):
    p, d = skull(sd * 0.36, 0.03, 0.0)
    def eye(p=p, sd=sd):
        r = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=1.0)['verts']; R = Matrix.Rotation(sd * 0.32, 3, 'Y') @ Matrix.Rotation(-sd * 0.36, 3, 'Z')
        for v in r: v.co = p + Vector((0, -0.002, 0)) + R @ Vector((v.co.x * 0.023, v.co.y * 0.006, v.co.z * 0.0078))
    piece(eye, 'glow', head_w, glow=1.0); EYES.append(p)
RING_C = Vector((-0.09, 0.022, 1.652))
def ear_ring():
    n1, n2 = 16, 6; R1, R2 = 0.019, 0.0042; V_ = []
    for i in range(n1):
        a = 2 * math.pi * i / n1; c = RING_C + Vector((0, math.cos(a) * R1, math.sin(a) * R1)); rd = Vector((0, math.cos(a), math.sin(a)))
        V_.append([bm.verts.new(c + rd * (R2 * math.cos(2 * math.pi * j / n2)) + Vector((-1, 0, 0)) * (R2 * math.sin(2 * math.pi * j / n2))) for j in range(n2)])
    for i in range(n1):
        a_, b_ = V_[i], V_[(i + 1) % n1]
        for j in range(n2): bm.faces.new((a_[j], a_[(j + 1) % n2], b_[(j + 1) % n2], b_[j]))
piece(ear_ring, 'glow', head_w, glow=1.0)
piece(lambda: loft(bm, tube_rings([RING_C + Vector((0.008, 0, 0)), RING_C + Vector((-0.004, 0, 0))], [0.013, 0.012], 12, Vector((0, 0, 1)))), 'head', head_w)  # (the implant's dark node inside it)

# 4j. the overload's veins: jagged branching lines up each forearm and upper arm, over the shoulder toward the collar, on the suit's surface
def surf(p):  # (a point drawn onto the body's surface, and the surface's normal there)
    loc, n, _, _ = BVH.find_nearest(p); return loc, n
def vein_tube(pts, r):
    if len(pts) < 2: return
    rings = []
    for i, (p, n) in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)][0] - pts[max(i - 1, 0)][0]); t = t.normalized() if t.length > 1e-6 else Vector((1, 0, 0)); b = t.cross(n).normalized(); rr = r * (1 - 0.55 * i / (len(pts) - 1))
        c = p + n * 0.0034; rings.append([c + n * rr * 0.8, c + b * rr, c - b * rr])
    loft(bm, rings)
VEINS = int(A.get('veins', 2)); nvein = [0]
def veins(sd):
    G = L_(sd)
    def walk(x0, phi, steps, dx, jit, r, depth):
        pts = []; x = x0; ph = phi; z_ = None
        for s in range(steps):
            if x * sd < 0.2:  # (past the arm's root: over the deltoid, then in across the shoulder toward the collar)
                k = min(1.0, (0.2 - x * sd) / 0.1); q = Vector((x, 0.012 + math.sin(ph) * 0.06 * (1 - k) - 0.03 * k, SH_Z + 0.04 + 0.04 * k + math.cos(ph) * 0.03 * (1 - k)))
            else: q = Vector((x, 0.012 + math.sin(ph) * 0.08, SH_Z + math.cos(ph) * 0.08))
            loc, n = surf(q); pts.append((loc, n))
            if depth < 1 and s > 1 and random.random() < 0.24:
                walk(x, ph + random.choice((-1, 1)) * random.uniform(0.5, 0.9), random.randint(3, 6), dx * random.uniform(0.7, 1.2) * random.choice((1, 1, -0.6)), jit * 1.2, r * 0.7, depth + 1)
            x -= sd * dx; ph += random.uniform(-jit, jit) + (random.choice((-1, 1)) * jit * 1.6 if random.random() < 0.25 else 0)  # (the zigzag, now and then a hard jag)
            if x * sd < 0.1: break
        vein_tube(pts, r); nvein[0] += 1
    for k in range(VEINS):  # (a few trunks round the arm: the top, the front, the back of the forearm)
        walk(sd * random.uniform(0.66, 0.7), [0.0, -1.3, 1.4, 2.4][k % 4] + random.uniform(-0.3, 0.3), 32, 0.022, 0.4, 0.0065, 0)
for sd in (1, -1): piece(lambda sd=sd: veins(sd), 'glow', near_w, glow=1.0)
print('veins', nvein[0], 'lines')

# 4k. the coat's skirt: panels hung from the belt to the knee (open at the front, longer behind), a shorter layer under them, ragged hems
def skirt_w(p):  # (by angle the two nearest chains, by height the two nearest bones of each; faded in from the belt, where the hips hold it)
    a = math.atan2(p.x, -p.y) % (2 * math.pi); u = a / (2 * math.pi) * NC; i0 = int(u) % NC; i1 = (i0 + 1) % NC; fa = u - int(u); ws = {}
    for ci, cw in ((i0, 1 - fa), (i1, fa)):
        seg = SKR[ci]; t = min(NS - 0.001, max(0, (seg[0].z - p.z) / max(1e-4, seg[0].z - seg[NS].z) * NS)); j0 = int(t); tf = t - j0
        for j, bw in ((j0, 1 - tf), (min(NS - 1, j0 + 1), tf)): nm = 'Skirt%d_%d' % (ci, j + 1); ws[nm] = ws.get(nm, 0) + cw * bw
    hold = 1 - sm((BELT_Z - 0.02 - p.z) / 0.1); o = {k: x * (1 - hold) for k, x in ws.items()}; o['Hips'] = o.get('Hips', 0) + hold; return o
def panels(a0, a1, n, length_of, gap, flare, cols=4, rows=8, jag=0.03):
    for k in range(n):
        th0 = lerp(a0, a1, k / n); th1 = lerp(a0, a1, (k + 1) / n) + 0.06; Ln = length_of((th0 + th1) / 2); vs = []
        prof = []; rr_ = 0
        for rI in range(rows + 1):
            z = BELT_Z - 0.01 - Ln * rI / rows; rr_ = max(rr_, max(body_rad(lerp(th0, th1, c / cols), z, BVH) for c in range(cols + 1)) + gap); prof.append((z, rr_ + flare * (rI / rows) ** 1.5))
        for rI, (z, r) in enumerate(prof):
            row = []
            for cI in range(cols + 1):
                a = lerp(th0, th1, cI / cols); zz = z - (random.uniform(0, jag) if rI == rows else 0)
                row.append(bm.verts.new(Vector((math.sin(a) * r, -math.cos(a) * r, zz))))
            vs.append(row)
        for rI in range(rows):
            for cI in range(cols): bm.faces.new((vs[rI][cI], vs[rI][cI + 1], vs[rI + 1][cI + 1], vs[rI + 1][cI]))
OPEN = 0.42  # (half the front's opening, radians)
piece(lambda: panels(OPEN + 0.25, 2 * math.pi - OPEN - 0.25, 5, lambda th: 0.36 + 0.06 * math.cos(th - math.pi) ** 2, 0.018, 0.03, rows=5, jag=0.05), 'lining', skirt_w, shade_of=coat_shade)
piece(lambda: panels(OPEN, 2 * math.pi - OPEN, 7, lambda th: 0.42 + 0.11 * (0.5 - 0.5 * math.cos(th)), 0.03, 0.06, rows=8, jag=0.08), 'coat', skirt_w, shade_of=coat_shade)

bm.normal_update(); bm.to_mesh(me); bm.free(); me.update()
bpy.context.view_layer.objects.active = body; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
me = body.data; print('model', len(me.vertices), 'vertices', len(me.polygons), 'triangles; pieces', TRI)

# ── 5. written: the game's space (x, z, -y), as rig-model.py writes it ──
C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))); Ci = C.inverted()
g3 = lambda v: [v.x, v.z, -v.y]
bones = list(arm.bones); bi = {b.name: i for i, b in enumerate(bones)}; gi = {g.index: bi.get(g.name, -1) for g in body.vertex_groups}
uvl = me.uv_layers.active.data; glw = me.attributes['glow'].data; key = {}; P = []; Nn = []; U = []; J4 = []; W4 = []; I = []; GLV = []
def wts(v): return [(g.group, g.weight) for g in v.groups if g.weight > 1e-4]
for p in me.polygons:
    for li in p.loop_indices:
        l = me.loops[li]; uv = uvl[li].uv; kk = (l.vertex_index, round(uv[0], 5), round(uv[1], 5)); j = key.get(kk)
        if j is None:
            v = me.vertices[l.vertex_index]; j = key[kk] = len(P); P.append(g3(v.co)); Nn.append(g3(v.normal)); U.append((uv[0], uv[1]))
            ws = sorted(((gi[g], w) for g, w in wts(v) if gi.get(g, -1) >= 0), key=lambda e: -e[1])[:4]; t = sum(w for _, w in ws) or 1
            q = [round(w / t * 255) for _, w in ws]
            if q: q[0] += 255 - sum(q)
            else: ws = [(bi['Hips'], 1)]; q = [255]
            J4.append([b for b, _ in ws] + [0] * (4 - len(ws))); W4.append(q + [0] * (4 - len(q))); GLV.append(round(max(0, min(1, glw[l.vertex_index].value)) * 255))
        I.append(j)
def write_rig(path, P, Nn, U, J4, W4, GLV, I, nb):
    with open(path, 'wb') as f:
        nv = len(P); f.write(b'CSR2'); f.write(struct.pack('<III', nv, len(I), nb))
        f.write(struct.pack('<%df' % (nv * 3), *[c for a in P for c in a]))
        n8 = struct.pack('<%db' % (nv * 3), *[max(-127, min(127, round(c * 127))) for n in Nn for c in n]); f.write(n8 + b'\0' * ((4 - len(n8) % 4) % 4))
        f.write(struct.pack('<%df' % (nv * 2), *[c for a in U for c in a]))
        for a in J4: f.write(struct.pack('<4B', *a))
        for a in W4: f.write(struct.pack('<4B', *a))
        f.write(bytes(GLV) + b'\0' * ((4 - nv % 4) % 4))
        f.write(struct.pack('<%dI' % len(I), *I))
write_rig(OUT + '.rig', P, Nn, U, J4, W4, GLV, I, len(bones))
def gm(M): N = C @ M @ Ci; return [N[r][c] for c in range(4) for r in range(4)]
skel = {'scale': 1.0, 'kind': 'taken', 'bones': [{'name': b.name, 'parent': bi[b.parent.name] if b.parent else -1, 'head': g3(b.head_local), 'tail': g3(b.tail_local), 'rest': gm(b.matrix_local)} for b in bones]}
def G3(v): return [round(x, 5) for x in g3(v)]
J = {'hip': G3(HIP), 'neck': G3(NECK), 'head': G3(HEADP)}
for sd, S in ((1, 'L'), (-1, 'R')):
    G = L_(sd); J['sh' + S] = G3(G['sh']); J['el' + S] = G3(G['el']); J['ha' + S] = G3(G['wr']); J['hp' + S] = G3(G['hip']); J['kn' + S] = G3(G['knee']); J['an' + S] = G3(G['ankle'])
skel['joints'] = J
skel['eyes'] = []  # (its eyes are its own lit geometry: no painted eyes to put out, none of the heroes' eye patches)
skel['glowEyes'] = [G3(e) for e in EYES]; skel['ring'] = G3(RING_C)
skel['chains'] = [{'name': 'Skirt%d' % i, 'bones': ['Skirt%d_%d' % (i, j) for j in range(1, NS + 1)], 'kind': 'skirt', 'ring': i} for i in range(NC)]
sh, el, wr, hp, kn, an = GL['sh'], GL['el'], GL['wr'], GL['hip'], GL['knee'], GL['ankle']
gN = Vector((0, HIP.y, sh.z + 0.05))
skel['build'] = {'hipH': round(HIP.z, 4), 'torso': round((gN - HIP).length, 4), 'neck': round((HEADP - gN).length - 0.1, 4), 'headR': 0.1, 'ua': round((el - sh).length, 4), 'fa': round((wr - el).length, 4),
                 'th': round((kn - hp).length, 4), 'sh': round((an - kn).length + an.z, 4), 'sw': round(abs(sh.x), 4), 'hipW': round(abs(hp.x), 4), 'ankleH': round(an.z, 4), 'shDrop': round(NECK.z - sh.z, 4)}
skel['stats'] = {'vertices': len(P), 'triangles': len(I) // 3, 'bones': len(bones)}
json.dump(skel, open(OUT + '.rig.json', 'w'), indent=1)
pic = palette()
def save_jpg(arr, path):
    h, w, _ = arr.shape; im = bpy.data.images.new('pal', w, h, alpha=False); px = np.ones((h, w, 4), np.float32); px[:, :, :3] = arr[::-1]  # (Blender's rows from the bottom)
    im.pixels.foreach_set(px.ravel()); st = bpy.context.scene.render.image_settings; st.file_format = 'JPEG'; st.quality = 92; im.save_render(filepath=os.path.abspath(path))
save_jpg(pic, OUT + '.jpg')
print('wrote', OUT, len(P), 'vertices', len(I) // 3, 'triangles', len(bones), 'bones', skel['build'])

# ── 6. the weapon: a ripped club stanchion (its own frame: the grip's middle at the origin, +y to the torn top, +z its swing's face) ──
wbm = bmesh.new(); WG = []  # (glow per vertex: none)
def wloft(rings, cap=(True, True)):
    return loft(wbm, rings, cap)
def ring_y(y, r, n=14, ox=0.0, oz=0.0, jag=None):
    return [Vector((ox + r * math.cos(2 * math.pi * j / n), y + (jag[j] if jag else 0), oz + r * math.sin(2 * math.pi * j / n))) for j in range(n)]
WP = {'pom': -0.36, 'grip0': -0.33, 'grip1': 0.1, 'top': 0.86}
R0 = 0.022
WPARTS = []
def wpiece(fn, cell, metal=False):
    v0 = set(wbm.faces); fn(); nf = [f for f in wbm.faces if f not in v0]; WPARTS.append((nf, cell, metal))
# the pipe, its top torn: a crown of ragged teeth flared out where it was ripped off its flange
teeth = [random.uniform(-0.035, 0.03) * (1 if j % 2 else 0.4) for j in range(14)]
wpiece(lambda: wloft([ring_y(WP['pom'] + 0.02, R0), ring_y(0.3, R0), ring_y(0.7, R0 * 1.02), ring_y(WP['top'] - 0.03, R0 * 1.06), ring_y(WP['top'], R0 * 1.25, jag=teeth)], cap=(True, False)), 'glow', True)
# (its inside, dark: the bore seen at the torn end)
wpiece(lambda: wloft([ring_y(WP['top'] - 0.005, R0 * 0.82), ring_y(WP['top'] - 0.12, R0 * 0.8)], cap=(False, True)), 'head')
# the grip: tape wound in bands
for k in range(9):
    y0 = lerp(WP['grip0'], WP['grip1'], k / 9); y1 = y0 + (WP['grip1'] - WP['grip0']) / 9 * 0.92
    wpiece(lambda y0=y0, y1=y1: wloft([ring_y(y0, R0 + 0.003), ring_y((y0 + y1) / 2, R0 + 0.0045), ring_y(y1, R0 + 0.003)]), 'leather')
# the pommel's cap and a collar where the stanchion met its rail
wpiece(lambda: wloft([ring_y(WP['pom'], R0 * 1.15), ring_y(WP['pom'] + 0.035, R0 * 1.18)]), 'boots')
wpiece(lambda: wloft([ring_y(0.52, R0 * 1.35), ring_y(0.56, R0 * 1.4), ring_y(0.6, R0 * 1.35)]), 'glow', True)
# the torn flange: a bent plate hanging off one side of the top, two bolts still in it
def flange():
    c = Vector((0.0, WP['top'] - 0.035, 0.0)); R_ = Matrix.Rotation(0.55, 3, 'Z')
    rr = bmesh.ops.create_cube(wbm, size=1.0)['verts']
    for v in rr: v.co = c + R_ @ Vector((v.co.x * 0.12 + 0.07, v.co.y * 0.012, v.co.z * 0.09))
    for bx, bz in ((0.095, 0.025), (0.11, -0.03)):
        b_ = bmesh.ops.create_cone(wbm, cap_ends=True, segments=6, radius1=0.009, radius2=0.009, depth=0.03)['verts']
        for v in b_: v.co = c + R_ @ (Vector((bx, 0, bz)) + Matrix.Rotation(math.pi / 2, 3, 'X') @ v.co)
wpiece(flange, 'glow', True)
wbm.normal_update()
WWP, WN, WU, WI = [], [], [], []; wk = {}
for nf, cell, metal in WPARTS:
    for f in nf:
        for l in f.loops:
            uv = uvc(cell, 0.5, metal=metal); kk = (l.vert.index, uv)
            j = wk.get(kk)
            if j is None: j = wk[kk] = len(WWP); WWP.append([l.vert.co.x, l.vert.co.y, l.vert.co.z]); WN.append([l.vert.normal.x, l.vert.normal.y, l.vert.normal.z]); WU.append(uv)
        tri = [wk[(l.vert.index, uvc(cell, 0.5, metal=metal))] for l in f.loops]
        for q in range(1, len(tri) - 1): WI += [tri[0], tri[q], tri[q + 1]]
wbm.free()
write_rig(WOUT + '.rig', WWP, WN, WU, [[0, 0, 0, 0]] * len(WWP), [[255, 0, 0, 0]] * len(WWP), [0] * len(WWP), WI, 1)
ys = [p[1] for p in WWP]
wsk = {'kind': 'weapon', 'name': 'pipe', 'bones': [{'name': 'Weapon', 'parent': -1, 'head': [0, 0, 0], 'tail': [0, 1, 0], 'rest': [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]}],
       'length': round(max(ys) - min(ys), 3), 'tip': round(max(ys), 3), 'pommel': round(min(ys), 3), 'grip': {'two': [0, -0.24, 0]}, 'eyes': [], 'chains': [], 'stats': {'triangles': len(WI) // 3}}
json.dump(wsk, open(WOUT + '.rig.json', 'w'), indent=1)
save_jpg(pic, WOUT + '.jpg')
print('wrote', WOUT, len(WWP), 'vertices', len(WI) // 3, 'triangles, length', wsk['length'])

# ── tests: the model in its palette, front, side, back, three-quarter; the weights; and the weapon ──
if 'test' in A:
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sd_ = sc.display.shading; sd_.light = 'STUDIO'
    sc.render.resolution_x = 700; sc.render.resolution_y = 900; w = bpy.data.worlds.new('w'); sc.world = w; w.color = (0.42, 0.44, 0.48)
    im = bpy.data.images.load(os.path.abspath(OUT + '.jpg'))
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; nt = mat.node_tree; tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im
    nt.links.new(tx.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color']); body.data.materials.append(mat)
    for u in body.data.uv_layers.active.data: u.uv = (u.uv[0], 1 - u.uv[1])  # (the game's flipY = false picture, as Blender reads it)
    sd_.color_type = 'TEXTURE'
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 2.05; c = bpy.data.objects.new('c', cam); sc.collection.objects.link(c); sc.camera = c
    def shot(name, ang=0, z=0.92, scale=2.05):
        th_ = math.radians(ang); c.location = (10 * math.sin(th_), -10 * math.cos(th_), z); c.rotation_euler = (math.radians(90), 0, th_)
        cam.ortho_scale = scale; sc.render.filepath = A['test'] + '_' + name + '.png'; bpy.ops.render.render(write_still=True)
    shot('front', 0); shot('side', 90); shot('back', 180); shot('q', 35); shot('head', 25, 1.62, 0.42)
