# The crescent smear: today's blade trail against Hornet's thin white arc (2026-11-04, preview only, nothing live)

From the user's reference "Hornet in 3D" (docs/RESEARCH.md; dev/refs/animation/2026-11-04-silksong-3d/): each strike leaves one crisp,
curved, short-lived white arc along the blade's path, no glow, no particles; every action holds its key pose for a beat.

**Today's smear is approved** (FB-975, 2026-10-18: "I really like the new sword trail, the whitish one? It's sick!"): a filled crescent
from hilt to tip, growing with the parry streak. The crescent here is a dev-only alternative beside it (rule 12: only HQ may replace an
approved thing). The game never sets it.

## What was built

- `js/rig.js`, `Smear.crescent()`: with `Smear.style = 'crescent'` (default `'film'`), the trail is a band only along the tip's path,
  11% of the blade at its widest, tapered to a point at both the oldest sample and the blade; the outer edge near white
  (1, 0.98, 0.94), the inner edge the faintest warm (0.30, 0.20, 0.10 of it); 0.10 s of the swing; no streak growth, no ghost.
  Same mesh, same draw call, same cost as today. Try it: in the console, `Smear.style = 'crescent'`.
- `dev/scenarios/crescent-sheet.js`: renders the sheets and measures the holds.
  `node dev/tools/run.mjs dev/scenarios/crescent-sheet.js` (about 3 min on the PC).
- `hornet_holds.py`: the reference's holds. `python -I hornet_holds.py ../../animation/2026-11-04-silksong-3d/clip.mp4`

## The sheets (a picture every 1/30 s; per sheet, top half today's smear, bottom half the crescent)

| move | play camera | 3/4 |
|---|---|---|
| Vee's string (slash1-3, taps on frames 0, 12, 24) | `crescent_string_play.jpg` | `crescent_string_q34.jpg` |
| a Counter (Release, 6 Weight) | `crescent_counter_play.jpg` | `crescent_counter_q34.jpg` |
| an air attack (jump, then attack 0.28 s in) | `crescent_air_play.jpg` | `crescent_air_q34.jpg` |

What they show: where the tip stays in frame (string f1-2, f12-13 at 3/4) the crescent is exactly the reference's read, one thin curved
line where today's is a filled wedge. On slash3 the white wash (string f16-19, film) is gone with the crescent: the frame keeps its black.
Limits: the 3/4 camera is fixed at the start, so Vee leaves the cell late in the string (f28+); the cells are cropped on her, so the
tip's crescent is sometimes outside the crop at the fastest frames (f4-f7); the faint warm edge is too faint to see at this size.

## The hold on the key pose (frames at 30 fps)

| | holds |
|---|---|
| **Hornet** (the red cloak's shape, aligned on its centroid, frame to frame IoU >= 0.80 for 3+ frames) | 5, 4, 4 frames mid-clip (0.13-0.17 s); 14 at the end pose before the fade |
| **Vee, the string** (the blade tip under 20% of its contact's peak speed, relative to her body, after the contact) | slash1: 3 · slash2: 1 and 4 (two speed peaks) · slash3: 1 |
| **Vee, the air attack** | 5 |
| Vee, the Counter | not measured: Release moves her, the tip reads still for 17 frames, one jump, then still again (the metric fails, not the move) |

**The read:** Hornet holds each key pose about 4-5 frames; Vee's ground string holds 1-3 (slash2's 4 comes after its second peak), her
air attack already 5. The ground string is where a hold would land: 2-3 more frames at each contact pose, the time taken from the
follow-through so the string's rhythm stays (rule 7; never a freeze on a parry, rule 2, which this doesn't touch).
Caveat: Hornet's measure is on the cloak, which trails her body (secondary motion), so her real holds are if anything longer.

Not checked: Clyde. His strikes draw no blade smear at all today (js/player.js: no blade, no trail, CS-005), so there is nothing to
compare; a crescent for him would be a new effect (his kicks, his gun's swing), a call for HQ. Nothing played live; no feel judged.
