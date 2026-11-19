"""Proof A6: make the bodies, check them, and draw a contact sheet of each.

  python -I body_run.py            make all seven into ../play/models/, then check and draw every body (and Vee for comparison)
  python -I body_run.py --sheets   only the sheets (bodies already made)
  python -I body_run.py --make     only make them

Sheets go to ../out/models/<name>_sheet.jpg: 6 columns x 4 rows of 480x320 frames, Blender workbench. Rows 1-2: slash1 at six frames, from the side and
from the front. Rows 3-4: the bind pose, idle, run, thrust, him_death and fall (a lunge, a lie-down: the clips that stretch a bad skin most).
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import body_make   # noqa: E402

BLENDER = os.environ.get("BLENDER", "C:/Program Files/Blender Foundation/Blender 5.1/blender.exe")
PLAY = body_make.PLAY
OUT = os.path.normpath(os.path.join(HERE, "..", "out", "models"))
VEE = body_make.VEE
SLASH = [0, 7, 13, 20, 31, 49]
EXTRA = [("bind", None, 0), ("idle", "idle", 0), ("run", "run", 12), ("thrust", "thrust", 18), ("him_death", "him_death", 100), ("fall", "fall", 40)]


def sheet(name, glb):
    tmp = tempfile.mkdtemp(prefix="body_")
    shots, tiles = [], []
    for view in ("side", "front"):
        for f in SLASH:
            i = "s_%s_%d" % (view, f)
            shots.append({"id": i, "clip": "slash1", "frame": f, "view": view})
            tiles.append({"file": os.path.join(tmp, i + ".jpg"), "label": "slash1 f%d  %s" % (f, view)})
    for view in ("side", "front"):
        for label, clip, f in EXTRA:
            i = "x_%s_%s" % (view, label)
            shots.append({"id": i, "clip": clip, "frame": f, "view": view})
            tiles.append({"file": os.path.join(tmp, i + ".jpg"), "label": ("%s f%d  %s" % (label, f, view)) if clip else "bind pose  %s" % view})
    job = {"body": glb, "vee": VEE, "clips": os.path.join(PLAY, "clips"), "out": tmp, "shots": shots}
    jp = os.path.join(tmp, "job.json")
    json.dump(job, open(jp, "w"))
    r = subprocess.run([BLENDER, "-b", "--factory-startup", "--python", os.path.join(HERE, "body_sheet.py"), "--", jp], capture_output=True, text=True)
    low = [l for l in r.stdout.splitlines() if l.startswith("SHOT") or "ORDER" in l]
    if r.returncode != 0 or "SHEET frames done" not in r.stdout:
        print(r.stdout[-2000:], r.stderr[-2000:])
        raise SystemExit("blender failed for " + name)
    # tiles in the order: rows 1-2 slash1, rows 3-4 extras; the sheet fills left to right, so interleave nothing: the list is already row by row
    mp = os.path.join(tmp, "m.json")
    os.makedirs(OUT, exist_ok=True)
    out = os.path.join(OUT, name + "_sheet.jpg")
    json.dump({"out": out, "title": "%s   (%s)   rows: slash1 side, slash1 front, then bind/idle/run/thrust/him_death/fall side, front" % (name, os.path.basename(glb)), "cols": 6, "tiles": tiles}, open(mp, "w"))
    subprocess.run([sys.executable, "-I", os.path.join(HERE, "body_join.py"), mp], check=True)
    shutil.rmtree(tmp, ignore_errors=True)
    return out


def main():
    args = sys.argv[1:]
    if "--sheets" not in args:
        for name, src in body_make.BODIES.items():
            info, Q, P = body_make.build(src, os.path.join(PLAY, "models", name + ".glb"))
            print("made", name, "%.2f MB  height %.3f m" % (info["size"] / 1e6, info["height"]))
    if "--make" in args:
        return
    sheet("vee", VEE)
    for name in body_make.BODIES:
        sheet(name, os.path.join(PLAY, "models", name + ".glb"))


if __name__ == "__main__":
    main()
