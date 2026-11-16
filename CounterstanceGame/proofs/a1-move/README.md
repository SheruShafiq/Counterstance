# Proof A1, groundwork: what was asked, what was made, what was not checked

Claude (Opus 5.5, a Claude Work session), 2026-11-10, for the session "Fable 5.2 game codebase analysis" and the user.
Brief: `BRIEF-claude-work.md` (this folder). Nothing in the old build (`D:\code\MeProjects\Counterstance`) was changed; none of its
checks, landings, hooks or dev tools were run (its game files were read and served read-only to a browser; see Task 2). No git, no
commits, no downloads except PyPI packages into `.venv` here (numpy, scikit-image, opencv-python-headless; Pillow was already there).

**Before you read on:** when I started, this folder already held `.venv` (with Pillow) and empty `tools`, `trace` and `vee` folders,
and `..\a2-hit\` now holds a second sound report, `SOURCES-recheck.md`, written by "another run". Another session may be working on this
same brief. I overwrote nothing I had not made myself. Please check that two sessions are not writing here at once.

---

## Task 1: the film's poses off its frames (method test only, as the brief says)

**Stopped at the one-second test, as asked.** The judging session should look at the overlay before both sequences are traced.

Made:
- `tools/trace.py`: pulls a second of a film at full resolution (1920 x 1080, 24 fps; frame index = second x 24 + ff, the frame sheets'
  own numbering, checked: f16 = the sheet's 4:12+15) and traces both fighters.
- `trace/remake-2026_04-12.json`: per frame, per fighter, points in pixels with a confidence, the frame rate and size, and the class.
- `trace/remake-2026_04-12_overlay.jpg`: 24 frames, 6 x 4, each 640 x 360 (16:9, never squeezed). Magenta = yellow fighter, cyan = red,
  orange = blade (dot = hilt, x = tip). Filled dot / thick bone = confidence 0.5 or more; ring / thin = a guess. Dimmed = not traced.
- `trace/remake-2026_04-12_eye.json`: the frame classes I set **by eye** (flash, smear, close-up, or partial with the fighter skipped).
- `trace/frames/remake-2026_04-12/`: the 24 full-resolution frames.

Method: separate each figure by colour (HSV: yellow H 14-32 S≥140 V≥90; dark red H≤8 or ≥170, S≥170, V 20-130), clean it, thin it to
a skeleton. Head = the thickest disc (distance transform). Neck = the skeleton just outside that disc. Limb ends = skeleton ends, kept
by greedy branch length from the neck. Feet = the two lowest ends, hands = the two farthest of the rest. Hips = where the two foot paths
part. Elbows and knees = the point of greatest bend on each limb path. Blade = the longest light-grey straight line with one end
within 70 px of a hand, rejected if light pixels fill a band either side (a smear, not a blade). Limbs are named `near`/`far` (nearer
to / farther from the opponent in x), **not** anatomical left/right: a stick figure gives no way to tell.

How well it worked (24 frames):
- **5 traced in full** (4:12+15, +16, +17, +20, +21), **12 partly** (one fighter skipped, or the bodies cut by the frame's edge), **7 not
  traced**: 3 flash (+04, +11, +13), 3 close-up (+05, +10, +12), 1 smear (+00). The classes are my judgement from the frames, not
  the tool's; its own flash/close-up flags are kept in the JSON as `auto_flags`.
- **Reliable:** the head (found in every traced figure; the disc is unmistakable), the neck, and the hands and feet when the figure
  shows four separate limb ends.
- **Often wrong or guessed:** which end is a hand and which a foot when a limb is hidden or crosses the body (then only 2-3 ends are
  found and names are guesses, noted per figure); hips (7 times the legs seemed to part at the neck, flagged); elbows and knees on a
  straight limb (the "bend" point is then arbitrary, so its confidence is low by design). The confidence numbers are heuristics, not
  measured errors.
- **Blade: weak.** Found for 8 figure-frames of 28. A blade inside a white swing arc is rejected on purpose, so red's blade is missed
  in most of the wide frames. The gold guard is not detected separately; "hilt" is simply the blade end nearer the hand.
- Points on the frame's edge get confidence 0.05 and a note (the limb leaves the frame; the point is not a joint).
- Yellow is drawn thick (limbs about 30 px at this framing), and an arm held against the body merges with it, so that arm's hand is lost.
- Honest summary: good enough to read the timing and the head/hand/foot paths of the wide shots; not good enough to read elbows,
  knees or the blade without a person checking each frame. A hand-corrected pass (click to fix a point) would be the next step if the
  judging session wants joint-level accuracy.

### The two sequences (found on the frame sheets, `frames\<film>\<mm-ss>.jpg`)

| film | first frame | last frame | frames | why there |
|---|---|---|---|---|
| Remake (`combat-gods-remake-2026.mp4`) | **4:08+01** | **4:46+05** | 917 | 4:08+01: the cut to red, who draws his sword (4:08+18-23). 4:46+02 to +05: yellow's sword is knocked away and lands; from 4:46+06 it is a punch, then the fistfight. |
| Combat Gods II (`combat-gods-ii-2022.mp4`) | **9:15+00** | **9:23+06** | 199 | 9:15+00: red's sword spin, after the lightning shot of yellow (9:13-9:14). 9:23+04 red vanishes in a flash; 9:23+07 the two meet bare-handed and 9:23+15 cuts to the close hand-fight. |

Unsure, for the judging session to decide:
- **In Combat Gods II, yellow fights with nunchaku, not a sword**; only red has the sword. It is a weapon-against-sword fight.
- Remake: yellow already has a sword and there is blood in 4:02-4:05 (a cut on red), and yellow charges with it in 4:06-4:07. I started
  at red's draw; the range could start at about 4:02 instead.
- Blood in II, seen on the sheet but **not yet logged frame by frame** (that waits for the full trace): a spray from yellow at
  9:22+10 to +13, drops in the air to about +15. Earlier blood at about 9:07 and 9:10 is outside this range.

---

## Task 2: Vee out of the old build and into Blender

### The route, and why (decided before the export, after reading `dress.js`, `cast.js`, `rig.js` and `dev/scenarios/body-clay.js`)

The old build has no model file of Vee: `dress.js` makes her surfaces every frame from the solved joints (the suit body is a `Skin` of
lofted rings, plus the sheet head, hair meshes and hair ropes, hands, feet, sprung trousers). Rebuilding that in Python would be a
second copy that could drift. So the export **runs the game's own code** and takes the surfaces as the game makes them:

1. `tools/serve.py` serves the old build read-only on 127.0.0.1 and adds one script, `tools/web/export.js`, to its page.
2. `export.js` runs the steps of the script that made the approved clay sheet (`dev/scenarios/body-clay.js`): the playground, Vee,
   the same A-pose, the same 0.3 s to settle, body variant B (the live default, and the approved sheet's). It writes its own fake clock
   in place of the old dev harness's, so none of the old build's dev tools run.
3. It takes every visible mesh of her dressed figure, vertex for vertex, in that pose. That pose is the bind pose.
4. The skeleton: 15 bones at the rig's solved joints (torso at the hip, head at the neck, upper arm, forearm and hand, thigh, shin and
   foot on each side, and a head end).
5. The weights:
   - The body uses the suit's **own** ring weights, mapped to bones exactly as `cast.js castTemplate` maps them for the townsfolk (the
     only skin weights in the old build), with elbow and knee blended.
   - The head, hair, ponytail ropes and eye patches are rigid on the head. Hands and feet are rigid on their bones.
   - The trousers and waistband take the nearest 6 body vertices' weights, from their own side's leg below the hips, smoothed over the
     garment. A first version took any nearest vertex, and the pose test tore the trousers into strips. Fixed and re-tested.
6. `GLTFExporter` (three 0.170.0, `node_modules`) writes `vee/vee.glb`.

Why not the alternatives:
- Writing her surfaces again in Python would not be faithful.
- Exporting `cast.js`'s townsfolk mesh would give a townsperson built on her template, not Vee: their head, clothes and girth differ.

Made:
- `vee/vee.glb`: 24 meshes, 15 bones, 1.755 m crown to sole, facing +Z in glTF (-Y in Blender), feet at 0.
- `vee/vee_export.json`: every mesh with its vertex count and how it is weighted, the joints, the bounds, and the log (no errors).
- `tools/export_vee.sh`: makes both files again. It starts the server and headless Chrome on a throwaway profile, then stops only that
  Chrome (`tools/stop_export_chrome.ps1`). A headless run gave a glb **byte-identical** to the run in the app's browser pane.
- `tools/render_vee.py`: Blender 5.1 `--background`. It imports the glb and renders 8 clay views, body-only and dressed, plus a pose test.
- `tools/sheet_vee.py`: builds the sheets below.
- **`vee/vee_blender_vs_approved.jpg`**: Blender's 8 views of the body (as the approved clay keeps it: body, head, hair, hands, feet)
  beside the approved `clay_vee.png`. Same cells (260 x 480), same scale (350 px crown to sole), same pose.
- `vee/vee_blender_dressed.jpg`: dressed, beside the approved `whole_vee.png`.
- `vee/vee_pose_test.jpg`: bones turned in Blender (right arm forward, left elbow bent, right knee lifted, head turned).

### Every difference I can see between the Blender model and the approved one

Measured by silhouette, each Blender view against the same approved view:
- **Head and proportions: no difference found.** In all 8 views, the top, bottom, left and right extents match to the pixel or to
  1 px, at 350 px for her height (1 px ≈ 5 mm).
- What differs is a one-pixel rim on one side of each figure (anti-aliasing, and the two renderers centring half a pixel apart).
- I did not compare at close range (the approved `hq_close_vee.png` is at 0.7 m), so finer differences in the face may exist unchecked.

The rest, seen or known:
1. **Hair:** the side strands by her face differ by a few pixels at 0° and 180°. The ponytail and strands are ropes simulated in the
   game. In the glb they are frozen as they hung at export and rigid on the head, so they will not swing.
2. **Look:** the glb has plain grey materials. The game's look is not in it: the black shade, the rim light, the suit's drawn lines
   and marks, and the white almond eyes. All of those are drawn by the game's shaders. The eyes come across only as the two face
   patches the shader draws on (`eye_R`, `eye_L`, rigid on the head), with no eye drawn on them.
3. **Body deformation:** the game rebuilds every ring each frame (rotation-minimising frames, dual-quaternion blends). The glb uses
   ordinary linear skinning on 10 body bones. Shoulders, elbows, hips and knees will crease or thin in strong poses. Not measured.
4. **Trousers and waistband:** frozen at their settled A-pose shape and skinned approximately. In the game they are sprung cloth. In
   the pose test they follow the leg, but the lifted leg's trouser swings out like a sail behind her.
5. **Hands:** rigid, in the clay pose's fist (hand plus thumb mesh). The game's open-hand and curl shapes are not exported. There are
   no finger bones and no wrist other than the hand bone.
6. **Skeleton:** no spine or neck chain (torso and head only), as in the old rig. Bone roll is whatever Blender's glTF importer
   chose. In the pose test a positive thigh turn swung the leg backwards, so posing needs those axes learned or the bones re-rolled.
7. **Not in the glb:** her weapon, the eyes' trail, the ground shadow disc. Her neck ribbon or scarf is absent in both: the user
   removed it on 2026-10-29 ("ditch Vee's scarf not a fan", quoted in `dress.js`).
8. **Dressed comparison:** the approved `whole_vee.png` shows her in a different pose (idle, hands on hips), so that sheet compares
   the garments by eye only, not by measurement.
9. **The suit core lights** at the small of her back (disc, ring, dot) are in the glb as small meshes rigid on the torso
   (`suit_core_light`).

---

## Task 3: raw material for a hit that is not a beep (research only)

`..\a2-hit\SOURCES.md` (made by a sub-agent of this session; read and summarised here). It recommends Freesound with the CC0 filter for
real recordings of both sounds, and optionally Stable Audio Open (Small 1.68 GB or 1.0 4.85 GB plus a 624 MB decoder; gated on
Hugging Face; Stability Community License, which allows commercial use under US$1M annual revenue with registration). Every other model
checked has a non-commercial licence. The user would click:
1. A Freesound account, then on each sound check "Creative Commons 0" and download it.
2. Optionally, a Hugging Face account, accept the model's terms, and make an access token.
3. Before any commercial release, register at stability.ai/community-license.

`..\a2-hit\SOURCES-recheck.md` is the second, independent check by "another run" (see the top of this file). It reaches the same
route: CC0 recordings first (Freesound, Kenney), Stable Audio Open as an optional extra after a listening test.

Not verified there: whether Stable Audio Open runs on native Windows; how real its blade-into-flesh sounds are; each Freesound sound's
licence page one by one.

---

## Not checked

- The full trace of both sequences, and the blood log (waiting for the judging session, as the brief says).
- The trace at joint level against a person's reading. The overlay is for that.
- Vee in Blender at close range (face, hands, feet). Deformation in real fight poses. The glb in any engine other than Blender 5.1.
- Whether the old build's hero code makes the same Vee in every option: I used the defaults (body B), and the export logs them.

## Open questions

1. Does the judging session accept the trace method, or want a hand-corrected pass before both sequences are traced?
2. Are the two ranges right? In particular: start the Remake at 4:02 instead, and does the nunchaku-against-sword fight in II count?
3. For posing in Blender: keep this 15-bone rig, or re-rig her? The a0 brief asks for wrists, fingers and a spine in a new model anyway.
