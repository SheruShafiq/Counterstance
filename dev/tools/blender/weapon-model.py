# Dev-only (2026-11-28, the Club Fight slice): a hero's weapon written as a one-bone CSR2 rig (js/rigwear.js RigWeapon wears it in the
# hand of a rigged model). Its own frame: the grip's middle at the origin, +y along the blade to its tip, +z the way its cutting edge (or
# its bores) faces, metres. Its picture is the model's own (or a palette), its glow mask 1 where a line or a light is drawn.
#   blender -b --python dev/tools/blender/weapon-model.py -- kind=cutter in=<Vee primary sword.glb> out=models/w_long_cutter [len=3.0]
#   blender -b --python dev/tools/blender/weapon-model.py -- kind=bulkhead out=models/w_bulkhead
#     [test=<prefix>: a render of it from the side and from above]
import bpy, bmesh, sys, json, struct, math
import numpy as np
from mathutils import Vector, Matrix

A = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--') + 1:])
bpy.ops.wm.read_factory_settings(use_empty=True)
KIND = A['kind']
PAL_W = 64  # (a band of flat colours at the picture's right: the lines and the dark metal the built parts take)

def palette_band(h):
    # cells down the band: 0 white (a light), 1 dark gunmetal, 2 worn steel, 3 near-black rubber wrap, 4 cloth strap
    cols = [(1, 1, 1), (0.085, 0.088, 0.095), (0.2, 0.2, 0.21), (0.035, 0.035, 0.038), (0.12, 0.11, 0.1)]
    band = np.zeros((h, PAL_W, 4), np.float32); n = len(cols); rng = np.random.default_rng(7)
    for i, c in enumerate(cols):
        y0, y1 = int(i * h / n), int((i + 1) * h / n); band[y0:y1, :, :3] = c; band[y0:y1, :, 3] = 1
        if i in (1, 2): band[y0:y1, :, :3] *= (0.85 + 0.3 * rng.random((y1 - y0, PAL_W, 1))).astype(np.float32)  # (grit: not a plastic flat)
    return band, n
def cell_uv(i, n, W, h):  # (the middle of a palette cell, in the widened picture's UVs)
    return ((W + PAL_W * 0.5) / (W + PAL_W), (i + 0.5) / n)

muzzles = None
parts = []  # (mesh object, palette cell or None for its own picture, glow)

if KIND == 'cutter':
    bpy.ops.import_scene.gltf(filepath=A['in'])
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # (the model: along y, its pommel at -y, its tip at +y, the cutting edge its low z (it sweeps up to the tip), the spine with its plates the high)
    V = [v.co.copy() for v in ob.data.vertices]; y0 = min(v.y for v in V); y1 = max(v.y for v in V); L = float(A.get('len', 3.0)); k = L / (y1 - y0)
    # slimmed (2026-11-28, the user's playtest: "far too broad, it doesn't read as a katana"): past the guard the blade's width is drawn in
    # toward its cutting edge (the edge, its white line, stays where it was; the spine and its vents come in to meet it) and its thickness
    # toward its own middle, by slim (0.5: half), eased in over the blade's first few centimetres so the guard and its core are untouched
    SLIM = float(A.get('slim', 0.5))
    if SLIM < 0.999:
        NB = 80; fr = lambda y: (y - y0) / (y1 - y0); bins = [[] for _ in range(NB)]
        for v in V: bins[min(NB - 1, int(fr(v.y) * NB))].append(v)
        eZ = [min(v.z for v in b) if b else None for b in bins]; cX = [(min(v.x for v in b) + max(v.x for v in b)) / 2 if b else None for b in bins]
        def fill(a):  # (an empty bin takes its neighbours'; then a running median so one burr doesn't pull a slice)
            last = next(x for x in a if x is not None); a = [last := (x if x is not None else last) for x in a]
            return [sorted(a[max(0, i - 3):i + 4])[len(a[max(0, i - 3):i + 4]) // 2] for i in range(len(a))]
        eZ, cX = fill(eZ), fill(cX)
        def at(a, y): f = fr(y) * NB - 0.5; i = max(0, min(NB - 2, int(math.floor(f)))); u = max(0.0, min(1.0, f - i)); return a[i] + (a[i + 1] - a[i]) * u
        for v in ob.data.vertices:
            f = fr(v.co.y); w = max(0.0, min(1.0, (f - 0.27) / 0.06)); w = w * w * (3 - 2 * w)
            if w <= 0: continue
            s = 1 - (1 - SLIM) * w; ez, cx = at(eZ, v.co.y), at(cX, v.co.y)
            v.co.z = ez + (v.co.z - ez) * s; v.co.x = cx + (v.co.x - cx) * s
        ob.data.update(); V = [v.co.copy() for v in ob.data.vertices]
    # the grip: the middle of the wrapped handle, ~9% of the length from the pommel (the concept: 0.6 m grip and receiver of 3.2 m)
    gy = y0 + 0.09 * (y1 - y0); gz = np.median([v.z for v in V if abs(v.y - gy) < 0.01])
    for v in ob.data.vertices: v.co = Vector(((v.co.x) * k, (v.co.y - gy) * k, (v.co.z - gz) * k))
    # in our frame: +z the edge's way: the low z turned to +z (a half turn about y)
    for v in ob.data.vertices: v.co = Vector((-v.co.x, v.co.y, -v.co.z))
    ob.data.update(); V = [v.co.copy() for v in ob.data.vertices]
    # the luminous edge: a thin strip along the cutting edge, from the guard to the tip (the edge's lowest point at each slice of the blade)
    ys = [v.y for v in V]; ymin, ymax = min(ys), max(ys); guard = ymin + 0.27 * (ymax - ymin); pts = []
    for i in range(61):
        y = guard + (ymax - 0.01 - guard) * i / 60; sl = [v for v in V if abs(v.y - y) < 0.012 and abs(v.x) < 0.012]  # (on the blade's plane: an edge is thin, the spine's plates are not)
        if not sl: continue
        e = max(sl, key=lambda v: v.z); pts.append(Vector((0, y, e.z + 0.004)))
    # (smoothed: a slice's highest point is now and then a burr of the generated surface)
    zs = [p.z for p in pts]; pts = [Vector((0, p.y, sorted(zs[max(0, i - 3):i + 4])[len(zs[max(0, i - 3):i + 4]) // 2])) for i, p in enumerate(pts)]
    me = bpy.data.meshes.new('edge'); bm = bmesh.new(); prev = None; t = 0.006
    for p in pts:
        a = bm.verts.new(p + Vector((-t, 0, -0.014))); b = bm.verts.new(p + Vector((t, 0, -0.014))); c = bm.verts.new(p + Vector((t, 0, 0.002))); d = bm.verts.new(p + Vector((-t, 0, 0.002)))
        if prev:
            for q in range(4): bm.faces.new((prev[q], prev[(q + 1) % 4], (a, b, c, d)[(q + 1) % 4], (a, b, c, d)[q]))
        prev = (a, b, c, d)
    bm.to_mesh(me); bm.free(); eo = bpy.data.objects.new('edge', me); bpy.context.scene.collection.objects.link(eo)
    parts = [(ob, None, None), (eo, 0, 1.0)]
    grip = {'two': [0, -0.32, 0]}  # (the second hand's place on the long grip, toward the pommel)

elif KIND == 'bulkhead':
    # The concept (dev/refs/models-2026-11-26/weapons/clyde_bulkhead_concept.jpg): a slab 0.95 m wide and ~0.2 m thick, ~2.3 m overall,
    # three breach bores stacked in its front face, a guard plate with the core's ring, white shock rails along its top and bottom,
    # three diagonal vents, a tubular side-rail brace handle, a wrapped greatsword hilt with straps. Built in our frame (y the length).
    def box(name, c, s, cell, glow=0.0, bev=0.0, rot=(0, 0, 0)):
        bpy.ops.mesh.primitive_cube_add(size=1, location=c); o = bpy.context.active_object; o.name = name; o.scale = s; o.rotation_euler = rot; bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        if bev: m = o.modifiers.new('b', 'BEVEL'); m.width = bev; m.segments = 2; bpy.ops.object.modifier_apply(modifier='b')
        parts.append((o, cell, glow)); return o
    def cyl(name, c, r, d, rot, cell, glow=0.0, v=24):
        bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=d, location=c, rotation=rot); o = bpy.context.active_object; o.name = name; parts.append((o, cell, glow)); return o
    def torus(name, c, R, r, rot, cell, glow=0.0):
        bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=c, rotation=rot, major_segments=40, minor_segments=8); o = bpy.context.active_object; o.name = name; parts.append((o, cell, glow)); return o
    # (lengthened 2026-11-28, wave 5, the user's playtest: "seems a bit shorter than I thought": the slab 1.6 m → 2.23 m, so it towers over
    # Clyde's shoulder as the concept's blast-door greatsword does; slab= sets its far end)
    S0, S1, W, T = 0.42, float(A.get('slab', 2.65)), 0.95, 0.2  # (the slab from y 0.42 to S1: the guard's plate at its back end; width along z, thickness x)
    SL = S1 - S0; at = lambda f: S0 + f * SL  # (a place along the slab, as a share of it)
    zc = 0.0; RX = (0, math.pi / 2, 0); RY = (math.pi / 2, 0, 0)
    RAIL = (0.235, 0.8, 0.2)  # (the rail's bar: off the face, along the slab, toward its top edge)
    box('slab', (0, (S0 + S1) / 2, zc), (T, S1 - S0, W), 1, bev=0.025)
    # its plates and bolted bands (a layer of steel over the slab's faces, the bands across it)
    for sx in (1, -1):
        box('plate', (sx * (T / 2 + 0.008), (S0 + S1) / 2 + 0.05, zc), (0.016, S1 - S0 - 0.3, W - 0.14), 2, bev=0.006)
        for yb in (S0 + 0.22, at(0.52), S1 - 0.16): box('band', (sx * (T / 2 + 0.02), yb, zc), (0.02, 0.07, W - 0.02), 1, bev=0.006)
        for yb in (S0 + 0.22, at(0.52), S1 - 0.16):
            for zb in (-0.38, 0, 0.38): cyl('bolt', (sx * (T / 2 + 0.032), yb, zb), 0.014, 0.012, RX, 2, v=8)
        # three diagonal vents, white (the concept's ///)
        for i in range(3):
            box('vent', (sx * (T / 2 + 0.018), at(0.66) + i * 0.09, zc + 0.15), (0.012, 0.034, 0.24), 0, glow=1.0, rot=(math.radians(28), 0, 0))
        # the side-rail brace handle: a pipe off the slab's face, two posts and a bar, just past the guard and in the slab's upper half
        # (2026-11-28: where the off hand reaches it with the hilt in the other at the hip; 1.15 m up the slab no arm could, and the slab
        # was held off to one side like a suitcase)
        for yp in (RAIL[1] - 0.18, RAIL[1] + 0.18): cyl('post', (sx * (T / 2 + 0.07), yp, RAIL[2]), 0.022, 0.13, RX, 2)
        cyl('rail', (sx * (T / 2 + 0.135), RAIL[1], RAIL[2]), 0.024, 0.46, RY, 2)
    # the white shock rails along the top and bottom edges (+z the bores' and the cleave's way, -z the back)
    for sz in (1, -1): box('shock', (0, (S0 + S1) / 2 + 0.06, zc + sz * (W / 2 + 0.012)), (0.05, S1 - S0 - 0.35, 0.024), 0, glow=1.0)
    # the front face: three breach bores stacked across the width, each a dark barrel mouth with a steel lip
    BORES = (0.29, 0, -0.29)  # (top: the shock rail's side, +z; then the middle; then the bottom)
    for i, zb in enumerate(BORES):
        cyl('bore', (0, S1 + 0.02, zb), 0.125, 0.06, RY, 2); cyl('boreIn', (0, S1 + 0.055, zb), 0.098, 0.02, RY, 3)
        torus('boreLip', (0, S1 + 0.052, zb), 0.112, 0.016, RY, 1)
    # the guard plate: an octagonal block at the slab's back, the core's ring and its line in white
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.5, depth=0.32, location=(0, S0 - 0.02, zc), rotation=(math.pi / 2, math.pi / 8, 0)); g = bpy.context.active_object; g.scale = (0.62, 0.62, 1.0); bpy.ops.object.transform_apply(location=False, scale=True, rotation=True); parts.append((g, 1, 0.0))
    for sx in (1, -1):
        torus('core', (sx * 0.175, S0 - 0.02, zc + 0.08), 0.075, 0.011, RX, 0, glow=1.0)
        box('coreLine', (sx * 0.172, S0 - 0.02, zc - 0.12), (0.012, 0.018, 0.2), 0, glow=1.0)
    # the hilt: a long wrapped grip from the guard back, rings and a heavy pommel (the concept's greatsword hilt)
    cyl('hilt', (0, -0.05, zc), 0.035, 0.6, RY, 3, v=16)
    for yr in (-0.3, -0.12, 0.06, 0.2): cyl('ring', (0, yr, zc), 0.043, 0.03, RY, 2, v=16)
    cyl('pommel', (0, -0.4, zc), 0.06, 0.1, RY, 1, v=8)
    for i in range(2): box('strap', (0.04 * (1 - 2 * i), 0.12, zc - 0.16 - 0.05 * i), (0.008, 0.035, 0.32), 4)
    # the three barrel mouths (wave 5: the blast's fire leaves from them; js/rigwear.js RigWeapon.muzzles), each fired along +y
    muzzles = [[0, round(S1 + 0.07, 3), zb] for zb in BORES]
    grip = {'two': [0, -0.2, 0], 'rail': [RAIL[0], RAIL[1] - 0.12, RAIL[2]], 'railB': [-RAIL[0], RAIL[1] - 0.12, RAIL[2]]}  # (the second hand on the hilt behind the first; or on a side rail's bar near its back post (either face's: js/rigwear.js takes the nearer) for the ram, the blast and the heavy parry)

# ── one mesh: each part its UVs (its own picture, or a palette cell), its glow ──
img = None
for o, cell, gl in parts:
    for m in o.data.materials:
        for n in (m.node_tree.nodes if m and m.node_tree else []):
            if n.type == 'BSDF_PRINCIPLED' and n.inputs['Base Color'].links: img = n.inputs['Base Color'].links[0].from_node.image
TW, TH = (img.size[0], img.size[1]) if img else (448, 512)
src = np.zeros((TH, TW, 4), np.float32)
if img: px = np.empty(TW * TH * 4, np.float32); img.pixels.foreach_get(px); src = px.reshape(TH, TW, 4)
band, NC = palette_band(TH); pic = np.concatenate([src, band], axis=1); WW = TW + PAL_W
P, N, UV, G, IDX = [], [], [], [], []
for o, cell, gl in parts:
    bpy.context.view_layer.update(); M = o.matrix_world; R = M.to_3x3().inverted().transposed(); me = o.data; me.calc_loop_triangles() if hasattr(me, 'calc_loop_triangles') else None
    uvl = me.uv_layers.active.data if me.uv_layers.active else None
    lum = None
    for tri in me.loop_triangles:
        for li in tri.loops:
            v = me.vertices[me.loops[li].vertex_index]; p = M @ v.co; nn = (R @ (tri.normal if not tri.use_smooth else v.normal)).normalized()
            if cell is None and uvl: u, vv = uvl[li].uv; u = u * TW / WW
            else: u, vv = cell_uv(cell, NC, TW, TH)
            P.append(p); N.append(nn); UV.append((u, 1 - vv))
            if gl is not None: G.append(gl)
            else:  # (the model's own: where its picture is a white line (the vents, the ring) it may glow)
                x_ = min(TW - 1, max(0, int(uvl[li].uv[0] * TW))); y_ = min(TH - 1, max(0, int(uvl[li].uv[1] * TH))); c = src[y_, x_]; G.append(1.0 if c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1 > 0.55 else 0.0)
            IDX.append(len(P) - 1)
# (welded: the same place, normal and UV are one vertex)
key = {}; P2, N2, UV2, G2, I2 = [], [], [], [], []
for i in range(len(P)):
    kk = (round(P[i].x, 5), round(P[i].y, 5), round(P[i].z, 5), round(N[i].x, 2), round(N[i].y, 2), round(N[i].z, 2), round(UV[i][0], 4), round(UV[i][1], 4))
    j = key.get(kk)
    if j is None: j = key[kk] = len(P2); P2.append(P[i]); N2.append(N[i]); UV2.append(UV[i]); G2.append(G[i])
    I2.append(j)
nv, ni = len(P2), len(I2)
out = A['out']
with open(out + '.rig', 'wb') as f:
    f.write(b'CSR2'); f.write(struct.pack('<III', nv, ni, 1))
    f.write(struct.pack('<%df' % (nv * 3), *[c for p in P2 for c in (p.x, p.y, p.z)]))
    n8 = bytes(struct.pack('<%db' % (nv * 3), *[max(-127, min(127, round(c * 127))) for n in N2 for c in (n.x, n.y, n.z)])); f.write(n8 + b'\0' * ((4 - (nv * 3) % 4) % 4))
    f.write(struct.pack('<%df' % (nv * 2), *[c for u in UV2 for c in u]))
    f.write(bytes(nv * 4)); f.write(bytes([255, 0, 0, 0] * nv))
    f.write(bytes(round(g * 255) for g in G2) + b'\0' * ((4 - nv % 4) % 4))
    f.write(struct.pack('<%dI' % ni, *I2))
ys = [p.y for p in P2]
skel = {'kind': 'weapon', 'name': KIND, 'bones': [{'name': 'Weapon', 'parent': -1, 'head': [0, 0, 0], 'tail': [0, 1, 0], 'rest': [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]}],
        'length': round(max(ys) - min(ys), 3), 'tip': round(max(ys), 3), 'pommel': round(min(ys), 3), 'grip': grip, 'eyes': [], 'chains': []}
if muzzles: skel['muzzles'] = muzzles; skel['muzzleDir'] = [0, 1, 0]; skel['slab'] = [S0, S1, W]
json.dump(skel, open(out + '.rig.json', 'w'), indent=1)
# the picture (flipped for the game's flipY = false: row 0 the top)
o_img = bpy.data.images.new('w', WW, TH, alpha=False); o_img.pixels.foreach_set(pic.astype(np.float32).ravel()); o_img.filepath_raw = out + '.jpg'; o_img.file_format = 'JPEG'
o_img.save()
print('wrote', out, 'verts', nv, 'tris', ni // 3, 'length', skel['length'], 'glow verts', sum(1 for g in G2 if g > 0.5))

if A.get('test'):
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'
    sc.render.resolution_x = 1200; sc.render.resolution_y = 600
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = skel['length'] * 1.1; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    cy = (max(ys) + min(ys)) / 2
    for nm, loc, rot in [('side', (5, cy, 0), (math.pi / 2, 0, math.pi / 2)), ('top', (0, cy, 5), (0, 0, math.pi / 2)), ('front', (0, 5, 0), (math.pi / 2, 0, math.pi))]:
        co.location = loc; co.rotation_euler = rot; sc.render.filepath = A['test'] + '_' + nm + '.png'; bpy.ops.render.render(write_still=True)
