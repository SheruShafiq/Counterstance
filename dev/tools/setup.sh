#!/bin/bash
# One command for every dev tool on a new machine (or after a clean): bash dev/tools/setup.sh   (npm run setup)
#   1. node: three r170 and Playwright (dev/check.mjs, dev/tools/run.mjs, the clip tools), and Playwright's Chromium
#   2. python: dev/.venv with MediaPipe for tracking reference clips (dev/tools/ref_pose.py), and the pose model
# Idempotent: run it again any time. Nothing here ships (node_modules, dev/.venv, dev/models are git- and vercel-ignored).
# Versions are pinned where newer ones broke: mediapipe 1.0.1 crashed on macOS ("Service is unavailable", 2026-10-01),
# and mediapipe needs python 3.9-3.12.
# Windows (Git Bash, 2026-10-15, the machine move): the venv keeps its python in Scripts, so setup links dev/.venv/bin to it and every
# tool's dev/.venv/bin/python works unchanged; python 3.12 comes from the py launcher or uv; speech-to-text is faster-whisper (mlx is Apple-only).
set -euo pipefail
cd "$(dirname "$0")/../.."
echo "── node tools"
npm install --no-audit --no-fund --loglevel=error
npx playwright install chromium
[ "${1:-}" = "--node-only" ] && exit 0
echo "── python (reference tracking)"
WIN=""; case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) WIN=1;; esac
PY=""; for c in python3.12 python3.11 python3.10 python3.9; do command -v $c >/dev/null && { PY=$c; break; }; done
if [ -z "$PY" ] && [ -n "$WIN" ]; then
  for v in 3.12 3.11 3.10; do py -$v -c "" 2>/dev/null && { PY="py -$v"; break; }; done
  [ -z "$PY" ] && command -v uv >/dev/null && { uv python install 3.12 >/dev/null; PY="$(uv python find 3.12)"; }
fi
if [ -z "$PY" ]; then echo "need python 3.9-3.12 for mediapipe (Mac: brew install python@3.11; Windows: winget install astral-sh.uv), then run this again"; exit 1; fi
[ -x dev/.venv/bin/python ] || [ -x dev/.venv/Scripts/python.exe ] || $PY -m venv dev/.venv
# (Windows: the junction makes dev/.venv/bin/python resolve for bash and for node's execFile alike)
[ -n "$WIN" ] && [ ! -e dev/.venv/bin ] && cmd //c mklink //J "$(cygpath -w dev/.venv/bin)" "$(cygpath -w dev/.venv/Scripts)" >/dev/null
WHISPER=mlx-whisper; [ "$(uname -s)" = Darwin ] || WHISPER=faster-whisper
dev/.venv/bin/python -m pip install -q --upgrade pip
dev/.venv/bin/python -m pip install -q mediapipe==0.10.21 numpy==1.26.4 opencv-contrib-python==4.11.0.86 pillow imageio-ffmpeg pypdf pypdfium2 youtube-transcript-api $WHISPER blender-asset-tracer zstandard  # the last four (pypdfium2: slides drawn as pictures, the text layer often empty): dev/tools/research (page.py, transcript.py, transcribe-local.py)
mkdir -p dev/models
M=dev/models/pose_landmarker_heavy.task
[ -s "$M" ] || curl -fsSL -o "$M" https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/latest/pose_landmarker_heavy.task
echo "── checking"
dev/.venv/bin/python -c "import mediapipe, cv2; print('mediapipe', mediapipe.__version__, '· opencv', cv2.__version__)"
node dev/tools/clip-lint.mjs | head -1
echo "ready: node dev/check.mjs · node dev/tools/run.mjs dev/scenarios/smoke.js · docs/guide/testing.md for references"
