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
