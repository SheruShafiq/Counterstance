# 2B's model and animations (NieR:Automata), a community rip: STUDY ONLY

The user, 2026-10-15: "in the downloads folder, currently am downloading what I believe is the original 2B's model and animations from Nier
Automata. Someone open sourced them. So maybe something worth looking at." `2B_Rip_v1_6_R.blend` (126 MB, Blender 3.4 file, zstd-compressed).

**Study only, never shipped or copied into the game** (Square Enix / PlatinumGames assets, a rip; as agreed for third-party footage, Q164).
dev/refs is never served (.vercelignore).

What's in it (read without Blender, `blender-asset-tracer` + `zstandard` in dev/.venv): one armature, 46 objects, 30 meshes, 13 materials,
21 images, and **928 actions** (`actions.txt`), named by the game's own motion files: `pl0000_XXXX.mot` (pl0000 is 2B). The ids are not
move names: the NieR modding community's lists map them (search "pl0000 mot list" / the NieR:Automata modding wiki).

Why it matters (CS-238): docs/refs/2b/NOTES.md broke 2B's moveset down from a showcase video, but the video has no side view of her walk,
run or sprint; this has the real curves, any angle, any frame. The plan: on a machine with Blender (`brew install --cask blender`), export
the run, sprint, jog and the sword moves' bone curves (a Python script, headless: `blender -b file.blend -P export.py`) to JSON, map her
skeleton onto ours (hips, spine, neck, head, shoulders, elbows, hands, hips, knees, feet), and draw her through the live eye beside Vee:
the same camera, the same speed. A measured reference for "sleek", not a template to copy (references are standards).

## Read in Blender, 2026-10-16 (Blender 5.2.2, `/Applications/Blender.app`)

The file opens headless (`/Applications/Blender.app/Contents/MacOS/Blender -b <file> -P <script>`; the scripts: `dev/tools/blender/`).
The rig is `2BRip_Rig`, 185 bones with numeric names: `bone000` the hips; `bone001`-`bone005` spine to head; `bone006`-`bone009` left arm
to hand, `bone010`-`bone013` right; `bone014`-`bone018` left leg to toe, `bone019`-`bone022` right; then fingers (bone2xx, bone5xx) and the
skirt, hair and cloth bones (bone3xxx). She faces -Y. No sword mesh in the file: the sword moves animate an empty hand. In Workbench the
textures render blue (a material mapping); fine for reading poses.

**Found by measuring leg swing across all 928 actions** (`gait-scan.py`, results in `gait-scan.json`), then rendered (`sheets/`, side
above, front below, 8 frames across the loop):
- `pl0000_0001` the walk; `0002` the run (one loop, two strides, 13.6 frames at the file's 24 fps: about 210 steps a minute);
  `0006` the sprint (10.4 frames: about 275 a minute), `0003`/`0004` the stops and skids. `0067`, `0055` and the `c0xx`-`c6xx` families
  are knockdowns and their variants (`c0`/`c2`/`c4`/`c6` prefixes repeat a move for other states).
- **The sprint is the shape the user drew for Vee** (docs/refs/vee/sheet2-jog-run-sprint.jpg): the whole body one forward line from the
  back foot to the head (head about 0.36 m ahead of the hips against 0.21 m in the run), the hips lower (0.84 m against 0.90), the arms
  streaming behind, the back leg kicking long behind her and never coming down under the hips. That last point is exactly what
  CS-238's first look said Vee's run still lacks.

Next (not done): export `0002` and `0006` bone curves to JSON, retarget onto our channels and draw her beside Vee through the live eye.
