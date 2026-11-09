# Home & the Garage by the hour (the art lane, 2026-11-09; brief: dev/refs/lanes/2026-11-09-art-day2.md)

HQ, 2026-11-09: "the shutters and the work light should say 'morning' at the play camera without a clock on screen. Test it by showing me
06:02 and 21:30 at home side by side". The canon has no daylight (LORE.md:245, one 66 h night), so the hour is the town's own:
`TownArt.hour(L)` is 'day' from 06:00 to 18:30 in a place listed in `HOURS`. The streamer and `World.load` build the place again when the hour
changes (`variant`).

| Hour | What changes |
|---|---|
| **06:02 (day)** | The clerestory over the tool wall glows grey in slats; cold tubes over both benches, each with its pool; the blinds by the couch lit, their bars soft on the floor; the front's shutter rolled up; a cold pool at the door |
| **21:30 (night)** | The clerestory dark, the street's sodium a line in each pane; the shutter down to 3.6 m with its ribs; the door's caged lamp and a warm pool; the tubes dark |

Both hours: drawers on the benches' fronts (the 7 m blank slab), and `TownLook.ART.home = 1` (the ground lit in pools by the room's own
lights, its average kept, the first hour's way). The night's lamps are the same at both hours.

**Frames:** `day_night.jpg` (the door view and the bench view, 06:02 against 21:30); `beside_opening_shot.jpg` (the opening shot, HEAD,
06:02, 21:30); `before_after_first_try.jpg` (the first try, before the clerestory: the mid view didn't change).

**The floor gate:** the walkable value at the play camera. `day2.mjs` raycasts a 96x54 grid; `d2run.sh <tree> <tag> <clock> [solo]`. See
measurements.txt.

**The refs** (`dev/refs/places/2026-11-09-home/`, Wikimedia Commons):
- an open repair stall in Sham Shui Po at 18:44, under cold white tubes over glass counters (CC BY-SA 4.0, MICDWIM YAINZ RPMMO);
- Shimokita at 01:35 and at 22:19, shutters down, their ribs lit by the street lamps (CC BY 2.0, Guwashi999).

What we took from them: open reads by cold tubes over the counter; closed reads by the shutter's ribs in the street's light.

**Not checked:** the scenes in play (06:02's morning beat has its own blinds on the loft; 21:30's module scene); the run at full speed; the
Mac.
