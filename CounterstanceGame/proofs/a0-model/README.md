# Proof A0: Vee rebuilt from the user's sheets in Blender

Claude (Opus 5.5, a Claude Work session), 2026-11-10. Brief: `BRIEF-claude-work.md`. Nothing in the old build was changed; no git.
Stopped at the clay body and head, as the brief says. Two attempts are here: the second, on a MakeHuman base, is the one to judge.
The first is kept below for the record.

## Attempt 2 (the one to judge): a MakeHuman base fitted to the sheets

The user chose this route ("Try MakeHuman base") and approved the downloads ("Yes, both").
- **Downloaded:** MPFB 2.0.18, 45,956,992 bytes, from extensions.blender.org. Its SHA-256 matched the site's published hash.
- **Installed:** into a separate Blender profile, `blender_profile/` here. The user's own Blender is untouched.
- **Not downloaded:** the 267 MB asset pack. The body sliders and rigs come with the add-on, so it was not needed.

### What I would say about her now

**She is good-looking from every angle, in clay and in the shade look.** See `vee_mh_views.jpg`: her head from five angles and her
body from four, each in clay and in the shade look (black with a white rim, the sheets' own look).
- **Grey clay hid a fault.** The user saw it before I did (2026-11-10: "her mouth is a crater", then "It looks awesome from all angles
  except the side. Maybe because it's gray clay"). The shade look and the silhouette over the sheet's profile are now part of the check.
- **Against the port (`vee_sheet_port_new.jpg`):** closer to the sheet than the old game's body. The curve of hip and glute, the
  narrow waist, the slender forward-leaning neck and the full skull behind the face all read.

What is still off (no caveat hidden):
- **Head size:** the head is 7.36 heads to her height. The body sheet says 6.85 and the old game 8.0. The fit matched the head's
  *width* to the sheet, but its height follows MakeHuman's. Which count to keep is the user's call.
- **Shoulders:** 2.1% of her height wider than the sheet's (about 3.7 cm), with the shoulder slider past its normal limit (-1.23).
  The neck is 1.1% wider. Narrower needs a sculpt or a custom target.
- **Hands and fingertips:** the hands end 4.3% of her height higher than the sheet's in the front view. MakeHuman's relaxed fingers
  curl and spread where the sheet's hang straight; arm length itself matches (+0.8%). In the pose test the fist's thumb sticks out.
- **Feet:** toes are modelled. The sheet's feet are smooth socks; a bodysuit would smooth them.
- **Bodysuit:** nipples are reduced with MakeHuman's own sliders, not removed. They still show faintly.
- **Eyes:** none yet, as in attempt 1. The game draws them on the face.
- **One speck:** a single-pixel dot remains near the jaw at four times magnification.
- **Overlap:** the outline overlaps the sheet's at 0.74 front, 0.71 side and 0.71 back. Ratios match, but the stance and the hands differ.

### How she is made (all by script: `tools/mpfb_vee.py`, run with the separate profile)

1. **A female MPFB human:** gender 0, age 0.5, muscle 0.55, weight 0.42, proportions 1.0, cup 0.6, firmness 0.85.
2. **The pose, set first:** MakeHuman's game-engine rig (53 bones). The arms swing to the sheet's angles (26.7° from vertical in the
   front view, 5.0° in the side). The thighs turn so the ankles stand where the sheet's do, and the hands straighten on the forearms.
3. **Twelve detail sliders fitted** so nine ratios match the body sheet. The ratios are measured on her silhouettes, rendered on the
   sheet's own pixel grid with the same code that measures the sheet: shoulders, waist, hips, crotch height, neck, head width, bust
   depth, hip depth, arm length. Least squares, damped, best of six rounds; MPFB refits the rig after every change. Final RMS error
   0.0098 of her height:

   | measure (fraction of height) | sheet | model | difference |
   |---|---|---|---|
   | shoulder width | 0.248 | 0.269 | +0.021 |
   | waist width | 0.119 | 0.124 | +0.004 |
   | hip width | 0.205 | 0.218 | +0.013 |
   | crotch height | 0.493 | 0.490 | -0.003 |
   | neck width | 0.054 | 0.065 | +0.011 |
   | head width at the eyes | 0.106 | 0.106 | 0.000 |
   | bust depth (side) | 0.140 | 0.146 | +0.007 |
   | hip depth (side) | 0.127 | 0.129 | +0.002 |
   | arm length | 0.328 | 0.336 | +0.008 |

4. **The bodysuit and Vee's head:**
   - Nipples reduced with sliders, the crotch smoothed.
   - MakeHuman's hidden helper geometry deleted.
   - The mouth's and eyes' insides dissolved, subdivided and closed.
   - The head and neck shrink-wrapped onto Vee's head envelope (`tools/head_env.py`, `model/head_env.ply`), with the inner lip
     layer that caused the specks removed.
5. **The head envelope:**
   - **Widths:** the approved head's (`HEAD_SHEET.vee`).
   - **Front and back reach:** measured off the face sheet's profile wherever the horns don't cover it. The approved head was
     shallower than the sheet's: 1.46 head units deep at the eye row against the sheet's 1.70. This is why the side looked wrong.
   - **Profile features (nose ridge, lip recess, chin):** on the middle line only. Applied across the face they had made bands
     from ear to ear.
   - **The neck:** the sheet's own, read off its profile (some rows by eye where the mask broke; noted in the script).

Files:
- `model/vee_mh.blend`, `model/vee_mh.glb`: 12,078 vertices, 53 bones with MakeHuman's weights.
- `model/vee_mh_fit.json`: every slider and measure.
- `vee_mh_views.jpg`, `check_body.jpg`, `check_head.jpg`, `vee_sheet_port_new.jpg`, `ratios.md`, `pose_test.jpg`.
- `tools/render_mh.py`: makes the views and the pose test.

### 2026-11-11: the head to the body sheet, and the hair

**Head size.** The user: "I like the body sheet". The fit's head measure is now the head's *height*, crown to chin, against the body
sheet's 136 of 931 px. It used to be the head's width, which the approved envelope sets anyway. Result: 6.9 heads tall (sheet 6.85),
fit RMS 0.004 of her height, shoulders now +0.8%. The ratio table above is from before this change; `model/vee_mh_fit.json` has
the current numbers.

**Hair** (`tools/hair_vee.py` -> `model/vee_mh_hair.blend`, `model/vee_mh_hair.glb`; `vee_mh_hair_views.jpg`, `pose_test_hair.jpg`).
The user: "now that we have much improved tooling we can much prettier hair no?" The style is the approved Fuller v2 (FB-960,
FB-1020, the a0 brief's "a high ponytail"), rebuilt as real shapes:
- **The cap:** one shell over the scalp, rising from the skin at the hairline as a 2.3 cm gradient, 8 mm over the skull. Thirty
  narrow grooves converge into the tie like pulled-back hair.
  - Separate clumps were tried first. Narrow, they read as cornrows; wide, they crossed on the way to the tie and read as fish scales.
- **The tie:** a slim torus over a smooth sleeve, which hides the ponytail's roots.
- **The ponytail:** 16 blades that rise out of the tie, arc over and fall to the shoulder blades. Full to two thirds, then pointed;
  they fan to about ±4 cm and the tips curl out off the back. Every point is kept at least 1.4 cm off the body.
  - It hangs on four new bones (`ponytail_01..04`, a chain on `head`), weighted along its length. The pose test swings it.
- **Locks:** two at the temples, 1.5 cm across (FB-960).
- **Size:** 13,187 vertices, rigid on `head` except the ponytail.

Still off, honestly:
- **The cap is quiet in the shade look.** The grooves show in clay but barely catch the rim, so from the front she reads as a sleek
  dark head with a high tie. That is close to the sheets' silhouette, but not as much visible hair as the approved game version.
- **The tie** is still a little knotted in clay from the front.
- **The temple locks** are fine lines and may vanish at the play camera.
- **Not done:** no collision with the arms or sword, and no physics. In the game the ponytail would need its own spring, as the old
  ropes had.

**An idea for the user (not built):** the night-sky ponytail. The same shape, but its blades run black from the tie and open into the
starfield the user's sheets fill her with ("starfield surface"), ending in a few star motes that drift off when she whips her head
and settle when she is still; gold with the Weight.
- **Risks:** a bright moving element beside her eyes and suit lines (the scarf was removed, 2026-10-29: "ditch Vee's scarf not a
  fan"), and a slight bend of "colour only in the light".
- **Cost in the game:** a shader gradient and a handful of particles.
- **Plan:** only after the shape is approved, as a render to judge.

### Not checked (attempt 2)

The head at the game's camera; the twelve-angle orbit with eyes and hair (there are none yet); real fight poses beyond the pose test;
the glb in anything but Blender; MakeHuman's licence for the base mesh and its sliders by name. The site says "All core assets are
shared under Creative Commons, CC0", but doesn't name them.

---

## Attempt 1 (kept for the record): a scripted signed-distance field. Its verdict was no

The files carry an `sdf_` prefix (`sdf_check_body.jpg`, `sdf_vee_sheet_port_new.jpg`, ...), and `model/vee_a0.*`.

### The verdict, honestly (the user asked, 2026-11-10: "are they actually good looking models?")

**No.** The outline matches the sheet: front 0.91 and side 0.93 overlap, and the measured ratios are within 0.03 of her height (table
below). But as a model, looked at in clay, she is not good-looking, and I would not ship it:
- **The neck** is a thick column, like a turtleneck: the sheet's neck is slender and leans forward out of the shoulders.
- **The upper back** is a box from behind, and a flat shelf sits across the shoulders.
- **The bust** is two balls set on the chest, not forms that grow out of it.
- **The hips** end in a ring at the crotch (a "shorts" line), and from behind the glutes read as one block.
- **The legs** show faint horizontal banding.
- **The feet** are slabs.
- **The head** is the approved envelope (`HEAD_SHEET.vee`), so its outline sits on the face sheet. But with no eyes and in plain clay
  it is an egg with a shallow face. The sheet's face is carried by the almond eyes and the nose ridge, and I did not make the eyes.
- **What works:** the hands (palm, three-part fingers, thumb) read as hands. The rig poses. Proportions follow the sheet.
- **Against the port, side by side (`vee_sheet_port_new.jpg`):** the port from the old game is the better-looking body today. It is
  smoother, sleeker, and its joins are clean, even though its proportions differ more from this sheet. This proof has not beaten it yet.

Why: I built her the way the guide (`docs/guide/models-from-sheets.md`) says failed for the heads in rounds 1 to 6. I read rows off
the silhouettes and added primitives for the bust, glutes, trapezius and deltoids. Each fix makes the next join visible, and the rounds
here went the same way: three rounds, and only the last is kept on disk. The first had ledges everywhere and a block on the lower back
(a bug, fixed). The second still had boxy shoulders. The third is above.

## What I recommend instead (a decision for the user and the judging session)

1. **Start from a real human base mesh and fit it to the sheet's measures. This is my recommendation.** MPFB 2, the MakeHuman add-on
   for Blender, makes a clean, rigged, anatomically sound body (shoulders, neck, feet, hands with fingers, a full skeleton with a spine)
   whose proportions are set by sliders and can be scripted. The fitting would be by script, from the ratios measured here, then
   checked in clay beside the sheet. What I could not check, and what you would approve:
   - a download of the add-on and its base assets (sizes not verified)
   - its licence (the MakeHuman assets are said to be CC0; not verified today)
2. **A person sculpts her in Blender** from the sheets. This is the most certain route to "good-looking"; it is not a script.
3. **Image-to-3D** (`IMAGE_TO_3D.md`, a sub-agent's research): the local multi-view models are excluded for the EU (Hunyuan3D:
   "DOES NOT APPLY IN THE EUROPEAN UNION") or gated behind non-commercial pieces. The hosted ones (Meshy €19 a month, Tencent's HY 3D
   Global about $0.50 a job) have upload-privacy terms you would have to accept. Every one gives a dense mesh needing retopology and a
   rig. The report recommends it only as a reference volume.
4. **Keep iterating this field** (more rounds). Possible, but the guide's history and these three rounds say it converges slowly.

Separately, the sheets disagree on her head size: the body sheet makes her **6.85 heads** tall, the old game (and the guide, from the
model sheet) **8**. The new model follows the body sheet as asked; the port is 8. One of them should be chosen.

## What was made (all by script, repeatable)

| file | what |
|---|---|
| `tools/silhouette.py` | the sheets' silhouettes (the rim and the dark body, the ground's dark removed) -> `measure/*_mask.png` |
| `tools/build_body.py` | the rows measured off the body sheet -> one signed-distance field -> marching cubes -> `model/vee_a0_raw.ply`, `model/vee_a0_joints.json`, `model/vee_a0_rows.json` |
| `tools/blender_a0.py` | Blender 5.1, `-- build`: voxel remesh (3.5 mm quads), smoothing, the skeleton, automatic weights -> `model/vee_a0.blend`, `model/vee_a0.glb`; `-- render`, `-- port`, `-- pose`: clay renders on the sheets' own pixel grids |
| `tools/compare.py` | the checks below |
| **`check_body.jpg`** | per view (front, side, back): the sheet, the clay, and the clay's outline in red over the sheet, with no fitting (1 px = 1.89 mm) |
| **`check_head.jpg`** | the face sheet's front and profile the same way; its 3/4 beside a 40° clay view |
| **`vee_sheet_port_new.jpg`** | the three in a row: the sheet, the port from the old game (proof A1), the new model; same views, same scale |
| `ratios.md` | the ratios measured the same way on all three front silhouettes |
| `pose_test.jpg` | the skeleton posed: spine bent and turned, neck and head turned, an arm raised with the wrist bent and a fist, a knee lifted |
| `IMAGE_TO_3D.md` | the research (sub-agent; read and summarised above) |

**The model:** 187k vertices, one closed surface. **The skeleton:** 53 bones:
- pelvis, three spine bones, two neck bones, head
- clavicles, upper arms, forearms, hands (the wrist)
- three bones in each finger and the thumb
- thighs, shins, feet, toes

Automatic (bone-heat) weights left no vertex unweighted. The pose test shows the spine, wrist, fingers and knee bend. The thigh's
positive turn swings the leg backwards, so the bone axes need checking before animating.

### Where each number came from (the guide: "say which one a number came from")

- **The body sheet's front view:** every width (trunk, legs, arms, hands), the crotch, armpit, wrist and fingertip rows, and the arm's
  angle (26.7° from vertical).
- **The body sheet's side view:** the trunk's and legs' front and back reach.
- **Read by eye at full size:** crown y 124 and chin y 260 (the horns hide the crown), and the soles at y 1055.
- **Height:** 1.755 m crown to sole, the old game's, so she fits it (the sheet has no metres).
- **The head:** the approved `HEAD_SHEET.vee` sections, which the approved rounds read off the face sheet by hand, and its bridge and
  eye-recess swells, scaled to the body sheet's head. **I did not re-measure the head.** My automatic masks of the face sheet failed:
  the horns merge into the crown, and the profile mask breaks below the nose. A rough reading suggests the sheet's head is deeper front
  to back (about 0.86 of its height) than the table (0.76); the profile overlay in `check_head.jpg` shows it.
- **Assumed, because the sheets don't show them:**
  - the arms' depth (round, the forearm a little flat) and their fore-aft place
  - the palm's width (0.072 m) and its thickness
  - the fingers' relative lengths and curl
  - the bust's and glutes' spacing and size (chosen to fit the side profile's bumps)
  - the trapezius and deltoid volumes
- **Not used for measuring:** the detail sheets (`*_head_and_upper_body_detail.webp`, `*_lower_body_detail.webp`). I looked at them
  for the forms only.

Files used: `Counterstance/dev/refs/bodies/2026-10-18_user_vee_body_front-side-back.jpg`,
`Counterstance/dev/refs/heads/2026-10-18_user_vee_face_sheet.jpg`, `Counterstance/js/dress.js` (`HEAD_SHEET.vee`),
`proofs/a1-move/vee/vee.glb` (the port).

### The ratios (front views; fractions of crown-to-sole height)

See `ratios.md`. In short: shoulders +0.016, waist +0.001, hips +0.013, crotch -0.032, fingertips -0.009 against the sheet. The crotch
figure is the last round's softer leg join filling the top of the gap between the legs; the round before measured -0.010. The port
differs much more: 8.0 heads, shoulders +0.038, hips -0.021, crotch +0.031. Its arms hang at a different angle, so its fingertip
figure isn't comparable.

### The sheet's own disagreements

- **The back view** is drawn narrower than the front, which is why the back overlap is only 0.76. The guide says the front wins.
- **Head size:** 6.85 heads on this sheet, 8 on the model sheet.
- **The neck ribbon:** the brief asks for "a thin ribbon at the neck", but the user removed Vee's scarf on 2026-10-29 ("ditch Vee's
  scarf not a fan", quoted in `dress.js`). Not made either way, since clothes wait.

## Not checked

The head at 0.7 m with eyes and hair (no eyes or hair were made), the twelve-angle head orbit, the game's dark look, deformation in
real fight poses, and the glb in anything but Blender.
