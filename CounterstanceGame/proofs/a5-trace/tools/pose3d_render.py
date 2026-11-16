"""Proof A5: render a solved pose from the play camera (third person, behind her right shoulder), and from the side and the front
for checking.

  blender -b <clip.blend> --python pose3d_render.py -- <bodies.txt> <sim.txt> <out_dir> <frame>

Writes out_dir/play.jpg, side.jpg, front.jpg and the blend.
"""
import math
import os
import runpy
import sys
import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
bodies, sim, out, frame = args[0], args[1], args[2].rstrip("/\\"), int(args[3])
scene = bpy.context.scene
scene.frame_start = scene.frame_end = frame
scene.render.resolution_x, scene.render.resolution_y = 1280, 720
cam = scene.camera
cam.rotation_mode = "QUATERNION"


def look(loc, at, lens):
    cam.location = loc
    cam.data.lens = lens
    cam.rotation_quaternion = (Vector(at) - Vector(loc)).to_track_quat("-Z", "Y")


look((-3.6, -1.5, 2.05), (0.9, -0.05, 0.9), 35)                 # the play camera: behind her right shoulder, looking past her at him
sys.argv = [sys.argv[0], "--", bodies, sim, out]
runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "a4-physics", "tools", "import_sim.py"), run_name="__main__")
os.replace(out + "/f_%04d.jpg" % frame, out + "/play.jpg")
for name, loc, at, lens in (("side", (0.5, -6.0, 1.0), (0.5, 0.0, 0.9), 50), ("front", (5.5, 0.6, 1.5), (0.0, 0.0, 0.9), 50)):
    look(loc, at, lens)
    scene.render.filepath = out + "/" + name
    bpy.ops.render.render(write_still=True)
print("RENDER done")
