"""Proof A6: load every made body with the page's own GLTFLoader (three r170, in Node) and play two clips on it the way main.js does.

  python -I body_three_check.py

Textures are stripped for this (Node has no image decoder); everything else is the page's own code path: the loader, the bones by name, `tidy` (rotations
and the hips' place only, no fingers), `fitClip` (hips scaled by k when pelvis height differs 1.5 percent or more from Vee's), the sword found by name.
Needs `node`. It copies ../play/lib to a temporary folder with the bare `three` import rewritten, so nothing in play/ is touched.
"""
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import body_make   # noqa: E402

PLAY = body_make.PLAY
tmp = tempfile.mkdtemp(prefix="body_three_")
try:
    L = os.path.join(PLAY, "lib")
    os.makedirs(os.path.join(tmp, "loaders"))
    os.makedirs(os.path.join(tmp, "utils"))
    shutil.copy(os.path.join(L, "three.module.js"), tmp)
    for sub, f in (("loaders", "GLTFLoader.js"), ("utils", "BufferGeometryUtils.js")):
        s = open(os.path.join(L, sub, f), encoding="utf-8").read().replace("from 'three'", "from '../three.module.js'")
        open(os.path.join(tmp, sub, f), "w", encoding="utf-8").write(s)
    open(os.path.join(tmp, "package.json"), "w").write('{"type":"module"}')
    shutil.copy(os.path.join(HERE, "body_three_check.mjs"), os.path.join(tmp, "check.mjs"))
    files = [body_make.VEE] + [os.path.join(PLAY, "models", n + ".glb") for n in body_make.BODIES]
    env = dict(os.environ, PLAY=PLAY.replace("\\", "/"))
    r = subprocess.run(["node", "check.mjs"] + [f.replace("\\", "/") for f in files], cwd=tmp, env=env, capture_output=True, text=True)
    print(r.stdout, r.stderr[-1500:])
finally:
    shutil.rmtree(tmp, ignore_errors=True)
