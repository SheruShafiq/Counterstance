# Motion evidence

Source: dev/scenarios/embodied-victim.js · revision: dff727eaff140aac2ac4b0aecfa532c914996e06 (working tree modified)

595 drawn frames; 481 with changed pose channels; 24 during a hold; maximum right-wrist displacement 21.166 cm.

Capture limits: 0 later frames dropped; 0 enemy observations omitted. 2 reset/teleport boundaries excluded from spacing. Errors: 0.

- Full-precision JS numbers; authoredPose is the live evaluated pose, not the source key.
- visualJoints are inputs to the figure, not the deformed mesh. Figure transforms are separate.
- Sampled after Game.draw; fixed harness time is not a performance/stutter measurement.
- Local player and nearest enemies only; partner puppet, cloth vertices, audio waveforms and GPU output are not captured.

## Transitions

| Frame | Segment | Hero | State | Clip | Overlay |
|---|---|---|---|---|---|
| 0 |  | vee | free | procedural | — |
| 201 |  | vee | attack | slash1 | — |
| 226 |  | vee | attack | slash2 | — |
| 251 |  | vee | attack | vKnife | — |
| 297 |  | vee | attack | vThrustLong | — |
| 318 |  | vee | attack | vWheelLong | — |
| 344 |  | vee | attack | fallCut | — |
| 389 |  | vee | free | procedural | — |
| 407 |  | clyde | free | procedural | — |
| 571 |  | clyde | hurt | hurt | — |

## Largest body corrections

Frame numbers index capture.frames in the JSON. Spacing is world-space travel between drawn frames, not a foot-slip verdict; root motion and airborne motion count too. Contact time is the clip’s authored strike marker, not proof that a hit occurred.

| Frame | Segment | Wrist shift cm | Tip travel cm | Foot travel cm | Clip time s | Contact marker s | Changed channels |
|---|---|---|---|---|---|---|---|
| 312 |  | 21.166 | 13.049 | 21.204 | 0.181 | 0.130 | hy, hz, lean, roll, cLean, rR, aR, yR |
| 313 |  | 19.925 | 5.968 | 5.627 | 0.198 | 0.130 | hy, hz, lean, roll, cLean |
| 314 |  | 17.564 | 4.246 | 4.096 | 0.214 | 0.130 | hy, hz, lean, roll, cLean |
| 265 |  | 17.311 | 5.326 | 1.285 | 0.177 | 0.120 | hx, hy, hz, lean, cLean, fLx, fLz |
| 216 |  | 16.927 | 26.472 | 0.000 | 0.203 | 0.140 | hy, hz, lean, cLean |
| 266 |  | 16.443 | 3.187 | 3.156 | 0.193 | 0.120 | hx, hy, hz, lean, cLean, fRy, fLx, fLz |
| 267 |  | 16.423 | 40.937 | 4.069 | 0.210 | 0.120 | hx, hy, hz, lean, cLean, fRy, fLx, fLz |
| 241 |  | 16.144 | 12.900 | 0.966 | 0.193 | 0.130 | hx, hy, hz, lean, cLean, fLx, fLz |
| 311 |  | 16.055 | 16.215 | 12.573 | 0.164 | 0.130 | hx, hy, hz, lean, roll, cLean, rR, aR, yR, fLx, fLz |
| 215 |  | 15.653 | 26.867 | 0.000 | 0.187 | 0.140 | hy, hz, lean, cLean, rR, aR, yR |
| 217 |  | 15.401 | 22.769 | 0.000 | 0.220 | 0.140 | hy, hz, lean, cLean |
| 315 |  | 15.152 | 3.569 | 2.557 | 0.231 | 0.130 | hy, hz, lean, roll, cLean |

## Contact partners

Both finite blade segments measured in world space. An attack may be aimed at the torso: blade separation alone is not a missed-hit verdict. Missing partners are unknown, never a zero gap.

| Frame | Kind | Partner | Gameplay gap cm | Visual gap cm | Partner wrist shift cm |
|---|---|---|---|---|---|

0 contact observations in JSON; table shows the first 20 parry observations.

The JSON retains every captured channel and joint without decimal rounding, source keys for observed clips, attack windows, contact target IDs, clocks, camera and figure transforms. Compare the normal-play sheets before judging a correction. Small numbers do not establish good animation.
