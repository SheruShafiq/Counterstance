# Motion evidence

Source: dev/scenarios/motion-review.js · revision: fd81efbf5eb710e5d1be5f9fe0a957ca047321e0 (working tree modified)

713 drawn frames; 487 with changed pose channels; 27 during a hold; maximum right-wrist displacement 27.367 cm.

Capture limits: 0 later frames dropped; 0 enemy observations omitted. 6 reset/teleport boundaries excluded from spacing. Errors: 0.

- Full-precision JS numbers; authoredPose is the live evaluated pose, not the source key.
- visualJoints are inputs to the figure, not the deformed mesh. Figure transforms are separate.
- Sampled after Game.draw; fixed harness time is not a performance/stutter measurement.
- Local player and nearest enemies only; partner puppet, cloth vertices, audio waveforms and GPU output are not captured.

## Transitions

| Frame | Segment | Hero | State | Clip | Overlay |
|---|---|---|---|---|---|
| 0 |  | vee | free | procedural | — |
| 18 | vee setup | vee | free | procedural | — |
| 42 | Vee: run into grounded cuts | vee | free | procedural | — |
| 51 | Vee: run into grounded cuts | vee | attack | slash1 | — |
| 72 | Vee: run into grounded cuts | vee | attack | slash2 | — |
| 93 | Vee: run into grounded cuts | vee | attack | thrust | — |
| 99 | Vee: run into grounded cuts | vee | deflected | hurt | — |
| 114 | Vee: ordinary parry exchange | vee | deflected | hurt | — |
| 122 | Vee: ordinary parry exchange | vee | deflected | procedural | — |
| 127 | Vee: ordinary parry exchange | vee | deflected | procedural | (unnamed 111) |
| 136 | Vee: ordinary parry exchange | vee | free | procedural | (unnamed 111) |
| 165 | Vee: ordinary parry exchange | vee | free | procedural | — |
| 279 | Vee: ordinary parry exchange | vee | free | (unnamed 113) | — |
| 307 | Vee: ordinary parry exchange | vee | free | procedural | — |
| 435 | Vee: ordinary parry exchange | vee | free | parryRise | — |
| 461 | Vee: ordinary parry exchange | vee | free | procedural | — |
| 482 | Vee: ordinary parry exchange | vee | free | procedural | — |
| 500 | Clyde: idle to run to jump | clyde | free | procedural | — |
| 580 | Clyde: idle to run to jump | clyde | free | land | — |
| 597 | Clyde: idle to run to jump | clyde | free | procedural | — |
| 626 | Clyde: fire and recover | clyde | free | procedural | — |

## Largest body corrections

Frame numbers index capture.frames in the JSON. Spacing is world-space travel between drawn frames, not a foot-slip verdict; root motion and airborne motion count too. Contact time is the clip’s authored strike marker, not proof that a hit occurred.

| Frame | Segment | Wrist shift cm | Tip travel cm | Foot travel cm | Clip time s | Contact marker s | Changed channels |
|---|---|---|---|---|---|---|---|
| 279 | Vee: ordinary parry exchange | 27.367 | 53.824 | 7.215 | 0.000 | 0.035 | hx, roll, cLean, rR, aR, yR |
| 280 | Vee: ordinary parry exchange | 27.367 | 0.000 | 0.000 | 0.000 | 0.035 | hx, roll, cLean, rR, aR, yR |
| 281 | Vee: ordinary parry exchange | 27.367 | 0.000 | 0.000 | 0.000 | 0.035 | hx, roll, cLean, rR, aR, yR |
| 282 | Vee: ordinary parry exchange | 14.300 | 58.529 | 2.784 | 0.017 | 0.035 | hx, hy, lean, roll, cLean, hdP, rR, aR, yR, fLx, fLz |
| 283 | Vee: ordinary parry exchange | 10.044 | 110.700 | 1.627 | 0.033 | 0.035 | hx, hy, lean, roll, cLean, hdP, rR, aR, yR, fLx, fLz |
| 284 | Vee: ordinary parry exchange | 8.313 | 23.677 | 0.098 | 0.050 | 0.035 | hx, hy, roll, cLean, hdP, rR, aR, yR, fLx, fLz |
| 76 | Vee: run into grounded cuts | 6.094 | 41.685 | 23.823 | 0.083 | 0.130 | hx, hy, lean, roll, cLean, rR, aR, yR, fLx, fLz |
| 285 | Vee: ordinary parry exchange | 6.093 | 14.334 | 0.000 | 0.067 | 0.035 | hx, hy, roll, cLean, hdP, rR, aR, yR, fLx, fLz |
| 75 | Vee: run into grounded cuts | 5.841 | 27.399 | 23.396 | 0.067 | 0.130 | hx, hy, lean, cLean, fLx, fLz |
| 99 | Vee: run into grounded cuts | 5.152 | 109.470 | 23.433 | 0.027 | 0.050 | hx, hy, lean, roll, cLean |
| 100 | Vee: run into grounded cuts | 5.152 | 0.000 | 0.000 | 0.027 | 0.050 | hx, hy, lean, roll, cLean |
| 101 | Vee: run into grounded cuts | 5.152 | 0.000 | 0.000 | 0.027 | 0.050 | hx, hy, lean, roll, cLean |

## Contact partners

Both finite blade segments measured in world space. An attack may be aimed at the torso: blade separation alone is not a missed-hit verdict. Missing partners are unknown, never a zero gap.

| Frame | Kind | Partner | Gameplay gap cm | Visual gap cm | Partner wrist shift cm |
|---|---|---|---|---|---|
| 279 | parry | 2 | 39.394 | 4.103 | 14.362 |
| 280 | parry | 2 | 39.394 | 4.103 | 14.362 |
| 281 | parry | 2 | 39.394 | 4.103 | 14.362 |
| 282 | parry | 2 | 24.598 | 0.227 | 11.940 |
| 283 | parry | 2 | 101.021 | 99.585 | 8.174 |
| 284 | parry | 2 | 169.243 | 169.243 | 5.095 |
| 285 | parry | 2 | 186.613 | 186.822 | 2.699 |
| 286 | parry | 2 | 199.302 | 199.740 | 1.002 |
| 287 | parry | 2 | 208.675 | 209.327 | 0.269 |
| 288 | parry | 2 | 215.692 | 216.388 | 0.472 |

10 contact observations in JSON; table shows the first 20 parry observations.

The JSON retains every captured channel and joint without decimal rounding, source keys for observed clips, attack windows, contact target IDs, clocks, camera and figure transforms. Compare the normal-play sheets before judging a correction. Small numbers do not establish good animation.
