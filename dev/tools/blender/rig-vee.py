# Dev-only (2026-11-30): Studio-grade Blender 5.1 rigging pipeline for Vee's Nov 26 Meshy Combat sculpt.
# Preserves the full sculpted Meshy silhouette, leather puff sleeves, belt, chains, ragged white sash,
# combat boots, choppy bangs, AND sculpted layered ponytail (surgically detached from the left sleeve,
# swung cleanly behind her back, and isolated 100% onto Tail1..Tail6 with ZERO bleed onto the body!).
#
# Key guarantees enforced by audit at export:
#   - 0 non-ponytail vertices weighted to Tail* bones
#   - 0 ponytail vertices weighted to any arm/torso/leg bone
#   - 0 unweighted vertices
#   - Smooth linear swing-twist distribution on UpperArm/UpperArmTwist and ForeArm/ForeArmTwist
#   - Clean deltoid/shoulder & hip weight smoothing (zero shoulder peaking on 80 deg arm drop)
#   - Separated thin hanging waist cloth flaps rigged to Skirt chains (zero leg-to-leg stretching)
#   - Preserves sculpted 4K albedo + exports companion tangent-space normal (_n.jpg) & roughness (_r.jpg)
#   - Exact glow mask ONLY on sculpted white slit eyes + torso Weight circuit lines (zero glow on sash/chains/cuffs)
#   - Ponytail polish (2026-11-30): crown tufts laid back over the tie + a gentle 15 deg droop (no spikes above her crown);
#     volume normals from each Tail segment's cross-section (the white blotches on the back of the ponytail were the
#     shader's Fresnel rim on edge-on strand ribbons, not texture); hair-only UV mask -> obsidian albedo, satin zero-metal
#     roughness, sanitized normals (audited: no non-hair texel changes)
#
# Usage:
#   blender --background --python dev/tools/blender/rig-vee.py -- [in=<glb>] [out=models/vee_b] [tris=28000] [test=<prefix>]

import bpy, bmesh, sys, os, json, struct, math, zipfile, tempfile
import numpy as np
from mathutils import Vector, Matrix, Euler, kdtree
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
A = dict(a.split('=', 1) for a in argv if '=' in a)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
ZIP_PATH = os.path.join(ROOT, 'dev', 'refs', 'models-2026-11-26', 'characters', 'Meshy_models_20261126_140116.zip')
ZIP_ENTRY = 'Meshy_AI_Female_Character_Combat_20261126_image-to-3d-texture_510604fe/Meshy_AI_model.glb'
OUT_BASE = A.get('out', os.path.join(ROOT, 'models', 'vee_b'))
TARGET_TRIS = int(A.get('tris', 28000))
TEX_SIZE = int(A.get('texsize', 2048))
NORM_SIZE = int(A.get('normsize', 2048))
ROUGH_SIZE = int(A.get('roughsize', 1024))

tmp_glb = None
in_glb = A.get('in')
if not in_glb:
    tmp_glb = os.path.join(tempfile.gettempdir(), 'cs_vee_nov26_combat.glb')
    if not os.path.exists(tmp_glb):
        with zipfile.ZipFile(ZIP_PATH) as z:
            with z.open(ZIP_ENTRY) as src, open(tmp_glb, 'wb') as dst:
                dst.write(src.read())
    in_glb = tmp_glb

# Landmarks measured on Nov 26 Meshy Female Combat GLB (raw units: z up, -y front, +x left)
SOLE_RAW = -0.9527
TOP_RAW = 0.785       # crown of head (below ponytail arch)
HEIGHT_M = 1.74       # Vee's athletic height in meters (sole to skull crown)
K = HEIGHT_M / (TOP_RAW - SOLE_RAW)

L = lambda p: Vector((p[0] * K, p[1] * K, (p[2] - SOLE_RAW) * K))
RAW = lambda v: Vector((v.x / K, v.y / K, v.z / K + SOLE_RAW))

FIT = {
    'shoulder': [0.130, -0.015, 0.452],
    'elbow':    [0.315, -0.018, 0.452],
    'wrist':    [0.488, -0.020, 0.454],
    'neck':     [0.0,   -0.025, 0.535],
    'head':     [0.0,   -0.030, 0.668],
    'hip':      [0.088, -0.012, -0.055],
    'knee':     [0.158, -0.018, -0.430],
    'ankle':    [0.180,  0.002, -0.780],
    'toe':      [0.180, -0.115, -0.920],
    'tie':      [0.010,  0.042,  0.790],  # ponytail hair-tie pivot
}

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=in_glb)
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in objs:
    o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
if len(objs) > 1:
    bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Scale to real-world meters, sole at z = 0
ob.location = (0, 0, -SOLE_RAW * K)
ob.scale = (K, K, K)
bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
print(f'[vee] scale={K:.4f}, raw_tris={len(ob.data.polygons)}')

# Grab source PBR textures before any mesh ops
img_albedo = img_rough = img_normal = None
for m in ob.data.materials:
    if not m or not m.node_tree:
        continue
    for n in m.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            if n.inputs['Base Color'].links:
                fn = n.inputs['Base Color'].links[0].from_node
                if fn.type == 'TEX_IMAGE':
                    img_albedo = fn.image
            if n.inputs['Roughness'].links:
                fn = n.inputs['Roughness'].links[0].from_node
                if fn.type == 'SEPARATE_COLOR' and fn.inputs['Color'].links:
                    fn2 = fn.inputs['Color'].links[0].from_node
                    if fn2.type == 'TEX_IMAGE':
                        img_rough = fn2.image
                elif fn.type == 'TEX_IMAGE':
                    img_rough = fn.image
            if n.inputs['Normal'].links:
                fn = n.inputs['Normal'].links[0].from_node
                if fn.type == 'NORMAL_MAP' and fn.inputs['Color'].links:
                    fn2 = fn.inputs['Color'].links[0].from_node
                    if fn2.type == 'TEX_IMAGE':
                        img_normal = fn2.image

print('[vee] textures:',
      'albedo=' + (str(list(img_albedo.size)) if img_albedo else 'None'),
      'rough=' + (str(list(img_rough.size)) if img_rough else 'None'),
      'normal=' + (str(list(img_normal.size)) if img_normal else 'None'))

# ── 1. Detect fingers on full-res mesh before decimation ──
V_FULL = [v.co.copy() for v in ob.data.vertices]
def detect_fingers(sd):
    W = L(FIT['wrist'])
    W.x *= sd
    wx = abs(W.x)
    H = [c for c in V_FULL if c.x * sd > wx + 0.005 and abs(c.z - W.z) < 0.12 and abs(c.y - W.y) < 0.15]
    tipx = max(abs(c.x) for c in H)
    sc = wx + 0.78 * (tipx - wx)
    cut = [c for c in H if abs(abs(c.x) - sc) < 0.004]
    y0 = min(c.y for c in cut)
    y1 = max(c.y for c in cut)
    bw = (y1 - y0) / 4.0
    base = wx + 0.46 * (tipx - wx)
    out = {}
    for f, name in enumerate(['Index', 'Middle', 'Ring', 'Pinky']):
        a0 = y0 + f * bw
        a1 = a0 + bw
        m = 0.2 * bw
        P = [c for c in H if a0 + m <= c.y <= a1 - m and abs(c.x) > base - 0.02]
        tip = max(abs(c.x) for c in P)
        Lf = tip - base
        def at(s):
            sl = [c for c in P if abs(abs(c.x) - s) < 0.005] or P
            return Vector((sd * s, sum(c.y for c in sl) / len(sl), sum(c.z for c in sl) / len(sl)))
        out[name] = [at(base), at(base + 0.45 * Lf), at(base + 0.74 * Lf), at(tip - 0.004)]
    T = [c for c in H if c.y < y0 - 0.004 and abs(c.x) < sc]
    tt = max(T, key=lambda c: abs(c.x))
    root = Vector((sd * (wx + 0.02), W.y - 0.01, W.z - 0.01))
    def tat(f):
        g = root.lerp(tt, f)
        near = sorted(T, key=lambda c: (c - g).length)[:40]
        return sum(near, Vector()) / len(near)
    out['Thumb'] = [root, tat(0.35), tat(0.68), tt.copy()]
    return out

FING = {1: detect_fingers(1), -1: detect_fingers(-1)}
del V_FULL

# ── 2. Weld & clean UV-preserving decimation ──
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=1e-5)
bpy.ops.mesh.quads_convert_to_tris()
bpy.ops.object.mode_set(mode='OBJECT')

n0 = len(ob.data.polygons)
mod = ob.modifiers.new('dec', 'DECIMATE')
mod.decimate_type = 'COLLAPSE'
mod.ratio = min(1.0, TARGET_TRIS / max(1, n0))
mod.delimit = {'UV'}
mod.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier='dec')
# Second gentle pass without UV lock only if UV seams prevented reaching budget
if len(ob.data.polygons) > TARGET_TRIS * 1.25:
    mod2 = ob.modifiers.new('dec2', 'DECIMATE')
    mod2.decimate_type = 'COLLAPSE'
    mod2.ratio = TARGET_TRIS / len(ob.data.polygons)
    mod2.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='dec2')

me = ob.data
for p in me.polygons:
    p.use_smooth = True
print(f'[vee] decimated {n0} -> {len(me.polygons)} tris, {len(me.vertices)} verts')

# ── 3. Load albedo pixels into numpy for luminance / sash / glow analysis ──
TW, TH = img_albedo.size
PX = np.empty(TW * TH * 4, dtype=np.float32)
img_albedo.pixels.foreach_get(PX)
PX = PX.reshape(TH, TW, 4)
LUM = PX[:, :, 0] * 0.299 + PX[:, :, 1] * 0.587 + PX[:, :, 2] * 0.114

def sample_lum(u, v):
    ix = min(TW - 1, max(0, int(u * TW)))
    iy = min(TH - 1, max(0, int(v * TH)))
    return float(LUM[iy, ix])

# ── 4. Surgical separation of the REAL Sculpted Meshy Ponytail ──
# Inspect each vertex in RAW model units:
#   - Above skull crown / tie (z > 0.785) -> ponytail!
#   - Behind head & back & left shoulder (y > 0.068 and x > 0.04 and z > -0.55) -> ponytail!
#   - Far left tail strands outside body/sleeve below arm (x > 0.245 and z < 0.34 and z > -0.55 and y > -0.02) -> ponytail!
#   - High tail arch curving up & left behind hair tie (z > 0.55 and x > 0.11 and y > 0.03) -> ponytail!
#   - Protect skull + bangs + face (ellipsoid around head center) AND left arm/sleeve (y <= 0.068, z in [0.33, 0.56])!
def is_ponytail_raw(r):
    # Hair-tie center around (0.01, 0.042, 0.790). Keep skull + hair-tie + bangs strictly on Head!
    dx = (r.x - 0.0) / 0.125
    dy = (r.y - (-0.025)) / 0.125
    dz = (r.z - 0.675) / 0.132
    in_skull = (dx * dx + dy * dy + dz * dz) < 1.0
    if in_skull and r.z < 0.795:
        return False
    # Above hair tie: all soaring ponytail arches
    if r.z >= 0.795:
        return True
    # Upper tail sweep behind head/neck/upper-back (above left arm)
    if r.z >= 0.555 and (r.y > 0.065 or (r.x > 0.125 and r.y > 0.015)):
        return True
    # Behind the left arm/sleeve (catches the 1 inner hair strand brushing behind left arm strap at y ~ 0.055!)
    if 0.320 <= r.z < 0.555 and r.x > 0.05:
        if r.y > 0.068:
            return True
        if 0.155 <= r.x <= 0.255 and r.y > 0.048 and r.z < 0.48:
            return True
    # Below the left arm down to mid-thigh: trailing ponytail strands behind & to the left of body
    if -0.56 <= r.z < 0.320:
        if r.x > 0.235 and r.y > -0.04:
            return True
        if r.x > 0.145 and r.y > 0.062:
            return True
        if r.x > 0.070 and r.y > 0.090:
            return True
    return False

bm = bmesh.new()
bm.from_mesh(me)
bm.verts.ensure_lookup_table()
bm.faces.ensure_lookup_table()

tail_v = [is_ponytail_raw(RAW(v.co)) for v in bm.verts]
tail_f = [sum(tail_v[v.index] for v in f.verts) >= 2 for f in bm.faces]

# Grow/clean isolated tiny speckles across boundary via topological islands
def split_islands(faces_subset):
    fset = set(f.index for f in faces_subset)
    seen = set()
    out = []
    for f0 in faces_subset:
        if f0.index in seen:
            continue
        st = [f0]
        seen.add(f0.index)
        isl = []
        while st:
            f = st.pop()
            isl.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if g.index in fset and g.index not in seen:
                        seen.add(g.index)
                        st.append(g)
        out.append(isl)
    out.sort(key=len, reverse=True)
    return out

# Build TWO completely independent Blender objects: ob_body and ob_tail!
bm_tail = bm.copy()
bm_tail.faces.ensure_lookup_table()
bmesh.ops.delete(bm_tail, geom=[f for i, f in enumerate(bm_tail.faces) if not tail_f[i]], context='FACES')
bm_tail.verts.ensure_lookup_table()
bmesh.ops.delete(bm_tail, geom=[v for v in bm_tail.verts if not v.link_faces], context='VERTS')
# Keep ONLY the main connected sculpted ponytail island (drops tiny detached stray tip slivers!)
bm_tail.faces.ensure_lookup_table()
tail_isls = split_islands(list(bm_tail.faces))
drop_tail = [f for isl in tail_isls[1:] for f in isl]
if drop_tail:
    bmesh.ops.delete(bm_tail, geom=drop_tail, context='FACES')
    bmesh.ops.delete(bm_tail, geom=[v for v in bm_tail.verts if not v.link_faces], context='VERTS')
# Cap small boundary holes on ponytail root
open_e = [e for e in bm_tail.edges if len(e.link_faces) == 1]
if open_e:
    bmesh.ops.holes_fill(bm_tail, edges=open_e, sides=24)
bmesh.ops.triangulate(bm_tail, faces=bm_tail.faces)


bm_body = bm
bmesh.ops.delete(bm_body, geom=[f for i, f in enumerate(bm_body.faces) if tail_f[i]], context='FACES')
bm_body.verts.ensure_lookup_table()
bmesh.ops.delete(bm_body, geom=[v for v in bm_body.verts if not v.link_faces], context='VERTS')
bm_body.faces.ensure_lookup_table()
body_isls = split_islands(list(bm_body.faces))
# Keep only the main body island (removes any detached floating hair tip scraps!)
drop_body = [f for isl in body_isls[1:] for f in isl]
if drop_body:
    bmesh.ops.delete(bm_body, geom=drop_body, context='FACES')
    bmesh.ops.delete(bm_body, geom=[v for v in bm_body.verts if not v.link_faces], context='VERTS')

# Mirror-symmetry cleanup on the left arm/sleeve (+X): her right arm (-X) is 100% untouched by the ponytail,
# so any stray fused hair fin poking >1.6 cm outside the mirrored right-arm silhouette in the left-arm box is snipped cleanly!
bm_body.verts.ensure_lookup_table()
bm_body.faces.ensure_lookup_table()
r_arm_pts = [Vector((-v.co.x, v.co.y, v.co.z)) for v in bm_body.verts if RAW(v.co).x < -0.11 and 0.24 <= RAW(v.co).z <= 0.62]
if r_arm_pts:
    kd_ra = kdtree.KDTree(len(r_arm_pts))
    for idx_ra, pt_ra in enumerate(r_arm_pts):
        kd_ra.insert(pt_ra, idx_ra)
    kd_ra.balance()
    stray_arm_v = set()
    for v in bm_body.verts:
        r = RAW(v.co)
        if r.x > 0.145 and 0.26 <= r.z <= 0.58:
            _, _, dist_m = kd_ra.find(v.co)
            if dist_m > 0.016:
                stray_arm_v.add(v.index)
    if stray_arm_v:
        stray_f = [f for f in bm_body.faces if any(v.index in stray_arm_v for v in f.verts)]
        bmesh.ops.delete(bm_body, geom=stray_f, context='FACES')
        bm_body.verts.ensure_lookup_table()
        bmesh.ops.delete(bm_body, geom=[v for v in bm_body.verts if not v.link_faces], context='VERTS')
        bm_body.faces.ensure_lookup_table()
        body_isls2 = split_islands(list(bm_body.faces))
        drop_b2 = [f for isl in body_isls2[1:] for f in isl]
        if drop_b2:
            bmesh.ops.delete(bm_body, geom=drop_b2, context='FACES')
            bmesh.ops.delete(bm_body, geom=[v for v in bm_body.verts if not v.link_faces], context='VERTS')
        print(f'[vee] mirror-symmetry left-arm cleanup removed {len(stray_arm_v)} stray hair verts ({len(stray_f)} faces)')

# Cleanly cap tiny surgical cuts on back of left sleeve / skull tie
open_eb = [e for e in bm_body.edges if len(e.link_faces) == 1]
if open_eb:
    bmesh.ops.holes_fill(bm_body, edges=open_eb, sides=24)
bmesh.ops.triangulate(bm_body, faces=bm_body.faces)

# Swing the sculpted ponytail cleanly BEHIND Vee's back around the hair-tie pivot!
# Blender axes: +X is left, +Y is back, +Z is up -> +Z rotation swings +X (left) cleanly toward +Y (back)!
TIE_M = L(FIT['tie'])
rot_tail = Euler((math.radians(8.0), math.radians(10.0), math.radians(38.0)), 'XYZ').to_matrix().to_4x4()
xform_tail = Matrix.Translation(TIE_M + Vector((-0.015, 0.035, 0.0))) @ rot_tail @ Matrix.Translation(-TIE_M)
for v in bm_tail.verts:
    v.co = xform_tail @ v.co

# Graceful cascade (2026-11-30): the side-ponytail's tall upper arch & thin tip strands stayed pitched up after the yaw,
# poking jagged shards ~14 cm above her crown in the front view. Lay them back over the tie: every vertex above the tie
# that points more upright than BEND_MAX (or leans forward over her crown) is swung back about the tie's X axis toward
# that angle (+Z rolls into +Y), keeping its distance from the tie, by a weight that grows smoothly with its height and
# eases off with horizontal distance from the tie, so the crown tufts lie back into the arch that sweeps down her back
# (no squashed plateau, no kink where the bend meets the untouched hanging strands).
BEND_MAX = math.radians(float(A.get('tailbend', 72.0)))
PIV = TIE_M + Vector((-0.015, 0.035, 0.0))
pulled = 0
z_before = max(v.co.z for v in bm_tail.verts)
def _ss(a_, b_, x_):
    t_ = max(0.0, min(1.0, (x_ - a_) / (b_ - a_)))
    return t_ * t_ * (3.0 - 2.0 * t_)
for v in bm_tail.verts:
    r_ = v.co - PIV
    if r_.z <= 0.0:
        continue
    hd = math.hypot(r_.x, r_.y)
    # polar angle in the YZ plane about the tie: 0 = straight up, 90 deg = straight back. Anything more upright (or leaning
    # forward over the crown) than BEND_MAX is swung back toward it, keeping its distance from the tie (no squash, no plateau)
    al = math.atan2(r_.y, r_.z)
    if al >= BEND_MAX:
        continue
    w_ = _ss(0.0, 0.08, r_.z) * (1.0 - 0.55 * _ss(0.16, 0.40, hd))
    if w_ < 1e-4:
        continue
    al2 = al + (BEND_MAX - al) * w_
    ryz = math.hypot(r_.y, r_.z)
    if ryz * math.cos(al2) > r_.z:
        continue  # (a forward-leaning knot strand low on the tie: a partial swing would LIFT it; leave it be)
    v.co = PIV + Vector((r_.x, ryz * math.sin(al2), ryz * math.cos(al2)))
    pulled += 1
# ...and the whole high arch pitched gently down over her back about the tie (+Y rolls into -Z), full above the tie and
# fading smoothly to nothing 40 cm below it, so the arch droops into a cascade (in-game her idle head tilts ~13 deg back and
# lifted a level arch into a wing) while the long hanging tail keeps its clearance from her back
DROOP = math.radians(float(A.get('taildroop', 15.0)))
for v in bm_tail.verts:
    r_ = v.co - PIV
    th = DROOP * _ss(-0.40, -0.04, r_.z)
    if th < 1e-5:
        continue
    c_, s_ = math.cos(th), math.sin(th)
    v.co = PIV + Vector((r_.x, r_.y * c_ + r_.z * s_, r_.z * c_ - r_.y * s_))
print(f'[vee] ponytail cascade: bent {pulled} crown verts back over the tie; top z {z_before:.3f} -> {max(v.co.z for v in bm_tail.verts):.3f}')

bm_body.to_mesh(me)
bm_body.free()
me.update()
for p in me.polygons:
    p.use_smooth = True

me_tail = bpy.data.meshes.new('VeePonytail')
bm_tail.to_mesh(me_tail)
bm_tail.free()
me_tail.update()
for p in me_tail.polygons:
    p.use_smooth = True
if ob.data.materials:
    me_tail.materials.append(ob.data.materials[0])
ob_tail = bpy.data.objects.new('VeePonytail', me_tail)
bpy.context.scene.collection.objects.link(ob_tail)
print(f'[vee] separated cleanly: body={len(me.polygons)} tris, ponytail={len(me_tail.polygons)} tris')

# ── 5. Compute ponytail 6-bone centerline directly from the swung sculpted ponytail! ──
tail_pts_all = [v.co.copy() for v in me_tail.vertices]
z_top_t = max(c.z for c in tail_pts_all)
z_bot_t = min(c.z for c in tail_pts_all)
# Build smooth 7-point spine from hair-tie -> crest -> flowing down behind her back
tail_spine = [TIE_M.copy()]
# Crest point above tie
crest_vs = [c for c in tail_pts_all if c.z > z_top_t - 0.14]
if crest_vs:
    crest = sum(crest_vs, Vector()) / len(crest_vs)
    tail_spine.append(Vector((crest.x * 0.6, max(TIE_M.y + 0.06, crest.y), max(TIE_M.z + 0.06, crest.z - 0.03))))
else:
    tail_spine.append(TIE_M + Vector((0.0, 0.08, 0.07)))
# 5 evenly spaced slices from upper sweep down to near tip
z_start = tail_spine[-1].z - 0.05
z_end = z_bot_t + 0.08
for si in range(5):
    u = (si + 1) / 5.0
    z_slice = z_start + (z_end - z_start) * u
    band = [c for c in tail_pts_all if abs(c.z - z_slice) < 0.07]
    if band:
        avg = sum(band, Vector()) / len(band)
        tail_spine.append(Vector((avg.x, avg.y, z_slice)))
    else:
        tail_spine.append(tail_spine[-1] + Vector((0.0, 0.01, -0.18)))
print('[vee] ponytail 6-bone chain:', [[round(x, 3) for x in p] for p in tail_spine])

# ── 5b. Volumetric hair normals: the in-game "white blotches" on the back of the ponytail were NOT texture (a flat grey albedo
# kept them, RTX 4090 probe 2026-11-30): they were modelskin.js's Fresnel rim (|N.V| < 0.18) firing across whole faces of the
# thin layered strand ribbons, seen near edge-on from behind. Hair cards in games shade as one volume: bend every ponytail
# normal toward the outward normal of its own cross-section round the Tail spine (and wind each face to agree), so the rim
# traces only the ponytail's true silhouette and the strands read as one lush sculpted mass. Stored as 'hair_n', exported
# in place of v.normal.
HAIR_RAD = float(A.get('hairrad', 0.9))
HAIR_P = float(A.get('hairp', 3.0))  # (measured on the RTX 4090, back close: tail verts in the rim band 15.1% -> 10.3% carried with the head)
bm_h = bmesh.new(); bm_h.from_mesh(me_tail)
bm_h.verts.ensure_lookup_table(); bm_h.faces.ensure_lookup_table()
rad = []; dsp = []; seg_of = []; off_of = []
for v in bm_h.verts:
    best_ = (1e9, 0, None)
    for j in range(len(tail_spine) - 1):
        a_, b_ = tail_spine[j], tail_spine[j + 1]
        ab = b_ - a_
        t_ = max(0.0, min(1.0, (v.co - a_).dot(ab) / max(1e-9, ab.dot(ab))))
        d_ = (v.co - (a_ + ab * t_)).length
        if d_ < best_[0]:
            best_ = (d_, j, a_ + ab * t_)
    seg_of.append(best_[1]); off_of.append(v.co - best_[2]); dsp.append(best_[0])
# The ponytail's cross-section is a wide flat fan, not a tube: fit each segment's cross-section ellipse (PCA of the offsets
# in the plane across the bone) and take the ellipse's gradient as the volume normal, so the fan's broad faces face out
# (no rim) and only its true edges turn edge-on (the rim's silhouette line)
SEG_E = {}
for j in range(len(tail_spine) - 1):
    ax_ = (tail_spine[j + 1] - tail_spine[j]).normalized()
    ref_ = Vector((1.0, 0.0, 0.0)) if abs(ax_.x) < 0.9 else Vector((0.0, 1.0, 0.0))
    u0 = (ref_ - ax_ * ref_.dot(ax_)).normalized(); u1 = ax_.cross(u0)
    pts = [(o.dot(u0), o.dot(u1)) for o, sj in zip(off_of, seg_of) if sj == j]
    if len(pts) < 8:
        SEG_E[j] = (u0, u1, 0.03, 0.03); continue
    P_ = np.array(pts); C_ = np.cov(P_.T)
    ev_, evec_ = np.linalg.eigh(C_)
    e1 = u0 * float(evec_[0, 0]) + u1 * float(evec_[1, 0]); e2 = u0 * float(evec_[0, 1]) + u1 * float(evec_[1, 1])
    SEG_E[j] = (e1, e2, max(0.004, math.sqrt(max(ev_[0], 1e-8))), max(0.004, math.sqrt(max(ev_[1], 1e-8))))
for o, j in zip(off_of, seg_of):
    e1, e2, s1, s2 = SEG_E[j]
    # superellipse |x/s1|^P + |y/s2|^P (P = 2: the ellipse; higher: flatter faces, the turn only near the fan's edges)
    x1, x2 = o.dot(e1) / s1, o.dot(e2) / s2
    g_ = e1 * (math.copysign(abs(x1) ** (HAIR_P - 1.0), x1) / s1) + e2 * (math.copysign(abs(x2) ** (HAIR_P - 1.0), x2) / s2)
    rad.append(g_.normalized() if g_.length > 1e-9 else (o.normalized() if o.length > 1e-6 else Vector((0.0, 1.0, 0.0))))
print('[vee] ponytail cross-section ellipses (thin, wide cm):', [(round(SEG_E[j][2] * 100, 1), round(SEG_E[j][3] * 100, 1)) for j in sorted(SEG_E)])
bm_h.normal_update()
flip_h = [f for f in bm_h.faces if f.normal.dot(sum((rad[v.index] for v in f.verts), Vector())) < 0.0]
bmesh.ops.reverse_faces(bm_h, faces=flip_h)
bm_h.normal_update()
hair_n = []
facing = 0
for v in bm_h.verts:
    g_ = v.normal.copy()
    if g_.dot(rad[v.index]) < 0.0:
        g_ = -g_
    t_r = max(0.0, min(1.0, (dsp[v.index] - 0.004) / 0.021))
    wr = HAIR_RAD * t_r * t_r * (3.0 - 2.0 * t_r)
    n_ = g_ * (1.0 - wr) + rad[v.index] * wr
    n_ = n_.normalized() if n_.length > 1e-6 else g_
    hair_n.append(n_)
    facing += n_.dot(rad[v.index]) > 0.5
bm_h.to_mesh(me_tail); bm_h.free(); me_tail.update()
for p in me_tail.polygons:
    p.use_smooth = True
(me_tail.attributes.get('hair_n') or me_tail.attributes.new('hair_n', 'FLOAT_VECTOR', 'POINT')).data.foreach_set('vector', [c for n_ in hair_n for c in n_])
print(f'[vee] hair volume normals: wound {len(flip_h)} faces outward; {facing}/{len(hair_n)} normals within 60deg of radial (blend {HAIR_RAD})')

# ── 6. Detect thin hanging waist cloth flaps on ob_body BEFORE bone-heat ──
# Look at zoom_waist_front/back:
# Below the crotch (z_raw < -0.10 -> z_m < 0.86m) down to calf (z_raw > -0.52 -> z_m > 0.43m),
# the ragged white sash & black triangular hip flaps are THIN open sheets (thickness < 3.5 cm),
# whereas the trousers are solid thigh cylinders (thickness ~ 11-15 cm).
# We mark thin hanging cloth cleanly and split boundary edges below crotch so flaps never tear between thighs!
uvl_b = me.uv_layers.active.data
nVb = len(me.vertices)
vl_b = np.zeros(nVb); vc_b = np.zeros(nVb)
for p in me.polygons:
    for li in p.loop_indices:
        vi = me.loops[li].vertex_index
        vl_b[vi] += sample_lum(*uvl_b[li].uv)
        vc_b[vi] += 1
vl_b /= np.maximum(vc_b, 1)

Z_BELT_M = L([0, 0, 0.08]).z
Z_CROTCH_M = L([0, 0, -0.11]).z
Z_HEM_M = L([0, 0, -0.54]).z

bvh_b = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())
kd_b = kdtree.KDTree(nVb)
for v in me.vertices:
    kd_b.insert(v.co, v.index)
kd_b.balance()

cloth_raw = np.zeros(nVb, dtype=np.float32)
for v in me.vertices:
    if Z_HEM_M <= v.co.z <= Z_BELT_M - 0.02:
        # Thin shell check along inward normal
        hit = bvh_b.ray_cast(v.co - v.normal * 0.002, -v.normal, 0.45)
        is_thin = (hit[0] is None) or (hit[3] < 0.032)
        # Also catch the central white sash hanging between the thighs (|x| < 0.12, below crotch, bright)
        between_legs_sash = (v.co.z < Z_CROTCH_M + 0.03) and (vl_b[v.index] > 0.38) and (abs(v.co.x) < 0.24)
        if is_thin or between_legs_sash:
            cloth_raw[v.index] = 1.0

# Smooth vote within 2cm to remove single-vertex speckle
cloth_v = np.zeros(nVb, dtype=bool)
for v in me.vertices:
    if Z_HEM_M <= v.co.z <= Z_BELT_M - 0.02:
        nbrs = [i for _, i, _ in kd_b.find_range(v.co, 0.020)]
        if nbrs and float(np.mean(cloth_raw[nbrs])) > 0.5:
            cloth_v[v.index] = True

# Split edges where cloth meets trousers below the upper hip so hanging hems separate cleanly from thighs!
bm_sp = bmesh.new()
bm_sp.from_mesh(me)
bm_sp.verts.ensure_lookup_table()
bm_sp.faces.ensure_lookup_table()
face_cloth = [sum(cloth_v[v.index] for v in f.verts) >= 2 and f.calc_center_median().z < Z_BELT_M - 0.04 for f in bm_sp.faces]
split_edges = [
    e for e in bm_sp.edges
    if len(e.link_faces) == 2
    and face_cloth[e.link_faces[0].index] != face_cloth[e.link_faces[1].index]
    and e.link_faces[0].calc_center_median().z < Z_CROTCH_M + 0.02
    and e.link_faces[1].calc_center_median().z < Z_CROTCH_M + 0.02
]
bmesh.ops.split_edges(bm_sp, edges=split_edges)
# Store vertex cloth mask attribute (0..1) on mesh so it survives edge split & join!
cl_lay = bm_sp.verts.layers.float.new('cloth_m')
bm_sp.faces.ensure_lookup_table()
# Keep only cloth islands with >= 30 faces
seen_f = set()
for f0 in bm_sp.faces:
    if not face_cloth[f0.index] or f0.index in seen_f:
        continue
    st = [f0]; seen_f.add(f0.index); isl = []
    while st:
        f = st.pop(); isl.append(f)
        for e in f.edges:
            for g in e.link_faces:
                if face_cloth[g.index] and g.index not in seen_f:
                    seen_f.add(g.index); st.append(g)
    if len(isl) >= 30:
        for f in isl:
            for v in f.verts:
                v[cl_lay] = 1.0
bm_sp.to_mesh(me)
bm_sp.free()
me.update()
print(f'[vee] waist cloth split along {len(split_edges)} edges; cloth verts={int(sum(1 for d in me.attributes["cloth_m"].data if d.value > 0.5))}')

# ── 7. Build the 57-bone core skeleton FIRST (so ARMATURE_AUTO NEVER sees Tail* or Skirt*!) ──
sh = L(FIT['shoulder']); el = L(FIT['elbow']); wr = L(FIT['wrist'])
hp = L(FIT['hip']); kn = L(FIT['knee']); an = L(FIT['ankle'])
NECK = L(FIT['neck']); HEAD = L(FIT['head']); TOE_L = L(FIT['toe'])
HIP = Vector((0.0, hp.y, hp.z + 0.04))

def mir(v, sd):
    return Vector((abs(v.x) * sd, v.y, v.z))

arm = bpy.data.armatures.new('rig')
rig = bpy.data.objects.new('rig', arm)
bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
E = arm.edit_bones
B = {}

def add_bone(name, h, t, parent=None, conn=False, roll_up=None, deform=True):
    b = E.new(name)
    b.head = h
    b.tail = t
    if roll_up is not None:
        b.align_roll(roll_up)
    if parent:
        b.parent = B[parent]
        b.use_connect = conn
    b.use_deform = deform
    B[name] = b
    return b

UP = Vector((0, 0, 1))
FWD = Vector((0, -1, 0))
s1 = HIP.lerp(NECK, 0.30)
s2 = HIP.lerp(NECK, 0.58)
s3 = HIP.lerp(NECK, 0.82)
add_bone('Hips', HIP, HIP + Vector((0, 0, 0.08)), roll_up=FWD)
add_bone('Spine', HIP, s1, 'Hips', roll_up=FWD)
add_bone('Spine1', s1, s2, 'Spine', True, FWD)
add_bone('Spine2', s2, s3, 'Spine1', True, FWD)
add_bone('Chest', s3, NECK, 'Spine2', True, FWD)
add_bone('Neck', NECK, NECK.lerp(HEAD, 0.55), 'Chest', True, FWD)
add_bone('Head', NECK.lerp(HEAD, 0.55), HEAD + (HEAD - NECK).normalized() * 0.12, 'Neck', True, FWD)

for sd, S in ((1, 'L'), (-1, 'R')):
    S0 = mir(sh, sd); E0 = mir(el, sd); W0 = mir(wr, sd)
    cl0 = Vector((sd * 0.032, NECK.y + 0.008, S0.z + 0.008))
    add_bone('Clavicle' + S, cl0, S0, 'Chest', False, UP)
    # During ARMATURE_AUTO, set Twist bones deform=False so UpperArm/ForeArm capture clean single-segment volumes,
    # then we split twist weights analytically with smooth linear ramp!
    add_bone('UpperArm' + S, S0, E0, 'Clavicle' + S, True, UP, deform=True)
    add_bone('UpperArmTwist' + S, S0.lerp(E0, 0.5), E0, 'UpperArm' + S, False, UP, deform=False)
    add_bone('ForeArm' + S, E0, W0, 'UpperArm' + S, True, UP, deform=True)
    add_bone('ForeArmTwist' + S, E0.lerp(W0, 0.5), W0, 'ForeArm' + S, False, UP, deform=False)
    F = FING[sd]
    kn0 = sum((F[n][0] for n in ('Index', 'Middle', 'Ring', 'Pinky')), Vector()) / 4.0
    add_bone('Hand' + S, W0, kn0, 'ForeArm' + S, True, UP, deform=True)
    for n, c in F.items():
        for j in range(3):
            add_bone(n + str(j + 1) + S, c[j], c[j + 1], ('Hand' + S) if j == 0 else (n + str(j) + S), j > 0, UP if n != 'Thumb' else FWD)
    H0 = mir(hp, sd); K0 = mir(kn, sd); A0 = mir(an, sd)
    T0 = Vector((A0.x, TOE_L.y, TOE_L.z))
    T1 = Vector((A0.x, T0.y - 0.06, T0.z))
    add_bone('UpLeg' + S, H0, K0, 'Hips', False, FWD)
    add_bone('Leg' + S, K0, A0, 'UpLeg' + S, True, FWD)
    add_bone('Foot' + S, A0, T0, 'Leg' + S, True, UP)
    add_bone('Toe' + S, T0, T1, 'Foot' + S, True, UP)

bpy.ops.object.mode_set(mode='OBJECT')

# ── 8. Run Blender bone-heat ONLY on ob_body + 57 core bones (ZERO Tail/Skirt bleed!) ──
bpy.ops.object.select_all(action='DESELECT')
ob.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')

me = ob.data
def wts_of(obj, v):
    return [(g.group, g.weight) for g in v.groups if g.weight > 1e-5]

empty = [v.index for v in me.vertices if not wts_of(ob, v)]
print(f'[vee] core body bone-heat: unweighted={len(empty)} of {len(me.vertices)}')
if empty:
    full = [v.index for v in me.vertices if wts_of(ob, v)]
    kd_w = kdtree.KDTree(len(full))
    for i in full:
        kd_w.insert(me.vertices[i].co, i)
    kd_w.balance()
    for i in empty:
        _, j, _ = kd_w.find(me.vertices[i].co)
        for g, w in wts_of(ob, me.vertices[j]):
            ob.vertex_groups[g].add([i], w, 'REPLACE')

# ── 9. Restore exact bone hierarchy (UpperArm -> UpperArmTwist -> ForeArm -> ForeArmTwist -> Hand)
#        and add Tail1..6 + Skirt chains AFTER core bone-heat! ──
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
E = arm.edit_bones
for sd, S in ((1, 'L'), (-1, 'R')):
    S0 = mir(sh, sd); E0 = mir(el, sd); W0 = mir(wr, sd)
    ua = E['UpperArm' + S]; uat = E['UpperArmTwist' + S]
    fa = E['ForeArm' + S]; fat = E['ForeArmTwist' + S]; ha = E['Hand' + S]
    ua.tail = S0.lerp(E0, 0.5)
    uat.parent = ua; uat.use_connect = True; uat.head = S0.lerp(E0, 0.5); uat.tail = E0; uat.use_deform = True
    fa.parent = uat; fa.use_connect = True; fa.head = E0; fa.tail = E0.lerp(W0, 0.5)
    fat.parent = fa; fat.use_connect = True; fat.head = E0.lerp(W0, 0.5); fat.tail = W0; fat.use_deform = True
    ha.parent = fat; ha.use_connect = True

# Add Tail1..6 along exact swung ponytail centerline
par_t = E['Head']
for j in range(len(tail_spine) - 1):
    bt = E.new(f'Tail{j + 1}')
    bt.head = tail_spine[j]
    bt.tail = tail_spine[j + 1]
    bt.parent = par_t
    bt.use_connect = (j > 0)
    # (roll FWD, the convention the game's Tail follow/sim is built on: a roll carried round the bend (dir x X) or +X left the
    # in-game chain twisted ~90 deg off its bind and flung the ponytail up. Tail1 must therefore never run parallel to FWD:
    # the crest point keeps it pitched up-back off the tie, 2026-11-30)
    bt.align_roll(FWD)
    par_t = bt

# Build 6 skirt chains round the belt for the separated hanging waist cloth flaps
SKIRT_N = 6
SKIRT_SEG = 3
cl_attr = me.attributes['cloth_m'].data
cloth_cos = [me.vertices[i].co.copy() for i in range(len(me.vertices)) if cl_attr[i].value > 0.5]
SKIRT_RINGS = []
for ci in range(SKIRT_N):
    th_ = 2.0 * math.pi * ci / SKIRT_N
    dx, dy = math.sin(th_), -math.cos(th_)
    q = [c for c in cloth_cos if math.cos(math.atan2(c.x, -c.y) - th_) > math.cos(math.pi / SKIRT_N * 1.15)]
    if len(q) < 12:
        continue
    zlo = min(c.z for c in q)
    seg = []
    for fj in range(SKIRT_SEG + 1):
        f = fj / SKIRT_SEG
        z = Z_BELT_M + (zlo - Z_BELT_M) * f
        band = [c for c in q if abs(c.z - z) < 0.05] or q
        r = sum(math.hypot(c.x, c.y) for c in band) / len(band) - 0.010
        seg.append(Vector((dx * r, dy * r, z)))
    SKIRT_RINGS.append((ci, seg))
    par_s = E['Hips']
    for sj in range(SKIRT_SEG):
        bs = E.new(f'Skirt{ci}_{sj + 1}')
        bs.head = seg[sj]
        bs.tail = seg[sj + 1]
        bs.parent = par_s
        bs.use_connect = (sj > 0)
        bs.align_roll(FWD)
        par_s = bs

bpy.ops.object.mode_set(mode='OBJECT')
print(f'[vee] total bones: {len(arm.bones)} (skirt chains: {len(SKIRT_RINGS)})')

# ── 10. Analytic smooth swing-twist weights + deltoid/hip smoothing + skirt weighting on ob_body ──
def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / max(1e-6, b - a)))
    return t * t * (3.0 - 2.0 * t)

def get_vg(obj, name):
    return obj.vertex_groups.get(name) or obj.vertex_groups.new(name=name)

# Build vertex adjacency on ob_body for surgical smoothing
bm_adj = bmesh.new(); bm_adj.from_mesh(me); bm_adj.verts.ensure_lookup_table()
ADJ = [[e.other_vert(v).index for e in v.link_edges] for v in bm_adj.verts]
bm_adj.free()

# 10a. Smooth shoulder/deltoid & hip-socket weights (4 Laplacian passes ONLY in joint transition zones)
def v_weights_dict(obj, vi):
    return {obj.vertex_groups[g.group].name: g.weight for g in obj.data.vertices[vi].groups if g.weight > 1e-5}

W_ALL = [v_weights_dict(ob, i) for i in range(len(me.vertices))]
shL = mir(sh, 1); shR = mir(sh, -1); hpL = mir(hp, 1); hpR = mir(hp, -1)
smooth_mask = [
    ((v.co - shL).length < 0.13) or ((v.co - shR).length < 0.13)
    or ((v.co - hpL).length < 0.13) or ((v.co - hpR).length < 0.13)
    for v in me.vertices
]
for _ in range(4):
    W_NEXT = list(W_ALL)
    for i, do_sm in enumerate(smooth_mask):
        if not do_sm or not ADJ[i]:
            continue
        acc = {k: val * 1.4 for k, val in W_ALL[i].items()}
        inv_n = 1.0 / len(ADJ[i])
        for j in ADJ[i]:
            for k, val in W_ALL[j].items():
                acc[k] = acc.get(k, 0.0) + val * inv_n
        tot = sum(acc.values()) or 1.0
        W_NEXT[i] = {k: val / tot for k, val in acc.items() if val / tot > 1e-4}
    W_ALL = W_NEXT

# 10b. Distribute UpperArm -> UpperArmTwist and ForeArm -> ForeArmTwist smoothly!
for sd, S in ((1, 'L'), (-1, 'R')):
    S0 = mir(sh, sd); E0 = mir(el, sd); W0 = mir(wr, sd)
    u_ua = E0 - S0; len_ua = max(1e-5, u_ua.length); dir_ua = u_ua / len_ua
    u_fa = W0 - E0; len_fa = max(1e-5, u_fa.length); dir_fa = u_fa / len_fa
    n_ua, n_uat = 'UpperArm' + S, 'UpperArmTwist' + S
    n_fa, n_fat = 'ForeArm' + S, 'ForeArmTwist' + S
    for i, wd in enumerate(W_ALL):
        co = me.vertices[i].co
        w_ua = wd.get(n_ua, 0.0) + wd.get(n_uat, 0.0)
        if w_ua > 1e-4:
            t = (co - S0).dot(dir_ua) / len_ua
            tw = smoothstep(0.12, 0.90, t)
            wd[n_ua] = w_ua * (1.0 - tw)
            wd[n_uat] = w_ua * tw
        w_fa = wd.get(n_fa, 0.0) + wd.get(n_fat, 0.0)
        if w_fa > 1e-4:
            t = (co - E0).dot(dir_fa) / len_fa
            tw = smoothstep(0.12, 0.90, t)
            wd[n_fa] = w_fa * (1.0 - tw)
            wd[n_fat] = w_fa * tw

# 10c. Enforce rigid Head above jaw/skull so choppy bangs never warp with shoulders/neck!
for i, wd in enumerate(W_ALL):
    co = me.vertices[i].co
    if co.z > NECK.z + 0.055 and abs(co.x) < 0.14:
        t_hd = smoothstep(NECK.z + 0.055, NECK.z + 0.105, co.z)
        if t_hd > 0.01:
            for k in list(wd.keys()):
                wd[k] *= (1.0 - t_hd)
            wd['Head'] = wd.get('Head', 0.0) + t_hd

# 10d. Weight separated hanging waist cloth flaps cleanly onto Hips + Skirt chains (zero thigh bleed!)
skirt_dict = dict(SKIRT_RINGS)
skirt_weighted = 0
for i, wd in enumerate(W_ALL):
    if cl_attr[i].value < 0.5:
        continue
    co = me.vertices[i].co
    w_cl = smoothstep(0.0, 0.11, Z_BELT_M - co.z)
    if w_cl <= 0.02:
        continue
    a = math.atan2(co.x, -co.y) % (2.0 * math.pi)
    u = a / (2.0 * math.pi) * SKIRT_N
    i0 = int(u) % SKIRT_N; i1 = (i0 + 1) % SKIRT_N; fa = u - int(u)
    sws = {}
    for ci, cw in ((i0, 1.0 - fa), (i1, fa)):
        if ci not in skirt_dict:
            continue
        seg = skirt_dict[ci]
        t = min(SKIRT_SEG - 0.001, max(0.0, (seg[0].z - co.z) / max(1e-4, seg[0].z - seg[-1].z) * SKIRT_SEG))
        j0 = int(t); tf = t - j0
        for j, bw in ((j0, 1.0 - tf), (min(SKIRT_SEG - 1, j0 + 1), tf)):
            nm = f'Skirt{ci}_{j + 1}'
            sws[nm] = sws.get(nm, 0.0) + cw * bw
    tot_s = sum(sws.values())
    if tot_s <= 0:
        continue
    # Replace leg weights on hanging cloth with clean Hips -> Skirt chain blend!
    wd.clear()
    wd['Hips'] = 1.0 - w_cl
    for nm, val in sws.items():
        wd[nm] = w_cl * val / tot_s
    skirt_weighted += 1

print(f'[vee] skirt chains weighted {skirt_weighted} hanging cloth vertices')

# Write cleaned top-4 normalized weights back onto ob_body
for vg in list(ob.vertex_groups):
    ob.vertex_groups.remove(vg)
for b in arm.bones:
    ob.vertex_groups.new(name=b.name)

for i, wd in enumerate(W_ALL):
    top4 = sorted(((k, v) for k, v in wd.items() if v > 1e-4 and k in ob.vertex_groups), key=lambda x: -x[1])[:4]
    tot = sum(v for _, v in top4) or 1.0
    for k, v in top4:
        ob.vertex_groups[k].add([i], v / tot, 'REPLACE')

# ── 11. Weight ob_tail EXCLUSIVELY onto Head (tie root) + Tail1..Tail6! ──
for b in arm.bones:
    ob_tail.vertex_groups.new(name=b.name)
n_tb = len(tail_spine) - 1
cum = [0.0]
for j in range(n_tb):
    cum.append(cum[-1] + (tail_spine[j + 1] - tail_spine[j]).length)
total_tl = max(1e-5, cum[-1])
cum_u = [c / total_tl for c in cum]
mid_u = [(cum_u[j] + cum_u[j + 1]) * 0.5 for j in range(n_tb)]

for v in me_tail.vertices:
    co = v.co
    # Project onto tail_spine polyline
    best = (1e9, 0.0)
    for j in range(n_tb):
        a_, b_ = tail_spine[j], tail_spine[j + 1]
        ab = b_ - a_
        t_ = max(0.0, min(1.0, (co - a_).dot(ab) / max(1e-9, ab.dot(ab))))
        d_ = (co - (a_ + ab * t_)).length
        u_ = cum_u[j] + (cum_u[j + 1] - cum_u[j]) * t_
        if d_ < best[0]:
            best = (d_, u_)
    u = best[1]
    hw = 1.0 - smoothstep(0.0, 0.08, u)
    ws = {}
    if u <= mid_u[0]:
        ws['Tail1'] = 1.0
    elif u >= mid_u[-1]:
        ws[f'Tail{n_tb}'] = 1.0
    else:
        j = max(idx for idx in range(n_tb) if mid_u[idx] <= u)
        f = (u - mid_u[j]) / max(1e-6, mid_u[j + 1] - mid_u[j])
        ws[f'Tail{j + 1}'] = 1.0 - f
        ws[f'Tail{j + 2}'] = f
    if hw > 1e-4:
        ob_tail.vertex_groups['Head'].add([v.index], hw, 'REPLACE')
    for nm, val in ws.items():
        if (1.0 - hw) * val > 1e-4:
            ob_tail.vertex_groups[nm].add([v.index], (1.0 - hw) * val, 'REPLACE')

# Mark tail attribute before joining so audit can verify ZERO cross-bleed!
(me.attributes.get('is_tail') or me.attributes.new('is_tail', 'FLOAT', 'POINT')).data.foreach_set('value', [0.0] * len(me.vertices))
(me_tail.attributes.get('is_tail') or me_tail.attributes.new('is_tail', 'FLOAT', 'POINT')).data.foreach_set('value', [1.0] * len(me_tail.vertices))

# Join ob_tail cleanly into ob_body!
bpy.ops.object.select_all(action='DESELECT')
ob_tail.select_set(True)
ob.select_set(True)
bpy.context.view_layer.objects.active = ob
bpy.ops.object.join()
me = ob.data
print(f'[vee] joined final mesh: {len(me.polygons)} tris, {len(me.vertices)} verts')

# ── 12. Strict zero-bleed weight audit (aborts if ANY cross-bleed exists!) ──
is_tail_attr = me.attributes['is_tail'].data
body_on_tail = 0
tail_on_body = 0
unweighted = 0
for v in me.vertices:
    ws = [(ob.vertex_groups[g.group].name, g.weight) for g in v.groups if g.weight > 1e-4]
    if not ws:
        unweighted += 1
        continue
    if is_tail_attr[v.index].value > 0.5:
        if any(not (n == 'Head' or n.startswith('Tail')) for n, _ in ws):
            tail_on_body += 1
    else:
        if any(n.startswith('Tail') for n, _ in ws):
            body_on_tail += 1

print(f'[vee] AUDIT: unweighted={unweighted}, body_on_Tail={body_on_tail}, tail_on_body={tail_on_body}')
if unweighted or body_on_tail or tail_on_body:
    raise SystemExit(f'FAILED WEIGHT AUDIT: unweighted={unweighted}, body_on_Tail={body_on_tail}, tail_on_body={tail_on_body}')

# ── 13. Build crisp stylized albedo + exact glow mask (ONLY eyes + torso Weight circuit seams!) ──
# Preserve sculpted folds, leather sheen, silver belt buckles, chains, sleeve straps, and matte white sash!
# Only deepen muddy mid-greys on suit/hair slightly so black reads rich obsidian-black in Club & Playground,
# while keeping metallic buckles/chains & crisp off-white sash completely intact.
uvl = me.uv_layers.active.data
nV = len(me.vertices)
vl = np.zeros(nV); vc = np.zeros(nV)
for p in me.polygons:
    for li in p.loop_indices:
        vi = me.loops[li].vertex_index
        vl[vi] += sample_lum(*uvl[li].uv)
        vc[vi] += 1
vl /= np.maximum(vc, 1)

KD = kdtree.KDTree(nV)
for v in me.vertices:
    KD.insert(v.co, v.index)
KD.balance()

GLOW = np.zeros(nV, dtype=np.float32)
Z_WAIST_TOP = L([0, 0, 0.16]).z   # strictly above belt & buckle (belt top is ~0.15 raw)
Z_COLLAR_TOP = L([0, 0, 0.54]).z  # up to collarbones
Z_EYE_C = HEAD.z - 0.015

# Note: In modelskin.js (`meshy_shade`), GLOW is multiplied by the 2K texture's white-pixel luminance,
# so marking a clean generous corridor around the sculpted white eyes & torso circuit lines yields
# pixel-sharp 2K glowing eyes & seams while keeping white sash, boot cuffs, chains & buckles 0% glowing!
eye_count = 0
seam_seed = set()
for v in me.vertices:
    co = v.co
    if is_tail_attr[v.index].value > 0.5:
        continue
    # 1) Sculpted white slit eyes region on front of face (strictly front-facing face patch!)
    if abs(co.z - Z_EYE_C) < 0.048 and abs(co.x) < 0.062 and co.y < HEAD.y - 0.025 and v.normal.y < -0.25:
        GLOW[v.index] = 1.0
        eye_count += 1
        continue
    # 2) Torso glowing white Weight circuit lines (strictly between belt top and collarbone!)
    if Z_WAIST_TOP <= co.z <= Z_COLLAR_TOP and abs(co.x) < 0.145 and vl[v.index] > 0.28:
        near = [i for _, i, _ in KD.find_range(co, 0.045)]
        frac = float(np.mean(vl[near] > 0.40)) if near else 0.0
        if frac < 0.45:
            seam_seed.add(v.index)

# Dilate torso seam corridor by 1.8 cm (still strictly inside [Z_WAIST_TOP, Z_COLLAR_TOP]) so every texel on a seam triangle gets full glow=1.0!
seam_count = 0
for vi in list(seam_seed):
    GLOW[vi] = 1.0
    seam_count += 1
    for _, nj, _ in KD.find_range(me.vertices[vi].co, 0.018):
        if is_tail_attr[nj].value < 0.5 and Z_WAIST_TOP <= me.vertices[nj].co.z <= Z_COLLAR_TOP and abs(me.vertices[nj].co.x) < 0.15:
            if GLOW[nj] < 0.5:
                GLOW[nj] = 1.0
                seam_count += 1

print(f'[vee] glow audit: eye_mask_verts={eye_count}, torso_seam_mask_verts={seam_count}, total={(GLOW > 0.2).sum()} ({100.0 * (GLOW > 0.2).sum() / nV:.2f}%)')

# Subtle contrast polish on PX: deepen blacks slightly so hair/suit read rich obsidian without losing leather folds,
# metallic buckles, chains, or sash shading! (NO binary quantization!)
PX_OUT = PX.copy()
rgb = PX_OUT[:, :, :3]
lum = rgb[:, :, 0] * 0.299 + rgb[:, :, 1] * 0.587 + rgb[:, :, 2] * 0.114
# Gentle S-curve on darks (lum < 0.22 deepened cleanly for sleek matte suit while preserving fold relief & silver buckles > 0.25)
dark_scale = np.where(lum < 0.22, 0.55 + 0.45 * (lum / 0.22), 1.0)
PX_OUT[:, :, :3] = np.clip(rgb * dark_scale[..., None], 0.0, 1.0)

# ── 13b. Obsidian hair: purge Meshy's white-background back-projection from every ponytail / back-of-head texel ──
# Meshy sculpted Vee from a front concept on pure white, then back-projected #fff blotches onto the hidden side of the
# layered ponytail. Rasterize a UV mask of ONLY hair triangles (the separated ponytail + back-of-skull hair), dilate it
# so bilinear/mip filtering never pulls white across UV seams (never spilling into another island's texels), then:
#   albedo -> sleek jet-black/charcoal with its high-frequency strand shading kept (bright patches compressed to 14..34)
#   normal -> background texels (not a valid tangent normal) eased flat, so no garbage normals catch rim/specular
#   rough  -> satin hair roughness, zero metalness (white bg in _r.jpg read as 42% metal in modelskin.js)
def raster_uv_mask(tris, W_, H_):
    m_ = np.zeros((H_, W_), dtype=bool)
    for tri in tris:
        xs = [t[0] * W_ - 0.5 for t in tri]; ys = [t[1] * H_ - 0.5 for t in tri]
        x0 = max(0, int(math.floor(min(xs)))); x1 = min(W_ - 1, int(math.ceil(max(xs))))
        y0 = max(0, int(math.floor(min(ys)))); y1 = min(H_ - 1, int(math.ceil(max(ys))))
        if x1 < x0 or y1 < y0:
            continue
        (ax, bx, cx), (ay, by, cy) = xs, ys
        d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-9:
            m_[y0:y1 + 1, x0:x1 + 1] = True
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1, dtype=np.float32), np.arange(y0, y1 + 1, dtype=np.float32))
        l1 = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / d
        l2 = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / d
        l3 = 1.0 - l1 - l2
        eps = -0.02
        m_[y0:y1 + 1, x0:x1 + 1] |= (l1 >= eps) & (l2 >= eps) & (l3 >= eps)
    return m_

def dilate(m_, r_):
    out_ = m_.copy()
    for _ in range(r_):
        n_ = out_.copy()
        n_[1:, :] |= out_[:-1, :]; n_[:-1, :] |= out_[1:, :]
        n_[:, 1:] |= out_[:, :-1]; n_[:, :-1] |= out_[:, 1:]
        out_ = n_
    return out_

def box_blur(a_, r_):
    k_ = 2 * r_ + 1
    p_ = np.pad(a_, r_, mode='edge').astype(np.float64)
    c_ = np.cumsum(np.cumsum(p_, 0), 1)
    c_ = np.pad(c_, ((1, 0), (1, 0)))
    s_ = c_[k_:, k_:] - c_[:-k_, k_:] - c_[k_:, :-k_] + c_[:-k_, :-k_]
    return (s_ / (k_ * k_)).astype(np.float32)

def smooth_np(a_, b_, x_):
    t_ = np.clip((x_ - a_) / max(1e-6, b_ - a_), 0.0, 1.0)
    return t_ * t_ * (3.0 - 2.0 * t_)

PX_PRE_HAIR = PX_OUT.copy()
hair_tris = []; other_tris = []
for p in me.polygons:
    vids = list(p.vertices)
    uvs = [tuple(uvl[li].uv) for li in p.loop_indices]
    if all(is_tail_attr[i].value > 0.5 for i in vids):
        hair_tris.append(uvs)
        continue
    # Back-of-skull hair (behind the ears, above the neck) — strictly excludes the face, white slit eyes & glow texels
    if all(me.vertices[i].co.y > 0.02 and me.vertices[i].co.z > 1.54 and GLOW[i] < 0.2 and is_tail_attr[i].value < 0.5 for i in vids):
        hair_tris.append(uvs)
        continue
    other_tris.append(uvs)

HAIR_DIL = int(A.get('hairdil', 4)) * max(1, TW // TEX_SIZE)  # 4 px at the exported 2K == 8 px at the 4K source
hair_core = raster_uv_mask(hair_tris, TW, TH)
other_core = raster_uv_mask(other_tris, TW, TH)
hair_m = dilate(hair_core, HAIR_DIL) & ~(other_core & ~hair_core)  # grow only into empty gutter, never onto sash/eyes/seams
hair_f = box_blur(hair_m.astype(np.float32), 1) * hair_m             # soft 1-px feather on the outer gutter edge

rgb2 = PX_OUT[:, :, :3]
lum2 = rgb2[:, :, 0] * 0.299 + rgb2[:, :, 1] * 0.587 + rgb2[:, :, 2] * 0.114
lo = box_blur(lum2, 6)
hf = lum2 - lo
bright_before = float((lum2[hair_core] > 60 / 255).mean()) if hair_core.any() else 0.0
# w: how much a texel is Meshy white bleed (bright locally or in its neighbourhood) rather than dark strand shading
w_b = smooth_np(42 / 255, 64 / 255, np.maximum(lo, lum2 * 0.85))
# Obsidian target: deep charcoal base + the texel's own fine strand detail (clamped so it never re-whitens)
target = np.clip(22 / 255 + np.clip(hf * 0.45, -8 / 255, 12 / 255), 14 / 255, 34 / 255)
new_l = lum2 * (1.0 - w_b) + target * w_b
# Soft ceiling for remaining mid-greys: natural dark strand variation stays within ~10..42
new_l = np.where(new_l > 42 / 255, 42 / 255 + (new_l - 42 / 255) * 0.15, new_l)
TINT = np.array([0.95, 0.985, 1.06], dtype=np.float32)  # neutral cool obsidian
keep_hue = rgb2 * (new_l / np.maximum(lum2, 1e-4))[..., None]
hair_rgb = keep_hue * (1.0 - w_b[..., None]) + (new_l[..., None] * TINT) * w_b[..., None]
PX_OUT[:, :, :3] = np.clip(rgb2 * (1.0 - hair_f[..., None]) + hair_rgb * hair_f[..., None], 0.0, 1.0)
lum3 = PX_OUT[:, :, 0] * 0.299 + PX_OUT[:, :, 1] * 0.587 + PX_OUT[:, :, 2] * 0.114
print(f'[vee] hair UV mask: {len(hair_tris)} hair tris, core={hair_core.mean() * 100:.2f}% dilated={hair_m.mean() * 100:.2f}% of 4K; '
      f'texels lum>60: {bright_before * 100:.1f}% -> {float((lum3[hair_m] > 60 / 255).mean()) * 100:.2f}%; '
      f'hair lum p5/p50/p95 = {[round(float(x) * 255) for x in np.percentile(lum3[hair_core], [5, 50, 95])]}')
# Non-hair texels must be byte-identical to before (sash, eyes, seams, buckles, chains, cuffs untouched)
if not np.array_equal(PX_OUT[~hair_m], PX_PRE_HAIR[~hair_m]):
    raise SystemExit('FAILED HAIR MASK AUDIT: non-hair texels changed')

if 'test' in A:  # debug: hair UV mask over the source albedo (before | after), 1K, for eyeballing UV isolation
    dbg = np.concatenate([PX_PRE_HAIR[::4, ::4].copy(), PX_OUT[::4, ::4].copy()], axis=1)
    hm4 = np.concatenate([hair_m[::4, ::4], hair_m[::4, ::4]], axis=1)
    dbg[:, :TW // 4, 0] = np.where(hm4[:, :TW // 4], np.clip(dbg[:, :TW // 4, 0] * 0.6 + 0.4, 0, 1), dbg[:, :TW // 4, 0])
    im_dbg = bpy.data.images.new('vee_hairmask', dbg.shape[1], dbg.shape[0])
    im_dbg.pixels.foreach_set(dbg.ravel())
    im_dbg.filepath_raw = f"{A['test']}_hairmask.png"; im_dbg.file_format = 'PNG'; im_dbg.save()

def mask_resized(m_, W_, H_):
    if (W_, H_) == (TW, TH):
        return m_
    fy = TH // H_; fx = TW // W_
    return m_[:H_ * fy, :W_ * fx].reshape(H_, fy, W_, fx).any(axis=(1, 3))

# ── 14. Export CSR2 (.rig), .rig.json, albedo .jpg, normal _n.jpg, roughness _r.jpg ──
C_MAT = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
Ci_MAT = C_MAT.inverted()
g3 = lambda v: [v.x, v.z, -v.y]
bones = list(arm.bones)
bi = {b.name: i for i, b in enumerate(bones)}
gi = {g.index: bi.get(g.name, -1) for g in ob.vertex_groups}

HAIR_N_ATTR = me.attributes['hair_n'].data
_bad_hn = sum(1 for v in me.vertices if is_tail_attr[v.index].value > 0.5 and Vector(HAIR_N_ATTR[v.index].vector).length < 0.9)
if _bad_hn:
    raise SystemExit(f'FAILED HAIR NORMAL AUDIT: {_bad_hn} ponytail verts lost their volume normal in the join')
key = {}; P_out = []; N_out = []; U_out = []; J4 = []; W4 = []; I_out = []; GL_out = []
for p in me.polygons:
    for li in p.loop_indices:
        l = me.loops[li]
        uv = uvl[li].uv
        kk = (l.vertex_index, round(uv[0], 5), round(uv[1], 5))
        j = key.get(kk)
        if j is None:
            v = me.vertices[l.vertex_index]
            j = key[kk] = len(P_out)
            P_out.append(g3(v.co))
            N_out.append(g3(Vector(HAIR_N_ATTR[l.vertex_index].vector)) if is_tail_attr[l.vertex_index].value > 0.5 else g3(v.normal))
            U_out.append((uv[0], 1.0 - uv[1]))
            ws = sorted(((gi[g.group], g.weight) for g in v.groups if g.weight > 1e-4 and gi.get(g.group, -1) >= 0), key=lambda e: -e[1])[:4]
            tot = sum(w for _, w in ws) or 1.0
            q = [round(w / tot * 255) for _, w in ws]
            if q:
                q[0] += 255 - sum(q)
            J4.append([b for b, _ in ws] + [0] * (4 - len(ws)))
            W4.append(q + [0] * (4 - len(q)))
            GL_out.append(round(GLOW[l.vertex_index] * 255))
        I_out.append(j)

os.makedirs(os.path.dirname(os.path.abspath(OUT_BASE)), exist_ok=True)
with open(OUT_BASE + '.rig', 'wb') as f:
    nv = len(P_out)
    f.write(b'CSR2')
    f.write(struct.pack('<III', nv, len(I_out), len(bones)))
    for a in P_out:
        f.write(struct.pack('<3f', *a))
    nb_bytes = b''.join(struct.pack('<3b', *[max(-127, min(127, round(c * 127))) for c in n]) for n in N_out)
    f.write(nb_bytes + b'\0' * ((4 - len(nb_bytes) % 4) % 4))
    for a in U_out:
        f.write(struct.pack('<2f', *a))
    for a in J4:
        f.write(struct.pack('<4B', *a))
    for a in W4:
        f.write(struct.pack('<4B', *a))
    f.write(bytes(GL_out) + b'\0' * ((4 - nv % 4) % 4))
    f.write(struct.pack(f'<{len(I_out)}I', *I_out))

def gm(M):
    N = C_MAT @ M @ Ci_MAT
    return [N[r][c] for c in range(4) for r in range(4)]

def G3(v):
    return [round(x, 5) for x in g3(v)]

J_dict = {'hip': G3(HIP), 'neck': G3(NECK), 'head': G3(HEAD)}
for sd, S in ((1, 'L'), (-1, 'R')):
    J_dict['sh' + S] = G3(mir(sh, sd)); J_dict['el' + S] = G3(mir(el, sd)); J_dict['ha' + S] = G3(mir(wr, sd))
    J_dict['hp' + S] = G3(mir(hp, sd)); J_dict['kn' + S] = G3(mir(kn, sd)); J_dict['an' + S] = G3(mir(an, sd))

ua_l = (el - sh).length; fa_l = (wr - el).length; th_l = (kn - hp).length; shn_l = (an - kn).length; anH = an.z
gN = Vector((0, HIP.y, sh.z + 0.05))

maps_out = {}
# Save Albedo
im_a = bpy.data.images.new('vee_a', TW, TH)
im_a.pixels.foreach_set(PX_OUT.ravel())
im_a.scale(TEX_SIZE, TEX_SIZE)
im_a.filepath_raw = OUT_BASE + '.jpg'
im_a.file_format = 'JPEG'
bpy.context.scene.render.image_settings.quality = 90
im_a.save()

# Save companion Normal Map & Roughness Map!
if img_normal:
    nw, nh = img_normal.size
    npx = np.empty(nw * nh * 4, dtype=np.float32)
    img_normal.pixels.foreach_get(npx)
    npx = npx.reshape(nh, nw, 4)
    hm_n = mask_resized(hair_m, nw, nh)
    nd = npx[:, :, :3] * 2.0 - 1.0
    n_len = np.linalg.norm(nd, axis=2)
    # A real tangent-space normal has unit length and faces out (z > 0); Meshy's white bg (1,1,1) decodes to |n|=1.73
    bad = smooth_np(0.10, 0.30, np.abs(n_len - 1.0)) + (1.0 - smooth_np(0.05, 0.35, nd[:, :, 2]))
    bad = np.clip(bad, 0.0, 1.0) * hm_n
    print(f'[vee] hair normal texels invalid(bg): {float((bad[hm_n] > 0.5).mean()) * 100:.2f}%')
    flat = np.array([0.5, 0.5, 1.0], dtype=np.float32)
    npx[:, :, :3] = npx[:, :, :3] * (1.0 - bad[..., None]) + flat * bad[..., None]
    npx = npx.ravel()
    im_n = bpy.data.images.new('vee_n', nw, nh, alpha=False)
    im_n.colorspace_settings.name = 'Non-Color'
    im_n.pixels.foreach_set(npx)
    im_n.scale(NORM_SIZE, NORM_SIZE)
    im_n.filepath_raw = OUT_BASE + '_n.jpg'
    im_n.file_format = 'JPEG'
    bpy.context.scene.render.image_settings.quality = 90
    im_n.save()
    maps_out['normal'] = '_n.jpg'

if img_rough:
    rw, rh = img_rough.size
    rpx = np.empty(rw * rh * 4, dtype=np.float32)
    img_rough.pixels.foreach_get(rpx)
    rpx = rpx.reshape(rh, rw, 4)
    hm_r = mask_resized(hair_m, rw, rh)
    if hm_r.any():
        g_ = rpx[:, :, 1]; b_ = rpx[:, :, 2]
        print(f'[vee] hair rough before: g mean={float(g_[hm_r].mean()):.2f} b(metal) mean={float(b_[hm_r].mean()):.2f} b>0.5: {float((b_[hm_r] > 0.5).mean()) * 100:.1f}%')
        # Satin hair: roughness 0.55..0.72 keeping a little strand variation, zero metalness
        g_med = float(np.median(g_[hm_r]))
        rpx[:, :, 1] = np.where(hm_r, np.clip(0.62 + (g_ - g_med) * 0.25, 0.55, 0.72), g_)
        rpx[:, :, 2] = np.where(hm_r, 0.0, b_)
    rpx = rpx.ravel()
    im_r = bpy.data.images.new('vee_r', rw, rh, alpha=False)
    im_r.colorspace_settings.name = 'Non-Color'
    im_r.pixels.foreach_set(rpx)
    im_r.scale(ROUGH_SIZE, ROUGH_SIZE)
    im_r.filepath_raw = OUT_BASE + '_r.jpg'
    im_r.file_format = 'JPEG'
    bpy.context.scene.render.image_settings.quality = 88
    im_r.save()
    maps_out['rough'] = '_r.jpg'

skel = {
    'scale': round(K, 5),
    'look': 'meshy_shade',
    'maps': maps_out,
    'bones': [
        {
            'name': b.name,
            'parent': bi[b.parent.name] if b.parent else -1,
            'head': g3(b.head_local),
            'tail': g3(b.tail_local),
            'rest': gm(b.matrix_local),
        }
        for b in bones
    ],
    'joints': J_dict,
    'eyes': [],  # Sculpted white slit eyes glow cleanly via CSR2 glow attribute!
    'chains': [
        {
            'name': 'Tail',
            'bones': [b.name for b in bones if b.name.startswith('Tail')],
            'kind': 'hair',
            'phys': {'grav': 0.50, 'damp': 0.08, 'pull': 0.06, 'reach': 0.40},
        }
    ] + [
        {
            'name': f'Skirt{ci}',
            'bones': [f'Skirt{ci}_{sj + 1}' for sj in range(SKIRT_SEG)],
            'kind': 'skirt',
            'ring': ci,
        }
        for ci, _ in SKIRT_RINGS
    ],
    'build': {
        'hipH': round(HIP.z, 4),
        'torso': round((gN - HIP).length, 4),
        'neck': round((HEAD - gN).length - 0.1, 4),
        'headR': 0.1,
        'ua': round(ua_l, 4),
        'fa': round(fa_l, 4),
        'th': round(th_l, 4),
        'sh': round(shn_l + anH, 4),
        'sw': round(abs(sh.x), 4),
        'hipW': round(abs(hp.x), 4),
        'ankleH': round(anH, 4),
        'shDrop': round(NECK.z - sh.z, 4),
    },
}
with open(OUT_BASE + '.rig.json', 'w') as f:
    json.dump(skel, f, indent=1)
print(f'[vee] WROTE {OUT_BASE}.rig: {len(P_out)} verts, {len(I_out)//3} tris, {len(bones)} bones, maps={maps_out}, build={skel["build"]}')

# ── 15. Render comprehensive deformation & weight-audit stress poses in Blender! ──
if 'test' in A:
    import random
    # Re-bind ob to rig cleanly with armature modifier for pose test renders
    for mod in list(ob.modifiers):
        ob.modifiers.remove(mod)
    am = ob.modifiers.new('Arm', 'ARMATURE')
    am.object = rig
    ob.parent = rig

    # Update material base color to cleaned PX_OUT so renders reflect final texture
    if img_albedo:
        img_albedo.pixels.foreach_set(PX_OUT.ravel())
        img_albedo.update()

    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sd_ = sc.display.shading
    sd_.light = 'STUDIO'
    sc.render.resolution_x = 600
    sc.render.resolution_y = 820
    w = bpy.data.worlds.new('w'); sc.world = w; w.color = (0.36, 0.38, 0.42)
    cam_d = bpy.data.cameras.new('c'); cam_d.type = 'ORTHO'; cam_d.ortho_scale = 2.15
    cam = bpy.data.objects.new('c', cam_d); sc.collection.objects.link(cam); sc.camera = cam

    def shot(tag, ang=0, z=0.95, scale=2.15):
        th_ = math.radians(ang)
        cam.location = (6.0 * math.sin(th_), -6.0 * math.cos(th_), z)
        cam.rotation_euler = (math.radians(90), 0, th_)
        cam_d.ortho_scale = scale
        sc.render.filepath = f"{A['test']}_{tag}.png"
        bpy.ops.render.render(write_still=True)

    pb = rig.pose.bones
    def pose(rots):
        for b in pb:
            b.matrix_basis = Matrix.Identity(4)
        bpy.context.view_layer.update()
        for n, (ax, deg) in rots:
            if n not in pb:
                continue
            b = pb[n]
            h = b.head.copy()
            R = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, ax) @ Matrix.Translation(-h)
            b.matrix = R @ b.matrix
            bpy.context.view_layer.update()

    # Textured T-pose (Front, 3/4, Side, Back)
    sd_.color_type = 'TEXTURE'
    pose([])
    shot('t_front', 0); shot('t_q34', 38); shot('t_side', 90); shot('t_back', 180)

    # Stress poses (Textured!)
    down = [('UpperArmL', ('Y', 78)), ('UpperArmR', ('Y', -78))]
    pose(down)
    shot('p_down_f', 0); shot('p_down_b', 180)

    # Arms raised high overhead + torso twist
    pose([('UpperArmL', ('Y', -72)), ('UpperArmR', ('Y', 72)), ('Spine1', ('Z', 22)), ('Chest', ('Z', 16)), ('Head', ('Z', -28))])
    shot('p_up_q', 35)

    # Deep athletic squat (tests waist cloth separation & hips!)
    pose([('UpLegL', ('X', 85)), ('UpLegR', ('X', 85)), ('LegL', ('X', -118)), ('LegR', ('X', -118)), ('Spine', ('X', -20)), ('UpperArmL', ('Y', 65)), ('UpperArmR', ('Y', -65))])
    shot('p_squat_s', 82); shot('p_squat_q', 35)

    # Two-hand combat stance + 90-deg forearm twist check!
    pose([
        ('UpperArmR', ('Y', -55)), ('UpperArmR', ('Z', 40)), ('ForeArmR', ('X', 85)), ('ForeArmTwistR', ('X', 55)),
        ('UpperArmL', ('Y', 58)), ('UpperArmL', ('Z', -48)), ('ForeArmL', ('X', 95)), ('ForeArmTwistL', ('X', -55)),
        ('UpLegR', ('X', 40)), ('LegR', ('X', -42)), ('UpLegL', ('X', -32)), ('LegL', ('X', -25)),
        ('Spine1', ('Z', -18)), ('Head', ('Z', 18)),
    ])
    shot('p_combat_q', 32)

    # Glow + Cloth vertex-color diagnostic map!
    pose([])
    col = me.color_attributes.new('DIAG', 'FLOAT_COLOR', 'POINT')
    cl_d = me.attributes['cloth_m'].data
    for v in me.vertices:
        if GLOW[v.index] > 0.2:
            col.data[v.index].color = (1.0, 1.0, 1.0, 1.0)    # bright white = glow seams/eyes
        elif is_tail_attr[v.index].value > 0.5:
            col.data[v.index].color = (0.15, 0.55, 1.0, 1.0)  # blue = isolated ponytail
        elif cl_d[v.index].value > 0.5:
            col.data[v.index].color = (1.0, 0.35, 0.15, 1.0)  # orange = isolated waist cloth
        else:
            col.data[v.index].color = (0.18, 0.20, 0.24, 1.0) # slate = core body
    me.color_attributes.active_color = col
    sd_.color_type = 'VERTEX'
    shot('diag_f', 0); shot('diag_b', 180)
    print('[vee] STRESS_RENDERS_DONE')
