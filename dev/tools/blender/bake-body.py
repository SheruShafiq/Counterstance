# Dev-only (2026-11-25): a whole generated model made game-sized, for a figure that wears it (js/modelskin.js: the model's vertices carried
# by the hero's own skin frames). The proof: Clyde's look from the user's Meshy 2 model, whole.
#   blender --background --python dev/tools/blender/bake-body.py -- in=<model.glb> out=<file.body> [tris=<n>] [tex=<file.jpg> texsize=<px>] [measure=1]
# measure=1: print what the model is (objects, triangles, materials, images, its box, its widths by height) and stop.
# Otherwise: join, decimate to about `tris` triangles (its UVs kept), and write
#   'CSB1', uint32 vertices, uint32 indices, float32 positions (xyz, metres, glTF's axes: y up, +z the front), float32 normals (xyz),
#   float32 uvs (u, v: v as glTF has it, 0 at the top), uint32 welded id (the vertices that are one point of the surface, split only by
#   their UVs, share it), uint32 indices
# and the base colour image at texsize as a JPG.
import bpy, bmesh, sys, struct, math
from mathutils import Vector

A = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--') + 1:])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=A['in'])
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
print('objects', [(o.name, len(o.data.vertices), len(o.data.polygons), [m.name for m in o.data.materials]) for o in objs])
print('images', [(i.name, tuple(i.size), i.file_format) for i in bpy.data.images])
bpy.ops.object.select_all(action='DESELECT')
for o in objs: o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
if len(objs) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = ob.data
co = [v.co for v in me.vertices]
lo = Vector((min(c.x for c in co), min(c.y for c in co), min(c.z for c in co))); hi = Vector((max(c.x for c in co), max(c.y for c in co), max(c.z for c in co)))
print('box', [round(v, 4) for v in lo], [round(v, 4) for v in hi], 'verts', len(me.vertices), 'polys', len(me.polygons))

if A.get('measure'):
    # widths (x) and depths (y) by height, and where the mass is in x at a few heights: to find the shoulders, the wrists, the crotch, the knees
    H = hi.z - lo.z; N = 60
    rows = [[] for _ in range(N)]
    for c in co: rows[min(N - 1, int((c.z - lo.z) / H * N))].append(c)
    for i in range(N - 1, -1, -1):
        r = rows[i]
        if not r: continue
        xs = [c.x for c in r]; ys = [c.y for c in r]
        # the gap at x = 0 (between the legs): the nearest vertices to the middle on each side
        near = min(abs(x) for x in xs)
        print('z %.3f  x %.3f..%.3f  y %.3f..%.3f  n %d  gap %.3f' % (lo.z + (i + 0.5) / N * H, min(xs), max(xs), min(ys), max(ys), len(r), near))
    # along the arms (|x| beyond the trunk): the height and depth of the arm's middle by x
    M = 40; X = max(abs(lo.x), abs(hi.x))
    for side in (1, -1):
        cols = [[] for _ in range(M)]
        for c in co:
            if c.x * side > 0.12 and c.z > lo.z + H * 0.55: cols[min(M - 1, int(abs(c.x) / X * M))].append(c)
        for i, r in enumerate(cols):
            if len(r) < 20: continue
            zs = [c.z for c in r]; ys = [c.y for c in r]
            print('arm %+d x %.3f  z %.3f..%.3f  y %.3f..%.3f  n %d' % (side, (i + 0.5) / M * X, min(zs), max(zs), min(ys), max(ys), len(r)))
    sys.exit(0)

tris = int(A.get('tris', 40000))
# (a glTF's vertices are split wherever their UVs part: welded back first, so the surface is one piece again, its UVs kept per corner;
# decimated as the islands of its UV map, every island's edge was held and the result was thousands of loose scraps)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
me = ob.data; print('welded', len(me.vertices), 'polys', len(me.polygons))
n0 = len(me.polygons)
mod = ob.modifiers.new('dec', 'DECIMATE'); mod.decimate_type = 'COLLAPSE'; mod.ratio = min(1.0, tris / n0); mod.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier='dec')
me = ob.data
# smooth normals over the welded surface
for p in me.polygons: p.use_smooth = True
me.update()
print('decimated', n0, '->', len(me.polygons), 'verts', len(me.vertices))

uvl = me.uv_layers.active.data if me.uv_layers.active else None
vn = [v.normal.copy() for v in me.vertices]
key = {}; P = []; Nn = []; U = []; W = []; I = []
for p in me.polygons:
    for li in p.loop_indices:
        l = me.loops[li]; uv = uvl[li].uv if uvl else (0.0, 0.0)
        k = (l.vertex_index, round(uv[0], 5), round(uv[1], 5))
        j = key.get(k)
        if j is None:
            j = key[k] = len(P); c = me.vertices[l.vertex_index].co; n = vn[l.vertex_index]
            P.append((c.x, c.z, -c.y)); Nn.append((n.x, n.z, -n.y)); U.append((uv[0], 1.0 - uv[1])); W.append(l.vertex_index)
        I.append(j)
with open(A['out'], 'wb') as f:
    f.write(b'CSB1'); f.write(struct.pack('<II', len(P), len(I)))
    for a in P: f.write(struct.pack('<3f', *a))
    for a in Nn: f.write(struct.pack('<3f', *a))
    for a in U: f.write(struct.pack('<2f', *a))
    f.write(struct.pack('<%dI' % len(W), *W)); f.write(struct.pack('<%dI' % len(I), *I))
print('wrote', A['out'], 'vertices', len(P), 'welded', len(me.vertices), 'triangles', len(I) // 3)

if A.get('tex'):
    img = None
    for m in me.materials:
        if not m or not m.use_nodes: continue
        for nd in m.node_tree.nodes:
            if nd.type == 'BSDF_PRINCIPLED':
                s = nd.inputs['Base Color']
                if s.is_linked and s.links[0].from_node.type == 'TEX_IMAGE': img = s.links[0].from_node.image
    if img is None and bpy.data.images: img = max(bpy.data.images, key=lambda i: i.size[0])
    if img:
        sz = int(A.get('texsize', 2048)); im = img.copy(); im.scale(sz, sz)
        sc = bpy.context.scene; sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 88
        im.save_render(A['tex'], scene=sc); print('wrote', A['tex'], sz)
