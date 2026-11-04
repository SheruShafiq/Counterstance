# The connectors, pre-built (2026-11-04, CS-029; docs/SEAMLESS.md §5, §6.3, stage 4)

These are the short walks between places that hide a place swap. They are built as one kit in the town: `TownArt.connector(kind, x, z,
yaw)`, with the seven airlock kinds in `TownArt.CONNECT`. **They are not live.** `connectors.patch` applies cleanly to main at the time of
writing (`patch -p1 --dry-run`, run outside the shared checkout). It goes live together with the seamless lane's airlocks (stage 2).
Until then, the kit has no caller in the game.

## The rule each one keeps (HQ, 2026-11-04)

1. **Built to the lifted night (GDD 16.6).** Their floors are the town's paving tiles, so the lifted floor lifts them. The walls are a
   notch above black. Each threshold goes dark to lit through its own geometry and practicals (a low light at A's mouth, one warm
   practical at the turn, the next place's light spilling at B's), never through fog or black.
2. **Each hides its swap.** An airlock is an S: in from A heading −z, a turn across (+x), a turn back to −z, out to B. The landmark, where
   the swap fires, is the middle of the cross leg. Crossing it either way, the play camera behind the player sees neither opening.
   Measured in `conn-sheet.js`: the player at the landmark and a metre either side, both directions, the camera 4.5 m behind and 2.2 m up,
   sight lines 55° either side of the travel (wider than the frame) to each opening's corners and middle at 1 m and 3 m. **0 seen, all
   seven kinds, both heroes.** Each S's centre line is walkable end to end (0 blocked samples at 0.4 m and 1 m). The cross leg is at least
   7 m long, so the camera's 4.5 m stays inside it: at 5 m the vestibule and the garage showed their openings.
3. **Places, not corridors.** Each has one small story detail:

| Kind | Hop | The detail | Spots it hands back |
|---|---|---|---|
| `vestibule` | 3, the club's door | the rope line, the coat check with its lamp and the coats on their rail, the inner door's pink; the bass through the wall | the bouncer, and `spots.bass` (where the audio lane plays it from) |
| `alley` | 4, the club to Pod Row | bins, a back door's caged bulb, a fire escape overhead; at its end, the corner, lit, where "they turn a corner straight into a few friends" | three friends |
| `garage` | 5 and 9, Pod Row's roller door into Home | the workbench with one lamp left on, the bike's bay, the house door lit under it | the bike |
| `lane` | 7 and 8, Home to the Scrapyard | corrugated fences, a wheel and an old door leant on them (their sandbox's overflow), the yard's floodlight over the gap | |
| `tunnel` | 16, the Lower Ring to the Outer Works | pipes along the walls, caged bulbs every 6 m, a hatch marked BRACE ACCESS | |
| `braces` | 17, the Works onto the Strip | the tunnel's, with the Works' copper ribs every 2 m and the Heart's light through a gap | |
| `gates` | 20, the port to the line | through the gates and down the road south, a canopy overhead, a luggage cart left at the turn, the board still saying ALL DEPARTURES SUSPENDED, the line's first flood at the end | |

It hands back `{ landmark, out: [x, z, yaw], spots }`. `out` is where B's start goes. `yaw` is a quarter turn, so every piece stays square
and keeps its edge lines. The town's props are kept off each connector and 3 m round its mouths.

## Files

- `connectors.patch` (js/town.js): the kit.
- `sheet-vee.jpg`, `sheet-clyde.jpg`: each kind from A's side looking in, at the swap going on and coming back (what the camera sees as it
  fires), and from B's side looking back. All are from the play camera, in a demo yard: the line's 86 × 220 emptied.
- `conn-sheet.js`: the scenario that made the sheets and the numbers. Apply the patch first, then run
  `node dev/tools/run.mjs handoff/2026-11-04-connectors/conn-sheet.js --size 1280x720 [--arg hero=clyde] [--arg only=vestibule]`.

## Revised to the seamless lane's answer (2026-11-04)

The seamless lane's answer, now in the kit: `connector(kind, x, z, yaw, end)`, where 'b' builds the same piece ending at B's start. A's and
B's copies coincide: the landmark and out are 0.000 m apart for all seven. It returns `gate`, the inner door between the first leg and the
cross leg, built latent (open) until the seam locks it behind you, and `ext`, the ground it adds. The walls and the lid hold. Every
kind has a lid over its cross leg, and the gate hall is roofed. The port's gates are short (the road south is a ride, later). The garage's
cross leg is 10 m. The sightline is judged from the camera: anywhere within 6 m of the landmark along the way, either way, 2.6 m up,
looking along it. No opening is inside a 55° cone, and no sky shows over the walls (rays at 5° to 25° up meet the connector within 40 m).
**0 seen, 0 sky, all seven, both heroes.**

## Superseded: open with the seamless lane

My three questions to it (the airlock list, the sightline rule, the interface) had no answer at the time of writing. The kit is built on
my proposed defaults: §5's eight airlock hops; the sightline rule above; the `connector()` interface. Moving a kind's length or its turn's
side is one row of `TownArt.CONNECT` or the yaw.

## Not checked

- inside a real seam (no airlocks yet), and so co-op through one;
- the cost (about 60 to 120 boxes each, in the town's instanced draws);
- the open seams and rides (§5's eight), which are not airlocks and are not in this kit;
- the bass and the people at the spots, which are the audio and cast lanes' to place.
