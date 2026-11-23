# Dev-only (2026-11-23): where a reference model's painted eyes are. Meshy paints them into the texture: the surface points whose texel
# is near white, on the face, clustered left and right; each eye's middle, length and slant, in glTF's axes about `origin` (as cut-head.py
# writes the head), so the game's eye numbers can be set from them.
#   blender --background --python dev/tools/blender/eyes.py -- in=<model.glb> origin=x,y,z [zmin=] [zmax=]
import bpy, sys, math
from mathutils import Vector
A = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--') + 1:])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=A['in'])
ob = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]; me = ob.data; M = ob.matrix_world
img = None
for n in ob.active_material.node_tree.nodes:
    if n.type == 'TEX_IMAGE' and n.image: img = n.image; break
W, H = img.size; px = img.pixels[:]  # (RGBA floats, bottom row first)
uv = me.uv_layers.active.data
o = Vector([float(t) for t in A['origin'].split(',')]); zmin, zmax = float(A.get('zmin', 0.68)), float(A.get('zmax', 0.82))
pts = []
for poly in me.polygons:
    for li in poly.loop_indices:
        vi = me.loops[li].vertex_index; p = M @ me.vertices[vi].co
        if not (zmin < p.z < zmax and p.y < -0.06): continue
        u, v = uv[li].uv; x = min(W - 1, max(0, int(u * W))); y = min(H - 1, max(0, int(v * H))); k = (y * W + x) * 4
        if px[k] + px[k + 1] + px[k + 2] > 2.4: pts.append(p.copy())
print('white points', len(pts))
for side, sel in (('his right (-x)', [p for p in pts if p.x < o.x]), ('his left (+x)', [p for p in pts if p.x >= o.x])):
    if not sel: continue
    c = sum(sel, Vector()) / len(sel)
    sxx = sum((p.x - c.x) ** 2 for p in sel); szz = sum((p.z - c.z) ** 2 for p in sel); sxz = sum((p.x - c.x) * (p.z - c.z) for p in sel)
    ang = 0.5 * math.atan2(2 * sxz, sxx - szz)  # (the long axis's angle from horizontal)
    d = Vector((math.cos(ang), 0, math.sin(ang))); ts = [(p - c).dot(d) for p in sel]; ln = max(ts) - min(ts)
    hs = [abs((p - c).dot(Vector((-math.sin(ang), 0, math.cos(ang))))) for p in sel]
    print(f'{side}: middle (gl, about origin) x {c.x - o.x:+.4f} y {c.z - o.z:+.4f} z {-(c.y - o.y):+.4f}  length {ln:.4f}  height {2 * max(hs):.4f}  slant {math.degrees(ang):+.1f} deg (outer end up when it rises away from the middle)  n {len(sel)}')
