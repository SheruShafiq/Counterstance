# Chapel Square to the bar (2026-11-07, HQ's reset, the art lane)

The user: "it's all looking very drafty" (FB-1171), "Our art direction is a mess" (FB-1215), and the lifted night (FB-1216). The bar: the
opening shot (`dev/refs/title/2026-10-07_opening-shot_2.0s_user-capture.png`): light with a source, the brightest things small. The
brief: `dev/refs/lanes/2026-11-06-art.md`.

## What changed (js/town.js; the square's layout unchanged)

- **The orange diagonal bar was the stairs' handrail.** `stairs()` drew it in `'amber'`, a light material: in the square it was a 12.6 m
  glowing tube, the brightest thing in the frame, with no meaning. Now `'copper'`, a rail like every other rail. This holds for every place's
  stairs.
- **The pink blocks were the flower stall's flowers,** also drawn as a light. They're dark now; the stall's thin lit strip and its pool stay.
- **The square's lanterns light the ground.** They hung at 6.6 m with a 6 m reach, so they never reached the paving. Every third one now
  pools its light on the stone beneath it (`string(..., ground=true)`, the square only).
- **The lift made by the lights** (`TownLook.ART`, the square only for now): the stone a little darker away from a light (0.88), up to
  1.5 times brighter in a pool, and its shading never under 0.6.
- **The faint line only on top edges and round silhouettes** (where you can stand, or a shape meets the sky). Other edges are drawn only
  where light falls on them.

## Measured: the walkable floor's value at the play camera

`square.mjs` (run against a clean copy of each tree). It casts rays from a 96x54 grid; a pixel counts when its first hit is the town's
ground within 6 cm. It reports the raw values and 13x13 px patches (each sample averaged with its neighbours), solo and co-op (host and
guest over local WebRTC, both at 1280x720 on the GPU).

| view | mean, before → after | patches under 15%, before → after | lowest 1% of patches |
|---|---|---|---|
| solo, start | 30.0 → 27.4 | 1.5 → 3.5% | 14.2 → 11.6 |
| host, start | 29.0 → 26.8 | 2.1 → 4.7% | 13.7 → 10.3 |
| guest, start | 31.4 → 28.8 | 1.2 → 3.0% | 14.8 → 12.6 |
| solo, chapel | 36.7 → 39.6 | 1.9 → 1.5% | 12.6 → 13.2 |
| host, chapel | 38.3 → 38.8 | 0.3 → 0.3% | 18.1 → 17.6 |
| guest, chapel | 36.8 → 39.7 | 1.5 → 1.2% | 13.7 → 14.5 |

The patches still under 15% sit at the figures' feet (their contact shadows and the figure itself in the patch) and on the wide stone
joints in the bottom rows right in front of the camera; the stone between the joints stays above 15%. That share grew at the start view
because the unlit near floor is a little darker. Pure black: 0-1.5% of every frame. Full histograms (5% bins) in `measurements_*.json`.

`sheet.jpg`: before | after, rows: solo start, solo chapel, host start, guest start. `frames/`: every frame at 1280x720.

Not checked: the other places' stairs (the handrail is copper everywhere now); a parry's blackout in the square after the change; the
Mac; a frame of the whole run watched at full speed.
