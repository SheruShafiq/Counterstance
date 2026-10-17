# Motion evidence

Source: dev/scenarios/embodied-targets.js · revision: fd81efbf5eb710e5d1be5f9fe0a957ca047321e0 (working tree modified)

1555 drawn frames; 1236 with changed pose channels; 47 during a hold; maximum right-wrist displacement 32.696 cm.

Capture limits: 0 later frames dropped; 0 enemy observations omitted. 4 reset/teleport boundaries excluded from spacing. Errors: 0.

- Full-precision JS numbers; authoredPose is the live evaluated pose, not the source key.
- visualJoints are inputs to the figure, not the deformed mesh. Figure transforms are separate.
- Sampled after Game.draw; fixed harness time is not a performance/stutter measurement.
- Local player and nearest enemies only; partner puppet, cloth vertices, audio waveforms and GPU output are not captured.

## Transitions

| Frame | Segment | Hero | State | Clip | Overlay |
|---|---|---|---|---|---|
| 0 |  | vee | free | procedural | — |
| 18 |  | vee | attack | thrust | — |
| 58 |  | vee | free | procedural | — |
| 124 |  | vee | attack | slash1 | — |
| 140 |  | vee | attack | slash2 | — |
| 155 |  | vee | attack | thrust | — |
| 163 |  | vee | deflected | hurt | — |
| 183 |  | vee | deflected | procedural | — |
| 192 |  | vee | hurt | hurt | — |
| 224 |  | vee | free | hurt | — |
| 233 |  | vee | attack | slash1 | — |
| 246 |  | vee | attack | slash2 | — |
| 260 |  | vee | attack | thrust | — |
| 276 |  | vee | attack | wheel | — |
| 295 |  | vee | attack | fallCut | — |
| 322 |  | vee | free | procedural | whiff |
| 340 |  | vee | free | procedural | — |
| 345 |  | vee | attack | slash1 | — |
| 368 |  | vee | attack | slash2 | — |
| 377 |  | vee | free | procedural | whiff |
| 392 |  | vee | attack | slash1 | whiff |
| 394 |  | vee | attack | slash1 | — |
| 415 |  | vee | free | procedural | — |
| 433 |  | clyde | free | procedural | — |
| 679 |  | clyde | free | procedural | whiff |
| 697 |  | clyde | free | procedural | — |
| 734 |  | clyde | free | procedural | whiff |
| 751 |  | clyde | free | procedural | — |
| 772 |  | clyde | free | procedural | — |
| 790 |  | vee | free | procedural | — |
| 931 |  | vee | free | (unnamed 114) | — |
| 960 |  | vee | free | procedural | — |
| 1080 |  | vee | free | (unnamed 116) | — |
| 1109 |  | vee | free | procedural | — |
| 1235 |  | vee | free | (unnamed 118) | — |
| 1272 |  | vee | free | procedural | — |
| 1385 |  | vee | free | parryMid | — |
| 1414 |  | vee | free | procedural | — |
| 1539 |  | vee | free | (unnamed 121) | — |

## Largest body corrections

Frame numbers index capture.frames in the JSON. Spacing is world-space travel between drawn frames, not a foot-slip verdict; root motion and airborne motion count too. Contact time is the clip’s authored strike marker, not proof that a hit occurred.

| Frame | Segment | Wrist shift cm | Tip travel cm | Foot travel cm | Clip time s | Contact marker s | Changed channels |
|---|---|---|---|---|---|---|---|
| 203 |  | 32.696 | 34.712 | 6.145 | 0.042 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, grip, fRz, fLz, sq |
| 204 |  | 30.455 | 23.561 | 5.566 | 0.050 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, grip, fRz, fLz, sq |
| 202 |  | 30.164 | 37.358 | 6.281 | 0.033 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, grip, fRz, fLz, sq |
| 1080 |  | 29.107 | 59.475 | 8.372 | 0.000 | 0.035 | hx, roll, cLean, rR, aR, yR |
| 1081 |  | 29.107 | 0.000 | 0.000 | 0.000 | 0.035 | hx, roll, cLean, rR, aR, yR |
| 1082 |  | 29.107 | 0.000 | 0.000 | 0.000 | 0.035 | hx, roll, cLean, rR, aR, yR |
| 1083 |  | 29.107 | 0.000 | 0.000 | 0.000 | 0.035 | hx, roll, cLean, rR, aR, yR |
| 1084 |  | 29.107 | 0.000 | 0.000 | 0.000 | 0.035 | hx, roll, cLean, rR, aR, yR |
| 1385 |  | 27.637 | 55.822 | 7.782 | 0.000 | 0.035 | hx, roll, cLean, rR, aR, yR |
| 1386 |  | 27.637 | 0.000 | 0.000 | 0.000 | 0.035 | hx, roll, cLean, rR, aR, yR |
| 1387 |  | 27.637 | 0.000 | 0.000 | 0.000 | 0.035 | hx, roll, cLean, rR, aR, yR |
| 1388 |  | 27.637 | 0.000 | 0.000 | 0.000 | 0.035 | hx, roll, cLean, rR, aR, yR |

## Contact partners

Both finite blade segments measured in world space. An attack may be aimed at the torso: blade separation alone is not a missed-hit verdict. Missing partners are unknown, never a zero gap.

| Frame | Kind | Partner | Gameplay gap cm | Visual gap cm | Partner wrist shift cm |
|---|---|---|---|---|---|
| 931 | parry | 5 | 46.379 | 47.696 | 1.392 |
| 932 | parry | 5 | 46.379 | 47.696 | 1.392 |
| 933 | parry | 5 | 46.379 | 47.696 | 1.392 |
| 934 | parry | 5 | 46.379 | 47.696 | 1.392 |
| 935 | parry | 5 | 46.379 | 47.696 | 1.392 |
| 936 | parry | 5 | 34.112 | 33.990 | 2.819 |
| 937 | parry | 5 | 127.345 | 123.672 | 2.274 |
| 938 | parry | 5 | 127.345 | 123.672 | 2.274 |
| 939 | parry | 5 | 175.024 | 170.288 | 1.755 |
| 940 | parry | 5 | 185.588 | 181.459 | 1.315 |
| 941 | parry | 5 | 193.086 | 189.732 | 0.959 |
| 942 | parry | 5 | 198.418 | 195.999 | 0.685 |
| 943 | parry | 5 | 202.507 | 201.089 | 0.482 |
| 1080 | parry | 5 | 42.188 | 5.552 | 15.821 |
| 1081 | parry | 5 | 42.188 | 5.552 | 15.821 |
| 1082 | parry | 5 | 42.188 | 5.552 | 15.821 |
| 1083 | parry | 5 | 42.188 | 5.552 | 15.821 |
| 1084 | parry | 5 | 42.188 | 5.552 | 15.821 |
| 1085 | parry | 5 | 25.934 | 0.251 | 13.058 |
| 1086 | parry | 5 | 99.324 | 97.565 | 8.974 |

76 contact observations in JSON; table shows the first 20 parry observations.

The JSON retains every captured channel and joint without decimal rounding, source keys for observed clips, attack windows, contact target IDs, clocks, camera and figure transforms. Compare the normal-play sheets before judging a correction. Small numbers do not establish good animation.
