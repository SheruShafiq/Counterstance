"""Joint meter on the physics output itself (no rig): blender -b --python meter_sim.py -- <limits.py> <bodies.txt> <sim.txt>
Uses limits.py's own rules on each part's turn relative to its parent part, so it says whether Jolt held the ranges."""
import sys, importlib.util, types
from mathutils import Quaternion, Vector
lp, bodies, simp = sys.argv[sys.argv.index("--") + 1:][:3]
src = open(lp).read().split("if mode ==")[0].replace('mode, out_path = sys.argv[sys.argv.index("--") + 1:][:2]', "")
src = src.replace("RIGS = [", "RIGS = [] or [")
mod = types.ModuleType("lim"); exec(src, mod.__dict__)
import bpy
rig = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_white"][0]
dirs = mod.rest_dirs(rig)
sim = {}
for l in open(simp):
    t = l.split(); p = list(map(float, t[3:10]))
    sim[(int(t[0]), t[1], t[2])] = Quaternion((p[6], p[3], p[4], p[5]))
frames = sorted({k[0] for k in sim})
for fig in ("her", "him"):
    worst = {}
    for f in frames:
        for bone, parent, kind, child in mod.JOINTS:
            if bone.startswith("clavicle"): continue
            par = parent if not parent.startswith("clavicle") else "spine_03"
            if (f, fig, bone) not in sim: continue
            r = sim[(f, fig, par)].inverted() @ sim[(f, fig, bone)]
            e, _ = mod.analyse(r, kind, dirs[bone], 1.0 if bone.endswith("_l") else -1.0)
            if e > worst.get(bone, (0, 0))[0]: worst[bone] = (e, f)
    print("SIMMETER", fig, " ".join("%s %.0f@%d" % (b, e, f) for b, (e, f) in sorted(worst.items(), key=lambda x: -x[1][0])[:8]))
