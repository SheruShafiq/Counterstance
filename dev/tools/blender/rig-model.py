# Dev-only (2026-11-26): a generated character model rigged for the game (the user: "extensively rig them first ... hopefully doing it once
# right will improve our future rigging work too"; the priest, young and baby Clyde and Vee will come through the same door). One skeleton
# for every human body: a pelvis, three spine bones, the neck and head, clavicles, upper arms and forearms with a twist bone each, hands with
# five three-bone fingers, thighs, shins, feet and toes, and the chains a model asks for (a ponytail). Its joints come from the model's own
# landmarks (a fit file, measured once per model on a grid render: dev/tools/blender/rig-look.py), the fingers found in the mesh itself;
# the skin weights from Blender's bone heat, every vertex it could not reach given its nearest weighted neighbour's. js/rigwear.js drives
# the bones from the game's rig (js/rig.js solveRig's joints), so the model moves with every pose, clip and IK the game already has.
#   blender --background --python dev/tools/blender/rig-model.py -- in=<model.glb> fit=<fit.json> out=<models/name> [tris=80000] [texsize=2048]
#     [glb=<preview.glb>: the rigged model as Blender has it] [test=<prefix>: renders of the weights and of test poses]
# fit.json (the model's own units and axes, as Blender imports it: z up, -y its front, +x its left): { height: metres from the sole to `top`,
#   sole, top (z), shoulder: [x, y, z], elbow, wrist, neck: [y, z] (the base of the neck, front to back and height), head: [y, z] (the skull's
#   middle), hip: [x, y, z] (a hip joint), knee, ankle, toe: [y, z] (the ball of the foot), chains: { name: { from: bone, pts: [[x, y, z], ...] } } }
# fit.edit (optional): { skirt: { top, bottom } (the generated hanging cloth taken away), flatten: [{ name, zmin, zmax, xmin, xmax }] (a
#   part not wanted smoothed into what it lies on), panels: { top, length (m), n, cols, rows, flare, jag, drapes: [{ angle, width, length }] }
#   (clean panels hung from the belt, pieces of their own) }
# fit.chains[name].zone (optional): [[min, max], ...] boxes (model units) of its parent's surface given to the chain; hold: [m, m] held to free from its root;
#   any: true (what lies in the boxes is the chain's whatever bone heat gave it: a ponytail long enough to hang past the shoulders, Vee's)
# fit.skirt (optional): { top, bottom (z: the belt, the lowest hem), n (chains round it, 8), seg (bones down each, 3), thin (m: a shell thinner is cloth) }
# writes <out>.rig (the mesh, its skin, how much each vertex may glow) and <out>.rig.json (the skeleton, the joints at rest, the build the game's rig takes from them),
# <out>.jpg (the base colour). The game's space: metres, y up, +z the front, x the figure's left, the sole at y = 0.
import bpy, bmesh, sys, json, struct, math
from mathutils import Vector, Matrix

A = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--') + 1:])
FIT = json.load(open(A['fit']))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=A['in'])
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in objs: o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
if len(objs) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# ── to metres, the sole at z = 0, the body's middle at x = y = 0 ──
k = FIT['height'] / (FIT['top'] - FIT['sole'])
ob.location = (0, 0, -FIT['sole'] * k); ob.scale = (k, k, k)
bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
L = lambda p: Vector((p[0] * k, p[1] * k, (p[2] - FIT['sole']) * k))
print('scale', round(k, 4))

# ── the fingers, found (on the full surface, before it is reduced): palm down, the thumb to the front, the four fingers side by side ──
V = [v.co.copy() for v in ob.data.vertices]
def fingers(sd):
    W = L(FIT['wrist']); W.x *= sd; wx = abs(W.x)
    H = [c for c in V if c.x * sd > wx + 0.005 and abs(c.z - W.z) < 0.12 and abs(c.y - W.y) < 0.15]
    tipx = max(abs(c.x) for c in H)
    # (the four fingers touch, a few mm apart at most: cut across them past the thumb's tip and the cut's width is shared out, a quarter each,
    # the index at the front; the gaps between them were too small to find them by)
    sc = wx + 0.8 * (tipx - wx); cut = [c for c in H if abs(abs(c.x) - sc) < 0.004]; y0 = min(c.y for c in cut); y1 = max(c.y for c in cut); bw = (y1 - y0) / 4
    base = wx + 0.47 * (tipx - wx)  # (the knuckles where a hand's proportions put them: 47% of the way from the wrist to the middle fingertip)
    out = {}
    for f, name in enumerate(['Index', 'Middle', 'Ring', 'Pinky']):
        a0 = y0 + f * bw; a1 = a0 + bw; m = 0.2 * bw
        P = [c for c in H if a0 + m <= c.y <= a1 - m and abs(c.x) > base - 0.02]
        tip = max(abs(c.x) for c in P); Lf = tip - base
        def at(s): sl = [c for c in P if abs(abs(c.x) - s) < 0.005] or P; return Vector((sd * s, sum(c.y for c in sl) / len(sl), sum(c.z for c in sl) / len(sl)))
        out[name] = [at(base), at(base + 0.45 * Lf), at(base + 0.74 * Lf), at(tip - 0.004)]
    # the thumb: what is in front of the index finger; its tip the furthest of it out, its root near the wrist
    T = [c for c in H if c.y < y0 - 0.004 and abs(c.x) < sc]
    if len(T) < 20: raise SystemExit('thumb: nothing in front of the index finger')
    tt = max(T, key=lambda c: abs(c.x)); root = Vector((sd * (wx + 0.02), W.y - 0.01, W.z - 0.01))
    def tat(f): g = root.lerp(tt, f); near = sorted(T, key=lambda c: (c - g).length)[:40]; return sum(near, Vector()) / len(near)
    out['Thumb'] = [root, tat(0.35), tat(0.68), tt.copy()]
    print('hand', 'left' if sd > 0 else 'right', 'tips', round(tipx, 3), 'width', round(y1 - y0, 3), {n: [tuple(round(x, 3) for x in p) for p in c] for n, c in out.items()})
    return out
FING = {1: fingers(1), -1: fingers(-1)}

# ── welded (a glTF splits its vertices along its UVs' seams), reduced, its UVs kept ──
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
n0 = len(ob.data.polygons); mod = ob.modifiers.new('dec', 'DECIMATE'); mod.decimate_type = 'COLLAPSE'; mod.ratio = min(1.0, int(A.get('tris', 80000)) / n0); mod.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier='dec'); me = ob.data
for p in me.polygons: p.use_smooth = True
print('reduced', n0, '->', len(me.polygons), 'verts', len(me.vertices))



# ── the model edited (fit.edit; the user, 2026-11-26: "Meshy generate our models, which you can use as base and then edit and tweak them in
# blender ... removing the sash, the arm band, redoing the hair and cloth in a way that works proper"): what is not wanted taken away, and
# what hangs rebuilt as clean pieces of its own ──
ED = FIT.get('edit') or {}
if ED:
    import numpy as np
    from mathutils import kdtree
    from mathutils.bvhtree import BVHTree
    img0 = None
    for m in ob.data.materials:
        for n in (m.node_tree.nodes if m and m.node_tree else []):
            if n.type == 'BSDF_PRINCIPLED' and n.inputs['Base Color'].links: img0 = n.inputs['Base Color'].links[0].from_node.image
    TW0, TH0 = img0.size; PX0 = np.empty(TW0 * TH0 * 4, dtype=np.float32); img0.pixels.foreach_get(PX0); PX0 = PX0.reshape(TH0, TW0, 4)
    LUM0 = PX0[:, :, 0] * 0.3 + PX0[:, :, 1] * 0.6 + PX0[:, :, 2] * 0.1
    def lum0(u, v): return float(LUM0[min(TH0 - 1, max(0, int(v * TH0))), min(TW0 - 1, max(0, int(u * TW0)))])
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table(); uvL = bm.loops.layers.uv.active
    VL = np.zeros(len(bm.verts)); VC = np.zeros(len(bm.verts))
    for f in bm.faces:
        for l in f.loops: VL[l.vert.index] += lum0(*l[uvL].uv); VC[l.vert.index] += 1
    VL /= np.maximum(VC, 1)
    LL = bm.verts.layers.float.new('lum')
    for v in bm.verts: v[LL] = VL[v.index]
    M = lambda z: (z - FIT['sole']) * k  # (a height in the model's units, in metres)
    # (1) the hanging cloth taken away: what is a thin shell between the belt and the hem (a ray in from it meets its own back within a few
    # cm, or nothing: open cloth), not the trousers (a tube with a leg in it); then what is left of it in small pieces
    SKE = ED.get('skirt')
    if SKE:
        top = M(SKE['top']); bot = M(SKE['bottom']); bvh = BVHTree.FromBMesh(bm)
        thin = np.zeros(len(bm.verts), dtype=bool)
        for v in bm.verts:
            if bot - 0.05 < v.co.z < top - 0.02:
                hit = bvh.ray_cast(v.co - v.normal * 0.002, -v.normal, 0.5); thin[v.index] = hit[0] is None or hit[3] < SKE.get('thin', 0.035)
        gone = [f for f in bm.faces if sum(thin[v.index] for v in f.verts) >= 2 and f.calc_center_median().z < top - 0.03]
        bmesh.ops.delete(bm, geom=gone, context='FACES')
        # (what was left hanging of it: pieces cut off from the body by the deletion, small)
        bm.faces.ensure_lookup_table(); seen = set(); small = []
        for f0 in bm.faces:
            if f0.index in seen: continue
            st = [f0]; seen.add(f0.index); isl = []
            while st:
                f = st.pop(); isl.append(f)
                for e in f.edges:
                    for g in e.link_faces:
                        if g.index not in seen: seen.add(g.index); st.append(g)
            if len(isl) < 400: small += isl
        bmesh.ops.delete(bm, geom=small, context='FACES')
        print('edit: hanging cloth taken away', len(gone), 'faces,', len(small), 'in loose pieces')
    # (2) a part not wanted, smoothed into what it lies on (its broad white in a region: the sash, the arm bands): its vertices drawn many
    # times to their neighbours' middle, its edge held, so it settles as a membrane on the body's line under it
    bm.verts.ensure_lookup_table(); VL = np.array([v[LL] for v in bm.verts])  # (its brightness, kept through the deletion)
    for R in ED.get('flatten', []):
        z0 = M(R['zmin']); z1 = M(R['zmax']); x0 = R.get('xmin', 0) * k; x1 = R.get('xmax', 9) * k
        reg = set(v.index for v in bm.verts if z0 <= v.co.z <= z1 and x0 <= abs(v.co.x) <= x1 and VL[v.index] > 0.55)
        # (broad white only: a vertex most of whose 4 cm round is white; a glowing line stays)
        kd = kdtree.KDTree(len(bm.verts))
        for v in bm.verts: kd.insert(v.co, v.index)
        kd.balance()
        reg = set(i for i in reg if np.mean([VL[j] > 0.55 for _, j, _ in kd.find_range(bm.verts[i].co, 0.04)]) > 0.35)
        grow = set(reg)
        for i in reg:
            for e in bm.verts[i].link_edges: grow.add(e.other_vert(bm.verts[i]).index)
        inner = [bm.verts[i] for i in reg if all(e.other_vert(bm.verts[i]).index in grow for e in bm.verts[i].link_edges)]
        for it in range(R.get('iterations', 60)):
            new = {v.index: sum((e.other_vert(v).co for e in v.link_edges), Vector()) / max(1, len(v.link_edges)) for v in inner}
            for v in inner: v.co = v.co.lerp(new[v.index], 0.6)
        print('edit: flattened', R.get('name', ''), len(inner), 'vertices')
    # (2b) fit.edit.cut (2026-11-28): a part taken away wholly, by where it lies (model units): outside an inflated skull above a height
    # (skull: { c: [y, z], r: [x, y, z], zmin }), or in a box ({ min, max }) less its keep boxes; then every piece cut loose from the body.
    # Vee's generated ponytail (one fused surface with her head, sleeve and hips; rigged as it was it stood behind her shoulder as a rigid
    # bracket) goes, to be built again clean (fit.edit.ponytail)
    CUT = ED.get('cut')
    if CUT:
        km = lambda c: Vector((c.x / k, c.y / k, c.z / k + FIT['sole']))  # (metres back to the model's units)
        inb = lambda m, b: all(b['min'][i] <= m[i] <= b['max'][i] for i in range(3))
        SKL = CUT.get('skull')
        def gone_(c):
            m = km(c)
            if SKL:
                d = m - Vector((0, SKL['c'][0], SKL['c'][1])); r = SKL['r']
                if m.z > SKL['zmin'] and (d.x / r[0]) ** 2 + (d.y / r[1]) ** 2 + (d.z / r[2]) ** 2 > 1: return True
            return any(inb(m, b) and not any(inb(m, q) for q in b.get('keep', [])) for b in CUT.get('boxes', []))
        flag = [gone_(v.co) for v in bm.verts]
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if any(flag[v.index] for v in f.verts)], context='FACES')
        bm.faces.ensure_lookup_table(); seen = set(); isl = []
        for f0 in bm.faces:
            if f0.index in seen: continue
            st = [f0]; seen.add(f0.index); I_ = []
            while st:
                f = st.pop(); I_.append(f)
                for e in f.edges:
                    for g in e.link_faces:
                        if g.index not in seen: seen.add(g.index); st.append(g)
            isl.append(I_)
        isl.sort(key=len, reverse=True); loose = [f for I_ in isl[1:] for f in I_]; bmesh.ops.delete(bm, geom=loose, context='FACES')
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        print('edit: cut', sum(flag), 'vertices,', len(loose), 'faces in loose pieces; faces now', len(bm.faces))
    bm.to_mesh(me); bm.free(); me.update()
    # (3) clean panels hung from the belt, each its own piece (never one surface with the body: a lifted thigh pushes a whole panel), clear
    # of the body under it at every height, flared toward the hem; coloured from the model's own cloth (a texel of it: dark, or the drapes' white)
    PN = ED.get('panels')
    if PN:
        from mathutils import kdtree as _kd
        top = M(PN['top']); L_ = PN['length'] * 1.0; N_ = PN.get('n', 8); cols = PN.get('cols', 6); rows = PN.get('rows', 10)
        body = [v.co.copy() for v in me.vertices if top - L_ - 0.05 < v.co.z < top + 0.02]
        def rad(th, z, dz=0.04, dth=0.22):  # (how far out the body reaches at this angle and height: the panel must hang outside it)
            r = 0.0
            for c in body:
                if abs(c.z - z) > dz: continue
                a = math.atan2(c.x, -c.y); d = math.atan2(math.sin(a - th), math.cos(a - th))
                if abs(d) < dth: r = max(r, math.hypot(c.x, c.y))
            return r
        uvl0 = me.uv_layers.active.data
        def texel(pred):  # (the uv of a corner of the model whose own colour pred accepts: the panels wear it)
            for p in me.polygons:
                for li in p.loop_indices:
                    u = uvl0[li].uv
                    if pred(lum0(u[0], u[1]), me.vertices[me.loops[li].vertex_index].co): return (u[0], u[1])
            return (0.5, 0.5)
        dark = texel(lambda L, c: L < 0.06 and top - 0.3 < c.z < top and abs(c.x) < 0.25)
        light = texel(lambda L, c: L > 0.85 and top - 0.3 < c.z < top and abs(c.x) < 0.3)
        # (the radius, at each panel's middle and over its width, from the top down: never in toward the body as it goes down)
        pieces = []
        specs = [(i * 2 * math.pi / N_, 2 * math.pi / N_ * 0.62, L_, dark, 0.025) for i in range(N_)] + [(d['angle'] * math.pi / 180, d['width'], d['length'], light, 0.04) for d in PN.get('drapes', [])]
        for th, half, Ln, uv_, gap in specs:
            prof = []; rr = 0
            for rI in range(rows + 1):
                z = top - Ln * rI / rows; rr = max(rr, max(rad(th + d, z) for d in (-half, 0, half)) + gap); prof.append((z, rr + PN.get('flare', 0.06) * (rI / rows) ** 1.5))
            vs = []; fs = []
            for rI, (z, r) in enumerate(prof):
                for cI in range(cols + 1):
                    a = th - half + 2 * half * cI / cols; jag = 0.0 if rI < rows else PN.get('jag', 0.02) * math.sin(cI * 2.3 + th * 5)
                    vs.append(Vector((math.sin(a) * r, -math.cos(a) * r, z + jag)))
            for rI in range(rows):
                for cI in range(cols):
                    a = rI * (cols + 1) + cI; fs.append((a, a + 1, a + cols + 2, a + cols + 1))
            pm = bpy.data.meshes.new('panel'); pm.from_pydata(vs, [], fs); pm.update(); uvp = pm.uv_layers.new()
            for l in uvp.data: l.uv = uv_
            for p in pm.polygons: p.use_smooth = True
            if ob.data.materials: pm.materials.append(ob.data.materials[0])
            po = bpy.data.objects.new('panel', pm); bpy.context.scene.collection.objects.link(po); pieces.append(po)
        # (one mesh again, the panels pieces of their own in it; a mark on their vertices: the cloth the skirt's chains carry)
        a0 = me.attributes.get('cloth') or me.attributes.new('cloth', 'FLOAT', 'POINT')
        for po in pieces: (po.data.attributes.get('cloth') or po.data.attributes.new('cloth', 'FLOAT', 'POINT')).data.foreach_set('value', [1.0] * len(po.data.vertices))
        bpy.ops.object.select_all(action='DESELECT')
        for po in pieces: po.select_set(True)
        ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.join(); me = ob.data
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT'); me = ob.data  # (triangles: the file is written three corners a face; the panels' quads misaligned every index after them)
        print('edit: panels', len(pieces), 'vertices now', len(me.vertices))
    # (4) fit.edit.ponytail (2026-11-28): a ponytail built clean on its chain's own line (fit.chains[chain].pts, a smooth curve through them):
    # blades of hair, each a flat tapered diamond, fanned round the line from the tie, spreading as they fall and ending at lengths of their
    # own, and a crown of short spikes flared up and back from the tie (the close target's spray). Each vertex carries its place along the
    # line (pony: 0 at the tie, 1 at the chain's end), so its weights are the chain's by where it lies (below), and nothing of the head's
    PT = ED.get('ponytail')
    if PT:
        import random as _rnd
        _rnd.seed(PT.get('seed', 5)); cn_ = PT.get('chain', 'Tail'); C0 = [L(p) for p in FIT['chains'][cn_]['pts']]
        Cs = []
        for i in range(len(C0) - 1):  # (Catmull-Rom through the chain's points)
            p0 = C0[max(0, i - 1)]; p1 = C0[i]; p2 = C0[i + 1]; p3 = C0[min(len(C0) - 1, i + 2)]
            for s in range(16):
                t = s / 16; Cs.append(0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t))
        Cs.append(C0[-1]); acc = [0.0]
        for i in range(1, len(Cs)): acc.append(acc[-1] + (Cs[i] - Cs[i - 1]).length)
        LT = acc[-1]
        # (frames carried along it without twist: N starts toward the back of the head, B = T x N)
        Tg = [(Cs[min(i + 1, len(Cs) - 1)] - Cs[max(i - 1, 0)]).normalized() for i in range(len(Cs))]; Nf = []; n_ = Vector((0, 1, 0))
        for i, t_ in enumerate(Tg):
            n_ = (n_ - t_ * n_.dot(t_)); n_ = n_.normalized() if n_.length > 1e-6 else t_.orthogonal().normalized(); Nf.append(n_.copy())
        def at(u):
            d = max(0.0, min(1.0, u)) * LT; i = 0
            while i < len(Cs) - 2 and acc[i + 1] < d: i += 1
            f = (d - acc[i]) / max(1e-9, acc[i + 1] - acc[i]); T_ = Tg[i].lerp(Tg[i + 1], f).normalized(); N_ = Nf[i].lerp(Nf[i + 1], f); N_ = (N_ - T_ * N_.dot(T_)).normalized()
            return Cs[i].lerp(Cs[i + 1], f), T_, N_, T_.cross(N_)
        uvk = me.uv_layers.active.data; black = None
        HZ = (FIT['head'][1] - FIT['sole']) * k
        for p in me.polygons:
            if p.center.z > HZ:
                u_ = uvk[p.loop_indices[0]].uv
                if lum0(u_[0], u_[1]) < 0.03: black = (u_[0], u_[1]); break
        black = black or (0.5, 0.5)
        VS, FS, TT = [], [], []
        def blade(pts_, ts_, rdirs, w0, th0):  # (a strand: a diamond section down its points, closed at the root, a point at the tip)
            b0 = len(VS); n = len(pts_)
            for j, (c, r) in enumerate(zip(pts_, rdirs)):
                tg = (pts_[min(j + 1, n - 1)] - pts_[max(j - 1, 0)]).normalized(); wd = tg.cross(r).normalized(); s_ = (1 - j / (n - 1)) ** 0.85 if j < n - 1 else 0
                w = w0 * max(s_, 0.0); th = th0 * max(s_, 0.0)
                if j == n - 1: VS.append(c); TT.append(ts_[j]); break
                for q in (c + wd * w, c + r * th, c - wd * w, c - r * th): VS.append(q); TT.append(ts_[j])
            for j in range(n - 2):
                a = b0 + 4 * j; b = a + 4
                for q in range(4): FS.append((a + q, a + (q + 1) % 4, b + (q + 1) % 4, b + q))
            a = b0 + 4 * (n - 2); tip = b0 + 4 * (n - 1)
            for q in range(4): FS.append((a + q, a + (q + 1) % 4, tip))
            FS.append((b0 + 3, b0 + 2, b0 + 1, b0))
        NSd = PT.get('n', 14); seg = PT.get('seg', 14); R0 = PT.get('r0', 0.018); RM = PT.get('spread', 0.075); W0 = PT.get('w', 0.05); TH = PT.get('th', 0.35)
        for i in range(NSd):
            a = 2 * math.pi * i / NSd + _rnd.uniform(-0.25, 0.25); lf = 1.0 if i % 3 == 0 else _rnd.uniform(0.62, 0.95); twist = _rnd.uniform(-0.4, 0.4); rs = _rnd.uniform(0.8, 1.15); pts_, ts_, rd = [], [], []
            for j in range(seg + 1):
                uL = j / seg; u = uL * lf; c, T_, N_, B_ = at(u); aa = a + twist * u; r = R0 + RM * min(1.0, u / 0.3) ** 0.7 * (1 - 0.3 * u) * rs
                rdir = (N_ * math.cos(aa) + B_ * math.sin(aa)).normalized(); pts_.append(c + rdir * r); ts_.append(u); rd.append(rdir)
            blade(pts_, ts_, rd, W0 * _rnd.uniform(0.8, 1.15), W0 * TH)
        c0, T0_, N0_, B0_ = at(0.0); up = Vector((0, 0, 1))
        for i in range(PT.get('crown', 6)):  # (the crown: short spikes flared up, back and out from the tie)
            a = math.pi * (0.15 + 0.7 * i / max(1, PT.get('crown', 6) - 1)) + _rnd.uniform(-0.15, 0.15); Lc = _rnd.uniform(*PT.get('crownLen', [0.12, 0.22]))
            d = (T0_ * 0.6 + (N0_ * math.cos(a) + B0_ * math.sin(a)) * 0.9 + up * 0.5).normalized(); pts_, ts_, rd = [], [], []
            for j in range(7):
                s = j / 6; c = c0 + d * (Lc * s) + up * (0.03 * math.sin(math.pi * s)) - T0_ * 0.0; pts_.append(c); ts_.append(min(0.2, Lc * s / LT)); rd.append((d.cross(up).cross(d)).normalized() if abs(d.dot(up)) < 0.99 else N0_)
            blade(pts_, ts_, rd, W0 * 0.75, W0 * TH * 0.8)
        pmh = bpy.data.meshes.new('pony'); pmh.from_pydata(VS, [], FS); pmh.update(); uvp = pmh.uv_layers.new()
        for l in uvp.data: l.uv = black
        for p in pmh.polygons: p.use_smooth = True
        if ob.data.materials: pmh.materials.append(ob.data.materials[0])
        for nm_ in ('pony', 'ponyOn'): (me.attributes.get(nm_) or me.attributes.new(nm_, 'FLOAT', 'POINT'))
        pmh.attributes.new('pony', 'FLOAT', 'POINT').data.foreach_set('value', TT); pmh.attributes.new('ponyOn', 'FLOAT', 'POINT').data.foreach_set('value', [1.0] * len(VS))
        po = bpy.data.objects.new('pony', pmh); bpy.context.scene.collection.objects.link(po)
        bpy.ops.object.select_all(action='DESELECT'); po.select_set(True); ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.join(); me = ob.data
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT'); me = ob.data
        print('edit: ponytail', NSd, 'strands and', PT.get('crown', 6), 'crown spikes,', len(FS), 'faces, length', round(LT, 3), 'm; faces now', len(me.polygons))

# ── the skeleton at rest ──
sh = L(FIT['shoulder']); el = L(FIT['elbow']); wr = L(FIT['wrist']); hp = L(FIT['hip']); kn = L(FIT['knee']); an = L(FIT['ankle'])
neckY, neckZ = FIT['neck']; headY, headZ = FIT['head']
NECK = L([0, neckY, neckZ]); HEAD = L([0, headY, headZ]); TOE = FIT['toe']
HIP = Vector((0, hp.y, hp.z + 0.04))  # (the game's hip: 4 cm over the hip joints)
def mir(v, sd): return Vector((abs(v.x) * sd, v.y, v.z))  # (a landmark on the figure's side sd: +1 its left, -1 its right)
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
bone('Neck', NECK, NECK.lerp(HEAD, 0.55), 'Chest', True, FWD); bone('Head', NECK.lerp(HEAD, 0.55), HEAD + (HEAD - NECK).normalized() * 0.12, 'Neck', True, FWD)
for sd, S in ((1, 'L'), (-1, 'R')):
    S0 = mir(sh, sd); E0 = mir(el, sd); W0 = mir(wr, sd); cl0 = Vector((sd * 0.035, NECK.y + 0.01, S0.z + 0.01))
    bone('Clavicle' + S, cl0, S0, 'Chest', False, UP)
    bone('UpperArm' + S, S0, S0.lerp(E0, 0.5), 'Clavicle' + S, True, UP); bone('UpperArmTwist' + S, S0.lerp(E0, 0.5), E0, 'UpperArm' + S, True, UP)
    bone('ForeArm' + S, E0, E0.lerp(W0, 0.5), 'UpperArmTwist' + S, True, UP); bone('ForeArmTwist' + S, E0.lerp(W0, 0.5), W0, 'ForeArm' + S, True, UP)
    F = FING[sd]; kn0 = sum((F[n][0] for n in ('Index', 'Middle', 'Ring', 'Pinky')), Vector()) / 4
    bone('Hand' + S, W0, kn0, 'ForeArmTwist' + S, True, UP)
    for n, c in F.items():
        for j in range(3): bone(n + str(j + 1) + S, c[j], c[j + 1], ('Hand' + S) if j == 0 else (n + str(j) + S), j > 0, UP if n != 'Thumb' else FWD)
    H0 = mir(hp, sd); K0 = mir(kn, sd); A0 = mir(an, sd); T0 = Vector((A0.x, TOE[0] * k, (TOE[1] - FIT['sole']) * k)); T1 = Vector((A0.x, T0.y - 0.06, T0.z))
    bone('UpLeg' + S, H0, K0, 'Hips', False, FWD); bone('Leg' + S, K0, A0, 'UpLeg' + S, True, FWD)
    bone('Foot' + S, A0, T0, 'Leg' + S, True, UP); bone('Toe' + S, T0, T1, 'Foot' + S, True, UP)
for cn, C in (FIT.get('chains') or {}).items():
    pts = [L(p) for p in C['pts']]; par = C['from']
    for j in range(len(pts) - 1): par = bone(cn + str(j + 1), pts[j], pts[j + 1], par, j > 0, FWD).name
bpy.ops.object.mode_set(mode='OBJECT')
print('bones', len(arm.bones))

# ── the skin: bone heat; the vertices it could not reach (a generated model is one fused surface of many shells) given their nearest
# weighted neighbour's, across the surface first, then through space ──
ob.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
me = ob.data; G = {g.index: g.name for g in ob.vertex_groups}
def wts(v): return [(g.group, g.weight) for g in v.groups if g.weight > 1e-4]
empty = [v.index for v in me.vertices if not wts(v)]
print('heat: vertices with no weight', len(empty), 'of', len(me.vertices))
if empty:
    from mathutils import kdtree
    full = [v.index for v in me.vertices if wts(v)]; kd = kdtree.KDTree(len(full))
    for i in full: kd.insert(me.vertices[i].co, i)
    kd.balance()
    for i in empty:
        _, j, _ = kd.find(me.vertices[i].co)
        for g, w in wts(me.vertices[j]): ob.vertex_groups[g].add([i], w, 'REPLACE')
# (four at most, summing to one)
bpy.context.view_layer.objects.active = ob
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)

# ── the cloth cut free: what is a thin shell between the belt and the hem (a ray in from it meets its own back within a few cm, or nothing:
# open cloth) is told from the trousers (a tube with a leg in it), and wherever the two are one surface below the belt the surface is cut, so
# a panel can follow its chains and the trousers their legs with nothing stretched between them (a generated model's panels are fused to
# the trousers at their hems: weighted across, they tore into spikes; faded across, the legs carried half the drape and it shredded) ──
import numpy as np
from mathutils import kdtree
from mathutils.bvhtree import BVHTree
SK = FIT.get('skirt'); NCUT = 0
if SK and not (FIT.get('edit') or {}).get('panels'):  # (rebuilt panels are pieces of their own already)
    top = (SK['top'] - FIT['sole']) * k; bot = (SK['bottom'] - FIT['sole']) * k
    nV0 = len(me.vertices); bvh = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get()); c0 = np.zeros(nV0)
    KD0 = kdtree.KDTree(nV0)
    for v in me.vertices: KD0.insert(v.co, v.index)
    KD0.balance()
    for v in me.vertices:
        if not (bot - 0.05 < v.co.z < top): continue
        hit = bvh.ray_cast(v.co - v.normal * 0.002, -v.normal, 0.5)
        c0[v.index] = 1.0 if hit[0] is None or hit[3] < SK.get('thin', 0.035) else 0.0
    cv0 = np.array([float(np.mean(c0[[i for _, i, _ in KD0.find_range(v.co, 0.025)]])) > 0.5 for v in me.vertices])  # (a vote within 2.5 cm: no speckle)
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    geo = [sum(cv0[v.index] for v in f.verts) >= 2 for f in bm.faces]; low = [f.calc_center_median().z < top - 0.1 for f in bm.faces]
    cut_ = [e for e in bm.edges if len(e.link_faces) == 2 and geo[e.link_faces[0].index] != geo[e.link_faces[1].index] and low[e.link_faces[0].index] and low[e.link_faces[1].index]]
    NCUT = len(cut_); bmesh.ops.split_edges(bm, edges=cut_)
    lay = bm.verts.layers.float.new('cloth')
    # (a cloth piece too small to be a panel, cut from a trouser's hem, stays with the legs: on the chains it floated by the shins)
    bm.faces.ensure_lookup_table(); seenf = set()
    for f0 in bm.faces:
        if not geo[f0.index] or f0.index in seenf: continue
        st = [f0]; seenf.add(f0.index); isl = []
        while st:
            f = st.pop(); isl.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if geo[g.index] and g.index not in seenf: seenf.add(g.index); st.append(g)
        if len(isl) < SK.get('minFaces', 40): continue
        for f in isl:
            for v in f.verts: v[lay] = 1.0
    bm.to_mesh(me); bm.free(); me.update()
    print('cloth cut free along', NCUT, 'edges; vertices now', len(me.vertices))

# ── the picture, read: the base colour's brightness where each corner of the surface takes it ──
import numpy as np
from mathutils import kdtree
from mathutils.bvhtree import BVHTree
img = None
for m in ob.data.materials:
    for n in (m.node_tree.nodes if m and m.node_tree else []):
        if n.type == 'BSDF_PRINCIPLED' and n.inputs['Base Color'].links: img = n.inputs['Base Color'].links[0].from_node.image
TW, TH = img.size; PX = np.empty(TW * TH * 4, dtype=np.float32); img.pixels.foreach_get(PX); PX = PX.reshape(TH, TW, 4)
LUM = PX[:, :, 0] * 0.3 + PX[:, :, 1] * 0.6 + PX[:, :, 2] * 0.1  # (rows from the bottom, as Blender keeps them: v up)
def lum_uv(u, v): return float(LUM[min(TH - 1, max(0, int(v * TH))), min(TW - 1, max(0, int(u * TW)))])
uvl = me.uv_layers.active.data; nV = len(me.vertices); vl = np.zeros(nV); vc = np.zeros(nV)
for p in me.polygons:
    for li in p.loop_indices: vi = me.loops[li].vertex_index; vl[vi] += lum_uv(*uvl[li].uv); vc[vi] += 1
vl /= np.maximum(vc, 1)
KD = kdtree.KDTree(nV)
for v in me.vertices: KD.insert(v.co, v.index)
KD.balance()
# the glowing lines: bright where the surface round it is dark (a line drawn on black cloth); the sash and the wraps, white over their whole
# breadth, stay as they are painted
GLOW = np.zeros(nV); FRV = np.zeros(nV)
for v in me.vertices:
    near = [i for _, i, _ in KD.find_range(v.co, 0.06)]; fr = float(np.mean(vl[near] > 0.6)) if near else 0; FRV[v.index] = fr
    GLOW[v.index] = 1 - min(1, max(0, (fr - 0.12) / 0.1))  # (a thin stroke within 6 cm: at 4 cm the edges of the sash glowed, a white collar behind his head)
print('glow: vertices that may glow', int((GLOW > 0.5).sum()), 'of', nV)

# ── the eyes: what is bright on the front of the head, near the middle of the face, each side its own ──
EYES = []
hc = HEAD
def top_bone(v):
    ws = [(g.group, g.weight) for g in v.groups if g.weight > 1e-4]
    return ob.vertex_groups[max(ws, key=lambda e: e[1])[0]].name if ws else ''
headV = set(v.index for v in me.vertices if top_bone(v) == 'Head')
pts = []
for p in me.polygons:
    vs = list(p.vertices)
    if not all(i in headV for i in vs) or p.normal.y > -0.35: continue
    lo = list(p.loop_indices); A_, B_, C_ = [me.vertices[i].co for i in vs[:3]]; ua, ub, uc = [uvl[li].uv for li in lo[:3]]
    for a in range(7):
        for b in range(7 - a):
            wa, wb = a / 6, b / 6; wc = 1 - wa - wb; c = A_ * wa + B_ * wb + C_ * wc
            if abs(c.x) > 0.075 or abs(c.z - hc.z) > 0.07 or c.y > hc.y - 0.02: continue
            if lum_uv(ua[0] * wa + ub[0] * wb + uc[0] * wc, ua[1] * wa + ub[1] * wb + uc[1] * wc) > 0.6: pts.append(c)
# (on each side what is bright in a window at the eyes' height (the fit's `eyes`: [half-width out, height under the skull's middle, half
# its height]), inside the white locks that frame his face; grouped into blobs these touched the eyes)
EW = FIT.get('eyes', [0.05, 0.015, 0.022])
for sd in (1, -1):
    q = [c for c in pts if 0.006 < c.x * sd < EW[0] and abs(c.z - (hc.z - EW[1])) < EW[2]]
    if len(q) < 8: print('eyes: none found on side', sd); continue
    m = sum(q, Vector()) / len(q); xs = sorted(abs(c.x - m.x) for c in q); zs = sorted(abs(c.z - m.z) for c in q)
    EYES.append({'c': [round(x, 4) for x in (m.x, m.z, -m.y)], 'r': [round(xs[int(len(q) * 0.9)], 4), round(zs[int(len(q) * 0.9)], 4)]})
print('eyes', EYES)
# (the lines are the body's: the head and its hair glow nowhere, their white strokes a lock of hair, not a line; and a white lock left
# in the picture by the generator (a rim light painted into it) put dark, the eyes kept)
EB = [Vector((e['c'][0], -e['c'][2], e['c'][1])) for e in EYES]; dk = 0
for v in me.vertices:
    tb = top_bone(v)
    if tb in ('Head', 'Neck') or tb.startswith('Tail'): GLOW[v.index] = 0
# (fit.noGlow: [{ name, ymin, ymax (metres up from the sole), xmax (m out from the middle), bones }]: regions that never glow, whatever their
# strokes: Clyde's throat and collar, 2026-11-28, a thin white stroke there glowed as a white spot under his chin; dev/tools/rig-glow.mjs cuts
# the same regions from a built .rig without a rebuild)
for zn in FIT.get('noGlow', []):
    for v in me.vertices:
        if zn.get('ymin', -9) <= v.co.z <= zn.get('ymax', 9) and abs(v.co.x) <= zn.get('xmax', 9) and (not zn.get('bones') or top_bone(v) in zn['bones']): GLOW[v.index] = 0
def paint_dark(p, thr, k_=0.15):  # (the texels inside a face's own triangle brighter than thr, darkened: a box round it darkened blocks)
    us = [uvl[li].uv for li in p.loop_indices]
    if len(us) != 3: return 0
    P2 = np.array([[u[0] * TW, u[1] * TH] for u in us]); x0 = max(0, int(P2[:, 0].min()) - 1); x1 = min(TW, int(P2[:, 0].max()) + 2); y0 = max(0, int(P2[:, 1].min()) - 1); y1 = min(TH, int(P2[:, 1].max()) + 2)
    if x1 <= x0 or y1 <= y0: return 0
    gy, gx = np.mgrid[y0:y1, x0:x1] + 0.5; (ax, ay), (bx, by), (cx_, cy_) = P2; den = (by - cy_) * (ax - cx_) + (cx_ - bx) * (ay - cy_)
    if abs(den) < 1e-9: return 0
    l1 = ((by - cy_) * (gx - cx_) + (cx_ - bx) * (gy - cy_)) / den; l2 = ((cy_ - ay) * (gx - cx_) + (ax - cx_) * (gy - cy_)) / den; ins = (l1 >= -0.03) & (l2 >= -0.03) & (1 - l1 - l2 >= -0.03)
    blk = PX[y0:y1, x0:x1]; lm = blk[:, :, 0] * 0.3 + blk[:, :, 1] * 0.6 + blk[:, :, 2] * 0.1; msk = ins & (lm > thr)
    if msk.any(): blk[msk, 0:3] = blk[msk, 0:3] * k_
    return int(msk.sum())
if FIT.get('darkenHair', True):
    for p in me.polygons:
        if not all(top_bone(me.vertices[i]) == 'Head' or top_bone(me.vertices[i]).startswith('Tail') for i in p.vertices): continue
        if any((p.center - e).length < 0.02 for e in EB): continue  # (the eyes themselves kept: the locks lie 2.5 cm from them)
        dk += paint_dark(p, 0.62)
    print('hair: texels darkened', dk)
# (fit.paintOut: what the user wants gone from the design (a sash), painted to the black of what it lies on: [{ zmin, zmax, xmin, xmax (model units: a region
# across the body, the eyes spared), bones (optional prefixes), narrow (the thin white instead of the broad), cloth (the hanging cloth's alone) }]; only broad white (most of its 6 cm round white), so a glowing line through it stays; the shape stays, a fused model
# has nothing under it)
for zn in FIT.get('paintOut', []):
    z0 = (zn.get('zmin', -9) - FIT['sole']) * k; z1 = (zn.get('zmax', 9) - FIT['sole']) * k; n_ = 0
    for p in me.polygons:
        if not (z0 <= p.center.z <= z1) or not (zn.get('xmin', 0) * k <= abs(p.center.x) <= zn.get('xmax', 9) * k) or any((p.center - e).length < 0.02 for e in EB): continue  # (a region, the eyes spared: a face shared by several bones had been missed)
        if zn.get('bones') and not any(any(top_bone(me.vertices[i]).startswith(b_) for b_ in zn['bones']) for i in p.vertices): continue
        fr_ = max(FRV[i] for i in p.vertices)
        if (fr_ >= 0.3) == bool(zn.get('narrow')): continue  # (broad white, or with narrow: only thin white, a torn hem's ragged lining)
        if zn.get('cloth') and not ('cloth' in me.attributes and all(me.attributes['cloth'].data[i].value > 0.5 for i in p.vertices)): continue
        n_ += paint_dark(p, 0.35, 0.06)
    for v in me.vertices:
        if z0 <= v.co.z <= z1 and zn.get('xmin', 0) * k <= abs(v.co.x) <= zn.get('xmax', 9) * k and (FRV[v.index] >= 0.3) != bool(zn.get('narrow')) and not zn.get('cloth'): GLOW[v.index] = 0
    print('paint out', zn.get('name', ''), 'texels', n_)
# ── fit.clean (2026-11-28, the Club Fight's one graphic look: faceless shades in pitch-black suits, crisp white lines and sashes): the picture
# made two colours, no grey (a generated texture's greys and mottling read as pale, dirty cloth under the club's light: Vee's hair silver,
# Clyde's skirt blotched); the head, neck and hair one smooth black (the game's own eyes drawn on it: no painted stripe down the nose); and
# in a band of the body (zone: model heights, the bones it is told by) each face either broad white (a sash, a drape) or matte black, by
# how white the surface round it is, evened over its neighbours (lines: whether thin white lines survive on the black there) ──
CLN = FIT.get('clean')
if CLN:
    BLK = np.array(CLN.get('black', [0.022, 0.023, 0.027]), np.float32); WHT = np.array(CLN.get('white', [0.93, 0.93, 0.92]), np.float32)
    lo, hi = CLN.get('lo', 0.42), CLN.get('hi', 0.62); Lm = PX[:, :, 0] * 0.3 + PX[:, :, 1] * 0.6 + PX[:, :, 2] * 0.1
    f_ = np.clip((Lm - lo) / (hi - lo), 0, 1); f_ = f_ * f_ * (3 - 2 * f_); PX[:, :, :3] = BLK * (1 - f_[..., None]) + WHT * f_[..., None]
    def tri_px(p):  # (the texels inside a face's own triangle: a view of the picture and its mask)
        us = [uvl[li].uv for li in p.loop_indices]
        if len(us) != 3: return None
        P2 = np.array([[u[0] * TW, u[1] * TH] for u in us]); x0 = max(0, int(P2[:, 0].min()) - 1); x1 = min(TW, int(P2[:, 0].max()) + 2); y0 = max(0, int(P2[:, 1].min()) - 1); y1 = min(TH, int(P2[:, 1].max()) + 2)
        if x1 <= x0 or y1 <= y0: return None
        gy, gx = np.mgrid[y0:y1, x0:x1] + 0.5; (ax, ay), (bx, by), (cx_, cy_) = P2; den = (by - cy_) * (ax - cx_) + (cx_ - bx) * (ay - cy_)
        if abs(den) < 1e-9: return None
        l1 = ((by - cy_) * (gx - cx_) + (cx_ - bx) * (gy - cy_)) / den; l2 = ((cy_ - ay) * (gx - cx_) + (ax - cx_) * (gy - cy_)) / den
        return PX[y0:y1, x0:x1], (l1 >= -0.06) & (l2 >= -0.06) & (1 - l1 - l2 >= -0.06)
    def fill(p, col, keepLines=False):
        r = tri_px(p)
        if r is None: return
        blk, ins = r
        if keepLines: ins = ins & ((blk[:, :, 0] * 0.3 + blk[:, :, 1] * 0.6 + blk[:, :, 2] * 0.1) < 0.5)
        blk[ins, 0:3] = col
    TB = [top_bone(v) for v in me.vertices]; nh = 0
    if CLN.get('head', True):
        for p in me.polygons:
            if all(TB[i] in ('Head', 'Neck') or TB[i].startswith('Tail') for i in p.vertices): fill(p, BLK); nh += 1
    ZN = CLN.get('zone'); nw = nb = 0
    if ZN:
        z0 = (ZN['zmin'] - FIT['sole']) * k; z1 = (ZN['zmax'] - FIT['sole']) * k; pre = tuple(ZN.get('bones', ['Hips', 'UpLeg', 'Leg', 'Skirt', 'Spine']))
        Fz = [p.index for p in me.polygons if z0 <= p.center.z <= z1 and any(TB[i].startswith(pre) for i in p.vertices)]; inZ = set(Fz)
        wv = {i: float(np.mean([FRV[j] for j in me.polygons[i].vertices])) for i in Fz}
        adj = {i: set() for i in Fz}; byE = {}
        for i in Fz:
            for e in me.polygons[i].edge_keys: byE.setdefault(e, []).append(i)
        for fs in byE.values():
            for a_ in fs:
                for b_ in fs:
                    if a_ != b_: adj[a_].add(b_)
        for it in range(CLN.get('even', 3)): wv = {i: 0.5 * wv[i] + 0.5 * (np.mean([wv[j] for j in adj[i]]) if adj[i] else wv[i]) for i in Fz}
        for i in Fz:
            if wv[i] > ZN.get('broad', 0.45): fill(me.polygons[i], WHT); nw += 1
            else: fill(me.polygons[i], BLK, ZN.get('lines', False)); nb += 1
            if wv[i] <= ZN.get('broad', 0.45) and not ZN.get('lines', False):
                for j in me.polygons[i].vertices: GLOW[j] = 0
    print('clean: two colours; head faces black', nh, '; zone faces white', nw, 'black', nb)
img.pixels.foreach_set(PX.ravel()); img.update()

# ── the cloth that hangs (cut free above): on a ring of chains from the belt, the way a game's skirt is rigged, weighted onto that cloth
# alone, so the trousers keep to the legs ──
CL = np.zeros(nV); RINGS = []
if SK:
    NC = SK.get('n', 8); NS = SK.get('seg', 3)
    CL = np.array([me.attributes['cloth'].data[i].value for i in range(nV)]) if 'cloth' in me.attributes else np.zeros(nV)
    # faded in from the belt: what is just under it is held by the hips
    for v in me.vertices: CL[v.index] *= min(1, max(0, (top - v.co.z) / 0.1))
    print('cloth: vertices', int((CL > 0.5).sum()))
    # the ring: a chain every 360/NC degrees (0 the front), from the belt to the hem where the cloth hangs, a little inside it
    cv = [v for v in me.vertices if CL[v.index] > 0.3]
    for i in range(NC):
        th_ = 2 * math.pi * i / NC; dx, dy = math.sin(th_), -math.cos(th_)  # (0: the front, Blender's -y; then the figure's left, +x)
        q = [v.co for v in cv if math.cos(math.atan2(v.co.x, -v.co.y) - th_) > math.cos(math.pi / NC)]
        if len(q) < 10: continue
        zlo = min(c.z for c in q); seg = []
        for f in [j / NS for j in range(NS + 1)]:
            z = top + (zlo - top) * f; band = [c for c in q if abs(c.z - z) < 0.04] or q; r = sum(math.hypot(c.x, c.y) for c in band) / len(band) - 0.012
            seg.append(Vector((dx * r, dy * r, z)))
        RINGS.append((i, seg))
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); E = arm.edit_bones
    for i, seg in RINGS:
        par = E['Hips']
        for j in range(NS): b = E.new('Skirt%d_%d' % (i, j + 1)); b.head = seg[j]; b.tail = seg[j + 1]; b.parent = par; b.use_connect = j > 0; b.align_roll(Vector((0, -1, 0))); par = b
    bpy.ops.object.mode_set(mode='OBJECT'); bpy.context.view_layer.objects.active = ob
    # weights: by angle the two nearest chains, by height the two nearest bones of each; the heat's weights under them by what is left
    ring = dict(RINGS)
    for v in cv:
        w = CL[v.index]; a = math.atan2(v.co.x, -v.co.y) % (2 * math.pi); u = a / (2 * math.pi) * NC; i0 = int(u) % NC; i1 = (i0 + 1) % NC; fa = u - int(u); ws = {}
        for ci, cw in ((i0, 1 - fa), (i1, fa)):
            if ci not in ring: continue
            seg = ring[ci]; t = min(NS - 0.001, max(0, (seg[0].z - v.co.z) / max(1e-4, seg[0].z - seg[NS].z) * NS)); j0 = int(t); tf = t - j0
            for j, bw in ((j0, 1 - tf), (min(NS - 1, j0 + 1), tf)): nm = 'Skirt%d_%d' % (ci, j + 1); ws[nm] = ws.get(nm, 0) + cw * bw
        tot = sum(ws.values())
        if tot <= 0: continue
        if (FIT.get('edit') or {}).get('panels'):  # (a rebuilt panel hangs from the hips and its chains alone: heat had given it to the legs it lies near)
            for g in v.groups: g.weight = 0.0
            ob.vertex_groups['Hips'].add([v.index], 1 - w, 'REPLACE')
        else:
            for g in v.groups: g.weight *= (1 - w)
        for nm, x in ws.items():
            vg = ob.vertex_groups.get(nm) or ob.vertex_groups.new(name=nm); vg.add([v.index], w * x / tot, 'ADD')
    print('skirt: chains', len(RINGS))
    bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)

# ── a chain's zone (fit.chains[name].zone: boxes in the model's units, [min, max]): what of its parent's surface lies there is the chain's,
# held at its root and free toward its end (a ponytail's whole mass, not the few strands bone heat gave it: heat left the hair stiff on the head) ──
for cn, C_ in (FIT.get('chains') or {}).items():
    Z = C_.get('zone')
    if not Z: continue
    pts_ = [L(p) for p in C_['pts']]; nb_ = len(pts_) - 1; r0, r1 = C_.get('hold', [0.03, 0.12])
    box = [(L(b[0]), L(b[1])) for b in Z]; n_ = 0
    for v in me.vertices:
        co = v.co
        if not any(all(lo[i] <= co[i] <= hi[i] for i in range(3)) for lo, hi in box) or not (C_.get('any') or top_bone(v) == C_['from'] or top_bone(v).startswith(cn)): continue  # (its parent's, or heat's few for the chain already; not the neck's: that took the high collar behind it, which swung out like a hood)
        w = min(1, max(0, ((co - pts_[0]).length - r0) / (r1 - r0)))
        if w <= 0: continue
        # (along the chain: the nearest point of its polyline, the bone it lies on and the next)
        best = None
        for j in range(nb_):
            a_, b_ = pts_[j], pts_[j + 1]; u_ = b_ - a_; t_ = max(0, min(1, (co - a_).dot(u_) / max(1e-9, u_.dot(u_)))); d_ = (co - (a_ + u_ * t_)).length
            if best is None or d_ < best[0]: best = (d_, j, t_)
        _, j, t_ = best; ws = {cn + str(j + 1): 1 - 0.5 * t_}
        if j + 1 < nb_: ws[cn + str(j + 2)] = 0.5 * t_
        else: ws[cn + str(j + 1)] = 1
        tot = sum(ws.values())
        for g in v.groups: g.weight = 0.0 if ob.vertex_groups[g.group].name.startswith(cn) else g.weight * (1 - w)
        for nm, x in ws.items(): (ob.vertex_groups.get(nm) or ob.vertex_groups.new(name=nm)).add([v.index], w * x / tot, 'ADD')
        n_ += 1
    print('chain', cn, 'zone vertices', n_)
# (a built ponytail: each vertex the chain's by its place along the line, blended between the two nearest bones' middles; held by the head
# only at the tie)
PT = (FIT.get('edit') or {}).get('ponytail')
if PT and 'ponyOn' in me.attributes:
    cn = PT.get('chain', 'Tail'); P_ = [L(p) for p in FIT['chains'][cn]['pts']]; nb_ = len(P_) - 1; cum = [0.0]
    for j in range(nb_): cum.append(cum[-1] + (P_[j + 1] - P_[j]).length)
    cum = [c / cum[-1] for c in cum]; mid = [(cum[j] + cum[j + 1]) / 2 for j in range(nb_)]; hold = PT.get('hold', 0.04); n_ = 0
    for v in me.vertices:
        if me.attributes['ponyOn'].data[v.index].value < 0.5: continue
        t = me.attributes['pony'].data[v.index].value
        for g in v.groups: g.weight = 0.0
        hw = 1 - min(1, t / hold); ws = {}
        if t <= mid[0]: ws[cn + '1'] = 1.0
        elif t >= mid[-1]: ws[cn + str(nb_)] = 1.0
        else:
            j = max(i for i in range(nb_) if mid[i] <= t); f = (t - mid[j]) / (mid[j + 1] - mid[j]); ws[cn + str(j + 1)] = 1 - f; ws[cn + str(j + 2)] = f
        if hw > 0: ob.vertex_groups[FIT['chains'][cn]['from']].add([v.index], hw, 'REPLACE')
        for nm, x in ws.items(): (ob.vertex_groups.get(nm) or ob.vertex_groups.new(name=nm)).add([v.index], (1 - hw) * x, 'REPLACE')
        n_ += 1
    print('ponytail: weighted', n_, 'vertices over', nb_, 'bones')
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)

# ── written: the game's space (x, z, -y) ──
C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))); Ci = C.inverted()
g3 = lambda v: [v.x, v.z, -v.y]
bones = list(arm.bones); bi = {b.name: i for i, b in enumerate(bones)}; gi = {g.index: bi.get(g.name, -1) for g in ob.vertex_groups}
uvl = me.uv_layers.active.data; key = {}; P = []; Nn = []; U = []; J4 = []; W4 = []; I = []; GL = []
for p in me.polygons:
    for li in p.loop_indices:
        l = me.loops[li]; uv = uvl[li].uv; kk = (l.vertex_index, round(uv[0], 5), round(uv[1], 5)); j = key.get(kk)
        if j is None:
            v = me.vertices[l.vertex_index]; j = key[kk] = len(P); P.append(g3(v.co)); Nn.append(g3(v.normal)); U.append((uv[0], 1 - uv[1]))
            ws = sorted(((gi[g], w) for g, w in wts(v) if gi.get(g, -1) >= 0), key=lambda e: -e[1])[:4]; t = sum(w for _, w in ws) or 1
            q = [round(w / t * 255) for _, w in ws]
            if q: q[0] += 255 - sum(q)
            J4.append([b for b, _ in ws] + [0] * (4 - len(ws))); W4.append(q + [0] * (4 - len(q))); GL.append(round(GLOW[l.vertex_index] * 255))
        I.append(j)
out = A['out']
with open(out + '.rig', 'wb') as f:
    nv = len(P); f.write(b'CSR2'); f.write(struct.pack('<III', nv, len(I), len(bones)))
    for a in P: f.write(struct.pack('<3f', *a))
    nb = b''.join(struct.pack('<3b', *[max(-127, min(127, round(c * 127))) for c in n]) for n in Nn); f.write(nb + b'\0' * ((4 - len(nb) % 4) % 4))
    for a in U: f.write(struct.pack('<2f', *a))
    for a in J4: f.write(struct.pack('<4B', *a))
    for a in W4: f.write(struct.pack('<4B', *a))
    f.write(bytes(GL) + b'\0' * ((4 - nv % 4) % 4))  # (CSR2: how much each vertex may glow)
    f.write(struct.pack('<%dI' % len(I), *I))
def gm(M): N = C @ M @ Ci; return [N[r][c] for c in range(4) for r in range(4)]  # (column-major, as three's Matrix4.fromArray)
skel = {'scale': k, 'bones': [{'name': b.name, 'parent': bi[b.parent.name] if b.parent else -1, 'head': g3(b.head_local), 'tail': g3(b.tail_local), 'rest': gm(b.matrix_local)} for b in bones]}
def G3(v): return [round(x, 5) for x in g3(v)]
J = {'hip': G3(HIP), 'neck': G3(NECK), 'head': G3(HEAD)}
for sd, S in ((1, 'L'), (-1, 'R')):
    J['sh' + S] = G3(mir(sh, sd)); J['el' + S] = G3(mir(el, sd)); J['ha' + S] = G3(mir(wr, sd)); J['hp' + S] = G3(mir(hp, sd)); J['kn' + S] = G3(mir(kn, sd)); J['an' + S] = G3(mir(an, sd))
skel['joints'] = J
skel['eyes'] = EYES
skel['chains'] = [dict({'name': 'Tail', 'bones': [b.name for b in bones if b.name.startswith('Tail')], 'kind': 'hair'}, **({'phys': FIT['chains']['Tail']['phys']} if (FIT.get('chains') or {}).get('Tail', {}).get('phys') else {}))] +[{'name': 'Skirt%d' % i, 'bones': ['Skirt%d_%d' % (i, j) for j in range(1, NS + 1)], 'kind': 'skirt', 'ring': i} for i, _ in RINGS]
# the build the game's rig takes (js/rig.js BUILD): its lengths, so its joints land where the skeleton's are
ua = (el - sh).length; fa = (wr - el).length; th = (kn - hp).length; shn = (an - kn).length; anH = an.z
gN = Vector((0, HIP.y, sh.z + 0.05))  # (the game's neck point: its shoulders hang 5 cm under it, js/rig.js)
skel['build'] = {'hipH': round(HIP.z, 4), 'torso': round((gN - HIP).length, 4), 'neck': round((HEAD - gN).length - 0.1, 4), 'headR': 0.1, 'ua': round(ua, 4), 'fa': round(fa, 4), 'th': round(th, 4), 'sh': round(shn + anH, 4), 'sw': round(abs(sh.x), 4), 'hipW': round(abs(hp.x), 4), 'ankleH': round(anH, 4), 'shDrop': round(NECK.z - sh.z, 4)}
json.dump(skel, open(out + '.rig.json', 'w'), indent=1)
print('wrote', out + '.rig', len(P), 'vertices', len(I) // 3, 'triangles', len(bones), 'bones', skel['build'])
# the base colour
if img:
    ts = int(A.get('texsize', 2048)); im = bpy.data.images.new('out', TW, TH); im.pixels.foreach_set(PX.ravel()); im.scale(ts, ts); im.filepath_raw = out + '.jpg'; im.file_format = 'JPEG'; bpy.context.scene.render.image_settings.quality = 88; im.save()  # (the painted pixels: img.copy() reloaded the packed original, the paint lost)
    print('texture', out + '.jpg')
if 'glb' in A: bpy.ops.export_scene.gltf(filepath=A['glb'], export_format='GLB')

# ── tests: the weights (each vertex the colour of its strongest bone) and a few poses, rendered ──
if 'test' in A:
    import random
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sd_ = sc.display.shading; sd_.light = 'STUDIO'
    sc.render.resolution_x = 700; sc.render.resolution_y = 900; w = bpy.data.worlds.new('w'); sc.world = w; w.color = (0.3, 0.32, 0.36)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = FIT['height'] * 1.15; c = bpy.data.objects.new('c', cam); sc.collection.objects.link(c); sc.camera = c
    def shot(name, ang=0, z=None, scale=None):
        th_ = math.radians(ang); c.location = (10 * math.sin(th_), -10 * math.cos(th_), z if z is not None else FIT['height'] * 0.5); c.rotation_euler = (math.radians(90), 0, th_)
        cam.ortho_scale = scale or FIT['height'] * 1.15; sc.render.filepath = A['test'] + '_' + name + '.png'; bpy.ops.render.render(write_still=True)
    random.seed(3); col = me.color_attributes.new('W', 'FLOAT_COLOR', 'POINT'); pal = {}
    for b in bones: pal[b.name] = (random.random(), random.random(), random.random())
    for v in me.vertices:
        ws = wts(v); best = max(ws, key=lambda e: e[1]) if ws else None; cc = pal.get(G.get(best[0]) if best else '', (1, 0, 1)) if best else (1, 0, 1)
        cc = pal.get(ob.vertex_groups[best[0]].name, (1, 0, 1)) if best else (1, 0, 1); col.data[v.index].color = (*cc, 1)
    me.color_attributes.active_color = col; sd_.color_type = 'VERTEX'
    shot('w_front', 0); shot('w_back', 180); shot('w_side', 90)
    for v in me.vertices: col.data[v.index].color = (CL[v.index], GLOW[v.index] * 0.6 * (vl[v.index] > 0.6), 0.25, 1)
    shot('c_front', 0); shot('c_back', 180); shot('c_side', 90)
    sd_.color_type = 'SINGLE'; sd_.single_color = (0.75, 0.75, 0.75)
    pb = rig.pose.bones
    # (test poses as turns about the world's axes at each bone's head, parents first: how the game drives them, by where they point)
    def pose(rots):
        for b in pb: b.matrix_basis = Matrix.Identity(4)
        bpy.context.view_layer.update()
        for n, (ax, deg) in rots:
            b = pb[n]; h = b.head.copy(); R = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, ax) @ Matrix.Translation(-h); b.matrix = R @ b.matrix; bpy.context.view_layer.update()
    X, Y, Z = 'X', 'Y', 'Z'
    down = [('UpperArmL', (Y, 80)), ('UpperArmR', (Y, -80))]
    pose([(n, r) for n, r in down]); shot('p_down', 0); shot('p_down_q', 35)
    # (elbows bent forward, fists closed: each finger's joints about the knuckles' line (y, front to back), the thumb across)
    fist = down + [('ForeArmL', (X, 100)), ('ForeArmR', (X, 100))]
    for S, sd in (('L', 1), ('R', -1)):
        for n in ('Index', 'Middle', 'Ring', 'Pinky'):
            for j in (1, 2, 3): fist.append((n + str(j) + S, (Y, 70 * sd if j == 1 else 85 * sd)))
    pose(fist); shot('p_fist', 0); shot('p_fist_q', 50)
    pose([('UpLegL', (X, 85)), ('UpLegR', (X, 85)), ('LegL', (X, -120)), ('LegR', (X, -120))]); shot('p_squat', 90); shot('p_squat_q', 35)
    pose([('UpperArmL', (Y, -75)), ('UpperArmR', (Y, 75)), ('Spine1', (Z, 20)), ('Chest', (Z, 15)), ('Head', (Z, 30))]); shot('p_up', 0); shot('p_up_q', 35)
