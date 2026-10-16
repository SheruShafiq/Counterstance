# Motion evidence

Source: dev/scenarios/motion-review.js · revision: 0dfb44a92758cc127592a10c71b59c2ebfe8c5c9 (working tree modified)

714 drawn frames; 0 with changed pose channels; 27 during a hold; maximum right-wrist displacement 0.000 cm.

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
| 0 |  | 0.000 | — | — | — | — |  |
| 1 |  | 0.000 | 0.091 | 0.000 | — | — |  |
| 2 |  | 0.000 | 0.091 | 0.000 | — | — |  |
| 3 |  | 0.000 | 0.091 | 0.000 | — | — |  |
| 4 |  | 0.000 | 0.091 | 0.000 | — | — |  |
| 5 |  | 0.000 | 0.090 | 0.000 | — | — |  |
| 6 |  | 0.000 | 0.090 | 0.000 | — | — |  |
| 7 |  | 0.000 | 0.090 | 0.000 | — | — |  |
| 8 |  | 0.000 | 0.089 | 0.000 | — | — |  |
| 9 |  | 0.000 | 0.089 | 0.000 | — | — |  |
| 10 |  | 0.000 | 0.088 | 0.000 | — | — |  |
| 11 |  | 0.000 | 0.088 | 0.000 | — | — |  |

## Contact partners

Both finite blade segments measured in world space. An attack may be aimed at the torso: blade separation alone is not a missed-hit verdict. Missing partners are unknown, never a zero gap.

| Frame | Kind | Partner | Gameplay gap cm | Visual gap cm | Partner wrist shift cm |
|---|---|---|---|---|---|

0 contact observations in JSON; table shows the first 20 parry observations.

The JSON retains every captured channel and joint without decimal rounding, source keys for observed clips, attack windows, contact target IDs, clocks, camera and figure transforms. Compare the normal-play sheets before judging a correction. Small numbers do not establish good animation.
