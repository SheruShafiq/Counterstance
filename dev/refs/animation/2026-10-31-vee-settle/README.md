# Vee pose redesign — 2026-10-31 to 2026-11-01 (FB-1189, CS-207/238)

Asked: “awesome work now work on improving Vee's animations”; “redo all her poses make her movement look cool and fun”. The user approved the refined models and explicitly authorized a broader pose redesign. This supersedes the previous restriction to the restored sprint.

Built: one movement family, relaxed asymmetric idle, low speed poses, staggered jump legs and open balancing hand, diagonal slide/dive/landing, wall run/grapple/climb shapes, lighter idle gestures, and 13 core combat clips with clear loads and follow-throughs. A stop plants the arriving feet, then steps into the stance. No change to controls, cadence, speeds, hit windows, damage or cancel timing. The hand visibility uses the existing replicated pose/state on the partner too.

Start with `vee_poses_final_drawn_ground.png`, `vee_poses_final_drawn_air_slide.png`, `vee_poses_final_drawn_charge.png` and the sheathed equivalents. These are actual input-driven frames in neutral clay from side/front/back. `vee_combat_after_<clip>.png` is a frozen authored-pose lab (load/contact/follow), not ordinary-play evidence; the corresponding `pose_<clip>.png` is the complete key sequence in x-ray. `vee_poses_final_fight.png` and `vee_poses_look_fight.png` are real attacks and parries with a live ronin's AI/guard on (player invulnerability keeps the camera run going). `vee_poses_look_*` has the real materials and play camera, captured after the clay review; a few sandbox signs obscure the front view, so judge those frames beside their clay equivalents.

Stop measurements: `before.json` vs `stops_final.json`, eight phases across both grips. Worst one-frame low-speed movement of a foot near the floor fell from **15.97 cm to 2.98 cm**. This includes the landing/step transition; the separate regression check measures only the actual supporting foot: **490 samples, 19 settling steps, 0.00 cm maximum slip**, with run/jump/attack/parry interruptions. `vee_settle_vee_before.png` and `_final.png` show the before/after. `after.json` and `_after.png` are the earlier iteration, retained for provenance; `poses_round1/2` likewise precede the final run and dive refinements.

Checks: targeted motion, arm constraints, parry kinds, the ground string (9 hits including 4 flurry), partner hand visibility and stop cancels passed. `targeted2.log` preserves the initially failing jump cancellation; it was fixed by excluding held jump from settling, and `settle-check.log` is the passing regression. The neck/elbow gate (`gate.json`, `vee_gate_*`) passes run/sprint/rush in both grips. `hq_close_vee_animation.png` is the required 0.7 m close-up. Clip lint reports 223 poses/clips, no IK clamps or angle wraps, and the three pre-existing no-contact entries (finDraw, whiff, starSwing). All 17 attack readouts are clean; the separately read vAirKnife retains its existing cone/recovery plane warning **exactly unchanged** (`air_knife_craft.json`). vAirSplit and vAirSend have no failed craft checks. The intentional pose golden records 13 moved clips.

Clyde control: `fingerprint_before.json` is the pre-pass baseline; 12/14 Clyde sequences match the end-to-end final run. The two starts follow different Vee history, so a stricter extraction control runs the original `mvIdle` body with the final Vee poses (`clyde-original-idle.js`, executable with run.mjs) beside `fingerprint_after.json`. **All 14 Clyde sequences match**, gameplay and all full-precision joint/pose hashes (`clyde_control.json`). The extracted foot placement calculation was also compared as source after whitespace and method-receiver normalization and is identical.

Traversal: `traversal_wall.json` reached a real Long Streets wall run; its three screenshots include the Pod Row and yard jumps. The old bridge script missed its target (`traversal_grapple.json`, retained as a failed coverage attempt); do not treat it as a grapple pass. The replacement `vee-traversal-poses.js` uses real input on the Long Streets and Playground climbing wall, asserts the states occurred and captures them in clay (`traversal_grapple_final.json`, `vee_traversal_final.png`, `vee_climb_final.png`). The initial replacement climb attempt held jump while grounded and charged without leaving; the final script taps to leave the ground, then holds at the wall. `vm_redesign_ladder*` reviews lean, hair, stretch and dance.

Reproduce:

```sh
node dev/tools/run.mjs dev/scenarios/vee-pose-pass.js --arg name=final
node dev/tools/run.mjs dev/scenarios/vee-pose-pass.js --arg name=look --arg look=1
node dev/tools/run.mjs dev/scenarios/vee-settle.js --arg name=final
node dev/tools/run.mjs dev/scenarios/vee-combat-poses.js --arg name=after
node dev/tools/run.mjs dev/scenarios/vee-traversal-poses.js --arg name=final
node dev/tools/run.mjs dev/scenarios/vee-gate.js
node dev/tools/run.mjs dev/scenarios/hq-close.js --arg hero=vee --arg dist=0.7 --arg name=animation
node dev/check.mjs --only 'moves,veeArms,veeParryKinds,vee string hits,Vee rush hand: local and partner,Vee settling feet and cancels'
```

Not checked: human feel/taste, human co-op play, physical phones (desktop-only scope), every special Counter/finisher or story pose. Those special clips were not individually redesigned in this pass. No model mesh was changed; dress.js only selects the existing open hand during gestures. Full landing validation is recorded in the commit report.
