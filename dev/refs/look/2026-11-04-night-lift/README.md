# The lifted night, live (2026-11-04, FB-1216, GDD 16.6)

The user, picking from the style frames (`../2026-11-04-style-frames/`): "Whilst I do want a night look, it doesn't mean at all that I
want everything to be black. I like how the world looks, but in terms of accessibility it's terrible. Something similar to what we have.
We can't even explain lore wise why everything is black. Doesn't make sense for Plutos."

Live and the default: look D (`handoff/2026-11-04-lookD/lookD.patch`) with each place's own ground (`lookD-own.patch`), and the rest of
each place a notch above black. One setting, Night lift (`townFloor`, a scale, rule 10); 0 is the old all-black night, which is what the
"now" column shows.

- `sheet.jpg`: all eight places from the play camera: **now | new | a heavy parry's blackout (new)**: the Long Streets, Pod Row, the club,
  the roof, the strip, the port, the line, the chapel square.
- `frames/lift_<place>_<0|1|parry>.png` at 1280x720; `measurements.json`: per frame the floor band (the lower quarter's value), the middle
  band (walls, fronts and the far floor, y 30-65%) and the share of the frame under 3% value.
- Re-run: `node dev/tools/run.mjs dev/scenarios/night-lift.js --size 1280x720`.

| Place | pure black, now → new | floor band, now → new | parry: pure black |
|---|---|---|---|
| the Long Streets | 71.0% → 5.7% | 1.1 → 26.6% | 88.2% |
| Pod Row | 63.1% → 6.9% | 0.9 → 24.5% | 87.6% |
| the club | 39.4% → 3.5% | 1.4 → 23.4% | 87.3% |
| the roof | 76.7% → 7.2% | 1.7 → 29.6% | 79.9% |
| the strip | 62.0% → 1.2% | 0.6 → 27.9% | 85.7% |
| the port | 67.9% → 7.0% | 0.7 → 27.7% | 77.4% |
| the line | 61.7% → 3.8% | 0.8 → 26.8% | 88.3% |
| the chapel square | 27.8% → 0.7% | 2.4 → 29.5% | 82.3% |

Rule 3: every parry takes 77 to 88% of the frame to pure black (Lit.k 0.035): the lift is under the world's light like everything else.
The walls: `TownLook.wallC` (#2a2f38, its surface's own colour kept 30%, a little lighter facing up, the practicals' light on top),
darker than the ground; the fog still takes distance away.

Not checked: co-op on two machines; the Mac's GPU; the GPU cost of the walls' term (one more term in the same shader as D's 0.03 ms);
the story's own lit scenes at every beat (looked at from each place's start only); the arcade's rooftop (not a town place: no lift).
The on-screen prompts and the places' geometry, which the user likes, are untouched.
