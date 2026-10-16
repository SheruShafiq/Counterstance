---
name: motion-ref-tools
description: "Tools installed 2026-10-09 for studying the user's animation references (video frames, contact sheets, pose skeletons)"
metadata:
  node_type: memory
  type: reference
  originSessionId: 155c377a-e2c2-421c-bddd-1dcb34ccbc1f
  modified: 2026-10-09T13:25:38.804Z
---

Installed 2026-10-09 at the user's request ("install ffmpeg and any other tools that'll help you") for the Vee animation info dump:
- `ffmpeg` / `ffprobe` (Homebrew): pull frames from reference clips.
- `magick` (ImageMagick 7): contact sheets (`magick montage`), crops, onion-skin overlays.
- `yt-dlp`: fetch a reference video the user links (still ask before downloading).
- MediaPipe pose estimation in a venv: `~/.venvs/motion/bin/python` (mediapipe, opencv, numpy); model at `~/.venvs/motion/models/pose_landmarker_heavy.task`. Gives joint angles from a video to compare against `dev/tools/pose-read.mjs`.

Notes go in `docs/VEE_MOTION.md`, sketches and frames in `docs/refs/vee/<move>/`.
