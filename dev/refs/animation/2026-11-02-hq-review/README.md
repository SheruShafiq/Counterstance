# Vee: HQ's comparison and sprint restoration, 2026-11-02

User: "continue working" (FB-1203); the existing animation request is FB-1189. HQ's request is
`HQ-2026-11-02-001` in `handoff/mailbox/to-codex.md`. CS-207/238. **HQ's eye gate passed on 2026-11-02 (HQ-2026-11-02-002, committed in 3bc0e289).** HQ approved the restored skim and retained clips; the staggered air legs read as airborne where the approved straight legs read as standing. The user's feel remains TO_TEST.

## Decision

Restore the approved skim for sprint and charged rush. The redesign folds Vee farther forward and raises her feet;
from the rear play camera more of her body collapses behind her shoulders. It does not establish a clear speed advantage
over the approved version. This is a visual judgment, not a change to travel speed. The ordinary run, traversal and planted
stops retain the redesign. Sprint blends into the skim through the approved transition; no selectable alternatives remain.

Keep the redesigned impale, four air clips and hair idle for HQ's review. The impale keeps the readable thrust and its broad
stance; the air clips' staggered legs distinguish them from a standing cut. Hair fixing keeps the same arm path, raised elbows
and hands at the tie. Its stance changes are slight in the matched views. None of those clips or the hair idle changed in this pass.

## Start here

- [Charged rush, drawn: play-camera exposure](eye_hq_compare_live_drawn_rush_play.png),
  [seven actual play frames](eye_hq_compare_live_drawn_rush_play_strip.png),
  [side strobe](eye_hq_compare_live_drawn_rush_side.png).
- [Charged rush, sheathed: play-camera exposure](eye_hq_compare_live_sheathed_rush_play.png),
  [seven actual play frames](eye_hq_compare_live_sheathed_rush_play_strip.png),
  [side strobe](eye_hq_compare_live_sheathed_rush_side.png).
- [Restored drawn rush](eye_hq_compare_restored_drawn_rush_side.png),
  [restored sheathed sprint](eye_hq_compare_restored_sheathed_sprint_frames.png).
- Matched front, side and three-quarter views: [impale](hq_compare_live_vImpale.png),
  [air rise](hq_compare_live_airRise.png), [air knife](hq_compare_live_vAirKnife.png),
  [air split](hq_compare_live_vAirSplit.png), [air send](hq_compare_live_vAirSend.png),
  [hair idle](hq_compare_live_hair.png).
- [Ordinary play after restoration](eye_hq_restored_ordinary_play.png).

`compare_live` is the approved motion beside the pose redesign as it was live before this review.
`compare_restored` is the approved motion beside this pass. The single-source pictures and frame data are retained too.

## Capture and limits

One Chromium instance on the RTX 4090, reloaded between sources. Only `js/veemove.js` is replaced in the browser request:
`312c4505` is the approved baseline (the restored `5f61609` skim plus later grip/neck fixes); `26d91fcb` is the live redesign.
All versions use the current models, dress, scene, rendering and other game code. Capture HEAD was `e59f8eea`; other lanes'
local scene edits were present equally in all variants. This is an animation comparison, not a complete historical build comparison.

`dev/tools/vee-hq-review.mjs --tag restored --include-live` repeats the comparison. `measurements-restored.json` records the
sampled positions, visible poses and joints. Input-driven sprint is 10.5 m/s; sampled charged rush is 18.675 to 18.075 m/s.
The root positions match exactly across all three versions. Steady sprint frames 133–157 match the approved pose to floating-point
precision; the rush retains small transitional arm differences from the preserved redesign (up to 10.1 degrees in the sampled window).

The play strips/exposures use the actual following camera and identical 520-pixel crops. Exposures combine seven frames over
0.4 seconds; the strips preserve their order. Side strobes trace every 1/60 second, drawing a silhouette every fourth frame.
Eye's side detail views fit the pose, so judge distances from the recorded joints, not their auto-cropped picture size.
Clay uses fixed framing on the current dressed figure; these are body-pose close views and some raised blade tips extend beyond them.
Combat sheets freeze the authored load/contact/follow poses; they are not evidence of a full fight's timing. Hair is a live idle act
sampled at 0.30, 0.90, 1.60 and 2.90 seconds. No subjective feel or HQ approval is claimed.

## Checks

- Targeted check: **24 passes, 2 known warnings, 0 failures**. Sprint skim, planted stops/cancels, local/partner hand mesh,
  arm anatomy, attack reach, nine-hit ground string and shared movement all pass. 528 planted-foot samples, 15 steps, zero measured slip.
- The ordinary play capture uses real input and an active ronin, with invulnerability off: idle, run, sprint, rush, jump, attack and hurt.
- Sprint/rush neck and elbow gate passes in both grips. The free drawn hand moves 8 cm over the sampled stride. The gate now applies
  its movement minimum to the **free drawn hand**; the sheathed hand is meant to hold the scabbard. The old approved version was just
  above that 2 cm cutoff while the restored one was just below it; all neck/elbow limits are unchanged. Both results are retained.
- Full suite on the `safe-commit --check` landing **3e92e612**: **210 passes, 3 existing warnings, 0 failures**.
  No full suite was run separately. The third warning is drift against the older measurement baseline.
- The existing PC pose warning (105 of 265 hashes) and AGENTS size warning remain. No golden file is rewritten; no authored clip changed.
- Not checked: user feel, a new phone pass, or a manual two-player session. HQ supplied its visual verdict in HQ-2026-11-02-002: passed.

Try Vee in the Playground: run, tap Shift to sprint, hold Shift while sprinting and release for the rush; repeat sheathed and drawn.
