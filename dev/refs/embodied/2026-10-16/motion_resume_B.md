# Motion evidence

Source: dev/scenarios/motion-review.js · revision: 0dfb44a92758cc127592a10c71b59c2ebfe8c5c9 (working tree modified)

714 drawn frames; 488 with changed pose channels; 27 during a hold; maximum right-wrist displacement 6.094 cm.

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
| 483 | Vee: ordinary parry exchange | vee | free | procedural | — |
| 501 | Clyde: idle to run to jump | clyde | free | procedural | — |
| 581 | Clyde: idle to run to jump | clyde | free | land | — |
| 598 | Clyde: idle to run to jump | clyde | free | procedural | — |
| 627 | Clyde: fire and recover | clyde | free | procedural | — |

## Largest body corrections

Frame numbers index capture.frames in the JSON. Spacing is world-space travel between drawn frames, not a foot-slip verdict; root motion and airborne motion count too. Contact time is the clip’s authored strike marker, not proof that a hit occurred.

| Frame | Segment | Wrist shift cm | Tip travel cm | Foot travel cm | Clip time s | Contact marker s | Changed channels |
|---|---|---|---|---|---|---|---|
| 76 | Vee: run into grounded cuts | 6.094 | 41.685 | 23.823 | 0.083 | 0.130 | hx, hy, lean, roll, cLean, rR, aR, yR, fLx, fLz |
| 75 | Vee: run into grounded cuts | 5.841 | 27.399 | 23.396 | 0.067 | 0.130 | hx, hy, lean, cLean, fLx, fLz |
| 99 | Vee: run into grounded cuts | 5.152 | 109.470 | 23.433 | 0.027 | 0.050 | hx, hy, lean, roll, cLean |
| 100 | Vee: run into grounded cuts | 5.152 | 0.000 | 0.000 | 0.027 | 0.050 | hx, hy, lean, roll, cLean |
| 101 | Vee: run into grounded cuts | 5.152 | 0.000 | 0.000 | 0.027 | 0.050 | hx, hy, lean, roll, cLean |
| 102 | Vee: run into grounded cuts | 5.152 | 0.000 | 0.000 | 0.027 | 0.050 | hx, hy, lean, roll, cLean |
| 103 | Vee: run into grounded cuts | 5.152 | 0.000 | 0.000 | 0.027 | 0.050 | hx, hy, lean, roll, cLean |
| 55 | Vee: run into grounded cuts | 4.325 | 21.135 | 25.992 | 0.083 | 0.140 | hy, lean, cLean |
| 441 | Vee: ordinary parry exchange | 3.917 | 12.766 | 0.000 | 0.067 | 0.035 | hx, hy, roll, cLean, hdP, fLx, fLz |
| 442 | Vee: ordinary parry exchange | 3.850 | 6.569 | 0.000 | 0.083 | 0.035 | hx, hy, roll, cLean, hdP, fLx, fLz |
| 104 | Vee: run into grounded cuts | 3.825 | 114.533 | 24.332 | 0.053 | 0.050 | hx, hy, lean, roll, cLean |
| 443 | Vee: ordinary parry exchange | 3.762 | 3.198 | 0.000 | 0.100 | 0.035 | hx, hy, roll, cLean, hdP, fLx, fLz |

## Contact partners

Both finite blade segments measured in world space. An attack may be aimed at the torso: blade separation alone is not a missed-hit verdict. Missing partners are unknown, never a zero gap.

| Frame | Kind | Partner | Gameplay gap cm | Visual gap cm | Partner wrist shift cm |
|---|---|---|---|---|---|

0 contact observations in JSON; table shows the first 20 parry observations.

The JSON retains every captured channel and joint without decimal rounding, source keys for observed clips, attack windows, contact target IDs, clocks, camera and figure transforms. Compare the normal-play sheets before judging a correction. Small numbers do not establish good animation.
