# Vee's hair, built by script on the finished body (model/vee_mh.blend -> model/vee_mh_hair.blend, model/vee_mh_hair.glb). Blender 5.1:
#   blender --background --python tools/hair_vee.py
# The style is the approved one, Fuller v2 (FB-960: "fuller v2 is the way to go, except her side hairs, the one next to her ears are too
# thick"; FB-1020: "there hairstyles were fine, just needed to be refined according to their new face shape"; the a0 brief: "a high
# ponytail"): tied high on the crown, rising out of the tie and arcing over before it falls, full to two thirds then pointed, the tips
# curling out off her back; two fine locks at the temples, 1.5 cm across. Built here as real hair shapes instead of the game's ropes:
#  - an under-cap: the scalp inside the hairline, 1.5 mm out (no skin between the clumps from any angle);
#  - the cap: two rows of flat tapered clumps from the hairline over the skull into the tie, each lying along the scalp;
#  - the ponytail: blade clumps out of the tie, fanned toward their tips, kept clear of the body;
#  - the side locks; the tie, a torus.
# Rig: the cap, locks and tie rigid on 'head'; the ponytail on four new bones (ponytail_01..04, a chain on 'head'), weighted along its length.
import bpy, bmesh, os, math, json, random
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, 'model', 'vee_mh.blend'))
sc = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get()
rig = next(o for o in sc.objects if o.type == 'ARMATURE')
body = next(o for o in sc.objects if o.type == 'MESH' and o.parent == rig)
FIT = json.load(open(os.path.join(HERE, 'model', 'vee_mh_fit.json'))); HEAD = FIT['head']
rnd = random.Random(7)

# ---------- the head's frame: centre, unit (half the crown-to-chin), axes: +X her left, +Y back, +Z up ----------
L = (HEAD['crown'] - HEAD['chin']) / 2
eye_z = HEAD['chin'] + 0.53 * (HEAD['crown'] - HEAD['chin'])
ev = body.evaluated_get(dg).to_mesh(); Mw = body.matrix_world
P = [Mw @ v.co for v in ev.vertices]
ring = [p for p in P if abs(p.z - eye_z) < 0.012 and abs(p.x) < 0.035]   # (a looser band: at 4 mm the back of the middle line had no vertices, and the centre sat on the face)
y_front = min(p.y for p in ring); y_back = max(p.y for p in ring)
C = Vector((0, (y_front + y_back) / 2, (HEAD['crown'] + HEAD['chin']) / 2))
body.evaluated_get(dg).to_mesh_clear()
def H(b, u, s):  # a point in the head's frame: back, up, side (in head units) -> world
    return C + Vector((s * L, b * L, u * L))
def surface(direction, off=0.0):
    """the head's surface along a direction from its centre (cast from outside inward), pushed out by off; and its normal"""
    d = direction.normalized(); o = C + d * (2.5 * L)
    # against her body only (a scene-wide cast hit MakeHuman's bone-display shapes in the middle of the head)
    be = body.evaluated_get(dg); inv = body.matrix_world.inverted()
    hit, loc, nrm, idx = be.ray_cast(inv @ o, (inv.to_3x3() @ -d).normalized())
    if not hit: return C + d * L, d
    loc = body.matrix_world @ loc; nrm = (body.matrix_world.to_3x3().inverted().transposed() @ nrm).normalized()
    if nrm.dot(d) < 0: nrm = -nrm
    return loc + nrm * off, nrm
def body_clear(p, min_d=0.012):
    """push a point out of the body to at least min_d from its surface (the ponytail never enters her back or neck)"""
    ok, loc, nrm, idx = body.evaluated_get(dg).closest_point_on_mesh(body.matrix_world.inverted() @ p)
    if not ok: return p
    loc = body.matrix_world @ loc; nrm = (body.matrix_world.to_3x3() @ nrm).normalized(); v = p - loc
    dist = v.dot(nrm)
    return p + nrm * (min_d - dist) if dist < min_d else p

# ---------- the hairline: its height (head units, +1 crown) round the head (deg: 0 the face's middle, 90 the side, 180 the nape) ----------
HL = [(0, 0.60), (30, 0.55), (60, 0.34), (85, 0.12), (100, -0.02), (125, -0.18), (155, -0.36), (180, -0.42)]
def hairline_h(phi):
    a = abs(((phi + 180) % 360) - 180)
    for (a0, h0), (a1, h1) in zip(HL, HL[1:]):
        if a <= a1: t = (a - a0) / (a1 - a0); return h0 + (h1 - h0) * (t * t * (3 - 2 * t))
    return HL[-1][1]
def head_dir(phi, h):  # a direction from the centre toward the surface point at azimuth phi and HEIGHT h (head units: the head is taller than wide)
    a = math.radians(phi); return Vector((math.sin(a) * 0.72, -math.cos(a) * 0.82, h))

TIE_BU = (0.50, 0.92)                                   # the tie: back and up of the centre (head units), high on the crown
tie_pt, tie_n = surface(Vector((0, TIE_BU[0], TIE_BU[1])), off=0.006)

# ---------- building tubes with a flattened, varying section ----------
bm = bmesh.new(); dl = bm.verts.layers.deform.verify()
G = {}  # vertex group name -> index (set when the object exists)
weights = []  # per vertex: list of (group name, weight)
def tube(pts, radii, flat, up_dirs, sides=10, w_fn=None, cap_ends=True):
    """pts: centre line; radii: half-width per point; flat: height/width; up_dirs: the section's 'up' (e.g. the scalp's normal) per point"""
    n = len(pts); rings = []
    for i in range(n):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        up = (up_dirs[i] - t * up_dirs[i].dot(t)).normalized(); side = t.cross(up).normalized()
        r = max(radii[i], 0.0002); ringv = []
        for k in range(sides):
            a = 2 * math.pi * k / sides
            v = bm.verts.new(pts[i] + side * (math.cos(a) * r) + up * (math.sin(a) * r * flat)); ringv.append(v)
            weights.append((v, w_fn(i / (n - 1)) if w_fn else [('head', 1.0)]))
        rings.append(ringv)
    for i in range(n - 1):
        for k in range(sides):
            bm.faces.new((rings[i][k], rings[i][(k + 1) % sides], rings[i + 1][(k + 1) % sides], rings[i + 1][k]))
    if cap_ends:
        bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
def smooth_path(ctrl, n):
    """a Catmull-Rom curve through control points, n samples"""
    pts = [ctrl[0]] + ctrl + [ctrl[-1]]; out = []
    for i in range(n):
        u = i / (n - 1) * (len(ctrl) - 1); j = min(int(u), len(ctrl) - 2); t = u - j
        p0, p1, p2, p3 = pts[j], pts[j + 1], pts[j + 2], pts[j + 3]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t))
    return out

# ---------- the cap: one smooth shell over the scalp, grooved along the flow into the tie ----------
# (2026-11-11: separate clumps read as cornrows when narrow and as fish scales when wide, where they crossed on their way to the tie;
# one surface cannot cross itself) Its thickness: none at the hairline (it meets the skin with no edge), 5 mm over the skull, more
# near the tie where the hair is gathered. Its grooves: N shallow channels round the axis from the head's centre to the tie, so they
# all converge into the tie as pulled-back hair does; their depth fades at the hairline and into the tie.
src = body.evaluated_get(dg).to_mesh(); cb = bmesh.new(); vmap = {}
def head_hp(p):
    v = p - C; return v.z / L, math.degrees(math.atan2(v.x, -v.y)), v.length
def margin(p):  # how far inside the hairline, in head units of height (negative outside)
    h, phi, ln = head_hp(p); return (h - hairline_h(phi)) if ln < 2.2 * L else -9
for f in src.polygons:
    ps = [Mw @ src.vertices[i].co for i in f.vertices]
    if all(margin(p) > -0.06 for p in ps):
        vs = []
        for i, p in zip(f.vertices, ps):
            if i not in vmap:
                nv = cb.verts.new(p); vmap[i] = nv
            vs.append(vmap[i])
        try: cb.faces.new(vs)
        except ValueError: pass
body.evaluated_get(dg).to_mesh_clear()
bmesh.ops.subdivide_edges(cb, edges=cb.edges[:], cuts=2, use_grid_fill=True)
bmesh.ops.triangulate(cb, faces=[f for f in cb.faces if len(f.verts) > 4])
cb.normal_update()
AX = (tie_pt - C).normalized(); E1 = AX.cross(Vector((1, 0, 0))).normalized(); E2 = AX.cross(E1).normalized()
NG = 30                                                             # grooves round the head
sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(max((x - a) / (b - a), 0), 1))
for v in cb.verts:
    p = v.co.copy(); ok, loc, nrm, idx = body.evaluated_get(dg).closest_point_on_mesh(body.matrix_world.inverted() @ p)
    n = (body.matrix_world.to_3x3() @ nrm).normalized() if ok else v.normal
    mg = margin(p); w = p - C; ang = math.atan2(w.dot(E2), w.dot(E1)); to_tie = (p - tie_pt).length / L
    thick = 0.008 * sst(0.0, 0.18, mg) ** 1.4 + 0.005 * (1 - sst(0.2, 0.9, to_tie)) * sst(0.0, 0.18, mg)   # volume: 8 mm over the skull, more by the tie; a gradient from the skin at the hairline (a ledge read as a swim cap)
    groove = 0.0022 * (1 - abs(math.sin((NG * ang + 0.6 * math.sin(3 * ang)) / 2))) ** 3 * sst(0.03, 0.15, mg) * sst(0.12, 0.45, to_tie)   # narrow channels between broad strands
    v.co = p + n * (thick - groove - 0.0008 * (1 - sst(0.0, 0.08, mg)))
cb.normal_update()
# into the shared mesh
cmap = {}
for v in cb.verts:
    nv = bm.verts.new(v.co); cmap[v] = nv; weights.append((nv, [('head', 1.0)]))
for f in cb.faces:
    try: bm.faces.new([cmap[x] for x in f.verts])
    except ValueError: pass
cb.free(); cap_clumps = 0

# ---------- the tie ----------
tdir = (Vector((0, 0.55, 0.85))).normalized()          # the ponytail leaves the tie up and back
tm = bmesh.ops.create_circle(bm, segments=24, radius=1.0)
ring_pts = []
ax1 = tdir.cross(Vector((1, 0, 0))).normalized(); ax2 = tdir.cross(ax1).normalized()
TORUS = []
for i in range(24):
    a = 2 * math.pi * i / 24; c = tie_pt + tdir * 0.004 + (ax1 * math.cos(a) + ax2 * math.sin(a)) * 0.0105
    TORUS.append(c)
bmesh.ops.delete(bm, geom=tm['verts'], context='VERTS')
tube(TORUS + [TORUS[0], TORUS[1]], [0.0034] * 26, 1.0, [tdir] * 26, sides=8, cap_ends=False)
SLV = [tie_pt - tdir * 0.012 + tdir * (0.034 * i / 11) for i in range(12)]
tube(SLV, [0.0135 * (0.75 + 0.25 * math.sin(math.pi * min(i / 4, 1) / 2)) * (1 - 0.35 * max(i / 11 - 0.6, 0) / 0.4) for i in range(12)], 1.0, [Vector((1, 0, 0))] * 12, sides=16)

# ---------- the ponytail: blades out of the tie ----------
# the centre line, in the head's frame from the tie (back, up): rises, arcs over, falls past the nape to the shoulder blades, the tips flicking out
CL = [(0.0, 0.0), (0.30, 0.42), (0.85, 0.52), (1.32, 0.10), (1.55, -0.85), (1.50, -1.90), (1.38, -2.85), (1.55, -3.55)]
def ctrl_world(b, u, s=0.0): return tie_pt + Vector((s * L, b * L, u * L))
pony_axis = smooth_path([ctrl_world(b, u) for b, u in CL], 60)
for i in range(len(pony_axis)): pony_axis[i] = body_clear(pony_axis[i], 0.035)
NBLADE = 16
for j in range(NBLADE):
    ang = 2 * math.pi * j / NBLADE + rnd.uniform(-0.12, 0.12); rr = rnd.uniform(0.35, 1.0)
    off0 = Vector((math.cos(ang), 0, math.sin(ang))) * 0.004 * rr                     # in the tie: a disc
    fan = rnd.uniform(0.6, 1.0); length = rnd.uniform(0.78, 1.0)
    n_pts = int(60 * length); pts = []; ups = []
    for i in range(n_pts):
        s = i / 59
        a = pony_axis[i]
        # fanning out toward the tips (wider side to side than front to back: a full brush from behind), and a soft flick out at the end
        spread = (0.008 + 0.034 * fan * min(s / 0.75, 1) ** 1.3)
        sideways = Vector((math.cos(ang), 0, 0)) * spread * 1.25 + Vector((0, math.sin(ang) * 0.6, 0)) * spread
        p = a + sideways + off0 * (1 - s)
        p += Vector((0, 0.03, 0)) * max(s - 0.82, 0) / 0.18 * (1 + 0.5 * math.sin(ang * 3))   # the tips curl out off her back
        pts.append(body_clear(p, 0.014))
    for i in range(n_pts):
        t = (pts[min(i + 1, n_pts - 1)] - pts[max(i - 1, 0)]).normalized(); out = Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((0, 0, 1))
        ups.append(out)
    radii = []
    for i in range(n_pts):
        s = i / max(n_pts - 1, 1)
        full = min(max(s - 0.03, 0) / 0.12, 1) ** 0.6; point = 1 - max(s - 0.62, 0) / 0.38                 # full to two thirds, then pointed
        radii.append(0.0165 * rr ** 0.3 * (0.22 + 0.78 * full) * max(point, 0.03) ** 1.15 * rnd.uniform(0.9, 1.1))
    def wpony(s, n_pts=n_pts):
        u = s * (n_pts - 1) / 59 * 4; k = min(int(u), 3); t = u - k
        if s * (n_pts - 1) / 59 < 0.04: return [('head', 1.0)]
        return [(f'ponytail_{k + 1:02d}', 1 - t)] + ([(f'ponytail_{k + 2:02d}', t)] if k < 3 else [])
    tube(pts, radii, 0.45, ups, sides=10, w_fn=wpony)

# ---------- the side locks: at the temples, to the cheekbone, 1.5 cm across (FB-960) ----------
for sd in (1, -1):
    p0, n0 = surface(head_dir(sd * 78, 0.30), off=0.004)
    ctrl = [p0, p0 + Vector((sd * 0.006, -0.006, -0.03)), p0 + Vector((sd * 0.012, -0.014, -0.07)), p0 + Vector((sd * 0.014, -0.01, -0.105))]
    pts = smooth_path(ctrl, 20); pts = [body_clear(p, 0.004) for p in pts]
    radii = [0.0075 * (0.5 + 0.5 * min(i / 4, 1)) * (1 - max(i / 19 - 0.55, 0) / 0.45 * 0.97) for i in range(20)]
    tube(pts, radii, 0.35, [Vector((sd, 0, 0))] * 20, sides=8)

# ---------- the hair object, its bones and weights ----------
me = bpy.data.meshes.new('Vee_hair'); bm.to_mesh(me)
hair = bpy.data.objects.new('Vee_hair', me); sc.collection.objects.link(hair)
for poly in me.polygons: poly.use_smooth = True
bpy.context.view_layer.objects.active = rig; rig.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
eb = rig.data.edit_bones; inv = rig.matrix_world.inverted()
prev = 'head'
for k in range(4):
    i0 = int(59 * k / 4); i1 = int(59 * (k + 1) / 4)
    b = eb.new(f'ponytail_{k + 1:02d}'); b.head = inv @ pony_axis[i0]; b.tail = inv @ pony_axis[i1]; b.parent = eb[prev]; b.use_connect = k > 0; prev = b.name
bpy.ops.object.mode_set(mode='OBJECT')
for nm in ['head'] + [f'ponytail_{k:02d}' for k in range(1, 5)]: hair.vertex_groups.new(name=nm)
idx = {v: i for i, v in enumerate(bm.verts)}
for v, ws in weights:
    if v.is_valid and v in idx:
        for nm, w in ws:
            if w > 0: hair.vertex_groups[nm].add([idx[v]], w, 'REPLACE')
hair.parent = rig; hair.matrix_parent_inverse = rig.matrix_world.inverted()
md = hair.modifiers.new('Armature', 'ARMATURE'); md.object = rig
mat = bpy.data.materials.new('hair'); mat.diffuse_color = (0.62, 0.6, 0.58, 1); me.materials.append(mat)
bm.free()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'model', 'vee_mh_hair.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, 'model', 'vee_mh_hair.glb'), export_format='GLB')
print('HAIR_DONE vertices', len(me.vertices), 'cap clumps', cap_clumps, 'ponytail blades', NBLADE)
