# Dev-only (2026-11-23): a reference model's neck as a guide shape (never drawn): the figure's own neck is drawn onto it (js/stitch.js
# Wrap), so where the model's head is sewn on, the two are one surface. The guide: the model's surface in a band along the head's cut
# (the same plane as cut-head.py's: cut, rise, pivot), from `above` over it at the sides (the stitch's band lands there; `abovefront`
# straight ahead, under the chin; `aboveback` behind, where the hair begins) to `below` under it (`belowback` straight behind: the nape's slope into the upper back), within rmax of the
# neck's axis (x = 0, y = necky; `rmaxback` behind), decimated. Its one weight a vertex: how much the figure is drawn onto it there, 0 at
# its lower and outer limits, 1 from `fade` inside them (the top isn't faded: inside the head, where the stitch lands), smooth in space so
# no crease or hole of the model's shows in it; and a second, 1 from just over the cut up (there the head covers the skin, which
# is drawn a little inside it). Written as CSM2 in the head file's own frame (`origin`, glTF's axes).
#   blender --background --python dev/tools/blender/cut-tube.py -- in=<model.glb> out=<file.mesh> cut= rise= pivot= [above=0.015 abovefront= aboveback=
#     below=0.06 belowback= zloback=<z: behind, a level lower limit> rmax=0.095 rmaxback= fade=0.03] necky= origin=x,y,z [tris=] [smooth=<iterations> smoothk=0.5: its normals smoothed] [glb=<file.glb>: what was kept, red its weight]
import bpy, bmesh, sys, struct, math
from mathutils import Vector

A = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--') + 1:])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=A['in'])
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in objs: o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
if len(objs) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = ob.data; ny = float(A.get('necky', -0.012))
rise = float(A['rise']); pco = Vector((0, float(A['pivot']), float(A['cut']))); pno = Vector((0, -rise, 1)).normalized()
ab0 = float(A.get('above', 0.015)); ab1 = float(A.get('aboveback', ab0)); abf = float(A.get('abovefront', ab0)); be0 = float(A.get('below', 0.06)); be1 = float(A.get('belowback', be0))
r0 = float(A.get('rmax', 0.095)); r1 = float(A.get('rmaxback', r0)); F = float(A.get('fade', 0.03))
def sstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
zlb = float(A.get('zloback', 0)) or None  # (behind, the lower limit a level height instead: one tilted with the cut reached lowest at the spine
# and the nape's vertices a few cm to each side, at the same height, were not drawn at all: a ridge down the nape)
def limits(co):  # (the height over the cut's plane, the radius, the limits there, and how far above the lower limit: behind they reach further)
    dy = co.y - ny; r = math.hypot(co.x, dy); b = max(0.0, dy) / r if r > 1e-6 else 0.0; fr = (max(0.0, -dy) / r) ** 2 if r > 1e-6 else 0.0
    d = (co - pco).dot(pno); low = d + be0 + (be1 - be0) * b * b
    if zlb is not None: low = low + ((co.z - zlb) - low) * min(1.0, b * 1.4)
    return d, r, ab0 + (ab1 - ab0) * b * b + (abf - ab0) * fr, low, r0 + (r1 - r0) * b * b
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)  # (the file splits its vertices along its texture's seams: welded, its pieces are one surface)
def keep(v): d, r, ab, low, rl = limits(v.co); return low >= 0 and d <= ab and r <= (rl if d < 0 else r0)  # (above the cut, the tube's own radius: not the topknot's ends hanging behind)
gone = [v for v in bm.verts if not keep(v)]
bmesh.ops.delete(bm, geom=gone, context='VERTS')
# (the largest connected piece alone: the neck, not a hair's end or a strap's edge that came within reach)
bm.verts.ensure_lookup_table(); seen = set(); best = []
for v0 in bm.verts:
    if v0.index in seen: continue
    part = []; st = [v0]; seen.add(v0.index)
    while st:
        v = st.pop(); part.append(v)
        for e in v.link_edges:
            u = e.other_vert(v)
            if u.index not in seen: seen.add(u.index); st.append(u)
    if len(part) > len(best): best = part
keepset = set(v.index for v in best)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index not in keepset], context='VERTS'); bm.to_mesh(me); bm.free()
n0 = sum(len(p.vertices) - 2 for p in me.polygons)
mod = ob.modifiers.new('dec', 'DECIMATE'); mod.ratio = min(1.0, float(A.get('tris', 12000)) / max(1, n0)); bpy.ops.object.modifier_apply(modifier='dec')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
me = ob.data
W = []; I = []  # (and a second: 1 from a little over the cut up, where the head covers the skin drawn here: the skin sits just inside it)
for v in me.vertices: d, r, ab, low, rl = limits(v.co); W.append(sstep(0.0, F, low) * sstep(rl, rl - F, r)); I.append(sstep(0.0, 0.012, d))
# its normals from a smoothed copy, its shape exact (the skin drawn onto it takes them: the model's sculpted neck and T-posed trapezius lit
# on our coarser skin as bumps; smoothing the shape itself shrank it from its pinned edge into a crease)
NS = [v.normal.copy() for v in me.vertices]
if int(A.get('smooth', 0)) > 0:
    bm = bmesh.new(); bm.from_mesh(me); inner = [v for v in bm.verts if not v.is_boundary]
    for _ in range(int(A['smooth'])): bmesh.ops.smooth_vert(bm, verts=inner, factor=float(A.get('smoothk', 0.5)), use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update(); bm.verts.ensure_lookup_table(); NS = [bm.verts[i].normal.copy() for i in range(len(me.vertices))]; bm.free()
o = Vector([float(t) for t in A['origin'].split(',')]); nv = len(me.vertices)
pos = []; nor = []
for v, n in zip(me.vertices, NS): p = v.co - o; pos += [p.x, p.z, -p.y]; nor += [n.x, n.z, -n.y]
idx = [i for p in me.polygons for i in p.vertices]
with open(A['out'], 'wb') as f:
    f.write(b'CSM2'); f.write(struct.pack('<IIII', nv, len(idx), 0, 1))
    f.write(struct.pack(f'<{len(pos)}f', *pos))
    f.write(struct.pack(f'<{len(nor)}b', *[max(-127, min(127, round(c * 127))) for c in nor])); f.write(b'\0' * ((4 - (len(nor) % 4)) % 4))
    wts = []
    for w, i in zip(W, I): wts += [round(255 * w), round(255 * i), 0]
    f.write(struct.pack(f'<{len(wts)}B', *wts)); f.write(b'\0' * ((4 - (len(wts) % 4)) % 4))
    f.write(struct.pack(f'<{len(idx)}' + ('H' if nv < 65536 else 'I'), *idx))
if 'glb' in A:
    col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i in range(nv): col.data[i].color = (W[i], 0.1, 0.1, 1.0)
    me.color_attributes.active_color = col
    try: bpy.ops.export_scene.gltf(filepath=A['glb'], export_format='GLB', export_vertex_color='ACTIVE')
    except TypeError: bpy.ops.export_scene.gltf(filepath=A['glb'], export_format='GLB', export_colors=True)
print('wrote', A['out'], 'verts', nv, 'tris', len(idx) // 3, 'faded<1', sum(1 for w in W if w < 0.999), 'zero', sum(1 for w in W if w < 0.01))
