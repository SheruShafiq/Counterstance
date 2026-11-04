# The lifted night, verified (2026-11-05)

HQ asked for the three items on 8acab566's "Not checked" list. All runs used clean `git archive` copies of each commit, with node_modules linked in, so no other lane's uncommitted edits were in them.

## 1. Co-op: both screens show the same lifted night

`coop_host_guest.jpg`: host and guest over local WebRTC, both drawing on the GPU at 1280x720, at HEAD edcbd6d4, with the same fixed camera on both screens.

| | ground | floor colour | wall colour | Night lift | floor band | walls band | pure black | host vs guest pixels |
|---|---|---|---|---|---|---|---|---|
| Long Streets | slate | #46546a | #2a2f38 | 1 | 27.8% | 26.1% | 8.0% | 0.01% moved |
| Port | port | #4e5866 | #2a2f38 | 1 | 28.8% | 25.6% | 6.2% | 0.00% moved |

Both screens report `Time.coop` and `Partner.here` as true. Re-run with `node coop-lift.mjs <tree root>`.

## 2. The walls' cost: lost in the noise

The places' cost probe (`dev/scenarios/streets-draws.js`, b1408bad) ran at e552c5cf (before) and 8acab566 (after). The setup was 1280x720 on the RTX 4090, two runs each, interleaved, with three cameras per place. Each cell gives frame ms from a gl.finish burst, as two bursts per run.

| | before | after |
|---|---|---|
| Long Streets: start / mid / club end | 0.75 0.74, 0.70 0.67 · 0.67 0.70, 0.70 0.59 · 0.76 0.72, 0.70 0.59 | 0.71 0.70, 0.74 0.72 · 0.80 0.80, 0.76 0.66 · 0.74 0.73, 0.68 0.69 |
| Port: start / mid / end | 0.95 0.71, 0.63 0.61 · 0.59 0.59, 0.59 0.61 · 0.56 0.56, 0.56 0.57 | 0.65 0.59, 0.60 0.59 · 0.59 0.60, 0.51 0.55 · 0.59 0.58, 0.61 0.61 |

Draw calls and triangles are identical before and after (the streets 87/87/84 draws, 933k to 959k triangles; the port 86/85/82, 129k). The frame is bound by render CPU (its CPU time equals its frame time). The wall term is one more fragment computation, and any difference stays inside the run-to-run spread of about ±0.1 ms.

## 3. The clyde-parry lock: not the lifted night

`approved.mjs --only clyde-parry` ran at 1224ad5f, 09ee73a6 (the re-lock itself), 8acab566 and edcbd6d4, each against today's lock, with the teach off. All four drew **the same frame: 9.702% moved, mean 5.86**. Build to build, the pixels are 0.0% apart, and the replay hash is aew665 in every one. `clyde-parry_lock_1224ad5f_8acab566.jpg` shows the lock, 1224ad5f, 8acab566 and a heat map; the full frames are in `clyde-parry_<hash>.png`.

So the lifted night changes nothing in this shot. The dojo isn't a story place, so 1224ad5f, from before the lift, draws the same pixels as 8acab566 (the dojo likely isn't drawn with the town's lit materials; not traced). The re-lock commit doesn't reproduce its own lock either. That points to the lock having been drawn from the working copy on 2026-11-04 with other lanes' uncommitted edits in it. The heat map shows the rain streaks and the spark spray in different places, which looks like a different random draw rather than lighting. The 14.6% the FX lane saw is today's working copy, about 4.9% more on top of what every committed build draws.

**Not checked:** which uncommitted edit made the lock. The Mac and co-op on two machines were not run.
