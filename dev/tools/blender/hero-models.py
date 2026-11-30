# Dev-only (2026-11-30, the Club Fight slice, wave 6, track 6C): Vee and Clyde rebuilt clean in Blender, as the Taken were in wave 4
# (dev/tools/blender/taken-model.py: the same CSR2 file, the same 57-bone body skeleton, its names, rolls and rest matrices, the same rig.json
# schema), for js/rigwear.js RigWear / RigClipPlayer and dev/motion/rigclips.mjs. No generated model cut down: every piece is made here from
# plain measurements, its own clean piece with its own colour cell, its own weights and its own glow (dev/targets/club_fight_wide.jpg,
# club_fight_close.jpg: the faceless shades, pitch-black skinsuits, pure-white eyes, white Weight circuit seams, stark white sashes):
#   the body     one smooth surface (torso, neck, a smooth faceless head with a sculpted jaw, deltoids, arms, legs and the muscles laid on as
#                blobs), voxel-joined and reduced, the pitch-black matte skinsuit; skinned by bone heat, then the arms' weights shared out
#                along their length between each arm bone and its twist bone (no candy-wrapping when the forearm turns)
#   the hands    a palm, four three-bone fingers and a thumb, laid out on the bones RigWeapon.place reads (Index1, Middle1, Pinky1, Hand)
#   the hair     Vee: a cap, choppy sculpted bangs framing the face, a high multi-tier ponytail of solid tapered locks on a six-bone Tail chain
#                (ONLY its own vertices on the Tail bones: checked below); Clyde: a cap and solid swept-back spikes flaring off the crown
#   the eyes     narrowed, tilted pure-white slits on the faceless head (glow 1)
#   the circuits explicit raised geometric Weight seams laid on the suit (collar, sternum, chest, ribs, back, arms, legs; glow 1): the only
#                glowing geometry with the eyes
#   the sash     stark white: Vee's obi (two wrapped bands, a knot at the back-left hip, three tails on Sash chains); Clyde's band across his
#                left shoulder and chest, his waist wrap, a knot at the right hip and two tails on Sash chains
#   the gear     Vee: sleek armoured boots with shin plates, knee guards, forearm bracers; Clyde: heavy breach boots (toe caps, shin plates,
#                ankle straps), knee pads, heavy bracers
# Writes models/<hero>_b.rig (CSR2: the mesh, its skin, how much each vertex may glow), .rig.json (the skeleton, the joints at rest, the build,
# the chains, look: 'shade' for js/modelskin.js), .jpg (the palette: a flat colour cell a material). Prints a skinning audit per hero.
#   blender -b --python dev/tools/blender/hero-models.py -- [heroes=vee,clyde] [vee=models/vee_b] [clyde=models/clyde_b] [test=<dir>]
# Blender's space here: metres, z up, -y the figure's front, +x its left, the soles at z = 0 (written out as the game's: x, z, -y).
import bpy, bmesh, sys, json, struct, math, random, re, os
import numpy as np
from mathutils import Vector, Matrix, Euler
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree

A = dict(a.split('=', 1) for a in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []))
HEROES = A.get('heroes', 'vee,clyde').split(',')
sm = lambda u: (lambda c: c * c * (3 - 2 * c))(max(0.0, min(1.0, u)))
lerp = lambda a, b, u: a + (b - a) * u
V3 = lambda x, y, z: Vector((x, y, z))

# ── the palette: a column a material, 32 texels wide; v down a column a shade ──
TS = 256; COLS = ['suit', 'head', 'hair', 'sash', 'boots', 'band', 'pants', 'glow']
CI = {n: i for i, n in enumerate(COLS)}
def palette(hero):
    P = np.zeros((TS, TS, 3), np.float32); rng = np.random.default_rng(7)  # (row 0 the top: the game reads the picture flipY = false)
    v = np.linspace(0, 1, TS)[:, None]
    def col(i, c, grad=0.0, grit=0.0):
        x0 = i * 32; c = np.array(c, np.float32); blk = np.ones((TS, 32, 1), np.float32) * c
        if grad: blk = blk * (1 - grad * v[:, :, None])
        if grit: blk = blk * (1 - grit * 0.5 + grit * rng.random((TS, 32, 1)).astype(np.float32))
        P[:, x0:x0 + 32] = blk
    col(CI['suit'], (0.028, 0.029, 0.034), grit=0.06)
    col(CI['head'], (0.024, 0.025, 0.03))
    col(CI['hair'], (0.03, 0.03, 0.036), grad=-0.6)
    col(CI['sash'], (0.95, 0.95, 0.935), grad=0.28)
    col(CI['boots'], (0.05, 0.052, 0.06), grad=-0.5, grit=0.05)
    col(CI['band'], (0.075, 0.073, 0.072), grit=0.12)
    col(CI['pants'], (0.042, 0.043, 0.05) if hero == 'clyde' else (0.028, 0.029, 0.034), grit=0.06)
    P[:TS // 2, 7 * 32:] = (1.0, 1.0, 1.0)      # (the glow: pure white; the mask in the file says what glows)
    P[TS // 2:, 7 * 32:] = (0.36, 0.37, 0.39)    # (worn metal: buckles, plates)
    return P
def uvc(name, shade=0.5, metal=False):
    i = CI[name]; u = (i * 32 + 16) / TS
    if name == 'glow': return (u, 0.75 if metal else 0.2)
    return (u, 0.02 + 0.96 * max(0.0, min(1.0, shade)))

# ── building blocks (taken-model.py's) ──
def ring_pt(c, a, W, Df, Db, p=0.85):
    s, co = math.sin(a), math.cos(a); D = Df if co > 0 else Db
    sx = math.copysign(abs(s) ** p, s); cy = math.copysign(abs(co) ** p, co)
    return Vector((c.x + W * sx, c.y - D * cy, c.z))
def loft(bm, rings, cap=(True, True), closed=False):
    V = [[bm.verts.new(p) for p in r] for r in rings]; n = len(rings[0]); F = []
    pairs = list(zip(V, V[1:])) + ([(V[-1], V[0])] if closed else [])
    for a, b in pairs:
        for i in range(n): F.append(bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])))
    if not closed:
        for k, (on, r) in enumerate(zip(cap, (V[0], V[-1]))):
            if not on: continue
            c = bm.verts.new(sum((v.co for v in r), Vector()) / n)
            for i in range(n): F.append(bm.faces.new((r[i], r[(i + 1) % n], c) if k else (r[(i + 1) % n], r[i], c)))
    return F
def tube_rings(pts, rads, n=16, up=Vector((0, 0, 1))):
    out = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); u = (up - t * up.dot(t)); u = u.normalized() if u.length > 1e-6 else t.orthogonal().normalized(); w = t.cross(u)
        r = rads[i]; r1, r2 = (r, r) if not isinstance(r, tuple) else r
        out.append([p + u * (r1 * math.cos(2 * math.pi * j / n)) + w * (r2 * math.sin(2 * math.pi * j / n)) for j in range(n)])
    return out
def profile(prof, t):
    for a, b in zip(prof, prof[1:]):
        if a[0] <= t <= b[0]:
            u = sm((t - a[0]) / max(1e-9, b[0] - a[0])); return [lerp(x, y, u) for x, y in zip(a[1:], b[1:])]
    return list(prof[-1][1:]) if t > prof[-1][0] else list(prof[0][1:])
def new_obj(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def apply_mods(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
def save_jpg(arr, path):
    h, w, _ = arr.shape; im = bpy.data.images.new('pal', w, h, alpha=False); px = np.ones((h, w, 4), np.float32); px[:, :, :3] = arr[::-1]
    im.pixels.foreach_set(px.ravel()); st = bpy.context.scene.render.image_settings; st.file_format = 'JPEG'; st.quality = 92; im.save_render(filepath=os.path.abspath(path))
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
class Curve:  # (a smooth curve through points (Catmull-Rom), sampled by its length: at(s), s 0..1)
    def __init__(self, P, n=240):
        Q = [P[0] * 2 - P[1]] + list(P) + [P[-1] * 2 - P[-2]]; pts = []
        for k in range(1, len(Q) - 2):
            p0, p1, p2, p3 = Q[k - 1], Q[k], Q[k + 1], Q[k + 2]
            for j in range(n // (len(P) - 1)):
                t = j / (n // (len(P) - 1)); t2 = t * t; t3 = t2 * t
                pts.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
        pts.append(P[-1].copy()); self.p = pts; self.c = [0.0]
        for a, b in zip(pts, pts[1:]): self.c.append(self.c[-1] + (b - a).length)
        self.L = self.c[-1]
    def at(self, s):
        d = max(0.0, min(1.0, s)) * self.L; lo, hi = 0, len(self.c) - 1
        while hi - lo > 1:
            m = (lo + hi) // 2
            if self.c[m] <= d: lo = m
            else: hi = m
        f = (d - self.c[lo]) / max(1e-9, self.c[hi] - self.c[lo]); return self.p[lo].lerp(self.p[hi], f)
    def tan(self, s, e=0.01): return (self.at(min(1, s + e)) - self.at(max(0, s - e))).normalized()

# ── one hero ──
def build(hero):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(int(A.get('seed', 23)) + (0 if hero == 'vee' else 100))
    VEE = hero == 'vee'; OUT = A.get(hero, 'models/%s_b' % hero)
    # ── the measurements ──
    if VEE:  # (1.72 m: a lithe, athletic swordswoman)
        H_ANK, H_KNEE, H_HIPJ, SH_Z, NECK_Z = 0.085, 0.47, 0.885, 1.405, 1.465
        HB, HT, HEADW, JAW = 1.49, 1.692, 0.95, (0.84, -0.004)
        X = dict(an=0.112, kn=0.102, hp=0.088, sh=0.165, el=0.415, wr=0.655); TOE_Y = -0.118; HS = 0.92; K = 0.955
        TOR = [(0.80, 0.08, 0.055, 0.065, 0.005), (0.86, 0.148, 0.085, 0.105, 0.01), (0.93, 0.166, 0.09, 0.116, 0.012), (1.0, 0.148, 0.082, 0.098, 0.008),
               (1.07, 0.116, 0.072, 0.078, 0.004), (1.13, 0.122, 0.076, 0.082, 0.0), (1.19, 0.134, 0.085, 0.088, 0.0), (1.25, 0.144, 0.09, 0.092, 0.0),
               (1.31, 0.156, 0.09, 0.094, 0.004), (1.36, 0.164, 0.084, 0.09, 0.008), (1.405, 0.148, 0.07, 0.08, 0.012), (1.44, 0.092, 0.054, 0.064, 0.014), (1.47, 0.048, 0.042, 0.048, 0.016)]
        ARM = [(0.0, 0.048, 0.05), (0.08, 0.042, 0.045), (0.14, 0.04, 0.043), (0.245, 0.032, 0.034), (0.29, 0.033, 0.035), (0.34, 0.036, 0.039), (0.45, 0.028, 0.03), (0.53, 0.022, 0.025)]; A0 = 0.135
        LEG = [(0.0, 0.086, 0.0), (0.12, 0.082, 0.0), (0.3, 0.07, 0.0), (0.44, 0.053, 0.0), (0.5, 0.054, 0.004), (0.6, 0.057, 0.012), (0.76, 0.045, 0.006), (0.9, 0.037, 0.0), (1.0, 0.034, 0.0)]
        NECKT = ([V3(0, 0.016, 1.43), V3(0, 0.012, 1.49), V3(0, 0.004, 1.545)], [0.041, 0.036, 0.036])
        BLOBS = [((0.06, -0.071, 1.262), (0.058, 0.046, 0.05), (0.15, 0, 0.18), True), ((0.068, 0.062, 0.905), (0.078, 0.064, 0.085), (0, 0, 0), True),
                 ((0.17, 0.008, 1.388), (0.052, 0.05, 0.05), (0, 0, 0), True)]
        VOX, TRIS = 0.006, int(A.get('vee_tris', 4000))
    else:  # (1.96 m: broad, heavy, a breacher)
        H_ANK, H_KNEE, H_HIPJ, SH_Z, NECK_Z = 0.10, 0.545, 1.005, 1.60, 1.675
        HB, HT, HEADW, JAW = 1.70, 1.918, 1.04, (1.06, 0.0)
        X = dict(an=0.138, kn=0.128, hp=0.11, sh=0.245, el=0.545, wr=0.825); TOE_Y = -0.15; HS = 1.2; K = 1.09
        TOR = [(0.90, 0.10, 0.07, 0.08, 0.005), (0.97, 0.17, 0.10, 0.12, 0.008), (1.04, 0.184, 0.105, 0.128, 0.008), (1.11, 0.176, 0.10, 0.115, 0.005),
               (1.18, 0.168, 0.10, 0.106, 0.0), (1.25, 0.18, 0.108, 0.108, 0.0), (1.33, 0.205, 0.12, 0.118, 0.0), (1.41, 0.226, 0.135, 0.125, 0.0),
               (1.48, 0.238, 0.138, 0.128, 0.004), (1.545, 0.238, 0.122, 0.12, 0.008), (1.595, 0.212, 0.10, 0.11, 0.012), (1.635, 0.15, 0.08, 0.095, 0.016), (1.67, 0.075, 0.062, 0.07, 0.018)]
        ARM = [(0.0, 0.086, 0.086), (0.09, 0.078, 0.076), (0.17, 0.075, 0.07), (0.30, 0.058, 0.055), (0.35, 0.062, 0.059), (0.41, 0.066, 0.061), (0.55, 0.049, 0.045), (0.625, 0.042, 0.039)]; A0 = 0.21
        LEG = [(0.0, 0.118, 0.0), (0.12, 0.114, 0.0), (0.3, 0.097, 0.0), (0.44, 0.074, 0.0), (0.5, 0.075, 0.005), (0.6, 0.08, 0.014), (0.76, 0.064, 0.008), (0.9, 0.054, 0.0), (1.0, 0.05, 0.0)]
        NECKT = ([V3(0, 0.018, 1.62), V3(0, 0.012, 1.69), V3(0, 0.004, 1.755)], [0.07, 0.064, 0.06])
        BLOBS = [((0.098, -0.094, 1.475), (0.104, 0.055, 0.078), (0, 0, 0.12), True), ((0.098, 0.03, 1.638), (0.105, 0.064, 0.05), (0, -0.42, 0), True),
                 ((0.252, 0.008, 1.585), (0.088, 0.082, 0.082), (0, 0, 0), True), ((0.17, 0.05, 1.40), (0.07, 0.09, 0.14), (0, 0, 0), True),
                 ((0.086, 0.08, 1.02), (0.095, 0.08, 0.095), (0, 0, 0), True), ((0.40, -0.03, 1.60), (0.075, 0.048, 0.056), (0, 0, 0), True)]
        VOX, TRIS = 0.007, int(A.get('clyde_tris', 5200))
    HEAD_C = V3(0, -0.006, HB + 0.46 * (HT - HB)); HK = (HT - HB) / 0.218
    HEADN = [(0.0, 0.02, 0.05, 0.022, -0.036), (0.08, 0.042, 0.078, 0.048, -0.03), (0.19, 0.062, 0.09, 0.074, -0.017), (0.32, 0.075, 0.096, 0.093, -0.008),
             (0.48, 0.082, 0.1, 0.1, -0.006), (0.62, 0.082, 0.097, 0.101, -0.004), (0.76, 0.075, 0.087, 0.094, 0.0), (0.87, 0.06, 0.067, 0.078, 0.002),
             (0.95, 0.038, 0.041, 0.05, 0.004), (1.0, 0.012, 0.012, 0.016, 0.004)]
    def L_(sd):
        return dict(ankle=V3(X['an'] * sd, 0.0, H_ANK), knee=V3(X['kn'] * sd, -0.012 * K, H_KNEE), hip=V3(X['hp'] * sd, 0.0, H_HIPJ),
                    sh=V3(X['sh'] * sd, 0.012 * K, SH_Z), el=V3(X['el'] * sd, 0.02 * K, SH_Z), wr=V3(X['wr'] * sd, 0.01 * K, SH_Z), toe=V3((X['an'] + 0.004) * sd, TOE_Y, 0.035 * K))

    # ── 1. the body: one surface, voxel-joined, smoothed, reduced ──
    bm = bmesh.new(); NR = 28
    loft(bm, [[ring_pt(V3(0, yo, z), 2 * math.pi * j / NR, W, Df, Db) for j in range(NR)] for z, W, Df, Db, yo in TOR])
    loft(bm, tube_rings(NECKT[0], NECKT[1], 16))
    rows = []
    for u, W, Df, Db, yo in HEADN:
        jw = lerp(JAW[0], 1.0, sm(u / 0.34)); rows.append((HB + u * (HT - HB), W * HK * HEADW * jw, Df * HK * HEADW, Db * HK * HEADW, yo * HK + JAW[1] * (1 - sm(u / 0.3))))
    loft(bm, [[ring_pt(V3(0, yo, z), 2 * math.pi * j / 24, W, Df, Db, 0.95) for j in range(24)] for z, W, Df, Db, yo in rows])
    for c, r, rot, mir in BLOBS:
        for sd in ((1, -1) if mir else (1,)):
            R = Euler((rot[0], rot[1] * sd, rot[2] * sd)).to_matrix()
            for v in bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=1.0)['verts']:
                v.co = V3(c[0] * sd, c[1], c[2]) + R @ V3(v.co.x * r[0], v.co.y * r[1], v.co.z * r[2])
    for sd in (1, -1):
        G = L_(sd); a0 = V3(A0 * sd, 0.012 * K, SH_Z); La = X['wr'] + 0.005 - A0
        pts = [a0 + V3(sd * La * i / 14, 0.002 * (i / 14), 0) for i in range(15)]
        rads = [tuple(profile(ARM, (p.x * sd - A0))) for p in pts]
        loft(bm, tube_rings(pts, [(r[1], r[0]) for r in rads], 14))
        p0 = G['hip'] + V3(0, 0, 0.02); p1 = G['knee']; p2 = G['ankle']; pts = []; rr = []
        for i in range(19):
            t = i / 18; p = (p0.lerp(p1, t / 0.45) if t < 0.45 else p1.lerp(p2, (t - 0.45) / 0.55)); r, yb = profile(LEG, t); pts.append(p + V3(0, yb, 0)); rr.append(r)
        loft(bm, tube_rings(pts, rr, 16, V3(0, -1, 0)))
    body = new_obj('body', bm)
    for m_, kw in (('REMESH', dict(mode='VOXEL', voxel_size=VOX)), ('SMOOTH', dict(factor=0.6, iterations=6))):
        mo = body.modifiers.new(m_, m_)
        for k_, v_ in kw.items(): setattr(mo, k_, v_)
    apply_mods(body)
    n0 = len(body.data.polygons); mo = body.modifiers.new('dec', 'DECIMATE'); mo.ratio = min(1.0, TRIS / max(1, n0 * 2)); mo.use_collapse_triangulate = True
    apply_mods(body)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
    for p in body.data.polygons: p.use_smooth = True
    print(hero, 'body', n0, '->', len(body.data.polygons), 'triangles')
    dg = bpy.context.evaluated_depsgraph_get(); BVH = BVHTree.FromObject(body, dg)
    def body_rad(th, z):
        d = V3(math.sin(th), -math.cos(th), 0); hit = BVH.ray_cast(V3(0, 0, z) + d * 0.6, -d, 0.6)
        return (0.6 - hit[3]) if hit[0] is not None else 0.15
    def skull(yaw, pitch, out=0.0, start=0.17):
        d = V3(math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), math.sin(pitch))
        hit = BVH.ray_cast(HEAD_C + d * start, -d, start); return (hit[0] if hit[0] is not None else HEAD_C + d * 0.1) + d * out, d
    def push_out(q, off):  # (a point kept at least off outside the body's surface)
        loc, n, _, dist = BVH.find_nearest(q)
        if loc is None: return q
        s = (q - loc).dot(n)
        return loc + n * off if s < off else q

    # the chains' lines, designed before the bones: Vee's ponytail, each hero's sash tails
    TAIL = None
    if VEE:
        tie, _ = skull(math.pi, 0.72, 0.014)
        TAIL = [tie + V3(*o) for o in [(0, 0, 0), (0, 0.072, 0.042), (0, 0.152, 0.014), (0, 0.202, -0.085), (0, 0.22, -0.2), (0, 0.216, -0.32), (0, 0.196, -0.45)]]
    KNOT_TH, KNOT_Z = (2.55, 1.055) if VEE else (-1.2, 1.135)
    SASH = []  # each: [points at the bone joints], its angle, length
    def tail_line(th, L, drift, flare, out0, n=13):
        r0 = body_rad(th, KNOT_Z - 0.03) + out0; R = []
        for i in range(n):
            u = i / (n - 1); z = KNOT_Z - 0.03 - L * u; a = th + drift * u; R.append(max(r0 + flare * u ** 1.2, body_rad(a, z) + 0.03))
        for _ in range(4): R = [R[0]] + [max(R[i], (R[i - 1] + R[i] * 2 + R[i + 1]) / 4) for i in range(1, n - 1)] + [R[-1]]
        return [V3(math.sin(th + drift * i / (n - 1)) * R[i], -math.cos(th + drift * i / (n - 1)) * R[i], KNOT_Z - 0.03 - L * i / (n - 1)) for i in range(n)]
    for k, (dth, L, drift, flare) in enumerate([(-0.3, 0.58, -0.12, 0.07), (0.02, 0.66, 0.02, 0.11), (0.34, 0.5, 0.16, 0.09)] if VEE else [(-0.2, 0.64, -0.08, 0.06), (0.2, 0.54, 0.1, 0.09)]):
        SASH.append(tail_line(KNOT_TH + dth, L, drift, flare, 0.035 if VEE else 0.045))

    # ── 2. the skeleton (taken-model.py's, from these measurements) ──
    GL, GR = L_(1), L_(-1)
    HIP = V3(0, 0.0, H_HIPJ + 0.04 * K); NECK = V3(0, NECKT[0][0].y, NECK_Z); HEADP = HEAD_C.copy()
    arm = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', arm); bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); E = arm.edit_bones; B = {}
    def bone(name, h, t, parent=None, conn=False, roll_up=None):
        b = E.new(name); b.head = h; b.tail = t
        if roll_up is not None: b.align_roll(roll_up)
        if parent: b.parent = B[parent]; b.use_connect = conn
        B[name] = b; return b
    UP = V3(0, 0, 1); FWD = V3(0, -1, 0)
    s1 = HIP.lerp(NECK, 0.3); s2 = HIP.lerp(NECK, 0.58); s3 = HIP.lerp(NECK, 0.82)
    bone('Hips', HIP, HIP + V3(0, 0, 0.08), roll_up=FWD)
    bone('Spine', HIP, s1, 'Hips', roll_up=FWD)
    bone('Spine1', s1, s2, 'Spine', True, FWD); bone('Spine2', s2, s3, 'Spine1', True, FWD); bone('Chest', s3, NECK, 'Spine2', True, FWD)
    bone('Neck', NECK, NECK.lerp(HEADP, 0.55), 'Chest', True, FWD); bone('Head', NECK.lerp(HEADP, 0.55), HEADP + (HEADP - NECK).normalized() * 0.12, 'Neck', True, FWD)
    FING = {}
    for sd, S in ((1, 'L'), (-1, 'R')):
        G = L_(sd); S0, E0, W0 = G['sh'], G['el'], G['wr']; cl0 = V3(sd * 0.035 * K, NECK.y + 0.01, S0.z + 0.01)
        bone('Clavicle' + S, cl0, S0, 'Chest', False, UP)
        bone('UpperArm' + S, S0, S0.lerp(E0, 0.5), 'Clavicle' + S, True, UP); bone('UpperArmTwist' + S, S0.lerp(E0, 0.5), E0, 'UpperArm' + S, True, UP)
        bone('ForeArm' + S, E0, E0.lerp(W0, 0.5), 'UpperArmTwist' + S, True, UP); bone('ForeArmTwist' + S, E0.lerp(W0, 0.5), W0, 'ForeArm' + S, True, UP)
        kx = X['wr'] + 0.095 * HS; F = {}
        for n_, y_, ln in [('Index', -0.026, 0.084), ('Middle', -0.008, 0.092), ('Ring', 0.01, 0.086), ('Pinky', 0.027, 0.07)]:
            z_ = SH_Z - 0.006 * HS; F[n_] = [V3(sd * (kx + ln * HS * u), y_ * HS, z_ - 0.004 * HS * u) for u in (0, 0.45, 0.74, 1.0)]
        wx = X['wr']; F['Thumb'] = [V3(sd * (wx + 0.02 * HS), -0.022 * HS, SH_Z - 0.012 * HS), V3(sd * (wx + 0.055 * HS), -0.05 * HS, SH_Z - 0.014 * HS),
                                    V3(sd * (wx + 0.085 * HS), -0.068 * HS, SH_Z - 0.014 * HS), V3(sd * (wx + 0.112 * HS), -0.078 * HS, SH_Z - 0.013 * HS)]
        FING[sd] = F; kn0 = sum((F[n][0] for n in ('Index', 'Middle', 'Ring', 'Pinky')), Vector()) / 4
        bone('Hand' + S, W0, kn0, 'ForeArmTwist' + S, True, UP)
        for n, c in F.items():
            for j in range(3): bone(n + str(j + 1) + S, c[j], c[j + 1], ('Hand' + S) if j == 0 else (n + str(j) + S), j > 0, UP if n != 'Thumb' else FWD)
        H0, K0, A0_ = G['hip'], G['knee'], G['ankle']; T0 = V3(A0_.x, G['toe'].y, G['toe'].z); T1 = V3(A0_.x, T0.y - 0.06 * K, T0.z)
        bone('UpLeg' + S, H0, K0, 'Hips', False, FWD); bone('Leg' + S, K0, A0_, 'UpLeg' + S, True, FWD)
        bone('Foot' + S, A0_, T0, 'Leg' + S, True, UP); bone('Toe' + S, T0, T1, 'Foot' + S, True, UP)
    bpy.ops.object.mode_set(mode='OBJECT')
    CORE = [b.name for b in arm.bones]

    # ── 3. the body's skin: bone heat on the clean closed surface (the chains' bones come after it: none of the body is theirs) ──
    bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    me = body.data; nun = sum(1 for v in me.vertices if not [g for g in v.groups if g.weight > 1e-4])
    if nun: print('warning:', nun, 'unweighted body vertices')
    FG = {g.index: g.name for g in body.vertex_groups}
    for v in me.vertices:
        for g in list(v.groups):
            n = FG[g.group]
            if re.match(r'^(Index|Middle|Ring|Pinky|Thumb)[123][LR]$', n) and g.weight > 0:
                body.vertex_groups['Hand' + n[-1]].add([v.index], g.weight, 'ADD'); body.vertex_groups[n].remove([v.index])
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
    # the chains' bones: the ponytail's six on the head, each sash tail's three on the hips
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); E = arm.edit_bones
    CHAINS = []
    if TAIL:
        par = E['Head']
        for j in range(len(TAIL) - 1):
            b = E.new('Tail%d' % (j + 1)); b.head = TAIL[j]; b.tail = TAIL[j + 1]; b.parent = par; b.use_connect = j > 0; b.align_roll(V3(0, -1, 0)); par = b
        CHAINS.append({'name': 'Tail', 'bones': ['Tail%d' % (j + 1) for j in range(len(TAIL) - 1)], 'kind': 'hair', 'phys': {'grav': 0.55, 'damp': 0.07, 'pull': 0.05, 'reach': 0.42}})
    SASHB = []
    for k, line in enumerate(SASH):
        J_ = [line[round(i * (len(line) - 1) / 3)] for i in range(4)]; SASHB.append(J_); par = E['Hips']
        for j in range(3):
            b = E.new('Sash%d_%d' % (k, j + 1)); b.head = J_[j]; b.tail = J_[j + 1]; b.parent = par; b.use_connect = j > 0; b.align_roll(V3(0, -1, 0)); par = b
        CHAINS.append({'name': 'Sash%d' % k, 'bones': ['Sash%d_%d' % (k, j + 1) for j in range(3)], 'kind': 'sash', 'phys': {'grav': 0.5, 'damp': 0.12, 'pull': 0.1, 'reach': 0.26}})
    bpy.ops.object.mode_set(mode='OBJECT')
    BONES = [b.name for b in arm.bones]
    for n in BONES:
        if n not in body.vertex_groups: body.vertex_groups.new(name=n)
    GI = {g.name: g.index for g in body.vertex_groups}; GN = {g.index: g.name for g in body.vertex_groups}

    # ── 4. every other piece, built into the body's mesh with its own weights, colour cell and glow ──
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    DL = bm.verts.layers.deform.verify(); GLW = bm.verts.layers.float.new('glow'); KIND = bm.verts.layers.int.new('kind'); UVL = bm.loops.layers.uv.verify(); PART = bm.faces.layers.int.new('part')
    def setw(v, ws):
        v[DL].clear()
        for g, x in ws.items():
            gi = GI[g] if isinstance(g, str) else g
            if x > 1e-4: v[DL][gi] = x
    def smooth_w(centres, iters):
        sel = [v for v in bm.verts if any((v.co - c).length < r for c, r in centres)]; Wt = {v: {GN[g]: x for g, x in v[DL].items()} for v in bm.verts}
        for _ in range(iters):
            new = {}
            for v in sel:
                nb = [e.other_vert(v) for e in v.link_edges]; acc = {n: x * 0.5 for n, x in Wt[v].items()}
                for o in nb:
                    for n, x in Wt[o].items(): acc[n] = acc.get(n, 0) + x * 0.5 / len(nb)
                new[v] = acc
            Wt.update(new)
        for v in sel:
            top = sorted(Wt[v].items(), key=lambda e: -e[1])[:4]; t = sum(x for _, x in top) or 1; setw(v, {n: x / t for n, x in top})
    # (the deltoid's cap the upper arm's, eased in from the collar out to the joint: heat had left it on the clavicle, and a lowered arm drew a
    # peak at the top of the shoulder)
    for v in bm.verts:
        for sd, S in ((1, 'L'), (-1, 'R')):
            sh_ = L_(sd)['sh']
            if v.co.x * sd < sh_.x - 0.075 * K or v.co.z < SH_Z - 0.09 * K or (v.co - sh_).length > 0.14 * K: continue
            w = {GN[g]: x for g, x in v[DL].items()}; ua = w.get('UpperArm' + S, 0) + w.get('UpperArmTwist' + S, 0); a = 0.85 * sm((v.co.x * sd - (sh_.x - 0.065 * K)) / (0.09 * K))
            if a <= ua or ua >= 0.999: continue
            k = (1 - a) / max(1e-6, 1 - ua); w = {n: x * k for n, x in w.items() if not n.startswith('UpperArm')}; w['UpperArm' + S] = a; setw(v, w)
    smooth_w([(L_(sd)['sh'] + V3(-0.02 * sd, 0, 0.01), 0.13 * K) for sd in (1, -1)], 8)
    smooth_w([(L_(sd)['hip'], 0.12 * K) for sd in (1, -1)], 4)
    # the arms' weights shared along their length: each arm bone and its twist bone, eased from one into the other (so a forearm's turn
    # spreads from the elbow to the wrist, never wrung in one ring)
    for v in bm.verts:
        w = {GN[g]: x for g, x in v[DL].items()}; ch = False
        for sd, S in ((1, 'L'), (-1, 'R')):
            G = L_(sd)
            for a_, b_, P0, P1, lo, span in (('UpperArm', 'UpperArmTwist', G['sh'], G['el'], 0.12, 0.78), ('ForeArm', 'ForeArmTwist', G['el'], G['wr'], 0.05, 0.85)):
                tot = w.get(a_ + S, 0) + w.get(b_ + S, 0)
                if tot <= 0: continue
                t = (v.co - P0).dot((P1 - P0).normalized()) / (P1 - P0).length; k = sm((t - lo) / span)
                w[a_ + S] = tot * (1 - k); w[b_ + S] = tot * k; ch = True
        if ch: setw(v, w)
    BV = [(v.co.copy(), dict(v[DL])) for v in bm.verts]; KD = KDTree(len(BV))
    for i, (c, _) in enumerate(BV): KD.insert(c, i)
    KD.balance()
    def near_w(p, k=4):
        acc = {}; tot = 0
        for c, i, d in KD.find_n(p, k):
            w = 1 / (d + 0.004); tot += w
            for g, x in BV[i][1].items(): acc[g] = acc.get(g, 0) + x * w
        return {g: x / tot for g, x in acc.items()}
    def remap(w, rule):  # (weights moved off bones a rigid piece must not follow: rule(name) -> (name it goes to, share kept))
        o = {}
        for g, x in w.items():
            n = GN[g] if isinstance(g, int) else g; to, keep = rule(n)
            o[n] = o.get(n, 0) + x * keep
            if keep < 1: o[to] = o.get(to, 0) + x * (1 - keep)
        t = sum(o.values()) or 1; return {n: x / t for n, x in o.items() if x > 1e-4}
    def waist_w(p): return remap(near_w(p), lambda n: ('Hips', 0.0) if n.startswith('UpLeg') else ('Spine', 0.0) if n.startswith(('UpperArm', 'ForeArm', 'Hand', 'Clavicle')) else (n, 1.0))
    def mantle_w(p): return remap(near_w(p), lambda n: ('Clavicle' + n[-1], 0.35) if n.startswith(('UpperArm', 'ForeArm', 'Hand')) else ('Hips', 0.0) if n.startswith('UpLeg') else (n, 1.0))
    def head_w(p): return {'Head': 1.0}
    def chain_w(pts, names, root, root_len):  # (by where a point lies along the chain's line: its two nearest bones, faded in from its root)
        cum = [0.0]
        for a, b in zip(pts, pts[1:]): cum.append(cum[-1] + (b - a).length)
        def ws(p):
            best = None
            for k in range(len(pts) - 1):
                a, b = pts[k], pts[k + 1]; d = b - a; f = max(0.0, min(1.0, (p - a).dot(d) / d.length_squared)); dist = (a + d * f - p).length
                if best is None or dist < best[0]: best = (dist, k, f)
            _, k, f = best; s = cum[k] + f * (cum[k + 1] - cum[k]); n = len(names); o = {}
            if f < 0.3 and k > 0: q = 0.5 + f / 0.6; o[names[k]] = q; o[names[k - 1]] = 1 - q
            elif f > 0.7 and k < n - 1: q = (f - 0.7) / 0.6; o[names[k + 1]] = q; o[names[k]] = 1 - q
            else: o[names[k]] = 1.0
            r = sm(s / root_len); o = {g: x * r for g, x in o.items()}; o[root] = o.get(root, 0) + 1 - r; return o
        return ws
    def shade_body(c): return 'head' if c.z > NECK_Z + 0.03 else ('pants' if c.z < (1.1 if not VEE else 0.0) else 'suit')
    for f in bm.faces:
        nm = shade_body(f.calc_center_median()); f[PART] = CI[nm]
        for l in f.loops: l[UVL].uv = uvc(nm, 0.5)
    for v in bm.verts: v[GLW] = 0.0; v[KIND] = 0
    TRI = {}
    def piece(fn, cell, ws_of, glow=0.0, shade_of=None, kind=3, metal=False):
        v0 = set(bm.verts); f0 = set(bm.faces); fn()
        nv = [v for v in bm.verts if v not in v0]; nf = [f for f in bm.faces if f not in f0]
        for v in nv: setw(v, ws_of(v.co)); v[GLW] = glow; v[KIND] = kind
        try: bmesh.ops.recalc_face_normals(bm, faces=nf)
        except Exception: pass
        for f in nf:
            f[PART] = CI[cell]; f.smooth = True
            for l in f.loops: l[UVL].uv = uvc(cell, shade_of(l.vert.co) if shade_of else 0.5, metal=metal)
        key = cell + ('*' if glow else ''); TRI[key] = TRI.get(key, 0) + sum(len(f.verts) - 2 for f in nf); return nv, nf
    def box(c, s, R=None, bev=0.25):
        r = bmesh.ops.create_cube(bm, size=1.0)['verts']; R = R or Matrix.Identity(3)
        for v in r: v.co = c + R @ V3(v.co.x * s[0], v.co.y * s[1], v.co.z * s[2])
        bmesh.ops.bevel(bm, geom=list({e for v in r for e in v.link_edges}), offset=min(s) * bev, segments=2, affect='EDGES')
    def lock(pts, w0, t0, out_of, n=6, wprof=None):  # (a solid tapered lock: a lens section, its width along the surface, its thickness out of it)
        N = len(pts); rings = []
        for j, c in enumerate(pts):
            u = j / (N - 1); tg = (pts[min(j + 1, N - 1)] - pts[max(j - 1, 0)]).normalized(); r = out_of(c, j); r = (r - tg * r.dot(tg)).normalized(); wd = tg.cross(r).normalized()
            s = wprof(u) if wprof else (1 - u) ** 0.8 * (0.72 + 0.28 * sm(u / 0.22))
            if j == N - 1: rings.append([bm.verts.new(c)]); break
            rings.append([bm.verts.new(c + wd * (w0 * s * math.cos(2 * math.pi * q / n)) + r * (t0 * s * math.sin(2 * math.pi * q / n))) for q in range(n)])
        for a, b in zip(rings, rings[1:]):
            if len(b) == 1:
                for q in range(n): bm.faces.new((a[q], a[(q + 1) % n], b[0]))
            else:
                for q in range(n): bm.faces.new((a[q], a[(q + 1) % n], b[(q + 1) % n], b[q]))
        bm.faces.new(tuple(reversed(rings[0])))
    radial = lambda c, j: (c - HEAD_C)

    # 4a. the hands: a palm, four fingers of three bones, a thumb (gloved in the suit)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; F = FING[sd]
        def wt_finger(n, F=F, S=S):
            P_ = F[n]
            def ws(p):
                a = (p - P_[0]).dot((P_[-1] - P_[0]).normalized()) / (P_[-1] - P_[0]).length
                if a < 0.05: return {('Hand' + S): 1 - sm((a + 0.05) / 0.1) * 0.5, (n + '1' + S): sm((a + 0.05) / 0.1) * 0.5}
                seg = 0 if a < 0.45 else 1 if a < 0.74 else 2; return {(n + str(seg + 1) + S): 1.0}
            return ws
        for n in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb'):
            P_ = F[n]; base = P_[0] - (P_[1] - P_[0]).normalized() * (0.012 * HS if n != 'Thumb' else 0.0)
            pts = [base, P_[0].lerp(P_[1], 0.5), P_[1], P_[1].lerp(P_[2], 0.5), P_[2], P_[2].lerp(P_[3], 0.5), P_[3] - (P_[3] - P_[2]).normalized() * 0.004]
            r0 = (0.0105 if n != 'Thumb' else 0.012) * HS; rr = [r0 * (1 - 0.18 * i / 6) for i in range(7)]
            piece(lambda pts=pts, rr=rr: loft(bm, tube_rings(pts, [(r, r * 0.88) for r in rr], 6, V3(0, 0, 1))), 'suit', wt_finger(n))
        W0 = L_(sd)['wr']; c = (W0 + V3(sd * (X['wr'] + 0.09 * HS), W0.y - 0.01, SH_Z - 0.006 * HS)) / 2
        def palm_w(p, sd=sd, S=S):
            u = (p.x * sd - X['wr']) / (0.09 * HS); return {('ForeArmTwist' + S): 1 - sm(u / 0.35), ('Hand' + S): sm(u / 0.35)}
        piece(lambda c=c: box(c, (0.1 * HS, 0.085 * HS, 0.032 * HS), bev=0.4), 'suit', palm_w)

    # 4b. the boots (the shaft fitted round the leg, the foot, a sole), plates and guards
    def leg_at(sd, z):
        G = L_(sd)
        if z >= H_KNEE: t = 0.45 * (H_HIPJ + 0.02 - z) / (H_HIPJ + 0.02 - H_KNEE); ax = (G['hip'] + V3(0, 0, 0.02)).lerp(G['knee'], t / 0.45)
        else: f = min(1.0, (H_KNEE - z) / (H_KNEE - H_ANK)); t = 0.45 + 0.55 * f; ax = G['knee'].lerp(G['ankle'], f); ax = V3(ax.x, ax.y, z)
        r, yb = profile(LEG, t); return V3(ax.x, ax.y + yb, z), r
    BT = dict(top=0.40, heel=0.068, toe=-0.168, hh=0.1, ht=0.05, w=0.043, sole=0.016, gap=0.006, cuff=0.012) if VEE else \
         dict(top=0.37, heel=0.085, toe=-0.205, hh=0.135, ht=0.072, w=0.062, sole=0.032, gap=0.01, cuff=0.02)
    def boot(sd):
        x0 = X['an'] * sd; secs = []
        for i in range(9):
            u = i / 8; y = lerp(BT['heel'], BT['toe'], u); h = lerp(BT['hh'], BT['ht'], sm((u - 0.3) / 0.7)); w = BT['w'] - 0.012 * K * sm((u - 0.75) / 0.25)
            secs.append([V3(x0 + w * math.copysign(abs(math.cos(a)) ** 0.6, math.cos(a)), y, BT['sole'] + h * 0.5 + h * 0.5 * math.copysign(abs(math.sin(a)) ** 0.6, math.sin(a))) for a in [2 * math.pi * j / 10 for j in range(10)]])
        loft(bm, secs)
        zs = [BT['sole'] + 0.03, 0.12 * K, 0.2 * K, 0.28 * K, BT['top'] - 0.02, BT['top']]; pts = []; rr = []
        for z in zs:
            c, r = leg_at(sd, z); pts.append(c); rr.append(r + BT['gap'] + (BT['cuff'] if z == BT['top'] else 0) + (0.008 if z < 0.12 * K else 0))
        loft(bm, tube_rings(pts, rr, 12, V3(0, -1, 0)))
        L_s = (BT['heel'] - BT['toe']) / 2 + 0.012; yc = (BT['heel'] + BT['toe']) / 2
        loft(bm, [[V3(x0 + (BT['w'] + 0.008) * math.copysign(abs(math.cos(a)) ** 0.4, math.cos(a)), yc + L_s * math.copysign(abs(math.sin(a)) ** 0.4, math.sin(a)), z) for a in [2 * math.pi * j / 16 for j in range(16)]] for z in (0.0, BT['sole'])])
    def boot_w(sd):
        S = 'L' if sd > 0 else 'R'; ty = -TOE_Y - 0.035
        def ws(p):
            up = sm((p.z - (H_ANK + 0.02)) / 0.08); toe = sm((-p.y - ty) / 0.05) * (1 - up)
            return {('Leg' + S): up, ('Foot' + S): (1 - up) * (1 - toe), ('Toe' + S): toe}
        return ws
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'
        piece(lambda sd=sd: boot(sd), 'boots', boot_w(sd), shade_of=lambda p: 0.15 + p.z * 1.5)
        c, r = leg_at(sd, 0.27 * K)  # (the shin plate)
        piece(lambda c=c, r=r: box(c + V3(0, -r - BT['gap'] - 0.006, 0.01), (0.062 * K if VEE else 0.085, 0.016, 0.2 if VEE else 0.22), bev=0.35), 'boots', lambda p, S=S: {('Leg' + S): 1.0}, shade_of=lambda p: 0.7)
        kc, kr = leg_at(sd, H_KNEE + 0.01)  # (the knee guard)
        piece(lambda kc=kc, kr=kr: box(kc + V3(0, -kr - 0.008, 0), (0.06, 0.022, 0.075) if VEE else (0.095, 0.035, 0.11), bev=0.4), 'band', near_w)
        if not VEE:  # (the toe cap and two ankle straps, a breacher's)
            piece(lambda sd=sd: box(V3(X['an'] * sd, BT['toe'] + 0.045, BT['sole'] + BT['ht'] * 0.9), (0.115, 0.08, 0.035), Matrix.Rotation(-0.25, 3, 'X'), bev=0.35), 'glow', lambda p, S=S: {('Toe' + S): 0.6, ('Foot' + S): 0.4}, metal=True)
            for z in (0.15, 0.24):
                c2, r2 = leg_at(sd, z)
                piece(lambda c2=c2, r2=r2: loft(bm, tube_rings([c2 + V3(0, 0, -0.016), c2 + V3(0, 0, 0.016)], [r2 + BT['gap'] + 0.012] * 2, 14, V3(0, -1, 0)), cap=(False, False)), 'band', lambda p, S=S: {('Leg' + S): 1.0})
    # the bracers: a band hugging the forearm toward the wrist (Vee two slim ones, Clyde one heavy)
    for sd in (1, -1):
        for x0, x1, gap in ([(0.525, 0.645, 0.004)] if VEE else [(0.66, 0.815, 0.008)]):
            def br(x0=x0, x1=x1, gap=gap, sd=sd):
                xs = [lerp(x0, x1, i / 4) for i in range(5)]; pts = [V3(sd * x, 0.012 * K + 0.002 * (x - A0) / 0.6, SH_Z) for x in xs]
                rr = [tuple(profile(ARM, x - A0)) for x in xs]; loft(bm, tube_rings(pts, [(r[1] + gap, r[0] + gap) for r in rr], 14), cap=(False, False))
                rings = tube_rings(pts, [(r[1] + gap + 0.006, r[0] + gap + 0.006) for r in rr], 14); loft(bm, [rings[0], rings[-1]], cap=(False, False))
            piece(br, 'band', near_w)

    # 4c. the hair
    def pb(yaw):  # (the hairline's pitch round the head: up over the brow, at the temples, down the back to the nape)
        c = math.cos(yaw)
        if VEE: return lerp(lerp(-0.5, 0.02, sm((c + 1) / 0.75)), lerp(0.02, 0.8, sm((c - 0.3) / 0.6)), sm((c - 0.0) / 0.4))
        return lerp(lerp(-0.12, 0.22, sm((c + 1) / 0.75)), lerp(0.22, 0.78, sm((c - 0.3) / 0.6)), sm((c - 0.0) / 0.4))
    CAP_OUT = 0.013 if VEE else 0.016
    def cap():
        rings = []; NRg = 7; NY = 28
        for k in range(NRg):
            u = k / (NRg - 1); rings.append([skull(2 * math.pi * j / NY, lerp(pb(2 * math.pi * j / NY), 1.45, u), lerp(-0.002, CAP_OUT, sm(u / 0.25)) + (0.006 if not VEE else 0.0) * u)[0] for j in range(NY)])
        loft(bm, rings, cap=(False, True))
    piece(cap, 'hair', head_w, shade_of=lambda p: 0.3)
    HAIRV = []
    if VEE:
        # the bangs: choppy sculpted locks from under the cap's front, parted a little off centre, down past the brow, the outer ones to the jaw
        sharp = lambda u: (1 - u) ** 1.25 * (0.8 + 0.2 * sm(u / 0.2))  # (a pointed, choppy tip)
        for yaw0, endp, w0, drift, lift in [(-1.22, -0.78, 0.04, -0.1, 0.012), (-1.02, -0.62, 0.036, -0.06, 0.016), (-0.82, -0.8, 0.034, -0.02, 0.02), (-0.62, -0.3, 0.034, -0.12, 0.016),
                                            (-0.44, 0.0, 0.036, -0.18, 0.012), (-0.24, 0.02, 0.034, -0.2, 0.012), (-0.06, -0.3, 0.02, 0.02, 0.012), (0.1, -0.02, 0.03, 0.16, 0.012),
                                            (0.28, 0.0, 0.036, 0.2, 0.012), (0.47, -0.02, 0.034, 0.17, 0.014), (0.64, -0.32, 0.034, 0.12, 0.016), (0.84, -0.8, 0.034, 0.02, 0.02),
                                            (1.04, -0.62, 0.036, 0.06, 0.016), (1.24, -0.78, 0.04, 0.1, 0.012)]:
            p0 = pb(yaw0) + 0.34; pts = []
            for j in range(8):
                u = j / 7; pts.append(skull(yaw0 + drift * u ** 1.3, lerp(p0, endp, u ** 0.8), 0.017 + lift * math.sin(math.pi * min(1, u * 1.1)), start=0.16)[0])
            piece(lambda pts=pts, w0=w0: lock(pts, w0, w0 * 0.42, radial, wprof=sharp), 'hair', head_w, shade_of=lambda p: 0.4)
        # the side locks over the ears, short and choppy
        for sd in (1, -1):
            for yaw0, endp in ((1.45, -0.5), (1.75, -0.35)):
                pts = [skull(sd * (yaw0 + 0.05 * u), lerp(pb(sd * yaw0) + 0.35, endp, u), 0.016 + 0.008 * math.sin(math.pi * u), start=0.16)[0] for u in [j / 7 for j in range(8)]]
                piece(lambda pts=pts: lock(pts, 0.04, 0.012, radial), 'hair', head_w, shade_of=lambda p: 0.4)
        # the ponytail: a crisp band at the tie, then solid tapered locks in tiers round the Tail chain's line (a top tier flaring up and back,
        # a long middle tier, a thick core), converging into the band and fanning out down its length
        CV = Curve(TAIL); XA = V3(1, 0, 0)
        def frame(s):
            T = CV.tan(s); O = XA.cross(T).normalized(); return T, O, XA
        def tie_band():
            T, O, _ = frame(0.0); c = CV.at(0.012); n1, n2, R1, R2 = 16, 6, 0.026, 0.009; Vv = []
            for i in range(n1):
                a = 2 * math.pi * i / n1; rd = XA * math.cos(a) + O * math.sin(a); cc = c + rd * R1
                Vv.append([bm.verts.new(cc + rd * (R2 * math.cos(2 * math.pi * j / n2)) + T * (R2 * 1.3 * math.sin(2 * math.pi * j / n2))) for j in range(n2)])
            for i in range(n1):
                a_, b_ = Vv[i], Vv[(i + 1) % n1]
                for j in range(n2): bm.faces.new((a_[j], a_[(j + 1) % n2], b_[(j + 1) % n2], b_[j]))
        piece(tie_band, 'band', head_w)
        LOCKS = []  # (angle round the line, spread, length (of the line), width, thickness, flare at the tip, turn along it)
        for i in range(6): LOCKS.append((math.pi / 2 + (i - 2.5) * 0.42 + random.uniform(-0.12, 0.12), random.uniform(0.034, 0.046), random.uniform(0.38, 0.58), random.uniform(0.058, 0.07), 0.026, random.uniform(0.05, 0.08), random.uniform(-0.3, 0.3)))
        for i in range(8): LOCKS.append((2 * math.pi * i / 8 + random.uniform(-0.2, 0.2), random.uniform(0.032, 0.046), random.uniform(0.72, 0.97), random.uniform(0.056, 0.066), 0.025, random.uniform(0.035, 0.06), random.uniform(-0.4, 0.4)))
        for i in range(3): LOCKS.append((2 * math.pi * i / 3 + 0.4, 0.008, random.uniform(0.9, 1.0), 0.07, 0.036, 0.015, 0.0))
        pony_w = chain_w(TAIL, ['Tail%d' % (j + 1) for j in range(len(TAIL) - 1)], 'Head', 0.045)
        conv = lambda u: (0.55 + 0.45 * sm(u / 0.14)) * (1 - u) ** 1.05  # (gathered into the band, full, then to a point)
        for phi, Amp, ue, w0, t0, flare, tw in LOCKS:
            pts = []; outs = []
            for j in range(10):
                u = ue * j / 9; T, O, Xa = frame(u); ph = phi + tw * u; rd = Xa * math.cos(ph) + O * math.sin(ph)
                rr = 0.01 + Amp * sm(u / 0.12) * (1 - 0.25 * sm((u - 0.4) / 0.5)) + flare * sm((u - (ue - 0.32)) / 0.32)
                q = CV.at(u) + rd * rr; q = push_out(q, 0.03) if u > 0.15 else q; pts.append(q); outs.append(rd)
            piece(lambda pts=pts, outs=outs, w0=w0, t0=t0: lock(pts, w0, t0, lambda c, j, outs=outs: outs[j], wprof=conv), 'hair', pony_w, kind=1, shade_of=lambda p: 0.55)
    else:
        # the swept-back spikes: rows from the hairline over the crown to the back, each solid, wide at its root, flaring back and out
        SP = []
        for y_ in (-0.52, -0.26, 0.0, 0.26, 0.52): SP.append((y_, pb(y_) + 0.1, random.uniform(0.2, 0.24), (0.2, 0.92, 0.4), random.uniform(0.056, 0.066)))
        for y_ in (-1.0, -0.6, -0.2, 0.2, 0.6, 1.0): SP.append((y_ + random.uniform(-0.08, 0.08), 1.18, random.uniform(0.19, 0.23), (0.22, 0.95, 0.22), random.uniform(0.052, 0.064)))
        for y_ in (0.0, 0.42, -0.42, 0.84, -0.84): SP.append((math.pi + y_, 0.85, random.uniform(0.22, 0.27), (0.42, 0.85, 0.1), random.uniform(0.054, 0.066)))
        for y_ in (1.45, -1.45, 1.95, -1.95): SP.append((y_, 0.6, random.uniform(0.17, 0.2), (0.3, 0.92, 0.04), random.uniform(0.048, 0.058)))
        for y_ in (0.35, -0.35, 0.95, -0.95): SP.append((math.pi + y_, 0.32, random.uniform(0.17, 0.2), (0.45, 0.85, -0.12), random.uniform(0.048, 0.058)))
        for yaw, pitch, Ln, (ko, kb, ku), w0 in SP:
            p0, d = skull(yaw, pitch, 0.006); dirn = (d * ko + V3(0, kb, 0) + V3(0, 0, ku)).normalized(); pts = []
            for j in range(8):
                u = j / 7; q = p0 + dirn * Ln * u + V3(0, 0.05, 0) * u * u + V3(0, 0, -0.02) * u * u * u
                qd = q - HEAD_C; yq = math.atan2(qd.x, -qd.y); pq = math.asin(max(-1, min(1, qd.z / max(1e-6, qd.length)))); s_, _ = skull(yq, pq, CAP_OUT + 0.004)
                if qd.length < (s_ - HEAD_C).length: q = s_
                pts.append(q)
            piece(lambda pts=pts, w0=w0: lock(pts, w0, w0 * 0.38, radial, wprof=lambda u: (1 - u) ** 1.1 * (0.85 + 0.15 * sm(u / 0.2))), 'hair', head_w, shade_of=lambda p: 0.4)

    # 4d. the eyes: narrowed slits, slanted up at their outer corners, pure white (glow)
    # (each an almond laid on the head's own surface: its outline in yaw and pitch, a flat lower lid, the upper lid angled down to the nose)
    EYES = []
    EP = dict(pitch=-0.105, yaw=0.36, L=0.22, H=0.064, tilt=0.16) if VEE else dict(pitch=-0.085, yaw=0.34, L=0.2, H=0.056, tilt=0.13)
    for sd in (1, -1):
        def eye(sd=sd):
            n = 16; top = []; bot = []
            for i in range(n):
                s = math.cos(math.pi * i / (n - 1))  # (+1 the outer corner, -1 the inner)
                up = EP['H'] * (1 - s * s) ** 0.75 * (1.0 - 0.35 * (1 - s) / 2); lo = EP['H'] * 0.55 * (1 - s * s) ** 0.9
                for out_, lst in ((0.0022, top), (-0.002, bot)):
                    lst.append([skull(sd * (EP['yaw'] + EP['L'] * s), EP['pitch'] + EP['tilt'] * s + up, out_)[0], skull(sd * (EP['yaw'] + EP['L'] * s), EP['pitch'] + EP['tilt'] * s - lo, out_)[0]])
            ring_t = [p[0] for p in top] + [p[1] for p in reversed(top[1:-1])]; ring_b = [p[0] for p in bot] + [p[1] for p in reversed(bot[1:-1])]
            loft(bm, [ring_b, ring_t])
        piece(eye, 'glow', head_w, glow=1.0); EYES.append(skull(sd * EP['yaw'], EP['pitch'], 0.0)[0])

    # 4e. the Weight circuits: raised geometric seams on the suit, angular, laid along the body's surface (glow)
    def cast(mode, sd, a, b):
        if mode == 'F': o, d = V3(a, -0.8, b), V3(0, 1, 0)
        elif mode == 'B': o, d = V3(a, 0.8, b), V3(0, -1, 0)
        elif mode == 'A': ax = V3(a * sd, 0.012 * K, SH_Z); r = V3(0, -math.sin(b), math.cos(b)); o, d = ax + r * 0.25, -r
        else:
            c, _ = leg_at(sd, a); r = V3(sd * math.sin(b), -math.cos(b), 0); o, d = c + r * 0.3, -r
        hit = BVH.ray_cast(o, d, 2.0)
        return (hit[0], hit[1]) if hit[0] is not None else (None, None)
    def dp(P, keep, tol):  # (Douglas-Peucker, the anchors kept)
        out = [0]; stack = []
        def rec(i, j):
            if j <= i + 1: return
            a, b = P[i], P[j]; ab = b - a; L2 = max(1e-12, ab.length_squared); best, bi = -1, -1
            for k in range(i + 1, j):
                f = max(0, min(1, (P[k] - a).dot(ab) / L2)); dd = (a + ab * f - P[k]).length
                if k in keep: dd = 1e9
                if dd > best: best, bi = dd, k
            if best > tol: rec(i, bi); out.append(bi); rec(bi, j)
        rec(0, len(P) - 1); out.append(len(P) - 1); return sorted(set(out))
    CW, CH = (0.0075, 0.0028) if VEE else (0.0105, 0.0032)
    ncirc = [0, 0.0]
    def circuit(mode, sd, anchors):
        P = []; N = []; keep = set()
        for k, (a0, b0) in enumerate(anchors):
            if k == 0: continue
            a1, b1 = anchors[k - 1]; pa, _ = cast(mode, sd, a1, b1); pb_, _ = cast(mode, sd, a0, b0)
            if pa is None or pb_ is None: continue
            n = max(2, int(math.ceil((pb_ - pa).length / 0.006)))
            for i in range(0 if not P else 1, n + 1):
                u = i / n; q, nn = cast(mode, sd, lerp(a1, a0, u), lerp(b1, b0, u))
                if q is None: continue
                if i in (0, n): keep.add(len(P))
                P.append(q); N.append(nn)
        if len(P) < 2: return
        idx = dp(P, keep, 0.002 if VEE else 0.0026); P = [P[i] for i in idx]; N = [N[i] for i in idx]; rings = []
        for i, (c, nn) in enumerate(zip(P, N)):
            d0 = (c - P[i - 1]).normalized() if i > 0 else None; d1 = (P[i + 1] - c).normalized() if i < len(P) - 1 else None
            bs = [dd.cross(nn).normalized() for dd in (d0, d1) if dd is not None]; bv = sum(bs, Vector()).normalized(); sc = 1 / max(0.5, bv.dot(bs[0]))
            hw = CW / 2 * sc; rings.append([c + bv * hw + nn * CH, c - bv * hw + nn * CH, c - nn * 0.003])
        loft(bm, rings); ncirc[0] += 1; ncirc[1] += sum((b - a).length for a, b in zip(P, P[1:]))
    if VEE:
        F_ = [[(0.155, 1.392), (0.088, 1.405), (0.0, 1.338)], [(0.0, 1.272), (0.052, 1.208), (0.112, 1.194), (0.128, 1.135), (0.106, 1.11)], [(0.0, 1.208), (0.032, 1.155), (0.0, 1.118)],
              [(0.142, 1.312), (0.15, 1.25)]]
        F1 = [[(0.0, 1.338), (0.0, 1.208)]]
        B_ = [[(0.135, 1.385), (0.055, 1.29), (0.0, 1.235)], [(0.11, 1.2), (0.13, 1.13)]]; B1 = [[(0.0, 1.45), (0.0, 1.115)]]
        A_ = [[(0.168, 0.25), (0.27, 0.45), (0.405, 0.45), (0.44, 0.95), (0.545, 1.05)], [(0.2, -0.55), (0.33, -0.8), (0.4, -0.72)]]
        L__ = [[(0.97, 1.35), (0.8, 1.4), (0.68, 1.05), (0.56, 0.55), (0.52, 0.35)], [(0.82, 0.25), (0.66, 0.05), (0.6, 0.15)]]
    else:
        F_ = [[(0.225, 1.585), (0.125, 1.598), (0.0, 1.53)], [(0.0, 1.445), (0.075, 1.39), (0.17, 1.39), (0.21, 1.45)], [(0.0, 1.445), (0.06, 1.5), (0.13, 1.53)],
              [(0.0, 1.36), (0.068, 1.315), (0.072, 1.245), (0.0, 1.205)], [(0.185, 1.37), (0.165, 1.3), (0.18, 1.235)]]
        F1 = [[(0.0, 1.53), (0.0, 1.205)]]
        B_ = [[(0.205, 1.585), (0.09, 1.45), (0.0, 1.4)], [(0.19, 1.42), (0.15, 1.3), (0.16, 1.22)]]; B1 = [[(0.0, 1.65), (0.0, 1.2)]]
        A_ = [[(0.245, 0.55), (0.31, 0.15), (0.42, 0.35), (0.52, 0.1), (0.56, 0.5), (0.62, 0.85), (0.665, 0.7)], [(0.32, 1.25), (0.47, 1.15), (0.52, 1.35)]]
        L__ = [[(1.07, 1.3), (0.92, 1.4), (0.8, 1.05), (0.66, 0.6), (0.6, 0.35)]]
    def circuits():
        for pth in F1: circuit('F', 1, pth)
        for pth in B1: circuit('B', 1, pth)
        for sd in (1, -1):
            for pth in F_: circuit('F', sd, [(x * sd, z) for x, z in pth])
            for pth in B_: circuit('B', sd, [(x * sd, z) for x, z in pth])
            for pth in A_: circuit('A', sd, pth)
            for pth in L__: circuit('L', sd, pth)
    piece(circuits, 'glow', near_w, glow=1.0)
    print(hero, 'circuits', ncirc[0], 'lines', round(ncirc[1], 2), 'm')

    # 4f. the sash: stark white, wrapped bands, a knot, tails on their chains
    fold = lambda th: (lambda p: 0.08 + 0.3 * (0.5 + 0.5 * math.sin(math.atan2(p.x, -p.y) * 9 + p.z * 20)))
    def wrap(z0f, z1f, off, th_=0.0):  # (a band round the body between two heights (functions of the angle), a little off it, with a thickness)
        n = 32; inner = [[], []]
        for j in range(n):
            th = 2 * math.pi * j / n
            for q, zf in enumerate((z0f, z1f)):
                z = zf(th); r = max(body_rad(th + dth, z) for dth in (-0.08, 0, 0.08)) + off; inner[q].append(V3(math.sin(th) * r, -math.cos(th) * r, z))
        out = [[p + (p - V3(0, 0, p.z)).normalized() * 0.008 for p in ring] for ring in inner]
        loft(bm, [inner[0], inner[1], out[1], out[0]], closed=True)
    if VEE:
        piece(lambda: wrap(lambda th: 1.0, lambda th: 1.108, 0.008), 'sash', waist_w, shade_of=fold(0))
        piece(lambda: wrap(lambda th: 0.958 + 0.035 * (0.5 - 0.5 * math.cos(th - KNOT_TH)), lambda th: 1.008 + 0.035 * (0.5 - 0.5 * math.cos(th - KNOT_TH)), 0.015), 'sash', waist_w, shade_of=fold(0))
    else:
        piece(lambda: wrap(lambda th: 1.085, lambda th: 1.19, 0.014), 'sash', waist_w, shade_of=fold(0))
        # the band over his left shoulder, across the chest and back to the right hip: the torso cut by a tilted plane, the loop laid on it
        tb = bmesh.new()  # (the torso alone, its muscles: what the band lies on, with no arm in the rays' way)
        loft(tb, [[ring_pt(V3(0, yo, z), 2 * math.pi * j / NR, W, Df, Db) for j in range(NR)] for z, W, Df, Db, yo in TOR]); loft(tb, tube_rings(NECKT[0], NECKT[1], 16))
        for c, r, rot, mir in BLOBS[:5]:
            for sd in (1, -1):
                R = Euler((rot[0], rot[1] * sd, rot[2] * sd)).to_matrix()
                for v in bmesh.ops.create_uvsphere(tb, u_segments=16, v_segments=10, radius=1.0)['verts']: v.co = V3(c[0] * sd, c[1], c[2]) + R @ V3(v.co.x * r[0], v.co.y * r[1], v.co.z * r[2])
        TBVH = BVHTree.FromBMesh(tb); tb.free()
        def smooth(P, k=3):
            for _ in range(k): P = [(P[i - 1] + P[i] * 2 + P[(i + 1) % len(P)]) / 4 for i in range(len(P))]
            return P
        def shoulder_band():
            C0 = V3(0.012, 0.0, 1.36); U = V3(0.33, 0, 0.55).normalized(); Vf = V3(0, -1, 0); Nn = U.cross(Vf).normalized(); n = 56; mid = []; ds = []
            for j in range(n):
                a = 2 * math.pi * j / n; d = U * math.cos(a) + Vf * math.sin(a); o = C0 + d * 0.7; best = None
                for e in (-0.05, -0.025, 0.0, 0.025, 0.05):  # (the outermost of five parallel rays across its width: it bridges the hollows)
                    hit = TBVH.ray_cast(o + Nn * e, -d, 0.7)
                    if hit[0] is not None and (best is None or hit[3] < best): best = hit[3]
                mid.append(o - d * ((best if best is not None else 0.5) - 0.018)); ds.append(d)
            mid = smooth(mid, 4); hw = 0.062
            ins = smooth([push_out(p - Nn * hw, 0.014) for p in mid], 3); ous = smooth([push_out(p + Nn * hw, 0.014) for p in mid], 3)
            loft(bm, [ins, ous, [p + d * 0.009 for p, d in zip(ous, ds)], [p + d * 0.009 for p, d in zip(ins, ds)]], closed=True)
        piece(shoulder_band, 'sash', mantle_w, shade_of=fold(0))
    kc = SASH[0][0].lerp(SASH[-1][0], 0.5); kd = V3(kc.x, kc.y, 0).normalized()
    def knot():
        R = Matrix.Rotation(math.atan2(kd.x, -kd.y), 3, 'Z')
        box(V3(kc.x, kc.y, KNOT_Z - 0.01) + kd * 0.016, (0.075, 0.04, 0.065) if VEE else (0.09, 0.045, 0.075), R, bev=0.42)
    piece(knot, 'sash', waist_w, shade_of=lambda p: 0.25)
    def ribbon(line, w0, w1, twist):
        n = len(line); rows = []
        for i, c in enumerate(line):
            u = i / (n - 1); tg = (line[min(i + 1, n - 1)] - line[max(i - 1, 0)]).normalized(); rd = V3(c.x, c.y, 0).normalized(); rd = (rd - tg * rd.dot(tg)).normalized(); wd = tg.cross(rd).normalized()
            R = Matrix.Rotation(twist * math.sin(u * math.pi * 1.3), 3, tg); wd = R @ wd; rd = R @ rd; hw = lerp(w0, w1, u) / 2; hc = 0.0035
            cut = V3(0, 0, 0.025) if i == n - 1 else V3(0, 0, 0)  # (the hem cut on a slant)
            rows.append([c + wd * hw + rd * hc + cut, c - wd * hw + rd * hc, c - wd * hw - rd * hc, c + wd * hw - rd * hc + cut])
        loft(bm, rows)
    for k, line in enumerate(SASH):
        piece(lambda line=line, k=k: ribbon(line, 0.085 if VEE else 0.1, 0.065 if VEE else 0.078, (0.18, -0.14, 0.22)[k % 3]), 'sash',
              chain_w(SASHB[k], ['Sash%d_%d' % (k, j + 1) for j in range(3)], 'Hips', 0.05), kind=2, shade_of=lambda p: 0.1 + 0.35 * (KNOT_Z - p.z))

    bm.normal_update(); bm.to_mesh(me); bm.free(); me.update()
    bpy.context.view_layer.objects.active = body; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
    me = body.data; print(hero, 'model', len(me.vertices), 'vertices', len(me.polygons), 'triangles; pieces', TRI)

    # ── 5. written: the game's space (x, z, -y) ──
    C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))); Ci = C.inverted()
    g3 = lambda v: [v.x, v.z, -v.y]
    bones = list(arm.bones); bi = {b.name: i for i, b in enumerate(bones)}; gi = {g.index: bi.get(g.name, -1) for g in body.vertex_groups}
    uvl = me.uv_layers.active.data; glw = me.attributes['glow'].data; kdat = me.attributes['kind'].data; key = {}; P = []; Nn = []; U = []; J4 = []; W4 = []; I = []; GLV = []; KV = []
    for p in me.polygons:
        for li in p.loop_indices:
            l = me.loops[li]; uv = uvl[li].uv; kk = (l.vertex_index, round(uv[0], 5), round(uv[1], 5)); j = key.get(kk)
            if j is None:
                v = me.vertices[l.vertex_index]; j = key[kk] = len(P); P.append(g3(v.co)); Nn.append(g3(v.normal)); U.append((uv[0], uv[1]))
                ws = sorted(((gi[g.group], g.weight) for g in v.groups if g.weight > 1e-4 and gi.get(g.group, -1) >= 0), key=lambda e: -e[1])[:4]; t = sum(w for _, w in ws) or 1
                q = [round(w / t * 255) for _, w in ws]
                if q: q[0] += 255 - sum(q)
                else: ws = [(bi['Hips'], 1)]; q = [255]
                J4.append([b for b, _ in ws] + [0] * (4 - len(ws))); W4.append(q + [0] * (4 - len(q))); GLV.append(round(max(0, min(1, glw[l.vertex_index].value)) * 255)); KV.append(kdat[l.vertex_index].value)
            I.append(j)
    write_rig(OUT + '.rig', P, Nn, U, J4, W4, GLV, I, len(bones))
    def gm(M): N_ = C @ M @ Ci; return [N_[r][c] for c in range(4) for r in range(4)]
    skel = {'scale': 1.0, 'look': 'shade', 'hero': hero, 'bones': [{'name': b.name, 'parent': bi[b.parent.name] if b.parent else -1, 'head': g3(b.head_local), 'tail': g3(b.tail_local), 'rest': gm(b.matrix_local)} for b in bones]}
    def G3(v): return [round(x, 5) for x in g3(v)]
    J = {'hip': G3(HIP), 'neck': G3(NECK), 'head': G3(HEADP)}
    for sd, S in ((1, 'L'), (-1, 'R')):
        G = L_(sd); J['sh' + S] = G3(G['sh']); J['el' + S] = G3(G['el']); J['ha' + S] = G3(G['wr']); J['hp' + S] = G3(G['hip']); J['kn' + S] = G3(G['knee']); J['an' + S] = G3(G['ankle'])
    skel['joints'] = J
    skel['eyes'] = []  # (its eyes are its own lit geometry: no painted eyes to put out, the figure's own eyes hidden under the model)
    skel['glowEyes'] = [G3(e) for e in EYES]
    skel['chains'] = CHAINS
    sh, el, wr, hp, kn, an = GL['sh'], GL['el'], GL['wr'], GL['hip'], GL['knee'], GL['ankle']
    gN = V3(0, HIP.y, sh.z + 0.05)
    skel['build'] = {'hipH': round(HIP.z, 4), 'torso': round((gN - HIP).length, 4), 'neck': round((HEADP - gN).length - 0.1, 4), 'headR': 0.1, 'ua': round((el - sh).length, 4), 'fa': round((wr - el).length, 4),
                     'th': round((kn - hp).length, 4), 'sh': round((an - kn).length + an.z, 4), 'sw': round(abs(sh.x), 4), 'hipW': round(abs(hp.x), 4), 'ankleH': round(an.z, 4), 'shDrop': round(NECK.z - sh.z, 4)}
    skel['stats'] = {'vertices': len(P), 'triangles': len(I) // 3, 'bones': len(bones), 'height': round(max(p[1] for p in P), 3)}
    json.dump(skel, open(OUT + '.rig.json', 'w'), indent=1)
    save_jpg(palette(hero), OUT + '.jpg')

    # ── the audit ──
    nv = len(P); glowN = sum(1 for g in GLV if g > 127)
    tail_ix = {bi[n] for n in bi if n.startswith('Tail')}; sash_ix = {bi[n] for n in bi if n.startswith('Sash')}
    def bleed(ixs, kind):
        return sum(1 for j in range(nv) if KV[j] != kind and any(J4[j][q] in ixs and W4[j][q] > 0 for q in range(4)))
    REQ = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Chest', 'Neck', 'Head'] + [n + s for s in 'LR' for n in ['Clavicle', 'UpperArm', 'UpperArmTwist', 'ForeArm', 'ForeArmTwist', 'Hand'] + [f + str(i) for f in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb') for i in (1, 2, 3)] + ['UpLeg', 'Leg', 'Foot', 'Toe']]
    missing = [n for n in REQ if n not in bi]
    # (the arms' twist: how evenly the forearm's vertices share ForeArm and ForeArmTwist along its length; a candy wrapper is a jump)
    fa, fat = bi['ForeArmL'], bi['ForeArmTwistL']; steps = []
    for xs in [lerp(X['el'], X['wr'], i / 6) for i in range(7)]:
        sel = [j for j in range(nv) if KV[j] == 0 and abs(P[j][0] - xs) < 0.012 and abs(P[j][1] - SH_Z) < 0.08]
        if sel: steps.append(round(sum(next((W4[j][q] for q in range(4) if J4[j][q] == fat), 0) for j in sel) / len(sel) / 255, 2))
    A_out = {'hero': hero, 'vertices': nv, 'triangles': len(I) // 3, 'glow_pct': round(100 * glowN / nv, 2), 'tail_bleed': bleed(tail_ix, 1), 'sash_bleed': bleed(sash_ix, 2),
             'bones': len(bones), 'core_bones': len(REQ) - len(missing), 'missing': missing, 'chains': [c['name'] for c in CHAINS], 'forearm_twist_share_elbow_to_wrist': steps,
             'height': skel['stats']['height'], 'build': skel['build']}
    print('AUDIT', json.dumps(A_out))
    assert A_out['tail_bleed'] == 0 and A_out['sash_bleed'] == 0 and not missing, 'audit failed'
    if 'test' in A: render_tests(hero, body, rig, OUT)
    return A_out

# ── tests: Eevee renders in a look like the game's (matte black, a white Fresnel rim, the glow lit), at rest and posed ──
def render_tests(hero, body, rig, OUT):
    D = A['test']; os.makedirs(D, exist_ok=True); sc = bpy.context.scene
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try: sc.render.engine = eng; break
        except Exception: pass
    sc.render.resolution_x = 900; sc.render.resolution_y = 1100; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.034, 0.022, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
    im = bpy.data.images.load(os.path.abspath(OUT + '.jpg'))
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; nt = mat.node_tree; N_ = nt.nodes; L = nt.links
    bsdf = N_['Principled BSDF']; tx = N_.new('ShaderNodeTexImage'); tx.image = im; L.new(tx.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = 0.85
    at = N_.new('ShaderNodeAttribute'); at.attribute_name = 'glow'; em = N_.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (1, 1, 1, 1)
    mul = N_.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 6.0; L.new(at.outputs['Fac'], mul.inputs[0]); L.new(mul.outputs[0], em.inputs['Strength'])
    lw = N_.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.5; mr = N_.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.62; mr.inputs['From Max'].default_value = 0.8
    mr.inputs['To Max'].default_value = 1.4; L.new(lw.outputs['Facing'], mr.inputs['Value']); em2 = N_.new('ShaderNodeEmission'); em2.inputs['Color'].default_value = (1, 1, 1, 1); L.new(mr.outputs['Result'], em2.inputs['Strength'])
    a1 = N_.new('ShaderNodeAddShader'); a2 = N_.new('ShaderNodeAddShader'); L.new(bsdf.outputs[0], a1.inputs[0]); L.new(em.outputs[0], a1.inputs[1]); L.new(a1.outputs[0], a2.inputs[0]); L.new(em2.outputs[0], a2.inputs[1])
    L.new(a2.outputs[0], N_['Material Output'].inputs['Surface']); body.data.materials.clear(); body.data.materials.append(mat)
    for u in body.data.uv_layers.active.data: u.uv = (u.uv[0], 1 - u.uv[1])
    def light(name, typ, loc, rot, en, col):
        ld = bpy.data.lights.new(name, typ); ld.energy = en; ld.color = col; o = bpy.data.objects.new(name, ld); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
        if typ == 'AREA': ld.size = 3
    light('key', 'SUN', (0, 0, 5), (math.radians(50), 0, math.radians(-35)), 2.6, (1.0, 0.78, 0.5))
    light('back', 'SUN', (0, 0, 5), (math.radians(-60), 0, math.radians(160)), 1.6, (0.75, 0.82, 1.0))
    floor = bpy.data.meshes.new('floor'); bmf = bmesh.new(); bmesh.ops.create_grid(bmf, x_segments=1, y_segments=1, size=4); bmf.to_mesh(floor); bmf.free(); fo = bpy.data.objects.new('floor', floor); sc.collection.objects.link(fo)
    fm = bpy.data.materials.new('f'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.04, 0.035, 0.03, 1); fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.35; floor.materials.append(fm)
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    Hh = max(v.co.z for v in body.data.vertices)
    def shot(name, loc, tgt, lens=50, ortho=None):
        co.location = loc; co.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        if ortho: cam.type = 'ORTHO'; cam.ortho_scale = ortho
        else: cam.type = 'PERSP'; cam.lens = lens
        sc.render.filepath = os.path.join(D, '%s_%s.png' % (hero, name)); bpy.ops.render.render(write_still=True)
    zc = Hh * 0.52
    shot('tpose_front', (0, -8, zc), (0, 0, zc), ortho=Hh * 1.15); shot('tpose_back', (0, 8, zc), (0, 0, zc), ortho=Hh * 1.15)
    # posed: arms down and bent, a stride, the forearms turned (the twist bones' share shows here)
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='POSE')
    def rot(n, axis, deg):
        pb_ = rig.pose.bones.get(n)
        if not pb_: return
        R0 = pb_.bone.matrix_local.to_3x3(); Rw = Matrix.Rotation(math.radians(deg), 3, axis); pb_.rotation_mode = 'QUATERNION'; pb_.rotation_quaternion = (R0.inverted() @ Rw @ R0).to_quaternion() @ pb_.rotation_quaternion
    for sd, S in ((1, 'L'), (-1, 'R')):
        rot('UpperArm' + S, 'Y', sd * 62); rot('ForeArm' + S, 'Z', -sd * 38); rot('ForeArmTwist' + S, 'X', sd * 45); rot('Hand' + S, 'X', sd * 20)
    rot('UpLegL', 'X', -24); rot('LegL', 'X', 30); rot('UpLegR', 'X', 12); rot('LegR', 'X', 22); rot('UpLegL', 'Y', -5); rot('UpLegR', 'Y', 5); rot('Spine1', 'Z', 8)
    bpy.ops.object.mode_set(mode='OBJECT')
    shot('pose_front', (0.6, -5.2, zc + 0.15), (0, 0, zc), lens=55)
    shot('pose_game', (-1.1, 3.6, Hh + 0.55), (0.1, 0, zc + 0.15), lens=40)  # (behind, over the right shoulder, a little high: the slice's camera)
    shot('pose_side', (5.2, 0.4, zc + 0.1), (0, 0, zc), lens=55)
    shot('head', (-0.75, -1.15, Hh - 0.07), (0, 0, Hh - 0.14), lens=85)
    shot('head_back', (0.9, 1.1, Hh + 0.05), (0, 0.05, Hh - 0.2), lens=70)

out = [build(h) for h in HEROES]
print('DONE', json.dumps(out))
