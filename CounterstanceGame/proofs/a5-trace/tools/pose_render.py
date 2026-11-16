"""Proof A5: render one solved pose on Vee, side-on: blender -b <clip.blend> --python pose_render.py -- <bodies.txt> <sim.txt> <out_dir> <frame> [flat]"""
import math, runpy, sys, os
import bpy
args = sys.argv[sys.argv.index("--") + 1:]
bodies, sim, out, frame = args[0], args[1], args[2], int(args[3])
flat = len(args) > 4 and args[4] == "flat"
scene = bpy.context.scene
scene.frame_start = scene.frame_end = frame
her = [o for o in bpy.data.objects if o.type == "ARMATURE" and o.parent and o.parent.name == "place_white"][0]
cam = scene.camera
cam.data.lens = 50
cam.location = (0.0, -6.4, 0.85)
cam.rotation_euler = (math.radians(90), 0, 0)
scene.render.resolution_x, scene.render.resolution_y = 1280, 720
if flat:
    sh = scene.display.shading
    sh.light, sh.color_type, sh.show_shadows, sh.show_object_outline = "FLAT", "OBJECT", False, False
    for o in bpy.data.objects:
        if o.type == "MESH":
            if o.name.startswith("sword"): o.color = (0.95, 0.95, 0.93, 1)
            elif o.parent == her: o.color = (0.04, 0.04, 0.045, 1)
            elif o.name.startswith("Plane"): o.color = (0.42, 0.33, 0.28, 1)
    scene.world.color = (0.42, 0.33, 0.28)
sys.argv = [sys.argv[0], "--", bodies, sim, out]
runpy.run_path(os.path.join(os.path.dirname(__file__), "..", "..", "a4-physics", "tools", "import_sim.py"), run_name="__main__")
