# The line by the hour (the art lane, 2026-11-09; brief: dev/refs/lanes/2026-11-09-art-day3.md, HQ's (a))

The line runs 15:00 to 00:16 in one place. Its lockdown look (dead lamps, the checkpoints' floods and strobes, REMAIN INDOORS) stays as it
was. What's added is its afternoon, with hours inside the place (`TownArt.during`, intensity only, built up front). From 15:00 to 18:30:
- the reactor district past the hub on its day shift: its blocks' windows lit;
- the street's own towers' windows lit above the terraces (people kept in), each its own brightness;
- the day's grey work light down the street.

At 18:30 they go out, with the fight after 18:17 under way. Night is HEAD's line, unchanged to the decimal.

**Tried:**
- A first try put the windows only past the hub, where the checkpoint arch hides them, and lit the ground in pools. Day and night barely
  differed, and the middle view went to 5% under 15% (`first_try.jpg`).
- So the pools are out, and the windows went onto the street's own walls.

**The switch at 18:30** (`switch_1830.json`, `hours-line.mjs`): the switch frame took 2.97 ms, against 2.2-3.3 ms around it; the run's worst
was 3.98 ms. No hitch.

**Frames:** `day_night.jpg` (15:00 against 20:00, the start and middle views).

**The floor** (measurements.txt):

| | Mean | Under 15% |
|---|---|---|
| 15:00, solo | 31.1 / 29.3% | 1.5 / 1.0% |
| 15:00, co-op | 28.3-31.2% | at most 2.1% |
| 20:00 | the same as HEAD | |

**Read honestly:** the day is moderate. The lit panes are above the terraces, and the cold wash is strongest near your feet. It's not
home's one-second read.

**Not checked:** the 18:17 turn and the fight across 18:30 in play; the run at full speed; the Mac.
