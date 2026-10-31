# Both heroes: whole-character refinement

2026-10-30–31, CS-208. Asked (FB-1178): “Both Clyde and Vee. They need to look cool, sleek, stylish and proportional. We are allowed to take creative liberties as long as they look good.” HQ renumbered the preceding Clyde chest/review rows to FB-1176/1177; older evidence may carry their original 1167/1168 numbers.

The earlier body round 3 and white-shading default were already included in the user's `84967716` sweep. This pass builds on those changes. It makes Refined the live default; the existing Previous comparison remains, and a saved choice stays saved.

## What changed, and why

- The chest corrections now reach ordinary play: Clyde has a continuous pec-to-neck slope, Vee has two continuous volumes without the two spurious inner ridges. Their broad/narrow silhouettes remain distinct.
- The shoulder transition uses six rings instead of four and a modestly broader smooth union (Clyde 42 mm, Vee 34 mm). This softens the cap-to-trunk connection without adding muscle pieces or changing the rig.
- The trousers are one connected surface from fitted seat into the loose legs. Previously a separate seat overlapped two tubes, creating the shorts-like cut and hard rear-quarter edge. The joined mesh shares normals, eases out through the upper thighs and relaxes the transition while maintaining clearance from the skin. Existing cloth simulation still drives the legs. This deliberately gives the fit a continuous line instead of preserving the old overlap's outline.
- Clyde's four tab mounts bind to cloth triangles and follow them; their offset is 5.32 mm during the moving check. Wrap ends and cuff edges remain intentional garment details.
- Toe and heel holes are closed on both sock-foot meshes. The original 46 × 21 position grid remains available to the cast's reduced foot builder; indexed faces weld the seam. An initial grid change broke that consumer, caught in the real enemy-hit run and corrected before landing.
- The cast's implicit body template is kept independent of the hero option. Making Refined default otherwise silently changed the townspeople's bodies and density. Existing cast checks again report 5,088–5,590 vertices for the six townsfolk seeds.

## Visual review

`clay_clyde.png` and `clay_vee.png`: eight views at the same crown-to-sole scale as the user's source, detail panels beside them, hair retained. These were inspected before beauty frames. Shoulder connections are softer; the bodies retain a clear taper and coherent chest volumes. They are stylised fits, not exact reconstructions of inconsistent generated views.

`whole_clyde.png` and `whole_vee.png`: ten dressed views in clay, then game shading. The seat-to-leg cut is gone, with room in the upper thighs and the original loose lower-leg character. Clyde's angular upper silhouette and Vee's longer flowing outline remain distinct. Small folds at the seat are fabric curvature, not open mesh boundaries. The wrist cuffs and wrap ends have a clear clothing role; they were not removed as if they were defects.

`motion_<hero>.png/json`: actual idle, run, early/late turn, rush, jump, landing, fire and AI hit, each frozen and viewed from three sides in clay. Both characters were hit by real AI, without bypassing guards or cooldowns. Skin and cloth finite; the source pose and clock unchanged between views. Nine snapshots are evidence of these cases, not an exhaustive test of every pose.

`compare_<hero>.png/json`: Previous A beside Refined B at 2 m, identical joints and clock, current white shading B. `hq_close_<hero>.png/json`: complete head and hair, front/quarter/profile/rear quarter at 0.7 m. Approved head/hair shapes retained. `feet_<hero>.png/json`: neutral close views without the viewer stand, toe/heel notches closed.

## Checks and cost

`checks.json`: the new garment/foot check, existing clothing motion, cast, both chest regressions, skin topology/restoration and white-shading checks pass. Clyde's skin is 2,743 vertices, Vee's 4,282; no folded bind triangles. The trouser meshes have exactly three boundary loops (waist, two hems), consistent winding and no extra cut edges. `foot_regression_before.json`: the prior open-foot generator fails for all four feet.

`cost_<hero>.json`: 1280 × 720 on Apple M4/ANGLE Metal, A/B/B/A, 80 samples each, full draw including GPU completion, white shading B. Median A → B: Clyde 3.390 → 3.505 ms (+0.115 ms); Vee 1.900 → 2.435 ms (+0.535 ms). This is one desktop and a close model scene, not a whole-game frame-rate guarantee. No mobile runs: the user's desktop-first instruction applies.

The named-tree full check and build are the safe-commit gate. Not checked: every combat pose and cloth self-contact, manual two-device play, the user's taste on the finished pass. No claim that topology alone establishes visual quality.
