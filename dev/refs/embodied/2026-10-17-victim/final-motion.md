# Motion evidence

Source: dev/scenarios/embodied-victim.js · revision: dff727eaff140aac2ac4b0aecfa532c914996e06 (working tree modified)

595 drawn frames; 481 with changed pose channels; 24 during a hold; maximum right-wrist displacement 78.436 cm.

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
| 586 |  | 78.436 | 8.762 | 8.762 | 0.083 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, fRx, fRz, fLx, fLz, sq, kR, kL, pR, fRa, fLa |
| 587 |  | 76.110 | 4.295 | 4.295 | 0.092 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, fRx, fRz, fLx, fLz, sq, kR, kL, pR, fRa, fLa |
| 588 |  | 73.509 | 4.249 | 4.249 | 0.100 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, fRx, fRz, fLx, fLz, sq, kR, kL, pR, fRa, fLa |
| 589 |  | 67.990 | 8.398 | 8.398 | 0.117 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, fRx, fRz, fLx, fLz, sq, kR, kL, pR, fRa, fLa |
| 590 |  | 62.829 | 8.336 | 8.336 | 0.133 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, fRx, fRz, fLx, fLz, sq, kR, kL, pR, fRa, fLa |
| 591 |  | 58.832 | 8.362 | 8.362 | 0.150 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, fRx, fRz, fLx, fLz, kR, kL, pR, fRa, fLa |
| 585 |  | 57.914 | 4.488 | 4.488 | 0.067 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, fRx, fRz, fLx, fLz, sq, kR, kL, pR, fRa, fLa |
| 592 |  | 57.228 | 4.234 | 4.234 | 0.158 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, grip, fRx, fRz, fLx, fLz, kR, kL, pR, fRa, fLa |
| 593 |  | 53.844 | 8.648 | 8.648 | 0.175 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, grip, fRx, fRz, fLx, fLz, kR, kL, pR, fRa, fLa |
| 584 |  | 51.981 | 4.569 | 4.569 | 0.058 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, fRx, fRz, fLx, fLz, sq, kR, kL, pR, fRa, fLa |
| 594 |  | 50.282 | 8.999 | 8.999 | 0.192 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, grip, fRx, fRz, fLx, fLz, kR, kL, pR, fRa, fLa |
| 152 |  | 48.066 | 4.369 | 0.000 | — | — | hx, hy, fLx, fLz |

## Contact partners

Both finite blade segments measured in world space. An attack may be aimed at the torso: blade separation alone is not a missed-hit verdict. Missing partners are unknown, never a zero gap.

| Frame | Kind | Partner | Gameplay gap cm | Visual gap cm | Partner wrist shift cm |
|---|---|---|---|---|---|

0 contact observations in JSON; table shows the first 20 parry observations.

The JSON retains every captured channel and joint without decimal rounding, source keys for observed clips, attack windows, contact target IDs, clocks, camera and figure transforms. Compare the normal-play sheets before judging a correction. Small numbers do not establish good animation.
