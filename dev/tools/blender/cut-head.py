# Dev-only (2026-11-23): a rigid part cut out of a reference model, simplified, written as a compact mesh file the game loads
# (js/meshfile.js). First for Clyde's look B: Meshy 2's head and hair, mounted on his head bone and sewn onto his neck.
#   blender --background --python dev/tools/blender/cut-head.py -- in=<model.glb> out=<file.mesh> [measure=1] cut=<z>
#     [rise=<dz/dy> pivot=<y>] [neckz=<z> neckx=<x>] [tris=<n>] [origin=x,y,z] [band=<m> bandfront=<m> bandback=<m>: its height at the sides, ahead, behind]
#     [necky=<y> neckr=<m>: the neck's middle and the radius the sewn band keeps to] [tie=x,y,z] [glb=<file.glb>]
# measure=1: print the model's widths and depths by height (its top fifth), to choose where to cut. Otherwise:
#   cut: a clean plane cut at z (bmesh bisect: the edge one loop, not ragged triangles), tilted by rise (its height growing by rise per metre
#   back from y = pivot: under the chin in front, above the traps behind); below neckz keep only |x| < neckx (a neck, not the
#   T-pose's arms out at that height); decimate to about `tris` triangles; write it in glTF's axes (y up, +z the face), in metres, about
#   `origin` (the head's middle, in Blender's axes: z up, -y the face).
#   Three weights per vertex (0-255): the topknot's spray (by distance from its tie, `tie`, above the tie or behind the skull: it sways),
#   the temple lock (in front of the right ear, more toward its end: it sways), and the stitch (1 at the cut, 0 `band` above it: the game
#   sews those onto the neck, js/stitch.js). The stitched vertices come first in the file (their block alone is sent each frame).
#   glb: also what was kept, coloured by its weights (red spray, green lock, blue stitch), to check them (dev/tools/glb-shots.mjs vc=1).
# The file: 'CSM2', uint32 vertices, uint32 indices, uint32 stitched count, uint32 flags (1: weights), float32 positions (xyz), int8 normals
# (xyz, x127, padded to 4 bytes), uint8 weights (3 per vertex, padded to 4), uint16 (under 65536 vertices) or uint32 indices.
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
me = ob.data
V = [v.co.copy() for v in me.vertices]
zmin, zmax = min(v.z for v in V), max(v.z for v in V)
print('height', round(zmax - zmin, 4), 'zmin', round(zmin, 4), 'zmax', round(zmax, 4), 'verts', len(V), 'tris', sum(len(p.vertices) - 2 for p in me.polygons))

if A.get('measure'):
    H = zmax - zmin
    for k in range(36):
        z0 = zmax - H * 0.22 * k / 36; z1 = z0 - H * 0.22 / 36
        S = [v for v in V if z1 <= v.z < z0 and abs(v.x) < 0.25]
        if not S: continue
        xs = [v.x for v in S]; ys = [v.y for v in S]
        print(f'z {z0:.3f}  width {max(xs) - min(xs):.3f}  x {min(xs):.3f}..{max(xs):.3f}  y(front -) {min(ys):.3f}..{max(ys):.3f}  n {len(S)}')
    sys.exit(0)

def sstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

cut = float(A['cut']); nx, nz = float(A.get('neckx', 9)), float(A.get('neckz', -9))
bm = bmesh.new(); bm.from_mesh(me)
# (the cut's plane: level at z = cut, or tilted (rise=<dz per m back>): low in front under the chin, higher behind, above where the traps begin)
rise = float(A.get('rise', 0)); pco = Vector((0, float(A.get('pivot', 0)), cut)); pno = Vector((0, -rise, 1)).normalized()
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=pco, plane_no=pno, clear_inner=True)
gone = [v for v in bm.verts if v.co.z < nz and abs(v.co.x) > nx]
bmesh.ops.delete(bm, geom=gone, context='VERTS')
bm.to_mesh(me); bm.free()
n0 = sum(len(p.vertices) - 2 for p in me.polygons)
mod = ob.modifiers.new('dec', 'DECIMATE'); mod.ratio = min(1.0, float(A.get('tris', 40000)) / max(1, n0))
bpy.ops.object.modifier_apply(modifier='dec')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
me = ob.data
o = Vector([float(t) for t in A['origin'].split(',')]) if 'origin' in A else Vector((0, 0, 0))
tie = Vector([float(t) for t in A['tie'].split(',')]) if 'tie' in A else None
band = float(A.get('band', 0.035)); neckY = float(A.get('necky', -0.012))  # (the neck's axis, front to back)
nv = len(me.vertices)
W = []
for v in me.vertices:
    p = v.co
    spray = 0.0
    if tie is not None:
        gate = max(sstep(tie.z - 0.023, tie.z - 0.003, p.z), sstep(0.15, 0.19, p.y), sstep(0.10, 0.12, abs(p.x - o.x)) * sstep(0.78, 0.82, p.z))  # (above the tie, behind the skull, or out past its side above the temples: the locks falling from the knot)
        spray = sstep(0.035, 0.14, (p - tie).length) * gate
    lock = sstep(0.066, 0.074, -(p.x - o.x)) * sstep(-0.04, -0.06, p.y) * sstep(0.80, 0.70, p.z)  # (his right temple's lock: -x, in front of the ear)
    dy = p.y - neckY; rr = math.hypot(p.x - o.x, dy); bk = (max(0.0, dy) / rr) ** 2 if rr > 1e-6 else 0.0; fr = (max(0.0, -dy) / rr) ** 2 if rr > 1e-6 else 0.0
    bh = band + (float(A.get('bandback', band)) - band) * bk + (float(A.get('bandfront', band)) - band) * fr  # (the band as tall as the neck's guide reaches over the cut on that side: cut-tube.py's above, abovefront, aboveback)
    stitch = (1.0 - sstep(0.0, bh, (p - pco).dot(pno))) * (1.0 - sstep(float(A.get('neckr', 0.085)), float(A.get('neckr', 0.085)) + 0.015, rr))  # (by the height above the cut's plane; the neck's own skin only, not the hair hanging near it)
    W.append((spray, lock, stitch))
# the stitched first
order = sorted(range(nv), key=lambda i: 0 if W[i][2] > 0.0 else 1); at = [0] * nv
for k, i in enumerate(order): at[i] = k
nst = sum(1 for w in W if w[2] > 0.0)
pos = []; nor = []; wts = []
for i in order:
    v = me.vertices[i]; p = v.co - o; n = v.normal
    pos += [p.x, p.z, -p.y]; nor += [n.x, n.z, -n.y]  # (Blender's z up, -y front -> glTF's y up, +z front)
    wts += [round(255 * c) for c in W[i]]
idx = []
for p in me.polygons: idx += [at[i] for i in p.vertices]
with open(A['out'], 'wb') as f:
    f.write(b'CSM2'); f.write(struct.pack('<IIII', nv, len(idx), nst, 1))
    f.write(struct.pack(f'<{len(pos)}f', *pos))
    f.write(struct.pack(f'<{len(nor)}b', *[max(-127, min(127, round(c * 127))) for c in nor])); f.write(b'\0' * ((4 - (len(nor) % 4)) % 4))
    f.write(struct.pack(f'<{len(wts)}B', *wts)); f.write(b'\0' * ((4 - (len(wts) % 4)) % 4))
    f.write(struct.pack(f'<{len(idx)}' + ('H' if nv < 65536 else 'I'), *idx))
if 'glb' in A:
    col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i in range(nv): w = W[i]; col.data[i].color = (w[0], w[1], w[2], 1.0)
    me.color_attributes.active_color = col
    try: bpy.ops.export_scene.gltf(filepath=A['glb'], export_format='GLB', export_vertex_color='ACTIVE')
    except TypeError: bpy.ops.export_scene.gltf(filepath=A['glb'], export_format='GLB', export_colors=True)
bb = [min(pos[0::3]), max(pos[0::3]), min(pos[1::3]), max(pos[1::3]), min(pos[2::3]), max(pos[2::3])]
print('wrote', A['out'], 'verts', nv, 'tris', len(idx) // 3, 'stitched', nst, 'spray>0', sum(1 for w in W if w[0] > 0.01), 'lock>0', sum(1 for w in W if w[1] > 0.01), 'bbox(gl)', [round(b, 4) for b in bb])
