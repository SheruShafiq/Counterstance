# Style frames: lighting the black figures on a dark night (2026-11-04)

The user, after playing the story (FB-1215): "one of the biggest standout things is confliction between our black characters and even
darker envoirnment... and next to no lighting... it doesnt work. Our art direction is a mess."

One fight on the Long Streets (by the amber lamp at z 49): Vee, Clyde and three of the taken (cast townsfolk, blue eyes), lit six ways,
from the play camera, a 3/4 fight view and a wide shot, plus one parry's blackout in each (rule 3). **Nothing here is in the game:** the
rig is `dev/lookrig.js`, loaded only by `dev/scenarios/style-frames.js`; the live look is unchanged until the user picks.

- `sheet.png` (full size) and `sheet_small.jpg`: rows play, 3/4 fight, wide, parry; columns **now | A | B | C | D | D+B**; each cell has its numbers.
- `frames/`: every frame at 1280x720, and the figure masks the numbers came from (`mask_<view>.png`).
- `measurements.json`: every number below, per frame.

## The six

- **Now:** the game as it ships. The figures are black bodies read only by their thin white contour; the street round them is as dark.
- **A, lit dark:** the current mood with a value structure. The street's surfaces lifted to readable mid-darks (the room's trace from
  0.16 to 0.6), the practicals' pools wider and brighter (radius x1.8, light x1.6), the light-in-air haze doubled; every figure takes
  a key from the practicals near it (the same sources the floor takes, with a hard terminator so the shadow side stays black) and a rim
  where a source sits behind it.
- **B, backlit:** Blade Runner 2049's Las Vegas: the street's depth in warm, lit haze (fog #9a5c30, background #c07a44), the figures
  black silhouettes in front of it (no key, no fog on them) with a strong rim from behind.
- **C, neon colour:** the practicals recoloured teal, magenta and amber and pushed (radius x1.9, light x1.9), coloured key and rim on
  the figures, a violet-black fog. Still night.
- **D, the lifted floor** (added after the user saw A to C: "Why's the floor black to begin with???"; the reference: Hornet in 3D,
  RESEARCH.md, a pale ground under a dark-and-accent figure): walls, fronts and sky exactly as now; every upward face (streets, plazas,
  roofs, floors) a cool slate wet street, about 28% value on screen (#46546a added to the town's own light, its puddles 30% darker, the
  practicals' pools and mirrors on top), and a soft contact shadow under each figure. The figures as they ship: black body, white
  contour, no key.
- **D+B:** D's floor under B's lit haze and rim, for depth.

## The numbers (1280x720; figures from a mask pass)

| | play: step / readable / body:ground | 3/4 fight | wide | parry (frame luminance) |
|---|---|---|---|---|
| **now** | 21.7 / 22% / 1.14 | 19.9 / 30% / 1.34 | 22.1 / 21% / 1.01 | 0.0032 |
| **A** | 46.2 / 66% / 1.30 | 40.9 / 68% / 2.28 | 57.0 / 69% / 1.02 | 0.0035 |
| **B** | 41.0 / 73% / 2.08 | 41.3 / 70% / 2.14 | 43.4 / 68% / 1.58 | 0.0056 |
| **C** | 56.0 / 76% / 1.24 | 43.2 / 69% / 2.40 | 75.6 / 74% / 1.08 | 0.0043 |
| **D** | 61.1 / 83% / 2.46 | 53.1 / 75% / 2.63 | 58.2 / 78% / 2.38 | 0.0046 |
| **D+B** | 66.7 / 83% / 3.22 | 60.3 / 78% / 3.39 | 64.3 / 75% / 3.03 | 0.0047 |

The floor band (the frame's lower quarter, figures left out, as display value): today 0.7 to 2.2%, A 3 to 11%, B 3 to 7%, C 3 to 14%,
**D 27 to 28%, D+B 29%**.

- **step:** the mean display-luma step (of 255) across the figures' silhouettes, 2 px inside to 3 px outside. **readable:** the share of
  the silhouette whose step is 12 or more. These are the separation the eye uses; A beats today's by 2 to 2.6 times on every view.
- **body:ground:** the figures' bodies (their lit pixels left out) against a 24 px ring of background round them, as
  (brighter + 0.05) / (darker + 0.05) in linear light. Today it is 1.0 to 1.3: black on black. B's is the clearest figure-ground (dark
  bodies on a lit street, 1.6 to 2.1); in A and C the bodies are lit, so the step carries more than the ratio.
- figure:ground with the rims included (`ratio` in the JSON) is misleading here: the white contour lines lift the figures' mean while
  their bodies are black, so B scores ~1.04 though it separates best by eye.
- **Rule 3:** a heavy parry's blackout takes every frame to the same black (0.003 to 0.006 frame luminance, Lit.k 0.035): everything
  the rig adds is cut with the world's light.

## What I'd pick, and why

**D, with B's haze (D+B) for set pieces.** The user's question is the right one: the play camera looks mostly at the ground, so the
ground is what a figure is read against, and A, B and C all leave it black outside the pools. D keeps the night (the walls, fronts and
sky as dark as now), keeps the figures exactly as approved (black body, white contour), and gives the best separation on the sheet:
the silhouette's step 53 to 61 against today's 20 to 22, 75 to 83% of the outline readable, the bodies 2.4 to 2.6 times darker than
the ground round them. It is Hornet's principle at night: the world steps back to one calm value, the character owns the contrast.
D+B is stronger still (3.0 to 3.4) but warms and brightens the whole frame; a mood for a burning street or the club's smoke.
Before D, my pick was A: it lights the figures (a key and rim from the practicals) but turns the black bodies brown at the play camera's
distance. B is the strongest figure-ground of the first three but
makes the whole frame warm and bright (frame luminance 0.07 to 0.10 against today's 0.02): a mood for set pieces (a burning street,
the club's smoke), not every street. C is the most striking still but turns every figure a colour, which fights the black bodies'
identity and the heroes' signature colours (Vee's crimson scarf).

## Not checked

- Only one place (the Long Streets) and one camera height; the club, the home, the roofs untested.
- The figures are held still in their idle stances; no motion, no live parry (the parry frame is the preview's heavy-parry light, the
  places-look recipe: FX.blackout, shafts, key light), no co-op.
- Cost: the figure key loops the town's 32 sources per figure pixel; not measured. Bloom on (the default), the user's Town visibility 1.2.
- The two bright white boxes near the gunner in the parry frames (A to D+B): not traced.
- D's floor shows soft banding round the lamps (the post's dark-end quantising, or 8-bit precision): not traced.
- D lifts every upward face: a bench top or a roof seen from a roof lifts too; walkable tops only would need TownStructure's own flag.

## Re-run

`node dev/tools/run.mjs dev/scenarios/style-frames.js --size 1280x720` → `dev/shots/style_<mode>_<view>.png`, the numbers in the output.
In a dev console on localhost: `await import('/dev/lookrig.js'); LookRig.set('A')` ('now', 'A', 'B', 'C', 'D', 'DB').
