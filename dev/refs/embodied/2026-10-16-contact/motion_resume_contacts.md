# Motion evidence

Source: dev/scenarios/embodied-targets.js · revision: 0dfb44a92758cc127592a10c71b59c2ebfe8c5c9 (working tree modified)

1556 drawn frames; 1237 with changed pose channels; 47 during a hold; maximum right-wrist displacement 32.696 cm.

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
| 59 |  | vee | free | procedural | — |
| 125 |  | vee | attack | slash1 | — |
| 141 |  | vee | attack | slash2 | — |
| 156 |  | vee | attack | thrust | — |
| 164 |  | vee | deflected | hurt | — |
| 184 |  | vee | deflected | procedural | — |
| 193 |  | vee | hurt | hurt | — |
| 225 |  | vee | free | hurt | — |
| 234 |  | vee | attack | slash1 | — |
| 247 |  | vee | attack | slash2 | — |
| 261 |  | vee | attack | thrust | — |
| 277 |  | vee | attack | wheel | — |
| 296 |  | vee | attack | fallCut | — |
| 323 |  | vee | free | procedural | whiff |
| 341 |  | vee | free | procedural | — |
| 346 |  | vee | attack | slash1 | — |
| 369 |  | vee | attack | slash2 | — |
| 378 |  | vee | free | procedural | whiff |
| 393 |  | vee | attack | slash1 | whiff |
| 395 |  | vee | attack | slash1 | — |
| 416 |  | vee | free | procedural | — |
| 434 |  | clyde | free | procedural | — |
| 680 |  | clyde | free | procedural | whiff |
| 698 |  | clyde | free | procedural | — |
| 735 |  | clyde | free | procedural | whiff |
| 752 |  | clyde | free | procedural | — |
| 773 |  | clyde | free | procedural | — |
| 791 |  | vee | free | procedural | — |
| 932 |  | vee | free | (unnamed 114) | — |
| 961 |  | vee | free | procedural | — |
| 1081 |  | vee | free | (unnamed 116) | — |
| 1110 |  | vee | free | procedural | — |
| 1236 |  | vee | free | (unnamed 118) | — |
| 1273 |  | vee | free | procedural | — |
| 1386 |  | vee | free | parryMid | — |
| 1415 |  | vee | free | procedural | — |
| 1540 |  | vee | free | (unnamed 121) | — |

## Largest body corrections

Frame numbers index capture.frames in the JSON. Spacing is world-space travel between drawn frames, not a foot-slip verdict; root motion and airborne motion count too. Contact time is the clip’s authored strike marker, not proof that a hit occurred.

| Frame | Segment | Wrist shift cm | Tip travel cm | Foot travel cm | Clip time s | Contact marker s | Changed channels |
|---|---|---|---|---|---|---|---|
| 204 |  | 32.696 | 34.712 | 6.145 | 0.042 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, grip, fRz, fLz, sq |
| 205 |  | 30.455 | 23.561 | 5.566 | 0.050 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, grip, fRz, fLz, sq |
| 203 |  | 30.164 | 37.358 | 6.281 | 0.033 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, grip, fRz, fLz, sq |
| 206 |  | 25.894 | 14.039 | 5.029 | 0.058 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, grip, fRz, fLz, sq |
| 202 |  | 23.322 | 32.018 | 6.099 | 0.025 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, grip, fRz, fLz, sq |
| 207 |  | 21.485 | 11.781 | 4.888 | 0.067 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, grip, fRz, fLz, sq |
| 208 |  | 21.485 | 0.000 | 0.000 | 0.067 | 0.050 | hx, hy, hz, yaw, lean, roll, cYaw, cLean, hdP, hdY, rR, aR, yR, bY, bP, bR, rL, aL, yL, grip, fRz, fLz, sq |
| 35 |  | 18.521 | 1.596 | 0.111 | 0.150 | 0.130 | rR, aR, yR |
| 36 |  | 18.342 | 1.138 | 0.105 | 0.158 | 0.130 | rR, aR, yR |
| 34 |  | 17.935 | 2.247 | 0.119 | 0.142 | 0.130 | rR, aR, yR |
| 37 |  | 17.574 | 0.935 | 0.100 | 0.167 | 0.130 | rR, aR, yR |
| 33 |  | 16.462 | 4.451 | 0.688 | 0.133 | 0.130 | rR, aR, yR |

## Contact partners

Both finite blade segments measured in world space. An attack may be aimed at the torso: blade separation alone is not a missed-hit verdict. Missing partners are unknown, never a zero gap.

| Frame | Kind | Partner | Gameplay gap cm | Visual gap cm | Partner wrist shift cm |
|---|---|---|---|---|---|
| 932 | parry | 5 | 46.379 | 47.696 | 1.392 |
| 933 | parry | 5 | 46.379 | 47.696 | 1.392 |
| 934 | parry | 5 | 46.379 | 47.696 | 1.392 |
| 935 | parry | 5 | 46.379 | 47.696 | 1.392 |
| 936 | parry | 5 | 46.379 | 47.696 | 1.392 |
| 937 | parry | 5 | 34.112 | 33.990 | 2.819 |
| 938 | parry | 5 | 127.345 | 123.672 | 2.274 |
| 939 | parry | 5 | 127.345 | 123.672 | 2.274 |
| 940 | parry | 5 | 175.024 | 170.288 | 1.755 |
| 941 | parry | 5 | 185.588 | 181.459 | 1.315 |
| 942 | parry | 5 | 193.086 | 189.732 | 0.959 |
| 943 | parry | 5 | 198.418 | 195.999 | 0.685 |
| 944 | parry | 5 | 202.507 | 201.089 | 0.482 |
| 1386 | parry | 5 | 42.294 | 43.591 | 1.392 |
| 1387 | parry | 5 | 42.294 | 43.591 | 1.392 |
| 1388 | parry | 5 | 42.294 | 43.591 | 1.392 |
| 1389 | parry | 5 | 42.294 | 43.591 | 1.392 |
| 1390 | parry | 5 | 42.294 | 43.591 | 1.392 |
| 1391 | parry | 5 | 47.985 | 46.426 | 2.819 |
| 1392 | parry | 5 | 147.173 | 140.264 | 2.274 |

64 contact observations in JSON; table shows the first 20 parry observations.

The JSON retains every captured channel and joint without decimal rounding, source keys for observed clips, attack windows, contact target IDs, clocks, camera and figure transforms. Compare the normal-play sheets before judging a correction. Small numbers do not establish good animation.
