# Bodies measured from the sheets — 2026-10-25/26

Try → Both heroes → Bodies from the sheets: Approved (A) / The sheets (B), localhost.

The source model’s front controls width; its profile controls front/back reach. `measurements.json` records source pixels, axes, segment lengths, and where a contour is inferred behind an arm. `grid_*.jpg` preserves the readings’ source. Joint lengths are normalized independently, not taken from inconsistent generated proportions. Squareness comes from the detail panels. The approved head, neck seat, reduced hips and toe-less feet remain anchors; no horns. Clyde’s approved F hair is the fitted version from 97b18bdb, included in every sheet.

One continuous envelope: monotone `headSection` through the torso and each limb; a superellipse with its own power per row; shallow chest and sternum Gaussians in the same surface. Vee’s approved bust and reduced glute forms are retained. The existing connected skin and fitted clothing read the same functions.

Viewed first: eight-view clay `before_*.png`, then `body_clay_*_after.png` beside the user’s model and detail panels. Clyde lab1 flattened the chest too far; lab2/3 restored shallow pectoral planes while dropping the old sharp chest ledge. Final judgment: smoother chest-to-waist, tapered forearms, calves that turn into the shins, no swollen elbow bands or shoulder steps. Vee retains her approved silhouette and has cleaner arm taper. Then `model_*.png`, onion overlays (red removed, blue added), `hq_close_*_body.png` at 0.7 m and `body_play.png`.

Checks: both connected skins have only the five intended openings, no folds, no reversed or multiply shared edges. Clyde 2,631 vertices / 5,152 triangles (same count); Vee 3,081 / 6,052 (+12 vertices / +24 triangles). Minimum triangle areas 49.66 / 17.07 mm². Idle, run, sprint, rush, jump and a real ronin hit from two sides; finite skin throughout. Switching B→A restores every approved bind vertex exactly. Full safe-commit --check/build.

Not checked: physical iPhone FPS, two people on separate devices, the user’s shape verdict. No simulation or animation changes.
