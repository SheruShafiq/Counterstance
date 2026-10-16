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

## Through our rig, beside Vee, 2026-10-16 (the user: "export 2B's run and sprint curves, retarget them onto our rig and draw her beside Vee")

1. `dev/tools/blender/export-joints.py` writes her joints at 60 Hz (`joints/0001,0002,0006.json`).
2. `node dev/tools/retarget-2b.mjs 0006` scales her to Vee's legs (×1.32: Vee's leg is 1.03 m, 2B's 0.80 m in this file), takes her travel out
   as a straight line (the sprint carries ~5 m of root motion a loop; the sway stays), and solves each frame through the game's rig
   (pose-solve: hips, hands, feet and the chest's facing as goals; her spine's lean set outright, since the rig's chest facing is level).
   Misses: 6 cm or less (feet at toe-off the most). Writes `retarget/<id>-vee.json`.
3. The live eye plays it on Vee's real body: `Eye.take(name, { hero: 'vee', pup: 'dev/refs/2b-rip/retarget/0006-vee.json', pupRate: 0.88 }, script)`
   (her blade aim kept: 2B's file has no sword). pupRate matches 2B's ground speed to Vee's so the feet plant: at Vee's size 2B runs
   8.3 m/s and sprints 11.9 against Vee's 7.2 and 10.5, so she's played at 0.86 and 0.88 of her real cadence.
   Pictures: dev/refs/eye/2026-10-16_frames_vee_vs_2b.png (rows: Vee's run, 2B's run, Vee's sprint, 2B's sprint; the same frames, from
   the side, in silhouette) and 2026-10-16_runs_chrono_vee_vs_2b.png (the chronos with the hands', feet's and hips' paths).

**What it shows.** The lean is not the difference: in the channel both lean about the same (Vee's run 40°, sprint 38-47°; 2B's run 20-27°,
sprint 38-45°). The difference is the **legs' spread and the open chest.** 2B's stride opens wide: the back leg extends long behind her
and the front foot reaches well ahead, in the run as much as the sprint, and her chest stays open with the arms swinging wide (the front
hand reaches to shoulder height). Vee keeps her legs folded under her hips with the knees driven up in front, and in the sprint her back
rounds and the head drops: the "hunch back" and the seated read the user named (FB-838) are the folded legs under a curled torso, not too
little lean. One frame of 2B's sprint (flight, f184) comes out upright through our rig while the Blender render of the same moment leans:
a retarget artifact to check before trusting that phase.

## Her precision on Vee, the A/B, 2026-10-16 (the user: "we use that level of precision her model file has to offer in her animations, see how much of a difference it'll make")

- The retarget now sets her lean, side tilt and the hips' and chest's turns outright from her body (the solve traded them and stood her
  upright in the sprint's flight; cLean 0, our torso being one piece), pulls each frame towards the last and solves the loop twice so it
  closes, keeps each arm's reach positive (the rig's hand target is a direction × a reach, so two answers), and matches the elbows too
  (a new `elbow` goal in pose-solve.mjs). Misses: run 1-4 cm, sprint up to 6 cm (elbows 12).
- `node dev/tools/precision-2b.mjs 0006` splits each channel into its first 2 harmonics (what a procedural gait of a few sines carries:
  ours is) and the detail above, and writes `<id>-vee-smooth.json`. The detail moves her body: run 2-6 cm rms (worst 14, the elbows);
  sprint hands 10-14 cm rms (worst 27), feet and knees about 6 (worst 17). Her precision lives in the sprint's arms and its plants.
- Try options → Vee → **2B's precision (study)** (js/refpose.js; developer-only, fetches from dev/refs, so nothing off localhost): today's /
  2B every frame / 2B smoothed, played by the ground covered (feet plant at any speed), faded in above a walk.
- First look (dev/refs/eye/2026-10-16_precision_run.png, _sprint.png; rows today / full / smooth): full and smoothed read almost the same
  in stills: the open stride and the line survive smoothing. Today's against either is the big difference. Stills can't show snap and
  timing, which is where the detail would show: that's the user's to feel in play (TO_TEST).

**Played and rejected, 2026-10-16** ("yeah okay that's a fail, let's just use 2B's animations for learning purposes", FB-884): the Try option
and js/refpose.js are gone. What stays, for study: the Blender scripts, retarget-2b.mjs, precision-2b.mjs, the solved loops here and the
live eye's puppet (`Eye.take(name, { hero: 'vee', pup: 'dev/refs/2b-rip/retarget/0006-vee.json' }, script)`), to draw any of her moves on
our body beside our own.
