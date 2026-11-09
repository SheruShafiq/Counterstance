# The quarantine: the town's night after the 21:30 alert (the art lane, 2026-11-09; brief: dev/refs/lanes/2026-11-09-art-day3.md, HQ's (b))

HQ: "Yes to quarantine as a second key, from the 21:30 alert, with Day 1 untouched. It must stay readable: dark signs and shutters, but the
ground keeps the floor gate. The floods at the barricades become the new few bright highlights."

**The key:** `TownArt.quar(L)` is true for a place in `QUAR` (the Long Streets and the Lower Ring) at night from clock 163800, Day 2's
21:30. It joins the build's variant, so the place is built again when it turns.

**The Long Streets** (the flight at 00:52):
- the named shops shut: no name, no canopy light, no window strips;
- the blade signs, the MOTOR / OFF tower and the arches' signs dark; the club's door doesn't pulse;
- nobody out, and the stalls shut;
- a flood on a mast at each of the cycle route's barricades (`TownArt.quarFloods`, from `CYCLE_ROUTES.story`), each with an amber beacon.

**The Lower Ring** (the flight at 00:58): the market's bulbs, its strings and its signs dark, its stallholders gone, and the floods at its
barricades.

**Untouched:**
- the Chapel Square: the Storyboard at 00:50, "Its windows are lit. Nothing around it is broken";
- the street lamps;
- Day 1 (identical to the decimal) and Day 2 (18:00 and 12:17).

**Frames:**
- `streets_before_after.jpg`: three views at 00:52.
- `ring_before_after.jpg`: 00:58.
- `before_after_first_try.jpg`: the first floods were too wide; the outer view's camera stands at a barricade and its frame blew to a
  38.9% mean.
- `beside_opening_shot.jpg`.

**The floor** (measurements.txt):

| | Mean | Under 15% |
|---|---|---|
| The flight, solo | 28.3 / 31.6 / 31.1% | at most 1.1% |
| The flight, co-op | 28.0-32.8% | at most 2.9% |
| The ring at 00:58, solo | 25.0 / 26.5% | 3.9 / 3.5% |
| The ring at 00:58, co-op | 25.8-28.3% | at most 4.0% |

**Not checked:**
- the flight ridden in play (the floods stand at the barricades' places in explore too, without the barricades, which only the cycle
  places);
- the run at full speed, and the Mac.
