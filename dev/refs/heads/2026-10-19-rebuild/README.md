# Complete heads — 2026-10-19 (CS-208)

The user: “before coming back to me, take a good look and honestly decide is this a character good looking enough for us to ship ... if the answer is no continue iterating.”

My first pass (bdffce4) left visible flaws and reported them as caveats. That was the wrong stopping point. This pass rebuilt and reviewed the face, hair and eyes together. My judgment after the iterations: I would ship these heads. They remain in the existing localhost **The sheet** option pending the user's art choice.

## What changed

- A continuous, smoothly interpolated envelope replaces the joined face/chin/brow masses. Vee has a rounded chin and fuller lower cheek; Clyde a broad chin and continuous jaw. A shallow bridge and eye recesses give the mask form without an isolated brow shelf. Vee keeps the eight-head body proportion.
- The almond rotates as a whole rather than bending its upper and lower lids into a hooked shape. Placement and opening are tuned for each head; the existing surface-conforming eyes, gaze, blink, expressions and distance readability are retained.
- Clyde's crown sits lower, the roots begin inside the scalp and feather outward, and finer longitudinal sampling removes the close-up steps. His approved swept-back volume and trailing points remain. Vee keeps the approved Fuller v2 tail and thin side locks; their roots now fit the temple behind the outer eyes.
- The hair cap's edge blends into the scalp. Original/Today's and HQ's independent Rebuilt geometry are unchanged, including hair and eyes. This is a revision of **S**, not a new option. Runtime edits are confined to `js/dress.js`.

The sources were viewed directly: the supplied [Vee](../2026-10-18_user_vee_face_sheet.jpg) and [Clyde](../2026-10-18_user_clyde_face_sheet.jpg) face sheets and the head/upper-body detail sheets under `dev/refs/bodies/`. Their continuous surfaces, rounded chin ends and upward outer eye corners guided the work. The rejected horns are excluded. The sheets vary between views, so this is not a claim of exact reconstruction.

## Visual review

| Evidence | What was inspected |
|---|---|
| [Vee orbit](vee-orbit.png), [Clyde orbit](clyde-orbit.png) | Twelve complete-head views each at 0.7 m: front, both profiles, front/back three-quarter, rear, above and below. Hair and eyes on. |
| [Vee before](vee-before.png), [Clyde before](clyde-before.png) | Same scenario with e857ac9's dress.js (S is the preceding Codex bdffce4 result). |
| [Vee clay](vee-clay.png), [Clyde clay](clyde-clay.png) | Eight bare-head views each in clay and silhouette; no effects concealing the form. |
| [Expressions and hits](expressions.png) | Calm, focus, rage, shock, 2 m distance, then actual ronin hits with AI and damage rules on: 12 hp each. |
| `vee-{idle,run,jump}.png`, `clyde-{idle,run,jump}.png` | Ordinary movement from side/front/back and the play camera. |

Reproduce the main review with `node dev/tools/run.mjs dev/scenarios/head-orbit.js --arg hero=vee` (or `clyde`). Use `head8.js`, `head-expressions.js`, and `moves.js` for the other sheets. The orbit fixes the gaze/expression so camera angle is the variable; movement and actual-hit captures use the ordinary systems.

## Checks and limits

The existing `sheet eye surface (CS-208)` regression and eye-system regression pass: samples lie within 0.21 mm of the source skin in head-local coordinates, distance grows the light without moving its surface, expressions switch, gaze travels both ways and trails work at speed. Indexed eye triangles are 7,188 for Vee and 7,222 for Clyde (previously 8,678 and 8,737). No new draw calls; Clyde's finer hair mesh adds vertices.

`preservation.json` compares Today's and Rebuilt before/after against e857ac9: matching head/cap positions, normals and indices, clump base vertices, eye geometry, head scale and hair-strand definitions for both heroes. The full safe-commit check result is recorded in the commit message. Renders used the real Apple M4 Metal GPU with no browser/game errors.

Not checked: physical iPhone frame time or a two-human co-op visual review. Scripted co-op is included in the full repository check. The source sheets' exact shape and the user's final art approval are not claimed.

Try: localhost → pause → Try options → Vee/Clyde → Her/His head → **The sheet**; Both → Eyes → **The films'**.
