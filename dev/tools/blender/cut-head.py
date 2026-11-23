# Dev-only (2026-11-23): a rigid part cut out of a reference model, simplified, written as a compact mesh file the game loads
# (js/meshfile.js). First for Clyde's look B: Meshy 2's head and hair, mounted on his head bone.
#   blender --background --python dev/tools/blender/cut-head.py -- in=<model.glb> out=<file.mesh> [measure=1] [cut=<z>] [back=<dz>]
#     [tris=<n>] [origin=x,y,z] [glb=<file.glb>: also what was kept, as a model, to look at]
#     [front=<y>: the face's front, where the cut's rise starts (default: the kept part's most forward point)] [top=<z>: the cut's highest]
#     [neckz=<z> neckx=<x>: below neckz keep only |x| < neckx (a neck's stub without the T-pose's arms)]
# measure=1: print the model's widths and depths by height (its top fifth), to choose where to cut. Otherwise: keep what lies above
# z = cut (+ back * (depth behind the front): the cut rising toward the nape), decimate to about `tris` triangles, and write it in glTF's
# axes (y up, +z the face), in metres, about `origin` (the head's middle, in Blender's axes).
# The file: 'CSM1', uint32 vertex count, uint32 index count, float32 positions (xyz), int8 normals (xyz, ×127), then uint16 or uint32 indices.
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
        S = [v for v in V if z1 <= v.z < z0 and abs(v.x) < 0.25]  # (the arms out in the T-pose: only what's near the middle)
        if not S: continue
        xs = [v.x for v in S]; ys = [v.y for v in S]
        print(f'z {z0:.3f}  width {max(xs) - min(xs):.3f}  x {min(xs):.3f}..{max(xs):.3f}  y(front -) {min(ys):.3f}..{max(ys):.3f}  n {len(S)}')
    sys.exit(0)

cut, back = float(A['cut']), float(A.get('back', 0))
bm = bmesh.new(); bm.from_mesh(me)
yfront = float(A['front']) if 'front' in A else min(v.co.y for v in bm.verts if v.co.z > cut)
top = float(A.get('top', 9))  # (the cut rises behind the jaw toward the nape, never above `top`: the hair's own ends there stay)
nx, nz = float(A.get('neckx', 9)), float(A.get('neckz', -9))  # (below z = neckz keep only |x| < neckx: a neck's stub, not the T-pose's arms out at that height)
gone = [v for v in bm.verts if v.co.z < min(top, cut + back * max(0.0, v.co.y - yfront)) or (v.co.z < nz and abs(v.co.x) > nx)]
bmesh.ops.delete(bm, geom=gone, context='VERTS')
bm.to_mesh(me); bm.free()
n0 = sum(len(p.vertices) - 2 for p in me.polygons)
mod = ob.modifiers.new('dec', 'DECIMATE'); mod.ratio = min(1.0, float(A.get('tris', 12000)) / max(1, n0))
bpy.ops.object.modifier_apply(modifier='dec')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
me = ob.data
o = Vector([float(t) for t in A['origin'].split(',')]) if 'origin' in A else Vector((0, 0, 0))
# vertices with smooth normals, shared where the mesh shares them
nv = len(me.vertices)
pos = []; nor = []
for v in me.vertices:
    p = v.co - o; n = v.normal
    pos += [p.x, p.z, -p.y]; nor += [n.x, n.z, -n.y]  # (Blender's z up, -y front → glTF's y up, +z front)
idx = []
for p in me.polygons: idx += list(p.vertices)
with open(A['out'], 'wb') as f:
    f.write(b'CSM1'); f.write(struct.pack('<II', nv, len(idx)))
    f.write(struct.pack(f'<{len(pos)}f', *pos))
    f.write(struct.pack(f'<{len(nor)}b', *[max(-127, min(127, round(c * 127))) for c in nor]))
    pad = (4 - (len(nor) % 4)) % 4; f.write(b'\0' * pad)
    f.write(struct.pack(f'<{len(idx)}' + ('H' if nv < 65536 else 'I'), *idx))
if 'glb' in A: bpy.ops.export_scene.gltf(filepath=A['glb'], export_format='GLB', use_selection=False)  # (what was kept, as a model: dev/tools/glb-shots.mjs photographs it)
bb = [min(pos[0::3]), max(pos[0::3]), min(pos[1::3]), max(pos[1::3]), min(pos[2::3]), max(pos[2::3])]
print('wrote', A['out'], 'verts', nv, 'tris', len(idx) // 3, 'bbox(gl)', [round(b, 4) for b in bb])
