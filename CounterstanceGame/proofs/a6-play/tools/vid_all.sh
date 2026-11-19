#!/bin/bash
# Proof A6, clips from video: all sixteen, from the BVH files to the clips, the sheets and the check. From anywhere:
#   bash D:/code/MeProjects/CounterstanceGame/proofs/a6-play/tools/vid_all.sh [name ...]
# (no names: all sixteen). Needs Blender 5.1 at its usual place and Python with numpy and Pillow. Writes play/clips/vid_<name>.glb and
# .json, out/vid/<name>.jpg; the tiles the sheets are made from go to a scratch folder ($TMP/vid_tiles) and are removed after.
A6=D:/code/MeProjects/CounterstanceGame/proofs/a6-play
BLENDER="C:/Program Files/Blender Foundation/Blender 5.1/blender.exe"
BLEND=D:/code/MeProjects/CounterstanceGame/proofs/a4-physics/data/run/clip_run.blend
TILES="${TMP:-/tmp}/vid_tiles"
NAMES="${@:-clyde_fire clyde_shot clyde_guard clyde_hit clyde_raise clyde_cut guard hit_hard hit_light parried stagger limp knees sweep thrust lean}"
rm -rf "$TILES"
"$BLENDER" -b "$BLEND" --python "$A6/tools/vid_retarget.py" -- --tiles "$TILES" $NAMES > "$TILES.log" 2>&1 || { tail -20 "$TILES.log"; exit 1; }
grep -c "^VID" "$TILES.log"
python "$A6/tools/vid_sheet.py" "$TILES" $NAMES
python "$A6/tools/vid_check.py" $NAMES --ref slash1 thrust him_recoil1 backstep
rm -rf "$TILES"
