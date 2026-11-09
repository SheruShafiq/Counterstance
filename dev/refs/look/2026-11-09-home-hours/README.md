# Home's hour at the door camera (the art lane, 2026-11-09)

HQ, on f8e2f350's day_night.jpg: "the two 'at the door' frames (06:02 and 21:30, the same camera) fail the one-second test ... Make the hour
obvious there." The fix, at the door's play camera:

- **By day:**
  - The room's lamps hang dark: the hanging lamps, the tubes, the bench tubes.
  - The light is the windows': the clerestory's panes bright, a shaft down from each, slat bars long on the floor and up the left wall, a
    cold key across the room.
  - The ground is a cold blue-grey (`GROUND['home:day']`).
- **By night:**
  - The windows are black, with the street's sodium in a line.
  - The lamps are lit, the bench tubes in sodium.
  - The ground is a warm dark slate (`GROUND.home`), its pools deeper (`ART.home` 1.5).
  - The walls and ceiling are at 0.6 of the lift (`TownLook.WALLK`), darker between the lamps, never black.

**The stranger's read:** three fresh Haiku agents, each shown the two door frames blind, unlabelled, asked which is morning and which is
night.

| Try | What it saw | Result | Confidence |
|---|---|---|---|
| First (colour alone) | the lamps on in both | right | low |
| Second | "warm amber pools read as dawn", "switched-on fluorescent tubes read as after-hours" | wrong | low |
| Third (this pass: lamps off by day, lit by night) | "bright strips of light along the high windows, which reads as daylight coming in", against "warm amber pools ... lit fixtures, artificial light after dark" | right | medium |

`blind_C.jpg` (06:02) and `blind_D.jpg` (21:30) are the pair the third agent saw.

**What it taught:** colour alone is ambiguous, because warm light reads as dawn too. What's lit carries the hour: daylight is the window
lit, the lamps dark; night is the window black, the lamps lit.

**The floor** (measurements.txt):

| | Mean | Under 15% |
|---|---|---|
| Solo, 06:02 | 29.2 / 28.3% | 1.6 / 2.1% |
| Solo, 21:30 | 28.2 / 27.6% | 3.4 / 2.1% |
| Co-op | 26.8-31.3% | at most 4.5% |
| HEAD | 28.1-29.8% | up to 4.2% |

**Not checked:**
- the shafts are faint at the door camera (the loft hides most of them);
- the morning scene's own blinds on the loft beside this;
- the run at full speed, and the Mac.
