"""Proof A6: every clip of the page on every body, as numbers: how far below (-) or above (+) the floor the mesh goes, and how far any edge is stretched.

  python -I body_stress.py [step]        step: look at every step-th frame of each clip (default 2); also written to ../out/models/stress.txt

Cell: lowest vertex height in metres, most stretched edge (posed length / rest length, over edges longer than 4 mm at rest), 99.99th percentile of that.
The page's own fitting is applied (hips' place scaled by k = pelvis height / Vee's when that differs by 1.5 percent or more, fingers left at rest).
Read it against Vee's column: Vee's own skin already stretches a few slivers 4x in the torso (stray weights), so only a body far above her is news.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import body_make   # noqa: E402
import body_pose as bp   # noqa: E402

step = int(sys.argv[1]) if len(sys.argv) > 1 else 2
vee = bp.Body(bp.PLAY + "/vee.glb")
clips = bp.load_clips()
names = ["vee"] + list(body_make.BODIES)
res = {}
for n in names:
    b = vee if n == "vee" else bp.Body(bp.PLAY + "/models/%s.glb" % n)
    k, rows = bp.stress(b, vee.pelvis_y, clips, step=step)
    res[n] = (k, {r[0]: r for r in rows}, b)
lines = ["%-12s" % "clip" + "".join("%-22s" % n for n in names),
         "%-12s" % "pelvis y, k" + "".join("%-22s" % ("%.3f  k %.3f" % (res[n][2].pelvis_y, res[n][0])) for n in names)]
for c in clips:
    lines.append("%-12s" % c.name + "".join("%+.3f x%-4.1f p%-4.1f   " % (res[n][1][c.name][2], res[n][1][c.name][3], res[n][1][c.name][5]) for n in names))
txt = "\n".join(lines)
print(txt)
out = os.path.normpath(os.path.join(HERE, "..", "out", "models"))
os.makedirs(out, exist_ok=True)
open(os.path.join(out, "stress.txt"), "w").write(txt + "\n")
