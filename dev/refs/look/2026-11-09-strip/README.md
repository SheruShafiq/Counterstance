# The old strip to the bar, and the hours inside a place (the art lane, 2026-11-09; brief: dev/refs/lanes/2026-11-09-art-day3.md, HQ's (a))

- **The asphalt:** `TownLook.GROUND.strip` goes from kind 5, cracks .55 to kind 4, cracks .08. Its patches read as camouflage contours at
  the play camera.
- **The pools:** `TownLook.ART.strip = 1`.
- **The hours inside a place (HQ's (a)):**
  - `TownArt.during(a, b)` makes a group lit from a to b on the clock; `timedMesh(g, mesh)` puts a mesh in it, and its lights take
    `g.p` as their parent.
  - `hoursTick()` (run at the top of `lightFrame`, every 0.2 s) scales the group's materials' `Lit` bases to 1 or 0 and sets
    `g.p.alive`.
  - Everything is built and drawn from the place's first frame at either intensity, so nothing compiles at the switch.
  - The groups ride on the place's group (`G.userData.timed`), so a place the streamer builds ahead keeps them.
- **The strip's use of it:** at 06:00 the reactor district past the south end comes on: its blocks' windows, two work floods and the
  district's glow. That falls between the broadcast at 05:30 and the wave at 06:17. The strip is entered at 03:00 and stays until 08:00.

**Frames:** `before_after.jpg` shows 03:00 against HEAD, and the middle view at 03:00 (the district dark) against 06:05 (its day shift
on).

**The switch:** `switch_runs.txt` and `switch_0600.json` (`hours.mjs`). Three of four runs show no cost at the switch frame (2.27, 2.94
and 4.13 ms, against 2.2-3.5 ms around it). One run, beside a whole check, spiked to 112 ms at the switch. Another run spiked to 69 ms
before the switch. So the machine was loaded; a quiet run would settle it.

**The floor** (measurements.txt):

| | Mean | Under 15% |
|---|---|---|
| Solo, after | 29.9 / 29.1% | 1.0 / 1.3% |
| Solo, HEAD | 29.5 / 28.9% | 2.9 / 3.6% |
| Co-op, after | 27.7-30.6% | at most 2.4% |
| Co-op, HEAD | | up to 7.4% |

The district at 06:05 doesn't move the play camera's floor; it's 80 m off.

**Not checked:**
- the switch on a quiet machine;
- the 06:00 read from where the scene's camera stands at 05:30 and 06:17;
- the run at full speed, and the Mac.
