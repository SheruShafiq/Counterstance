# The connectors, pre-built (2026-11-04, CS-029; docs/SEAMLESS.md §5, §6.3, stage 4)

These are the short walks between places that hide a place swap. They are one kit in the town: `TownArt.connector(kind, x, z, yaw,
end)`, with the seven airlock kinds in `TownArt.CONNECT`. **They are not live.** `connectors.patch` applies to main at the time of writing,
and its result passes `node --check`. It goes live with the seamless lane's airlocks (stage 2). Until then, nothing in the game calls it.

## Each its own shape (HQ's thinking room, 2026-11-04)

The first kit had the same S-bend between grey walls seven times ("read as identical on the sheet"). Now each is its place's shape, with
its detail at the turn, in the turn's light. HQ kept every detail.

| Kind | Hop | The shape | The detail at the turn |
|---|---|---|---|
| `vestibule` | 3, the club's door | a narrow room, two heavy curtains from alternate sides (the dogleg is cloth) | the coat check between the curtains in its one lamp (others' coats only: their suits go back on at the bar), the bouncer by the second curtain, the bass through the wall (`spots.bass`), the far gap lit pink from the floor |
| `alley` | 4, the club to Pod Row | a dogleg between the club's back wall and the next block, the fire escape across the turn overhead | bins and a back door's caged bulb at the turn; at the end, the lit corner where "they turn a corner straight into a few friends" (three friends' spots) |
| `garage` | 5, and 9 walked back | through the garage: round the end of the shelving wall that splits it, back along it to the house door | the workbench's lamp at the turn, the tool lockers by each door, the bike's bay by the way in (`bike`) |
| `lane` | 7 and 8 | the back lane between fences, then through the next house: back door, the hall's turn, front door, the yard's fence gap | the hall's ceiling lamp, the neighbours' coats and shoe rack; the lane's leant wheel and old door; the yard's floodlight over the gap |
| `tunnel` | 16, the Lower Ring to the Works | curving: two 135° turns of 6 m (the inner wall hides each end) | pipes along the outer wall, caged bulbs, BRACE ACCESS at the bend in the one warm light (`spots.hatch`) |
| `braces` | 17, the Works onto the Strip | straight, past two blast doors left half shut from alternate sides | the Works' copper ribs every two metres (silent: the finale's "Every brace, every two metres" depends on them), the Heart's light through a gap between the doors |
| `gates` | 20, the port's side | the gate hall: round the security booth from the left, then the departures board's wall from the right | the queue barriers' lanes between them, the board still saying ALL DEPARTURES SUSPENDED, a luggage cart left by it |

## The swap, hidden (the seamless lane's rule, re-measured)

The camera is judged anywhere on the way within 6 m of the landmark, either way, 2.6 m up, looking along it. No opening's corner or middle,
at 1 m or 3 m up, falls inside a 55° cone. No sky shows over the walls: rays at 5° to 25° up across the cone must meet the connector within
40 m. Every way through is walkable: 0 blocked samples at 0.4 m and 1 m along the path. **0 seen, 0 sky, 0 blocked: all seven kinds, both
heroes.**

On the way there:
- the garage needed a locker by each door (from its turn, both doors showed);
- the gate hall needed its second partition (with only the booth, the far gate showed down the last leg);
- the tunnel's curve is drawn in turned pieces, but its collision is square (columns every half metre along each wall, one slab each
  for floor and roof), because a turned box collides as an unturned one.

## The interface (the seamless lane, 2026-11-04)

`connector(kind, x, z, yaw, end)`:
- `end` is 'a' in A's frame starting at A's exit, or 'b' for the same piece in B's frame ending at B's start. The two copies coincide:
  landmark and out 0.000 m apart for all seven.
- `yaw` is a quarter turn.

It returns `{ landmark, out: [x, z, yaw], path, gate, ext, spots }`:
- `path` is the way through, as world points.
- `gate` is a door on the way in, latent (open) until the seam locks it behind you.
- `ext` is the ground it adds.

Its walls and roofs hold, and the town's props are kept 3 m off it.

The extents each adds, local to its A exit at yaw 0 (u across, v along: on is −v):

| Kind | u | v | out |
|---|---|---|---|
| vestibule | −2.8 to 2.8 | 0.5 to −14.5 | (0, −14) |
| alley | −1.9 to 10.9 | 0.5 to −21.5 | (9, −21) |
| garage | −1.8 to 8.8 | 0.5 to −10.5 | (0, −10) |
| lane | −2.7 to 7.2 | 0.5 to −19.5 | (4.8, −19) |
| tunnel | −22.8 to 2.3 | 0.5 to −9 | (−20.49, −8.49) |
| braces | −2.8 to 2.8 | 0.5 to −18.5 | (0, −18) |
| gates | −6.2 to 6.2 | 0.5 to −16.5 | (0, −16) |

## Files

- `connectors.patch` (js/town.js): the kit.
- `sheet-vee.jpg`, `sheet-clyde.jpg`: each kind from A's side looking in, at the swap going on and coming back, and from B's side looking
  back. All are from the play camera, in a demo yard: the line's 86 × 220 emptied.
- `conn-sheet.js`: the scenario (sheets, numbers, `--arg bcheck=1` for the B copies, `--arg noshots=1`). Apply the patch first.

## Not checked

- inside a real seam, and co-op through one;
- the cost (each 60 to 200 boxes, in the town's instanced draws);
- the people at the spots, and the bass (the cast and audio lanes').
