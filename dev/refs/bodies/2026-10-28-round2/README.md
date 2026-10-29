# Bodies from the sheets, second pass — 2026-10-28

Round 1 did not pass HQ (FB-1048). My first report called the visual gate passed too readily. The generated sheet was allowed to widen the approved hips/limbs, and shoulder rows were mapped into the neck; the ribbon inherited the resulting neck fit.

This pass keeps A as the approved default. B remains localhost. HQ reviewed this pass (FB-1071): waist and limbs closer; Clyde's chest and Vee's shoulders/hourglass need round 3. HQ explicitly asked to land round 2 as-is first.

- `body_clay_{clyde,vee}_round2_{A,B}.png`: eight orthographic clay views first, complete hair on, beside the source front/profile/back at the same 350 px crown-to-sole height and the detail panels. The skull's geometry bounds exclude its attached effects when sizing the camera.
- `source-readings.json`: contour readings, corrected torso landmarks, explicit fitting constraints and uncertainty. Clyde's hip-to-neck axis is 365 source pixels, Vee's 280, locating shoulders below the neck. Each arm/leg section uses its own segment's length. A source view hidden by the arm is inferred from its neighbours/detail panel, not claimed observed.
- `measurements.json`: every section's sheet, A and B2 width/depth ratios. The source is not silently called a match: preserving the approved narrow hip/limb budget uses declared factors (legs Clyde .78, Vee .77; Vee arms .88). Shallow planes and squareness are interpretations of the detail panels. Knee-to-calf and elbow-to-forearm transitions are fitted within those constraints.
- Head, rig, hips, feet and hair anchors stay fixed. The torso blends back to the complete approved surface at the hips and neck, including its interpolation. Vee's band samples the approved bind directly: its 108 sampled radii are bit-identical in A and B; the permanent check now enforces this.
- `hq_close_*_body_round2.png`: four complete head/hair/neck views at 0.7 m. Ribbon size stays as approved.
- `body_play.png`: clothed idle, run, sprint, rush, jump and an actual AI hit, both heroes, side/front quarter/play views at 2 m. AI, guards and cooldowns run normally. Clyde lost 12 HP and Vee 14 in the hit check.
- `audit.json`: Clyde 2,631 vertices / 5,152 triangles; Vee 3,037 / 5,964. Only the five intended open ends, zero folded or inverted triangles; minima 47.62 / 28.64 mm². Switching B back to A restores every bind vertex exactly.

Sources: `dev/refs/bodies/2026-10-18_user_{clyde,vee}_body_front-side-back.jpg`, each hero's `head_and_upper_body_detail.webp` and `lower_body_detail.webp`. Heads/eyes/hair use the separate approved sheets and cuts; horns/toes are excluded by the user's decisions.

Not checked: physical iPhone performance, two devices by hand, or a physical co-op session. The clay and movement sheets are review evidence, not approval to replace A.
